# Liegt jeder Ort der Karte, wo er in Wirklichkeit liegt, und stimmt die Einwohnerzahl auf seiner Ortskarte? Vergleich mit
# dem Ortsverzeichnis von GeoNames und mit den Ortspunkten von Overture Maps (OpenStreetMap), als Unterlage für
# src/map/einwohner.js.
#
#     python3 -I tools/map/quelle/einwohner.py <cities500.json> --arbeit <Arbeitsordner> [--ab 0.1]
#
# cities500.json liegt dem Python-Paket geonamescache bei (wie für rasthoefe.mjs). Overture Maps liegt als GeoParquet auf
# S3 (öffentlich, ohne Anmeldung, nach Lage sortiert); gelesen werden nur die Zeilengruppen um die Orte, das dauert eine
# halbe Minute. Zwischenspeicher: <Arbeitsordner>/einwohner.pkl. Dazu braucht es pyarrow.
#
# Gedruckt werden die Orte, die mehr als FERN_KM neben dem Punkt gleichen Namens liegen, die Orte, deren Zahl auf der
# Ortskarte um mehr als --ab von beiden Verzeichnissen abweicht, und die Orte, die keins der beiden kennt. Nicht jede
# davon ist falsch: GeoNames führt für Brüssel, Kopenhagen, Dublin, Stockholm oder Tokio den ganzen Ballungsraum,
# OpenStreetMap nur die Gemeinde, und mancher Ortsteil trägt die Zahl seiner Stadt. Jede Zahl in einwohner.js ist von Hand
# entschieden und hat eine amtliche Quelle (tools/map/README.md, Abschnitt „Einwohner auf der Ortskarte“).
import argparse
import json
import math
import os
import pickle
import re
import struct
import unicodedata

AUSGABE = 'overturemaps-us-west-2/release/2026-12-16.0/theme=divisions/type=division/'
HIER = os.path.dirname(os.path.abspath(__file__))
KARTE = os.path.join(HIER, '..', '..', '..', 'src', 'map')
UMKREIS_KM = 16
FERN_KM = 6
GRAD_KM = 111.2


def km(a, b, c, d):
    return math.hypot((c - a) * GRAD_KM, (d - b) * GRAD_KM * math.cos(math.radians((a + c) / 2)))


def glatt(name):
    """„Sankt Tönis“, „St. Tönis“ → sankttonis; der Zusatz in Klammern fällt weg."""
    s = re.sub(r'\(.*?\)', '', name or '').lower()
    for a, b in (('ß', 'ss'), ('ø', 'o'), ('æ', 'ae'), ('ł', 'l'), ('st.', 'sankt')):
        s = s.replace(a, b)
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]', '', s)


def orte():
    """Jeder Ort der Karte mit der Zahl, die auf seiner Ortskarte steht (0 = keine)."""
    daten = open(os.path.join(KARTE, 'data.js'), encoding='utf8').read()
    zeilen = re.search(r'export const PLACES = \[\n(.*?)\n\];', daten, re.S).group(1).split('\n')
    tabelle = re.search(r'export const EINWOHNER = \{\n(.*?)\n\};', open(os.path.join(KARTE, 'einwohner.js'), encoding='utf8').read(), re.S).group(1)
    eigene = {a or b: int(n) for a, b, n in re.findall(r"(?:'([^']+)'|([\wäöüßÄÖÜ]+)): (\d+)", re.sub(r'//.*', '', tabelle))}
    for z in zeilen:
        if z.startswith('['):
            key, name, la, lo, land, _, pop = json.loads(z.rstrip(','))
            yield {'key': key, 'name': name, 'la': la, 'lo': lo, 'land': land, 'zahl': eigene.get(key, pop)}


def geonames(datei, alle):
    """Je Ort die Einträge gleichen Namens im Umkreis: (Breite, Länge, Name, Einwohner)."""
    felder = {}
    for c in json.load(open(datei, encoding='utf8')).values():
        felder.setdefault((math.floor(c['latitude'] * 5), math.floor(c['longitude'] * 5)), []).append(c)
    aus = {}
    for o in alle:
        ziel = {glatt(o['key']), glatt(o['name'])}
        for a in range(-1, 2):
            for b in range(-2, 3):
                for c in felder.get((math.floor(o['la'] * 5) + a, math.floor(o['lo'] * 5) + b), []):
                    if c['countrycode'] == o['land'] and ziel & {glatt(n) for n in [c['name'], *c['alternatenames']]} \
                            and km(o['la'], o['lo'], c['latitude'], c['longitude']) < UMKREIS_KM:
                        aus.setdefault(o['key'], []).append((c['latitude'], c['longitude'], c['name'], c['population'] or 0))
    return aus


def overture(alle):
    """Dasselbe aus den Ortspunkten von Overture Maps."""
    import pyarrow.fs as pafs
    import pyarrow.parquet as pq
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    rand = UMKREIS_KM / GRAD_KM
    aus = {}
    for d in [f.path for f in s3.get_file_info(pafs.FileSelector(AUSGABE)) if f.path.endswith('.parquet')]:
        datei = pq.ParquetFile(d, filesystem=s3, pre_buffer=True)
        md = datei.metadata
        spalte = {md.schema.column(i).path: i for i in range(md.num_columns)}
        for g in range(md.num_row_groups):
            st = {k: md.row_group(g).column(spalte['bbox.' + k]).statistics for k in ('xmin', 'xmax', 'ymin', 'ymax')}
            hier = [o for o in alle if st['ymin'].min - rand <= o['la'] <= st['ymax'].max + rand
                    and st['xmin'].min - 2 * rand <= o['lo'] <= st['xmax'].max + 2 * rand]
            if not hier:
                continue
            t = datei.read_row_group(g, columns=['geometry', 'names', 'population'])
            namen, zahl = t['names'], t['population']
            for j, w in enumerate(t['geometry'].to_pylist()):
                lo, la = struct.unpack('<dd' if w[0] == 1 else '>dd', w[5:21])
                nah = [o for o in hier if abs(o['la'] - la) < rand and km(o['la'], o['lo'], la, lo) < UMKREIS_KM]
                if not nah:
                    continue
                n = namen[j].as_py() or {}
                weitere = dict(n.get('common') or [])
                hat = {glatt(x) for x in (n.get('primary'), weitere.get('de'), weitere.get('en')) if x}
                for o in nah:
                    if hat & {glatt(o['key']), glatt(o['name'])}:
                        aus.setdefault(o['key'], []).append((la, lo, n['primary'], zahl[j].as_py() or 0))
    return aus


def main():
    p = argparse.ArgumentParser()
    p.add_argument('geonames')
    p.add_argument('--arbeit', required=True)
    p.add_argument('--ab', type=float, default=0.1)
    a = p.parse_args()
    alle = list(orte())
    speicher = os.path.join(a.arbeit, 'einwohner.pkl')
    if not os.path.exists(speicher):
        pickle.dump((geonames(a.geonames, alle), overture(alle)), open(speicher, 'wb'))
    buecher = dict(zip(('GeoNames', 'OpenStreetMap'), pickle.load(open(speicher, 'rb'))))
    fern, anders, fremd = [], [], []
    for o in alle:
        treffer = {b: v.get(o['key'], []) for b, v in buecher.items()}
        punkte = [t for v in treffer.values() for t in v]
        if not punkte:
            fremd.append(f"{o['name']} ({o['land']}) {o['zahl']}")
            continue
        weg = min(km(o['la'], o['lo'], t[0], t[1]) for t in punkte)
        if weg > FERN_KM:
            fern.append(f"{o['name']} ({o['land']}): {weg:.1f} km neben {punkte[0][2]}")
        zahlen = {b: max((t[3] for t in v), default=0) for b, v in treffer.items()}
        if o['zahl'] and not any(n and abs(math.log(o['zahl'] / n)) <= math.log(1 + a.ab) for v in treffer.values() for *_, n in v):
            anders.append(f"{o['name']} ({o['land']}): Karte {o['zahl']}, " + ', '.join(f'{b} {n or "–"}' for b, n in zahlen.items()))
    for titel, liste in (('Lage', fern), ('Einwohner', anders), ('in keinem Verzeichnis', fremd)):
        print(f'{titel}: {len(liste)} von {len(alle)}', *liste, sep='\n  ')


if __name__ == '__main__':
    main()

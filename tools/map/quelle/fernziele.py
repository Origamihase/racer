# Welche Fernziele auf den blauen Schildern der deutschen Autobahnen stehen, je Etappe und Richtung, aus OpenStreetMap
# (über Overture Maps), als Unterlage für tools/map/fernziele.mjs.
#
#     python3 -I tools/map/quelle/fernziele.py --arbeit <Arbeitsordner> [--nur A2,A7] [--alle]
#
# OpenStreetMap führt an Autobahnen und ihren Rampen, was auf dem Wegweiser darüber steht (Schlüssel destination): die
# Städte und die Nummer der Autobahn, zu der sie gehören. Das Skript sammelt diese Angaben längs jeder Etappe (höchstens
# NAH_KM neben ihrem Verlauf aus netz.json), nimmt die mit der Nummer der Etappe und zählt jede Stadt des Spiels in der
# Richtung, in der sie von dort aus liegt. Es druckt je Etappe und Richtung das Fernziel des Spiels (src/map/data.js), wie
# oft es dort steht, und die drei häufigsten; ohne --alle nur, wo es auf keinem der Schilder steht. Nicht jede davon ist
# falsch: Auf kurzen Stücken hat OpenStreetMap oft nur ein, zwei Schilder, und an den Ringen um Berlin, München und Köln
# nennen sie eher die Autobahn als eine Stadt. Jeder Eintrag in fernziele.mjs ist von Hand entschieden.
#
# Gelesen werden nur die Zeilengruppen um die Autobahnen, gut eine Minute. Zwischenspeicher: <Arbeitsordner>/
# fernziele.pkl. Dazu braucht es pyarrow und numpy.
#
# Lizenz: OpenStreetMap-Daten stehen unter der ODbL (© OpenStreetMap-Mitwirkende); fernziele.mjs ist eine daraus
# abgeleitete Datenbank (tools/map/README.md, src/map/credits.js).
import argparse
import json
import math
import os
import pickle
import re
import sys
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.fs as pafs
import pyarrow.parquet as pq

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
from strassennummern import AUSGABE, GRAD_KM, dekodiere, fuss, km  # noqa: E402

NAH_KM = 3
SCHRITT_KM = 2
AM_ZIEL_KM = 3  # so nah an der Stadt sagt die Richtung nichts mehr
# Wie eine Stadt auf den Schildern heißt → ihr Name im Spiel
ANDERS = {
    'Frankfurt': 'Frankfurt am Main', 'Frankfurt/Oder': 'Frankfurt (Oder)', 'Halle': 'Halle an der Saale', 'Freiburg': 'Freiburg im Breisgau',
    'Singen': 'Singen (Hohentwiel)', 'Limburg': 'Limburg an der Lahn', 'Landsberg': 'Landsberg am Lech', 'Bad Homburg': 'Bad Homburg vor der Höhe',
    'Lindau (Bodensee)': 'Lindau', 'Garmisch-Partenk.': 'Garmisch-Partenkirchen', 'Fehmarn': 'Puttgarden', 'Arnheim': 'Arnhem',
    'Luxembourg': 'Luxemburg', 'Szczecin': 'Stettin', 'Praha': 'Prag', 'Warszawa': 'Warschau', 'Strasbourg': 'Straßburg', 'Liège': 'Lüttich',
}


def etappen():
    """Jede Etappe einer deutschen Autobahn: Namen, Nummern, Fernziele im Spiel (hin, zurück) und ihr Verlauf; dazu die
    Lage jeder Stadt des Spiels."""
    netz = json.load(open(os.path.join(HIER, '..', 'netz.json'), encoding='utf8'))
    daten = open(os.path.join(HIER, '..', '..', '..', 'src', 'map', 'data.js'), encoding='utf8').read()

    def tafel(name):
        zeilen = re.search(r'export const %s = \[\n(.*?)\n\];' % name, daten, re.S).group(1).split('\n')
        return [json.loads(z.rstrip(',')) for z in zeilen if z.startswith('[')]
    orte, knoten, strassen, kanten = (tafel(n) for n in ('PLACES', 'NODES', 'ROADS', 'EDGES'))
    nummern = {z[0]: z[1:] for z in tafel('NUMMERN')}
    stadt = {z[1]: (z[2], z[3]) for z in knoten if z[4] in (0, 3)}
    stadt.update((z[1], (z[2], z[3])) for z in orte)

    def ziel(t):
        return orte[-1 - t][1] if t < 0 else knoten[t][1]
    alle = []
    for i, (e, zeile) in enumerate(zip(netz['edges'], kanten)):
        kennung, schild, art, land, _ = strassen[zeile[2]]
        if art == 0 and land == 'DE':
            alle.append({'strasse': kennung, 'a': knoten[zeile[0]][1], 'b': knoten[zeile[1]][1],
                         'nummern': {re.sub(r'\D', '', n) for n in nummern.get(i, [schild])}, 'hin': ziel(zeile[6]), 'her': ziel(zeile[5]),
                         'verlauf': [(la / 1e5, lo / 1e5) for la, lo, _ in dekodiere(e['form'], 3)]})
    return alle, stadt


def proben(verlauf):
    """Alle SCHRITT_KM ein Punkt auf dem Verlauf mit seiner Fahrtrichtung (Norden, Osten)."""
    for p, q in zip(verlauf, verlauf[1:]):
        n = max(1, int(km(p, q) / SCHRITT_KM))
        richtung = (q[0] - p[0], (q[1] - p[1]) * math.cos(math.radians(p[0])))
        for k in range(n + 1):
            yield (p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n), richtung


def gruppe_lesen(s3, gruppe):
    """Jede Angabe in einer Zeilengruppe: (Breite, Länge, Nummern der Straße, Nummern auf dem Schild, Namen darauf)."""
    for versuch in range(5):
        try:
            t = pq.ParquetFile(gruppe[0], filesystem=s3).read_row_group(
                gruppe[1], columns=['class', 'routes', 'destinations', 'bbox'], use_threads=False)
            break
        except OSError:
            if versuch == 4:
                raise
            time.sleep(1 + 2 * versuch)
    t = t.filter(pc.and_(pc.is_in(t['class'], value_set=pa.array(['motorway', 'trunk'])),
                         pc.greater(pc.fill_null(pc.list_value_length(t['destinations']), 0), 0)))
    aus = []
    for zeile in t.to_pylist():
        b = zeile['bbox']
        for schild in zeile['destinations']:
            labels = schild['labels'] or []
            namen = tuple(sorted({x['value'] for x in labels if x['type'] == 'unknown'}))
            if namen:
                aus.append((round((b['ymin'] + b['ymax']) / 2, 4), round((b['xmin'] + b['xmax']) / 2, 4),
                            tuple(sorted({r['ref'] for r in zeile['routes'] or [] if r['ref']})),
                            tuple(sorted({x['value'] for x in labels if x['type'] == 'route_ref'})), namen))
    return aus


def laden(alle):
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    dateien = [f.path for f in s3.get_file_info(pafs.FileSelector(AUSGABE)) if f.path.endswith('.parquet')]
    with ThreadPoolExecutor(8) as ex:
        gruppen = [g for fertig in ex.map(lambda d: fuss(s3, d), dateien) for g in fertig]
    kasten = np.array([g[2:] for g in gruppen])
    h = NAH_KM / GRAD_KM
    gebraucht = set()
    for e in alle:
        for (la, lo), _ in proben(e['verlauf']):
            c = math.cos(math.radians(la))
            gebraucht.update(np.nonzero((kasten[:, 0] - h / c <= lo) & (kasten[:, 1] + h / c >= lo) & (kasten[:, 2] - h <= la) & (kasten[:, 3] + h >= la))[0].tolist())
    print(f'{len(gebraucht)} von {len(gruppen)} Zeilengruppen', flush=True)
    with ThreadPoolExecutor(6) as ex:
        return sorted({a for teil in ex.map(lambda g: gruppe_lesen(s3, gruppen[g]), sorted(gebraucht)) for a in teil})


def zaehlen(e, gitter, stadt):
    """Wie oft jede Stadt des Spiels auf den Schildern längs der Etappe steht, in Richtung der Etappe und zurück."""
    hin, her, gesehen = Counter(), Counter(), set()
    for ort, richtung in proben(e['verlauf']):
        for schild in (s for i in (-1, 0, 1) for j in (-1, 0, 1) for s in gitter.get((int(ort[0] * 10) + i, int(ort[1] * 10) + j), [])):
            if schild in gesehen or km(ort, schild) > NAH_KM:
                continue
            autobahnen = [n for n in schild[3] or schild[2] if n.startswith('A')]
            # Stehen zwei Autobahnen darauf, ist offen, welche Stadt zu welcher gehört
            if len(autobahnen) != 1 or re.sub(r'\D', '', autobahnen[0]) not in e['nummern']:
                continue
            gesehen.add(schild)
            for name in schild[4]:
                name = ANDERS.get(name, name)
                da = stadt.get(name)
                if da and km(ort, da) >= AM_ZIEL_KM:
                    voraus = richtung[0] * (da[0] - ort[0]) + richtung[1] * (da[1] - ort[1]) * math.cos(math.radians(ort[0]))
                    (hin if voraus > 0 else her)[name] += 1
    return hin, her


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--arbeit', required=True)
    ap.add_argument('--nur', default='', help='nur diese Autobahnen zeigen (Kennungen aus netz.json, Komma)')
    ap.add_argument('--alle', action='store_true', help='auch die Etappen zeigen, deren Fernziel auf echten Schildern steht')
    a = ap.parse_args()
    nur = set(filter(None, a.nur.split(',')))
    alle, stadt = etappen()
    speicher = os.path.join(a.arbeit, 'fernziele.pkl')
    if os.path.exists(speicher):
        with open(speicher, 'rb') as f:
            schilder = pickle.load(f)
    else:
        schilder = laden(alle)
        with open(speicher, 'wb') as f:
            pickle.dump(schilder, f)
    print(f'{len(schilder)} Angaben auf Wegweisern')
    gitter = {}
    for s in schilder:
        gitter.setdefault((int(s[0] * 10), int(s[1] * 10)), []).append(s)
    mit, steht = 0, 0
    for e in alle:
        for von, nach, ziel, anzahl in zip((e['a'], e['b']), (e['b'], e['a']), (e['hin'], e['her']), zaehlen(e, gitter, stadt)):
            mit += bool(anzahl)
            steht += anzahl[ziel] > 0
            if (not nur or e['strasse'] in nur) and (a.alle or (anzahl and not anzahl[ziel])):
                print(f"{e['strasse']} {von} → {nach}: {ziel} {anzahl[ziel]}-mal; " + ', '.join(f'{n} {z}' for n, z in anzahl.most_common(3)))
    print(f'{2 * len(alle)} Etappen und Richtungen, {mit} mit Schildern in OpenStreetMap; auf {steht} davon steht das Fernziel des Spiels')


if __name__ == '__main__':
    main()

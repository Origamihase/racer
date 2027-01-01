# Wie die Straßen der Karte in Wirklichkeit heißen: die Nummern aus OpenStreetMap (über Overture Maps) je Etappe, als
# Unterlage für tools/map/nummern.mjs.
#
#     python3 -I tools/map/quelle/strassennummern.py --arbeit <Arbeitsordner> [--nur A6,B53] [--alle]
#
# Zu zehn Punkten jeder Etappe (Autobahn und Landstraße, Verlauf aus netz.json) sucht das Skript die nächsten Straßen mit
# Nummer, höchstens WEIT_KM entfernt, und vergleicht sie mit dem, was das Spiel dort zeigt (ROADS und NUMMERN in
# src/map/data.js). Es druckt je Etappe, an wie vielen der zehn Punkte die Nummer des Spiels höchstens NAH_KM weiter weg
# liegt als die nächste, und was dort steht („A6×5 D5×5“); ohne --alle nur, wo es weniger als GUT Punkte sind. Nicht
# jede davon ist falsch: Viele deutsche Autobahnen (A5, A6, A7), die B34 und die Straßen Norwegens und Jordaniens führen
# bei Overture keine Nummer in ihren Strecken, und wo der Linienzug neben der Straße läuft, liegt eine andere näher.
# Jede angezeigte Etappe ist von Hand entschieden.
#
# Overture Maps liegt als GeoParquet auf S3 (öffentlich, ohne Anmeldung, nach Lage sortiert). Gelesen werden nur die
# Zeilengruppen um die Punkte (gut 3.000 von 16.500, rund sechs Minuten); Zwischenspeicher: <Arbeitsordner>/
# strassennummern.pkl. Dazu braucht es pyarrow und numpy.
#
# Lizenz: OpenStreetMap-Daten stehen unter der ODbL (© OpenStreetMap-Mitwirkende); nummern.mjs ist eine daraus
# abgeleitete Datenbank (tools/map/README.md, src/map/credits.js).
import argparse
import json
import math
import os
import pickle
import re
import struct
import time
from concurrent.futures import ThreadPoolExecutor
from itertools import groupby

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.fs as pafs
import pyarrow.parquet as pq

AUSGABE = 'overturemaps-us-west-2/release/2026-12-16.0/theme=transportation/type=segment/'
HIER = os.path.dirname(os.path.abspath(__file__))
PROBEN = [0.05 + 0.1 * k for k in range(10)]  # Anteile der Etappe
WEIT_KM = 6.5
NAH_KM = 1.0
GUT = 9
# Eine Autobahn der Karte darf eine Schnellstraße sein, eine Autobahn in Reichweite geht aber vor (km)
SCHNELLSTRASSE_KM = 1.5
GRAD_KM = 111.2
KLASSEN = ['motorway', 'trunk', 'primary', 'secondary']
# Netze, deren Nummer OpenStreetMap ohne den Buchstaben führt, der auf dem Schild steht
VORSATZ = {'US:I': 'I-', 'US:US': 'US-'}


def dekodiere(text, spalten):
    """Gegenstück zu geo.kodiere: Zeichenkette → Ganzzahl-Tupel."""
    aus, stand, i, c = [], [0] * spalten, 0, 0
    while i < len(text):
        v = schub = 0
        while True:
            b = ord(text[i]) - 63
            i += 1
            v |= (b & 0x1F) << schub
            schub += 5
            if b < 0x20:
                break
        stand[c] += ~(v >> 1) if v & 1 else v >> 1
        c += 1
        if c == spalten:
            aus.append(tuple(stand))
            c = 0
    return aus


def km(a, b):
    return math.hypot((b[0] - a[0]) * GRAD_KM, (b[1] - a[1]) * GRAD_KM * math.cos(math.radians((a[0] + b[0]) / 2)))


def etappen():
    """Jede Etappe auf Autobahn und Landstraße: Name, Art, Nummern im Spiel (erste, zweite Hälfte) und zehn Punkte."""
    netz = json.load(open(os.path.join(HIER, '..', 'netz.json'), encoding='utf8'))
    daten = open(os.path.join(HIER, '..', '..', '..', 'src', 'map', 'data.js'), encoding='utf8').read()

    def tafel(name):
        zeilen = re.search(r'export const %s = \[\n(.*?)\n\];' % name, daten, re.S).group(1).split('\n')
        return [json.loads(z.rstrip(',')) for z in zeilen if z.startswith('[')]
    strassen = {z[0]: z for z in tafel('ROADS')}
    nummern = {z[0]: z[1:] for z in tafel('NUMMERN')}
    knoten = netz['nodes']
    for i, e in enumerate(netz['edges']):
        zeile = strassen[e['road']]
        if zeile[2] not in (0, 1) or 'form' not in e:
            continue
        p = [(la / 1e5, lo / 1e5) for la, lo, _ in dekodiere(e['form'], 3)]
        d = [0.0]
        for a, b in zip(p, p[1:]):
            d.append(d[-1] + km(a, b))
        punkte = []
        for t in PROBEN:
            k = next((k for k in range(1, len(p)) if d[k] >= t * d[-1]), len(p) - 1)
            f = (t * d[-1] - d[k - 1]) / (d[k] - d[k - 1]) if d[k] > d[k - 1] else 0
            punkte.append(tuple(p[k - 1][s] + (p[k][s] - p[k - 1][s]) * f for s in (0, 1)))
        land = '–'.join(knoten[e[s]].get('cc', '?') for s in 'ab')
        yield {'i': i, 'strasse': e['road'], 'name': f"{e['a']} – {e['b']} [{land}]", 'autobahn': zeile[2] == 0,
               'nummern': nummern.get(i, [zeile[1]] * 2), 'punkte': punkte, 'km': d[-1]}


def fuss(s3, datei):
    """Ausdehnung jeder Zeilengruppe einer Datei (aus ihrer Fußzeile)."""
    md = pq.ParquetFile(datei, filesystem=s3).metadata
    spalte = {md.row_group(0).column(c).path_in_schema: c for c in range(md.num_columns)}
    aus = []
    for g in range(md.num_row_groups):
        st = {k: md.row_group(g).column(spalte['bbox.' + k]).statistics for k in ('xmin', 'xmax', 'ymin', 'ymax')}
        aus.append((datei, g, st['xmin'].min, st['xmax'].max, st['ymin'].min, st['ymax'].max))
    return aus


def linie(wkb):
    bo = '<' if wkb[0] == 1 else '>'
    if struct.unpack(bo + 'I', wkb[1:5])[0] & 0xFF != 2:
        return None
    n = struct.unpack(bo + 'I', wkb[5:9])[0]
    return np.frombuffer(wkb, dtype=bo + 'f8', count=2 * n, offset=9).reshape(-1, 2)


def gruppe_lesen(s3, gruppe, punkte):
    """Je Punkt [(Schlüssel, Breite, Länge)] die kürzeste Entfernung (km) zu jeder Nummer (Klasse, Netz, Nummer)."""
    for versuch in range(5):
        try:
            t = pq.ParquetFile(gruppe[0], filesystem=s3).read_row_group(
                gruppe[1], columns=['class', 'routes', 'geometry', 'bbox'], use_threads=False)
            break
        except OSError:
            if versuch == 4:
                raise
            time.sleep(1 + 2 * versuch)
    t = t.filter(pc.and_(pc.is_in(t['class'], value_set=pa.array(KLASSEN)),
                         pc.greater(pc.fill_null(pc.list_value_length(t['routes']), 0), 0)))
    if not t.num_rows:
        return {}
    kasten = t['bbox'].combine_chunks()
    x0, x1, y0, y1 = (kasten.field(k).to_numpy(zero_copy_only=False) for k in ('xmin', 'xmax', 'ymin', 'ymax'))
    klasse, strecken, form, aus, wege = t['class'].to_pylist(), t['routes'], t['geometry'], {}, {}
    for schluessel, la, lo in punkte:
        c, h = math.cos(math.radians(la)), WEIT_KM / GRAD_KM
        beste = aus.setdefault(schluessel, {})
        nah = np.nonzero((x0 - h / c <= lo) & (x1 + h / c >= lo) & (y0 - h <= la) & (y1 + h >= la))[0]
        for j in nah.tolist():
            if j not in wege:  # erst hier auspacken: Die meisten Zeilen liegen an keinem Punkt
                wege[j] = ({(klasse[j], r['network'] or '', r['ref']) for r in strecken[j].as_py() if r['ref']}, linie(form[j].as_py()))
            namen, weg = wege[j]
            if weg is None or not namen:
                continue
            x, y = (weg[:, 0] - lo) * c * GRAD_KM, (weg[:, 1] - la) * GRAD_KM
            dx, dy = np.diff(x), np.diff(y)
            q = np.maximum(dx * dx + dy * dy, 1e-12)
            f = np.clip(-(x[:-1] * dx + y[:-1] * dy) / q, 0, 1)
            d = float(np.sqrt(np.min((x[:-1] + f * dx) ** 2 + (y[:-1] + f * dy) ** 2)))
            for n in namen:
                if d < min(WEIT_KM, beste.get(n, WEIT_KM)):
                    beste[n] = d
    return aus


def laden(alle):
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    dateien = [f.path for f in s3.get_file_info(pafs.FileSelector(AUSGABE)) if f.path.endswith('.parquet')]
    with ThreadPoolExecutor(8) as ex:
        gruppen = [g for fertig in ex.map(lambda d: fuss(s3, d), dateien) for g in fertig]
    rand = 0.02
    kasten = np.array([g[2:] for g in gruppen])
    je = {}
    for e in alle:
        for k, (la, lo) in enumerate(e['punkte']):
            trifft = (kasten[:, 0] - rand <= lo) & (kasten[:, 1] + rand >= lo) & (kasten[:, 2] - rand <= la) & (kasten[:, 3] + rand >= la)
            for g in np.nonzero(trifft)[0].tolist():
                je.setdefault(g, []).append(((e['i'], k), la, lo))
    print(f'{len(je)} von {len(gruppen)} Zeilengruppen', flush=True)
    funde = {}
    with ThreadPoolExecutor(6) as ex:
        for teil in ex.map(lambda g: gruppe_lesen(s3, gruppen[g], je[g]), sorted(je)):
            for schluessel, beste in teil.items():
                ziel = funde.setdefault(schluessel, {})
                for n, d in beste.items():
                    ziel[n] = min(d, ziel.get(n, d))
    return funde


def glatt(nummer):
    """„A 7“, „A7“ → A7; die Buchstaben und Zeichen vor Landesnummern (Kt72, BC-99, I/8, H13) fallen weg."""
    n = re.sub(r'[^A-Z0-9]', '', nummer.upper())
    return re.sub(r'^(KT|VT|RV|H|BC|MEX|I(?=8$))(?=\d)', '', n)


def am_punkt(beste, autobahn):
    """{Nummer: Entfernung} an einem Punkt; E-Straßen nur, wo es nichts anderes gibt oder das Schild sie zeigt."""
    aus = {}
    for (klasse, netz, ref), d in beste.items():
        if autobahn and klasse not in KLASSEN[:2]:
            continue
        for r in re.split(r'[;/](?!\d+$)', ref):
            n = glatt(VORSATZ.get(netz, '') + r)
            aus[n] = min(aus.get(n, 99), d + (SCHNELLSTRASSE_KM if autobahn and klasse != 'motorway' else 0))
    return aus


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--arbeit', required=True)
    ap.add_argument('--nur', default='', help='nur diese Straßen (Kennungen aus netz.json, Komma); ohne Zwischenspeicher')
    ap.add_argument('--alle', action='store_true', help='auch die Etappen zeigen, die stimmen')
    a = ap.parse_args()
    nur = set(filter(None, a.nur.split(',')))
    alle = [e for e in etappen() if not nur or e['strasse'] in nur]
    speicher = os.path.join(a.arbeit, 'strassennummern.pkl')
    if not nur and os.path.exists(speicher):
        with open(speicher, 'rb') as f:
            funde = pickle.load(f)
    else:
        funde = laden(alle)
        if not nur:
            with open(speicher, 'wb') as f:
                pickle.dump(funde, f)
    stimmt = 0
    for e in alle:
        zeile, gut = [], 0
        for k in range(len(PROBEN)):
            soll = glatt(e['nummern'][0 if k < len(PROBEN) / 2 else 1])
            da = am_punkt(funde.get((e['i'], k), {}), e['autobahn'])
            if not da:
                zeile.append('–')
                continue
            m = min(da.values())
            gut += da.get(soll, 99) <= m + NAH_KM
            naechste = sorted(n for n, d in da.items() if d <= m + 0.15)
            zeile.append('+'.join(([n for n in naechste if not re.match(r'E\d', n)] or naechste)[:3]))
        stimmt += gut >= GUT
        if a.alle or gut < GUT:
            folge = ' '.join(f'{n}×{len(list(g))}' for n, g in groupby(zeile))
            print(f"{gut:2d}/10 {'/'.join(dict.fromkeys(e['nummern']))} [{e['strasse']}] {e['name']} {e['km']:.0f} km: {folge}")
    print(f'{stimmt} von {len(alle)} Etappen: die Nummer stimmt an mindestens {GUT} von {len(PROBEN)} Punkten')


if __name__ == '__main__':
    main()

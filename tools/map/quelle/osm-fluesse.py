# Flüsse Europas aus OpenStreetMap (über Overture Maps, Thema base/water) für tools/map/wasser.mjs.
#
#     python3 -I tools/map/quelle/osm-fluesse.py --arbeit <Arbeitsordner> [--neu]
#
# Schreibt <Arbeitsordner>/osm-fluesse.geojson: je Fluss eine durchgehende Linie (der Hauptlauf, dazu lange Arme
# gleichen Namens) mit Namen (deutsch, wo OpenStreetMap name:de führt) und seiner Länge in km. Natural Earth, die alte
# Quelle, kennt in Deutschland nur Stücke: die Nahe mit 31 km statt 125, die Aller mit 105 statt 260, Havel, Lech,
# Altmühl und Dutzende mehr gar nicht.
#
# Ablauf:
# 1. Laden: Overture Maps liegt als GeoParquet auf S3 (öffentlich, ohne Anmeldung, nach Lage sortiert). Gelesen werden
#    nur die Zeilengruppen, deren Ausdehnung EUROPA berührt, darin waterway=river (Untertyp und Klasse „river“) und
#    waterway=canal (Klasse „canal“, nur als Verbinder, Schritt 3) als Linien, in einem zweiten Lauf die benannten
#    waterway=stream (Schritt 2); Gräben und Uferflächen fallen weg. Jeder OSM-Weg wird schon hier auf VOR_KM
#    vereinfacht (die Enden bleiben, an ihnen hängt der Zusammenhang). Zwischenspeicher: <Arbeitsordner>/osm-wege.pkl
#    und osm-baeche.pkl (--neu lädt beide neu; je rund 7 GB Download, gut 5 Minuten). Abschnitte mit eigenem Namen, die
#    der Hauptlauf eines Flusses sind (ABSCHNITTE: die Müritz-Elde-Wasserstraße, ein Kanal, ist die Elde), heißen wie er.
# 2. Zusammensetzen: Ein Fluss ist in OSM eine Kette vieler Wege. Wege, die sich an ihren Enden berühren und denselben
#    Namen tragen (name oder name:de gleich), gehören zusammen – so bleibt die Oder eine, ob ihre Wege in Polen
#    name:de führen oder nicht, und die kroatische Odra heißt nicht Oder. Name des Flusses: das name:de der meisten
#    Kilometer, sonst name (in fremder Schrift name:en), ohne Artikel und Gattungswort („La Loire“ → Loire, „Río
#    Tajo“ → Tajo; bei zweisprachigen Namen der erste; Kyrillisch und Griechisch ohne name:en in deutscher Umschrift).
#    Bäche: In OSM ist mancher Fluss ganz oder zum Teil als stream erfasst (der Rhin, die Baunach, die Wern). Ein
#    Stück aus Bächen bleibt, wenn es einen Fluss gleichen Namens fortsetzt oder mit seinesgleichen BACH_KM lang ist;
#    die vielen kurzen Bäche fallen weg. Gleiche Namen weit auseinander (NAME_NAH_KM) sind getrennte Flüsse: Nennt
#    sie nur das name:de so (die Vesdre heißt auf Deutsch Weser), heißen sie nach ihrem name.
# 3. Lücken: Freie Enden zweier Stücke desselben Namens, weniger als LUECKE_WEG_KM auseinander, verbindet der kürzeste
#    Weg über andere Flusswege und Kanäle der Gegend (Wehre, Inseln, Seitenkanäle wie am Oberrhein, Norder- und
#    Süderelbe), höchstens UMWEG-mal so lang wie die Luftlinie; zwischen zwei Stücken ab GROSS_KM bis LUECKE_GROSS_KM
#    (Oberrhein zwischen Basel und Breisach). Findet sich kein Weg, bis LUECKE_KM gerade (Kartierlücken; an Bächen nur
#    BACH_LUECKE_KM). Größere Lücken bis SEE_KM zwischen Stücken ab SEE_STUECK_KM und SEE_REST_KM (die Havel durch ihre
#    Seen, der Rhin durch den Ruppiner See, in OSM nur Flächen ohne Linie): Weg auf einem Raster von SEE_RASTER_KM
#    durch die Wasserflächen der Gegend (Overture, Zwischenspeicher osm-seen.pkl), höchstens SEE_LAND_KM über Land.
#    Kein Lückenschluss läuft weiter als FREMD_KM auf einem Fluss anderen Namens: Sonst wurden zwei Flüsse gleichen
#    Namens über einen dritten eins (Lignon du Velay und Lignon du Forez 34 km auf der Loire). Seitenarme (Stücke unter ARM_NAH_MAX_KM, keine ARM_NAH_KM neben
#    einem längeren desselben Namens) suchen keine Lücken: Ein Mühlgraben am Oberlauf würde sonst über andere Flüsse
#    zum neuen fernen Ende, und der Hauptlauf nähme den Umweg mit.
# 4. Hauptlauf: der längste Weg durch das Netz eines Flusses (zweimal Dijkstra), Nebenarme und Inseln fallen weg.
#    Weitere Läufe gleichen Namens bleiben, wenn sie mindestens ARM_KM lang sind und ARM_ABSTAND_KM neben dem
#    Hauptlauf liegen (Mündungsarme). Die Länge des Flusses ist die seines Hauptlaufs.
# 5. Doppel: Ein Fluss, der zu mehr als DOPPEL_ANTEIL näher als DOPPEL_KM an einem längeren liegt (Altarme, Nebenarme
#    mit eigenem Namen), fällt weg. Zeitweise trockene Flüsse (Ramblas, Wadis) ebenso. Wo ein Fluss weiter als FREMD_KM
#    auf einem längeren anderen Namens liegt (ein Bett, zwei Namen in OSM), fällt das Stück weg; zuletzt die Prüfung,
#    dass keiner mehr so liegt (auch in tools/flusskarte-test.mjs).
# 6. Ausgabe: alle Flüsse ab MIN_KM, Koordinaten auf 1e-5 Grad. Was die Karte davon zeigt, entscheidet wasser.mjs
#    (Länge und Abstand zum Straßennetz).
#
# Lizenz: OpenStreetMap-Daten stehen unter der ODbL (© OpenStreetMap-Mitwirkende); water-data.js ist eine daraus
# abgeleitete Datenbank (tools/map/README.md, src/map/credits.js).
import argparse
import heapq
import json
import math
import os
import pickle
import re
import struct
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pyarrow.compute as pc
import pyarrow.fs as pafs
import pyarrow.parquet as pq

RELEASE = 'overturemaps-us-west-2/release/2026-11-18.0/theme=base/type=water/'
EUROPA = (-26.0, 33.5, 46.0, 72.0)  # Länge, Breite – wie EUROPE in wasser.mjs
VOR_KM = 0.015  # Vereinfachung je Weg beim Laden (wasser.mjs vereinfacht danach auf 0,12 km und gröber)
LUECKE_KM = 4.0
LUECKE_WEG_KM = 15.0
ARM_NAH_KM = 0.5  # ein Stück unter ARM_NAH_MAX_KM, so nah an einem längeren desselben Namens, ist ein Seitenarm
ARM_NAH_MAX_KM = 5.0
GROSS_KM = 50.0  # zwischen zwei so langen Stücken desselben Namens …
LUECKE_GROSS_KM = 60.0  # … wird eine Lücke bis hierher gesucht (Oberrhein: Restrhein neben dem Rheinseitenkanal)
UMWEG = 2.5
FANG_KM = 0.04  # so nah an einem anderen Weg gilt ein Wegende als angeschlossen (Schritt 3)
KANAL = 1.3  # Kosten je km Kanal gegenüber Fluss beim Lückenschluss
VERWANDT = 0.5  # Kosten je km eines Wegs, dessen Name den des Flusses enthält
RUNDEN = 4
SEE_KM = 25.0  # Lücken bis hierher zwischen Stücken ab SEE_STUECK_KM: Weg durch die Wasserflächen der Gegend
SEE_STUECK_KM = 10.0  # das längere der beiden Stücke …
SEE_REST_KM = 1.0  # … und das kürzere
SEE_RASTER_KM = 0.05
SEE_LAND = 20.0
SEE_LAND_KM = 1.0
ARM_KM = 15.0
ARM_ABSTAND_KM = 2.0
DOPPEL_KM = 1.0
DOPPEL_ANTEIL = 0.5
MIN_KM = 15.0
FREMD_KM = 1.0  # so weit darf ein Lückenschluss auf einem Fluss anderen Namens laufen (eine Mündung, ein Wehr) …
FREMD = 4.0  # … und so viel kostet dort ein km
FREMD_NAH_KM = 0.1  # so nah an der Linie eines anderen Flusses liegt ein Weg auf ihm (Lückenschluss durch Seen, Prüfung)
BACH_KM = 50.0  # ein Fluss nur aus Bächen (waterway=stream: Baunach, Wern, Salm) zählt ab dieser Länge …
BACH_STUECK_KM = 10.0  # … wenn eines seiner Stücke so lang ist
GRABEN = re.compile(r'graben|kanal|canal|fossé|rigole|drain', re.I)  # Bäche mit solchen Namen sind Gräben
BACH_LUECKE_KM = 1.0  # Lücken an Bächen schließt höchstens so weit eine Gerade (sonst LUECKE_KM)
NAME_NAH_KM = 60.0  # Stücke gleichen Namens bis so weit auseinander sind ein Fluss (Namenskollision, Schritt 2)
# Abschnitte eines Flusses mit eigenem Namen in OSM, die sein Hauptlauf sind: die Elde fließt von der Müritz bis Dömitz
# als Wasserstraße (ein Kanal), der Rhin heißt am Oberlauf Rheinsberger Rhin, unterhalb von Fehrbellin Alter Rhin
ABSCHNITTE = {'Müritz-Elde-Wasserstraße': 'Elde', 'Rheinsberger Rhin': 'Rhin', 'Alter Rhin': 'Rhin'}
KM = 111.32
RAD = math.pi / 180
NUR = set()
STAT = {}


def log(*a):
    print(*a, file=sys.stderr, flush=True)


# --- 1. Laden ----------------------------------------------------------------------------------------------------
def wkb_linien(b):
    """LineString / MultiLineString aus WKB (little oder big endian) → Liste von (n, 2)-Arrays; sonst []."""
    def eine(off):
        bo = '<' if b[off] == 1 else '>'
        typ = struct.unpack_from(bo + 'I', b, off + 1)[0] & 0xFFFF
        if typ == 2:
            n = struct.unpack_from(bo + 'I', b, off + 5)[0]
            a = np.frombuffer(b, dtype=np.dtype(bo + 'f8'), count=2 * n, offset=off + 9).reshape(n, 2)
            return [a.astype(np.float64)], off + 9 + 16 * n
        if typ == 5:
            n = struct.unpack_from(bo + 'I', b, off + 5)[0]
            off += 9
            out = []
            for _ in range(n):
                L, off = eine(off)
                out += L
            return out, off
        return [], len(b)
    try:
        return eine(0)[0]
    except Exception:
        return []


def dp(P, tol_km):
    """Douglas-Peucker in km (P: (n, 2) Länge, Breite)."""
    n = len(P)
    if n <= 2:
        return P
    c = math.cos(float(P[:, 1].mean()) * RAD)
    X = np.column_stack((P[:, 0] * c * KM, P[:, 1] * KM))
    keep = np.zeros(n, bool)
    keep[0] = keep[-1] = True
    st = [(0, n - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2:
            continue
        A, B = X[a], X[b]
        d = B - A
        l2 = float(d @ d)
        Q = X[a + 1:b] - A
        if l2 > 0:
            t = np.clip((Q @ d) / l2, 0, 1)
            e = Q - np.outer(t, d)
        else:
            e = Q
        dd = np.einsum('ij,ij->i', e, e)
        i = int(np.argmax(dd))
        if dd[i] > tol_km * tol_km:
            k = a + 1 + i
            keep[k] = True
            st += [(a, k), (k, b)]
    return P[keep]


def laden(arbeit, baeche=False):
    """Wege als Liste (name, name:de, name:en, Kanal?, zeitweise?, Punkte); baeche: statt dessen die benannten Bäche
    (waterway=stream, Zwischenspeicher osm-baeche.pkl)."""
    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    dateien = sorted(f.path for f in s3.get_file_info(pafs.FileSelector(RELEASE)) if f.path.endswith('.parquet'))
    gruppen = []
    for p in dateien:
        md = pq.ParquetFile(p, filesystem=s3).metadata
        nm = [md.row_group(0).column(i).path_in_schema for i in range(md.row_group(0).num_columns)]
        ix = {n: i for i, n in enumerate(nm)}
        for r in range(md.num_row_groups):
            g = md.row_group(r)
            s = lambda n, k: getattr(g.column(ix[n]).statistics, k)
            if s('bbox.xmax', 'max') >= EUROPA[0] and s('bbox.xmin', 'min') <= EUROPA[2] and s('bbox.ymax', 'max') >= EUROPA[1] and s('bbox.ymin', 'min') <= EUROPA[3]:
                gruppen.append((p, r))
    log(f'{len(gruppen)} Zeilengruppen berühren Europa')

    def lies(pr):
        p, r = pr
        for versuch in range(4):
            try:
                tb = pq.ParquetFile(p, filesystem=s3).read_row_group(r, columns=['subtype', 'class', 'names', 'is_intermittent', 'geometry', 'bbox'])
                break
            except Exception as e:  # die Leitung reißt bei 7 GB gelegentlich ab
                if versuch == 3:
                    raise
                log('neu', p[-20:], r, e)
                time.sleep(2 + 5 * versuch)
        if baeche:
            tb = tb.filter(pc.and_(pc.equal(tb['subtype'], 'stream'), pc.equal(tb['class'], 'stream')))
        else:
            fluss = pc.and_(pc.equal(tb['subtype'], 'river'), pc.equal(tb['class'], 'river'))
            kanal = pc.and_(pc.equal(tb['subtype'], 'canal'), pc.equal(tb['class'], 'canal'))
            tb = tb.filter(pc.or_(fluss, kanal))
        out = []
        for row in tb.select(['class', 'names', 'is_intermittent', 'geometry', 'bbox']).to_pylist():
            bb = row['bbox']
            if bb['xmax'] < EUROPA[0] or bb['xmin'] > EUROPA[2] or bb['ymax'] < EUROPA[1] or bb['ymin'] > EUROPA[3]:
                continue
            nm = row['names'] or {}
            prim = (nm.get('primary') or '').strip()
            sprachen = dict(nm.get('common') or [])
            de = (sprachen.get('de') or '').strip()
            en = (sprachen.get('en') or '').strip()
            if baeche and not (prim or de):
                continue
            for L in wkb_linien(row['geometry']):
                if len(L) >= 2:
                    out.append((prim, de, en, row['class'] == 'canal', bool(row['is_intermittent']), dp(L, VOR_KM)))
        return out

    wege = []
    t0 = time.time()
    with ThreadPoolExecutor(8) as ex:
        for i, w in enumerate(ex.map(lies, gruppen)):
            wege += w
            if i % 100 == 0:
                log(f'  {i}/{len(gruppen)} Gruppen, {len(wege)} Wege, {time.time() - t0:.0f} s')
    # gleiche Reihenfolge bei jedem Lauf
    wege.sort(key=lambda w: (w[0], w[1], w[3], round(float(w[5][0, 0]), 6), round(float(w[5][0, 1]), 6), len(w[5]), round(float(w[5][-1, 0]), 6)))
    with open(os.path.join(arbeit, 'osm-baeche.pkl' if baeche else 'osm-wege.pkl'), 'wb') as f:
        pickle.dump(wege, f, protocol=5)
    return wege


# --- Hilfen -------------------------------------------------------------------------------------------------------
def km_len(P):
    c = np.cos(np.radians((P[1:, 1] + P[:-1, 1]) / 2))
    return float(np.hypot((P[1:, 0] - P[:-1, 0]) * c, P[1:, 1] - P[:-1, 1]).sum() * KM)


def km_ab(a, b):
    c = math.cos((a[1] + b[1]) / 2 * RAD)
    return math.hypot((a[0] - b[0]) * c, a[1] - b[1]) * KM


def schluessel(p):
    return (round(float(p[0]) * 1e6), round(float(p[1]) * 1e6))


VORSATZ = re.compile(r"^(?:(?:la|le|les|il|lo|el|río|rio|riu|fiume|torrente|rivière|riviere|râul|rîul|raul|river|oued|afon|abhainn)\s+|l['’]\s*)", re.I)


# Kyrillisch und Griechisch in deutscher Umschrift (Duden: Wolga, Dnepr, Wilija); Ukrainisch erkennt man an і, ї, є, ґ
# (г → h, и → y, й → j)
KYR = dict(zip('абвгдезийклмнопрстуфцыэ', ['a', 'b', 'w', 'g', 'd', 'e', 's', 'i', 'i', 'k', 'l', 'm', 'n', 'o', 'p', 'r',
                                             's', 't', 'u', 'f', 'z', 'y', 'e']))
KYR.update({'ё': 'jo', 'ж': 'sch', 'х': 'ch', 'ч': 'tsch', 'ш': 'sch', 'щ': 'schtsch', 'ъ': '', 'ь': '', 'ю': 'ju',
            'я': 'ja', 'і': 'i', 'ї': 'ji', 'є': 'je', 'ґ': 'g', 'ў': 'u', 'ђ': 'dj', 'ј': 'j', 'љ': 'lj', 'њ': 'nj',
            'ћ': 'ć', 'џ': 'dž', 'ѓ': 'gj', 'ќ': 'kj', 'ѕ': 'dz'})
GRI = {'α': 'a', 'β': 'v', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'ζ': 'z', 'η': 'i', 'θ': 'th', 'ι': 'i', 'κ': 'k', 'λ': 'l',
       'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's', 'ς': 's', 'τ': 't', 'υ': 'y', 'φ': 'f',
       'χ': 'ch', 'ψ': 'ps', 'ω': 'o', 'ά': 'a', 'έ': 'e', 'ή': 'i', 'ί': 'i', 'ό': 'o', 'ύ': 'y', 'ώ': 'o', 'ϊ': 'i',
       'ϋ': 'y', 'ΐ': 'i', 'ΰ': 'y'}


def umschrift(n):
    """Kyrillische und griechische Namen in lateinischer Schrift (deutsche Umschrift), sonst n."""
    ukr = any(ch in 'іїєґІЇЄҐ' for ch in n)
    out = []
    for i, ch in enumerate(n):
        lo = ch.lower()
        if lo in KYR or lo in GRI:
            t = KYR.get(lo, GRI.get(lo))
            if ukr and lo in 'гий':
                t = {'г': 'h', 'и': 'y', 'й': 'j'}[lo]
            # е am Wortanfang und nach Vokal: je (Jenissei)
            if lo == 'е' and (i == 0 or not n[i - 1].isalpha() or n[i - 1].lower() in 'аеёиоуыэюяіїє'):
                t = 'je'
            out.append(t[:1].upper() + t[1:] if ch != lo else t)
        else:
            out.append(ch)
    return ''.join(out)


def anzeige(prim, en):
    """Name ohne Artikel und Gattungswort, bei zweisprachigen Namen der erste, fremde Schrift als name:en oder in
    Umschrift."""
    n = prim
    if n and not all(ord(ch) < 0x370 or ch in '’' for ch in n):
        n = en if en and all(ord(ch) < 0x370 or ch in '’' for ch in en) else umschrift(n)
    n = re.split(r'\s+/\s+|\s+-\s+|;', n)[0].strip()
    m = VORSATZ.match(n)
    if m and len(n) > m.end():
        n = n[m.end():]
        n = n[0].upper() + n[1:]
    n = re.sub(r'\s+(river|rivière)$', '', n, flags=re.I)
    return n.strip()


# --- 2. Zusammensetzen --------------------------------------------------------------------------------------------
def zusammensetzen(wege):
    """Flüsse: Liste von {name, kanten: [Index der Wege]}; Kanäle und namenlose Wege gehören zu keinem. Bäche
    (waterway=stream) gehören zum Fluss, dessen Namen sie tragen und an dessen Wege sie stoßen (der Rhin ist in OSM
    nur auf 14 von 125 km ein river); Stücke nur aus Bächen zählen erst ab BACH_KM (die Baunach, nicht die Bäche)."""
    idx = [i for i, w in enumerate(wege) if not w[3] and (w[0] or w[1])]
    up = {i: i for i in idx}

    def find(a):
        while up[a] != a:
            up[a] = up[up[a]]
            a = up[a]
        return a
    an = {}
    for i in idx:
        P = wege[i][5]
        for p in (P[0], P[-1]):
            an.setdefault(schluessel(p), []).append(i)
    for L in an.values():
        for x in range(len(L)):
            for y in range(x + 1, len(L)):
                a, b = wege[L[x]], wege[L[y]]
                if (a[0] and a[0] == b[0]) or (a[1] and a[1] == b[1]):
                    ra, rb = find(L[x]), find(L[y])
                    if ra != rb:
                        up[max(ra, rb)] = min(ra, rb)
    T = {}
    for i in idx:
        T.setdefault(find(i), []).append(i)
    fl = []
    for ks in T.values():
        de, prim = {}, {}
        for i in ks:
            w = wege[i]
            L = km_len(w[5])
            if w[1]:
                de[w[1]] = de.get(w[1], 0) + L
            if w[0]:
                n = anzeige(w[0], w[2])
                prim[n] = prim.get(n, 0) + L
        tot = sum(km_len(wege[i][5]) for i in ks)
        haupt = max(prim, key=lambda n: (prim[n], n)) if prim else ''
        if de and sum(de.values()) >= 0.3 * tot:
            name = max(de, key=lambda n: (de[n], n))
        else:
            name = haupt or (max(de, key=lambda n: (de[n], n)) if de else '')
        if not anzeige(name, ''):
            continue
        box = [min(float(wege[i][5][:, 0].min()) for i in ks), min(float(wege[i][5][:, 1].min()) for i in ks),
               max(float(wege[i][5][:, 0].max()) for i in ks), max(float(wege[i][5][:, 1].max()) for i in ks)]
        fl.append({'name': anzeige(name, ''), 'haupt': anzeige(haupt, ''), 'wege': sorted(ks), 'km': tot, 'box': box,
                   'bach': all(wege[i][6] for i in ks)})
    fl = baeche_waehlen(fl)
    namen_trennen(fl)
    return fl


def box_km(a, b):
    """Abstand zweier Rechtecke (Länge, Breite) in km, 0 bei Überlappung."""
    c = math.cos((a[1] + a[3]) / 2 * RAD)
    dx = max(0.0, max(a[0], b[0]) - min(a[2], b[2])) * c
    dy = max(0.0, max(a[1], b[1]) - min(a[3], b[3]))
    return math.hypot(dx, dy) * KM


def gruppen(L, km):
    """Stücke L (mit box) in Gruppen, deren Rechtecke einander (über andere) bis km nahe kommen."""
    up = list(range(len(L)))

    def find(a):
        while up[a] != a:
            up[a] = up[up[a]]
            a = up[a]
        return a
    z = km / KM
    g = {}
    for x, f in enumerate(L):
        b = f['box']
        for i in range(int((b[0] - z * 3) // z), int((b[2] + z * 3) // z) + 1):
            for j in range(int((b[1] - z) // z), int((b[3] + z) // z) + 1):
                for y in g.get((i, j), ()):
                    if find(x) != find(y) and box_km(b, L[y]['box']) <= km:
                        up[find(x)] = find(y)
        for i in range(int(b[0] // z), int(b[2] // z) + 1):
            for j in range(int(b[1] // z), int(b[3] // z) + 1):
                g.setdefault((i, j), []).append(x)
    G = {}
    for x in range(len(L)):
        G.setdefault(find(x), []).append(L[x])
    return list(G.values())


def baeche_waehlen(fl):
    """Stücke nur aus Bächen bleiben, wenn sie einen Fluss gleichen Namens bis LUECKE_WEG_KM weit fortsetzen (Rhin,
    Nuthe, Dreisam) oder mit ihresgleichen bis LUECKE_WEG_KM auseinander BACH_KM lang sind, eines davon BACH_STUECK_KM
    (Baunach, Wern: in OSM von Wehr zu Wehr geteilt), außer Gräben (der Letschiner Hauptgraben im Oderbruch). Die
    vielen kurzen Bäche fallen weg."""
    fluss = [f for f in fl if not f['bach']]
    je = {}
    for f in fl:
        je.setdefault(f['name'], []).append(f)
    out = list(fluss)
    for name, L in je.items():
        b = [f for f in L if f['bach']]
        if not b or sum(f['km'] for f in L) < MIN_KM:
            continue
        graben = GRABEN.search(name)
        for g in gruppen(L, LUECKE_WEG_KM):
            if any(not f['bach'] for f in g) or (not graben and sum(f['km'] for f in g) >= BACH_KM and max(f['km'] for f in g) >= BACH_STUECK_KM):
                out += [f for f in g if f['bach']]
    log(f'Bäche: {len(out) - len(fluss)} von {len(fl) - len(fluss)} Stücken gehören zu einem Fluss')
    return out


def namen_trennen(fl):
    """Zwei Flüsse, die nur das deutsche name:de gleich nennt (die belgische Vesdre heißt auf Deutsch Weser): Stücke
    eines Namens, die weiter als NAME_NAH_KM auseinander liegen, sind getrennte Flüsse; tragen in einer solchen Gruppe
    weniger als die Hälfte der km den Namen auch als name (in Eupen heißt die Vesdre auch so Weser) und gibt es eine
    längere, in der es mehr sind, heißt sie nach dem name der meisten km."""
    je = {}
    for f in fl:
        je.setdefault(f['name'], []).append(f)
    neu = 0
    for name, L in je.items():
        if len(L) < 2:
            continue
        G = gruppen(L, NAME_NAH_KM)
        if len(G) < 2:
            continue
        eigen = []
        for g in G:
            km = sum(f['km'] for f in g)
            eigen.append((km, sum(f['km'] for f in g if f['haupt'] == name) >= 0.5 * km, g))
        lang = max((km for km, e, _ in eigen if e), default=0)
        for km, e, g in eigen:
            if not e and km < lang:
                je_haupt = {}
                for f in g:
                    if f['haupt']:
                        je_haupt[f['haupt']] = je_haupt.get(f['haupt'], 0) + f['km']
                if not je_haupt:
                    continue
                neu_name = max(je_haupt, key=lambda n: (je_haupt[n], n))
                for f in g:
                    f['name'] = neu_name
                    neu += 1
    log(f'Namen: {neu} Stücke heißen nach ihrem name statt nach einem fremden name:de')


# --- 3. Lücken ----------------------------------------------------------------------------------------------------
class Gitter:
    def __init__(self, zelle):
        self.z = zelle
        self.m = {}

    def add(self, item, x0, y0, x1, y1):
        z = self.z
        for i in range(int(math.floor(x0 / z)), int(math.floor(x1 / z)) + 1):
            for j in range(int(math.floor(y0 / z)), int(math.floor(y1 / z)) + 1):
                self.m.setdefault((i, j), []).append(item)

    def query(self, x0, y0, x1, y1):
        z = self.z
        out = set()
        for i in range(int(math.floor(x0 / z)), int(math.floor(x1 / z)) + 1):
            for j in range(int(math.floor(y0 / z)), int(math.floor(y1 / z)) + 1):
                out.update(self.m.get((i, j), ()))
        return out


def fremd(w, name):
    """Ist der Weg w ein Fluss (oder Bach) anderen Namens als name? Kanäle und namenlose Wege sind es nicht, Wege, deren
    Name den des Flusses enthält (Norderelbe für die Elbe), auch nicht."""
    if w[3] or not (w[0] or w[1]) or not name:
        return False
    n = name.lower()
    return n not in w[0].lower() and n not in w[1].lower() and n != anzeige(w[0], w[2]).lower()


def weg_suchen(wege, gitter, p, q, ohne=frozenset(), name=''):
    """Kürzester Weg von p nach q über die Flusswege und Kanäle der Gegend, ohne die Wege der beiden Stücke (ohne; sonst
    liefe der Lückenschluss eines Seitenarms den Fluss entlang zurück und der Hauptlauf doppelt): Punkte oder None.
    Auf Flüssen anderen Namens höchstens FREMD_KM: Sonst liefe ein Lignon 34 km auf der Loire zum anderen Lignon."""
    luft = km_ab(p, q)
    grenze = UMWEG * luft + 1.0
    rand = luft / KM * 0.6 + 0.03
    x0, x1 = min(p[0], q[0]) - rand / math.cos(p[1] * RAD), max(p[0], q[0]) + rand / math.cos(p[1] * RAD)
    y0, y1 = min(p[1], q[1]) - rand, max(p[1], q[1]) + rand
    ws = sorted(gitter.query(x0, y0, x1, y1) - ohne)
    if len(ws) > 30000:
        return None
    lage = {}
    adj = {}

    def kn(pt):
        k = schluessel(pt)
        if k not in lage:
            lage[k] = (float(pt[0]), float(pt[1]))
            adj[k] = []
        return k

    def kante(a, b, L, f, fr):
        # Kante mit Kosten L·f; fr: so viele km davon liegen auf einem Fluss anderen Namens
        adj[a].append((b, L * f, L if fr else 0.0))
        adj[b].append((a, L * f, L if fr else 0.0))
    segs = []
    for i in ws:
        P = wege[i][5]
        f = KANAL if wege[i][3] else 1.0
        # Wege, deren Name den des Flusses enthält (Norderelbe für die Elbe), zählen weniger: der Hauptlauf durch Hamburg
        # ist die Norderelbe, nicht der kürzere Weg über Süderelbe und Köhlbrand
        if name and (name.lower() in wege[i][0].lower() or name.lower() in wege[i][1].lower()):
            f *= VERWANDT
        fr = fremd(wege[i], name)
        if fr:
            f *= FREMD
        ks = [kn(pt) for pt in P]
        for a, b in zip(ks, ks[1:]):
            if a != b:
                kante(a, b, km_ab(lage[a], lage[b]), f, fr)
                segs.append((a, b, f, fr))
    # Wegenden, die auf einem anderen Weg enden (Mündungen mitten auf einem Weg): an dessen Strecke anschließen
    sg = Gitter(0.002)
    for n, (a, b, *_) in enumerate(segs):
        A, B = lage[a], lage[b]
        sg.add(n, min(A[0], B[0]), min(A[1], B[1]), max(A[0], B[0]), max(A[1], B[1]))
    enden = {kn(wege[i][5][0]) for i in ws} | {kn(wege[i][5][-1]) for i in ws} | {kn(p), kn(q)}
    for e in enden:
        E = lage[e]
        c = math.cos(E[1] * RAD)
        for n in sg.query(E[0] - 0.001, E[1] - 0.001, E[0] + 0.001, E[1] + 0.001):
            a, b, f, fr = segs[n]
            if e in (a, b):
                continue
            A, B = lage[a], lage[b]
            dx, dy = (B[0] - A[0]) * c, B[1] - A[1]
            l2 = dx * dx + dy * dy
            t = 0 if l2 == 0 else max(0, min(1, ((E[0] - A[0]) * c * dx + (E[1] - A[1]) * dy) / l2))
            d = math.hypot((E[0] - A[0]) * c - t * dx, E[1] - A[1] - t * dy) * KM
            if d < FANG_KM:
                L = math.hypot(dx, dy) * KM
                kante(e, a, d + t * L, f, fr)
                kante(e, b, d + (1 - t) * L, f, fr)
    s, z = schluessel(p), schluessel(q)
    if s not in adj or z not in adj:
        return None
    dist = {s: 0.0}
    vor = {}
    h = [(0.0, s)]
    while h:
        d, a = heapq.heappop(h)
        if a == z:
            break
        if d > dist[a] or d > grenze:
            continue
        for b, w, fr in adj[a]:
            nd = d + w
            if nd < dist.get(b, math.inf):
                dist[b] = nd
                vor[b] = (a, fr)
                heapq.heappush(h, (nd, b))
    if z not in vor:
        return None
    pts = [lage[z]]
    a = z
    auf_fremd = 0.0
    while a != s:
        a, fr = vor[a]
        auf_fremd += fr
        pts.append(lage[a])
    if auf_fremd > FREMD_KM:
        STAT['fremd'] = STAT.get('fremd', 0) + 1
        return None
    return np.array(pts[::-1])


class Fluss:
    """Netz eines Flusses: Knoten = Wegenden (auf 1e-6 Grad), Kanten = Wege und Lückenschlüsse."""

    def __init__(self, name):
        self.name = name
        self.kanten = []  # (u, v, Punkte, km, zeitweise)
        self.knoten = {}
        self.lage = []
        self.weg = {}  # Kante → OSM-Weg (Index in wege)

    def kn(self, p):
        k = schluessel(p)
        if k not in self.knoten:
            self.knoten[k] = len(self.lage)
            self.lage.append((float(p[0]), float(p[1])))
        return self.knoten[k]

    def add(self, P, zeitweise, weg=None):
        if weg is not None:
            self.weg[len(self.kanten)] = weg
        self.kanten.append((self.kn(P[0]), self.kn(P[-1]), P, km_len(P), zeitweise))


def wkb_ringe(b):
    """Polygon / MultiPolygon aus WKB → Liste von Polygonen (Liste von Ringen als (n, 2)-Arrays); sonst []."""
    def poly(off, bo):
        n = struct.unpack_from(bo + 'I', b, off)[0]
        off += 4
        R = []
        for _ in range(n):
            m = struct.unpack_from(bo + 'I', b, off)[0]
            R.append(np.frombuffer(b, dtype=np.dtype(bo + 'f8'), count=2 * m, offset=off + 4).reshape(m, 2))
            off += 4 + 16 * m
        return R, off
    try:
        bo = '<' if b[0] == 1 else '>'
        typ = struct.unpack_from(bo + 'I', b, 1)[0] & 0xFFFF
        if typ == 3:
            return [poly(5, bo)[0]]
        if typ == 6:
            n = struct.unpack_from(bo + 'I', b, 5)[0]
            off = 9
            out = []
            for _ in range(n):
                bo2 = '<' if b[off] == 1 else '>'
                R, off = poly(off + 5, bo2)
                out.append(R)
            return out
    except Exception:
        pass
    return []


class Gewaesser:
    """Wasserflächen (Seen, Flussflächen, Stauseen) aus Overture für einen Ausschnitt, zwischengespeichert."""

    def __init__(self, arbeit):
        self.datei = os.path.join(arbeit, 'osm-seen.pkl')
        self.cache = {}
        if os.path.exists(self.datei):
            with open(self.datei, 'rb') as f:
                self.cache = pickle.load(f)
        self.ds = None
        self.neu = 0
        self.sperre = threading.RLock()

    def flaechen(self, box):
        key = tuple(round(v, 3) for v in box)
        if key not in self.cache:
            import pyarrow.dataset as pds
            with self.sperre:
                if self.ds is None:
                    s3 = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
                    self.ds = pds.dataset(RELEASE, filesystem=s3, format='parquet')
            x0, y0, x1, y1 = key
            f = (pc.field('bbox', 'xmax') >= x0) & (pc.field('bbox', 'xmin') <= x1) & (pc.field('bbox', 'ymax') >= y0) & (pc.field('bbox', 'ymin') <= y1)
            f = f & pc.field('subtype').isin(['lake', 'river', 'reservoir', 'water'])
            tb = self.ds.to_table(columns=['geometry'], filter=f)
            polys = []
            for g in tb.column('geometry').to_pylist():
                for P in wkb_ringe(g):
                    polys.append([dp(R.astype(np.float64), 0.02) for R in P])
            with self.sperre:
                self.cache[key] = polys
                self.neu += 1
                if self.neu % 50 == 0:
                    self.sichern()
        return self.cache[key]

    def sichern(self):
        with open(self.datei, 'wb') as f:
            pickle.dump(dict(self.cache), f, protocol=5)


def see_box(p, q):
    rand = max(2.0, 0.5 * km_ab(p, q)) / KM
    c = math.cos((p[1] + q[1]) / 2 * RAD)
    return (min(p[0], q[0]) - rand / c, min(p[1], q[1]) - rand, max(p[0], q[0]) + rand / c, max(p[1], q[1]) + rand)


def auf_fremden_km(P, wege, ws, name):
    """So viele km der Linie P liegen näher als FREMD_NAH_KM an einem der Wege ws, der ein Fluss anderen Namens ist."""
    zelle = FREMD_NAH_KM / KM
    g = {}
    for i in ws:
        if not fremd(wege[i], name):
            continue
        Q = wege[i][5]
        for (ax, ay), (bx, by) in zip(Q, Q[1:]):
            n = max(1, int(km_ab((ax, ay), (bx, by)) / (FREMD_NAH_KM / 2)))
            for t in range(n + 1):
                x, y = ax + (bx - ax) * t / n, ay + (by - ay) * t / n
                g.setdefault((int(x // zelle), int(y // zelle)), []).append((x, y))
    if not g:
        return 0.0
    km = 0.0
    for (ax, ay), (bx, by) in zip(P, P[1:]):
        L = km_ab((ax, ay), (bx, by))
        n = max(1, int(L / 0.05))
        for t in range(n):
            x, y = ax + (bx - ax) * (t + 0.5) / n, ay + (by - ay) * (t + 0.5) / n
            c = math.cos(y * RAD)
            cx, cy = int(x // zelle), int(y // zelle)
            if any(math.hypot((qx - x) * c, qy - y) * KM < FREMD_NAH_KM for dx in (-2, -1, 0, 1, 2) for dy in (-1, 0, 1)
                   for qx, qy in g.get((cx + dx, cy + dy), ())):
                km += L / n
    return km


def see_weg(gew, wege, gitter, p, q, name=''):
    """Weg von p nach q durch Seen und Flussflächen (Raster SEE_RASTER_KM, Land kostet SEE_LAND-mal so viel): Punkte
    oder None, wenn er mehr als SEE_LAND_KM über Land oder mehr als FREMD_KM auf einem Fluss anderen Namens führt
    (die Flussfläche der Seine ist kein Weg für die Eure)."""
    from PIL import Image, ImageDraw
    box = see_box(p, q)
    c = math.cos((p[1] + q[1]) / 2 * RAD)
    zx = SEE_RASTER_KM / KM / c
    zy = SEE_RASTER_KM / KM
    W = int((box[2] - box[0]) / zx) + 1
    H = int((box[3] - box[1]) / zy) + 1
    im = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(im)
    pix = lambda P: [((x - box[0]) / zx, (box[3] - y) / zy) for x, y in P]
    for poly in gew.flaechen(box):
        if len(poly[0]) >= 3:
            d.polygon(pix(poly[0]), fill=1)
        for R in poly[1:]:
            if len(R) >= 3:
                d.polygon(pix(R), fill=0)
    # Flussläufe und Kanäle selbst gelten auch als Wasser (schmale Stücke ohne Fläche)
    for i in sorted(gitter.query(*box)):
        d.line(pix(wege[i][5]), fill=1, width=2)
    A = np.array(im, dtype=np.uint8)
    s = (int((box[3] - p[1]) / zy), int((p[0] - box[0]) / zx))
    z = (int((box[3] - q[1]) / zy), int((q[0] - box[0]) / zx))
    kost = np.where(A > 0, 1.0, SEE_LAND)
    dist = np.full(A.shape, np.inf)
    vor = {}
    dist[s] = 0
    h = [(0.0, s)]
    schritte = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    while h:
        dd, a = heapq.heappop(h)
        if a == z:
            break
        if dd > dist[a]:
            continue
        for di, dj in schritte:
            b = (a[0] + di, a[1] + dj)
            if 0 <= b[0] < H and 0 <= b[1] < W:
                nd = dd + kost[b] * (1.4142 if di and dj else 1.0)
                if nd < dist[b]:
                    dist[b] = nd
                    vor[b] = a
                    heapq.heappush(h, (nd, b))
    if z not in vor:
        return None
    zellen = [z]
    while zellen[-1] != s:
        zellen.append(vor[zellen[-1]])
    zellen.reverse()
    land = sum(1 for zz in zellen if A[zz] == 0) * SEE_RASTER_KM
    if land > SEE_LAND_KM:
        return None
    P = [p] + [(box[0] + (j + 0.5) * zx, box[3] - (i + 0.5) * zy) for i, j in zellen[1:-1]] + [q]
    P = dp(np.array(P, dtype=np.float64), SEE_RASTER_KM)
    if name and auf_fremden_km(P, wege, sorted(gitter.query(*box)), name) > FREMD_KM:
        STAT['see fremd'] = STAT.get('see fremd', 0) + 1
        return None
    return P


def luecken(fl, wege, gew):
    """Stücke gleichen Namens verbinden (Schritt 3). Gibt je Namen ein Fluss-Netz zurück."""
    # Verbinder sind Flüsse und Kanäle; Bäche nur, soweit sie zu einem Fluss gehören (Schritt 2)
    gitter = Gitter(0.05)
    mit = {i for f in fl for i in f['wege']}
    for i, w in enumerate(wege):
        if w[6] and i not in mit:
            continue
        P = w[5]
        gitter.add(i, float(P[:, 0].min()), float(P[:, 1].min()), float(P[:, 0].max()), float(P[:, 1].max()))
    netze = {}
    for f in fl:
        F = netze.setdefault(f['name'], Fluss(f['name']))
        for i in f['wege']:
            F.add(wege[i][5], wege[i][4], i)
    # in Runden: Was in einer zusammenwächst, ist in der nächsten ein langes Stück mit weiterer Suche
    namen = [n for n in sorted(netze) if not NUR or n in NUR]
    for runde in range(RUNDEN):
        if not namen:
            break
        geaendert = set()
        stat = {'weg': 0, 'gerade': 0, 'see': 0, 'offen': 0}
        offen = {}  # je Paar von Stücken nur die nächsten Enden
        ufs = {}
        for name in namen:
            F = netze[name]
            if sum(k[3] for k in F.kanten) < MIN_KM / 2:
                continue
            n = len(F.lage)
            up = list(range(n))

            def find(a, up=up):
                while up[a] != a:
                    up[a] = up[up[a]]
                    a = up[a]
                return a
            grad = [0] * n
            for u, v, *_ in F.kanten:
                up[find(u)] = find(v)
                grad[u] += 1
                grad[v] += 1
            # Stücke neben einem längeren Stück desselben Namens (Mühlgräben, Seitenarme) suchen keine Lücken: über
            # Umwege auf anderen Flüssen würden sie zu einem neuen fernen Ende, und der Hauptlauf nähme den Umweg mit
            lang = {}
            for u, v, P, L, _ in F.kanten:
                lang[find(u)] = lang.get(find(u), 0) + L
            neben = set()
            zn = ARM_NAH_KM / KM
            gp = {}
            for u, v, P, L, _ in F.kanten:
                for x, y in P[:: max(1, len(P) // 50)]:
                    gp.setdefault((int(x // zn), int(y // zn)), set()).add(find(u))
            for u, v, P, L, _ in F.kanten:
                r = find(u)
                if lang[r] >= ARM_NAH_MAX_KM or r in neben:
                    continue
                x, y = P[len(P) // 2]
                cx, cy = int(x // zn), int(y // zn)
                if any(lang[q] > lang[r] for dx in (-1, 0, 1) for dy in (-1, 0, 1) for q in gp.get((cx + dx, cy + dy), ()) if q != r):
                    neben.add(r)
            frei = [i for i in range(n) if grad[i] == 1 and find(i) not in neben]
            if len(frei) < 2:
                continue
            zelle = LUECKE_WEG_KM / KM
            g = {}
            for i in frei:
                x, y = F.lage[i]
                g.setdefault((int(x // zelle), int(y // zelle)), []).append(i)
            paare = []
            for i in frei:
                x, y = F.lage[i]
                cx, cy = int(x // zelle), int(y // zelle)
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        for j in g.get((cx + dx, cy + dy), []):
                            if j > i:
                                d = km_ab(F.lage[i], F.lage[j])
                                if d < LUECKE_WEG_KM:
                                    paare.append((d, i, j))
            # lange Stücke: auch weitere Lücken
            eigen = {}  # Wege je Stück: ein Lückenschluss führt nie über die beiden Stücke selbst
            for k, (u, v, P, L, _) in enumerate(F.kanten):
                if k in F.weg:
                    eigen.setdefault(find(u), set()).add(F.weg[k])
            gross = [i for i in frei if lang[find(i)] >= GROSS_KM]
            for x in range(len(gross)):
                for y in range(x + 1, len(gross)):
                    i, j = gross[x], gross[y]
                    d = km_ab(F.lage[i], F.lage[j])
                    if LUECKE_WEG_KM <= d < LUECKE_GROSS_KM and find(i) != find(j):
                        paare.append((d, min(i, j), max(i, j)))
            # Stücke ab SEE_STUECK_KM: auch Lücken bis SEE_KM (der Rhin durch den Ruppiner See, 15 km ohne Linie)
            seen_end = [i for i in frei if lang[find(i)] >= SEE_STUECK_KM]
            for i in seen_end:
                for j in frei:
                    if find(i) != find(j) and lang[find(j)] >= SEE_REST_KM and (j not in seen_end or i < j):
                        d = km_ab(F.lage[i], F.lage[j])
                        if LUECKE_WEG_KM <= d < SEE_KM:
                            paare.append((d, min(i, j), max(i, j)))
            paare = sorted(set(paare))
            for d, i, j in paare:
                if find(i) == find(j):
                    continue
                P = weg_suchen(wege, gitter, F.lage[i], F.lage[j], eigen.get(find(i), set()) | eigen.get(find(j), set()), name)
                if P is not None:
                    stat['weg'] += 1
                elif d < (BACH_LUECKE_KM if any(all(wege[w][6] for w in eigen.get(find(e), ())) for e in (i, j)) else LUECKE_KM):
                    # gerade nur kurz, wo ein Stück bloß aus Bächen besteht: zwei Mühlbäche sind nicht ein Fluss
                    P = np.array([F.lage[i], F.lage[j]])
                    stat['gerade'] += 1
                else:
                    li, lj = lang[find(i)], lang[find(j)]
                    if d < SEE_KM and max(li, lj) >= SEE_STUECK_KM and min(li, lj) >= SEE_REST_KM:
                        k = (name, *sorted((find(i), find(j))))
                        if k not in offen or d < offen[k][0]:
                            offen[k] = (d, name, i, j)
                    stat['offen'] += 1
                    continue
                ri, rj = find(i), find(j)
                geaendert.add(name)
                up[ri] = rj
                lang[rj] = lang.get(rj, 0) + lang.get(ri, 0) + km_len(P)
                eigen.setdefault(rj, set()).update(eigen.pop(ri, set()))
                F.kanten.append((i, j, P, km_len(P), False))
            ufs[name] = (up, find)
        # Lücken durch Seen (die Havel in Berlin und Potsdam, die Spree im Müggelsee): Weg durch die Wasserflächen
        offen = sorted(offen.values(), key=lambda o: (o[0], o[1], o[2], o[3]))
        boxen = [see_box(netze[nm].lage[i], netze[nm].lage[j]) for _, nm, i, j in offen]
        with ThreadPoolExecutor(8) as ex:  # Wasserflächen vorab laden (Netz, nicht Rechnen)
            list(ex.map(gew.flaechen, boxen))
        log(f'  {len(offen)} Lücken durch Seen zu prüfen')
        for d, name, i, j in offen:
            up, find = ufs[name]
            if find(i) == find(j):
                continue
            F = netze[name]
            P = see_weg(gew, wege, gitter, F.lage[i], F.lage[j], name)
            if P is None:
                continue
            stat['see'] += 1
            stat['offen'] -= 1
            geaendert.add(name)
            up[find(i)] = find(j)
            F.kanten.append((i, j, P, km_len(P), False))
        namen = sorted(geaendert)
        log(f'Lücken, Runde {runde + 1}:', stat)
    gew.sichern()
    return netze


# --- 4. Hauptlauf -------------------------------------------------------------------------------------------------
def teile(F):
    n = len(F.lage)
    up = list(range(n))

    def find(a):
        while up[a] != a:
            up[a] = up[up[a]]
            a = up[a]
        return a
    for u, v, *_ in F.kanten:
        up[find(u)] = find(v)
    T = {}
    for k, (u, *_) in enumerate(F.kanten):
        T.setdefault(find(u), []).append(k)
    return list(T.values())


def dijkstra(F, ks, start):
    adj = {}
    for k in ks:
        u, v, _, w, _ = F.kanten[k]
        adj.setdefault(u, []).append((v, w, k))
        adj.setdefault(v, []).append((u, w, k))
    dist = {start: 0.0}
    vor = {}
    h = [(0.0, start)]
    while h:
        d, a = heapq.heappop(h)
        if d > dist[a]:
            continue
        for b, w, k in adj[a]:
            nd = d + w
            if nd < dist.get(b, math.inf):
                dist[b] = nd
                vor[b] = (a, k)
                heapq.heappush(h, (nd, b))
    return dist, vor


def laengster(F, ks):
    """Längster kürzester Weg durch die Kanten ks: (Punkte, km, benutzte Kanten)."""
    a0 = F.kanten[ks[0]][0]
    d, _ = dijkstra(F, ks, a0)
    A = max(d, key=lambda q: (d[q], -q))
    d, vor = dijkstra(F, ks, A)
    B = max(d, key=lambda q: (d[q], -q))
    weg = []
    q = B
    while q != A:
        a, k = vor[q]
        weg.append((k, q))
        q = a
    weg.reverse()
    teil = [np.array([F.lage[A]])]
    for k, ziel in weg:
        u, v, P, _, _ = F.kanten[k]
        if u == v:
            continue
        teil.append((P if schluessel(P[-1]) == schluessel(F.lage[ziel]) else P[::-1])[1:])
    return np.concatenate(teil), d[B], {k for k, _ in weg}


def abstand_km(P, Q):
    """Abstand des Mittelpunkts von P zur Linie Q (über die Stützpunkte von Q, km)."""
    m = P[len(P) // 2]
    c = math.cos(m[1] * RAD)
    return float(np.min(np.hypot((Q[:, 0] - m[0]) * c, Q[:, 1] - m[1])) * KM)


def laeufe(F):
    out = []
    for ks in teile(F):
        if sum(F.kanten[k][3] for k in ks) < MIN_KM:
            continue
        P, km, used = laengster(F, ks)
        if km < MIN_KM:
            continue
        zeitw = sum(F.kanten[k][3] for k in used if F.kanten[k][4])
        linien = [P]
        rest = [k for k in ks if k not in used]
        # weitere Läufe desselben Namens (Mündungsarme): je zusammenhängendem Rest der längste, wenn lang und abseits
        while rest:
            adj = {}
            for k in rest:
                u, v = F.kanten[k][:2]
                adj.setdefault(u, []).append(k)
                adj.setdefault(v, []).append(k)
            seen = {rest[0]}
            st = [rest[0]]
            while st:
                k = st.pop()
                for q in F.kanten[k][:2]:
                    for k2 in adj[q]:
                        if k2 not in seen:
                            seen.add(k2)
                            st.append(k2)
            rest = [k for k in rest if k not in seen]
            if sum(F.kanten[k][3] for k in seen) < ARM_KM:
                continue
            Q, qkm, _ = laengster(F, sorted(seen))
            if qkm >= ARM_KM and min(abstand_km(Q, L) for L in linien) > ARM_ABSTAND_KM:
                linien.append(Q)
        out.append({'name': F.name, 'km': km, 'zeitweise': zeitw / km, 'linien': linien})
    return out


# --- 5. Doppel ----------------------------------------------------------------------------------------------------
def ohne_doppel(fl):
    """Flüsse, die großteils dicht an einem längeren liegen, fallen weg (fl nach Länge absteigend)."""
    zelle = DOPPEL_KM / KM
    g = {}
    out = []
    weg = 0
    for f in fl:
        nah = 0
        alle = 0
        for L in f['linien']:
            S = dp(L, 0.1)
            for x, y in S:
                alle += 1
                c = math.cos(y * RAD)
                cx, cy = int(x // zelle), int(y // zelle)
                hit = False
                for dx in (-2, -1, 0, 1, 2):
                    for dy in (-1, 0, 1):
                        for (qx, qy) in g.get((cx + dx, cy + dy), ()):
                            if math.hypot((qx - x) * c, qy - y) * KM < DOPPEL_KM:
                                hit = True
                                break
                        if hit:
                            break
                    if hit:
                        break
                nah += hit
        if alle and nah / alle > DOPPEL_ANTEIL:
            weg += 1
            continue
        out.append(f)
        for L in f['linien']:
            # dicht genug für den Vergleich: Punkte alle 0,3 km
            for (ax, ay), (bx, by) in zip(L, L[1:]):
                n = max(1, int(km_ab((ax, ay), (bx, by)) / 0.3))
                for t in range(n + 1):
                    x, y = ax + (bx - ax) * t / n, ay + (by - ay) * t / n
                    g.setdefault((int(x // zelle), int(y // zelle)), []).append((x, y))
    log(f'Doppel: {weg} Flüsse fallen weg')
    return out


def _proben(fl):
    """Punkte alle FREMD_NAH_KM auf allen Linien: je Linie (Fluss, Linie, Name, Bogenlänge der Punkte, der Linie, Zelle)
    im Raster FREMD_NAH_KM."""
    z = FREMD_NAH_KM / KM
    nid = {}
    out = []
    for n, f in enumerate(fl):
        k = nid.setdefault(f['name'], len(nid))
        for li, L in enumerate(f['linien']):
            d = np.hypot(np.diff(L[:, 0]) * np.cos(np.radians(L[1:, 1])), np.diff(L[:, 1])) * KM
            s = np.concatenate(([0.0], np.cumsum(d)))
            t = np.arange(FREMD_NAH_KM / 2, s[-1], FREMD_NAH_KM)
            x, y = np.interp(t, s, L[:, 0]), np.interp(t, s, L[:, 1])
            ix = np.floor(x * np.cos(np.radians(y)) / z).astype(np.int64)
            iy = np.floor(y / z).astype(np.int64)
            out.append((n, li, k, t, s, (ix + 2 ** 17) * 2 ** 18 + (iy + 2 ** 17)))  # Zellen bis ±13 000 km
    return out


def _auf(proben, laenger):
    """Je Linie: welche Punkte in oder neben einer Zelle liegen, in der ein Fluss anderen Namens liegt (laenger: nur ein
    längerer, also einer mit kleinerer Nummer in fl, das nach Länge absteigend sortiert ist)."""
    # je Zelle und Name der längste Fluss (erst ohne, dann mit den Nachbarzellen; Schlüssel Zelle · 2^20 + Name)
    def je_zelle_name(K, R):
        o = np.lexsort((-R, K))
        K, R = K[o], R[o]
        erst = np.ones(len(K), bool)
        erst[1:] = K[1:] != K[:-1]
        return K[erst], R[erst]
    K, R = je_zelle_name(np.concatenate([p[5] * 2 ** 20 + p[2] for p in proben]),
                         np.concatenate([np.full(len(p[5]), -p[0], np.int64) for p in proben]))  # größer = länger
    K, R = je_zelle_name(np.concatenate([K + (dx * 2 ** 18 + dy) * 2 ** 20 for dx in (-1, 0, 1) for dy in (-1, 0, 1)]), np.tile(R, 9))
    C, N = K // 2 ** 20, K % 2 ** 20
    del K
    # je Zelle die zwei längsten verschiedenen Namens
    o = np.lexsort((-R, C))
    C, N, R = C[o], N[o], R[o]
    kopf = np.ones(len(C), bool)
    kopf[1:] = C[1:] != C[:-1]
    i1 = np.flatnonzero(kopf)
    zw = i1 + 1
    hat2 = (zw < len(C)) & (np.concatenate((C[1:], [-1]))[i1] == C[i1])
    Z, N1, R1 = C[i1], N[i1], R[i1]
    N2 = np.where(hat2, N[np.minimum(zw, len(C) - 1)], -1)
    R2 = np.where(hat2, R[np.minimum(zw, len(C) - 1)], np.iinfo(np.int64).min)
    out = []
    for n, li, k, t, s, c in proben:
        j = np.searchsorted(Z, c)
        if laenger:
            a = ((N1[j] != k) & (R1[j] > -n)) | ((N1[j] == k) & (R2[j] > -n))
        else:
            a = (N1[j] != k) | (N2[j] >= 0)
        out.append(a)
    return out


def _laeufe(a):
    """Läufe von True in a: Liste (Anfang, Ende) als Indizes [i, j)."""
    d = np.diff(np.concatenate(([0], a.astype(np.int8), [0])))
    return list(zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)))


def abschneiden(fl):
    """Wo ein Fluss weiter als FREMD_KM auf einem längeren anderen Namens liegt (in OSM teilen sich Blavet und Canal de
    Nantes à Brest ein Bett, Lückenschlüsse aus älteren Läufen), fällt dort sein Stück weg; ein Punkt bleibt an jedem
    Ende, damit er an dem anderen endet. fl nach Länge absteigend."""
    proben = _proben(fl)
    weg = 0.0
    neu = {}
    for (n, li, k, t, s, c), a in zip(proben, _auf(proben, True)):
        L = fl[n]['linien'][li]
        lauf = [(t[i] - FREMD_NAH_KM / 2, t[j - 1] + FREMD_NAH_KM / 2) for i, j in _laeufe(a)]
        lauf = [(s0, s1) for s0, s1 in lauf if s1 - s0 > FREMD_KM]
        if not lauf:
            neu.setdefault(n, []).append(L)
            continue
        frei, s0 = [], 0.0
        for a0, a1 in lauf:
            frei.append((s0, a0))
            s0 = a1
            weg += a1 - a0
        frei.append((s0, s[-1]))
        for a0, a1 in frei:
            if a1 - a0 < 0.2:
                continue
            inn = (s > a0) & (s < a1)
            P = np.vstack(([np.interp(a0, s, L[:, 0]), np.interp(a0, s, L[:, 1])], L[inn], [np.interp(a1, s, L[:, 0]), np.interp(a1, s, L[:, 1])]))
            neu.setdefault(n, []).append(P)
    for n, f in enumerate(fl):
        f['linien'] = neu.get(n, [])
    log(f'Auf anderen Flüssen: {weg:.0f} km abgeschnitten')
    return [f for f in fl if f['linien']]


def auf_anderen(fl):
    """Prüfung: Kein Fluss läuft weiter als FREMD_KM am Stück auf der Linie eines Flusses anderen Namens (Raster von
    FREMD_NAH_KM, mit den Nachbarzellen). Schreibt die längsten Strecken ins Protokoll; gibt die Flüsse ab 40 km (was
    wasser.mjs zeigen kann) zurück, die es doch tun."""
    proben = _proben(fl)
    best = {}
    for (n, li, k, t, s, c), a in zip(proben, _auf(proben, False)):
        for i, j in _laeufe(a):
            best[n] = max(best.get(n, 0.0), (j - i) * FREMD_NAH_KM)
    funde = sorted(((km, fl[n]['name'], fl[n]['km']) for n, km in best.items() if km > 0.5), reverse=True)
    log('Auf anderen Flüssen (km am Stück, Fluss, Länge):', [(round(float(b), 1), n, round(k)) for b, n, k in funde[:12]])
    # das Raster mit den Nachbarzellen verlängert jeden Lauf um gut zwei Zellen an jedem Ende
    zu = [x for x in funde if x[0] > FREMD_KM + 5 * FREMD_NAH_KM and x[2] >= 40]
    log(f'{len(zu)} Flüsse ab 40 km laufen mehr als {FREMD_KM} km auf einem anderen' + (': ' + str(zu[:20]) if zu else ''))
    return zu


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--arbeit', required=True)
    ap.add_argument('--neu', action='store_true')
    ap.add_argument('--nur', default='', help='nur diese Flüsse (Komma), zum Nachsehen; schreibt osm-fluesse-nur.geojson')
    ap.add_argument('--weiter', action='store_true', help='ab den Läufen des letzten ganzen Laufs (osm-laeufe.pkl)')
    a = ap.parse_args()
    if a.weiter:
        with open(os.path.join(a.arbeit, 'osm-laeufe.pkl'), 'rb') as f:
            fertig(a, pickle.load(f))
        return
    os.makedirs(a.arbeit, exist_ok=True)
    pkl = os.path.join(a.arbeit, 'osm-wege.pkl')
    if a.neu or not os.path.exists(pkl):
        wege = laden(a.arbeit)
    else:
        with open(pkl, 'rb') as f:
            wege = pickle.load(f)
    # Bäche (Zwischenspeicher osm-baeche.pkl, --neu lädt auch sie neu); je Weg zuletzt: Bach?
    bpkl = os.path.join(a.arbeit, 'osm-baeche.pkl')
    if a.neu or not os.path.exists(bpkl):
        baeche = laden(a.arbeit, baeche=True)
    else:
        with open(bpkl, 'rb') as f:
            baeche = pickle.load(f)
    wege = [w + (False,) for w in wege] + [w + (True,) for w in baeche]
    del baeche
    # Abschnitte (auch Kanäle), die der Hauptlauf eines Flusses sind, zählen als dieser Fluss
    wege = [(ABSCHNITTE[w[0]], ABSCHNITTE[w[0]], '', False) + w[4:] if w[0] in ABSCHNITTE else w for w in wege]
    log(f'{len(wege)} Wege, davon {sum(w[6] for w in wege)} Bäche')
    fl = zusammensetzen(wege)
    log(f'{len(fl)} Stücke')
    NUR.update(n for n in a.nur.split(',') if n)
    if NUR:
        fl = [f for f in fl if f['name'] in NUR]
    netze = luecken(fl, wege, Gewaesser(a.arbeit))
    fl = []
    for name in sorted(netze):
        fl += laeufe(netze[name])
    fl = [f for f in fl if f['zeitweise'] < 0.5]
    fl.sort(key=lambda f: (-f['km'], f['name'], f['linien'][0][0, 0], f['linien'][0][0, 1]))
    del wege, netze
    fl = ohne_doppel(fl)
    if not NUR:
        with open(os.path.join(a.arbeit, 'osm-laeufe.pkl'), 'wb') as f:
            pickle.dump(fl, f, protocol=5)
    fertig(a, fl)


def fertig(a, fl):
    """Schritt 5 (Rest) und 6: abschneiden, prüfen, schreiben."""
    if not NUR:
        fl = abschneiden(fl)
        auf_anderen(fl)
    feats = []
    for f in fl:
        for i, L in enumerate(f['linien']):
            feats.append({'type': 'Feature', 'properties': {'name': f['name'], 'km': round(f['km'], 1), 'teil': i},
                          'geometry': {'type': 'LineString', 'coordinates': [[round(float(x), 5), round(float(y), 5)] for x, y in L]}})
    ziel = os.path.join(a.arbeit, 'osm-fluesse-nur.geojson' if NUR else 'osm-fluesse.geojson')
    with open(ziel, 'w') as f:
        json.dump({'type': 'FeatureCollection', 'quelle': '© OpenStreetMap-Mitwirkende (ODbL), über Overture Maps ' + RELEASE.split('/')[2],
                   'features': feats}, f, ensure_ascii=False, separators=(',', ':'))
    log(f'{len(fl)} Flüsse ab {MIN_KM} km, {len(feats)} Linien → {ziel} ({os.path.getsize(ziel) / 1e6:.1f} MB)')


if __name__ == '__main__':
    main()

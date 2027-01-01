# Übergänge zwischen den Straßen der Karte: Wo sich zwei von ihnen kreuzen und in Wirklichkeit ein Kreuz oder eine Ausfahrt
# liegt, teilt dieses Skript beide Etappen in netz.json am Schnittpunkt ihrer Linien und setzt dort einen Knoten. Dazu baut
# es kurze Straßen, die zwei Knoten verbinden, an denen bisher eine Straße im Nichts endete.
#
# Warum: An einem Kreuz ohne Knoten kann niemand abbiegen. Das Navi fuhr von Saarbrücken nach Straßburg bis Metz und wieder
# zurück, von New York nach Detroit über Chicago, von Stuttgart nach Karlsruhe 242 statt 75 km (Code-Audit 11, R84-A180,
# 1.1.2027). Gefunden mit dem Vergleich aller Wege zwischen 324 Orten gegen das Straßennetz aus OpenStreetMap; was
# tools/uebergang-test.mjs als Ausnahme führt, ist dort begründet.
#
# Aufruf (einmalig; wer schon geteilt ist, bleibt, wie er ist), danach npm run map:
#
#     python3 tools/map/quelle/uebergaenge.py tools/map/netz.json <Arbeitsordner>
#
# <Arbeitsordner>: Zwischenspeicher der Höhenkacheln (hoehen.py). Die Lage in TEILEN ist die echte (OpenStreetMap, wo sich
# die beiden Nummern treffen); gilt der Schnittpunkt der Linien, die ihr am nächsten ist: Die Linien der Karte stammen aus
# Natural Earth und liegen bis zu fünf Kilometer neben den echten. Das erste Stück einer Etappe behält ihren Platz in der
# Liste, die übrigen kommen ans Ende (wie in rasthoefe.mjs).
import json
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import form  # noqa: E402
import geo  # noqa: E402
import hoehen  # noqa: E402
from verlauf import END_STEIGUNG, UEBERGANG_GERADE_KM, form_kodieren, gleichmaessig, steigung_klemmen, vereinfachen  # noqa: E402

# Knoten an einer Kreuzung: Kennung, Name, Art, Land, Einwohner, echte Lage, die Etappen (Straße, von, bis, was bleibt) und
# wo nötig die Lage auf der Karte. 'ganz': die Straße läuft durch; 'von' oder 'bis': sie endet hier, es bleibt das Stück zu
# diesem Ende (das andere läuft in Wirklichkeit auf der anderen Straße).
#
# Vor manchem Kreuz laufen beide Linien kilometerweit aufeinander und gehen erst dort auseinander, wo das echte liegt. Dort
# steht hinter der zweiten Etappe ihr Kurs am Knoten (Grad, in Richtung von → bis) und über wie viele Kilometer sie davor
# und dahinter auf ihn einschwenkt: So trifft sie die andere in einem Winkel ab 35 Grad, und das Navi zeichnet die
# Verbindung nicht als Haarnadel. Die Lage ist dann der nächste Punkt auf der ersten Etappe.
TEILEN = [
    ('Freyming-Merlebach', 'Freyming-Merlebach', 'via', 'FR', 12900, (49.1405, 6.8114),
     [('A4FR', 'Rasthof Sarre-Union', 'Metz', 'ganz'), ('A320', 'Saarbrücken', 'Metz', 'von', 250, 2.5, 0)], (49.1560, 6.8180)),
    ('Kreuz Werl', 'Kreuz Werl', 'kreuz', 'DE', 0, (51.5340, 7.8920),
     [('A44', 'Kreuz Dortmund/Unna', 'Werl', 'ganz'), ('A46O', 'Kreuz Hagen', 'Meschede', 'bis', 125, 0, 6.5)], (51.5461, 7.8810)),
    ('AS Schweich', 'Schweich', 'as', 'DE', 0, (49.8165, 6.7581),
     [('A1', 'Dreieck Vulkaneifel', 'Hermeskeil', 'ganz'), ('B53', 'Traben-Trarbach', 'Trier', 'ganz', 240, 7.5, 3)], (49.8128, 6.7325)),
    ('AS Hamburg-Heimfeld', 'Hamburg-Heimfeld', 'as', 'DE', 0, (53.4706, 9.9203),
     [('A7', 'Kreuz Hamburg-Nordwest', 'Maschener Kreuz', 'ganz'), ('B73', 'Buxtehude', 'Maschener Kreuz', 'von')]),
    ('Rijkevoort', 'Rijkevoort', 'via', 'NL', 1500, (51.6679, 5.9011),
     [('A50NL', 'Nijmegen', 'Venlo', 'ganz'), ('A57', 'Nijmegen', 'Goch', 'bis', 85, 0, 3.5)], (51.6727, 5.9060)),
    ('Køge', 'Køge', 'via', 'DK', 38000, (55.4894, 12.1685),
     [('E20', 'Rasthof Ringsted', 'Kopenhagen', 'ganz'), ('E47', 'Rasthof Nyråd', 'Kopenhagen', 'von', 347, 4, 0)], (55.5046, 12.1140)),
    ('Tortona', 'Tortona', 'via', 'IT', 27000, (44.9170, 8.8446),
     [('A7IT', 'Rasthof Castelnuovo Scrivia', 'Genua', 'ganz'), ('A21IT', 'Rasthof Spinetta Marengo', 'Piacenza', 'ganz')]),
    ('Toledo (Ohio)', 'Toledo', 'via', 'US', 270000, (41.5688, -83.5815),
     [('I75', 'Detroit', 'Rasthof Tipp City', 'ganz'), ('I80E', 'Rasthof Hubbard', 'Rasthof Burlington', 'ganz')]),
    # Ausfahrten und ein Dreieck für die neuen Straßen unten: nur eine Etappe, geteilt am nächsten Punkt zur echten Lage
    ('AS Ulm-West', 'Ulm-West', 'as', 'DE', 0, (48.4563, 9.9612), [('A8', 'AS Stuttgart-Degerloch', 'Kreuz Ulm/Elchingen', 'ganz')]),
    ('Dreieck Braunschweig-Südwest', 'Dreieck Braunschweig-Südwest', 'kreuz', 'DE', 0, (52.2291, 10.5051),
     [('A39S', 'Kreuz Braunschweig-Süd', 'Dreieck Salzgitter', 'ganz')]),
]
# Das Kreuz Hagen liegt an der A45; an dieser Stelle der A1 ist die Ausfahrt Hagen-Nord (87). Die Kennung bleibt.
UMBENANNT = {'Kreuz Hagen': ('Hagen-Nord', 'as')}

# Neue Straßen: Kennung, Art, von, bis und ihr Weg dazwischen, grob nach OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL;
# über Overture Maps, Ausgabe 2026-12-16.0), an die Knoten der Karte gezogen
NEU = [
    # Durch Ulm zur A8: Hier endete die B30
    ('B10', 'land', 'Ulm', 'AS Ulm-West', [(48.3930, 10.0195), (48.4040, 10.0000), (48.4124, 9.9835), (48.4238, 9.9745), (48.4348, 9.9755), (48.4500, 9.9700)]),
    # Vom Ende der A65 in Karlsruhe zur A5
    ('B10W', 'land', 'Karlsruhe', 'AS Karlsruhe-Durlach', [(49.0142, 8.4082), (49.0181, 8.4136)]),
    # Westtangente: Seit dem Ring um Braunschweig (ringe.py) gab es vom Ort keinen Weg mehr nach Süden
    ('A391', 'ab', 'AS Braunschweig-Nord', 'Dreieck Braunschweig-Südwest',
     [(52.3111, 10.5137), (52.3006, 10.5062), (52.2934, 10.4956), (52.2846, 10.4906), (52.2723, 10.4926), (52.2630, 10.4870), (52.2519, 10.4961), (52.2440, 10.5045)]),
    # Durch Hamburg von der A1 zur A7 (Elbbrücken, Stresemannstraße, Kieler Straße): Seit dem Ring um Hamburg führte jeder
    # Weg nach Norden über das Maschener Kreuz
    ('B4S', 'land', 'AS Hamburg-Veddel', 'Kreuz Hamburg-Nordwest',
     [(53.5190, 10.0270), (53.5267, 10.0221), (53.5404, 10.0250), (53.5475, 10.0080), (53.5490, 9.9800), (53.5570, 9.9637), (53.5630, 9.9470), (53.5804, 9.9346), (53.5950, 9.9370),
      (53.6120, 9.9340), (53.6230, 9.9260)]),
]
GLATT_KM = 1.0  # so weit vor und hinter dem neuen Knoten läuft die Linie weich auf ihr gerades Stück zu
RAND_KM = 1.6  # so weit werden die Punkte neu gesetzt; dahinter bleibt die Etappe, wie sie war
SCHRITT_KM = 0.1
# Neben einem Rasthof ist jede Etappe im Spiel über 1.500 m lang, sonst fehlt der Platz für Park und Tafeln (laden-test).
# Ein kürzeres Stück bekommt deshalb diese Spiellänge; 1.510 m nach edgeLen in src/map/graph.js
RAST_SPIEL_KM = 28.7
# An einem Knoten mit eigenem Kurs bleibt auch die grobe Linie der Karte so weit fein (export.mjs "fein"), sonst lägen die
# beiden Straßen im Navi weiter aufeinander
FEIN_KM = 3.0


def dekodiere(s, spalten=3):
    aus, vor, i, c = [], [0] * spalten, 0, 0
    while i < len(s):
        v = schub = 0
        while True:
            b = ord(s[i]) - 63
            i += 1
            v |= (b & 0x1F) << schub
            schub += 5
            if b < 0x20:
                break
        vor[c] += ~(v >> 1) if v & 1 else v >> 1
        c += 1
        if c == spalten:
            aus.append(tuple(vor))
            c = 0
    return aus


def schnitte(P, Q):
    """Alle Schnittpunkte zweier Linien: [(Bogenlänge auf P, Bogenlänge auf Q, (Breite, Länge))]."""
    e = geo.Eben(*P[len(P) // 2])
    p, q = [e.xy(*x) for x in P], [e.xy(*x) for x in Q]
    sp, sq = form.kum(P), form.kum(Q)
    aus = []
    for i, ((ax, ay), (bx, by)) in enumerate(zip(p, p[1:])):
        for j, ((cx, cy), (dx, dy)) in enumerate(zip(q, q[1:])):
            n = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx)
            if abs(n) < 1e-12:
                continue
            t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / n
            u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / n
            if 0 <= t <= 1 and 0 <= u <= 1:
                aus.append((sp[i] + t * (sp[i + 1] - sp[i]), sq[j] + u * (sq[j + 1] - sq[j]), e.ll(ax + t * (bx - ax), ay + t * (by - ay))))
    return aus


class Etappe:
    """Eine Etappe von netz.json in Richtung von → bis (der Reihenfolge der Straße): Punkte und Höhen."""

    def __init__(self, netz, strasse, von, bis):
        self.platz = next((i for i, e in enumerate(netz['edges']) if e['road'] == strasse and {e['a'], e['b']} == {von, bis}), None)
        if self.platz is None:
            raise KeyError(f'{strasse}: keine Etappe {von} → {bis}')
        self.e = netz['edges'][self.platz]
        self.gedreht = self.e['a'] != von
        zeilen = dekodiere(self.e['form'])
        if self.gedreht:
            zeilen.reverse()
        self.pts = [(la / 1e5, lo / 1e5) for la, lo, _ in zeilen]
        self.h = [h for _, _, h in zeilen]
        self.s = form.kum(self.pts)

    def hoehe(self, s):
        return float(np.interp(s, self.s, self.h))


def halb(et, s0, knoten, z0, art, hinten, kurs=None, D=0.0):
    """Das Stück der Etappe bis zum Knoten (hinten: ab dem Knoten) als (Punkte, Höhen). Die Richtung am Knoten gibt
    glatt_am_knoten, oder die Linie schwenkt über D km auf den Kurs (Grad) ein. Weiter weg bleiben Punkte und Höhen, wie sie
    waren."""
    vor = form.stueck(et.pts, 0.0, s0, et.s)[:-1] + [knoten]
    nach = [knoten] + form.stueck(et.pts, s0, et.s[-1], et.s)[1:]
    if kurs is None:
        vor, nach = form.glatt_am_knoten(vor, nach, GLATT_KM, gerade=UEBERGANG_GERADE_KM)
        pts = nach if hinten else vor[::-1]
    else:
        pts = nach if hinten else vor[::-1]  # vom Knoten weg gerechnet
        s = form.kum(pts)
        w = math.radians(kurs if hinten else kurs + 180)
        t0 = (math.sin(w), math.cos(w))
        e = geo.Eben(*knoten)
        g = (t0[0] * UEBERGANG_GERADE_KM, t0[1] * UEBERGANG_GERADE_KM)
        z = e.xy(*form.punkt_bei(pts, D, s))
        t1 = form.richtung(pts, D, s, 0.3)
        L = math.hypot(z[0] - g[0], z[1] - g[1])
        bogen = form.hermite(g, (t0[0] * L, t0[1] * L), z, (t1[0] * L, t1[1] * L), max(4, int(L / 0.1)))
        pts = [knoten, e.ll(*g)] + [e.ll(*p) for p in bogen[:-1]] + form.stueck(pts, D, s[-1], s)
    L = et.s[-1] - s0 if hinten else s0
    # ab hier vom Knoten weg gerechnet
    s = form.kum(pts)
    rand = min(max(RAND_KM, D + 0.5), s[-1])
    nah = form.verdichten(form.stueck(pts, 0.0, rand, s), SCHRITT_KM)
    sn = form.kum(nah)
    alt = [et.hoehe(s0 + x * L / s[-1]) if hinten else et.hoehe(s0 - x * L / s[-1]) for x in sn]
    delta = z0 - alt[0]
    d = min(rand, max(0.6, abs(delta) / 4.0))  # höchstens 0,4 % zusätzliche Steigung, wie verlauf.py
    z = [h + delta * max(0.0, 1 - x / d) for h, x in zip(alt, sn)]
    z[0] = z0
    z = [round(v) for v in steigung_klemmen(z, sn, END_STEIGUNG[art])]
    idx = vereinfachen(nah, z, 0.008, 2.0)
    P, H = [nah[k] for k in idx], [z[k] for k in idx]
    for p, x in zip(pts, s):
        if x > rand + 0.02:
            P.append(p)
            H.append(round(et.hoehe(s0 + x * L / s[-1]) if hinten else et.hoehe(s0 - x * L / s[-1])))
    if rand >= s[-1] - 0.02:  # kurzes Stück: sein anderes Ende ist ein Knoten
        P[-1], H[-1] = pts[-1], et.h[-1] if hinten else et.h[0]
    return (P, H) if hinten else (P[::-1], H[::-1])


def game_km(km):
    """Gestauchte Länge einer langen Etappe, wie gameKm in src/map/graph.js."""
    return km if km <= 150 else 150 + 60 * math.log(1 + (km - 150) / 60)


def teilen(netz, eintrag, log):
    kennung, name, art, cc, pop, echt, wege, *lage = eintrag
    if kennung in netz['nodes']:
        log(f'{kennung}: schon da')
        return
    strassen = {r['id']: r for r in netz['roads']}
    et = [Etappe(netz, w[0], w[1], w[2]) for w in wege]
    if lage:
        s, _, ort = form.lot(et[0].pts, *lage[0], et[0].s)
        s0 = [s] + [form.lot(x.pts, *ort, x.s)[0] for x in et[1:]]
    elif len(et) == 2:
        k = min(schnitte(et[0].pts, et[1].pts), key=lambda x: geo.hav(*x[2], *echt), default=None)
        if k is None:
            raise ValueError(f'{kennung}: die Linien kreuzen sich nicht')
        s0, ort = [k[0], k[1]], k[2]
    else:
        s, _, ort = form.lot(et[0].pts, *echt, et[0].s)
        s0 = [s]
    knoten = (round(ort[0], 4), round(ort[1], 4))
    z0 = float(round(sum(e.hoehe(s) for e, s in zip(et, s0)) / len(et)))
    netz['nodes'][kennung] = {'name': name, 'lat': knoten[0], 'lon': knoten[1], 'kind': art, 'cc': cc, 'pop': pop, 'places': []}
    log(f'{kennung}: {knoten[0]:.4f}, {knoten[1]:.4f}, {geo.hav(*knoten, *echt):.1f} km neben der echten Lage, {z0:.0f} m')
    for (strasse, von, bis, bleibt, *schwenk), e, s in zip(wege, et, s0):
        kurs, *D = schwenk or (None, 0.0, 0.0)
        r = strassen[strasse]
        alt = e.e
        basis = alt.get('spielKm', game_km(alt['km']))
        stuecke = []
        for hinten, (a, b) in ((False, (von, kennung)), (True, (kennung, bis))):
            if bleibt != 'ganz' and bleibt != ('bis' if hinten else 'von'):
                continue
            P, H = halb(e, s, knoten, z0, r['kind'], hinten, kurs, D[hinten])
            if e.gedreht:
                P, H, a, b = P[::-1], H[::-1], b, a
            neu = {'a': a, 'b': b, 'road': strasse, 'km': round(form.kum(P)[-1], 1), 'pts': [], 'form': form_kodieren(P, H), 'status': alt['status']}
            if any(len(w) > 4 for w in wege):
                fein = D[hinten] + 1.0 if kurs is not None else FEIN_KM
                neu['fein'] = [fein, 0] if a == kennung else [0, fein]
            if alt.get('ufer'):
                neu['ufer'] = alt['ufer']
            spiel = basis * form.kum(P)[-1] / e.s[-1]
            if 'rast' in (netz['nodes'][a]['kind'], netz['nodes'][b]['kind']) and spiel < RAST_SPIEL_KM:
                neu['spielKm'] = RAST_SPIEL_KM
            elif basis != alt['km'] or 'spielKm' in alt:
                neu['spielKm'] = round(spiel, 2)
            stuecke.append(neu)
            log(f'  {strasse} {a} → {b}: {neu["km"]} km, Höhe am Knoten {e.hoehe(s):.0f} → {z0:.0f} m')
        netz['edges'][e.platz] = stuecke[0]
        netz['edges'].extend(stuecke[1:])
        k = r['nodes'].index(von)
        if r['nodes'][k + 1] != bis:
            raise ValueError(f'{strasse}: {bis} folgt nicht auf {von}')
        if bleibt == 'ganz':
            r['nodes'].insert(k + 1, kennung)
        elif bleibt == 'von' and k + 2 == len(r['nodes']):
            r['nodes'][k + 1] = kennung
        elif bleibt == 'bis' and k == 0:
            r['nodes'][0] = kennung
        else:
            raise ValueError(f'{strasse}: {von} → {bis} liegt nicht am Ende')


def knotenhoehe(netz, kennung):
    for e in netz['edges']:
        if kennung in (e['a'], e['b']):
            return dekodiere(e['form'])[0 if e['a'] == kennung else -1][2]
    return None


def bauen(netz, eintrag, gel, log):
    strasse, art, von, bis, weg = eintrag
    if any(r['id'] == strasse for r in netz['roads']):
        log(f'{strasse}: schon da')
        return
    A, B = netz['nodes'][von], netz['nodes'][bis]
    punkte = [(A['lat'], A['lon'])] + weg + [(B['lat'], B['lon'])]
    e = geo.Eben(*punkte[len(punkte) // 2])
    pts = [e.ll(*p) for p in form.catmull([e.xy(*p) for p in punkte], 0.1)]
    pts[0], pts[-1] = punkte[0], punkte[-1]
    lage, bogen, proben, ds = gleichmaessig(pts, hoehen.SCHRITT)
    P = [lage[k] for k in proben]
    gel.vorbereiten(P)
    roh = np.array([gel.hoehe(*p) for p in P])
    z = hoehen.profil(roh, np.zeros(len(P), bool), ds, art)
    ha, hb = knotenhoehe(netz, von), knotenhoehe(netz, bis)
    L = bogen[-1]
    u = np.arange(len(z)) * ds
    for ziel, v, ist in ((ha, u, z[0]), (hb, u[-1] - u, z[-1])):
        D = min(L / 2, max(0.6, abs(ziel - ist) / 4.0))
        z = z + (ziel - ist) * np.clip(1 - v / D, 0, None)
    zp = np.interp(bogen, u, z)
    zp[0], zp[-1] = ha, hb
    h = [round(v) for v in steigung_klemmen(zp, bogen, END_STEIGUNG[art])]
    idx = vereinfachen(lage, h, 0.008, 2.0)
    Q, H = [lage[k] for k in idx], [h[k] for k in idx]
    netz['roads'].append({'id': strasse, 'kind': art, 'cc': A['cc'], 'nodes': [von, bis]})
    netz['edges'].append({'a': von, 'b': bis, 'road': strasse, 'km': round(form.kum(Q)[-1], 1), 'pts': [], 'form': form_kodieren(Q, H), 'status': 1})
    log(f'{strasse} {von} → {bis}: {form.kum(Q)[-1]:.1f} km, {len(Q)} Punkte, {min(h)} bis {max(h)} m')


def main():
    pfad, arbeit = sys.argv[1:3]
    with open(pfad, encoding='utf-8') as f:
        netz = json.load(f)
    for eintrag in TEILEN:
        teilen(netz, eintrag, print)
    for kennung, (name, art) in UMBENANNT.items():
        netz['nodes'][kennung].update(name=name, kind=art)
    gel = hoehen.Gelaende(arbeit, print)
    for eintrag in NEU:
        bauen(netz, eintrag, gel, print)
    d = lambda v: json.dumps(v, ensure_ascii=False)  # noqa: E731
    with open(pfad, 'w', encoding='utf-8') as f:
        f.write('{\n"places": {\n' + ',\n'.join(d(k) + ': ' + d(v) for k, v in netz['places'].items()) + '\n},\n')
        f.write('"nodes": {\n' + ',\n'.join(d(k) + ': ' + d(v) for k, v in netz['nodes'].items()) + '\n},\n')
        f.write('"roads": [\n' + ',\n'.join(d(v) for v in netz['roads']) + '\n],\n')
        f.write('"ladeparks": ' + d(netz['ladeparks']) + ',\n')
        f.write('"edges": [\n' + ',\n'.join(d(v) for v in netz['edges']) + '\n]\n}\n')


if __name__ == '__main__':
    main()

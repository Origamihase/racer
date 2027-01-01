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
    # Hier verlassen die Bundesstraßen unten die Autobahn oder kreuzen sie
    ('AS Olpe', 'Olpe', 'as', 'DE', 0, (51.0305, 7.8238), [('A45', 'AS Hagen-Süd', 'Kreuz Olpe-Süd', 'ganz')]),
    ('AS Rheinböllen', 'Rheinböllen', 'as', 'DE', 0, (49.9985, 7.6830), [('A61', 'Kreuz Koblenz', 'Dreieck Nahetal', 'ganz')]),
    ('AS Ulmen', 'Ulmen', 'as', 'DE', 0, (50.2082, 6.9735), [('A48', 'Kehrig', 'Dreieck Vulkaneifel', 'ganz')]),
    ('AS Emmerich', 'Emmerich', 'as', 'DE', 0, (51.8632, 6.2432), [('A3', 'Arnhem', 'AS Dinxperlo', 'ganz')]),
    ('AS Lorsch', 'Lorsch', 'as', 'DE', 0, (49.6607, 8.5542), [('A67', 'Darmstädter Kreuz', 'Viernheimer Dreieck', 'ganz')]),
    ('AS Neuwied (A3)', 'Neuwied', 'as', 'DE', 0, (50.5640, 7.5270), [('A3', 'AS Waldbreitbach', 'Mogendorf', 'ganz')]),
]
# Orte, die jetzt an einer neuen Straße liegen und nicht mehr am Ende eines Zubringers von der Autobahn: Kennung, Name, Art,
# Land, Einwohner, Lage und die Orte mit ihrem Weg bis zum Knoten (km). Malente liegt zwischen den beiden echten Abzweigen der
# B76 (L56 und L174, je rund 7 km), Neustadt an der Aisch ist der Ort, in dem die B470 auf die B8 trifft.
ORTE = [
    ('AS Malente (B76)', 'Malente', 'as', 'DE', 0, (54.1330, 10.5300), [('Malente', 6.5)]),
    ('Neuwied', 'Neuwied', 'ort', 'DE', 66805, (50.4336, 7.4706), [('Neuwied', 0.0)]),
    ('Bad Windsheim', 'Bad Windsheim', 'ort', 'DE', 12022, (49.5027, 10.4154), [('Bad Windsheim', 0.0)]),
    ('Neustadt an der Aisch', 'Neustadt an der Aisch', 'via', 'DE', 13179, (49.5790, 10.6100), []),
]
# Das Kreuz Hagen liegt an der A45; an dieser Stelle der A1 ist die Ausfahrt Hagen-Nord (87). Wo Malente und Neuwied bisher
# an der Autobahn hingen, heißen die Ausfahrten in Wirklichkeit Neustadt in Holstein (A1) und Plaidt (A61). Die Kennungen
# bleiben.
UMBENANNT = {'Kreuz Hagen': ('Hagen-Nord', 'as'), 'AS Malente': ('Neustadt in Holstein', 'as'), 'AS Neuwied': ('Plaidt', 'as')}
# Die Anschlussstelle für Dinxperlo liegt an der A3 in Deutschland, nur der Ort jenseits der Grenze
LAND = {'AS Dinxperlo': 'DE'}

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
    # Bundesstraßen quer zu den Autobahnen: Ohne sie fuhr das Navi von Rendsburg nach Friedrichstadt 206 statt 45 km, von
    # Bensheim nach Worms 95 statt 21. Mehrere Einträge mit derselben Kennung setzen die Straße fort
    ('B202', 'land', 'Rendsburg', 'Friedrichstadt',
     [(54.3058, 9.6331), (54.3101, 9.6232), (54.3080, 9.6063), (54.3037, 9.6010), (54.3032, 9.5975), (54.3094, 9.5558), (54.3022, 9.5223), (54.3007, 9.5069),
      (54.2947, 9.4934), (54.2887, 9.4873), (54.2864, 9.4816), (54.2886, 9.4450), (54.2929, 9.4327), (54.3042, 9.4273), (54.3204, 9.4106), (54.3215, 9.3863), (54.3140, 9.3750),
      (54.3129, 9.3569), (54.3140, 9.3428), (54.3089, 9.3178), (54.3143, 9.3089), (54.3260, 9.3055), (54.3503, 9.2551), (54.3578, 9.2454), (54.3612, 9.2447), (54.3589, 9.2213),
      (54.3597, 9.2080), (54.3641, 9.1730), (54.3664, 9.1670), (54.3663, 9.1424), (54.3698, 9.1190)]),
    ('B203', 'land', 'Rendsburg', 'Heide',
     [(54.2920, 9.5831), (54.2746, 9.5706), (54.2643, 9.5443), (54.2570, 9.5342), (54.2440, 9.5285), (54.2270, 9.5130), (54.2283, 9.5031), (54.2235, 9.4931), (54.2220, 9.4652),
      (54.2229, 9.4406), (54.2173, 9.3956), (54.2168, 9.3775), (54.2195, 9.3493), (54.2183, 9.3346), (54.2195, 9.3032), (54.2127, 9.2732), (54.2059, 9.2632), (54.1946, 9.2249),
      (54.1964, 9.2115), (54.1943, 9.1939), (54.2005, 9.1500), (54.2015, 9.1215)]),
    ('B199', 'land', 'Flensburg', 'Niebüll',
     [(54.7728, 9.3474), (54.7724, 9.3417), (54.7768, 9.3379), (54.7780, 9.3087), (54.7756, 9.2807), (54.7721, 9.2616), (54.7734, 9.2289), (54.7667, 9.2027), (54.7593, 9.1845),
      (54.7622, 9.1638), (54.7541, 9.1404), (54.7486, 9.1170), (54.7479, 9.1057), (54.7498, 9.0848), (54.7416, 9.0586), (54.7445, 9.0328), (54.7546, 8.9979), (54.7597, 8.9856),
      (54.7714, 8.9760), (54.7733, 8.9696), (54.7779, 8.9641), (54.7875, 8.9377), (54.7931, 8.9167), (54.7962, 8.8958)]),
    ('B76', 'land', 'AS Malente (B76)', 'Kiel',
     [(54.1337, 10.5050), (54.1386, 10.4929), (54.1416, 10.4694), (54.1454, 10.4623),
      (54.1461, 10.4550), (54.1546, 10.4484), (54.1618, 10.4285), (54.1607, 10.4068), (54.2035, 10.3441), (54.2078, 10.3423), (54.2161, 10.3492), (54.2296, 10.3345),
      (54.2470, 10.2983), (54.2489, 10.2907), (54.2476, 10.2824), (54.2487, 10.2775), (54.2534, 10.2731), (54.2609, 10.2712), (54.2831, 10.2407), (54.2884, 10.2278),
      (54.2914, 10.2085), (54.2964, 10.1977), (54.2977, 10.1602)]),
    ('B76', 'land', 'Scharbeutz', 'AS Malente (B76)',
     [(54.0524, 10.7333), (54.0575, 10.7279), (54.0626, 10.7156), (54.0730, 10.7086), (54.0890, 10.6849), (54.1161, 10.6543), (54.1193, 10.6373), (54.1155, 10.6206),
      (54.1229, 10.5994), (54.1238, 10.5829), (54.1282, 10.5767), (54.1319, 10.5612)]),
    ('B55', 'land', 'AS Olpe', 'Meschede',
     [(51.0389, 7.8440), (51.0473, 7.8575), (51.0455, 7.8664), (51.0474, 7.8751), (51.0472, 7.8881), (51.0556, 7.9086), (51.0637, 7.9199), (51.0705, 7.9388),
      (51.0759, 7.9450), (51.0815, 7.9644), (51.0882, 7.9734), (51.0877, 7.9857), (51.0904, 7.9990), (51.0943, 8.0049), (51.0962, 8.0157), (51.0951, 8.0211), (51.1085, 8.0354),
      (51.1164, 8.0234), (51.1324, 8.0143), (51.1427, 8.0169), (51.1546, 8.0537), (51.1486, 8.0660), (51.1490, 8.0705), (51.1747, 8.1225), (51.1776, 8.1235), (51.1839, 8.1193),
      (51.1883, 8.1218), (51.1926, 8.1373), (51.1921, 8.1428), (51.1965, 8.1552), (51.1995, 8.1586), (51.2091, 8.1578), (51.2119, 8.1600), (51.2162, 8.1576), (51.2332, 8.1589),
      (51.2408, 8.1678), (51.2443, 8.1634), (51.2475, 8.1638), (51.2526, 8.1667), (51.2628, 8.1833), (51.2625, 8.1867), (51.2535, 8.1960), (51.2504, 8.2045), (51.2589, 8.2292),
      (51.2741, 8.2566), (51.2832, 8.2628), (51.3095, 8.2564), (51.3165, 8.2684), (51.3240, 8.2562), (51.3327, 8.2547), (51.3371, 8.2604), (51.3402, 8.2725)]),
    ('B308', 'land', 'Lindau', 'Bad Hindelang',
     [(47.5930, 9.8366), (47.5946, 9.8378), (47.5916, 9.8500), (47.5940, 9.8633), (47.5867, 9.8692), (47.5858, 9.8739), (47.6022, 9.9027),
      (47.6065, 9.9252), (47.6037, 9.9353), (47.5952, 9.9434), (47.5699, 9.9288), (47.5652, 9.9592), (47.5549, 9.9775), (47.5566, 9.9904), (47.5547, 9.9918), (47.5496, 9.9879),
      (47.5448, 9.9905), (47.5465, 9.9964), (47.5525, 10.0236), (47.5493, 10.0282), (47.5492, 10.0366), (47.5516, 10.0440), (47.5510, 10.0483), (47.5546, 10.0569),
      (47.5541, 10.0726), (47.5582, 10.1054), (47.5568, 10.1192), (47.5661, 10.1565), (47.5693, 10.1851), (47.5682, 10.1919), (47.5610, 10.2057), (47.5609, 10.2212),
      (47.5621, 10.2256), (47.5724, 10.2370), (47.5724, 10.2397), (47.5701, 10.2444), (47.5664, 10.2410), (47.5620, 10.2428), (47.5447, 10.2669), (47.5296, 10.2669),
      (47.5205, 10.2704), (47.5188, 10.2851), (47.5107, 10.2944), (47.5055, 10.3145), (47.5030, 10.3457)]),
    ('L224', 'land', 'Bacharach', 'AS Rheinböllen', [(50.0535, 7.7464), (50.0480, 7.7370), (50.0420, 7.7270), (50.0365, 7.7174), (50.0267, 7.6990), (50.0150, 7.6880)]),
    ('B50', 'land', 'AS Rheinböllen', 'Traben-Trarbach',
     [(49.9981, 7.6661), (49.9860, 7.6273), (49.9788, 7.6122), (49.9782, 7.5932), (49.9684, 7.5680), (49.9691, 7.5623), (49.9797, 7.5468), (49.9811, 7.5400), (49.9747, 7.5234),
      (49.9738, 7.5021), (49.9687, 7.4923), (49.9592, 7.4558), (49.9576, 7.4156), (49.9375, 7.3674), (49.9362, 7.3587), (49.9373, 7.3081), (49.9543, 7.2959), (49.9582, 7.2956),
      (49.9640, 7.2878), (49.9625, 7.2736), (49.9430, 7.2534), (49.9482, 7.2348), (49.9561, 7.2275), (49.9590, 7.2161), (49.9580, 7.1980), (49.9500, 7.1700), (49.9440, 7.1400)]),
    ('B259', 'land', 'Cochem', 'AS Ulmen',
     [(50.1361, 7.1442), (50.1369, 7.1380), (50.1446, 7.1225), (50.1602, 7.1090), (50.1612, 7.1012), (50.1680, 7.0950), (50.1703, 7.0873), (50.1782, 7.0746), (50.1858, 7.0771),
      (50.1888, 7.0744), (50.1891, 7.0701), (50.1846, 7.0532), (50.1905, 7.0278), (50.1919, 7.0090), (50.1945, 7.0023), (50.1939, 6.9911), (50.1962, 6.9854)]),
    ('B241', 'land', 'Diemelstadt', 'Beverungen',
     [(51.4796, 9.0463), (51.4756, 9.0870), (51.4698, 9.1088), (51.4817, 9.1086), (51.4913, 9.1139), (51.5098, 9.1376), (51.5155, 9.1421), (51.5257, 9.1431), (51.5344, 9.1383),
      (51.5364, 9.1539), (51.5360, 9.1677), (51.5391, 9.1884), (51.5481, 9.2167), (51.5636, 9.2472), (51.5693, 9.2517), (51.5775, 9.2491), (51.5906, 9.2509), (51.6031, 9.2630),
      (51.6085, 9.2630), (51.6130, 9.2716), (51.6169, 9.2726), (51.6194, 9.2825), (51.6294, 9.2958), (51.6317, 9.3083), (51.6402, 9.3094), (51.6455, 9.3150), (51.6509, 9.3277),
      (51.6518, 9.3377), (51.6576, 9.3476)]),
    ('B480', 'land', 'Kreuz Wünnenberg-Haaren', 'Meschede',
     [(51.5549, 8.7162), (51.5487, 8.7144), (51.5369, 8.7051), (51.5290, 8.6846), (51.5181, 8.6829), (51.5071, 8.6732), (51.4954, 8.6707), (51.4910, 8.6621), (51.4808, 8.6556),
      (51.4771, 8.6475), (51.4685, 8.6381), (51.4646, 8.6375), (51.4601, 8.6290), (51.4590, 8.6245), (51.4603, 8.6163), (51.4567, 8.6117), (51.4533, 8.6019), (51.4485, 8.5972),
      (51.4440, 8.5792), (51.4398, 8.5707), (51.4330, 8.5707), (51.4198, 8.5827), (51.4139, 8.5776), (51.4071, 8.5764), (51.4043, 8.5552), (51.3968, 8.5432), (51.3896, 8.5395),
      (51.3865, 8.5209), (51.3861, 8.4988), (51.3820, 8.4801), (51.3762, 8.4648), (51.3698, 8.4647), (51.3672, 8.4577), (51.3679, 8.4438),
      (51.3736, 8.4427), (51.3791, 8.4361), (51.3798, 8.4294), (51.3787, 8.4224), (51.3631, 8.3817), (51.3583, 8.3461), (51.3589, 8.3343), (51.3662, 8.3172), (51.3647, 8.2864)]),
    ('B220', 'land', 'Kleve', 'AS Emmerich',
     [(51.8014, 6.1645), (51.8038, 6.1905), (51.8194, 6.2243), (51.8414, 6.2272), (51.8490, 6.2407)]),
    ('B37', 'land', 'Mannheim', 'Ludwigshafen', [(49.4852, 8.4585)]),
    ('A656', 'ab', 'Mannheim', 'Heidelberg', [(49.4770, 8.4850), (49.4700, 8.5150), (49.4420, 8.5912), (49.4215, 8.6278)]),
    ('B47', 'land', 'Bensheim', 'AS Lorsch', [(49.6723, 8.5987), (49.6675, 8.5848), (49.6613, 8.5396)]),
    ('B47', 'land', 'AS Lorsch', 'Worms',
     [(49.6539, 8.5114), (49.6461, 8.4882), (49.6430, 8.4795), (49.6377, 8.4723), (49.6347, 8.4615), (49.6346, 8.4510), (49.6389, 8.4302), (49.6346, 8.3925)]),
    ('B2S', 'land', 'Leipzig', 'Markkleeberg', [(51.3330, 12.3700), (51.3141, 12.3614), (51.3054, 12.3677), (51.2990, 12.3764), (51.2878, 12.3783)]),
    ('B92', 'land', 'Gera', 'Netzschkau',
     [(50.8626, 12.0813), (50.8583, 12.0762), (50.8444, 12.0779), (50.8316, 12.0710), (50.8243, 12.0780), (50.8145, 12.0734), (50.8095, 12.0761), (50.8042, 12.0681),
      (50.7945, 12.0613), (50.7836, 12.0601), (50.7782, 12.0669), (50.7728, 12.0692), (50.7691, 12.0840), (50.7654, 12.0890), (50.7515, 12.0921), (50.7409, 12.0863),
      (50.7356, 12.0907), (50.7304, 12.1028), (50.7239, 12.1093), (50.7191, 12.1098), (50.7105, 12.1169), (50.6896, 12.1181), (50.6734, 12.1469), (50.6717, 12.1541),
      (50.6648, 12.1567), (50.6555, 12.1690), (50.6554, 12.1788), (50.6577, 12.1900), (50.6563, 12.1949), (50.6512, 12.1932), (50.6434, 12.1964), (50.6403, 12.2076),
      (50.6354, 12.2083), (50.6329, 12.2165), (50.6294, 12.2265)]),
    ('B256', 'land', 'AS Neuwied (A3)', 'Neuwied',
     [(50.5479, 7.5261), (50.5361, 7.5102), (50.5313, 7.4906), (50.5268, 7.4871), (50.5050, 7.4812), (50.5015, 7.4774), (50.4956, 7.4841), (50.4933, 7.4935), (50.4884, 7.4961),
      (50.4804, 7.4947), (50.4736, 7.4859), (50.4655, 7.4870), (50.4586, 7.4807), (50.4503, 7.4863), (50.4433, 7.4843)]),
    ('B256', 'land', 'Neuwied', 'AS Neuwied',
     [(50.4240, 7.4570), (50.4150, 7.4420), (50.4090, 7.4230), (50.3950, 7.4150)]),
    ('B470', 'land', 'AS Bad Windsheim', 'Bad Windsheim',
     [(49.4470, 10.2487), (49.4499, 10.2739), (49.4569, 10.2919), (49.4600, 10.3138), (49.4699, 10.3583), (49.4753, 10.3716), (49.4843, 10.3851), (49.4905, 10.3940)]),
    ('B470', 'land', 'Bad Windsheim', 'Neustadt an der Aisch',
     [(49.5105, 10.4291), (49.5118, 10.4643), (49.5266, 10.4802), (49.5360, 10.4982), (49.5468, 10.5098), (49.5533, 10.5353), (49.5772, 10.5802), (49.5785, 10.5888)]),
    ('B8', 'land', 'Neustadt an der Aisch', 'Nürnberg',
     [(49.5885, 10.6217), (49.5878, 10.6261), (49.5806, 10.6427), (49.5719, 10.6537), (49.5671, 10.6774), (49.5566, 10.7002), (49.5549, 10.7327), (49.5500, 10.7359),
      (49.5378, 10.7324), (49.5293, 10.7393), (49.5174, 10.7581), (49.4998, 10.7619), (49.4878, 10.7785), (49.4835, 10.7898), (49.4820, 10.7993), (49.4830, 10.8206),
      (49.4893, 10.8377), (49.4902, 10.8467), (49.4884, 10.8636), (49.4809, 10.8819), (49.4790, 10.8923), (49.4776, 10.9274), (49.4829, 10.9368), (49.4856, 10.9501),
      (49.4807, 10.9735), (49.4750, 10.9930), (49.4557, 11.0413)]),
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
    road = next((r for r in netz['roads'] if r['id'] == strasse), None)
    if road and {von, bis} in [set(x) for x in zip(road['nodes'], road['nodes'][1:])]:
        log(f'{strasse} {von} → {bis}: schon da')
        return
    if road and road['nodes'][-1] != von and road['nodes'][0] != bis:
        raise ValueError(f'{strasse}: {von} → {bis} schließt nicht an')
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
    ha, hb = (float(x) if (x := knotenhoehe(netz, k)) is not None else float(round(z[i])) for k, i in ((von, 0), (bis, -1)))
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
    if road is None:
        netz['roads'].append({'id': strasse, 'kind': art, 'cc': A['cc'], 'nodes': [von, bis]})
    elif road['nodes'][-1] == von:
        road['nodes'].append(bis)
    else:
        road['nodes'].insert(0, von)
    netz['edges'].append({'a': von, 'b': bis, 'road': strasse, 'km': round(form.kum(Q)[-1], 1), 'pts': [], 'form': form_kodieren(Q, H), 'status': 1})
    log(f'{strasse} {von} → {bis}: {form.kum(Q)[-1]:.1f} km, {len(Q)} Punkte, {min(h)} bis {max(h)} m')


def anlegen(netz, eintrag, log):
    kennung, name, art, cc, pop, (lat, lon), orte = eintrag
    if kennung in netz['nodes']:
        log(f'{kennung}: schon da')
        return
    for ort, _ in orte:
        for k in netz['nodes'].values():
            for n in (k, k.get('grob') or {}):
                if 'places' in n:
                    n['places'] = [p for p in n['places'] if p[0] != ort]
    netz['nodes'][kennung] = {'name': name, 'lat': lat, 'lon': lon, 'kind': art, 'cc': cc, 'pop': pop, 'places': [list(p) for p in orte]}
    log(f'{kennung}: {lat:.4f}, {lon:.4f}, ' + (', '.join(f'{o} in {km} km' for o, km in orte) or 'ohne Ort'))


def main():
    pfad, arbeit = sys.argv[1:3]
    with open(pfad, encoding='utf-8') as f:
        netz = json.load(f)
    for eintrag in TEILEN:
        teilen(netz, eintrag, print)
    for eintrag in ORTE:
        anlegen(netz, eintrag, print)
    for kennung, (name, art) in UMBENANNT.items():
        netz['nodes'][kennung].update(name=name, kind=art)
    for kennung, cc in LAND.items():
        netz['nodes'][kennung]['cc'] = cc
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

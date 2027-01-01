# Die Karte von „Navi ferngesteuert XXL“

`netz.json` ist die Quelle der Spielkarte: 426 Orte aus dem SkylineTV-LIVE-Wiki und die erträumte SkylineTV-LIVE-Stadt, 902 Knoten (Ausfahrten, Kreuze,
Endpunkte, 236 Rasthöfe), 260 Straßen und 1113 Etappen mit zusammen rund 65.600 km Autobahnen und Landstraßen von Lappland bis
Malta, in den USA und Japan, dazu Fähren, Autozüge und Luftfracht ab Frankfurt.

    npm run map     # netz.json → src/map/data.js und src/map/shapes.js (kompakte Daten für das Spiel)
    npm test        # prüft Karte, Routen, Streckenlogik und Straßenverläufe ohne Grafik

- `src/map/graph.js` macht daraus den Graphen: Routen wie ein echtes Navi (Kartenkilometer), Fernziele für die
  Schilder, Spiellängen im Maßstab 1:19.
- `src/game/trip.js` baut beim Fahren daraus die Strecke: Autobahn, Ausfahrt, Rampe, Zubringer, Ortsdurchfahrt mit
  Ziel, Landstraße, Auffahrt.
- `src/map/shapes.js` (erzeugt) enthält je Etappe den echten Verlauf mit Höhen: `edgeShape(i)` liefert
  `{ n, lat, lon, elev, matched }` in Richtung Knoten a → Knoten b (`matched` beschreibt nur die Lage: 2 abgeglichen,
  1 teilweise, 0 Ersatzverlauf; `elev` kommt bei jedem Status aus dem Gelände und gilt immer), dekodiert beim ersten
  Abruf und zwischengespeichert (dasselbe Objekt bei jedem Abruf, nur zum Lesen; ein falscher Index wirft einen
  `RangeError`); `shapeCount` ist die Zahl der Etappen.
  Anfangs- und Endpunkt sind genau die Knoten aus `data.js`. Die Zwischenpunkte in `data.js` sind derselbe
  Verlauf, auf 1,5 km vereinfacht (1e-3°); der erste und der letzte sind die Richtungspunkte des Verlaufs 0,1 bis
  0,3 km vor den Knoten (1e-4°), so zeigen `straight()` in `graph.js`, `turnAngle` in `trip.js` und die Karte an
  jedem Knoten in dieselbe Richtung wie der Verlauf (Abweichung höchstens 2,7°, vorher Median 12°, bis 118°).

## Woher die Daten kommen

`quelle/` enthält die Skripte, mit denen `netz.json` entstanden ist (sie laufen nicht im Build).

Das Netz (Orte, Straßen, Reihenfolge der Knoten) stammt aus dem Wiki und ist von Hand gebaut:

1. `places_final.py`: Orte aus dem Wiki-Export (Kategorie der Streams je Ort) mit Koordinaten.
2. `roads_def.py`: die Fernstraßen von Hand als Folgen von Orten, Kreuzen und Durchgangspunkten.
3. `build_net.py`, `build_graph.py`: Koordinaten auflösen, alle Wiki-Orte an die nächste Straße hängen
   (Anschlussstelle mit Zubringer), Knoten und Etappen bilden.
4. `enrich.py`, `pack.py`: Einwohnerzahlen ergänzen und alles in `netz.json` schreiben.

Von Hand dazu kam am 07.12.2026 die **SkylineTV-LIVE-Stadt**, Adams erträumte Modellbahnstadt aus dem Hamburg-Stream
vom 29.03.2018 (Miniatur Wunderland, 4:38:55). Sie steht als letzter Ort in `netz.json` (so behalten alle anderen
ihre Nummer), liegt in der Speicherstadt beim Miniatur Wunderland und hängt an der Anschlussstelle Hamburg-Veddel
hinter Hamburg (7,0 km statt 6,6 km): Wer dort ohne Ziel abfährt, fährt weiter nach Hamburg. Ihre Einwohnerzahl gibt
nur die Größe des Orts an (Großstadt, 1,2 km Ortsdurchfahrt) und wird nirgends angezeigt.

Koordinaten und Einwohnerzahlen stammen aus dem Ortsverzeichnis von [GeoNames](https://www.geonames.org/)
(Lizenz CC BY 4.0).

#### Einwohner auf der Ortskarte

Die Einwohnerzahl in `netz.json` ist zugleich das Maß des gebauten Orts: Länge der Ortsdurchfahrt, Häuser, Brunnen und
Schilder richten sich danach. Auf der Ortskarte der großen Karte liest man sie als Zahl. Am 1.1.2027 stand dort für sieben
Orte die eines Namensvetters („Alfeld (Mittelfranken) · 19.138 Einwohner“ ist Alfeld an der Leine), für 22 weitere eine
grobe Schätzung und für 32 eine, die um mehr als ein Zehntel überholt war (in Berlin knapp darunter). Was die Karte dort
nennt, steht in `src/map/einwohner.js`. Runde Zahlen bekommen ein „rund“, Ortsteile ohne eigene Zahl keine.

`quelle/einwohner.py` vergleicht alle Orte mit dem neuesten Ortsverzeichnis von GeoNames und mit den Ortspunkten von
Overture Maps (OpenStreetMap). Dort liegt jeder Ort der Karte auch, wo er in Wirklichkeit liegt. Die Zahlen:

- Hessen (Borken, Kirchheim, Dautphetal, Diemelsee, Fuldabrück, Gründau, Haunetal, Lahnau, Pohlheim, Erlensee, Frankfurt,
  Fränkisch-Crumbach, Gersfeld, Hanau, Offenbach, Ulrichstein):
  [Hessisches Statistisches Landesamt](https://statistik.hessen.de/sites/statistik.hessen.de/files/2025-06/ai2_aii_aiii_av_24-2hj.pdf), 31.12.2024
- Alfeld, Erlangen: [Bayerisches Landesamt für Statistik](https://statistik.bayern.de/mam/produkte/veroffentlichungen/statistische_berichte/a1200c_202444.pdf), 31.12.2024
- Friedrichstadt, Flensburg, Wacken: [Statistikamt Nord](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/SHHeft_derivate_00015061/A_I_2_vj4_2024_Zensus2022_SH.pdf), 31.12.2024
- Rüdersdorf: [Amt für Statistik Berlin-Brandenburg](https://www.statistischebibliothek.de/mir/servlets/MCRFileNodeServlet/BBHeft_derivate_00034819/SB_A01-04-00_2024j01_BB.pdf), 31.12.2024; Berlin: [dasselbe](https://www.statistik-berlin-brandenburg.de/095-2025), Ende 2025
- Walldorf: [Sozialatlas Mörfelden-Walldorf](https://www.moerfelden-walldorf.de/pdfs/sozialatlast/1fin-praesentation-sozialatlas-31.12.2022-hb.pdf?cid=wl4), 31.12.2022
- Leipzig: [Statistisches Landesamt Sachsen](https://www.statistik.sachsen.de/download/presse-2025/mi_statistik-sachsen-085-2025_bevoelkerungsentwicklung-2024.pdf), 31.12.2024;
  Warstein: [IT.NRW](https://warstein.de/fileadmin/user_upload/Dokumente/Rathaus-Politik/2024-06-04_Kommunalprofil_Stadt_Warstein_-_IT.NRW_Stand_23.05.2024.pdf), 31.12.2022;
  Bad Kreuznach: [City Population](https://www.citypopulation.de/en/germany/rheinlandpfalz/bad_kreuznach/07133006__bad_kreuznach)
- Wien: [Statistik Austria](https://www.statistik.at/fileadmin/announcement/2026/02/20260209Bevoelkerung1.1.2026.pdf), 1.1.2026;
  Luxemburg: [Ville de Luxembourg](https://www.vdl.lu/en/node/83365), 31.12.2025;
  Amsterdam, Rotterdam: [CBS, nach promovendum.nl](https://www.promovendum.nl/blog/grootste-steden-nederland-top-10), 1.1.2026;
  Montpellier: [Insee](https://insee.fr/fr/statistiques/fichier/8680740/PopRef2023_dep34_HERAULT.pdf), 2023;
  Rom: [Istat, nach ilmeteo.net](https://www.ilmeteo.net/notizie/attualita/le-10-citta-piu-popolose-d-italia-la-classifica-aggiornata.html), 1.1.2025;
  Haverslev: [dänische Wikipedia](https://wikiwand.com/da/Haverslev_(Rebild_Kommune)), 2024;
  Santo Domingo Este: [Volkszählung 2022, nach City Population](https://www.citypopulation.de/en/domrep/mun/admin/3201__santo_domingo_este)
- Fredericksburg: [U.S. Census Bureau](https://www.census.gov/quickfacts/fact/table/fredericksburgcitytexas/PST045223), 2020;
  Bay Lake, Lake Buena Vista, Kissimmee: [Volkszählung 2020, State of Florida](https://www.edr.state.fl.us/Content/state-data-center/censusproducts/Data/CensusSummary2020.pdf)
- Adeje, Amman, Arona, Caorle, Celrà, Neuhausen, Prag, Romanshorn, Sirmione, Zernez: OpenStreetMap über Overture Maps
- Cortina d'Ampezzo: GeoNames
- Torfhaus: „Diese Siedlung ist so klein, dass Wikipedia keine Einwohnerzahl kennt“, Adam im
  [Stream vom 7.12.2017](https://youtu.be/noKPMVtPuT0?t=5)

### Straßenverläufe und Höhen

`verlauf.py` legt jede Etappe auf ihren echten Verlauf und schreibt Form, Höhen, Abgleich und Kilometer in
`netz.json` zurück (der Handstand bleibt bei jedem verschobenen Knoten in `grob` erhalten, so ist der Lauf
wiederholbar):

    python3 -I tools/map/quelle/verlauf.py --daten <Kartendaten> --arbeit <Arbeitsordner>
    npm run map

`<Kartendaten>` enthält `ne/ne_10m_roads.geojson` (Natural Earth 1:10m Roads), für die Uferstraßen
`ne/ne_10m_rivers_lake_centerlines.geojson` und `ne/ne_10m_rivers_europe.geojson`, `world-atlas/package/*.json`
(Natural Earth Land und Staaten als TopoJSON) und `terrain/{z}/{x}/{y}.png` (Zwischenspeicher der Höhenkacheln;
fehlende Kacheln lädt `hoehen.py` höflich nach: höchstens 2000 Kacheln im ganzen Speicher, 4 Anfragen je Sekunde;
Zoom 8, in den Alpen Zoom 9). Rohdaten und Kacheln gehören nicht ins Repository. Der Lauf dauert mit geladenen
Kacheln gut zwei Minuten und ist wiederholbar (gleiche Eingaben, byte-gleiches `netz.json`); `verlauf.log` im
Arbeitsordner hält jede Entscheidung fest, `statistik.json` den Abgleich je Land und Straßenart. Der NE-Graph wird
als `ne_graph.pkl` im Arbeitsordner zwischengespeichert, solange Quelle, `ne_graph.py` und die 1°-Zellen um die
Grobverläufe gleich bleiben.

Die Schritte:

1. **Routingfähiger Graph** aus den Natural-Earth-Linien (`ne_graph.py`): Linien an ihren Stützpunkten teilen,
   Punkte näher als 250 m verschmelzen, Kreuzungen einfügen, offene Linienenden bis 2 km an die drei nächsten
   Linien heilen (teuer). Eine Heilung nur an die nächste Linie ließe Lücken: am Kreuz Memmingen endet die A96 in
   Natural Earth knapp neben der A7, die nächste Linie ist aber ein Stück der A96 selbst.
2. **Abgleich** (`abgleich.py`): je Straße ein durchgehender kürzester Weg durch alle ihre Knoten, Kosten = Länge ×
   Straßenartfaktor × Nummernbonus × Korridorfaktor + Abbiegen. Der Korridor um den Handverlauf ist eine harte
   Grenze (max(10 km, 30 % der Etappe), in den lockeren Stufen 2- und 3,5-mal so breit), darin steigen die Kosten
   weich mit dem Abstand (1 + 1,5 × (Abstand / Breite)²); Fangkreise nach Knotenart, E-Nummern werden aus dem
   ersten Durchgang gelernt; ohne Weg am Stück einzeln mit drei immer lockereren Stufen, sonst Ersatzverlauf. Erst
   die Autobahnen, dann die Landstraßen: Linien, die schon eine Autobahn des Netzes tragen, kosten eine Landstraße
   1,6-mal so viel. Fährt eine Landstraßen-Etappe trotzdem zur Hälfte oder mehr auf einer Autobahn (die B9 am Rhein
   auf der A61, weil Natural Earth das Rheintal nicht führt), bekommt sie einen Ersatzverlauf statt eines Verlaufs
   auf der Autobahn.
3. **Talsuche** (`tal.py`): Natural Earth ist generalisiert und liegt im Gebirge bis 4 km neben dem Tal. Lange
   Tunnel (Liste in `hoehen.py`) laufen gerade von Portal zu Portal, wenn die Portallage zum Gelände passt. Bergige
   Stücke werden auf einem 150-m-Raster im Korridor um die Linie neu gelegt (Kosten Länge × (1 + Abstand²) +
   Steigung²): der Weg folgt dem Talboden und quert Kämme im Sattel. Danach werden die Ecken des Polygonzugs zu
   Bögen geglättet (Gauß, über die Enden hinaus punktgespiegelt fortgesetzt).
4. **Knoten** (`knoten.py`): Ortsknoten bleiben, wo der Ort ist: Ziele liegen immer in Orten, und `graph.js` und
   `trip.js` kennen den Ort eines Knotens nur, solange sein Zubringer unter 1,5 km liegt (Hauptort an der
   Ausfahrt, Ortsdurchfahrt am Ende einer Landstraße). Die Straßen führen per Beule (Durchgang) oder
   Anschlussbogen (Ende) in den Ort; eine Autobahn, die in einem Ort endet, bekommt immer den Anschlussbogen statt
   eines Natural-Earth-Wegs über Stadtringe. Anschlussstellen, Kreuze und Durchgangspunkte rücken auf die echte
   Linie (Lotfußpunkt); treffen sich mehrere Straßen, die sich in Wirklichkeit nicht berühren, liegt der Knoten
   dort, wo sie sich am wenigsten verbiegen müssen. Liegt an einem solchen Knoten ein Ort, rückt er höchstens so
   weit, dass dessen Zubringer unter 1,5 km bleibt. Zubringer ändern sich um die Änderung der Luftlinie × 1,2 (in
   beide Richtungen); ein Ort abseits des Knotens bekommt einen kurzen, glaubhaften Weg zwischen Luftlinie und
   Luftlinie × 1,2 + 1 km (das richtet auch Handwerte, die kürzer als die Luftlinie waren), ein Ort am Knoten
   (unter 1,5 km) bleibt es: sein Zubringer endet am Ortsrand, die Ortsdurchfahrt folgt.
   Fährhäfen am Ende ihrer Straßen bleiben an der Küste. Straßenenden werden über das NE-Netz bis zu ihrem Knoten
   verlängert. `tools/shape-test.mjs` prüft beides: Ortsknoten an ihrer Handlage, jeder Ort am Knoten noch da.
   Eine Handlage ist korrigiert: Kreuz Schwerin stand 9 km nördlich der echten Kreuzung auf der A14, und die A24
   fuhr bis Schwerin hinauf und zurück (158 statt 105 km); `grob` hält jetzt die Kreuzung der Linien. Seither prüft
   `shape-test.mjs` jede Autobahn auf Schleifen (12 km Verlauf, die auf weniger als 3 km zurückkehren).
5. **Formen** (`form.py`): Beulen durch versetzte Knoten, Endrampen, Prüfung auf Umweg, Kehre, Zickzack und
   Spitze, glatte Übergänge mit gemeinsamer Richtung an jedem Knoten einer Straße. Zuletzt ein Mindestradius
   (`form.ecken_runden`): ändert sich die Richtung zwischen den Sehnen 0,3 km vor und nach einem Punkt um mehr als
   45° (Autobahn) bzw. 85° (Landstraße), ersetzt ein Hermite-Bogen ein Fenster um die Ecke, bis er die Grenze hält
   (Natural-Earth-Ecken an Kreuzen, Anschlüsse über Stadtstraßen); `shape-test` erlaubt nach der Vereinfachung
   60° bzw. 100°, mit zwei begründeten Ausnahmen (kurze Etappen zwischen zwei Übergängen).
6. **Ersatzverläufe** für Etappen ohne glaubhaften Abgleich: im Bergland ein Geländeweg (`tal.gelaende_weg`)
   von Ort zu Ort durch die Täler, auf einem Raster im Korridor um den Handverlauf, an Land und mit Abstand zu
   den Ersatzwegen anderer Straßen; im flachen Land der geglättete Handverlauf mit deterministischen Mäandern
   (Seed = Kante) von wenigen Prozent der Länge, an Land gehalten.
   **Uferstraßen** (`ufer.py`): Wo Natural Earth eine Straße am Fluss nicht kennt (B9 und B42 im Mittelrheintal,
   B42 im Rheingau, am Hochrhein die Etappe Lörrach–Schaffhausen), läge ihr Ersatzverlauf mal links, mal rechts des
   Flusses, und die Karte zeigte Brücken, die es nicht gibt. Diese Etappen folgen der Flusslinie 0,4 km neben ihr
   auf ihrem Ufer (links und rechts in Fließrichtung, Liste `UFERSTRASSEN`; am Hochrhein nur von Rheinfelden bis
   Waldshut, dann landeinwärts durch den Klettgau). Orte am Ufer (Bad Salzig, St. Goar, Bacharach, St. Goarshausen,
   Rüdesheim, Eltville) rücken mit ihrem Knoten an dieselbe Linie, denn die Karte zeigt die Flusslinie von Natural
   Earth: Bad Salzig lag mit gerundeten Koordinaten im Fluss, Eltville jenseits der Linie, die dort zwischen den
   Inseln verläuft.
   `export.mjs` vereinfacht Uferstraßen fein (80 m statt 1,5 km), sonst schnitte die grobe Linie die
   Flussbögen. Weil der Grobverlauf einer Uferstraße den Korridor ihrer Nachbaretappen mitbestimmt, braucht eine
   Änderung der Liste zwei Läufe, bis `netz.json` wieder byte-gleich bleibt.
7. **Fähren** (`faehren.py`): Natural-Earth-Fährlinien, wo sie passen, sonst ein Weg übers Wasser: A* auf einem
   Wasserraster (1 km, an den Häfen 0,4 km, Zufahrt bis 25 km vom Hafenknoten, damit auch Lübeck an der Trave
   aufs Meer findet), Kosten steigen nahe der Küste; danach gestrafft, ohne Land zu berühren, und die Ecken mit
   Bögen gerundet, die auf dem Wasser bleiben. Autozüge gerade, Luftfracht als Großkreisbogen.
8. **Höhen** (`hoehen.py`): bilinear aus den Höhenkacheln, Spitzen und Wasserflächen entfernt, Täler unter 1 km
   (Autobahn) bzw. 0,6 km (Landstraße) überbrückt, lange Tunnel gerade zwischen ihren Portalen (als Portal gilt der
   tiefste Punkt der Linie bis 3 km um die Lage der Liste), leicht geglättet; ganze Meter. Die Steigungsgrenze der
   Straßenart (ROUTES §3.4: 8 % Autobahn, 12 % Landstraße) steht wie die Alpenbox einmal in `quelle/regeln.json`
   (die Pipeline, `export.mjs` und `shape-test.mjs` lesen sie); gesäubert wird auf einen halben Prozentpunkt
   darunter (7,5 / 11,5 %), nach allen Rampen klemmt `verlauf.py` auf einen ganzen Punkt darunter (7 / 11 %) und
   bricht ab, wenn das nicht gelingt. Die Luft fangen die kürzeren Sehnen der Vereinfachung und das Runden auf;
   `export.mjs` hält 8 / 12 % auf jedem Abschnitt, `shape-test.mjs` prüft das.

Land und Wasser kommen aus den Natural-Earth-Landflächen. Ringe, die die Datumsgrenze kreuzen (Eurasien an der
Beringstraße), laufen über ±180° hinaus stetig weiter (`geo.ueber_datumsgrenze`); eben gezeichnet kippte sonst die
Füllung, und ganz Lappland galt als Wasser.

### Die kompakten Verläufe (`shapes.js`)

`export.mjs` vereinfacht jeden Verlauf gierig (vom letzten behaltenen Punkt so weit wie möglich, mit ein paar
Punkten Vorausschau; gut 15 % weniger Punkte als Douglas-Peucker bei gleicher Genauigkeit): jeder Punkt aus
`netz.json` liegt höchstens 50 m neben dem vereinfachten Verlauf und 10 m über oder unter ihm. Je Knoten bleibt ein
Richtungspunkt am Ende des geraden Stücks (höchstens 0,3 km), so stimmen die Richtungen an den Knoten einer Straße
überein. Kodiert wird jeder Zwischenpunkt als Schritt im mitgedrehten Rahmen: Vielfache von 10 m längs der Richtung
des letzten Abschnitts und quer dazu. Straßen laufen meist fast geradeaus weiter, das spart gut 3 Bit je Punkt
gegenüber Differenzen von Breite und Länge; der Kodierer rechnet jeden Schritt wie der Dekodierer, Rasterfehler
laufen nicht auf (höchstens 7 m). Die Zahlen werden wie Exp-Golomb zu einem Zeichen für Oktave und zwei Bits, die
übrigen Bits stehen in einer eigenen Zeichenkette; längs, quer, Höhen und Zusatzbits stehen je in einer
Zeichenkette für alle Kanten, damit gzip für jede die passende Häufigkeitstabelle findet. Der Dekodierer steht
genau einmal in `export.mjs` und wird wörtlich nach `shapes.js` geschrieben; der Export dekodiert jede Kante zur
Probe. Wo das Raster die Steigungsgrenze um Bruchteile verschärfen würde, rücken Höhen um höchstens 3 m.

Größe (Budget 300 kB roh, 120 kB gzip): 162 kB roh, 109 kB mit `gzip -9` (106 kB mit zlib, Stufe 6 und 9), rund
34.200 Punkte; alle Verläufe dekodieren in gut 20 ms Rechenzeit (node; die Wanduhr hängt von der Last ab).
`tools/shape-test.mjs` prüft das Budget und eine Prozess-CPU-Zeit unter 60 ms. Ab 60 ms misst der Prüfstand
den ersten Abruf zweimal in jeweils einem neuen Node-Prozess nach. Er zeigt alle Zeiten an und wertet den Median aus.

`qa_bilder.py` zeichnet die Prüfbilder (Regionen, berühmte Strecken mit Schummerung, Höhenprofile):

    python3 -I tools/map/quelle/qa_bilder.py --daten <Kartendaten> --arbeit <Arbeitsordner> --ziel <Bildordner>

### Abgleich (Stand der letzten Erzeugung)

`matched` je Etappe: **2** (abgeglichen) – mindestens 85 % des fertigen Verlaufs liegen höchstens 0,75 km neben dem
abgeglichenen Natural-Earth-Weg; **1** (teilweise) – mindestens 35 %; **0** (Ersatz) – weniger, oder die Etappe hat
einen Ersatzverlauf. `matched` sagt nichts über die Höhen: die kommen bei jedem Status aus dem Gelände, auch die
Ersatzverläufe im Bergland folgen den Tälern (Berninapass bis 2.240 m, Flüela, SS51, E39 an den Fjorden). Wer die
Höhen nur bei `matched` ≥ 1 nutzt (der Kurs aus Paket K2 tut das bisher), ersetzt dort echtes Relief durch
entworfene Hügel; die Höhen sind gültig, sobald `elev` nicht überall 0 ist. Bei Fähren heißt 2
Natural-Earth-Fährlinie, 0 Weg übers Wasser; Autozüge und Luftfracht fehlen
in der Tabelle. Etappen je Land der Straße, km des fertigen Verlaufs:

| Land | Art | abgeglichen | teilweise | Ersatz |
|---|---|---:|---:|---:|
| AT | Autobahn | 12 / 1.548 km | 6 / 238 km | – |
| BE | Autobahn | 4 / 503 km | 3 / 143 km | – |
| CH | Autobahn | 14 / 961 km | 5 / 172 km | – |
| CH | Landstraße | 1 / 39 km | 1 / 19 km | 4 / 204 km |
| CZ | Autobahn | 1 / 68 km | 1 / 62 km | – |
| DE | Autobahn | 168 / 6.909 km | 220 / 6.153 km | 41 / 604 km |
| DE | Landstraße | 25 / 850 km | 14 / 318 km | 56 / 1.121 km |
| DE | Fähre | 3 / 607 km | – | 5 / 1.910 km |
| DK | Autobahn | 5 / 637 km | 1 / 86 km | 1 / 30 km |
| DK | Fähre | 1 / 141 km | – | – |
| ES | Autobahn | 11 / 2.803 km | 2 / 72 km | 1 / 6 km |
| ES | Fähre | 1 / 299 km | – | – |
| FI | Autobahn | 7 / 1.049 km | 1 / 33 km | – |
| FI | Landstraße | 6 / 884 km | – | – |
| FR | Autobahn | 25 / 3.845 km | 10 / 333 km | 2 / 26 km |
| GB | Autobahn | 3 / 707 km | 2 / 129 km | – |
| GB | Fähre | – | – | 1 / 219 km |
| HR | Autobahn | 1 / 274 km | – | – |
| IT | Autobahn | 20 / 3.088 km | 4 / 352 km | – |
| IT | Landstraße | 2 / 152 km | 1 / 125 km | 1 / 77 km |
| IT | Fähre | 1 / 11 km | – | 1 / 97 km |
| JO | Landstraße | 1 / 216 km | – | – |
| JP | Autobahn | 1 / 520 km | – | – |
| MT | Landstraße | – | – | 2 / 21 km |
| MX | Landstraße | 1 / 233 km | – | – |
| NL | Autobahn | 12 / 826 km | 1 / 8 km | – |
| NO | Autobahn | 1 / 303 km | – | – |
| NO | Landstraße | 9 / 1.653 km | – | 6 / 772 km |
| PL | Autobahn | 7 / 1.620 km | – | – |
| PL | Landstraße | 1 / 440 km | – | – |
| SE | Autobahn | 7 / 2.179 km | 2 / 85 km | – |
| SE | Fähre | – | – | 2 / 703 km |
| SI | Autobahn | 1 / 223 km | – | – |
| US | Autobahn | 32 / 21.400 km | 2 / 108 km | – |
| US | Landstraße | 5 / 636 km | – | – |
| **alle** | **Autobahn** | **332 / 49.461 km (85 %)** | **260 / 7.974 km (14 %)** | **45 / 667 km (1 %)** |
| **alle** | **Landstraße** | **51 / 5.103 km (66 %)** | **16 / 462 km (6 %)** | **69 / 2.196 km (28 %)** |
| **alle** | **Fähre** | **6 / 1.058 km (27 %)** | **0 / 0 km (0 %)** | **9 / 2.930 km (73 %)** |

Einen Ersatzverlauf bekommen nur 4 Autobahn-Etappen (71 km): Umwege, die Natural Earth nicht anders hergibt (A1
Wuppertal → Solingen 1,95, A46 Düsseldorf → Kreuz Hilden 2,60, A60 Rüsselsheimer Dreieck → Mainz 1,66), und die
A49 Borken → Alsfeld (Natural Earth führt den Lückenschluss nicht). Die übrigen 41 Autobahn-Etappen mit Status 0
und viele mit Status 1 folgen Natural Earth, enden aber in einem Ortsknoten: der liegt am Ort (ROUTES §3.2), und
der Anschlussbogen von der Autobahn in den Ort zählt nicht als abgeglichen (A5 Bad Homburg → Frankfurt, A7
Norderstedt → Hamburg, A115 Berlin → Potsdam, A1 Hagen → Wuppertal). Bei den
Landstraßen fehlen in Natural Earth vor allem Mittelgebirgs- und Talstraßen: B1, B4 und B242 im Harz, B9/B42 am
Rhein und B53 an der Mosel (dort führt Natural Earth nur die A61, A48 und A1 auf den Höhen), B27, B254 und B279
um Fulda und in der Rhön (nur die A7), B83 an der Weser, B310 im Allgäu, die Fjordstrecken der E39, Flüelapass
und Unterengadin (A28CH), der Berninapass und die SS51 durch die Dolomiten. Bei den Fähren führt Natural Earth die
Linien ab Kiel nach Oslo, ab Lübeck, Stockholm und Liverpool und nach Helgoland, Föhr und Malta nicht; sie fahren
einen Weg übers Wasser. Jede Entscheidung mit Grund steht in `verlauf.log`.

### Bekannte Grenzen

- Natural Earth ist auf etwa 1 km generalisiert. Liegt eine Linie neben der echten Trasse, stimmt auch das Profil
  nicht: der Meishin (Straße `TOMEI`) läuft zwischen Sekigahara und Yōkaichi 3–7 km östlich der echten Trasse durch
  die Ausläufer des Suzuka-Gebirges (Profil bis 454 m statt gut 100 bis 200 m am Rand der Ebene); die A8 quert den
  Irschenberg knapp 2 km nördlich des Orts und damit tiefer als in Wirklichkeit (Scheitel 660 m).
- Die Portallagen der Tunnelliste in `hoehen.py` sind ungenau; viele liegen am Hang (`verlauf.log`: „Portallage der
  Liste passt nicht zum Gelände“). Dann bleibt die Linie, und für die Höhen zählt der tiefste Punkt der Linie nahe
  dem Portal. Grob falsch ist dadurch die E16 zwischen Lærdal und Voss: Natural Earth zieht den Lærdalstunnel als
  Gerade bis Flåm und die Straße danach als Gerade über die Berge südlich der Nærøydalen, und die Talsuche legt sie
  auf die Hochfläche (Profil bis 1.220 m; die echte Straße liegt dort in Tunneln, am Fjord und im Tal unter
  400 m). Der Tauerntunnel ist ein 15 km langes gerades Stück von 1.085 auf 1.217 m (echt 6,4 km mit steilen
  Rampen davor). Am Bosrucktunnel lagen beide Portale der Liste rund 7 km zu weit im Südosten, und die A9 stieg auf
  1.109 m; seit der Korrektur fährt sie von Portal zu Portal (673 → 650 m). Dabei ist eine Stelle sichtbar
  geworden, die die falsche Lage verdeckt hatte: bei Selzthal läuft die Linie 0,7 km östlich der Talenge über eine
  Schulter (Profil bis 822 m statt um 650–700 m).
- Abhilfe: genaue Portallagen samt fehlender Tunnel (Flenja-, Stalheimtunnel), Tunnelstrecken auch ohne passende
  Portale von der Talsuche ausnehmen, in den Fjorden Kacheln mit Zoom 10. `shape-test.mjs` prüft den höchsten Punkt
  der A9 am Bosruck (höchstens 850 m) und der A2 am Gotthard (höchstens 1.200 m).
- Führt das Netz eine Autobahn durch einen Ortsknoten, beult sie mehrere Kilometer in den Ort aus und biegt dort
  zurück (A5 in Frankfurt und Heidelberg): der Knoten bleibt am Ort (ROUTES §3.2), die Ecken halten den
  Mindestradius. Solche Etappen zählen oft nur als teilweise abgeglichen.

### Rasthöfe und Ladeparks (Reicht der Akku überall?)

Ladeparks stehen an den Ausfahrten der Autobahnen, alle 40 bis 70 km je Autobahn (`src/map/parks.js`), dazu hat jeder
Ort seine Ladesäule. Das allein ließ Lücken: Im Ausland liegen die Knoten oft 100 bis 400 km auseinander (Spanien,
Skandinavien, Polen, die USA), Landstraßen hatten gar keine Parks, und in Städteknäueln wie dem Rhein-Main-Gebiet
wechselt die Route die Autobahn, bevor deren nächster Park kommt. `src/map/ladenetz.js` rechnet für jede Stelle des
Netzes, wie viel Akku es zwischen zwei Ladeplätzen, die OMI kennt, mindestens braucht (vorher bis über 200 %, jetzt
höchstens 86 %; `tools/laden-test.mjs` hält es unter 90 %). Zwei Werkzeuge schließen die Lücken:

1. `rasthoefe.mjs` teilt lange Etappen an Rasthöfen (Knoten der Art `rast`, mit Ladepark; an der Landstraße liegt er
   gleich an der Straße). Der Teilungspunkt liegt auf einem geraden, trockenen Stück des Verlaufs, fern von anderen
   Knoten; benannt wird er nach einem Ort in der Nähe aus dem Ortsverzeichnis `cities500` von GeoNames (als Datei
   übergeben, gehört nicht ins Repository). Gestauchte Etappen behalten ihre Spiellänge (`spielKm`), so ändert sich
   die Fahrzeit nicht. Mit `--luecken` teilt er zusätzlich die Etappen, auf denen das Ladenetz noch zu viel verlangt.
2. `ladeparks.mjs` setzt Parks an weitere Ausfahrten, wo das Netz sonst zu viel verlangt (`"ladeparks"` in
   `netz.json`, in `data.js` als `LADEPARKS`).

Der ganze Lauf (wiederholbar, ausgehend vom Netz ohne Rasthöfe):

    node tools/map/rasthoefe.mjs <cities500.json>
    npm run map
    node tools/map/ladeparks.mjs
    npm run map
    node tools/map/rasthoefe.mjs <cities500.json> --luecken
    npm run map
    node tools/map/ladeparks.mjs
    npm run map

### Übergänge (`uebergaenge.py`)

Zwei Straßen, die sich in `netz.json` nur kreuzen, haben keinen gemeinsamen Knoten: Dort kann niemand abbiegen, und das
Navi fährt außen herum. `uebergaenge.py` setzt an den echten Kreuzen und Ausfahrten einen Knoten auf beide Linien (Freyming,
Werl, Schweich, Hamburg-Heimfeld, Rijkevoort, Køge, Tortona, Toledo in Ohio), lässt Straßen enden, wo sie in Wirklichkeit
enden, und baut vier kurze Straßen, die bisher fehlten (B10 in Ulm, B10 in Karlsruhe, A391 durch Braunschweig, B4 durch
Hamburg; ihr Weg nach OpenStreetMap). Gefunden sind sie mit dem Vergleich aller Wege zwischen 324 Orten gegen das Straßennetz
aus OpenStreetMap: Von 82.548 Wegen waren 1.662 über anderthalbmal so lang wie in Wirklichkeit und mehr als 40 km länger,
jetzt sind es 1.013. Bei den übrigen fehlt der Karte meist eine Bundesstraße.

Der Lauf (einmalig; was schon geteilt ist, bleibt), danach stimmen Ladeparks und Wasser nicht mehr und werden nachgezogen:

    python3 tools/map/quelle/uebergaenge.py tools/map/netz.json <Arbeitsordner>
    npm run map
    node tools/map/ladeparks.mjs
    npm run map
    node tools/map/wasser-nachziehen.mjs

Läuft eine Linie vor dem Knoten auf der anderen, schwenkt sie auf einen eigenen Kurs, und `"fein"` in `netz.json` hält diesen
Bogen auch in der groben Linie des Navis. `tools/uebergang-test.mjs` prüft jede Kreuzung der Karte und führt die Ausnahmen
mit ihrem Grund.

### Straßennummern (`nummern.mjs`)

Eine Straße in `netz.json` ist ein durchgehender Linienzug mit einem Namen (`roadLabel` in `export.mjs`). In
Wirklichkeit wechselt ihre Nummer an der Grenze (A6 → D5) oder wo sie ein Stück auf einer anderen läuft (A30 → A1).
`nummern.mjs` nennt die Etappen, auf denen sie anders heißt als der Linienzug; `export.mjs` löst die Namen auf
(`NUMMERN` in `data.js`) und bricht bei unbekannten oder doppelten Etappen ab. Schilder, Navi, OMI und Karte fragen
nur `deLabel` (`graph.js`) und `roadAt` (`trip.js`): Auf einer Etappe über die Grenze wechselt die Nummer in der Mitte,
wo das Spiel auch das Land wechselt. Die Nummern der Ausfahrten zählen weiter je Linienzug (`exitNumber`).

Die Unterlage liest dieses Skript aus OpenStreetMap (über Overture Maps, rund sechs Minuten):

    python3 -I tools/map/quelle/strassennummern.py --arbeit <Arbeitsordner>

Es sucht zu zehn Punkten jeder Etappe die nächsten Straßen mit Nummer und nennt jede, an der das Spiel etwas anderes
zeigt. Im Lauf vom 01.01.2027 stimmt die Nummer auf 659 der 1.061 Etappen an mindestens neun von zehn Punkten; die
übrigen sind von Hand entschieden. Bei den meisten führt Overture keine Nummer (123 deutsche Autobahnetappen, ganz
Norwegen und Jordanien), bei anderen läuft der Linienzug neben der Straße. Nicht aus OpenStreetMap stammen:

- die B34 zwischen Lörrach und Schaffhausen: Regierungspräsidium Freiburg
  ([Wyhlen](https://rp.baden-wuerttemberg.de/rpf/abt2/ref24/planfeststellung/b34-neubau-ortsumfahrung-grenzach-wyhlen/api/pdf),
  [Oberlauchringen](https://rp.baden-wuerttemberg.de/rpf/service/presse/pressemitteilungen/artikel/lueckenschluss-des-radwegs-in-der-ortsdurchfahrt-oberlauchringen-b-34-kreis-waldshut/api/pdf))
- die Route 35 in Jordanien, der King's Highway: [Highway 35](https://www.wikiwand.com/en/articles/Highway_35_(Jordan))

Wo in Wirklichkeit nur eine Landesstraße fährt, die auf deutschen Schildern keine Nummer trägt (Niebüll – Dagebüll,
Binz – Prora, Haunetal – Bad Hersfeld), bleibt die Bundesstraße, von der sie abgeht. `tools/nummern-test.mjs` prüft, dass
an jedem Knoten eine Nummer steht, die es in seinem Land gibt, und dass jede neue Etappe über eine Grenze entschieden ist.

### Fernziele (`fernziele.mjs`)

Auf jedem blauen Schild und im Navi steht hinter der Nummer das Fernziel in Fahrtrichtung („A2 Hannover“). `export.mjs`
nimmt den nächsten Ort ab 100.000 Einwohnern an dieser Straße (`towards`). Seit die Autobahnen im Ring um die Großstädte
laufen (`ringe.py`), heißt an 22 davon kein Knoten mehr wie die Stadt, und viele Autobahnen enden an einem Kreuz. Für 78
Straßen nennt deshalb `fernziele.mjs` die Ziele in Fahrtrichtung und den Knoten, bis zu dem jedes gilt; `export.mjs`
bricht ab, wenn es einen davon nicht mehr gibt. In `EDGES` steht das Ziel als Knoten oder, wenn an dieser Straße keiner
so heißt, als Ort (-1 - Platz in `PLACES`). Schilder, Navi, OMI und Entfernungstafeln fragen nur `deTowards`
(`graph.js`).

Die Unterlage liest dieses Skript aus OpenStreetMap (über Overture Maps, gut eine Minute):

    python3 -I tools/map/quelle/fernziele.py --arbeit <Arbeitsordner>

Es zählt, welche Stadt des Spiels wie oft auf den Wegweisern längs jeder deutschen Autobahnetappe steht. Im Lauf vom
01.01.2027 (90.416 Angaben) steht das Fernziel des Spiels auf 909 der 946 Etappen und Richtungen mit Schildern; die
übrigen 37 liegen meist unmittelbar vor der Stadt, wo die echten Schilder schon die nächste nennen. Die Grenzübergänge
D8, E40 und AP-7 und die Bundesstraßen sind von Hand ergänzt: Sie enden an einem Kreuz oder an der Anschlussstelle einer
Großstadt, dort gilt die Stadt dahinter. `tools/wegweiser-test.mjs` prüft, dass nirgends ein Kreuz als Ziel steht, dass
man jedem Ziel näher kommt und dass jede Großstadt am Ring vorkommt.

### Quellen und Lizenzen

- Straßenverläufe: Natural Earth (gemeinfrei)
- Höhendaten: Terrain Tiles (Mapzen/AWS Open Data); Quellen u. a. SRTM, GMTED2010 und ETOPO1 (gemeinfrei) sowie
  EU-DEM: Produced using Copernicus data and information funded by the European Union – EU-DEM layers
- Küsten und Grenzen der Prüfbilder: Natural Earth (gemeinfrei), als TopoJSON aus dem Paket world-atlas
- Orte und Namen der Rasthöfe: GeoNames (CC BY 4.0)
- Wald, Siedlungen, Äcker, Fels und Eis: ESA WorldCover 2021 v200 (CC BY 4.0): © ESA WorldCover project 2021 /
  Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium
- Flüsse in Europa: OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL), über Overture Maps; `src/map/water-data.js`
  ist eine daraus abgeleitete Datenbank und steht damit unter der Open Database License
  (https://opendatacommons.org/licenses/odbl/). Seen und die Flüsse außerhalb Europas: Natural Earth (gemeinfrei)
- Straßennummern je Etappe (`nummern.mjs`, `NUMMERN` in `src/map/data.js`) und Fernziele der deutschen Autobahnen
  (`fernziele.mjs`): ebenfalls OpenStreetMap über Overture Maps (© OpenStreetMap-Mitwirkende, ODbL)
- Farbe des Bodens: Sentinel-2 L2A (Copernicus, als Cloud-Optimized GeoTIFF von Element 84 auf AWS Open Data):
  Contains modified Copernicus Sentinel data 2019–2021, Copernicus Sentinel data licence
  (https://ads.atmosphere.copernicus.eu/licences/ec-sentinel); ausgewählt mit ESA WorldCover 2021
- Sterne am Nachthimmel: d3-celestial (Copyright (c) 2015, Olaf Frohn, BSD-3-Clause), der Wortlaut der Lizenz steht in
  `src/map/credits.js` und im Spiel unter „Über das Spiel“

## Flüsse und Seen (`wasser.mjs` → `src/map/water-data.js`)

Das Wasser der großen Karte, des Navis und der Welt (Brücken, Flussbänder neben der Straße) ist eine Wahrheit:
Was die Karte als Flussquerung zeigt, ist in der Welt eine Brücke, und umgekehrt (`src/map/crossings.js`,
`riverside.js`).

    python3 -I tools/map/quelle/osm-fluesse.py --arbeit <Arbeitsordner>     # → <Arbeitsordner>/osm-fluesse.geojson
    node tools/map/wasser.mjs <Natural-Earth-Ordner> <Arbeitsordner>/osm-fluesse.geojson [--stats]

- **Flüsse in Europa** aus OpenStreetMap, gelesen aus Overture Maps (Thema base/water, GeoParquet auf S3, öffentlich;
  `pyarrow` und `numpy`, `Pillow` für den Weg durch Seen). `osm-fluesse.py` liest waterway=river (und Kanäle als
  Verbinder) aus ganz Europa (rund 7 GB, gut 5 Minuten, zwischengespeichert in `osm-wege.pkl`), dazu die benannten
  waterway=stream (noch einmal so viel, `osm-baeche.pkl`: der Rhin, die Baunach, die Wern sind in OSM ganz oder zum
  Teil Bäche), setzt die Wege jedes Flusses über Namen und gemeinsame Enden zusammen, schließt Lücken (über andere
  Flusswege und Kanäle, höchstens 1 km auf einem Fluss anderen Namens; durch Wasserflächen wie die Havelseen, kurze
  gerade), nimmt den Hauptlauf und lässt Altarme weg. Deutsche Namen, wo OpenStreetMap name:de führt; Kyrillisch und
  Griechisch in Umschrift. Ein ganzer Lauf dauert gut 40 Minuten; `--weiter` rechnet ab den gespeicherten Läufen
  (`osm-laeufe.pkl`) nur den letzten Schritt neu. Die Natural-Earth-Ergänzung, die vorher die kleineren Flüsse lieferte, kannte nur
  Stücke (Nahe 31 statt 125 km, Aller 105 statt 260 km, Havel, Lech, Altmühl gar nicht).
- **Auswahl** (`wasser.mjs`): in Europa jeder Fluss ab 150 km Länge, ab 45 km, wenn er dem Straßennetz näher als
  60 km kommt; kleine Flüsse nur bis 100 km ums Netz. Klasse (Strom, Fluss, kleiner Fluss: Breite unter den Brücken
  und ganz nah auf der Karte) wie bisher nach dem Rang der Natural-Earth-Linie, an der der Fluss zur Hälfte liegt.
  Rang auf der Karte (wann und wie kräftig er erscheint, `water.js` WATER_RANK) wie in einem Straßenatlas nach Klasse
  und Länge: Ströme immer, Flüsse und alle ab 200 km (Neckar, Saale, Havel, Isar) schon in der Übersicht, ab 100 km
  näher, die übrigen erst nah. Flüsse enden am Ufer der Seen der Karte. Vereinfacht auf 0,12 km bis 3 km ums Netz
  (dort sitzen Brücken und Uferbänder), 0,5 km bis 25 km, sonst 1,2 km: `water-data.js` 423 kB (gzip 291 kB).
- **Uferstraßen** (`ufer.py`, netz.json "ufer"): B9, B42 und die Etappe am Hochrhein laufen 0,4 km neben der
  Rheinlinie von Natural Earth, und die liegt im Rheingau bis 1,5 km nördlich des echten Stroms. Wie im Abgleich
  rückt das Wasser, nie die Straße: wo der Rhein neben einer Uferstraße läuft (bis 2,5 km weit, höchstens 30° schräg),
  kommt er 0,4 km neben sie auf ihr Ufer, an den Grenzen sanft auslaufend; zwischen B9 und B42 im Mittelrheintal
  bleibt er, wo er ist. Zuflüsse, die am alten Lauf enden, reichen bis zum neuen. Ein neuer Lauf von `verlauf.py` mit
  dem Rhein aus OpenStreetMap in `ufer.py` machte das überflüssig.
- **Seen** und die Flüsse in den USA und Japan aus Natural Earth (`ne_10m_lakes`, `ne_10m_lakes_europe`,
  `ne_10m_rivers_lake_centerlines`, `ne_10m_rivers_europe` für deutsche Namen; GeoJSON aus
  github.com/nvkelso/natural-earth-vector).
- Danach der Abgleich mit dem Straßennetz (`wasser-netz.mjs`: Wasser, das nur über vereinfachte Straßen pendelt,
  rückt beiseite; Knoten bleiben 1,1 km, Orte 0,4 km weit trocken) und das Packen.
- Ändert sich später nur das Netz, genügt `node tools/map/wasser-nachziehen.mjs`: derselbe Abgleich auf dem fertigen Wasser,
  ohne die Quelldaten. Er schreibt nur die Stücke neu, die zur Seite rücken.

## Landschaft (`landschaft.mjs` → `src/map/landscape-data.js`)

Relief, Wald, Siedlungsflächen, Äcker sowie Fels und Eis der großen Karte und des Navis, und dieselben Daten für die
Welt: Wald, Dörfer, Wiesen und Felder neben der Straße (`src/world/xxl/landcover.js`, `fieldplan.js`), der Horizont
mit den Bergen der Gegend (`src/map/skyline.js`). COMMON.md §9: das Navi zeigt nur, was die Welt hat.

    node tools/map/landschaft.mjs --arbeit <Zwischenspeicher>

- **Bedeckung**: ESA WorldCover 2021 v200 (10 m, Cloud Optimized GeoTIFF auf AWS Open Data), gelesen über HTTP-Range
  aus den Übersichtsstufen der 3°-Kacheln (`geotiff`, nur Entwicklungsabhängigkeit). Je Zelle des Rasters die Anteile
  Wald (Klasse 10), Siedlung (50), Acker (40) und Fels/Eis (60, 70), in einem Byte: Bits 0–1 Wald 0..3, 2–3 Siedlung
  0..3, 4 überwiegend Acker, 5 Fels/Eis.
- **Höhen**: Terrain Tiles (Terrarium, z5 bis z7, `pngjs`), gespeichert als √(h/4800)·255, zeilenweise als Differenzen.
- Zehn Raster in Kartenkoordinaten, das feinste gilt: fein über Mitteleuropa (Länge 2–20°, Breite 44,5–56°; Bedeckung 1/40,
  Höhe 1/24 Einheit), grob über Europa (Länge −11–31°, Breite 35–70°; 1/12 und 1/8 Einheit) und seit dem 24.12.2026 auch
  Übersee: Nordamerika so grob wie Europa, dazu kleine Kästen um Japan, Jordanien, die Kanaren und Madeira, das Kap der
  Guten Hoffnung, Armenien, Hispaniola und São Vicente (1/24 und 1/16 oder 1/24 Einheit). Vorher lag dort überall flache Wiese.
  Alles gepackt (deflate-raw, base64, rund 665 KB), im Spiel einmal beim Start ausgepackt (`src/map/landscape.js`).
- Die Schwellen der Karte (`src/map/landpaint.js` FOREST_T, URBAN_T) sind so gewählt, dass die gemalte Waldfläche
  dem Waldanteil von WorldCover entspricht; `tools/landschaft-test.mjs` prüft das.

## Farbe des Bodens (`bodenfarbe.mjs` → `src/world/xxl/bodenfarbe-daten.js`)

Welche Farbe Weide, Brache, Busch und kahle Erde im Lauf des Jahres haben, je Gegend des Spiels (`src/world/xxl/gegend.js`):

    node tools/map/bodenfarbe.mjs --arbeit <Zwischenspeicher>

- **Bilder**: Sentinel-2 L2A, Rückstrahlung am Boden, als Cloud-Optimized GeoTIFF auf AWS Open Data (Element 84), gelesen
  über HTTP-Range aus den groben Übersichtsstufen (rund 160 m je Bildpunkt). Je Stelle nimmt das Werkzeug für den Sommer die
  Szene mit den wenigsten Wolken aus Juli und August 2021, am Kap aus Januar und Februar. Zu den sechs übrigen Zeiten
  (`ZEITEN`) nimmt es die mit den wenigsten Wolken und dem wenigsten Schnee, und wenn 2021 keine klar war, auch aus 2020 und
  2019. Im Frühling liegen die Zeiten dichter, denn dann wird eine Wiese in ein paar Wochen grün.
- **Auswahl**: nur Bildpunkte, die nach ESA WorldCover 2021 Busch, Gras, kahle Erde oder Moos sind und in denen die Szene
  selbst Pflanzen oder Erde sieht, keine Wolken und keinen Schatten. Außerhalb des Sommers fällt auch weg, was fast so blau
  wie grün ist: Dunst oder ein Hauch Schnee.
- **Winter unter Schnee**: Wo es dann keine freie Stelle gibt (vor allem im Norden Skandinaviens), gilt der Boden aus der Zeit
  gleich nach der Schmelze.
- **Ausgabe**: je Gegend und Zeit der mittlere Tag der Szenen und das Mittel für Rot, Grün, Blau und nahes Infrarot. Was das Spiel daraus macht, steht in
  `src/world/xxl/bodenfarbe.js`, die Listen und Quellen in `plan/GEGENDEN.md` („Die Farbe des Bodens“).
- Ein Lauf dauert rund eine halbe Stunde, mit gefülltem Zwischenspeicher Sekunden, und schreibt immer dieselben Zahlen. Kommt eine
  Gegend dazu, braucht sie Stellen in `STELLEN`; `tools/bodenfarbe-test.mjs` meldet sich, wenn ihre Messung fehlt.

## Nachthimmel (`sterne.mjs` → `src/world/sterne-daten.js`)

Die Sterne und der Mond über Erlensee an Heiligabend 2026 um 18:30 Uhr (17:30 UTC), fest für jede Nacht und jeden Ort des
Spiels:

    node tools/map/sterne.mjs <stars.6.json>

- **Sterne**: `data/stars.6.json` aus dem npm-Paket [d3-celestial](https://github.com/ofrohn/d3-celestial) 0.7.35 (BSD),
  zusammengestellt aus dem Katalog XHIP (Anderson und Francis 2012, VizieR V/137D). Das Paket wird nur als Daten gelesen
  und steht nicht in `package.json`. Rund 2.400 Sterne bis Größe 6 stehen gerade über dem Horizont, jeder braucht sechs
  Zeichen: Ort in der Himmelskarte, Helligkeit, Farbe. Den Yale Bright Star Catalogue haben wir verworfen: Er liegt zwar
  überall frei herum, seine Autoren erlauben aber keine veränderten Kopien.
- **Mond**: sein Ort am Himmel aus PyEphem 4.2.1, seine Drehung nach den Formeln der IAU (Archinal u. a. 2011), Lage und
  Größe der Meere nach der [Liste des USGS](https://www.fourmilab.ch/earthview/lunarform/maria.html).
- `tools/sternhimmel-test.mjs` vergleicht 21 bekannte Sterne und den Mond mit einer zweiten Rechnung (PyEphem).

## Küsten, Grenzen und Länder (`land.mjs` → `src/map/land.js`)

Die Umrisse der großen Karte und des Navis stammen aus [Natural Earth](https://www.naturalearthdata.com/)
(gemeinfrei), gelesen aus dem npm-Paket `world-atlas` 2.0.2 (TopoJSON, `countries-10m.json`). Das Paket wird nur
als Daten gelesen – ein eigener kleiner TopoJSON-Decoder in `land.mjs`, kein Code aus dem Paket, nichts wird nach
`node_modules` kopiert. Den Ordner mit `countries-10m.json` gibt man als Argument an:

    node tools/map/land.mjs <Ordner mit countries-10m.json> [--stats]

Das Ergebnis ist deterministisch (gleiche Eingabe → bitgleiche Datei) und bleibt unter 70 kB:

- zwei Detailstufen in einem Bitstrom: grob für die Weltansicht, fein (≈ 1 km) nahe am Straßennetz;
- Landesgrenzen nur dort, wo die Karte spielt; strittige Grenzlinien (Krim, Kosovo, Westsahara, Zypern …) werden
  nicht gezeichnet, damit die Karte neutral bleibt;
- die 33 Länder mit Orten des Spiels als eigene Ringe (Pastellfarbe, Nachbarn verschieden) mit Namenspunkt
  (Kürzel, deutscher Name, Punkt, Abstand zum Rand), dazu Meeresnamen für die große Karte;
- `REGIONS`: Gebiete mit feinen Küsten (jeder Ort liegt in einem, `npm test` prüft das).

Nachweis im Spiel („Über das Spiel“, Block „Kartendaten“; die Texte stehen in `src/map/credits.js`): Straßenverläufe,
Küsten und Grenzen von Natural Earth (gemeinfrei, mit Link); Orte (Lage und Einwohnerzahlen) von GeoNames mit Link,
Lizenz CC BY 4.0 mit Link und dem Zusatz „Auswahl und Namen fürs Spiel angepasst“; Höhen aus den Terrain Tiles
(Mapzen, AWS Open Data), dahinter aufklappbar die Hinweise der Höhenquellen im englischen Wortlaut – für jede Quelle,
deren Gebiet die Karte berührt (Österreich, Europa, ETOPO1, Norwegen, Vereinigtes Königreich, USGS und ArcticDEM für
die Straßen nördlich von 60°). `tools/save-test.mjs` prüft diese Liste gegen die Länder der Karte.

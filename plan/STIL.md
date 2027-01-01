# STIL: der Look „Stylized 3D“ und wie er gehalten wird

Styleguide der Miniaturwelt, wie er am 13.12.2026 gebaut ist (Abnahme P10). Er entstand in zwei Stufen: dem Umbau zu
„Stylized 3D“ (Phase 1 vom 09.12.2026, Pakete P0 bis P6, P9) und der Ausbaustufe „Formensprache, Stylized Assets &
Shading“ (Phase A vom 10.12.2026, Pakete B1 bis B11 mit B9b). Vorbild war der Stil von *Leaf it Alone*, nur als
Richtung; kein Asset wurde übernommen. Wer an Farben, Licht, Materialien oder Formen der Welt dreht, hält sich an das
Folgende. Ändert der Besitzer eine Regel, steht die neue hier mit Datum.

Grundsatz: **ruhig, nicht verwaschen.** Flächen tragen Ruhe, Details kommen aus Form, Verlauf und Farbe, nicht aus
Rauschen und nicht aus mehr Dreiecken. Lesbarkeit beim Fahren geht vor. Kein zusätzlicher Bilddurchgang, keine
Nachbearbeitung, keine zusätzlichen Lichter.

## Diorama

- Die acht Blattbüschel der Laubbäume bestehen aus gestaffelten Ringen mit geteilten Ecken. Pro Baum
  sind es 408, 136 und 70 Dreiecke für die drei Entfernungsstufen. Den Abgleich der Flächen und
  Helligkeiten prüft `formen-test` mit denselben Toleranzen wie zuvor. Der Straßenbaum bekommt einen
  Kranz aus fünf unteren und zwei oberen Büscheln.
- Pflanzen und matte Ortsflächen bekommen einen zusätzlichen gefilterten Texturzugriff pro Bildpunkt.
  Die 512 × 512 große Wolkenkarte enthält im roten Kanal die bisherigen Schatten, im grünen
  eine feinere Oberflächenstruktur und seit dem 23.12.2026 im blauen Blätter und im Alphakanal
  Zweige mit Nadeln (`src/world/oberflaeche.js`). Einschließlich Mip-Stufen belegt sie als RGBA8
  rund 1,4 MiB. Der Wolkenshader nutzt den grünen Kanal auch am unteren Rand der Wolken.
- Asphalt und Wiese erhalten kachelbare Farbverläufe in mehreren Größen. Die Markierungen liegen
  darüber. Lamellen und Sonnenkachel belegen zwei freie Felder des vorhandenen Stadtatlas.
  Das wärmere Sonnenlicht behält die Leuchtdichte der Wiese im bisherigen Toleranzbereich.
- Das feine Korn liegt seit dem 22.12.2026 nicht mehr in der Kachel des Asphalts, sondern kommt im Shader aus dem grünen
  Kanal der Wolkenkarte (`asphaltKorn` in `road.js`): scharf vor dem Wagen, in der Ferne von selbst weg.
- Auf Wänden liegt die Struktur von drei Seiten auf (`WEICH_FUSS` in `curve.js`). Eine einzige schräge Lage zog sie auf
  manchen Flächen zu Streifen.
- Kronen, Büsche und Hecken tragen Blätter, Nadelbäume Zweige mit Nadeln, Stämme die Furchen der Rinde (23.12.2026). Die
  Blätter hängen mit der Spitze nach unten und decken sich wie Dachziegel. Aus der Ferne bleiben davon hellere und dunklere
  Stellen der Krone. Jede Fläche liest ihr Muster nur von einer Seite, zwei Muster übereinander wären ein Fleck. Das kostet
  keinen weiteren Zugriff auf eine Textur, kein Programm und keinen Zeichenaufruf. Was eine Fläche trägt, sagt ihre
  Weichheit (`src/curve.js`): 1 Blätter, `NADEL` Zweige, `RINDE` Furchen, hart wie eine Wand. Einer Krone aus
  `Part.geometrie` gibt das `userData.form`. Eine Birke und der Stamm einer Palme sind glatt. `laub-test` prüft das.
- Ziegeldächer tragen Ziegel mit runder Unterkante, Wände aus Backstein Steine mit hellen Fugen und Reetdächer Halme
  (`STEINE` in `src/curve.js`, 23.12.2026). Ein Stein ist einen halben Meter breit, wie an einem Modellhaus, sonst sähe man
  ihn nur aus nächster Nähe. Der Shader rechnet das Muster ohne Textur aus dem Ort auf der Fläche: jede Reihe um einen
  halben Stein versetzt, jeder Stein ein wenig anders hell, im Mittel genau die Farbe des Hauses. Keine Kante ist schmaler
  als ein Bildpunkt, und was kleiner wird als rund drei Bildpunkte je Stein, läuft aus. Niemand meldet etwas an, es
  entscheidet die Farbe beim Verschmelzen (`dachart` und `geoRaten` in `kit/citycore.js`): Rot, Braun und Grau sind Ziegel
  oder Schiefer, `REET` ist Reet, Kupfer, Schnee, heller Stein und Zeltstoff bleiben glatt. Eine Hauswand ist aus Backstein,
  wenn sie einen Ton aus `BACKSTEINE` (`kit/palette.js`) hat. Ein graues oder rotes Dach aus Blei oder Stoff bekommt
  `glatt: true`. `steine-test` prüft das.
- Bauwerke haben feste Farben. Welche davon Backstein sind, sagt `backstein: [Farben]` in der Anmeldung (`landmark`) oder
  `klinker(Teil, weitere Farben)` um ein Teil eines Brunnenplatzes (23.12.2026). Giebelhäuser, Speicher und Fabriken in
  Backsteinrot (`P.brick`) sind von selbst gemauert. Steine trägt nur, was steht: Bögen von unten, Simse und Dächer nicht.
  An einem runden Turm zählt der Winkel statt des Orts (`rundmauer` in `src/curve.js`), ein Viertel hat ganze Steine, so geht
  der Verband auf. Dafür muss vorn und hinten eine Ecke liegen. Ein Achteck bekommt ebene Seiten (`facet`), und wo ein
  schräger Fuß an eine Wand stößt, bleibt die Kante scharf (`crease: 2`), sonst sieht man dort keine Steine. Nur mit Beleg
  ([ORTE.md](ORTE.md)). `steine-test`, Punkt 6, prüft das.
- Auch Mauern aus Naturstein meldet das Modell an: `bruchstein` oder `quader`, in der Anmeldung oder um ein Teil (24.12.2026).
  Bruchsteine liegen in Reihen, sind aber verschieden breit und hoch, einzelne sind flach geteilt, und an den Ecken einer Mauer
  wechseln lange und kurze Eckquader. Quader sind gerade behauen und fast gleich groß. In der Kulisse (`slot: 'skyline'`) sind
  beide doppelt so groß, sonst sähe man sie von der Straße nicht. Steht das Bauwerk nah daran, sagt es `nah: true`. Die Wand darf
  sich zurücklehnen wie an einer Bastion. Ein runder Turm braucht links und rechts eine Ecke, dafür rundet `lathe` seine Seiten
  auf ein Vielfaches von vier. Eine Konsole, die sich nach unten zuspitzt, und eine dünne Säule bleiben glatt, ebenso alles, was
  in echt verputzt ist. Nur mit Beleg ([ORTE.md](ORTE.md)). `steine-test`, Punkte 1, 6 und 7, prüft das.
- Jede Burg am Hang hat die Form, Steine, Farben und Dächer ihres Vorbilds. Eine neue bekommt nach dem Foto eine Liste ihrer
  Teile in `FORMEN` (`kit/burgformen.js`), ihre Farben in `BURGEN` (`kit/burgen.js`) und eine Zeile in [ORTE.md](ORTE.md). Steht ein
  Schloss auf einem Felsen, baut ihn `schlossfelsen` (`kit/berge.js`): oben eben, am Rand eine Felswand, darunter Wald.
  `burgen-test` prüft das.
- Rasen trägt Halme, dieselbe Struktur wie Reet (`RINDE`, 23.12.2026). Niemand meldet ihn an: Jede Fläche ab 4 m² je Dreieck,
  die in Grasgrün (`rasenton` in `kit/citycore.js`) flach gebaut ist und nach oben schaut, bekommt sie, vom Vorgarten bis zum
  Spielfeld. Berge mit ihren weichen Normalen bleiben, wie sie sind; eine Fläche mit eigenen Normalen sagt es selbst
  (`organisch(…, RINDE)`). Der Rasen im Ort (`rasen` in `kit/blumen.js`) ist längs der Straße in Streifen von 2 m gemäht, 10 %
  heller und dunkler, mit weichen Kanten. Auf gut der Hälfte der Stücke blühen Gänseblümchen und Löwenzahn in Flecken, am
  Gehweg steht das Gras etwas länger. Blümchen und Halme (`WIESE`) versinken zwischen 45 und 80 m im Boden, sonst flimmerten
  sie, und werfen keinen Schatten. `rasen-test` prüft das.
- Die Kronen der Bäume in den Orten sind unten und oben so hell wie die der Landschaft (`polsterKrone`). `baeume-test` misst
  es.
- Am Busch der Landschaft liegen fünf Blüten mit fünf Blättern und gelber Mitte flach auf dem Laub. An den Seitenwänden der
  Reihenhäuser wächst wilder Wein (`wein` in `haus-bau.js`): ein einziges Polster mit gezacktem Rand, unten schmal wie ein
  Stamm, oben breit.
- Flüsse und Seen spiegeln, was um sie herum steht (`kit/river.js`, 23.12.2026): unten das Ufer gegenüber, darüber Bäume
  oder hinter einer Kaimauer Häuser, dann die Hügel am Horizont und oben den Himmel mit seinen Wolken. Gezeichnet wird
  dafür nichts, auch kein Bild der Umgebung: Jedes Wasser weiß, wie breit es ist und wie hoch und steil sein Ufer
  (`mitUfer`, auf dem Meer `uferlos`), und der gespiegelte Blick trifft es oder geht darüber hinweg. Eine eigene Farbe hat
  das Wasser kaum, sein Blau kommt am Tag vom Himmel. Vier Wellenzüge drehen die Normale, in Windstrichen stärker,
  dazwischen liegt es glatt. Jede Welle läuft aus, bevor sie kürzer wird als zwei Bildpunkte, und macht das Spiegelbild
  dafür unschärfer. Nachts ziehen in einer Stadt die Fenster an der Straße warme Streifen übers Wasser. `fluss-test`
  prüft das.
- Am Ufer liegt ein Streifen Kies mit ungleichmäßigem Rand, am Wasser nass und dunkler (`src/world/xxl/ufer.js`). Daran
  stehen in Flecken Schilf und Rohrkolben, dazwischen liegen Steine. Schilf ist 1,9 bis 2,8 m hoch, kleiner sieht man es
  aus dem Wagen nicht. Es hat Material und Regeln vom Gras am Straßenrand, ist aber bis 240 m zu sehen. Wer ein Ufer baut,
  nimmt `uferMaterial` und sagt mit `mitUferrand`, wie weit jede Ecke vom Wasser weg ist.
- Bodenschatten reichen rund 45 cm über jeden Wagen hinaus und liegen flach auf der Straße. Landstraßen und Zubringer
  haben alle 4 m eine Stützstelle, ihre Kurven sind rund.
- Fensterscheiben spiegeln am Tag (`scheiben` in `kit/citycore.js`): oben den Himmel mit seinen Wolken, darunter die
  Häuserzeile gegenüber, je flacher der Blick, desto mehr. Gezeichnet wird dafür nichts, auch kein Bild der Umgebung: Der
  gespiegelte Blick trifft 17 m vor der Fassade eine gedachte Zeile, und aus dem Treffpunkt folgen Haus, Dach und Fenster.
  So zieht das Bild beim Vorbeifahren durch die Scheiben. Jede hängt ein wenig anders im Rahmen. In schrägen, gewölbten
  Scheiben (Glaskuppeln) steht nur Himmel. Wer ein Fenster baut, meldet nichts an: Glas ist, was eine Glasfarbe der
  Palette hat oder überwiegend aus ihr gemischt ist (`GLAS`); was dahinter hängt, bekommt mit `glas:` die Nummer seiner
  Scheibe. Ferne Wahrzeichen mit eigenen Farben bleiben matt, im Dunst sähe man es nicht. Nachts scheint das Licht im
  Zimmer durch Gardine und Rollo (`schein:`), gedämpft und wärmer als durch die blanke Scheibe. Was vor einer hellen
  Scheibe hängt, reicht bis an den Rahmen, sonst steht daneben ein heller Strich. `scheiben-test` prüft das.
- Die Wagen des Verkehrs und die geparkten Autos der Orte sind seit dem 23.12.2026 runde Spielzeugautos mit einem eigenen
  Gesicht je Typ, keine echten Marken. `src/models/karosserie.js` zieht die Haut, `gesicht.js` setzt Leuchten, Grill,
  Leisten, Fugen und Leute hinein, `raeder.js` baut Reifen und Felgen; Kastenwagen, Sattelzug und Tieflader haben eigene
  Dateien, Maße und Eigenheiten je Typ stehen in `autotypen.js`. Ein Wagen bleibt ein Netz mit einem Material: Jede Farbe
  ist eine Spalte der Palette in `fernform.js`, auch was leuchtet. Was auf dem Blech liegt, teilt `blech.js` an den Knicken
  der Karosserie und hebt es gemeinsam ab; damit es in der Ferne nicht flimmert, rückt es der Vertex-Shader über das
  Attribut `lage` ein paar Tiefenstufen zum Auge. Derselbe Shader dreht die Räder. Wer ein Teil ergänzt, setzt es dort
  ein und nicht als eigenes Netz. `autobau-test`, `fernverkehr-test` und `nachtlicht-test` prüfen das.
- Was im Ort steht, sind seit dem 23.12.2026 genau diese Wagen („Parkende Wagen sollen bitte auch verschöndert werden.“):
  am Straßenrand, an Ladesäulen und bei der Großfamilie, die Lkw und Autos in den Wartespuren der Terminals und auf dem Autozug
  (`src/world/kit/standwagen.js`). Netze, Maße, Lack, Scheiben, Kennzeichen und Aufkleber sind die des Verkehrs, nur sitzt
  niemand darin, und kein Licht ist an (`LAMPE_AUS` in `fernform.js`). Ein Baustein sagt in `info.wagen`, welcher Wagen wo
  steht, eigene Flächen zeichnet er dafür nicht. Schatten wirft von jedem Wagen nur die Hülle: Leuchten, Griffe und Fugen
  (`n.klein` in `blech.js`) bleiben weg.
- Am Straßenrand parken sieben Typen in ihren echten Längen (`src/world/kit/parkreihe.js`). Silber, Weiß und Grau sind
  dort seltener als im Verkehr, vier von fünf haben eine kräftige Farbe, und keiner sieht einem der beiden Wagen vor ihm
  ähnlich. Kaum einer steht genau in der Reihe. Lieferwagen parken nicht, wo man zwischen den Häusern auf ein Wahrzeichen
  sieht. `standwagen-test` prüft das.
- Menschen und Tiere sind aus Plüsch wie Mini Adam (23.12.2026, Michael: „Menschliche und tierische NPCs sollen mehr nach
  Plüsch aussehen“). Der Stoff (`src/world/kit/pluesch.js`) ist ein eigenes mattes Material ohne neue Textur: Das Licht greift
  weich um die Form, streifend gesehen leuchtet der Flor hell auf, an jeder Naht ist er eingezogen, daneben läuft eine Reihe
  heller Stiche. Im Material der Häuser wäre das zu teuer, denn das füllt im Ort das halbe Bild. Zwei Werte je Ecke sagen, wie
  der Stoff liegt (`cwStoff`: Ort im geraden Stand und Stärke des Flors, `cwNaht`: Abstand zur Naht und Lauf an ihr entlang).
  So haftet das Muster am Stoff und schwimmt nicht, wenn jemand geht. Augen, Knöpfe, Brillen und Telefone haben keinen Flor.
  Den eigenen Schatten sieht Plüsch nicht: Ein Punkt der Schattenkarte ist so breit wie ein Arm, am Ellbogen standen davon
  kantige Flecken. Ein großes Tier hat gröberen Flor und längere Stiche (`mass` in `tiere.js`), sonst sieht es glatt aus.
  `menschen-test` (8 und 9) und `tiere-test` prüfen das.
- Am Rand der Straßen wachsen Grasbüschel und Wiesenblumen (`src/world/gras.js`): kleine dicht an der Kante des Asphalts,
  Horste am Rand des gemähten Streifens, lockerer in der Wiese dahinter und um die Füße der Bäume. Sie stehen in Flecken,
  nicht als Teppich, und jeder Fleck blüht in einer Farbe. Ein Halm nimmt am Fuß die Farbe der Wiese unter ihm und wird
  zur Spitze heller; seine Normale zeigt nach oben. So hat er bei jedem Licht und jedem Wetter den Ton der Wiese und
  steht in ihr statt auf ihr. Schatten wirft er nicht. Ab 48 m schrumpfen die Büschel, ab 82 m steht nichts mehr: Dort
  wären sie nur ein paar Bildpunkte hoch und flimmerten. Gepflanzt wird nur rund um den Wagen, in Beeten von 12,5 m,
  höchstens eins je Bild (`src/world/xxl/saum.js`). Wer etwas Neues an den Rand stellt, hält den Platz frei wie für Bäume
  (`keepOut`, `blocked`), dann wächst dort auch kein Gras. `gras-test` prüft das.
- Wie grün oder trocken der Boden ist und was am Rand blüht, sagt die Gegend (`src/world/xxl/bodenfarbe.js` und
  `wiesenflor.js`, Quellen in `plan/GEGENDEN.md`). Die Kachel der Wiese bleibt dabei dieselbe, der Shader tönt sie. Wer ein
  neues Material mit dieser Kachel baut, führt es durch `blendGround` oder `bodenTon` (`src/world/xxl/ground.js`), sonst liegt
  es in Arizona grün im Sand. `bodenfarbe-test` prüft das.
- Blumen und Büsche im Ort (`src/world/kit/blumen.js`): Eine Blüte hat fünf runde Blätter um eine Mitte in einer anderen
  Farbe (`Part.bluete`) und sitzt auf einem Kissen aus Laub, nie frei in der Luft (`strauss`, `blossom`, `tub`,
  `flowerBed`). Eine Kugel in einer Farbe des Laubs (`CITY.leaf`, `CITY.leafDark`, `PAL.crown`) ist von selbst ein Busch:
  kleine Büschel statt einer glatten Fläche, oben heller als unten, mit der Struktur der Baumkronen. Obst bleibt rund. Ein
  hoher Busch oder ein Baum an einem Brunnen steht zu nah an der Kamera für einen Ballen allein: Ihn baut `krone`, jeder
  Ballen trägt dort kleinere Büschel. In Blumenkästen und auf Balkonen hängt Laub über den Rand (`bewuchs`); dort reicht je
  Blüte ein gezackter Kranz aus zehn Dreiecken, denn davon stehen Hunderte im Bild. Was neben einem Brunnen steht, ohne zu
  ihm zu gehören, steht in `b.beiwerk(…)`, sonst hält Herr Schönnbrun ihn für schief. `blumen-test` prüft das.
- Blätter haben nur Pflanzen. `b.organisch(fn)` baut Standbilder und alles andere Runde, `b.organisch(fn, true)` Pflanzen,
  mit `FIGUR` Menschen und Tiere (`src/curve.js`). Ohne diesen Unterschied bekam grüne Bronze die Struktur einer Hecke.
- Die Hügel am Horizont haben Hänge statt eines Farbverlaufs (`src/world/hang.js`): Wald aus einzelnen Bäumen, Wiesen und
  Felder mit Hecken und Wegen, hier und da ein Hof, im Hochgebirge darüber Fels und Schnee. Das malt der Shader der drei
  Ketten ohne zusätzlichen Zeichenaufruf, mit einer kleinen Karte (256 KB) für die weichen Verläufe. Wie viel Wald ein Hang trägt und wo der Fels beginnt, sagen die
  Daten der Gegend (`src/map/skyline.js`). Die nahe Kette zeigt jeden Baum, die mittlere halb so große, die ferne nur
  Rücken, Fels und Schnee; im Rückspiegel bleiben die Flächen. Hohe Berge werden zum Höchstmaß hin gestaucht, nicht
  abgeschnitten, und haben Spitzen und Scharten. Der Dunst liegt unten. Nachts brennt in Dörfern und Höfen Licht.
  `huegel-test` prüft das.
- Beim Fahren wechseln die Ketten nicht auf einmal in die nächste Gegend. Voraus wachsen Berge gemächlich und sinken kaum
  merklich, neben und hinter dem Wagen, wo sie keiner sieht, geht es schneller (`KETTEN_TEMPO` in `src/world/sky.js`).
  Windräder und Türme bleiben dabei auf dem Kamm und werden dort langsam größer oder kleiner.
  `bergfahrt-test` misst das auf echten Autobahnen.
- Die Berge und Burghügel hinter den Orten (`src/world/kit/berge.js`) sind Netze mit Graten und Rinnen. `gelaende` trennt
  Wiese, Wald, Fels und Schnee mit einer glatten Linie, Fels zeigt Kanten, alles andere ist weich. Der Wald besteht aus
  Bäumen (`bewalde`): Ihre Größe folgt dem Abstand, die Kronen berühren sich. Man sieht einen Berg fast immer in der
  Fernform (die Nahform beginnt 260 m vor ihm), deshalb hat sie dasselbe Gelände und dieselben Bäume, zusammen höchstens
  16.000 Dreiecke. Gebaut wird in Schritten (`yield`), denn ein Berg kostet beim ersten Mal mehr als ein Bild. `berge-test`
  prüft das.
- Ein Wahrzeichen in zweiter Reihe braucht freie Sicht: In der Lücke der Häuserzeile und in dem Blickfeld dahinter steht
  nichts Hohes, auch kein Hinterhaus und kein Glasturm (`imBlick` in `src/world/kit/layout.js`). Liegt sein Hauptstück
  nicht in der Mitte seiner Tiefe, sagt `mitte`, wie weit hinten es steht. `wahrzeichenblick-test` prüft das.
- `diorama-test` prüft Kachelränder, Wolkenkanäle, Atlasbelegung und Bildratenanzeige. F8 zählt
  gezeichnete Hauptbilder in Intervallen von mindestens einer Sekunde. Kartenansicht und Tabwechsel
  starten das Messintervall neu. Die Anzeige liest die Pixelmaße aus dem Renderziel der Welt.

## 1 Ausgabe und Tonwerte

- Tonemapper AgX (D1, 09.12.). Das Cockpit und die Facecam laufen mit reinem AgX bei Belichtung 1,2
  (`src/main.js`).
- Das Bild der Welt bekommt den Look aus `src/fx/tonwerte.js` (`LOOK`: Kontrast 1,1 um Mittelgrau, Tiefe 1,2,
  Sättigung 1,0, Belichtung 1,3). Er gilt überall, wo die Welt gezeigt wird: Komposition, Tropfen auf der Scheibe,
  Spiegel, Live-Display, Rückfahrkamera. Er nahm den Grauschleier nach Stufe 1 weg, ohne eigenen Durchgang.
- Prüfstand: `tonwerte-test`.

## 2 Palette und Farbe

- Eine Quelle: `src/world/kit/palette.js` (`PAL`), dazu `CITY` in `citycore.js` und `PAL` des Innenraums in
  `src/cockpit/cabin.js`. Neue Farben der Welt kommen von dort.
- Grundfarben (vor Licht): Helligkeit OKLab L 0,30 bis 0,92. Buntheit nach Flächengröße: große Flächen (Wiese,
  Felder, Kronen, Wände, Dächer, Straße, Wasser) höchstens C 0,15, mittlere Akzente (Türen, Markisen, Autos)
  höchstens 0,19, kleine Akzente höchstens 0,22.
- Farbton: Wiese warm um 132° (am Bildschirm 122 bis 128°, D4), Laubkronen kühler und dunkler als die Wiese
  (138 bis 142°), Nadelbäume um 158°. Graue leicht warm. Kühle Töne nur für Wasser, Glas, Schiefer und Himmel.
- Flächen, die sich berühren, trennen sich über Helligkeit (mindestens 0,06 in L), nicht über Buntheit allein.
  Fensterrahmen stehen mindestens 0,06 heller als jede Wandfarbe.
- Alles, was nicht aus der Palette kommt, zieht der Stilfilter (`src/world/kit/stil.js`) beim Bauen einmal auf diese
  Regeln. Werte der Palette laufen nie durch ihn (keine Doppelfilterung). Canvas-Texturen nur auf Anmeldung, nie
  Schilder, Texte oder Anzeigen.
- **Sperrklinke der Palette** (P10): Der Anteil der Farbwerte im Quelltext von Welt, Modellen und Cockpit, die der
  Palette nicht folgen, darf nicht wachsen (`STAND` in `tools/regeln-test.mjs`, gezählt von
  `tools/lib/farbinventur.mjs`, Übersicht mit `npm run farbinventur`). Wer eine eigene Farbe braucht (ein echtes
  Wahrzeichen, ein Schild), hebt `STAND` im selben Pull Request an und sagt, warum.
- Prüfstände: `stil-test`, `regeln-test`.

## 3 Material

Jedes Material gehört zu einer Klasse des Baukastens `W` in `src/curve.js`; die Welt ist matt, Glanz bleibt dem
Spielerauto, dem Cockpit und kleinen Akzenten.

| Klasse | Wofür | Rauheit | Metall |
| --- | --- | --- | --- |
| matt | Gelände, Häuser, Pflanzen, Straße, Möbel | 0,85 bis 1 | 0 |
| lack | Spielzeugautos, Leitplanken, Pfosten, Geländer | 0,45 bis 0,6 | höchstens 0,3 |
| glas | Fenster, Schaufenster (deckend, mit Verlauf) | 0,2 bis 0,35 | 0 |
| leuchtend | Lampen, Rücklichter, Displays (unbeleuchtet, kein Stilfilter) | – | – |

Eigene Materialien behalten: der Tesla (`src/models/teslaStoff.js`), der Plüsch (`plush()` mit Sheen), das Cockpit
(`src/cockpit/cockpit.js`). Die Körnung im Cockpit bleibt bei 0,35; halbiert war sie im Bild nicht zu sehen
(P9, 13.12., vom Besitzer ohne Änderung geschlossen).

Der Tesla (Umbau vom 23.12.2026) ist ein schwarzes Model 3 mit schwarzen statt verchromten Leisten, ohne Markenzeichen.
Schwarz heißt: Der Lack zeigt, was ringsum steht (Himmel, eine Reihe aus Bäumen und Häusern, den Boden, nachts die Laternen,
unter einem Dach das Dach mit seinen Leuchten), nicht nur Himmel. Ein neues Dach über der Straße kommt deshalb in
`src/world/dach.js`: Dann regnet es darunter nicht, die Sonne scheint dort nicht auf den Wagen, und im Lack steht es auch.
Alles Unlackierte teilt sich ein Netz und ein Material (Farbe, Rauheit und Metall je Ecke), alle Leuchten ein zweites. Ein
neues Teil kommt dort dazu, nicht als eigenes Netz.

## 4 Licht, Schatten, Nebel

- Tag und Nacht im Prototyp richten sich nach der Reiseuhr. Jeder Stream startet um 10 Uhr mit null Sekunden
  Sendezeit. Die Uhr läuft über Mitternacht weiter. Nur die Tagesphase wiederholt sich nach 24 Stunden.
  Von 18 bis 20 Uhr wird es Abend, von 20 bis 5 Uhr ist Nacht, von 5 bis 7 Uhr wird es wieder hell.
  `src/game/tageszeit.js` berechnet die Übergänge. Das Display schaltet von 19 bis 6 Uhr sowie bei Regen auf dunkel.
  Fenster, Laternen und Abblendlicht nutzen die vorhandenen Materialien. Die Kegel werfen keine eigenen Schatten.
  Die Sonne behält ihre Richtung auf der Karte. Die Tageszeit verändert Lichtfarbe, Stärke, Himmel und Dunst.
  Der Prüfstand `tageszeit-test` deckt die 1.440 Minuten, Mitternacht und die Anzeige des neuen Starts ab.
- Nachts beleuchten Lampen ihre Umgebung („Grafik weiter verbessern“, 22.12.2026): Laternen, Fenster und Schaufenster,
  Leuchten unter Dächern, Flutlicht, Lichterketten, die Brunnen und die Lampen der Autos. `src/world/xxl/lichtkarte.js`
  rechnet das in drei kleine Karten von oben (zusammen 336 kB), der Shader liest sie je Bildpunkt (`cwLaternen` in
  `src/curve.js`). Das ist keine Lichtquelle von three.js und kein weiterer Durchgang, und am Tag wird nichts gerechnet
  und nichts gelesen. Wer eine Lampe baut, meldet nichts an: Die Quellen sind die leuchtenden Flächen selbst (Fenster mit
  `FENSTER_U`, alles im Eimer L). Lampenlicht ist warm, Scheinwerfer sind fast weiß; beides läuft weich aus, und
  überstrahlt ist fast nichts. Gemessen auf dem Adreno X1-85 bei 1920 × 1080 in der Nacht: im Ort +0,4 ms (Cockpit) bis
  +1 ms (Drohne) je Bild, auf der Autobahn im Regen +0,2 bis +0,6 ms.
- Burgen, Dome, Rathäuser und Türme stehen nachts im Licht von Strahlern: warm, unten am hellsten, nach oben schwächer,
  die Dächer fast dunkel, und der Fels unter einer Burg bekommt noch einen Schimmer (`strahler` am Wahrzeichen in
  `src/world/kit/wahrzeichen-*.js`, die Werte in `STRAHLER`, `src/curve.js`). Am Fuß der Wand sieht man alle acht Meter
  den Lichtkegel eines Strahlers, weiter oben laufen sie zusammen. Auch das ist keine Lichtquelle, sondern ein
  Kennzeichen je Eckpunkt und ein Stück im Shader. Ihre Fenster bleiben dunkel, drinnen ist nachts niemand. Ein
  Hochhaus hat stattdessen Fensterbänder (`bands`), in denen drei von sieben Stücken brennen, und ein Turm der Technik
  seine Lampen: Kein Turm über 35 m steht ohne Licht da. Auf dem Rummel brennen bunte Lämpchen (`birne`). Nah und fern
  leuchtet dasselbe, sonst ginge beim Heranfahren Licht an. Dunkel bleibt nur, was es auch in Wirklichkeit ist: ein Berg,
  ein Fels, ein Zoo nach Feierabend. `nachtlicht-test` und `licht-test` prüfen das.
- Der Nachthimmel ist echt (`src/world/nachthimmel.js`, 23.12.2026): Mond und Sterne stehen so, wie man sie an Heiligabend
  2026 um 18:30 Uhr über Erlensee sieht, im Norden der Große Wagen, im Osten geht Orion auf, daneben der Mond. Beides
  rechnet der Shader der Kuppel aus einer kleinen Karte (192 × 192, je Feld ein Stern), ohne eigene Geometrie. Ein Stern
  ist auf jedem Bildschirm gleich groß und nie kleiner als ein Bildpunkt, sonst blinkt er in jeder Kurve. Zum Horizont hin
  verlöschen die Sterne im Dunst, im Regen sind sie weg. Der Mond ist viermal so groß wie in Wirklichkeit, damit man seine
  Meere erkennt, warmweiß und nirgends ausgebrannt, mit einem blauen Hof. Auf ganzer Höhe des Bilds ist er rund, auch in
  der Ecke. Wolken vor ihm bekommen einen hellen Saum, und zwar am Umriss der ganzen Wolke: Schimmert jeder Ballen für
  sich, sieht sie aus wie Seifenblasen. `sternhimmel-test` prüft das.
- In fernem Wasser spiegeln sich nachts keine Fenster, sondern schmale, senkrechte Lichtstreifen, die zum Betrachter hin
  ausfransen (`ckHaeuser` in `src/world/kit/brunnenwasser.js`). Fenster von der Größe wie im Brunnen vor der Kühlerhaube
  lägen auf der Meerenge hinter der Golden Gate Bridge so groß wie Häuser. `wasser-test` prüft ihre Breite.
- Nasse Straße („Grafik weiter verbessern“, 22.12.2026): Im Regen steht Wasser in flachen Pfützen (`pfuetzen` in
  `src/world/road.js`). Dort ist der Asphalt dunkel und glatt, er spiegelt den Himmel, und Tropfen ziehen Ringe. Jeder
  Wagen steht über seinem verwischten Spiegelbild, seine Lichter ziehen lange Streifen (`src/fx/spiegelung.js`: je Wagen
  ein flacher Streifen zwischen ihm und dem Auge, alle zusammen ein Zeichenaufruf). Nachts spiegeln sich auch die Laternen
  (`cwLaternenGlanz`). Die Welt wird dafür kein zweites Mal gezeichnet, und trocken wird nichts davon gerechnet. Unter den
  großen Dächern der Terminals bleibt die Fahrbahn trocken. Bei Regen fahren alle mit Licht, auch am Tag.
- Ein Sommernachmittag: warme Sonne, bläuliche Schatten, warmes Streulicht vom Boden (P5). Die Schattentiefe auf der
  Wiese bleibt bei 24 % des Sonnenlichts (D2, endgültig 09.12.: nicht weiter aufhellen). Der Licht-Test hält
  Regenlicht und früheres Schönwetterlicht Wert für Wert fest; er wird nie abgeschwächt.
- Organische Formen (Kronen, Büsche, Farn, Figuren) bekommen einen weichen Lichtübergang und einen warmen Saum auf der
  Sonnenseite, alles am Boden einen schmalen dunkleren Fuß, Figuren, Bänke und Kübel einen weichen Bodenfleck (B3,
  E8). Alles in der zentralen Shader-Einspritzung von `src/curve.js`.
- Die Schattenkarte der Sonne steht in einem weltfesten Raster und zeichnet wie vor B1 (kein Weglassen von Reihen,
  keine Formen der Ferne). Für den Treiber des Adreno gibt es keine Sonderwege.
- Dunst und Nebel in der Horizontfarbe des Himmels (bläulich, liest als Ferne), dünn in der Nähe (`FOG` in
  `src/world/sky.js`: 450 bis 1.550 m, Regen 18 bis 430 m). Hinter dem Wagen ein weicher Rücknebel statt einer Wand
  (P6).
- Prüfstände: `licht-test`, `dunst-test`, `schattenraster-test`, für die Nacht `nachtlicht-test`, `lichtkarte-test` und
  `sternhimmel-test`, für den Regen `nasse-strasse-test`.

## 5 Texturen

- Kein Pixelrauschen: feines Rauschen höchstens ±3 Stufen, Abwechslung nur großflächig (P4). Markierungen bleiben
  scharf und hell.
- Neue Texturen nur, wenn eine andere wegfällt. Die Ausbaustufe kam ohne neue Textur aus: Die Bäume sind reine
  Geometrie. Die Oberflächenstruktur im Diorama liegt auf der Wolkenkarte, der Blattatlas aus E4 entfällt.

## 6 Formensprache und Detailgrad

- **Geteilte Ecken immer** (Regel des Besitzers vom 12.12.): keine Kopien von Ecken für harte Facetten. Der Adreno
  zahlt den Vertex-Shader je Ecke. Scharfe Silhouetten kommen aus Form und Eckpunktfarben. Ortsstücke werden mit
  Index gebaut.
- Organisch weich, Architektur gerade: Pflanzen, Figuren, Wolken ohne sichtbare Facetten; Häuser mit geraden
  Flächen, aber mit Verlauf über die Höhe, dunklem Fuß und dunkler Dachuntersicht.
- Ein Detailgrad je Entfernung, mit denselben Farben und derselben Silhouette:
  - Pflanzen: Mittelform ab 120 m, Fernform ab 300 m (E2; `FORMEN` in `src/world/rowcull.js`, im Rückspiegel und im
    Seitenfenster früher). Die Bäume direkt an der Straße haben bis 40 m eine feinste Form mit acht Ecken je Büschel statt
    fünf, nur im Hauptbild (24.12.2026): Von unten sah man in den Alleen eckige Kronen.
  - Wälder: Jede Gegend hat ihre eigenen (24.12.2026). Welcher Wald, welche Allee und welche Hecke wo steht, sagt
    `src/world/xxl/gegend.js`, die Quellen dazu stehen in [GEGENDEN.md](GEGENDEN.md). Eine Baumart erkennt man am Umriss und
    am Stamm, nicht am Laub allein: die Kiefer am roten Stamm unter der hohen Krone, die Buche am glatten grauen, die Birke
    am weißen (`src/world/kit/baumarten.js`). Alle Arten teilen sich Material und Wind der übrigen Pflanzen. Was ein Wald mit
    seinem Schatten kostet, rechnet `src/world/xxl/pflanzen.js` aus: Ist er teurer als der alte Mischwald, stehen seine
    Bäume weiter auseinander, bis er gleich viel kostet.
  - Äcker: Auch die Felder gehören zur Gegend (24.12.2026, `src/world/xxl/flur.js`, Quellen ebenfalls in
    [GEGENDEN.md](GEGENDEN.md)). Einzeln stehen nur die Pflanzen, an denen man vorbeifährt: die vorderen Reihen und die an
    den Enden des Felds (`src/world/kit/flursachen.js`). Dahinter ist der Bestand ein Block in derselben Höhe und Farbe,
    und seine Oberseite trägt das Muster der Reihen (`fieldtex.js`, ein Streifen je Frucht in einer Textur). Obst und
    Oliven stehen als Bäume im Raster. Ein Feld kostet samt Schatten nie mehr als der alte Mischwald auf derselben Länge.
    Wo eine Rampe, eine Brücke oder ein Weg durch den Acker führt, bleibt er flach.
  - Weiden: Wo die Karte Grünland zeigt, liegen Weiden, Heuwiesen, Obstwiesen und Heide (24.12.2026,
    `src/world/xxl/weide.js`, Quellen in [GEGENDEN.md](GEGENDEN.md)). Eine Herde ist ein Netz aus zwei bis fünf Tieren
    (`src/world/kit/weidetiere.js`), gedrungen wie Stofftiere, mit Knopfaugen und Filzohren, im selben Plüsch wie die Menschen
    und die Rehe: bis 120 m ganz genäht, bis 300 m aus wenigen Flächen, dahinter nur der Umriss. Eine Rasse erkennt man an
    Hörnern, Zotteln, Mähne und Flecken; einfarbige Rassen sind Töne derselben Herde. Zäune und Mauern
    (`src/world/kit/weidesachen.js`) folgen dem Straßenrand auch in der Kurve. Weidedraht gibt es nur bis 40 m, weiter weg wäre er
    schmaler als ein Bildpunkt und würde flimmern: Dort stehen nur noch die Pfähle. Vor Rampen und Überführungen bleibt
    die Weide leer.
  - Dörfer: Wo die Karte Siedlung zeigt, stehen die Häuser der Gegend (24.12.2026, `src/world/xxl/dorf.js`, Quellen in
    [GEGENDEN.md](GEGENDEN.md)). Eine Bauweise erkennt man am Dach und am Giebel: am tief herabgezogenen Reet, an der Zwiebel,
    am geknickten Scheunendach. Blumenkästen und die Fugen zwischen den Brettern gibt es nur bis 120 m, bis 300 m hat Fachwerk
    halb so viele, dafür breitere Balken, dahinter bleiben Dach, Wand und Fenster, und die Balken gehen in der Farbe der Wand
    auf. Reet, Ziegel und Bruchstein sind keine Bilder, sondern Farben, aus denen der Shader Halme, Fugen und
    Steine macht (`src/curve.js` cwForm): Eine verputzte Wand darf keine dieser Farben haben. Ein Haus hat die Farbe seiner
    Wand als Farbe der Instanz, Dach, Holz und Rahmen bleiben, wie sie sind. Zäune, Hecken und Mauern stehen in Stücken von 2,5 m
    (`src/world/kit/dorfgarten.js`) und folgen so der Kurve.
  - Verkehr: mittlere Form ab 40 m, Fernform ab 200 m, beide aus demselben Bauplan wie die Nahform (`MITTE` und `FERN` in
    `src/models/vehicles.js`; zoomt die Kamera, entsprechend weiter weg); Polizei, Begleitfahrzeug und Schwertransport haben
    keine Fernform. Geparkte Wagen wechseln früher: Die volle Form haben höchstens acht zugleich bis 28 m vor dem Auge,
    die mittlere reicht bis 100 m, im Rückspiegel bis 40 m (`STAND` in `src/world/kit/standwagen.js`).
  - Häuser: Fernform ab 260 m; Hinterhäuser der 2. und 3. Reihe in eigener schlichter Form (B9b).
  - Großstädte (ab 300.000 Einwohnern, 24.12.2026): geschlossene Zeilen aus Stadthäusern mit fünf bis dreizehn Geschossen
    (`stadthaus.js`), dazwischen Querstraßen, gepflasterte Plätze und höchstens so viele Hochhäuser, wie die Stadt wirklich hat
    (`hochhaus-liste.js`, mit Quelle). Wie eine Stadt aussieht, steht in ihrer Zeile in `grossstadt-bild.js`, nach Fotos ihrer
    echten Hauptstraße: Bauweisen, Wandfarben, Allee, Anteil der Neubauten, Länge der Blöcke. Wer eine Stadt ändert, sieht sich
    vorher das Original an. Keine zwei sehen gleich aus, und die kleinen Brunnenplätze liegen in jeder woanders
    (`grossstadt-plan.js` `plaetze`, geprüft in `grossstadt-test`).
    Ein Dach endet im Gesims oder liegt sichtbar auf Sparren, keine Kante schwebt davor, und die Wand hat unter dem Dach einen
    Deckel (`kasten(…, deckel)`): Durch einen Spalt von einem Zentimeter scheint die Sonne und malt Punkte in den Schatten.
  - Vorstädte (24.12.2026): An der Zufahrt jeder Großstadt stehen auf den letzten 400 m die Häuser ihrer Vorstadt, hinter ihr
    die ersten dahinter, erst dann beginnt der Wald. Was wo steht, sagt die Zeile der Stadt in `vorstadt-bild.js`, nach Fotos
    ihrer echten Vorstädte. Die Häuser baut `siedlung.js` (Scheiben, Türme, Zeilen) und `siedlung-haus.js` (Reihen- und
    Einzelhäuser), den Plan rechnet `vorstadt-plan.js`: Fußweg, Laternen, Wege zu den Haustüren, Parkplätze mit Einfahrt.
    Auf den Fußwegen gehen Leute, vor großen Wohnhäusern mehr als vor Bungalows (`vorstadt-leben.js`).
  - Flussufer in Frankfurt, Köln und Hamburg (24.12.2026): an beiden Ufern Haus an Haus (`uferhaus.js`, `ufer-plan.js`), nah und
    fern in derselben Form, denn man sieht sie aus 20 bis 400 m. Die Uferstraße davor mündet in die Hauptstraße, deren
    Häuserzeile erst hinter ihr beginnt. Über den Dächern ragen der Westturm des Kaiserdoms und der Vierungsturm von Groß
    St. Martin auf, nachts angestrahlt. Die Fenster spiegeln sich im Wasser, so weit Häuser stehen.
  - Dieselben Fenster leuchten nah und fern: Was die Fernform weglässt, bleibt auch in der Nahform dunkel (`licht: false`).
  - Menschen: ein Grundkörper im Maß 1 : 3,5 (seit dem 29.12.2026, vorher 1 : 4, bis zum 23.12.2026 1 : 4,5, B11) mit Gelenken, Gesicht, Händen und eigener
    Kleidung (`src/world/kit/figur.js`), rund bis 11 m, voll bis 34 m, sparsam bis 60 m, einfach dahinter (`NETZE` in
    `src/world/kit/leben.js`). Prall gestopft wie Stoffpuppen: runder Kopf direkt auf dem Kragen, Knopfaugen, Stupsnase,
    Filzohren, runde Ellbogen und Knie, Umschläge mit Stichen an den Säumen.
  - Knuffig (29.12.2026, der Eigentümer: „Bei den Figuren soll der knuffige Plüschstil optimiert werden.“, gemeint: „Eher Passanten
    und andere Tiere“; Vorbild sind die Katzen im Katzencafé). Für Menschen und Tiere gilt dasselbe: großer runder Kopf, breiter als
    hoch; große Knopfaugen, tief und weit auseinander, mit einem großen Licht und gegenüber einem kleinen; kleine Nase, rosige
    Backen, ein gesticktes Lächeln; dicke kurze Beine, ein Bauch wie eine Birne, runde Ohren aus Filz. Wo das Gesicht eines
    Menschen sitzt, steht einmal in `figur.js` (`GESICHT`): Wer eine Miene oder eine Brille malt, richtet sich danach. Hände
    schiebt `vorBauch` (`haltung.js`) aus dem runden Bauch heraus.
  - Wen eine Szene stellt und nicht der Ort (Walte in BrunnenTV, der Hausmeister der Großfamilie), den zeichnet
    `einzelnerRaten` in denselben Formen. Die alte Form (`plueschfigur.js`) steht nur noch als Standbild auf Brunnen.
  - Was jemand über der Kleidung trägt (Gürtel, Riemen, Bänder, Abzeichen, Kragen), misst sich an dem, was dort außen liegt
    (`aussen` und `auflegen` in `figur.js`), nie am Körper darunter: Eine Winterjacke ist 2 bis 3 cm dicker als ein Hemd.
    Mantel und Kleid sind vom Kragen bis zum Saum ein Stück, denn an der Taille dreht sich der Oberkörper. Ärmel und
    Hosenbeine sind unten zu und innen dunkel, sonst sieht man neben der Hand und über dem Fuß hindurch. Was in der Farbe
    der Jacke auf ihr liegt, etwa ein Kragen, bekommt einen Saum mit Stichen.
  - Tiere (`src/world/kit/tiere.js`, die Hunde in `figur.js`): wenige gestopfte Teile (`wulst`), aufgenähter Filz (`filz`) und
    Knopfaugen (`auge`), Backen (`backe`) und Fäden (`faden`, `laecheln`), in einer Form für jeden Abstand. Taube, Ente, Schwan, Koi und Frosch stecken im Netz ihres Ortsstücks
    und in dessen Material, aus ihrer Entfernung zählt die Form. Reh, Rentier, Giraffe, Elefant und Eichhörnchen sind aus dem
    Stoff der Menschen. Das Reh tritt aus der Hecke am Waldrand; bis dahin sah man vom Wagen nur seinen Kopf.
    Die Herden (`weidetiere.js`) haben vier Formen: Gesicht und runde Flächen nur ganz nah (bis 40 m, `userData.fein`), die
    danach ist so sparsam wie vor dem 29.12.2026. Der Rand eines Flecks läuft quer durch die Felder (`wulst`, `fleck`), nie in Zacken.
- Menschen bewegen sich immer (23.12.2026): Wer geht, dessen Fuß steht am Boden still. Wer steht, atmet, sieht sich um
  oder redet. Kleidung passt zur Temperatur, Schirme gehen nur bei Regen auf, nachts sind wenige und keine Kinder
  unterwegs. Niemand kommt dem Wagen in die Quere, und niemand verstellt einen Brunnen.
- Spielzeugmaßstab: Proportionen von Häusern, Autos und Figuren bleiben spielzeughaft; geändert wurden Kanten,
  Gliederung und Schattierung.
- Der Tesla ist davon ausgenommen, er hat die Maße des Vorbilds. Seine ganze Haut ist eine Form (`form` in
  `src/models/teslaForm.js`); Bleche, Scheiben, Leuchten und Fugen sind Ausschnitte daraus. Was an den Lack stößt, nimmt
  genau dessen Ecken, sonst blitzen in der Bewegung helle Punkte durch die Kante (`tesla-test`).
- Prototypen kommen hinter einen Schalter unter `?debug`, werden auf dem Laptop gemessen und im Ausroll-Pull-Request
  samt Schalter und altem Weg restlos entfernt (E3).

## 7 Feste Ausnahmen

Weder Palette noch Stilfilter verändern: Schilder, Markierungen, Ampeln, Lichter, Displays, Navi, Karte und HUD; Elsa
in Königsblau; den Plüschmann (schwarze Cap, schwarzes Shirt, weißes LIVE-Logo); den schwarzen Tesla; das Pflaster am
Brunnenplatz; Bilder aus dem Wissensarchiv und die Zeichnung der Kofferraum-Kamera.

## 8 Budget und Messung

- Die Grenzen der Welt-Probe (`GRENZEN` in `tools/welt-probe.mjs`) liegen seit P10 knapp über dem erreichten Stand.
  Wer die Welt mit Absicht reicher macht, hebt sie im selben Pull Request an und sagt, warum.
- Der neue Maßstab ist Full HD mit 1920 × 1080 tatsächlich gerenderten Pixeln. Für den Vergleich auf dem
  Adreno X1-85 die Stufe „Mittel“ und Pixelfaktor 1 verwenden und die Größe des Zeichenpuffers prüfen.
  Die automatische Auflösung wird gesondert beurteilt. Bei gleicher Szene und Kamera Tag, Dämmerung und Nacht
  vergleichen, auch mit Regen und im Cockpit mit Spiegeln und Facecam. Die Tageswerte für Schwarzanteil und
  Sättigung gelten für Tagesaufnahmen. Nachts zählen insbesondere Fahrbahn, Schilder, Rücklichter und Navi.
- Frühere Messungen auf dem Laptop des Besitzers (Adreno X1-85) liefen mit 1024 × 768. Jedes Paket der
  Ausbaustufe wurde dort gegen den Stand nach Stufe 2 gemessen, die laufende Bilanz durfte an keiner Messstelle über
  null steigen. Am knappsten ist das Cockpit bei km 0,8 (Puffer −0,10 ms). Gemessen wird die GPU-Zeit je Bild
  (Zeitabfrage, Median über 60 Bilder) an festen Stellen, alt gegen neu möglichst in derselben Seite, weil die
  Streuung zwischen zwei Ladevorgängen größer ist als die Wirkung eines Pakets. Keine Probe der CI sieht diese Zeit.
- Auch der Prozessor zahlt für jeden Zeichenaufruf. Was three.js dabei umsonst tut, nimmt ihm `src/world/sparsam.js` ab:
  leere Netze und die Suche nach dem Programm, wenn ein Material an verschiedenen Arten von Netzen hängt. Durchsichtiges
  mit zwei Seiten bekommt `forceSinglePass: true`, sonst zeichnet three.js es in jedem Bild zweimal. Die Welt-Probe zählt
  beides.
- Jeder Pull Request zeigt den Bilderbogen gegen main mit den Stil-Kennzahlen (`tools/lib/stilmass.mjs`). Ziele:
  Median der Außenansichten bei Sonne L 0,64 bis 0,72, fast Schwarz im Cockpit höchstens 3 % (Regen 6 %), sehr Sattes
  höchstens 4 %, Wiese C 0,09 bis 0,11 bei 122 bis 128°.

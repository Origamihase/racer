# Prüfen: was welchen Fehler abfängt

Vier Audits (22.11., 23.11., 28.11. und 05.12.2026), die Testfahrten des Eigentümers und die Glitch-Suche vom 29.11.2026 haben
Fehler gefunden, die vorher durch alle Prüfungen liefen. Diese Seite ordnet sie nach Art und sagt, welche Prüfung eine
solche Art heute von selbst findet – und ehrlich auch, welche nicht.

**Die Regel:** Jeder Fehler, der gefunden wird, bekommt mit seiner Korrektur eine Prüfung, die ihn künftig von selbst
findet. Am besten eine, die die ganze Art trifft und nicht nur die eine Stelle. Geht das nicht, steht hier, warum.

## Die Stufen

| Befehl | Was läuft | Dauer in der CI (08.12.2026) | In der CI |
| --- | --- | --- | --- |
| `npm test` | alle Prüfstände ohne Grafik (`tools/*-test.mjs`), parallel | rund 9 Minuten | Job „Build und Prüfstände“ |
| `npm run smoke` | das gebaute Spiel startet in Chromium, fährt, pausiert, verliert den Grafik-Kontext | 2 Minuten | Job „Browser-Probe“ |
| `npm run fangboden` | die Fangböden unter den engen Kurven im Browser: gleich der Rechnung in Node, füllen nur Himmel | 1 Minute | Job „Browser-Probe“ (bis 08.12.2026 in der Welt-Probe) |
| `npm run dauerfahrt` | 8 Spielminuten am Stück mit Autopilot, die Hälfte im Regen: kein Fehler, das Bild steht nie, nichts wächst | rund 14 Minuten (lokal 2) | Job „Dauerfahrt“ |
| `npm run klick` | das gebaute Spiel wie ein Mensch bedienen: jeder Knopf in Titel, Pause und Abspann, jeder Regler, Shop, Karte antippen, Startort wählen, jede Taste, Touch im Handyformat | rund 4½ Minuten | Job „Klick-Probe“ |
| `npm run safari` | das gebaute Spiel in WebKit, der Technik von Safari, am Rechner und als iPhone: Losfahren, Fahren, Pause und Weiter, jeder Touch-Knopf | rund 2 Minuten | Job „Safari-Probe“ (kein Pflicht-Check) |
| `npm run welt` | die feste Rundfahrt in Chromium, an jedem Halt Prüfungen am Bild der Welt | rund 10 Minuten, im Pull Request mit dem Bilderbogen 15 bis 20 | Job „Welt-Probe“ |
| Bilderbogen | dieselbe Rundfahrt mit dem Stand von `main`, Halt für Halt verglichen | läuft neben der Welt-Probe | Job „Welt-Probe“, nur in Pull Requests |
| `npm run welt -- --facecam` | dieselbe Rundfahrt noch einmal, nur gezählt: Dreiecke und Zeichenaufrufe des Cockpit-Bilds mit Facecam und Seitenfenster, als Meldung ohne Grenze | lokal rund 2 Minuten | Job „Browser-Probe“ (seit 10.12.2026) |
| `npm run ruettel` | alle Prüfstände noch einmal, der Zufall um 1, 2 und 3 Würfe verschoben (siehe „Zufall“) | dreimal `npm test`, in der CI parallel | Workflow „Rüttel-Probe“, jede Nacht, kein Pflicht-Check |

Nur wenn Prüfstände, Browser-Probe, Dauerfahrt, Klick-Probe und Welt-Probe auf `main` grün sind, geht das Spiel live.
Die Safari-Probe hält das nicht auf: Sie ist neu, und WebKit unter Linux ist nicht genau Safari. Bleibt sie eine Weile
verlässlich grün, kann sie unter Settings → Branches zu den Pflicht-Checks.

Die Prüfstände laufen in der Reihenfolge von `ZUERST` in `tools/pruefstaende.mjs`, die langsamsten zuerst, damit
kein langer am Ende allein läuft. Braucht einer über 45 Sekunden und steht weit hinten, sagt der Lauf es mit einem
Hinweis („Reihenfolge der Prüfstände“).

## Fehlerarten und ihre Prüfung

| Art | Beispiele aus Audits und Glitch-Suche | Fängt heute ab |
| --- | --- | --- |
| Gerade Bauteile in der gebogenen Welt | Brücken über Flüsse standen in der Kurve neben ihrer Straße; Wasser ragte aus der Böschung | Welt-Probe, „Stützpunkte“ (`tools/lib/stuetzpunkte.mjs`): misst an jedem Halt für jede Kante jedes gebogenen Netzes, wie weit sie nach dem Biegen neben ihrer Kurve liegt. Am Stand vor der Glitch-Suche schlägt sie an beiden Kurvenbrücken der Rundfahrt an. |
| Etwas sieht anders aus als vorher, ohne dass es jemand wollte | Bankette mit fremdem Grünton an Rampen, Dunst nach hinten, Schattenstreifen auf Wänden, Bänke im Blumenkübel, Haus im Damm der Überführung | Bilderbogen: zeigt jeden Halt der Rundfahrt, der anders aussieht als auf `main` (vier Ansichten: Cockpit mit Rückspiegel, Drohne, Blick zurück, von oben). Er urteilt nicht, er zeigt, wo jemand hinsehen muss. |
| Der Stil driftet: zu hell, zugelaufenes Schwarz, zu satt, Kunstrasen-Grün | Analyse „Stylized 3D“, Phase 1 (09.12.2026): Außenansichten im Median bei L 0,73 bis 0,79, im Regen fast ein Fünftel des Cockpits schwarz, das Wiesengrün des Bodens (C 0,156) bedeckt bis zu 69 % des Bilds | Bilderbogen, Stil-Kennzahlen (`tools/lib/stilmass.mjs`): Helligkeit, fast Schwarz, sehr Sattes, Wiesengrün und Körnung je Ansicht, `main` gegen den Pull Request, dazu der Regenhalt der Rundfahrt. Sie urteilen nicht; die Ziele stehen im Styleguide und in `ZIEL`. Farbinventur (`npm run farbinventur`): Farbwerte im Quelltext, wie viele aus der Palette. `stil-test` (Paket P2): die Zielpalette hält die Regeln des Styleguides (große Flächen höchstens C 0,15, Laubkronen kühler und dunkler als die Wiese, Fensterrahmen mindestens 0,06 heller als jede Wandfarbe, Signalfarben unverändert), und der Stilfilter (`src/world/kit/stil.js`) ändert weder die Palette noch, was aus ihr abgetönt ist, noch Lichter, Baustellenzeug und das Brunnenplatz-Pflaster. Seit Paket P3 hält er auch die Materialklassen von `W` (`src/curve.js`) fest: Metall über 0,3 nur mit `glanz: true`, Glas nicht dunkler als L 0,35. `tonwerte-test` (Nachjustierung nach Stufe 1, Grauschleier): Der Look der Welt (`src/fx/tonwerte.js`) sitzt überall, wo das Weltbild gezeigt wird (Komposition, Tropfen, Spiegel, Live-Display, Rückfahrkamera), das Cockpit bleibt bei AgX 1,2, und Tiefen, Spitzlichter, Schild- und Himmelsblau werden nicht wieder grau, ohne dass das Wiesengrün der Palette (`PAL.grass[1]`) über C 0,11 steigt. `dunst-test` (Paket P6, Dunst und Nebel): Dunst und Nebel haben die Farbe des Himmels am Horizont (L 0,86 bis 0,88, ein kaum buntes Blau, höchstens 0,03 heller als das Blau darüber: kein weißer Streifen unter den Hügeln), der Nebel nach vorn beginnt bei 450 m und ist bei 1.550 m dicht, rückwärts setzt er ab 40 m sacht ein und ist vor dem Ende der Welt dicht (Shader und `backFog` rechnen dasselbe), ferne Hügelketten haben mehr Dunst als nahe, der Boden der Umgebungskarte ist neutral warm und so hell wie früher. |
| Die Welt wird je Bild teurer | Audit 1: Welt bis zu dreimal je Bild gezeichnet; Audit 2: Wahrzeichen, Verkehr | Welt-Probe, „Last“: Dreiecke und Zeichenaufrufe je Bild mit festen Grenzen (`GRENZEN` in `tools/welt-probe.mjs`). Die Zahlen hängen nicht vom Rechner ab. Dazu als Meldung ohne Grenze das Cockpit-Bild mit Facecam und Seitenfenster: Im kleinen Fenster der Probe hat die Facecam keinen Platz, die Last mit Grenze zählt sie deshalb nie mit; beim Spielen ist jedes zweite oder dritte Bild so eins. Die Meldung ist ein eigener Lauf (`npm run welt -- --facecam`, in der CI neben der Browser-Probe, die Zeile steht in der Zusammenfassung des Laufs), damit Bilder, Last und Bestand der Probe genau dieselbe Messung bleiben: Das Bild mit Facecam lädt Geometrien und Texturen, die die Rundfahrt sonst nicht oder erst später braucht. |
| Ein Durchgang lässt weg oder vergröbert, was man sehen würde | Bäume, Büsche und Häuser am Rand zeichnet jeder Durchgang nur in den Reihen, die seine Kamera sehen kann (`src/world/rowcull.js`), und seit Paket B1 der Ausbaustufe „Stylized 3D“ (10.12.2026) je nach Abstand in einer von drei Formen. Beim Bau gefunden: Der Abstand einer Reihe war zum Viereck ihrer gebogenen Ecken gemessen und lag in Kurven bis 23 m über dem wahren, Reihen wären zu früh grob geworden. Und: Die Schwellen waren für Pflanzen in der Größe ihrer Geometrie eingestellt, in der Welt stehen sie im Mittel 1,4-mal und bis 2,1-mal so groß; ein großer, frei stehender Baum war ab 300 m sichtbar kantig. Seitdem wechselt eine Reihe um den Maßstab ihrer größten Pflanze später. Und: Die Bereiche der feineren Formen waren nur aus den Reihen gebildet, die die Kamera sieht. In einer Schleife der Autobahn (Halt 18 der Rundfahrt), wo die Bahn dem Auge von vorn wieder näher kommt, fiel ein Bereich zusammen, sobald seine letzte Reihe aus dem Bild wanderte, und baute sich mit der nächsten wieder auf: Ferne Reihen wechselten mehrmals in der Sekunde zwischen Mittel- und Fernform. Seitdem hängt die Form einer Reihe nur am Ort des Auges, nicht an seinem Blick. Und, erst nach dem Merge auf dem Laptop gemessen, an dem die Bildzeit zählt (Adreno X1-85, Direct3D 11): Die Schattenkarte der Sonne, in B1 mit gröberen Formen und ohne die Reihen hinter ihrem Kasten gebaut, machte das Bild mit Cockpit an einer Stelle der Autobahn 0,2 bis 1,5 ms langsamer statt schneller. Der Treiber braucht für die Karte je nach Inhalt eine von zwei Zeiten, und mit weniger Inhalt (115.841 statt 164.288 Dreiecke) fiel sie dort in die längere; wonach er entscheidet, ist nicht geklärt. Die Dreiecke je Bild, die die Welt-Probe zählt, waren dabei gesunken: Keine Probe der CI sieht so etwas. Seitdem zeichnet die Karte der Sonne ihre Reihen wieder genau wie vor B1, und was eine Schattenkarte zeichnet, wird nach jeder Änderung auf dem Laptop nachgemessen | `reihen-test`: Kein Eckpunkt einer weggelassenen Instanz liegt im Sichtkörper (erdachte und echte Bahnen, alle Kameras des Spiels); jede Instanz der sichtbaren Reihen wird genau einmal gezeichnet, keine in gröberer Form näher am Auge, als ihre Schwelle erlaubt (die Schwelle mal ihrem eigenen Maßstab, aus ihrer Lage im Netz gelesen), und jede Reihe führt genau den Maßstab ihrer größten Pflanze; kein Ausschnitt des Bilds ändert die Form einer Reihe (jeder Ausschnitt von 16 Reihen, auch mit großen Pflanzen außerhalb); der gerechnete Abstand einer Reihe gegen die wahre gebogene Welt; die Schattenkarte der Sonne zeichnet von jedem Netz genau die Instanzen in der Nahform, die sie vor Paket B1 zeichnete (im Prüfstand nachgerechnet: von der ersten Instanz bis zur letzten Reihe, die ihre Kamera sieht; bis Paket B2 gegen den Prüfschalter „wie vor Paket B1“ verglichen, der mit ihm entfiel, die Zahlen beider Wege waren gleich). `formen-test`: Mittel- und Fernform decken dieselbe Fläche und sind gleich hell und gleich farbig wie die Nahform (12 Richtungen, 6 Sonnenstände, 2 Blickhöhen), die Nahform ist Bit für Bit die alte. |
| Der Wechsel zwischen feiner und grober Form fällt auf | Paket B2 der Ausbaustufe „Stylized 3D“ (11.12.2026): Weiter als 200 m vom Auge zeichnet sich ein Fahrzeug des Verkehrs als ein einziges grobes Netz (`src/models/fernform.js`). Beim Bau gefunden: Mit den Normalen der groben Flächen selbst lag das Licht anders auf Blech und Scheiben als bei der Nahform; seitdem trägt jede Zelle der Haut Normalen, die an die wahre Fläche angepasst sind. Und: Querschnitte mit Ecken auf der wahren Kurve schneiden jede Rundung ab, der Karosserie fehlten 2,7 % ihres Querschnitts; seitdem liegen die Ecken so weit außen, dass die Fläche stimmt. Und: Eine Fläche, die man nur aus einer Richtung sieht, fehlte (die Stirn des Rahmens unter dem Auflieger); von vorn links schien zwischen Zugmaschine und Plane der Hintergrund durch. Und: Auch was kleiner ist als ein Bildpunkt, zählt im Bild. Am fertigen Stand nachgemessen, indem je eine Nachbesserung wieder fehlte (größter Bildpunkt, von 255): die Räder des Sattelzugs als Achtecke statt Zwölfecke schräg von hinten 61 statt 19, der Aufbau des Transporters mit nur zwei Querschnitten von hinten 64 statt 15, das Kennzeichen als eine Fläche ohne sein blaues Feld 46 statt 32,5. Und, in der Ferne: Verkehr steht bis rund 1.300 m voraus in der Welt, und die Tiefe des Bilds löst dort nur noch 40 cm auf (auf 200 m 1 cm). Flächen, die dichter hintereinander liegen (die Seitenfenster des Sattelzugs vor seiner Wand, die Dachkappe über der Scheibe, die Scheiben der Räder vor dem Blech), trennt sie nicht mehr, und welche man sieht, hängt an der Rundung der Grafikkarte. Seitdem trägt jede Ecke der Fernform eine Lage, nach der das Material sie in der Tiefe zum Auge rückt; im ungünstigsten Fall gerechnet läge das Bild des Sattelzugs ohne sie auf 500 m bis 162 von 255 daneben, mit ihnen 18. Und, an der Nahform selbst: Ihre aufgesetzten Teile (Lippen, Leuchten, Grill, Kennzeichen) liegen so knapp über dem Lack, dass die Tiefe des Bilds sie ab rund 130 m nicht mehr trennt. Auf 200 m war bei weißem Lack die dunkle Lippe des Stoßfängers hell, und dem Sattelzug fehlte der Grill; der Wechsel zur Fernform wäre von hinten und von vorn zu sehen gewesen (weißer Lack, neun Typen, 200 m: von hinten 37 Bildpunkte über 32 statt keinem, von vorn 71 statt 5). Seitdem tragen diese Teile einen Tiefenversatz wie Schilder und Markierungen. Die Scheiben tragen keinen: Vier Stufen zurück lag das Bild von Transporter und Wohnmobil von vorn weiter von der gebauten Form weg als auf main (`fernverkehr-mess --glas 4`). Und am Messwerkzeug: Es mittelte zuerst die fertigen Farben des Bildschirms. Das Spiel glättet seine Kanten aber im linearen Licht der Welt, wo ein schmales Glanzlicht viel schwerer wiegt als sein Anteil an der Fläche; seitdem mittelt das Werkzeug dort und schickt das Ergebnis durch die Bildkomposition des Spiels. Und an der Probe selbst: An den Halten der Rundfahrt steht der Verkehr nach jedem Sprung weit voraus, ein nahes Fahrzeug oder ein Wechsel der Form kam dort nie ins Bild. Und beim Laden: Das Shader-Programm der Fernform entstand erst beim ersten Fahrzeug jenseits der Schwelle, mitten in der Fahrt (ein Ruckler, gefunden von der Browser-Probe); seitdem übersetzt `src/main/aufwaermen.js` es beim Laden an einem Muster (`fernMuster`) | `fernverkehr-test` ohne Grafik: jede Fernform gegen ihre Nahform aus acht Richtungen und zwei Blickhöhen in Feldern von 20 cm (ein Bildpunkt auf 200 m), mit sieben falschen Formen als Gegenprobe; keine Haut weicht zwischen zwei Querschnitten mehr als 2,5 cm von der wahren Fläche ab; das Bild jeder Fernform auf 300, 500 und 1.300 m mit grober Tiefe gegen das mit genauer, in beiden ungünstigen Fällen der Rundung, mit acht Gegenproben ohne je eine Gruppe von Lagen; Lichter, Farben, Rauheit, das blaue Feld des Kennzeichens und der Tiefenversatz der Nahform; Schwelle, Band, Zoom, frisch eingesetzte Fahrzeuge, Sonderfahrzeuge; der echte Verkehr beider Klassen; der Bau zieht so viele Zufallszahlen wie zuvor; das Muster zum Vorwärmen hat dieselben Attribute und dasselbe Material wie die Fernformen (die Browser-Probe fällt durch, wenn ein Programm erst in der Fahrt entsteht). Welt-Probe, „Verkehr in der Ferne“: Nach jedem Bild der Rundfahrt trägt jedes Fahrzeug die Form seines Abstands zum Auge, und in einer gebauten Lage (acht Fahrzeuge vor und hinter dem Auge, eins davon wandert durch das Band und zurück, dazu ein Wagen des Gegenverkehrs und ein Begleitfahrzeug ohne Fernform) wechselt sie, wie sie soll. Von Hand, nicht in der CI (sieben bis zehn Minuten je Lauf): `node tools/fernverkehr-mess.mjs` misst Nah- gegen Fernform am gebauten Spiel im wahren Bildmaßstab, auch im Regen, mit Bremslicht, in jeder Lackfarbe und mit `--ohne-versatz` gegen die Nahform von früher; mit `--tiefe` die Fernform auf 300 bis 800 m gegen sich selbst mit hundertmal feinerer Tiefe. Stand am 11.12.2026 (neun Typen, zehn Blicke, 200 m; Chromium ohne Grafikkarte): im Mittel 3,0 von 255 daneben bei weißem Lack, 3,3 bei dunklem, 3,5 bei rotem; mit `--tiefe` auf 300 bis 800 m höchstens 9, in einem Bau ohne Lagen bis 41. Was bleibt und was keine der drei abfängt (größter Bildpunkt der Tabellen): das Glanzlicht der Sonne auf den runden Kanten der Scheiben der Nahform, das die Fernform nur zum Teil zeigt (Kombi schräg von hinten 123); Räder im schrägen Blick, die Fernform hat keinen Radlauf (Wohnmobil 66); der Umriss stimmt auf 2 cm, an harten Kanten gibt das einzelne Bildpunkte (Dach des Fahrerhauses des Sattelzugs bei dunklem Lack 44); die Fernform hat keinen Bodenschatten (unter dem Sattelzug aus der Außenkamera 32,5, im Regen 40); und an der Nahform selbst das Flimmern der Felgen ab rund 140 m (Felge und Reifen liegen in einem Netz, ein Versatz trennt sie nicht; von der Seite auf 200 m bis 58). Das letzte bleibt bis zum Umbau der Autos (Pakete B6 und B7). |
| Etwas bleibt je Ort oder Abschnitt liegen | Audit 2: Geometrie der Fangruppe nie entsorgt, Baustein-Cache wächst; Audit 3: Shader erst unterwegs übersetzt | Welt-Probe, „Bestand“: Geometrien, Texturen und neue Shader-Programme über sieben Orte und 70 km. Ohne Grafik: Dauerlauf (Listen, Maps und Sets im Zustand des Spiels wachsen nicht ohne Ende). |
| Einblendung in der Bildmitte oder über einem anderen Teil | Regel des Eigentümers vom 19.11., am 09.12. bekräftigt („Während der Fahrt soll nichts in die Bildschirmmitte.“); Audit 2: Verkehr taucht mitten im Bild auf | Welt-Probe, „Freie Sicht“: `tools/sicht-check.js` löst jede Einblendung aus und misst ihren Kasten, im Cockpit und in der Drohnensicht, in sechs Fenstergrößen von 1920 × 1080 bis 667 × 375 (`GROESSEN`), in einer schmalen und einer breiten Schrift (Liberation Sans, DejaVu Sans), damit das Ergebnis nicht von den Schriften des Rechners abhängt. Ausnahmen nur mit Namen: die gekauften Abdeckungen und die Bauchbinde von BrunnenTV, das im Stand läuft. Die Liste „bekannter Abweichungen“ ist seit dem 09.12. weg; die vier Fenstergrößen dazu fanden noch mehr (oberer Streifen, lange Untertitel, Info-Feld, Funkloch-Text). |
| Zustand kippt nach langer Zeit | Audit 3: Live-Memes brachen den Simulator ab; Audit 2: Bußgeld schrieb im Minus Geld gut, gefahrener Weg wurde zur Geraden | `dauerlauf-test`: zwölf Streams zu je einer Stunde, vier Fahrertypen, voller und leerer Shop, Guthaben im Minus; nach jeder Spielsekunde: kein NaN im Zustand, kein kaputter Text, kein Softlock, kein Wachstum ohne Ende, der Abspann geht auf. |
| Text bricht eine Regel des Eigentümers | „Malte“ statt „Walte“, „Herzinfarkt-TV“, „Plüschtier“, echte Marken | `regeln-test`: jede Zeichenkette jeder Datei unter `src/` gegen die Regeln (mit Datum und Grund in der Datei). Eine neue Datei mit Texten zählt von selbst mit. |
| Text mit leerem Platzhalter | Audit 2: `fillTemplate` füllt Lücken still | `regeln-test` (im Quelltext) und `dauerlauf-test` (in allem, was ein Stream wirklich sagt und schreibt) |
| Navi und Welt passen nicht zusammen | Blitzer nach der Ausfahrt noch scharf, Brücke nur auf der Karte | `bruecken-test`, `fluesse-test`, `ufer-test`, `anschluss-test`, `journey-test`, `radar-test` (gab es schon) |
| Ein Prüfstand läuft gar nicht mit | ein neuer `-test.mjs` fehlt in der Liste; zwei Pull Requests ändern dieselbe Zeile der Liste | `tools/pruefstaende.mjs` findet jeden `tools/*-test.mjs` von selbst. Ein Prüfstand, der hängt, wird nach 15 Minuten mit Namen abgebrochen. |
| Etwas, das sich bewegen sollte, steht still | Testfahrt 01.12.: Passanten mitten im Schritt eingefroren | `gehende-test`: keine Figur in Schritthaltung steht still in einem Ortsplan (alle 426 Orte, drei Größen); jeder Gehende hat einen freien Weg auf dem Gehweg, bewegt sich über die Zeit in beide Richtungen, bleibt mal stehen, und sein Fuß am Boden rutscht nicht. |
| Fehler, die nur im Regen oder erst nach Minuten auftreten | Audit 4: Im Regen warf die Planung der Äcker in jedem Bild einen Fehler, das Bild stand still (`scenery.wet` war Wasser-Abfrage und Nässe zugleich) | Dauerfahrt (`tools/dauerfahrt.mjs`) im Browser; ohne Grafik `xxl-test` (Äcker bei Nässe) |
| Ein Prüfstand läuft jedes Mal anders | Audit 4: Game.start säte Gags, Memes und Stammgäste aus der echten Uhrzeit, der Monat entschied über gefrorene Brunnen; geld-test fiel ab und zu zufällig durch | `pruefuhr-test`: jedes `new Game` in `tools/` bekommt die feste Uhr aus `tools/lib/pruefuhr.mjs` |
| Ein Prüfstand ist nur mit Glück grün | CI-Prüfung 08.12.: 11 von 25 roten Läufen seit 25.11. waren Fehlalarme. Eine fremde Änderung würfelte irgendwo einmal mehr, und startorte, geld, lava, journey, testlauf5 … fielen durch, obwohl das Spiel stimmte | Rüttel-Probe (`npm run ruettel`, jede Nacht): verschiebt den Zufall jedes Prüfstands und meldet, wer dann durchfällt. Sie fand dabei echte Fehler im Spiel: Die gekaufte Hymne verfiel ungesprochen, OMI strich einen knappen Ladestopp alle fünf Sekunden und der Wagen fuhr leer, das Lob der Serie ging meist unter. |
| Eine Anzeige fehlt nur im echten Spiel | Audit 4: Die Prüfstände geben dem Spiel Attrappen mit allen Anzeigen, die Fassade in `src/main.js` hatte `studioDurchsage` nicht; jedes Streamende ohne neues Gebot brach im Browser mit einem Fehler ab | `uifassade-test`: jede Anzeige, die `src/game` über `ui.` ruft, steht in `uiFacade` |
| Ruckler, weil ein Programm erst unterwegs übersetzt wird | Audit 4: Die Innenraumleuchte verschwand mit dem ausgeblendeten Wagen (Spiegel, Seitenfenster), für three.js eine Lichtquelle weniger und für jedes Material ein zweites Programm; dazu Schattenwerfer, die erst unterwegs kamen, und der Würfel des Umgebungsbilds bei jedem Wetterwechsel | Welt-Probe: Shader-Programme unterwegs (Grenze 2, gemessen 0) |
| Ein Knopf, ein Menü oder die Karte wirft beim Bedienen | Audit 5: Ein Feld `this.pick` (Startort wählen, PR #148) überdeckte die Methode `pick(x, y)` der Karte; jedes Antippen der Titelkarte warf, und alle Prüfungen waren grün, weil keine je etwas anklickte | Klick-Probe (`tools/klick-probe.mjs`): findet neue Knöpfe von selbst, schlägt am Stand vor der Korrektur (7dc142c) beim ersten Antippen der Karte an. Ohne Browser: ESLint-Regel `racer/keine-feld-methode` (`tools/eslint/`) für jede Klasse und `klassen-test` für Game mit seinen Teilen (über Dateien hinweg). TypeScript (`checkJs`) und ESLint von Haus aus melden diese Art nicht. Verwandt: ESLint `no-shadow` in `src/` (ein innerer Name verdeckt einen äußeren gleichen Namens). |
| Etwas klappt nur in Chromium oder nur quer | CI-Prüfung 08.12.: Keine Prüfung lief außerhalb von Chromium, das Handy nur quer. Am Handy hochkant lag im Pausenmenü „Karte“ genau unter ⏸; der Klick, den der Browser nach dem Antippen nachschickt, traf sie, und jedes ⏸ öffnete die Karte | Safari-Probe (`tools/safari-probe.mjs`): WebKit am Rechner und als iPhone 15 hochkant, ⏸ muss die Pause öffnen. Am Stand vor der Korrektur rot, in WebKit und im Handy-Chromium. |
| Die Seite wirft einen Fehler | Audit 3: kein Fehlerkasten | Browser-Probe und Welt-Probe sammeln jeden Fehler der Seite; die Welt-Probe über alle Straßenarten statt nur am Start. |

## Was keine Prüfung von selbst findet

Fehler an der Form eines Modells, die nur ein Mensch als falsch erkennt: der helle Schlitz im Radhaus, die volle
Platte am eisernen Balkon, eine Laternenscheibe mit dem Rücken nach außen. Für sie gilt: Der Bilderbogen zeigt, **dass**
sich das Bild an einem Halt geändert hat, aber nicht, ob es vorher schon falsch war. Ein Versuch, Flächen zu zählen,
die man von hinten sieht, schlug in jedem Ort hundertfach an (Markisen, Dachkanten, Schilder sind mit Absicht offen)
und ist deshalb nicht dabei. Eine Glitch-Suche mit Augen bleibt sinnvoll; mit `tools/lib/spielseite.mjs` und
`tools/lib/rundfahrt.mjs` liegt das Werkzeug dafür jetzt im Repo, statt nach jeder Suche verloren zu gehen.

## Neue Knöpfe und Menüs

Wer einen Knopf, ein Menü, einen Regler oder eine neue Geste auf der Karte einbaut, lässt vor dem Pull Request
`npm run klick` laufen. Die Probe findet Knöpfe mit `data-action` in den Menüs von selbst. Was sie nicht von selbst
erreicht (ein Knopf, der erst unter einer Bedingung erscheint, wie „Nächsten Stream hier starten“ nur bei besuchten
Orten), bekommt im selben Pull Request einen eigenen Schritt in `tools/klick-probe.mjs`. Knöpfe, die den Zustand
wechseln (Losfahren, Weiter, Neu starten, Hauptmenü, Stream beenden), drückt der Ablauf der Probe einzeln; ein neuer
solcher Knopf kommt in `ZUSTAND` und in den Ablauf.

## Einen Prüfstand anlegen

- Ohne Grafik: eine Datei `tools/<name>-test.mjs`, die mit Exit 1 endet, wenn etwas nicht stimmt. Sie läuft bei
  `npm test` von selbst mit. Am Ende eine Gegenprobe einbauen: Die Regel muss an einem Beispiel anschlagen, sonst
  bleibt ein Tippfehler im Muster für immer grün.
- Mit Bild: `oeffne()` aus `tools/lib/spielseite.mjs` lädt das Spiel wiederholbar (fester Zufall, stehende Uhr),
  `rundfahrt()` aus `tools/lib/rundfahrt.mjs` hält an jeder Art von Stelle. Eine neue Prüfung am Bild kommt als
  weiterer Schritt in `tools/welt-probe.mjs`.
- Vor dem Einbau am alten Stand beweisen: den Stand vor der Korrektur bauen (`git worktree add ../alt <commit>`,
  dort `node build.mjs`) und `npm run welt -- --docs ../alt/docs` laufen lassen. Die neue Prüfung muss dort rot sein.

## Zufall

Die Prüfstände spielen ganze Streams mit festem Keim (`Math.random = mulberry32(seed)`). Alle Würfel des Spiels ziehen
aus dieser einen Zahlenfolge: Würfelt eine neue Funktion irgendwo einmal mehr, verläuft jeder Stream danach anders.
Ein Prüfstand darf deshalb nie verlangen, was nur mit einem bestimmten Keim stimmt. Statt eines Keims, der zufällig
passt:

- **Die Lage bauen, statt sie zu suchen.** Was geprüft werden soll, direkt herstellen (den Wagen vor den Blitzer
  setzen, das Gebot selbst abgeben), statt unter vielen Keimen einen zu suchen, bei dem es vorkommt.
- **Regeln je Lauf, Häufigkeiten über viele.** Was immer gelten muss (keine Durchsage in BrunnenTV hinein), gilt in
  jedem Stream. Was nur meistens gilt (wie oft, wie lange, wie viele), zählt über viele Streams mit eigenen Keimen,
  mit Abstand zur Grenze. Die Grenze steht mit dem gemessenen Bereich im Kommentar.
- **Messen, was das Spiel tut, nicht was nebenbei passiert.** Etwa die Raid-Uhr ohne Funklöcher (geld), nicht die
  Uhrzeit des Streams.

Fällt ein Prüfstand in der Rüttel-Probe durch: im Protokoll nachsehen, ob er einen Fehler im Spiel gefunden hat (dann
den beheben, wie jeden anderen) oder nur Glück brauchte (dann den Prüfstand nach den Punkten oben umbauen). Lokal:
`npm run ruettel -- 2 geld` (Verschiebung 2, nur `geld`); einen einzelnen Prüfstand mit
`RUETTEL=2 NODE_OPTIONS=--import=./tools/lib/ruettel.mjs node tools/geld-test.mjs`. Einen anderen Keim zu wählen,
bis er grün ist, behebt nichts: Die nächste fremde Änderung macht ihn wieder rot.

Auch three.js würfelt mit: Jedes Material, jede Geometrie und jede Textur zieht beim Bau vier Zahlen für ihre Kennung
(UUID). Legt der Aufbau der Welt ein Objekt mehr oder weniger an, fährt der Verkehr der Rundfahrt in der Welt-Probe
anders, und der Bilderbogen zeigt dann andere Autos statt der eigentlichen Änderung (Paket P3 „Stylized 3D“: Fünf
ungenutzte Materialien weniger verschoben den Verkehr der ganzen Rundfahrt, sechs Halte änderten sich nur dadurch, und
Last und Bestand der Welt-Probe wichen ab). Solches Aufräumen gehört in einen Pull Request, der die Bilder ohnehin
ändert, oder in seine Beschreibung.

Was zu den bisherigen Bauteilen dazukommt und am Verlauf einer Fahrt nichts ändern soll, entsteht in
`ohneWurf(() => …)` (`src/util.js`): Darin ziehen three.js und alles andere aus einer eigenen Zahlenfolge. So gebaut
sind die Mittel- und Fernformen der Pflanzen (Paket B1 der Ausbaustufe „Stylized 3D“) und die Fernformen des Verkehrs
(Paket B2); `formen-test` und `fernverkehr-test` zählen nach, dass ihr Bau so viele Zahlen aus `Math.random` zieht
wie zuvor. Die Rüttel-Probe verschiebt dabei jeden Würfel nur einmal: Was `ohneWurf` danach zurückstellt, ist derselbe
Würfel (bis 11.12.2026 verschob sie ihn bei jedem Zurückstellen neu, und beide Prüfstände fielen in jeder Verschiebung
durch). Für Dinge, die das Spiel würfeln soll, ist `ohneWurf` nicht gedacht.

## Grenzen anheben

Wer die Welt mit Absicht reicher macht (mehr Dreiecke, mehr Texturen), hebt die Zahl in `GRENZEN` im selben Pull
Request an und schreibt in die Beschreibung, warum. Die gemessenen Werte stehen am Ende jedes Laufs der Welt-Probe.

## Den Bilderbogen lesen

In der Zusammenfassung des CI-Laufs steht eine Tabelle der Halte, die anders aussehen als auf `main`. Im Artefakt
„bilderbogen“ liegt je Halt ein Streifen: oben `main`, in der Mitte der neue Stand, unten der Unterschied in Magenta.
Lokal: `npm run welt -- --bilder a` auf dem einen Stand, `--bilder b` auf dem anderen, dann
`npm run bilderbogen -- a b bogen`.

Unter der Tabelle stehen die Stil-Kennzahlen (seit dem 09.12.2026, Paket P0 des Umbaus zu „Stylized 3D“): je Ansicht
über alle Halte, die beide Läufe haben, der Wert von `main` und, wenn er sich ändert, der neue dahinter. Gemessen wird
im Farbraum OKLab mit denselben Formeln wie in der Analyse der Phase 1 (Helligkeit L von 0 bis 1, Buntheit C): Median
und 95. Perzentil der Helligkeit, fast schwarz (L unter 0,25), sehr satt (C über 0,15), mittlere Buntheit, Wiesengrün
(Farbton 110 bis 160° bei C über 0,06) mit Buntheit und Farbton, Körnung (mittlerer Laplace der Helligkeit × 100). Der
Regenhalt am Ende der Rundfahrt (`regen-1`) steht für sich. Aufgeklappt: dieselben Zahlen je Halt; im Artefakt als
`bogen/kennzahlen.json`. Beide Stände fahren auf demselben Rechner; zwischen zwei Rechnern weichen die Zahlen in der
letzten Stelle ab (Körnung im Cockpit lokal 5,21, in der CI 5,20). Sie hängen von der Bildgröße ab: Die Halte sind
640 × 360 Pixel je Ansicht, die Bilder der Phase 1 waren 1600 × 900. Ein Umbau der Farben verschiebt viele Pixel nur um
wenige Stufen, unter der Schwelle von 48, ab der ein Pixel als geändert gilt: Dann meldet die Tabelle oben kaum Halte,
und erst die Kennzahlen zeigen, wohin sich das Bild bewegt hat.

`npm run farbinventur` zählt die Farbwerte im Quelltext von Welt, Modellen und Cockpit (0xRRGGBB und '#rrggbb'): wie
viele fast schwarz, fast weiß oder sehr satt sind, wie viele genau einen Wert der Palette (`src/world/kit/palette.js`)
treffen, und in welchen Dateien sich die Ausreißer sammeln.

# Mini Adam – Navi ferngesteuert BrunnenTV XXL

*Live-Eskalationen immer woanders!*

Ein liebevolles, leicht verrücktes 3D-Fahrspiel für den Browser und ein Fan-Spiel rund um
[SkylineTV LIVE](https://skylinetv.live/wiki/index.php?title=Hauptseite).
Mini Adam (Plüsch, schwarze Cap, LIVE-Shirt, Mikrofon) sitzt am Steuer eines schwarzen
**Tesla Model 3 Long Range AWD mit 75-kWh-Akku**. Vom Supercharger in Erlensee aus (jeder weitere Stream beginnt
in einem Ort, den du schon erreicht hast, zufällig oder auf der Karte im Titel gewählt) fährst du über die echte
Karte – Autobahnen, Ausfahrten, Landstraßen und Ortsdurchfahrten –, und der Chat steuert das Navi fern: Jedes Ziel
ist der Hauptbrunnen eines echten Orts.

## Spielen

- **Online:** Nach dem Merge über GitHub Pages: <https://origamihase.github.io/racer/>
  (Pages-Quelle: „GitHub Actions“; die CI baut `main` und veröffentlicht `docs/`, sobald alle Prüfungen grün sind).
- **Lokal:** einmal `npm install && npm run build`, dann `docs/index.html` einfach im Chrome öffnen (Doppelklick
  genügt, kein Server nötig).
  Alternativ `npm run serve` und <http://localhost:8080> aufrufen.

Gebaut für aktuelle Versionen von Google Chrome (Desktop). Tastatur, Gamepad und Touch werden unterstützt. Vollbild gibt
es mit <kbd>F</kbd> oder dem Knopf „Vollbild“ (auf dem iPhone über Teilen → „Zum Home-Bildschirm“).

## Diorama im Browser

Jeder der 427 Zielorte hat mindestens ein [eigenes Wahrzeichen](plan/ORTE.md).
In Erlensee führt die Fahrt an der Wasserburg Rückingen vorbei, in Rendsburg hängt eine
Fähre unter der Eisenbahnbrücke und in Seattle steht die Space Needle zwischen Hochhäusern.

Die Landschaft hat runde Laubkronen, körnigen Asphalt und eine strukturierte Wiese. Am Straßenrand
wachsen Grasbüschel und Wiesenblumen, die sich im Wind bewegen. In den Orten
kommen Pastellfassaden, Fensterläden mit Lamellen, Sonnenkacheln und farbige Schaufenster hinzu.
Jede der 107 Gegenden hat [ihre eigenen Wälder](plan/GEGENDEN.md): Kiefern und Birken in Brandenburg, tote Fichten
und Weidenröschen im Harz, Wacholder in der Heide, Zypressen in der Toskana.
Auch [auf den Feldern](plan/GEGENDEN.md#was-auf-den-äckern-wächst) wächst, was dort zu Hause ist: Kohl in Dithmarschen,
Hopfen am hohen Draht in der Hallertau, Lavendel in der Provence. Der Mais steht über Kopf, das Korn hüfthoch.
[Auf den Weiden](plan/GEGENDEN.md#was-auf-den-weiden-steht) stehen die Tiere der Gegend, alle aus Plüsch: Schwarzbunte
in der Marsch, Heidschnucken in der Heide, Hochlandrinder in Schottland, und in Polen nisten Störche.
Und [die Dörfer am Straßenrand](plan/GEGENDEN.md#die-dörfer) sind gebaut wie dort: Reetdächer in der Marsch, Fachwerk in Hessen,
Falunrot in Schweden, Trulli in Apulien und rote Scheunen in Wisconsin. Berge, Wälder und Felder folgen auch in Übersee
echten Höhen- und Satellitendaten.
Die Tasten <kbd>V</kbd> und <kbd>F</kbd> wechseln die Perspektive und schalten das Vollbild um.
Mit <kbd>F8</kbd> erscheinen oben links die gerenderten Bilder pro Sekunde und die interne Auflösung.
Für den Full-HD-Vergleich die Grafikstufe „Mittel“ bei 1920 × 1080 gerenderten Pixeln verwenden.
„Auto“ kann die Auflösung je nach Last verringern.

## Worum geht's?

- **Tag und Nacht** folgen der Reiseuhr. Unter **Einstellungen → Bild & Stream** wählst du die Jahreszeit und die
  Startzeit des nächsten Streams. Jede volle Stunde ist möglich, voreingestellt ist 10 Uhr. Im Titel siehst du
  gleich, wie hell es wird. Während der Fahrt läuft die Uhr auch nach einer Änderung in der Pause normal weiter.
  Wann es dämmert, hängt von der Jahreszeit und der geografischen Breite ab. Nachts leuchten Scheinwerfer, Laternen und Fenster und erhellen Straße, Häuser und Brunnen um sich herum.
  Burgen und Dome stehen dann im Licht von Strahlern, und darüber stehen Mond und Sterne so, wie man sie an Heiligabend
  2026 um 18:30 Uhr über Erlensee sieht.
  Im Regen stehen Pfützen auf der Straße, in denen sich Himmel, Autos und Laternen spiegeln, und in den Fenstern der Orte
  spiegeln sich am Tag die Wolken und die Häuser gegenüber.
  Der Bildschirm schaltet automatisch auf das dunkle Farbschema.
- **BrunnenTV XXL:** Jedes Navi-Ziel ist der Hauptbrunnen eines Orts, und das Navi nennt ihn
  („Frankoniabrunnen, Würzburg“). Am Ziel hält Mini Adam neben dem Brunnen, kurbelt das Fahrerfenster herunter und
  macht mit dem Megafon BrunnenTV aus dem Auto: In jeder Folge ruft er tief und langgezogen „Schöner Brunnen!“,
  der Chat jubelt, OMI lobt den Brunnen, und die Folge kommt ins Album. Die Folge läuft bis zum Ende.
  Danach beginnt die nächste Navi-Runde.
  Jeder der 427 Orte hat seinen [eigenen Brunnen](plan/BRUNNEN.md). In Düsseldorf schlagen zwei Kinder Rad,
  in Zürich schwimmen Rosen im Becken und in Seattle springen die Strahlen aus einer Kuppel.
  Herr Schönnbrun bewertet unter anderem die Spritzhöhe, die Zahl der Strahlen und die Symmetrie des sichtbaren Brunnens.
- **Losfahren am Supercharger:** Der Stecker springt aus der Buchse, die Klappe schließt, der Tesla rollt aus dem
  Ladepark des Startorts (der Titel nennt ihn), und die Kamera geht ins Cockpit. In den ersten Minuten erklären kurze Tipps am Bildrand,
  was gerade dran ist (Ausfahrt nehmen, Spurpfeile im Navi, BrunnenTV und Laden mit <kbd>E</kbd>,
  Kamera, Megafon) – jeder einmal je Spieler,
  <kbd>Enter</kbd> oder ✕ schaltet sie ab.
- **Geld gibt es nur vom Publikum** – wie im echten Stream: Spenden mit Alter-Skala, Ortsspenden, Abos,
  VIPs, Navi-Gebote, Sprachdurchsagen, Rahmen, Aktionen und Sammelaktionen. Was die Partypeople zu ihrer Spende
  schreiben, stand so in den echten Streams ([plan/SPENDENTEXTE.md](plan/SPENDENTEXTE.md)). Fürs Fahren selbst zahlt
  niemand. Aber wer flott, knapp und sauber fährt, hat einen gut gelaunten Chat, und der gibt gern.
- **Fundstücke:** Zuschauer schenken Mini Adam Mysteryboxen, in der Packstation wartet ein Paket, und wer in einem Ort
  vor einem kleinen Laden hält oder hinter dem Brunnen einparkt, macht einen Mitleidskauf. Alles davon kam in
  Adams Streams wirklich vor ([plan/FUNDSTUECKE.md](plan/FUNDSTUECKE.md)). Der Chat feiert einen Mitleidskauf nach seinem
  Wunsch und jede Runde Automaten-TV am Kaugummiautomaten so begeistert wie eine Folge BrunnenTV, und neue Zuschauer kommen dazu.
- **Mitleidskauf in jedem Ort:** Rechts hinter dem Brunnen ist eine Parklücke mit einem weißen P frei, das ganze Jahr.
  Halte auf deiner Spur daneben und drücke <kbd>E</kbd>, am Gamepad RB oder auf dem Handy „Einparken“. Der Wagen setzt
  rückwärts in die Lücke, und Mini Adam steigt aus. Am Tresen liegen meist zwei oder drei Dinge vor ihm, und am Rand steht ein
  Menü mit ihrem Namen, Bild und Preis. Der Chat stimmt ab, das letzte Wort hast du: Pfeil hinauf und hinunter suchen aus,
  <kbd>E</kbd> nimmt, auf dem Handy tippst du die Ware an. Nimmst du etwas anderes, als der Chat will, ist er enttäuscht, und
  die Stimmung sinkt. Von selbst wird nichts gewählt: Nimmst du 20 Sekunden lang nichts, kann sich Mini Adam nicht
  entscheiden, kauft nichts und steigt wieder ein. Dabei fallen Sätze, die Adam und die Leute in seinen Streams wirklich
  gesagt haben. Danach parkt der Wagen selbst aus, und du kannst weiterfahren. An der Lücke steht einer von 13 Läden,
  von der Bäckerei bis zum Elektroladen, und wo Adam selbst einmal etwas gekauft hat, steht es immer mit zur Wahl, in
  Saarbrücken zum Beispiel der Crêpe mit Marzipan für 1,10 €. Am Scambetrugsstand packt Mini Adam seine
  Scambetrugstüte gleich aus.
- **Ed Debbie’s in Chicago:** Dort gehört die Parklücke einem Lokal, in dem Adam am 17.07.2024 saß und dessen Personal mit
  Absicht unfreundlich ist. Mini Adam setzt sich ans Fenster und bekommt einen Papierhut, einen Burger und viele
  Beleidigungen. Am Schluss suchst du auf der Rechnung sein Trinkgeld aus, und dort gilt: je unfreundlicher, desto mehr. Die
  ersten drei Besuche sind verschieden, und was am Tisch gesprochen wird, stammt aus Adams Besuch.
- **Erlebnisse statt Mitleidskauf:** Verbindet eine Stadt eine besondere Erinnerung mit SkylineTV LIVE, passiert an ihrer
  Parklücke genau das. In **Gifhorn** fährt Mini Adam vor der Großfamilie Kinderauto für einen Euro und rollt in einer
  Schlange aus leeren Einkaufswagen über den Parkplatz. In **San Francisco** legt er sich in die Massagemaschine mit dem
  Wasserstrahl. In **Königsbrunn** sitzt er als langsamster Kassierer der Welt an Kasse 2. In **Leuna** springt er in sein eigenes
  Bällebad und bekommt Ärger mit dem Bällemeister. In **München** ist er zu Gast bei sechs Katzen, und eine davon sitzt schon auf
  seinem Stuhl. In **Fort Worth** unterschreibt er 80 Seiten Haftungsausschluss und steigt auf den mechanischen Bullen. In
  **Warstein** hebt er mit dem Heißluftballon ab und wird danach getauft. In **Speyer** verteilt er Glückskekse mit fiesen
  Sprüchen und weiß dank Spickzettel, was in welchem steckt. Bei jedem Besuch bekommen zwei andere Fans aus dem Discord einen,
  und niemand kommt zweimal, bevor alle da waren. Wie es weitergeht, suchst du am Rand aus. Beim nächsten Besuch
  läuft es anders. Alle anderen Orte behalten ihren Mitleidskauf.
- **Automaten-TV:** In jedem dritten deutschen Ort steht ein Kaugummiautomat am Straßenrand. Halte daneben und drücke
  <kbd>E</kbd>. Mini Adam zieht zum Beispiel fünf Kaugummis. Ist ein roter dabei? Tippe links für Ja oder rechts für Nein
  (A/D, Pfeiltasten, Steuerkreuz oder direkt auf die Antwort). Der Chat wettet mit Kanalpunkten. Tippst du richtig,
  spendet ein Zuschauer. Dich kosten nur die Münzen etwas. Ohne Tipp spielt der Chat allein.
  Ein Druck auf die Aktionstaste oder ein Tipp ins Bild beschleunigt die Kurbel, die Kugeln stehen schon vorher fest.
  Im Kaugummi-Heft bei den BrunnenTV-Folgen sammelst du sieben Farben.
- **Weihnachtsmärkte:** Vom 1. November bis zum 6. Januar stehen auf 33 Brunnenplätzen Hütten, ein großer Baum und
  Lichterketten über der Straße – überall dort, wo Adam wirklich auf einem Weihnachtsmarkt war ([INSIDER.md](INSIDER.md)).
  Den Mitleidskauf macht Mini Adam dort an der ersten Hütte statt im Laden. Hat Adam auf einem Markt nur ein oder zwei Dinge
  gefunden, liegen auch welche von anderen Märkten aus, damit es etwas zu wählen gibt. Das Sprachstudio kündigt die freie Lücke an und
  sagt kurz davor, was zu tun ist, bis du zum ersten Mal eingeparkt hast.
- **OMI**, der Boardcomputer (schwarze Kugel mit zwei Augen auf dem Armaturenbrett), sagt
  **„Die linke Fahrspur ist freigeschaltet.“**, sobald ein Zuschauer dafür gespendet hat. Dann darfst du
  eine Minute lang ganz links fahren. Geld bringt das keins – aber wer die Spur nutzt, macht den Chat
  froh, und die nächste Freischaltung kommt etwas schneller. Sonst gilt das Rechtsfahrgebot.
- **„Das neue Ziel lautet …“** Die Zuschauer überbieten sich in Zehnern, bis in die Hunderte (und selten
  treibt BontanaBack oder Scarbex eine Runde in die Tausender), das Navi plant die Route über echte Straßen neu – Ausfahrt,
  Landstraße, Ortsdurchfahrt. Jedes Gebot landet in der Stream-Kasse, zurück gibt es nichts. Geboten wird nur auf Orte,
  die in die Zeit der Runde passen: Das erste Ziel liegt ein paar Minuten entfernt, jedes weitere 10 bis 20 Minuten.
  Sobald Mini Adam die Ausfahrt zum Ziel genommen hat (oder 5 km davor), fällt der Zuschlag, und das Ziel steht fest.
  Die Ausnahme sind Fernziele: Ab 30 Brunnen-Orten im Album bietet ganz selten jemand 250 € und mehr für einen Ort 25
  bis 60 Minuten entfernt – mit sofortigem Zuschlag, großer Ansage und doppelten Ortsspenden bei der Ankunft.
  Am Brunnen gibt es Ortsspenden – danach beginnt die nächste Runde wieder bei 10 €.
- **Raids** – Jeder Kanal kann pro Stream höchstens einmal raiden. Alle paar Minuten schaut ein anderer kleiner
  Streamer mit 8 bis 150 Partypeople vorbei. König Knolli und Scarbex bringen jeweils Zehntausende mit und
  können danach weiter jubeln und spenden. Zwischen ihren beiden Raids liegt ungefähr eine Stunde.
  Im Abspann bekommen die beiden einen Pokal, dazu der kleine Streamer mit den meisten Partypeople, ab 100.
  BontanaBack und Scarbex wechseln sich beim großen Bieten ab. Wer anfängt, ist von Stream zu Stream verschieden.
- **Zwischenstopp:** Ist das Ziel noch weit, ruft Mini Adam manchmal „Zwischenstopp! Eins in den Chat für …, zwei
  für …“. Der Chat stimmt mit Zahlen ab (bei Gleichstand entscheidet die letzte Nachricht), und das Navi fährt erst
  den gewählten Brunnen an: eine Folge BrunnenTV unterwegs, ein paar Ortsspenden, dann weiter zum Ziel der Runde.
  Solange abgestimmt und angefahren wird, bietet niemand; die ganze Runde bleibt unter 20 Minuten. Eine Folge
  unterwegs, Laden oder der Kaugummiautomat während der Abstimmung verschiebt nur ihr Ergebnis; fällt der
  Zwischenstopp danach aus (etwa weil ein Ladestopp eingeplant ist), sagt es der Rand.
  Eine Wette aufs Ziel der Runde läuft über den Zwischenstopp weiter; ihre Frist wächst um Umweg und Halt.
  Je zügiger es von Ziel zu Ziel geht, desto zufriedener ist der Chat (das Gesicht oben im Chat).
- **Das Sprachstudio** (🎧) sagt Mini Adam etwa einmal pro Minute ins Ohr, wie der Chat gerade drauf ist,
  und bei einer richtig großen Spende ruft es „Alter!“. Eine Anzeige für die Chat-Stimmung gibt es mit
  Absicht nicht – man muss hinhören und den Chat lesen.
  Kurz nach dem Start liest es die fünf Jobs des Streams vor. Am Kaugummiautomaten liest es die Frage vor,
  erklärt die Wette und sagt den Ausgang an.
- **Sync-Code:** Gleich nach „Partypeople!“ und nach jedem Funkloch (höchstens drei je Stunde) sagt Mini Adam
  „Gebt mir eine 3482.“ – mit dem Delay des Streams schreiben viele Zuschauer die Zahl zurück, ein paar Trolle eine
  andere. Damit ließ sich früher die Aufnahme mit dem Chat abgleichen.
- **Regen für Könner:** Wer lange sauber fährt, bekommt Regen (höchstens fünf Schauer je Stunde). Der automatische Scheibenwischer will
  anspringen, zuckt aber nur über die Scheibe (Beta!). Mit <kbd>X</kbd> darf man selbst wischen,
  was auch nicht immer klappt. Der Chat liebt es trotzdem.
  Bei Frost schneit es: Die Flocken bleiben als kleine Sterne auf der Scheibe liegen, und OMI, der Chat und das
  Sprachstudio reden vom Schnee statt vom Regen.
- **Akku und Blech:** Die Stream-Technik im Kofferraum zieht Strom. Geladen wird in den Ladeparks an den
  Ausfahrten und Rasthöfen (auf langen Strecken, auch an Landstraßen) und an der Ladesäule jedes Orts (eine hohe
  blaue Stele am rechten Rand zeigt sie von weitem). Steht oder kriecht der Wagen daneben, drücke <kbd>E</kbd>,
  am Gamepad RB oder auf dem Handy „Jetzt laden“. Bei niedrigem Akku bietet dieselbe Taste unterwegs „Ladestopp
  einplanen“ an. Das Navi führt hinein und danach weiter zum Ziel. Mit <kbd>L</kbd> oder LB kannst du einen
  Stopp auch bei vollem Akku planen oder die Planung wieder streichen. Der Strom kommt auf die Rechnung (Zeile „Ladestrom“): Jeder Ladepark und jede Säule eines Orts hat einen
  festen Preis, den die Bildschirme der Säulen zeigen – in Deutschland 0,46 bis 0,59 € je kWh, im Ausland mehr und in
  der Landeswährung (etwa 0,73 CHF/kWh; abgerechnet wird in Euro). Geladen wird aber immer, auch wenn das Guthaben im
  Minus steht. Bei 10 und bei 5 % warnt der Mittelbildschirm mit einer roten Karte; ist der Akku leer, rollt der Wagen aus,
  und die Fahrt ist zu Ende. Rempler kosten Karosserie-Punkte, die Werkstatt rechnet sie am Brunnen ab (450 € je
  Rempler, 75 € je Kratzer; frontal in den Gegenverkehr je nach Annäherung bis über 2.000 € und ab 90 km/h zwei
  Punkte); zu viel Blechschaden beendet die Fahrt ebenfalls.
- **Live-Chat und Live-Bereich:** Spenden mit Alter-Skala, Sprachdurchsagen, gekaufte Rahmen
  (Rosen, Cocktails, Pappkartons …), Funklöcher, Polizei Gifhorn, Blitzer mit Polaroid,
  Brunnen und die blaue Plüsch-Elsa mit Krönchen und Schärpe am Straßenrand, Bananensaft und Koriander – und ab und zu ein lächerliches
  „5 Cent, wenn du …“-Angebot, auf das Mini Adam natürlich nie eingeht (der Chat legt höchstens 2 Cent drauf).
- **You had 5 Jobs:** Wie im echten Format ruft Mini Adam kurz nach dem Start „Five Jobs!“ aus: fünf Aufgaben, alle
  im selben Stream. Drei davon muss man angehen (sauber durch eine Baustelle, die Lava
  überleben, am Kaugummiautomaten ziehen, eine Folge BrunnenTV unterwegs, dem Drängler Platz machen …). Für jeden Job
  verspricht ein Zuschauer eine Spende, für alle fünf legt noch jemand ordentlich drauf – endet der Stream vorher, ist
  gescheitert, was offen ist. Der Chat wettet Kanalpunkte, meist gegen Mini Adam (der Stand steht am Rand, das
  Ergebnis im Abspann), und jeder Rempler bringt eine schriftliche Missbilligung.
- **Shop:** Mit den Stream-Einnahmen rüstest du den Tesla auf: Beschleunigung, Tempo-Freischaltung,
  Akku-Puffer, Stream-Technik, Sportreifen, Sportfahrwerk, Sportbremsen, Plüsch-Polster, Wischer-Firmware (Beta),
  Radarwarner, Satelliten-Schüssel, Linke-Spur-Sammelaktion, Plüschbrause-Kiste, Wackel-Elsa, Warnweste und
  Konfetti-Kanone. Dazu gibt es die Sammlung mit Andenken aus den Streams, etwa der Bürstenbürste. Blitzer
  kommen unangekündigt – nur wer den Radarwarner an Bord hat, hört es vorher piepen und OMI warnen. Das Megafon
  gehört zur Ausstattung (wer es früher gekauft hat, bekommt die 450 € einmal zurück). Schäden, Bußgelder (100 € je
  Blitzerfoto, 50 € Verwarngeld für Standstreifen und Rechtsfahrgebot) und Ladestrom werden immer ganz gebucht und
  dürfen das Guthaben ins Minus ziehen (im HUD steht es mit den Einnahmen des laufenden Streams, im Minus rot); dann
  bleibt der Shop zu, bis spätere Streams es wieder ins Plus bringen – gespielt und geladen wird trotzdem.
- **Abspann** mit Abrechnung, Statistik, Blitzerfotos, erlogener Berufsbezeichnung des Tages und einem
  „Danke an“ – alle, die gespendet oder aufs Navi geboten haben (mit Summe je Name), wer Abos verschenkt hat, wer neu
  VIP geworden ist und wer mit einem Raid kam.

## Steuerung

| Aktion | Tastatur | Gamepad | Touch |
| --- | --- | --- | --- |
| Lenken | ← → oder A D | Linker Stick oder Steuerkreuz ← → | Ziehen oder ◀ ▶ |
| Strom geben | ↑ oder W | RT oder Steuerkreuz ↑ | Strom |
| Bremsen | ↓ oder S | LT oder Steuerkreuz ↓ | Bremse |
| Rückwärtsgang: im Stand die Bremse halten (½ s), zurück in D mit Strom | ↓ oder S | LT oder Steuerkreuz ↓ | Bremse |
| Hupen (Brunnen und Elsa grüßen) | Leertaste | A | 📯 |
| Scheibenwischer von Hand | X | X | 🌧️ |
| Megafon | H | Y | 📢 |
| Aktion (für den Mitleidskauf neben der freien Parklücke anhalten) | E | RB | 🅿️ Einparken |
| Laden und Ladestopp planen | E oder L | RB oder LB | 🔌 Jetzt laden / Ladestopp einplanen / ✕ Abbrechen |
| BrunnenTV unterwegs (neben einem Brunnen anhalten) | E oder B | RB | ⛲ BrunnenTV hier |
| Kaugummiautomat | E oder K | RB | 🍬 Kaugummi ziehen |
| Mitleidskauf: Ware aussuchen (die Aktionstaste nimmt sie) | ↑ ↓ oder W S | Steuerkreuz ↑ ↓ | Ware antippen |
| Kamera (Cockpit / Drohne) | V | B | 🎥 |
| Chat ein/aus | C | – | – |
| Geräusche an/aus (ohne die Stimmen) | M | – | – |
| Autoradio umschalten (auch Knopf im Menü und in der Pause) | R | – | 📻 im Menü |
| Tipps der ersten Minuten abschalten | Enter | Back | ✕ am Tipp |
| Vollbild an/aus (auch Knopf im Menü und in der Pause) | F | – | ⛶ im Menü |
| Pause | Esc oder P | Start | ⏸ |

Guthaben, Upgrades, Rekorde, besuchte Orte, Einstellungen und das Album der BrunnenTV-Folgen werden im Browser
gespeichert (`localStorage`). In den Einstellungen lassen sich Ton, Sprachausgabe, Chat, Facecam, Lenkung und
Grafikqualität umstellen.

## Entwicklung

Der Quellcode liegt in `src/`, gebaut wird mit [esbuild](https://esbuild.github.io/) zu einer einzigen
Datei `docs/game.js` (inklusive [three.js](https://threejs.org/), MIT-Lizenz). Dadurch läuft das Spiel
auch direkt per `file://`.

```bash
npm install
npm run build   # baut docs/game.js
npm run dev     # baut bei jeder Änderung neu (mit Sourcemap)
npm run serve   # startet einen kleinen Webserver auf Port 8080
npm test        # alle Prüfstände, parallel (npm test -- xxl geld: nur diese)
npm run lint    # ESLint: unbenutzte Namen, Tippfehler in Namen
npm run smoke   # Browser-Probe: lädt docs/index.html in Chromium und fährt kurz an
npm run dauerfahrt # 8 Spielminuten am Stück mit Autopilot, die Hälfte im Regen (lokal rund 2 Minuten)
npm run welt    # Welt-Probe: feste Rundfahrt in Chromium, prüft das Bild der Welt (rund 15 Minuten)
```

Für `npm run smoke`, `npm run dauerfahrt` und `npm run welt` braucht es einmal `npx playwright install chromium`.

Was welche Prüfung abfängt, wie man einen neuen Prüfstand anlegt und wie der Bilderbogen eines Pull Requests zu lesen
ist, steht in [`tools/PRUEFEN.md`](tools/PRUEFEN.md). Die Regel dazu: **Jeder Fehler, der gefunden wird, bekommt mit
seiner Korrektur eine Prüfung, die ihn künftig von selbst findet.**

Die [technische Übergabe zur Fahrsteuerung](tools/EINGABE.md) beschreibt den Weg eines Tastendrucks bis zur
Fahrphysik, die Behandlung abgebrochener Eingaben und die Gegenproben für Tastatur, Gamepad und Touch.

`docs/game.js` wird **nicht** eingecheckt (steht in `.gitignore`): Es ist ein gebautes Bundle, und als eine einzige
große Datei im Repo hat es fast jedem zweiten Pull Request nach einem fremden Merge einen Konflikt beschert. Lokal
baut `npm run build` es, für GitHub Pages baut es die CI.

Die CI (`.github/workflows/ci.yml`) prüft jeden Pull Request und jeden Stand von `main`: Sie baut `docs/game.js` aus
`src/`, `src/map/data.js` und `shapes.js` müssen genau der Ausgabe von `npm run map` entsprechen, `npm run lint`
findet nichts, und `npm test` (alle Prüfstände) muss durchlaufen. Parallel dazu lädt die Browser-Probe (`npm run smoke`) das gebaute
Spiel in Chromium, startet eine Fahrt, pausiert sie und simuliert einen Grafikverlust. Weitere Proben fahren lange am
Stück, klicken sich durch die Menüs, spielen die Szenen durch und öffnen das Spiel in der Engine von Safari
([`tools/PRUEFEN.md`](tools/PRUEFEN.md)). Fällt einer der Schritte durch, nennt die CI den Befehl, der fehlt.
Auf `main` veröffentlicht der Job „Pages“ danach genau dieses gebaute `docs/` – nur, wenn alles grün ist. Dafür steht
unter *Settings → Pages → Build and deployment* die Source auf „GitHub Actions“.

Die Welt-Probe (`npm run welt`) fährt die feste Rundfahrt über alle Straßenarten, Brücken und Orte; in
Pull Requests zeigt der Bilderbogen dazu, welche Halte anders aussehen als auf `main`.

| Ordner | Inhalt |
| --- | --- |
| `src/main.js` | Renderer, Kameras, Zustände (Titel, Startszene, Fahrt, Halt am Brunnen, Abspann), Hauptschleife |
| `src/scenes/` | Szenen-Regie: Startszene am Supercharger, Ladestopp im Park, BrunnenTV am Ziel, Kaugummiautomat, Weihnachtsmarkt (Kontext aus `main.js`) |
| `src/camera/` | Orbit-Kamera der Drohne (Abspann), ohne Browser prüfbar |
| `src/game/` | Spiellogik: Fahrt über die Karte (`trip.js`), Fahrphysik, Navi-Auktion, Stream-Kasse und Chat-Stimmung (`economy.js`), Ereignisse, Album; `game.js` mit seinen Teilen in `parts/` (Spur und Wetter, Ziel, Ereignisse, Stream); eigene Klassen für Akku und Ladestopps (`akku.js`) und das Sprachstudio (`studio.js`), die vom Spiel nur ihre Liste (`AKKU_HOST`, `STUDIO_HOST`) lesen |
| `src/map/` | Karte (Knoten, Straßen, Orte), Routen, Navi-Bildschirm, große Karte, Kartendaten |
| `src/world/` | Autobahn, Himmel, Verkehr (mit Spurwechseln); `xxl/`: die Welt der Reise (Ausfahrten, Landstraßen, Orte, Tafeln, Ladeparks); `kit/`: Stadtbaukasten und Brunnen |
| `src/models/` | Tesla, Mini Adam, Elsa, Fahrzeuge |
| `src/cockpit/` | Cockpit, OMI, Mittelbildschirm mit Navi |
| `src/fx/` | Regen, Tropfen auf der Scheibe, zuckender Wischer, Spiegelbilder auf nasser Straße, Bild-Effekte |
| `src/ui/` | HUD, Chat, Menüs, Shop, Abspann |
| `src/data.js`, `src/data-….js` | Die Texte: Chat, Durchsagen, Sprachstudio, Insider-Orte, Rahmen, Shop-Artikel, Fundstücke, Aufschriften … (die Sammlung in `data-sammlung.js`) |
| `plan/` | Die bindenden Regeln, auf die Kommentare verweisen (z. B. „COMMON.md §9“: Navi und Welt passen zusammen) |

Mit `?debug` in der Adresse gibt es `window.__MA` für automatisierte Tests.

## Fan-Projekt

Ein inoffizielles Fan-Spiel ohne Verbindung zu SkylineTV. Die Insider stammen aus dem
SkylineTV LIVE Wiki, den Videos des Kanals, Twitch-Clips und dem Podcast, eine Übersicht mit Quellen steht in
[INSIDER.md](INSIDER.md).
In Erinnerung an Adam Wolke – danke für die Live-Eskalationen.

## Lizenz

Dieses Projekt darf jeder für **nicht kommerzielle** Zwecke nutzen, ändern und weitergeben. Eine **kommerzielle Nutzung
ist nicht erlaubt**. Es gilt die [PolyForm Noncommercial License 1.0.0](LICENSE.md). Für three.js, die Kartendaten, die
Musik und alles, was zu SkylineTV LIVE gehört, gelten eigene Bedingungen. Auch sie stehen in [LICENSE.md](LICENSE.md).

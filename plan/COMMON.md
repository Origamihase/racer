# Gemeinsame Regeln

Die Abschnitte 1 bis 8 des ursprünglichen Auftrags (Ton, Grafikstil, Arbeitsweise der Pakete) sind heute in den
Kommentaren der jeweiligen Dateien und in den Prüfständen festgehalten. Bindend für den ganzen Code sind vor allem
§9 und §10.

## 9. Navi und Welt passen zusammen (17.11.2026, 11:39 UTC, bindend)

Der Besitzer nach einem Test: „Das Navi und die Spielwelt sollten zusammenpassen. Dies wird im aktuellen Test
bemängelt.“ Die Regel für alles: **Das Navi zeigt nur, was die Welt wirklich hat, und die Welt hat wirklich, was
das Navi sagt.**

1. **Eine Wahrheit.** Jedes Element des Navis (Karte, Routenlinie, Ansage, Entfernungen, Straßennummern, Orts- und
   Ausfahrtsnamen, Spurpfeile, Ankunftszeit, Stecknadeln, Menükarte, gesprochene Ansagen) kommt aus denselben Daten,
   aus denen die 3D-Welt gebaut wird: `src/game/trip.js` (Abschnitte, Gabelungen, `guidance()`, `signs(fork)`),
   `src/game/course.js` (Kurven und Kuppen), der Kartengraph (`src/map/`), die Pläne von Orten und Ladeparks.
   Nichts auf dem Navi ist Schmuck, den die Welt nicht hat; nichts in der Welt widerspricht dem Navi. Das gilt
   seitdem auch für Flüsse, Seen, Brücken, Uferstraßen, Wald, Felder und Dörfer (`rivers.js`, `crossings.js`,
   `landscape.js`, `world/xxl/landcover.js`).
2. **Form.** In der Nahansicht wird die Straße voraus mit derselben Kurve gezeichnet wie die 3D-Straße
   (`course.preview()`, `map/roadahead.js`): Jede Kurve, die man durch die Scheibe sieht, liegt auf dem Bildschirm in
   derselben Entfernung; Ausfahrten und Anschlüsse auf der richtigen Seite. Der Wechsel zur großen Karte ist nahtlos.
3. **Manöver.** Jede Ansage hat ihr Gegenstück in der Welt in der genannten Entfernung: „In 1000 m Ausfahrt 34
   Hanau-Nord“ heißt eine 1000-m-Tafel mit dieser Nummer und diesem Namen und eine Ausfahrt an dieser Gabelung.
   „Bitte wenden“ heißt die nächste echte Möglichkeit (eine Ausfahrt und die Rampen zurück), nie über die Autobahn.
4. **Namen und Nummern.** Straßennummern, „Richtung …“, Ausfahrts-, Orts- und Zielnamen sind auf dem Navi genau die
   der Schilder und Ortstafeln (gleiche Schreibung, gleiche Kürzung; ein unverwechselbarer Name je Ort).
5. **Einheiten.** Manöver in Metern gefahrener Straße (Navi-Balken, 1000/500-m-Tafeln, Baken); Orte in
   Kartenkilometern (Entfernung zum Ziel, Entfernungstafeln, Kilometerzähler). Ein Ort, dessen Ausfahrt in den
   nächsten 2 km kommt, steht auf keiner Kilometertafel. Die Ankunftszeit nutzt die Spieluhr.
6. **Ankunft.** Die Zielnadel ist der Zielpunkt (der Brunnenplatz); „Ziel erreicht“ genau dort.
7. (Klassischer Modus: entfallen, seit es nur noch BrunnenTV XXL gibt, 20.11.2026.)

**Prüfen statt anschauen:** Wo Code etwas davon berührt, vergleicht ein Prüfstand Navi- und Weltdaten auf
simulierten Fahrten (z. B. `tools/map-test.mjs`, `xxl-test.mjs`, `course-test.mjs`, `journey-test.mjs`,
`bruecken-test.mjs`, `ufer-test.mjs`, `fluesse-test.mjs`). Jede Abweichung zwischen Navi und Welt ist ein schwerer
Befund.

## 10. Wer fährt: Strom und Bremse kommen nur vom Spieler (14.12.2026, bindend)

Der Besitzer am 14.12.2026: „Am Kaugummi-Automaten soll nicht automatisch gebremst werden. Des Weiteren soll
generell nicht automatisch Gas gegeben werden (bzw Strom statt Gas).“ Dazu: „Wenn Gas gegeben wird und der Tempomat
aktiv ist, darf das Tempo automatisch gehalten werden.“ – „Der Tempomat soll automatisch abgeschalten werden, sobald
gebremst wird (auch wenn es nur kurz ist), bis wieder Gas gegeben wird.“ – „Wenn der Tempomat aus ist, soll der Wagen
ausrollen und rekuperieren.“ Nach Code-Audit 7 wählte er für Ziel und Tempomat „Alles selbst“: Er hält am Brunnen
selbst an, die Folge startet im Fenster daneben; der Tempomat hält nur sein Tempo, kein Bremsen vor Blitzern.

1. **Das Spiel bremst den Wagen des Spielers nie und gibt nie Strom.** Weder am Navi-Ziel noch im Ladepark, an einer
   eingeplanten Ladesäule, am Kaugummiautomaten, vor einem Tempolimit, einem Ortsschild, einer Baustelle oder einem
   Blitzer. Ohne Pedal rollt der Wagen aus und rekuperiert.
2. **Der Tempomat hält nur das Tempo, das der Spieler mit Strom erreicht hat** (Einstellung an, `cruiseSet`). Er
   kennt kein Tempolimit, keinen Halt und keine Zone der Welt; jedes Bremsen, auch kurz, schaltet ihn aus, ebenso ein
   Gangwechsel, ein Frontal-Rempler und jedes Tempo unter 30 km/h ohne Bremse (Auffahren auf ein Stauende,
   Code-Audit 11 R56-R1), bis wieder Strom kommt. Er hält erst ab 30 km/h (`CRUISE.min`, wie beim
   echten Model 3; Besitzer nach der Testfahrt vom 16.12.2026: „Erst ab 30 km/h“), darunter rollt der Wagen aus, und
   nach dem Loslassen nie schneller als beim Loslassen: Ein kurzer Gastipp setzt den Wagen fein an Brunnen und Säule.
3. **Halte sind Fenster.** Am Navi-Ziel beginnt BrunnenTV, wenn der Wagen in seiner Spur neben dem Brunnen steht
   (`ZIEL_FENSTER` in `src/world/xxl/plan.js`); wer zu weit rollt, darf zurücksetzen. Ein Ladestopp beginnt, wenn er in
   der Zone der Säule bzw. Bucht steht (`POST_ZONE`). Der Rand sagt, wo es ist (Navi-Zeile, Hinweise am Rand).
4. **Ausnahmen sind Szenen und brave Fahrer.** Während einer Szene (Startszene bis zur Übergabe mit 30 km/h,
   Ladestopp bis zum Ausparken, BrunnenTV, Kaugummiautomat, Abspann nach dem Stream) führt die Szene den Wagen. Der Debug-Autopilot und die
   Fahrer der Prüfstände (`Player.lawful`) halten Tempolimits und Halte der Welt selbst ein – für sie plant
   `limitsFor` (`vmax`, `decel`).

**Prüfen statt anschauen:** Die Pedal-Probe (`tools/pedal-probe.mjs`, `npm run pedal`) fährt das echte Spiel mit
einem Fuß, der nur Strom und Bremse stellt, und meldet jedes Bild, in dem das Spiel selbst bremst oder Strom gibt.
Eine Regel, die „generell“ gilt, heißt: alle Stellen suchen, an denen der Code Tempo oder Pedal setzt, nicht nur die
eine, an der der Fehler auffiel (PR 216 entfernte nur das Bremsen am Kaugummiautomaten).

# Gemeinsame Regeln

Die Abschnitte 1 bis 8 des ursprünglichen Auftrags (Ton, Grafikstil, Arbeitsweise der Pakete) sind heute in den
Kommentaren der jeweiligen Dateien und in den Prüfständen festgehalten. Bindend für den ganzen Code ist vor allem §9.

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

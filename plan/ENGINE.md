# Die XXL-Welt (Auftrag „Engine“, 17.11.2026)

Nur die Abschnitte, auf die der Code verweist; die Nummern sind die des Auftrags.

## 2.2 Rahmen und Scherung statt echter Kurven

In der Simulation bleiben Straßen gerade. Jede Autobahn und jedes Straßenstück abseits davon ist ein **Rahmen**
(`trip.frames`). Zwei Rahmen treffen sich an einer Verbindung (Ausfahrt oder Einfädeln), an der eine Straße die
andere nach einem 87-m-Bogen (`J.cap`, Krümmung `J.kappa`) unter festem Winkel verlässt (`BETA` = 0,348, etwa 19°).
Jeder Rahmen ist eine `THREE.Group`, deren Matrix eine **Scherung** ist: Ein Ding mit Rahmen-x, das d Meter voraus
liegt, erscheint bei `x + a + b·d` (`trip.shears()` liefert `{a, b}` je Rahmen und Bild; umgesetzt in
`src/world/xxl/frames.js`).

- Die 87-m-Bögen gehören zum Rahmen der Autobahn: `trip.locate(sec, s, x)` sagt für jeden Punkt, in welchem Rahmen
  er liegt; `tools/trip-test.mjs` prüft, dass die Rahmen ohne Sprung aneinanderpassen (`R`, `dR`, `Trip.offset`).
- Die sanften Kurven der Welt (`src/curve.js`, Vertex-Shader) wirken obendrauf, für alle Rahmen gleich.
- **Bewegte Dinge (Fahrzeuge, der eigene Wagen, Pickups) hängen nie in einer gescherten Gruppe**: Sie werden auf der
  CPU mit `x + a + b·d` gesetzt und bekommen den Gierwinkel `atan(b + Steigung)`.
- Unter Scherung stimmen Hüllkugeln nicht (Frustum-Culling für Bänder und Instanzen aus oder Kugeln vergrößern),
  `matrixAutoUpdate = false` für die Rahmengruppen, keine Zuteilungen je Bild.

## 2.6 Anschlussstellen

Ausfahrt: Ankündigungstafeln 1000 m und 500 m vorher (Texte aus `trip.signs(fork)`), Baken bei 300, 200, 100 m,
Verzögerungsstreifen `J.decel` = 250 m mit Blockmarkierung, Sperrfläche und Ausfahrtpfeil, die Rampe mit ihrem
Tempolimit. Wo eine Autobahn endet (`fork.forced`), schließen Baken die Spuren über `J.close` = 300 m.
Einfädeln gespiegelt, Beschleunigungsstreifen `J.accel` = 250 m, davor ein Schild, wohin die Auffahrt führt.
Wo eine zweispurige Straße auf eine einspurige Rampe stößt, kommt die andere Spur aus einem kurzen **Stummel** nach
links, der zwischen Bäumen verschwindet (`roadkit.js`), mit Vorfahrtsmarkierung; endet die linke Spur des Zubringers
vor der Auffahrt (`taperLen` = 150 m), eine richtige Spurverengung. Ortstafeln mit dem Ortsnamen, Tempolimits wo
sie wechseln, Grenzschild bei `sec.borderS`, die Zielmarke bei `sec.spotS`.
(Später dazu: gelbe Baustellenmarkierung, 28.11.2026; Ladeparks an Ausfahrten, 27.11.2026.)

## 4.4 Straßenrand je Abschnittsart

Landstraße: Felder als aufgenähte Flicken, Alleen, Höfe, Tiere; Zubringer: Lärmschutzwände, Schilder; Orte: aus
dem Orts-Baukasten (heute je Ort ein eigener Steckbrief); Endpunkte: Fähranleger, Autozug, Frachttor. Seit
27.11.2026 folgt der Rand der echten Landschaft (WorldCover: Wald, Feld, Siedlung, `world/xxl/landcover.js`,
`forest.js`).

## 5. Prüfungen

- `npm test` grün, `npm run build` sauber, Browser-Konsole leer (`npm run smoke`).
- **Wechseltest:** An jedem Wechsel (eine Autobahn verschwindet, die nächste erscheint) sehen das Bild kurz davor
  und kurz danach bei eingefrorener Welt gleich aus, außer dem HUD (`world.js`, Prüfhilfe „alles unsichtbar, was mit
  der gezeichneten Autobahn erscheint“).
- **Übergangstest:** durch Ausfahrts- und Einfädelbögen in 3-m-Schritten, kein Sprung an den Nähten.
- Nicht erlaubt: Lücken oder Überlappung zwischen Bändern, Z-Fighting, schwebende oder versunkene Dinge, Bäume auf
  Asphalt, aufpoppende Dinge, verzerrt wirkende Dinge nah am Spieler.
- Leistung: Draw Calls und Dreiecke messen (`renderer.info`), keine Zuteilungen je Bild.

## Nachtrag 17.11.2026, 11:39 UTC: keine Zufallstexte auf Schildern

Siehe COMMON.md §9. Die Welt trägt ihren Teil:
- Kein Zufallstext auf einem XXL-Schild. Jede Schilderbrücke, Tafel und Entfernungstafel bekommt ihre Texte aus der
  Fahrt: Ausfahrtstafeln aus `trip.signs(fork)`, Entfernungstafeln mit Orten, die wirklich voraus liegen, und deren
  Kartenkilometern (dieselbe Zahl wie das Navi; ohne Orte, deren Ausfahrt in den nächsten 2 km kommt).
- Tafeln und Baken stehen in genau den Entfernungen gefahrener Straße vor der Gabelung, auf die sich
  `guidance().dist` bezieht. Ortstafeln tragen genau den Namen, den das Navi zeigt.
- Ein Schilder-Log für Tests: `src/world/xxl/signplan.js` als reine Funktion und `__MA.xxl.signs()` im Debug-Modus.
  `tools/xxl-test.mjs` prüft über mindestens 50 Fahrten, dass zu jeder Ansage die Tafeln mit denselben Texten in der
  genannten Entfernung stehen und jeder Kilometer einer Tafel dem Wert des Navis entspricht (±1 km).

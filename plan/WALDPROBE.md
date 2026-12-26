# Messfahrt für den Laptop

Dieser Zweig ist ein Vergleich zum Stand von Lauf 23. Er kommt als Ganzes in keinen Lauf.
Mit `npm run build` bauen und über denselben örtlichen HTTP-Server zweimal mit gleichem Keim, Startort, Wetter, Datum und gleicher Grafik fahren.

- Ohne `muster` zeigt das Spiel den Stand ohne die Versuchsformen.
- Mit `?muster=winter` erzwingt die Messung acht kahle Baumarten, helle Hügel und die Schneedecke bis ans Bankett. Das ist die Lastprobe, unabhängig vom Datum. Bei weiteren Parametern mit `&muster=winter` anhängen.
- `?muster=herbst` zeigt die Vorlage von Buche und Birke mit Herbstlaub. `?muster=fruehling` ist eine erste Farbprobe.
- `&studie` wechselt zu den alten, besonders aufwendigen Einzelmodellen der Bildstudie. Bei der Zeitmessung weglassen.

Fahrt ab Celle Richtung Uelzen, Keim 17, Höhe der Waldstrecke bei Streckenstück 970 ab 800 m nach der Einfahrt. Dieselbe Stelle bei 80, 130 und 200 km/h aus dem Cockpit und im Spiegel anschauen. Notieren, wann die zehn längsten Bilder anfallen und wie stark sich aufeinanderfolgende Zeiten unterscheiden. Bei „Auto“ die tatsächliche Auflösung mitlesen. Die reine Zeit der Grafikkarte bitte jeweils mit und ohne Winter messen.

`node tools/baumvergleich.mjs winter` prüft die acht Arten in vier Stufen aus 24 Richtungen und meldet das Verhältnis zum Sommerbaum. Die Gewichte sind die der Landstraße in `pflanzen.js`. Die Zahl schätzt die Dreieckslast, sie misst keine Zeit. Die gleiche Probe geht auch mit `herbst` und `sommer`.

## Umfang

Die Herbstgeometrie von Buche und Birke kommt von Claude aus [#474](https://github.com/Origamihase/racer/issues/474#issuecomment-8079694774).
Im Winter folgen die Ansatzpunkte dem gezeichneten Holz der jeweiligen Stufe. Die stark vereinfachten Hauptäste tragen ihre Zweige auch von hinten. Alle Baumformen teilen sich je Art ein Netz und das bisherige Windmaterial.
Schwellen, Wind, Besatz und Schattenreichweite sind gleich geblieben.

Dieser Versuch stellt noch keine regionalen Übergänge her. Boden und Bewuchs wechseln im ganzen Bild. Kleinteile am Rand, Gärten, Dächer, Fahrzeuge und die Kalenderwahl sind noch nicht vollständig angebunden.

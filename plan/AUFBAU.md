# Aufbau und Start von Mini Adam

Das Spiel verteilt die Arbeit auf viele Module, die sich beim Laden nicht im Kreis aufrufen. In `src/main.js` laufen trotzdem Titel, Fahrt, Pausen und Sendungen in einer einzigen Funktion zusammen. Wenn jeder dieser Zustände seinen eigenen Teil bekommt, lässt sich etwa der Einkauf ändern und prüfen, ohne dabei den Ablauf der Fahrt anzufassen.

## Wo eine Aufteilung zuerst hilft

Bestandsaufnahme vom 24.12.2026 auf `db83db39`. Von 448 Dateien unter `src` sind 30 reine Tabellen. 43 Dateien haben mehr als 1.000 Zeilen, darunter sechs reine Tabellen. In 28 Dateien liegen 30 Funktionen mit mehr als 200 Codezeilen. Die 58 direkten Importe aus Spiel und Karte in die Welt oder Oberfläche sind [einzeln begründet](../tools/lib/aufbau-schichten.mjs). Dazu zählen etwa die Tastenbelegung für Ansagen und die Position der Ladesäulen.

| Datei unter `src/` | Zeilen | Änderungen | Produkt | Längste Funktion |
| --- | ---: | ---: | ---: | ---: |
| main.js | 2.001 | 144 | 288.144 | 400 |
| data.js | 2.257 | 124 | 279.868 | 15 |
| game/game.js | 1.814 | 139 | 252.146 | 215 |
| game/parts/ziel.js | 2.205 | 111 | 244.755 | 84 |
| world/kit/citycore.js | 3.348 | 62 | 207.576 | 153 |
| game/parts/ereignisse.js | 1.368 | 83 | 113.544 | 174 |
| world/kit/layout.js | 2.610 | 41 | 107.010 | 1.065 |
| ui/menus.js | 1.536 | 67 | 102.912 | 124 |

`node tools/aufbau-test.mjs --rang` zählt mit vollständiger Git-Geschichte seit 1. Dezember 2026, 0 Uhr Wien, je Datei die Commits ohne Merges. Bei Umbenennungen zählt der aktuelle Pfad. Das Produkt zeigt, wo man oft an viel Text arbeitet. Für die Auswahl hilft auch die längste Funktion. In `data.js` stehen vor allem Texte und kleine Helfer. In `main.js` umfasst allein `step` 400 Codezeilen. Auch die Planung der Orte in `world/kit/layout.js` ist ein Kandidat für die Aufteilung.

## Wie die Prüfung funktioniert

`npm test -- =aufbau` prüft alle JavaScript-Dateien unter `src`, auch solche, die gerade kein anderer Baustein lädt. `node tools/aufbau-test.mjs --bericht` gibt die Messungen samt Funktionsnamen, Anfangszeilen und direkten Importen als JSON aus.

- Zeilen einer Datei zählen einschließlich Leerzeilen und Kommentaren. Bei Funktionen zählen die Zeilen mit JavaScript-Token, einschließlich der enthaltenen Funktionen. Der Parser aus ESLint erkennt auch Pfeilfunktionen und Methoden.
- Verzweigungen sind Bedingungen, ternäre Ausdrücke, logische Operatoren mit kurzem Ausstieg, Schleifen, einzelne Fallunterscheidungen in `switch` und `catch`. Ein mehrfach eingebundenes Modul zählt einmal, auch beim Weiterreichen von Exporten. Ein dynamischer Import braucht einen festen Pfad.
- Der Prüfstand verfolgt die Importe bis zum Ende. Er meldet Kreise, fehlende lokale Ziele und neue direkte Wege von `src/{map,game}` nach `src/{world,ui}`. Fällt ein bestehender Weg weg, muss auch seine Ausnahme weg.
- Für neue Dateien gelten 800 Zeilen, für neue Funktionen 200 Codezeilen. Reine Tabellen mit festen Werten sind ausgenommen. Ein Import oder Funktionsaufruf beendet die Ausnahme.
- Für bestehende Dateien gilt der [festgehaltene Stand](../tools/lib/aufbau-stand.json). Je Pfad stehen dort Zeilenzahl, längste Funktion, Verzweigungen und Zahl der Module. Danach folgen Name und Länge jeder bereits größeren Funktion. `null` steht für eine reine Tabelle. Der Prüfstand prüft seine Regeln bei jedem Lauf auch an kleinen Gegenbeispielen.

Bei einer Aufteilung zuerst gegen den alten Stand prüfen. Erst nach Grün mit `node tools/aufbau-test.mjs --stand > /tmp/aufbau-neu.json` eine Vergleichsdatei erzeugen und mit `diff -u tools/lib/aufbau-stand.json /tmp/aufbau-neu.json` durchsehen. Gesunkene Grenzen und neue Dateien übernehmen, entfernte Pfade streichen. Die Ausgabe allein ist keine Freigabe. Die Prüfung selbst schreibt weder Grenzen noch Spielcode.

## Start bis zur ersten aufgebauten Welt

`node tools/startkosten.mjs` schreibt die vollständigen Tabellen nach stdout und die Einzelzeiten nach stderr. Die Messung läuft lokal mit dem Chromium von Playwright, SwiftShader, 1.280 × 720, festem Keim, 24. Dezember und fünf frischen Browserkontexten. Das Werkzeug baut eine eigene Kopie in einem temporären Verzeichnis und öffnet sie per Doppelklick-Pfad (`file://`). Diese Kopie hält unmittelbar nach `ma:world` an. Das Aufwärmen der Shader, die Ausgabe des ersten Titelbilds und das Laden der Dateien vor `ma:main` sind damit außerhalb dieser Messung.

Die Tabelle zeigt Mittelwerte in Millisekunden auf dem Cloud-Rechner für `db83db39`. Die Gesamtdauer kommt aus den Zeitmarken des Spiels. V8 liefert ungefähr alle Millisekunde eine Stichprobe. Über die Source Map wird jeweils der innerste Aufruf einem Modul zugeordnet. Zeiten ohne erkennbaren JavaScript-Aufruf bleiben getrennt. Bei kurzen Abschnitten sind die Werte entsprechend ungenau.

| Auswahl | `ma:main` bis `ma:init` | `ma:init` bis `ma:world` |
| --- | ---: | ---: |
| Gesamtdauer | 11.843,6 | 1.980,7 |
| Browser ohne zugeordneten Aufruf (`program`) | 7.917,0 | 2,5 |
| src/textures.js | 2.033,4 | 0,9 |
| src/world/kit/citycore.js | 34,3 | 453,6 |
| three.core.js | 272,3 | 178,3 |
| src/models/softMesh.js | 283,3 | 0,0 |
| src/models/blech.js | 0,0 | 209,0 |
| src/world/kit/figur.js | 0,0 | 177,6 |
| src/models/karosserie.js | 0,0 | 130,6 |

Eine zweite Tabelle ordnet dieselbe Zeit den Schritten in `main.js` zu und umfasst jeweils alle aufgerufenen Module. Beide Tabellen überlappen sich. Der Bau der Straße dauert 2.059 ms, der Aufbau des Cockpits 501 ms, der Tesla 440 ms und der Aufruf von `xxlStart(true)` 1.979 ms. Zwischen dem Ende des synchronen Modulcodes und `ma:init` liegen 8.012 ms. In dieser Zeit wartet das Spiel auf `loadLandscape()`. Aus der Wartezeit lässt sich die reine Rechenzeit für die Landschaft nicht ablesen.

Für einen Geschwindigkeitsvergleich die alte und neue Fassung abwechselnd je fünfmal auf demselben, sonst unbeschäftigten Rechner messen. Dabei auch den ersten sichtbaren Titel und die Fahrt prüfen, damit die eingesparte Arbeit das Bild später nicht anhält.

### Gegenprobe zum Entpacken

In einer getrennten Messkopie kamen dieselben Bytes direkt aus einem `ReadableStream` mit einem einzigen Datenblock in den vorhandenen `DecompressionStream`. Der Vergleich umfasst fünf Paare mit wechselnder Fassung, jeweils bis zum ersten Bild mit Shadern. Diese Messung lief ohne V8-Profil. Der Rechner wurde teilweise für weitere Prüfungen genutzt. Die Werte sind ein Hinweis auf die Verschiebung der Arbeit, keine Abnahme.

| Ab `ma:main`, Mittelwert in ms | Spielstand `db83db39` | Messkopie |
| --- | ---: | ---: |
| bis `ma:init` | 11.263 | 3.415 |
| bis `ma:world` | 13.509 | 6.058 |
| bis `ma:frame` | 27.654 | 25.846 |

Der größte Teil des Vorsprungs geht zwischen dem Aufbau der Welt und dem ersten Bild verloren. Der Versuch mit dem direkten Datenstrom bleibt vorerst außerhalb des Spiels.

# Die Durchsagen auf kleinen Bildschirmen

[Mini Adam · #541](https://github.com/Origamihase/racer/issues/541) · Lauf 67 · Vergleich mit [2e26265a](https://github.com/Origamihase/racer/commit/2e26265a39495eaa7ff7fb99e80a55b8e246254f)

| Vorher | Nachher |
| --- | --- |
| [![Eine Taste liegt auf dem Navi-Hinweis. Die Durchsage ist sechs Zeilen hoch.](vorher.png)](vorher.png) | [![Der ganze Navi-Hinweis steht über der Straße. Die Durchsage passt in vier größere Zeilen.](nachher.png)](nachher.png) |
| 172 px breit, 10 px Schrift, 10 px in der freien Sicht | 218 px breit, 12,5 px Schrift, 7 px Abstand zur freien Sicht |

Chromium mit Touch, 568 × 320 CSS-Pixel, DejaVu Sans. In beiden Bildern fährt Mini Adam bei Kilometer 919 mit 42 km/h. Der Navi-Hinweis hat zwischen Statusfeld und Chat 166 Pixel Platz. Die Zeile misst dort die verfügbare Breite, bevor sie das Gebot unter das Ziel setzt.

## Messungen

* [Alle 1.479 Durchsagen in beiden Schriften](durchsagen.csv) bei 568 × 320. Die Werte geben den Überstand in Pixeln an. Null bedeutet, dass der Kasten die Grenze der freien Sicht einhält und die Schrift seitlich hineinpasst.
* [18 Formate mit je zwei Schriften](formate.csv) mit Fehlerzahl, größtem Überstand und kleinster Schriftgröße.

| Bei 568 × 320 passt die Durchsage nicht | Vorher | Nachher |
| --- | ---: | ---: |
| Liberation Sans | 22 | 0 |
| DejaVu Sans | 418 | 0 |

Gemessen wurden die tatsächlichen Kästen im Browser, einmal mit der automatischen Stufenwahl und einmal in der engsten Stufe. Die Prüfung zählt einen Text nur einmal, auch wenn er mehrere Grenzen verletzt. Sie berücksichtigt zusätzlich die vier Fahrtasten und den Hinweis zum Wischen. Für die Textvorlagen wurden lange Namen aus dem Spiel eingesetzt. Die Liste enthält je Vorlage eine Fassung, keine Kombinationen aller möglichen Namen.

Die 53.244 Kombinationen aus Text, Schrift und Format beziehen sich auf die Sprachdurchsagen. Andere Einblendungen wie BrunnenTV und das Sprachstudio gehören nicht zu dieser Messreihe.

# Die Reise (Auftrag „Reise“, 17.11.2026)

Nur der Abschnitt, auf den der Code verweist.

## A5. Akku, Laden und Bananensaft

Ursprünglich (17.11.2026): „Den Bananensaft und das Aufladen der Akkus soll es auf der Autobahn-Tanke geben. Dort
kann sich Adam auch gleich Popcorn mit der Strom-Tankstelle machen.“ Stand heute, mit den späteren Entscheidungen:

- Der Wagen ist ein Model 3 Long Range (75 kWh). Ein voller Akku reicht für etwa 8 bis 12 Minuten zügiger Fahrt
  (Entscheidung vom 19.11.2026, `tools/journey-test.mjs` prüft es); Streamen verbraucht auch im Stand etwas.
  „Akku leer“ beendet den Stream.
- Auf der Straße liegen keine Laderinge und kein Bananensaft mehr, nur Koriander (das „Nein!“-Pickup).
- Geladen wird in den **Ladeparks** an Autobahn-Ausfahrten und Rasthöfen (`src/map/parks.js`, 27.11.2026: Abdeckung
  so, dass man fast überall einen erreicht, `tools/laden-test.mjs`) und an der **Ladesäule jedes Orts** auf dem Weg
  (20.11.2026). Laden kostet Geld und steht auf der Rechnung (25.11.2026).
- Wird der Akku knapp, nennt OMI den nächsten Ladeplatz in Reichweite mit Entfernung (`src/game/akku.js`); ein
  Ladestopp lässt sich einplanen, das Navi kündigt ihn an wie eine Ausfahrt.
- Taste L nimmt den nächsten Ladeplatz der ganzen Karte, den der Akku schafft, auch abseits des Wegs; einer am Weg geht
  vor, wenn er höchstens 5 km weiter weg ist (11.12.2026 und 1.1.2027, `tools/ladewahl-test.mjs`).
- Der Stopp ist eine kurze, überspringbare Szene: andocken, Zeitraffer, Mini Adam holt einen Bananensaft (danach
  ein paar Sekunden Zuckerschub) und macht Popcorn an der Säule – der Klassiker „Haushaltsgeräte an der E-Säule
  testen“. Die Popcornmaschine gibt es nur in dieser Szene (Adam bringt sie mit, 25.11.2026).
- Reparaturen und Schäden: siehe `src/game/damage.js` und die Rechnung je Runde.

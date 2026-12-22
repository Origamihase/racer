# Fahrsteuerung – technische Übergabe für Claude Code

Ausgangspunkt ist [`ba93523`](https://github.com/Origamihase/racer/commit/ba93523782c8f1fa741e65e9d651f218815f5d2f).
Die Spielregel steht in [COMMON.md §10](../plan/COMMON.md#10-wer-fährt-strom-und-bremse-kommen-nur-vom-spieler-14122026-bindend).
Jedes Bremsen schaltet den Tempomaten aus. Tastatur und Touch bauen die Pedalkraft beim Halten auf, analoge Trigger wirken direkt.
Tastenbelegung, Kennlinien und gespeicherte Spielstände bleiben unverändert. Die [Bedienungsanleitung](../README.md#steuerung)
nennt jetzt auch das Steuerkreuz zum Lenken, die Touch-Lenkfläche, Kaugummiautomat, Radio und Tipps. Der veraltete
Hinweis zum Überspringen von BrunnenTV ist entfernt. Die Szenenlogik bleibt unverändert.

## Was sich nachstellen ließ

| Situation | Verhalten auf dem Ausgangsstand | Verhalten nach der Änderung |
| --- | --- | --- |
| Bei 90 km/h mit Tempomat die Bremse von 10 bis 35 ms eines 50-ms-Schritts drücken | Am Ende war die Taste schon los. Das Spiel hielt weiter 90 km/h. | Der Wagen bremst für 25 ms. Der Tempomat bleibt anschließend aus. |
| Trigger auf 90 % halten, dann die Bremstaste drücken | Im ersten 20-ms-Schritt sank die Bremskraft auf rund 30 %. | Die stärkere Eingabe gewinnt auch während des Aufbaus der Tastenkraft. Dasselbe gilt für Strom. |
| Bei aktivem „Spurwechsel per Tipp“ kurz lenken und den Fokus verlieren, einen Fingerabbruch erhalten oder das Pad trennen | Die erzwungene Freigabe wurde als Tipp gewertet. | Der Druck endet ohne neuen Spurwechsel. Ein bereits ausgelöster Spurwechsel läuft weiter. |
| In einem Dokument mit gesperrtem Gamepad-Zugriff spielen | `navigator.getGamepads()` konnte in jedem Schritt einen `SecurityError` werfen und die gesamte Verarbeitung des Bildes unterbrechen. | Fahrt und Menü bleiben mit den anderen Eingabegeräten bedienbar. |

## Weg durch den Code

1. [`src/input.js`](../src/input.js) erfasst Tastatur und [`src/ui/touch.js`](../src/ui/touch.js) die Finger auf den Pedalen.
   `Input.recordPedals(t)` speichert den gemeinsamen Zustand **vor** jeder Änderung mit Zeitstempel in Millisekunden.
   Zwei Finger auf einem Pedal, W zusammen mit ↑ oder ein Finger zusammen mit W ergeben durchgehend einen Druck.
2. `Input.poll(t)` ruft `takePedals` mit der Endzeit des jeweiligen Simulationsschritts auf. Das wiederverwendete
   `pedalLog` enthält pro Änderung `{ until, gas, brake }`. Die beiden booleschen Werte gelten vom vorigen Ende
   bis zum Anteil `until` zwischen 0 und 1. Den Rest des Schritts beschreiben `gasKey` und `brakeKey`.
   Spätere Änderungen warten auf ihren Schritt. Verspätete Ereignisse fallen auf den Anfang, in Zustellreihenfolge.
3. [`src/main.js`](../src/main.js) reicht das Protokoll und die analogen Werte `gasTrigger` und `brakeTrigger` über
   `Game.update` an [`Player.update`](../src/game/player.js) weiter. Das Protokoll gilt nur bis zur nächsten Abfrage.
   Aufrufer mit ausschließlich `throttle` und `brake` verwenden weiterhin einen Abschnitt für den gesamten Schritt.
   Der Debug-Autopilot in [`src/main/fahrt.js`](../src/main/fahrt.js) verwirft die Pedaleingabe nur bei voller Übernahme.
   Bei `__MA.xxl.auto = 'lenken'` bleiben die Pedale beim Spieler.
4. `Player.applyPedals` berechnet die Tastenkraft in der zeitlichen Mitte des Abschnitts und vergleicht sie dann mit dem Trigger.
   Innerhalb des Abschnitts teilen Lenkeingaben und die maximale Schrittweite der Physik die Zeit weiter auf.
   Bei gleich datiertem Drücken und Loslassen wird keine Bremszeit erfunden. Der Tempomat geht trotzdem aus.
5. `Input.releaseAll` verwirft beim Fokusverlust und beim Schließen der Pause offene Pedalereignisse und Wischwünsche.
   Bei einem abgebrochenen Lenkdruck setzt `steerCancelled` die Taste in [`SteerControl.cancelPress`](../src/game/steering.js)
   zurück. Ein reguläres `pointerup` zählt weiter als Loslassen, ein nachfolgendes `lostpointercapture` wirkt kein zweites Mal.
   Für nicht abbrechbare `touchend`-Ereignisse entfällt der Aufruf von `preventDefault`.

Pro Schritt lesen Fahrt, Menü und Vibration dieselbe Gamepad-Liste. `Input.readGamepads` merkt sich eine Sperre
durch `SecurityError` für die Lebensdauer der Eingabeinstanz. Nach anderen Ausnahmen versucht es die Abfrage im nächsten
Schritt erneut. Ein ausgefallenes Gerät hält keine Taste fest. Die Abfrage ist optional und bleibt wie eine fehlende
Schnittstelle ohne Fehlerkasten. Der Eintrag in `STILL` in [`fehlerkasten-test.mjs`](fehlerkasten-test.mjs) umfasst
genau diesen Browseraufruf. Die Auswertung der Knöpfe und die Fahrphysik liegen außerhalb des `try`-Blocks.
Der Browser liefert Gamepads als Momentaufnahme.
Ein vollständig zwischen zwei Abfragen liegender Gamepad-Druck kann deshalb weiterhin unbemerkt bleiben.

## Prüfung und Gegenprobe

Vom Projektstamm aus mit Node.js 22 wie in der CI oder mit Node.js 24 ausführen.

```sh
npm ci
npm run build
npm test -- pedale steer touch menues fahrgefuehl rueckwaerts mindestbrowser fehlerkasten
npm run lint
```

Der direkte Vergleich mit dem ursprünglichen Code benötigt nur die beiden neuen bzw. erweiterten Prüfstände und
die bereits installierten Abhängigkeiten. In einem frischen, benachbarten Verzeichnis bleiben die eigenen Änderungen unberührt.

```sh
git worktree add --detach ../racer-vergleich ba93523
ln -s "$PWD/node_modules" ../racer-vergleich/node_modules
cp tools/pedale-test.mjs tools/touch-test.mjs ../racer-vergleich/tools/
node ../racer-vergleich/tools/pedale-test.mjs
node ../racer-vergleich/tools/touch-test.mjs
```

Beide Befehle sollen am Ausgangsstand fehlschlagen. Dort scheiterten 24 von 29 Pedalprüfungen und 28 von 120
Touch-Prüfungen. In der korrigierten Fassung sollen beide ohne Fehler durchlaufen. `steer-test` prüft zusätzlich
Tastatur, getrennte Gamepads und echte Folgetipps. `menues-test` simuliert einen vorübergehenden Gerätefehler,
die Rückkehr des Pads und anschließend eine dauerhafte Sperre.

Für den vollständigen Lauf und die Browserprüfungen gelten die [Prüfregeln](PRUEFEN.md).

```sh
npm test
npx playwright install --only-shell chromium
npm run smoke
npm run pedal
```

Die Browser-Probe hält die Bildschleife über `?debug` an und drückt ↓ zwischen zwei Aufrufen von `__MA.step`.
Sie prüft die Änderung am echten Tempomaten, den Übergang in die Pause und die Zahl der Gamepad-Abfragen bei
gesperrter API. [`src/main/pruefstand.js`](../src/main/pruefstand.js) liefert dafür den Pausenzustand über
`__MA.paused`. Die Pedal-Probe fährt zusätzlich die festgelegten Strecken. Sie ersetzt die Pedale nach
`Input.poll` und kann deshalb allein keine verlorenen Tastendrücke erkennen.

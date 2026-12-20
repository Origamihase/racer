# Übergabe für Claude Code

## Eingaben – älterer Entwurf

- **PR / Commit & Datum** [#285](https://github.com/Origamihase/racer/pull/285) · `68733d8` · 20.12.2026
- **Kategorie:** Bugfix
- **Root Cause / Ausgangslage:** `src/input.js` (`poll`, `releaseAll`) und `src/game/player.js` (`update`) verloren kurze Pedalimpulse und werteten einen Abbruch als Lenktipp. Auch eine gesperrte Gamepad-Abfrage unterbrach das Bild.
- **Änderung:** Der Entwurf erfasst die Dauer digitaler Pedalimpulse, trennt Abbruch und Loslassen und fängt die Gamepad-Sperre ab. Einzelheiten stehen in [tools/EINGABE.md im Entwurf](https://github.com/Origamihase/racer/blob/68733d8064115d76947cbf810c8c339451998144/tools/EINGABE.md).
- **Verifikation:** `npm run map`, `npm run build`, `npm run lint`, `PRUEF_JOBS=1 npm test -- pedale steer touch menues fahrgefuehl rueckwaerts mindestbrowser fehlerkasten` grün. Gegenprobe auf `ba93523` mit 24 Pedal- und 28 Touch-Fehlern. Lokal Zeitüberschreitung beim Bildschirmfoto von `TMPDIR=/workspace/scratch SMOKE_BILD=../scratch/smoke.png npm run smoke`. [CI](https://github.com/Origamihase/racer/actions/runs/50678905695) einschließlich Browser-Probe grün, 161/161 Prüfstände, 64/64 Pedalprüfungen, acht Spielminuten, 35 unveränderte Halte.
- **Folgehinweise für Claude Code:** Entwurf vor der Eingrenzung auf rein technische Änderungen. Offen lassen. Der neue Eingabeablauf berührt das Fahrgefühl und braucht eine unabhängige Durchsicht. Die Gamepad-Sperre wird separat behandelt.

## Letzten gelungenen Bau erhalten

- **PR / Commit & Datum** [#286](https://github.com/Origamihase/racer/pull/286) · `0825537` · 20.12.2026
- **Kategorie:** Build/Tooling
- **Root Cause / Ausgangslage:** `build.mjs`, `bauen` und `--watch`. esbuild schrieb die Datei schon vor der Prüfung auf Warnungen. Bei einem fehlenden Export von three.js enthielt die lokale game.js anschließend einen Aufruf von `new (void 0)`.
- **Änderung:** Beide Wege bauen im Speicher. `ausgeben` prüft das Ergebnis und ersetzt das Ziel durch Umbenennen der fertig geschriebenen Datei im selben Dateisystem. Prüfstände mit `write: false` schreiben weiterhin nichts.
- **Verifikation:** `TMPDIR=/workspace/scratch node tools/auslieferung-test.mjs` auf `ba93523` mit der neuen Gegenprobe zweimal rot, danach 42/42 grün. Vorher und nachher `GITHUB_SHA=ba93523 npm run build`, verglichen mit `cmp ../game-vorher.js docs/game.js` bytegleich. Lokaler Hilfslauf `node ../watch.mjs` mit `node build.mjs --watch` im Testverzeichnis, gültig → Warnung → Syntaxfehler → Korrektur, nur gültige Fassungen übernommen. `npm run build`, `node tools/ci-test.mjs` (37/37), `nice -n 19 npm run lint`, `PRUEF_JOBS=1 nice -n 19 npm test -- auslieferung mindestbrowser testlauf4` grün. [CI](https://github.com/Origamihase/racer/actions/runs/50683251413) 160/160, alle sieben Jobs grün, 35 Halte und Zufallsfolge unverändert. Merge `799b126`.
- **Folgehinweise für Claude Code:** Die Größenanzeige von esbuild (4,8 MB) gab es bereits. Das Projekt erzeugt eine Datei, auch die Quellkarte beim Entwickeln steckt darin. Bei mehreren Dateien wäre das Ersetzen je Datei atomar. Die lokale Kopie und das Watch-Hilfsskript liegen außerhalb des Repos, die dauerhafte Gegenprobe in `tools/auslieferung-test.mjs`.

## Gesperrte Gamepad-Abfrage

- **PR / Commit & Datum** [#287](https://github.com/Origamihase/racer/pull/287) · `019b186` · 20.12.2026
- **Kategorie:** Bugfix
- **Root Cause / Ausgangslage:** `src/input.js` (`poll`, `rumble`) und `src/main.js` (`pollMenuPad`) fragten die Geräte getrennt ab. Bei gesperrtem Zugriff warf schon der erste Aufruf in jedem Schritt. Die Spielschleife erreichte die Fahrphysik und die Menübedienung nicht mehr.
- **Änderung:** `Input.readGamepads` liest einmal je Schritt. Bei Ausfall greift das vorhandene Loslassen getrennter Geräte. Nur ein `SecurityError` sperrt weitere Versuche für diese Seite. Menü und Rütteln nutzen denselben Stand. `fehlerkasten-test` erkennt genau den optionalen Browseraufruf als begründete Ausnahme.
- **Verifikation:** `node tools/menues-test.mjs` mit der neuen Gegenprobe auf `ba93523` rot (`InvalidStateError`). `npm run build`, `node tools/ci-test.mjs` (37/37), `npm run lint`, `PRUEF_JOBS=1 npm test -- menues steer touch fehlerkasten mindestbrowser` (5/5) grün. `node ../scratch/pad-zaehlen.mjs` verglich 10 000 Schritte mit wechselnden Knöpfen, Sticks und getrenntem Gerät, jeweils `poll` und `pollMenuPad`. 20 000 → 10 000 Abfragen bei identischen Eingaben und 6 516 identischen Menüaktionen. `TMPDIR=/workspace/scratch npm run dauerfahrt` grün, 8 Spielminuten, 12 km, höchstens 503 Geometrien und 134 Texturen. Nach Übernahme von #286 war das Bundle mit gleicher Versionsmarke bytegleich (`GITHUB_SHA=c234e8b npm run build`, `cmp ../scratch/game-pad-vorher.js docs/game.js`). `TMPDIR=/workspace/scratch node ../scratch/gamepad.mjs` mit `Permissions-Policy: gamepad=()` in Chromium grün, Pause am stehenden Kilometerzähler geprüft. `TMPDIR=/workspace/scratch npm run smoke` lokal zweimal über der Zeitgrenze, zuerst am Titel, einzeln nach dem Neuladen beim Start mit vollem Speicher (`browser-smoke.mjs`, Zeile 483).
- **Folgehinweise für Claude Code:** Aus #285 herausgelöst. Die dortigen Änderungen an Pedalen und Lenkung bleiben im Entwurf. Die lokalen Hilfsproben liegen außerhalb des Repos. Die dauerhafte Gegenprobe in `tools/menues-test.mjs` prüft auch die Rückkehr nach einem vorübergehenden Ausfall. Die Zeitgrenzen sind unverändert.

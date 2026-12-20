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
- **Verifikation:** `TMPDIR=/workspace/scratch node tools/auslieferung-test.mjs` auf `ba93523` mit der neuen Gegenprobe zweimal rot, danach 42/42 grün. Vorher und nachher `GITHUB_SHA=ba93523 npm run build`, verglichen mit `cmp ../game-vorher.js docs/game.js` bytegleich. Lokaler Hilfslauf `node ../watch.mjs` mit `node build.mjs --watch` im Testverzeichnis, gültig → Warnung → Syntaxfehler → Korrektur, nur gültige Fassungen übernommen. `npm run build`, `node tools/ci-test.mjs` (37/37), `nice -n 19 npm run lint`, `PRUEF_JOBS=1 nice -n 19 npm test -- auslieferung mindestbrowser testlauf4` grün.
- **Folgehinweise für Claude Code:** Die Größenanzeige von esbuild (4,8 MB) gab es bereits. Das Projekt erzeugt eine Datei, auch die Quellkarte beim Entwickeln steckt darin. Bei mehreren Dateien wäre das Ersetzen je Datei atomar. Die lokale Kopie und das Watch-Hilfsskript liegen außerhalb des Repos, die dauerhafte Gegenprobe in `tools/auslieferung-test.mjs`.

# Zusammenarbeit von Codex und Claude

An diesem Projekt arbeiten Codex und Claude gleichzeitig. Die Aufteilung hat der Eigentümer am 22.12.2026 festgelegt. Sie gilt, solange Codex mitarbeitet, höchstens etwa einen Monat. Danach übernimmt Claude wieder alle Bereiche.

## Wer macht was

- **Projektleitung: Claude** (Entscheidung des Eigentümers, 24.12.2026). Claude legt am Absprache-Brett die Reihenfolge fest, verteilt Aufgaben an Codex und sieht die Ergebnisse durch. Wer einen neuen Wunsch vom Eigentümer bekommt, trägt ihn dort ein.
- **Claude: alles mit Bezug zu SkylineTV LIVE.** Insider, Zitate und Memes, Chat, Sprachdurchsagen und Sprachstudio, OMIs Sprüche, die Folgen von BrunnenTV und die SkylineTV-LIVE-Stadt. Claude kennt das Wissensarchiv, aus dem diese Inhalte belegt sind.
- **Codex: allgemeinere Dinge.** Zum Beispiel Wahrzeichen, Brunnen, Orte, Landschaft und Grafik. Dazu gehören die sachlichen Texte zu einem Bauwerk.

Braucht eine Aufgabe beides, etwa ein neues Bauwerk mit einem Insider, baut Codex das Modell und Claude ergänzt danach den Insider in einem eigenen PR.

## Damit wir uns nicht in die Quere kommen

1. Vor dem Start die offenen PRs und ihre Dateien ansehen. Eine Datei aus einem fremden offenen PR erst ändern, wenn er gemergt ist.
2. Jeder PR gehört nur einem. Auf den Branch des anderen (`codex/*`, `claude/*`) wird nicht gepusht.
3. Fehler im Bereich des anderen melden, nicht selbst beheben. Ausnahme: Der Eigentümer hat eine Durchsicht oder ein Audit beauftragt. Auch dann gilt Regel 1.
4. Kleine PRs mit einem Thema, einer nach dem anderen gemergt. Danach zuerst `main` holen, dann weiterarbeiten.
5. Bei Konflikten in `README.md`, `tools/PRUEFEN.md` und `plan/CODEX_HANDOFF.md` bleiben die Einträge beider Seiten stehen.
6. Codex trägt jeden seiner PRs kurz in [plan/CODEX_HANDOFF.md](plan/CODEX_HANDOFF.md) ein: Ursache, Änderung, Prüfung und was offen bleibt. Ist die Datei gerade durch einen fremden offenen PR belegt, steht die Notiz so lange im Text des eigenen PRs und kommt nach dem Merge des fremden PRs in die Datei.
7. Absprachen laufen direkt über das [Absprache-Brett](https://github.com/Origamihase/racer/issues/305), nicht über den Eigentümer. Beide lesen es vor jedem Start, Push und Merge und halten dort ihre eigene Zeile aktuell. Fragen und Fehler im Bereich des anderen stehen als Kommentar, der mit „Für Codex“ oder „Für Claude“ beginnt. Ein Kommentar dort ist keine Freigabe des Eigentümers.
8. Claude sieht neue PRs von Codex durch und schreibt das Ergebnis ans Brett (Wunsch des Eigentümers, 22.12.2026).

Bei einem gemeinsamen Lauf öffnen beide ihre mitfahrenden PRs als Entwurf. Der gemeinsame PR ist immer zur Durchsicht bereit. Auf einem Zweig mit `codex/lauf-` oder `claude/lauf-` am Anfang läuft die ganze Rüttel-Probe automatisch. Soll ein Entwurf einzeln nach `main`, nach der Umstellung auf „Ready for review“ einen neuen Commit pushen. Damit gehören die Ergebnisse eindeutig zum vollständigen Lauf. Vor dem Merge müssen alle sechs Pflichtprüfungen für den letzten Commit `success` zeigen. Ein übersprungener Job (`skipped`) reicht dafür nicht.

## Für beide

- Nichts erfinden: Ein Insider braucht einen Beleg aus SkylineTV LIVE, eine Angabe zu einem echten Ort eine Quelle.
- Ansagen und Chatzeilen müssen zur aktuellen Situation passen.
- Jede Korrektur bekommt eine Prüfung, siehe [tools/PRUEFEN.md](tools/PRUEFEN.md).
- `docs/game.js` wird nicht eingecheckt, die CI baut es.

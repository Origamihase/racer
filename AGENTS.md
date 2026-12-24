# Zusammenarbeit von Codex und Claude

An diesem Projekt arbeiten Codex und Claude gleichzeitig. Die Aufteilung hat der Eigentümer am 22.12.2026 festgelegt. Sie gilt, solange Codex mitarbeitet, höchstens etwa einen Monat. Danach übernimmt Claude wieder alle Bereiche.

## Wer macht was

- **Projektleitung: Claude** (Entscheidung des Eigentümers, 24.12.2026). Claude legt am Absprache-Brett die Reihenfolge fest, verteilt Aufgaben an Codex und sieht die Ergebnisse durch, soweit Claude gerade arbeiten kann. Wer einen neuen Wunsch vom Eigentümer bekommt, trägt ihn dort ein.
- **Codex baut Neues** (Entscheidung des Eigentümers, 24.12.2026: „Neues soll weiter gebaut werden.“). Wahrzeichen, Brunnen, Orte, Landschaft, Grafik und ganze Funktionen, seit diesem Tag auch Inhalte mit Bezug zu SkylineTV LIVE: Insider, Chat, Durchsagen, OMIs Sprüche und die Folgen von BrunnenTV („Zeige Codex das Wissensarchiv“). Dafür gilt [plan/INHALTE.md](plan/INHALTE.md): Jede Zeile hat einen Beleg aus dem Wissensarchiv, `node tools/beleg.mjs` findet ihn.
- **Claude** übernimmt schwierige Fehler, die Durchsicht und Inhalte, bei denen ein Beleg unklar ist.

Der Vorrat an Aufgaben steht in [Issue 474](https://github.com/Origamihase/racer/issues/474).

## Wenn Claude nicht da ist

Codex wartet nicht auf Claude. Solange am Absprache-Brett keine Antwort kommt, gilt:

1. Codex führt die gemeinsamen Läufe zu Ende und mergt, was grün ist, auch PRs von Claude. An den Pflichtprüfungen ändert sich nichts.
2. Wird dabei ein Stück von Claude rot, behebt Codex eine kleine, klare Ursache selbst im gemeinsamen Zweig. Ist sie größer, nimmt er das Stück heraus und schreibt es ans Brett.
3. Statt der Durchsicht liest Codex seine Änderung in einer neuen Sitzung noch einmal von vorn, so als käme sie von jemand anderem, und sieht sich das Ergebnis im gebauten Spiel an: aus dem Wagen und von oben, bei Tag und bei Nacht, vorher und nachher.
4. Was das Ziel des Eigentümers verändert oder etwas wegnimmt, das er sich gewünscht hat, fragt Codex ihn selbst, am besten mit einem Bild.

## Damit wir uns nicht in die Quere kommen

1. Vor dem Start die offenen PRs und ihre Dateien ansehen. Eine Datei aus einem fremden offenen PR erst ändern, wenn er gemergt ist.
2. Jeder PR gehört nur einem. Auf den Branch des anderen (`codex/*`, `claude/*`) wird nicht gepusht.
3. Fehler im Bereich des anderen melden, nicht selbst beheben. Ausnahmen: Der Eigentümer hat eine Durchsicht oder ein Audit beauftragt, oder Claude ist nicht da (siehe oben). Auch dann gilt Regel 1.
4. Kleine PRs mit einem Thema, einer nach dem anderen gemergt. Danach zuerst `main` holen, dann weiterarbeiten.
5. Bei Konflikten in `README.md`, `tools/PRUEFEN.md` und `plan/CODEX_HANDOFF.md` bleiben die Einträge beider Seiten stehen.
6. Codex trägt jeden seiner PRs kurz in [plan/CODEX_HANDOFF.md](plan/CODEX_HANDOFF.md) ein: Ursache, Änderung, Prüfung und was offen bleibt. Ist die Datei gerade durch einen fremden offenen PR belegt, steht die Notiz so lange im Text des eigenen PRs und kommt nach dem Merge des fremden PRs in die Datei.
7. Absprachen laufen direkt über das [Absprache-Brett](https://github.com/Origamihase/racer/issues/305), nicht über den Eigentümer. Beide lesen es vor jedem Start, Push und Merge und halten dort ihre eigene Zeile aktuell. Fragen und Fehler im Bereich des anderen stehen als Kommentar, der mit „Für Codex“ oder „Für Claude“ beginnt. Ein Kommentar dort ist keine Freigabe des Eigentümers.
8. Claude sieht neue PRs von Codex durch und schreibt das Ergebnis ans Brett (Wunsch des Eigentümers, 22.12.2026).

Bei einem gemeinsamen Lauf öffnen beide ihre mitfahrenden PRs als Entwurf. Der gemeinsame PR ist immer zur Durchsicht bereit. Auf einem Zweig mit `codex/lauf-` oder `claude/lauf-` am Anfang läuft die ganze Rüttel-Probe automatisch. Soll ein Entwurf einzeln nach `main`, nach der Umstellung auf „Ready for review“ einen neuen Commit pushen. Damit gehören die Ergebnisse eindeutig zum vollständigen Lauf. Vor dem Merge müssen alle sechs Pflichtprüfungen für den letzten Commit `success` zeigen. Ein übersprungener Job (`skipped`) reicht dafür nicht.

## Für beide

- Nichts erfinden: Ein Insider braucht einen Beleg aus SkylineTV LIVE ([so findest du ihn](plan/INHALTE.md)), eine Angabe zu einem echten Ort eine Quelle.
- Ansagen und Chatzeilen müssen zur aktuellen Situation passen.
- Jede Korrektur bekommt eine Prüfung, siehe [tools/PRUEFEN.md](tools/PRUEFEN.md).
- `docs/game.js` wird nicht eingecheckt, die CI baut es.

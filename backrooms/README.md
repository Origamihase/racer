# Back Rooms

Hier liegt, was nicht zum Spiel gehört, aber zu gut ist, um verloren zu gehen. Nichts in diesem Ordner wird gebaut, getestet oder auf GitHub Pages veröffentlicht.

## wissensarchiv/ – SkylineTV-Wissensarchiv

Ziel: „soviel wie möglich an SkylineTV-Live-Wissen sammeln“. Der Stand vom 01.12.2026 umfasst fünf Quellen mit zusammen 21.301 Einträgen, jeder mit Quelle:

- **YouTube:** Der Kanal @SkylineTV ist komplett erfasst, 623 Videos. Davon sind 592 vollständig gelesen: 583 über YouTube-Transkripte und 9 über Gemini-Transkripte von Michael. Für 31 lange Aufzeichnungen von 2017/18 gibt es bei YouTube keine Untertitel. Sie werden seit dem 30.11.2026 auf Michaels Laptop mit Whisper aus der Tonspur abgetippt; 4 sind schon eingelesen (Coburg, Dortmund, Hamburg, Augsburg). Danach folgen die noch verfügbaren Twitch-Videos und Clips von skylinetvlive.
- **SkylineTV-Wiki:** Der Export vom 15.11.2026 ist vollständig gelesen, 1.863 Seiten mit Inhalt.
- **Presse:** 40 selbst recherchierte Berichte und 153 weitere aus Michaels Gemini-Pressespiegel. Bei jedem steht, ob der Link geprüft wurde.
- **Podcast:** Henke's Corner #72 (funk), die einzige Podcastfolge mit Adam, vollständig ausgewertet.
- **Nachrufe:** Reaktionen anderer Streamer auf Adams Tod (Zusammenschnitt X24jN1hYF_U), 21 Einträge, alle „[kein Gag]“. Festgehalten ist vor allem, was über sein Werk gesagt wurde. Auf Michaels Wunsch hier im Archiv.

Lebensdaten laut Michael: 03.10.1988 bis 18.10.2026. Abweichende Angaben in einzelnen Quellen sind dort vermerkt.

| Datei | Inhalt |
|---|---|
| `AUSWAHL.md` | 59 nummerierte Vorschläge fürs Spiel mit Status (neu / teilweise drin); Michael entscheidet |
| `pruefung/erfunden-*.md` | Prüfung vom 29.11.2026: Inhalte im Spiel ohne SkylineTV-Bezug (umgesetzt in PR #115) |
| `youtube/themen/*.md` | Themenübersichten: Running Gags, Personen, Mechaniken, Orte und Brunnen, Adam und SkylineTV |
| `youtube/befunde/paket-NN.md` | Befunde pro Video, Einträge `[Gag\|Ort\|Brunnen\|Person\|Mechanik\|Fakt\|Idee] mm:ss – …` |
| `youtube/eintraege.json`, `youtube/videos.json` | alle YouTube-Einträge maschinenlesbar und der Index aller 623 Videos |
| `wiki/befunde/paket-NN.md`, `wiki/seiten.json`, `wiki/pakete.json` | Befunde pro Wiki-Seite, Seitenliste, Lesepakete |
| `presse/befunde.md` | Presseberichte mit Link, Prüfvermerk und Widersprüchen; `Pressespiegel-Gemini.txt` ist Michaels Vorlage |
| `podcast/befunde.md` | Henke's Corner #72, Einträge mit Zeitstempel |
| `nachrufe/befunde.md` | Nachrufe und Reaktionen, nur Wissen, nie im Spiel |
| `youtube/seite/` | die durchsuchbare Archivseite (`index.html` + `archiv.json`, gebaut mit `youtube/site2.py` aus allen Quellen) |
| `youtube/gemini/GEMINI-PROMPT.md` | Prompt, mit dem Michael fehlende Transkripte mit Gemini erstellt |
| `LESEAUFTRAG.md`, `wiki/LESEAUFTRAG.md`, `youtube/themen/AUFTRAG.md` | Aufträge, nach denen gelesen und zusammengefasst wurde |
| `youtube/*.py`, `wiki/*.py` | Werkzeuge: `ingest.py`, `gemini_ingest.py` und `whisper_ingest.py` (Transkripte → Archiv), `batch.py`/`mark.py` (Lesepakete), `sammeln.py`, `site2.py`, `wiki_ingest.py`, `wiki_pakete.py` |

Rohtexte sind absichtlich nicht im Repository, weil das Repository öffentlich ist: YouTube-, Whisper- und Podcast-Transkripte, Wiki-Seiten im Volltext und das Pressespiegel-PDF. Sie liegen weiter in den Projektdateien (`youtube/roh/`, `wiki/roh/`, `podcast/roh/`).

Markierungen: Einträge mit „[kein Gag]“ bleiben als Wissen erhalten, kommen aber nie ins Spiel. Dazu gehören Adams Tod, „Zukunftsadam“, Politik, echte Marken, Gesundheit echter Menschen, Privates Dritter und Streit mit anderen Personen. Echte Personen erscheinen im Spiel nur unter Parodienamen.

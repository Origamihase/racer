# Back Rooms

Hier liegt, was nicht zum Spiel gehört, aber zu gut ist, um verloren zu gehen. Nichts in diesem Ordner wird gebaut, getestet oder auf GitHub Pages veröffentlicht.

## wissensarchiv/ – SkylineTV-Wissensarchiv

Ziel: „soviel wie möglich an SkylineTV-Live-Wissen sammeln“. Stand 29.11.2026: Der YouTube-Kanal @SkylineTV ist komplett erfasst. Das sind 623 Videos, Livestreams und Shorts. Für 583 davon gibt es ein Transkript, und alle 583 wurden vollständig gelesen. Daraus sind 14.887 Einträge mit Video-Link und Zeitstempel entstanden.

| Datei | Inhalt |
|---|---|
| `AUSWAHL.md` | 59 nummerierte Vorschläge fürs Spiel mit Status (neu / teilweise drin) – Michael entscheidet |
| `youtube/themen/*.md` | Themenübersichten: Running Gags (176), Personen (59), Mechaniken (55), Orte und Brunnen (119), Adam und SkylineTV (89) |
| `youtube/befunde/paket-NN.md` | Befunde pro Video (Kurzinhalt plus Einträge `[Gag\|Ort\|Brunnen\|Person\|Mechanik\|Fakt\|Idee] mm:ss – …`) |
| `youtube/eintraege.json` | alle Einträge maschinenlesbar (aus `sammeln.py`) |
| `youtube/videos.json` | Index aller 623 Videos (Titel, Datum, Art, Länge, Transkript ja/nein) |
| `youtube/seite/` | durchsuchbare Archivseite (`index.html` + `archiv.json`, gebaut mit `site.py`) |
| `youtube/gemini/GEMINI-PROMPT.md` | Prompt, um die 40 Videos ohne Transkript mit Gemini nachzuholen |
| `LESEAUFTRAG.md`, `youtube/themen/AUFTRAG.md` | Aufträge, nach denen gelesen und zusammengefasst wurde |
| `youtube/*.py` | Werkzeuge: `ingest.py` (Rohdaten → Transkripte und Index), `batch.py`/`mark.py` (Lesepakete), `sammeln.py`, `site.py` |

Die Rohtranskripte (`youtube/roh/`, rund 13 Millionen Zeichen) sind absichtlich nicht im Repository. Sie geben fremde Videos wörtlich wieder, und das Repository ist öffentlich. Sie liegen weiter in den Projektdateien.

Markierungen: Einträge mit „[kein Gag]“ (Adams Tod, „Zukunftsadam“, Politik, echte Marken, Gesundheit echter Menschen, Privates Dritter) bleiben als Wissen erhalten, kommen aber nie ins Spiel. Echte Personen erscheinen im Spiel nur unter Parodienamen.

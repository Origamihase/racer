# Back Rooms

Hier liegt, was nicht zum Spiel gehört, aber zu gut ist, um verloren zu gehen. Nichts in diesem Ordner wird gebaut, getestet oder auf GitHub Pages veröffentlicht.

## wissensarchiv/ – SkylineTV-Wissensarchiv

Ziel: „soviel wie möglich an SkylineTV-Live-Wissen sammeln“. Der Stand vom 26.12.2026 umfasst acht Quellen mit zusammen 46.108 Einträgen, jeder mit Quelle:

- **YouTube:** Der Kanal @SkylineTV ist komplett erfasst, 623 Videos. Alle 623 sind vollständig gelesen: 583 über YouTube-Transkripte, 9 über Gemini-Transkripte von Michael und 31 lange Aufzeichnungen von 2017/18 über Whisper. Whisper tippt auf Michaels Laptop die Tonspur ab. Darin steckt unter anderem die Entstehung von BrunnenTV (Augsburg, 04.05.2017).
  Vom 22. bis 26.12.2026 kam die zweite Lesung dazu: 603 Videos noch einmal von der ersten bis zur letzten Minute, 332 davon mit YouTube-Untertiteln und Whisper-Text nebeneinander. Das brachte 12.800 neue Einträge (`paket-70.md` bis `paket-161.md`) und 4.936 Berichtigungen. Von den übrigen 20 Videos hat YouTube 19 nicht zum Transkribieren herausgegeben, eines bleibt bewusst außen vor.
- **Interviews, Gastauftritte und Adams Zweitkanal:** 39 Videos von anderen YouTube-Kanälen, 469 Einträge. Darin stehen die 21 Videos auf Adams Zweitkanal und ein Teststream aus dem ICE (`gast/befunde/paket-01.md`), dazu Interviews und Auftritte von 2016 bis 2025, zum Beispiel HPR und Sprechplanet (`paket-02.md`).
- **Twitch:** Alle 1.018 Clips und 7 VODs von skylinetvlive (2019 bis 2026), abgetippt mit Whisper, 2.374 Einträge (`twitch/befunde/paket-01.md` bis `paket-05.md`, nach Datum geordnet). Am 23.12.2026 ein zweites Mal gelesen: 707 Notizen berichtigt, alle Zitate mit den Abschriften verglichen. Bei 975 Clips steht jetzt der Stream, aus dem sie stammen, bei 304 dieselbe Stelle im YouTube-Video. Ein VOD (1134958247) ist nur für Abonnenten und fehlt.
- **BrunnenTV-Kanal:** Alle 94 Videos des Kanals @BrunnenTV (2017 bis 2022), abgetippt mit Whisper, 365 Einträge (`brunnentv/befunde.md`), mit einer Auswertung des Formats am Ende.
- **SkylineTV-Wiki:** Der Export vom 15.11.2026 ist vollständig gelesen, 1.863 Seiten mit Inhalt, zusammen 6.062 Einträge. Alle 1.111 Streams der Streamliste haben einen Eintrag, auch die, zu denen das Wiki nur Tag, Ort, Gäste und Zahlen kennt (`wiki/befunde/paket-09.md`). Die Auswertung der Liste steht als Kapitel „SkylineTV LIVE in Zahlen“ in `youtube/themen/adam-und-skylinetv.md`.
- **Presse:** 41 selbst recherchierte Berichte (dazu der StreamRecorder-Profiltext) und 153 weitere aus Michaels Gemini-Pressespiegel. Bei jedem steht, ob der Link geprüft wurde.
- **Podcast:** Henke's Corner #72 (funk), die einzige Podcastfolge mit Adam, vollständig ausgewertet und zweimal gelesen, 308 Einträge.
- **Nachrufe:** Reaktionen anderer Streamer auf Adams Tod (Zusammenschnitt X24jN1hYF_U und vier Videos fremder Kanäle), der Jahresrückblick von Simplicissimus (7HxkY_QPg7U), Knossis Abschiedsstream, sein Erinnerungsvideo „Die besten Momente von Adam & Knossi“ (TpIb4HGHoDU) Verenas Streams und das Winter-Event in Bispingen vom Dezember 2026, zusammen 449 Einträge. Alles zu Tod und Trauer ist „[kein Gag]“. Verena erzählt dort freiwillig öffentlich, wie sie und Adam sich kennengelernt haben (TwitchCon Paris 2023, das „Date, das gar kein Date war“, der erste Kuss). Diese Geschichten dürfen laut Michael ins Spiel. Alle Beteiligten haben ihre Geschichten selbst öffentlich erzählt; auf Michaels Wunsch stehen sie hier im Archiv.

Lebensdaten laut Michael: 03.10.1988 bis 18.10.2026. Abweichende Angaben in einzelnen Quellen sind dort vermerkt.

| Datei | Inhalt |
|---|---|
| `AUSWAHL.md` | 59 nummerierte Vorschläge fürs Spiel mit Status (neu / teilweise drin); Michael entscheidet |
| `pruefung/erfunden-*.md` | Prüfung vom 29.11.2026: Inhalte im Spiel ohne SkylineTV-Bezug (umgesetzt in PR #115) |
| `youtube/themen/*.md` | Themenübersichten: Running Gags, Personen, Mechaniken, Orte und Brunnen, Adam und SkylineTV, mit Belegen aus Videos, Twitch-Clips, dem Podcast und dem Wiki |
| `youtube/themen/_eingang/*.txt` | die Einträge aus `paket-01.md` bis `paket-69.md` nach Art sortiert, Vorlage der Themenübersichten |
| `youtube/befunde/paket-NN.md` | Befunde pro Video, Einträge `[Gag\|Ort\|Brunnen\|Person\|Mechanik\|Fakt\|Idee] mm:ss – …`; ab `paket-70.md` die zweite Lesung. „(Whisper)“ am Ende heißt: beim zweiten Lesen gefunden, der Wortlaut folgt dem Whisper-Text |
| `youtube/eintraege.json`, `youtube/videos.json` | alle YouTube-Einträge maschinenlesbar und der Index aller 623 Videos (`datum` = hochgeladen, `stream` = Tag des Streams, `stream_quelle` = woher er bekannt ist) |
| `wiki/befunde/paket-NN.md`, `wiki/seiten.json`, `wiki/pakete.json` | Befunde pro Wiki-Seite, Seitenliste, Lesepakete |
| `presse/befunde.md` | Presseberichte mit Link, Prüfvermerk und Widersprüchen; `Pressespiegel-Gemini.txt` ist Michaels Vorlage |
| `podcast/befunde.md` | Henke's Corner #72, Einträge mit Zeitstempel |
| `gast/befunde/paket-NN.md` | Befunde zu Adams Zweitkanal, zu Interviews und zu Auftritten auf anderen YouTube-Kanälen |
| `nachrufe/befunde.md`, `nachrufe/paket-NN.md` | Nachrufe, Knossis und Verenas Streams; Trauer nur Wissen, Kennenlern-Geschichten fürs Spiel freigegeben |
| `twitch/befunde/paket-NN.md` | Befunde zu Twitch-Clips und -VODs von skylinetvlive |
| `brunnentv/befunde.md`, `brunnentv/liste.txt` | Befunde zu allen 94 Videos des Kanals @BrunnenTV, mit Formatauswertung |
| `youtube/seite/` | die durchsuchbare Archivseite (`index.html` + `archiv.json`, gebaut mit `youtube/site2.py` aus allen Quellen); ein Klick auf einen Tag zeigt alles, was es zu diesem Stream gibt |
| `youtube/gemini/GEMINI-PROMPT.md` | Prompt, mit dem Michael fehlende Transkripte mit Gemini erstellt |
| `LESEAUFTRAG.md`, `wiki/LESEAUFTRAG.md`, `youtube/themen/AUFTRAG.md` | Aufträge, nach denen gelesen und zusammengefasst wurde |
| `youtube/*.py`, `wiki/*.py` | Werkzeuge: `ingest.py`, `gemini_ingest.py` und `whisper_ingest.py` (Transkripte → Archiv), `batch.py`/`mark.py` (Lesepakete), `sammeln.py`, `site2.py`, `wiki_ingest.py`, `wiki_pakete.py`, `streamdaten.py` (schreibt `wiki/befunde/paket-09.md`) und `streamzahlen.py` (schreibt das Kapitel „SkylineTV LIVE in Zahlen“) |

Rohtexte sind absichtlich nicht im Repository, weil das Repository öffentlich ist: YouTube-, Twitch-, Whisper- und Podcast-Transkripte, Wiki-Seiten im Volltext und das Pressespiegel-PDF. Sie liegen weiter in den Projektdateien (`youtube/roh/`, `wiki/roh/`, `podcast/roh/`, `whisper/`). Der Ordner hier ist eine Kopie, geändert wird in den Projektdateien.

Nachnamen, Adressen, Telefonnummern und PINs von Privatpersonen gehören nicht hierher, auch wenn sie im Stream zu hören waren. Wer doch auf eine Stelle stößt, kürzt sie („Frau L.“).

Datum: Jeder Beleg aus einem Video trägt den Tag des Streams, nicht den des Hochladens. Bekannt ist er für 535 der 623 Videos, aus dem Titel, der Stream-Seite oder der Episodenliste im Wiki, in 4 Fällen aus einem Twitch-Clip derselben Stelle, in 29 Fällen, weil derselbe Wortlaut in einem anderen Video steht, dessen Tag feststeht (`stream` und `stream_quelle` in `videos.json`). Bei den übrigen 88 steht der Tag des Hochladens mit dem Zusatz „(Upload)“. Dazwischen liegen oft Wochen, manchmal Jahre. Beschreibungen unter den Videos sind erst beim Hochladen geschrieben.

Markierungen: Einträge mit „[kein Gag]“ bleiben als Wissen erhalten, kommen aber nie ins Spiel. Dazu gehören Adams Tod, „Zukunftsadam“, Politik, echte Marken, Gesundheit echter Menschen, Privates Dritter und Streit mit anderen Personen. Echte Personen erscheinen im Spiel nur unter Parodienamen.

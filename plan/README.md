# Planung: die verbindlichen Regeln hinter dem Code

Viele Kommentare im Code verweisen auf Abschnitte von Planungsdokumenten, etwa „COMMON.md §9“ oder „REISE.md A5“.
Die Dokumente entstanden beim Ausbau zu „BrunnenTV XXL“ (16. bis 19.11.2026) als Aufträge an die einzelnen
Arbeitspakete und lagen bis zum Audit vom 28.11.2026 nicht im Repo (Audit 3, Befund 4). Hier steht von jedem der
Teil, auf den der Code verweist, mit derselben Nummer, auf Deutsch und auf dem Stand von heute: Wo der Besitzer
später anders entschieden hat, steht das dabei.

| Datei | Worum es geht | Verweise im Code |
| --- | --- | --- |
| [COMMON.md](COMMON.md) | §9: Navi und Welt passen zusammen (bindend für alles) | Karte, Navi, Schilder, Flüsse, Brücken, Landschaft |
| [ENGINE.md](ENGINE.md) | Die XXL-Welt: Rahmen und Scherung (2.2), Anschlussstellen (2.6), Straßenrand (4.4), Prüfungen (5), keine Zufallsschilder (Nachtrag 11:39 UTC) | world/xxl/*, scenery.js |
| [REISE.md](REISE.md) | A5: Akku, Ladeparks, Ladesäulen, Bananensaft | akku.js, parks.js, ereignisse.js, stopp-test |
| [STIL.md](STIL.md) | Der Look „Stylized 3D“: Tonwerte, Palette und ihre Sperrklinke, Material, Licht, Formen und Detailgrad, feste Ausnahmen, Budget | palette.js, stil.js, curve.js, tonwerte.js, rowcull.js, regeln-test, welt-probe |
| [GEGENDEN.md](GEGENDEN.md) | Welcher Wald, welche Feldfrucht, welche Tiere und welche Dörfer in welcher Gegend stehen, wie es dort in echt ist und woher das bekannt ist | gegend.js, bestand.js, flur.js, weide.js, dorf.js, vorgarten.js, gegenden-test, flur-test, weide-test, dorf-test |
| [BAUREGELN.md](BAUREGELN.md) | Was beim Weiterbauen immer gilt: Stichworte für Texte, Ansagen, Käufe, Shader, Wasser, Brunnen, Mauerwerk, Menschen und Verkehr, je mit dem Prüfstand dazu | AGENTS.md |
| [INHALTE.md](INHALTE.md) | Inhalte aus SkylineTV LIVE: Beleg im Wissensarchiv finden, was nie ins Spiel kommt, Ton, Stichworte zur Lage, Dateien und Prüfstände | AGENTS.md, tools/beleg.mjs |
| [SICHT.md](SICHT.md) | Freie Sicht: was wo auf dem Bildschirm stehen darf, die Ausnahmen und die geprüften Formate (4) | ui/sicht.js, sicht-test, sicht-check |

Neue Entscheidungen gehören weiterhin zuerst in den Code-Kommentar an der Stelle, die sie betreffen (mit Datum und
dem Wortlaut des Besitzers), und hierher nur, wenn sie für viele Dateien gelten.

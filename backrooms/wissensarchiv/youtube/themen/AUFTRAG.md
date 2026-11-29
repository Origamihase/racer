# Auftrag: Themenübersicht für das SkylineTV-Wissensarchiv

Hintergrund: Alle 583 Transkripte des YouTube-Kanals SkylineTV (Adam, IRL-Streamer "SkylineTV LIVE") wurden gelesen; die Befunde liegen pro Video in ../befunde/paket-NN.md und als Zeilenliste je Kategorie in _eingang/<thema>.txt (Format: VideoID|Datum|Zeitstempel|Kategorie|Text). Titel zu den IDs stehen in ../videos.json.

Ziel (Michael): "soviel wie möglich an SkylineTV-Live-Wissen sammeln". Die Themenübersicht macht dieses Wissen nachschlagbar: wiederkehrende Dinge zusammenführen, Einzelstücke trotzdem behalten.

Arbeitsweise:
1. Lies deine Eingangsdatei(en) VOLLSTÄNDIG (Read-Tool in Abschnitten bis zum Ende).
2. Fasse zusammen, was in mehreren Videos vorkommt (Running Gags, wiederkehrende Personen, Rituale, Orte): je Eintrag eine Überschrift, 1–4 Sätze Erklärung (was, Herkunft/erste Erwähnung, wie es sich entwickelt), dann die Belege als Liste "- JJJJ-MM-TT · https://youtu.be/<ID>?t=<Sekunden> · kurze Notiz". Bei mehr als 8 Belegen: die 8 aussagekräftigsten und "insgesamt N Erwähnungen".
3. Sortiere nach Bedeutung (wie oft, wie lange, wie typisch für SkylineTV), die wichtigsten zuerst.
4. Danach ein Abschnitt "Einzelstücke": bemerkenswerte einmalige Dinge kurz mit Beleg (die besten, nicht alles).
5. Markiere nach diesen Regeln, filtere aber NICHT weg: "[kein Gag]" für Adams Tod/Berichte darüber, "Zukunftsadam", Politik, echte Marken als Werbung, Gesundheit/Behinderung echter Menschen, private Details Dritter, Spott über Privatpersonen. Echte Namen von Personen sind als Fakt in Ordnung (im Spiel kommen sie nur mit Parodienamen vor). Keine Songtexte.
6. Nichts erfinden. Wenn die Transkripte widersprüchlich sind, beides nennen.

Zeitstempel in Sekunden umrechnen (mm:ss oder h:mm:ss). Schreibe auf Deutsch, Markdown, in die Datei, die dir genannt wird; zwischendurch speichern. /mnt/project-files ist ein Netzlaufwerk: nur die genannten Pfade benutzen.

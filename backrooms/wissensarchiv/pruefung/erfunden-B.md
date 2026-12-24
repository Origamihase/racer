# Prüfung B: Erfundener Content ohne SkylineTV-Bezug

Stand: origin/main 21b8e46 (Merge PR #113), geprüft am 29.11.2026. Ich habe nichts im Repo geändert.

Geprüfte Dateien: src/data-memes.js, src/game/{gags, memes, brunnentexte, rubriken, kaugummi, kaugummiheft, durchsagen, wetten, studio, pickups, stamm, wave, satisfaction, damage, baustelle}.js, src/ui/{abspann, schoennbrun, fountaincard, first-tips, drive-hint, album}.js, src/radio.js.

Belege habe ich gesucht im Wiki-Export (9 XML-Dateien in uploads/hearth), in youtube/befunde und youtube/themen, in den Volltexten youtube/roh, in INSIDER.md, im Projekt-Gedächtnis (silo) und im git log.

Wichtig vorab: Viele Texte, die diese Dateien benutzen (GAGS, SCHOENNBRUN, STUDIO, STAMM, DURCHSAGEN, WETTEN_LINES, CHAT), stehen in src/data.js. Die prüft Prüfer A. Ich bewerte hier gags.js, durchsagen.js, studio.js, stamm.js und wave.js nur als Ablauf, nicht ihre Zeilen.

## Zahlen

| Datei | Elemente | BELEGT | ANGELEHNT | ERFUNDEN |
| --- | ---: | ---: | ---: | ---: |
| data-memes.js (mit memes.js als Ablauf) | 47 | 43 | 4 | 0 |
| gags.js (9 Running Gags vom 21.11.) | 9 | 9 | 0 | 0 |
| brunnentexte.js (37 Figuren, 23 echte Brunnen, 4 allgemeine Pools) | 64 | 5 | 59 | 0 (dazu 4 erfundene Einzelzeilen) |
| rubriken.js (Interview, Wunschbrunnen) | 2 | 0 | 2 | 0 |
| kaugummi.js, kaugummiheft.js, Kaugummi-Teil von album.js | 10 | 9 | 1 | 0 |
| wetten.js (Spontan-Wetten) | 1 | 0 | 1 | 0 |
| studio.js, durchsagen.js (Ablauf) | 2 | 2 | 0 | 0 |
| stamm.js (erfundene Stammgäste) | 1 | 0 | 1 | 0 |
| pickups.js (Koriander) | 1 | 1 | 0 | 0 |
| damage.js (OMI-Sprüche bei Schaden) | 1 | 0 | 0 | 1 |
| abspann.js | 1 | 1 | 0 | 0 |
| schoennbrun.js (Logo) | 1 | 0 | 1 | 0 |
| radio.js (JAM FM, Bayern 1) | 2 | 2 | 0 | 0 |
| **Summe** | **142** | **72** | **69** | **1 Element + 4 Einzelzeilen** |

Nicht gezählt, weil reine Spieltechnik ohne Gag-Text: satisfaction.js, wave.js (Michaels Wink-Regeln), baustelle.js (Michaels Idee vom 27.11., nur sachliche Hinweise), fountaincard.js, first-tips.js, drive-hint.js und die Folgen-Seiten von album.js.

Gesamturteil: Fast alle Gags in meinem Teil sind belegt oder von Michael gewünscht. Die größte Menge frei erfundener Zeilen steckt in brunnentexte.js: Der Rahmen (BrunnenTV, „Schöner Brunnen!“, echter Brunnen am echten Ort) ist belegt, aber die rund 370 Sprüche zu den einzelnen Brunnenfiguren sind eigene Witze ohne Stream-Vorlage.

---

## ERFUNDEN

### 1. damage.js:21–28: OMI- und Chat-Sprüche bei Schaden (ein Element, 20 Zeilen)
- Text gekürzt: „Das war ein Küsschen, kein Unfall.“, „Kleine Delle, großes Herz.“, „{teil} braucht später eine Umarmung.“, „die Leitplanke wollte kuscheln“, „Einmal Klebeband, einmal Liebe“, „Die Reifen singen!“
- Warum kein Bezug: Ich habe Küsschen, kuscheln, Umarmung, Delle, Pflaster und Klebeband gesucht. Keiner der Treffer hat mit Unfällen oder dem Auto zu tun. Die Sprüche sind allgemeiner Kinderspiel-Ton. OMI selbst ist laut INSIDER.md eine abgenickte Erfindung, diese Sprüche aber nicht.
- Ausnahme: „Ab jetzt bleiben wir schön rechts.“ (Zeile 25) passt zur echten Aktion „Linke Spur freischalten“ und kann bleiben.
- Vorschlag: Behalten, aber einen Teil durch echte Sprüche des Streams ersetzen:
  - Chat-Ritual „Adam hat die Gefahr heruntergespielt“ (ab 2022): https://youtu.be/aW3LTbZewEs?t=112 und https://youtu.be/umCEly-B8Qg?t=402
  - „Ich wusste, dass das eskaliert …“: https://youtu.be/LGfQ7_gUVdw?t=11616
  - „Live ist live“, Adams Ausrede, wenn etwas schiefgeht: https://youtu.be/raFqj8-ygZ0?t=3143
  - „Polizei ist informiert“, der reflexartige Chat-Spruch: https://youtu.be/yrzjiFv1ucU?t=2220

### 2. Einzelzeilen in brunnentexte.js ohne Stream-Bezug
Sie gehören zu ANGELEHNT-Elementen, sind selbst aber reine Popkultur- oder Produktwitze.

| Datei:Zeile | Text | Warum kein Bezug | Vorschlag |
| --- | --- | --- | --- |
| brunnentexte.js:58 | „Ritter Sport? 😂“ | Echte Marke. Adam erwähnt sie nur einmal als Kindheitserinnerung (https://youtu.be/uy5tdNgHiFw?t=715), nicht als Gag. | Streichen. Ersatz: „Stein in den Brunnen werfen“, laut Adam ein SkylineTV-Klassiker (Bamberg 2017): https://youtu.be/CwcATwClfWg?t=8833 |
| brunnentexte.js:153 | „Nemo?? 🐠“ | Disney/Pixar-Figur. In den Transkripten gibt es nur Hörfehler („Sanemo“). | Streichen oder durch „Fischbrötchen wann?“ ersetzen. Das Fischbrötchen ist belegt (Innsbruck 08.08.2019, Wiki) und schon im Spiel. |
| brunnentexte.js:311 | „Mozartkugel wann? 🍫“ | Kein Treffer im Archiv. Produkt (mehrere Marken). | Streichen. Ersatz: „BrunnenTV ist immer ausgerichtet auf authentische Berichterstattung.“ (Houston 2024): https://youtu.be/d4tPwPF9q9k?t=660 |
| brunnentexte.js:239 | „Wiener Brunnen-Schmäh 😂“, „Melange und Brunnen ☕⛲“ | Kein Treffer zu Melange. „Schmäh“ kommt nur in anderen Zusammenhängen vor. | Durch „Wir sammeln die tragikomischsten Brunnen“ (Konstanz 2017) ersetzen: https://youtu.be/Kj4ybwL1-0Y?t=1939. Nachtrag 23.12.2026: Das war ein Hörfehler der YouTube-Untertitel, gesagt wird „Und wir sammeln fleißig. Ich glaube, wir sind jetzt schon beim dritten Brunnen.“ Die Zeilen sind angepasst. |

Ich habe auch „Printen wann?“ (Aachen) geprüft: Es ist **belegt**, denn Adam war 2025 in einer Aachener Printen-Backstube (https://youtu.be/eeNhLNjw0gU?t=177). Es bleibt also drin.

---

## ANGELEHNT (nur die mit fragwürdiger Ausschmückung)

**brunnentexte.js FIGUR (Zeilen 20–206, 37 Figuren)**
- Echter Kern: BrunnenTV kommentiert in Herrn Schönnbruns Stimme den Brunnen vor Ort (Wiki „BrunnenTV“, themen/orte-und-brunnen.md §6). Michael hat am 27.11. „Jede Folge spricht über ihren Brunnen“ gewählt.
- Die Ausschmückung: Grüße wie „Glück auf, Bergmann!“, „Petri Heil“, „Kikeriki“, „Helau und Alaaf“, „Hü hott“ und die OMI-Messwitze („Ich habe nachgemessen …“) sind alle frei erfunden. Ich habe sie gesucht und keinen Stream-Treffer gefunden. Sie verstoßen gegen keine Regel, klingen aber eher nach allgemeinem Brunnen-Humor als nach Herrn Schönnbrun.
- Vorschlag: In jeden Figur-Pool ein bis zwei echte BrunnenTV-Sätze mischen:
  - „BrunnenTV ist ein seriöses Format, die brauchen echte Brunnen“ (Bern 2022): https://youtu.be/kGGewwvJBLs?t=1047
  - „Schöner Brunnen. Schönes Licht.“ (Stuttgart 2017): https://youtu.be/pybrIitrUk8?t=13381
  - „Willkommen im zweiten Video zu BrunnenTV“ (Bad Godesberg): https://youtu.be/DzLLyDbcqIA?t=5583
  - der Brunnen ist aus, Winterpause (Bamberg): https://youtu.be/CwcATwClfWg?t=8701
  - Wiki „BrunnenTV“: die Kritik, ein Trinkbrunnen oder Kanal sei „kein valider Brunnen“ (Santa Monica, Ravensburg)

**brunnentexte.js ECHT (Zeilen 212–339)**
- Augsburg (Ursprung, Wiki), Nürnberg („Brunnen-Endgegner“, Wiki), Rom (Trevi 2022), Kassel (VIP-Stream Herkules 14.08.2019, Wiki) und Brüssel (Adam war live am Manneken Pis, https://youtu.be/gnnqAqx1kZc?t=689) habe ich als BELEGT gezählt.
- Die übrigen 18 Einträge haben echte Brunnenfakten, aber keinen Stream-Bezug.
- Fragwürdig ist Chicago (Zeilen 256–259): „Eine schrecklich nette Familie“ ist der Titel einer echten TV-Serie, und einen Chicago-Brunnen in einem Stream konnte ich nicht finden. Den nächsten Bezug gibt es nur aus Wolfsburg 2018 (Schaufensterfoto der Serie, https://youtu.be/6d8w-vcrk18?t=4986).
- Rom (Zeile 323): Hier könnte Adams echter Satz dazukommen: „Ich schmeiße nie Münzen in Gewässer, weil sonst der Meeresspiegel steigt“: https://youtu.be/b2Pq4dgkSMg?t=1038
- Mainz (Zeile 293): „Mainz bleibt Mainz“ ist der Name einer TV-Fastnachtssendung (Grenzfall Marke). Belegt wäre dagegen der Mainzelmännchen-„Bildungsauftrag“ (Mainz 2018, siehe befunde).

**rubriken.js: Brunnen-Interview (Zeilen 17–70)**
- Kern: Adams „Fake-Übersetzung“, https://youtu.be/YNwSxj95R34?t=1730 und https://youtu.be/qbkuRuKslQg?t=400
- Die zehn Fragen und Antworten sind frei erfunden. Sie sind harmlos, haben aber keinen Insider.

**rubriken.js: Wunschbrunnen (Zeilen 79–131)**
- Kern: Grüne Woche 2026, wo Adam den Chat beim Münzwurf Wünsche nennen lässt: https://youtu.be/im9BUIO-bAs?t=1441
- Der Wunsch „Geldregen“ ist frei erfunden. Der Wunsch nach Regen für den Wischer ist eine Spielmechanik.

**data-memes.js:247–251: Supermarkt-Durchsage Gifhorn**
- Kern: Im Gifhorner Supermarkt wollte Adam jemanden ausrufen lassen (Wiki, Podcast).
- Die Namen „Herr Lade Säule“, „Frau Anna Nas“ und „Herr Rainer Zufall“ sind erfunden. Zu „Rainer Zufall“ siehe Regelverstöße.

**data-memes.js:69: Ein-Guide-Regel**
- Im Wiki band Adam einem unangekündigten Besucher als „Strafe“ für den Regelverstoß den Schuh zu.
- Die Wendung „Wer zuerst winkt, dem wird der Schuh gebunden“ verdreht den Anlass etwas.

**data-memes.js:182–190: Sammelaktion Streamabbruch**
- Im Wiki (Moseltour 13.02.2021) war „Technik kaputt, dunkel, kalt, reicht für heute“ der Name des Spenders, im Spiel ist es der Text der vollen Aktion.
- Dass Trolle und Lurker einzahlen, ist Michaels eigene Vorgabe (29.11.).

**data-memes.js:91: Bremen**
- „Ortsspende … ist noch offen“: Ob sie offen blieb, steht nirgends. Das ist harmlos.

**kaugummi.js:72: „Karton aus Alsfeld“**
- Kern: die Karton-Aktion in Alsfeld am 12.02.2022.
- Dass Mini Adam auf den Karton steigt, ist erfunden.

**wetten.js: Spontan-Wetten (haarscharf, sauber, Tempo, Ziel)**
- Kern: Spendenwetten mit „Top, die Wette gilt“ (https://youtu.be/raFqj8-ygZ0?t=12737) und Kanalpunkte-Wetten (themen/mechaniken.md).
- Die einzelnen Fahrwetten sind Spielinhalte. Michael hat sie am 27.11. abgenickt.

**stamm.js: Stammgäste**
- Echte Stammzuschauer gibt es (Meister Propper, Elon). Die Namen im Spiel sind laut Datei frei erfunden. Michael hat das gewollt („Ein Chat mit Erinnerung gefällt mir!“).

**schoennbrun.js: Logo**
- Laut Wiki hat Herr Schönnbrun ein eigenes Logo. Die gezeichnete Gestalt im Spiel (Becken mit Augen, Schnurrbart, Melone) ist eigene Erfindung, weil das echte Logo in keiner Quelle beschrieben ist. Michael könnte das echte Logo als Vorlage schicken.

---

## Regelverstöße und Grenzfälle

| Datei:Zeile | Text | Regel | Bewertung und Vorschlag |
| --- | --- | --- | --- |
| brunnentexte.js:58 | „Ritter Sport? 😂“ | echte Marke | **Verstoß.** Streichen (Ersatz siehe oben). |
| brunnentexte.js:153 | „Nemo?? 🐠“ | geschützte Filmfigur | **Verstoß (leicht).** Streichen. |
| brunnentexte.js:98 | „Der Engel passt auf uns auf 😇“ (auch „Himmlischer Brunnen“) | Adams Tod nie als Gag | **Risiko.** In einem Gedenkspiel lässt sich das als Anspielung auf Adam im Himmel lesen. Diese Zeile streichen oder ersetzen, zum Beispiel durch „So ein süßer Engel ❤“, das schon im Pool steht. |
| data-memes.js:250 | „Herr Rainer Zufall …“ in der Gifhorner Supermarkt-Durchsage | echte Person, Drachenlord bewusst ausgeschlossen | **Risiko.** Die echte Gifhorn-Geschichte war, „Rainer Winkler“ ausrufen zu lassen (Wiki, Gifhorn). „Rainer“ genau in dieser Durchsage wirkt wie eine Anspielung. Durch einen anderen Wortwitz-Namen ersetzen. |
| data-memes.js:54 | „Mit der BahnCard zur Studioaufzeichnung“ | echte Marke | **Grenzfall.** „BahnCard“ ist eine DB-Marke. Vorschlag: „Mit dem Zug zur Studioaufzeichnung“. |
| data-memes.js:53 | „Studiopublikum von TV Total“ | echte Marke | Grenzfall, aber von Michael ausdrücklich freigegeben (Podcast-Punkt, INSIDER.md). Kann bleiben. |
| brunnentexte.js:257–259 | „Eine schrecklich nette Familie“ | echter Serientitel | Grenzfall. Die Tatsache stimmt, sie ist aber Werbung für eine fremde Serie ohne Stream-Bezug. Kürzen auf „Den kenn ich aus dem Fernsehen!“. |
| brunnentexte.js:293 | „Mainz bleibt Mainz“ | Sendungstitel | Grenzfall. Kann durch „Helau!“ allein ersetzt werden. |
| radio.js:17–27 | JAM FM, Bayern 1 | echte Sendernamen | **Kein Verstoß.** Das ist Michaels ausdrücklicher Wunsch vom 27.11. JAM FM ist auch belegt (Wiki „19.09.2022 Zu Gast bei Radio JAM FM“). |
| data-memes.js:29 | „Kanzler Adam“ | Politik | Kein Verstoß. Es kommt aus dem Podcast, ist parteilos, und Michael hat es am 27.11. um 20:02 UTC freigegeben. |
| data-memes.js:36–38 | Rollstuhl-Holger, Rollstuhlexperiment | Gesundheit, echte Namen | Kein Verstoß. Michael hat es freigegeben (27.11. 20:12 und 20:35). Der Witz ist das Warten, nicht der Rollstuhl, und der Gast bleibt ohne Namen. |
| data-memes.js:66–67 | Klinkenputzen (Predigtdienst) | Religion | Kein Verstoß. Michael hat es freigegeben, und der Ton ist warm. |

Ergebnis der Suche nach weiteren Verstößen: In meinem Teil gibt es keinen „Zukunftsadam“, keinen Witz über Adams Tod und keine Songtexte. Echte Namen kommen nur als freigegebene Parodienamen oder Insider-Namen vor (Walte, König Knolli, BontanaBack, Rollstuhl-Holger). Herr Schönnbrun ist die Kunstfigur. Bauma ist nicht namentlich genannt, sondern nur „der Kameramann mit der Laternen-Superkraft“, und das ist laut Wiki „Bauma“ belegt.

---

## Stichproben der als BELEGT gezählten Memes (data-memes.js)

| Meme | Fundstelle |
| --- | --- |
| Reutlingen | Wiki, Stream „24.03.2022 Am 7-Fach-Kaugummiautomaten“ |
| Kaktus | Wiki, Flohmarkt: „Mach mich billiger, ich koste acht Euro!“ |
| Hase mit Sitzplatz, Kopfhörer im Gulli | Wiki |
| Krabbencocktail-Chips | Wiki („Prawn Cocktail“, London) |
| Laternen-Superkraft | Wiki, Seite „Bauma“, 20.07.2019 |
| Walte als Sparfuchs | Wiki, 20.01.2022 |
| Elsa-Inception | Wiki, 17.03.2022 |
| Drei Kinder und zwei Atomkraftwerke | Wiki, Wüstenrot 2017 |
| Ein-Guide-Regel mit Schuh | Wiki |
| KiBa-Schuld | Wiki |
| Pappe ablecken | Wiki, curry24 |
| Knöllchen und die gewonnene Kanalpunktewette | Wiki, Laboe |
| Pizzaautomat | Wiki, Freiburg/Alpentour |
| Wischwasser | Wiki, 21.08.2021 |
| Radio Nordfriesland, Interviewer als Stammzuschauer | Wiki, Sylt 06.02.2020 |
| Rekord 14:36 | Wiki, 06.02.2021 |
| Fleetball-Set für 28 Euro und die WM, die nie stattfand | Wiki |
| Sprachstudio-Name | Wiki, Südkurier Konstanz |
| Streamabbruch | Wiki, Moseltour |
| Countdown-Ampel | Wiki, Jerewan |
| Tigerangriff | Nur Instagram, im Archiv nicht nachprüfbar. Laut Gedächtnis von Michael freigegeben (PR #91). |

Die Kaugummi-Elemente (sechs Wetten im Wortlaut, Scambetrug-Definition, Gifhorn 06.02.2022, rechte Säule in Alsfeld, Dillich mit sieben Kammern, Doppelziehung, Passant) stehen alle im Wiki (Gedächtnis racer-kaugummiautomaten).

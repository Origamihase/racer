# Inhalte aus SkylineTV LIVE: finden, schreiben, prüfen

Diese Anleitung ist für alle, die Witze, Chatzeilen, Durchsagen, OMIs Sätze oder ganze Funktionen mit Bezug zu SkylineTV LIVE bauen. Das Spiel ist ein Geschenk an die Fans und eine Erinnerung an Adam. Darum gilt vor allem: **nichts erfinden.** Der Eigentümer sagt es so: „macht keinen Mist“.

## So findest du einen Beleg

Das Wissensarchiv liegt in [`backrooms/wissensarchiv/`](../backrooms/wissensarchiv), 45.006 Einträge aus YouTube, Twitch, Wiki, Podcast und Presse, jeder mit Quelle. Was wo steht, erklärt [`backrooms/README.md`](../backrooms/README.md).

1. **Suchen:** `node tools/beleg.mjs wort noch-ein-wort` oder `node tools/beleg.mjs --ort Kassel`. Das Werkzeug nennt Art, Tag des Streams, Stelle und Link, warnt vor Einträgen, die nicht ins Spiel dürfen, und sagt, ob ein Zitat schon drin ist.
2. **Ideen holen:** In `youtube/themen/` stehen fertige Übersichten mit Belegen: `running-gags.md`, `mechaniken.md`, `personen.md`, `orte-und-brunnen.md`, `adam-und-skylinetv.md`. In `AUSWAHL.md` stehen nummerierte Vorschläge fürs Spiel.
3. **Nachsehen, was es schon gibt:** [`INSIDER.md`](../INSIDER.md) beschreibt jeden Insider im Spiel, `grep` in `src/` findet die Zeilen. Umformulierte Zeilen findet eine Wortsuche nicht, also auch nach dem Sinn suchen.

## Was ein Beleg leisten muss

- **Quelle dazu:** im Code als Kommentar neben der Zeile, mit Video, Tag und Stelle (`// belegt: EDj1s8gKIN8 (Ravensburg 25.05.2017) 41:33 „der Chat ist enttäuscht“`), dazu im Text des PRs. Ein neuer Insider bekommt eine Zeile in `INSIDER.md`.
- **„…“ nur für Sätze, die wirklich so gefallen sind.** Die Abschriften sind automatisch entstanden und haben Hörfehler. Ist ein Satz im Archiv unklar oder der Sprecher nicht sicher, schreib ihn ohne Anführungszeichen und ohne Namen, oder lass ihn weg.
- **Das Datum ist der Tag des Streams,** nicht der des Hochladens. „(Upload)“ heißt: Der Tag des Streams ist nicht bekannt, dann kein Jahr nennen.
- **Verstehen muss es auch, wer den Stream nicht kennt.** Ein kleiner Zusatz genügt oft: „Magdeburg 2018, im Wasser: „Oh, das ist kalt““. Hör dir dafür auch die Sätze davor und danach an: Zu einem gekauften Krimi stand im Spiel nur „Das ist so ein bisschen mein Brillenersatz“, und der Eigentümer fragte zu Recht: „Warum ist ein Krimi ein Brillenersatz?“ (27.12.2026). Der nächste Satz hätte es erklärt: „Ich fühle mich intellektuell mit diesem Stapel Bücher“.
- **Lies jeden Satz einzeln, ohne das Gespräch davor.** Beim Mitleidskauf hielt Mini Adam nach dem Bezahlen ein Lebkuchenherz hoch: „Ich dachte, das wäre genau andersrum.“ Die Frage dazu („Kleine Menschen brauchen kleine Lebkuchenherzen?“) war da schon vorbei, und der Eigentümer fragte: „Was dachte er, dass es anders rum wäre?“ (28.12.2026). Ein Witz, der ein Gespräch braucht, bleibt am Stück. Was danach kommt, steht für sich.
- **Lies ein Gespräch in der Situation, in der es im Spiel steht.** Der Chat hatte über einen Elch abgestimmt, der Elch lag da, und Mini Adam fragte: „Ich suche den Elch. Hat jemand den Elch gesehen?“ Der Satz war echt, nur war Adam damals wirklich auf der Suche. Der Eigentümer nannte es „extrem hölzern und ziemlich sinnbefreit“ (29.12.2026). Such im Stream die Stelle, an der dasselbe passiert wie im Spiel, und nimm das Hin und Her von dort: Jeder Satz antwortet auf den davor. Wer hinter dem Tresen steht, darf auch einen kurzen Alltagssatz sagen (den belegten Preis, eine Rückfrage, ein Ja).
- **Die Mitte zwischen Zitat und Unsinn** (der Eigentümer, 29.12.2026: „Finde den Sweetspot zwischen Zitat/Meme und 'unsinnig und/oder hölzern'“). Füllwörter, halbe Sätze und Marken dürfen aus einem gesprochenen Satz heraus, damit man ihn beim ersten Hören versteht. Ist ein Zitat ohne den Stream nur rätselhaft, nimm ein anderes.

## Was nie ins Spiel kommt

- Alles mit `[kein Gag]`: Adams Tod und Trauer, „Zukunftsadam“, Politik, Gesundheit echter Menschen, Privates Dritter, Streit.
- **Ein trauriger Doppelsinn.** Lies jede Zeile einmal so, wie sie jemand liest, der Adam vermisst: „nicht mehr viel Zeit“, „am Ende“, „Adam würde jetzt …“, Krankheit, Einsamkeit, Vorwürfe. Was wehtun kann, fällt weg.
- Nichts aus den Videos `fssRLdvwYOA` und `qbkuRuKslQg`: Dort war er in der Stadt Oświęcim (Auschwitz), zeigte ihr heutiges Leben und bat selbst darum, keine Witze über den Ort zu machen.
- Echte Marken, Liedtexte, Unglücke, Einzelheiten über Privatpersonen. Rohe Abschriften und lange Zitate gehören nicht in dieses öffentliche Repository, ein kurzer Satz genügt.
- Echte Personen nur unter den Namen, die schon im Spiel stehen (`CREW` und `CREW_LINES` in `src/data.js`), immer freundlich und ohne ihnen etwas in den Mund zu legen. Für jede neue Person vorher den Eigentümer fragen.

## Der Ton

- Warmherzig und lustig, nie auf Kosten von jemandem. Kurze, natürliche Sätze, so wie man spricht.
- Die Zuschauer heißen **Partypeople**, nie „Leute“. Mini Adam ist ein **Plüschmann**, nie ein Plüschtier. **Mini Adam schreibt nie im Chat,** Zuschauer dürfen Adam zitieren.
- Herr Schönnbrun ruft in **jeder** Folge BrunnenTV „Schöner Brunnen!“. Gesprochen wird in einer Folge nur über den Brunnen im Bild, und gesagt wird nur, was man dort sieht.
- „Der alte Mini Adam würde …“ behauptet nie, dass er etwas nicht mehr tut, was er im Spiel doch tut.
- Im Chat höchstens etwa 92 Zeichen, in einer Durchsage höchstens 95, Zahlen dort ausgeschrieben. Ein Emoji, das jünger als 2019 ist, braucht einen Ersatz in `src/ui/emoji.js`.

## Jede Zeile passt zum Moment

Eine Zeile, die nur manchmal stimmt, braucht ein Stichwort. Die ganze Liste steht in `FACTS` in `src/game/parts/ereignisse.js`. Im Chat steht es vorne in eckigen Klammern, bei Durchsagen in `when`. Die häufigsten:

| Die Zeile sagt … | Stichwort |
|---|---|
| kein Kratzer, wie neu | `unfallfrei`, nach drei sauberen Minuten `wiedersauber`, Lob fürs Fahren `sauber` |
| Tempo, flott | `zuegig`; Trödeln `troedelt`, mit „langsam“ `langsam troedelt` |
| Full HD, Netz, Funkloch | `netz` |
| Regen oder Sonne | `regen`, `trocken` |
| Schnee | `schnee` (er liegt), `schneit` (er fällt gerade) |
| Abend, Nacht, Laternen, Aussicht | `spaet` (nach der Uhr, 20 bis 5 Uhr), `dunkel` (nach der Sonne), `dunkelt`, `primetime`, `hell` |
| wie warm oder kalt es gerade ist | `warm`, `plusgrade`, `kalt` |
| Autobahn, im Ort, unterwegs | `ab`, `drin`, `unterwegs`; „hier“ nur mit `drin` |
| Wischer, Lenkrad, Mini Adam im Wagen | `wagen` |
| links, rechts | `rechtsverkehr` |
| „hier“ im Vergleich mit einem anderen Ort, oder von ihm wie von weit weg | `nichtgifhorn`, `nichtinnsbruck` … (ein neuer Ort: `woanders` in `FACTS`) |
| Gebote, Siegen im Navi | `offen`, `siegen`, `nichtsiegen` |
| Glühwein, Weihnachten | `winter`; alles Festliche über `istZeit(…)` aus `src/game/festzeit.js` |

Eine Durchsage zu einem Ort gehört an den Ort. Anderswo kommt sie nur, wenn sie zur Situation passt: Dann steht das Stichwort dafür in `anderswo` (`{ …, anderswo: 'geblitzt' }` beim Strafzettel von Laboe). Sie nennt ihren Ort, sagt nichts über hier und jetzt und ist ohne Vorwissen zu verstehen. Durchsagen laufen nur während der Fahrt. `laden`, `tv`, `amziel` und `folge2` hört dort nie jemand, dafür gibt es `geladen` und `folge`. Während der Fahrt erscheint nichts in der Bildschirmmitte.

## Wohin damit

| Was | Datei |
|---|---|
| Chat | `CHAT` in `src/data.js`, mehr davon in `src/data-chat.js`; zu einem Ort `src/data-orte-chat.js`, zu einem Bauwerk `src/data-bauwerke-chat.js` |
| Durchsagen | `DURCHSAGEN` in `src/data.js`, zu einem Ort `src/data-orte-durchsagen.js` |
| Sprachstudio, OMI | `STUDIO` und die Listen daneben in `src/data.js` |
| BrunnenTV | `src/game/brunnentexte.js`, `brunnengeschichten.js`, `rubriken.js`, `spezialfolgen.js` |
| Memes, Sammlung, Mitbringsel | `src/data-memes.js`, `src/data-sammlung.js`, `src/data-funde.js` |

Satzlisten stehen in diesen Dateien, nicht im Programm. Neue Wörter, die eine deutsche Stimme falsch liest, kommen in `src/lautschrift.js`.

## Prüfen

`node tools/pruefstaende.mjs =regeln =ansagen =ansagelage =ortschat =ortsdurchsagen =wiederholung =sprache =lautschrift =emoji =zitatort =insider =veraltet =ereignis =tageszeit =linksverkehr`, bei BrunnenTV dazu `=brunnentexte =rubriken =spezialfolgen =schoennbrun`. Danach einen Stream von 45 Minuten mitlesen und jede neue Zeile in dem Moment ansehen, in dem sie kommt: Stimmt sie da gerade?

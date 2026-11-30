# Prüfung A: erfundener Content (Teil data.js & Co.)

Stand origin/main 21b8e46 (29.11.2026). Geprüft: `src/data.js`, `src/data-sammlung.js`, die Texte in `src/game/economy.js`, `src/game/akku.js`, `src/game/navi.js` (Navi-Notizen stehen in `data.js` INSIDER_ORTE) und `src/ui/menus.js`. Nichts geändert, nichts committet.

Belegquellen: Wiki-Export vom 15.11. (MediaWiki-XML in `uploads/hearth/`), YouTube-Befunde, Themen und Rohtranskripte (`wissensarchiv/youtube/`), `INSIDER.md`, das Projekt-Gedächtnis (was Michael gewünscht oder abgenickt hat, gilt als belegt) und `git log`.

## Zahlen

| | Anzahl | Anteil |
|---|---:|---:|
| Gag-Elemente geprüft | **≈ 390** | |
| BELEGT (Wiki, YouTube oder von Michael gewünscht) | ≈ 283 | 73 % |
| ANGELEHNT (echter Kern, frei ausgeschmückt) | ≈ 90 | 23 % |
| **ERFUNDEN** (kein Bezug gefunden) | **17** | 4 % |
| Regelverstöße oder heikle Stellen | 6 (+3 Hinweise) | |

Gezählt wird je Gag-Element, nicht je Zeile: ein Insider, eine Durchsage, ein Shop- oder Sammlungsstück, ein Rahmen, ein Spendenzweck, ein Stammgast. Reine Füllzeilen im Chat („Guten Abend zusammen 👋“, „Bin kurz Tee kochen“), Rennspiel-Technik (Baustelle, Blitzer, Akku-Ansagen, Ausfahrten, Shop-Fahrwerksteile) und die Mechanik-Sätze des Sprachstudios über die Chat-Stimmung zählen nicht. Die heimliche Stimmung und OMI selbst stehen in INSIDER.md offen unter „Frei erfunden“.

Gesamtbild: Fast alles ist sauber belegt. Die Navi-Notizen (25), die Sammlung (9 Stücke plus das Paar Kaktus und Papagei), die Berufe (14), die Bots, die Alter-Skala, die Meme-Zeilen im Chat und die meisten Durchsagen lassen sich bis ins Detail im Wiki wiederfinden, oft samt Preis und Datum: Fleetball-Set 28 €, Papagei 18,50 €, Keks 14,28 €, Preisschild der Pandamütze bis Bielefeld 2018, Synchro-Zahl mit vielen Dreien, „Eskalation seitens Spenden“, sechzehn Browserfenster im Sprachstudio, die Trinkbrunnenproblematik. Auch „Trödeladam“ ist echt: Adam sagt selbst „Die Community nennt mich Trödeladam“ (https://youtu.be/CP-taJM775s?t=926).

---

## ERFUNDEN (17)

### 1–3. Drei Durchsage-Stimmen gibt es im Stream nicht (auffälligster Fund)
- **Wo:** `src/data.js:878–880` (VOICES `turbo` „Turbo-Tina“, `fluester` „Flüster-Fritz“, `amtlich` „Amtsrat Förmlich“). 55 der 150 Durchsagen werden mit ihnen gesprochen, und der Name erscheint als Untertitel (`game/parts/ereignisse.js:286`).
- **Warum kein Bezug:** Kommentar Zeile 876: „drei weitere Zuschauerstimmen (Testfahrt 25.11.2026: mehr Abwechslung)“. Michael wollte mehr Abwechslung, aber die Namen sind ausgedacht. Die Wiki-Seiten *Rekorde* und *Sprachdurchsagen* nennen als echte Sprachbox-Stimmen Horst Hüttler (häufigste, 679-mal), Fräulein Kassandra (441), Adam (149), Brüll-William (93), dazu Karla, Weronika und „Sprachdurchsagenkind Kevin“. Weder „Turbo“ noch „Flüster“ noch „Amtsrat“ kommen im Wiki oder in den Transkripten als Stimme vor.
- **Vorschlag:** Zu echten Stimmen umbenennen, Klang und Tempo dürfen bleiben:
  - `turbo` → **Kevin**, das Sprachdurchsagenkind (hoch und schnell, passt). Beleg: Wiki-Seite „09.03.2022 Ankunft in Nizza“ (Karla wird angekündigt, „noch jünger … als Sprachdurchsagenkind Kevin“).
  - `amtlich` → **Horst Hüttler**, die häufigste Stimme laut [Rekorde](https://skylinetv.live/wiki/index.php?title=Rekorde). *Achtung:* Der Name klingt nach einem Wortspiel auf einen Diktator. Das soll Michael entscheiden, sonst kommt die Stimme ohne Namen aus oder fällt weg.
  - `fluester` → **Adam** (Adams eigene Stimme ist im Wiki die dritthäufigste), für Mini Adam aber heikel. Alternativ die Zeilen auf Kassandra und Karla verteilen.

### 4. Sonnenblumenrahmen
- **Wo:** `src/data.js:1342` `{ id: 'sonnenblumen', name: 'Sonnenblumenrahmen', price: 12.5 }`. Der Kommentar verspricht „Preise wie im Live-Bereich“.
- **Warum kein Bezug:** Die Rahmen-Tabelle im Wiki listet 27 Rahmen, und ein Sonnenblumenrahmen ist nicht dabei. Auch in den Transkripten gibt es keinen. Der Rahmen steht seit dem ersten Spiel im Code (README „Rosen, Sonnenblumen, Pappkartons“).
- **Vorschlag:** Durch einen echten Rahmen ersetzen, etwa **Partyrahmen im Stream (4,30 €, 40 s)**, **Cocktail (10 €)** oder **Flauschiger Rahmen (3,60 €)**, Quelle [Rahmen](https://skylinetv.live/wiki/index.php?title=Rahmen). Rettich und Cannabis bewusst nicht.

### 5. Der „Dachs-Kalender“
- **Wo:** `src/data.js:1172` „Werbung: Der Dachs-Kalender ist da. Zwölf Monate Dachs, und jeder grüßt Efeu.“
- **Warum kein Bezug:** „Dachs grüßt Efeu“ ist eine echte Durchsage. Ein Kalender existiert aber nicht. Dachs ist außerdem ein echter Spontanguide (Wiki: „Gast: Dachs“, „Guide: Dachs“), und die Zeile macht aus ihm ein erfundenes Produkt mit zwölf Fotos.
- **Vorschlag:** Streichen, oder als echte Form schreiben: „… und am Ende: Dachs grüßt Efeu.“ Beleg: Wiki [Sprachdurchsagen](https://skylinetv.live/wiki/index.php?title=Sprachdurchsagen), Abschnitt „Häufige Sprachdurchsagen“.

### 6–12. Sieben Spendenzwecke ohne Bezug
- **Wo:** `src/data.js:281–288` (SPENDEN_ZWECKE): „Plüsch-Shampoo“, „das Kappen-Bügeleisen“, „einen Blumenstrauß fürs Navi“, „Sitzheizung für alle“, „eine Fusselrolle“, „die Kaffeekasse im Sprachstudio“, „Akku-Streicheleinheiten“.
- **Warum kein Bezug:** Keins davon steht in Wiki oder Transkripten. Gesucht wurde auch nach Teilwörtern (Bügel, Shampoo, Fussel, Kaffeekasse, Blumenstrauß, Sitzheizung). Die übrigen 23 Zwecke sind belegt: Bananensaft, Pfefferminz bzw. Tic Tac, Pandamütze, Popcorn an der Ladesäule, HDMI-Kabel (Frosch), Elsa, 0-Euro-Scheine, Waltes Bahnticket, die richtige Currywurstbude und so weiter.
- **Vorschlag**, belegte Zwecke:
  - „eine neue Powerbank fürs Sprachstudio“ (Wiki „29.03.2018 Hamburg“: Das Sprachstudio war nicht einsatzbereit, weil Adam die Powerbank vergessen hatte)
  - „die sechzehnte SIM-Karte“ (https://youtu.be/320mLAHPJhc?t=91 „Ich brauchte 15 SIM-Karten“)
  - „einen Magneten aus jedem Ort“ (Wiki „Adam Wolke“: Adam sammelt Magnete; https://youtu.be/lbItN-BYlKE?t=214)
  - „die Streamkosten-Tabelle“ (Wiki „Streamkosten“)
  - „einen Keks aus dem Zug“ (Keks-Auktion Passau 29.08.2019)

### 13–15. Drei Stammgäste mit Gags ohne Bezug
- **Wo:** `src/data.js:72` KaffeekassenKarin („Kaffee ist gekocht“), `:76` RasthofRalf („Bockwurst steht bereit“), `:81` PlüschopaGerd („hat den Fernseher wieder lauter gestellt“).
- **Warum kein Bezug:** Kaffeekasse und Fernseher-Opa kommen nirgends vor. Bockwurst gibt es nur einmal beiläufig (die explodierte Dose auf dem Deichbrand 2026), mit Rasthof hat das nichts zu tun. Die anderen neun Stammgäste hängen an Insidern: Ringtennis, Elsa, Akku, Wischer, Pommes, Brunnen, Navi. HandkäsHorst und „Ebbelwoi“ gelten als angelehnt, weil Adam laut Wiki zuletzt in Frankfurt am Main lebte.
- **Vorschlag:** Umbenennen zu Insider-Namen, etwa „FleetballFrank – Das Set liegt im Kofferraum, gespielt wird nie 🏸“ (Wiki [Fleetball](https://skylinetv.live/wiki/index.php?title=Fleetball)), „KanalpunkteKarin – Kanalpunkte gespart, Wasserfall-Wette läuft?“ (Wiki „Wasserfall-Wette“), „PandamützenPaul – Preisschild noch dran? 🐼“ (Wiki „Pandamütze“).

### 16. Chatzeile „Technisch gesehen sind wir da ✅“
- **Wo:** `src/data.js:536` (meme-Pool, Stichwort `[nah]`).
- **Warum kein Bezug:** Der Kommentar sagt „Running Gags aus dem Stream“, aber weder im Wiki noch in den Transkripten gibt es diese Wendung als Running Gag. Gefunden wurde nur beiläufiges „technisch gesehen“.
- **Vorschlag:** Ersetzen durch „[nah] Gleich BrunnenTV, wie früher donnerstags um 18 Uhr ⛲“ (https://youtu.be/3tvfJlWPcZs?t=943, „alles ist möglich am Donnerstag mit BrunnenTV, so wie früher“) oder durch „[nah] Wo ist der Guide?“ (Wiki [Guide](https://skylinetv.live/wiki/index.php?title=Guide)).

### 17. Mysterybox-Witz „Was macht ein Brunnen im Urlaub? Er lässt es plätschern“
- **Wo:** `src/data.js:421` (GAGS.mystery.witz).
- **Warum kein Bezug:** Die Mysterybox ist echt (Michaels Stream-Ideen vom 21.11.; im Wiki 35 Treffer, z. B. die Mystery-Aktion über 809,91 €), der Witz selbst ist ausgedacht.
- **Vorschlag:** Den echten Klassiker nehmen: „Treffen sich zwei Unterhosen …“ (Wiki [Unterhosen-Witz](https://skylinetv.live/wiki/index.php?title=Unterhosen-Witz), zweithäufigste Durchsage, 30-mal). Oder in die Box statt eines Witzes eine echte Sache legen: „ein 0-Euro-Schein von der Wartburg“ (liegt schon drin) oder „ein Fleetball“.

---

## ANGELEHNT, mit fragwürdiger Ausschmückung

Die übrigen rund 75 angelehnten Elemente (Durchsage-Witze nach dem Muster „Treffen sich zwei …“, die Sammelaktionen „Hupkonzert“ und „Kofferraum-Party“, Glotzometer, Schneckenpost, „Brunnenfreunde Mini Adam e. V.“, die eigenen „5 Cent“-Angebote, Megafon-Rufe und so weiter) sind in Ordnung: Der Kern ist echt, oder Michael hat ihn sich gewünscht. Fragwürdig sind nur diese:

| Datei:Zeile | Text (gekürzt) | Was daran fragwürdig ist |
|---|---|---|
| data.js:1204 | „Zweites Gesetz von Kanzler Adam: Wer rempelt, entschuldigt sich.“ | Im Podcast (und in data.js:1233) lautet das zweite Gesetz „Wer Falsches schreibt, muss sich entschuldigen“. Zwei verschiedene „zweite Gesetze“ widersprechen sich; die Rempel-Fassung ist erfunden. Besser streichen. |
| data.js:1175 | „ein sprechender Kaktus vom Flohmarkt. Handeln lohnt sich.“ | Laut Wiki hat das Handeln eben *nicht* geklappt: Der Kaktus sagte „Mach mich billiger“ nicht, der Preis blieb. Besser: „Handeln zwecklos.“ |
| data.js:1230 | „Rollstuhl-Holger schaut gleich im Stream vorbei. Bitte einen Platz freihalten.“ | „Platz freihalten“ lässt sich als Rollstuhlplatz lesen, und die eigene Regel sagt: Der Witz ist das Warten, nie der Rollstuhl. Er „schaut vorbei“ widerspricht außerdem dem Insider, dass er immer noch wartet. Ersetzen durch eine Warte-Zeile. |
| data.js:1198 | „Die Gemeinde {ort} begrüßt Mini Adam … Bitte an den Parkschein denken.“ | Ein schwacher Bezug: Adam bekam einmal einen Strafzettel (LGfQ7_gUVdw 2:45), und der Knöllchen-Meme steht in data-memes.js. Als Durchsage wirkt die Zeile wie Füllstoff. |
| data.js:1171–1176 | sechs „Werbung“-Durchsagen (Plüschbrause, Dachs-Kalender, Krabbencocktail-Chips, Fleetball-Set, Kaktus, Pizzaautomat) | Einzeln angelehnt bzw. belegt. Das Format „Werbedurchsage“ steht im Wiki aber nur als „Bierwerbung“, und die ist bewusst draußen. Die Krabbencocktail-Chips „aus London“ sind nur über Instagram belegt (laut INSIDER.md und data-memes.js), im Archiv nicht nachprüfbar. |
| data.js:294 | Aktion „Einmal hupen“, 2 € | Im Live-Bereich und in den Transkripten findet sich keine Hup-Aktion gegen Geld, wohl aber Bitspenden für den Kofferraum. Angelehnt, der Preis ist ausgedacht. |
| data.js:1516 | Shop „Warnweste … sieht aber sehr professionell aus“ | Echter Kern ist Adams Idee „Warnweste anlegen und so tun, als würde man arbeiten“ (https://youtu.be/3-VHUGBulVs?t=737); das ließe sich im Text andeuten. |
| data.js:1128 | „Kappandramäßige Zusammenfassung bitte! Ich war beim Schwimmunterricht.“ | Belegt (Wiki „19.10.2017 Endlich Donnerstag!“), nennt aber ein Familiendetail einer echten Zuschauerin (ihre Tochter beim Schwimmunterricht). „kappandramäßig“ allein reicht; den zweiten Satz streichen. |

---

## Regelverstöße und heikle Stellen

1. **Echter Name statt Parodiename:** `data.js:490` „Nils weiß bestimmt, wann wir das letzte Mal hier waren“. Nils heißt im Spiel **Wils** (racer-crew-cameos, PR #27: Malte → Walte). Fix: „Wils weiß bestimmt …“.
2. **Echter Name statt Parodiename:** `data.js:537` „[nah] Ich wette, !CF steht schon am Ziel“. Im Abspann steht auf Michaels Wunsch „?CF“ (data.js:1592), hier aber der echte Handle „!CF“. Fix: „?CF“.
3. **Echte Person in einer erfundenen Sache:** `data.js:1172` Dachs-Kalender (siehe ERFUNDEN 5).
4. **Familiendetail einer echten Person:** `data.js:1128` Kappandra und der Schwimmunterricht ihrer Tochter (siehe oben).
5. **Gesundheit einer echten Person:** Rollstuhl-Holger (`data.js:33`, `1229–1231`), echtes Vorbild laut Gedächtnis. Michael hat ihn am 27.11. ausdrücklich freigegeben. Bleibt, nur Zeile 1230 sollte weg (Platz-Wortspiel).
6. **Zwei „zweite Gesetze“ von Kanzler Adam** (`data.js:1204` gegen `1233`). Das ist Politik aus dem Podcast und von Michael freigegeben, aber erfunden weitergedreht. Streichen.

Hinweise (kein Verstoß, von Michael ausdrücklich so gewollt):
- Echte Marken und Sender: JAM FM (belegt: Wiki „19.09.2022 Zu Gast bei Radio JAM FM“), Bayern 1 (Michaels Wunsch vom 27.11.), TV Total und Radio Nordfriesland in den Navi-Notizen (Podcast bzw. Presse), Tesla Model 3 und Supercharger (das Format selbst). Kein Logo, kein Werbetext.
- Religion: „Hast du schon den Wachturm verteilt?“ (`data.js:1248`), eine häufige Durchsage laut Wiki, von Michael am 28.11. 20:39 freigegeben („übernimm bitte alle“).
- „Der alte Mini Adam würde …“ (`data.js:1254–1258`, `1268`, `1286`): von Michael gewünscht, keine Zukunftsadam-Zeile. Nach Adams Tod lässt sich „der alte“ doppelt lesen; Michael hat das Format am 28.11. trotzdem bestätigt.

Nicht gefunden (geprüft): keine Zeile macht Adams Tod zum Gag, kein „Zukunftsadam“, kein Liedtext (das Tralala nur als eigene Anspielung; „Wir sind auf der Autobahn und streamen in Full HD! 🎶“ ist Adams eigene SkylineTV-Hymne laut Wiki), keine Marke Holy (nur Plüschbrause), kein MontanaBlack oder Knossi im Klartext (BontanaBack, König Knolli).

---

## Geprüft und belegt (Auswahl, als Gegenprobe)

- **Navi-Notizen** (data.js:21–48, alle 25): z. B. Walte in Norderstedt, der wegen ausgefallener Bahnen festsaß (Wiki-Navi-Stream), Burg Hauneck als erstes wirklich erreichtes Ziel, 0-Euro-Automat auf der Wartburg, Weser-Skywalk und Phoenix West als Navi-Ziele, KiBa Bonn, Fischbrötchen Innsbruck, Bremen, Laboe.
- **Sammlung** (data-sammlung.js, 9 Stücke): Preis, Ort und Datum stimmen mit dem Wiki überein (Lebkuchenherz Danzig und „Süd“polen, VIP-Lounge-Schild 4 €, Krawatten Weiberfastnacht 200/15/42 €, Kaktus und Papagei vom Flohmarkt). Die „Elektronische Bucht“ hat Michael gewünscht.
- **Rahmen** 12 von 13 mit den Wiki-Preisen (Rosen 12 €, Briefmarken 10,01 €, Elsa 2,90 €, Kürbis 4,90 €).
- **Meme-Zeilen** (data.js:530–548): Summe bereinigt, „Bei mir zuhause“, 10,01 €, Endlich Donnerstag, Streamkosten-Tabelle, „lauter als die Box“ (https://youtu.be/QuPqjF-hmGY?t=319), Bodenpommes, Drehgenehmigung, Magnete, Powerbank vergessen, „4 Stunden Stream von der Autobahn“ (Ortsspende), Tesla-Taxi.
- **Akku** (akku.js): Bananensaft und Plüschbrause, belegt bzw. Michaels Wunsch. Navi-Texte (navi.js) und die Rechnungen in economy.js sind reine Technik ohne Gag-Text. **menus.js**: „Reicht für heute“ stammt aus der Moseltour 13.02.2021, „Kappandramäßige Zusammenfassung“ aus dem Wiki, „Trier endlich erreicht 🍷“ ist angelehnt.

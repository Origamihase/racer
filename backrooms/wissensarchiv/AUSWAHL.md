# Auswahl aus dem Wissensarchiv für Mini Adam

Stand 25. Dezember 2026 · [Abgleich mit dem Spiel](https://github.com/Origamihase/racer/tree/0cedbfd14d1b94962da100a948a150835a5bacf9/src) und [Insider-Verzeichnis](../../INSIDER.md)

Von den 59 Vorschlägen sind 17 im Kern umgesetzt. Bei 35 gibt es bereits Teile oder eine Erwähnung im Spiel. Bei 7 fehlt die vorgeschlagene Funktion. Die Nummern der ursprünglichen Liste bleiben erhalten. Bei Nr. 49 ist der Magnet jetzt direkt belegt. Bei Nr. 55 ersetzt ein Beleg aus Osthessen eine nach den [Inhaltsregeln](../../plan/INHALTE.md) ausgeschlossene Quelle. Die kurzen Dateiverweise beim Status beziehen sich auf `src/` und haben die Endung `.js`.

## Zehn Ideen zur Auswahl

Die Links belegen das Motiv aus der Sendung. Die Handlung im Spiel ist jeweils ein Vorschlag. Über neue Regeln, Anzeigen und Figuren entscheidet der Eigentümer. Aus der Auswahl folgt noch kein Auftrag.

- **Universalfernbedienung (Nr. 34)** – In Ingolstadt schaltet Mini Adam mit der gekauften Fernbedienung den Fernseher im Schaufenster gegenüber auf BrunnenTV um. [2018-03-15, 18:09](https://youtu.be/bdOKRYb-va4?t=1089)
- **Die Münzpresse (Nr. 49)** – In Mainz lässt sich die schwergängige Kurbel der Münzpresse drehen, bis ein geprägtes Andenken herausfällt. [2018-04-19, 2:03:27](https://youtu.be/RaxZ46YXOaU?t=7407)
- **MülleimerTV (Nr. 31)** – Ein nummerierter Mülleimer bekommt eine feierliche Kamerafahrt und einen eigenen Eintrag im Album. [2015-04-29 (Upload), 0:25](https://youtu.be/2asxBlYvOmI?t=25)
- **Blind Booking (Nr. 4)** – Bei Blind Booking darf der Chat anhand der Einfahrt die Stadt erraten, während das Navi weiter die Abbiegehinweise gibt. [2018-07-26, 0:06](https://youtu.be/XR29m9NQlMQ?t=6)
- **BrunnenTV Sport (Nr. 11)** – Am Koblenzer Schängelbrunnen schätzt Mini Adam die Pause zwischen zwei Wasserstrahlen ab und versucht, trocken vorbeizukommen. [2018-05-31, 1:54:50](https://youtu.be/GRBA3CXbrhk?t=6890)
- **BrunnenTV-Treuekarte (Nr. 50)** – Nach jeder Folge drückt Herr Schönnbrun einen Stempel auf die BrunnenTV-Treuekarte. [2024-04-07, 0:39](https://youtu.be/jKAoJwmRK3o?t=39)
- **Passage, Galerie oder Arkaden? (Nr. 42)** – In Bad Godesberg rät der Chat vor dem Einkaufszentrum, ob gleich Galerie, Passage oder Arkaden auf dem Schild steht. [2017-05-11, 1:28:05](https://youtu.be/DzLLyDbcqIA?t=5285)
- **Der Kameramann (Nr. 57)** – Bei einer Sportfolge erscheint der rückwärts laufende Kameramann kurz im Schaufenster, in dem sich Mini Adam spiegelt. [2017-03-30, 11:42](https://youtu.be/jxYlIGuXPlo?t=702)
- **Spende in Sendezeit (Nr. 7)** – Bei einer Spende für Datenvolumen rechnet das Sprachstudio den Betrag einmal in Minuten Sendezeit um. [2017-03-30, 1:32:55](https://youtu.be/jxYlIGuXPlo?t=5575)
- **Verdrehte Sprichwörter (Nr. 17)** – Die Box mischt bei einer Durchsage zwei Sprichwörter durcheinander und der Chat versucht sie wieder zu sortieren. [2018-03-08, 5:30](https://youtu.be/PWikA-k9R48?t=330)

---

Die Beschreibungen dokumentieren die Vorschläge. Der fett gesetzte Stand darunter zeigt, was heute im Spiel ist. Bei den ursprünglichen Belegen kann das Datum den Upload bezeichnen. Die zehn Empfehlungen oben tragen, soweit bekannt, das Streamdatum.

## A. Mechaniken

### 1. Der Boden ist Lava
Der Chat ruft „Der Boden ist Lava!“, und ein Countdown läuft. Bis er abgelaufen ist, muss Mini Adam auf etwas „Erhöhtem“ stehen, zum Beispiel auf einer Brücke, einem Parkdeck oder einer Brunnenstufe. Eine Variante ist „Alles außer Wasser ist Lava“: Dann zählt nur ein Brunnenplatz als sicher.
- **Im Kern umgesetzt** – Das Brückenspiel samt Countdown läuft in game/lava und zählt auch bei den fünf Jobs.
- 2018-04-20 · https://youtu.be/QuPqjF-hmGY?t=764
- 2018-05-01 · https://youtu.be/RaxZ46YXOaU?t=5849

### 2. Gebote mit Nachspielzeit und krumme Beträge
Kommt kurz vor Ende eines Navi-Gebots noch ein Gebot, wird um fünf Minuten verlängert (Anti-Sniping). Bots bieten außerdem gerne krumm, etwa 33,33 €, 77,77 € oder 8 Cent mehr.
- **Offen** – Gebote laufen auf Wunsch des Eigentümers in Zehnerschritten (game/economy). Weder Cent-Gebote noch fünf Minuten Verlängerung sind eingebaut. Die Zehnerschritte bleiben.
- 2017-01-23 · https://youtu.be/sczCF5oOubM?t=4521
- 2017-09-22 · https://youtu.be/CwcATwClfWg?t=13575

### 3. Spendenampel im HUD
Eine Ampel am Rand zeigt, wie nah das nächste Spendenziel ist: Rot heißt weit weg, Gelb heißt gleich, Grün heißt erreicht. Springt sie auf Grün, passiert etwas, zum Beispiel ein Umweg oder eine Durchsage.
- **Teilweise vorhanden** – Der Chat kennt die Spendenampel. Eine Zielanzeige mit Umschaltung im HUD gibt es noch nicht.
- 2015-05-12 · https://youtu.be/5LuiPJK5fo4?t=2601
- 2017-02-01 · https://youtu.be/UOBSMzpMcIM?t=3994

### 4. Blind Booking
Der Chat bezahlt ein Navi-Ziel, das erst bei der Ankunft enthüllt wird. Bis dahin zeigt das Navi nur „???“ und die ungefähre Richtung.
- **Teilweise vorhanden** – Blind Booking steht in data-spenden und im Turiner Ortschat. Das Navi verrät sein Ziel weiterhin.
- 2018-06-27 · https://youtu.be/ynEnKRIm_c0?t=65
- 2018-08-28 · https://youtu.be/XR29m9NQlMQ?t=6

### 5. „Eins in den Chat“
Bei Abzweigungen, Imbiss-Fragen oder der Rahmenwahl gibt es eine kurze Abstimmung: Der Chat flutet „1“ oder „2“, und ein Balken zählt mit.
- **Im Kern umgesetzt** – Bei der Wahl des Zwischenstopps stimmen die Zuschauer mit Zahlen ab (game/zwischenstopp).
- 2025-03-25 · https://youtu.be/t0DozIeITSU?t=749
- 2025-12-09 · https://youtu.be/fdNcPGvbTWA?t=358

### 6. Jackpot-Spiel
Ein Mini-Spiel, bei dem jede Runde 10 € in einen Jackpot legt. Wer zuerst den richtigen Ort, die richtige Zahl oder den richtigen Brunnen errät, gewinnt alles für den Stream.
- **Offen** – Am Automaten fällt das Wort Jackpot. Der gemeinsame Topf fehlt.
- 2017-03-25 · https://youtu.be/LGfQ7_gUVdw?t=5421
- 2017-04-29 · https://youtu.be/DpMZB71JMDM?t=4612

### 7. Datenvolumen-Umrechnung
Jede Spende wird nebenbei in Streamzeit umgerechnet: „3 € = 35 Minuten Stream“. Im Ausland wird es absurd: „14 € = 2 Sekunden in der Schweiz“.
- **Teilweise vorhanden** – Spenden für Datenvolumen in data-spenden. Eine Umrechnung in Sendezeit fehlt.
- 2017-03-31 · https://youtu.be/jxYlIGuXPlo?t=5575
- 2017-05-20 · https://youtu.be/Kj4ybwL1-0Y?t=9592

### 8. Spaß-Mindestpreise
Im Navi-Gebot stehen unerreichbare Ziele mit Mindestgebot, zum Beispiel „ISS – ab 75.000 €“ oder „Hawaii – ab 3900 €“. Gebucht werden sie nie, aber der Chat kommentiert sie.
- **Offen** – Es gibt keine Auswahl unerreichbarer Spaßziele mit Mindestpreis.
- 2017-08-23 · https://youtu.be/dlHhuuqDtjI?t=1771
- 2017-05-20 · https://youtu.be/Kj4ybwL1-0Y?t=10447

### 9. Kanalpunkte-Wetten
Der Chat setzt Kanalpunkte statt Euro darauf, ob Mini Adam das Ziel vor Sonnenuntergang erreicht oder ob der Brunnen läuft. Ausgewertet wird am Ende des Streams.
- **Im Kern umgesetzt** – Eine Kanalpunkte-Wette mit Auswertung läuft für die fünf Jobs (game/fivejobs). Andere Wettfragen wären Varianten.
- 2024-03-24 · https://youtu.be/d4tPwPF9q9k?t=1169
- 2025-07-23 · https://youtu.be/lbItN-BYlKE?t=1465

### 10. Feuerwerk ab 100 Zuschauern
Erreicht der Stream 100 Zuschauer, zündet Mini Adam Wunderkerzen oder ein kleines Feuerwerk am Tesla.
- **Offen** – Keine Zündung bei der Marke von 100 Zuschauern.
- 2017-02-01 · https://youtu.be/UOBSMzpMcIM?t=9531
- 2017-05-14 · https://youtu.be/DzLLyDbcqIA?t=2290

### 11. Brunnen-Mutprobe
Der Chat stellt an einem Brunnen eine Mutprobe, zum Beispiel „einmal durch den Spuckbrunnen laufen“. Mini Adam nimmt an oder kneift, und der Chat reagiert darauf.
- **Offen** – Eine Mutprobe am Wasserstrahl ist bisher keine BrunnenTV-Szene.
- 2018-06-25 · https://youtu.be/GRBA3CXbrhk?t=6890
- 2017-05-20 · https://youtu.be/Kj4ybwL1-0Y?t=11746

### 12. Pappkarton-Sprung
Am Straßenrand liegt ein Haufen Pappkartons. Wer hineinfährt, bekommt einen kleinen Hüpfer, Konfetti aus Pappe und den Rahmen „Pappkarton“ gratis.
- **Teilweise vorhanden** – Kartons gibt es als Rahmen, als Haufen in der Modellstadt (world/kit/street) und zum Draufspringen als Mitbringsel (data-funde). Der Sprung als Fahrmanöver fehlt.
- 2017-04-22 · https://youtu.be/Sjnbu_zuts4?t=5846
- 2019-03-08 · https://youtu.be/wgC-bHSNANk?t=575

## B. Sprachdurchsagen

### 13. Kassandra: „Ich habe ja keinen freien Willen“
Fräulein Kassandra liest eine absurde Durchsage vor und fügt trocken hinzu: „Ich habe ja keinen freien Willen.“
- **Teilweise vorhanden** – Der Chat kommentiert den freien Willen. Kassandras eigener Nachsatz fehlt.
- 2018-07-21 · https://youtu.be/6d8w-vcrk18?t=441
- 2018-06-12 · https://youtu.be/hwIbo9D8WAI?t=7447

### 14. Kassandra: „Kopenhagen oder Koblenz – Hauptsache Brunnen“
Eine Durchsage, wenn das Navi-Ziel wechselt. Beide Orte gibt es im Spiel schon.
- **Teilweise vorhanden** – Der Vergleich steht im Koblenzer Ortschat. Eine Sprachansage beim Zielwechsel fehlt.
- 2018-06-25 · https://youtu.be/GRBA3CXbrhk?t=10255

### 15. Das „Achtung“-Präfix
Bei der Box im Tesla fehlen manchmal die ersten Silben, ähnlich wie bei echten Bluetooth-Boxen. Deshalb beginnen Durchsagen mit „Achtung, Achtung …“, und eine davon kommt absichtlich abgeschnitten an („…tung, bitte die Spur frei“).
- **Teilweise vorhanden** – Das doppelte Achtung steht bereits in Durchsagen, die fehlende erste Silbe im Chat. Kein absichtlich abgeschnittener Ton.
- 2018-05-20 · https://youtu.be/3Bz2WAeyeXI?t=251

### 16. Kinderstimmen (Kalle & Lotte)
Zwei neue Kinderstimmen für das Sprachstudio, die alles betont fröhlich vorlesen. Im Stream hießen sie Kevin und Lisa; wenn das Namen eines echten Sprachprodukts sind, wären „Kalle & Lotte“ ein Parodiename.
- **Teilweise vorhanden** – Kevin ist als Kinderstimme in data und speech eingestellt. Ein zweites Kind fehlt.
- 2018-06-24 · https://youtu.be/SrPchdojOIc?t=111

### 17. Sprichwort-Mix
Eine Durchsage mit verdrehten Sprichwörtern, etwa „Wer anderen eine Grube gräbt, sollte nicht mit Steinen werfen“. Das passt gut zu OMI oder Herrn Schönnbrun.
- **Teilweise vorhanden** – Der Chat wünscht sich die verdrehten Sprichwörter (data-chat). Die Durchsage selbst fehlt.
- 2018-04-12 · https://youtu.be/PWikA-k9R48?t=330

### 18. „Die Polizei ist informiert“
Ein amtlicher Satz, der bei jeder Kleinigkeit kommt, zum Beispiel beim Parken am Brunnen oder bei einem Kratzer. Die Polizei Gifhorn kann danach auftauchen.
- **Teilweise vorhanden** – Nach einem Unfall meldet der Chat, dass die Polizei Gifhorn informiert ist (data). Eine eigene amtliche Durchsage beim Parken fehlt.
- 2018-02-20 · https://youtu.be/yrzjiFv1ucU?t=2220

## C. Chat-Sprüche

### 19. „Party People!“
Der klassische Gruß zum Streamstart, den Mini Adam beim Start ausruft und der Chat zurückruft.
- **Teilweise vorhanden** – Der Chat grüßt beim Start und beim Dazukommen (data). Kein festes Wechselspiel mit Mini Adam.
- 2017-03-31 · https://youtu.be/3NLWznkppoM?t=0
- 2017-05-14 · https://youtu.be/DzLLyDbcqIA?t=9692

### 20. „Ich wusste, dass das eskaliert“
Der Chat sagt das, sobald etwas schiefgeht. Als Bonus kann ein Bot einen „§53 Eskalationsgesetz“ zitieren.
- **Im Kern umgesetzt** – Der Eskalationsspruch gehört zum Schaden (game/damage). Paragraf 53 steht im Chat.
- 2017-03-25 · https://youtu.be/LGfQ7_gUVdw?t=11616
- 2018-04-12 · https://youtu.be/bdOKRYb-va4?t=63

### 21. „Live ist live“ / „Steht doch LIVE drauf“
Eine Antwort auf Bild-Glitches, Funklöcher und Kratzer.
- **Im Kern umgesetzt** – Der Spruch steht im Chat (data und data-chat).
- 2017-04-16 · https://youtu.be/raFqj8-ygZ0?t=3143
- 2026-08-31 · https://youtu.be/XL5q5dJOJY8?t=708

### 22. „Erfinder von IRL“
Ein Bot nennt Mini Adam stolz „Erfinder von IRL“. Ein Lebkuchenherz mit dieser Aufschrift wäre als Rahmen oder Sammelstück denkbar.
- **Im Kern umgesetzt** – Der Erfinder von IRL kommt in Durchsagen und auf Schildern vor. Der Ortschat in Bad Hersfeld erwähnt auch das Lebkuchenherz mit der Aufschrift.
- 2023-12-16 · https://youtu.be/GlUFEMIJ6Hs?t=730
- 2023-12-16 · https://youtu.be/GlUFEMIJ6Hs?t=867

### 23. „Magst du gerne Äpfel?“
Eine zufällige Frage aus dem Chat, die ohne Zusammenhang kommt.
- **Im Kern umgesetzt** – Die Apfelfrage gibt es im Chat und als Aufschrift.
- 2018-04-12 · https://youtu.be/bdOKRYb-va4?t=729
- 2024-03-29 · https://youtu.be/Prc_B7Q2AHw?t=335

### 24. „Das war vorher abgesprochen mit der Administration“
Die Ausrede bei jedem Regelbruch. Weil der Plattformname eine echte Marke ist, im Spiel ohne ihn, also „mit der Stream-Administration“.
- **Im Kern umgesetzt** – Der Chat hat die Ausrede mit der Administration (data-chat).
- 2022-10-22 · https://youtu.be/7jWGNa7FQm0?t=542

### 25. „Ich distanziere mich“
Ein Bot oder Mini Adam distanziert sich feierlich von einer peinlichen Durchsage.
- **Teilweise vorhanden** – Der Satz steht im Chat. Eine Reaktion von Mini Adam auf genau die Durchsage fehlt.
- 2018-06-29 · https://youtu.be/Kw387jcei5E?t=621

### 26. „Spielstopp!“
Der Chat ruft das, wenn Mini Adam stehen bleibt, etwa an der Ladesäule oder an einer Ampel.
- **Teilweise vorhanden** – Spielstopp gibt es unter anderem bei Kollisionen (data). Das Anhalten an einer Ampel ist kein eigener Auslöser.
- 2025-08-25 · https://youtu.be/ku66H89XTEc?t=1604
- 2026-04-26 · https://youtu.be/V0KkmYixWr0?t=1729

### 27. „Nein, Spaß“ / „Doppelspaß“
Eine Behauptung, die sofort zurückgenommen wird. OMI kann ein „Nein, Spaß“ nachschieben.
- **Teilweise vorhanden** – Die Rücknahme gibt es im Chat und bei Ortsdurchsagen. OMI nutzt sie nicht als eigenen Nachsatz.
- 2024-03-29 · https://youtu.be/Prc_B7Q2AHw?t=23

### 28. „Adam hat die Gefahr heruntergespielt“
Eine Chat-Zeile im Nachrichtenton nach einem Beinahe-Unfall oder einer leeren Batterie.
- **Im Kern umgesetzt** – Der Spruch reagiert unter anderem auf hohes Tempo (data und game/damage).
- 2022-05-29 · https://youtu.be/Bo4WxVjRkkI?t=232
- 2024-01-07 · https://youtu.be/aW3LTbZewEs?t=112

### 29. „Lass ein Abo da, Grundgütiger“
Eine Bot-Bitte im Live-Bereich, wenn lange keine Abos kamen.
- **Teilweise vorhanden** – Der Ruf steht bei den Abo-Reaktionen (data). Die besondere Bitte nach einer längeren Abo-Pause fehlt.
- 2023-08-20 · https://youtu.be/szUfE6uucqg?t=184

### 30. „Wir bleiben in Kontakt“ / „Kuss geht raus“
Zwei Abschiedsformeln für das Streamende vor dem Abspann.
- **Teilweise vorhanden** – Beide Formeln stehen in data und data-chat. Ein festes Paar vor dem Abspann fehlt.
- 2017-04-22 · https://youtu.be/Sjnbu_zuts4?t=2782
- 2025-04-08 · https://youtu.be/39ekFFBPZ04?t=1974

## D. Gags und Weltobjekte

### 31. MülleimerTV
Das Gegenstück zu BrunnenTV: Mülleimer am Straßenrand werden angehupt und bekommen eine Folge im Mülleimer-Album, zum Beispiel „A337“.
- **Teilweise vorhanden** – A337 kommt auf einem Schild vor und der Chat nennt MülleimerTV. Filmen und Sammeln fehlen.
- 2015-04-29 · https://youtu.be/2asxBlYvOmI?t=25
- 2016-05-28 · https://youtu.be/YZihvspMOrk?t=2788

### 32. Schilder-Kritik: Kritzelschrift und QR-Code
Mini Adam und der Chat lästern über Schilder in Comic-Schrift oder mit QR-Code. Weil der Name der echten Schrift eine Marke ist, ist hier allgemein „Kritzelschrift“ gemeint.
- **Im Kern umgesetzt** – Die Schilderjagd in game/schilderjagd umfasst schon die Schriftkritik, QR-Codes kommen im Chat vor.
- 2017-05-14 · https://youtu.be/DzLLyDbcqIA?t=1941
- 2017-08-23 · https://youtu.be/dlHhuuqDtjI?t=317

### 33. Bürsten-Wunderland
Ein kleiner Bürstenladen am Rand, in dem eine erfundene „Bürstenfee“ freundlich verabschiedet: „Bleiben Sie uns gebürstet!“ Das ist als liebevolle Hommage gedacht, nicht als echte Person.
- **Im Kern umgesetzt** – Das Bürsten-Wunderland steht in der Modellstadt. Begrüßung und Abschied sind in data-modellstadt und data-orte-chat zu finden.
- 2026-01-24 · https://youtu.be/im9BUIO-bAs?t=876
- 2026-02-19 · https://youtu.be/H8FS-SJu4rQ?t=926

### 34. Universalfernbedienung
Ein Gadget aus dem Shop, mit dem Mini Adam Fernseher in Schaufenstern umschalten kann. Im Fenster läuft dann zum Beispiel BrunnenTV.
- **Teilweise vorhanden** – Die Fernbedienung gibt es als Mitbringsel in Ingolstadt (data-platzladen). Fernseher umschalten kann man damit noch nicht.
- 2018-04-12 · https://youtu.be/bdOKRYb-va4?t=1089
- 2022-03-25 · https://youtu.be/80jJ5wVKZ_c?t=698

### 35. OMI-Weisheiten aus dem Stream
Lieblingszitate, die OMI an passender Stelle bringt, zum Beispiel „Zahlreiche Wegweiser weisen den Weg zum nächsten Wegweiser“ oder „Wir haben nichts erwartet und wurden trotzdem enttäuscht“.
- **Teilweise vorhanden** – Beide Beispiele kommen im Chat vor (data). Ein eigener OMI-Auftritt dafür fehlt.
- 2018-02-28 · https://youtu.be/igKN8Pbw2cg?t=138
- 2024-02-08 · https://youtu.be/3xxKHPAClqY?t=155

### 36. Imbiss-Regeln
Am Imbiss fragt der Chat nach festen Regeln: Gehört Rotkraut in den Döner? Wie steht der Crêpe-Index (Preis pro Crêpe) hier?
- **Teilweise vorhanden** – Der Chat kennt den Crêpe-Index und fordert Rotkraut im Döner. Eine eigene Imbissrunde fehlt.
- 2024-03-07 · https://youtu.be/kXc8jkQ2MP0?t=579
- 2024-06-22 · https://youtu.be/3H5WEmxqjsU?t=1027

## E. Orte und Brunnen

### 37. „Der Brunnen ist aus“
Manchmal ist der Brunnen am Navi-Ziel abgestellt. Herr Schönnbrun ist empört („Seriöses Format, wir brauchen echte Brunnen!“), und die Folge zählt nur halb.
- **Im Kern umgesetzt** – Ausgeschaltete Brunnen sind einer von mehreren Zuständen in game/zustand. Das Album registriert sie, eine halbe Wertung ist nicht Teil der Regel.
- 2022-10-23 · https://youtu.be/kGGewwvJBLs?t=1047
- 2018-01-09 · https://youtu.be/WfpILV84dy0?t=1009

### 38. Staffelfinale am Schönen Brunnen in Nürnberg
Nach einer bestimmten Zahl an Folgen gibt es ein BrunnenTV-Staffelfinale in Nürnberg, mit eigener Ansage und Konfetti.
- **Im Kern umgesetzt** – Der Schöne Brunnen ist bereits Staffelfinale (game/album, game/brunnentexte).
- 2018-03-19 · https://youtu.be/yrzbjK958EI?t=341
- 2018-03-20 · https://youtu.be/lO2fVi53ztY?t=6504

### 39. Sonderbrunnen fürs Album
Seltene Brunnen-Karten mit eigenem Text, zum Beispiel ein Hundebrunnen, ein Doppelbrunnen oder ein „digitaler Brunnen“.
- **Teilweise vorhanden** – Das Album kennt einzelne Bauformen, Zustände und das Finale. Eine seltene Kartenserie für die drei Beispiele fehlt.
- 2024-01-26 · https://youtu.be/CEKhS2Jxkeg?t=31
- 2024-01-07 · https://youtu.be/aW3LTbZewEs?t=913

### 40. Bielefeld gibt es nicht
Fährt man nach Bielefeld, zweifelt der Chat, ob es den Ort gibt. Dazu kommt die „Schwarze-Brunnen-Straße“, an der kein Brunnen steht, also eine BrunnenTV-Folge ohne Brunnen.
- **Teilweise vorhanden** – Die Frage nach der Existenz Bielefelds steht in Ortschat und Durchsagen. Eine Folge an der leeren Straße fehlt.
- 2017-02-01 · https://youtu.be/UOBSMzpMcIM?t=4102
- 2018-04-01 · https://youtu.be/Lj-wsEu6bNQ?t=78

### 41. Start am Hauptbahnhof
Jeder Stream beginnt auf einem Bahnhofsvorplatz. Mini Adam stöhnt darüber, wie viel Pech er mit Bahnhofsvorplätzen hat.
- **Offen** – Der normale Start liegt an der Ladesäule. Die Bahnhofserwähnungen im Ortschat ändern daran nichts.
- 2017-04-16 · https://youtu.be/raFqj8-ygZ0?t=352
- 2018-05-01 · https://youtu.be/aYZgTYqSG70?t=16

### 42. „Passage, Galerie oder Arkaden?“
Ein Ratespiel vor jedem Einkaufszentrum, bei dem der Chat tippt, wie es heißt.
- **Teilweise vorhanden** – Der Ortschat kennt die drei Namen, das Ratespiel fehlt.
- 2017-05-14 · https://youtu.be/DzLLyDbcqIA?t=5285

### 43. Harz: Torfhaus und Elend
Zwei Ortsfakten für OMI: In Torfhaus wohnen neun Leute, und in Elend steht die kleinste Holzkirche („schon fünfmal gehört“).
- **Im Kern umgesetzt** – Beide Pointen sind schon im Ortschat, die Zählung in Torfhaus auch in einer Durchsage.
- 2018-01-12 · https://youtu.be/noKPMVtPuT0?t=5
- 2018-02-20 · https://youtu.be/yrzjiFv1ucU?t=308

### 44. Grenzspaziergänge
Zwei Orte, an denen man über die Grenze geht: Konstanz/Kreuzlingen und die Grenzstraße Bocholt/Dinxperlo. Das HUD zeigt zum Beispiel „Ein Bein im Ausland“.
- **Teilweise vorhanden** – Der Chat nennt die Grenze in Dinxperlo, die Durchsage in Kreuzlingen das Grenzhüpfen. Die begehbare Szene fehlt.
- 2017-05-20 · https://youtu.be/Kj4ybwL1-0Y?t=7560
- 2018-06-19 · https://youtu.be/i18ttNga9wE?t=8306

### 45. „Fasching ist nicht Karneval“ (Hanau)
Eine OMI-Belehrung bei der Einfahrt nach Hanau.
- **Im Kern umgesetzt** – Ortschat und Kassandras Durchsage in Hanau enthalten die Unterscheidung.
- 2025-03-07 · https://youtu.be/5WrMvEulhHk?t=66

## F. Shop-Sammelstücke

### 46. Scambetrugstüte
Eine Wundertüte im Shop in klein, mittel und groß, die offen als „Scam“ angepriesen wird. Drin ist fast immer Unsinn, und eine Scam-Skala zeigt, wie hart man betrogen wurde.
- **Im Kern umgesetzt** – Am Stand gibt es die 20-Euro-Tüte zum Auspacken (data-funde, game/marktkauf). Drei Größen und die Bewertungsskala wären Zusätze.
- 2025-07-25 · https://youtu.be/3B4N3bsBl7s?t=0
- 2023-08-31 · https://youtu.be/-3HImjquuss?t=1154

### 47. Null-Euro-Schein
Ein wertloser Schein als Sammelstück, den es auch als Trostpreis gibt.
- **Im Kern umgesetzt** – Der 0-Euro-Schein ist ein Fundstück (data-funde).
- 2022-10-22 · https://youtu.be/7jWGNa7FQm0?t=504
- 2026-08-31 · https://youtu.be/XL5q5dJOJY8?t=209

### 48. SkylineTV-Münze
Eine eigene Münze für den Wunschbrunnen. Wirft man zu viele hinein, sagt OMI: „Der Meeresspiegel steigt.“
- **Teilweise vorhanden** – Wunschbrunnen und Meeresspiegel-Spruch gibt es in game/rubriken und game/brunnentexte. Die Münze wird in Rom erwähnt. Ein eigener Gegenstand zum Werfen fehlt.
- 2022-12-02 · https://youtu.be/b2Pq4dgkSMg?t=1038
- 2022-12-02 · https://youtu.be/b2Pq4dgkSMg?t=1063

### 49. Souvenir-Magnet und Münzpresse
Pro Ort ein Magnet oder eine gepresste Münze fürs Album, dazu ein „Stromkasten der Woche“.
- **Teilweise vorhanden** – Den Kühlschrankmagneten gibt es als Mitbringsel (data-funde). Der Chat kennt die Münzpresse und den Stromkasten der Woche. Die Presse lässt sich noch nicht bedienen.
- 2025-07-06/08 · https://youtu.be/lbItN-BYlKE?t=214
- 2018-05-01 · https://youtu.be/RaxZ46YXOaU?t=7407
- 2018-09-13 · https://youtu.be/4hRfJtky5UQ?t=444

### 50. BrunnenTV-Stempelkarte
Eine Treuekarte, die pro Folge einen Stempel bekommt. Bei voller Karte gibt es einen Rahmen.
- **Teilweise vorhanden** – Die Kundenkarte liegt in den Fundstücken (data-funde) und der Chat kennt sie. Die Stempel und der Rahmen für eine volle Karte fehlen.
- 2024-04-14 · https://youtu.be/jKAoJwmRK3o?t=39

### 51. Datenschutzpapier der „DSGVO GmbH“
Ein Blatt, das Mini Adam jedem Passanten vor die Kamera hält. Als Shop-Item lässt es für kurze Zeit Gesichter im Stream verpixeln.
- **Teilweise vorhanden** – Die Modellstadt hat die DSGVO GmbH mit verpixelten Leuten. Das Papier als benutzbarer Gegenstand fehlt.
- 2018-06-24 · https://youtu.be/SrPchdojOIc?t=37
- 2026-08-01 · https://youtu.be/CP-taJM775s?t=14

### 52. „… 3000“
Hängt an Upgrades nach dem Muster der Zweitkanal-Namen, zum Beispiel „Megafon 3000“ oder „Wischwasser 3000“.
- **Teilweise vorhanden** – Die Zweitkanalnamen stehen im Chat und auf Schildern. Die Ausrüstung trägt den Zusatz bisher nicht als Reihe.
- 2025-02-23 · https://youtu.be/iELgQN57kLc?t=244
- 2025-02-26 · https://youtu.be/NvhLmC7ekZk?t=496

### 53. SIM-Rucksack mit Lüfter
Ein Upgrade für weniger Funklöcher: ein Rucksack mit vielen gebündelten SIM-Karten und einem lauten Lüfter („Ich träume nur von SIM-Karten“).
- **Teilweise vorhanden** – Rucksack und Lüfter kommen in den Texten vor. Es gibt kein solches Upgrade gegen Funklöcher.
- 2026-01-24 · https://youtu.be/im9BUIO-bAs?t=816
- 2018-06-29 · https://youtu.be/Kw387jcei5E?t=736

## G. Personen-Cameos (nur Parodienamen)

### 54. Off-Sprecher im Abspann, Parodiename „Jonas Limette“
Eine tiefe Off-Stimme spricht den Abspann wie im Fernsehen.
- **Offen** – Ein eigener Sprecher für den Abspann fehlt.
- 2017-04-26 · https://youtu.be/-6Vceruwfqc?t=685

### 55. Moderatorin mit Bannhammer, Parodiename „Tine Hammerschlag“
Eine Moderatorin im Live-Bereich räumt mit dem Bannhammer auf, wenn der Chat zu wild wird.
- **Teilweise vorhanden** – Der Chat erwähnt den Bannhammer. Eine neue Moderatorin gibt es dafür nicht.
- 2017-10-05 · https://youtu.be/9gUbPeF9DaI?t=358

### 56. Nummerierte Guides („Guide Nummer 17“)
Ortsführer am Brunnenplatz tragen Nummern, und OMI zählt mit.
- **Teilweise vorhanden** – Die Ein-Guide-Regel steht in data-memes. Sichtbare Nummern für die Guides fehlen.
- 2017-09-14 · https://youtu.be/k_t2WNsJzYc?t=459

### 57. Der Kameramann
Ein Kameramann ohne Namen, der rückwärts vorausläuft und manchmal „verloren“ geht. Dann fragt der Chat: „Wir haben den Kameramann verloren?“
- **Teilweise vorhanden** – Der Ehrenkameramann steht in data-memes. Eine rückwärts vorauslaufende Figur fehlt.
- 2017-03-31 · https://youtu.be/jxYlIGuXPlo?t=702
- 2024-02-22 · https://youtu.be/SCftwqZKT1U?t=1364

### 58. „Der Typ von Gnossi“ (Parodiename „Gnossi“ für den bekannten Streamer)
Passanten erkennen Mini Adam nicht und fragen: „Bist du nicht der Typ von Gnossi?“
- **Teilweise vorhanden** – Der Ortschat hat die Verwechslung schon mit König Knolli. Eine weitere Person ist dafür nicht erforderlich.
- 2022-06-30 · https://youtu.be/K77rctUePKQ?t=105
- 2023-02-24 · https://youtu.be/OuXA1ciZGTQ?t=1052

### 59. „Wo bleibt Monte?“ mit BontanaBack
Der Chat fragt, wo der große Streamer bleibt. Als Parodiename kann BontanaBack aus dem Spiel weiterlaufen, mit Treppe und Verspätung.
- **Teilweise vorhanden** – BontanaBack tritt als großer Bieter auf (game/economy). Die Treppenszene fehlt.
- 2024-03-29 · https://youtu.be/Prc_B7Q2AHw?t=1264
- 2023-08-28 · https://youtu.be/0ddoDm6SZcE?t=70

---

Absichtlich weggelassen habe ich alles zu Adams Tod und Berichten darüber, „Zukunftsadam“, Politik, echte Marken, Gesundheit oder Behinderung echter Menschen, Spott über Privatpersonen und Songtexte.

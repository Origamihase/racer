# Übergabe für Claude Code

## Zwei Tabs, F5 und die Zurück-Taste · #543

Auf `6b4018a0` verdrängten acht spätere Teilbuchungen in Tab B den Beleg für die angehaltene Fahrt in A. Bei der Rückkehr machte das Spiel aus 64,51 € insgesamt 120,14 €. Ebenso zählte es Verluste, Fahrten, Kilometer, Ziele und Schäden doppelt. Nachgestellt mit den Spielmodulen in Chromium [beim Neuladen](https://github.com/Origamihase/racer/issues/543#issuecomment-8301553907) und [beim Navigieren über den Zurück-Cache](https://github.com/Origamihase/racer/issues/543#issuecomment-8302252502).

`src/save.js` behält die letzten 500 offenen Teilbuchungen (`lk`). Für abgemeldete Seiten, abgerechnete Streams und frühere Teilbuchungen ohne Kennzeichen bleiben je acht Belege. Beim Zusammenführen wandert eine geänderte Buchung wie bei der direkten Abrechnung ans Ende. Vorher fiel gerade der neue Abschluss aus der vollen Liste. Traf danach der veraltete Zwischenstand wieder ein, wurden aus 30 € und neun Fahrten 50 € und zehn Fahrten.

Ältere Tabs schreiben nur die jüngsten acht Teilbuchungen zurück. Deshalb liegt die vollständige Liste zusätzlich in `settledV2`, solange es offene oder abgemeldete Seiten gibt. Beim Einlesen werden spätere Buchungen aus dem alten Format übernommen. Im Spiel bleibt es bei einer Liste. Geprüft mit den Lesern und Schreibern beider Versionen, auch nach einem Zurücksetzen. Schon verlorene Belege lassen sich nicht rekonstruieren. Das betrifft auch eine ältere Fassung, die selbst außerhalb ihrer acht Belege abrechnet, und die älteste von mehr als 500 unbestätigten Fahrten.

`tabs-test` prüft das Neuladen und die Rückkehr mehrerer Seiten bei vier Varianten der Web Locks. `save-test` prüft zusätzlich die Grenze, den Versionswechsel, die Freigabe und das Zusammenführen bei gleichem Zeitstempel. Alle drei Wege sind mit Einnahmen und Verlusten abgedeckt. Die Prüfung im gemeinsamen Lauf steht noch aus.

## Ladestrom auf halbe Cent prüfen · #543

Bei 78 % Rest im 75-kWh-Akku kostete das Vollladen in Auerswalde 8,08 € statt 8,09 €. Bei der Umrechnung in Cent wurde aus 808,5 durch Gleitkommaarithmetik ein Wert knapp darunter. Das betraf auch den Zwischenstand. `ladeKosten` und `ladeBetrag` gleichen diese Ungenauigkeit beim Runden der Energiemenge und der Beträge in Euro und Landeswährung aus. Bisher gebuchte Beträge bleiben erhalten.

`ladepreis-test` rechnet unabhängig mit ganzen Einheiten. Auf `6b4018a0` scheiterten sieben Prüfungen, darunter die Abrechnung beim Beenden und James’ Nachricht in Franken. Mit der Korrektur stimmen 134.000 Rechnungen zu 125 Tarifen. [Reproduktion](https://github.com/Origamihase/racer/issues/543#issuecomment-8302860232). Offen bleibt die getrennt gemeldete [Anzeige im Abspann bei einem Wechsel zwischen NOK und SEK](https://github.com/Origamihase/racer/issues/543#issuecomment-8302937602).

## Vier Wohnmobile im Chat · #541

[Die Wohnmobile](https://github.com/Origamihase/racer/issues/541#issuecomment-8297977789) verschwinden einzeln, wenn ihr Vorsprung zu groß wird. Jetzt bleibt die ganze Gruppe gespeichert. Vor der Ankündigung und vor jeder Chatzeile prüft das Spiel, ob die Gruppe noch vollständig ist und nach der Ausfahrt mitfährt.

`spielspass` lässt Wagen vor und während der Meldung verschwinden. `mitverkehr` prüft auch eine geteilte Gruppe an der Ausfahrt. Bei 60 Zusatzfahrten entfielen die 30 falschen Ankündigungen. Alle 24 vollständigen Gruppen wurden weiter gemeldet. Offen bleibt der gemeinsame Prüflauf.

## Drängler nach dem Wiedereinscheren · #541

[Bei Tempo 200](https://github.com/Origamihase/racer/issues/541#issuecomment-8297311336) machte Adam kurz Platz, scherte wieder ein und bremste. Der Drängler hatte seine stärkere Bremse schon abgegeben, hielt aber noch den kurzen Abstand. Er berücksichtigt jetzt beim Wiedereinscheren auch den zusätzlichen Bremsweg. Die Bremsgrenzen bleiben erhalten.

`verkehrski` prüft das Manöver bei 20, 30 und 60 Bildern pro Sekunde, jeweils mit Nachbarwagen und auf freier Bahn. Von 96 Zusatzfahrten bei 160 bis 215 km/h zeigten vorher 88 einen Sprung, jetzt keine. Offen bleibt der gemeinsame Prüflauf.

## Gruß an den reisenden Brunnen · #541

[Wenn Adam lange hinter dem Tieflader blieb](https://github.com/Origamihase/racer/issues/541#issuecomment-8297739595), konnte der nächste Termin den ersten Schwertransport kurz vor dem Hupen ersetzen. Jetzt wartet der nächste Transport, solange der erste noch aktiv ist. Nach 600 Metern prüft das Spiel die Lage erneut.

`spielspass` hupt im selben Bild sowie zur Kontrolle schon vor dem Termin. Pro Transport gibt es einen Gruß. Wenn er weg ist, kann der nächste starten. Bei der Gegenprobe übernahm `veraltet` den Tieflader aus dem ersten Versuch. Jetzt startet jeder Versuch mit freier Strecke und prüft den Start, bevor OMI hinter dem Tieflader spricht oder nach dem Überholen schweigt. Offen bleibt der gemeinsame Prüflauf.

## Bezahlte Ehrenrunde der Polizei Gifhorn · #541

[Beim Beschleunigen oder vor der Ausfahrt](https://github.com/Origamihase/racer/issues/541#issuecomment-8298903740) konnte die Streife verschwinden, bevor das Martinshorn zu hören war. In diesem Fall wartet die Ehrenrunde wieder auf eine freie Autobahn. Der nächste Versuch gehört zum selben Einsatz. Die Ankündigung und der Zähler im Abspann bleiben einmalig.

`bezahlt` prüft mit zwei Zufallsfolgen das Verschwinden, die Abfahrt, zwei verlorene Versuche, eine schon gehörte Runde, einen normalen Einsatz und den Neustart. Im Funkloch bleibt der Ersatz aus. Im Prüffall mit voller Spur fährt die Streife nach der Freigabe jetzt bis in Hörweite. Offen bleibt der gemeinsame Prüflauf.

## Streifer oder Frontalstoß beim Lenken · #541

Bei 85 km/h in Kassel, Pfeil links von 10.050 bis 10.500 ms, wurde aus dem Streifer bei 20 Bildern je Sekunde ein Frontalstoß. Der erste Kontakt liegt beim Lenken zwischen zwei Bildern, gewertet wurde die Lage danach. Auf gerader Gegenspur grenzt `streiferBeimLenken` in `gegenverkehr.js` die erste Berührung jetzt durch zwölf Halbierungen ein. Zum Trennen der Wagen zählt weiter die volle Überdeckung am Ende des Schritts. Die Lenkung ist unverändert.

Von 48 Reihen mit je zehn Bildfolgen werten noch drei unterschiedlich, vorher 28. Der Rest kommt aus der Glättung des Winkels, die je Bild rechnet. Sie bleibt, wie sie ist ([Messung](https://github.com/Origamihase/racer/issues/541#issuecomment-8307447377), [Übergabe](https://github.com/Origamihase/racer/issues/541#issuecomment-8308588678)).

`gegenabbiegen` prüft den Streifer und den echten Frontalstoß bei 20, 30, 60 und 120 Hz mit und ohne Wertung auf Schaden, Rechnung und Weiterfahrt. Auf dem Stand davor schlägt der Streifer bei 20 Hz an. Für jede Wiederholung der Abbiegeprobe beginnen die Fahrzeuggewichte wieder bei null.

## Schaden bei gerader Fahrt · #541

[Auftrag für Lauf 80](https://github.com/Origamihase/racer/issues/541#issuecomment-8299711192). Die rechteckigen Kästen meldeten schon vor dem Kontakt der Stoßfänger Schaden. Lenkte nur der Nachbar, fehlte sein Winkel. Außerdem konnte ein langer Zeitschritt die Grenze zwischen Auffahren und Streifen überspringen. Jetzt prüfen Verkehr und Gegenverkehr dieselben Umrisse. Bei gerader Annäherung entscheidet der Kontakt an dieser Grenze über die Trefferseite. Zum Trennen zählt weiterhin die tatsächliche Überdeckung.

`gegenabbiegen` prüft 72 Begegnungen in Hanau und Kassel mit Schadenspunkten und Rechnung. `ueberholkontakt` prüft Bremsen, Rückwärtsfahrt, beide Seiten und den schrägen Lkw. `verkehrski` misst den Abstand am gedrehten Lkw und prüft beim Sportwagen leichte und volle Bremsung. Zusätzlich 4.704 Auffahrversuche mit festen und wechselnden Bildzeiten gegen 1-ms-Schritte verglichen, alle Trefferseiten stimmen überein. Offen bleibt der gemeinsame Prüflauf.

## Erste Abfahrt nach dem Start oder dem Brunnen · #541 und #680

Die Fahrt legte in Mannheim die A6 vor dem ersten Gebot fest. Von Worms kommend ging es nach dem Brunnen über das Viernheimer Dreieck nach Heidelberg, 50,26 statt 22,56 km. Der längere Zubringer hält den Knoten bis zum Gebot außer Sicht. Fahrt, Vorschau und Ladestopps planen mit den bisherigen Sperren. Eine Durchfahrt oder ein bekannter Zwischenstopp braucht den zusätzlichen Weg nicht.

[Wie vereinbart](https://github.com/Origamihase/racer/issues/541#issuecomment-8303853921) bleibt der kurze Start überall erhalten, wo keine kürzere Fahrt über eine andere Straße nachgewiesen ist. Von 402 Startorten bekommen 32 dafür 1,50 km mehr Zubringer. An 31 davon war mindestens ein bisheriges Gebot betroffen. Von Heidelberg aus steht Mannheim erst jetzt zur Wahl. In Flensburg bleibt der Start kurz, weil das erste Gebot den Autozug nach Sylt ausschließt. Nach dem Brunnen kann hier und an den 32 Orten der Weg zur nächsten Landstraße 1,85 km zusätzlich kosten.

`weiterfahrt` vergleicht jeden der längeren Starts mit dem kurzen Weg und prüft sechs Richtungen aus je 24 Orten. `trip` prüft die Grenze und die sichtbare Auffahrt. Die Zielauswahl bei schon festgelegter Richtung steht im nächsten Abschnitt ([Messung](https://github.com/Origamihase/racer/issues/541#issuecomment-8303394672)).

## Kein großer Umweg beim ersten Gebot · #541

Steht die Richtung schon vor dem ersten Gebot fest, konnte es von Binz nach Prora über Stralsund gehen. In Elend und Reutte ist es der zweite Knoten. `freierStart` rechnet jetzt auf einer Kopie, wie lang der Weg ohne diese Bindung wäre. Ziele mit mindestens 50 % und mehr als 8 km Umweg fallen aus der ersten Wahl, wenn zwei andere in der verbleibenden Zeit erreichbar sind. Die Straße, das Überbieten und Ladestopps bleiben unverändert.

An 402 Startorten entfallen so 73 große Umwege, zwölf Ziele kommen als Ersatz dazu. An acht Orten bleibt es beim alten Ziel, weil zwei Alternativen fehlen. [Messung](https://github.com/Origamihase/racer/issues/541#issuecomment-8305987626).

`zielwahl` prüft sieben Starts samt den Grenzen von Zeit und Weg, auf dem Stand davor mit sechs Fehlern. `weiterfahrt` nennt Orte beim Namen, denen ein längerer Zubringer fehlt oder die ihn nicht mehr brauchen. Das hilft bei neuen Straßen.

## Bezahlte Ziehung im Kaugummi-Heft · #543

Bei F5 oder Neustart während der 360 ms zwischen Einwurf und Landung fehlte im Heft genau die bezahlte Ziehung. In Alsfeld standen zwar 104,80 € im Guthaben, aber weder die leere Ausgabe noch die gewonnene Wette im Heft. Beim normalen Beenden holte `cutShort` beides nach. [Reproduktion](https://github.com/Origamihase/racer/issues/543#issuecomment-8302757166).

`Kaugummi.zieh` zählt den Einwurf jetzt einmalig für das Heft. Für eine bereits entschiedene Runde prüft es dasselbe Ergebnis wie `offenGeld` an einer Kopie. Tafel, Schale, Reaktionen und Auszahlung warten wie bisher auf die Landung.

`kaugummi-test` prüft eine Doppelziehung mit beiden Tipps und ohne Tipp, `zwischenstand-test` vergleicht das wieder eingelesene Heft vor und nach dem Beenden. Auf `6b4018a0` schlugen neun und 58 Prüfungen fehl. In 80 simulierten Abläufen stimmen nach der Änderung Guthaben und Heft bei Neustart, Neuladen, Fortsetzen und Beenden überein. Das Neuladen lief über die Speichermodule mit nachgebildetem Browserspeicher. Die Browserprüfung im gemeinsamen Lauf steht aus.

## Liedwechsel und Empfang im Radio · #541

Wenn der Stream während der Abschlussansage endete oder neu begann, konnte der Rückruf die Ansage des nächsten Liedes noch für den alten Stream planen. Das Radio wartete dann bis zu 45 Sekunden. Beim Streamwechsel gibt der Rückruf das Lied jetzt direkt frei. Nach genau einer Minute Empfang bleibt die Adresse eines Live-Senders trotz Rundungsfehler erhalten.

`radio-test` prüft 24 Wechsel einschließlich ausgeschaltetem Radio und Hintergrund sowie genau 60 Sekunden Empfang mit und ohne Pause. [Auftrag für Lauf 79](https://github.com/Origamihase/racer/issues/541#issuecomment-8296539646). Offen bleibt der gemeinsame Prüflauf.

## Blinker im Gegenverkehr und am Heck · #541

[Messung am Laptop](https://github.com/Origamihase/racer/issues/680#issuecomment-8288407067) und [Auftrag für alle Fahrzeuge](https://github.com/Origamihase/racer/issues/541#issuecomment-8291173651).

- Beim Wechsel der Form um 40 m schrumpfte der vordere Blinker des Transporters von 496 auf 108 cm². Jetzt wächst die sichtbare Fläche von 580 auf 605 cm². Beide Formen verwenden denselben Rahmen oder Ring. Hinten bleiben Bremslicht und Rückfahrlicht frei, vorn die Linsen. In der Ferne bleibt das große Feld.
- `autobau` misst am fertigen Wagen beide Seiten vorn und hinten. Auf dem alten Stand scheiterten 106 der 144 neuen Prüfungen. Jetzt bestehen alle, ebenso die 138 Prüfungen in `fernverkehr`. Zusätzlich 216 Vergleiche von −12° bis +12° im Abstand von 3° auf einer Fahrzeugseite. Offen bleibt der Vergleich auf der Grafikkarte des Laptops.

## Flackernde Farben an zwölf älteren Ortsbildern · #680

[In der Vorbeifahrt](https://github.com/Origamihase/racer/issues/680#issuecomment-8297226824) wechselten die Farben von Wänden, Dächern und Leisten, wo zwei Flächen denselben Platz belegten. Die Anschlüsse sind jetzt getrennt. In Langen entfällt ein doppeltes Wandstück unter dem Giebel. In Bayreuth teilen sich benachbarte Stoffbahnen am Saum denselben Endpunkt.

`platzmotive` prüft die zwölf Orte am Ende von Abschnitt 16 in beiden Entfernungsstufen mit 41 Blicken und 0,3 mm Toleranz. Bei `buendig` entfallen zehn Ausnahmen. Offen bleiben der gemeinsame Prüflauf und die Nachfahrt auf der Adreno für Langen, Warschau, Schweinfurt, Wurzen, Arles und Vatikanstadt.

## Kirchen an der Straße und am Platz · #532

### Nach dem Fotovergleich in Lauf 78

[Auftrag](https://github.com/Origamihase/racer/issues/532#issuecomment-8291173489) und [Fotos](ORTE.md#vier-kirchen-an-der-straße-und-am-platz-532).

- Am Grossmünster zeigte das Spiel ein Tor zur Limmat. Dort sitzen zwei Fenster und darüber ein großer Rundbogen. Die hellen Helme sind jetzt höher als breit. Der gemeinsame Baukasten liefert für Basel in beiden Entfernungen dieselben Geometrie- und Farbdaten wie zuvor.
- Helsinki hat ein Gesims an allen drei Vorhallen. Nur dieser Dom benutzt die geänderte Funktion. In Wien sieht man über der Brüstung das geneigte Rautendach und außen zwei Fensterpaare. Das Riesentor hat einen dunkleren Rand.
- In Mainz standen die beiden westlichen Treppentürme am Langhaus. Sie stehen jetzt als schlanke Achtecke neben der Chorgalerie. Die Westwand des Querhauses hat Rundfenster. Die Osttürme bleiben rund.
- `domfront` prüft die sichtbaren Flächen in beiden Entfernungen. Die neuen Proben schlugen am alten Stand in allen vier Orten an. Die Anfahrt und eine nähere Ansicht aller vier Orte wurden vor und nach dem Umbau im gebauten Spiel verglichen. Offen bleiben die Durchsicht und der gemeinsame Lauf.

### Stand in Lauf 77

[Aufteilung](https://github.com/Origamihase/racer/issues/532#issuecomment-8284906436) und [Fotos der Bauteile](ORTE.md#vier-kirchen-an-der-straße-und-am-platz-532).

- In Wien waren Riesentor, Westfenster und Heidentürme kaum zu erkennen. Der Mainzer Westchor zeigte eine kahle Rundung. Am Grossmünster in Zürich saßen zwei Uhren vor den Türmen. Helsinki fehlten die Tür, die seitlichen Fenster und die Uhr über dem Eingang. Die vier Kirchen haben die sichtbaren Details in beiden Entfernungsstufen bekommen.
- `domfront` prüft durch Strahlen auf das fertige Modell, ob Bögen, Fenster, Gesimse und die Uhr tatsächlich zu sehen sind. Gegenprobe an den alten Modellen und Vergleich von Geometrie, Farben und Maßen des Basler Münsters, das den Zürcher Baukasten nutzt. Der gemeinsame Lauf mit den übrigen Ortsänderungen steht noch aus.

## Abstand beim Spurwechsel · #541

[Auftrag und Gegenproben](https://github.com/Origamihase/racer/issues/541#issuecomment-8291173651)

- Beim Einlenken konnte das Heck eines Lkw Mini Adam streifen. Beim Zurückziehen konnte die Nase schon auf der alten Spur sein, obwohl die Wagenmitte noch Platz hatte. Die Lenkung berücksichtigt jetzt beide Ecken und beim ersten Einschlagen das Aufschließen von hinten. Vor einer Sperrung setzt bei engem Heck die Bremse früher ein.
- Bei schon begonnenem Wechsel und gleichem Tempo fehlten mit einem Zentimeter Abstand bis zu 72 Sekunden lang ein paar Zentimeter zum Lenken. Der Vordermann darf bei freier Strecke sein Wunschtempo kurz um 0,5 km/h erhöhen. Die Grenzen für Kurven, Sperren und Vorderleute bleiben bestehen.
- `verkehrski` prüft 14 Situationen bei 20, 30 und 60 Bildern pro Sekunde, darunter Abbruch, Überholen, Megafon, Baustelle und Ausfahrt. In jedem Schritt zählen die gedrehten Umrisse. Mit der ersten Korrektur allein blieb der Lkw bei allen drei Bildraten nach 15 Sekunden im Wechsel. Auf dem neuen Stand sind alle 403 Prüfungen in Teil 4 grün.

## Einscheren nach dem Megafonruf · #541

Auf der Landstraße stand der Transporter nach dem Platzmachen noch schräg. Wenn beide Wagen lenkten, rechnete der Verkehr dort mit geraden Kästen. Jetzt gelten die Winkel auch abseits der Autobahn. Die Vorprüfung auf Nähe bleibt erhalten.

`ueberholkontakt` lässt Adam bei Tempo 100 nach 1,8 s ohne Schaden vorbeifahren. 0,2 s früher streift er wirklich rechts. Bei 20, 30 und 60 Bildern/s mit und ohne Wertung geprüft. Am Ziel in Hanau und beim Ausparken zählt der Kontakt mit einem stehenden Wagen auch nach Ablauf der Schonfrist genau einmal. [Auftrag für Lauf 79](https://github.com/Origamihase/racer/issues/541#issuecomment-8296539646). Offen bleibt der gemeinsame Prüflauf.

## Gleichzeitiges Lenken und Baustellengasse · #541

[Auftrag](https://github.com/Origamihase/racer/issues/541#issuecomment-8294635942) und [Gegenproben](https://github.com/Origamihase/racer/issues/541#issuecomment-8294945336).

- Beim Spurwechsel beider Wagen rechnete der Verkehr mit der Lage entlang der Straßenachsen. So zählte trotz 36 cm Luft zum Lkw ein Treffer. In der Baustelle fehlte der Winkel der Gasse, dort blieben bei einem Treffer noch 26 cm Platz.
- Beim gemeinsamen Einlenken auf der Autobahn und in der Verschwenkung prüft `bogenKontakt` die Lage beider Wagen zur Straße. Die Ausrichtung des Lkw kommt wie beim Zeichnen aus `carYaw`. Der Gegenverkehr behält seinen Winkel am Brunnenplatz.
- `ueberholkontakt` misst den Abstand an der gezeichneten Lage des Nachbarn. Beide Seiten bei 20, 30 und 60 Bildern/s, rechtzeitiges und spätes Lenken, ein einziger Treffer bis zur Weiterfahrt. Bei 20 Bildern/s bleiben 7,7 cm seitliche Überdeckung knapp unter der Toleranz.

## Beim Überholen neben dem Spurhalter · #541

[16 Fahrten mit Tempomat und enge Fälle mit Sonderfahrzeugen](https://github.com/Origamihase/racer/issues/541#issuecomment-8286031584)

- Beim Ausscheren zählte ein SUV mit knapp 39 cm Luft als Frontschaden. Umgekehrt blieb ein echter Streifer am Transporter aus. Neben einem geradeaus fahrenden Nachbarn zählt jetzt der gedrehte Umriss des Spielers. Die schnelle Abstandsschranke bleibt davor.
- `ueberholkontakt` prüft die Trennung entlang der vier Fahrzeugachsen, einen Punkt an der Transporterflanke im Kotflügel und den Abstand nach dem Stoß. Beide Seiten mit und ohne Wertung. Wie viel Platz die KI selbst beim Spurwechsel lässt, gehört in den nächsten Verkehrsschritt.

## Ladenzeichen im Hof und Wandfarben · #541

[Auftrag für Lauf 78](https://github.com/Origamihase/racer/issues/541#issuecomment-8291173651) und [Gegenprobe zu A194](https://github.com/Origamihase/racer/issues/541#issuecomment-8288474616).

- `hausteile` ließ die 13 Hofvarianten aus, damit sie ihre Grundformen beim Zählen nicht verdoppeln. Jetzt prüft eine eigene Gruppe alle 23 Zeichen auf Kollisionen und vergleicht jede Halterung mit der Grundform. Ein Zentimeter Versatz am Reisebüro genügt für einen Treffer.
- Die Quelltextsuche in `optionen` erkennt, wenn der Listenplatz die Wandfarbe bestimmt. Auch ein ausdrücklich falsches Argument fällt jetzt auf. Der Test vergleicht den ersten hellen Dorfputz mit der Wandfarbe und die fünfte Blüte im Beet mit der Blumenfarbe. Die Änderungen betreffen nur die Prüfstände.

## Fenster an 15 Ladenwänden und beidseitige Ladetafeln · #532

[Vorherbilder](https://github.com/Origamihase/racer/issues/532#issuecomment-8283069728) · [Freigabe](https://github.com/Origamihase/racer/issues/532#issuecomment-8283169366) · [Prüfung der Ladetafeln](https://github.com/Origamihase/racer/issues/532#issuecomment-8286170910)

- Im Rückspiegel oder beim Laden waren die sonst verbauten Seiten einzelner Läden zu sehen. Der Ortsplan wählt die freie Wand anhand von Ort, Laden und Abstand zum Platz oder zur Einfahrt. Die anderen Filialen bleiben gleich. Die Fahrschule in Siegen nutzt die vorhandene Schieferwand mit Wein.
- Über dem Ladedach beginnt ein Teil der Fenster erst ein Stockwerk höher. Die Glasflächen der Rundbögen in Jerewan haben nah und fern denselben Ursprung. Die Apotheke in Chicago behält ihr dunkles Erdgeschoss.
- Hinter der Ladetafel war nur der graue Rücken zu sehen. Vorn und hinten liegt nun dieselbe Textur, der Pfosten endet darunter. Im Linksverkehr drehte die Schriftkorrektur auch den Pfeil um. Sie erfasst jetzt nur die beiden Schriftzeilen.
- `ladenwand` prüft die Platzierung bei Start und Durchfahrt, die Sicht am Dach, das Glas und den Wein in Siegen. `ladestele` prüft beide Seiten in allen Orten, im Linksverkehr zusätzlich Schrift und Pfeil. `grossstadt` zählt die neuen Varianten beim Vergleich zur Breite der jeweiligen Bauweise. Sonst fehlen etwa in Chicago 30,3 m der Ladenzeile. Die vier Kirchen und der Vergleich der Laufzeiten je Ort bleiben eigene Schritte.

## Ortsname im kleinen Querformat · #688

[Freigabe für die letzte Kürzungsstufe](https://github.com/Origamihase/racer/issues/541#issuecomment-8285871341)

- Bei 500 × 320 blieben mit Ausfahrt, Wette und 7.035 km Entfernung noch 35 Pixel für den Ort. Vom neuen Ziel sah man häufig nur „📍 …“. Jetzt entfällt bei Überlauf zuerst die Stecknadel. Sobald wieder Platz ist, kehrt sie zurück.
- Die Klick-Probe stellt diese Kombination für Meldorf (Dithmarschen) und Würzburg her, prüft die Entfernung und räumt den Hinweis wieder ab. Auf dem alten Stand blieb die Stecknadel vor beiden abgeschnittenen Namen. Im Zusammenspiel mit der Farbregel aus A199 bleibt der Ortsname im neuen Stand golden.
- Beim Tippen am Kaugummiautomaten wartete Playwright auf langsamer Softwaregrafik länger als 30 Sekunden auf eine stabile Taste. Die drei Eingaben per Touch und Maus bekommen [wie abgesprochen](https://github.com/Origamihase/racer/issues/541#issuecomment-8292538178) das Zeitlimit des Startknopfs. Alle 19 Eingaben und die Prüfungen ihrer Wirkung bleiben erhalten. Offen bleibt die gemeinsame Prüfung mit A199 in Lauf 78.

## Gegenverkehr hinter der Ausfahrt · #541

[Abbiegen](https://github.com/Origamihase/racer/issues/541#issuecomment-8281421734) und [Bewuchs](https://github.com/Origamihase/racer/issues/541#issuecomment-8282121448) für Lauf 76.

- [Ausweichen auf der Geraden](https://github.com/Origamihase/racer/issues/541#issuecomment-8284059608). Auch der Winkel des Spielers zählt bei der Kontaktprüfung, vorwärts wie rückwärts. Ein Entgegenkommender kann keinen Auffahrschub geben. Sieben Begegnungen in Hanau, jeweils mit und ohne Wertung. In `verkehrski` bleibt das direkte Ausweichen erhalten, eine zweite Fahrt fährt vor dem Ausweichen kurz geradeaus. In Lage G hat der Transporter zu seinen Maßen den richtigen Umriss.
- [Frontalstoß in Hanau](https://github.com/Origamihase/racer/issues/541#issuecomment-8283279182). Beim Ausholen überdeckten sich die Rechtecke vor den runden Stoßfängern. Der erste Stoß schob den Spieler durch die Leitplanke, weitere Kontakte folgten. Wenn beide Wagen aufeinander zufahren und der Gegenverkehr den Platz bis zur Leitplanke versperrt, halten beide beim ersten Stoß an. `gegenabbiegen` prüft den Stillstand mit und ohne Wertung auch bei spätem Lenken sowie einen echten Streifer. Die gemeinsame Prüfung für Lauf 76 steht noch aus.
- Die Gegenfahrbahn endete an der Rampe. Der Wagen fuhr gerade über den Rand und verschwand. Er blinkt und bremst jetzt vor der Einmündung. Die Hinterachse führt den Bogen. Er wartet, wenn der Spieler die Spur oder die Mündung belegt. Nur an dieser Stelle beträgt der Innenradius 7 m. Die Sichtprüfung berücksichtigt, dass der Spieler bremsen kann.
- Neun überhohe Büsche wirkten beim Blick in die Seitenstraße wie eine Wand. Versetzte Fichten und niedriges Unterholz verdecken jetzt das Heck. Die Straße bleibt gerade. Ein Bogen hätte zusätzliche Kanten im Bankett gebraucht. In Kassel blieb die Zahl der Zeichenaufrufe in allen fünf Vergleichsbildern gleich, bei jeweils 184 Dreiecken mehr.
- `gegenabbiegen` prüft unter anderem 144 unveränderte Begegnungen, 56 Fahrten an der Mündung und 216 Sichtlinien zum letzten Bild des Wohnmobils in Kassel im Januar. Die Gegenprobe mit den alten Büschen scheitert an der Streckung. Zusätzlich 405 Ansichten am unbewegten Modell ohne Lücke. Offen bleibt die Gesamtprüfung zusammen mit den anderen Änderungen für Lauf 76.

## Verfolgerkamera beim Einscheren · #541

[Auftrag](https://github.com/Origamihase/racer/issues/541#issuecomment-8263288076) und [Reihenfolge](https://github.com/Origamihase/racer/issues/541#issuecomment-8276479708). Auf `ab5742ce` entwickelt und für Lauf 76 laut [#305](https://github.com/Origamihase/racer/issues/305) auf `c32f547c` aus #688 übernommen und um die Nahfläche ergänzt.

- Bei 80 km/h 12 m vor der Mitte eines Lkw nach 0,4 s die Spur wechseln. Mit dem alten `kameras.js` ist bei 15 Bildern/s im 15. Bild die Mitte des Teslas verdeckt. Auch bei schon voll eingeblendeten Fahrzeugen prüfen. Im Vergleich mit 1.976 Manövern mit positiver Lücke lag die Kamera vorher 1.544-mal im Fahrzeug und der Aufbau in 1.400 Fällen vor der Wagenmitte. Danach beides 0.
- Die Flugbahn gibt den Schwenk vor. Erst danach hebt sich das Auge vor dem Dach. Wenn der Abstand für freie Sicht nicht reicht, wird der Hintermann im Hauptbild vorübergehend durchsichtig. Die Nahgrenze bleibt bei 0,5 m. Eine Variante mit beweglicher Nahgrenze schnitt das Fahrerhaus mitten durch. Andere Fahrzeuge mit demselben Material, Verhalten, Kollisionen und die gesonderten Kameras bleiben unberührt.
- Im gebauten Spiel in Chromium brauchten der Lkw und die Ladung des Schwertransports beim ersten Einscheren noch zwei neue Grafikprogramme. Jetzt entstehen beide beim Aufwärmen. Sechs Typen in der Sichtlinie geprüft (Lkw, Schwertransport, Wohnmobil, Kombi, Transporter, Polizei). In allen sechs Fällen 139 Programme vorher und nachher, Lack im Hauptbild ausgeblendet und danach wieder undurchsichtig. Der Prüfstand `shadermuster` baut jetzt auch die durchscheinende Kopie.
- Die Mitte allein reicht nicht. Bei 17,25 m Abstand, 15 Bildern/s und 16:9 schnitt die Nahfläche im 16. Bild noch in den Lkw. Beim Schwertransport in 32:9 lag die Deckkraft dabei noch bei 68 %. Die Drohne hält nun auch mit den Ecken der Nahfläche Abstand. Der Test schneidet beide Dreiecke gegen den Aufbau, solange er sichtbar ist.
- `node tools/verfolger-test.mjs` prüft 78 Fahrten mit 13.202 Bildern. Zusätzlich 480 Manöver bei fünf Bildformaten mit 17.040 Bildern auf den Schnitt geprüft und Einzelbilder der Originalmodelle auf einer Teststraße in Chromium angesehen. Vollständige Browser-, Safari-, Szenen- und Dauerfahrten im gemeinsamen Lauf.

## Bremsweg, Sprachstudio, Laden und Countdown · Lauf 71

[Auftrag](https://github.com/Origamihase/racer/issues/541#issuecomment-8257458869), [Ergänzung](https://github.com/Origamihase/racer/issues/541#issuecomment-8258431760), [Prüfstände](https://github.com/Origamihase/racer/issues/541#issuecomment-8259677881) und [Messungen und Gegenproben](https://github.com/Origamihase/racer/issues/541#issuecomment-8257741367). Stand nach #681, `c35fc2b3`.

- Die Streife nahm einem Sportwagen den Ausweg oder ließ ihm zu wenig Bremsweg. Die Lücke zählt jetzt auch bei gleichzeitiger Vollbremsung. Schert der Vordermann aus, erkennt der nächste Fahrer Mini Adam noch im Stand.
- Unachtsame lassen Platz für die Serienbremse. 27 m bei 200 hinter 120 km/h reichen selbst trocken auf der Ebene nicht. Die Bremstaste baut die Kraft über 0,42 s auf. Dazu kommen Gefälle, Kurven, Baustellen, Stau und aufziehender Regen. `bremsraum` ermittelt das Mindesttempo des Einscherenden und prüft, ob er es auf beiden Spuren halten kann. Bis zur seitlichen Freigabe zählt der Bremsweg des Lkw vor ihm. Nur für diese Entscheidung wird schon mit der stärkeren der aktuellen und der angekündigten Nässe gerechnet.
- `verkehr` fährt die knappen Wechsel mit gedrückter Bremstaste nach. Im Labor am Stauende bei 15, 30, 60 und 120 Hz, eben und 7 % bergab, 0 statt 83 Unfälle. In 13.824 weiteren Anläufen 2.596 Wechsel ohne Kontakt. Bei 9.216 gezielt knappen Lücken vor einem Schauer 4.108 statt 8.448 Wechsel und 0 statt 988 Unfälle. In den 20 Fahrten von `verkehrski` 111 starke und 7 Notbremsungen statt 117 und 12. Nur in „regen“ mit Keim 1 entfällt ein zu knapper Wechsel. Bei den übrigen Fahrern (`normal` und `eng`) 133 angesetzte Wechsel in 2.304 Anläufen hinter einem bremsenden Lkw, kein Kontakt mit Mini Adam.
- Beim Einreihen war noch Empfang, vor dem Gong nicht mehr. Studio, Jobliste und Radio prüfen den Empfang erneut. Die Liste setzt am richtigen Eintrag wieder an. `simzeilen` und `radio` vorher sechs und vier Fehler.
- Wartete die Ansage zu Bananensaft noch hinter der Jobliste, holte das Weiterschalten auf JAM FM die alte Schätzung für den bereits beendeten Satz zurück. Das Studio merkt sich die Zeiten für Satz und Radio getrennt. Bei Keim 4 bleiben nach dem Umschalten 0,35 statt 1,86 Sekunden Pause. Im Labor `radio` 248/248.
- `stream-leck` hielt die Zuweisung an `Studio.until` für ein eigenes Feld. Die Quelltextprüfung verfolgt jetzt den Aufruf des Setters. Die Gegenproben entfernen die Rücksetzung von `satzBis` und `radioBis` einzeln und prüfen eine Klasse, die das Feld nur im Setter schreibt. Keine zusätzliche Ausnahme.
- In der Touch-Probe brauchte ein Tipp im Abspann über 30 Sekunden. Nur für die beiden Messungen dort steht die Kamera still. Auch bei einer fehlgeschlagenen Messung wird das Bild wieder freigegeben. Chromium mit Softwaregrafik, 390 × 844 und 844 × 390, alle acht Tipps samt Escape und Fokus grün. Im Abspann 14,05 und 11,88 s. Der erste Tipp im Titel blieb unter Last mit 29,79 s knapp unter der Grenze.
- Beim Zurücksetzen in Hanau plante L einen Halt vor dem Wagen, den er erst beim nächsten Vorwärtsfahren ausführte. L und die Anzeige für E berücksichtigen die Fahrtrichtung. Beim Ausrollen mit leerem Akku zählt weiter die Ladezone. Ohne diese Unterscheidung endeten 18 von 36 Gegenproben vorzeitig. An der Zonengrenze wartet das Spiel auch das letzte Wegstück auf der Karte ab. Von 480 Versuchen bei 15 bis 120 Hz erreichten alle 392 möglichen Ladungen die Säule, 88 endeten außerhalb. Zuvor waren es 90 Ladungen. Leer und mit ganz leicht gedrückter Bremse beschleunigte der Wagen bergab. Mit leerem Akku bremst er jetzt vorwärts wie rückwärts mindestens so stark wie beim Ausrollen ohne Pedal.
- Bremse und Gas am Controller bei 15 bis 120 Hz, trocken und nass, eben und an 7 % Steigung oder Gefälle. In 6.048 Proben mit leerem Akku beschleunigt der Wagen kein einziges Mal mehr (zuvor 84-mal in D und 80-mal in R). Bei 97 % Ladung stimmen in allen 2.016 Gegenproben Weg, Geschwindigkeit, Gang und Akkustand mit `c35fc2b3` überein.
- Oben und auf dem Mittelbildschirm zählt bei Freigabe der linken Spur dieselbe Sekunde. Bei sechs Bildraten im Labor 0 statt 1.038 Abweichungen in 27.515 Vergleichen, weiter 5.364 Zeichnungen. In Chromium mit 1.366, 360 und 1.024 Pixeln Breite 0 statt 42 Abweichungen, unverändert je 105 Zeichnungen. Eine verdeckte Anzeige im Auto hält die obere Uhr nicht an.
- `shape` misst den ersten Abruf aller Verläufe bei mindestens 60 ms Prozess-CPU-Zeit noch zweimal in je einem frischen Prozess. Alle Zeiten werden ausgegeben, der Median muss unter 60 ms liegen. Sieben kontrollierte Zeitfolgen geprüft. Ein Median von 126,8 ms unter Last blieb rot, ohne die parallele Last 32,9 bis 39,3 ms in vier vollständigen Läufen.
- `npm test -- --betroffen origin/main` findet geänderte Prüfstände, direkte und indirekte Importe und Leser der geänderten Dateien. Leser starten zuerst. Bei Umbenennungen zählen auch Verweise auf den alten Namen. Der Ordnerdurchlauf in `abspannzahlen` liest auch neue Dateien in `src/game` über einen Pfad, der erst zur Laufzeit mit `../` beginnt. Diese Leser standen zuerst nur unter den Importen oder fehlten ganz. Ein ausdrücklich gesetzter Basisordner schränkt die Auswahl weiterhin ein. Geprüft mit Importkreis, zwei verketteten dynamischen Importen, Leser über Helfer, zusätzlicher unversionierter Datei und rotem Prüfstand. Auf `99842e12` für `main/kameras.js` und `game/game.js` zusammen starten von den fünf geforderten Fällen erst spielspass, blick, fernverkehr und fivejobs, danach testfahrt1112. In 15 Prüfständen alle 8.148 beobachteten Abhängigkeiten erfasst, davon alle 5.786 Zugriffe über `readFileSync` als Leser. Gezählt je Prüfstand, Datei und Zugriffsart.

Build, ESLint und alle elf von `--geaendert` ermittelten Prüfstände grün. Geprüft sind ausklang, betroffen, geaendert, laden2, ladevorlauf, radio, shape, simzeilen, stream-leck, verkehr und verkehrski. `shape` brauchte im Abschlusslauf 38,5 ms. Die zusätzlichen Quelltextleser haben den Fehler im Test für den Neustart aufgedeckt.

Beim breiteren lokalen Lauf erreichten die vier Teile von `citykit-orte` und `platzladen-orte` unter paralleler Last die Grenze von 900 Sekunden. `startorte` war nach der Wiederholung in 797 Sekunden grün. [Abgesprochen](https://github.com/Origamihase/racer/issues/541#issuecomment-8263288076) ist der vollständige Lauf im gemeinsamen PR. Vor dem Merge auch Browser, Safari, Szenen, Dauerfahrt und Rüttel-Probe abwarten. Die Verfolgerkamera beim Einscheren ist für Lauf 72 vorgesehen. Der noch offene Fall an der Einmündung nach der Ausfahrt ist in [#541](https://github.com/Origamihase/racer/issues/541#issuecomment-8257741367) beschrieben.

## Uelzen bei grober Uhr · #549

Bei strengem Schutz im Firefox kann die Uhr während des Straßenbaus denselben Wert zeigen. Dann begann im selben Bild der Brunnen. Jetzt meldet der Straßenbau, ob er ein Stück gebaut hat. Auch ein Brunnen belegt mit 0 ms seine Rate. Die gemessene Dauer bleibt für das Zeitbudget erhalten.

`raten-test` fährt die Strecke zweimal, auch mit unverändertem Zeitstempel. Beide Bilder sind für weitere Arbeiten in der Ferne gesperrt. Die Gegenproben umfassen die Nahgrenze, unbegrenzte Bauzeit, den Nachbarwechsel und den Neustart. [Auftrag für Lauf 79](https://github.com/Origamihase/racer/issues/541#issuecomment-8296539646). Die gemeinsame Prüfung vor dem Merge bleibt offen.

## Leitplanken und Auffahrt bei Erlensee · #549

[Messung](https://github.com/Origamihase/racer/issues/549#issuecomment-8294927947) und [Auftrag](https://github.com/Origamihase/racer/issues/541#issuecomment-8294635942).

- Auf der Fahrt nach Petersberg wird bei 2.500 m die Auffahrt bekannt. Das letzte Stück der Verbindungsfahrbahn braucht dafür ein neues Ende. Mit der Auffahrt kamen 496 Pfosten im selben Bild zusammen.
- `railStrip` versetzt eine gemeinsame Vorlage und sucht die Querschnitte der Reihe nach. Den Grenzpfosten stellt das nächste Stück. Der rechte am Übergang zur Autobahn bleibt bei der Auffahrt.
- `XxlWorld.sync` baut zuerst das neue Ende und im nächsten Bild den Anfang der Auffahrt, auch im Stand. Entscheidend ist, ob der Vorgänger im selben Bild entstanden ist. Damit klappt die Aufteilung auch bei grober Browseruhr. Das gilt nur in der Ferne. Nahbereich, bereits vorhandene Straße und sofortiger Aufbau bleiben lückenlos.
- `raten` prüft die beiden Schritte mit 330 und 164 Pfosten, die Übergänge und den fertigen Bau gegen den sofortigen. Bei 130 km/h müssen die freigegebenen Asphaltstücke in jedem Bild bis zum Ende des Nebels reichen, auch wenn ein Bild am Übergang eine halbe Sekunde braucht. Der Vergleich der Puffer über 30 Plankenabschnitte ergab dieselben Werte bis auf die doppelten Pfosten. Offen bleibt die Messung der ganzen Bilddauer auf dem Laptop.

## Kurze Hänger auf der Anfahrt · #549

[Auftrag](https://github.com/Origamihase/racer/issues/549#issuecomment-8265737160) und [Messung auf dem Laptop](https://github.com/Origamihase/racer/issues/680#issuecomment-8264887779). Zweig `codex/haenger-3` auf `c32f547c` für Lauf 76.

- Der Gehweg berechnet erst die straßenseitige, nach einer Pause die hausseitige Bahn. Die zweite braucht die Lage der ersten. In der unteren Navi-Zeile stand vor dem Lunabrunnen bei Platz für 15 px achtmal derselbe Text zur Messung an. Nun reicht die Messung der kleinsten Schrift. Schon gemessene Zielnamen verwenden diese Breite weiter.
- Der Blitzer nimmt das Foto weiterhin im Blitzbild auf. Erst im folgenden Bild übernimmt `toBlob` die Pixel, bevor ein neues Foto die gemeinsame Leinwand benutzen darf. In Chromium mit zwei aufeinanderfolgenden Blitzen bei 131 und 132 km/h waren die Aufrufe vorher in Bild 1 und 2, danach in 2 und 3 mit den richtigen Datenzeilen.
- Lüneburg, Mikrofonbrunnen, Prag, Romanshorn, Friedrichshafen und Berlin entstehen in Teilen. Drehung, Figur und Steinfarbe gelten je Schritt, auch wenn zwei Orte einander abwechseln. Die Winterfassung des Mikrofonbrunnens und die Beete des Gartens ließen sich erst nach der zusätzlichen Trennung in `kit.vorbauen` auf mehrere Bilder verteilen.
- `bildpausen` prüft die Gehwegspuren, sechs Textbreiten, verschachtelten Brunnenbau und Wintermodelle. Zusätzlich 24 Vergleiche mit der Vorbasis, je Brunnen mit und ohne Vorbau im Sommer und Winter. Die Zahlen in den Netzen und die Anzahl der Zufallswerte blieben gleich. Beim Vorbauen der 425 eigenen Ortsbrunnen kein Zugriff auf den Zufall der Fahrt.
- Zusammen mit der Verfolgerkamera `27ef0168` in Chromium geprüft. Die sechs Fahrzeugtypen benötigten keine zusätzlichen Shader, beide Blitzerfotos stimmten. Separat im Browser für alle 427 Orte und die Anzeige ohne Ziel je drei Entfernungen gezeichnet. Auf 652 px Breite lagen zwischen Ziel und Kilometern mindestens 13 px. Für Zeiten auf der Adreno fehlen noch die Wiederholungsfahrten des Laptops.
- Build, Lint, `raten`, `ortsraten`, alle drei Teile `gehende` und `bildpausen` grün. Die Rüttel-Probe für `bildpausen` lief mit 1, 2 und 3 und danach 863-mal weiter. Beim Wiederholen einzelner Abschnitte braucht der Test jeweils zwei neue Gehwege. Er prüft nun auch die gespiegelt gesetzte Sperre.

## Verkehr, Touch und Ansagen · Lauf 70

[Auftrag und Reihenfolge](https://github.com/Origamihase/racer/issues/541#issuecomment-8248929083), auf dem gemeinsamen Stand `cc28bf29` aus Lauf 69.

- Die bezahlte Streife konnte nach dem letzten Beitrag bei 130 km/h lautlos verschwinden. Nur im Einsatz passt sie ihr Wunschtempo an. In zwölf Fahrten mit 30 und 60 Hz je eine hörbare Runde und eine Ankündigung. Die gewöhnliche Streife fährt wie vorher. Der erste Schritt aus Lauf 71 (`d72dc13a`) ist in #681 enthalten.
- Beide Polizeirufe prüfen Anhalteweg und Anlauf vor und hinter dem Einsatzwagen. Keine Verhaftung nach der Vollbremsung in den drei bisherigen Fehlerfällen. Die bezahlte Runde bleibt hörbar. Zusätzlich 1.680 Vollbremsungen mit Kombi, jeweils ohne Ruf und mit jedem der beiden Rufe. Ohne Streife waren alle Fahrten frei von Sprüngen und Berührungen. Mit ihr verletzten vorher 935 der 3.360 Fahrten mindestens eine Grenze, danach keine. Geprüft bei 20, 30 und 60 Hz auf nasser und trockener Straße. Die Grenzen sind 5 cm Sprung, 9,5 m/s² Verzögerung mit 0,01 m/s² Toleranz und mindestens 50 cm Platz zu Mini Adam. Der kleinste gemessene Abstand lag danach bei 87,8 cm. Ein zweiter Fahrer berücksichtigt Mini Adam auch hinter einem ausweichenden Wagen. `verkehrski` und `dauerlauf` behalten nach der Bremskorrektur ihre Bremszahlen.
- Auf der Auffahrt lässt die kriechende Kolonne Platz für lange Lkw. Vor einer langen Schlange an der Schranke zahlt der Chat schon am Stauende. Der Warnblinker richtet sich nach dem Straßenabschnitt des Fahrzeugs. Beim Restaurant in Chicago zählt die hinterste Ecke eines schrägen Lkw. Am Terminal bleibt der Gegenverkehr bis in den Dunst des Spiegels erhalten.
- Auf Touch-Geräten im Querformat ab 540 px Breite bei 320 bis 430 px Höhe bleibt die Kamerataste auch mit Rekord, Tempomat und langem Guthaben frei. `sicht` prüft die Grenzen, `sicht-check.js` die Anzeige im Cockpit. Im kombinierten Spiel blieben bei 35 Formaten und drei Schriftvorgaben in Chromium alle Felder frei. Bei 480 × 320 und 539 × 320 ist eine eigene Aufteilung für Spurwahl, Rahmen und Untertitel offen.
- `stopp` prüft die acht Sekunden der Frage vor dem Rasthof, `ansagelage` den Betrag nach der Satzpause und `fernziel` den Zeitpunkt der sichtbaren Wendewarnung. `bezahlt` prüft „Hey OMI“ beim Ladebeginn, Megafon bei voller Sprachschlange und Käufe im Funkloch. `ereignis` sperrt die Ankündigung der Polizei nach dem Überholen.
- [Ausfahrt bei Vollgas](https://github.com/Origamihase/racer/issues/541#issuecomment-8250911454). Bei 507 m vor der Gabelung und Vollgas blieb die alte Richtung stehen. OMI prüft beim Einordnen, wie viel Zeit bis zum Verzögerungsstreifen bleibt. Die Verfallsfrist bleibt gleich. Bei konstanten 144 km/h und bei 800 m mit Vollgas kommt weiter zuerst die Antwort auf die Bitte um Sitzheizung.
- [Göltzschtalbrücke](https://github.com/Origamihase/racer/issues/541#issuecomment-8249532108) in Netzschkau. Drei Ziegeltöne vom Foto in ORTE.md, die Form blieb gleich. `platzbruecken` misst einen Pfeiler je Reihe in beiden Modellstufen.
- [Dauertest der Nacht](https://github.com/Origamihase/racer/issues/540#issuecomment-8252129164). Wenn ein Spieler das Zeitlimit erreicht, kann GitHub für alle zusammen `cancelled` melden. Jetzt öffnet oder ergänzt die Aktion auch dann das Issue. Die Zeitgrenze je Job beträgt 150 Minuten bei gleicher Spielzeit. `ci` prüft die acht Fälle in der echten Shell mit einem lokalen Ersatz für `gh`.

## Freie Tasten während der Fahrt · Lauf 69

- [Kleine Touch-Geräte](https://github.com/Origamihase/racer/issues/541#issuecomment-8241605632) im Querformat. Wenn Uhr, Rekord, Tempomat und Guthaben umbrechen, verdeckte das Info-Feld Tasten. Das passierte auch noch bei 1.024 × 320. Zwischen 320 und 359 px Höhe rücken die Zeilen ab 540 px Breite zusammen. Tempo und Rekord bleiben während der Fahrt sichtbar. Bis 567 px nutzen OMI und der Hinweis zum Rahmen die Breite zwischen den Tasten besser aus.
- `sicht-test` prüft den höchsten Umbruch bis über den Wechsel der Tastenhöhe bei 666 px hinaus. `sicht-check.js` misst im Cockpit mit 88.888 Zuschauern, 1.265 km, Rekord 909 km, Tempomat 215 und 208.871,29 € auch außerhalb einer Folge. Die Zahlen gelten nur für diese Messung.

## Platzmachen, Warnung und Abschied · Lauf 69

- [Spurwechsel](https://github.com/Origamihase/racer/issues/541#issuecomment-8239783140) und [Wiedereinscheren](https://github.com/Origamihase/racer/issues/541#issuecomment-8242217145) unterscheiden. Erst wenn der Sportwagen dicht hinter Mini Adam war und auf derselben Spur freie Fahrt bekommt, zählt der Job. Ein erzwungener Wechsel des Dränglers gibt keinen Punkt. Wer schon früh ausweicht und wieder vor ihm einschert, bekommt weder Lob noch Alarm.
- [R83-A62](https://github.com/Origamihase/racer/issues/541#issuecomment-8242463686) aus Audit 11 nachgemessen. Der Sportwagen war 3,60 bis 8,40 Sekunden nach dem Spurwechsel ganz vorbei. Bei frühem Ausweichen bleibt das Lob sofort. Bei spätem Ausweichen wartet der Abschied, bis das Heck am Tesla vorbei ist, auch über das Ende der Rolle hinaus. Fährt der Tesla allein ab, entfällt der Abschied.
- `spielspass` fährt mit der echten Lenkung und prüft auf beiden Seiten der Überholgrenze. `veraltet` hält OMI in der Warteschlange auf, bis der Drängler 65 m zurückliegt. In [192 Vergleichsfahrten](https://github.com/Origamihase/racer/issues/541#issuecomment-8242641525) gab es mit der Korrektur keinen verfrühten Abschied.

## Einsetzen der Verkehrsmuster · Lauf 69

- [Drängler](https://github.com/Origamihase/racer/issues/541) brauchen auf ihrer Spur den Anlauf bis zum Spieler. Ist er belegt oder blinkt jemand hinein, versucht es das Muster 300 m später erneut.
- [Polizeiruf](https://github.com/Origamihase/racer/issues/541#issuecomment-8241315792) mit dem Kombi 49 m vor dem Streifenwagen. Er behält Startpunkt und Zieltempo, kann aber das Mehrtempo bis zum Kombi abbauen. Die bezahlte Ehrenrunde behält ihre eigene Platzsuche.
- [Wohnmobile](https://github.com/Origamihase/racer/issues/541#issuecomment-8242009512) lassen einen Lkw mit sichtbarem Heck bis 430 m stehen. Sie starten dann 30 m weiter voraus, wenn der zweite Platz frei ist. Ist er belegt, wird kein Fahrzeug entfernt.
- In `verkehr` schlugen vorher 19 der 51 neuen Prüfungen an. Jetzt bestehen alle. Die Gegenproben umfassen das Anblinken, die freie Nachbarspur, trocken und nass bei 20 und 60 Hz und einen Tieflader am Ausweichplatz.

## Innenseite der Bastion und Vorhalle der Stiftskirche · Lauf 69

[Messungen in Bielefeld und St. Goar](https://github.com/Origamihase/racer/issues/672#issuecomment-8241557755) · [Bildpaare](https://github.com/Origamihase/racer/tree/4ee158e0b50a748f3b712f1b8ff879d0f845eed5/platzbruecken)

- Auf der Sparrenburg reichte die Innenseite der Mauer nur bis 10,6 m hinunter. Dort, wo der Hang tiefer liegt, konnte man von schräg oben durch die Mauer sehen. Sie reicht nun innen wie außen bis in den Hang. In St. Goar stehen die roten Pfeiler der Vorhalle seitlich 2 cm vor dem Putz. Damit flimmern die Seitenflächen beim Vorbeifahren nicht mehr.
- In der Vorhalle folgten die Seitenwände einer flacheren Schräge als das Dach. Die Wände reichen jetzt bis zur Unterseite des Dachs. Die Deckung hat eine eigene Oberseite, damit sich die helle Wand von oben nicht als Punktlinie auf dem Schiefer abzeichnet.
- Die 24 ergänzten Prüfungen in `platzbruecken` schlugen vor der Korrektur an. Am Ausgangsstand `42521f89` meldete die gesamte Probe 200 Fehler. Mit den Brücken und den beiden Korrekturen sind alle 300 Prüfungen grün, auch mit den drei verschobenen Zufallsfolgen.

## Brücken und Bögen am Brunnenplatz · Lauf 69

[Auftrag und Fotobelege](https://github.com/Origamihase/racer/issues/672) · [Gegenprobe Regensburg](https://github.com/Origamihase/racer/issues/672#issuecomment-8240297874) · [Bildpaare](https://github.com/Origamihase/racer/tree/4ee158e0b50a748f3b712f1b8ff879d0f845eed5/platzbruecken)

- Acht Fahrbahnen endeten frei in der Luft. Der neue Baustein `ortsbild-bruecken.js` enthält die Auflager, Ufer, Durchfahrten und Zugmodelle. Bei der Müngstener Brücke tragen die äußeren Füße des Stahlfachwerks eigene Fundamente. Die Fichten stehen am Fuß und auf Absätzen der Böschung.
- Céret bekommt den hohen Bogen mit den fünf kleineren Öffnungen, Bamberg Wasser unter beiden Teilen der Regnitzbrücke und Netzschkau ein Tal mit Wasserlauf. In Regensburg teilen sich Brüstungen und Mauerwerk die Oberkante. Die um 5 cm überlappenden Stirnseiten flimmerten zuvor in drei Straßenansichten.
- An der Sparrenburg in Bielefeld und der Stiftskirche in St. Goar stehen seit Lauf 67 die neuen Modelle. Die Prüfungen erfassen auch ihre Maueranschlüsse. Göteborg und die Arkaden anderer Plätze bleiben unverändert.
- `platzbruecken` misst beide Modellstufen an allen 14 Orten. Die zusätzliche Gegenprobe mit versetztem Wasser in Regensburg fällt an allen zwölf Messpunkten durch.

## Startort auf Adreno · Messzweig zu #549

[Messung am Laptop](https://github.com/Origamihase/racer/issues/549#issuecomment-8246538254) und [Zählung der Übertragungen](https://github.com/Origamihase/racer/issues/549#issuecomment-8244661527)

- Ab `deacf755` zuerst nur die Pflanzen prüfen (`b83d133f`), dann den Kopf von `codex/pruefung-startort-549` mit der verteilten Freigabe. Der Zweig ist unabhängig von Lauf 69.
- Für den Vergleich des Bewuchses zählen nur Straßenstücke mit Pflanzen. Der Austausch ganzer Rahmen berücksichtigt weiter alle Stücke. Die letzte Grasreihe wechselt im selben Takt wie die erste.
- Fertige Orte verschwinden sofort. Nur ihre eigens verschmolzenen Geometrien gehen in `Fernnetze`, zwei pro gezeichnetem Bild, unabhängig von Rechenschritten, Spiegeln und Schatten. Das ist keine feste Zahl an WebGL-Befehlen. Schilder, Verweise, Instanzen und abgebrochene Bauten gehen sofort. Ein Sprung über 25 m zwischen Bildern, fester Takt oder Neustart räumt den Rest ab.
- `fernwechsel` prüft die Pflanzen in Celle, Hanau und Hamburg sowie zwei Abgänge vor dem nächsten Bild, Rückkehr und Neustart. `ortsraten` prüft den Abbruch mit aktiver Freigabe in Raten.
- Im Browser mit Keim 17 ab `8d7a1e5d` zum Vergleich nur die Freigabe umgeschaltet. Bei der Zählung ohne Zeichnen der Dreiecke sank die Zahl der `deleteBuffer` im kritischen Bild in Celle und Hanau von 379 auf 50, in Hamburg von 470 auf 50. Nach 39, 39 und 55 Bildern war die Schlange leer. In der einzelnen Hanau-Fahrt schwankten Übertragungen für Fahrzeuge. Die übrigen Übertragungen stimmten dort in allen 62 Bildern überein.
- Mit gezeichneter Hauptkamera in Celle bei 803,23 m vor und nach der Freigabe der restlichen 76 Geometrien alle 921.600 Pixel identisch. Build, ESLint, 17 Prüfstände und beide geänderten Prüfstände mit K = 1, 2 und 3 grün.
- [Nachmessung von Claude auf der Adreno](https://github.com/Origamihase/racer/issues/549#issuecomment-8250040561) mit Keim 17 und 130 km/h. Im schnellsten der jeweils drei Versuche dauerte das kritische Bild bei 803,4 m in Celle 21,3 statt 38,6 ms und in Hanau 18,0 statt 32,8 ms. Der Median der folgenden 60 Bilder blieb bei beiden Orten fast gleich. In Hamburg bei 1.200,9 m gab es mit der Änderung nur eine gültige Fahrt (19,2 ms).
- In der [Nachmessung am eingebauten Bildschirm](https://github.com/Origamihase/racer/issues/549#issuecomment-8252685333) mit 54 Fahrten lag das kritische Bild an den Ortsausgängen von Celle, Hanau und Hamburg in jedem der drei Durchgänge zwischen 14,1 und 20,5 ms. Vorher dauerte es 30,8 bis 43,9 ms. Vier der sechs Strecken haben andernorts noch Spitzen über 25 ms, selbst beim jeweils besten Wert je Position. Auffällig sind Celle bei 1.932 m und Hanau bei 228 m.
- Für die Zählung mit einem Bild schon alle 42 Schritte ab dem Start stimmten die Summen mit dem Laptop überein. In Celle und Hanau sanken die Aufrufe von `deleteBuffer` im kritischen Bild von 456 auf 50, in Hamburg von 646 auf 50. Über jeweils 61 Bilder blieb ihre Summe gleich. In der ersten Zählung oben hatten erst kurz vor dem Ortsausgang vier Bilder die sichtbaren Puffer geladen.

## Hintermann beim Bremsen · Lauf 68

[Vergleich mit zwanzig Fahrten und Gegenproben](https://github.com/Origamihase/racer/issues/541#issuecomment-8237398118)

- Beim Ausscheren bremst ein Fahrer in seinem Wunschabstand mit Adam auf der alten Spur, bis er seitlich vorbei ist. Die zweite Grenze in `vorbei` sichert den Weg zum Abbau des Geschwindigkeitsunterschieds. Ohne sie blieb der Lkw beim Anfahren schräg stehen.
- Der Drängler berücksichtigt beim Einsetzen und Heranfahren die Differenz der Bremswege. Nur der drängelnde Sportwagen unmittelbar hinter Adam darf im Notfall mit 12,5 m/s² bremsen. Kurz vor dem Rollenende lässt er wieder mehr Platz. Der Vorlauf entspricht der Differenz der Anhaltezeiten bei 9,5 und 12,5 m/s². Der Auffahrschutz bleibt bestehen.
- Bei kräftiger Bremsung von Adam und knappem Anhalteweg sichert auch ein gewöhnlicher Hintermann seinen Bremsweg. Er bleibt bei höchstens 9,5 m/s². Der Puffer von einer Sechstelsekunde entspricht der Glättung in `spieler`.
- `verkehrski` prüft alle drei Fälle mit echten Bremsen. Im Vergleichslauf blieb der normale Verkehr in allen 20 Fahrten bei denselben Fahrzeugkilometern, Fahrzeiten und Bremszahlen. Im `dauerlauf` mit Platzhaltern im Verkehr blieben Tempo und Bremszahlen ebenfalls gleich.
- Für den Zusatzvergleich bremst Adam aus 120, 167, 200, 215 oder 240 km/h voll, in zwei Dritteln der Fälle mit einer Pause von 0,45 oder 1,35 s. Bei 20 und 60 Bildern pro Sekunde, trocken und nass, in der Ebene und an vier Prozent Steigung oder Gefälle blieben alle 1.920 Fahrten ohne Eingriff des Auffahrschutzes. Vorher kam es in 236 Fahrten zum Zusammenstoß.

## Studio, BrunnenTV und Ausfahrten im kleinen Querformat · Lauf 68

[Bildpaare zum Nachsehen](https://github.com/Origamihase/racer/tree/8894318510117c35a501b64687e046e3009fd26e/einblendungen) · [#541](https://github.com/Origamihase/racer/issues/541#issuecomment-8238117312)

- Bei 568 × 320 erreichte der längste Studiosatz die Fahrtasten. Die engere Stufe nutzt den Platz zwischen den Tasten und lässt die Kopfhörer stehen. In der Folge bleibt die Wertung an ihrem Platz. Hinweis, Bauchbinde und OMI teilen sich die Fläche links davon.
- Bei Rüdersdorf und am Autobahnende wuchs die Ansage in WebKit mit dem Balken der linken Spur über den Bildschirmrand hinaus. Mit einer festen Breite der zweiten Reihe von 100 Prozent kennt WebKit die verfügbare Breite schon vor dem Umbruch.
- Browser- und Safari-Probe prüfen im Cockpit bei 568 × 320 mit Touch die Einblendungen und die beiden Navi-Ansagen samt Spur-Balken. Die Änderung gilt bei 540 bis 632 Pixeln Breite und 320 bis 359 Pixeln Höhe. Bei 633 Pixeln wechselt die Anordnung der Felder.
- Die drei Bildpaare zeigen die neuen Regeln bei unverändertem Spielstand. In 667 × 375, 712 × 325, 360 × 740 und 1280 × 720 blieb jedes der drei Bilder pixelgleich.
- Offen bleiben schon vorher messbare Konflikte an den Rändern des Bereichs, etwa mit Glücksrad und breiter Schrift bei 540 × 320 sowie im nächstgrößeren Layout ab 633 × 320.

## Abweichende Brunnenmaße · Lauf 68

- Bei geänderten Brunnenmaßen zeigte `brunnen-messen.mjs --pruefen` bisher nur den Hinweis zum Neumessen. In `wertung-test` verdeckte ein leerer Ausgabepuffer sogar diesen Hinweis. Jetzt nennen beide die erste abweichende Zeile mit gespeichertem und gemessenem Inhalt.
- Die Gegenprobe ersetzt beim Lesen der Tabelle nur den Drehanteil in Bacharach durch 0,15. Beide Aufrufe melden Zeile 25 und den gemessenen Wert 0,14. Die Datei bleibt dabei unverändert.

## Durchsagen auf kleinen Handys und Fensterbänder · Lauf 67

[Vorher und nachher mit allen Durchsagen](https://github.com/Origamihase/racer/tree/f918de3cb80ca400dd2c3b4bd05f8130386e9f63/durchsagen) · [#541](https://github.com/Origamihase/racer/issues/541) · [#675](https://github.com/Origamihase/racer/issues/675)

- Bei 568 × 320 verdeckten Pause, Megafon und Wischer das Navi. Auf kleinen Handys quer steht es zwischen den Feldern. `UI.layout` misst den Platz für Ziel und Gebot am sichtbaren Streifen. Wenn eine lange Durchsage mehr Platz braucht, weichen zuerst Mikrofon und Überschrift. Die Pfeile und Pedale bleiben erreichbar.
- Die Browser-Probe misst in der Touch-Fahrt bei 568 × 320 und 562 × 561 alle Durchsagen. Bei der zusätzlichen Messung in Chromium und WebKit passten jeweils 1.479 Texte in zwei Schriften und 18 Formaten. Die getrennten Befunde zu Sprachstudio und BrunnenTV [stehen bei #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8232871877).
- `fassaden` verfolgt beim Bauen, ob eine Scheibe zu `glasband` gehört. Bei einem Band müssen mindestens 21 von 61 Sichtstrahlen das Glas erreichen. Ein schmaler Spalt genau in der Mitte konnte bisher eine sonst verdeckte Front bestehen lassen. Einzelfenster behalten die Probe in der Mitte. An einer sechs Meter breiten Scheibe scheitern ein zwei Zentimeter breiter Spalt und 20 freie Punkte. 21 freie Punkte reichen.

## Schräge Fahrzeuge im Stau und Anfahrt der Polizei · Lauf 66

[Staufahrten und Vergleich der Karosserien](https://github.com/Origamihase/racer/issues/541#issuecomment-8229511124)

- An einem schräg stehenden Fahrzeug ragte das Heck oder die Nase noch in die Nachbarspur. `voraus` berücksichtigt im Stand beide Enden, beim Anfahren das ausschwenkende Heck. Auch ein unachtsamer Hintermann erkennt den Bug, wenn der schon im Weg ist. Die 25 cm Seitenabstand zählen nur einmal.
- Kriechende Lkw rechnen beim Ausscheren mit dem Bremsweg des schnelleren Hintermanns. Ist er beim Abbruch des Wechsels schon neben dem Heck, begrenzt der freie Platz den Lenkeinschlag. Der Kombi berührte den Lkw in einer der Lagen erst nach 4,1 Sekunden. Die Probe dauert jetzt acht Sekunden. Die Limousine neben dem Heck steht in der Probe einmal links und einmal rechts.
- Der Beobachter prüft die vier Achsen der gedrehten Fahrzeuge, auch im Gegenverkehr. Die Toleranzen und die eigene Prüfung auf Rampen bleiben erhalten. `verkehrski` prüft das schräge Heck und die freie Fahrt am geraden Lkw, beide Fälle am Transporter bei 42 % des Spurwechsels und die Kolonne auf Spur 3 bei Keim 4.
- In den 48 Fahrten zu fünf Minuten gab es 16.050 Spurwechsel ohne Überdeckung und ohne Versetzen. Der längste Stillstand lag bei 122 statt 196 Sekunden. In 80 weiteren Staus auf nasser und trockener Straße und 36 Fahrten mit 4, 25 und 50 km/h blieben auch die gedrehten Umrisse ohne Überschneidung. In der festgefahrenen Kette fuhr der Hintermann nach 13,7 Sekunden vorbei.
- Durchfluss in denselben 48 Staus (Keime 1–12, Spur 1, 2, 2½ und 3, Spieler steht, trocken, linke Spur zu, Schwierigkeit 0,65, 30 Hz). Pro Wagen zählt das erste Vorbeifahren auf Höhe des Spielers. Auf `14ab328a` waren es 7.443 Vorbeifahrten, jetzt 7.496 (+0,71 %). Mit allen Änderungen außer dem längeren Blick in `nebenan` waren es 7.502. Bei 12 von 1.360 Lkw-Manövern wartete der Lkw mindestens ein Bild allein wegen des längeren Blicks. In diesen Bildern hätte der alte Blick freie Fahrt gemeldet. Zusammen waren es 159 Bilder (5,3 s).
- `testfahrt1112` ruft auf freier Autobahn die Polizei bei 100 und 215 km/h, jeweils im gewöhnlichen Einsatz und zur Ehrenrunde, bei gesperrter und bei offener linker Spur. Die vier schnellen Fahrten schlagen an, wenn beim Anruf die Geschwindigkeit fehlt. Die vier langsamen erkennen, wenn das Mindesttempo von 185 km/h wegfällt.

## Bäume auf den Plätzen und Rasen am Hang · Lauf 66

[Sommer und Winter in Oslo und New York](https://github.com/Origamihase/racer/tree/codex/bilder/terrassen) · [#644](https://github.com/Origamihase/racer/issues/644)

- 19 Laubbäume folgen in Oslo dem Rand des Hügels. In New York stehen zwölf Platanen hinter der Bogenhalle und den Treppen. Die Bäume gehören zum Ortsplan und verwenden die vorhandenen Nah- und Fernformen. Ihre Größe zählt bei der Belegung des Platzes und beim Zeichnen.
- Die Rasenhänge an Schloss Sanssouci und am Palais Longchamp trugen die Kennung von Dächern. Mit der Kennung der Wiesen bekommen sie Halme und die örtliche Winterfarbe. Die Geometrie aller 46.342 Dreiecke beider Bauwerke blieb gleich.
- `terrassen` prüft Platz, Sicht und Jahreszeit. `rasen` misst 87,59 m² in Potsdam und 121,52 m² in Marseille in der Draufsicht, jeweils nah und fern. Alle vier Fälle fielen vorher durch.

## Verkehrsmuster bei einem Spurwechsel · Lauf 65

[Nachstellung und 48 Vergleichsfahrten](https://github.com/Origamihase/racer/issues/541#issuecomment-8224588427)

- Beim Spurwechsel wechselt die Spurnummer schon auf halbem Weg. Ragte das Heck des Nachbarn noch in die Spur, sprang ein Lkw im ersten Bild 9,33 m zurück. Vor dem ersten Entfernen prüfen Kolonne und Schwertransport jetzt alle belegten Spuren und Wechselziele. Ist die Stelle gesperrt, warten sie wie bisher auf den nächsten Versuch.
- Das Elefantenrennen entfernte auch gewöhnliche Wagen mitten im Bild. Jetzt sucht es von 450 bis 650 m voraus eine freie Lücke, mit mindestens 60 m von Mitte zu Mitte zu beiden Lkw. Beide erscheinen gemeinsam, der Überholer beginnt 3 m hinter dem anderen. Die Dauer von 26 s und die Erkennung zwischen 25 und 320 m bleiben gleich.
- `verkehr` prüft Blinkende, beide Richtungen des Wechsels, einen unbeteiligten Nachbarn und den nächsten Versuch. Es prüft auch den gemeinsamen Beginn, den Überholer und die Lücken. Auf `1daae16b` scheiterten 54 der 204 Prüfungen.
- [48 Vergleichsfahrten](https://github.com/Origamihase/racer/issues/541#issuecomment-8225974940) zu je 15 Minuten mit 90, 130 und 160 km/h, trocken und nass, linke Spur offen und gesperrt, je vier Keime. 92 statt 98 Rennen, unverändert 96 Kolonnen und 50 Schwertransporte. Kein Wagen für das Rennen entfernt. Bei freier Ansagefrist 88 statt 86 Paare in Reichweite, einschließlich der von selbst entstandenen.

## Platz für die Polizei · Lauf 65

[Nachstellung und Messung](https://github.com/Origamihase/racer/issues/541#issuecomment-8224588427)

- Bei 4.800 möglichen Einsätzen auf `e2210afb` wäre die Polizei 54-mal im anderen Wagen gelandet. `police` prüft auch belegte Wechselziele. Ist die Spur 170 m hinter Mini Adam besetzt, sucht sie bis 60 m Anlauf die erste Lücke mit vollem Abstand. Anfang, Baustelle und der Anlauf zur erzwungenen Ausfahrt begrenzen die Suche.
- In der Gegenprobe blieben 4.183 Startpunkte gleich, 544-mal gab es eine Ausweichstelle und 73-mal keinen Platz. Keine Überschneidungen mehr. Ein Raster von zehn Metern übersprang 20 passende Lücken. `verkehr` prüft deshalb auch die schmale Lücke zwischen zwei Wagen bei −160 und −70 m. In `bezahlt` kommt die Ehrenrunde nach 90 Sekunden voller Spur genau einmal.
- [Getrennter Befund](https://github.com/Origamihase/racer/issues/541#issuecomment-8224628483) · Hinter einem langsamen Vordermann kann ein bereits eingesetzter Streifenwagen außer Hörweite zurückfallen. Nur für die bezahlte Runde sucht die Polizei einen Platz vor solchen Wagen oder wartet. `finishSammel` reicht die Kennung über `callPolice` durch. In 192 gestellten Lagen war sie 120-mal zu hören, danach 192-mal. `bezahlt` prüft Keim 1 mit 130 km/h und einem Kompaktwagen 125 m dahinter mit 70 km/h, dazu den gewöhnlichen Ruf, der an seinem Platz bleibt.

## Fenster am Ende der Häuserzeile · Lauf 65

[Auftrag und Zeichenaufrufe in Köln](https://github.com/Origamihase/racer/issues/532#issuecomment-8224548327)

- Am Ortsausgang waren die letzten Hausseiten aus der Vorstadt in beiden Spiegeln und in der Rückfahrkamera kahl. `planOrt` verwendet an der offenen Seite jeder Reihe die vorhandene Fensterform. Der Platz, die Gassen und die Sichtlücken haben bis dahin ihre Fenster schon bekommen.
- `haeuser` prüft die Scheiben und die Lichtwahl in beiden Detailstufen. In Mannheim fielen zuvor bei Start und Ankunft alle vier Wände durch. In der Gegenprobe an 148 Ortsplänen änderten sich 277 Stirnwände. Lage, Drehung und Maße der 158.327 aufgestellten Teile blieben gleich.
- Im gebauten Spiel, Grafik Hoch, 640 × 360, blieben die Zeichenaufrufe in allen zwölf Messbildern gleich. In Köln im Rückwärtsgang mittags 360 / 361 / 360, nachts 361 / 362 / 361. Die 744 zusätzlichen Dreiecke am Modell werden je nach Blick bis zu dreimal gezeichnet. Beide Vorwärtsbilder waren pixelgleich.

## Startbedingungen im Verkehrslabor · Lauf 64

[Nachweis und Vergleichsfahrt #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8221895968)

- Die ersten Fahrer im Labor hielten beim Einsetzen immer Trockenabstand und bekamen die Schwierigkeitsstufe 0. Bei Keim 17 und vollem Regen startete der fünfte Wagen mit 96,04 statt 91,63 km/h. Im Spiel übernimmt der Autobahnwechsel schon alle drei Werte.
- `lauf` setzt vor dem ersten `populate` neben der Nässe den Regenfaktor und die gewählte Schwierigkeit. Für Vergleiche mit dem älteren Verkehr ohne `fahrer.js` bleibt der Import optional. Am Spiel und an den Grenzwerten ändert sich nichts.
- Vor der Korrektur waren vier der sechs neuen Prüfungen rot. Nach der Korrektur stimmen 900 Starts mit einer Vergleichsklasse überein, die die Werte unmittelbar beim Aufruf setzt. Geprüft mit den Keimen 1 bis 100, drei Regenstärken und drei Einstellungen der Schwierigkeit.
- Beim [Vergleich mit der alten KI](https://github.com/Origamihase/racer/issues/541#issuecomment-8222219370) fehlte außerdem das Signal für den Warnblinker. Der Beobachter zählt dann keine Spielerwarnung. Für `traffic.js` aus `7e46c0f2` liefert `verkehr-mess` wieder alle zwölf Lagen. Mit der aktuellen KI blieb das JSON bei zwei Keimen und sechs Sekunden je Lage bytegleich. Die drei zusätzlichen Prüfungen unterscheiden ein fehlendes Signal, Warnblinker und Richtungsblinker.
- Auf [kurzen Autobahnen im Labor](https://github.com/Origamihase/racer/issues/541#issuecomment-8222713231) kam das erste `tr.end` zu spät. Bei Keim 1 und einer Ausfahrt nach 500 m standen Fahrzeuge bis Meter 833, obwohl die Straße bei 540 m endet. Wie im Spiel setzt der erste Abschnitt sein Ende nun vor `populate`. Vier Prüfungen waren vorher rot. Nach der Korrektur stimmten beide Fahrtrichtungen bei 210 Starts mit der Reihenfolge aus dem Spiel überein. Das Spiel blieb unverändert.

## Dortmund am Bläserbrunnen · Lauf 64

[Auftrag #535](https://github.com/Origamihase/racer/issues/535) · [Spielbilder und Fotos](https://github.com/Origamihase/racer/tree/7b83fb4f63cc5e797e1066e4c469286b191ac2d7/dortmund)

- St. Reinoldi mit den beiden grünen Hauben und der Uhr steht hinter den Giebeln am Alten Markt. Die Frontkamera verdeckt bei der Anfahrt aus 120 m einen Teil des Turms. Bei 70 m sieht man die obere Haube über der Apotheke.
- Der erste Test erkannte die Zierleiste auch bei fehlendem Dach als Giebelspitze. Ein weiterer Messpunkt innerhalb der Giebelfläche deckt den Fehler ab. Sechs Gegenproben schlugen an. Keine überlappenden Flächen in `buendig`.

## Erfurt am Minervabrunnen · Lauf 64

[Auftrag #535](https://github.com/Origamihase/racer/issues/535) · [Spielbilder und Fotos](https://github.com/Origamihase/racer/tree/7b83fb4f63cc5e797e1066e4c469286b191ac2d7/erfurt)

- Am Brunnen steht nun der rechte Teil des Dombergs mit der Severikirche, der Treppe und dem Haus mit den drei Gauben. Den Chor des Doms sieht man bei der Anfahrt bereits links in der Ferne. Die erste Fassung zeigte ihn doppelt.
- In beiden Detailstufen zusätzlich die Tiefe der Treppe unten, in der Mitte und oben gemessen, da die Mauer dahinter fast dieselbe Farbe hat. Alle sechs Gegenproben schlugen an. Keine überlappenden Flächen in `buendig`.

## Barcelona an der Font Màgica · Lauf 64

[Auftrag #535](https://github.com/Origamihase/racer/issues/535) · [Spielbilder und Fotos](https://github.com/Origamihase/racer/tree/7b83fb4f63cc5e797e1066e4c469286b191ac2d7/barcelona)

- Hinter dem Brunnen standen gewöhnliche Häuser. Jetzt führen vier Säulen, Kaskaden und Treppen zum Palau Nacional. Der Palast hat drei Kuppeln und zwei Türme. Die Treppen sind verkürzt.
- Bei der Anfahrt verdeckt der Rückspiegel zeitweise Teile der Fassade. Beide Detailstufen bei Tag und Nacht angesehen. Sechs Gegenproben ohne Bauteil schlugen an, darunter die entfernten Kaskaden. Keine überlappenden Flächen in `buendig`.
- Die Gesamtzahl der Bauwerke in INSIDER und die Chattexte ergänzt Claude beim Zusammenführen.

## Schulterblick im Regen · Lauf 64

[Freigabe und offene Einzelfälle #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8221062563) · [Vergleich der Regenfahrten](https://github.com/Origamihase/racer/issues/541#issuecomment-8220755766)

- Die drei Prognosen in `passt` rechneten bei Nässe mit dem Abstand für trockene Fahrbahn. Mit dem Regenfaktor aus der Längsregelung lehnt der Fahrer den Spurwechsel auch dann ab, wenn der neue Hintermann sonst zu stark bremsen müsste.
- Drei neue Gegenproben waren vor der Änderung rot. Build, Lint, fünf Prüfstände und `verkehrski` mit allen drei Verschiebungen grün. In je 320 Spielminuten sank die Zahl der Spurwechsel pro 100 Auto-km von 83,25 auf 82,48. Die Zahl der verschiedenen Fahrzeuge mit Notbremsung blieb bei 16.
- Versatz des Lkw nach Spielerkontakt bei Keim 3 und starkes Bremsen des Transporters bei Keim 10 bleiben laut Absprache offen.

## Anfangstempo im Regen · Lauf 64

[Freigabe #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8220045873)

- Bei 45 m Lücke und 25 m/s braucht der Fahrer trocken 42 m und bei vollem Regen 52 m. Bisher holte der neu eingesetzte Wagen in beiden Fällen auf. `einsetzTempo` berücksichtigt jetzt den Regenfaktor `Tn` genau wie der Fahrer im nächsten Bild.
- `verkehrski`, Teil 4, prüft dieselbe Lücke in beiden Richtungen bei trockenem Wetter, leichtem und vollem Regen. Vor der Korrektur scheiterten genau die beiden neuen Prüfungen.
- Build, Lint, fünf Prüfstände und `verkehrski` mit allen drei Verschiebungen grün. Den Schulterblick beim Spurwechsel deckt der nächste Commit ab.

## Bäume am Brunnenplatz und an Wahrzeichen · Lauf 63

[Auftrag und Durchsicht #644](https://github.com/Origamihase/racer/issues/644) · [Vier Jahreszeiten](https://github.com/Origamihase/racer/tree/92c6f5353c44ee1e06207d6fdbef2c3016c84134/bauwerklaub) · [Blätter und Blüten nach der Durchsicht](https://github.com/Origamihase/racer/tree/b8de388ad0042f119c4ab54d61c32f0f66b29ae3/bauwerklaub-2)

- Die fest eingebauten Bäume behielten ihre Sommerkrone. Jetzt bestimmen Ort und Kalender den Austrieb, die Blüte, das Herbstlaub und die kahlen Äste. Beim erneuten Besuch wird der richtige Zustand gewählt. Die Laubkennung bleibt auch bei Rosa, Kupfer und Weiß erhalten.
- `bauwerklaub-test` erfasst 64 Orte mit 118 Modellpaaren. Nach der Durchsicht durch Claude fünf Gegenproben zu den Farben, zur Laubstruktur und zu den beiden Detailstufen. Die Obstblüte in Warder ist heller.

## Brunnenplätze in Würzburg und Heidelberg · Lauf 63

[Auftrag #535](https://github.com/Origamihase/racer/issues/535) · [Würzburg](https://github.com/Origamihase/racer/tree/861dcffdd26224f863426ee16c9f34130fc25d26/wuerzburg) · [Heidelberg am Herkulesbrunnen](https://github.com/Origamihase/racer/tree/b3d28e8568146440ca7ed5851f89567c9aed5482/heidelberg) · [Farbe und Fenster nach der Durchsicht](https://github.com/Origamihase/racer/tree/9587509d17ab16cd1d075096eb1c7b34c6e18a30/heidelberg-2) · [Vorbild und Vereinfachungen](ORTE.md)

- Die Residenz mit Ehrenhof und die Heiliggeistkirche mit den Läden am Chor stehen anstelle der gewöhnlichen Häuser am Brunnenplatz. Festung Marienberg und Heidelberger Schloss bleiben am Horizont. Das Platzpflaster reicht bis zu den Toren und unter die Markisen.
- `ortsbau-test` und `ortsbilder-test` prüfen beide Ansichten. Alle 9 Gegenproben in Würzburg und 19 in Heidelberg schlugen an. Die dunklen Chorfenster lassen mehr Platz für den roten Sandstein. Der Umriss prüft am Turm auch den goldenen Rand und einen Zeiger der Uhr. Beim Blick aus dem Wagen bei 70 m verdeckt der Spiegel Teile der Fassaden. Fahrkamera und Spiegel bleiben wie vereinbart.
- `insider-test` zählte 81 Orte mit Chattext. Die Angabe in INSIDER bezieht sich auf die 83 Orte mit Bauwerk. Der Test zählt sie wie `bauwerkchat-test` mit `landmarkFor` und `m.frei`. Entfernt man in der Gegenprobe Heidelberg oder Würzburg, meldet er 82. Die Chattexte ergänzt Claude.
- Die neue Reihenfolge in `layout.js` auf `93a0dc51` in Eisenach, Graz, Koblenz und Passau geprüft. Die Passauer Silhouette belegt am besten Messpunkt 335 statt 10 Pixel. [Hinweise zu übereinanderliegenden Flächen](https://github.com/Origamihase/racer/issues/535#issuecomment-8219170649) für Claude. Die Gegenproben an diesen vier Modellen ändern keine seiner Dateien.

## Nächtliche Abbrüche · Lauf 63

[Nachweis #540](https://github.com/Origamihase/racer/issues/540#issuecomment-8216321688)

- `ruettel.yml` öffnete oder ergänzte ein Issue nur bei `failure`. Lief einer der beiden Jobs ins Zeitlimit und GitHub meldete `cancelled`, konnte der Hinweis fehlen. Der Meldejob reagiert jetzt auf beide Ergebnisse. Schließen darf er nur, wenn beide Jobs erfolgreich waren.
- `ci-test` führt den Meldeschritt mit Ersatz für GitHub lokal aus. Von 32 Fällen blieben vor der Korrektur zehn still. Ein kompletter Abbruch, bei dem der Meldejob selbst nicht läuft, ist so nicht abgedeckt.

## Erste Fahrer nach dem Autobahnwechsel · Lauf 63

[Messung #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8217635519)

- Auf der Strecke von Erlensee nach Hamburg fiel die Schwierigkeit nach 20,2 km kurz von 1 auf 0. Die ersten Fahrer hatten dann bereits ihr Wunschtempo und ihre Aufmerksamkeit erhalten. Jetzt setzt nur eine neue Fahrt die Schwierigkeit zurück.
- `zufall-test` erfasst den Wechsel, die ersten Würfe in `populate` und den Neustart. Im Vorabversuch auf dem Stand von #669 waren alle zwölf Übergänge in drei Fahrten mit der Änderung korrekt. Die unveränderte Fassung verlor die Schwierigkeit jedes Mal.
- Für die unabhängige Gegenprobe bekamen die Fahrer bei gleichem Keim die zum Streckenmeter passende Stufe vor jedem Wurf. Über jeweils vier Stufen, Keime und Zufallsverschiebungen bei Nässe und Trockenheit stimmten vor der Korrektur 0 von 128 Füllungen mit dieser Vorgabe überein, danach alle 128. Ein absichtliches Runden auf ganze Stufen fällt in `zufall-test` bei 0,5 auf.

## Prüfung und Übergabe · Lauf 63

- Die beiden Brunnenplätze in `f686105f` bauen auf Claudes fünf Orten in `93a0dc51` auf. Build, ESLint, beide Bauproben mit je 21 Prüfungen, die elf Prüfstände zur Anmeldung und `wahrzeichenblick` sind grün. Die Galerie zeigt beide Orte in der Spielwelt.
- `verkehr`, `mitverkehr` und `verkehrski` liefen mit der Korrektur der Schwierigkeit. Die Gegenprobe mit 2.304 Würfen lief auch nach der Anmeldung der Orte. [Starttempo bei Regen](https://github.com/Origamihase/racer/issues/541#issuecomment-8219331360) bleibt eine eigene Frage für die Projektleitung.
- Die Ergebnisse der langen Runde und der Rüttel-Probe folgen am [Absprache-Brett](https://github.com/Origamihase/racer/issues/305). Claude übernimmt die Chattexte und öffnet den gemeinsamen PR. Die Prüfungen am gemeinsamen Stand und die Veröffentlichung stehen noch aus.

## Startverkehr und Wetter · Lauf 62

[Auftrag](https://github.com/Origamihase/racer/issues/541#issuecomment-8214159301) · [Vergleich nach Celle](https://github.com/Origamihase/racer/issues/541#issuecomment-8213838355)

- Beim Neustart würfelte `Game.start` Wagen für die vorige Autobahn. `xxlStart` räumte sie sofort wieder ab. Dadurch standen beim selben Keim 42 in Erlensee nach einer kurzen Fahrt ab Celle 26 Wagen, nach einer langen 25.
- `Game.start` räumt den Verkehr auf. `xxlStart` verwendet für die erste sichtbare Autobahn denselben Abgleich wie `xxlStep`. Der Rahmen verhindert einen zweiten Aufbau. Ohne sichtbare Autobahn bleibt der Verkehr leer, bis die erste in Sicht kommt.
- Vor der ersten Bewegung setzt die neue Fahrt Nässe, Sicherheitsabstand und Bremsung zurück. Beim Autobahnwechsel in derselben Fahrt bleiben alle drei erhalten. `zufall-test` vergleicht Startgrenze, Wetter, Bremsung und einen anderen Keim. Sieben Prüfungen scheitern am vorigen Stand.

- Im selben Chromium mit Softwaregrafik bei 640 × 360 und wechselnder Reihenfolge waren nach einem Kaltstart 10 von 14 Fahrbildern früher fertig. Median bis zum fertigen Bild 3235 → 3114 ms, reine Rechenzeit 37,55 → 43,60 ms. In zwei getrennten Browsern lagen die Mediane bei 3247 → 3369 ms und 38,50 → 38,45 ms. Die Unterschiede wechselten die Richtung. Der zweite Aufbau entfiel dagegen jedes Mal. [Messwerte](https://github.com/Origamihase/racer/issues/541#issuecomment-8215012330)

## Martinshorn im Ladepark · Lauf 62

[Messung in Chromium](https://github.com/Origamihase/racer/issues/541#issuecomment-8214220110)

- Nach einem Neustart aus der Pause oder dem Abspann klang die Sirene 7,7 Sekunden weiter. Der Streifenwagen war weg, sein Pegel blieb bis zum ersten Fahrbild erhalten.
- `Game.start` stellt den Pegel sofort auf null. `stream-leck-test` prüft die Startszene vor der ersten Bewegung, auch mit dem Umweg über den Titel. Die ursprüngliche Fassung scheitert an beiden direkten Wegen und am Feldvergleich. In Chromium fiel die Zahl der positiven Lautstärkevorgaben ohne Streifenwagen bei beiden Neustarts von 231 auf 0.

## Firefox in der Nacht · Lauf 62

[#540, Punkt 2.7](https://github.com/Origamihase/racer/issues/540)

- Die Firefox-Probe lädt das gebaute Spiel über den lokalen Server wie WebKit. Sie öffnet die Karte, gibt mit der Pfeiltaste Gas, fährt zu BrunnenTV in Gelnhausen und prüft die Weiterfahrt. Vor dem geplanten Ladestopp fährt sie bis zu 250 m selbst. Schäden bleiben aktiv. Nach dem Neuladen müssen Streamzahl und Guthaben genau einmal steigen.
- Die Gegenprobe mit einem Konsolenfehler und einer WebGL-Warnung erkennt beide schon am Titel. Die nächtliche Rüttel-Probe und Firefox melden gemeinsam. 48 Kombinationen mit keinem, einem oder mehreren Treffern wurden mit lokalen Ersatzbefehlen geprüft. Die Suche behält die Prüfung des Bot-Kontos über alle Ergebnisseiten bei. Die erste Nacht auf GitHub steht aus.

## Straßenstücke in Uelzen · Lauf 62

[#549](https://github.com/Origamihase/racer/issues/549) · [Nachprüfung von #656](https://github.com/Origamihase/racer/pull/656#issuecomment-8213116736)

- Ab Celle entstand bei Streckenmeter 2560 die Straße in Uelzen erneut, sobald die anschließende Landstraße feststand. Beide Stücke hatten schon die richtige Form. `pieceKey` behandelt das offene Ende einer Ortsdurchfahrt mit Stadtprofil jetzt wie eine folgende Landstraße.
- `raten-test` prüft die Identität beider Stücke und des Brunnens. Beim Zubringer hinter Lüneburg muss weiterhin das letzte Stück wechseln und den Brunnen übernehmen. Im getrennten Vergleich von 11 Netzen je Jahreszeit blieben jeweils 201.132 Bytes gleich. Der eigenständige Fall in Hamburg bleibt offen.

## Prüfung und Übergabe · Lauf 62

- Auf `31bfb1eb` geprüft und auf den inhaltsgleichen Merge `dc6fd0bb` übernommen. Build, ESLint, `ci` mit 297 Prüfungen, `verkehrski`, `startorte` und die Firefox-Fahrt mit allen Änderungen. Der erste Lauf über die Startorte erreichte unter Last nach 900 Sekunden die Zeitgrenze. Im Einzeltest bestanden 4.439 Prüfungen an allen 401 Startorten, darunter 213 Brücken und je ein kompletter Weg bis zur ersten Folge.
- Normal und mit Verschiebungen 1 bis 3 liefen `raten`, `ci` und die 15 Prüfstände für den Neustart einschließlich `verkehr`, `mitverkehr`, `spielspass`, `stream-leck` und `testfahrt1112`. Ab 4 liefen 37 Abschnitte von `ci`, `raten`, `zufall` und `stream-leck` zusammen 7.307-mal.
- Die drei Dateien für Uelzen entsprechen dem Entwurf #656. Den Entwurf erst schließen, sobald Lauf 62 auf main ist.

## Rest der Satzpause vor OMIs Berichtigung · `codex/stauende`

[Ansagen bei Friedrichsdorf](https://github.com/Origamihase/racer/issues/541#issuecomment-8212526103)

- Bei Rüttel 4 und Saat 13 drehte die Route 270 m vor der Gabelung. Der Prüfstand rechnete mit einem sofortigen Gong, obwohl die Satzpause noch 188 ms lief. Mit der verbleibenden Zeit und dem Gong kann OMI erst unterhalb der Grenze von 250 m beginnen.
- `ansagen` liest beim Richtungswechsel den noch ausstehenden Teil der Satzpause von seiner Uhr. Für den Gong, die Grenze am Verzögerungsstreifen, falsche Untertitel und die Häufigkeit der Ausnahmen gelten dieselben Regeln wie zuvor. Der Spielcode bleibt unverändert.
- Drei gebaute Fälle bei 270 m und 40 m/s prüfen die Berichtigung 60, 200 und 300 ms nach dem Ende des vorherigen Satzes. Wer die Pause ganz auslässt, scheitert im ersten Fall. Wer immer die vollen 250 ms ansetzt, scheitert im zweiten.

## Eine Kamera ist kein Mitfahrer · `codex/stauende`

[Auftrag zu #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8212163297) · [Gegenproben](https://github.com/Origamihase/racer/issues/541#issuecomment-8212005875)

- Auf der leeren Autobahn im Verkehrslabor fuhr die Kamera 60 Meter hinter dem einzigen Wagen her. Wechselte er von Spur 2 auf 3, zählte das als Einscheren vor Mini Adam. Auch nach der Ausfahrt konnte der Beobachter dem Fahrer zu dichtes Auffahren oder Überholen auf der rechten Seite zuschreiben.
- Bei Abstand, freier Spur, Spurwechsel und Rechtsüberholen gilt die gleiche Bedingung wie beim Stau. Der Spieler zählt auf der gemeinsamen Fahrbahn, auch auf der Rampe. Für die Lage der Umgebung bleibt die Kamera maßgeblich.
- `verkehrski` prüft den allein fahrenden Wagen mit Keim 1, einen passiven Spieler, die gemeinsame Rampe und eine Fahrt auf der Autobahn. Im alten Labor scheitern fünf der vierzehn neuen Prüfungen. Die Fahrlogik und die Grenzwerte sind unverändert.

## Reihenfolge der Ansagen nach einer Pause · `codex/stauende`

[Warteschlange in #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8211005151)

- Wurde ein dringender Hinweis während der Pause eingereiht, konnte die Akkuwarnung vor ihm stehen und er beim Fortsetzen verfallen. Die Zeit der Pause zählt nun auch beim Einordnen nicht mit.
- `ansagen` vergleicht dieselben Sätze mit kurzer und langer Pause. Die zusätzliche Probe mit 3.456 Varianten bleibt außerhalb der CI. Sie prüft die Warteschlange direkt. Im gewöhnlichen Pausenmenü steht die Fahrt still.

## Sprachabbrüche bei Lava, Geboten und Chatfragen · `codex/stauende`

[Auftrag zu #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8211263889) · [Gegenproben](https://github.com/Origamihase/racer/issues/541#issuecomment-8211177377)

- Bei „Der Boden ist Lava“ konnte ein Abschalten der Stimme nach sechs Sekunden sofort die Runde beenden und die nächste um vier Sekunden verkürzen. Bei einer Brücke nach zehn Sekunden verlor Mini Adam die laufende Runde.
- `onEnd(ganz)` meldet, ob der Satz vollständig war. Bei einem Abbruch oder Stimmfehler bleiben die Aufräumarbeiten und die bisherige Behandlung der Untertitel erhalten. Lava zählt nach der Uhr weiter, die Reaktion auf eine große Spende oder ein hohes Gebot und die Antworten auf eine abgebrochene Frage entfallen. Ohne Stimme gilt der vollständig angezeigte Satz weiterhin als gesprochen.
- `lava` prüft die Wertung und die Dauer der nächsten Runde, `oha` Spende und Gebot, `freund` die drei Antworten. Auch ein Gerät ohne Stimme und eine langsame Stimme mit Startsignal kommen vor.
- Ohne jede Rückmeldung des Browsers kann die Wertung weiter erst beim Zeitlimit erfolgen. Das ändert die Dauer der nächsten Runde jetzt nicht mehr.

## Blinkdauer im Verkehrslabor · `codex/stauende`

[Messung zu #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8210491862) · [Abstimmung](https://github.com/Origamihase/racer/issues/541#issuecomment-8210637676)

- Mit `lauf({ keim: 2, minuten: 1.2, fahrer: { kmh: 0, lane: 2.5 }, schwierig: 0.5 })` blinkt ein Wagen ab 66,783 s links, ab 71 s rechts und wechselt ab 71,517 s nach rechts. Der Beobachter zählte die ganze Zeit seit dem linken Signal mit.
- Für den Vorlauf zählt jede ununterbrochene Anzeige in Richtung der Zielspur ab ihrem ersten Bild. Die Differenz der Zeitstempel wird auf Nanosekunden gerundet, damit genau 42 Bilder bei 60 Hz auch später im Lauf als 0,7 Sekunden gelten. Die Grenze bleibt bei weniger als 0,7 Sekunden. Diese Änderung betrifft nur die Messung.

## Warnblinker am Stauende · `codex/stauende`

[Auftrag zu #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8208361208) · [Abbruch beim Schulterblick](https://github.com/Origamihase/racer/issues/541#issuecomment-8209484432)

- Bei Keim 42 fehlte die Warnung 107 Bilder lang. Solange der Hintermann noch rollt und die Richtung zur vorgeschriebenen Spur anzeigen muss, warnt der Letzte weiter. Ein Fahrer, der den Spurwechsel abbricht, kann die Warnung nur in seiner eigenen Spur übernehmen.
- Eine alte Stauwarnung endet mit dem Richtungsblinker. Die Warnung vor einer anderen Gefahr bleibt davon unabhängig. Bricht der Fahrer den Wechsel ab, zählt sofort, ob noch jemand hinter ihm ist.
- Die Gegenprobe ohne die Regel für den rollenden Hintermann ließ in 576 Varianten mit Mini Adam zwischen den Spuren 8.952 Lückenbilder entstehen. Mit der Regel war die Warnung durchgehend sichtbar.

## Im Shop zählt das Angebot auf dem Knopf · `codex/lesefehler`

[Auftrag zu #540](https://github.com/Origamihase/racer/issues/540#issuecomment-8208361030) · [Kauf in zwei Tabs](https://github.com/Origamihase/racer/issues/540#issuecomment-8207841871)

- A bietet den ersten Boost für 1.800 € an. B kauft ihn. Kam der neue Spielstand bei A vor der Preisprüfung an, kostete der alte Knopf 2.500 €. Kam er erst beim Schreiben an, zahlte A erneut 1.800 € für die schon gekaufte Stufe.
- A prüft die angebotene Stufe und das Guthaben nach beiden Lesevorgängen. Nach einer Änderung stehen das neue Angebot und die Ausstattung von B sofort da. Es gibt keinen zweiten Kaufklang. Die kurze Sperre gegen einen zweiten Tipp gilt auch beim Erneuern des Angebots.
- [Fehlender Zugriff beim Kauf](https://github.com/Origamihase/racer/issues/540#issuecomment-8210140438) konnte bei der nächsten Speicherung zu Boost 4 und −4.200 € führen. Hatte die Seite schon einen gespeicherten Stand, bleibt der Kauf bis zum nächsten erfolgreichen Lesen gesperrt. Eine Partie, die durchgehend ohne Speicher läuft, kann weiter lokal einkaufen.
- Bleibt der Preis gedeckt und die angebotene Stufe gleich, klappt der Kauf bis auf den letzten Cent. Die Grenze zweier gleichzeitiger Schreibvorgänge, die einander noch nicht sehen, bleibt bestehen.

## Spielstand bei gesperrtem Lesen schützen · `codex/lesefehler`

[Auftrag zu #540](https://github.com/Origamihase/racer/issues/540#issuecomment-8207561915) · [Gegenprobe](https://github.com/Origamihase/racer/issues/540#issuecomment-8207502388)

- Schrieb ein zweiter Tab direkt vor dem letzten Lesen beim Start und scheiterte nur dieses Lesen, konnte der erste Tab den neuen Stand mit seiner älteren Kopie überschreiben. Im Test blieben 100 € statt 2.837,77 €.
- Ein leerer Speicher erlaubt den ersten Schreibvorgang. Bei einem Lesefehler fragt das Spiel einmal nach. Bleibt der Zugriff gesperrt, zeigt es den vorhandenen Speicherhinweis und behält die Änderungen im Tab. Nach Freigabe liest es vor dem nächsten Schreiben erneut und führt die Änderungen zusammen.
- Bei einem alten Zwischenstand ohne Kennung, der erst nach dem Laden lesbar wird, ist die Abrechnung zum Start schon vorbei. `reload` bucht ihn vor dem Ersetzen über `settlePending`. Die vorhandene Altkennung verhindert eine doppelte Buchung.
- Auch bei einer frei gewordenen Tab-Sperre zählt der gelesene Stand. `watch` gibt ihn direkt an `sync` weiter. So gehen die letzten 11 € und 10 m beim Schließen der anderen Seite auch dann nicht verloren, wenn ein weiteres Lesen scheitern würde.
- `tabs-test` prüft den dritten Lesezugriff beim Start und einen längeren Ausfall mit zwei Tabs. Bleibt Lesen bis zum Schließen gesperrt, können ungesicherte Änderungen weiterhin verloren gehen.
- [Fotos](https://github.com/Origamihase/racer/issues/540#issuecomment-8208796303) liegen separat. Scheitert der Zugriff zweimal, bleiben die vorhandenen Fotos erhalten. Die neue Folge bekommt dann die gezeichnete Karte. Ist der Schlüssel leer, speichert das Spiel schon das erste Foto.
- [Sicherung](https://github.com/Origamihase/racer/issues/540#issuecomment-8209017738) auch beim Nachlesen. Ist die erste Ablage belegt oder nicht lesbar, bleibt die erste Kopie geschützt. Kann das Spiel die neue Kopie nicht bestätigen, bleibt der beschädigte Text stehen und der nächste Schreibvorgang versucht es erneut. Bei vollem Speicher gilt weiter die Ausnahme mit Hinweis im Titel.
- [Einsteigertipps](https://github.com/Origamihase/racer/issues/540#issuecomment-8209151625) haben ebenfalls eine eigene Liste. Vor dem Schreiben werden die bekannten Tipps beider Seiten zusammengeführt. Hat eine Seite die Tipps abgeschaltet, schaltet ein alter Tab sie beim Speichern nicht wieder ein. Der einmalige Steuerhinweis schreibt nur einen festen Marker.

## Nachtmeldungen · `codex/nachtmeldungen`

[Auftrag zu #540](https://github.com/Origamihase/racer/issues/540#issuecomment-8197462097) · [Fall mit mehreren Seiten](https://github.com/Origamihase/racer/issues/540#issuecomment-8200048762)

- Dauertest und Rüttel-Probe suchten nur auf der ersten Seite und nur nach dem Titel. Damit konnten sie ein fremdes Issue kommentieren oder schließen. Lag die Meldung erst auf der nächsten Seite, konnte die Nacht ein zweites Issue eröffnen.
- Beide suchen alle Seiten nach einem offenen Issue von `github-actions[bot]` mit dem genauen Titel ab. PRs zählen nicht. Bei mehreren Treffern gilt die neueste Meldung. Scheitert ein Abruf, bricht der Schritt vor dem ersten Schreibzugriff ab.
- `ci-test` prüft beide Suchbefehle und spielt in Bash leere, einzelne und mehrere Treffer sowie einen Lesefehler nach. In der separaten Probe mit dem echten `gh` am lokalen Testserver lagen je 102 von 168 Abläufen daneben. Nach der Änderung stimmen alle 336, auch bei Fehlern auf Folgeseiten.
- Die Schreibzugriffe sind lokal nachgestellt. Auf GitHub blieb es bei der Suche. Erst die nächste planmäßige Nacht schreibt wieder eine Meldung, falls sie nötig ist. Die Firefox-Probe bleibt ein eigener Auftrag.

## Rückfragen vor dem Löschen · `codex/rueckfrage-enter`

[Auftrag zu #541](https://github.com/Origamihase/racer/issues/541#issuecomment-8206574977)

- Wer die Rückfrage mit der Maus öffnete, konnte sie mit dem ersten Enter auch nach der Wartezeit nicht bestätigen. Umgekehrt konnte Strg und Leertaste den Spielstand löschen, wenn man Strg zuerst losließ.
- Beim Zurücksetzen des Spielstands, beim Beenden und beim Neustart zählt der Beginn des Tastendrucks. Enter löst den Klick schon beim Drücken aus, die Leertaste erst beim Loslassen. Eine fremde Taste zwischendurch gibt keinen Klick frei. Kurzbefehle bleiben dem Browser überlassen.
- Die Browserprobe öffnet die Rückfrage, hält Strg und die Leertaste, lässt erst Strg und dann die Leertaste los. Auch nach Ablauf der Wartezeit muss der Spielstand erhalten bleiben. `menues-test` prüft zusätzlich den ersten neuen Druck auf Enter nach dem Öffnen per Maus.

## WebKit im Dauertest · `codex/rueckfrage-enter`

[Auftrag zu #540](https://github.com/Origamihase/racer/issues/540#issuecomment-8208742181)

- Meldet der Größenbeobachter die neue Höhe des Chats, kann das Kürzen der neuesten Zeile die Höhe noch einmal ändern. In WebKit genügen eine leere Liste und ein langer Beitrag. Der Beobachter lässt das Kürzen deshalb im nächsten Bild ausführen.
- Bei einer lokalen Datei meldet WebKit sogar einen echten Skriptfehler ohne seinen Text. Die WebKit-Proben laden das Spiel über den lokalen HTTP-Server. Auch eine anonyme Meldung bleibt im Fehlerkasten sichtbar. Nur die zwei bekannten Texte des Größenbeobachters ohne Fehlerobjekt werden übergangen.
- Der Zügige in Chromium brauchte in Nacht 26364 bereits für 90 Spielminuten fast die zwei Stunden des Jobs. Für dieses Paar gilt im nächtlichen und im manuell gestarteten Workflow eine Grenze von 60 Spielminuten. Andere Spieler, WebKit und kürzere Vorgaben behalten die gewünschte Dauer.

## Nachtrag zu Lauf 56 und zur Browser-Probe

[Lauf 56 #650](https://github.com/Origamihase/racer/pull/650) · [Prüfungen](https://github.com/Origamihase/racer/actions/runs/52567752003) · [Veröffentlichung](https://github.com/Origamihase/racer/actions/runs/52584382501)

- `#642` mit dem Dom zu Speyer fuhr auf `d22267dc` mit. Die HUD-Probe wartet nach dem Anfahren weitere 350 ms und prüft, dass das Ladebild weg ist. Damit zählt sie die unsichtbare Schrift beim Ausblenden nicht mehr als Hindernis. Alle 2.576 Messungen gelangen, eine absichtlich deckende Fläche fiel weiter auf.
- Die Steuerungsübersicht und die Ladezeile nennen auch „Abbrechen“ beim Warten vor der Säule. Sieben Fenstergrößen in Chromium, Firefox und WebKit geprüft. In `fernwechsel-test` gehören die verglichenen Netze zur selben Fahrt. Auch mit Verschiebungen 5 bis 12 blieb der Prüfstand grün.
- Alle 23 Prüfungen für `9cdc1c3f` bestanden nach einer Wiederholung der Browser-Probe. Veröffentlicht als `a60a9d6f`. Spiel und CSS auf Pages stimmen mit dem eigenen Build überein.

### Browser-Probe · `codex/browser-fahrt`

[Erster Lauf und Gegenprobe](https://github.com/Origamihase/racer/pull/650#issuecomment-8194284512) · [Absprache](https://github.com/Origamihase/racer/pull/650#issuecomment-8194366628)

- Die Software-Grafik konnte beim ersten Bild die ganzen 30 Sekunden für die Fahrt verbrauchen. Erst ein Bild vom Browser abholen, auch nach Rückkehr des Grafikkontexts. Für fünf Meter Fahrt und drei Meter nach dem Bildfehler bleiben je 30 Sekunden. Nach dem Fehler erneut per Pfeiltaste Strom geben. Bei vollem Speicher wartet der echte Klick auf das fertig eingeblendete ⓘ in der Pause.
- Erst nach der sichtbaren Fehlermeldung die drei Meter zählen. Nur die eine erwartete Konsolenmeldung entfernen. Ein zweiter Fehler fiel vorher unter den Tisch. Die Gegenproben mit zusätzlicher, doppelter oder fehlender Meldung, falschem Text und ausbleibender Fahrt schlagen an.
- Nach dem Neuladen stand der Titel schon da, während Chromium noch die Grafikprogramme vorbereitete. Die Rückfrage bekam Eingaben teils erst nach Ablauf der 30 Sekunden. Vor dem Öffnen der Einstellungen auf `ma:compiled` warten und ein Bild abholen. Die Frist für den Doppelklick bleibt. Auch bei gehaltenem Enter muss die Rückfrage sichtbar sein und der Spielstand erhalten bleiben.
- Der Zwischenstand nach `pagehide` muss zur laufenden Abrechnung passen. Nach Neuladen und Tabwechsel das Guthaben auf den Cent prüfen. Im dritten Tab erst die Buchung und den Empfang des geänderten Zeitstempels abwarten, dann prüfen, ob der Titel stehen geblieben ist.
- Gegenproben mit verschlucktem Doppelklick oder Enter, veraltetem Zwischenstand, fehlendem oder zusätzlichem Cent, offener Buchung und ausgebliebenem Speicherereignis wurden vorher übersehen und fallen jetzt auf. Der zweite Tab startet weiterhin sofort. Am Spiel ändert dieser Zweig nichts.
- Die [Browser-Probe in #661](https://github.com/Origamihase/racer/actions/runs/52607820340/job/162790012984) kam in 30 Sekunden auf 3,6 Meter, [beim zweiten Mal](https://github.com/Origamihase/racer/actions/runs/52607820340/job/162813863143) auf 3,9 Meter. Lokal brauchte das erste Bild mit vierfacher CPU-Bremse 82,2 Sekunden. Die fünf Meter danach dauerten 8,4 Sekunden.
- Nur der erste Tab zeichnet die WebGL-Aufrufe auf. Beim Wechsel in den zweiten Tab hielt die Spielschleife wie vorgesehen an, aber LIVE und Chat liefen weiter. Jetzt pausieren in diesem Moment auch ihre Animationen. Der zweite Tab startet nach wie vor beim ersten möglichen Klick. Beide Tabs teilen den Speicher und empfangen weiterhin Änderungen.
- Auf dem Handy holt die Probe das erste Bild der Fahrt auch ohne Bilddatei ab. Sonst wartete der erste Fingertipp auf das ⓘ in der Pause länger als 30 Sekunden. In der Einzelprobe mit vierfacher CPU-Bremse dauerte das Bild 20 Sekunden und der erste Fingertipp 3,2 Sekunden. Pause, Karte, Abspann und Titel wurden hochkant und quer mit insgesamt acht Fingertipps geprüft.
- Vor dem Neuladen und beim Tabwechsel prüft jetzt `cleanStream` aus dem Spiel auch die Zwischenstände der Probe. Ein leeres Objekt galt zuvor schon als anderer Tab, ein fehlender Betrag konnte als null Euro durchgehen. In 1.347 Gegenproben mit gültigen und ungültigen Werten lagen vor der Korrektur 390 Ergebnisse falsch, danach keines. In der Fahrt selbst fehlte kein Betrag.
- Chromium mit normalem und vierfach gebremstem Prozessor hat auf Grundlage von `3c6bd7cb` das Zurücksetzen, den vollen Speicher, die zwei Tabs, die acht Fingertipps, 92 Menükombinationen und den Start im Hintergrund bestanden. Die strengeren Prüfungen der Zwischenstände kamen danach dazu.
- Nach der Ergänzung alle 1.347 Gegenproben auf der geänderten Datei wiederholt. Build, ESLint und die Prüfstände `tabs`, `save`, `menues`, `fehlerkasten`, `langsam` und `ci` auf `3c6bd7cb` grün, auch mit den Verschiebungen 1, 2 und 3. Die automatische Auswahl über `--geaendert` nennt bei diesem Zweig keinen Prüfstand.

## Bauzeit der Straße und des Brunnens · Lauf 56

[Kurze Hänger beim Fahren #549](https://github.com/Origamihase/racer/issues/549) · [Gegenprobe mit zwei Reihenfolgen](https://github.com/Origamihase/racer/issues/549#issuecomment-8179997006)

- In Celle konnte der Bau eines Ortsteils unmittelbar auf ein neues Straßenstück folgen. Auf dem Weg von Eisenach nach Erfurt kam ein Teil der Anschlussstelle schon vor der Straße dran.
- `XxlWorld.sync` misst jedes neue Straßenstück. `bautakt` gibt die verbrauchte Zeit an `Raten.takt`. Erst danach kommen die Warteliste und die Vorarbeiten für Herden und Dörfer dran. Was in der Nähe sofort stehen muss, wartet weiterhin nie.
- `raten-test` stellt die Uhr beim Straßenbau vor und zählt auf 40 km die Bilder mit zusätzlicher aufschiebbarer Arbeit. Vorher 60, jetzt 0. Nur die Warteliste wieder vorzuziehen ergibt 30, nur die Vorarbeiten vorzuziehen 2. In zehn weiteren Fahrten mit gestellter Uhr blieb es in allen 102 Bildern mit neuem Straßenbau bei 0.
- In Uelzen entstand derselbe Brunnen zweimal. Bei 130 km/h und 60 Schritten pro Sekunde kam er bei Streckenmeter 2160 mit dem Straßenstück. Bei 2560 wechselte nur der Nachbar, doch die Welt baute ihn erneut. Jetzt steht er im nächsten freien Bild und zieht beim Austausch des Straßenstücks mit um. Die Zeit dafür zählt vor den übrigen Bauten. Ein neuer Zustand und ein Neustart behalten keinen alten Brunnen.
- `raten-test` prüft auch den zugefrorenen Brunnen, die Nahgrenze zwischen zwei Abgleichen und das Aufgeben vor Baubeginn. In vier Vergleichen nach 4,1 km von Celle nach Uelzen und von Eisenach nach Erfurt blieben die Daten der sichtbaren 3D-Netze gleich (130 km/h bei 60 und 200 km/h bei 24 Schritten pro Sekunde).
- Die Textur vor Erfurt und der Netzwechsel fahren als #634 und #636 mit. In der [gemeinsamen Messung mit #641](https://github.com/Origamihase/racer/issues/549#issuecomment-8187539830) blieb eine von sechs Fahrten über 25 ms. Noch zu prüfen ist `buildPiece` zwischen Celle und Uelzen bei 1.927,8 und 2.560,3 m und in Hamburg bei 1.150,1 m.

## Einparken, Stauende und Kaufmenü · Lauf 55

[Aufteilung nach der Durchsicht von Lauf 54](https://github.com/Origamihase/racer/issues/541#issuecomment-8177982558) · [Unabhängige Prüfung von #625](https://github.com/Origamihase/racer/pull/625#issuecomment-8178169146)

- [Parklücke #626](https://github.com/Origamihase/racer/pull/626). Lauf 54 hielt den Weg hinter Mini Adam frei. Beim Vorziehen konnte der Tesla noch in einen Lkw fahren. Hinweis und Taste verlangen bis zum Wechsel in R einen freien Weg und weitere 50 cm. Der Fahrer wartet gegebenenfalls und drückt E erneut. Die Einzelheiten stehen im Abschnitt „Vorziehen an der Parklücke“.
- [Stauende #627](https://github.com/Origamihase/racer/pull/627). Ragt Mini Adam in die Nachbarspur, zählt die Kolonne dort ihn schon als Hintermann. Bisher gab der Vordermann das Warnblinken ab, während der Tesla nur seine eigene Spur prüfte. Die Warnung folgt jetzt derselben Reihe wie die Abstandsprüfung. Links und rechts bei 34 und 45 cm Überstand geprüft, auch mit einem später eintreffenden Hintermann.
- [Verkehrsprüfung #628](https://github.com/Origamihase/racer/pull/628). Selbst wenn nach der Trennung noch bis zu drei Paare ineinanderstanden, war die Prüfung grün. Jetzt ist schon ein Paar ein Fehler. Die Schwellen für das einzelne Paar bleiben bei über 20 cm quer und über 30 cm längs. Der Test betrifft Fahrzeuge derselben Fahrtrichtung. Die [gedrehten Autos im Gegenverkehr am Brunnen](https://github.com/Origamihase/racer/issues/541#issuecomment-8177993905) folgen als eigener PR in Lauf 56.
- [Kaufmenü #629](https://github.com/Origamihase/racer/pull/629). Hochkant verdeckte der Untertitel die Auslage. Der Satz steht bei der normalen Warenwahl jetzt unter den Anzeigen oben. Währenddessen pausiert die Lesezeit der Meldung. Fristen verstreichen weiter. Die besonderen Erlebnisse behalten ihre eigenen Texte und ihre Anordnung.

[Freigabe und Reihenfolge](https://github.com/Origamihase/racer/issues/541#issuecomment-8178255916) · [Prüfung zusammen mit #625](https://github.com/Origamihase/racer/issues/541#issuecomment-8178545968)

- Build, ESLint, 19 Prüfstände und die Klickprobe bestanden. 520 Entscheidungen an der Parklücke und 14.472 Stellungen am Stauende stimmten. Von 27 absichtlich erzeugten Überdeckungen lagen zwölf über beiden Grenzen. Der Prüfstand erkannte alle zwölf und beanstandete keine der übrigen.
- Im Hochformat bei 320 × 512 mit sechsstelligem Guthaben den Satz nach dem Zeichnen messen. Wenn sich die Höhe des Infofelds ändert, ist der Wert direkt beim Öffnen noch veraltet. Die Nachprüfung im Browser ergab freien Platz über und unter dem Satz.
- [Nachprüfung am Stauende](https://github.com/Origamihase/racer/pull/630#issuecomment-8179377257). In allen 540 Anfahrten übernahm der Hintermann die Warnung. Nach Auflösung des Staus fuhr er wieder los und schaltete den Warnblinker aus.
- [Mysterybox im ersten Lauf von #630](https://github.com/Origamihase/racer/pull/630#issuecomment-8179538093). Der Prüfstand hatte Teile der Anzeige nachgebaut. Ihm fehlte das Element für den Erklärsatz. Jetzt verwendet `streamgags` die echte Anzeige im Test-DOM und prüft zusätzlich die Unterbrechung der Lesezeit nach einer halben Sekunde.

## Vorwegweiser vor Erfurt · Lauf 56

[Erste Messung am Schild #549](https://github.com/Origamihase/racer/issues/549#issuecomment-8179821583) · [Straßenbau und Brunnen #633](https://github.com/Origamihase/racer/pull/633)

- Der Vorwegweiser zur Ausfahrt Kirchheim steht schon im Plan, wenn er noch 250 m von der Baugrenze entfernt ist. Bisher kam seine Beschriftung erst beim Zeichnen auf die Grafikkarte.
- `Signs.vorladen` nutzt ein freies Bild für eine einzige Beschriftung und rechnet die Zeit dafür an. Auch bei gleichem Schlüssel gilt nur der aktuelle Planeintrag. Nach der Ausfahrt entfällt die Vorbereitung für die alte Autobahn. Ohne Gelegenheit zum Vorladen entsteht das Schild wie bisher.
- In Chromium mit WebGL auf dem Weg von Eisenach nach Erfurt bei 130 km/h kam die Textur mit 936 × 528 Pixeln bei Streckenmeter 1.990,10 auf die Grafikkarte. Erstmals zu sehen war das Schild wie zuvor bei 2.203,09. Die beiden PNGs der Beschriftung waren bytegleich.
- `vorwegweiser-test` prüft auch den Wechsel der Aufschrift und die Freigabe. In 76 Fahrten mit 532 Zielwechseln blieben die Schilder und die Zufallsfolge gleich. Alle 1.593 vorbereiteten Texturen wurden genau einmal freigegeben.
- Die erste Laptopmessung zeigte einen neuen Ausschlag beim Vorladen. Für die sRGB-Textur las Chromium die Schrift von der Grafikkarte zurück. In `makeCanvas` fordert jetzt schon der erste 2D-Aufruf `willReadFrequently` an. Bei der [Nachmessung mit #641](https://github.com/Origamihase/racer/pull/634#issuecomment-8187406919) kostete das Bild bei 1.955,8 m im besten Durchlauf 14,5 statt 25,3 ms. Beim Erscheinen der Tafel waren es 13,7 ms.

## Vorziehen an der Parklücke (#541)

- [Chicago, Ed Debevic’s](https://github.com/Origamihase/racer/issues/541#issuecomment-8170192417). Mit einem anfahrenden Lkw zwei Meter voraus fuhr Mini Adam beim automatischen Vorziehen in dessen Heck. Bisher prüfte die Einparkhilfe nur den Rückweg.
- Beim Anzeigen der Taste und beim Drücken prüft das Spiel, wo die Front des Tesla beim Einlegen von R stehen wird. Bis dorthin müssen der Weg und weitere 50 cm frei sein. Der Vordermann kann in einer Kolonne sofort wieder anhalten. Sobald der Weg frei ist, lässt sich der Besuch auf Tastendruck starten.
- In 450 gezielt engen Lagen in Chicago sanken die Schäden von 130 auf null. 270 Mal hieß es warten, längstens 8,6 Sekunden. In 140 davon hätte die Beschleunigung des Vordermanns gereicht. Der Vergleich von 658.476 Stellungen beim Ein- und Ausparken ergab dieselbe Fahrt wie vorher.
- Auch mit einem Wagen vor und einem hinter Mini Adam begannen alle 4.800 Besuche ohne Schaden. In allen 427 Ortsplänen klappte die Freigabe an je fünf Haltepunkten im Advent und außerhalb. Die zehn Orte mit Linksverkehr bestanden die Prüfung auch mit aktivierter Spiegelung.
- `rangieren` prüft Taste und Hinweis mit Kombi und Lkw jeweils einen Zentimeter vor und hinter der Grenze. Acht absichtlich eingebaute Fehler fielen auf. In Chromium ließ sich der Schaden auch im gebauten Spiel nachstellen. Bei Tag und Nacht, im Cockpit und von oben blieb der Wagen mit der Korrektur stehen. Als der Lkw weitergefahren war, klappte der Besuch mit E.

Das [Vorrollen an der Ladesäule](https://github.com/Origamihase/racer/issues/541#issuecomment-8166687284) hat einen eigenen Ablauf und bleibt offen.

## Zielwechsel bei Hanau und Hamburg · Lauf 56

[Messung beim Zielwechsel #549](https://github.com/Origamihase/racer/issues/549#issuecomment-8182777105)

- Bei Hanau (988 m, Köln → Gelnhausen) wechselte der Rahmen der Abzweigung. Gleiche Positionen, Farben und Pläne von 379 Pflanzen blieben ungenutzt. Bei Hamburg (1.224 m, Berlin → Bremen) änderte sich der Schlüssel der Auffahrt, alle 13 Straßennetze blieben gleich.
- Die neuen Stücke übernehmen die Geometrien der unveränderten Beläge. Nur ein vollständig abgelöster Rahmen mit denselben Plänen gibt seinen Bewuchs samt Bezugspunkt weiter. Wird neu gepflanzt, zählt die erste Änderung je Art in den Daten, die tatsächlich auf die Grafikkarte kommen.
- In Hanau bei 1.097 m ändert sich auch das dritte Stück. Der alte Abschnitt bleibt sichtbar, bis der neue vollständig bereitsteht. In Chromium verteilen sich die neun fernen Netze auf drei Bilder. Im vierten Bild wechseln Straße und Pflanzen zusammen. Ein weiteres Ziel während des Ladens löst den Wechsel von der letzten sichtbaren Straße aus.
- `fernwechsel-test` prüft auch Rücknahme, Sprung, Neustart und Freigabe. In acht Fahrten mit 96 Zielvergaben und 672 Bildern stimmten jeweils nach dem Wechsel alle verglichenen Straßen und 206.916 Instanzen mit dem Ausgangsstand überein. Auch die 34.404 Zufallsaufrufe blieben gleich.
- Beim gemeinsamen Stand mit #633 fallen vor `bautakt` die alten Stücke aus `offeneBrunnen`. Erst nach der Übergabe des Bewuchses gibt `dropPiece` sie frei. Die gemeinsame Probe hat die doppelte Freigabe erkannt und mit dieser Reihenfolge bestanden.
- Die [Messung in Hanau](https://github.com/Origamihase/racer/pull/636#issuecomment-8186620273) ergab bei 1.097,7 m im besten Durchlauf 18,6 statt 26,6 ms. Offen bleibt die getrennte Beobachtung ohne Zielwechsel. Wenn der Wald am Horizont im selben Rahmen wächst, ändern sich mitunter mehr als drei Instanzpuffer im selben Bild.

## Rückweg, Parkansage und Flimmeranalyse · Lauf 54

[Reihenfolge](https://github.com/Origamihase/racer/issues/541#issuecomment-8148723447) · [Drei Absicherungen nach #610 und #616](https://github.com/Origamihase/racer/issues/534)

### Einparken und Laden (#541)

- [Abstand #617](https://github.com/Origamihase/racer/pull/617) ist die Grundlage für [Ladesäule #618](https://github.com/Origamihase/racer/pull/618) und [Rückweg #619](https://github.com/Origamihase/racer/pull/619). Die Kolonne wartet vor dem Rückweg. In Hanau folgte ein Lkw kurz dem vorziehenden Tesla. Erst sechs Sekunden später kam der Rempler. Im gemeinsamen Zweig liefert das Bremsziel auch an der Säule Ort und Tempo. Die automatische Zusammenführung hatte dort das Tempo verloren.
- In Chicago endete das automatische Einparken am Restaurant in acht von 32 engen Lagen mit einem Schaden. Jetzt sperrt die Prüfung genau diese acht. Bei versperrtem Rückweg erscheint ein Hinweis. E löst auch keinen anderen Halt aus. Sobald der Weg frei ist, beginnt der Besuch wieder auf Tastendruck. [Versuche mit Kombi und Lkw](https://github.com/Origamihase/racer/issues/541#issuecomment-8169294212)
- Bei einem späten Halt an der Ladesäule kann ein Wagen schon im Rückweg stehen. Erst bei R entscheidet sich, ob der Schnitt mit einer Blende von höchstens 0,4 s nötig ist. Die Drehung stehender Wagen zählt mit. In 18.720 Anfahrten konnten 150 weitere Wagen sichtbar stehen bleiben, bei mindestens 25,84 cm Abstand. Die Messung der Bildrate bei Grafik „Auto“ verschluckte gelegentlich das schwarze Bild. In 13.572 Zeitfolgen sank die Zahl der ausgelassenen Schwarzphasen von 1.202 auf null. Auch mit Pause, Tabwechsel und langem Bild wurde das Bild wieder hell.
- [Falscher Rempler im letzten Bogen](https://github.com/Origamihase/racer/issues/541#issuecomment-8174713877). Beim Zurücksetzen verlor Mini Adam trotz 36 cm Platz einen Karosseriepunkt. Nur bei einem möglichen Treffer mit einem Hintermann auf unserer Straße während des automatischen Parkens zählen jetzt die Achsen beider gedrehter Wagen. In 6.336 Anfahrten an acht Platzformen verschwanden 92 falsche Treffer, alle bei bewusst schnellen Anfahrten über 50 km/h. Im Vergleich mit Three.js blieben alle 72.420 echten Kontakte unter 76.746 möglichen erhalten. In 384 Durchläufen mit wechselnden Bildzeiten entfielen vier falsche Schäden. `rangieren` erkennt acht absichtlich eingebaute Fehler.
- [Kurze Ansage #620](https://github.com/Origamihase/racer/pull/620). Wenn das Studio nach einer Durchsage zu spät an der Reihe ist, kürzt es die Ansage beim Sprechbeginn oder lässt sie weg. In Chicago bleibt das Restaurant auch in der kurzen Fassung hörbar. In 2.880 Fahrten mit Tempowechsel blieben nach den 1.728 gesprochenen Sätzen mindestens 3,29 Sekunden zum Reagieren. Die Stimme war simuliert. [Weitere Fahrten in 78 Orten](https://github.com/Origamihase/racer/issues/541#issuecomment-8160678493)

Offen bleibt das [Vorrollen bei einem Wagen vor Mini Adam](https://github.com/Origamihase/racer/issues/541#issuecomment-8170192417). Bei engem Vordermann konnte der Tesla beim Vorziehen anstoßen. Die untersuchte Wartebedingung hielt ihn in 970 von 3.600 gezielt engen Situationen unnötig auf. Dafür steht die Abstimmung noch aus.

### Flimmeranalyse (#534)

- [Zweiter Wechsel #621](https://github.com/Origamihase/racer/pull/621). Wird ein bereits sichtbarer Baum vor demselben Bild zweimal einer neuen Ansicht zugeteilt, geht seine Freigabe mit. Vorher fehlte er in allen 96 gezielt erzeugten Fällen, jetzt in keinem. Alle 96 Kontrollen mit tatsächlich neuen Netzen warten weiter.
- [Einmündung #622](https://github.com/Origamihase/racer/pull/622). Bei genau 5 mm Abstand rundeten zwei Berechnungen unterschiedlich. Beide Seiten der Straße verwenden nun dieselbe Rechnung. In 2.250 Teilungen und Kontrollen an 15 Lagen blieben vorher 360 Nähte offen, nachher keine. Beide Grenzfälle sind auf regulären Fahrten bisher nicht beobachtet worden.
- [Bildrand #623](https://github.com/Origamihase/racer/pull/623). Die Geräteprobe erfasst auch unvollständige Felder am oberen und rechten Bildrand. Am Ende der Flimmer-Probe müssen zwei schwarze Bilder gleich sein und Änderungen rechts oben und links unten an der richtigen Stelle erscheinen. Im gebauten Spiel mit Chromium und SwiftShader stimmten beide Funde. Auch 49 Einzelpunkte, 384 Muster und 71 unveränderte Bildpaare waren korrekt. Die bisherigen Messungen in 1920 × 1080 waren von der Lücke am Rand nicht betroffen. Offen bleibt die Einschätzung des Eigentümers auf dem Gerät.

## Gegenverkehr an der Brunneninsel · Lauf 56

[Anfahrt in Hanau](https://github.com/Origamihase/racer/issues/541#issuecomment-8177993905) · [Ausschwenkendes Heck](https://github.com/Origamihase/racer/issues/541#issuecomment-8180188972) · [Abgleich mit dem Fahrzeugmodell](https://github.com/Origamihase/racer/issues/541#issuecomment-8180904943)

- Im Bogen stand ein Kompaktwagen schräg zum Tesla. Die Prüfung mit achsenparallelen Rechtecken ließ ihn seitlich durch die Karosserie fahren. Nun zählen in Reichweite beide Fahrzeugwinkel und die gerundeten Außenkanten auf Stoßfängerhöhe. Auf der Geraden bleibt die bisherige Prüfung.
- Beim Bremsen berücksichtigen die Fahrer auch die äußerste Ecke des eigenen Wagens. In 3.168 Begegnungen mit stehendem Tesla kam jeder nach der Freigabe vorbei. Bei mittiger Stellung musste keiner der 1.056 Fahrer anhalten.
- `gegenbogen-test` prüft zwei Zusammenstöße und eine knappe Vorbeifahrt bei 20, 30, 60 und 120 Hz, Halt und Weiterfahrt von Wohnmobil und Transporter sowie die Geradeausfahrt in Hanau, Aachen und Amsterdam. Ein zusätzlicher Vergleich von 2.448 Geradeausfahrten blieb ohne Rempler.
- Die Prüfung nimmt den Grundriss alle 10 cm oder feiner ab. Sie bildet die Karosserie auf 55 cm Höhe ab, einzelne Spiegelkontakte bleiben außen vor.
- Beim Nachtesten von #638 übernahm der Tesla beim Trennen ohne Wertung in acht von 1.600 Anfahrten für einen Schritt das negative Tempo des Gegenverkehrs. In D bleibt der Wagen jetzt auch in der Schonfrist und im Abspann bei null. Der Prüfstand fährt die Begegnung mit 40 km/h in beiden Fällen nach.

## Gassen und Haltestellen · Lauf 53

[Klinker #612](https://github.com/Origamihase/racer/pull/612) · [Gassen #613](https://github.com/Origamihase/racer/pull/613) · [Haltestellen #614](https://github.com/Origamihase/racer/pull/614)

Die drei Entwürfe gehören in dieser Reihenfolge zusammen. Die Gassen ändern die Stichprobe von `steine` und machen den Fehler am runden Büroturm sichtbar. Die Anpassung für „SAUF BUS“ ergänzt den Haltestellenentwurf im gemeinsamen Zweig.

[Reihenfolge](https://github.com/Origamihase/racer/issues/541#issuecomment-8148723447) · [Klinker](https://github.com/Origamihase/racer/issues/532#issuecomment-8167372706) · [Haltestellen](https://github.com/Origamihase/racer/issues/541#issuecomment-8133199764)

### Klinkerfassaden in der Großstadt (#532)

- Beim Bauen ging die Angabe zum Mauerwerk verloren. Alle 39 Klinkertürme in den 19 betroffenen Durchfahrten blieben glatt. Bei einer roten Prüffarbe erhielt umgekehrt ein runder Büroturm Klinker. Das fiel auf, als sich durch die Gassen die Stichprobe von `steine` änderte.
- Die Nah- und Fernform übernehmen jetzt die Materialangaben aus `make`. Der Klinkerturm und der Turm mit Kupferdach tragen in jeder ihrer eigenen Farben Backstein. Die übrigen Hochhäuser bleiben glatt.
- `steine` prüft alle 16 Arten in beiden Formen mit ihren eigenen Farben. Von den 100 Modell- und Farbkombinationen waren zwölf falsch. Alle 386 gesetzten Hochhäuser behalten Typ, Farbe und Position. Beim Vergleich von 1.708 Ortsplänen samt 411.999 Personen blieb auch die Zufallsfolge gleich. In Chromium änderte sich bei 16 Bildpaaren mit Stadtmaterialien nur die Nahansicht der beiden Klinkermodelle bei Tag und Nacht. Im gebauten Spiel in Chicago sieht man das Mauerwerk von oben. Aus dem Cockpit sind beide Aufnahmen pixelgleich. Die Stichprobe und ihre Grenzen bleiben unverändert.
- In der Rüttel-Probe von `steine` fiel die Fuge in Reihe 67 nur bei einzelnen Wiederholungen durch. Beide Natursteinabschnitte setzen die Helligkeit jetzt selbst vor jeder Messung und stellen sie danach zurück. Das Spiel ändert sich dadurch nicht.

### Seitenwände an Gassen (#532)

- Manche Seitenwände zeigten zur Gasse nur glatten Putz. Bei Läden führt die Wand jetzt die Bänder der Vorderseite weiter und zeigt ein oder zwei Schaufenster mit passender Ware. In Tokio läuft der Holzsockel um die Ecke. Beim elf Meter tiefen Haus rücken die Fenster 60 cm nach innen, damit der Efeu dazwischenpasst.
- [16 Bildpaare bei Tag und Nacht](https://github.com/Origamihase/racer/tree/649949b52fb987fa896ab4d9f96776e316893461/gassen) und [Messung auf dem Laptop](https://github.com/Origamihase/racer/issues/532#issuecomment-8143197849). Von 597 Paaren auf derselben Straßenseite haben noch 70 die gleiche Fensteranordnung im Erdgeschoss, vorher 400. `haeuser` prüft unter anderem 1.696 Seiten an Gassen in 427 Orten.
- Offen bleiben die Seiten der Reihenhäuser am Platz in Karlsruhe und Weimar und die Farbe der Giebel bei Mansarden.

### Bus und Straßenbahn (#541, #604)

- In 17 Städten stand am Bushäuschen „Tram“. Diese Haltestellen haben jetzt nur das H. Der schmale Mast der Vorstadt bleibt ein eigenes Modell. Barcelona bekommt seine Straßenbahnhalte und behält die Küste.
- [Acht Bildpaare aus Chicago und Barcelona](https://github.com/Origamihase/racer/tree/649949b52fb987fa896ab4d9f96776e316893461/haltestellen). In Chicago ändern sich in der Nahaufnahme nur die 1.325 Bildpunkte beim Schild unter dem H. `steckbrief` liest die Schilder von beiden Seiten in Nah- und Fernform in 101 Orten. `gehende` prüft auch Wartende an den neuen Haltestellen.
- Vor einem französischen Bushäuschen soll „SAUF BUS“ an derselben Stelle stehen wie vor dem baugleichen Straßenbahnhalt. In `sauf` tauscht eine Gegenprobe nur das Modell aus. Ohne `cityBusStop` in `HALT` ändert sich die Platzierung in 18 von 20 Fällen. Mit dem zusätzlichen Eintrag bleibt es stehen.

## Lauf 56 · Ortsbau und Tiefenpuffer (#635)

Der frühere Prüfstand brauchte bei Rüttel 1 allein schon 845,7 der erlaubten 900 Sekunden.
Darum läuft die Prüfung ab dem Straßenrand in `ortsbau-stuecke` getrennt von den Wahrzeichen und Häuseransichten.
Beide stehen in der Aufteilung und in der Startreihenfolge. `npm test -- ortsbau` wählt beide aus.
Für die Bodenprüfung berechnet `blick` zunächst nur die Höhe des Sehstrahls, den ganzen Vektor erst bei einer möglichen Doppelfläche.
Bei einer Kamera über dem Boden überspringt es leere Bildpunkte. Kameras auf und unter dem Boden bleiben in der Rechnung.
In 2.250 direkten Vergleichen waren alle Rückgabewerte gleich, darunter 133 Ansichten mit Flimmern und 1.191 mit offenen Flächen im Kern.
Grenzwerte, Kameras, Auflösung und Zeitlimit bleiben gleich.

## Stadtszenen · Kamera beim Bezahlen und bei zweizeiligen Geboten

[#576](https://github.com/Origamihase/racer/issues/576) · [Chicago und schmale Spalten](https://github.com/Origamihase/racer/pull/599#issuecomment-8163195702) · [Hochformat](https://github.com/Origamihase/racer/pull/599#issuecomment-8163575694) · [Chicago vorher und nachher, 640 × 360](https://github.com/Origamihase/racer/tree/2a67157eff9551bfef306962180c0ee5323fc36e/chicago)

- In Chicago blieb neben den Anzeigen zu wenig Platz für beide Köpfe. Vom Nachbartisch kam die Kugellampe vor den Papphut. In engen Fenstern schaut die Kamera jetzt durchs Eckfenster. Auf besonders breiten Monitoren rückt sie näher heran.
- Bei 529 × 240 reicht die Rechnung genau bis zum Info-Feld. Die Kamera teilte durch null und das Spiel dahinter wurde schwarz. Für den Abstand und den Bildwinkel zählt die Spalte jetzt mit mindestens 48 Pixeln. In der Szenenprobe bei 640 × 360 füllen Mini Adam und seine Sachen 1,66 % des Bilds. Die Mindestfläche liegt wieder bei 0,6 %.
- In Königsbrunn reichte ein zweizeiliges Gebot auf einem Handy mit 390 × 844 Pixeln bis y = 304. Die Kamera rückt die Gesichter auf hohen Handys tiefer ins Bild. Die erste Neigung schnitt im Münchner Katzencafé die rote Katze an. Mit der kleineren Neigung bleibt auch sie im Bild.
- Die ergänzten Fenster ergaben vor der Kamerakorrektur 483 Fehler in Chicago und 192 in den übrigen Szenen. Für das Hochformat projizieren beide Prüfstände beim Sprechen die Augen des 3D-Modells ins Bild. Die 43 und 582 Verstöße sind behoben. Sichtkontrolle in Chromium mit Rechnung und Gebotsmeldung.
- [Offen im Querformat](https://github.com/Origamihase/racer/issues/576#issuecomment-8163901894) bleiben enge Preiszeilen und Meldungen vor der Szene auf sehr kleinen Bildschirmen. Die Anzeige selbst bleibt unverändert.

## Lauf 56 · Drei Turmumrisse (#548)

Die Fotos und die Blickrichtungen stehen in [ORTE.md](ORTE.md). Verglichen wurden das Neue Rathaus
vom Maschteich, der Magdeburger Dom vom Domplatz und der Westturm des Mainzer Doms.
`wandflaechen-test` misst den Übergang von der großen Kuppel zur Laterne und ihre beiden Breiten,
den Querschnitt der Glockengeschosse sowie Form und Farbe des Westturms. Jede Prüfung sprach am alten Modell an.
Die flachere Kupferkuppel braucht auch im Fernmodell genug zusammenhängende Dachfläche für den Schnee.
Deshalb beim Ändern der Rundung zusätzlich `steine-test` und für die Sicht von der Straße
`node tools/wahrzeichenblick-test.mjs Hannover,Magdeburg,Mainz` ausführen.

## Lauf 51 · Ansagen, Verkehr und Seesen

[Aufteilung und Reihenfolge](https://github.com/Origamihase/racer/issues/541#issuecomment-8148723447) · [Grenzen für Studio und Anzeige](https://github.com/Origamihase/racer/issues/541#issuecomment-8143130902)

### [#592](https://github.com/Origamihase/racer/pull/592) · Das letzte Wort vor der Gabelung

- Ein spätes Gebot drehte die bereits angesagte Richtung. Als OMI am Kreuz Feuchtwangen/Crailsheim mit der Berichtigung fertig war, lag die Gabelung 42 m hinter dem Wagen.
- Nach dem Gong bestimmt OMI Entfernung und Richtung neu. Passt der ganze Satz nicht mehr, lässt sie bei der Berichtigung den bereits bekannten Namen und die Entfernung weg. Für die Dauer zählt die ausgesprochene Straßennummer. Bei Bedarf reicht „Geradeaus, A67.“ auch auf derselben Autobahn. Der erste Satz bleibt vollständig.
- Mit Verschiebung 5 kam in 36 Streams keine Rücknahme eines noch laufenden falschen Satzes vor. Der Prüfstand führt diese Lage jetzt mit Uhr und Warteschlange gezielt herbei. Bleibt die Route gleich, muss OMI ausreden. Ändert sie sich im Verzögerungsstreifen, müssen Stimme und Untertitel verschwinden. Der Prüfstand hat alle vier absichtlich eingebauten Fehler erkannt.

### [#593](https://github.com/Origamihase/racer/pull/593) · Zeit für OMIs Berichtigung

- Ein Stimmungsbericht konnte genau die Pause belegen, die OMI nach einem späten Gebot zum Berichtigen brauchte. Das Studio verschiebt nur den fälligen Bericht und wählt seinen Text erst später. Einen laufenden Dank lässt es ausreden.
- Das gilt bei offener Auktion, während der Wagen vorwärts fährt und sich die schon angesagte Richtung noch ändern kann, ab acht Sekunden vor der Grenze für die Umplanung. Auch eine ausstehende Berichtigung hat noch Vorrang. „Der Boden ist Lava“ und der Stimmungsbericht prüfen jetzt in der Zielsteuerung dieselbe Gabelung. Der Countdown wartet weiterhin unabhängig von der Auktion und ohne die Acht-Sekunden-Grenze.
- Sechs von 19 gezielten Prüfungen schlugen zuvor fehl. `ansagen` stellt unter anderem den exakten Grenzfall, den Stand, Rückwärtsfahrt, Zuschlag und die vorige Ausfahrt nach. Nach der Entscheidung muss der fällige Satz tatsächlich kommen. `lava` prüft den Countdown vor Hanau.
- Zweimal 300 besonders späte Gebote. Bei der geschätzten Sprechzeit kamen 599 Berichtigungen mit mindestens 3,83 s Rest an. In Łódź lief bei 233 km/h noch der Dank für 111,11 €. Bei einer simulierten Stimme mit 35 % längerer Sprechzeit kamen 598 Berichtigungen an. In 13 Fällen blieben weniger als drei Sekunden. Auch in Lake City war es bei 261 km/h nach der ersten Ansage zu spät für die Korrektur. Keine Messung einer Windows-Stimme.

### [#594](https://github.com/Origamihase/racer/pull/594) · Automatentipp im Studio und am Rand

- In Gifhorn endete der Tipp nach einer Durchsage mit dem Megafon bei 50 km/h erst 20,38 m hinter dem Automaten. Die Rechnung berücksichtigt nun die Aussprache, auch die des Namens. Sie lässt 35 % Zeitreserve und drei Sekunden zum Reagieren. Das Studio schaut vor dem Gong erneut nach. Wenn es knapp wird, kommt die kurze Fassung. Reicht die Zeit auch dafür nicht, entfällt nur die Sprachausgabe samt Gong und Untertitel.
- Wer nach einem Gebot oder einer Verwarnung die Entfernung las, sah noch den Wert vom Einreihen. Bei 612 Anfahrten in Gifhorn, Alsfeld und Borken (Hessen) lagen 348 erste Anzeigen um mehr als fünf Meter daneben. In der neuen Fassung stimmten alle 510 angezeigten Werte auf fünf Meter genau. 42 verspätete Anzeigen entfielen zusätzlich. Bei 30, 40 und 50 km/h kamen weiterhin alle 270 Tipps.
- Beim Einblenden wird die Entfernung einmal neu bestimmt. Unter 25 m entfällt der wartende Tipp. Ein verworfener Tipp verkürzt keine andere Meldung. Beim Vorbeifahren verschwindet nur die Entfernungsangabe. „Taste E“ und „Kein Kleingeld“ haben denselben Schlüssel und müssen stehen bleiben.
- Die erweiterte Rüttel-Probe auf #594 fand zwei Ausfälle nach dem Ladestopp und während einer Mysterybox. Bei Verschiebung 68 wartete das Hupkonzert hinter einer Abstimmung und einem Strafzettel. Es bekommt jetzt Vorrang vor der Abstimmung. Beim dritten Hupen steht der Absender da, die Verwarnung bleibt vorrangig und die Abstimmung lesbar.
- Bei Verschiebung 69 verfiel die Zahl nach drei Sekunden. Eine Mysterybox braucht vier Sekunden. Der Automatentipp darf dank der neuen Messung bis zu sechs Sekunden warten. Dieselbe Grenze von 25 m gilt auch dann. Bei 204 zusätzlichen Anfahrten mit Box waren alle 90 Tipps bei 30 bis 50 km/h da. Die beiden Situationen sind in `hinweise` fest nachgestellt.
- Geprüft in `kaugummi` und `hinweise`, auch im Linksverkehr und bei einer laufenden Wette. Im Browser acht Anfahrten mit und ohne Verwarnung und ein Halt in Borken. Die Angabe bleibt während ihrer Lesezeit stehen. Gasgeben nach Beginn der Sprachausgabe kann die Schätzung nicht vorwegnehmen.

### [#595](https://github.com/Origamihase/racer/pull/595) · Spurwechsel am Baustellenende

[#541](https://github.com/Origamihase/racer/issues/541). Bei 670 Metern öffnet sich die Baustelle links. Ein Lkw durfte schon nach rechts wechseln, sobald seine Mitte dort war. Auf der rechten Spur konnte ihn das Megafon zum Wechsel nach links bewegen, obwohl dort noch bis Meter 712 Baken stehen. Beim Ausschwenken ragt das Heck durch eine der Tafeln. Das war auch bei 10 km/h noch zu sehen, wenn die Mitte des Lkw bereits zwei Meter hinter der letzten rechten Bake lag.

Die Verkehrs-KI liest die letzte rechte Bake einmal aus dem Plan der Szenerie. Sobald das Heck auch den Fuß passiert hat, dürfen die Fahrer wieder von sich aus die Spur wechseln oder einem Megafonruf folgen. Ein früherer Ruf zählt niemanden mit, der in der Gasse bleiben muss. Er löst später auch keinen Wechsel aus. Die Einfahrt, die Baken und der Platz für Mini Adam bleiben gleich.

Die erweiterte Prüfung `bakenabstand` meldete auf 9bae117c beim selbständigen Rechtswechsel 46 cm Überdeckung zwischen Fahrzeugrechteck und Bakenfuß. Sie prüft nun vier Fahrten samt vollständigem Wechsel auf die Nachbarspur nach der Engstelle. Separat im Labor traf in acht von 21 Fällen das 3D-Modell eines Fahrzeugs die senkrechte Tafel, mit der Korrektur in keinem. Diese Messung gilt für die ebene Gerade und die untersuchten Fahrzeuge.

### [#596](https://github.com/Origamihase/racer/pull/596) · Stauwarnung ([#541](https://github.com/Origamihase/racer/issues/541#issuecomment-8146414829))

- Bildete sich hinter einem rollenden Pkw bereits ein neues Stauende, hielt sich der bisher Letzte weiter für den Schlusswagen. In der Lage „quer“ von `verkehrski` mit Verschiebung 11 blieb der Warnblinker in der Mitte in beiden Fahrten zusammen 20,57 Sekunden an.
- `letzter` folgt der zusammenhängenden Schlange auf derselben Spur, bis ein Wagen steht oder mit Warnblinker herankriecht. Auch Mini Adam kann der bisherige oder der neue Schlusswagen sein. Die drei Sekunden Nachlauf und alle Grenzwerte bleiben erhalten.
- Der Test in Teil 4 stellt die Übergabe in beiden Richtungen nach. Ein stehender Wagen auf der Nachbarspur oder jenseits einer größeren Lücke löst sie nicht aus. Auf beiden ursprünglichen Fahrten blieb der Zähler für das Blinken in der Mitte bei null, ebenso der für ein dunkles Stauende. Die 370 Prüfungen mit Verschiebung 11 bestanden.
- Eine zusätzliche Probe mit einem bis drei rollenden Wagen dazwischen ergab in 243 Fällen drei Sekunden Nachlauf. Auf dem alten Stand blinkte der frühere Schlusswagen bei allen 243 Fällen über die vollen sechs Sekunden. Die eigene Grenze für Überschneidungen der Fahrzeuge gehört zu einem separaten Schritt.

### Mit Claude geprüft

- [#588](https://github.com/Origamihase/racer/pull/588) bringt die Trinksäule und den Fußball in Seesen. Ich habe an allen 32 Nähten jeweils ein Dreieck entfernt, verdoppelt oder umgedreht. Die neue Prüfung erkannte alle 96 Fehler. Beide Detailstufen des unveränderten Balls sind geschlossen.
- [#591](https://github.com/Origamihase/racer/pull/591) enthält die Aussprache von „Tieflader“, Namen und Jahreszahlen. Mit der neuen Lautschrift bestehen auch die 47 gezielten Prüfungen der Berichtigung vor einer Ausfahrt. Die Sprechzeiten in diesen Messungen sind Schätzungen. Die Windows-Stimme selbst hat Claude gemessen. Nach meinem Hinweis auf „unser 1103. Stream“ hat Claude auch die Ordnungszahlen und zwei verzierte Namen im selben Satz korrigiert. Alle 267 betroffenen Begrüßungen und alle 800 Jahreszahlen am Satzende zwischen 1100 und 1899 bestehen die Gegenprobe.
- Der strengere Grenzwert im Verkehrslabor und der [Fahrversuch mit dem ausscherenden Lkw](https://github.com/Origamihase/racer/issues/541#issuecomment-8155326590) bleiben getrennt von diesem Lauf.

## Lauf 56 · Häuser vor der Brunneninsel und Mansardengiebel (#532)

Beim Blick aus BrunnenTV auf die erste Häuserzeile vor der Insel fehlten unter anderem in Karlsruhe und Weimar Seitenfenster.
Die Wahl der Fassade erfolgt jetzt nach den Sichtlücken. So bleiben in Düsseldorf und Innsbruck die Fenster auf der anderen Seite bestehen.
An Mansarddächern folgen die senkrechten Giebelflächen dem Material der Wände. Die geneigten Flächen behalten ihren Dachbelag.

`haeuser` prüft die Hausseiten in 427 Orten mit der Ladeposition aus der echten Fahrt und vergleicht die beiden Detailstufen.
Die Mansardenprobe enthält beide Buchhandlungen sowie zwei Großstadthäuser mit einfachem und geknicktem Dachprofil.
Bei Änderungen am Ablauf auch aus der Brunnenkamera zurück auf die Häuser vor dem Platz schauen.

## Lauf 52 · Winter in den Bergen und auf den Dächern

[Aufteilung](https://github.com/Origamihase/racer/issues/541#issuecomment-8148723447) · [Vier Bildpaare aus dem Cockpit](https://github.com/Origamihase/racer/tree/42b15d1a7e7567223f02b635a958b85622a9e376/bergschnee)

### [#580](https://github.com/Origamihase/racer/pull/580) · Bergwiesen und Herrenhausen ([#537](https://github.com/Origamihase/racer/issues/537#issuecomment-8148699730))

- Auf den Bergen war der Waldboden noch grün, obwohl im Tal Schnee lag. Die Bergwiesen und der Waldboden bekommen dieselbe Schneedecke wie die Wiese davor. Wie viel liegen bleibt, hängt von der Temperatur im Ort ab. Steiler Fels und vorhandene Schneefelder behalten ihre Zeichnung. Der Mischwald folgt dem Blattfall der Buchen. Immergrüne bleiben stehen.
- Formhecken in Herrenhausen tragen den Schnee oben. Am 20. Januar waren in den 53 betroffenen Orten alle 54 Berge in beiden Entfernungen erfasst. Die Prüfung aller Bausteine fand außerdem unbedeckte Böschungen am Tunnelportal und auf den Bergen der Modellstadt.
- `bergschnee`, `rasen` und `laub` messen die Flächen und die Schneedecke. Im Juli blieben die Aufnahmen in Berchtesgaden, Grindelwald, Schwangau und Bacharach bytegleich. In Kapstadt herrscht dann Südwinter. Die zehn Wetterlagen an allen 366 Tagen des Schaltjahrs 2028 ergeben dort im Spiel keine Schneedecke. Der Tafelberg hat kein eigenes Höhenwetter.
- In Bacharach stehen am Weg zur Burg je nach Entfernung 98 oder 101 kahle Bäume. Die Auswahl der Standorte ist dieselbe wie bisher. Eine einheitliche Messung des Abstands zum Weg ist als Nacharbeit vorgeschlagen.

### [#581](https://github.com/Origamihase/racer/pull/581) · Turmhauben und Brunnendächer ([#533](https://github.com/Origamihase/racer/issues/533#issuecomment-8148012705))

- Die Kegel mit Ortsfarbe hatten beim Einfärben schon ihren Belag erhalten. Fest gefärbten Hauben, Wassertanks und kleinen Dächern fehlte die Kennung. Am Kochbrunnen in Wiesbaden tragen nun beide Hauben Schnee. Die Rippen und die goldene Kugel bleiben sichtbar.
- An einer Kuppel wechselt die Neigung für die Schneedecke jetzt stetig zwischen den Profilringen. Die Knicke anderer Dächer bleiben erhalten. Die Augsburger Zirbelnuss ist Schmuck und blieb unverändert.
- `steine` misst 47 Fälle am fertigen Haus, am Brunnen und am Silo. Zuvor schlugen 41 fehl. `laub` prüft den Übergang zwischen zwei verschieden steilen Dreiecken an derselben Kante. [Beide Bildpaare](https://github.com/Origamihase/racer/tree/37eb62d813c9208216a5794e99436691ee8b8668/turmhauben) zeigen die Änderung. Ohne Schnee blieben die Bilder bytegleich. Die Farbe der Brandwände bleibt bei #532. Waagerechte Flachdächer bleiben zurückgestellt.

## Lauf 56 · Vor der Ladesäule warten (#541)

Bei einem frühen Halt an der Ortssäule konnte Mini Adam beim automatischen Vorziehen den Vordermann treffen.
Vor dem Start der Szene prüft der Verkehr den Weg bis zur späteren Wagenfront und 50 cm Abstand.
Reicht die Lücke noch nicht, bleibt der Wunsch offen. Erst die Freigabe startet das Manöver.
Bis dahin kann man abbrechen oder wegfahren. Ein inzwischen gewähltes anderes Ladeziel bleibt gespeichert.
Der Hinweis verschwindet auch dann sofort, wenn die Freigabe erst nach der Eingabe im selben Bild kommt.
Beim Wechsel nach R gilt weiter die Prüfung des Rückwegs.

`ladevorlauf` prüft 69 Abläufe einschließlich der schrägen Lkw-Ecke und eines Tastendrucks im letzten Wartebild.
Die Freigabe an der 60-cm-Grenze wird in Wolfsburg mit dem tatsächlich geplanten Vorrollweg verglichen.
Für `ladeabstand` in Hanau fährt der Lkw aus dem Weg, während der Hintermann im Spiel bleibt.
Bei Änderungen der Bildreihenfolge zusätzlich `aktion` prüfen, insbesondere die gemeinsame Taste zum Laden und Abbrechen.

## Lauf 50 · Dachschnee, Markierungen, BrunnenTV und Auffahrt

[Aufteilung](https://github.com/Origamihase/racer/issues/541#issuecomment-8143130902) auf dem Stand von #570. Die Lücke in Chicago gehört weiter zu Ed Debbie’s. Die getrennten Versuche zum Spurwechsel am Baustellenende und zum Warnblinker am Stauende bleiben im Labor.

### [#571](https://github.com/Origamihase/racer/pull/571) · Dächer im Schnee ([#533](https://github.com/Origamihase/racer/issues/533#issuecomment-8132358258))

- Reet und Baumrinde teilten sich dieselbe Kennung. Einige Dächer blieben frei, andere trugen Schnee auf der Unterseite. Die Dachformen kennzeichnen jetzt ihre Oberseite. Auf Kuppeln bleibt nur eine dünne Schicht oben, die steilen Flanken bleiben frei.
- Nach dem Abgleich mit den 18 Schlossfassungen aus #548 haben auch die Mansarden und alle 22 Gauben die Dachkennung. Der flache Stadionring in Mailand hat eine eigene Messung für beide Entfernungen.
- `steine`, `laub` und `licht` prüfen Flächen, Neigung und Beleuchtung. Bei drei Aufnahmen in Potsdam, Mailand und Wiesbaden blieben die Sommerbilder pixelgleich. Der Vergleich prüft diese Ansichten, weitere Orte sind im Geometrietest abgedeckt.

### [#572](https://github.com/Origamihase/racer/pull/572) · Gelbe Mittellinien ([#541](https://github.com/Origamihase/racer/issues/541#issuecomment-8134900711))

- Die gelbe Markierung an Anschlussstellen verwendete ein eigenes Material ohne Dachmaske und reagierte auf Regen anders als die weiße Linie. Beim Ortswechsel übersetzte die Grafikkarte dafür ein weiteres Programm.
- Beide Farben kommen aus `RoadMaterials`. `anschluss`, `dach` und `nachtlicht` prüfen die durchgezogene Doppellinie und die gestrichelte Markierung.
- Von Erlensee nach Fort Worth meldete Chromium für Weiß und Gelb dieselbe Programmnummer 25, zuvor 25 und 139. Bei voller Nässe fällt die Rauheit beider Markierungen von 0,62 auf 0,22. Die Messung belegt das eingesparte Programm. Die Zeitersparnis hängt vom Gerät ab.

### [#573](https://github.com/Origamihase/racer/pull/573) · BrunnenTV beim Zielwechsel ([#541](https://github.com/Origamihase/racer/issues/541#issuecomment-8135056256))

- Wählte ein Gebot den Ort des Halts als neues Ziel, zeigte das Spiel ein Bild zu lange die Tasten E und B an. Ein Druck gilt weiterhin dem gesehenen Bild. Erst nach Geboten und Ereignissen entsteht der nächste Hinweis.
- `brunnen` stellt den Wechsel in Teplice nach. Auf 300 Halten in 115 Orten blieben zuvor zwei Hinweise zu lange stehen, in Stralsund und Teplice. Nach der Änderung starteten alle 198 gewählten Folgen, bei den 102 Rücknahmen blieb kein falscher Hinweis. Auch bei einem im selben Schritt fälligen Gebot gewannen E und B.

### [#574](https://github.com/Origamihase/racer/pull/574) · Auffahrt im Stau ([#541](https://github.com/Origamihase/racer/issues/541#issuecomment-8142792402))

- Am Ende des Zubringers verlor der Wagen die Blinkrichtung, bevor die Logik des Beschleunigungsstreifens griff. Auf Spur 4 bleibt der Blinker bis zum Wechsel gesetzt. Wer am Stauende warnt, darf das weiterhin tun.
- Beim Anfahren schwenkte ein Sattelzug durch die Planke. Die Lkw halten vor dem Stau früher an und planen beim Wechsel die ausschwenkende Ecke ein. `mitverkehr` prüft beide Lkw-Typen und das Blinksignal über den Übergang hinweg.
- Auf acht Fahrten nach Lübeck fielen vorher 71 von 71 Signalen aus, danach keines. Auf ebener Strecke fädelten 1.088 Lkw nach Auflösen des Staus vollständig ein. In weiteren 768 Fällen mit wieder geschlossener Lücke warteten sie und kamen später ohne Rempler hinüber. Auf den letzten Metern künstlich zu schnell eingesetzte Wagen sind davon ausgenommen.

## Lauf 49 · Wahrzeichen und Prüfstände

[Aufteilung](https://github.com/Origamihase/racer/issues/541#issuecomment-8143130902) mit [#565](https://github.com/Origamihase/racer/pull/565), [#566](https://github.com/Origamihase/racer/pull/566) und [#567](https://github.com/Origamihase/racer/pull/567). Die beiden Änderungen aus #541 betreffen nur die Prüfstände.

### Wahrzeichen nach den Fotos ([#548](https://github.com/Origamihase/racer/issues/548))

- Aus dem Wagen waren einige Wahrzeichen kaum am Vorbild zu erkennen. Über den Fenstern fehlten Figuren, Geländer und Uhren. Der erste Entwurf gab allen 18 Schlössern die Farben und den Mittelbau von Mannheim.
- Die Bauteile und die Fotobelege stehen in [ORTE.md](ORTE.md). Beim Schloss wählt der Ort Wand, Einfassung und Dach. Die Uhr sitzt nur in Mannheim. Am Freiburger Münster hat die Südseite zwei Fenster mit einer Figur dazwischen, die Nordseite drei Fenster. In Wiesbaden sitzt das Wappen im Giebelfeld und die Schrift auf dem Fries.
- Auf `63b02027` waren Build, ESLint und sieben Prüfstände grün. Die 54 Pläne der 18 Schlossorte hatten vor und nach der Änderung dieselben 45.091 Einträge. `schilder` und `wandflaechen` bestanden die Rüttel-Probe mit 1, 2 und 3 und 2.450 weitere Durchläufe. [Die ersten Ansichten](https://github.com/Origamihase/racer/tree/19deaf3618ea078e53cd17374edb0746f9c005ad/vorbilder) und [sechs Bilder zur Durchsicht](https://github.com/Origamihase/racer/tree/6a307c1772e8a46cab9ee197c74460c60da22ccd/abgleich) zeigen die Änderungen.
- [Claude hat die Bilder und die Leistung geprüft](https://github.com/Origamihase/racer/issues/548#issuecomment-8143130682). Auf dem Adreno X1-85 bei 1920 × 1080 blieb die Zahl der Zeichenaufrufe gleich. Die Differenz von −0,19 bis +0,21 ms pro Bild lag innerhalb der Messschwankung. Anschließend haben wir in Schwetzingen den Putz im Schatten etwas aufgehellt. Im Abgleich aller 36 Nah- und Fernformen blieben die Dreiecke und die Wandfarben der übrigen 17 Orte gleich.
- Offen bleiben die Silhouetten in Hannover, Magdeburg und Mainz. Eigene Schlossformen gehören zu #535, der Schnee auf den Dächern zu #533.

### Brunnenhalt in Hanau

[Sechs Gegenproben](https://github.com/Origamihase/racer/issues/541#issuecomment-8134675904). Fünf Prüfstände setzten den Halt von Hand, teils ohne Ort. Nun führt `tools/lib/brunnenhalt.mjs` die Fahrt bis kurz vor den Platz in Hanau. Der Wagen fährt über den Zielpunkt. Navi, Ankunft und Gebote reagieren im normalen Ablauf. Auch der absichtlich fehlschlagende Zuhörer erhält sein Ereignis aus der Welt.

Alle sechs absichtlich eingesetzten Fehler fielen erst mit der Korrektur auf. Darunter waren ein gesperrter Rückwärtsgang auf der Anfahrt und eine wirkungslose Ladetaste am Brunnen. Ohne Eingriff waren alle zehn Prüfstände und die Rüttel-Probe mit 1, 2, 3 und 9.356 weiteren Läufen grün. Die Fahrt vor Hanau ist für diese Prüfung abgekürzt.

Beim [Entwurf zu Hanau](https://github.com/Origamihase/racer/pull/566#issuecomment-8144676235) fiel mit Verschiebung 8 der Regenwunsch durch, ebenso auf `9bae117c`. Der fünfte Schauer kam beim Laden von selbst. Als der Wunsch bestätigt wurde, verlangte der Prüfstand Platz für einen weiteren. Jetzt zählt der beobachtete Beginn nach dem Wunsch bis zur Antwort. Blieb es trocken, braucht es weiter einen freien Platz und Regen binnen 20 Sekunden. Mit 8 bestehen alle 9.742 Prüfungen. Die Gegenproben mit verspätetem oder fehlendem Regen, falscher Absage und sechstem Schauer schlagen an. Das Spiel blieb dabei unverändert.

### Ausnahmen in den Prüfständen

[Sechs offene Listen aus Lauf 17](https://github.com/Origamihase/racer/issues/305#issuecomment-8060996645) zu [#541](https://github.com/Origamihase/racer/issues/541). Der Dauerlauf ließ jede wachsende Liste unter den Stammzuschauern durch. Das Fahrtenbuch und die Zuschauer des Abspanns suchte er noch unter alten Namen. Nun gibt es nur zwölf einzelne, wirklich gelesene Pfade. Die sechs Vorräte zu den Spendenbeträgen haben zusammen 54 Sätze. Die Tabelle dafür kann die Grenze von 400 im Spiel gar nicht erreichen. Eine eingesetzte Liste mit 1.200 Einträgen fällt jetzt auch dort auf. Ziel, Ladepark und Abstecher zur Säule kommen auch in einem kurzen Lauf vor der Schlussprüfung dran.

Alle sieben Sonderfälle in `ortsbau` brauchen die Ausnahme noch. Jetzt wird auch dort die Größe gemessen. `baumarten` prüft die Steine und jeden Eintrag für Mittel- und Fernformen. `stream-leck` verlangt pro Ausnahmemuster beim Neustart ein eigenes Feld. In `verkehrski` müssen alle 22 Grenzwerte in den Vergleichen vorkommen. Eine Angabe in einer Fehlermeldung reicht nicht. Wird nur der Vergleich der Notbremsungen durch true ersetzt, blieb der Prüfstand bisher bei 351 von 351 grün. Jetzt meldet er genau den fehlenden Vergleich. Der einzelne Aufruf von Teil 1 bleibt grün.

Bei einem erfundenen Eintrag blieben bisher alle sechs Listen grün. Im Dauerlauf fielen von vier Listen mit 1.200 Einträgen nach einer Minute drei auf, jetzt alle vier. Spiel und Grenzwerte der Verkehrs-KI bleiben gleich.

Die Wiederholung des Neustarts mit Verschiebung 5 verglich ihre beiden Fahrten mit der frischen Fahrt aus Verschiebung 4. Das ergab schon am Start 205 falsche Abweichungen. Im ganzen Prüfstand mit 5 stimmten alle 1.133 Felder und die 952 Meldungen nach beiden Neustarts überein. Jetzt entsteht die Vergleichsfahrt im selben Abschnitt wie die beiden Neustarts. Gegenprobe im Abschnitt ab Zeile 324 mit Verschiebung 4 und Wiederholung ab 5.

Die [Messwerte und Gegenproben](https://github.com/Origamihase/racer/issues/541#issuecomment-8140450880) betreffen die fünf geänderten Prüfstände. Ob sich die zulässige Zahl der Eingriffe im Verkehr auf null setzen lässt, prüfen wir separat.

## Lauf 48 · Baustellenwarnung und Megafon ([#541](https://github.com/Origamihase/racer/issues/541))

- **Baustelle.** Hinter einer Navi-Ansage blieben bei 261 km/h noch 656 m. Beim bisherigen Wortlaut war die Durchsage zu spät fertig. OMI prüft vor und nach dem Gong, wie viel Zeit bis zur Verengung bleibt. Der lange Satz hat Vorrang, bei wenig Zeit folgt „Baustelle! Rechts einordnen.“ Im Linksverkehr wechselt die Seite. Reicht das auch mit der kurzen Fassung nicht, warnt der Rand. Die vorige Stimme spricht zu Ende.
- **Megafon.** Der Ruf konnte ein Auto vor der letzten Ausfahrt in die Sperrfläche lenken, Begleitung und Tieflader trennen und in der Baustellengasse einen Spurwechsel auslösen. Jetzt gelten dort die Regeln der normalen Fahrt. Am Brunnenplatz zählt beim Ausweichen auch die ausschwenkende Ecke. Auf der Auffahrt baut sich der Versatz bis zum Beschleunigungsstreifen ab. Bei Lübeck sprang der Kombi dort vorher 57 cm zur Seite.
- **Gegenproben.** `einfaedeln-test` prüft 300 Kombinationen aus Tempo und Wartezeit samt drei Sekunden zum Einordnen. `verkehrski-test` misst Sperrfläche, Zusammenhalt des Gespanns vor und nach der Ausfahrt, Baustellengasse und freie Fahrt danach. `mitverkehr-test` verfolgt die Ecken des Lkw in Wolfsburg und den Übergang in Lübeck. Der Chat darf nur für einen erfolgreichen Ruf danken.
- **Offen in #541.** Die Ansagen am Kaugummiautomaten und die Haltestellen folgen getrennt.

## Lauf 47 · Kahle Bäume wachsen einzeln, Paare lassen sich in Kurven Platz

Codex hat beide Teile gebaut, [#558](https://github.com/Origamihase/racer/pull/558) und [#550](https://github.com/Origamihase/racer/pull/550). Seine Cloud startete am 27.12. nicht mehr. Deshalb hat Claude sie zusammengeführt, auf dem Laptop des Eigentümers gemessen und durch die CI gebracht.

### Kahle Bäume ([#551](https://github.com/Origamihase/racer/issues/551))

- Michael am 27.12.2026: „Viele kahle Bäume poppen aber recht unsanft auf, wenn sie in den Nahbereich kommen“. Rückte die nächste Reihe in den Nahbereich, kamen alle dünnen Zweige gleichzeitig dazu. Bei der kahlen Buche verdoppelte sich die gedeckte Fläche im oberen Drittel.
- Die Feinform beginnt jetzt mit der Gestalt der nächsten Stufe (`cwZweig` in `wind.js`). Die Zweige wachsen je Baum zwischen 95 und 60 Prozent der Entfernung, bei der die Form wechselt. Der Schatten kommt immer aus derselben Form.
- Aus sechs Richtungen gemessen decken alle Stufen am Wechsel gleich viele Bildpunkte, auf höchstens 3,1 Prozent genau. In den Orten sind es höchstens 4,2 Prozent bei 260 m.
- Im Spiel auf der Autobahn beim Wechsel einer Reihe: Zwei Halte sprangen vorher auf 6.510 und 5.402 Bildpunkten, zusammen deutlich dunkler. Jetzt sind es 3.033 und 1.833, und die Helligkeit bleibt bis auf ein Achtzehntel des früheren Sprungs gleich. Bäume mit Laub liegen bei rund 2.000.
- Laptop des Eigentümers (Adreno X1-85, 1920 × 1080, Stufe hoch, Winter), je Stand drei Läufe im Wechsel über drei Strecken: Median 12,1 / 12,0 / 11,2 ms vorher, 12,2 / 12,0 / 11,3 ms jetzt. Längstes Bild 29,6 ms vorher, 28,0 ms jetzt, an derselben Stelle.
- Die Flimmer-Probe bleibt auf dem Novembertag. Ihre Gegenprobe erkennt im Januar auch auf dem unveränderten Stand zu wenig und braucht dafür eine eigene Eichung.

### Paare auf dem Gehweg ([#541](https://github.com/Origamihase/racer/issues/541))

- Links an der Zürcher Brunneninsel kamen sich zwei Paare bis auf 22,2 cm nahe. Der Gehweg knickt dort ab, quer zur Gehrichtung ist weniger Platz als entlang der Straße. `stadtleben.js` rechnet die Schräge jetzt auch bei der Breite der Gruppen mit. Engste Stelle in 40 Orten jetzt 35,4 cm.
- Die übrigen Punkte in #541 bleiben offen.

## Lauf 46 · Fünf Wahrzeichen und der Gegenverkehr am Ortsschild

[Auftrag und Befunde](https://github.com/Origamihase/racer/issues/305#issuecomment-8119184407) · [Fotos der Vorbilder](ORTE.md#hannover--neues-rathaus) · [Spielbilder vor und nach der Änderung](https://github.com/Origamihase/racer/tree/4ba198e9b9793889131787498ae2ee1a4d325214/wahrzeichen)

### Die fünf Bauten aus [#531](https://github.com/Origamihase/racer/issues/531)

- Beim Ankommen und Losfahren schaut man auch auf schräge Fenster und die kurzen Enden von Gesimsen. Nach dem ersten Vereinfachen fehlten 14 Dreiecke an den Enden. Mit diesen Kanten blieben beim Rückbau sämtliche 13.527 zuvor von den Kameras getroffenen Dreiecke erhalten. Erst danach wurden die Vorderseiten und Seiten umgebaut.
- Hannover zeigt am Maschteich die Balkone der drei Saalfenster und die Uhr unter der Kuppel. Die Portale am Trammplatz liegen auf der verdeckten Seite. Rechts blieb im ersten Entwurf eine glatte Fläche von 137,28 m². Pfeiler zwischen den Fenstern teilen sie auf. Mit 79,04 m² hält der Flügel die Grenze von 90 m² wieder ein.
- In Fulda sind die Figuren über und neben dem Eingang mit ihren Sockeln verbunden. Bei der Durchsicht sind die kleinen Öffnungen unter den Uhren aufgefallen. Das Foto zeigt je drei. Sie haben jetzt eine helle Einfassung und eine breitere Sohlbank. Der erste Entwurf mit zwei Öffnungen pro Turm fiel durch die neue Prüfung. In beiden Formen treffen jetzt zusammen 60 Strahlen auf die dunklen Mitten und die vier Kanten. Unter den Gesimsen in Fulda und Hannover schließen die Ringe jetzt auch von unten. In Bremen stehen acht Figuren vor der Marktseite, die Köpfe sitzen auf den Schultern. Die hohen Fenster tragen Sprossen, über den Arkaden läuft ein Fries.
- Am Hamburger Michel hat das Seitenportal zwei Türflügel und ein Oberlicht. Hinter dem Haupteingang im Westen liegt der Turm. Die Figur darüber hat Flügel und Kreuzstab. Beim ersten Entwurf ragte der Sockel 12,5 cm über die Grenze des Baukastens. Der Vorsprung ist um ein Zehntel gekürzt. In Wiesbaden liegen fünf Stufen vor dem Podest. Das Geländer behält auch aus der Ferne eine Stütze.
- Gegenüber `8ecd8b19` sparen die fünf Bauten zusammen 685 Dreiecke in der Nähe und 584 in der Ferne. Die Obergrenzen gelten einzeln für jedes Gebäude und jede der beiden Formen. Die Maße im Ortsplan bleiben gleich.

| Bauwerk | Nah vorher | Nah jetzt | Fern vorher | Fern jetzt |
| --- | ---: | ---: | ---: | ---: |
| Neues Rathaus Hannover | 6.156 | 6.156 | 2.279 | 2.170 |
| Hamburger Michel | 5.556 | 4.936 | 1.682 | 1.324 |
| Dom in Fulda | 5.722 | 5.699 | 3.116 | 3.065 |
| Rathaus in Bremen | 2.902 | 2.896 | 1.259 | 1.259 |
| Kurhaus Wiesbaden | 2.601 | 2.565 | 909 | 843 |

- Die neuen Messungen in `wandflaechen` schlugen am alten Stand an. 56 Strahlen in Hannover und 40 in Fulda liefen von unten ins Leere. In Wiesbaden verfehlten alle 30 Messungen der Stufentiefe und alle 24 Messungen an der Brüstung der Fernform das Ziel. Die Stufen sind nun im Spiel rund 26 cm tief. Die Prüfung kontrolliert auch die Figuren und den Schmuck auf der verdeckten Wand.
- 30 Bildpaare aus dem Spiel, je Ort Cockpit, Drohne und Kamerafahrt im Abspann am 26. Juli um 12 und 22 Uhr. Der Kamerastand stimmt je Paar überein. In Hannover sind in der Nahansicht zwei der drei Balkone zu sehen. Am Michel zeigt die Nahansicht das Querhaus. Bei der Anfahrt sieht man den Erzengel links über dem Westportal. Bei der zusätzlichen Messung aus 640 Blickrichtungen gab es keine neue Öffnung. Ein Blick von hinten trifft wie bisher die Rückseite der flachen Fahne am Michel. Ohne die beiden Dreiecke der Fahne verschwindet dieser Messwert.
- Build, ESLint, unveränderte Maße aller 486 Wahrzeichen und die Rüttel-Probe mit drei Verschiebungen und 1.061 zusätzlichen Läufen für `wandflaechen` sind grün. Dazu kommen die Prüfstände für den Baukasten und die Ortsbilder. Die Rüttel-Probe für das gesamte Spiel läuft im gemeinsamen PR.

### [#546](https://github.com/Origamihase/racer/pull/546) · Gegenverkehr in [#541](https://github.com/Origamihase/racer/issues/541)

- Ein Wagen bremst weiter vorausschauend, bestimmt seine Spur aber am erreichten Standort. Vor und hinter dem Spieler zählt das dortige Straßenprofil. So wartet er bei 8,5 cm Luft und fährt bei 13,2 cm vorbei. Er braucht 10 cm.
- Sieben Fehler in der Gegenprobe. Mit der Änderung sind alle 125 Prüfungen in `gegenverkehr` grün, auch beim Anhalten am Ortsschild in Teplice mit 30, 60 und 120 Bildern je Sekunde. Bei 2.005 Fahrversuchen über 401 Startorte sank die Zahl der seitlichen Abweichungen von 1.604 auf null und die der falschen Halteentscheidungen von 401 auf null. Keine Zusammenstöße.
- Build, ESLint, 14 Prüfstände sowie die Rüttel-Probe mit drei Verschiebungen und 915 zusätzlichen Läufen sind grün. Im gemeinsamen Stand blieb das Ergebnis der 2.005 Fahrversuche gleich. Die Fußgänger an schrägen Bordsteinen bekommen danach eine eigene Korrektur. Die übrigen Punkte in #541 bleiben offen.

Danach kommen vor weiteren Umbauten die beiden [Listen der sichtbaren und verdeckten Wände](https://github.com/Origamihase/racer/issues/532). Die Schneedecke auf Kupfer- und Blechdächern wird getrennt geprüft.

## Lauf 45 · Fünf historische Bauten und die Elbphilharmonie

[Auftrag und Durchsicht](https://github.com/Origamihase/racer/issues/305#issuecomment-8115465584) · [Fotos der Vorbilder](ORTE.md#magdeburg--dom-st-mauritius-und-katharina) · [Spielbilder vor und nach der Änderung](https://github.com/Origamihase/racer/tree/b4065b0b8c22b5606ede56d51f9b731c17bb3509/wahrzeichen)

- Am Magdeburger Dom übersprang die Schleife die erste gerade Seite des Chors. An beiden Seiten trifft der Prüfstrahl jetzt zuerst auf Glas. Die obere Fensterreihe bleibt über den Seitenschiffen auch aus der Ferne sichtbar.
- Das Freiburger Münster hat eine Fensterrose am Querhaus, Pfeiler am Chor und Fenster in den beiden kleinen Türmen. Oben auf dem großen Turm deckt ein gemeinsames Gesims die Wand und die Eckpfeiler ab. Zuvor lagen die Deckflächen auf gleicher Höhe.
- In Mainz endete das Langhaus zu früh. Durch den Spalt am westlichen Querhaus trafen in beiden Detailstufen je vier der 21 Prüfstrahlen auf kein Dach. Das Langhaus reicht jetzt bis zum Querhaus. An der Münchner Frauenkirche folgen vier Dachflächen dem Chor bis zum First. Der Blick von unten durch das Dach ist auf beiden Seiten geschlossen.
- Das Schloss in Mannheim und 17 weiteren Orten trägt jetzt auch Fenster an beiden freien Stirnseiten der Eckpavillons. Helle Bänder gliedern die Geschosse. Die Wand hinter dem Dach bleibt schlicht und geschlossen.
- An der Elbphilharmonie hatten Ostseite und Westspitze weder Luken noch Glasfelder. Sie folgen nun den jeweiligen Kanten von Speicher und Krone. Die rückwärtige Glaswand behält die grobe Teilung, die Luken bleiben auf die drei vom Weg aus erkennbaren Seiten beschränkt. Der Bau hat 3.208 Dreiecke nah und 746 fern.
- [Sichtprobe für die Rückseiten](https://github.com/Origamihase/racer/issues/305#issuecomment-8116875235) beim Ankommen und Losfahren in allen 23 Orten. Gegenüber dem ersten Entwurf entfallen hinten an den sechs Bauten zusammen 2.996 Dreiecke in der Nähe und 740 in der Ferne. Die schräg sichtbaren Chorfenster bleiben. Die Maße aller 486 Wahrzeichen haben sich beim Neuberechnen bestätigt.
- Die größte glatte Fläche vorn und an den beiden Seiten in der Nahform sinkt laut `wandflaechen` in Magdeburg von 305 auf 231 m², in Freiburg von 492 auf 168 m², in Mainz von 590 auf 206 m², in München von 486 auf 157 m² und beim Schloss von 460 auf 270 m². Die Prüfung kontrolliert auch die Dichte der Dächer, das Chorfenster und die Obergrenzen für verdeckten Schmuck. Auf dem alten Stand und dem ersten Entwurf schlägt sie an.
- [Nachprüfung der Anschlüsse](https://github.com/Origamihase/racer/issues/305#issuecomment-8118456131) nach dem ersten PR-Stand. In Magdeburg saßen zwei Steinbänder 1,7 cm vor der Wand. Die Bänder schließen jetzt an, die Vorderkante bleibt an derselben Stelle. In Freiburg lag der Deckel der beiden Hahnentürme auf dem kleineren Achteck. Die Fläche schließt jetzt den überstehenden Helm von unten ab. Die vier seitlichen und 32 aufwärts gerichteten Prüfstrahlen verfehlten vorher den Anschluss und treffen ihn jetzt. Im Vergleich aller 992 Formen ändern sich nur die beiden Detailstufen dieser zwei Gebäude, überall bei gleicher Zahl der Dreiecke und Netze.
- Am ersten PR-Stand `b7f5ba67` waren Build, ESLint, Textregeln, 195 Kontrollen des CI-Ablaufs sowie 19 und 12 betroffene Prüfstände grün. Dort bestand die Rüttel-Probe für `wandflaechen` mit den drei Verschiebungen und 944 weiteren Läufen in sechs Abschnitten. `koplanar` bestand regulär und mit drei Verschiebungen. Nach der Korrektur werden alle Prüfungen wiederholt.
- Je Ort vier Bildpaare aus den Spielkameras, Cockpit und mitfahrende Drohne am 26. Juli um 12 und 22 Uhr. Der Bildausschnitt bleibt beim Wechsel vom bisherigen Stand zum Entwurf gleich. In der Einzelprüfung am Mannheimer Schloss stimmen beide Cockpitbilder nach dem Rückbau der Zierstreifen mit dem ersten Entwurf aufs Pixel überein. In der Drohnenansicht ändern sich 67 bzw. 58 Bildpunkte an Außenkante und Boden.
- Die [Zeitmessung](https://github.com/Origamihase/racer/issues/305#issuecomment-8117603141) lief vor der Anschlusskorrektur mit Chromium 159 und SwiftShader bei 640 × 360 und Grafikstufe Hoch. 16 Messpaare je Ort, je zwei Bilder pro Stand, achtmal je Stand zuerst, ohne andere Prüfstände auf der Maschine. Bei identischen Zeichenaufrufen sowie gleicher Zahl der Geometrien und Texturen lag die Bildzeit im Vergleich zu 9e50bed1 in Magdeburg bei −0,10 % und in Potsdam bei +1,06 %. Über alle elf Orte reichte die Änderung von −1,18 % (Freiburg) bis +1,99 % (Darmstadt). Das ist eine Stichprobe im Software-Renderer. Am unveränderten Ladepark schwankte schon der Vergleich der beiden Browserseiten von +5,60 % auf −0,65 %.
- Getrennt bleiben die [fünf früheren Bauten](https://github.com/Origamihase/racer/issues/305#issuecomment-8116452494), die [beiden Wandlisten](https://github.com/Origamihase/racer/issues/305#issuecomment-8116517479) und die Schneedecke auf Kupfer- und Blechdächern.

## Lauf 44 · Dom in Fulda, Kurhaus Wiesbaden, Bremer Rathaus und Hamburger Michel

[Auftrag und Reihenfolge](https://github.com/Origamihase/racer/issues/305#issuecomment-8101450644) · [Fotos der Vorbilder](ORTE.md#fulda--dom-st-salvator) · [Spielbilder vor und nach der Änderung](https://github.com/Origamihase/racer/tree/49a32af3ef5cf57380139e2a41bcc5a353efb9d2/wahrzeichen)

- Am Fuldaer Dom waren die Seitenwände fast leer. Am Langhaus liegen die Fenster jetzt zwischen vorspringenden Wandstreifen, am Querhaus zwei Bogenfenster übereinander. Die größte glatte Fläche an der Seite schrumpft in der Nahansicht von 445,44 auf 88,32 m².
- Das Kurhaus zeigt die große Rundung hinter den sechs Säulen, den Eingang zum Park mit farbigem Glas und das Fensterband an den Seiten. Die Flügel enden vor den Eckpavillons. Zuvor lagen die Steinflächen dort übereinander.
- An den Schmalseiten des Bremer Rathauses sitzen Spitzbogenfenster über dem Portal. Das Dach fällt an den Enden ab. Die Rückwand zum Neuen Rathaus bleibt geschlossen. Am Michel gliedern helle Wandstreifen und Bogenfenster das Kirchenschiff. Am Turm sind jetzt Eingang und Fenster zu sehen.
- Wo sich Sprossen, Zeiger oder die Balken der Kreuze schneiden, lag jeweils eine Fläche genau über einer anderen. Die Einzelproben in `wandflaechen` melden vorher bei den Sprossen 49 cm² und bei den Uhrzeigern 44 cm², am Turmkreuz in beiden Formen je 625 cm². Jetzt ist jede dieser Flächen null. Die Probe erfasst auch identische Farben.
- Je vier Blickrichtungen ergeben 40 Ansichten von fünf Gebäuden in Nah- und Fernform einschließlich Hannover. Keine doppelte sichtbare Fläche im Messraster. Die Probe begrenzt die größte ungegliederte Wand und prüft beim Michel das Langhaus zusätzlich ohne den Turm oberhalb der Traufe. Alle 486 Angaben in `landmark-dims.js` stimmen nach dem Neubau überein.
- Die gemeinsamen Bauteile erscheinen auch an anderen Häusern. Von 6.552 weiteren Formen verschieben sich bei 255 einzelne Punkte um höchstens 1,08 cm. Die übrigen Attribute und die Anzahl der Punkte stimmen überein.
- Zeit pro Bild vor der letzten Dachkorrektur in Fulda, gemessen im Labor mit Chromium und SwiftShader bei sonst gleichem Spiel. Je Ort und Fassung 16 Bilder paarweise in wechselnder Reihenfolge. Fulda −1,85 %, Wiesbaden −1,48 %, Bremen −0,58 %, Hamburg +1,33 %. Die Streuung ist jeweils größer als der Unterschied. Das ist keine Messung auf dem Windows-Notebook des Eigentümers. Gleiche Anzahl geladener Geometrien und Texturen, höchstens 0,30 % mehr Dreiecke und keine zusätzlichen Zeichenaufrufe.
- Im [ersten CI-Lauf](https://github.com/Origamihase/racer/actions/runs/52065017791/job/160986538937) meldete `koplanar` 80,8 m Wandkante in den Dächern der Fuldaer Seitenschiffe. Die Flächenprobe allein erkennt das nicht. Die Oberkante des Gesimses und der schräge Abschluss der Stirnwand liegen nun innerhalb einer Dachplatte. In beiden Formen sinkt der Wert von 80,79 m auf 0 m. Die Platte kostet je Seite zehn zusätzliche Dreiecke.
- Am hinteren Giebel schimmerte eine helle Punktreihe auf der Dachkante. Die getrennte Giebelwand ragte 9 cm über das Dach hinaus. Jetzt erzeugt das Satteldach beide Giebel. Von der Chorseite her treffen acht Messstrahlen in Nah- und Fernform die Dachkante 9 cm vor der Wand. Die Gegenprobe in `wandflaechen` schlägt mit dem alten Giebel in beiden Formen an.
- Nach den Dachkorrekturen sind Build, Lint, Regeln, CI-Ablauf und 32 lokale Prüfstände grün. `koplanar` prüft 6.455 Bausteine und blieb auch bei allen drei Verschiebungen grün. `wandflaechen` lief mit denselben Verschiebungen und in 745 weiteren Durchläufen fehlerfrei.
- 16 Bildpaare im Juli mit denselben Ortsdaten und Kamerapositionen geprüft, je Ort aus dem Wagen und von oben bei Tag und bei Nacht. Alle vier Bilder für Fulda nach der Korrektur neu verglichen. In `flimmern` aus `tools/lib/ebenen.mjs` mit jeweils zwölf Richtungen auf vier Höhen meldet Fulda vorher bis zu 2.204,6 rechnerische Bildpunkte pro Ansicht. Jetzt sind es bei allen acht Formen null.
- Für den nächsten Lauf bleiben die weiteren Dome und `schloss` aus dem Auftrag offen.

## Lauf 43 · Räder bei einem Frontalunfall und am Stauende

[Auftrag](https://github.com/Origamihase/racer/issues/305#issuecomment-8101450644) zur unabhängigen Prüfung der Verkehrs-KI.

- [Radweg des zweiten Wagens](https://github.com/Origamihase/racer/issues/305#issuecomment-8100424499). Bei einem Frontalunfall stand der nächste Wagen nach der Abstandskorrektur schon richtig. Seine Räder zählten noch die verhinderte Fahrt. `Gegenverkehr.netz` berichtigt den Weg um dieselbe Strecke mit der Neigung aus dem laufenden Schritt. Bei 60 Hz zuvor bis 15,27 cm Unterschied in Lage F, jetzt unter 0,00000001 m. In 60 Fahrten mit drei Fahrzeugen änderten sich Ort, Tempo und Beschleunigung des dritten Wagens in keinem Bild. `c.acc`, Abstand, Spurwahl und Bremsen bleiben unverändert.
- [Rückfedern](https://github.com/Origamihase/racer/issues/305#issuecomment-8101250006). Die nahe Form erhält ihre Position in eigener Fahrtrichtung. Die Winkelbegrenzung gilt in beiden Richtungen. In zwölf Anfahrten mit 30, 60 und 120 Hz vorher 215 falsche Drehungen in 215 Bildern beim Zurückfedern, jetzt null. Dazu 3.541 Bilder vorwärts und 4.648 im Stand. Je 46 Schritte mit Kompaktem und Lkw bei eigener Richtung, Gegenverkehr auf der Autobahn und Gegenverkehr auf der Landstraße. Die Winkel bleiben im Bereich zwischen zwei Speichen.
- [Nachprüfung am Stauende](https://github.com/Origamihase/racer/issues/305#issuecomment-8101821736). Bei der Rückkehr zur Nahform holten die Räder den Weg seit dem letzten Nahbild nach. Beim Einholen eines stehenden Wagens waren das beim Kompakten 21,6°, beim Lkw 10,8°. Die anderen Formen merken sich jetzt die Position. Alle zwölf Anfahrten mit 36 km/h und zwei Brennweiten ohne Sprung. Zusätzlich 96 Wechsel bei Stillstand und vier Zentimetern Fahrt vorwärts und rückwärts.
- Zusätzlich alle zwölf Fahrzeugtypen mit ihren richtigen Fahrzeugnetzen über beide Entfernungsstufen und zurück geführt. Jeweils Mitverkehr, Gegenverkehr auf Autobahn und Landstraße, drei Zoomstufen, drei Streckenpositionen, erster Einsatz nah und fern, dann Stillstand und Vorwärts- und Rückwärtsfahrt. In den 156.168 gezielten Prüfschritten (davon 47.304 im Stand) vorher 23.652 abweichende Drehungen, nachher keine.
- Im Labor 576 Frontalunfälle mit je drei Wagen über je zwölf Sekunden bei 20, 30, 60 und 120 Hz sowie mit zwei wechselnden Schrittfolgen. 418 Abweichungen zwischen Reifenweg und Fahrtstrecke von bis zu 37,02 cm vor der Änderung, danach keine über 0,00000001 m. Die verglichenen Fahrwerte blieben in allen 1.126.944 Fahrzeugzuständen gleich, ebenso die Unfallereignisse. Kleinster Abstand zwischen den Fahrzeugen des Gegenverkehrs 50 cm.
- An acht Brunnenplätzen 4.032 Anfahrten mit je drei Wagen bei 20, 30, 60 und 120 Hz. Kein Wagen berührte den stehenden Tesla, alle Kolonnen kamen nach dem Freigeben der Spur vorbei. In 1.120 zusätzlichen Bremsversuchen mit engem Abstand lagen 12.893 der 13.841 falschen Radwege in der Schräge des Bogens. Danach keine Abweichung über 0,00000001 m. Die verglichenen Endpositionen und Geschwindigkeiten blieben in beiden Versuchen gleich.
- Die Prüffälle aus den Läufen 40 bis 43 stehen jetzt zusammen in [der gemeinsamen Liste](../tools/PRUEFEN.md#fehlerarten-und-ihre-prüfung).
- Nach #525 in Eisenach, Hannover und Erlensee je zweimal 48 Sekunden gefahren (Startwerte 17 und 71, 30 Hz, Zoom 1 und 1,55). In 208.610 Fahrzeugzuständen stimmten Positionen, Geschwindigkeiten, Fahrentscheidungen und Ereignisse vor und nach der Änderung überein. Alle drei Versuche mit Fahrzeugkolonnen und der Wechsel der Entfernungsstufen lieferten auf diesem Stand dieselben Ergebnisse wie im Labor.
- Auf dem Zweig Build, Lint, 317 Regelprüfungen, 195 Prüfungen des CI-Ablaufs, zwölf fachliche und fünf übergreifende Prüfstände grün. `fernverkehr` und `verkehrski` liefen auch mit allen drei Verschiebungen und den 2.231 zusätzlichen Läufen über 13 Abschnitte fehlerfrei.

## Lauf 42 · Beim Aussuchen am Tresen

[Auftrag nach #521](https://github.com/Origamihase/racer/issues/305#issuecomment-8106512857), [Bildpaare aus Bochum und Miami](https://github.com/Origamihase/racer/tree/4d6d524016b8e910e8807afc8cb54ec12790f153/tresen) und [Durchsicht](https://github.com/Origamihase/racer/issues/305#issuecomment-8108325423).

- Bei 1.280 × 720 fehlte ein Teil der Auslage. Auf kurzen Handys standen Navi und Pause vor Gesicht oder Ware. Die Kamera zeigt im Querformat einen größeren Ausschnitt. Hochkant berücksichtigt sie auch die Tiefe der Ware und geht höchstens 28 cm zurück. Weiter hinten gerät in Innsbruck die Hütte vor die Lose. Die Mitten schmaler Waren liegen jetzt mindestens 20 cm auseinander.
- Auf kurzen Geräten mit der Tafel unten verschwindet das Navi während der Auswahl. Die Meldung bleibt. Die Kamera am Kaugummiautomaten bleibt unverändert. Bei einem langen Betrag bricht „Guthaben“ im Infofeld um. Auf 320 × 553 und 320 × 568 ragte es bei 208.871,29 € vorher in den Chat.
- Beim Kaugummiautomaten drückte der neue Umbruch eine dreizeilige Wettmeldung im ersten Entwurf in 103 von 272 Ergebnisbildern vor Mini Adams Augen. Die kürzeren Abstände und die 14 Pixel großen Zahlen gelten auf schmalen Geräten bis 480 × 750 beim Automaten und beim Einkauf mit der Tafel unten. Im angehaltenen Spiel muss der Klicktest nach dem Öffnen das erste Bild mit der neuen Höhe abwarten. Sonst misst er noch die Position aus der Fahrt. Ohne manuelles Ausrichten durch den Test blieben bei 208.871,29 € alle 272 Bilder frei (17 Wetten in vier Größen mit jeweils vier Ergebnisbildern).
- `marktkauf` und `platzladen-orte` prüfen an jedem Parkplatz die drei breitesten, die drei schmalsten und drei vom Spiel ausgeloste Waren in 14 Fenstergrößen. Sie prüfen das erste Bild, dann jede Markierung bei beiden Drehrichtungen. Der längere Marktprüfstand läuft in der Liste früher an. Die Liste enthält dieselben Prüfstände wie vorher.
- Zusätzlich in 401.544 Ansichten über 78 Formate keinen Kontakt der Ware mit Tafel oder Pause gefunden. Bei 1.776 Vergleichen waren die Kameramatrizen in den unveränderten Ansichten und den freigegebenen Bildern gleich. In Chromium auf 17 Größen die richtige Ware angetippt und die Rückkehr des Navis geprüft. In Bochum kostete das Schild einmal 4,20 €, in Miami das Baumgetränk einmal 4,50 €. Den Umbruch auch in Firefox und WebKit mit wechselnden Beträgen und Gutschriften geprüft.
- Beim ersten Lauf der Rüttel-Probe schlugen zwei einzelne Abschnitte von `jahreszeit` bei den Verschiebungen 5, 6 und 7 an. Im vollständigen Prüfstand waren sie grün. Jetzt beginnen die Vergleiche der fünf Einstellungen und der Hüttendächer jeweils mit einem frischen Ausgangszustand. Beide Abschnitte auch einzeln mit 4 bis 7 grün.
- Build, Lint, 317 Regelprüfungen, 195 Prüfungen des CI-Ablaufs sowie neun betroffene und zehn weitere Prüfstände grün. Nach der Korrektur des Jahreszeitentests die Rüttel-Probe für alle neun wiederholt. Drei Runden und 9.175 weitere Läufe über 49 Abschnitte ohne Fehlalarm.

Die Prüffälle stehen seit Lauf 43 in [der gemeinsamen Liste](../tools/PRUEFEN.md#fehlerarten-und-ihre-prüfung).

## Lauf 41 · Ferne Geometrien in mehreren Bildern laden

[Erste Messung](https://github.com/Origamihase/racer/issues/305#issuecomment-8088870560) und [Auftrag](https://github.com/Origamihase/racer/issues/305#issuecomment-8091389719).

- Das Spiel verteilt den Aufbau der Landschaft auf mehrere Schritte. Beim ersten Zeichnen musste der Renderer trotzdem viele neue Geometrien gleichzeitig übernehmen. Jetzt dürfen Netze in mehr als 1.500 m Entfernung kurz warten. Die Ortstafel erscheint sofort. Ab dem nächsten Bild kommen aus der Warteschlange bis zu drei Netze und eine Textur pro Bild dazu. Spiegel, Schatten und mehrere Rechenschritte im selben Bild zählen dafür zusammen nur einmal.
- [Die drei Ausfahrtbaken](https://github.com/Origamihase/racer/issues/305#issuecomment-8100903238) stehen bis zu 300 m vor der Ausfahrt. Mit dem Abstand zur Ausfahrt fehlte im Versuch die vorderste Bake im Nahbereich. Jetzt zählt ihr eigener Abstand. Die drei Streifenbilder werden bereits beim Start geladen. Bei der Einfahrt zählt der Anfang der Leitplanke.
- Ein nahes Vorkommen derselben Art hat sofort Vorrang. Beim Start, bei Sprüngen und in festen Prüfbildern steht die ganze Welt bereit. Beim Abbau und Zurücksetzen kommen alle Sicht- und Schattenschichten zurück.
- Im Labor auf der Strecke Eisenach–Erfurt von 1.790 bis 2.061 m, Keim 17, 26. Dezember mittags, Grafik Hoch, 1.920 × 1.080, 130 km/h und je 449 Bilder nach dem Startbild. Der höchste Zugang an Geometrien je Bild fällt von 23 auf 4. Bei 1.950,04 m kommen drei Geometrien und eine Textur, weitere 25 Netze folgen über die nächsten 5,41 m. Zum Schluss in beiden Fällen 305 Geometrien und 105 Texturen. Gemessen wurden die Anmeldungen beim Renderer mit abgeschalteter Zeichnung. Die Bildrate auf dem Notebook bleibt zu prüfen.
- In einem getrennten Bildvergleich mit Zeichnung bei 1.950,31 m alle 25 wartenden Netze ein- und ausgeblendet. In 960 × 540 vorn zwei verschiedene Pixel am linken Waldrand. Rückblick und Spiegel blieben gleich. Sechs Fahrten zu je 12,5 km mit Prüfung der Gruppen bis zu den äußersten Punkten, der nächste wartende Punkt lag 1.576 m entfernt. Weitere 18 Fahrten mit 8, 17 und 24 m Fortschritt pro Bild ergaben bei 31.334 geprüften Instanzen mindestens 1.507,84 m.
- [Mit Hannover und allen Stadthäusern](https://github.com/Origamihase/racer/issues/305#issuecomment-8104128250) auf dem Stand von [#522](https://github.com/Origamihase/racer/pull/522) denselben Sichtvergleich bei 1.950,31 m in 1.920 × 1.080 um 10 und 22 Uhr wiederholt. Vorn jeweils genau zwei verschiedene Pixel (x = 49 und 51, y = 412). Beim Blick zurück waren alle Pixel gleich. Auch die Wiederholung im selben Zustand war jeweils bildgleich.
- Dieselbe Ausfahrt mit vollständiger Zeichnung in Chromium bei 640 × 360 und Grafik Hoch, je 30 gleich positionierte Bilder von 1.943,69 m bis 1.961,14 m. Nach dem ersten Bild kamen bei 1.950,31 m bisher in einem Bild 24 Geometrien und vier Texturen hinzu, jetzt vier und eine. Bei 1.955,72 m war die Warteschlange leer. Jeweils 287 Geometrien und 105 Texturen am Ende, kein WebGL-Fehler.
- Zusätzlich dieselben sechs Strecken je 25 km in Schritten von 16, 22, 24 und 25 m. Bei 31.600 Prüfungen der wartenden Teile von Gruppen (ohne die getrennt geprüften Instanzen am Rand) lag der nächste Punkt auf der Rampe bei Celle in 1.504,965 m Entfernung.
- `raten` prüft die Freigabe mit geteilten Texturen, verdeckten Gruppen, nahen und fernen Instanzen derselben Art, Abbau, Sprüngen und Baken. `schattenbild` prüft die Reihenfolge vor allen Kameras.
- Bei Wiederholungen der Regenprobe blieb das Netz für die Spiegelungen an der Szene. Die Prüfung verlor aber ihre Liste. Sie behält die Liste nun für dieselbe Szene und prüft, dass beim Regen genau ein Netz da ist. Mit den Verschiebungen 5, 6 und 7 war die Probe zuvor rot. Danach liefen beide Abschnitte je 300-mal fehlerfrei.
- Auf dem Zweig Build, Lint, 317 Regelprüfungen, 16 fachliche und fünf übergreifende Prüfstände grün. Beide geänderten Prüfstände liefen auch mit allen drei Verschiebungen und den 2.743 zusätzlichen Läufen über 12 Abschnitte fehlerfrei.

Die Prüffälle stehen seit Lauf 43 in [der gemeinsamen Liste](../tools/PRUEFEN.md#fehlerarten-und-ihre-prüfung).

## Lauf 40 · Neues Rathaus in Hannover und freie Hauswände

Für #474 nach #520. [Auftrag und Gebäudeliste](https://github.com/Origamihase/racer/issues/305#issuecomment-8097241765), [zehn Bildpaare bei Tag und Nacht](https://github.com/Origamihase/racer/tree/01ac5dc55f7df40f6a84e95a476afb8265bc012a/hannover).

- Am Maschteich stand die Eingangsseite des Neuen Rathauses. Die drei Portale zeigen jetzt nach Norden. Auf der Südseite stehen die drei hohen Giebel. Sockel, Hochparterre, Rundbogenfenster, Gesimse, zurückgesetzte Flügel und Dachgauben nach den Bildern und dem Rundgang der Stadt, Quellen in `plan/ORTE.md`. Auf vier Seiten der Nahform höchstens 87 m² glatte Wand, keine doppelte Fläche im 20-cm-Raster. 6.156 Dreiecke nah, 2.279 fern. Die Fernform behält die Gliederung und die Natursteinquader.
- Auf der Fahrt zum Platz bei 90 bis 118 m sieht man die Häuser hinter der Sichtlücke. Dort haben die Wohnblöcke und Büros Rahmen, Treppenhaus und Seitenfenster, Wohnblöcke auch Balkone. Die erste freie Stirnwand erhält die Platzfassade. Wo ein hohes Stadthaus direkt an das Ende der niedrigen Zeile stößt, beginnt das Treppenhaus oberhalb von 18 m. Scheibenhochhäuser haben schmale Fensterbänder an beiden Enden. In Liverpool, Los Angeles, Portland und Stuttgart änderten sich in der ersten Fassung beim Wechsel der Detailstufe die beleuchteten Fenster. Sie sind jetzt gleich.
- [Zwei ältere Überlagerungen](https://github.com/Origamihase/racer/issues/305#issuecomment-8100634450) in `stadthaus.js`. Die Oberkante des Gurtgesimses lag in der ersten Balkonplatte, die Rückwand des Giebels in der Dachkante. Das Gesims endet zwei Zentimeter tiefer und die Rückwand sitzt drei Zentimeter im Dach. Sechs neue Ansichten in `grossstadt-test` vorher rot, jetzt grün. Im getrennten Versuch über 922 Nah- und Fernformen mit je 64 Blicken keine überlappenden Farbflächen mehr. In 312 Vergleichen der Giebel mit sechs Sonnenrichtungen fiel kein zusätzliches Licht durchs Haus.
- Alle 427 Orte als Start und bei der Durchfahrt verglichen. Die Gebäudezahl blieb in allen 854 Plänen gleich. Für Häuser und Wahrzeichen höchstens 1,32 % mehr Dreiecke in der Nähe (Hannover) und 1,56 % mehr in der Ferne (Hamburg).
- Bei der Rüttel-Probe verglich der Abschnitt über die Stadtbilder ab dem zweiten Aufruf jede Stadt mit sich selbst. Die Tabelle entsteht jetzt im Abschnitt neu. Mit identischem Stadtbild für Amman und Amsterdam schlägt die Prüfung weiterhin an.
- Im Entwurf der Treppenhäuser liefen sechs Aluminiumleisten genau durch die Mitte der Fensterbänder. Die vorhandene Fassadenprüfung fand sie in 19,90 m, 44,40 m und 68,90 m Höhe an beiden Stirnflächen. 27 cm tiefer bleibt die Sicht frei. Nach [Claudes Durchsicht](https://github.com/Origamihase/racer/issues/305#issuecomment-8101450644) haben die Dächer am Rathaus ein etwas dunkleres Ziegelrot als in den ersten Bildpaaren.
- Auf dem Zweig Build, Lint, 317 Regelprüfungen, 20 Prüfstände und alle drei Verschiebungen der vier geänderten Prüfstände grün. Anschließend 4.622 Läufe in 23 Abschnitten grün. Der Vergleich der Stadtbilder lief 300-mal ohne Fehlalarm.
- Bei 24 Bildern pro Stand in Hannover, Frankfurt, Köln, Hamburg und Torfhaus blieben die Zahl der Zeichenaufrufe und die Zahl der Geometrien und Texturen im jeweiligen Vergleichsbild gleich. In Hannover wurden 0,68 % mehr Dreiecke gezeichnet, in Frankfurt 0,02 %. Die Bildzeit schwankte im Softwarerenderer selbst im unveränderten Torfhaus um gut 8 %.
- Zusätzliche Messung in Frankfurt am selben Startpunkt, Grafik Hoch und 640 × 360 Pixeln. Je 32 Bilder pro Stand und Startreihenfolge, abwechselnd im selben Chromium mit jeweils einem Prozessorkern. Die neue Fassung brauchte bei zuerst geladener alter Version +8,15 % Bildzeit, bei umgekehrter Reihenfolge −8,23 %. Über alle 64 Bilder je Stand waren es −0,67 % Bildzeit und +0,60 % Rechenzeit des Grafikprozesses. Daraus lässt sich keine verlässliche Bildrate auf dem Notebook ableiten.

Die Prüffälle stehen seit Lauf 43 in [der gemeinsamen Liste](../tools/PRUEFEN.md#fehlerarten-und-ihre-prüfung).

## Lauf 39 · Winterkronen, Warnleuchten und zwei Fehler in den Messfahrten

Für #474 nach #519. [Claudes Vorlage für die Bäume](https://github.com/Origamihase/racer/issues/305#issuecomment-8097128673), [Auftrag zu den Leuchten](https://github.com/Origamihase/racer/issues/305#issuecomment-8097241765).

- Die unteren Äste von Laub- und Obstbäumen reichen jetzt seitlich aus. In der ersten runden Fassung verschob jedes ausgelassene Reis die nachfolgenden Äste. Die Formen benutzen jetzt dieselben Punkte für alle verbleibenden Zweige. Im Spiel bei Erlensee und Celle 555 Stufenwechsel in 6.987 Vergleichen desselben Baums. [Bei Tag und Nacht, aus dem Wagen und von oben](https://github.com/Origamihase/racer/tree/bb2c3894a48e43a5e459765f4132b1e7292053aa/winterkronen).
- Die erste Flimmerprobe bei 120 km/h vor Hanau wurde rot. An der Leitplanke und am Zaun wechselten 40 von 230.400 Bildpunkten zwischen Hell und Dunkel. Selbst mit der fernsten Baumform als Schatten waren es noch 36. Mit dem Stamm und sämtlichen Leitästen aller vier Stufen sind es 34. Der Baum selbst behält die dünnen Zweige. Die Grenze bleibt bei 0,015 %. Die absichtlich fehlerhaften Schatten liegen bei 0,030 und 0,122 %.
- Die Warnbaken leiten mit einem Lauflicht in die Verengung. Danach leuchten die Seiten paarweise im Wechsel. Ein Umlauf dauert 1,2 s, ein Übergang 0,1 s. Die Phase folgt dem Standort über die 100-m-Stücke hinweg. Der Schein sitzt auf der vorhandenen Stirnfläche. Pause hält die Uhr an. Beim ersten Blick kam anfangs ein Shader-Programm hinzu. Mit dem Muster beim Laden und den geteilten Tiefenprogrammen bleibt es im Cockpit bei 135 vor und nach der ersten Bake. [Acht Aufnahmen](https://github.com/Origamihase/racer/tree/8244bd0d9e0ec6afed3227da29f9a7f3ed0b6b28/warnleuchten), darunter ein eigens für die Sichtprobe verdichteter Nebel.
- Bei der langsamen Flimmerprobe blickte die Kamera nach hinten. Jetzt schaut sie die Straße entlang nach vorn. Ein Richtungstest und zwei dicht hintereinander stehende Wände sichern die Messung. Nur beim festen Blick hält die Uhr der Warnbaken an. Die Fahrt für die Schattenmessung bleibt in Bewegung.
- Beim Wechsel des Messorts blieben die Kurve und das Navi an der alten Fahrt. In Frankfurt zeigte das Navi noch Erlensee. Die Messung bindet beide vor dem ersten Sprung an die neue Fahrt und leert den Speicher der früheren Route. Im Prüfbrowser auf zwei Ständen je 20 Orte und sechs weitere Situationen geprüft, darunter Baustelle und BrunnenTV. Für künftige Zeitvergleiche auf beiden Ständen denselben korrigierten Messhelfer verwenden.
- [Browser-Probe im ersten Durchlauf](https://github.com/Origamihase/racer/actions/runs/51990527622/job/160747462264) beim vollen Speicher rot. Die Probe wartete 20 Sekunden auf die Warnung. Vor einer Spielsekunde hat das Spiel noch keinen Zwischenstand versucht. Nachgestellt in Chromium mit echtem vollem Speicher und angehaltener Bildschleife nach 0,75 Spielsekunden. Nach 20 Sekunden noch kein Versuch, nach zwei weiteren Spielsekunden `QuotaExceededError`, Warnung in der Fahrt und in der Pause, nach dem Freiräumen beim nächsten Zwischenstand gespeichert. Der Desktop-Test rechnet jetzt wie die Touch-Probe zwei Spielsekunden ohne Zeichnen. Die Zeitgrenze, der echte Speicher und alle Prüfungen der Oberfläche bleiben erhalten.
- Die Rüttel-Probe in Abschnitten fand drei Fehlalarme in der Obstplantage. Der Test hat den Januar selbst in den Juli umgeschrieben. Er vergleicht jetzt eine Kopie. Vorher scheiterte die Wiederholung bei 5, 6 und 7, danach liefen die beiden betroffenen Abschnitte je 300-mal und der ganze Prüfstand mit allen drei Verschiebungen grün.
- [Rundfahrt auf af10edde](https://github.com/Origamihase/racer/actions/runs/51992753964/job/160754683249) mit dem Lauflicht bei 145 Grafikprogrammen, erlaubt sind 144. Three.js übersetzte drei Tiefenprogramme doppelt, weil nur die weite Schattenkarte den Nebel der Welt im Schlüssel hatte. Die weite Karte zeichnet jetzt wie die feine ohne Nebel. Die Szene bekommt ihn auch nach einem Abbruch zurück. In Chromium mit Keim 3 beim Start mit Bildpunktprüfung 141 statt 144 Programme insgesamt, 136 statt 139 aktiv. Alle 136 unterschiedlichen Paare aus Vertex- und Fragmentshader sind unverändert, auch die 27.584 Zufallszahlen beim Start. Acht Bilder der Warnleuchten bei Tag, Regen, Nebel und Nacht bytegleich. Die sechs neuen Gegenproben in `licht` erst rot, dann alle 195 Prüfungen grün. Zehn Prüfstände, davon neun zusätzlich mit Verschiebungen 1 bis 3. Keine Grenze geändert.
- 22 Flimmerprüfungen in Chromium ohne Fehler, darunter die Kontrolle der Blickrichtung mit 0,681 % bei den absichtlich flimmernden Wänden. Auf dem Zweig Build, Lint, 317 Regelprüfungen und 17 Prüfstände grün, darunter Verkehrs-KI, Einfädeln, Links- und Gegenverkehr. Die vier geänderten Prüfstände bestanden alle drei Verschiebungen der Rüttel-Probe. Die Bilder stammen aus Chromium mit Softwaregrafik. Das ARM-Notebook des Eigentümers steht hier für eine Gegenprobe nicht zur Verfügung. Die Fassaden in Hannover folgen separat.

## Lauf 38 · Schnee auf Dächern, Aushub, Schotter und Aussprache

[Nachprüfung von #515 und #516](https://github.com/Origamihase/racer/issues/305#issuecomment-8095723841) für #474. [Vergleichsbilder und Messstellen](https://github.com/Origamihase/racer/tree/00c199cd543da69a21b94c71882b9920ecb8a243/dach-und-erde).

- Auf den roten Ziegeln in Erlensee blieb bei 90 % Schnee das Fleckenmuster der Wiese sichtbar. Auf dem Ziehbrunnen und den Marktständen fehlte die Decke. Dachflächen wechseln jetzt in einem kurzen Übergang von frei zu bedeckt. Dünner Reif dämpft die Ziegelfarbe, damit bei 35 % kein Rosa entsteht. Stoffdächer bekommen ein eigenes Kennzeichen und behalten ihre glatte Oberfläche. Der Rasen taut wie zuvor fleckig ab.
- Die Erde leuchtete im Sonnenlicht wie Ziegelbruch. Auf denselben 699 beleuchteten Bildpunkten sank das mittlere RGB von 183/128/107 auf 125/104/79. Alle drei Gruben haben unregelmäßigere Ränder. Im Kiesbett der letzten Spur sind die 23 durchgehenden Querlinien verschwunden. Es bleiben 85,51 m² Schotter, dazu kommen 24 der bereits vorhandenen Steine. DE, GB und US jeweils 3.991 von 4.000 Dreiecken und gerundet 83 cm Mindestabstand zur Fahrspur.
- Vor der Korrektur schlugen die Prüfungen für Schneeflecken, Erdfarbe und Querlinien an, beim ersten Übergang zusätzlich die für rosa Reif. In Erlensee, Rex und Davos je fünf Schneestufen aus dem Cockpit und von oben, mittags und nachts. Bei 40, 60 und 90 % stimmen alle 33.628 untersuchten Bildpunkte je Tageszeit mit der vollen Decke überein. Zusätzliche Bilder bei 32, 35 und 38 %, die Baustelle auch im Regen.
- [Claudes #518](https://github.com/Origamihase/racer/pull/518), einschließlich `0d04c225`. Die Stimme erhält bei „Mitleidskäufe“ eine Sprechfuge vor „Käufe“. Das Wort im Spiel, seine Einzahl und die Schätzung der Dauer bleiben gleich. Weitere Aussprachehilfen einschließlich „selbst.“ am Satzende und „Ladepark Ii“. Die beiden Fehlalarme des früheren Prüfstands mit Verschiebung 20 und 359 ließen sich nachstellen. Beide Male waren genau zehn Sätze mit einer Zahl vor dem Punkt richtig. Die korrigierte Probe prüft weiter jeden Satz und verlangt mindestens einen Treffer. 4.774 und 4.769 Prüfungen grün. Alle 136.900 Wortpaare aus dem Wörterbuch und 135 zusätzliche Fälle bleiben beim zweiten Anwenden unverändert. Die Windows-Stimmen hat Claude geprüft.
- Vorab 40 verschiedene Prüfstände zur Grafik einschließlich Verkehrs-KI. Auf dem gemeinsamen Stand Build, Lint, 317 Regelprüfungen, elf Prüfstände und alle drei Verschiebungen der Rüttel-Probe für `laub`, `licht`, `baufeld` und `lautschrift` grün. Bei `tools/leistung.mjs --flaeche` gegen `90e845d3` lag die erste Dachfassung in Frankfurt, im Wald und nachts 10 bis 14 % über der Referenz. Weniger Texturabfragen bei Laub verschlechterten die Bildzeit in Frankfurt bis auf +16,7 %. Diese Versuche sind verworfen. Die eingebaute Fassung trennt Dach und Pflanze erst bei Schnee und behält die bisherige Abfrage der Oberflächen bei.
- Chromium mit SwiftShader, 640 × 360, Keim 17, 15. Oktober. In den Blockmessungen beider Reihenfolgen schwankten selbst am selben Ladepark auf demselben Stand die Zeiten mit der auf ein Pixel begrenzten Welt von 282 bis 460 ms. In den vollständigen Bildern der vier Halte ergab das +10 bis +34 %. Gegenprobe an denselben Halten mit direktem Wechsel der beiden Versionen in beiden Reihenfolgen, jeweils acht vollständige und acht begrenzte Bilder pro Stand und Halt. Mittlere Zeit fürs volle Bild in Frankfurt −7,78 %, Wald −5,10 %, Nacht −0,24 %, BrunnenTV −3,82 %. Die Messung gilt für den Grafikstand vor dem Hinzunehmen der reinen Lautschriftänderung.

- Nachtrag zu [#519](https://github.com/Origamihase/racer/actions/runs/51980521625/job/160715677122). Der Blumentest zählte jede positive Materialkennung als weich, darunter alle 42 grünen Ecken der neuen Stoffkennung auf der Markise von `shopFlowers`. Jetzt verwendet er wie der Shader die Grenze für weiche Formen und prüft die sieben grünen Streifen und mindestens 300 Laubecken getrennt. Das gebaute Spiel bleibt dabei unverändert.

Die Flimmerkamera, die Übergabe der neuen Fahrt an Kurs und Navi im Messhelfer, die Winterkronen und die Warnleuchten folgen in Lauf 39. In der Messung hier verwenden beide Seiten denselben bisherigen Helfer.

## Lauf 37 · Beim Zurücksetzen die Ausgangsspur beobachten

[Nachprüfung von #513](https://github.com/Origamihase/racer/issues/305#issuecomment-8091167731). [Vorher und nachher bei Tag und Nacht](https://github.com/Origamihase/racer/blob/fccbae46d97071d0f8cfa10394997b87ea20e0bb/verkehr/Spurwechsel-im-Stau.jpg).

- Ein Kleinwagen steht nach 90 % seines Wechsels von Spur 2 auf 3 hinter einem Lkw fest. Auf Spur 2 kommt aus 23 m Entfernung mit 30 km/h ein Sattelzug. Beim Zurücksetzen prüfte das Auto die Ausgangsspur erst wieder, wenn es schon hineinragte. Bei Keim 1 überschnitten sich die Fahrzeuge um 19,7 cm, die Kollisionskorrektur versetzte den Kleinwagen um 6,56 m.
- Vor und während des Zurücksetzens prüft er jetzt, was auf der Ausgangsspur von hinten kommt. Ist der Bug des anderen schon vorbei, zählt auch dessen Heck, solange es seitlich im Rückweg steht. Der nötige Weg hängt wie beim Lenken von Fahrzeuglänge und Dauer des Wechsels ab.
- Die Gegenprobe in `verkehrski` hält zwei Viererreihen in Bewegung. In einem Fall bleiben nur 26 cm Platz vor dem Bug. Im zweiten steht ein Lkw bereits 21 cm neben einem Transporter, seine 16 cm seitliche Luft reichen beim Zurückrollen. Immer 30 cm zu verlangen würde die Ausfahrt versperren.
- Bei 50 km/h und 44 m Abstand verlor der anrollende Lkw in einem Bild 40,44 km/h, mit der Korrektur höchstens 0,10 km/h. Im Regen auf Spur 3 stand der Verkehr nach 180 s noch. Jetzt sind alle nach 76,87 s vorbei. Beide Fälle sichern zusätzlich die Obergrenze des Fahrermodells für die Notbremsung und das Weiterkommen.
- [Vergleich](https://github.com/Origamihase/racer/issues/305#issuecomment-8092976414) mit 1.728 Anfahrten über jeweils bis zu 180 s am gleichen Baustellenstand. Zuvor 16 Überdeckungen und zehn Sprünge, danach keine. Der Nachfolger verzögerte in 43 statt 121 Fällen um mehr als 7 m/s². Alle 43 gehörten auch vorher dazu.
- Zusätzliche Laborfahrten vor dem Einbau mit je 2.592 Staus aus zwei stehenden Reihen und mit zwei nachrückenden Wagen sowie je 648 Anfahrten von links und von rechts bei 30, 60 und wechselnden Bildraten. In allen Fällen kamen die Wagen an Mini Adam vorbei.

## Lauf 36 am 26.12.2026 · Hinter den Baken

[Baustellenauftrag](https://github.com/Origamihase/racer/issues/474#issuecomment-8091389481) nach [Lauf 35](https://github.com/Origamihase/racer/pull/515). [Bagger bei Tag, Nacht und Regen](https://github.com/Origamihase/racer/blob/da2019df7fb1817200eeaff58c13ecdc4b024150/baustelle/Baustelle-Bagger.jpg), [die drei Baufelder](https://github.com/Origamihase/racer/blob/da2019df7fb1817200eeaff58c13ecdc4b024150/baustelle/Baustelle-Strecke.jpg) und [Kegel im Linksverkehr und Fässer im Rechtsverkehr](https://github.com/Origamihase/racer/blob/da2019df7fb1817200eeaff58c13ecdc4b024150/baustelle/Baustelle-Laender.jpg).

- Die beiden gesperrten Spuren links waren leer. Vor der ersten Verschwenkung stehen nun ein Kettenbagger mit abgesenktem Löffel, eine Baugrube mit aufgebrochenem Asphalt und Aushub. Rechts von der versetzten Gasse liegt ein gefräster Streifen. Nach der zweiten Verschwenkung folgen links Schotter und Bordsteine. Im Linksverkehr spiegelt sich die ganze Baustelle.
- Die Farben für Bagger, Graben und Bordsteine stehen als BAUFELD in der gemeinsamen Palette. Die erste Fassung hatte 28 einzelne Farbwerte direkt im Modell und scheiterte an der Farbprüfung in `regeln`. Die Grenze bleibt unverändert.
- Die dunkle Sohle und der hochstehende Rand lassen die Grube tief wirken. Der Belag bleibt durchgehend befahrbar. Die vier Netze hängen an den vorhandenen Baken der Abschnitte 1, 3, 4 und 6. Eine zusätzliche Bestellung hätte eine zufällige Kennung bekommen und die Bereinigung der Bestellungen verändert. Das Material der Bakenfüße ist schon vorhanden. Nur die Eckfarben ändern sich bei Nässe und Schnee.
- Insgesamt 3.969 Dreiecke, höchstens ein zusätzlicher Zeichenaufruf pro belegtem Stück im Hauptbild. Höhe 3,16 m, geringster Abstand zur Gasse 83 cm. `baufeld` prüft alle Ecken und erkennt den um einen Meter zur Gasse versetzten Bagger auch an der Schneide seines Löffels. Bei allen drei Leitgeräten werden die Geometrien und Einträge beim Weiterfahren und beim Neustart freigegeben.
- Gegenüber dem Stand von #515 blieben in 24 Aufbauten mit 264 Vergleichen vorwärts und rückwärts die 21.924 Zufallsaufrufe und alle bisherigen Bestellungen, Kennungen, Positionen und Sperrvermerke gleich. Alle 168 erzeugten Netze wurden wieder freigegeben. Für den Bildvergleich wurden die Leitgeräte und der Linksverkehr auf derselben Autobahn zwischen Erlensee und Petersberg eingestellt.
- Build, Lint, drei Rüttel-Durchgänge mit `baufeld` und 18 Prüfstände einschließlich `koplanar`, `einfaedeln`, `verkehr`, `baustellenschilder` und `verkehrski` grün. Bilder aus dem Cockpit und von oben bei Tag, Nacht, Regen und Schnee. Bei den ausländischen Leitgeräten gilt der Vergleich dem Aufbau und der Spiegelung auf derselben Strecke.
- Die [langsame Flimmerprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-8092774643) blickt im bisherigen Test nach hinten. In einem Zusatzlauf mit Blick drei Meter vor den Wagen ist der Bagger sichtbar. Bei 24 Bildern ab 132 m in der Baustelle zwischen Erlensee und Petersberg bleiben die Wechsel bei 0,0421 % im Mittel und 0,0491 % in der Spitze. Die Grenze im Mittel ist 0,05 %.
- Offen im [separaten Schattenversuch](https://github.com/Origamihase/racer/issues/305#issuecomment-8092976414) an derselben Stelle bei 120 km/h. Mit und ohne Baufelder liegen die gleichen 279 Bildpunkte rechts über der Grenze für die freie Autobahn. Beide Male 0,121 % bei einer Grenze von 0,015 %. Ab x = 295 sind beide Bilder bis zum rechten Rand identisch. Bei erlaubten 80 km/h liegen 53 Punkte auf dem Weg der rechten Bake. Werden die Baken wie die Pfosten im [Referenzbild der Flächen](https://github.com/Origamihase/racer/issues/305#issuecomment-8093315174) erkannt, bleiben bei denselben zwölf Bildpaaren null Treffer. Im Spiel bleiben die Baken zu sehen. Bei Tempo 120 läuft die getrennte Nachprüfung. Die Flimmerprobe des Projekts und ihre Grenzwerte bleiben unverändert.

## Lauf 35 am 26.12.2026 · Schneedecke am Ort

[Winterauftrag](https://github.com/Origamihase/racer/issues/305#issuecomment-8088946954) zu [#474](https://github.com/Origamihase/racer/issues/474). Auf den Laubfall aus [Lauf 34](https://github.com/Origamihase/racer/pull/514) folgt die Schneedecke.

- Dieselbe Temperatur vor dem Schauer wie in der Anzeige bestimmt über `schneedecke` den Anteil je Stützstelle auf der Straße. In der Kurventabelle bleibt die erste Stelle für die Lage reserviert. Die Temperaturproben gelten nur für denselben Tag, Straßenabschnitt und Stand des Geländerasters. An 1.772.088 Stellen nachgerechnet, davon 49.900 mit Teildecke. Die ungerundete Temperatur stimmt mit dem vorigen Spiel überein.
- Boden, Felder, Gras, Büsche, Bäume und Dächer werden am Standort heller. Unter den Spitzen der Fichten bleibt Grün sichtbar. Der Horizont mit Dorf und Hügelketten folgt der Gegend am Wagen. Asphalt, Fahrverhalten und die Regeln für den Weihnachtsmarkt bleiben gleich.
- [Durchsicht von Torfhaus](https://github.com/Origamihase/racer/issues/305#issuecomment-8091389719). Bei Tauwetter schaut Gras zwischen weißen Flecken durch. Feldfarben, auch an der Autobahn, werden vor dem Schnee aufgetragen. Der grüne Kanal der bestehenden Maserung liefert große und kleine Flecken. Die Kachel haftet an der Strecke. Von 9 bis 32 m verlieren sich die kleinen Ausläufer, zwischen 41 und 112 m auch die großen Inseln. In der Ferne bleibt der örtliche Anteil.
- Torfhaus → Erlensee am 26. Dezember, Keim 17, 12 Uhr. Bei 1080/1190/1250/1310/1480 m nimmt der Anteil von 100 auf 29 Prozent ab. Der größte Unterschied zwischen dem interpolierten Wert der Grafik am Wagen und dem Spiel ist 0,22 Prozentpunkte.
- Flimmerprobe bei 1310 m mit 57 % Schnee und kahlem Baum links. Ohne Schnee bei `3f197d14` 0,0358 %, erster Versuch mit Flecken 0,0522 %, mit früherer Glättung 0,0481 % bei Schritttempo. Im Prüfstand `himmel` zusätzlich Boden und beide Feldmaterialien, 4.225 Punkte je Anteil bei 0/29/57/91/100 % und Fahrt über die Kachelgrenze bei 128 m.
- Torfhaus bei Viertelpixelversatz 0,01085 % von 0,05 %. [Sondermessung bei 120 km/h](https://github.com/Origamihase/racer/issues/305#issuecomment-8092174506). Die Strichprobe der Autobahn schlägt auf dieser Landstraße bei beiden Fassungen an. [Zwölf Bilder vom rechten Wiesenrand](https://github.com/Origamihase/racer/blob/fccbae46d97071d0f8cfa10394997b87ea20e0bb/jahreszeiten/Torfhaus-Kurvenschatten.jpg) zeigen die durchlaufenden Schatten der Äste. Bei `3f197d14` waren es 1,069 %, mit Schnee 0,719 %, bei abgeschaltetem Schattenwurf der kahlen Bäume im Versuch 0,000 %. Die Grenze der Autobahn ist 0,015 %. Die Schattenform von `XXL-decidWinter` separat prüfen. Im Spiel bleiben alle Schatten aktiv.
- Eisenach → Erfurt bei 2600 m, Fichten und Buchen, gleiche Uhr, Grafik „Hoch“, 640 × 360 in Chromium mit SwiftShader. Flimmerprobe mit 24 Bildern im Mittel 0,0224 %, Schatten 0,003 % bei Viertelpixelversatz und 0,01476 % (34 von 230.400 Bildpunkten) bei 120 km/h. Grenzen 0,05 %, 0,05 % und 0,015 %. Kein Gerätetest auf Windows ARM.
- Beim Nachstellen mit dem Prüfstand nach `__MA.welt.reset` auch `__MA.course.drive(__MA.course.inst, __MA.welt.trip, null)` setzen. Sonst kann der Kurs noch die vorige Fahrt zeigen. Der Start über `xxlStart` setzt beides von selbst. Die Werte oben stammen von der wiederholten Fahrt mit Abgleich von Grafik und Spiel.
- [CI im ersten Durchgang](https://github.com/Origamihase/racer/actions/runs/51943722192/job/160599878695). `node tools/laub-test.mjs` brach mit „k braucht vCwSchnee“ ab. Der kleine GLSL-Rechner übersetzt den ganzen Farbabschnitt, auch wenn er nur die Blätter im Sommer prüft. Er erhält jetzt den Schneeanteil, die Schneefarbe aus dem Shader und die Funktion für die Flecken. Fünf neue Vergleiche bei voller Decke prüfen die Oberseiten von Laub, Fichte, Stamm, Bronze und grüner Jacke. Zwei absichtlich falsche Fassungen im Versuch fielen wie erwartet auf. Eine färbte Stamm, Bronze und Jacke weiß, in der anderen blieb das Laub grün.

## Lauf 34 am 26.12.2026 · Laubfall im Winter

[Auftrag und Messfahrt von Claude](https://github.com/Origamihase/racer/issues/305#issuecomment-8088946954) zu [#474](https://github.com/Origamihase/racer/issues/474). Vergleiche im Spiel bei [Eisenach](https://github.com/Origamihase/racer/blob/0df03f2dc6d3eea114850fadaa28ebf817a0c6ea/jahreszeiten/Eisenach-Winterwald.jpg) und in [Erlensee](https://github.com/Origamihase/racer/blob/0df03f2dc6d3eea114850fadaa28ebf817a0c6ea/jahreszeiten/Erlensee-Laubfall.jpg). Dem Eigentümer gefallen die kahlen Bäume.

- Bisher waren die Laubbäume nach dem Herbst wieder grün. Mit den acht Winterformen aus dem Versuch bei `3a668a90` verlieren sie das Laub je nach Art, Gegend, Höhe und Tag. Die vorhandenen Lose bestimmen den Zeitpunkt. Die Reihen im Wald und auf Weiden, die Straßenbäume und die Obstplantagen wechseln am selben Kalender. Die Lärche verliert ihre Nadeln. Fichte, Kiefer, Eukalyptus, Olive und Zitrus bleiben grün.
- Die Mittelform der Hauptäste wirft den Sonnenschatten. Bei der Lärche und dem Säulenbaum reichen in der Ferne weniger feine Zweige. Das bestehende Kostenmodell einschließlich Schatten liegt so für jede der acht Winterformen auf Landstraße und Autobahn unter der jeweiligen Sommerform. Das ist eine Rechnung mit Dreiecken. Die Messzeiten am Laptop im verlinkten Auftrag gelten für das frühere Muster.
- Die erste Fassung berechnete das Laub der Obstreihen pauschal auf 100 m. Am 5. November im Oberland bei 750 m ergab das 42 statt 21 Prozent. Beide Feldpläne verwenden jetzt die Geländehöhe. `flur` und `herbstwald` prüfen das sowie die Höhe der grünen Fläche hinter den Reihen. `herbstwald` vergleicht auch die 40 Ortsformen, die Wechsel auf derselben Strecke, die Schatten und die Zufallsfolge.
- In Erlensee erschienen von oben bei 180 m trotz Dezember noch 43 grüne Laubbäume am Rand der Autobahn. Vom bekannten Abschnitt ab 800 m aus läuft sie im Bild weiter. Auf diesen Stücken gilt jetzt für den Mischwald der Kalender am jeweiligen Anschluss. Die Arten und die Lose bleiben erhalten. Die Gegenprobe im Juli und Dezember prüft auch den Wechsel auf der Südhalbkugel.
- Aus dem Cockpit und von oben bei Tag und Nacht geprüft. Schnee auf Boden, Bäumen und Dächern folgt getrennt. Fahrverhalten und Festschmuck bleiben unverändert.

## Lauf 33 am 26.12.2026 · Platz machen, Bezahlschranke und Archiv

[Abstimmung](https://github.com/Origamihase/racer/issues/305#issuecomment-8088507060) nach [#512](https://github.com/Origamihase/racer/pull/512) bei `e4b4aa90`. [Basis nach dem Archiv-Merge](https://github.com/Origamihase/racer/issues/305#issuecomment-8089855516) ist `b79f9d2d`. [Vorher und nachher auf der Autobahn](https://github.com/Origamihase/racer/blob/634684fd/verkehr/Autobahn-Platz-machen.jpg).

- Ein Kleinwagen im Spurwechsel hatte selbst genug Platz. Deshalb ignorierte er den Rückfahrwunsch des Lkw auf der Zielspur, der ihn schon als Hintermann sah. Beide standen nach 20 Minuten noch hinter Mini Adam. Der Kleinwagen hilft jetzt auch im angefangenen Wechsel mit derselben Prüfung wie auf gerader Strecke. Ist der Rückweg auf einer beteiligten Spur besetzt, gibt er den Wunsch weiter und bleibt stehen. In den drei festgefahrenen Lagen kamen alle nach spätestens 106 Sekunden vorbei.
- [Schranke in Wolfsburg](https://github.com/Origamihase/racer/blob/b678f9c5fc92f04baca750df384dd612ff7c7c28/verkehr/Wolfsburg-Schranke.jpg). Beim Ablauf der Sperrfrist schloss der Arm direkt vor oder sogar in einem Lkw. Nach dem einmaligen Los pro Ort fällt der Gag aus, wenn noch ein Fahrzeug unter dem Arm steht oder der Bremsweg davor nicht reicht (4 m/s², 1 s Vorlauf und seine Standlücke). Ausgelassen heißt für diesen Ort entschieden, ohne Zahlung und ohne neue Sperrfrist. Von 16 Anfahrten mit Keim 3 zuvor fünf mit Durchdringung und zwei weitere mit starker Bremsung. Jetzt beides null, bei 60,68 m freiem Weg und nach der Durchfahrt des Lkw schließt der Arm weiterhin.
- Bei der zusätzlichen Rüttel-Probe mit Verschiebung 198 meldete der Test sowohl mit als auch ohne Lkw-Sicherung einen Fehler. Nur 57 von 108 Losen trafen. Die Zeitmessung braucht dagegen verlässlich genug geschlossene Schranken pro Tempo. Sie prüft nun neun Treffer und drei Nieten in jeder der neun Fahrweisen. Die echte Losgrenze wird am freien Arm geprüft, die Fahrt durch 40 Orte lost weiterhin frei aus. Die Verschiebungen 133, 198 und 199 und 300 weitere Wiederholungen ab 4 sind grün.
- [Zweite Lesung](https://github.com/Origamihase/racer/pull/511) von Claude bei `870b2c54`. 446 zusätzliche Einträge und 69 Berichtigungen. Die beiden großen Archivdateien aus den Quellen nachgebaut und mit den Git-Objekten verglichen. Die sechs gemeldeten Widersprüche auf den Themenseiten sind berichtigt. Die Rotphase steht jetzt unter Durchsage. In Bocholt geht es beim Kinderclown um eine Chatmeldung und in Hannover um Geld für Zugtickets. Im Spiel acht Zeilen korrigiert, darunter die Schnürsenkel in Elend, die Kutschfahrt für 70 Euro und die 28,11 Euro in Greifswald. Die Durchsage zur Rotphase kommt nur im Stand. Der neue Abgleich schlug bei allen acht alten Fassungen an.

Build und Lint sowie 28 Prüfstände gemeinsam grün. Gegenproben in `verkehrski`, `streamgags` und `zitatort`. Zusätzlich das Anfahren von Mini Adam in 1.728 Varianten bei Nässe und Trockenheit geprüft, ohne Zusammenstoß. Spielansichten aus dem Wagen und von oben bei Tag und bei Nacht vor und nach den Änderungen kontrolliert. Nach [der Messung auf dem Notebook](https://github.com/Origamihase/racer/issues/305#issuecomment-8088946954) folgen die kahlen Bäume vor dem örtlichen Schnee. Das Nachladen der Welt wird parallel untersucht.

## Lauf 32 am 26.12.2026 · Speiseeis und Zuckerwatte

[Schritt 6 der Jahreszeiten](https://github.com/Origamihase/racer/issues/474#issuecomment-8073780362) nach [#510](https://github.com/Origamihase/racer/pull/510) bei `8c7d6af4`. [Darmstadt bei −4 und 25 °C](https://github.com/Origamihase/racer/blob/53f67fae711f646e233ec9157d83433a2eda1770/eis/Darmstadt-Eisdiele.jpg).

- In Darmstadt bestellte Mini Adam bei Frost „einmal Himmelblau“. Die Parklücke mit Chatwahl und der spontane Halt am Straßenrand hatten jeweils eine eigene Auswahl. Beide filtern jetzt Speiseeis samt Pizza-Eis aus, bevor Preis und Ziehung an die Reihe kommen. Ab gerundeten 15 °C am Ort gilt wie beim Straßencafé das volle Angebot. Der Laden bleibt offen. Geschichten über frühere Einkäufe, das Schild und die Auslage bleiben erhalten.
- `platzladen` prüft beide Kaufwege und die Chatwahl in Darmstadt, Augsburg und Altdorf bei Nürnberg. Vorher 22 Fehler, jetzt auch die Grenze 14/15 °C grün. In 59 Orten mit Eisdiele oder Pizzeria am Platz in allen fünf Einstellungen hatten beide Kaufwege in 214 kalten Fällen Eis im Angebot. Danach kein einziger dieser Fälle und kein leerer Laden. Bei 26.100 simulierten Halten an den erreichbaren Eisdielen und Pizzerien der Straßenpläne genau eine Buchung je Kauf und bei 17.950 kalten Halten kein Eis.
- Im gebauten Spiel in Darmstadt mit Keim 17 bei 62,6 m aus dem Wagen und von oben, beim Kauf am Tag und bei Nacht geprüft. Für 2,50 € gibt es im Winter Zuckerwatte und im Sommer wie bisher Himmelblau. Build, ESLint und 17 betroffene Prüfstände grün. Rüttel-Probe für `platzladen` mit Verschiebungen 1 bis 3 und 300 weitere Durchläufe des neuen Abschnitts grün.

Im vorigen Eintrag sind Link und Temperaturen der Brücke berichtigt. Für die Beschriftung der Aufnahme zählt die örtliche Temperatur bei 38.350 m.

Die [Dorfblumen und die KI hinter dem stehenden Wagen](https://github.com/Origamihase/racer/issues/305#issuecomment-8087812486) sowie die [Durchsagen in Torfhaus](https://github.com/Origamihase/racer/issues/305#issuecomment-8086276526) folgen getrennt.

## Lauf 31 am 26.12.2026 · Blumenkästen und Beete

[Schritt 6 der Jahreszeiten](https://github.com/Origamihase/racer/issues/474#issuecomment-8073780362) nach [#509](https://github.com/Origamihase/racer/pull/509) bei `3d392481`. [Dieselbe Brücke bei −5 und 22 °C](https://github.com/Origamihase/racer/blob/f3d4b2062f207764eaedd1ac408487ca3d27e931/bruecke/Nordhessen-Geranien.jpg).

- Im März und November blieben selbst bei Frost die Sommerblumen im Ort. Jetzt verwenden die bepflanzten Bausteine und die Brunneninsel vom Herbst bis zum Frühling bei höchstens 5 °C die vorhandenen Christrosen und Beeren. Maßgeblich sind der Tag der Spielwelt und die Halbkugel. Die Vorschau beim Aufbau und das fertige Bild verwenden dieselbe Regel.
- Auf der Autobahn blühten die Geranien bei −5 °C. Alle vier Kästen schwebten 3,5 cm vor dem Geländer. Die Rückwand reicht nun bis an den Holm. Beim Aufstellen der Brücke entscheidet das Wetter dort, ob das Spiel die letzten Dreiecke mit den Geranien zeichnet. Der Rest der Brücke und ihre Zahl von Zeichenaufrufen bleiben gleich.
- `winterblumen` prüft unter anderem die Grenze 5/6 °C, Kapstadt, März und November in Aldenhoven, die Wiederverwendung einer Brücke und den Kontakt der Kästen zum Holm. Ein kühler Sommertag bleibt Sommer, etwa in Davos am 1. Juni 2026 bei 3 °C mit Wetterkeim 2. Die alten Fassungen scheiterten getrennt an der Herbstprobe, an der kalten Brücke und am Abstand zum Holm.
- Im gebauten Spiel ab Erlensee Richtung Petersberg mit Keim 17 bei 38.321 m am Tag und bei Nacht aus dem Wagen und von oben verglichen. Die Kästen bleiben im Kalten leer. Bei 22 °C blühen die Geranien. Flächenprobe mit dem Ablauf von `tools/leistung.mjs --flaeche` an zwölf Stellen. Gegenüber #509 in 48 von 48 Bildern gleich viele Dreiecke und Zeichenaufrufe.
- Build, ESLint und 26 betroffene Prüfstände grün. Die örtliche Rüttel-Probe für `winterblumen` bestand mit den Verschiebungen 1 bis 3 und anschließend in 1.508 Läufen über sieben Abschnitte.

Die neun Hausarten der Dörfer an der freien Strecke haben einen eigenen Baukasten. Dafür läuft eine [getrennte Prüfung](https://github.com/Origamihase/racer/issues/305#issuecomment-8086927182).

## Lauf 30 am 26.12.2026 · Die Gäste auf dem Weihnachtsmarkt

[Schritt 6 der Jahreszeiten](https://github.com/Origamihase/racer/issues/474#issuecomment-8073780362) auf [#508](https://github.com/Origamihase/racer/pull/508) bei `2ec7129d`. [Berlin vom Wagen und am Stehtisch bei Tag und bei Nacht](https://github.com/Origamihase/racer/blob/3d8f57efebdd0575b6421740a7fb6656487fa3e0/markt/Berlin-Marktgaeste.jpg).

In Berlin bei 1 °C hatten 15 von 39 betroffenen Gästen eine Mütze auf. Sobald Schnee auf den Hüttendächern lag, waren es 36. Der Namenszusatz `Warm` bezeichnet ein schneefreies Dach. `lebenPlanen` deutete ihn als warmes Klima. Nun reicht `planMarkt` das Merkmal `markt.warm` an die Planung des Platzes weiter. Damit gilt dort dieselbe Regel wie am Tresen. In Funchal und Lissabon bleibt die bisherige Auswahl, ebenso in Läden außerhalb des Weihnachtsmarkts.

- `weihnachtsmarkt` vergleicht beim Start und bei der Durchfahrt um 13 Uhr die Marktgäste in Berlin, Funchal und Lissabon mit und ohne das Wintermotiv auf den Hütten. In Berlin erwartet die Prüfung die Adventsrollen, an den beiden anderen Orten keine.
- Zusätzlich am 24. Dezember 2026 mit Wetterkeim 0 alle 33 Märkte beim Start und bei der Durchfahrt um 13 und 19 Uhr verglichen. In 112 von 132 Plänen bekamen zusammen 3.296 Figuren die Marktrollen. Alle trugen vorher und nachher Jacken oder Mäntel. Hinzu kamen insgesamt 1.136 Mützen und 728 Schals. Die Wege und Positionen aller 57.132 Figuren blieben gleich.
- Da das Spiel pro Rolle zählt, ändern sich gegenüber dem fehlerhaften Stand bei weiteren 22.094 Figuren die Werte für die Kleidung und bei 22.520 der Bewegungswert oder die Tätigkeit. Das sind teils dieselben Figuren. Gegenprobe mit der bisherigen passenden Dachvariante je Ort und dann mit vertauschtem Dach. Jetzt stimmen in allen 132 Plänen sämtliche Figuren einschließlich Kleidung und Bewegungen mit der bisherigen passenden Variante überein, unabhängig vom Schnee auf den Dächern.
- Flächenprobe mit dem Ablauf von `tools/leistung.mjs --flaeche` an zwölf Stellen. Gegenüber #508 in allen 48 Bildern gleich viele Dreiecke und Zeichenaufrufe. An den vier Vergleichsstellen Wald, Frankfurt, Nacht und BrunnenTV gegenüber `90e845d3` höchstens 0,34 % mehr Dreiecke und 1,73 % mehr Aufrufe. Im Oktober steht kein Weihnachtsmarkt. Deshalb zusätzlich der Berliner Markt an Heiligabend bei 1 °C aus dem Wagen und am Tisch um 13 und 21 Uhr. In diesen 16 Bildern gegenüber #508 zwischen −0,45 % und +0,74 % Dreiecke, gleich viele oder zwei weniger Zeichenaufrufe. Die Bildrate auf dem Notebook wurde hier nicht gemessen.

Build, ESLint und 26 betroffene Prüfstände grün. Die örtliche Rüttel-Probe für `weihnachtsmarkt` war in den Verschiebungen 1 bis 3 und anschließend bei 2.499 Durchläufen in zwölf Abschnitten grün. Die lokale Prüfung lief auf dem inhaltlich identischen Stand vor dem Umsetzen auf den Merge von #508. Den vollständigen Durchgang einschließlich Safari, Browser, Szenen, Welt und Dauerfahrt übernimmt die CI.

## Lauf 29 am 26.12.2026 · Straßencafés am Brunnenplatz

[Schritt 6 der Jahreszeiten](https://github.com/Origamihase/racer/issues/474#issuecomment-8073780362), auf [#507](https://github.com/Origamihase/racer/pull/507) bei `a21e3187`. [Vergleich bei Tag und bei Nacht](https://github.com/Origamihase/racer/blob/f36455a1702b7911025227ea1fc792c98ee6fc3d/cafes/Erlensee-Cafe.jpg) und [Erlensee und Kapstadt](https://github.com/Origamihase/racer/blob/f36455a1702b7911025227ea1fc792c98ee6fc3d/cafes/Cafes-im-Jahreslauf.jpg).

Bei Winterwahl saßen mittags 622 Gäste in 311 Orten bei 0 °C oder weniger unter Sonnenschirmen. Der Tisch mit Schirm und Stühlen kommt jetzt ab gerundeten 15 °C heraus. Das ist die Grenze für kühles Wetter in `garderobe.js`. Es zählt die Temperatur am Ort vor dem Schauer, dieselbe wie für die Kleidung. Damit bleibt die Terrasse in Kapstadt im Januar bei 17 °C geöffnet. Am 15. Juli bei 14 °C blieb sie dort leer, bei 15 °C kamen zwei Gäste. Der Weihnachtsmarkt hat weiterhin Vorrang, die beiden mehrjährigen Maibäume bleiben. Für Ortspläne ohne Kalender gilt der bisherige Zustand.

### Gegenproben

- Am 24. Dezember 2026 um 12 Uhr mit Wetterkeim 0 und jeder der fünf Einstellungen alle 427 Ortsdurchfahrten geplant. 2.135 Vergleiche mit `a21e3187`. Die vorhandenen Brunnen, Läden, Märkte und alle anderen Bauteile blieben an ihren Stellen. Zur Mittagszeit saßen an jedem aufgebauten Tisch zwei Leute und auf keiner leeren Terrasse jemand. Bei Winterwahl blieben fünf von 358 Tischen draußen, bei Sommerwahl 356.
- Der erste Versuch entfernte den Tisch. Damit entfiel auch die Auswahl der Gäste und in Hanau waren plötzlich 313 statt 303 weitere Figuren unterwegs. Die Wege und die Auswahl der Sitzplätze berücksichtigen die reservierte Fläche jetzt auch bei Kälte. Die beiden Gäste bleiben dann zu Hause.
- Auf dem ersten Bild aus dem Spiel rückten die Fans in Erlensee fünf Meter auf die Terrasse, von (18,2 / −315,676) nach (21,2 / −319,676). Auch die Fans lassen diese Fläche nun frei. `aussencafe` prüft ihren Platz mit derselben Ausdehnung wie das Spiel und vergleicht die übrigen Passanten und ihre Wege. Dazu die Temperaturgrenze in Houston und Los Angeles, Gäste am Tag und nach Mitternacht sowie der Markt in Berlin.
- In Gelnhausen wechselten elf weitere Passanten ihre Kleidung oder ihre Bewegung. Beim Sortieren für die Kleidung zählen die beiden Plätze deshalb weiter mit. Gegenprobe in allen 427 Orten im Januar mit reserviertem Platz für die Fans. 115.720 andere Figuren bei der Durchfahrt um 13 Uhr und 74.754 beim Start abwechselnd um 13 und 0.30 Uhr behielten ihre Wege, Gruppen, Kleidung und Gesten. Auch die Stellung der Fans war überall gleich.
- Im gebauten Spiel den Platz vom Wagen und von oben bei Tag und bei Nacht verglichen. Dazu der Juli in Erlensee und zwei Wetterlagen in Kapstadt. Leistung mit `tools/leistung.mjs --flaeche` an zwölf Stellen. Gegenüber #507 blieben in allen 48 Bildern die Zeichenaufrufe gleich. 40 Bilder zeichnen gleich viele Dreiecke und sechs weniger. Bei BrunnenTV in Gelnhausen sind es in zwei Bildern mehr (+1.584 und +1.578, höchstens 0,21 %), in den folgenden weniger (−2.166 und −1.354). Über alle zwölf Stellen zusammen sind es 3.622 weniger. Gegen #506 hat kein Bild mehr Dreiecke oder Aufrufe. Die Bildrate auf dem Notebook wurde hier nicht gemessen.
- Einzelprobe mit dem Wechsel vom Ladepark direkt nach Gelnhausen. Der Abschnitt mit der Terrasse verliert je 554 Dreiecke im Bild und in beiden Schattenkarten. Der restliche Unterschied entfällt auf die Netze für die Passanten und ihre Bodenschatten. Bei dieser kürzeren Anfahrt liegen alle vier Bilder unter #507. Die genaue Zuordnung für die längere Fahrt prüfe ich zusätzlich.

Build, ESLint und 33 betroffene Prüfstände grün. Die örtliche Rüttel-Probe mit `npm run ruettel -- --geaendert origin/main` war in allen drei Verschiebungen und anschließend bei 2.281 Durchläufen in 15 Abschnitten grün. Den vollständigen Durchgang einschließlich Browser, Safari, Szenen, Welt und Dauerfahrt übernimmt die CI.

Offen bleiben weitere Teile von Schritt 6, darunter die Bepflanzung am Haus und auf den Brücken. Die in `kit/rest.js` entworfene Terrasse am Rasthof kommt in der laufenden Fahrt nicht vor. Die Fahrt nutzt `planPark`. Die monatlichen Bodenfarben und der Test des Winterwaldes gehören zu eigenen Schritten.

### Wiederholung der Autobahnprobe

[Nachprüfung des Feldkalenders](https://github.com/Origamihase/racer/issues/305#issuecomment-8084095246). Der Prüfstand `flur` führte die künstlichen Felder für die Messung der größten Belegung weiter als echte Anbaugebiete. In einem einzelnen Lauf fiel das nicht auf. Bei einer Wiederholung im selben Prozess meldete der Abschnitt „Vorbild“ etwa Hopfen im Gebiet „nur hopfen“. Der Abschnitt „Namen“ fand zu den 30 zusätzlichen Gebieten keinen Eintrag in der Karte und brach ab. Beide Fehler ließen sich sowohl vor dem Feldkalender bei `8d000c72` als auch bei `fe639722` mit Verschiebung 5, 6 und 7 auslösen.

Ein `finally` entfernt die zusätzlichen Einträge direkt nach dem Autobahntest. Die Liste der Gebiete muss davor und danach gleich sein. Das Spiel erzeugt diese Einträge selbst nie. Zum Nachstellen

```sh
RUETTEL=4 RUETTEL_HOECHSTENS=6 RUETTEL_ABSCHNITTE=148 RUETTEL_GEAENDERT='[[54,55],[100,101],[423,424]]' node --import ./tools/lib/abschnitte.mjs tools/flur-test.mjs
```

Der vollständige Prüfstand lief ohne Verschiebung und mit Verschiebung 5, 6 und 7 fehlerfrei. Bei der abschließenden Rüttel-Probe liefen „Namen“ 300-mal, „Vorbild“ 300-mal und „Autobahn“ 101-mal ohne Befund.

## Lauf 28 am 26.12.2026 · Felder, Weiden und der Straßenrand

Stand nach [#506](https://github.com/Origamihase/racer/pull/506), `8d000c72`. Teil von [Schritt 3 der Jahreszeiten](https://github.com/Origamihase/racer/issues/474#issuecomment-8073780362). [Anforderungen und vier Termine](https://github.com/Origamihase/racer/issues/474#issuecomment-8033043850), [Kalender und Quellen](GEGENDEN.md#der-jahreslauf-auf-äckern-und-wiesen).

Bisher stand unabhängig vom Datum die Sommerfrucht auf dem Feld. Der Straßenplan wählt die Kultur und die Richtung der Reihen weiterhin selbst. Erst danach erhält jede Parzelle ihre Form für diesen Tag. Auf beiden Straßenarten verwenden Boden und Pflanzen dieselbe Wahl. Wo eine Brücke den Bewuchs unterbricht, bleiben Muster und Farbe des jeweiligen Feldes oder der Wiese erhalten. Die leeren Hopfendrähte und die unbelaubten Rebstöcke stehen an den alten Stellen. Es bleibt bei 32 Texturstreifen.

Die Milchviehgruppen verschwinden außerhalb der Weidezeit erst beim Aufstellen. So verändern sie weder Zaun noch Gatter. Schafe und robuste Rassen dürfen draußen bleiben. Am Straßenrand kommt außerhalb der Blüte ein Grasbüschel an den Platz der Blume. Auf Stadtrasen gibt es bereits passende Stücke ohne Löwenzahn. Der Wald bekommt denselben Wechsel für Schilf und Heide wie die Weide, die rosa Spitzen der Waldblumen sind im Sommer zu sehen.

### Gegenproben

- Am 24. Dezember waren in der Börde alle fünf Arten am Straßenrand in Blüte. In Erlensee und Hanau zeigte der Rasen noch Löwenzahn. Auf der abgeernteten Wiese erschienen bei der ersten Korrektur nur unter der Brücke wieder Schwaden. `wiesenflor`, `rasen` und `feldjahr` stellen diese Fälle nach.
- `feldjahr` vergleicht jeden Monat und alle angebotenen Kulturen je Gegend. Ergänzend habe ich alle 30 Einträge auf beiden Seiten, längs und quer, vorn und hinten, bei vier Tiefen und zwei Sichtweiten geprüft. In 23.040 Vergleichen sind weder mehr Pflanzen noch mehr Vierecke entstanden. In 896 Vergleichen der Gerüste stimmen die Orte und Winkel mit der belaubten Form überein.
- `wiesenflor` prüft alle 107 Gegenden über zwölf Monate, dazu den gebauten Straßenrand auf Landstraße und Autobahn. Im Harz waren 168 Gruppen Weidenröschen und im Lärchenwald 133 Gruppen Alpenrosen auch im Dezember rosa. Jetzt wechseln sie zum 1. Juni und 1. September den Ton. Die Probe vergleicht auch die Einzelauswahl, die Lage und den nächsten Zufallswert.
- [Vorher und nachher in der Börde](https://github.com/Origamihase/racer/blob/d95d0cef/feldjahr/Feldkalender-Boerde.jpg) aus dem Wagen und von oben bei Tag und Nacht. [Vier Termine an denselben Stellen](https://github.com/Origamihase/racer/blob/d95d0cef/feldjahr/Feldkalender-Jahreslauf.jpg). Die Kapstädter Strecke zum Flughafen hat keine Felder. Unter diesem Stadtbild zeigt eine eigene Testreihe denselben Weinberg wie an der Weinstraße mit dem Kalender fürs Kap. Die Zuordnung für diese vier Testbilder ist nur im Aufnahmeprogramm geändert.
- Die roten Beeren am Pflanzkübel sind bereits an Ortstemperatur und Winter gebunden. Ich habe dazu alle 427 Orte an zwölf Monatsterminen mit Datum und allen vier Vorgaben verglichen. Keine Abweichung bei der Auswahl der Winterbeete. Daran ändert dieser Lauf nichts.

### Prüfstand vor der Übergabe

Build, ESLint und 26 Prüfstände im gemeinsamen Zweig grün. Die örtlichen Wiederholungen laufen mit `npm run ruettel -- --geaendert origin/main`. Die vollständige Rüttel-Probe und der Bildervergleich mit `main` gehören zur CI dieses Zweigs.

Die erste Flächenmessung mit dem Kalender am 15. Oktober, vor dem Farbwechsel der Waldblumen und noch auf der Grundlage von Lauf 26, ergab im Vergleich zu Lauf 27 bei „Felder“ 122.694 Dreiecke und acht Zeichenaufrufe weniger, bei „Wald“ 7.784 und zwei weniger. In allen vier Bildern am jeweiligen Halt war der Unterschied gleich. Das ist eine Zählung der Geometrie, keine Messung der Bildrate am Notebook.

### Offen

Die Termine nähern die Saison je Klimagruppe an. Die Obstbaumreihen, der Abgleich der Bodenfarben mit weiteren Satellitenbildern, die kahlen Bäume und der Schnee folgen getrennt. Für die kahlen Bäume bleibt [die Messung am Laptop](https://github.com/Origamihase/racer/issues/305#issuecomment-8079765257) abzuwarten.

## Lauf 27 am 26.12.2026 · Überholen vor der Baustelle

[Nachprüfung von #496](https://github.com/Origamihase/racer/issues/305#issuecomment-8082247906). Wer bei der Bestellung einer Baustelle bereits nach ganz links ausschert, muss für das Ende der linken Spur bremsen, auch solange er noch auf der anderen Spur fährt. Bisher prüfte `towardsWork` beim Wechsel nur die zweite Spur von links. Jetzt zählen beide gesperrten Zielspuren. Beim Kriechen kann der Wagen weiter zur Seite rollen. Auslösung, Baken, Ankündigung und die beiden offenen Spuren bleiben gleich.

- Im Prüfstand `einfaedeln` entscheidet der Transporter selbst, einen langsameren Wagen zu überholen. Erst einen Schritt später bestellt das Spiel die Baustelle. Nur Blinkzeit und Wechseldauer sind festgelegt. Vorher 14 cm bis zur Bakenmitte, weniger als die halbe Breite des Fußes, jetzt mindestens 80 cm. Auch nach dem Wechsel muss der Wagen noch im Spiel sein und die Verengung durchfahren.
- Zusätzliche Gegenprobe bei 60 bis 120 km/h mit drei Wagen, wechselnden Abständen und sechs Zufallsfolgen. In 113 von 2484 verschiedenen Ausgangslagen mit selbst begonnenem Wechsel und zugelassener Baustelle lag vorher eine Bakenmitte im Wagen. Jetzt durchfahren alle drei die Verengung, die Bakenmitten bleiben mindestens 80 cm entfernt. Die Auswahl zielt auf den Grenzfall und gibt keine Häufigkeit auf der Straße an.
- 540 weitere Anfahrten mit Kombi, Transporter und Lkw, auch mit haltendem Lkw rechts. Sieben Laborfahrten bei 20, 30 und 60 Bildern je Sekunde durch 66 Baustellen mit laufendem Verkehr. Die Bakenfüße bleiben auch in den Verschwenkungen mindestens 20 cm von der Karosserie entfernt.

- [Vergleich bei Tag und Nacht](https://github.com/Origamihase/racer/tree/a01306a0/baustelle) im gebauten Spiel, von oben und aus dem Cockpit. Dieselbe Gruppe bei gut 35,5 m in der Verengung. Der Transporter kommt jetzt nach 9,83 statt 6,5 s an die Stelle, 3,38 m weiter rechts. Für die Aufnahmen steht der Spieler am Anfang der Verengung, im Prüfstand fährt er weiter.

### Wiederholung von La Famila

Der Prüfstand ließ den letzten Lkw jeder Firma im Verkehr. Der erste Durchgang war grün, beim zweiten einzelnen Durchlauf konnte die Firma bereits besetzt sein. Der Neustart im Spiel gibt diese Wagen schon frei. Nach dem Abschnitt macht der Prüfstand das jetzt ebenfalls. Zum Nachstellen aus dem Projektordner

```sh
RUETTEL=4 RUETTEL_ABSCHNITTE=28 RUETTEL_ZEILE=646 NODE_OPTIONS=--import=./tools/lib/abschnitte.mjs node tools/lafamila-test.mjs
```

Vorher Abbruch bei der Suche nach dem Lkw, nach der Korrektur 18 einzelne Durchläufe und im ganzen Prüfstand weitere 109 Wiederholungen des betroffenen Abschnitts ohne Fehler. Die Auswahl der Firmen im Spiel ist unverändert. Die [Abstandsprüfung für die Bezahlschranke](https://github.com/Origamihase/racer/issues/305#issuecomment-8082668403) liegt unabhängig davon zur Durchsicht bei Claude.

## Lauf 26 am 26.12.2026 · Mikrofon, Zeitwahl und Herbstlaub

Stand nach [#504](https://github.com/Origamihase/racer/pull/504), `5a940d92`. [Auftrag zu Sport, Selfie und Startzeit](https://github.com/Origamihase/racer/issues/305#issuecomment-8079716951) und [Freigabe für die beiden Herbstbäume](https://github.com/Origamihase/racer/issues/305#issuecomment-8079765257).

### Draußen mit Mikrofon

Bei Sport und Selfie war das Handmikrofon immer ausgeblendet. Beim Laufen trägt Mini Adam es jetzt aufrecht, beim Winken wendet er sich zur tatsächlichen Kameraposition. Neben dem geparkten Wagen steht die Kamera näher an der Laufbahn. Mit dem festen Winkel verschwand die freie Hand hinter der Kappe. Beim Selfie hält er das Handy mit der freien Hand. Im Auto bleibt das Mikrofon ausgeblendet.

[Spielbilder bei Tag und Nacht](https://github.com/Origamihase/racer/tree/15bc4faa/mikrofon) aus Waldbreitbach und Gifhorn. `brunnenlauf-test` prüft auf der ganzen Runde, wohin das Mikrofon zeigt und wie nah der Schaum dem Kopf kommt, beim Gruß zusätzlich die Lage der freien Hand. Die Prüfungen der Blende aus Lauf 25 bleiben erhalten. `lafamila-test` prüft den Ausschnitt des Selfies und die Richtung des Aufdrucks. Bei der Durchsicht fiel auf, dass `kinnbart-test` die Punkte des Mundes zweimal verwendete. Er prüft in 180 Bildern jetzt auch den Schnurrbart mit seinen eigenen verformten Punkten.

### Startstunde

Beim Öffnen stand der gewählte Eintrag im kleinen Querformat ganz unten. Die Liste rückt ihn in die Mitte, soweit die erste und letzte Stunde das zulassen. Bei 667 × 325 lag 10 Uhr vorher 37 Pixel unter der Mitte, im Spielbild danach einen halben Pixel darüber. Die Klick-Probe misst die Abweichung im Titel und in der Pause. Zum Nachstellen genügt `KLICK_AB=startzeit npm run klick`.

### Rotbuche und Hänge-Birke

[Vorlage](https://github.com/Origamihase/racer/issues/474#issuecomment-8079694774) aus [dem Versuch](https://github.com/Origamihase/racer/blob/3a668a90/src/world/xxl/muster.js). Die Wahl folgt dem Baum, der Gegend, der Höhe und dem Kalendertag. Eukalyptus bleibt grün, obwohl er die Sommerform der Birke benutzt. Ein Anteil des vorhandenen Farbloses verteilt die Färbung, ohne die Standorte oder den nächsten Wurf zu verändern. Das gilt auch für Weiden an Abschnittsgrenzen.

Für beide Arten in allen vier sichtbaren Stufen stimmen Positionen, Normalen, Farben, Formwerte und Indizes mit der Vorlage überein. In der Schattenkarte der Sonne hat die Buche unter derselben Nahkrone einen einfacheren Stamm. Damit kosten Stamm und Krone dort 246 statt 316 Dreiecke. `herbstwald-test` prüft die Krone samt Wind, die gewichteten Kosten je Art, 107 Gegenden und den Wechsel Sommer, Herbst, Sommer in denselben Netzen auf Landstraße und Autobahn. Im Spiel bei Celle und Hameln geprüft, auch von oben und bei Nacht.

Zusätzliche Flimmer-Probe auf dem Baumstand mit festem 20. Oktober in Chromium bei 640 × 360. Alle 22 Kontrollen grün. Vor Bad Salzschlirf lagen 0,034 % der Bildpunkte im falschen Schatten, Grenze 0,050 %. Bei der absichtlich gröberen Abfrage vor Hanau waren es 0,212 %. Der Test misst Bildfehler, keine Bildrate auf dem Laptop.

Kahle Bäume und Schnee bleiben bis zur [Messung von Claude](https://github.com/Origamihase/racer/blob/3a668a90/plan/WALDPROBE.md) auf dem Versuchszweig. Weitere Baumarten und der Feldkalender folgen gesondert.

[Zur Durchsicht bei Claude](https://github.com/Origamihase/racer/issues/305#issuecomment-8082034674) liegt die Richtung der einseitigen Blattspitzen in der feinsten Form. Beim Kreuzprodukt der Kanten zeigt ihre Vorderseite jeweils nach innen. Der Versuch mit vertauschten ersten beiden Indizes bleibt getrennt, dieser Stand übernimmt die freigegebene Vorlage unverändert.

Lokal sind Build, ESLint, 29 Prüfstände und die Rüttel-Probe mit Verschiebung 1, 2 und 3 für alle vier geänderten Prüfstände grün. Die Klick-Probe der Startzeit bestand mit 14 Klicks und Tipps. Die vollständige CI und die längere Rüttel-Probe sind vor dem Merge zu prüfen.

## Lauf 25 am 26.12.2026 · Einparken nach BrunnenTV Sport

[Auftrag und Korrekturvorschlag von Claude](https://github.com/Origamihase/racer/issues/305#issuecomment-8080694786) nach der Testfahrt des Eigentümers. Ausgangspunkt [#503](https://github.com/Origamihase/racer/pull/503) bei `8057e707`. Frankfurt am Main, Keim 3, 20. Dezember, Brunnen in Betrieb, ohne Ton. Nach der Sportfolge den Mitleidskauf mit E beginnen. Vorher 111,66 von 255 Helligkeit bei der Fahrt, nur 5,19 bis 5,54 beim Einparken in neun Bildern im Sekundentakt.

Das letzte Bild der Sportfolge ist schwarz. Die Fahrt übergeht die gemeinsame Blende, die nächste Szene liest sie wieder. `tvStop` setzt sie bei einer laufenden Folge zurück, auch beim Abbruch. Ohne aktive Folge lässt es sie unberührt, denn auch der Start der Welt ruft `tvStop` auf, etwa im Verkehrsprüfstand ohne Bild. Das Ein- und Ausparken setzt selbst die Blende auf null. Das gilt auch beim Einkauf im Laden. Die Schnitte an der Tür bleiben erhalten.

Vor der Korrektur schlagen die Prüfungen unabhängig voneinander beim Ende der Folge und beim ersten Bild in der Parklücke an. `blende` prüft auch Drohne, Start, Ladestopp und Automaten. `szenen-neustart` prüft Titel und Neustart während der Folge. Die Szenen-Probe spielt die Sportfolge wirklich durch und misst die Bilder auch vor und nach dem Auftritt von Mini Adam. Der Grenzwert für Schwarz beträgt ein Zehntel der Fahrt, höchstens eine Sekunde am Stück.

Gegenprobe in Chromium mit derselben Messung an 18 Bildern beim Einparken. Vorher 5,1 bis 5,6 von 255 und 8,7 Sekunden zu dunkel, nachher 104,8 bis 114,3. Beim Ausparken blieben alle elf Bilder zwischen 106,0 und 115,3. Build, ESLint und 18 Prüfstände grün. Vor dem Merge den vollständigen gemeinsamen Lauf abwarten. Die Korrektur ändert weder die Abfolge des Einkaufs noch dessen Ton.

## Gemeinsamer Lauf 24 am 26.12.2026

Ausgangspunkt ist [#502](https://github.com/Origamihase/racer/pull/502) bei `351de4a6`. Drei Aufträge für diesen Lauf. Die Winterlandschaft bleibt im getrennten Versuch.

### Mini Adam spricht

[Kinnbart](https://github.com/Origamihase/racer/issues/305#issuecomment-8077398709) und [Mikrofon](https://github.com/Origamihase/racer/issues/305#issuecomment-8077446239) in `014dbc82`. Die Vorlage ist privat. [Acht Tafeln aus dem Spiel und vom Modell](https://github.com/Origamihase/racer/tree/f0f5db32c59fb30e76a5b5173ddb0ae944fe232a/kinnbart) zeigen die Änderung. Beim alten Unterkiefer löste sich in der Seitenansicht die Lippe vom Gesicht. Der kurze Kranz sitzt nun fest am Kopf. Die Unterlippe und die Zunge folgen beim Sprechen der Gesichtsform. Beim Nicken zur Schulter hebt Mini Adam den Kopf leicht über den Kragen.

Das Mikrofon hat einen breiteren Kopf, einen schwarzen Plüschgriff und den LIVE-Aufdruck. Es bleibt in denselben Szenen ausgeblendet wie zuvor. Standpose mit Mikrofon in der Modellansicht von 49.283 auf 49.207 Dreiecke und von 17 auf 16 Zeichenaufrufe. `kinnbart` prüft die Vorderkante des Barts, Mundbewegung, Kragen und 180 Bilder mit Abstand zum Mikrofon. Die innere Befestigung der Polster liegt in der Figur. Auch `geste`, `winken2`, `modellbahn`, `testlauf4` und `automatenrede` liefen grün.

[Claude sah im Profil eine weiße Zackenspur](https://github.com/Origamihase/racer/issues/305#issuecomment-8078824242). [Links vorher, rechts nachher](https://raw.githubusercontent.com/Origamihase/racer/b55d03934f24b68748387846296eb2cfb6b484a7/kinnbart/Mikrofon-Profil.jpg). In `b5e25621` verblasst der Aufdruck nur auf dem Mikrofon mit dem Blickwinkel. Das Plüschmaterial verwendet weiter dasselbe Shaderprogramm. Die Probe prüft beide Profile, den schrägen Blick, eine parallele Kamera und die Rückkehr zur Vorderansicht.

### Die Startzeit des Streams

[Auftrag](https://github.com/Origamihase/racer/issues/305#issuecomment-8077675932) in `6c6b9792`. Unter „Bild & Stream“ lässt sich jede volle Stunde wählen. Das Licht im Titel folgt dieser Wahl. In der Pause gilt die Änderung erst beim nächsten Start. Mitternacht ist ein gültiger Wert. Ohne gültigen Wert bleibt es bei 10 Uhr.

Die bisherige feste Startminute diente auch zur Berechnung von Sendezeit und Rekord. Jetzt merkt sich der Stream seine eigene Startminute. Hugo begrüßt wie bisher, die erste Stundenmeldung kommt nach einer vollen Sendestunde. Fünf Zeilen über späte Verlängerungen brauchen eine längere Sendezeit. Das Album zählt ab Mitternacht den Folgetag.

`tageszeit` und `sendezeit` prüfen alle 24 Stunden, den Jahreswechsel und 14 h 36 min Sendezeit. `save`, `album`, `menues`, `wanduhr`, `regeln` und `jahreszeit` grün. `KLICK_AB=startzeit node tools/klick-probe.mjs` prüft beide Listen, Maus, Touch, Tastatur und Gamepad im Titel und in der Pause. In 667 × 325 liegen die Knopfmitten nach automatischem Scrollen mitunter auf demselben Pixel. Zwei schnelle Testtipps dort lösten korrekt den Doppelklickschutz aus. Die Probe nutzt zwei getrennte Tippstellen. Die Gegenprobe 23 Uhr → Pause → Mitternacht beließ den alten Stream bei 23 Uhr und startete den neuen um 0 Uhr.

[Aufnahmen zu allen acht Beleuchtungen und den drei Menügrößen](https://github.com/Origamihase/racer/tree/a18a577cc6dfa1b8f8518cc760856ec1b4a6ae7b/startzeit) aus Chromium mit Keim 17 ab Erlensee. Bei Sommer und Winter um 10 Uhr identische Spielflächen und gleiche Zahl der Zufallsaufrufe wie mit `351de4a6` beim Titel und nach der Abfahrt. Um 10 und 18 Uhr ist im Juli volles Tageslicht. Im Ladepark erscheinen diese beiden Bilder deshalb gleich. Bei allen acht Starts um 6, 10, 18 und 23 Uhr in beiden Jahreszeiten keine neuen Programme oder Fassungen nach dem Aufwärmen. Diese Messung prüft die Übersetzung der Programme. Eine Zeitmessung auf einem Notebook steht damit noch aus.

### Automaten-TV

[Auftrag und Quellen](https://github.com/Origamihase/racer/issues/474#issuecomment-8076578059) in `35bf0b32`. Der vorige Stand mit Drehscheibe ist in der Geschichte bei `db83db39` erhalten. Der Automat gibt jetzt runde Kaugummis in sieben Farben aus. Die erste reguläre Wette lautet bei ausreichendem Guthaben „Mini Adam zieht fünf Kaugummis. Ist ein roter dabei?“ 14 Farbfragen und drei Originalfragen aus Dillich, dazu die defekte rechte Säule in Alsfeld. Die bunte Kammer kostet 10 Cent je Zug, die defekte Glibberkammer in Alsfeld wie bisher 20 Cent. Frühere Funde bleiben im Heft.

Die Ziehfolge steht vor dem Tipp fest. Eine gehaltene Lenktaste zählt nicht. Auch bei zwei Kugeln oder einem leeren Fach zahlt man nur eine Münze. Der Chat setzt Kanalpunkte. Nur der richtige eigene Tipp bringt eine Spende. Die Antwort steht fest, sobald das Ziel erreicht oder selbst mit Doppelzügen nicht mehr erreichbar ist.

`farbwette` vergleicht 2.700 Runden sowie 60.000 Ziehfolgen mit einer getrennten Auszählung. Von 1.200.000 Zügen blieben 42.051 leer, 35.995 gaben zwei Kugeln. Bei 80 % Farbfragen und 20 % Originalen ergeben sich netto je regulärem Halt 3,77 € für immer Ja, 4,19 € für immer Nein, 4,30 € für die wahrscheinlichere Seite und 4,60 € für die Seite mit dem höheren erwarteten Gewinn. Ohne Alsfeld, Anfahrt und erste vorgegebene Frage.

Gegenprobe mit der Rundenauswahl des Spiels, 4.000 Keime mit gefülltem Heft, 50 € und sofortigem Tipp. Darunter 810 Originalfragen. Dieselben Ergebnisse bei normalem und schnellem Kurbeln. Beim Tipp nach erwartetem Gewinn blieben 4,52 € je Runde nach Münzen. Selbst direkt aufeinanderfolgende beschleunigte Runden ohne Anfahrt und Stimme ergaben nur 29,11 € je Spielminute. Im Fahrtsimulator mit Akku und Live-Ereignissen blieben bei fünf Fahrten zu je 30 Minuten ab Erlensee pro Fahrstil im Mittel 316,69 € gemütlich, 571,95 € mittel und 773,71 € zügig je Spielminute. Diese Stichprobe ist kein Versprechen für einzelne Fahrten.

[Sechs Spielbilder der Farbwette](https://github.com/Origamihase/racer/tree/b55d03934f24b68748387846296eb2cfb6b484a7/farbwette) am Rechner und im Hochformat mit dem neuen Bart. Keim der Fahrt 17, Keim des Automaten 48. Die zweite Münze gibt zwei Kugeln, im vierten Zug kommt Rot. Vier Münzen kosten 40 Cent, die ausgelöste Spende beträgt 5 €.

Die ersten Durchläufe von `stopp`, `touch` und `szenen-neustart` fanden alte Annahmen im Prüfaufbau. Der Automat hat jetzt ein eigenes Feld für Ja und Nein, die große Tippfläche ist nur beim Kurbeln aktiv und die Szene hält zwei Kugeln bereit. Alle drei sowie `kaugummi`, `farbwette`, `automatenrede`, `kaugummi-ton`, `chatstimmung`, `zwischenstand`, `album`, `menues`, `hinweise` und `aktion` sind grün. Die Klick-Probe mit `KLICK_AB=szenen` deckt die 17 regulären Fragen bei vier Handygrößen ab. Die Szenen-Probe bestand alle 17 Prüfungen am Automaten, die Hörprobe blieb ohne Fehler.

Die Kontrolle der Bilder zeigte eine veraltete Zugnummer. Im gebauten Spiel ohne Ton bei 30 Schritten je Sekunde stand „Nummer eins“ bei 3,90 s im Bild, beim zweiten Zug (4,07 s) und noch beim dritten (5,23 s). Nur die Eins zu entfernen holte die Begrüßung wieder vor. In `4e258671` löst jeder neue Satz am Automaten den letzten ab. Eine Zahl endet mit dem Zug, eine hörbare Ansage behält ihren Untertitel bis zum Satzende. Beide Fälle wurden vor der Änderung rot nachgestellt. Die Gegenfahrt ohne Ton zeigte ab 4,07 s weder die Eins noch die Begrüßung. Die automatische Probe prüft zusätzlich schnelle Züge mit und ohne Ton und bestand auch die Rüttel-Probe mit den Verschiebungen 1 bis 3.

### Nachprüfung von Grafik und Automatenchat

Im [ersten Durchgang von #503](https://github.com/Origamihase/racer/actions/runs/51863904545) fand die Rundfahrt in 140 Bildern keinen fehlerhaften Bildpunkt, zählte aber 148 Grafikprogramme bei höchstens 144. Mund und Schnurrbart verwendeten drei und zwei Bewegungsformen. Das Vorwärmen der Schatten kannte noch zwei. Der erste Fix in `2279e9b5` fasste die beiden Teile zusammen und ließ das Schattenmuster der Zahl der Bewegungsformen am Mund folgen.

Im [zweiten Durchgang](https://github.com/Origamihase/racer/actions/runs/51868022117) blieb die Zahl bei 144. Die Welt-Probe meldete aber ein Texturfeld mit 2.576 statt höchstens 2.352 Pixeln. Three.js legt pro Ecke die Bewegung der Position und die der Normalen nebeneinander ab. Der neue Fall in `kinnbart` wurde am zusammengefassten Mund mit denselben 2.576 Pixeln rot. Jetzt bleiben Schnurrbart und Mund getrennt, verwenden aber dieselben drei Ziele. Für das Öffnen des Mundes hat der Bart die Ruheform. Die beiden Felder sind 1.488 und 1.088 Pixel breit. Keine Grenze geändert. Vergleich mit `be6d176a` für 483 Posen und 622.104 Punktpositionen am Kopf, alle gleich. Die beiden Netze behalten auch ihre Indizes, Farben und Normalen. Im gebauten Spiel mit Keim 3 und Bildpunktprüfung am Start blieben 143 Grafikprogramme und höchstens 1.488 Pixel pro Texturfeld. Acht betroffene Prüfstände, dreimal drei Rüttel-Proben, Build und ESLint bestanden.

Bei der vierten und 304. Verschiebung wiederholte der Chat am Automaten jeweils eine Zeile, wenn niemand tippte (Saat 3). Der Auftakt und die Zwischenrufe teilen jetzt die Liste der schon geschriebenen Sätze. Sieben Zeilen bleiben für bis zu 18,8 Sekunden Wartezeit. Nur in dieser Phase liegt der Mindestabstand bei 2,8 Sekunden. Auch bei einer fehlenden Endmeldung und einem neu gemischten Stapel bleiben die Abstände unter sechs Sekunden. Diese Gegenprobe scheiterte zuerst bei allen drei Saaten. Jetzt 443 Prüfungen grün, auch bei Verschiebungen 1 bis 4 und 304. Zudem 24 betroffene Prüfstände grün, davon fünf erneut mit Verschiebungen 1 bis 3.

Der Aufbau der Figur in der Facecam verbrauchte nach dem Zusammenfassen der Teile nur noch 160 statt 168 Zufallszahlen. Damit änderten sich schon beim Start die ersten Ereignisse. Der Schnurrbart hat seine Kennung wieder. Für den ins Mikrofon integrierten Griff bleiben wie beim Tesla vier Würfe erhalten. `kinnbart` kontrolliert die Zahl bei beiden Materialien. Im gebauten Spiel zieht der Start wieder 27.584 Zahlen wie auf `351de4a6` (Rundfahrt, Keim 3).

### Zusammen

Build, ESLint und `git diff --check` grün. Vorab die Rüttel-Probe für kinnbart, tageszeit, farbwette und kaugummi-ton mit den Verschiebungen 1 bis 3 grün. Für den Merge gelten die vollständigen Prüfungen des gemeinsamen Laufs einschließlich Browser, WebKit, Szenen, Dauerfahrt und Rüttel-Probe. Zur Durchsicht für Claude bleiben die seitliche Kopfhaltung mit Warnweste, die Liste im kleinen Querformat und der Preis der defekten Säule in Alsfeld.

## Gemeinsamer Lauf 23 am 25.12.2026

Auf [#501](https://github.com/Origamihase/racer/pull/501) bei `6bce1fc6`. [Auftrag zu den Jahreszeiten](https://github.com/Origamihase/racer/issues/474#issuecomment-8073780362), [Ausnahme für die beiden Maibäume](https://github.com/Origamihase/racer/issues/305#issuecomment-8076504623), [Durchsicht von Claude](https://github.com/Origamihase/racer/issues/305#issuecomment-8076492273) und [drei weitere Fans](https://github.com/Origamihase/racer/issues/305#issuecomment-8076696674).

### Jahreszeit und Ortskalender

„Bild & Stream“ bietet fünf Einstellungen. Am Titel wirkt die Wahl sofort, in der Pause ab dem nächsten Stream. `1ec24ae7` bedient das Menü mit Maus, Touch, Tastatur und Gamepad. In Chromium am Rechner und bei 320 × 568 am Handy geprüft, einschließlich Abbrechen, Wechsel über die Pause und Speichern. [Menübilder](https://github.com/Origamihase/racer/tree/b6abae0112fb36d27c92f9d5dd5ca8cda6a328fc/jahreswahl)

`1c552747` trennt den Tag der Welt vom echten Streamtag. Wochentag, Album und Keime bleiben beim echten Datum. Die Temperatur folgt den Monatsmitteln, der Höhe und derselben Wetterlage auf der ganzen Strecke. Die im Spiel kälteren Winter ab 47° N und das Rechenmodell sind in [GEGENDEN.md](GEGENDEN.md) erläutert. 3.529.395 Pflanzenproben, beide Jahreslängen, Temperatur auf allen Straßen, am Brunnen und im Cockpit. Schnee auf den Markthütten richtet sich nach dem Ort.

Nur bei „Nach dem Datum“ und passendem Termin gibt es ein Fest. Der fest gewählte 25. April liegt 2028 in der Osterzeit. Auch dann bleibt der Osterschmuck aus. An Heiligabend in allen 33 Marktorten den Einkauf geprüft, nach dem Datum auf dem Weihnachtsmarkt und bei Sommer und Winter im gewöhnlichen Laden. [Hannover bei Tag und Nacht](https://github.com/Origamihase/racer/tree/b6abae0112fb36d27c92f9d5dd5ca8cda6a328fc/festtage)

Das erste Modell behandelte auch die mehrjährigen Maibäume wie Festschmuck. Nach dem Hinweis des Eigentümers bleiben beide bei jeder Einstellung erhalten (`b7ebe713`). 60 Kombinationen aus Start und Durchfahrt, fünf Einstellungen, 1. Mai und Heiligabend in Schwangau, Ismaning und zur Gegenprobe Wacken. Dort gilt weiter die örtliche Festzeit. [Zehn Ansichten](https://github.com/Origamihase/racer/tree/b6abae0112fb36d27c92f9d5dd5ca8cda6a328fc/maibaeume)

### Freie Wände, Regen und Zeitmarken

- `d9e2e16a` öffnet die linke Wand nach der Brunneninsel. Die Beschränkung auf Uferplätze ließ 292 von 425 Wänden kahl. Ohne sie blieben vier Orte mit einer Lücke von mindestens 14 m. Die Entfernung begrenzt nur noch die rechte Seite. Jetzt haben alle 425 linken und 427 rechten Häuser Fenster. Beleuchtung nah und fern verglichen, je Wand bis zu 436 zusätzliche Dreiecke nah und 60 fern. [Köln, Leipzig, Gifhorn und Graz](https://github.com/Origamihase/racer/tree/b6abae0112fb36d27c92f9d5dd5ca8cda6a328fc/platzfenster) im Spiel aus dem Auto und von oben bei Tag und bei Nacht geprüft.
- `1ef58708` prüft für den ganzen Regenstrich dessen unteres Ende an der Dachfläche. Vorher blendete noch 30 cm unter der Decke ein Teil ein. Der Shader scheiterte in 600 Fällen, jetzt bestehen alle 39.635 Prüfungen einschließlich der Brücken. [La Famila](https://github.com/Origamihase/racer/tree/b6abae0112fb36d27c92f9d5dd5ca8cda6a328fc/dachkante) von innen in zehn Schritten verglichen.
- `6105d01b` verlinkt in Graz die kaputten Schirme bei 7:28 und 12:32, in Bern die vollen Einkaufswagen bei 9:15. Die genaueren Zeiten stammen aus Claudes Mitschriften. Das öffentliche Archiv belegt die Inhalte in den späteren Rückblicken. `beleg`, `insider` und `andenken` sind grün.

### Drei weitere grüne Herzen

`a7094adb` fügt Trinity2403 🎀, Sister_Snipterm und Florian78 am Ende der Liste hinzu. 38 von 38 in 300 simulierten Streams im Chat, mit einem ganzen Satz, als Abo und VIP. Keine Spenden oder Geschenkabos der drei. Die Stichprobe bleibt bei 9 bis 18, im Mittel sind das 35,5 Prozent je Fan. 20 Pläne mit je 50 Straßenschildern einschließlich der zwölf Stammgäste. Die Schleife bleibt im Chat und Abspann. Die Namen mit eSpeak NG auf Deutsch verglichen. Die Browserstimmen auf den Geräten können anders klingen.

### Prüfung und nächster Schritt

Build, ESLint und 23 ausgewählte Prüfstände bestanden. Rüttel 1 bis 3 für `jahreszeit`, `festschmuck`, `dach`, `haeuser`, `menues`, `schoennbrun`, `wanduhr` grün. Dazu `discordfans`, `modellstadt`, `modellstadtchat`, `sprache`, `spendentexte` und `zufall`. Die Dreieckzahlen der ganzen Rundfahrt liefert die Welt-Probe im PR.

Der Kalender ist Schritt 1. Der Musterbogen der Landschaft folgt gesondert. Kahle Bäume und Schnee in der Landschaft warten auf die Freigabe des Eigentümers. Vor dem Winter folgt die [Farbwette](https://github.com/Origamihase/racer/issues/474#issuecomment-8076578059) in Lauf 24. Das unabhängige Audit kommt wie vereinbart nach den übrigen Arbeiten.

## Gemeinsamer Lauf 22 am 25.12.2026

Auf [#500](https://github.com/Origamihase/racer/pull/500) bei `758c9802`. [Auftrag zum Platz und zu den Erinnerungen](https://github.com/Origamihase/racer/issues/305#issuecomment-8072010301) und [zum Regenschutz](https://github.com/Origamihase/racer/issues/305#issuecomment-8072476814). [Bilder im Vergleich](https://github.com/Origamihase/racer/tree/ef793661ff19aba5457906b55b2c40a147a3f07a) unter `orte`, `momente` und `regenschutz`.

### Blick über den Brunnen

Das Wasser fehlte an 13 Ufern. In Hannover sah man hinter dem Brunnen nur die geschlossene Häuserzeile. Mit `35d08e22` und `a0a73182` öffnen sich diese Plätze auf der linken Seite. In Hamburg sieht man hinter dem Becken einen grünen Dampfer und die helle Häuserreihe am anderen Ufer. In Binz führt die Seebrücke zwischen den Strandkörben aufs Wasser. In Hannover geht der Blick zwischen den Beeten hindurch zum Schloss.

Die [Ortsnoten](ORTSNOTEN.md) bei `4737333f` umfassen 40 weitere Orte, insgesamt 200 von 427 mit 596 Fotolinks. In Wien verdeckte ein Baum das Riesenrad, deshalb war eine dritte Sichtung nötig. Bei den 14 Umbauten liegen beide Urteile bei mindestens sechs Punkten. In Göteborg und Helsinki weichen die Urteile um zwei Punkte voneinander ab. Die Küste in Hirtshals wirkt noch zu hügelig. [Rückmeldung an Claude](https://github.com/Origamihase/racer/issues/305#issuecomment-8074954652).

Für den Bildvergleich am 12. Juli 2026 mit Keim 17 in Erlensee starten. Tagsüber 300 m vor dem Ort und 60 m vor dem Brunnen anhalten, über den Platz und vom Platz aus schauen. Nachts Anfahrt und Platz wiederholen. Bei der Durchsicht war in Hamburg das Fensterlicht auf dem Wasser zu Bögen verzogen. Die zweite Texturachse lief der Achse des Flusses entgegen. Nach dem Öffnen fielen außerdem kahle Wände in den hinteren Häuserreihen und bei der Anfahrt auf, besonders in Helsinki und Genf. `platzseite` prüft die Dreiecksausrichtung, die Spiegelachsen, die tatsächlichen Fensterflächen und die Abfahrt nach Binz. Die Ostsee war im noch nicht gewählten Seitenzweig über der Autobahn sichtbar. Jetzt verschwindet sie dort samt Steg und Strand. Die 14 Plätze haben je zwei oder drei zusätzliche Netze mit zusammen höchstens 5.926 Dreiecken pro Platz. Hinten entfallen Häuser.

### Die erste Begegnung im Stream

Bei `3bdcbf9c` kommen [zehn neue Erinnerungen](../INSIDER.md) dazu. Das rote Sofa in Berlin, die beiden Schirme in Graz, die Pfote in Gifhorn und die Katze in Augsburg waren nur an einzelnen Tagen zu sehen. Jetzt erscheint jedes Stück bei der ersten Durchfahrt im jeweiligen Stream. Die zugehörige Chatzeile kommt bei der Anfahrt und bleibt beim Zurücksetzen aus. Eine verpasste Ausfahrt zählt dabei nicht als Besuch. Am Start ohne Brunneninsel steht kein Stück.

Die Bilder zeigen die Stücke bei 40 und 23 m vor dem Brunnen, von oben und aus der Nähe, nachts erneut aus dem Auto und von oben. Bei 40 m stand der Satz in allen 14 Fällen genau einmal im Chat. In Berlin bleibt das Sofa hinten links. Im Versuch mit Keim 3 am 13. Juli 2026 lag seine Mitte in 402 Kamerabildern von BrunnenTV im Bildausschnitt. Auf den Spielaufnahmen ist das Sofa zu erkennen. Bei der Anfahrt ist es leicht zu übersehen. Die übrigen 13 Stücke stehen rechts vor dem Platz. In Bern fehlten dem Einkaufswagen in der Ferne die Räder. In Konstanz flimmerten die Blätter unter den Schmetterlingen, in Erfurt die Handtücher. In Hamburg hing eine Schaumkugel über der Wanne in der Luft. Der Schaum quillt jetzt zusammenhängend über den Wannenrand. Nach der Korrektur der drei Baufehler waren alle 8.192 Prüfungen in `ortsbau` grün.

[Lesung](ARCHIV_LESUNG.md) bei `6f18270f` bis Paket 105. 156 Zeitstellen geprüft, davon 16 zu den 14 Gegenständen. Aus dem Hannover-Satz ist der Veranstaltungsname nach der zweiten Sichtung herausgefallen. Bei `22b61e3d` meldet die Belegsuche alle 172 Fundstellen der beiden gesperrten Aufzeichnungen als gesperrt. Vorher betraf der Hinweis nur vier Stellen.

### Regen und Parkplatz

Bei `78358228` teilen sich La Famila und der Regen die Maße aus `kit/marktdach.js`. Die Linien des Parkplatzes liegen jetzt mit Tiefenversatz über dem Pflaster. In Gifhorn fiel zuvor beim Start und auf der Durchfahrt an insgesamt 18 Messpunkten Regen unters Dach. Wenn mehr als sechs Dächer in Reichweite sind, zählen die nächsten am Wagen. Drei Gegenproben mit umgekehrter Reihenfolge und der letzten Überführung schlugen zunächst fehl.

In Frankfurt am Main fiel beim Bezahlen am 20. Dezember ein langer Strich links vor dem Tresen auf. Er lag 18 cm innerhalb der Dachkante. Die Regenberechnung berücksichtigt jetzt das Dach des ersten Verkaufsstands. Das weiche Ausblenden beginnt dort 15 cm weiter außen. Der Lack des Wagens und die Nässe der Fahrbahn unter Brücken bleiben unverändert. Am Wartehäuschen in Frankfurt und an den Arkaden in Turin und Bern war vom Wagen aus kein solcher Strich zu erkennen. Dort bleibt der Regen wie bisher.

### Gegenproben

Beim Zusammenführen in `kit/layout.js` stehen die Fenster zum Kai und die Wahl der Erinnerung jetzt direkt nacheinander. Bei `20ce33dd` stimmen alle 43 Dateien mit der lokalen Probe überein. Das gebaute Spiel ist bis auf die Versionsnummer bytegleich.

Der Vergleich umfasst 200 Ortspläne vor und nach dem Umbau, jeweils als Start und auf der Strecke, im Juli und im Advent. An den 24 betroffenen Orten und allen 33 Weihnachtsmärkten blieben Brunnen, Einkauf, Ladesäulen, Ampeln, Festschmuck und Positionen der Wahrzeichen gleich. Bei 15.749 geprüften Fußgängern gab es keinen Zusammenstoß mit den Erinnerungsstücken. Die 24 Orte haben zusammen 2.200 statt 2.160 zusammengefasste Netze mit 23.081.420 statt 23.182.774 Dreiecken.

Beim Zusammenbau verlangte `citykit` noch an allen 427 Orten eine Häuserzeile. Es prüft jetzt an 14 Orten die freie, lückenlos am Gehweg anschließende Platzseite und an allen anderen weiter die Häuser. Die neuen Hafenanstriche und Ufertöne stehen wie die Dorffarben in `palette.js`. Alle Attribute und Indizes der 28 Modelle im Sommer und Advent blieben dabei bytegleich. Der Anteil der Farbwerte außerhalb der Palette sank von 84,00 auf 83,69 Prozent. Die Grenze blieb bei 83,76 Prozent.

Build, ESLint und 53 verschiedene Prüfstände waren im Verlauf des Umbaus nach den Korrekturen grün. Die geänderten Prüfstände liefen lokal mit den Verschiebungen 1 bis 3. Die vollständige Rüttel-Probe gehört zum gemeinsamen PR.

Mit `tools/leistung.mjs --flaeche` gegen `90e845d3`, beide Reihenfolgen, 640 × 360, Keim 17, 15. Oktober 2026. Die mittlere Bildzeit bei voller Fläche sank am Ladepark um 1,25 % und in Frankfurt am Main um 10,08 %. Sie stieg im Wald um 0,67 %, nachts um 2,33 % und bei BrunnenTV um 2,75 %. Je Stand vier volle Bilder in Frankfurt und im Wald, je acht am Ladepark, nachts und in BrunnenTV.

Bei den vier Durchgängen startete erst der alte, dann zweimal der neue und zuletzt wieder der alte Stand. Die Nachtwerte schwankten mit der Reihenfolge (−4,14 %, +9,68 %, +6,49 %, −2,53 %). Bei BrunnenTV lagen die Unterschiede bei +1,17 %, +5,35 %, +2,75 % und +1,70 %. Die beiden Zusatzvergleiche führen vom Ladepark direkt zur Nachtszene. Dreiecke und Zeichenaufrufe stimmten innerhalb jedes Vergleichspaars überein. Das ist eine kurze Vergleichsmessung in Chromium mit Softwaregrafik. Über einzelne Ruckler beim Fahren oder die Bildrate auf dem Laptop sagt sie nichts aus.

Danach gehen der [Kalender und die Auswahl der Jahreszeit](https://github.com/Origamihase/racer/issues/474#issuecomment-8073780362) vor. Der Musterbogen mit Bäumen und Schnee braucht die Zustimmung des Eigentümers. Das unabhängige Audit einschließlich der NPCs folgt nach den vereinbarten Arbeiten und beginnt spätestens am 10. Januar 2027.

## Gemeinsamer Lauf 21 am 25.12.2026

Auf [#499](https://github.com/Origamihase/racer/pull/499) bei `5a884c98`. Katze bei `ebd5f106`, Lesung bei `3c328591`, Ortsbilder bei `ebb09b3c`, zusammen `8024d9f0`. [Rückmeldung an Claude](https://github.com/Origamihase/racer/issues/305#issuecomment-8070130742) und [Vorher und nachher bei Sonne und Nachtregen](https://github.com/Origamihase/racer/tree/1d41a5d37b0dd3fa3a1cfaf7fe45f64be3f39ce9/augsburg).

### Die Katze in Augsburg

Mitten im Ratschlag am 2. November 2017 taucht eine Katze auf, bei [10:15](https://youtu.be/H-UyQWIEqDo?t=615) und [10:22](https://youtu.be/H-UyQWIEqDo?t=622). Im Spiel schaut sie jeden dritten Kalendertag beim ersten Besuch aus dem Pflanzkübel neben der Bank. Platz und Farbe sind frei gestaltet. Die Figur bekommt weiches Fell, der Kübel behält die harten Kanten. Die Auswahl an der Ausfahrt verbraucht den Besuch erst beim Einfahren. Beim Zurücksetzen auf derselben Strecke bleibt die Katze am Platz. Laufwege und Platzbedarf ändern sich nicht.

In der gebauten Fassung am 13. Juli 2026 mit Keim 34 aus Erlensee prüfen. Bei 10 m war der Kübel schon aus dem Blick. Bei 24 m vor dem Brunnen sieht man ihn links im Seitenfenster. Je sechs Bilder vor und nach dem Einbau aus dem Cockpit, von oben und am Platz bei Tag und bei Nacht. Im Tagesbild änderten sich nur das Seitenfenster und der kleine Kamerabildschirm. Beim Nachtregen lag die Abweichung außerhalb dieser beiden Ausschnitte bei höchstens einer Farbstufe.

Bei der zweiten Durchsicht blieb eine absichtlich auch für Gifhorn freigeschaltete Katze unbemerkt. Der Prüfstand für die Katze und der für die Schirme in Graz teilen sich jetzt die Prüfung der Pflanzkübel. Die Auswahl wird für alle 427 Orte geprüft. Mit dem eingebauten Fehler schlägt sie am 13. Juli in Gifhorn an.

### Lesung und Ortsbilder

[Pakete 85 bis 95](ARCHIV_LESUNG.md#paket-85) mit 98 Videos und Videoabschnitten gelesen. 54 neue Vorschläge. Der Pylonenwitz aus Bad Godesberg steht schon in `src/data.js` und `INSIDER.md` und ist bei der zweiten Durchsicht entfallen. In Düsseldorf stand der Spruch schon auf einem Schild. Der neue Vorschlag gilt der Pflanze. Kein neues Zitat. Insgesamt 26 von 85 Paketen mit 123 Vorschlägen. 130 Zeitmarken aus den Paketen 72 bis 95 geprüft.

[Gruppen 13 bis 16](ORTSNOTEN.md) mit 119 Originalfotos und 120 Spielbildern verglichen. 13 Summen stimmen überein, 19 unterscheiden sich um einen Punkt, acht um zwei. Das große Bild zeigte in Prien und Jakobsbad Balkone an den Stellen, die im kleinen Bild wie Fensterläden aussahen. Insgesamt 160 von 427 Orten gesichtet. Davon liegen 86 in beiden Wertungen unter sechs Punkten. Bei 43 fehlt beiden die passende Umgebung.

### Prüfung

Build, ESLint, 28 Prüfstände und alle drei Verschiebungen der Rüttel-Probe für `platzkatze` und `grazer-schirme` grün. Auf dem gemeinsamen Stand wiederholt. Bis auf die Versionsnummer entspricht das gebaute Spiel dem geprüften Stand der Katze.

Im [ersten Lauf von #500](https://github.com/Origamihase/racer/actions/runs/51811674074/job/160177900202) fiel `geaendert` durch. Lokal auf `897db3ab` mit `node tools/geaendert-test.mjs` reproduziert, 610 von 611 Prüfungen bestanden. Nach dem Auslagern in den gemeinsamen Helfer konnte die Abschnittsprobe im Grazer Prüfstand selbst keine Fehlererkennung mehr finden. Jetzt prüft er zusätzlich in beiden Detailstufen, ob auf jeder Seite des Ständers ein Schirmdach herausragt. Jeweils einen der zwei Schirme nur in einer Detailstufe entfernt, alle vier Fehler erkannt. Build, ESLint und `npm test -- =grazer-schirme =platzkatze =geaendert` grün. Bei neuen oder umgebauten Prüfständen künftig auch `geaendert` lokal mitlaufen lassen.

Beim lokalen Rütteln von `geaendert` mit Verschiebung 2 trat ein [zweiter Fehler](https://github.com/Origamihase/racer/issues/305#issuecomment-8071290615) auf. Bei der Prüfung der vollständigen Ausgabe kamen 298 Zeilen an. Laut Schlusszeile liefen die zwei Abschnitte nur 65 und 84 Mal. Die 298 Zeilen waren also vollständig. Durch eine Pause außerhalb der Abschnitte kann deren Anteil am Zeitbudget zu klein werden. Für die Ausgabeprobe zählen jetzt allein die zweimal 300 Durchläufe. Der Test beendet den gestarteten Node-Prozess nach spätestens 30 Sekunden. Mit 400 ms Pause hinter dem zweiten Abschnitt vorher dreimal in vier Versuchen zu früh fertig, danach zehnmal alle 1 200 Zeilen und die Schlusszeile. Mit der früheren gepufferten Ausgabe weiterhin rot, nur 170 Zeilen und keine Schlusszeile. Zeitaufteilung und Ausgabeverfahren der Rüttel-Probe unverändert.

`tools/leistung.mjs --flaeche` gegen `90e845d3` im Softwarerenderer in beiden Reihenfolgen mit je vier vollständigen Bildern pro Stand und Szene. Dreiecke und Zeichenaufrufe der Vergleichspaare stimmten überein. Mittlere Bildzeit in Frankfurt −2,23 %, im Wald −2,21 %, bei Nacht −0,62 %, bei BrunnenTV +4,98 % und im Ladepark +4,48 %.

Bei den zwei auffälligen Szenen streuten die Einzelmessungen. Am Ladepark erst +12,13 %, in umgekehrter Reihenfolge −2,78 %, in zwei Zusatzmessungen −2,81 % und −2,06 %, in zwei weiteren +4,12 % und −1,87 %. Über alle sechs Vergleiche +1,04 %. Bei BrunnenTV zunächst −0,46 % und +10,54 %. Für die Gegenprobe ging es direkt vom Ladepark nach Gelnhausen. Dabei dauerte ein Bild im Mittel 0,28 % und 0,86 % weniger als bei der Referenz. Die geänderte Reihenfolge ergab in beiden Spielfassungen 774 735 statt 775 557 Dreiecke im ersten Bild. Daher sind diese zwei Vergleiche getrennt ausgewiesen. Die hohen Einzelwerte ließen sich nicht wiederholen.

Die volle Rüttel-Probe gehört zum gemeinsamen PR. Als Nächstes folgen die Ortsvergleiche ab Gruppe 17 und die Lesung ab Paket 96. Das unabhängige Audit einschließlich der NPCs folgt nach den fünf Punkten in [#474](https://github.com/Origamihase/racer/issues/474#issuecomment-8062647521).

## Gemeinsamer Lauf 20 am 25.12.2026

Auf [#498](https://github.com/Origamihase/racer/pull/498) bei `53d9e161`. Platzbaum bei `4153e84f`, Lesung bei `f8172c8c`, Ortsbilder bei `c7f80081`, zusammen `6162cae0`. [Rückmeldung an Claude](https://github.com/Origamihase/racer/issues/305#issuecomment-8068408423) und [Vorher und nachher im Juli und im Advent](https://github.com/Origamihase/racer/tree/71d3a36086a8225050d6757bd268fc6ecafeb904/dorfplaetze).

### Der Baum am Dorfplatz

Beim Abgleich der Fotos von Lake Buena Vista fiel im Juli ein weiß-blauer Maibaum auf. Seit an jeder Parkbucht ein Laden oder ein Weihnachtsmarkt liegt, reicht ein Eintrag in `opts.markt` nicht mehr zur Unterscheidung aus. `layout.js` fragt jetzt wie `planMarkt` nach `laden`. Am Weihnachtsmarkt weicht der Baum der eigenen Markttanne. Schwangau und Ismaning behalten ihre mehrjährigen Maibäume. Die übrigen Orte folgen wieder der Jahreszeit und dem örtlichen Baumbestand.

Auf `53d9e161` war der bisherige Test grün. Er plante die Orte ohne Laden. Mit `townPlan` und dem Abschnitt aus `tools/lib/parkluecke.mjs` scheitert die Fahrt zuerst in Auerswalde. Im Juli betraf der Fehler 68 Orte, im Mai 22, im Dezember 67, jeweils beim Start und auf der Durchfahrt. Die erste Korrektur allein versetzte beim Start in Wacken einen Schuppen um 5,5 m. Anders als die Linde ist der Maibaum im Bausatz ein Haus. Für die hintere Reihe bleibt sein Grundriss von vier mal vier Metern jetzt auch im Sommer frei. Der erweiterte Prüfstand `platzzeit` vergleicht außerdem die Häuser in allen drei Monaten.

Gegenprobe auf dem Stand von #498 mit 816 Plänen. Jeweils Start und Durchfahrt am 12. Mai, Juli, November und Dezember 2026 für alle 69 Dörfer, Ismaning und alle Orte mit Weihnachtsmarkt. Häuser, Ladenplätze, Laufwege, Brunnen und die Zahl der Tannen sind gleich geblieben. Kein geändertes Stück in einem der 33 Weihnachtsmärkte. Bei 448 geänderten Plänen blieb jedes Stück außerhalb der betroffenen Bäume gleich. In 130 Fällen ohne Weihnachtsmarkt schmückt der Ort im Advent nun den frei gewordenen Platz mit der Tanne. Dafür steht am früheren Standort der Tanne wieder der Sommerbaum. [Befund](https://github.com/Origamihase/racer/issues/305#issuecomment-8067656718) und [Gegenprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-8068017547).

Die zweite Durchsicht fand eine Lücke im Prüfstand. Andere Bäume als die Palme schlüpften in Lake Buena Vista noch durch. Bei einer Gegenprobe mit einem Kugelbaum am Laden schlägt `platzzeit` jetzt bei der Julidurchfahrt an. Der Prüfstand sucht in der Platzmitte nach der zum Ort passenden Baumart und auf dem Weihnachtsmarkt nach der Markttanne.

### Lesung und Ortsbilder

[Pakete 80 bis 84](ARCHIV_LESUNG.md#paket-80) mit 71 Videos und Videoabschnitten gelesen. 27 Vorschläge zum Nachprüfen vor Ort. Kein neues Zitat. Für die Pakete 72 bis 84 insgesamt 74 Zeitmarken mit dem Archiv abgeglichen. In Mainz ist die Art des Stuhls erst mit der früheren Stelle um 23:49 belegt. Bei Warstein belegt die folgende Stelle um 28:05 den Ort.

[Gruppen 9 bis 12](ORTSNOTEN.md) mit 120 Spielbildern und 119 Originalfotos verglichen. Nur in Amsterdam lagen die beiden Wertungen mehr als zwei Punkte auseinander. Nach dem erneuten Vergleich aller sechs Bilder stehen beide Wertungen mit ihren Gründen im Protokoll. Die Ortsbilder zeigen noch den Stand vor der Baumkorrektur. Insgesamt liegen 72 von 120 Orten in beiden Wertungen unter sechs Punkten. Bei 36 fehlt beiden die passende Umgebung.

### Prüfung

Build, ESLint und 23 betroffene Prüfstände zum Ortsbau und zu den Spielregeln grün. Auf dem gemeinsamen Stand erneut Build und ESLint, 27 Prüfstände einschließlich der Inhaltsprüfungen und alle drei Verschiebungen der Rüttel-Probe für `platzzeit` grün. Bis auf die Versionsnummer entspricht das gebaute Spiel dem geprüften Stand des Platzbaums.

`tools/leistung.mjs --flaeche` mit der Ortsauswahl aus #474 und dem Ladepark am Anfang. Vergleich gegen `90e845d3` in beiden Reihenfolgen mit SwiftShader. Je vier ganze Bilder pro Stand und Ort, Dreiecke und Zeichenaufrufe an allen Stellen gleich. Die mittlere Bildzeit änderte sich in Frankfurt um −3,71 %, im Wald um −3,74 %, in der Nacht um +2,58 % und bei BrunnenTV um −7,08 %. Am Ladepark erst +5,31 %, in umgekehrter Reihenfolge +0,46 %, zusammen +2,92 %. Die Einzelmessungen streuen deutlich, besonders bei BrunnenTV. Daraus lässt sich kein Geschwindigkeitsgewinn auf Spielergeräten ableiten.

Im gebauten Spiel vor und nach dem Tausch aus dem Cockpit und von oben bei Tag und bei Nacht. Am 12. Juli dieselbe Anfahrt mit Keim 17 ab 300 m vor dem Ort und 60 m vor dem Brunnen. Lake Buena Vista bekommt die Palme, Bröllin die Linde. Für Helgoland ist keine Baumart im Steckbrief eingetragen. Dort verwendet `platzbaum` wie schon beim Plan ohne Laden einen Kugelbaum. Bei der späteren Ortswertung noch einmal mit dem Vorbild abgleichen. Schwangau behält den Maibaum. Die ergänzenden Bilder vom Brunnen zur Straße im Juli und Dezember zeigen den Vergleich mit Lauf 18.

Die volle Rüttel-Probe gehört zum gemeinsamen PR. Als Nächstes die Vergleiche ab Gruppe 13 und die Lesung ab Paket 85. Das unabhängige Audit einschließlich der NPCs folgt nach den fünf Punkten in [#474](https://github.com/Origamihase/racer/issues/474#issuecomment-8062647521).

## Gemeinsamer Lauf 19 am 25.12.2026

Auf [#497](https://github.com/Origamihase/racer/pull/497) bei `677a5e83`. Archiv und Spiel bei `16ee7725`, Ortsvergleich bei `e1349cab`, zusammen `4a4f204d`. [Rückmeldung an Claude](https://github.com/Origamihase/racer/issues/305#issuecomment-8066888181) und [Bilder bei Tag und bei Regen in der Nacht](https://github.com/Origamihase/racer/tree/e42167500062a1f0208995517ba5ffcb10f8ef28/erinnerungen).

### Zwei Erinnerungen am Straßenrand

Nach dem [Regenabend in Graz am 14.09.2017 bei 16:40](https://youtu.be/0HELCCdt_1w?t=1000) sind zwei Schirme kaputt. Im Spiel steht jeden zweiten Kalendertag in der ersten Durchfahrt ein Schirmständer anstelle des Blumenkübels hinter dem Brunnen. In [Gifhorn am 10.05.2018 bei 25:55](https://youtu.be/hwIbo9D8WAI?t=1555) entdeckt Adam einen Parkplatz für Hunde. Jeden dritten Kalendertag steht bei der ersten Durchfahrt ein Schild mit Pfote vor La Famila. Der rote Napf und die genauen Standorte sind für das Spiel gestaltet. Beides entdeckt man am besten beim Blick zur Seite.

Die zweite Durchsicht beanstandete die neuen Bodenmarkierungen der Hundebucht. Die Linien lagen nur 12 mm über dem Asphalt, die Pfote 14 mm. Die neue Messung im Prüfstand `hundeplatz` schlug auf `64b9e5a8` an. Mit 32 mm Abstand und Tiefenversatz bleiben die beiden vorhandenen Netze erhalten. Das Modell hat jetzt 295 statt 319 Dreiecke. Die älteren Linien des Markts bleiben ein eigener Prüfpunkt. Die Schirme nehmen dieselbe Fläche wie der Kübel ein. Auch beim Ausweichen vor Vorbauten bleiben die Laufwege gleich.

### Erste Einfahrt nach verpasster Ausfahrt

Die Welt lädt auch Orte neben der Autobahn voraus. Dadurch war der erste Besuch schon beim Aufbau verbraucht. Auf der Fahrt ab Erlensee mit Keim 34 die erste Ausfahrt verpassen und beim nächsten Anlauf abfahren. Nach Graz am 14. Juli 2026 bei 50 370 und 60 740 m, nach Berlin am 13. Juli bei 63 620 und 68 570 m. In Chromium fehlten beim Einfahren beide Motive. Jetzt zählt die erste Einfahrt auf dem eigenen Weg bei 61 440 bzw. 69 270 m. Beim Zurückfahren bleibt das Motiv am Platz. Weitere Besuche im selben Stream erhalten es nicht erneut.

Die Gegenprobe für `berliner-sofa`, `grazer-schirme` und `hundeplatz` scheiterte auf `c59426a9` und bestand mit `0a7707ad`. Gifhorn liegt an der Landstraße. Dort ist der falsche Abzweig im Prüfstand nachgestellt. Die zwei echten Anfahrten kamen aus Uelzen und Erlensee.

### Archiv und Ortsbilder

[Pakete 72 bis 79](ARCHIV_LESUNG.md) vollständig gelesen und 35 Kandidaten mit dem Spiel abgeglichen. Von 45 Zeitmarken gehören drei zu ergänzenden Aufnahmen oder Lesungen in den Paketen 20, 27 und 138. Nur Rust und Riedlingen fehlen bei der Suche über die Video-IDs der 167 Orte in Paket 70 bis 154. Ihre Ortsdurchsagen haben Belege in Paket 12 und 20. Keine neuen Zitate, Personen oder Spielregeln.

[70 weitere Orte](ORTSNOTEN.md) mit je drei Ansichten und jeweils zwei oder drei verlinkten Originalfotos. Von 80 zweimal bewerteten Orten liegen 48 in beiden Durchgängen unter sechs Punkten. Bei 21 fehlt beiden die passende Umgebung. Nur in Potsdam betrug der Abstand mehr als zwei Punkte. Die erneute Sichtung zeigt die fehlenden Hecken und Baumreihen am Becken. In Kiel ist im großen Bild der Kran zu erkennen, vom Hafen sieht man wenig. Für 347 Orte steht der Vergleich noch aus.

### Prüfung

Build, ESLint, 28 betroffene Prüfstände. Nach der Korrektur der Bodenmarkierung auf dem gemeinsamen Stand erneut Build, ESLint, 13 Prüfstände sowie die Rüttel-Probe mit 1, 2 und 3 für die drei Ortsmotive und `lafamila`. Je 120 geometrische Blickproben auf Schirmständer und Hundebucht ohne flimmernde Flächen. In Chromium keine zusätzlichen Programme beim Betrachten der beiden Motive. Die vollständigen Prüfungen laufen im gemeinsamen PR.

Bei `tools/leistung.mjs --flaeche` gegen `90e845d3` in Chromium mit SwiftShader ergab sich für die Zeit pro vollem Bild im Wald +0,74 %, bei BrunnenTV −0,84 %, nachts +3,10 % und in Frankfurt +2,52 %. Dreiecke und Zeichenaufrufe waren gleich. Die Marke `ma:frame` schwankte beim selben Stand um mehrere Sekunden. In der Zusatzprobe in beiden Reihenfolgen war das erste Bild nach durchschnittlich 44,73 und 43,11 Sekunden auslesbar. Alle vier Starts hatten dieselben 137 Programmschlüssel, 306 Geometrien und 97 Texturen. Zwei Paare sind nur eine Stichprobe.

## Gemeinsamer Lauf 18 am 25.12.2026

Auf [#496](https://github.com/Origamihase/racer/pull/496) bei `0cedbfd1`. Drei Themen aus dem [Plan vom 25.12.](https://github.com/Origamihase/racer/issues/474#issuecomment-8062647521) in `ef76406d`. [Rückmeldung zur zweiten Durchsicht](https://github.com/Origamihase/racer/issues/305#issuecomment-8063739920).

### Das Sofa hinter dem Berliner Brunnen

Im [Stream vom 21. Januar 2017 bei 1:23:38](https://youtu.be/sczCF5oOubM?t=5018) fragt jemand beim Bänkezählen, ob das Sofa hinten links mitzählt. Am Neptunbrunnen im Spiel steht deshalb jeden zweiten Kalendertag in der ersten Berliner Durchfahrt ein rotes Sofa statt der linken hinteren Bank. Beim Zurückfahren bleibt es dort. Wer in Berlin startet, den Ort im selben Stream ein zweites Mal anfährt oder einen anderen Ort besucht, sieht dort die übliche Bank. Der Platz im Spiel ist eine Anspielung. Die Aufnahme belegt keinen Standort des Sofas am Neptunbrunnen.

Im ersten Entwurf steckten die Unterschenkel im Polster. Sitzfläche und Sockel enden jetzt früher. `berliner-sofa` misst beide Detailstufen und vergleicht Platz, Wege und Sitzplätze. [Vergleichsbilder](https://github.com/Origamihase/racer/tree/5e5ef4691304e9704056ffaef3717c4048f23cd4/sofa) im Juli mit Keim 17 und im Advent mit Keim 29. In Chromium blieben bei Tag und am Abend die Figuren an ihrem Platz. Beim zweiten Durchgang um 13 und 23 Uhr aus dem Wagen und von oben keine neuen Programme oder Seitenfehler.

### Lesung und Auswahl

[Pakete 70 und 71](ARCHIV_LESUNG.md) von 85 gelesen. Alle 59 Ideen in der [Auswahl](../backrooms/wissensarchiv/AUSWAHL.md) mit dem Spiel abgeglichen. [Zehn Vorschläge](https://github.com/Origamihase/racer/issues/305#issuecomment-8063261147) liegen beim Eigentümer. Keine neue Regel, Figur oder Textzeile im Spiel. Die zweite Durchsicht hat bei Nr. 55 den ausgeschlossenen Beleg durch Osthessen ersetzt und bei Nr. 49 den Magneten nachgewiesen. Die Liste enthält jetzt 104 Belege, davon 97 im Index und sieben in den Themenlisten. Für die Ortssuche fehlen noch Hinweise auf Stadtteile, für die Quellensuche die Warnung vor zwei ausgeschlossenen Videos. Beides ist am Brett gemeldet.

### Zwei Blicke auf die ersten zehn Orte

[Ortsvergleich](ORTSNOTEN.md) mit 30 Spielszenen und 30 verlinkten Fotos. Die zweite Wertung lag bei allen Orten höchstens zwei Punkte von der ersten entfernt. Hannover liegt in beiden Durchgängen hinten. Die Ladenzeile hinter der Fontäne lässt die Hecken und Gartenachsen von Herrenhausen vermissen. 417 Orte stehen noch aus.

### Prüfung

Build, ESLint, 25 betroffene Prüfstände einschließlich der 15 aus [INHALTE](INHALTE.md) und die Rüttel-Probe mit 1, 2 und 3 für `berliner-sofa`. Der gemeinsame Stand hat denselben Spielcode und dieselben ausführbaren Prüfstände. Auf ihm nochmals Build, ESLint, sieben Prüfstände und die drei Verschiebungen für das Sofa. Die volle CI läuft auf dem gemeinsamen PR.

Beim Vergleich mit `90e845d3` in Chromium mit SwiftShader blieben die Bildzeiten für Wald, Frankfurt, Nacht und BrunnenTV innerhalb von fünf Prozent. Die erste Marke `ma:frame` schwankte im selben Build um 6,57 Sekunden. In der Zusatzprobe in beiden Reihenfolgen war das erste Bild nach durchschnittlich 39,61 und 39,62 Sekunden auslesbar. Zwei Paare sind eine Stichprobe. Die separate Größenprüfung aus 9.1 ist bereits auf #496 rot und bleibt außerhalb dieses Laufs.

## Gemeinsamer Lauf 17 am 25.12.2026

Auf [#495](https://github.com/Origamihase/racer/pull/495) bei `90e845d3`. Drei Stücke aus #474, 2.5 und 5.2, zusammen in `22075755`.

### Lkw in der Baustelle

[Messung](https://github.com/Origamihase/racer/issues/305#issuecomment-8061139774) und [Gegenprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-8061470317). Die Fahrzeugmitte folgte der Verschwenkung, der Auflieger zeigte aber weiter geradeaus. Sein Heck streifte die Baken. Für die Ausrichtung zählt jetzt auch die Steigung des seitlichen Versatzes. Im Verkehrslabor misst der Beobachter die Blickrichtung am gezeichneten Weg. Für die Dauer eines Spurwechsels zählt weiterhin die Bewegung relativ zur Spur.

`bakenabstand` prüft den ganzen Lkw in Viertelmeterschritten auf beiden Spuren gegen die Füße der Leitbaken. Zuvor auf beiden Spuren rot, jetzt mindestens 30 und 20 cm Luft. Der Bildvergleich zeigt die Stelle bei 518,075 m. Dort dreht sich der Lkw um 2,92 Grad mit der Gasse.

### Zwei Spurwechsel vor der Verengung

[Nachstellung](https://github.com/Origamihase/racer/issues/305#issuecomment-8061466555) und [Fahrten mit Verkehr](https://github.com/Origamihase/racer/issues/305#issuecomment-8061911912). Ein Transporter mit 130 km/h konnte beim Aufbau nur noch 70 m vor der Sperre sein. Die Baustelle prüft vor der ersten Bestellung den Bremsweg aller betroffenen Fahrzeuge, auch bei laufendem Spurwechsel. Fehlt Platz, versucht sie es 20 m weiter erneut. OMI meldet erst die tatsächlich eingerichtete Baustelle.

Wer ganz links startet, muss unter Umständen zweimal wechseln. Ein Kombi bremste beim ersten Wechsel zu spät für das Ende der mittleren Spur. Er achtet jetzt schon dabei auf die zweite Verengung und kann im Schritttempo weiter zur Seite rollen. In `einfaedeln` wartet er hinter dem stehenden Lkw und fährt danach weiter. Der Abstand zur Bakenmitte bleibt bei mindestens 89 cm. Beide Fälle waren vor der Änderung rot.

Mit Verkehr auf 8 × 120 km kamen 50 statt 54 Baustellen zustande, alle 932 Bestellungen sichtbar, darunter 148 Tafeln. In Chromium mit ausgeschalteter Tonausgabe wechselte die zurückgehaltene Meldung von 1.300 m auf 1 km und nach dem Gong auf 600 m. Bei 150 m blieb der Texthinweis. Im Verkehrslabor mit Keim 2412 bei 30 Hz, 4 × 65 Minuten mit den Verschiebungen 0 bis 3, keine Berührung in 91 Baustellen. Das ist eine Stichprobe. Die beiden festen Fälle und die Prüfung der Lkw-Geometrie laufen in der CI.

### Ausnahmen in den Prüfständen

[15 Listen in 13 Prüfständen](https://github.com/Origamihase/racer/issues/305#issuecomment-8060996645). Vier weitere Prüfstände erkennen jetzt einen absichtlich ergänzten Eintrag ohne Treffer. `blick` und `szenen-neustart` prüfen, welche Felder wirklich bleiben. `weltuhr` verlangt für jedes Muster einen eigenen Treffer. `shape` meldet verschwundene Etappen und Kurven, die keine Ausnahme mehr brauchen. Kein Grenzwert wurde angehoben.

Sechs Listen in fünf Prüfständen bleiben bei 2.5 offen. Die Fenster der fernen Häuser folgen nach der ersten Runde des unabhängigen Audits.

## Gemeinsamer Lauf 16 am 25.12.2026

Auf [#494](https://github.com/Origamihase/racer/pull/494) bei `7c99f0a4`. Drei Korrekturen aus #474, 5.2 und 2.4, zusammen in `85093e2d`.

### Kein Gegenverkehr in der Ladekamera

[Nachstellung](https://github.com/Origamihase/racer/issues/305#issuecomment-8059724243). In der Ortsdurchfahrt lief der Gegenverkehr beim Ausparken weiter. Die Kamera von schräg vorn übernahm den Weg der Startszene und durchquerte die Gegenfahrbahn. Im gebauten Spiel in Aachen fuhr sie so durch einen Transporter mit 45 km/h. Im Ort schwenkt sie jetzt früher ans Fahrerfenster, in der Drohnenansicht über die hintere Tür. Start, Raststätten und die Nachbarbucht im Linksverkehr behalten ihre Einstellungen.

`ladeblick` misst den Abstand zur vollständig belegten Gegenspur und zum eigenen Wagen beim Laden und Ausparken. Zuvor schon in Aachen rot. Bei 824.964 Bildern in beiden Ansichten in 427 Orten mindestens 27 cm in der Fahrt ans Fenster und 52 cm mit der Drohne. Die Bewegung der Fahrzeuge bleibt gleich. Build und ESLint, 13 Prüfstände sowie Rüttel 1/2/3 für `ladeblick`. Browservergleich mit demselben Transporter bei Tag und Nacht in beiden Ansichten.

### Flussnamen ab der Brücke

[Reproduktion](https://github.com/Origamihase/racer/issues/305#issuecomment-8059527668). `lineWater` gab den Index im flachen Feld der Koordinaten als Streckennummer weiter. `waterAlong` verdoppelte ihn erneut. Bei Köln lag der Start für „Rhein“ dadurch 105,53 km daneben. Am Main und an der Elbe fiel die Beschriftung aus.

Der Schnitt gibt jetzt die Streckennummer aus. Die gemeinsame Beschriftung von großer Karte und Navi probiert beide Seiten der Brücke und bei Bedarf etwas mehr Abstand aus. Ortsnamen haben Vorrang. Die Variante mit korrigiertem Index allein überdeckte im Navi „Köln“ und „SkylineTV-LIVE-Stadt“. An der Straße, dem Verlauf der Flüsse und der Nahansicht ändert sich nichts.

`flussnamen` war zuvor an der Trave rot. Jetzt treffen alle 1.309 Flussschnitte die Brücke und beide Richtungen stimmen. Neun Seetreffer bleiben ohne Flusslauf. Köln auf beiden Karten geprüft. In einer Zusatzprobe über 7.696 Ansichten mit unterschiedlicher Neigung, Drehung und Zoom kein Treffer der 6.551 gezeichneten Flussnamen in den freigehaltenen Bereichen des Navis. In 1.145 Ansichten blieb der Name aus. An jedem der 1.227 untersuchten benannten Straßen- und Ortsschnitte war er mindestens einmal zu sehen.

### Fenster des Autozugs

[Reproduktion](https://github.com/Origamihase/racer/issues/305#issuecomment-8060363688). Fenster und Scheinwerfer löschten auch den Hintergrund. Nun bleiben diese Teile beim Füllen der Silhouette frei. Der Prüfstand `zugzeichen` scheiterte zuvor im Abzeichen. Er prüft Abzeichen, Überfahrt und Ansage für alle drei Verkehrsmittel. In Chromium auf gedeckter Fläche verloren zuvor beim Autozug 204, 192 und 100 Pixel Deckung, danach jeweils null. Beim Navi-Banner in heller und dunkler Ansicht 135 → 0.

### Prüfung und offene Punkte

Die [Ladekamera](https://github.com/Origamihase/racer/issues/305#issuecomment-8060072859) steht in `f53b0437`, [Flussnamen und Schriftlage](https://github.com/Origamihase/racer/issues/305#issuecomment-8060484110) in `0f8d5e33`, das Zugsymbol in `690f3e3c`. Der gemeinsame Lauf umfasst Build, ESLint, 34 betroffene Prüfstände und Rüttel 1/2/3 für die drei neuen. Alle Prüfstände und die ganze Rüttel-Probe laufen auf dem PR. Die Zusatzprobe der Schriftlage nutzt vereinfachte Schriftbreiten. Der Browservergleich ergänzt sie in Köln, Hamburg und Frankfurt am Main mit echten Schriften bei Tag und Nacht.

[Bildvergleich](https://github.com/Origamihase/racer/issues/305#issuecomment-8060694088) nach dem Zusammenführen. Ausparken in Aachen, Frankfurt am Main, Köln, Hamburg, Lüneburg, London und Darmstadt vor und nach der Änderung, aus beiden Einstellungen bei Tag und bei Nacht. Alle vier Londoner Bilder sind bytegleich. Die sechs zusätzlichen Halte erzeugten keine neuen Shaderprogramme.

Die [Baustellenprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-8060083199) bleibt offen. Der nächste Schritt ist die Prüfung der ganzen Wagenlänge an den Baken. Die Änderung der Kamera greift nicht in die Verkehrsplanung ein. Die weiteren [Modellbefunde](https://github.com/Origamihase/racer/issues/305#issuecomment-8059379654) und das [Straßenband im Navi](https://github.com/Origamihase/racer/issues/305#issuecomment-8059620075) folgen getrennt.

## Gemeinsamer Lauf 15 am 25.12.2026

Auf [#493](https://github.com/Origamihase/racer/pull/493) bei `e9fdf27b`. Drei Stücke der Durchsicht 2.4 aus #474, zusammen in `5b4ab125`.

### Kamera im Abspann

[Nachstellung](https://github.com/Origamihase/racer/issues/305#issuecomment-8059203359) und [Gegenproben](https://github.com/Origamihase/racer/issues/305#issuecomment-8059327543). Die Kamera konnte beim Ausrollen über den Inselrand schwenken. Sie prüfte nur den augenblicklichen Ort der Insel. In `91edbdc1` zählt der ganze Weg des Randes während der 2,4 Sekunden Vorausschau. Bei hohem Tempo kommen die Plätze entsprechend früher in die Rechnung. Wenn der Platz zwischen Insel und Bordstein für den üblichen Schwenk zu schmal ist, macht die Kamera einen kürzeren Bogen. Die Kameras der Sendungen bleiben unverändert.

`inselabstand` lässt den Tesla in Bensheim, Bad Godesberg und Enschede aus 50, 80 und 160 km/h ausrollen. Vorher 16 von 16 Fällen unter dem vorgesehenen Abstand. Jetzt 9.200 Bilder bei 20/30/60/120 Hz mit mindestens 50 cm Abstand und höchstens 0,68 rad/s. Die Kamera bewegt sich auch an den engen Stellen. Zusätzlich 2.706 Fahrten mit Gegenverkehr in 22 Orten, 1.921 Begegnungen, kein Treffer. In der Probe aus 80 km/h fuhr die Kamera zuvor in 237 von 902 Fällen über den Inselrand.

### Ärmelsaum und Kamerahalter

[Messungen](https://github.com/Origamihase/racer/issues/305#issuecomment-8059245556). In `ec1d8149` folgen drei Reihen dem bisherigen Profil. Die Schattierung endet 1,8 mm von der Saummitte, zuvor lag der nächste Punkt 4 mm entfernt. Die hellen Stiche bleiben an ihrem Platz. 144 Dreiecke mehr je Ärmel ohne weiteren Zeichenaufruf. `aermelsaum` prüft die ganze Runde bei zwei Ärmellängen.

In `8c6ea081` sitzt ein gerader Zapfen mit abgerundeten Enden zwischen Action-Cam und Kugelgelenk. Die bisherige Biegung war enger als der Radius des 4,28 mm kurzen Stücks. `kamerahalter` fand zwölf umgeklappte Dreiecke im Inneren, jetzt sind alle 11.092 geprüften Flächen in Ordnung. Am Halter 96 Dreiecke weniger. In der Nahaufnahme ändert sich nur die Unterkante des Gelenks. Im Cockpit bei 832 × 468 am Tag 38 und nachts 40 Pixel am Gelenk.

### Prüfung und offene Punkte

Build und Lint. Die drei neuen Prüfstände `inselabstand`, `aermelsaum` und `kamerahalter` einzeln mit Rüttel 1/2/3. Zusätzlich unter anderem `orbit`, `gegenverkehr`, `blick`, `kamera`, `sicht`, `winken2`, `polster` und `shadermuster`. Die vollständige Rüttel-Probe läuft im gemeinsamen PR. Die NPC-KI mit `verkehrski` gesondert geprüft.

In Chromium dieselbe Fahrt am Tag und nachts aus dem Wagen und von oben. Beide Drohnenbilder vor und nach den Änderungen bytegleich. Die Nahaufnahmen von Ärmel und Halter stimmen jeweils mit dem Einzelzweig überein. Im Abspann in Bad Godesberg bei 80 km/h aus 32 m vor dem Halt nach 76 Schritten à 1/30 s gemessen. Der Kameraabstand zum Rand wechselt von 86 cm innerhalb auf 1,98 m außerhalb, bei gleicher Wagenposition.

Die [Modellbefunde zu Mimik und Stoffglanz](https://github.com/Origamihase/racer/issues/305#issuecomment-8059379654) und die [fernen Fenster](https://github.com/Origamihase/racer/issues/305#issuecomment-8056012721) bleiben für weitere Arbeiten offen.

## Gemeinsamer Lauf 14 am 25.12.2026

Auf [#492](https://github.com/Origamihase/racer/pull/492) bei `2d48654a`. Die drei Stücke für das Cockpit aus #474 stehen zusammen in `b27f8cbf`.

### Erster Lichtblitz am Radarwarner

[Nachstellung](https://github.com/Origamihase/racer/issues/305#issuecomment-8057237167) und [Gegenprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-8057389238). In `f425f50a` beginnt das Blinken mit dem ersten Schritt der Warnung. Vorher begann die Uhr im letzten Schritt mit grüner Lampe. Bei vier Schritten à 50 ms bis zum nächsten Bild war die rote Lampe dann bereits dunkel. `radar` prüft die tatsächliche Leuchte über eine Sekunde bei 20/30/60/120 Hz, vorher 18 Fehler, jetzt alle 4.695 Prüfungen grün. In Chromium bei 864 × 486 Pixeln am Tag und nachts nur das Feld der Lampe mit 26 × 25 Pixeln verändert. Die Drohnenbilder stimmen bytegenau überein.

### Lenkradmitte und Seitenwangen

[Messung](https://github.com/Origamihase/racer/issues/305#issuecomment-8057389238). In `99ec341e` teilen sich die Rundungen eine Reihe, wenn sie sich in der Mitte treffen. `polster` fand zuvor vier fehlerhafte Formen. Am Lenkrad entfallen 160 leere Dreiecke und an den vier Seitenwangen jeweils 120. An den tatsächlich verbauten Teilen stimmen die Positionen aller übrigen Dreiecke auf einen Mikrometer gerundet überein. Im Cockpit nur eine leichte Änderung der Schattierung an der Lenkradmitte, bei Tag höchstens 5 von 255 je Kanal, bei Nacht 3. Von oben beide Bilder bytegleich.

### Mütze und Flaschendeckel

[Durchsicht der Cockpitdateien](https://github.com/Origamihase/racer/issues/305#issuecomment-8057520599). Vorher glatte Kuppel und glattes Bündchen trotz 40 bestellter Rippen, am Deckel ungleichmäßige Rillen. `6f393bb8` nimmt wie bei den Scrollrädern vier Stützpunkte je Welle. Zehn Rippen an der Mütze und neun Rillen am Deckel bei unveränderter Dreieckszahl. Die beiden Ränder jedes Rings bekommen die gleiche Normale. Im Streulicht hilft eine leichte Schattierung in den Tälern. Sechs Nahaufnahmen bei Tag und Nacht geprüft. Die vier normalen Ansichten aus Cockpit und Drohne sind bytegleich zum Stand zuvor.

### Prüfung und offene Punkte

Build und Lint, die drei betroffenen Prüfstände `radar`, `polster`, `mitbringsel` und Rüttel mit 1, 2 und 3 Verschiebungen. Zusätzlich unter anderem `scrollrad`, `livecanvas`, `brunnenlauf` und `nasse-strasse`. Die vollständige Rüttel-Probe läuft im gemeinsamen PR. Am Ärmelsaum und am Halter der Action-Cam sind noch Gegenproben offen. Für die [fernen Fenster](https://github.com/Origamihase/racer/issues/305#issuecomment-8056012721) bleibt die Abstimmung mit Claude offen.

## Gemeinsamer Lauf 13 am 25.12.2026

Auf [#491](https://github.com/Origamihase/racer/pull/491) bei `536fa677`. Die drei Stücke stehen zusammen in `1a442241`.

### Kurvenschilder nach Ortswechsel

[Nachstellung](https://github.com/Origamihase/racer/issues/305#issuecomment-8055708579) und [Gegenproben](https://github.com/Origamihase/racer/issues/305#issuecomment-8057015611). In `3ecde401` hängen die gemerkten Positionen am Abschnitt der Straße. Ein gleich beginnender, aber anderer Bogen übernimmt keine Schilder mehr. Beim Neulegen verlieren die Listen ihre alten Verweise. Bei 401 Ortswechseln zuvor 665 von 2.572 Tafeln am falschen Platz, jetzt alle wie bei einem frischen Start. Die letzte Tafel nach dem Wechsel von Bad Godesberg nach Wilhelmshaven lag im gebauten Spiel bei 1.974,55 statt 2.194,73 m. Mit der Änderung stimmt die Position bei Tag und Nacht, aus Cockpit und Drohne. Alle 254 Gegenproben mit nachträglich belegten Stellen wichen in der Ferne aus und hielten in der Nähe ihren Platz.

### Abbruch beim Öffnen der Spielseite

[Nachstellung und Gegenprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-8056221855). In `91fde469` schließt `oeffne` bei jedem Abbruch nach dem Start von Chromium den Browser und reicht den ursprünglichen Fehler weiter. Vor der Rückgabe konnte der Aufrufer selbst nichts schließen. Mit dem echten Browser vor der Korrektur bei fehlender HTML-Datei, offenen Bauten am Titel und Fehler beim Losfahren drei Verbindungen offen, danach keine. Beim Erfolg schließt weiter der Aufrufer. Vier PNG-Paare aus der Fahrt unverändert, auch bei Nacht.

### Kopieren von OMI und Mittelbildschirm

[Nachstellung und Gegenprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-8057153439). Im gebauten Spiel nach dem Kopieren von OMI am Mittelbildschirm einen Fehler ausgelöst. Das Spiel behielt das falsche Ziel und ließ das automatische Löschen eingeschaltet. In `c6fa5ea3` stellen das Vorwärmen und das Kopieren auch nach einem Abbruch das vorige Ziel wieder her. Bereits kopierte Bilder sind fertig, nur das fehlende wird nachgeholt. Beim Wechsel der Leinwand wechselt auch die Überwachung des Grafikkontexts, beim Freigeben der letzten Textur endet sie. In Chromium blieb nach dem Abbruch nur der Mittelbildschirm offen. Der Fehler war erzwungen. Ein Zusammenhang mit den Schatten auf Windows ist nicht belegt.

### Prüfung und offene Punkte

Build und Lint, `course`, `tempolimit`, `spielseite`, `livecanvas`, die angrenzenden Prüfstände und die Rüttel-Probe mit Verschiebungen um 1, 2 und 3. Auch im gemeinsamen Stand die Cockpitbilder bei Tag und Nacht und die Sicht von oben verglichen. Die vollständige Rüttel-Probe läuft im gemeinsamen PR. Die Durchsicht von Cockpit und Karte aus #474 geht weiter. Die [Abstimmung zu den fernen Fenstern](https://github.com/Origamihase/racer/issues/305#issuecomment-8056012721) bleibt offen.

## Gemeinsamer Lauf 12 am 25.12.2026

Auf [#490](https://github.com/Origamihase/racer/pull/490) bei `1827ebb4`. [Messwerte und Nachstellung](https://github.com/Origamihase/racer/issues/305#issuecomment-8055595047). Die drei Stücke stehen zusammen in `7f526ddc`.

### Gegenverkehr am Ortseingang

`87e66ed4` berücksichtigt den verbleibenden Bremsweg schon beim Einsetzen eines Wagens. Ein Wagen konnte kurz vor dem Ort mit bis zu 95 km/h erscheinen. Die Zufallsfolge bleibt gleich. In Teplice prüft `gegenverkehr` den Eintritt in den Ort aus vier Entfernungen bei 30, 60 und 120 Hz, die Verzögerung und das Landstraßentempo weiter draußen. Vorher scheiterten 15 Prüfungen. Die gesonderte Stichprobe über alle 401 Startorte fand vorher 53 von 636 Einfahrten über 50,05 km/h, danach keine über 50.

### Kabel am Ladestecker

`dabd7c32` beginnt den Schlauch in der Tülle, neigt die Tangente zur Schlaufe und richtet die erste Normale senkrecht zur Tangente aus. In der alten Fassung schlug die Innenseite beim Abziehen Falten. `linksverkehr` misst den Winkel der Flächen zu den Normalen und deren Länge in beiden Buchten in je 61 Stellungen. Zuvor waren je 236 Dreiecke umgedreht. Auch die feinere Gegenprobe in je 301 Stellungen fand nach der Änderung keine mehr. Den Ablauf im gebauten Spiel in Erlensee in vier Stellungen angesehen.

### Schilderabfrage

`9760575e` schließt den Ausfahrtspfeil 75 m hinter dem Abschnitt in die Bereichssuche ein. Eine zuvor berechnete Entfernungstafel wird bei `tables: false` ausgelassen, bleibt aber für den nächsten Abruf erhalten. Die neuen Prüfungen in `xxl` fanden vorher auf 50 Fahrten 222 fehlende Pfeile und 592 unbestellte Entfernungstafeln. Betroffen war die Abfrage. Ein fehlender Pfeil im gerenderten Spiel ist damit nicht belegt.

### Prüfung vor dem Push

Build und ESLint bestanden auf allen drei Zweigen und im gemeinsamen Stand. Dort liefen 16 Prüfstände sowie `gegenverkehr`, `linksverkehr`, `xxl` und `xxl-freigabe` mit allen drei Zufallsverschiebungen. Auch die gesonderte `verkehrski` bestand alle drei. Jeweils dieselbe Anfahrt auf Teplice, Kuopio, Erlensee, Frankfurt am Main, London und Köln aus Cockpit und Drohne bei Tag und Nacht im gebauten Spiel verglichen. Alle 24 JPEG-Paare stimmten bytegenau überein. Die vollständige Rüttel-Probe folgt im gemeinsamen PR.

### Offen

Unabhängig davon übernimmt [die Kurvenbeschilderung beim Startortwechsel](https://github.com/Origamihase/racer/issues/305#issuecomment-8055708579) alte Positionen. Getrennt nachprüfen und beheben, ohne innerhalb der Fahrt Schilder zu versetzen.

## Gemeinsamer Lauf 11 am 25.12.2026

Auf [#489](https://github.com/Origamihase/racer/pull/489) bei `52ebe22b`. Von den drei Stücken ändert nur die Rückkehr aus der Schattenkarte Spielcode.

### Weite Schattenkarte

[Fehler und Gegenprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-8053906215) in `93469e81`. Warf das Löschen des Tiefenpuffers eine Ausnahme, blieben Wagen und Hintergrund weg und die Szene behielt das Tiefenmaterial. Auch beim Abbruch der Zeichnung blieb das falsche Ziel aktiv. `FarShadow.render` stellt im `finally` die Szene und das vorherige Ziel samt Würfelseite und Ebene wieder her. Löschen und Zeichnen laufen in derselben Reihenfolge wie bisher. Die ursprüngliche Ausnahme wird weitergegeben. Der nächste Versuch ist möglich. Der Test erzwingt die Abbrüche. Für einen Zusammenhang mit dem alten Flimmern auf Windows ARM gibt es keinen Beleg.

### Messung seit dem 17.12. und Grafikgrenzen

[Zwei Messpaare](https://github.com/Origamihase/racer/issues/305#issuecomment-8053779633) und [Gegenprobe zur Bildfläche](https://github.com/Origamihase/racer/issues/305#issuecomment-8054390312) in `ad5830db` für #474, 2.2. `tools/leistung.mjs` vergleicht zwei gebaute Spielstände an zwölf Stellen und nach 20 Startorten. Die Auswertung weist vertauschte oder unvollständige Messreihen ab. Der Vergleich gilt für Chromium mit SwiftShader auf dem Prüfrechner, `96d450c4` gegen `4e2e6348`. Die Mehrkosten liegen vor allem im Zeichnen der sichtbaren Flächen, beim Start im Vorbereiten der Grafikprogramme. Auf echter Hardware bleibt die Nachmessung offen.

[Grafikgrenzen](https://github.com/Origamihase/racer/issues/305#issuecomment-8054414526) in `71107a9c` für 2.3. Die Welt-Probe erfasst auch freigegebene Programme und den WebGL2-Kontext des Navis. Bei den Varyings zählt ein zweiter Durchgang des Compilers die aktiven Eingänge. Uniforms werden vorsichtig je Zahl oder Vektor, Matrixspalte und Feldelement gezählt. In Chromium eine Kopie des Materials der fernen geparkten Wagen in Erlensee mit einer zusätzlichen Textur gebunden. Die Probe meldete nur dieses Material mit 13 statt 12 Samplern und dem Namen `auditTex`. Bei der kurzen Rundfahrt mit Regen blieben alle 144 Programme einschließlich der zwei Programme für die Bildpunktprobe innerhalb der Grenzen.

### Prüfung vor dem Push

Im gemeinsamen Stand `6d9d5a73` bestanden Build, ESLint, neun Prüfstände und die kurze Welt-Probe mit Erlensee und Regen. In allen drei Rüttel-Runden waren `licht`, `schattenbild`, `schattenraster`, `schattenflimmern`, `grafikgrenzen` und `leistung` grün. Die vollständige Rundfahrt und die übrigen Proben folgen im gemeinsamen Lauf auf GitHub.

## Gemeinsamer Lauf 10 am 25.12.2026

Auf [#488](https://github.com/Origamihase/racer/pull/488) bei `4e2e6348`. [Vorher und nachher im Spiel](https://github.com/Origamihase/racer/tree/d989c5d60ae8fdd7f2dc1fa998eca806934ccc7b) mit Ansichten der Anfahrt und Details bei Tag und Nacht.

### Erfurt und Köln

[Auftrag und Vorbilder](https://github.com/Origamihase/racer/issues/305#issuecomment-8045580886). Die Fotos zu beiden Orten sind in [ORTE.md](ORTE.md) verlinkt. In Erfurt steht der Domchor jetzt über vier Gewölben. Die beiden Turmgruppen tragen je drei Helme. `domberg` erkennt die zuvor ebene Wand und fand beim ersten Entwurf auch drei nach innen gerichtete Fenstersätze. Die Flächen zeigen nun nach außen. Der Stand `81dbee16` braucht 5.576 Dreiecke aus der Nähe und 1.266 aus der Ferne.

In Köln gehören drei Portale und zwei durchbrochene Turmhelme zur Westseite. Der Chor sprang ins Schiff hinein. `koelner-dom` prüft seine Wölbung jetzt vom Rhein aus. Zwei Zwischenstände hatten überlappende Flächen am Chorschluss und einen offenen Giebel. Nach der Korrektur bei `17af1e80` waren die Flächenprobe aus fünf Richtungen und `fassaden` grün. Die beiden Formen haben 7.983 und 2.355 Dreiecke. Ein Wohnblock verdeckt von der Straße aus einen Teil der Westseite. Der Bilderbogen enthält auch eine Nahansicht vor den Portalen.

Für jeden Ort bestanden Build, ESLint und zehn Prüfstände einschließlich `steine`, `koplanar`, `durchsicht`, `citykit`, `formen`, `nachtlicht`, `wahrzeichenblick`, `fassaden` und `regeln`. Die neuen Prüfstände waren am alten Bauwerk rot und bestanden nach der Änderung auch alle drei Rüttelrunden. Beide Bauwerke behalten ihre Maße und kommen weiter mit Stein und Glas aus.

### Der Stand in Gifhorn

[Auftrag](https://github.com/Origamihase/racer/issues/305#issuecomment-8044615124) und [belegte Szenen](FUNDSTUECKE.md). `1205192f` lässt am 7. Januar La Famila öffnen. Vom 1. November bis 6. Januar bleibt der Weihnachtsmarkt. Am alten Stand fand `gifhorn` am 7. Januar die Eisdiele. Beim direkten Tausch änderte die Gewichtung außerdem die Läden in 33 weiteren Orten. Die Verteilung rechnet daher noch mit der bisherigen Eisdiele und setzt den Ersatz erst für Gifhorn ein. Der Abgleich über alle 427 Orte einschließlich Bauweise und Farben ergab genau eine Änderung.

Mini Adam kauft einen kleinen Einkaufswagen für einen Euro oder eine Guthabenkarte. Das Studio nennt zuerst den in Gifhorn belegten Wagen. Eine der Ansagen hatte mit diesem Namen 129 Zeichen und passt nach Wegfall von „noch“ wieder in die Grenze von 125. Die Handmodelle liegen in `mitbringsel-gifhorn.js`. Die Kisten und Einkaufswagen aus `marktware.js` nutzen Stand und großer Markt gemeinsam. Den Namen zeichnet der vorhandene Schriftzug im freien Rand des Schilderatlas. Die Geometriedaten für alle sechs Bauweisen in zwei Entfernungen und drei Mitbringsel waren vor und nach der Aufteilung identisch.

`gifhorn` prüft fünf Stichtage als Start und Durchfahrt, die beiden Artikel, das Schild und die anderen Orte. Dazu bestanden Build, ESLint und 16 Prüfstände einschließlich `kaufwahl`, `fundstuecke`, `platzladen`, `platzladen-orte`, `lafamila`, `marktkauf` und `weihnachtsmarkt`. Die ersten vier Prüfstände waren auch bei allen drei Verschiebungen grün. Bei den zwei Fahrten im gebauten Spiel gewann im Chat je ein anderer Artikel. Beide Male zeigte Mini Adam nach dem Bezahlen den richtigen Gegenstand. Die Fahrten liefen mit Chromium und Softwaregrafik ohne Hörprobe auf Windows.

### Gemeinsame Gegenprobe

Der lokale Zusammenbau mit `ae12325c` bestand Build, ESLint und 26 Prüfstände. Bei `domberg`, `koelner-dom`, `gifhorn`, `kaufwahl`, `fundstuecke`, `platzladen` und `platzladen-orte` blieben auch die drei Verschiebungen der Zufallsfolge grün. Die Preisprobe in Gifhorn ergab bei 0,99 Euro keinen Kauf, bei 1,00 / 1,01 / 3,00 / 4,99 Euro nur den Wagen und bei 5,00 Euro beide Angebote.

Im ersten [Lauf von #489](https://github.com/Origamihase/racer/actions/runs/51702969202) war der Beleg für den Einkaufswagen mit 73 Zeichen länger als der Platz für 62. `streamgags` bucht jetzt für jeden Laden alle Artikel zum Höchstpreis und prüft den wirklichen Hinweis samt Betrag. Mit dem alten Beleg schlugen Länge und Wortlaut fehl. Am Rand steht nun „einen Einkaufswagen“ (60 Zeichen mit Ort und Betrag). Im Katalog bleibt es der kostenfreie Wagen, den Adam für einen Euro kauft. Den Witz erklärt der Chat.

Build, ESLint und acht betroffene Prüfstände grün. Die erste Rüttel-Probe zeigte zusätzlich, dass `kaufwahl` beim Sieg des Wagens den Wortlaut der Wahl auch auf dem Beleg suchte. Die Wahl behält den vollen Namen. Der erneute Lauf von `kaufwahl` bestand alle drei Verschiebungen, ebenso `streamgags`, `fundstuecke` und `gifhorn`. Die vollständige CI läuft auf dem nachgebesserten Stand erneut.

[Unabhängige Prüfung der Mitfahrer](https://github.com/Origamihase/racer/issues/305#issuecomment-8052102013). In 24 Fahrten von A39 und A7 bis in den nächsten Ort verschwanden keine Fahrzeuge. Alle 43.007 geprüften Positionen lagen auf der Fahrbahn. Am Ortsschild fuhr der Sportwagen bei trockener Straße noch rund 60 km/h. Dreißig Meter weiter hält er die Toleranz des Prüfstands ein. Der Projektleitung liegt eine Gegenprobe mit früherem Bremsbeginn vor. Die separate [Meldung zum Gegenverkehr](https://github.com/Origamihase/racer/issues/305#issuecomment-8050979344) bleibt offen. An der Verkehrslogik ändert dieser Lauf nichts.

## Gemeinsamer Lauf 9 am 25.12.2026

Auf [#487](https://github.com/Origamihase/racer/pull/487) bei `2f1a79c1`. Der Merge hat denselben Inhalt wie der geprüfte Stand bei `3d7713aa`.

### Mini Adams kurze Reaktionen

[Belege und Auftrag](https://github.com/Origamihase/racer/issues/305#issuecomment-8046119901). `590ba614` lässt Mini Adam gelegentlich auf eine Überraschung mit „Oha!“ oder einem der belegten Sätze reagieren. Bei einer laufenden Ansage bleibt es beim Gesicht. Wenn eine Reaktion nach 0,7 Sekunden nicht mehr passt, entfällt sie. Mindestens vier Minuten Abstand und höchstens acht Rufe in einer gleitenden Stunde. Die eigene Zahlenfolge verschiebt weder Verkehr noch Gebote.

`oha` prüft unter anderem die Kollision mit einer zweiten Überraschung, die Warteschlange und abgebrochene Durchsagen. In vier simulierten Stunden mit Stimmen wurden alle 17 begonnenen Reaktionen zu Ende gesprochen, in den vier Fahrten sechs, fünf, drei und drei. Diese Probe misst den Ablauf. Wie die Windows-Stimme klingt, bleibt offen.

Bei verschobenem Zufall blieb unter einer von elf Adam-Zeilen das Radio laut (`stream-leck`). `Oha` setzt die Zeit für die leisere Wiedergabe jetzt ab dem Sprechbeginn mindestens bis zum Ende der angezeigten Zeile. In `testlauf6` kamen bei um drei Würfe verschobenem Zufall zwei Rufe direkt nach einer Durchsage, einer unmittelbar davor. Die Stimme beachtet beim Anlass und beim Wiedergabestart auch die reservierte Pause. Der Linksverkehrstest hatte den neuen Unfallaufruf nicht nachgebildet. Er prüft jetzt auch, ob der Rempler den Ruf unterbindet.

### Der Chat stimmt beim Einparken ab

[Vorbild](https://github.com/Origamihase/racer/issues/305#issuecomment-8046119576). `f6426e70` nimmt zwei oder drei bezahlbare Artikel aus dem tatsächlichen Angebot. Der Gewinner und das Mitbringsel für die Szene stehen beim Aufbau fest. Der Chat zeigt die passenden Stimmen beim Einparken, der Rand nennt vor dem Tresen den Sieger. Drei oder vier Stimmen ersetzen bisherige Rufe. Bei nur einem Artikel entfällt die Wahl. Auch die 33 Weihnachtsmärkte machen mit. Ein bezahlbarer Einkauf aus dem örtlichen Archiv gehört zur Wahl und gewinnt im Mittel jedes zweite Mal. Nur zwei mögliche Artikel tauschen beim nächsten Mal ihre Nummern.

`kaufwahl` zählt den sichtbaren Chat nach und vergleicht ihn mit Gewinner, Rechnung und Szene. 52 Abstimmungen, 26 Einkäufe ohne Wahl, kein Zeitaufschlag gegenüber demselben Artikel und derselben Stimme. Mit dem Zähler bei 1702 gab „milchreis_mit_zimt“ in der Testfahrt durch Sinsheim-Reihen zwei Stimmen ab. Wiederkehrende Namen erhalten pro Abstimmung nur eine Stimme.

Der erste CI-Lauf meldete 28 Treffer in `fundstuecke`. Der Prüfstand erwartete bei einem belegten Kauf ausschließlich diesen Artikel. Jetzt prüft er das ganze Sortiment für die Abstimmung anhand der Fundstücke und Szenen. Doppelte und ortsfremde Artikel sind ausgeschlossen, am Andenkenstand verdrängt das örtliche Andenken weiterhin den Magneten. Alle 4.972 Einzelprüfungen bestanden.

Die Rüttel-Probe zeigte außerdem einen zu langsamen Auftakt der Wahl. Der erste Zähler in `chatstimmung` kannte nur die Drängler. Selbst mit den tatsächlichen Stimmen kamen in Berlin in den ersten 4,5 Sekunden zu wenige Zeilen. Der Abstand der Stimmen beträgt jetzt eine Sekunde, unabhängig vom Vorrollen. Bei drei Stimmen folgt der vierte Ruf 0,4 Sekunden nach dem Parken. Die Zahl der Zeilen und die Zeit am Stand bleiben gleich.

### Hinter dem Ladepark

Der neue Prüfstand verwendet `assert.equal` für die gesammelten Sichtfehler, damit `geaendert` sie auch beim getrennten Prüfen einzelner Abschnitte erkennt.

[Auftrag](https://github.com/Origamihase/racer/issues/305#issuecomment-8045396809). `2141bd7f` plant Häuser, Gehweg und Garten hinter der Ladebucht für Hauptmenü, Ausparken und späteres Laden gemeinsam. Nur Fernformen, keine neuen Shaderprogramme. Der Ortssteckbrief bestimmt Fassaden, Dächer und Bäume. Die neue Gasse ist frei gestaltet. Die Kamera, die Bucht und das Gebiet für die Zufahrt bleiben unverändert.

`ladeviertel` misst mit der Titelkamera über alle 401 Startorte. Rechts vom Menü lag die Belegung vor der Änderung bei 0,0 bis 49,7 %, im Mittel 22,7 %. Jetzt sind es 59,3 bis 81,5 %, im Mittel 68,7 %. Die Ladebuchten in London, Dublin und Tokio sind zusätzlich geprüft. Der 6 cm hohe Kiesweg trägt auch den Hund. `koplanar` prüft seine Kanten und die Höhe der Füße. In fünf Kaltstarts je Stand, abwechselnd in Wurzen bei 960 × 540 in Chromium mit Softwaregrafik und ohne parallele Prüfläufe, betrug der Median bis zum ersten Bild 24,54 s vorher und 23,29 s nachher. Beide Stände laden 137 Shaderprogramme. Mit parallel laufenden Prüfständen schwankten die Zeiten zwischen 33,77 und 75,63 s. Die Messung belegt keinen Geschwindigkeitsgewinn auf echter Hardware.

### Völkerschlachtdenkmal in Leipzig

`cd52613a` nutzt den Quaderverband der großen Kulissen. Die vier Bögen haben Leibungen und zurückliegende Fenster. Am Sockel führen Stufen hinauf zu den Reliefs und zum Erzengel, über dem Umgang stehen zwölf Wächter. Die Maße, der Standort, das Wasserbecken und die Beleuchtung bleiben erhalten. [Vorbild und Quellen](ORTE.md#naturstein).

`leipzig` misst den Blick durch die Bögen, Mauerwerk und Beleuchtung. 6.393 Dreiecke nah und 2.854 fern, unverändert drei Geometrien. Die erste Gegenprobe fand zwei überlappende Flächen an den Händen. Nach der Korrektur aus fünf Richtungen kein Treffer in beiden Formen. Vom Cockpit verdecken die A-Säule und weiter vorn die Häuserzeile einen Teil des Denkmals. Die Fotos zeigen auch den freien Blick vom Becken aus.

### Unabhängige Prüfung der NPCs in Wolfsburg

Zusatzprobe zu `b76489f7` und `d6ebca69` mit Keim 17 in `mitverkehr`, hinten ein zusätzlicher Lkw mit v0 = 90, trocken und bei Regen, mit 15, 30 und 60 Schritten pro Sekunde. Alle sechs Fahrzeuge hielten, der erste fuhr nach der Freigabe los. Abstand zur Schranke mindestens 2,98 m und zwischen den Fahrzeugen mindestens 2,72 m. Bei ausgeschalteter Erkennung fuhr der Lkw durch. Eine kurze Bremsung 710 m vor der Schranke entfiel bei sonst gleicher Fahrt, sobald der Spieler erst 150 m hinter dem Abzweig bremste.

[Spielbilder aus acht Startorten, Einkauf in Berlin und Leipzig](https://github.com/Origamihase/racer/tree/0b5b7a2b1d4b47acc2d2498be54351096e112233)

## Gemeinsamer Lauf 8 am 24.12.2026

Auf [#486](https://github.com/Origamihase/racer/pull/486) bei `7be2ffcb`. Die ausgelieferte Spieldatei aus Lauf 7 ist bytegleich mit dem lokalen Build des Merge-Commits.

### OMIs Korrektur vor Hanau

[Zweiter Rüttellauf von #487](https://github.com/Origamihase/racer/actions/runs/51680239730/job/159753644461), `ansagen`, Saat 12. OMI kündigt bei 985 m die Ausfahrt an. William beginnt bei 775 m den Lava-Countdown. Ein Gebot bei 762 m ändert die Richtung. Nach Countdown, Auflösung und Gong bleiben 243 m. Die Richtigstellung verfällt bei 250 m.

`Lava.ausfahrtOffen()` prüft beim tatsächlichen Start, ob die angesagte Richtung noch wechseln oder eine Richtigstellung fällig sein kann. Eine bereits laufende Runde bleibt unberührt. Ist das Zeitfenster für die Brücke vorbei, fällt das Spiel ohne Zahlung aus. Bei gleicher Fahrt sagt OMI jetzt bei 412 m an, dass wir auf der Straße bleiben. `lava` prüft auch die genaue Gebotsgrenze, eine noch ausstehende Korrektur und die Freigabe nach der Ansage oder bei einer neuen Gabelung.

### Laufende Lava-Runde und Beginn der Sprechprobe

[Erweiterte Rüttel-Probe von #487](https://github.com/Origamihase/racer/actions/runs/51683525421/job/159764609327). Bei Verschiebung 9 startet in Stream 8 die letzte Runde bei 2997,53 s. Nach der Einleitung steht am Ende der 50 Minuten noch die Zehn. Der Prüfstand führt diese Runde zu Ende und verlangt auch hier mindestens fünf streng absteigende Zahlen ab zehn.

Bei Verschiebung 126 kam vor der isolierten Sprechprobe ein Navi-Gebot. Die frische Sprachwarteschlange wird jetzt zum geplanten Sprechbeginn eingesetzt. Der konkurrierende Satz von OMI nach einer Sekunde, alle sieben Sprachfälle und die acht langen Testfahrten bleiben erhalten. Nachstellen mit `RUETTEL=126 node --import ./tools/lib/ruettel.mjs tools/lava-test.mjs` und entsprechend mit 9. Nur die Probe ist geändert.

### Zwölf weitere Fans

[Auftrag](https://github.com/Origamihase/racer/issues/305#issuecomment-8046120200) in `32ddd2b7`. Alle zwölf kommen als VIP, im Abspann, mit eigenem Abo, grünem Herz und den allgemeinen Chatzeilen vor. Sie spenden und verschenken keine Abos. Bei 10.000 Starts kam jeder der 35 Fans in 37,44 bis 39,91 Prozent der Streams vor. In sechs von 20 Plänen fehlten bis zu drei Straßennamen. Nur dort bekommt auch die zweite Ecke einzelner Plätze eine Tafel. Auf einer Seite liegen weiter mindestens 14 m dazwischen. Die Stadt wählt je Durchfahrt bis zu sechs Reaktionen aus den anwesenden Gästen. Sonst schrieb der Chat bei 30 km/h bis zu 29 Zeilen und die letzten drei Namen hatten gar keine Straße.

Build, ESLint, `discordfans`, `modellstadt`, `modellbahn`, `modellstadtchat`, `sprache`, `spendentexte`, `zufall`, `lautschrift`, `mindestbrowser`, `abspannzahlen` und `regeln` sowie die drei Rüttelrunden der geänderten Prüfstände grün. Chat und Abspann in Chromium auch bei 320 und 360 Pixeln Breite und im Querformat geprüft. Die Stimmen bekommen die lesbaren Namen, die Anzeige behält die Schreibweise. Deutsche Lautfolgen mit eSpeak NG verglichen. Die Stimme auf Windows bleibt zum Anhören offen.

### Preise im Shop

[Preistabelle mit Quellen](https://github.com/Origamihase/racer/issues/305#issuecomment-8048226623) in `caad4965`. Der gesamte Ausbau kostet 61.300 statt 22.200 Euro. Sechs Einstiege kosten höchstens 250 Euro. Für die Sammlung gilt weiter der hundertfache damalige Kaufpreis. Ihr Anteil am Gesamtpreis der Upgrades ist deshalb kein Prüfmaß mehr. `sammlung` prüft stattdessen den günstigen Einstieg, die erste spürbare Verbesserung nach zehn gemütlichen Minuten und das Laden einer bereits gekauften Stufe. Die alte Version fiel bei drei Prüfungen durch. Bei der neuen sind Build, ESLint, zwölf Prüfstände einschließlich `minus`, `tabs`, `menues` und `sammlung` sowie drei Rüttelrunden grün.

In Chromium auf dem Stand von #486 die erste Stufe des Fahrwerks für 450 Euro gekauft. Beim Laden in Lauf 8 blieben Stufe und 4.950,55 Euro erhalten. Der Kauf der zweiten Stufe für 4.950 Euro hinterließ auch nach dem Neustart genau 55 Cent und Stufe zwei. Bei sechs Breiten von 320 bis 1050 Pixeln blieben die Preise im Knopf. [Bilder aller drei Änderungen](https://github.com/Origamihase/racer/tree/80f5224e7b985b712ffc5c32129d123872c627ac). Im gemeinsamen Stand sind Build, ESLint und 30 betroffene Prüfstände grün.

### Unabhängige Prüfung des Gegenverkehrs

Alle 427 Plätze, 14 verschiedene Geometrien und acht Fahrzeugarten geprüft. Auf der Spur aus #465 stimmen die Abstände auch mit den interpolierten Bordsteinen aus `buildPiece`, der gedrehten Karosserie und 2,5 cm Schrittweite. Das Wohnmobil bleibt mindestens 9,92 cm vom äußeren Bordstein und 49 cm von der Insel entfernt. Ein längeres Fahrzeug braucht wegen des Hecks eine neue Gegenprobe.

### Wiesenrand

[Meldung am Brett](https://github.com/Origamihase/racer/issues/305#issuecomment-8045920658). Der Zweig baut auf [Lauf 7](https://github.com/Origamihase/racer/pull/486) auf. Von Torfhaus nach Clausthal-Zellerfeld bei 72 km/h mit Keim 23 reichte kurz vor der Kehre ein Dreieck des Wiesenrands quer durch die Kamera. Bei 1212 m verdeckte es in der Gegenprobe 51.192 Bildpunkte am Himmel. Seine Eckpunkte lagen auf verschiedenen Seiten der Falte, daher erfasste die Prüfung an den Ecken allein das Dreieck nicht.

`f5170fcc` prüft auch die Fläche dazwischen und schneidet den Wiesenrand vor dem Auge ab. Nur dieser zusätzliche Boden schreibt anschließend die hinterste Tiefe. So bleibt die Lücke unter den Bäumen geschlossen. `npm run build` und `npm run fangboden` prüfen im Browser bei 1212 m den freien Himmel, bei 1360 m den Waldrand mit und ohne Bewuchs sowie vor den Kehren in Torfhaus und Traben-Trarbach die Fahrbahn. Die erste Gegenprobe mit der Korrektur ergab 0 von 65.554 Himmelspixeln mit Wiese und keine Änderung auf beiden Fahrbahnen. Die Prüfung in Chromium mit SwiftShader ersetzt keine Fahrt auf dem Windows-Notebook des Eigentümers.

## Gemeinsamer Lauf 7 am 24.12.2026

Ausgangspunkt ist [#483](https://github.com/Origamihase/racer/pull/483) bei `512d72fd`. Die [Auslieferung](https://github.com/Origamihase/racer/actions/runs/51663356504) und die abgerufene Spieldatei stimmen mit dem lokalen Build überein.

- **BrunnenTV Sport** Der Eigentümer hat für die mitfahrende Kamera ausdrücklich „Den geparkten Tesla mit leerem Fahrersitz zeigen“ gewählt. In `b9059e6a` bleibt der Wagen auf seiner Parkposition. Nur während des Laufs ist der Fahrer im Sitz ausgeblendet. Die Kamera schwenkt weich an den Außenspiegeln vorbei. Beim Ende und beim Abbruch sitzt Mini Adam wieder im Wagen. Normale Folgen und der Bildausschnitt fürs Album bleiben erhalten. Geprüft an allen 427 Orten, auch die Einblendung „Schöner Brunnen“, schräges Parken und Spiegelungen auf nasser Straße.
- **Sicht am Platz** Der Dunst für den Innenspiegel verdeckte die Straße hinter dem Brunnen und den Läden. In `302c4a8f` reicht die Sicht der Außenkamera bei trockenem Wetter bis 290 m. Gegenverkehr bleibt bis 300 m. Spiegel, Fahrt und voller Regen behalten ihre bisherigen Werte. `dunst` und `gegenverkehr` prüfen alle Orte. Kahle Rückseiten und fehlende Bebauung bleiben für den nächsten Schritt offen.
- **Mitleidskauf** `96670e2e` zeigt die Karte am Lesegerät. Grün und der kurze Bestätigungston folgen der Buchung. Am Kaugummiautomaten bleibt die Münze. In `ec3713f6` hat der Würfel in Hannover jede Zahl von 1 bis 100 einmal. `marktkauf` und `platzladen` prüfen Griff, Zeitpunkt, Preis und Beschriftung.
- **Streifenwagen** Die bisherige Mütze sah hinter der Scheibe wie Haar aus. `2563cf1a` gibt beiden Polizisten Schirmmützen mit hellem Band. `autobau` prüft beide Formen und die Geometriegrenzen. Die 31 anderen Fahrzeugnetze stimmen im unabhängigen Vergleich überein.
- **Beiträge von Claude** [#484](https://github.com/Origamihase/racer/pull/484) bei `41880ca3` stabilisiert Fenster in Kurven und schließt Baumkronen. Bei der Gegenprobe an 141 Haus- und Kirchennetzen passten auch in engen Kurven alle Punkte in ihre Hüllen. [#485](https://github.com/Origamihase/racer/pull/485) bei `ce7b1f98` zählt bei Lava bis null und spricht das Ergebnis aus. `lava` und `testlauf6` grün.

**Nachprüfung von [#486](https://github.com/Origamihase/racer/pull/486)** Die erste CI meldete drei Fehler. Beim Neustart im Einkauf prüft `szenen-neustart` jetzt die wiederverwendete Karte, den Rahmen und das Lesegerät statt des alten Geldstücks. Beim Abbruch wird die Karte versteckt und die Anzeige wieder orange. Die Finger verwenden das bereits geladene Stoffmaterial des Arms. Die Kamera bekommt die beiden geordneten Dunstgrenzen auch für Zwischenwerte bei Regen direkt aus `platzDunst`. Gezielte Gegenproben mit `szenen-neustart`, `shadermuster`, `dunst` und der Marktszene in Chromium.

Die einzelnen Änderungen an Sport, Dunst, Karte, Würfel und Streifenwagen sind mit drei Verschiebungen geprüft. Für die Kombination gelten die vollständigen Prüfungen des gemeinsamen Laufs. Offen bleibt die getrennte Suche nach [kurz aufblitzender Wiese](https://github.com/Origamihase/racer/issues/305#issuecomment-8045920658).

## Gemeinsamer Lauf 6 am 24.12.2026

[#479](https://github.com/Origamihase/racer/pull/479) ist bei `c3f84440` [online](https://github.com/Origamihase/racer/actions/runs/51657102068). Die abgerufene Spieldatei ist identisch mit dem lokalen Build. Im [nächsten Lauf](https://github.com/Origamihase/racer/issues/305#issuecomment-8044405741) kommen diese Änderungen zusammen.

- **Rangieren** In [#481](https://github.com/Origamihase/racer/pull/481) bleibt beim Anfahren bis 16 km/h mindestens der Lenkeinschlag der Mittelstellung verfügbar. Bis 30 km/h geht er stetig in die bisherige Einstellung über. Eigene Gegenprobe mit niedrigster Empfindlichkeit, 30 Startwerten, neun Bildraten und drei Geschwindigkeiten. Nach einem Frontalstoß zurücksetzen, dann rechts vorbei. Vorher gelangen 0 von 810 Fahrten, jetzt 810. `steer` und `verkehrski` auch mit drei Verschiebungen grün.
- **Lizenz** [#480](https://github.com/Origamihase/racer/pull/480) bei `70d3f657` übernimmt die vom Eigentümer gewählte PolyForm Noncommercial License 1.0.0. Wortlaut unabhängig verglichen, Auslieferung geprüft. Die Angaben zu fremden Inhalten bleiben bestehen.
- **Wissensarchiv** [#482](https://github.com/Origamihase/racer/pull/482) beschränkt sich auf `backrooms/`. `zitatort` und `aufschriften` jeweils auch mit drei Verschiebungen grün.
- **Schwangau** Die glatten Wände von Neuschwanstein bekommen in `2e452690` Fenster über mehrere Geschosse, Gesimse und Erker. Der Torbogen ist offen. Der ortsfeste Maibaum bleibt wie vom Eigentümer bestätigt. [Fünf Bildpaare](https://github.com/Origamihase/racer/tree/360e67ac9b77dad3bac5d4bc1b5a970c2b94cafd/neuschwanstein) bei Tag und Nacht. Bei 14 von 16 geprüften Wandflächen fehlten Fensterreihen, jetzt bei keiner. 12 Prüfstände grün, `burgen` und `koplanar` mit drei Verschiebungen. Geprüft in Chromium, nicht auf dem Gerät des Eigentümers.
- **Wiederholte Reiseziele** In `1ca1770b` merkt sich Trip jeden Ort nur einmal. 50 Fahrten zwischen zwei Orten belegen zwei Einträge. Besuchszähler und Ereignisse zählen weiter jede Fahrt. `trip`, `journey`, `dauerlauf` und `reisekarte` grün, `trip` zusätzlich mit drei Verschiebungen.
- **Heuschober** In `224b566b` bekommt der Balkenbau die Option `caps`. Sechs zuvor offene Stirnflächen sind geschlossen. `weide` auch mit drei Verschiebungen grün.

Die Kartenzahlung bleibt für die Prüfung aller Kameras und Übergaben separat. Gifhorn folgt danach. Die Bestandsaufnahme zu 9.1 und Messungen zu 9.3 liegen auf `codex/aufbau-pruefen`. Keine Umstrukturierung in diesem Lauf.

## Gemeinsamer Lauf 5 am 24.12.2026

[#478](https://github.com/Origamihase/racer/pull/478) ist als `db83db39` online. Die [Veröffentlichung](https://github.com/Origamihase/racer/actions/runs/51635918036) hat den geprüften Inhalt erkannt. Die von Pages abgerufene Spiel-Datei stimmte bytegenau mit dem lokal gebauten Stand überein.

Für den [fünften Lauf](https://github.com/Origamihase/racer/issues/305#issuecomment-8041792864) hat Claude zwei Teile freigegeben.

- **Sonnenzeiten** In `25ae44e7` folgen Dämmerung und Licht dem Reisetag und dem Ort. Im Dezember leuchtet der Schmuck in Deutschland schon am späten Nachmittag. Der Abschied „Gute Nacht“ richtet sich weiterhin nach der Uhr. [Bilder und Gegenproben](https://github.com/Origamihase/racer/tree/codex/bilder/sonne) einschließlich der Reise nach Kapstadt. Elf lokale Prüfstände und drei Verschiebungen für Sprache und Tageszeit sind grün.
- **Boden und Pflanzen** In `cc85699e` bekommen 107 Gegenden eigene Bodenfarben und regionalen Bewuchs. Beim Wechsel des Startorts konnte die Farbe der alten Reise erhalten bleiben. Zwei verschiedene Fahrwege können dieselbe Versionsnummer haben. `3964b6af` prüft zusätzlich die Identität des aktuellen Abschnitts. Beim Durchlauf aller 160.400 gerichteten Startortwechsel mit derselben Zufallsfolge sank die Zahl der falschen Farben von 122.334 auf null. Die zwei Gegenbeispiele im Prüfstand waren vorher rot. Die drei Verschiebungen sind grün.
- **Schatten am Straßenrand** Im [ersten Lauf](https://github.com/Origamihase/racer/actions/runs/51639325815) blieben vor Bad Salzschlirf bei 29 230 m einzelne helle und dunkle Punkte auf den Halmen. Die Gegenprobe in Chromium mit derselben Messung ergab 129 Punkte, ohne die Blumen 97 und ohne den ganzen Saum 36. Ab drei Metern nimmt der Anteil gestreuten Sonnenlichts am Saum bis auf ein Viertel zu. Mit allen Pflanzen blieben 85 Punkte (0,037 %). Die Fahrbahn und die Schattenkarten sind unverändert. `gras` war vor der Korrektur rot. Danach waren `gras`, `ufer`, `bodenfarbe`, `schattenflimmern` und die drei Versätze für Gras und Ufer grün.
- **Ladebild** In `7b1952c3` reicht Mini Adams Bart wie an der Plüschfigur über die Wangen bis unter das Kinn. [Der Bildvergleich](https://github.com/Origamihase/racer/tree/codex/bilder/vollbart) ist vom Eigentümer bestätigt. Die gezeichnete Dämmerung bleibt unabhängig von der Reiseuhr. Chromium und WebKit wurden in sechs Fenstergrößen geprüft.
- **Giebel am Platz** In 282 von 427 Ortsplänen war die rechte Wand hinter dem Laden leer. `bb5ce686` ergänzt an dieser Stelle Fenster und Fachwerk passend zur Bauweise. [13 Beispiele](https://github.com/Origamihase/racer/tree/codex/bilder/giebel) mit Quellen, je zweimal aus dem Wagen und vom Platz. Die Prüfung deckte auch zu dicke Fensterkreuze und flimmernde Kanten auf. Beide sind korrigiert.
- **Nachprüfung der Platzwände** Im [zweiten Lauf](https://github.com/Origamihase/racer/actions/runs/51647592842) hatten 139 Hausvarianten nur an einer Stirnseite ein Rankgitter. Beide Seiten nutzen jetzt dieselbe Regel. In 19 Orten las die Prüfung den Zusatz `-platz` als Baustil. Sie prüft nun, dass die Vorlage existiert und ihre Bauweise zum Ort gehört. Die Mindestanteile und die Laubprüfung bleiben gleich. Lokal sind alle sieben betroffenen Prüfstände grün, dazu je drei Verschiebungen für Häuser, Ortsbild und Laub.
- **Laternen** `aefaedac` verschiebt störende Masten in halben Metern längs der Straße, höchstens drei Meter. An sieben Läden und drei Weihnachtsmärkten wurde die [Sicht auf die Zeichen](https://github.com/Origamihase/racer/tree/codex/bilder/masten) frei. Aus 30 Metern sind bei 918 von 920 Plänen mindestens fünf der neun Punkte je Zeichen zu sehen. Die zwei bekannten Sonderfälle beim Start bleiben in der Ausgabe. In Rex steht der Brunnen vor dem Dachzeichen, in SkylineTV-LIVE-Stadt fehlt das P. `--streng` meldet beide rot.
- **Zusammenspiel** Die [Absprache zum Neustart](https://github.com/Origamihase/racer/issues/305#issuecomment-8043033322) umfasst diese fünf Teile. Der [freigegebene Lizenzentwurf #480](https://github.com/Origamihase/racer/issues/305#issuecomment-8043128564) ist für den nächsten Lauf vorgemerkt. Build, ESLint und zehn gemeinsame Prüfstände waren lokal grün. Vor dem Merge den vollständigen gemeinsamen Lauf abwarten.

## Gemeinsamer Lauf 4 am 24.12.2026

Der dritte Lauf [#475](https://github.com/Origamihase/racer/pull/475) ist als `f689829a` online. Die [Veröffentlichung](https://github.com/Origamihase/racer/actions/runs/51612285243) erkannte den schon geprüften Inhalt. Die von Pages abgerufene Spiel-Datei war bytegleich mit dem Build bei derselben Versionsmarke.

Der vierte Lauf beginnt auf diesem Stand. Die Freigabe und die Aufgaben stehen in [#305](https://github.com/Origamihase/racer/issues/305#issuecomment-8034851634) und [#474](https://github.com/Origamihase/racer/issues/474).

- **Dörfer und Advent** Mit `6945845d` kommen die Dörfer und die Lichterketten. Der [Adventspatch](https://github.com/Origamihase/racer/issues/305#issuecomment-8036292185) von Claude ist als `3a617307` enthalten. Lkw, Durchsagen und Chat richten sich nach dem gleichen Datum wie der Schmuck. Sieben Prüfstände und die drei Verschiebungen der vier geänderten Prüfstände sind lokal grün.
- **Einkauf und Kaugummis** `b4ca0f55` enthält [#477](https://github.com/Origamihase/racer/pull/477) und die Minispiele. An den Parklücken wechseln Laden und Markt nach Jahreszeit. Bei der Anfahrt verdeckten Laternensterne das P oder das Dachzeichen. `8c11370b` hält die letzten 30 Meter auf der Ladenseite frei. 854 Anfahrten in der Testkopie, davon 368 verbessert. Neun Stellen bleiben offen, sieben davon wegen Laternenmasten. Die Prüfung per Sichtstrahl bleibt vorerst in der Testkopie.
- **Chat** In `a6fbd5c4` setzt ein Kommentar über Hände am Lenkrad die Cockpitansicht voraus. Geprüft auch in der Drohne und beim Laden.
- **Brunnen** [#476](https://github.com/Origamihase/racer/pull/476) verbessert den Vergleich der Baupläne. Beim Rundgang zeigte die Kamera in Genf und Hannover im Moment des Rufs nur die Häuser gegenüber. `f3df9a52` begrenzt den Blick für Film und Album bei ausgefallener Fontäne auf die noch sichtbare Höhe. 624 Einzelprüfungen in sechs Orten mit vier Zuständen, sieben Prüfstände und alle drei Verschiebungen von `brunnenhalt` bestanden. Im gebauten Spiel vorher und nachher bei Tag und Nacht verglichen. Mit laufender Fontäne blieben die Bilder von Hamburg, Halle, London und Wien gleich. Die Hochkantprobe für Automat und Einparken und der Prüfstand für Herrn Schönnbrun sind grün.
- **Durchsicht** Die erste Kombination mit Läden, Minispielen, Blick zum P und Chat bestand 36 Prüfstände. Die beiden Korrekturen aus #475 sind mit den neuen Inhalten noch einmal auf der zusammengeführten Fassung geprüft. Der Rundgang durch alle 427 Orte läuft weiter.

- **Anleitung** `c368b931` stellt die Aktionstaste im README und die beiden belegten Orlando-Zitate in INSIDER richtig. Der unveränderte Prüfstand `insider` bestand alle 464 Prüfungen auch mit den drei verschobenen Zufallsfolgen.
- **Kaugummiautomat** Bei leerem Fach kam gelegentlich ein Tipp zum Zeitpunkt des Drückens. Außerdem konnte die Erklärung des Studios die Reaktion auf die erste leere Ausgabe verdrängen. Jetzt hat diese Reaktion Platz. Die Vorführung plant nur schon befüllte Fächer ein. Nur bei der Vorführung am klebrigen Rad kommt das erste Ziel zwei Fächer früher. Der Tontest zieht für die fortlaufende Ratsche auch unter den Deckeln volle Fächer, damit die Runde nicht nach einer Münze endet. Die Grenzen für die Dauer und die hörbaren Zähne bleiben gleich.
- **Nachprüfung** Die drei Fehler aus der CI sind lokal mit denselben Zufallsfolgen behoben. Die Tafel muss jetzt bei jedem vorgemachten Griff treffen. Bei 15.000 Vorführungen in sechs Wetten kein Fehldruck und kein fehlender zweiter Griff. Build, ESLint, `automatenrede`, `kaugummi`, `kaugummi-ton` und `drehscheibe` einschließlich der drei Verschiebungen sind lokal grün. Vor dem Merge den vollständigen gemeinsamen Lauf abwarten.

- **Grenzfall in der Tonprobe** Mit Verschiebung 14 endete Wette 3 nach 15 sofortigen Treffern mit genau 15 hörbaren Zähnen. Die Probe auf mehr als 15 Zähne lässt die Scheibe unter den Deckeln vor jedem Griff ein Fach weiterlaufen. Der alte Fall ist nachgestellt, die normale Folge und alle 32 Verschiebungen sind lokal grün. Spiel und Prüfgrenze bleiben gleich.

- **Automat hochkant** Eine Meldung mit drei Zeilen lag in 360 × 560 beim Ergebnis auf Mini Adams Augen. Die Klick-Probe stellt diese Länge bei jeder der sechs Wetten zusätzlich zur tatsächlich angezeigten Meldung her. Zuvor 14 Überschneidungen in 375 × 553 und 360 × 560. Die schmale Hochkantansicht nutzt jetzt einen Teil des bisherigen Abstands zum Chat und setzt die Zeilen enger. Kamera, Schriftgröße, Texte und Warteschlange bleiben gleich. Build, ESLint, neun betroffene Prüfstände und die Klick-Probe für beide Handyszenen vor Ort grün.

## Gemeinsamer Lauf 2 und 3 am 24.12.2026

Auf `codex/lauf-3` steht die Zusammenführung von Claude `89943980` einschließlich [#468](https://github.com/Origamihase/racer/pull/468). [Freigabe und Liste der einzelnen Zusammenführungen](https://github.com/Origamihase/racer/issues/305#issuecomment-8034717647).

- **Torfhaus** Die Felder verdeckten so viel vom Bodenloch, dass die Gegenprobe in #468 nur noch 184 statt mindestens 300 Bildpunkte fand. `7f85e614` behält den Blick im Spiel und misst zusätzlich ohne Bewuchs unterhalb des echten Horizonts. Lokal waren es an der rechten Seite 185 und 980 offene Bildpunkte, mit dem Wiesenrand beide Male null. Links davon ist bei x 456 bis 480 noch ein kleines Dreieck offen. Es gehört in eine eigene Untersuchung.
- **Jahreszeiten** `0196410f` umfasst Platzbaum, Winterbepflanzung der Kübel und Inseln, fünf neu gemessene Brunnen und den ersten Teil von [#474](https://github.com/Origamihase/racer/issues/474). 390 Orte bekommen im Advent Tanne und Laternensterne. Die 33 Marktorte behalten ihren Schmuck. Der Test vergleicht alle 427 Orte im Dezember, Januar und Juli, dazu beide Anfahrten. Die Lichterketten folgen getrennt.
- **BrunnenTV Sport** `d3878d83` führt die Kamera höher und hält das Becken beim Ruf im Bild. Mini Adam läuft, der Wagen bleibt unsichtbar am Stellplatz. Alle 427 Orte mit und ohne Walte im Hoch- und Querformat geprüft, zusätzlich Spielbilder aus Waldbreitbach, Halle und Darmstadt.
- **Prüfzeit** `62ded8c7` teilt die Prüfstände und die drei verschobenen Zufallsfolgen auf. Beide Rundfahrten beginnen unabhängig. Die Sammelprüfung erkennt fehlende und übersprungene Teilprüfungen. 195 lokale Prüfungen einschließlich Gegenproben. Vor dem Merge den vollständigen GitHub-Lauf prüfen, anschließend Vorvergleich auf main und Veröffentlichung auf Pages kontrollieren.

Wer an welchem Bereich arbeitet, steht in [AGENTS.md](../AGENTS.md).

### Nachprüfung von #475

- **Hinweise** Beim gemütlichen Fahrer mit Keim 33 und Verschiebung 1 fehlte bei 656 Sekunden der Gruß am Brunnen. Zwei Zielmeldungen mit je 20 Sekunden Frist standen vor zwei Grüßen mit je sechs Sekunden. Bei gleicher normaler Priorität zählt nun die kürzere Restzeit. Warnungen und Sofortantworten behalten ihren Vorrang. Ein verdrängtes Angebot kehrt erst nach dem verdrängenden Hinweis zurück. Die 22 Einzelprüfungen und alle drei Verschiebungen von `hinweise` sind lokal grün.
- **Sport** Die zweite Folge mit Keim 2 und Verschiebung 2 war in Schriesheim eine Sportfolge. `streamgags` verlangte noch das Megafon. Die Gegenprobe prüft jetzt dort alle vier Sprechernamen, die Reporterfrage und dass das Megafon im Wagen bleibt. Außerhalb des Sports gehören alle Megafonzeilen Herrn Schönnbrun. Die zuvor rote Verschiebung ist lokal grün.
- **Kamera und Flechten** In `eb112400` prüft die Gegenprobe zusätzlich 1.100 Kombinationen von Ort und Folge. In Perth gilt für Flechten dasselbe Kriterium für die Blattstruktur wie im Spiel.

## Versionsvergleich im Titel

- **PR / Commit & Datum** [#468](https://github.com/Origamihase/racer/pull/468) · `23c5bc2c`, `fad2fc6e` · 24.12.2026
- **Kategorie** Bedienung und Veröffentlichung
- **Ausgangslage** Der Eigentümer möchte über „Beta“ ein Update anstoßen und vor dem Neuladen selbst entscheiden. Auch bei einer unbekannten Version soll die Wahl bleiben.
- **Änderung** Der Titel zeigt beide Stände in Ortszeit. Verglichen werden die Kennungen. Nur bei sicherem Gleichstand verschwindet „Update ziehen“. Nur bei zwei erkennbar unterschiedlichen Versionen ist es vorausgewählt. Beim Öffnen und bei der Bestätigung holt das Spiel die eigene Startseite frisch. Bei Abbruch, Speicherfehler, Netzausfall, Zeitüberschreitung und inzwischen gleichem Stand bleibt die Seite offen.
- **Verifikation** Bau, Lint, Menüs und CI mit drei Zufallsfolgen, 292 Klicks in zehn Menüs, acht Kombinationen für die Vorauswahl. Ein HTTP-Test mit zehn Minuten Cache und simuliertem Versionswechsel prüft auch den Abbruch während der Anfrage. Nach genau einem bestätigten Neuladen blieben Guthaben und Lenkempfindlichkeit erhalten.
- **Nachprüfung** Der 44 px hohe Knopf lag in der Browser-Probe auf kleinen iPhones über dem Untertitel. Ohne Vollbildknopf rückt er jetzt zusammen mit dem Titel hoch. Mit DejaVu Sans und der lokalen Systemschrift jeweils 5.250 Fenster- und Menüvarianten ohne Überschneidung.
- **Folgehinweise für Claude Code** Beim Öffnen als lokale Datei lädt die Bestätigung nur die Datei wieder. Bei Änderungen am Startskript oder am Stil bitte Versionsmarken und Erkennung in `src/ui/update.js` gemeinsam prüfen. Die Anzeige des Datums beginnt mit der ersten Veröffentlichung mit Zeitstempel.

## Wiesenrand an engen Kehren

- **PR / Commit & Datum** [#468](https://github.com/Origamihase/racer/pull/468) · `ebb90ffc` · 24.12.2026
- **Kategorie** Grafik, Landstraße
- **Ausgangslage** Claude fand bei der Durchsicht von #453 hinter dem Waldrand einen Streifen Himmel. Das Weglassen der umgeschlagenen Wiese hielt die Fahrbahn frei, doch stellenweise fehlte damit auch der einzige Boden im Hintergrund.
- **Änderung** Der Fangboden ergänzt diese Teile der Wiese hinter der Welt. Die Flusslöcher, Textur und Regenfarbe sind dieselben wie beim Boden.
- **Verifikation** Build, Lint, Fangboden im Browser und ohne Grafik, Flüsse, Himmel und Tiefenprüfung. Vergleich vor zwei Farben bei Torfhaus. Die Gegenproben auf der Fahrbahn bleiben erhalten.
- **Nachprüfung der Rundfahrt** Bei Borken und an der Eder (Halt 26 und 29) zählte der zweite Durchgang als separates Bauteil. Die Stützpunktprüfung erkannte den Boden am Namen. Sie prüft nun das Bodenobjekt und für den Wiesenrand die Identität des Netzes und seiner Weltmatrix. Die Messwerte beider Durchgänge bleiben erhalten. Ein eigenes Netz und eine um 25 cm verschobene Kopie fallen in der Gegenprobe auf.
- **Folgehinweise für Claude Code** Bitte den Blick auf die Mosel und den Waldrand auch bei künftigen Landschaftsänderungen mitprüfen. Die neue Fläche nutzt den Hauptdurchgang des Fangbodens.

## Ladebild vor dem Start des Spiels

- **PR / Commit & Datum** [#468](https://github.com/Origamihase/racer/pull/468) · `16b36ea8` · 24.12.2026
- **Kategorie** Startseite und Grafik
- **Ausgangslage** Der Eigentümer wünscht einen schöneren Einstieg. Ohne JavaScript lag der dazugehörige Hinweis hinter der Ladeanzeige.
- **Änderung** Vektorszene mit Wagen, Mini Adam und Brunnen direkt in der Seite. Titel und OMI ordnen sich je nach Format an. Fehlermeldungen haben Platz, das Laden braucht keine weitere Datei.
- **Verifikation** Build, Lint, Prüfstände für Titel, Ladeanzeige, Auslieferung, Menüs und Fehlermeldungen. Die Browser-Probe hält das Laden an und misst die Texte. Zusätzlich 18 Fenstergrößen in Chromium und WebKit mit und ohne langen Fehlertext.
- **Folgehinweise für Claude Code** Der Schriftzug folgt weiterhin dem Spieltitel. Keine neue Startverzögerung. Die Ladeanzeige am unteren Rand behält ihre zehn Schritte.

## Seltenere Aufkleber auf den Heckscheiben

- **PR / Commit & Datum** [#468](https://github.com/Origamihase/racer/pull/468) · `32aae69e` · 24.12.2026
- **Kategorie** Grafik, Verkehr.
- **Ausgangslage** „Hallo Party People!“ und die anderen Heckaufkleber fielen dem Eigentümer sehr häufig auf. Die Quote stand auf 45 %.
- **Änderung** Für fahrende und geparkte Pkw gemeinsam auf 10 % gesetzt. Die Liste der Aufschriften nennt den neuen Anteil.
- **Verifikation** Build, Lint, 13 Prüfstände. 746 statt 3.305 von 7.200 fahrenden Pkw, 39 statt 161 von 355 geparkten. Alle 34 Motive erschienen, Sonderfahrzeuge blieben ausgenommen.
- **Folgehinweise für Claude Code** Alle Sprüche und Quellen bleiben erhalten. Bei den geparkten Wagen zählt die Stichprobe über alle fünf Schauplätze zusammen.

## Insassen im Gegenverkehr

- **PR / Commit & Datum** [#468](https://github.com/Origamihase/racer/pull/468) · `5a855001` · 24.12.2026
- **Kategorie** Fahrzeuge und Grafik
- **Ausgangslage** Durch die Scheiben waren nur Jacke, Haut und Haare zu sehen. Der Eigentümer wünscht Figuren aus Plüsch.
- **Änderung** Knopfaugen mit Lichtpunkten, gesticktes Lächeln, Wangen, Nähte am Kragen und Fäustlinge am Lenkrad. Gemeinsame Form für Pkw und Lkw bis 40 Meter. Bei leerem Platz nimmt die gesamte zweite Figur die Sitzfarbe an.
- **Verifikation** Build, Lint, Fahrzeugbau, Fernverkehr, Scheiben, Linksverkehr und Verkehrs-KI. Nahansichten im Spiel und Prüfungen aller zwölf Fahrzeugvarianten, aller 19 Pkw-Farben mit beiden Bremszuständen und der Modellgrenzen.
- **Folgehinweise für Claude Code** Die geparkten Wagen bleiben leer. Die Liste der Insassenfarben in fernform.js gilt auch für standwagen.js. Die Palette und die Zahl der Zeichenaufrufe reichen aus. Bei neuen Farben bitte auch die leeren Sitze prüfen.

## Veröffentlichung nach einem vollständig geprüften Merge

- **PR / Commit & Datum** [#468](https://github.com/Origamihase/racer/pull/468) · `210787e8` · 24.12.2026
- **Kategorie** GitHub Actions, Veröffentlichung und Zusammenarbeit
- **Ausgangslage** Nach #453 und #459 wartete das Spiel noch rund eine Stunde auf dieselben Prüfungen.
- **Änderung** Bei einem Push auf main prüft die CI beide Eltern, den Dateibaum, die Zuordnung zum gemergten PR und alle Pflichtprüfungen im selben grünen Lauf. Bei Unklarheit, im PR und von Hand laufen alle Proben. Der Build, die Versionsmarke und der Vergleich mit dem aktuellen main bleiben bestehen. Die Absprache zur Projektleitung steht in AGENTS.md.
- **Verifikation** Build, Lint, actionlint, ci-test und Pflichtprüfungen. Mit zwei Eltern wie im Workflow #453 und #459 wiedererkannt. Der Zweig vor dem Merge und jeder manuelle Start verlangen den vollen Lauf.
- **Folgehinweise für Claude Code** Beim ersten Merge in Actions kontrollieren, ob die Vorprüfung mit den Leserechten des Jobs dasselbe Ergebnis liefert. Keine Änderungen am Branch-Schutz. Den Hinweis in tools/PRUEFEN.md nach #464 nachziehen.

## Ein goldener Stressstern für den Mitleidskauf

- **PR / Commit & Datum** [#463](https://github.com/Origamihase/racer/pull/463) · `504cd593` · 24.12.2026
- **Kategorie** Weihnachtsmarkt, Modell und Handbewegung
- **Ausgangslage** Der Besitzer hat drei Fotos seines Stressballs als Vorbild für einen Mitleidskauf geschickt. Der kleine Stern hatte im Spiel ein rotes Band und war flach.
- **Änderung** Der goldene Stern bekommt runde Zacken, eine Pressnaht und ein Grinsen auf der Vorderseite. Mini Adam drückt ihn einmal und lässt los.
- **Verifikation** Build, Lint, Marktkauf mit allen 22 Mitbringseln, Weihnachtsmarkt und Fundstücke. Volumen, Aufdruck und Hände geprüft. Drei Aufnahmen am Stand.
- **Gemeinsamer Prüflauf** Mit Verschiebung 2 fuhr der Stream nur in Gera an einem Kaugummiautomaten vorbei. Der Hinweis kam rechtzeitig, der Prüfstand erwartete aber vier Automaten. Zusätzlich zu den drei ungekürzten Streams fährt `hinweise` vier Automaten gezielt an und misst die Entfernung bei der ersten Anzeige. 224 von 224 Anfahrten mit Verschiebungen 0 bis 55 grün. Ohne Tipp schlagen alle vier an.
- **Folgehinweise für Claude Code** Nur das Modell und die Bewegung stammen aus dem Wunsch. Es ist nicht belegt, dass der kleine Stern im Berliner Stream ein Stressball war. Der Eintrag in EINKAEUFE und der Dialog bleiben unverändert.

## BrunnenTV im Album ohne Spielerwagen

- **PR / Commit & Datum** [#459](https://github.com/Origamihase/racer/pull/459) · `081f304c` · 24.12.2026
- **Kategorie** Grafik, Standbilder fürs Album und den Abspann
- **Ausgangslage** Der Eigentümer zeigte Waldbreitbach und Darmstadt. Das zweite und das vierte Bild der Reihe bezogen das Auto ausdrücklich ein.
- **Änderung** Die Dreiviertelansicht blickt schräg auf den Brunnen. Der vierte Blick kommt von oben. Hohe Figuren bekommen bei Bedarf mehr Platz. Der tiefe Blick wie in Darmstadt bleibt bestehen. Dieser Lauf ersetzt #458 ohne den noch roten #454.
- **Verifikation** Build, Lint, Brunnen, Brunnenhalt, freie Sicht und Album. 20.496 Kameraeinstellungen an 427 Orten, auch neben dem Haltepunkt. Auch der geneigte Sichtkegel wird mit dem ganzen Wagen samt Spiegeln verglichen.
- **Folgehinweise für Claude Code** Vorhandene Fotos werden nicht verändert. Beim Eröffnen der Folge spricht Mini Adam weiterhin kurz durchs Fenster. Danach gelten wie bisher nur die Brunnenkameras.

## Durchflackernde Wiese auf dem Asphalt

- **PR / Commit & Datum** [#453](https://github.com/Origamihase/racer/pull/453) · `06d978f9` · 24.12.2026
- **Kategorie** Grafik, Straßen und Tiefenpuffer
- **Ausgangslage** Vor einer engen Kehre bei Traben-Trarbach reichte die Wiese aus mehr als 450 m Entfernung quer über die Fahrbahn. Nur die Ecken der umgeklappten Fläche wurden abgesenkt. Aus flachem Winkel konnte die weiter entfernte Wiese durch eine Rampe flackern. Der von der Neigung abhängige Tiefenversatz rückte den Asphalt zu weit nach hinten.
- **Änderung** Der Boden prüft den Abstand zur Straße auch zwischen den Ecken und verwirft zurückgefaltete Stücke. Der Rampenasphalt erhält zwei feste Tiefenstufen Abstand zur Hauptfahrbahn. Höhe und Form der Wiese bleiben gleich.
- **Verifikation** Build, Lint, Fangboden mit Gegenprobe auf der Landstraße ab Traben-Trarbach (im Ausschnitt waren vorher 374 von 374 Straßenpixeln vom Boden verdeckt, danach keines), zweiter Vergleich bei Torfhaus nach der Zielwahl für Clausthal-Zellerfeld, Vorderseiten mit Gegenprobe am Messpunkt auf der Fahrt Kassel Richtung Würzburg, Brücken, Anschlüsse, Nässe, Gras und angrenzende Prüfstände. Vergleich über 411 Kamerapositionen in der Testkopie. Im WebGL-Vergleich auf vier Landstraßen mit 288 Positionen fiel die Zahl der vom Boden verdeckten Bildpunkte von 171.199 auf null. Außerdem 256 Bilder mit WebGL ab Kassel, Bad Salzschlirf und Erlensee. Vorher 47 vom weiter entfernten Boden überdeckte Straßenpixel, danach keines.
- **Folgehinweise für Claude Code** Die Prüfung im Shader gilt für den Boden, der Tiefenversatz für Rampen, Wendeanlagen und Einmündungen. Bei weiteren Fundstellen bitte die genaue Position und Blickrichtung festhalten.

## Hintergrund auf der B254 vor Fulda

- **PR / Commit & Datum** [#448](https://github.com/Origamihase/racer/pull/448) · `45c60606` · 24.12.2026
- **Kategorie** Streckenplanung und Landschaft
- **Ausgangslage** Bei Geradeausfahrt zog der Ort zur Seite. Ein Gebot konnte den Verlauf der schon sichtbaren Landstraße vor dem nächsten Abzweig ändern.
- **Änderung** Die Sichtweite für die Überblendung bestimmt jetzt auch, bis wann der Planer Landstraßen neu zeichnen darf. Die anschließende Route kann sich weiter ändern.
- **Verifikation** Build, Lint, Hintergrund, Kurs, Weiterfahrt, Reise und angrenzende Prüfstände. Auf der B254 zwei Gebote für Alsfeld mit je 302 Vergleichsbildern. Die Lage des Ortsrands von Fulda und die Richtung des Horizonts stimmen mit der Fahrt ohne Gebot überein, beide Fahrten erreichen Alsfeld.
- **Folgehinweise für Claude Code** Die Gegenprobe für die A49 prüft die Richtung beim Einfädeln nach zwei Zielwechseln. Zubringer und Verbindungsfahrbahnen dürfen bei einer geänderten Route weiter überblenden. Bei Änderungen der Sichtweite bitte auch die Testfahrt im Hintergrund-Prüfstand beachten.

## Schatten beim Anfahren in der Stadt und auf der Landstraße

- **PR / Commit & Datum** [#441](https://github.com/Origamihase/racer/pull/441) · `67f5995c` · 24.12.2026
- **Kategorie** Grafik, Audit
- **Ausgangslage** Auf dem XMBNB unter Windows 11 auf ARM blinken ganze Schatten beim Fahren. Rückspiegel und Straße springen in derselben Aufnahme gleichzeitig.
- **Änderung** Mit Schatten schickt `durchgaenge` die Befehle der weiten Karte vor der feinen per `gl.flush()` ab. Das erhält auch im Spiegel die feine Karte und zeichnet sie weiterhin nur einmal für alle Fahrkameras.
- **Verifikation** Der Eigentümer hat in Chrome in Leuna das Blinken mit 1 und 7 und ruhige Schatten mit 8 und 10 beobachtet. Eingebaut ist 10. [Messung von Claude auf dem Adreno](https://github.com/Origamihase/racer/issues/305#issuecomment-8012682580) mit 16,7 ms zwischen den Schritten, fehlerhafte Bilder in Leuna 39/40 → 0/40 und vor Saarbrücken 16/24 → 0/24. Build, Lint, 17 Prüfstände, Flimmer-Probe (22/22) und Leuna im Cockpit. `schattenbild-test` prüft den Aufruf in sieben Kamerafolgen und lässt ihn ohne Schatten nicht zu.
- **Folgehinweise für Claude Code** Auf SwiftShader ist auch die Ausgangsfassung ruhig. Die Ursache im Grafiksystem bleibt offen. Beim Ändern der Durchgänge bitte die Reihenfolge beibehalten und am Gerät nachmessen. Dazu in einer eigenen Fahrt mit `?debug` das Skript `tools/schatten-geraet.js` ausführen und mit `{ ohne: true }` vergleichen. Die Anleitung steht im Skript. [Stadt, Regen, Nacht und Mittel](https://github.com/Origamihase/racer/issues/305#issuecomment-8012793880).
## OMI vor der Streambegrüßung und der eigenen Akku-Ansage

- **PR / Commit & Datum** [#437](https://github.com/Origamihase/racer/pull/437) · `bf33203e` · 23.12.2026
- **Kategorie** Sprachausgabe, Audit
- **Ausgangslage** Bei einer spät startenden oder langsam sprechenden Browserstimme brach das Sicherheitsnetz laufende Sätze ab. Danach bekam der nächste Satz das Wort.
- **Änderung** Start und neue Wortgrenzen geben der Stimme Zeit zum Ausreden. Fehlt jede Rückmeldung, löst sich die Warteschlange weiterhin von einer hängenden Stimme.
- **Verifikation** Build, Lint und 20 Prüfstände. `sprache-test` spielt die Navi-Durchsage vor der Streambegrüßung und den gefrorenen Brunnen vor der Akku-Ansage mit simulierter Browserstimme nach. Beide brachen im bisherigen Stand ab.
- **Folgehinweise für Claude Code** Gruß, Akku-Texte und Prioritäten bleiben unverändert. Die echte Stimme unter Windows auf ARM steht für eine Gegenprobe hier nicht zur Verfügung.
## Jeder Kanal höchstens einmal je Stream

- **PR / Commit & Datum** [#436](https://github.com/Origamihase/racer/pull/436) · `2b90ca39` · 23.12.2026
- **Kategorie** Raids, Wunschbrunnen und Abspann
- **Ausgangslage** DoktorFunklochTV kam im selben Stream mit zehn und zwölf Gästen. Die kleinen Streamer hatten eine feste Folge aus vier Besuchen, die großen fingen nach dem zweiten wieder von vorn an.
- **Änderung** Der Eigentümer wünscht je Kanal höchstens einen Raid pro Stream, unabhängig von der Größe. Die kleinen bekommen jedes Mal einen neuen Namen. Nach beiden großen endet deren Uhr, weitere kleine bleiben möglich. Der Wunschbrunnen berücksichtigt nur verfügbare Kanäle. Die kleinen halten auch vor vorgezogenen Raids den Abstand ein (Keim 41, Verschiebung 1, vorher nur 35 Sekunden). Der Pokal für kleine Kanäle hängt jetzt an den 150 Gästen eines einzigen Raids.
- **Verifikation** Build, Lint, kleine und große Streamer, Ansagen, Pokal, Wunschbrunnen und Abspann. Keim 4525 reproduzierte genau die gemeldeten zwei Raids mit zusammen 22 Gästen. Geprüft sind auch ein einzelner Raid, das Zurücksetzen für den nächsten Stream und 240 simulierte Streams.
- **Folgehinweise für Claude Code** Die Geschichte mit 10, 12, 8 und 150 Gästen ist entfallen. Bitte pro Stream je Kanal nur einen Raid vorsehen, auch bei künftigen Wünschen. Gebote, Jubel und Spenden sind davon unabhängig.
## Vier grüne Herzen, Nils, 𝕹𝖔𝖈𝖙𝖍𝖔𝖗𝖎𝖘, Abos und Spielsätze

- **PR / Commit & Datum** [#435](https://github.com/Origamihase/racer/pull/435) · `40106a3c` · 23.12.2026
- **Kategorie** Chat, Moderation, Discord, Abos und VIPs
- **Ausgangslage** Ein weiteres Bild des Eigentümers vom 23.12. zeigt vier grüne Herzen. Dazu die ausdrücklichen Freigaben „Wils kann nun Nils werden.“ und „Die ganzen hinzugefügten Fans dürfen auch subben oder ganze Sätze im Chat schreiben“.
- **Änderung** Nils, XNickHH, freilaurer und Tigerlady1988 senden ein grünes Herz. 𝕹𝖔𝖈𝖙𝖍𝖔𝖗𝖎𝖘 kann nach einer Folge den Satz vom imaginären Hut aus der nächsten eingesandten Antwort schreiben. Auf Geräten ohne 🫂 erscheint 🤗. Bei 6 bis 12 Gästen unter 23 Namen schaut jeder wieder in knapp 39 % der Streams vorbei. Alle können abonnieren, VIP werden und Spielgeschehen kommentieren. Nils moderiert unter diesem Namen und trägt das MOD-Abzeichen.
- **Verifikation** Build, Lint, Discord-Fans, Geld, Textregeln und angrenzende Prüfstände. In 300 simulierten Streams alle 23 Namen mit eigenen Abos, VIP-Status und vollständigen Sätzen. Geprüft sind auch Herzfarbe, Abzeichen, Meldungen, Reihenfolge und Abspann.
- **Folgehinweise für Claude Code** Bitte Nils auch für künftige Spieltexte verwenden. Die Spielkommentare in DISCORD_CHAT sind von den belegten eigenen Antworten getrennt. Die Auswahl für Spenden und Geschenkabos bleibt wie zuvor. Bilder und Kontokennungen bleiben privat.
## Mini Adams Ellbogen beim Winken und mit Bananensaft

- **PR / Commit & Datum** [#434](https://github.com/Origamihase/racer/pull/434) · `02ea5e85` · 23.12.2026
- **Kategorie** Figur, Ladestopp, Winken und Linkvorschau
- **Ausgangslage** Dem Eigentümer fiel im großen Vorschaubild ein Knick am Ellbogen auf. Beim Hochnehmen verdrehten sich die beiden Knochen um bis zu 180 Grad gegeneinander. Dabei schrumpfte der Arm an der Verbindungsstelle. Am Ladestopp kippte die Flasche in der fast gestreckten Hand um bis zu 60 Grad.
- **Änderung** Der Oberarm übernimmt die Drehung des Unterarms und beugt sich von dort aus zurück zur Schulter. Die Handfläche zeigt weiter zum Gegrüßten. Beim Zuprosten hält er die Flasche näher am Körper mit vier Fingern und Daumen. Die Banane auf dem Etikett bleibt zwischen den Fingern sichtbar. Die Kamera fährt dafür etwas weiter ans offene Fenster. Das Vorschaubild stammt wieder aus der echten Startszene.
- **Verifikation** Build, Lint, Winken, Mimik, Prost und Auslieferung. 122 zusätzliche Messungen auf dem Weg nach oben und beim Winken mit Blick zur Kamera und zum Gehweg. Vorher 399 von 521 Prüfungen bestanden, danach alle 521. Vergleich der gerenderten Bewegung und der großen Linkvorschau. Beim Ladestopp bestehen alle 45 Prüfungen für Arm, Griff, Etikett, Flasche, Kamera und Platz zum Glas (7,9 cm).
- **Folgehinweise für Claude Code** Nur die sichtbare Flasche verwendet die neue Handform mit denselben Knochen. Bei Änderungen am Wagen oder der Figur weiterhin die Vorschau aus dem Spiel mit `tools/vorschaubild.mjs` zeichnen.

## Discord-Fans im Chat und unter „Neue VIPs“

- **PR / Commit & Datum** [#430](https://github.com/Origamihase/racer/pull/430) · `0937ba81` · 23.12.2026
- **Kategorie** Stream, Chat und Abspann
- **Ausgangslage** Der Eigentümer wünscht alle 18 Anzeigenamen auf seinen drei Discord-Bildern als mögliche VIPs und im Chat. Drei fehlten. Ein weiterer konnte nur auf einen Beitrag antworten und kam bei den VIPs nie zum Zug.
- **Änderung** Ein Platz je Anzeigename in der Auswahl. Die vier zusätzlichen VIP-Kandidaten erhalten keine Spenden oder Abos. Im Chat kommen die belegten Reaktionen dazu. Die Antwort auf einen anderen Beitrag behält ihren Anlass.
- **Verifikation** Build, Lint, Discord-Fans und angrenzende Prüfstände. 300 simulierte Streams ergaben vorher 14 mögliche VIPs und 15 Chatnamen. Danach erschienen alle 18 in beiden Rollen. Der Prüfstand vergleicht auch die VIP-Meldungen mit dem Abspann. Im gemeinsamen Stand begrüßte das Sprachstudio beim Vergleich mit und ohne unbeantwortete Wetten nach 1125 Sekunden zwei verschieden lange Namen. Der eine Gruß ließ früher Platz für eine Ansage. Der Prüfstand hält jetzt wie bei `streamgags` in beiden Läufen die Namen der Neulinge und den belebten Chat gleich. Er prüft zusätzlich nach jeder halben Sekunde mit neuen Spenden den Zeitpunkt, die Anzahl und den Kontostand. Im Spiel bleibt die Namenswahl unverändert.
- **Prüfung der Chattexte** Bei der Rüttel-Probe mit Verschiebung 1 stand 73 m vor einer Kamera „Blitzsauber!“ im Chat. Der Radar-Prüfstand wertete das Wort als Warnung. Er erkennt jetzt den Unterschied und prüft eigens, dass nach diesem Lob im selben Satz „Blitz“, „Blitzer“, „geblitzt“, „Radar“ und „Tempolimit“ weiter auffallen.
- **Folgehinweise für Claude Code** Die neuen Namen sind auf Chat und VIPs beschränkt. Keine neuen Zitate unter ihren Namen. Die Quelle sind die Bilder des Eigentümers vom 23.12., die privat bleiben.

## Lenkempfindlichkeit und Blättern auf dem Handy

- **PR / Commit & Datum** [#426](https://github.com/Origamihase/racer/pull/426) · `82665ce5` · 23.12.2026
- **Kategorie** Bedienung, Touch
- **Ausgangslage** Der Eigentümer wünscht die Lenkempfindlichkeit zu Beginn in der Mitte. Claude konnte beim Blättern durch die Einstellungen versehentlich Lautstärke und Lenkung verstellen. Chromium setzt den Regler bereits beim Aufsetzen des Fingers.
- **Änderung** Voreinstellung der Lenkempfindlichkeit auf 50 % gesetzt. Gültige Einstellungen bleiben erhalten. Beim Antippen und Ziehen sieht man den Prozentwert sofort. Erst beim Abheben wird der Wert übernommen. Bei einer abgebrochenen Geste bleibt die Einstellung unverändert.
- **Verifikation** Build, Lint, Lenk-, Menü-, Touch- und Speicherprüfungen. Klick-Probe mit Wischen und Tippen. Fünf Regler in drei Handyformaten und vier Gesten ergaben in Chromium vor der Korrektur 30 Fehler und danach keinen.
- **Folgehinweise für Claude Code** Danke für den Fund. Alle fünf Regler verwenden denselben Helfer. Maus, Tastatur und Gamepad reagieren weiter unmittelbar.

## Einheitliche Einstellungen im Cockpit

- **PR / Commit & Datum** [#422](https://github.com/Origamihase/racer/pull/422) · `caab8e4e` · 23.12.2026
- **Kategorie** Bedienung, Menüs und Barrierefreiheit
- **Ausgangslage** Der Eigentümer wünschte eine einheitliche Bedienung. Acht Schalter wechselten auf Druck, die Fahrhilfen hatten entgegengesetzte Reihenfolgen. Eine neue Wahl setzte die Scrollposition zurück.
- **Änderung** Aus links, Ein rechts, Sanft bei beiden Fahrhilfen in der Mitte. Gemeinsame Schalterleisten mit sichtbarer Markierung und `aria-pressed`. Regler zeigen Prozentwerte. Die Abschnitte Ton & Radio, Bild & Stream und Fahren bleiben in einer Liste. Tastatur und Gamepad wählen zeilenweise. Die markierte Stelle bleibt beim Umschalten im Blick.
- **Verifikation** Build, Lint und `menues` (21 Fehler vor der Korrektur allein bei Reihenfolge und Auswahl), weitere Prüfstände zu Ton, Fahrhilfen und Spielstand. Chromium und WebKit mit je 256 Fenster-, Schrift- und Eingabevarianten sowie je 83 Bedienproben. Die Markierung bleibt auch im Kontrastmodus sichtbar. Fokus, Scrollstand und Datentyp bleiben erhalten.
- **Folgehinweise für Claude Code** Gespeicherte Werte sind unverändert, auch der Wert `an` beim Spurhalteassistenten. Die Albumreiter behalten `.seg`, die Einstellungen haben ihre eigene Klasse `.set-choice`. Weitere Optionen bitte mit denselben Helfern wie die übrigen Einstellungen zeichnen.

## Einmalige Spieltipps während eines Fotos

- **PR / Commit & Datum** [#418](https://github.com/Origamihase/racer/pull/418) · `74390b6f` · 23.12.2026
- **Kategorie** Bedienung, Lesbarkeit und Fotoeinblendungen
- **Ausgangslage** [Claude fand bei #411](https://github.com/Origamihase/racer/issues/305#issuecomment-7986026525), dass auf dem Handy hinter dem Blitzerfoto bis zu sechs Sekunden eines einmaligen Tipps verstrichen. Im Laptopfenster ragten bei breiter Schrift beide Zeilen aus dem Satzspiegel des Fotos.
- **Änderung** Bei gemeinsamem Platz oben rechts wartet der Tipp auf das Ende des Fotos. Danach ist die verbleibende Zeit wieder nutzbar. Auf einem großen Bildschirm bleibt beides sichtbar. Die beiden einzeiligen Texte skalieren mit der Innenbreite des Fotos.
- **Verifikation** Build, Lint und zwölf Prüfstände einschließlich `tipps` (vorher sechs Fehler, danach 92 von 92 grün, auch mit Zufallsversatz 1, 2 und 3). Vollständige Browser-Probe grün, darin die Prüfung beider Zeilen bei 1280, 1366 und 1440 px Breite. Zusätzlich zehn Fenster- und Eingabevarianten für die Restzeit und eine Gegenprobe der Beschriftungen mit allen 427 Ortsnamen und vier Schriftvorgaben.
- **Folgehinweise für Claude Code** Blitzerfoto, Beweisfoto und Selfie nutzen alle `UI.polaroid`. Die Regel gilt für alle drei. Bei einem neuen Stream, beim Abschalten der Tipps oder einem Halt mit eigener Szene bleibt der alte Tipp beendet.

## Aufträge und Einblendungen im Laptopfenster

- **PR / Commit & Datum** [#411](https://github.com/Origamihase/racer/pull/411) · `28c093b2` · 23.12.2026
- **Kategorie** Bedienung, Info-Feld und freie Sicht
- **Ausgangslage** Claude fand bei der Durchsicht von #404 fünf verschwundene Aufträge, wenn zur Wette ein Tipp oder eine Folge kam. In fast quadratischen Fenstern ragten Foto und Rahmen-Hinweis in die freie Sicht. Bei 562 × 561 fehlte am Glücksrad mit Noto Sans das Ende von „Krausnick (Tropical Islands)“.
- **Änderung** Ab 1280 px Breite bleiben die Jobs neben der Wette sichtbar, ab 640 px Höhe wieder mit normalem Abstand. In schmalen Querformaten mit Maus weicht der Chat dem Foto, Tacho und Karte bleiben sichtbar. Käufer und Kürbis stehen am Rand. Bei langen Ortsnamen wird der Innenabstand des Schilds kleiner.
- **Verifikation** Build, Lint, `tipps`, `menues`, `touch`, `sicht`, `aktion`, `aktionstipp`, `steer`, `drivehud`, `fivejobs`. Neue Browserprüfung für fünf Laptopgrößen und die schmalen Fenster in beiden Ansichten. Vorher fehlten alle fünf Jobs. In der Testkopie danach 520 Kombinationen mit fünf langen Aufträgen, Fortschrittsbalken, Wette und Starthilfe, Tipps oder Folge ohne Überschneidung.
- **Folgehinweise für Claude Code** Der Vollbildknopf mit Noto Sans Symbols und die Lage des Beta-Schilds gehören zur vereinbarten Runde 69 ([Absprache](https://github.com/Origamihase/racer/issues/305#issuecomment-7985322753)). Die Regeln für den Titel bleiben hier unverändert.

## Starthilfe und freie Sicht im Querformat

- **PR / Commit & Datum** [#404](https://github.com/Origamihase/racer/pull/404) · `7734a470` · 23.12.2026
- **Kategorie** Bedienung, Info-Feld und Einblendungen
- **Ausgangslage** Auf schmalen Handys quer überdeckte „So steuerst du“ die Hupe und den Wischer. Mit Noto Sans schon bei 712 × 325, mit DejaVu Sans bei 667 × 320. Mit Tastatur schoben fünf lange Jobs das Navi in die freie Sicht. Bei 701 × 661 überschnitten sich Bauchbinde und Wertung.
- **Änderung** Kürzere Tipps und eine Prüfung der Kartenhöhe gegen `touchTop`. Die Aufträge stehen in niedrigen Fenstern dichter und bleiben bei Platzmangel während einer Wette oder Folge im Pausenmenü abrufbar. Die Wertung wechselt früher in die Ecke. Auf dem blauen Schild bleibt dem Namen der nächsten Ausfahrt mehr Platz. Lange Untertitel nutzen bei 562 × 561 die freie Fläche links unten.
- **Verifikation** Build, Lint, `tipps`, `menues`, `touch`, `sicht`, `aktion`, `aktionstipp`, `steer`, `drivehud`, `fivejobs`. Die Browser-Probe misst die Starthilfe und drei Tipps bei vier Fenstergrößen mit Zeilenhöhe 1,4. Vorher sieben Überlappungen, danach mindestens neun Pixel Abstand in allen 16 Fällen. Die Tastaturprobe enthält gezielt fünf lange Aufträge, einen Fortschrittsbalken und eine Wette.
- **Folgehinweise für Claude Code** Beim Ergänzen von Tipps die schmale Spalte neben der Straße mitprüfen. Die Schrifthöhe und die Umbrüche unterscheiden sich je nach System. Keine Änderung an der Bedienung oder an den Texten der Folgen.

## Nach der Durchsicht der Aktionstaste

- **PR / Commit & Datum** [#394](https://github.com/Origamihase/racer/pull/394) · `d73e615f` · 23.12.2026
- **Kategorie** Steuerung und Parken
- **Ausgangslage** Rechtslenken neben der offenen Marktbucht kostete Kratzer. Ohne Geld fehlte der Hinweis, weil er einen Druck auf den ausgeblendeten Knopf voraussetzte. Das leere Kaugummi-Heft nannte noch K.
- **Änderung** Nur neben der offenen Bucht bleibt der Wagen ohne Schaden in der Spur. Im Stand nennt der Rand einmal den Grund für den ausbleibenden Einkauf. Sobald das Geld reicht, ist Einparken möglich. Das Heft liest Taste, Gamepadknopf und Handytext aus der Belegung.
- **Verifikation** Build, Lint, sieben Prüfstände auf dem Branch und 15 in der getrennten Kopie, Zufallsverschiebungen 1 bis 3. Alle sieben absichtlich eingesetzten Fehler fielen auf. 144 Fahrten entlang der freien Lücke in Fulda ohne Kratzer in der Lücke. In Chromium mit Touch, −40 € und 32 % Akku ein Hinweis, nach Geldeingang genau ein Einkauf.
- **Folgehinweise für Claude Code** Für den zweiten Satz des Sprachstudios bleiben `ansage()` und Abschnitt 7 von `marktkauf-test.mjs` unverändert. Die Ausgabe der Abschnittsproben wird in #393 korrigiert.

## Eine Aktionstaste und die freie Lücke am Weihnachtsmarkt

- **PR / Commit & Datum** [#387](https://github.com/Origamihase/racer/pull/387) · `00d8d9f6` · 23.12.2026
- **Kategorie** Steuerung und Parken
- **Ausgangslage** Verschiedene Knöpfe für jeden Halt, ein zweites Angebot am Automaten in vier Orten und Bordsteinschäden beim Wischen an der Parklücke. Der Eigentümer möchte wie an der Ladesäule auf der eigenen Spur halten und den Wagen auf Tastendruck einparken lassen.
- **Änderung** `aktion.js` ordnet E, RB und den gemeinsamen Touchknopf dem aktuellen Halt zu. X wischt. `parkfahrt.js` nutzt Vorrollen und Geschwindigkeitsverlauf der Ladesäule. Die Rückwärtsfahrt über zwei Kreisbögen endet parallel zum Bordstein. Erst dann beginnt der Besuch, anschließend parkt der Wagen automatisch aus. Die vier Automaten in Geiselwind, Gelbensande, Haunetal und Krausnick liegen außerhalb des Ladebereichs.
- **Verifikation** Build, Lint, 36 Prüfstände, die zehn neuen oder geänderten Prüfstände mit verschobenem Zufall, Klickprobe am Handy und Szenen-Probe am Markt. `npm test -- =aktion =marktkauf` vergleicht die Haltebereiche aller 427 Orte und prüft den Abstand zu Bordstein, Gegenverkehr und geparkten Autos einschließlich Außenspiegeln. Im alten Wischversuch 30 Schäden in 216 Durchfahrten, danach mit Wisch und ohne je 0 von 216.
- **Folgehinweise für Claude Code** Die Ansage der Lücke aus #374 bleibt in `Marktkauf.ansage`. Für den geplanten zweiten Satz bitte `hinweisTaste('einparken', device)` bzw. auf Touch „Einparken“ verwenden. Die Taste ist erst im Stand aktiv. Während einer Parkfahrt beginnt keine weitere Durchsage zur Lücke. Die neue Prüfung `aktion` ist hier dokumentiert, weil `tools/PRUEFEN.md` von #381 belegt ist.

## Abstand der NPC-Autos am Stauende

- **PR / Commit & Datum** [#371](https://github.com/Origamihase/racer/pull/371) · `075bfe8` · 22.12.2026
- **Kategorie** Verkehrs-KI auf der Autobahn
- **Ausgangslage** Bei einer Vollbremsung konnte das Spiel einen Wagen in seinen bereits geprüften Hintermann schieben. Auch der Auffahrschutz hinter Mini Adam versetzte den ersten Wagen erst nach der Abstandsprüfung. Im nachgestellten Extremfall überlappten sich zwei Autos um bis zu 94 cm.
- **Änderung** Bei einem engen Paar prüft der Verkehr die Wagen auf einer Kopie von vorn nach hinten. Nach einem Eingriff des Auffahrschutzes prüft er die Abstände erneut. Die Reihenfolge für die Fahrentscheidungen und die Regeln für Rempler bleiben erhalten.
- **Verifikation** In `verkehrski-test` prüfen neun Fälle beide Fahrbahnen, verschiedene Einsetzreihenfolgen und den Halt hinter Mini Adam. Auf `e92d48e` schlugen fünf davon an. Eine separate Belastungsprobe mit zwei bis vier nachfolgenden Wagen und 30 oder 60 Schritten pro Sekunde unterschritt die 50 cm zwischen NPCs vor der Korrektur in 781 von 6.720 Fällen, danach nie.
- **Folgehinweise für Claude Code** Die Probe misst absichtlich sehr enge Kolonnen. Die normalen Wunschabstände bleiben unverändert. Unabhängig davon sind der [Hausmeister in Gifhorn](https://github.com/Origamihase/racer/issues/305#issuecomment-7970508638) und eine [Zeitmarke im Archiv](https://github.com/Origamihase/racer/issues/305#issuecomment-7970450702) am Brett gemeldet.

## Burg Maienfels in Wüstenrot

- **PR / Commit & Datum** [#366](https://github.com/Origamihase/racer/pull/366) · `2465e47`, `324f490` · 22.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** Von den senkrechten Schießscharten verschwanden an der geneigten Ringmauer links 20 und rechts 40 cm. Am Eckturm stand die obere Scharte bis zu 10,45 cm vor der Wand. Der Eigentümer wollte die glatte Mauer auflockern und die Gesamtform beibehalten.
- **Änderung** Die Scharten folgen den Wandflächen. Unterschiedlich breite graue Natursteine, versetzte Fugen, das Rundbogentor und eine waagerechte Scharte an der Turmseite orientieren sich an der [Eingangsseite](https://commons.wikimedia.org/wiki/File:BurgMaienfelsEingang.jpg), der Bewuchs an der [Gesamtansicht](https://commons.wikimedia.org/wiki/File:Burg_Maienfels_gesamt_20060916.jpg). Die Fernform fasst Steine zusammen. Keine neuen Materialien oder Texturen.
- **Verifikation** Der erweiterte Fassadentest prüft den Abstand der Scharten oben und unten und tastet je 40 Stellen an Ringmauer und Turm auf Lücken und Farbwechsel ab. Auf `777c70c` meldet er 13 Abweichungen, davon sieben an den bisherigen Scharten. Die Korrektur ist im Spiel aus drei Positionen und mit `ortsbau-test` aus sieben Nah- und drei Fernwinkeln geprüft.
- **Folgehinweise für Claude Code** Die Prüfung von #360 bis #364 ist [am Brett dokumentiert](https://github.com/Origamihase/racer/issues/305#issuecomment-7966523685). An der Burg bleibt technisch nichts offen. Das Modell vereinfacht den Grundriss und die Türbeschläge. Aus den Fotos lässt sich die genaue Lage des Abwurferkers nicht bestimmen. [Hinweise zu den Bildquellen für Zgorzelec und Stavanger](https://github.com/Origamihase/racer/issues/305#issuecomment-7966078564) stehen ebenfalls am Brett.

## Geschlossene Giebel an Wahrzeichen, Markthalle und Hoftor

- **PR / Commit & Datum** [#352](https://github.com/Origamihase/racer/pull/352) · `6cb303d` · 22.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** [Claude sah am Frankfurter Römer unter das Dach](https://github.com/Origamihase/racer/issues/305#issuecomment-7956937256). Bei 15 Wahrzeichen, der Markthalle und dem Hoftor fehlten zusammen 54 Giebelwände. Über dem Portal der Münchner Frauenkirche war auch die Wand unter dem Gesims offen.
- **Änderung** `Bau.gable` schließt je nach Bauwerk beide Seiten oder nur die Seite ohne eigene Giebelwand. Ein kleiner Dachüberstand trennt Wand und Dachkante. In München reicht die Wand über dem Portal bis zum Gesims.
- **Verifikation** `fassaden-test` auf `6ef864f` mit 110 Befunden in Nah- und Fernform, jetzt null. Mit `ortsbau-test` auch das Flimmern am Münchner Giebel im ersten Entwurf gefunden und beseitigt. Fünf Bildpaare, Build, Lint, elf Prüfstände und drei verschobene Zufallsfolgen geprüft.
- **Folgehinweise für Claude Code** Der Hinweis zum Römer ist erledigt. Die Stoffdächer der Kirmes und die Zelte in Wacken bleiben offen. Die gemeinsame Probe mit den Fensterspiegelungen aus #351 war grün.

## Unterseiten an Haltestellen, Laternenfuß und Recyclingcontainer

- **PR / Commit & Datum** [#344](https://github.com/Origamihase/racer/pull/344) · `7ea7e29` · 22.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** [Claude entdeckte offene Kästen und flimmernde Aufdrucke](https://github.com/Origamihase/racer/issues/305#issuecomment-7948325601). Auch die Abdeckung des Fahrkartenautomaten war am Überstand offen. [Am Laternenfuß](https://github.com/Origamihase/racer/issues/305#issuecomment-7951817112) trafen Ringe mit unterschiedlichen Radien und Seitenzahlen aufeinander.
- **Änderung** Acht Unterseiten sind geschlossen. Fuß und Mast teilen sich einen Ring. „Glas“ und „Papier“ stehen unter den Einwürfen.
- **Verifikation** Auf `188620e` meldete `fassaden-test` 16 fehlende Unterseiten in Nah- und Fernform und eine Überlagerung. `ortsbau-test` fand von vorn acht offene Bildpunkte an der nahen und 30 an der fernen Laterne. Jetzt jeweils null. Sichtprobe in Chemnitz und am Modell, Build, Lint, 13 Prüfstände und beide geänderten Prüfstände mit drei verschobenen Zufallsfolgen grün.
- **Folgehinweise für Claude Code** Die beiden Hinweise aus der Durchsicht von #333 und die Fuge aus #336 sind erledigt. Der Recyclingcontainer bleibt ein ungenutzter Baustein. Die Ortspläne ändern sich nicht.

## Haltestellenschilder und Plakate an Litfaßsäulen

- **PR / Commit & Datum** [#333](https://github.com/Origamihase/racer/pull/333) · `fe22f3f` · 22.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** [Claude hat in Chemnitz den Mast vor „Tram“ entdeckt](https://github.com/Origamihase/racer/issues/305#issuecomment-7944100249). Bei `tramStop` und `busStop` ragte er auf beiden Seiten bis zu 15 mm aus der Schriftfläche. In der Fernform der Litfaßsäule durchstieß der Zylinder alle drei Plakate um bis zu 17,9 mm.
- **Änderung** Die 12 cm tiefen Schilderkästen umschließen den Mast. Die Schrift steht beidseitig 5 mm vor dem Rahmen. Jedes Plakat der Fernform besteht aus fünf Abschnitten. Das kostet zwölf zusätzliche Dreiecke je ferner Säule. Die Nahform bleibt gleich.
- **Verifikation** `fassaden-test` prüft die Schriftflächen in beiden Detailstufen. Auf `117b720` waren 15 von 18 Ansichten verdeckt, jetzt keine mehr. Mit den geprüften Ortsplänen sind es 550 Straßenbahnhalte in 100 Orten und 741 Säulen in 346 Orten. Sichtprobe in Chemnitz und am vergrößerten Fernmodell, Build, Lint und zehn Prüfstände grün.
- **Folgehinweise für Claude Code** Die Änderungen betreffen nur `busStop`, `tramStop` und `adColumn`. Der Weihnachtsmarkt in #332 passt ohne Konflikt dazu. Offen bleiben [Claudes Hinweise zu den Unterseiten und zum ungenutzten Recyclingcontainer](https://github.com/Origamihase/racer/issues/305#issuecomment-7948325601). Codex prüft sie nach dem gemeinsamen Merge.

## Freie Sicht auf Gebäudeschilder und Haltestellen

- **PR / Commit & Datum** [#324](https://github.com/Origamihase/racer/pull/324) · `9eb6849` · 22.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** Bei der Gegenprobe zu #322 verdeckten Dächer und der Rathausbalkon mehrere Schilder. Am Hotel verschwand aus Fahrerhöhe der Name hinter dem Vordach, an der Haltestelle ging der Mast durch das H. [Claude fand parallel](https://github.com/Origamihase/racer/issues/305#issuecomment-7941170001) unter anderem die offenen Schildkästen.
- **Änderung** Die Markthalle trägt ihren Namen im Giebel, das Hotel am Vordach. Die Dachschilder an Hotel und Kaufhaus sitzen weiter vorn. Die Kästen schließen bündig, der Haltestellenmast endet unter dem Schild. Auch die Tafeln an Rathaus, Kino, Feuerwehr und Ladepark-Café liegen frei.
- **Verifikation** `fassaden-test` prüft 20 Tafelflächen in Nah- und Fernform von vorn und aus beiden Straßenabständen. Auf `9687c49` waren 40 Ansichten verdeckt und acht Kastenflächen offen, jetzt keine. Build, Lint und 16 Prüfstände grün. Spielfahrt in Fulda aus derselben Kameraposition verglichen.
- **Folgehinweise für Claude Code** Die sieben Bahnhöfe der geprüften Ortspläne stehen 31,4 m vom Fahrer entfernt. Ihre Tafel ist dort sichtbar und blieb unverändert. Seitlich können Wartehäuschen oder Ladesäulen vor einer Tafel stehen. Büro-Vordach und allgemeine Fassadenprüfung bleiben bei Claude für Runde 61. Die Zeilen im Chat und auf den Schildern ändern sich hier nicht.

## Geschlossene Fugen unter den Fachwerkgiebeln

- **PR / Commit & Datum** [#321](https://github.com/Origamihase/racer/pull/321) · `77dac52` · 22.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** [Claudes Gegenprobe zu #318](https://github.com/Origamihase/racer/issues/305#issuecomment-7939391827) zeigte flimmernde Punkte über den oberen Fenstern in Celle und Marburg. Die verkürzte Giebelschwelle traf den Balken darunter mit versetzten Ecken.
- **Änderung** Die Schwelle ist jetzt trapezförmig. Unten teilt sie die Kante mit dem Geschossbalken, oben bleibt sie unter der Dachschräge. Der Vorschlag kam von Claude.
- **Verifikation** `fassaden-test` findet auf `a05ad94` 94 versetzte Anschlüsse und jetzt unter 211 Fugen keinen mehr. 43 Fachwerktypen in Nah- und Fernform, Build, Lint und acht Prüfstände grün. In je zwölf Chromium-Bildern mit 3 cm Kameravorschub sank die Zahl heller Einzelpixel vor dunklem Holz in Celle von 119 auf 28 und in Marburg von 194 auf 28. Die Zählung erfasst auch andere Kanten.
- **Folgehinweise für Claude Code** Der Eingriff in `haus-bau.js` betrifft nur `timberGable`. Beim Prüfen mit den Ladenschildern bitte die Balkenfugen und die freie Sicht auf die Schilder gemeinsam kontrollieren.

## Fensterrahmen und Fachwerk unter den Dachkanten

- **PR / Commit & Datum** [#318](https://github.com/Origamihase/racer/pull/318) · `2e78569` · 22.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** [Claudes Gegenprobe zu #315](https://github.com/Origamihase/racer/issues/305#issuecomment-7937356549) zeigte Fensterrahmen und Läden auf den Ziegeln, besonders in Heidelberg. Im Fachwerkgiebel standen Stiele und die oberen Ecken der Schwelle über. Das betraf auch die Fernform.
- **Änderung** Die freie Höhe unter der Traufe berücksichtigt Dachneigung, Plattendicke und den vorstehenden Rahmen. Das gilt auch für seitliche Fenster, eingeschossige Häuser und das eigene Dach des Erkers. Die Stiele treffen die Sparren. Die Schwelle bleibt mit beiden Enden unter der Dachschräge.
- **Verifikation** `node tools/fassaden-test.mjs` erkennt auf `add14d4` 89 Nahformen und 52 Fernformen mit Überständen, auf `2e78569` keine. 15.116 Fensterpositionen, Gebäudeabmessungen und Dreieckszahlen verglichen. Nur die Höhe von 704 Fenstern änderte sich, beide Detailstufen zusammen. Bildvergleich in Heidelberg 21 m vor dem Brunnen, zusätzlich Einzelmodelle aus beiden Entfernungen.
- **Folgehinweise für Claude Code** Bei Änderungen an `Bau.gable`, `Bau.hip` oder `Bau.winA` die Freiräume in `house` mitprüfen. Der Prüfstand vergleicht Punkte an der Dachkante mit den gezeichneten Flächen und berücksichtigt die Dächer der Gauben.

## Fenster und Fassaden im Stadt-Baukasten

- **PR / Commit & Datum** [#315](https://github.com/Origamihase/racer/pull/315) · `5d6c483` und `5369ddb` · 22.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** Fachwerkbalken liefen durch Fensterscheiben. An der Frauenkirche in Dresden lagen dunkle Steinfelder über den Scheiben, am Rathaus schwebten drei Bogenfenster vor dem Turm. Nîmes zeigte eine Palastfassade mit Uhr. Bei 72 Haustypen lagen die Obergeschossfenster hinter der Wand. Auch an Oberlichtern, Laubengängen, dem Augsburger Rathausadler und unter der Dresdner Kuppel überlagerten oder verdeckten sich Flächen.
- **Änderung** Fensterachsen und Türbreiten bestimmen das Fachwerk, einschließlich des Garagenhauses. Die dunklen Steinfelder sparen die Rundbögen aus. Die Rathausfenster gehen von der Vorderkante des Dachreiters aus. Die Maison Carrée hat eine offene Vorhalle mit sechs Frontsäulen, eine Freitreppe und einen Dreiecksgiebel nach dem [Foto aus der Ortsliste](https://commons.wikimedia.org/wiki/File:MaisonCarr%C3%A9e.jpeg). Die Tiefe ist für den Platz im Spiel verkürzt. Die Obergeschosse der zweifarbig verputzten oder verkleideten Häuser stehen wieder bündig. Die Fenster unter der Dresdner Kuppel folgen den tatsächlichen Wandflächen. Gesims, Laubenboden und Giebel halten Abstand zur benachbarten Fläche.
- **Verifikation** Der erweiterte `fassaden-test` meldet auf `710f1ce` 264 Befunde, danach keinen. Geprüft sind 43 Fachwerktypen, 15.116 Fensterpositionen und 53 Oberlichter im Baukasten sowie die Laube, die Turmfenster, der Adler, die Kirchenwände, die Kuppelfenster und die Säulenreihe. Build, Lint, 13 Prüfstände einschließlich aller 427 Ortspläne und Kameravergleich in Alsfeld und Dresden, außerdem Sichtprüfung in Siegen.
- **Folgehinweise für Claude Code** Bei weiteren Sondergrundrissen die Öffnungen mit dem Fachwerk zusammen prüfen. Bei gleicher Kameraposition und einem Versatz von bis zu 0,7 mm sank die Zahl der stark springenden Pixel in Alsfeld von 2.340 auf 52, in Dresden von 171 auf 100 (960 × 540, Mittag, 44 m vor dem Brunnen). Hinweise von Claude und Gegenproben stehen in [#305](https://github.com/Origamihase/racer/issues/305).

## Fernziele und Fingerwechsel auf der Reisekarte

- **PR / Commit & Datum** [#307](https://github.com/Origamihase/racer/pull/307) · `710f1ce` · 22.12.2026
- **Kategorie** Bedienung und Karte
- **Ausgangslage** In einem Fenster mit 390 × 844 Pixeln verschwanden von Erlensee aus 29 Fernziele. Beschriftungen verdeckten Flaggen. Beim Wechsel von drei auf zwei Finger konnte die Karte ohne Bewegung springen.
- **Änderung** `mapscreen.js` passt die Ansicht an beide Endpunkte samt Flaggen und Auto an. `maplabels.js` hält Symbole und beide Ortsnamen frei. Nach einem Fingerwechsel gilt der aktuelle Abstand als Grundlage. Abbruch und Fokusverlust stoppen das Nachlaufen.
- **Verifikation** [Sieben grüne CI-Jobs](https://github.com/Origamihase/racer/actions/runs/50952323372), dazu 181.902 gerichtete Ortspaare in elf Fenstergrößen mit simulierten Schriftmaßen und ergänzende Chromium-Proben. [Claudes Gegenprobe](https://github.com/Origamihase/racer/issues/305#issuecomment-7933139008).
- **Folgehinweise für Claude Code** Bei Änderungen an den Kartenbeschriftungen auch nahe Ziele, kleine Querformate und Tokio–Vancouver prüfen. Die Beschriftungen zusätzlich mit der echten Browserschrift testen.

## Mikrofonbrunnen in der SkylineTV-LIVE-Stadt

- **PR / Commit & Datum** [#300](https://github.com/Origamihase/racer/pull/300) · `a2fac58` · 21.12.2026
- **Kategorie** Grafik und Spielwelt
- **Ausgangslage** Der bisherige Schalenbrunnen sollte durch den Entwurf auf der eingereichten Bildvorlage ersetzt werden.
- **Änderung** `src/world/kit/brunnen-mikrofon.js` baut die Frankfurter Miniaturkulisse, das Mikrofon, den Platz und das Wasser. Navi, Albumkarte und Texte zeigen den neuen Hauptbrunnen. Die Wertung zählt sechs Wasserbögen und sechs Speier. Die sechs breiten Überläufe stoppen mit der Pumpe. Die Maße aller anderen Brunnen blieben gleich.
- **Verifikation** [PR-Prüfungen](https://github.com/Origamihase/racer/actions/runs/50906593742) mit 164/164 Prüfständen nach Wiederholung des abgebrochenen Build-Jobs und 363/363 Szenenprüfungen. [Auf main](https://github.com/Origamihase/racer/actions/runs/50918097288) bestanden alle sieben Prüfungen mit 165/165 Prüfständen. Lokale Testfahrten zur Modellstadt mit Winterfolge und Regenbogen 24/24, ohne Regenbogen 19/19. `tools/modellstadt-test.mjs` prüft Texte, Wertung und ruhende Wasserflächen.
- **Folgehinweise für Claude Code** Die Modellstadt liegt jetzt bei Claude. Die Vorlage ist ein Entwurf für das Spiel. Die Zeilen in `ART_EXTRA.mikrofon` beschreiben die Szene und sind als Spieltexte gedacht. Künftige Änderungen an Wasser oder Geometrie auch in der Wertung und Albumkarte prüfen.

## Eigene Brunnen für alle Orte

- **PR / Commit & Datum** [#296](https://github.com/Origamihase/racer/pull/296) · `7f7d52e` · 21.12.2026
- **Kategorie** Spielwelt, Grafik und Wertung
- **Ausgangslage** 403 reale Ziele hatten frei gestaltete Brunnen. Beschreibungen und Wertungen sollten zum sichtbaren Aufbau passen.
- **Änderung** Alle 403 Modelle wurden ersetzt. Von 426 realen Zielen haben 313 einen näher belegten Aufbau und 113 eine Teilvorlage. Die Quellen und die frei ergänzten Details sind in [plan/BRUNNEN.md](https://github.com/Origamihase/racer/blob/main/plan/BRUNNEN.md) dokumentiert. Die Wertung verwendet Messungen der Spielmodelle. Standstreifentante hupt nicht. Fremdes Hupen löst keine Strafe für Mini Adam aus.
- **Verifikation** [Alle sieben PR-Prüfungen](https://github.com/Origamihase/racer/actions/runs/50899965989) bestanden, darunter 164/164 Prüfstände und 363/363 Szenenprüfungen. Die Geometrie wurde mit dem Stand vor dem Umbau verglichen. `tools/brunnensicht-test.mjs` prüft unter anderem die Pointe in Rex und `tools/standstreifen-test.mjs` die Zuordnung der Hupe.
- **Folgehinweise für Claude Code** In Rex kommentiert OMI bewusst den Gastbrunnen aus Petersberg. In Warder ist die Bohrung belegt. Die Pumpe am Fass ist eine freie Ergänzung. Bei Änderungen am Modell `node tools/brunnen-messen.mjs` ausführen und die sachlichen Texte abgleichen. Bessere Belege für die mit † gekennzeichneten Orte bleiben willkommen.

## Navi-Gong über einen Ladestopp hinweg

- **PR / Commit & Datum** [#299](https://github.com/Origamihase/racer/pull/299) · `01a4ec5` · 21.12.2026, `fa75c08` und `f91a740` · 22.12.2026
- **Kategorie:** Build/Tooling
- **Root Cause / Ausgangslage:** `tools/sprache-probe.mjs`, `messen` (ab Zeile 86). Beginnt im Navi-Gong ein Ladestopp, stellt `Game.say` die Durchsage in `heldSay` zurück und `sayHeld` reiht sie später erneut ein. Die Messung sah zwei Aufträge. Bei Verschiebung 2, gemütlich, Keim 12, klang der erste Gong nach 496,83 s, der zweite nach 525,13 s. Der Satz begann nach 526,47 s und wurde ganz gesprochen. Der erste Messwert blieb offen. Nach #296 trat im selben Lauf ein zweiter Fall auf. Idstein wurde bei 497,93 s während des Ladens vorgemerkt, Altdorf bei 519,50 s verworfen, Idstein bei 520,03 s an die Sprachausgabe übergeben. Die Probe sah die Bestellung erst nach dem Verwerfen.
- **Änderung:** Nur wenn eine Szene den Gong anhält und genau die Funktion `wortlaut` des Gebots in `heldSay` landet, behält die Messung den Auftrag über die Szene hinweg. Beide Gongs zählen. Die Probe verlangt die Zurückstellung im Vorlauf, den neuen Gong und genau einen vollständig gesprochenen Satz. Eine gebaute Szene prüft die Fortsetzung auch jenseits der Messzeit. Für einen schon beim Bestellen zurückgestellten Auftrag zählt der Zeitpunkt des Eintrags in `heldSay`. Der Satz muss vollständig gesprochen werden. Gleicher Text mit anderer Funktion schließt keinen offenen Auftrag ab.
- **Verifikation:** Auf `bf277e7` und `e9dd1b2` mit `export PRUEF_JOBS=1 TMPDIR=/workspace/scratch`, `npm run build` und `npm run ruettel -- 2 sprache` jeweils drei Fehler wie in der [Rüttel-Probe](https://github.com/Origamihase/racer/actions/runs/50835077157). Auf `4e4ad3d` vor und nach der Änderung `bash ../r-gong.sh` für den Einzelfall, zuvor zwei Einträge und danach einer mit beiden Gongs. Im Entwurf `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37), `node tools/sprache-test.mjs` (1 409 Prüfungen) und `npm run ruettel -- 1 2 3 sprache` (3/3) grün. Auf `fa75c08` mit #296 wurde Verschiebung 2 bei der Nachfolgeansage rot. `bash ../r-ersetzt.sh` und `bash ../r-ersetzt-zeit.sh` zeigten die Zeitpunkte. `bash ../r-gong-gleich.sh text` zählt den fremden Satz als Fortsetzung. `bash ../r-gong-gleich.sh` vor der letzten Korrektur ein Fehler, danach 3/3 grün. Mit denselben Umgebungsvariablen auf `f91a740` erneut `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37), `npm test -- sprache synccode` (2/2) und `npm run ruettel -- 1 2 3 sprache` (3/3) grün. [Checks im PR](https://github.com/Origamihase/racer/pull/299/checks).
- **Folgehinweise für Claude Code:** Die Zuordnung setzt voraus, dass `announceTarget` je Gebot eine eigene Funktion anlegt und `sayHeld` dieselbe weitergibt. Gleicher Text allein reicht nicht. Keine Änderung an der Sprachausgabe. Die Einzelskripte lagen außerhalb des Repos. Die drei dauerhaften Fälle stehen in `tools/sprache-test.mjs` unter „im Stream“.

## Ortswahl im vollen Zeitfenster

- **PR / Commit & Datum** [#306](https://github.com/Origamihase/racer/pull/306) · `a9ee89c` · 22.12.2026
- **Kategorie:** Build/Tooling
- **Root Cause / Ausgangslage:** `tools/journey-test.mjs`, `stream` beim Gebot und bisher Zeile 847. Die pauschale Grenze acht stammte aus Fahrten mit mindestens neun Orten in Marseille. Auf `4e4ad3d` bei Verschiebung 1 in Jämsä lagen sechs Orte im Zeitfenster. Lahti und Turku waren schon besucht. Helsinki, Rovaniemi, Suonenjoki und Stockholm standen alle zur Wahl.
- **Änderung:** Für jedes volle Zeitfenster diesseits von Übersee prüft die Probe an der Karte, welche Orte erreichbar, unbesucht und im Takt sind. Die Grenze acht gilt überall, wo die Karte mindestens acht zulässt. Zusätzlich muss jeder passende Ort genau einmal mit positivem Gewicht vorkommen. Für weniger als zwei Alternativen gilt die Auffüllregel `TAKT.rand`. Der nachgebaute Fall Jämsä prüft auch einen fehlenden und einen doppelten Eintrag.
- **Verifikation:** Auf `4e4ad3d` mit `PRUEF_JOBS=1 npm run ruettel -- 1 journey memeslive` rot, `bash ../r-orte.sh` zeigte vier von vier zulässigen Orten. Auf `a2fac58` erreichte der parallele Vergleich `PRUEF_JOBS=2 npm run ruettel -- 1 journey memeslive` nach 900 s die Grenze. `bash ../r-orte-vergleich.sh '.slice(1)'` war ohne Helsinki rot, `bash ../r-orte-vergleich.sh` grün. Mit `export PRUEF_JOBS=1 TMPDIR=/workspace/scratch` liefen `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37), `node tools/journey-test.mjs` (vier Streams zu drei Stunden, 57 Folgen und 180 erste Runden) und `npm run ruettel -- 1 2 3 journey` (3/3) grün. Mit #302 erneut Build, Lint, CI-Selbsttest, `node tools/journey-test.mjs` und `npm run ruettel -- 1 journey` grün. [Checks im PR](https://github.com/Origamihase/racer/pull/306/checks).
- **Folgehinweise für Claude Code:** Keine Änderung an der Karte, Gewichten, Zeiten oder Keimen. Eröffnungsrunde, späte Gebote und Übersee behalten ihre eigenen Prüfungen. Die kurzen Diagnosen liefen außerhalb des Repos. #299 wurde vor dem Einreichen übernommen. Dessen [CI](https://github.com/Origamihase/racer/actions/runs/50925266878) bestand alle sieben Jobs, 165/165 Prüfstände und 35 unveränderte Halte. Auf dem gemeinsamen Stand mit #302 vor dem Merge zusätzlich `npm run build`, `npm run lint`, `node tools/ci-test.mjs` und `npm test -- sprache synccode ortsbilder` (3/3) grün.

## Restweg für die vier Navi-Anzeigen

- **PR / Commit & Datum** [#312](https://github.com/Origamihase/racer/pull/312) · `1d381e0` · 22.12.2026
- **Kategorie:** Performance
- **Root Cause / Ausgangslage:** `src/game/navi.js`, `WorldNavi.km`, `distance`, `driveSecs` und `clockSecs`. Jede Abfrage ließ `Trip.reach()` dieselben Abschnitte aufsummieren. Im Test mit vier Lesern waren es vor der Änderung vier Berechnungen pro Stand, auch nach einem Gebot im Stand.
- **Änderung:** Eine `WeakMap` merkt sich pro Plan genau die letzte Position und deren Restweg. Ein anderer Plan oder ein anderer Streckenstand erzwingt eine Neuberechnung. Die vier Leser liefern weiterhin nur Zahlen und Text. Alte Pläne können freigegeben werden. `Trip.reach()` selbst und seine veränderlichen Rückgabewerte bleiben unverändert.
- **Verifikation:** `node tools/trip-test.mjs` mit der neuen Probe vor der Änderung drei Fehler, danach grün. Auf `93c5247` und erneut nach #304 mit `bash ../r-weg.sh` in zwei Fahrten à 600 s (mittel/11 und zügig/14) vor der Änderung 48 791 + 48 617 Aufrufe, danach 16 687 + 16 742, zusammen 65,7 % weniger. `bash ../r-weg-werte.sh > ../weg-alt.txt` und im zweiten Checkout `bash ../r-weg-werte.sh > ../weg-nach.txt`, `cmp ../weg-alt.txt ../weg-nach.txt` für alle 36 000 Zeilen gleich. Mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=1` liefen `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37), `node tools/trip-test.mjs`, `npm test -- journey ueberfahrten` (2/2) und `node tools/dauerlauf-test.mjs` (81 472 599 Prüfungen in zwölf Spielstunden) grün. Auf `630e817` nach #306 Build, Lint, CI-Selbsttest, Trip, Reise und Überfahrten erneut grün. `taskset -c 0-3 npm run dauerfahrt` nach zwei Sitzungsabbrüchen grün, acht Spielminuten, 11,9 km, höchstens 494 Geometrien und 134 Texturen. Lokal brach `npm run smoke` bei der Speicherhilfe (30 s) und beim Neuladen (90 s) ab, `taskset -c 0-3 npm run smoke` bestand beides und erreichte beim zweiten Tab 240 s. [Checks im PR](https://github.com/Origamihase/racer/pull/312/checks).
- **Folgehinweise für Claude Code:** Die Aufrufzahl betrifft nur diese vier Leser. Die separaten Messskripte liegen im Prüfpaket der Übergabe. Im Repo vergleicht `tools/trip-test.mjs` jede Anzeige mit der direkten Rechnung beim ersten Gebot, nach einem Meter, beim Umplanen im Stand und nach dem Zurücksetzen. `Trip.plan()` muss bei einer Neuplanung ein neues Objekt liefern. Keine Änderungen an Kartenmaßstab, Fahrzeit, Zufall oder Grafik. [CI zu #306](https://github.com/Origamihase/racer/actions/runs/50937228832) mit sieben grünen Jobs, 167/167 Prüfständen und 35 unveränderten Halten. Den zweiten alten Rüttel-Befund beim Glücksrad hat Claude Code laut [Absprache](https://github.com/Origamihase/racer/issues/305) übernommen. Der separat getestete Patch für die frühere Fassung liegt nur im Prüfpaket.

## Eingaben – älterer Entwurf

- **PR / Commit & Datum** [#285](https://github.com/Origamihase/racer/pull/285) · `68733d8` · 20.12.2026
- **Kategorie:** Bugfix
- **Root Cause / Ausgangslage:** `src/input.js` (`poll`, `releaseAll`) und `src/game/player.js` (`update`) verloren kurze Pedalimpulse und werteten einen Abbruch als Lenktipp. Auch eine gesperrte Gamepad-Abfrage unterbrach das Bild.
- **Änderung:** Der Entwurf erfasst die Dauer digitaler Pedalimpulse, trennt Abbruch und Loslassen und fängt die Gamepad-Sperre ab. Einzelheiten stehen in [tools/EINGABE.md im Entwurf](https://github.com/Origamihase/racer/blob/68733d8064115d76947cbf810c8c339451998144/tools/EINGABE.md).
- **Verifikation:** `npm run map`, `npm run build`, `npm run lint`, `PRUEF_JOBS=1 npm test -- pedale steer touch menues fahrgefuehl rueckwaerts mindestbrowser fehlerkasten` grün. Gegenprobe auf `ba93523` mit 24 Pedal- und 28 Touch-Fehlern. Lokal Zeitüberschreitung beim Bildschirmfoto von `TMPDIR=/workspace/scratch SMOKE_BILD=../scratch/smoke.png npm run smoke`. [CI](https://github.com/Origamihase/racer/actions/runs/50678905695) einschließlich Browser-Probe grün, 161/161 Prüfstände, 64/64 Pedalprüfungen, acht Spielminuten, 35 unveränderte Halte.
- **Folgehinweise für Claude Code:** Entwurf vor der Eingrenzung auf rein technische Änderungen. Offen lassen. Der neue Eingabeablauf berührt das Fahrgefühl und braucht eine unabhängige Durchsicht. Die Gamepad-Sperre wird separat behandelt.

## Letzten gelungenen Bau erhalten

- **PR / Commit & Datum** [#286](https://github.com/Origamihase/racer/pull/286) · `0825537` · 20.12.2026
- **Kategorie:** Build/Tooling
- **Root Cause / Ausgangslage:** `build.mjs`, `bauen` und `--watch`. esbuild schrieb die Datei schon vor der Prüfung auf Warnungen. Bei einem fehlenden Export von three.js enthielt die lokale game.js anschließend einen Aufruf von `new (void 0)`.
- **Änderung:** Beide Wege bauen im Speicher. `ausgeben` prüft das Ergebnis und ersetzt das Ziel durch Umbenennen der fertig geschriebenen Datei im selben Dateisystem. Prüfstände mit `write: false` schreiben weiterhin nichts.
- **Verifikation:** `TMPDIR=/workspace/scratch node tools/auslieferung-test.mjs` auf `ba93523` mit der neuen Gegenprobe zweimal rot, danach 42/42 grün. Vorher und nachher `GITHUB_SHA=ba93523 npm run build`, verglichen mit `cmp ../game-vorher.js docs/game.js` bytegleich. Lokaler Hilfslauf `node ../watch.mjs` mit `node build.mjs --watch` im Testverzeichnis, gültig → Warnung → Syntaxfehler → Korrektur, nur gültige Fassungen übernommen. `npm run build`, `node tools/ci-test.mjs` (37/37), `nice -n 19 npm run lint`, `PRUEF_JOBS=1 nice -n 19 npm test -- auslieferung mindestbrowser testlauf4` grün. [CI](https://github.com/Origamihase/racer/actions/runs/50683251413) 160/160, alle sieben Jobs grün, 35 Halte und Zufallsfolge unverändert. Merge `799b126`.
- **Folgehinweise für Claude Code:** Die Größenanzeige von esbuild (4,8 MB) gab es bereits. Das Projekt erzeugt eine Datei, auch die Quellkarte beim Entwickeln steckt darin. Bei mehreren Dateien wäre das Ersetzen je Datei atomar. Die lokale Kopie und das Watch-Hilfsskript liegen außerhalb des Repos, die dauerhafte Gegenprobe in `tools/auslieferung-test.mjs`.

## Gesperrte Gamepad-Abfrage

- **PR / Commit & Datum** [#287](https://github.com/Origamihase/racer/pull/287) · `019b186` · 20.12.2026
- **Kategorie:** Bugfix
- **Root Cause / Ausgangslage:** `src/input.js` (`poll`, `rumble`) und `src/main.js` (`pollMenuPad`) fragten die Geräte getrennt ab. Bei gesperrtem Zugriff warf schon der erste Aufruf in jedem Schritt. Die Spielschleife erreichte die Fahrphysik und die Menübedienung nicht mehr.
- **Änderung:** `Input.readGamepads` liest einmal je Schritt. Bei Ausfall greift das vorhandene Loslassen getrennter Geräte. Nur ein `SecurityError` sperrt weitere Versuche für diese Seite. Menü und Rütteln nutzen denselben Stand. `fehlerkasten-test` erkennt genau den optionalen Browseraufruf als begründete Ausnahme.
- **Verifikation:** `node tools/menues-test.mjs` mit der neuen Gegenprobe auf `ba93523` rot (`InvalidStateError`). `npm run build`, `node tools/ci-test.mjs` (37/37), `npm run lint`, `PRUEF_JOBS=1 npm test -- menues steer touch fehlerkasten mindestbrowser` (5/5) grün. `node ../scratch/pad-zaehlen.mjs` verglich 10 000 Schritte mit wechselnden Knöpfen, Sticks und getrenntem Gerät, jeweils `poll` und `pollMenuPad`. 20 000 → 10 000 Abfragen bei identischen Eingaben und 6 516 identischen Menüaktionen. `TMPDIR=/workspace/scratch npm run dauerfahrt` grün, 8 Spielminuten, 12 km, höchstens 503 Geometrien und 134 Texturen. Nach Übernahme von #286 war das Bundle mit gleicher Versionsmarke bytegleich (`GITHUB_SHA=c234e8b npm run build`, `cmp ../scratch/game-pad-vorher.js docs/game.js`). `TMPDIR=/workspace/scratch node ../scratch/gamepad.mjs` mit `Permissions-Policy: gamepad=()` in Chromium grün, Pause am stehenden Kilometerzähler geprüft. `TMPDIR=/workspace/scratch npm run smoke` lokal zweimal über der Zeitgrenze, zuerst am Titel, einzeln nach dem Neuladen beim Start mit vollem Speicher (`browser-smoke.mjs`, Zeile 483). [CI](https://github.com/Origamihase/racer/actions/runs/50690855883) einschließlich beider Fälle mit vollem Speicher grün, 160/160 Prüfstände, 64/64 Pedalprüfungen, 35 Halte und Zufallsfolge unverändert. Merge `a25173a`.
- **Folgehinweise für Claude Code:** Aus #285 herausgelöst. Die dortigen Änderungen an Pedalen und Lenkung bleiben im Entwurf. Die lokalen Hilfsproben liegen außerhalb des Repos. Die dauerhafte Gegenprobe in `tools/menues-test.mjs` prüft auch die Rückkehr nach einem vorübergehenden Ausfall. Die Zeitgrenzen sind unverändert.

## Verspätetes Standbild nach dem Zurücksetzen

- **PR / Commit & Datum** [#288](https://github.com/Origamihase/racer/pull/288) · `fee3a39` · 21.12.2026
- **Kategorie:** Bugfix
- **Root Cause / Ausgangslage:** `src/main/bild.js` (`takeAlbumShot`) übergab nach dem Kodieren und Warten auf freie Zeit nur die Folgennummer an `src/save.js` (`storePicture`). Nach `resetSave` schrieb der alte Rückruf das gelöschte Bild zurück oder ersetzte ein neues Bild derselben Nummer.
- **Änderung:** Sofortaufnahme und späterer Rückruf geben den bei der Aufnahme festgehaltenen Eintrag mit. Vor dem Schreiben prüft `storePicture` Nummer, Streambeginn, Ort und Reiseminute im gespeicherten Album. So fällt auch ein im Speicher sichtbares Zurücksetzen eines anderen Tabs auf. Das Format bleibt gleich.
- **Verifikation:** `node tools/album-test.mjs` mit der neuen Gegenprobe vorher zweimal rot, danach 2 763 Prüfungen grün. Im lokalen Hilfslauf `node ../album-race.mjs` mit `takeAlbumShot`, einfacher Zeichenfläche und angehaltenem `requestIdleCallback` blieb die Sofortaufnahme erhalten. Nach dem Zurücksetzen schrieb der alte Rückruf vorher ein Bild, danach keines. `npm run build`, `node tools/ci-test.mjs` (37/37), `npm run lint`, `PRUEF_JOBS=1 npm test -- album save tabs spielstand-ersetzt fehlerkasten` grün. `TMPDIR=/workspace/scratch npm run klick` bestand die Albumfälle, meldete beim Sprachtest R35-D1 einen abgelaufenen Prüfsatz. `TMPDIR=/workspace/scratch npm run smoke` lief lokal wie bei #287 beim Start mit vollem Speicher nach dem Neuladen in die Zeitgrenze (30 s). [CI](https://github.com/Origamihase/racer/actions/runs/50696604463) mit den vollständigen Browserprüfungen grün, 160/160 Prüfstände, 35 Halte und Zufallsfolge unverändert. Merge `6261b6b`.
- **Folgehinweise für Claude Code:** `src/scenes/tv.js` (`hookTv`) speichert den Eintrag schon vor der Aufnahme. Ohne nachweisbaren Eintrag behält das Album die vorhandene Ersatzkarte. localStorage bietet keine Transaktion über die zwei Schlüssel, zwischen Prüfung und Schreiben bleiben zeitgleiche Änderungen in anderen Prozessen möglich. Die Klick-Probe bekommt eine eigene Korrektur.

## Klick-Probe bei langsamer Software-Grafik

- **PR / Commit & Datum** [#289](https://github.com/Origamihase/racer/pull/289) · `456418b` · 21.12.2026
- **Kategorie:** Build/Tooling
- **Root Cause / Ausgangslage:** `tools/klick-probe.mjs`, `zustaende` (R35-D1). Ohne Stimme beendet `src/speech.js` (`arm`) den Prüfsatz nach Wanduhr. Die vier Tasten mit acht gezeichneten Bildern dauerten lokal länger als der Satz. Die Folge lief, die Navi-Ansage wartete und kein Satz war verworfen, aber `current` war leer.
- **Änderung:** Nur die stumme Testeingabe dauert länger als der gesamte Klick-Job (15 Minuten gemäß `ci.yml`). Der Test prüft die von `say` gemeldete Dauer und nach jeder Taste die Identität des laufenden Satzes. Alle bisherigen Prüfungen und Zeitgrenzen bleiben bestehen.
- **Verifikation:** `TMPDIR=/workspace/scratch npm run klick` vorher rot bei R35-D1, danach grün mit 260 Bedienhandlungen in neun Menüs und 26 verschiedenen Knöpfen. `node ../scratch/r35.mjs` mit der echten `Speech` und um 100 s vorgestellten Zeitgebern reproduzierte das Ende des Prüfsatzes (83,1 s). Jetzt läuft er weiter (997,4 s). Ein erzwungenes `stopAll()` verwirft in beiden Fällen die Navi-Ansage und beendet die Folge. `npm run build`, `node tools/ci-test.mjs` (37/37), `npm run lint`, `PRUEF_JOBS=1 npm test -- menues geste sprache` (3/3) grün. [CI](https://github.com/Origamihase/racer/actions/runs/50700533524) 160/160 Prüfstände, 35 Halte und Zufallsfolge unverändert. Im ersten Versuch erreichte die Facecam-Messung die Zeitgrenze. Nur den Browser-Job auf demselben Commit wiederholt, danach alle sieben Jobs grün. Merge `5e63b7b`.
- **Folgehinweise für Claude Code:** Der lokale Hilfslauf stellt die Uhr nur für die Gegenprobe vor. Die Klick-Probe selbst verwendet weiterhin echte Tasten, Bilder und Zeitgeber. Bei Änderung der Frist des Klick-Jobs die Herkunft der 15 Minuten in R35-D1 beachten. Der lokale Teillauf mit nur einem Prozess meldete einen Hinweis zur Reihenfolge von `sprache` (60,6 s). Die Reihenfolge für die vollständige CI bleibt unverändert. Das Spiel bleibt unverändert.

## Matrizen und Farben am Straßenrand

- **PR / Commit & Datum** [#290](https://github.com/Origamihase/racer/pull/290) · `bb76cc6` · 21.12.2026
- **Kategorie:** Performance
- **Root Cause / Ausgangslage:** `src/world/scenery.js`, `Scenery.pack` (ab Zeile 382). Bei einem Abschnittswechsel legte jeder belegte Platz zum Kopieren zwei kurzlebige Sichten mit `subarray` an, eine für die Matrix und eine für die Farbe.
- **Änderung:** Die 16 Werte der Matrix und die drei Farbwerte direkt in die vorhandenen Felder schreiben. Auswahl, Reihenfolge, Anfang jeder Reihe und Übergabe an three.js bleiben gleich.
- **Verifikation:** Gegen `5e63b7b` mit Node 24.22.3 dreimal `node --expose-gc ../scratch/pack.mjs`. Keim 31, 120 Positionen im Abstand von 100 m. Anzahl, Reihenanfänge, Matrizen und Farben für insgesamt 93 744 Instanzen identisch. Im letzten Abschnitt mit 871 Instanzen 1 742 → 0 Aufrufe von `subarray`. An jeder zehnten Position nach dem Warmlauf je 200 Aufrufe, Reihenfolge abwechselnd. Median der zwölf Zeiten je Aufruf in µs 162,64 → 84,79, 163,38 → 83,80 und 241,27 → 130,89. Mit `export TMPDIR=/workspace/scratch` waren `npm run map`, `git diff --exit-code -- src/map/data.js src/map/shapes.js`, `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37) und `PRUEF_JOBS=1 npm test -- reihen szenerie xxl-freigabe zufall autoqualitaet` (5/5) grün. `npm run dauerfahrt` grün, acht Spielminuten, 12 km, höchstens 503 Geometrien und 134 Texturen. `npm run smoke` lokal beim Neuladen nach 90 s abgebrochen. Die zusätzliche Chromium-Probe `TMPDIR=/workspace/scratch timeout 15m node ../scratch/speicher.mjs` buchte nach dem Neuladen genau einmal. Bei vollem Speicher fuhr der Wagen nach 8,6 s, der Hinweis erschien nach 12,1 s. Nach dem Freiräumen stimmten Zwischenstand und Startort. [Vollständige Browserprüfungen im PR](https://github.com/Origamihase/racer/pull/290/checks). [CI](https://github.com/Origamihase/racer/actions/runs/50713874384) mit sieben grünen Prüfungen, darunter 160/160 Prüfstände, Browser-Probe und Dauerfahrt. Merge `f1b6458`.
- **Folgehinweise für Claude Code:** Die Zeitmessung gilt nur für `pack`, das beim Wechsel von Abschnitten läuft. Daraus lässt sich keine Bildrate ableiten. Das Hilfsskript liegt außerhalb des Repos. `tools/reihen-test.mjs` prüft die Anordnung und die Werte dauerhaft. Die Felder für die Reihenanfänge bleiben getrennt. An der automatischen Grafikqualität gab es in 500 Zufallsläufen über 1 520 839 Bilder keinen Hänger (`nice -n 18 node tools/autoqualitaet-test.mjs`). Die Regel blieb unverändert.

## Der Brunnenruf nach der Erzählung

- **PR / Commit & Datum** [#291](https://github.com/Origamihase/racer/pull/291) · `289b478` · 21.12.2026
- **Kategorie:** Build/Tooling
- **Root Cause / Ausgangslage:** `tools/testlauf4-test.mjs`, Teile 2 und 4 (ab Zeile 339 und 514 auf `f1b6458`). In Nürnberg hält die Uhr der Folge während der Erzählung an. Der Prüfstand suchte den Ruf nach 12,8 s Spielzeit und brach die letzte Folge vor dem Ruf ab.
- **Änderung:** Der Prüfstand folgt der Uhr der Folge (`visT`) und misst die wirklichen Zeiten von Ruf, Untertitel, Chat und Zuschauerreaktion mit der Dauer der Erzählung. Drei Zielankünfte und die Folge unterwegs bleiben Pflicht. Fehlt das Finale, kommt es zusätzlich dran.
- **Verifikation:** Auf `f1b6458` mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=2` und `npm run ruettel -- 3 abspannzahlen testlauf4 spielspass` sechs Fehler bei `testlauf4` in Folge 4. Danach mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=1` waren `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37), `npm test -- testlauf4 schoennbrun` (2/2) und `npm run ruettel -- 1 2 3 testlauf4` (3/3) grün. [Checks im PR](https://github.com/Origamihase/racer/pull/291/checks). [CI](https://github.com/Origamihase/racer/actions/runs/50781644896) mit sieben grünen Prüfungen, darunter 160/160 Prüfstände, Browser-Probe und Dauerfahrt. Alle 35 Halte und die Zufallsfolge blieben gleich. Merge `b7a73eb`.
- **Folgehinweise für Claude Code:** Nur der Prüfstand ändert sich. Die künstlich verlangsamte Stimme, die Zeitfenster um den Ruf und die Grenze von einer Spielstunde bleiben bestehen. Die weiteren Befunde der [Rüttel-Probe](https://github.com/Origamihase/racer/actions/runs/50764977114) sind getrennt zu prüfen.

## Ortsmeldungen des Geo-Trackers

- **PR / Commit & Datum** [#292](https://github.com/Origamihase/racer/pull/292) · `6ab64c1` · 21.12.2026
- **Kategorie:** Build/Tooling
- **Root Cause / Ausgangslage:** `tools/streamgags-test.mjs`, Teil 5 ab Zeile 371. `StreamGags.updateTracker` in `src/game/gags.js` würfelt je Ort einmal mit `TRACKER.geo` (0,7). Bei Verschiebung 1 kamen in 40 Minuten mit Keim 6 null Geo-Meldungen und sieben Meldungen des Glotzometers. Über beide Fahrten waren es drei Geo-Meldungen.
- **Änderung:** Ein zweiter Tracker nutzt dieselben Ortswechsel mit einem sicheren Treffer. Er schreibt nichts in den Chat und muss bei jeder Fahrt mindestens eine passende Zeile liefern. Beim echten Tracker prüft der Test jede fällige Meldung am Ende der Verzögerung einzeln. Nur wenn noch ein Ort in Reichweite ist, muss genau eine Zeile erscheinen. Die Häufigkeit über beide Fahrten zählt nur den echten Tracker.
- **Verifikation:** Auf `f1b6458` mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=2` und `npm run ruettel -- 1 abspannzahlen streamgags memeslive` ein Fehler von 912 bei `streamgags`. Danach mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=1` waren `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37), `node tools/streamgags-test.mjs` (988/988, zehn Geo-Meldungen und 14 des Glotzometers) und `npm run ruettel -- 1 2 3 streamgags` (3/3) grün. [Checks im PR](https://github.com/Origamihase/racer/pull/292/checks). [CI](https://github.com/Origamihase/racer/actions/runs/50790166087) mit sieben grünen Prüfungen, darunter 160/160 Prüfstände, Browser-Probe und Dauerfahrt. Alle 35 Halte und die Zufallsfolge blieben gleich. Merge `f6f60b1`.
- **Folgehinweise für Claude Code:** Keime 1 und 6, je 40 Minuten, mindestens drei echte Geo-Meldungen insgesamt und je mindestens vier des Glotzometers. Beide Tracker müssen Ortsnamen, Reichweite und Abstand einhalten. `updateTracker` plant derzeit nur die Ortsmeldung über `later`. Kommt dort eine andere verzögerte Meldung hinzu, die Prüfung der Fälligkeit entsprechend trennen.

## Zuschlag hinter dem Wettangebot

- **PR / Commit & Datum** [#293](https://github.com/Origamihase/racer/pull/293) · `7582ba0` · 21.12.2026
- **Kategorie:** Build/Tooling
- **Root Cause / Ausgangslage:** `tools/memeslive-test.mjs` ab Zeile 308. Beim dritten Schritt des Rads (Verschiebung 1, Keim 6) belegte ein Wettangebot den Rand zwölf Sekunden lang. Nach acht Sekunden Beobachtung wartete der Zuschlag noch. Beide Schleifen auf der Suche nach dem Rad konnten zudem bei beendetem Stream mit stehender Uhr hängen bleiben.
- **Änderung:** Steht das Angebot bei der Entscheidung noch am Rand, muss der Zuschlag nach dem nächsten Schritt in der Warteschlange liegen. Dann nimmt der Fahrer die Wette per Hupe an. Der Prüfstand verlangt weiterhin eine Sekunde sichtbaren Zuschlag innerhalb derselben acht Sekunden und prüft das Ziel. Beide Suchschleifen halten beim Streamende an.
- **Verifikation:** Auf `f1b6458` mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=2` und `npm run ruettel -- 1 abspannzahlen streamgags memeslive` stand der Zuschlag 0,00 s. Der lokale Gesamtlauf von `memeslive` traf anschließend unter Last die 900-s-Grenze. Einzelprobe im Arbeitsverzeichnis der Basis mit `RUETTEL=1 NODE_OPTIONS=--import=./tools/lib/ruettel.mjs nice -n 15 node ../r-rad.mjs` und im Prüfzweig mit `RUETTEL=1 NODE_OPTIONS=--import=./tools/lib/ruettel.mjs nice -n 16 node ../r-rad-neu.mjs` ergab nach der Annahme 2,37 s. Mit `export PRUEF_JOBS=1 TMPDIR=/workspace/scratch` waren `nice -n 10 npm run build`, `nice -n 10 npm run lint`, `node tools/ci-test.mjs` (37/37), `node tools/memeslive-test.mjs` (157 221 Prüfungen) und `npm run ruettel -- 1 2 3 memeslive` (3/3) grün. [Checks im PR](https://github.com/Origamihase/racer/pull/293/checks). [CI](https://github.com/Origamihase/racer/actions/runs/50794897744) mit sieben grünen Prüfungen, darunter 160/160 Prüfstände, Browser-Probe und Dauerfahrt. Alle 35 Halte und die Zufallsfolge blieben gleich. Merge `13cfcb6`.
- **Folgehinweise für Claude Code:** Keime und Zahl der Radschritte bleiben gleich. Die beiden Hilfsskripte zur Einzelprobe liegen außerhalb des Repos. Die dauerhafte Gegenprobe im Prüfstand nutzt das echte HUD. Wartezeiten, Prioritäten und die Behandlung alter Tipps im Spiel bleiben unverändert.

## Der letzte Schritt vor dem Abspann

- **PR / Commit & Datum** [#294](https://github.com/Origamihase/racer/pull/294) · `61c44e4` · 21.12.2026
- **Kategorie:** Bugfix
- **Root Cause / Ausgangslage:** `src/game/game.js`, `Game.update` ab Zeile 1014. Nach `endNach` lief die Schleife mit fälligen Aufträgen weiter. Die Abrechnung war schon fertig, trotzdem bewegte die Fahrphysik den Wagen noch um 1,3266 m. In `tools/abspannzahlen-test.mjs` (Teil 3 d/e) lagen zwischen Vergleich und Ende bis zu 1,5 s mit weiteren echten Spenden.
- **Änderung:** Hat ein Auftrag den Stream beendet, räumt `update` die Ereignisse des vorherigen Bilds weg und beendet die Schleife vor der Fahrphysik. Ein bereits aufgefangener Fehler wird weiterhin geworfen. `end` bucht offene Beträge wie bisher über `zahltAus`. Die Probe misst Zusage und Bußgeld sofort, vergleicht den letzten Zwischenstand mit der Abrechnung und rechnet die übrigen Buchungen getrennt nach.
- **Verifikation:** Mit `node tools/abspannzahlen-test.mjs` vor dem Fix vier Fehler (70/74). Für `stream` und `abbruch` liefen nach dem Ende noch ein Auftrag und die Fahrphysik. Auf `f1b6458` mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=2` auch `npm run ruettel -- 1 abspannzahlen streamgags memeslive`, `npm run ruettel -- 2 abspannzahlen spielspass` und `npm run ruettel -- 3 abspannzahlen testlauf4 spielspass` rot, etwa 55,55 € zwischen den Messungen. Danach mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=1` waren `nice -n 10 npm run build`, `nice -n 10 npm run lint`, `node tools/ci-test.mjs` (37/37), `node tools/abspannzahlen-test.mjs` (79/79), `npm run ruettel -- 1 2 3 abspannzahlen` (3/3) und `nice -n 15 node tools/dauerlauf-test.mjs` (zwölf Spielstunden, 81 100 393 Prüfungen) grün. `npm run smoke` lokal bis einschließlich Kontextverlust grün, beim Neuladen nach 90 s abgebrochen. `npm run dauerfahrt` unter Last nach 120 s am Titel abgebrochen, allein grün mit acht Spielminuten, 10,9 km, höchstens 496 Geometrien und 125 Texturen. [Checks im PR](https://github.com/Origamihase/racer/pull/294/checks). [CI](https://github.com/Origamihase/racer/actions/runs/50805886965) mit sieben grünen Prüfungen, darunter 160/160 Prüfstände, Browser-Probe und Dauerfahrt. Alle 35 Halte und die Zufallsfolge blieben gleich. Merge `cf1a489`. Vor und nach der Korrektur in der CI bei Minute 2, 4, 6 und 8 jeweils 3,1 / 6,4 / 9,7 / 12,0 km mit identischen Geometrie- und Texturzahlen.
- **Folgehinweise für Claude Code:** An der eigenen Fahrt im Abspann (`abspannFahrt`) ändert sich nichts. Geld wird weiter genau einmal gebucht. Die 10 € der Wette und 100 € Bußgeld sind feste Fälle der Probe. Die lokale Dauerfahrt blieb unter den Grenzen von 620 Geometrien und 160 Texturen. Die gefahrenen Kilometer unterscheiden sich von den 12 km der letzten GitHub-Läufe. Der neue Abbruch greift nur bei beendetem Stream, was die Dauerfahrt gesondert als Fehler melden würde.

## Abfahrt im selben Schritt wie ein Verkehrsmuster

- **PR / Commit & Datum** [#298](https://github.com/Origamihase/racer/pull/298) · `2537765` · 21.12.2026
- **Kategorie:** Bugfix
- **Root Cause / Ausgangslage:** `src/game/muster.js`, `Verkehrsmuster.free` (Zeile 62). Nach der Fahrphysik stand der Wagen bei 14 950,02 m, `Trip` noch bei 14 949,30 m. `forkBetween` übersah die noch offene Ausfahrt bei 14 950 m. Der Schwertransport begann auf der gerade verlassenen Autobahn. Im 40-Minuten-Versuch mit Verschiebung 2 unterband der Prüfstand außerdem das Spielende, ließ aber nach einer Festnahme den Streifenwagen stehen.
- **Änderung:** Die Suche beginnt am kleineren der beiden Streckenstände und reicht unverändert bis zur vorgeschriebenen Entfernung vor dem Wagen. Für alle drei Muster prüft der Test die Abfahrt und die Geradeausfahrt genau auf der Gabelung und 2 cm dahinter. Nur der ununterbrochene Prüfstand fährt wie `tools/dauerfahrt.mjs` ohne Festnahme. Sonst rammte der Prüffahrer ab Minute 12 den stehenden Wagen in der Baustelle.
- **Verifikation:** Auf `f1b6458` mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=2` zeigte `npm run ruettel -- 3 abspannzahlen testlauf4 spielspass` den Start beim Abfahren, `npm run ruettel -- 2 abspannzahlen spielspass` nur eine Kolonne. Die zwölf neuen Fälle einzeln mit `bash ../r-gabel.sh` vor und nach der Korrektur ergaben sechs und null Fehler. Nach Einbeziehen von #294 und dem separat gemergten #295 auf `bf277e7` mit `export TMPDIR=/workspace/scratch PRUEF_JOBS=1` waren `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37), `node tools/spielspass-test.mjs` (160/160), `npm run ruettel -- 1 2 3 spielspass` (3/3) und `node tools/dauerlauf-test.mjs` (81 236 974 Prüfungen in zwölf Spielstunden) grün. `npm run dauerfahrt` grün mit acht Spielminuten, 12 km, höchstens 503 Geometrien und 134 Texturen. `npm run smoke` lokal nach 30 s beim Start, beim zweiten Lauf nach 90 s beim Neuladen abgebrochen. [Checks im PR](https://github.com/Origamihase/racer/pull/298/checks). Auf dem lokal zusammengeführten Stand mit #297 (`4e4ad3d`) zusätzlich `npm run build`, `npm run lint`, `node tools/ci-test.mjs` (37/37) und `npm test -- spielspass reisekarte abspannzahlen` (3/3) grün. Die [vollständige zusätzliche Rüttel-Probe auf e9dd1b2](https://github.com/Origamihase/racer/actions/runs/50835077157) war bei Verschiebung 3 grün (163/163), bei 2 rot (162/163, Sprache, siehe Entwurf #299). Verschiebung 1 erreichte nach zwei Meldungen die Zeitgrenze. `spielspass` bestand in allen drei Läufen. [CI des geprüften Spielstands](https://github.com/Origamihase/racer/actions/runs/50835027127) nach Wiederholung des Dauerfahrt-Jobs grün. Zuerst 64/64 Pedalprüfungen in 1 205 s bei einer Grenze von 1 200 s, danach 64/64 in 1 104 s. Browser-Probe einschließlich Neuladen grün, 163/163 Prüfstände, 35 Halte und Zufallsfolge unverändert. Vor der Ergänzung der Übergabe nochmals `npm run build`, `npm run lint`, `node tools/ci-test.mjs`, `node tools/spielspass-test.mjs` und `npm run ruettel -- 1 2 3 spielspass` mit denselben Umgebungsvariablen grün.
- **Folgehinweise für Claude Code:** Keine Änderung an Abständen, Häufigkeiten, Lenkung, Baustellen oder der Festnahme im Spiel. Der 40-Minuten-Test verlangt weiter mindestens drei Muster und kein verfrühtes Abfahren bei gleichem Plan. Die Einzelprobe außerhalb des Repos führte den neuen Abschnitt aus `tools/spielspass-test.mjs` aus. Die vollständige Browser-Probe und der Bildvergleich laufen in der CI. Zwei weitere Befunde aus Verschiebung 1 ließen sich auf `4e4ad3d` ohne diesen PR mit `npm run build` und `PRUEF_JOBS=1 npm run ruettel -- 1 journey memeslive` bestätigen. Bei zügiger Fahrt meldet `tools/journey-test.mjs:847` vier statt mindestens acht Orte bei einem Gebot. Bei `tools/memeslive-test.mjs:378` (Abbruch durch eine Folge) erschien für Keim 1 in 30 Minuten kein Rad, der Versuch hatte null Schritte vor dem Abbruch. Einzelprobe `bash ../scratch/r-rad-abbruch.sh`, Stream lief weiter. Dies ist ein anderer Fall als der wartende Zuschlag aus #293. Beide Befunde bleiben nach fünf Merges offen.

## Durchsicht von #285, #295, #296 und #299 durch Claude Code

- **Datum:** 21.12.2026
- **#299:** Wurde das Ziel während der Szene überboten, blieb die zurückgestellte Durchsage in der Messung offen und hätte den Prüfstand rot gemacht. Die Probe zählt sie jetzt als entfallen und verlangt die Durchsage des neuen Ziels. Für die schon beim Laden vorgemerkte Durchsage gilt die Lösung aus `f91a740`.
- **#285:** Eine Lenktaste, die beim Beginn einer Szene noch keine 0,2 s gedrückt war, wechselte danach die Spur. `src/game/player.js` bricht den Druck dort ab. Beim Einarbeiten von `main` fiel eine doppelte Methode `readGamepads` weg.
- **#295:** Zeilen vom Abend kamen auch um 10 Uhr. Sie tragen nun `[spaet]` oder haben eine Fassung für den Tag, bewacht von `tageszeit-test`. Die Messung auf dem Laptop (Adreno) steht weiter aus.
- **#296:** Code gelesen, dazu Bilder und Texte von sieben Bögen mit je 24 Orten verglichen. Dort fand sich kein Widerspruch zwischen Text und Modell. Die Quellen in `plan/BRUNNEN.md` sind nur an wenigen Stichproben nachgeprüft.

# Bauregeln

Diese Regeln standen bis zum 27.12.2026 verstreut in erledigten Zeilen am Absprache-Brett. Jede entstand aus einem echten Fehler. Meist meldet sich ein Prüfstand, wenn man eine vergisst.

## Chatzeilen und Ansagen

- **Stichworte zur Lage** stehen in `FACTS` (`src/game/parts/ereignisse.js`), dort ist jedes erklärt. Oft gebraucht: `cockpit` (OMI, Mittelbildschirm, Ansicht), `wagen` (Wischer, „im Trockenen“), `zuegig` (alles, was sein Tempo lobt), `troedelt` statt `langsam` für alles, was ihn antreibt, `vorn`, `knapp`, `unfallfrei`, `durchfahrt`, `vorfolge`, `folgelos`, `still` (nur Chatzeilen, nie Ansagen). `neuling` gibt es nur für Durchsagen.
- **Wärme und Kälte:** Behauptet eine Zeile, wie warm es gerade ist, braucht sie `[warm]` (ab 15 °C), `[kalt]` (bis 5 °C) oder `[plusgrade]`. Alle drei lesen dasselbe Thermometer wie das Cockpit (`aussenHier`), auch im Regen und je Ort.
- **Wochentage:** Nennt eine Zeile einen Wochentag, braucht sie `[donnerstag]`, `[keindonnerstag]` oder `[keinsamstag]`. Erzählt sie klar eine alte Geschichte, kommt sie in `OHNE_TAG` (`tools/geld-test.mjs`).
- **Zitate:** Was in „…“ steht, ist wirklich so gesagt. Die Marke `[kein Gag …]` im Archiv gilt je Eintrag, `zitatort-test` prüft Ort und Jahr. Berichtigt das Archiv einen Hörfehler, kommt die alte Fassung in `regeln-test` („Kein berichtigter Hörfehler kommt zurück“).
- **Aussprache:** Jedes Wort richtig schreiben. Liest eine deutsche Stimme es falsch, kommt es in `LAUTSCHRIFT` (`src/lautschrift.js`), nicht in den Text. Prüfstände, die Gesprochenes mit dem Text vergleichen, nehmen `aussprache(text)` aus `src/speech.js`.
- **OMI:** Ein Satz mit `priority: false` wartet bis zu 15 Sekunden hinter anderen. Er braucht `wortlaut` (fragt, ob er noch stimmt) oder `stale`, sonst meldet sich `sprache-test`.
- **Hinweise am Rand:** Nennt `ui.toast` eine Taste, die Hupe oder eine Entfernung, braucht es als fünftes Argument eine Frist aus `src/game/frist.js` (`antwort`, `weg`, `jetzt`, `neu`, `angebot`), sonst meldet sich `hinweise-test`. Steht irgendwo „Hupen!“, zählt die Hupe ab dem ersten Bild.
- **Emojis** nach Version 12 (2019) brauchen einen Ersatz in `src/ui/emoji.js`, `emoji-test` sagt es.

## Käufe und Ansicht

- **Bezahlt ist bezahlt.** Was gerade nicht geht (Folge, Ladestopp, falsche Straße), wartet mit `Game.sobald(hinweis, versuch)` (`src/game/parts/stream.js`), statt zu verfallen.
- Wer die Ansicht wechselt, ruft `zeigeAnsicht(v)` in `src/main.js` auf.

## Shader und Material

- `smoothstep` immer mit der kleineren Kante zuerst, für den fallenden Verlauf `1.0 - smoothstep(…)`. Eine `pow`-Basis, die unter 0 rutschen kann, kommt in `max` oder `clamp`. `shadermuster-test` rechnet das in jeder Datei nach.
- Ein Programm der Grafikkarte darf nicht erst mitten in der Fahrt entstehen. Neue Materialien in `src/main/aufwaermen.js` vorwärmen, sonst werden Welt- oder Szenen-Probe rot.
- Ein Material, das durchsichtig und beidseitig ist, braucht `forceSinglePass: true`.
- Eigene Werte in `onBeforeCompile` hängen als gemeinsames Objekt am Shader. `shader` nicht für später aufheben.
- Ein eigener Shader ohne `curve()` sorgt selbst dafür, dass Farbe und Deckkraft nie unter null fallen.
- `cwForm` nur über `istAngestrahlt` und `weichheit` lesen. Der Zuschlag für Strahlerlicht ist 400.
- Wer eine Markierung baut (`markAttr`), zählt ihre Meter ab einer nahen Stelle, nicht ab dem Beginn der Fahrt.

## Bauen allgemein

- Nach `b.done(…)` ist ein `Bau` zu Ende und wird nicht weiter benutzt.
- Lange Rechnungen beim Bauen gehören in einen Generator mit `yield` (`src/world/xxl/raten.js`).
- **Wahrzeichen und Brunnen zeichnen erst nach ihrem `make`, in Teilen** (`Bau.zeichne`, `teilbau-test`). Eine Liste, die an `b.F`, `b.G` oder eine Form ging (`mesh`, `loft` …), wird danach nicht mehr geändert oder wiederverwendet, und ein `make` fragt nicht, wie viele Ecken schon liegen. Rechnet ein Stück selbst lange, bekommt es mit `b.teil(fn)` einen eigenen Teil, eine selbst gerechnete Form mit `b.danach(fn)`.
- Wer etwas an den Straßenrand stellt, hält den Platz frei wie für Bäume (`keepOut`, `blocked`), dann wächst dort kein Gras.
- Hinterhäuser, Bäume und Glastürme stehen nicht in der Sichtlücke zwischen Straße und Wahrzeichen (`imBlick` in `layout.js`, gemessen von `wahrzeichenblick-test`).
- **Nur schmücken, was man sieht:** Rückseiten, die beim Fahren niemand sieht, bleiben schlicht und geschlossen. Sichtbare Seiten sind nicht kahl (Eigentümer, 27.12.2026).
- `b.organisch(fn)` baut ein Standbild ohne Blätter, Pflanzen brauchen `b.organisch(fn, true)`, Menschen und Tiere `FIGUR`. Eine Kugel in einer Laubfarbe (`CITY.leaf`, `CITY.leafDark`, `PAL.crown`) ist von selbst ein Busch, glatt bleibt sie mit `laub: false`.

## Echte Bauwerke am Brunnenplatz

Vorbilder zum Abschauen in `src/world/kit/`: `ortsbild-heide.js` (Kirche), `ortsbild-schwetzingen.js` (Schloss), `ortsbild-bludenz.js` (Häuserzeile mit Lauben), `ortsbild-rostock.js` (Rathaus), `ortsbild-burgberge.js` (Burg auf dem Berg), `ortsbild-bruecken.js` und `ortsbild-wasser.js`.

- **Jede Verzierung braucht ein Foto, auf dem man sie sieht** (#548, Eigentümer am 27.12.2026: „Hoffentlich an das Original angelehnt und nicht random irgendwie gestaltet“). Vereinfachen und weglassen ist erlaubt, ausdenken nicht. Ist etwas auf dem Foto nicht zu erkennen, bleibt die Wand dort schlicht. Quelle, Maße und was fehlt, stehen in [ORTE.md](ORTE.md). Vor der Freigabe liegt das Foto neben dem Bild aus dem Spiel, zuerst der Umriss, dann die Einzelheiten.
- **Brunnen und Bauwerk stehen auch in Wirklichkeit zusammen.** Sonst bleibt es bei einem anderen Motiv.
- **Schritte:** Modell in echten Metern mit einem gemeinsamen Maßstab, `platz(…)` in `ortsbilder.js` (das Bauwerk ist der letzte Teil, ein zweites kommt mit `dahinter(…)`), `node tools/landmark-dims.mjs`, Umrisspunkte in `ortsbilder-test`, Zeile und Abschnitt in `ORTE.md`, zwei belegte Chatzeilen in `data-bauwerke-chat.js` (höchstens 95 Zeichen).
- **Grenzen:** `bauwerk(…)` höchstens 46,8 m breit, 18,6 m tief und 47 m hoch, nah höchstens 18.000 und fern 6.800 Dreiecke. In Orten mit Weihnachtsmarkt ragt ein Portal höchstens 0,3 m vor. Der Wagen kommt von rechts (+x), bei Linksverkehr ist die Welt gespiegelt.
- **Kein Flimmern:** nie zwei Flächen in einer Ebene, zwei matte Lagen 2 cm auseinander, matte Sprossen vor Glas 3 cm (gemessen am fertigen Modell, also nach der Verkleinerung mit `S`: Aus 200 m unterscheidet die Grafikkarte nur etwa 5 mm, und Glas zieht das Spiel noch 1 cm vor), Mauerkronen mindestens 5 cm unter dem Dach. Keine waagrechte Fläche in 0,025 oder 0,145 m Höhe, neben Häusern auch nicht in 0,68 m.
- **Schnee:** Bleche, Kaminhauben und grüne Helme nach oben gehören in `b.dach(() => …)`, grüne Hänge in `b.organisch(…, RINDE)`.
- `quader`, `klinker` und `bruchstein` brauchen die Wandfarben als Argument, sonst fehlt das Mauerwerk. Ein Name, den die Palette nicht kennt, wird schwarz.
- **Aus dem Wagen schaut man schräg unter und hinter jedes Teil** (`vorbeifahrt`): Ein Giebel, der über das Dach ragt, und die Wange einer Markise brauchen auch innen eine Fläche, ein Stab mit freiem Ende `caps: true`, und eine Wand ohne Überstand reicht bis 2 cm unter das Dach.
- Überstände brauchen `bottom: true`, Durchgänge an beiden Enden eine Innenwand. Alte Fenster und Kirchenfenster sind dunkle Flächen in `b.F`, kein Glas in `b.G`.
- Schrift an einem Bauwerk im Ausland geht durch `wort(…)` (`src/aufschriften/sprachen.js`).
- **Prüfstände:** zuerst `bauwerkchat`, `insider`, `stil`, `zitatort`, `regeln`, `bergschnee`, `rueckrufe`, danach `ortsbilder`, `ortsbau`, `buendig`, `koplanar`, `dachstrich`, `eingemauert`, `spalten`, `vorbeifahrt`, `versteckt`, `halt`, `erdgeschoss`, `optionen`, `citykit`, `bauwerklaub`, `landessprache`, `platzsicht`, `grossstadt`, `weihnachtsmarkt`, `marktkauf`, `platzladen-orte`, `gehende`, `nachtlicht`, `verborgen`, `wahrzeichenblick`, `dorf`, `kulisse`. Breite Bauten verschieben den Stadtplan, `grossstadt` und `platzsicht` gehören deshalb immer dazu.

## Dächer, Mauern und Licht

- Backstein, Bruchstein und Quader sagt das Modell an (`backstein: […]`, `bruchstein: […]`, `quader: […]`), mit Quelle in [ORTE.md](ORTE.md). Eine neue Burg am Hang bekommt ihre Teile in `FORMEN` (`src/world/kit/burgformen.js`) und ihre Farben in `BURGEN` (`burgen.js`).
- Was eine Fläche des Stadtbaukastens trägt, sagt beim Verschmelzen ihre Farbe (`dachart`, `BACKSTEINE`, `REET`). Ein graues oder rotes Dach aus Blei oder Stoff braucht `glatt: true`, sonst bekommt es Ziegel.
- Eine Kante, die genau in einer schrägen Dachfläche endet, gibt helle Punkte. Ein paar Zentimeter Abstand reichen.
- **Gesims, Wand und Dach gehören zusammen:** Ein Stück vor der Wand ist das Dach schon tiefer (Abstand mal Steigung). Ein Gesims auf Höhe der Wandkrone kommt dort durch die Ziegel. Gesims, Balken und Wand enden deshalb in der Dicke der Dachplatte (24 cm), die Wand reicht bis zum Fuß des Giebels (`y` von `gable`), und das Dach ist mindestens so breit wie sie. Hinter einer Balustrade beginnt es erst hinter ihr (`dachstrich`).
- **Ein Sockel läuft vor der Wand**, also auch durch jede Tür, die in der Wand liegt: `sockelMitTor` lässt sie frei, Bögen bekommen `tor: true` (`erdgeschoss`).
- Ein neues Wahrzeichen bekommt `strahler`, Fenster oder Lampen, sonst meldet sich `nachtlicht-test`.
- Was vor einer hellen Scheibe hängt, bekommt `schein:` und reicht bis an den Rahmen, sonst meldet sich `scheiben-test`.

## Wasser und Brunnen

- Wasserflächen bauen `Part.pool`, `poolRect` oder `poolNetz` (Becken aus mehreren Teilen). `wasser-test` sagt, wenn eine im Stein liegt oder ein Rand quer übers Wasser läuft.
- Wer ein Wasser baut, meldet sein Ufer (`mitUfer(geo, uferVon(b))`, auf dem Meer und im Hafen `uferlos`), sonst meldet sich `fluss-test`.
- Was neben einem Brunnen steht, ohne zu ihm zu gehören, steht in `b.beiwerk(…)`.
- Stäbe Ende an Ende setzen, keine Kugeln ins Knie. Den Keil dazwischen schließt `Bau.done`, `brunnenrohr-test` sieht nach.
- Kein Brunnen sieht einem anderen zum Verwechseln ähnlich, auch nicht in anderer Farbe (`brunnengleich-test`). Wer ein Paar aus `tools/lib/doppelgaenger-liste.mjs` neu baut, streicht es dort.

## Menschen, Tiere und Verkehr

- Menschen stehen in `plan.items` und leben dann von selbst, gezeichnet werden sie in `src/world/kit/leben.js`. Wen eine Szene stellt und nicht der Ort, den baut `einzelnerRaten`. Ein neues Feld an einer Person kommt in `DARSTELLER`, sonst meldet sich `leben-test`. Neue Tiere: `src/world/kit/tiere.js`.
- Auf unserer Spur fahren andere Wagen (`c.weg`). Ihr `x` liegt im selben Straßenprofil wie das von Mini Adam. Wer die Fahrbahn verengt oder versperrt, sagt es in `src/world/xxl/mitverkehr.js` (`spur`, `schranke`).
- Links neben jeder Brunneninsel fahren Wagen, dort steht auf der Fahrbahn nichts. `gegenverkehr-test` prüft jede Art in `GEGEN.kinds` an allen Plätzen. Das Wohnmobil hat am engsten nur 10 cm zum Bordstein, ein Linienbus braucht dort eine eigene Regel.

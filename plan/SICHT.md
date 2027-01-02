# Freie Sicht

Regel des Besitzers (19.11.2026, am 09.12.2026 bekräftigt: „Während der Fahrt soll nichts in die Bildschirmmitte.“):
**In der Mitte des Bildschirms ploppt nichts auf**, Einblendungen gehören an die Ränder. Ausnahmen (09.12.2026): die
gekauften Gags „Bildhälfte abdecken“, die fliegende Elsa und der Pappkartonhaufen, die mit Absicht im Weg sind, dazu
die Bildstörungen des Funklochs (Internetstörungen), der Scheibenwischer und der Regen. BrunnenTV läuft nicht während
der Fahrt (der Wagen steht am Brunnen): Seine Bauchbinde darf in die Mitte. Die Geometrie dafür steht in
`src/ui/sicht.js` (`freeView`, Heimatplätze `HOMES`, Abdeckungen `COVERS`; `wertungPlatz` für Herrn Schönnbruns Wertung,
die in kleinen Fenstern unten in der Ecke und hochkant im Streifen unten steht).

Passt ein Streifen nicht in seinen Rand (lange Sätze, breite Schriften, schmale Fenster), wird seine Schrift in Stufen
kleiner (`ui.js fitStrips`), statt in die Mitte zu wachsen.

## 4. Geprüfte Formate

`tools/sicht-test.mjs` rechnet jede Einblendung auf diesen Formaten gegen das freie Rechteck: Desktop 16:9
(1280 × 720, 1920 × 1080), 4:3 (1024 × 768), 21:9 (2560 × 1080), Handy quer (844 × 390, 667 × 375), Handy hochkant
(390 × 844) und Tablets hochkant (768 × 1024 bis 1024 × 1366). Auf schmalen Hochformaten steht der Streifen unter den
Feldern statt dazwischen. Die vollständige Liste mit Touch und Streifen steht in `FORMATS` im Prüfstand selbst. Quer im
Browser mit seiner Leiste sind Handys nur 308 bis 356 px hoch: Bis 359 px (`NIEDRIG_H`) sind Info-Feld, Knöpfe und Pedale
kleiner, gemessen in der Browser-Probe in 712 × 325 und 873 × 337. Quer ist alles für mindestens 320 px Höhe gezeichnet
(`QUER_H`). Ist ein Handy niedriger, legt der Browser die Seite in dieser Höhe aus und verkleinert sie als Ganzes
(`src/ui/seitenmass.js`), gemessen in 756 × 308 (Pixel 9 und 10) und 563 × 260 (der Browser stellt jede Seite auf 150
Prozent).

`tools/sicht-check.js` misst dasselbe im Browser, in der Welt-Probe (`tools/welt-probe.mjs`, `GROESSEN`) ohne Touch in
1920 × 1080, 1280 × 720, 1024 × 768, 1024 × 600, 844 × 390 und 667 × 375, je im Cockpit und in der Drohnenansicht und
in zwei Schriften (Liberation Sans wie Arial, DejaVu Sans breit wie viele Linux-Rechner). Eine Liste bekannter
Abweichungen gibt es seit dem 09.12.2026 nicht mehr: Was in die Mitte ragt, macht die Probe rot.

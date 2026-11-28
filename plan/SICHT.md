# Freie Sicht

Regel des Besitzers (19.11.2026): **In der Mitte des Bildschirms ploppt nichts auf**, Einblendungen gehören an die
Ränder. Ausnahmen sind nur die gekauften Gags „Bildhälfte abdecken“ und die fliegende Elsa, die mit Absicht in der
Mitte stehen. Die Geometrie dafür steht in `src/ui/sicht.js` (`freeView`, Heimatplätze `HOMES`, Abdeckungen
`COVERS`).

## 4. Geprüfte Formate

`tools/sicht-test.mjs` rechnet jede Einblendung auf diesen Formaten gegen das freie Rechteck, `tools/sicht-check.js`
misst dasselbe im Browser: Desktop 16:9 (1280 × 720, 1920 × 1080), 4:3 (1024 × 768), 21:9 (2560 × 1080), Handy quer
(844 × 390, 667 × 375), Handy hochkant (390 × 844) und Tablets hochkant (768 × 1024 bis 1024 × 1366). Auf schmalen
Hochformaten steht der Streifen unter den Feldern statt dazwischen. Die vollständige Liste mit Touch und Streifen
steht in `FORMATS` im Prüfstand selbst.

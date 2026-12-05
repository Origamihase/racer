// Die Uhr der Prüfstände (Audit 4, Befund 3): Game.start nahm den Beginn des Streams von der echten Uhr (Date.now), und
// aus ihm säte es Gags, Memes, Stammgäste, Wetten und mehr; der echte Monat entschied, ob Brunnen gefroren sein können,
// der echte Wochentag über den Gag „Donnerstag“. So lief kein Prüfstand zweimal gleich, und geld-test fiel ab und zu
// zufällig durch. Jeder Prüfstand, der ein Game baut, gibt ihm diese feste Uhr (ctx.uhr): ein Samstagabend im
// November (kein Winter, kein Donnerstag). Wer Winter oder Donnerstag prüfen will, gibt eine eigene.
export const PRUEF_ZEIT = Date.UTC(2026, 10, 14, 18, 0, 0);
export const PRUEF_UHR = () => PRUEF_ZEIT;

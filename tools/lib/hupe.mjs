// Wem gilt die Hupe? Ein Wettangebot nimmt sie nur an, wenn gerade niemand sonst auf sie wartet (src/game/wetten.js horn):
// ein Brunnen oder Elsa am Straßenrand, der Brunnen auf dem Tieflader, der Übertragungswagen, der Hausmeister von La
// Famila oder ein Ladenschild, das der Chat gerufen hat. Wer davon gerade da ist, entscheidet im Stream der Zufall.
// Ein Prüfstand, der eine Wette anbietet und gleich hupt, war deshalb nur mit Glück grün: Mit der Verschiebung 28 kam in
// tools/spielspass-test.mjs der Transporter der Großfamilie vorbei, und die Hupe galt zu Recht ihm (23.12.2026).

/**
 * Baut die Lage: In diesem Bild wartet niemand mehr auf die Hupe. Danach gleich hupen, im nächsten Bild kann wieder jemand
 * kommen. ausser: der Empfänger, um den es im Prüfstand geht – 'rand' (der Brunnen oder Elsa am Straßenrand), 'schwer'
 * (der Brunnen auf dem Tieflader), 'wagen' (der Übertragungswagen) oder 'schild' (das Ladenschild).
 */
export function hupeFrei(g, ausser = '') {
  if (g.landmark && ausser !== 'rand') g.landmark.greeted = true;
  if (g.muster.schwer && ausser !== 'schwer') g.muster.schwer.greeted = true;
  if (g.memes.wagen && ausser !== 'wagen') g.memes.wagen.honked = true;
  g.gags.famila.begegnung = null;
  g.gags.famila.besuch = null;
  if (ausser !== 'schild') g.gags.jagd.fahrt = null;
}

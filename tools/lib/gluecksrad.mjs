// Das Glücksrad im Prüfstand (Regeln: src/game/gluecksrad.js, Ablauf: src/game/memes.js updateRad). Im Spiel kommt es
// selten, erst nach zehn Brunnen an verschiedenen Orten und nur mit Orten, auf die je geboten wurde: Ein kurzer Stream mit
// einem neuen Spielstand bekäme keins zu sehen. Prüfstände, die eins brauchen, stellen es sich hier hin – ob es im echten
// Spiel zur rechten Zeit kommt, prüft tools/gluecksrad-test.mjs.
import { RAD } from '../../src/game/gluecksrad.js';
import { places } from '../../src/map/graph.js';

/**
 * Der Stream g bekommt den Spielstand eines Vielfahrers: RAD.brunnen Orte mehr im Album, und auf jeden Ort der Karte wurde
 * schon einmal geboten. Die Orte im Album sind erdacht, damit sich nicht ändert, was die Bieter wählen (navi.js albumOrte).
 */
export function vielfahrer(g) {
  for (let i = 1; i <= RAD.brunnen; i++) g.navi.albumOrte.add(`Prüfort ${i}`);
  g.save.geboten = Object.fromEntries(places.map((p) => [p.key, 1]));
}

/** OMI hat das Navi-Ziel angesagt und ausgeredet: Darauf wartet das Rad sonst (memes.js updateRad). */
export function omiFertig(g) {
  if (g.auction.said) g.auction.said.gesagt = true;
  g.voiceUntil = Math.min(g.voiceUntil, g.t);
}

/**
 * Das Glücksrad wird jetzt fällig: Passt sonst alles, beginnt es zu drehen. Ergebnis: sein Lauf, sonst null. (Welche Orte
 * es nachrechnet, ist Zufall, und selten passen davon zu wenige in die Runde: Im Spiel sieht es dann RAD.warte Sekunden
 * später wieder nach, hier gleich noch ein paar Mal. Auf OMI wartet es hier nicht; was sie noch zu sagen hat, bleibt.)
 */
export function radFaellig(g, updateRad = () => g.memes.updateRad()) {
  const { voiceUntil } = g;
  const { said } = g.auction;
  const gesagt = said && said.gesagt;
  for (let i = 0; i < 8 && !g.memes.rad; i++) {
    g.memes.radT = 0;
    omiFertig(g);
    updateRad();
  }
  g.voiceUntil = Math.max(g.voiceUntil, voiceUntil);
  if (said) said.gesagt = gesagt;
  return g.memes.rad;
}

/** Das Rad, das gerade dreht, ist ausgelaufen: Im nächsten Bild der Memes steht es und setzt sein Ziel. */
export function radLaeuftAus(g) {
  g.memes.rad.steht = g.t;
}

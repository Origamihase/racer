// Die SkylineTV-LIVE-Stadt (ortsprofil.js MODELLSTADT): was die erträumte Modellbahnstadt von den anderen Orten
// unterscheidet. Rein rechnerisch (ohne three.js), für den Ortsplaner (layout.js planTown).
//
// Die Quelle ist genau ein Satz, Adam im Miniatur Wunderland, Hamburg-Stream vom 29.03.2018
// (https://youtu.be/s-PawEX72hw?t=16735, 4:38:55):
//   „Ja, wenn ich dann sehr in Gedanken komme, dann stelle ich mir vor, wie ich so eine Modellbahn aufbauen würde. Ich
//   würde so eine SkylineTV-LIVE-Stadt bauen mit ganz vielen Brunnen, Papphaufen, Straßen, die sind dann benannt nach
//   den einzelnen Zuschauern, weil so viele habe ich eh nicht. Das heißt, da haben wir ungefähr 600 verschiedene
//   Straßen und dann muss halt jedes Jahr angebaut werden.“
// Daraus wird hier, und nur daraus:
// - ganz viele Brunnen: auf beiden Seiten der Straße ein Brunnenplatz nach dem anderen, jeder eine andere Art;
// - Papphaufen: der Running Gag, dass Adam in Pappstapel springt (im selben Stream um 0:57 am Fleet: „Das ist halt so
//   ein Running Gag, dass ich auf Pappstapel raufspringe“; um 0:42 ruft der Chat „Brunnen, Papphaufen“);
// - Straßen nach den Zuschauern: an jeder Querstraße ein Straßenschild mit dem Namen eines Zuschauers – zuerst die
//   Stammgäste des Spiels (data.js STAMM), dann weitere Namen aus dem Chat des Spiels (data-nicks.js), alle erfunden;
// - und eine leere Figur auf ihrem Sockel: Im Miniatur Wunderland heißen gestohlene Figuren „entführt“ (Stumpf der
//   Bud-Spencer-Figur, 4:44:03), und Adam mochte das Wort (4:49:32: „Ich mag das Vokabular, wenn man dann sagt, die
//   Leute werden halt entführt … das passt natürlich auch sehr mit dem Konzept von SkylineTV zusammen“).
import { STAMM } from '../../data.js';
import { nickZu } from '../../data-nicks.js';
import { hashKey } from './ortsprofil.js';

/**
 * Die Brunnen der Plätze an der Straße, in dieser Reihenfolge abwechselnd rechts und links (der Hauptbrunnen auf der
 * Insel kommt nicht noch einmal vor; die beiden Sonderbrunnen gehören Augsburg und Nürnberg). Danach Trinkbrunnen,
 * Teiche und Wasserspiele in ihren Spielarten (nebenbrunnen.js, die erste Spielart ist die Art selbst), so dass keine zwei Plätze denselben Brunnen haben.
 */
export const MODELL_BRUNNEN = [
  'fountainLion', 'fountainGoose', 'fountainSphere', 'fountainFrog', 'fountainGothic', 'fountainMarket', 'fountainFish',
  'fountainObelisk', 'fountainWell', 'fountainPilz', 'fountainCube', 'fountainTempel', 'fountainPump', 'fountainWallace',
  'fountainRing', 'fountainDolphin', 'fountainWood', 'fountainStar', 'fountainTrough', 'fountainCascade', 'fountainBamboo',
  'fountainGrand', 'fountainBowls',
];

/**
 * Wie die Brunnenplätze stehen: gap Meter Häuserzeile zwischen zwei Plätzen einer Seite [min, max], first: der erste
 * so weit hinter dem Ortsbeginn, end: der letzte endet so weit vor dem Ortsende, margin: so viel Luft zu anderen Plätzen,
 * zum Ladepark und zum Fluss; entfuehrt: auf dem wievielten Platz der leere Sockel der entführten Figur steht.
 */
export const MODELL_PLAETZE = { gap: [16, 30], first: 30, end: 36, margin: 6, entfuehrt: 2 };

/** Häuser der Modellbahnstadt: die kleinen Bürger- und Ladenhäuser (keine Glastürme, keine Messe, kein Kaufhaus). */
export const MODELL_ROWS = {
  edge: ['townHouse1', 'townHouse2', 'townHouse3', 'townHouse4', 'timberHouse1', 'timberHouse2', 'shopKiosk', 'cottage2'],
  mid: ['shopBakery', 'shopIce', 'shopCafe', 'shopToys', 'shopBooks', 'shopFlowers', 'shopPharmacy', 'oldTown1', 'oldTown2', 'oldTown3', 'oldTown4', 'oldTown5', 'townHouse1', 'townHouse2', 'townHouse4'],
  gap: [0, 1.5],
  gapMid: [0, 0.4],
};

// Was hinter dem Namen steht: wie Straßen in Deutschland heißen
const ENDUNG = ['Straße', 'Weg', 'Allee', 'Gasse', 'Ring', 'Straße', 'Weg', 'Damm'];
// Ein Name taugt für ein Straßenschild, wenn er wie ein Wort aussieht (keine Unterstriche, keine kleinen Sätze)
const TAUGT = /^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß0-9]{3,17}$/;

/**
 * Die ersten n Straßennamen der Stadt, immer dieselben: „RingtennisRudi-Straße“, „BrunnenBine-Allee“ … Erst die
 * Stammgäste, dann weitere Zuschauer aus dem Chat; kein Name zweimal.
 */
export function strassenNamen(n) {
  const out = [];
  const seen = new Set();
  const take = (name) => {
    if (seen.has(name) || !TAUGT.test(name)) return;
    seen.add(name);
    out.push(`${name}-${ENDUNG[hashKey('Straße ' + name) % ENDUNG.length]}`);
  };
  for (const s of STAMM) {
    if (out.length >= n) return out;
    take(s.name);
  }
  for (let k = 0; out.length < n && k < 4000; k++) take(nickZu(k));
  return out;
}

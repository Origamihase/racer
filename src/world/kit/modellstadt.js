// Die SkylineTV-LIVE-Stadt (ortsprofil.js MODELLSTADT): was die erträumte Modellbahnstadt von den anderen Orten
// unterscheidet. Rein rechnerisch (ohne three.js), für den Ortsplaner (layout.js planTown).
//
// Am Anfang steht ein Satz, Adam im Miniatur Wunderland, Hamburg-Stream vom 29.03.2018
// (https://youtu.be/s-PawEX72hw?t=16735, 4:38:55):
//   „Ja, wenn ich dann sehr in Gedanken komme, dann stelle ich mir vor, wie ich so eine Modellbahn aufbauen würde. Ich
//   würde so eine SkylineTV-LIVE-Stadt bauen mit ganz vielen Brunnen, Papphaufen, Straßen, die sind dann benannt nach
//   den einzelnen Zuschauern, weil so viele habe ich eh nicht. Das heißt, da haben wir ungefähr 600 verschiedene
//   Straßen und dann muss halt jedes Jahr angebaut werden.“
// Daraus:
// - ganz viele Brunnen: auf beiden Seiten der Straße ein Brunnenplatz nach dem anderen, jeder eine andere Art;
// - Papphaufen: der Running Gag, dass Adam in Pappstapel springt (im selben Stream um 0:57 am Fleet: „Das ist halt so
//   ein Running Gag, dass ich auf Pappstapel raufspringe“; um 0:42: „Brunnen, Papphaufen, habt ihr einen Papphaufen
//   gesehen?“);
// - Straßen nach den Zuschauern: an jeder Querstraße und an der Ecke jedes Brunnenplatzes ein Straßenschild mit dem Namen
//   eines Zuschauers und seiner Nummer „von ungefähr 600“ (zuschauerStrassen);
// - eine leere Figur auf ihrem Sockel: Im Miniatur Wunderland heißen gestohlene Figuren „entführt“ (Stumpf der
//   Bud-Spencer-Figur, 4:44:03), und Adam mochte das Wort (4:49:32: „Ich mag das Vokabular, wenn man dann sagt, die
//   Leute werden halt entführt … das passt natürlich auch sehr mit dem Konzept von SkylineTV zusammen“);
// - und am Ortsende der nächste Anbau.
// Seit dem 22.12.2026 ist sie wirklich eine Modellbahn („Ihr seid jetzt 1 zu 87“, 2:50:52): Hochbahn, Schattenbahnhöfe
// und Mini Adam, der dahinter sitzt und das nächste Haus setzt, dazu Szenen aus seinen Streams am Straßenrand. Lageplan
// und Quellen dafür stehen in modellstadt-plan.js.
import { STAMM } from '../../data.js';
import { DISCORD_ANTWORTEN, DISCORD_HERZEN, DISCORD_VIPS } from '../../data-discord.js';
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
export const MODELL_PLAETZE = { gap: [14, 25], first: 30, end: 36, margin: 6, entfuehrt: 2 };

/** Häuser der Modellbahnstadt: die kleinen Bürger- und Ladenhäuser (keine Glastürme, keine Messe, kein Kaufhaus). */
export const MODELL_ROWS = {
  edge: ['townHouse1', 'townHouse2', 'townHouse3', 'townHouse4', 'timberHouse1', 'timberHouse2', 'shopKiosk', 'cottage2'],
  mid: ['shopBakery', 'shopIce', 'shopCafe', 'shopToys', 'shopBooks', 'shopFlowers', 'shopPharmacy', 'oldTown1', 'oldTown2', 'oldTown3', 'oldTown4', 'oldTown5', 'townHouse1', 'townHouse2', 'townHouse4'],
  // über sie schaut der Modellbauer hinter der Hochbahn (modellstadt-plan.js): keins höher als 11 m
  niedrig: ['timberHouse1', 'timberHouse2', 'cottage1', 'cottage2', 'cottage3', 'shopFlowers', 'shopToys', 'shopKiosk'],
  gap: [0, 1.5],
  gapMid: [0, 0.4],
};
/**
 * Die hinteren Reihen (layout.js TIEFE): kleine Häuser mit Satteldach statt der grauen Blöcke einer Großstadt; ohne
 * Pflaster, Rasenstücke und Hecken dazwischen (boden: false), sie lägen neben Szenen und Hochbahn einzeln auf der Wiese.
 */
export const MODELL_TIEFE = {
  haeuser: ['hinterStadt4', 'hinterDorf2', 'hinterAlt', 'hinterDorf1', 'hinterStadt2', 'hinterStadt4', 'hinterDorf2'],
  reihen: [{ lass: 0.12, abstand: [5, 9] }, { lass: 0.35, abstand: [6, 12] }],
  luecke: [2, 7], leer: 10, hof: 26, baum: 0.3, stummel: 0, garten: true, boden: false, maxD: 60,
};

/** „Das heißt, da haben wir ungefähr 600 verschiedene Straßen“: steht als Ziel auf jedem Straßenschild. */
export const STRASSEN_ZIEL = 600;

// Was hinter dem Namen steht: wie Straßen in Deutschland heißen
const ENDUNG = ['Straße', 'Weg', 'Allee', 'Gasse', 'Ring', 'Straße', 'Weg', 'Damm'];
// Ein Name aus dem Vorrat taugt für ein Straßenschild, wenn er wie ein Wort aussieht (keine Unterstriche, keine Sätze)
const TAUGT = /^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß0-9]{3,17}$/;

/**
 * Die Discord-Fans (data-discord.js), jeder einmal: Echte Leute mit einer eigenen Straße, wie Adam es sich ausgemalt hat.
 * Wer neu dazukommt, steht hinten: So behalten die anderen ihre Straße.
 */
export const FANS = [...new Set([...DISCORD_HERZEN, ...DISCORD_ANTWORTEN.flatMap((a) => (a.antwort ? [a.name, a.antwort.name] : [a.name])), ...DISCORD_VIPS.map((f) => f.name)])];

/**
 * Ein Anzeigename, wie er auf einem Straßenschild steht: Dort gibt es keine Unterstriche und Lücken, mehrere Wörter
 * verbindet der Bindestrich („Der-miese-Friese-Damm“), der Anfang ist groß, und Zierbuchstaben (𝕹𝖔𝖈𝖙𝖍𝖔𝖗𝖎𝖘) stehen in der
 * Schrift aller Schilder: Nicht jedes Gerät hat sie, und dann stünden dort leere Kästchen.
 */
export const schildName = (name) => {
  const s = name.normalize('NFKC').split(/[^A-Za-zÄÖÜäöüß0-9]+/).filter(Boolean).join('-');
  return s[0].toUpperCase() + s.slice(1);
};

/**
 * Die ersten n Straßen der Stadt als [{ name, strasse }], immer dieselben: „RingtennisRudi-Allee“, „BrunnenBine-Damm“ …
 * Erst die Stammgäste des Spiels (data.js STAMM), dann die Discord-Fans, dann weitere Zuschauer aus dem Chat
 * (data-nicks.js, erfunden wie die Stammgäste); kein Name zweimal.
 */
export function zuschauerStrassen(n) {
  const out = [];
  const seen = new Set();
  const take = (name) => {
    if (out.length >= n || seen.has(name)) return;
    seen.add(name);
    out.push({ name, strasse: `${schildName(name)}-${ENDUNG[hashKey('Straße ' + name) % ENDUNG.length]}` });
  };
  for (const s of STAMM) take(s.name);
  for (const name of FANS) take(name);
  for (let k = 0; out.length < n && k < 4000; k++) if (TAUGT.test(nickZu(k))) take(nickZu(k));
  return out;
}
/** Nur die Aufschriften der ersten n Straßenschilder. */
export const strassenNamen = (n) => zuschauerStrassen(n).map((s) => s.strasse);

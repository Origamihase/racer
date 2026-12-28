// Der Stand mit der Massagemaschine an der Parklücke von San Francisco (Wunsch des Eigentümers, 28.12.2026: „In San Francisco
// soll es beim Parkplatz die Massage geben. (Die Massagemaschine mit dem Wasserstrahl)“). Am 01.01.2022 lag Adam am Pier in so
// einer (youtu.be/DveQdqttqB8, ab 8:39). Was dort passiert, spielt game/erlebnis.js (data-erlebnis-massage.js).
//
// So arbeiten diese Maschinen: Man liegt angezogen auf dem Bauch, der Kopf schaut vorn heraus. Der Deckel kommt von oben mit
// einer wasserdichten Folie, darüber fährt ein Bogen mit Düsen vom Nacken bis zu den Füßen (aquamassageky.com/faq, 28.12.2026).
// Den Stand haben wir uns ausgedacht, auch das Schild: ein offener Pavillon aus Holz mit blauem Dach, zum Platz und zur Straße
// ohne Wand, damit man die Maschine schon vom Wagen aus sieht.
//
// Hülle und Unterteil der Maschine sind ein Baustein des Orts (platzladen-plan.js stellt ihn auf). Deckel, Bogen, Folie, Wasser
// und die Mitarbeiterin kommen aus world/xxl/wassermassage.js: Sie bewegen sich.
import { PAL, mix } from './citycore.js';
import { JET } from './brunnen-formen.js';
import { leuchtschrift } from './leuchtschrift.js';
import { frei } from './stil.js';

/**
 * Maße (m): Ursprung in der Mitte der Grundfläche auf dem Platz, die Front schaut nach +z, zum heranfahrenden Wagen, die linke Seite
 * zur Straße. x0 … x1: die Maschine der Länge nach, der Kopf liegt bei x0 (zur Straße), z: ihre Mitte, b: Breite, liege: so hoch
 * liegt man.
 */
export const MASSAGE = { w: 5.2, d: 3.6, boden: 0.12, h: 2.72, dach: 0.72, x0: -0.6, x1: 0.8, z: -0.1, b: 0.76, liege: 0.8, deckel: 0.68 };
const M = MASSAGE;
const MITTE = (M.x0 + M.x1) / 2;
const LANG = M.x1 - M.x0;

export const MASSAGE_FARBEN = frei({
  holz: PAL.stone, bohle: PAL.earth, blau: 0x2f78b8, tief: PAL.marine, hell: PAL.frame, folie: PAL.awning[1], rot: PAL.awning[0], chrom: PAL.steel, wand: 0xdcebf2, neon: 0xeaf9ff,
});
const C = MASSAGE_FARBEN;

function huelle(b) {
  const { F, L } = b;
  const near = !b.lod;
  const { w, d, h, boden } = M;
  const [X, Z] = [w / 2, d / 2];
  F.box(0, 0, 0, w, boden, d, C.bohle, { skip: 'b' });
  if (near) for (let i = 1; i < 12; i++) F.box(-X + (i * w) / 12, boden, 0, 0.014, 0.003, d - 0.3, mix(C.bohle, PAL.ink, 0.45), { skip: 'b' });
  // hinten und rechts eine Bretterwand, innen weißblau (alles ein Stück versetzt: Zwei Flächen in derselben Ebene flimmern)
  F.box(0, boden, -Z + 0.06, w - 0.06, h - boden, 0.08, C.holz, { skip: 'b' });
  F.box(X - 0.06, boden, 0.05, 0.08, h - boden, d - 0.16, C.holz, { skip: 'b' });
  b.G.rect(-0.05, boden, -Z + 0.106, w - 0.24, h - boden - 0.05, C.wand, { licht: true });
  b.at(X - 0.106, 0, 0.05, -Math.PI / 2, () => b.G.rect(0, boden, 0, d - 0.24, h - boden - 0.05, C.wand, { licht: true, k: 0.95 }));
  for (const [x, z] of [[-X + 0.065, Z - 0.065], [X - 0.065, Z - 0.065], [-X + 0.065, -Z + 0.065]]) F.box(x, 0, z, 0.16, h, 0.16, C.hell, { skip: 'tb' });
  // Blende mit der Schrift, vorn und zur Straße
  const blende = 0.5;
  F.box(0, h - 0.02, Z - 0.03, w + 0.08, blende, 0.13, C.tief, { skip: 't' });
  F.box(-X + 0.03, h - 0.02, -0.06, 0.13, blende, d - 0.12, C.tief, { skip: 't' });
  leuchtschrift(b, 'WATER', -1.52, h + 0.08, Z + 0.047, 0.28, C.neon, { dick: 0.09 });
  leuchtschrift(b, 'MASSAGE', 0.62, h + 0.08, Z + 0.047, 0.28, C.neon, { dick: 0.09 });
  b.at(-X - 0.047, 0, 0, -Math.PI / 2, () => leuchtschrift(b, 'MASSAGE', 0, h + 0.08, 0, 0.28, C.neon, { dick: 0.09 }));
  // Decke und Dach
  F.box(0, h - 0.05, 0, w - 0.1, 0.05, d - 0.1, C.hell, { skip: 'tfkrl' });
  // (hinten steht er kaum über: Dort beginnt gleich das nächste Haus)
  b.hip(0, h + blende - 0.04, 0.12, w, d - 0.24, M.dach, C.blau, { t: 0.12, oe: 0.22, part: F });
  if (!near) {
    F.box(MITTE, boden, M.z, LANG, M.liege - boden, M.b, C.hell, { skip: 'b' });
    return maasse();
  }
  // zwei Röhren an der Decke, ein Regal mit gerollten Handtüchern, ein Hocker
  for (const x of [-1.2, 0.9]) L.box(x, h - 0.1, -0.1, 1.3, 0.045, 0.1, C.neon, { flat: true });
  b.at(1.75, 0, -Z + 0.1, 0, () => {
    for (const y of [1.28, 1.72]) {
      F.box(0, y, 0.17, 0.92, 0.04, 0.32, C.holz);
      for (let i = 0; i < 5; i++) F.rod([-0.36 + i * 0.18, y + 0.115, 0.03], [-0.36 + i * 0.18, y + 0.115, 0.31], 0.078, (i + (y > 1.5)) % 2 ? C.folie : C.hell, { seg: 10, caps: true });
    }
  });
  maschine(b);
  return maasse();
}
const maasse = () => ({
  w: M.w, d: M.d, h: M.h + 0.46 + M.dach + 0.1, steht: { breit: M.w, tief: M.d, rand: 0.6 },
  regendach: { halb: M.w / 2 + 0.22, hinten: -M.d / 2 + 0.02, vorn: M.d / 2 + 0.22, h: M.h }, fleck: [M.w + 0.4, M.d + 0.4],
});

/** Das Unterteil: weißer Kasten mit blauer Liege, vorn das Polster für Kinn und Hände, hinten das Pult mit den Knöpfen. */
function maschine(b) {
  const { F, L } = b;
  const { x0, x1, z, liege, boden } = M;
  F.box(MITTE, boden, z, LANG - 0.16, 0.1, M.b - 0.14, PAL.darkMetal, { skip: 'b' });
  F.rbox(MITTE, boden + 0.09, z, LANG, liege - boden - 0.17, M.b, 0.1, C.hell, { seg: 3, bottom: true });
  for (const s of [-1, 1]) F.box(MITTE, boden + 0.3, z + s * (M.b / 2 + 0.002), LANG - 0.24, 0.1, 0.012, C.blau, { skip: s > 0 ? 'k' : 'f' });
  F.rbox(MITTE, liege - 0.1, z, LANG - 0.03, 0.1, M.b - 0.03, 0.06, C.tief, { seg: 2 });
  // Kopfteil: ein Polster auf zwei Streben
  F.rbox(x0 - 0.17, liege - 0.075, z, 0.36, 0.085, 0.62, 0.07, C.blau, { seg: 3, bottom: true });
  for (const s of [-1, 1]) F.rod([x0 + 0.03, liege - 0.22, z + s * 0.17], [x0 - 0.2, liege - 0.07, z + s * 0.17], 0.018, C.chrom, { seg: 7 });
  // Pumpe am Fußende, Schlauch, Pult
  F.rbox(x1 + 0.26, boden, z - 0.06, 0.4, 0.5, 0.5, 0.06, C.blau, { seg: 2 });
  F.cyl(x1 + 0.26, boden + 0.5, z - 0.06, 0.09, 0.09, 0.05, C.chrom, { seg: 12 });
  const schlauch = [[x1 + 0.26, 0.66, z - 0.06], [x1 + 0.3, 0.86, z - 0.1], [x1 + 0.22, 1.0, z - 0.2], [x1 + 0.06, 0.98, z - 0.34], [x1 - 0.06, 0.88, z - 0.4]];
  for (let i = 0; i + 1 < schlauch.length; i++) F.rod(schlauch[i], schlauch[i + 1], 0.028, PAL.ink, { seg: 7 });
  for (const p of schlauch.slice(1, -1)) F.ball(...p, 0.028, PAL.ink, { ws: 7, hs: 5 });
  F.cyl(PULT.x, boden, PULT.z, 0.13, 0.12, 0.03, PAL.darkMetal, { seg: 14 });
  F.cyl(PULT.x, boden + 0.03, PULT.z, 0.03, 0.03, PULT.y - boden - 0.05, C.chrom, { seg: 10 });
  b.xf([PULT.x, PULT.y, PULT.z], [-0.55, Math.PI, 0], 1, () => {
    F.rbox(0, -0.03, 0, 0.36, 0.05, 0.25, 0.03, C.hell, { seg: 2, bottom: true });
    for (const [i, col] of [C.folie, C.neon, C.rot].entries()) L.disc(-0.1 + i * 0.1, 0.022, 0.03, 0.03, col, { seg: 12, up: true });
  });
}
/** Das Pult: Dahinter steht die Mitarbeiterin (sie schaut nach +z). */
export const PULT = { x: 0.32, y: 1.12, z: -0.86 };

// --- Was sich bewegt ---------------------------------------------------------------------------------------------------
/** Ein Halbbogen quer über die Liege: Winkel a von der Mitte oben (0) zu beiden Seiten (±π/2) => [y über der Liege, z ab der Mitte]. */
const bogenPunkt = (a, halb, hoch) => [Math.cos(a) * hoch, Math.sin(a) * halb];

/** Der Deckel, zu: Ursprung am Scharnier (hintere Kante der Liege). farbe: der Streifen darauf, daran erkennt man das andere Gerät. */
export function deckel(b, farbe) {
  const { F } = b;
  const n = 14;
  const [halb, hoch] = [M.b / 2 - 0.01, M.deckel];
  b.at(0, 0, M.b / 2, 0, () => {
    const p = (i, k = 1) => bogenPunkt(-Math.PI / 2 + (i / n) * Math.PI, halb * k, hoch * k);
    const spante = (x, r) => {
      for (let i = 0; i < n; i++) F.rod([x, ...p(i)], [x, ...p(i + 1)], r, C.hell, { seg: 8 });
      for (let i = 1; i < n; i++) F.ball(x, ...p(i), r, C.hell, { ws: 8, hs: 5 });
    };
    for (const x of [M.x0 + 0.03, M.x1 - 0.03]) spante(x, 0.034);
    spante(MITTE, 0.02);
    for (const i of [0, n]) F.rod([M.x0 + 0.03, ...p(i)], [M.x1 - 0.03, ...p(i)], 0.026, C.hell, { seg: 8, caps: true });
    // die hintere Hälfte ist eine Schale, vorn ist er offen: Man sieht hinein
    for (let i = 0; i < 6; i++) {
      const [[y0, z0], [y1, z1], [u0, v0], [u1, v1]] = [p(i, 1.03), p(i + 1, 1.03), p(i, 0.985), p(i + 1, 0.985)];
      const [l, r] = [M.x0 + 0.04, M.x1 - 0.04];
      const col = i === 3 || i === 4 ? farbe : C.hell;
      F.quad([r, y0, z0], [l, y0, z0], [l, y1, z1], [r, y1, z1], col);
      F.quad([l, u0, v0], [r, u0, v0], [r, u1, v1], [l, u1, v1], C.wand);
    }
  });
}

/** Wo die Düsen am Bogen sitzen (Winkel) und wie er über der Liege steht. */
export const DUESEN = [-1.02, -0.68, -0.34, 0, 0.34, 0.68, 1.02];
/** So lang sind sie: Außen am Bogen steht die Folie höher, da sind sie kürzer und bleiben über ihr. */
const duese = (a) => (Math.abs(a) > 1 ? 0.03 : 0.05);
export const BOGEN = { halb: M.b / 2 - 0.085, hoch: M.deckel - 0.075 };

/** Je Düse, wo ihr Strahl beginnt [y, z], und wohin er zielt: zur Mitte des Rückens (Einheitsvektor). */
export const STRAHLEN = DUESEN.map((a) => {
  const von = bogenPunkt(a, BOGEN.halb - duese(a), BOGEN.hoch - duese(a));
  const hin = [0.2 - von[0], -von[1] * 0.8];
  return { von, hin: hin.map((v) => v / Math.hypot(...hin)) };
});

/** Der Bogen mit den Düsen: Ursprung auf der Liege unter seiner Mitte. */
export function duesenbogen(b, farbe) {
  const { F } = b;
  const n = 12;
  const p = (i) => bogenPunkt(-1.38 + (i / n) * 2.76, BOGEN.halb, BOGEN.hoch);
  for (let i = 0; i < n; i++) F.rod([0, ...p(i)], [0, ...p(i + 1)], 0.02, farbe, { seg: 8, caps: i === 0 || i === n - 1 });
  for (let i = 1; i < n; i++) F.ball(0, ...p(i), 0.02, farbe, { ws: 8, hs: 5 });
  for (const [i, a] of DUESEN.entries()) {
    const [y, z] = bogenPunkt(a, BOGEN.halb, BOGEN.hoch);
    F.rod([0, y - 0.004 * Math.cos(a), z - 0.004 * Math.sin(a)], [0, ...STRAHLEN[i].von], 0.015, C.chrom, { seg: 7, caps: true });
  }
  for (const s of [-1, 1]) F.box(0, bogenPunkt(1.38, 1, BOGEN.hoch)[0] - 0.05, s * (BOGEN.halb * Math.sin(1.38) + 0.03), 0.1, 0.06, 0.04, PAL.darkMetal);
}

/**
 * Das Wasser einer Düse in drei Teilen. Wie weit der Strahl reicht, weiß erst xxl/wassermassage.js: Er endet auf der Folie, und die
 * liegt in jedem Bild anders. (Der Eigentümer, 28.12.2026: „Das Wasser bei der Massage sollte übrigens nicht durch die Folie, sondern
 * nur darauf.“) strahl: von (0, 1, 0) gerade hinunter in den Ursprung, einen Meter lang und dort auf seine Länge gestaucht. stark: dick
 * statt dünn, und aus jeder Düse kommen zwei nebeneinander (DOPPELT: so weit vor und hinter ihr).
 */
export const DOPPELT = 0.032;
export function strahl(b, stark) {
  b.W.jet([0, 1, 0], [0, -60, 0], 0, stark ? 0.017 : 0.011, JET, { n: 4, seg: 7, r1: stark ? 0.027 : 0.016, speed: stark ? 5 : 3.4, pulse: 0 });
  // (die Gischt am Ende kommt mit dem Aufprall, sonst stauchte er sie mit)
  b.gischt.length = 0;
}
/** Wo er auftrifft: +y steht senkrecht auf der Folie. Gischt, und das Wasser läuft in Ringen auseinander. */
export function gischt(b, stark) {
  const r = stark ? 0.062 : 0.034;
  b.W.kugel(0, 0.001, 0, r, r * 0.6, JET, { flat: true, kind: 4, flow: [0, 0, 0, stark ? 1 : 0] }, 0);
  for (const ph of stark ? [0, 0.33, 0.66] : [0, 0.5]) b.W.splash(0, 0.006, 0, 0.02, stark ? 0.085 : 0.055, JET, { w: 0.007, T: 0.55, ph });
}
/** Und was davon wegspritzt: +y ist oben, die Folie fällt nach +z ab. steil: Die Tropfen fliegen weiter von ihr weg. */
export function spritzer(b, stark, steil, zufall) {
  const v = steil ? [0, stark ? 1.05 : 0.7, stark ? 0.8 : 0.55] : [0, stark ? 1.3 : 0.8, stark ? 0.2 : 0.1];
  b.W.drops([0, 0.012, 0], v, steil ? -0.05 : 0.008, stark ? 10 : 4, JET, zufall, { size: stark ? 0.015 : 0.011, spread: stark ? 0.2 : 0.14 });
}

/** Parkschild vor der Lücke, unter dem P: jemand liegt, darüber drei Tropfen (platzladen.js parkschild). */
export function massageZeichen(b, y) {
  const { F } = b;
  const weiss = PAL.frame;
  F.extrude([[-0.2, y + 0.05], [0.2, y + 0.05], [0.2, y + 0.085], [-0.2, y + 0.085]], 0.045, 0.062, PAL.signBlue, { caps: 'f' });
  const rumpf = [[-0.1, y + 0.1], [0.19, y + 0.1], [0.19, y + 0.15], [-0.04, y + 0.19], [-0.1, y + 0.17]];
  F.extrude(rumpf, 0.045, 0.062, PAL.signBlue, { caps: 'f' });
  const kreis = (cx, cy, r, spitz) => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const s = Math.cos(a);
    return [cx - Math.sin(a) * r * (s > 0 && spitz ? 1 - 0.75 * s * s : 1), cy + s * r * (s > 0 && spitz ? 1.7 : 1)];
  });
  F.extrude(kreis(-0.155, y + 0.16, 0.043), 0.045, 0.062, PAL.signBlue, { caps: 'f' });
  for (const x of [-0.05, 0.05, 0.15]) F.extrude(kreis(x, y + 0.255, 0.026, true), 0.045, 0.062, mix(PAL.signBlue, weiss, 0.25), { caps: 'f' });
}

/** Meldet den Stand mit prop(name, kind, make, o) im Baukasten der Straße an (platzladen.js). */
export const wassermassage = (prop) => prop('platzMassage', 'market', huelle, { tints: [0xffffff] });

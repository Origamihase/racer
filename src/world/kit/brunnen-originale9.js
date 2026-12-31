// Brunnen nach Fotos der Originale, Teil 9 (Issue 675): Orte, zu denen es bis zum 31.12.2026 kein Foto gab (das † in
// plan/BRUNNEN.md). Was hier steht, ist auf den Fotos zu sehen. Die Links stehen im Plan.
import { CITY, PAL, mix } from './citycore.js';
import { DECKE, FASSADE, HOLZ, LACK, STEIN } from './palette.js';
import { STONE, IRON, SURF, JET } from './brunnen-formen.js';
import { felswand, findling, fels, zufall } from './ortsbild-fels.js';
import { roh } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;

/** Moos: ein flaches Polster an einer Wand, die nach +z schaut, hoch-mal so hoch wie breit. */
const polster = (b, x, y, z, r, col, hoch = 1, tief = 0.45) => b.F.ball(x, y, z, r, col, { laub: true, sy: hoch, sz: tief, ws: b.lod ? 5 : 8, hs: b.lod ? 3 : 5 });
/** Farn oder Moos, das von (x, y, z) an der Wand herabhängt: oben rund, unten in Zacken, r breit und h lang. i: Streuung. */
function behang(b, x, y, z, r, h, col, i, tief = 0.5) {
  const ws = b.lod ? 6 : 10;
  // [Höhe, Weite] je Ring, von den Spitzen bis zum Ansatz
  const ringe = [[-0.7, 0], [-1, 0.5], [-0.62, 0.95], [-0.2, 1], [0.06, 0.7], [0.14, 0]];
  b.F.netz(ws, ringe.length - 1, (k, j) => {
    const [t, w] = ringe[j];
    const a = (k / ws) * 2 * PI;
    const v = zufall(i * 3 + k, j + 1);
    const zacke = j === 1 ? (k % 2 ? 0.75 : 1) - 0.15 * v : 1;
    return [x + sin(a) * r * w * (0.85 + 0.25 * v), y + h * t * zacke, z + cos(a) * r * tief * w * (0.8 + 0.3 * v), (0.66 + 0.4 * ((t + 1) / 1.14)) * (0.84 + 0.3 * v)];
  }, col, { mitte: [x, y - h * 0.4, z - r], kugel: 0.4 });
}

// Brunnen an der Fliegerstraße: Ein langer Steintrog liegt auf zwei Blöcken. Hinter seinem rechten Ende steht eine graublaue
// Gusssäule mit einem Zapfen, ihr Rohr zeigt am Trog entlang. Er läuft am linken Ende über, dort hängt Moos.
function gersfeld(b) {
  const { F } = b;
  const [l, t, y0, y1, dick] = [1.3, 0.45, 0.5, 1.02, 0.14]; // halbe Länge, halbe Tiefe, Unterseite, Rand, Wand
  const wy = y1 - 0.03;
  // die beiden Langseiten, unten nur grob behauen
  const unten = [[-l, 0.02], [-0.98, -0.01], [-0.52, 0.03], [-0.05, 0], [0.42, 0.045], [0.88, 0], [l, 0.03]];
  const seite = [...unten.filter((_, i) => !b.lod || i % 2 === 0).map(([x, y]) => [x, y0 + y]), [l, y1], [-l, y1 - 0.012]];
  for (const k of [-1, 1]) {
    const z = k * (t - dick / 2);
    F.extrude(seite, z - dick / 2, z + dick / 2, STONE);
    F.box(k * (l - dick / 2), y0 + 0.02, 0, dick, y1 - y0 - 0.02, 2 * (t - dick), STONE, { k: k < 0 ? 0.86 : 0.97, bottom: true });
  }
  F.box(0, y0 + 0.05, 0, 2 * (l - dick), 0.2, 2 * (t - dick), STONE, { k: 0.8, bottom: true });
  b.W.poolRect(0, wy, 0, 2 * (l - dick) - 0.02, 2 * (t - dick) - 0.02, SURF, { c: [0.86, 0] });
  // die Blöcke: links zwei Lagen, unten nass, rechts ein Block auf einer rötlichen Platte
  const nass = mix(STEIN.bruch, HOLZ.eiche, 0.45);
  F.rbox(-0.86, 0.3, 0, 0.66, 0.225, 0.76, 0.04, STONE, { k: 0.93 });
  roh(b, () => F.rbox(-0.88, 0.09, 0.02, 0.7, 0.215, 0.8, 0.05, nass));
  F.rbox(0.8, 0.22, 0, 0.7, 0.305, 0.78, 0.04, STONE, { k: 0.9 });
  roh(b, () => F.rbox(0.79, 0.09, 0, 0.76, 0.135, 0.82, 0.03, mix(STEIN.rotsand, STEIN.bruch, 0.4)));

  roh(b, () => {
    // das weiße Schildchen vorn links
    if (!b.lod) F.box(-1.06, 0.86, t + 0.005, 0.12, 0.08, 0.014, PAL.chalk, { bottom: true });
    // die Säule: unten geriefelt, oben glatt, darauf Kapitell und Zapfen
    const guss = mix(FASSADE.schiefer, HOLZ.blau, 0.6);
    const sx = l + 0.17;
    F.lathe(sx, 0, 0, [[0.15, 0.09], [0.15, 0.17], [0.116, 0.2], [0.116, 1.38]], guss, { seg: b.lod ? 8 : 16, facet: true, ks: [0.8, 0.95, 0.9, 1] });
    F.lathe(sx, 0, 0, [[0.116, 1.38], [0.14, 1.4], [0.14, 1.45], [0.1, 1.48], [0.094, 2.36], [0.115, 2.38], [0.115, 2.42], [0.102, 2.44], [0.102, 2.54], [0.15, 2.58], [0.15, 2.63], [0.066, 2.7], [0.055, 2.76], [0.086, 2.79], [0.05, 2.83]], guss, { seg: b.lod ? 8 : 16, crease: 0.5 });
    F.lathe(sx, 2.82, 0, [[0.05, 0], [0.085, 0.06], [0.092, 0.13], [0.066, 0.22], [0.012, 0.28]], guss, { seg: b.lod ? 6 : 10, facet: true, ks: [0.8, 0.95, 1.05, 1, 1.1] });
    // das Rohr: Rosette, gerader Arm, vorn der Auslauf nach unten
    const [ry, ex] = [1.74, sx - 0.52];
    F.rod([sx - 0.07, ry, 0], [sx - 0.13, ry, 0], 0.075, guss, { seg: 10, caps: true });
    F.rod([sx - 0.1, ry, 0], [ex, ry, 0], 0.04, guss, { r1: 0.046, seg: 10, caps: true });
    F.rod([ex, ry + 0.055, 0], [ex, ry - 0.11, 0], 0.058, guss, { r1: 0.05, seg: 10, caps: true });
    const hit = b.W.jet([ex, ry - 0.115, 0], [-0.1, -0.2, 0], wy, 0.026, JET, { n: b.lod ? 3 : 7, seg: b.lod ? 3 : 6 });
    for (const ph of [0, 0.5]) b.W.splash(hit[0], wy + 0.012, 0, 0.05, 0.36, SURF, { T: 1.3, ph });
  });

  // der Überlauf in der Mitte des linken Endes: ein dünner Film durch das Moos, darunter fällt das Wasser frei in die Pfütze
  b.at(-l, 0, 0, -PI / 2, () => {
    b.W.poolRect(0, y1 + 0.012, -dick / 2 + 0.01, 0.2, dick + 0.06, SURF, { offen: true, rings: 0 });
    const tief = 0.5;
    b.xf([0, tief + (y1 - tief) / 2, 0.045], [PI / 2, 0, 0], 1, () => b.W.poolRect(0, 0, 0, 0.2, y1 - tief + 0.02, SURF, { c: [0, tief - y1], rings: 0.9, offen: true }));
    // (zwei Fäden und keine Strahlen: Gezählt wird im Spiel nur, was aus dem Rohr kommt)
    for (const x of [-0.055, 0.05]) b.xf([x, 0.112 + (tief - 0.112) / 2, 0.06], [PI / 2, 0, 0], 1, () => b.W.poolRect(0, 0, 0, 0.05, tief - 0.1, JET, { c: [0, -0.4], rings: 0.9, offen: true }));
    b.W.pool(0, 0.112, 0.13, 0.3, SURF, { seg: b.lod ? 10 : 20, sx: 1.25, sz: 0.8, hit: 0.1 });
    b.beiwerk(() => roh(b, () => {
      const [hell, dunkel] = [mix(PAL.crown[3], PAL.field[2], 0.15), mix(PAL.crown[2], PAL.earth, 0.12)];
      for (const k of [-1, 1]) polster(b, k * 0.17, y1, -0.04, 0.12, hell, 0.4, 0.9);
      for (const [i, [x, y, r, h, c]] of [[-0.2, 1.01, 0.1, 0.42, dunkel], [0.2, 1.0, 0.1, 0.46, hell], [-0.13, 0.98, 0.09, 0.3, hell], [0.15, 0.8, 0.1, 0.36, dunkel], [-0.17, 0.78, 0.1, 0.38, hell], [0.11, 0.68, 0.07, 0.26, hell], [-0.11, 0.6, 0.07, 0.2, dunkel]].entries()) behang(b, x, y, 0.01, r, h, c, i, 0.6);
    }));
  });
  return [wy, 3.1];
}

// Font dels Estudiants: eine Felswand in Ocker, unten voller Farn. Das Rohr sitzt knapp über dem Boden in einem kleinen
// Felsbuckel, davor steht das Wasser flach zwischen zwei gemauerten Bänken. Am Fels hängt ein rostbraunes Schild.
function borrassa(b) {
  const { F } = b;
  const wy = 0.15;
  const licht = mix(STEIN.gelbsand, LACK.ocker, 0.35);
  const ocker = [licht, mix(licht, HOLZ.honig, 0.35), mix(licht, STEIN.kalk, 0.4), mix(licht, STEIN.bruch, 0.35)];
  const erde = mix(PAL.earth, HOLZ.grau, 0.45);
  roh(b, () => {
    // der Waldboden, in der Mitte dunkel vom Wasser
    F.lathe(0, 0, 0, [[2.62, 0.09], [2.5, 0.125], [0.02, 0.13]], erde, { seg: b.lod ? 14 : 30, ks: [0.8, 0.95, 0.9] });
    // der Fels: oben hängt er über, unten springt er zurück
    const breit = b.lod ? [[-2.3, 1.9], [-1.5, 2.85], [-0.5, 3.05], [0.6, 3.25], [1.6, 2.75], [2.3, 1.8]]
      : [[-2.36, 1.75], [-2.0, 2.5], [-1.5, 2.95], [-0.95, 2.85], [-0.4, 3.1], [0.15, 3.3], [0.7, 3.2], [1.2, 2.75], [1.7, 2.8], [2.1, 2.2], [2.38, 1.5]];
    const reihen = [[0, -1.06], [0.16, -1.1], [0.34, -1.06], [0.52, -0.98], [0.7, -0.9], [0.86, -0.92], [0.97, -1.12], [1, -1.4], [0.7, -1.95], [0, -2.1]];
    felswand(b, {
      spalten: breit, reihen: b.lod ? reihen.filter((_, i) => i % 2 === 0 || i === 9) : reihen, zacken: 0.16, ruhig: () => false,
      farbe: (i, j) => ocker[Math.floor(zufall(i + 3, j + 11) * 4)],
    });
    // das Rohr im Felsbuckel, das Wasser läuft in die flache Rinne
    findling(b, [0.12, 0.22, -0.98], 0.27, ocker[3], 2);
    findling(b, [0.45, 0.16, -0.92], 0.2, ocker[1], 5);
    F.rod([0.12, 0.42, -0.92], [0.12, 0.4, -0.6], 0.045, IRON, { seg: 8, caps: true });
    const hit = b.W.jet([0.12, 0.395, -0.58], [0, 0, 0.55], wy, 0.034, JET, { n: b.lod ? 3 : 7, seg: b.lod ? 3 : 6 });
    for (const ph of [0, 0.5]) b.W.splash(hit[0], wy + 0.012, hit[2], 0.05, 0.4, SURF, { T: 1.3, ph });
    // die Rinne: eine flache Lache, die nach vorn schmaler wird [x, z]
    const ufer = [[-0.72, -0.62], [-0.3, -0.74], [0.3, -0.72], [0.62, -0.5], [0.74, 0.05], [0.66, 0.6], [0.5, 1.15], [0.44, 1.75], [0.2, 2.16], [-0.12, 2.2], [-0.36, 1.8], [-0.44, 1.2], [-0.74, 0.65], [-0.86, 0.02]];
    const n = ufer.length;
    const grund = mix(erde, HOLZ.schwarz, 0.45); // dunkler Schlamm rundum, zwischen Boden und Wasser
    F.poly([...ufer].reverse().map(([x, z]) => [x * 1.16, 0.138, 0.55 + (z - 0.55) * 1.08]), grund);
    b.W.poolNetz(0, wy, 0, [...ufer.map(([x, z]) => [x, z, 0]), [-0.05, 0.1, 0.62], [0.05, 1.3, 0.42]],
      ufer.flatMap((_, i) => {
        const q = (i + 1) % n;
        const mitte = (k) => (ufer[k][1] > 0.9 ? n + 1 : n);
        return mitte(i) === mitte(q) ? [q, i, mitte(i)] : [q, i, mitte(i), q, mitte(i), mitte(q)];
      }), 0.62, SURF, { c: [hit[0], hit[2]], rings: 0.8 });
    // zwei gemauerte Bänke, oben Platten in Rotbraun, der Putz ist grün gefleckt
    for (const k of [-1, 1]) b.at(k * 1.2, 0, -0.98, k * 0.36, () => {
      const [h, lang] = k < 0 ? [0.52, 2.3] : [0.42, 1.9];
      const putz = mix(FASSADE.kalk, k < 0 ? DECKE.gras : HOLZ.eiche, k < 0 ? 0.16 : 0.3);
      F.box(0, 0.09, lang / 2, 0.46, h - 0.16, lang, putz);
      F.rbox(0, h - 0.07, lang / 2, 0.56, 0.08, lang + 0.08, 0.02, mix(STEIN.tuff, HOLZ.stamm, 0.4), { bottom: true });
    });
    // das Schild: rostbraunes Blech mit drei Zeilen
    b.xf([0.42, 1.98, -0.83], [0.02, 0.03, 0], 1, () => {
      F.box(0, 0, 0, 0.52, 0.36, 0.03, mix(PAL.rust, HOLZ.schwarz, 0.68), { bottom: true });
      if (!b.lod) for (const [y, w, h] of [[0.27, 0.3, 0.022], [0.17, 0.42, 0.05], [0.07, 0.38, 0.018]]) F.box(0, y, 0.017, w, h, 0.006, mix(STEIN.tuff, HOLZ.schwarz, 0.25), { bottom: true });
    });
  });
  // der Farn: ein Gürtel aus Büscheln über dem Rohr, dazwischen braune Wurzeln
  b.beiwerk(() => roh(b, () => {
    const wurzel = mix(HOLZ.dunkel, PAL.earth, 0.35);
    const farn = [mix(PAL.crown[3], PAL.patina, 0.22), mix(PAL.crown[3], PAL.birkenlaub[1], 0.4), mix(PAL.crown[1], PAL.patina, 0.25)];
    for (let i = 0; i < (b.lod ? 4 : 7); i++) {
      const x = -1.6 + (3.2 * (i + 0.5)) / (b.lod ? 4 : 7);
      polster(b, x, 0.98 + 0.1 * zufall(i, 1), -1.06, b.lod ? 0.52 : 0.4, wurzel, 1.45, 0.36);
    }
    const zahl = b.lod ? 13 : 34;
    for (let i = 0; i < zahl; i++) {
      // von links nach rechts gestreut, jeder dritte höher; über dem Rohr bleibt der Fels frei
      const x = -1.85 + (3.7 * (i + 0.2 + 0.6 * zufall(i, 3))) / zahl;
      const y = 0.95 + 0.33 * (i % 3) + 0.3 * (zufall(i, 4) - 0.5);
      const h = 0.34 + 0.3 * zufall(i, 9);
      if (y - h < 0.62 && x > -0.22 && x < 0.62) continue;
      behang(b, x, y, -0.92 + 0.08 * (zufall(i, 2) - 0.5), (b.lod ? 0.26 : 0.15) + 0.11 * zufall(i, 6), h, farn[Math.floor(zufall(i, 5) * 3)], i, 0.55);
    }
    // Schopf aus langen Halmen links am Fels und rechts neben der Lache
    for (const [x, y, z, s, dreh] of [[-1.72, 1.2, -0.92, 1, 0.3], [1.0, 0.12, 0.1, 0.72, 0], [-0.95, 0.12, 1.9, 0.8, 0.6]]) b.xf([x, y, z], [0, dreh, 0], s, () => {
      const halme = b.lod ? 6 : 12;
      for (let i = 0; i < halme; i++) {
        const a = (i / halme) * 2 * PI;
        const w = (i % 2 ? 0.5 : 0.24) + 0.14 * zufall(i, 7);
        F.rod([0, 0, 0], [sin(a) * w, 0.3 + 0.3 * zufall(i, 8) + (i % 2 ? 0 : 0.14), cos(a) * w], 0.024, farn[1], { seg: 3, r1: 0.004 });
      }
    });
    // Efeu hängt flach über die Kante
    for (const [i, [x, y, r, h]] of [[-1.85, 2.5, 0.3, 0.75], [-1.45, 2.92, 0.34, 1.15], [-1.02, 2.86, 0.27, 0.6], [1.3, 2.74, 0.26, 0.55], [1.66, 2.76, 0.33, 1.05], [2.02, 2.3, 0.26, 0.7]].entries()) behang(b, x, y, -1.02, r, h, i % 2 ? PAL.crown[0] : PAL.crown[2], i + 40, 0.5);
  }));
  return [wy, 3.3, true];
}

export const ORIGINALE9 = { Gersfeld: gersfeld, 'Borrassà': borrassa };

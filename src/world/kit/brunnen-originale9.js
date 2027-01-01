// Brunnen nach Fotos der Originale, Teil 9 (Issue 675): Orte, zu denen es bis zum 31.12.2026 kein Foto gab (das † in
// plan/BRUNNEN.md). Was hier steht, ist auf den Fotos zu sehen. Die Links stehen im Plan.
import { BRUCHSTEIN, WIESE } from '../../curve.js';
import { CITY, PAL, mix } from './citycore.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, STEIN } from './palette.js';
import { STONE, IRON, SURF, JET } from './brunnen-formen.js';
import { felswand, findling, zufall } from './ortsbild-fels.js';
import { roh, seiten } from './brunnen-original-teile.js';
import { blossom } from './parts.js';

const { PI, sin, cos } = Math;
const PFLASTER = mix(STEIN.granit, STEIN.schiefer, 0.6);
const WASCHBETON = mix(STEIN.granit, STEIN.bruch, 0.5);

/** Moos: ein flaches Polster an einer Wand, die nach +z schaut, hoch-mal so hoch wie breit. */
const polster = (b, x, y, z, r, col, hoch = 1, tief = 0.45) => b.F.ball(x, y, z, r, col, { laub: PAL.crown.includes(col), sy: hoch, sz: tief, ws: b.lod ? 5 : 8, hs: b.lod ? 3 : 5 });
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
      const [hell, dunkel] = [PAL.crown[3], mix(PAL.crown[2], PAL.earth, 0.12)];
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
    const breit = b.lod ? [[-2.3, 1.9], [-1.5, 2.85], [-0.5, 3.05], [0.6, 3.25], [1.6, 2.75], [2.1, 1.8]]
      : [[-2.36, 1.75], [-2.0, 2.5], [-1.5, 2.95], [-0.95, 2.85], [-0.4, 3.1], [0.15, 3.3], [0.7, 3.2], [1.2, 2.75], [1.7, 2.8], [2.0, 2.2], [2.12, 1.5]];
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
    b.W.poolNetz(0, wy, 0, [...ufer.map(([x, z]) => [x, z, 0]), [-0.05, 0.1, 0.77], [0.04, 0.9, 0.51], [0.04, 1.8, 0.32]],
      ufer.flatMap((_, i) => {
        const q = (i + 1) % n;
        const mitte = (k) => n + (ufer[k][1] > 0.9) + (ufer[k][1] > 1.3);
        return mitte(i) === mitte(q) ? [q, i, mitte(i)] : [q, i, mitte(i), q, mitte(i), mitte(q)];
      }), 0.77, SURF, { c: [hit[0], hit[2]], rings: 0.8 });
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

/** Dunkler Basalt als Bruchstein mit Fugen. */
const BASALT = mix(STEIN.schiefer, PAL.darkMetal, 0.62);
const basaltmauer = (b, fn) => b.mauerwerk([BASALT], fn, BRUCHSTEIN);
/** Mauerring aus dem Profil [r, y] (ein geschlossener Umriss) zwischen den Winkeln a0 und a1, beide Enden zu. */
function mauerring(b, prof, col, a0, a1, o = {}) {
  b.F.lathe(0, 0, 0, [...prof, prof[0]], col, { seg: b.lod ? 10 : 26, a0, a1, top: false, crease: 0.3, ...o });
  for (const a of [a0, a1]) b.F.poly(prof.map(([r, y]) => [r * sin(a), y, r * cos(a)]), col, { beide: true, k: o.k });
}

// Vor dem Rathaus: Stufen aus blauen Kacheln führen als Achteck nach innen hinab, früher lief Wasser über sie. In der Mitte
// steht eine hohe rostrote Stahlsäule aus zwei Hälften, zwischen ihnen ist sie offen. Im Spiel ist sie kürzer als die 15 m.
function inglewood(b) {
  const { F, W } = b;
  const wy = 0.16;
  const n = 6;
  const [ra, ri, ya] = [3.95, 1.05, 0.66];
  const [dr, dy] = [(ra - ri) / n, (ya - 0.14) / n];
  const acht = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + 2 * PI };
  const kachel = mix(LACK.kornblume, SURF, 0.3);
  const tief = mix(kachel, HOLZ.blau, 0.5);
  roh(b, () => {
    // außen Beton, innen die Stufen: Setzstufe und Trittfläche im Wechsel
    F.lathe(0, 0, 0, [[ra + 0.16, 0.09], [ra + 0.16, ya + 0.04], [ra, ya + 0.04], [ra, ya]], PAL.concrete, { ...acht, top: false, ks: [0.8, 1, 1, 0.9] });
    // (jede Trittfläche liegt unter ihrem Rand: erst hinab, dann nach innen)
    const P = [[ra, ya]];
    const C = [];
    for (let i = 0; i < n; i++) {
      P.push([ra - i * dr, ya - (i + 1) * dy], [ra - (i + 1) * dr, ya - (i + 1) * dy]);
      C.push(tief, kachel);
    }
    P.push([0.02, ya - n * dy]);
    C.push(kachel);
    F.lathe(0, 0, 0, P, C, { ...acht, top: false });
    // das Wasser: dünn auf jeder Stufe, an den acht Seiten fällt es zur nächsten
    for (let i = 0; i < n; i++) {
      const y = ya - (i + 1) * dy + 0.022;
      const [r1, r0] = [ra - i * dr - 0.04, i === n - 1 ? 0 : ra - (i + 1) * dr + 0.005];
      if (i === n - 1) W.pool(0, y, 0, r1, SURF, { seg: 8, a0: PI / 8, hit: 0.8 });
      else W.pool(0, y, 0, r1, SURF, { seg: 8, a0: PI / 8, r0, rings: 0.4 });
      if (i && !b.lod) seiten(b, 8, ra - i * dr, (s, breit) => {
        // (er endet unter der Kante: Zugefroren sähe man sonst von außen seinen Rücken)
        const hoch = dy - 0.03;
        b.xf([0, y + hoch / 2, -0.012], [-PI / 2, 0, PI], 1, () => W.poolRect(0, 0, 0, breit * 0.72, hoch, SURF, { offen: true, rings: 0.6 }));
      });
    }
    // die Säule auf ihrem blauen Sockel, davor ein kleiner Block
    const y0 = ya - n * dy;
    F.box(0, y0, 0, 0.92, 0.34, 0.86, kachel);
    F.box(0, y0, 0.72, 0.34, 0.24, 0.3, mix(kachel, PAL.chalk, 0.3));
    const rost = mix(PAL.rust, HOLZ.dunkel, 0.62);
    const innen = mix(rost, HOLZ.schwarz, 0.45);
    const [fuss, oben] = [y0 + 0.34, 7.2]; // (gut halb so hoch wie in echt: Höher fehlt beim Ruf die Spitze im Bild)
    for (const k of [-1, 1]) {
      F.box(k * 0.34, fuss, 0, 0.14, oben - fuss, 0.76, rost);
      F.box(k * 0.22, fuss, 0, 0.1, oben - fuss - 0.25, 0.6, rost, { k: 0.8 });
      F.box(k * 0.125, fuss, 0, 0.09, oben - fuss - 0.5, 0.44, innen);
    }
    // unten sind die Hälften mit Querstegen verbunden
    for (let i = 0; i < 5; i++) F.box(0, fuss + i * 0.3, 0, 0.16, 0.2, 0.4 - i * 0.05, rost, { k: 0.75, bottom: true });
  });
  return [wy, 7.2];
}

// Vor der Jakobuskirche: eine schlanke dunkelgraue Pumpe aus Gusseisen mit einer runden Schale um den Schaft. Dahinter eine
// halbrunde Mauer aus Bruchstein mit Holzbank und rotbrauner Lehne, rechts ein Blumenkasten aus Rundhölzern.
function langgoens(b) {
  const { F } = b;
  const wy = 0.79;
  const guss = mix(PAL.darkMetal, CITY.ink, 0.35);
  const auf = 1.36; // so weit ist die Mauer nach vorn offen
  roh(b, () => {
    F.lathe(0, 0, 0, [[1.5, 0.09], [1.46, 0.115], [0.02, 0.12]], mix(PAL.cobble, PAL.darkMetal, 0.5), { seg: b.lod ? 12 : 28 });
    F.box(0.52, 0.11, 0.62, 0.62, 0.025, 0.4, mix(PAL.rust, HOLZ.dunkel, 0.65));
    const stein = mix(STEIN.feldstein, FASSADE.kalk, 0.45);
    b.mauerwerk([stein], () => mauerring(b, [[1.82, 0.09], [1.82, 1.22], [1.5, 1.22], [1.5, 0.09]], stein, auf, 2 * PI - auf), BRUCHSTEIN);
    mauerring(b, [[1.85, 1.22], [1.85, 1.33], [1.46, 1.33], [1.46, 1.22]], mix(STEIN.bruch, DECKE.gras, 0.2), auf, 2 * PI - auf);
    // Bank und Lehne laufen an der Mauer entlang, die Bank steht auf Winkeln aus Stahl
    const [e0, e1] = [auf + 0.1, 2 * PI - auf - 0.1];
    mauerring(b, [[1.49, 0.5], [1.49, 0.57], [1.1, 0.57], [1.1, 0.5]], mix(HOLZ.grau, HOLZ.teer, 0.35), e0, e1);
    mauerring(b, [[1.505, 0.86], [1.505, 1.02], [1.44, 1.02], [1.44, 0.86]], mix(HOLZ.ochsenblut, HOLZ.dunkel, 0.45), e0, e1);
    for (const a of [e0 + 0.06, PI - 0.55, PI + 0.55, e1 - 0.06]) F.rod([1.48 * sin(a), 0.2, 1.48 * cos(a)], [1.16 * sin(a), 0.5, 1.16 * cos(a)], 0.022, PAL.steel, { seg: 6 });
  });
  // die Pumpe
  b.at(-0.12, 0, 0.42, 0, () => roh(b, () => {
    const seg = b.lod ? 8 : 16;
    F.lathe(0, 0, 0, [[0.17, 0.11], [0.17, 0.17], [0.125, 0.2], [0.115, 0.42], [0.145, 0.45], [0.145, 0.5], [0.11, 0.53], [0.11, 0.62], [0.2, 0.69], [0.37, 0.78], [0.39, 0.83], [0.34, 0.83], [0.3, 0.77], [0.1, 0.76]], guss, { seg, top: false, crease: 0.5, ks: [0.8, 0.9, 0.9, 0.95, 1, 1.05, 0.95, 0.95, 0.9, 1, 1.1, 1.05, 0.8, 0.75] });
    F.lathe(0, 0, 0, [[0.115, 0.76], [0.115, 0.92], [0.14, 0.94], [0.14, 0.99], [0.1, 1.02], [0.094, 1.24], [0.125, 1.26], [0.125, 1.31], [0.095, 1.34], [0.09, 1.5], [0.13, 1.53], [0.13, 1.6], [0.07, 1.66], [0.04, 1.7]], guss, { seg, crease: 0.5 });
    // oben der kurze Hebel, vorn der Auslauf
    F.rod([-0.05, 1.67, 0], [0.24, 1.82, 0], 0.032, guss, { seg: 8, caps: true });
    F.ball(0.25, 1.825, 0, 0.045, guss, { ws: 8, hs: 5 });
    F.rod([0, 1.25, 0.07], [0, 1.22, 0.21], 0.04, guss, { seg: 8, caps: true });
    F.rod([0, 1.25, 0.21], [0, 1.16, 0.215], 0.042, guss, { seg: 8, caps: true });
    b.W.pool(0, wy, 0, 0.32, SURF, { r0: 0.11, seg: b.lod ? 10 : 20 });
    const hit = b.W.jet([0, 1.155, 0.215], [0, -0.2, 0.05], wy, 0.034, JET, { n: b.lod ? 3 : 6, seg: b.lod ? 3 : 6 });
    b.W.splash(hit[0], wy + 0.012, hit[2], 0.04, 0.16, SURF, { T: 1.3 });
  }));
  b.beiwerk(() => b.at(1.3, 0, 0.86, 0, () => {
    // der Blumenkasten aus Rundhölzern
    roh(b, () => {
      for (let i = 0; i < 3; i++) for (const k of [-1, 1]) {
        F.rod([-0.23, 0.16 + i * 0.13, k * 0.17], [0.23, 0.16 + i * 0.13, k * 0.17], 0.065, HOLZ.eiche, { seg: 6, caps: true });
        if (i < 2) F.rod([k * 0.17, 0.225 + i * 0.13, -0.22], [k * 0.17, 0.225 + i * 0.13, 0.22], 0.055, HOLZ.eiche, { seg: 6, caps: true });
      }
    });
    for (let i = 0; i < 6; i++) blossom(b, -0.16 + (i % 3) * 0.16, 0.56 + 0.03 * (i % 2), -0.07 + 0.15 * Math.floor(i / 3), 0.09, i < 3 ? PAL.gold : 0xb84a96);
  }));
  return [wy, 1.87];
}

// Burgplatz (erschlossen aus Lage und Kurbel, siehe plan/BRUNNEN.md): ein niedriges Häuschen aus Basalt, die Tür rund und aus
// Eichenbrettern in einem Bogen aus Ziegeln, daran Bänder und eine Kurbel. Es lehnt an einer Rundmauer mit einem Steinkreuz.
function nuerburg(b) {
  const { F } = b;
  const ton = [1, 2, 3].map((i) => mix(BACKSTEINE.backstein[i], STEIN.bruch, 0.3)); // verwitterter Ziegel
  const ziegel = ton[1];
  const [zv, zh] = [0.78, -0.35]; // Vorder- und Rückseite des Häuschens
  const [tb, kampf, ty] = [0.58, 1.18, 0.42]; // halbe Türbreite, Kämpferhöhe, Schwelle
  const bogen = (r, m, y = kampf) => Array.from({ length: m + 1 }, (_, i) => [r * cos((i * PI) / m), y + r * sin((i * PI) / m)]);
  roh(b, () => {
    basaltmauer(b, () => {
      // Häuschen: oben im Bogen gemauert
      const m = b.lod ? 6 : 12;
      F.extrude([[-1.08, 0.09], [1.08, 0.09], ...bogen(1.0, m).map(([x, y]) => [x * 1.06, y + 0.06])], zh, zv, BASALT);
      // die Rundmauer dahinter, sie ist mit Erde gefüllt
      b.at(0, 0, -0.55, 0, () => mauerring(b, [[1.72, 0.09], [1.72, 1.42], [1.4, 1.42], [1.4, 1.0]], BASALT, 0.72, 2 * PI - 0.72));
    });
    b.at(0, 0, -0.55, 0, () => mauerring(b, [[1.74, 1.42], [1.72, 1.5], [1.42, 1.5], [1.4, 1.42]], mix(STEIN.bruch, FASSADE.kalk, 0.4), 0.72, 2 * PI - 0.72));
    b.at(0, 0, -0.55, 0, () => b.organisch(() => F.lathe(0, 0, 0, [[1.44, 1.3], [0.9, 1.42], [0.02, 1.46]], PAL.grass[1], { seg: b.lod ? 8 : 16, a0: 0.72, a1: 2 * PI - 0.72 }), WIESE));
    // Pfosten und Bogen aus Ziegeln
    const steine = b.lod ? 7 : 13;
    for (let i = 0; i < steine; i++) {
      const [a0, a1] = [i, i + 1].map((k) => (k * PI) / steine);
      const p = [[tb, a0 + 0.012], [tb + 0.24, a0 + 0.012], [tb + 0.24, a1 - 0.012], [tb, a1 - 0.012]].map(([r, a]) => [r * cos(a), kampf + r * sin(a)]);
      F.extrude(p, zv - 0.05, zv + 0.035, ton[i % 3]);
    }
    b.mauerwerk([ziegel], () => {
      for (const k of [-1, 1]) F.box(k * (tb + 0.15), ty - 0.02, zv - 0.01, 0.3, kampf - ty + 0.02, 0.09, ziegel, { bottom: true });
      F.box(0, 0.14, zv - 0.01, 2 * tb, 0.24, 0.07, ziegel);
    });
    // die Tür: Bretter bis unter den Bogen, dahinter ist es dunkel
    F.box(0, ty - 0.04, zv - 0.02, 2 * tb, 0.06, 0.05, PAL.ink);
    const bretter = b.lod ? 4 : 8;
    for (let i = 0; i < bretter; i++) {
      const [x0, x1] = [i, i + 1].map((k) => -tb + 0.02 + ((2 * tb - 0.04) * k) / bretter);
      const h = (x) => kampf + Math.sqrt(Math.max(0, (tb - 0.015) ** 2 - x * x));
      F.extrude([[x0 + 0.004, ty + 0.03], [x1 - 0.004, ty + 0.03], [x1 - 0.004, h(x1)], [(x0 + x1) / 2, h((x0 + x1) / 2)], [x0 + 0.004, h(x0)]], zv - 0.03, zv + 0.045, [mix(HOLZ.grau, HOLZ.hell, 0.45), mix(HOLZ.grau, HOLZ.hell, 0.7), mix(HOLZ.grau, HOLZ.honig, 0.6)][i % 3]);
    }
    // links zwei Bänder mit Haken, rechts der Riegel, darüber die Kurbel mit der herabhängenden Stange
    const z = zv + 0.055;
    const eisen = mix(PAL.darkMetal, CITY.ink, 0.5);
    for (const y of [ty + 0.32, ty + 1.02]) {
      F.box(-tb + 0.19, y, z, 0.4, 0.035, 0.02, eisen, { bottom: true });
      if (!b.lod) for (const s of [-1, 1]) b.xf([-tb + 0.2, y + 0.018 + s * 0.075, z], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.06, 0.014, eisen, { seg: 9, a0: s > 0 ? -0.6 : -1.2, a1: s > 0 ? 4.2 : 3.6 }));
    }
    F.box(tb - 0.05, ty + 0.55, z, 0.16, 0.05, 0.03, eisen, { bottom: true });
    F.rod([0.26, ty + 0.98, z - 0.01], [0.26, ty + 0.98, z + 0.13], 0.03, eisen, { seg: 8, caps: true });
    F.rod([0.26, ty + 0.98, z + 0.12], [0.36, ty + 0.76, z + 0.12], 0.018, eisen, { seg: 6, caps: true });
    F.rod([0.36, ty + 0.76, z + 0.11], [0.36, ty + 0.76, z + 0.25], 0.024, HOLZ.eiche, { seg: 6, caps: true });
    F.rod([0.26, ty + 0.96, z + 0.05], [0.33, 0.24, z + 0.07], 0.012, eisen, { seg: 5 });
    // davor eine runde Trittstufe aus Beton
    F.lathe(0, 0, zv, [[1.12, 0.09], [1.12, 0.2], [1.08, 0.23]], PAL.concrete, { seg: b.lod ? 6 : 14, a0: -PI / 2, a1: PI / 2, sz: 0.5 });
    // das Steinkreuz auf der Rundmauer
    b.at(1.3, 1.4, -0.75, -0.2, () => {
      const kreuz = STEIN.bruch;
      F.box(0, 0, 0, 0.24, 0.98, 0.17, kreuz);
      F.box(0, 0.56, 0, 0.66, 0.2, 0.15, kreuz, { bottom: true });
    });
  });
  // Das Wasser steht im Häuschen hinter der Tür
  b.W.pool(0, 0.3, 0.2, 0.4, SURF, { seg: 12 });
  return [0.3, 2.4, true];
}

// Brunnenkammer in Grüningen: eine Quelle in einer Kammer aus Basalt. Vorn ein Bogen aus hellen Steinen, oben Gras, davor zwei
// niedrige Mauern und ein Absatz. In echt liegt sie halb in der Erde, im Spiel steht der Boden der Kammer auf dem Pflaster.
function grueningen(b) {
  const { F } = b;
  const wy = 0.24;
  const [w, h, zv, zh] = [2.15, 1.95, -0.35, -2.05]; // halbe Breite, Höhe, Vorder- und Rückseite
  const [r, kampf, seg] = [0.98, 0.62, b.lod ? 6 : 11];
  const kante = (rr) => Array.from({ length: seg + 1 }, (_, i) => [rr * cos((i * PI) / seg), kampf + rr * sin((i * PI) / seg)]);
  const hell = mix(STEIN.granit, FASSADE.kiesel, 0.5);
  roh(b, () => {
    basaltmauer(b, () => {
      // die Stirnwand mit dem Bogen darin
      const oeffnung = kante(r + 0.3);
      F.extrude([[-w, 0.09], [-(r + 0.3), 0.09], ...[...oeffnung].reverse(), [r + 0.3, 0.09], [w, 0.09], [w, h], [-w, h]], zv - 0.36, zv, BASALT);
      // die Kammer: Rückwand und zwei Seiten, innen dunkler
      F.box(0, 0.09, zh + 0.1, 2 * r + 0.1, h - 0.15, 0.2, BASALT, { k: 0.62 });
      for (const k of [-1, 1]) F.box(k * (r + 0.12), 0.09, (zv - 0.36 + zh) / 2, 0.24, h - 0.15, zv - 0.36 - zh, BASALT, { k: 0.66 });
      // die beiden niedrigen Mauern vor dem Eingang
      for (const k of [-1, 1]) b.at(k * (r + 0.14), 0, zv, k * 0.12, () => F.box(0, 0.09, 0.75, 0.3, k < 0 ? 0.3 : 0.4, 1.5, BASALT));
    });
    // Decksteine auf den Mauern und der Absatz vorn
    for (const k of [-1, 1]) b.at(k * (r + 0.14), 0, zv, k * 0.12, () => F.rbox(0, k < 0 ? 0.39 : 0.49, 0.77, 0.4, 0.08, 1.58, 0.03, STEIN.granit, { bottom: true }));
    F.rbox(0, 0.09, zv + 1.5, 2 * r + 0.3, 0.24, 0.3, 0.03, STEIN.granit);
    // zwischen Absatz und Wasser liegen zwei Stufen aus Platten
    F.box(0, 0.09, zv + 1.2, 2 * r + 0.1, 0.2, 0.32, STEIN.schiefer);
    F.box(0, 0.09, zv + 0.94, 2 * r + 0.1, 0.165, 0.22, STEIN.bruch, { k: 0.8 });
    // Decke der Kammer, darüber das Gras
    F.box(0, h - 0.12, (zv - 0.3 + zh) / 2, 2 * r + 0.5, 0.1, zv - 0.3 - zh, BASALT, { k: 0.5, bottom: true });
    // der Bogen aus Keilsteinen
    const steine = b.lod ? 7 : 11;
    for (let i = 0; i < steine; i++) {
      const [a0, a1] = [i, i + 1].map((k) => (k * PI) / steine);
      const p = [[r, a0 + 0.008], [r + 0.42, a0 + 0.008], [r + 0.42, a1 - 0.008], [r, a1 - 0.008]].map(([q, a]) => [q * cos(a), kampf + q * sin(a)]);
      F.extrude(p, zv - 0.36, zv + 0.03, [hell, mix(hell, STEIN.bruch, 0.2), mix(hell, FASSADE.kiesel, 0.4)][i % 3]);
    }
    for (const k of [-1, 1]) F.box(k * (r + 0.21), 0.09, zv - 0.165, 0.42, kampf - 0.09, 0.39, hell, { k: 0.94 });
    // rechts die braune Tafel, in der Kammer das kleine Schild
    F.box(w - 0.5, 1.12, zv + 0.02, 0.44, 0.66, 0.03, mix(HOLZ.schwarz, HOLZ.braun, 0.35), { bottom: true });
    if (!b.lod) {
      F.box(w - 0.5, 1.66, zv + 0.037, 0.3, 0.035, 0.008, PAL.chalk, { bottom: true });
      for (let i = 0; i < 8; i++) F.box(w - 0.5, 1.6 - i * 0.05, zv + 0.037, 0.36 - 0.05 * (i % 3), 0.014, 0.006, FASSADE.kalk, { bottom: true });
      F.box(-0.3, 1.22, zh + 0.21, 0.3, 0.09, 0.02, LACK.lachs, { bottom: true });
    }
  });
  const ufer = zv + 0.85;
  b.W.poolRect(0, wy, (ufer + zh + 0.2) / 2, 2 * r, ufer - zh - 0.2, SURF, { c: [0, -0.4], rings: 0.7 });
  // der Hang hinter und über der Kammer, oben hängen Halme über die Kante
  b.organisch(() => roh(b, () => {
    const hang = b.lod ? 8 : 16;
    F.lathe(0, 0, zv - 0.36, [[2.14, 0.09], [2.12, 1.1], [2.05, h - 0.1], [1.8, h + 0.1], [1.0, h + 0.17], [0.02, h + 0.19]], PAL.grass[1], { seg: hang, a0: PI / 2, a1: (3 * PI) / 2, sz: 0.92, ks: [0.75, 0.85, 0.95, 1.05, 1.02, 1] });
    F.box(0, h, zv - 0.2, 2 * w, 0.13, 0.36, PAL.grass[1], { bottom: true });
  }), WIESE);
  b.beiwerk(() => roh(b, () => {
    const bueschel = b.lod ? 7 : 15;
    for (let i = 0; i < bueschel; i++) {
      const v = zufall(i, 3);
      behang(b, -w + 0.16 + ((2 * w - 0.32) * i) / (bueschel - 1), h + 0.12, zv - 0.06, b.lod ? 0.32 : 0.2, 0.2 + 0.14 * v, PAL.grass[i % 3], i, 0.8);
    }
  }));
  return [wy, h + 0.4, true];
}


// Brunnen am Schnellenmarkt in Uelzen (Georg Münchbach, 1980): Aus einem runden Becken wächst ein Bündel aus Edelstahlrohren.
// Es wird dreimal breit und wieder schmal, oben quillt das Wasser heraus und fällt von Kranz zu Kranz. Auf dem flachen
// Pflasterrand stehen Kegel aus Stahl und runde Poller aus Waschbeton.
// Je Kreis: Radius, Zahl der Rohre, Dicke, Unterkante, Oberkante (über dem Wasser), nah und fern zu sehen
const ROHRE = [
  // der große Kranz: außen kurze dicke Rohre, nach innen unten tiefer und oben höher
  [1.46, 21, 0.135, 0.95, 1.33], [1.19, 18, 0.125, 0.83, 1.4], [0.93, 15, 0.11, 0.72, 1.47], [0.69, 12, 0.1, 0.63, 1.62],
  [0.47, 10, 0.085, 0.55, 1.85], [0.3, 8, 0.066, 0.48, 2.15], [0.16, 6, 0.058, -0.25, 2.55],
  // der Schaft
  [0.2, 8, 0.042, 1.9, 2.42], [0.1, 5, 0.046, 2.4, 4.7],
  // der mittlere Kranz
  [0.77, 17, 0.078, 3.27, 3.52], [0.62, 15, 0.068, 3.15, 3.58], [0.47, 13, 0.058, 3.02, 3.66], [0.33, 10, 0.05, 2.86, 3.76], [0.2, 8, 0.044, 2.62, 3.92],
  // der obere Kranz
  [0.46, 14, 0.062, 4.66, 4.94], [0.34, 11, 0.056, 4.5, 5.03], [0.22, 8, 0.05, 4.26, 5.08],
  // ganz oben drei Rohre
  [0.06, 3, 0.052, 4.9, 5.3],
];
function uelzen(b) {
  const { F } = b;
  const [ra, ri, wy, rand] = [3.9, 2.82, 0.36, 0.5];
  const seg = b.lod ? 24 : 48;
  // die Mauer, obenauf eine rötliche Platte, innen fällt das Pflaster flach zum Wasser ab
  roh(b, () => {
    F.lathe(0, 0, 0, [[ra - 0.04, 0.09], [ra - 0.04, rand - 0.09]], mix(STEIN.schiefer, PAL.ink, 0.15), { seg, top: false, ks: [0.72, 0.86] });
    const platte = mix(STEIN.granit, STEIN.rotsand, 0.5);
    F.lathe(0, 0, 0, [[ra - 0.04, rand - 0.09], [ra, rand - 0.09], [ra, rand], [ra - 0.3, rand]], platte, { seg, top: false, ks: [0.8, 0.9, 1, 1] });
    F.lathe(0, 0, 0, [[ra - 0.3, rand], [ra - 0.3, rand - 0.03], [ri, wy + 0.01], [ri, wy - 0.2], [0, wy - 0.2]], [platte, PFLASTER, mix(PFLASTER, PAL.ink, 0.2), mix(PFLASTER, PAL.ink, 0.35)], { seg, top: false, ks: [0.9, 1, 0.92, 0.8, 0.8] });
  });
  b.W.pool(0, wy, 0, ri - 0.01, SURF, { seg, hit: 1.5, rings: 0.85 });

  roh(b, () => {
    // (je Kranz ein Blech, an dem die Rohre hängen)
    for (const [r, y] of [[1.4, 1.12], [0.74, 3.4], [0.43, 4.74], [0.2, 4.97]]) F.lathe(0, 0, 0, [[0, wy + y - 0.012], [r, wy + y - 0.012], [r, wy + y + 0.012], [0, wy + y + 0.012]], PAL.darkMetal, { seg: b.lod ? 8 : 20, top: false, k: 0.8 });
    ROHRE.forEach(([r, n, dick, von, bis], k) => {
      // (innen sieht man von fern nur die Enden)
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) / 2) / n) * 2 * PI;
        const w = (j) => zufall(k * 31 + i, j) - 0.5;
        const spiel = Math.min(0.16, (bis - von) * 0.28);
        const [x, z] = [sin(a) * (r + w(1) * dick * 0.7), cos(a) * (r + w(1) * dick * 0.7)];
        const d = dick * (1 + w(2) * 0.22);
        const [u, o] = [wy + von + w(3) * spiel, wy + bis + w(4) * spiel];
        const ton = 1 + w(5) * 0.22;
        const blech = i % 3 ? FASSADE.zink : FASSADE.alu;
        const s = b.lod ? 5 : dick > 0.09 ? 10 : 7;
        // ein Rohr: außen Blech, oben eine dunkle Öffnung knapp unter der Kante
        if (!b.lod && dick > 0.09) {
          F.lathe(x, 0, z, [[d, u], [d, o], [d * 0.86, o], [d * 0.86, o - 0.05]], [blech, blech, PAL.darkMetal], { seg: s, ks: [0.66 * ton, ton, 1.05 * ton, 0.8], bottom: true });
        } else F.lathe(x, 0, z, [[d, u], [d, o]], blech, { seg: s, ks: [0.66 * ton, ton], bottom: von > 0 });
      }
    });
  });

  // oben quillt es heraus, dann fällt es von Kranz zu Kranz und aus dem großen ins Becken
  b.W.jet([0, wy + 5.28, 0], [0, 1.9, 0], wy, 0.085, JET, { apex: true, n: b.lod ? 3 : 6, seg: b.lod ? 4 : 7, r1: 0.05, pulse: 0.35 });
  const faeden = (n, r, y, bis, v, dick, phase) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + phase) / n) * 2 * PI;
      const hit = b.W.jet([sin(a) * r, wy + y, cos(a) * r], [sin(a) * v, 0, cos(a) * v], wy + bis, dick, JET, { n: b.lod ? 4 : 9, seg: b.lod ? 3 : 5, ph: i * 0.37 + phase });
      if (!bis) b.W.splash(hit[0], wy + 0.012, hit[2], 0.05, 0.3, SURF, { T: 1.2, ph: i * 0.31 });
    }
  };
  faeden(8, 0.53, 4.86, 3.5, 0.18, 0.012, 0.2);
  faeden(9, 0.86, 3.44, 1.35, 0.25, 0.014, 0.45);
  faeden(11, 1.61, 1.24, 0, 0.22, 0.017, 0.3);

  // auf dem Pflasterrand: drei Kegel aus Edelstahl, vier runde Poller aus Waschbeton
  const auf = (grad, r, fn) => fn(sin((grad * PI) / 180) * r, cos((grad * PI) / 180) * r, wy + 0.01 + ((r - ri) / (ra - 0.3 - ri)) * (rand - 0.04 - wy));
  roh(b, () => {
    for (const grad of [-24, 148, 196]) auf(grad, 3.15, (x, z, y) => F.lathe(x, y - 0.06, z, [[0.24, 0], [0.155, 0.52], [0.14, 0.535]], FASSADE.zink, { seg: b.lod ? 8 : 18, ks: [0.74, 1, 1.06] }));
    for (const grad of [-62, -50, -38, 44]) auf(grad, 3.2, (x, z, y) => F.lathe(x, y - 0.06, z, [[0.19, 0], [0.19, 0.17], [0.16, 0.28], [0.09, 0.35], [0, 0.37]], WASCHBETON, { seg: b.lod ? 7 : 12, ks: [0.72, 0.9, 1, 1.05, 1.08] }));
  });
  return [wy, wy + 5.45];
}


// Hambrunnen in St. Goar: In einer Mauer aus Bruchstein sitzt eine Nische mit hellem Putzrahmen. Oben schließen sie zwei
// eiserne Läden mit flachem Bogen, darunter kommt ein kurzes Rohr aus dem grauen Putz. Davor steht eine runde Schale auf
// schlankem Fuß. Die Rinne im Pflaster ist aus dem Text der Stadt, auf dem Foto sieht man sie nicht.
function stGoar(b) {
  const { F } = b;
  const [zw, zr, zn] = [-0.5, -0.47, -0.62]; // Vorderseite von Mauer, Rahmen und Nische
  const [nb, rb, ho, kaempfer, stich, bank] = [1.1, 1.66, 3.3, 2.46, 0.26, 1.72]; // halbe Breiten von Nische und Rahmen, Höhen
  const m = b.lod ? 6 : 12;
  // der flache Bogen von rechts nach links, d weiter innen
  const bogenlinie = (d) => Array.from({ length: m + 1 }, (_, i) => { const t = 1 - (2 * i) / m; return [t * (nb - d), kaempfer - d + stich * (1 - t * t)]; });
  const [putz, grau] = [mix(FASSADE.weiss, FASSADE.kalk, 0.35), mix(FASSADE.beton, FASSADE.kalk, 0.25)];
  const eisen = mix(PAL.darkMetal, LACK.graphit, 0.5);
  const fels = mix(STEIN.schiefer, STEIN.bruch, 0.55);
  roh(b, () => {
    // die Mauer, oben ungleich hoch. Ihre Kanten hinter dem Rahmen liegen dicht an dessen Rand: Weiter innen schimmern sie
    // als gestrichelte Linie durch den Putz, sobald man genau an ihnen entlangschaut
    b.mauerwerk([fels], () => {
      for (const k of [-1, 1]) F.extrude(k < 0 ? [[-2.3, 0.09], [-rb + 0.006, 0.09], [-rb + 0.006, 3.5], [-2.0, 3.42], [-2.3, 3.5]] : [[rb - 0.006, 0.09], [2.3, 0.09], [2.3, 3.38], [1.96, 3.5], [rb - 0.006, 3.44]], zw - 0.5, zw, fels);
      F.extrude([[-rb + 0.006, ho - 0.02], [rb - 0.006, ho - 0.02], [rb - 0.006, 3.44], [0.7, 3.56], [-0.5, 3.46], [-rb + 0.006, 3.5]], zw - 0.5, zw, fels);
      F.box(0, 0.09, zw - 0.34, 2 * rb - 0.1, ho - 0.11, 0.32, fels);
    }, BRUCHSTEIN);
    // der helle Rahmen: zwei Seiten und der Sturz mit dem flachen Bogen
    for (const k of [-1, 1]) F.box((k * (nb + rb)) / 2, 0.09, (zw - 0.18 + zr) / 2, rb - nb, kaempfer - 0.09, zr - zw + 0.18, putz, { k: 0.97 });
    F.extrude([[rb, kaempfer], [rb, ho], [-rb, ho], [-rb, kaempfer], ...bogenlinie(0).reverse().slice(0, -1).map(([x, y]) => [x, y]), [nb, kaempfer]], zw - 0.18, zr, putz);
    // die Nische: grauer Putz, hinter der Schale ein glattes Feld
    F.rect(0, 0.09, zn, 2 * nb, bank + 0.1, grau);
    F.extrude([[-0.28, 0.09], [0.6, 0.09], [0.6, 1.08], [0.38, 1.13], [0.0, 1.13], [-0.28, 1.06]], zn - 0.02, zn + 0.02, mix(grau, FASSADE.kiesel, 0.35));
    // die Läden: zwei Flügel, unten ein Band, in der Mitte die Stange mit dem Schloss, außen die Angeln
    for (const k of [-1, 1]) {
      const halb = bogenlinie(0.02).filter(([x]) => k * x >= 0);
      const rand = k > 0 ? [[0.008, bank], [nb - 0.02, bank], ...halb] : [[-nb + 0.02, bank], [-0.008, bank], ...halb];
      rand[k > 0 ? rand.length - 1 : 2][0] = k * 0.008;
      F.extrude(rand, zn - 0.02, zn + 0.05, eisen, { k: k > 0 ? 1 : 0.94 });
      for (const y of [bank, kaempfer - 0.01]) F.rod([k * (nb - 0.09), y, zr + 0.02], [k * (nb + 0.1), y, zr + 0.02], 0.032, eisen, { seg: 6, caps: true });
    }
    const band = mix(eisen, CITY.ink, 0.4);
    F.box(0, bank - 0.025, zn + 0.065, 2 * nb - 0.04, 0.05, 0.03, band, { bottom: true });
    F.box(0, bank + 0.02, zn + 0.06, 0.05, kaempfer + stich - bank - 0.05, 0.02, band);
    if (!b.lod) {
      F.box(-0.08, 2.2, zn + 0.065, 0.3, 0.06, 0.03, band, { bottom: true });
      F.rbox(-0.13, 2.1, zn + 0.085, 0.09, 0.11, 0.04, 0.015, CITY.gold, { k: 0.6, bottom: true });
    }
    // das Rohr und die Schale
    F.rod([0.2, 1.27, zn - 0.02], [0.2, 1.255, zn + 0.17], 0.045, band, { seg: 8, caps: true });
  });
  const [sx, sz, wy] = [0.31, -0.19, 0.765];
  const s = b.lod ? 10 : 20;
  roh(b, () => {
    F.lathe(sx, 0, sz, [[0.2, 0.09], [0.2, 0.14], [0.15, 0.17], [0.125, 0.25], [0.075, 0.31], [0.065, 0.47], [0.1, 0.52], [0.12, 0.55], [0.26, 0.64], [0.36, 0.75], [0.37, 0.785], [0.33, 0.785], [0.31, 0.72], [0, 0.66]], eisen, {
      seg: s, top: false, ks: [0.7, 0.85, 0.95, 0.9, 0.82, 0.9, 0.95, 0.95, 0.85, 1, 1.1, 1.05, 0.8, 0.7],
    });
  });
  b.W.pool(sx, wy, sz, 0.325, SURF, { seg: s, hit: 0.1 });
  const zulauf = b.W.jet([0.2, 1.2, zn + 0.15], [0.06, 0, 0.42], wy, 0.026, JET, { n: b.lod ? 3 : 7, seg: b.lod ? 3 : 6 });
  b.W.splash(zulauf[0], wy + 0.01, zulauf[2], 0.04, 0.2, SURF, { T: 1.2 });
  // vorn läuft die Schale über, das Wasser geht in der Rinne bergab
  const ab = b.W.jet([sx, 0.78, sz + 0.37], [0, 0, 0.2], 0.117, 0.02, JET, { n: b.lod ? 3 : 7, seg: b.lod ? 3 : 5, ph: 0.4 });
  b.W.splash(ab[0], 0.129, ab[2], 0.03, 0.14, SURF, { T: 1.1, ph: 0.5 });
  const [z0, z1] = [0.12, 2.35];
  b.W.poolRect(sx, 0.117, (z0 + z1) / 2, 0.2, z1 - z0 - 0.02, SURF, { c: [0, ab[2] - (z0 + z1) / 2], rings: 0.5 });
  const steine = b.lod ? 4 : 9;
  for (const k of [-1, 1]) for (let i = 0; i < steine; i++) {
    const l = (z1 - z0) / steine;
    F.box(sx + k * 0.16, 0.09, z0 + (i + 0.5) * l, 0.12, 0.042 + 0.008 * zufall(i, k), l - 0.015, STONE, { k: 0.86 + 0.2 * zufall(i, k + 3) });
  }
  F.box(sx, 0.09, z0 - 0.06, 0.44, 0.045, 0.12, STONE, { k: 0.9 });
  F.box(sx, 0.09, z1 + 0.06, 0.44, 0.045, 0.12, STONE, { k: 0.9 });
  // Grün, das von der Mauerkrone hängt
  b.beiwerk(() => roh(b, () => {
    for (const [i, [x, br, h]] of [[-2.02, 0.26, 0.42], [-1.6, 0.2, 0.26], [-0.15, 0.17, 0.3], [1.95, 0.2, 0.3]].entries()) behang(b, x, 3.5, zw - 0.02, br, h, PAL.crown[(i % 2) + 1], i, 0.5);
  }));
  return [wy, 3.7, true];
}

export const ORIGINALE9 = { Gersfeld: gersfeld, 'Borrassà': borrassa, Inglewood: inglewood, 'Langgöns': langgoens, 'Nürburg': nuerburg, Pohlheim: grueningen, Uelzen: uelzen, 'St. Goar': stGoar };

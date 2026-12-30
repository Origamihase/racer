// Wasser am Brunnenplatz: Segelschiffe in ihrem Hafenbecken und die vier Wasserfälle.
// Bis zum 30.12.2026 lag unter jedem Schiff nur eine dünne blaue Platte, und ein Wasserfall war eine Reihe Säulen mit blauen Kegeln (#672).
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { SURF } from './brunnen-formen.js';
import { loft } from './wahrzeichen-formen.js';
import { teil } from './ortsbild-bau.js';
import { spruce } from './parts.js';
import { RINDE } from '../../curve.js';

const { sin, cos, hypot, min, max, floor, PI } = Math;
const beide = fn => { fn(-1); fn(1); };

// ==== Hafenbecken =========================================================================================================================
const [LANG, TIEF, RAND, KAI, PEGEL] = [14, 9, 0.7, 0.68, 0.36];
const kai = { mauer: mix(STEIN.grauwacke, STEIN.kalk, 0.45), kante: mix(STEIN.kalk, FASSADE.kiesel, 0.5), grund: mix(LACK.see, P.ink, 0.45), see: mix(SURF, LACK.see, 0.45), pfahl: mix(HOLZ.teer, HOLZ.grau, 0.35), tau: P.hay };

/** Kaimauer mit Pollern und Rettungsring, darin Wasser. */
function hafenbecken(b) {
  const { F, W, lod } = b;
  const [w, d] = [LANG - 2 * RAND, TIEF - 2 * RAND];
  const quer = (z) => {
    F.box(0, 0, z, LANG, KAI - 0.13, RAND, kai.mauer, { skip: 'tb' });
    F.box(0, KAI - 0.13, z, LANG, 0.13, RAND + 0.12, kai.kante, { bottom: true });
  };
  quer(-RAND / 2);
  quer(RAND / 2 - TIEF);
  beide(s => {
    F.box(s * (LANG - RAND) / 2, 0, -TIEF / 2, RAND, KAI - 0.13, d, kai.mauer, { skip: 'tbfk' });
    F.box(s * (LANG - RAND - 0.06) / 2, KAI - 0.13, -TIEF / 2, RAND + 0.06, 0.13, d - 0.12, kai.kante, { skip: 'fk', bottom: true });
  });
  F.box(0, 0, -TIEF / 2, w, 0.08, d, kai.grund, { skip: 'bfklr' });
  W.poolRect(0, PEGEL, -TIEF / 2, w, d, kai.see, { rings: 0.08 });
  for (const x of lod ? [-5, 5] : [-5, 0.6, 5]) F.lathe(x, KAI, -0.36, [[0.17, 0], [0.13, 0.08], [0.12, 0.3], [0.22, 0.36], [0.2, 0.45]], P.darkMetal, { seg: lod ? 6 : 10 });
  for (const x of [-4.4, 3.6]) F.cyl(x, 0.1, -7.6, 0.19, 0.17, 2.1, kai.pfahl, { seg: lod ? 6 : 9 });
  if (lod) return;
  // Rettungsring an seinem Pfosten
  F.cyl(-6.55, KAI, -0.4, 0.05, 0.05, 1.42, P.chalk, { seg: 6 });
  b.xf([-6.55, KAI + 1.12, -0.31], [PI / 2, 0, 0], 1, () => {
    for (let i = 0; i < 4; i++) F.torus(0, 0, 0, 0.24, 0.065, i % 2 ? P.chalk : P.red, { seg: 5, tube: 6, a0: i * PI / 2, a1: (i + 1) * PI / 2 });
  });
  // Leiter an der Mauer gegenüber
  for (const x of [5.6, 6]) F.rod([x, 0.2, -TIEF + RAND + 0.09], [x, KAI + 0.3, -TIEF + RAND + 0.09], 0.025, P.steel);
}

// ==== Segelschiff =========================================================================================================================
/** Umriss des Rumpfs in einer Höhe: halbe Breite, Heck und Bug. */
function rumpf(halb, heck, bug, n) {
  const rand = Array.from({ length: n + 1 }, (_, i) => {
    const x = heck + (bug - heck) * i / n;
    const vorn = max(0, (x + 0.6) / (bug + 0.6));
    const hinten = max(0, (-0.6 - x) / (-0.6 - heck));
    return [x, halb * (1 - vorn ** 2.3) * (1 - 0.3 * hinten ** 2)];
  });
  return [...rand, ...rand.slice(0, -1).reverse().map(([x, z]) => [x, -z])];
}

/** Dreieckiges Segel mit Bauch: Hals a, Kopf k, Schothorn s. rund: So weit steht seine freie Kante nach außen. */
function segeltuch(b, [a, k, s], { bauch, rund = 0, farbe, streifen }) {
  const n = b.lod ? 3 : 6;
  const punkt = (u, v) => [0, 1, 2].map(i => a[i] + (k[i] - a[i]) * v + (s[i] - a[i]) * u * (1 - v)
    + (i === 2 ? bauch * sin(PI * min(u * 1.25, 1) * 0.8) * (1 - v) ** 0.6 * sin(PI * (0.15 + 0.7 * v)) : 0)
    + (i === 0 ? Math.sign(s[0] - a[0]) * rund * u * sin(PI * v) : 0));
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const ecken = [punkt(i / n, j / n), punkt((i + 1) / n, j / n), punkt((i + 1) / n, (j + 1) / n), punkt(i / n, (j + 1) / n)];
      b.F.quad(...ecken, streifen && j === n - 3 ? streifen : farbe, { beide: true });
    }
  }
}

function segler(b, h, farbe) {
  const { F, G, lod } = b;
  const n = lod ? 6 : 12;
  const hell = [P.chalk, STEIN.hellsand].includes(farbe);
  const sprung = hoehe => x => hoehe + 0.34 * (x / 5.4) ** 2;
  loft(F, [[rumpf(1.02, -4.4, 4.4, n), -0.12], [rumpf(1.32, -4.7, 4.75, n), 0.34], [rumpf(1.62, -5, 5.35, n), sprung(0.98)], [rumpf(1.6, -5.02, 5.42, n), sprung(1.2)]],
    [P.brick, P.marine, P.chalk], { smooth: 0.5, capCol: HOLZ.honig });
  // Kajüte mit Bullaugen, dahinter die Plicht mit der Pinne
  loft(F, [[rumpf(0.98, -0.9, 3.3, lod ? 4 : 8), 1.1], [rumpf(0.86, -0.8, 3.1, lod ? 4 : 8), 1.78]], P.chalk, { smooth: 0.5 });
  if (!lod) {
    beide(s => { for (const x of [-0.3, 0.5, 1.3]) b.at(x, 1.5, 0, s > 0 ? 0 : PI, () => G.rect(0, -0.14, 0.945 - 0.03 * x * x, 0.42, 0.22, P.glassDark)); });
    beide(s => F.box(-2.75, 1.2, s * 0.98, 2.5, 0.24, 0.12, HOLZ.stamm));
    beide(s => F.box(-2.75 + s * 1.31, 1.2, 0, 0.12, 0.24, 2.08, HOLZ.stamm));
    F.rod([-4.7, 1.62, 0], [-3.3, 1.86, 0.18], 0.045, HOLZ.eiche, { caps: true });
  }
  F.box(-5.12, -0.1, 0, 0.2, 1.62, 0.12, HOLZ.stamm);
  // Mast, Baum und die beiden Segel
  const kopf = h - 0.75;
  F.cyl(0.9, 1.2, 0, 0.13, 0.08, h - 1.2, HOLZ.eiche, { seg: lod ? 6 : 8 });
  const nock = [-4.55, 2.42, 0.75];
  F.rod([0.85, 2.45, 0.04], nock, 0.075, HOLZ.eiche, { caps: true });
  segeltuch(b, [[0.74, 2.62, 0.04], [0.78, kopf, 0.02], [-4.4, 2.58, 0.74]], { bauch: 0.55, rund: 0.55, farbe, streifen: hell ? P.marine : P.chalk });
  segeltuch(b, [[5.1, 1.85, 0], [1.28, kopf * 0.84, 0], [1.15, 2.2, 0.75]], { bauch: 0.5, farbe: P.chalk });
  const wimpel = hell ? P.red : farbe;
  F.quad([0.86, h - 0.06, 0], [0.86, h - 0.5, 0], [-0.55, h - 0.36, 0.12], [-0.55, h - 0.32, 0.12], wimpel, { beide: true });
  if (lod) return;
  for (const [von, bis] of [[[5.3, 1.6, 0], kopf * 0.88], [[-4.95, 1.55, 0], kopf], [[0.6, 1.24, 1.55], kopf * 0.8], [[0.6, 1.24, -1.55], kopf * 0.8]]) F.rod(von, [0.9, bis, 0], 0.022, P.darkMetal, { seg: 4 });
  for (const x of [-2.6, 0.2, 2.6]) F.ball(x, 0.82, 1.74 - 0.05 * x * x, 0.16, x === 0.2 ? P.orange : P.chalk, { sy: 1.8, ws: 8, hs: 6 });
}

/** Segelschiff an der Kaimauer. Steht es rechts am Platz, bleibt es davor frei (bekannt, ortsbild-bau.js). */
export function segel(h, farbe) {
  return {
    ...teil(LANG, TIEF, h, b => {
      hafenbecken(b);
      const z = -TIEF / 2 + 0.15;
      b.at(0, PEGEL, z, 0, () => segler(b, h - PEGEL, farbe));
      // Steg an Bord
      const [z0, z1, y0, y1] = [-0.45, z + 1.42, KAI + 0.03, PEGEL + 1.24];
      b.F.quad([-2.2, y0, z0], [-1.4, y0, z0], [-1.4, y1, z1], [-2.2, y1, z1], HOLZ.grau, { beide: true });
      if (b.lod) return;
      for (let i = 1; i < 6; i++) b.F.box(-1.8, y0 + (y1 - y0) * i / 6, z0 + (z1 - z0) * i / 6, 0.78, 0.05, 0.06, HOLZ.eiche);
      // Festgemacht an Bug und Heck
      for (const [x, bord] of [[-5, -4.7], [5, 4.6]]) {
        const [a, c] = [[x, KAI + 0.3, -0.36], [bord, PEGEL + 1.42, z + (x < 0 ? 0.9 : 0.3)]];
        const mitte = a.map((v, i) => (v + c[i]) / 2 - (i === 1 ? 0.3 : 0));
        b.F.rod(a, mitte, 0.035, kai.tau, { seg: 5 });
        b.F.rod(mitte, c, 0.035, kai.tau, { seg: 5 });
      }
    }), bekannt: true,
  };
}

// ==== Wasserfälle =========================================================================================================================
const fels = {
  kalk: mix(STEIN.grauwacke, FASSADE.travertin, 0.45), kalkhell: mix(FASSADE.travertin, FASSADE.kiesel, 0.4), kalkdunkel: mix(STEIN.bruch, FASSADE.blech, 0.35),
  gneis: mix(FASSADE.schiefer, P.darkMetal, 0.35), gneishell: mix(STEIN.schiefer, FASSADE.schiefer, 0.4), nass: mix(P.darkMetal, FASSADE.schiefer, 0.3),
  moos: mix(LACK.oliv, DECKE.gras, 0.55), weiss: mix(SURF, P.chalk, 0.8), tief: mix(SURF, LACK.see, 0.6),
};
const zufall = (i, j) => { const x = sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - floor(x); };

/**
 * Felswand aus schrägen Flächen, rundum geschlossen. spalten: [x, Höhe] von links nach rechts, reihen: [Anteil der Höhe, z] vom
 * Fuß vorn über die Kante bis zum Fuß hinten. farbe(i, j) je Feld, grün ist Wiese. ruhig(x): Hier läuft Wasser, da springt nichts vor.
 */
function felswand(b, { spalten, reihen, zacken, farbe, ruhig }) {
  const punkt = (i, j) => {
    const [x, h] = spalten[i];
    const [t, z] = reihen[j];
    const frei = j === 0 || j === reihen.length - 1 || ruhig(x) ? 0 : zacken;
    const quer = i % (spalten.length - 1) ? (zufall(i, j) - 0.5) * frei * 1.1 : 0;
    return [x + quer, max(0, h * t + (zufall(j, i) - 0.5) * frei * 0.9 * min(1, h / 6)), z - (zufall(i + 7, j) - 0.35) * frei];
  };
  const wiese = [];
  for (let j = 0; j + 1 < reihen.length; j++) {
    for (let i = 0; i + 1 < spalten.length; i++) {
      const c = farbe(i, j);
      const ecken = [punkt(i, j), punkt(i + 1, j), punkt(i + 1, j + 1), punkt(i, j + 1)];
      if (c === P.grass[1] || c === P.grass[2]) wiese.push([ecken, c]);
      else b.F.quad(...ecken, c);
    }
  }
  b.organisch(() => { for (const [ecken, c] of wiese) b.F.quad(...ecken, c); }, RINDE);
}

/** Wasser, das über den Fels läuft: weg = [x, y, z, Breite] von oben nach unten, weiß und in Fäden wie ein Überlauf (brunnenwasser.js, Art 1). */
function wasserband(b, weg, { tempo = 7, phase = 0 } = {}) {
  const [P0, UV, idx] = [[], [], []];
  let lang = 0;
  weg.forEach(([x, y, z, w], k) => {
    if (k) lang += hypot(x - weg[k - 1][0], y - weg[k - 1][1], z - weg[k - 1][2]);
    for (const s of [-1, 1]) {
      P0.push(x + s * w / 2, y, z);
      UV.push(s * w * 0.28 + phase, lang * 0.4 + 0.1);
    }
    if (k) idx.push(2 * k - 2, 2 * k, 2 * k - 1, 2 * k - 1, 2 * k, 2 * k + 1);
  });
  b.W.mesh(P0, null, idx, fels.weiss, { flat: true, kind: 1, flow: [tempo * 0.4, 0, phase, -0.25] }, UV);
}

/** Findling: kantiger Stein, halb im Boden. */
const findling = (b, [x, y, z], r, farbe, i = 0) => b.F.ball(x, y, z, r, farbe, { sx: 1 + 0.4 * zufall(i, 3), sy: 0.8 + 0.3 * zufall(i, 5), sz: 0.9, facet: true, ws: b.lod ? 5 : 7, hs: b.lod ? 3 : 5, a0: i });

/** Felsblock im Wasser: Ringe mit unruhigem Umriss, oben breiter Kopf mit Büschen. */
function felsblock(b, [x, z], r, h, saat) {
  const n = b.lod ? 6 : 9;
  const ringe = b.lod ? [[0, 1.2], [0.5, 0.95], [0.82, 1], [1, 0.6]] : [[0, 1.25], [0.2, 1.02], [0.42, 1.08], [0.62, 0.84], [0.82, 0.96], [0.94, 0.8], [1, 0.42]];
  const punkt = (i, j) => {
    const [t, k] = ringe[j];
    const a = 2 * PI * (i % n) / n + saat;
    const q = r * k * (0.78 + 0.44 * zufall((i % n) + saat, j % 3));
    return [x + sin(a) * q * 1.15, h * (t + (t > 0 && t < 1 ? 0.09 * (zufall(j, (i % n) + saat) - 0.5) : 0)), z + cos(a) * q * 0.85];
  };
  for (let j = 0; j + 1 < ringe.length; j++) for (let i = 0; i < n; i++) {
    b.F.quad(punkt(i, j), punkt(i + 1, j), punkt(i + 1, j + 1), punkt(i, j + 1), j === 0 ? fels.nass : [fels.gneishell, fels.kalkdunkel, fels.gneis, fels.kalk][floor(zufall(i + saat, j + 5) * 4)]);
  }
  b.organisch(() => b.F.poly(Array.from({ length: n }, (_, i) => punkt(i, ringe.length - 1)), P.grass[1]), RINDE);
}

/** Becken am Fuß: Wasser zwischen Findlingen. */
function tosbecken(b, x, z, [rx, rz], steine) {
  b.F.cyl(x, 0, z, 1, 1, 0.09, kai.grund, { seg: 16, sx: rx, sz: rz });
  b.W.pool(x, 0.3, z, 1, fels.tief, { sx: rx, sz: rz, seg: b.lod ? 12 : 24, rings: 0.9 });
  const n = b.lod ? 9 : 16;
  for (let i = 0; i <= n; i++) {
    const a = -PI * 0.62 + PI * 1.24 * i / n;
    findling(b, [x + sin(a) * rx, 0.12, z + cos(a) * rz], 0.42 + 0.34 * zufall(i, 11), steine[i % steine.length], i);
  }
}

/** Gischt: Wolken aus Wassernebel (Art 4), nur von nahem. */
function gischt(b, orte) {
  if (b.lod) return;
  orte.forEach(([x, y, z, r], i) => b.W.kugel(x, y, z, r, r * 0.7, P.chalk, { flat: true, kind: 4, flow: [0, 0, 0, i * 0.37] }, 0));
}
const busch = (b, x, y, z, r) => b.organisch(() => b.F.ball(x, y, z, r, P.crown[1], { sy: 0.8, ws: b.lod ? 6 : 8, hs: b.lod ? 4 : 5 }), true);

/** Staubbachfall: Eine schmale Fahne fällt frei vor der hohen Kalkwand, unten der grüne Hang, oben am Rand der Wald. */
function staubbach(b, w, h) {
  const { lod } = b;
  const r = w / 2;
  const xw = -r * 0.16;
  const kante = [[-1, 0.02], [-0.97, 0.6], [-0.9, 0.84], [-0.76, 0.92], [-0.62, 0.9], [-0.5, 0.97], [-0.38, 0.95], [-0.26, 0.98], [-0.06, 0.97], [0.08, 1], [0.22, 0.97], [0.36, 0.99], [0.5, 0.94], [0.64, 0.97], [0.78, 0.88], [0.9, 0.78], [0.97, 0.5], [1, 0.02]];
  const spalten = kante.map(([x, t]) => [x * r, t * (h - 3)]);
  const reihen = [[0, -0.5], [0.07, -1.5], [0.16, -2.9], [0.27, -3.2], [0.38, -3.5], [0.49, -4], [0.6, -3.9], [0.71, -4.5], [0.82, -4.4], [0.92, -5], [1, -5.4], [1.03, -8.2], [0.55, -11], [0, -11.8]];
  const band = [fels.kalk, fels.kalkhell, fels.kalkdunkel, fels.kalk, fels.kalkhell];
  felswand(b, { spalten, reihen, zacken: 1.1, ruhig: () => false, farbe: (i, j) => {
    if (j < 2 || j === 10) return P.grass[1 + (i + j) % 2];
    if (j > 10) return fels.kalkdunkel;
    if (i % 5 === 2) return fels.kalkdunkel; // Klüfte laufen senkrecht
    return zufall(i, j) > 0.8 ? fels.kalkhell : band[j % band.length];
  } });
  const oben = (h - 3) * 0.975;
  b.W.jet([xw, oben + 0.1, -4.9], [0, 0.6, 1.05], 2.2, 0.42, fels.weiss, { n: lod ? 6 : 14, seg: lod ? 5 : 8, r1: 1.05, speed: 7, pulse: 0.12 });
  wasserband(b, [[xw, oben + 0.32, -6.6, 0.9], [xw, oben + 0.2, -4.9, 0.8]], { tempo: 3 });
  wasserband(b, [[xw, 2.6, -2.1, 1.6], [xw + 0.4, 1.5, -1.1, 1.9], [xw + 0.6, 0.42, 0.1, 2.3]], { tempo: 4 });
  tosbecken(b, xw + 0.6, 0.4, [2.6, 1.3], [fels.kalk, fels.kalkdunkel, fels.kalkhell]);
  gischt(b, [[xw - 0.7, 2, -1.7, 1.5], [xw + 1, 2.1, -1.8, 1.3], [xw + 0.2, 1.4, -0.8, 1.2]]);
  const n = lod ? 5 : 9;
  for (let i = 0; i < n; i++) {
    const x = (-0.72 + 1.44 * i / (n - 1)) * r;
    if (Math.abs(x - xw) > 1.2) spruce(b, x, (h - 3) * (Math.abs(x) > r * 0.6 ? 0.88 : 0.97), -6.6 - zufall(i, 1) * 0.9, 1 + 0.3 * zufall(i, 2), 2.7 + 1.2 * zufall(i, 4));
  }
  for (const [x, z, k] of [[-0.8, -1.2, 1.1], [-0.55, -1.6, 0.9], [-0.42, -0.9, 0.7], [0.22, -1.5, 1], [0.42, -1.1, 0.8], [0.62, -1.6, 1.1], [0.82, -1, 0.9]]) busch(b, x * r, 1 + 0.6 * k, z - 0.3, k);
  for (const [x, z, g] of [[-0.66, -1.9, 5.2], [0.5, -2.1, 5.6], [0.74, -1.7, 4.6]]) spruce(b, x * r, 1.6, z, 1.5, g);
}

/** Hellesyltfossen: Das Wasser schäumt breit über dunkle Felsen, oben kommt es unter einer steinernen Brücke hervor. */
function kaskade(b, w, h) {
  const { F, lod } = b;
  const r = w / 2;
  const kante = [[-1, 0.03], [-0.82, 0.46], [-0.6, 0.8], [-0.4, 0.96], [-0.2, 0.9], [0.02, 0.88], [0.22, 0.9], [0.42, 1], [0.62, 0.84], [0.84, 0.5], [1, 0.03]];
  const reihen = [[0, -0.6], [0.16, -1.9], [0.34, -3], [0.52, -4.3], [0.7, -5.5], [0.86, -6.9], [1, -8.2], [1.02, -10], [0, -11.8]];
  const strom = x => x > -r * 0.45 && x < r * 0.45;
  felswand(b, { spalten: kante.map(([x, t]) => [x * r, t * (h - 1.6)]), reihen, zacken: 1.2, ruhig: strom, farbe: (i, j) => {
    const mitte = i > 1 && i < 8;
    if (j > 6) return fels.gneis;
    if (!mitte || j === 6) return P.grass[1 + (i * 2 + j) % 2];
    return i > 2 && i < 7 ? [fels.nass, fels.gneis][(i + j) % 2] : [fels.gneis, fels.gneishell, fels.nass][(i + 2 * j) % 3];
  } });
  const H = (h - 1.6) * 0.89;
  const ueber = (x, breit, start = 0, ende = 7) => reihen.slice(0, 7).reverse().slice(start, ende).map(([t, z], k, l) => [x[0] + (x[1] - x[0]) * k / (l.length - 1), H * t + 0.14, z + 0.2, breit[0] + (breit[1] - breit[0]) * k / (l.length - 1)]);
  wasserband(b, ueber([0.2, 1.1], [2.4, 6.4]), { tempo: 6 });
  wasserband(b, ueber([-0.9, -3.6], [1, 2.6], 1).map(([x, y, z, k]) => [x, y + 0.05, z + 0.06, k]), { tempo: 7, phase: 0.4 });
  wasserband(b, ueber([-3.9, -5], [0.7, 1.3], 3), { tempo: 6, phase: 0.8 });
  const steine = [[-1.6, 0.6, 1.1], [0.4, 0.46, 0.9], [2.6, 0.36, 1.2], [-2.3, 0.28, 1], [1.3, 0.72, 0.8], [3.9, 0.18, 1.1], [-0.4, 0.2, 0.9]];
  steine.forEach(([x, t, k], i) => findling(b, [x, H * t - 0.25, -0.95 - 7.2 * t], k * 1.15, i % 2 ? fels.gneis : fels.nass, i));
  tosbecken(b, 0, 0, [6.2, 1.5], [fels.gneis, fels.gneishell, fels.nass]);
  gischt(b, [[-3.4, 0.5, -0.4, 1.3], [-0.6, 0.5, -0.3, 1.5], [1.6, 0.5, -0.3, 1.6], [3.4, 0.5, -0.4, 1.3]]);
  // Brücke über dem Fall
  b.at(0.1, H - 0.5, -9.1, 0, () => {
    const teile = lod ? 5 : 9;
    const bogen = Array.from({ length: teile + 1 }, (_, i) => [cos(PI * i / teile) * 1.7, 0.4 + sin(PI * i / teile) * 1.3]);
    F.extrude([[-3.6, 0], [-1.7, 0], ...bogen.reverse(), [1.7, 0], [3.6, 0], [3.6, 2.3], [-3.6, 2.3]], -0.6, 0.6, STEIN.rotsand, { bottom: true });
    F.box(0, 2.3, 0, 7.4, 0.22, 1.4, STEIN.kalk, { bottom: true });
  });
  for (const [x, z, k] of [[-0.86, -2.4, 1], [-0.72, -4.4, 1.2], [-0.56, -7.6, 1.1], [0.55, -7.6, 1.2], [0.6, -3.4, 1.1], [0.74, -5.2, 1.2], [0.88, -2.6, 0.9]]) busch(b, x * r, hoeheAuf(kante, reihen, x, z) * (h - 1.6) + 0.3 * k, z, k);
  for (const [x, z, g] of [[-0.7, -6.4, 4.4], [0.7, -7, 4.8], [0.82, -4.6, 3.8]]) spruce(b, x * r, hoeheAuf(kante, reihen, x, z) * (h - 1.6) - 0.3, z, 1.3, g);
}

/** Wie hoch die Wand an einer Stelle ist, als Anteil: zwischen den Spalten und Reihen gemittelt. */
function hoeheAuf(kante, reihen, x, z) {
  const zwischen = (l, v, auf) => { const i = max(1, l.findIndex(([a]) => (auf ? a >= v : a <= v))); const [p, q] = [l[i - 1], l[i]]; return p[1] + (q[1] - p[1]) * (v - p[0]) / (q[0] - p[0]); };
  return zwischen(kante, x, true) * zwischen(reihen.slice(0, 7).map(([t, tief]) => [tief, t]), z, false);
}

/** Röttle: zwei Stufen. Oben rauscht das Wasser zwischen den Steinen, dann fällt es in einzelnen Bändern über die Mauer aus Fels. */
function stufen(b, w, h) {
  const { F, lod } = b;
  const r = w / 2;
  const H = h - 1;
  const kante = [[-1, 0.05], [-0.85, 0.7], [-0.68, 0.98], [-0.5, 0.94], [-0.25, 0.9], [0, 0.9], [0.25, 0.9], [0.5, 0.95], [0.68, 1], [0.85, 0.72], [1, 0.05]];
  const reihen = [[0, -1.3], [0.2, -1.6], [0.43, -1.8], [0.47, -3.9], [0.7, -5.2], [0.92, -6.6], [1, -7.4], [1.02, -9.6], [0, -11.6]];
  felswand(b, { spalten: kante.map(([x, t]) => [x * r, t * H]), reihen, zacken: 0.7, ruhig: x => x > -r * 0.55 && x < r * 0.55, farbe: (i, j) => {
    if (j > 5) return P.grass[1 + (i + j) % 2];
    if (i < 2 || i > 7) return [fels.moos, P.grass[2], fels.gneis][(i + j) % 3];
    return [fels.nass, fels.gneis, fels.nass][(i + j) % 3];
  } });
  const oben = H * 0.9;
  const lauf = (x0, x1, b0, b1) => [6, 5, 4, 3].map((j, k) => [x0 + (x1 - x0) * k / 3, oben * reihen[j][0] + 0.12, reihen[j][1] + 0.18, b0 + (b1 - b0) * k / 3]);
  wasserband(b, lauf(-0.5, -1.4, 1.5, 3.4), { tempo: 5 });
  wasserband(b, lauf(1.4, 2, 1.1, 2.6), { tempo: 6, phase: 0.6 });
  // Der Absatz, von dem es in Bändern fällt
  b.W.poolRect(0, oben * 0.47 + 0.16, -2.8, r * 1.02, 2.1, fels.tief, { rings: 0.4 });
  for (const [x, k] of [[-3.4, 0.5], [-2, 1.7], [-0.3, 0.45], [0.6, 0.6], [1.9, 1.3], [3.3, 0.5]]) {
    const y = oben * 0.47 + 0.17;
    wasserband(b, [[x, y, -2.1, k], [x, y - 0.06, -1.72, k], [x, y - 0.9, -1.44, k * 1.05], [x, 0.3, -1.14, k * 1.2]], { tempo: 5, phase: x });
  }
  for (const [i, x] of [-4.3, -2.75, -1, 0.15, 1.15, 2.75, 4.1].entries()) findling(b, [x, oben * 0.47 + 0.05, -1.95], 0.55, i % 3 ? fels.moos : fels.gneis, i);
  for (const [i, [x, t, z]] of [[-3.5, 0.62, -4.6], [0.4, 0.68, -5], [3.6, 0.62, -4.6], [-2.6, 0.86, -6.1], [2.6, 0.84, -6]].entries()) findling(b, [x, oben * t, z], 0.75, i % 2 ? fels.moos : fels.nass, i + 3);
  tosbecken(b, 0, -0.2, [r * 0.66, 1.3], [fels.moos, fels.gneis, fels.nass]);
  gischt(b, [[-2, 0.4, -0.9, 0.9], [1.9, 0.4, -0.9, 0.8], [-1.4, oben * 0.47 + 0.2, -3.4, 0.7], [2, oben * 0.47 + 0.2, -3.4, 0.6]]);
  for (const [x, y, z, k] of [[-0.8, 0.5, -3, 0.9], [-0.72, 0.85, -7.6, 1.1], [0.76, 0.6, -4.2, 1], [0.66, 0.92, -8, 1.2], [-0.3, 0.95, -8.6, 0.9]]) busch(b, x * r, y * H, z, k);
  if (!lod) for (const s of [-1, 1]) F.rod([s * r * 0.62, H * 0.9, -8.6], [s * r * 0.66, H * 0.9 + 0.8, -8.7], 0.06, HOLZ.grau, { caps: true });
}

/** Rheinfall: breit und niedrig, weiß über die ganze Breite. Aus dem Wasser ragen zwei Felsen, auf dem hohen weht die Fahne. */
function rheinfall(b, w, h) {
  const { F, lod } = b;
  const r = w / 2;
  const H = h * 0.5;
  const kante = [-1, -0.9, -0.76, -0.6, -0.42, -0.24, -0.06, 0.12, 0.3, 0.48, 0.64, 0.78, 0.9, 1].map((x, i, l) => [x, i === 0 || i === l.length - 1 ? 0.05 : i === 1 || i === l.length - 2 ? 1.05 : 0.86]);
  const reihen = [[0, -2.2], [0.24, -3.1], [0.5, -4], [0.74, -5.1], [0.9, -6], [1, -7.4], [1.01, -10.4], [0, -11.8]];
  const nass = x => Math.abs(x) < r * 0.82;
  felswand(b, { spalten: kante.map(([x, t]) => [x * r, t * H]), reihen, zacken: 0.9, ruhig: nass, farbe: (i, j) => {
    if (i < 1 || i > 11) return P.grass[1 + (i + j) % 2];
    return [fels.gneis, fels.nass, fels.gneishell][(i + j) % 3];
  } });
  const T = H * 0.86;
  const strom = (x, breit, phase) => wasserband(b, reihen.slice(0, 7).reverse().map(([t, z], k) => [x, T * min(t, 1) + 0.16 + (k === 6 ? 0.14 : 0), z + 0.16, breit]), { tempo: 8, phase });
  strom(-r * 0.545, r * 0.46, 0);
  strom(r * 0.04, r * 0.4, 0.5);
  strom(r * 0.565, r * 0.42, 0.9);
  // Unten das türkisgrüne Becken
  F.cyl(0, 0, -0.9, 1, 1, 0.09, kai.grund, { seg: 20, sx: r * 0.86, sz: 2.5 });
  b.W.pool(0, 0.3, -0.9, 1, fels.tief, { sx: r * 0.86, sz: 2.5, seg: lod ? 14 : 28, rings: 0.9 });
  const n = lod ? 12 : 22;
  for (let i = 0; i <= n; i++) { const a = -PI * 0.55 + PI * 1.1 * i / n; findling(b, [sin(a) * r * 0.86, 0.12, -0.9 + cos(a) * 2.5], 0.4 + 0.3 * zufall(i, 11), [fels.gneis, fels.gneishell, fels.kalk][i % 3], i); }
  gischt(b, Array.from({ length: 11 }, (_, i) => [(-0.76 + 0.152 * i) * r, 0.4, -1.9 + 0.3 * (i % 2), 1.3 + 0.5 * zufall(i, 9)]));
  // Die beiden Felsen im Fall
  for (const [x, k, hoch] of [[-r * 0.235, 2, h - 3.4], [r * 0.3, 1.6, h - 5.2]]) {
    felsblock(b, [x, -4.2], k * 1.2, hoch, x > 0 ? 3 : 1);
    for (const [dx, dz, y, g] of [[0.1, 0.05, 1.02, 0.95], [-0.75, 0.1, 0.86, 0.75], [0.8, 0.25, 0.8, 0.7], [0.2, 0.8, 0.7, 0.6]]) busch(b, x + dx * k, hoch * y, -4.2 + dz * k, g);
  }
  const x = -r * 0.235;
  F.cyl(x - 0.5, h - 3.6, -4.2, 0.06, 0.05, 3.55, P.chalk, { seg: 6 });
  F.quad([x - 0.5, h - 0.15, -4.2], [x - 0.5, h - 1.35, -4.2], [x + 0.7, h - 1.42, -4.05], [x + 0.7, h - 0.22, -4.05], P.red, { beide: true });
  if (!lod) for (const [bx, by] of [[0.7, 0.2], [0.2, 0.7]]) for (const s of [-0.05, 0.05]) b.at(x + 0.1, h - 0.785, -4.125 + s, 0, () => F.box(0, -by / 2, 0, bx, by, 0.02, P.chalk));
  for (const s of [-1, 1]) for (const [dx, z, k] of [[0.9, -4.4, 1.2], [0.94, -6.6, 1.3], [0.89, -8.6, 1.2]]) busch(b, s * dx * r, H * 0.75, z, k);
}

/** Ein Wasserfall nach seinem Vorbild (Fotos in plan/ORTE.md). */
export function wasserfall(art, w, h) {
  return { ...teil(w, 12, h, b => ({ staubbach, kaskade, stufen, rheinfall })[art](b, w, h)), bekannt: true };
}

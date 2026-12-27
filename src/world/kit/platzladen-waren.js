// Waren und Zeichen der Läden an der Parklücke (platzladen.js): was auf Tresen und Regal liegt, was vor der Brüstung steht
// und das große Zeichen am Giebel oder auf dem Dach. Daran erkennt man den Laden von Weitem, auch wo das Schild noch zu klein
// ist. Vieles davon kennt man aus SkylineTV LIVE: der Frosch aus der gemischten Tüte, genau 15 Pommes, drei Bananen und eine
// Tomate, die Blume ohne Topf, die Verkehrsschilder aus Holz (data-platzladen.js LADEN_SZENE, dort stehen die Quellen).
//
// Alles ist auch von hinten zu, denn beim Einkauf blickt eine Kamera an dem Menschen hinter dem Tresen vorbei nach draußen
// (scenes/marktkauf.js).
import { PAL, CITY, mix, einheit } from './citycore.js';
import { verkaufsstand } from './marktware.js';
import { kissen, strauss } from './blumen.js';
import { LICHT, leuchtschrift } from './leuchtschrift.js';

const TAU = Math.PI * 2;
const WEISS = PAL.frame;
/** Maße des Ladens: Breite der Front, Tiefe, Wandhöhe, Oberkante des Tresens, Unterkante des Sturzes. */
export const LADEN = { w: 3.2, t: 2.2, h: 3.04, tresen: 1.06, sturz: 2.2 };
/** Tafel für gemalte Lettern über der Markise: Breite, halbe Strichbreite im Verhältnis zur Schrifthöhe. */
export const TAFEL = { w: 2.96, dick: 0.085 };
const TRESEN = LADEN.tresen;
/** Die zwei Regale an der Rückwand: Oberkante des Bretts und Mitte. */
export const REGAL = [1.34, 1.76];
export const REGAL_Z = 0.25 - LADEN.t;

// --- Formen ----------------------------------------------------------------------------------------------------------
/** So viele Ecken hat etwas Rundes: von Weitem fern, sonst nah (dort steht die Kamera beim Einkauf). */
export const rund = (b, fern, nah) => (b.lod ? fern : nah);
/** Reihe von n Dingen über die Breite: teil(x, i). */
const reihe = (n, breit, teil, mitte = 0) => {
  for (let i = 0; i < n; i++) teil(mitte - breit / 2 + (breit * (i + 0.5)) / n, i);
};
/** Regelmäßiges Vieleck (oder Kreis) in der xy-Ebene um den Ursprung. */
const vieleck = (r, n, dreh = 0, sy = 1) => Array.from({ length: n }, (_, i) => [Math.sin(dreh + (i / n) * TAU) * r, Math.cos(dreh + (i / n) * TAU) * r * sy]);

/**
 * Strang entlang der Punkte pts ([x, y, z], weich verbunden, hauptsächlich in der xy-Ebene): r(t) sein Radius, an beiden
 * Enden rund geschlossen. n: Zahl der Stücke, ecken: Teilung des Rings.
 */
function strang(P, pts, r, col, { je = 5, n = (pts.length - 1) * je, ecken = 7, k } = {}) {
  const punkt = (t) => {
    const u = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(u));
    const f = u - i;
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((j) => pts[Math.min(pts.length - 1, Math.max(0, j))]);
    return [0, 1, 2].map((s) => 0.5 * (2 * b[s] + (c[s] - a[s]) * f + (2 * a[s] - 5 * b[s] + 4 * c[s] - d[s]) * f * f + (3 * b[s] - a[s] - 3 * c[s] + d[s]) * f ** 3));
  };
  const [O, N, I] = [[], [], []];
  const ring = (p, u, v, T, rr, kipp) => {
    for (let j = 0; j < ecken; j++) {
      const w = (j / ecken) * TAU;
      const d = [0, 1, 2].map((s) => u[s] * Math.cos(w) + v[s] * Math.sin(w));
      O.push(...p.map((q, s) => q + d[s] * rr));
      N.push(...einheit(...d.map((q, s) => q * (1 - Math.abs(kipp)) + T[s] * kipp)));
    }
  };
  let ringe = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = punkt(t);
    const [a, q] = [punkt(Math.max(0, t - 0.002)), punkt(Math.min(1, t + 0.002))];
    const T = einheit(q[0] - a[0], q[1] - a[1], q[2] - a[2]);
    const u = einheit(T[1], -T[0], 0);
    const v = [T[1] * u[2] - T[2] * u[1], T[2] * u[0] - T[0] * u[2], T[0] * u[1] - T[1] * u[0]];
    const rr = r(t);
    // die Kuppen an den Enden: ein kleiner Ring davor
    if (i === 0) ring(p.map((s, j) => s - T[j] * rr * 0.75), u, v, T, rr * 0.45, -0.75);
    ring(p, u, v, T, rr, 0);
    if (i === n) ring(p.map((s, j) => s + T[j] * rr * 0.75), u, v, T, rr * 0.45, 0.75);
    ringe += i === 0 || i === n ? 2 : 1;
  }
  for (let i = 0; i < ringe - 1; i++) {
    for (let j = 0; j < ecken; j++) {
      const [a, c] = [i * ecken + j, i * ecken + ((j + 1) % ecken)];
      I.push(a, c, c + ecken, a, c + ecken, a + ecken);
    }
  }
  for (let j = 1; j < ecken - 1; j++) {
    const e = (ringe - 1) * ecken;
    I.push(0, j + 1, j, e, e + j, e + j + 1);
  }
  P.mesh(O, N, I, col, k ? { k } : undefined);
}

/** Brezel in der xy-Ebene um den Ursprung, etwa 1,3 s breit und s hoch: unten der dicke Bauch, die Enden liegen vorn darauf. */
function brezel(b, s, { ringe = 30, ecken = 7, salz = 0, col = 0xa8622f } = {}) {
  const halb = [[0, -0.42, 0], [0.34, -0.36, 0], [0.57, -0.08, 0], [0.55, 0.25, 0], [0.31, 0.43, 0], [0.1, 0.27, 0.05], [-0.05, 0.12, 0], [0.04, -0.02, -0.05], [0.2, -0.18, 0.05], [0.33, -0.31, 0.11]];
  const dick = (t) => s * (0.13 - 0.075 * Math.min(1, t * 1.6));
  for (const q of [1, -1]) {
    const pts = halb.map(([x, y, z]) => [q * x * s, y * s, q * z * s * (z > 0.1 ? q : 1)]);
    strang(b.F, pts, dick, col, { n: ringe, ecken });
  }
  for (let i = 0; i < salz; i++) {
    const w = -1.05 + (2.1 * (i + 0.5)) / salz;
    const [x, y] = [Math.sin(w) * 0.47 * s, (-0.05 - Math.cos(w) * 0.36 + (i % 2 ? 0.035 : -0.03)) * s];
    b.xf([x, y, (0.105 - 0.035 * Math.abs(w)) * s], [0.4, 0.3 * i, i], 1, () => b.F.box(0, 0, 0, 0.045 * s, 0.045 * s, 0.045 * s, WEISS));
  }
}

/** Banane um den Ursprung in der xy-Ebene, l lang, der Bauch nach unten. */
function banane(b, l, { je = 3, ecken = 6 } = {}) {
  const pts = [[-0.5, 0.2, 0], [-0.36, -0.02, 0], [0, -0.13, 0], [0.34, -0.03, 0], [0.47, 0.16, 0]].map((p) => p.map((v) => v * l));
  strang(b.F, pts, (t) => l * (0.04 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.05)) ** 0.7), 0xf4c93a, { je, ecken });
  strang(b.F, [pts[4], [0.51 * l, 0.27 * l, 0]], () => l * 0.034, 0x8a7a34, { je: 1, ecken: 5 });
  b.F.ball(-0.51 * l, 0.22 * l, 0, l * 0.042, 0x5a4326, { ws: 5, hs: 2 });
}

/** Waffeltüte mit der Spitze bei y, oben Radius r, h hoch. */
function waffel(b, x, y, z, r, h, seg) {
  b.F.lathe(x, y, z, [[r * 0.08, 0], [r * 0.95, h * 0.93], [r * 1.06, h * 0.95], [r * 1.06, h]], [0xd9a05e, 0xc98a45, 0xc98a45], { seg, ks: [0.8, 1.02, 1, 1.05], bottom: true });
}
/** Eiskugel mit Rand, Mitte bei y. */
const kugel = (b, x, y, z, r, col, seg) => b.F.lathe(x, y, z, [[r * 0.7, -r * 0.62], [r * 1.06, -r * 0.52], [r * 1.02, -r * 0.2], [r * 0.92, r * 0.4], [r * 0.55, r * 0.84], [0, r]], col, { seg, crease: -1, ks: [0.8, 0.86, 0.95, 1.02, 1.08, 1.1] });

/** Papiertüte mit gezacktem Rand: Fuß bei (x, y, z), w × d breit, h hoch, ein Fragezeichen vorn und hinten. */
function tuete(b, x, y, z, w, h, d, ry, col, strich, zacken = 4) {
  const { F } = b;
  b.at(x, y, z, ry, () => {
    F.frust(0, 0, 0, w * 0.94, d * 0.94, w, d, h, col, { skip: 'tb', g: [0.88, 1.05] });
    // Zacken an allen vier Kanten, innen dunkel
    for (const [m, ry1, br] of [[d / 2, 0, w], [w / 2, Math.PI / 2, d], [d / 2, Math.PI, w], [w / 2, -Math.PI / 2, d]]) {
      b.at(0, h, 0, ry1, () => {
        for (let i = 0; i < zacken; i++) {
          const [a, c] = [-br / 2 + (br * i) / zacken, -br / 2 + (br * (i + 1)) / zacken];
          const s = [(a + c) / 2, (br / zacken) * 0.5, m];
          F.tri([a, 0, m], [c, 0, m], s, col, { k: 1.05 });
          F.tri([c, 0, m], [a, 0, m], s, col, { k: 0.75 });
        }
      });
    }
    F.quad([-w / 2, h - 0.004, d / 2], [w / 2, h - 0.004, d / 2], [w / 2, h - 0.004, -d / 2], [-w / 2, h - 0.004, -d / 2], mix(col, 0x3a2a1a, 0.55));
    const hoch = h * 0.52;
    for (const s of [1, -1]) b.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => leuchtschrift(b, '?', 0, h * 0.2, d * 0.5 + 0.012, hoch, strich, { teil: F, dick: 0.1 }));
  });
}

/** Buchreihe von x0 bis x1 auf dem Brett y (Rücken nach vorn). */
function buecher(b, x0, x1, y, z, saat = 0) {
  const cols = [0xb5443a, 0x3f6fa8, 0xe9b84a, 0x3f7d55, 0xe8d9b8, 0x7a4a6e, 0x4f8a8b, 0xd8783d];
  let x = x0;
  for (let i = 0; x < x1 - 0.05; i++) {
    const w = 0.05 + ((i * 7 + saat) % 5) * 0.012;
    const h = 0.23 + ((i * 11 + saat * 3) % 7) * 0.016;
    b.F.box(x + w / 2, y, z, w - 0.005, h, 0.17, cols[(i * 3 + saat) % cols.length], { skip: 'kb' });
    if ((i + saat) % 3 === 0) b.F.rect(x + w / 2, y + h * 0.66, z + 0.087, w - 0.005, 0.03, WEISS);
    x += w;
  }
}

/** Kiste aus Latten mit einer Fläche nach vorn (gekippt um kipp): fuell(b) legt Ware auf ihren Boden (y = 0, x ± w/2, z ± d/2). */
function stiege(b, x, y, z, w, d, kipp, fuell, col = CITY.wood) {
  const { F } = b;
  b.xf([x, y, z], [kipp, 0, 0], 1, () => {
    F.box(0, -0.13, 0, w, 0.03, d, col, { k: 0.8 });
    for (const s of [-1, 1]) {
      F.box(s * (w / 2 - 0.012), -0.1, 0, 0.024, 0.14, d, col);
      F.box(0, -0.1, s * (d / 2 - 0.012), w - 0.048, 0.14, 0.024, col, { k: 0.94 });
    }
    fuell();
  });
}
/** 3 × 2 runde Früchte in einer Stiege. */
const fruechte = (b, w, d, r, cols) => {
  for (let i = 0; i < 6; i++) b.F.ball(((i % 3) - 1) * w * 0.29, 0.01 + (i % 2) * 0.012, (i < 3 ? -1 : 1) * d * 0.21, r, cols[i % cols.length], { ws: 7, hs: 4 });
};
/** Kleiner Blumentopf fürs Regal: ein Polster mit drei Blüten. */
function topf(b, x, y, z, r, h, bluete, col) {
  b.F.lathe(x, y, z, [[r * 0.7, 0], [r * 1.02, h * 0.8], [r * 1.02, h]], col, { seg: 7, ks: [0.8, 0.98, 1.08], top: false });
  kissen(b, x, y + h * 0.9, z, r * 1.2, r * 1.1, CITY.leaf, { klein: true });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + x * 5;
    b.F.bluete([x + Math.sin(a) * r * 0.6, y + h * 0.9 + r * 1.05, z + Math.cos(a) * r * 0.6], einheit(Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5 + 0.5), r * 0.62, bluete, a, 1);
  }
}

// --- Waren -----------------------------------------------------------------------------------------------------------
// Auf dem Tresen bleibt die Mitte frei (dort steht der Mensch dahinter, davor Mini Adam), im Regal reicht nichts weiter als
// 13 cm nach vorn (dahinter steht eine Kamera), vor der Brüstung nichts höher als der Tresen.
const TEIG = [0xb8733a, 0xc98a45, 0xa8622f];
const EIS = [0x7cc7ee, 0xf4a6c0, 0xf6e3b8, 0x9a6a48, 0xb9dbb9];
const OBST = { tomate: 0xd9452f, orange: 0xf0932c, apfel: 0x9cc24a, gurke: 0x4f8f45, birne: 0xc9c04a };
const laib = (b, x, y, z, r, ry = 0, col = TEIG[0]) => b.at(x, y, z, ry, () => {
  b.F.ball(0, r * 0.62, 0, r, col, { sx: 1.45, sy: 0.72, ws: 9, hs: 5 });
  for (const q of [-0.6, 0, 0.6]) b.xf([q * r, r * 1.29 - Math.abs(q) * r * 0.12, 0], [0, 0.5, -q * 0.3], 1, () => b.F.box(0, 0, 0, r * 0.12, r * 0.06, r * 0.9, 0xe9c795, { skip: 'b' }));
});
const flasche = (b, x, y, z, col, kappe, h = 0.3, r = 0.05) => b.F.lathe(x, y, z, [[r, 0], [r, h * 0.55], [r * 0.4, h * 0.78], [r * 0.4, h * 0.9], [r * 0.52, h * 0.9], [r * 0.52, h]], [col, col, col, kappe, kappe], { seg: 8, ks: [0.85, 1, 1.05, 1, 1, 1.05] });
const dose = (b, x, y, z, col, h = 0.15, r = 0.045) => b.F.lathe(x, y, z, [[r * 0.86, 0], [r, h * 0.1], [r, h * 0.88], [r * 0.82, h]], [PAL.steel, col, PAL.steel], { seg: 8, top: true });
const glas = (b, x, y, z, inhalt, r = 0.1, h = 0.24) => {
  b.G.lathe(x, y, z, [[r * 0.94, 0], [r, h * 0.12], [r, h * 0.78], [r * 0.78, h * 0.88]], [inhalt, inhalt, 0xdfeaf0], { seg: 10, top: false });
  b.F.lathe(x, y + h * 0.88, z, [[r * 0.84, 0], [r * 0.84, h * 0.1], [r * 0.2, h * 0.16], [r * 0.2, h * 0.24]], PAL.red, { seg: 10 });
};
const tasse = (b, x, y, z, col, r = 0.055) => {
  b.F.lathe(x, y, z, [[r * 1.7, 0], [r * 1.8, 0.014], [r * 0.6, 0.016], [r * 0.9, 0.05], [r, 0.1], [r * 0.88, 0.1], [r * 0.86, 0.088]], [WEISS, WEISS, col, col, col, col], { seg: 10, top: false, bottom: true });
  b.F.disc(x, y + 0.09, z, r * 0.94, 0x6b3f24, { up: true, seg: 10 });
};
const schachtel = (b, x, y, z, w, h, d, col, band) => {
  b.F.box(x, y, z, w, h, d, col, { skip: 'b' });
  if (band !== undefined) b.F.rect(x, y + h * 0.28, z + d / 2 + 0.003, w, h * 0.34, band);
};
/** Bund aus n Bananen, am Stiel zusammen. */
const bund = (b, x, y, z, l, n, ry = 0) => b.at(x, y, z, ry, () => {
  for (let i = 0; i < n; i++) b.xf([0, l * 0.16, (i - (n - 1) / 2) * l * 0.13], [0.35 * (i - (n - 1) / 2), 0, 0], 1, () => banane(b, l, { je: 2, ecken: 5 }));
});
const megafon = (b, x, y, z, ry) => b.xf([x, y, z], [0, ry, Math.PI / 2 - 0.12], 1, () => {
  b.F.lathe(0, 0, 0, [[0.05, -0.12], [0.06, 0.02], [0.08, 0.06], [0.15, 0.24], [0.17, 0.25], [0.12, 0.2], [0.03, 0.1]], [WEISS, PAL.red, WEISS, WEISS, PAL.red, 0x8a4a2a], { seg: 12, bottom: true, top: false });
});

/** farben: Markise (und Kacheln, Tür), innen: Wände im Laden, schild: Feld im Atlas und seine Breite, oder lettern: Text, Höhe, Tafel, Schrift. */
export const ARTEN = {
  LaFamila: verkaufsstand(TRESEN, REGAL, REGAL_Z, reihe),
  // „Zum Unfreundlichen“, Chicago. Neon und Rauten wie am Tresen auf eddebevics.com/about/,
  // am Platz als kleiner Verkauf mit eigenem Schriftzug. MZrSvK8ITH8, 17.07.2024, 1:22 und 11:09.
  Diner: {
    farben: [0xcc2638, WEISS], innen: 0xbfeae0, lettern: ['ZUM UNFREUNDLICHEN', 0.172, 0x10374a, WEISS],
    waren(b) {
      const { F } = b;
      // Milchgläser, Kaffeetassen und das Rautenmuster an der Rückwand
      reihe(9, 2.84, (x, i) => {
        F.extrude([[x, 1.8], [x + 0.15, 2.06], [x, 2.32], [x - 0.15, 2.06]], -2.08, -2.07, i % 2 ? 0x26878b : WEISS, { caps: 'f', sides: false });
        tasse(b, x, REGAL[0], REGAL_Z, i % 2 ? PAL.red : WEISS);
        F.lathe(x, REGAL[1], REGAL_Z, [[0.065, 0], [0.026, 0.025], [0.042, 0.08], [0.08, 0.25]], [PAL.steel, PAL.steel, i % 2 ? 0xf099ac : WEISS], { seg: 8 });
        F.ball(x, REGAL[1] + 0.25, REGAL_Z, 0.074, WEISS, { ws: 7, hs: 4, sy: 0.8 });
        F.rod([x, REGAL[1] + 0.26, REGAL_Z], [x + 0.055, REGAL[1] + 0.39, REGAL_Z], 0.011, PAL.red, { seg: 5 });
      });
      // Die Mitte bleibt für die Abstimmung frei. Senf und Ketchup links, rechts der Burger.
      for (const [i, farbe] of [PAL.red, CITY.gold].entries()) flasche(b, -1.19 + i * 0.22, TRESEN, 0.11, farbe, WEISS, 0.32, 0.08);
      F.lathe(1.09, TRESEN, 0.12, [[0.23, 0], [0.26, 0.035], [0.18, 0.04], [0.19, 0.1], [0.21, 0.12], [0.19, 0.14], [0.2, 0.21], [0.18, 0.24], [0.19, 0.27], [0.14, 0.33], [0, 0.35]],
        [WEISS, WEISS, TEIG[0], 0x81b236, 0x81b236, 0x693121, PAL.red, TEIG[0], TEIG[0], TEIG[0]], { seg: 12 });
    },
    zeichen(b) {
      const { F, L } = b;
      // Aufgeständerte Leuchtreklame, an beiden Seiten auch vom Gehweg aus lesbar.
      for (const x of [-0.74, 0.74]) F.box(x, 0, 0, 0.085, 0.51, 0.09, PAL.steel);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) F.box(s * (1.21 - j * 0.07), 0.89 - 0.15 * j, 0, 0.65, 0.095, 0.1, 0x21a4ab);
      F.extrude([[-1.28, 1.37], [0, 1.18], [1.28, 1.37], [1.07, 0.32], [0, 0.15], [-1.07, 0.32]], -0.09, 0.09, 0x0d3347);
      for (const ry of [0, Math.PI]) b.at(0, 0, 0, ry, () => {
        F.extrude([[-1.19, 1.28], [0, 1.11], [1.19, 1.28], [1, 0.39], [0, 0.23], [-1, 0.39]], 0.09, 0.115, 0xc4223d);
        leuchtschrift(b, 'DINER', 0, 0.51, 0.126, 0.47, LICHT.warm);
        if (!b.lod) for (const x of [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) L.ball(x, 0.32 + Math.abs(x) * 0.135, 0.12, 0.027, LICHT.stern, { ws: 6, hs: 4 });
      });
    },
  },
  Bakery: {
    farben: [0xd98a3c, WEISS], innen: 0xf6dca6, schild: ['bakery', 2.66],
    waren(b) {
      const { F } = b;
      reihe(5, 2.6, (x, i) => laib(b, x, REGAL[0], REGAL_Z, 0.12, (i % 3) * 0.2 - 0.2, TEIG[i % 3]));
      reihe(9, 2.6, (x, i) => F.ball(x, REGAL[1] + 0.07, REGAL_Z, 0.105, TEIG[(i + 1) % 3], { ws: 8, hs: 4, sy: 0.74 }));
      // links Semmeln auf dem Brett, rechts ein Tortenboden auf seinem Ständer
      F.rbox(-0.98, TRESEN, 0.12, 0.8, 0.03, 0.42, 0.05, CITY.woodDark, { seg: 2 });
      for (let i = 0; i < 7; i++) F.ball(-1.26 + (i % 4) * 0.185 + (i > 3 ? 0.09 : 0), TRESEN + 0.07, i > 3 ? 0.22 : 0.05, 0.09, TEIG[(i * 2) % 3], { ws: 8, hs: 4, sy: 0.68 });
      F.lathe(0.98, TRESEN, 0.1, [[0.13, 0], [0.04, 0.03], [0.04, 0.12], [0.24, 0.14], [0.24, 0.16]], WEISS, { seg: 14 });
      F.lathe(0.98, TRESEN + 0.16, 0.1, [[0.2, 0], [0.21, 0.04], [0.2, 0.08], [0.17, 0.085], [0.165, 0.05]], [0xd9a05e, 0xc98a45, 0xd9a05e, 0xe9c795], { seg: 14, top: false });
      F.disc(0.98, TRESEN + 0.21, 0.1, 0.17, 0xf0d29a, { up: true, seg: 14 });
      // Brezeln an der Stange unter dem Sturz
      F.rod([-1.4, LADEN.sturz - 0.05, -0.12], [1.4, LADEN.sturz - 0.05, -0.12], 0.012, PAL.darkMetal, { seg: 4 });
      for (const x of [-1.18, -0.76, 0.76, 1.18]) b.at(x, LADEN.sturz - 0.2, -0.12, 0, () => brezel(b, 0.27, { ringe: 13, ecken: 5 }));
    },
    zeichen(b) {
      b.at(0, 0.62, 0, 0, () => brezel(b, 1.16, b.lod ? { ringe: 9, ecken: 4 } : { ringe: 30, ecken: 8, salz: 14 }));
    },
  },
  Ice: {
    farben: [0xf4a6c0, WEISS], innen: 0xd3eef0, schild: ['ice', 2.66],
    waren(b) {
      const { F } = b;
      // Wannen mit Eis in einer weißen Theke, links und rechts, dazu Waffeln im Ständer
      for (const s of [-1, 1]) {
        F.rbox(s * 0.98, TRESEN, 0.12, 0.92, 0.13, 0.46, 0.05, WEISS, { seg: 2 });
        for (let i = 0; i < 6; i++) {
          const [x, z] = [s * 0.98 + ((i % 3) - 1) * 0.28, i < 3 ? 0.01 : 0.23];
          F.ball(x, TRESEN + 0.125, z, 0.115, EIS[(i + (s > 0 ? 3 : 0)) % 5], { lat: [0, Math.PI / 2], ws: 9, hs: 3, sy: 0.72 });
        }
      }
      reihe(7, 2.6, (x, i) => {
        waffel(b, x, REGAL[0], REGAL_Z, 0.075, 0.2, 7);
        kugel(b, x, REGAL[0] + 0.245, REGAL_Z, 0.085, EIS[i % 5], 8);
      });
      reihe(7, 2.6, (x, i) => {
        F.lathe(x, REGAL[1], REGAL_Z, [[0.06, 0], [0.015, 0.02], [0.015, 0.07], [0.075, 0.17]], 0xcfe4ee, { seg: 8, top: false });
        kugel(b, x, REGAL[1] + 0.2, REGAL_Z, 0.078, EIS[(i * 2 + 1) % 5], 8);
      });
    },
    zeichen(b) {
      const seg = rund(b, 7, 16);
      b.xf([0, 0.02, 0], [0, 0, -0.1], 1, () => {
        waffel(b, 0, 0, 0, 0.32, 0.78, seg);
        for (const [x, y, z, c] of [[-0.17, 0.86, 0.05, EIS[1]], [0.19, 0.88, 0.02, EIS[2]], [0.02, 1.12, 0, EIS[0]]]) kugel(b, x, y, z, 0.235, c, seg);
        if (b.lod) return;
        // Waffelmuster: zwei Scharen von Rillen, dazu eine Kirsche
        for (const q of [-1, 1]) for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          const p = (h, w) => [Math.sin(w) * (0.028 + 0.38 * h), h, Math.cos(w) * (0.028 + 0.38 * h)];
          for (let j = 0; j < 2; j++) b.F.rod(p(0.06 + j * 0.33, a + q * j * 0.55), p(0.39 + j * 0.33, a + q * (j + 1) * 0.55), 0.013, 0xb8763a, { seg: 3 });
        }
        b.F.ball(0.03, 1.39, 0.02, 0.07, PAL.red, { ws: 8, hs: 5 });
        strang(b.F, [[0.03, 1.44, 0.02], [0.06, 1.52, 0.02], [0.13, 1.57, 0.02]], () => 0.01, 0x5a7a34, { je: 2, ecken: 4 });
      });
    },
  },
  Cafe: {
    farben: [0x8a5a3c, 0xf3e2c0], innen: 0xf3dfc0, schild: ['cafe', 2.66],
    waren(b) {
      const { F, G } = b;
      // links die Kaffeemaschine, rechts Kuchen unter der Haube
      G.rbox(-1.0, TRESEN + 0.04, 0.04, 0.66, 0.34, 0.34, 0.06, 0xc9d3d9, { seg: 2 });
      F.box(-1.0, TRESEN, 0.12, 0.62, 0.05, 0.4, PAL.darkMetal);
      G.rbox(-1.0, TRESEN + 0.38, 0.04, 0.7, 0.05, 0.38, 0.05, PAL.red, { seg: 2 });
      for (const s of [-1, 1]) {
        F.cyl(-1.0 + s * 0.15, TRESEN + 0.2, 0.25, 0.045, 0.045, 0.05, PAL.darkMetal, { seg: 8, bottom: true });
        F.rod([-1.0 + s * 0.15, TRESEN + 0.22, 0.25], [-1.0 + s * 0.15, TRESEN + 0.2, 0.41], 0.016, 0x5a4030, { seg: 5, caps: true });
        tasse(b, -1.0 + s * 0.15, TRESEN + 0.05, 0.26, WEISS, 0.045);
      }
      // (die Tassen obendrauf stehen auf dem Kopf)
      reihe(4, 0.54, (x) => F.lathe(x, TRESEN + 0.43, 0.02, [[0.05, 0], [0.035, 0.08]], WEISS, { seg: 7 }), -1.0);
      F.lathe(0.96, TRESEN, 0.1, [[0.13, 0], [0.03, 0.03], [0.03, 0.09], [0.25, 0.11], [0.25, 0.125]], WEISS, { seg: 14 });
      F.lathe(0.96, TRESEN + 0.125, 0.1, [[0.19, 0], [0.19, 0.06], [0.19, 0.08], [0.19, 0.15], [0.17, 0.17]], [0x7a4a2a, 0xf6e3b8, 0x7a4a2a, 0x5a3420], { seg: 14 });
      for (let i = 0; i < 6; i++) F.ball(0.96 + Math.sin(i * 1.047) * 0.13, TRESEN + 0.315, 0.1 + Math.cos(i * 1.047) * 0.13, 0.028, PAL.red, { ws: 6, hs: 3 });
      tasse(b, 1.36, TRESEN, 0.24, 0x7cc7ee);
      // im Regal Bananensaft und Tassen
      reihe(9, 2.6, (x) => flasche(b, x, REGAL[1], REGAL_Z, 0xf4d25a, 0x4f8f45, 0.32, 0.06));
      reihe(8, 2.6, (x, i) => tasse(b, x, REGAL[0], REGAL_Z, [WEISS, 0xd9a05e, 0x7cc7ee, PAL.red][i % 4], 0.058));
    },
    zeichen(b) {
      const { F, G } = b;
      const seg = rund(b, 8, 18);
      // ein Glas Bananensaft mit Trinkhalm, daran eine Banane
      G.lathe(-0.08, 0, 0, [[0.24, 0], [0.27, 0.05], [0.335, 0.78], [0.36, 1.02]], [0xdfeaf0, 0xf8d458, 0xe9f4f8], { seg, ks: [0.8, 0.95, 1.05, 1.1], top: false });
      F.disc(-0.08, 0.79, 0, 0.34, 0xfbe28c, { up: true, seg });
      F.rod([-0.18, 0.4, -0.02], [0.02, 1.36, 0.04], 0.035, PAL.red, { seg: rund(b, 4, 8), caps: 'end' });
      b.xf([0.36, 0.42, 0.18], [0.1, 0.15, 1.2], 1, () => banane(b, 0.92, b.lod ? { je: 1, ecken: 4 } : { je: 5, ecken: 8 }));
      if (b.lod) return;
      for (const h of [0.5, 0.74, 0.98, 1.2]) F.rod([-0.18 + (h - 0.4) * 0.208, h, -0.02 + (h - 0.4) * 0.0625], [-0.18 + (h - 0.34) * 0.208, h + 0.07, -0.02 + (h - 0.34) * 0.0625], 0.042, WEISS, { seg: 8, caps: true });
      F.rbox(-0.08, -0.06, 0, 0.74, 0.08, 0.6, 0.1, CITY.wood, { seg: 2, bottom: true });
    },
  },
  Kiosk: {
    farben: [0x4fae6a, WEISS], innen: 0xfbe9b4, schild: ['kiosk', 2.66],
    waren(b) {
      const { F } = b;
      // Naschgläser, Zeitungen, Tüten an der Stange
      [[-1.28, PAL.red], [-1.02, 0xf4c93a], [-0.76, 0x4fae6a]].forEach(([x, c]) => glas(b, x, TRESEN, 0.14, c));
      for (let i = 0; i < 5; i++) b.at(0.92, TRESEN + i * 0.03, 0.12, (i % 3) * 0.05 - 0.05, () => F.box(0, 0, 0, 0.42, 0.028, 0.3, i % 2 ? 0xe4dfd2 : WEISS, { skip: 'b' }));
      b.xf([0.92, TRESEN + 0.151, 0.12], [-Math.PI / 2, 0, 0.05], 1, () => {
        F.rect(0, 0.06, 0, 0.36, 0.05, CITY.ink);
        F.rect(-0.09, -0.11, 0, 0.17, 0.14, 0x9fb8c4);
        for (let i = 0; i < 4; i++) F.rect(0.1, -0.1 + i * 0.036, 0, 0.16, 0.016, 0xa7a29a);
      });
      F.lathe(1.34, TRESEN, 0.12, [[0.08, 0], [0.09, 0.12], [0.07, 0.16]], PAL.awning[1], { seg: 8 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const p = [1.34 + Math.sin(a) * 0.12, TRESEN + 0.32 + (i % 2) * 0.05, 0.12 + Math.cos(a) * 0.12];
        F.rod([1.34 + Math.sin(a) * 0.03, TRESEN + 0.14, 0.12 + Math.cos(a) * 0.03], p, 0.008, WEISS, { seg: 3 });
        F.ball(...p, 0.045, [PAL.red, 0xf4c93a, 0x4fae6a, 0xf4a6c0, PAL.orange, 0x7cc7ee][i], { ws: 6, hs: 4 });
      }
      F.rod([-1.4, LADEN.sturz - 0.05, -0.12], [1.4, LADEN.sturz - 0.05, -0.12], 0.012, PAL.darkMetal, { seg: 4 });
      [-1.26, -1.0, -0.74, 0.74, 1.0, 1.26].forEach((x, i) => {
        const c = [PAL.red, 0xf2b632, 0x3f8fd0, 0x4fae6a, PAL.orange, 0xb07cc6][i];
        F.box(x, LADEN.sturz - 0.36, -0.12, 0.2, 0.3, 0.07, c);
        for (const s of [-1, 1]) F.box(x, LADEN.sturz - (s > 0 ? 0.075 : 0.38), -0.12, 0.206, 0.022, 0.018, WEISS);
        for (const s of [1, -1]) b.at(x, LADEN.sturz - 0.2, -0.12, s > 0 ? 0 : Math.PI, () => F.disc(0, 0, 0.038, 0.06, 0xf6e3b8, { seg: 8 }));
      });
      reihe(12, 2.6, (x, i) => dose(b, x, REGAL[1], REGAL_Z + 0.03, [PAL.red, 0x3f8fd0, 0xf2b632, 0x4fae6a][i % 4], 0.17, 0.052));
      reihe(8, 2.6, (x, i) => schachtel(b, x, REGAL[0], REGAL_Z, 0.26, 0.16 + (i % 3) * 0.05, 0.16, [0x3f6fa8, 0xf2b632, PAL.red, 0x4f8a8b][i % 4], [WEISS, PAL.red, 0xf6e3b8, 0xf2b632][i % 4]));
      // Zeitschriften vor der Brüstung
      for (const s of [-1, 1]) b.xf([s * 1.06, 0.5, 0.2], [-0.24, 0, 0], 1, () => {
        F.box(0, -0.36, -0.03, 0.86, 0.72, 0.03, CITY.woodDark);
        for (let i = 0; i < 8; i++) {
          const [x, y] = [-0.3 + (i % 4) * 0.2, i < 4 ? 0.0 : -0.33];
          const c = [0x7cc7ee, PAL.red, 0xf2b632, WEISS, 0x4fae6a, 0xf4a6c0, 0x3f6fa8, PAL.orange][(i + (s > 0 ? 3 : 0)) % 8];
          F.box(x, y, 0.005, 0.17, 0.27, 0.03, c, { skip: 'k' });
          F.rect(x, y + 0.19, 0.022, 0.13, 0.045, c === WEISS ? PAL.red : WEISS);
          F.rect(x, y + 0.04, 0.022, 0.1, 0.1, mix(c, 0x3a3f47, 0.35));
        }
        for (const y of [-0.36, -0.03]) F.box(0, y, 0.035, 0.86, 0.05, 0.02, CITY.wood);
      });
    },
    zeichen(b) {
      const { F } = b;
      const [ws, hs] = b.lod ? [8, 4] : [14, 8];
      const [gruen, bauch] = [0x63b04a, 0xcfe08a];
      // ein grüner Weingummifrosch
      F.ball(0, 0.34, 0, 0.44, gruen, { ws, hs, sy: 0.78, sz: 0.84 });
      F.ball(0, 0.32, 0.12, 0.33, bauch, { ws, hs, sy: 0.8, sz: 0.88 });
      F.ball(0, 0.8, 0.03, 0.37, gruen, { ws, hs, sx: 1.14, sy: 0.72, sz: 0.84 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.22, 1.05, 0.06, 0.135, gruen, { ws: rund(b, 6, 12), hs: rund(b, 3, 7) });
        F.ball(s * 0.225, 1.07, 0.125, 0.092, WEISS, { ws: rund(b, 6, 12), hs: rund(b, 3, 6) });
        F.ball(s * 0.225, 1.075, 0.186, 0.045, PAL.ink, { ws: rund(b, 5, 9), hs: rund(b, 2, 5) });
        F.ball(s * 0.46, 0.2, 0.02, 0.2, gruen, { ws: rund(b, 6, 11), hs: rund(b, 3, 6), sy: 0.9, sz: 1.35, k: 0.94 });
        if (b.lod) continue;
        for (const q of [-1, 0, 1]) F.ball(s * 0.36 + q * 0.075, 0.05, 0.36 - Math.abs(q) * 0.03, 0.055, gruen, { ws: 7, hs: 4, sz: 1.5, k: 1.04 });
        F.ball(s * 0.36, 0.86, 0.27, 0.05, 0xf4a6c0, { ws: 7, hs: 4, sz: 0.4 });
      }
      if (!b.lod) strang(F, [[-0.26, 0.76, 0.3], [-0.13, 0.69, 0.35], [0.13, 0.69, 0.35], [0.26, 0.76, 0.3]], () => 0.018, 0x2f5a2c, { je: 4, ecken: 5 });
    },
  },
  Books: {
    farben: [0x3f6fa8, WEISS], innen: 0xdfe6cf, schild: ['books', 3.0],
    waren(b) {
      const { F } = b;
      buecher(b, -1.36, 1.36, REGAL[0], REGAL_Z);
      buecher(b, -1.36, 1.36, REGAL[1], REGAL_Z, 5);
      // Stapel, ein aufgeschlagenes Buch, davor Kisten
      const stapel = (x, z, n, saat) => {
        for (let i = 0; i < n; i++) b.at(x + ((i * 5 + saat) % 3) * 0.012, TRESEN + i * 0.052, z, ((i * 7 + saat) % 5) * 0.1 - 0.2, () => {
          const c = [0xb5443a, 0x3f7d55, 0xe9b84a, 0x3f6fa8, 0x7a4a6e][(i * 2 + saat) % 5];
          F.box(0, 0, 0, 0.3, 0.05, 0.22, c, { skip: 'b' });
          F.box(0.006, 0.008, 0.004, 0.296, 0.034, 0.222, WEISS, { skip: 'tb' });
        });
      };
      stapel(-1.2, 0.1, 5, 1);
      stapel(-0.76, 0.16, 3, 3);
      stapel(1.24, 0.1, 4, 0);
      b.xf([0.76, TRESEN + 0.05, 0.16], [0.25, -0.15, 0], 1, () => {
        F.box(0, -0.03, 0, 0.44, 0.02, 0.3, 0xb5443a);
        for (const s of [-1, 1]) {
          b.xf([s * 0.105, 0, 0], [0, 0, s * 0.1], 1, () => F.box(0, -0.02, 0, 0.2, 0.035, 0.27, WEISS));
          for (let i = 0; i < 5; i++) b.xf([s * 0.105, 0.0165, -0.09 + i * 0.043], [-Math.PI / 2, s * 0.1, 0], 1, () => F.rect(0, 0, 0, 0.15, 0.012, 0xa7a29a));
        }
      });
      for (const s of [-1, 1]) {
        F.box(s * 1.06, 0.14, 0.33, 0.9, 0.42, 0.42, CITY.wood, { skip: 'tb' });
        F.quad([s * 1.06 - 0.45, 0.5, 0.54], [s * 1.06 + 0.45, 0.5, 0.54], [s * 1.06 + 0.45, 0.5, 0.12], [s * 1.06 - 0.45, 0.5, 0.12], 0x5a4030);
        F.box(s * 1.06, 0.3, 0.545, 0.91, 0.03, 0.012, CITY.woodDark, { skip: 'k' });
        for (let i = 0; i < 9; i++) {
          const c = [0x3f6fa8, 0xe8d9b8, 0xb5443a, 0x4f8a8b, 0xe9b84a, 0x7a4a6e][(i * 5 + (s > 0 ? 2 : 0)) % 6];
          b.xf([s * 1.06 - 0.36 + i * 0.09, 0.5, 0.34], [-0.12, 0, 0], 1, () => {
            F.box(0, -0.14, 0, 0.06, 0.3 + (i % 3) * 0.02, 0.3, c, { skip: 'b' });
          });
        }
      }
    },
    zeichen(b) {
      const { F } = b;
      // ein aufgeschlagenes Buch, das auf dem Dach steht
      b.xf([0, 0.06, -0.1], [-0.2, 0, 0], 1, () => {
        const n = b.lod ? 2 : 7;
        for (const s of [-1, 1]) {
          const seite = (t) => [s * t * 0.66, 0.1 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.02 * t];
          F.extrude([[0, 0], [s * 0.7, 0.03], [s * 0.7, 1.0], [0, 0.97]], -0.075, -0.03, 0xb5443a);
          for (let i = 0; i < n; i++) {
            const [[x0, z0], [x1, z1]] = [seite(i / n), seite((i + 1) / n)];
            const [p, q, r, u] = [[x0, 0.05, z0], [x1, 0.05, z1], [x1, 0.95, z1], [x0, 0.95, z0]];
            if (s > 0) F.quad(p, q, r, u, WEISS, { k: 0.86 + 0.16 * (i / n) });
            else F.quad(q, p, u, r, WEISS, { k: 0.86 + 0.16 * (i / n) });
            // unten und oben die Blätter von der Kante gesehen
            for (const [y, o] of [[0.05, -1], [0.95, 1]]) {
              const [a, c, d, e] = [[x0, y, -0.03], [x1, y, -0.03], [x1, y, z1], [x0, y, z0]];
              if (s * o < 0) F.quad(a, c, d, e, 0xe4dfd2);
              else F.quad(c, a, e, d, 0xe4dfd2);
            }
          }
          const [xe, ze] = seite(1);
          if (s > 0) F.quad([xe, 0.05, ze], [xe, 0.05, -0.03], [xe, 0.95, -0.03], [xe, 0.95, ze], 0xe4dfd2);
          else F.quad([xe, 0.05, -0.03], [xe, 0.05, ze], [xe, 0.95, ze], [xe, 0.95, -0.03], 0xe4dfd2);
          if (b.lod) continue;
          // Zeilen, rechts oben ein Bild
          for (let i = 0; i < 7; i++) {
            const kurz = s > 0 && i > 3;
            const y = 0.16 + i * 0.1;
            const m = 4;
            for (let j = 0; j < m; j++) {
              const [t0, t1] = [0.18 + ((kurz ? 0.3 : 0.68) * j) / m, 0.18 + ((kurz ? 0.3 : 0.68) * (j + 1)) / m];
              const [[a0, c0], [a1, c1]] = [seite(t0), seite(t1)];
              if (s > 0) F.quad([a0, y, c0 + 0.012], [a1, y, c1 + 0.012], [a1, y + 0.034, c1 + 0.012], [a0, y + 0.034, c0 + 0.012], 0x8d979f);
              else F.quad([a1, y, c1 + 0.012], [a0, y, c0 + 0.012], [a0, y + 0.034, c0 + 0.012], [a1, y + 0.034, c1 + 0.012], 0x8d979f);
            }
          }
          if (s > 0) b.at(0.46, 0.7, 0.112, -0.1, () => F.extrude([[-0.12, -0.13], [0.12, -0.13], [0.12, 0.13], [-0.12, 0.13]], 0, 0.008, 0x7cc7ee, { caps: 'f' }));
        }
        // Lesezeichen
        F.box(0.05, -0.1, 0.03, 0.09, 0.34, 0.02, 0xe9b84a);
      });
    },
  },
  Flowers: {
    farben: [0x4f9a5a, 0xf6d5e0], innen: 0xf4e3e6, schild: ['flowers', 2.66],
    waren(b) {
      const { F } = b;
      const farben = [[PAL.red, 0xf4a6c0], [PAL.signYellow, WEISS], [0xb07cc6, 0xf4a6c0], [WEISS, PAL.orange], [0xf4a6c0, PAL.red]];
      // Eimer vor der Brüstung, Vasen auf dem Tresen, Töpfe im Regal
      [-1.34, -0.84, 0.84, 1.34].forEach((x, i) => {
        F.lathe(x, 0.14, 0.36, [[0.13, 0], [0.18, 0.38], [0.19, 0.4]], [PAL.steel, PAL.darkMetal], { seg: 10, top: false, ks: [0.75, 1, 1.05] });
        strauss(b, x, 0.5, 0.36, 0.25, 0.24, farben[i], 9, 0.095);
      });
      [-1.12, 1.12].forEach((x, i) => {
        F.lathe(x, TRESEN, 0.12, [[0.07, 0], [0.1, 0.1], [0.06, 0.2], [0.075, 0.24]], [0x7cc7ee, 0xf6e3b8][i], { seg: 10, top: false, crease: -1 });
        strauss(b, x, TRESEN + 0.23, 0.12, 0.2, 0.17, farben[i + 2], 8, 0.08);
      });
      reihe(6, 2.5, (x, i) => topf(b, x, REGAL[0], REGAL_Z, 0.09, 0.13, farben[i % 5][0], [0xc0694d, WEISS][i % 2]));
      reihe(6, 2.5, (x, i) => topf(b, x, REGAL[1], REGAL_Z, 0.09, 0.13, farben[(i + 2) % 5][1], [WEISS, 0xc0694d][i % 2]));
    },
    zeichen(b) {
      const { F } = b;
      const n = b.lod ? 8 : 12;
      // eine Margerite, ohne Topf
      strang(F, [[0.06, 0, -0.05], [-0.05, 0.3, -0.05], [0.03, 0.62, -0.06], [0, 0.86, -0.06]], () => 0.045, 0x4f8f45, { je: rund(b, 1, 4), ecken: rund(b, 4, 7) });
      for (const s of [-1, 1]) b.xf([s * 0.2 - 0.02, 0.3 + s * 0.05, -0.03], [0.2, 0, s * -0.85], 1, () => F.ball(0, 0, 0, 0.2, 0x5fa34b, { laub: false, ws: rund(b, 6, 10), hs: rund(b, 3, 5), sx: 0.46, sz: 0.18 }));
      b.xf([0, 0.92, 0], [-0.16, 0, 0], 1, () => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          b.xf([Math.sin(a) * 0.3, Math.cos(a) * 0.3, (i % 2) * 0.012], [0, 0, -a], 1, () => F.ball(0, 0, 0, 0.21, WEISS, { ws: rund(b, 4, 8), hs: rund(b, 3, 6), sx: 0.42, sz: 0.2, k: i % 2 ? 1 : 0.96 }));
        }
        F.ball(0, 0, 0.05, 0.17, PAL.signYellow, { ws: rund(b, 7, 14), hs: rund(b, 3, 7), sz: 0.55 });
      });
    },
  },
  Toys: {
    farben: [PAL.red, PAL.signYellow], innen: 0xcfe6f6, schild: ['toys', 3.0],
    waren(b) {
      const { F } = b;
      const bunt = [PAL.red, 0x3f8fd0, 0xf2b632, 0x4fae6a, 0xb07cc6];
      reihe(6, 2.6, (x, i) => schachtel(b, x, REGAL[0], REGAL_Z, 0.32, 0.2 + (i % 2) * 0.07, 0.18, bunt[i % 5], bunt[(i + 2) % 5]));
      reihe(6, 2.6, (x, i) => {
        if (i % 3 === 0) F.ball(x, REGAL[1] + 0.12, REGAL_Z, 0.12, bunt[i % 5], { ws: 10, hs: 6 });
        else if (i % 3 === 1) F.lathe(x, REGAL[1], REGAL_Z, [[0.13, 0], [0.13, 0.06], [0.1, 0.06], [0.1, 0.12], [0.075, 0.12], [0.075, 0.18], [0.045, 0.18], [0.045, 0.24], [0, 0.27]], [bunt[0], bunt[0], bunt[2], bunt[2], bunt[3], bunt[3], bunt[1], bunt[1]], { seg: 10 });
        else F.rbox(x, REGAL[1], REGAL_Z, 0.22, 0.22, 0.2, 0.03, bunt[(i + 1) % 5], { seg: 1 });
      });
      // Verkehrsschilder aus Holz, rechts Bauklötze und ein Kreisel
      const brett = (x, form, cols) => {
        F.box(x, TRESEN, 0.12, 0.1, 0.03, 0.12, CITY.wood);
        F.box(x, TRESEN + 0.03, 0.12, 0.025, 0.2, 0.025, CITY.wood);
        b.at(x, TRESEN + 0.32, 0.12, 0.12, () => {
          F.extrude(form(0.105), -0.014, 0.014, cols[0]);
          for (const s of [1, -1]) b.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => F.extrude(form(0.068), 0.014, 0.018, cols[1], { caps: 'f', sides: false }));
        });
      };
      brett(-1.3, (r) => vieleck(r, 8, Math.PI / 8), [WEISS, PAL.red]);
      brett(-1.04, (r) => vieleck(r * 1.15, 3), [PAL.red, WEISS]);
      brett(-0.78, (r) => vieleck(r, 14), [PAL.red, WEISS]);
      for (const [x, y, c] of [[0.78, 0, 0], [0.93, 0, 1], [1.08, 0, 2], [0.855, 0.13, 3], [1.005, 0.13, 0], [0.93, 0.26, 2]]) F.rbox(x, TRESEN + y, 0.14, 0.13, 0.13, 0.13, 0.015, bunt[c], { seg: 1 });
      b.xf([1.34, TRESEN + 0.01, 0.16], [0.25, 0, 0.2], 1, () => F.lathe(0, 0, 0, [[0.005, 0], [0.1, 0.1], [0.11, 0.12], [0.03, 0.16], [0.015, 0.24]], [bunt[0], bunt[2], bunt[1], CITY.wood], { seg: 12 }));
      // vor der Brüstung ein Ball und ein Laster
      wasserball(b, -1.06, 0.14 + 0.29, 0.38, 0.29);
      b.at(1.06, 0.14, 0.36, -0.2, () => {
        F.rbox(-0.1, 0.13, 0, 0.44, 0.2, 0.26, 0.03, bunt[2], { seg: 1 });
        F.rbox(0.24, 0.13, 0, 0.2, 0.28, 0.26, 0.04, bunt[0], { seg: 1 });
        F.box(0.3, 0.26, 0, 0.1, 0.1, 0.264, 0xbfe0ee, { skip: 'tb' });
        F.box(0.02, 0.09, 0, 0.66, 0.05, 0.2, CITY.ink);
        for (const x of [-0.18, 0.22]) for (const z of [-0.13, 0.13]) b.xf([x, 0.09, z], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, -0.03, 0, 0.09, 0.09, 0.06, CITY.ink, { seg: 9, bottom: true }));
        for (const [x, y] of [[-0.22, 0], [-0.08, 0], [0.04, 0]]) F.rbox(x, 0.33 + y, 0, 0.11, 0.11, 0.11, 0.012, bunt[(x * 10 + 5) & 3], { seg: 1 });
      });
    },
    zeichen(b) {
      const { F } = b;
      wasserball(b, -0.2, 0.44, 0, 0.44, rund(b, 1, 3));
      // ein Würfel an den Ball gelehnt
      b.xf([0.46, 0.27, 0.12], [0.2, 0.5, 0.35], 1, () => {
        const a = 0.4;
        F.rbox(0, -a / 2, 0, a, a, a, 0.06, WEISS, { seg: rund(b, 1, 2), bottom: true, prof: b.lod ? undefined : [[0.05, 0], [0, 0.05], [0, a - 0.05], [0.05, a]] });
        if (b.lod) return;
        const augen = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]] };
        for (const [z, rot] of [[5, [0, 0, 0]], [2, [0, Math.PI, 0]], [3, [0, Math.PI / 2, 0]], [4, [0, -Math.PI / 2, 0]], [1, [-Math.PI / 2, 0, 0]]]) {
          b.xf([0, 0, 0], rot, 1, () => augen[z].forEach(([x, y]) => F.disc(x * a * 0.25, y * a * 0.25, a / 2 + 0.006, 0.043, PAL.red, { seg: 10 })));
        }
      });
    },
  },
  Veg: {
    farben: [0x4fae6a, WEISS], innen: 0xe9efc8, schild: ['veg', 2.66],
    waren(b) {
      const { F } = b;
      // Stiegen vor der Brüstung, jede auf ihrem schrägen Bock
      const ware = [
        () => fruechte(b, 0.44, 0.4, 0.085, [OBST.tomate]),
        () => fruechte(b, 0.44, 0.4, 0.088, [OBST.orange]),
        () => {
          for (let i = 0; i < 4; i++) strang(F, [[-0.17, -0.01, -0.13 + i * 0.09], [0, 0.015, -0.14 + i * 0.09], [0.17, 0, -0.12 + i * 0.09]], (t) => 0.026 + 0.018 * Math.sin(Math.PI * t), OBST.gurke, { je: 2, ecken: 6 });
        },
        () => fruechte(b, 0.44, 0.4, 0.086, [OBST.apfel, OBST.tomate]),
      ];
      [-1.31, -0.82, 0.82, 1.31].forEach((x, i) => {
        b.at(x, 0, 0, -Math.PI / 2, () => F.extrude([[0.13, 0.14], [0.42, 0.14], [0.42, 0.516], [0.13, 0.656]], -0.21, 0.21, CITY.woodDark));
        stiege(b, x, 0.68, 0.36, 0.46, 0.42, 0.45, ware[i]);
      });
      // links Bananen und Salat, rechts die Waage
      bund(b, -1.18, TRESEN, 0.12, 0.42, 4, 0.35);
      for (const [x, z] of [[-0.72, 0.02], [-0.66, 0.26]]) F.ball(x, TRESEN + 0.09, z, 0.12, CITY.leaf, { ws: 9, hs: 5, sy: 0.8 });
      F.rbox(1.02, TRESEN, 0.12, 0.4, 0.09, 0.32, 0.04, 0xc9d3d9, { seg: 2 });
      F.cyl(1.02, TRESEN + 0.09, 0.1, 0.05, 0.05, 0.05, PAL.darkMetal, { seg: 8 });
      F.lathe(1.02, TRESEN + 0.14, 0.1, [[0.13, 0], [0.2, 0.04], [0.21, 0.05]], PAL.steel, { seg: 12, bottom: true });
      F.rect(1.02, TRESEN + 0.02, 0.284, 0.2, 0.05, 0x9fe08a);
      for (const [x, z] of [[-0.07, 0.03], [0.08, 0.05], [0.01, -0.08]]) F.ball(1.02 + x, TRESEN + 0.23, 0.1 + z, 0.07, OBST.birne, { ws: 7, hs: 5, sy: 1.15 });
      for (const y of REGAL) reihe(5, 2.6, (x, i) => {
        const j = i + (y > 1.5 ? 2 : 0);
        F.box(x, y, REGAL_Z, 0.44, 0.1, 0.22, j % 2 ? CITY.wood : 0xcfa36a, { skip: 'tb' });
        F.rect(x, y + 0.03, REGAL_Z + 0.113, 0.44, 0.012, CITY.woodDark);
        for (let q = 0; q < 3; q++) F.ball(x - 0.14 + q * 0.14, y + 0.1, REGAL_Z + 0.01, 0.085, [OBST.apfel, OBST.orange, OBST.tomate, OBST.birne, 0x7a4a6e][j % 5], { ws: 6, hs: 3 });
      });
    },
    zeichen(b) {
      const { F } = b;
      // drei Bananen und eine Tomate
      const o = b.lod ? { je: 1, ecken: 4 } : { je: 4, ecken: 8 };
      // (am Stiel zusammen, die Spitzen aufgefächert)
      for (const [w, z] of [[0.86, 0.13], [1.24, 0], [1.62, -0.13]]) b.xf([0.2, 1.16, 0], [0, 0, w], 1, () => b.at(-0.53, -0.28, z, 0, () => banane(b, 1.04, o)));
      F.ball(0.46, 0.22, 0.16, 0.25, OBST.tomate, { ws: rund(b, 7, 14), hs: rund(b, 4, 8), sy: 0.86 });
      if (b.lod) return;
      for (let i = 0; i < 5; i++) b.xf([0.46, 0.425, 0.16], [0, (i / 5) * TAU, 0], 1, () => F.tri([-0.035, 0.01, 0], [0.035, 0.01, 0], [0, -0.025, 0.15], 0x4f8f45).tri([0.035, 0.01, 0], [-0.035, 0.01, 0], [0, -0.025, 0.15], 0x4f8f45));
      F.rod([0.46, 0.42, 0.16], [0.49, 0.52, 0.16], 0.018, 0x4f8f45, { seg: 5, caps: 'end' });
    },
  },
  Doner: {
    farben: [PAL.red, WEISS], innen: 0xfbe6c4, schild: ['doner', 3.0],
    waren(b) {
      const { F } = b;
      // der Spieß drinnen auf seinem Schrank, auf dem Tresen Pommes, Soßen und ein Stapel Fladen
      F.box(1.02, 0.14, -1.2, 0.5, 0.77, 0.5, PAL.steel, { skip: 'b' });
      F.cyl(1.02, 0.9, -1.2, 0.22, 0.22, 0.06, PAL.steel, { seg: 12 });
      const lagen = Array.from({ length: 13 }, (_, i) => [(0.13 + 0.011 * i) * (i % 2 ? 1.06 : 0.97), i * 0.065]);
      F.lathe(1.02, 0.96, -1.2, [...lagen, [0.16, 0.84]], lagen.map((_, i) => [0xb07040, 0x8f5230, 0xc08a56][i % 3]), { seg: 11, crease: -1 });
      F.cyl(1.02, 1.82, -1.2, 0.015, 0.015, 0.34, PAL.steel, { seg: 5 });
      for (const [x, z, s] of [[-1.24, 0.08, 1], [-0.92, 0.2, 2]]) b.at(x, TRESEN, z, s * 0.4 - 0.6, () => pommestuete(b, 0.26, 9));
      flasche(b, -0.66, TRESEN, 0.06, PAL.red, WEISS, 0.26, 0.045);
      flasche(b, -0.56, TRESEN, 0.2, PAL.signYellow, WEISS, 0.26, 0.045);
      for (let i = 0; i < 4; i++) F.lathe(0.86 + (i % 2) * 0.02, TRESEN + i * 0.05, 0.12, [[0.13, 0], [0.17, 0.015], [0.16, 0.045], [0.08, 0.055]], 0xe3b878, { seg: 11, ks: [0.8, 0.92, 1.05, 1.08] });
      F.box(1.28, TRESEN, 0.12, 0.2, 0.16, 0.16, PAL.steel);
      F.box(1.28, TRESEN + 0.12, 0.12, 0.14, 0.09, 0.1, WEISS);
      reihe(11, 2.6, (x, i) => dose(b, x, REGAL[1], REGAL_Z + 0.02, [PAL.red, WEISS, 0xf2b632, 0x4fae6a, 0x3f8fd0][i % 5], 0.17, 0.052));
      reihe(6, 1.5, (x, i) => flasche(b, x, REGAL[0], REGAL_Z, [PAL.red, PAL.signYellow, WEISS][i % 3], [WEISS, PAL.red, 0x3f6fa8][i % 3], 0.3, 0.06), -0.6);
      // zwei Tafeln an der Brüstung (nur Striche, die Preise wechseln)
      for (const s of [-1, 1]) b.xf([s * 1.06, 0.55, 0.1], [-0.12, 0, 0], 1, () => {
        F.box(0, -0.36, 0, 0.78, 0.76, 0.04, CITY.woodDark);
        F.rect(0, -0.32, 0.024, 0.7, 0.68, 0x3a4a44);
        F.rect(0, 0.2, 0.03, 0.44, 0.06, PAL.signYellow);
        for (let i = 0; i < 4; i++) {
          F.rect(-0.1, -0.24 + i * 0.1, 0.03, 0.4, 0.03, WEISS);
          F.rect(0.24, -0.24 + i * 0.1, 0.03, 0.12, 0.03, 0xf4a6c0);
        }
      });
    },
    // „genau 15 Pommes“
    zeichen: (b) => b.xf([0, 0.02, 0], [0, 0, 0.06], 1, () => pommestuete(b, 1.02, b.lod ? 6 : 15)),
  },
  Pizza: {
    farben: [0x3f7d55, WEISS], innen: 0xf8e3bd, schild: ['pizza', 2.66],
    waren(b) {
      const { F } = b;
      // Pizza auf dem Holzbrett, daneben Schachteln, im Regal Öl und Dosen, Knoblauch und Paprika an der Stange
      b.xf([-1.0, TRESEN + 0.06, 0.12], [0.22, 0, 0], 1, () => {
        F.rbox(0, -0.035, 0, 0.54, 0.03, 0.48, 0.1, CITY.woodDark, { seg: 2, bottom: true });
        belag(b, 0.21, 9);
      });
      for (let i = 0; i < 5; i++) b.at(0.96, TRESEN + i * 0.052, 0.12, ((i * 3) % 4) * 0.04 - 0.06, () => {
        F.box(0, 0, 0, 0.4, 0.05, 0.38, WEISS, { skip: 'b' });
        F.rect(0, 0.012, 0.192, 0.4, 0.022, i % 2 ? 0x3f7d55 : PAL.red);
      });
      F.lathe(1.36, TRESEN, 0.16, [[0.045, 0], [0.03, 0.08], [0.05, 0.16], [0.03, 0.22], [0.04, 0.27]], CITY.woodDark, { seg: 8, crease: -1 });
      reihe(10, 2.6, (x, i) => flasche(b, x, REGAL[1], REGAL_Z, [0x8fa63a, 0x7a2f2a, 0xc9b04a][i % 3], [CITY.ink, 0xd9b98a, CITY.ink][i % 3], 0.32, 0.055));
      reihe(9, 2.6, (x, i) => {
        dose(b, x, REGAL[0], REGAL_Z, i % 2 ? PAL.red : 0x3f7d55, 0.2, 0.085);
        F.rect(x, REGAL[0] + 0.07, REGAL_Z + 0.09, 0.09, 0.07, WEISS);
      });
      F.rod([-1.4, LADEN.sturz - 0.05, -0.12], [1.4, LADEN.sturz - 0.05, -0.12], 0.012, PAL.darkMetal, { seg: 4 });
      [-1.22, -0.86, 0.86, 1.22].forEach((x, i) => {
        for (let q = 0; q < 6; q++) F.ball(x + (q % 2 ? 0.045 : -0.045), LADEN.sturz - 0.12 - q * 0.055, -0.12, 0.055, i % 2 ? PAL.red : 0xf1e8d6, { ws: 7, hs: 4, sy: i % 2 ? 1.5 : 1 });
      });
    },
    zeichen(b) {
      const { F } = b;
      // ein Stück Pizza mit Pilzen, die Spitze zeigt nach unten
      b.xf([0, 0.04, 0], [-0.12, 0, 0], 1, () => {
        const rand = b.lod ? 3 : 8;
        const [r, halb] = [1.06, 0.46];
        const bogen = (rr) => Array.from({ length: rand + 1 }, (_, i) => [Math.sin(halb - (2 * halb * i) / rand) * rr, Math.cos(halb - (2 * halb * i) / rand) * rr]);
        F.extrude([[0, 0], ...bogen(r)], -0.06, 0.03, 0xe3b06a);
        F.extrude([[0, 0.05], ...bogen(r - 0.08).map(([x, y]) => [x * 0.95, y])], 0.03, 0.055, 0xf6cf5e, { caps: 'f' });
        strang(F, bogen(r - 0.02).map(([x, y]) => [x * 1.02, y, 0.02]), () => 0.085, 0xc98a45, { je: 1, ecken: rund(b, 4, 8) });
        if (b.lod) return;
        for (const [x, y] of [[-0.18, 0.66], [0.12, 0.76], [0.02, 0.36]]) b.xf([x, y, 0.055], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.1, 0], [0.1, 0.018], [0.085, 0.024]], [0xb5382c, 0xc94a3a], { seg: 12 }));
        for (const [x, y, d] of [[0.2, 0.56, 0.4], [-0.08, 0.52, -0.5], [-0.27, 0.84, 0.9], [0.31, 0.88, -0.6]]) b.xf([x, y, 0.055], [0, 0, d], 1, () => F.extrude([[-0.075, 0.02], [-0.05, -0.0], [-0.022, 0.0], [-0.022, -0.08], [0.022, -0.08], [0.022, 0.0], [0.05, 0.0], [0.075, 0.02], [0.05, 0.075], [0, 0.092], [-0.05, 0.075]], 0, 0.022, 0xeadcc4, { caps: 'f' }));
        // Käse, der herunterläuft
        for (const [x, l] of [[-0.1, 0.12], [0.07, 0.17]]) strang(F, [[x, 0.22, 0.045], [x * 0.98, 0.16 - l * 0.4, 0.05], [x * 0.96, 0.12 - l, 0.045]], (t) => 0.03 + 0.012 * t, 0xf6cf5e, { je: 2, ecken: 6 });
      });
    },
  },
  Electro: {
    farben: [0x3f8fd0, WEISS], innen: 0xd9e4ee, schild: ['electro', 2.66],
    waren(b) {
      const { F, G } = b;
      // Fernseher im Regal: ein Bild flackert grün („Frosch“)
      const fern = (x, y, w, h, bild) => {
        F.rbox(x, y + 0.03, REGAL_Z, w, h, 0.12, 0.02, CITY.ink, { seg: 1, bottom: true });
        F.box(x, y, REGAL_Z, w * 0.4, 0.04, 0.14, PAL.darkMetal);
        G.rect(x, y + 0.055, REGAL_Z + 0.063, w - 0.05, h - 0.05, bild, { licht: true });
      };
      reihe(5, 2.6, (x, i) => fern(x, REGAL[0], 0.46, 0.3, [0x7cc7ee, 0x63d04a, 0xf2b632, 0x7cc7ee, 0xf4a6c0][i]));
      reihe(6, 2.6, (x, i) => {
        if (i % 2) {
          F.rbox(x, REGAL[1], REGAL_Z, 0.36, 0.2, 0.16, 0.03, [PAL.red, 0xf6e3b8, 0x4f8a8b][(i - 1) / 2], { seg: 2 });
          for (const s of [-1, 1]) F.disc(x + s * 0.1, REGAL[1] + 0.1, REGAL_Z + 0.083, 0.062, PAL.darkMetal, { seg: 9 });
          F.rod([x + 0.12, REGAL[1] + 0.2, REGAL_Z], [x + 0.2, REGAL[1] + 0.4, REGAL_Z], 0.006, PAL.steel, { seg: 3 });
        } else {
          F.rbox(x, REGAL[1], REGAL_Z, 0.2, 0.3, 0.18, 0.02, CITY.ink, { seg: 1 });
          F.disc(x, REGAL[1] + 0.1, REGAL_Z + 0.094, 0.07, PAL.steel, { seg: 10 });
          F.disc(x, REGAL[1] + 0.22, REGAL_Z + 0.094, 0.035, PAL.steel, { seg: 8 });
        }
      });
      // auf dem Tresen das Megafon, Kabel und Fernbedienungen, davor eine Waschmaschine und Kartons
      megafon(b, -1.2, TRESEN + 0.17, 0.12, 0.5);
      for (const [x, z, c] of [[-0.78, 0.06, CITY.ink], [-0.72, 0.28, 0x3f8fd0]]) {
        F.torus(x, TRESEN + 0.03, z, 0.085, 0.028, c, { seg: 12, tube: 5 });
        F.torus(x + 0.01, TRESEN + 0.075, z, 0.08, 0.026, c, { seg: 12, tube: 5, k: 1.1 });
      }
      for (const [x, ry] of [[0.8, 0.3], [0.98, -0.1], [1.16, 0.2]]) b.at(x, TRESEN, 0.14, ry, () => {
        F.rbox(0, 0, 0, 0.09, 0.03, 0.27, 0.02, CITY.ink, { seg: 1 });
        F.box(0, 0.03, -0.1, 0.03, 0.008, 0.025, PAL.red);
        for (let i = 0; i < 6; i++) F.box(-0.02 + (i % 2) * 0.04, 0.03, -0.045 + Math.floor(i / 2) * 0.045, 0.024, 0.008, 0.026, i % 3 ? WEISS : 0x7cc7ee);
      });
      dose(b, 1.36, TRESEN, 0.06, 0xf2b632, 0.17, 0.04);
      dose(b, 1.36, TRESEN, 0.2, 0xf2b632, 0.17, 0.04);
      F.rbox(1.06, 0.14, 0.37, 0.58, 0.78, 0.52, 0.05, WEISS, { seg: 2 });
      b.xf([1.06, 0.48, 0.632], [Math.PI / 2, 0, 0], 1, () => {
        F.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.03], [0.15, 0.03]], PAL.steel, { seg: 16, top: false });
        G.lathe(0, 0.004, 0, [[0.15, 0.012], [0.1, 0.03], [0, 0.036]], PAL.glassDark, { seg: 16, crease: -1 });
      });
      F.rect(1.06, 0.8, 0.633, 0.5, 0.07, 0xc9d3d9);
      F.disc(1.24, 0.835, 0.636, 0.025, PAL.red, { seg: 8 });
      for (const [x, y, w, h, ry] of [[-1.08, 0.14, 0.62, 0.42, 0.08], [-1.0, 0.56, 0.46, 0.3, -0.12]]) b.at(x, y, 0.36, ry, () => {
        F.box(0, 0, 0, w, h, 0.44, 0xc89a66);
        F.box(0, 0, 0, 0.07, h + 0.004, 0.448, 0xe3c79a, { skip: 'lrb' });
        F.rect(-w * 0.28, h * 0.2, 0.226, 0.14, 0.12, CITY.ink);
      });
    },
    zeichen(b) {
      const { F, L } = b;
      // eine Fernbedienung, größer als Mini Adam
      b.xf([0, 0, 0], [-0.1, 0, -0.14], 1, () => {
        F.rbox(0, 0.0, 0, 0.54, 1.3, 0.2, 0.09, CITY.ink, { seg: rund(b, 1, 3), bottom: true, prof: b.lod ? undefined : [[0.04, 0], [0, 0.05], [0, 1.25], [0.04, 1.3]] });
        L.ball(0.14, 1.14, 0.1, 0.055, LICHT.rot, { ws: 6, hs: 3, flat: true });
        if (b.lod) {
          F.rect(0, 0.2, 0.105, 0.36, 0.7, PAL.steel);
          return;
        }
        for (const s of [1, -1]) b.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => F.rbox(0, 0.05, 0.1, 0.46, 1.2, 0.012, 0.006, PAL.darkMetal, { seg: 1 }));
        const taste = (x, y, w, h, c) => F.rbox(x, y, 0.12, w, h, 0.05, 0.02, c, { seg: 1, bottom: true });
        taste(-0.13, 1.1, 0.12, 0.08, PAL.red);
        for (let i = 0; i < 9; i++) taste(((i % 3) - 1) * 0.14, 0.92 - Math.floor(i / 3) * 0.12, 0.1, 0.08, WEISS);
        b.xf([0, 0.44, 0.112], [Math.PI / 2, 0, 0], 1, () => {
          F.lathe(0, 0, 0, [[0.16, 0], [0.16, 0.035], [0.075, 0.035], [0.075, 0.02]], 0xc9d3d9, { seg: 16, top: false });
          F.lathe(0, 0, 0, [[0.06, 0], [0.06, 0.045]], 0x3f8fd0, { seg: 12 });
        });
        [PAL.red, 0x4fae6a, PAL.signYellow, 0x3f8fd0].forEach((c, i) => taste(-0.165 + i * 0.11, 0.17, 0.08, 0.06, c));
      });
    },
  },
  Andenken: {
    farben: [0x2f6f9f, WEISS], innen: 0xd6ecf4, lettern: ['ANDENKEN', 0.27, 0x244773, 0xffdc8c],
    waren(b) {
      const { F, G } = b;
      // Schneekugeln und Leuchttürme, ein Drehständer mit Postkarten, Mützen an der Stange
      const kugeln = (x, z, r, c) => {
        F.lathe(x, TRESEN, z, [[r * 0.95, 0], [r * 0.98, r * 0.3], [r * 0.72, r * 0.5]], CITY.woodDark, { seg: 10 });
        G.ball(x, TRESEN + r * 1.3, z, r, 0xbfe0ee, { ws: 12, hs: 7 });
        F.box(x, TRESEN + r * 0.95, z + r * 0.62, r * 0.5, r * 0.55, r * 0.7, c, { skip: 'b' });
        F.frust(x, TRESEN + r * 1.5, z + r * 0.62, r * 0.6, r * 0.8, 0.01, r * 0.8, r * 0.4, PAL.roof[0]);
      };
      kugeln(-1.28, 0.12, 0.11, WEISS);
      kugeln(-0.98, 0.18, 0.13, 0xf3c680);
      kugeln(-0.68, 0.1, 0.1, 0xefaa94);
      const turm = (x, y, z, s) => F.lathe(x, y, z, [[0.09 * s, 0], [0.08 * s, 0.09 * s], [0.072 * s, 0.18 * s], [0.062 * s, 0.27 * s], [0.075 * s, 0.275 * s], [0.075 * s, 0.295 * s], [0.045 * s, 0.3 * s], [0.045 * s, 0.35 * s], [0.055 * s, 0.355 * s], [0, 0.4 * s]], [PAL.red, WEISS, PAL.red, WEISS, WEISS, WEISS, PAL.signYellow, PAL.red, PAL.red], { seg: 10 });
      const karte = (x, y, z, i, w = 0.15, h = 0.11) => {
        const [oben, unten, dazu] = [[0x7cc7ee, 0x3f8fd0, WEISS], [0xf2b27a, 0x7a4a6e, PAL.signYellow], [0xbfe0ee, 0x5fa34b, PAL.red], [0x9fcee0, 0xe8cfa0, PAL.orange]][i % 4];
        F.box(x, y, z, w, h, 0.008, WEISS);
        F.rect(x, y + h * 0.46, z + 0.007, w * 0.86, h * 0.46, oben);
        F.rect(x, y + h * 0.08, z + 0.007, w * 0.86, h * 0.38, unten);
        F.disc(x + (i % 2 ? 0.2 : -0.2) * w, y + h * 0.7, z + 0.01, h * 0.12, dazu, { seg: 6 });
      };
      F.cyl(1.0, TRESEN, 0.12, 0.09, 0.09, 0.02, PAL.darkMetal, { seg: 10 });
      F.cyl(1.0, TRESEN + 0.02, 0.12, 0.012, 0.012, 0.52, PAL.darkMetal, { seg: 5 });
      for (let q = 0; q < 4; q++) b.at(1.0, TRESEN, 0.12, 0.4 + (q * Math.PI) / 2, () => {
        for (let i = 0; i < 3; i++) karte(0, 0.05 + i * 0.16, 0.09, q + i, 0.17, 0.13);
      });
      turm(1.34, TRESEN, 0.14, 0.9);
      reihe(6, 2.6, (x, i) => (i % 2 ? turm(x, REGAL[1], REGAL_Z, 1) : F.rbox(x, REGAL[1], REGAL_Z, 0.26, 0.24, 0.16, 0.02, [0x3f8fd0, 0xf2b632, PAL.red][i / 2], { seg: 1 })));
      reihe(8, 2.6, (x, i) => {
        F.lathe(x, REGAL[0], REGAL_Z, [[0.062, 0], [0.07, 0.03], [0.07, 0.15]], [WEISS, PAL.red, 0x3f8fd0, 0xf2b632][i % 4], { seg: 9, top: false });
        F.disc(x, REGAL[0] + 0.12, REGAL_Z, 0.066, 0x5a4030, { up: true, seg: 9 });
        F.rect(x, REGAL[0] + 0.05, REGAL_Z + 0.074, 0.06, 0.06, [PAL.red, WEISS, WEISS, 0x3f8fd0][i % 4]);
      });
      F.rod([-1.4, LADEN.sturz - 0.05, -0.12], [1.4, LADEN.sturz - 0.05, -0.12], 0.012, PAL.darkMetal, { seg: 4 });
      [-1.2, -0.82, 0.82, 1.2].forEach((x, i) => b.at(x, LADEN.sturz - 0.32, -0.12, 0.2, () => {
        F.lathe(0, 0, 0, [[0.115, 0], [0.12, 0.05], [0.115, 0.1], [0.08, 0.17], [0, 0.2]], [PAL.red, 0x4f8a8b, WEISS, 0x4f8a8b].map((c, q) => (i % 2 ? [WEISS, PAL.red, 0xf2b632, PAL.red][q] : c)), { seg: 10, bottom: true });
        F.ball(0, 0.22, 0, 0.035, PAL.red, { ws: 7, hs: 4 });
      }));
      // vor der Brüstung zwei Ständer voller Postkarten
      for (const s of [-1, 1]) b.xf([s * 1.06, 0.55, 0.16], [-0.2, 0, 0], 1, () => {
        F.box(0, -0.4, -0.03, 0.86, 0.82, 0.03, WEISS);
        for (let i = 0; i < 12; i++) karte(-0.29 + (i % 4) * 0.195, -0.35 + Math.floor(i / 4) * 0.25, 0.0, i * 3 + (s > 0 ? 1 : 0), 0.17, 0.2);
      });
    },
    zeichen(b) {
      const { F } = b;
      // ein Hufeisenmagnet wie am Kühlschrank
      const n = b.lod ? 6 : 16;
      const bogen = (r, von, bis, y) => Array.from({ length: n + 1 }, (_, i) => {
        const a = von + ((bis - von) * i) / n;
        return [Math.cos(a) * r, y + Math.sin(a) * r];
      });
      b.xf([0, 0.02, 0], [0, 0, -0.12], 1, () => {
        const [ra, ri, y] = [0.54, 0.27, 0.66];
        F.extrude([...bogen(ra, 0, Math.PI, y), [-ra, 0.3], [-ri, 0.3], ...bogen(ri, Math.PI, 0, y), [ri, 0.3], [ra, 0.3]], -0.15, 0.15, PAL.red, { crease: 0.6 });
        for (const s of [-1, 1]) F.box((s * (ra + ri)) / 2, 0.02, 0, ra - ri + 0.012, 0.29, 0.312, 0xd6dde2);
        if (b.lod) return;
        // Funken an den Polen
        for (const [x, y0, r] of [[-0.5, 0.13, 0.13], [0.49, 0.2, 0.11]]) {
          const stern = Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * (i % 2 ? r * 0.42 : r), Math.cos((i / 10) * TAU) * (i % 2 ? r * 0.42 : r)]);
          b.at(x, y0, 0.15, 0, () => F.extrude(stern.reverse(), 0, 0.03, PAL.signYellow));
        }
      });
    },
  },
  Scambetrug: {
    farben: [0xf2b632, 0x4a4f57], innen: 0xf3ddb0, lettern: ['SCAMBETRUGSTÜTEN', 0.18, 0x3a3f47, 0xffd23f],
    waren(b) {
      const [BRAUN, HELL] = [0xc89a66, 0xf1e8d6];
      const art = [[BRAUN, PAL.red], [HELL, 0x3f6fa8], [0xf2b632, CITY.ink], [BRAUN, CITY.ink], [HELL, PAL.red]];
      const stelle = (x, y, z, s, i, ry) => tuete(b, x, y, z, 0.3 * s, 0.36 * s, 0.2 * s, ry, ...art[i % 5], 3);
      reihe(6, 2.6, (x, i) => stelle(x, REGAL[0], REGAL_Z, 0.95, i, ((i * 3) % 4) * 0.1 - 0.15));
      reihe(6, 2.6, (x, i) => stelle(x, REGAL[1], REGAL_Z, 0.95, i + 2, ((i * 5) % 4) * 0.1 - 0.15));
      stelle(-1.24, TRESEN, 0.08, 1.05, 0, 0.2);
      stelle(-0.84, TRESEN, 0.16, 0.9, 2, -0.15);
      stelle(0.8, TRESEN, 0.14, 0.95, 1, 0.12);
      stelle(1.2, TRESEN, 0.08, 1.1, 3, -0.2);
      stelle(-1.24, 0.14, 0.36, 1.75, 1, 0.12);
      stelle(-0.78, 0.14, 0.46, 1.25, 3, -0.3);
      stelle(0.84, 0.14, 0.42, 1.4, 2, 0.25);
      stelle(1.32, 0.14, 0.34, 1.75, 0, -0.12);
    },
    zeichen(b) {
      const [w, h, d] = [0.92, 1.12, 0.56];
      if (b.lod) {
        b.F.frust(0, 0, 0, w * 0.94, d * 0.94, w, d, h, 0xc89a66, { skip: 'b' });
        leuchtschrift(b, '?', 0, h * 0.2, d / 2 + 0.02, h * 0.56, PAL.red, { teil: b.F });
        return;
      }
      tuete(b, 0, 0, 0, w, h, d, 0.12, 0xc89a66, PAL.red, 7);
    },
  },
};

/** Wasserball mit sechs bunten Streifen, Mitte (x, y, z). */
function wasserball(b, x, y, z, r, teile = 2) {
  const cols = [PAL.red, WEISS, 0x3f8fd0, WEISS, PAL.signYellow, WEISS];
  b.xf([x, y, z], [0.35, 0.3, 0.4], 1, () => {
    for (let i = 0; i < 6; i++) b.F.ball(0, 0, 0, r, cols[i], { a0: (i / 6) * TAU, a1: ((i + 1) / 6) * TAU, ws: teile, hs: teile > 1 ? 8 : 4 });
    b.F.ball(0, r * 0.985, 0, r * 0.14, WEISS, { ws: 6, hs: 2, sy: 0.3 });
  });
}

/** Rot-weiße Tüte voll Pommes: h die Höhe der ganzen Tüte, n Stäbchen. */
function pommestuete(b, h, n) {
  const { F } = b;
  const w = h * 0.68;
  const d = h * 0.36;
  const hoch = h * 0.62;
  const streifen = b.lod ? 3 : 5;
  // vorn und hinten gestreift, oben weiter als unten; hinten höher
  for (const s of [1, -1]) {
    const oben = s > 0 ? hoch * 0.86 : hoch * 1.12;
    for (let i = 0; i < streifen; i++) {
      const [a, c] = [-0.5 + i / streifen, -0.5 + (i + 1) / streifen];
      const [p, q, r, u] = [[a * w * 0.7, 0, (s * d * 0.7) / 2], [c * w * 0.7, 0, (s * d * 0.7) / 2], [c * w, oben, (s * d) / 2], [a * w, oben, (s * d) / 2]];
      const col = i % 2 ? WEISS : PAL.red;
      F.quad(...(s > 0 ? [p, q, r, u] : [q, p, u, r]), col);
      F.quad(...(s > 0 ? [q, p, u, r] : [p, q, r, u]), col, { k: 0.7 });
    }
    b.at(0, 0, 0, 0, () => {
      const x = (s * w) / 2;
      const e = [[x * 0.7, 0, (d * 0.7) / 2], [x * 0.7, 0, (-d * 0.7) / 2], [x, hoch * 1.12, -d / 2], [x, hoch * 0.86, d / 2]];
      F.quad(...(s > 0 ? e : [e[1], e[0], e[3], e[2]]), PAL.red, { k: 0.9 });
      F.quad(...(s > 0 ? [e[1], e[0], e[3], e[2]] : e), PAL.red, { k: 0.7 });
    });
  }
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) - 0.5 : 0;
    const reih = i % 3;
    const l = h * (0.52 + 0.1 * ((i * 5) % 4) * 0.7);
    b.xf([t * w * 0.74, hoch * 0.5, (reih - 1) * d * 0.24], [(reih - 1) * 0.12, (i % 4) * 0.3, -t * 0.55 + ((i * 7) % 5) * 0.05 - 0.1], 1, () => F.box(0, 0, 0, h * 0.075, l, h * 0.075, i % 4 === 1 ? 0xe9b84a : 0xf4cf5e, { skip: 'b' }));
  }
}

/** Runde Pizza Funghi, flach in der xz-Ebene, Radius r. */
function belag(b, r, n) {
  const { F } = b;
  F.lathe(0, 0, 0, [[r * 0.94, -0.005], [r, 0.012], [r * 0.95, 0.032], [r * 0.86, 0.02]], 0xc98a45, { seg: 16, crease: -1, top: false });
  F.disc(0, 0.02, 0, r * 0.88, 0xf6cf5e, { up: true, seg: 16 });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const q = r * 0.76 * Math.sqrt((i + 0.4) / n);
    if (i % 2) F.lathe(Math.sin(a) * q, 0.02, Math.cos(a) * q, [[r * 0.13, 0], [r * 0.13, 0.008]], 0xb5382c, { seg: 8 });
    else F.ball(Math.sin(a) * q, 0.022, Math.cos(a) * q, r * 0.1, 0xeadcc4, { ws: 6, hs: 3, sy: 0.35 });
  }
}

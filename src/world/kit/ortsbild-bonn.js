// Das Bonner Münster vom Münsterplatz aus: links die beiden Türme am Chor, davor das Querhaus mit seinen Kanten, darüber der
// hohe Turm über der Vierung, rechts das Langhaus mit dem Portal und die Westseite, vor der in echt der Martinsbrunnen steht.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, grow, loft } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';

const BONN = {
  tuff: mix(mix(STEIN.sandstein, STEIN.bruch, 0.42), STEIN.kalk, 0.3), tief: mix(mix(STEIN.sandstein, STEIN.bruch, 0.5), P.ink, 0.12), pfeiler: mix(mix(STEIN.sandstein, STEIN.bruch, 0.5), STEIN.kalk, 0.55), hell: mix(STEIN.kalk, FASSADE.kalk, 0.5), dunkel: mix(STEIN.bruch, P.ink, 0.5),
  schiefer: mix(DECKE.schiefer, DECKE.schieferhell, 0.15), glas: mix(P.glassDark, P.ink, 0.5), loch: mix(STEIN.bruch, P.ink, 0.78), kupfer: DECKE.kupfer,
  portal: mix(STEIN.gelbsand, LACK.ocker, 0.35), holz: mix(HOLZ.teer, P.ink, 0.6), gold: P.gold,
};
const GRAD = Math.PI / 180;

export const muensterBonn = quader(bauwerk(46.8, 17, 41.7, b => {
  const { F, lod } = b;
  const { tuff, tief, pfeiler, hell, dunkel, schiefer, glas, loch, kupfer, portal, holz, gold } = BONN;
  const zm = -10; // die Mittelachse der Kirche
  const flach = { caps: 'f', sides: false };
  const n = lod ? 4 : 8;

  /** Dunkle Bogenöffnung in der Wandebene. */
  const loecher = (x, y, w, h, farbe = loch, z = 0.014) => F.extrude(arch(x, w, y, h, lod ? 3 : 6), z, z + 0.006, farbe, flach);
  /** Fenster mit Rundbogen und hellem Rahmen. */
  const fenster = (x, y, w, h, rand = 0.14, farbe = glas) => {
    const innen = arch(x, w, y, h, n);
    F.extrude(innen, 0.014, 0.02, farbe, flach);
    F.extrude(arch(x, w + 2 * rand, y - rand, h + 2 * rand, n), 0, lod ? 0.03 : 0.09, hell, { caps: 'f', holes: [innen], sides: !lod });
  };
  /** Wandfeld zwischen zwei Lisenen, oben mit einem Fries aus kleinen Bögen: ein Rahmen, der vor der Wand liegt. */
  const feld = (w, y0, y1, bogen, rand = 0.28, dick = 0.09) => {
    if (lod) return;
    const a = w / 2 - rand;
    const t = (2 * a) / bogen;
    const r = t * 0.4;
    const yf = y1 - 0.14 - r;
    const innen = [[-a, y0 + 0.02], [a, y0 + 0.02]];
    for (let i = bogen - 1; i >= 0; i--) for (let k = 0; k <= 4; k++) innen.push([-a + (i + 0.5) * t + Math.cos((k * Math.PI) / 4) * r, yf + Math.sin((k * Math.PI) / 4) * r]);
    F.extrude([[-w / 2, y0], [w / 2, y0], [w / 2, y1], [-w / 2, y1]], 0, dick, tuff, { caps: 'f', holes: [innen] });
  };
  /** Rundes Fenster mit Rahmen, darin ein Kranz aus kleinen Kreisen. */
  const rund = (x, y, r, kranz = 6) => {
    const kreis = (rr, seg) => circle(rr, seg).map(([px, pz]) => [x + px, y + pz]);
    const seg = lod ? 8 : 16;
    F.extrude(kreis(r, seg), 0.014, 0.02, lod ? glas : dunkel, flach);
    F.extrude(kreis(r + 0.15, seg), 0, lod ? 0.03 : 0.1, hell, { caps: 'f', holes: [kreis(r, seg)], sides: !lod });
    if (!lod) for (let i = 0; i <= kranz; i++) F.disc(x + (i ? Math.sin((i / kranz) * 2 * Math.PI) * r * 0.63 : 0), y + (i ? Math.cos((i / kranz) * 2 * Math.PI) * r * 0.63 : 0), 0.03, r * 0.27, glas, { seg: 7 });
  };
  /** Kante aus abwechselnd dunklen und hellen Steinen. */
  const kante = (x, y0, y1, w, d, stufe = 0.76) => {
    if (lod) return F.box(x, y0, 0, w, y1 - y0, d, mix(dunkel, hell, 0.4), { skip: 'tkb' });
    const m = Math.round((y1 - y0) / stufe);
    for (let i = 0; i < m; i++) F.box(x, y0 + (i * (y1 - y0)) / m, 0, w - (i % 2) * 0.05, (y1 - y0) / m, d - (i % 2) * 0.05, i % 2 ? hell : dunkel, { skip: 'tkb' });
  };
  /** Knauf und Spitze auf einem Helm. */
  const knauf = (y, r, h, farbe = kupfer) => {
    F.cyl(0, y - 0.35, 0, r * 0.7, r * 0.45, 0.5, farbe, { seg: 6 });
    F.ball(0, y + 0.2, 0, r, farbe, { ws: lod ? 5 : 8, hs: lod ? 3 : 5, sy: 0.6 });
    F.cyl(0, y + 0.2, 0, r * 0.22, r * 0.1, h, farbe, { seg: 4 });
  };
  /** Kleine Gaube auf der Dachschräge. */
  const gaube = (x, y, z) => {
    if (lod) return;
    F.box(x, y, z - 0.5, 0.5, 0.62, 1, schiefer, { skip: 'bk' });
    F.rect(x, y + 0.12, z + 0.02, 0.3, 0.4, loch);
    b.gable(x, y + 0.62, z - 0.5, 0.5, 1.1, 0.3, schiefer, { axis: 'z', og: 0.06, oe: 0.08, ridge: false, soffit: schiefer });
  };

  // ================================================================ Langhaus
  const [xa, xe] = [-2.55, 17.85];
  const joch = (xe - xa) / 4;
  F.box((-3.2 + 20.95) / 2, 0, zm, 24.15, 10.6, 8, tuff, { g: [0.92, 1.05], skip: 'tb' });
  b.gable((-3.2 + 22.7) / 2, 10.6, zm, 25.9, 8, 3.7, schiefer, { axis: 'x', og: 0, oe: 0.35, giebel: tuff, ridge: false, soffit: tief });
  F.box((xa + xe) / 2, 10.2, -5.57, xe - xa, 0.16, 0.2, kupfer, { skip: 'k', bottom: true }); // (die Rinne hängt am Rand des Dachs)
  for (const s of [-1, 1]) {
    F.box((xa + xe) / 2, 0, zm + s * 5.4, xe - xa, 5.4, 2.8, tuff, { g: [0.92, 1.05], skip: 'tb' });
    const pult = [[s * 4, 5.35], [s * 7.05, 5.28], [s * 7.05, 5.5], [s * 4, 7.15]];
    b.at(0, 0, zm, -Math.PI / 2, () => b.dach(() => F.extrude(s > 0 ? pult : pult.reverse(), -xe - 0.06, -xa, schiefer)));
  }
  for (const x of [0.2, 5.4, 10.6, 15.8]) gaube(x, 11.7, -6.85);
  // oben: je Joch fünf Bögen auf kleinen Säulen, die Fenster darin werden zur Mitte höher
  b.at((xa + xe) / 2, 0, -5.76, 0, () => {
    const mitten = Array.from({ length: 20 }, (_, i) => (Math.floor(i / 5) - 1.5) * joch + ((i % 5) - 2) * 0.86);
    nischenwand(b, xe - xa, 7.25, 10.4, mitten, 0.68, 2.4, 0.24, tuff);
    if (!lod) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
      const x = (j - 1.5) * joch + (i - 2.5) * 0.86;
      F.cyl(x, 7.25, 0.05, 0.075, 0.07, 1.95, hell, { seg: 5, top: false });
      F.box(x, 9.2, 0.05, 0.2, 0.14, 0.2, hell, { skip: 'k', bottom: true });
    }
    b.at(0, 0, -0.24, 0, () => mitten.forEach((x, i) => loecher(x, 7.35, 0.5, [0.75, 1.5, 2.1, 1.5, 0.75][i % 5], glas)));
    F.box(0, 10.18, 0.05, xe - xa, 0.12, 0.1, hell, { skip: 'k', bottom: true });
  });
  // unten: die Fächerfenster, das Portal und die Strebepfeiler
  b.at((xa + xe) / 2, 0, -3.2, 0, () => {
    const tor = 0.5 * joch;
    for (const [l, r] of [[(xa - xe) / 2, tor - 1.35], [tor + 1.35, (xe - xa) / 2]]) F.box((l + r) / 2, 0, 0.08, r - l, 0.8, 0.16, dunkel, { skip: 'kb' }); // (offen vor dem Portal)
    F.box(0, 5.1, 0.05, xe - xa, 0.18, 0.1, hell, { skip: 'k', bottom: true });
    for (const j of [0, 1, 3]) {
      const x = (j - 1.5) * joch;
      const rand = arch(x, 3.5, 2.75, 2.1, lod ? 6 : 14);
      const innen = arch(x, 3.06, 2.95, 1.7, lod ? 6 : 14);
      F.extrude(rand, 0, lod ? 0.03 : 0.1, hell, { caps: 'f', holes: [innen], sides: !lod });
      const m = lod ? 7 : 35;
      const fach = Array.from({ length: m + 1 }, (_, i) => {
        const a = (i / m) * Math.PI;
        const r = lod ? 0.95 : 0.82 + 0.18 * Math.abs(Math.sin(7 * a));
        return [x + Math.cos(a) * r * 1.38, 3.02 + Math.sin(a) * r * 1.5];
      });
      F.extrude(fach, 0.014, 0.02, glas, flach);
      if (!lod) for (let i = 1; i < 7; i++) F.rod([x, 3.1, 0.04], [x + Math.cos((i / 7) * Math.PI) * 1.1, 3.05 + Math.sin((i / 7) * Math.PI) * 1.2, 0.04], 0.03, dunkel, { seg: 3 });
    }
    b.at(tor, 0, 0, 0, () => {
      // gestaffelte Bögen aus gelbem Sandstein, dazwischen dunkle Säulen
      const stufen = lod ? [[4.3, 5.2, 0.5, portal], [2.9, 4.4, 0.2, portal]] : [[4.3, 5.2, 0.5, portal], [3.9, 4.98, 0.42, loch], [3.56, 4.8, 0.36, portal], [3.2, 4.6, 0.28, loch], [2.9, 4.42, 0.22, portal]];
      for (const [w, h, d, f] of stufen) {
        const innen = arch(0, w - (lod ? 1.3 : 0.4), 0, h - (lod ? 0.65 : 0.2), lod ? 5 : 12);
        const aussen = arch(0, w, 0, h, lod ? 5 : 12);
        F.extrude([...aussen.slice(1), aussen[0], innen[0], ...innen.slice(2).reverse(), innen[1]], 0, d, f, { caps: 'f' });
      }
      // das Bogenfeld aus Gold mit dem Engel und Maria
      F.extrude(arch(0, 2.44, 3.25, 1.1, lod ? 5 : 12), 0.02, 0.06, gold, flach);
      if (!lod) for (const [x, f] of [[-0.5, LACK.himmel], [0.5, LACK.weinrot]]) {
        F.frust(x, 3.32, 0.1, 0.34, 0.1, 0.18, 0.08, 0.6, f, { skip: 'kb' });
        F.disc(x, 4.02, 0.12, 0.12, hell, { seg: 8 });
      }
      F.box(0, 3.1, 0.1, 2.5, 0.2, 0.2, portal, { skip: 'k', bottom: true });
      F.box(0, 0, 0.05, 2.0, 3.1, 0.1, holz, { skip: 'kb' });
      if (!lod) {
        for (const x of [-0.52, 0.52]) for (let i = 0; i < 4; i++) F.box(x, 0.25 + i * 0.7, 0.115, 0.7, 0.5, 0.03, mix(holz, HOLZ.teer, 0.35), { skip: 'k', bottom: true });
        F.extrude(circle(1, 12).map(([x, y]) => [x * 0.26, 2.75 + y * 0.36]), 0.14, 0.17, FASSADE.weiss, { caps: 'f' });
      }
    });
    for (const j of [-1, 0, 1]) {
      F.box(j * joch, 0, 0.3, 0.72, 5.5, 0.6, pfeiler, { skip: 'kb' });
      F.box(j * joch, 0, 0.36, 0.84, 0.9, 0.74, dunkel, { skip: 'kb' });
    }
  });
  // (die Strebebögen steigen über das Dach des Seitenschiffs zur Wand darüber)
  b.at(0, 0, zm, -Math.PI / 2, () => {
    for (const j of [1, 2, 3]) {
      const x = xa + j * joch;
      F.extrude([[4.2, 8.2], [6.7, 5.7], [7.4, 5.5], [7.4, 6.05], [4.2, 8.95]], -x - 0.2, -x + 0.2, pfeiler, { caps: 'fb' });
      F.extrude([[4.2, 8.97], [7.5, 6.07], [7.5, 6.2], [4.2, 9.12]], -x - 0.26, -x + 0.26, dunkel, { caps: 'fb' });
    }
  });

  // ================================================================ Chor zwischen den Türmen, Apsis
  F.box(-15.3, 0, zm, 10.6, 9, 8.4, tuff, { g: [0.92, 1.05], skip: 'tb' });
  b.gable(-15.1, 9, zm, 11, 8.4, 3.3, schiefer, { axis: 'x', og: 0.06, oe: 0.32, giebel: tuff, ridge: false, soffit: tief });
  F.box(-14.5, 8.68, -5.39, 8.1, 0.16, 0.2, kupfer, { skip: 'k', bottom: true });
  for (const x of [-16.6, -12.4]) gaube(x, 9.75, -6.45);
  b.at(-14.5, 0, -5.8, 0, () => {
    feld(7.9, 7.4, 8.8, 15, 0.1);
    F.box(0, 0, 0.06, 7.9, 1.3, 0.12, dunkel, { skip: 'kb' });
    for (const x of [-0.1, 2.75]) {
      const innen = arch(x, 2.2, 3.4, 3.9, lod ? 4 : 10, true);
      F.extrude(arch(x, 2.5, 3.4, 4.1, lod ? 4 : 10, true), 0, 0.08, mix(tuff, dunkel, 0.45), { caps: 'f', holes: [innen], sides: !lod });
      rund(x, 5.7, 0.68, 0);
    }
    kante(1.32, 1.3, 7.3, 0.42, 0.3);
    // der kleine Vorbau mit Pultdach neben dem Querhaus, links der zugemauerte Bogen unter seinem Dächlein
    b.at(2.9, 0, 0, 0, () => {
      F.box(0, 0, 0.75, 1.8, 2.1, 1.5, tuff, { skip: 'tkb' });
      const pult = [[0, 2.1], [1.75, 2.02], [1.75, 2.2], [0, 3.3]];
      b.at(0, 0, 0, -Math.PI / 2, () => b.dach(() => F.extrude(pult, -1.0, 1.0, schiefer)));
      b.at(0, 0, 1.5, 0, () => fenster(0, 0.05, 0.95, 1.75, 0.18, loch));
    });
    F.box(-3.1, 0, 0.2, 1.3, 2.9, 0.4, mix(tuff, tief, 0.5), { skip: 'tkb' });
    b.gable(-3.1, 2.9, 0.22, 1.3, 0.44, 0.5, mix(schiefer, LACK.oliv, 0.3), { axis: 'z', og: 0.05, oe: 0.1, ridge: false, soffit: tief });
  });
  b.at(-20.6, 0, zm, -Math.PI / 2, () => {
    // (local: +z zeigt nach links, also nach Osten)
    const bogen = r => Array.from({ length: lod ? 6 : 11 }, (_, i) => { const a = ((i / (lod ? 5 : 10)) * 2 - 1) * 90 * GRAD; return [Math.sin(a) * r, Math.cos(a) * r]; });
    loft(F, [[bogen(2.68), 0], [bogen(2.68), 7.6]], tuff, { top: false, g: [0.92, 1.05] });
    loft(F, [[bogen(2.78), 0], [bogen(2.78), 1.2]], dunkel);
    loft(F, [[bogen(2.78), 5.7], [bogen(2.78), 5.85]], dunkel, { bottom: true });
    b.dach(() => loft(F, [[bogen(2.98), 7.5], [bogen(2.98), 7.66], [bogen(0.02), 9.5]], schiefer, { bottom: true, top: false }));
    const m = lod ? 5 : 5;
    for (let i = 0; i < m; i++) b.at(0, 0, 0, ((i + 0.5) / m - 0.5) * 180 * GRAD, () => b.at(0, 0, 2.68 * Math.cos((lod ? 18 : 18) * GRAD) + (lod ? 0.01 : 0.12), 0, () => {
      fenster(0, 2.5, 0.75, 2.4, 0.13);
      for (const s of [-1, 0, 1]) loecher(s * 0.48, 6.0, 0.34, 1.1);
    }));
    // der Giebel darüber
    b.at(0, 0, 0.0, 0, () => { for (const [x, h] of [[-1.0, 0.8], [0, 1.4], [1.0, 0.8]]) loecher(x, 9.9, 0.6, h, tief); });
  });

  // ================================================================ Die beiden Türme am Chor
  /** Eine Turmseite in der Wandebene. ab: Was tiefer liegt, verdeckt das Kirchendach. */
  const turmseite = (ab, tuer) => {
    const w = 4.2;
    if (ab < 1) {
      F.box(0, 0, 0.09, w + 0.18, 1.4, 0.18, dunkel, { skip: 'kb' });
      if (tuer) b.at(0.35, 0, 0.18, 0, () => fenster(0, 0.02, 0.6, 1.05, 0.14, loch));
      // zwei Reihen hoher Blendbögen, darüber vier kleine
      nischenwand(b, w, 1.4, 3.3, [-0.85, 0.85], 1.3, 1.6, 0.12, tuff);
      nischenwand(b, w, 3.5, 5.9, [-0.85, 0.85], 1.3, 2.1, 0.12, tuff);
      nischenwand(b, w, 6.1, 8.1, [-1.27, -0.42, 0.42, 1.27], 0.6, 1.2, 0.12, tuff);
      feld(w, 7.4, 8.1, 8, 0.5, 0.06);
      nischenwand(b, w, 8.3, 10.6, [-1.27, -0.42, 0.42, 1.27], 0.6, 1.5, 0.12, tuff);
      feld(w, 9.9, 10.6, 8, 0.5, 0.06);
      b.at(0, 0, -0.12, 0, () => { for (const x of [-0.42, 0.42]) loecher(x, 8.4, 0.5, 1.3); });
      for (const y of [3.3, 5.9, 8.1]) F.box(0, y, 0.03, w + 0.06, 0.2, 0.18, y > 5 ? dunkel : hell, { skip: 'k', bottom: true });
      for (const s of [-1, 1]) kante(s * 1.88, 1.39, 10.6, 0.46, 0.14, 0.92);
    }
    // darüber liegt die Wand wieder hinter den Blendbögen
    const zurueck = ab < 1 ? 0.12 : 0;
    F.box(0, 10.6, 0.05 - zurueck / 2, w + 0.16, 0.24, 0.24 + zurueck, dunkel, { skip: 'k', bottom: true });
    b.at(0, 0, -zurueck, 0, () => {
      for (const [y, h] of [[11.0, 1.15], [13.75, 1.1]]) {
        if (y < ab) continue;
        F.box(0, y - 0.16, 0.04, 1.9, 0.14, 0.1, dunkel, { skip: 'k', bottom: true });
        for (const i of [-1, 0, 1]) {
          loecher(i * 0.52, y, 0.38, h + (i ? 0 : 0.15));
          if (!lod) F.extrude(arch(i * 0.52, 0.52, y + h - 0.45, 0.52 + (i ? 0 : 0.15), 5), 0, 0.012, hell, flach);
        }
        if (!lod) for (const s of [-1, 1]) F.cyl(s * 0.26, y, 0.05, 0.05, 0.045, h - 0.2, hell, { seg: 5 });
      }
      feld(w, 10.84, 13.4, 1, 0.42, 0.06);
      feld(w, 13.5, 15.6, 9, 0.42, 0.06);
    });
  };
  for (const s of [1, -1]) b.at(-20.5, 0, zm + s * 4.9, 0, () => {
    F.box(0, 0, 0, 4.2, 15.8, 4.2, tuff, { g: [0.92, 1.05], skip: 'tb' });
    F.box(0, 15.6, 0, 4.44, 0.22, 4.44, hell, { bottom: true });
    const viereck = r => [[-r, -r], [r, -r], [r, r], [-r, r]];
    b.dach(() => loft(F, [[viereck(2.42), 15.82], [viereck(1.2), 17.1], [viereck(0.09), 22.2]], schiefer, { bottom: true, top: false }));
    b.at(0, 0, 0, 0, () => knauf(22.3, 0.2, 1.1));
    for (const [rot, ab] of s > 0 ? [[0, 0], [-90, 0], [90, 11]] : [[0, 11], [-90, 0]]) b.at(0, 0, 0, rot * GRAD, () => b.at(0, 0, 2.1 + (ab ? 0 : 0.12), 0, () => turmseite(ab, rot === 0)));
  });

  // ================================================================ Querhaus mit seinen Kanten
  const xq = -6.5;
  b.at(xq, 0, -4.6, 0, () => {
    const R = 4.3;
    const ecke = k => [Math.sin(k * 36 * GRAD) * R, Math.cos(k * 36 * GRAD) * R];
    const umriss = [ecke(-2), ecke(-1), ecke(0), ecke(1), ecke(2), [ecke(2)[0], -1.6], [ecke(-2)[0], -1.6]];
    const gross = e => grow(umriss, e);
    loft(F, [[umriss, 0], [umriss, 10.1]], tuff, { top: false, g: [0.92, 1.05] });
    loft(F, [[gross(0.16), 0], [gross(0.16), 0.85]], dunkel);
    loft(F, [[gross(0.12), 4.5], [gross(0.12), 4.72]], dunkel, { bottom: true });
    loft(F, [[gross(0.24), 8.36], [gross(0.24), 8.54]], hell, { bottom: true });
    b.dach(() => loft(F, [[gross(0.3), 9.98], [gross(0.3), 10.14]], kupfer, { bottom: true }));
    // (der First nach der Lage der Ecken, nicht nach ihrer Reihenfolge: grow dreht sie um, und das Dach war in sich verdreht)
    const traufe = gross(0.34);
    b.dach(() => loft(F, [[traufe, 10.14], [traufe.map(([, z]) => [0, z < -1 ? -3 : 0]), 13.7]], schiefer, { bottom: true, top: false }));
    for (const k of [-1.5, -0.5, 0.5, 1.5]) b.at(0, 0, 0, k * 36 * GRAD, () => b.at(0, 0, R * Math.cos(18 * GRAD), 0, () => {
      const w = 2 * R * Math.sin(18 * GRAD) - 0.02;
      feld(w, 0.85, 4.5, 4, 0.3);
      rund(0, 3.05, 0.5);
      feld(w, 4.72, 8.36, 4, 0.3);
      fenster(0, 5.15, 0.82, 2.4, 0.18);
      // die kleine Galerie unter dem Dach
      F.rect(0, 8.54, 0.012, w - 0.1, 1.0, loch);
      b.at(0, 0, 0.04, 0, () => nischenwand(b, w, 8.54, 9.98, [-0.69, -0.23, 0.23, 0.69].map(x => x * 1.1), 0.4, 0.85, 0.12, tuff));
    }));
    for (let k = -2; k <= 2; k++) b.at(0, 0, 0, k * 36 * GRAD, () => b.at(0, 0, R + 0.02, 0, () => { kante(0, 0.85, 8.36, 0.6, 0.3); F.box(0, 8.54, 0, 0.5, 1.44, 0.3, hell, { skip: 'tkb' }); }));
  });
  // (auf der Rückseite, die niemand sieht, ein einfacher Arm)
  F.box(xq, 0, -15.2, 8.2, 10.1, 3.4, tuff, { skip: 'tb' });
  b.gable(xq, 10.1, -14.5, 8.2, 4.8, 3.6, schiefer, { axis: 'z', og: 0, oe: 0.3, giebel: tuff, ridge: false, soffit: tief });

  // ================================================================ Der Turm über der Vierung
  b.at(xq, 0, zm, 0, () => {
    const R = 3.95;
    const a = R * FLACH;
    const s = 2 * R * Math.sin(Math.PI / 8);
    loft(F, [[achteck(R), 8], [achteck(R), 20]], tuff, { top: false, g: [0.96, 1.05] });
    for (const [y, h, e, f] of [[12.75, 0.2, 0.12, dunkel], [16.1, 0.22, 0.14, dunkel], [19.82, 0.2, 0.16, hell]]) loft(F, [[achteck(R + e), y], [achteck(R + e), y + h]], f, { bottom: true });
    rundum(b, 8, a, i => {
      const vorn = i < 3 || i > 5; // (die drei hinteren Seiten sieht niemand, sie bleiben glatt)
      F.tri([-s / 2, 20.02, 0], [s / 2, 20.02, 0], [0, 22.8, 0], tuff);
      if (!vorn) return;
      // unten zwei, darüber drei Schallöffnungen unter einem Bogen
      feld(s, 12.95, 16.1, 5, 0.36, 0.08);
      feld(s, 16.32, 19.82, 5, 0.36, 0.08);
      for (const [y, k, h, w] of [[13.35, 2, 1.25, 0.42], [16.95, 3, 1.45, 0.4]]) {
        const breit = k * (w + 0.1) + 0.16;
        if (!lod) F.extrude(arch(0, breit + 0.16, y - 0.1, h + 0.9, 8, true), 0, 0.05, hell, { caps: 'f', holes: [arch(0, breit, y, h + 0.7, 8, true)] });
        for (let j = 0; j < k; j++) loecher((j - (k - 1) / 2) * (w + 0.1), y, w, h + (k === 3 && j === 1 ? 0.2 : 0));
      }
      // der Giebel mit drei kleinen Öffnungen
      for (const q of [-1, 0, 1]) loecher(q * 0.3, 20.75, 0.22, 0.75 + (q ? 0 : 0.18));
      if (!lod) for (const q of [-1, 1]) {
        const leiste = [[q * (s / 2 + 0.04), 20.02], [q * (s / 2 + 0.04), 20.2], [0, 23.0], [0, 22.7]];
        F.extrude(q > 0 ? leiste : leiste.reverse(), 0, 0.1, hell, { caps: 'f' });
      }
    });
    // der Helm: acht Rauten, ihre Grate laufen auf die Spitzen der Giebel zu
    b.dach(() => {
      const spitze = [0, 39.6, 0];
      const giebel = i => [Math.sin(i * 45 * GRAD) * a, 22.85, Math.cos(i * 45 * GRAD) * a];
      const kehle = i => [Math.sin((i + 0.5) * 45 * GRAD) * R, 20.02, Math.cos((i + 0.5) * 45 * GRAD) * R];
      for (let i = 0; i < 8; i++) {
        F.tri(giebel(i), kehle(i), spitze, schiefer);
        F.tri(kehle(i), giebel(i + 1), spitze, schiefer);
      }
    });
    F.cyl(0, 39.1, 0, 0.13, 0.12, 0.7, kupfer, { seg: 6 });
    F.ball(0, 39.95, 0, 0.26, gold, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    F.rod([0, 40, 0], [0, 41.7, 0], 0.045, holz, { seg: 4 });
    F.rod([-0.42, 41.1, 0], [0.42, 41.1, 0], 0.045, holz, { seg: 4, caps: true });
  });

  // ================================================================ Die Westseite mit ihren runden Türmchen
  for (const s of [1, -1]) b.at(19.5, 0, zm + s * 5.0, 0, () => {
    F.cyl(0, 0, 0, 1.5, 1.42, 13.5, tuff, { seg: lod ? 8 : 16, top: false });
    F.cyl(0, 0, 0, 1.62, 1.6, 0.85, dunkel, { seg: lod ? 8 : 16 });
    loft(F, [[achteck(1.7), 13.4], [achteck(1.7), 13.62]], dunkel, { bottom: true });
    loft(F, [[achteck(1.55), 13.62], [achteck(1.55), 16.7]], tuff, { top: false });
    loft(F, [[achteck(1.72), 16.5], [achteck(1.72), 16.7]], hell, { bottom: true });
    rundum(b, 8, 1.55 * FLACH, i => {
      if (i > 2 && i < 6) return;
      feld(1.18, 13.62, 16.5, 2, 0.16, 0.06);
      F.rect(0, 14.3, 0.02, 0.32, 1.35, loch);
    });
    b.dach(() => loft(F, [[achteck(1.86), 16.7], [achteck(1.2), 17.75], [achteck(0.08), 21.6]], schiefer, { bottom: true, top: false }));
    knauf(21.7, 0.18, 1);
    if (s > 0) for (const y of [4.6, 6.6, 8.6, 10.4, 12.1]) b.at(0, 0, 0, (y > 8 ? 12 : 40) * GRAD, () => F.box(0, y, 1.4, 0.26, 0.6, 0.14, loch, { skip: 'k', bottom: true }));
  });
  F.box(21.85, 0, zm, 2.3, 11.7, 9.3, tuff, { g: [0.92, 1.05], skip: 'tb' });
  b.at(23, 0, zm, Math.PI / 2, () => {
    const giebel = [[-4.65, 10.95], [4.65, 10.95], [4.65, 11.7], [0, 15.7], [-4.65, 11.7]];
    F.extrude(giebel, -0.5, 0, tuff, { caps: 'fb' });
    if (lod) { for (const [x, h] of [[-2.6, 0.9], [2.6, 0.9]]) loecher(x, 11.3, 0.6, h, tief); } else {
      // sieben Blenden steigen zur Mitte an
      const loch7 = [[-3.3, 11.2, 0.75], [-2.35, 11.2, 1.55], [-1.3, 12.95, 0.85], [0, 13.3, 1.35], [1.3, 12.95, 0.85], [2.35, 11.2, 1.55], [3.3, 11.2, 0.75]].map(([x, y, h]) => arch(x, 0.62, y, h, 6));
      const kreis = circle(0.86, 18).map(([x, y]) => [x, 12.25 + y]);
      F.extrude(giebel, 0, 0.16, tuff, { caps: 'f', holes: [...loch7, kreis] });
      for (const l of loch7) F.extrude(l, 0.004, 0.01, tief, flach);
    }
    rund(0, 12.25, 0.7);
    for (const q of [-1, 1]) {
      const leiste = [[q * 4.75, 11.66], [q * 4.75, 11.86], [0, 15.95], [0, 15.68]];
      F.extrude(q > 0 ? leiste : leiste.reverse(), -0.56, 0.2, hell, { caps: 'fb' });
    }
    F.box(0, 10.75, 0.06, 9.4, 0.22, 0.24, dunkel, { skip: 'k', bottom: true });
    fenster(0, 6.2, 1.3, 3.9, 0.16);
    fenster(0, 3.15, 0.95, 2.45, 0.14);
    if (!lod) {
      for (const y of [7.1, 8, 8.9]) F.box(0, y, 0.03, 1.3, 0.05, 0.03, dunkel, { skip: 'k', bottom: true });
      F.box(0, 6.2, 0.03, 0.05, 3.8, 0.03, dunkel, { skip: 'k' });
      F.extrude(circle(1, 10).map(([x, y]) => [x * 0.26, 2.4 + y * 0.34]), 0, 0.08, kupfer, { caps: 'f' });
    }
    for (const x of [-2.3, 2.3]) {
      const innen = arch(x, 0.9, 6, 2.1, lod ? 4 : 8, true);
      F.extrude(innen, 0.014, 0.02, tief, flach);
      F.extrude(arch(x, 1.16, 5.88, 2.36, lod ? 4 : 8, true), 0, lod ? 0.03 : 0.08, hell, { caps: 'f', holes: [innen], sides: !lod });
    }
    F.box(0, 0, 0.04, 1.3, 1.5, 0.08, loch, { skip: 'kb' });
    if (!lod) for (let i = 0; i < 6; i++) F.box(-0.55 + i * 0.22, 0, 0.1, 0.05, 1.45, 0.05, dunkel, { skip: 'kb' });
  });
}), BONN.tuff, BONN.tief, BONN.pfeiler);

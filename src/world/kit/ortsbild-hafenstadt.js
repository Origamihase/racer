// Zwei Wahrzeichen am Wasser, die bis zum 30.12.2026 aus Hallen und Kästen bestanden (#672): das Guggenheim-Museum in Bilbao mit
// seinen Schalen aus Titan und das Segelhochhaus in Bremerhaven. Vorbilder und was vereinfacht ist: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { DECKE, FASSADE, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { SURF } from './brunnen-formen.js';
import { davorFrei, quader, teil } from './ortsbild-bau.js';
import { RINDE } from '../../curve.js';
import { circle, grow, loft, outward, rrect } from './wahrzeichen-formen.js';

const { sin, cos, PI, min, max, sign, abs } = Math;
const beide = fn => { fn(-1); fn(1); };
const TAU = 2 * PI;

/** Wasser vor dem Haus: vorn eine niedrige Mauer zum Platz, hinten die hohe Uferwand; dazwischen Wasser. */
export function ufer(b, w, hinten, { mauer, kante, wasser }) {
  const { F, W } = b;
  const h = 0.64; // der Sockel nebenan ist 68 cm hoch, die Mauer bleibt 4 cm darunter
  for (const [z, d, y] of [[-0.3, 0.6, 0.38], [hinten - 0.3, 0.6, h]]) { // vorn niedriger, damit man vom Platz aufs Wasser sieht
    F.box(0, 0, z, w, y - 0.12, d, mauer, { skip: 'tb' });
    F.box(0, y - 0.12, z, w, 0.12, d + 0.1, kante, { bottom: true });
  }
  beide(s => F.box(s * (w / 2 - 0.25), 0, hinten / 2 - 0.3, 0.5, 0.34, -hinten - 0.5, mauer, { skip: 'bfk' }));
  F.box(0, 0, (hinten - 0.6) / 2, w - 1, 0.08, -hinten - 0.6, mix(wasser, P.ink, 0.4), { skip: 'bfklr' });
  W.poolRect(0, 0.27, (hinten - 0.6) / 2, w - 1, -hinten - 0.6, wasser, { rings: 0.05 });
}
/** Straßenlaterne: Mast und Kopf. */
function lampe(b, x, y, z, h) {
  const { F, lod } = b;
  F.cyl(x, y, z, 0.07, 0.05, h, P.steel, { seg: 5 });
  if (!lod) F.box(x, y + h, z, 0.5, 0.12, 0.3, FASSADE.blech, { bottom: true });
}

// ==== Guggenheim-Museum ===================================================================================================================
const blech = mix(mix(FASSADE.zink, FASSADE.muschel, 0.42), FASSADE.blech, 0.42);
const titan = [blech, mix(blech, FASSADE.alu, 0.3), mix(blech, FASSADE.blech, 0.16)]; // die Reihen des Blechs unterscheiden sich nur wenig
const schatten = mix(blech, FASSADE.blech, 0.3);
const kalkblock = mix(FASSADE.travertin, STEIN.kalk, 0.45);
const glas = mix(P.glassDark, FASSADE.stahl, 0.4);

/** Weiche Kurve durch Stützwerte, u von 0 bis 1 (Catmull-Rom). */
function weich(werte, u) {
  const n = werte.length - 1;
  const i = min(n - 1, Math.floor(u * n));
  const t = u * n - i;
  const [a, p, q, c] = [i - 1, i, i + 1, i + 2].map(k => werte[min(n, max(0, k))]);
  return p.map((_, k) => 0.5 * (2 * p[k] + (q[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * q[k] - c[k]) * t * t + (3 * p[k] - a[k] - 3 * q[k] + c[k]) * t ** 3));
}
/**
 * Eine Schale aus Titanblech. ringe: von unten nach oben [y, x, z, rx, rz, Drehung]. spitz macht aus dem Oval ein Blatt mit zwei Kanten.
 * farben wechseln von Blechreihe zu Blechreihe, oben liegt ein schräger Deckel (neigung: Meter je Meter in x).
 */
function schale(b, ringe, { spitz = 1, farben = titan, neigung = 0, reihen = 12 }) {
  const { G, lod } = b;
  const [n, m] = lod ? [12, 4] : [26, reihen];
  const kette = Array.from({ length: m + 1 }, (_, j) => {
    const [y, x, z, rx, rz, a] = weich(ringe, j / m);
    const pts = Array.from({ length: n }, (__, i) => {
      const t = i / n * TAU;
      const [u, v] = [cos(t) * rx, sign(sin(t)) * abs(sin(t)) ** spitz * rz];
      return [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
    });
    return [outward(pts), y, x];
  });
  const oben = kette.at(-1);
  const deckel = (px) => oben[1] + (px - oben[2]) * neigung;
  const lagen = kette.map(([pts, y], j) => [pts, j === m && neigung ? deckel : y]);
  loft(G, lagen, Array.from({ length: m }, (_, j) => farben[j % farben.length]), { smooth: 0.62, top: false, bottom: !lod && ringe[0][0] > 1.2, g: [0.8, 1.14], licht: false });
  b.dach(() => {
    const mitte = [oben[0].reduce((s, p) => s + p[0], 0) / n, oben[0].reduce((s, p) => s + p[1], 0) / n];
    oben[0].forEach((p, i) => {
      const q = oben[0][(i + 1) % n];
      b.F.tri([q[0], deckel(q[0]), q[1]], [p[0], deckel(p[0]), p[1]], [mitte[0], deckel(mitte[0]) + 0.12, mitte[1]], farben[0]);
    });
  });
}

export const guggenheim = davorFrei(quader(teil(45, 17.5, 27, b => {
  const { F, G, lod } = b;
  ufer(b, 44.9, -4.4, { mauer: mix(STEIN.grauwacke, FASSADE.schiefer, 0.4), kante: kalkblock, wasser: mix(SURF, LACK.see, 0.55) });
  F.box(0, 0, -11, 44.9, 0.6, 12, FASSADE.kiesel, { skip: 'b' }); // die Uferpromenade
  // Rechts die Blöcke aus Kalkstein mit ihrem hohen Fenster
  F.box(17.8, 0.5, -12.6, 9, 11.2, 8, kalkblock);
  F.box(11.4, 0.5, -11.8, 13, 4, 8.4, kalkblock);
  G.box(19.4, 0.62, -8.52, 4.2, 6.6, 0.12, glas, { skip: 'k', bottom: true, licht: true });
  for (const x of lod ? [] : [17.9, 19.4, 20.9]) F.box(x, 0.62, -8.42, 0.12, 6.6, 0.1, FASSADE.alu, { skip: 'k', bottom: true });
  F.box(19.4, 7.2, -8.4, 4.8, 0.4, 0.5, FASSADE.alu, { bottom: true });
  // Die breite Trommel davor: Sie wird nach oben weiter und neigt sich nach vorn
  schale(b, [[4.4, 7.4, -10.6, 6.6, 3.2, 0], [7, 7.4, -10.3, 7.1, 3.8, 0], [10.4, 7.5, -10, 7.4, 4.2, 0.02], [13.2, 7.6, -9.8, 7.1, 4.1, 0.03]], { spitz: 0.62, reihen: 10, neigung: -0.03 });
  // Der hohe Körper mit seiner geschwungenen Kante: unten breit, in der Mitte schmal, oben lädt er nach links aus
  schale(b, [[0.5, -4.6, -9.2, 4.9, 3.1, 0.3], [5, -4.1, -9.5, 4.2, 2.8, 0.16], [9.6, -3.3, -9.9, 3.3, 2.5, 0], [14, -3.8, -10.1, 3.8, 2.5, -0.14], [18.2, -4.9, -10.3, 4.8, 2.4, -0.3]],
    { spitz: 1.9, neigung: 0.3, farben: [schatten, titan[2]], reihen: 16 });
  // Dahinter die Blüte: mehrere Schalen, die sich gegeneinander neigen
  schale(b, [[8, -1.4, -11.6, 2.4, 2.4, 0.5], [13, -1, -11.7, 2.9, 2.5, 0.35], [18, -0.9, -11.8, 3.2, 2.3, 0.1], [22, -1.8, -12, 2.6, 1.8, -0.2]], { spitz: 1.7, neigung: -0.45, farben: [titan[1], titan[0]] });
  schale(b, [[12, 1.8, -13.4, 3, 2.2, -0.2], [17, 2.3, -13.5, 3.5, 2.3, -0.3], [21, 1.7, -13.7, 3.1, 1.9, -0.45], [24, 0.4, -13.9, 1.9, 1.2, -0.6]], { spitz: 1.4, neigung: -0.4, farben: [titan[1], titan[0]] });
  schale(b, [[10, 6.2, -12.8, 3.4, 2.9, 0.25], [14.6, 6.1, -12.7, 4, 3.1, 0.2], [18.4, 5, -12.7, 3.9, 2.8, 0.1], [21, 3.4, -12.8, 3, 2.1, 0]], { spitz: 0.8, neigung: -0.42 });
  schale(b, [[10, 11.4, -13.4, 2.3, 2.6, -0.3], [14.6, 11.7, -13.4, 2.6, 2.8, -0.35], [18, 10.7, -13.4, 2.5, 2.4, -0.45], [20.6, 9, -13.5, 1.7, 1.6, -0.6]], { spitz: 1.5, neigung: -0.55, farben: [titan[1], titan[0]], reihen: 10 });
  schale(b, [[9, -8, -13.6, 2, 1.8, 0.2], [14, -7.6, -13.7, 2.4, 1.8, 0.1], [17.6, -8.4, -13.8, 2.8, 1.6, -0.1]], { spitz: 1.5, neigung: 0.35, farben: [titan[2], titan[0]], reihen: 8 });
  G.box(0.4, 0.6, -13.2, 9, 9, 1.2, glas, { skip: 'bk', licht: b.brennt(2, 1) }); // die Halle zwischen den Schalen
  // Links das Glas der Halle und das große Vordach auf einem einzigen Pfeiler, dahinter ein flacher Rücken
  G.box(-8.6, 0.6, -11.6, 3.6, 11.2, 3, glas, { skip: 'b', licht: b.brennt(1, 1) });
  if (!lod) for (let i = 0; i < 4; i++) F.box(-8.6, 2.8 + i * 2.6, -10.06, 3.64, 0.14, 0.12, FASSADE.alu, { skip: 'k', bottom: true });
  schale(b, [[0.5, -13.6, -13, 4.6, 3, 0.05], [4.4, -13.7, -13, 4.9, 3.1, 0.05], [8, -14, -13.1, 4.2, 2.7, 0.08], [9.8, -14.4, -13.2, 2.8, 1.9, 0.1]], { spitz: 0.9, neigung: 0.18, reihen: 8 });
  b.dach(() => loft(F, [[outward([[-17.4, -7.2], [-6.2, -6.8], [-6.6, -11.2], [-16.6, -11.6]]), 11.3], [outward([[-17.6, -7], [-6, -6.6], [-6.4, -11.2], [-16.8, -11.6]]), 12]], titan[2], { bottom: true }));
  F.cyl(-14.6, 0.5, -8.2, 0.62, 0.5, 11, kalkblock, { seg: lod ? 6 : 12 });
  // Ganz links der gespaltene Turm neben der grünen Brücke mit ihrem roten Bogen
  for (const [x, kipp] of [[-19.6, -0.55], [-18.2, 0.5]]) {
    F.extrude([[x - 0.55, 0.5], [x + 0.55, 0.5], [x + 0.7 + kipp * 2.4, 16.4 - abs(kipp)], [x - 0.7 + kipp * 2.4, 16.8 - abs(kipp)]], -11.4, -9.4, kalkblock);
  }
  if (!lod) for (let i = 0; i < 6; i++) F.rod([-19.6 - i * 0.18, 2.6 + i * 2.2, -10.4], [-18.2 + i * 0.16, 3.6 + i * 2.2, -10.4], 0.09, P.steel, { seg: 4 });
  F.box(-21.2, 5.6, -11.4, 1.7, 0.7, 11, LACK.tuerkis, { bottom: true });
  beide(s => F.extrude([[-21.2 + s * 0.95 - 0.2, 0.5], [-21.2 + s * 0.95 + 0.2, 0.5], [-21.2 + s * 0.42 + 0.22, 10], [-21.2 + s * 0.95 + 0.24, 14.8], [-21.2 + s * 0.95 - 0.24, 14.8], [-21.2 + s * 0.42 - 0.22, 10]], -7.7, -6.9, LACK.geranie));
  F.box(-21.2, 9.2, -7.3, 1.1, 1.5, 0.7, LACK.geranie, { bottom: true });
  for (const x of lod ? [] : [-15, -9, 2.6, 9.4, 16.4, 21.4]) lampe(b, x, 0.6, -5.5, 3.6);
}), kalkblock));

// ==== Segelhochhaus =======================================================================================================================
const band = mix(FASSADE.weiss, FASSADE.alu, 0.18);
const scheibe = mix(P.glassDark, FASSADE.anthrazit, 0.3);
const deich = [P.grass[1], P.grass[2]];

export const segelhochhaus = davorFrei(teil(46, 16, 47, b => {
  const { F, G, lod } = b;
  ufer(b, 45.9, -4, { mauer: mix(STEIN.grauwacke, FASSADE.schiefer, 0.4), kante: mix(STEIN.grauwacke, FASSADE.kiesel, 0.5), wasser: mix(SURF, LACK.see, 0.6) });
  // Der Deich: erst Gras, dann der Weg
  b.organisch(() => { for (let i = 0; i < 12; i++) { const [x0, x1] = [-22.95 + i * 3.825, -22.95 + (i + 1) * 3.825]; F.quad([x0, 0.6, -4.5], [x1, 0.6, -4.5], [x1, 1.5, -6.6], [x0, 1.5, -6.6], deich[(i * 7) % 3 ? 0 : 1]); } }, RINDE);
  F.box(0, 0, -11.3, 45.9, 1.5, 9.4, FASSADE.kiesel, { skip: 'b' });
  beide(s => F.tri([s * 22.95, 0, -4.5], [s * 22.95, 0, -6.6 - 0.01], [s * 22.95, 1.5, -6.6], deich[0], { beide: true }));
  // Der Turm ist im Grundriss eine Linse. Links steht seine Kante senkrecht, rechts wölbt sie sich wie ein Segel im Wind
  const [fuss, dach, x0] = [1.4, 35.4, -9.4];
  const rechts = y => { const u = (y - fuss) / (dach - fuss); return 12.6 + 3.3 * sin(PI * min(1, 0.16 + 0.78 * u)) - 2.6 * max(0, u - 0.62) ** 1.4 * 3; };
  const n = lod ? 9 : 16;
  const linse = (y, e = 0) => {
    const w = rechts(y);
    const pts = [];
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const t = s > 0 ? i / n : 1 - i / n;
      pts.push([x0 + w * t, -10.6 + s * 4.7 * sin(PI * (0.06 + 0.88 * t)) ** 0.8]);
    }
    return e ? grow(outward(pts), e) : outward(pts);
  };
  const stock = lod ? 3.4 : 1.7;
  const etagen = Math.round((dach - fuss) / stock);
  for (let i = 0; i < etagen; i++) {
    const y = fuss + i * stock;
    const h = stock * 0.42;
    loft(F, [[linse(y + stock / 2, 0.16), y], [linse(y + stock / 2, 0.16), y + h]], band, { smooth: 0.6, bottom: true, top: true });
    loft(G, [[linse(y + stock / 2), y + h], [linse(y + stock / 2), y + stock]], scheibe, { smooth: 0.6, top: false, hell: linse(0).map((_, k) => b.brennt(Math.floor(k / 3), i)) });
  }
  loft(F, [[linse(dach, 0.2), dach], [linse(dach, 0.2), dach + 0.8]], band, { smooth: 0.6, top: true });
  // Vor der gewölbten Kante steht das Gitter aus Stahl
  const bogen = (y, aus, z) => [x0 + rechts(y) + aus, y, z];
  const hoch = Array.from({ length: (lod ? 5 : 11) }, (_, i) => fuss + (dach + 1.6 - fuss) * i / (lod ? 4 : 10));
  for (const z of [-9.4, -11.8]) for (let i = 1; i < hoch.length; i++) F.rod(bogen(hoch[i - 1], 1.1, z), bogen(hoch[i], 1.1, z), 0.11, band, { seg: lod ? 4 : 6 });
  if (!lod) for (let i = 0; i < hoch.length; i++) {
    F.rod(bogen(hoch[i], 1.1, -9.4), bogen(hoch[i], 1.1, -11.8), 0.07, band, { seg: 4 });
    beide(s => F.rod(bogen(hoch[i], 1.1, -10.6 + s * 1.2), bogen(hoch[i], -0.4, -10.6 + s * 0.6), 0.06, band, { seg: 4 }));
  }
  // Oben ragt links die runde Plattform über den Rand, darauf der Gittermast
  const [px, pz] = [-7.2, -10.4];
  F.lathe(px, dach + 0.7, pz, [[3, 0], [3, 1.3], [4.6, 1.75], [4.7, 2.1], [4.3, 2.2], [1.2, 2.3]], band, { seg: lod ? 12 : 26, bottom: true });
  const m0 = dach + 2.8;
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4; F.rod([px + cos(a) * 0.75, m0, pz + sin(a) * 0.75], [px + cos(a) * 0.2, m0 + 7.4, pz + sin(a) * 0.2], 0.09, FASSADE.alu, { seg: 4 }); }
  if (!lod) for (let k = 0; k < 6; k++) for (let i = 0; i < 3; i++) {
    const p = (j, q) => { const a = j * TAU / 3 + 0.4; const r = 0.75 - 0.55 * q / 6; return [px + cos(a) * r, m0 + q * 1.23, pz + sin(a) * r]; };
    F.rod(p(i, k), p(i + 1, k + 1), 0.045, FASSADE.alu, { seg: 3 });
  }
  F.rod([px, m0 + 7.2, pz], [px, m0 + 9.4, pz], 0.06, FASSADE.alu, { seg: 5, caps: true });
  // Links das runde Klimahaus aus Glas
  const huelle = (h, e) => rrect(12.4 - 2 * e, 7.4 - 2 * e, 3.4 - e * 0.6, lod ? 2 : 4, -16.6, -10.6).map(p => p);
  const profil = [[1.4, 0.9], [2.6, 0.2], [4, 0], [5.6, 0.35], [6.9, 1.1], [7.8, 2.2]];
  for (let i = 1; i < profil.length; i++) {
    const [[y0, e0], [y1, e1]] = [profil[i - 1], profil[i]];
    loft(G, [[huelle(y0, e0), y0], [huelle(y1, e1), y1]], mix(P.glass, FASSADE.alu, 0.4), { smooth: 0.5, top: false, licht: true });
    loft(F, [[huelle(y1, e1 - 0.1), y1 - 0.14], [huelle(y1, e1 - 0.1), y1 + 0.02]], band, { smooth: 0.5, bottom: true });
  }
  // Rechts die beiden weißen Wohntürme und davor die Glaskuppel mit ihrer Spitze
  for (const [x, z, h, w] of [[9.6, -13, 15.6, 6.4], [17.4, -13.6, 14, 7]]) {
    F.box(x, 1.4, z, w, h, 4.4, FASSADE.weiss, { skip: 'b' });
    const zeilen = lod ? 5 : 9;
    for (let i = 0; i < zeilen; i++) {
      const y = 2.2 + i * (h - 1) / zeilen;
      G.rect(x, y, z + 2.23, w - 0.7, (h - 1) / zeilen * 0.52, scheibe, { licht: b.brennt(x, i) });
      if (!lod) for (let k = 0; k < 3; k++) F.box(x + (k - 1) * w * 0.31, y - 0.12, z + 2.4, w * 0.2, 0.62, 0.42, FASSADE.frost, { skip: 'k', bottom: true });
    }
    F.box(x, h + 1.4, z, 2.4, 1.1, 2, FASSADE.kiesel, { skip: 'b' });
  }
  const [kx, kz] = [19, -8.4];
  G.lathe(kx, 1.45, kz, [[3.1, 0], [3, 1.6], [2.5, 3.2], [1.6, 4.6], [0.5, 5.7]], mix(P.petrol, P.glass, 0.4), { seg: lod ? 8 : 16, licht: true, bottom: false });
  for (let i = 0; i < (lod ? 4 : 8); i++) { const a = i * TAU / (lod ? 4 : 8); [[3.14, 0], [3.04, 1.6], [2.54, 3.2], [1.64, 4.6], [0.5, 5.75]].reduce((p, q) => { F.rod([kx + cos(a) * p[0], 1.45 + p[1], kz + sin(a) * p[0]], [kx + cos(a) * q[0], 1.45 + q[1], kz + sin(a) * q[0]], 0.07, band, { seg: 4 }); return q; }); }
  F.lathe(kx, 7.1, kz, [[0.55, 0], [0.2, 0.7], [0.05, 3]], DECKE.kupfer, { seg: 6 });
  loft(F, [[circle(3.3, lod ? 8 : 16, kx, kz), 1.45], [circle(3.3, lod ? 8 : 16, kx, kz), 1.9]], FASSADE.kiesel, { smooth: 0.5 });
}));

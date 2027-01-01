// Drei Ansichten am Wasser (#680, Runde 6): das Renaissance Center in Detroit, Béziers mit dem Pont Vieux unter der Kathedrale und der
// Seenotkreuzer im Museumshafen von Büsum. Bis zum 1.1.2027 standen dort drei glatte Speicher, vier Bögen neben einem Wehrturm und zwei
// Segelschiffe. Vorbilder und was fehlt: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { QUADER, RINDE, STOFFDACH } from '../../curve.js';
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { fluss } from './ortsbild-bruecken.js';
import { busch, fels, felswand, zufall } from './ortsbild-fels.js';
import { SURF } from './brunnen-formen.js';
import { loft, ngon } from './wahrzeichen-formen.js';
import { spruce } from './parts.js';

const { cos, sin, max, min, round, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.4);
const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);

// ==== Renaissance Center in Detroit =======================================================================================================
const turmglas = [mix(P.ink, P.glassDark, 0.3), mix(P.ink, P.glassDark, 0.5), mix(P.ink, LACK.graphit, 0.4)];
const schachtglas = [mix(P.glassDark, LACK.himmel, 0.2), mix(P.glassDark, LACK.himmel, 0.35), mix(P.glassDark, P.ink, 0.25)];
const sprosse = mix(P.ink, LACK.graphit, 0.45);

/** Glaswand in der Ebene z = 0, n Felder breit und m hoch; Felder heller oder dunkler wie auf dem Foto, nachts brennt Licht darin. */
function glaswand(b, w, y0, y1, n, m, farben, saat) {
  const { G } = b;
  const [fw, fh] = [w / n, (y1 - y0) / m];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) G.rect((i - (n - 1) / 2) * fw, y0 + j * fh + 0.06, 0.02, fw - 0.1, fh - 0.12, farben[Math.floor(zufall(i + saat, j + saat * 3) * 2.99)], { licht: b.brennt(i + saat, j) });
}
/** Runder Turm oder Aufzugschacht aus Glas. */
function glasrund(b, x, z, r, y0, y1, n, m, farben) {
  b.F.cyl(x, y0, z, r - 0.02, r - 0.02, y1 - y0, sprosse, { seg: n });
  const w = 2 * r * Math.tan(PI / n);
  for (let i = 0; i < n; i++) { const a = (i + 0.5) * 2 * PI / n; if (cos(a) > -0.75) b.at(x, 0, z, a, () => b.at(0, 0, r * cos(PI / n), 0, () => glaswand(b, w, y0, y1, 1, m, farben, i))); }
}

export const renaissanceCenter = davorFrei(teil(42, 18.6, 46.6, b => {
  const { F, G, L, lod } = b;
  // In der Mitte der runde Turm, an ihm zwei Schächte, oben das blaue Leuchtband
  const [zm, r, h] = [-11.9, 4.5, 43];
  glasrund(b, 0, zm, r, 0, h, lod ? 14 : 28, lod ? 8 : 20, turmglas);
  F.cyl(0, h, zm, r + 0.08, r + 0.08, 0.3, LACK.graphit, { seg: lod ? 14 : 28, bottom: true });
  F.cyl(0, h + 0.3, zm, 3.4, 3.4, 0.9, mix(HOLZ.teer, STEIN.bruch, 0.5), { seg: lod ? 10 : 18 });
  F.cyl(0, 36.6, zm, r + 0.22, r + 0.22, 0.75, P.marine, { seg: lod ? 14 : 28, bottom: true });
  for (const a of [-0.62, 2.1]) { const [x, z] = [sin(a) * (r + 0.55), zm + cos(a) * (r + 0.55)]; glasrund(b, x, z, 1.15, 0, h + 2.2, lod ? 7 : 12, lod ? 8 : 20, schachtglas); F.cyl(x, h + 2.2, z, 0.8, 0.8, 0.3, FASSADE.zink, { seg: 8 }); }
  if (!lod) for (const [x, k] of [[-1.6, 1.6], [-0.4, 2.6], [0.9, 1.9], [2, 1.5]]) F.rod([x, h + 1.2, zm + 0.5], [x, h + 1.2 + k, zm + 0.5], 0.05, P.steel, { seg: 4 });
  // Ringsum vier achteckige Türme mit Streifen aus dunklem Glas, jeder mit einem runden Schacht nach außen
  for (const [x, z, k] of [[-11.4, -5.6, 1], [11.4, -5.6, 2], [-12.6, -14.3, 3], [12.6, -14.3, 4]]) {
    const [q, hh] = [k < 3 ? 4.4 : 4.1, k < 3 ? 31.5 : 30.6];
    loft(F, [[acht(q, x, z), 0], [acht(q, x, z), hh]], sprosse, { smooth: 2 });
    const w = 2 * q * Math.tan(PI / 8);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; if (cos(a) < -0.5 || (k > 2 && i === 0)) continue; b.at(x, 0, z, a, () => b.at(0, 0, q, 0, () => glaswand(b, w - 0.16, 3.4, hh - 0.8, lod ? 2 : 5, lod ? 7 : 16, turmglas.slice(0, 2).concat(turmglas[0]), i + k * 9))); }
    loft(F, [[acht(q + 0.1, x, z), hh - 0.35], [acht(q + 0.1, x, z), hh + 0.1]], k === 3 ? LACK.graphit : k === 4 ? LACK.tanne : LACK.geranie, { smooth: 2, bottom: true, capCol: LACK.graphit });
    if (k > 2) continue;
    // Der Schacht steht an der Ecke zum Fluss; unten ist er offen, man sieht seine hellen Träger
    const [sx, sz] = [x - q * 0.36, z + q + 0.1];
    glasrund(b, sx, sz, 1.15, 10.4, hh + 2.6, lod ? 7 : 12, lod ? 6 : 12, schachtglas);
    F.cyl(sx, hh + 2.6, sz, 0.9, 0.9, 0.35, FASSADE.zink, { seg: 8 });
    F.cyl(sx, 3.2, sz, 0.82, 0.82, 7.3, LACK.graphit, { seg: 8 });
    beide(s => F.box(sx + s * 0.85, 3.2, sz + 0.5, 0.34, 7.2, 0.34, FASSADE.alu, { skip: 'b' }));
    for (const y of [4.9, 6.9, 8.9]) F.box(sx, y, sz + 0.9, 1.5, 0.22, 0.16, FASSADE.alu, { bottom: true });
    F.cyl(sx, 0, sz, 1.05, 1.05, 3.3, FASSADE.weiss, { seg: lod ? 7 : 12 });
  }
  // Der flache Sockel mit seinen Bändern, davor in der Mitte der Wintergarten aus Glas
  F.box(0, 0, -9.7, 41.4, 3.2, 17.4, FASSADE.kiesel, { skip: 'b' });
  beide(s => b.at(s * 13.2, 0, -1, 0, () => {
    for (const y of [0.9, 2.15]) for (let i = 0; i < (lod ? 4 : 9); i++) G.rect((i - (lod ? 1.5 : 4)) * (lod ? 3.5 : 1.58), y, 0.03, lod ? 3.3 : 1.44, 0.78, turmglas[i % 3], { licht: b.brennt(i, y) });
    F.box(0, 1.86, 0.08, 14.9, 0.16, 0.3, FASSADE.alu, { skip: 'k', bottom: true }); F.box(0, 3.06, 0.08, 14.9, 0.2, 0.4, FASSADE.alu, { skip: 'k', bottom: true });
  }));
  const [halb, n] = [5.2, lod ? 6 : 12];
  const oben = u => 6.1 + 2.1 * (1 - (u / halb) ** 2);
  const bogen = Array.from({ length: n + 1 }, (_, i) => -halb + 2 * halb * i / n);
  const gruenglas = mix(mix(P.glass, LACK.tuerkis, 0.4), P.glassDark, 0.35);
  F.extrude([[-4.6, 0], [4.6, 0], [halb, 6.1], ...bogen.slice(1, -1).reverse().map(u => [u, oben(u)]), [-halb, 6.1]], -5, -0.3, mix(LACK.graphit, gruenglas, 0.5));
  b.at(0, 0, -0.3, 0, () => {
    const m = lod ? 5 : 10;
    for (let i = 0; i < m; i++) { const u = (i - (m - 1) / 2) * 9.2 / m; const hh = oben(u) - 0.3; for (let y = 1.9, j = 0; y < hh - 0.3; y += lod ? 2 : 1, j++) G.rect(u * (1 + (y - 3) * 0.012), y, 0.03, 9.2 / m - 0.1, min(lod ? 1.9 : 0.9, hh - y), (i + j) % 3 ? gruenglas : mix(gruenglas, P.glassDark, 0.35), { licht: b.brennt(i, j) }); }
    G.rect(0, 0.1, 0.03, 8.6, 1.5, dunkel, { licht: true });
    for (let i = 0; i < 5; i++) F.box((i - 2) * 2.1, 0, 0.1, 0.16, 1.7, 0.2, FASSADE.alu, { skip: 'kb' });
    F.box(0, 1.6, 0.12, 9.3, 0.2, 0.5, FASSADE.alu, { skip: 'k', bottom: true });
  });
  // Junge Bäume am Ufer wie auf dem Foto
  for (const x of [-18.6, -15.8, 8.2, 16.4, 19]) b.organisch(() => { F.cyl(x, 0, -0.2, 0.09, 0.07, 1.7, P.trunk, { seg: 5 }); }, RINDE);
  for (const x of [-18.6, -15.8, 8.2, 16.4, 19]) busch(b, x, 2.1, -0.2, 0.85);
  L.cyl(0, 36.75, zm, r + 0.25, r + 0.25, 0.4, LACK.kornblume, { seg: lod ? 14 : 28, caps: false });
}));

// ==== Pont Vieux und Kathedrale Saint-Nazaire in Béziers ==================================================================================
const kalk = mix(STEIN.hellsand, STEIN.kalk, 0.5);
const kathedrale = mix(STEIN.hellsand, STEIN.gelbsand, 0.5);
const schatten = mix(kathedrale, P.ink, 0.72);
const suedziegel = mix(DECKE.terra, DECKE.rot, 0.45);

/** Zinnenkranz aus Quadern rund um ein Quadrat. */
function kranz(F, x, y, z, w, farbe, n = 3) {
  F.box(x, y, z, w + 0.3, 0.3, w + 0.3, farbe, { bottom: true });
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if (i % (n - 1) === 0 || k % (n - 1) === 0) F.box(x + (i / (n - 1) - 0.5) * (w - 0.2), y + 0.3, z + (k / (n - 1) - 0.5) * (w - 0.2), 0.42, 0.5, 0.42, farbe, { skip: 'b' });
}
/** Kleines Haus am Fluss: heller Putz, flaches Ziegeldach, Läden. */
function uferhaus(b, x, y, z, w, d, h, wand, laden, laengs = true) {
  const { F, G, lod } = b;
  F.box(x, y, z - d / 2, w, h, d, wand, { skip: 'tb' });
  b.gable(x, y + h, z - d / 2, w, d, 1.15, suedziegel, { axis: laengs ? 'x' : 'z', oe: 0.3, og: 0.2, giebel: wand });
  const n = max(1, round(w / 1.9));
  b.at(x, y, z, 0, () => { for (let j = 0; j * 2.1 + 1.9 < h + 0.2; j++) for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * w / n; G.rect(u, j * 2.1 + 0.6, 0.02, 0.62, 1.15, dunkel, { licht: b.brennt(x + i, j) }); if (!lod) beide(s => F.box(u + s * 0.48, j * 2.1 + 0.58, 0.03, 0.32, 1.2, 0.05, laden, { skip: 'k', bottom: true })); } });
}

export const pontVieuxBeziers = davorFrei(teil(46, 17.4, 32, b => {
  const { F, lod } = b;
  const n = lod ? 5 : 9;
  fluss(b, 44.8, 5.6);
  // Der Hügel hinter dem Fluss, oben eine ebene Kuppe für die Kathedrale
  const spalten = [[-22.8, 1], [-21, 5], [-19, 7], [-15.6, 11.6], [-11, 13.2], [-4, 13.4], [3, 13.4], [9, 13.2], [14.4, 12.6], [18.8, 9.9], [20.9, 6.6], [22.8, 1]]; // an beiden Enden läuft er aus, von der Straße sieht man ihn von der Seite
  felswand(b, { spalten, reihen: [[0, -5.7], [0.16, -6], [0.4, -7], [0.72, -8.1], [1, -9.2], [1, -17.1], [0, -17.3]], zacken: 0.7, farbe: (i, j) => (j < 4 ? [fels.moos, P.grass[2], P.grass[1]][(i * 2 + j) % 3] : P.grass[1]), ruhig: () => false });
  b.mauerwerk([kalk], () => {
    // Alte Brücke: sechs Bögen, jeder Pfeiler mit Vorsatz und einem runden Loch darüber
    const [x0, x1] = [-22.4, 11.6];
    const k = (x1 - x0) / 6;
    const krone = x => 5.3 - 0.9 * max(0, (x - 1) / (x1 - 1));
    const boegen = Array.from({ length: 6 }, (_, i) => arch(x0 + k * (i + 0.5), k - 1.5, 0.05, (i === 3 ? 4.1 : 3.7) - (i > 3 ? (i - 3) * 0.35 : 0), n));
    const loecher = Array.from({ length: 4 }, (_, i) => { const x = x0 + k * (i + 1); return ngon(lod ? 6 : 10, 0.45, 0, 0, 0, x, 3.35); });
    F.extrude([[x0, 0], ...[x0, -8, 1, 6, x1].map(x => [x, krone(x)]), [x1, 0]].reverse(), -4.1, -1.5, kalk, { holes: [...boegen, ...loecher] });
    for (const z of [-4, -1.6]) { F.extrude([[x0, krone(x0)], [1, krone(1)], [x1, krone(x1)], [x1, krone(x1) + 0.62], [1, krone(1) + 0.62], [x0, krone(x0) + 0.62]], z - 0.14, z + 0.14, kalk); }
    for (let i = 1; i < 6; i++) { const x = x0 + k * i; loft(F, [[[[x - 0.75, -1.5], [x + 0.75, -1.5], [x, -0.75]], 0], [[[x - 0.75, -1.5], [x + 0.75, -1.5], [x, -0.75]], 1.6], [[[x - 0.5, -1.5], [x + 0.5, -1.5], [x, -1.46]], 2.3]], kalk, { smooth: 2 }); }
    // Die runde Stützmauer unter dem Bischofspalast, daran weiter die Terrasse
    const halbrund = (r, x, z, e) => [...Array.from({ length: lod ? 8 : 15 }, (_, i) => { const a = PI - PI * i / (lod ? 7 : 14); return [x + cos(a) * r, z + sin(a) * r * e]; }), [x + r, z - 4], [x - r, z - 4]];
    loft(F, [[halbrund(5.5, -11.4, -9.8, 0.52), 4.5], [halbrund(5, -11.4, -9.9, 0.52), 14]], kalk, { smooth: 2, capCol: P.stone });
    F.box(-2.6, 5, -8.6, 8, 9, 1.4, kalk, { skip: 'b' });
  }, QUADER);
  // Bischofspalast: schlichter Bau mit flachem Dach, der Giebel zum Fluss, links ein Rundturm
  const [pz, y] = [-9.8, 14];
  F.box(-11, y, -12.6, 9.4, 4.3, 5.6, kathedrale, { skip: 'tb' });
  b.hip(-11, y + 4.3, -12.6, 9.4, 5.6, 0.9, suedziegel, { oe: 0.25 });
  F.extrude([[-13.4, y], [-8.4, y], [-8.4, y + 4], [-10.9, y + 4.85], [-13.4, y + 4]], -12, pz + 0.3, kathedrale);
  F.extrude([[-13.65, y + 3.9], [-10.9, y + 4.85], [-8.15, y + 3.9], [-8.15, y + 4.1], [-10.9, y + 5.08], [-13.65, y + 4.1]], -12, pz + 0.5, suedziegel);
  for (const yy of [0.9, 2.5]) F.rect(-10.7, y + yy, pz + 0.32, 0.6, 0.85, dunkel);
  F.cyl(-16.4, 11, -11.4, 1, 1, 7.4, kathedrale, { seg: lod ? 8 : 12 }); F.cyl(-16.4, 18.4, -11.4, 1.16, 1.16, 0.45, kathedrale, { seg: lod ? 8 : 12, bottom: true });
  // Kathedrale: zwischen hohem Treppenturm und Rundturm die Fenster, davor die Terrasse auf zwei Bögen
  const vorn = -9.9;
  F.box(-1.3, y - 0.6, -13, 7, 10.4, 5, kathedrale, { skip: 'b' });
  F.box(-4.9, y - 0.6, -11.4, 1.9, 14.9, 2.3, kathedrale, { skip: 'b' }); kranz(F, -4.9, y + 14.3, -11.4, 1.9, kathedrale);
  F.box(-6.1, y - 0.6, -12.4, 1, 12.6, 1.6, kathedrale, { skip: 'b' });
  F.cyl(2.3, y - 0.6, -10.9, 0.95, 0.95, 12, kathedrale, { seg: lod ? 8 : 12 }); F.cyl(2.3, y + 11.4, -10.9, 1.15, 1.15, 0.7, kathedrale, { seg: lod ? 8 : 12, bottom: true });
  F.box(-1.2, y - 0.6, vorn + 0.1, 6.6, 4.5, 2.2, kathedrale, { skip: 'b' });
  b.at(0, y, vorn + 1.2, 0, () => { for (const u of [-2.9, 0.3]) F.extrude(arch(u, 2.3, 0, 2.5, n), 0.01, 0.02, schatten, EBEN); F.box(-1.2, 3.8, 0.02, 6.8, 0.25, 0.3, kathedrale, { skip: 'k', bottom: true }); for (let i = 0; i < (lod ? 0 : 9); i++) F.box(-4.2 + i * 0.75, 4.05, 0, 0.3, 0.4, 0.3, kathedrale, { skip: 'b' }); });
  b.at(0, y, -10.5, 0, () => {
    for (const u of [-2.5, 0.2]) { F.extrude(arch(u, 1.5, 5, 3.3, n, true), 0.01, 0.06, mix(kathedrale, FASSADE.creme, 0.5), { caps: 'f' }); F.extrude(arch(u, 1.1, 5.2, 2.9, n, true), 0.065, 0.075, schatten, EBEN); if (!lod) { F.box(u, 5.2, 0.1, 0.1, 2.4, 0.06, kathedrale, { skip: 'kb' }); F.disc(u, 7.1, 0.11, 0.3, kathedrale, { seg: 8 }); } }
    for (const u of [-1.15, 1.3, -3.8]) { F.box(u, 3.9, 0.25, 0.5, 6.2, 0.55, kathedrale, { skip: 'kb' }); F.frust(u, 10.1, 0.25, 0.5, 0.5, 0.1, 0.1, 1.7, kathedrale); }
    F.box(-1.2, 9.5, 0.1, 6, 0.24, 0.4, kathedrale, { skip: 'k', bottom: true }); for (let i = 0; i < (lod ? 5 : 11); i++) F.box(-3.9 + i * (lod ? 1.25 : 0.55), 9.74, 0.1, 0.22, 0.6, 0.22, kathedrale, { skip: 'b' }); F.box(-1.2, 10.34, 0.1, 6, 0.16, 0.34, kathedrale, { bottom: true });
  });
  // Das Langhaus mit zwei flachen Giebeln und Rundfenstern, dahinter der Glockenturm mit dem eisernen Glockenkäfig
  F.box(6.6, y - 0.6, -13, 8.6, 6.2, 5, kathedrale, { skip: 'b' });
  for (const u of [4.9, 8.7]) { F.extrude([[u - 1.9, y + 5.5], [u + 1.9, y + 5.5], [u, y + 6.9]], -15, -10.4, kathedrale); F.extrude([[u - 2, y + 5.5], [u - 1.9, y + 5.5], [u, y + 6.9], [u + 1.9, y + 5.5], [u + 2, y + 5.5], [u, y + 7.1]], -15, -10.25, mix(kathedrale, STEIN.kalk, 0.5)); F.disc(u, y + 5.75, -10.38, 0.4, schatten, { seg: lod ? 7 : 12 }); }
  const [tx, tz] = [7.3, -14.6];
  F.box(tx, y + 4, tz, 4.3, 5.2, 4.3, kathedrale, { skip: 'b' }); F.box(tx, y + 9, tz, 4.6, 0.4, 4.6, kathedrale, { bottom: true });
  F.box(tx, y + 9.4, tz, 3.7, 4.4, 3.7, kathedrale, { skip: 'b' }); F.box(tx, y + 13.7, tz, 4, 0.3, 4, kathedrale, { bottom: true });
  F.box(tx + 1.9, y + 4, tz + 1.5, 1.15, 11.4, 1.15, kathedrale, { skip: 'b' }); kranz(F, tx + 1.9, y + 15.3, tz + 1.5, 1.05, kathedrale, 2);
  b.at(tx - 0.35, y, tz + 1.85, 0, () => { for (const u of [-0.65, 0.65]) F.extrude(arch(u, 0.85, 10.1, 2.9, n), 0.01, 0.02, schatten, EBEN); if (!lod) { for (const u of [-0.65, 0.65]) for (const yy of [10.6, 11.2, 11.8]) F.box(u, yy, 0.05, 0.85, 0.12, 0.08, kathedrale, { skip: 'k', bottom: true }); for (let i = 0; i < 7; i++) F.box(-1.6 + i * 0.52, 5, 0.34, 0.16, 3.9, 0.12, kathedrale, { skip: 'kb' }); } });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; F.rod([tx - 0.4 + cos(a) * 0.55, y + 14, tz + sin(a) * 0.55], [tx - 0.4 + cos(a) * 0.5, y + 15.4, tz + sin(a) * 0.5], 0.06, LACK.graphit, { seg: 4 }); F.rod([tx - 0.4 + cos(a) * 0.5, y + 15.4, tz + sin(a) * 0.5], [tx - 0.4, y + 16.2, tz], 0.06, LACK.graphit, { seg: 4 }); }
  F.cyl(tx - 0.4, y + 14.5, tz, 0.34, 0.16, 0.6, P.patina, { seg: 8, bottom: true }); F.rod([tx - 0.4, y + 15, tz], [tx - 0.4, y + 16.2, tz], 0.05, LACK.graphit, { seg: 4 }); F.rod([tx - 0.4, y + 16.1, tz], [tx - 0.4, y + 17.2, tz], 0.05, LACK.graphit, { seg: 4 });
  // Rechts der lange Flügel mit dem Eckturm, davor die Reihe der Platanen
  F.box(14.3, 6, -14, 7.4, y - 3.5, 3.4, kathedrale, { skip: 'tb' }); b.hip(14.3, y + 2.5, -14, 7.4, 3.4, 0.7, suedziegel, { oe: 0.25 });
  F.box(19.3, 5, -13.9, 3, y - 1.5, 3, kathedrale, { skip: 'tb' }); b.hip(19.3, y + 3.5, -13.9, 3, 3, 0.6, suedziegel, { oe: 0.3 });
  for (let i = 0; i < 3; i++) F.rect(18.5 + i * 0.8, y + 2.1, -12.38, 0.42, 0.8, dunkel);
  for (let i = 0; i < (lod ? 5 : 9); i++) { const x = 3.9 + i * (lod ? 3.5 : 1.85); busch(b, x, y + (i % 2 ? 1.2 : 0.9) - max(0, x - 11) * 0.28, -9.9 - (i % 3) * 0.3, lod ? 2.1 : 1.55); }
  // Am Hang Büsche und zwei Zypressen, unten die Häuser am Ufer
  for (let i = 0; i < (lod ? 16 : 60); i++) { const x = lod ? -21 + i * 2.8 : i < 42 ? -21.4 + i * 1.04 : 2.5 + (i - 42) * 1.1; const t = i < 42 ? 0.3 + zufall(i, 3) * 0.6 : 0.55 + zufall(i, 3) * 0.4; if (t > 0.5 && x > -17 && x < 1.6) continue; const hh = spalten.reduce((a, [q, v], j) => (j && x <= q && x > spalten[j - 1][0] ? spalten[j - 1][1] + (v - spalten[j - 1][1]) * (x - spalten[j - 1][0]) / (q - spalten[j - 1][0]) : a), 6); busch(b, x, hh * t, -6.5 - t * 2.1, 0.85 + zufall(i, 5) * 0.7); }
  for (let i = 0; i < 5; i++) busch(b, 21.3 + (i % 2) * 0.4, 4.6 - (i % 2) * 1.2, -8.3 - i * 2, 1.15); // rechts geht der Hang mit Bäumen weiter
  for (const x of [-1.2, 1.4]) spruce(b, x, 8.4, -8, 0.5, 4.6);
  for (const [x, w, h, wand, laden, laengs] of [[-17.8, 4.6, 5.6, 1, 0, true], [-12.6, 4, 6.4, 0, 1, false], [-7.4, 5.4, 7.2, 1, 0, true], [-2.5, 3.8, 7.6, 3, 2, true], [1.8, 4, 6.8, 2, 1, false], [13.6, 4.4, 5.2, 2, 2, true], [18.2, 4, 6.2, 0, 1, false]]) uferhaus(b, x, 0, -4.9 - (x > 12 ? 0 : 0.5), w, 2.6, h, PUTZ.frankreich[wand], [LACK.weinrot, LACK.taube, FASSADE.nussbaum][laden], laengs);
  // Das rechte Ufer mit Schilf
  b.organisch(() => F.extrude([[11.5, 0], [22.3, 0], [22.3, 1.1], [13, 1.3]], -4.9, -3.2, P.grass[0]), RINDE);
  for (let i = 0; i < 6; i++) busch(b, 12.8 + i * 1.8, 1.3, -3.7 - (i % 2) * 0.4, i === 3 ? 1.7 : 0.9);
}));

// ==== Der Seenotkreuzer im Museumshafen von Büsum =========================================================================================
const kaistein = mix(STEIN.grauwacke, FASSADE.kiesel, 0.35);
const spundwand = mix(HOLZ.teer, STEIN.bruch, 0.45);
const meer = mix(SURF, LACK.see, 0.45);
const signalorange = mix(P.orange, LACK.geranie, 0.25);

/** Umriss des Rumpfs: halbe Breite, Heck (rund) und Bug (spitz). */
function bootsrumpf(halb, heck, bug, n) {
  const rand = Array.from({ length: n + 1 }, (_, i) => {
    const x = heck + (bug - heck) * i / n;
    const v = max(0, (x - 1) / (bug - 1));
    const q = max(0, (-4 - x) / (-4 - heck));
    return [x, halb * max(0.02, (1 - v ** 2.1) * (1 - 0.62 * q ** 2.6))];
  });
  return [...rand, ...rand.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
}

function seenotkreuzer(b) {
  const { F, G, lod } = b;
  const n = lod ? 7 : 16;
  // Der Rumpf steigt zum Bug an: weiß, am Wasser schwarz, das Deck grün, rundum die schwarze Scheuerleiste
  const sprung = h => x => h + 0.95 * max(0, (x + 2) / 12.6) ** 2 + 0.12 * max(0, -x / 10) ** 2;
  b.organisch(() => loft(F, [[bootsrumpf(1.9, -8.6, 8.8, n), -0.25], [bootsrumpf(2.15, -9, 9.2, n), 0.28], [bootsrumpf(2.55, -9.8, 10.2, n), sprung(1.5)], [bootsrumpf(2.66, -10, 10.5, n), sprung(1.95)]], [P.ink, FASSADE.weiss, FASSADE.weiss], { smooth: 0.5, capCol: LACK.tanne }), STOFFDACH); // (auf dem Deck bleibt der Schnee liegen)
  loft(F, [[bootsrumpf(2.72, -10.1, 10.6, n), sprung(1.94)], [bootsrumpf(2.78, -10.16, 10.7, n), sprung(2.02)], [bootsrumpf(2.74, -10.12, 10.64, n), sprung(2.22)], [bootsrumpf(2.5, -9.85, 10.2, n), sprung(2.23)], [bootsrumpf(2.5, -9.85, 10.2, n), sprung(2.02)]], P.ink, { smooth: 0.5, top: false });
  const leiste = bootsrumpf(2.5, -9.6, 10.05, n).filter(([x, z]) => z > 0.4 && x < 4.6);
  leiste.slice(1).forEach(([x, z], i) => { const [u, v] = leiste[i]; beide(s => F.rod([u, 1.34, s * v], [x, 1.34, s * z], 0.15, P.ink, { seg: lod ? 4 : 6, caps: true })); });
  // Aufbau in zwei Stufen, darauf der orange Turm mit dem offenen Steuerstand
  const haus = (x0, x1, halb, rund) => { const k = lod ? 3 : 6; const bogen = s => Array.from({ length: k + 1 }, (_, i) => { const a = -PI / 2 + PI * i / k; return [(s > 0 ? x1 - rund : x0 + rund) + s * cos(a) * rund, s * sin(a) * halb]; }); return [...bogen(1), ...bogen(-1)]; };
  loft(F, [[haus(-7.4, 5.6, 1.72, 1.1), 1.9], [haus(-7.3, 5.4, 1.62, 1.05), 3.2]], FASSADE.weiss, { smooth: 0.5 });
  loft(F, [[haus(-7.2, 5.4, 1.8, 1.1), 1.96], [haus(-7.2, 5.4, 1.78, 1.1), 2.3]], LACK.tanne, { smooth: 0.5, top: false });
  loft(F, [[haus(-5.6, 1.9, 1.6, 0.9), 3.2], [haus(-5.5, 1.75, 1.5, 0.85), 5.1]], FASSADE.weiss, { smooth: 0.5 });
  loft(F, [[haus(-3, 0.9, 1.32, 1.1), 5.1], [haus(-2.5, 0.85, 1.15, 1.05), 6.1], [haus(-2.4, 1.05, 1.2, 1.1), 7], [haus(-2.5, 1.35, 1.34, 1.2), 7.4]], signalorange, { smooth: 0.5 });
  loft(F, [[haus(-2.2, 1.25, 1.2, 1.1), 7.4], [haus(-2.2, 1.25, 1.2, 1.1), 8]], FASSADE.frost, { smooth: 0.5 });
  beide(s => b.at(0, 0, 0, s > 0 ? 0 : PI, () => {
    const q = s > 0 ? 1 : -1;
    for (const u of lod ? [0.3, -1] : [0.35, -0.85, -2.05]) { F.box(u * q, 3.95, 1.53, 1.06, 0.84, 0.1, LACK.weinrot, { skip: 'k', bottom: true }); G.rect(u * q, 4.03, 1.59, 0.88, 0.68, dunkel, { licht: b.brennt(u, 1) }); }
    for (const u of lod ? [] : [4, 2.6, 1.2, -0.2, -1.6]) { F.disc(u * q, 2.72, 1.69, 0.22, FASSADE.zink, { seg: 10 }); F.disc(u * q, 2.72, 1.71, 0.15, dunkel, { seg: 10 }); }
    F.disc(-0.5 * q, 6.1, 1.235, 0.62, FASSADE.weiss, { seg: lod ? 8 : 16 });
    if (!lod) { F.disc(-0.5 * q, 6.1, 1.242, 0.56, P.ink, { seg: 16 }); F.disc(-0.5 * q, 6.1, 1.248, 0.52, FASSADE.weiss, { seg: 16 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2; const p = (r, t) => [-0.5 * q + cos(a + t) * r, 6.1 + sin(a + t) * r, 1.256]; F.quad(p(0.07, -0.8), p(0.46, -0.36), p(0.46, 0.36), p(0.07, 0.8), P.red, { beide: true }); } }
    F.box(-1.75 * q, 6.25, 1.24, 1, 0.5, 0.16, LACK.graphit, { bottom: true });
  }));
  b.at(1.86, 0, 0, PI / 2, () => { for (const u of [-0.42, 0.42]) { F.box(u, 3.95, 0, 0.76, 0.84, 0.14, LACK.weinrot, { skip: 'k', bottom: true }); G.rect(u, 4.03, 0.08, 0.6, 0.68, dunkel, { licht: b.brennt(u, 2) }); } });
  // Masten: vorn und hinten ein kleiner mit Querstange, in der Mitte der hohe schwarze mit dem Radar
  const spitze = 15.3;
  F.cyl(-2.9, 5.1, 0, 0.17, 0.08, spitze - 5.1, P.ink, { seg: lod ? 5 : 8 });
  F.rod([-2.9, 12.6, 0], [-4.5, 14.6, 0], 0.06, P.steel, { seg: 4 }); F.rod([-2.9, 12.6, -1], [-2.9, 12.6, 1], 0.05, P.steel, { seg: 4 });
  F.box(-2.3, 10.5, 0, 1.3, 0.08, 0.2, P.ink, { bottom: true }); F.cyl(-1.7, 10.58, 0, 0.75, 0.68, 0.36, FASSADE.weiss, { seg: lod ? 7 : 12, bottom: true });
  for (const [x, h] of [[6.7, 6.9], [-9, 6.4]]) { F.rod([x, 2.1, 0], [x, h, 0], 0.07, x > 0 ? FASSADE.weiss : P.ink, { seg: 5 }); F.rod([x, h, -0.8], [x, h, 0.8], 0.05, x > 0 ? FASSADE.weiss : P.ink, { seg: 4 }); }
  F.cyl(-6.1, 3.2, -0.7, 0.14, 0.14, 3.7, P.steel, { seg: 6 });
  if (lod) return;
  for (const [a, q] of [[[6.7, 6.85, 0.6], [-2.9, 14.6, 0]], [[6.7, 6.85, -0.6], [-2.9, 12.6, 0]], [[-9, 6.35, 0], [-4.5, 14.5, 0]], [[-2.2, 7.4, 1.1], [-2.9, 13.6, 0]], [[-2.2, 7.4, -1.1], [-2.9, 13.6, 0]]]) F.rod(a, q, 0.022, P.darkMetal, { seg: 4 });
  // Reling, Winde und Poller am Bug, die Bojen und der Rettungsring
  const reling = bootsrumpf(2.35, -9.6, 9.5, n);
  for (const k of [0.55, 1.05]) reling.forEach(([x, z], i) => { const [u, v] = reling[(i + 1) % reling.length]; F.rod([x, sprung(2)(x) + k, z], [u, sprung(2)(u) + k, v], 0.03, FASSADE.zink, { seg: 4 }); });
  reling.forEach(([x, z]) => F.rod([x, sprung(2)(x), z], [x, sprung(2)(x) + 1.05, z], 0.03, FASSADE.zink, { seg: 4 }));
  F.box(7.9, 2.5, 0, 0.9, 0.7, 1.1, LACK.taube); F.rod([7.9, 3.1, -0.8], [7.9, 3.1, 0.8], 0.36, LACK.taube, { seg: 10, caps: true });
  for (const [x, z, r] of [[5.1, 1.1, 0.42], [4.6, -1, 0.36]]) F.ball(x, 3.5, z, r, signalorange, { ws: 9, hs: 7 });
  b.xf([-4.6, 5.55, 1.3], [PI / 2, 0, 0], 1, () => { for (let i = 0; i < 4; i++) F.torus(0, 0, 0, 0.42, 0.1, i % 2 ? FASSADE.weiss : P.red, { seg: 5, tube: 6, a0: i * PI / 2, a1: (i + 1) * PI / 2 }); });
  F.ball(10.9, 2.95, 0, 0.5, P.hay, { sy: 0.7, ws: 8, hs: 6 });
  // Der Anker an der Klüse, an beiden Seiten
  beide(s => F.box(9.3, 1.35, s * 0.62, 0.6, 0.55, 0.3, P.ink, { bottom: true }));
}

export const seenotkreuzerBuesum = davorFrei(teil(30, 11, 16.2, b => {
  const { F, W, lod } = b;
  const [lang, tief, rand, kai, pegel] = [29.8, 10.6, 0.8, 0.64, 0.36];
  F.box(0, 0, -rand / 2, lang, kai - 0.13, rand, kaistein, { skip: 'tb' }); F.box(0, kai - 0.13, -rand / 2, lang, 0.13, rand + 0.12, mix(kaistein, FASSADE.kiesel, 0.5), { bottom: true });
  // Gegenüber die höhere Spundwand mit Balken und Laufsteg
  F.box(0, 0, rand / 2 - tief, lang, 2, rand, spundwand, { skip: 'tb' }); F.box(0, 2, rand / 2 - tief, lang, 0.3, rand + 0.3, kaistein, { bottom: true });
  for (let i = 0; i < (lod ? 12 : 30); i++) F.box((i - (lod ? 5.5 : 14.5)) * (lod ? 2.35 : 0.96), 0.36, rand - tief + 0.05, 0.4, 1.62, 0.12, mix(spundwand, HOLZ.grau, 0.35), { skip: 'kb' });
  beide(s => { F.box(s * (lang - rand) / 2, 0, -tief / 2, rand, kai - 0.13, tief - 2 * rand, kaistein, { skip: 'tbfk' }); F.box(s * (lang - rand - 0.06) / 2, kai - 0.13, -tief / 2, rand + 0.06, 0.13, tief - 2 * rand - 0.12, mix(kaistein, FASSADE.kiesel, 0.5), { skip: 'fk', bottom: true }); });
  F.box(0, 0, -tief / 2, lang - 2 * rand, 0.08, tief - 2 * rand, fels.tief, { skip: 'bfklr' });
  W.poolRect(0, pegel, -tief / 2, lang - 2 * rand, tief - 2 * rand, meer, { rings: 0.08 });
  // Dalben aus Holz mit weißen Köpfen, wie sie dort überall stehen
  for (const [x, z, h] of [[-12.6, -1.15, 2.6], [-6.4, -9.5, 4.6], [0.4, -9.5, 4.8], [7.2, -9.5, 4.6], [12.8, -1.15, 2.6], [13, -9.5, 4.4]]) { F.cyl(x, 0.1, z, 0.34, 0.31, h, HOLZ.teer, { seg: lod ? 6 : 10 }); F.cyl(x, h + 0.1, z, 0.36, 0.36, 0.6, FASSADE.weiss, { seg: lod ? 6 : 10 }); }
  b.at(0, pegel, -5.1, 0, () => seenotkreuzer(b));
  for (const x of [-9.4, 9.8]) F.lathe(x, kai, -0.4, [[0.2, 0], [0.15, 0.08], [0.14, 0.34], [0.26, 0.42], [0.22, 0.52]], P.darkMetal, { seg: lod ? 6 : 10 });
  if (lod) return;
  for (const [a, c] of [[[-9.4, kai + 0.35, -0.4], [-9.3, pegel + 2.3, -3.6]], [[9.8, kai + 0.35, -0.4], [8.8, pegel + 2.8, -4.3]], [[13, 3.4, -9.3], [9.4, pegel + 3, -5.4]]]) { const mitte = a.map((v, i) => (v + c[i]) / 2 - (i === 1 ? 0.35 : 0)); F.rod(a, mitte, 0.05, P.hay, { seg: 5 }); F.rod(mitte, c, 0.05, P.hay, { seg: 5 }); }
}));

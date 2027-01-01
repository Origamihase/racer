// Vier Bauten, die bis zum 30.12.2026 aus dem Baukasten kamen (#672): die schwimmende Vineta auf dem Störmthaler See bei Großpösna, die
// beiden Kirchen von Burghaun, die Pfarrkirche in Mellieħa und das Gutshaus in Bröllin. Vorbilder und was vereinfacht ist: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch, archWin, clock } from './haus-bau.js';
import { bruchstein, davorFrei, klinker, sockelMitTor, teil } from './ortsbild-bau.js';
import { fachwerk } from './ortsbild-fachwerk.js';
import { ufer } from './ortsbild-hafenstadt.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { sin, cos, max, abs, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const nacht = mix(P.ink, P.glassDark, 0.35);
const schiefer = mix(DECKE.schiefer, P.ink, 0.12);
const eck = (w, d, x, z) => [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];
const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);
/** Viereck, dessen acht Punkte zu denen von acht passen. */
const vier = (r, x, z) => acht(1, 0, 0).map(([u, v]) => { const k = r / max(abs(u), abs(v)); return [x + u * k, z + v * k]; });
/** Achteckige Haube aus Ringen [halbe Breite, Höhe] um (x, z), unten und oben geschlossen. */
const haube = (b, [x, z], ringe, farbe) => b.dach(() => loft(b.F, ringe.map(([r, y]) => [acht(r, x, z), y]), farbe, { bottom: true, smooth: 1.2 }));
/** An jeder der vier Seiten eines quadratischen Turms (halbe Breite r) außer hinten. */
const ringsum = (b, [x, z], r, fn) => { for (let i = 0; i < 4; i++) if (i !== 2) b.at(x, 0, z, i * PI / 2, () => b.at(0, 0, r, 0, () => fn(i))); };
/** Öffnung mit Rundbogen in ihrem Gewände. */
function bogenfenster(b, x, y, w, h, gewaende) {
  const n = b.lod ? 5 : 10;
  b.F.extrude(arch(x, w + 0.5, y - 0.22, h + 0.47, n), 0, 0.1, gewaende, { caps: 'f' });
  b.G.extrude(arch(x, w, y, h, n), 0.105, 0.115, nacht, { ...EBEN, licht: b.brennt(x, y) });
}

// ==== Vineta ==============================================================================================================================
const weiss = FASSADE.weiss;
const haut = mix(P.ink, DECKE.schiefer, 0.45);

export const vineta = davorFrei(teil(38, 17, 25, b => {
  const { F, lod } = b;
  ufer(b, 37, -16.4, { mauer: STEIN.grauwacke, kante: STEIN.granit, wasser: mix(LACK.see, FASSADE.stahl, 0.25) });
  const [x, z] = [3.6, -8.6];
  // Der breite Ponton mit seiner hellen Kante, ringsum das Geländer
  F.box(x, 0.12, z, 23, 0.72, 13.6, STEIN.hellsand, { skip: 'b' });
  F.box(x, 0.84, z, 22.6, 0.2, 13.2, FASSADE.beton, { skip: 'b' });
  for (const [u, v, w, d] of [[0, 6.5, 22.5, 0.06], [-11.2, 0, 0.06, 13], [11.2, 0, 0.06, 13]]) for (const y of lod ? [1.95] : [1.5, 1.95]) F.box(x + u, y, z + v, w, 0.06, d, P.steel, { bottom: true });
  if (!lod) for (let i = 0; i < 12; i++) { F.box(x - 11.2 + i * 2.036, 1.04, z + 6.5, 0.06, 0.92, 0.06, P.steel, { skip: 'b' }); if (i < 7) beide(s => F.box(x + s * 11.2, 1.04, z - 5.8 + i * 1.9, 0.06, 0.92, 0.06, P.steel, { skip: 'b' })); }
  // Unten ein weißer Würfel, vorn und hinten mit zwei Bogenfenstern. Bis zum 31.12.2026 lehnten hier vier Zelte über Eck an einem Achteck
  const [boden, oben] = [1.04, 6.6];
  F.box(x, boden, z, 9, oben - boden, 9, weiss, { skip: 'b' });
  for (const ry of [0, PI]) b.at(x, 0, z, ry, () => b.at(0, 0, 4.5, 0, () => beide(s => {
    archWin(b, s * 2.75, boden + 0.35, 1.65, 3.7, { frame: weiss, fw: 0.1 });
    if (!lod) for (const y of [2.1, 4]) b.G.box(s * 2.75, y, 0.04, 1.65, 0.07, 0.05, weiss, { skip: 'k', bottom: true });
  })));
  // Auf seinen vier Ecken kleine dunkle Hauben, sie leiten zum Achteck über
  for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) b.dach(() => loft(F, [[eck(3.2, 3.2, x + s * 3.05, z + t * 3.05), oben - 0.02], [eck(0.2, 0.2, x + s * 2.7, z + t * 2.7), oben + 0.75]], haut, { bottom: true }));
  // Links und rechts je ein Flügel, dessen gewölbtes dunkles Dach bis auf den Boden reicht. Der linke ist länger
  const bogen = k => { const halb = [[3.6, 0], [3.4, 1.5], [2.75, 3.3], [1.6, 4.8], [0, 5.5]].map(([v, y]) => [v * k, boden + y * k]); return [...halb, ...halb.slice(0, -1).reverse().map(([v, y]) => [-v, y])]; };
  for (const [s, lang] of [[-1, 6.3], [1, 4]]) b.at(x + s * 4.4, 0, z, s * PI / 2, () => {
    b.dach(() => F.extrude(bogen(1), 0, lang, haut, { caps: 'f' }));
    F.extrude(bogen(0.94), lang + 0.005, lang + 0.06, weiss, { caps: 'f' });
    F.box(0, boden, lang + 0.09, 1.5, 2.3, 0.08, nacht, { skip: 'kb' });
  });
  // Darüber das Achteck, eine Kante zeigt nach vorn: ein offener Kranz aus acht Bögen
  const [r, hoch] = [4.05, 11.3];
  const kante = (k) => ngon(8, k / cos(PI / 8), 0, 0, 0, x, z);
  const breit = 2 * r * Math.tan(PI / 8);
  for (let i = 0; i < 8; i++) b.at(x, 0, z, (i + 0.5) * PI / 4, () => F.extrude([[-breit / 2, oben], [breit / 2, oben], [breit / 2, hoch], [-breit / 2, hoch]], r - 0.45, r, weiss, { caps: 'fb', holes: [arch(0, 2.15, oben + 0.35, 3.6, lod ? 5 : 10)] }));
  loft(F, [[kante(r + 0.12), hoch], [kante(r + 0.12), hoch + 0.3]], haut, { bottom: true });
  // Die Kuppel ist nur ein Gerippe, durch das man den Himmel sieht, oben die Laterne und als Wetterfahne ein Schiff
  const [n, m] = lod ? [8, 3] : [8, 9];
  const rippe = (i, k) => { const [a, t] = [i * 2 * PI / n, k / m * 0.42 * PI]; return [x + sin(a) * r * cos(t), hoch + 0.35 + 4.9 * sin(t), z + cos(a) * r * cos(t)]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) F.rod(rippe(i, k), rippe(i, k + 1), 0.17, haut, { seg: lod ? 4 : 6, caps: !lod });
  const ko = rippe(0, m)[1];
  F.cyl(x, ko - 0.1, z, 1.2, 1.2, 0.3, haut, { seg: lod ? 8 : 14, bottom: true });
  for (let i = 0; i < (lod ? 4 : 8); i++) { const a = i * PI / (lod ? 2 : 4) + 0.3; F.cyl(x + sin(a) * 0.95, ko + 0.2, z + cos(a) * 0.95, 0.09, 0.09, 1.5, haut, { seg: 5 }); }
  b.dach(() => F.lathe(x, ko + 1.7, z, [[1.3, 0], [1.22, 0.4], [0.9, 0.85], [0.4, 1.15], [0.05, 1.25]], haut, { seg: lod ? 8 : 14, bottom: true }));
  F.cyl(x, ko + 2.9, z, 0.05, 0.05, 2.3, P.steel, { seg: 4 });
  F.extrude([[-0.95, 0], [0.8, 0], [1.1, 0.42], [0.35, 0.42], [0.3, 0.95], [-0.5, 0.42], [-1.1, 0.42]].map(([u, y]) => [x + u, ko + 4.2 + y]), z - 0.04, z + 0.04, P.steel, { caps: 'fb' });
  // Der Steg vom Ufer
  F.box(-12.6, 0.66, z - 3, 10, 0.2, 1.7, HOLZ.grau, { bottom: true });
  for (const u of [-16, -13, -10]) F.cyl(u, 0.1, z - 3, 0.16, 0.16, 0.6, HOLZ.teer, { seg: 6, top: false });
  if (!lod) beide(s => { F.rod([-17.4, 1.8, z - 3 + s * 0.8], [-8, 1.8, z - 3 + s * 0.8], 0.04, P.steel, { seg: 4 }); for (let i = 0; i < 5; i++) F.box(-17.2 + i * 2.2, 0.86, z - 3 + s * 0.8, 0.06, 0.95, 0.06, P.steel, { skip: 'b' }); });
}));

// ==== Die beiden Kirchen in Burghaun ======================================================================================================
const creme = mix(PUTZ.daenisch[3], FASSADE.creme, 0.35);
const sandrot = mix(STEIN.rotsand, DECKE.dunkelrot, 0.42);
const kirchdach = mix(DECKE.rot, DECKE.braun, 0.45);
const scheune = fachwerk(mix(LACK.weinrot, HOLZ.dunkel, 0.45), FASSADE.weiss);

export const kirchenBurghaun = davorFrei(teil(43, 17.6, 36, b => {
  const { F, lod } = b;
  // Rechts die katholische Pfarrkirche: Pfeiler und Gesimse aus rotem Sandstein, dazwischen heller Putz, der Giebel schwingt sich nach oben
  const [x, w, vorn, d, h] = [12.4, 13.6, -1.6, 14.6, 12.2];
  F.box(x, 0, vorn - d / 2, w, h + 1, d, creme, { skip: 'tb' });
  F.box(x, 0, vorn - d / 2, w + 0.5, 1.5, d + 0.5, sandrot, { skip: 'b' });
  F.box(x, h, vorn - d / 2, w + 0.9, 1.1, d + 0.9, sandrot, { bottom: true });
  // (das Dach steigt hinter dem Gesims auf: Mit mehr Überstand lag das Gesims als roter Balken auf den Ziegeln)
  b.gable(x, h + 1.06, vorn - d / 2 - 0.3, w + 0.2, d - 0.6, 6.2, kirchdach, { axis: 'z', oe: 0.2, og: -0.1, giebel: creme });
  b.at(x, 0, vorn, 0, () => {
    for (const u of [-6.15, -2.5, 2.5, 6.15]) F.box(u, 1.5, 0.12, 1.15, h - 1.5, 0.34, sandrot, { skip: 'kbt' });
    const halb = [[7, 0], [7, 0.5], [5.7, 1], [4.7, 2.2], [4.15, 4], [3.5, 4.2], [3.5, 4.6], [0, 7]];
    const umriss = e => [...halb.map(([u, y]) => [u * e, y * e]), ...halb.slice(0, -1).reverse().map(([u, y]) => [-u * e, y * e])].map(([u, y]) => [u, y + h + 1.1]);
    F.extrude(umriss(1), -0.6, 0.12, sandrot, { caps: 'fb' });
    for (const s of [-1, 1]) F.extrude((s > 0 ? [[1.6, 0.7], [4.9, 0.7], [4, 2.1], [3.6, 3.6], [1.6, 3.6]] : [[-1.6, 3.6], [-3.6, 3.6], [-4, 2.1], [-4.9, 0.7], [-1.6, 0.7]]).map(([u, y]) => [u, y + h + 1.1]), 0.12, 0.16, creme, { caps: 'f' });
    F.extrude([[-2.5, 4.75], [2.5, 4.75], [0, 6.4]].map(([u, y]) => [u, y + h + 1.1]), 0.12, 0.16, creme, { caps: 'f' });
    b.at(0, 0, 0.17, 0, () => clock(b, 0, h + 6.4, 0.52));
    // Ovales Fenster im Giebel, darunter das hohe Fenster, das Portal und zwei Figuren in ihren Nischen
    const oval = (rx, ry) => Array.from({ length: lod ? 10 : 20 }, (_, i) => { const a = i * 2 * PI / (lod ? 10 : 20); return [cos(a) * rx, h + 3.3 + sin(a) * ry]; });
    F.extrude(oval(1.35, 1.05), 0.12, 0.24, sandrot, { caps: 'f' });
    F.extrude(oval(1, 0.72), 0.245, 0.255, nacht, EBEN);
    bogenfenster(b, 0, 7, 1.7, 3.7, sandrot);
    F.box(0, 1, 0.2, 3.6, 4.9, 0.4, sandrot, { skip: 'bk' });
    F.extrude([[-2.1, 5.9], [2.1, 5.9], [0, 6.8]], 0, 0.5, sandrot, { caps: 'f' });
    F.extrude(arch(0, 1.9, 1, 3.7, lod ? 5 : 10), 0.405, 0.415, HOLZ.dunkel, EBEN);
    for (const u of [-4.3, 4.3]) {
      F.extrude(arch(u, 1.5, 6.2, 3.3, lod ? 5 : 10), 0, 0.12, sandrot, { caps: 'f' });
      F.extrude(arch(u, 1, 6.5, 2.7, lod ? 5 : 10), 0.125, 0.135, mix(creme, P.ink, 0.45), EBEN);
      if (!lod) F.lathe(u, 6.5, 0.3, [[0.3, 0], [0.26, 0.9], [0.36, 1.3], [0.12, 1.6], [0.2, 1.8], [0.02, 2.1]], P.chalk, { seg: 7 });
    }
    for (let i = 0; i < 5; i++) F.box(0, 0.01, 0.5 + (4 - i) * 0.36, 9, (i + 1) * 0.2, 0.38, STEIN.rotsand, { skip: 'bk' });
    // Obelisken an den Ecken, Kugeln auf den Schultern des Giebels und auf der Spitze
    beide(s => { F.frust(s * 6.45, h + 1.6, -0.2, 0.55, 0.55, 0.12, 0.12, 3.1, sandrot); F.ball(s * 3.75, h + 5.54, -0.2, 0.36, sandrot, { ws: 7, hs: 5 }); });
    F.ball(0, h + 8.4, -0.2, 0.42, sandrot, { ws: 8, hs: 6 });
  });
  b.at(x + w / 2, 0, vorn - d / 2, PI / 2, () => {
    for (const u of [-6.6, -2.3, 2.1, 6.6]) F.box(u, 1.5, 0.12, 1, h - 1.5, 0.3, sandrot, { skip: 'kbt' });
    for (const u of [-4.4, 0, 4.4]) bogenfenster(b, u, 4.4, 1.7, 5, sandrot);
  });
  // Dahinter ihr Turm mit der geschweiften Haube, der Laterne und der zweiten kleinen Haube
  const t1 = [x - 4.3, -14.2];
  F.box(t1[0], 0, t1[1], 5.6, 23, 5.6, creme, { skip: 'tb' });
  beide(s => beide(q => F.box(t1[0] + s * 2.45, 13, t1[1] + q * 2.45, 0.82, 10, 0.82, sandrot, { skip: 'tb' })));
  for (const y of [17.4, 22.6]) F.box(t1[0], y, t1[1], 6.3, 0.5, 6.3, sandrot, { bottom: true });
  ringsum(b, t1, 2.8, () => { bogenfenster(b, 0, 18.7, 1.3, 2.8, sandrot); });
  b.dach(() => loft(F, [[vier(3.35, ...t1), 23.05], [acht(2.75, ...t1), 24.1], [acht(2.6, ...t1), 25.2], [acht(1.9, ...t1), 26.6], [acht(1.05, ...t1), 27.4]], schiefer, { bottom: true, smooth: 1.2 }));
  loft(F, [[acht(0.82, ...t1), 27.3], [acht(0.82, ...t1), 29.8]], schiefer, { top: false });
  for (let i = 0; i < 8; i += 1) if (i % 2 === 0 && i !== 4) b.at(t1[0], 0, t1[1], i * PI / 4, () => F.box(0, 27.7, 0.83, 0.42, 1.7, 0.05, nacht, { skip: 'k', bottom: true }));
  haube(b, t1, [[1.25, 29.7], [1.15, 30.2], [0.6, 31], [0.1, 32.2]], schiefer);
  F.cyl(t1[0], 32.1, t1[1], 0.06, 0.04, 2.6, P.darkMetal, { seg: 4 });
  // In der Mitte die Scheune: unten Stein, der Giebel aus Fachwerk
  const [sx, sw, sz] = [-1.6, 7.6, -5.4];
  F.box(sx, 0, sz - 4.6, sw, 3.4, 9.2, sandrot, { skip: 'tb' });
  F.box(sx, 3.4, sz - 4.6, sw + 0.3, 3, 9.5, FASSADE.weiss, { bottom: true, skip: 't' });
  b.gable(sx, 6.36, sz - 4.6, sw + 0.3, 9.5, 4.9, kirchdach, { axis: 'z', oe: 0.4, og: 0.3, giebel: FASSADE.weiss });
  b.at(sx, 0, sz + 0.15, 0, () => { scheune.wand(b, sw + 0.3, 3.4, 2.86, [0, 1, 1, 0]); scheune.giebel(b, sw + 0.3, 6.4, 4.9, 0); });
  b.at(sx + sw / 2 + 0.15, 0, sz - 4.6, PI / 2, () => scheune.wand(b, 9.5, 3.4, 2.86, [4, 1, 0, 1, 3]));
  b.at(sx, 0, sz, 0, () => { F.extrude(arch(1.2, 2.2, 0.01, 2.7, lod ? 5 : 10), 0, 0.03, nacht, EBEN); });
  // Links die evangelische Schlosskirche mit dem ovalen Fenster, dahinter ihr Turm mit der hohen Laterne
  const [kx, kw, kz] = [-14.6, 11, -4.4];
  F.box(kx, 0, kz - 5.6, kw, 7.4, 11.2, creme, { skip: 'tb' });
  b.gable(kx, 7.36, kz - 5.6, kw, 11.2, 6.6, kirchdach, { axis: 'z', oe: 0.45, og: 0.24, giebel: creme });
  beide(s => F.box(kx + s * (kw / 2 - 0.36), 0, kz - 0.32, 0.84, 7.3, 0.84, sandrot, { skip: 'tb' }));
  b.at(kx, 0, kz, 0, () => {
    const oval = (rx, ry) => Array.from({ length: lod ? 10 : 20 }, (_, i) => { const a = i * 2 * PI / (lod ? 10 : 20); return [cos(a) * rx, 8.6 + sin(a) * ry]; });
    F.extrude(oval(1.25, 0.95), 0, 0.12, sandrot, { caps: 'f' });
    F.extrude(oval(0.92, 0.64), 0.125, 0.135, nacht, EBEN);
    for (const u of [-3, 3]) bogenfenster(b, u, 2.4, 1.2, 3.2, sandrot);
    F.box(0, 0, 0.12, 2.5, 3.8, 0.24, sandrot, { skip: 'bk' });
    F.box(0, 0, 0.2, 1.5, 3.1, 0.12, HOLZ.dunkel, { skip: 'bk' });
  });
  const t2 = [-9.4, -13.4];
  F.box(t2[0], 0, t2[1], 5, 15.4, 5, creme, { skip: 'tb' });
  F.box(t2[0], 15, t2[1], 5.6, 0.5, 5.6, sandrot, { bottom: true });
  ringsum(b, t2, 2.5, () => bogenfenster(b, 0, 11.6, 1.1, 2.3, sandrot));
  b.dach(() => loft(F, [[vier(3, ...t2), 15.45], [acht(2.6, ...t2), 16.3], [acht(2.4, ...t2), 17.3], [acht(1.7, ...t2), 18.7], [acht(1.05, ...t2), 19.4]], schiefer, { bottom: true, smooth: 1.2 }));
  loft(F, [[acht(0.85, ...t2), 19.3], [acht(0.85, ...t2), 22.6]], schiefer, { top: false });
  for (let i = 0; i < 8; i += 2) if (i !== 4) b.at(t2[0], 0, t2[1], i * PI / 4, () => F.box(0, 19.9, 0.86, 0.42, 2.2, 0.05, nacht, { skip: 'k', bottom: true }));
  haube(b, t2, [[1.2, 22.5], [1.12, 23], [0.6, 23.9], [0.08, 25.1]], schiefer);
  F.cyl(t2[0], 25, t2[1], 0.06, 0.04, 2.2, P.darkMetal, { seg: 4 });
}));

// ==== Pfarrkirche Mellieħa ================================================================================================================
const kalk = mix(STEIN.sandstein, STEIN.gelbsand, 0.5);
const kalkhell = mix(STEIN.gelbsand, STEIN.hellsand, 0.45);

export const pfarrkircheMellieha = davorFrei(teil(33, 17, 37, b => {
  const { F, lod } = b;
  const vorn = -2.4;
  const [y1, y2] = [9, 16.8]; // unter den beiden Gesimsen
  // Das Schiff mit seiner rötlichen Kuppel hinter der Front
  F.box(0, 0, -10, 17.4, 14.6, 13.4, kalk, { skip: 'b' });
  F.lathe(0, 14.6, -11.2, [[4.5, 0], [4.5, 4.2], [4.8, 4.3], [4.8, 4.7], [4.4, 4.8]], kalkhell, { seg: lod ? 10 : 20 });
  b.dach(() => F.lathe(0, 19.4, -11.2, [[4.4, 0], [4.15, 1.6], [3.3, 3.2], [2, 4.4], [0.7, 4.9]], mix(DECKE.terra, DECKE.dunkelrot, 0.4), { seg: lod ? 10 : 20 }));
  F.lathe(0, 24.2, -11.2, [[0.75, 0], [0.75, 1.5], [0.95, 1.6], [0.5, 2.3], [0.05, 3]], kalkhell, { seg: lod ? 6 : 10 });
  // Die Front: in der Mitte zwei Geschosse, darüber der geschwungene Giebel mit seiner Figur
  F.box(0, 0, vorn - 1.4, 10.6, y2, 2.8, kalk, { skip: 'tb' });
  b.at(0, 0, vorn, 0, () => {
    for (const u of [-4.7, -2.4, 2.4, 4.7]) for (const [a, e] of [[1.2, y1], [y1 + 1, y2]]) F.box(u, a, 0.14, 0.8, e - a, 0.32, kalkhell, { skip: 'kbt' });
    const halb = [[5.1, 0], [5.1, 0.5], [3.7, 0.9], [2.7, 2], [2.3, 3.3], [1.3, 4.3], [0, 4.7]];
    F.extrude([...halb, ...halb.slice(0, -1).reverse().map(([u, y]) => [-u, y])].map(([u, y]) => [u, y + y2 + 0.7]), -0.7, 0.1, kalk, { caps: 'fb' });
    F.extrude([[-1.9, 0.9], [1.9, 0.9], [1.6, 2.6], [0, 3.5], [-1.6, 2.6]].map(([u, y]) => [u, y + y2 + 0.7]), 0.1, 0.2, kalkhell, { caps: 'f' });
    bogenfenster(b, 0, y1 + 1.9, 1.7, 3.6, kalkhell);
    for (const [u, w, h] of [[0, 2.3, 4.6], [-8.4, 1.8, 3.7], [8.4, 1.8, 3.7]]) b.at(0, 0, u ? 0.5 : 0, 0, () => {
      F.extrude(arch(u, w + 0.9, 0, h + 0.5, lod ? 6 : 12), 0, 0.22, kalkhell, { caps: 'f' });
      F.extrude(arch(u, w, 0.01, h, lod ? 6 : 12), 0.225, 0.235, HOLZ.dunkel, EBEN);
    });
    F.extrude([[-1.9, 5.5], [1.9, 5.5], [0, 6.7]], 0, 0.4, kalkhell, { caps: 'f' });
    const figur = (u, y) => F.lathe(u, y, -0.2, [[0.42, 0], [0.42, 0.5], [0.3, 0.55], [0.36, 1.7], [0.14, 2], [0.24, 2.3], [0.02, 2.7]], kalkhell, { seg: lod ? 5 : 8 });
    figur(0, y2 + 5.3);
    if (!lod) { F.box(0.42, y2 + 5.9, -0.2, 0.1, 2.8, 0.1, kalkhell, { bottom: true }); F.box(0.42, y2 + 7.9, -0.2, 0.9, 0.1, 0.1, kalkhell, { bottom: true }); }
    beide(s => figur(s * 4.4, y2 + 1.15));
  });
  // Links und rechts die Türme: Uhren im zweiten Geschoss, darüber die Glocken und der gestufte spitze Helm
  for (const s of [-1, 1]) {
    const m = [s * 8.4, vorn - 2.7];
    F.box(m[0], 0, m[1], 6.4, y2, 6.4, kalk, { skip: 'tb' });
    ringsum(b, m, 3.2, () => {
      for (const u of [-2.7, 2.7]) for (const [a, e] of [[1.2, y1], [y1 + 1, y2]]) F.box(u, a, 0.14, 0.86, e - a, 0.32, kalkhell, { skip: 'kbt' });
      clock(b, 0, y1 + 4, 1.05);
    });
    F.box(m[0], y2 + 0.68, m[1], 5.4, 6.6, 5.4, kalk, { skip: 'b' });
    ringsum(b, m, 2.7, () => {
      F.extrude(arch(0, 2.6, y2 + 1.3, 4.7, lod ? 6 : 12), 0, 0.14, kalkhell, { caps: 'f' });
      F.extrude(arch(0, 1.9, y2 + 1.31, 4.2, lod ? 6 : 12), 0.145, 0.155, nacht, EBEN);
      if (!lod) F.lathe(0, y2 + 2.8, 0.22, [[0.55, 0], [0.42, 0.4], [0.32, 0.95], [0.1, 1.2]], P.brass, { seg: 8, bottom: true });
      for (const u of [-2.25, 2.25]) F.box(u, y2 + 0.7, 0.1, 0.7, 6.4, 0.24, kalkhell, { skip: 'kbt' });
    });
    F.box(m[0], y2 + 7.1, m[1], 6.3, 0.6, 6.3, kalkhell, { bottom: true });
    const ab = y2 + 7.7;
    loft(F, [[vier(2.3, ...m), ab], [vier(1.85, ...m), ab + 0.7], [vier(1.6, ...m), ab + 2.9]], kalk, { smooth: 0.6 });
    F.box(m[0], ab + 2.86, m[1], 3.7, 0.36, 3.7, kalkhell, { bottom: true });
    ringsum(b, m, 1.72, () => F.extrude(arch(0, 0.8, ab + 0.9, 1.5, lod ? 5 : 8), 0, 0.03, nacht, EBEN));
    loft(F, [[vier(1.3, ...m), ab + 3.2], [vier(0.95, ...m), ab + 4.4], [vier(0.12, ...m), ab + 9.6]], kalkhell, { smooth: 0.6 });
    F.ball(m[0], ab + 9.8, m[1], 0.28, kalkhell, { ws: 6, hs: 5 });
    // Außen je eine niedrige runde Kapelle
    F.lathe(s * 12.2, 0, -8.4, [[2.9, 0], [2.9, 7.2], [3.15, 7.3], [3.15, 7.8], [2.8, 7.85], [2.4, 9.2], [1.3, 10.3], [0.05, 10.7]], kalk, { seg: lod ? 10 : 18 });
  }
  // Die Gesimse laufen über die ganze Front
  for (const y of [y1, y2]) {
    F.box(0, y, vorn - 1.3, 11.2, 0.7, 3.2, kalkhell, { bottom: true });
    beide(s => F.box(s * 8.4, y + 0.02, vorn - 2.7, 7.2, 0.7, 7.2, kalkhell, { bottom: true }));
  }
  // die Sockel, offen vor den drei Portalen
  b.at(0, 0, vorn - 1.3, 0, () => sockelMitTor(F, 10.4, 2.6, 1.2, 0.25, kalkhell, [[0, 0, 1.6]]));
  beide(s => b.at(s * 8.4, 0, vorn - 2.7, 0, () => sockelMitTor(F, 6.4, 6.4, 1.22, 0.25, kalkhell, [[0, 0, 1.35]])));
}));

// ==== Gutshaus Bröllin ====================================================================================================================
const rosa = mix(FASSADE.rosenstein, PUTZ.pastell[4], 0.6);
const rosadunkel = mix(rosa, LACK.lachs, 0.35);
const lagen = BACKSTEINE.klinker[0];
const findlinge = mix(STEIN.feldstein, STEIN.bruch, 0.4);

export const gutBroellin = davorFrei(klinker(bruchstein(teil(43, 17, 29, b => {
  const { F, lod } = b;
  // Der lange Flügel unter seinem flachen Dach, der Keller aus Feldstein
  const [x, w, vorn, d, h] = [-4.2, 19.6, -5.6, 8.6, 8.2];
  F.box(x, 1.5, vorn - d / 2, w, h - 1.5, d, rosa, { skip: 'tb' });
  F.box(x, 0, vorn - d / 2, w + 0.3, 1.5, d + 0.3, findlinge, { skip: 'b' });
  b.gable(x, h - 0.04, vorn - d / 2, w, d, 2.7, mix(DECKE.terra, DECKE.braun, 0.35), { oe: 0.6, og: 0.25, giebel: rosa });
  b.at(x, 0, vorn, 0, () => {
    F.box(0, 5.3, 0.04, w + 0.06, 0.22, 0.14, rosadunkel, { bottom: true, skip: 'k' });
    for (let i = 0; i < 8; i++) {
      const u = -8.2 + i * 2.35;
      b.win(u, 2.1, 1.05, 2.5, { frame: i % 3 ? weiss : rosadunkel, cross: 2, fw: 0.12 });
      if (i % 2 === 0) b.win(u, 6.1, 1, 1.25, { frame: weiss, cross: 2 });
      if (i % 2) b.at(0, 0, 0.15, 0, () => b.win(u, 0.35, 0.8, 0.75, { frame: weiss, cross: 1, sill: false })); // (der Keller steht 15 cm vor)
    }
  });
  for (const u of [-7, 0.4, 5.6]) { F.box(x + u, h + 1.6, vorn - d / 2 - 0.6, 0.95, 2.6, 0.95, lagen, { skip: 'b' }); F.box(x + u, h + 4.2, vorn - d / 2 - 0.6, 1.15, 0.2, 1.15, rosadunkel, { bottom: true }); }
  // Am Ende der Anbau mit seinem Pultdach, daneben der hohe Turm mit den Eckpfeilern und den Zinnen
  F.box(8, 0, vorn - 3.3, 5.2, 8.4, 9.4, rosa, { skip: 'tb' });
  b.dach(() => F.extrude([[5.1, 9.3], [10.9, 8.5], [10.9, 8.26], [5.1, 9.06]].reverse(), vorn - 8.3, vorn + 1.7, mix(DECKE.terra, DECKE.braun, 0.35)));
  F.extrude([[5.41, 8.3], [10.6, 8.3], [10.6, 8.36], [5.41, 9.06]], vorn + 1.25, vorn + 1.38, rosa, { caps: 'fb' });
  b.at(8, 0, vorn + 1.4, 0, () => { b.win(0.4, 2.4, 1, 1.9, { frame: weiss, cross: 2 }); b.win(0.4, 6, 0.9, 1.3, { frame: weiss, cross: 2 }); });
  b.at(10.6, 0, vorn - 3.3, PI / 2, () => { b.win(-2.6, 2.4, 1, 1.9, { frame: weiss, cross: 2 }); });
  const [t, r, hoch] = [[14.4, -10.6], 3.6, 23.6];
  F.box(...[t[0], 0, t[1], 2 * r, hoch, 2 * r], rosa, { skip: 'tb' });
  for (const y of [9.2, 16.2]) F.box(t[0], y, t[1], 2 * r + 0.3, 0.34, 2 * r + 0.3, rosadunkel, { bottom: true });
  F.box(t[0], hoch - 0.05, t[1], 2 * r + 0.7, 0.55, 2 * r + 0.7, STEIN.hellsand, { bottom: true });
  beide(s => beide(q => {
    F.box(t[0] + s * (r - 0.4), hoch + 0.5, t[1] + q * (r - 0.4), 1.3, 3.5, 1.3, rosa, { skip: 'b' });
    F.box(t[0] + s * (r - 0.4), hoch + 4, t[1] + q * (r - 0.4), 1.6, 0.4, 1.6, STEIN.hellsand, { bottom: true });
  }));
  ringsum(b, t, r, i => {
    for (const y of [10.6, 13.4, 17.4, 20.2]) for (const u of [-0.62, 0.62]) bogenfenster(b, u, y, 0.62, 1.5, rosadunkel);
    // Die Brüstung mit ihren schmalen Schlitzen
    F.box(0, hoch + 0.5, -0.32, 2 * r - 2.1, 1.9, 0.4, rosa, { skip: 'b' });
    F.box(0, hoch + 2.4, -0.32, 2 * r - 2.1, 0.22, 0.6, STEIN.hellsand, { bottom: true });
    if (!lod) for (let k = 0; k < 7; k++) F.box((k - 3) * 0.7, hoch + 0.8, -0.1, 0.24, 1.3, 0.06, rosadunkel, { skip: 'k', bottom: true });
    if (i === 0) { F.extrude(arch(-1.2, 2, 0, 3.6, lod ? 5 : 10, true), 0, 0.12, STEIN.hellsand, { caps: 'f' }); F.extrude(arch(-1.2, 1.4, 0.01, 3.1, lod ? 5 : 10, true), 0.125, 0.135, HOLZ.grau, EBEN); }
  });
  // Rechts die kleine Hütte aus Backstein mit weißer Tür
  F.box(18.9, 0, -5.4, 5, 3.1, 4.6, lagen, { skip: 'tb' });
  b.gable(18.9, 3.06, -5.4, 5, 4.6, 1.1, DECKE.anthrazit, { oe: 0.45, og: 0.12, giebel: lagen });
  b.at(18.9, 0, -3.1, 0, () => { F.box(1, 0, 0.05, 1.1, 2.3, 0.12, weiss, { skip: 'bk' }); b.win(-1.1, 1.3, 1, 0.9, { frame: weiss, cross: 1 }); });
  // Links das Nachbarhaus mit seinem Walmdach, davor die Mauer aus Feldsteinen
  const oliv = mix(PUTZ.revier[1], LACK.oliv, 0.22);
  F.box(-17.8, 0, -11, 7.4, 6.8, 8, oliv, { skip: 'tb' });
  b.dach(() => { loft(F, [[[[-21.9, -6.5], [-13.7, -6.5], [-13.7, -15.5], [-21.9, -15.5]], 6.6], [[[-17.9, -10], [-17.7, -10], [-17.7, -12], [-17.9, -12]], 11]], mix(DECKE.braun, DECKE.pech, 0.5), { bottom: true, top: false }); });
  b.at(-17.8, 0, -7, 0, () => { for (const u of [-2, 0.4]) for (const y of [1.3, 4.3]) b.win(u, y, 1, 1.5, { frame: weiss, cross: 2 }); });
  F.box(-14.4, 0, -1.6, 13.4, 1.9, 0.8, findlinge, { skip: 'b' });
}), findlinge), lagen));

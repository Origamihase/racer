// Vier Bauten, die bis zum 30.12.2026 aus dem Baukasten kamen (#672): die Wendalinusbasilika mit ihren drei Spitzen, der Wasserturm in
// Mittweida, die Marienkirche in Frankfurt (Oder) und der lange Block in Prora. Vorbilder und was vereinfacht ist: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch, clock } from './haus-bau.js';
import { RINDE } from '../../curve.js';
import { davorFrei, klinker, quader, teil } from './ortsbild-bau.js';
import { busch, zufall } from './ortsbild-fels.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { cos, sin, PI, abs, max } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const holztor = mix(HOLZ.dunkel, HOLZ.laerche, 0.45);
const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);
/** Viereck, dessen acht Punkte zu denen von acht passen. */
const vier = (r, x, z) => acht(1, 0, 0).map(([u, v]) => { const k = r / max(abs(u), abs(v)); return [x + u * k, z + v * k]; });

/** Spitzbogenfenster: Gewände, dunkles Glas, ein Pfosten. */
function fenster(b, x, y, w, h, gewaende) {
  const n = b.lod ? 4 : 8;
  b.F.extrude(arch(x, w + 0.42, y - 0.2, h + 0.46, n, true), 0, 0.07, gewaende, { caps: 'f' });
  b.G.extrude(arch(x, w, y, h, n, true), 0.075, 0.085, dunkel, { ...EBEN, licht: b.brennt(x, y) });
  if (!b.lod && w > 0.9) b.F.box(x, y, 0.1, 0.1, h * 0.8, 0.05, gewaende, { skip: 'kb' });
}
/** Wohnhaus am Rand: Putz, Fenster, Satteldach mit der Traufe zum Platz. */
function nachbar(b, x, w, h, wand, dach, seite) {
  const { F } = b;
  F.box(x, 0, -6.4, w, h, 7, wand, { skip: 'tb' });
  b.gable(x, h - 0.05, -6.4, w, 7, 4, dach, { oe: 0.36, og: 0.02, giebel: wand });
  const n = Math.round(w / 2.2);
  b.at(x, 0, -2.9, 0, () => { for (let i = 0; i < n; i++) for (const y of [1.5, 4.7]) b.win((i - (n - 1) / 2) * w / (n + 0.3), y, 1, 1.6, { frame: FASSADE.sandstein, cross: 1 }); });
  b.at(x + seite * w / 2, 0, -6.4, seite * PI / 2, () => { for (const u of [-1.5, 1.5]) b.win(u, 4.7, 1, 1.6, { frame: FASSADE.sandstein, cross: 1 }); });
}

// ==== Wendalinusbasilika ==================================================================================================================
const buntsand = mix(STEIN.rotsand, STEIN.bruch, 0.42);
const buntdunkel = mix(STEIN.rotsand, STEIN.bruch, 0.78);
const helm = mix(DECKE.schiefer, DECKE.schieferhell, 0.25);

export const wendalinus = davorFrei(quader(teil(36, 16, 41, b => {
  const { F, lod } = b;
  const [w, d, z] = [14.6, 7.6, -5.4];
  const vorn = z + d / 2;
  // Der breite Westbau: unten das Portal, auf der Galerie die Brüstung, darüber das Geschoss mit der Uhr
  F.box(0, 0, z, w, 18.6, d, buntsand, { skip: 'tb' });
  F.box(0, 0, z, w + 0.6, 1.5, d + 0.6, buntdunkel, { skip: 'b' });
  for (const y of [9.2, 18.4]) F.box(0, y, z, w + 0.7, 0.42, d + 0.7, buntdunkel, { bottom: true });
  F.box(0, 18.8, z, w - 0.9, 3.4, d - 0.9, buntsand, { skip: 'b' });
  const n = lod ? 5 : 15;
  F.box(0, 19.9, vorn + 0.12, w + 0.5, 0.22, 0.3, buntdunkel, { bottom: true });
  beide(s => F.box(s * (w / 2 + 0.12), 19.9, z, 0.3, 0.22, d + 0.3, buntdunkel, { bottom: true }));
  for (let i = 0; i < n; i++) F.box((i - (n - 1) / 2) * (w + 0.1) / n, 18.8, vorn + 0.12, 0.24, 1.12, 0.2, buntdunkel, { skip: 'b' });
  if (!lod) beide(s => { for (let i = 0; i < 7; i++) F.box(s * (w / 2 + 0.12), 18.8, z + (i - 3) * 1.05, 0.2, 1.12, 0.24, buntdunkel, { skip: 'b' }); });
  b.at(0, 0, vorn, 0, () => {
    // Treppe, Tor, sein Bogenfeld und der steile Wimperg bis in das hohe Fenster hinein
    for (let i = 0; i < 4; i++) F.box(0, 0.01, 0.5 + (3 - i) * 0.34, 5.6 - i * 0.3, 0.3 * (i + 1), 0.36, FASSADE.sandstein, { skip: 'bk' });
    F.extrude(arch(0, 4.6, 1.1, 7.2, lod ? 6 : 12, true), 0, 0.4, buntdunkel, { caps: 'f', holes: [arch(0, 3, 1.11, 6, lod ? 6 : 12, true)] });
    F.extrude(arch(0, 3, 1.11, 6, lod ? 6 : 12, true), 0, 0.06, STEIN.tufflicht, EBEN);
    F.box(0, 1.12, 0.07, 2.7, 3.3, 0.1, holztor, { skip: 'k' });
    if (!lod) { F.box(0, 1.12, 0.13, 0.08, 3.3, 0.06, P.ink, { skip: 'k' }); for (let i = 0; i < 6; i++) { const a = PI * (i + 0.5) / 6; F.rod([0, 4.6, 0.1], [cos(a) * 1.15, 4.6 + sin(a) * 1.6, 0.1], 0.07, buntdunkel, { seg: 4 }); } }
    F.box(0, 4.42, 0.08, 3, 0.26, 0.16, buntdunkel, { skip: 'k', bottom: true });
    F.extrude([[-2.5, 6.2], [-2.05, 6.2], [0, 11], [2.05, 6.2], [2.5, 6.2], [0, 12.2]], 0, 0.36, buntdunkel, { caps: 'f' });
    F.rod([0, 11.8, 0.2], [0, 13.4, 0.2], 0.12, buntdunkel, { seg: 5, caps: true });
    fenster(b, 0, 9.9, 2.5, 7.2, buntdunkel);
    if (!lod) b.xf([0, 14.9, 0.13], [PI / 2, 0, 0], 1, () => { F.torus(0, 0, 0, 0.72, 0.07, buntdunkel, { seg: 14, tube: 4 }); });
    beide(s => { // die beiden schlanken Pfeiler neben dem Portal mit ihren Fialen
      F.box(s * 3.35, 0, 0.3, 0.72, 12.8, 0.9, buntsand, { skip: 'kb' });
      F.frust(s * 3.35, 12.8, 0.3, 0.7, 0.8, 0.06, 0.06, 2.4, buntdunkel);
      F.box(s * 6.9, 0, 0.24, 1.3, 9.2, 0.8, buntsand, { skip: 'kb' });
      for (const y of [5, 12.8]) F.extrude(arch(s * 5.2, 0.6, y, 1.6, lod ? 4 : 7), 0, 0.05, dunkel, { caps: 'f' });
      b.at(0, 0, -0.45, 0, () => { for (const u of [-0.4, 0.4]) F.extrude(arch(s * 5 + u, 0.55, 19.9, 1.3, lod ? 4 : 7), 0, 0.05, dunkel, { caps: 'f' }); });
    });
    b.at(0, 0, 0.02, 0, () => { F.disc(0, 20.95, 0.02, 1.36, buntdunkel, { seg: lod ? 10 : 24 }); b.at(0, 0, 0.02, 0, () => clock(b, 0, 20.95, 1.18)); });
  });
  b.at(w / 2, 0, z, PI / 2, () => { fenster(b, 0, 10.8, 1.4, 5.2, buntdunkel); for (const y of [4, 20]) F.extrude(arch(0, 0.7, y, 1.4, lod ? 4 : 7), y > 9 ? -0.45 : 0, y > 9 ? -0.4 : 0.05, dunkel, { caps: 'f' }); });
  // Links und rechts die steilen Helme, in der Mitte der Turm mit Haube, Laterne und Spitze
  beide(s => {
    const [x, hw] = [s * 5.1, 1.95];
    b.dach(() => loft(F, [[vier(hw, x, z), 22.2], [acht(1.2, x, z), 25], [acht(0.05, x, z), 33.4]], helm, { top: false, bottom: true, smooth: 2 }));
    F.ball(x, 33.5, z, 0.2, P.gold, { ws: 7, hs: 5 });
  });
  F.box(0, 22.2, z, 6, 5.4, 5.8, buntsand, { skip: 'b' });
  F.box(0, 27.3, z, 6.5, 0.4, 6.3, buntdunkel, { bottom: true });
  b.at(0, 0, z + 2.9, 0, () => fenster(b, 0, 23.2, 1.5, 3.2, buntdunkel));
  beide(s => b.at(s * 3, 0, z, s * PI / 2, () => fenster(b, 0, 23.2, 1.5, 3.2, buntdunkel)));
  b.dach(() => {
    loft(F, [[vier(3.35, 0, z), 27.7], [acht(3.3, 0, z), 28.6], [acht(3, 0, z), 30], [acht(1.9, 0, z), 31.4], [acht(1.4, 0, z), 32]], helm, { smooth: 2, bottom: true });
    loft(F, [[acht(1.6, 0, z), 34], [acht(2, 0, z), 35], [acht(1.7, 0, z), 36], [acht(0.8, 0, z), 36.8], [acht(0.7, 0, z), 37.3], [acht(0.06, 0, z), 40.2]], helm, { smooth: 2, bottom: true, top: false });
  });
  loft(F, [[acht(1.15, 0, z), 31.9], [acht(1.15, 0, z), 34.1]], dunkel, { smooth: 2 });
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; F.box(sin(a) * 1.32, 31.9, z + cos(a) * 1.32, 0.3, 2.1, 0.3, helm, { skip: 'b' }); }
  F.ball(0, 40.3, z, 0.26, P.gold, { ws: 8, hs: 6 });
  // Dahinter das hohe Kirchenschiff
  F.box(0, 0, -13, 13, 14.5, 7.8, buntsand, { skip: 'tb' });
  b.gable(0, 14.5, -13, 13, 7.8, 9.4, helm, { axis: 'z', oe: 0.4, og: 0.1, giebel: buntsand, ridge: false });
  b.at(6.5, 0, -13, PI / 2, () => { for (const u of [-1.9, 1.9]) fenster(b, u, 4.6, 1.5, 7.6, buntdunkel); });
  nachbar(b, -12.8, 9.8, 7.6, PUTZ.hell[2], DECKE.rot, -1);
  nachbar(b, 12.8, 9.8, 7.2, mix(PUTZ.land[2], FASSADE.weiss, 0.3), DECKE.dunkelrot, 1);
}), buntsand, buntdunkel));

// ==== Wasserturm in Mittweida =============================================================================================================
const ziegel = mix(BACKSTEINE.backstein[1], FASSADE.lehm, 0.25);
const gelb = mix(BACKSTEINE.gelbklinker[1], PUTZ.ocker[0], 0.6);
const rotband = mix(BACKSTEINE.backstein[0], DECKE.orange, 0.3);
const braun = BACKSTEINE.klinker[2];

export const wasserturmMittweida = davorFrei(klinker(teil(26, 16, 36, b => {
  const { F, lod } = b;
  const z = -8;
  const seg = lod ? 14 : 30;
  // Der Sockel aus Naturstein, der Schaft aus Ziegeln, darüber lädt der Behälter weit aus
  F.lathe(0, 0, z, [[6.3, 0], [5.95, 3.9], [5.7, 4]], STEIN.feldstein, { seg });
  F.lathe(0, 3.9, z, [[5.62, 0], [4.72, 7.9], [4.95, 8], [4.95, 8.5], [4.72, 8.6]], ziegel, { seg });
  F.lathe(0, 12.4, z, [[4.72, 0], [4.86, 1], [5.5, 2.2], [6.6, 3.2], [7.1, 3.5]], braun, { seg, bottom: false });
  const rippen = lod ? 0 : 30;
  for (let i = 0; i < rippen; i++) b.at(0, 12.5, z, i * 2 * PI / rippen, () => F.extrude([[4.8, 0.2], [5.05, 1], [5.7, 2.15], [6.95, 3.3], [6.95, 3], [5.9, 1.8], [5.3, 0.6], [5, 0]].map(([u, v]) => [u, v]), -0.09, 0.09, rotband));
  F.lathe(0, 15.8, z, [[7.1, 0], [7.42, 0.1], [7.42, 0.4], [7.26, 0.5], [7.26, 2.9], [7.4, 3], [7.4, 3.3], [7.26, 3.4]], rotband, { seg, bottom: true });
  F.lathe(0, 19.2, z, [[7.26, 0], [7.26, 6.3]], gelb, { seg, top: false });
  F.lathe(0, 25.4, z, [[7.26, 0], [7.42, 0.1], [7.42, 0.5], [7.66, 0.7], [7.66, 1.1]], braun, { seg, bottom: true });
  // Das Muster im gelben Klinker: Reihen dunkler Steine und dazwischen die Blüten aus Rauten
  const strich = lod ? 0 : 40;
  for (const [k, y] of [[0, 19.7], [1, 20.5], [0, 24.1], [1, 24.8]]) for (let i = 0; i < strich; i++) b.at(0, y, z, (i + k * 0.5) * 2 * PI / strich, () => F.box(0, 0, 7.22, 0.52, 0.13, 0.12, braun, { skip: 'k', bottom: true }));
  for (let i = 0; i < 10; i++) b.at(0, 22.3, z, i * PI / 5, () => {
    for (const [u, v, c] of [[0, 0, braun], [0.52, 0, rotband], [-0.52, 0, rotband], [0, 0.52, rotband], [0, -0.52, rotband]]) F.extrude([[u - 0.25, v], [u, v - 0.25], [u + 0.25, v], [u, v + 0.25]], 7.1, 7.32, c, { caps: 'f' });
  });
  b.dach(() => F.lathe(0, 26.4, z, [[7.8, 0], [7.5, 0.6], [6, 1.7], [3.6, 2.6], [1.7, 3]], helm, { seg, bottom: true }));
  F.lathe(0, 29.3, z, [[1.25, 0], [1.2, 1.7]], dunkel, { seg: lod ? 8 : 12, top: false });
  b.dach(() => F.lathe(0, 30.9, z, [[1.75, 0], [1.1, 0.8], [0.4, 2.2], [0.1, 3], [0.03, 4.2]], helm, { seg: lod ? 8 : 12, bottom: true }));
  // Vier Gauben, unten Tür und kleine Fenster
  for (let i = 0; i < 4; i++) b.at(0, 26.9, z, i * PI / 2 + PI / 4, () => { F.box(0, 0, 6.1, 1.5, 1.3, 1.6, helm, { skip: 'b' }); F.box(0, 0.35, 6.92, 0.9, 0.7, 0.06, dunkel, { skip: 'k', bottom: true }); });
  for (const a of [-0.5, 0.5, 1.4]) b.at(0, 9, z, a, () => F.extrude(arch(0, 0.62, 0, 1.4, lod ? 4 : 7), 4.7, 5.12, dunkel, { caps: 'f' }));
  b.at(0, 0, z, 0.12, () => {
    F.extrude(arch(0, 2, 0, 3.1, lod ? 5 : 9), 5.8, 6.42, STEIN.sandstein, { caps: 'f' });
    F.extrude(arch(0, 1.3, 0.01, 2.6, lod ? 5 : 9), 6.425, 6.435, holztor, EBEN);
  });
  // Er steht frei in seiner Wiese, ein Kiesweg führt zur Tür
  b.organisch(() => { beide(s => F.box(s * 7.4, 0, -7.9, 11, 0.3, 15.4, P.grass[1], { skip: 'b' })); F.box(0, 0, -12, 3.8, 0.3, 7, P.grass[1], { skip: 'b' }); }, RINDE);
  for (let i = 0; i < 8; i++) { const [u, v, g] = [(i % 2 ? 1 : -1) * (8.6 + 3 * zufall(i, 1)), -2.4 - 11 * zufall(i, 2), 0.8 + 0.6 * zufall(i, 3)]; busch(b, u, 0.3 + g * 0.45, v, g); }
}), ziegel, rotband, braun));

// ==== Marienkirche in Frankfurt (Oder) ====================================================================================================
const backstein = mix(BACKSTEINE.backstein[2], STEIN.bruch, 0.28);
const formstein = mix(BACKSTEINE.backstein[1], FASSADE.lehm, 0.2);
const feld = mix(PUTZ.hell[1], STEIN.tufflicht, 0.35);

/** Blende: weißes Feld im Spitzbogen mit einem Rahmen aus rotem Formstein. */
function blende(b, x, y, w, h, offen) {
  const n = b.lod ? 4 : 8;
  b.F.extrude(arch(x, w + 0.34, y - 0.12, h + 0.34, n, true), 0, 0.1, formstein, { caps: 'f' });
  b.F.extrude(arch(x, w, y, h, n, true), 0.105, 0.115, feld, EBEN);
  if (offen) b.F.extrude(arch(x, w * 0.5, y + 0.3, h * 0.72, n, true), 0.12, 0.13, dunkel, EBEN);
}

export const marienkircheOder = davorFrei(klinker(teil(44, 17, 41, b => {
  const { F, lod } = b;
  // Links die riesige Halle: Ihr Dach steigt an, bis es höher ist als alles in der Stadt; ihr Chor läuft in ein halbes Achteck aus
  const [x0, x1, z, halb, traufe, first] = [-15.6, 8.6, -9.4, 7.2, 12.4, 27];
  const grund = e => [[x0 - 6 - e, z + 3], [x0 - e * 0.5, z + halb + e], [x1, z + halb + e], [x1, z - halb - e], [x0 - e * 0.5, z - halb - e], [x0 - 6 - e, z - 3]];
  loft(F, [[grund(0), 0], [grund(0), traufe]], backstein, { top: false });
  loft(F, [[grund(0.22), traufe - 0.7], [grund(0.22), traufe]], formstein, { bottom: true });
  b.dach(() => loft(F, [[grund(0.55), traufe - 0.02], [[[x0 + 4.4, z], [x0 + 4.4, z], [x1, z + 0.05], [x1, z - 0.05], [x0 + 4.4, z], [x0 + 4.4, z]], first]], DECKE.rot, { top: false, bottom: true }));
  F.extrude([[-halb, traufe - 0.1], [halb, traufe - 0.1], [0, first + 0.1]].map(([u, v]) => [u, v]), 0, 0.01, backstein, { caps: false, sides: false });
  b.at(x1, 0, z, PI / 2, () => F.extrude([[-halb - 0.3, 0], [halb + 0.3, 0], [halb + 0.3, traufe + 0.3], [0, first + 0.5], [-halb - 0.3, traufe + 0.3]], -0.3, 0.3, backstein));
  b.at(0, 0, z + halb, 0, () => { for (let i = 0; i < 5; i++) fenster(b, x0 + 2.6 + i * 4.4, 3.2, 1.9, 7.6, formstein); });
  for (let i = 0; i < 6; i++) F.box(x0 + 0.4 + i * 4.4, 0, z + halb + 0.5, 1, 10.52, 1.3, backstein, { skip: 'kb' });
  for (let i = 0; i < 6; i++) b.dach(() => F.quad([x0 - 0.2 + i * 4.4, 10.55, z + halb + 1.2], [x0 + 1 + i * 4.4, 10.55, z + halb + 1.2], [x0 + 1 + i * 4.4, 11.8, z + halb - 0.02], [x0 - 0.2 + i * 4.4, 11.8, z + halb - 0.02], DECKE.dunkelrot, { beide: true }));
  for (const s of [-1, 1]) b.at(x0 - 3, 0, z + s * (3 + halb) / 2, s > 0 ? -0.61 : PI + 0.61, () => fenster(b, 0, 3.2, 1.7, 7.6, formstein));
  b.at(x0 - 6, 0, z, -PI / 2, () => fenster(b, 0, 3.2, 1.7, 7.6, formstein));
  // In der Mitte die Kapelle mit dem hellen Giebel und ihrem Pyramidendach
  F.box(4.2, 0, -1.7, 6.2, 9, 2.8, backstein, { skip: 'tb' });
  F.extrude([[1, 9.02], [7.4, 9.02], [4.2, 14.6]], -0.7, -0.28, feld);
  b.gable(4.2, 8.85, -1.9, 6.2, 2.6, 5.4, DECKE.dunkelrot, { axis: 'z', oe: 0.2, og: -0.2, ridge: false });
  b.at(4.2, 0, -0.3, 0, () => {
    F.extrude(arch(0, 3.4, 0, 6.2, lod ? 6 : 10, true), 0, 0.16, feld, { caps: 'f' });
    F.extrude(arch(0, 2.1, 0.01, 4.8, lod ? 6 : 10, true), 0.165, 0.175, holztor, EBEN);
    for (const [u, h] of [[-1.5, 1.6], [0, 3], [1.5, 1.6]]) F.extrude(arch(u, 0.7, 9.6, h, lod ? 4 : 7, true), 0, 0.05, formstein, { caps: 'f' });
  });
  // Rechts der verzierte Pfeilergiebel und der hohe Turm: roter Stein mit weißen Blenden, Zinnen und einem kleinen grünen Helm
  const [tx, tz, r] = [16, -8.6, 4.3];
  for (let i = 0; i < 5; i++) {
    const [x, h] = [9.9 + i * 1.05, 15.4 - abs(i - 2) * 0.2 + i * 1.1];
    F.box(x, 0, -3.8, 0.62, h, 1.2, formstein, { skip: 'b' });
    F.frust(x, h, -3.8, 0.7, 1.2, 0.05, 0.1, 1.5, formstein);
  }
  F.box(11.9, 0, -4.4, 6.2, 14.6, 1, backstein, { skip: 'b' });
  b.at(12.2, 0, -3.88, 0, () => { for (const u of [-1.75, -0.7, 0.35, 1.4]) { blende(b, u, 6.4, 0.5, 5.8); } });
  F.box(tx, 0, tz, 2 * r + 0.5, 13, 2 * r + 0.5, backstein, { skip: 'tb' });
  F.box(tx, 13, tz, 2 * r, 17.6, 2 * r, formstein, { skip: 'tb' });
  for (const y of [12.7, 18.6, 24.4, 30.3]) F.box(tx, y, tz, 2 * r + 0.56, 0.4, 2 * r + 0.56, backstein, { bottom: true });
  for (let i = 0; i < 4; i++) if (i !== 2) b.at(tx, 0, tz, i * PI / 2, () => b.at(0, 0, r, 0, () => {
    for (const [y, h] of [[13.6, 4.4], [19.4, 4.4]]) for (const u of [-2.5, 0, 2.5]) blende(b, u, y, 1.6, h, u === 0 || y > 19);
    for (const u of [-2.9, -1, 1, 2.9]) blende(b, u, 25.2, 1.2, 4.3);
    b.at(0, 0, 0.27, 0, () => { fenster(b, 0, 3.6, 1.8, 6.6, formstein); });
    for (let k = 0; k < 6; k++) F.box((k - 2.5) * 1.5, 30.7, -0.05, 0.85, 1.4, 0.5, formstein, { skip: 'b' });
  }));
  F.box(tx, 30.4, tz, 2 * r, 0.3, 2 * r, backstein);
  // der Helm fast so hoch wie der Turm breit ist, um seinen Fuß vier spitze Türmchen
  loft(F, [[acht(2, tx, tz), 30.6], [acht(2, tx, tz), 32.8]], formstein, { smooth: 2 });
  b.dach(() => loft(F, [[acht(2.4, tx, tz), 32.8], [acht(1.5, tx, tz), 34.8], [acht(0.06, tx, tz), 39.6]], DECKE.kupfer, { smooth: 2, top: false, bottom: true }));
  for (let i = 0; i < 4; i++) {
    const [x, zz] = [tx + (i % 2 ? 1 : -1) * 2.5, tz + (i > 1 ? 1 : -1) * 2.5];
    F.box(x, 30.6, zz, 0.7, 2.6, 0.7, formstein, { skip: 'tb' });
    b.dach(() => F.frust(x, 33.2, zz, 1, 1, 0.06, 0.06, 2.8, DECKE.kupfer, { bottom: true }));
  }
  F.rod([tx, 39.4, tz], [tx, 41, tz], 0.06, P.gold, { seg: 5, caps: true });
}), backstein, formstein));

// ==== Prora ===============================================================================================================================
const weissputz = mix(PUTZ.weiss[1], FASSADE.weiss, 0.4);
const naturstein = mix(FASSADE.sandstein, FASSADE.kiesel, 0.4);

export const blockProra = davorFrei(teil(41, 14, 22, b => {
  const { F, G, lod } = b;
  // Der Block hört links und rechts nicht auf: glatte Wand, sechs Reihen gleicher Fenster, flaches Dach
  const [w, h, d] = [40.8, 19.4, 11];
  F.box(0, 0, -1.6 - d / 2, w, h, d, weissputz, { skip: 'tb' });
  F.box(0, 0, -1.6 - d / 2, w + 0.1, 0.9, d + 0.24, naturstein, { skip: 'b' });
  F.box(0, h - 0.05, -1.6 - d / 2, w + 0.2, 0.42, d + 0.9, FASSADE.kiesel, { bottom: true });
  const reihe = (n, breit) => {
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) {
      const [x, y] = [(i + 0.5 - n / 2) * breit / n, 1.7 + k * 2.95];
      if (k < 2 && abs(x) < 2.6) continue;
      F.box(x, y - 0.12, 0.03, 1.34, 1.84, 0.1, naturstein, { skip: 'k', bottom: true });
      G.rect(x, y, 0.09, 1.1, 1.6, mix(P.glass, P.glassDark, 0.5), { licht: b.brennt(i, k) });
      if (!lod) { F.rect(x, y, 0.1, 0.08, 1.6, FASSADE.weiss); F.rect(x, y + 1, 0.1, 1.1, 0.07, FASSADE.weiss); }
    }
  };
  b.at(0, 0, -1.6, 0, () => {
    reihe(18, w);
    F.box(0, 7.12, 0.06, w, 0.2, 0.14, naturstein, { skip: 'k', bottom: true });
    // Die Freitreppe zum Eingang unter seinem Vordach
    G.box(0, 3.2, 0.03, 3.8, 2.9, 0.1, mix(P.glass, FASSADE.stahl, 0.35), { skip: 'k', bottom: true, licht: true });
    for (const x of lod ? [] : [-1.9, -0.65, 0.65, 1.9]) F.box(x, 3.2, 0.12, 0.14, 2.9, 0.1, FASSADE.stahl, { skip: 'k', bottom: true });
    F.box(0, 6.3, 0.7, 5.4, 0.3, 1.5, FASSADE.kiesel, { skip: 'k', bottom: true });
    const stufen = lod ? 5 : 10;
    for (let i = 0; i < stufen; i++) F.box(0, 0, 0.25 + (stufen - i - 0.5) * 2.6 / stufen, 4.4, 3.1 * (i + 1) / stufen, 2.6 / stufen + 0.02, naturstein, { skip: 'bk' });
    // An beiden Seiten eine Wange, die mit den Stufen nach vorn abfällt, in der Mitte und auf den Wangen Geländer aus Stahl
    beide(s => b.at(s * 2.35, 0, 0, -PI / 2, () => F.extrude([[0, 0], [2.95, 0], [2.95, 0.7], [0, 3.8]], -0.14, 0.14, naturstein)));
    for (const x of lod ? [] : [-2.35, 0, 2.35]) {
      const fuss = x ? 0.7 : 0.31;
      F.rod([x, 4.7, 0.3], [x, fuss + 1, 2.85], 0.05, LACK.graphit, { seg: 4 });
      for (const t of [0.02, 0.35, 0.68, 0.98]) F.rod([x, (x ? 3.6 : 3) + (fuss - (x ? 3.6 : 3)) * t - 0.1, 0.3 + 2.55 * t], [x, 4.7 + (fuss - 3.7) * t, 0.3 + 2.55 * t], 0.04, LACK.graphit, { seg: 4 });
    }
  });
  b.at(w / 2, 0, -1.6 - d / 2, PI / 2, () => reihe(4, d));
}));

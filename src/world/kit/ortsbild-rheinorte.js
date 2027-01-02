// Vier Bauten zwischen Rhein und Lahn, wo bis zum 30.12.2026 die Burg vom Berg ein zweites Mal unten am Brunnen stand (#672): das Alte
// Rathaus in Schriesheim, das Wirtshaus an der Lahn in Lahnstein, die Stiftskirche in St. Goar und die Stadtkirche in Lörrach.
// Vorbilder und was vereinfacht ist: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch, clock } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { fachwerk } from './ortsbild-fachwerk.js';
import { krone } from './ortsbild-fels.js';
import { ufer } from './ortsbild-hafenstadt.js';
import { circle, loft, ngon, rrect } from './wahrzeichen-formen.js';

const { cos, max, abs, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const nacht = mix(P.ink, P.glassDark, 0.35);
const schiefer = mix(DECKE.schiefer, DECKE.schieferhell, 0.35);
const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);
/** Viereck, dessen acht Punkte zu denen von acht passen. */
const vier = (r, x, z) => acht(1, 0, 0).map(([u, v]) => { const k = r / max(abs(u), abs(v)); return [x + u * k, z + v * k]; });
const weiss = FASSADE.weiss;

/** Haus am Rand, die Traufe zum Platz: Putz, zwei Reihen Fenster, Satteldach. m: Mitte [x, z], w × d, Traufe h, Dach rh hoch. */
function nachbar(b, [x, z], [w, d], [h, rh], wand, dach) {
  const { F } = b;
  F.box(x, 0, z, w, h, d, wand, { skip: 'tb' });
  b.gable(x, h - 0.05, z, w, d, rh, dach, { oe: 0.4, og: 0.12, giebel: wand });
  const n = Math.round(w / 2.4);
  const reihen = [[1.1, 1.7], [h * 0.58, 1.5]];
  b.at(x, 0, z + d / 2, 0, () => { for (let i = 0; i < n; i++) for (const [y, hoch] of reihen) b.win((i - (n - 1) / 2) * w / (n + 0.3), y, 1, hoch, { frame: FASSADE.sandstein, cross: 2 }); });
  b.at(x + w / 2, 0, z, PI / 2, () => { for (const u of [-1.6, 1.6]) for (const [y, hoch] of reihen) b.win(u, y, 0.9, hoch, { frame: FASSADE.sandstein, cross: 2 }); });
}

// ==== Altes Rathaus in Schriesheim ========================================================================================================
const balkenrot = mix(LACK.weinrot, DECKE.dunkelrot, 0.5);
const buntsand = mix(STEIN.rotsand, DECKE.dunkelrot, 0.25);
const biber = mix(DECKE.terra, DECKE.braun, 0.45);
const rot = fachwerk(balkenrot, weiss);

export const rathausSchriesheim = davorFrei(teil(33, 17.4, 24, b => {
  const { F, lod } = b;
  // Der Giebel schaut zum Platz, das lange Haus läuft nach hinten: unten weißer Putz, darüber ragt das rote Fachwerk ein wenig vor
  const [x, w, d, hb, ht, rh] = [-1.2, 11, 16.6, 4.6, 8.5, 8.6];
  const [l, r, mz] = [x - w / 2, x + w / 2, -0.4 - d / 2];
  const halle = 4.8; // unten an der Ecke eine offene Halle: vorn der große Bogen, zur Seite die Öffnung unter dem Balken
  const n = lod ? 6 : 14;
  b.at(x, 0, -0.4, 0, () => {
    F.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, hb], [-w / 2, hb]], -0.6, 0, weiss, { caps: 'fb', holes: [arch(-1.1, 4.5, 0.01, 4, n)] });
    F.extrude(arch(-1.1, 5.5, 0, 4.5, n), 0, 0.09, buntsand, { caps: 'f', holes: [arch(-1.1, 4.5, 0.01, 3.99, n)] });
  });
  F.box(r - 0.5, 0, -0.9, 1.08, hb, 1.08, buntsand, { skip: 'tb' });
  F.box(r - 0.3, 0, -0.4 - halle - (d - halle) / 2, 0.6, hb, d - halle, weiss, { skip: 'tb' });
  F.box(x - 0.3, 0, -0.4 - halle - 0.3, w - 0.6, hb, 0.6, weiss, { skip: 'tbk' });
  F.box(l + 0.3, 0, mz, 0.6, hb, d - 0.1, weiss, { skip: 'tb' });
  b.at(x, 0, -0.4 - halle, 0, () => { b.win(-1.6, 1.3, 1.1, 1.7, { frame: buntsand, cross: 2 }); F.box(2, 0, 0.06, 1.4, 2.7, 0.12, HOLZ.eiche, { skip: 'bk' }); });
  F.box(x, hb, mz, w + 0.5, ht - hb, d + 0.5, weiss, { bottom: true, skip: 't' });
  b.gable(x, ht - 0.04, mz, w + 0.5, d + 0.5, rh, biber, { axis: 'z', oe: 0.55, og: 0.34, giebel: weiss });
  b.at(x, 0, -0.15, 0, () => { rot.wand(b, w + 0.5, hb, ht - hb - 0.16, [1, 1, 1, 1]); rot.giebel(b, w + 0.5, ht, rh, 2); });
  // Die lange Seite: ein Fenster neben dem anderen, unten Gewände aus rotem Sandstein und die Tür
  b.at(r + 0.25, 0, mz, PI / 2, () => rot.wand(b, d + 0.5, hb, ht - hb - 0.16, [1, 1, 1, 1, 1, 0, 1, 1]));
  b.at(r, 0, mz, PI / 2, () => {
    for (const u of [-2.4, -0.2, 6.4]) b.win(u, 1.1, 1.2, 2.3, { frame: buntsand, cross: 2, fw: 0.16 });
    F.box(3.1, 0, 0.05, 2, 3.5, 0.14, buntsand, { skip: 'bk' });
    F.box(3.1, 0, 0.1, 1.3, 2.9, 0.14, HOLZ.dunkel, { skip: 'bk' });
  });
  // Auf dem First der Dachreiter mit der Uhr, seinem geschweiften Dach und der Laterne
  const [ty, tz] = [ht + rh, mz + 1.6];
  F.box(x, ty - 1.2, tz, 1.9, 4, 1.9, DECKE.zinn, { skip: 'b' });
  b.at(x, 0, tz + 0.95, 0, () => clock(b, 0, ty + 1.8, 0.62));
  b.at(x + 0.95, 0, tz, PI / 2, () => clock(b, 0, ty + 1.8, 0.62));
  b.dach(() => loft(F, [[vier(1.42, x, tz), ty + 2.72], [vier(0.98, x, tz), ty + 3.3], [vier(0.66, x, tz), ty + 3.9]], schiefer, { bottom: true }));
  F.box(x, ty + 3.8, tz, 1.1, 0.9, 1.1, DECKE.zinn, { skip: 'b' });
  b.dach(() => loft(F, [[vier(0.86, x, tz), ty + 4.62], [vier(0.5, x, tz), ty + 5.2], [vier(0.05, x, tz), ty + 6.4]], schiefer, { bottom: true, top: false }));
  F.cyl(x, ty + 6.2, tz, 0.05, 0.03, 1.1, P.darkMetal, { seg: 4 });
  // Links ein helles Bürgerhaus, rechts hinten das Haus mit seinem Laden
  nachbar(b, [-12.3, -7.4], [8.6, 8.4], [7.4, 4.6], PUTZ.hell[1], DECKE.hellrot);
  const rosa = mix(FASSADE.rosenstein, FASSADE.creme, 0.45);
  F.box(11.9, 0, -13.2, 7.4, 6.6, 7.4, rosa, { skip: 'tb' });
  b.gable(11.9, 6.55, -13.2, 7.4, 7.4, 4.9, biber, { axis: 'z', oe: 0.4, og: 0.3, giebel: rosa });
  b.at(11.9, 0, -9.5, 0, () => {
    b.win(0, 4.3, 1.2, 1.5, { frame: HOLZ.dunkel, cross: 2 });
    b.G.rect(0, 0.7, 0.03, 4.4, 1.9, nacht, { licht: true });
    F.box(0, 2.75, 0.55, 5.4, 0.16, 1.1, LACK.graphit, { bottom: true });
  });
  b.at(15.6, 0, -13.2, PI / 2, () => { for (const u of [-1.7, 1.7]) for (const y of [1.2, 4.2]) b.win(u, y, 0.95, 1.5, { frame: HOLZ.dunkel, cross: 2 }); });
}));

// ==== Wirtshaus an der Lahn ===============================================================================================================
const gelb = mix(LACK.ocker, PUTZ.daenisch[0], 0.55);
const lahnrot = mix(LACK.weinrot, HOLZ.falun, 0.4);
const wirt = fachwerk(lahnrot, weiss);

export const wirtshausLahn = Object.assign(davorFrei(teil(44, 17.4, 20, b => {
  const { F, lod } = b;
  // Vorn die Lahn, dahinter die Gartenmauer in der Farbe des Hauses
  ufer(b, 43, -4.6, { mauer: STEIN.feldstein, kante: STEIN.granit, wasser: mix(LACK.see, STEIN.bruch, 0.3) });
  F.box(-8.6, 0, -6.6, 25.6, 2.9, 0.5, gelb, { skip: 'b' });
  F.box(-8.6, 2.9, -6.6, 25.7, 0.18, 0.7, schiefer, { bottom: true });
  // Das Haus: unten Putz, darüber zwei Geschosse Fachwerk und ein hohes Dach aus Schiefer mit drei Gauben
  const [x, w, d, hb, ht, rh] = [-1.6, 15.4, 8.6, 4.2, 10.4, 7.6];
  const mz = -12.6;
  F.box(x, 0, mz, w, hb, d, gelb, { skip: 'tb' });
  F.box(x, hb, mz, w + 0.3, ht - hb, d + 0.3, gelb, { bottom: true, skip: 't' });
  b.gable(x, ht - 0.04, mz, w + 0.3, d + 0.3, rh, schiefer, { oe: 0.5, og: 0.3, giebel: gelb });
  const vorn = mz + d / 2 + 0.15;
  b.at(x, 0, vorn, 0, () => {
    for (const [y, h] of [[hb, 3.1], [hb + 3.1, 2.92]]) wirt.wand(b, w + 0.3, y, h, [1, 0, 1, 3, 1, 1, 0]); // (im letzten Feld steht der Turm)
    b.at(0, 0, -0.15, 0, () => { for (const u of [-5.6, -2.2, 1.2]) b.win(u, 1.2, 1.2, 1.9, { frame: lahnrot, cross: 2 }); }); // (das Fachwerk darüber kragt aus)
  });
  b.at(x + w / 2 + 0.15, 0, mz, PI / 2, () => {
    for (const [y, h] of [[hb, 3.1], [hb + 3.1, 2.92]]) wirt.wand(b, d + 0.3, y, h, [0, 0, 1, 1]);
    wirt.giebel(b, d + 0.3, ht, rh, 2);
  });
  for (const u of [-4.8, 0, 4.8]) {
    const gross = u ? 1 : 1.25;
    F.box(x + u, ht + 1.5, vorn - 1.7, 1.5 * gross, 1.7 * gross, 1.9, schiefer, { skip: 'b' });
    b.at(x + u, 0, vorn - 0.75, 0, () => b.win(0, ht + 1.8, 0.85 * gross, 1.15 * gross, { frame: weiss, cross: 2, sill: false }));
    b.gable(x + u, ht + 1.45 + 1.7 * gross, vorn - 2, 1.5 * gross + 0.16, 2.6, 1.5 * gross, schiefer, { axis: 'z', oe: 0.12, og: 0.12, vordergiebel: schiefer });
  }
  for (const u of [-6.6, 1.8, 6.2]) { F.box(x + u, ht + rh - 1.6, mz - 0.3, 1, 2.9, 1, schiefer, { skip: 'b' }); F.box(x + u, ht + rh + 1.3, mz - 0.3, 1.2, 0.2, 1.2, STEIN.bruch, { bottom: true }); }
  // Rechts vorn der runde Turm: unten Putz, oben acht Seiten Fachwerk, die Haube aus Schiefer und die rote Laterne
  const [tx, tz] = [9, -9.4];
  loft(F, [[circle(3.55, lod ? 10 : 20, tx, tz), 0], [circle(3.55, lod ? 10 : 20, tx, tz), 5.5]], gelb, { smooth: 2, top: false });
  loft(F, [[acht(3.62, tx, tz), 5.2], [acht(3.86, tx, tz), 5.45], [acht(3.86, tx, tz), 5.8]], lahnrot, { bottom: true });
  loft(F, [[acht(3.72, tx, tz), 5.7], [acht(3.72, tx, tz), 9]], gelb, { top: false });
  for (let i = 0; i < 8; i++) if (i !== 4 && i !== 5) b.at(tx, 0, tz, i * PI / 4, () => b.at(0, 0, 3.72, 0, () => wirt.wand(b, 3.02, 5.78, 3.1, [1])));
  b.dach(() => loft(F, [[acht(4.25, tx, tz), 8.86], [acht(4, tx, tz), 9.35], [acht(3.85, tx, tz), 10.7], [acht(3.4, tx, tz), 12], [acht(2.5, tx, tz), 13.1], [acht(1.25, tx, tz), 13.8]], schiefer, { bottom: true, smooth: 1.2 }));
  loft(F, [[acht(0.98, tx, tz), 13.6], [acht(0.98, tx, tz), 15.9]], lahnrot, { top: false });
  for (let i = 0; i < 8; i++) if (i !== 4) b.at(tx, 0, tz, i * PI / 4, () => { for (let k = 0; k < (lod ? 1 : 3); k++) F.box(0, 14.1 + k * 0.52, 0.99, 0.5, lod ? 1.4 : 0.36, 0.05, nacht, { skip: 'k', bottom: true }); });
  b.dach(() => loft(F, [[acht(1.32, tx, tz), 15.8], [acht(1.2, tx, tz), 16.3], [acht(0.75, tx, tz), 17], [acht(0.1, tx, tz), 17.5]], schiefer, { bottom: true, smooth: 1.2 }));
  F.cyl(tx, 17.4, tz, 0.05, 0.03, 1.9, P.darkMetal, { seg: 4 });
  // Am Turm die rot-weißen Läden neben dem kleinen Fenster
  b.at(tx, 0, tz + 3.55, 0, () => {
    b.win(0.7, 2.6, 0.62, 1.1, { frame: STEIN.granit, cross: 1, sill: false });
    for (const [k, farbe] of [weiss, lahnrot, weiss].entries()) F.box(-0.42, 2.6 + k * 0.37, 0.06, 0.6, 0.37, 0.08, farbe, { skip: 'k', bottom: true });
  });
  // Rechts die Mauer mit dem roten Tor
  F.box(16.9, 0, -7.2, 8.8, 3.4, 0.6, gelb, { skip: 'b' });
  F.box(16.9, 3.4, -7.2, 9, 0.2, 0.85, schiefer, { bottom: true });
  F.box(17.4, 0, -6.86, 3.6, 2.5, 0.12, lahnrot, { skip: 'bk' });
  // Im Garten hinter der Mauer
  for (const [u, v, r] of [[-18.4, -11.4, 3], [-13.2, -12.8, 3.4], [-15.6, -8.6, 1.9], [17.6, -13.4, 2.9]]) krone(b, u, r * 0.75, v, r);
})), { laub: true });

// ==== Stiftskirche St. Goar ===============================================================================================================
const stiftrot = mix(LACK.weinrot, STEIN.rotsand, 0.5);
/** Spitzbogenfenster mit rotem Gewände, dunklem Glas und einem Pfosten. */
function gotisch(b, x, y, w, h) {
  const n = b.lod ? 4 : 8;
  b.F.extrude(arch(x, w + 0.6, y - 0.26, h + 0.62, n, true), 0, 0.08, stiftrot, { caps: 'f' });
  b.G.extrude(arch(x, w, y, h, n, true), 0.085, 0.095, nacht, { ...EBEN, licht: b.brennt(x, y) });
  if (!b.lod && w > 0.9) b.F.box(x, y, 0.11, 0.12, h * 0.8, 0.05, stiftrot, { skip: 'kb' });
}

export const stiftskirche = davorFrei(teil(32, 16.6, 43, b => {
  const { F, lod } = b;
  // Links der weiße Turm: rote Kanten, oben der Zinnenkranz und der spitze Helm aus Schiefer
  const [tx, tz, r] = [-9.4, -9.6, 3.7];
  F.box(tx, 0, tz, 2 * r, 24.6, 2 * r, weiss, { skip: 'b' });
  beide(s => beide(q => F.box(tx + s * (r - 0.38), 0, tz + q * (r - 0.38), 0.9, 24.5, 0.9, stiftrot, { skip: 'tb' })));
  for (const y of [12.6, 18.2, 24.3]) F.box(tx, y, tz, 2 * r + 0.5, 0.42, 2 * r + 0.5, stiftrot, { bottom: true });
  for (let i = 0; i < 4; i++) if (i !== 2) b.at(tx, 0, tz, i * PI / 2, () => b.at(0, 0, r, 0, () => {
    gotisch(b, 0, 19.2, 1.7, 3.3);
    clock(b, 0, 23.5, 0.62);
    F.box(0, 24.72, 0, 2 * r + 0.3, 0.75, 0.34, weiss, { skip: 'b' });
    for (let k = 0; k < (lod ? 3 : 6); k++) F.box((k - (lod ? 1 : 2.5)) * (lod ? 2.8 : 1.36), 25.47, 0, lod ? 1.3 : 0.76, 0.8, 0.4, stiftrot, { skip: 'b' });
  }));
  b.dach(() => loft(F, [[vier(3.1, tx, tz), 24.65], [acht(2.35, tx, tz), 26.8], [acht(1.7, tx, tz), 31.4], [acht(0.06, tx, tz), 41.4]], schiefer, { top: false }));
  F.cyl(tx, 41.2, tz, 0.06, 0.04, 1.6, P.darkMetal, { seg: 4 });
  // Das Schiff und der Chor, der rechts in ein halbes Achteck ausläuft
  const [x0, x1, vorn, hinten, traufe, first] = [-5.8, 9.6, -4.6, -14.6, 11.6, 19.4];
  const mz = (vorn + hinten) / 2;
  const grund = e => [[x0 - e, vorn + e], [x1, vorn + e], [x1 + 3.9 + e, vorn - 2.9 + e * 0.4], [x1 + 3.9 + e, hinten + 2.9 - e * 0.4], [x1, hinten - e], [x0 - e, hinten - e]];
  loft(F, [[grund(0), 0], [grund(0), traufe]], weiss, { top: false });
  loft(F, [[grund(0.16), 0], [grund(0.16), 0.9]], stiftrot, {});
  loft(F, [[grund(0.2), traufe - 0.6], [grund(0.2), traufe - 0.05]], stiftrot, { bottom: true });
  b.dach(() => loft(F, [[grund(0.6), traufe - 0.12], [[[x0, mz + 0.05], [x1, mz + 0.05], [x1 + 0.1, mz + 0.02], [x1 + 0.1, mz - 0.02], [x1, mz - 0.05], [x0, mz - 0.05]], first]], schiefer, { bottom: true, top: false }));
  b.at(0, 0, vorn, 0, () => { for (const x of [-2.6, 3.4, 7.8]) gotisch(b, x, x > 3 ? 5.4 : 3.6, 1.8, x > 3 ? 4.6 : 6.4); });
  const strebe = (x, z, ry) => b.at(x, 0, z, ry, () => {
    F.box(0, 0, 0.5, 0.95, 9.2, 1.1, stiftrot, { skip: ry ? 'b' : 'kb' }); // (an den schrägen Ecken sieht man auch hinter sie)
    b.dach(() => F.quad([-0.6, 9.15, 1.15], [0.6, 9.15, 1.15], [0.6, 10.5, -0.04], [-0.6, 10.5, -0.04], schiefer, { beide: true }));
  });
  for (const x of [0.5, x1]) strebe(x, vorn, 0);
  strebe(x1 + 3.9, vorn - 2.9, 1.1);
  strebe(x1 + 3.9, hinten + 2.9, PI - 1.1);
  b.at(x1 + 1.95, 0, vorn - 1.45, Math.atan2(2.9, 3.9), () => gotisch(b, 0.1, 3.6, 1.7, 6.4));
  b.at(x1 + 3.9, 0, mz, PI / 2, () => gotisch(b, 0, 3.6, 1.8, 6.4));
  // Das achteckige Treppentürmchen zwischen Turm und Schiff
  const [sx, sz] = [-5.2, -4.2];
  loft(F, [[acht(1.35, sx, sz), 0], [acht(1.35, sx, sz), 14.4]], weiss, { top: false });
  for (const y of [5.4, 10.2, 14]) loft(F, [[acht(1.5, sx, sz), y], [acht(1.5, sx, sz), y + 0.4]], stiftrot, { bottom: true });
  b.dach(() => loft(F, [[acht(1.72, sx, sz), 14.36], [acht(0.05, sx, sz), 19.4]], schiefer, { bottom: true, top: false }));
  b.at(sx, 0, sz + 1.35, 0, () => { for (const y of [3, 7.8, 12]) F.box(0, y, 0.02, 0.34, 1.1, 0.06, nacht, { skip: 'k', bottom: true }); });
  // Davor die niedrige Vorhalle mit dem großen Bogen
  const [vx, vw] = [5.6, 6.6];
  // Die Wände enden unter dem Dachüberstand. Beide Seiten folgen genau derselben Schräge wie das Dach.
  const [rand, hintenDach] = [3.3, -0.04];
  const hoehe = z => 3.8 + (rand - z) * (5.1 - 3.8) / (rand - hintenDach);
  const dachrand = (z, h) => [-z, hoehe(z) + h];
  F.box(vx, 0, vorn + 1.5, vw, hoehe(3), 3, weiss, { skip: 'tbk' });
  // Die Deckung hat eine eigene Oberseite. Sonst zeichnet sich die helle Wand
  // von oben als gepunktete Linie auf dem Schiefer ab.
  b.dach(() => b.at(vx, 0, vorn, PI / 2, () => {
    const halb = vw / 2 + 0.3;
    F.extrude([dachrand(rand, 0), dachrand(hintenDach, 0), dachrand(hintenDach, 0.1), dachrand(rand, 0.1)], -halb, halb, schiefer, { bottom: true });
  }));
  beide(s => {
    const x = vx + s * vw / 2;
    const q = [[x, hoehe(3), vorn + 3], [x, hoehe(3), vorn], [x, hoehe(0), vorn]];
    F.tri(...(s > 0 ? q : q.reverse()), weiss);
  });
  b.at(vx, 0, vorn + 3, 0, () => {
    F.extrude(arch(0, 4.4, 0, 3.4, lod ? 6 : 12), 0, 0.12, stiftrot, { caps: 'f' });
    F.extrude(arch(0, 3.4, 0.01, 2.9, lod ? 6 : 12), 0.125, 0.135, nacht, EBEN);
    F.box(0, 0, 0.17, 1.7, 2.3, 0.08, HOLZ.dunkel, { skip: 'bk' });
    beide(s => F.box(s * (vw / 2 - 0.33), 0, 0.06, 0.7, 3.8, 0.16, stiftrot, { skip: 'btk' }));
  });
}));

// ==== Stadtkirche Lörrach =================================================================================================================
const quaderstein = mix(STEIN.rotsand, STEIN.hellsand, 0.3);
const dachdunkel = mix(DECKE.pech, P.ink, 0.3);

export const stadtkircheLoerrach = davorFrei(teil(25, 16.8, 33, b => {
  const { F, G, lod } = b;
  // Rechts der weiße Turm mit seinen Eckquadern
  const [tx, tz, r, h] = [6.9, -6.2, 3.7, 22.8];
  F.box(tx, 0, tz, 2 * r, h, 2 * r, weiss, { skip: 'tb' });
  const m = lod ? 8 : 19;
  for (const [s, q] of [[-1, 1], [1, 1], [1, -1]]) for (let i = 0; i < m; i++) {
    const [a, c] = i % 2 ? [1.2, 0.72] : [0.72, 1.2];
    F.box(tx + s * (r + 0.05 - a / 2), i * h / m, tz + q * (r + 0.05 - c / 2), a, h / m - 0.05, c, quaderstein, { skip: lod ? 'tb' : '', bottom: !lod });
  }
  for (let i = 0; i < 4; i++) if (i !== 2) b.at(tx, 0, tz, i * PI / 2, () => b.at(0, 0, r, 0, () => {
    for (const [y, w, hoch] of [[16.4, 1.5, 4], [10.6, 0.8, 1.5], [7.4, 0.8, 1.5], [4.4, 0.7, 1.1]]) {
      F.extrude(arch(0, w + 0.5, y - 0.2, hoch + 0.45, lod ? 5 : 10), 0, 0.08, quaderstein, { caps: 'f' });
      F.extrude(arch(0, w, y, hoch, lod ? 5 : 10), 0.085, 0.095, nacht, EBEN);
      if (!lod && w > 1) for (let k = 0; k < 6; k++) F.box(0, y + 0.3 + k * 0.52, 0.12, w, 0.08, 0.1, HOLZ.grau, { skip: 'kb' });
    }
    // Das Zifferblatt ist dunkel, Ziffern und Zeiger sind golden
    G.disc(0, 14.2, 0.03, 1.1, P.ink, { seg: lod ? 10 : 20 });
    if (!lod) for (let k = 0; k < 12; k++) { const a = k * PI / 6; F.box(Math.sin(a) * 0.86, 14.13 + cos(a) * 0.86, 0.05, 0.12, 0.14, 0.05, P.gold, { skip: 'k', bottom: true }); }
    F.rod([0, 14.2, 0.07], [0.42, 14.5, 0.07], 0.05, P.gold, { seg: 4, caps: true });
    F.rod([0, 14.2, 0.07], [-0.36, 14.8, 0.07], 0.04, P.gold, { seg: 4, caps: true });
  }));
  b.at(tx, 0, tz + r, 0, () => {
    F.extrude(arch(0, 2.5, 0, 3.3, lod ? 6 : 12), 0, 0.14, quaderstein, { caps: 'f' });
    F.extrude(arch(0, 1.7, 0.01, 2.8, lod ? 6 : 12), 0.145, 0.155, HOLZ.dunkel, EBEN);
  });
  // Das Dach lädt weit aus und schwingt sich dann steil nach oben
  const eck = q => rrect(2 * q, 2 * q, 0.02, 1, tx, tz);
  F.box(tx, h - 0.5, tz, 2 * r + 0.5, 0.5, 2 * r + 0.5, HOLZ.eiche, { bottom: true, skip: 't' });
  b.dach(() => loft(F, [[eck(r + 1.2), h - 0.05], [eck(r - 0.3), h + 1.9], [eck(2), h + 5.2], [eck(0.05), h + 8.6]], dachdunkel, { bottom: true, top: false }));
  F.ball(tx, h + 8.8, tz, 0.3, P.gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.cyl(tx, h + 9, tz, 0.05, 0.04, 1.3, P.darkMetal, { seg: 4 });
  // Links, ein Stück zurück, das Schiff mit seinem schlichten Giebel
  const [nx, nw, nz] = [-4.3, 15.2, -5.2];
  const schiff = mix(weiss, FASSADE.kalk, 0.35);
  F.box(nx, 0, nz - 5.4, nw, 8.4, 10.8, schiff, { skip: 'tb' });
  b.gable(nx, 8.35, nz - 5.4, nw, 10.8, 6.2, biber, { axis: 'z', oe: 0.5, og: 0.24, giebel: schiff });
  b.at(nx, 0, nz, 0, () => {
    F.box(0, 8.2, 0.05, nw + 0.1, 0.3, 0.16, quaderstein, { bottom: true, skip: 'k' });
    for (const u of [-4.6, 0, 4.2]) { F.box(u, 0, 0.05, 1.7, 2.7, 0.14, quaderstein, { skip: 'bk' }); F.box(u, 0, 0.1, 1.2, 2.35, 0.1, u ? HOLZ.grau : HOLZ.dunkel, { skip: 'bk' }); }
    b.win(-2.4, 1.1, 1.2, 1.4, { frame: quaderstein, cross: 2 });
    b.win(0, 10.4, 0.9, 1.3, { frame: quaderstein, cross: 1, arch: true, sill: false });
  });
  b.at(nx - nw / 2, 0, nz - 5.4, -PI / 2, () => { for (const u of [-3, 0, 3]) b.win(u, 2.8, 1.3, 3.8, { frame: quaderstein, cross: 2, arch: true, sill: false }); });
}));

// Fünf Bauwerke aus Hessen nach ihren Fotos (#680, Runde 11): der Weiße Turm in Bad Homburg, das Isenburger Schloss in Offenbach, das
// Schloss in Wächtersbach, die Bergkirche in Niedergründau und das Kloster in Schlüchtern. Bis zum 2.1.2027 standen dort Türme, Lauben und
// Giebelhäuser aus dem Baukasten. Wappen und Schriftzüge fehlen mit Absicht. Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt
// wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BRUCHSTEIN, RINDE } from '../../curve.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { krueppelwalm } from './dorfbau.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { sprossenfenster, walmdach } from './ortsbild-tuerme.js';
import { bogen, ecksteine, golduhr, seiten } from './ortsbild-turmkirchen.js';
import { ballTree } from './parts.js';
import { acht, loft, vier } from './wahrzeichen-formen.js';

const { PI } = Math;
const beide = fn => { fn(-1); fn(1); };
/** Ein ganzes Bauwerk ein Stück verschoben, damit es in seinen Platz passt. */
export const versetzt = (x, z, bau) => b => b.at(x, 0, z, 0, () => bau(b));
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const recht = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Kreuz mit goldener Kugel auf einer Turmspitze, auf Wunsch mit Hahn. y: wo die Spitze endet. */
function kreuz(b, x, y, z, h, { kugel = 0.3, hahn = false, farbe = LACK.graphit } = {}) {
  const { F, G, lod } = b;
  F.rod([x, y - 0.3, z], [x, y + h, z], 0.05, farbe, { seg: 4 });
  G.ball(x, y + h * 0.14, z, kugel, P.gold, { ws: 7, hs: 5 });
  F.rod([x - h * 0.19, y + h * 0.58, z], [x + h * 0.19, y + h * 0.58, z], 0.05, farbe, { seg: lod ? 3 : 4 });
  if (hahn) G.extrude([[x - 0.5, y + h + 0.5], [x - 0.3, y + h + 0.08], [x + 0.18, y + h], [x + 0.4, y + h + 0.42], [x + 0.5, y + h + 0.62], [x + 0.2, y + h + 0.66], [x, y + h + 0.3], [x - 0.28, y + h + 0.62]], z - 0.03, z + 0.03, P.gold);
}
/** Ein Feld Rundbogenfries um x: zwei Konsolen der Breite fuss, dazwischen ein Bogen. Vorn endet es bei z1. */
function friesfeld(b, x, w, y0, y1, fuss, z0, z1, farbe) {
  const [l, r, ...rund] = arch(x, w - 2 * fuss, y0, (y1 - y0) * 0.72, b.lod ? 2 : 5);
  b.F.extrude([[x - w / 2, y0], l, ...rund.reverse(), r, [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]], z0, z1, farbe, { caps: 'f' });
}
/** Gaube mit kleinem Giebel. y ist ihr Fuß, z ihre Stirn. teile: wie viele Fenster nebeneinander. */
function gaube(b, x, y, z, w, h, { wand, dach, rahmen, giebel = wand, teile = 1, tief = 2, steil = 0.42 }) {
  const { F } = b;
  F.box(x, y, z - tief / 2, w, h, tief, wand, { skip: 'kb' });
  const spitze = y + h + w * steil;
  b.dach(() => F.extrude([[x - w / 2 - 0.16, y + h - 0.06], [x + w / 2 + 0.16, y + h - 0.06], [x, spitze]], z - tief, z + 0.05, dach));
  F.extrude([[x - w / 2 - 0.1, y + h - 0.02], [x + w / 2 + 0.1, y + h - 0.02], [x, spitze - 0.06]], z + 0.07, z + 0.12, giebel, { caps: 'f' });
  const n = (w - 0.24) / teile;
  b.at(0, 0, z, 0, () => { for (let i = 0; i < teile; i++) sprossenfenster(b, x + (i - (teile - 1) / 2) * n, y + 0.16, n - 0.22, h - 0.3, rahmen, { teile: 2, quer: [0.5], rand: 0.06 }); });
}
/** Fenster mit Gewände aus Sandstein und weißen Flügeln, auf Wunsch mit zwei offenen Läden. */
function steinfenster(b, x, y, w, h, gewaende, { laden, fluegel = FASSADE.weiss, rand = 0.17, quer = [0.34, 0.67], teile = 2 } = {}) {
  b.F.box(x, y - rand, 0.02, w + 2 * rand, h + 2 * rand, 0.06, gewaende, { skip: 'k', bottom: true });
  sprossenfenster(b, x, y, w - 0.1, h - 0.1, fluegel, { teile, quer, rand: 0.05 });
  if (laden != null) beide(s => b.F.box(x + s * (w * 0.75 + rand + 0.03), y - 0.05, 0.04, w * 0.5, h + 0.1, 0.08, laden, { skip: 'k', bottom: true }));
}

// ==== Weißer Turm, Bad Homburg ============================================================================================================
const turmweiss = mix(FASSADE.weiss, P.tuenche[0], 0.45);
const homrot = mix(HOLZ.falun, DECKE.rot, 0.45);
const homsand = mix(STEIN.rotsand, HOLZ.falun, 0.45);
const homgelb = mix(PUTZ.land[1], FASSADE.sand, 0.45);
const homschiefer = mix(DECKE.schiefer, DECKE.pech, 0.35);
const homladen = mix(HOLZ.gruen, FASSADE.anthrazit, 0.4);
const homhof = mix(FASSADE.sand, STEIN.hellsand, 0.35);

export const weisserTurmHomburg = Object.assign(davorFrei(teil(46.2, 18.6, 46, versetzt(-0.25, 0.2, b => {
  const { F, G, lod } = b;
  F.box(0, 0, -9.3, 45.6, 0.1, 18, homhof, { skip: 'b' });
  // ---- Das Schloss: zwei Flügel im Winkel, dazwischen ein Stufengiebel mit roter Abdeckung
  const [l0, l1, lf, zb, H] = [1, 14, -11.2, -18.3, 7];
  const [r0, r1, rf] = [14, 22.8, -4.6];
  F.box((l0 + l1) / 2, 0, (lf + zb) / 2, l1 - l0, H, lf - zb, homgelb, { skip: 'tbr' });
  b.at(l0, 0, (lf + zb) / 2, -PI / 2, () => F.extrude([[(zb - lf) / 2, H - 0.1], [(lf - zb) / 2, H - 0.1], [0, 11.5]], -0.3, 0, homgelb, { caps: 'f' }));
  langdach(b, l0 - 0.25, l1, (lf + zb) / 2, (lf - zb) / 2, H, 11.6, homschiefer, 0.45);
  F.box((r0 + r1) / 2, 0, (rf + zb) / 2, r1 - r0, H, rf - zb, homgelb, { skip: 'tb' });
  b.at((r0 + r1) / 2, 0, (rf + zb) / 2, PI / 2, () => walmdach(b, [(zb - rf) / 2, (rf - zb) / 2, -(r1 - r0) / 2, (r1 - r0) / 2], H, 12.2, homschiefer, { ueber: 0.5 }));
  const gm = (lf + zb) / 2;
  for (let i = 0; i < 5; i++) {
    const [u, h] = [(lf - zb) / 2 + 0.3 - i * 0.78, 8 + i * 1.02];
    F.box(l1 - 0.1, H - 0.5, gm, 0.5, h - H + 0.5, 2 * u, homgelb, { skip: 'b' });
    beide(s => F.box(l1 - 0.1, h - 0.01, gm + s * (u - 0.39), 0.62, 0.2, 0.86, homrot, { bottom: true }));
  }
  F.box(l1 - 1.9, 10.2, gm, 1.3, 3.1, 0.9, homschiefer, { skip: 'b' });
  // Unter der Traufe rotbraune Balkenköpfe
  const traufe = (x0, x1) => {
    F.box((x0 + x1) / 2, H - 0.62, 0.14, x1 - x0, 0.2, 0.28, homrot, { skip: 'k', bottom: true });
    if (!lod) for (let u = x0 + 0.4; u < x1; u += 0.8) F.box(u, H - 0.84, 0.12, 0.2, 0.24, 0.24, homrot, { skip: 'kt', bottom: true });
  };
  const achsen = (liste, tuer) => { for (const u of liste) { steinfenster(b, u, 4.5, 1, 1.6, homrot, { laden: homladen }); if (u !== tuer) steinfenster(b, u, 1.25, 1, 1.65, homrot, { laden: homladen }); } };
  b.at(0, 0, lf, 0, () => {
    achsen([2.6, 5.4, 8.2, 11], 5.4);
    traufe(l0, l1);
    // Tür mit Gewände und Gebälk aus rotem Sandstein
    F.box(5.4, 0, 0.1, 2.1, 3.1, 0.2, homsand, { skip: 'kb' });
    F.box(5.4, 3.1, 0.18, 2.5, 0.24, 0.42, homsand, { skip: 'k', bottom: true });
    F.rect(5.4, 0.1, 0.22, 1.25, 2.5, mix(HOLZ.dunkel, P.ink, 0.25));
  });
  b.at(0, 0, rf, 0, () => { achsen([15.7, 18.4, 21.1]); traufe(r0, r1); });
  b.at(r0, 0, 0, -PI / 2, () => { achsen([-8.9, -6.2]); traufe(-11, rf); });
  const klein = { wand: homschiefer, dach: homschiefer, rahmen: FASSADE.weiss };
  for (const u of [3.4, 6.6, 9.8]) { gaube(b, u, H + 0.65, lf - 0.25, 1.1, 1.2, klein); if (!lod) gaube(b, u - 0.5, H + 2.5, lf - 1.75, 0.66, 0.66, { ...klein, tief: 1.2 }); }
  for (const u of [16.7, 20.1]) gaube(b, u, H + 0.75, rf - 0.35, 1.15, 1.25, klein);
  b.at(0, 0, 0, -PI / 2, () => { for (const u of [-11.4, -7.9]) gaube(b, u, H + 0.75, -r0 - 0.35, 1.15, 1.25, klein); });
  // ---- Der Turm: runder weißer Schaft, Wehrgang auf Bogenfries, darauf ein schlanker zweiter Turm
  const seg = lod ? 16 : 36;
  b.at(-9.6, 0, -8.7, 0, () => {
    const um = (r, a, fn) => b.at(0, 0, 0, a, () => b.at(0, 0, r, 0, fn));
    F.lathe(0, 0, 0, [[4.95, 0], [4.95, 0.35], [4.6, 0.5]], STEIN.bruch, { seg, top: false });
    F.lathe(0, 0, 0, [[4.72, 0.1], [4.5, 7], [4.25, 25.2]], turmweiss, { seg, top: false });
    const fries = (r, n, y0, y1, aus) => {
      if (lod) { F.lathe(0, 0, 0, [[r, y0], [r + aus * 0.5, y0 + 0.1], [r + aus, y1]], mix(homrot, turmweiss, 0.35), { seg, top: false, bottom: true }); return; }
      const w = 2 * (r + aus) * Math.tan(PI / n);
      for (let i = 0; i < n; i++) b.at(0, 0, 0, i * 2 * PI / n, () => friesfeld(b, 0, w, y0, y1, w * 0.15, r - 0.25, r + aus, homrot));
    };
    fries(4.25, 30, 24.7, 26.2, 0.32);
    F.lathe(0, 0, 0, [[4.62, 26.15], [4.68, 26.3], [4.68, 26.75], [4.6, 26.85]], homrot, { seg, top: false, bottom: true });
    F.lathe(0, 0, 0, [[4.6, 26.8], [4.6, 29.3]], turmweiss, { seg });
    const n = 14;
    for (let i = 0; i < n; i++) um(4.38, i * 2 * PI / n, () => {
      F.box(0, 29.2, 0, 1.2, 1.5, 0.46, turmweiss, { skip: 'b' });
      F.box(0, 30.68, 0, 1.32, 0.2, 0.6, homrot, { bottom: true });
      if (lod) return;
      beide(s => F.box(s * 0.63, 29.45, 0.01, 0.1, 1.24, 0.54, homrot, { skip: 'tb' }));
      b.at(0, 0, 0, 0, () => F.box(0.98, 29.27, 0, 0.84, 0.18, 0.56, homrot, { skip: 'b' }));
    });
    const luke = (y, w, h) => { F.box(0, y - 0.16, -0.1, w + 0.32, h + 0.32, 0.36, homrot, { skip: 'k', bottom: true }); F.rect(0, y, 0.1, w, h, P.ink); };
    for (let i = 0; i < 8; i++) um(4.6, 0.2 + i * PI / 4, () => luke(27.65, 0.62, 0.7));
    for (const [a, y] of [[0.75, 17.5], [-0.9, 12.5]]) um(4.36, a, () => luke(y, 0.55, 1.05));
    F.lathe(0, 0, 0, [[2.52, 29.2], [2.5, 37.3]], turmweiss, { seg, top: false });
    fries(2.5, 20, 36.3, 37.3, 0.2);
    F.lathe(0, 0, 0, [[2.72, 37.25], [2.78, 37.35], [2.78, 37.65], [2.7, 37.7]], homrot, { seg, top: false, bottom: true });
    for (let i = 0; i < 4; i++) um(2.5, -0.35 + i * PI / 2, () => luke(34.2, 0.5, 0.95));
    um(2.48, 0.3, () => { F.box(0, 32.3, -0.05, 0.95, 1, 0.3, turmweiss, { skip: 'k', bottom: true }); b.at(0, 0, 0.1, 0, () => sprossenfenster(b, 0, 32.4, 0.62, 0.78, FASSADE.weiss, { rand: 0.08, tiefe: 0.14 })); });
    // Oberstes Geschoss in Fachwerk mit roten Pfosten
    F.lathe(0, 0, 0, [[2.64, 37.6], [2.64, 39.6]], turmweiss, { seg, top: false });
    for (let i = 0; i < 16; i++) um(2.62, i * PI / 8, () => { F.box(0, 37.65, 0, 0.17, 1.95, 0.16, homrot, { skip: 'tbk' }); b.at(0, 0, 0, 0, () => { if (i % 2 === 0) F.rect(0.5, 38.75, 0.06, 0.42, 0.6, P.ink); }); });
    F.lathe(0, 0, 0, [[2.66, 39.3], [2.84, 39.42], [2.84, 39.68]], homrot, { seg, top: false, bottom: true });
    const haube = [[2.98, 39.6], [2.92, 39.75], [2.78, 40.6], [2.25, 41.6], [1.3, 42.35], [0.3, 42.75]];
    F.kuppel(0, 0, 0, haube, homschiefer, { seg, bottom: true });
    if (!lod) for (let i = 0; i < 12; i++) { const [s, c] = [Math.sin(i * PI / 6), Math.cos(i * PI / 6)]; for (let k = 1; k < 5; k++) F.rod([s * (haube[k][0] + 0.02), haube[k][1], c * (haube[k][0] + 0.02)], [s * (haube[k + 1][0] + 0.02), haube[k + 1][1], c * (haube[k + 1][0] + 0.02)], 0.045, DECKE.blech, { seg: 3, caps: false }); }
    F.cyl(0, 42.5, 0, 0.14, 0.08, 0.9, DECKE.blech, { seg: 6 });
    G.ball(0, 43.55, 0, 0.34, P.gold, { ws: lod ? 7 : 10, hs: lod ? 5 : 7 });
    F.rod([0, 43.7, 0], [0, 45.7, 0], 0.04, LACK.graphit, { seg: 4 });
    G.extrude([[-1.1, 44.75], [-0.1, 44.75], [-0.1, 45.35], [-1.1, 45.35]], -0.03, 0.03, P.gold);
    F.rod([0, 45.2, 0], [0.9, 45.4, 0], 0.035, LACK.graphit, { seg: 4 });
    // Am Fuß das dunkelrote Ritterrelief, hier nur als glatte Tafel mit Rahmen, und links die Treppe zum Eingang
    um(4.55, 0.42, () => {
      F.box(0, 0.1, -0.1, 1.95, 2.3, 0.5, turmweiss, { skip: 'kb' });
      F.box(0, 2.4, -0.05, 2.1, 0.2, 0.7, homsand, { skip: 'k', bottom: true });
      F.extrude(arch(0, 1.9, 2.6, 3.3, lod ? 4 : 8), -0.3, 0.22, mix(homsand, HOLZ.ochsenblut, 0.5), { caps: 'f' });
      F.extrude(arch(0, 1.4, 2.8, 2.85, lod ? 4 : 8), 0.25, 0.26, mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.45), EBEN);
    });
    const stufen = lod ? 5 : 11;
    for (let i = 0; i < stufen; i++) F.box(-5.2, 0, 3.6 - i * 5.2 / stufen - 3, 1.7, (i + 1) * 3.4 / stufen, 6 - i * 5.2 / stufen, homsand, { skip: 'bk' });
    F.rod([-5.95, 1.2, 3.5], [-5.95, 4.3, -1.4], 0.045, LACK.graphit, { seg: 5 });
    if (!lod) for (let i = 0; i < 6; i++) F.rod([-5.95, 0.3 + i * 0.6, 3.4 - i * 0.95], [-5.95, 1.25 + i * 0.6, 3.4 - i * 0.95], 0.03, LACK.graphit, { seg: 4 });
  });
  // Achteckiger Brunnen mit flachem Blechdach
  b.at(-0.4, 0, -3.9, 0, () => {
    loft(F, [[acht(1.75, 0, 0), 0], [acht(1.75, 0, 0), 0.25]], homsand);
    loft(F, [[acht(1.5, 0, 0), 0.2], [acht(1.5, 0, 0), 1.25]], homsand, { top: false });
    b.dach(() => loft(F, [[acht(1.78, 0, 0), 1.2], [acht(1.78, 0, 0), 1.32], [acht(0.3, 0, 0), 1.72]], DECKE.zinn, { bottom: true }));
  });
  // Geköpfte Platanen im Hof, links eine niedrige Mauer vor dem Park
  for (const [x, z, r, h] of [[-3.2, -1.9, 1.5, 5.2], [5.6, -3.4, 1.6, 5.6], [10.6, -3, 1.6, 5.4], [-17.6, -4.4, 1.7, 5.8]]) ballTree(b, x, 0.08, z, r, h);
  b.mauerwerk([STEIN.bruch], () => F.box(-18.95, 0, -16.6, 7.5, 1.1, 0.5, STEIN.bruch, { skip: 'b' }), BRUCHSTEIN);
  for (const [x, r] of [[-21.4, 1.3], [-19.2, 1.5], [-16.9, 1.2]]) busch(b, x, r * 0.6, -18.5 + r, r);
}))), { laub: true });

// ==== Isenburger Schloss, Offenbach =======================================================================================================
const offrot = mix(mix(DECKE.rot, DECKE.hellrot, 0.45), FASSADE.rosenstein, 0.18);
const offsand = mix(mix(FASSADE.ziegelrot, STEIN.rotsand, 0.35), STEIN.bruch, 0.3);
const offdunkel = mix(offsand, HOLZ.teer, 0.35);
const offschiefer = mix(mix(DECKE.schiefer, DECKE.schieferhell, 0.3), DECKE.pech, 0.45);
const offweiss = mix(FASSADE.weiss, FASSADE.nebel, 0.4);

export const isenburgerSchlossOffenbach = davorFrei(teil(46.8, 18.6, 31.5, versetzt(0.05, 0.08, b => {
  const { F, lod } = b;
  const [zg, zw, zb] = [-3.5, -6.9, -18.4]; // Front der Lauben, Wand dahinter, Rückseite
  const [x0, x1] = [-22.9, 20.4];
  const [feld, g0] = [3.81, -10.9]; // Breite eines Bogens, erster Pfeiler
  const g1 = 17.6;
  const H = 16.5;
  const nah = mix(offrot, offdunkel, 0.3); // unter den Lauben liegt Schatten
  F.box(0, 0, -9.3, 46.4, 0.12, 18.4, mix(STEIN.granit, FASSADE.kalk, 0.5), { skip: 'b' });
  F.box((x0 + x1) / 2, 0, (zw + zb) / 2, x1 - x0, H, zw - zb, offrot, { skip: 'tb' });
  F.box((g0 + g1) / 2, 0.1, zw + 0.05, g1 - g0, 13.3, 0.1, nah, { skip: 'kb' });
  // Mansarddach aus Schiefer
  b.dach(() => loft(F, [[recht(x0 - 0.45, x1 + 0.3, zb - 0.3, zw + 0.5), H - 0.05], [recht(x0 - 0.4, x1 + 0.3, zb - 0.3, zw + 0.45), H + 0.12], [recht(x0 + 1.5, x1 - 0.6, zb + 1.3, zw - 1.3), 19.4]], offschiefer, { smooth: 2, bottom: true, top: false }));
  F.box((x0 + x1) / 2 + 0.45, 19.3, (zw + zb) / 2, x1 - x0 - 1.9, 0.2, zw - zb - 2.4, offdunkel, { bottom: true });
  walmdach(b, [x0 + 1.5, x1 - 0.6, zb + 1.3, zw - 1.3], 19.5, 21.6, offschiefer, { ueber: 0.25 });
  // ---- Erdgeschoss: Bögen auf Pfeilern, davor flache Pilaster
  const n = 7;
  F.box((g0 + g1) / 2, 0.1, (zg + zw) / 2, g1 - g0, 0.95, zg - zw - 0.5, offsand, { skip: 'kb' });
  for (let i = 0; i <= n; i++) {
    const [a, c] = [g0 + i * feld, i < n ? g0 + (i + 1) * feld : g1 + 0.35];
    const [l, r, ...rund] = arch((a + c) / 2, c - a - 0.95, 0, 5.55, lod ? 5 : 12);
    F.extrude([[a, 0], l, ...rund.reverse(), r, [c, 0], [c, 6.1], [a, 6.1]], zg - 0.75, zg, offsand);
    if (i < n && !lod) {
      // Bogenstirn und Zwickel
      const [aussen, [l2, r2, ...innen]] = [arch((a + c) / 2, c - a - 0.5, 3.4, 2.4, 12), arch((a + c) / 2, c - a - 0.95, 3.4, 2.15, 12)];
      F.extrude([aussen[0], l2, ...innen.reverse(), r2, ...aussen.slice(1)], zg, zg + 0.06, mix(offsand, STEIN.kalk, 0.2), { caps: 'f' });
      F.box((a + c) / 2, 5.3, zg + 0.08, 0.34, 0.66, 0.2, offsand, { skip: 'k', bottom: true });
    }
    F.box(a, 0, zg + 0.14, 0.94, 1.35, 0.36, offsand, { skip: 'kb' });
    F.box(a, 1.35, zg + 0.1, 0.66, 4.3, 0.26, offsand, { skip: 'kb' });
    F.box(a, 5.5, zg + 0.16, 0.9, 0.55, 0.4, offdunkel, { skip: 'k', bottom: true });
    if (!lod) { for (const u of [-0.2, 0, 0.2]) F.box(a + u, 1.5, zg + 0.24, 0.07, 3.85, 0.06, offdunkel, { skip: 'kb' }); F.box(a, 0.3, zg + 0.34, 0.5, 0.72, 0.08, offdunkel, { skip: 'k', bottom: true }); }
    // Zwischen den Pfeilern steht ein Geländer aus Eisen auf der Brüstung
    if (i < n && i !== 0) { F.box((a + c) / 2, 1.9, zg - 0.4, c - a - 0.95, 0.06, 0.06, LACK.graphit, { bottom: true }); if (!lod) for (let k = 0; k < 8; k++) F.rod([a + 0.7 + k * 0.345, 1, zg - 0.4], [a + 0.7 + k * 0.345, 1.9, zg - 0.4], 0.025, LACK.graphit, { seg: 3, caps: false }); }
  }
  // ---- Zwei Lauben übereinander: unten Hermen, oben Säulen. Die Felder der Brüstungen bleiben glatt, im Original sitzen dort Wappen
  const laube = (y, brust, offen) => {
    F.box((g0 + g1) / 2, y - 0.25, (zg + zw) / 2 + 0.15, g1 - g0 + 0.7, 0.45, zg - zw + 0.3, offsand, { bottom: true });
    F.box((g0 + g1) / 2, y + 0.12, zg + 0.2, g1 - g0 + 0.7, 0.16, 0.5, offdunkel, { bottom: true });
    F.box((g0 + g1) / 2, y + 0.2, zg - 0.12, g1 - g0 + 0.5, brust - 0.3, 0.3, offsand, { skip: 'b' });
    F.box((g0 + g1) / 2, y + brust - 0.14, zg - 0.08, g1 - g0 + 0.6, 0.16, 0.5, offdunkel, { bottom: true });
    for (let i = 0; i <= n; i++) {
      const a = g0 + i * feld;
      F.box(a, y + 0.24, zg + 0.1, 0.52, brust - 0.36, 0.16, mix(offsand, STEIN.kalk, 0.15), { skip: 'kb' });
      if (!lod && i < n) for (const u of [0.28, 0.72]) {
        F.box(a + u * feld, y + 0.34, zg + 0.05, 1.42, brust - 0.62, 0.05, mix(offsand, STEIN.kalk, 0.22), { skip: 'k', bottom: true });
        F.rect(a + u * feld, y + 0.44, zg + 0.1, 1.18, brust - 0.82, offsand);
      }
      const [yu, yo] = [y + brust, y + brust + offen];
      if (y < 9) { // Herme: nach unten schmaler Pfeiler, darüber Schultern und Kopf
        F.frust(a, yu, zg - 0.1, 0.3, 0.28, 0.56, 0.4, offen * 0.56, offsand, { skip: 'b' });
        F.frust(a, yu + offen * 0.56, zg - 0.1, 0.62, 0.42, 0.34, 0.3, offen * 0.16, offsand, { bottom: true });
        F.ball(a, yu + offen * 0.8, zg - 0.06, 0.19, offsand, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
        F.box(a, yo - 0.22, zg - 0.08, 0.66, 0.24, 0.52, offdunkel, { bottom: true });
      } else {
        F.cyl(a, yu, zg - 0.1, 0.19, 0.16, offen - 0.2, mix(offsand, STEIN.kalk, 0.12), { seg: lod ? 6 : 10 });
        F.box(a, yu, zg - 0.1, 0.5, 0.14, 0.44, offdunkel, { skip: 'b' });
        F.box(a, yo - 0.24, zg - 0.1, 0.5, 0.24, 0.44, offdunkel, { bottom: true });
      }
    }
  };
  laube(6.3, 1.4, 2.05);
  laube(10.2, 1.25, 1.95);
  // Flaches Blechdach über der oberen Laube
  b.at(0, 0, 0, PI / 2, () => b.dach(() => F.extrude([[-zg - 0.55, 13.3], [-zw + 0.1, 13.75], [-zw + 0.1, 13.4], [-zg - 0.55, 13.12]], g0 - 0.3, g1 + 0.3, DECKE.zinn)));
  // ---- Fenster und Türen unter den Lauben
  b.at(0, 0, zw + 0.1, 0, () => {
    const holz = mix(HOLZ.honig, HOLZ.braun, 0.4);
    for (let i = 0; i < n; i++) {
      const m = g0 + (i + 0.5) * feld;
      for (const [y, h] of [[1.9, 2.3], [7.5, 1.9], [11.25, 1.6]]) {
        if (y < 2 && i === 0) { F.box(m, 1.05, 0.05, 1.7, 2.9, 0.1, offsand, { skip: 'kb' }); F.rect(m, 1.05, 0.12, 1.2, 2.5, holz); } else if (y < 2 && i === 3) F.extrude(arch(m, 1.5, 1.05, 3.1, lod ? 4 : 8), 0, 0.06, offsand, { caps: 'f' });
        else if ((i + Math.round(y)) % 3 === 0) steinfenster(b, m, y, 1, h, offsand, { fluegel: offweiss });
        else beide(s => steinfenster(b, m + s * 0.58, y, 0.82, h, offsand, { fluegel: offweiss, rand: 0.13 }));
      }
    }
  });
  // ---- Oberstes Geschoss: zwölf Fenster zwischen Pilastern
  b.at(0, 0, zw, 0, () => {
    F.box((g0 + g1) / 2, 13.72, 0.06, g1 - g0, 0.14, 0.12, offsand, { skip: 'k', bottom: true });
    F.box((x0 + x1) / 2, H - 0.34, 0.14, x1 - x0, 0.3, 0.28, offsand, { skip: 'k', bottom: true });
    for (let i = 0; i <= 12; i++) {
      const u = -9.45 + i * 2.19;
      for (const d of lod ? [0] : [-0.3, 0.3]) { F.box(u + d, 13.9, 0.05, 0.26, 2.3, 0.1, offsand, { skip: 'kb' }); if (!lod) F.box(u + d, 13.86, 0.08, 0.36, 0.3, 0.16, offsand, { skip: 'k', bottom: true }); }
      if (i < 12) steinfenster(b, u + 1.095, 14.15, 0.78, 1.6, offsand, { fluegel: offweiss, rand: 0.14 });
    }
    // Links außen die glatte Wand des Seitenteils
    for (const u of [-20.9, -18.4]) steinfenster(b, u, 14.3, 1, 1.45, offsand, { fluegel: offweiss });
    steinfenster(b, -19.8, 7, 0.95, 1.35, offsand, { fluegel: offweiss });
    F.rod([-21.9, 0.1, 0.14], [-21.9, H - 0.3, 0.14], 0.07, FASSADE.blech, { seg: 5 });
  });
  // ---- Gauben in zwei Reihen
  const klein = { wand: offsand, dach: offschiefer, rahmen: offweiss };
  for (const u of [-7.4, -0.5, 6.6, 13.3]) gaube(b, u, 17.35, zw - 0.25, 1.05, 1.35, { ...klein, steil: 0.34 });
  for (const u of [-20.4, -18.2]) gaube(b, u, 17.35, zw - 0.25, 1, 1.3, { ...klein, steil: 0.3 });
  for (const u of [-3.8, 2.9, 9.6]) gaube(b, u, 19.95, zw - 1.75, 0.8, 0.75, { ...klein, tief: 1.4, steil: 0.5 });
  // ---- Achteckige Treppentürme mit welscher Haube und Laterne
  const turm = (tx, tz, r, s) => b.at(tx, 0, tz, 0, () => {
    const ring = (q, y) => [acht(q, 0, 0), y];
    loft(F, [ring(r, 0), ring(r, 22)], offrot, { top: false });
    loft(F, [ring(r + 0.1, 0), ring(r + 0.1, 0.7)], offsand);
    for (const y of [18, 21.7]) loft(F, [ring(r + 0.14, y), ring(r + 0.14, y + 0.24)], offdunkel, { bottom: true });
    b.dach(() => loft(F, [ring(r + 0.42, 21.95), ring(r + 0.36, 22.12), ring(r + 0.06, 22.7), ring(r - 0.04, 23.7), ring(r * 0.86, 24.8), ring(r * 0.6, 25.7), ring(1.25, 26.2)], offschiefer, { smooth: 2, bottom: true }));
    loft(F, [ring(1.28, 26.1), ring(1.28, 26.32)], offdunkel, { bottom: true });
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4; F.box(1.12 * Math.sin(a), 26.3, 1.12 * Math.cos(a), 0.2, 1.25, 0.2, offdunkel, { skip: 'tb' }); }
    b.dach(() => loft(F, [ring(1.55, 27.5), ring(1.48, 27.65), ring(1.22, 28.2), ring(0.7, 28.9), ring(0.22, 29.4), ring(0.06, 30.4)], offschiefer, { smooth: 2, bottom: true }));
    F.ball(0, 30.5, 0, 0.24, LACK.graphit, { ws: 7, hs: 5 });
    F.rod([0, 30.6, 0], [0, 31.4, 0], 0.04, LACK.graphit, { seg: 4 });
    const seite = (i, fn) => b.at(0, 0, 0, i * PI / 4, () => b.at(0, 0, r, 0, fn));
    const fenster = (y, h = 1.4) => {
      steinfenster(b, 0, y, 0.85, h, offsand, { fluegel: offweiss });
      F.box(0, y - 0.32, 0.1, 1.5, 0.16, 0.2, offdunkel, { skip: 'k', bottom: true });
      F.box(0, y + h + 0.24, 0.12, 1.5, 0.14, 0.24, offdunkel, { skip: 'k', bottom: true });
      F.extrude([[-0.72, y + h + 0.37], [0.72, y + h + 0.37], [0, y + h + 0.78]], 0, 0.18, offsand, { caps: 'f' });
    };
    seite(0, () => { fenster(19.6); if (s < 0) { fenster(4.9); fenster(8.5); } else { fenster(14.6); fenster(11.2); } });
    seite(-s, () => { for (const y of [15.6, 12.1, 8.6, 5.1]) fenster(y, 1.25); });
    seite(s, () => { fenster(s < 0 ? 12.2 : 15.4, 1.7); if (s < 0) fenster(18.9, 1.3); });
    // Portal mit Pilastern, Inschriftfeld ohne Text und Dreiecksgiebel
    seite(s < 0 ? 1 : 0, () => {
      beide(t => F.box(t * 0.95, 0, 0.14, 0.34, 2.9, 0.28, offsand, { skip: 'kb' }));
      F.extrude(arch(0, 1.56, 0, 2.5, lod ? 5 : 10), 0, 0.1, offsand, { caps: 'f' });
      F.extrude(arch(0, 1.16, 0, 2.28, lod ? 5 : 10), 0.12, 0.13, mix(HOLZ.braun, HOLZ.dunkel, 0.5), EBEN);
      F.box(0, 2.85, 0.16, 2.3, 0.66, 0.32, offsand, { skip: 'k', bottom: true });
      F.box(0, 3.5, 0.2, 2.56, 0.16, 0.48, offdunkel, { skip: 'k', bottom: true });
      F.extrude([[-1.24, 3.66], [1.24, 3.66], [0, 4.25]], 0, 0.3, offsand, { caps: 'f' });
    });
  });
  turm(-13.6, -4.95, 3.3, -1);
  turm(19.1, -4.95, 2.95, 1);
  // Rechts steht noch ein Stück des abgetragenen Nordflügels
  F.frust(21.7, 0, -7.6, 3.1, 4.6, 2.3, 4.2, 13.4, offrot, { skip: 'b' });
  F.box(21.6, 13.3, -7.6, 2.7, 0.3, 4.6, offdunkel, { bottom: true });
  b.at(21.75, 0, -5.42, 0, () => { for (const y of [9.6, 5.8]) { F.box(0, y - 0.15, 0.02, 1.15, 2.4, 0.16, offsand, { skip: 'k', bottom: true }); F.rect(0, y, 0.12, 0.8, 2.05, mix(offweiss, FASSADE.zink, 0.4)); } });
  // Stufen an beiden Enden der Bogenhalle
  for (let i = 0; i < 4; i++) { F.box(g0 + feld / 2, 0.1, zg - 0.85 - (i * 0.32) / 2, feld - 1, 0.24 * (i + 1) - 0.02, 1.9 - i * 0.32, mix(offsand, STEIN.granit, 0.3), { skip: 'bk' }); }
})));

// ==== Schloss Wächtersbach ================================================================================================================
const waechterputz = mix(mix(FASSADE.sandstein, FASSADE.rosenstein, 0.4), FASSADE.sand, 0.3);
const waechtersand = mix(STEIN.sandstein, STEIN.rotsand, 0.35);
const waechterrot = mix(HOLZ.ochsenblut, DECKE.dunkelrot, 0.35);
const waechterschiefer = mix(mix(DECKE.schiefer, DECKE.zinn, 0.4), DECKE.pech, 0.35);
const waechterfluegel = mix(FASSADE.nebel, FASSADE.zink, 0.25);

export const schlossWaechtersbach = Object.assign(davorFrei(teil(46, 18.6, 25, versetzt(0, 0.15, b => {
  const { F, lod } = b;
  b.organisch(() => F.box(0, 0, -9.3, 45.6, 0.14, 18, P.grass[1], { skip: 'b' }), RINDE);
  const [x0, x1, zf, zb, H] = [-12.4, 12.4, -6.2, -18.2, 12.9];
  F.box(0, 0, (zf + zb) / 2, x1 - x0, H, zf - zb, waechterputz, { skip: 'tb' });
  F.box(0, 0.1, (zf + zb) / 2, x1 - x0 + 0.14, 1.1, zf - zb + 0.14, mix(waechterputz, waechtersand, 0.45), { skip: 'b' });
  F.box(0, H - 0.4, (zf + zb) / 2, x1 - x0 + 0.4, 0.42, zf - zb + 0.4, mix(waechterputz, waechtersand, 0.3), { bottom: true });
  walmdach(b, [x0, x1, zb, zf], H, 17.7, waechterschiefer, { ueber: 0.5 });
  // ---- Fenster, abgezählt nach dem Foto: links der Regenrinne Zwillinge, rechts davon oben einzelne mit rotem Gewände
  const paar = (u, y, h, gitter) => { b.F.box(u, y - 0.15, 0.02, 2.06, h + 0.3, 0.06, waechtersand, { skip: 'k', bottom: true }); beide(s => { sprossenfenster(b, u + s * 0.5, y, 0.76, h, waechterfluegel, { teile: 1, quer: [0.5], rand: 0.06 }); if (gitter && !lod) for (const d of [-0.2, 0, 0.2]) F.rod([u + s * 0.5 + d, y, 0.2], [u + s * 0.5 + d, y + h, 0.2], 0.022, LACK.graphit, { seg: 3, caps: false }); }); };
  b.at(0, 0, zf, 0, () => {
    for (const u of [-8.9, -4.5, 0.4]) paar(u, 9.2, 1.6);
    for (const u of [4.1, 7.15, 9.6]) steinfenster(b, u, 9.1, 1.15, 1.8, mix(waechterrot, waechtersand, 0.55), { fluegel: waechterfluegel, quer: [0.5] });
    for (const u of [-8.9, -4.5, -1.8, 0.8, 4.3, 7.4]) paar(u, 5.3, 1.65);
    steinfenster(b, 9.75, 5.3, 0.76, 1.65, waechtersand, { fluegel: waechterfluegel, teile: 1, quer: [0.5], rand: 0.15 });
    for (const u of [-8.9, -4.4, 0.7]) paar(u, 2, 1.5, true);
    // Rechts unten zwei Reihen aus je drei schmalen Fenstern
    for (const u of [5.1, 8.3]) { F.box(u, 1.85, 0.02, 2.75, 1.7, 0.06, waechtersand, { skip: 'k', bottom: true }); for (const d of [-0.88, 0, 0.88]) sprossenfenster(b, u + d, 2, 0.6, 1.4, waechterfluegel, { teile: lod ? 1 : 3, quer: [], rand: 0.06 }); }
    for (const u of [-10.25, 2.5, 10.25]) F.rod([u, 0.1, 0.16], [u, H - 0.3, 0.16], 0.075, FASSADE.zink, { seg: lod ? 4 : 6 });
  });
  // ---- Gauben mit roten Rahmen und kleinen Giebeln, Kamine mit Schieferkleid, Fahnenstange
  const rot = { wand: waechterrot, dach: waechterschiefer, rahmen: FASSADE.weiss };
  const auf = y => zf - (y - H) * 6.5 / 4.9 + 0.55; // Stirn einer Gaube, deren Fuß auf der Höhe y aus dem Dach tritt
  for (const [u, n] of [[-9, 1], [-5.1, 2], [-0.1, 2], [3.7, 1], [7.1, 2]]) gaube(b, u, H + 0.35, auf(H + 0.35), n === 2 ? 2.3 : 1.35, 1.35, { ...rot, teile: n, giebel: n === 2 ? mix(waechterputz, waechterrot, 0.25) : waechterrot, tief: 2.2, steil: 0.36 });
  if (!lod) gaube(b, 1.8, H + 2, auf(H + 2), 0.85, 0.8, { ...rot, tief: 1.5, steil: 0.4 });
  for (const [u, y, h] of [[-7, 14.3, 4.1], [0.6, 16.4, 2.5]]) { F.box(u, y, -10 - (y - 14.3) * 0.9, 1, h, 0.85, mix(waechterschiefer, FASSADE.zink, 0.45), { skip: 'b' }); F.box(u, y + h, -10 - (y - 14.3) * 0.9, 1.2, 0.18, 1.05, LACK.graphit, { bottom: true }); }
  F.rod([-3.4, 17, -12.2], [-3.4, 24.6, -12.2], 0.07, HOLZ.ochsenblut, { seg: 5 });
  // ---- Runde Ecktürme unter Schieferhauben
  const seg = lod ? 16 : 32;
  for (const s of [-1, 1]) b.at(s * 13.9, 0, -7.4, 0, () => {
    const r = s < 0 ? 4 : 3.7;
    F.lathe(0, 0, 0, [[r + 0.16, 0], [r + 0.06, 1.3], [r, 1.35], [r - 0.05, 13.5]], waechterputz, { seg, top: false });
    F.lathe(0, 0, 0, [[r, 13.05], [r + 0.22, 13.4], [r + 0.26, 13.7]], mix(waechterputz, waechtersand, 0.35), { seg, top: false, bottom: true });
    F.lathe(0, 0, 0, [[r + 0.3, 13.55], [r + 0.44, 13.62], [r + 0.44, 13.76]], FASSADE.zink, { seg, top: false, bottom: true });
    F.kuppel(0, 0, 0, [[r + 0.36, 13.68], [r + 0.2, 13.95], [r - 0.1, 15.2], [r * 0.8, 16.4], [r * 0.52, 17.3], [r * 0.2, 17.95], [0.24, 18.4], [0.12, 19.6]], waechterschiefer, { seg, bottom: true });
    F.ball(0, 19.75, 0, 0.27, LACK.graphit, { ws: 8, hs: 5 });
    const um = (a, fn) => b.at(0, 0, 0, a, () => b.at(0, 0, r - 0.02, 0, fn));
    for (const a of s < 0 ? [-1.25, 0.12] : [-0.25, 1.15]) um(a, () => {
      for (const [y, h, w] of [[9.6, 1.6, s < 0 ? 2.1 : 1.3], [5.6, 1.65, 2.1], [2, 1.5, 1.2]]) {
        // Der Rahmen steckt tief in der Mauer: Sie weicht an seinen Rändern zurück
        F.box(0, y - 0.15, -0.1, w, h + 0.3, 0.34, waechtersand, { skip: 'k', bottom: true });
        for (const d of w > 2 ? [-0.5, 0.5] : [0]) b.at(0, 0, 0.05, 0, () => sprossenfenster(b, d, y, w > 2 ? 0.76 : w - 0.4, h, waechterfluegel, { teile: w > 2 ? 1 : 2, quer: [0.5], rand: 0.06, tiefe: 0.2 }));
      }
    });
    for (const a of s < 0 ? [-1.1, 0.55] : [-0.35, 1.2]) b.at(0, 0, 0, a, () => gaube(b, 0, 14, r + 0.22, 1.25, 1.35, { ...rot, tief: 2.2, steil: 0.4 }));
  });
  // ---- Schlosspark: Kiesweg, alte Bäume an beiden Seiten
  F.box(0, 0.1, -1.35, 45.4, 0.1, 1.5, mix(FASSADE.sand, STEIN.bruch, 0.35), { skip: 'b' });
  for (const [x, z, r, h] of [[20.6, -4.6, 2.2, 9.8], [-20.7, -4.6, 2, 8.8], [20.6, -14.4, 2.4, 11.2], [-20.5, -14.6, 2.3, 10.4]]) ballTree(b, x, 0.1, z, r, h);
  for (const [x, r] of [[-7, 0.75], [-5.4, 0.6], [6, 0.7], [-18, 0.8], [18.1, 0.8]]) busch(b, x, 0.1 + r * 0.5, -3.9, r);
}))), { laub: true });

// ==== Bergkirche, Niedergründau ===========================================================================================================
const gruenrot = mix(mix(STEIN.rotsand, DECKE.dunkelrot, 0.42), STEIN.bruch, 0.2);
const gruensand = mix(mix(STEIN.rotsand, STEIN.tuff, 0.35), FASSADE.ziegelrot, 0.25);
const gruengelb = mix(mix(STEIN.sandstein, STEIN.bruch, 0.55), STEIN.rotsand, 0.18);
const gruenschiefer = mix(DECKE.schiefer, DECKE.pech, 0.45);
const gruendach = mix(gruenschiefer, DECKE.zinn, 0.35);

export const bergkircheGruendau = Object.assign(davorFrei(teil(46, 18.6, 36, b => {
  const { F, lod } = b;
  b.organisch(() => F.box(0, 0, -9.3, 45.6, 0.14, 18, P.grass[1], { skip: 'b' }), RINDE);
  const [x0, x1, zf, zb, H] = [-11, 21.4, -4.6, -17.9, 10];
  const zm = (zf + zb) / 2;
  const [tx, r] = [-14.9, 3.95];
  b.mauerwerk([gruenrot, gruengelb], () => {
    F.box((x0 + x1) / 2, 2, zm, x1 - x0, H - 2, zf - zb, gruenrot, { skip: 'tb' });
    F.box(tx, 2, zm, 2 * r, 19, 2 * r, gruengelb, { skip: 'tb' });
  }, BRUCHSTEIN);
  // Sockel aus glatten Quadern, Ecken aus rotem Sandstein
  F.box((x0 + x1) / 2, 0, zm, x1 - x0 + 0.24, 2.06, zf - zb + 0.24, gruensand, { skip: 'b' });
  F.box(tx, 0, zm, 2 * r + 0.4, 2.06, 2 * r + 0.4, mix(gruengelb, gruensand, 0.4), { skip: 'b' });
  for (const x of [x0, x1]) ecksteine(b, x, zf, 2.06, H - 0.3, gruensand, x === x0 ? -1 : 1, 1);
  F.box((x0 + x1) / 2, H - 0.45, zm, x1 - x0 + 0.6, 0.5, zf - zb + 0.6, mix(HOLZ.teer, DECKE.pech, 0.5), { bottom: true });
  walmdach(b, [x0, x1, zb, zf], H + 0.05, 14.4, gruendach, { ueber: 0.6, links: 0.4 });
  // ---- Hohe Rundbogenfenster mit weißem Gitter aus Kreuzen
  const gitterfenster = u => {
    const [y, w, h] = [2.35, 1.4, 6.3];
    bogen(b, u, y, w, h, gruensand, { rand: 0.2, licht: true });
    if (lod) return;
    const weiss = FASSADE.weiss;
    const z = 0.135;
    const stab = (x, y0, br, ho) => F.box(x, y0, z - 0.02, br, ho, 0.04, weiss, { skip: 'k', bottom: true });
    stab(u, y, 0.05, h - 0.04);
    beide(s => stab(u + s * 0.35, y, 0.04, h - 0.18));
    const n = 7;
    for (let i = 1; i < n; i++) stab(u, y + i * 0.85, w - 0.02, 0.05);
    for (let i = 0; i < n - 1; i++) beide(s => { const [a, c] = [y + i * 0.85, y + (i + 1) * 0.85]; const d = 0.032; F.quad([u - s * 0.68 - d, a, z + 0.025], [u - s * 0.68 + d, a, z + 0.025], [u + s * 0.68 + d, c, z + 0.025], [u + s * 0.68 - d, c, z + 0.025], weiss); });
  };
  b.at(0, 0, zf, 0, () => {
    for (const u of [-8.4, -4.7, -1, 8, 12]) gitterfenster(u);
    // Das letzte Fenster ist mit Backstein vermauert
    bogen(b, 16.9, 2.35, 1.9, 6.3, gruensand, { rand: 0.24, farbe: mix(mix(BACKSTEINE.backstein[1], gruenrot, 0.35), STEIN.bruch, 0.15) });
    // ---- Portal: flache Wandvorlage mit Gebälk und Halbkreis, das Schriftfeld bleibt leer
    b.at(3.5, 0, 0, 0, () => {
      F.box(0, 0.1, 0.12, 3.7, 5.75, 0.24, gruensand, { skip: 'kb' });
      beide(s => F.box(s * 1.62, 0.1, 0.17, 0.62, 5.5, 0.34, mix(gruensand, STEIN.tuff, 0.35), { skip: 'kb' }));
      F.box(0, 5.55, 0.24, 4.1, 0.34, 0.48, mix(gruensand, STEIN.bruch, 0.4), { skip: 'k', bottom: true });
      const halb = (w, y) => arch(0, w, y, w / 2, lod ? 6 : 14);
      F.extrude(halb(3.7, 5.88), 0, 0.3, gruensand, { caps: 'f' });
      F.extrude(halb(2.9, 5.88), 0.32, 0.33, mix(gruensand, STEIN.tuff, 0.4), EBEN);
      F.extrude(halb(1.5, 5.88), 0.35, 0.36, dunkel, EBEN);
      if (!lod) { F.box(0, 5.88, 0.38, 0.06, 0.74, 0.04, FASSADE.weiss, { skip: 'kb' }); for (const a of [-0.9, 0.9]) F.rod([0, 5.9, 0.38], [Math.sin(a) * 0.72, 5.9 + Math.cos(a) * 0.72, 0.38], 0.022, FASSADE.weiss, { seg: 4, caps: false }); }
      F.box(0, 3.9, 0.25, 1.75, 1.25, 0.06, mix(gruensand, STEIN.tufflicht, 0.4), { skip: 'k', bottom: true });
      F.rect(0, 0.3, 0.26, 1.7, 3.3, LACK.graphit);
      F.box(0, 2.65, 0.28, 1.66, 0.1, 0.1, gruensand, { skip: 'k', bottom: true });
      F.rect(0, 2.75, 0.285, 1.56, 0.78, dunkel);
      if (!lod) for (const u of [-0.4, 0, 0.4]) F.box(u, 2.75, 0.3, 0.045, 0.78, 0.045, HOLZ.grau, { skip: 'kb' });
      beide(s => { F.box(s * 0.41, 0.3, 0.29, 0.78, 2.3, 0.05, mix(FASSADE.muschel, FASSADE.rosenstein, 0.4), { skip: 'kb' }); if (!lod) { for (const y of [0.5, 1.2, 1.9]) F.box(s * 0.41, y, 0.33, 0.46, 0.5, 0.05, mix(FASSADE.muschel, FASSADE.sandstein, 0.5), { skip: 'k', bottom: true }); for (const y of [0.36, 2.44]) F.box(s * 0.48, y, 0.325, 0.62, 0.06, 0.03, P.ink, { skip: 'k', bottom: true }); } });
      // Weg mit grauem Geländer
      F.box(0, 0.1, 2.2, 2.6, 0.14, 4, mix(STEIN.rotsand, STEIN.granit, 0.5), { skip: 'b' });
      beide(s => { F.rod([s * 1.45, 1.15, 0.6], [s * 1.45, 1.05, 3.9], 0.045, FASSADE.zink, { seg: 5 }); for (let i = 0; i < (lod ? 2 : 5); i++) F.rod([s * 1.45, 0.1, 0.7 + i * (lod ? 3.1 : 0.78)], [s * 1.45, 1.1, 0.7 + i * (lod ? 3.1 : 0.78)], 0.035, FASSADE.blech, { seg: 4 }); });
    });
    for (const u of [x0 + 0.5, x1 - 0.55]) F.rod([u, 0.1, 0.22], [u, H - 0.4, 0.22], 0.075, FASSADE.anthrazit, { seg: lod ? 4 : 6 });
  });
  b.at(x1, 0, zm, PI / 2, () => { for (const u of [-3.6, 0, 3.6]) bogen(b, u, 2.35, 1.5, 6.3, gruensand, { rand: 0.22, farbe: mix(BACKSTEINE.backstein[1], gruenrot, 0.5) }); });
  // ---- Turm: gelbbrauner Bruchstein mit rotem Gesims, Rundbogenfries und achteckigem Helm
  b.at(tx, 0, zm, 0, () => {
    for (const [x, s] of [[-r, -1], [r, 1]]) ecksteine(b, x, r, 2.06, 20.3, gruensand, s, 1);
    F.box(0, 9.7, 0, 2 * r + 0.24, 0.24, 2 * r + 0.24, gruensand, { bottom: true });
    F.box(0, 20.3, 0, 2 * r + 0.3, 0.72, 2 * r + 0.3, gruensand, { bottom: true });
    seiten(b, r, i => {
      if (!lod) for (let k = 0; k < 11; k++) friesfeld(b, (k - 5) * 0.68, 0.68, 19.3, 20.32, 0.11, -0.05, 0.14, gruengelb);
      if (i === 1) return;
      const luke = (y, w, h, fuellung) => { F.box(0, y - 0.28, 0.04, w + 0.56, h + 0.56, 0.08, gruensand, { skip: 'k', bottom: true }); F.rect(0, y, 0.1, w, h, fuellung); };
      luke(16.6, 0.85, 1.75, P.ink);
      if (!lod) for (let k = 0; k < 6; k++) F.box(0, 16.7 + k * 0.29, 0.12, 0.85, 0.09, 0.08, FASSADE.kiesel, { skip: 'k', bottom: true });
      luke(10.3, 0.62, 0.72, dunkel);
      luke(6.2, 0.66, 1.15, dunkel);
    });
    // Ganz links am Turm die Tür, darüber zwei Kugelleuchten
    b.at(-r, 0, 0, -PI / 2, () => { bogen(b, 0, 0.1, 1.3, 2.4, gruensand, { rand: 0.3, farbe: HOLZ.ochsenblut }); });
    b.dach(() => loft(F, [[vier(r + 0.5, 0, 0), 20.95], [vier(r + 0.42, 0, 0), 21.12], [acht(2.95, 0, 0), 22.9], [acht(2.75, 0, 0), 23.1], [acht(0.08, 0, 0), 32.4]], gruenschiefer, { smooth: 2, bottom: true }));
    // Uhr in einer kleinen Gaube vor dem Helm
    for (const ry of [0, -PI / 2]) b.at(0, 0, 0, ry, () => {
      F.box(0, 21.1, 3.1, 1.7, 1.86, 2.5, gruenschiefer, { skip: 'kb' });
      b.dach(() => F.extrude([[-1.06, 22.9], [1.06, 22.9], [0, 23.6]], 1.6, 4.5, gruenschiefer));
      golduhr(b, 0, 22.1, 0.74, 4.36);
    });
    kreuz(b, 0, 32.2, 0, 2.4, { hahn: true });
  });
  // ---- Die große Linde, Bänke aus halben Stämmen und Büsche am Portal
  for (const [x, z, rr, h] of [[19.8, -2.2, 2.1, 9], [-20.8, -4.4, 2, 9]]) ballTree(b, x, 0.1, z, rr, h);
  for (const x of [-5.6, 10]) { F.box(x, 0.5, -1.9, 3, 0.16, 0.42, HOLZ.teer, { bottom: true }); beide(s => F.cyl(x + s * 1.05, 0.1, -1.9, 0.22, 0.22, 0.42, HOLZ.teer, { seg: 7 })); }
  for (const [x, rr] of [[0.3, 1], [-0.9, 0.7], [6.3, 0.75]]) busch(b, x, 0.1 + rr * 0.55, -3.5, rr);
})), { laub: true });

// ==== Kloster Schlüchtern =================================================================================================================
const klosterrot = mix(mix(STEIN.rotsand, STEIN.bruch, 0.42), FASSADE.kalk, 0.12);
const klosterbunt = mix(mix(STEIN.bruch, STEIN.rotsand, 0.4), STEIN.kalk, 0.22);
const klostersand = mix(mix(STEIN.rotsand, STEIN.tuff, 0.3), FASSADE.kalk, 0.2);
const klosterschiefer = mix(mix(DECKE.schiefer, DECKE.schieferhell, 0.3), DECKE.pech, 0.3);
const klosterholz = mix(HOLZ.dunkel, HOLZ.ochsenblut, 0.35);
const klosterbiber = mix(DECKE.rot, DECKE.dunkelrot, 0.3);

export const klosterSchluechtern = Object.assign(davorFrei(teil(46, 18.6, 44, versetzt(0, 0.2, b => {
  const { F, lod } = b;
  F.box(0, 0, -9.3, 45.6, 0.1, 18, mix(STEIN.grauwacke, STEIN.bruch, 0.4), { skip: 'b' });
  // Kapelle links, Turm in der Mitte hinter dem Portal, rechts das Klostergebäude
  const [k0, k1, kf, KH, KF] = [-15.4, -6.2, -3.4, 11.2, 18.4];
  const km = (k0 + k1) / 2;
  const [tx, tz, r] = [-2.6, -9.6, 3.6];
  const [g0, g1, gf, GH] = [1.4, 17.4, -2.4, 9];
  const gm = (g0 + g1) / 2;
  b.mauerwerk([klosterrot, klosterbunt], () => {
    F.extrude([[k0, 0], [k1, 0], [k1, KH], [km, KF - 0.05], [k0, KH]], -18.2, kf, klosterrot);
    F.box(tx, 0, tz + 0.2, 2 * r + 0.1, 15, 2 * r + 0.4, klosterrot, { skip: 'tb' });
    F.box(tx, 15, tz, 2 * r, 12.6, 2 * r, klosterrot, { skip: 'tb' });
    F.box(gm, 0, (gf - 18.2) / 2, g1 - g0, GH, gf + 18.2, klosterbunt, { skip: 'tb' });
    F.box(-19.2, 0, -14.9, 5, 18.5, 5, klosterrot, { skip: 'tb' }); // Ostturm
    F.box(-20.6, 0, -8.6, 2.6, 1.5, 11, klosterrot, { skip: 'b' });
  }, BRUCHSTEIN);
  const helm = (x, z, q, y, h) => b.dach(() => loft(F, [[vier(q + 0.34, x, z), y], [vier(q + 0.28, x, z), y + 0.16], [acht(q * 0.66, x, z), y + q * 0.72], [acht(q * 0.62, x, z), y + q * 0.8], [acht(0.07, x, z), y + h]], klosterschiefer, { smooth: 2, bottom: true }));
  // ---- Kapelle: Schieferdach, blinde Rose, zweibahniges Maßwerkfenster
  b.dach(() => F.extrude([[k0 - 0.5, KH - 0.6], [km, KF + 0.22], [k1 + 0.5, KH - 0.6], [k1 + 0.5, KH - 0.94], [km, KF - 0.1], [k0 - 0.5, KH - 0.94]], -18.35, kf - 0.5, klosterschiefer));
  beide(s => F.extrude([[km + s * (km - k0 + 0.55), KH - 0.95], [km + s * (km - k0 + 0.55), KH - 0.5], [km, KF + 0.42], [km, KF - 0.06]], kf - 0.5, kf + 0.16, klostersand));
  b.at(km, 0, kf, 0, () => {
    F.box(0, 5.5, 0.07, k1 - k0 + 0.2, 0.22, 0.24, klostersand, { skip: 'k', bottom: true });
    F.box(0, 0.05, 0.08, k1 - k0 + 0.2, 0.7, 0.2, klostersand, { skip: 'kb' });
    bogen(b, 0, 6.1, 1.9, 4.6, klostersand, { spitz: true, rand: 0.28, licht: true });
    if (!lod) {
      F.box(0, 6.1, 0.115, 0.13, 3.1, 0.09, klostersand, { skip: 'kb' });
      beide(s => { F.extrude(arch(s * 0.46, 0.84, 8.2, 0.85, 4, true).slice(2).concat(arch(s * 0.46, 0.66, 8.2, 0.68, 4, true).slice(2).reverse()), 0.07, 0.15, klostersand, { caps: 'f' }); b.at(s * 0.4, 9.32, 0.12, 0, () => b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.24, 0.045, klostersand, { seg: 8, tube: 4 }))); });
      b.at(0, 9.92, 0.12, 0, () => b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.22, 0.045, klostersand, { seg: 8, tube: 4 })));
    }
    // Die Rose ist vermauert: Ring, Nabe und neun Speichen aus Sandstein auf dunklem Grund
    b.at(0, 13.5, 0, 0, () => {
      F.disc(0, 0, 0.05, 1.62, klostersand, { seg: lod ? 12 : 24 });
      F.disc(0, 0, 0.075, 1.3, mix(klosterrot, P.ink, 0.45), { seg: lod ? 12 : 24 });
      if (lod) return;
      for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9; F.rod([Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0.1], [Math.sin(a) * 1.3, Math.cos(a) * 1.3, 0.1], 0.05, klostersand, { seg: 4, caps: false }); }
      b.xf([0, 0, 0.1], [PI / 2, 0, 0], 1, () => { F.torus(0, 0, 0, 0.32, 0.06, klostersand, { seg: 10, tube: 4 }); F.torus(0, 0, 0, 0.86, 0.045, klostersand, { seg: 18, tube: 4 }); });
    });
    F.extrude(arch(0, 0.36, 15.9, 0.95, lod ? 2 : 4), 0, 0.03, P.ink, EBEN);
    bogen(b, -0.5, 0.75, 0.75, 1.7, klostersand, { rand: 0.2 });
    // Kreuz auf dem Giebel
    F.box(0, KF + 0.3, -0.2, 0.18, 1.15, 0.18, klostersand, { skip: 'b' });
    F.box(0, KF + 0.8, -0.2, 0.74, 0.2, 0.16, klostersand, { bottom: true });
  });
  // ---- Turm: unten das romanische Portal, oben dreiteilige Schallöffnung
  F.box(tx, 14.9, tz + 0.1, 2 * r + 0.34, 0.26, 2 * r + 0.5, klostersand, { bottom: true });
  for (const s of [-1, 1]) ecksteine(b, tx + s * r, tz + r, 15.2, 27.4, klostersand, s, 1);
  F.box(tx, 27.35, tz, 2 * r + 0.3, 0.3, 2 * r + 0.3, mix(klosterholz, DECKE.pech, 0.4), { bottom: true });
  helm(tx, tz, r, 27.6, 14.2);
  F.box(tx, 28.35, tz + 2.75, 1, 0.75, 1, klosterschiefer, { skip: 'kb' });
  F.rect(tx, 28.48, tz + 3.27, 0.72, 0.5, FASSADE.beton);
  F.box(tx, 29.1, tz + 2.75, 1.2, 0.1, 1.2, klosterschiefer, { bottom: true });
  kreuz(b, tx, 41.6, tz, 2.2, { kugel: 0.34 });
  b.at(tx, 0, tz, 0, () => seiten(b, r, i => {
    const grau = mix(FASSADE.beton, FASSADE.kalk, 0.35);
    F.box(0, 24.2, 0.04, 2.9, 2.3, 0.08, grau, { skip: 'k', bottom: true });
    for (const u of [-0.86, 0, 0.86]) F.extrude(arch(u, 0.66, 24.4, 1.85, lod ? 3 : 6), 0.1, 0.11, dunkel, EBEN);
    if (i === 1) return;
    if (!lod) for (const u of [-2.3, -1.5, 1.5, 2.3]) F.extrude(arch(u, 0.62, 23.3, 0.45, 5).slice(2).concat(arch(u, 0.42, 23.3, 0.32, 5).slice(2).reverse()), 0, 0.05, klostersand, { caps: 'f' });
    for (const y of [20.3, 16.6]) F.extrude(arch(0, 0.44, y, 1, lod ? 2 : 4), 0, 0.03, mix(FASSADE.beton, P.ink, 0.45), EBEN);
  }));
  b.at(tx, 0, tz + r + 0.4, 0, () => {
    F.extrude(arch(0, 0.62, 12.1, 1.35, lod ? 2 : 4), 0, 0.03, mix(FASSADE.beton, P.ink, 0.45), EBEN);
    // Dreipass im Kreis über dem Portal
    F.disc(0, 7.6, 0.05, 0.85, klostersand, { seg: lod ? 10 : 20 });
    F.disc(0, 7.6, 0.075, 0.58, dunkel, { seg: lod ? 8 : 16 });
    const portal = [[2.7, 5.9, 0.12], [2.1, 5.45, 0.16], [1.6, 5.1, 0.2]];
    for (const [i, [w, h, z]] of portal.entries()) F.extrude(arch(0, 2 * (w - 0.35), 0, h, lod ? 5 : 12), 0, z, i === 1 ? mix(klostersand, P.ink, 0.35) : i ? mix(HOLZ.dunkel, P.ink, 0.35) : klostersand, { caps: 'f' });
    beide(s => { for (const u of lod ? [2] : [1.72, 2.2]) { F.cyl(s * u, 0.1, 0.3, 0.13, 0.13, 3, klostersand, { seg: 6 }); F.box(s * u, 3.05, 0.3, 0.42, 0.26, 0.42, mix(klostersand, STEIN.bruch, 0.4), { bottom: true }); } });
    F.box(0, 3.25, 0.22, 2.36, 0.16, 0.1, HOLZ.dunkel, { skip: 'k', bottom: true });
    F.box(0, 0.1, 0.22, 0.08, 3.2, 0.08, HOLZ.dunkel, { skip: 'kb' });
  });
  // ---- Ostturm hinter der Kapelle
  for (const s of [-1, 1]) ecksteine(b, -19.2 + s * 2.5, -12.4, 1, 18.2, klostersand, s, 1);
  F.box(-19.2, 18.3, -14.9, 5.3, 0.26, 5.3, mix(klosterholz, DECKE.pech, 0.4), { bottom: true });
  helm(-19.2, -14.9, 2.5, 18.5, 11.4);
  kreuz(b, -19.2, 29.7, -14.9, 1.9, { hahn: true });
  b.at(-19.2, 0, -14.9, 0, () => seiten(b, 2.5, i => { if (i !== 1) { bogen(b, 0, 15.2, 1.1, 2, klostersand, { rand: 0.2 }); F.extrude(arch(0, 0.34, 9.4, 0.9, 3), 0, 0.03, P.ink, EBEN); } }));
  // ---- Klostergebäude: bunter Bruchstein, darüber ein Geschoss Fachwerk unter rotem Halbwalm
  const S = (g1 - g0) / 2;
  const rh = 8.2;
  const kw = 0.62;
  const yk = GH + rh * (1 - kw);
  b.at(gm, 0, 0, 0, () => {
    const giebel = [[-S + 0.1, GH - 0.02], [S - 0.1, GH - 0.02], [S * kw, yk - 0.1], [-S * kw, yk - 0.1]];
    F.extrude(giebel, gf - 0.4, gf, mix(FASSADE.weiss, FASSADE.kalk, 0.15), { caps: 'f' });
    const t = (gf + 18.2);
    krueppelwalm(b, 2 * S, t, gf - t / 2, GH, rh, { kw, oe: 0.55, og: 0.55, col: klosterbiber });
    b.at(0, 0, gf, 0, () => {
      const balken = (x, y, w, h) => F.box(x, y, 0.03, w, h, 0.08, klosterholz, { skip: 'k', bottom: true });
      balken(0, GH - 0.04, 2 * S - 0.1, 0.26);
      balken(0, yk - 0.36, 2 * S * kw + 0.3, 0.24);
      balken(0, GH + 1.45, 2 * S * 0.8, 0.17);
      for (const u of [-5.6, -3.4, -1.2, 1.2, 3.4, 5.6]) balken(u, GH + 0.2, 0.19, yk - GH - 0.5);
      beide(s => { const q = (a, c) => F.extrude([[s * a[0], a[1]], [s * (a[0] + 0.24), a[1]], [s * (c[0] + 0.24), c[1]], [s * c[0], c[1]]], 0.03, 0.055, klosterholz, { caps: 'f' }); q([6.9, GH + 0.2], [5.3, yk - 0.4]); q([4.9, GH + 0.2], [3.6, yk - 0.4]); q([2.9, GH + 1.6], [2.2, yk - 0.4]); });
      for (const u of [-2.3, 2.3]) steinfenster(b, u, GH + 1.05, 1.2, 1.5, klosterholz, { quer: [0.5], rand: 0.12 });
      for (const [u, y] of [[-3.2, 1.9], [1, 1.9], [5.2, 1.9], [-0.1, 5.7], [5, 5.7]]) steinfenster(b, u, y, 1.25, 1.75, klostersand, { quer: [0.36, 0.68], rand: 0.2 });
      // Nische, vermauerter Bogen und eine alte Spitzbogentür
      F.box(-6.3, 5.3, 0.03, 0.75, 1.7, 0.06, klostersand, { skip: 'k', bottom: true });
      F.rect(-6.3, 5.42, 0.085, 0.45, 1.46, mix(klostersand, P.ink, 0.5));
      F.extrude(arch(-3.9, 1.9, 4.9, 2.7, lod ? 4 : 8), 0, 0.04, mix(klosterrot, DECKE.rot, 0.3), { caps: 'f' });
      bogen(b, -1.2, 0.3, 1, 2.1, klostersand, { spitz: true, rand: 0.22, farbe: mix(klosterrot, STEIN.bruch, 0.4) });
      F.box(1.5, 0.3, 0.03, 0.95, 0.75, 0.06, klostersand, { skip: 'k', bottom: true });
      F.rect(1.5, 0.4, 0.085, 0.7, 0.55, P.ink);
      F.rod([-S + 0.25, 0.1, 0.14], [-S + 0.25, GH - 0.3, 0.14], 0.07, HOLZ.ochsenblut, { seg: 5 });
    });
    for (const s of [-1, 1]) ecksteine(b, s * S, gf, 0.1, GH - 0.1, klostersand, s, 1);
  });
  // ---- Bäume neben den Gebäuden
  for (const [x, z, rr, h] of [[20.2, -4, 2.2, 9.6], [-19.6, -4.2, 2, 8.4]]) ballTree(b, x, 0.08, z, rr, h);
  for (const [x, z, rr] of [[19.2, -2.2, 0.9], [-18, -1.6, 0.8], [21.4, -6.4, 1.1]]) busch(b, x, rr * 0.55, z, rr);
}))), { laub: true });

// Fünf Türme nach ihren Fotos (#680, Runde 9): St. Ansgar in Hemmoor, der Leuchtturm von Hirtshals, der Hexenturm in Idstein, St. Kastor in
// Kehrig und der Mühlenturm in Kranenburg. Bis zum 2.1.2027 standen dort Kirchenschiff, Rundturm, Leuchtturm und Giebelhaus aus dem
// Baukasten. Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEIN, BRUCHSTEIN, RINDE } from '../../curve.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch, findling } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { acht, bogen, seiten, vier } from './ortsbild-turmkirchen.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { abs, cos, sin, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const laden = mix(HOLZ.dunkel, P.ink, 0.45);
const recht = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Walmdach über dem Rechteck x0 … x1, z0 … z1 mit dem First längs x. links, rechts: wie weit der First dort zurückspringt (sonst die halbe Tiefe). */
export function walmdach(b, [x0, x1, z0, z1], traufe, first, farbe, { ueber = 0.4, links, rechts } = {}) {
  const [zm, halb] = [(z0 + z1) / 2, (z1 - z0) / 2];
  const rand = recht(x0 - ueber, x1 + ueber, z0 - ueber, z1 + ueber);
  b.dach(() => loft(b.F, [[rand, traufe - 0.12], [rand, traufe + 0.06], [recht(x0 + (links ?? halb), x1 - (rechts ?? halb), zm - 0.06, zm + 0.06), first]], farbe, { smooth: 2, bottom: true }));
}
/** Fenster, das 8 cm vor der Wand steht: Rahmen, Scheibe und aus der Nähe die Sprossen. */
export function sprossenfenster(b, x, y, w, h, rahmen, { teile = 2, quer = [0.5], rand = 0.1, glas = dunkel, tiefe = 0.12 } = {}) {
  const { F, G, lod } = b;
  F.box(x, y - rand, 0.08 - tiefe / 2, w + 2 * rand, h + 2 * rand, tiefe, rahmen, { skip: 'k', bottom: true });
  const an = b.brennt(x, y);
  (an ? G : F).rect(x, y, 0.095, w, h, glas, { licht: an });
  if (lod) return;
  for (let i = 1; i < teile; i++) F.box(x - w / 2 + i * w / teile, y, 0.1, 0.06, h, 0.05, rahmen, { skip: 'kb' });
  for (const q of quer) F.box(x, y + h * q, 0.1, w, 0.06, 0.05, rahmen, { skip: 'k', bottom: true });
}
/** Kreuz mit Kugel auf einer Turmspitze. y: wo die Spitze endet. */
function turmkreuz(b, x, y, z, h, farbe) {
  const { F, lod } = b;
  F.rod([x, y - 0.4, z], [x, y + h, z], 0.055, farbe, { seg: 4 });
  F.ball(x, y + h * 0.2, z, 0.24, farbe, { ws: 7, hs: 5 });
  F.rod([x - h * 0.22, y + h * 0.72, z], [x + h * 0.22, y + h * 0.72, z], 0.055, farbe, { seg: lod ? 3 : 4 });
}

// ==== St. Ansgar, Hemmoor =================================================================================================================
const ansgarrot = mix(mix(FASSADE.dunkelrot, LACK.geranie, 0.3), FASSADE.rosenstein, 0.3);
const ansgarbeige = mix(STEIN.sandstein, FASSADE.sand, 0.35);
const ansgarpfeiler = mix(FASSADE.kiesel, FASSADE.kalk, 0.3);
const ansgarziegel = mix(mix(DECKE.braun, DECKE.holzschindel, 0.55), DECKE.pech, 0.2);
const ansgarkupfer = mix(mix(HOLZ.grau, DECKE.holzschindel, 0.55), HOLZ.braun, 0.15);
const ansgarholz = mix(HOLZ.teer, DECKE.pech, 0.45);

export const kircheHemmoor = davorFrei(teil(30, 16.5, 29, b => {
  const { F, lod } = b;
  // Das rote Schiff unter dem gewalmten Ziegeldach, zwischen hellen Strebepfeilern zwei Reihen Fenster
  const [x0, x1, zf, zb, traufe] = [-9.6, 7.4, -4.2, -15.2, 7];
  F.box((x0 + x1) / 2, 0, (zf + zb) / 2, x1 - x0, traufe, zf - zb, ansgarrot, { skip: 'tb' });
  F.box((x0 + x1) / 2, traufe - 0.5, (zf + zb) / 2, x1 - x0 + 0.16, 0.34, zf - zb + 0.16, FASSADE.weiss, { bottom: true });
  F.box((x0 + x1) / 2, 0, (zf + zb) / 2, x1 - x0 + 0.14, 0.4, zf - zb + 0.14, ansgarpfeiler, { skip: 'b' });
  walmdach(b, [x0, x1, zb, zf], traufe, 12, ansgarziegel, { ueber: 0.5 });
  const pfeiler = (u, h = 5.9) => { F.box(u, 0, 0.3, 0.62, h - 0.9, 0.6, ansgarpfeiler, { skip: 'tbk' }); b.at(u, 0, 0, PI / 2, () => F.extrude([[-0.72, h - 0.95], [-0.72, h - 0.8], [0.02, h], [0.02, h - 0.95]], -0.37, 0.37, mix(ansgarpfeiler, DECKE.zinn, 0.45))); };
  const fenster = u => {
    for (const [y, w, h] of [[3.5, 1.05, 2.3], [1.15, 0.72, 1.25]]) {
      bogen(b, u, y, w, h, FASSADE.weiss, { rand: 0.13, licht: true });
      if (!lod) { F.box(u, y, 0.1, 0.06, h * 0.94, 0.05, FASSADE.weiss, { skip: 'kb' }); for (const q of y > 3 ? [0.33, 0.66] : [0.5]) F.box(u, y + h * q, 0.1, w, 0.06, 0.05, FASSADE.weiss, { skip: 'k', bottom: true }); }
    }
  };
  b.at(0, 0, zf, 0, () => { for (const u of [-9.1, -5.9, -2.7, 0.5, 3.7]) pfeiler(u); for (const u of [-7.5, -4.3, -1.1, 2.1, 5]) fenster(u); });
  b.at(x1, 0, (zf + zb) / 2, PI / 2, () => { for (const u of [-3.4, 0, 3.4]) bogen(b, u, 3.5, 1.05, 2.3, FASSADE.weiss, { rand: 0.13, licht: true }); });
  // Links die niedrige gelbe Vorhalle, ihre Tür zeigt zur Straße
  const [va, vz0, vz1] = [-13.6, -11.6, -6.6];
  F.box((va + x0) / 2, 0, (vz0 + vz1) / 2, x0 - va, 3.1, vz1 - vz0, ansgarbeige, { skip: 'tbr' });
  walmdach(b, [va, x0 - 0.38, vz0, vz1], 3.1, 5.5, ansgarziegel, { ueber: 0.36, rechts: -0.36 });
  b.at((va + x0) / 2 + 0.1, 0, vz1, 0, () => {
    F.extrude(arch(0, 1.75, 0, 2.55, lod ? 4 : 8), 0, 0.05, mix(ansgarbeige, FASSADE.weiss, 0.45), { caps: 'f' });
    F.extrude(arch(0, 1.4, 0, 2.35, lod ? 4 : 8), 0.06, 0.07, dunkel, EBEN);
    F.box(1, 0.05, 0.42, 0.08, 2.1, 0.75, HOLZ.honig, { skip: 'b' });
  });
  b.at(va, 0, (vz0 + vz1) / 2, -PI / 2, () => bogen(b, 0.2, 0.9, 0.7, 1.5, FASSADE.weiss, { rand: 0.1, licht: true }));
  // Der Turm: unten rot, darüber das Glockengeschoss aus braunen Brettern und der hohe Helm aus Kupferblech
  const [tx, tz, halb] = [9.7, -6.1, 2.3];
  F.box(tx, 0, tz, 2 * halb, 13, 2 * halb, ansgarrot, { skip: 'tb' });
  F.box(tx, 0, tz, 2 * halb + 0.14, 0.4, 2 * halb + 0.14, ansgarpfeiler, { skip: 'b' });
  F.box(tx, 12.9, tz, 2 * halb + 0.24, 4.5, 2 * halb + 0.24, ansgarholz, { skip: 't', bottom: true });
  b.at(tx, 0, tz, 0, () => {
    seiten(b, halb, i => {
      b.at(0, 0, 0.12, 0, () => {
        if (!lod) for (let k = 0; k < 9; k++) F.box(-2.2 + k * 0.55, 12.96, 0.01, 0.07, 4.3, 0.05, mix(ansgarholz, P.ink, 0.3), { skip: 'kb' });
        for (const u of [-0.55, 0.55]) { F.box(u, 14.2, 0.03, 0.66, 1.7, 0.08, P.ink, { skip: 'k', bottom: true }); if (!lod) for (let k = 0; k < 7; k++) F.box(u, 14.28 + k * 0.23, 0.09, 0.62, 0.06, 0.06, ansgarholz, { skip: 'k', bottom: true }); }
      });
      if (i === 0) { b.at(0, 0, 0, 0, () => pfeiler(-1.9, 7.6)); for (const [u, y, h] of [[-0.3, 9.3, 1.1], [-0.3, 6.1, 0.7], [-0.3, 2.3, 0.7]]) F.box(u, y, 0.02, 0.3, h, 0.06, dunkel, { skip: 'k', bottom: true }); }
    });
    F.box(0, 17.34, 0, 5.2, 0.16, 5.2, laden, { bottom: true });
    b.dach(() => loft(F, [[vier(2.78, 0, 0), 17.44], [vier(2.72, 0, 0), 17.6], [vier(2.12, 0, 0), 18.7], [vier(1.42, 0, 0), 21.6], [vier(0.06, 0, 0), 26.4]], ansgarkupfer, { smooth: 2, bottom: true, top: false }));
    turmkreuz(b, 0, 26.4, 0, 2.5, P.gold);
  });
  // Davor die lange Hecke
  b.organisch(() => { F.box(5.4, 0, -2.1, 15.6, 1.5, 1.2, P.crown[1], { skip: 'b' }); F.box(-5.6, 0, -2.3, 3.4, 1.2, 1, P.crown[0], { skip: 'b' }); }, true);
  for (const [x, z, r] of [[-3.1, -2.7, 1], [13.4, -3.4, 1.3], [-13.6, -4.6, 1]]) busch(b, x, r * 0.6, z, r);
}));

// ==== Leuchtturm, Hirtshals ===============================================================================================================
const fyrweiss = mix(FASSADE.weiss, P.tuenche[0], 0.5);
const fyrdach = mix(DECKE.pech, P.ink, 0.35);
const fyrfuge = mix(FASSADE.zink, FASSADE.blech, 0.35);
const fyrschwarz = mix(LACK.graphit, P.ink, 0.5);

export const leuchtturmHirtshals = davorFrei(teil(45, 17.4, 35.6, b => {
  const { F, G, lod } = b;
  const seg = lod ? 12 : 24;
  const tz = -11.4;
  b.at(0, 0, tz, 0, () => {
    // Der Schaft wird nach oben schlanker, unter der Galerie kragt er wieder aus
    F.lathe(0, 0, 0, [[4.3, 0], [4.26, 1.1]], fyrfuge, { seg, top: false });
    F.lathe(0, 0, 0, [[4.2, 1], [4.12, 2.2], [3.95, 2.35], [2.86, 25.2]], fyrweiss, { seg, top: false });
    F.lathe(0, 0, 0, [[3, 25.1], [3.02, 25.34]], fyrfuge, { seg, bottom: true });
    F.lathe(0, 0, 0, [[2.84, 25.3], [2.84, 26.7], [3.12, 27.2], [3.5, 27.7], [3.56, 28.4]], fyrweiss, { seg, top: false });
    F.lathe(0, 0, 0, [[3.76, 28.34], [3.76, 28.56]], fyrfuge, { seg, bottom: true });
    // Geländer der Galerie, darüber die schwarze Laterne mit Glas ringsum
    const stab = lod ? 10 : 20;
    for (const y of lod ? [29.6] : [29.05, 29.6]) b.xf([0, y, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 3.6, 0.05, fyrschwarz, { seg, tube: 4 }));
    for (let i = 0; i < stab; i++) { const a = i * 2 * PI / stab; F.rod([3.6 * sin(a), 28.5, 3.6 * cos(a)], [3.6 * sin(a), 29.62, 3.6 * cos(a)], 0.04, fyrschwarz, { seg: 3 }); }
    F.cyl(0, 28.5, 0, 2.3, 2.3, 1.5, fyrschwarz, { seg, top: false });
    G.cyl(0, 29.98, 0, 2.02, 2.02, 2.5, mix(P.glass, FASSADE.frost, 0.3), { seg, top: false, licht: true });
    for (let i = 0; i < (lod ? 8 : 12); i++) b.at(0, 0, 0, i * 2 * PI / (lod ? 8 : 12), () => F.box(0, 29.9, 2.04, 0.1, 2.6, 0.1, fyrschwarz, { skip: 'tb' }));
    if (!lod) for (const y of [30.8, 31.6]) F.lathe(0, 0, 0, [[2.08, y], [2.08, y + 0.08]], fyrschwarz, { seg, bottom: true });
    b.dach(() => F.lathe(0, 0, 0, [[2.5, 32.44], [2.44, 32.62], [2, 33.2], [1.2, 33.75], [0.34, 34], [0.3, 34.5]], mix(DECKE.schiefer, DECKE.kupfer, 0.25), { seg, bottom: true }));
    F.ball(0, 34.72, 0, 0.42, fyrschwarz, { ws: 8, hs: 6 });
    // Übereinander kleine Bogenfenster, unten die Tür
    const r = y => 3.95 - (y - 2.35) * 1.09 / 22.85;
    for (const [y, h] of [[6.4, 0.8], [11.6, 1.5], [18.4, 1.5]]) b.at(0, 0, r(y + h / 2) - 0.03, 0, () => bogen(b, 0, y, 0.72, h, fyrfuge, { rand: 0.13, licht: true }));
    b.at(0, 0, 2.88, 0, () => F.extrude(ngon(lod ? 8 : 12, 0.36, 0, 0, 0, 0, 26.2), 0, 0.06, dunkel, { caps: 'f' }));
    b.at(0, 0, 4.14, 0, () => { F.box(0, 0, 0.05, 2.3, 3.5, 0.3, fyrfuge, { skip: 'kb' }); F.extrude(arch(0, 1.4, 0, 3, lod ? 5 : 10), 0.21, 0.22, laden, EBEN); });
  });
  // Hinter dem Turm liegt ein niedriger Bau mit Schieferdach, Mauern schließen die Lücken zu den Wohnhäusern
  F.box(0, 0, -15, 12.4, 2.6, 3.4, fyrweiss, { skip: 'tb' });
  walmdach(b, [-6.2, 6.2, -16.7, -13.3], 2.6, 4.2, fyrdach, { ueber: 0.35 });
  b.mauerwerk([STEIN.feldstein], () => beide(s => F.box(s * 7, 0, -12.2, 5.4, 2.1, 0.5, STEIN.feldstein, { skip: 'b' })), BRUCHSTEIN);
  // Zwei gleiche Wohnhäuser zeigen ihre Giebel, zum Turm hin hat jedes einen Quergiebel
  const [halb, traufe, first, z0, z1] = [4.7, 4, 8.9, -3.4, -15.6];
  beide(s => {
    const xm = s * 14.3;
    F.extrude([[xm - halb, 0], [xm + halb, 0], [xm + halb, traufe], [xm, first - 0.12], [xm - halb, traufe]], z1, z0, fyrweiss);
    F.box(xm, 0, (z0 + z1) / 2, 2 * halb + 0.12, 0.45, z0 - z1 + 0.12, fyrfuge, { skip: 'b' });
    const k = (first - traufe) / halb;
    const lage = (o, t, e) => [[xm - halb - e, traufe - e * k + o], [xm - halb - e, traufe - e * k + o - t], [xm, first + o - t * 1.3], [xm + halb + e, traufe - e * k + o - t], [xm + halb + e, traufe - e * k + o], [xm, first + o]];
    b.dach(() => F.extrude(lage(0.26, 0.2, 0.55), z1 - 0.4, z0 + 0.45, fyrdach));
    // Quergiebel
    const [qz, qh, qf] = [-8.4, 1.5, 8.1];
    b.at(xm, 0, qz, -s * PI / 2, () => {
      F.extrude([[-qh, traufe - 0.6], [qh, traufe - 0.6], [qh, 6.5], [0, qf - 0.15], [-qh, 6.5]], 0.6, halb + 0.35, fyrweiss, { caps: 'f' });
      b.dach(() => F.extrude([[-qh - 0.4, 6.3], [-qh - 0.4, 6.12], [0, qf - 0.08], [qh + 0.4, 6.12], [qh + 0.4, 6.3], [0, qf + 0.1]], 0.5, halb + 0.75, fyrdach));
      b.at(0, 0, halb + 0.35, 0, () => sprossenfenster(b, 0, 4.9, 1, 1.2, fyrweiss));
      b.at(0, 0, halb, 0, () => { for (const u of [2.8, -2.6, -5.4]) sprossenfenster(b, s * u, 1.3, 0.95, 1.35, FASSADE.nebel); });
    });
    b.at(xm, 0, z0, 0, () => {
      if (s < 0) { sprossenfenster(b, 0.3, 4.9, 1.15, 1.6, FASSADE.nebel, { glas: mix(FASSADE.zink, FASSADE.weiss, 0.3) }); sprossenfenster(b, 0.3, 2, 1, 0.8, FASSADE.nebel, { quer: [] }); }
      else { sprossenfenster(b, -0.2, 5, 1.15, 1.6, FASSADE.nebel, { quer: [0.66] }); for (const u of [-2, 1.6]) sprossenfenster(b, u, 1.3, 1.15, 1.7, FASSADE.nebel, { quer: [0.66] }); }
    });
    b.at(xm + s * halb, 0, 0, s * PI / 2, () => { for (const u of [6, 9.5, 13]) sprossenfenster(b, s * u, 1.3, 0.95, 1.35, FASSADE.nebel); });
  });
  F.box(14.3, 8.6, -7.2, 0.8, 1.2, 0.8, fyrweiss, { skip: 'b' });
  // Vorn Mauern aus runden Feldsteinen, darauf wächst die Hecke
  beide(s => {
    const n = lod ? 6 : 15;
    b.mauerwerk([STEIN.feldstein], () => F.box(s * 14.6, 0, -1.4, 14.6, 0.95, 0.9, STEIN.feldstein, { skip: 'b' }), BRUCHSTEIN);
    if (!lod) for (let i = 0; i < n; i++) findling(b, [s * (7.9 + i * 0.96), 0.38, -0.95], 0.44 + (i * 7 % 4) * 0.04, mix(STEIN.granit, i % 3 ? STEIN.feldstein : FASSADE.kiesel, 0.5), i);
    if (lod) b.organisch(() => F.box(s * 14.6, 0.9, -1.5, 14.5, 0.85, 1.4, P.crown[1], { skip: 'b' }), true);
    else for (let i = 0; i < n; i++) busch(b, s * (8 + i * 13.4 / (n - 1)), 1.2 + (i * 5 % 3) * 0.08, -1.55, 0.85);
  });
  // In der Mitte das Rasenrund mit der alten Kanone
  b.organisch(() => F.cyl(0, 0, -2.4, 3.1, 2.9, 0.22, P.grass[1], { seg: lod ? 10 : 20, sz: 0.62 }), RINDE);
  F.box(0, 0.2, -2.7, 1, 0.55, 1.5, HOLZ.teer, { skip: 'b' });
  b.xf([0, 1.05, -2.6], [PI / 2 - 0.14, 0, 0], 1, () => F.cyl(0, -1.1, 0, 0.3, 0.2, 2.2, fyrschwarz, { seg: lod ? 6 : 10, bottom: true }));
}));

// ==== Hexenturm, Idstein ==================================================================================================================
const hexenstein = mix(mix(STEIN.bruch, STEIN.gelbsand, 0.34), FASSADE.kalk, 0.12);
const hexenrot = mix(STEIN.rotsand, HOLZ.ochsenblut, 0.35);
const hexenschiefer = mix(DECKE.schiefer, DECKE.pech, 0.45);
const hexenbehang = mix(DECKE.schiefer, P.ink, 0.3);
const hexenfachwerk = mix(HOLZ.falun, HOLZ.ochsenblut, 0.45);

export const hexenturmIdstein = davorFrei(teil(38, 18, 46.6, b => {
  const { F, lod } = b;
  const seg = lod ? 12 : 24;
  const [tx, tz, y0] = [5.6, -10.2, 2.5];
  // Der Turm steht auf einer grünen Kuppe, vorn hält eine niedrige Mauer den Hang
  const grund = (rx, rz, y) => [Array.from({ length: 16 }, (_, i) => { const a = i * PI / 8; const [c, s] = [cos(a), sin(a)]; return [tx + 0.6 + Math.sign(c) * abs(c) ** 0.7 * rx, -9.3 + Math.sign(s) * abs(s) ** 0.7 * rz]; }), y];
  b.organisch(() => loft(F, [grund(12.4, 8.3, 0), grund(10.8, 7.9, 1.3), grund(8, 7.3, 2.5)], P.grass[2], { smooth: 0.5 }), RINDE);
  b.mauerwerk([hexenstein], () => {
    b.at(tx, y0, tz, 0, () => {
      F.lathe(0, 0, 0, [[6.35, -1.6], [6.3, 0], [6.1, 8.6]], hexenstein, { seg, top: false });
      F.lathe(0, 0, 0, [[5.98, 8.5], [5.85, 20]], hexenstein, { seg, top: false });
      F.lathe(0, 0, 0, [[6.36, 19.9], [6.4, 23.1]], hexenstein, { seg, top: false, bottom: true });
      F.lathe(0, 0, 0, [[3.9, 23.4], [3.9, 28.9]], hexenstein, { seg, top: false });
      F.lathe(0, 0, 0, [[4.16, 28.7], [4.2, 31.9]], hexenstein, { seg, top: false, bottom: true });
    });
    F.box(tx + 3.6, 0, -1.3, 17, 1.4, 0.6, hexenstein, { skip: 'b' });
    F.box(tx - 7.8, 0, -1.5, 3.6, 1.1, 0.6, hexenstein, { skip: 'b' });
  }, BRUCHSTEIN);
  b.at(tx, y0, tz, 0, () => {
    F.lathe(0, 0, 0, [[6.24, 8.4], [6, 8.75]], mix(hexenstein, FASSADE.kalk, 0.4), { seg, top: false, bottom: true });
    // Zwei Rundbogenfriese aus Kragsteinen tragen die vorstehenden Kränze
    const fries = (r, y, n, w, h) => { for (let i = 0; i < n; i++) b.at(0, 0, 0, (i + 0.5) * 2 * PI / n, () => { F.box(0, y, r, w, h * 0.45, 0.5, hexenrot, { skip: 'kt', bottom: true }); F.box(0, y + h * 0.45, r + 0.02, w * 1.5, h * 0.6, 0.56, hexenstein, { skip: 'kt', bottom: true }); }); };
    fries(5.9, 19, lod ? 16 : 34, 0.42, 1);
    fries(3.92, 28, lod ? 12 : 26, 0.38, 0.85);
    b.dach(() => {
      F.lathe(0, 0, 0, [[6.86, 22.86], [6.8, 23.06], [5.3, 23.9], [3.88, 24.4]], hexenschiefer, { seg, top: false, bottom: true });
      F.lathe(0, 0, 0, [[4.66, 31.66], [4.6, 31.86], [3.5, 33], [0.09, 40]], hexenschiefer, { seg, bottom: true });
    });
    // Kleine Fenster in Gewänden aus rotem Sandstein
    const loch = (a, r, y, w, h, rahmen = hexenrot) => b.at(0, 0, 0, a, () => { F.box(0, y - 0.18, r, w + 0.36, h + 0.36, 0.2, rahmen, { skip: 'k', bottom: true }); F.rect(0, y, r + 0.11, w, h, dunkel); });
    for (const a of [-1.3, -0.5, 0.12, 0.75, 1.4]) loch(a, 6.3, 21.2, 0.6, 0.75);
    for (const a of [-1.2, 0.1, 0.95]) { loch(a, 4.12, 30, 0.6, 0.8); loch(a, 3.84, 26, 0.6, 0.75); }
    for (const [a, r, y] of [[0.14, 5.82, 15.6], [0.68, 5.82, 15.3], [0.5, 6.1, 6.2], [-0.95, 5.88, 12], [0.85, 5.94, 10.2]]) loch(a, r, y, 0.28, 1, mix(hexenstein, STEIN.bruch, 0.4));
    if (!lod) for (let i = 0; i < 3; i++) b.at(0, 0, 0, [-0.35, 0.55, 1.25][i], () => b.xf([0, 33.3 + (i % 2) * 3, 3.1 - (i % 2) * 1.55], [-0.3, 0, 0], 1, () => { F.box(0, 0, 0, 0.5, 0.7, 0.7, hexenschiefer, { skip: 'kb' }); F.rect(0, 0.15, 0.36, 0.3, 0.42, FASSADE.zink); }));
    // Der Aborterker am oberen Kranz
    b.at(0, 0, 0, -0.16, () => { b.mauerwerk([hexenstein], () => F.box(-0.1, 20.3, 6.6, 1.2, 2.1, 0.8, hexenstein, { skip: 'k', bottom: true }), BRUCHSTEIN); F.box(-0.1, 19.7, 6.5, 0.9, 0.62, 0.6, hexenrot, { skip: 'k', bottom: true }); });
    // Vorn links steigt man durch einen verschieferten Anbau hinauf, er steht auf Fachwerk
    b.at(0, 0, 0, -0.42, () => {
      const [v, w] = [5.4, 3.9];
      F.box(0, -0.2, v + 0.9, w - 0.3, 3.1, 2.4, PUTZ.hell[3], { skip: 'kb' });
      b.at(0, 0, v + 2.1, 0, () => {
        for (const u of [-1.72, -0.55, 0.62, 1.72]) F.box(u, -0.2, 0.03, 0.2, 3, 0.1, laden, { skip: 'kb' });
        for (const [p, q] of [[-1.6, -0.65], [1.62, 0.72]]) F.extrude([[p - 0.1, 0], [p + 0.1, 0], [q + 0.1, 2.7], [q - 0.1, 2.7]], 0.02, 0.07, laden, { caps: 'f' });
        F.box(0.05, -0.1, 0.04, 0.95, 2.1, 0.06, HOLZ.ochsenblut, { skip: 'kb' });
      });
      F.box(0, 2.8, v + 0.9, w, 4.7, 2.7, hexenbehang, { skip: 'tk', bottom: true });
      F.box(0, 7.4, v + 0.9, w + 0.16, 0.2, 2.86, hexenschiefer, { skip: 'k', bottom: true });
      F.box(0, 7.56, v + 0.85, w - 0.12, 3.7, 2.56, hexenbehang, { skip: 'tk', bottom: true });
      b.dach(() => loft(F, [[recht(-w / 2 - 0.2, w / 2 + 0.2, v - 0.5, v + 2.4), 11.1], [recht(-w / 2 - 0.2, w / 2 + 0.2, v - 0.5, v + 2.4), 11.28], [recht(-1.1, 1.1, v - 0.5, v + 0.5), 13]], hexenschiefer, { smooth: 2, bottom: true }));
      for (const y of [4.6, 9]) b.at(0, 0, v + (y > 8 ? 2.13 : 2.25), 0, () => { F.box(-0.1, y, 0.02, 0.62, 0.85, 0.08, HOLZ.grau, { skip: 'k', bottom: true }); F.rect(-0.1, y + 0.1, 0.075, 0.42, 0.65, dunkel); });
    });
    // Kugel und Wetterfahne
    F.rod([0, 39.8, 0], [0, 43.8, 0], 0.06, LACK.graphit, { seg: 4 });
    F.ball(0, 40.5, 0, 0.42, hexenbehang, { ws: 8, hs: 6 });
    F.quad([0, 43, 0], [0.85, 43.15, 0], [0.85, 43.55, 0], [0, 43.7, 0], LACK.graphit, { beide: true });
    if (!lod) for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 4, () => F.rod([-0.45, 42.2, 0], [0.45, 42.2, 0], 0.03, LACK.graphit, { seg: 3 }));
  });
  // Links dahinter die Burg: Fachwerk in Rot über einem Erdgeschoss aus Bruchstein
  const [bx, bz, bh] = [-12.6, -10.4, 4.1];
  b.mauerwerk([hexenstein], () => F.box(bx, 0, bz, 2 * bh, 3.3, 11, hexenstein, { skip: 'tb' }), BRUCHSTEIN);
  F.extrude([[bx - bh - 0.15, 3.2], [bx + bh + 0.15, 3.2], [bx + bh + 0.15, 8.6], [bx, 14.3], [bx - bh - 0.15, 8.6]], bz - 5.6, bz + 5.65, PUTZ.hell[1]);
  const k = 5.7 / (bh + 0.15);
  const lage = (o, t) => [[bx - bh - 0.65, 8.6 - 0.5 * k + o], [bx - bh - 0.65, 8.6 - 0.5 * k + o - t], [bx, 14.3 + o - t * 1.3], [bx + bh + 0.65, 8.6 - 0.5 * k + o - t], [bx + bh + 0.65, 8.6 - 0.5 * k + o], [bx, 14.3 + o]];
  b.dach(() => F.extrude(lage(0.3, 0.24), bz - 6, bz + 6.1, hexenschiefer));
  const balken = (L, hoch) => {
    for (const [a, c, y] of L) F.box((a + c) / 2, y, 0.03, c - a, 0.22, 0.1, hexenfachwerk, { skip: 'k', bottom: true });
    for (const [u, a, c] of hoch) F.box(u, a, 0.035, 0.2, c - a, 0.1, hexenfachwerk, { skip: 'kb' });
  };
  const strebe = (p, y, q, z) => F.extrude([[p - 0.1, y], [p + 0.1, y], [q + 0.1, z], [q - 0.1, z]], 0.02, 0.07, hexenfachwerk, { caps: 'f' });
  b.at(bx, 0, bz + 5.65, 0, () => {
    balken([[-4.2, 4.2, 3.25], [-4.2, 4.2, 5.8], [-4.1, 4.1, 8.5], [-2.3, 2.3, 11]], [...[-4.1, -2.7, -1.1, 1.1, 2.7, 4.1].map(u => [u, 3.4, 8.5]), ...[-2.3, -0.9, 0.9, 2.3].map(u => [u, 8.7, 11.1]), [0, 11.2, 13.5]]);
    for (const s of [-1, 1]) { strebe(s * 4, 3.5, s * 2.8, 5.8); strebe(s * 4, 8.5, s * 2.8, 6.05); strebe(s * 2.2, 8.7, s * 1, 11); }
    for (const [u, y] of [[-1.9, 4.2], [0, 4.2], [1.9, 4.2], [-1.9, 6.7], [0, 6.7], [1.9, 6.7], [0, 9.2]]) sprossenfenster(b, u, y, 0.95, 1.25, FASSADE.weiss);
    F.extrude(arch(0, 2.4, 0, 2.7, lod ? 5 : 10), 0, 0.06, hexenrot, { caps: 'f' });
    F.extrude(arch(0, 1.9, 0, 2.4, lod ? 5 : 10), 0.07, 0.08, laden, EBEN);
  });
  for (const [s, x] of [[1, bx + bh + 0.15], [-1, bx - bh - 0.15]]) b.at(x, 0, bz, s * PI / 2, () => {
    balken([[-5.6, 5.6, 3.25], [-5.6, 5.6, 5.8]], [-5.5, -3.3, -1.1, 1.1, 3.3, 5.5].map(u => [u, 3.4, 8.2]));
    for (const u of [-2.2, 2.2]) for (const y of [4.2, 6.6]) sprossenfenster(b, u, y, 0.95, 1.2, FASSADE.weiss);
  });
  // Dazwischen das runde Treppentürmchen mit seiner geschweiften Haube
  b.mauerwerk([hexenstein], () => F.cyl(-6.6, 0, -6.2, 1.75, 1.7, 8.4, hexenstein, { seg: lod ? 8 : 16, top: false }), BRUCHSTEIN);
  b.dach(() => F.lathe(-6.6, 0, -6.2, [[2.1, 8.3], [2.06, 8.46], [1.95, 9.2], [1.35, 10], [0.5, 10.7], [0.2, 11.4], [0.05, 12.2]], hexenschiefer, { seg: lod ? 8 : 16, bottom: true }));
  for (const y of [2.6, 5.8]) b.at(-6.6, 0, -6.2, -0.2, () => { F.box(0, y, 1.72, 0.7, 1, 0.16, hexenrot, { skip: 'k', bottom: true }); F.rect(0, y + 0.15, 1.81, 0.36, 0.7, dunkel); });
  for (const [x, z, r] of [[-1.6, -2.9, 1.3], [-3.8, -3.6, 1.1], [1.6, -2.4, 1], [13, -3.4, 1.5], [15.9, -4.6, 1.4], [10.2, -2.6, 1], [-17.6, -3.6, 1]]) busch(b, x, (abs(x - 6) < 9 ? 1 : 0.2) + r * 0.45, z, r);
}));

// ==== St. Kastor, Kehrig ==================================================================================================================
const kehrigstein = mix(mix(STEIN.bruch, STEIN.hellsand, 0.3), STEIN.schiefer, 0.2);
const kehrigbasalt = mix(STEIN.schiefer, P.ink, 0.35);
const kehrighell = mix(kehrigstein, FASSADE.kalk, 0.45);
const kehrigschiefer = mix(DECKE.schiefer, LACK.taube, 0.2);

export const kirchturmKehrig = davorFrei(teil(20, 18.2, 46.2, b => {
  const { F, lod } = b;
  const [tz, halb] = [-6.4, 3.7];
  b.mauerwerk([kehrigstein], () => {
    // Der Turm springt in drei Stufen zurück, zwei Strebepfeiler stehen an jeder Ecke
    F.box(0, 0, tz, 2 * halb + 0.7, 11.2, 2 * halb + 0.7, kehrigstein, { skip: 'tb' });
    F.box(0, 11, tz, 2 * halb + 0.3, 8, 2 * halb + 0.3, kehrigstein, { skip: 'tb' });
    F.box(0, 18.9, tz, 2 * halb, 5.9, 2 * halb, kehrigstein, { skip: 'tb' });
    b.at(0, 0, tz, 0, () => {
      for (const ry of [0, PI / 2, -PI / 2]) b.at(0, 0, 0, ry, () => beide(s => {
        b.at(s * (halb - 0.55), 0, 0, PI / 2, () => F.extrude([[-halb, 0], [-halb - 1.5, 0], [-halb - 1.5, 9.6], [-halb - 1, 11], [-halb - 1, 17.6], [-halb - 0.55, 18.8], [-halb - 0.55, 22.4], [-halb + 0.05, 23.8]].map(([u, v]) => [u, v]), -0.62, 0.62, kehrigstein));
      }));
      loft(F, [[acht(3.35, 0, 0), 24.6], [acht(3.35, 0, 0), 32]], kehrigstein, { top: false });
    });
    // Dahinter das breite Langhaus unter einem Dach
    F.extrude([[-8.6, 0], [8.6, 0], [8.6, 8.4], [0, 17.4], [-8.6, 8.4]], -17.9, -9.6, kehrigstein);
  }, BRUCHSTEIN);
  const k = 9 / 8.6;
  const lage = (o, t) => [[-9.1, 8.4 - 0.5 * k + o], [-9.1, 8.4 - 0.5 * k + o - t], [0, 17.4 + o - t * 1.3], [9.1, 8.4 - 0.5 * k + o - t], [9.1, 8.4 - 0.5 * k + o], [0, 17.4 + o]];
  b.dach(() => F.extrude(lage(0.3, 0.24), -18.1, -9.25, kehrigschiefer));
  for (const [y, v] of [[11.05, 0.35], [18.75, 0.16]]) F.box(0, y, tz, 2 * halb + 2 * v + 0.36, 0.28, 2 * halb + 2 * v + 0.36, kehrigbasalt, { bottom: true });
  F.box(0, 24.6, tz, 2 * halb + 0.44, 0.3, 2 * halb + 0.44, kehrigbasalt, { bottom: true });
  b.at(0, 0, tz, 0, () => {
    // Vorn Portal, Maßwerkrose, Spitzbogenfenster und die Uhr aus hellen Ziffern
    b.at(0, 0, halb + 0.35, 0, () => {
      F.extrude(arch(0, 3.1, 0, 5.1, lod ? 4 : 8, true), 0, 0.1, kehrigbasalt, { caps: 'f' });
      F.extrude(arch(0, 2.3, 0, 4.4, lod ? 4 : 8, true), 0.11, 0.12, laden, EBEN);
      if (!lod) F.box(0, 0, 0.13, 0.08, 3.6, 0.06, kehrigbasalt, { skip: 'kb' });
      const n = lod ? 12 : 24;
      F.extrude(ngon(n, 1.75, 0, 0, 0, 0, 8.6), 0, 0.1, kehrighell, { caps: 'f' });
      b.G.extrude(ngon(n, 1.4, 0, 0, 0, 0, 8.6), 0.11, 0.12, dunkel, { ...EBEN, licht: true });
      for (let i = 0; i < 6; i++) b.xf([0, 8.6, 0.14], [0, 0, i * PI / 3], 1, () => { F.box(0, 0.3, 0, 0.12, 1.12, 0.1, kehrigbasalt, { skip: 'kb' }); if (!lod) b.xf([0, 0.86, 0], [0, 0, 0], 1, () => F.torus(0.45, 0.02, 0, 0.3, 0.05, kehrigbasalt, { seg: 10, tube: 3 })); });
      if (!lod) F.torus(0, 8.6, 0.13, 0.34, 0.07, kehrigbasalt, { seg: 12, tube: 3 });
    });
    b.at(0, 0, halb + 0.15, 0, () => { bogen(b, 0, 13.2, 1.25, 3.9, kehrigbasalt, { spitz: true, rand: 0.24, licht: true }); });
    seiten(b, halb, i => b.at(0, 21.8, 0.03, 0, () => {
      const strich = (a, r0, r1, t, z = 0) => b.xf([0, 0, z], [0, 0, -a], 1, () => F.box(0, r0, 0, t, r1 - r0, 0.06, FASSADE.creme, { skip: 'k', bottom: true }));
      for (let j = 0; j < 12; j += lod ? 3 : 1) strich(j * PI / 6, 0.78, 1.16, 0.2);
      if (i < 2) { strich(-PI / 3, -0.1, 0.55, 0.14, 0.05); strich(PI / 2.6, -0.1, 0.8, 0.1, 0.1); }
    }));
    beide(s => b.at(0, 0, 0, s * PI / 2, () => b.at(0, 0, halb + 0.15, 0, () => bogen(b, 0, 13.2, 1.25, 3.9, kehrigbasalt, { spitz: true, rand: 0.24, licht: true }))));
    // Die achteckige Glockenstube mit Schallläden, an den vier Ecken des Turms kleine Fialen
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * PI / 4, () => b.at(0, 0, 3.35, 0, () => {
      bogen(b, 0, 26, 0.95, 4.7, kehrighell, { spitz: true, rand: 0.2, laeden: 9 });
      b.at(0, 0, 0, 0, () => F.box(1.39, 24.9, -0.05, 0.42, 5.2, 0.36, kehrigstein, { skip: 'kb' }));
    }));
    for (const [a, c] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      F.box(a * 3.2, 24.9, c * 3.2, 0.66, 3.2, 0.66, kehrigbasalt, { skip: 'b' });
      F.frust(a * 3.2, 28.1, c * 3.2, 0.86, 0.86, 0.06, 0.06, 2.9, kehrigbasalt);
      F.ball(a * 3.2, 31.1, c * 3.2, 0.24, kehrigbasalt, { ws: 6, hs: 4 });
    }
    b.dach(() => loft(F, [[acht(3.86, 0, 0), 31.8], [acht(3.82, 0, 0), 32], [acht(2.75, 0, 0), 33.3], [acht(1.7, 0, 0), 37], [acht(0.07, 0, 0), 43]], kehrigschiefer, { smooth: 2, bottom: true, top: false }));
    F.cyl(0, 42, 0, 0.2, 0.07, 2.1, DECKE.zinn, { seg: 6 });
    F.ball(0, 44.1, 0, 0.26, LACK.graphit, { ws: 7, hs: 5 });
    F.rod([0, 44, 0], [0, 46.1, 0], 0.05, LACK.graphit, { seg: 4 });
    F.rod([-0.5, 45.2, 0], [0.5, 45.2, 0], 0.05, LACK.graphit, { seg: 4 });
  });
  // Neben dem Turm je ein Spitzbogenfenster in der Stirn der Seitenschiffe
  b.at(0, 0, -9.6, 0, () => beide(s => bogen(b, s * 6.7, 2.4, 1.15, 4.2, kehrighell, { spitz: true, rand: 0.22, licht: true })));
  beide(s => b.at(s * 8.6, 0, -13.7, s * PI / 2, () => { for (const u of [-2.2, 1.9]) bogen(b, u, 2.4, 1.15, 4.2, kehrighell, { spitz: true, rand: 0.22, licht: true }); }));
  for (const [x, z, r] of [[-7.4, -3.4, 1.5], [-5.4, -2.2, 1.1], [7, -3, 1.3], [8.8, -4.6, 1]]) busch(b, x, r * 0.55, z, r);
}));

// ==== Mühlenturm, Kranenburg ==============================================================================================================
const kranichrot = mix(BACKSTEINE.backstein[2], BACKSTEINE.klinker[3], 0.45);
const kranichschiefer = mix(mix(DECKE.pech, DECKE.schiefer, 0.35), P.ink, 0.18);
const kranichladen = mix(HOLZ.ochsenblut, FASSADE.rosenstein, 0.35);
const kranichpfanne = mix(DECKE.anthrazit, DECKE.braun, 0.35);

export const muehlenturmKranenburg = davorFrei(teil(42, 16, 27.6, b => {
  const { F, lod } = b;
  const seg = lod ? 12 : 28;
  const [tx, tz] = [1.6, -7.6];
  b.mauerwerk([kranichrot], () => {
    F.lathe(tx, 0, tz, [[4.85, 0], [4.7, 2], [4.6, 17.2]], kranichrot, { seg, top: false });
    F.lathe(tx, 0, tz, [[4.84, 17.1], [4.88, 18.3]], kranichrot, { seg, bottom: true });
    // Rechts schließt die Stadtmauer an, links stehen die kleinen Häuser der Mühlenstraße an ihr
    F.box(13.3, 0, -9.4, 15, 5.2, 0.9, kranichrot, { skip: 'b' });
    F.box(-4.6, 0, -9.4, 4.4, 4.6, 0.9, kranichrot, { skip: 'b' });
    F.box(-13.6, 0, -9.6, 14.4, 3.7, 7.6, kranichrot, { skip: 'tb' });
    for (const [x, s] of [[-20.8, -1], [-6.4, 1]]) b.at(x, 0, -9.6, s * PI / 2, () => F.extrude([[-3.8, 3.6], [3.8, 3.6], [0, 7.7]], -0.3, 0, kranichrot, { caps: 'f' }));
  }, BACKSTEIN);
  F.box(13.3, 5.18, -9.4, 15.1, 0.16, 1.16, mix(kranichrot, DECKE.pech, 0.45), { bottom: true });
  F.box(-4.6, 4.58, -9.4, 4.5, 0.16, 1.16, mix(kranichrot, DECKE.pech, 0.45), { bottom: true });
  langdach(b, -20.95, -6.25, -9.6, 3.8, 3.7, 8, kranichpfanne, 0.4);
  F.box(-16.8, 7, -9.9, 0.9, 1.9, 0.7, kranichrot, { skip: 'b' });
  b.at(0, 0, -5.8, 0, () => {
    for (const u of [-19.3, -16.9, -12.9, -8.1]) sprossenfenster(b, u, 1, 1.15, 1.5, FASSADE.weiss, { quer: [0.64] });
    for (const u of [-14.9, -10.2]) { F.box(u, 0, 0.03, 1.15, 2.4, 0.1, FASSADE.weiss, { skip: 'kb' }); F.rect(u, 0.05, 0.09, 0.95, 2.25, u < -12 ? LACK.tanne : HOLZ.teer); }
    for (const u of [-17.6, -11.4]) { F.box(u, 4, -1.35, 1.5, 1.25, 1.9, kranichpfanne, { skip: 'kb' }); b.dach(() => F.box(u, 5.25, -1.3, 1.8, 0.14, 2.2, mix(kranichpfanne, DECKE.zinn, 0.4), { bottom: true })); b.at(u, 0, -0.4, 0, () => sprossenfenster(b, 0, 4.25, 1.1, 0.8, FASSADE.weiss, { quer: [] })); }
  });
  b.at(tx, 0, tz, 0, () => {
    // Unter dem Dach ein Fries aus spitzen Bögen
    const n = lod ? 16 : 32;
    for (let i = 0; i < n; i++) b.at(0, 0, 0, (i + 0.5) * 2 * PI / n, () => F.extrude([[-0.46 * 32 / n, 17.14], [-0.3 * 32 / n, 16.5], [0, 16.05], [0.3 * 32 / n, 16.5], [0.46 * 32 / n, 17.14]], 4.5, 4.76, mix(kranichrot, BACKSTEINE.klinker[2], 0.5), { caps: 'f' }));
    // Die Haube der früheren Mühle steigt in zwei Glocken an, achteckig und mit Schiefer gedeckt
    b.dach(() => {
      loft(F, [[acht(4.72, 0, 0), 18.2], [acht(4.66, 0, 0), 18.4], [acht(4.25, 0, 0), 20.3], [acht(3.45, 0, 0), 22], [acht(2.66, 0, 0), 22.6], [acht(2.3, 0, 0), 24], [acht(1.6, 0, 0), 25], [acht(0.5, 0, 0), 25.4]], kranichschiefer, { smooth: 2, bottom: true });
    });
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * PI / 4 + 0.001, () => b.at(0, 19.1, 4.4, 0, () => {
      if (i % 2 && lod) return;
      F.extrude([[-0.95, 0], [0.95, 0], [0, 1.05]], -0.9, 0.2, kranichladen);
      F.extrude([[-0.6, 0.12], [0.6, 0.12], [0, 0.78]], 0.21, 0.22, FASSADE.weiss, EBEN);
      F.extrude([[-0.42, 0.18], [0.42, 0.18], [0, 0.64]], 0.23, 0.24, dunkel, EBEN);
    }));
    b.at(0, 0, 0, 0.78, () => b.xf([0, 23.1, 2.42], [-0.25, 0, 0], 1, () => { F.box(0, 0, -0.03, 0.75, 1, 0.36, FASSADE.weiss, { skip: 'k', bottom: true }); F.rect(0, 0.14, 0.16, 0.5, 0.72, dunkel); }));
    // Auf der Spitze steht der Kranich, das Wappentier der Stadt
    F.cyl(0, 25.3, 0, 0.3, 0.06, 1.3, kranichschiefer, { seg: 8 });
    const gruen = mix(P.patina, DECKE.kupfer, 0.5);
    F.extrude([[-0.02, 26.5], [0.06, 26.5], [0.08, 26.9], [0.42, 26.9], [0.5, 27.12], [0.1, 27.22], [-0.1, 27.2], [-0.16, 27.5], [-0.42, 27.46], [-0.24, 27.38], [-0.2, 27.05], [-0.04, 26.9]], -0.05, 0.05, gruen);
    // Drei Fenster übereinander, die Läden sind rot und weiß gestreift
    const oeffnung = (a, y, w, h, laeden) => b.at(0, 0, 0, a, () => b.at(0, 0, 4.6, 0, () => {
      sprossenfenster(b, 0, y, w, h, FASSADE.weiss, { quer: h > 1.4 ? [0.33, 0.66] : [0.5] });
      if (!laeden) return;
      beide(s => {
        const [u, t] = [s * (w / 2 + 0.44), 0.56];
        b.at(u, y - 0.1, 0.02, s * 0.14, () => {
          // (die Wand ist rund, von der Seite sieht man hinter den Laden)
          F.box(0, 0, 0, t, h + 0.2, 0.1, FASSADE.weiss, { bottom: true });
          const m = lod ? 2 : 4;
          for (let i = 0; i < m; i++) { const [v, d] = [i * (h + 0.1) / m, (h + 0.1) / m * 0.5]; F.extrude([[-t / 2, v + (s > 0 ? 0 : 0.12)], [t / 2, v + (s > 0 ? 0.12 : 0)], [t / 2, v + d + (s > 0 ? 0.12 : 0)], [-t / 2, v + d + (s > 0 ? 0 : 0.12)]], 0.055, 0.07, kranichladen, { caps: 'f' }); }
        });
      });
    }));
    for (const a of [0.3, -1.25, 1.75]) { oeffnung(a, 14, 1.05, 1.6, true); oeffnung(a, 10.2, 0.62, 1.2, true); oeffnung(a, 6.3, 0.62, 1.2, false); }
    // Ein kleiner Balkon an der rechten Seite, unten die Tür
    b.at(0, 0, 0, 1.3, () => { F.box(0, 7.9, 5.2, 1.5, 0.14, 1.3, LACK.graphit, { bottom: true }); for (const u of [-0.7, 0.7]) F.box(u, 8, 5.8, 0.06, 1, 0.06, LACK.graphit, { skip: 'b' }); F.box(0, 8.95, 5.8, 1.5, 0.06, 0.06, LACK.graphit, { bottom: true }); });
    b.at(0, 0, 0, -0.1, () => b.at(0, 0, 4.78, 0, () => { F.box(0, 0, 0, 1.5, 2.5, 0.16, mix(kranichrot, DECKE.pech, 0.4), { skip: 'kb' }); F.rect(0, 0, 0.09, 1.1, 2.25, HOLZ.teer); if (!lod) for (let i = 0; i < 4; i++) F.extrude([[-0.52, 0.3 + i * 0.5], [-0.46, 0.25 + i * 0.5], [0.02, 0.7 + i * 0.5], [-0.04, 0.75 + i * 0.5]].filter(([, v]) => v < 2.2), 0.1, 0.11, laden, EBEN); }));
    // Helle Steine zeichnen links eine kleine Windmühle in die Wand
    if (!lod) b.at(0, 0, 0, -0.42, () => b.at(0, 12.6, 4.63, 0, () => { const hell = BACKSTEINE.backstein[0]; for (const a of [PI / 4, -PI / 4]) b.xf([0, 0.5, 0], [0, 0, a], 1, () => F.box(0, -0.95, 0.01, 0.13, 1.9, 0.05, hell, { skip: 'k', bottom: true })); beide(s => F.extrude([[s * 0.36, -1.3], [s * 0.24, -1.3], [s * 0.16, 0], [s * 0.26, 0]], 0, 0.035, hell, { caps: 'f' })); }));
  });
  // Ein paar Sträucher am Fuß der Mauer
  for (const [x, z, r] of [[-3.8, -4.6, 1.5], [8.6, -7.6, 1.2], [11, -7.8, 0.9], [17.4, -7.7, 1.3], [19.4, -8, 0.9]]) busch(b, x, r * 0.55, z, r);
}));

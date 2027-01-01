// Fünf Häuser, die man an ihrer Schauseite erkennt (#680, Runde 6): das Residenzschloss in Bad Arolsen, das Badehaus in Bad Salzig, das Neue
// Rathaus in Bühl, Rathaus und Schule in Burnhaupt-le-Haut und das Vichy Catalan in Caldes de Malavella. Bis zum 1.1.2027 stand an vier
// Orten dasselbe Palais mit Säulen und Uhr, in Caldes zwei Wehrtürme mit Lauben dazwischen. Vorbilder und was fehlt: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { QUADER, RINDE } from '../../curve.js';
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { abs, cos, sin, max, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.4);
const ring = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);
const vier = (r, x, z) => acht(1, 0, 0).map(([u, v]) => { const k = r / max(abs(u), abs(v)); return [x + u * k, z + v * k]; });

/** Fenster in einem Gewände aus Stein, mit Kreuz und Sprossen. o.bogen: oben rund, o.rahmen: Farbe der Flügel. */
function steinfenster(b, x, y, w, h, stein, o = {}) {
  const { F, G, lod } = b;
  const r = o.rahmen ?? FASSADE.weiss;
  const e = o.rand ?? 0.24;
  const n = lod ? 5 : 8;
  if (o.bogen) { F.extrude(arch(x, w + 2 * e, y - e * 0.6, h + e * 1.6, n), 0, 0.09, stein, { caps: 'f' }); F.extrude(arch(x, w, y, h, n), 0.095, 0.1, r, EBEN); G.extrude(arch(x, w - 0.16, y + 0.08, h - 0.16, n), 0.105, 0.11, dunkel, { ...EBEN, licht: b.brennt(x, y) }); }
  else { F.box(x, y - e * 0.6, 0.01, w + 2 * e, h + e * 1.6, 0.16, stein, { skip: 'k', bottom: true }); F.rect(x, y, 0.095, w, h, r); G.rect(x, y + 0.08, 0.1, w - 0.16, h - 0.16, dunkel, { licht: b.brennt(x, y) }); }
  if (o.bank !== false) F.box(x, y - e * 0.6 - 0.12, 0.06, w + 2 * e + 0.16, 0.14, 0.24, stein, { skip: 'k', bottom: true });
  if (lod) return;
  F.rect(x, y, 0.115, 0.1, h - (o.bogen ? 0.1 : 0), r);
  F.rect(x, y + h * 0.64, 0.12, w, 0.1, r);
  if (o.sprossen !== false) for (const t of [0.22, 0.43]) F.rect(x, y + h * t, 0.117, w, 0.05, r);
}
/** Mansarddach über dem Rechteck x0 … x1, z0 … z1: unten steil bis zum Knick, oben flach bis zum First. */
function mansarde(b, [x0, x1, z0, z1], y, knick, first, farbe, { ein = 1.1, ueber = 0.4, grat = null, oben = farbe } = {}) {
  const zm = (z0 + z1) / 2;
  const g = grat ?? Math.min(z1 - z0, x1 - x0) / 2;
  const laengs = x1 - x0 >= z1 - z0;
  const spitze = laengs ? ring(x0 + g, x1 - g, zm - 0.05, zm + 0.05) : ring((x0 + x1) / 2 - 0.05, (x0 + x1) / 2 + 0.05, z0 + g, z1 - g);
  b.dach(() => loft(b.F, [[ring(x0 - ueber, x1 + ueber, z0 - ueber, z1 + ueber), y], [ring(x0 + ein * 0.55, x1 - ein * 0.55, z0 + ein * 0.55, z1 - ein * 0.55), y + (knick - y) * 0.5], [ring(x0 + ein, x1 - ein, z0 + ein, z1 - ein), knick]], farbe, { top: false, bottom: true }));
  b.F.extrude([[x0 + ein - 0.2, knick - 0.05], [x1 - ein + 0.2, knick - 0.05], [x1 - ein + 0.2, knick + 0.1], [x0 + ein - 0.2, knick + 0.1]], z0 + ein - 0.2, z1 - ein + 0.2, oben);
  b.dach(() => loft(b.F, [[ring(x0 + ein - 0.25, x1 - ein + 0.25, z0 + ein - 0.25, z1 - ein + 0.25), knick + 0.1], [spitze, first]], oben, { top: false, bottom: true }));
}
/** Gaube im steilen Teil eines Mansarddachs, das Fenster bei z = 0. */
function dachgaube(b, x, y, w, h, tief, wand, dach, rund = true) {
  const { F, lod } = b;
  F.box(x, y, -tief / 2, w + 0.5, h + 0.2, tief, wand, { skip: 'bk' });
  F.rect(x, y + 0.14, 0.01, w, h - 0.1, FASSADE.weiss); F.rect(x, y + 0.2, 0.02, w - 0.14, h - 0.22, dunkel);
  if (!lod) { F.rect(x, y + 0.2, 0.03, 0.08, h - 0.22, FASSADE.weiss); F.rect(x, y + h * 0.58, 0.03, w, 0.07, FASSADE.weiss); }
  const n = lod ? 4 : 7;
  b.dach(() => F.extrude(rund ? [[x - w / 2 - 0.38, y + h + 0.1], [x + w / 2 + 0.38, y + h + 0.1], ...Array.from({ length: n }, (_, i) => { const a = PI * (i + 0.5) / n; return [x + cos(a) * (w / 2 + 0.38), y + h + 0.12 + sin(a) * 0.5]; })] : [[x - w / 2 - 0.4, y + h + 0.1], [x + w / 2 + 0.4, y + h + 0.1], [x, y + h + 0.75]], -tief, 0.16, dach));
}
/** Schornstein aus Stein mit Abdeckung. */
const esse = (b, x, y, z, h, farbe) => { b.F.box(x, y, z, 0.95, h, 0.75, farbe, { skip: 'b' }); b.F.box(x, y + h, z, 1.2, 0.24, 1, farbe, { bottom: true }); };

// ==== Residenzschloss in Bad Arolsen ======================================================================================================
const schlossgelb = mix(LACK.ocker, LACK.sonne, 0.55);
const schlossstein = mix(STEIN.rotsand, STEIN.feldstein, 0.55);
const schlossdach = DECKE.schiefer;

/** Zwei Geschosse mit Ecklisenen, Gesimsen und n Achsen in der Ebene z = 0; unten rund, wo es der Hof so zeigt. */
function schlosswand(b, w, n, { rund = false, tuer = -1, breit = 1, ecken = true } = {}) {
  const { F } = b;
  for (const [y, h, d] of [[0, 0.7, 0.24], [4.05, 0.45, 0.2], [7.5, 0.5, 0.36]]) F.box(0, y, 0.02, w + 0.1, h, d, schlossstein, { skip: y ? 'k' : 'kb', bottom: y > 0 });
  if (ecken) beide(s => F.box(s * (w / 2 - 0.33), 0.7, 0.03, 0.7, 6.85, 0.16, schlossstein, { skip: 'kb' }));
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w - (ecken ? 2 : 0.4)) / n;
    steinfenster(b, x, 4.95, breit, 1.95, schlossstein, { rand: 0.15 });
    if (i === tuer) continue;
    steinfenster(b, x, 1.25, breit, rund ? 2.4 : 2, schlossstein, { bogen: rund, rand: 0.15 });
  }
}

export const schlossArolsen = davorFrei(teil(45, 18, 17.5, b => {
  const { F, lod } = b;
  // Hinten der Hauptbau: in der Mitte ganz aus Stein und ein Geschoss höher, mit dem Dreiecksgiebel
  const hof = -12.4;
  F.box(0, 0, hof - 2.6, 20, 7.9, 5.2, schlossgelb, { skip: 'tbk' });
  mansarde(b, [-9.8, 9.8, hof - 5.1, hof], 7.95, 10.6, 12.2, schlossdach, { ein: 0.9 });
  beide(s => b.at(s * 7.05, 0, hof, 0, () => { schlosswand(b, 5.1, 3, { rund: true, breit: 0.95, ecken: false }); for (const u of [-1.55, 0, 1.55]) b.at(0, 0, 0.1, 0, () => dachgaube(b, u, 8.4, 0.66, 1.15, 1.4, schlossstein, schlossdach)); }));
  const [mw, mh] = [9, 9.7];
  F.box(0, 0, hof - 1.6, mw, mh, 4.6, schlossstein, { skip: 'tbk' });
  b.at(0, 0, hof + 0.7, 0, () => {
    for (const [y, h, d] of [[0, 0.7, 0.24], [4.05, 0.4, 0.3], [9.2, 0.46, 0.6]]) F.box(0, y, 0.02, mw + 0.2, h, d, mix(schlossstein, STEIN.sandstein, 0.3), { skip: y ? 'k' : 'kb', bottom: y > 0 });
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 1.66;
      steinfenster(b, x, 1.1, 0.9, 2.5, schlossstein, { bogen: true, bank: false }); steinfenster(b, x, 4.75, 0.9, 2, mix(schlossstein, STEIN.sandstein, 0.3)); steinfenster(b, x, 7.75, 0.86, 1, mix(schlossstein, STEIN.sandstein, 0.3), { sprossen: false });
    }
    for (const u of [-4.2, -2.5, -0.83, 0.83, 2.5, 4.2]) F.box(u, 4.45, 0.05, 0.5, 4.75, 0.2, mix(schlossstein, STEIN.sandstein, 0.2), { skip: 'kb' });
    F.extrude([[-mw / 2 - 0.2, 9.7], [mw / 2 + 0.2, 9.7], [0, 12.2]], -1, 0.15, schlossstein);
    beide(s => F.extrude([[s * (mw / 2 + 0.35), 9.7], [s * (mw / 2 + 0.35), 10.05], [0, 12.6], [0, 12.2]], -1, 0.45, mix(schlossstein, STEIN.sandstein, 0.3)));
    if (!lod) { F.disc(0, 10.7, 0.17, 0.5, STEIN.sandstein, { seg: 12 }); beide(s => { for (const [u, v, r] of [[1, 10.35, 0.36], [1.8, 10.2, 0.28], [0.75, 10.95, 0.24]]) F.disc(s * u, v, 0.17, r, mix(schlossstein, STEIN.sandstein, 0.55), { seg: 9 }); }); }
    beide(s => b.xf([s * 3.6, 10.9, -0.6], [0, 0, 0], 1, () => { F.box(0, -0.9, -0.5, 1.5, 1.8, 1.2, schlossstein, { skip: 'b' }); F.disc(0, 0.1, 0.11, 0.42, mix(DECKE.kupfer, FASSADE.weiss, 0.2), { seg: 12 }); }));
  });
  b.dach(() => loft(F, [[ring(-4.95, 4.95, hof - 4.4, hof + 0.5), 9.9], [ring(-4, 4, hof - 3.7, hof - 0.5), 12.2], [ring(-3.8, 3.8, hof - 3.5, hof - 0.7), 12.3], [ring(-0.1, 0.1, hof - 2.2, hof - 2), 14.4]], schlossdach, { bottom: true, top: false }));
  F.lathe(0, 14.3, hof - 2.1, [[0.34, 0], [0.16, 0.3], [0.3, 0.7], [0.08, 1]], LACK.graphit, { seg: 7 });
  F.rod([0, 15, hof - 2.1], [0, 17.4, hof - 2.1], 0.04, LACK.graphit, { seg: 4 });
  for (const x of [-7.4, -5.2, 5.2, 7.4]) esse(b, x, 10.9, hof - 2.6, 2.1, schlossstein);
  // Links und rechts ziehen die Flügel bis an den Platz vor, jeder endet in einem Pavillon mit rundem Giebel
  beide(s => {
    const [x, vorn, w] = [s * 13.7, -1.6, 8];
    F.box(x, 0, (vorn + hof - 5) / 2, w, 7.9, vorn - hof + 5, schlossgelb, { skip: 'tbk' });
    b.at(x, 0, vorn, 0, () => {
      schlosswand(b, w, 3, { tuer: 1, breit: 1.1 });
      // Die Tür mit ihrem gebogenen Giebel
      F.box(0, 0, 0.1, 2, 3.5, 0.3, schlossstein, { skip: 'kb' }); F.box(0, 0.1, 0.27, 1.25, 2.75, 0.06, mix(schlossgelb, FASSADE.creme, 0.25), { skip: 'k' }); F.box(0, 0.1, 0.305, 0.06, 2.75, 0.02, schlossstein, { skip: 'k' });
      const n = lod ? 5 : 9;
      F.extrude([[-1.25, 3.4], [1.25, 3.4], ...Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [cos(a) * 1.25, 3.5 + sin(a) * 0.55]; })], 0, 0.5, mix(schlossstein, STEIN.sandstein, 0.25), { caps: 'f' });
      const bogen = (r, k, y) => Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [cos(a) * r, y + sin(a) * k]; });
      F.extrude([[-3.5, 8.03], [3.5, 8.03], ...bogen(3.5, 2, 8.05)], -1.4, 0.05, schlossstein);
      F.extrude([...bogen(3.75, 2.25, 8.03), ...bogen(3.2, 1.75, 8.03).reverse()], -1.4, 0.36, mix(schlossstein, STEIN.sandstein, 0.35), { caps: 'f' });
      if (!lod) { F.disc(0, 8.9, 0.07, 0.55, STEIN.sandstein, { seg: 12 }); beide(k => { for (const [u, v, r] of [[1.1, 8.55, 0.4], [2, 8.4, 0.3]]) F.disc(k * u, v, 0.07, r, mix(schlossstein, STEIN.sandstein, 0.55), { seg: 9 }); }); }
    });
    mansarde(b, [x - w / 2, x + w / 2, vorn - 6.6, vorn], 7.95, 10.9, 12.6, schlossdach, { ein: 1 });
    F.lathe(x, 12.3, vorn - 3.3, [[0.34, 0], [0.2, 0.3], [0.42, 0.75], [0.3, 1], [0.1, 1.3]], DECKE.kupfer, { seg: 8 });
    // Im Hof die lange Seite des Flügels
    mansarde(b, [x - w / 2 + 0.3, x + w / 2 - 0.3, hof - 5, vorn - 6.3], 7.95, 10.4, 11.6, schlossdach, { ein: 0.9, grat: 2.4 });
    b.at(x - s * w / 2, 0, (vorn + hof + 0.7) / 2, -s * PI / 2, () => {
      schlosswand(b, vorn - hof - 0.9, 5, { rund: true });
      for (const u of [-3.9, -2, 2, 3.9]) b.at(0, 0, -0.1, 0, () => dachgaube(b, u, 8.4, 0.66, 1.15, 1.3, schlossstein, schlossdach));
    });
    for (const z of [vorn - 5.6, vorn - 8.2]) esse(b, x - s * 1.8, 10.6, z, 1.9, schlossstein);
    // Außen: das steinerne Zwischenstück mit der Durchfahrt, dahinter der höhere Pavillon und der niedrige Anbau
    const u = s * 19.1;
    F.box(u, 0, -5.6, 2.9, 7.4, 5, schlossstein, { skip: 'tbk' });
    F.box(u, 7.35, -5.6, 3.1, 0.35, 5.2, mix(schlossstein, STEIN.sandstein, 0.3), { bottom: true });
    b.at(u, 0, -3.1, 0, () => { steinfenster(b, 0, 0.5, 1.5, 2.9, mix(schlossstein, STEIN.sandstein, 0.25), { bogen: true, bank: false }); for (const q of [-0.62, 0.62]) steinfenster(b, q, 4.9, 0.8, 1.9, mix(schlossstein, STEIN.sandstein, 0.25), { rand: 0.14 }); });
    F.box(s * 19.3, 0, -11.4, 5.4, 8.3, 6.6, schlossgelb, { skip: 'tbk' });
    mansarde(b, [s * 19.3 - 2.7, s * 19.3 + 2.7, -14.7, -8.1], 8.3, 11, 12.4, schlossdach, { ein: 0.9 });
    b.at(0, 0, -8, 0, () => { for (const q of [-1.3, 0.1, 1.5]) dachgaube(b, s * 19.3 + q, 8.75, 0.62, 1.1, 1.2, schlossstein, schlossdach); });
    esse(b, s * 19.3, 12, -11.4, 1.5, schlossstein);
    F.box(s * 21.5, 0, -4.6, 1.9, 4.6, 5.6, schlossgelb, { skip: 'tbk' });
    F.box(s * 21.5, 4.5, -4.6, 2.1, 0.3, 5.8, schlossstein, { bottom: true });
    b.dach(() => loft(F, [[ring(s * 21.5 - 1.1, s * 21.5 + 1.1, -7.5, -1.6), 4.8], [ring(s * 21.5 - 0.5, s * 21.5 + 0.5, -7, -2.6), 6.9]], schlossdach, { bottom: true }));
    b.at(s * 21.5, 0, -1.8, 0, () => steinfenster(b, 0, 1.3, 0.9, 2, schlossstein));
  });
  // Das runde Beet im Ehrenhof
  const m = lod ? 14 : 24;
  const grund = r => Array.from({ length: m }, (_, i) => { const a = i * 2 * PI / m; return [cos(a) * r, -7 + sin(a) * r * 0.62]; });
  b.organisch(() => { loft(F, [[grund(6), 0], [grund(5.9), 0.3]], P.grass[1]); loft(F, [[grund(6), 0.3], [grund(5.9), 0.55]], P.crown[0], { top: false }); }, RINDE);
  const reihe = lod ? 10 : 26;
  for (let i = 0; i < reihe; i++) { const a = i * 2 * PI / reihe; busch(b, cos(a) * 5.5, 0.5, -7 + sin(a) * 3.4, 0.42); if (!lod) { F.ball(cos(a) * 4.2, 0.42, -7 + sin(a) * 2.5, 0.22, i % 2 ? LACK.geranie : LACK.sonne, { ws: 5, hs: 4, laub: false }); } }
}));

// ==== Badehaus in Bad Salzig ==============================================================================================================
const kurgelb = mix(PUTZ.bunt[0], PUTZ.land[1], 0.35);
const kurweiss = P.tuenche[2];
const portalrot = mix(STEIN.rotsand, STEIN.bruch, 0.3);

export const badehausSalzig = davorFrei(teil(36, 15, 14.5, b => {
  const { F, lod } = b;
  const putzecke = (x, y, h, z, w = 0.9) => F.box(x, y, z, w, h, 0.18, kurweiss, { skip: 'kb' });
  // Links der lange Flügel: vier Fenster zwischen weißen Lisenen, darüber das Mansarddach mit zwei runden Gauben
  const [lx, lw, lz, lt] = [-7.4, 20.4, -3.4, 5.7];
  F.box(lx, 0, lz - 4.5, lw, lt, 9, kurgelb, { skip: 'tb' });
  F.box(lx, 0, lz - 4.5, lw + 0.12, 0.45, 9.12, FASSADE.kiesel, { skip: 'b' });
  F.box(lx, lt - 0.5, lz - 4.5, lw + 0.5, 0.52, 9.5, kurweiss, { bottom: true });
  mansarde(b, [lx - lw / 2, lx + lw / 2 + 6, lz - 9, lz], lt, 9.4, 12, DECKE.schieferhell, { ein: 1.25, oben: DECKE.schiefer });
  b.at(0, 0, lz, 0, () => {
    for (const x of [-17.2, -12.6, -8, -3.4, 1.2]) putzecke(x, 0.45, lt - 0.9, 0.04, x < -16 ? 1 : 0.62);
    for (const x of [-15.1, -10.3, -5.7, -1.1]) {
      F.box(x, 1.05, 0.02, 2.1, 3.7, 0.12, kurweiss, { skip: 'k', bottom: true }); F.box(x, 0.95, 0.06, 2.3, 0.18, 0.24, kurweiss, { skip: 'k', bottom: true });
      b.at(0, 0, 0.09, 0, () => b.win(x, 1.3, 1.55, 3.1, { frame: FASSADE.weiss, cross: 2, flat: true })); if (!lod) { F.rect(x, 3.25, 0.12, 1.55, 0.12, FASSADE.weiss); for (const u of [-0.39, 0, 0.39]) F.rect(x + u, 3.25, 0.12, 0.06, 1.1, FASSADE.weiss); F.rect(x, 1.3, 0.12, 0.1, 2, FASSADE.weiss); }
    }
    for (const x of [-6.6, -2.6]) {
      F.box(x, 6.15, -0.75, 1.84, 2.1, 1.5, DECKE.schieferhell, { skip: 'bk' });
      F.extrude(arch(x, 1.9, 6.1, 2.65, lod ? 5 : 9), -0.1, 0.16, kurweiss, { caps: 'f' });
      F.extrude(arch(x, 1.25, 6.4, 2, lod ? 5 : 9), 0.165, 0.17, dunkel, EBEN);
      if (!lod) { for (const u of [-0.3, 0, 0.3]) F.rect(x + u, 6.4, 0.18, 0.07, 1.8, FASSADE.weiss); for (const v of [6.9, 7.4, 7.9]) F.rect(x, v, 0.18, 1.2, 0.07, FASSADE.weiss); }
      b.dach(() => F.extrude([[x - 1.15, 8.05], ...Array.from({ length: 8 }, (_, i) => { const a = PI - PI * i / 7; return [x + cos(a) * 1.15, 8 + sin(a) * 1]; }), [x + 1.15, 8.05]], -2, 0.3, FASSADE.zink));
    }
  });
  // Rechts der Giebelbau: unten steil, dann flacher, mit weißen Bändern auf gelbem Putz
  const [gx, gw, gz, gt, gk, gf] = [10.5, 14.4, -1.5, 5.8, 9.7, 13.9];
  const profil = (e = 0) => [[-gw / 2 - e, gt], [-gw / 2 + 1.5 - e, gk], [0, gf + e], [gw / 2 - 1.5 + e, gk], [gw / 2 + e, gt]];
  F.box(gx, 0, gz - 6, gw, gt, 12, kurgelb, { skip: 'tb' });
  F.box(gx, 0, gz - 6, gw + 0.12, 0.45, 12.12, FASSADE.kiesel, { skip: 'b' });
  F.extrude(profil(-0.1).map(([x, y]) => [gx + x, y]), gz - 0.3, gz, kurgelb, { caps: 'f' });
  F.extrude(profil(-0.1).map(([x, y]) => [gx + x, y]), gz - 12, gz - 11.7, kurgelb, { caps: 'b' });
  const haut = [...profil(0.32), ...profil(0).reverse()].map(([x, y]) => [gx + x, y - (abs(x) > gw / 2 - 0.1 ? 0.3 : 0)]);
  b.dach(() => F.extrude(haut, gz - 12.2, gz - 0.35, DECKE.schiefer));
  F.extrude([...profil(0.42), ...profil(-0.35).reverse()].map(([x, y]) => [gx + x, y]), gz - 0.36, gz + 0.26, kurweiss);
  // Das Gesims: vorn vor dem Giebel, seitlich endet es in der Dicke des Dachs
  F.box(gx, gt - 0.5, gz, gw + 0.6, 0.6, 0.5, kurweiss, { bottom: true });
  F.box(gx, gt - 0.72, gz - 6.15, gw + 0.6, 0.44, 12.2, kurweiss, { bottom: true });
  b.at(gx, 0, gz, 0, () => {
    beide(s => { for (let i = 0; i < (lod ? 1 : 9); i++) F.box(s * (gw / 2 - 0.5), 0.45 + i * 0.54, 0.05, 1.05, lod ? 4.9 : 0.47, 0.2, kurweiss, { skip: 'k', bottom: true }); });
    F.box(0, gk - 0.3, 0.05, gw - 3, 0.5, 0.2, kurweiss, { skip: 'k', bottom: true });
    beide(s => { F.box(s * 1.9, gt, 0.05, 0.6, gk - gt, 0.18, kurweiss, { skip: 'k' }); F.box(s * 1.95, gk, 0.05, 0.6, 2.7, 0.18, kurweiss, { skip: 'k' }); F.box(s * 2.15, gt, 0.03, 0.2, 2, 0.14, kurweiss, { skip: 'k' }); });
    // Das ovale Fenster über dem Portal
    const oval = (r, k) => Array.from({ length: lod ? 10 : 20 }, (_, i) => { const a = i * 2 * PI / (lod ? 10 : 20); return [cos(a) * r, 9.1 + sin(a) * k]; });
    F.extrude(oval(1.75, 1.35), 0, 0.3, kurweiss, { caps: 'f' }); F.extrude(oval(1.25, 0.88), 0.305, 0.31, dunkel, EBEN);
    if (!lod) { for (const u of [-0.75, -0.38, 0, 0.38, 0.75]) F.rect(u, 9.1 - 0.85 * Math.sqrt(1 - (u / 1.25) ** 2), 0.32, 0.06, 1.7 * Math.sqrt(1 - (u / 1.25) ** 2), FASSADE.weiss); for (const v of [-0.4, 0, 0.4]) F.rect(0, 9.07 + v, 0.322, 2.5 * Math.sqrt(1 - (v / 0.88) ** 2), 0.06, FASSADE.weiss); }
    beide(s => { F.box(s * 4.5, 1.1, 0.02, 2.7, 3.7, 0.14, kurweiss, { skip: 'k', bottom: true }); F.box(s * 4.5, 1, 0.08, 2.9, 0.2, 0.3, kurweiss, { skip: 'k', bottom: true }); b.at(0, 0, 0.09, 0, () => b.win(s * 4.5, 1.45, 1.95, 2.9, { frame: FASSADE.weiss, cross: 1, flat: true })); if (!lod) for (const v of [2.4, 3.35]) F.rect(s * 4.5, v, 0.15, 1.95, 0.08, FASSADE.weiss); for (const u of lod ? [] : [-0.5, 0, 0.5]) F.rect(s * 4.5 + u, 1.45, 0.152, u ? 0.07 : 0.14, 2.9, FASSADE.weiss); });
    // Das Portal aus rotem Sandstein: je zwei Säulen, darüber der gesprengte Giebel mit dem Wappen
    const n = lod ? 6 : 11;
    F.extrude([[-2.5, 0], [2.5, 0], [2.5, 5.6], [-2.5, 5.6]], 0, 0.5, portalrot, { caps: 'f', holes: [arch(0, 2.5, 0.01, 4.5, n)] });
    F.extrude(arch(0, 2.5, 0.01, 4.5, n), 0.06, 0.1, HOLZ.braun, EBEN);
    F.rect(0, 0.3, 0.11, 0.08, 2.9, HOLZ.dunkel); F.extrude(arch(0, 2.3, 3.3, 1.1, n), 0.105, 0.11, dunkel, EBEN); F.box(0, 3.15, 0.12, 2.5, 0.2, 0.12, portalrot, { skip: 'k', bottom: true });
    beide(s => { F.extrude(arch(s * 0.58, 0.66, 1.9, 1.15, lod ? 4 : 7), 0.105, 0.115, dunkel, EBEN); });
    beide(s => {
      F.box(s * 2.45, 0, 0.75, 1.75, 1.5, 1.3, portalrot, { skip: 'kb' });
      for (const u of [1.95, 2.95]) { F.lathe(s * u, 1.5, 0.95, [[0.36, 0], [0.28, 0.2], [0.27, 2], [0.23, 3.3], [0.36, 3.55]], portalrot, { seg: lod ? 7 : 12 }); }
      F.box(s * 2.45, 5, 0.75, 1.95, 0.75, 1.5, portalrot, { skip: 'k', bottom: true });
      F.box(s * 2.45, 5.7, 0.78, 2.2, 0.22, 1.7, portalrot, { skip: 'k', bottom: true });
      const b0 = Array.from({ length: n + 1 }, (_, i) => { const a = PI * 0.5 * i / n; return [s * (3.5 - (1 - cos(a)) * 2), 5.9 + sin(a) * 1.5]; });
      F.extrude([...b0, [s * 1.5, 5.9]], 0, 1.3, portalrot, { caps: 'f' });
      F.extrude([...b0.map(([x, y]) => [x + s * 0.16, y + 0.16]), ...b0.map(([x, y]) => [x - s * 0.1, y - 0.16]).reverse()], 0, 1.62, portalrot, { caps: 'f' });
    });
    F.extrude([[-1.4, 5.5], [1.4, 5.5], [1.55, 6.4], [1.2, 7], [1.05, 7.7], [0.45, 7.9], [0, 8.35], [-0.45, 7.9], [-1.05, 7.7], [-1.2, 7], [-1.55, 6.4]], 0, 0.75, portalrot, { caps: 'f' });
    F.extrude([[-0.7, 7.1], [0.7, 7.1], [0.7, 6.3], [0, 5.75], [-0.7, 6.3]], 0.75, 0.9, mix(portalrot, STEIN.tufflicht, 0.35), { caps: 'f' });
    F.box(0, 0, 1.2, 6.6, 0.18, 1.5, STEIN.granit, { skip: 'b' }); F.box(0, 0.16, 0.9, 6, 0.16, 1.1, STEIN.granit, { skip: 'b' });
    beide(s => { F.lathe(s * 3.9, 0, 1, [[0.3, 0], [0.5, 0.35], [0.46, 0.6], [0.52, 0.68]], DECKE.terra, { seg: 9 }); b.at(0, 0, 0, 0, () => busch(b, s * 3.9, 1, 1, 0.42)); });
  });
  // Büsche und Narzissen vor dem langen Flügel
  b.organisch(() => F.box(lx - 0.4, 0, -1.7, 18.4, 0.24, 2.6, P.grass[1], { skip: 'b' }), RINDE);
  for (const [x, z, g] of [[-16, -2, 1.1], [-13.4, -1.8, 0.9], [-10.4, -2, 1.3], [-5.2, -2.1, 0.8], [-2.6, -1.9, 1]]) busch(b, x, 0.2 + g * 0.5, z, g);
  for (let i = 0; i < (lod ? 0 : 26); i++) {
    const [x, y, zz] = [-8.4 + i * 0.36, 0.42 + 0.06 * sin(i * 2.3), -0.9 - 0.3 * sin(i * 1.7)];
    F.ball(x, y, zz, 0.1, P.signYellow, { ws: 5, hs: 3, laub: false });
    b.organisch(() => F.rod([x, 0.2, zz], [x, y, zz], 0.025, P.grass[2], { seg: 3 }), RINDE);
  }
}));

// ==== Neues Rathaus in Bühl ===============================================================================================================
const rathausgelb = mix(PUTZ.land[1], STEIN.gelbsand, 0.5);
const buntsand = mix(STEIN.rotsand, STEIN.tuff, 0.35);
const turmrot = mix(STEIN.rotsand, LACK.weinrot, 0.3);
const turmweiss = mix(FASSADE.weiss, FASSADE.creme, 0.4);

export const rathausBuehl = davorFrei(teil(32, 18, 31.5, b => {
  const { F, lod } = b;
  // Das Haus: fünf Achsen zum Platz, unten rund, oben mit kleinen Giebeln
  const [x0, x1, vorn, hinten, h] = [-15.2, 10.6, -2, -16.6, 10.4];
  const [w, d, xm, zm] = [x1 - x0, vorn - hinten, (x0 + x1) / 2, (vorn + hinten) / 2];
  F.box(xm, 0, zm, w, h, d, rathausgelb, { skip: 'tb' });
  F.box(xm, 0, zm, w + 0.24, 1.5, d + 0.24, buntsand, { skip: 'b' });
  for (const [y, k, e] of [[5.3, 0.4, 0.36], [9.3, 1.1, 0.3], [10.3, 0.32, 1.1]]) F.box(xm, y, zm, w + e, k, d + e, buntsand, { bottom: true });
  b.hip(xm, h + 0.16, zm, w, d, 7.4, mix(DECKE.rot, DECKE.dunkelrot, 0.55), { oe: 0.6 });
  const seite = (breite, n) => {
    beide(s => F.box(s * (breite / 2 - 0.83), 1.5, 0.04, 1.7, 7.9, 0.26, buntsand, { skip: 'kb' }));
    if (!lod) beide(s => { for (let i = 0; i < 9; i++) if (i !== 4) F.box(s * (breite / 2 - 0.84), 2.3 + i * 0.84, 0.172, 1.66, 0.06, 0.01, mix(buntsand, STEIN.bruch, 0.55), { skip: 'k', bottom: true }); });
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (breite - 4) / max(1, n - 1) * (n > 1 ? 0.9 : 0);
      F.box(x, 1.5, 0.03, 2.3, 0.5, 0.2, buntsand, { skip: 'k' });
      F.extrude(arch(x, 1.95, 1.9, 3.3, lod ? 5 : 9), 0, 0.12, buntsand, { caps: 'f' });
      for (const u of [-0.36, 0.36]) F.box(x + u, 2.05, 0.1, 0.56, 1.85, 0.06, dunkel, { skip: 'k', bottom: true });
      F.disc(x, 4.45, 0.125, 0.4, dunkel, { seg: lod ? 7 : 12 });
      F.box(x, 5.6, 0.02, 2, 0.75, 0.14, buntsand, { skip: 'k', bottom: true });
      F.box(x, 6.3, 0.03, 1.75, 2.3, 0.18, buntsand, { skip: 'k', bottom: true });
      for (const u of [-0.34, 0.34]) F.box(x + u, 6.45, 0.1, 0.5, 1.9, 0.06, dunkel, { skip: 'k', bottom: true });
      F.extrude([[x - 1.15, 8.5], [x + 1.15, 8.5], [x + 1.15, 8.68], [x, 9.25], [x - 1.15, 8.68]], 0, 0.3, buntsand, { caps: 'f' });
      if (!lod) { F.box(x + 2.25, 1, 0.16, 0.13, 9.2, 0.13, LACK.graphit, { skip: 'kb' }); }
    }
  };
  b.at(xm, 0, vorn, 0, () => seite(w, 5));
  // Kleine Gauben mit rundem Dach in zwei Reihen
  const gaube = (x, y) => {
    const z = vorn + 0.45 - (y - h) * 1.03;
    F.box(x, y, z - 0.9, 0.95, 0.95, 1.9, LACK.graphit, { skip: 'b' });
    F.box(x, y + 0.18, z + 0.03, 0.56, 0.8, 0.08, FASSADE.zink, { skip: 'k', bottom: true }); F.rect(x, y + 0.26, z + 0.075, 0.4, 0.62, dunkel);
    b.dach(() => F.extrude([[x - 0.6, y + 0.9], ...Array.from({ length: 6 }, (_, i) => { const a = PI - PI * i / 5; return [x + cos(a) * 0.6, y + 0.95 + sin(a) * 0.45]; }), [x + 0.6, y + 0.9]], z - 2, z + 0.16, LACK.graphit));
    F.rod([x, y + 1.3, z], [x, y + 1.9, z], 0.05, LACK.graphit, { seg: 4 });
  };
  for (const x of [-14, -9.8, -5.6, -1.4, 2.8]) gaube(x, 11.1);
  for (const x of [-8, -3]) gaube(x, 13.6);
  F.box(-2.6, 15.6, zm + 0.6, 0.9, 2.6, 0.9, buntsand, { skip: 'b' });
  // An der rechten Schmalseite steht der alte Kirchturm vor der Wand: weiß verputzt, die Ecken aus rotem Sandstein
  const [tx, r] = [9.4, 2.95];
  F.box(tx, 0, zm, 2 * r, 17.4, 2 * r, turmweiss, { skip: 'tb' });
  F.box(tx, 0, zm, 2 * r + 0.2, 1.3, 2 * r + 0.2, turmrot, { skip: 'b' });
  for (const [y, e] of [[5.4, 0.16], [11.4, 0.34]]) F.box(tx, y, zm, 2 * r + e, 0.24, 2 * r + e, turmrot, { bottom: true });
  const lagen = lod ? 0 : 21;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1]]) for (let i = 0; i < lagen; i++) if (sx > 0 || i > 12) F.box(tx + sx * (r - (i % 2 ? 0.52 : 0.3)), 1.3 + i * 0.77, zm + sz * (r - (i % 2 ? 0.3 : 0.52)), i % 2 ? 1.1 : 0.66, 0.55, i % 2 ? 0.66 : 1.1, turmrot, { skip: 'b' });
  // Oben geht das Viereck in ein Achteck über
  loft(F, [[vier(r, tx, zm), 17.3], [acht(2.75, tx, zm), 20.1], [acht(2.72, tx, zm), 22.2]], turmweiss, { smooth: 2, top: false });
  b.mauerwerk([turmrot], () => {
    for (let i = 0; i < 4; i++) b.at(tx, 0, zm, i * PI / 2 + PI / 4, () => F.extrude([[-1.16, 21], [1.16, 21], [1.16, 20.1], [0.5, 19.2], [0, 18.3], [-0.5, 19.2], [-1.16, 20.1]], 2.3, 2.83, turmrot, { caps: 'f' }));
    loft(F, [[acht(2.95, tx, zm), 22], [acht(2.95, tx, zm), 22.3], [acht(2.72, tx, zm), 22.5], [acht(2.72, tx, zm), 26.9], [acht(3.15, tx, zm), 27.3], [acht(3.15, tx, zm), 27.5]], turmrot, { smooth: 2 });
  }, QUADER);
  for (let i = 0; i < (lod ? 0 : 8); i++) b.at(tx, 0, zm, i * PI / 4 + PI / 8, () => { for (let k = 0; k < 4; k++) F.box(0, 20.2 + k * 0.48, 2.9, k % 2 ? 0.95 : 0.6, 0.36, 0.2, turmrot, { bottom: true }); });
  for (let i = 0; i < 8; i++) b.at(tx, 0, zm, i * PI / 4, () => {
    const n = lod ? 5 : 8;
    F.extrude(arch(0, 1.3, 22.6, 3.9, n, true), 2.72, 2.86, mix(turmrot, STEIN.tuff, 0.4), { caps: 'f' });
    F.extrude(arch(0, 0.86, 22.8, 3.4, n, true), 2.865, 2.875, dunkel, EBEN);
    if (!lod) { F.box(0, 22.8, 2.88, 0.1, 2.9, 0.06, turmrot, { skip: 'kb' }); F.box(0, 24.4, 2.88, 0.86, 0.1, 0.05, turmrot, { skip: 'k', bottom: true }); }
    // Brüstung mit Maßwerk, auf jeder Ecke eine Fiale
    for (const y of [27.5, 28.65]) F.box(0, y, 3.02, 2.5, 0.2, 0.26, turmrot, { bottom: true });
    if (!lod) for (let k = 0; k < 5; k++) F.box((k - 2) * 0.5, 27.7, 3.02, 0.13, 0.96, 0.16, turmrot, { skip: 'b' });
    b.at(0, 0, 0, PI / 8, () => { F.box(0, 26.6, 3.3, 0.36, 2.5, 0.36, turmrot, { bottom: true }); F.frust(0, 29.1, 3.3, 0.42, 0.42, 0.05, 0.05, 1.9, turmrot); if (!lod) F.box(0, 26.5, 3.75, 0.24, 0.24, 0.9, turmrot, { bottom: true }); });
  });
  b.dach(() => loft(F, [[acht(2.7, tx, zm), 27.5], [acht(1, tx, zm), 29.6]], DECKE.schiefer, { smooth: 2 }));
  // Die kleine Laterne aus Kupfer mit der Wetterfahne
  const gruen = mix(DECKE.kupfer, LACK.tanne, 0.35);
  F.lathe(tx, 29.5, zm, [[0.95, 0], [0.8, 0.3], [0.8, 0.45]], gruen, { seg: 8, facet: true });
  for (let i = 0; i < 6; i++) b.at(tx, 0, zm, i * PI / 3, () => F.box(0, 29.9, 0.62, 0.16, 1.05, 0.16, gruen, { skip: 'b' }));
  F.cyl(tx, 29.9, zm, 0.4, 0.4, 1, dunkel, { seg: 6 });
  F.lathe(tx, 30.85, zm, [[0.9, 0], [0.84, 0.16], [0.4, 0.42], [0.14, 0.62]], gruen, { seg: 8, facet: true, bottom: true });
  // Schmalseite: links und rechts vom Turm je eine Achse, am Turm das Tor und kleine Fenster
  const fassade = (z, breite) => b.at(x1, 0, z, PI / 2, () => seite(breite, 1));
  fassade(vorn - (d / 2 - r) / 2, d / 2 - r); fassade(hinten + (d / 2 - r) / 2, d / 2 - r);
  b.at(tx + r, 0, zm, PI / 2, () => {
    const n = lod ? 5 : 9;
    F.extrude(arch(0, 2.3, 0.05, 4, n, true), 0, 0.18, turmrot, { caps: 'f' }); F.extrude(arch(0, 1.6, 0.06, 3.4, n, true), 0.185, 0.19, mix(HOLZ.dunkel, P.ink, 0.4), EBEN);
    F.extrude(arch(0, 1.5, 3.9, 2.7, n), 0, 0.12, turmrot, { caps: 'f' }); F.extrude(arch(0, 1.05, 4.1, 2.2, n), 0.125, 0.13, dunkel, EBEN);
    for (const [u, y, ww, hh] of [[0.2, 7.9, 0.62, 1.3], [-0.3, 13.6, 0.5, 1.4]]) { F.box(u, y - 0.15, 0.01, ww + 0.34, hh + 0.3, 0.1, turmrot, { skip: 'k', bottom: true }); F.rect(u, y, 0.066, ww, hh, dunkel); }
  });
  b.at(tx, 0, zm + r, 0, () => { F.box(0, 13.45, 0.01, 0.84, 1.7, 0.1, turmrot, { skip: 'k', bottom: true }); F.rect(0, 13.6, 0.066, 0.5, 1.4, dunkel); });
}));

// ==== Rathaus und Schule in Burnhaupt-le-Haut =============================================================================================
const elsassrosa = mix(P.wall[2], PUTZ.britisch[3], 0.45);
const graustein = mix(STEIN.tuff, STEIN.granit, 0.55);
const biber = mix(DECKE.dunkelrot, DECKE.braun, 0.5);
const gesimsrosa = mix(elsassrosa, FASSADE.creme, 0.35);

export const mairieBurnhaupt = davorFrei(teil(33, 15, 15.5, b => {
  const { F, lod } = b;
  // Ein langer Bau: links und rechts rosa Putz mit je drei Achsen, in der Mitte grauer Sandstein
  const [w, d, z, h] = [30, 9.4, -3.6, 9.5];
  F.box(0, 0, z - d / 2, w, h, d, elsassrosa, { skip: 'tb' });
  F.box(0, 0, z - d / 2, w + 0.3, 1.75, d + 0.3, graustein, { skip: 'b' });
  F.box(0, 5.35, z - d / 2, w + 0.24, 0.42, d + 0.24, graustein, { bottom: true });
  F.box(0, h - 0.3, z - d / 2, w + 0.6, 0.34, d + 0.6, gesimsrosa, { bottom: true }); F.box(0, h, z - d / 2, w + 1.7, 0.24, d + 1.7, gesimsrosa, { bottom: true });
  for (const x of [-1, 1]) for (const k of [0, 1]) F.box(x * (w / 2 - 0.5), 1.75, z - k * d, 1.16, h - 2, 0.24, graustein, { skip: 'b' });
  mansarde(b, [-w / 2, w / 2, z - d, z], h + 0.2, 13.1, 13.9, biber, { ein: 1, ueber: 0.72 });
  F.box(0, 12.8, z - d / 2, w - 1.5, 0.34, d - 1.5, gesimsrosa, { bottom: true });
  const stein = (x, y, ww, hh) => steinfenster(b, x, y, ww, hh, graustein, { rahmen: LACK.graphit, rand: 0.34 });
  b.at(0, 0, z, 0, () => {
    beide(s => { for (const u of [6.4, 9.7, 13]) { stein(s * u, 2.55, 1.15, 2.2); stein(s * u, 6.4, 1.15, 2); } });
    F.box(0, 1.75, 0.06, 9, h - 2.05, 0.3, graustein, { skip: 'kb' });
    for (const u of [-2.3, 0, 2.3]) {
      b.at(0, 0, 0.2, 0, () => steinfenster(b, u, 6.1, 1.1, 2.5, mix(graustein, STEIN.bruch, 0.2), { rahmen: LACK.graphit, rand: 0.12, bank: false }));
      F.box(u, 5.95, 0.4, 1.4, 0.1, 0.34, LACK.graphit, { bottom: true });
      if (!lod) { for (let i = 0; i < 7; i++) F.box(u - 0.6 + i * 0.2, 6.05, 0.52, 0.045, 0.62, 0.045, LACK.graphit, { skip: 'b' }); F.box(u, 6.65, 0.52, 1.3, 0.06, 0.06, LACK.graphit, { bottom: true }); }
    }
    // Zwei Türen unter dem Vordach aus Eisen, davor die Treppe mit Geländer und Geranien
    beide(s => { F.box(s * 2, 1.75, 0.2, 1.6, 3.2, 0.14, HOLZ.dunkel, { skip: 'k' }); F.rect(s * 2, 4.15, 0.275, 1.3, 0.65, dunkel); F.rect(s * 2, 1.8, 0.275, 0.07, 2.3, P.ink); });
    b.dach(() => F.quad([-4.5, 5.15, 2.3], [4.5, 5.15, 2.3], [4.1, 5.75, 0.2], [-4.1, 5.75, 0.2], DECKE.anthrazit));
    F.box(0, 4.98, 2.24, 9, 0.2, 0.12, LACK.graphit, { bottom: true });
    for (const u of [-4, 0, 4]) { F.rod([u, 3.4, 0.25], [u, 5, 2], 0.07, LACK.graphit, { seg: 4 }); F.rod([u, 5.02, 0.25], [u, 5.02, 2.2], 0.07, LACK.graphit, { seg: 4 }); F.rod([u, 3.4, 0.28], [u, 5.1, 0.28], 0.07, LACK.graphit, { seg: 4 }); }
    F.box(0, 0, 1.25, 8.4, 1.72, 2.3, graustein, { skip: 'b' });
    beide(s => { for (let i = 0; i < 7; i++) F.box(s * (4.38 + i * 0.36), 0, 1.25, 0.37, 1.72 - (i + 1) * 0.215, 2.3, graustein, { skip: 'b' }); });
    const gel = (x, y) => F.box(x, y, 2.3, 0.05, 1, 0.05, LACK.graphit, { skip: 'b' });
    for (let i = 0; i <= (lod ? 8 : 28); i++) gel(-4.2 + i * 8.4 / (lod ? 8 : 28), 1.7);
    F.box(0, 2.7, 2.3, 8.4, 0.07, 0.08, LACK.graphit, { bottom: true });
    beide(s => { F.rod([s * 4.2, 2.74, 2.3], [s * 6.8, 1.05, 2.3], 0.05, LACK.graphit, { seg: 4 }); for (let i = 0; i < (lod ? 2 : 7); i++) gel(s * (4.5 + i * 0.36), 1.5 - i * 0.23); });
    for (let i = 0; i < 5; i++) { const u = -3.3 + i * 1.65; F.box(u, 2.3, 2.46, 0.95, 0.26, 0.28, DECKE.terra, { bottom: true }); for (let k = 0; k < (lod ? 1 : 4); k++) F.ball(u - 0.33 + k * 0.22, 2.66, 2.46, lod ? 0.3 : 0.15, k % 2 ? LACK.geranie : P.crown[0], { ws: 5, hs: 4, laub: false }); }
    // In der Mitte des Dachs der rosa Giebel mit zwei Fenstern, daneben je drei Gauben
    const umriss = [[-4.5, 9.9], [-4.1, 11.9], [-3.7, 12.8], [0, 15], [3.7, 12.8], [4.1, 11.9], [4.5, 9.9]];
    F.extrude(umriss, -3.6, -0.3, elsassrosa, { caps: 'f' });
    F.extrude([...umriss.map(([x, y]) => [x * 1.05, y + 0.22]), ...[...umriss].reverse().map(([x, y]) => [x * 0.95, y - 0.12])], -3.8, -0.05, graustein);
    b.at(0, 0, -0.3, 0, () => beide(s => steinfenster(b, s * 1.4, 10.5, 1.35, 1.5, graustein, { rahmen: LACK.graphit, rand: 0.14, sprossen: false, bank: false })));
    b.at(0, 0, 0.1, 0, () => beide(s => { for (const u of [6.5, 9.5, 12.5]) {
      F.box(s * u, 10.4, -0.85, 2, 2.07, 1.6, LACK.taube, { skip: 'bk' }); F.box(s * u, 10.75, -0.03, 1.5, 1.35, 0.06, LACK.graphit, { skip: 'k', bottom: true });
      for (const q of [-0.35, 0.35]) F.rect(s * u + q, 10.85, 0.005, 0.58, 1.15, dunkel);
      b.dach(() => F.quad([s * u - 1.1, 12.45, 0.1], [s * u + 1.1, 12.45, 0.1], [s * u + 1.1, 12.8, -1.7], [s * u - 1.1, 12.8, -1.7], LACK.taube));
    } }));
  });
  beide(s => b.at(s * w / 2, 0, z - d / 2, s * PI / 2, () => { for (const u of [-2.8, 0, 2.8]) { stein(u, 2.55, 1, 2.2); stein(u, 6.4, 1, 2); } }));
  for (const [x, k] of [[-9, 1.5], [3.4, 1.9], [8.8, 2.2]]) esse(b, x, 13.3, z - d / 2 + 0.9, k, graustein);
}));

// ==== Vichy Catalan in Caldes de Malavella ================================================================================================
const badcreme = mix(PUTZ.sand[3], FASSADE.creme, 0.35);
const badrot = mix(BACKSTEINE.backstein[1], STEIN.rotsand, 0.35);
const laden = mix(LACK.tuerkis, LACK.see, 0.4);

/** Einzelne rote Ziegel im hellen Putz, versetzt wie auf einem Schachbrett. */
function ziegelmuster(b, x0, x1, y0, y1, frei = () => false) {
  if (b.lod) return;
  for (let y = y0, j = 0; y < y1 - 0.2; y += 0.42, j++) for (let x = x0 + (j % 2 ? 0.25 : 0.75); x < x1 - 0.2; x += 1) if (!frei(x, y)) b.F.rect(x, y, 0.012, 0.44, 0.2, badrot);
}
/** Hufeisenfenster mit Läden: rotweißer Bogen, der unten enger wird. */
function hufeisen(b, x, y, w, h) {
  const { F, lod } = b;
  const n = lod ? 5 : 12;
  const r = w * 0.62;
  const bogen = (k, e) => Array.from({ length: n + 1 }, (_, i) => { const a = -0.45 + (PI + 0.9) * i / n; return [x + cos(a) * k, y + h - r + sin(a) * k + e]; });
  F.extrude([[x - w / 2 - 0.32, y - 0.1], [x + w / 2 + 0.32, y - 0.1], [x + w / 2 + 0.32, y + h - r * 1.5], ...bogen(r + 0.42, 0), [x - w / 2 - 0.32, y + h - r * 1.5]], 0, 0.08, badrot, { caps: 'f' });
  if (!lod) for (let i = 0; i < 9; i++) { const a = -0.3 + (PI + 0.6) * (i + 0.5) / 9; if (i % 2) F.extrude([-0.13, 0.13].flatMap((q, k) => (k ? [r + 0.4, r + 0.06] : [r + 0.06, r + 0.4]).map(s => [x + cos(a + q) * s, y + h - r + sin(a + q) * s])), 0.08, 0.1, badcreme, { caps: 'f' }); }
  F.extrude([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h - r * 1.35], ...bogen(r, 0), [x - w / 2, y + h - r * 1.35]], 0.085, 0.12, laden, { caps: 'f' });
  if (!lod) F.rect(x, y, 0.125, 0.06, h - 0.1, mix(laden, P.ink, 0.45));
  F.box(x, y - 0.24, 0.06, w + 0.9, 0.16, 0.24, badrot, { skip: 'k', bottom: true });
}
/** Turm: an jeder Ecke eine helle runde Säule mit roter Kappe, dazwischen rote Zinnen in Stufen und drei tiefe Felder. */
function badturm(b, x, z, w, h) {
  const { F, lod } = b;
  F.box(x, 0, z, w, h, w, badcreme, { skip: 'tb' });
  F.box(x, h - 0.8, z, w + 0.16, 0.8, w + 0.16, badrot, { bottom: true });
  for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    F.cyl(x + sx * w / 2, 0, z + sz * w / 2, 0.52, 0.52, h + 1.7, badcreme, { seg: lod ? 7 : 12 });
    F.lathe(x + sx * w / 2, h + 1.6, z + sz * w / 2, [[0.66, 0], [0.66, 0.26], [0.5, 0.5], [0.16, 0.72]], badrot, { seg: lod ? 7 : 12, bottom: true });
    if (!lod || sz > 0) F.cyl(x + sx * w / 2, h - 0.9, z + sz * w / 2, 0.6, 0.6, 0.26, badrot, { seg: lod ? 7 : 12, bottom: true });
  }
  for (let i = 0; i < 4; i++) if (i !== 2) b.at(x, 0, z, i * PI / 2, () => b.at(0, 0, w / 2, 0, () => {
    for (const u of [-1.2, 0, 1.2]) F.extrude(lod ? [[u - 0.5, h], [u - 0.5, h + 0.4], [u - 0.2, h + 0.4], [u - 0.2, h + 1.05], [u + 0.2, h + 1.05], [u + 0.2, h + 0.4], [u + 0.5, h + 0.4], [u + 0.5, h]] : [[u - 0.56, h], [u - 0.56, h + 0.36], [u - 0.34, h + 0.36], [u - 0.34, h + 0.7], [u - 0.14, h + 0.7], [u - 0.14, h + 1.05], [u + 0.14, h + 1.05], [u + 0.14, h + 0.7], [u + 0.34, h + 0.7], [u + 0.34, h + 0.36], [u + 0.56, h + 0.36], [u + 0.56, h]], -0.3, 0.05, badrot);
    const felder = [[-1.25, h - 5.2, 4], [0, h - 4.5, 3.3], [1.25, h - 5.2, 4]];
    for (const [u, y, hh] of felder) { F.box(u, y, 0.03, 1.15, hh, 0.16, badrot, { skip: 'k', bottom: true }); F.box(u, y + 0.5, 0.1, 0.66, hh - 0.8, 0.06, badcreme, { skip: 'k', bottom: true }); if (!lod) for (let q = 0; q < 6; q++) F.rect(u + (q % 2 ? 0.16 : -0.14), y + 0.62 + q * 0.38, 0.135, 0.3, 0.17, badrot); }
    ziegelmuster(b, -w / 2 + 0.5, w / 2 - 0.5, 0.6, h - 5.4, (u, y) => abs(u) < 1.5 && ((y > 0.8 && y < 4.8) || (y > 4.9 && y < h - 5.3)));
    hufeisen(b, 0, 1.2, 1.1, 2.7); hufeisen(b, 0, 5.3, 1, 1.9);
  }));
}

export const vichyCatalan = davorFrei(teil(45, 14, 16, b => {
  const { F, lod } = b;
  const [z, d, h] = [-3, 8, 8.1];
  const wand = (x0, x1, fenster) => {
    const [x, w] = [(x0 + x1) / 2, x1 - x0];
    F.box(x, 0, z - d / 2, w, h, d, badcreme, { skip: 'tb' });
    for (const [y, k] of [[0, 0.55], [4.45, 0.24], [7.6, 0.3]]) F.box(x, y, z - d / 2, w + 0.06, k, d + 0.2, badrot, { skip: y ? '' : 'b', bottom: y > 0 });
    b.dach(() => b.gable(x, h, z - d / 2, w - 0.4, d, 2, DECKE.moench, { oe: 0.9, og: 0 }));
    b.at(x, 0, z, 0, () => { ziegelmuster(b, -w / 2 + 0.3, w / 2 - 0.3, 0.7, 7.5, (u, y) => fenster.some(f => abs(u - f) < 1.15) || (y > 4.2 && y < 4.75)); for (const f of fenster) { hufeisen(b, f, 1.1, 0.95, 2.4); hufeisen(b, f, 5, 0.85, 1.9); } });
  };
  wand(-18, -5.8, [-4.5, -1.5, 1.5, 4.5]); wand(5.8, 18, [-4.5, -1.5, 1.5, 4.5]);
  // In der Mitte der Eingang zwischen zwei Türmen, an den Enden je ein Turm
  F.box(0, 0, z - d / 2 + 0.4, 4.6, 10.2, d, badcreme, { skip: 'tb' });
  F.box(0, 9.4, z - d / 2 + 0.4, 4.7, 0.3, d + 0.24, badrot, { bottom: true }); F.box(0, 11, z + 0.3, 4.6, 0.2, 0.34, LACK.ocker, { bottom: true });
  for (let i = 0; i < 9; i++) F.box((i - 4) * 0.5, 10.2, z + 0.3, 0.17, 0.82, 0.2, LACK.ocker, { skip: 'b' });
  b.at(0, 0, z + 0.4, 0, () => {
    const n = lod ? 6 : 12;
    F.extrude(arch(0, 3.9, 0, 4.2, n), 0, 0.1, badrot, { caps: 'f' }); F.extrude(arch(0, 3, 0.01, 3.7, n), 0.105, 0.11, dunkel, EBEN);
    if (!lod) for (let i = 0; i < 9; i += 2) { const a = PI * (i + 0.5) / 9; F.extrude([[1.56, a - 0.13], [1.9, a - 0.13], [1.9, a + 0.13], [1.56, a + 0.13]].map(([r, q]) => [cos(q) * r, 2.2 + sin(q) * r]), 0.1, 0.12, badcreme, { caps: 'f' }); }
    for (const u of [-1.1, 1.1]) hufeisen(b, u, 5.6, 0.85, 1.9);
  });
  for (const x of [-4.1, 4.1]) badturm(b, x, z - 1.5, 3.9, 13);
  for (const x of [-19.9, 19.9]) badturm(b, x, z - 1.5, 3.9, 13.4);
  // Rasen und niedrige Büsche davor; die Platanen des Parks fehlen, sie verdeckten das Haus
  b.organisch(() => beide(s => F.box(s * 12, 0, -1, 18.4, 0.24, 1.9, P.grass[1], { skip: 'b' })), RINDE);
  for (const x of [-20, -16.6, -12.4, -7.6, 7.4, 11.6, 15.4, 20.2]) busch(b, x, 0.4, -1.1, 0.72);
}));

// Coburg, das Rathaus am Markt: vier Geschosse mit blauen Feldern und goldenem Schmuck, der gelbe Mittelteil mit Balkon und Uhrgiebel, an der
// linken Ecke der rote Coburger Erker, auf dem Mansarddach die offene Laterne. Rechts daneben das rosa Haus mit dem Rokokogiebel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S verkleinert am Ende alles. x = 0 ist die linke Kante des Rathauses, z = 0 seine Vorderwand, +z der Markt.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, davorFrei, sockelMitTor } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon } from './wahrzeichen-formen.js';

const { PI, cos, sin } = Math;
const S = 0.78;
const grau = mix(FASSADE.nebel, FASSADE.blech, 0.32);
const FARBE = {
  grau, fuge: mix(grau, FASSADE.anthrazit, 0.22), wand: mix(FASSADE.weiss, FASSADE.frost, 0.6), blau: mix(LACK.kornblume, FASSADE.weiss, 0.28), gelb: mix(PUTZ.land[1], FASSADE.creme, 0.35),
  gold: mix(P.gold, FASSADE.sandstein, 0.72), goldhell: mix(P.gold, FASSADE.creme, 0.62), rot: mix(LACK.weinrot, LACK.lachs, 0.6), rosa: mix(LACK.lachs, PUTZ.bunt[4], 0.6), relief: mix(FASSADE.creme, LACK.lachs, 0.25),
  rahmen: mix(HOLZ.schwarz, FASSADE.schiefer, 0.6), dunkel: mix(HOLZ.schwarz, FASSADE.anthrazit, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), weiss: FASSADE.weiss, hell: mix(PUTZ.hell[1], FASSADE.creme, 0.5),
  ziegel: mix(mix(DECKE.braun, DECKE.dunkelrot, 0.35), DECKE.pech, 0.15), kupfer: mix(DECKE.kupfer, LACK.tuerkis, 0.2), blei: mix(DECKE.schiefer, P.ink, 0.25), eisen: mix(P.darkMetal, P.ink, 0.4), tuer: mix(HOLZ.dunkel, HOLZ.braun, 0.4),
};
const [B, T] = [33, 17.5]; // Breite und Tiefe des Rathauses
const TRAUFE = 17.4;
const beide = fn => { fn(-1); fn(1); };

// ==== Einzelteile ==========================================================================================================================
/** Bei Tag sind die Scheiben auf den Fotos fast schwarz. Nur wo abends Licht brennt, sitzt Glas. */
const scheibe = (b, x, y, fn) => (b.brennt(x, y) ? fn(b.G, FARBE.glas, { licht: true }) : fn(b.F, FARBE.dunkel));
/** Fenster mit dunklem Kreuzstock: x Mitte, y Unterkante, um: Farbe der gemalten Umrahmung. */
function fenster(b, x, y, w, h, z, um) {
  const { F, lod } = b;
  if (um) F.box(x, y - 0.12, z + 0.02, w + 0.3, h + 0.26, 0.08, um, { skip: 'k', bottom: true });
  const v = z + (um ? 0.07 : 0.02);
  scheibe(b, x, y, (G, farbe, o) => G.rect(x, y, v, w, h, farbe, o));
  if (lod) return;
  F.rect(x, y, v + 0.012, 0.1, h, FARBE.weiss);
  F.rect(x, y + h * 0.62, v + 0.014, w, 0.09, FARBE.weiss);
}
/** Ornament über oder unter einem Fenster: ein geschweifter Bogen mit einer Muschel in der Mitte. */
function schmuck(b, x, y, z, w, farbe, h = 0.42) {
  const { F, lod } = b;
  F.extrude([[x - w / 2, y], [x + w / 2, y], [x + w * 0.36, y + h * 0.55], [x, y + h], [x - w * 0.36, y + h * 0.55]], z, z + 0.08, farbe, { caps: 'f' });
  if (!lod) F.ball(x, y + h * 0.5, z + 0.06, h * 0.32, FARBE.goldhell, { ws: 6, hs: 4 });
}
/** Rocaille aus weißem Stuck: zwei gebogene Blätter um eine Muschel. */
function rocaille(b, x, y, z, w, h) {
  const { F } = b;
  const { weiss } = FARBE;
  const bogen = (r, k) => Array.from({ length: 5 }, (_, i) => { const a = PI * (0.08 + 0.2 * i); return [cos(a) * r, sin(a) * r * k]; });
  const blatt = [...bogen(0.5, 1), ...bogen(0.36, 0.62).reverse()];
  beide(s => {
    const pts = blatt.map(([p, q]) => [x + s * (0.27 + p * 0.5) * w, y + q * 2 * h - (p < 0 ? h * 0.25 : 0)]);
    F.extrude(s > 0 ? pts : pts.reverse(), z - 0.02, z + 0.07, weiss, { caps: 'f' });
  });
  F.ball(x, y + h * 0.45, z, h * 0.34, weiss, { ws: 6, hs: 4 });
}
/** Gaube mit rundem Kopf auf der steilen Dachfläche. */
function gaube(b, x, y, z, w = 1.15, h = 1.5) {
  const { F, lod } = b;
  const n = lod ? 4 : 8;
  b.dach(() => F.extrude(arch(x, w + 0.44, y + 0.02, h + 0.34, n), z - 2.2, z + 0.14, FARBE.blei, { caps: 'f' }));
  F.extrude(arch(x, w + 0.2, y - 0.06, h + 0.22, n), z + 0.1, z + 0.2, FARBE.grau, { caps: 'f' });
  scheibe(b, x, y, (G, farbe, o) => G.extrude(arch(x, w * 0.76, y + 0.12, h - 0.16, n), z + 0.2, z + 0.215, farbe, { caps: 'f', sides: false, ...o }));
  if (!lod) { F.rect(x, y + 0.12, z + 0.228, 0.08, h - 0.2, FARBE.weiss); F.rect(x, y + h * 0.55, z + 0.23, w * 0.76, 0.07, FARBE.weiss); }
}
/** Rundes Dachauge im flachen Dach. */
function auge(b, x, y, z, r = 0.42) {
  const { F, lod } = b;
  const rund = R => circle(R, lod ? 6 : 10).map(([p, q]) => [p + x, q + y]);
  F.extrude(rund(r), z - 1.8, z, FARBE.grau, { caps: 'f' });
  F.extrude(rund(r * 0.6), z, z + 0.012, FARBE.dunkel, { caps: 'f', sides: false });
}
/** Mansarddach über [x0, x1, z0, z1]: unten steil, darüber das flache Walmdach. ein: Rücksprung, h1, h2: Höhen, walm: Länge des Walms oben. */
function mansarde(b, [x0, x1, z0, z1], y, { ein, h1, h2, walm, links = 1, rechts = 1 }) {
  const { F } = b;
  const ring = (e, l, r) => [[x0 - e * l, z0 - e], [x1 + e * r, z0 - e], [x1 + e * r, z1 + e], [x0 - e * l, z1 + e]];
  const zm = (z0 + z1) / 2;
  b.dach(() => {
    loft(F, [[ring(0.55, links, rechts), y], [ring(-ein, links, rechts), y + h1]], FARBE.ziegel, { bottom: true, top: false });
    const [u, v] = [x0 + (links ? walm : 0), x1 - (rechts ? walm : 0)];
    loft(F, [[ring(0.35 - ein, links, rechts), y + h1 + 0.34], [[[u, zm - 0.06], [v, zm - 0.06], [v, zm + 0.06], [u, zm + 0.06]], y + h1 + 0.34 + h2]], FARBE.ziegel, { bottom: true });
  });
  loft(F, [[ring(0.12 - ein, links, rechts), y + h1 - 0.12], [ring(0.24 - ein, links, rechts), y + h1 + 0.3]], FARBE.grau, { bottom: true, top: false });
}

// ==== Das Rathaus ==========================================================================================================================
const LINKS = [3.05, 5.6, 8.15, 10.72];
const MITTE = [13.98, 16.1, 18.22, 20.34];
const RECHTS = [23.42, 25.75, 28.08, 30.4];
function erdgeschoss(b) {
  const { F, G, lod } = b;
  const { fuge, weiss, tuer, rot, eisen, glas } = FARBE;
  const n = lod ? 5 : 10;
  F.box(B / 2, 0, -T / 2, B, 5.46, T, grau, { skip: 'b' });
  b.at(B / 2, 0, -T / 2, 0, () => sockelMitTor(F, B, T, 0.75, 0.17, fuge, [[0, 4.3 - B / 2, 0.66], [0, 17.2 - B / 2, 1.25]]));
  if (!lod) for (const y of [1.55, 2.35, 3.15, 3.95, 4.75]) F.rect(B / 2, y, 0.012, B - 0.1, 0.06, fuge); // Fugen der Quader
  F.box(B / 2, 5.14, 0.06, B + 0.2, 0.34, 0.36, grau, { skip: 'k', bottom: true });
  // Rundbogenfenster mit weißen Rahmen, drei davon breit
  for (const [x, w, y, h] of [[4.3, 2.95, 1.3, 2.9], [9.5, 2.95, 1.3, 2.9], [13.7, 1.5, 1.3, 2.65], [20.75, 1.5, 1.3, 2.65], [23.45, 1.5, 1.3, 2.65], [27, 2.95, 1.3, 2.9], [30.4, 1.5, 1.3, 2.65]]) {
    F.extrude(arch(x, w + 0.34, y - 0.2, h + 0.38, n), 0, 0.06, fuge, { caps: 'f' });
    F.extrude(arch(x, w, y, h, n), 0.06, 0.09, weiss, { caps: 'f' });
    const k = w > 2 ? [-1, 0, 1].map(i => i * w * 0.315) : [-0.34, 0.34];
    const bw = w > 2 ? w * 0.27 : 0.54;
    for (const u of k) {
      G.rect(x + u, y + 0.12, 0.1, bw, 1.45, glas, { licht: b.brennt(x + u, 1) });
      if (!lod) G.rect(x + u, y + 1.7, 0.1, bw, u === 0 ? 0.95 : w > 2 ? 0.55 : 0.66, glas, { licht: b.brennt(x + u, 1) });
    }
    if (!lod) { F.ball(x, y + h + 0.42, 0.12, 0.26, FARBE.goldhell, { ws: 6, hs: 5 }); F.box(x, y + h + 0.06, 0.1, 0.4, 0.42, 0.2, grau, { skip: 'k', bottom: true }); }
  }
  // Die Tür zum Ratskeller in der linken Arkade
  F.box(4.3, 0, 0.065, 1.25, 3, 0.13, tuer, { skip: 'kb' });
  // Das Portal unter dem Balkon
  F.extrude(arch(17.2, 2.5, 0, 4.35, n), 0, 0.1, fuge, { caps: 'f' });
  F.extrude(arch(17.2, 2, 0, 4.05, n), 0.1, 0.12, tuer, { caps: 'f' });
  if (!lod) { F.rect(17.2, 0, 0.134, 0.08, 4, FARBE.dunkel); F.rect(17.2, 2.7, 0.136, 1.96, 0.1, FARBE.dunkel); beide(s => F.box(17.2 + s * 0.5, 0.35, 0.14, 0.62, 0.95, 0.04, HOLZ.braun, { skip: 'k', bottom: true })); }
  F.box(17.2, 0, 0.6, 3.4, 0.17, 1.4, grau, { skip: 'kb' });
  // Der Balkon auf vier roten Pfeilerpaaren mit seinem Eisengitter
  for (const x of [12.2, 15.02, 19.38, 22.2]) {
    F.box(x, 0, 1.28, 0.78, 0.7, 0.78, rot, { skip: 'b' });
    F.cyl(x, 0.7, 1.28, 0.31, 0.27, 3.6, rot, { seg: lod ? 6 : 10, top: false });
    F.box(x, 4.28, 1.28, 0.7, 0.72, 0.7, rot, { bottom: true });
    if (!lod) F.box(x, 4.5, 1.66, 0.5, 0.3, 0.06, FARBE.goldhell, { skip: 'k', bottom: true });
    F.box(x, 0, 0.12, 0.7, 5, 0.3, rot, { skip: 'kb' });
  }
  F.box(17.2, 5, 0.86, 10.9, 0.62, 1.72, grau, { skip: 'k', bottom: true });
  F.box(17.2, 5.62, 0.92, 11.2, 0.22, 1.9, FARBE.weiss, { skip: 'k', bottom: true });
  gitter(b, 11.75, 22.65, 5.84, 1.72, eisen);
}
function gitter(b, x0, x1, y, z, farbe) {
  const { F, lod } = b;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y + 0.95, z, w, 0.08, 0.1, farbe, { bottom: true });
  beide(s => F.box(s > 0 ? x1 : x0, y + 0.95, z / 2, 0.08, 0.08, z, farbe, { bottom: true }));
  if (lod) return void F.box(m, y + 0.3, z, w, 0.3, 0.04, farbe, { bottom: true });
  F.box(m, y + 0.1, z, w, 0.07, 0.08, farbe, { bottom: true });
  for (let i = 0; i <= 28; i++) F.box(x0 + w * i / 28, y, z, 0.05, 0.95, 0.05, farbe, { skip: 'bt' });
  beide(s => { for (let i = 1; i < 4; i++) F.box(s > 0 ? x1 : x0, y, z * i / 4, 0.05, 0.95, 0.05, farbe, { skip: 'bt' }); });
  // Schnörkel: kleine Rauten zwischen den Stäben
  for (let i = 0; i < 14; i++) { const u = x0 + w * (2 * i + 1) / 28; F.quad([u, y + 0.24, z + 0.034], [u + 0.2, y + 0.52, z + 0.034], [u, y + 0.8, z + 0.034], [u - 0.2, y + 0.52, z + 0.034], farbe); }
}
function obergeschosse(b) {
  const { F, lod } = b;
  const { wand, blau, gelb, gold, goldhell, rot, fuge } = FARBE;
  F.box(B / 2, 5.46, -T / 2, B, TRAUFE - 5.46, T, wand, { skip: 'bt' });
  F.box(B / 2, 5.5, 0.05, B + 0.12, 0.38, 0.14, gold, { skip: 'k', bottom: true });
  // Der gelbe Mittelteil zwischen grauen Lisenen, an der rechten Ecke noch eine
  F.box(17.15, 5.88, 0.05, 8.5, TRAUFE - 5.94, 0.16, gelb, { skip: 'kbt' });
  for (const [x, w] of [[12.35, 1.3], [21.95, 1.3], [32.45, 1.18]]) {
    F.box(x, 5.88, 0.1, w, TRAUFE - 5.94, 0.26, grau, { skip: 'kbt' });
    if (!lod) for (let i = 1; i < 14; i++) F.rect(x, 5.9 + i * 0.8, 0.242, w - 0.04, 0.05, fuge);
  }
  for (const [reihe, mitte] of [[LINKS, false], [MITTE, true], [RECHTS, false]]) for (const x of reihe) {
    const z = mitte ? 0.13 : 0;
    if (!mitte) for (const [y, h] of [[9.72, 1.36], [13.62, 1.2]]) F.box(x, y, 0.02, 1.76, h, 0.1, blau, { skip: 'k', bottom: true });
    fenster(b, x, 6.62, 1.3, 2.3, z, mitte ? goldhell : gold);
    fenster(b, x, 11.34, 1.3, 2.04, z, mitte ? goldhell : gold);
    fenster(b, x, 15.05, 1.3, 1.36, z, mitte ? goldhell : gold);
    // Rocaillen: außen golden, in der Mitte rot unter geschweiften Verdachungen
    schmuck(b, x, 9.12, z + 0.02, mitte ? 1.7 : 1.5, mitte ? rot : gold, mitte ? 0.62 : 0.5);
    schmuck(b, x, 13.56, z + (mitte ? 0.02 : 0.08), mitte ? 1.7 : 1.4, mitte ? rot : gold, mitte ? 0.66 : 0.5);
    if (mitte) F.box(x, 10.32, z + 0.03, 1.46, 0.6, 0.08, rot, { skip: 'k', bottom: true });
    if (mitte && !lod) for (const [y, w] of [[9.78, 1.9], [14.26, 1.9]]) beide(s => F.rod([x + s * w / 2, y - 0.42, z + 0.1], [x, y, z + 0.12], 0.07, gold, { seg: 4 }));
    if (!lod) { F.rect(x, 16.62, z + 0.03, 1.2, 0.22, gold); if (mitte) beide(s => F.ball(x + s * 0.4, 10.62, z + 0.08, 0.16, FARBE.relief, { ws: 5, hs: 4 })); }
  }
  // Kranzgesims
  F.box(B / 2, 16.98, -T / 2, B + 0.5, 0.42, T + 0.5, gold, { bottom: true, top: false });
  F.box(B / 2, 17.2, -T / 2, B + 0.86, 0.24, T + 0.86, grau, { bottom: true });
  // Die Seite zur Gasse links und die Rückwand
  b.at(0, 0, -T / 2, -PI / 2, () => { for (const y of [6.62, 11.34, 15.05]) for (const u of [-4.6, -1.4, 1.8, 4.6]) fenster(b, u, y, 1.25, y > 15 ? 1.36 : 2.1, 0.01, gold); });
}
function uhrgiebel(b) {
  const { F, lod } = b;
  const { gold, goldhell, weiss, eisen, kupfer } = FARBE;
  const [x0, x1, y, x, h] = [11.6, 22.75, 17.44, 17.18, 3.5];
  F.extrude([[x0 + 0.3, y], [x1 - 0.3, y], [x, y + h - 0.12]], -3.4, 0.14, goldhell, { caps: 'f' });
  // Das graue Gesims läuft um das Dreieck
  F.box(x, y - 0.02, 0.2, x1 - x0 + 0.5, 0.3, 0.66, grau, { skip: 'k', bottom: true });
  for (const [u, s] of [[x0 - 0.2, 1], [x1 + 0.2, -1]]) b.dach(() => F.extrude(s > 0
    ? [[u, y + 0.1], [u + 0.62, y + 0.1], [x, y + h - 0.02], [x, y + h + 0.44]]
    : [[u - 0.62, y + 0.1], [u, y + 0.1], [x, y + h + 0.44], [x, y + h - 0.02]], -3.2, 0.5, grau, { caps: 'f', bottom: true }));
  const rund = (r, n) => circle(r, n).map(([p, q]) => [p + x, q + y + 1.36]);
  F.extrude(rund(0.98, lod ? 8 : 18), 0.14, 0.24, gold, { caps: 'f' });
  F.extrude(rund(0.78, lod ? 8 : 18), 0.24, 0.26, weiss, { caps: 'f' });
  F.extrude(rund(0.46, lod ? 6 : 12), 0.26, 0.272, grau, { caps: 'f', sides: false });
  if (!lod) {
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; F.rod([x + sin(a) * 0.56, y + 1.36 + cos(a) * 0.56, 0.27], [x + sin(a) * 0.7, y + 1.36 + cos(a) * 0.7, 0.27], 0.028, eisen, { seg: 3 }); }
    F.rod([x, y + 1.36, 0.29], [x + 0.36, y + 1.6, 0.29], 0.04, gold, { seg: 3 });
    F.rod([x, y + 1.36, 0.29], [x - 0.12, y + 2, 0.29], 0.032, gold, { seg: 3 });
    // Rankenwerk: Buckel und Bögen, nach außen kleiner
    beide(s => { for (const [u, v, r] of [[1.4, 0.95, 0.3], [2.05, 0.62, 0.26], [1.5, 0.45, 0.22], [2.75, 0.5, 0.22], [3.4, 0.4, 0.17], [1.15, 1.75, 0.2]]) F.ball(x + s * u, y + v, 0.14, r, gold, { ws: 6, hs: 4 }); });
  }
  // Auf der Spitze der heilige Mauritius mit Stab und Schild
  F.box(x, y + h + 0.3, 0.1, 0.5, 0.42, 0.5, grau, { bottom: true });
  F.cyl(x, y + h + 0.72, 0.1, 0.2, 0.13, 0.85, kupfer, { seg: 6 });
  F.ball(x, y + h + 1.7, 0.1, 0.16, kupfer, { ws: 6, hs: 5 });
  if (!lod) { F.rod([x + 0.12, y + h + 1.3, 0.14], [x + 0.36, y + h + 1.85, 0.2], 0.045, kupfer, { seg: 4 }); F.box(x - 0.2, y + h + 0.8, 0.26, 0.26, 0.4, 0.06, FARBE.gold, { bottom: true }); }
}
function dachwerk(b) {
  const { F, lod } = b;
  mansarde(b, [0, B, -T, 0], TRAUFE, { ein: 2.9, h1: 3.95, h2: 2.7, walm: 9.6 });
  for (const x of [4.7, 9.8, 24.35, 28.7]) gaube(b, x, TRAUFE + 0.95, -0.55);
  if (!lod) for (const x of [8.2, 14.2, 20.2, 26.2]) auge(b, x, TRAUFE + 5.02, -3.6);
  F.box(30.6, TRAUFE + 1, -12.6, 1.1, 6.6, 1.3, mix(FARBE.ziegel, STEIN.bruch, 0.35), { skip: 'b' });
  laterne(b, 17.18, TRAUFE + 6.2, -T / 2);
}
/** Die offene Laterne: achteckig, schlanke Pfeiler mit Bögen, grüne Kuppel und darauf ein zweites Laternchen mit Spitze. */
function laterne(b, x, y, z) {
  const { F, lod } = b;
  const { blei, kupfer, gold, eisen, fuge } = FARBE;
  const acht = r => ngon(8, r, PI / 8).map(([p, q]) => [p + x, q + z]);
  loft(F, [[acht(2.05), y - 1.4], [acht(1.95), y + 0.9], [acht(2.15), y + 1.1]], blei, { bottom: true });
  loft(F, [[acht(1.98), y + 1.1], [acht(1.98), y + 2.15]], grau, { top: true });
  if (!lod) for (let i = 0; i < 8; i++) b.at(x, 0, z, i * PI / 4, () => { for (const u of [-0.36, 0, 0.36]) F.rect(u, y + 1.3, 1.98 * cos(PI / 8) + 0.012, 0.16, 0.66, fuge); });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4; F.box(x + sin(a) * 1.72, y + 2.15, z + cos(a) * 1.72, 0.44, 2.7, 0.44, grau, { skip: 'bt' }); }
  if (!lod) for (let i = 0; i < 8; i++) b.at(x, 0, z, i * PI / 4, () => F.extrude([[-0.7, y + 4.85], [-0.7, y + 4.1], ...arch(0, 1.02, y + 3.9, 0.6, 6).slice(1).reverse(), [0.7, y + 4.1], [0.7, y + 4.85]].filter(([, v]) => v > y + 4), 1.42, 1.66, grau, { caps: 'fb', bottom: true }));
  loft(F, [[acht(1.9), y + 4.6], [acht(1.9), y + 5], [acht(2.24), y + 5.26], [acht(2.24), y + 5.42]], grau, { bottom: true });
  if (!lod) F.rod([x, y + 4.1, z], [x, y + 4.75, z], 0.07, eisen, { seg: 4 }).lathe(x, y + 3.5, z, [[0.42, 0], [0.34, 0.12], [0.26, 0.5], [0.12, 0.68], [0.02, 0.72]], gold, { seg: 8, bottom: true });
  const seg = lod ? 8 : 16;
  b.dach(() => F.lathe(x, y + 5.42, z, [[2.1, 0], [2.04, 0.5], [1.76, 1.05], [1.25, 1.5], [0.72, 1.72]], kupfer, { seg }));
  F.cyl(x, y + 7.06, z, 0.62, 0.56, 1.3, blei, { seg: 8 });
  if (!lod) for (let i = 0; i < 8; i++) b.at(x, 0, z, i * PI / 4, () => F.rect(0, y + 7.3, 0.57, 0.22, 0.75, FARBE.weiss));
  b.dach(() => F.lathe(x, y + 8.36, z, [[0.8, 0], [0.72, 0.18], [0.42, 0.42], [0.2, 0.7], [0.26, 0.95], [0.08, 1.25], [0.04, 2.1]], blei, { seg: 8, bottom: true }));
  F.ball(x, y + 10.05, z, 0.2, gold, { ws: 8, hs: 6 });
  F.rod([x, y + 10, z], [x, y + 11.1, z], 0.045, eisen, { seg: 4 });
}

// ==== Der Coburger Erker ===================================================================================================================
function erker(b) {
  const { F, lod } = b;
  const { rot, rosa, relief, blei, gold, kupfer } = FARBE;
  const [x, z] = [-0.1, -0.1];
  const acht = r => ngon(8, r, PI / 8).map(([p, q]) => [p + x, q + z]);
  // Roter Eckpfeiler mit der Figur des Baumeisters, darüber die Kragringe
  F.box(-0.12, 0, -0.12, 0.8, 9.4, 0.8, rot, { skip: 'b' });
  if (!lod) { F.box(-0.12, 5.9, 0.3, 0.5, 0.26, 0.4, relief, { bottom: true }); F.cyl(-0.12, 6.16, 0.34, 0.2, 0.15, 1.05, relief, { seg: 6 }); F.ball(-0.12, 7.36, 0.34, 0.17, relief, { ws: 6, hs: 5 }); }
  loft(F, [[acht(0.45), 8.5], [acht(0.72), 9], [acht(0.8), 9.3], [acht(1.2), 9.8], [acht(1.3), 10.1], [acht(1.62), 10.45]], [rot, gold, rot, gold, rot], { bottom: true });
  loft(F, [[acht(1.38), 10.45], [acht(1.38), 17.1]], relief, { top: false });
  for (const [y, h, r] of [[10.45, 0.26, 1.58], [11.42, 0.26, 1.58], [13.5, 0.28, 1.6], [15.3, 0.26, 1.58], [16.92, 0.42, 1.72]]) loft(F, [[acht(r - 0.1), y], [acht(r), y + 0.08], [acht(r), y + h]], rot, { bottom: true });
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * PI / 4;
    F.cyl(x + sin(a) * 1.4, 10.7, z + cos(a) * 1.4, 0.15, 0.15, 6.3, rot, { seg: lod ? 4 : 6, top: false });
    b.at(x, 0, z, i * PI / 4, () => {
      const v = 1.38 * cos(PI / 8) + 0.012;
      F.rect(0, 11.76, v, 0.74, 1.66, FARBE.dunkel);
      F.rect(0, 15.62, v, 0.74, 1.2, FARBE.dunkel);
      if (lod) return;
      for (const [y, h] of [[11.76, 1.66], [15.62, 1.2]]) F.rect(0, y, v + 0.012, 0.09, h, rosa);
      for (const y of [10.86, 14.05]) { F.rect(0, y, v, 0.6, y > 12 ? 1.05 : 0.46, rosa); F.ball(0, y + (y > 12 ? 0.55 : 0.24), v, 0.2, relief, { ws: 5, hs: 4 }); }
    });
  }
  b.dach(() => loft(F, [[acht(1.86), 17.34], [acht(1.7), 17.6], [acht(1.62), 18.3], [acht(1.3), 19.05], [acht(0.72), 19.6], [acht(0.3), 20.1], [acht(0.06), 21]], blei, { bottom: true, smooth: 0.6 }));
  F.rod([x, 20.8, z], [x, 22, z], 0.05, FARBE.eisen, { seg: 4 });
  F.ball(x, 21.3, z, 0.16, gold, { ws: 6, hs: 5 });
  F.box(x, 21.9, z, 0.24, 0.75, 0.16, kupfer, { bottom: true });
}

// ==== Das rosa Nachbarhaus =================================================================================================================
const [NX, NB, NT, NZ, NTR] = [33.22, 18.7, 15.4, -0.45, 11.3];
function nachbar(b) {
  const { F, G, lod } = b;
  const { hell, rosa, rot, relief, fuge, glas, dunkel } = FARBE;
  const x = u => NX + u;
  const [m, tief] = [x(NB / 2), NZ - NT / 2];
  F.box(m, 0, tief, NB, NTR, NT, hell, { skip: 'bt' });
  F.box(m, 0, tief, NB + 0.22, 0.75, NT + 0.22, fuge, { skip: 'b' });
  for (const [y, h, a] of [[4.02, 0.34, 0.3], [7.86, 0.24, 0.2], [10.98, 0.36, 0.62]]) F.box(m, y, tief, NB + a, h, NT + a, y > 10 ? grau : rosa, { bottom: true });
  // Graue Eckstreifen und der vortretende Mittelteil
  for (const u of [0.32, NB - 0.42]) F.box(x(u), 0.75, NZ + 0.05, u < 1 ? 0.5 : 0.92, NTR - 0.8, 0.22, grau, { skip: 'kbt' });
  F.box(x(8.9), 0.75, NZ + 0.12, 7.3, NTR - 0.75, 0.36, hell, { skip: 'kbt' });
  const achsen = [1.35, 3, 4.65, 6.35, 8.02, 9.7, 11.4, 13.25, 15.05, 16.95];
  for (const [i, u] of achsen.entries()) {
    const mitte = i > 2 && i < 7;
    const z = NZ + (mitte ? 0.3 : 0);
    if (i !== 5) fenster(b, x(u), 1.15, 1.02, 2.1, z, rot);
    for (const y of [5, 8.55]) {
      fenster(b, x(u), y, 1.04, 2.05, z, rosa);
      if (!mitte) F.rect(x(u), y - 0.62, z + 0.012, 1.1, 0.36, rosa);
    }
    if (mitte && !lod) for (const y of [4.42, 7.18, 8.12, 10.72]) rocaille(b, x(u), y, z, 1.4, y > 8 && y < 9 ? 0.28 : 0.42);
  }
  // Der Eingang im Mittelteil
  F.box(x(9.7), 0.1, NZ + 0.34, 1.7, 3.5, 0.2, fuge, { skip: 'kb' });
  G.rect(x(9.7), 0.2, NZ + 0.452, 1.3, 3.1, glas, { licht: true });
  F.box(x(9.7), 0, NZ + 0.7, 2.2, 0.17, 1.1, grau, { skip: 'kb' });
  // Rokokogiebel mit vier Bogenfenstern
  const [g, gz] = [x(8.9), NZ + 0.18];
  const kontur = s => [[3.65, 11.34], [3.65, 14.5], [3.95, 14.62], [3.7, 15.1], [3.05, 15.45], [2.6, 16.15], [1.6, 16.7], [0.9, 17.5], [0.34, 17.95]].map(([p, q]) => [g + s * p, q]);
  F.extrude([...kontur(-1), ...kontur(1).reverse()].reverse(), gz - 2.6, gz, hell, { caps: 'f' });
  const rand = kontur(1).slice(2).map(([p, q]) => [p - g, q]);
  if (!lod) for (let i = 0; i + 1 < rand.length; i++) beide(s => F.rod([g + s * rand[i][0], rand[i][1], gz], [g + s * rand[i + 1][0], rand[i + 1][1], gz], 0.13, rosa, { seg: 5 }));
  for (const u of [-2.55, -0.85, 0.85, 2.55]) {
    F.extrude(arch(g + u, 1.36, 12.02, 2.2, lod ? 4 : 8), gz, gz + 0.08, rosa, { caps: 'f' });
    scheibe(b, g + u, 12, (T2, farbe, o) => T2.extrude(arch(g + u, 1.04, 12.14, 1.95, lod ? 4 : 8), gz + 0.08, gz + 0.092, farbe, { caps: 'f', sides: false, ...o }));
    if (!lod) { F.rect(g + u, 12.14, gz + 0.105, 0.08, 1.9, FARBE.weiss); F.rect(g + u, 13.35, gz + 0.107, 1.04, 0.07, FARBE.weiss); }
  }
  F.box(g, 14.5, gz + 0.06, 7.6, 0.22, 0.3, rosa, { skip: 'k', bottom: true });
  if (!lod) {
    for (const [u, y, w, h] of [[0, 14.86, 1.9, 0.5], [-1.95, 14.82, 1.7, 0.5], [1.95, 14.82, 1.7, 0.5], [-1.2, 15.5, 1.5, 0.55], [1.2, 15.5, 1.5, 0.55], [0, 16.55, 1.5, 0.55]]) rocaille(b, g + u, y, gz, w, h);
    F.extrude(circle(0.34, 10).map(([a, c]) => [g + a, 15.98 + c]), gz, gz + 0.05, dunkel, { caps: 'f' }); // das kleine Rundfenster
  }
  F.box(g, 17.9, gz - 0.4, 0.72, 0.3, 0.88, relief, { bottom: true });
  F.ball(g, 18.45, gz - 0.4, 0.26, FARBE.blei, { ws: 6, hs: 5 });
  F.rod([g, 18.6, gz - 0.4], [g, 19.4, gz - 0.4], 0.07, FARBE.blei, { seg: 4 });
  mansarde(b, [NX, NX + NB, NZ - NT, NZ], NTR + 0.02, { ein: 1.5, h1: 3.1, h2: 2.75, walm: 6.4, links: 0 });
  for (const u of [2.95, 15.1]) gaube(b, x(u), NTR + 0.7, NZ - 0.12, 1.05, 1.45);
  if (!lod) for (const u of [1.7, 4.3, 14.2, 16]) auge(b, x(u), NTR + 4.05, NZ - 1.85, 0.5);
  // Die rechte Seite zur Gasse
  b.at(NX + NB, 0, tief, PI / 2, () => {
    for (const u of [-5.4, -2.7, 0, 2.7, 5.4]) { fenster(b, u, 1.15, 1.02, 2.1, 0.01, rot); for (const y of [5, 8.55]) { fenster(b, u, y, 1.04, 2.05, 0.01, rosa); F.rect(u, y - 0.62, 0.012, 1.1, 0.36, rosa); } }
    for (const u of [-3.6, 0, 3.6]) gaube(b, u, NTR + 0.7, -0.12, 1.05, 1.45);
  });
  F.rect(x(9.7), 3.3, NZ + 0.455, 1.3, 0.06, dunkel);
}

// ==== Drei Fahnen vor dem Haus =============================================================================================================
function fahnen(b) {
  const { F, lod } = b;
  const z = 3;
  const gestreift = [[P.ink, LACK.geranie, LACK.sonne], [FASSADE.weiss, mix(LACK.kornblume, FASSADE.frost, 0.35)]];
  for (const [i, x] of [24.9, 28.4, 31.9].entries()) {
    F.cyl(x, 0, z, 0.075, 0.055, 11.6, FASSADE.alu, { seg: lod ? 4 : 6 });
    F.rod([x, 10.75, z], [x + 1.75, 10.75, z], 0.035, FASSADE.alu, { seg: 4 });
    const farben = i ? gestreift[i - 1] : [mix(LACK.kornblume, P.marine, 0.6)];
    const w = 1.62 / farben.length;
    const falte = u => sin(u * 4.1 + i) * 0.1;
    for (const [k, farbe] of farben.entries()) for (let j = 0; j < 2; j++) {
      const [u0, u1] = [0.09 + w * (k + j / 2), 0.09 + w * (k + (j + 1) / 2)];
      F.quad([x + u0, 3.5, z + falte(u0) * 1.6], [x + u1, 3.5, z + falte(u1) * 1.6], [x + u1, 10.7, z + falte(u1) * 0.3], [x + u0, 10.7, z + falte(u0) * 0.3], farbe, { beide: true });
    }
    if (!i && !lod) for (let k = 0; k < 12; k++) { const a = k * PI / 6; const [u, y] = [0.9 + sin(a) * 0.5, 7.6 + cos(a) * 0.5]; F.rect(x + u, y, z + falte(u) * (1.6 - 1.3 * (y - 3.5) / 7.2) + 0.03, 0.12, 0.12, LACK.sonne); } // (sie folgen den Falten des Tuchs)
  }
}

export const rathausCoburg = davorFrei(bauwerk(44, 14.2, 28, b => b.xf([-25.2 * S, 0, 0], [0, 0, 0], S, () => {
  erdgeschoss(b);
  obergeschosse(b);
  uhrgiebel(b);
  dachwerk(b);
  erker(b);
  nachbar(b);
  fahnen(b);
})));

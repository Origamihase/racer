// Trondheim, die Westfront des Nidarosdoms: über den Portalen drei Reihen mit Figuren, in der Mitte die Rosette unter ihrem Giebel,
// links und rechts die beiden Westtürme, dahinter das grüne Dach des Langhauses und der Vierungsturm mit seinem Helm aus Kupfer.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, z = 0 ist die Ebene der Figurenwand.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';

const S = 0.875;
const grau = mix(mix(STEIN.schiefer, STEIN.bruch, 0.1), mix(LACK.oliv, LACK.taube, 0.55), 0.5);
const FARBE = {
  stein: grau, sims: mix(grau, mix(STEIN.granit, LACK.taube, 0.45), 0.4), fries: mix(grau, P.ink, 0.2), nische: mix(grau, P.ink, 0.52), tief: mix(P.ink, HOLZ.schwarz, 0.15),
  marmor: mix(FASSADE.weiss, STEIN.kalk, 0.32), figur: mix(STEIN.granit, LACK.taube, 0.42), glas: mix(P.ink, mix(LACK.weinrot, LACK.kornblume, 0.45), 0.34), tuer: mix(STEIN.schiefer, P.ink, 0.42), eisen: mix(P.darkMetal, P.ink, 0.4),
  kupfer: DECKE.kupfer, michael: mix(DECKE.kupfer, P.ink, 0.45), helm: mix(STEIN.granit, LACK.taube, 0.35), gold: P.gold, scheibe: mix(mix(LACK.salbei, LACK.taube, 0.45), P.ink, 0.35),
};
const FLACH = { caps: 'f', sides: false };
const [TIEF, OBEN, HB] = [-0.7, 21.4, 16.75]; // Rückwand der Nischen, Oberkante der Figurenwand, halbe Breite zwischen den Eckpfeilern
const kreis = (x, y, r, n) => circle(r, n).map(([p, q]) => [x + p, y + q]);
/** Vierpass als Loch oder Fläche. */
const vierpass = (x, y, r) => Array.from({ length: 12 }, (_, i) => { const [a, q] = [((i - 0.5) * Math.PI) / 6 + [0, 0, 0.26][i % 3], r * [1, 1, 0.55][i % 3]]; return [x + q * Math.cos(a), y + q * Math.sin(a)]; });
const beide = xs => [...xs.map(x => -x), ...xs];

// ---- Was in der Figurenwand steht: x Mitte rechts, die linke Hälfte ist gespiegelt ----------------------------------------------------------------
const REIHEN = [
  { xs: [2.1, 3.6, 5.1, 6.5, 10.7, 12.03, 13.36, 14.69, 15.95], w: 0.95, y: 6.3, h: 2.65, k: 8, figur: 2.02, fuss: 0.14 },
  { xs: [5.25, 6.2, 7.15, 10.2, 11.16, 12.12, 13.08, 14.04, 15, 15.96], w: 0.7, y: 9.35, h: 2.85, k: 11.35, figur: 2.2, fuss: 0.2, spitz: 13.35 },
  { xs: [5.95, 7.35, 8.75, 10.15, 11.55, 12.95, 14.35, 15.75], w: 1.06, y: 13.65, h: 4.95, k: 17.1, figur: 2.05, fuss: 0.6, spitz: 20.9, sitzt: true },
];
const BOGEN = [3.5, 5.95, 11.4, 13.95, 16.5]; // die Blendbögen im Erdgeschoss
const [SEITE, FENSTER] = [8.65, 8.65]; // Seitenportale und die Fenster darüber
const ROSE = { y: 15.5, r: 2.95 };

// ---- Kleine Bauteile --------------------------------------------------------------------------------------------------------------------------
/** Heiliger oder König aus Stein. nr wechselt Kopfbedeckung und Haltung ab. */
function heiliger(b, x, y, z, h, nr = 0, sitzt = false) {
  const { F, lod } = b;
  const { figur } = FARBE;
  if (lod || h < 1.25) { // die kleinen nur aus zwei Teilen
    F.frust(x, y, z, h * 0.32, h * 0.2, h * 0.24, h * 0.17, h * (lod ? 1 : 0.82), figur, { skip: 'kb' });
    if (!lod) F.frust(x, y + h * 0.81, z, h * 0.12, h * 0.14, h * 0.15, h * 0.14, h * 0.19, figur, { skip: 'kb' });
    return;
  }
  if (sitzt) F.frust(x, y, z + h * 0.06, h * 0.3, h * 0.34, h * 0.32, h * 0.3, h * 0.42, figur, { skip: 'kb' });
  else F.frust(x, y, z, h * 0.29, h * 0.22, h * 0.2, h * 0.18, h * 0.55, figur, { skip: 'kb' });
  F.frust(x, y + h * (sitzt ? 0.41 : 0.53), z, h * 0.2, h * 0.17, h * 0.29, h * 0.2, h * (sitzt ? 0.4 : 0.27), figur, { skip: 'kb' });
  F.frust(x, y + h * 0.79, z + h * 0.02, h * 0.1, h * 0.11, h * 0.13, h * 0.13, h * 0.14, figur, { skip: 'kb' });
  if (nr % 3 !== 2) F.frust(x, y + h * 0.92, z + h * 0.02, h * 0.12, h * 0.12, h * (nr % 3 ? 0.03 : 0.14), h * (nr % 3 ? 0.05 : 0.14), h * (nr % 3 ? 0.17 : 0.07), figur, { skip: 'kb' });
  const s = nr % 2 ? 1 : -1;
  F.box(x + s * h * 0.05, y + h * (sitzt ? 0.5 : 0.56), z + h * 0.12, h * 0.2, h * 0.08, h * 0.09, figur, { skip: 'k', bottom: true });
}
/** Spitzer Giebel über einer Nische: ein Rahmen mit Knospe. */
function wimperg(b, x, w, y0, y1, z = 0.16, voll = false) {
  const { F, lod } = b;
  const { sims, fries } = FARBE;
  const rand = [[x - w / 2, y0], [x + w / 2, y0], [x, y1]];
  if (lod) { F.extrude(rand, z - 0.1, z - 0.09, sims, FLACH); return; }
  const t = 0.12;
  const l = Math.hypot(w / 2, y1 - y0);
  const innen = [[x - w / 2 + (t * (l + w / 2)) / (y1 - y0), y0 + t], [x + w / 2 - (t * (l + w / 2)) / (y1 - y0), y0 + t], [x, y1 - (t * l) / (w / 2)]];
  F.extrude(rand, 0, z, sims, { caps: voll ? 'fb' : 'f', bottom: true });
  F.extrude(innen, z, z + 0.012, fries, FLACH);
  F.box(x, y1 - 0.12, z - 0.08, 0.17, 0.3, 0.17, sims, { skip: 'k', bottom: true });
}
/** Spitzbogen als Rahmen, t breit, von z0 bis z1 vor die Wand gelegt, oder flach bei z1. */
function bogen(b, x, y, w, h, t, z0, z1, farbe, n = 6, flach = false) {
  const m = b.lod ? 3 : n;
  b.F.extrude(arch(x, w, y, h, m, true), z0, z1, farbe, { caps: 'f', sides: !flach, bottom: !flach, holes: [arch(x, w - 2 * t, y - 0.001, h - t * 1.25, m, true).map(([p, q]) => [p, Math.max(q, y + 0.002)])] });
}
/** Säule aus hellem Marmor mit dunklem Kapitell. */
function saeule(b, x, y0, y1, z, r = 0.085) {
  const { F, lod } = b;
  const { marmor, sims } = FARBE;
  if (lod) { F.rect(x, y0, 0.04, r * 2.4, y1 - y0, marmor); return; }
  F.box(x, y0, z, r * 1.7, y1 - y0, r * 1.7, marmor, { skip: 'kbt' });
  F.frust(x, y1, z, r * 2, r * 2, r * 4.4, r * 3.6, 0.24, sims, { skip: 'kt', bottom: true });
}
/** Schmale dunkle Scharte. */
const scharte = (b, x, y, z = 0.03) => b.F.extrude(arch(x, 0.32, y, 1.05, b.lod ? 2 : 4, true), z - 0.01, z, FARBE.tief, FLACH);
/** Fiale: Schaft, vier kleine Giebel, achteckiger Helm. */
function fiale(b, x, z, w, y0, y1, y2, farbe = FARBE.helm) {
  const vorn = z > -5; // die hinteren bleiben schlicht
  const { F, lod } = b;
  const { stein, sims, nische } = FARBE;
  F.box(x, y0, z, w, y1 - y0, w, stein, { skip: 'bt' });
  F.box(x, y1 - 0.02, z, w + 0.24, 0.2, w + 0.24, sims, { bottom: true });
  F.lathe(x, y1 + 0.17, z, [[w * 0.52, 0], [w * 0.44, w * 0.5], [w * 0.09, y2 - y1 - 0.45]], farbe, { seg: 8 });
  if (lod || !vorn) return;
  F.box(x, y2 - 0.34, z, w * 0.2, 0.3, w * 0.2, sims, { bottom: true });
  for (let i = 0; i < 4; i++) b.at(x, 0, z, (i * Math.PI) / 2, () => {
    F.extrude([[-w * 0.36, y1 + 0.17], [w * 0.36, y1 + 0.17], [0, y1 + 0.17 + w * 0.85]], w * 0.4, w * 0.56, sims, { caps: 'f' });
    if (y1 - y0 > 1.5) for (const q of w > 1.5 ? [-0.3, 0, 0.3] : [0]) F.extrude(arch(q * w, w * 0.2, y0 + 0.35, (y1 - y0) * 0.78, 2, true), w / 2 + 0.01, w / 2 + 0.02, nische, FLACH);
  });
}
/** Zweiteiliges Fenster mit rundem Maßwerk darüber, x Mitte, w Öffnung. glas: Farbe der Scheiben. */
function masswerk(b, x, y, w, h, glas, { rand = 0.34, tiefe = 0.02, marmor = true } = {}) {
  const { F, lod } = b;
  const { sims } = FARBE;
  const n = lod ? 3 : 8;
  bogen(b, x, y, w + 2 * rand, h + rand * 1.25, rand, 0, 0.26, sims, 6);
  F.extrude(arch(x, w, y, h, n, true), tiefe - 0.01, tiefe, glas, FLACH);
  if (lod) return;
  const k = y + h - w * 0.95;
  F.box(x, y, tiefe + 0.05, 0.13, k - y, 0.12, sims, { skip: 'kb' });
  for (const s of [-1, 1]) {
    F.extrude(arch(x + s * w * 0.25, w * 0.5, k, w * 0.42, 4, true), tiefe + 0.01, tiefe + 0.09, sims, { ...FLACH, holes: [arch(x + s * w * 0.25, w * 0.36, k + 0.002, w * 0.3, 4, true)] });
    if (marmor) saeule(b, x + s * (w / 2 + 0.11), y, k, 0.34, 0.07);
  }
  F.extrude(kreis(x, y + h - w * 0.36, w * 0.2, 8), tiefe + 0.01, tiefe + 0.1, sims, { ...FLACH, holes: [vierpass(x, y + h - w * 0.36, w * 0.145)] });
}

// ---- Die Figurenwand --------------------------------------------------------------------------------------------------------------------------
function loecher() {
  const l = [];
  for (const { xs, w, y, h } of REIHEN) for (const x of beide(xs)) l.push(arch(x, w, y, h, 4, true));
  for (const x of beide(BOGEN.slice(0, 4))) l.push(arch(x, 2, 0.46, 5.3, 6, true));
  for (const s of [-1, 1]) l.push(outward([[s * 15.5, 0.46], [s * 16.7, 0.46], [s * 16.7, 5.6], [s * 16.2, 5.2], [s * 15.8, 4.6], [s * 15.52, 3.7]]));
  for (const x of beide([SEITE])) l.push(arch(x, 2.3, 0.3, 5.3, 8, true));
  l.push(arch(0, 4.1, 0.3, 5.98, 10, true), arch(0, 2.2, 6.75, 3, 4, true), arch(0, 6.4, 9.9, 9.95, 12, true));
  return l;
}
function portal(b, x, aussen, ha, innen, hi) {
  const { F, lod } = b;
  const { sims, stein, tuer, eisen } = FARBE;
  const n = lod ? 4 : 8;
  bogen(b, x, 0.3, aussen, ha - 0.3, 0.36, 0, 0.32, sims, n);
  if (!lod) {
    bogen(b, x, 0.3, aussen - 0.66, ha - 0.72, (aussen - 0.66 - innen) / 4, TIEF + 0.02, -0.2, stein, n, true);
    F.extrude(arch(x, aussen - 0.7, 0.3, ha - 0.75, n, true), TIEF + 0.03, TIEF + 0.22, stein, { caps: 'f', holes: [arch(x, innen, 0.302, hi - 0.3, n, true)] });
  }
  const z = lod ? 0.03 : TIEF + 0.06;
  F.extrude(arch(x, innen, 0.3, hi - 0.3, n, true), z - 0.01, z, tuer, FLACH);
  F.box(x, 0, 0.1, aussen - 0.5, 0.3, 1.2, sims, { skip: 'kb' });
  const k = 3.55;
  for (const s of [-1, 1]) for (const i of lod ? [0.5] : [0, 1, 2]) {
    const r = innen / 2 + 0.12 + (i * (aussen - innen - 0.3)) / 4.4;
    saeule(b, x + s * r, 0.3, k, i === 2 ? 0.2 : -0.36 + i * 0.22, 0.075);
  }
  if (lod) return;
  for (let i = 1; i < 4; i++) F.rect(x + innen * (i / 4 - 0.5), 0.35, z + 0.02, 0.05, 3.1, eisen);
  for (let i = 1; i < 5; i++) F.rect(x, 0.3 + i * 0.68, z + 0.02, innen - 0.06, 0.05, eisen);
}
function wand(b) {
  const { F, lod } = b;
  const { stein, sims, fries, nische, marmor, figur } = FARBE;
  const g = [[-HB, 0], [HB, 0], [HB, OBEN], [-HB, OBEN]];
  F.extrude(g, TIEF - 0.02, 0, stein, { caps: 'f', sides: !lod, holes: lod ? [] : loecher() });
  F.box(0, 0, TIEF - 1, 21.2, OBEN, 2, stein, { skip: 'btlr' });
  F.box(0, 0, 0.12, 2 * HB, 0.42, 0.5, sims, { skip: 'kblr' });
  for (const [y, farbe] of [[6.08, marmor], [9.12, sims], [13.42, sims]]) F.box(0, y, 0.08, 2 * HB, 0.17, 0.34, farbe, { skip: 'klr', bottom: true });
  F.box(0, 21.2, 0.12, 2 * HB, 0.3, 0.5, fries, { skip: 'klr', bottom: true });
  // die drei Reihen mit ihren Figuren
  for (const r of REIHEN) {
    const unten = r.spitz ? r.y + r.h - 0.35 : 0;
    if (r.spitz && !lod) for (const s of [-1, 1]) F.rect(s * 10.8, unten + 0.35, 0.014, 11.6, r.spitz - unten - 0.45, fries);
    for (const [i, x] of beide(r.xs).entries()) {
      const s = Math.sign(x);
      if (lod) F.extrude(arch(x, r.w, r.y, r.h, 2, true), 0.02, 0.03, nische, FLACH);
      else { F.rect(x, r.y, TIEF + 0.02, r.w + 0.1, r.h, nische); bogen(b, x, r.k + 0.05, r.w + 0.3, r.y + r.h - r.k + 0.14, 0.14, 0, 0.03, sims, 4, true); }
      const z = lod ? 0.2 : -0.12;
      if (r.fuss > 0.3) F.box(x, r.y, z + 0.02, 0.56, r.fuss, 0.44, lod ? nische : sims, { skip: 'kb' });
      else if (!lod) F.box(x, r.y, z, 0.6, r.fuss, 0.4, sims, { skip: 'kb' });
      heiliger(b, x, r.y + r.fuss, z, r.figur, i + r.xs.length, r.sitzt);
      if (r.spitz) wimperg(b, x, r.w + 0.26, r.y + r.h + 0.02, r.spitz - 0.15);
      // die Säulen stehen zwischen den Nischen, an jeder Gruppe eine mehr
      const [davor, nachbar] = [r.xs[(i % r.xs.length) - 1], r.xs[(i % r.xs.length) + 1]];
      const halb = (r.xs.at(-1) - r.xs.at(-2)) / 2;
      saeule(b, s * (Math.abs(x) + (nachbar - Math.abs(x) < 2 ? (nachbar - Math.abs(x)) / 2 : Math.min(halb, HB - 0.1 - Math.abs(x)))), r.y, r.k, 0.02);
      if (!(Math.abs(x) - davor < 2)) saeule(b, s * (Math.abs(x) - halb), r.y, r.k, 0.02);
    }
    if (r.spitz !== 20.9) for (const x of beide([FENSTER])) masswerk(b, x, r.y, 1.36, r.spitz ? 3.1 : 2.35, r.spitz ? FARBE.scheibe : FARBE.tief, { rand: 0.36 });
  }
  // die Kreuzigung über dem Hauptportal
  if (!lod) F.rect(0, 6.75, TIEF + 0.02, 2.4, 3, nische); else F.extrude(arch(0, 2.2, 6.75, 3, 3, true), 0.02, 0.03, nische, FLACH);
  const zk = lod ? 0.12 : -0.3;
  F.box(0, 6.75, zk - 0.06, 0.16, 2.75, 0.14, figur, { skip: 'kb' });
  F.box(0, 8.85, zk - 0.06, 1.7, 0.16, 0.14, figur, { skip: 'k', bottom: true });
  if (!lod) {
    F.frust(0, 7.45, zk + 0.08, 0.2, 0.16, 0.4, 0.2, 1.4, figur, { skip: 'kb' }); F.box(0, 8.88, zk + 0.1, 0.24, 0.3, 0.2, figur, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.rod([s * 0.16, 8.72, zk + 0.08], [s * 0.78, 8.97, zk + 0.06], 0.06, figur, { seg: 4 });
  }
  for (const s of [-1, 1]) heiliger(b, s * 0.76, 6.8, zk + 0.08, 1.75, 2);
  F.extrude(outward([[-1.4, 9.55], [-1.15, 9.35], [0, 10.1], [1.15, 9.35], [1.4, 9.55], [0, 10.55]]), 0, 0.4, sims, { caps: 'f', bottom: true });
  // die Bögen im Erdgeschoss mit ihren hellen Säulen
  for (const s of [-1, 1]) {
    for (const x of BOGEN.slice(0, 4)) {
      if (lod) F.extrude(arch(s * x, 2, 0.46, 5.3, 3, true), 0.02, 0.03, fries, FLACH);
      else {
        bogen(b, s * x, 3.65, 2.4, 2.32, 0.2, 0, 0.16, sims, 6);
        for (const q of [-0.5, 0.5]) bogen(b, s * x + q, 3.5, 1, 1.25, 0.12, TIEF, TIEF + 0.03, sims, 4, true);
        saeule(b, s * x, 0.46, 3.4, TIEF + 0.2, 0.06);
      }
    }
    for (const x of [4.6, 4.88, 12.54, 12.82, 15.08, 15.36, 7.16, 10.1]) if (!lod || x < 5 || x > 12.7) saeule(b, s * x, 0.42, 3.55, 0.1, 0.075);
  }
  for (const x of beide([SEITE])) portal(b, x, 2.9, 5.9, 1.5, 4.9);
  portal(b, 0, 4.84, 6.72, 2.84, 5.45);
}

// ---- Die Mitte: Rosette, Giebel und die Brüstung ----------------------------------------------------------------------------------------------
function rosette(b) {
  const { F, lod } = b;
  const { sims, fries, glas, figur } = FARBE;
  const { y, r } = ROSE;
  const z = lod ? 0.03 : TIEF + 0.06;
  F.extrude(arch(0, 6.42, 9.9, 9.97, lod ? 6 : 12, true), z - 0.02, z, lod ? sims : fries, FLACH);
  // unter der Rosette neun schmale Fenster
  for (let i = -4; i <= 4; i++) F.extrude(arch(i * 0.7, 0.52, 10.02, 1.95, lod ? 2 : 4, true), z, z + 0.02, glas, FLACH);
  F.extrude(kreis(0, y, r, lod ? 12 : 24), z, z + 0.02, glas, FLACH);
  const t = z + 0.04;
  const p = (a, q) => [q * Math.sin(a), y + q * Math.cos(a), t + 0.03];
  if (lod) { for (let i = 0; i < 6; i++) { const a = ((i + 0.5) * Math.PI) / 6; const [c, d] = [Math.cos(a) * 0.09, Math.sin(a) * 0.09]; const [x1, y1] = [r * Math.sin(a), r * Math.cos(a)]; F.quad([-x1 - c, y - y1 + d, t], [-x1 + c, y - y1 - d, t], [x1 + c, y + y1 - d, t], [x1 - c, y + y1 + d, t], sims); } } else {
    // zwölf Speichen, jede gabelt sich zum Rand hin, dazwischen kleine Kreise
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * Math.PI) / 6;
      F.rod(p(a, 0.12), p(a, 1.6), 0.05, sims, { seg: 3 });
      for (const s of [-1, 1]) { F.rod(p(a, 1.6), p(a + s * 0.15, 2.15), 0.045, sims, { seg: 3 }); F.rod(p(a + s * 0.15, 2.15), p(a + s * 0.262, 2.6), 0.045, sims, { seg: 3 }); F.rod(p(a + s * 0.15, 2.15), p(a, 2.6), 0.04, sims, { seg: 3 }); }
      F.extrude(kreis(2.68 * Math.sin(a), y + 2.68 * Math.cos(a), 0.22, 6), t, t + 0.05, sims, { ...FLACH, holes: [kreis(2.68 * Math.sin(a), y + 2.68 * Math.cos(a), 0.14, 6)] });
    }
    F.extrude(kreis(0, y, 0.22, 10), t, t + 0.12, sims, { caps: 'f' });
    F.extrude(kreis(0, y, r + 0.12, 24), z, z + 0.16, sims, { caps: 'f', holes: [kreis(0, y, r - 0.06, 24)] });
    F.box(0, 12.12, z + 0.08, 6.2, 0.24, 0.16, sims, { skip: 'klr', bottom: true });
    for (let i = -4; i < 5; i += 1) F.box(i * 0.7 + (i < 0 ? -0.35 : 0.35), 9.95, z + 0.07, 0.11, 2.2, 0.12, sims, { skip: 'kbt' });
    for (const [x, q] of [[-2.55, 13.02], [2.55, 13.02], [0, 18.93]]) F.extrude(kreis(x, q, 0.4, 9), z, z + 0.09, sims, { caps: 'f', holes: [vierpass(x, q, 0.29)] });
  }
  // der große Bogen in Stufen
  const n = lod ? 6 : 14;
  bogen(b, 0, 9.4, 7.7, 11, 0.42, 0, 0.34, sims, n);
  if (!lod) { bogen(b, 0, 9.42, 7.32, 10.73, 0.1, 0.34, 0.352, fries, n); bogen(b, 0, 9.9, 6.42, 9.97, 0.2, TIEF + 0.06, -0.3, sims, n, true); }
  // der Giebel darüber mit seinem Relief
  const innen = arch(0, 6.6, 9.4, 10.4, 14, true).filter(q => q[1] > 18.5);
  F.extrude([[-3.62, 18.45], [-1.5, 18.45], ...innen.toReversed(), [1.5, 18.45], [3.62, 18.45], [0, 25.45]], 0.02, 0.22, fries, { caps: 'fb', bottom: true });
  for (const s of [-1, 1]) {
    F.extrude(outward([[s * 3.9, 18.45], [0, 26], [0, 25.4], [s * 3.6, 18.45]]), 0.05, 0.46, sims, { caps: 'fb', bottom: true });
    if (!lod) for (let i = 1; i < 6; i++) F.box(s * (3.9 - i * 0.65) + s * 0.08, 18.45 + i * 1.26, 0.28, 0.26, 0.24, 0.2, sims, { bottom: true });
  }
  heiliger(b, 0, 21.75, 0.34, 2, 0, true);
  if (!lod) { for (const x of [-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35]) heiliger(b, x, 20.75, 0.32, 0.95, 2); for (const s of [-1, 1]) heiliger(b, s * 0.55, 21.8, 0.3, 1.15, 2); F.box(0, 21.68, 0.3, 1.7, 0.1, 0.24, figur, { bottom: true }); }
  // die beiden Pfeiler neben der Rosette mit je einer Figur
  for (const s of [-1, 1]) {
    F.box(s * 4.37, 9.3, 0.2, 0.98, 13.85, 0.4, sims, { skip: 'kb', bottom: true });
    F.box(s * 4.37, 13.4, 0.5, 0.7, 0.75, 0.5, fries, { skip: 'k', bottom: true });
    heiliger(b, s * 4.37, 14.15, 0.52, 1.85, 2);
    if (!lod) { b.at(0, 0, 0.42, 0, () => wimperg(b, s * 4.37, 0.92, 16.2, 17.6, 0.3, true)); for (const q of [-0.3, 0, 0.3]) F.box(s * 4.37 + q, 17.9, 0.44, 0.08, 3.2, 0.09, fries, { skip: 'k', bottom: true }); }
    heiliger(b, s * 4.37, 23.2, 0.15, 1.15, 1);
  }
}
function giebel(b) {
  const { F, lod } = b;
  const { stein, sims, fries, nische, helm } = FARBE;
  // die Brüstung mit ihren runden Durchbrüchen
  for (const s of [-1, 1]) {
    const [a, e] = [s < 0 ? -HB : 3, s < 0 ? -3 : HB];
    const n = 13;
    F.extrude([[a, 21.45], [e, 21.45], [e, 23.0], [a, 23.0]], -0.24, -0.02, sims, { caps: 'fb', holes: lod ? [] : Array.from({ length: n }, (_, i) => kreis(a + ((i + 0.5) * (e - a)) / n, 22.2, 0.34, 6)) });
    if (lod) for (let i = 0; i < n; i++) F.rect(a + ((i + 0.5) * (e - a)) / n, 21.9, -0.005, 0.5, 0.6, nische);
    F.box((a + e) / 2, 22.96, -0.13, e - a, 0.15, 0.36, sims, { skip: 'lr', bottom: true });
  }
  // der große Giebel dahinter
  const z = -1.15;
  F.extrude([[-5, 21.3], [5, 21.3], [5, 23.05], [0, 33.35], [-5, 23.05]], z - 0.5, z, fries, { caps: 'fb' });
  for (const s of [-1, 1]) {
    F.extrude(outward([[s * 5.22, 23], [0, 33.75], [0, 33.1], [s * 4.88, 23]]), z - 0.6, z + 0.16, sims, { caps: 'fb', bottom: true });
    if (!lod) for (let i = 0; i < 9; i++) F.box(s * (5.3 - i * 0.55), 23.35 + i * 1.12, z - 0.2, 0.32, 0.26, 0.24, sims, { bottom: true });
  }
  F.box(0, 33.5, z - 0.2, 0.26, 1.75, 0.24, sims, { bottom: true }); F.box(0, 34.35, z - 0.2, 1.15, 0.26, 0.23, sims, { bottom: true });
  // drei hohe Bögen auf Säulen, in der Mitte eine Figur, außen je zwei kleine
  for (const x of [-1.42, 0, 1.42]) {
    F.extrude(arch(x, 1.1, 23, 4, lod ? 3 : 6, true), z, z + 0.01, nische, FLACH);
    if (!lod) bogen(b, x, 25.95, 1.4, 1.35, 0.15, z, z + 0.14, sims, 6);
  }
  for (const x of [-2.13, -0.71, 0.71, 2.13]) b.at(0, 0, z, 0, () => saeule(b, x, 23, 25.8, 0.12, 0.08));
  heiliger(b, 0, 25.5, z + 0.24, 1.75, 0);
  if (!lod) for (const x of [-3.15, -2.65, 2.65, 3.15]) F.extrude(arch(x, 0.38, 23, 2.35, 4, true), z, z + 0.01, nische, FLACH);
  // Christus im Dreipass
  F.extrude(outward([[-1.9, 28.1], [1.9, 28.1], [1.9, 28.9], [1.15, 29.9], [0.85, 30.9], [0, 31.9], [-0.85, 30.9], [-1.15, 29.9], [-1.9, 28.9]]), z, z + 0.02, nische, FLACH);
  F.box(0, 27.95, z + 0.12, 4.1, 0.18, 0.26, sims, { skip: 'k', bottom: true });
  heiliger(b, 0, 28.25, z + 0.24, 2.9, 1);
  if (!lod) { for (const s of [-1, 1]) { F.rod([s * 0.3, 30.35, z + 0.26], [s * 0.72, 31.05, z + 0.3], 0.1, FARBE.figur, { seg: 4 }); heiliger(b, s * 0.95, 28.12, z + 0.22, 1.55, 2, true); heiliger(b, s * 1.5, 28.12, z + 0.2, 1.1, 2, true); } }
  // die beiden Fialen neben dem Giebel
  for (const s of [-1, 1]) {
    F.box(s * 5.75, 21.3, -0.95, 0.96, 1.8, 0.96, stein, { skip: 'bt' }); fiale(b, s * 5.75, -0.95, 0.94, 23, 26.6, 29.9, helm);
    if (!lod) { heiliger(b, s * 5.75, 24.1, -0.4, 1.7, 2); F.box(s * 5.75, 23.85, -0.38, 0.5, 0.26, 0.3, sims, { skip: 'k', bottom: true }); }
  }
}

// ---- Die Westtürme ----------------------------------------------------------------------------------------------------------------------------
const [TA, TI, TV, TH] = [18.7, 10.5, TIEF, -9.7]; // außen, innen, vorn, hinten
/** Fenster und Figuren einer Turmseite ab der Brüstung, um x = 0. */
function schallfenster(b, y, h, w = 1.75) {
  masswerk(b, 0, y, w, h, FARBE.tief, { rand: 0.42, marmor: false });
}
function brustwehr(b, l, n, offen = false) {
  const { F, lod } = b;
  const { sims, nische } = FARBE;
  F.extrude([[-l / 2, 35.05], [l / 2, 35.05], [l / 2, 36.55], [-l / 2, 36.55]], -0.3, -0.05, sims, { caps: 'fb', holes: lod || !offen ? [] : Array.from({ length: n }, (_, i) => vierpass(((i + 0.5) / n - 0.5) * l, 35.82, 0.5)) });
  if (lod || !offen) for (let i = 0; i < n; i++) F.rect(((i + 0.5) / n - 0.5) * l, 35.4, -0.035, 0.75, 0.85, nische);
  F.box(0, 36.5, -0.17, l, 0.17, 0.44, sims, { skip: 'lr', bottom: true });
}
function turm(b, s) {
  const { F, lod } = b;
  const { stein, sims, fries, michael } = FARBE;
  const [xm, zm] = [(s * (TA + TI)) / 2, (TV + TH) / 2];
  F.box(xm, 0, zm, TA - TI, 35, TV - TH, stein, { skip: 'bt' });
  // Strebepfeiler an den äußeren Ecken und ein schmaler innen
  F.box(s * 18, 0, -1.25, 2.6, 35.9, 3.2, stein, { skip: 'b' }); F.box(s * 18, 0, -8.7, 2.6, 35.9, 2.6, stein, { skip: 'b' });
  F.box(s * 11.2, 23, -0.5, 1.4, 12.1, 0.42, stein, { skip: 'kbt' });
  F.box(s * 18, 0, -4.85, 2.9, 0.75, 10.9, sims, { skip: 'b' });
  for (const y of [9.02, 13.35, 21.2, 27]) F.box(s * 18, y, -4.85, 2.9, 0.22, 10.75, y > 25 ? sims : fries, { bottom: true });
  for (const [x, z, w, d] of [[xm, zm, TA - TI + 0.3, TV - TH + 0.3], [s * 18, -1.25, 2.95, 3.55], [s * 18, -8.7, 2.95, 2.95]]) F.box(x, w > 5 ? 34.85 : 34.83, z, w, w > 5 ? 0.24 : 0.28, d, fries, { bottom: true });
  b.dach(() => F.box(xm, 34.95, zm, TA - TI - 0.4, 0.2, TV - TH - 0.4, FARBE.kupfer, { skip: 'b' }));
  // die Brustwehr mit ihren Vierpässen
  b.at(s * 14.3, 0, TV + 0.12, 0, () => brustwehr(b, 4.85, 3, true)); b.at(s * TA + s * 0.12, 0, -5.12, (s * Math.PI) / 2, () => brustwehr(b, 4.6, 3, true));
  b.at(s * TI - s * 0.12, 0, -5.12, (-s * Math.PI) / 2, () => brustwehr(b, 6, 4)); b.at(s * 14.3, 0, TH - 0.12, Math.PI, () => brustwehr(b, 4.85, 3));
  // die Fialen auf den Ecken, links vorn steht der Erzengel Michael
  fiale(b, s * 18.02, -1.3, 2.3, 35.85, 38.65, 42.3); fiale(b, s * 18.02, -8.75, 2, 35.85, 38, 41); fiale(b, s * 11.2, -1.35, 1.5, 35, 37.9, 40.6); fiale(b, s * 11.2, -9.05, 1.3, 35, 37.6, 40.2);
  if (s < 0) {
    F.ball(-18.02, 42.2, -1.3, 0.36, michael, { seg: lod ? 5 : 8 });
    F.frust(-18.02, 42.4, -1.3, 0.55, 0.45, 0.4, 0.36, 1.15, michael, { skip: 'b' }); F.frust(-18.02, 43.5, -1.3, 0.4, 0.3, 0.6, 0.36, 0.6, michael, { skip: 'b', bottom: true });
    if (!lod) {
      F.ball(-18.02, 44.25, -1.3, 0.2, michael, { seg: 6 }); F.rod([-18.42, 42.5, -1.05], [-18.62, 45.3, -1.1], 0.04, michael, { seg: 4 }); F.rod([-18.3, 43.95, -1.25], [-18.52, 43.7, -1.05], 0.09, michael, { seg: 4 });
      F.extrude(outward([[-17.9, 43.3], [-17.3, 43.7], [-16.95, 44.5], [-17.4, 44.35], [-17.85, 44]]), -1.5, -1.42, michael, { caps: 'fb', bottom: true });
    }
  }
  // Schallfenster vorn und an der Außenseite
  b.at(s * 14.32, 0, TV, 0, () => schallfenster(b, 23.2, 8.6));
  b.at(s * TA, 0, -5.1, (s * Math.PI) / 2, () => {
    schallfenster(b, 27.6, 5.6, 1.5);
    masswerk(b, 0, 10.2, 1.5, 4, FARBE.tief, { rand: 0.36, marmor: false });
    for (const [y, h] of [[17, 3.2], [22, 3.6]]) for (const q of [-0.72, 0.72]) { F.extrude(arch(q, 0.86, y, h, lod ? 3 : 6, true), 0.01, 0.02, FARBE.tief, FLACH); if (!lod) { bogen(b, q, y, 1.36, h + 0.32, 0.25, 0, 0.04, sims, 4, true); saeule(b, q * 2, y, y + h * 0.7, 0.26, 0.07); } }
    if (!lod) wimperg(b, 0, 3, 25.4, 27, 0.2);
  });
  // Scharten, Nischen und kleine Figuren an den Pfeilern
  b.at(s * 18, 0, 0.35, 0, () => {
    for (const y of [2.6, 7.1, 10.6, 15.7]) scharte(b, 0, y);
    F.box(0, 31.5, 0.1, 0.9, 0.3, 0.4, sims, { skip: 'k', bottom: true });
    heiliger(b, 0, 31.8, 0.16, 1.7, s < 0 ? 0 : 1);
    wimperg(b, 0, 1.05, 33.6, 34.8, 0.34, true);
    if (!lod) for (const q of [-0.42, 0.42]) saeule(b, q, 31.75, 33.4, 0.18, 0.06);
  });
  if (lod) return;
  for (const y of [24.1, 31]) b.at(s * 11.2, 0, -0.29, 0, () => { F.box(0, y, 0.1, 0.5, 0.35, 0.34, sims, { skip: 'k', bottom: true }); heiliger(b, 0, y + 0.35, 0.16, 1.35, 2); wimperg(b, 0, 0.64, y + 1.85, y + 2.75, 0.32, true); });
  for (const x of [13.5, 15.1]) { heiliger(b, s * x, 33.75, TV + 0.2, 1.1, 1); F.box(s * x, 33.5, TV + 0.14, 0.36, 0.27, 0.3, sims, { skip: 'k', bottom: true }); heiliger(b, s * x, 36.65, TV - 0.04, 0.95, 2); }
}

// ---- Langhaus und Vierungsturm ----------------------------------------------------------------------------------------------------------------
function dahinter(b) {
  const { F, lod } = b;
  const { stein, sims, fries, kupfer, tief, helm, gold } = FARBE;
  const [zv, zn] = [-1.6, -11.6];
  // Dach über dem Umgang hinter der Brüstung und das Langhaus
  b.dach(() => F.box(0, 21.2, -1.7, 2 * TI + 0.4, 0.22, 2.2, kupfer, { skip: 'b' }));
  F.box(0, 0, (zv + zn) / 2, 10.4, 22, zv - zn, stein, { skip: 'btf' });
  b.dach(() => { for (const s of [-1, 1]) { const q = [[s * 5.45, 21.7, zv], [s * 5.45, 21.7, zn], [0, 32.6, zn], [0, 32.6, zv]]; F.quad(...(s > 0 ? q : q.toReversed()), kupfer); } });
  for (const s of [-1, 1]) F.box(s * 5.3, 21.5, (zv + zn) / 2, 0.36, 0.24, zv - zn, sims, { skip: 'fk', bottom: true });
  // der Vierungsturm: Stein, Bogenreihe, vier runde Ecktürmchen, der hohe grüne Helm
  const [z, w, h] = [-15.4, 8.6, 30];
  F.box(0, 0, z, w, h - 0.05, w, stein, { skip: 'bt' });
  for (const [y, t, q] of [[23.2, 0.24, 0.3], [28.9, 0.3, 0.36]]) F.box(0, y, z, w + q, t, w + q, sims, { bottom: true });
  b.dach(() => F.box(0, h - 0.16, z, w + 0.5, 0.26, w + 0.5, kupfer, { bottom: true }));
  for (const a of [0, 1, 3]) b.at(0, 0, z, (a * Math.PI) / 2, () => {
    for (const i of [-2, -1, 0, 1, 2]) { F.extrude(arch(i * 1.45, 0.9, 24.3, 3.7, lod ? 2 : 6), w / 2 + 0.01, w / 2 + 0.02, tief, FLACH); if (!lod) b.at(0, 0, w / 2, 0, () => saeule(b, i * 1.45 + 0.72, 24.1, 27.2, 0.1, 0.08)); }
  });
  for (const [x, q] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const [tx, tz] = [x * (w / 2 - 0.55), z + q * (w / 2 - 0.55)];
    F.cyl(tx, h, tz, 0.82, 0.82, 2.9, stein, { seg: lod ? 6 : 8 });
    F.lathe(tx, h + 2.85, tz, [[0.82, 0], [0.98, 0.14], [0.98, 0.3], [0.8, 0.42], [0.06, 3.4]], helm, { seg: lod ? 6 : 8, bottom: true });
    if (!lod) for (let i = 0; i < 8; i++) b.at(tx, 0, tz, ((i + 0.5) * Math.PI) / 4, () => F.rect(0, h + 0.5, 0.78, 0.26, 1.9, tief));
  }
  b.dach(() => F.lathe(0, h + 0.05, z, [[3.95, 0], [3.7, 0.7], [0.16, 16.2]], kupfer, { seg: 8, bottom: true }));
  F.ball(0, h + 16.4, z, 0.34, gold, { seg: lod ? 5 : 8 });
  F.box(0, h + 16.6, z, 0.12, 1, 0.12, gold, { skip: 'b' }); F.box(0, h + 17.05, z, 0.62, 0.12, 0.11, gold, { bottom: true });
  // die beiden Arme des Querhauses, nur ihr Ansatz
  for (const s of [-1, 1]) b.at(s * (w / 2), 0, z, (s * Math.PI) / 2, () => {
    const [br, l, t, f] = [6, 6, 16.5, 22.4];
    F.extrude([[-br / 2, 0], [br / 2, 0], [br / 2, t], [0, f - 0.15], [-br / 2, t]], l - 0.5, l, stein, { caps: 'f', sides: false });
    F.box(0, 0, l / 2, br, t, l, stein, { skip: 'fkbt' });
    b.dach(() => { for (const q of [-1, 1]) { const p = [[q * (br / 2 + 0.3), t - 0.55, 0], [q * (br / 2 + 0.3), t - 0.55, l + 0.2], [0, f + 0.1, l + 0.2], [0, f + 0.1, 0]]; F.quad(...(q < 0 ? p : p.toReversed()), kupfer); } });
    for (const q of [-1, 1]) F.extrude(outward([[q * (br / 2 + 0.3), t - 0.6], [0, f + 0.06], [0, f - 0.4], [q * (br / 2 + 0.3), t - 1.1]]), l - 0.05, l + 0.19, sims, { caps: 'fb', bottom: true });
    for (const y of [4.4, 10.2]) for (const q of [-1.2, 1.2]) F.extrude(arch(q, 0.95, y, 3.6, lod ? 2 : 6), l + 0.01, l + 0.02, tief, FLACH);
    F.box(0, 9.2, l, br + 0.1, 0.22, 0.24, fries, { skip: 'k', bottom: true });
  });
}

/** Der Nidarosdom, von Westen gesehen. */
export const nidarosdom = quader(bauwerk(35.4, 17.6, 41.8, b => {
  b.xf([0, 0, 0], [0, 0, 0], S, () => {
    wand(b); rosette(b); giebel(b); turm(b, -1); turm(b, 1); dahinter(b);
  });
}), FARBE.stein);

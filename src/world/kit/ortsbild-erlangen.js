// Erlangen, das markgräfliche Schloss von der Gartenseite, wie es hinter dem Hugenottenbrunnen steht: heller Sandstein, in der
// Mitte ein breiter Risalit mit Brüstung und acht Figuren, darunter die Durchfahrt zum Schlossplatz.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz.
import { DECKE, FASSADE, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { outward } from './wahrzeichen-formen.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { simszug } from './ortsbild-funchal.js';

const FARBE = {
  stein: mix(STEIN.gelbsand, FASSADE.kalk, 0.42), sockel: mix(STEIN.gelbsand, FASSADE.kalk, 0.58), rahmen: mix(STEIN.gelbsand, FASSADE.creme, 0.55), sims: mix(STEIN.gelbsand, FASSADE.sandstein, 0.5), fuge: mix(FASSADE.muschel, FASSADE.schiefer, 0.45), rueck: mix(STEIN.gelbsand, FASSADE.muschel, 0.5),
  dach: mix(DECKE.schiefer, DECKE.anthrazit, 0.45), grat: mix(DECKE.zinn, FASSADE.zink, 0.2), holz: mix(LACK.weinrot, P.ink, 0.42), glas: mix(P.glassDark, FASSADE.anthrazit, 0.5), tief: mix(P.ink, FASSADE.stahl, 0.2),
  figur: mix(FASSADE.schiefer, STEIN.feldstein, 0.4), mast: mix(FASSADE.nebel, FASSADE.zink, 0.4), blau: mix(LACK.kornblume, LACK.himmel, 0.4), schwarz: P.ink, rot: P.red, gold: P.gold,
};
const S = 0.675;
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Maße ------------------------------------------------------------------------------------------------------------------------------
const [B, T] = [34, 19.4]; // halbe Breite und Tiefe des Schlosses
const [RB, RZ] = [14.1, 2.5]; // Risalit: halbe Breite, so weit steht er vor
const [BAND, GURT, TRAUFE] = [4.6, 10.2, 16.1];
const [ERD, EINS, ZWEI] = [[1.25, 2.1], [5.75, 2.7], [11.75, 2.45]]; // Unterkante und Höhe der Fenster in den drei Reihen
const W = 1.36; // Breite eines Fensters
const MITTE = [-11.7, -7.8, -3.9, 3.9, 7.8, 11.7];
const SEITE = [15.9, 19, 22.1, 25.3, 28.5, 31.6];

// ---- Fenster ----------------------------------------------------------------------------------------------------------------------------
function glas(b, x, y, w, h) {
  const { F, G, lod } = b;
  G.rect(x, y, 0.1, w, h, FARBE.glas, { licht: b.brennt(x, y) });
  if (lod) return;
  F.rect(x, y, 0.116, 0.08, h, FARBE.holz);
  for (const s of [-1, 1]) F.rect(x + s * (w / 2 - 0.04), y, 0.114, 0.08, h, FARBE.holz);
  for (const q of [0, 0.36, 0.7]) F.rect(x, y + h * q, 0.116, w, 0.07, FARBE.holz);
}
/** Das kleine Dach über einem Fenster im ersten Stock: rund oder spitz. */
function verdachung(b, x, w, spitz) {
  const { F, lod } = b;
  const { sims, rahmen } = FARBE;
  const y = EINS[0] + EINS[1] + 0.62;
  const form = (d, h) => (spitz ? [[x - w / 2 + d, y + 0.16], [x + w / 2 - d, y + 0.16], [x, y + 0.16 + h]] : flachbogen(x, w - 2 * d, y + 0.16, h, h, lod ? 4 : 9));
  F.box(x, y, 0.16, w, 0.17, 0.36, sims, VORN);
  F.extrude(outward(form(0, 0.72)), 0, 0.34, sims, { caps: 'f', bottom: true });
  if (!lod) F.extrude(outward(form(0.34, 0.44)), 0.34, 0.352, rahmen, FLACH);
}
/** Ein Fenster mit seinem Rahmen. reihe 0 unten, 1 mit kleinem Dach, 2 oben; doppelt: zwei nebeneinander. */
function fenster(b, x, reihe, spitz, doppelt) {
  const { F } = b;
  const { rahmen, sims } = FARBE;
  const [y, h] = [ERD, EINS, ZWEI][reihe];
  const orte = doppelt ? [-0.98, 0.98] : [0];
  const breit = W + (doppelt ? 1.96 : 0);
  F.box(x, y - 0.02, 0.03, breit + 0.64, h + 0.36, 0.1, rahmen, { skip: 'kb' });
  F.box(x, y - 0.24, 0.1, breit + 0.84, 0.22, 0.26, sims, VORN);
  for (const o of orte) glas(b, x + o, y, W, h);
  if (reihe === 1) verdachung(b, x, breit + 1.05, spitz);
  if (reihe && !b.lod) F.rect(x, y - 0.72, 0.012, breit + 0.3, 0.42, rahmen);
}
/** Eine Reihe von Achsen, die Dächlein über den Fenstern wechseln ab. */
const achsen = (b, orte) => orte.forEach((x, i) => { for (const r of [0, 1, 2]) fenster(b, x, r, i % 2 === 1); });

// ---- Die Wände -------------------------------------------------------------------------------------------------------------------------
const profil = { band: [[0, BAND], [0.12, BAND + 0.04], [0.12, BAND + 0.34], [0.2, BAND + 0.42], [0.2, BAND + 0.52], [0, BAND + 0.56]], gurt: [[0, GURT], [0.09, GURT + 0.03], [0.09, GURT + 0.2], [0, GURT + 0.23]], kranz: [[0, TRAUFE - 0.95], [0.1, TRAUFE - 0.9], [0.1, TRAUFE - 0.62], [0.28, TRAUFE - 0.42], [0.52, TRAUFE - 0.3], [0.54, TRAUFE - 0.14]], rinne: [[0.5, TRAUFE - 0.18], [0.7, TRAUFE - 0.15], [0.7, TRAUFE - 0.02], [0.64, TRAUFE - 0.02]] };
/** Wand bis unter das Dach: unten Quader mit tiefen Fugen, darüber glatt. */
function wand(b, w) {
  const { F, lod } = b;
  F.rect(0, 0, 0, w, BAND + 0.05, FARBE.sockel);
  F.rect(0, BAND, 0, w, TRAUFE - BAND - 0.4, FARBE.stein);
  if (!lod) for (let y = 0.55; y < BAND; y += 0.56) F.rect(0, y, 0.01, w, 0.05, FARBE.fuge);
}
function eckpilaster(b, x) {
  const { F } = b;
  F.box(x, BAND + 0.5, 0.03, 1, 0.75, 0.24, FARBE.rahmen, { skip: 'kb' });
  F.box(x, BAND + 1.2, 0.02, 0.84, TRAUFE - BAND - 2.6, 0.16, FARBE.rahmen, { skip: 'kbt' });
  F.box(x, TRAUFE - 1.42, 0.03, 1, 0.5, 0.24, FARBE.rahmen, VORN);
}
function durchfahrt(b) {
  const { F, lod } = b;
  const { rahmen, sims, tief, sockel } = FARBE;
  const n = lod ? 6 : 14;
  F.extrude([[-2.5, 0], [2.5, 0], [2.5, BAND], [-2.5, BAND]], 0, 0.14, sockel, { caps: 'f', holes: [arch(0, 3.2, 0, 4.1, n)] });
  F.extrude(arch(0, 3.2, 0, 4.1, n), 0.012, 0.024, tief, FLACH);
  // die Steine des Bogens stehen wie ein Fächer
  if (!lod) for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; b.xf([1.88 * Math.cos(a), 2.5 + 1.88 * Math.sin(a), 0.155], [0, 0, a - Math.PI / 2], 1, () => F.rect(0, -0.26, 0, i === 4 ? 0.5 : 0.36, 0.5, i % 2 ? rahmen : sims)); }
  // hinten am Ende der Durchfahrt fällt Licht vom Schlossplatz herein
  F.extrude(arch(0, 1.5, 0.05, 2.1, n), 0.024, 0.036, mix(tief, FASSADE.nebel, 0.55), FLACH);
}
/** Steinfigur auf der Brüstung: langes Gewand, ein Arm mit einem Gegenstand. */
function figur(b, x, y, z, s) {
  const { F, lod } = b;
  const { figur: stein } = FARBE;
  b.at(x, y, z, s * 0.25, () => {
    F.box(0, 0, 0, 0.8, 0.16, 0.7, stein, { skip: 'b' });
    F.lathe(0, 0.14, 0, [[0.36, 0], [0.33, 0.5], [0.24, 0.95], [0.29, 1.35], [0.22, 1.56], [0.09, 1.66]], stein, { seg: lod ? 5 : 8 });
    F.ball(0, 1.86, 0.02, 0.17, stein, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    if (lod) return;
    F.rod([s * 0.24, 1.5, 0], [s * 0.52, 1.12, 0.16], 0.075, stein, { seg: 5, caps: true });
    F.rod([s * 0.52, 1.12, 0.16], [s * 0.6, 1.62, 0.2], 0.065, stein, { seg: 5, caps: true });
    F.rod([-s * 0.24, 1.48, 0], [-s * 0.38, 0.95, 0.12], 0.075, stein, { seg: 5, caps: true });
    F.box(s * 0.62, 1.55, 0.2, 0.2, 0.26, 0.16, stein, { bottom: true });
  });
}
function risalit(b) {
  const { F, lod } = b;
  const { stein, sims, rahmen, dach } = FARBE;
  const zug = [[-RB, 0, -1, 0, 0], [-RB, RZ, -1, 1, 0], [RB, RZ, 1, 1, 0], [RB, 0, 1, 0, 0]];
  b.at(0, 0, RZ, 0, () => {
    wand(b, 2 * RB);
    achsen(b, MITTE.slice(0, 3));
    achsen(b, MITTE.slice(3));
    fenster(b, 0, 1, true, true);
    fenster(b, 0, 2, false, true);
    durchfahrt(b);
    for (const s of [-1, 1]) eckpilaster(b, s * (RB - 0.62));
  });
  for (const s of [-1, 1]) b.at(s * RB, 0, RZ / 2, (s * Math.PI) / 2, () => wand(b, RZ));
  simszug(b, zug, profil.band, sims);
  simszug(b, zug, profil.gurt, sims);
  simszug(b, zug, profil.kranz, sims);
  // die Brüstung über dem Gesims: Pfeiler unter jeder Figur, dazwischen Felder
  const [u, o, zv] = [TRAUFE - 0.02, TRAUFE + 1.62, RZ - 0.1];
  F.box(0, u - 0.04, RZ / 2, 2 * RB + 1.1, 0.06, RZ + 1.1, sims, { skip: 'kb' });
  F.box(0, u, zv - 0.4, 2 * RB - 0.2, o - u, 0.8, stein, { skip: 'b' });
  F.box(0, o - 0.02, zv - 0.4, 2 * RB, 0.2, 1, sims, { bottom: true });
  for (const s of [-1, 1]) {
    F.box(s * (RB - 0.5), u, -0.9, 0.8, o - u, 2 * zv - 0.9, stein, { skip: 'b' });
    F.box(s * (RB - 0.5), o - 0.03, -0.9, 0.98, 0.2, 2 * zv - 0.9, sims, { bottom: true });
    for (const x of [2.5, 6.1, 9.8, 13.45]) {
      F.box(s * x, u, zv + 0.03, 0.95, o - u - 0.01, 0.16, rahmen, { skip: 'kb' });
      figur(b, s * x, o + 0.18, zv - 0.4, s);
    }
    if (!lod) for (const [x, w] of [[4.3, 2.3], [7.95, 2.4], [11.6, 2.3]]) F.rect(s * x, u + 0.4, zv + 0.012, w, 0.85, rahmen);
  }
  if (!lod) F.rect(0, u + 0.4, zv + 0.012, 3.7, 0.85, rahmen);
  // das flache Dach dahinter
  b.dach(() => F.quad([-RB + 0.6, TRAUFE + 1.1, zv - 0.7], [RB - 0.6, TRAUFE + 1.1, zv - 0.7], [RB - 0.6, TRAUFE + 1.9, -2.6], [-RB + 0.6, TRAUFE + 1.9, -2.6], dach));
}
function fluegel(b) {
  const { F } = b;
  const { sims, rueck, dach, grat } = FARBE;
  for (const s of [-1, 1]) {
    b.at((s * (RB + B)) / 2, 0, 0, 0, () => wand(b, B - RB));
    SEITE.forEach((x, i) => { for (const r of [0, 1, 2]) fenster(b, s * x, r, i % 2 === 0); });
    eckpilaster(b, s * (B - 0.62));
    // die Schmalseite: fünf Achsen wie auf dem Luftbild
    b.at(s * B, 0, -T / 2, (s * Math.PI) / 2, () => {
      wand(b, T);
      achsen(b, [-7.2, -3.6, 0, 3.6, 7.2]);
      for (const q of [-1, 1]) eckpilaster(b, q * (T / 2 - 0.62));
    });
    const zug = [[RB, 0, 0, 1, 0], [B, 0, 1, 1, 0], [B, -T, 1, 0, 0]].map(([x, z, nx, nz, dy]) => [s * x, z, s * nx, nz, dy]);
    if (s < 0) zug.reverse();
    for (const p of ['band', 'gurt', 'kranz', 'rinne']) simszug(b, zug, profil[p], p === 'rinne' ? grat : sims);
  }
  b.at(0, 0, -T, Math.PI, () => F.rect(0, 0, 0, 2 * B, TRAUFE, rueck));
  // das Walmdach
  const [x0, z0, z1, y0, first] = [B + 0.62, 0.62, -T - 0.62, TRAUFE - 0.04, 21.6];
  const zf = -T / 2;
  const xf = B - 9.6;
  b.dach(() => {
    F.quad([-x0, y0, z0], [x0, y0, z0], [xf, first, zf], [-xf, first, zf], dach);
    F.quad([x0, y0, z1], [-x0, y0, z1], [-xf, first, zf], [xf, first, zf], dach);
    F.tri([x0, y0, z0], [x0, y0, z1], [xf, first, zf], dach);
    F.tri([-x0, y0, z1], [-x0, y0, z0], [-xf, first, zf], dach);
    F.box(0, first - 0.12, zf, 2 * xf, 0.22, 0.3, FARBE.grat, { bottom: true });
    // zwei flache Luken, die sich aus dem Schiefer wölben
    const k = (first - y0) / (z0 - zf);
    for (const s of [-1, 1]) b.at(s * 21, y0 + k * 3.4, z0 - 3.4, 0, () => {
      F.extrude(flachbogen(0, 3.4, -0.1, 0.72, 0.7, b.lod ? 4 : 10), -1.9, 0.05, dach);
      F.extrude(flachbogen(0, 2.5, 0.02, 0.42, 0.4, b.lod ? 4 : 10), 0.05, 0.065, FARBE.tief, FLACH);
    });
  });
}
/** Fahnenmast hinter dem First, bahnen von oben nach unten. */
function fahne(b, x, bahnen) {
  const { F, lod } = b;
  F.rod([x, 20.6, -T / 2], [x, 28.4, -T / 2], 0.08, FARBE.mast, { seg: lod ? 4 : 6, caps: true });
  const welle = [[0.08, 0], [0.9, 0.2], [1.8, 0.03], [2.6, 0.2]];
  const h = 1.6 / bahnen.length;
  for (let i = 0; i + 1 < welle.length; i++) for (const [j, farbe] of bahnen.entries()) {
    const [[x0, q0], [x1, q1]] = [welle[i], welle[i + 1]];
    const o = 28.2 - j * h;
    const p = [[x - x0, o - h - x0 * 0.3, q0], [x - x0, o - x0 * 0.3, q0], [x - x1, o - x1 * 0.3, q1], [x - x1, o - h - x1 * 0.3, q1]].map(([a, y, z]) => [a, y, z - T / 2]);
    F.poly([...p].reverse(), farbe);
    F.poly(p.map(([a, y, z]) => [a, y, z - 0.02]), farbe);
  }
}

export const schlossErlangen = quader(bauwerk(46.8, 13.8, 19.4, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  fluegel(b);
  risalit(b);
  fahne(b, -20.6, [FARBE.blau]);
  fahne(b, 20.6, [FARBE.schwarz, FARBE.rot, FARBE.gold]);
})), FARBE.sockel);

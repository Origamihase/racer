// Mailand, der Dom, wie er vom Domplatz aus aussieht: vorn die Marmorfront mit sechs Pfeilern und fünf Portalen, an den Seiten Strebepfeiler,
// hohe Spitzbogenfenster und durchbrochene Giebelreihen, auf jedem Pfeiler eine Fiale mit einer Figur, ganz oben die goldene Madonnina.
// Er steht hinter den Häusern. Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zur Straße, die unterste Stufe beginnt bei z = 0.
import { FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, ngon } from './wahrzeichen-formen.js';
import { bogenlauf, DUNKEL } from './ortsbild-grossstadt.js';
import { leiste } from './ortsbild-landsberg.js';

const S = 0.555;
const MARMOR = mix(P.chalk, FASSADE.travertin, 0.34);
const FARBE = {
  wand: MARMOR, pfeiler: mix(P.chalk, FASSADE.kiesel, 0.3), zier: mix(FASSADE.weiss, FASSADE.kiesel, 0.35), fiale: mix(FASSADE.travertin, FASSADE.kiesel, 0.4), dach: mix(FASSADE.travertin, FASSADE.kalk, 0.5),
  kehle: mix(FASSADE.kalk, STEIN.bruch, 0.5), nische: mix(FASSADE.travertin, STEIN.bruch, 0.55), glas: mix(P.glassDark, P.ink, 0.62), stab: mix(FASSADE.travertin, FASSADE.kalk, 0.4),
  stufe: mix(STEIN.granit, FASSADE.kiesel, 0.4), bronze: mix(mix(P.patina, STEIN.bruch, 0.5), DUNKEL, 0.62), bronzehell: mix(mix(P.patina, STEIN.bruch, 0.6), DUNKEL, 0.22), tuer: mix(HOLZ.dunkel, DUNKEL, 0.4),
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const eck = r => ngon(8, r, Math.PI / 8);

const [FRONT, WAND, HINTEN] = [-1.8, -4.2, -46.3]; // Vorderkante der Pfeiler, Wand zwischen ihnen, Rückseite
const [XA, XI, XM] = [27.9, 18, 9]; // Außenwand der Seitenschiffe, zweite Wand, Wand des Mittelschiffs
const [HA, HI, HM] = [22.6, 28.6, 41]; // Oberkante dieser drei Wände
const JOCHE = [-14.4, -24.3, -34.2, -44.1]; // Mitten der Strebepfeiler auf den Längsseiten
const ECKE = 5.5; // Tiefe der Eckpfeiler

/** Eine Figur auf ihrer Konsole, grob: Gewand und Kopf. */
function figur(b, x, y, z, h) {
  const { F } = b;
  F.frust(x, y - 0.5, z, 0.3, 0.2, 0.9, 0.7, 0.5, FARBE.fiale, { skip: 'k', bottom: true });
  F.frust(x, y, z, 0.78, 0.6, 0.5, 0.38, h * 0.82, FARBE.fiale, { skip: 'k' });
  F.box(x, y + h * 0.82, z, 0.34, h * 0.18, 0.34, FARBE.fiale, { skip: 'kb' });
}

/** Fiale: ein Schaft, ein schmalerer darüber, die Spitze und darauf eine Figur. fein: Zahl der Ecken, mit vier kleinen Fialen am Schaft. */
function spitze(b, x, y, z, r, h, fein = 6) {
  const { F, lod } = b;
  const { fiale: farbe, nische } = FARBE;
  if (lod) {
    F.frust(x, y, z, r * 1.75, r * 1.75, r * 1.3, r * 1.3, h * 0.5, farbe);
    F.frust(x, y + h * 0.5, z, r * 1.05, r * 1.05, 0.16, 0.16, h * 0.5, farbe);
    return;
  }
  b.at(x, 0, z, 0, () => {
    const e = fein === 8 ? eck : k => ngon(6, k, Math.PI / 6);
    loft(F, [[e(r), y], [e(r * 0.94), y + h * 0.42]], farbe, { top: false });
    loft(F, [[e(r * 0.9), y + h * 0.38], [e(r * 1.2), y + h * 0.4], [e(r * 0.64), y + h * 0.46], [e(r * 0.56), y + h * 0.66], [e(r * 0.16), y + h * 0.9]], farbe, { top: false });
    F.frust(0, y + h * 0.89, 0, r * 0.5, r * 0.42, r * 0.34, r * 0.28, h * (fein ? 0.085 : 0.11), farbe);
    if (!fein) return;
    F.box(0, y + h * 0.973, 0, r * 0.26, h * 0.027, r * 0.26, farbe, { skip: 'b' });
    for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) F.frust(p * r * 0.82, y + h * 0.28, q * r * 0.82, r * 0.42, r * 0.42, 0.05, 0.05, h * 0.3, farbe, { bottom: true });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => F.rect(0, y + h * 0.24, r * 0.935, r * 0.34, h * 0.1, nische));
  });
}

/** Durchbrochene Giebelreihe auf einer Wand: spitze Giebel auf je zwei Beinen mit einer Kreuzblume, dazwischen schmale Pfosten. hoch(t): Höhe an der Stelle 0 bis 1. */
function kamm(b, x0, x1, y, z, n, hoch, fein = true) {
  const { F, lod } = b;
  const w = (x1 - x0) / n;
  const farbe = FARBE.zier;
  for (let i = 0; i < n; i++) {
    const [m, h, r] = [x0 + (i + 0.5) * w, hoch((i + 0.5) / n), w / 2];
    if (lod) { F.extrude([[m - r, y], [m + r, y], [m + r * 0.86, y + h * 0.5], [m, y + h], [m - r * 0.86, y + h * 0.5]], z - 0.04, z, farbe, { caps: 'fb', sides: false }); continue; }
    const t = w * 0.22;
    F.extrude([[m - r + 0.05, y], [m - r + t, y], [m, y + h * 0.66], [m + r - t, y], [m + r - 0.05, y], [m, y + h]], fein ? z - 0.32 : z - 0.04, z, farbe, { caps: 'fb', sides: fein });
    if (!fein) continue;
    F.frust(m, y + h - 0.3, z - 0.16, 0.16, 0.16, 0.46, 0.46, 0.55, farbe, { bottom: false });
    if (i) F.frust(x0 + i * w, y, z - 0.16, 0.34, 0.4, 0.26, 0.32, h * 0.86, farbe, { skip: 'b' });
  }
}

/** Brüstung auf Konsolen vor der Wandebene z = 0, von y0 bis y1. */
function bruestung(b, x0, x1, y0, y1) {
  const { F, lod } = b;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  const { zier, nische } = FARBE;
  leiste(b, m, y0 + 0.8, l, 0.32, 0.72, zier);
  leiste(b, m, y1 - 0.3, l, 0.3, 0.68, zier);
  F.box(m, y0 + 1.12, 0.2, l, y1 - y0 - 1.42, 0.42, nische, { skip: 'kb' });
  if (lod) return;
  const n = Math.max(3, Math.round(l / 1.45));
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * l) / n;
    F.box(x, y0 + 1.12, 0.5, 0.36, y1 - y0 - 1.42, 0.2, zier, { skip: 'kbt' });
    if (i % 2 === 0) F.frust(x, y0 + 0.1, 0.18, 0.24, 0.3, 0.46, 0.5, 0.71, zier, { skip: 'kt', bottom: true });
  }
}

/** Schmuck auf der Fläche eines Pfeilers: Stäbe an den Kanten, dunkle Fuge, an jedem Gesims kleine Bögen darunter und spitze Giebel darüber. */
function schmuck(b, x, w, felder, gesimse, oben, relief = true) {
  const { F, lod } = b;
  const { zier, nische, kehle } = FARBE;
  const f = w / felder;
  for (let i = 0; i <= felder; i++) {
    const rand = i === 0 ? 0.2 : i === felder ? -0.2 : 0;
    F.box(x - w / 2 + i * f + rand, 4.5, 0.08, 0.34, oben - 4.7, 0.2, zier, { skip: 'kbt' });
    if (rand === 0) for (const s of [-1, 1]) F.rect(x - w / 2 + i * f + s * 0.34, 4.5, 0.03, 0.32, oben - 5, kehle);
  }
  if (lod) return;
  for (const y of [...gesimse, oben]) for (let i = 0; i < felder * 2; i++) {
    const [m, r] = [x - w / 2 + (i + 0.5) * (f / 2), f / 4 - 0.14];
    F.poly([[m - r, y - 1.5, 0.045], [m + r, y - 1.5, 0.045], [m + r, y - 0.95, 0.045], [m, y - 0.35, 0.045], [m - r, y - 0.95, 0.045]], nische);
  }
  for (const y of gesimse) for (let i = 0; i < felder * 2; i++) giebelchen(b, x - w / 2 + (i + 0.5) * (f / 2), y + 0.24, 0.3, f / 2, 2.7);
  for (let i = 0; i < felder; i++) {
    const m = x - w / 2 + (i + 0.5) * f;
    figur(b, m, 5.7, 0.42, 2.7);
    // an der Front das Relief im Sockel
    if (relief) F.rect(m, 1.5, 0.37, f * 0.62, 1.7, nische);
    // der Baldachin hoch darüber
    F.frust(m, 11.2, 0.3, 0.7, 0.55, 0.95, 0.75, 1.5, FARBE.fiale, { bottom: true });
    F.frust(m, 12.7, 0.3, 0.8, 0.6, 0.12, 0.1, 1.7, FARBE.fiale);
  }
}

/** Spitzer Giebel als Platte, Fuß bei y, innen dunkler. */
function giebelchen(b, x, y, z, w, h, caps = 'f') {
  const { F } = b;
  F.extrude([[x - w / 2, y], [x + w / 2, y], [x, y + h]], z - 0.26, z, FARBE.zier, { caps });
  F.tri([x - w * 0.26, y + 0.1, z + 0.015], [x + w * 0.26, y + 0.1, z + 0.015], [x, y + h * 0.6, z + 0.015], FARBE.nische);
}

/** Pfeiler: Kasten mit Sockel und umlaufenden Gesimsen, oben steile Giebel, zwischen denen die Fialen stehen. */
function pfeiler(b, x, z, w, d, gesimse, oben, kopf, seiten) {
  const { F, lod } = b;
  const { pfeiler: stein, zier } = FARBE;
  F.box(x, 0, z, w, oben, d, stein, { skip: 'b' });
  F.box(x, 0, z, w + 0.7, 3.9, d + 0.7, stein, { skip: 'b' });
  F.frust(x, 3.9, z, w + 1, d + 1, w + 0.1, d + 0.1, 0.55, zier, { bottom: true });
  for (const y of [...gesimse, oben]) F.box(x, y - 0.24, z, w + 0.56, 0.48, d + 0.56, zier, { bottom: true });
  F.frust(x, oben + 0.22, z, w * 0.94, d * 0.94, w * 0.6, d * 0.6, kopf, stein, { skip: 'b' });
  if (lod) return;
  const [n, k] = [Math.max(2, Math.round(w / 1.45)), Math.max(2, Math.round(d / 1.45))];
  b.at(x, 0, z + d / 2 + 0.05, 0, () => b.sides(w + 0.1, d + 0.1, (l, seite) => {
    const m = seite % 2 ? k : n;
    for (let i = 0; i < m; i++) giebelchen(b, -l / 2 + ((i + 0.5) * l) / m, oben + 0.24, 0.08, l / m, kopf * 1.12, 'fb');
  }, seiten));
}

/** Spitzbogenfenster: vorstehender Bogen, tiefe Kehle, dunkles Glas, Stäbe, in der Mitte kleine Giebel, oben ein Kreis. */
function gotik(b, x, y, w, h, bahnen, rand = 0.95) {
  const { F, lod } = b;
  const n = lod ? 4 : 8;
  const { zier, kehle, glas, stab } = FARBE;
  const [wa, ha] = [w + 2 * rand, h + rand * 1.15];
  b.at(x, y, 0, 0, () => {
    F.extrude(arch(0, wa, 0, ha, n, true), 0.01, 0.02, kehle, FLACH);
    F.extrude(bogenlauf(0, wa + 0.7, ha + 0.55, wa, ha, n), 0, lod ? 0.03 : 0.34, zier, { caps: 'f', sides: !lod });
    F.extrude(arch(0, w, 0.15, h - 0.15, n, true), 0.03, 0.045, glas, FLACH);
    F.box(0, -0.4, 0.2, wa + 0.9, 0.42, 0.44, zier, VORN);
    if (lod) return;
    F.extrude(bogenlauf(0, w + 0.34, h + 0.2, w, h, n), 0.03, 0.16, stab, FLACH);
    const kopf = h - w * 1.02;
    for (let i = 1; i < bahnen; i++) F.rect(-w / 2 + (i * w) / bahnen, 0.15, 0.075, 0.13, kopf - 0.15, stab);
    F.rect(0, kopf - 0.07, 0.08, w, 0.15, stab);
    const [r, m] = [w * 0.27, h - w * 0.62];
    F.extrude(ngon(8, r).map(([p, q]) => [p, q + m]), 0.06, 0.085, stab, { ...FLACH, holes: [ngon(8, r * 0.72).map(([p, q]) => [p, q + m])] });
    for (let i = 0; i < bahnen; i++) {
      const [p, k] = [-w / 2 + ((i + 0.5) * w) / bahnen, w / bahnen / 2];
      F.tri([p - k, h * 0.34, 0.09], [p + k, h * 0.34, 0.09], [p, h * 0.34 + k * 2.6, 0.09], stab);
      F.tri([p - k, kopf - 0.05, 0.09], [p, kopf - k * 1.3, 0.09], [p + k, kopf - 0.05, 0.09], stab);
    }
  });
}

/** Rundbogenfenster im Rahmen mit Dreiecksgiebel und kleinem Balkon, über jedem Portal eins. */
function giebelfenster(b, x, y, w, h, giebel) {
  const { F, lod } = b;
  const { zier, nische, glas, stab } = FARBE;
  const [aussen, bogen] = [w + 1.5, giebel - 1.5];
  F.box(x, y, 0.12, aussen, bogen - y, 0.26, zier, { skip: 'kb' });
  F.extrude(arch(x, w, y, h, lod ? 4 : 8), 0.255, 0.27, glas, FLACH);
  F.box(x, y - 1.25, 0.3, aussen + 0.5, 1.25, 0.62, zier, VORN);
  leiste(b, x, bogen - 0.05, aussen + 0.9, 0.4, 0.62, zier);
  F.extrude([[x - aussen / 2 - 0.5, bogen + 0.35], [x + aussen / 2 + 0.5, bogen + 0.35], [x, giebel]], 0, 0.6, zier, { caps: 'f' });
  if (lod) return;
  F.tri([x - aussen / 2 + 0.35, bogen + 0.45, 0.615], [x + aussen / 2 - 0.35, bogen + 0.45, 0.615], [x, giebel - 0.32, 0.615], nische);
  F.rect(x, y - 0.95, 0.615, aussen - 0.5, 0.62, nische);
  for (let i = -3; i <= 3; i++) F.rect(x + i * (aussen - 0.7) / 6.6, y - 0.95, 0.625, 0.13, 0.62, zier);
  F.rect(x, y + h + 0.35, 0.26, w * 0.9, Math.max(0.3, bogen - y - h - 0.75), nische);
  for (const i of [-1, 1]) F.rect(x + i * w / 6, y, 0.28, 0.07, h - 0.35, stab);
  for (const i of [1, 2, 3]) F.rect(x, y + (i * h) / 4, 0.28, w - 0.06, 0.07, stab);
}

/** Portal: Pfosten, Sturz mit Relief, darüber der flache Bogen. */
function portal(b, x, w, h, aussen, sturz, bogen, farbe) {
  const { F, lod } = b;
  const { zier, nische, kehle } = FARBE;
  const p = (aussen - w) / 2;
  F.rect(x, 0.85, 0.03, w + 0.1, h - 0.8, farbe);
  for (const s of [-1, 1]) F.box(x + s * (w + p) / 2, 0.85, 0.3, p, sturz - 0.85, 0.62, zier, { skip: 'kb' });
  F.box(x, h, 0.3, w + 0.02, sturz - h, 0.6, zier, { ...VORN, skip: 'klr' });
  leiste(b, x, sturz, aussen + 0.7, 0.4, 0.95, zier);
  const [r, k] = [aussen / 2 + 0.3, bogen - sturz - 0.4];
  const lauf = q => Array.from({ length: (lod ? 4 : 8) + 1 }, (_, i, a = Math.PI * i / (lod ? 4 : 8)) => [x + r * q * Math.cos(a), sturz + 0.4 + k * (q === 1 ? 1 : 0.72) * Math.sin(a)]);
  F.extrude(lauf(1), 0, 0.85, zier, { caps: 'f' });
  F.extrude(lauf(0.8), 0.85, 0.865, nische, FLACH);
  if (lod) return;
  F.rect(x, h + 0.35, 0.615, w * 0.94, Math.max(0.3, sturz - h - 0.8), nische);
  for (const s of [-1, 1]) F.rect(x + s * (w + p) / 2, 1.5, 0.625, p * 0.4, sturz - 2.6, kehle);
}

/** Die Front: Wände zwischen den Pfeilern, Portale, Fenster, Brüstungen und Giebelreihen, davor die sechs Pfeiler. */
function front(b) {
  const { F, lod } = b;
  const { wand, zier, nische, bronze, bronzehell, tuer } = FARBE;
  const tief = 2.2;
  for (const [x, w, h] of [[0, 9.2, 41.6], [13, 7.2, 28.7], [-13, 7.2, 28.7], [21.8, 6.6, HA], [-21.8, 6.6, HA]]) F.box(x, 0, WAND - tief / 2, w, h, tief, wand, { skip: 'b' });
  b.at(0, 0, WAND, 0, () => {
    // Mitte: das große Bronzetor, der Balkon, das Rundbogenfenster mit Giebel und oben das Maßwerkfenster
    portal(b, 0, 4.4, 8.7, 7.4, 11.5, 13.7, bronze);
    if (!lod) {
      for (const i of [-1, 1]) for (let j = 0; j < 5; j++) F.rect(i * 1.08, 1.15 + j * 1.5, 0.045, 1.7, 1.2, bronzehell);
      for (const s of [-1, 1]) { figur(b, s * 3.05, 17.35, 0.5, 2.6); F.box(s * 3.1, 14.2, 0.55, 0.9, 0.95, 1.1, zier, VORN); }
    }
    giebelfenster(b, 0, 17.3, 3.1, 5.65, 27.2);
    F.box(0, 15.1, 0.7, 7.6, 0.5, 1.4, zier, VORN);
    F.box(0, 15.6, 1.2, 7.4, 1.55, 0.3, zier, { skip: 'b' });
    if (!lod) for (let i = -5; i <= 5; i++) F.rect(i * 0.5, 15.85, 1.36, 0.24, 1.05, nische);
    gotik(b, 0, 28.9, 3.2, 7.9, 4, 0.9);
    bruestung(b, -4.42, 4.42, 39.1, 41.6);
    kamm(b, -4.42, 4.42, 41.6, -0.6, lod ? 5 : 7, t => 7 - 6.6 * Math.abs(t - 0.5));
    for (const s of [-1, 1]) {
      // zweites Feld
      portal(b, s * 13, 3, 5.4, 4.9, 8, 9.2, tuer);
      giebelfenster(b, s * 13, 11.1, 2.35, 4.6, 18.4);
      gotik(b, s * 13, 19.5, 2.3, 6.1, 3, 0.65);
      const [a, z] = s < 0 ? [-16.12, -9.88] : [9.88, 16.12];
      bruestung(b, a, z, 26.4, 28.7);
      kamm(b, a, z, 28.7, -0.6, lod ? 4 : 6, t => 3.6 + 6.9 * (s < 0 ? t : 1 - t));
      // äußeres Feld
      portal(b, s * 21.8, 3, 5.4, 4.7, 8, 9.2, bronze);
      giebelfenster(b, s * 21.8, 11.1, 2.35, 4.6, 18.4);
      const [c, d] = s < 0 ? [-24.72, -18.88] : [18.88, 24.72];
      bruestung(b, c, d, 20.4, HA);
      kamm(b, c, d, HA, -0.6, lod ? 4 : 6, t => 2.7 + 5.2 * (s < 0 ? t : 1 - t));
    }
  });
  for (const s of [-1, 1]) {
    // die Pfeiler neben der Mitte mit je zwei Fialen, dahinter die schmaleren mit einer
    pfeiler(b, s * 7.15, FRONT - 2.3, 5.46, 4.6, [22.2, 29.2], 41.8, 4.2, 'frl');
    pfeiler(b, s * 17.5, FRONT - 2.3, 2.72, 4.6, [22.2, 29.2], 34.2, 3.4, 'frl');
    b.at(0, 0, FRONT, 0, () => {
      schmuck(b, s * 7.15, 5.46, 2, [22.2, 29.2], 41.8);
      schmuck(b, s * 17.5, 2.72, 1, [22.2, 29.2], 34.2);
      if (lod) return;
      for (const [x, y] of [[5.8, 23.8], [8.5, 23.8], [5.8, 33.8], [8.5, 33.8], [17.5, 24.2], [17.5, 30.6]]) figur(b, s * x, y, 0.42, 2.4);
    });
    for (const x of [5.75, 8.55]) spitze(b, s * x, 43.6, FRONT - 1.9, 1.12, 12.4, 8);
    spitze(b, s * 17.5, 35.6, FRONT - 1.9, 1.05, 12.1, 8);
    // der Eckpfeiler mit vier Fialen
    const z = FRONT - ECKE / 2;
    pfeiler(b, s * 27.7, z, 6, ECKE, [], HA, 4.2, s > 0 ? 'frk' : 'flk');
    b.at(0, 0, FRONT, 0, () => schmuck(b, s * 27.7, 6, 2, [], HA));
    b.at(s * 30.7, 0, z, s * Math.PI / 2, () => schmuck(b, 0, ECKE, 2, [], HA));
    for (const x of [26.1, 29.3]) for (const t of [-1.35, 1.35]) spitze(b, s * x, 24.4, z + t, 1, t > 0 ? 15.7 : 15.2, t > 0 || x > 28 ? 6 : 0);
  }
  // drei Stufen vor der ganzen Front
  for (let i = 0; i < 3; i++) F.box(0, i * 0.3, -1.6 - i * 0.25, 63 - i * 0.6, 0.3, 3.2 - i * 0.5, FARBE.stufe, { skip: 'b' });
}

/** Eine Längsseite: vier Joche mit hohem Fenster, davor die Strebepfeiler, darüber zurückgesetzt die beiden inneren Wände. */
function laengsseite(b, s) {
  const { F, lod } = b;
  const { wand, dach, fiale } = FARBE;
  const an = z => -s * z; // Stelle auf der Wand: vorn und hinten sind auf der linken Seite vertauscht
  const zwischen = (za, zb) => [an(za), an(zb)].sort((p, q) => p - q);
  const [L0, L1] = zwischen(WAND - 1, HINTEN);
  const [m, l] = [(L0 + L1) / 2, L1 - L0];
  b.at(s * XA, 0, 0, s * Math.PI / 2, () => {
    F.box(m, 0, -0.8, l, HA, 1.6, wand, { skip: 'b' });
    F.box(m, 0, 0.12, l, 3.4, 0.5, wand, { skip: 'kb' });
    leiste(b, m, 3.4, l, 0.35, 0.5, FARBE.zier);
    b.dach(() => F.quad([L0, HA - 1.2, -1.5], [L1, HA - 1.2, -1.5], [L1, HA + 1, XI - XA], [L0, HA + 1, XI - XA], dach));
    let vorher = FRONT - ECKE;
    for (const z of JOCHE) {
      const [x0, x1] = zwischen(vorher, z + 1.6);
      gotik(b, (x0 + x1) / 2, 4.4, 2.9, 14, 4, 0.8);
      bruestung(b, x0, x1, 19.9, HA);
      kamm(b, x0, x1, HA, -0.3, lod ? 4 : 5, () => 3.9);
      vorher = z - 1.6;
    }
    const [x0, x1] = zwischen(vorher, HINTEN);
    bruestung(b, x0, x1, 19.9, HA);
  });
  for (const z of JOCHE) {
    pfeiler(b, s * (XA + 1.3), z, 2.6, 3.2, [], HA, 3.4, s > 0 ? 'frk' : 'flk');
    b.at(s * (XA + 2.6), 0, 0, s * Math.PI / 2, () => {
      schmuck(b, an(z), 3.2, 1, [], HA, false);
    });
    spitze(b, s * (XA + 1.2), 24, z, 1, 15.6);
    // Strebebogen über das Dach des äußeren Seitenschiffs
    if (!lod) b.at(0, 0, z, 0, () => {
      const pts = [[XI, 26.6], [XI, 25], [XI + 3, 25.4], [XI + 6.5, 24.6], [XA - 0.2, 22.4], [XA - 0.2, 24.4], [XI + 6.4, 26.2]].map(([x, y]) => [s * x, y]);
      F.extrude(s > 0 ? pts.reverse() : pts, -0.3, 0.3, fiale);
    });
  }
  // die zweite Wand und die Wand des Mittelschiffs, jede mit Giebelreihe und Fialen
  for (const [x, unten, oben, innen, hoch, r, h] of [[XI, HA, HI, XM, 3.4, 0.86, 13.4], [XM, HI, HM, 0, 3.3, 0.92, 12.2]]) b.at(s * x, 0, 0, s * Math.PI / 2, () => {
    F.box(m, unten - 0.5, -0.5, l, oben - unten + 0.5, 1, wand, { skip: 'b' });
    leiste(b, m, oben - 0.5, l, 0.5, 0.4, FARBE.zier);
    b.dach(() => F.quad([L0, oben - 0.9, -0.9], [L1, oben - 0.9, -0.9], [L1, oben + 1.2, innen - x], [L0, oben + 1.2, innen - x], dach));
    let vorher = WAND - 2.2;
    for (const z of [...JOCHE, HINTEN]) {
      const [x0, x1] = zwischen(vorher, z === HINTEN ? z : z + 0.8);
      const n = Math.round((x1 - x0) / (lod ? 2.6 : 2.1));
      if (n) kamm(b, x0, x1, oben, -0.2, n, () => hoch, false);
      vorher = z - 0.8;
      if (z !== HINTEN) {
        F.box(an(z), unten - 0.5, 0.2, 1.6, oben - unten + 1.6, 1.6, FARBE.pfeiler, { skip: 'b' });
        spitze(b, an(z), oben + 1.1, 0.2, r, h, 0);
      }
    }
  });
}

/** Der Turm über der Vierung: ein Achteck mit Spitzbogenfenstern, darauf der schlanke durchbrochene Turm mit der goldenen Madonnina. */
function vierungsturm(b) {
  const { F, G, lod } = b;
  const { wand, pfeiler: stein, zier, fiale, glas, nische } = FARBE;
  const [R, FL, U, O] = [8.3, 8.3 * Math.cos(Math.PI / 8), 40.5, 50.4];
  const rings = (n, fn) => { for (let i = 0; i < n; i++) b.at(0, 0, 0, (i * 2 * Math.PI) / n, () => fn(i)); };
  const breit = 2 * R * Math.sin(Math.PI / 8);
  loft(F, [[eck(R), U], [eck(R), O]], wand, { top: false });
  b.dach(() => loft(F, [[eck(R - 0.3), O - 0.4], [eck(3), O + 2.4]], FARBE.dach, { top: false }));
  rings(8, () => b.at(0, 0, FL, 0, () => {
    F.extrude(arch(0, 3.1, 43.2, 5.4, lod ? 4 : 8, true), 0.02, 0.03, glas, FLACH);
    if (!lod) {
      F.extrude(bogenlauf(0, 4, 6.1, 3.1, 5.4, 8).map(([p, q]) => [p, q + 43.2]), 0, 0.3, zier, { caps: 'f' });
      for (const p of [-0.5, 0.5]) F.rect(p, 43.2, 0.05, 0.14, 3.6, FARBE.stab);
    }
    leiste(b, 0, O - 0.4, breit, 0.5, 0.45, zier);
    kamm(b, -breit / 2 + 0.4, breit / 2 - 0.4, O + 0.1, 0.1, 3, () => 3.1, false);
  }));
  // acht Fialen an den Ecken, von ihnen schwingen Bögen zum inneren Turm
  b.at(0, 0, 0, Math.PI / 8, () => rings(8, () => {
    b.at(0, 0, R, 0, () => F.box(0, U, 0, 1.3, O - U + 0.8, 1.2, stein, { skip: 'b' }));
    F.frust(0, O + 0.8, R, 1, 1, 0.74, 0.74, 3.8, fiale, { skip: 'b' });
    F.frust(0, O + 4.6, R, 0.62, 0.62, 0.1, 0.1, 3.4, fiale, { bottom: true });
    if (lod) return;
    b.at(0, 0, 0, -Math.PI / 2, () => F.extrude([[2.2, 52.4], [R - 0.3, 50.6], [R - 0.3, 52.6], [5, 53], [3.4, 54.6], [2.2, 57.6]], -0.2, 0.2, fiale));
  }));
  // der innere Turm: acht Stützen mit offenen Feldern, Umgang, Laterne und Spitze
  const [r, k] = [2.25, 2.25 * Math.cos(Math.PI / 8)];
  loft(F, [[eck(r), 51.5], [eck(r), 65.2], [eck(3.2), 66], [eck(3.2), 67.5]], fiale, { top: true });
  loft(F, [[eck(2.15), 67.4], [eck(2.15), 71], [eck(2.6), 71.3], [eck(2.6), 71.9], [eck(1.5), 72.5], [eck(0.6), 80]], fiale, { top: true });
  rings(8, () => {
    for (const [y, h] of lod ? [[56, 8.6]] : [[53.6, 3.4], [57.6, 3.2], [61.4, 3.2]]) F.rect(0, y, k + 0.02, 1.02, h, nische);
    F.rect(0, 68, 2.15 * Math.cos(Math.PI / 8) + 0.02, 0.9, 2.2, nische);
    if (lod) return;
    F.box(0, 60.85, k, 1.75, 0.3, 0.2, zier, VORN);
    F.rect(0, 66.3, 3.2 * Math.cos(Math.PI / 8) + 0.02, 1.7, 0.8, nische);
  });
  // die Madonnina mit ihrer Hellebarde
  const gold = P.gold;
  F.cyl(0, 79.9, 0, 0.75, 0.75, 0.4, gold, { seg: 8, bottom: true });
  G.lathe(0, 80.3, 0, [[0.6, 0], [0.78, 0.35], [0.5, 1.5], [0.62, 2.3], [0.5, 2.9], [0.2, 3.1]], gold, { seg: lod ? 6 : 10 });
  G.ball(0, 83.75, 0, 0.42, gold, { ws: lod ? 5 : 8, hs: lod ? 3 : 6 });
  G.rod([-0.98, 80.4, 0.4], [-0.98, 85.4, 0.4], 0.06, gold, { caps: true, seg: lod ? 3 : 6 });
  if (!lod) for (const s of [-1, 1]) G.rod([s * 0.45, 82.9, 0], [s * 0.95, 81.7, 0.45], 0.16, gold, { caps: true });
}

/** Der Dom in echten Metern: 61,5 m breit wie in Wirklichkeit, aber mit vier statt vierzehn Jochen und einem niedrigeren Hauptturm. */
export const domMailand = quader(bauwerk(35, 26, 47.4, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  front(b);
  for (const s of [-1, 1]) laengsseite(b, s);
  b.at(0, 0, -32.6, 0, () => vierungsturm(b));
  // Rückwand
  const halb = [[XA, 0], [XA, HA], [XI, HA + 1.4], [XI, HI], [XM, HI + 1.6], [XM, HM], [0, HM + 1.6]];
  b.F.extrude([...halb.slice(0, -1).map(([x, y]) => [-x, y]), ...halb.reverse()].reverse(), HINTEN - 0.4, HINTEN + 0.1, FARBE.wand);
})), FARBE.wand, FARBE.pfeiler, FARBE.dach);

// Lüneburg, das Rathaus am Markt, wie man es hinter dem Lunabrunnen sieht: der weiße Mittelbau mit fünf Pfeilern voller Figuren,
// oben die Uhr, der Balkon und der dunkle Glockenturm, rechts und links die Flügel über offenen Bögen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { BACKSTEINE, DECKE, FASSADE, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { figur } from './ortsbild-muenster.js';

const SOCKEL = mix(mix(FASSADE.zink, FASSADE.weiss, 0.62), STEIN.kalk, 0.3); // die Quader unten
const BACKSTEIN = mix(BACKSTEINE.klinker[2], FASSADE.nussbaum, 0.35); // der Flügel am Ochsenmarkt
const PFLASTER = mix(STEIN.granit, STEIN.bruch, 0.4);
const ZIEGEL = mix(BACKSTEINE.klinker[1], FASSADE.nussbaum, 0.5); // die Schornsteine
const FARBE = {
  wand: mix(FASSADE.creme, PUTZ.hell[1], 0.55), grau: mix(mix(FASSADE.zink, LACK.taube, 0.2), FASSADE.weiss, 0.5), holz: mix(FASSADE.nussbaum, P.ink, 0.55), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), nische: mix(mix(LACK.taube, LACK.kornblume, 0.2), P.ink, 0.35),
  weiss: mix(FASSADE.weiss, STEIN.kalk, 0.25), gold: mix(P.gold, LACK.ocker, 0.35), kupfer: mix(P.patina, LACK.salbei, 0.2), turm: mix(mix(P.petrol, DECKE.schiefer, 0.5), P.ink, 0.25), tief: mix(DUNKEL, FASSADE.muschel, 0.3),
  ziegelrot: mix(DECKE.rot, LACK.weinrot, 0.3), ziegelbraun: mix(mix(DECKE.dunkelrot, DECKE.braun, 0.5), P.ink, 0.3), eisen: mix(P.darkMetal, P.ink, 0.35), blau: mix(LACK.kornblume, FASSADE.anthrazit, 0.4), rot: mix(LACK.weinrot, P.ink, 0.25), porphyr: mix(LACK.weinrot, STEIN.bruch, 0.55), mast: FASSADE.weiss,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss und die Höhen -----------------------------------------------------------------------------------------------
const VORN = -1.35; // Vorderwand des Mittelbaus
const PF = 0.95; // so weit stehen die Pfeiler davor
const [HB, T] = [9.4, 8.6]; // halbe Breite und Tiefe des Mittelbaus
const [FB, FT, FV] = [7.75, 5.4, VORN - 0.25]; // Breite, Tiefe und Vorderwand der Flügel
const KAEMPFER = 1.95; // hier beginnen die Bögen der Flügel
const [G1, G2, KAPPE, TRAUFE] = [4.1, 7.2, 12.7, 17.8]; // Mittelbau: Gesimse über den Bögen und den kleinen Fenstern, Pfeiler, Dach
const [FRIES, FTRAUFE] = [12, 13.9]; // Flügel: Fries unter den kleinen Fenstern, Dach
const PFEILER = [-8.95, -4.72, 0, 4.72, 8.95];
const ACHSEN = [-6.83, -2.36, 2.36, 6.83];

/** Fläche mit flachem Bogen: h bis zum Scheitel, stich die Höhe des Bogens. */
export function flachbogen(x, w, y, h, stich, n) {
  const r = (w * w) / 4 / (2 * stich) + stich / 2;
  const a = Math.asin(Math.min(1, w / 2 / r)); // ein Halbkreis läge durch Rundung sonst knapp über 1
  const oben = Array.from({ length: n + 1 }, (_, i) => { const t = a - (2 * a * i) / n; return [x + r * Math.sin(t), y + h - r + r * Math.cos(t)]; });
  return outward([[x + w / 2, y], ...oben, [x - w / 2, y]]);
}
/** Fenster mit flachem Bogen: graues Gewände, braune Sprossen. sprossen: Zahl der Querriegel. */
function bogenfenster(b, x, y, w, h, stich, sprossen, wo) {
  const { F, G, lod } = b;
  const { grau, holz, glas } = FARBE;
  const n = lod ? 3 : 8;
  F.extrude(flachbogen(x, w + 0.62, y, h + 0.34, stich + 0.1, n), 0, lod ? 0.04 : 0.09, grau, { caps: 'f', sides: !lod });
  F.extrude(flachbogen(x, w, y, h, stich, n), 0.09, 0.1, holz, FLACH);
  G.extrude(flachbogen(x, w - 0.16, y + 0.08, h - 0.16, stich, n), 0.1, 0.11, glas, { ...FLACH, licht: b.brennt(wo, y) });
  F.rect(x, y, 0.125, lod ? 0.16 : 0.12, h - 0.02, holz);
  if (lod) return;
  for (const s of [-1, 1]) F.rect(x + (s * w) / 4, y, 0.12, 0.05, h - stich * 0.4, holz);
  for (let i = 1; i <= sprossen; i++) F.rect(x, y + ((h - stich * 0.5) * i) / (sprossen + 1), 0.13, w, i === sprossen - 1 || sprossen < 3 ? 0.11 : 0.05, holz);
}
/** Gesims mit Fries darunter, breit um x. tief: so weit springt es vor. */
function gesims(b, x, y, breit, vor) {
  const { F, lod } = b;
  F.box(x, y - 0.16, vor / 2 - 0.02, breit, 0.18, vor + 0.04, FARBE.grau, { skip: 'k', bottom: true });
  F.box(x, y - 0.66, 0.02, breit - 0.02, 0.5, 0.1, FARBE.grau, { skip: 'k', bottom: true });
  if (lod) return;
  // der laufende Hund als kurze helle Haken
  const n = Math.max(2, Math.round(breit / 0.5));
  for (let i = 0; i < n; i++) F.box(x + ((i + 0.5) / n - 0.5) * (breit - 0.1), y - 0.5, 0.08, 0.26, 0.16, 0.05, FARBE.wand, { skip: 'k', bottom: true });
}

/** Figur in der blauen Nische, darunter das Schild mit ihrem Namen, darüber ein kleiner Giebel. */
function nische(b, y, i) {
  const { F, lod } = b;
  const { grau, nische: blau, weiss, gold } = FARBE;
  const n = lod ? 4 : 8;
  F.box(0, y, 0.03, 1.22, 2.1, 0.12, grau, { skip: 'k', bottom: true });
  F.extrude(arch(0, 0.76, y + 0.08, 1.74, n), 0.09, 0.1, blau, FLACH);
  F.box(0, y + 2.08, 0.1, 1.46, 0.12, 0.34, grau, { skip: 'k', bottom: true });
  F.extrude([[-0.73, y + 2.2], [0.73, y + 2.2], [0, y + 2.52]], 0, 0.26, grau, { caps: 'f' });
  figur(b, 0, y + 0.1, 0.24, 1.42, weiss);
  F.box(0, y - 0.1, 0.12, 0.84, 0.18, 0.4, grau, { skip: 'k', bottom: true });
  F.frust(0, y - 0.52, 0.08, 0.2, 0.12, 0.56, 0.26, 0.42, blau, { skip: 'k', bottom: true });
  if (lod) return;
  F.box((i % 2 ? 1 : -1) * 0.24, y + 0.5, 0.36, 0.05, 1, 0.05, gold, { bottom: true });
  F.box(0, y - 0.3, 0.23, 0.42, 0.09, 0.03, gold, { skip: 'k', bottom: true });
}

/** Grundriss eines Pfeilers: ein halbes Achteck, e breiter als der Schaft. */
const eck = (x, e) => [[x - 0.92 - e, VORN - 0.05], [x - 0.92 - e, VORN + PF - 0.48 + e * 0.4], [x - 0.64 - e * 0.4, VORN + PF - 0.1 + e], [x + 0.64 + e * 0.4, VORN + PF - 0.1 + e], [x + 0.92 + e, VORN + PF - 0.48 + e * 0.4], [x + 0.92 + e, VORN - 0.05]];
/** Einer der fünf Pfeiler: unten Quader, darüber zwei Nischen, ein Wappen, die Kappe aus Kupfer und die große Figur. */
function pfeiler(b, x, i) {
  const { F, lod } = b;
  const { wand, grau, kupfer, weiss, gold, blau } = FARBE;
  const stufe = (e0, y0, e1, y1, farbe, opt) => loft(F, [[eck(x, e0), y0], [eck(x, e1), y1]], farbe, opt);
  stufe(0.14, 0, 0.14, G1, SOCKEL);
  stufe(0, G1, 0, KAPPE, wand);
  b.at(x, 0, VORN + PF - 0.1, 0, () => {
    nische(b, G1 + 0.42, i);
    nische(b, G2 + 0.42, i + 1);
    F.extrude(outward([[-0.24, 11.95], [0.24, 11.95], [0.24, 11.6], [0, 11.32], [-0.24, 11.6]]), 0, 0.1, x ? (i % 2 ? gold : weiss) : weiss, { caps: 'f' });
    if (!lod) F.box(0, 11.55, 0.1, x ? 0.26 : 0.3, 0.26, 0.05, x && i % 2 ? blau : FARBE.rot, { skip: 'k', bottom: true });
    if (!x) F.box(0, 11.95, 0.06, 0.3, 0.2, 0.12, gold, { skip: 'k', bottom: true });
  });
  for (const [y, e] of [[G1, 0.24], [G2, 0.14], [KAPPE, 0.22]]) stufe(e, y - 0.16, e, y + 0.04, grau, { bottom: true });
  b.dach(() => stufe(0.2, KAPPE + 0.04, -0.3, KAPPE + 0.46, kupfer));
  F.box(x, KAPPE + 0.44, VORN + 0.4, 0.62, 0.24, 0.56, weiss, { skip: 'b' });
  figur(b, x, KAPPE + 0.68, VORN + 0.4, 2.1, weiss);
  if (lod) return;
  // Waage, Schwert, Palmzweig: jede hält etwas Goldenes
  const s = x > 0 ? -1 : 1;
  F.rod([x + s * 0.42, KAPPE + 1.7, VORN + 0.56], [x + s * (x ? 0.74 : 0.5), KAPPE + 2.95, VORN + 0.6], 0.05, gold, { seg: 4, caps: true });
  F.rod([x + s * 0.18, KAPPE + 2.1, VORN + 0.46], [x + s * 0.5, KAPPE + 1.95, VORN + 0.58], 0.09, weiss, { seg: 5, caps: true });
}

/** Das quadratische Zifferblatt: goldener Rahmen, schwarzer Ring mit goldenen Ziffern, innen dunkelrot. */
function uhr(b, x, y) {
  const { F, lod } = b;
  const { gold, rot, tief } = FARBE;
  const kreis = (r, n) => circle(r, n).map(([px, py]) => [x + px, y + py]);
  const n = lod ? 10 : 24;
  F.box(x, y - 1.32, 0.08, 2.64, 2.64, 0.2, gold, { skip: 'k', bottom: true });
  F.rect(x, y - 1.18, 0.19, 2.36, 2.36, tief);
  F.extrude(kreis(1.16, n), 0.19, 0.2, gold, FLACH);
  F.extrude(kreis(1.08, n), 0.2, 0.21, tief, FLACH);
  F.extrude(kreis(0.66, n), 0.21, 0.22, rot, FLACH);
  if (!lod) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.at(x + 0.86 * Math.sin(a), y + 0.86 * Math.cos(a), 0.225, 0, () => F.box(0, -0.13, 0, i % 3 ? 0.1 : 0.17, 0.26, 0.02, gold, { skip: 'k', bottom: true }));
    if (i % 3 === 0) for (const s of [-1, 1]) if (i % 6) F.rect(x + (i === 3 ? 1.02 : -1.02), y + s * 1.02 - 0.12, 0.2, 0.24, 0.24, gold);
  }
  F.extrude(outward([[x - 0.05, y - 0.2], [x + 0.05, y - 0.2], [x + 0.3, y + 0.86], [x + 0.2, y + 0.9]]), 0.25, 0.28, gold, { caps: 'f' });
  F.extrude(outward([[x - 0.1, y - 0.06], [x + 0.56, y - 0.02], [x + 0.56, y + 0.08], [x - 0.1, y + 0.06]]), 0.23, 0.25, gold, { caps: 'f' });
}
/** Giebel über der Uhr: zwei blaue Löwen halten den Schild mit dem Mond, darüber die Krone. */
function mondgiebel(b) {
  const { F, lod } = b;
  const { grau, wand, blau, weiss, gold } = FARBE;
  const y = TRAUFE + 0.06;
  F.extrude([[-3.4, y], [3.4, y], [0, y + 2.15]], -1.6, 0.62, grau);
  F.extrude([[-2.7, y + 0.2], [2.7, y + 0.2], [0, y + 1.86]], 0.62, 0.63, wand, FLACH);
  F.box(0, y - 0.24, 0.3, 6.9, 0.26, 0.86, grau, { skip: 'k', bottom: true });
  F.extrude(circle(0.36, lod ? 6 : 12).map(([px, py]) => [px, y + 0.68 + py]), 0.62, 0.7, weiss, { caps: 'f' });
  F.box(0, y + 1.04, 0.68, 0.62, 0.34, 0.14, gold, { skip: 'k', bottom: true });
  const mond = [[0.05, 0.94], [0.24, 0.84], [0.28, 0.62], [0.18, 0.44], [0, 0.4], [0.12, 0.58], [0.12, 0.76]];
  if (!lod) F.extrude(outward(mond.map(([px, py]) => [px - 0.06, y + py])), 0.7, 0.73, gold, { caps: 'f' });
  for (const s of [-1, 1]) {
    // aufgerichtet, den Kopf zurückgelegt, der Schweif zur Ecke
    F.extrude(outward([[0.4, 0.3], [1.35, 0.26], [1.5, 0.5], [0.95, 0.74], [0.72, 1.12], [0.44, 1.04], [0.5, 0.66]].map(([px, py]) => [s * px, y + py])), 0.62, 0.76, blau, { caps: 'f' });
    if (!lod) F.extrude(outward([[1.34, 0.36], [1.5, 0.34], [1.58, 0.74], [1.44, 0.78]].map(([px, py]) => [s * px, y + py])), 0.62, 0.7, blau, { caps: 'f' });
  }
}
/** Gitter des Balkons von x0 bis x1: Stäbe, Schnörkel und goldene Knäufe. */
function gitter(b, x0, x1, y, z) {
  const { F, lod } = b;
  const { eisen, gold } = FARBE;
  const l = x1 - x0;
  for (const h of [0.04, 1]) F.box((x0 + x1) / 2, y + h, z, l, 0.06, 0.05, eisen, { bottom: true });
  const n = lod ? 5 : 12;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i / n) * l;
    F.box(x, y, z, i % 4 ? 0.035 : 0.07, 1.04, 0.05, eisen, { skip: 'tb' });
    if (lod) continue;
    if (i % 4 === 0) F.box(x, y + 1.04, z, 0.12, 0.12, 0.12, gold, { bottom: true });
    if (i < n) for (const h of [0.3, 0.74]) F.extrude(circle(0.13, 6).map(([px, py]) => [x + l / n / 2 + px, y + h + py]), z - 0.015, z + 0.015, eisen, { caps: 'fb', holes: [circle(0.075, 6).map(([px, py]) => [x + l / n / 2 + px, y + h + py])] });
  }
}

/** Dachgaube mit weißem Rahmen und flachem Bogen. z: Vorderkante. */
function gaube(b, x, y, z, wo) {
  const { F, G, lod } = b;
  const { grau, glas, ziegelbraun } = FARBE;
  const n = lod ? 3 : 6;
  F.box(x, y, z - 0.6, 1.04, 0.95, 1.2, grau, { skip: 'tb' });
  F.extrude(flachbogen(x, 1.3, y + 0.93, 0.34, 0.24, n), z - 1.2, z + 0.12, grau);
  F.box(x, y - 0.1, z - 0.5, 1.2, 0.12, 1.2, grau, { bottom: true });
  G.extrude(flachbogen(x, 0.66, y + 0.12, 0.86, 0.16, n), z, z + 0.01, glas, { ...FLACH, licht: b.brennt(wo, y) });
  if (!lod) { F.rect(x, y + 0.12, z + 0.02, 0.07, 0.84, grau); F.rect(x, y + 0.5, z + 0.02, 0.66, 0.05, ziegelbraun); }
}
/** Mansarddach über dem Rechteck x0..x1, z0..z1: unten steil und dunkel, oben flacher und rot. walm: Länge des Walms links und rechts. */
function mansarde(b, [x0, x1, z0, z1], y, h1, h2, walm) {
  const { F } = b;
  const { ziegelrot, ziegelbraun, grau } = FARBE;
  const ring = (e, l = e, r = e) => [[x0 - l, z0 - e], [x1 + r, z0 - e], [x1 + r, z1 + e], [x0 - l, z1 + e]];
  const [l1, r1] = walm.map(v => (v ? -0.55 : 0));
  const zm = (z0 + z1) / 2;
  b.dach(() => {
    loft(F, [[ring(0.5, walm[0] ? 0.5 : 0, walm[1] ? 0.5 : 0), y + 0.03], [ring(-0.55, l1, r1), y + h1]], ziegelbraun, { bottom: true });
    loft(F, [[ring(-0.32, l1 && -0.32, r1 && -0.32), y + h1 + 0.2], [[[x0 + walm[0], zm - 0.05], [x1 - walm[1], zm - 0.05], [x1 - walm[1], zm + 0.05], [x0 + walm[0], zm + 0.05]], y + h1 + 0.2 + h2]], ziegelrot, { bottom: true });
  });
  F.box((x0 + x1) / 2 + ((walm[0] ? 0.4 : 0) - (walm[1] ? 0.4 : 0)) / 2, y + h1 - 0.07, zm, x1 - x0 - (walm[0] ? 0.4 : 0) - (walm[1] ? 0.4 : 0), 0.24, z1 - z0 - 0.8, grau, { bottom: true });
}
const schornstein = (b, x, y, z, h) => { b.F.box(x, y, z, 0.85, h, 0.8, ZIEGEL, { skip: 'b' }); b.F.box(x, y + h - 0.22, z, 1, 0.14, 0.95, ZIEGEL, { bottom: true }); };
/** Eckquader von y0 bis y1 an der Kante x (z = 0), seite: nach dieser Seite reichen sie um die Ecke. */
function eckquader(b, x, y0, y1, seite) {
  const { F, lod } = b;
  if (lod) return void F.box(x - seite * 0.26, y0, -0.24, 0.6, y1 - y0, 0.6, FARBE.grau, { skip: 'tb' });
  const n = Math.round((y1 - y0) / 0.5);
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const w = i % 2 ? 0.5 : 0.74; F.box(x + seite * (0.05 - w / 2), y0 + i * h + 0.02, 0.05 - w / 2, w, h - 0.05, w, FARBE.grau, { skip: 'b' }); }
}

// ---- Die Flügel ----------------------------------------------------------------------------------------------------------------
/** Eine Seite eines Flügels, breit um x = 0. bogen, achsen, klein: x der Bögen, der hohen Fenster und der kleinen unter dem Dach. */
function fluegelseite(b, breit, { bogen, achsen, klein, wo }) {
  const { F, G, lod } = b;
  const { grau, wand, holz, glas } = FARBE;
  nischenwand(b, breit, KAEMPFER, G1, bogen, 2.7, 1.55, 0.7, SOCKEL, false, 'fb');
  const n = lod ? 5 : 10;
  const ring = (x, w, h) => { const [ende, ...rest] = arch(x, w, KAEMPFER, h, n); return [rest, ende]; };
  if (!lod) for (const x of bogen) {
    const [[aussen, a], [innen, i]] = [ring(x, 3.02, 1.71), ring(x, 2.7, 1.55)];
    F.extrude(outward([...aussen, a, i, ...innen.reverse()]), 0, 0.07, grau, { caps: 'f' });
  }
  gesims(b, 0, G1 + 0.62, breit, 0.2);
  for (const [i, x] of achsen.entries()) {
    // hohes Fenster, darüber das runde in seinem geschweiften Rahmen
    F.box(x, 5.35, 0.03, 2, 2.6, 0.12, grau, { skip: 'k', bottom: true });
    F.box(x, 5.2, 0.08, 2.2, 0.16, 0.24, grau, { skip: 'k', bottom: true });
    F.rect(x, 5.5, 0.1, 1.42, 2.3, holz);
    G.rect(x, 5.6, 0.11, 1.26, 2.1, glas, { licht: b.brennt(wo + i, 5) });
    F.rect(x, 5.5, 0.12, 0.13, 2.3, holz);
    F.box(x, 7.95, 0.12, 2.44, 0.16, 0.34, grau, { skip: 'k', bottom: true });
    F.extrude(outward([[-0.86, 0], [0.86, 0], [0.86, 0.35], [0.66, 0.6], [0.66, 1.5], [0.8, 1.56], [0.8, 1.7], [-0.8, 1.7], [-0.8, 1.56], [-0.66, 1.5], [-0.66, 0.6], [-0.86, 0.35]].map(([px, py]) => [x + px, 8.11 + py])), 0, 0.1, grau, { caps: 'f' });
    const rund = r => circle(r, lod ? 8 : 14).map(([px, py]) => [x + px, 8.98 + py]);
    F.extrude(rund(0.52), 0.1, 0.11, wand, FLACH);
    F.extrude(rund(0.44), 0.11, 0.12, holz, FLACH);
    G.extrude(rund(0.36), 0.12, 0.13, glas, { ...FLACH, licht: b.brennt(wo + i, 9) });
    if (lod) continue;
    for (const q of [0.35, 0.68]) F.rect(x, 5.5 + 2.3 * q, 0.13, 1.42, 0.07, holz);
    F.rect(x, 8.6, 0.135, 0.05, 0.76, holz);
    F.rect(x, 8.95, 0.135, 0.76, 0.05, holz);
  }
  gesims(b, 0, FRIES, breit, 0.14);
  for (const x of klein) {
    F.box(x, 12.22, 0.02, 0.9, 1.3, 0.1, grau, { skip: 'k', bottom: true });
    G.rect(x, 12.34, 0.08, 0.58, 1.06, glas, { licht: b.brennt(wo + x, 12) });
    if (!lod) F.rect(x, 12.34, 0.09, 0.06, 1.06, holz);
  }
}
/** Säule unter den Bögen eines Flügels. */
function saeule(b, x, z, farbe, kopf) {
  const { F, lod } = b;
  F.cyl(x, 0.16, z, 0.33, 0.29, KAEMPFER - 0.42, farbe, { seg: lod ? 6 : 10 });
  F.box(x, 0, z, 0.78, 0.18, 0.74, farbe, { skip: 'b' });
  F.box(x, KAEMPFER - 0.26, z, 0.76, 0.27, 0.74, kopf, { bottom: true });
}
/** Flügel, s = -1 links, s = 1 rechts vom Mittelbau: unten eine offene Halle, darüber ein einziger Raum. */
function fluegel(b, s) {
  const { F, lod } = b;
  const { wand, grau, tief, mast, nische: blau, gold, porphyr, weiss } = FARBE;
  const xm = s * (HB + FB / 2);
  const [vorn, hinten] = [FV, FV - FT];
  F.box(xm, G1, (vorn + hinten) / 2, FB, FTRAUFE - G1, FT, wand, { skip: 't', bottom: true });
  F.box(xm, 0, hinten + 0.24, FB - 0.2, G1, 0.4, tief, { skip: 'tb' }); // Rückwand der Halle
  b.at(xm, 0, vorn, 0, () => {
    fluegelseite(b, FB, { bogen: [-1.7, 1.7], achsen: [-1.52, 1.52], klein: [-2.1, 0, 2.05], wo: 20 + 10 * s });
    for (const x of [-3.42, 3.42]) saeule(b, x, -0.36, SOCKEL, blau);
    saeule(b, 0, -0.36, porphyr, gold);
    // zwischen den Bögen: links die blaue Tafel von der Renovierung 1763, rechts ein Wappen
    F.box(0, 3.3, 0.03, 0.5, 0.62, 0.1, s < 0 ? blau : grau, { skip: 'k', bottom: true });
    if (!lod) for (const y of s < 0 ? [3.38, 3.52, 3.66, 3.8] : [3.5]) F.box(0, y, 0.09, s < 0 ? 0.32 : 0.26, s < 0 ? 0.06 : 0.26, 0.03, s < 0 ? gold : weiss, { skip: 'k', bottom: true });
    for (const v of [-1, 1]) if (v === s) eckquader(b, (v * FB) / 2, G1 + 0.65, FTRAUFE - 0.3, v);
  });
  // zur Gasse hin ein Bogen mit Gitter und eine Achse Fenster
  b.at(s * (HB + FB), 0, (vorn + hinten) / 2, (s * Math.PI) / 2, () => {
    fluegelseite(b, FT, { bogen: [0], achsen: [0], klein: [0], wo: 40 + 10 * s });
    F.box(s * (FT / 2 - 0.45), 0, -0.36, 0.86, KAEMPFER + 0.02, 0.7, SOCKEL, { skip: 'tb' });
    for (const y of [0.7, 1.35]) F.box(0, y, -0.4, 3.9, 0.06, 0.05, FARBE.eisen, { bottom: true });
    for (let i = 0; i < (lod ? 5 : 12); i++) F.box(((i + 0.5) / (lod ? 5 : 12) - 0.5) * 3.6, 0, -0.4, 0.05, 1.6, 0.05, FARBE.eisen, { skip: 'b' });
  });
  F.box(xm, FTRAUFE - 0.28, (vorn + hinten) / 2 + 0.02, FB + 0.62, 0.28, FT + 0.66, grau, { bottom: true });
  const [innen, aussen] = [s * (HB - 0.3), s * (HB + FB)];
  mansarde(b, [Math.min(innen, aussen), Math.max(innen, aussen), hinten, vorn], FTRAUFE, 1.8, 1.75, s > 0 ? [0, 2.6] : [2.6, 0]);
  gaube(b, s * 13.1, FTRAUFE + 0.42, FV + 0.32, 60 + s);
  schornstein(b, s * 13.9, FTRAUFE + 2.9, (vorn + hinten) / 2, 2.1);
  F.rod([s * 11.5, FTRAUFE + 2.6, vorn - 1.6], [s * 11.5, 26.2, vorn - 1.6], 0.07, mast, { seg: 5, caps: true });
}

/** Am Ochsenmarkt geht es in Backstein weiter: ein weißes Band mit Taustab, unten breite, oben hohe rote Fenster. */
function backsteinfluegel(b) {
  const { F, G, lod } = b;
  const { weiss, glas, ziegelrot } = FARBE;
  const [x1, br, l, h] = [HB + FB - 0.45, 6.4, 4.7, 9];
  const [z1, xm] = [FV - FT, x1 - br / 2];
  F.box(xm, 0, z1 - l / 2, br, h + 0.2, l, BACKSTEIN, { skip: 'tb' }); // bis unter das Dach
  F.extrude([[x1, h], [x1 - br, h], [xm, h + 4]].map(([x, y]) => [x, y]).reverse(), z1 - l, z1 - l + 0.1, BACKSTEIN, { caps: 'b', sides: false });
  b.dach(() => F.extrude(outward([[x1 + 0.35, h - 0.2], [x1 + 0.35, h + 0.02], [xm, h + 4.2], [x1 - br - 0.35, h + 0.02], [x1 - br - 0.35, h - 0.2], [xm, h + 3.95]]), z1 - l - 0.2, z1 + 0.05, ziegelrot));
  b.at(x1, 0, z1 - l / 2, Math.PI / 2, () => {
    F.box(0, 4.2, 0.02, l, 0.62, 0.06, weiss, { skip: 'k', bottom: true });
    for (const y of [4.12, 4.76]) F.box(0, y, 0.05, l, 0.12, 0.12, ZIEGEL, { skip: 'k', bottom: true });
    for (const [x, y, w, hoch] of [[-1.15, 1.1, 1.5, 2.1], [1.2, 1.1, 1.5, 2.1], [-1.5, 5.4, 0.8, 2.6], [0, 5.4, 0.8, 2.6], [1.5, 5.4, 0.8, 2.6]]) {
      F.box(x, y, 0.02, w, hoch, 0.08, FARBE.rot, { skip: 'k', bottom: true });
      G.rect(x, y + 0.1, 0.07, w - 0.2, hoch - 0.2, glas, { licht: b.brennt(80 + x, y) });
      if (lod) continue;
      F.rect(x, y + 0.1, 0.08, 0.08, hoch - 0.2, weiss);
      for (const q of [0.34, 0.67]) F.rect(x, y + hoch * q, 0.085, w - 0.2, 0.05, weiss);
    }
  });
}

// ---- Der Turm ------------------------------------------------------------------------------------------------------------------
/** Achteck mit der Schlüsselweite 2·a, eine Seite zeigt nach vorn. */
const acht = a => ngon(8, a / Math.cos(Math.PI / 8), Math.PI / 8);
/** Offenes Geschoss von y0 bis y1: acht Bögen auf Pfosten, davor ein Geländer. */
function galerie(b, a, y0, y1, offen, hoch, gelaender) {
  const { F, lod } = b;
  const { turm: dunkel } = FARBE;
  const seite = 2 * a * Math.tan(Math.PI / 8);
  loft(F, [[acht(a), y0 - 0.1], [acht(a), y0]], dunkel, { bottom: true });
  loft(F, [[acht(a - 0.05), y1 - 0.12], [acht(a - 0.05), y1]], dunkel, { bottom: true });
  for (let i = 0; i < 8; i++) {
    const w = (i * Math.PI) / 4;
    b.at(a * Math.sin(w), 0, a * Math.cos(w), w, () => {
      nischenwand(b, seite, y0, y1, [0], offen, hoch, 0.2, dunkel, false, 'fb');
      F.box(0, y0 + gelaender - 0.1, 0.04, seite + 0.06, 0.12, 0.2, dunkel, { bottom: true });
      F.box(0, y0 + 0.02, 0.04, seite + 0.06, 0.12, 0.2, dunkel, { bottom: true });
      const n = lod ? 3 : Math.round(seite / 0.34);
      for (let k = 0; k < n; k++) F.box(((k + 0.5) / n - 0.5) * offen, y0 + 0.14, 0.02, lod ? 0.18 : 0.13, gelaender - 0.24, 0.12, dunkel, { skip: 'tb' });
    });
  }
}
function turm(b) {
  const { F, G, lod } = b;
  const { turm: dunkel, gold, weiss, holz, glas } = FARBE;
  loft(F, [[acht(2.55), 19.6], [acht(2.55), 23.1], [acht(3.05), 23.45], [acht(3), 23.75], [acht(2.72), 24.05]], dunkel, { smooth: 2 });
  F.box(0, 21.9, 2.57, 1.62, 1.06, 0.1, holz, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) G.rect(s * 0.38, 22, 2.63, 0.62, 0.86, glas, { licht: b.brennt(s, 22) });
  galerie(b, 2.6, 24.1, 28.1, 1.42, 3.45, 1.15);
  // das Glockenspiel aus weißem Porzellan hängt in Reihen an einem Gestell
  F.box(0, 25.6, 0, 0.16, 2.45, 0.16, dunkel, { skip: 't', bottom: true });
  for (const y of lod ? [26.4] : [26.95, 26.2]) for (const quer of [0, 1]) {
    F.box(0, y - quer * 0.01, 0, quer ? 0.1 : 3.4, 0.1, quer ? 3.4 : 0.1, dunkel, { bottom: true });
    for (const v of lod ? [-1.3, 1.3] : [-1.5, -0.95, -0.4, 0.4, 0.95, 1.5]) F.frust(quer ? 0 : v, y - 0.34, quer ? v : 0, 0.34, 0.34, 0.18, 0.18, 0.35, weiss, { bottom: true });
  }
  b.dach(() => loft(F, [[acht(3.02), 28.02], [acht(3.05), 28.3], [acht(2.72), 28.5], [acht(2.5), 29.2], [acht(2.05), 29.8], [acht(1.86), 30.1], [acht(1.86), 30.32]], dunkel, { bottom: true }));
  galerie(b, 1.6, 30.36, 33.1, 0.84, 2.35, 0.8);
  b.dach(() => loft(F, [[acht(1.92), 33.02], [acht(1.94), 33.26], [acht(1.68), 33.42], [acht(1.6), 33.95], [acht(1.3), 34.55], [acht(0.82), 34.98], [acht(0.3), 35.2], [acht(0.24), 35.4]], dunkel, { bottom: true }));
  // eiserner Knauf, goldene Kugel und die Fahne
  F.lathe(0, 35.35, 0, [[0.2, 0], [0.52, 0.3], [0.5, 0.62], [0.14, 1.08], [0.1, 1.3]], dunkel, { seg: lod ? 5 : 8 });
  F.ball(0, 36.86, 0, 0.32, gold, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
  F.rod([0, 37.1, 0], [0, 38.9, 0], 0.06, gold, { seg: 4, caps: true });
  F.extrude(outward([[-0.1, 37.72], [-1.05, 37.62], [-0.8, 37.95], [-1.15, 38.3], [-0.1, 38.22]]), -0.03, 0.03, gold, { caps: 'fb' });
  F.box(0, 38.42, 0, 0.62, 0.1, 0.08, gold, { bottom: true });
}

// ---- Der Mittelbau -------------------------------------------------------------------------------------------------------------
function mittelbau(b) {
  const { F, G, lod } = b;
  const { wand, grau, tief, glas, holz, kupfer } = FARBE;
  F.box(0, G1, VORN - T / 2, 2 * HB, TRAUFE - G1, T, wand, { skip: 'tb' });
  F.box(0, 0, VORN - 0.8 - (T - 0.8) / 2, 2 * HB, G1, T - 0.8, tief, { skip: 'tb' });
  b.at(0, 0, VORN, 0, () => {
    nischenwand(b, 2 * HB, 0, G1, ACHSEN, 2.3, 3.2, 0.8, SOCKEL);
    for (const [i, x] of ACHSEN.entries()) {
      if (!lod) F.extrude(outward([...arch(x, 2.6, 2.05, 1.32, 10).slice(1), arch(x, 2.6, 2.05, 1.32, 10)[0], arch(x, 2.3, 2.05, 1.15, 10)[0], ...arch(x, 2.3, 2.05, 1.15, 10).slice(1).reverse()]), 0, 0.08, grau, { caps: 'f' });
      G.rect(x, 0.4, -0.79, 1.5, 2, glas, { licht: true });
      bogenfenster(b, x, G1 + 0.62, 1.86, 1.62, 0.3, 1, i * 3);
      bogenfenster(b, x, G2 + 0.92, 1.9, 3.6, 0.42, 4, i * 3 + 1);
      gesims(b, x, G1 + 0.06, 2.5, 0.2);
      gesims(b, x, G2 + 0.06, 2.72, 0.16);
      if (Math.abs(x) < 4) continue;
      // die Fenster neben dem Balkon, mit gerader Verdachung und Feld darunter
      bogenfenster(b, x, 13.75, 1.95, 2.3, 0.36, 2, i * 3 + 2);
      F.box(x, 16.42, 0.14, 3, 0.18, 0.32, grau, { skip: 'k', bottom: true });
      for (const s of [-1, 1]) F.box(x + s * 1.36, 13.6, 0.03, 0.16, 2.84, 0.1, grau, { skip: 'k', bottom: true });
      F.box(x, 13.5, 0.1, 3, 0.16, 0.26, grau, { skip: 'k', bottom: true });
      F.box(x, 12.95, 0.03, 0.5, 0.42, 0.1, grau, { skip: 'k', bottom: true });
    }
    F.box(0, KAPPE - 0.16, 0.02, 2 * HB - 0.02, 0.2, 0.2, grau, { skip: 'k', bottom: true });
    // Balkon, Tür und Halbsäulen, darüber die Uhr im Giebel
    F.box(0, KAPPE, 0.42, 9.3, 0.22, 0.86, grau, { skip: 'k', bottom: true });
    for (const [x0, x1] of [[-3.98, -0.72], [0.72, 3.98]]) gitter(b, x0, x1, KAPPE + 0.22, 0.78);
    F.box(0, 12.92, 0.03, 1.5, 2.3, 0.12, grau, { skip: 'k' });
    F.rect(0, 12.92, 0.1, 1.06, 2.05, holz);
    for (const x of [-2.66, -1.76, 1.76, 2.66]) {
      F.box(x, 12.92, 0.06, 0.6, 4, 0.2, grau, { skip: 'kb' });
      F.box(x, 16.9, 0.1, 0.78, 0.26, 0.32, grau, { skip: 'k', bottom: true });
    }
    uhr(b, 0, 16.34);
    for (const s of [-1, 1]) { F.box(s * 6.3, TRAUFE - 0.98, 0.02, 6, 0.5, 0.08, grau, { skip: 'k', bottom: true }); eckquader(b, s * HB, FTRAUFE - 0.4, TRAUFE - 0.45, s); }
    if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 11; i++) F.box(s * (3.65 + i * 0.52), TRAUFE - 0.83, 0.07, 0.28, 0.18, 0.05, wand, { skip: 'k', bottom: true });
    F.box(0, TRAUFE - 0.3, -T / 2 + 0.05, 2 * HB + 0.8, 0.3, T + 0.76, grau, { bottom: true });
    mondgiebel(b);
  });
  for (const [i, x] of PFEILER.entries()) pfeiler(b, x, i);
  mansarde(b, [-HB, HB, VORN - T, VORN], TRAUFE, 2.55, 1.9, [4.1, 4.1]);
  for (const s of [-1, 1]) {
    gaube(b, s * 4.85, TRAUFE + 0.72, VORN + 0.2, 70 + s);
    b.at(s * HB, 0, VORN - T / 2, (s * Math.PI) / 2, () => gaube(b, 0, TRAUFE + 0.72, 0.2, 74 + s));
    schornstein(b, s * 5.2, TRAUFE + 3.6, VORN - T / 2, 2.6);
  }
  b.at(0, 0, VORN - T / 2, 0, () => turm(b));
  if (!lod) F.box(0, KAPPE + 0.42, VORN + 0.5, 0.9, 0.05, 0.7, kupfer);
}

export const rathausLueneburg = klinker(quader(bauwerk(35.6, 12, 39, b => {
  b.F.box(0, 0, (FV - FT) / 2, 2 * (HB + FB) + 0.5, 0.07, FT - FV, PFLASTER, { skip: 'b' }); // der Boden der Halle und vor den Pfeilern
  mittelbau(b);
  for (const s of [-1, 1]) fluegel(b, s);
  backsteinfluegel(b);
}), SOCKEL), ZIEGEL, BACKSTEIN);

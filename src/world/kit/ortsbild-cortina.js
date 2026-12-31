// Cortina d’Ampezzo, was man am Corso Italia sieht: die Basilika Santi Filippo e Giacomo mit ihrem grünen Walmdach und rechts daneben der freistehende
// Glockenturm aus hellem Stein mit dem schlanken grünen Helm.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet in Metern, am Schluss kommt der Maßstab dazu. +z zeigt zum Platz.
import { DECKE, FASSADE, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, circle, loft } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { strebe } from './ortsbild-fritzlar.js';
import { beidseits, flach, leiste } from './ortsbild-landsberg.js';

const FARBE = {
  stein: mix(FASSADE.kiesel, FASSADE.weiss, 0.35), block: mix(FASSADE.kiesel, FASSADE.kalk, 0.45), sims: mix(FASSADE.weiss, FASSADE.kiesel, 0.25), feld: mix(FASSADE.kiesel, FASSADE.kalk, 0.6),
  kupfer: mix(DECKE.kupfer, LACK.tuerkis, 0.35), falz: mix(DECKE.kupfer, DECKE.blechgruen, 0.6), tief: mix(DUNKEL, FASSADE.stahl, 0.25), dunkel: mix(FASSADE.stahl, P.ink, 0.4),
  blatt: mix(FASSADE.muschel, STEIN.bruch, 0.35), glocke: mix(LACK.salbei, P.ink, 0.35), putz: mix(PUTZ.land[1], FASSADE.creme, 0.55), kante: mix(FASSADE.creme, FASSADE.sand, 0.5), sockel: mix(STEIN.feldstein, FASSADE.kalk, 0.4), gold: P.gold,
};
const EBEN = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Der Glockenturm ---------------------------------------------------------------------------------------------------------------------------
const T = 4.4; // halbe Breite
const [BLOCK, BAND, SIMS, HELM, SPITZE] = [7.2, 26.4, 39, 47.6, 60]; // Quadersockel, Gesims unter den Glocken, Gesims unter der Brüstung, Fuß und Spitze des Helms
const A = 3.3; // Abstand der acht Laternenwände von der Mitte
const achteck = a => chamfer(2 * a, 2 * a, a * (2 - Math.SQRT2));

/** Zwei schmale Fenster nebeneinander, Fuß bei y. */
function paar(b, y, h) {
  for (const s of [-1, 1]) {
    b.F.box(s * 0.78, y - 0.16, 0.02, 0.86, 0.16, 0.14, FARBE.sims, VORN);
    b.F.rect(s * 0.78, y, 0.014, 0.56, h, FARBE.tief);
  }
}
/** Die Turmuhr: steinernes Blatt im hellen Ring, zwölf Striche und die Zeiger. */
function turmuhr(b, y, r) {
  const { F, lod } = b;
  const seg = lod ? 10 : 20;
  F.extrude(circle(r * 1.2, seg, 0, y), 0, 0.1, FARBE.sims, { caps: 'f', bottom: true, holes: [circle(r, seg, 0, y)] });
  F.extrude(circle(r, seg, 0, y), 0.01, 0.024, FARBE.blatt, EBEN);
  b.at(0, y, 0.018, 0, () => {
    if (!lod) for (let i = 0; i < 12; i++) { const [u, v] = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)]; strebe(b, u * r * 0.68, v * r * 0.68, u * r * 0.9, v * r * 0.9, FARBE.dunkel, 0.1); }
    b.at(0, 0, 0.012, 0, () => strebe(b, 0, 0, -0.5 * r, 0.24 * r, FARBE.dunkel, 0.15));
    b.at(0, 0, 0.024, 0, () => strebe(b, 0, 0, 0.12 * r, 0.74 * r, FARBE.dunkel, 0.12));
  });
}
/** Eine Seite des Turms, vor der Wand ist +z. */
function turmseite(b) {
  const { F, lod } = b;
  const { stein, sims, feld, tief, glocke } = FARBE;
  const n = lod ? 5 : 10;
  // der Schaft: drei hohe Felder unter kleinen Bögen, im mittleren die Fensterpaare
  leiste(b, 0, BLOCK - 0.02, 2 * T + 0.4, 0.34, 0.2, sims);
  for (const s of [-1, 1]) {
    F.box(s * (T - 0.42), BLOCK + 0.3, 0.05, 0.84, BAND - BLOCK - 0.4, 0.18, stein, VORN);
    F.box(s * 1.62, BLOCK + 0.3, 0.04, 0.3, 17.2, 0.14, stein, VORN);
  }
  const bogen = [[-2.62, 1.6], [0, 2.94], [2.62, 1.6]];
  F.extrude([[-T + 0.84, 24.4], [T - 0.84, 24.4], [T - 0.84, 25.9], [-T + 0.84, 25.9]], 0, 0.11, stein, { caps: 'f', bottom: true, holes: lod ? [] : bogen.map(([x, w]) => arch(x, w, 24.41, 0.94, 8)) });
  for (const [x, w] of bogen) F.rect(x, BLOCK + 0.32, 0.025, w, 17.08, feld);
  b.at(0, 0, 0.025, 0, () => { for (const [y, h] of [[8.9, 1.6], [14.4, 1.6], [21.2, 1.8]]) paar(b, y, h); });
  leiste(b, 0, BAND, 2 * T + 0.36, 0.5, 0.2, sims);
  leiste(b, 0, BAND + 0.5, 2 * T + 0.7, 0.36, 0.36, sims);
  // das Glockengeschoss: Eckpfeiler mit kleinen Aufsätzen, die große Öffnung mit Säule und Maßwerk, darüber die Uhr
  for (const s of [-1, 1]) {
    F.box(s * (T - 0.66), BAND + 0.84, 0.08, 1.2, 8.2, 0.28, stein, VORN);
    leiste(b, s * (T - 0.66), BAND + 9, 1.4, 0.3, 0.32, sims);
    F.box(s * (T - 0.56), BAND + 9.28, 0.06, 0.8, 2.2, 0.22, stein, VORN);
    F.frust(s * (T - 0.56), BAND + 11.4, 0.02, 0.8, 0.32, 0.1, 0.1, 0.8, sims, { skip: 'k', bottom: true });
  }
  F.extrude(arch(0, 4.5, 28.4, 6.3, n), 0, 0.14, sims, { caps: 'f', bottom: true, holes: [arch(0, 3.5, 28.42, 5.75, n)] });
  F.extrude(arch(0, 3.52, 28.4, 5.78, n), 0, 0.012, tief, EBEN);
  if (!lod) flach(b, beidseits([[1.1, 0], [0.92, 0.3], [0.62, 1.1], [0.3, 1.5]]), 0, 29.7, 0.024, glocke);
  F.box(0, 28.4, 0.06, 0.24, 3.9, 0.14, stein, VORN);
  if (!lod) {
    for (const s of [-1, 1]) F.extrude(arch(s * 0.86, 1.7, 31.4, 1.7, 8), 0.03, 0.12, stein, { caps: 'f', bottom: true, holes: [arch(s * 0.86, 1.36, 31.41, 1.52, 8)] });
    F.extrude(circle(0.52, 12, 0, 33.4), 0.03, 0.12, stein, { caps: 'f', bottom: true, holes: [circle(0.34, 12, 0, 33.4)] });
  }
  F.box(0, 27.5, 0.05, 4.2, 0.76, 0.2, sims, VORN);
  leiste(b, 0, 28.26, 4.7, 0.18, 0.26, sims);
  turmuhr(b, 36.6, 1.12);
  leiste(b, 0, SIMS - 0.5, 2 * T + 0.3, 0.3, 0.2, sims);
}
function glockenturm(b) {
  const { F, lod } = b;
  const { stein, block, sims, kupfer, falz, tief, gold } = FARBE;
  F.box(0, 0, 0, 2 * T + 0.3, BLOCK, 2 * T + 0.3, block, { skip: 'b' });
  F.box(0, BLOCK, 0, 2 * T, SIMS - BLOCK, 2 * T, stein, { skip: 'tb' });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, T, 0, () => turmseite(b)));
  loft(F, [[chamfer(2 * T + 0.3, 2 * T + 0.3), SIMS - 0.22], [chamfer(2 * T + 0.9, 2 * T + 0.9), SIMS], [chamfer(2 * T + 0.9, 2 * T + 0.9), SIMS + 0.22]], sims, { bottom: true });
  // die Brüstung mit ihren kleinen Säulen
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    F.box(0, SIMS + 1.02, T + 0.16, 2 * T + 0.52, 0.2, 0.3, sims, { bottom: true });
    F.box(T + 0.16, SIMS + 0.2, T + 0.16, 0.5, 1.2, 0.5, sims, { skip: 'b' });
    if (lod) F.box(0, SIMS + 0.2, T + 0.16, 2 * T, 0.84, 0.1, stein, { skip: 'b' });
    else for (let k = 0; k < 13; k++) F.box(-T + 0.56 + k * 0.64, SIMS + 0.2, T + 0.16, 0.24, 0.84, 0.18, stein, { skip: 'tb' });
  });
  // die achteckige Laterne: unten kleine, oben schmale hohe Fenster, über jeder Wand ein kleiner Giebel
  loft(F, [[achteck(A), SIMS + 0.2], [achteck(A), HELM]], stein, { top: false });
  const seite = 2 * A * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4, () => b.at(0, 0, A, 0, () => {
    F.rect(0, 41, 0.014, 0.5, 0.8, tief);
    F.extrude(arch(0, 0.96, 43.5, 2.5, lod ? 4 : 6), 0, 0.07, sims, { caps: 'f', bottom: true, holes: [arch(0, 0.56, 43.52, 2.28, lod ? 4 : 6)] });
    F.extrude(arch(0, 0.58, 43.5, 2.3, lod ? 4 : 6), 0, 0.012, tief, EBEN);
    leiste(b, 0, 42.5, seite + 0.12, 0.22, 0.14, sims);
    F.extrude([[-seite / 2, HELM - 0.7], [seite / 2, HELM - 0.7], [seite / 2, HELM - 0.1], [0, HELM + 1.15], [-seite / 2, HELM - 0.1]], -0.3, 0.12, stein, { caps: 'f', bottom: true });
    b.dach(() => { for (const s of [-1, 1]) F.rod([(s * seite) / 2 + s * 0.06, HELM - 0.08, 0.06], [0, HELM + 1.24, 0.06], 0.09, falz, { seg: 4 }); });
  }));
  // der Helm aus grünem Kupfer, seine Grate, die goldene Kugel und das Kreuz
  b.dach(() => loft(F, [[achteck(A + 0.05), HELM - 0.06], [achteck(0.24), SPITZE]], kupfer));
  if (!lod) b.dach(() => { const e = 1 / Math.cos(Math.PI / 8); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; F.rod([Math.sin(a) * e * (A + 0.05), HELM - 0.04, Math.cos(a) * e * (A + 0.05)], [Math.sin(a) * 0.26, SPITZE, Math.cos(a) * 0.26], 0.07, falz, { seg: 3 }); } });
  b.dach(() => F.ball(0, SPITZE + 0.8, 0, 0.72, gold, { ws: lod ? 6 : 12, hs: lod ? 4 : 8 }));
  F.box(0, SPITZE + 1.4, 0, 0.16, 4.2, 0.16, FARBE.dunkel, { skip: 'b' });
  F.box(0, SPITZE + 3.7, 0, 2, 0.16, 0.15, FARBE.dunkel, { bottom: true });
}

// ---- Die Basilika ------------------------------------------------------------------------------------------------------------------------------
const [KB, KT, KTR, KFI] = [6.3, 27, 15.2, 24]; // halbe Breite, Tiefe, Traufe, First
function basilika(b) {
  const { F, lod } = b;
  const { putz, kante, sockel, kupfer, falz, tief, dunkel, gold } = FARBE;
  F.box(0, 0, -KT / 2, 2 * KB, KTR - 0.06, KT, putz, { skip: 'tb' });
  F.box(0, 0, -KT / 2 + 0.04, 2 * KB + 0.16, 1.1, KT + 0.08, sockel, { skip: 'b' });
  for (const s of [-1, 1]) F.rect(s * (KB - 0.3), 1.1, 0.012, 0.6, KTR - 1.9, kante);
  loft(F, [[chamfer(2 * KB + 0.1, KT + 0.1, 0, 0, -KT / 2), KTR - 0.8], [chamfer(2 * KB + 0.7, KT + 0.7, 0, 0, -KT / 2), KTR - 0.2], [chamfer(2 * KB + 0.7, KT + 0.7, 0, 0, -KT / 2), KTR]], kante, { bottom: true, top: false });
  // das Walmdach: vorn die dreieckige Fläche, nach hinten läuft der First waagerecht weiter
  const [e, y, zf] = [KB + 0.6, KTR - 0.02, -6.2];
  const [l, r, L, R, o, O] = [[-e, y, 0.6], [e, y, 0.6], [-e, y, -KT], [e, y, -KT], [0, KFI, zf], [0, KFI, -KT]];
  b.dach(() => { F.tri(l, r, o, kupfer); F.quad(r, R, O, o, kupfer); F.quad(L, l, o, O, kupfer); });
  F.box(0, KTR - 0.1, -KT / 2 + 0.3, 2 * e, 0.06, KT + 0.6, kante, { bottom: true, skip: 't' }); // die Untersicht des Dachs
  b.at(0, 0, -KT, Math.PI, () => F.poly([[-KB, KTR - 0.1, 0], [KB, KTR - 0.1, 0], [0, KFI - 0.75, 0]], putz));
  for (const s of [-1, 1]) F.box(s * e, KTR - 0.16, -KT / 2 + 0.3, 0.14, 0.18, KT + 0.6, dunkel, { bottom: true });
  F.box(0, KTR - 0.16, 0.62, 2 * e, 0.18, 0.14, dunkel, { bottom: true });
  const auf = (u, v, t) => u.map((k, i) => k + (v[i] - k) * t);
  const naht = (p, q, dick) => F.rod([p[0], p[1] + 0.03, p[2]], [q[0], q[1] + 0.03, q[2]], dick, falz, { seg: 3 });
  b.dach(() => {
    naht(l, o, 0.09); naht(r, o, 0.09); naht(o, O, 0.09);
    if (lod) return;
    for (let i = 1; i < 10; i++) { const t = i / 10; const h = 1 - Math.abs(2 * t - 1); naht(auf(l, r, t), [auf(l, r, t)[0], y + (KFI - y) * h, 0.6 + (zf - 0.6) * h], 0.045); }
    for (let i = 1; i < 17; i++) { const z = 0.6 - (i * (KT + 0.6)) / 17; const h = Math.min(1, (0.6 - z) / (0.6 - zf)); naht([e, y, z], [e * (1 - h), y + (KFI - y) * h, z], 0.045); }
  });
  // die kleine Gaube in der Mitte, oben die goldene Kugel
  const gy = 18.6;
  const gz = 0.6 + ((zf - 0.6) * (gy - y)) / (KFI - y);
  F.box(0, gy - 0.2, gz - 0.5, 1.3, 1.1, 1.5, dunkel, { skip: 'tb' });
  F.rect(0, gy + 0.12, gz + 0.262, 0.9, 0.66, tief);
  b.dach(() => F.frust(0, gy + 0.88, gz - 0.7, 1.7, 2.1, 0.3, 1.9, 0.5, kupfer, { bottom: true }));
  F.rod([0, KFI - 0.1, zf], [0, KFI + 1.3, zf], 0.07, dunkel, { seg: 4 });
  b.dach(() => F.ball(0, KFI + 1.3, zf, 0.3, gold, { ws: 8, hs: 5 }));
  // rechts sieht man an der langen Seite hohe Fenster hinter dem Turm
  if (!lod) b.at(KB, 0, 0, Math.PI / 2, () => { for (const x of [9, 16, 23]) flach(b, arch(0, 1.5, 0, 4.6, 8), x, 7.6, 0.02, tief); });
}

const S = 0.62;
export const basilikaCortina = quader(bauwerk(21, 18.2, 41, b => {
  platzpflaster(b.F, -10.4, 10.4, 0, -18);
  b.xf([-4.6, 0, -1.4], [0, 0, 0], S, () => basilika(b));
  b.xf([5.6, 0, -T * S - 0.3], [0, 0, 0], S, () => glockenturm(b));
}), FARBE.block);

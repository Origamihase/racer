// Funchal, die Praça do Município mit dem Chafariz: links die Igreja do Colégio, die Kirche der Jesuiten, rechts das Rathaus mit
// seinem Turm. Die weißen Wände sind mit dunklem Basalt der Insel eingefasst.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, beide Fassaden stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { figur } from './ortsbild-muenster.js';

const FARBE = {
  rueck: mix(FASSADE.schieferhell, FASSADE.kiesel, 0.35), // Rückwände, eigener Ton: So merkt die Prüfung, wenn vorn eine Wand fehlt
  weiss: mix(PUTZ.weiss[0], FASSADE.frost, 0.3), creme: mix(PUTZ.weiss[0], FASSADE.creme, 0.6),
  stein: mix(mix(FASSADE.schiefer, FASSADE.anthrazit, 0.35), HOLZ.schwarz, 0.3), sims: mix(mix(FASSADE.schiefer, FASSADE.stahl, 0.45), HOLZ.schwarz, 0.36), rahmen: mix(mix(FASSADE.schiefer, FASSADE.anthrazit, 0.4), HOLZ.schwarz, 0.22), // Basalt an der Kirche: Mauer, Simse, Rahmen
  basalt: mix(mix(HOLZ.schwarz, FASSADE.stahl, 0.42), FASSADE.schiefer, 0.16), dunkel: mix(mix(HOLZ.schwarz, P.ink, 0.35), FASSADE.stahl, 0.28), gewaende: mix(mix(HOLZ.schwarz, FASSADE.stahl, 0.45), FASSADE.schiefer, 0.24), // Basalt am Rathaus
  terrasse: mix(STEIN.bruch, HOLZ.schwarz, 0.36), boden: mix(STEIN.bruch, STEIN.granit, 0.4),
  laden: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.55), tuer: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.82), fuellung: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.68), sprosse: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.4),
  figur: mix(FASSADE.creme, FASSADE.kiesel, 0.25), wappen: FASSADE.travertin, feld: mix(FASSADE.creme, STEIN.kalk, 0.3), krone: mix(FASSADE.travertin, FASSADE.rosenstein, 0.55),
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tief: mix(DUNKEL, P.ink, 0.5), holz: mix(FASSADE.weiss, FASSADE.frost, 0.4), facher: mix(LACK.himmel, FASSADE.kiesel, 0.6), gitter: mix(P.darkMetal, LACK.tanne, 0.25), lampe: mix(FASSADE.nussbaum, LACK.weinrot, 0.35),
  ziegel: mix(DECKE.terra, DECKE.braun, 0.22), trauf: mix(DECKE.moench, FASSADE.kiesel, 0.45), pflaster: mix(DECKE.braun, STEIN.bruch, 0.3),
};
const S = 0.65;
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const [KIRCHE, RATHAUS] = [-24.15, 12.45]; // Mitte der Kirche und des Rathauses
// so weit stehen Kirche und Rathaus zurück: Vor Terrasse und Balkon stehen im Dezember die Buden vom Weihnachtsmarkt
const [KIRCHE_Z, RATHAUS_Z] = [-3.5, -0.5];

// ---- Die Kirche -------------------------------------------------------------------------------------------------------------------------
const KB = 11; // halbe Breite
const T = 2.3; // so hoch liegt sie über dem Platz
const [EBENE1, EBENE2, EBENE3] = [6.6, 13.03, 16.72]; // Unterkanten der drei Gesimse
const [KT, TT] = [-26.4, -4.9]; // Rückwand der Kirche und der beiden Eckblöcke
const [SCHIFF, KTRAUFE, KFIRST] = [7.35, 17.25, 21.75]; // halbe Breite des Mittelschiffs, sein Dach
/** Gesims in der Wandebene von x0 bis x1: ein Fries aus Stein, darüber die vorstehende Platte. */
function gesims(b, x0, x1, y, fries, platte, vor = 0.42) {
  const { F } = b;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y, 0.05, l, fries, 0.18, FARBE.sims, { ...VORN, skip: 'kt' });
  F.box(m, y + fries, vor / 2 - 0.02, l + 0.5, platte, vor + 0.04, FARBE.sims, VORN);
  if (!b.lod) F.box(m, y + fries - 0.14, vor * 0.3, l + 0.24, 0.16, vor * 0.6, FARBE.rahmen, { skip: 'kt', bottom: true });
}
/** Hohes Rechteckfenster im Rahmen aus Basalt: rot verschlossen wie in den Eckblöcken oder verglast mit roten Sprossen. */
function kfenster(b, x, y, w, h, zu, o = {}) {
  const { F, G, lod } = b;
  const { rahmen, laden, fuellung, sprosse, glas, sims } = FARBE;
  const [r, unten] = [0.34, o.unten ?? 0];
  F.box(x, y - unten, 0.03, w + 2 * r, h + unten + 0.34, 0.12, rahmen, VORN);
  if (o.bank) F.box(x, y - 0.42, 0.12, w + 1.18, 0.2, 0.34, sims, VORN);
  if (zu) {
    F.rect(x, y, 0.1, w, h, laden);
    if (!lod) { F.rect(x, y, 0.112, 0.05, h, FARBE.tuer); for (const s of [-1, 1]) for (const [q, l] of [[0.08, 0.3], [0.44, 0.24], [0.74, 0.2]]) F.rect(x + s * w * 0.25, y + h * q, 0.112, w * 0.32, h * l, fuellung); }
    return;
  }
  G.rect(x, y, 0.1, w, h, glas, { licht: b.brennt(x, y) });
  F.rect(x, y, 0.114, 0.09, h, sprosse);
  if (!lod) { for (const s of [-1, 1]) F.rect(x + s * w * 0.27, y, 0.114, 0.045, h, sprosse); for (let i = 1; i < 5; i++) F.rect(x, y + (h * i) / 5, 0.114, w, 0.045, sprosse); }
}
/** Nische mit einer hellen Figur, breit w im Rahmen, von y bis y + h. */
function nische(b, x, y, w, h) {
  const { F, lod } = b;
  F.box(x, y, 0.04, w, h, 0.16, FARBE.rahmen, VORN);
  F.box(x, y + h, 0.09, w + 0.2, 0.16, 0.28, FARBE.sims, VORN);
  F.extrude(arch(x, w * 0.62, y + 0.24, h - 0.62, lod ? 5 : 10), 0.12, 0.132, FARBE.tief, FLACH);
  F.box(x, y + 0.24, 0.24, w * 0.5, 0.2, 0.3, FARBE.figur, VORN);
  figur(b, x, y + 0.44, 0.3, h - 1.02, FARBE.figur);
}
/** Säule auf ihrem Sockel vor der Wand. */
function saeule(b, x, r, y0, y1, breit) {
  const { F, lod } = b;
  F.box(x, -0.02, 0.3, breit, y0 + 0.02, 0.62, FARBE.stein, { skip: 'kb' });
  if (!lod) F.box(x, y0 - 0.14, 0.31, breit + 0.12, 0.14, 0.72, FARBE.sims, VORN);
  F.cyl(x, y0, 0.32, r, r * 0.88, y1 - y0, FARBE.rahmen, { seg: lod ? 6 : 12, top: false });
  F.box(x, y1 - 0.2, 0.3, 2.5 * r, 0.2, 0.62, FARBE.sims, VORN);
}
/** Tür mit ihren Kassetten, w breit und h hoch; bogen: oben rund. */
function tuer(b, x, w, h, bogen) {
  const { F, lod } = b;
  if (bogen) F.extrude(arch(x, w, 0, h, lod ? 8 : 16), 0.06, 0.075, FARBE.tuer, FLACH);
  else F.rect(x, 0, 0.075, w, h, FARBE.tuer);
  if (lod) return;
  const [n, m] = bogen ? [4, 6] : [4, 5];
  const hh = bogen ? h - w / 2 : h;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) F.rect(x + ((i + 0.5) / n - 0.5) * w, 0.12 + (j * hh) / m, 0.09, w / n - 0.16, hh / m - 0.2, FARBE.fuellung);
  F.rect(x, 0, 0.1, 0.05, h - 0.1, FARBE.tief);
}
function portale(b) {
  const { F, lod } = b;
  const { rahmen, sims, stein, weiss } = FARBE;
  // links und rechts: gerade Tür zwischen zwei Säulen, darüber ein dreieckiger Giebel
  for (const s of [-1, 1]) {
    const x = s * 4.44;
    F.box(x, -0.02, 0.02, 2.5, 3.98, 0.06, rahmen, { skip: 'kb' });
    b.at(0, 0, 0, 0, () => tuer(b, x, 1.8, 3.5));
    for (const q of [-1.44, 1.44]) saeule(b, x + q, 0.18, 1.15, 4, 0.7);
    F.box(x, 3.98, 0.28, 3.3, 0.5, 0.6, stein, VORN);
    F.box(x, 4.46, 0.34, 3.7, 0.2, 0.78, sims, VORN);
    F.extrude([[x - 1.85, 4.66], [x + 1.85, 4.66], [x, 5.84]], 0, 0.62, sims, { caps: 'f', bottom: true });
    F.extrude([[x - 1.35, 4.78], [x + 1.35, 4.78], [x, 5.6]], 0.62, 0.635, rahmen, FLACH);
  }
  // in der Mitte: das hohe Tor unter dem Bogen, der runde Giebel ist oben offen und trägt eine Rosette
  F.extrude([[-1.62, -0.02], [1.62, -0.02], [1.62, 5.42], [-1.62, 5.42]], 0, 0.1, rahmen, { caps: 'f', holes: [arch(0, 2.44, -0.019, 5, lod ? 8 : 16)] });
  F.extrude(arch(0, 2.95, 3.4, 1.86, lod ? 8 : 16), 0.1, 0.16, stein, { caps: 'f', holes: [arch(0, 2.44, 3.401, 1.6, lod ? 8 : 16)] });
  tuer(b, 0, 2.44, 5, true);
  for (const s of [-1, 1]) saeule(b, s * 1.8, 0.24, 1.42, 5.4, 0.82);
  F.box(0, 5.4, 0.3, 4.2, 0.42, 0.66, stein, VORN);
  F.box(0, 5.82, 0.38, 4.66, 0.17, 0.86, sims, VORN);
  const n = lod ? 4 : 8;
  const bogen = (r, x0, x1) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, 5.99 + r * 1.06 * Math.sqrt(Math.max(0, 1 - (x / (2.33 * r + 0.001)) ** 2))]; });
  for (const s of [-1, 1]) {
    const aussen = bogen(1, s * 2.33, s * 0.5);
    F.extrude(outward([...aussen, [s * 0.62, 6.62], ...bogen(0.72, s * 0.7, s * 1.66).slice(1)]), 0, 0.62, sims, { caps: 'f', bottom: true });
    F.extrude(outward([[s * 1.6, 6], [s * 0.5, 6], [s * 0.62, 6.6], ...bogen(0.72, s * 0.7, s * 1.6).slice(1, -1)]), 0, 0.3, rahmen, { caps: 'f' });
  }
  F.extrude(circle(0.46, lod ? 8 : 16).map(([p, q]) => [p, q + 6.5]), 0, 0.42, stein, { caps: 'f' });
  if (!lod) F.extrude(circle(0.3, 12).map(([p, q]) => [p, q + 6.5]), 0.42, 0.45, sims, { caps: 'f' });
  // Über dem Tor ein Fenster unter rundem Giebel und das helle Relief in seinem ovalen Kranz
  F.extrude([[-1.58, 7.15], [1.58, 7.15], [1.58, 11.55], [-1.58, 11.55]], 0, 0.12, rahmen, { caps: 'f', holes: [[[-1.06, 7.42], [1.06, 7.42], [1.06, 9.2], [-1.06, 9.2]]] });
  F.rect(0, 7.42, 0.02, 2.12, 1.78, weiss);
  for (const s of [-1, 1]) { F.box(s * 1.36, 7.15, 0.16, 0.4, 4.1, 0.16, stein, { skip: 'kb' }); F.box(s * 1.36, 10.95, 0.2, 0.56, 0.22, 0.3, sims, VORN); }
  b.at(0, 0, 0.1, 0, () => { b.G.rect(0, 9.7, 0.03, 2.16, 1.12, FARBE.glas, { licht: b.brennt(3, 3) }); F.rect(0, 9.7, 0.045, 0.09, 1.12, FARBE.sprosse); if (!lod) { for (const q of [-0.81, -0.54, -0.27, 0.27, 0.54, 0.81]) F.rect(q, 9.7, 0.045, 0.045, 1.12, FARBE.sprosse); for (const q of [0.28, 0.56, 0.84]) F.rect(0, 9.7 + q, 0.045, 2.16, 0.045, FARBE.sprosse); } });
  F.box(0, 11.5, 0.24, 3.85, 0.2, 0.56, sims, VORN);
  const rund = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * 1.92, 11.7 + Math.sin(a) * 1.02]; });
  F.extrude(rund, 0, 0.46, sims, { caps: 'f' });
  F.extrude(rund.map(([p, q]) => [p * 0.78, 11.7 + (q - 11.7) * 0.74]), 0.46, 0.475, rahmen, FLACH);
  const oval = (r, z, z1, farbe) => F.extrude(circle(r, lod ? 10 : 20).map(([p, q]) => [p, 8.3 + q * 0.7]), z, z1, farbe, { caps: 'f' });
  oval(0.96, 0.02, 0.12, FARBE.wappen);
  oval(0.68, 0.12, 0.14, FARBE.feld);
  if (!lod) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; F.box(Math.cos(a) * 0.9, 8.22 + Math.sin(a) * 0.62, 0.12, 0.24, 0.16, 0.16, FARBE.wappen, VORN); }
}
/** Das große helle Wappen mit der Krone im Giebel. */
function kirchenwappen(b) {
  const { F, lod } = b;
  const { wappen, feld, krone, rahmen, sims } = FARBE;
  const flach = (pts, z0, z1, farbe) => F.extrude(outward(pts), z0, z1, farbe, { caps: 'f' });
  // die dunkle Einfassung: unten gerade, oben bis unter die Schräge des Giebels
  for (const s of [-1, 1]) F.extrude(outward([[s * 1.42, 16.72], [s * 1.63, 16.72], [s * 1.63, 20.32], [s * 1.42, 20.45]]), 0, 0.1, rahmen, { caps: 'f' });
  F.box(0, 16.72, 0.05, 3.26, 0.2, 0.14, sims, VORN);
  for (const s of [-1, 1]) flach([[s * 0.5, 17.15], [s * 1.02, 17], [s * 1.18, 17.5], [s * 1.34, 18.1], [s * 1.32, 18.75], [s * 0.98, 19.05], [s * 0.72, 18.85], [s * 0.56, 18.1]], 0, 0.16, wappen);
  flach([[-0.55, 18.45], [0.55, 18.45], [0.55, 17.7], [0.34, 17.3], [0, 17.08], [-0.34, 17.3], [-0.55, 17.7]], 0, 0.24, feld);
  flach([[-0.72, 18.72], [0.72, 18.72], [0.84, 19.25], [0.5, 19.62], [0, 19.72], [-0.5, 19.62], [-0.84, 19.25]], 0, 0.3, krone);
  F.box(0, 18.6, 0.17, 1.4, 0.18, 0.34, wappen, VORN);
  F.box(0, 19.7, 0.1, 0.14, 0.46, 0.14, wappen, { skip: 'kb' });
  if (lod) return;
  for (const [p, q] of [[-0.24, 18.05], [0, 18.05], [0.24, 18.05], [0, 17.68], [-0.16, 17.42], [0.16, 17.42]]) F.box(p, q, 0.26, 0.13, 0.18, 0.06, wappen, VORN);
  for (const s of [-1, 1]) for (const [p, q] of [[0.92, 17.35], [1.1, 17.8], [1.12, 18.3], [0.98, 18.7]]) F.box(s * p, q, 0.18, 0.2, 0.14, 0.08, krone, VORN);
}
/** Einer der beiden Eckblöcke oben: Brüstung aus Balustern, an den Ecken spitze Steine. */
function altan(b, s) {
  const { F, lod } = b;
  const { sims, stein, pflaster } = FARBE;
  const [x0, x1] = [6.3, KB + 0.05];
  const [m, y] = [(s * (x0 + x1)) / 2, 17.5];
  b.dach(() => F.box(m, y - 0.12, TT / 2 + 0.2, x1 - x0 + 0.3, 0.14, -TT + 0.5, pflaster, { skip: 'b' }));
  const seite = (l, n) => {
    F.box(0, y + 0.02, 0, l, 0.16, 0.24, sims, { skip: 'b' });
    F.box(0, y + 0.76, 0, l, 0.15, 0.28, sims, { bottom: true });
    if (lod) return void F.box(0, y + 0.18, 0, l, 0.58, 0.08, sims, { skip: 'tb' });
    for (let i = 0; i < n; i++) F.box(((i + 0.5) / n - 0.5) * l, y + 0.18, 0, 0.14, 0.58, 0.14, stein, { skip: 'tb' });
  };
  b.at(m, 0, 0.1, 0, () => seite(x1 - x0, 12));
  b.at(s * (x1 - 0.1), 0, TT / 2 + 0.1, Math.PI / 2, () => seite(-TT - 0.1, 12));
  b.at(m, 0, TT + 0.1, 0, () => seite(x1 - x0, 12));
  for (const [px, pz, gross] of [[x0 + 0.15, 0.1, 1], [x1 - 0.1, 0.1, 1], [m * s, 0.1, 0], [x1 - 0.1, TT + 0.1, 1], [x0 + 0.15, TT + 0.1, 1]]) {
    F.box(s * px, y, pz, 0.34, 1.02, 0.36, stein, { skip: 'b' });
    F.box(s * px, y + 1.02, pz, 0.46, 0.12, 0.48, sims, { bottom: true });
    if (gross) b.dach(() => F.lathe(s * px, y + 1.14, pz, lod ? [[0.2, 0], [0, 1]] : [[0.13, 0], [0.2, 0.14], [0.17, 0.36], [0, 1.02]], FARBE.rahmen, { seg: lod ? 4 : 8 }));
    else F.ball(s * px, y + 1.24, pz, 0.13, FARBE.rahmen, { ws: 6, hs: 4 });
  }
}
function jesuitenkirche(b) {
  const { F, lod } = b;
  const { weiss, stein, sims, rahmen, rueck, ziegel, figur: hell } = FARBE;
  const k = (22.07 - 17.5) / 7.4; // Neigung des Giebels
  // Vorderwand, die Seiten der Eckblöcke, die Seitenschiffe mit ihrem Umgang und die Rückwand
  F.poly([[-KB, -T, 0], [KB, -T, 0], [KB, 17.2, 0], [7.2, 17.2, 0], [0, 21.62, 0], [-7.2, 17.2, 0], [-KB, 17.2, 0]], weiss);
  for (const s of [-1, 1]) {
    b.at(s * KB, 0, TT / 2, (s * Math.PI) / 2, () => { F.rect(0, -T, 0, -TT, 17.2 + T, weiss); });
    for (const [z, l] of [[-0.4, 1.005], [TT + 0.45, 0.9]]) b.at(s * KB, 0, z, (s * Math.PI) / 2, () => F.box(0, -T, 0.05, l, 17 + T, 0.12, stein, { skip: 'kbt' }));
    b.at(s * KB, 0, (TT + KT) / 2, (s * Math.PI) / 2, () => { F.rect(0, -T, 0, TT - KT, 15.9 + T, weiss); F.box(0, 15.9, -0.1, TT - KT, 0.35, 0.5, stein, { bottom: true }); });
    b.at((s * (KB + 6.3)) / 2, 0, TT, Math.PI, () => F.rect(0, 14.7, 0, KB - 6.3, 2.5, weiss));
    b.dach(() => F.box((s * (KB + SCHIFF)) / 2, 14.7, (TT + KT) / 2, KB - SCHIFF, 0.12, TT - KT, FARBE.pflaster, { skip: 'klrb' }));
    b.at(s * SCHIFF, 0, (TT + KT) / 2 + 2, (s * Math.PI) / 2, () => F.rect(0, 14.7, 0, TT - KT + 4, KTRAUFE - 14.7 - 0.05, weiss));
    // das Ziegeldach, an der Traufe eine helle Kante
    const q = [[s * (SCHIFF + 0.3), KTRAUFE - 0.05, -0.75], [s * (SCHIFF + 0.3), KTRAUFE - 0.05, KT - 0.3], [0, KFIRST, KT - 0.3], [0, KFIRST, -0.75]];
    b.dach(() => F.quad(...(s > 0 ? q : q.reverse()), ziegel));
    F.box(s * (SCHIFF + 0.17), KTRAUFE - 0.2, (KT + TT) / 2 - 0.1, 0.34, 0.12, TT - KT, FARBE.trauf, { bottom: true });
  }
  b.at(0, 0, KT, Math.PI, () => F.poly([[-KB, -T, 0], [KB, -T, 0], [KB, 15.9, 0], [SCHIFF, 15.9, 0], [SCHIFF, KTRAUFE - 0.1, 0], [0, KFIRST - 0.1, 0], [-SCHIFF, KTRAUFE - 0.1, 0], [-SCHIFF, 15.9, 0], [-KB, 15.9, 0]], rueck));
  // Pfeiler aus Basalt teilen die Front in die Mitte und zwei schmale Felder, unten läuft ein Sockel durch
  for (const s of [-1, 1]) for (const x of [10.55, 6.88]) for (const [y0, y1, z] of [[-0.02, EBENE1, 0.14], [7.15, EBENE2, 0.12], [13.96, EBENE3, 0.1]]) F.box(s * x, y0, z / 2, 0.9, y1 - y0, z + 0.02, stein, { skip: 'kbt' });
  for (const [x, w] of [[-8.71, 2.76], [8.71, 2.76], [-6.32, 0.24], [6.32, 0.24], [-2.4, 0.4], [2.4, 0.4]]) F.box(x, -0.02, 0.04, w, 0.98, 0.1, stein, { skip: 'kb' });
  gesims(b, -KB, KB, EBENE1, 0.36, 0.2, 0.4);
  gesims(b, -KB, KB, EBENE2, 0.45, 0.48, 0.5);
  for (const s of [-1, 1]) {
    gesims(b, s > 0 ? 6.3 : -KB, s > 0 ? KB : -6.3, EBENE3, 0.28, 0.5, 0.5);
    b.at(s * KB, 0, TT / 2, (s * Math.PI) / 2, () => { gesims(b, TT / 2 + 0.02, -TT / 2 - 0.02, EBENE3, 0.28, 0.5, 0.5); if (!lod) for (const [y, h] of [[EBENE1 + 0.36, 0.2], [EBENE2 + 0.45, 0.48]]) F.box(0, y, 0.1, -TT - 0.04, h, 0.3, sims, VORN); });
    // der Giebel: eine kräftige Schräge aus Stein mit einem Fries darunter
    const schraeg = (d0, d1) => outward([[s * 7.62, 17.5 - 0.22 * k - d1 + 0.22 * k], [s * 7.62, 17.36 - d0], [0, 22.07 - d0], [0, 22.07 - d1]]);
    F.extrude(schraeg(0, 0.52), -0.9, 0.46, sims, { caps: 'fb' });
    F.extrude(outward([[s * 6.9, 17.2], [s * 6.9, 17.42], [0, 21.6], [0, 21.12], [s * 6.3, 17.2]]), 0, 0.12, rahmen, { caps: 'f' });
    altan(b, s);
    // die Felder an den Seiten: unten ein Heiliger in der Nische, darüber drei rote Läden übereinander
    b.at(s * 8.71, 0, 0, 0, () => {
      nische(b, 0, 3.72, 1.66, 2.5);
      F.box(0, 3.55, 0.03, 2.74, 0.17, 0.12, rahmen, VORN);
      kfenster(b, 0, 7.45, 1.3, 2.28, true, { unten: 0.3 });
      kfenster(b, 0, 10.62, 1.3, 2.18, true, { bank: true, unten: 0.4 });
      kfenster(b, 0, 14.1, 1.26, 2.24, true, { unten: 0.14 });
    });
    kfenster(b, s * 3.92, 7.45, 1.36, 2.26, false, { unten: 0.3 });
    kfenster(b, s * 3.92, 10.62, 1.36, 2.2, false, { bank: true, unten: 0.4 });
    nische(b, s * 3.67, 14, 1.58, 2.66);
  }
  kfenster(b, 0, 14.1, 1.26, 2.28, false, { unten: 0.14 });
  portale(b);
  kirchenwappen(b);
  // auf dem First das helle Kreuz
  F.box(0, 21.95, -0.22, 0.9, 0.3, 0.7, hell, { skip: 'b' });
  F.box(0, 22.25, -0.22, 0.42, 0.24, 0.42, hell, { skip: 'b' });
  F.box(0, 22.45, -0.22, 0.27, 2.35, 0.27, hell, { skip: 'b' });
  F.box(0, 23.9, -0.22, 1.34, 0.32, 0.25, hell, { bottom: true });
}
/** Die Terrasse vor der Kirche mit ihrem Geländer, rechts führt eine Treppe hinunter. */
function terrasse(b) {
  const { F, lod } = b;
  const { terrasse: mauer, boden, sims, gitter } = FARBE;
  const [x0, x1, z] = [-KB - 0.2, KB + 0.3, 3.75];
  F.box((x0 + x1) / 2, 0, z / 2 - 0.05, x1 - x0, T - 0.16, z - 0.1, mauer, { skip: 'kbt' });
  F.box((x0 + x1) / 2, T - 0.16, z / 2, x1 - x0 + 0.1, 0.16, z, sims, { skip: 'kt', bottom: true });
  F.quad([x0 - 0.05, T, z], [x1 + 0.05, T, z], [x1 + 0.05, T, -0.05], [x0 - 0.05, T, -0.05], boden);
  // vor den Türen zwei niedrige Stufen
  F.box(0, T - 0.02, 0.75, 13.4, 0.13, 1.4, boden, { skip: 'kb' });
  const n = 8;
  for (let i = 1; i < n; i++) F.box(x1 + 0.05 + (i - 0.5) * 0.33, 0, 2.55, 0.33, T - (T * i) / n - 0.012, 2.2, i % 2 ? mauer : boden, { skip: 'lkb' });
  b.at(x1 + 1.2, 0, 1.45, Math.PI, () => F.rect(0, 0, 0, 2.3, 0.05, mauer));
  const zaun = (a, e, h) => {
    const l = Math.hypot(e[0] - a[0], e[2] - a[2]);
    for (const q of [0.12, h]) F.rod([a[0], a[1] + q, a[2]], [e[0], e[1] + q, e[2]], 0.035, gitter, { seg: 4, caps: true });
    const m = Math.round(l / (lod ? 1.6 : 0.32));
    for (let i = 0; i <= m; i++) { const p = [0, 1, 2].map(j => a[j] + ((e[j] - a[j]) * i) / m); F.rod(p, [p[0], p[1] + h + (i % 5 ? 0 : 0.08), p[2]], i % 5 ? 0.016 : 0.035, gitter, { seg: lod ? 3 : 4 }); }
  };
  zaun([x0 + 0.1, T, z - 0.14], [x1 - 0.05, T, z - 0.14], 1);
  zaun([x1 + 0.1, T, z - 0.14], [x1 + 2.5, 0.35, z - 0.14], 0.95);
}

// ---- Das Rathaus ------------------------------------------------------------------------------------------------------------------------
const RB = 22.35; // halbe Breite
const [RT, HT] = [-11.4, -27.9]; // Rückwand des vorderen Flügels und der hinteren
const [BALKON, WAND, TRAUFE] = [5.9, 11.22, 12.58]; // Boden des Balkons, Unterkante des Dachgesimses, Dachkante
const TURM = 8.6; // Tiefe des Turms
const NEIGUNG = 0.44;
const VORDACH = 1.02;
const BUCKEL = 2.35; // halbe Breite der Wölbung über der Mitte
const buckel = x => (Math.abs(x) < BUCKEL ? 0.76 * (0.5 + 0.5 * Math.cos((Math.PI * x) / BUCKEL)) ** 0.75 : 0);
const ACHSEN = [4.7, 8.47, 12.24, 16.02, 19.8];
/** Ein Gesims, das um die Ecken läuft und über der Mitte steigt. punkte: [x, z, nx, nz, dy], profil: [Vorsprung, Höhe] von unten nach oben. */
export function simszug(b, punkte, profil, farbe) {
  const ort = ([x, z, nx, nz, dy], [o, y]) => [x + nx * o, y + dy, z + nz * o];
  for (let i = 0; i + 1 < punkte.length; i++) for (let j = 0; j + 1 < profil.length; j++) {
    const [p, q] = [punkte[i], punkte[i + 1]];
    b.F.quad(ort(p, profil[j]), ort(q, profil[j]), ort(q, profil[j + 1]), ort(p, profil[j + 1]), Array.isArray(farbe) ? farbe[j] : farbe);
  }
}
/** Das geschweifte Dächlein über einem Fenster: in der Mitte rund, außen gerade. */
function schweif(b, x, y, w, h) {
  const { F, lod } = b;
  const n = lod ? 4 : 8;
  const linie = d => [[w / 2 - d * 0.4, y], [w / 2 - d * 0.2, y + h * 0.42 - d], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * w * 0.3, y + h * 0.42 - d + Math.sin(a) ** 0.8 * h * 0.58]; }), [-w / 2 + d * 0.2, y + h * 0.42 - d], [-w / 2 + d * 0.4, y]].map(([p, q]) => [x + p, q]);
  F.extrude(outward(linie(0)), 0, 0.42, FARBE.dunkel, { caps: 'f', bottom: true });
}
/** Oberes Fenster: Rahmen aus Basalt, helle Flügel unter einem fächerförmigen Oberlicht, darüber das geschweifte Dächlein. */
function rfenster(b, x) {
  const { F, G, lod } = b;
  const { gewaende, holz, glas, facher, dunkel } = FARBE;
  const n = lod ? 4 : 8;
  F.box(x, BALKON, 0.06, 2.24, 3.8, 0.16, gewaende, { skip: 'kbt' });
  F.box(x, 9.5, 0.06, 2.36, 0.34, 0.18, gewaende, VORN);
  schweif(b, x, 9.78, 3, 0.66);
  F.extrude(flachbogen(x, 1.6, BALKON, 3.55, 0.5, n), 0.14, 0.155, holz, FLACH);
  F.extrude(flachbogen(x, 1.4, 8.72, 0.62, 0.44, n), 0.155, 0.17, facher, FLACH);
  const licht = b.brennt(x, 7);
  for (const s of [-1, 1]) G.rect(x + s * 0.36, 6.95, 0.17, 0.62, 1.68, glas, { licht });
  if (lod) return;
  F.rect(x, BALKON + 0.12, 0.17, 1.3, 0.72, facher);
  for (const s of [-1, 1]) F.rect(x + s * 0.36, 6.95, 0.184, 0.05, 1.68, holz);
  for (const y of [7.35, 7.76, 8.2]) F.rect(x, y, 0.184, 1.34, y > 7.7 && y < 7.8 ? 0.1 : 0.05, holz);
  for (const s of [-1, 1]) F.box(x + s * 1.17, 8.7, 0.08, 0.14, 0.62, 0.2, dunkel, VORN);
}
/** Unteres Fenster: kleiner, mit flachem Bogen in einem breiten Rahmen. */
function kellerfenster(b, x) {
  const { F, G, lod } = b;
  const { gewaende, holz, glas, facher } = FARBE;
  const n = lod ? 4 : 8;
  F.box(x, 2.4, 0.05, 2.28, 2.9, 0.14, gewaende, VORN);
  if (!lod) { F.box(x, 5.3, 0.06, 1.7, 0.18, 0.16, gewaende, { skip: 'k' }); for (const s of [-1, 1]) F.box(x + s * 0.86, 2.24, 0.05, 0.5, 0.18, 0.14, gewaende, VORN); }
  F.extrude(flachbogen(x, 1.6, 2.78, 1.96, 0.46, n), 0.12, 0.135, holz, FLACH);
  F.extrude(flachbogen(x, 1.4, 4.12, 0.52, 0.4, n), 0.135, 0.15, facher, FLACH);
  G.rect(x, 2.86, 0.15, 1.42, 1.18, glas, { licht: b.brennt(x, 2) });
  if (lod) return;
  for (const q of [-0.36, 0, 0.36]) F.rect(x + q, 2.86, 0.164, 0.05, 1.18, holz);
  for (const y of [3.22, 3.6]) F.rect(x, y, 0.164, 1.42, 0.05, holz);
}
/** Geländer aus Eisen von x0 bis x1 in der Ebene z = 0, unten bei y. */
function gelaender(b, x0, x1, y, h = 0.92) {
  const { F, lod } = b;
  const { gitter } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  for (const q of lod ? [h] : [0.08, h * 0.8, h]) F.box(m, y + q - 0.04, 0, l, 0.05, 0.06, gitter, { bottom: true });
  const n = Math.max(2, Math.round(l / (lod ? 1.9 : 0.3)));
  for (let i = 0; i <= n; i++) F.box(x0 + (l * i) / n, y, 0, i % 6 ? 0.026 : 0.05, h - 0.03, i % 6 ? 0.026 : 0.05, gitter, { skip: 'tb' });
}
/** Die Mitte: das Portal mit seinen Pilastern, darüber das große Fenster zwischen Voluten, oben unter der Wölbung das Wappen der Stadt. */
function rathausmitte(b) {
  const { F, G, lod } = b;
  const { gewaende, basalt, dunkel, holz, glas, facher, tief, gitter } = FARBE;
  const n = lod ? 6 : 12;
  const tor = flachbogen(0, 2.42, -0.019, 4.48, 0.95, n);
  F.extrude([[-1.75, -0.02], [1.75, -0.02], [1.75, 5.5], [-1.75, 5.5]], -0.5, 0.12, gewaende, { caps: 'f', holes: [tor] });
  F.rect(0, 0, -0.45, 2.5, 4.5, tief);
  if (!lod) { F.box(0, 3.1, -0.3, 2.42, 0.08, 0.08, gitter, { bottom: true }); for (let i = -4; i <= 4; i++) F.rod([i * 0.12, 3.14, -0.3], [i * 0.28, 4.4 - Math.abs(i) * 0.12, -0.3], 0.025, FARBE.lampe, { seg: 4 }); }
  for (const s of [-1, 1]) {
    F.box(s * 2.1, 0, 0.12, 0.92, 1.06, 0.3, basalt, { skip: 'kb' });
    F.box(s * 2.1, 1.06, 0.13, 1, 0.13, 0.36, dunkel, VORN);
    F.box(s * 2.1, 1.19, 0.1, 0.76, 3.55, 0.26, gewaende, { skip: 'kbt' });
    F.box(s * 2.1, 4.7, 0.13, 0.96, 0.26, 0.36, dunkel, VORN);
    F.box(s * 2.1, 4.96, 0.1, 0.8, 0.5, 0.26, basalt, { skip: 'kbt' });
    if (!lod) { F.box(s * 2.1, 1.4, 0.24, 0.3, 3.1, 0.06, dunkel, VORN); F.extrude(outward([[s * 0.35, 4.55], [s * 1.35, 4.15], [s * 1.55, 3.4], [s * 1.38, 3.35], [s * 1.2, 4], [s * 0.3, 4.72], [s * 0.42, 5.3], [s * 0.16, 5.32], [s * 0.1, 4.6]]), 0.12, 0.22, dunkel, { caps: 'f' }); }
    // die beiden Laternen neben dem Tor
    F.rod([s * 3.1, 2.75, 0.02], [s * 3.1, 3.2, 0.42], 0.04, gitter, { seg: 4 });
    F.rod([s * 3.1, 3.18, 0.42], [s * 3.1, 3.74, 0.42], 0.04, gitter, { seg: 4 });
    F.frust(s * 3.1, 3.72, 0.42, 0.24, 0.24, 0.42, 0.42, 0.58, FARBE.lampe, { bottom: true });
    if (!lod) for (const r of [0, 1, 2, 3]) b.at(s * 3.1, 0, 0.42, (r * Math.PI) / 2, () => G.rect(0, 3.82, 0.2, 0.22, 0.4, P.glassDark, { licht: true }));
    F.frust(s * 3.1, 4.3, 0.42, 0.5, 0.5, 0.26, 0.26, 0.26, FARBE.lampe, { bottom: true });
    // Voluten neben dem großen Fenster
    F.extrude(outward([[s * 1.4, 5.95], [s * 2.3, 5.95], [s * 1.9, 6.5], [s * 1.72, 7.1], [s * 1.95, 7.7], [s * 1.7, 8.2], [s * 1.95, 9.1], [s * 1.7, 9.75], [s * 1.4, 9.7]]), 0, 0.2, gewaende, { caps: 'f' });
    if (!lod) for (const [p, q, r] of [[2, 6.12, 0.2], [1.78, 7.72, 0.17], [1.78, 9.3, 0.16]]) F.extrude(circle(r, 8).map(([c, d]) => [s * p + c, q + d]), 0.2, 0.28, dunkel, { caps: 'f' });
  }
  F.box(0, 5.46, 0.3, 5.2, 0.24, 0.7, dunkel, VORN);
  F.box(0, BALKON, 0.06, 2.84, 4.3, 0.18, gewaende, { skip: 'kbt' });
  schweif(b, 0, 9.95, 3.86, 1.16);
  F.box(0, 9.92, 0.26, 0.42, 0.9, 0.4, basalt, VORN);
  F.extrude(flachbogen(0, 2.13, BALKON, 4, 0.52, n), 0.15, 0.165, holz, FLACH);
  F.extrude(flachbogen(0, 1.93, 9.08, 0.68, 0.46, n), 0.165, 0.18, facher, FLACH);
  for (const p of [-0.72, -0.24, 0.24, 0.72]) G.rect(p, 6.85, 0.18, 0.39, 2.12, glas, { licht: b.brennt(9, 9) });
  if (!lod) for (const y of [7.5, 8.2]) F.rect(0, y, 0.194, 1.9, 0.06, holz);
  // das Wappen der Stadt: Schild mit fünf Zuckerhüten zwischen zwei Blättern, darüber die Mauerkrone
  b.at(0, 0, 0.55, 0, () => {
    F.extrude(outward([[-0.4, 12.35], [0.4, 12.35], [0.42, 11.75], [0.2, 11.38], [0, 11.25], [-0.2, 11.38], [-0.42, 11.75]]), -0.55, 0.4, basalt, { caps: 'f', bottom: true });
    F.box(0, 12.4, 0.1, 0.86, 0.34, 0.8, gewaende, { bottom: true });
    F.box(0, 12.74, 0.1, 0.62, 0.22, 0.6, basalt, { skip: 'b' });
    for (const s of [-1, 1]) F.extrude(outward([[s * 0.42, 11.4], [s * 0.72, 11.75], [s * 0.66, 12.2], [s * 0.95, 12.42], [s * 0.6, 12.5], [s * 0.44, 12.1]]), -0.45, 0.26, gewaende, { caps: 'f', bottom: true });
    if (!lod) for (const [p, q] of [[-0.2, 12], [0, 12], [0.2, 12], [-0.1, 11.68], [0.1, 11.68]]) F.frust(p, q, 0.43, 0.13, 0.08, 0.05, 0.04, 0.24, FARBE.wappen, { skip: 'k', bottom: true });
  });
}
/** Steinerne Vase auf der Ecke des Dachs. */
const vase = (b, x, z) => b.dach(() => {
  const { F, lod } = b;
  F.box(x, 12.5, z, 1.05, 0.72, 1.05, FARBE.basalt, { skip: 'b' });
  F.lathe(x, 13.2, z, lod ? [[0.4, 0], [0.62, 0.8], [0.1, 1.7]] : [[0.42, 0], [0.26, 0.22], [0.44, 0.5], [0.46, 0.62], [0.2, 0.74], [0.34, 0.98], [0.66, 1.08], [0.6, 1.2], [0.26, 1.36], [0.13, 1.46], [0.22, 1.56], [0.2, 1.72], [0, 1.82]], FARBE.dunkel, { seg: lod ? 5 : 8 });
});
/** Drei Bogenfenster nebeneinander mit ihrem kleinen Balkon, darunter dunkler Stein: so sieht der Turm auf jeder Seite aus. */
function turmfenster(b, x, w) {
  const { F, G, lod } = b;
  const { creme, basalt, dunkel, gewaende, holz, glas } = FARBE;
  const n = lod ? 5 : 10;
  F.box(x, 14.9, 0.02, w - 1.86, 2.8, 0.06, basalt, { skip: 'kb' });
  F.rect(x, 17.7, 0.012, w - 1.86, 3.9, creme);
  for (const s of [-1, 1]) { F.box(x + s * 0.95, 15.1, 0.05, 0.92, 1.12, 0.08, dunkel, VORN); G.rect(x + s * 0.95, 15.2, 0.1, 0.72, 0.92, glas, { licht: b.brennt(x + s, 15) }); }
  for (const d of [-1.92, 0, 1.92]) {
    F.extrude(arch(x + d, 1.86, 17.7, 3.68, n), 0.012, 0.12, gewaende, { caps: 'f' });
    F.extrude(arch(x + d, 1.28, 17.74, 3.3, n), 0.12, 0.135, holz, FLACH);
    G.extrude(arch(x + d, 1.1, 17.84, 3.1, n), 0.135, 0.15, glas, { ...FLACH, licht: b.brennt(d, 18) });
    if (!lod) { F.rect(x + d, 17.8, 0.164, 0.09, 3.1, holz); for (const y of [18.5, 19.2, 19.95]) F.rect(x + d, y, 0.164, 1.14, 0.06, holz); }
  }
  F.box(x, 17.42, 0.42, 6.1, 0.26, 0.9, dunkel, VORN);
  b.at(x, 0, 0.8, 0, () => gelaender(b, -3, 3, 17.68, 0.95));
  for (const s of [-1, 1]) b.at(x + s * 3, 0, 0.42, Math.PI / 2, () => gelaender(b, -0.38, 0.38, 17.68, 0.95));
}
function rathausturm(b) {
  const { F } = b;
  const { creme, basalt, dunkel, ziegel, rueck, gewaende } = FARBE;
  const [w, d, y1] = [8.3, TURM, 21.6];
  b.at(17.4, 0, HT + d / 2 + 0.05, 0, () => {
    b.at(0, 0, d / 2, 0, () => b.sides(w, d, (breite, seite) => {
      F.rect(0, 0, 0, breite, y1 + 0.3, seite === 'k' ? rueck : creme);
      for (const s of [-1, 1]) F.box(s * (breite / 2 - 0.44), 0, 0.04, 0.9, y1, 0.12, basalt, { skip: 'kbt' });
      turmfenster(b, 0, breite);
      if (seite === 'r') for (const x of [-1.7, 1.7]) for (const [y, h] of [[1.2, 2.4], [5.6, 2], [9.3, 2]]) { F.box(x, y - 0.3, 0.04, 1.7, h + 0.6, 0.1, gewaende, VORN); b.G.rect(x, y, 0.1, 1.1, h, FARBE.glas, { licht: b.brennt(x, y) }); }
    }));
    // Gesims und Zeltdach, auf der Spitze eine Stange
    const ecke = [[-w / 2, -d / 2, -1, -1, 0], [-w / 2, d / 2, -1, 1, 0], [w / 2, d / 2, 1, 1, 0], [w / 2, -d / 2, 1, -1, 0], [-w / 2, -d / 2, -1, -1, 0]];
    simszug(b, ecke, [[0, y1 - 0.02], [0.14, y1], [0.2, y1 + 0.14], [0.5, y1 + 0.3], [0.78, y1 + 0.4], [0.78, y1 + 0.52]], dunkel);
    b.dach(() => F.frust(0, y1 + 0.52, 0, w + 1.7, d + 1.7, 0.7, 1, 3.3, ziegel, { bottom: true }));
    F.rod([0, y1 + 3.7, 0], [0, y1 + 5.9, 0], 0.04, FARBE.gitter, { seg: 4, caps: true });
  });
}
function rathaus(b) {
  const { F, G, lod } = b;
  const { creme, basalt, dunkel, gewaende, ziegel, trauf, rueck, glas } = FARBE;
  const n = lod ? 6 : 14;
  // Die Vorderwand steigt in der Mitte unter der Wölbung an
  const mitte = Array.from({ length: n + 1 }, (_, i) => { const x = BUCKEL - (2 * BUCKEL * i) / n; return [x, WAND + 0.1 + buckel(x)]; });
  F.extrude([[-RB, 0], [-1.7, 0], [-1.7, 5.4], [1.7, 5.4], [1.7, 0], [RB, 0], [RB, WAND + 0.1], ...mitte, [-RB, WAND + 0.1]], -0.02, 0, creme, FLACH);
  for (const s of [-1, 1]) {
    b.at(s * RB, 0, RT / 2, (s * Math.PI) / 2, () => { F.rect(0, 0, 0, -RT, WAND + 0.1, creme); for (const q of [-1, 1]) F.box(q * (-RT / 2 - 0.4), 0, 0.05, 1.02, WAND + 0.02, 0.14, basalt, { skip: 'kbt' }); F.box(0, 0, 0.04, -RT - 1.82, 1.04, 0.1, basalt, { skip: 'kb' }); });
    F.box(s * (RB - 0.47), 0, 0.05, 0.94, WAND + 0.02, 0.14, basalt, { skip: 'kbt' });
    F.box((s * (RB - 0.94 + 2.56)) / 2, 0, 0.04, RB - 0.94 - 2.56, 1.04, 0.1, basalt, { skip: 'kb' });
    F.box(s * (RB - 0.47), 0, 0.08, 1.06, 0.5, 0.26, dunkel, { skip: 'kb' });
    for (const x of ACHSEN) { rfenster(b, s * x); kellerfenster(b, s * x); }
    vase(b, s * (RB - 0.85), -0.75);
    vase(b, s * (RB - 0.85), RT + 0.75);
  }
  b.at(0, 0, RT, Math.PI, () => F.rect(0, 0, 0, 2 * RB, WAND + 0.3, creme));
  // der lange Balkon auf seinen steinernen Trägern
  F.box(0, BALKON - 0.22, 0.42, 43.4, 0.2, 1, dunkel, VORN);
  for (const s of [-1, 1]) for (const x of ACHSEN) F.box(s * x, 5.42, 0.3, 2.5, 0.27, 0.66, gewaende, VORN);
  b.at(0, 0, 0.86, 0, () => gelaender(b, -21.62, 21.62, BALKON));
  for (const s of [-1, 1]) b.at(s * 21.62, 0, 0.44, Math.PI / 2, () => gelaender(b, -0.4, 0.4, BALKON));
  rathausmitte(b);
  // das Dachgesims, über der Mitte gewölbt
  const zug = [[-RB, RT, -1, 0, 0], [-RB, 0, -1, 1, 0], [-BUCKEL, 0, 0, 1, 0], ...Array.from({ length: n - 1 }, (_, i) => { const x = -BUCKEL + ((i + 1) * 2 * BUCKEL) / n; return [x, 0, 0, 1, buckel(x)]; }), [BUCKEL, 0, 0, 1, 0], [RB, 0, 1, 1, 0], [RB, RT, 1, 0, 0]];
  simszug(b, zug, [[0, WAND], [0.14, WAND], [0.14, WAND + 0.34], [0.3, WAND + 0.42], [0.42, WAND + 0.72], [0.72, WAND + 0.98], [0.92, WAND + 1.06], [0.92, WAND + 1.24]], dunkel);
  simszug(b, zug, [[0.9, WAND + 1.24], [VORDACH, WAND + 1.24], [VORDACH, TRAUFE + 0.02]], trauf);
  b.at(0, 0, RT, Math.PI, () => F.box(0, WAND + 0.3, 0.505, 2 * (RB + VORDACH), TRAUFE - WAND - 0.31, 1.03, dunkel, { bottom: true }));
  // das Walmdach des vorderen Flügels, hinter der Wölbung läuft es waagrecht bis in die Dachfläche
  const [ex, zf] = [RB + VORDACH, RT / 2];
  const first = TRAUFE + (VORDACH - zf) * NEIGUNG;
  const fx = ex - (VORDACH - zf);
  b.dach(() => {
    F.quad([-ex, TRAUFE, VORDACH], [ex, TRAUFE, VORDACH], [fx, first, zf], [-fx, first, zf], ziegel);
    F.quad([ex, TRAUFE, RT - VORDACH], [-ex, TRAUFE, RT - VORDACH], [-fx, first, zf], [fx, first, zf], ziegel);
    for (const s of [-1, 1]) F.tri(...(s > 0 ? [[ex, TRAUFE, VORDACH], [ex, TRAUFE, RT - VORDACH]] : [[-ex, TRAUFE, RT - VORDACH], [-ex, TRAUFE, VORDACH]]), [s * fx, first, zf], ziegel);
    for (let i = 0; i < n; i++) {
      const [xa, xb] = [-BUCKEL + (i * 2 * BUCKEL) / n, -BUCKEL + ((i + 1) * 2 * BUCKEL) / n];
      const [ya, yb] = [buckel(xa) + 0.02, buckel(xb) + 0.02];
      F.quad([xa, TRAUFE + ya, VORDACH], [xb, TRAUFE + yb, VORDACH], [xb, TRAUFE + yb + 0.02, VORDACH - (yb + 0.02) / NEIGUNG], [xa, TRAUFE + ya + 0.02, VORDACH - (ya + 0.02) / NEIGUNG], ziegel);
    }
  });
  // die beiden Flügel dahinter umschließen den Hof, der rechte endet am Turm
  for (const s of [-1, 1]) {
    const ende = s > 0 ? HT + TURM + 0.05 : HT;
    const [xi, xa] = [12.6, 21.55];
    const m = (xi + xa) / 2;
    const [t, h] = [11.7, 12.05];
    b.at(s * xa, 0, (RT + ende) / 2, (s * Math.PI) / 2, () => {
      F.rect(0, 0, 0, RT - ende, h, creme);
      if (s < 0) return;
      for (const x of [-1.4, 1.4]) for (const [y, hh] of [[1.2, 2.3], [5.4, 2.1], [9, 1.7]]) { F.box(x, y - 0.3, 0.03, 1.7, hh + 0.6, 0.1, gewaende, VORN); G.rect(x, y, 0.09, 1.1, hh, glas, { licht: b.brennt(x, y) }); if (y > 5 && y < 6) F.box(x, y + hh + 0.3, 0.16, 2, 0.16, 0.36, dunkel, VORN); }
    });
    b.at(s * xi, 0, (RT + ende) / 2, (-s * Math.PI) / 2, () => F.rect(0, 0, 0, RT - ende, h, creme));
    b.at(s * m, 0, ende, Math.PI, () => F.rect(0, 0, 0, xa - xi, h, rueck));
    b.dach(() => {
      const [o, top] = [0.55, t + 0.4 + (xa - xi + 1.1) * 0.5 * NEIGUNG];
      const [y0, r] = [t + 0.4, (xa - xi) / 2 + o];
      for (const q of [-1, 1]) { const p = [[s * m + q * r, y0, RT - 0.4], [s * m + q * r, y0, s > 0 ? ende : ende - o], [s * m, top, s > 0 ? ende : ende + r - o], [s * m, top, RT / 2 - 1.6]]; F.quad(...(q > 0 ? p : p.reverse()), ziegel); }
      if (s < 0) F.tri([s * m + r, y0, ende - o], [s * m - r, y0, ende - o], [s * m, top, ende + r - o], ziegel);
    });
    for (const [x, q] of [[xa, 1], [xi, -1]]) F.box(s * (x + q * 0.24), t, (RT + ende) / 2 - 0.3, 0.56, 0.4, RT - ende - 0.5, dunkel, { bottom: true });
  }
  rathausturm(b);
}

export const pracaFunchal = quader(bauwerk(46.8, 18.5, 17.9, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(KIRCHE, 0, KIRCHE_Z, 0, () => {
    b.at(0, T, 0, 0, () => jesuitenkirche(b));
    terrasse(b);
  });
  b.at(RATHAUS, 0, RATHAUS_Z, 0, () => rathaus(b));
})), FARBE.stein, FARBE.basalt, FARBE.terrasse);

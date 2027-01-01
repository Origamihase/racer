// Ravensburg, die obere Marktstraße am Rutenbrunnen: links das gelbliche Barockhaus mit dem geschweiften Giebel, das rote und das weiße Haus
// und das gelbe Gasthaus, dann das Obertor mit seinen Treppengiebeln, rechts das kleine cremefarbene, das rosa und das beige Haus.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zur Straße, die Häuser stehen vorn bei z = 0, das Tor etwas dahinter.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { flach, leiste } from './ortsbild-landsberg.js';

const FARBE = {
  putz: mix(FASSADE.creme, FASSADE.kalk, 0.42), schliere: mix(STEIN.bruch, HOLZ.schwarz, 0.45), quader: mix(FASSADE.kiesel, STEIN.granit, 0.45), kappe: mix(DECKE.rot, DECKE.braun, 0.45), kupfer: mix(DECKE.blechgruen, LACK.tanne, 0.4),
  brett: mix(FASSADE.blech, STEIN.bruch, 0.4), glocke: mix(LACK.salbei, P.ink, 0.25), klappe: mix(FASSADE.blech, FASSADE.anthrazit, 0.35), zifferblatt: FASSADE.weiss, blau: mix(LACK.kornblume, LACK.himmel, 0.4), stern: LACK.geranie, gold: P.gold, tinte: P.ink,
  creme: mix(PUTZ.land[1], PUTZ.stuck[1], 0.5), rot: mix(LACK.lachs, LACK.geranie, 0.4), weiss: FASSADE.weiss, gelb: mix(PUTZ.nord[1], PUTZ.daenisch[0], 0.4), blass: mix(FASSADE.creme, PUTZ.land[2], 0.35), rosa: mix(PUTZ.pastell[4], FASSADE.rosenstein, 0.22), beige: mix(FASSADE.travertin, FASSADE.kalk, 0.55),
  ziegel: mix(DECKE.terra, DECKE.braun, 0.62), ziegelhell: mix(DECKE.hellrot, DECKE.braun, 0.55), ziegeldunkel: mix(DECKE.braun, DECKE.schindel, 0.35), dachrot: mix(DECKE.hellrot, DECKE.rot, 0.3), streif: mix(DECKE.terra, DECKE.braun, 0.45),
  petrol: mix(LACK.see, LACK.tanne, 0.3), hell: mix(FASSADE.weiss, FASSADE.nebel, 0.5), laden: mix(LACK.weinrot, LACK.geranie, 0.18), gruen: mix(LACK.tanne, P.fir, 0.45), oliv: mix(HOLZ.grau, LACK.oliv, 0.45), braunrot: mix(LACK.weinrot, HOLZ.schwarz, 0.42),
  rahmen: mix(FASSADE.beton, FASSADE.kiesel, 0.4), holz: FASSADE.weiss, sims: mix(FASSADE.creme, FASSADE.kiesel, 0.5), rinne: mix(HOLZ.schwarz, P.darkMetal, 0.5), dunkel: mix(P.darkMetal, HOLZ.schwarz, 0.3), tief: mix(DUNKEL, HOLZ.schwarz, 0.3), glas: mix(P.glassDark, FASSADE.anthrazit, 0.45),
  stein: mix(STEIN.granit, STEIN.bruch, 0.4), sockel: mix(FASSADE.muschel, STEIN.granit, 0.4), bretter: mix(HOLZ.honig, HOLZ.eiche, 0.35), fuge: mix(HOLZ.eiche, HOLZ.dunkel, 0.5), kreuz: mix(HOLZ.ochsenblut, HOLZ.nussbaum, 0.4), kamin: mix(STEIN.bruch, FASSADE.kalk, 0.35), pflaster: STEIN.grauwacke, eisen: mix(P.darkMetal, P.ink, 0.4), kranz: mix(LACK.tuerkis, LACK.tanne, 0.5),
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss von links nach rechts ------------------------------------------------------------------------------------------------
const S = 46.7 / 73.4;
const TIEF = 12; // Tiefe der Häuser
const BREIT = { barock: 13, rot: 9.6, weiss: 7.4, gelb: 9.8, tor: 12.65, klein: 5.6, rosa: 7, giebel: 8.35 };
const MITTE = {};
let rand = -36.7;
for (const [name, w] of Object.entries(BREIT)) { MITTE[name] = rand + w / 2; rand += w; }

// ---- Gemeinsames ------------------------------------------------------------------------------------------------------------------------
/** Fensterladen um x: ein dünnes Brett, von Nahem mit seinen Lamellen. */
function klappladen(b, x, y, w, h, farbe) {
  const { F, lod } = b;
  F.box(x, y, 0.07, w, h, 0.07, farbe, { skip: 'k', bottom: true });
  if (lod) return;
  const n = 4;
  for (let i = 0; i < n; i++) F.rect(x, y + 0.13 + (i * (h - 0.2)) / n, 0.118, w - 0.14, (h - 0.2) / n - 0.13, mix(farbe, FARBE.tinte, 0.28));
}
/** Fenster, unten bei y. o: { rahmen, rand, laden (Farbe), lw (Breite eines Ladens), quer, holz, zu (Läden geschlossen), bank } */
function fenster(b, [x, y, w, h], o) {
  const { F, G, lod } = b;
  const { rahmen = FARBE.rahmen, rand: q = 0.15, laden, lw = w * 0.52, quer = 2, holz = FARBE.holz, bank } = o;
  F.box(x, y - q * 0.4, 0.03, w + 2 * q, h + q * 1.4, 0.08, rahmen, { skip: 'k', bottom: true });
  if (bank && !lod) F.box(x, y - q * 0.4 - 0.1, 0.08, w + 2 * q + 0.1, 0.1, 0.2, bank, { skip: 'k', bottom: true });
  if (o.zu) { for (const s of [-1, 1]) b.at(0, 0, 0.03, 0, () => klappladen(b, x + s * w * 0.25, y, w * 0.49, h, laden)); return; }
  F.rect(x, y, 0.085, w, h, holz);
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) G.rect(x + s * w * 0.235, y + 0.07, 0.1, w * 0.4, h - 0.14, FARBE.glas, { licht });
  if (!lod) for (let i = 1; i <= quer; i++) F.rect(x, y + (h * i) / (quer + 1) - 0.03, 0.115, w - 0.06, 0.06, holz);
  if (laden) for (const s of [-1, 1]) klappladen(b, x + s * (w / 2 + q + lw / 2 - 0.05), y, lw, h, laden);
}
/** Ein Haus der Zeile. h: { r, traufe, first, wand, dach, sims, vor (Dachüberstand), kehle (Höhe der Hohlkehle), rechts (Überstand rechts), luecke: so breit (halb) ist die Lücke in Dachkante und Gesims, wo ein Giebel steht } */
function haus(b, h, vorn) {
  const { F, lod } = b;
  const { r, traufe: t, first, wand, dach, sims, vor = 0.6, kehle = 0.8, rechts = 0, luecke: q = 0 } = h;
  const zf = -TIEF / 2; // unter dem First
  const k = (first - t) / (vor - zf);
  const y = z => t + (vor - z) * k;
  F.rect(0, 0, 0, 2 * r, t, wand);
  b.at(0, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, 2 * r, y(0) - 0.04, wand));
  for (const s of [-1, 1]) {
    const p = [[0, 0], [y(0) - 0.05, 0], [first - 0.05, zf], [y(0) - 0.05, -TIEF], [0, -TIEF]].map(([yy, z]) => [s * r, yy, z]);
    F.poly(s > 0 ? p.reverse() : p, wand);
  }
  b.dach(() => {
    const zg = q ? -0.5 : vor; // hier beginnt die Dachfläche hinter dem Giebel
    F.quad([-r, y(zg), zg], [r + rechts, y(zg), zg], [r + rechts, first, zf], [-r, first, zf], dach);
    if (q) for (const [x0, x1] of [[-r, -q], [q, r]]) F.quad([x0, t, vor], [x1, t, vor], [x1, y(zg), zg], [x0, y(zg), zg], dach);
    F.quad([r + rechts, y(0), -TIEF], [-r, y(0), -TIEF], [-r, first, zf], [r + rechts, first, zf], dach);
  });
  // die Hohlkehle unter dem Dach, davor die Rinne
  const n = lod ? 2 : 5;
  const bogen = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [-(vor - 0.08) * (1 - Math.cos(a)), t - kehle + (kehle - 0.16) * Math.sin(a)]; });
  const stuecke = q ? [[-r, -q], [q, r]] : [[-r, r]];
  for (const [x0, x1] of stuecke) b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[0.03, t - kehle], ...bogen, [-(vor - 0.08), t - 0.03], [0.03, y(0) - 0.08]]), x0 + 0.01, x1 - 0.01, sims));
  for (const [x0, x1] of stuecke) F.box((x0 + x1 + rechts) / 2, t - 0.1, vor + 0.05, x1 - x0 - 0.04 + rechts, 0.14, 0.14, FARBE.rinne, { bottom: true });
  vorn(y);
}
/** Gaube mit Schleppdach und n Fenstern; ihre Vorderwand steht bei z auf dem Dach (Höhe y0). */
function schleppgaube(b, [x, y0, z], { w, h, n, wand, dach, fw = 0.72, steil = 1.2 }) {
  const { F } = b;
  const lang = h / (steil - 0.3) + 0.3;
  b.at(x, 0, z, 0, () => {
    F.box(0, y0 - 0.4, -lang / 2, w, h + 0.4, lang, wand, { skip: 'kbt' });
    for (let i = 0; i < n; i++) fenster(b, [((i + 0.5) / n - 0.5) * (w - 0.24), y0 + 0.32, fw, h - 0.56], { rand: 0.06, rahmen: FARBE.holz });
    b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.3, y0 + h - 0.06], [-0.3, y0 + h + 0.08], [lang, y0 + h + 0.17 + lang * 0.3], [lang, y0 + h + 0.03 + lang * 0.3]]), -w / 2 - 0.16, w / 2 + 0.16, dach)));
  });
}
/** Gaube mit eigenem kleinen Giebel. */
function giebelgaube(b, [x, y0, z], { w, h, giebel, wand, dach, rahmen, steil = 1.2 }) {
  const { F } = b;
  const lang = (h + giebel) / steil + 0.2;
  const o = 0.22;
  const k = giebel / (w / 2);
  b.at(x, 0, z, 0, () => {
    F.extrude([[-w / 2, y0 - 0.3], [w / 2, y0 - 0.3], [w / 2, y0 + h], [0, y0 + h + giebel], [-w / 2, y0 + h]], -lang, 0, wand, { caps: 'f' });
    fenster(b, [0, y0 + 0.2, w * 0.56, h - 0.36], { rand: 0.13, rahmen });
    b.dach(() => F.extrude(outward([[-w / 2 - o, y0 + h - o * k], [0, y0 + h + giebel + 0.02], [w / 2 + o, y0 + h - o * k], [w / 2 + o, y0 + h - o * k + 0.13], [0, y0 + h + giebel + 0.17], [-w / 2 - o, y0 + h - o * k + 0.13]]), -lang, 0.24, dach));
  });
}
/** Schornstein mit seiner Haube. */
function kamin(b, [x, z], y0, y1, w, farbe) {
  b.F.box(x, y0, z, w, y1 - y0, w * 0.8, farbe, { skip: 'b' });
  b.dach(() => b.F.box(x, y1, z, w + 0.2, 0.14, w * 0.8 + 0.2, mix(farbe, FARBE.tinte, 0.4), { bottom: true }));
}
/** Fallrohr an der Hauskante. */
const rohr = (b, x, y0, y1) => b.F.box(x, y0, 0.12, 0.13, y1 - y0, 0.13, FARBE.rinne, { skip: 'tk' });

// ---- 1: das Barockhaus mit dem geschweiften Giebel --------------------------------------------------------------------------------------------
function barockhaus(b) {
  const { F, G, lod } = b;
  const { creme, petrol, ziegel, sims, rahmen, stein, dunkel, tief, hell, glas, kamin: grau, klappe } = FARBE;
  haus(b, { r: BREIT.barock / 2, traufe: 11.1, first: 19.2, wand: creme, dach: ziegel, sims, luecke: 2.35 }, y => {
    const x = i => -5.4 + i * 2.16;
    for (const yy of [6.25, 8.9]) for (let i = 0; i < 6; i++) fenster(b, [x(i), yy, 0.86, 1.45], { laden: petrol, bank: dunkel });
    for (let i = 0; i < 6; i++) fenster(b, [x(i), 3.65, 0.86, 1.45], { laden: petrol, bank: dunkel, zu: i === 5 });
    F.box(0, 3.1, 0.04, BREIT.barock - 0.04, 0.16, 0.1, rahmen, { skip: 'klr', bottom: true });
    // unten große Fenster, dazwischen das Tor unter seinem steinernen Bogen
    for (const [i, w] of [[0, 1.15], [1, 1.15], [2, 0.75], [4, 1.15], [5, 1.15]]) {
      F.box(x(i), 0.75, 0.03, w + 0.32, 2, 0.08, hell, { skip: 'k', bottom: true });
      G.rect(x(i), 0.9, 0.085, w, 1.7, glas, { licht: true });
    }
    const n = lod ? 5 : 10;
    F.extrude(arch(x(3), 2.3, 0, 3.02, n), 0, 0.12, stein, { caps: 'f' });
    F.extrude(arch(x(3), 1.55, 0.02, 2.6, n), 0.12, 0.135, tief, FLACH);
    // der Zwerchgiebel über den mittleren Fenstern
    const [w, y0, y1] = [2.35, 11.1, 14];
    F.box(0, y0, -2.5, 2 * w, y1 - y0, 5, creme, { skip: 'kbt' });
    for (const s of [-1, 1]) fenster(b, [s * 1.08, 11.75, 0.86, 1.45], { laden: petrol, lw: 0.42, bank: dunkel });
    const rund = (rr, yy, h, m) => Array.from({ length: m + 1 }, (_, i) => { const a = (i / m) * Math.PI; return [Math.cos(a) * rr, yy + Math.sin(a) * h]; });
    F.box(0, y1, -2.2, 2 * w + 0.5, 0.42, 5.3, sims, { skip: 'k', bottom: true });
    F.extrude(rund(w + 0.05, y1 + 0.42, 1.95, lod ? 6 : 12), -4.6, 0.12, creme, { caps: 'f' });
    if (!lod) F.extrude(rund(w + 0.05, y1 + 0.42, 1.95, 12), 0.12, 0.42, sims, { caps: 'f', holes: [rund(w - 0.42, y1 + 0.43, 1.5, 12)] });
    b.dach(() => F.extrude([...rund(w + 0.28, y1 + 0.42, 2.14, lod ? 6 : 12), ...rund(w + 0.06, y1 + 0.42, 1.96, lod ? 6 : 12).reverse()], -4.6, 0.5, klappe));
    // die kleine Öffnung in Form eines Kleeblatts
    for (const [p, q] of lod ? [[0, 0.1]] : [[-0.17, 0], [0.17, 0], [0, 0.24], [0, -0.1]]) F.extrude(circle(lod ? 0.32 : 0.19, lod ? 6 : 8).map(([u, v]) => [p + u, y1 + 1.18 + q + v]), 0.12, lod ? 0.14 : 0.135 + (p ? 0.004 : q > 0 ? 0.008 : 0.012), tief, FLACH);
    // seitlich die Voluten aus dunklem Blech
    for (const s of [-1, 1]) F.extrude(outward([[0, 0], [0.85, 0], [0.78, 0.35], [0.5, 0.6], [0.34, 0.9], [0.3, 1.45], [0.42, 1.9], [0.3, 2.15], [0, 2.15]].map(([p, q]) => [s * (w + p - 0.02), 11.75 + q])), -0.3, 0.02, dunkel, { bottom: true });
    for (const s of [-1, 1]) schleppgaube(b, [s * 4.55, y(-1.1), -1.1], { w: 2.1, h: 1.35, n: 2, wand: creme, dach: ziegel, steil: 1.22 });
    kamin(b, [-2.9, -4.6], y(-4.6) - 0.5, 19.6, 0.95, grau);
    kamin(b, [5.3, -5.4], y(-5.4) - 0.5, 21.2, 1, grau);
  });
}

// ---- 2: das rote Haus ----------------------------------------------------------------------------------------------------------------------
function roteshaus(b) {
  const { F, G, lod } = b;
  const { rot, hell, ziegelhell, sims, dunkel, glas, holz, tief, eisen, gold } = FARBE;
  const r = BREIT.rot / 2;
  haus(b, { r, traufe: 10.8, first: 18.4, wand: rot, dach: ziegelhell, sims: hell, vor: 0.75, kehle: 0.95 }, y => {
    for (const yy of [4.2, 7.6]) for (let i = 0; i < 4; i++) fenster(b, [-3.3 + i * 2.2, yy, 1.05, 1.7], { rahmen: hell, laden: hell, lw: 0.46, bank: dunkel, quer: 1 });
    // Gesims über dem Erdgeschoss, darunter zwei breite Fenster und die Tür
    F.box(0, 2.95, 0.12, 2 * r - 0.04, 0.42, 0.26, sims, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) {
      F.box(s * 2.95, 0.55, 0.04, 2.95, 2.25, 0.1, holz, { skip: 'k', bottom: true });
      const licht = true;
      for (const x of [-0.95, 0, 0.95]) for (const [q, h] of lod ? [[0.75, 1.9]] : [[0.72, 1.3], [2.12, 0.56]]) G.rect(s * 2.95 + x, q, 0.105, 0.82, h, glas, { licht });
    }
    F.box(0, 0.02, 0.04, 1.3, 2.05, 0.1, holz, { skip: 'k' });
    G.rect(0, 0.3, 0.105, 0.95, 1.6, tief);
    if (!lod) for (const [p, w] of [[-0.3, 0.44], [0.3, 0.44], [0, 0.5]]) F.extrude(flachbogen(p, w, 2.18, p ? 0.34 : 0.6, 0.2, 4), 0.0, p ? 0.05 : 0.06, tief, { caps: 'f' });
    schleppgaube(b, [-0.3, y(-1.35), -1.35], { w: 4.3, h: 1.85, n: 4, wand: dunkel, dach: dunkel, fw: 0.74, steil: 1.13 });
    // der Ausleger: Eisen und vergoldete Blätter
    b.at(-2.2, 0, 0.1, Math.PI / 2, () => {
      F.box(-0.04, 4.6, 0, 0.08, 2.2, 0.08, eisen, { bottom: true });
      F.box(-1.05, 6.3, 0, 2.1, 0.07, 0.06, eisen, { bottom: true });
      F.extrude(outward([[-0.05, 4.75], [-0.05, 4.85], [-1.1, 5.35], [-1.9, 6.3], [-2, 6.3], [-1.18, 5.27]]), -0.03, 0.03, eisen);
      for (const [p, q, h] of [[-0.65, 5.75, 0.3], [-1.2, 5.85, 0.24], [-0.4, 5.2, 0.2]]) F.extrude(circle(h, lod ? 6 : 10).map(([u, v]) => [p + u, q + v]), -0.025, 0.025, gold);
    });
  });
  rohr(b, -r, 0, 10);
}

// ---- 3: das weiße Haus mit den roten Läden ---------------------------------------------------------------------------------------------------
function weisseshaus(b) {
  const { F, lod } = b;
  const { weiss, laden, ziegelhell, hell, quader, dunkel, stein } = FARBE;
  const r = BREIT.weiss / 2;
  haus(b, { r, traufe: 11.7, first: 18, wand: weiss, dach: ziegelhell, sims: weiss, vor: 0.5, kehle: 0.6 }, y => {
    for (const [yy, h] of [[4.95, 1.65], [8.45, 1.8]]) for (const x of [-1.5, 1.6]) fenster(b, [x, yy, 1.12, h], { rahmen: hell, laden, lw: 0.66, bank: dunkel });
    fenster(b, [1.75, 1.15, 1.5, 1.5], { rahmen: hell, laden, lw: 0.7, bank: dunkel });
    // die rote Haustür unter ihrem Bogen
    const n = lod ? 5 : 10;
    F.extrude(flachbogen(-1.75, 1.75, 0, 2.95, 0.6, n), 0, 0.09, stein, { caps: 'f' });
    F.extrude(flachbogen(-1.75, 1.3, 0.02, 2.65, 0.5, n), 0.09, 0.105, laden, FLACH);
    if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) flach(b, [[0, 0], [0.5, 0.3], [0.5, 0.42], [0, 0.12]].map(([p, q]) => [s * (p + 0.05), q]), -1.75, 0.5 + i * 0.55, 0.118, mix(laden, FARBE.tinte, 0.35));
    // links die gemalten Ecksteine
    const m = lod ? 0 : 20;
    for (let i = 0; i < m; i++) { const w = i % 2 ? 0.42 : 0.66; F.rect(-r + w / 2 + 0.02, 0.15 + i * 0.54, 0.012, w, 0.48, quader); }
    giebelgaube(b, [-0.3, y(-1.6), -1.6], { w: 1.5, h: 1.5, giebel: 0.75, wand: weiss, dach: ziegelhell, rahmen: laden });
  });
  rohr(b, -r + 0.12, 0, 11);
}

// ---- 4: das gelbe Gasthaus -----------------------------------------------------------------------------------------------------------------
function gelbeshaus(b) {
  const { F, G, lod } = b;
  const { gelb, gruen, rahmen, ziegeldunkel, sims, kreuz, kupfer, eisen, gold, kranz, glas } = FARBE;
  const r = BREIT.gelb / 2;
  haus(b, { r, traufe: 11.5, first: 18.3, wand: gelb, dach: ziegeldunkel, sims, vor: 0.7, kehle: 1 }, y => {
    const xs = [-3.1, 0, 3.1];
    for (const [yy, h] of [[5.05, 1.4], [8.35, 1.55]]) for (const x of xs) fenster(b, [x, yy, 1, h], { rahmen, rand: 0.24 });
    for (const x of [0.2, 3.1]) fenster(b, [x, 1.6, 1.05, 1.6], { rahmen: gelb, rand: 0.08, laden: gruen, lw: 0.62 });
    // links die Tür unter ihrem Blechdach, davor drei Stufen
    F.box(-3, 0.5, 0.04, 1.35, 2.35, 0.1, kreuz, { skip: 'k', bottom: true });
    G.rect(-3, 1.5, 0.1, 0.85, 1.1, glas, { licht: true });
    for (let i = 0; i < 3; i++) F.box(-3, i * 0.17, 0.3 - i * 0.08, 2.2, 0.17, 1.2 - i * 0.3, FARBE.stein, { skip: 'kb' });
    b.dach(() => F.extrude([[-1.7, 3.1], [1.7, 3.1], [1.7, 3.35], [0.9, 3.55], [-0.9, 3.55], [-1.7, 3.35]].map(([p, q]) => [p - 2.9, q]), 0, 1.25, kupfer, { bottom: true, caps: 'f' }));
    // Streifen aus helleren Ziegeln im Dach
    if (!lod) b.dach(() => { for (const [x, z0, z1, w] of [[-3.6, -0.6, -3.4, 0.5], [-1.9, -2.2, -5.4, 0.45], [0.4, -0.2, -2.8, 0.55], [1.2, -3, -5.6, 0.4], [2.7, -1.4, -4.4, 0.5], [4, -0.4, -2.4, 0.4]]) F.quad([x - w / 2, y(z0) + 0.03, z0], [x + w / 2, y(z0) + 0.03, z0], [x + w / 2 - 0.1, y(z1) + 0.03, z1], [x - w / 2 - 0.1, y(z1) + 0.03, z1], FARBE.streif); });
    // rechts um die Ecke, vor dem Tor: je ein Fenster und der vergoldete Ausleger
    b.at(r, 0, 0, Math.PI / 2, () => {
      for (const [yy, h] of [[5.05, 1.4], [8.35, 1.55]]) fenster(b, [1.35, yy, 0.85, h], { rahmen, rand: 0.2 });
      fenster(b, [1.35, 1.6, 0.7, 1.6], { rahmen: gelb, rand: 0.08, laden: gruen, lw: 0.4 });
    });
    b.at(r, 0, 0.12, 0, () => {
      F.box(0.05, 6.1, 0, 0.08, 1.9, 0.08, eisen, { bottom: true });
      F.extrude(outward([[0.05, 7], [0.05, 7.14], [1.1, 7.9], [1.9, 8.1], [2.6, 7.75], [2.72, 7.2], [2.62, 7.2], [2.5, 7.66], [1.88, 7.98], [1.16, 7.78]]), -0.04, 0.04, eisen);
      if (!lod) for (const [p, q, h] of [[0.5, 6.95, 0.24], [0.95, 7.2, 0.2], [1.35, 7.55, 0.2], [2.67, 7.42, 0.17]]) F.extrude(circle(h, 8).map(([u, v]) => [p + u, q + v]), -0.03, 0.03, gold);
      F.extrude(circle(0.5, lod ? 8 : 12).map(([u, v]) => [2.67 + u, 6.68 + v]), -0.05, 0.05, kranz);
      F.extrude(circle(0.3, lod ? 6 : 10).map(([u, v]) => [2.67 + u, 6.68 + v]), -0.07, 0.07, gold);
    });
  });
}

// ---- 5: das Obertor ----------------------------------------------------------------------------------------------------------------------
const TOR = { z: -2.5, r: BREIT.tor / 2, tief: 12, wand: 0.7, first: 41, neigung: 1.333 };
const STUFEN = [42, 40.85, 39.75, 38.6, 37.5, 36.3, 35.15, 34]; // so hoch ist jede Stufe des Giebels, von der Mitte nach außen
const KANTE = i => 0.6 + (i * (TOR.r - 0.6)) / 7; // rechte Kante der Stufe i
/** Die rechte Hälfte des Treppengiebels von unten nach oben. */
const treppe = () => [[TOR.r, 0], ...[7, 6, 5, 4, 3, 2, 1].flatMap(i => [[KANTE(i), STUFEN[i]], [KANTE(i - 1), STUFEN[i]]]), [KANTE(0), STUFEN[0]]];
/** Ein Giebel mit dem Torbogen, oben auf jeder Stufe eine Kappe aus Ziegeln. */
function torwand(b, loecher) {
  const { F, lod } = b;
  const { putz, kappe, eisen } = FARBE;
  const bogen = torbogen(lod);
  const rechts = treppe();
  F.extrude([bogen[1], ...rechts, ...rechts.map(([x, y]) => [-x, y]).reverse(), bogen[0], ...bogen.slice(2).reverse()], -TOR.wand, 0, putz, { holes: loecher });
  b.dach(() => {
    F.box(0, STUFEN[0], -TOR.wand / 2, 1.34, 0.3, TOR.wand + 0.2, kappe, { bottom: true });
    for (let i = 1; i < 8; i++) for (const s of [-1, 1]) F.box((s * (KANTE(i) + KANTE(i - 1) + 0.07)) / 2, STUFEN[i], -TOR.wand / 2, KANTE(i) - KANTE(i - 1) + 0.06, 0.3, TOR.wand + 0.2, kappe, { bottom: true });
  });
  F.box(0, STUFEN[0] + 0.3, -TOR.wand / 2, 0.06, 1.6, 0.06, eisen, { skip: 'b' });
}
const torbogen = lod => arch(0, 4.1, 0, 5.9, lod ? 6 : 12, true);
/** Schmales Fenster mit Rundbogen und grauem Laden. */
function luke(b, x, y, w, h) {
  const n = b.lod ? 3 : 6;
  b.F.extrude(arch(x, w + 0.36, y - 0.16, h + 0.34, n), 0, 0.03, FARBE.quader, FLACH);
  b.F.extrude(arch(x, w, y, h, n), 0.03, 0.045, FARBE.klappe, FLACH);
}
function uhr(b, y) {
  const { F, lod } = b;
  const { quader, zifferblatt, gold, blau, stern, tinte } = FARBE;
  const n = lod ? 10 : 20;
  const ring = (r, z0, z1, farbe) => F.extrude(circle(r, n).map(([p, q]) => [p, y + q]), z0, z1, farbe, { caps: 'f' });
  ring(1.2, 0, 0.1, quader);
  ring(1.02, 0.1, 0.13, gold);
  ring(0.94, 0.13, 0.15, zifferblatt);
  ring(0.48, 0.15, 0.165, blau);
  if (lod) return;
  flach(b, Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; const q = i % 2 ? 0.13 : 0.3; return [Math.sin(-a) * q, Math.cos(a) * q]; }), 0, y, 0.18, stern);
  for (let i = 0; i < 12; i++) b.xf([0, y, 0], [0, 0, (-i / 12) * 2 * Math.PI], 1, () => F.rect(0, 0.58, 0.162, i % 3 ? 0.07 : 0.12, 0.28, tinte));
  for (const [grad, l, w] of [[-95, 0.86, 0.1], [115, 0.6, 0.13]]) b.xf([0, y, 0], [0, 0, (-grad * Math.PI) / 180], 1, () => F.extrude([[-w / 2, -0.16], [w / 2, -0.16], [w * 0.7, l * 0.7], [0, l], [-w * 0.7, l * 0.7]], 0.18, 0.2, gold, FLACH));
}
function obertor(b) {
  const { F, lod } = b;
  const { putz, schliere, quader, kupfer, brett, glocke, klappe, tief, dachrot, pflaster, sims, eisen } = FARBE;
  const { r, tief: D, wand: W } = TOR;
  const H = r * TOR.neigung;
  const nische = [[-0.75, 36.6], [0.75, 36.6], [0.75, 38.4], [-0.75, 38.4]];
  // vorn der Schmuck, hinten dieselbe Wand ohne ihn (dort steht im Spiel nie jemand)
  torwand(b, [nische]);
  b.at(0, 0, -D, Math.PI, () => torwand(b, []));
  // die Seiten, das rote Dach und die Durchfahrt
  for (const s of [-1, 1]) {
    b.at(s * r, 0, -D / 2, (s * Math.PI) / 2, () => {
      F.rect(0, 0, 0, D - 2 * W, TOR.first - H - 0.1, putz);
      // rechts schmale Schlitze, links kleine Fenster im Querformat
      const [w, h] = s > 0 ? [0.42, 1.2] : [0.95, 0.6];
      for (const y of [18, 24, 29.8]) { F.rect(0, y - 0.12, 0.02, w + 0.24, h + 0.24, quader); F.rect(0, y, 0.035, w, h, tief); }
    });
    F.box(s * (r + 0.13), TOR.first - H - 0.66, -D / 2, 0.26, 0.3, D - 2 * W - 0.02, sims, { skip: s > 0 ? 'l' : 'r', bottom: true });
    const [x0, x1] = [s * (r + 0.32), 0];
    const [y0, y1] = [TOR.first - (r + 0.32) * TOR.neigung, TOR.first];
    const [vorn, hinten] = [-W, -D + W];
    b.dach(() => (s > 0 ? F.quad([x0, y0, vorn], [x0, y0, hinten], [x1, y1, hinten], [x1, y1, vorn], dachrot) : F.quad([x0, y0, hinten], [x0, y0, vorn], [x1, y1, vorn], [x1, y1, hinten], dachrot)));
  }
  // links die kleine Gaube im Dach
  b.at(-r + 1.75, 0, -8, -Math.PI / 2, () => {
    F.box(0, 34.3, -0.7, 1.1, 1.05, 1.4, dachrot, { skip: 'kbt' });
    F.rect(0, 34.5, 0.02, 0.75, 0.7, tief);
    b.dach(() => F.extrude(outward([[-0.75, 35.25], [0, 35.75], [0.75, 35.25], [0.75, 35.4], [0, 35.9], [-0.75, 35.4]]), -1.8, 0.2, dachrot));
  });
  const g = torbogen(lod);
  const profil = [g[0], ...g.slice(2).reverse(), g[1]];
  for (let i = 1; i < profil.length; i++) { const [[px, py], [qx, qy]] = [profil[i - 1], profil[i]]; F.quad([px, py, -W], [px, py, -D + W], [qx, qy, -D + W], [qx, qy, -W], putz); }
  F.quad([-2.05, 0.1, 0], [2.05, 0.1, 0], [2.05, 0.1, -D], [-2.05, 0.1, -D], pflaster);
  F.quad([-r, 0.1, -TOR.z], [r, 0.1, -TOR.z], [r, 0.1, 0], [-r, 0.1, 0], pflaster);
  // graue Ecksteine, der Rahmen des Tors
  for (const s of [-1, 1]) {
    if (lod) F.rect(s * (r - 0.35), 0, 0.012, 0.7, 33.9, quader);
    else for (let i = 0; i < 34; i++) { const w = i % 2 ? 0.55 : 0.95; F.rect(s * (r - w / 2 - 0.01), 0.1 + i * 0.99, 0.012, w, 0.93, quader); }
  }
  F.extrude([...arch(0, 5, 0, 6.65, lod ? 6 : 12, true).slice(1), [-2.5, 0], [-2.05, 0], ...g.slice(2).reverse(), [2.05, 0]], 0, 0.05, quader, { caps: 'f' });
  // die Glocke in ihrer Nische unter dem grünen Dach
  F.rect(0, 36.6, -W + 0.04, 1.5, 1.8, tief);
  for (const s of [-1, 1]) F.box(s * 0.82, 36.5, 0.03, 0.2, 1.9, 0.12, brett, { skip: 'k', bottom: true });
  F.box(0, 36.42, 0.1, 1.9, 0.18, 0.26, brett, { skip: 'k', bottom: true });
  F.lathe(0, 36.85, -0.1, lod ? [[0.46, 0], [0.2, 0.9]] : [[0.5, 0], [0.44, 0.12], [0.34, 0.5], [0.26, 0.8], [0.1, 0.95]], glocke, { seg: lod ? 6 : 12, bottom: true });
  b.dach(() => F.frust(0, 38.45, 0.12, 2.15, 1.3, 1, 0.3, 1.05, kupfer, { bottom: true }));
  uhr(b, 34.5);
  for (const s of [-1, 1]) F.extrude(arch(s * 1.55, 0.3, 34.3, 0.8, lod ? 3 : 5), 0, 0.02, tief, FLACH);
  // der kleine Erker mit seinem grünen Dach, unten der Wehrschacht
  F.extrude([[-0.9, 28.2], [-0.62, 28.2], ...Array.from({ length: (lod ? 3 : 7) + 1 }, (_, i) => { const a = Math.PI - (i / (lod ? 3 : 7)) * Math.PI; return [Math.cos(a) * 0.62, 28.55 + Math.sin(a) * 0.62]; }), [0.62, 28.2], [0.9, 28.2], [0.9, 32.4], [-0.9, 32.4]], 0, 0.75, putz, { caps: 'f', bottom: true });
  F.rect(0, 28.2, 0.012, 1.24, 0.98, tief);
  F.rect(0, 30.6, 0.765, 0.3, 0.85, tief);
  b.dach(() => F.frust(0, 32.4, 0.4, 2.1, 1.1, 1.9, 0.5, 0.3, kupfer, { bottom: true }));
  // die Fenster
  for (const s of [-1, 1]) { F.rect(s * 2.6, 29.55, 0.015, 0.95, 1.2, quader); F.rect(s * 2.6, 29.7, 0.03, 0.65, 0.9, s < 0 ? klappe : tief); }
  F.rect(0, 24.7, 0.015, 1.6, 2.25, quader);
  F.rect(0, 24.9, 0.03, 1.2, 1.85, klappe);
  for (const [x, y] of [[2.1, 22.3], [2.1, 18.6], [1.37, 14.9]]) for (const s of [-1, 1]) luke(b, s * x, y, 0.65, 1.25);
  luke(b, -0.5, 8.7, 1, 1.85);
  if (lod) return;
  for (let i = -1; i < 2; i++) F.rect(-0.5 + i * 0.28, 8.75, 0.06, 0.04, 1.6, eisen);
  // dunkle Streifen, wo der Regen über die Stufen läuft
  for (const [x, oben, w, h, stark] of [[3.45, 38.4, 0.75, 4.6, 0.62], [3.75, 33.8, 0.36, 4.2, 0.42], [2.95, 36.8, 0.3, 3.2, 0.4], [-3, 38.2, 0.7, 2.6, 0.5], [-2.3, 39.4, 0.45, 2.4, 0.55], [-3.7, 37.2, 0.5, 2.3, 0.45], [-4.6, 35.9, 0.55, 1.6, 0.35], [4.7, 35.9, 0.5, 2.4, 0.35], [1.75, 40.4, 0.55, 1.7, 0.5], [-1.55, 40.4, 0.4, 2, 0.45], [-5.5, 34.9, 0.5, 1.5, 0.3], [0.1, 41.8, 0.8, 1.7, 0.4], [1.75, 33, 0.35, 2.4, 0.3], [-1.8, 33, 0.3, 1.8, 0.25]]) flach(b, [[-w / 2, 0], [w / 2, 0], [w * 0.28, -h], [-w * 0.2, -h * 0.86]].reverse(), x, oben, 0.014, mix(putz, schliere, Math.min(1, stark * 1.45)));
}

// ---- 6: das kleine Haus rechts neben dem Tor -----------------------------------------------------------------------------------------------
function kleineshaus(b) {
  const { blass, oliv, braunrot, ziegeldunkel, sims, rahmen } = FARBE;
  const r = BREIT.klein / 2;
  haus(b, { r, traufe: 8.3, first: 14.6, wand: blass, dach: ziegeldunkel, sims, vor: 0.55, kehle: 0.7 }, y => {
    for (const [yy, h] of [[1.2, 1.7], [5.3, 1.35]]) for (const x of [-1.6, 0.05, 1.7]) fenster(b, [x, yy, 0.78, h], { rahmen, rand: 0.1, laden: oliv, lw: 0.36 });
    fenster(b, [-1.7, 3.75, 0.45, 0.7], { rahmen, quer: 0 });
    schleppgaube(b, [0.2, y(-0.9), -0.9], { w: 4.2, h: 1.55, n: 3, wand: braunrot, dach: ziegeldunkel, fw: 0.68, steil: 1.03 });
  });
  rohr(b, -r + 0.1, 0, 7.7);
}

// ---- 7: das rosa Haus --------------------------------------------------------------------------------------------------------------------
function rosahaus(b) {
  const { F, G, lod } = b;
  const { rosa, braunrot, ziegeldunkel, rahmen, sockel, glas, holz, tief, weiss } = FARBE;
  const r = BREIT.rosa / 2;
  haus(b, { r, traufe: 9.7, first: 15.9, wand: rosa, dach: ziegeldunkel, sims: braunrot, vor: 0.85, kehle: 0.3 }, y => {
    for (const yy of [4, 7]) for (let i = 0; i < 4; i++) {
      const x = -2.5 + i * 1.66;
      fenster(b, [x, yy, 0.74, 1.5], { rahmen, rand: 0.1, laden: braunrot, lw: 0.38 });
      leiste(b, x, yy + 1.68, 1.1, 0.16, 0.2, rahmen);
    }
    // die Köpfe der Sparren unter dem Dach
    if (!lod) for (let i = 0; i < 9; i++) F.box(-3.1 + i * 0.775, 9.12, 0.36, 0.16, 0.24, 0.66, braunrot, { skip: 'k', bottom: true });
    // unten grauer Putz, links und rechts eine Tür, in der Mitte das Schaufenster
    F.box(0, 0, 0.03, 2 * r - 0.02, 3.05, 0.06, sockel, { skip: 'kb' });
    F.box(0, 3.05, 0.08, 2 * r - 0.02, 0.2, 0.2, rahmen, { skip: 'k', bottom: true });
    for (const x of [-2.45, 2.5]) F.rect(x, 0.05, 0.075, 0.95, 2.25, tief);
    F.box(0, 0.65, 0.08, 3, 1.85, 0.08, holz, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) G.rect(s * 0.73, 0.75, 0.13, 1.32, 1.65, glas, { licht: true });
    schleppgaube(b, [0.2, y(-1.3), -1.3], { w: 3.4, h: 1.6, n: 3, wand: weiss, dach: ziegeldunkel, fw: 0.66, steil: 0.98 });
    kamin(b, [-2.2, -5], y(-5) - 0.5, 17.8, 0.9, weiss);
  });
  rohr(b, r - 0.05, 0, 9.3);
}

// ---- 8: das beige Haus am Ende der Zeile ------------------------------------------------------------------------------------------------------
function giebelhaus(b) {
  const { F, G, lod } = b;
  const { beige, petrol, rahmen, ziegeldunkel, ziegel, kreuz, bretter, fuge, tief, glas, dunkel, kamin: grau, sims } = FARBE;
  const r = BREIT.giebel / 2;
  const T = -TIEF / 2;
  haus(b, { r, traufe: 8.7, first: 16.7, wand: beige, dach: ziegeldunkel, sims, vor: 0.45, kehle: 0.35, rechts: 0.35 }, y => {
    for (const yy of [3.5, 6.35]) for (const x of [-2.55, 0, 2.55]) fenster(b, [x, yy, 0.95, 1.4], { rahmen, laden: petrol, lw: 0.5, holz: kreuz, bank: dunkel });
    // die oberen Geschosse stehen etwas vor
    F.box(0, 5.55, 0.03, 2 * r - 0.02, 0.2, 0.08, sims, { skip: 'kr', bottom: true });
    const gitter = (x, w) => {
      F.box(x, 0.55, 0.03, w, 2.05, 0.08, kreuz, { skip: 'k', bottom: true });
      const n = lod ? 1 : 3;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) G.rect(x + ((i + 0.5) / n - 0.5) * (w - 0.1), 0.62 + (j * 1.93) / n, 0.08, (w - 0.1) / n - 0.07, 1.93 / n - 0.07, glas, { licht: true });
    };
    gitter(-0.1, 1.7);
    gitter(2.5, 1.9);
    F.rect(-2.75, 0.03, 0.02, 1.2, 2.55, tief);
    for (const x of [-2.5, 0.3, 2.9]) giebelgaube(b, [x, y(-1), -1], { w: 1.5, h: 1.35, giebel: 0.7, wand: beige, dach: ziegel, rahmen });
    kamin(b, [-1.6, -4.6], y(-4.6) - 0.5, 17.4, 0.75, grau);
    kamin(b, [1.5, -5], y(-5) - 0.5, 18, 0.85, grau);
    // rechts der Giebel: verputzt bis zum Dach, oben senkrechte Bretter
    b.at(r, 0, T, Math.PI / 2, () => {
      const o = { rahmen, laden: petrol, holz: kreuz, bank: dunkel };
      for (const [yy, xs] of [[3.5, [-4.4, -2.2, 3.7]], [6.35, [-4.4, -2.2, 3.7]], [9.15, [-2.9, -0.95, 1.5, 3.4]]]) for (const x of xs) fenster(b, [x, yy, 1.05, 1.4], { ...o, lw: yy > 9 ? 0.32 : 0.46, zu: x === 3.4 });
      const HOLZ0 = 11.1;
      const halb = yy => 6 - (yy - y(0) + 0.05) / ((16.7 - 8.7) / 6.45);
      F.extrude([[-halb(HOLZ0), HOLZ0], [halb(HOLZ0), HOLZ0], [0, 16.6]], 0, 0.1, bretter, { caps: 'f', bottom: true });
      if (!lod) for (let x = -3.9; x < 4; x += 0.33) { const h = 16.45 - Math.abs(x) * ((16.7 - 8.7) / 6.45) - HOLZ0 - 0.05; if (h > 0.4) F.rect(x, HOLZ0 + 0.04, 0.112, 0.05, h, fuge); }
      for (const [yy, xs] of [[11.75, [-2.5, -1.25, 0, 1.25, 2.5]], [13.95, [-0.6, 0.6]]]) for (const x of xs) { F.rect(x, yy, 0.125, 0.86, 1.2, kreuz); for (const s of [-1, 1]) G.rect(x + s * 0.2, yy + 0.08, 0.14, 0.33, 1.04, glas, { licht: b.brennt(x, yy) }); }
      gitter(-1.4, 1.5);
    });
    for (const s of [-1, 1]) {
      const p = [[s > 0 ? 0.45 : -TIEF, s > 0 ? 8.7 : y(0)], [T, 16.7]];
      const [[z0, y0], [z1, y1]] = p;
      b.at(r + 0.24, 0, 0, Math.PI / 2, () => F.extrude(outward([[-z0, y0 - 0.32], [-z0, y0 - 0.02], [-z1, y1 - 0.02], [-z1, y1 - 0.34]]), -0.02, 0.09, dunkel, { bottom: true }));
    }
    F.quad([r, y(0) - 0.06, -TIEF], [r + 0.3, y(0) - 0.06, -TIEF], [r + 0.3, 16.6, T], [r, 16.6, T], dunkel);
    F.quad([r, 16.6, T], [r + 0.3, 16.6, T], [r + 0.3, 8.6, 0.45], [r, 8.6, 0.45], dunkel);
  });
  rohr(b, r - 0.12, 0, 8.4);
}

const TEILE = { barock: barockhaus, rot: roteshaus, weiss: weisseshaus, gelb: gelbeshaus, klein: kleineshaus, rosa: rosahaus, giebel: giebelhaus };
export const marktRavensburg = bauwerk(46.7, 9.3, 28, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  for (const [name, bau] of Object.entries(TEILE)) b.at(MITTE[name], 0, 0, 0, () => bau(b));
  b.at(MITTE.tor, 0, TOR.z, 0, () => obertor(b));
}));

// ---- Der Mehlsack, der weiße Rundturm über der Altstadt, steht hinter den Häusern ------------------------------------------------------------
export const mehlsack = bauwerk(6.4, 6.4, 34.8, b => b.xf([0, 0, -5 * S], [0, 0, 0], S, () => {
  const { F, lod } = b;
  const { putz, weiss, tief, quader, kappe, eisen } = FARBE;
  const wand = mix(putz, weiss, 0.6);
  const seg = lod ? 12 : 24;
  F.lathe(0, 0, 0, [[4.75, 0], [4.5, 6], [4.4, 43.6]], wand, { seg });
  F.lathe(0, 0, 0, [[4.45, 43.4], [4.62, 43.5], [4.62, 43.95], [4.45, 44.05]], tief, { seg });
  F.lathe(0, 0, 0, [[4.45, 43.9], [4.72, 44], [4.72, 49], [3.9, 49]], wand, { seg });
  // die Zinnen mit ihren Dächern aus Ziegeln
  for (let i = 0; i < 12; i++) b.at(0, 0, 0, (i * Math.PI) / 6, () => {
    F.box(0, 48.9, 4.18, 1.45, 1.5, 1, wand, { skip: 'bt' });
    b.dach(() => F.frust(0, 50.4, 4.2, 1.65, 1.3, 1.65, 0.2, 0.7, kappe, { bottom: true }));
  });
  b.at(0, 0, 0, 0, () => {
    for (const y of [23, 27.8, 31.6, 35.8, 40.3]) { F.rect(0, y - 0.15, 4.47, 0.95, 1.5, quader); F.rect(0, y, 4.49, 0.6, 1.2, tief); }
    for (const w of [-0.75, 0, 0.75]) b.at(0, 0, 0, w, () => F.rect(0, 45.7, 4.75, 0.6, 0.8, tief));
  });
  F.box(0, 49, 0, 0.12, 5.6, 0.12, eisen, { skip: 'b' });
}));

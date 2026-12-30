// Flensburg, der Nordermarkt, wie man ihn hinter dem Neptunbrunnen sieht: links der Schrangen mit seinen Bögen, daneben die drei
// weißen Giebelhäuser, das hohe Haus und das gelbe Giebelhaus, dahinter der Turm der Marienkirche und der rote Stufengiebel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz, die Häuser stehen bei z = 0.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const S = 1.15;
const SCHRANGEN = mix(mix(BACKSTEINE.gelbklinker[3], BACKSTEINE.backstein[2], 0.55), STEIN.bruch, 0.2); // gelbe und rote Steine gemischt
const TURM = mix(BACKSTEINE.backstein[2], BACKSTEINE.klinker[0], 0.35);
const SCHULE = mix(BACKSTEINE.backstein[1], LACK.weinrot, 0.3);
const FARBE = {
  weiss: PUTZ.weiss[0], rahmen: FASSADE.weiss, grau: mix(FASSADE.zink, FASSADE.weiss, 0.35), hell: mix(FASSADE.nebel, FASSADE.weiss, 0.4), sockel: mix(FASSADE.zink, FASSADE.kiesel, 0.4),
  braun: mix(DECKE.braun, P.ink, 0.45), orange: mix(DECKE.rot, DECKE.orange, 0.45), rotbraun: mix(DECKE.dunkelrot, P.ink, 0.22), ziegel: mix(DECKE.rot, DECKE.dunkelrot, 0.35), schiefer: mix(DECKE.schiefer, P.ink, 0.2),
  wange: mix(DECKE.dunkelrot, P.ink, 0.35), balken: mix(HOLZ.schwarz, P.ink, 0.5), holz: HOLZ.dunkel, blei: mix(DECKE.schiefer, DECKE.zinn, 0.4), brand: mix(BACKSTEINE.gelbklinker[3], STEIN.bruch, 0.62),
  ocker: mix(PUTZ.ocker[0], LACK.ocker, 0.3), blau: mix(LACK.kornblume, P.ink, 0.25), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(DUNKEL, STEIN.bruch, 0.15), creme: mix(STEIN.kalk, FASSADE.weiss, 0.25), eisen: mix(P.darkMetal, P.ink, 0.4), gold: P.gold, patina: P.patina,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss: wo jedes Haus beginnt und endet -----------------------------------------------------------------------------
const [X0, X1, X2, X3, X4, X5, X6] = [-19.4, -10.6, -3.4, 2.4, 7.6, 13.6, 19.2];
const HINTER = -1.2; // die Vorderwand des Schrangens steht hinter den Häusern

/** Fenster mit zwei Flügeln, unten bei y. rahmen: Farbe der Leiste ringsum, quer: Zahl der Querriegel, fein: noch ein senkrechter je Flügel. */
function fenster(b, x, y, w, h, rahmen, quer, fein) {
  const { F, G, lod } = b;
  const { rahmen: weiss, glas } = FARBE;
  F.box(x, y - 0.07, 0.02, w + 0.16, h + 0.14, 0.05, rahmen, { skip: 'k', bottom: true });
  F.rect(x, y, 0.06, w, h, weiss);
  const licht = b.brennt(x, y);
  if (lod) {
    for (const s of [-1, 1]) G.rect(x + s * w * 0.24, y + 0.1, 0.075, w * 0.4, h - 0.2, glas, { licht });
    return;
  }
  for (const s of [-1, 1]) {
    G.rect(x + s * w * 0.245, y + 0.08, 0.075, w * 0.42, h - 0.16, glas, { licht });
    if (fein) F.rect(x + s * w * 0.245, y + 0.08, 0.092, 0.035, h - 0.16, weiss);
  }
  for (let i = 1; i <= quer; i++) F.rect(x, y + (h * i) / (quer + 1) - 0.025, 0.09, w - 0.06, fein && i * 2 === quer + 1 ? 0.1 : 0.045, weiss);
}
/** Eiserner Anker in der Wand: ein Stab mit Querhaken. */
function anker(b, x, y, h = 0.7) {
  if (b.lod) return;
  b.F.box(x, y, 0.03, 0.07, h, 0.06, FARBE.eisen, { skip: 'k', bottom: true });
  b.F.box(x, y + h * 0.5, 0.05, 0.36, 0.07, 0.06, FARBE.eisen, { skip: 'k', bottom: true });
}
const spiegel = l => [...l, ...l.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; // von rechts über die Spitze nach links
/** Dach über einem Giebel: zwei Platten, dick t, von z0 bis z1. kante: rechte Hälfte des Umrisses, von der Traufe bis zur Spitze. */
const platten = (F, kante, t, z0, z1, farbe, o) => F.extrude([...spiegel(kante), ...spiegel(kante.map(([x, y]) => [x, y - t])).reverse()], z0, z1, farbe, o);

// ---- Der Schrangen -------------------------------------------------------------------------------------------------------------
function schrangen(b) {
  const { F, lod } = b;
  const { rahmen, holz, ziegel, tief, eisen, patina } = FARBE;
  const [r, lang, TR, FI] = [(X1 - X0) / 2, 14, 8, 14.4];
  const n = lod ? 5 : 12;
  const [innen, gelb] = [mix(SCHRANGEN, P.ink, 0.45), mix(SCHRANGEN, BACKSTEINE.gelbklinker[0], 0.4)];
  b.at((X0 + X1) / 2, 0, HINTER, 0, () => {
    // vorn der Giebel mit dem Bogen, links fünf Bögen, dahinter der dunkle Gang
    const tor = arch(-2.2, 2.75, 0, 3.4, n);
    F.extrude([[-r, 0], [r, 0], [r, TR], [0, FI], [-r, TR]], -0.6, 0, SCHRANGEN, { holes: [tor] });
    b.at(-r, 0, -lang / 2, -Math.PI / 2, () => {
      const bogen = [-5.45, -2.72, 0, 2.72, 5.3].map(x => arch(x, 2.05, 0, 3.05, n));
      F.extrude([[-lang / 2, 0], [lang / 2, 0], [lang / 2, TR], [-lang / 2, TR]], -0.6, -0.002, SCHRANGEN, { holes: bogen });
      for (const x of [-5.45, -2.72, 0, 2.72, 5.3]) {
        fenster(b, x, 5.55, 1.3, 1.75, rahmen, 3, true);
        F.box(x, 7.4, 0.03, 1.75, 0.16, 0.08, holz, { skip: 'k', bottom: true });
      }
      if (lod) return;
      for (const x of [-4.1, -1.35, 1.35, 4]) anker(b, x, 4.2, 0.6);
      // unter dem Dach die Reihe vorstehender Steine
      for (let i = 0; i < 34; i++) F.box(-lang / 2 + 0.2 + i * 0.41, TR - 0.55, 0.05, 0.2, 0.16, 0.12, SCHRANGEN, { skip: 'k', bottom: true });
    });
    F.box(-r + 1.95, 3.7, -lang / 2, 3.2, 0.2, lang - 1.2, tief, { skip: 't', bottom: true });
    F.box(-r + 3.65, 0, -lang / 2, 0.2, 3.9, lang - 1.2, innen, { skip: 'tb' });
    F.box(-r + 1.95, 0, -lang + 0.8, 3.1, 3.9, 0.3, innen, { skip: 'tb' });
    F.box(r - 0.3, 0, -lang / 2 - 0.3, 0.6, TR, lang - 0.6, SCHRANGEN, { skip: 'tblf' });
    b.at(0, 0, -lang, Math.PI, () => F.extrude([[-r, 0], [r, 0], [r, TR], [0, FI], [-r, TR]], -0.6, 0, SCHRANGEN));
    b.dach(() => platten(F, [[r + 0.32, TR - 0.42], [0, FI + 0.2]], 0.24, -lang - 0.06, 0.07, ziegel));
    // Lagen aus gelben Steinen zwischen den roten
    const lagen = [3.72, 4.1, 4.48, 4.86, 5.24, 7.98, 8.36, 8.74, 9.12, 11.7, 12.08, 12.46];
    for (const y of lagen) F.rect(0, y, 0.012, 2 * (y < TR ? r : (r * (FI - y)) / (FI - TR)) - 0.16, 0.15, gelb);
    b.at(-r, 0, -lang / 2, -Math.PI / 2, () => { for (const y of lagen.slice(0, 5)) F.rect(0, y, 0.012, lang - 0.1, 0.15, gelb); });
    // Fenster und ihre Stürze aus Holz
    for (const [x, y, w, h] of [[-1.85, 5.65, 1.7, 1.75], [2.35, 5.75, 1.7, 1.75], [0.25, 9.75, 1.4, 1.5], [2.35, 1.25, 1.5, 2.3]]) {
      fenster(b, x, y, w, h, rahmen, h > 2 ? 5 : 3, true);
      F.box(x, y + h + 0.12, 0.03, w + 0.55, 0.17, 0.09, holz, { skip: 'k', bottom: true });
    }
    for (const [x, y] of [[-3.95, 4.35], [0.3, 4.3], [4, 4.3], [0.25, 8], [-4, 7.5], [4, 7.5]]) anker(b, x, y, 0.62);
    // die Wetterfahne auf dem First
    F.rod([0, FI, -0.5], [0, FI + 2, -0.5], 0.05, eisen, { seg: 5, caps: true });
    F.extrude(outward([[0.05, FI + 1.35], [1, FI + 1.42], [0.86, FI + 1.62], [1, FI + 1.84], [0.05, FI + 1.84]]), -0.53, -0.47, patina);
    F.extrude(outward([[-0.05, FI + 1.56], [-1, FI + 1.52], [-1.16, FI + 1.6], [-1, FI + 1.68], [-0.05, FI + 1.64]]), -0.53, -0.47, eisen);
  });
}

// ---- Die Häuserzeile -----------------------------------------------------------------------------------------------------------
const [TRAUFE, TIEF, VOR] = [5.1, 8.6, 0.3]; // Dachkante und Tiefe der kleinen Häuser, Dachüberstand
/** Haus mit dem First längs zum Platz, von x0 bis x1: beide Dachflächen, Rückwand und die Wände unter den Dachenden. */
function laengsdach(b, r, unten, first, dach, wand, schraeg) {
  const { F } = b;
  const zf = -TIEF / 2;
  const k = (first - unten) / (VOR - zf);
  const y = z => unten + (VOR - z) * k;
  const xl = schraeg ? schraeg - 0.16 : -r;
  b.dach(() => {
    F.poly([[xl, y(-0.15), -0.15], [r, y(-0.15), -0.15], [r, first, zf], [-r, first, zf], ...(schraeg ? [[-r, y(HINTER), HINTER]] : [])], dach);
    F.quad([r, unten, -TIEF - VOR], [-r, unten, -TIEF - VOR], [-r, first, zf], [r, first, zf], dach);
  });
  F.quad([-r, unten, -TIEF - VOR], [r, unten, -TIEF - VOR], [r, unten, -TIEF], [-r, unten, -TIEF], wand);
  F.quad([r, 0, -TIEF], [-r, 0, -TIEF], [-r, unten, -TIEF], [r, unten, -TIEF], wand);
  for (const s of [-1, 1]) {
    const vorn = s < 0 && schraeg ? HINTER : 0;
    const p = [[0, vorn], [y(vorn) - 0.02, vorn], [first - 0.02, zf], [unten, -TIEF], [0, -TIEF]].map(([h, z]) => [s * (r - 0.01), h, z]);
    F.poly(s > 0 ? p.reverse() : p, wand);
  }
  return y;
}
/** Dachkante vor der Wand von xa bis xe: Überstand mit Untersicht, vorn die Rinne. */
function traufe(b, xa, xe, y, dach, rinne) {
  const { F } = b;
  b.dach(() => b.at((xa + xe) / 2, 0, 0, Math.PI / 2, () => F.extrude([[-VOR, y(VOR)], [0.15, y(-0.15)], [0.15, y(-0.15) - 0.24], [-VOR, y(VOR) - 0.14]], -(xe - xa) / 2, (xe - xa) / 2, dach, { bottom: true })));
  F.box((xa + xe) / 2, y(VOR) - 0.17, VOR + 0.06, xe - xa, 0.14, 0.14, rinne, { bottom: true });
}
/**
 * Eines der drei kleinen Häuser: weiße Wand mit vier Fenstern, in der Mitte ein Giebel bis unter den First.
 * h: { x0, x1, first, dach, kante, wange, breit (halbe Breite des Giebels), rand (rechte Hälfte des Giebels), leiste, schraeg }
 */
function giebelhaus(b, h) {
  const { F, lod } = b;
  const { weiss, sockel, glas, balken, rahmen } = FARBE;
  const r = (h.x1 - h.x0) / 2;
  const q = h.breit;
  b.at((h.x0 + h.x1) / 2, 0, 0, 0, () => {
    const xl = h.schraeg ? -r + 1.3 : -r;
    const y = laengsdach(b, r, TRAUFE, h.first, h.dach, weiss, h.schraeg && xl);
    const rand = h.rand.map(([px, py]) => [px, py - 0.2]);
    // die Vorderwand samt Giebel in einem Stück
    const hoehe = px => { const i = rand.findIndex(([a]) => a <= px); const [[xa, ya], [xe, ye]] = [rand[i - 1], rand[i]]; return ya + ((ye - ya) * (xa - px)) / (xa - xe); };
    const oben = [[q, y(0) - 0.24], [q, hoehe(q)], ...rand.filter(([px]) => px < q)];
    F.extrude([[xl, 0], [r, 0], [r, y(0) - 0.24], ...spiegel(oben), [xl, y(0) - 0.24]], -0.3, 0, weiss, FLACH);
    F.box(0, y(0) - 0.3, -1.6, 2 * q, hoehe(q) - y(0) + 0.3, 3.2, h.wange, { skip: 'tbkf' });
    b.dach(() => platten(F, h.rand, 0.16, VOR - (h.rand.at(-1)[1] - TRAUFE) / ((h.first - TRAUFE) / (VOR + TIEF / 2)) - 0.1, 0.2, h.dach));
    platten(F, h.rand.map(([px, py]) => [px + (px ? 0.03 : 0), py + 0.05]), 0.38, 0.02, 0.28, h.kante);
    traufe(b, xl - (h.schraeg ? 0.08 : 0), -q - 0.02, y, h.dach, h.rinne);
    traufe(b, q + 0.02, r, y, h.dach, h.rinne);
    F.box((xl + r) / 2, 0, 0.03, r - xl, 0.32, 0.08, sockel, { skip: 'kb' });
    // vier Fenster im ersten Stock, zwei im Giebel, darüber das kleine Loch
    const feld = (r - xl) / 4;
    for (let i = 0; i < 4; i++) fenster(b, xl + (i + 0.5) * feld, 2.95, feld * 0.62, 1.6, h.leiste, 2);
    for (const s of [-1, 1]) fenster(b, s * q * 0.47, 6.05, q * 0.52, 1.35, h.leiste, 2);
    F.extrude(circle(0.17, lod ? 5 : 9).map(([px, py]) => [px, h.rand.at(-1)[1] - 1.35 + py]), 0, 0.03, balken, { caps: 'f' });
    // unten die Schaufenster und die Tür
    for (const [i, t] of h.laden.entries()) {
      const x = xl + (i + 0.5) * ((r - xl) / h.laden.length);
      const w = ((r - xl) / h.laden.length) * (t ? 0.6 : 0.78);
      F.box(x, t ? 0.12 : 0.5, 0.05, w, t ? 2.05 : 1.65, 0.1, t || h.kante, { skip: 'k', bottom: true });
      b.G.rect(x, t ? 1.1 : 0.62, 0.11, w - 0.2, t ? 0.95 : 1.41, glas, { licht: true });
      if (!lod && !t) F.rect(x, 0.62, 0.125, 0.07, 1.41, rahmen);
    }
    if (!h.schraeg) return;
    // die abgeschrägte Ecke neben dem Schrangen
    const w = Math.hypot(1.3, HINTER);
    F.poly([[-r, 0, HINTER], [xl, 0, 0], [xl, y(0) - 0.24, 0], [-r, y(HINTER) - 0.24, HINTER]], weiss);
    F.rod([-r + 0.04, y(HINTER) - 0.06, HINTER + 0.02], [xl - 0.02, y(0.1) - 0.06, 0.12], 0.13, h.kante, { seg: 4, caps: true });
    b.at(-r + 0.65, 0, HINTER / 2, Math.atan2(HINTER, 1.3), () => { fenster(b, 0.1, 3, 0.6, 1.3, h.leiste, 2); F.box(0, 0.05, 0.02, w * 0.5, 2.05, 0.07, FARBE.hell, { skip: 'kb' }); });
  });
}
/** Schwarze Balken im Giebel des mittleren Hauses. */
function fachwerk(b, x, q, oben) {
  const { F, lod } = b;
  const { balken } = FARBE;
  b.at(x, 0, 0, 0, () => {
    const liegend = (y, w, h = 0.13) => F.box(0, y, 0.025, w, h, 0.07, balken, { skip: 'k', bottom: true });
    liegend(5.02, 2 * q + 0.1, 0.16);
    liegend(7.62, 2 * q - 0.02, 0.14);
    for (const px of [-q + 0.07, 0, q - 0.07]) F.box(px, 5.18, 0.02, 0.13, 2.44, 0.06, balken, { skip: 'ktb' });
    for (const s of [-1, 1]) F.box(s * 0.5, 7.76, 0.02, 0.12, oben - 8.5 - 0.1, 0.06, balken, { skip: 'ktb' });
    if (!lod) for (const s of [-1, 1]) F.extrude(outward([[s * (q - 0.14), 6.05], [s * (q - 0.14), 5.8], [s * q * 0.5, 5.18], [s * q * 0.62, 5.18]]), 0, 0.045, balken, { caps: 'f' });
  });
}
const geschweift = (q, y, first) => [[q + 0.3, y - 0.3], [q * 0.84, y + 0.12], [q * 0.56, y + 0.78], [q * 0.28, y + 1.62], [0, first]];
function haeuserzeile(b) {
  const { F, lod } = b;
  const { braun, orange, rotbraun, grau, weiss, wange, balken, blau, hell, blei } = FARBE;
  giebelhaus(b, { x0: X1, x1: X2, first: 10.8, dach: braun, kante: grau, rinne: hell, wange: weiss, breit: 2.05, rand: geschweift(2.05, 7.65, 10.3), leiste: blau, schraeg: true, laden: [0, balken, 0, 0] });
  giebelhaus(b, { x0: X2, x1: X3, first: 10.7, dach: orange, kante: balken, rinne: hell, wange, breit: 1.75, rand: [[2.1, 7.35], [0, 10.15]], leiste: balken, laden: [balken, 0, wange] });
  fachwerk(b, (X2 + X3) / 2, 1.75, 10.15);
  giebelhaus(b, { x0: X3, x1: X4, first: 10.6, dach: rotbraun, kante: weiss, rinne: hell, wange: weiss, breit: 1.7, rand: geschweift(1.7, 7.5, 9.8), leiste: blau, laden: [0, wange, 0] });
  // der graue Knauf auf dem ersten Giebel
  const x = (X1 + X2) / 2;
  F.rod([x, 10.25, 0.15], [x, 10.95, 0.15], 0.04, blei, { seg: 4 });
  F.ball(x, 11.3, 0.15, 0.2, blei, { ws: lod ? 5 : 8, hs: lod ? 3 : 6, sy: 2 });
}

/** Das hohe weiße Haus: unten drei Bögen, darüber zweimal drei Fenster mit flachem Bogen, links die gelbgraue Brandmauer. */
function hohesHaus(b) {
  const { F, G, lod } = b;
  const { weiss, grau, hell, glas, ziegel, brand, rahmen, sockel, balken } = FARBE;
  const [r, TR, FI] = [(X5 - X4) / 2, 10, 14.3];
  const n = lod ? 3 : 7;
  b.at((X4 + X5) / 2, 0, 0, 0, () => {
    const y = laengsdach(b, r, TR, FI, ziegel, brand);
    traufe(b, -r - 0.03, r + 0.03, y, ziegel, hell);
    F.rect(0, 0, 0, 2 * r, y(0) - 0.2, weiss);
    // das Erdgeschoss, darüber das Gesims
    F.box(0, 0, 0.04, 2 * r - 0.04, 3.4, 0.1, grau, { skip: 'k' });
    F.box(0, 3.4, 0.08, 2 * r - 0.02, 0.18, 0.24, hell, { skip: 'k', bottom: true });
    F.box(0, TR - 0.28, 0.06, 2 * r - 0.02, 0.24, 0.2, hell, { skip: 'k', bottom: true });
    F.box(0, 0, 0.06, 2 * r - 0.02, 0.3, 0.12, sockel, { skip: 'kb' });
    for (const i of [-1, 0, 1]) {
      const x = i * 1.85;
      F.extrude(flachbogen(x, 1.4, 0.3, 2.45, 0.3, n), 0.09, 0.12, balken, { caps: 'f' });
      G.extrude(flachbogen(x, 1.14, i ? 0.8 : 1.3, i ? 1.8 : 1.3, 0.24, n), 0.12, 0.135, glas, { ...FLACH, licht: true });
      for (const [yf, h] of [[4.25, 2.1], [7.2, 1.7]]) {
        F.extrude(flachbogen(x, 1.34, yf - 0.1, h + 0.34, 0.34, n), 0, 0.07, hell, { caps: 'f' });
        F.extrude(flachbogen(x, 1.06, yf, h, 0.24, n), 0.07, 0.085, rahmen, FLACH);
        G.extrude(flachbogen(x, 0.92, yf + 0.07, h - 0.14, 0.22, n), 0.085, 0.1, glas, { ...FLACH, licht: b.brennt(x, yf) });
        F.rect(x, yf, 0.115, 0.1, h - 0.02, rahmen);
        F.box(x, yf - 0.24, 0.07, 1.5, 0.14, 0.2, hell, { skip: 'k', bottom: true });
        if (!lod) for (const t of [0.34, 0.68]) F.rect(x, yf + h * t, 0.118, 1, 0.05, rahmen);
      }
    }
    // die Brandmauer mit ihrem Fenster und dem Dachrand
    b.at(-r, 0, 0, -Math.PI / 2, () => {
      fenster(b, -3.3, 11, 0.95, 1.35, rahmen, 1);
      if (!lod) F.rect(-5.7, 10.9, 0.02, 0.6, 0.8, balken);
    });
  });
}

/** Das gelbe Giebelhaus rechts, ein Stück zurück: weißer Rand, Fenster unter doppelten Bögen. Links steckt es hinter dem hohen Haus. */
function gelbesHaus(b) {
  const { F, lod } = b;
  const { ocker, hell, braun, rahmen, balken, sockel } = FARBE;
  const [r, TR, FI, tief] = [4, 6, 11.4, 6.6];
  const x = X6 - r;
  const links = X5 - x; // hier beginnt das hohe Haus
  const n = lod ? 4 : 8;
  b.at(x, 0, -4, 0, () => {
    const k = (FI - TR) / r;
    const wand = [[links, 0], [r, 0], [r, TR], [0, FI], [links, FI + links * k]];
    F.extrude(wand, -0.3, 0, ocker, { caps: 'f' });
    b.at(0, 0, -tief, Math.PI, () => F.extrude(wand.map(([px, py]) => [-px, py]), -0.3, 0, ocker, { caps: 'f' }));
    F.box(r - 0.15, 0, -tief / 2, 0.3, TR, tief - 0.6, ocker, { skip: 'tbfkl' });
    b.dach(() => F.extrude(outward([[links, FI + links * k], [0, FI], [r + 0.22, TR - 0.22 * k], [r + 0.22, TR - 0.22 * k + 0.22], [0, FI + 0.24], [links, FI + links * k + 0.24]]), -tief - 0.1, 0.1, braun));
    F.extrude(outward([[links, FI + links * k - 0.12], [0, FI - 0.12], [r + 0.24, TR - 0.24 * k - 0.12], [r + 0.24, TR - 0.24 * k + 0.24], [0, FI + 0.28], [links, FI + links * k + 0.28]]), 0.02, 0.16, hell, { bottom: true });
    F.box((links + r) / 2, 0, 0.03, r - links, 0.4, 0.08, sockel, { skip: 'kb' });
    // die weißen Bögen, immer zwei nebeneinander, darunter das Fenster
    const bogen = (px, y, q) => { for (const s of [-1, 1]) F.extrude(outward([...arch(px + s * q * 0.5, q + 0.06, y, q * 0.5 + 0.1, n)]), 0, 0.05, hell, { caps: 'f', holes: [arch(px + s * q * 0.5, q - 0.16, y + 0.001, q * 0.5 - 0.01, n)] }); };
    const reihe = (y, h, q, orte) => { for (const px of orte) { if (!lod) bogen(px, y + h + 0.12, q); fenster(b, px, y, q * 1.05, h, rahmen, 1); } };
    fenster(b, 0, 8.7, 0.7, 1, rahmen, 1);
    F.box(0, 8.42, 0.05, 1.1, 0.12, 0.1, hell, { skip: 'k', bottom: true });
    reihe(6.3, 0.9, 0.74, [-0.05, 1.7]);
    reihe(3.75, 1.35, 0.8, [-0.4, 1.35, 3]);
    F.box(0.4, 0.1, 0.03, 1.15, 2.4, 0.1, balken, { skip: 'kb' });
    F.extrude(arch(0.4, 1.6, 2.5, 0.8, n), 0, 0.06, hell, { caps: 'f' });
    fenster(b, 2.4, 0.95, 1.3, 1.5, rahmen, 1);
  });
}

// ---- Dahinter: die Marienkirche und der Stufengiebel -----------------------------------------------------------------------------
/** Das Zifferblatt: schwarzer Ring mit goldenen Strichen auf hellem Feld. */
function zifferblatt(b, y, r) {
  const { F, lod } = b;
  const { creme, gold, balken } = FARBE;
  const kreis = (q, n) => circle(q, n).map(([px, py]) => [px, y + py]);
  const n = lod ? 10 : 20;
  F.rect(0, y - r * 1.12, 0.02, r * 2.24, r * 2.24, creme);
  F.extrude(kreis(r, n), 0.02, 0.05, gold, { caps: 'f' });
  F.extrude(kreis(r * 0.92, n), 0.05, 0.06, balken, FLACH);
  if (!lod) for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; b.xf([r * 0.7 * Math.sin(a), y + r * 0.7 * Math.cos(a), 0.072], [0, 0, -a], 1, () => F.rect(0, -r * 0.17, 0, r * 0.13, r * 0.34, gold)); }
  F.extrude(outward([[-0.04, y - 0.05], [0.05, y - 0.05], [0.24, y + r * 0.74], [0.16, y + r * 0.76]]), 0.075, 0.09, gold, FLACH);
  F.extrude(outward([[0.02, y - 0.06], [0.02, y + 0.06], [-r * 0.62, y - 0.02], [-r * 0.62, y - 0.1]]), 0.075, 0.1, gold, FLACH);
}
function kirchturm(b) {
  const { F, lod } = b;
  const { blei, creme, tief, gold, eisen, glas } = FARBE;
  const [r, KRANZ, GIEBEL, KRONE, KUGEL] = [2.75, 14.7, 19.3, 27.3, 32.2];
  b.at(X1 + r + 0.05, 0, TIEF * -1 - 0.5 - r, 0, () => {
    F.box(0, 0, 0, 2 * r, KRANZ, 2 * r, TURM, { skip: 'tb' });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      // vier Giebel aus Backstein, dahinter die kleinen Dächer aus Blei
      b.dach(() => F.extrude([[-r, KRANZ], [r, KRANZ], [0, GIEBEL]], 0, r - 0.2, blei, { caps: '' }));
      F.extrude([[-r, KRANZ], [r, KRANZ], [0, GIEBEL]], r - 0.25, r, TURM, { caps: 'f' });
      platten(F, [[r + 0.08, KRANZ - 0.06], [0, GIEBEL + 0.1]], 0.36, r - 0.3, r + 0.1, blei, { bottom: true });
      b.at(0, 0, r, 0, () => {
        F.box(0, KRANZ - 0.2, 0.04, 2 * r + 0.1, 0.2, 0.1, TURM, { skip: 'k', bottom: true });
        F.rect(0, KRANZ - 0.62, 0.012, 2 * r - 0.3, 0.3, creme);
        if (!lod) for (let k = 0; k < 12; k++) F.box((k - 5.5) * 0.44, KRANZ - 0.66, 0.03, 0.15, 0.38, 0.05, TURM, { skip: 'k', bottom: true });
        zifferblatt(b, KRANZ + 0.95, 0.72);
        F.box(0, KRANZ + 1.95, 0.02, 0.36, 1.7, 0.03, creme, { skip: 'k' });
        for (const s of [-1, 1]) F.extrude(arch(s * 0.62, 0.3, KRANZ + 1.95, 0.95, lod ? 3 : 6), 0, 0.02, tief, FLACH);
        // zwei hohe Schallöffnungen, oben ein rundes Fenster
        for (const s of [-1, 1]) {
          F.extrude(arch(s * 1.12, 1.16, 9.3, 4.55, lod ? 4 : 8, true), 0, 0.03, creme, { caps: 'f' });
          F.extrude(circle(0.38, lod ? 6 : 12).map(([px, py]) => [s * 1.12 + px, 12.95 + py]), 0.03, 0.05, glas, { caps: 'f' });
          F.extrude(arch(s * 1.12, 0.8, 9.3, 3.05, lod ? 4 : 9), 0.03, 0.05, tief, { caps: 'f' });
          if (!lod) for (let k = 0; k < 7; k++) F.box(s * 1.12, 9.5 + k * 0.36, 0.08, 0.74, 0.07, 0.1, blei, { skip: 'k', bottom: true });
        }
      });
    });
    // der achteckige Helm, eine Kante zeigt nach vorn
    const acht = q => ngon(8, q, Math.PI / 2);
    b.dach(() => loft(F, [[acht(2.7), KRANZ + 0.2], [acht(2.08), GIEBEL], [acht(1.42), 22.7], [acht(0.5), KRONE]], blei));
    loft(F, [[acht(0.56), KRONE - 0.3], [acht(0.6), KRONE + 0.5]], blei, { bottom: true });
    b.dach(() => loft(F, [[acht(0.42), KRONE + 0.5], [acht(0.12), KUGEL]], blei));
    if (!lod) {
      for (let i = 0; i < 8; i++) b.at(0, 0, 0, ((i + 0.5) * Math.PI) / 4, () => {
        F.box(0, KRONE + 0.2, 0.55, 0.1, 0.95, 0.1, blei, { bottom: true }); // die Zacken der Krone
        F.extrude([[-0.27, 22.4], [0.27, 22.4], [0, 23.5]], 1, 1.48, blei, { caps: 'f' });
        F.extrude([[-0.15, 22.5], [0.15, 22.5], [0, 23.15]], 1.48, 1.5, tief, FLACH);
      });
      F.cyl(0, 30.2, 0, 0.3, 0.3, 0.14, blei, { seg: 8, bottom: true });
    }
    F.ball(0, KUGEL + 0.15, 0, 0.27, gold, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    F.rod([0, KUGEL + 0.3, 0], [0, KUGEL + 1.75, 0], 0.045, eisen, { seg: 4, caps: true });
    F.box(0, KUGEL + 1, 0, 0.72, 0.07, 0.07, eisen, { bottom: true });
    F.extrude(outward([[-0.12, 1.62], [0.16, 1.62], [0.34, 1.86], [0.3, 2.12], [0.2, 1.94], [-0.06, 1.9], [-0.24, 2.2], [-0.5, 2.16], [-0.42, 1.86]].map(([px, py]) => [px, KUGEL + py])), -0.05, 0.05, gold); // der Hahn
  });
}
/** Der rote Stufengiebel hinter den Dächern: Spitzbogen mit drei Fenstern, helle Platten auf den Stufen. */
function stufengiebel(b) {
  const { F, G, lod } = b;
  const { schiefer, grau, glas, rahmen } = FARBE;
  const [r, unten, oben, tief] = [2.7, 12.4, 18, 4.6];
  b.at(14.3, 0, -9.4, 0, () => {
    const n = 5;
    const stufe = i => [r - (i * (r - 0.42)) / n, unten + ((i + 1) * (oben - unten)) / (n + 1)];
    const rand = Array.from({ length: n + 1 }, (_, i) => { const [q, y] = stufe(i); return [[q, i ? stufe(i - 1)[1] : 0], [q, y]]; }).flat();
    F.extrude([...rand, ...rand.map(([px, py]) => [-px, py]).reverse()], -0.6, 0, SCHULE);
    for (let i = 0; i <= n; i++) {
      const [q, y] = stufe(i);
      if (i === n) F.box(0, y, -0.3, 2 * q + 0.24, 0.14, 0.84, grau, { bottom: true });
      else for (const s of [-1, 1]) F.box(s * (q - (r - 0.42) / n / 2 + 0.05), y, -0.3, (r - 0.42) / n + 0.1, 0.12, 0.84, grau, { bottom: true });
    }
    F.box(0, 0, -tief / 2 - 0.6, 2 * r - 0.3, unten - 0.2, tief, SCHULE, { skip: 'tbf' });
    b.dach(() => F.extrude([[-r - 0.1, unten - 0.2], [r + 0.1, unten - 0.2], [0, 16.7]], -tief - 0.7, -0.6, schiefer, { caps: '' }));
    b.at(0, 0, -tief - 0.6, Math.PI, () => F.extrude([[-r + 0.15, unten - 0.2], [r - 0.15, unten - 0.2], [0, 16.5]], -0.1, 0, SCHULE, FLACH));
    // der Spitzbogen als Leiste, darin drei Fenster und das runde Loch
    const spitz = (q, h) => [[q, 11], [q, 13.6], [q * 0.8, 13.6 + h * 0.45], [q * 0.45, 13.6 + h * 0.8], [0, 13.6 + h]];
    F.extrude([...spiegel(spitz(1.62, 2.5)), ...spiegel(spitz(1.42, 2.25)).reverse()], 0, 0.1, mix(SCHULE, P.ink, 0.25), { caps: 'f' });
    for (const [x, w, h] of [[0, 0.62, 1.5], [-0.86, 0.36, 1.25], [0.86, 0.36, 1.25]]) {
      F.extrude(flachbogen(x, w, 12.5, h, 0.14, lod ? 2 : 5), 0, 0.03, rahmen, { caps: 'f' });
      G.extrude(flachbogen(x, w - 0.12, 12.56, h - 0.12, 0.12, lod ? 2 : 5), 0.03, 0.045, glas, { ...FLACH, licht: b.brennt(x, 12) });
      if (!lod && !x) F.rect(0, 12.56, 0.06, 0.06, 1.34, rahmen);
    }
    F.extrude(circle(0.24, lod ? 5 : 10).map(([px, py]) => [px, 15.1 + py]), 0, 0.03, mix(SCHULE, P.ink, 0.55), { caps: 'f' });
  });
}

export const nordermarktFlensburg = klinker(bauwerk(45, 18.4, 40.2, b => b.xf([0, 0, -0.55], [0, 0, 0], S, () => {
  schrangen(b);
  haeuserzeile(b);
  hohesHaus(b);
  gelbesHaus(b);
  kirchturm(b);
  stufengiebel(b);
})), SCHRANGEN, TURM, SCHULE);

// Riedlingen, der Marktplatz am Riedlinger Georg: rechts das Haus Marktplatz 9 mit seinem Eckerker, vor dem der Brunnen steht, links zwei
// der Fachwerkgiebel von gegenüber, das Haus Lange Straße 2 mit den grünen Läden und Marktplatz 18.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Häuser stehen vorn bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, outward, spire } from './wahrzeichen-formen.js';
import { achteck } from './ortsbild-kirchen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { fenster } from './ortsbild-goerlitz.js';
import { brett, pfosten, riegel, strebe } from './ortsbild-fritzlar.js';

const FARBE = {
  rueck: mix(FASSADE.schieferhell, FASSADE.kiesel, 0.35), // Rückwände, eigener Ton: So merkt die Prüfung, wenn vorn eine Wand fehlt
  weiss: PUTZ.weiss[0], rot: mix(mix(LACK.weinrot, LACK.geranie, 0.1), P.ink, 0.24), gruen: mix(mix(LACK.tanne, LACK.see, 0.32), P.ink, 0.14), gewaende: mix(LACK.taube, FASSADE.schiefer, 0.6), hellgrau: mix(FASSADE.zink, FASSADE.kiesel, 0.45), laden: mix(LACK.taube, FASSADE.blech, 0.5),
  putz: mix(mix(FASSADE.kalk, FASSADE.kiesel, 0.5), FASSADE.rosenstein, 0.2), sockel: mix(FASSADE.travertin, FASSADE.muschel, 0.55), leiste: PUTZ.weiss[0], braun: mix(HOLZ.schwarz, LACK.weinrot, 0.3), holz: mix(FASSADE.weiss, FASSADE.frost, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(DUNKEL, HOLZ.schwarz, 0.4),
  moos: mix(mix(DECKE.braun, DECKE.schindel, 0.45), DECKE.gras, 0.12), ziegel: mix(DECKE.dunkelrot, DECKE.braun, 0.66), rotdach: mix(DECKE.rot, DECKE.hellrot, 0.35), blech: mix(FASSADE.schiefer, P.ink, 0.3), tuer: mix(HOLZ.laerche, P.ink, 0.15), gelb: LACK.sonne, stahl: FASSADE.stahl, markise: mix(FASSADE.kiesel, FASSADE.blech, 0.4),
};
const TIEF = 13.2;
const FLACH = { caps: 'f', sides: false };

// ---- Was alle Häuser gemeinsam haben -----------------------------------------------------------------------------------------------------
/** Fensterladen vor der Wand, mit zwei Querleisten. */
export function klappe(b, x, y, w, h, farbe) {
  b.F.box(x, y, 0.06, w, h, 0.08, farbe, { skip: 'k', bottom: true });
  if (!b.lod) for (const q of [0.14, 0.78]) b.F.box(x, y + h * q, 0.105, w - 0.08, 0.09, 0.03, mix(farbe, P.ink, 0.18), { skip: 'klr', bottom: true });
}
/** Fenster mit weißen Flügeln im farbigen Rahmen, daneben die offenen Läden. o: { rahmen, laden, lw, quer } */
function licht(b, x, y, w, h, o) {
  fenster(b, x, y, w, h, { rahmen: o.rahmen, rand: 0.11, holz: FARBE.holz, quer: o.quer ?? 1 });
  if (o.laden) for (const s of [-1, 1]) klappe(b, x + s * (w / 2 + 0.13 + o.lw / 2), y - 0.05, o.lw, h + 0.1, o.laden);
}
/** Das Dach eines Giebelhauses mit dem First nach hinten. o: { r, traufe, first, z (Giebelwand), dach, verge, aus } */
function giebeldach(b, o) {
  const { F } = b;
  const { r, traufe, first, z, dach, verge, aus = 0.4 } = o;
  const k = (first - traufe) / r;
  const [zv, zh] = [z + 0.42, -TIEF - 0.15];
  for (const s of [-1, 1]) {
    const x = s * (r + (s < 0 ? aus : o.rechts ?? aus));
    const y = first - Math.abs(x) * k;
    const seite = p => (s < 0 ? p : [...p].reverse());
    b.dach(() => F.quad(...seite([[x, y + 0.16, zh], [x, y + 0.16, zv], [0, first + 0.16, zv], [0, first + 0.16, zh]]), dach));
    brett(b, [[x, y + 0.13], [0, first + 0.13]].sort((p, q) => p[0] - q[0]), 0.36, zv - 0.1, zv + 0.03, verge);
    // die Untersicht vor dem Giebel und neben der Wand, an der Traufe die Rinne
    F.quad(...seite([[x, y, zv - 0.1], [x, y, z - 0.1], [0, first, z - 0.1], [0, first, zv - 0.1]]), FARBE.tief);
    const u = s * (r - 0.02);
    F.quad(...seite([[x, y, z], [x, y, zh], [u, first - Math.abs(u) * k, zh], [u, first - Math.abs(u) * k, z]]), FARBE.tief);
    F.box(x + s * 0.02, y - 0.04, (zv - 0.14 + zh) / 2, 0.16, 0.18, zv - 0.14 - zh, FARBE.blech, { bottom: true });
  }
}
/** Eine Wand mit Giebel als Fläche: unten von y0 an, oben bis in die Untersicht, gut 10 cm unter der Dachfläche. */
const giebelwand = (r, y0, traufe, first) => outward([[-r, y0], [r, y0], [r, traufe + 0.04], [0, first + 0.04], [-r, traufe + 0.04]]);
/** Zwei Streben, die vom Pfosten schräg nach unten laufen, dazu oben zwei kurze, wo unter dem Dach Platz ist. */
function mann(b, x, y0, y1, farbe, weit) {
  const h = y1 - y0;
  const w = 0.62;
  for (const s of [-1, 1]) {
    strebe(b, x + s * (w + 0.1), y0, x + s * 0.2, y0 + h * 0.6, farbe, 0.17);
    if (!b.lod && Math.abs(x + s * w * 0.8) + 0.2 < weit(y1)) strebe(b, x + s * 0.16, y0 + h * 0.66, x + s * w * 0.8, y1, farbe, 0.15);
  }
}
/** Ein Band Fachwerk von y0 bis y1: Schwelle, Pfosten, in der Mitte der Riegel. weit(y): halbe Breite des Giebels in dieser Höhe */
function band(b, y0, y1, weit, o) {
  const { farbe, pf = [], maenner = [], riegelhoehe = 0.52, luecke } = o;
  riegel(b, -weit(y0) - 0.02, weit(y0) + 0.02, y0 - 0.17, 0.34, farbe, 0.12);
  // ein Pfosten endet am Balken darüber oder schon vorher unter dem Dach
  const k = (weit(y0) - weit(y1)) / (y1 - y0);
  for (const x of [...pf, ...maenner]) pfosten(b, x, y0 + 0.17, Math.min(y1 - 0.17, y0 + (weit(y0) - Math.abs(x) - 0.16) / k), farbe, 0.24);
  for (const x of maenner) mann(b, x, y0 + 0.17, y1 - 0.17, farbe, weit);
  const y = y0 + (y1 - y0) * riegelhoehe;
  const e = weit(y) + 0.02;
  if (luecke) for (const s of [-1, 1]) riegel(b, s < 0 ? -e : luecke, s < 0 ? -luecke : e, y, 0.16, farbe, 0.05);
  else riegel(b, -e, e, y, 0.16, farbe, 0.05);
}
/** Die Balkenlage, mit der ein Stockwerk vorsteht: oben und unten ein Balken, dazwischen die Köpfe. */
function vorkragung(b, r, y, h, z0, z1, farbe) {
  const { F, lod } = b;
  F.box(0, y + h * 0.5, (z0 + z1) / 2, 2 * r + 0.06, h * 0.5, z1 - z0 + 0.16, farbe, { skip: 'k', bottom: true });
  F.box(0, y, z0 + 0.03, 2 * r + 0.04, h * 0.2, 0.14, farbe, { skip: 'k', bottom: true });
  const n = lod ? 7 : 14;
  for (let i = 0; i <= n; i++) F.box(-r + 0.14 + (i * (2 * r - 0.28)) / n, y + h * 0.2, z0 + 0.1, 0.2, h * 0.3 + 0.01, 0.26, farbe, { skip: 'kt', bottom: true });
}

/** Die Seite eines vorstehenden Stockwerks bei x, zwischen den Köpfen der Balken (kragen bis stock) sieht man sie auch von innen. */
function wange(b, x, kragen, stock, traufe, vor) {
  const s = Math.sign(x);
  b.at(x, 0, vor / 2, (s * Math.PI) / 2, () => b.F.rect(0, kragen, 0, vor, traufe - kragen + 0.04, FARBE.weiss));
  if (!b.lod) b.at(x - s * 0.01, 0, vor / 2, (-s * Math.PI) / 2, () => b.F.rect(0, kragen, 0, vor, stock - kragen, FARBE.weiss));
}

// ---- Lange Straße 2: grauer Putz, darüber rotes Fachwerk, grüne Läden und die beiden Ladetore im Giebel --------------------------------------------
const L2 = { mitte: -16.2, r: 6.35, unten: 2.75, kragen: 5.95, stock: 6.5, traufe: 9.6, first: 20.1, vor: 0.3 };
/** Grünes Tor im Giebel, durch das früher die Ware hinaufgezogen wurde: graues Gewände mit Gesims, Rundbogen. */
function ladetor(b, y) {
  const { F, lod } = b;
  const { gewaende, gruen, tief, gelb } = FARBE;
  F.box(0, y - 0.18, 0.07, 1.6, 2.75, 0.16, gewaende, { skip: 'k', bottom: true });
  F.box(0, y + 2.57, 0.1, 1.86, 0.17, 0.26, gewaende, { skip: 'k', bottom: true });
  F.box(0, y - 0.3, 0.1, 1.76, 0.13, 0.26, gewaende, { skip: 'k', bottom: true });
  F.extrude(arch(0, 1.16, y, 2.08, lod ? 4 : 10), 0.15, 0.17, gruen, FLACH);
  if (lod) return;
  F.rect(0, y, 0.182, 0.035, 2.04, tief);
  for (const s of [-1, 1]) F.rect(s * 0.27, y + 1.12, 0.182, 0.13, 0.16, tief);
  // die gelben und schwarzen Streifen links und rechts am Gewände
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) F.rect(s * 0.72, y + 0.05 + i * 0.3, 0.162, 0.12, 0.29, i % 2 ? gelb : tief);
}
function langeStrasse2(b) {
  const { F, G, lod } = b;
  const { weiss, rot, gruen, gewaende, hellgrau, tief, glas, holz, moos, gelb, stahl } = FARBE;
  const { r, unten, kragen, stock, traufe, first, vor } = L2;
  // unten springt die Wand zurück, links ist die Ecke abgeschrägt
  const zu = -0.4;
  F.rect(0.55, 0, zu, 2 * r - 1.9, unten + 0.05, hellgrau);
  F.quad([-r + 0.4, 0, zu - 1.1], [-r + 1.5, 0, zu], [-r + 1.5, unten + 0.05, zu], [-r + 0.4, unten + 0.05, zu - 1.1], hellgrau);
  b.at(-r + 0.4, 0, (zu - 1.1 - TIEF) / 2, -Math.PI / 2, () => F.rect(0, 0, 0, TIEF + zu - 1.1, unten + 0.05, hellgrau));
  F.rect(r - 0.2, 0, zu, 0.4, unten + 0.05, hellgrau);
  F.quad([-r, unten, -TIEF], [r, unten, -TIEF], [r, unten, 0], [-r, unten, 0], hellgrau);
  F.rect(0, unten, 0, 2 * r, kragen - unten + 0.32, hellgrau);
  b.at(-r, 0, -TIEF / 2, -Math.PI / 2, () => F.rect(0, unten, 0, TIEF, kragen - unten + 0.1, hellgrau));
  b.at(r, 0, -TIEF / 2, Math.PI / 2, () => { F.rect(0, unten, 0, TIEF, traufe - unten + 0.04, hellgrau); F.rect(-zu / 2, 0, 0, TIEF + zu, unten, hellgrau); });
  wange(b, r, kragen, stock, traufe, vor);
  b.at(0, 0, zu, 0, () => {
    // zwei breite Fenster mit flachem Bogen, ein schmales, dazwischen die Tür
    for (const [x, w, h] of [[-3.3, 1.7, 1.7], [3.4, 1.4, 1.55], [5.45, 0.55, 1.5]]) {
      F.extrude(flachbogen(x, w + 0.3, 0.86, h + 0.1, 0.24, lod ? 3 : 8), 0, 0.05, gewaende, { caps: 'f' });
      F.box(x, 0.8, 0.08, w + 0.4, 0.13, 0.18, gewaende, { skip: 'k', bottom: true });
      F.extrude(flachbogen(x, w, 0.96, h - 0.14, 0.2, lod ? 3 : 8), 0.05, 0.062, holz, FLACH);
      const n = w > 1 ? 3 : 1;
      for (let i = 0; i < n; i++) for (const [y, hh] of [[1.04, (h - 0.4) * 0.6], [1.12 + (h - 0.4) * 0.6, (h - 0.4) * 0.4]]) G.rect(x + (i - (n - 1) / 2) * (w / n), y, 0.075, w / n - 0.12, hh, glas, { licht: true });
    }
    F.extrude(flachbogen(0.55, 1.66, 0.02, 2.36, 0.2, lod ? 3 : 8), 0, 0.03, tief, FLACH);
    for (const s of [-1, 1]) G.rect(0.55 + s * 0.37, 0.12, 0.045, 0.62, 2.1, glas, { licht: true });
  });
  // erster Stock: fünf Fenster mit grünen Läden
  const X = [-4.55, -2.2, 0.2, 2.5, 4.75];
  const LW = [0.72, 0.72, 0.62, 0.6, 0.5];
  for (const [i, x] of X.entries()) licht(b, x, unten + 1.12, 1.1, 1.5, { rahmen: gewaende, laden: gruen, lw: LW[i] });
  // zweiter Stock aus Fachwerk, er steht vor
  vorkragung(b, r, kragen, stock - kragen, 0, vor, rot);
  b.at(0, 0, vor, 0, () => {
    F.poly(giebelwand(r, stock - 0.1, traufe, first).map(([x, y]) => [x, y, 0]), weiss);
    for (const x of [-r + 0.115, -1.03, 1.35, 3.62, r - 0.115]) pfosten(b, x, stock, traufe - 0.18, rot, 0.26);
    for (const [x0, x1] of [[-r + 0.27, -1.15], [-0.9, 1.22], [1.48, 3.5], [3.74, r - 0.27]]) riegel(b, x0, x1, stock + 0.62, 0.14, rot, 0.05);
    for (const [i, x] of X.entries()) {
      licht(b, x, stock + 0.9, 1.06, 1.5, { rahmen: gewaende, laden: gruen, lw: LW[i] });
      for (const s of [-1, 1]) if (!lod) strebe(b, x + s * 0.62, stock, x + s * 0.3, stock + 0.6, rot, 0.14);
    }
    // der Giebel: vier Bänder Fachwerk
    const weit = y => (r * (first - 0.1 - y)) / (first - traufe);
    const [Y1, Y2, Y3] = [traufe + 3.4, traufe + 6.3, traufe + 8.7];
    band(b, traufe, Y1, weit, { farbe: rot, pf: [-2.55, -1.15, 1.15, 2.55], maenner: [-3.75, 3.75], luecke: 1.15 });
    band(b, Y1, Y2, weit, { farbe: rot, pf: [-1.95, -1.02, 1.02, 1.95], maenner: [-2.95, 2.95], luecke: 1.02 });
    band(b, Y2, Y3, weit, { farbe: rot, pf: [-0.92, 0.92], riegelhoehe: 0.3 });
    if (!lod) for (const s of [-1, 1]) {
      strebe(b, s * 5.35, traufe + 0.17, s * 4.65, traufe + 1.5, rot, 0.17);
      strebe(b, s * 1.75, Y2 + 0.17, s * 1.06, Y2 + 1.1, rot, 0.15);
      strebe(b, s * 1.3, traufe + 0.17, s * 2.4, traufe + 1.6, rot, 0.17);
      strebe(b, s * 1.17, Y1 + 0.17, s * 1.82, Y1 + 1.4, rot, 0.15);
    }
    ladetor(b, traufe + 0.55);
    ladetor(b, Y1 + 0.42);
    for (const s of [-1, 1]) for (const [x, y, w, h] of [[1.88, traufe + 1.22, 0.68, 1.05], [1.5, Y1 + 0.95, 0.6, 0.95]]) {
      F.box(s * x, y - 0.06, 0.04, w + 0.14, h + 0.12, 0.08, gewaende, { skip: 'k', bottom: true });
      klappe(b, s * x, y, w, h, gruen);
    }
    // oben zwei Bogenläden, darüber das gelbe und schwarze Zeichen
    for (const s of [-1, 1]) F.extrude(arch(s * 0.37, 0.6, Y2 + 0.98, 1.2, lod ? 4 : 8), 0, 0.09, gruen, { caps: 'f' });
    F.extrude([[-0.42, Y3 + 0.18], [0.42, Y3 + 0.18], [0, Y3 + 1.12]], 0, 0.05, tief, FLACH);
    if (!lod) for (const s of [-1, 1]) F.extrude(outward([[s * 0.34, Y3 + 0.24], [s * 0.16, Y3 + 0.24], [s * 0.02, Y3 + 0.96]]), 0.05, 0.062, gelb, FLACH);
    riegel(b, -weit(Y3) + 0.02, weit(Y3) - 0.02, Y3 - 0.12, 0.26, rot, 0.12);
  });
  // links geht das Fachwerk um die Ecke weiter
  b.at(-r, 0, (vor - TIEF) / 2, -Math.PI / 2, () => {
    const t = (TIEF + vor) / 2;
    F.rect(0, stock - 0.1, 0, 2 * t, traufe - stock + 0.14, weiss);
    F.box(0, kragen, 0.02, 2 * t, stock - kragen, 0.16, rot, { skip: 'k', bottom: true });
    riegel(b, -t, t, stock + 0.62, 0.14, rot, 0.05);
    riegel(b, -t, t, traufe - 0.42, 0.26, rot, 0.06);
    for (const x of [-t + 0.16, -2.4, 0, 2.4, t - 0.16]) pfosten(b, x, stock, traufe - 0.42, rot, 0.26);
    for (const x of [3.9, 1.2, -1.2, -4.4]) for (const y of [unten + 1.12, stock + 0.9]) licht(b, x, y, 1, 1.45, { rahmen: gewaende, laden: gruen, lw: 0.5 });
  });
  b.at(0, 0, -TIEF, Math.PI, () => { F.poly(giebelwand(r, unten, traufe, first).map(([x, y]) => [x, y, 0]), FARBE.rueck); F.rect(-0.2, 0, 0, 2 * r - 0.4, unten, FARBE.rueck); });
  giebeldach(b, { r, traufe, first, z: vor, dach: moos, verge: rot, aus: 0.4 });
  F.box(-3.6, traufe + 3.6, -9.6, 0.7, 3.2, 0.7, stahl, { skip: 'b' });
}

// ---- Marktplatz 18: weißer Putz, ein breiter roter Balken, darüber der Giebel ------------------------------------------------------------------
const M18 = { mitte: -2.5, r: 6.3, kragen: 6.05, stock: 7.1, traufe: 10.3, first: 20.3, vor: 0.4 };
/** Doppelfenster des zweiten Stocks im roten Rahmen. art: je Hälfte f = Fenster, l = geschlossener Laden, w = weißes Feld */
function halbiert(b, x, y, w, h, art) {
  const { F, G, lod } = b;
  F.box(x, y - 0.13, 0.03, w + 0.28, h + 0.26, 0.1, FARBE.rot, { skip: 'k', bottom: true });
  for (const [i, s] of [-1, 1].entries()) {
    const [m, hw] = [x + (s * w) / 4, w / 2 - 0.03];
    if (art[i] === 'l') { F.rect(m, y, 0.095, hw, h, FARBE.laden); if (!lod) for (let k = 1; k < 7; k++) F.rect(m, y + (k * h) / 7 - 0.03, 0.107, hw - 0.12, 0.05, mix(FARBE.laden, P.ink, 0.25)); continue; }
    F.rect(m, y, 0.095, hw, h, art[i] === 'f' ? FARBE.holz : FARBE.weiss);
    if (art[i] === 'f') for (const [q, k] of [[0.07, 0.58], [0.7, 0.26]]) G.rect(m, y + h * q, 0.108, hw - 0.14, h * k, FARBE.glas, { licht: b.brennt(m, y) });
  }
}
function marktplatz18(b) {
  const { F, G, lod } = b;
  const { weiss, rot, laden, tief, glas, ziegel, tuer, markise, blech } = FARBE;
  const { r, kragen, stock, traufe, first, vor } = M18;
  F.rect(0, 0, 0, 2 * r, kragen + 0.58, weiss);
  for (const s of [-1, 1]) {
    b.at(s * r, 0, (vor - TIEF) / 2, (s * Math.PI) / 2, () => F.rect(s * vor / 2, 0, 0, TIEF, traufe + 0.04, weiss));
    wange(b, s * r, kragen, stock, traufe, vor);
  }
  // unten der Laden mit zwei breiten Scheiben und der Tür dazwischen, rechts das Haustor mit dem runden Bogen
  F.extrude(flachbogen(-4.45, 2.42, 0.32, 2, 0.24, lod ? 3 : 8), 0, 0.05, tief, { caps: 'f' });
  G.extrude(flachbogen(-4.45, 2.2, 0.42, 1.8, 0.22, lod ? 3 : 8), 0.05, 0.065, glas, { ...FLACH, licht: true });
  F.rect(-2.2, 0.04, 0.03, 1.12, 2.4, tief);
  G.rect(-2.2, 0.2, 0.045, 0.8, 2.1, glas, { licht: true });
  F.rect(0.05, 0.14, 0.03, 2.5, 2.46, tief);
  for (const [y, h] of [[0.26, 0.76], [1.1, 1.36]]) G.rect(0.05, y, 0.045, 2.26, h, glas, { licht: true });
  F.extrude(arch(4.15, 2.12, 0, 2.86, lod ? 5 : 12), 0, 0.05, tief, { caps: 'f' });
  F.extrude(arch(4.15, 1.84, 0.03, 2.66, lod ? 5 : 12), 0.05, 0.065, tuer, FLACH);
  if (!lod) {
    F.rect(4.15, 0.03, 0.078, 0.05, 2.6, tief);
    for (const s of [-1, 1]) { G.rect(4.15 + s * 0.44, 1.15, 0.078, 0.5, 0.8, glas, { licht: true }); F.rect(4.15 + s * 0.44, 0.25, 0.078, 0.56, 0.6, mix(tuer, P.ink, 0.25)); }
  }
  // die eingerollte Markise über dem Laden
  F.box(-1, 2.82, 0.2, 6.6, 0.24, 0.4, markise, { skip: 'k', bottom: true });
  const X = [-4.7, -2.5, -0.15, 2.2, 4.55];
  for (const [i, x] of X.entries()) {
    licht(b, x, 4.12, 1.24, 1.52, { rahmen: rot });
    if (i) klappe(b, x - 1.12, 4.07, 0.68, 1.62, laden);
  }
  klappe(b, -5.62, 4.07, 0.32, 1.62, laden);
  klappe(b, 5.52, 4.07, 0.42, 1.62, laden);
  // der breite rote Balken mit den Köpfen, darüber der zweite Stock
  vorkragung(b, r, kragen, stock - kragen, 0, vor, rot);
  for (const s of [-1, 1]) b.at(s * (r - 0.12), 0, 0, 0, () => F.box(0, kragen - 0.75, 0.14, 0.22, 0.8, 0.28, rot, { skip: 'k', bottom: true }));
  b.at(0, 0, vor, 0, () => {
    F.poly(giebelwand(r, stock - 0.1, traufe, first).map(([x, y]) => [x, y, 0]), weiss);
    for (const s of [-1, 1]) pfosten(b, s * (r - 0.125), stock, traufe - 0.18, rot, 0.28);
    for (const [x, art] of [[-4.95, 'lf'], [-2.65, 'll'], [-0.02, 'wl'], [2.28, 'lf'], [4.75, 'll']]) halbiert(b, x, stock + 0.72, 1.5, 1.6, art);
    const weit = y => (r * (first - 0.1 - y)) / (first - traufe);
    const [Y1, Y2, Y3] = [traufe + 3, traufe + 6.05, traufe + 7.15];
    band(b, traufe, Y1, weit, { farbe: rot, maenner: [-4.05, 0, 4.05], pf: [-3.25, -2.2, 2.15, 3.05], riegelhoehe: 0.36 });
    band(b, Y1, Y2, weit, { farbe: rot, maenner: [-2.05, 2.05], pf: [-0.78, 0.78], riegelhoehe: 0.36 });
    band(b, Y2, Y3, weit, { farbe: rot, riegelhoehe: 0.84 });
    if (!lod) {
      for (const s of [-1, 1]) for (const x of [1.35, 3.1]) strebe(b, s * x, traufe + 0.17, s * (x - 0.32), traufe + 1.06, rot, 0.16);
      for (const s of [-1, 1]) strebe(b, s * 0.95, Y1 + 0.17, s * 1.3, Y1 + 1.05, rot, 0.16);
      // das Band mit den Rosetten: kleine Felder mit gekreuzten Hölzern
      for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) strebe(b, i * 0.62 - s * 0.24, Y2 + 0.18, i * 0.62 - s * 0.03, Y2 + 0.5, rot, 0.11);
      for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) strebe(b, i * 0.62 - s * 0.03, Y2 + 0.56, i * 0.62 - s * 0.24, Y2 + 0.9, rot, 0.11);
    }
    for (const x of [-2.72, 2.6]) licht(b, x, traufe + 1.3, 0.72, 1.2, { rahmen: rot });
    F.box(0, Y1 + 1.2, 0.045, 1.36, 1.2, 0.09, rot, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) klappe(b, s * 0.32, Y1 + 1.28, 0.54, 1.04, laden);
    F.box(0, Y3 + 0.2, 0.045, 1.36, 1, 0.09, rot, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) { F.rect(s * 0.32, Y3 + 0.27, 0.102, 0.54, 0.84, FARBE.holz); G.rect(s * 0.32, Y3 + 0.33, 0.115, 0.42, 0.72, glas, { licht: b.brennt(s, Y3) }); }
  });
  b.at(0, 0, -TIEF, Math.PI, () => F.poly(giebelwand(r, 0, traufe, first).map(([x, y]) => [x, y, 0]), FARBE.rueck));
  giebeldach(b, { r, traufe, first, z: vor, dach: ziegel, verge: rot, aus: 0.32 });
  if (!lod) F.rod([r - 0.1, 0.05, 0.12], [r - 0.1, kragen - 0.7, 0.12], 0.06, blech, { seg: 5 });
}

// ---- Marktplatz 9: verputzter Giebel, rechts an der Ecke der Erker aus dunklem Holz -----------------------------------------------------------------
const M9 = { links: 5.9, front: 14.5, breit: 16.3, giebel: 11.9, traufe: 10.4, first: 20.6, seite: 12.8, quer: 17.6 };
const ERKER = { x: 15.35, z: -0.95, r: 1.66 }; // Mitte und Abstand der Seiten
// Umriss des goldenen Ochsen: Beine, Bauch, Kopf mit Horn, Rücken und Schwanz
const OCHSE = [[0.42, 0], [0.42, 0.34], [0.5, 0.2], [0.53, 0.22], [0.46, 0.58], [-0.3, 0.62], [-0.38, 0.78], [-0.44, 0.64], [-0.6, 0.5], [-0.56, 0.42], [-0.4, 0.42], [-0.3, 0.26], [-0.3, 0], [-0.2, 0], [-0.18, 0.24], [0.26, 0.24], [0.3, 0]];
/** Dunkles Fenster mit weißem Rand auf dem Putz. */
function dunkelfenster(b, x, y, w, h, quer = true) {
  const { F, G, lod } = b;
  F.box(x, y - 0.13, 0.02, w + 0.26, h + 0.26, 0.06, FARBE.leiste, { skip: 'k', bottom: true });
  F.rect(x, y, 0.063, w, h, FARBE.braun);
  const an = b.brennt(x, y);
  if (lod) return void G.rect(x, y + 0.08, 0.076, w - 0.16, h - 0.16, FARBE.glas, { licht: an });
  const oben = quer ? 0.3 : 0;
  for (const s of [-1, 1]) G.rect(x + s * w * 0.235, y + 0.08, 0.076, w * 0.4, h * (1 - oben) - 0.14, FARBE.glas, { licht: an });
  if (quer) G.rect(x, y + h * 0.7 + 0.02, 0.076, w - 0.16, h * 0.3 - 0.1, FARBE.glas, { licht: an });
}
/** Der Eckerker: acht Seiten, zwei Stockwerke Fenster, darunter die Brüstungen mit gebogenen Hölzern, oben helle Felder und das spitze Dach. */
function erker(b) {
  const { F, G, lod } = b;
  const { braun, weiss, glas, rotdach, eisen = FARBE.blech } = FARBE;
  const q = 1 / Math.cos(Math.PI / 8);
  const ring = (r, y) => [achteck(r * q), y];
  const [u, o] = [3.35, 11.35];
  b.at(ERKER.x, 0, ERKER.z, 0, () => {
    loft(F, [ring(0.9, u - 0.1), ring(1.4, u + 0.16), ring(1.74, u + 0.3), ring(1.74, u + 0.44)], braun, { bottom: true });
    loft(F, [ring(ERKER.r, u + 0.4), ring(ERKER.r, o)], braun);
    for (const [y0, y1, r] of [[4.68, 4.8, 1.76], [6.36, 6.5, 1.74], [6.5, 6.9, 1.82], [6.9, 7.08, 1.74], [7.92, 8.05, 1.76], [9.52, 9.9, 1.74], [o - 0.16, o, 1.8]]) loft(F, [ring(r, y0), ring(r, y1)], braun, { bottom: true });
    b.dach(() => spire(F, achteck(2.02 * q), o, 14.7, rotdach));
    loft(F, [ring(2.02, o - 0.12), ring(2.02, o)], FARBE.blech, { bottom: true, top: false });
    F.rod([0, 14.5, 0], [0, 15.45, 0], 0.06, eisen, { seg: lod ? 4 : 6 });
    F.ball(0, 15.6, 0, 0.2, FARBE.blech, { ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
    for (const i of [-1, 0, 1, 2, 3]) b.at(0, 0, 0, (i * Math.PI) / 4, () => b.at(0, 0, ERKER.r, 0, () => {
      const w = 1.16;
      for (const y of [4.86, 8.1]) {
        const h = y < 5 ? 1.45 : 1.38;
        const an = b.brennt(i + 20, y);
        if (lod) { G.rect(0, y, 0.02, w - 0.1, h, glas, { licht: an }); continue; }
        for (const s of [-1, 1]) G.rect(s * 0.28, y, 0.02, 0.48, h * 0.66, glas, { licht: an });
        G.rect(0, y + h * 0.66 + 0.08, 0.02, 1.04, h * 0.34 - 0.08, glas, { licht: an });
      }
      // die Brüstungen: helle Felder, darin die gekreuzten Bögen
      for (const y of [3.86, 7.1]) {
        const h = 0.8;
        F.rect(0, y, 0.02, w, h, weiss);
        if (lod) continue;
        for (const s of [-1, 1]) {
          const bogen = Array.from({ length: 6 }, (_, k) => { const a = -1 + (k * 2) / 5; return [s * (0.13 + 0.42 * a * a), y + h / 2 + (a * h) / 2]; });
          for (let k = 0; k < 5; k++) { const [p, r] = [bogen[k], bogen[k + 1]]; F.extrude(outward([[p[0] - 0.07, p[1]], [p[0] + 0.07, p[1]], [r[0] + 0.07, r[1]], [r[0] - 0.07, r[1]]]), 0.02, 0.05, braun, FLACH); }
        }
      }
      // oben die hellen Felder zwischen den Pfosten
      for (const s of [-1, 1]) F.rect(s * 0.31, 9.98, 0.02, 0.5, 1.12, FARBE.putz);
    }));
  });
}
/** Eine Reihe weißer Bögen auf der Wand von x0 bis x1, n Stück, auf kleinen Konsolen. */
function bogenreihe(b, x0, x1, y, n, h, dick) {
  const { F, lod } = b;
  const w = (x1 - x0) / n;
  const k = lod ? 4 : 10;
  for (let i = 0; i < n; i++) {
    const m = x0 + (i + 0.5) * w;
    const bogen = (rx, ry) => Array.from({ length: k + 1 }, (_, j) => { const a = Math.PI * (j / k); return [m + rx * Math.cos(a), y + ry * Math.sin(a)]; });
    F.extrude(outward([...bogen(w / 2, h), ...bogen(w / 2 - dick, h - dick).reverse()]), 0, 0.07, FARBE.leiste, { caps: 'f', bottom: true });
  }
  if (!lod || n < 9) for (let i = 0; i <= n; i++) { const e = i === 0 ? 0.5 : i === n ? -0.5 : 0; F.box(x0 + i * w + e * dick * 1.6, y - dick * 1.8, 0.05, dick * (e ? 1.5 : 2.4), dick * 1.8, 0.12, FARBE.leiste, { skip: 'k', bottom: true }); }
}
/** Das weiße Windbrett am Giebel mit seinen Zähnen darunter. */
function zahnbrett(b, x0, y0, x1, y1) {
  const { F, lod } = b;
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [c, s] = [(x1 - x0) / l, (y1 - y0) / l];
  const n = lod ? 0 : 26;
  const innen = x1 > x0 ? 1 : -1; // hier liegt die Wand unter dem Brett
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) * l) / n;
    const [p, q] = [x0 + c * t + innen * s * 0.44, y0 + s * t - innen * c * 0.44];
    F.extrude(outward([[-0.1, -0.09], [0.1, -0.09], [0.1, 0.09], [-0.1, 0.09]].map(([a, e]) => [p + a * c - e * s, q + a * s + e * c])), 0, 0.1, FARBE.leiste, { caps: 'f', bottom: true });
  }
}
function marktplatz9(b) {
  const { F, G, lod } = b;
  const { putz, sockel, leiste, braun, tief, glas, rotdach, blech } = FARBE;
  const { front, breit, giebel, traufe, first, seite, quer } = M9;
  const m = giebel / 2;
  const k = (first - traufe) / m;
  F.poly([[0, 0, 0], [front, 0, 0], [front, traufe + 0.04, 0], [giebel, traufe + 0.04, 0], [m, first + 0.04, 0], [0, traufe + 0.04, 0]], putz);
  F.rect(front / 2, 0, 0.03, front, 0.62, sockel);
  // sieben Fenster je Stockwerk, unten sechs und die breite Glastür
  const X = Array.from({ length: 7 }, (_, i) => 1.08 + i * 1.98);
  for (const x of X) { dunkelfenster(b, x, 4.62, 0.98, 1.88); dunkelfenster(b, x, 8.2, 0.98, 1.55); }
  for (const x of [0.98, 2.78, 4.55, 9.55, 11.35, 13.2]) dunkelfenster(b, x, 0.8, 1.16, 2.26);
  F.box(7.08, 0, 0.02, 2.66, 3.12, 0.08, leiste, { skip: 'kb' });
  F.rect(7.08, 0, 0.073, 2.4, 3, tief);
  for (const s of [-1, 1]) G.rect(7.08 + s * 0.57, 0.12, 0.088, 0.98, 2.76, glas, { licht: true });
  F.box(front / 2, 3.35, 0.05, front + 0.03, 0.16, 0.14, leiste, { skip: 'k', bottom: true });
  bogenreihe(b, X[0] - 0.99, X[6] + 0.99, 6.62, 7, 0.62, 0.13);
  bogenreihe(b, 0.42, giebel - 0.42, 10.12, 12, 0.4, 0.09);
  // der goldene Ochse auf seinem eisernen Arm
  b.at(1.92, 0, 0, Math.PI / 2, () => {
    F.box(-0.68, 3.98, 0, 1.3, 0.05, 0.05, blech, { bottom: true });
    F.box(-0.06, 3.6, 0, 0.07, 0.8, 0.05, blech, { bottom: true });
    F.extrude(OCHSE.map(([p, q]) => [p - 0.78, 4.03 + q]), -0.06, 0.06, P.gold, { bottom: true });
  });
  // der Giebel: drei Fenster, ein weißes Gesims, oben das Doppelfenster
  for (const x of [-1.98, 0, 1.98]) dunkelfenster(b, m + x, 11.4, 0.98, 1.6);
  F.box(m, 14.2, 0.05, 2 * ((first - 14.4) / k) - 0.5, 0.14, 0.12, leiste, { skip: 'k', bottom: true });
  F.box(m, 15.12, 0.02, 2.02, 1.52, 0.06, leiste, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) dunkelfenster(b, m + s * 0.47, 15.26, 0.72, 1.24, false);
  zahnbrett(b, 0.06, traufe, m, first);
  zahnbrett(b, giebel - 0.06, traufe, m, first);
  // die abgeschrägte Ecke unter dem Erker mit ihrem Bogenfenster und den beiden Streben
  b.at((front + breit) / 2, 0, (front - breit) / 2, Math.PI / 4, () => {
    const w = (breit - front) * Math.SQRT2;
    F.rect(0, 0, 0, w, 4, putz);
    F.rect(0, 0, 0.03, w, 0.62, sockel);
    F.extrude(arch(0, 1.5, 0.62, 2.36, lod ? 5 : 12), 0, 0.06, leiste, { caps: 'f' });
    F.extrude(arch(0, 1.2, 0.76, 2.06, lod ? 5 : 12), 0.06, 0.075, braun, FLACH);
    for (const s of [-1, 1]) G.rect(s * 0.28, 0.9, 0.09, 0.46, 1.1, glas, { licht: true });
    if (!lod) for (const s of [-1, 1]) F.rod([s * 0.98, 2.4, 0.1], [s * 0.98, 3.5, 0.75], 0.09, braun, { seg: 5, caps: true });
  });
  // die Seite: vier Fenster je Stockwerk, unten mit Bogen, oben eine Reihe kleiner Fenster
  const tief9 = TIEF + front - breit;
  b.at(breit, 0, front - breit - tief9 / 2, Math.PI / 2, () => {
    const t = tief9 / 2;
    F.rect(0, 0, 0, tief9, seite - 0.02, putz);
    F.rect(0, 0, 0.03, tief9, 0.62, sockel);
    F.box(0, 3.35, 0.05, tief9, 0.12, 0.12, leiste, { skip: 'k', bottom: true });
    for (const x of [1.3, 4.35, 6.9, 9.6]) {
      F.extrude(arch(x - t, 1.26, 0.86, 2.24, lod ? 5 : 10), 0, 0.05, leiste, { caps: 'f' });
      F.extrude(arch(x - t, 1, 0.98, 2, lod ? 5 : 10), 0.05, 0.063, braun, FLACH);
      for (const s of [-1, 1]) G.rect(x - t + s * 0.23, 1.08, 0.076, 0.38, 1.24, glas, { licht: true });
      dunkelfenster(b, x - t, 4.62, 0.96, 1.8);
      dunkelfenster(b, x - t, 7.72, 0.96, 1.6);
      if (x > 1.5) dunkelfenster(b, x - t, 10.75, 0.86, 1.12);
    }
    F.box(0.8, 10.36, 0.05, tief9 - 1.6, 0.12, 0.12, leiste, { skip: 'k', bottom: true });
    // das weiße Gesims unter der Dachkante mit seinen Zähnen
    F.box(0.2, seite - 0.42, 0.1, tief9 - 0.4, 0.34, 0.24, leiste, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 24; i++) F.box(-t + 0.7 + i * 0.44, seite - 0.62, 0.05, 0.2, 0.2, 0.12, leiste, { skip: 'kt', bottom: true });
  });
  // links und hinten schlichte Wände
  b.at(0, 0, -TIEF / 2, -Math.PI / 2, () => F.rect(0, 0, 0, TIEF, traufe + 0.04, putz));
  F.poly([[breit, 0, -TIEF], [0, 0, -TIEF], [0, traufe + 0.04, -TIEF], [m, first + 0.04, -TIEF], [m + (first - seite) / k, seite + 0.04, -TIEF], [breit, seite + 0.04, -TIEF]], FARBE.rueck);
  // das große Dach mit dem First nach hinten, rechts dahinter das zweite quer dazu
  b.at(m, 0, 0, 0, () => giebeldach(b, { r: m, traufe, first, z: 0, dach: rotdach, verge: leiste, aus: 0.35, rechts: 0.05 }));
  const [zt, zq, zh] = [0.32, -7, -TIEF - 0.15];
  const steig = (quer - traufe) / (zt - zq);
  const ze = zt - (seite - traufe) / steig; // hier trifft die vordere Dachfläche die Dachkante der Seite
  const [xe, xq] = [breit + 0.3, breit - 3.4];
  const xm = y => m + (first + 0.1 - y) / k - 0.12;
  b.dach(() => {
    F.poly([[xm(traufe), traufe, zt], [xe, traufe, zt], [xe, seite, ze], [xq, quer, zq], [xm(quer), quer, zq]], rotdach);
    F.tri([xe, seite, ze], [xe, seite, zh], [xq, quer, zq], rotdach);
    F.quad([xe, seite, zh], [m + 1, seite, zh], [m + 1, quer, zq], [xq, quer, zq], rotdach);
  });
  F.quad([xe, seite - 0.02, zh], [xe, seite - 0.02, ze], [breit - 0.02, seite - 0.02, ze], [breit - 0.02, seite - 0.02, zh], tief);
  F.box(xe + 0.02, seite - 0.1, (ze + zh) / 2, 0.15, 0.16, ze - zh, blech, { bottom: true });
  F.box((giebel + 0.2 + front) / 2, traufe - 0.14, zt + 0.03, front - giebel - 0.2, 0.16, 0.15, blech, { bottom: true });
  F.quad([giebel, traufe - 0.02, zt], [giebel, traufe - 0.02, -0.02], [front, traufe - 0.02, -0.02], [front, traufe - 0.02, zt], tief);
  // die Regenrohre links und neben dem Erker
  for (const x of [0.1, 13.98]) F.rod([x, 0.1, 0.12], [x, traufe - 0.1, 0.12], 0.06, blech, { seg: lod ? 4 : 6 });
  erker(b);
}

export const marktRiedlingen = bauwerk(46.8, 13.4, 22.2, b => {
  b.at(L2.mitte, 0, 0, 0, () => langeStrasse2(b));
  b.at(M18.mitte, 0, 0, 0, () => marktplatz18(b));
  b.at(M9.links, 0, 0, 0, () => marktplatz9(b));
});

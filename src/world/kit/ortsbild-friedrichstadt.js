// Friedrichstadt, die Westseite des Markts, wie man sie vom Brunnenhäuschen aus sieht: sechs Treppengiebel nebeneinander, von links die
// Apotheke mit dem Adler, das hohe weiße Haus, das helle mit den Blendbögen, das kleine weiße, das braune aus Backstein und das an der Ecke.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, die Vorderwände stehen bei z = 0, rechts vom Eckhaus geht die Straße weiter.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker } from './ortsbild-bau.js';
import { circle, loft } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { strebe } from './ortsbild-fritzlar.js';
import { flach, leiste } from './ortsbild-landsberg.js';

const FARBE = {
  graublau: mix(FASSADE.alu, LACK.kornblume, 0.3), weiss: mix(FASSADE.frost, FASSADE.alu, 0.2), creme: mix(PUTZ.nord[5], PUTZ.hell[1], 0.45), kalk: mix(FASSADE.weiss, FASSADE.sand, 0.4), braun: mix(HOLZ.teer, LACK.weinrot, 0.22), hellgelb: mix(PUTZ.land[1], PUTZ.nord[0], 0.35),
  schiefer: mix(LACK.graphit, FASSADE.schiefer, 0.4), sims: mix(FASSADE.blech, FASSADE.zink, 0.5), taupe: mix(STEIN.bruch, FASSADE.muschel, 0.45), backstein: mix(HOLZ.schwarz, HOLZ.teer, 0.4), gruen: mix(P.petrol, LACK.graphit, 0.35),
  ziegel: mix(DECKE.rot, DECKE.hellrot, 0.35), first: mix(DECKE.dunkelrot, DECKE.rot, 0.4), eisen: mix(P.darkMetal, P.ink, 0.5), rot: mix(LACK.weinrot, LACK.geranie, 0.25), blau: mix(P.marine, P.ink, 0.6),
  holz: mix(FASSADE.weiss, FASSADE.frost, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.3), mint: mix(LACK.tuerkis, FASSADE.weiss, 0.5), blaugruen: mix(P.petrol, LACK.tuerkis, 0.25), flaschengruen: mix(P.fir, P.ink, 0.55), oliv: mix(LACK.tanne, LACK.sonne, 0.3),
  tuer: mix(LACK.himmel, FASSADE.zink, 0.4), taube: LACK.taube, stein: mix(STEIN.granit, FASSADE.zink, 0.3), dunkel: mix(STEIN.schiefer, FASSADE.anthrazit, 0.4), adler: P.ink, gold: P.gold, rohr: mix(HOLZ.schwarz, LACK.weinrot, 0.2),
};
const S = 0.99; // so passt die ganze Reihe auf den Platz
const TIEF = 12; // Tiefe der Häuser
const DICK = 0.42; // so dick ist die Giebelmauer
const NISCHE = 0.13; // so tief liegen die Fenster unter ihren Blendbögen
const FLACH = { caps: 'f', sides: false };

// ---- Gemeinsames --------------------------------------------------------------------------------------------------------------------
/**
 * Fenster mit weißen Flügeln. rahmen: dunkler Rahmen ringsum, grund: Farbe zwischen den Flügeln (dunkel: jeder Flügel ist für sich weiß),
 * spalten, reihen: Flügel nebeneinander und ihre Höhen von unten, quer, laengs: Sprossen je Flügel, stich: Höhe des flachen Bogens oben
 */
function licht(b, x, y, w, h, o = {}) {
  const { F, G, lod } = b;
  const { holz, glas } = FARBE;
  const { rahmen, rand = 0.06, grund = holz, spalten = 2, reihen = [0.6, 0.4], quer = 0, laengs = 0, stich = 0 } = o;
  const einzeln = grund !== holz;
  if (stich) {
    F.extrude(flachbogen(x, w + 2 * rand, y - rand, h + 2 * rand, stich, lod ? 3 : 7), 0, 0.05, rahmen, { caps: 'f', sides: !lod });
    F.rect(x, y, 0.06, w, h - stich * 0.8, grund);
  } else {
    if (rahmen && lod) F.rect(x, y - rand, 0.045, w + 2 * rand, h + 2 * rand, rahmen);
    else if (rahmen) F.box(x, y - rand, 0.02, w + 2 * rand, h + 2 * rand, 0.05, rahmen, { skip: 'k', bottom: true });
    F.rect(x, y, 0.06, w, h, grund);
  }
  const an = b.brennt(x, y);
  const q = w / spalten;
  const [seite, falz] = einzeln ? [0.05, 0.05] : [0.045, 0.07];
  let unten = y;
  for (const teil of reihen) {
    const hoch = (h - stich * 0.8) * teil;
    for (let i = 0; i < spalten; i++) {
      const m = x - w / 2 + (i + 0.5) * q;
      let [bw, bh, y0] = [q - 2 * seite, hoch - falz, unten + falz / 2];
      if (einzeln) { F.rect(m, y0, 0.073, bw, bh, holz); [bw, bh, y0] = [bw - 0.1, bh - 0.1, y0 + 0.05]; }
      G.rect(m, y0, 0.086, bw, bh, glas, { licht: an });
      if (lod) continue;
      for (let k = 1; k <= quer; k++) F.rect(m, y0 + (bh * k) / (quer + 1) - 0.018, 0.099, bw, 0.036, holz);
      for (let k = 1; k <= laengs; k++) F.rect(m - bw / 2 + (bw * k) / (laengs + 1), y0, 0.099, 0.034, bh, holz);
    }
    unten += hoch;
  }
}
/** Gerader Maueranker. */
const anker = (b, x, y, h = 0.95) => b.F.box(x, y, 0.03, 0.055, h, 0.05, FARBE.eisen, { skip: 'k', bottom: true });
/** Verzierter Maueranker: oben und unten rollt er sich nach beiden Seiten ein. */
function zieranker(b, x, y, h = 1.05) {
  anker(b, x, y, h);
  if (b.lod) return;
  const bogen = r => Array.from({ length: 5 }, (_, i) => { const a = (i * Math.PI) / 4 - 0.3; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const haken = [...bogen(0.13), ...bogen(0.075).reverse()];
  for (const s of [-1, 1]) for (const [y0, t] of [[y + h - 0.16, 1], [y + 0.16, -1]]) flach(b, haken.map(([p, q]) => [s * (p + 0.11), t * q]), x, y0, 0.05, FARBE.eisen);
}
/**
 * Treppengiebel über der ganzen Vorderwand. stufen: [halbe Breite, Oberkante] von unten nach oben, bogen: Halbmesser der runden Spitze,
 * kappe: Farbe der Abdeckungen, loecher: Blendbögen. Die Mauer steht für sich, das Dach stößt von hinten daran.
 */
function giebel(b, h, wand, kappe, loecher = []) {
  const { F, lod } = b;
  const { stufen, bogen } = h;
  const n = lod ? 6 : 12;
  const [r, spitze] = [stufen[0][0], stufen.at(-1)[1]];
  const rechts = [[r, 0]];
  for (const [i, [x, y]] of stufen.entries()) { if (i) rechts.push([x, stufen[i - 1][1]]); rechts.push([x, y]); }
  const rund = d => Array.from({ length: n + 1 }, (_, i) => { const a = (i * Math.PI) / n; return [Math.cos(a) * (bogen + d), spitze + (bogen + d) * Math.sin(a)]; });
  F.extrude([...rechts, ...(bogen ? rund(0) : []), ...rechts.map(([x, y]) => [-x, y]).reverse()], -DICK, 0, wand, { caps: 'fb', holes: loecher });
  b.dach(() => {
    for (const [i, [x, y]] of stufen.entries()) {
      const innen = (stufen[i + 1]?.[0] ?? (bogen || 0)) - 0.05;
      for (const s of [-1, 1]) F.box((s * (x + 0.1 + innen)) / 2, y, -DICK / 2 + 0.01, x + 0.1 - innen, h.kappe ?? 0.12, DICK + 0.2, kappe, { bottom: true });
    }
    if (bogen) F.extrude([...rund(0.1), ...rund(-0.02).reverse()], -DICK - 0.05, 0.08, kappe, { bottom: true });
  });
}
/** Dach, Seitenwände und Rückwand hinter dem Giebel: Traufen auf Höhe t, First in der Mitte. */
function dahinter(b, h, wand) {
  const { F } = b;
  const { r, traufe: t, first } = h;
  b.dach(() => {
    for (const s of [-1, 1]) {
      const q = [[s * r, t, -0.3], [s * r, t, -TIEF], [0, first, -TIEF], [0, first, -0.3]];
      F.quad(...(s > 0 ? q : q.reverse()), FARBE.ziegel);
    }
    if (!b.lod) F.box(0, first - 0.05, -TIEF / 2 - 0.18, 0.24, 0.12, TIEF - 0.36, FARBE.first, { skip: 'v' });
  });
  for (const s of [-1, 1]) b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, TIEF, t, wand));
  b.at(0, 0, -TIEF, Math.PI, () => F.extrude([[-r, 0], [r, 0], [r, t], [0, first], [-r, t]], -0.02, 0, wand, FLACH));
}
/** Fenster unter seinem Blendbogen: die Rückwand der Nische und davor das Fenster. */
function nische(b, [x, y, w, h], wand, fenster) {
  b.F.rect(x, y - 0.02, -NISCHE, w + 0.04, h + 0.04, wand);
  b.at(0, 0, -NISCHE, 0, fenster);
}
const bogenloch = (b, [x, y, w, h, stich]) => flachbogen(x, w, y, h, stich, b.lod ? 4 : 9);

// ---- 1: die Apotheke ------------------------------------------------------------------------------------------------------------------
const APOTHEKE = { mitte: -18.45, r: 4.42, traufe: 9, first: 15.05, stufen: [[4.42, 10.25], [3.81, 11.22], [3.24, 12.23], [2.62, 13.25], [1.99, 14.3], [1.33, 15.27]] };
/** Das große Fenster unten: oben drei Flügel mit kleinen Scheiben, darunter drei hohe, der mittlere mit rundem Kopf. */
function schaufenster(b, x, y, h, brust) {
  const { F, G, lod } = b;
  const { holz, glas, flaschengruen } = FARBE;
  F.box(x, y, 0.02, 2.36, h, 0.09, flaschengruen, { skip: 'k', bottom: true });
  const an = b.brennt(x, y);
  const [y1, y2] = [y + 0.08 + brust, y + h - 1.12];
  for (const [m, w] of [[-0.82, 0.58], [0, 0.92], [0.82, 0.58]]) {
    F.rect(x + m, y2 + 0.08, 0.077, w, 0.96, holz);
    G.rect(x + m, y2 + 0.13, 0.089, w - 0.1, 0.86, glas, { licht: an });
    if (!lod) {
      for (const k of [1, 2]) F.rect(x + m, y2 + 0.12 + k * 0.287, 0.101, w - 0.1, 0.035, holz);
      const n = m ? 1 : 3;
      for (let k = 1; k <= n; k++) F.rect(x + m - (w - 0.1) / 2 + (k * (w - 0.1)) / (n + 1), y2 + 0.13, 0.101, 0.035, 0.86, holz);
    }
    const hoch = y2 - y1 - (m ? 0.06 : -0.08);
    if (m) {
      F.rect(x + m, y1, 0.077, w, hoch, holz);
      G.rect(x + m, y1 + 0.05, 0.089, w - 0.1, hoch - 0.1, glas, { licht: an });
    } else {
      F.extrude(flachbogen(x, w, y1, hoch, 0.3, lod ? 3 : 8), 0.065, 0.105, holz, { caps: 'f', sides: !lod });
      G.extrude(flachbogen(x, w - 0.12, y1 + 0.05, hoch - 0.11, 0.27, lod ? 3 : 8), 0.105, 0.117, glas, { ...FLACH, licht: an });
    }
    F.rect(x + m, y1 + hoch * 0.55, 0.129, w - 0.06, 0.05, holz);
    if (brust) { F.rect(x + m, y + 0.06, 0.077, w, brust - 0.02, holz); if (!lod) { F.rect(x + m, y + 0.17, 0.089, w - 0.2, brust - 0.24, flaschengruen); F.rect(x + m, y + 0.24, 0.101, w - 0.34, brust - 0.38, holz); } }
  }
}
/** Die Haustür mit ihren hellgrünen Pfeilern, darüber auf seinem Sockel der schwarze Adler mit der goldenen Krone. */
function portal(b, x) {
  const { F, G, lod } = b;
  const { flaschengruen, mint, holz, glas, stein, adler, gold, weiss, tief } = FARBE;
  for (const [i, t] of [0.95, 0.6, 0.28].entries()) F.box(x, i * 0.18, t / 2 + 0.03, 2.5 - i * 0.16, 0.18, t, stein, { skip: 'kb' });
  F.box(x, 0.54, 0.03, 2.04, 2.7, 0.14, flaschengruen, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) {
    F.box(x + s * 0.88, 1.12, 0.1, 0.22, 1.72, 0.1, mint, { skip: 'k', bottom: true });
    F.box(x + s * 0.88, 0.54, 0.1, 0.24, 0.5, 0.12, mint, { skip: 'k' });
    F.box(x + s * 0.89, 2.86, 0.12, 0.3, 0.34, 0.2, flaschengruen, { skip: 'k', bottom: true });
    // die beiden Türflügel
    F.rect(x + s * 0.37, 1.34, 0.115, 0.52, 1.66, holz);
    G.rect(x + s * 0.37, 1.39, 0.128, 0.42, 1.56, glas, { licht: b.brennt(x, 1) });
    if (!lod) {
      for (const k of [1, 2]) F.rect(x + s * 0.37, 1.39 + k * 0.52, 0.141, 0.42, 0.04, holz);
      F.rect(x + s * 0.37, 0.64, 0.115, 0.54, 0.56, mint);
      F.rect(x + s * 0.37, 0.69, 0.128, 0.44, 0.46, tief);
    }
  }
  // das geschwungene Gesims und der Sockel
  const schwung = [[-1.14, 3.2], [1.14, 3.2], [1.14, 3.34], [0.72, 3.36], [0.42, 3.52], [-0.42, 3.52], [-0.72, 3.36], [-1.14, 3.34]];
  F.extrude(schwung, 0, 0.3, flaschengruen, { bottom: true });
  F.extrude(schwung.map(([p, q]) => [p * 0.98, q === 3.2 ? 3.25 : q - 0.04]), 0.3, 0.315, mint, FLACH);
  b.at(x, 0, 0, 0, () => {
    F.box(0, 3.52, 0.12, 0.76, 0.42, 0.28, flaschengruen, { skip: 'k', bottom: true });
    F.box(0, 3.94, 0.14, 0.94, 0.1, 0.34, adler, { skip: 'k', bottom: true });
    F.frust(0, 4.04, 0.13, 0.7, 0.26, 0.86, 0.3, 0.36, mint);
    F.box(0, 4.4, 0.14, 0.7, 0.16, 0.3, tief, { skip: 'k', bottom: true });
    // der Adler
    loft(F, [[[[-0.16, 0.06], [-0.16, 0.26], [0.16, 0.26], [0.16, 0.06]], 4.56], [[[-0.26, 0.02], [-0.26, 0.34], [0.26, 0.34], [0.26, 0.02]], 4.86], [[[-0.09, 0.08], [-0.09, 0.26], [0.09, 0.26], [0.09, 0.08]], 5.14]], adler);
    F.ball(-0.03, 5.2, 0.18, 0.11, adler, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    for (const s of [-1, 1]) F.extrude([[0.14, 4.7], [0.42, 4.72], [0.62, 4.98], [0.46, 5.02], [0.2, 4.98]].map(([p, q]) => [s * p, q]), 0.1, 0.24, adler, { bottom: true });
    if (!lod) { F.box(-0.16, 5.16, 0.2, 0.14, 0.06, 0.06, weiss, { bottom: true }); F.frust(-0.02, 5.28, 0.18, 0.12, 0.12, 0.18, 0.18, 0.1, gold); }
  });
}
function apotheke(b) {
  const { F, lod } = b;
  const { graublau, schiefer, sims, flaschengruen, dunkel, tief } = FARBE;
  const { r } = APOTHEKE;
  giebel(b, APOTHEKE, graublau, schiefer);
  dahinter(b, APOTHEKE, graublau);
  // die Spitze: ein schmaler Pfeiler, der unten auf einer kleinen Konsole sitzt, darauf die Wetterfahne
  F.box(0, 14.9, -0.16, 0.74, 1.24, 0.74, graublau, { bottom: true });
  F.frust(0, 14.62, 0.06, 0.3, 0.2, 0.66, 0.3, 0.2, sims, { bottom: true });
  b.dach(() => F.box(0, 16.14, -0.16, 0.92, 0.12, 0.92, schiefer, { bottom: true }));
  F.rod([0, 16.2, -0.16], [0, 16.95, -0.16], 0.025, FARBE.eisen, { seg: 4, caps: true });
  F.box(-0.2, 16.72, -0.16, 0.38, 0.2, 0.03, FARBE.rot, { bottom: true });
  // die Fenster, von oben nach unten
  const fein = { rahmen: tief, rand: 0.04, reihen: [0.52, 0.48] };
  F.box(-0.05, 13.34, 0.02, 0.76, 0.82, 0.06, flaschengruen, { skip: 'k', bottom: true });
  licht(b, -0.05, 13.56, 0.28, 0.36, { reihen: [1], spalten: 2, quer: 1 });
  for (const x of [-1.22, 1]) licht(b, x, 11.02, 1.08, 1.14, fein);
  for (const x of [-2.42, -0.15, 2.12]) licht(b, x, 8.54, 1.2, 1.32, fein);
  licht(b, -2.72, 5.78, 1.22, 1.6, fein);
  licht(b, -0.2, 5.78, 1.92, 1.6, { ...fein, spalten: 3 });
  licht(b, 2.4, 5.78, 1.3, 1.6, fein);
  for (const [x, y] of [[-0.6, 13.45], [0.48, 13.45], [-0.1, 11.85], [-3.55, 9.7], [-1.3, 9.7], [1, 9.7], [3.2, 9.7], [-3.75, 7.1], [-1.62, 7.1], [1.3, 7.1], [3.72, 7.1], [-4.22, 5.8], [4.2, 5.8]]) anker(b, x, y);
  for (const s of [-1, 1]) strebe(b, s * 1.8, 12.78, s * 2.2, 11.92, FARBE.eisen, 0.055);
  // zwei Gesimse und der dunkle Sockel
  for (const [y, h] of [[8.12, 0.24], [5.4, 0.16], [5, 0.16]]) leiste(b, 0, y, 2 * r - 0.03, h, 0.1, sims);
  F.box(0, 0, 0.02, 2 * r - 0.03, 0.4, 0.08, dunkel, { skip: 'kb' });
  schaufenster(b, -2.62, 0.5, 4, 0.82);
  schaufenster(b, 2.6, 0.5, 4, 0);
  portal(b, -0.2);
  // links steht im Original das Nachbarhaus an, hier wiederholt die Wand die Fenster von vorn
  b.at(-r, 0, -6.4, -Math.PI / 2, () => {
    for (const x of [-3.2, 0, 3.2]) { licht(b, x, 5.78, 1.3, 1.6, fein); licht(b, x, 1.5, 1.3, 1.9, fein); if (!lod) for (const d of [-1.6, 1.6]) anker(b, x + d * 0.98, 7.1); }
    leiste(b, 0.3, 5, 2 * 5.6, 0.16, 0.1, sims);
  });
}

// ---- 2: das hohe weiße Haus -------------------------------------------------------------------------------------------------------------
const HOCH = { mitte: -9.1, r: 4.92, traufe: 9.2, first: 16.4, bogen: 0.94, stufen: [[4.92, 9.78], [4.62, 11.02], [4.12, 12.22], [3.58, 13.56], [2.77, 14.83], [2.08, 15.93], [1.36, 16.9]] };
function hochhaus(b) {
  const { F, G, lod } = b;
  const { weiss, sims, blau, holz, tief, glas, tuer, gold, taube } = FARBE;
  giebel(b, HOCH, weiss, sims);
  dahinter(b, HOCH, weiss);
  const dunkel = { rahmen: blau, rand: 0.09, grund: blau };
  licht(b, -0.05, 14.98, 0.6, 0.76, { ...dunkel, spalten: 1, reihen: [1], quer: 1 });
  for (const x of [-0.92, 0.82]) licht(b, x, 12.42, 0.86, 1.04, { ...dunkel, rand: 0.07, reihen: [0.62, 0.38], quer: 0 });
  for (const x of [-2.12, -0.02, 2.06]) licht(b, x, 9.5, 1.14, 1.58, { ...dunkel, quer: 1 });
  for (const x of [-3.42, -1.18, 1.1, 3.38]) licht(b, x, 5.2, 1.14, 2.5, { ...dunkel, stich: 0.16, quer: 2, reihen: [0.66, 0.34] });
  // das kleine Relief zwischen den Ankern
  F.box(-0.02, 11.3, 0.02, 0.44, 0.58, 0.06, taube, { skip: 'k', bottom: true });
  flach(b, circle(0.13, 6), -0.02, 11.6, 0.065, holz);
  if (!lod) flach(b, circle(0.05, 6), -0.02, 11.6, 0.078, gold);
  // Gesimse, das graue Band und die Pfeiler am Rand
  for (const y of [14.62, 12.03, 9.08]) leiste(b, 0, y, 2 * (y > 14 ? 2.72 : y > 12 ? 4.08 : 4.5), 0.16, 0.09, sims);
  leiste(b, 0, 4.8, 9.1, 0.16, 0.12, weiss);
  leiste(b, 0, 4.72, 9.08, 0.09, 0.08, sims);
  F.rect(0, 4.2, 0.012, 9.08, 0.26, sims);
  for (const s of [-1, 1]) {
    F.box(s * 4.74, 3.86, 0.04, 0.34, 5.7, 0.12, weiss, { skip: 'k', bottom: true });
    F.box(s * 4.74, 3.68, 0.03, 0.36, 0.2, 0.16, sims, { skip: 'k', bottom: true });
    F.box(s * 4.74, 9.5, 0.05, 0.35, 0.14, 0.18, sims, { skip: 'k', bottom: true });
  }
  for (const [y, xs] of [[16.2, [0]], [13.15, [-1.72, -0.05, 1.7]], [10.78, [-3.1, -1.06, 1.02, 3.06]], [7.98, [-4.4, -2.3, -0.04, 2.24, 4.4]]]) for (const x of xs) zieranker(b, x, y);
  // unten zwei Türen und zwei breite Fenster, alle mit flachem Bogen
  const oeffnung = (x, w, y) => {
    F.extrude(flachbogen(x, w + 0.18, y - 0.02, 3.52 - y, 0.2, lod ? 3 : 8), 0, 0.05, blau, { caps: 'f', sides: !lod });
    F.extrude(flachbogen(x, w, 2.72, 0.7, 0.18, lod ? 3 : 8), 0.05, 0.062, holz, FLACH);
    for (const i of [-1, 0, 1]) G.rect(x + (i * w) / 3, 2.79, 0.074, w / 3 - 0.09, 0.44, glas, { licht: b.brennt(x, 1) });
  };
  for (const [x, w] of [[-1.3, 1.42], [3.2, 1.46]]) {
    oeffnung(x, w, 0.72);
    F.rect(x, 0.8, 0.062, w, 1.78, holz);
    G.rect(x, 0.87, 0.074, w - 0.14, 1.64, glas, { licht: b.brennt(x, 1) });
    F.box(x, 0.62, 0.06, w + 0.3, 0.09, 0.16, sims, { skip: 'k', bottom: true });
  }
  for (const x of [-3.55, 0.92]) {
    oeffnung(x, 1.12, 0.18);
    F.rect(x, 0.2, 0.062, 1.12, 2.4, holz);
    for (const s of [-1, 1]) for (const k of [0, 1, 2, 3]) if (!lod || k < 2) F.rect(x + s * 0.27, 0.28 + (k * 2.3) / (lod ? 2 : 4), 0.074, 0.42, 2.3 / (lod ? 2 : 4) - 0.09, x < 0 ? tuer : tief);
    F.box(x, 0, 0.16, 1.5, 0.17, 0.34, FARBE.stein, { skip: 'kb' });
  }
}

// ---- 3: das helle Haus mit den Blendbögen --------------------------------------------------------------------------------------------------
const HELL = { mitte: -0.33, r: 3.85, traufe: 8.8, first: 14.1, bogen: 0.64, stufen: [[3.85, 9.63], [3.49, 10.65], [2.92, 11.68], [2.38, 12.78], [1.8, 13.8], [0.78, 14.55]] };
function helleshaus(b) {
  const { F, G, lod } = b;
  const { creme, taupe, holz, glas, tief, schiefer, eisen, stein, blaugruen } = FARBE;
  // [x, y, Breite, Höhe, Stich]: die Nischen mit ihren Fenstern
  const OBEN = [-1, 1].map(x => [x, 10.76, 1.12, 1.62, 0.18]);
  const MITTE = [-2.14, 0.02, 2.16].map(x => [x, 8.2, 1.26, 2.16, 0.34]);
  const UNTEN = [-2.24, 0, 2.22].map(x => [x, 4.7, 1.46, 2.86, 0.62]);
  const alle = [...OBEN, ...MITTE, ...UNTEN];
  giebel(b, HELL, creme, taupe, alle.map(n => bogenloch(b, n)));
  dahinter(b, HELL, creme);
  // die geschweiften Flanken unter der runden Spitze
  for (const s of [-1, 1]) F.extrude((lod ? [[0.7, 13.9], [1.4, 13.9], [0.9, 14.35]] : [[0.7, 13.9], [1.5, 13.9], [1.16, 14.06], [0.94, 14.3], [0.84, 14.56]]).map(([p, q]) => [s * p, q]), -DICK + 0.05, -0.02, creme, { caps: 'fb' });
  licht(b, 0.02, 12.94, 0.7, 0.92, { quer: 1 });
  for (const n of OBEN) nische(b, n, creme, () => licht(b, n[0], n[1] + 0.05, 0.94, 1.32, { quer: 1, reihen: [0.62, 0.38] }));
  for (const n of MITTE) nische(b, n, creme, () => licht(b, n[0], n[1] + 0.04, 1.08, 1.66, { quer: 1, reihen: [0.62, 0.38] }));
  for (const n of UNTEN) nische(b, n, creme, () => licht(b, n[0], n[1] + 0.04, 1.28, 2.06, { quer: 1, reihen: [0.62, 0.38] }));
  for (const x of [-2.3, 0]) {
    licht(b, x, 0.92, 1.12, 2.14, { quer: 1, reihen: [0.62, 0.38] });
    F.box(x, 0.8, 0.07, 1.4, 0.1, 0.18, taupe, { skip: 'k', bottom: true });
    if (!lod) F.extrude(flachbogen(x, 1.44, 3.08, 0.24, 0.16, 6), 0, 0.03, creme, { caps: 'f' });
  }
  // die Haustür unter ihrem flachen Bogen, ein Flügel steht offen
  F.extrude(flachbogen(2.44, 1.86, 0.02, 3.24, 0.26, lod ? 3 : 8), 0, 0.05, blaugruen, { caps: 'f', sides: !lod });
  F.rect(2.7, 0.2, 0.062, 1.08, 1.96, tief);
  F.rect(1.86, 0.2, 0.062, 0.6, 1.96, blaugruen);
  F.rect(1.86, 0.86, 0.075, 0.42, 1.2, holz);
  G.rect(1.86, 0.92, 0.088, 0.32, 1.08, glas, { licht: b.brennt(1, 1) });
  F.rect(2.44, 2.24, 0.062, 1.7, 0.72, glas);
  if (!lod) for (let i = 0; i < 7; i++) F.rect(1.71 + i * 0.243, 2.24, 0.075, 0.05, 0.72, holz);
  F.rect(2.44, 2.18, 0.088, 1.74, 0.08, holz);
  F.box(2.44, 0, 0.18, 2, 0.18, 0.38, stein, { skip: 'kb' });
  // Gesimse, das graubraune Band und die Tafel mit der Windmühle
  for (const [y, w, h] of [[12.6, 2.33, 0.14], [10.5, 3.44, 0.14], [7.88, 3.82, 0.18], [4.44, 3.8, 0.16], [3.82, 3.82, 0.2]]) leiste(b, 0, y, 2 * w, h, 0.09, taupe);
  F.rect(0, 4.02, 0.012, 7.6, 0.08, taupe);
  F.box(2.5, 4.03, 0.02, 0.36, 0.38, 0.06, holz, { skip: 'k', bottom: true });
  b.at(0, 0, 0.05, 0, () => { for (const s of [-1, 1]) strebe(b, 2.5 - s * 0.13, 4.1, 2.5 + s * 0.13, 4.36, schiefer, 0.05); });
  for (const [y, xs] of [[12.92, [-0.86, 0.9]], [11.5, [0]], [10.9, [-1.92, 1.94]], [9.2, [-3.12, -1.06, 1.1, 3.12]], [6.8, [-3.42, -1.12, 1.11, 3.42]]]) for (const x of xs) zieranker(b, x, y, 1.02);
  // der Zierrat im runden Kopf
  zieranker(b, 0, 14.26, 0.74);
  F.box(0, 10.3, 0.04, 0.26, 0.2, 0.1, taupe, { skip: 'k', bottom: true });
  // die Laterne neben der Tür
  if (!lod) { F.box(3.6, 2.72, 0.16, 0.04, 0.04, 0.3, eisen, { bottom: true }); F.frust(3.6, 2.36, 0.3, 0.12, 0.12, 0.22, 0.22, 0.28, glas, { bottom: true }); F.frust(3.6, 2.64, 0.3, 0.26, 0.26, 0.06, 0.06, 0.12, eisen, { bottom: true }); }
}

// ---- 4: das kleine weiße Haus --------------------------------------------------------------------------------------------------------------
const KLEIN = { mitte: 6.09, r: 2.57, traufe: 7.1, first: 11.05, bogen: 0.62, stufen: [[2.57, 7.7], [2.3, 8.68], [1.9, 9.68], [1.48, 10.55], [1.04, 11.52]] };
function kleineshaus(b) {
  const { F, G, lod } = b;
  const { kalk, taupe, backstein, holz, glas, tuer, tief, stein, eisen } = FARBE;
  const { r } = KLEIN;
  const OBEN = [-0.02, 7.04, 2.12, 1.84, 0.5];
  const UNTEN = [-1.06, 1.08].map(x => [x, 4.06, 1.36, 2.6, 0.62]);
  giebel(b, KLEIN, kalk, backstein, [OBEN, ...UNTEN].map(n => bogenloch(b, n)));
  dahinter(b, KLEIN, kalk);
  licht(b, 0, 9.36, 0.62, 0.96, { rahmen: tief, rand: 0.05, quer: 1 });
  nische(b, OBEN, kalk, () => licht(b, -0.02, 7.1, 1.76, 1.26, { rahmen: tief, rand: 0.05, spalten: 3, reihen: [1], quer: 2, laengs: 1 }));
  for (const n of UNTEN) nische(b, n, kalk, () => licht(b, n[0], n[1] + 0.06, 1.2, 1.76, { rahmen: tief, rand: 0.05, reihen: [0.6, 0.4] }));
  for (const [y, h] of [[6.86, 0.14], [3.84, 0.14], [3.24, 0.12]]) leiste(b, 0, y, 2 * r - 0.04, h, 0.08, taupe);
  for (const [y, xs] of [[10.6, [0]], [8.75, [-1.5, 1.5]], [6.05, [-2.3, 0.01, 2.3]], [3.98, [-2.32, 2.32]]]) for (const x of xs) anker(b, x, y, 0.72);
  // unten der Laden mit der Tür in der Mitte, rechts die Haustür
  F.box(-0.84, 0.28, 0.02, 2.64, 2.36, 0.07, holz, { skip: 'k', bottom: true });
  const an = b.brennt(0, 1);
  for (const [x, w] of [[-1.75, 0.6], [-0.86, 0.96], [0.06, 0.6]]) {
    G.rect(x, 2.14, 0.07, w, 0.42, glas, { licht: an });
    if (!lod) for (const k of w > 0.8 ? [-0.24, 0, 0.24] : [0]) F.rect(x + k, 2.14, 0.083, 0.05, 0.42, holz);
    if (w < 0.8) G.rect(x, 0.4, 0.07, w, 1.62, glas, { licht: an });
  }
  F.rect(-0.86, 0.3, 0.07, 0.94, 1.74, tuer);
  for (const s of [-1, 1]) { G.rect(-0.86 + s * 0.22, 1.02, 0.083, 0.34, 0.92, glas, { licht: an }); if (!lod) F.rect(-0.86 + s * 0.22, 0.38, 0.083, 0.34, 0.54, holz); }
  F.box(1.5, 0.14, 0.02, 1.14, 2.5, 0.07, holz, { skip: 'k', bottom: true });
  G.rect(1.5, 2.14, 0.07, 0.98, 0.42, glas, { licht: an });
  if (!lod) for (const k of [-0.16, 0.16]) F.rect(1.5 + k, 2.14, 0.083, 0.05, 0.42, holz);
  F.rect(1.5, 0.18, 0.07, 0.96, 1.86, tuer);
  if (!lod) for (const s of [-1, 1]) for (const k of [0, 1, 2]) F.rect(1.5 + s * 0.23, 0.26 + k * 0.6, 0.083, 0.36, 0.5, FARBE.taube);
  F.box(1.5, 0, 0.14, 1.3, 0.14, 0.3, stein, { skip: 'kb' });
  F.box(-0.4, 2.84, 0.02, 0.62, 0.26, 0.05, eisen, { skip: 'k', bottom: true });
  F.box(0, 0, 0.01, 2 * r - 0.04, 0.26, 0.05, backstein, { skip: 'kb' });
}

// ---- 5: das braune Haus aus Backstein ---------------------------------------------------------------------------------------------------------
const BRAUN = { mitte: 11.49, r: 2.83, traufe: 7.4, first: 11.3, bogen: 0.57, stufen: [[2.83, 8], [2.54, 8.62], [2.12, 9.36], [1.74, 10.12], [1.4, 11.05], [1, 11.85]] };
function braunhaus(b) {
  const { F, G, lod } = b;
  const { braun, backstein, holz, glas, rot, flaschengruen, oliv, tief, stein, eisen } = FARBE;
  const { r } = BRAUN;
  const GIEBEL = [0, 9.28, 1.16, 1.74, 0.56];
  const OBEN = [-0.98, 0.98].map(x => [x, 6.72, 1.22, 2.04, 0.5]);
  const UNTEN = [-1.16, 1.12].map(x => [x, 3.94, 1.3, 2.16, 0.5]);
  const alle = [GIEBEL, ...OBEN, ...UNTEN];
  giebel(b, BRAUN, braun, backstein, alle.map(n => bogenloch(b, n)));
  dahinter(b, BRAUN, braun);
  for (const n of alle) {
    const [x, y, w, h, stich] = n;
    nische(b, n, braun, () => licht(b, x, y + 0.05, w - 0.16, n === GIEBEL ? 1.04 : 1.54, { reihen: [1], quer: 3, laengs: 1 }));
    // der Bogen aus stehenden Steinen
    const m = lod ? 4 : 9;
    const rund = d => flachbogen(x, w + 2 * d, y + h - stich, stich + d, stich + d, m).slice(1, -1);
    F.extrude([...rund(0.2), ...rund(0).reverse()], 0, 0.025, backstein, { caps: 'f', sides: !lod });
  }
  // Rollschichten, der rote Balken und in der Mitte ein eisernes R
  for (const [y, h] of [[6.5, 0.16], [3.72, 0.18]]) leiste(b, 0, y, 2 * r - 0.04, h, 0.07, backstein);
  leiste(b, 0, 2.7, 2 * r - 0.04, 0.22, 0.08, rot);
  b.at(0, 5.78, 0, 0, () => {
    F.box(-0.13, 0, 0.03, 0.07, 0.56, 0.05, eisen, { skip: 'k', bottom: true });
    F.box(0.02, 0.5, 0.03, 0.26, 0.06, 0.05, eisen, { skip: 'k', bottom: true });
    F.box(0.02, 0.25, 0.03, 0.26, 0.06, 0.05, eisen, { skip: 'k', bottom: true });
    F.box(0.14, 0.27, 0.03, 0.06, 0.26, 0.05, eisen, { skip: 'k', bottom: true });
    strebe(b, 0, 0.26, 0.17, 0.02, eisen, 0.06);
  });
  for (const [x, y] of [[0, 11.45], [-1.05, 9.7], [1.05, 9.7], [-2.15, 7.45], [0, 7.5], [2.15, 7.45], [-2.4, 4.9], [2.4, 4.9]]) anker(b, x, y, 0.7);
  // die grüne Haustür mit dem verzierten Oberlicht
  F.box(-1.72, 0.12, 0.02, 1.46, 2.5, 0.1, flaschengruen, { skip: 'k', bottom: true });
  F.rect(-1.72, 1.98, 0.083, 1.26, 0.54, tief);
  if (!lod) for (const i of [-1, 0, 1]) F.extrude(circle(0.2, 10).map(([p, q]) => [p - 1.72 + i * 0.36, q + 2.25]), 0.086, 0.098 + i * 0.004, holz, { ...FLACH, holes: [circle(0.145, 10).map(([p, q]) => [p - 1.72 + i * 0.36, q + 2.25])] });
  for (const s of [-1, 1]) {
    F.rect(-1.72 + s * 0.32, 0.2, 0.083, 0.58, 1.7, oliv);
    G.rect(-1.72 + s * 0.32, 1.06, 0.096, 0.4, 0.74, glas, { licht: b.brennt(1, 1) });
    if (!lod) { F.rect(-1.72 + s * 0.32, 0.3, 0.096, 0.44, 0.62, flaschengruen); F.rect(-1.72 + s * 0.32, 0.36, 0.109, 0.32, 0.5, oliv); }
  }
  F.box(-1.72, 0, 0.16, 1.7, 0.13, 0.34, stein, { skip: 'kb' });
  F.box(-1.72, 3.2, 0.02, 0.38, 0.3, 0.05, flaschengruen, { skip: 'k', bottom: true });
  for (const x of [0.12, 1.7]) {
    licht(b, x, 0.74, 1.12, 1.8, { quer: 1, reihen: [0.62, 0.38] });
    F.box(x, 0.62, 0.06, 1.3, 0.1, 0.14, backstein, { skip: 'k', bottom: true });
  }
}

// ---- 6: das Haus an der Ecke -----------------------------------------------------------------------------------------------------------------
const ECKE = { mitte: 18.63, r: 4.3, traufe: 6.75, first: 12.3, bogen: 0.58, stufen: [[4.3, 7.35], [3.79, 8.55], [3.17, 9.63], [2.5, 10.73], [1.88, 11.93], [1.23, 12.85]] };
const QUER = { z: -7.5, traufe: 6.75, first: 10.6, bogen: 0.5, stufen: [[3.4, 7.3], [2.8, 8.3], [2.2, 9.25], [1.6, 10.2], [1, 11.05]] };
function eckhaus(b) {
  const { F, G, lod } = b;
  const { hellgelb, gruen, holz, glas, ziegel, eisen, dunkel, rohr, gold } = FARBE;
  const { r } = ECKE;
  giebel(b, ECKE, hellgelb, gruen);
  dahinter(b, ECKE, hellgelb);
  const fein = { rahmen: gruen, rand: 0.045 };
  licht(b, 0.08, 9.6, 0.72, 1.14, { ...fein, reihen: [0.52, 0.48] });
  for (const x of [-1.42, -0.42, 0.6, 1.6]) licht(b, x, 7.14, 0.72, 1.18, { ...fein, reihen: [0.52, 0.48] });
  for (const x of [-2.78, -0.88, 1.08, 2.94]) licht(b, x, 4.38, 0.92, 1.6, { ...fein, reihen: [0.62, 0.38], quer: 1 });
  for (const [x, y] of [[0, 12.1], [-0.92, 11], [0.02, 11], [0.92, 11], [-2.1, 8.9], [2.2, 8.9], [-3.7, 3.45], [-2, 3.45], [-0.02, 3.45], [1.95, 3.45]]) anker(b, x, y, y > 12 ? 0.86 : 0.7);
  // unten Tür, Fenster, die zweiflügelige Tür und noch ein Fenster
  const an = b.brennt(0, 1);
  F.box(-3.78, 0.12, 0.02, 1, 2.3, 0.07, holz, { skip: 'k', bottom: true });
  G.rect(-3.78, 1.24, 0.07, 0.62, 1.02, glas, { licht: an });
  if (!lod) { for (const k of [1, 2]) F.rect(-3.78, 1.24 + k * 0.34, 0.083, 0.62, 0.04, holz); F.rect(-3.78, 1.24, 0.083, 0.04, 1.02, holz); F.rect(-3.78, 0.3, 0.07, 0.62, 0.74, FARBE.sims); }
  for (const [x, y, w] of [[-1.92, 0.56, 1.8], [2.8, 0.34, 1.7]]) {
    F.extrude(flachbogen(x, w + 0.14, y - 0.07, 2.42 - y, 0.12, lod ? 3 : 7), 0, 0.05, gruen, { caps: 'f', sides: !lod });
    F.rect(x, y, 0.062, w, 2.2 - y, holz);
    for (const i of [-1, 0, 1]) {
      G.rect(x + (i * (w - 0.04)) / 3, y + 0.06, 0.075, w / 3 - 0.09, 1.52 - y, glas, { licht: an });
      G.rect(x + (i * (w - 0.04)) / 3, 1.66, 0.075, w / 3 - 0.09, 0.48, glas, { licht: an });
    }
  }
  F.extrude(flachbogen(0.46, 1.84, 0.06, 2.3, 0.12, lod ? 3 : 7), 0, 0.05, gruen, { caps: 'f', sides: !lod });
  F.rect(0.46, 0.12, 0.062, 1.7, 2.06, holz);
  for (const [i, w] of [[-0.62, 0.32], [0, 0.72], [0.62, 0.32]]) { G.rect(0.46 + i, 0.24, 0.075, w, 1.42, glas, { licht: an }); G.rect(0.46 + i, 1.74, 0.075, w, 0.36, glas, { licht: an }); }
  F.box(0.46, 0, 0.12, 2, 0.1, 0.26, FARBE.stein, { skip: 'kb' });
  // zwei dunkelgrüne Gesimse, vorn und um die Ecke, darunter der Sockel
  for (const [y, h] of [[6.18, 0.24], [3.24, 0.22]]) {
    leiste(b, 0.05, y, 2 * r + 0.08, h, 0.1, gruen);
    b.at(r, 0, -TIEF / 2, Math.PI / 2, () => leiste(b, 0, y, TIEF - 0.02, h, 0.1, gruen));
  }
  F.box(0.01, 0, 0.01, 2 * r, 0.2, 0.05, dunkel, { skip: 'kb' });
  // die Laternen und die Wetterfahne
  if (!lod) for (const x of [-3.02, -0.72, 1.66, 3.88]) { F.box(x, 2.52, 0.13, 0.04, 0.04, 0.24, eisen, { skip: 'k', bottom: true }); F.frust(x, 2.56, 0.24, 0.1, 0.1, 0.2, 0.2, 0.26, gold, { bottom: true }); F.frust(x, 2.82, 0.24, 0.24, 0.24, 0.05, 0.05, 0.1, eisen, { bottom: true }); }
  F.rod([0, 13.4, -0.2], [0, 13.98, -0.2], 0.022, eisen, { seg: 4, caps: true });
  F.box(0, 13.74, -0.2, 0.5, 0.05, 0.03, eisen, { bottom: true });
  if (!lod) { F.box(-r + 0.07, 0.3, 0.1, 0.1, 6.1, 0.1, rohr, { bottom: true }); F.box(-r + 0.07, 6.4, 0.11, 0.24, 0.3, 0.2, rohr, { bottom: true }); }
  // die Seite an der Straße: der Quergiebel und seine Fenster
  b.at(r, 0, QUER.z, Math.PI / 2, () => {
    const oben = QUER.stufen.map(([x, y]) => [x, y]);
    const n = lod ? 6 : 10;
    const rund = d => Array.from({ length: n + 1 }, (_, i) => { const a = (i * Math.PI) / n; return [Math.cos(a) * (QUER.bogen + d), 11.05 + (QUER.bogen + d) * Math.sin(a)]; });
    const rechts = [[3.4, 6.7]];
    for (const [i, [x, y]] of oben.entries()) { if (i) rechts.push([x, oben[i - 1][1]]); rechts.push([x, y]); }
    F.extrude([...rechts, ...rund(0), ...rechts.map(([x, y]) => [-x, y]).reverse()], -DICK, 0.012, hellgelb, { caps: 'fb', bottom: true });
    b.dach(() => {
      for (const [i, [x, y]] of oben.entries()) {
        const innen = (oben[i + 1]?.[0] ?? QUER.bogen) - 0.05;
        for (const s of [-1, 1]) F.box((s * (x + 0.1 + innen)) / 2, y, -DICK / 2 + 0.02, x + 0.1 - innen, 0.12, DICK + 0.2, gruen, { bottom: true });
      }
      F.extrude([...rund(0.1), ...rund(-0.02).reverse()], -DICK - 0.05, 0.09, gruen, { bottom: true });
      // sein Dach läuft in das große hinein
      const bis = -r + ((ECKE.first - QUER.first) / (ECKE.first - ECKE.traufe)) * r;
      for (const s of [-1, 1]) { const d = [[s * 3.3, QUER.traufe - 0.04, -0.04], [0, QUER.first, -0.2], [0, QUER.first, bis]]; F.tri(...(s < 0 ? d : d.reverse()), ziegel); }
    });
    for (const x of [-0.95, 0.95]) licht(b, x, 7.2, 0.72, 1.18, { ...fein, reihen: [0.52, 0.48] });
    anker(b, 0, 8.7, 0.7);
    for (const x of [-5.8, -2.9, 0, 2.9]) { licht(b, x, 4.38, 0.92, 1.6, { ...fein, reihen: [0.62, 0.38], quer: 1 }); licht(b, x, 0.9, 0.92, 1.7, { ...fein, reihen: [0.62, 0.38], quer: 1 }); }
    F.box(-1.5, 0, 0.012, TIEF - 0.1, 0.2, 0.05, dunkel, { skip: 'kb' });
  });
}

/** Der Markt von Westen. Die Häuser stehen abwechselnd ein paar Zentimeter vor und zurück, wie im Original. */
export const marktFriedrichstadt = klinker(bauwerk(46.7, 13, 17.8, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  const steht = (h, z, bau) => b.at(h.mitte, 0, z, 0, bau);
  steht(APOTHEKE, 0, () => apotheke(b));
  steht(HOCH, 0.06, () => hochhaus(b));
  steht(HELL, 0.02, () => helleshaus(b));
  steht(KLEIN, -0.03, () => kleineshaus(b));
  steht(BRAUN, 0.03, () => braunhaus(b));
  steht(ECKE, 0, () => eckhaus(b));
})), FARBE.braun, FARBE.backstein);

// Gera, der Markt, wie man ihn hinter dem Simsonbrunnen sieht: das Rathaus mit seinem hohen achteckigen Turm, davor der Vorbau mit
// dem bunten Portal und dem Balkon, links und rechts die beiden Flügel mit ihren verzierten Giebeln.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { circle, loft, ngon, outward, prism } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { fenster } from './ortsbild-goerlitz.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { beidseits, flach, leiste, oval, raute } from './ortsbild-landsberg.js';

const S = 0.74;
const FARBE = {
  putz: mix(PUTZ.weiss[0], PUTZ.land[1], 0.14), schatten: mix(FASSADE.kalk, STEIN.kalk, 0.35), grau: mix(mix(FASSADE.zink, FASSADE.blech, 0.62), P.ink, 0.2), feld: mix(FASSADE.stahl, FASSADE.blech, 0.35), hell: mix(FASSADE.nebel, STEIN.kalk, 0.4), relief: mix(FASSADE.weiss, FASSADE.nebel, 0.35),
  bosse: mix(FASSADE.zink, FASSADE.stahl, 0.1), fuge: mix(FASSADE.nebel, FASSADE.zink, 0.08), kranz: mix(FASSADE.zink, FASSADE.nebel, 0.2), schiefer: mix(mix(DECKE.schiefer, LACK.taube, 0.3), LACK.kornblume, 0.12), kante: mix(mix(DECKE.schiefer, P.ink, 0.35), LACK.kornblume, 0.1), schwarz: mix(P.ink, DECKE.schiefer, 0.2), saum: mix(FASSADE.nebel, FASSADE.zink, 0.75),
  gewaende: mix(FASSADE.weiss, FASSADE.nebel, 0.4), holz: mix(mix(HOLZ.eiche, LACK.weinrot, 0.4), P.ink, 0.5), tuer: mix(HOLZ.eiche, P.ink, 0.35), tief: mix(DUNKEL, STEIN.bruch, 0.12), scheibe: mix(P.glassDark, FASSADE.anthrazit, 0.25), eisen: mix(P.darkMetal, P.ink, 0.4),
  portal: mix(FASSADE.stahl, FASSADE.zink, 0.3), skulptur: mix(FASSADE.stahl, FASSADE.zink, 0.85), dunkel: mix(FASSADE.stahl, P.ink, 0.45), gold: P.gold, rot: mix(LACK.weinrot, LACK.lachs, 0.3), haut: mix(HOLZ.eiche, LACK.lachs, 0.4), gruen: mix(LACK.tanne, P.ink, 0.1), blatt: mix(LACK.weinrot, P.ink, 0.1), travertin: mix(STEIN.hellsand, PUTZ.sand[0], 0.25),
};
const FLACH = { caps: 'f', sides: false };

// Grundriss: der Turm steht mit seiner Mitte fast in der Flucht der Flügel, der Vorbau reicht noch etwas weiter vor.
const A = 4; // vom Mittelpunkt des Turms bis zu einer Seite
const TURM = -3; // Tiefe seiner Mitte
const WAND = -3.1; // Vorderwand der Flügel
const VORN = 1.6; // Vorderseite des Vorbaus
const VB = 4.95; // seine halbe Breite
const BALKON = 8.4;
const [LINKS, RECHTS] = [-17.3, 14];
const TIEF = 13.6;
const ECK = Math.PI / 8;
/** Achteck mit dem Abstand a von der Mitte bis zu den Seiten. */
const achteck = a => ngon(8, a / Math.cos(ECK), ECK);
/** Seite i des Turms: 0 schaut zum Platz, 1 halb nach rechts, 2 nach rechts, −1 halb nach links. a: Abstand der Wand von der Mitte. */
const seite = (b, i, a, fn) => b.at(a * Math.sin(i * 2 * ECK), 0, a * Math.cos(i * 2 * ECK), i * 2 * ECK, fn);
/** Achteckiges Gesims aus Ringen [Abstand, Höhe]. */
const ring = (b, stufen, farbe) => loft(b.F, stufen.map(([a, y]) => [achteck(a), y]), farbe, { top: false });

// ---- Schmuck, der sich wiederholt ----------------------------------------------------------------------------------------------------
/** Weißes Relief in einem Giebel: ein Kopf, daneben zwei eingerollte Blätter. w: Breite, h: Höhe des Reliefs. */
function relief(b, x, y, z, w, h) {
  const { relief: weiss } = FARBE;
  if (b.lod) return flach(b, [[-w * 0.36, 0], [w * 0.36, 0], [w * 0.1, h * 0.8], [-w * 0.1, h * 0.8]], x, y, z, weiss);
  flach(b, oval(h * 0.21, h * 0.26, 8), x, y + h * 0.72, z + 0.018, weiss);
  flach(b, beidseits([[h * 0.42, 0], [h * 0.3, h * 0.36], [h * 0.1, h * 0.56]]), x, y, z, weiss);
  for (const s of [-1, 1]) {
    flach(b, [[0.12, 0.04], [0.3, 0.02], [0.5, 0], [0.4, 0.14], [0.3, 0.22], [0.2, 0.2]].map(([p, q]) => [s * p * w, q * h]), x, y, z, weiss);
    flach(b, circle(h * 0.17, 8), x + s * w * 0.2, y + h * 0.36, z + 0.018, weiss);
    flach(b, circle(h * 0.1, 7), x + s * w * 0.33, y + h * 0.26, z + 0.018, weiss);
  }
}
/** Dreiecksgiebel mit Relief: w breit, h hoch, unten bei y. */
function giebel(b, x, y, w, h) {
  const { grau, feld } = FARBE;
  const r = w / 2;
  leiste(b, x, y, w, 0.2, 0.26, grau);
  b.F.extrude(outward([[-r - 0.06, 0.2], [r + 0.06, 0.2], [0, h]].map(([p, q]) => [x + p, y + q])), 0, 0.22, grau, { caps: 'f' });
  const k = 1 - 0.44 / h;
  flach(b, [[-r * k, 0.24], [r * k, 0.24], [0, 0.24 + (h - 0.2) * k]], x, y, 0.236, feld);
  relief(b, x, y + 0.27, 0.254, w * k, (h - 0.2) * k * 0.84);
}
/** Zwei hohe Fenster in einem gemeinsamen grauen Gewände, darüber der Giebel. y: Unterkante der Scheiben. */
function zwilling(b, x, y, h, giebelhoehe) {
  const { F, lod } = b;
  const { grau, holz } = FARBE;
  F.box(x, y - 0.2, 0.02, 2.76, h + 0.5, 0.06, grau, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) fenster(b, x + s * 0.66, y, 1.06, h, { holz, quer: 1 });
  leiste(b, x, y - 0.34, 3.14, 0.16, 0.2, grau);
  if (!lod) leiste(b, x, y + h + 0.29, 2.6, 0.15, 0.1, grau);
  giebel(b, x, y + h + 0.43, 3.36, giebelhoehe);
}
/** Turmfenster: ein Fenster im grauen Gewände, unten ein Brett auf zwei Konsolen, oben ein flacher Bogen mit Relief. */
function turmfenster(b, y) {
  const { F, lod } = b;
  const { grau, feld, holz } = FARBE;
  const n = lod ? 4 : 8;
  fenster(b, 0, y, 1.02, 1.38, { rahmen: grau, rand: 0.24, holz, quer: 1 });
  leiste(b, 0, y - 0.38, 1.94, 0.14, 0.2, grau);
  if (!lod) for (const s of [-1, 1]) F.box(s * 0.82, y - 0.64, 0.05, 0.2, 0.27, 0.12, grau, { skip: 'k', bottom: true });
  const o = y + 1.72;
  leiste(b, 0, o, 1.86, 0.2, 0.16, grau);
  F.extrude(outward(flachbogen(0, 2.14, o + 0.2, 0.66, 0.56, n)), 0, 0.2, grau, { caps: 'f', bottom: true });
  F.extrude(outward(flachbogen(0, 1.62, o + 0.28, 0.42, 0.38, n)), 0.2, 0.215, feld, FLACH);
  if (!lod) relief(b, 0, o + 0.3, 0.233, 1.4, 0.4);
}
/** Runde Halbsäule an einer Ecke des Turms, von y0 bis y1, oben mit Schnecken. spitz: Sie endet unten frei in einer Spitze. */
function ecksaeule(b, i, y0, y1, spitz) {
  const { F, lod } = b;
  const { grau } = FARBE;
  const w = (2 * i + 1) * ECK;
  const r = A / Math.cos(ECK);
  b.at(r * Math.sin(w), 0, r * Math.cos(w), w, () => {
    const fuss = spitz ? y0 + 0.4 : y0;
    prism(F, ngon(lod ? 4 : 6, 0.27, lod ? 0 : ECK), fuss, y1 - 0.3, grau, { top: false });
    if (spitz) loft(F, [[ngon(lod ? 4 : 6, 0.05, lod ? 0 : ECK), y0], [ngon(lod ? 4 : 6, 0.27, lod ? 0 : ECK), fuss]], grau, { top: false, bottom: true });
    else F.box(0, y0, 0, 0.7, 0.3, 0.6, grau, { skip: 'kb' });
    F.box(0, y1 - 0.32, 0.02, 0.76, 0.32, 0.6, grau, { skip: 'kt', bottom: true });
    if (!lod) for (const s of [-1, 1]) F.extrude(circle(0.15, 7).map(([p, q]) => [s * 0.36 + p, y1 - 0.4 + q]), 0, 0.36, grau, { caps: 'f' });
  });
}

// ---- Der Turm ------------------------------------------------------------------------------------------------------------------------
const GESIMS = [15.6, 20.9, 27.6, 35.2]; // Mitte der vier Gesimse
const UMGANG = 38.4;

/** Turmuhr: schwarzes Blatt mit goldenen Stundenstrichen, die Mitte dunkelrot, goldene Zeiger. */
function uhr(b, y) {
  const { F, lod } = b;
  const { gold, blatt, eisen } = FARBE;
  const r = 1.14;
  flach(b, circle(r, lod ? 10 : 22), 0, y, 0.05, eisen);
  flach(b, circle(r * 0.56, lod ? 8 : 16), 0, y, 0.068, blatt);
  for (let i = 0; i < 12; i++) {
    if (lod && i % 3) continue;
    b.xf([0, y, 0.068], [0, 0, (-i * Math.PI) / 6], 1, () => F.rect(0, r * 0.62, 0, i % 3 ? 0.1 : 0.17, r * 0.32, gold));
  }
  for (const [w, l, d] of [[0.16, 0.92, 0.09], [-1.9, 0.62, 0.13]]) b.xf([0, y, 0.09], [0, 0, w], 1, () => F.poly([[-d / 2, -0.18, 0], [d / 2, -0.18, 0], [d * 0.7, l * r * 0.7, 0], [0, l * r, 0], [-d * 0.7, l * r * 0.7, 0]], gold));
}
/** Eisernes Geländer auf der Strecke w um x = 0: zwei Holme und dünne Stäbe. */
function stabgelaender(b, w, y, h) {
  const { F, lod } = b;
  const { eisen } = FARBE;
  for (const v of lod ? [h] : [0.12, h]) F.box(0, y + v - 0.05, 0, w, 0.05, 0.05, eisen, { bottom: true });
  if (lod) return;
  const n = Math.round(w / 0.4);
  for (let i = 0; i < n; i++) F.rect(((i + 0.5) / n - 0.5) * w, y + 0.12, 0, 0.035, h - 0.16, eisen, { beide: true });
}
function turmschaft(b) {
  const { F, lod } = b;
  const { putz, schatten, grau, holz, tief } = FARBE;
  prism(F, achteck(A), BALKON - 0.1, UMGANG - 0.2, putz, { top: false });
  for (const y of GESIMS) ring(b, lod ? [[A, y - 0.34], [A + 0.36, y + 0.08], [A, y + 0.26]] : [[A, y - 0.34], [A + 0.12, y - 0.3], [A + 0.13, y - 0.08], [A + 0.36, y + 0.04], [A + 0.36, y + 0.16], [A, y + 0.26]], grau);
  // die Halbsäulen an den Ecken; hinten verschwindet der Turm im Dach
  const stock = [[BALKON, GESIMS[0]], [GESIMS[0], GESIMS[1]], [GESIMS[1], GESIMS[2]], [GESIMS[2], GESIMS[3]], [GESIMS[3], UMGANG - 0.3]];
  for (const i of [-3, -2, -1, 0, 1, 2]) for (const [k, [y0, y1]] of stock.entries()) {
    const seitlich = i === 1 || i === -2;
    if ((i === 2 || i === -3) && k < 2) continue;
    ecksaeule(b, i, k ? y0 + 0.24 : seitlich ? BALKON + 2.2 : BALKON, y1 - 0.32, !k && seitlich);
  }
  // die Fenster steigen wie die Treppe innen von Seite zu Seite an
  for (const [i, hoehen] of [[0, [17.3, 23, 29.1, 32.75]], [1, [16.9, 22.7, 29.35]], [2, [29.1, 32.75]], [-1, [24, 29]], [-2, [29.1, 32.75]]]) seite(b, i, A, () => { for (const y of hoehen) turmfenster(b, y); });
  for (const i of [0, 2, -2]) seite(b, i, A, () => uhr(b, 36.66));
  for (const i of [1, -1]) seite(b, i, A, () => fenster(b, 0, 36.25, 0.7, 0.8, { rahmen: grau, rand: 0.2, holz, quer: 0 }));
  // hinter dem Balkon: vorn eine helle Nische, rechts die Tür
  seite(b, 0, A, () => { flach(b, flachbogen(0, 1.96, BALKON, 2.05, 0.7, lod ? 4 : 10), 0, 0, 0.02, schatten); flach(b, flachbogen(0, 1.6, BALKON, 1.8, 0.58, lod ? 4 : 10), 0, 0, 0.038, putz); });
  seite(b, 1, A, () => { F.box(0.1, BALKON, 0.02, 1.3, 2.4, 0.06, grau, { skip: 'kb' }); F.rect(0.1, BALKON + 0.05, 0.068, 0.88, 2.12, holz); b.G.rect(0.1, BALKON + 0.9, 0.084, 0.62, 1.1, tief, { licht: b.brennt(0, BALKON) }); });
}
/** Wohnung des Türmers über dem Umgang, die Haube, die offene Laterne und die Spitze. */
function turmkopf(b) {
  const { F, lod } = b;
  const { putz, grau, kranz, schiefer, kante, schwarz, gewaende, eisen, gold, holz } = FARBE;
  const a = 3.3;
  b.dach(() => loft(F, (lod ? [[A, UMGANG - 0.75], [A + 0.6, UMGANG - 0.2], [A + 0.6, UMGANG]] : [[A, UMGANG - 0.8], [A + 0.2, UMGANG - 0.6], [A + 0.24, UMGANG - 0.42], [A + 0.6, UMGANG - 0.2], [A + 0.6, UMGANG]]).map(([w, y]) => [achteck(w), y]), grau));
  prism(F, achteck(a), UMGANG, 40.8, putz, { top: false });
  for (const i of [-2, -1, 0, 1, 2]) seite(b, i, a, () => fenster(b, 0, 39.16, 0.92, 1.02, { rahmen: grau, rand: 0.17, holz, quer: 1 }));
  if (!lod) for (let i = 0; i < 8; i++) { const [w, r] = [(2 * i + 1) * ECK, a / Math.cos(ECK)]; b.at(r * Math.sin(w), 0, r * Math.cos(w), w, () => F.box(0, UMGANG, -0.04, 0.44, 2.3, 0.2, grau, { skip: 'kbt' })); }
  for (let i = 0; i < 8; i++) seite(b, i, A + 0.48, () => stabgelaender(b, 2 * (A + 0.48) * Math.tan(ECK), UMGANG, 1.12));
  if (!lod) for (let i = 0; i < 8; i++) { const [w, r] = [(2 * i + 1) * ECK, (A + 0.48) / Math.cos(ECK)]; F.rod([r * Math.sin(w), UMGANG, r * Math.cos(w)], [r * Math.sin(w), UMGANG + 1.7, r * Math.cos(w)], 0.045, eisen, { seg: 4, r1: 0.012 }); }
  ring(b, [[a, 40.6], [a + 0.2, 40.75], [a + 0.24, 40.95], [a + 0.56, 41.12], [a + 0.56, 41.3]], kranz);
  b.dach(() => {
    loft(F, [[a + 0.6, 41.3], [3.12, 41.72], [2.95, 42.4], [2.55, 43.1], [1.9, 43.7]].map(([w, y]) => [achteck(w), y]), schiefer, { top: false });
    // die Laterne: unten und oben ein helles Gesims, dazwischen dunkle Bögen in Schiefer
    prism(F, achteck(1.5), 43.6, 47.3, schiefer, { top: false });
    ring(b, [[1.9, 43.7], [1.74, 44.1], [1.88, 44.24], [1.88, 44.4], [1.5, 44.56]], kranz);
    loft(F, [[1.5, 47.2], [1.98, 47.46], [1.98, 47.65]].map(([w, y]) => [achteck(w), y]), kranz);
    // darauf die kleine Zwiebel, die in eine lange dünne Spitze ausläuft
    loft(F, [[1.96, 47.65], [1.72, 48], [1.58, 48.5], [1.24, 49.2], [0.74, 49.8], [0.48, 50.6], [0.3, 52.2], [0.42, 52.3], [0.42, 52.5], [0.16, 52.7]].map(([w, y]) => [achteck(w), y]), schiefer);
  });
  for (let i = 0; i < 8; i++) if (i < 3 || i > 5) seite(b, i, 1.5, () => {
    F.extrude(flachbogen(0, 0.84, 44.85, 2.06, 0.42, lod ? 4 : 8), 0, 0.03, kante, FLACH);
    F.extrude(flachbogen(0, 0.64, 44.9, 1.92, 0.32, lod ? 4 : 8), 0.03, 0.045, schwarz, FLACH);
  });
  // drei Gauben auf der Haube, über den Uhren
  for (const i of [-2, 0, 2]) seite(b, i, 3.14, () => {
    F.box(0, 41.4, -0.5, 1, 1.5, 1.02, kante, { skip: 'kbt' });
    fenster(b, 0, 41.62, 0.66, 1.1, { rahmen: gewaende, rand: 0.1, holz: gewaende, quer: 1 });
    b.dach(() => F.extrude(outward([[-0.66, 42.86], [0.66, 42.86], [0.6, 43], [0, 43.3], [-0.6, 43]]), -1.1, 0.16, gewaende, { bottom: true }));
  });
  F.rod([0, 52.6, 0], [0, 57, 0], 0.09, eisen, { seg: lod ? 4 : 6, r1: 0.03, caps: true });
  F.ball(0, 54.8, 0, 0.46, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.extrude(outward([[0.05, 56], [0.7, 56.02], [0.98, 56.4], [1.12, 56.86], [0.86, 56.66], [0.05, 56.62]]), -0.03, 0.03, gold);
  if (!lod) F.extrude(outward([[-0.05, 56.2], [-0.05, 56.3], [-0.7, 56.46], [-0.98, 56.38], [-0.7, 56.34]]), -0.03, 0.03, eisen);
}

// ---- Der Vorbau mit dem Portal ---------------------------------------------------------------------------------------------------------
/** Spitz zulaufende Quader in zwölf Lagen auf einer Wand von u0 bis u1. links: Dort beginnt die Teilung mit dem halben Stein. */
function bossen(b, u0, u1, n) {
  const { F, lod } = b;
  const { bosse, fuge } = FARBE;
  const [w, H] = [u1 - u0, 4.5];
  F.rect((u0 + u1) / 2, 0, lod ? 0.03 : 0.012, w, H, lod ? mix(bosse, fuge, 0.35) : fuge);
  if (lod) return;
  const h = H / 12;
  const l = w / (n + 0.5);
  for (let i = 0; i < 12; i++) {
    let u = u0;
    for (let k = 0; k <= n; k++) {
      const ll = k === (i % 2 ? n : 0) ? l / 2 : l;
      b.xf([u + ll / 2, (i + 0.5) * h, 0.02], [Math.PI / 2, 0, 0], 1, () => F.frust(0, 0, 0, ll - 0.03, h - 0.03, ll - 0.24, h - 0.2, 0.09, bosse, { skip: 'b' }));
      u += ll;
    }
  }
}
/** Blinde Nische mit rundem Bogen. */
function nische(b, x) {
  const { schatten, putz } = FARBE;
  const n = b.lod ? 4 : 8;
  flach(b, flachbogen(0, 0.82, 4.98, 1.92, 0.41, n), x, 0, 0.02, schatten);
  flach(b, flachbogen(0.03, 0.74, 4.98, 1.85, 0.37, n), x, 0, 0.038, putz);
}
/** Grundriss des Balkons, um e größer als der Vorbau; in der Mitte springt er um m weiter vor. */
const platte = (e, m) => [[-VB - e, WAND], [VB + e, WAND], [VB + e, VORN + e], [2.7, VORN + e], [2.3, VORN + e + m], [-2.3, VORN + e + m], [-2.7, VORN + e], [-VB - e, VORN + e]];
/** Geländer des Balkons auf der Strecke w: Holme, dazwischen stehende Ovale, die sich überschneiden. */
function ovalgelaender(b, w) {
  const { F, lod } = b;
  const { eisen } = FARBE;
  for (const v of [0.08, 1.02]) F.box(0, BALKON + v, 0, w, 0.05, 0.05, eisen, { bottom: true });
  if (lod) return;
  const n = Math.max(1, Math.round(w / 0.42));
  const l = w / n;
  for (let i = 0; i < n; i++) F.extrude(oval(l * 0.62, 0.44, 12).map(([p, q]) => [(i + 0.5) * l - w / 2 + p, BALKON + 0.58 + q]), -0.012, 0.012, eisen, { sides: false, holes: [oval(l * 0.62 - 0.045, 0.395, 12).map(([p, q]) => [(i + 0.5) * l - w / 2 + p, BALKON + 0.58 + q])] });
}
function vorbau(b) {
  const { F, lod } = b;
  const { putz, grau, eisen, gruen } = FARBE;
  const lang = VORN - WAND;
  b.at(0, 0, VORN, 0, () => {
    F.rect(0, 0, 0, 2 * VB, 7.75, putz);
    for (const s of [-1, 1]) {
      bossen(b, s < 0 ? -VB : 2.3, s < 0 ? -2.3 : VB, 2);
      F.box(s * (2.3 + VB + 0.2) / 2, 4.5, 0.1, VB + 0.2 - 2.3, 0.3, 0.22, grau, { skip: 'k', bottom: true });
      for (const x of [3.05, 4.2]) nische(b, s * x);
    }
  });
  for (const s of [-1, 1]) b.at(s * VB, 0, (VORN + WAND) / 2, (s * Math.PI) / 2, () => {
    F.rect(0, 0, 0, lang, 7.75, putz);
    bossen(b, -lang / 2, lang / 2, 4);
    F.box(0, 4.5, 0.1, lang, 0.3, 0.22, grau, { skip: 'klr', bottom: true });
    for (const u of [0.8, 1.96, 3.12]) nische(b, s * (u - lang / 2));
  });
  b.dach(() => loft(F, lod ? [[platte(0, 0), 7.65], [platte(0.5, 0.4), 8.15], [platte(0.5, 0.4), BALKON]] : [[platte(0, 0), 7.62], [platte(0.14, 0), 7.68], [platte(0.16, 0), 7.86], [platte(0.44, 0.3), 8.06], [platte(0.54, 0.42), 8.2], [platte(0.54, 0.42), BALKON]], grau));
  const g = VORN + 0.44;
  for (const s of [-1, 1]) {
    b.at(s * (VB + 0.44), 0, (g + WAND) / 2 + 0.1, Math.PI / 2, () => ovalgelaender(b, g - WAND - 0.2));
    b.at(s * (VB + 0.44 + 2.74) / 2, 0, g, 0, () => ovalgelaender(b, VB + 0.44 - 2.74));
    if (!lod) for (const [x, z] of [[VB + 0.44, g], [2.72, g], [2.26, g + 0.42]]) F.rod([s * x, BALKON, z], [s * x, BALKON + 1.14, z], 0.045, eisen, { seg: 4, caps: true });
  }
  for (const s of [-1, 1]) b.at(s * 2.49, 0, g + 0.21, s * 0.74, () => ovalgelaender(b, 0.54));
  b.at(0, 0, g + 0.42, 0, () => { ovalgelaender(b, 4.5); flach(b, beidseits([[0.05, 0.12], [0.34, 0.3], [0.4, 0.62], [0.3, 0.92], [0.12, 1.02]]), 0, BALKON, 0.04, gruen); if (!lod) flach(b, raute(0.34, 0.5), 0, BALKON + 0.55, 0.058, eisen); });
  portal(b);
}
/** Bärtiger Mann oder Edelfrau als Säule neben der Tür: unten ein Löwenkopf, oben ein Kapitell mit Schnecken. */
function hermensaeule(b, x) {
  const { F, lod } = b;
  const { portal: stein, skulptur: hell, relief: weiss } = FARBE;
  F.box(x, 0.24, 0.26, 0.6, 0.66, 0.5, stein, { skip: 'kb' });
  F.box(x, 0.9, 0.24, 0.48, 0.44, 0.42, stein, { skip: 'kb' });
  F.box(x, 1.34, 0.26, 0.62, 0.14, 0.52, hell, { skip: 'k', bottom: true });
  F.box(x, 1.48, 0.24, 0.48, 0.26, 0.42, stein, { skip: 'kb' });
  F.frust(x, 1.74, 0.24, 0.26, 0.26, 0.42, 0.34, 1.35, hell, { skip: 'kb' });
  F.frust(x, 3.09, 0.24, 0.44, 0.34, 0.36, 0.28, 0.46, hell, { skip: 'k', bottom: true });
  F.box(x, 3.55, 0.26, 0.22, 0.3, 0.26, weiss, { skip: 'kb' });
  F.box(x, 3.85, 0.26, 0.54, 0.3, 0.46, hell, { skip: 'k', bottom: true });
  if (lod) return;
  flach(b, beidseits([[0.04, 0.96], [0.12, 1.06], [0.15, 1.24], [0.06, 1.28]]), x, 0, 0.47, hell);
  flach(b, [[-0.1, 3.4], [0.1, 3.4], [0.09, 3.6], [-0.09, 3.6]], x, 0, 0.41, weiss);
  for (const s of [-1, 1]) F.extrude(circle(0.12, 7).map(([p, q]) => [x + s * 0.22 + p, 3.9 + q]), 0.4, 0.52, hell, { caps: 'f' });
}
/** Wappen im Relief: goldener Schild, oben Helmzier. farbe: ein zweiter Ton in zwei Feldern. */
function wappen(b, x, y, w, h, farbe) {
  const { gold } = FARBE;
  flach(b, beidseits(b.lod ? [[0.2, 0], [0.5, 0.4], [0.3, 1]] : [[0.04, 0], [0.2, 0.04], [0.32, 0.14], [0.48, 0.2], [0.5, 0.44], [0.4, 0.56], [0.5, 0.74], [0.42, 0.96], [0.24, 0.9], [0.1, 1]]).map(([p, q]) => [p * w, q * h]), x, y, 0.2, gold);
  if (b.lod) return;
  flach(b, beidseits([[0.02, 0.1], [0.2, 0.2], [0.23, 0.52]]).map(([p, q]) => [p * w, q * h]), x, y, 0.218, farbe);
  for (const [s, v] of [[-1, 0.36], [1, 0.2]]) flach(b, [[0, 0], [s * 0.19, 0], [s * 0.19, 0.15], [0, 0.15]].map(([p, q]) => [p * w, (q + v) * h]), x, y, 0.236, gold);
}
/** Dunkle Tafel mit goldenen Zeilen. */
function tafel(b, x, y, w, h, zeilen) {
  const { F, lod } = b;
  const { gold, dunkel } = FARBE;
  F.box(x, y, 0.14, w, h, 0.1, gold, { skip: 'k', bottom: true });
  F.rect(x, y + 0.045, 0.205, w - 0.09, h - 0.09, dunkel);
  if (!lod) for (let i = 0; i < zeilen; i++) F.rect(x, y + 0.09 + ((h - 0.16) * i) / zeilen, 0.223, (w - 0.2) * (i % 2 ? 1 : 0.9), (h * 0.36) / zeilen, gold);
}
function portal(b) {
  const { F, lod } = b;
  const { portal: stein, skulptur: hell, dunkel, relief: weiss, gold, tuer, tief, eisen, rot, haut, gruen, travertin } = FARBE;
  const n = lod ? 5 : 12;
  b.at(0, 0, VORN, 0, () => {
    b.dach(() => { for (const [i, w] of [4.9, 3.9, 2.9].entries()) F.box(0, i * 0.23, (1.66 - i * 0.42) / 2, w, 0.23, 1.66 - i * 0.42, travertin, { skip: 'kb' }); });
    F.rect(0, 0, 0.014, 4.6, 7.62, mix(stein, hell, 0.25));
    F.box(0, 0, 0.05, 4.24, 4.2, 0.12, stein, { skip: 'kbt' });
    // die Tür mit dem Gitter im Bogen, rundum der breite Bogen mit den drei Männern
    F.extrude(flachbogen(0, 2.72, 2.76, 1.36, 1.36, n), 0.1, 0.24, hell, { caps: 'f', bottom: true });
    F.box(0, 0.69, 0.13, 1.66, 2.07, 0.12, hell, { skip: 'kbt' });
    F.rect(0, 0.69, 0.205, 1.38, 2.0, tuer);
    F.extrude(flachbogen(0, 1.4, 2.76, 0.7, 0.7, n), 0.24, 0.255, tief, FLACH);
    F.box(0, 2.68, 0.2, 1.5, 0.09, 0.14, tuer, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) {
      F.rect(s * 1.12, 1.3, 0.128, 0.56, 1.36, dunkel);
      F.box(s * 1.13, 2.66, 0.17, 0.72, 0.1, 0.16, gold, { skip: 'k', bottom: true });
      F.box(s * 1.14, 1.2, 0.22, 0.8, 0.12, 0.26, dunkel, { skip: 'k', bottom: true });
      hermensaeule(b, s * 1.79);
      if (lod) continue;
      F.frust(s * 1.14, 0.72, 0.2, 0.12, 0.1, 0.5, 0.26, 0.48, hell, { skip: 'kt', bottom: true });
      flach(b, beidseits([[0.06, 0], [0.26, 0.22], [0.2, 0.3]]), s * 1.12, 2.3, 0.146, gold);
      flach(b, oval(0.09, 0.11, 7), s * 1.12, 2.46, 0.164, weiss);
      // bärtige Köpfe in den Zwickeln und im Bogen
      flach(b, circle(0.2, 9), s * 1.28, 3.84, 0.128, dunkel);
      flach(b, [[-0.08, 0.14], [0.08, 0.14], [0.09, -0.06], [0, -0.3], [-0.09, -0.06]], s * 1.28, 3.84, 0.146, weiss);
      flach(b, [[-0.2, -0.26], [0.2, -0.26], [0.16, 0], [-0.16, 0]], s * 0.86, 3.22, 0.258, hell);
      flach(b, oval(0.1, 0.13, 7), s * 0.86, 3.3, 0.276, weiss);
      flach(b, [[0.14, 0.86], [0.44, 0.76], [0.66, 0.6], [0.6, 0.78], [0.4, 0.98], [0.2, 1.08]].map(([p, q]) => [s * p, 2.86 + q]), 0, 0, 0.258, stein);
      for (let i = 0; i < 3; i++) F.torus(s * (0.18 + i * 0.17), 2.98 + (i ? 0 : 0.2), 0.26, 0.08, 0.014, eisen, { seg: 7, tube: 3 });
    }
    F.extrude(circle(1, 24).filter(([, q]) => q >= -1e-9).map(([p, q]) => [p * 1.42, 2.76 + q * 1.42]), 0.1, 0.2, stein, { caps: 'f' });
    if (!lod) {
      flach(b, [[-0.26, 0.76], [0.26, 0.76], [0.2, 1.06], [-0.2, 1.06]], 0, 2.76, 0.258, stein);
      flach(b, oval(0.11, 0.14, 8), 0, 3.92, 0.276, weiss);
      F.box(0, 1.32, 0.21, 1, 0.6, 0.03, mix(tuer, eisen, 0.4), { skip: 'k', bottom: true });
      flach(b, oval(0.11, 0.17, 8), 0, 1.76, 0.243, eisen);
      for (let i = -3; i <= 3; i++) F.rect(i * 0.17, 0.78, 0.223, 0.05, 0.36, eisen);
    }
    // darüber liegen drei Gesimse mit goldenen Leisten, dazwischen Tafeln, Wappen und Figuren
    const gesims = (y, h, r) => { F.box(0, y, 0.24, 2 * r, h, 0.5, stein, { skip: 'k', bottom: true }); F.rect(0, y + h * 0.32, 0.508, 2 * r, h * 0.3, gold); };
    F.box(0, 4.36, 0.05, 4.1, 0.66, 0.18, stein, { skip: 'kbt' });
    gesims(4.2, 0.17, 2.18);
    gesims(5.0, 0.18, 2.1);
    F.box(0, 5.18, 0.05, 4.3, 1.04, 0.18, stein, { skip: 'kbt' });
    gesims(6.2, 0.26, 2.22);
    tafel(b, -1.08, 4.44, 1.16, 0.48, 5);
    tafel(b, 1.08, 4.44, 1.16, 0.48, 5);
    wappen(b, 0, 4.38, 0.74, 0.62, dunkel);
    for (const s of [-1, 1]) F.frust(s * 1.98, 4.37, 0.3, 0.3, 0.26, 0.2, 0.2, 0.66, hell, { skip: 'kb' });
    wappen(b, -0.88, 5.22, 0.8, 0.94, rot);
    wappen(b, 0.38, 5.22, 0.8, 0.94, rot);
    // zwei Ritter in dunklen Nischen, der wilde Mann in der Mitte, rechts die goldene Inschrift
    for (const x of [-1.5, 1.0]) { F.rect(x, 5.22, 0.148, 0.36, 0.94, dunkel); F.frust(x, 5.24, 0.22, 0.14, 0.12, 0.26, 0.14, 0.62, hell, { skip: 'kb' }); F.box(x, 5.86, 0.22, 0.13, 0.18, 0.13, hell, { skip: 'kb' }); }
    F.frust(-0.25, 5.2, 0.22, 0.14, 0.12, 0.24, 0.14, 0.66, haut, { skip: 'kb' });
    F.box(-0.25, 5.86, 0.22, 0.15, 0.2, 0.14, haut, { skip: 'kb' });
    if (!lod) F.box(-0.25, 5.46, 0.24, 0.24, 0.12, 0.16, gruen, { skip: 'k', bottom: true });
    for (let i = 0; i < (lod ? 2 : 6); i++) F.rect(1.47, 5.3 + i * (lod ? 0.4 : 0.14), 0.15, 0.44, lod ? 0.2 : 0.06, gold);
    for (const s of [-1, 1]) flach(b, beidseits(lod ? [[0.1, 0], [0.1, 0.8]] : [[0.03, 0], [0.13, 0.2], [0.05, 0.3], [0.14, 0.46], [0.04, 0.56], [0.1, 0.74], [0.02, 0.84]]), s * 1.93, 5.28, 0.158, gold);
    // der Giebel mit dem Doppeladler
    F.extrude(outward([[-1.78, 6.46], [1.78, 6.46], [0, 7.58]]), 0, 0.4, stein, { caps: 'f' });
    flach(b, [[-1.36, 6.5], [1.36, 6.5], [0, 7.36]], 0, 0, 0.416, dunkel);
    if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const t = (i + 0.7) / 11.6; flach(b, raute(0.09, 0.09), s * 1.6 * (1 - t), 6.52 + 0.99 * t, 0.42, gold); }
    flach(b, beidseits(lod ? [[0.4, 6.5], [0.6, 6.75], [0.3, 7.15]] : [[0.1, 6.5], [0.34, 6.52], [0.5, 6.6], [0.66, 6.6], [0.64, 6.8], [0.46, 6.92], [0.4, 7.04], [0.24, 7.12], [0.1, 7.2]]), 0, 0, 0.434, gold);
    flach(b, beidseits(lod ? [[0.14, 6.54], [0.2, 7.0]] : [[0.03, 6.51], [0.1, 6.55], [0.12, 6.63], [0.26, 6.64], [0.36, 6.78], [0.35, 7], [0.24, 6.9], [0.16, 6.82], [0.09, 6.86], [0.1, 6.98], [0.22, 7.04], [0.12, 7.12], [0.05, 7.07], [0.02, 6.9]]), 0, 0, 0.452, eisen);
    if (!lod) for (const s of [-1, 1]) flach(b, [[0.72, 6.54], [1.16, 6.54], [1.02, 6.66], [0.86, 6.76], [0.76, 6.68]].map(([p, q]) => [s * p, q]), 0, 0, 0.434, gold);
  });
}

// ---- Die beiden Flügel ---------------------------------------------------------------------------------------------------------------
const [TRAUFE, KNICK, FIRST] = [15.95, 19.6, 25.5];
/** Umriss eines Giebels: x zählt von der Vorderwand nach hinten, um e nach außen versetzt. */
const mansarde = e => [[-e, 0], [-e, TRAUFE], [0.8 - e, KNICK + e * 0.4], [TIEF / 2, FIRST + e * 1.3], [TIEF - 0.8 + e, KNICK + e * 0.4], [TIEF + e, TRAUFE], [TIEF + e, 0]];

/** Rundbogen im Erdgeschoss links: heller Steinring vor grauem Grund, zwei Pilaster und der Giebel. */
function torbogen(b, x, w, r, o) {
  const { F, G, lod } = b;
  const { feld, hell, tief, scheibe, grau } = FARBE;
  const n = lod ? 5 : 12;
  F.rect(x, 0, 0.02, 2 * r - 0.3, o, feld);
  F.extrude(flachbogen(x, w + 0.94, 0, o - 0.14, w / 2 + 0.47, n), 0.02, 0.12, hell, { caps: 'f' });
  F.extrude(flachbogen(x, w, 0.02, o - 0.63, w / 2, n), 0.12, 0.135, tief, FLACH);
  G.extrude(flachbogen(x, w - 0.24, 0.12, o - 0.86, w / 2 - 0.12, n), 0.135, 0.15, scheibe, { ...FLACH, licht: true });
  if (!lod) for (let i = 0; i < 7; i++) { // die Kanten der behauenen Steine
    const a = (Math.PI * (i + 0.5)) / 7;
    b.xf([x + (w / 2 + 0.24) * Math.cos(a), o - 0.61 - w / 2 + (w / 2 + 0.24) * Math.sin(a), 0.138], [0, 0, a], 1, () => F.tri([-0.21, -0.12, 0], [0.12, 0, 0], [-0.21, 0.12, 0], grau));
  }
  for (const s of [-1, 1]) {
    F.box(x + s * (r - 0.26), 0, 0.08, 0.36, o - 0.24, 0.16, hell, { skip: 'kbt' });
    F.box(x + s * (r - 0.26), o - 0.26, 0.1, 0.5, 0.26, 0.24, hell, { skip: 'k', bottom: true });
    F.box(x + s * (r - 0.26), 0, 0.1, 0.5, 0.42, 0.24, hell, { skip: 'kb' });
  }
  giebel(b, x, o, 2 * r, 1.24);
}
/** Mansardfenster: weißes Fenster mit Bogen in einem schmalen Kasten. Darüber sitzt im oberen Dach ein kleines rundes Fenster. */
function gauben(b, x) {
  const { F, G, lod } = b;
  const { schiefer, kante, gewaende, scheibe } = FARBE;
  b.at(x, 0, 0.16, 0, () => {
    F.box(0, 16.25, -0.6, 1.44, 2.5, 1.2, kante, { skip: 'kbt' });
    F.box(0, 16.3, 0.03, 1.2, 2.34, 0.06, gewaende, { skip: 'k', bottom: true });
    G.extrude(flachbogen(0, 0.86, 16.5, 1.98, 0.26, lod ? 3 : 6), 0.06, 0.075, scheibe, { ...FLACH, licht: b.brennt(x, 16.5) });
    if (!lod) { F.rect(0, 16.5, 0.092, 0.06, 1.96, gewaende); for (const y of [17.05, 17.7]) F.rect(0, y, 0.092, 0.84, 0.05, gewaende); }
    b.dach(() => F.extrude(outward([[-0.86, 18.6], [0.86, 18.6], [0.84, 18.76], [0.4, 18.98], [-0.4, 18.98], [-0.84, 18.76]]), -1.1, 0.16, gewaende, { bottom: true }));
  });
  b.at(x - 0.35, 0, -1.05, 0, () => {
    F.box(0, 19.7, -0.8, 1.06, 1.12, 1.6, kante, { skip: 'kbt' });
    flach(b, circle(0.42, lod ? 8 : 12), 0, 20.36, 0.02, gewaende);
    G.extrude(circle(0.28, lod ? 6 : 10).map(([p, q]) => [p, 20.36 + q]), 0.02, 0.036, scheibe, FLACH);
    b.dach(() => F.extrude(outward([[-0.74, 20.72], [0.74, 20.72], [0.4, 21.14], [0, 21.26], [-0.4, 21.14]]), -2, 0.14, schiefer, { bottom: true }));
  });
}
/** Vorderwand, Gesims und Dach von x0 bis x1. */
function fluegel(b, x0, x1, achsen) {
  const { F, lod } = b;
  const { putz, grau, schiefer, kante, eisen } = FARBE;
  const [w, m] = [x1 - x0, (x0 + x1) / 2];
  F.rect(m, 0, 0, w, 15.1, putz);
  for (const x of achsen) { zwilling(b, x, 6.45, 2, 1.24); zwilling(b, x, 11.6, 1.88, 1.16); }
  F.box(m, 15.06, 0.05, w, 0.34, 0.12, grau, { skip: 'klr', bottom: true });
  F.box(m, 15.4, 0.14, w, 0.4, 0.3, grau, { skip: 'klr', bottom: true });
  F.box(m, 15.8, 0.22, w, 0.16, 0.46, kante, { skip: 'klr', bottom: true });
  b.dach(() => {
    const [zk, zf] = [-0.8, -TIEF / 2];
    F.quad([x0, TRAUFE, 0.3], [x1, TRAUFE, 0.3], [x1, KNICK, zk], [x0, KNICK, zk], schiefer);
    F.box(m, KNICK - 0.04, zk + 0.06, w, 0.16, 0.34, kante, { skip: 'klr', bottom: true });
    F.quad([x0, KNICK, zk], [x1, KNICK, zk], [x1, FIRST, zf], [x0, FIRST, zf], schiefer);
    F.quad([x1, KNICK, -TIEF - zk], [x0, KNICK, -TIEF - zk], [x0, FIRST, zf], [x1, FIRST, zf], schiefer);
    F.quad([x1, TRAUFE, -TIEF], [x0, TRAUFE, -TIEF], [x0, KNICK, -TIEF - zk], [x1, KNICK, -TIEF - zk], schiefer);
  });
  for (const x of achsen) gauben(b, x);
  if (!lod) for (const [y, z] of [[16.3, 0.36], [19.98, -0.86]]) F.rod([x0 + 0.1, y, z], [x1 - 0.1, y, z], 0.03, eisen, { seg: 3 });
}
/** Seitenwand mit hochgezogenem hellem Rand. s: 1 rechts, −1 links. */
function giebelwand(b, x, s) {
  const { F } = b;
  const { putz, saum, grau, holz } = FARBE;
  const u = p => (s > 0 ? p : -p); // von der Vorderwand nach hinten
  b.at(x, 0, 0, (s * Math.PI) / 2, () => {
    b.dach(() => F.extrude(outward(mansarde(0.24).map(([p, y]) => [u(p), y])), -0.5, 0, saum));
    F.poly((s > 0 ? p => p : p => [...p].reverse())(mansarde(-0.14).map(([p, y]) => [u(p), y, 0.03])).reverse(), putz);
    b.at(0, 0, 0.03, 0, () => {
      for (const [p, y, w, h] of [[2.7, 11.5, 1.1, 2.1], [4.8, 11.5, 1.1, 2.1], [2.7, 6.4, 1.1, 2.1], [4.8, 6.4, 1.1, 2.1], [4.2, 16.9, 1.05, 2.1], [7.1, 16.7, 1.05, 2.1], [9.9, 16.9, 1.05, 2.1], [6.9, 20.6, 1, 1.9], [1.5, 15.2, 0.5, 0.7], [3.9, 14.9, 0.5, 0.8]]) fenster(b, u(p), y, w, h, { rahmen: grau, rand: 0.14, holz, quer: h > 1 ? 1 : 0 });
    });
  });
}
/** Erdgeschoss rechts: drei Glastüren unter einem breiten Giebel, daneben ein Doppelfenster, davor die Terrasse mit der Treppe. */
function terrasse(b) {
  const { F, G, lod } = b;
  const { feld, hell, tief, scheibe, travertin, eisen } = FARBE;
  const x = 8.2;
  F.rect(x, 1.2, 0.02, 5.4, 3.2, feld);
  F.box(x, 1.2, 0.04, 4.44, 2.76, 0.08, hell, { skip: 'kb' });
  for (const s of [-1, 0, 1]) { F.rect(x + s * 1.44, 1.22, 0.092, 1.22, 2.56, tief); G.rect(x + s * 1.44, 1.32, 0.108, 1.02, 2.36, scheibe, { licht: true }); }
  for (const s of [-1, 1]) {
    F.box(x + s * 2.62, 1.2, 0.08, 0.36, 2.86, 0.16, hell, { skip: 'kbt' });
    F.box(x + s * 2.62, 4.04, 0.1, 0.5, 0.36, 0.24, hell, { skip: 'k', bottom: true });
  }
  giebel(b, x, 4.4, 5.8, 1.3);
  F.box(12.6, 1.2, 0.04, 2.3, 2.76, 0.08, hell, { skip: 'kb' });
  for (const s of [-1, 1]) { F.rect(12.6 + s * 0.52, 1.36, 0.092, 0.9, 2.42, tief); G.rect(12.6 + s * 0.52, 1.46, 0.108, 0.74, 2.22, scheibe, { licht: true }); }
  // die Terrasse
  const [vorn, stufen] = [4, 5.3]; // Tiefe ihrer Mauer und der Treppe davor
  const ende = RECHTS - 0.05;
  b.dach(() => {
    F.box((VB + ende) / 2, 0, vorn / 2, ende - VB, 1.2, vorn, travertin, { skip: 'klb' });
    for (let i = 0; i < 6; i++) F.box(8.7 + (i + 0.5) * 0.42, 0, (vorn + stufen) / 2, 0.42, (i + 1) * 0.2, stufen - vorn, travertin, { skip: 'kb' });
    F.box((11.22 + ende) / 2, 0, (vorn + stufen - 0.3) / 2, ende - 11.22, 1.2, stufen - vorn - 0.3, travertin, { skip: 'kbl' });
    F.box((11.22 + ende) / 2, 0, stufen - 0.16, ende - 11.22 + 0.06, 2.1, 0.34, travertin, { skip: 'b' });
  });
  F.rect(6.7, 0.3, vorn + 0.014, 0.9, 0.56, tief);
  if (!lod) flach(b, raute(1, 1), 12.6, 1.3, stufen + 0.026, mix(travertin, HOLZ.eiche, 0.2));
  b.at((VB + 8.7) / 2, 0, vorn - 0.12, 0, () => stabgelaender(b, 8.7 - VB - 0.1, 1.2, 0.95));
  for (const [p, q] of [[[8.7, 1.15], [11.22, 2.2]], [[8.7, 0.72], [11.22, 1.75]]]) F.rod([p[0], p[1], stufen - 0.06], [q[0], q[1], stufen - 0.06], 0.035, eisen, { seg: 4, caps: true });
  if (!lod) for (const t of [0.02, 0.5, 0.98]) F.rod([8.7 + 2.5 * t, 0.2 + 1.03 * t, stufen - 0.06], [8.7 + 2.5 * t, 1.2 + 1.03 * t, stufen - 0.06], 0.035, eisen, { seg: 4, caps: true });
}
function haeuser(b) {
  const { F, lod } = b;
  const { putz, gewaende } = FARBE;
  b.at(0, 0, WAND, 0, () => {
    fluegel(b, LINKS + 0.4, -3.9, [-15, -11.3, -7.6]);
    fluegel(b, 3.9, RECHTS - 0.4, [7.8, 11.65]);
    torbogen(b, -15, 1.9, 2.05, 4);
    torbogen(b, -7.6, 2.6, 2.6, 4.4);
    giebelwand(b, RECHTS, 1);
    giebelwand(b, LINKS, -1);
    b.at((LINKS + RECHTS) / 2, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, RECHTS - LINKS, TRAUFE, putz));
    terrasse(b);
    if (!lod) for (const x of [4.72, LINKS + 0.7]) F.rod([x, x > 0 ? BALKON : 0, 0.12], [x, 15.2, 0.12], 0.07, gewaende, { seg: 5 });
  });
}

export const marktGera = bauwerk(24, 12.4, 42.2, b => b.xf([(-(LINKS + RECHTS) / 2) * S, 0, 0], [0, 0, 0], S, () => {
  haeuser(b);
  vorbau(b);
  b.at(0, 0, TURM, 0, () => { turmschaft(b); turmkopf(b); });
}));

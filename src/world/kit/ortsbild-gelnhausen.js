// Gelnhausen, die Marienkirche hinter dem Barbarossabrunnen, von Norden gesehen: links der Chor mit seinem achteckigen Zeltdach, daneben die zwei
// schlanken Türme und dahinter der dicke Turm über der Vierung, in der Mitte das Querhaus mit Vorhalle und drei Rosen, rechts Langhaus und Westturm.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz (Norden), +x nach Westen, die Wand des Querhauses steht bei z = 0.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL, strebepfeiler } from './ortsbild-grossstadt.js';
import { figur } from './ortsbild-muenster.js';

const S = 0.66;
const FARBE = {
  stein: mix(mix(STEIN.rotsand, DECKE.dunkelrot, 0.3), FASSADE.rosenstein, 0.06), pfeiler: mix(mix(STEIN.rotsand, DECKE.dunkelrot, 0.2), FASSADE.rosenstein, 0.14), putz: mix(mix(STEIN.tufflicht, FASSADE.rosenstein, 0.45), STEIN.tuff, 0.16), sims: mix(mix(STEIN.rotsand, DECKE.dunkelrot, 0.6), HOLZ.dunkel, 0.12),
  zier: mix(mix(STEIN.rotsand, DECKE.dunkelrot, 0.26), FASSADE.rosenstein, 0.04), nische: mix(STEIN.tuff, STEIN.rotsand, 0.45), schiefer: mix(DECKE.schiefer, P.ink, 0.2), grat: mix(DECKE.schiefer, P.ink, 0.36), tief: mix(DUNKEL, HOLZ.schwarz, 0.3), scheibe: mix(P.ink, STEIN.bruch, 0.2),
  figur: mix(STEIN.feldstein, HOLZ.eiche, 0.4), holz: mix(HOLZ.dunkel, HOLZ.schwarz, 0.5), uhr: mix(P.ink, HOLZ.schwarz, 0.4), gold: P.gold,
};
const FLACH = { caps: 'f', sides: false };
const ACHSE = -16.1; // die Mitte von Langhaus, Vierung und Chor
const QUER = { x: -6.5, w: 6.4, traufe: 18, first: 26 }; // Mitte und halbe Breite des Querhauses
const GANG = { x0: 0.2, x1: 29.7, z: -3.8, traufe: 9.7, oben: 12.9 }; // das Seitenschiff
const SCHIFF = { x1: 18.2, z: -9.9, traufe: 17.3, first: 25.4 };

// ---- Kleine Bauteile --------------------------------------------------------------------------------------------------------------------------
const kreis = (x, y, r, n) => circle(r, n).map(([p, q]) => [x + p, y + q]);
/** Dachfläche aus drei oder vier Punkten, sie schaut immer nach oben. */
function decke(b, pts, farbe = FARBE.schiefer) {
  const [p, q, r] = pts;
  const ny = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
  const e = ny < 0 ? pts.toReversed() : pts;
  if (e.length === 3) b.F.tri(...e, farbe); else b.F.quad(...e, farbe);
}
/** Dunkle Öffnung mit rundem oder spitzem Bogen, x Mitte, y Unterkante. */
const luke = (b, x, y, w, h, spitz = false, z = 0.03) => b.F.extrude(arch(x, w, y, h, b.lod ? 3 : 5, spitz), z - 0.012, z, FARBE.tief, FLACH);
/** Fenster mit einem Rahmen aus rotem Sandstein. */
function fenster(b, x, y, w, h, rand, spitz = false) {
  const { F, lod } = b;
  const n = lod ? 3 : 5;
  const aussen = arch(x, w + 2 * rand, y - rand * 0.7, h + rand * 1.7, n, spitz);
  if (lod) F.extrude(aussen, 0, 0.03, FARBE.zier, FLACH);
  else F.extrude(aussen, 0, 0.1, FARBE.zier, { caps: 'f', bottom: true, holes: [arch(x, w, y, h, n, spitz)] });
  luke(b, x, y, w, h, spitz, lod ? 0.05 : 0.03);
}
/** Zwei Bögen auf einer Säule unter einem gemeinsamen Bogen. */
function zwilling(b, x, y, w, h, lod = b.lod) {
  const { F } = b;
  const { zier, putz, stein } = FARBE;
  F.extrude(arch(x, w, y, h, lod ? 4 : 8), 0, lod ? 0.03 : 0.09, zier, { caps: 'f', sides: !lod, bottom: true });
  const [m, o] = [w * 0.235, h * 0.76];
  for (const s of [-1, 1]) F.extrude(arch(x + s * m, w * 0.33, y + h * 0.08, o, lod ? 3 : 6), 0.1, 0.12, FARBE.tief, FLACH);
  if (lod) return;
  F.extrude(arch(x, w * 0.86, y + h * 0.8, h * 0.13, 6), 0.09, 0.1, putz, FLACH);
  F.cyl(x, y + h * 0.08, 0.16, 0.09, 0.08, h * 0.5, stein, { seg: 5 });
}
/** Fries aus kleinen Bögen: ein Streifen von y bis oben, unten ausgeschnitten, um x, w breit. Dünne Friese (vor) sind nur eine Fläche. */
function fries(b, x, w, y, oben, n, vor) {
  const { F, lod } = b;
  const { zier } = FARBE;
  if (lod) return void F.box(x, y + (oben - y) * 0.45, vor / 2, w, (oben - y) * 0.55, vor, zier, { skip: 'k', bottom: true });
  const t = w / n;
  const unten = Array.from({ length: n }, (_, i) => {
    const m = x - w / 2 + (i + 0.5) * t;
    const r = t * 0.36;
    return [[m - r, y], [m - r, y + (oben - y) * 0.4], [m, y + (oben - y) * 0.74], [m + r, y + (oben - y) * 0.4], [m + r, y]];
  }).flat();
  F.extrude([[x - w / 2, y], ...unten, [x + w / 2, y], [x + w / 2, oben], [x - w / 2, oben]], 0, vor, zier, vor < 0.13 ? FLACH : { caps: 'f', bottom: true });
}
/** Kleine Bögen, die am Giebel hinaufsteigen: Spitze bei (0, t), je Meter zur Seite geht es um k Meter hinunter. */
function steigfries(b, t, k, breit, n, gross) {
  if (b.lod) return;
  const { F } = b;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const x = s * ((i + 0.5) / n) * breit;
    const y = t - Math.abs(x) * k;
    F.extrude([[x - gross / 2, y - gross * 1.5], [x - gross * 0.28, y - gross * 1.5], [x - gross * 0.28, y - gross * 0.75], [x, y - gross * 0.45], [x + gross * 0.28, y - gross * 0.75], [x + gross * 0.28, y - gross * 1.5], [x + gross / 2, y - gross * 1.5], [x + gross / 2, y + (s < 0 ? 0 : -gross * k)], [x - gross / 2, y + (s < 0 ? -gross * k : 0)]], 0, 0.09, FARBE.zier, { caps: 'f', bottom: true });
  }
}
/** Rose: Ring aus rotem Stein, darin dunkles Glas mit einem Kranz aus runden Öffnungen. */
function rose(b, x, y, aussen, r, blaetter) {
  const { F, lod } = b;
  const { zier, tief, stein } = FARBE;
  const n = lod ? 8 : 16;
  F.extrude(kreis(x, y, aussen, n), 0, lod ? 0.03 : 0.1, zier, { caps: 'f', sides: !lod, holes: lod ? [] : [kreis(x, y, r, n)] });
  F.extrude(kreis(x, y, r, n), 0.03, 0.045, lod ? tief : stein, FLACH);
  if (lod) return;
  F.extrude(kreis(x, y, r * 0.3, 8), 0.05, 0.06, tief, FLACH);
  for (let i = 0; i < blaetter; i++) { const a = ((i + 0.5) / blaetter) * 2 * Math.PI; F.extrude(kreis(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66, r * (blaetter > 6 ? 0.245 : 0.31), 7), 0.05, 0.06, tief, FLACH); }
}
/** Ecksteine, abwechselnd lang und kurz. */
function ecksteine(b, x, s, y0, y1, l = 0.7) {
  if (b.lod) return void b.F.box(x - s * (l * 0.35 - 0.025), y0, 0.02, l * 0.7, y1 - y0, 0.06, FARBE.zier, { skip: 'kbt' });
  const n = Math.round((y1 - y0) / 1.15);
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const w = i % 2 ? l * 0.62 : l; b.F.box(x - s * (w * 0.5 - 0.025), y0 + i * h, 0.02, w, h, 0.07, FARBE.zier, { skip: 'kbt' }); }
}
/** Kreuz oder Kreuzblume auf einer Giebelspitze. */
function kreuz(b, y, h, farbe = FARBE.figur) {
  const { F, lod } = b;
  F.box(0, y - 0.3, -0.12, h * 0.17, h + 0.3, h * 0.17, farbe, { skip: 'b' });
  if (!lod) F.box(0, y + h * 0.52, -0.12, h * 0.6, h * 0.19, h * 0.16, farbe, { bottom: true });
}
/** Goldene Kugel und Kreuz ganz oben, y ist die Spitze des Helms. */
function wetterkreuz(b, y, h, r = 0.32) {
  const { F, lod } = b;
  const { gold, uhr } = FARBE;
  F.ball(0, y + r * 0.5, 0, r, gold, { ws: lod ? 5 : 8, hs: lod ? 3 : 6 });
  F.cyl(0, y + r, 0, 0.09, 0.06, h - r, uhr, { seg: 4 });
  F.box(0, y + h * 0.62, 0, h * 0.4, 0.13, 0.13, gold, { bottom: true });
  if (!lod) F.box(0, y + h * 0.8, 0, h * 0.22, 0.11, 0.11, gold, { bottom: true });
}

// ---- Achteckige Türme, auf jeder Seite ein Giebel ------------------------------------------------------------------------------------------------
/** fn(k) auf jeder der acht Seiten um (0, 0), die Wand steht bei z = 0. k = 0 schaut zum Platz, k = 2 nach Westen. */
const acht = (b, r, fn) => { for (let k = 0; k < 8; k++) b.xf([0, 0, 0], [0, (k * Math.PI) / 4, 0], 1, () => b.at(0, 0, r, 0, () => fn(k))); };
const HALB = Math.tan(Math.PI / 8);
/**
 * Dach über acht Giebeln: Seine Flächen laufen von der Spitze in die Kehlen zwischen den Giebeln hinunter, seine Grate enden auf den Giebeln.
 * r Abstand der Wand von der Mitte, g Fuß der Giebel, t ihre Spitze. Ab t + 0.6 steigt der Helm vom Halbmesser q bis zur Spitze hoch.
 * Auf den Seiten ohne läuft das Dach glatt hinunter, dort schließt ein anderes an.
 */
function helm(b, r, g, t, q, hoch, ohne = []) {
  const auf = (k, d, y) => { const a = (k * Math.PI) / 4; return [Math.sin(a) * d, y, Math.cos(a) * d]; };
  b.dach(() => {
    for (let k = 0; k < 8; k++) {
      const giebel = i => (ohne.includes(i % 8) ? auf(i, r - 0.05, t - 1.7) : auf(i, r + 0.12, t + 0.28));
      const [p0, p1, c] = [giebel(k), giebel(k + 1), auf(k + 0.5, (r + 0.12) / Math.cos(Math.PI / 8), g + 0.2)];
      const [q0, q1] = [auf(k, q, t + 0.6), auf(k + 1, q, t + 0.6)];
      if (!(ohne.includes(k) && ohne.includes((k + 1) % 8))) decke(b, [p0, c, p1]);
      decke(b, [p0, p1, q1, q0]);
      decke(b, [q0, q1, [0, hoch, 0]]);
    }
  });
}
/** Wand einer Seite mit ihrem Giebel, h halbe Breite. */
function giebelwand(b, h, y0, g, t, farbe) {
  const { F, lod } = b;
  F.extrude([[-h, y0], [h, y0], [h, g], [0, t], [-h, g]], -0.4, 0, farbe, FLACH);
  for (const s of [-1, 1]) F.extrude(outward([[s * h, g - 0.05], [s * h, g + 0.3], [0, t + 0.42], [0, t - (lod ? 0.1 : 0.05)]]), -0.25, 0.16, FARBE.sims, { caps: 'f', bottom: true });
}
const VORN = [0, 1, 2, 6, 7]; // diese Seiten sieht man von der Straße
/** Einer der zwei schlanken Türme neben dem Chor. */
function flankenturm(b, z, vorn) {
  const { F, lod } = b;
  const { stein, sims, figur: grau } = FARBE;
  const [R, H] = [3.6, 3.6 * HALB];
  const [G, T, HOCH] = [34.3, 37.3, 60.4];
  b.at(-15.3, 0, z, 0, () => {
    acht(b, R, k => {
      const nah = !lod && VORN.includes(k);
      giebelwand(b, H, vorn ? 0 : 14, G, T, stein);
      // Ecken und Simse
      for (const y of [15.7, 23.4, 29]) if (vorn || y > 20) F.box(0, y - 0.16, 0.08, 2 * H + 0.2, 0.32, 0.26, sims, { skip: 'k', bottom: true });
      F.box(0, G - 0.2, 0.08, 2 * H + 0.2, 0.26, 0.26, sims, { skip: 'k', bottom: true });
      luke(b, 0, 30.4, 0.8, 2.9, true);
      luke(b, 0, 35, 0.42, 1.15, true);
      if (!lod) kreuz(b, T + 0.3, 1.3, grau);
      if (!nah) return;
      F.extrude(arch(0, 1.6, 30, 3.75, 5, true), 0, 0.1, FARBE.zier, { caps: 'f', bottom: true, holes: [arch(0, 1.05, 30.4, 3.05, 5, true)] });
      F.box(0, 30.1, 0.14, 1.7, 0.2, 0.24, sims, { skip: 'k', bottom: true });
      for (const y of [15.54, 23.24, 28.84, G - 0.2]) if (vorn || y > 28) fries(b, 0, 2 * H - 0.5, y - 0.62, y, 4, 0.05);
      for (const s of [-1, 1]) F.box(s * (H - 0.22), vorn ? 0 : 20, 0.02, 0.44, G - 0.2 - (vorn ? 0 : 20), 0.08, FARBE.pfeiler, { skip: 'kbt' });
      if (k === 0 && vorn) for (const y of [12, 19.2, 26.6]) F.rect(-0.7, y, 0.03, 0.34, 1.6, FARBE.tief);
    });
    helm(b, R, G, T, 2.45, HOCH);
    wetterkreuz(b, HOCH - 0.3, 3.3);
  });
}
/** Der Turm über der Vierung mit den acht Engeln. */
function vierungsturm(b) {
  const { F, lod } = b;
  const { stein, putz, sims, zier, tief, figur: grau } = FARBE;
  const [R, H] = [5, 5 * HALB];
  const [G, T, HOCH] = [36.2, 41, 60.8];
  b.at(QUER.x + 0.4, 0, ACHSE, 0, () => {
    acht(b, R, k => {
      const nah = !lod && VORN.includes(k);
      giebelwand(b, H, 17.5, G, T, putz);
      // die Ecken und das Stück unter den Fenstern sind aus rotem Stein
      for (const s of [-1, 1]) F.box(s * (H - 0.3), 27.7, 0.02, 0.6, G - 27.7, 0.1, stein, { skip: 'kbt' });
      F.box(0, 27.7, 0.02, 2 * H - 1.2, 1.9, 0.07, stein, { skip: 'kb' });
      F.box(0, 27.35, 0.1, 2 * H + 0.2, 0.36, 0.3, sims, { skip: 'k', bottom: true });
      // drei Bögen unter einem großen, der mittlere ist höher
      F.extrude(arch(0, 3, 29.7, 5, lod ? 5 : 10), 0, 0.06, zier, { caps: 'f', sides: !lod, bottom: true });
      for (const [x, w, h] of [[-0.88, 0.62, 3.1], [0, 0.66, 4], [0.88, 0.62, 3.1]]) F.extrude(arch(x, w, 30, h, lod ? 3 : 6), 0.07, 0.085, tief, FLACH);
      zwilling(b, 0, 36.6, 1.5, 2.6, !nah);
      if (k % 2) { F.extrude(kreis(0, 25.2, 1.35, lod ? 8 : 12), 0, 0.05, zier, FLACH); F.extrude(kreis(0, 25.2, 0.95, lod ? 8 : 12), 0.05, 0.065, tief, FLACH); if (nah) for (const s of [-1, 1]) ecksteine(b, s * H, s, 20.5, 27.3, 0.8); }
      F.box(0, T + 0.1, -0.15, 0.5, 0.75, 0.5, grau, { bottom: true });
      figur(b, 0, T + 0.8, -0.15, 2, grau, nah);
      if (!nah) return;
      for (const x of [-0.44, 0.44]) F.cyl(x, 30, 0.14, 0.12, 0.1, 2.5, stein, { seg: 6 });
      F.box(0, 29.6, 0.14, 3.2, 0.2, 0.26, sims, { skip: 'k', bottom: true });
    });
    helm(b, R, G, T, 3.35, HOCH);
    wetterkreuz(b, HOCH - 0.3, 3);
  });
}

// ---- Der Chor ------------------------------------------------------------------------------------------------------------------------------------
const CHOR = { x: -23.1, r: 6.5, band: 15.1, g: 19.7, t: 23.4, hoch: 31.4 };
/** Eine Seite des Chors: unten ein tiefes Fenster, darüber der Bogenfries, der Laufgang mit seinen Säulen und der Giebel. */
function chorseite(b, h) {
  const { F, lod } = b;
  const { stein, putz, sims, zier, nische, tief, scheibe } = FARBE;
  const { band, g, t } = CHOR;
  giebelwand(b, h, 0, g, t, putz);
  F.box(0, 0, 0.1, 2 * h + 0.1, 1.2, 0.3, stein, { skip: 'kb' });
  // Fenster in drei Stufen
  const n = lod ? 4 : 8;
  if (!lod) F.extrude(arch(0, 3.6, 5.2, 7.9, n, true), 0, 0.12, zier, { caps: 'f', bottom: true, holes: [arch(0, 2.7, 5.6, 7.05, n, true)] });
  F.extrude(arch(0, lod ? 3.4 : 2.7, 5.6, lod ? 7.4 : 7.05, n, true), 0.03, 0.045, lod ? zier : FARBE.pfeiler, FLACH);
  F.extrude(arch(0, 1.55, 5.9, 6, n, true), 0.05, 0.065, scheibe, FLACH);
  fries(b, 0, 2 * h - 1.1, band - 1.75, band - 0.15, 4, 0.2);
  F.box(0, band - 0.2, 0.18, 2 * h + 0.3, 0.4, 0.5, sims, { skip: 'k', bottom: true });
  // der Laufgang: hinten eine Rose, davor Säulen mit Bögen
  F.rect(0, band + 0.2, 0.02, 2 * h - 0.5, g - band - 0.5, nische);
  rose(b, 0, band + 1.95, 1.45, 1.15, 4);
  F.box(0, g - 0.55, 0.24, 2 * h + 0.1, 0.65, 0.5, stein, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.box(s * (h - 0.3), band + 0.2, 0.2, 0.55, g - band - 0.6, 0.42, stein, { skip: 'kbt' });
  const m = 5;
  const w = (2 * h - 1.15) / m;
  if (lod) for (const i of [1, 2, 3, 4]) F.box(-h + 0.575 + i * w, band + 0.2, 0.36, 0.17, g - band - 0.75, 0.17, zier, { skip: 'kbt' });
  else {
    for (let i = 1; i < m; i++) { const x = -h + 0.575 + i * w; F.cyl(x, band + 0.2, 0.36, 0.1, 0.09, 2.7, zier, { seg: 6 }); F.frust(x, band + 2.85, 0.36, 0.2, 0.2, 0.42, 0.34, 0.35, zier, { bottom: true }); }
    // die Bögen haben die Form eines Kleeblatts
    const boegen = Array.from({ length: m }, (_, i) => { const x = -h + 0.575 + (i + 0.5) * w; return [[-0.4, 0], [-0.4, 0.22], [-0.24, 0.32], [-0.2, 0.55], [0, 0.72], [0.2, 0.55], [0.24, 0.32], [0.4, 0.22], [0.4, 0]].map(([p, q]) => [x + p * w, band + 3.2 + q]); }).flat();
    F.extrude([[-h + 0.575, band + 3.2], ...boegen, [h - 0.575, band + 3.2], [h - 0.575, g - 0.5], [-h + 0.575, g - 0.5]], 0.26, 0.44, stein, { caps: 'f', bottom: true });
  }
  // im Giebel zwei Bögen nebeneinander, am Rand Felder aus Putz und Stein
  zwilling(b, 0, g + 0.35, 1.5, 2);
  F.box(0, g + 0.05, 0.05, 2 * h - 0.7, 0.28, 0.12, zier, { skip: 'k', bottom: true });
  steigfries(b, t - 0.3, (t - g) / h, h - 0.35, 5, 0.4);
  if (!lod) kreuz(b, t + 0.3, 1.5);
  void tief;
}
function chor(b) {
  const { F, lod } = b;
  const { stein, putz, sims, pfeiler } = FARBE;
  const { x, r, band, g, t, hoch } = CHOR;
  const h = r * HALB;
  b.at(x, 0, ACHSE, 0, () => {
    // Osten liegt links: Seite 6, zum Platz schaut Seite 0, nach Westen schließt das gerade Stück an
    acht(b, r, k => { if ([0, 7, 6].includes(k)) chorseite(b, h); else if (k > 3) giebelwand(b, h, 0, g, t, putz); });
    for (const k of [0.5, 5.5, 6.5, 7.5]) b.xf([0, 0, 0], [0, (k * Math.PI) / 4, 0], 1, () => b.at(0, 0, r / Math.cos(Math.PI / 8) - 0.25, 0, () => {
      if (k === 0.5) return;
      strebepfeiler(b, [[1.5, 0], [1.5, 6], [1.2, 6.5], [1.2, 13], [0, 14.2]], 1.3, pfeiler);
      // oben ein kleiner Giebel und darauf ein Knauf
      F.extrude([[-0.75, 12.6], [0.75, 12.6], [0, 14]], 0, 1.35, stein, { caps: 'f', bottom: true });
      if (!lod) { F.box(0, 13.9, 1.1, 0.22, 0.9, 0.22, sims, { skip: 'b' }); F.box(0, 14.7, 1.1, 0.4, 0.3, 0.4, sims, { bottom: true }); }
    }));
    helm(b, r, g, t, 5.2, hoch, [1, 2, 3]);
    wetterkreuz(b, hoch - 0.2, 1.6, 0.26);
    // zwei kleine Luken im Dach
    if (!lod) for (const k of [6.5, 7.5]) b.xf([0, 0, 0], [0, (k * Math.PI) / 4, 0], 1, () => { F.box(0, 21.5, 5.9, 1, 0.95, 1.4, FARBE.holz, { skip: 'k', bottom: true }); F.rect(0, 21.6, 6.62, 0.7, 0.66, FARBE.tief); b.dach(() => F.quad([-0.7, 22.42, 6.9], [0.7, 22.42, 6.9], [0.7, 23.1, 4.4], [-0.7, 23.1, 4.4], FARBE.schiefer)); });
  });
  // das gerade Stück zwischen Chor und Vierung
  const [x0, x1] = [x + h - 0.2, QUER.x - QUER.w + 0.3];
  F.quad([x0, 0, ACHSE + r - 0.05], [x1, 0, ACHSE + r - 0.05], [x1, g + 0.26, ACHSE + r - 0.05], [x0, g + 0.26, ACHSE + r - 0.05], stein);
  F.quad([x1, 0, ACHSE - r + 0.05], [x0, 0, ACHSE - r + 0.05], [x0, g + 0.26, ACHSE - r + 0.05], [x1, g + 0.26, ACHSE - r + 0.05], putz);
  b.dach(() => { for (const s of [-1, 1]) decke(b, [[x - 0.5, g + 0.1, ACHSE + s * (r + 0.25)], [x1, g + 0.1, ACHSE + s * (r + 0.25)], [x1, 25.8, ACHSE], [x - 0.5, 25.8, ACHSE]]); });
  void band;
}

// ---- Das Querhaus --------------------------------------------------------------------------------------------------------------------------------
/** Die Vorhalle: im Giebel steigen Bögen auf Säulen an, darunter das Portal in fünf Stufen. */
function vorhalle(b) {
  const { F, lod } = b;
  const { stein, zier, nische, sims, putz, tief, holz, schiefer, pfeiler } = FARBE;
  const [W, E, A, V] = [3.75, 9.7, 13.3, 1.1];
  const n = lod ? 6 : 12;
  const tor = (w, h) => arch(0, w, 0, h, n);
  F.extrude([[-W, 0], [W, 0], [W, E], [0, A], [-W, E]], 0, V, stein, { caps: 'f', holes: [tor(5.3, 7.7)] });
  // die Stufen des Portals gehen in die Tiefe
  const stufen = lod ? [[5.3, 7.7], [3.6, 6.4]] : [[5.3, 7.7], [4.7, 7.3], [4.1, 6.9], [3.5, 6.5], [2.9, 6.1]];
  stufen.forEach(([w, h], i) => {
    const vor = V - 0.16 - (i * 0.8) / stufen.length;
    const innen = stufen[i + 1];
    F.extrude(tor(w, h), vor - 0.16, vor, i % 2 ? pfeiler : zier, innen ? { caps: 'f', holes: [tor(...innen)] } : { caps: 'f' });
  });
  const z = lod ? 0.6 : 0.36;
  F.extrude(arch(0, 2.3, 4, 1.7, lod ? 5 : 8), z, z + 0.03, nische, FLACH);
  F.rect(0, 0, z + 0.03, 1.9, 3.9, holz);
  F.rect(0, 0, z + 0.045, 0.06, 3.9, tief);
  if (!lod) {
    F.box(0, 3.85, z + 0.05, 2.5, 0.22, 0.2, sims, { skip: 'k', bottom: true });
    figur(b, 0, 4.15, z + 0.1, 1.15, putz);
    for (const s of [-1, 1]) for (const p of [0.55, 0.95]) figur(b, s * p, 4.1, z + 0.08, p > 0.9 ? 0.6 : 0.85, putz);
    // in jedem Winkel der drei äußeren Stufen eine Säule mit Fuß und Kapitell (sie steckten auf der falschen Seite der Kante im Stein)
    for (const s of [-1, 1]) for (const [w, i] of [[4.7, 1], [4.1, 2], [3.5, 3]]) F.lathe(s * (w / 2 - 0.12), 0, V - 0.05 - i * 0.16, [[0.15, 0], [0.15, 0.36], [0.1, 0.42], [0.1, 4.5], [0.15, 4.72], [0.15, 4.8]], pfeiler, { seg: 8 });
  }
  // die Bögen im Giebel
  const m = 7;
  const t = (2 * W - 0.5) / m;
  for (let i = 0; i < m; i++) {
    const x = (i - 3) * t;
    const oben = A - 0.75 - Math.abs(i - 3) * t * ((A - E) / W) - 0.25;
    const unten = Math.abs(i - 3) > 2 ? 6.6 : Math.abs(i - 3) > 1 ? 7.6 : 8.3;
    F.extrude(arch(x, t * 0.66, unten, oben - unten, lod ? 3 : 6), V + 0.005, V + 0.02, nische, FLACH);
    if (lod) continue;
    F.extrude(arch(x, t * 0.98, unten, oben - unten + 0.2, 6), V, V + 0.13, zier, { caps: 'f', bottom: true, holes: [arch(x, t * 0.66, unten + 0.01, oben - unten - 0.01, 6)] });
    if (i) F.cyl(x - t / 2, unten - 0.05, V + 0.12, 0.09, 0.09, oben - unten - 0.4, pfeiler, { seg: 5 });
  }
  for (const s of [-1, 1]) F.extrude(outward([[s * (W + 0.25), E - 0.35], [s * (W + 0.25), E + 0.05], [0, A + 0.35], [0, A - 0.1]]), -0.02, V + 0.25, sims, { caps: 'f', bottom: true });
  b.dach(() => { for (const s of [-1, 1]) decke(b, [[s * (W + 0.3), E + 0.06, V + 0.3], [0, A + 0.42, V + 0.3], [0, A + 0.42, 0.02], [s * (W + 0.3), E + 0.06, 0.02]], schiefer); });
}
function querhaus(b) {
  const { F, lod } = b;
  const { stein, putz, sims, zier, pfeiler, schiefer, tief } = FARBE;
  const { x, w, traufe, first } = QUER;
  const k = (first - traufe) / w;
  const hinten = 2 * ACHSE + 0.6;
  const wh = traufe + 0.25; // bis unter das Dach
  b.at(x, 0, 0, 0, () => {
    F.extrude([[-w, 0], [w, 0], [w, traufe], [0, first], [-w, traufe]], -0.6, 0, putz, { caps: 'f' });
    F.extrude([[w, 0], [-w, 0], [-w, traufe], [0, first], [w, traufe]].reverse(), hinten, hinten + 0.6, putz, { caps: 'b' });
    F.box(0, 0, 0.08, 2 * w, 1.4, 0.26, stein, { skip: 'kb' });
    for (const s of [-1, 1]) {
      F.quad(...(s > 0 ? [[w, 0, 0], [w, 0, hinten], [w, wh, hinten], [w, wh, 0]] : [[-w, 0, hinten], [-w, 0, 0], [-w, wh, 0], [-w, wh, hinten]]), putz);
      // die Kante des Giebels: ein Streifen aus rotem Stein, darunter steigen kleine Bögen auf
      F.extrude(outward([[s * (w + 0.35), traufe - 0.85], [s * (w + 0.35), traufe - 0.2], [0, first + 0.25], [0, first - 0.4]]), -0.6, 0.22, sims, { caps: 'fb', bottom: true });
      // Strebepfeiler an der Ecke, im unteren Teil breiter
      b.at(s * (w - 0.6), 0, 0, 0, () => {
        strebepfeiler(b, [[1, 0], [1, 7.6], [0.75, 8.1], [0.75, 15], [0, 16.4]], 1.5, pfeiler);
        if (!lod) for (const [y, v] of [[7.5, 1.08], [15, 0.84]]) F.box(0, y, v / 2, 1.62, 0.2, v, sims, { skip: 'k', bottom: true });
      });
      b.at(s * w, 0, -1.2, (s * Math.PI) / 2, () => strebepfeiler(b, [[0.7, 0], [0.7, 7.6], [0.5, 8.1], [0.5, 15], [0, 16.2]], 1.5, pfeiler));
    }
    steigfries(b, first - 0.75, k, w - 0.9, 9, 0.52);
    // drei Rosen: oben die große, darunter zwei kleine
    rose(b, 0, 15.5, 2.1, 1.6, 8);
    for (const s of [-1, 1]) rose(b, s * 2.75, 12.3, 1.42, 1.05, 6);
    // im Giebel zwei Kleeblattbögen und ein kleiner Kreis unter einem spitzen Bogen
    F.extrude(arch(0, 3, 18.4, 4.3, lod ? 4 : 8, true), 0, 0.09, zier, { caps: 'f', sides: !lod, bottom: true });
    F.extrude(arch(0, 2.3, 18.75, 3.65, lod ? 4 : 8, true), 0.09, 0.1, putz, FLACH);
    F.extrude(kreis(0, 21.4, 0.34, lod ? 5 : 8), 0.1, 0.12, tief, FLACH);
    for (const s of [-1, 1]) {
      const bl = [[-0.42, 0], [-0.42, 1.3], [-0.5, 1.6], [-0.26, 1.75], [0, 2.1], [0.26, 1.75], [0.5, 1.6], [0.42, 1.3], [0.42, 0]].map(([p, q]) => [s * 0.6 + p, 18.8 + q]).reverse();
      F.extrude(bl, 0.1, 0.12, FARBE.nische, FLACH);
      if (!lod) F.cyl(s * 1.08, 18.75, 0.18, 0.09, 0.08, 1.55, zier, { seg: 5 });
    }
    if (!lod) { F.cyl(0, 18.75, 0.18, 0.1, 0.09, 1.55, zier, { seg: 5 }); F.box(0, 18.2, 0.12, 3.3, 0.24, 0.3, sims, { skip: 'k', bottom: true }); }
    b.at(0, 0, -0.2, 0, () => kreuz(b, first + 0.2, 2.3));
    vorhalle(b);
    b.dach(() => { for (const s of [-1, 1]) decke(b, [[s * (w + 0.4), traufe - 0.18, 0.1], [0, first + 0.32, 0.1], [0, first + 0.32, hinten], [s * (w + 0.4), traufe - 0.18, hinten]], schiefer); });
  });
  // rechts daneben der kleine Treppenturm mit seinen Schlitzen, das Dach des Querhauses läuft über ihn hinunter
  const [t0, t1, tz, th] = [x + w - 0.1, 2.9, -1.7, 15.2];
  F.quad([t0, 0, tz], [t1, 0, tz], [t1, th + 0.08, tz], [t0, th + 2.66, tz], putz);
  F.quad([t1, 0, tz], [t1, 0, SCHIFF.z], [t1, th + 0.08, SCHIFF.z], [t1, th + 0.08, tz], putz);
  b.dach(() => decke(b, [[t0 - 0.1, traufe + 0.02, tz + 0.25], [t1 + 0.35, th - 0.15, tz + 0.25], [t1 + 0.35, th - 0.15, SCHIFF.z], [t0 - 0.1, traufe + 0.02, SCHIFF.z]], schiefer));
  b.at(0, 0, tz, 0, () => { for (const y of [2.4, 5.2, 8, 10.8, 13.2]) { if (!lod) F.box(1.25, y - 0.2, 0.03, 0.75, 1.35, 0.1, zier, { skip: 'k', bottom: true }); F.rect(1.25, y, 0.09, 0.3, 0.95, tief); } ecksteine(b, t1, 1, 0, th - 0.4, 0.8); });
}

// ---- Langhaus und Seitenschiff ---------------------------------------------------------------------------------------------------------------------
function langhaus(b) {
  const { F, lod } = b;
  const { stein, putz, sims, zier, tief, schiefer, holz, nische, pfeiler } = FARBE;
  const { x1, z, traufe, first } = SCHIFF;
  const x0 = QUER.x;
  const sued = 2 * ACHSE - z;
  // die Wände des Mittelschiffs mit fünf Fenstern
  const wh = traufe + 0.4; // die Wand reicht bis unter das Dach, sonst sähe man von unten durch den Spalt
  F.quad([x0, 0, z], [x1, 0, z], [x1, wh, z], [x0, wh, z], putz);
  F.quad([x1, 0, sued], [x0, 0, sued], [x0, wh, sued], [x1, wh, sued], putz);
  b.at(x1, 0, ACHSE, Math.PI / 2, () => F.extrude([[z - ACHSE, 10], [ACHSE - z, 10], [ACHSE - z, traufe], [0, first - 0.15], [z - ACHSE, traufe]].map(([p, q]) => [-p, q]).reverse(), -0.3, 0, putz, FLACH));
  b.dach(() => { for (const s of [-1, 1]) decke(b, [[x0, traufe - 0.05, ACHSE + s * (ACHSE - sued + 0.4)], [x1 + 0.25, traufe - 0.05, ACHSE + s * (ACHSE - sued + 0.4)], [x1 + 0.25, first, ACHSE], [x0, first, ACHSE]], schiefer); });
  b.at(0, 0, z, 0, () => {
    F.box((GANG.x0 + x1) / 2, traufe - 0.4, 0.16, x1 - GANG.x0, 0.36, 0.36, sims, { skip: 'k', bottom: true });
    for (let i = 0; i < 5; i++) fenster(b, 15.1 - i * 3.2, 13.5, 0.85, 2.7, 0.36);
    if (!lod) for (let i = 0; i < 5; i++) fries(b, 15.1 - i * 3.2, 3.2, traufe - 0.95, traufe - 0.4, 5, 0.06);
    F.box(x1 - 0.61, 12, 0.1, 1.3, traufe - 12.4, 0.5, pfeiler, { skip: 'kb' });
    // vier kleine Gauben
    const steil = (first - traufe) / (z - ACHSE);
    for (const x of [15.4, 11.4, 7.4, 4]) {
      const [y, v] = [18.7, -(18.7 - traufe) / steil];
      F.box(x, y - 0.2, v - 0.55, 0.9, 0.95, 1.3, holz, { skip: 'k', bottom: true });
      F.rect(x, y, v + 0.115, 0.6, 0.55, tief);
      b.dach(() => F.quad([x - 0.6, y + 0.72, v + 0.35], [x + 0.6, y + 0.72, v + 0.35], [x + 0.6, y + 1.45, v - 1.35], [x - 0.6, y + 1.45, v - 1.35], schiefer));
    }
  });
  // das Seitenschiff mit seinem Pultdach
  const { x0: g0, x1: g1, z: gz, traufe: gt, oben } = GANG;
  const wand = z - 0.95;
  F.quad([g0, 0, gz], [g1, 0, gz], [g1, gt + 0.08, gz], [g0, gt + 0.08, gz], putz);
  b.dach(() => decke(b, [[g0, gt - 0.05, gz + 0.4], [g1 + 0.3, gt - 0.05, gz + 0.4], [g1 + 0.3, oben + 0.35, wand], [g0, oben + 0.35, wand]], schiefer));
  F.box((g0 + g1) / 2, gt - 0.38, gz + 0.14, g1 - g0 + 0.2, 0.3, 0.32, sims, { skip: 'k', bottom: true });
  // hinten dasselbe Schiff noch einmal, schlicht
  const sz = 2 * ACHSE - gz;
  F.quad([g1, 0, sz], [g0, 0, sz], [g0, gt + 0.08, sz], [g1, gt + 0.08, sz], putz);
  b.dach(() => decke(b, [[g0, gt - 0.05, sz - 0.4], [g1 + 0.3, gt - 0.05, sz - 0.4], [g1 + 0.3, oben + 0.35, 2 * ACHSE - wand], [g0, oben + 0.35, 2 * ACHSE - wand]], schiefer));
  // die Westseite: neben dem Turm je ein hohes schmales Fenster unter dem Pultdach
  b.at(g1, 0, ACHSE, Math.PI / 2, () => {
    for (const s of [-1, 1]) {
      const [p, q] = [s * (ACHSE - gz), s * (ACHSE - wand - 0.3)];
      F.extrude(outward([[p, 0], [p, gt - 0.05], [q, oben + 0.12], [q, 0]]), -0.3, 0, putz, FLACH);
      const [e, f] = [p - s * 0.38, s * (ACHSE - wand)];
      F.extrude(outward([[e, gt - 0.45], [e, gt - 0.11], [f, oben + 0.29], [f, oben - 0.1]]), -0.05, 0.29, sims, { caps: 'f', bottom: true });
      fenster(b, s * -8.6, 1.7, 0.95, 7, 0.36, true);
    }
  });
  b.at(0, 0, gz, 0, () => {
    // oben neun spitze Fenster, darunter der Bogenfries
    for (let i = 0; i < 9; i++) fenster(b, 27.6 - i * 2.72, 6.5, 0.8, 2.4, 0.3, true);
    for (let i = 0; i < 9; i++) fries(b, 27.35 - i * 2.72, 2.72, 5.05, 5.8, 4, 0.18);
    const [p0, p1] = [g1 - 1.46, g1 + 0.04]; // der Pfeiler an der Ecke
    F.box(g1 - 0.71, 0, 0.3, 1.5, 6.2, 0.75, pfeiler, { skip: 'kb' });
    F.quad([p0, 6.2, 0.68], [p1, 6.2, 0.68], [p1, 7, 0.02], [p0, 7, 0.02], sims);
    F.tri([p1, 6.2, 0.68], [p1, 6.2, 0], [p1, 7, 0.02], pfeiler); F.tri([p0, 6.2, 0], [p0, 6.2, 0.68], [p0, 7, 0.02], pfeiler);
    F.box(g1 - 0.71, 7, 0.03, 1.5, gt - 7.4, 0.14, pfeiler, { skip: 'kb' });
    for (const x of [25.6, 21]) fenster(b, x, 2.1, 0.85, 1.9, 0.4);
    fenster(b, 16.2, 1.5, 0.6, 2.7, 0.36, true);
    // das kleine Portal
    if (!lod) F.extrude(arch(11.1, 3.5, 0, 4.4, 8), 0, 0.34, zier, { caps: 'f', holes: [arch(11.1, 2.7, 0, 3.95, 8)] });
    F.extrude(arch(11.1, lod ? 3.4 : 2.7, 0, lod ? 4.3 : 3.95, lod ? 4 : 8), 0.02, 0.04, lod ? zier : stein, FLACH);
    F.extrude(arch(11.1, 2, 0, 3.4, lod ? 4 : 8), 0.05, 0.065, nische, FLACH);
    F.rect(11.1, 0, 0.075, 1.7, 2.4, holz);
    // drei alte Grabsteine an der Wand
    if (!lod) for (const x of [7.8, 6, 4.4]) { F.extrude(arch(x, 1.05, 1, 1.6, 5), 0, 0.14, zier, { caps: 'f', bottom: true }); F.extrude(arch(x, 0.7, 1.15, 1.25, 5), 0.14, 0.15, nische, FLACH); }
    // Regenrohr
    if (!lod) F.cyl(18.2, 0, 0.16, 0.09, 0.09, gt - 0.4, FARBE.uhr, { seg: 5 });
  });
}

// ---- Der Westturm ----------------------------------------------------------------------------------------------------------------------------------
const TURM = { x: 24, wx: 6, wz: 5.35, g: 30.5, t: 39.6 };
/** Eine Seite des Turms, h halbe Breite. */
function turmseite(b, h, art) {
  const { F, lod } = b;
  const { putz, sims, uhr, gold, zier, tief } = FARBE;
  const { g, t } = TURM;
  F.extrude([[-h, 0], [h, 0], [h, g], [0, t], [-h, g]], -0.4, 0, putz, FLACH);
  for (const s of [-1, 1]) F.extrude(outward([[s * (h + 0.2), g - 0.38], [s * (h + 0.2), g + 0.3], [0, t + 0.45], [0, t - 0.15]]), -0.4, 0.2, sims, { caps: 'f', bottom: true });
  F.box(0, g - 0.24, 0.1, 2 * h + 0.3, 0.3, 0.3, sims, { skip: 'k', bottom: true });
  for (const y of [19.7, 14.3]) F.box(0, y, 0.1, 2 * h + 0.3, 0.3, 0.3, sims, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) ecksteine(b, s * h, s, art === 'west' ? 0.1 : 14.6, 19.7, 0.8);
  for (const s of [-1, 1]) ecksteine(b, s * h, s, 20, g - 0.25, 0.8);
  if (art === 'hinten') return;
  for (const s of [-1, 1]) { zwilling(b, s * 1.75, 31.2, 2.1, 2.4); zwilling(b, s * 2.3, 25.7, 2.9, 3.2); }
  zwilling(b, 0, 20.7, 2.8, 3.2);
  fenster(b, 0.25, 16.2, 0.55, 1.2, 0.3);
  if (!lod) { b.at(0, 0, -0.1, 0, () => kreuz(b, t + 0.3, 1.2)); F.box(0, 25.05, 0.05, 2 * h - 1.4, 0.18, 0.16, sims, { skip: 'k', bottom: true }); }
  if (art === 'ost') { F.extrude(kreis(0, 36.4, 0.75, lod ? 6 : 12), 0, 0.05, zier, FLACH); F.extrude(kreis(0, 36.4, 0.48, lod ? 6 : 12), 0.05, 0.065, tief, FLACH); return; }
  // die Uhr
  const [y, r] = [36, 1.5];
  F.extrude(kreis(0, y, r, lod ? 10 : 20), 0, 0.12, uhr, { caps: 'f' });
  if (!lod) F.extrude(kreis(0, y, r, 20), 0.12, 0.14, gold, { ...FLACH, holes: [kreis(0, y, r * 0.93, 20)] });
  for (let i = 0; i < 12; i++) if (!lod || i % 3 === 0) b.xf([0, y, 0.15], [0, 0, (i * Math.PI) / 6], 1, () => F.rect(0, r * 0.62, 0, 0.13, r * 0.27, gold));
  for (const [a, l] of [[-0.5, 0.8], [0.35, 1.1]]) b.xf([0, y, 0.17], [0, 0, a], 1, () => F.rect(0, -0.2, 0, 0.13, l + 0.2, gold));
  if (art !== 'west') return;
  // unten: zwei Simse, ein Bogenfenster und die Tür
  for (const q of [9.5, 4.3]) F.box(0, q, 0.1, 2 * h + 0.3, 0.3, 0.3, sims, { skip: 'k', bottom: true });
  for (const q of [11, 12.7]) F.rect(0.2, q, 0.03, 0.4, 0.7, tief);
  fenster(b, 0.2, 5.2, 0.9, 2.4, 0.4);
  fenster(b, 0.2, 0.3, 1.5, 2.9, 0.45);
}
function westturm(b) {
  const { F, lod } = b;
  const { schiefer, grat, tief, holz, gold } = FARBE;
  const { x, wx, wz, g, t } = TURM;
  b.at(x, 0, ACHSE, 0, () => {
    b.at(0, 0, wz, 0, () => turmseite(b, wx, 'nord'));
    b.at(wx, 0, 0, Math.PI / 2, () => turmseite(b, wz, 'west'));
    b.at(-wx, 0, 0, -Math.PI / 2, () => turmseite(b, wz, 'ost'));
    b.at(0, 0, -wz, Math.PI, () => turmseite(b, wx, 'hinten'));
    // das Rautendach: vier Flächen von den Ecken über die Giebel zum Dachreiter
    const [e, f] = [0.2, 1.25];
    b.dach(() => {
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
        const [p, q, c] = [[sx * (wx + e), t + 0.42, 0], [0, t + 0.42, sz * (wz + e)], [sx * (wx + e), g + 0.25, sz * (wz + e)]];
        decke(b, [p, c, q], schiefer);
        decke(b, [p, q, [0, 45.2, sz * f], [sx * f, 45.2, 0]], schiefer);
      }
    });
    if (!lod) for (const s of [-1, 1]) b.xf([0, 0, 0], [0, (s * Math.PI) / 4, 0], 1, () => { F.box(0, 34.5, 6.1, 1.1, 0.9, 1.5, holz, { skip: 'k', bottom: true }); F.rect(0, 34.6, 6.87, 0.8, 0.6, tief); b.dach(() => F.quad([-0.75, 35.36, 7.15], [0.75, 35.36, 7.15], [0.75, 36.1, 5.2], [-0.75, 36.1, 5.2], schiefer)); });
    // der Dachreiter: ein schmaler achteckiger Schaft, darüber die offene Laterne mit der Glocke und ein spitzer Helm
    const n = 8;
    const a = Math.PI / 8;
    const ring = r => circle(r, n).map(([p, q]) => [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)]);
    loft(F, [[ring(1.5), 43.2], [ring(1.35), 47.9]], grat, { top: true });
    if (!lod) { F.frust(0, 48.4, 0, 0.75, 0.75, 0.35, 0.35, 0.7, gold, { bottom: true }); for (const [p, q] of ring(1.2)) F.cyl(p, 47.8, q, 0.11, 0.11, 1.6, holz, { seg: 4 }); }
    else loft(F, [[ring(1.1), 47.9], [ring(1.1), 49.4]], tief, { top: false });
    b.dach(() => loft(F, [[ring(1.95), 49.2], [ring(1.2), 50.4], [ring(0.06), 53.3]], schiefer, { bottom: true, top: false }));
    wetterkreuz(b, 53.1, 3.2);
  });
}

/** Die ganze Kirche. */
function kirche(b) {
  chor(b);
  flankenturm(b, -7.3, true);
  flankenturm(b, 2 * ACHSE + 7.3, false);
  vierungsturm(b);
  querhaus(b);
  langhaus(b);
  westturm(b);
  // zwischen Turm und Querhaus schließt ein kleines Pultdach die Lücke
  const { F } = b;
  const [l, r] = [-13.8, QUER.x - QUER.w + 0.2];
  F.quad([l, 0, -4.3], [r, 0, -4.3], [r, 15.7, -4.3], [l, 15.7, -4.3], FARBE.stein);
  b.dach(() => decke(b, [[l, 15.6, -4.1], [r, 15.6, -4.1], [r, 18.6, -8], [l, 18.6, -8]]));
}

export const marienkircheGelnhausen = quader(bauwerk(40.6, 18.6, 42, b => {
  platzpflaster(b.F, 0, 20, 0, -1.32); // der Platz reicht bis an das Seitenschiff
  b.xf([0.24, 0, 1.2], [0, 0, 0], S, () => kirche(b));
}), FARBE.stein, FARBE.pfeiler);

// Genf, die Kathedrale Saint-Pierre, wie man sie von der Cour Saint-Pierre aus sieht: vorn die Säulenhalle mit dem flachen Giebel und der
// graugrünen Kuppel, rechts davon die gotische Makkabäerkapelle, dahinter die beiden ungleichen Türme und der grüne Dachreiter.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, die Säulen stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward, spire } from './wahrzeichen-formen.js';
import { bogenlauf, DUNKEL } from './ortsbild-grossstadt.js';
import { beidseits, flach, leiste } from './ortsbild-landsberg.js';

const S = 0.5;
const KALK = mix(FASSADE.travertin, FASSADE.kiesel, 0.55);
const MOLASSE = mix(STEIN.hellsand, STEIN.bruch, 0.3);
const GRUEN = mix(P.patina, DECKE.kupfer, 0.4);
const FARBE = {
  halle: mix(mix(STEIN.hellsand, STEIN.bruch, 0.42), DECKE.kalkplatte, 0.4), saeule: mix(KALK, FASSADE.rosenstein, 0.25), gebaelk: KALK, giebel: mix(KALK, FASSADE.rosenstein, 0.35), sockel: mix(KALK, FASSADE.weiss, 0.35),
  stufe: mix(STEIN.granit, STEIN.bruch, 0.45), innen: mix(mix(STEIN.hellsand, STEIN.bruch, 0.6), DUNKEL, 0.28), decke: mix(STEIN.bruch, DUNKEL, 0.5), nische: mix(MOLASSE, DUNKEL, 0.42), tor: mix(HOLZ.braun, LACK.weinrot, 0.45), feld: mix(HOLZ.dunkel, LACK.weinrot, 0.35), bronze: mix(LACK.graphit, LACK.tanne, 0.3),
  kapelle: MOLASSE, putz: mix(STEIN.hellsand, FASSADE.kalk, 0.35), kante: mix(STEIN.hellsand, STEIN.bruch, 0.16), blei: mix(P.glassDark, P.ink, 0.45), masswerk: mix(STEIN.hellsand, FASSADE.kalk, 0.2), zink: mix(DECKE.zinn, DECKE.blech, 0.5),
  hell: mix(FASSADE.weiss, FASSADE.creme, 0.5), hellkante: mix(FASSADE.travertin, FASSADE.kalk, 0.5), grau: mix(FASSADE.kalk, STEIN.granit, 0.45), graukante: mix(FASSADE.kalk, FASSADE.travertin, 0.5), schiff: mix(STEIN.hellsand, STEIN.bruch, 0.5),
  ziegel: mix(DECKE.dunkelrot, DECKE.braun, 0.45), braun: mix(DECKE.braun, HOLZ.schwarz, 0.35), holz: mix(HOLZ.dunkel, LACK.weinrot, 0.2), rand: mix(HOLZ.schwarz, P.ink, 0.4), muster: mix(DECKE.dunkelrot, HOLZ.schwarz, 0.78), punkt: mix(DECKE.orange, LACK.ocker, 0.35),
  kuppel: mix(mix(P.patina, FASSADE.kiesel, 0.62), DECKE.blech, 0.2), kuppelrand: mix(P.patina, DECKE.blech, 0.55), gruen: GRUEN, gruentief: mix(GRUEN, DUNKEL, 0.38), gruenhell: mix(GRUEN, FASSADE.weiss, 0.25), tief: mix(DUNKEL, STEIN.bruch, 0.12), eisen: mix(P.ink, LACK.graphit, 0.4),
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };
const ACHTEL = Math.PI / 8;
const eck = r => ngon(8, r, ACHTEL);

// ---- Die Säulenhalle von 1752 bis 1756: Mitte bei x = HM, sechs Säulen, der Abstand in der Mitte ist größer -----------------------------
const HM = -1.45;
const [HB, RUECK, ENDE] = [13.4, -7, -14.4]; // halbe Breite, Rückwand der Halle, hinten endet der Vorbau
const SAEULEN = [-10.5, -6.45, -2.35, 2.35, 6.45, 10.5];
const [BODEN, KOPF, TRAUFE, SPITZE] = [2.2, 15.9, 19.4, 25.3];
const [GB, GV] = [11.55, 0.72]; // Gebälk über den Säulen: halbe Breite und Vorderkante
const GX = 12.4; // halbe Breite des Giebels

/** Korinthisches Kapitell als Glocke mit zwei Reihen Blättern und Deckplatte. eckig: am Pfeiler, w ist seine Breite. */
function kapitell(b, x, y, z, r) {
  const { F, lod } = b;
  const { saeule } = FARBE;
  F.box(x, y + 1.36, z, 2.75 * r, 0.22, 2.75 * r, saeule, { skip: 't', bottom: true });
  if (lod) return;
  for (let i = 0; i < 8; i++) b.at(x, 0, z, (i * Math.PI) / 4, () => {
    F.frust(0, y + 0.12, r * 0.94, 0.4, 0.12, 0.3, 0.34, 0.5, saeule, { skip: 'kb' });
    b.at(0, 0, 0, ACHTEL, () => F.frust(0, y + 0.62, r * 0.98, 0.36, 0.12, 0.34, 0.5, 0.52, saeule, { skip: 'kb' }));
    if (i % 2) F.box(0, y + 1.02, r * 1.3, 0.34, 0.34, 0.34, saeule, { skip: 'k', bottom: true });
  });
}
function stuetze(b, x) {
  const { F, lod } = b;
  const { saeule: farbe, sockel } = FARBE;
  const h = KOPF - BODEN;
  F.box(x, BODEN, 0, 2.15, 0.55, 2.15, sockel, { skip: 'b' });
  F.lathe(x, BODEN, 0, [[0.92, 0.55], [0.96, 0.72], [0.8, 0.86], [0.84, 1], [0.7, 1.12], [0.66, 1.3], [0.66, 5], [0.57, h - 1.6], [0.64, h - 1.56], [0.58, h - 1.46], [0.6, h - 0.7], [0.82, h - 0.22]], farbe, { seg: lod ? 8 : 14 });
  kapitell(b, x, KOPF - 1.58, 0, 0.66);
}
/** Flacher Pfeiler vor der Wandebene, w breit, mit demselben Kapitell. */
function pilaster(b, x, w, y0 = BODEN) {
  const { F, lod } = b;
  const { halle, sockel, saeule } = FARBE;
  F.box(x, y0, 0.12, w + 0.3, 0.55, 0.34, sockel, { skip: 'kb' });
  F.box(x, y0 + 0.55, 0.08, w, KOPF - 1.6 - y0 - 0.55, 0.26, halle, { skip: 'kbt' });
  F.box(x, KOPF - 1.6, 0.12, w + 0.06, 1.38, 0.32, saeule, VORN);
  if (!lod) for (const s of [-1, 0, 1]) for (const [y, d] of [[KOPF - 1.45, 0], [KOPF - 0.92, 0.12]]) F.frust(x + s * w * 0.34, y, 0.3, w * 0.28, 0.12, w * 0.24, 0.3 + d, 0.46, saeule, { skip: 'kb' });
  F.box(x, KOPF - 0.22, 0.16, w + 0.3, 0.22, 0.42, saeule, { skip: 'kt', bottom: true });
}
/** Balken, Fries und Gesims mit Klötzchen vor der Wandebene von x0 bis x1. */
function gebaelk(b, x0, x1, { klotz = true, rand = [0, 0] } = {}) {
  const { F, lod } = b;
  const { gebaelk: farbe, sockel, stufe } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  leiste(b, m, KOPF + 0.98, l + 0.16, 0.22, 0.12, sockel);
  leiste(b, m, 18.05, l + 0.3, 0.28, 0.3, sockel);
  const [a, e] = [x0 - rand[0], x1 + rand[1]];
  F.box((a + e) / 2, 18.72, 0.5, e - a, 0.46, 1.02, farbe, { skip: 'kt', bottom: true });
  b.dach(() => F.box((a + e) / 2, 19.18, 0.58, e - a + 0.16, 0.22, 1.18, stufe, VORN));
  if (lod || !klotz) return;
  const n = Math.round(l / 0.98);
  for (let i = 0; i <= n; i++) F.box(x0 + 0.2 + ((l - 0.4) * i) / n, 18.42, 0.4, 0.34, 0.3, 0.72, sockel, { skip: 'kt', bottom: true });
}
/** Der Giebel: schräge Gesimse mit Klötzchen, im Feld das Wappen aus dunkler Bronze auf weißem Marmor. */
function giebel(b) {
  const { F, lod } = b;
  const { giebel: feld, sockel, gebaelk: farbe, bronze, stufe } = FARBE;
  const steig = (SPITZE - TRAUFE) / GX;
  const lang = Math.hypot(1, steig);
  F.extrude([[-GX + 0.9, TRAUFE - 0.02], [GX - 0.9, TRAUFE - 0.02], [0, SPITZE - 0.45]], -0.5, -0.12, feld, FLACH);
  const rahmen = (d0, d1, z, f) => { const o = d => [[-GX + d / steig, TRAUFE], [0, SPITZE - d], [GX - d / steig, TRAUFE]]; F.extrude(outward([...o(d0), ...o(d1).reverse()]), -0.1, z, f, { caps: 'f', bottom: true }); };
  rahmen(0.42 * lang, 1.0 * lang, 0.3, sockel);
  rahmen(0, 0.44 * lang, 0.94, farbe);
  b.dach(() => { for (const s of [-1, 1]) { const p = [[s * (GX + 0.1), TRAUFE - 0.02], [0, SPITZE + 0.02]]; F.extrude(outward([p[0], p[1], [0, p[1][1] - 0.12], [p[0][0] - s * 0.25, p[0][1]]]), -0.9, 1, stufe, { caps: 'fb', bottom: true }); } });
  if (!lod) for (const s of [-1, 1]) for (let i = 1; i < 13; i++) { const t = i / 13; b.xf([s * GX * (1 - t), TRAUFE + (SPITZE - TRAUFE) * t - 0.66, 0.3], [0, 0, -s * Math.atan(steig)], 1, () => F.box(0, 0, 0.18, 0.34, 0.28, 0.62, sockel, { skip: 'kt', bottom: true })); }
  // das Wappen
  flach(b, beidseits([[0.95, 0.2], [1.3, 1.3], [1.15, 2.6], [0.5, 3.3]]), 0, TRAUFE + 0.75, 0.02, sockel);
  F.extrude(outward(beidseits([[0.1, 0.35], [0.7, 1.05], [0.85, 2.15], [0.35, 2.35]]).map(([p, q]) => [p, q + TRAUFE + 0.75])), -0.02, 0.12, bronze, { caps: 'f' });
  if (lod) return;
  F.ball(0, TRAUFE + 3.85, 0.06, 0.42, sockel, { ws: 7, hs: 4 });
  for (const s of [-1, 1]) for (const [x, y, w, h] of [[1.6, 2.7, 0.9, 0.28], [2.2, 2.3, 0.4, 0.5], [1.5, 0.9, 0.3, 0.7], [1.05, 3.2, 0.5, 0.4]]) F.box(s * x, TRAUFE + y, 0, w, h, 0.16, sockel, VORN);
}
/** Die Kuppel ist kein Kreis, sondern ein langes Achteck quer über der Halle. */
function kuppel(b) {
  const { lod } = b;
  const { halle, kuppel: blech, kuppelrand, zink } = FARBE;
  const ring = (w, d) => { const c = d * 0.42; return outward([[w, -d + c], [w, d - c], [w - c, d], [-w + c, d], [-w, d - c], [-w, -d + c], [-w + c, -d], [w - c, -d]]); };
  b.at(0, 0, -6.6, 0, () => {
    loft(b.F, [[ring(8.1, 3.7), 19], [ring(8.1, 3.7), 24.6]], halle, { top: false });
    loft(b.F, [[ring(8.45, 4.05), 24.3], [ring(8.6, 4.2), 24.8]], halle, { bottom: true });
    b.dach(() => {
      loft(b.F, [[ring(8.6, 4.2), 24.8], [ring(8.3, 3.9), 25], [ring(8.1, 3.7), 26.2]], kuppelrand, { top: false });
      loft(b.F, [[ring(8.2, 3.8), 26.2], [ring(8.2, 3.8), 26.45]], zink, { bottom: true });
      const n = lod ? 3 : 7;
      const zug = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2) * 0.985; return [ring(8 - 3.62 * (1 - Math.cos(a)), 3.62 * Math.cos(a)), 26.45 + 3.6 * Math.sin(a)]; });
      loft(b.F, zug, blech, { smooth: false });
    });
  });
}
/** Rückwand und Wände der Halle mit den drei Türen, davor die Säulen, darüber Gebälk, Giebel, Dach und Kuppel. */
function saeulenhalle(b) {
  const { F, G, lod } = b;
  const { halle, sockel, stufe, innen, decke, tor, feld, gebaelk: farbe, ziegel, kuppelrand } = FARBE;
  // Treppe zwischen den beiden weißen Blöcken, auf denen die äußeren Säulen stehen
  const n = lod ? 4 : 8;
  for (let i = 0; i < n; i++) { const [y, z] = [(BODEN * (i + 1)) / n, 5.1 - (4.4 * i) / n]; F.box(0, 0, z / 2 + 0.3, 2 * (i < n * 0.4 ? 11.7 : 9.3), y, z - 0.6, stufe, { skip: 'kb' }); }
  for (const s of [-1, 1]) F.box(s * 11.55, 0, 0.45, 4.5, BODEN, 3, sockel, { skip: 'b' });
  F.box(0, 0, -3.2, 2 * HB - 0.5, BODEN - 0.02, 7.8, sockel, { skip: 'kb' });
  F.quad([-9.3, BODEN, 0.75], [9.3, BODEN, 0.75], [9.3, BODEN, RUECK], [-9.3, BODEN, RUECK], stufe);
  // die Wände links und rechts der Halle, dahinter der Vorbau bis zum Kirchenschiff
  for (const s of [-1, 1]) F.box(s * (HB - 0.85), BODEN - 0.03, (RUECK - 1.1) / 2, 1.7, TRAUFE - 0.3 - BODEN, -RUECK - 1.1, halle, { skip: 'kb' });
  F.box(0, 0, (RUECK + ENDE) / 2, 2 * HB, TRAUFE - 0.3, RUECK - ENDE, halle, { skip: 'b' });
  F.box(0, KOPF - 0.02, (GV + RUECK) / 2, 2 * GB, TRAUFE - KOPF - 0.3, GV - RUECK, farbe, { skip: 'kb', unten: true });
  F.quad([-HB + 1.6, KOPF - 0.02, RUECK], [HB - 1.6, KOPF - 0.02, RUECK], [HB - 1.6, KOPF - 0.02, GV], [-HB + 1.6, KOPF - 0.02, GV], decke);
  b.at(0, 0, RUECK, 0, () => {
    F.rect(0, BODEN, 0.03, 2 * HB - 3.4, KOPF - BODEN, innen);
    // das große Tor, zwei kleine Türen und darüber je ein vergittertes Fenster
    F.box(0, BODEN, 0.12, 4.9, 9.2, 0.3, halle, { skip: 'kb' });
    leiste(b, 0, BODEN + 9.2, 5.6, 0.5, 0.7, halle);
    F.rect(0, BODEN, 0.3, 3.3, 7.9, tor);
    if (!lod) for (const x of [-0.75, 0.75]) for (const [y, h] of [[0.35, 1.5], [2.2, 2.6], [5.6, 1.9]]) F.rect(x, BODEN + y, 0.33, 1.15, h, feld);
    for (const x of [-8.2, 8.2]) {
      F.box(x, BODEN, 0.1, 2.9, 5.9, 0.24, halle, { skip: 'kb' });
      F.rect(x, BODEN, 0.25, 1.9, 5.1, feld);
      F.box(x, 9.7, 0.1, 3, 4, 0.24, halle, VORN);
      G.rect(x, 10.2, 0.25, 2.1, 3, FARBE.blei, { licht: b.brennt(x, 10) });
      if (!lod) { for (const q of [-0.55, 0, 0.55]) F.rect(x + q, 10.2, 0.28, 0.08, 3, sockel); for (const q of [1, 2]) F.rect(x, 10.2 + q, 0.285, 2.1, 0.08, sockel); }
    }
    for (const x of [-10.9, -5, 5, 10.9]) pilaster(b, x, 1.3);
  });
  for (const x of SAEULEN) stuetze(b, x);
  // die Ecken stehen einen Schritt hinter den Säulen, dort läuft das Gebälk weiter
  b.at(0, 0, -1.1, 0, () => { for (const s of [-1, 1]) { pilaster(b, s * 12.62, 1.36); gebaelk(b, ...[s * GB, s * HB].sort((p, q) => p - q), { rand: s > 0 ? [0, 0.95] : [0.95, 0] }); } });
  for (const s of [-1, 1]) b.at(s * HB, 0, 0, (s * Math.PI) / 2, () => {
    const [x0, x1] = [-1.1, ENDE].map(z => -s * z).sort((p, q) => p - q);
    if (s > 0) return gebaelk(b, 0.1, 1.7, { klotz: true });
    pilaster(b, s * 1.95, 1.4, 0.6); pilaster(b, s * 7.2, 1.4, 0.6); pilaster(b, s * 13.5, 1.4, 0.6);
    leiste(b, (x0 + x1) / 2, 0, x1 - x0, 2.1, 0.2, sockel);
    gebaelk(b, x0, x1, { rand: [0, 0] });
  });
  b.at(0, 0, GV, 0, () => { gebaelk(b, -GB, GB, { rand: [0.95, 0.95] }); giebel(b); });
  // das Dach aus roten Ziegeln: hinter dem Giebel ein First bis zur Kuppel, zu den Seiten fällt es ab
  b.dach(() => {
    for (const s of [-1, 1]) {
      const q = (...p) => F.poly(s > 0 ? p : p.reverse(), ziegel);
      q([s * GX, TRAUFE, -0.1], [s * GX, TRAUFE, -1.1], [0, SPITZE - 0.1, -6], [0, SPITZE - 0.1, -0.1]);
      q([s * (HB + 0.9), TRAUFE, -1.1], [s * (HB + 0.9), TRAUFE, ENDE], [0, SPITZE - 0.1, ENDE], [0, SPITZE - 0.1, -6]);
      if (!lod) F.rod([s * (HB + 0.8), TRAUFE + 0.06, -1.2], [s * 2, SPITZE - 0.9, -5.4], 0.14, kuppelrand, { seg: 4 });
    }
    F.tri([HB + 0.9, TRAUFE, ENDE], [-HB - 0.9, TRAUFE, ENDE], [0, SPITZE - 0.1, ENDE], halle);
  });
  kuppel(b);
}

// ---- Die Makkabäerkapelle, 1400 bis 1405: rechts neben der Halle, ihr Giebel ist höher als die Kuppel -----------------------------------
const [K0, K1, KV, KH] = [9.15, 20.05, -2.7, -19.2]; // linke und rechte Wand, Vorderwand, hier beginnt der vieleckige Schluss
const KM = (K0 + K1) / 2;
const [KTRAUFE, KFIRST] = [22.2, 31.2];

/** Hohes Fenster mit vier Bahnen: Gewände, Scheibe, Stäbe, im Bogen Ringe, darüber ein Bogen mit Krabben und Kreuzblume. */
function kapellenfenster(b, x, y, w, h, fern) {
  const { F, G, lod } = b;
  const { kante, blei, masswerk: stab } = FARBE;
  const n = lod ? 3 : 7;
  const oben = y + h;
  G.extrude(arch(x, w, y, h, n, true), 0.02, 0.03, blei, { ...FLACH, licht: b.brennt(x, y) });
  F.extrude(bogenlauf(x, w + 1.3, h + 0.75, w, h, n).map(([p, q]) => [p, q + y]), 0, 0.16, kante, { caps: 'f' });
  F.box(x, y - 0.75, 0.12, w + 1.5, 0.75, 0.3, kante, { skip: 'k', bottom: true });
  if (lod) return;
  F.extrude(bogenlauf(x, w + 2, h + 1.3, w + 1.4, h + 0.85, n).map(([p, q]) => [p, Math.max(q, h * 0.62) + y]), 0, 0.3, kante, { caps: 'f', bottom: true });
  const kaempfer = h - w * 1.02;
  for (let i = 1; i < 4; i++) F.rect(x - w / 2 + (i * w) / 4, y, 0.07, i === 2 ? 0.17 : 0.11, kaempfer + (i === 2 ? w * 0.3 : 0.1), stab);
  for (let k = 1; k < (fern ? 4 : 6); k++) F.rect(x, y + (kaempfer * k) / (fern ? 4 : 6), 0.06, w, 0.1, stab);
  for (let i = 0; i < 4; i++) F.extrude(bogenlauf(x - w / 2 + ((i + 0.5) * w) / 4, w / 4, w * 0.36, w / 4 - 0.16, w * 0.29, 3).map(([p, q]) => [p, q + y + kaempfer - 0.1]), 0.05, 0.075, stab, FLACH);
  const ring = (cx, cy, r) => F.extrude(circle(r, 10).map(([p, q]) => [p + cx, q + cy]), 0.06, 0.08, stab, { ...FLACH, holes: [circle(r * 0.68, 10).map(([p, q]) => [p + cx, q + cy])] });
  ring(x, oben - w * 0.36, w * 0.19); ring(x - w * 0.23, oben - w * 0.62, w * 0.13); ring(x + w * 0.23, oben - w * 0.62, w * 0.13);
  // Krabben auf dem Bogen und die Kreuzblume darüber
  const bahn = arch(x, w + 2.1, y, h + 1.4, 7, true).filter(([, q]) => q > y + h * 0.72);
  for (const [p, q] of bahn) if (Math.abs(p - x) > 0.3) F.box(p, q - 0.1, 0.2, 0.3, 0.32, 0.34, kante, VORN);
  F.box(x, oben + 1.3, 0.2, 0.26, 1.1, 0.26, kante, VORN);
  F.box(x, oben + 1.9, 0.24, 0.8, 0.32, 0.42, kante, VORN);
}
/** Strebepfeiler vor der Wandebene: unten der Sockel, zwei Absätze mit Zinkblech, oben läuft er schräg an die Wand. */
function strebe(b, x, w, vor, kopf = 20.1) {
  const { F, lod } = b;
  const { kapelle: stein, kante, zink } = FARBE;
  F.box(x, 0, vor / 2 + 0.1, w + 0.3, 4.4, vor + 0.2, stein, { skip: 'kb' });
  if (!lod) F.box(x, 4.25, vor / 2 + 0.16, w + 0.5, 0.3, vor + 0.32, kante, { skip: 'k', bottom: true });
  F.box(x, 4.4, vor / 2, w, 6.6, vor, stein, { skip: 'kb' });
  F.box(x, 11, vor * 0.4, w, 3.6, vor * 0.8, stein, { skip: 'kb' });
  F.box(x, 14.6, vor * 0.26, w - 0.1, kopf - 14.6, vor * 0.52, stein, { skip: 'kb' });
  b.dach(() => {
    F.quad([x - w / 2 - 0.08, 10.9, vor + 0.12], [x + w / 2 + 0.08, 10.9, vor + 0.12], [x + w / 2 + 0.08, 11.7, vor * 0.8], [x - w / 2 - 0.08, 11.7, vor * 0.8], zink);
    // der mittlere Absatz trägt ein kleines Satteldach
    F.extrude([[x - w / 2 - 0.16, 14.45], [x + w / 2 + 0.16, 14.45], [x, 15.75]], vor * 0.3, vor * 0.8 + 0.14, zink, { caps: 'f', bottom: true });
    F.quad([x - w / 2 - 0.02, kopf - 0.7, vor * 0.52 + 0.1], [x + w / 2 + 0.02, kopf - 0.7, vor * 0.52 + 0.1], [x + w / 2 + 0.02, kopf + 0.75, 0.02], [x - w / 2 - 0.02, kopf + 0.75, 0.02], zink);
  });
}
function kapelle(b) {
  const { F, G, lod } = b;
  const { kapelle: stein, putz, kante, braun, zink, blei, eisen } = FARBE;
  const halb = (K1 - K0) / 2;
  // Grundriss mit dem vieleckigen Schluss
  const plan = outward([[K0, KV], [K1, KV], [K1, KH], [K1 - 2.6, -22.4], [K0 + 2.6, -22.4], [K0, KH]]);
  loft(F, [[plan, 0], [plan, KTRAUFE]], stein, { top: false });
  // Gesimse: Sockel, unter den kleinen Fenstern und an der Traufe
  const rundum = fn => {
    b.at(KM, 0, KV, 0, () => fn(-halb, halb, 'v'));
    b.at(K1, 0, 0, Math.PI / 2, () => fn(-KV, -KH, 'r'));
    b.at(K0, 0, 0, -Math.PI / 2, () => fn(ENDE - 4.7, ENDE, 'l'));
    b.at(K1 - 1.3, 0, -20.8, Math.atan2(3.2, -2.6), () => fn(-2.06, 2.06, 's'));
  };
  rundum((x0, x1, seite) => {
    const [m, l] = [(x0 + x1) / 2, x1 - x0];
    if (seite !== 'l') { F.box(m, 0, 0.1, l, 3.9, 0.24, stein, { skip: 'kb' }); leiste(b, m, 3.9, l, 0.3, 0.32, kante); }
    leiste(b, m, 19.5, l + 0.1, 0.4, 0.42, kante);
    leiste(b, m, KTRAUFE - 0.62, l + 0.5, 0.32, 0.36, kante);
    leiste(b, m, KTRAUFE - 0.32, l + 0.9, 0.4, 0.62, kante);
    if (lod) return;
    b.dach(() => F.quad([x0, 19.92, 0.44], [x1, 19.92, 0.44], [x1, 20.2, 0.02], [x0, 20.2, 0.02], zink));
  });
  // vorn: das große Fenster rechts der Halle, zwei kleine unter der Traufe, der Pfeiler an der Ecke, unten das Gitter
  b.at(0, 0, KV, 0, () => {
    kapellenfenster(b, 15.2, 6, 3.1, 10.2);
    strebe(b, 19.2, 1.45, 2.1);
    for (const x of [13, 17.3]) { F.rect(x, 20.35, 0.03, 0.85, 1.05, kante); G.rect(x, 20.45, 0.05, 0.5, 0.85, blei); }
    if (!lod) {
      // links und rechts vom Fenster je eine Figur in einer Nische
      for (const x of [12.75, 17.75]) { F.rect(x, 16.6, 0.03, 0.9, 1.9, FARBE.nische); F.frust(x, 16.7, 0.14, 0.5, 0.3, 0.3, 0.24, 1.35, putz, VORN); F.ball(x, 18.2, 0.16, 0.17, putz, { ws: 5, hs: 3 }); F.box(x, 16.35, 0.2, 1.1, 0.24, 0.42, kante, VORN); }
      for (let i = 0; i < 15; i++) F.box(12.3 + i * 0.4, 0, 1.6, 0.07, 2.5, 0.07, eisen, { skip: 'b' });
      for (const y of [0.4, 2.3]) F.box(15.1, y, 1.6, 5.7, 0.09, 0.09, eisen, { bottom: true });
      b.dach(() => F.quad([12.2, 2.5, 1.75], [18.3, 2.5, 1.75], [18.3, 2.95, 0.15], [12.2, 2.95, 0.15], eisen));
    }
  });
  // rechte Seite: drei hohe Fenster zwischen Strebepfeilern
  b.at(K1, 0, 0, Math.PI / 2, () => {
    for (const x of [3.4, 9.1, 14.4, 18.6]) strebe(b, x, 1.4, 1.9);
    for (const x of [6.25, 11.75, 16.5]) {
      kapellenfenster(b, x, 5.3, x > 16 ? 2.1 : 2.9, 10.6, true);
      F.rect(x, 20.35, 0.03, 0.85, 1.05, kante); G.rect(x, 20.45, 0.05, 0.5, 0.85, blei);
    }
  });
  // der Giebel mit Fenster, Wappen und Kreuz
  b.at(KM, 0, KV, 0, () => {
    F.extrude([[-halb, KTRAUFE], [halb, KTRAUFE], [0, KFIRST + 0.3]], -0.7, -0.02, putz, { caps: 'fb', sides: false });
    for (const s of [-1, 1]) {
      const p = d => [[s * (halb + 0.15), KTRAUFE + 0.1 + d], [0, KFIRST + 0.35 + d]];
      const [u, o] = [p(-0.55), p(0.2)];
      F.extrude(outward([u[0], u[1], o[1], o[0]]), -0.75, 0.14, zink, { caps: 'fb', bottom: true });
      F.box(s * (halb - 0.35), KTRAUFE + 0.08, -0.3, 1.3, 1.15, 1.1, kante, { skip: 'b' });
      b.dach(() => F.frust(s * (halb - 0.35), KTRAUFE + 1.23, -0.3, 1.5, 1.3, 0.1, 1.3, 0.7, zink, { skip: 'b' }));
    }
    F.rect(0.5, 22.95, 0.01, 1.5, 2.3, kante);
    G.rect(0.5, 23.15, 0.03, 0.95, 1.9, blei);
    leiste(b, 0.5, 22.75, 1.9, 0.24, 0.24, kante);
    flach(b, beidseits([[0.1, 0], [0.62, 0.7], [0.68, 1.7]]), 0.1, 26.3, 0.12, kante);
    if (lod) return;
    flach(b, [[-0.42, 0.8], [0.42, 0.8], [0.42, 0.95], [-0.42, 0.95]], 0.1, 26.3, 0.15, putz);
    F.rect(0.1, 26.6, 0.14, 0.13, 1.2, putz);
    F.box(0.1, 28.05, 0.12, 1.5, 0.24, 0.4, kante, VORN);
    for (const s of [-1, 1]) F.box(0.1 + s * 0.88, 26.5, 0.05, 0.3, 1.5, 0.16, kante, VORN);
    F.box(0, KFIRST + 0.3, -0.3, 0.3, 1.9, 0.3, kante, { skip: 'b' });
    F.box(0, KFIRST + 1.1, -0.3, 1.1, 0.34, 0.34, kante, { bottom: true });
  });
  b.dach(() => {
    const y = KTRAUFE + 0.06;
    const fx = halb + 0.45;
    const [zf, zs] = [KV - 0.7, KH + 1.5];
    F.quad([KM + fx, y, zf], [KM + fx, y, KH], [KM, KFIRST, zs], [KM, KFIRST, zf], braun);
    F.quad([KM - fx, y, KH], [KM - fx, y, zf], [KM, KFIRST, zf], [KM, KFIRST, zs], braun);
    const p = [[KM + fx, y, KH], [K1 - 2.4, y, -22.7], [K0 + 2.4, y, -22.7], [KM - fx, y, KH]];
    for (let i = 0; i < 3; i++) F.tri(p[i], p[i + 1], [KM, KFIRST, zs], braun);
  });
}

// ---- Die beiden Türme, das Schiff und der Dachreiter -------------------------------------------------------------------------------------
const [TV, TH] = [-24.6, -37.4]; // Vorder- und Rückwand der Türme
/** Rosenfenster: Ring, dunkle Scheibe, zwölf Blätter und ein kleiner Ring in der Mitte. */
function rose(b, x, y, r, stein) {
  const { F, G, lod } = b;
  const seg = lod ? 8 : 16;
  F.disc(x, y, 0.05, r + 0.6, stein, { seg });
  G.disc(x, y, 0.08, r, FARBE.blei, { seg });
  if (lod) return;
  F.disc(x, y, 0.12, r * 0.24, stein, { seg: 8 });
  for (let i = 0; i < 12; i++) b.xf([x, y, 0.1], [0, 0, (i * Math.PI) / 6], 1, () => {
    F.rect(0, r * 0.2, 0, 0.12, r * 0.5, stein);
    F.extrude(circle(r * 0.2, 6).map(([p, q]) => [p, q + r * 0.8]), 0, 0.02, stein, { ...FLACH, holes: [circle(r * 0.13, 6).map(([p, q]) => [p, q + r * 0.8])] });
  });
}
/** Offene Bögen nebeneinander, jeder w breit, mit hellem Rand. */
function schallbogen(b, mitten, y, w, h, stein, spitz) {
  const { F, lod } = b;
  const n = lod ? 3 : 6;
  for (const x of mitten) {
    if (!lod) F.extrude(arch(x, w + 0.5, y - 0.1, h + 0.4, n, spitz), 0.02, 0.05, stein, FLACH);
    F.extrude(arch(x, w, y, h, n, spitz), 0.06, 0.07, FARBE.tief, FLACH);
  }
}
/** Kleine grüne Kugel auf einem Stab, wie sie auf allen Dachspitzen sitzt. */
function knauf(b, x, y, z, h) {
  const { F } = b;
  F.frust(x, y, z, 0.42, 0.42, 0.14, 0.14, h * 0.5, FARBE.gruen, { skip: 'b' });
  if (b.lod) return;
  F.ball(x, y + h * 0.55, z, 0.26, FARBE.gruen, { ws: 6, hs: 4 });
  F.frust(x, y + h * 0.6, z, 0.16, 0.16, 0.03, 0.03, h * 0.4, FARBE.gruen, { skip: 'b' });
}
/** Südturm: fast weißer Kalkstein, Umgang aus Holz und ein weit überstehendes braunes Zeltdach. */
function suedturm(b) {
  const { F, G, lod } = b;
  const { hell, hellkante: kante, holz, braun, rand, gruen, zink, blei, eisen } = FARBE;
  const [hx, hz] = [4.9, (TV - TH) / 2];
  b.at(14.85, 0, (TV + TH) / 2, 0, () => {
    F.box(0, 0, 0, 2 * hx, 37, 2 * hz, hell, { skip: 'tb' });
    // die vier Eckpfeiler, unten kräftiger
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      F.box(sx * (hx - 1.05), 0, sz * (hz - 1.05), 3, 35.4, 3, hell, { skip: 'tb' });
      if (!lod) for (const y of [4, 10.2, 14.9, 21.4, 26.6]) F.box(sx * (hx - 1.05), y, sz * (hz - 1.05), 3.3, 0.24, 3.3, kante, { bottom: true });
      F.box(sx * (hx - 1.05), 35.4, sz * (hz - 1.05), 3.5, 1.7, 3.5, hell, { bottom: true });
      if (!lod) for (const y of [35.3, 36.95]) F.box(sx * (hx - 1.05), y, sz * (hz - 1.05), 3.7, 0.22, 3.7, kante, { bottom: true });
    }
    for (const [d, w] of [[hz, hx], [hx, hz]]) for (const s of [0, 1]) b.at(0, 0, 0, (d === hz ? 0 : Math.PI / 2) + s * Math.PI, () => b.at(0, 0, d, 0, () => {
      const innen = 2 * w - 5.1;
      // (rechts endet das mittlere Gesims beiderseits der unteren Rose, sonst liefe es quer über ihre Scheibe)
      const anRose = y => y === 14.9 && d === hx && !s;
      for (const y of lod ? [26.6] : [4, 10.2, 14.9, 21.4, 26.6]) for (const [x, l] of anRose(y) ? [[-innen / 2 + 0.6, 1.2], [innen / 2 - 0.6, 1.2]] : [[0, innen]]) leiste(b, x, y, l, 0.24, 0.2, kante);
      // unter der Brüstung ein Fries aus kleinen Bögen
      F.box(0, 35.4, 0.12, innen, 1.7, 0.36, hell, VORN);
      if (lod) return;
      const k = Math.round(innen / 0.85);
      for (let i = 0; i < k; i++) { const x = ((i + 0.5) / k - 0.5) * innen; F.extrude([[x - 0.32, 36.25], [x, 35.75], [x + 0.32, 36.25], [x, 36.75]], 0.28, 0.32, kante, FLACH); F.extrude(arch(x, 0.55, 33.9, 1.35, 3), 0.02, 0.04, kante, FLACH); }
    }));
    // nach vorn drei Schallöffnungen, zwei Fenster und links der Treppenturm mit grünem Pultdach
    b.at(0, 0, hz, 0, () => {
      schallbogen(b, [-1.75, 0, 1.75], 27.8, 1.2, 5.4, kante, true);
      for (const [y, h] of [[10.9, 2.9], [15.5, 3.6]]) { F.extrude(arch(0.7, 1.9, y - 0.3, h + 0.7, lod ? 3 : 6), 0.02, 0.05, kante, FLACH); G.extrude(arch(0.7, 1.1, y, h, lod ? 3 : 6), 0.06, 0.07, blei, FLACH); }
      F.box(-3.5, 0, 1.3, 3.4, 24, 2.6, hell, { skip: 'kb' });
      b.dach(() => F.extrude([[-5.3, 24], [-1.7, 24], [-1.7, 24.2], [-5.3, 24.2]], 1.4, 2.8, gruen, { caps: 'fb', bottom: true }));
      b.dach(() => F.quad([-5.3, 24.2, 2.8], [-1.7, 24.2, 2.8], [-1.7, 26.6, 0.1], [-5.3, 26.6, 0.1], gruen));
      for (const s of [-1, 1]) F.poly(outward([[2.6, 24.1], [0.1, 24.1], [0.1, 26.5]]).map(([z, y]) => [-3.5 + s * 1.72, y, z])[s > 0 ? 'slice' : 'reverse'](), hell);
      if (!lod) for (const y of [6.4, 12.4, 17.2, 21.8]) F.rect(-3.2, y, 2.63, 0.4, 1, FARBE.tief);
    });
    // zur Straße zwei Rosen übereinander und die beiden schweren Pfeiler
    b.at(hx, 0, 0, Math.PI / 2, () => {
      rose(b, 0, 29.9, 2.6, kante);
      rose(b, 0, 16.4, 2.5, kante);
      for (const s of [-1, 1]) {
        const x = s * (hz - 1.05);
        F.box(x, 0, 1.5, 2.6, 19.2, 2, hell, { skip: 'kb' });
        if (!lod) for (const y of [4, 10.2, 14.9]) F.box(x, y, 1.5, 2.84, 0.24, 2.24, kante, { skip: 'k', bottom: true });
        b.dach(() => F.quad([x - 1.4, 19.1, 2.62], [x + 1.4, 19.1, 2.62], [x + 1.4, 22.4, 0.5], [x - 1.4, 22.4, 0.5], zink));
        for (const q of [-1, 1]) F.poly((q > 0 ? [[x + 1.3, 19.1, 2.5], [x + 1.3, 19.1, 0.4], [x + 1.3, 22.35, 0.52], [x + 1.3, 19.27, 2.5]] : [[x - 1.3, 19.1, 0.4], [x - 1.3, 19.1, 2.5], [x - 1.3, 19.27, 2.5], [x - 1.3, 22.35, 0.52]]), hell);
      }
    });
    // Umgang aus Holz unter dem Dach
    F.box(0, 37, 0, 2 * hx - 0.5, 1.5, 2 * hz - 0.5, holz, { skip: 'tb' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.box(sx * (hx - 0.9), 37, sz * (hz - 0.9), 3, 1.5, 3, holz, { skip: 'tb' });
    const [ex, ez] = [hx + 0.7, hz + 0.7];
    F.box(0, 38.3, 0, 2 * ex, 0.24, 2 * ez, rand, { skip: 't', bottom: true });
    b.dach(() => {
      F.frust(0, 38.54, 0, 2 * ex, 2 * ez, 0.2, 0.2, 7.6, braun, { skip: 'b' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const [x, z] = [sx * (hx - 0.7), sz * (hz - 0.7)];
        F.box(x, 38.25, z, 4.4, 0.26, 4.4, rand, { bottom: true });
        F.frust(x, 38.5, z, 4.4, 4.4, 0.5, 0.5, 2.5, braun, { skip: 'b' });
      }
      if (!lod) for (const [z, r] of [[hz * 0.62, 0], [-hz * 0.62, Math.PI]]) b.at(0, 0, z, r, () => { F.box(0, 40.4, 0.3, 1, 1.3, 1.6, rand, { skip: 'kb' }); F.rect(0, 40.65, 1.12, 0.6, 0.85, blei); F.frust(0, 41.7, 0.3, 1.4, 2, 0.1, 1.2, 0.8, rand, { bottom: true }); });
    });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) knauf(b, sx * (hx - 0.7), 40.9, sz * (hz - 0.7), 2.2);
    knauf(b, 0, 46, 0, 2.6);
    if (lod) return;
    // die Wetterfahne in den Farben von Genf
    F.rod([0, 48, 0], [0, 50.6, 0], 0.07, eisen, { seg: 4, caps: true });
    F.box(0.75, 49.2, 0, 1.2, 0.85, 0.06, FARBE.punkt, { bottom: true });
    F.box(-0.6, 49.55, 0, 1.1, 0.1, 0.08, eisen, { bottom: true });
  });
}
/** Nordturm: grauer, mit Geländer, zurückgesetztem Obergeschoss, Fialen an den Ecken und einem steilen Dach mit hellen Punkten. */
function nordturm(b) {
  const { F, G, lod } = b;
  const { grau, graukante: kante, muster, punkt, blei } = FARBE;
  const [hx, hz] = [5.1, (TV - TH) / 2];
  b.at(-15.45, 0, (TV + TH) / 2, 0, () => {
    F.box(0, 0, 0, 2 * hx, 30, 2 * hz, grau, { skip: 'b' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const [x, z] = [sx * (hx - 0.7), sz * (hz - 0.7)];
      F.box(x, 0, z, 2.5, 17, 2.5, grau, { skip: 'tb' });
      F.box(x, 17, z, 2.2, 13.2, 2.2, grau, { skip: 'b' });
      if (!lod) for (const y of [5, 11, 17, 21.6, 26]) F.box(x, y, z, 2.75, 0.24, 2.75, kante, { bottom: true });
      // zwei Fialen auf jeder Ecke
      F.box(x, 30.2, z, 2.6, 0.9, 2.6, kante, { bottom: true });
      for (const [p, q] of lod ? [[0, 0]] : [[0.55, -0.55], [-0.55, 0.55], [0.6, 0.6]]) {
        F.box(x + p, 31.1, z + q, 0.75, 2.5, 0.75, kante, { skip: 'b' });
        F.frust(x + p, 33.6, z + q, 0.95, 0.95, 0.04, 0.04, 2.5, kante, { bottom: true });
      }
    }
    for (const [d, w] of [[hz, hx], [hx, hz]]) for (const s of [0, 1]) b.at(0, 0, 0, (d === hz ? 0 : Math.PI / 2) + s * Math.PI, () => b.at(0, 0, d, 0, () => {
      const innen = 2 * w - 3.6;
      for (const y of lod ? [21.6] : [5, 11, 17, 21.6]) leiste(b, 0, y, innen, 0.24, 0.2, kante);
      leiste(b, 0, 29.4, innen, 0.8, 0.45, kante);
      const n = d === hz ? 3 : 4;
      schallbogen(b, Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 1.75), 22.4, 1.2, 4.9, kante, false);
      // Geländer des Umgangs
      F.box(0, 31.35, 0.1, innen, 0.22, 0.3, kante, { bottom: true });
      if (lod) { F.rect(0, 30.2, 0.1, innen, 1.15, kante); return; }
      const k = Math.round(innen / 0.55);
      for (let i = 0; i < k; i++) F.box(((i + 0.5) / k - 0.5) * innen, 30.2, 0.1, 0.24, 1.15, 0.22, kante, { skip: 'tb' });
      F.extrude(arch(0, 2.6, 11.6, 4.9, 6), 0.02, 0.05, kante, FLACH);
      G.extrude(arch(0, 1.7, 12, 4.1, 6), 0.06, 0.07, blei, FLACH);
    }));
    b.at(-hx, 0, 0, -Math.PI / 2, () => rose(b, 0, 19.1, 1.9, kante));
    // das kleinere Obergeschoss und das Dach
    F.box(0, 30, 0, 2 * hx - 3.4, 4.3, 2 * hz - 3.4, grau, { skip: 'tb' });
    b.at(0, 0, hz - 1.7, 0, () => b.sides(2 * hx - 3.4, 2 * hz - 3.4, w => { schallbogen(b, lod ? [0] : [-1.6, 0, 1.6], 31.3, 0.85, 1.9, kante, false); leiste(b, 0, 33.9, w, 0.4, 0.3, kante); }));
    b.dach(() => {
      const [ex, ez] = [hx - 1.25, hz - 1.25];
      F.frust(0, 34.3, 0, 2 * ex, 2 * ez, 0.16, 0.16, 8.8, muster, { bottom: true });
      if (lod) return;
      // helle Ziegel als Punktmuster
      for (const [h, t, a] of [[ex, ez, 0], [ez, ex, Math.PI / 2], [ex, ez, Math.PI], [ez, ex, -Math.PI / 2]]) b.at(0, 0, 0, a, () => {
        const neig = Math.atan2(t, 8.8);
        for (let r = 0; r < 6; r++) { const q = (r + 0.6) / 7.5; const breit = h * (1 - q); const n = Math.max(1, Math.round(breit * 1.1)); for (let i = 0; i < n; i++) b.xf([((i + 0.5) / n - 0.5) * 2 * breit * 0.84, 34.3 + 8.8 * q, t * (1 - q) + 0.03], [-neig, 0, 0], 1, () => F.rect(0, 0, 0, 0.3, 0.34, punkt)); }
      });
    });
    knauf(b, 0, 43, 0, 2.6);
  });
}
/** Dachreiter aus grünem Kupfer: zwei offene Geschosse mit Fialen, darüber die schlanke Spitze mit Rippen und Kreuzblume. */
function dachreiter(b) {
  const { F, lod } = b;
  const { gruen, gruentief, gruenhell } = FARBE;
  b.at(-0.15, 0, -31, 0, () => {
    loft(F, [[eck(3.05), 23], [eck(3.05), 32.6]], gruen, { top: false });
    loft(F, [[eck(2.55), 32.6], [eck(2.55), 37]], gruen, { top: false });
    b.dach(() => {
      loft(F, [[eck(3.3), 32.3], [eck(3.3), 32.8]], gruenhell, { bottom: true });
      loft(F, [[eck(2.9), 36.8], [eck(2.9), 37.2]], gruenhell, { bottom: true });
    });
    const wand = r => r * Math.cos(ACHTEL);
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4, () => {
      for (const [r, y, h, w] of [[3.05, 27.6, 4.2, 0.75], [2.55, 33.2, 3.2, 0.62]]) for (const x of lod ? [0] : [-w * 0.72, w * 0.72]) F.extrude(arch(x, lod ? w * 2 : w, y, h, lod ? 2 : 4, true), wand(r) + 0.02, wand(r) + 0.04, gruentief, FLACH);
      if (!lod) { F.box(0, 27.1, wand(3.05), 2.16, 0.3, 0.3, gruenhell, VORN); F.extrude([[-0.95, 37.2], [0.95, 37.2], [0, 39.6]], wand(2.3), wand(2.3) + 0.12, gruenhell, { caps: 'fb' }); }
      b.at(0, 0, 0, ACHTEL, () => {
        if (!lod) F.box(0, 24, 3.15, 0.42, 9.6, 0.42, gruenhell, { skip: 'b' });
        b.dach(() => F.frust(0, 33.6, 3.15, 0.5, 0.5, 0.05, 0.05, 2.8, gruenhell, { skip: 'b' }));
        if (!lod) F.box(0, 33, 2.7, 0.36, 5.4, 0.36, gruenhell, { skip: 'b' });
        b.dach(() => F.frust(0, 38.4, 2.7, 0.44, 0.44, 0.04, 0.04, 2.8, gruenhell, { skip: 'b' }));
      });
    });
    b.dach(() => spire(F, eck(2.25), 37.2, 60.6, gruen));
    if (!lod) for (let i = 0; i < 8; i++) b.at(0, 0, 0, (i * Math.PI) / 4 + ACHTEL, () => F.rod([0, 37.4, 2.26], [0, 60, 0.1], 0.09, gruenhell, { seg: 3 }));
    F.ball(0, 60.7, 0, 0.42, gruen, { ws: 6, hs: 4 });
    if (!lod) for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => F.box(0, 61.4, 0.45, 0.34, 0.75, 0.62, gruentief, { bottom: true }));
    b.dach(() => F.frust(0, 60.9, 0, 0.3, 0.3, 0.04, 0.04, 4.6, gruen, { skip: 'b' }));
  });
}
/** Das Kirchenschiff zwischen Säulenhalle und Türmen, viel kürzer als in echt, und das linke Seitenschiff. */
function schiff(b) {
  const { F, G, lod } = b;
  const { schiff: stein, ziegel, kante, blei } = FARBE;
  const [x0, x1, hinten] = [-7.45, 6.15, -36.8];
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, 0, (ENDE - 30.4) / 2, l, 21.6, ENDE + 30.8, stein, { skip: 'fkb' }); // (endet im Querhaus: Bis nach hinten lag die Mauerkrone auf dessen Dach)
  b.dach(() => F.extrude([[x0 - 0.5, 21.5], [x1 + 0.5, 21.5], [m, 29.2]], hinten - 0.1, -9.6, ziegel, { caps: 'fb', bottom: true }));
  F.box(-10.4, 0, (ENDE + TV) / 2, 6, 9.6, ENDE - TV + 0.4, stein, { skip: 'fkrb' });
  b.dach(() => F.quad([-13.7, 9.5, TV], [-13.7, 9.5, ENDE], [-7.4, 13.2, ENDE], [-7.4, 13.2, TV], ziegel));
  b.dach(() => F.box(-13.55, 9.3, (ENDE + TV) / 2, 0.5, 0.3, ENDE - TV, kante, { bottom: true, skip: 'fk' }));
  // Querhaus zwischen den Türmen
  b.at(-0.15, 0, -31, Math.PI / 2, () => b.dach(() => F.extrude([[-6.2, 21.3], [6.2, 21.3], [0, 28.8]], -10.2, 10.2, ziegel, { caps: '', bottom: true })));
  F.box(-0.15, 0, -31, 21, 21.4, 11.6, stein, { skip: 'lrtb' });
  b.at(-13.4, 0, 0, -Math.PI / 2, () => { for (const x of [-17.1, -21.9]) { F.extrude(arch(x, 2, 3, 4.6, lod ? 3 : 6), 0.02, 0.05, kante, FLACH); G.extrude(arch(x, 1.2, 3.4, 3.8, lod ? 3 : 6), 0.06, 0.07, blei, FLACH); } });
  b.at(x0, 0, 0, -Math.PI / 2, () => { for (const x of [-17.1, -21.9]) schallbogen(b, [x - 1.1, x + 1.1], 15.2, 1, 3.6, kante, false); });
}

/** Säulenhalle, Kapelle, Schiff, Türme und Dachreiter der Kathedrale. */
export const kathedraleGenf = quader(bauwerk(22.6, 18.4, 32.8, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(HM, 0, 0, 0, () => saeulenhalle(b));
  kapelle(b);
  schiff(b);
  suedturm(b);
  nordturm(b);
  dachreiter(b);
})), FARBE.halle, FARBE.kapelle, FARBE.hell, FARBE.grau, FARBE.schiff, FARBE.putz);

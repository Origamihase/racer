// Vilnius, das Rathaus, wie man es hinter der Fontäne auf dem Rathausplatz sieht: sechs weiße Säulen auf der breiten Treppe, darüber Triglyphen, der flache
// Giebel mit dem Wappen, links und rechts die glatten Wände des Hauses. Quellen, Fotos und was vereinfacht ist, stehen in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, die Säulen stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { flag } from './haus-bau.js';
import { outward } from './wahrzeichen-formen.js';

const WAND = mix(mix(FASSADE.kiesel, FASSADE.creme, 0.4), FASSADE.duene, 0.2);
const SOCKEL = mix(STEIN.schiefer, STEIN.granit, 0.3);
const FARBE = {
  wand: WAND, fuge: mix(WAND, STEIN.bruch, 0.34), fries: mix(WAND, FASSADE.kalk, 0.3), weiss: mix(FASSADE.weiss, FASSADE.kiesel, 0.22), saeule: mix(FASSADE.weiss, FASSADE.creme, 0.35), relief: mix(FASSADE.kiesel, FASSADE.weiss, 0.35),
  sockel: SOCKEL, stufe: mix(STEIN.granit, STEIN.bruch, 0.3), boden: mix(STEIN.granit, FASSADE.kiesel, 0.25), dunkel: mix(HOLZ.schwarz, P.ink, 0.45),
  dach: mix(mix(DECKE.schindel, DECKE.zinn, 0.3), LACK.weinrot, 0.14), rand: mix(DECKE.pech, HOLZ.schwarz, 0.7), zink: mix(DECKE.zinn, DECKE.blech, 0.55),
  tuer: mix(HOLZ.schwarz, HOLZ.dunkel, 0.3), glas: mix(P.glass, P.glassDark, 0.45), tuerglas: mix(P.glassDark, FASSADE.anthrazit, 0.6), rahmen: mix(FASSADE.weiss, FASSADE.creme, 0.6), tafel: mix(LACK.graphit, P.ink, 0.45),
  rot: mix(LACK.weinrot, LACK.geranie, 0.18), gelb: mix(LACK.ocker, LACK.sonne, 0.4),
};
const S = 1.04;
// Haus: halbe Breite, vordere und hintere Wand. Halle: Säulen im Maß der Triglyphen (1,7 m), außen je drei, in der Mitte vier
const [HB, ZW, ZH] = [20.1, -3.7, -17.9];
const SAEULEN = [-13.6, -8.5, -3.4, 3.4, 8.5, 13.6];
const M = 1.7;
const [BODEN, KOPF] = [1.75, 12.6]; // Boden der Halle und Oberkante der Säulen
const [GB, ZG] = [14.25, 0.65]; // Gebälk der Halle: halbe Breite und Vorderkante
const [FRIES, PLATTE, TRAUFE] = [13.4, 15.18, 15.8]; // Unterkante des Frieses, Unterkante der Hängeplatte, Traufe
const [GX, NEIGUNG] = [15.2, 0.278]; // Giebel: halbe Breite an der Traufe und Neigung
const FIRST = TRAUFE + GX * NEIGUNG;
const AUSSEN = 1; // so weit steht das Gesims vor

// ---- Fenster und Türen ---------------------------------------------------------------------------------------------------------------
/** Verdachung: glattes Feld, darüber ein kleines Gesims mit dunklem Blech. */
function verdachung(b, x, y, w) {
  const { F } = b;
  const { weiss, dunkel } = FARBE;
  F.box(x, y, 0.13, w - 0.3, 0.2, 0.26, weiss, { skip: 'kt', bottom: true });
  F.box(x, y + 0.2, 0.2, w, 0.22, 0.4, weiss, { skip: 'kt', bottom: true });
  b.dach(() => F.box(x, y + 0.42, 0.22, w + 0.08, 0.05, 0.44, dunkel, { skip: 'k', bottom: true }));
}
/** Fenster in weißem Rahmen, 1,5 m breit: zwei Flügel mit je vier Scheiben; o.gitter: dunkles Gitter davor. */
function scheiben(b, x, y, h, o = {}) {
  const { F, G, lod } = b;
  const { rahmen, glas, dunkel } = FARBE;
  F.rect(x, y, 0.03, 1.5, h, rahmen);
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) {
    G.rect(x + s * 0.36, y + 0.1, 0.045, 0.58, h - 0.2, glas, { licht });
    if (!lod && !o.gitter) for (const q of [0.25, 0.5, 0.75]) F.rect(x + s * 0.36, y + h * q - 0.03, 0.06, 0.58, 0.06, rahmen);
  }
  if (!o.gitter || lod) return;
  for (const q of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) F.rect(x + q, y, 0.09, 0.045, h, dunkel);
  for (const q of [0.12, 0.38, 0.64, 0.9]) F.rect(x, y + h * q, 0.1, 1.46, 0.045, dunkel);
}
/** Weißes Gewände um eine Öffnung von 1,5 oder mehr Metern. */
function gewaende(b, x, [y0, y1], w, dick) {
  const { F } = b;
  for (const s of [-1, 1]) F.box(x + s * (w / 2 + dick / 2), y0, 0.06, dick, y1 - y0 + dick, 0.12, FARBE.weiss, { skip: 'kb', bottom: true });
  F.box(x, y1, 0.06, w, dick, 0.12, FARBE.weiss, { skip: 'klr', bottom: true });
}
/** Hohes Fenster im Obergeschoss mit Verdachung und Bank auf zwei Kragsteinen. */
function oberfenster(b, x) {
  const { F, lod } = b;
  const { weiss } = FARBE;
  scheiben(b, x, 8.2, 3);
  gewaende(b, x, [8.2, 11.2], 1.5, 0.36);
  verdachung(b, x, 11.72, 2.8);
  F.box(x, 7.92, 0.17, 2.6, 0.24, 0.34, weiss, { skip: 'k', bottom: true });
  if (!lod) for (const s of [-1, 1]) F.box(x + s * 0.98, 7.45, 0.1, 0.26, 0.47, 0.2, weiss, { skip: 'kt', bottom: true });
}
/** Vergittertes Fenster im Erdgeschoss der Seiten, das Gewände reicht bis zum Sockel. */
function unterfenster(b, x) {
  const { F } = b;
  scheiben(b, x, 3, 2.45, { gitter: true });
  gewaende(b, x, [1.8, 5.45], 1.5, 0.34);
  F.rect(x, 1.8, 0.02, 1.5, 1.05, FARBE.weiss);
  F.box(x, 2.82, 0.1, 1.5, 0.16, 0.2, FARBE.weiss, { skip: 'klr', bottom: true });
  verdachung(b, x, 6.12, 2.75);
}
/** Tür in die Halle: zwei dunkle Flügel mit Scheiben. */
function tuer(b, x, dick) {
  const { F, G, lod } = b;
  const { tuer: holz, tuerglas } = FARBE;
  F.rect(x, BODEN + 0.02, 0.03, 1.8, 3.72, holz);
  for (const s of [-1, 1]) {
    const licht = b.brennt(x, 3);
    if (lod) G.rect(x + s * 0.43, 2.6, 0.045, 0.56, 2.7, tuerglas, { licht });
    else for (const y of [2.62, 3.32, 4.02, 4.72]) G.rect(x + s * 0.43, y, 0.045, 0.56, 0.56, tuerglas, { licht });
  }
  gewaende(b, x, [BODEN + 0.02, 5.49], 1.8, dick);
  verdachung(b, x, 6.12, 2.9);
}

// ---- Die Halle mit den Säulen -----------------------------------------------------------------------------------------------------------
/** Säule: Platte, runder Wulst, glatter Schaft, Hals mit Ring und Rosetten, Wulst und Deckplatte. */
function saeule(b, x) {
  const { F, lod } = b;
  const { saeule: farbe, weiss, stufe } = FARBE;
  const seg = lod ? 10 : 18;
  F.box(x, BODEN, 0, 2, 0.2, 2, stufe, { skip: 'b' });
  const h = KOPF - BODEN;
  F.lathe(x, BODEN, 0, [[0.9, 0.2], [0.98, 0.28], [0.98, 0.4], [0.86, 0.5], [0.82, 0.62], [0.81, 3.6], [0.76, 6.6], [0.67, h - 0.98], [0.73, h - 0.95], [0.73, h - 0.87], [0.67, h - 0.84], [0.67, h - 0.56], [0.86, h - 0.3]], farbe, { seg, top: false });
  F.box(x, KOPF - 0.3, 0, 1.76, 0.3, 1.76, weiss, { skip: 't', bottom: true });
  if (lod) return;
  for (const [sx, sz] of [[0, 1], [1, 0], [-1, 0]]) F.ball(x + sx * 0.68, KOPF - 0.7, sz * 0.68, 0.09, farbe, { ws: 5, hs: 3 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.box(x + sx * 0.72, KOPF - 0.5, sz * 0.72, 0.2, 0.2, 0.2, weiss, { skip: 't', bottom: true });
}
/** Drei Stäbe mit Kopfleiste im Fries, darunter die Tropfen. */
function triglyphe(b, x) {
  const { F, lod } = b;
  const { weiss } = FARBE;
  const h = 1.35;
  if (lod) { F.rect(x, FRIES + 0.02, 0.03, 0.6, h - 0.04, weiss); return; }
  for (const q of [-0.22, 0, 0.22]) F.box(x + q, FRIES, 0.04, 0.13, h - 0.12, 0.08, weiss, { skip: 'kbt' });
  F.box(x, FRIES + h - 0.13, 0.05, 0.66, 0.12, 0.1, weiss, { skip: 'k', bottom: true });
  F.box(x, FRIES - 0.24, 0.1, 0.62, 0.12, 0.08, weiss, { skip: 'kt', bottom: true });
}
/** Dielenkopf unter der Hängeplatte: ein flacher weißer Klotz. */
const klotz = (b, x) => b.F.box(x, PLATTE - 0.2, 0.32, 0.62, 0.2, 0.56, FARBE.weiss, { skip: 'kt', bottom: true });

/** Balken, Fries und Gesims rund um die Halle. */
function gebaelk(b) {
  const { F, lod } = b;
  const { weiss, fries, fuge, dunkel } = FARBE;
  const tief = ZG - ZW;
  // der Balken liegt vorn und an den Seiten auf den Säulen, dazwischen sieht man die Decke der Halle
  F.box(0, KOPF, 0, 2 * GB, 0.7, 2 * ZG, weiss, { skip: 't', bottom: true });
  for (const s of [-1, 1]) F.box(s * (GB - ZG), KOPF, (ZW - ZG) / 2, 2 * ZG, 0.7, -ZW - ZG, weiss, { skip: 'fkt', bottom: true });
  F.quad([-GB + 1.3, KOPF + 0.4, ZW], [GB - 1.3, KOPF + 0.4, ZW], [GB - 1.3, KOPF + 0.4, -ZG], [-GB + 1.3, KOPF + 0.4, -ZG], mix(weiss, fries, 0.6));
  F.box(0, KOPF + 0.7, ZW + tief / 2 + 0.05, 2 * GB + 0.16, 0.1, tief + 0.08, weiss, { skip: 'k', bottom: true });
  F.box(0, FRIES, ZW + tief / 2 - 0.03, 2 * GB - 0.1, 1.4, tief - 0.05, fries, { skip: 'kbt' });
  if (!lod) {
    // Felder mit Blüten unter dem Balken, je drei zwischen zwei Säulen, an den Seiten zwei
    for (let i = 0; i < 5; i++) for (const q of [-1, 0, 1]) { const [x, w] = [(SAEULEN[i] + SAEULEN[i + 1]) / 2, SAEULEN[i + 1] - SAEULEN[i]]; bluete(b, x + q * w * 0.21, 0); }
    for (const s of [-1, 1]) for (const z of [-1.5, -2.6]) bluete(b, s * SAEULEN[5], z);
  }
  const an = fn => {
    b.at(0, 0, ZG - 0.05, 0, () => { for (let i = -8; i <= 8; i++) fn(i * M); });
    for (const s of [-1, 1]) b.at(s * (GB - 0.05), 0, 0, (s * Math.PI) / 2, () => { for (const i of [0, 1, 2]) fn(s * i * M); });
  };
  an(x => triglyphe(b, x));
  an(x => klotz(b, x));
  F.box(0, PLATTE - 0.38, ZW + tief / 2 + 0.06, 2 * GB + 0.24, 0.2, tief + 0.12, weiss, { skip: 'kt', bottom: true });
  F.box(0, PLATTE, ZW + (tief + 0.8) / 2, 2 * GB + 1.6, 0.28, tief + 0.8, weiss, { skip: 'kt', bottom: true });
  b.dach(() => F.box(0, PLATTE + 0.28, ZW + (tief + 0.8) / 2, 2 * GB + 1.64, 0.04, tief + 0.84, dunkel, { skip: 'k', bottom: true }));
  // die Rinnleiste läuft an den Seiten weiter bis zum Haus
  for (const s of [-1, 1]) F.box(s * (GX - 0.35), PLATTE + 0.32, ZW + (tief + 0.92) / 2, 0.7, TRAUFE - PLATTE - 0.32, tief + 0.92, weiss, { skip: 'fkt', bottom: true });
  if (!lod) F.box(0, KOPF + 0.34, ZG + 0.02, 2 * GB + 0.04, 0.03, 0.05, fuge, { skip: 'k', bottom: true });
}
/** Quadratisches Feld mit Blüte an der Unterseite des Balkens. */
function bluete(b, x, z) {
  const { F } = b;
  F.quad([x - 0.3, KOPF - 0.01, z - 0.3], [x + 0.3, KOPF - 0.01, z - 0.3], [x + 0.3, KOPF - 0.01, z + 0.3], [x - 0.3, KOPF - 0.01, z + 0.3], mix(FARBE.fries, STEIN.bruch, 0.6));
  b.at(x, KOPF - 0.02, z, 0, () => b.xf([0, 0, 0], [Math.PI / 2, 0, 0], 1, () => F.disc(0, 0, 0, 0.21, FARBE.relief, { seg: 7 })));
}
/** Winkel des Giebels: die Fläche zwischen oben und unten unter der Dachlinie, unten auf der Hängeplatte abgeschnitten. */
function winkel(b, oben, unten, [z0, z1], farbe) {
  const y0 = PLATTE + 0.32;
  const an = t => Math.min(GX, (FIRST - t - y0) / NEIGUNG);
  const hoch = (t, x) => FIRST - t - NEIGUNG * x;
  const [xa, xi] = [an(oben), an(unten)];
  const rechts = [[xi, y0], [xa, y0], ...(hoch(oben, xa) > y0 + 0.01 ? [[xa, hoch(oben, xa)]] : [])];
  const form = [[0, FIRST - unten], ...rechts, [0, FIRST - oben]];
  b.F.extrude(outward(form), z0, z1, farbe, { caps: 'f' });
  b.F.extrude(outward(form.map(([x, y]) => [-x, y])), z0, z1, farbe, { caps: 'f' });
}
/** Der Giebel: Rinnleiste, Hängeplatte und Klötze laufen schräg hinauf, in der Mitte das Wappen. */
function giebel(b) {
  const { F, lod } = b;
  const { weiss, fries } = FARBE;
  const y0 = PLATTE + 0.32;
  const grund = ZG - 0.12;
  const x = (FIRST - 1.3 - y0) / NEIGUNG;
  F.tri([-x, y0 - 0.02, grund], [x, y0 - 0.02, grund], [0, FIRST - 1.3, grund], fries);
  winkel(b, 0.05, 0.32, [grund - 0.4, ZG + 0.95], weiss);
  winkel(b, 0.3, 0.52, [grund - 0.38, ZG + 0.86], weiss);
  winkel(b, 0.52, 0.8, [grund - 0.36, ZG + 0.78], weiss);
  winkel(b, 1.02, 1.32, [grund - 0.34, ZG + 0.05], weiss);
  for (let i = -7; i <= 7; i++) {
    const m = Math.abs(i) * M;
    const [a, e] = [m - 0.31, m + 0.31].map(q => FIRST - 0.79 - NEIGUNG * Math.abs(q));
    if (e - 0.24 < y0) continue;
    const s = i < 0 ? -1 : 1;
    const form = i ? [[s * (m - 0.31), a - 0.24], [s * (m + 0.31), e - 0.24], [s * (m + 0.31), e], [s * (m - 0.31), a]] : [[-0.31, e - 0.24], [0, FIRST - 1.03], [0.31, e - 0.24], [0.31, e], [-0.31, e]];
    F.extrude(outward(form), grund, ZG + 0.55, weiss, { caps: 'f' });
  }
  b.at(0, 16.15, grund, 0, () => wappen(b, lod));
}
/** Das Wappen: Christophorus mit dem Kind auf der Schulter und dem Stab, durch das Wasser. */
function wappen(b, lod) {
  const { F } = b;
  const { relief, weiss, fuge } = FARBE;
  const schild = q => outward([[-0.88 * q, 1.02 + 0.98 * q], [-0.88 * q, 0.75], [-0.72 * q, 0.6 - 0.32 * q], [-0.4 * q, 0.5 - 0.44 * q], [0, 0.46 - 0.46 * q], [0.4 * q, 0.5 - 0.44 * q], [0.72 * q, 0.6 - 0.32 * q], [0.88 * q, 0.75], [0.88 * q, 1.02 + 0.98 * q]]);
  F.extrude(schild(1), 0, 0.14, weiss, { caps: 'f' });
  F.poly(schild(0.88).map(([x, y]) => [x, y, 0.15]), mix(relief, fuge, 0.5));
  if (lod) return;
  F.rod([-0.52, 0.3, 0.2], [-0.42, 1.78, 0.2], 0.04, relief, { seg: 5 });
  for (const [y, w] of [[1.62, 0.36], [1.42, 0.26]]) F.box(-0.43, y, 0.2, w, 0.06, 0.06, relief, { bottom: true });
  F.extrude(outward([[-0.24, 0.36], [0, 0.36], [0.04, 0.62], [0.12, 0.36], [0.36, 0.36], [0.3, 0.95], [0.2, 1.24], [-0.2, 1.24], [-0.3, 0.86]]), 0.15, 0.24, relief, { caps: 'f' });
  F.rod([-0.14, 1.12, 0.22], [-0.46, 1.02, 0.22], 0.06, relief, { seg: 5 });
  F.ball(-0.02, 1.38, 0.2, 0.13, relief, { ws: 6, hs: 4 });
  F.ball(0.28, 1.44, 0.2, 0.16, relief, { ws: 6, hs: 4 });
  F.ball(0.28, 1.68, 0.2, 0.1, relief, { ws: 6, hs: 4 });
  for (const s of [-1, 1]) F.ball(s * 0.32, 0.3, 0.15, 0.2, relief, { ws: 6, hs: 3 });
}

// ---- Das Haus -------------------------------------------------------------------------------------------------------------------------
/** Fugen der großen Putzquader auf einer Wand von x0 bis x1: Lagen von 0,95 m, Stöße versetzt. */
function fugen(b, [x0, x1], stoss) {
  if (b.lod) return;
  const { F } = b;
  const lagen = 11;
  const h = (KOPF - 1.75) / lagen;
  for (let i = 0; i < lagen; i++) {
    const y = 1.75 + i * h;
    if (i) F.rect((x0 + x1) / 2, y - 0.02, 0.012, x1 - x0, 0.04, FARBE.fuge);
    for (let x = x0 + (i % 2 ? stoss / 2 : stoss); x < x1 - 0.3; x += stoss) F.rect(x, y, 0.012, 0.04, h, FARBE.fuge);
  }
}
function hausblock(b) {
  const { F, lod } = b;
  const { wand, weiss, fries, sockel, tafel } = FARBE;
  const tief = ZW - ZH;
  const zm = (ZW + ZH) / 2;
  F.box(0, 0, zm, 2 * HB + 0.5, 1.72, tief + 0.5, sockel, { skip: 'b' });
  F.box(0, 1.7, zm, 2 * HB, KOPF - 1.7, tief, wand, { skip: 'bt' });
  const lage = (y, h, vor, farbe) => F.box(0, y, zm + vor / 2, 2 * (HB + vor), h, tief + vor, farbe, { skip: 'kt', bottom: true });
  lage(KOPF, 0.34, 0.04, wand);
  lage(KOPF + 0.34, 0.36, 0.08, wand);
  lage(KOPF + 0.7, 0.12, 0.16, weiss);
  F.box(0, FRIES + 0.02, zm, 2 * HB - 0.02, 1.4, tief - 0.02, fries, { skip: 'bt' });
  lage(PLATTE - 0.38, 0.2, 0.14, weiss);
  lage(PLATTE, 0.28, 0.8, weiss);
  lage(PLATTE + 0.28, 0.17, 0.86, weiss);
  lage(PLATTE + 0.45, 0.17, 0.98, weiss);
  // Vorn sieht man links und rechts der Halle je ein Stück Wand
  b.at(0, 0, ZW, 0, () => {
    for (const s of [-1, 1]) {
      fugen(b, s > 0 ? [14.3, HB] : [-HB, -14.3], 2.1);
      for (const x of [16.15, 17.85, 19.55]) klotz(b, s * x);
      // Wandpfeiler hinter der äußeren Säule
      F.box(s * 13.6, BODEN, 0.18, 1.5, 0.45, 0.36, weiss, { skip: 'kb' });
      F.box(s * 13.6, BODEN + 0.45, 0.16, 1.3, KOPF - BODEN - 1.35, 0.32, weiss, { skip: 'kbt' });
      F.box(s * 13.6, KOPF - 0.9, 0.2, 1.46, 0.12, 0.4, weiss, { skip: 'k', bottom: true });
      F.box(s * 13.6, KOPF - 0.78, 0.16, 1.3, 0.4, 0.32, weiss, { skip: 'kbt' });
      F.box(s * 13.6, KOPF - 0.4, 0.23, 1.6, 0.4, 0.46, weiss, { skip: 'kt', bottom: true });
    }
    fugen(b, [-12.9, 12.9], 2.15);
    for (const x of [-11.45, -6.15, 0, 6.15, 11.45]) { oberfenster(b, x); tuer(b, x, x ? 0.32 : 0.45); }
    // das kleine Stadtwappen über der mittleren Tür
    F.extrude(outward([[-0.3, 7.5], [0.3, 7.5], [0.3, 7.08], [0.16, 6.88], [0, 6.8], [-0.16, 6.88], [-0.3, 7.08]]), 0.01, 0.08, FARBE.rot, { caps: 'f' });
    if (!lod) { F.box(0, 6.96, 0.1, 0.12, 0.38, 0.04, weiss, { skip: 'k', bottom: true }); F.box(0, 7.2, 0.1, 0.32, 0.08, 0.05, weiss, { skip: 'k', bottom: true }); }
    // rechts drei dunkle Tafeln
    for (const [y, h] of [[3.8, 1.05], [3.15, 0.45], [2.5, 0.45]]) F.box(18.1, y, 0.05, 2.35, h, 0.1, tafel, { skip: 'k', bottom: true });
  });
  for (const s of [-1, 1]) b.at(s * HB, 0, zm, (s * Math.PI) / 2, () => {
    // von der Straße aus gesehen: Die vordere Ecke liegt rechts an der linken und links an der rechten Wand
    fugen(b, [-tief / 2, tief / 2], 2.03);
    for (let i = 0; i < 8; i++) klotz(b, s * (-tief / 2 + 0.65 + i * M));
    for (const q of [3, 6.55, 10.1]) { oberfenster(b, s * (-tief / 2 + q)); unterfenster(b, s * (-tief / 2 + q)); }
    fallrohr(b, s * (-tief / 2 + 8.35));
  });
  for (const s of [-1, 1]) b.at(s * 14.72, 0, ZW, 0, () => fallrohr(b, 0));
}
/** Fallrohr: von der Traufe schräg an die Wand, dann hinunter. */
function fallrohr(b, x) {
  const { F } = b;
  const { zink } = FARBE;
  F.box(x, 1.72, 0.2, 0.15, 11.6, 0.15, zink, { skip: 'kb' });
  F.rod([x, 13.3, 0.2], [x, 15.1, 0.92], 0.075, zink, { seg: b.lod ? 4 : 6 });
}
/** Treppe zwischen zwei Blöcken aus Granit, darauf der Boden der Halle. */
function treppe(b) {
  const { F } = b;
  const { stufe, sockel, boden } = FARBE;
  const VORN = 2.45;
  const innen = 12.5;
  F.box(0, 0, (ZW + 0.95) / 2, 2 * 14.8, BODEN - 0.02, 0.95 - ZW, sockel, { skip: 'kbt' });
  F.quad([-14.8, BODEN - 0.02, 0.95], [14.8, BODEN - 0.02, 0.95], [14.8, BODEN - 0.02, ZW], [-14.8, BODEN - 0.02, ZW], boden);
  for (const s of [-1, 1]) F.box(s * (14.82 + innen) / 2, 0, (VORN + 0.9) / 2, 14.82 - innen, BODEN - 0.01, VORN - 0.9, sockel, { skip: 'kb' });
  const n = 6;
  for (let i = 0; i < n; i++) {
    const [y, z] = [(i * (BODEN - 0.02)) / (n + 1), VORN - 0.2 - i * 0.215];
    F.box(0, y, (z + 0.94) / 2, 2 * innen, (BODEN - 0.02) / (n + 1), z - 0.94, i % 2 ? stufe : mix(stufe, FARBE.boden, 0.5), { skip: 'klrb' });
  }
}
/** Das flache Dach aus braunem Blech: vorn der First der Halle, dahinter das Walmdach des Hauses. */
function dach(b) {
  const { F, lod } = b;
  const { dach: blech, rand, weiss, dunkel, rot, gelb } = FARBE;
  const [ax, vorn, hinten] = [HB + AUSSEN + 0.02, ZW + AUSSEN + 0.02, ZH - 0.1];
  const [oben, first, halb] = [TRAUFE + 0.1, FIRST + 0.1, 6.6];
  const zf = -14.2;
  const zv = ZG + 1.02;
  b.dach(() => {
    F.box(0, TRAUFE - 0.01, (vorn + hinten) / 2, 2 * ax, 0.14, vorn - hinten, rand, { bottom: true });
    F.quad([-ax + 0.1, oben, vorn - 0.1], [ax - 0.1, oben, vorn - 0.1], [halb, first, zf], [-halb, first, zf], blech);
    F.quad([ax - 0.1, oben, hinten + 0.1], [-ax + 0.1, oben, hinten + 0.1], [-halb, first, zf], [halb, first, zf], blech);
    for (const s of [-1, 1]) {
      const d = [[s * (ax - 0.1), oben, vorn - 0.1], [s * (ax - 0.1), oben, hinten + 0.1], [s * halb, first, zf]];
      F.poly(s > 0 ? d : d.reverse(), blech);
      // die Halle: First bis ins Hausdach, an der Kante ein dunkler Streifen
      const p = [[s * (GX + 0.02), oben - 0.01, zv - 0.02], [s * (GX + 0.02), oben - 0.01, vorn - 0.12], [0, first + 0.02, zf], [0, first + 0.02, zv - 0.02]];
      F.poly(s > 0 ? p : p.reverse(), blech);
      F.extrude(outward([[0, FIRST - 0.06], [s * (GX + 0.04), TRAUFE - 0.06], [s * (GX + 0.04), TRAUFE + 0.12], [0, FIRST + 0.13]]), zv - 0.1, zv, rand, { caps: 'fb' });
      F.box(s * (GX + 0.01), TRAUFE - 0.02, (zv - 0.1 + vorn) / 2, 0.08, 0.14, zv - 0.1 - vorn, rand, { skip: 'fk', bottom: true });
    }
  });
  for (const [x, z] of [[-4.6, -12.6], [4.9, -12.9]]) {
    F.box(x, 18.6, z, 1.5, 2.3, 0.9, weiss, { skip: 'bt' });
    b.dach(() => F.box(x, 20.9, z, 1.7, 0.16, 1.1, dunkel, { bottom: true }));
  }
  flag(b, 0, FIRST, -1.6, 5, lod ? [rot, gelb, rot] : [rot, rot, gelb, rot, rot], 1.9);
}

export const rathausVilnius = quader(bauwerk(44.2, 18.4, 26.4, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  hausblock(b);
  treppe(b);
  for (const x of SAEULEN) saeule(b, x);
  gebaelk(b);
  giebel(b);
  dach(b);
})), SOCKEL);

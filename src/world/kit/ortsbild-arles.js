// Arles, die Place de la République, wie man sie hinter dem Obelisken sieht: links das Rathaus von 1676 mit seiner Balustrade voller Vasen
// und dem Uhrturm dahinter, rechts die Kirche Saint-Trophime mit ihrem romanischen Portal und ein Stück vom Palast der Erzbischöfe.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Vorderwand des Rathauses steht bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch, clock, dome } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { figur } from './ortsbild-muenster.js';
import { strebe } from './ortsbild-fritzlar.js';
import { beidseits, flach, oval } from './ortsbild-landsberg.js';
import { bruestung } from './ortsbild-graz.js';

const FARBE = {
  stein: mix(STEIN.hellsand, FASSADE.creme, 0.3), hell: mix(STEIN.hellsand, FASSADE.weiss, 0.72), fuge: mix(STEIN.gelbsand, STEIN.bruch, 0.55), relief: mix(STEIN.hellsand, STEIN.sandstein, 0.35), schatten: mix(STEIN.gelbsand, STEIN.bruch, 0.4), turm: mix(FASSADE.travertin, FASSADE.creme, 0.5), kuppel: mix(FASSADE.travertin, STEIN.bruch, 0.2),
  kirche: mix(FASSADE.kiesel, FASSADE.creme, 0.5), portal: mix(STEIN.sandstein, FASSADE.travertin, 0.55), tiefer: mix(STEIN.sandstein, STEIN.bruch, 0.55), figur: mix(FASSADE.creme, STEIN.hellsand, 0.3), kante: mix(FASSADE.kiesel, FASSADE.kalk, 0.5), saeule: mix(FASSADE.blech, LACK.kornblume, 0.3), stufe: mix(FASSADE.kalk, FASSADE.beton, 0.25), platte: mix(FASSADE.beton, FASSADE.kalk, 0.4),
  putz: mix(FASSADE.weiss, FASSADE.kiesel, 0.45), rahmen: mix(STEIN.hellsand, FASSADE.duene, 0.5), grob: mix(FASSADE.kalk, STEIN.bruch, 0.35), haus: mix(PUTZ.hell[3], FASSADE.kiesel, 0.4), laden: mix(FASSADE.alu, FASSADE.weiss, 0.35),
  tuer: mix(LACK.weinrot, HOLZ.braun, 0.45), glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), holz: mix(FASSADE.alu, FASSADE.weiss, 0.45), tief: mix(DUNKEL, HOLZ.schwarz, 0.35), eisen: mix(P.darkMetal, P.ink, 0.5), bronze: mix(DECKE.kupfer, LACK.salbei, 0.35),
  ziegel: mix(DECKE.moench, DECKE.terra, 0.5), blau: mix(LACK.kornblume, P.ink, 0.35), rot: LACK.geranie, gelb: LACK.sonne, weiss: FASSADE.weiss,
};
const FLACH = { caps: 'f', sides: false };

// ==== Das Rathaus ==========================================================================================================================
const RATHAUS = -11.9; // Mitte
const [W, D] = [15.95, 16.6]; // halbe Breite und Tiefe
const [GURT, FUSS, KOPF, SIMS, DREI, KRANZ, RAND] = [7.15, 8.35, 14.2, 15.7, 16.05, 19.2, 19.8]; // Höhen von unten nach oben
const ACHSEN = [5.8, 11.9]; // die Fenster rechts und links der Mitte
const PAARE = [[8.3, 9.55], [14.3, 15.45]]; // die Pfeiler dazwischen, immer zu zweit
const SAEULEN = [2.15, 3.5];
const VOR = 0.5; // so weit steht der Mittelbau unter den Säulen vor

/** Der Grundriss, ringsum um e eingerückt. */
const grund = e => [[-W + e, -D + e], [W - e, -D + e], [W - e, -e], [-W + e, -e]];
/** Ein Band rund um das ganze Haus. */
const rundum = (b, y0, y1, vor, farbe) => loft(b.F, [[grund(0.08), y0], [grund(-vor), y0], [grund(-vor), y1], [grund(0.08), y1]], farbe, { top: false });
/** Strich von einem Punkt zum anderen, d breit, seine Fläche liegt bei z. */
function strich(b, [x0, y0], [x1, y1], d, z, farbe) {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [p, q] = [((y1 - y0) / l) * (d / 2), ((x1 - x0) / l) * (d / 2)];
  b.F.extrude(outward([[x0 - p, y0 + q], [x1 - p, y1 + q], [x1 + p, y1 - q], [x0 + p, y0 - q]]), z - 0.012, z, farbe, FLACH);
}
/** Waagrechte Fugen im Erdgeschoss, bei z. */
function fugen(b, x, w, z) {
  if (b.lod) return;
  for (let y = 1.45; y < 6.8; y += 0.54) b.F.rect(x, y, z, w, 0.05, FARBE.fuge);
}
/** Fenster mit Sprossen: zwei Flügel, oben ein Querholz. t: Teilungen in der Höhe. */
function scheiben(b, x, y, w, h, t) {
  const { F, G, lod } = b;
  F.rect(x, y, 0.03, w, h, FARBE.holz);
  const licht = b.brennt(x, y);
  const v = (w - 0.3) / 2;
  if (lod) { for (const s of [-1, 1]) G.rect(x + s * (v / 2 + 0.05), y + 0.1, 0.045, v, h - 0.2, FARBE.glas, { licht }); return; }
  const g = (h - 0.1) / t;
  for (const s of [-1, 1]) for (let i = 0; i < t; i++) {
    G.rect(x + s * (v / 2 + 0.05), y + 0.1 + i * g, 0.045, v, g - 0.1, FARBE.glas, { licht });
    if (!i) F.rect(x + s * (v / 2 + 0.05), y + 0.1, 0.056, 0.035, h - 0.2, FARBE.holz);
    F.rect(x + s * (v / 2 + 0.05), y + 0.07 + (i + 0.5) * g, 0.057, v, 0.035, FARBE.holz);
  }
}
/** Fenster im Erdgeschoss: runder Bogen mit Gitter, die Fugen laufen strahlenförmig darauf zu. */
function bogenfenster(b, x) {
  const { F, G, lod } = b;
  const { stein, fuge, eisen, glas, hell, holz } = FARBE;
  const n = lod ? 6 : 12;
  b.at(x, 0, 0, 0, () => {
    F.extrude(arch(0, 2.8, 1, 4.25, n), 0, 0.07, stein, { caps: 'f', holes: [arch(0, 2.06, 1.1, 3.72, n)] });
    F.extrude(arch(0, 2.06, 1.1, 3.72, n), 0, 0.02, holz, FLACH);
    for (const s of [-1, 1]) G.extrude(outward([[0.06, 1.2], [0.94, 1.2], [0.94, 3.8], [0.8, 4.26], [0.5, 4.58], [0.06, 4.7]].map(([p, q]) => [s * p, q])), 0.02, 0.035, glas, { ...FLACH, licht: b.brennt(x, 1) });
    F.box(0, 0.98, 0.1, 2.5, 0.14, 0.2, hell, { skip: 'k', bottom: true });
    if (lod) return;
    for (let i = 0; i < 7; i++) F.box((i - 3) * 0.32, 1.2, 0.12, 0.04, i % 6 ? 3.3 : 2.75, 0.04, eisen, { skip: 'kb' });
    for (const y of [1.55, 2.55, 3.55]) F.box(0, y, 0.12, 2.02, 0.045, 0.045, eisen, { skip: 'k' });
    F.rect(0, 2.95, 0.05, 1.9, 0.09, holz);
    for (const a of [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2]) strich(b, [Math.sin(a) * 1.42, 3.85 + Math.cos(a) * 1.42], [Math.sin(a) * 2.35, 3.85 + Math.cos(a) * 2.35], 0.05, 0.026, fuge);
  });
}
/** Liegende Sphinx auf dem Gesims, sie schaut nach außen (s). */
const sphinx = (b, x, y, s) => b.F.extrude(outward([[-0.5, 0], [0.5, 0], [0.5, 0.16], [0.36, 0.18], [0.4, 0.44], [0.24, 0.56], [0.12, 0.42], [0.1, 0.28], [-0.4, 0.3]].map(([p, q]) => [x + s * p, y + q])), 0, 0.16, FARBE.relief, { caps: 'f' });
/** Fenster im ersten Stock mit Konsolen und Gesims, darauf zwei Sphingen oder ein Medaillon zwischen Tüchern. */
function hauptfenster(b, x, medaillon) {
  const { F, lod } = b;
  const { stein, hell, relief, schatten } = FARBE;
  b.at(x, 0, 0, 0, () => {
    F.box(0, FUSS, 0, 2.3, 4.6, 0.09, hell, { skip: 'kb' });
    b.at(0, 0, 0.045, 0, () => scheiben(b, 0, FUSS + 0.02, 1.66, 3.5, 3));
    F.rect(0, 12.1, 0.056, 1.8, 0.74, schatten);
    F.box(0, 12.98, 0.17, 2.96, 0.2, 0.34, hell, { skip: 'k', bottom: true });
    if (lod) F.rect(0, 13.24, 0.03, medaillon ? 2 : 1.8, 0.5, relief);
    else if (medaillon) {
      F.extrude(oval(0.32, 0.34, 12).map(([p, q]) => [p, q + 13.6]), 0, 0.14, relief, { caps: 'f' });
      for (const s of [-1, 1]) F.extrude(outward([[0.28, 13.86], [0.62, 13.58], [0.96, 13.6], [1.16, 13.9], [1.3, 13.9], [1.26, 13.34], [1.12, 13.3], [0.94, 13.36], [0.6, 13.32], [0.3, 13.5]].map(([p, q]) => [s * p, q])), 0, 0.09, relief, { caps: 'f' });
    } else for (const s of [-1, 1]) sphinx(b, s * 0.74, 13.17, s);
    if (lod) return;
    for (const s of [-1, 1]) {
      F.box(s * 1.28, 12.1, 0.08, 0.2, 0.88, 0.2, relief, { skip: 'kt', bottom: true });
      for (const [p, q] of [[0.24, 0.16], [0.52, -0.1], [0.76, 0.12]]) flach(b, oval(0.13, 0.16, 7), s * p, 12.46 + q, 0.07, relief);
    }
    // das kleine Geländer unter dem Fenster
    F.rect(0, GURT + 0.3, 0.02, 1.8, 0.72, schatten);
    for (let i = 0; i < 6; i++) F.box((i - 2.5) * 0.29, GURT + 0.3, 0.05, 0.16, 0.72, 0.09, stein, { skip: 'ktb' });
  });
}
/** Fenster im zweiten Stock, oben die gerippte Leiste. */
function oberfenster(b, x) {
  const { F, lod } = b;
  const { hell, relief, schatten } = FARBE;
  b.at(x, 0, 0, 0, () => {
    F.box(0, SIMS + 0.02, 0, 2.1, 2.62, 0.08, hell, { skip: 'k' });
    b.at(0, 0, 0.04, 0, () => scheiben(b, 0, DREI - 0.05, 1.5, 2.04, 2));
    F.rect(0, 18.58, 0.03, 2.3, 0.52, relief);
    if (!lod) for (let i = 0; i < 8; i++) F.rect((i - 3.5) * 0.28, 18.62, 0.042, 0.08, 0.36, schatten);
  });
}
/** Blätter am Kopf eines Pfeilers oder einer Säule, w breit, unten bei y. */
function kapitell(b, x, y, z, w, h) {
  const { F, lod } = b;
  const { relief, hell } = FARBE;
  if (lod) return void F.box(x, y, z, w * 1.16, h, w * 0.9, relief, { skip: 'k', bottom: true });
  F.box(x, y, z, w * 1.04, h * 0.44, w * 0.8, relief, { skip: 'kt', bottom: true });
  F.box(x, y + h * 0.4, z, w * 1.18, h * 0.42, w * 0.94, relief, { skip: 'k', bottom: true });
  F.box(x, y + h * 0.82, z, w * 1.34, h * 0.18, w * 1.04, hell, { skip: 'k', bottom: true });
}
/** Zwei flache Pfeiler übereinander, im ersten und im zweiten Stock. */
function pfeiler(b, x) {
  const { F, lod } = b;
  const { hell } = FARBE;
  F.box(x, FUSS + 0.3, 0.05, 0.84, KOPF - FUSS - 1.1, 0.14, hell, { skip: 'ktb' });
  if (!lod) F.box(x, FUSS, 0.06, 0.96, 0.32, 0.22, hell, { skip: 'kb' });
  kapitell(b, x, KOPF - 0.82, 0, 0.84, 0.82);
  F.box(x, DREI, 0.04, 0.74, KRANZ - DREI - 0.5, 0.12, hell, { skip: 'ktb' });
  kapitell(b, x, KRANZ - 0.56, 0, 0.72, 0.56);
}
/** Vase auf der Brüstung. */
function vase(b, x, z) {
  const { F, lod } = b;
  const ring = r => circle(r, lod ? 4 : 7, x, z);
  const reihen = lod ? [[0.16, 21.05], [0.36, 22.3], [0.1, 23.05]] : [[0.24, 21.05], [0.13, 21.24], [0.22, 21.4], [0.37, 22.16], [0.36, 22.34], [0.17, 22.5], [0.21, 22.76], [0.06, 23.05]];
  loft(F, reihen.map(([r, y]) => [ring(r), y]), FARBE.relief, { bottom: true, smooth: 0.7 });
}
/** Die Tür in der Mitte, darüber das Schild und das Wappen. */
function eingang(b) {
  const { F, G, lod } = b;
  const { stein, hell, tief, relief, holz, glas } = FARBE;
  F.box(0, 0.12, 0.08, 3.1, 4.95, 0.16, hell, { skip: 'kb' });
  F.rect(0, 0.14, 0.17, 2.26, 4.3, tief);
  G.rect(0.1, 0.16, 0.182, 1.1, 2.3, glas, { licht: true });
  if (!lod) { F.rect(0.1, 1.5, 0.194, 1.1, 0.07, holz); F.rect(0.1, 0.16, 0.195, 0.07, 2.3, holz); }
  F.box(0, 5.04, 0.16, 3.3, 0.2, 0.36, hell, { skip: 'k', bottom: true });
  F.rect(0, 4.56, 0.175, 2.1, 0.3, tief);
  if (!lod) for (let i = 0; i < 11; i++) if (i !== 5 && i !== 8) F.rect((i - 5) * 0.17, 4.63, 0.188, 0.09, 0.16, relief);
  F.rect(0, 5.3, 0.02, 3.1, 1.4, stein);
  F.extrude(oval(0.42, 0.52, lod ? 7 : 12).map(([p, q]) => [p, q + 5.98]), 0, 0.2, relief, { caps: 'f' });
  for (const s of [-1, 1]) F.extrude(outward([[0.36, 5.44], [1.3, 5.36], [1.36, 5.8], [1.16, 6.1], [1.24, 6.42], [0.84, 6.5], [0.62, 6.24], [0.42, 6.2]].map(([p, q]) => [s * p, q])), 0, 0.13, relief, { caps: 'f' });
}
/** Das Bogenfenster hinter dem Balkon, im Bogenfeld ein Relief. */
function balkonfenster(b) {
  const { F, G, lod } = b;
  const { hell, relief, schatten, holz, glas } = FARBE;
  const n = lod ? 6 : 12;
  F.extrude(arch(0, 2.5, FUSS, 4.55, n), 0, 0.09, hell, { caps: 'f' });
  F.extrude(flachbogen(0, 1.5, FUSS + 0.02, 3.3, 0.3, 6), 0.09, 0.1, holz, FLACH);
  for (const s of [-1, 1]) G.rect(s * 0.36, FUSS + 0.12, 0.112, 0.6, 2.3, glas, { licht: true });
  G.extrude(flachbogen(0, 1.3, FUSS + 2.54, 0.66, 0.24, 6), 0.1, 0.112, glas, { ...FLACH, licht: true });
  F.box(0, FUSS + 3.36, 0.1, 2.4, 0.14, 0.22, hell, { skip: 'k', bottom: true });
  if (!lod) {
    for (const y of [0.85, 1.6]) for (const s of [-1, 1]) F.rect(s * 0.36, FUSS + y, 0.124, 0.6, 0.04, holz);
    for (const a of [-0.9, -0.3, 0.3, 0.9]) strich(b, [Math.sin(a) * 0.1, FUSS + 2.56], [Math.sin(a) * 0.62, FUSS + 2.56 + Math.cos(a) * 0.6], 0.04, 0.125, holz);
  }
  const feld = [];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; feld.push([Math.cos(a) * 1.02, 11.86 + Math.sin(a) * 0.94]); }
  F.extrude(outward(feld), 0.09, 0.105, schatten, FLACH);
  for (const s of [-1, 1]) F.extrude(outward([[0.05, 11.88], [0.9, 11.88], [0.8, 12.2], [0.52, 12.26], [0.44, 12.6], [0.2, 12.66], [0.08, 12.4]].map(([p, q]) => [s * p, q])), 0.09, 0.19, relief, { caps: 'f' });
}
/** Der Schild unter dem Giebel. Zwei geflügelte Frauen halten ihn und blasen ihre Posaunen. */
function schild(b) {
  const { F, lod } = b;
  const { relief, hell, stein } = FARBE;
  F.box(0, DREI - 0.02, 0, 2.9, 2.6, 0.06, stein, { skip: 'k' });
  F.extrude(beidseits([[0, 16.4], [0.36, 16.6], [0.62, 17.1], [0.66, 18.2], [0, 18.36]]), 0.03, 0.13, hell, { caps: 'f' });
  for (const s of [-1, 1]) {
    F.extrude(outward([[0.62, 17.3], [0.8, 17.86], [1.02, 18.16], [1.3, 18.1], [1.24, 17.74], [1.34, 17.2], [1.2, 16.86], [0.98, 16.5], [0.78, 16.1], [0.5, 16.1], [0.72, 16.6]].map(([p, q]) => [s * p, q])), 0.03, 0.24, relief, { caps: 'f' });
    F.extrude(circle(0.19, lod ? 5 : 9).map(([p, q]) => [p + s * 1.06, q + 18.3]), 0.03, 0.28, relief, { caps: 'f' });
    F.extrude(outward([[1.26, 18.1], [1.44, 18.46], [1.44, 17.4], [1.3, 17.1]].map(([p, q]) => [s * p, q])), 0.03, 0.12, hell, { caps: 'f' });
    if (!lod) strebe(b, s * 0.96, 18.26, s * 0.24, 18.5, relief, 0.1);
  }
  F.rect(0, 18.62, 0.05, 2.7, 0.46, relief);
  if (!lod) for (let i = 0; i < 9; i++) F.rect((i - 4) * 0.29, 18.66, 0.062, 0.08, 0.34, FARBE.schatten);
}
/** Fahne an einer schrägen Stange, sie hängt in Falten. streifen: Farben von der Stange nach außen. */
function fahne(b, x, y, laenge, streifen) {
  const { F, lod } = b;
  b.at(x, y, 0.3, 0, () => {
    F.rod([0, -0.4, -0.2], [0, laenge, laenge * 0.5], 0.035, FARBE.eisen, { caps: true, seg: lod ? 3 : 5 });
    const n = streifen.length;
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [i / n, (i + 1) / n].map(t => t * laenge * 0.44);
      const welle = t => laenge * 0.5 + Math.sin(t * 5) * 0.07;
      const oben = t => laenge * (0.97 - 0.42 * (t / laenge) - 0.5 * (t / laenge) ** 2);
      const punkt = (t, u) => [t * 0.62, oben(t) - u * laenge * 0.52, welle(t) * (0.97 - 0.3 * u)];
      F.quad(punkt(t0, 1), punkt(t1, 1), punkt(t1, 0), punkt(t0, 0), streifen[i]);
      F.quad(punkt(t1, 1), punkt(t0, 1), punkt(t0, 0), punkt(t1, 0), streifen[i]);
    }
  });
}
/** Der Mittelbau: unten zwei Pfeiler aus Quadern, darauf je zwei Säulen, dazwischen Tür, Balkon und Schild, oben der Giebel mit der Sonne. */
function mittelbau(b) {
  const { F, lod } = b;
  const { stein, hell, relief, schatten } = FARBE;
  for (const s of [-1, 1]) {
    F.box(s * 2.86, 0, VOR / 2, 2.46, GURT, VOR, stein, { skip: 'kb' });
    F.box(s * 2.86, 0, VOR / 2 + 0.05, 2.56, 1, VOR + 0.1, hell, { skip: 'kb' });
    fugen(b, s * 2.86, 2.46, VOR + 0.012);
    F.box(s * 2.86, GURT, VOR / 2 + 0.05, 2.5, FUSS - GURT, VOR + 0.1, stein, { skip: 'kb' });
    for (const x of SAEULEN) {
      if (!lod) F.box(s * x, FUSS, 0.24, 1.06, 0.22, 0.62, hell, { skip: 'kb' });
      F.cyl(s * x, FUSS + 0.2, 0.2, 0.42, 0.36, KOPF - FUSS - 1, hell, { seg: lod ? 6 : 12 });
      kapitell(b, s * x, KOPF - 0.86, 0.2, 0.76, 0.86);
      F.box(s * x, DREI, 0.12, 0.74, KRANZ - DREI - 0.5, 0.26, hell, { skip: 'ktb' });
      kapitell(b, s * x, KRANZ - 0.56, 0.08, 0.72, 0.56);
    }
    F.box(s * 2.86, KOPF, 0.3, 2.3, 0.98, 0.74, stein, { skip: 'k', bottom: true });
    F.box(s * 2.86, SIMS - 0.05, 0.1, 2.46, DREI - SIMS + 0.05, 0.42, stein, { skip: 'kb' });
  }
  b.at(0, 0, 0, 0, () => eingang(b));
  balkonfenster(b);
  schild(b);
  // die Gesimse springen mit vor
  F.box(0, GURT - 0.16, 0.35, 8.5, 0.3, 1.1, hell, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) {
    F.box(s * 2.86, SIMS - 0.54, 0.4, 2.7, 0.24, 0.94, hell, { skip: 'k', bottom: true });
    F.box(s * 2.86, SIMS - 0.32, 0.52, 3, 0.3, 1.18, hell, { skip: 'k', bottom: true });
  }
  bruestung(b, -1.6, 1.6, GURT + 0.12, 0.42, FUSS - GURT - 0.1, hell);
  // der Giebel
  const [g, y1] = [4.35, 21.5];
  F.box(0, KRANZ, 0.2, 8.3, 0.34, 0.6, hell, { skip: 'k', bottom: true });
  F.extrude([[-g, RAND - 0.3], [g, RAND - 0.3], [0, y1 - 0.1]], -0.4, 0.42, stein, { caps: 'f' });
  F.extrude([[-1.9, RAND + 0.06], [1.9, RAND + 0.06], [0, y1 - 0.62]], 0.42, 0.43, schatten, FLACH);
  for (const s of [-1, 1]) F.extrude(outward([[s * (g + 0.3), RAND - 0.32], [s * (g + 0.3), RAND - 0.04], [0, y1 + 0.2], [0, y1 - 0.12]]), -0.4, 0.8, hell, { bottom: true });
  F.box(0, RAND - 0.36, 0.3, 2 * g + 0.5, 0.26, 0.94, hell, { skip: 'k', bottom: true });
  b.at(0, 20.36, 0, 0, () => {
    const n = lod ? 7 : 15;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n - 0.5) * Math.PI * 1.12;
      const l = Math.min(1.45, 0.86 / Math.max(0.2, Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * 0.42));
      strich(b, [Math.sin(a) * 0.18, Math.cos(a) * 0.18], [Math.sin(a) * l, Math.cos(a) * l * 0.9], lod ? 0.16 : 0.1, 0.446, relief);
    }
    flach(b, circle(0.23, lod ? 6 : 12), 0, 0, 0.462, hell);
  });
}
/** Die Brüstung über dem Kranzgesims: Docken zwischen Sockeln, auf jedem Sockel zwei Vasen. */
function balustrade(b) {
  const { F, lod } = b;
  const { stein, hell } = FARBE;
  const z = -0.42;
  for (const s of [-1, 1]) {
    for (const [x0, x1] of [[4.6, 7.65], [10.2, 13.7]]) bruestung(b, ...(s > 0 ? [x0, x1] : [-x1, -x0]), RAND, z, 1.14, hell);
    for (const [x, w, a] of [[3.05, 3, 0.6], [8.92, 2.5, 0.64], [14.82, 2.2, 0.56]]) {
      F.box(s * x, RAND, z, w, 1.1, 0.7, stein, { skip: 'b' });
      F.box(s * x, RAND + 1.08, z, w + 0.16, 0.18, 0.86, hell, { bottom: true });
      for (const q of [-a, a]) if (!lod || q > 0 || x > 5) vase(b, s * x + q, z);
    }
    // an den Seiten ist sie glatt
    F.box(s * (W - 0.4), RAND, -D / 2 - 0.4, 0.5, 1.16, D - 1.2, stein, { skip: 'b' });
    vase(b, s * (W - 0.55), -2);
  }
  F.box(0, RAND, -D + 0.4, 2 * W - 1.4, 1.14, 0.5, stein, { skip: 'b' });
}
/** Eine Seite des Rathauses. unten: Man sieht sie bis zum Boden. */
function rathausseite(b, s, unten) {
  const { F } = b;
  b.at(s * W, 0, -D / 2, (s * Math.PI) / 2, () => {
    for (const x of [-5.3, 0, 5.3]) {
      oberfenster(b, x);
      if (unten) { bogenfenster(b, x); hauptfenster(b, x, x !== 0); }
    }
    for (const x of [-7.7, -2.65, 2.65, 7.7]) pfeiler(b, x);
    if (unten) { fugen(b, 0, D - 0.04, 0.012); F.box(0, 0, 0.02, D, 1, 0.12, FARBE.hell, { skip: 'kb' }); }
  });
}
/** Der Uhrturm: unten eckig mit dem Zifferblatt, darüber der runde Aufbau mit acht Bögen und der Kuppel, ganz oben der Mann aus Bronze. */
function uhrturm(b) {
  const { F, lod } = b;
  const { turm, hell, tief, relief, kuppel, bronze, eisen, schatten, weiss } = FARBE;
  const eck = r => [[-r, -r], [r, -r], [r, r], [-r, r]];
  const rund = r => circle(r, lod ? 8 : 24);
  b.xf([8.9, 1.7, -9.8], [0, 0, 0], 0.9, () => {
    loft(F, [[eck(3.55), 20], [eck(3.55), 25.2]], turm, { top: false });
    b.dach(() => loft(F, [[eck(3.5), 25.2], [eck(3.8), 25.4], [eck(4.15), 25.72], [eck(4.15), 25.92], [eck(3.1), 26.02]], hell, { top: false }));
    loft(F, [[eck(3.12), 25.9], [eck(3.12), 31.6]], turm, { top: false });
    b.dach(() => loft(F, [[eck(3.1), 31.3], [eck(3.3), 31.4], [eck(3.3), 31.9], [eck(3.78), 32.3], [eck(3.78), 32.55], [eck(2.6), 32.66]], hell, { bottom: true }));
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      if (i === 2) return;
      b.at(0, 0, 3.12, 0, () => {
        F.box(0, 26, 0.05, 6.3, 0.9, 0.14, hell, { skip: 'k' });
        if (i) { // an den Seiten ein blinder Bogen
          F.extrude(arch(0, 2.5, 26.9, 3.9, lod ? 6 : 12), 0, 0.1, hell, { caps: 'f' });
          F.extrude(arch(0, 1.9, 26.9, 3.58, lod ? 6 : 12), 0.1, 0.112, schatten, FLACH);
        } else {
          F.extrude(circle(1.26, lod ? 10 : 20).map(([p, q]) => [p, q + 29.2]), 0, 0.09, hell, { caps: 'f' });
          b.at(0, 0, 0.09, 0, () => clock(b, 0, 29.2, 1.02));
        }
      });
    });
    for (const [p, q] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
      F.box(p * 3.05, 26, q * 3.05, 0.86, 1.3, 0.86, hell, { skip: 'b' });
      F.cyl(p * 3.05, 27.2, q * 3.05, 0.33, 0.28, 3.7, hell, { seg: lod ? 5 : 9 });
      F.box(p * 3.05, 30.8, q * 3.05, 0.74, 0.6, 0.74, relief, { skip: 't', bottom: true });
      // auf den Ecken sitzen Löwen
      F.box(p * 3.2, 32.5, q * 3.2, 0.8, 0.3, 0.8, relief, { skip: 'b' });
      F.frust(p * 3.2, 32.78, q * 3.2, 0.62, 0.7, 0.4, 0.42, 0.8, relief, { skip: 'b' });
      F.box(p * 3.2, 33.5, q * 3.2 + 0.1, 0.44, 0.44, 0.5, relief, { bottom: true });
    }
    // der runde Aufbau
    loft(F, [[rund(3.12), 32.5], [rund(3.12), 33.55], [rund(3.3), 33.7], [rund(3.3), 33.86], [rund(2.7), 33.9]], turm, { top: false, smooth: 0.7 });
    loft(F, [[ngon(8, 2.35), 33.8], [ngon(8, 2.35), 37]], tief, { top: false });
    const [m, w] = [2.78, 2.78 * Math.tan(Math.PI / 8) * 2];
    for (let i = 0; i < 8; i++) {
      b.at(0, 0, 0, ((i + 0.5) / 8) * Math.PI * 2, () => b.at(0, 0, m, 0, () => {
        F.extrude([[-w / 2, 33.84], [w / 2, 33.84], [w / 2, 36.96], [-w / 2, 36.96]], -0.4, 0, turm, { caps: 'f', holes: [arch(0, 1.2, 33.9, 2.62, lod ? 4 : 10)] });
        if (lod) return;
        for (const s of [-1, 1]) F.box(s * 0.76, 35.72, 0.02, 0.36, 0.16, 0.12, hell, { skip: 'k', bottom: true });
        F.box(0, 36.42, 0.03, 0.24, 0.42, 0.14, relief, { skip: 'k', bottom: true });
      }));
      const a = (i / 8) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * 3.02, Math.cos(a) * 3.02];
      F.cyl(x, 33.84, z, 0.19, 0.16, 2.7, hell, { seg: lod ? 4 : 8 });
      F.box(x, 36.48, z, 0.42, 0.46, 0.42, relief, { bottom: true });
      if (!lod) loft(F, [[circle(0.2, 6, x, z), 37.8], [circle(0.1, 6, x, z), 38.02], [circle(0.22, 6, x, z), 38.3], [circle(0.05, 6, x, z), 38.72]], relief, { bottom: true });
    }
    b.dach(() => loft(F, [[rund(2.5), 36.9], [rund(3.22), 36.9], [rund(3.22), 37.35], [rund(3.52), 37.7], [rund(3.52), 37.86], [rund(2.6), 37.94]], hell, { smooth: 0.7 }));
    // die Kuppel, ihre Schuppen liegen in Reihen übereinander
    const reihen = dome(2.55, 1.75, lod ? 3 : 6);
    b.dach(() => {
      for (let i = 1; i < reihen.length; i++) loft(F, [[rund(reihen[i - 1][0]), 37.9 + reihen[i - 1][1] - (i > 1 ? 0.05 : 0)], [rund(Math.max(0.05, reihen[i][0] - 0.07)), 37.9 + reihen[i][1]]], kuppel, { smooth: 0.6, top: i === reihen.length - 1, bottom: i > 1 });
    });
    F.box(0, 39.55, 0, 0.66, 0.3, 0.66, bronze, { skip: 'b' });
    figur(b, 0, 39.84, 0, 2.05, bronze);
    F.cyl(-0.52, 39.5, 0.1, 0.035, 0.03, 3.1, eisen, { seg: 4 });
    F.box(-0.3, 41.9, 0.1, 0.4, 0.56, 0.04, weiss, { bottom: true });
  });
}
function rathaus(b) {
  const { F, lod } = b;
  const { stein, hell, ziegel, relief, kuppel, blau, weiss, rot, gelb } = FARBE;
  loft(F, [[grund(0), 0], [grund(0), RAND]], stein);
  for (const s of [-1, 1]) {
    for (const [i, x] of ACHSEN.entries()) { bogenfenster(b, s * x); hauptfenster(b, s * x, i > 0); oberfenster(b, s * x); }
    for (const [p, q] of PAARE) {
      const m = (p + q) / 2;
      F.box(s * m, 0, 0.05, q - p + 1.2, GURT, 0.14, stein, { skip: 'ktb' });
      F.box(s * m, 0, 0.09, q - p + 1.26, 1, 0.18, hell, { skip: 'kb' });
      fugen(b, s * m, q - p + 1.2, 0.132);
      F.box(s * m, GURT + 0.1, 0.07, q - p + 1.1, FUSS - GURT - 0.1, 0.2, stein, { skip: 'kb' });
      pfeiler(b, s * p);
      pfeiler(b, s * q);
    }
    F.box(s * 8.1, 0, 0.02, 15.7, 1, 0.1, hell, { skip: 'kb' });
  }
  fugen(b, 0, 2 * W, 0.012);
  mittelbau(b);
  rathausseite(b, -1, true);
  rathausseite(b, 1, false);
  // die Gesimse laufen um das ganze Haus
  rundum(b, GURT - 0.15, GURT + 0.12, 0.24, hell);
  rundum(b, KOPF + 0.02, KOPF + 0.3, 0.1, hell);
  rundum(b, SIMS - 0.5, SIMS - 0.32, 0.26, hell);
  b.dach(() => rundum(b, SIMS - 0.3, SIMS - 0.04, 0.5, hell));
  rundum(b, KRANZ + 0.02, KRANZ + 0.24, 0.2, hell);
  b.dach(() => rundum(b, KRANZ + 0.26, RAND - 0.02, 0.46, hell));
  if (!lod) for (let i = 0; i < 44; i++) { const x = (i - 21.5) * 0.72; if (Math.abs(x) > 4.4) F.box(x, SIMS - 0.44, 0.34, 0.24, 0.16, 0.2, relief, { skip: 'kt', bottom: true }); }
  balustrade(b);
  // das Dach aus Mönch und Nonne, es liegt flach hinter der Brüstung
  b.dach(() => loft(F, [[grund(0.8), RAND + 0.1], [grund(1), RAND + 0.3], [[[-W + 9, -8.9], [W - 9, -8.9], [W - 9, -7.7], [-W + 9, -7.7]], 23.7]], ziegel));
  // links ragt ein kleiner Aufbau mit Kuppel über das Dach
  b.at(-13.6, 0, -5.6, 0, () => {
    F.box(0, 20, 0, 2.3, 5.2, 2.3, relief, { skip: 'tb' });
    b.dach(() => loft(F, [[ngon(4, 1.62, Math.PI / 4), 25.1], [ngon(4, 1.84, Math.PI / 4), 25.3], [ngon(4, 1.84, Math.PI / 4), 25.5], [ngon(4, 1.4, Math.PI / 4), 25.54]], hell, { bottom: true }));
    b.dach(() => loft(F, dome(1.08, 1.3, lod ? 3 : 5).map(([r, h]) => [circle(Math.max(r, 0.04), lod ? 6 : 12), 25.5 + h]), kuppel, { smooth: 0.7 }));
  });
  uhrturm(b);
  // die Fahnen am Balkon und vor den Fenstern
  fahne(b, 0.4, GURT + 0.9, 4.2, [blau, weiss, rot]);
  fahne(b, -ACHSEN[1], FUSS + 0.1, 2.1, [gelb, rot, gelb, rot]);
  fahne(b, -ACHSEN[0], FUSS + 0.1, 2.1, [blau, blau]);
  fahne(b, ACHSEN[0], FUSS + 0.1, 2.1, [blau, gelb]);
  fahne(b, ACHSEN[1], FUSS + 0.1, 2.1, [gelb, rot, gelb, rot]);
}

// ==== Saint-Trophime =======================================================================================================================
const KIRCHE = 16.35; // Mitte
const KZ = -2.6; // hier steht ihre Vorderwand
const [KW, KD, NW] = [8.35, 15.6, 5.25]; // halbe Breite, Tiefe, halbe Breite des Mittelschiffs
const BODEN = 1.6; // so hoch liegt der Absatz vor den Türen
const BOGEN = 7.3; // hier fangen die Bögen des Portals an

/** Halber Ring um (0, BOGEN) zwischen den Radien r0 und r1. */
function halbring(r0, r1, n) {
  const kreis = (r, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * r, BOGEN + Math.sin(a) * r]; };
  const reihe = Array.from({ length: n + 1 }, (_, i) => i);
  return outward([...reihe.map(i => kreis(r1, i)), ...reihe.map(i => kreis(r0, n - i))]);
}
/** Steinfigur mit Heiligenschein, h hoch, vor einer Wand. */
function heiliger(b, x, y, z, h) {
  const { F, lod } = b;
  const { figur: hell, portal: schein } = FARBE;
  F.frust(x, y, z, h * 0.3, h * 0.2, h * 0.34, h * 0.2, h * 0.72, hell, { skip: 'kb' });
  F.box(x, y + h * 0.7, z, h * 0.16, h * 0.2, h * 0.17, hell, { skip: 'kb' });
  if (lod) return;
  F.extrude(circle(h * 0.17, 9).map(([p, q]) => [x + p, y + h * 0.8 + q]), z - 0.1, z - 0.04, schein, { caps: 'f' });
  F.box(x, y + h * 0.4, z + h * 0.1, h * 0.26, h * 0.16, h * 0.08, hell, { skip: 'k', bottom: true });
}
/** Säule des Portals: der Löwe unten, der Schaft aus blaugrauem Stein und das Kapitell. */
function portalsaeule(b, x, z) {
  const { F, lod } = b;
  const { saeule, figur: hell } = FARBE;
  F.box(x, 3.1, z, 0.44, 0.4, 0.5, hell, { skip: 'b' });
  F.cyl(x, 3.46, z, 0.15, 0.14, 2.3, saeule, { seg: lod ? 5 : 9 });
  F.frust(x, 5.72, z, 0.32, 0.32, 0.5, 0.5, 0.52, hell, { bottom: true });
}
/** Eine Hälfte des Portals, s: links oder rechts. */
function portalhaelfte(b, s) {
  const { F, lod } = b;
  const { portal: farbe, figur: hell, tiefer, stufe } = FARBE;
  F.box(s * 3.82, BODEN - 0.1, 0.85, 4.1, 3.1 - BODEN + 0.1, 1.7, stufe, { skip: 'kb' });
  F.box(s * 3.82, 2.94, 0.9, 4.2, 0.18, 1.8, hell, { skip: 'k', bottom: true });
  F.box(s * 4.18, 3.1, 0.3, 3.14, 3.12, 0.6, farbe, { skip: 'ktb' });
  F.box(s * 2.18, 3.1, 0.1, 0.9, 3, 0.5, farbe, { skip: 'ktb' });
  for (const x of [3.3, 4.4, 5.5]) portalsaeule(b, s * x, 1.28);
  for (const x of [3.85, 4.95]) {
    if (!lod) F.rect(s * x, 3.3, 0.612, 0.8, 2.6, tiefer);
    heiliger(b, s * x, 3.36, 0.7, 2.1);
  }
  heiliger(b, s * 2.2, 3.36, 0.42, 1.9);
  // der Fries mit den Seligen und den Verdammten
  F.box(s * 4.32, 6.2, 0.82, 3.1, 1.1, 1.64, farbe, { skip: 'k', bottom: true });
  F.box(s * 2.3, 6.2, 0.5, 1, 1.1, 1, farbe, { skip: 'k', bottom: true });
  F.box(s * 4.32, 7.18, 0.87, 3.2, 0.14, 1.74, hell, { skip: 'k', bottom: true });
  F.box(s * 4.32, 6.14, 0.86, 3.16, 0.12, 1.72, hell, { skip: 'k', bottom: true });
  const n = lod ? 4 : 13;
  for (let i = 0; i < n; i++) F.box(s * (2.92 + (2.76 * (i + 0.5)) / n), 6.3, 1.68, (2.76 / n) * 0.68, 0.72 + (i % 3) * 0.05, 0.1, hell, { skip: 'kb' });
  if (!lod) for (let i = 0; i < 6; i++) F.box(s * 5.88, 6.3, 0.2 + i * 0.25, 0.08, 0.76, 0.16, hell, { skip: 'b' });
  if (!lod) for (let i = 0; i < 4; i++) F.box(s * (1.96 + i * 0.22), 6.3, 1.03, 0.15, 0.74, 0.08, hell, { skip: 'kb' });
}
/** Das Portal: der Giebel mit seinen Konsolen, darunter die Bögen, die nach innen zurückspringen, und Christus im Bogenfeld. */
function portal(b) {
  const { F, lod } = b;
  const { portal: farbe, figur: hell, tiefer, relief, tuer, platte, tief } = FARBE;
  const n = lod ? 8 : 20;
  const kreis = (r, von, bis) => Array.from({ length: n + 1 }, (_, i) => { const a = von + ((bis - von) * i) / n; return [Math.cos(a) * r, BOGEN + Math.sin(a) * r]; });
  for (const s of [-1, 1]) portalhaelfte(b, s);
  F.extrude(outward([[-5.75, BOGEN], [-5.75, 9.6], [0, 12.35], [5.75, 9.6], [5.75, BOGEN], ...kreis(3.8, 0, Math.PI)]), 0, 1.5, farbe, { caps: 'f' });
  const ringe = [[3.46, 3.82, 1.54, hell], [3.08, 3.5, 1.24, farbe], [2.7, 3.12, 0.96, relief], [2.32, 2.74, 0.68, farbe], [1.9, 2.36, 0.42, hell]];
  for (const [r0, r1, z, ton] of ringe) F.extrude(halbring(r0, r1, n), 0, z, ton, { caps: 'f' });
  F.extrude(outward(kreis(1.94, 0, Math.PI)), 0, 0.1, tiefer, FLACH);
  if (!lod) for (let i = 0; i < 15; i++) { const a = ((i + 0.5) / 15) * Math.PI; b.at(0, 0, 0.42, 0, () => flach(b, oval(0.15, 0.17, 6), Math.cos(a) * 2.13, BOGEN + Math.sin(a) * 2.13, 0.02, farbe)); }
  // Christus zwischen den vier Zeichen der Evangelisten
  F.extrude(oval(0.52, 0.86, lod ? 8 : 14).map(([p, q]) => [p, q + BOGEN + 0.92]), 0.1, 0.17, farbe, { caps: 'f' });
  F.frust(0, BOGEN + 0.2, 0.22, 0.62, 0.16, 0.36, 0.2, 1, hell, { skip: 'kb' });
  F.box(0, BOGEN + 1.18, 0.24, 0.24, 0.32, 0.2, hell, { skip: 'kb' });
  for (const s of [-1, 1]) {
    F.extrude(outward([[0.58, 0.1], [1.5, 0.1], [1.56, 0.4], [1.2, 0.56], [0.86, 0.5], [0.72, 0.74], [0.56, 0.6]].map(([p, q]) => [s * p, BOGEN + q])), 0.1, 0.24, hell, { caps: 'f' });
    F.extrude(outward([[0.54, 0.92], [1.26, 0.8], [1.24, 1.12], [0.92, 1.42], [0.66, 1.62], [0.5, 1.3]].map(([p, q]) => [s * p, BOGEN + q])), 0.1, 0.22, hell, { caps: 'f' });
  }
  // der Türsturz mit den zwölf Aposteln, darunter die beiden Türflügel und die Mittelsäule
  F.box(0, 6.05, 0.2, 3.9, BOGEN - 6.05, 0.4, farbe, { skip: 'k', bottom: true });
  for (let i = 0; i < 12; i++) { const x = (i - 5.5) * 0.29; F.box(x, 6.2, 0.43, 0.2, 0.62, 0.1, hell, { skip: 'kb' }); if (!lod) F.box(x, 6.8, 0.45, 0.13, 0.17, 0.1, relief, { skip: 'kb' }); }
  F.rect(0, BODEN, 0.03, 3.5, 4.5, tief);
  for (const s of [-1, 1]) {
    F.rect(s * 0.84, BODEN + 0.02, 0.05, 1.36, 4.42, tuer);
    if (!lod) for (const y of [2.5, 3.9, 5.3]) F.box(s * 0.84, y, 0.06, 1.2, 0.08, 0.05, FARBE.eisen, { skip: 'k', bottom: true });
  }
  F.box(0, BODEN, 0.3, 0.44, 0.42, 0.44, hell, { skip: 'b' });
  F.cyl(0, 2, 0.3, 0.16, 0.15, 3.4, FARBE.saeule, { seg: lod ? 5 : 9 });
  F.frust(0, 5.36, 0.3, 0.34, 0.34, 0.56, 0.44, 0.7, hell, { bottom: true });
  // das Dach des Portals aus Steinplatten, vorn das Gesims auf seinen Konsolen
  const [e, y0, y1] = [6.2, 9.28, 12.62];
  const auf = x => y1 - ((y1 - y0) * Math.abs(x)) / e;
  for (const s of [-1, 1]) {
    F.extrude(outward([[s * e, y0], [s * e, y0 + 0.36], [0, y1 + 0.38], [0, y1 - 0.02]]), 0, 1.98, hell, { bottom: true });
    const kante = (x, z) => [s * x, x ? y0 + 0.38 : y1 + 0.4, z];
    const flaeche = [kante(0, 0), kante(0, 2), kante(e, 2), kante(e, 0)];
    F.quad(...(s > 0 ? flaeche : [flaeche[3], flaeche[2], flaeche[1], flaeche[0]]), platte);
    if (!lod) for (let i = 0; i < 5; i++) { const x = 1.3 + i * 1.08; F.box(s * x, auf(x) - 0.52, 1.66, 0.28, 0.42, 0.36, hell, { skip: 'kt', bottom: true }); }
  }
  F.box(0, y1 - 0.62, 1.66, 0.28, 0.48, 0.36, hell, { skip: 'kt', bottom: true });
}
/** Nebentür mit ihrem Aufsatz aus der Renaissance. */
function nebentuer(b, x) {
  const { F, lod } = b;
  const { portal: farbe, figur: hell, tiefer, tuer } = FARBE;
  b.at(x, 0, 0, 0, () => {
    F.box(0, BODEN, 0.03, 2.2, 2.9, 0.1, farbe, { skip: 'kb' });
    F.rect(0, BODEN + 0.02, 0.09, 1.14, 2.42, tuer);
    F.box(0, 4.48, 0.12, 2.4, 0.2, 0.26, hell, { skip: 'k', bottom: true });
    F.box(0, 4.66, 0.05, 1.3, 1.06, 0.14, farbe, { skip: 'k' });
    F.extrude(arch(0, 0.54, 4.72, 0.86, lod ? 4 : 8), 0.12, 0.13, tiefer, FLACH);
    F.extrude([[-0.84, 5.7], [0.84, 5.7], [0.84, 5.82], [0, 6.24], [-0.84, 5.82]], 0, 0.26, hell, { caps: 'f', bottom: true });
    for (const s of [-1, 1]) F.extrude(outward([[0.62, 4.66], [1.1, 4.66], [1.14, 4.86], [0.98, 5.04], [0.76, 5.1], [0.62, 5.08]].map(([p, q]) => [s * p, q])), 0, 0.1, hell, { caps: 'f' });
  });
}
/** Schmales Fenster mit rundem Bogen, tief in der Mauer. */
function schmal(b, x, y, w, h) {
  const { F, G, lod } = b;
  F.extrude(arch(x, w + 0.3, y - 0.05, h + 0.2, lod ? 4 : 10), 0, 0.03, FARBE.tiefer, { caps: 'f' });
  G.extrude(arch(x, w, y, h, lod ? 4 : 10), 0.03, 0.042, FARBE.glas, FLACH);
  if (lod) return;
  for (const p of [-0.17, 0.17]) F.rect(x + p * w, y, 0.055, 0.035, h - w / 2, FARBE.eisen);
  for (let q = 0.5; q < h - w / 2; q += 0.55) F.rect(x, y + q, 0.056, w, 0.035, FARBE.eisen);
}
function kirche(b) {
  const { F, lod } = b;
  const { kirche: wand, kante: hell, ziegel, tief, stufe } = FARBE;
  const [t, u, y1] = [13.5, 14.75, 22]; // Traufe der Seitenschiffe, ihr Anschluss am Mittelschiff, First
  const y2 = 19.3;
  F.extrude(outward([[-KW, 0], [KW, 0], [KW, t], [NW, u], [NW, y2], [0, y1], [-NW, y2], [-NW, u], [-KW, t]]), -KD, 0, wand);
  // die Dächer: hinten Ziegel, vorn die Kante aus Stein auf ihren kleinen Konsolen
  const schraege = (s, [x0, h0], [x1, h1], d) => outward([[s * x0, h0], [s * x0, h0 + d], [s * x1, h1 + d], [s * x1, h1]]);
  for (const s of [-1, 1]) {
    const [mitte, seite] = [schraege(s, [NW + 0.5, y2 - 0.24], [0, y1 + 0.02], 0.34), schraege(s, [KW + 0.35, t - 0.12], [NW - 0.02, u + 0.02], 0.3)];
    F.extrude(mitte, -0.7, 0.34, hell, { bottom: true });
    F.extrude(seite, -0.7, 0.32, hell, { bottom: true });
    b.dach(() => { F.extrude(mitte.map(([p, q]) => [p, q - 0.04]), -KD - 0.2, -0.7, ziegel, { bottom: true }); F.extrude(seite.map(([p, q]) => [p, q - 0.04]), -KD - 0.2, -0.7, ziegel, { bottom: true }); });
    if (!lod) {
      for (let i = 0; i < 12; i++) { const x = 0.3 + i * 0.42; F.box(s * x, y1 - (x * (y1 - y2)) / NW - 0.24, 0.12, 0.17, 0.24, 0.26, hell, { skip: 'kt', bottom: true }); }
      for (let i = 0; i < 7; i++) { const x = NW + 0.3 + i * 0.42; F.box(s * x, u - ((x - NW) * (u - t)) / (KW - NW) - 0.22, 0.12, 0.17, 0.24, 0.24, hell, { skip: 'kt', bottom: true }); }
      F.box(s * (NW + 0.02), y2 - 0.62, 0.14, 0.62, 0.46, 0.3, hell, { skip: 'k', bottom: true });
    }
    // zwei Stümpfe von Strebepfeilern ragen über das Portal
    b.at(s * 3.9, 0, 0, Math.PI / 2, () => F.extrude(outward([[0.1, 9.4], [-1.15, 9.4], [-1.15, 11.7], [-0.7, 12.3], [0.1, 12.5]]), -0.54, 0.54, hell));
    schmal(b, s * 6.42, 7.1, 0.76, 3);
    nebentuer(b, s * 7);
    for (const z of [-4.4, -9.6]) F.box(s * (NW + 0.35), u - 0.4, z, 0.9, 3.9, 1.3, wand, { skip: 'b' });
  }
  F.box(0, y1 + 0.3, 0.02, 0.34, 0.6, 0.34, hell, { skip: 'b' });
  schmal(b, 0, 18.4, 1.1, 2);
  F.rect(0, 14.1, 0.02, 1.44, 2.4, tief);
  F.cyl(0, 14.1, 0.1, 0.15, 0.14, 2.05, hell, { seg: lod ? 5 : 8 });
  F.box(0, 16.1, 0.12, 0.42, 0.4, 0.3, hell, { skip: 'k', bottom: true });
  F.box(0, 13.98, 0.1, 1.7, 0.14, 0.2, hell, { skip: 'k', bottom: true });
  portal(b);
  // der Absatz und die Stufen davor
  F.box(0, 0, 1, 2 * KW - 0.02, BODEN, 2, stufe, { skip: 'kb' });
  const n = lod ? 2 : 7;
  for (let i = 1; i <= n; i++) { const d = 2.5 / n; F.box(0, 0, 2 + (i - 0.5) * d, 2 * KW - 0.02 + (i * 2.4) / n, BODEN * (1 - i / (n + 1)), d, stufe, { skip: 'kb' }); }
}

// ==== Der Palast der Erzbischöfe und das kleine Haus =======================================================================================
/** Eine Fensterachse des Palasts über drei Stockwerke. */
function palastachse(b, x) {
  const { F, G, lod } = b;
  const { rahmen, holz, glas, putz } = FARBE;
  b.at(x, 0, 0, 0, () => {
    F.extrude(flachbogen(0, 1.96, 2.3, 3.7, 0.3, lod ? 4 : 8), 0, 0.07, rahmen, { caps: 'f', bottom: true });
    F.extrude(flachbogen(0, 1.42, 2.56, 3.16, 0.26, lod ? 4 : 8), 0.07, 0.085, holz, FLACH);
    for (const s of [-1, 1]) for (const [y, h] of lod ? [[2.66, 2.6]] : [[2.66, 0.9], [3.64, 0.9], [4.62, 0.7]]) G.rect(s * 0.34, y, 0.098, 0.56, h, glas, { licht: b.brennt(x, 2) });
    for (const [y, h, t] of [[7.85, 3.2, 3], [13.7, 2.3, 2]]) {
      F.box(0, y - 0.22, 0.02, 1.94, h + 0.44, 0.1, rahmen, { skip: 'k', bottom: true });
      b.at(0, 0, 0.05, 0, () => scheiben(b, 0, y, 1.42, h, t));
    }
    F.box(0, 11.72, 0.02, 1.94, 0.64, 0.08, rahmen, { skip: 'k', bottom: true });
    if (!lod) { F.rect(0, 11.86, 0.072, 1.6, 0.36, putz); F.rect(0, 7, 0.02, 1.9, 0.5, rahmen); }
  });
}
function palast(b) {
  const { F, lod } = b;
  const { putz, rahmen, grob, ziegel, hell } = FARBE;
  const [r, t] = [1.75, 12.6]; // halbe Breite und Tiefe
  const plan = e => { const l = e ? 0.02 - r : -r; return [[l, -t], [r + e, -t], [r + e, e], [l, e]]; }; // links stößt er an die Kirche
  loft(F, [[plan(0), 0], [plan(0), 17.6]], putz);
  loft(F, [[plan(0.07), 0], [plan(0.07), 1.35]], grob);
  for (const [y0, y1, e, ton] of [[6.6, 6.82, 0.14, rahmen], [12.62, 12.86, 0.14, rahmen], [17.3, 17.62, 0.12, rahmen], [17.62, 17.8, 0.34, hell]]) loft(F, [[plan(e), y0], [plan(e), y1]], ton, { bottom: true });
  palastachse(b, 0);
  b.at(r, 0, -t / 2, Math.PI / 2, () => { for (let i = 0; i < 4; i++) palastachse(b, (i - 1.5) * 3.1); });
  if (!lod) {
    for (let i = 0; i < 6; i++) F.box((i - 2.5) * 0.56, 17.36, 0.24, 0.2, 0.24, 0.24, rahmen, { skip: 'kt', bottom: true });
    b.at(r, 0, -t / 2, Math.PI / 2, () => { for (let i = 0; i < 22; i++) F.box((i - 10.5) * 0.56, 17.36, 0.24, 0.2, 0.24, 0.24, rahmen, { skip: 'kt', bottom: true }); });
  }
  b.dach(() => loft(F, [[plan(0.5), 17.8], [plan(0.5), 17.96], [[[0.02 - r, -t + 0.4], [0.4 - r, -t + 0.4], [0.4 - r, -3], [0.02 - r, -3]], 19.5]], ziegel, { bottom: true }));
}
/** Das kleine Haus zwischen Rathaus und Kirche mit seinen hellen Klappläden. */
function haeuschen(b) {
  const { F, lod } = b;
  const { haus, hell, laden, schatten, eisen, tief, ziegel, relief } = FARBE;
  const [r, t] = [2.05, 11];
  F.box(0, 0, -t / 2, 2 * r, 10.6, t, haus, { skip: 'b' });
  F.box(r - 0.42, 0, 0.02, 0.7, 10.6, 0.1, hell, { skip: 'kb' });
  F.box(0, 6.95, 0.04, 2 * r - 0.04, 0.16, 0.16, hell, { skip: 'k', bottom: true });
  for (const x of [-1.05, 0.62]) for (const [y, h] of [[3.65, 2.8], [7.65, 2.2]]) {
    F.box(x, y - 0.12, 0.02, 1.16, h + 0.24, 0.08, hell, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) {
      F.box(x + s * 0.245, y, 0.08, 0.46, h, 0.06, laden, { skip: 'k', bottom: true });
      if (!lod) for (let i = 0; i < 9; i++) F.rect(x + s * 0.245, y + 0.14 + (i * (h - 0.24)) / 9, 0.122, 0.36, 0.06, schatten);
    }
  }
  for (const x of [-1.05, 0.62]) {
    F.rect(x, 0.7, 0.02, 0.86, 2, tief);
    F.box(x, 0.6, 0.06, 1.06, 0.12, 0.14, hell, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 5; i++) F.box(x + (i - 2) * 0.19, 0.7, 0.08, 0.035, 2, 0.035, eisen, { skip: 'kb' });
  }
  F.box(0, 10.56, 0.1, 2 * r, 0.16, 0.4, hell, { skip: 'k', bottom: true });
  b.at(0, 0, 0, Math.PI / 2, () => b.dach(() => F.extrude(outward([[-0.4, 10.66], [-0.4, 10.84], [t / 2, 12.9], [t, 10.84], [t, 10.66]]), -r, r, ziegel, { bottom: true })));
  for (const [x, z] of [[-1.2, -2.4], [-0.2, -2.6]]) {
    F.box(x, 11, z, 0.62, 2.7, 0.62, relief, { skip: 'b' });
    b.dach(() => F.box(x, 13.68, z, 0.78, 0.2, 0.78, FARBE.platte, { bottom: true }));
  }
}

const S = 46.7 / 56.6; // so passt der Platz in die Häuserzeile
export const platzArles = quader(bauwerk(46.7, 17.6, 33.1, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(RATHAUS, 0, 0, 0, () => rathaus(b));
  b.at(6.03, 0, -3.4, 0, () => haeuschen(b));
  b.at(KIRCHE, 0, KZ, 0, () => kirche(b));
  b.at(26.46, 0, KZ, 0, () => palast(b));
})), FARBE.kirche);

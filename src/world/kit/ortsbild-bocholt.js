// Bocholt, das Historische Rathaus am Markt, direkt hinter dem Europabrunnen: niederländische Renaissance aus Ziegeln und hellem
// Sandstein, 1618 bis 1624 gebaut. Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { BACKSTEINE, DECKE, FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { ngon, spire } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { figur, obelisk, volute } from './ortsbild-muenster.js';

const ZIEGEL = mix(BACKSTEINE.gracht[2], mix(FASSADE.rosenstein, STEIN.bruch, 0.5), 0.3); // die Schauseite
const SEITE = mix(BACKSTEINE.gracht[0], STEIN.bruch, 0.5); // die Giebelseiten sind dunkler gebrannt
const KIRCHE = mix(STEIN.gelbsand, STEIN.bruch, 0.22); // St. Georg dahinter
const FARBE = {
  hell: mix(STEIN.hellsand, FASSADE.weiss, 0.5), relief: mix(STEIN.hellsand, STEIN.bruch, 0.22), sims: mix(STEIN.hellsand, STEIN.bruch, 0.5), bogen: mix(BACKSTEINE.backstein[1], ZIEGEL, 0.35),
  dach: mix(DECKE.pech, P.ink, 0.42), innen: mix(FASSADE.weiss, STEIN.bruch, 0.3), sockel: mix(STEIN.gelbsand, STEIN.bruch, 0.3), holz: mix(FASSADE.nussbaum, STEIN.gelbsand, 0.3),
  glas: mix(P.petrol, STEIN.schiefer, 0.45), tief: mix(DUNKEL, STEIN.bruch, 0.12), stufe: mix(STEIN.schiefer, STEIN.bruch, 0.4), eisen: mix(P.darkMetal, P.ink, 0.4), kupfer: mix(DECKE.kupfer, DECKE.blechgruen, 0.45),
};
const FLACH = { caps: 'f', sides: false };

const [B, T, FELD] = [13, 12, 3.1]; // halbe Breite, Tiefe, Breite einer Achse
const ACHSEN = [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map(i => i * FELD);
const PFEILER = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => i * FELD);
const [H1, H2, H3] = [5.2, 8.8, 11.8]; // Gesimse über der Bogenhalle und den beiden Stockwerken
const FIRST = 19.2;
const HALLE = 3.2; // Tiefe der Bogenhalle
const BODEN = 0.3;

/** Kreuzfenster mit Bleiglas in breitem Rahmen, darüber ein Entlastungsbogen aus Ziegeln mit Schlussstein. */
function kreuzfenster(b, x, y, h, bogen = true) {
  const { F, lod } = b;
  const { hell, glas } = FARBE;
  const w = 1.42;
  F.box(x, y - 0.12, 0.03, w + 0.4, h + 0.3, 0.06, hell, { skip: 'k', bottom: !lod });
  const [t, u] = [(w - 0.12) / 2, h * 0.5];
  if (lod) for (const s of [-1, 1]) F.rect(x + s * (t / 2 + 0.06), y, 0.07, t, h, glas);
  else for (const s of [-1, 1]) for (const [v, hh] of [[y, u - 0.07], [y + u + 0.05, h - u - 0.05]]) F.rect(x + s * (t / 2 + 0.06), v, 0.07, t, hh, glas);
  if (!bogen) return;
  const [y0, n, r] = [y + h + 0.24, lod ? 3 : 6, 1.08];
  const oben = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [x - r * Math.cos(a), y0 + 0.44 * Math.sin(a)]; });
  const unten = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [x - (r - 0.3) * Math.cos(a), y0 + 0.2 * Math.sin(a)]; });
  F.extrude([...oben, ...unten], 0.012, 0.03, FARBE.bogen, FLACH);
  if (lod) return;
  F.box(x, y0 + 0.16, 0.05, 0.2, 0.32, 0.1, hell, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.box(x + s * (r - 0.14), y0 - 0.02, 0.03, 0.34, 0.22, 0.06, hell, { skip: 'k', bottom: true });
}

/** Ein Pilaster der oberen Geschosse: unten schmal, oben breiter, mit Kopfstück. */
function herme(b, x, y0, y1) {
  const { F, lod } = b;
  F.frust(x, y0, 0.07, 0.22, 0.14, 0.34, 0.2, y1 - y0 - 0.3, FARBE.hell, { skip: 'kb' });
  F.box(x, y1 - 0.32, 0.11, 0.42, 0.32, 0.22, FARBE.hell, { skip: 'k', bottom: true });
  if (!lod) F.box(x, y0 + (y1 - y0) * 0.55, 0.12, 0.4, 0.14, 0.22, FARBE.relief, { skip: 'k', bottom: true });
}

/** Die offene Bogenhalle auf ihren neun Pfeilern. */
function bogenhalle(b) {
  const { F, lod } = b;
  const { hell, relief, innen, sockel, holz, tief, sims } = FARBE;
  const n = lod ? 5 : 10;
  const [w, h, dick] = [2.5, 4.02, 0.7];
  const oben = 4.56;
  const wand = (von, bis, mitten, breit, hoch) => {
    const pts = [[von, oben], [von, BODEN]];
    for (const m of mitten) { const [l, r, ...bogen] = arch(m, breit, BODEN, hoch, n); pts.push(l, ...bogen.reverse(), r); }
    return [...pts, [bis, BODEN], [bis, oben]];
  };
  F.extrude(wand(-B, B, ACHSEN, w, h), -dick, 0, hell, { g: [0.94, 1.02] });
  for (const s of [-1, 1]) b.at(s * B, 0, -HALLE / 2, (s * Math.PI) / 2, () => {
    F.extrude(wand(-HALLE / 2, HALLE / 2 - dick + 0.02, [-0.35], 1.96, 3.86).map(([x, y]) => [-s * x, y]), -0.55, 0, hell);
  });
  // Säulen vor den Pfeilern, mit Sockel und Zierband
  for (const x of PFEILER) {
    F.box(x, 0, 0.18, 0.78, 1.35, 0.44, hell, { skip: 'kb' });
    F.cyl(x, 1.35, 0.12, 0.25, 0.22, 2.85, hell, { seg: lod ? 6 : 10, top: false });
    F.box(x, 4.2, 0.17, 0.62, 0.3, 0.42, hell, { skip: 'k', bottom: true });
    if (lod) continue;
    F.box(x, 1.28, 0.2, 0.88, 0.12, 0.52, sims, { skip: 'k', bottom: true });
    F.cyl(x, 1.5, 0.12, 0.3, 0.29, 0.95, relief, { seg: 10 });
  }
  if (!lod) for (const x of ACHSEN) {
    // Kämpfer, Bogenrand und Schlussstein
    for (const s of [-1, 1]) F.box(x + s * (w / 2 - 0.06), BODEN + h - w / 2 - 0.12, -0.12, 0.28, 0.2, 0.4, sims, { skip: 'k', bottom: true });
    const rund = r => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [x + r * Math.cos(a), BODEN + h - w / 2 + r * Math.sin(a)]; });
    F.extrude([...rund(w / 2 + 0.2), ...rund(w / 2 + 0.02).reverse()], 0, 0.06, hell, { caps: 'f' });
    F.box(x, BODEN + h - 0.1, 0.07, 0.26, 0.42, 0.14, relief, { skip: 'k', bottom: true });
  }
  // Innen: weiße Wand über einem Sockel aus Quadern, Holzfenster und zwei Türen, davor eine Stufe
  F.box(0, 0, -HALLE / 2 + 0.25, 2 * B + 0.5, BODEN, HALLE + 0.7, FARBE.stufe);
  F.box(0, 4.62, -HALLE / 2 - 0.1, 2 * B - 1, 0.2, HALLE - 0.7, innen, { bottom: true });
  F.rect(0, 1.55, -HALLE + 0.02, 2 * B - 0.9, 3.2, innen);
  F.box(0, BODEN, -HALLE + 0.05, 2 * B - 1, 1.25, 0.1, sockel, { skip: 'kb' });
  b.at(0, 0, -HALLE + 0.03, 0, () => {
    for (const [i, x] of ACHSEN.entries()) {
      const tuer = i === 3 || i === 5;
      if (i === 7) { // der Aushang
        F.box(x, 1.75, 0.05, 1.1, 0.95, 0.1, holz, { skip: 'k', bottom: true });
        F.rect(x, 1.83, 0.11, 0.94, 0.79, FASSADE.weiss);
        continue;
      }
      const [y, hh, ww] = tuer ? [BODEN, 3.3, 1.35] : [1.62, 2.1, 1.3];
      F.box(x, y, 0.09, ww + 0.26, hh + 0.13, 0.18, holz, { skip: 'k', bottom: true });
      F.rect(x, y + (tuer ? 0 : 0.12), 0.19, ww, hh - (tuer ? 0 : 0.12), tief);
      if (lod) continue;
      if (tuer) F.box(x, y + 2.35, 0.2, ww, 0.1, 0.04, holz, { skip: 'k', bottom: true });
      else {
        F.box(x, y + 0.12, 0.2, 0.09, hh - 0.12, 0.04, holz, { skip: 'kb' });
        F.box(x, y + 1.05, 0.2, ww, 0.09, 0.04, holz, { skip: 'k', bottom: true });
      }
    }
  });
}

/** Der Erker an der zweiten Achse: Brüstung mit Relief, zwei Rundbogenfenster, darüber ein Zieraufsatz. */
function erker(b, x) {
  const { F, lod } = b;
  const { hell, relief, sims, glas } = FARBE;
  const [w, t, y0] = [3.06, 0.62, 4.72];
  F.box(x, y0, t / 2, w, 1, t, relief, { skip: 'k', bottom: true });
  F.box(x, y0 + 1, t / 2 + 0.05, w + 0.22, 0.16, t + 0.12, sims, { skip: 'k', bottom: true });
  F.box(x, y0 + 1.16, t / 2, w, 3.02, t, hell, { skip: 'kb' });
  F.box(x, 8.86, t / 2 + 0.05, w + 0.22, 0.18, t + 0.12, sims, { skip: 'k', bottom: true });
  b.at(x, 0, t, 0, () => {
    for (const s of [-1, 1]) F.extrude(arch(s * 0.68, 0.96, 6.02, 1.95, lod ? 4 : 8), 0.014, 0.02, glas, FLACH);
    F.extrude(ngon(lod ? 6 : 12, 1).map(([px, pz]) => [px * 0.62, 8.42 + pz * 0.26]), 0.012, 0.03, ZIEGEL, FLACH);
    if (lod) return;
    for (const s of [-1, 1]) {
      F.box(s * 0.68, 6.02, 0.035, 0.07, 1.93, 0.05, FARBE.eisen, { skip: 'kb' });
      F.box(s * 0.68, 6.95, 0.035, 0.94, 0.07, 0.05, FARBE.eisen, { skip: 'k', bottom: true });
    }
    for (const d of [-1.4, 0, 1.4]) {
      F.frust(d, 5.95, 0.06, 0.2, 0.12, 0.3, 0.2, 2.1, relief, { skip: 'kb' });
      F.frust(d, y0 - 0.5, -0.16, 0.24, 0.24, 0.36, 0.46, 0.6, relief, { bottom: true });
    }
    // Relief in der Brüstung: das Wappen in der Mitte, Ranken daneben
    F.extrude(ngon(10, 0.36).map(([px, pz]) => [px, y0 + 0.5 + pz]), 0, 0.09, hell, { caps: 'f' });
    F.box(0, y0 + 0.28, 0.1, 0.09, 0.44, 0.05, relief, { skip: 'k', bottom: true });
    F.box(0, y0 + 0.47, 0.1, 0.4, 0.09, 0.05, relief, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) for (const [d, y, r] of [[0.62, 0.32, 0.17], [0.86, 0.66, 0.2], [1.2, 0.36, 0.2]]) F.extrude(ngon(6, r).map(([px, pz]) => [s * d + px, y0 + y + pz]), 0, 0.06, hell, { caps: 'f' });
    // Ranken neben dem ovalen Ziegelfeld
    for (const s of [-1, 1]) F.extrude(ngon(6, 0.24).map(([px, pz]) => [s * 1 + px, 8.42 + pz]), 0, 0.07, relief, { caps: 'f' });
  });
  for (const s of lod ? [] : [-1, 0, 1]) obelisk(b, x + s * 1.4, 9.04, t - 0.12, 0.62, hell, hell);
}

/** Steinernes Bild im Giebel: der heilige Georg zu Pferd über dem Drachen, links und rechts ein Löwe. */
function georg(b, y) {
  const { F } = b;
  const { hell } = FARBE;
  const bild = (pts, z = 0.09) => F.extrude(pts.map(([px, py]) => [px, y + py]), 0, z, hell, { caps: 'f' });
  // Pferd, es steigt nach links
  bild([[0.62, 0.12], [0.5, 0.5], [0.55, 0.72], [0.2, 0.84], [-0.1, 0.92], [-0.28, 1.2], [-0.5, 1.14], [-0.46, 1], [-0.3, 0.92], [-0.42, 0.62], [-0.3, 0.52], [-0.05, 0.56], [0.22, 0.5], [0.3, 0.12]]);
  bild([[0.24, 0.8], [0.3, 1.22], [0.1, 1.36], [-0.04, 1.2], [0.02, 0.8]], 0.14); // der Reiter
  bild([[-0.75, 0.6], [0.35, 1.12], [0.35, 1.06], [-0.75, 0.54]], 0.12); // die Lanze
  bild([[-0.88, 0.1], [0.2, 0.1], [0.05, 0.3], [-0.3, 0.42], [-0.62, 0.36], [-0.72, 0.6], [-0.9, 0.52], [-0.8, 0.34]]); // der Drache
  for (const s of [-1, 1]) bild([[1.32, 0.1], [1.42, 0.5], [1.3, 0.95], [1.36, 1.2], [1.16, 1.34], [1.04, 1.16], [1.1, 0.95], [0.94, 0.72], [1.06, 0.62], [1, 0.12]].map(([px, py]) => [s * px, py]));
}

/** Das Zwerchhaus über den beiden mittleren Achsen mit dem Ziergiebel aus Sandstein. */
function zwerchgiebel(b) {
  const { F, lod } = b;
  const { hell, relief, sims } = FARBE;
  const [halb, y1, y2, y3] = [3.3, 14.6, 16.9, 18.45];
  const tief = (y1 - H3) / ((FIRST - H3) / (T / 2)) + 1.6; // so weit reicht es in das Dach hinein
  F.box(0, H3, -tief / 2, 2 * halb, y1 - H3, tief, ZIEGEL, { skip: 'btk' });
  b.gable(0, y1, -tief / 2 - 0.9, 2 * halb - 0.1, tief + 0.8, 2.1, FARBE.dach, { axis: 'z', og: 0.06, oe: 0.1, ridge: false });
  for (const y of [12.95, 14.02]) F.rect(0, y, 0.02, 2 * halb, 0.13, hell);
  for (const x of [-FELD / 2, FELD / 2]) kreuzfenster(b, x, H3 + 0.42, 1.68);
  for (const x of [-FELD, 0, FELD]) herme(b, x, H3 + 0.05, y1);
  F.box(0, y1 - 0.02, -0.2, 2 * halb + 0.3, 0.24, 1, sims, { bottom: true });
  // Das Feld mit dem Relief
  const mitte = 1.72;
  F.box(0, y1 + 0.2, -0.24, 2 * mitte, y2 - y1 - 0.2, 0.48, relief, { skip: 'b' });
  for (const s of [-1, 1]) F.box(s * (mitte - 0.1), y1 + 0.2, 0.02, 0.3, y2 - y1 - 0.8, 0.2, hell, { skip: 'kb' });
  if (!lod) georg(b, y1 + 0.24);
  F.box(0, y2 - 0.64, -0.2, 2 * mitte + 0.36, 0.18, 0.86, sims, { bottom: true });
  F.box(0, y2 - 0.08, -0.2, 2 * mitte + 0.4, 0.18, 0.9, sims, { bottom: true });
  if (!lod) for (const [x, w] of [[-1.05, 0.9], [0, 0.6], [1.05, 0.9]]) F.box(x, y2 - 0.42, 0.02, w, 0.26, 0.06, hell, { skip: 'k', bottom: true });
  // Oberes Feld mit Wappen, darüber der runde Aufsatz mit Muschel und die Figur
  F.box(0, y2 + 0.1, -0.24, 1.36, y3 - y2 - 0.1, 0.46, relief, { skip: 'b' });
  for (const s of [-1, 1]) F.box(s * 0.56, y2 + 0.1, 0.02, 0.2, y3 - y2 - 0.1, 0.18, hell, { skip: 'kb' });
  if (!lod) {
    F.extrude([[-0.3, 1.1], [-0.3, 0.55], [0, 0.22], [0.3, 0.55], [0.3, 1.1]].map(([px, py]) => [px, y2 + py]), 0, 0.09, hell, { caps: 'f' });
    F.box(0, y2 + 1.14, 0.05, 0.4, 0.26, 0.1, hell, { skip: 'k', bottom: true });
  }
  F.box(0, y3 - 0.04, -0.2, 1.8, 0.16, 0.8, sims, { bottom: true });
  const kappe = (r, h) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [r * Math.cos(a), y3 + 0.12 + h * Math.sin(a)]; });
  F.extrude(kappe(0.86, 0.6), -0.5, 0.08, hell);
  if (!lod) F.extrude(kappe(0.6, 0.38), 0.08, 0.13, relief, { caps: 'f' });
  F.box(0, y3 + 0.66, -0.2, 0.6, 0.34, 0.5, hell, { bottom: true });
  figur(b, 0, y3 + 1, -0.2, 1.35, relief);
  if (!lod) F.rod([-0.3, y3 + 1.5, -0.08], [-0.36, y3 + 2.75, -0.08], 0.035, FARBE.eisen, { seg: 4, caps: true });
  for (const s of [-1, 1]) {
    volute(b, s * halb, H3 + 1.2, 1.35, 1.5, s, hell, relief);
    volute(b, s * mitte, y1 + 0.22, 1.35, 1.6, s, hell, relief);
    volute(b, s * 0.68, y2 + 0.1, 0.98, 1.3, s, hell, relief);
    for (const [x, y, h] of [[FELD, y1 + 0.2, 1.7], [mitte - 0.05, y2 + 0.1, 1.75]]) {
      F.box(s * x, y, -0.12, 0.5, 0.42, 0.5, hell, { skip: 'b' });
      obelisk(b, s * x, y + 0.42, -0.12, h - 0.42, hell, FARBE.eisen);
    }
    figur(b, s * (halb + 1.55), H3 + 1.2, -0.06, 1.15, relief);
  }
}

/** Die Schauseite über der Bogenhalle: Ziegel mit Bändern aus Sandstein, zwei Reihen Kreuzfenster, oben die Brüstung. */
function schauseite(b) {
  const { F, lod } = b;
  const { hell, relief, sims } = FARBE;
  F.rect(0, 4.56, 0, 2 * B, H3 - 4.56, ZIEGEL);
  // Bänder, sie laufen hinter Fenstern und Pilastern durch
  for (const y of [4.56, 6.55, 7.86, 9.92, 10.98]) F.rect(0, y, 0.02, 2 * B, y < 5 ? 0.12 : 0.14, hell);
  for (const [i, x] of ACHSEN.entries()) {
    if (i !== 1) kreuzfenster(b, x, 5.5, 2.3);
    kreuzfenster(b, x, 9.16, 1.78);
    if (!lod) F.box(x, 4.68, 0.03, 0.44, 0.48, 0.06, hell, { skip: 'kb' });
  }
  for (const x of PFEILER) {
    F.box(x, 4.5, 0.1, 0.5, H1 - 4.5, 0.24, hell, { skip: 'kb' });
    // im ersten Stock runde Säulen, darüber Hermen
    F.box(x, H1 + 0.18, 0.14, 0.52, 0.26, 0.3, hell, { skip: 'k', bottom: true });
    F.cyl(x, H1 + 0.44, 0.06, 0.19, 0.17, 2.24, hell, { seg: lod ? 5 : 8, top: false });
    F.box(x, 7.86, 0.12, 0.48, 0.26, 0.28, hell, { skip: 'k', bottom: true });
    F.box(x, 8.12, 0.1, 0.4, H2 - 8.12, 0.22, relief, { skip: 'kb' });
    herme(b, x, H2 + 0.2, H3 - 0.1);
  }
  // Eckquader: heller Stein, dazwischen kurze Stücke Ziegel
  for (const s of [-1, 1]) {
    F.rect(s * (B - 0.19), 4.68, 0.026, 0.38, H3 - 4.68, hell);
    if (!lod) for (let y = 4.95; y < H3 - 0.4; y += 0.52) F.rect(s * (B - 0.16), y, 0.034, 0.2, 0.17, ZIEGEL);
  }
  F.box(0, H1, 0.02, 2 * B + 0.24, 0.18, 0.56, sims, { bottom: true });
  F.box(0, H2, 0.02, 2 * B + 0.2, 0.18, 0.5, sims, { bottom: true });
  F.box(0, H3 - 0.06, 0, 2 * B + 0.36, 0.2, 0.8, sims, { bottom: true });
  // Die Brüstung vor dem Dach, das Zwerchhaus teilt sie
  const [i0, i1, y0, y1] = [3.36, B, H3 + 0.14, H3 + 1.2];
  for (const s of [-1, 1]) {
    const [m, l] = [(s * (i0 + i1)) / 2, i1 - i0];
    F.box(m, y1 - 0.14, 0.06, l, 0.14, 0.42, hell, { bottom: true });
    F.box(m - s * 0.01, y0, 0.06, l - 0.02, 0.1, 0.4, hell);
    const n = 18;
    for (let i = 0; i < n; i++) F.frust(s * (i0 + ((i + 0.5) * l) / n), y0 + 0.1, 0.06, 0.15, 0.2, 0.25, 0.26, y1 - y0 - 0.24, hell, { skip: 'b' });
  }
  if (!lod) for (let i = 0; i < 40; i++) {
    const x = -B + 0.4 + (i * (2 * B - 0.8)) / 39;
    F.box(x, H3 - 0.32, 0.12, 0.22, 0.27, 0.26, relief, { skip: 'k', bottom: true });
  }
  erker(b, ACHSEN[1]);
}

/** Einer der beiden Giebel zur Seite, mit Voluten, Obelisken und der Wetterfahne. x läuft an der Wand entlang, 0 ist der First. */
function seitengiebel(b, s) {
  const { F, lod } = b;
  const { hell, sims, glas, eisen, tief } = FARBE;
  const halb = T / 2;
  const kante = [[halb, H3], [halb, 12.35], [5.5, 12.35], [5.68, 12.8], [5.52, 13.35], [5.1, 13.78], [4.62, 13.95], [4.36, 14.32], [4.12, 14.52], [3.92, 14.95], [3.62, 15.4], [3.47, 15.95], [3.5, 16.3], [3.8, 16.32], [3.8, 16.62], [2.98, 16.62], [2.92, 17.05], [2.52, 17.5], [1.75, 17.8], [1.24, 18.3], [1.04, 19.1], [0.82, 19.35], [0.82, 21]];
  const rechts = lod ? kante.filter((_, i) => ![4, 6, 8, 10, 17].includes(i)) : kante;
  F.extrude(outline(rechts), -0.5, 0, SEITE);
  // Rand aus Sandstein, er steht auf beiden Seiten ein wenig vor
  const rand = rechts.slice(2);
  for (const q of [-1, 1]) {
    const innen = rand.map(([x, y], i) => { const [a, c] = [rand[Math.max(0, i - 1)], rand[Math.min(rand.length - 1, i + 1)]]; const [dx, dy] = [c[0] - a[0], c[1] - a[1]]; const l = Math.hypot(dx, dy) || 1; return [x - (dy / l) * 0.24, y + (dx / l) * 0.24]; });
    const band = [...rand, ...innen.reverse()].map(([x, y]) => [q * x, y]);
    for (const [z0, z1] of [[-0.56, -0.5], [0, 0.06]]) F.extrude(band, z0, z1, hell, { caps: 'fb' });
  }
  F.box(0, 12.2, -0.25, 2 * halb + 0.1, 0.16, 0.7, sims, { bottom: true });
  F.box(0, 16.42, -0.25, 7.9, 0.18, 0.72, sims, { bottom: true });
  for (const q of [-1, 1]) {
    for (const [x, y, h] of [[5.8, 12.36, 1.9], [3.5, 16.62, 1.9]]) {
      F.box(q * x, y, -0.25, 0.46, 0.4, 0.5, hell, { skip: 'b' });
      obelisk(b, q * x, y + 0.4, -0.25, h - 0.4, hell, eisen);
    }
  }
  // Der gemauerte Aufsatz auf dem First: Ecken aus Sandstein, kleiner Giebel, Figur und Wetterfahne
  F.box(0, 19.35, -0.4, 1.5, 1.75, 1.1, SEITE, { skip: 'b' });
  for (const q of [-1, 1]) for (const z of [-0.88, 0.08]) F.box(q * 0.68, 19.34, z, 0.24, 1.76, 0.24, hell, { skip: 'b' });
  F.box(0, 21.1, -0.4, 1.9, 0.2, 1.5, sims, { bottom: true });
  b.gable(0, 21.3, -0.4, 1.7, 1.3, 0.55, hell, { axis: 'z', ridge: false, og: 0.06, oe: 0.04 });
  F.extrude([[-0.85, 21.3], [0.85, 21.3], [0, 21.84]], -1, 0.2, hell);
  figur(b, 0, 21.7, -0.4, 1.2, FARBE.relief);
  F.rod([0, 22.8, -0.4], [0, 26.2, -0.4], 0.06, eisen, { seg: lod ? 4 : 6, caps: true });
  b.at(0, 0, -0.4, -s * Math.PI / 2, () => {
    F.extrude([[-1.05, 25.2], [0, 25.24], [0, 25.6], [-1.05, 25.62], [-0.8, 25.41]], -0.03, 0.03, FARBE.kupfer);
    F.box(0.28, 25.38, 0, 0.5, 0.06, 0.06, eisen, { bottom: true });
    if (!lod) for (const y of [23.3, 23.85, 24.4, 24.9]) F.box(0, y, 0, 0.42, 0.09, 0.09, eisen, { bottom: true });
  });
  F.rod([0, 22.9, -0.45], [0, FIRST + 0.15, -3.6], 0.045, eisen, { seg: 4 });
  if (!lod) for (const t of [0.25, 0.5, 0.75]) F.box(0, 22.9 + (FIRST - 22.75) * t - 0.12, -0.45 - 3.15 * t, 0.3, 0.26, 0.3, eisen, { bottom: true });
  // Fenster und Luken
  b.at(0, 0, 0.004, 0, () => {
    const offen = (x, y, w, h) => { F.box(x, y - 0.14, 0.03, w + 0.32, h + 0.28, 0.06, hell, { skip: 'k', bottom: true }); F.rect(x, y, 0.07, w, h, glas); };
    offen(0, 12.75, 0.72, 1.75);
    if (!lod) for (const y of [12.6, 13.6]) F.box(0, y, 0.04, y > 13 ? 1.7 : 1.1, 0.14, 0.09, hell, { skip: 'k', bottom: true });
    for (const q of [-1, 1]) {
      offen(q * 3, 12.62, 0.6, 0.78);
      if (!lod) F.extrude(ngon(8, 0.36).map(([px, pz]) => [q * 1.75 + px, 15.45 + pz]), 0, 0.04, hell, { caps: 'f' });
      if (!lod) F.extrude(ngon(8, 0.18).map(([px, pz]) => [q * 1.75 + px, 15.45 + pz]), 0.044, 0.05, tief, FLACH);
    }
  });
}
const outline = rechts => [...rechts.map(([x, y]) => [-x, y]), ...[...rechts].reverse()];

/** Seitenwand: dunkler Ziegel mit Gesimsen, wenigen Fenstern und den Köpfen der Maueranker. */
function seitenwand(b, s) {
  const { F, lod } = b;
  const { hell, sims, glas, eisen } = FARBE;
  const an = z => -s * (z + T / 2); // z der Welt als x an dieser Wand
  F.rect(an(-HALLE - (T - HALLE) / 2), 0, 0, T - HALLE, 4.56, SEITE);
  F.rect(0, 4.56, 0, T, H3 - 4.56, SEITE);
  for (const [y, h] of [[H1, 0.18], [H2, 0.18], [H3 - 0.06, 0.2]]) F.box(0, y, 0.05, T, h, 0.14, sims, { skip: 'k', bottom: true });
  for (const y of [4.56, 7.86, 10.98]) F.rect(0, y, 0.02, T, 0.13, hell);
  const fenster = (x, y, w, h, scheibe) => {
    F.box(x, y - 0.14, 0.03, w + 0.32, h + 0.28, 0.06, hell, { skip: 'k', bottom: true });
    if (lod || w < 1) F.rect(x, y, 0.07, w, h, scheibe);
    else for (const q of [-1, 1]) for (const [v, hh] of [[y, h * 0.47], [y + h * 0.53, h * 0.47]]) F.rect(x + q * (w / 4 + 0.03), v, 0.07, w / 2 - 0.06, hh, scheibe);
  };
  fenster(an(-5), 1.6, 1.3, 2.2, glas);
  // Im ersten und zweiten Stock sind die Fenster zugemauert, nur ihre Rahmen stehen noch
  for (const [z, w] of [[-2, 1.3], [-9.6, 0.85]]) {
    fenster(an(z), 5.5, w, 2.25, SEITE);
    fenster(an(z), 9.16, w, 1.6, SEITE);
  }
  if (!lod) for (const y of [4.98, 8.42, 11.45]) for (const z of [-1, -4.3, -7.7, -11]) {
    F.box(an(z), y - 0.36, 0.05, 0.1, 0.78, 0.1, eisen, { skip: 'k', bottom: true });
    F.box(an(z), y, 0.06, 0.74, 0.1, 0.1, eisen, { skip: 'k', bottom: true });
  }
}

/** Der Turmhelm von St. Georg, der hinter dem Dach aufragt. */
function georgskirche(b) {
  const { F, lod } = b;
  F.box(0, 0, 0, 3.6, 21, 3.4, KIRCHE, { g: [0.94, 1.02], skip: 'b' });
  F.box(0, 20.9, 0, 3.9, 0.3, 3.7, FARBE.sims, { bottom: true });
  b.dach(() => spire(F, ngon(8, 1.75, Math.PI / 8), 21.2, 31, FARBE.kupfer));
  F.rod([0, 30.4, 0], [0, 32.6, 0], 0.06, FARBE.eisen, { seg: lod ? 4 : 6, caps: true });
  F.box(0, 31.9, 0, 0.62, 0.09, 0.09, FARBE.eisen, { bottom: true });
  if (!lod) F.box(0, 32.5, 0, 0.3, 0.3, 0.12, P.gold, { bottom: true });
}

const VORN = -0.95; // die Schauseite, davor stehen Stufe, Säulen und Erker
export const rathausBocholt = quader(klinker(bauwerk(27, 18, 32.8, b => {
  const { F } = b;
  b.at(0, 0, VORN, 0, () => {
    bogenhalle(b);
    schauseite(b);
    zwerchgiebel(b);
    for (const s of [-1, 1]) {
      b.at(s * B, 0, -T / 2, (s * Math.PI) / 2, () => { seitenwand(b, s); seitengiebel(b, s); });
    }
    // Rückwand glatt aus Ziegeln, sie steht dicht vor St. Georg
    b.at(0, 0, -T, Math.PI, () => F.rect(0, 0, 0, 2 * B, H3, SEITE));
    F.box(0, 0, -HALLE - 0.05, 2 * B - 0.9, 4.7, 0.1, FARBE.innen, { skip: 'tb' });
    b.gable(0, H3 + 0.1, -T / 2, 2 * B - 0.98, T - 0.3, FIRST - H3 - 0.1, FARBE.dach, { axis: 'x', og: 0, oe: 0.05 });
    b.at(-3.6, 0, -T - 2.2, 0, () => georgskirche(b));
  });
}), ZIEGEL, SEITE), KIRCHE);

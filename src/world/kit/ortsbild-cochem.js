// Cochem, der Marktplatz, wie man ihn hinter dem Martinsbrunnen sieht: fünf Häuser in einer Reihe, das gelbe an der Ecke, das schwarz-weiße
// mit den Glocken im Giebel, das schmale mit dem goldbraunen Stockwerk, das graugrüne mit dem geschweiften Giebel und noch ein gelbes.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, die Vorderwände stehen unten bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { circle, loft } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { fenster } from './ortsbild-goerlitz.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { brett, pfosten, riegel, strebe } from './ortsbild-fritzlar.js';
import { beidseits, flach, raute } from './ortsbild-landsberg.js';

const FARBE = {
  weiss: PUTZ.weiss[0], creme: mix(PUTZ.hell[1], PUTZ.nord[1], 0.22), gelb: mix(PUTZ.ocker[0], LACK.sonne, 0.6), hellgelb: mix(PUTZ.nord[1], PUTZ.ocker[0], 0.2), graugruen: mix(PUTZ.britisch[4], PUTZ.bunt[2], 0.25),
  braun: mix(HOLZ.schwarz, HOLZ.dunkel, 0.3), rotbraun: mix(HOLZ.laerche, HOLZ.schwarz, 0.35), weinrot: mix(HOLZ.schwarz, LACK.weinrot, 0.18), schwarz: mix(LACK.graphit, FASSADE.schiefer, 0.45), blaugrau: mix(LACK.taube, LACK.graphit, 0.5),
  schiefer: mix(DECKE.schiefer, LACK.graphit, 0.5), gold: mix(LACK.ocker, HOLZ.honig, 0.45), goldbraun: mix(LACK.ocker, STEIN.bruch, 0.5), ranke: mix(HOLZ.dunkel, HOLZ.braun, 0.3),
  holz: mix(FASSADE.weiss, FASSADE.frost, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), rahmen: mix(FASSADE.zink, LACK.taube, 0.3), stein: mix(STEIN.bruch, FASSADE.kalk, 0.2), basalt: mix(STEIN.schiefer, FASSADE.anthrazit, 0.5),
  bronze: mix(STEIN.bruch, HOLZ.teer, 0.35), metall: mix(FASSADE.beton, FASSADE.stahl, 0.35), tuerkis: LACK.tuerkis, haut: PUTZ.stuck[3], eisen: mix(P.darkMetal, P.ink, 0.4),
  markise: mix(LACK.weinrot, HOLZ.schwarz, 0.4), rot: mix(LACK.geranie, LACK.weinrot, 0.25), oliv: mix(HOLZ.grau, LACK.ocker, 0.3),
};
const S = 1.1;
const TIEF = 11; // Tiefe der Häuser
const FLACH = { caps: 'f', sides: false };

// ---- Gemeinsames --------------------------------------------------------------------------------------------------------------------
/** Gebogenes Holz von (x0, y0) nach (x1, y1), bauch: so weit biegt es sich nach links (von unten gesehen), w: Breite. */
function krumm(b, [x0, y0], [x1, y1], bauch, farbe, w = 0.2) {
  const n = b.lod ? 2 : 6;
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(y0 - y1) / l, (x1 - x0) / l];
  const punkt = (t, d) => { const q = 4 * t * (1 - t) * bauch + d; return [x0 + (x1 - x0) * t + nx * q, y0 + (y1 - y0) * t + ny * q]; };
  const seite = d => Array.from({ length: n + 1 }, (_, i) => punkt(i / n, d));
  b.F.extrude([...seite(w / 2), ...seite(-w / 2).reverse()], 0, 0.034, farbe, FLACH);
}
/** Weißes Fenster in seinem Rahmen. rand: Breite des Rahmens */
const licht = (b, x, y, w, h, rahmen, rand, quer = 1) => fenster(b, x, y, w, h, { rahmen, rand, holz: FARBE.holz, quer });
/** Markise: hängt bei y an der Wand, ragt vor hinaus und fällt dabei um fall, vorn ein kurzer Behang. */
function markise(b, x, y, w, vor, fall, farbe) {
  b.at(x, 0, 0, Math.PI / 2, () => b.F.extrude([[-0.02, y], [-0.02, y - 0.07], [-vor, y - fall - 0.07], [-vor, y - fall]], -w / 2, w / 2, farbe, { bottom: true }));
  b.F.box(x, y - fall - 0.26, vor + 0.005, w - 0.02, 0.24, 0.05, farbe, { bottom: true });
}
/** Satteldach mit dem First nach hinten: Traufen bei x0 und x1 auf Höhe t, First über der Mitte. */
function giebeldach(b, x0, x1, t, first, z) {
  const mitte = (x0 + x1) / 2;
  b.dach(() => {
    b.F.quad([x1, t, z], [x1, t, -TIEF - 0.2], [mitte, first, -TIEF - 0.2], [mitte, first, z], FARBE.schiefer);
    b.F.quad([x0, t, -TIEF - 0.2], [x0, t, z], [mitte, first, z], [mitte, first, -TIEF - 0.2], FARBE.schiefer);
  });
}
const wandlinks = (b, x, y0, y1, z0, z1, farbe) => b.at(x, 0, (z0 + z1) / 2, -Math.PI / 2, () => b.F.rect(0, y0, 0, z1 - z0, y1 - y0, farbe));
const wandrechts = (b, x, y0, y1, z0, z1, farbe) => b.at(x, 0, (z0 + z1) / 2, Math.PI / 2, () => b.F.rect(0, y0, 0, z1 - z0, y1 - y0, farbe));
const hinten = (b, pts, farbe) => b.at(0, 0, -TIEF, Math.PI, () => b.F.extrude(pts, -0.02, 0, farbe, FLACH));

// ---- 1: das gelbe Haus an der Ecke -----------------------------------------------------------------------------------------------------
const ECKE = { mitte: -14.6, r: 5.1, stock: [3.75, 6.8], traufe: 9.8, first: 17 };
function eckhaus(b) {
  const { F, G, lod } = b;
  const { weiss, gelb, braun, weinrot, schiefer, rahmen, glas, tief, holz, basalt, tuerkis, gold, haut } = FARBE;
  const { r, stock: Y, traufe, first } = ECKE;
  const VOR = 0.16; // Überstand der oberen Stockwerke
  // unten: die Ecke ist abgeschrägt, dort liegt die Tür
  loft(F, [[[[-r, -TIEF], [-r, -1.7], [-3.4, 0], [r, 0], [r, -TIEF]], 0], [[[-r, -TIEF], [-r, -1.7], [-3.4, 0], [r, 0], [r, -TIEF]], Y[0] - 0.02]], gelb);
  const scheiben = (x, w, n) => {
    F.box(x, 0, 0.03, w + 0.2, 0.62, 0.1, basalt, { skip: 'kb' });
    F.rect(x, 0.6, 0.02, w, 2.5, weinrot);
    for (let i = 0; i < n; i++) {
      const [q, m] = [w / n, x - w / 2 + ((i + 0.5) * w) / n];
      F.rect(m, 0.72, 0.036, q - 0.18, 0.5, holz);
      G.rect(m, 1.3, 0.036, q - 0.18, 1.1, glas, { licht: true });
      G.rect(m, 2.48, 0.036, q - 0.18, 0.52, glas, { licht: true });
    }
  };
  scheiben(0.9, 7.7, 6);
  b.at(-r, 0, -4.4, -Math.PI / 2, () => scheiben(0, 3.6, 3));
  b.at((-r - 3.4) / 2, 0, -0.85, -Math.PI / 4, () => {
    F.rect(0, 0.05, 0.02, 1.9, 3.05, weinrot);
    F.rect(0, 0.3, 0.036, 1.5, 2.65, tief);
    F.box(0, 0, 0.2, 2, 0.3, 0.44, basalt, { skip: 'kb' });
    F.box(0, 0, 0.52, 2, 0.16, 0.3, basalt, { skip: 'kb' });
  });
  markise(b, 0.95, 3.6, 8.2, 1.7, 0.75, FARBE.markise);
  // die beiden Stockwerke stehen über, mit einem runden Wulst dazwischen
  const ring = d => [[-r - VOR - d, -TIEF], [-r - VOR - d, VOR + d], [r, VOR + d], [r, -TIEF]];
  loft(F, [[ring(-0.1), Y[0] - 0.1], [ring(0), Y[0] + 0.12], [ring(0), Y[1] - 0.16]], gelb, { bottom: true });
  loft(F, [[ring(0), Y[1] - 0.16], [ring(0.1), Y[1] + 0.02], [ring(0.1), traufe]], gelb);
  const reihe = (xs, z) => { for (const [i, y0] of Y.entries()) b.at(0, 0, z + i * 0.1, 0, () => { for (const x of xs) licht(b, x, y0 + 0.95, 1.12, 1.55, rahmen, 0.17, 2); }); };
  reihe([-3.7, -1.2, 1.15, 3.45], VOR);
  b.at(-r, 0, -3.3, -Math.PI / 2, () => reihe([-1.35, 1.35], VOR));
  // an der Ecke hält ein Mann mit Fischschwanz den Balken
  b.at(-r - VOR + 0.02, 0, VOR - 0.02, -Math.PI / 4, () => {
    loft(F, [[[[-0.05, 0], [-0.05, 0.12], [0.05, 0.12], [0.05, 0]], 5.35], [[[-0.17, -0.05], [-0.17, 0.26], [0.17, 0.26], [0.17, -0.05]], 5.95]], tuerkis, { bottom: true });
    F.frust(0, 5.95, 0.12, 0.32, 0.26, 0.44, 0.28, 0.42, haut);
    F.ball(0, 6.5, 0.2, 0.15, haut, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    F.ball(0, 6.56, 0.12, 0.19, braun, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    if (!lod) F.ball(0, 6.4, 0.29, 0.1, braun, { ws: 6, hs: 5 }); // der Bart
    F.rod([0.2, 6.26, 0.16], [0.62, 6.55, -0.32], 0.06, haut, { seg: 5, caps: true });
  });
  // die Traufe läuft auch unter den Giebeln durch
  const zg = VOR + 0.12;
  F.box(0, traufe, (zg + 0.14) / 2 - 0.2, 2 * r + 0.4, 0.22, zg + 0.54, braun, { bottom: true });
  F.box(-r - 0.2, traufe - 0.1, -TIEF / 2 + 0.06, 0.34, 0.22, TIEF + 0.1, braun, { bottom: true });
  const giebel = (h, hoch, mal) => {
    F.extrude([[-h, traufe + 0.2], [h, traufe + 0.2], [0, traufe + hoch]], -0.02, 0, weiss, FLACH);
    mal();
    for (const s of [-1, 1]) brett(b, [[s * (h + 0.32), traufe + 0.13], [0, traufe + hoch + 0.2]], 0.42, -0.1, 0.4, weinrot);
  };
  const [y1, y2, y3] = [traufe + 0.22, traufe + 2.95, traufe + 5.15];
  b.at(0, 0, zg, 0, () => giebel(r, first - traufe, () => {
    const breit = y => ((first - y) / (first - traufe - 0.2)) * r - 0.12;
    const quer = (y, h) => riegel(b, -breit(y + h), breit(y + h), y, h, braun);
    quer(y1, 0.2);
    quer(y2, 0.26);
    quer(y3, 0.22);
    // unten drei Fenster nebeneinander, darüber eines mit der Raute
    F.box(0, y1 + 0.85, 0.02, 3.1, 1.75, 0.07, braun, { skip: 'k', bottom: true });
    licht(b, 0, y1 + 0.98, 0.92, 1.36, 0, 0, 2);
    for (const s of [-1, 1]) licht(b, s * 0.98, y1 + 0.98, 0.62, 1.16, 0, 0, 2);
    F.extrude(flachbogen(0, 1.1, y1 + 2.4, 0.22, 0.14, lod ? 2 : 5), 0.05, 0.062, weiss, FLACH);
    F.box(0, y2 + 0.26, 0.02, 1, 1.96, 0.07, braun, { skip: 'k', bottom: true });
    licht(b, 0, y2 + 1.06, 0.6, 0.98, 0, 0, 2);
    flach(b, raute(0.52, 0.62), 0, y2 + 0.66, 0.066, weiss);
    // das Wappen in Türkis und Gold
    F.box(0, y1 - 0.06, 0.05, 1.62, 0.86, 0.14, braun, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) flach(b, lod ? [[s * 0.2, -0.3], [s * 0.72, -0.3], [s * 0.72, 0.3], [s * 0.2, 0.3]] : [[s * 0.22, -0.34], [s * 0.5, -0.26], [s * 0.72, -0.34], [s * 0.7, -0.02], [s * 0.58, 0.08], [s * 0.74, 0.32], [s * 0.4, 0.34], [s * 0.24, 0.1], [s * 0.36, -0.04]], 0, y1 + 0.37, 0.134, tuerkis);
    flach(b, [[-0.16, 0.2], [0.16, 0.2], [0.16, -0.1], [0, -0.3], [-0.16, -0.1]], 0, y1 + 0.4, 0.15, gold);
    // Pfosten, Streben und die gebogenen Hölzer
    const rauf = (x, y) => Math.min(y, first - ((Math.abs(x) + 0.12) / r) * (first - traufe - 0.2) - 0.12);
    for (const s of [-1, 1]) {
      pfosten(b, s * 1.68, y1 + 0.2, y2, braun, 0.22);
      pfosten(b, s * 2.62, y1 + 0.2, y2, braun, 0.2);
      pfosten(b, s * 3.5, y1 + 0.2, rauf(3.5, y2), braun, 0.2);
      pfosten(b, s * 1.2, y2 + 0.26, y3, braun, 0.18);
      pfosten(b, s * 1.9, y2 + 0.26, rauf(1.9, y3), braun, 0.18);
      for (const [x0, x1, y] of [[1.68, 3.98, y1 + 1.34], [0.5, 1.72, y2 + 1.1]]) riegel(b, Math.min(s * x0, s * x1), Math.max(s * x0, s * x1), y, 0.14, braun);
      strebe(b, s * 3.4, y1 + 0.2, s * 2.7, y2, braun, 0.2);
      krumm(b, [s * 1.78, y1 + 0.24], [s * 2.5, y1 + 1.3], s * 0.2, braun);
      krumm(b, [s * 1.8, y1 + 2.6], [s * 2.54, y1 + 1.5], -s * 0.22, braun);
      krumm(b, [s * 3.62, y1 + 1.3], [s * 4.3, y1 + 0.24], -s * 0.22, braun);
      strebe(b, s * 1.84, y2 + 0.3, s * 1.24, y3, braun, 0.17);
      krumm(b, [s * 2, y2 + 1.1], [s * 2.5, y2 + 0.28], -s * 0.16, braun, 0.17);
      if (!lod) krumm(b, [s * 0.14, y3 + 1.1], [s * 0.86, y3 + 0.22], -s * 0.16, braun, 0.16);
    }
    pfosten(b, 0, y3 + 0.22, first - 0.55, braun, 0.2);
  }));
  // links um die Ecke der zweite Giebel, etwas niedriger
  const [h2, hoch2, zm] = [3.36, 5.3, -3.06];
  b.at(-r - 0.28, 0, zm, -Math.PI / 2, () => giebel(h2, hoch2, () => {
    const breit = y => ((traufe + hoch2 - y) / (hoch2 - 0.2)) * h2 - 0.12;
    for (const [y, h] of [[y1, 0.2], [y1 + 1.08, 0.14], [y1 + 2.7, 0.2]]) riegel(b, -breit(y + h), breit(y + h), y, h, braun);
    F.box(0, y1 + 1.1, 0.02, 1.2, 1.6, 0.07, braun, { skip: 'k', bottom: true });
    licht(b, 0, y1 + 1.24, 0.84, 1.26, 0, 0, 2);
    for (const s of [-1, 1]) {
      pfosten(b, s * 0.72, y1 + 0.2, y1 + 3.2, braun, 0.18);
      pfosten(b, s * 1.7, y1 + 0.2, y1 + 2.1, braun, 0.18);
      krumm(b, [s * 0.86, y1 + 2.66], [s * 1.6, y1 + 1.24], -s * 0.24, braun);
      krumm(b, [s * 1.62, y1 + 1.06], [s * 0.86, y1 + 0.22], s * 0.18, braun);
      if (!lod) { krumm(b, [s * 1.82, y1 + 1.06], [s * 2.5, y1 + 0.22], -s * 0.16, braun); riegel(b, s * 0.2 - 0.05, s * 0.2 + 0.05, y1 + 0.3, 0.72, braun); }
    }
    if (!lod) riegel(b, -0.5, 0.5, y1 + 0.58, 0.1, braun, 0.055);
    // die Spitze ist verschiefert
    F.extrude([[-1.5, y1 + 2.92], [1.5, y1 + 2.92], [0, traufe + hoch2 - 0.05]], 0, 0.05, schiefer, FLACH);
  }));
  b.dach(() => {
    const [xl, x9, zz] = [-r - 0.3, -r - 0.64, traufe + hoch2 + 0.14];
    const [zv, zh] = [zm + h2 + 0.2, zm - h2 - 0.2];
    const innen = -((first + 0.12 - zz) / (first - traufe + 0.02)) * (r + 0.3);
    F.tri([x9, traufe + 0.08, zv], [innen, zz, zm], [x9, zz, zm], schiefer);
    F.tri([xl, traufe + 0.08, zv], [innen, zz, zm], [x9, traufe + 0.08, zv], schiefer);
    F.tri([x9, zz, zm], [innen, zz, zm], [x9, traufe + 0.08, zh], schiefer);
    F.tri([innen, zz, zm], [xl, traufe + 0.08, zh], [x9, traufe + 0.08, zh], schiefer);
  });
  giebeldach(b, -r - 0.3, r + 0.3, traufe + 0.1, first + 0.12, zg + 0.36);
  hinten(b, [[-r, 0], [r, 0], [r, traufe + 0.1], [0, first], [-r, traufe + 0.1]], gelb);
}

// ---- 2: das schwarz-weiße Haus mit den Glocken im Giebel --------------------------------------------------------------------------------------
const GLOCKEN = { mitte: -4.75, r: 4.75, stock: [3.6, 6.55, 9.5], traufe: 12.45, first: 18.6 };
function glockenhaus(b) {
  const { F, G, lod } = b;
  const { weiss, schwarz, gold, glas, metall, schiefer, tief, holz, bronze, rot } = FARBE;
  const { r, stock: Y, traufe, first } = GLOCKEN;
  const Z = [0.14, 0.28, 0.42, 0.56];
  const ACHSE = [-3.72, -1.86, 0, 1.86, 3.72];
  const POSTEN = [-4.6, -2.79, -0.93, 0.93, 2.79, 4.6];
  // unten ein Laden von heute: Glas zwischen Metallpfeilern unter einem grauen Vordach
  F.rect(0, 0, -0.5, 2 * r, 3.1, tief);
  G.rect(0, 0.12, -0.45, 2 * r - 1.3, 2.75, glas, { licht: true });
  F.box(0, 0, -0.22, 2 * r - 0.02, 0.08, 0.54, metall, { skip: 'kb' });
  for (const x of [-1.5, 0.9]) F.rect(x, 0.12, -0.43, 0.1, 2.75, metall);
  for (const [x, w] of [[-4.2, 1.1], [3.1, 0.5], [4.35, 0.8]]) F.box(x, 0, -0.24, w, 3.1, 0.5, metall, { skip: 'kbt' });
  F.box(0, 3.02, 0.22, 2 * r - 0.04, 0.34, 1.5, metall, { bottom: true });
  F.extrude([[-1.4, 2.42], [-0.7, 2.42], [1.3, 3.0], [1.3, 3.42], [0.5, 3.42]], 0.62, 1.02, rot, { bottom: true });
  /** Ein geschnitztes Wappen am Balkenkopf. */
  const wappen = (x, y, z, w, h) => F.extrude([[x - w / 2, y], [x - w / 2, y - h * 0.6], [x, y - h], [x + w / 2, y - h * 0.6], [x + w / 2, y]], z, z + 0.09, gold, { bottom: true });
  for (const [i, y0] of Y.entries()) {
    const [z, y1] = [Z[i], [...Y, traufe][i + 1]];
    const davor = i ? Z[i - 1] : 0;
    F.rect(0, y0 - 0.3, z, 2 * r, y1 - y0, schwarz);
    wandlinks(b, -r, y0 - 0.3, y1 - 0.3, -TIEF, z, schiefer);
    wandrechts(b, r, y0 - 0.3, y1 - 0.3, -1, z, schwarz);
    F.box(0, y0 - 0.3, (z + davor) / 2 + 0.03, 2 * r + 0.04, 0.3, z - davor + 0.14, schwarz, { skip: 'k', bottom: true });
    b.at(0, 0, z, 0, () => {
      for (const x of ACHSE) {
        // weißes Feld mit dem dunklen Dreieck, darüber die Fensterbank und das Fenster
        F.rect(x, y0 + 0.04, 0.012, 1.6, 0.84, weiss);
        F.extrude([[x - 0.68, y0 + 0.88], [x + 0.68, y0 + 0.88], [x, y0 + 0.14]], 0, 0.05, tief, FLACH);
        F.box(x, y0 + 0.88, 0.05, 1.6, 0.14, 0.14, schwarz, { skip: 'k', bottom: true });
        licht(b, x, y0 + 1.1, 1.2, 1.2, holz, 0.07, 2);
        F.rect(x, y0 + 2.46, 0.012, 1.6, 0.17, weiss);
      }
      for (const x of POSTEN) pfosten(b, x, y0, y1 - 0.3, schwarz, 0.24);
    });
    if (i) for (const x of POSTEN) if (!lod || Math.abs(x) > 4) wappen(x, y0 - 0.02, z + 0.12, Math.abs(x) > 4 ? 0.4 : 0.26, Math.abs(x) > 4 && i > 1 ? 0.72 : 0.42);
  }
  // der offene Giebel: Balken mit Glocken dazwischen
  const z = Z[3];
  F.box(0, traufe - 0.3, (z + Z[2]) / 2 + 0.03, 2 * r + 0.24, 0.34, z - Z[2] + 0.14, schwarz, { skip: 'k', bottom: true });
  for (const x of POSTEN) if (!lod || Math.abs(x) > 4) wappen(x, traufe + 0.04, z + 0.12, Math.abs(x) > 4 ? 0.56 : 0.3, Math.abs(x) > 4 ? 0.86 : 0.46);
  const k = (first - traufe) / (r + 0.12);
  const halb = y => (first - y) / k - 0.2;
  F.extrude([[-r, traufe], [r, traufe], [0, first - 0.12]], z - 0.62, z - 0.6, tief, FLACH);
  const [q1, q2, q3, q4] = [traufe + 1.12, traufe + 2.55, traufe + 3.7, traufe + 4.68];
  b.at(0, 0, z, 0, () => {
    for (const [y, h] of [[q1, 0.2], [q2, 0.34], [q3, 0.2], [q4, 0.18]]) F.box(0, y, -0.1, 2 * halb(y), h, 0.2, schwarz, { bottom: true });
    const stiel = (x, y0, y1, w = 0.22) => F.box(x, y0, -0.1, w, y1 - y0, 0.17, schwarz, { skip: 'tb' });
    for (const s of [-1, 1]) {
      stiel(s * 2.05, traufe, q2, 0.24);
      stiel(s * 1.02, traufe, q1);
      stiel(s * 0.98, q2 + 0.3, q3);
      stiel(s * 0.62, q3 + 0.16, q4);
      F.extrude([[s * 3.42, traufe], [s * 3.18, traufe], [s * 2.24, q2 + 0.05], [s * 2.48, q2 + 0.05]], -0.16, -0.03, schwarz, { caps: 'fb' });
    }
    stiel(0, traufe, q1);
    stiel(0, q1 + 0.2, q2);
    stiel(0, q2 + 0.3, q3, 0.2);
    stiel(0, q4 + 0.16, first - 0.5, 0.2);
    // die Glocken, unten die großen
    const glocke = (x, y, d, oben) => {
      if (lod) return F.frust(x, y, -0.12, d, d * 0.6, d * 0.5, d * 0.4, d * 0.9, bronze, { skip: 'kbt' });
      F.lathe(x, y, -0.12, [[d * 0.5, 0], [d * 0.36, d * 0.24], [d * 0.27, d * 0.66], [d * 0.12, d * 0.86], [0, d * 0.88]], bronze, { seg: 7 });
      F.box(x, y + d * 0.84, -0.12, 0.06, oben - y - d * 0.84 + 0.04, 0.06, bronze, { skip: 'tb' });
    };
    for (const x of [-3.72, -2.62, -1.52, -0.52, 0.52, 1.52, 2.62, 3.72]) glocke(x, traufe + 0.2, Math.abs(x) > 3 ? 0.36 : 0.52, q1);
    for (const x of [-2.36, 2.36]) glocke(x, q1 + 0.42, 0.3, q2);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) glocke(x, q2 + 0.46, 0.36, q3);
    for (const x of lod ? [0] : [-0.95, -0.28, 0.28, 0.95]) glocke(x, q3 + 0.3, 0.32, q4);
    if (!lod) for (const x of [-0.26, 0.26]) glocke(x, q4 + 0.28, 0.24, q4 + 0.62);
  });
  for (const s of [-1, 1]) brett(b, [[s * (r + 0.38), traufe - 0.17], [0, first + 0.13]], 0.42, z - 0.66, z + 0.53, schwarz);
  b.dach(() => {
    const [t, v, h] = [traufe - 0.22, z + 0.48, -1.2];
    for (const s of [-1, 1]) {
      const p = [[s * (r + 0.36), t, v], [s * (r + 0.36), t, h], [0, first + 0.06, h - 5], [0, first + 0.06, v]];
      F.quad(...(s > 0 ? p : p.reverse()), schiefer);
    }
    // dahinter das steile Dach mit dem First längs zum Platz
    b.at(0, 0, 0, Math.PI / 2, () => F.extrude([[0.5, traufe - 0.3], [2.6, 16.7], [8.6, 16.7], [TIEF, traufe - 0.3]], -r, r, schiefer));
  });
  hinten(b, [[-r, 0], [r, 0], [r, traufe - 0.3], [-r, traufe - 0.3]], schwarz);
}

// ---- 3: das schmale Haus mit dem goldbraunen Stockwerk ---------------------------------------------------------------------------------------
const SCHMAL = { mitte: 2.95, r: 2.95, stock: [3.55, 6.5, 9.25, 12], traufe: 14.75 };
function schmalhaus(b) {
  const { F, G, lod } = b;
  const { weiss, creme, braun, goldbraun, ranke, schwarz, schiefer, glas, tief, eisen, holz } = FARBE;
  const { r, stock: Y, traufe } = SCHMAL;
  // unten schwarze Pfeiler, dahinter die Wirtsstube, darüber die rote Markise
  F.rect(0, 0, -0.7, 2 * r, 3.2, tief);
  G.rect(0.85, 0.7, -0.65, 2.5, 1.9, glas, { licht: true });
  F.box(0, 0, -0.34, 2 * r - 0.06, 0.08, 0.66, FARBE.basalt, { skip: 'kb' });
  wandrechts(b, -r + 0.02, 0, 3.2, -0.7, 0, schwarz);
  wandlinks(b, r - 0.02, 0, 3.2, -0.7, 0, schwarz);
  for (const [x, w] of [[-2.62, 0.66], [-0.85, 0.3], [2.66, 0.58]]) F.box(x, 0, -0.2, w, 3.15, 0.42, schwarz, { skip: 'b' });
  F.box(0, 3.1, -0.28, 2 * r - 0.01, 0.46, 0.84, schwarz, { bottom: true });
  F.box(0, 3.38, 0.1, 2 * r - 0.02, 0.12, 0.2, braun, { skip: 'k', bottom: true });
  markise(b, 0, 3.3, 2 * r - 0.3, 1.9, 0.95, FARBE.rot);
  const X = [-1.24, 1.24];
  // das goldbraune Stockwerk mit seinen Ranken
  F.rect(0, Y[0], 0, 2 * r, Y[1] - Y[0], goldbraun);
  for (const x of X) licht(b, x, Y[0] + 0.72, 0.92, 1.44, holz, 0.09, 1);
  const blume = (x, y, d) => { flach(b, circle(d, lod ? 6 : 9), x, y, 0.02, ranke); if (!lod) { flach(b, circle(d * 0.62, 8), x, y, 0.032, goldbraun); flach(b, circle(d * 0.32, 7), x, y, 0.044, ranke); } };
  for (const [x, y, d] of [[0, 2, 0.3], [0, 1.08, 0.22], [0.02, 0.42, 0.14], [-2.35, 2.36, 0.22], [2.35, 2.36, 0.22], [-2.35, 1.3, 0.2], [2.35, 1.3, 0.2], [-1.24, 2.56, 0.18], [1.24, 2.56, 0.18], [-2.3, 0.4, 0.17], [2.3, 0.4, 0.17]]) blume(x, Y[0] + y, d);
  if (!lod) for (const [x, y] of [[0, 1.55], [0, 0.72], [-2.35, 1.84], [2.35, 1.84], [-2.35, 0.86], [2.35, 0.86], [-0.7, 2.52], [0.7, 2.52], [-1.85, 2.62], [1.85, 2.62]]) for (const s of [-1, 1]) {
    flach(b, [[0, -0.18], [s * 0.18, -0.06], [s * 0.26, 0.16], [s * 0.1, 0.08]], x, Y[0] + y, 0.02, ranke);
  }
  // … und die Stiele mit ihren eingerollten Trieben dahinter
  if (!lod) b.at(0, Y[0], -0.022, 0, () => {
    for (const [x, oben] of [[0, 2.05], [-2.35, 2.4], [2.35, 2.4]]) {
      F.rect(x, 0.2, 0.034, 0.05, oben - 0.2, ranke);
      for (let i = 0; i < 6; i++) for (const s of x ? [-1, 1] : [i % 2 ? -1 : 1]) {
        const y = 0.3 + (i * (oben - 0.35)) / 6;
        const aus = x ? 0.32 : 0.46;
        krumm(b, [x, y], [x + s * aus, y + 0.24], -s * 0.09, ranke, 0.045);
        flach(b, circle(0.05, 6), x + s * aus, y + 0.2, 0.034, ranke);
      }
    }
  });
  F.rect(0, Y[1] - 0.02, 0, 2 * r, traufe - Y[1] - 0.2, creme);
  // drei Stockwerke Fachwerk
  for (const [i, y0] of Y.slice(1).entries()) {
    const y1 = [...Y, traufe - 0.2][i + 2];
    riegel(b, -r + 0.01, r - 0.01, y0 - 0.02, i ? 0.14 : 0.24, braun, 0.05);
    for (const x of X) {
      F.rect(x, y0 + 0.24, 0.012, 1, 0.3, weiss);
      F.box(x, y0 + 0.57, 0.02, 1.06, 1.62, 0.07, braun, { skip: 'k', bottom: true });
      licht(b, x, y0 + 0.66, 0.86, 1.43, 0, 0, 1);
      // ein zartes Gitter vor dem Fenster
      if (!lod) for (const h of [0.12, 0.42]) F.box(x, y0 + 0.68 + h, 0.16, 1.02, 0.035, 0.03, eisen, { skip: 'k', bottom: true });
      // darüber oben das Feld mit den vier Rauten
      F.rect(x, y0 + 2.3, 0.012, 0.92, y1 - y0 - 2.34, weiss);
      if (i) for (const [p, q] of [[-0.23, 0.11], [0.23, 0.11], [-0.23, 0.33], [0.23, 0.33]]) {
        flach(b, raute(0.4, 0.21), x + p, y0 + 2.3 + q, 0.034, braun);
        if (!lod) flach(b, raute(0.2, 0.1), x + p, y0 + 2.3 + q, 0.046, weiss);
      }
    }
    for (const x of [-r + 0.09, -1.81, -0.67, 0, 0.67, 1.81, r - 0.09]) pfosten(b, x, y0 + (i ? 0.14 : 0.22), y1, braun, 0.13);
    for (const h of [0.86, 1.68]) for (const [x0, x1] of [[-r + 0.1, -1.81], [-0.67, 0.67], [1.81, r - 0.1]]) riegel(b, x0, x1, y0 + h, 0.1, braun);
    // außen die langen Streben und unten die gebogenen Hölzer
    for (const s of [-1, 1]) {
      strebe(b, s * 2.02, y0 + 0.2, s * 2.7, y1 - 0.02, braun, 0.12);
      if (!lod) krumm(b, [s * 2.2, y0 + 0.86], [s * 2.74, y0 + 0.2], -s * 0.14, braun, 0.16);
    }
  }
  // das Gesims mit seinen Zähnchen, die Rinne und das flache Dach
  F.box(0, traufe - 0.24, 0.1, 2 * r, 0.24, 0.26, braun, { skip: 'k', bottom: true });
  if (!lod) for (let i = 0; i < 20; i++) F.box(-r + 0.16 + i * 0.296, traufe - 0.17, 0.25, 0.13, 0.12, 0.08, creme, { skip: 'k', bottom: true });
  F.box(0, traufe, 0.16, 2 * r + 0.16, 0.14, 0.7, schiefer, { skip: 'k', bottom: true });
  const [ZF, YF] = [-4.6, traufe + 2.1];
  b.dach(() => {
    F.quad([-r - 0.06, traufe + 0.12, 0.5], [r + 0.06, traufe + 0.12, 0.5], [r + 0.06, YF, ZF], [-r - 0.06, YF, ZF], schiefer);
    F.quad([r + 0.06, traufe + 0.12, -TIEF - 0.1], [-r - 0.06, traufe + 0.12, -TIEF - 0.1], [-r - 0.06, YF, ZF], [r + 0.06, YF, ZF], schiefer);
  });
  for (const s of [-1, 1]) b.at(s * r, 0, 0, (s * Math.PI) / 2, () => F.extrude([[0, Y[0]], [s * TIEF, Y[0]], [s * TIEF, traufe + 0.08], [-s * ZF, YF - 0.05], [0, traufe + 0.08]], -0.02, 0, schiefer, FLACH));
  hinten(b, [[-r, 0], [r, 0], [r, traufe + 0.1], [-r, traufe + 0.1]], creme);
}

// ---- 4: das graugrüne Haus mit dem geschweiften Giebel ----------------------------------------------------------------------------------------
const SCHWUNG = { mitte: 9.5, r: 3.6, stock: [3.65, 6.6, 9.55], traufe: 12.5, first: 17.2 };
function schwunghaus(b) {
  const { F, G, lod } = b;
  const { weiss, graugruen, blaugrau, stein, basalt, gold, glas, braun, schiefer, tief } = FARBE;
  const { r, stock: Y, traufe, first } = SCHWUNG;
  // unten drei runde Bögen aus dunklem Stein
  const n = lod ? 4 : 10;
  const BOGEN = [-2.38, 0, 2.38];
  F.extrude([[-r, 0], [r, 0], [r, traufe], [-r, traufe]], -0.3, 0, graugruen, { caps: 'f', sides: false, holes: BOGEN.map(x => flachbogen(x, 1.8, 0.001, 2.75, 0.9, n)) });
  for (const x of BOGEN) {
    const rund = d => flachbogen(x, 1.8 + 2 * d, 0, 2.75 + d, 0.9 + d, n);
    F.extrude([...rund(0.34), ...rund(0).reverse()], -0.34, 0.07, basalt, { bottom: true });
    F.rect(x, 0, -0.3, 1.84, 2.8, braun);
    G.extrude(flachbogen(x, 1.5, 2.02, 0.6, 0.6, n), -0.3, -0.28, glas, { ...FLACH, licht: true });
    G.rect(x, 0.42, -0.28, 1.5, 1.44, glas, { licht: true });
  }
  F.box(0, 0, 0.03, 2 * r - 0.02, 0.34, 0.1, basalt, { skip: 'kb' });
  for (const x of BOGEN) F.rect(x, 0, 0.085, 1.7, 0.36, tief);
  // drei Stockwerke mit steinernen Fenstern und Gesimsen
  for (const [i, y0] of Y.entries()) {
    for (const x of [-1.5, 1.5]) {
      licht(b, x, y0 + 0.86, 1.06, 1.16, stein, 0.22, 1);
      F.box(x, y0 + 0.54, 0.07, 1.62, 0.13, 0.18, stein, { skip: 'k', bottom: true });
    }
    if (i) { F.box(0, y0 - 0.2, 0.05, 2 * r - 0.01, 0.3, 0.14, stein, { skip: 'k', bottom: true }); F.box(0, y0 + 0.02, 0.09, 2 * r - 0.02, 0.1, 0.22, stein, { skip: 'k', bottom: true }); }
  }
  F.box(0, traufe - 0.12, 0.09, 2 * r + 0.04, 0.26, 0.24, braun, { skip: 'k', bottom: true });
  // der Giebel: eine geschweifte Linie bis zur vergoldeten Muschel
  const linie = lod ? [[3.5, 0], [3.5, 0.72], [2.55, 2], [1.98, 2.92], [1.3, 3.2], [0.7, 4.5], [0.34, 5]]
    : [[3.5, 0], [3.5, 0.72], [3.26, 0.82], [2.94, 1.24], [2.6, 1.96], [2.36, 2.56], [2.16, 2.82], [1.86, 2.92], [1.52, 3], [1.24, 3.3], [0.98, 3.84], [0.74, 4.4], [0.54, 4.72], [0.34, 4.94]];
  const zg = 0.12;
  b.at(0, traufe + 0.12, 0, 0, () => {
    F.extrude(beidseits(linie), zg - 0.34, zg, weiss, { caps: 'fb' });
    // der blaugraue Rand folgt der Linie, darüber eine schmale Leiste
    const rand = (d, z0, z1, farbe) => {
      const innen = linie.slice(1).map(([x, y], i, a) => {
        const [p, q] = [a[Math.max(0, i - 1)], a[Math.min(a.length - 1, i + 1)]];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return [x - ((q[1] - p[1]) / l) * d, y - (Math.abs(q[0] - p[0]) / l) * d];
      });
      for (const s of [-1, 1]) F.extrude([...linie.slice(1), ...[...innen].reverse()].map(([x, y]) => [s * x, y]), z0, z1, farbe, FLACH);
    };
    rand(0.3, zg, zg + 0.05, blaugrau);
    if (!lod) rand(0.08, zg, zg + 0.09, stein);
    F.extrude(circle(0.46, lod ? 8 : 16).map(([x, y]) => [x, y + 5.2]), zg - 0.33, zg + 0.012, stein, { bottom: true });
    b.at(0, 0, zg + 0.012, 0, () => {
      flach(b, circle(0.36, lod ? 8 : 14), 0, 5.2, 0.02, gold);
      if (!lod) for (const a of [-1.15, -0.58, 0, 0.58, 1.15]) strebe(b, 0, 4.96, Math.sin(a) * 0.3, 4.96 + Math.cos(a) * 0.5, stein, 0.05);
    });
    b.at(0, 0, zg, 0, () => {
      const balken = (x0, x1, y, h) => riegel(b, x0, x1, y, h, blaugrau);
      balken(-3.4, 3.4, 0.02, 0.14);
      balken(-3.4, 3.4, 0.7, 0.18);
      for (const x of [-3.42, -2.6, -1.72, -0.86, 0.86, 1.72, 2.6, 3.42]) pfosten(b, x, 0.14, 0.72, blaugrau, 0.16);
      for (const s of [-1, 1]) {
        pfosten(b, s * 1.36, 0.86, 2.9, blaugrau, 0.2);
        krumm(b, [s * 1.5, 1.9], [s * 2.36, 0.9], -s * 0.2, blaugrau);
        balken(s > 0 ? 1.4 : -2.5, s > 0 ? 2.5 : -1.4, 1.94, 0.14);
        pfosten(b, s * 0.62, 3.1, 4.5, blaugrau, 0.16);
        balken(s > 0 ? 0.6 : -1.1, s > 0 ? 1.1 : -0.6, 3.66, 0.13);
        if (!lod) krumm(b, [s * 0.66, 3.6], [s * 1.12, 3.1], -s * 0.1, blaugrau, 0.13);
        licht(b, s * 0.6, 1.02, 0.9, 1.42, blaugrau, 0.12, 1);
      }
      balken(-1.95, 1.95, 2.62, 0.2);
      balken(-1.5, 1.5, 3.02, 0.14);
      balken(-0.62, 0.62, 4.44, 0.14);
      licht(b, 0, 3.86, 0.5, 0.46, blaugrau, 0.1, 1);
      // die Vierpass-Felder unter den Fenstern
      if (!lod) for (const [y, h] of [[0.16, 0.54], [3.18, 0.44]]) {
        flach(b, raute(0.62, h), 0, y + h / 2, 0.034, blaugrau);
        flach(b, raute(0.3, h * 0.5), 0, y + h / 2, 0.046, weiss);
      }
    });
  });
  const halb = r + 0.02;
  giebeldach(b, -halb, halb, traufe + 0.1, first, zg - 0.32);
  F.extrude([[-r, traufe], [r, traufe], [0, first - 0.08]], zg - 0.34, zg - 0.32, schiefer, FLACH);
  wandrechts(b, r, 0, traufe + 0.08, -TIEF, 0, graugruen);
  hinten(b, [[-r, 0], [r, 0], [r, traufe + 0.05], [0, first - 0.06], [-r, traufe + 0.05]], graugruen);
}

// ---- 5: das gelbe Haus am rechten Ende ---------------------------------------------------------------------------------------------------
const RECHTS = { mitte: 16.5, r: 3.4, stock: [3.4, 6.3, 9.2], traufe: 12.05, first: 17 };
function rechtshaus(b) {
  const { F, G, lod } = b;
  const { weiss, hellgelb, rotbraun, rahmen, stein, glas, tief, holz, basalt, braun } = FARBE;
  const { r, stock: Y, traufe, first } = RECHTS;
  F.rect(0, 0, 0, 2 * r, traufe, hellgelb);
  wandrechts(b, r, 0, traufe + 0.08, -TIEF, 0, hellgelb);
  // unten der Laden: ein Steinpfeiler, dunkle Scheiben und die schmale Markise
  F.box(-2.98, 0, 0.05, 0.8, 2.85, 0.14, basalt, { skip: 'kb' });
  F.rect(0.45, 0.04, 0.02, 5.7, 2.8, tief);
  for (const [x, w] of [[-1.25, 2.1], [2.05, 2.3]]) { F.box(x, 0.04, 0.06, w, 0.55, 0.1, braun, { skip: 'kb' }); G.rect(x, 0.62, 0.05, w - 0.12, 2.08, glas, { licht: true }); }
  F.rect(0.36, 0.06, 0.036, 0.95, 2.4, braun);
  G.rect(0.36, 0.7, 0.05, 0.72, 1.6, glas, { licht: true });
  F.box(0, 2.86, 0.06, 2 * r - 0.02, 0.2, 0.18, stein, { skip: 'k', bottom: true });
  markise(b, 0.2, 2.98, 2 * r - 0.8, 1.15, 0.42, FARBE.oliv);
  const reihe = xs => { for (const y0 of Y) for (const x of xs) licht(b, x, y0 + 0.86, 1.12, 1.26, rahmen, 0.22, 1); };
  reihe([-1.5, 1.5]);
  b.at(r, 0, 0, Math.PI / 2, () => reihe([1.9, 4.8, 7.7]));
  // der Giebel aus rotbraunem Holz
  const zg = 0.1;
  const k = (first - traufe) / (r + 0.1);
  const halb = y => (first - y) / k - 0.22;
  F.extrude([[-r, traufe], [r, traufe], [0, first - 0.1]], -0.1, zg, weiss, { caps: 'f' });
  const [y1, y2, y3] = [traufe, traufe + 1.12, traufe + 2.55];
  b.at(0, 0, zg, 0, () => {
    F.box(0, y1 - 0.06, 0, 2 * r + 0.02, 0.3, 0.28, rotbraun, { skip: 'k', bottom: true });
    riegel(b, -halb(y2), halb(y2), y2, 0.17, rotbraun);
    riegel(b, -halb(y3), halb(y3), y3, 0.2, rotbraun);
    F.box(0, y2 + 0.1, 0.02, 1.36, 1.36, 0.07, rotbraun, { skip: 'k', bottom: true });
    licht(b, 0, y2 + 0.38, 1.02, 0.86, holz, 0.06, 1);
    for (const s of [-1, 1]) {
      pfosten(b, s * 0.78, y1 + 0.22, y3, rotbraun, 0.24);
      pfosten(b, s * 1.5, y1 + 0.22, y3, rotbraun, 0.22);
      strebe(b, s * 2.62, y1 + 0.24, s * 1.62, y3 - 0.1, rotbraun, 0.24);
      riegel(b, s > 0 ? 0.8 : -1.9, s > 0 ? 1.9 : -0.8, y2 + 0.72, 0.14, rotbraun);
      if (!lod) krumm(b, [s * 2.52, y1 + 0.76], [s * 2.98, y1 + 0.24], -s * 0.12, rotbraun, 0.18);
    }
    pfosten(b, 0, y3 + 0.18, first - 0.5, rotbraun, 0.24);
    riegel(b, -halb(y3 + 1.02), halb(y3 + 1.02), y3 + 1.02, 0.16, rotbraun);
    // unter dem Fenster das geschweifte Holz
    flach(b, beidseits(lod ? [[0.6, 0], [0.24, 0.45], [0.6, 0.9]] : [[0.62, 0], [0.5, 0.2], [0.24, 0.32], [0.2, 0.52], [0.34, 0.62], [0.46, 0.76], [0.62, 0.9]]), 0, y1 + 0.24, 0.034, rotbraun);
  });
  for (const s of [-1, 1]) brett(b, [[s * (r + 0.31), traufe - 0.12], [0, first + 0.17]], 0.38, zg - 0.1, zg + 0.42, rotbraun);
  giebeldach(b, -r - 0.28, r + 0.28, traufe - 0.16, first + 0.1, zg + 0.38);
  F.box(r + 0.13, traufe - 0.36, -TIEF / 2 + 0.1, 0.28, 0.18, TIEF, rotbraun, { bottom: true });
  hinten(b, [[-r, 0], [r, 0], [r, traufe], [0, first - 0.04], [-r, traufe]], hellgelb);
}

export const marktCochem = bauwerk(45.6, 13.4, 21, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(ECKE.mitte, 0, 0, 0, () => eckhaus(b));
  b.at(GLOCKEN.mitte, 0, 0, 0, () => glockenhaus(b));
  b.at(SCHMAL.mitte, 0, 0, 0, () => schmalhaus(b));
  b.at(SCHWUNG.mitte, 0, 0, 0, () => schwunghaus(b));
  b.at(RECHTS.mitte, 0, 0, 0, () => rechtshaus(b));
}));

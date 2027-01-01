// Celle, der Große Plan, wie man ihn hinter dem Pipenposten sieht: das hellblaue Haus Nummer 22 mit seinem Giebel mitten im Dach, das dunkle
// Fachwerkhaus Nummer 23, das graue Nummer 24 und rechts das breite helle Haus Nummer 25 mit dem flachen Dreiecksgiebel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Erdgeschosse stehen bei z = 0, die Stockwerke darüber ragen vor.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk } from './ortsbild-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { brett, strebe } from './ortsbild-fritzlar.js';
import { leiste } from './ortsbild-landsberg.js';

const FARBE = {
  blau: mix(LACK.kornblume, PUTZ.japanisch[2], 0.48), creme: PUTZ.frankreich[4], dunkel: mix(FASSADE.schiefer, LACK.graphit, 0.75), weiss: mix(FASSADE.frost, PUTZ.frankreich[1], 0.25), gruen: mix(LACK.tuerkis, P.ink, 0.4), grau: mix(DECKE.zinn, LACK.taube, 0.3), hellgrau: mix(PUTZ.bretter[1], FASSADE.nebel, 0.5),
  beige: mix(FASSADE.duene, STEIN.sandstein, 0.35), rosa: mix(FASSADE.rosenstein, PUTZ.weiss[0], 0.75), blei: mix(FASSADE.anthrazit, FASSADE.nebel, 0.6), rahmen: mix(LACK.taube, FASSADE.nebel, 0.6), quader: mix(HOLZ.grau, PUTZ.nord[1], 0.6), fuge: mix(HOLZ.grau, STEIN.bruch, 0.5),
  ort: mix(DECKE.schiefer, FASSADE.anthrazit, 0.25), ziegel: mix(DECKE.rot, DECKE.hellrot, 0.4), neu: mix(BACKSTEINE.backstein[2], DECKE.hellrot, 0.6), alt: mix(DECKE.braun, FASSADE.nussbaum, 0.5), braun: mix(FASSADE.lehm, P.ink, 0.75), schlot: BACKSTEINE.klinker[2],
  bohle: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.3), gold: mix(FASSADE.nussbaum, LACK.ocker, 0.8), knopf: P.gold, bretter: mix(HOLZ.grau, HOLZ.teer, 0.5), holz: mix(FASSADE.weiss, FASSADE.frost, 0.6), glas: mix(LACK.graphit, P.ink, 0.5), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), fliese: mix(HOLZ.schwarz, HOLZ.ochsenblut, 0.3), eisen: mix(P.darkMetal, P.ink, 0.4),
};
const FLACH = { caps: 'f', sides: false };
const TIEF = 11.6; // so weit reichen die Häuser nach hinten

// ---- Fachwerk: Die Wand hat die Farbe der Balken, die Felder dazwischen liegen als helle Flächen darauf -------------------------------------
const feld = (b, x0, x1, y0, y1, farbe) => b.F.rect((x0 + x1) / 2, y0, 0.014, x1 - x0, y1 - y0, farbe);
/** Feld mit schrägen Seiten, so wie die Balken es übrig lassen. */
const eck = (b, pts, farbe) => b.F.extrude(outward(pts), 0, 0.014, farbe, FLACH);
/** Dasselbe Feld links und rechts der Mitte. */
const paar = (b, x0, x1, y0, y1, farbe) => { feld(b, x0, x1, y0, y1, farbe); feld(b, -x1, -x0, y0, y1, farbe); };
const eckpaar = (b, pts, farbe) => { for (const s of [-1, 1]) eck(b, pts.map(([x, y]) => [s * x, y]), farbe); };
/** Unter einem Fenster: oben so breit wie das Fenster, nach unten schmaler. */
const keil = (b, x, oben, unten, y0, y1, farbe) => eck(b, [[x - unten / 2, y0], [x + unten / 2, y0], [x + oben / 2, y1], [x - oben / 2, y1]], farbe);

/** Weißes Fenster mit zwei Flügeln. o: { quer: Sprossen unten, oben: Sprossen über dem Querholz, holm: Höhe des Querholzes von 0 bis 1 } */
function fenster(b, x, y, w, h, { quer = 2, oben = 0, holm = 0 } = {}) {
  const { F, G, lod } = b;
  const { holz, glas } = FARBE;
  if (lod) F.rect(x, y, 0.05, w, h, holz); else F.box(x, y, 0.02, w, h, 0.08, holz, { skip: 'k', bottom: true });
  const licht = b.brennt(x, y);
  const k = y + h * (holm || 1) - (holm ? 0.03 : 0.08);
  for (const s of [-1, 1]) {
    const [m, q] = [x + s * w * 0.232, w * 0.38];
    G.rect(m, y + 0.08, 0.075, q, k - y - 0.08, glas, { licht });
    if (holm) G.rect(m, k + 0.08, 0.075, q, y + h - 0.16 - k, glas, { licht });
    if (lod) continue;
    for (let i = 1; i <= quer; i++) F.rect(m, y + 0.06 + ((k - y - 0.08) * i) / (quer + 1), 0.088, q, 0.04, holz);
    for (let i = 1; i <= oben; i++) F.rect(m, k + 0.06 + ((y + h - 0.16 - k) * i) / (oben + 1), 0.088, q, 0.04, holz);
  }
}
/** Schaufenster: ein Rahmen, dahinter die dunkle Scheibe. */
function scheibe(b, x0, x1, y0, y1, rahmen = FARBE.holz, d = 0.1) {
  const [x, w] = [(x0 + x1) / 2, x1 - x0];
  if (b.lod) b.F.rect(x, y0, 0.03, w, y1 - y0, rahmen); else b.F.box(x, y0, 0.01, w, y1 - y0, 0.08, rahmen, { skip: 'k', bottom: true });
  b.G.rect(x, y0 + d, 0.065, w - 2 * d, y1 - y0 - 2 * d, FARBE.glas, { licht: true });
}
/** Ein Stockwerk: Kasten von der Vorderseite z bis zur Rückwand. */
const stock = (b, r, y0, y1, z, farbe) => b.F.box(0, y0, (z - TIEF) / 2, 2 * r, y1 - y0, TIEF + z, farbe, { skip: 't', bottom: true });
/** Wo ein Stockwerk vorragt: die bemalten Bretter zwischen den Balkenköpfen. z: Wand darunter, vor: so weit ragt es vor. */
function balkenkoepfe(b, r, y, z, vor, n, { balken, brett: farbe = FARBE.bohle, streifen = FARBE.gold }) {
  const { F, lod } = b;
  F.box(0, y - 0.3, z + vor * 0.3, 2 * r - 0.02, 0.32, vor * 0.6, farbe, { skip: 'kt', bottom: true });
  F.rect(0, y - 0.27, z + vor * 0.6 + 0.012, 2 * r - 0.04, 0.09, streifen);
  for (let i = 0; i < n; i++) if (!lod || i % 2 === 0) F.box(-r + 0.16 + (i * (2 * r - 0.32)) / (n - 1), y - 0.31, z + vor / 2 + 0.03, 0.24, 0.34, vor + 0.06, balken, { skip: 'kt', bottom: true });
}
/** Dachflächen eines Giebels nach vorn: r halbe Breite an der Traufe, von zh bis zv, dazu die Untersicht am Rand. */
function giebeldach(b, r, traufe, first, zh, zv, farbe, wand) {
  b.dach(() => {
    b.F.quad([-r, traufe, zh], [-r, traufe, zv], [0, first, zv], [0, first, zh], farbe);
    b.F.quad([r, traufe, zv], [r, traufe, zh], [0, first, zh], [0, first, zv], farbe);
  }, DACH);
  for (const s of [-1, 1]) {
    const p = [[s * r, traufe - 0.06, zv - 0.02], [s * r, traufe - 0.06, wand - 0.2], [0, first - 0.06, wand - 0.2], [0, first - 0.06, zv - 0.02]];
    b.F.quad(...(s < 0 ? p : p.reverse()), FARBE.tief);
  }
}
/** Zwei Wände, die ein Haus an den Seiten schließen, unter einem Dach mit dem First längs zum Platz. */
function seiten(b, r, y0, traufe, first, { zv, aus }, farbe) {
  const zf = (zv - TIEF) / 2;
  const k = 0.08 - ((first - traufe) * aus) / (zv + aus - zf); // unter dem Dach, das um aus übersteht
  for (const s of [-1, 1]) {
    const p = [[s * r, y0, zv], [s * r, y0, -TIEF], [s * r, traufe - k, -TIEF], [s * r, first - 0.08, zf], [s * r, traufe - k, zv]];
    b.F.poly(s > 0 ? p : p.reverse(), farbe);
  }
}
/** Unter dem Dach am Giebel: die Untersicht zwischen der Wand bei r und dem Rand d davor. */
function ueberstand(b, r, d, zv, zf, traufe, first) {
  const [a, e, k] = [r - 0.03, r + d, 0.05];
  for (const s of [-1, 1]) for (const [z, zz] of [[zv, zf], [-TIEF - (zv - 2 * zf - TIEF), zf]]) {
    const p = [[s * a, traufe - k, z], [s * e, traufe - k, z], [s * e, first - k, zz], [s * a, first - k, zz]];
    b.F.quad(...((s > 0) === (z > zz) ? p.reverse() : p), FARBE.tief);
  }
}
const kamin = (b, x, y, z, w, h, farbe = FARBE.schlot) => { b.F.box(x, y, z, w, h, 0.7, farbe, { skip: 'tb' }); b.dach(() => b.F.box(x, y + h, z, w + 0.14, 0.12, 0.84, FARBE.ort, { bottom: true })); };
const rohr = (b, x, z, y0, y1) => { if (!b.lod) b.F.rod([x, y0, z], [x, y1, z], 0.06, FARBE.blei, { seg: 5 }); };

// ---- Nummer 22: hellblaues Holz, in der Mitte des Daches ein Haus im Haus ---------------------------------------------------------------------
const H22 = { mitte: -18.6, r: 3.5, y: [4.3, 7.6, 9.9], giebel: 13.3, first: 13.5 };
function haus22(b) {
  const { F, lod } = b;
  const { blau, creme, ort, ziegel, bretter, tief, blei } = FARBE;
  const { r, y: [Y1, Y2, Y3], giebel, first } = H22;
  // unten der Laden: Pfosten, helle Felder, zwei Schaufenster und links der Eingang
  F.box(0, 0, -TIEF / 2, 2 * r - 0.14, Y1, TIEF - 0.02, blau, { skip: 'tb' });
  for (const [x0, x1] of [[-3.3, -2.4], [-1.85, -0.95], [-0.6, 0.7], [1.05, 1.95], [2.3, 3.2]]) feld(b, x0, x1, 3.64, 4.02, creme);
  for (const [x0, x1] of [[-2.95, -1.65], [-1.3, 0.82], [1.12, 3.02]]) feld(b, x0, x1, 2.78, 3.32, creme);
  leiste(b, 0, 3.42, 2 * r - 0.16, 0.16, 0.16, blei);
  scheibe(b, -1.32, 0.86, 0.9, 2.7);
  scheibe(b, 1.1, 3.1, 0.9, 2.7);
  for (const [x, w] of [[-0.23, 2], [2.1, 1.8]]) keil(b, x, w, w - 0.7, 0.26, 0.8, creme);
  F.rect(-2.3, 0.04, 0.02, 1.24, 2.64, FARBE.holz);
  F.rect(-2.3, 0.04, 0.034, 1.06, 2.54, tief);
  // das erste Stockwerk mit fünf Fenstern, unter jedem ein Keil
  balkenkoepfe(b, r - 0.04, Y1, 0, 0.26, 6, { balken: blau });
  if (!lod) for (const x of [-3.35, -2.12, -0.78, 0.88, 2.12, 3.35]) F.frust(x, 3.62, 0.09, 0.15, 0.1, 0.2, 0.18, 0.38, FARBE.dunkel, { skip: 'k', bottom: true });
  const Z = [0.26, 0.5, 0.7];
  F.box(0, Y1, (Z[0] - TIEF) / 2, 2 * r, Y2 - Y1 - 0.02, TIEF + Z[0], blau, { skip: 'tlr', bottom: true });
  seiten(b, r, Y1, Y2, first, { zv: Z[0], aus: 0.36 }, bretter);
  b.at(0, 0, Z[0], 0, () => {
    for (const x of [-2.86, -1.5, 0, 1.5, 2.8]) { fenster(b, x, Y1 + 1.3, 1, 1.68, { quer: 3 }); keil(b, x, 1.08, 0.5, Y1 + 0.54, Y1 + 1.2, creme); }
    for (const x of [-0.75, 0.75]) for (const [y0, y1] of [[0.42, 1.3], [1.42, 2.92]]) feld(b, x - 0.08, x + 0.08, Y1 + y0, Y1 + y1, creme);
  });
  // die Mitte im Dach: noch ein Stockwerk und ein Giebel, jedes ragt weiter vor
  const m = 2.26;
  balkenkoepfe(b, m, Y2, Z[0], Z[1] - Z[0], 4, { balken: blau });
  F.box(0, Y2, (Z[1] - 3) / 2, 2 * m, Y3 - Y2, Z[1] + 3, blau, { skip: 'kt', bottom: true });
  b.at(0, 0, Z[1], 0, () => {
    for (const x of [-1.46, 0, 1.46]) { fenster(b, x, Y2 + 0.98, 0.94, 1.02, { quer: 2 }); keil(b, x, 1, 0.44, Y2 + 0.3, Y2 + 0.88, creme); }
    for (const x of [-0.74, 0.74]) for (const [y0, y1] of [[0.24, 0.84], [0.98, 1.98]]) feld(b, x - 0.08, x + 0.08, Y2 + y0, Y2 + y1, creme);
  });
  balkenkoepfe(b, m, Y3, Z[1], Z[2] - Z[1], 4, { balken: blau });
  const R = 2.86; // so weit reicht das kleine Dach
  const yd = x => giebel - ((giebel - Y3 + 0.24) * x) / R;
  F.extrude([[-m, Y3], [m, Y3], [m, yd(m) - 0.08], [0, giebel - 0.08], [-m, yd(m) - 0.08]], -3, Z[2], blau, { caps: 'f', sides: false });
  F.box(0, Y3, Z[2] - 0.4, 2 * m, 0.02, 0.8, blau, { skip: 'tkflr', bottom: true });
  for (const s of [-1, 1]) F.quad(...(s > 0 ? [[m, Y3, Z[2]], [m, Y3, -3], [m, yd(m) - 0.08, -3], [m, yd(m) - 0.08, Z[2]]] : [[-m, Y3, -3], [-m, Y3, Z[2]], [-m, yd(m) - 0.08, Z[2]], [-m, yd(m) - 0.08, -3]]), blau);
  b.at(0, 0, Z[2], 0, () => {
    for (const x of [-0.5, 0.5]) { fenster(b, x, Y3 + 1.02, 0.8, 0.82, { quer: 1 }); keil(b, x, 0.74, 0.24, Y3 + 0.32, Y3 + 0.94, creme); }
    eckpaar(b, [[1.06, Y3 + 0.34], [1.92, Y3 + 0.34], [1.06, Y3 + 1.36]], creme);
    if (!lod) eckpaar(b, [[0.12, Y3 + 2.02], [0.62, Y3 + 2.02], [0.12, Y3 + 2.66]], creme);
  });
  // die Dächer: hinten rote Ziegel längs zum Platz, vorn quer dazu der kleine Giebel mit Brettern aus Schiefer
  const [zv, zf] = [Z[0] + 0.36, (Z[0] - TIEF) / 2];
  const t = Y2 - 0.02;
  b.dach(() => {
    F.quad([-r - 0.14, t, zv], [r + 0.14, t, zv], [r + 0.14, first, zf], [-r - 0.14, first, zf], ziegel);
    F.quad([r + 0.14, t, -TIEF - 0.36], [-r - 0.14, t, -TIEF - 0.36], [-r - 0.14, first, zf], [r + 0.14, first, zf], ziegel);
  }, DACH);
  ueberstand(b, r, 0.14, zv, zf, t, first);
  for (const s of [-1, 1]) {
    F.box(s * (r + m) / 2 + s * 0.07, t - 0.14, zv - 0.02, r - m + 0.12, 0.15, 0.16, ort, { bottom: true });
    F.quad(...(s > 0 ? [[m, t - 0.1, zv], [m, t - 0.1, Z[0] - 0.02], [r + 0.14, t - 0.1, Z[0] - 0.02], [r + 0.14, t - 0.1, zv]] : [[-r - 0.14, t - 0.1, zv], [-r - 0.14, t - 0.1, Z[0] - 0.02], [-m, t - 0.1, Z[0] - 0.02], [-m, t - 0.1, zv]]), tief);
    b.at(s * (r + 0.1), 0, 0, -Math.PI / 2, () => brett(b, [[zv, t + 0.02], [zf, first + 0.02], [-TIEF - 0.36, t + 0.02]], 0.22, s > 0 ? -0.06 : -0.02, s > 0 ? 0.02 : 0.06, ort));
  }
  giebeldach(b, R, Y3 - 0.24, giebel, zf + 0.3, Z[2] + 0.34, ziegel, Z[2]);
  for (const s of [-1, 1]) brett(b, [[s * R, Y3 - 0.23], [0, giebel + 0.03]], 0.3, Z[2] + 0.3, Z[2] + 0.42, ort);
  rohr(b, -r - 0.04, 0.34, 0.1, t - 0.1);
}

// ---- Nummer 23: dunkles Holz, weiße Felder, unten ein grüner Laden -----------------------------------------------------------------------------
const H23 = { mitte: -10, r: 4.65, y: [4.15, 7.7], first: 13.4 };
function haus23(b) {
  const { F, lod } = b;
  const { dunkel, weiss, gruen, alt, tief, fliese, gold, bohle, knopf, ort } = FARBE;
  const { r, y: [Y1, Y2], first } = H23;
  F.box(0, 0, -TIEF / 2, 2 * r - 0.1, Y1, TIEF - 0.02, gruen, { skip: 'tb' });
  // der Laden: drei dunkle Fenster mit Streifen darüber, ein Sockel aus dunklen Ziegeln, in der Mitte der Eingang
  for (const [x0, x1] of [[-4.45, -1.15], [0.75, 4.5]]) F.box((x0 + x1) / 2, 0, 0.05, x1 - x0, 0.52, 0.12, fliese, { skip: 'kb' });
  for (const [x0, x1] of [[-3.95, -1.85], [1.2, 2.95], [3.4, 4.25]]) {
    scheibe(b, x0, x1, 0.56, 2.72, lod ? gruen : gold, 0.05);
    F.rect((x0 + x1) / 2, 2.78, 0.02, x1 - x0, 0.52, FARBE.grau);
    if (!lod) for (let i = 1, n = Math.round((x1 - x0) / 0.24); i < n; i++) F.rect(x0 + (i * (x1 - x0)) / n, 2.78, 0.032, 0.05, 0.52, gruen);
    leiste(b, (x0 + x1) / 2, 3.42, x1 - x0 + 0.3, 0.12, 0.12, gruen);
  }
  F.rect(-0.2, 0.02, 0.02, 1.4, 2.76, tief);
  F.rect(-0.2, 2.86, 0.03, 1.46, 0.5, FARBE.eisen);
  leiste(b, -0.2, 3.42, 1.9, 0.12, 0.22, dunkel);
  for (const x of [-1.04, 0.64]) {
    F.box(x, 0.02, 0.06, 0.2, 3.36, 0.12, gruen, { skip: 'kb' });
    if (!lod) for (const y of [2.75, 1.3]) F.box(x, y, 0.13, 0.16, 0.4, 0.06, bohle, { skip: 'k', bottom: true });
  }
  if (!lod) for (let i = 0; i < 7; i++) F.box(-0.2 + (i - 3) * 0.2, 0.05, 0.05, 0.03, 1.62, 0.03, FARBE.eisen, { skip: 'tb' });
  // das Stockwerk: vier Fenster, dazwischen die weißen Felder in drei Reihen
  const Z = [0.24, 0.46];
  balkenkoepfe(b, r - 0.02, Y1, 0, Z[0], 7, { balken: dunkel });
  stock(b, r, Y1, Y2 - 0.02, Z[0], dunkel);
  const REIHEN = [[0.42, 1.1], [1.28, 2.2], [2.36, 3.22]];
  b.at(0, 0, Z[0], 0, () => {
    for (const x of [-3.3, -1.32, 1, 2.98]) { fenster(b, x, Y1 + 1.24, 1.24, 2, { quer: 1, holm: 0.66 }); feld(b, x - 0.62, x + 0.62, Y1 + 0.42, Y1 + 1.1, weiss); }
    for (const [x, w] of [[-4.28, 0.36], [-2.31, 0.38], [-0.38, 0.28], [0.1, 0.22], [1.99, 0.3], [3.86, 0.24], [4.4, 0.3]]) for (const [y0, y1] of REIHEN) if (!lod || w > 0.29) feld(b, x - w / 2, x + w / 2, Y1 + y0, Y1 + y1, weiss);
  });
  // der Giebel: drei Fenster, darüber noch eins in der Spitze
  balkenkoepfe(b, r - 0.02, Y2, Z[0], Z[1] - Z[0], 7, { balken: dunkel });
  const R = r + 0.3;
  const yd = x => first - ((first - Y2 + 0.28) * x) / R;
  F.extrude([[-r, Y2], [r, Y2], [r, yd(r) - 0.08], [0, first - 0.08], [-r, yd(r) - 0.08]], -TIEF, Z[1], dunkel, { bottom: true });
  b.at(0, 0, Z[1], 0, () => {
    for (const x of [-1.86, 0, 1.86]) { fenster(b, x, Y2 + 1.02, 1.06, 1.56, { quer: 1, holm: 0.64 }); feld(b, x - 0.55, x + 0.55, Y2 + 0.3, Y2 + 0.9, weiss); }
    fenster(b, 0, Y2 + 3.84, 0.96, 1.12, { quer: 1 });
    for (const [y0, y1] of [[0.3, 1.42], [1.56, 2.58]]) paar(b, 0.72, 1.14, Y2 + y0, Y2 + y1, weiss);
    eckpaar(b, [[2.58, Y2 + 0.3], [3.38, Y2 + 0.3], [3.38, yd(3.38) - 0.42], [2.58, Y2 + 1.62]], weiss);
    eckpaar(b, [[3.56, Y2 + 0.3], [4.06, Y2 + 0.3], [3.56, yd(3.56) - 0.42]], weiss);
    eckpaar(b, [[2.58, Y2 + 1.78], [3.02, Y2 + 1.78], [2.58, yd(2.58) - 0.42]], weiss);
    feld(b, -0.56, 0.56, Y2 + 2.92, Y2 + 3.7, weiss);
    eckpaar(b, [[0.74, Y2 + 2.92], [2.02, Y2 + 2.92], [1.26, yd(1.26) - 0.42], [0.74, Y2 + 3.7]], weiss);
    eckpaar(b, [[0.64, Y2 + 3.86], [1.14, Y2 + 3.86], [0.64, yd(0.64) - 0.42]], weiss);
  });
  giebeldach(b, R, Y2 - 0.28, first, -TIEF - 0.2, Z[1] + 0.34, alt, Z[1]);
  for (const s of [-1, 1]) brett(b, [[s * R, Y2 - 0.26], [0, first + 0.03]], 0.24, Z[1] + 0.3, Z[1] + 0.4, dunkel);
  for (const s of [-1, 1]) F.box(s * (R + 0.02), Y2 - 0.42, (Z[1] + 0.28 - TIEF) / 2, 0.15, 0.15, Z[1] + 0.28 + TIEF, ort, { bottom: true });
  kamin(b, -2.3, 10.4, -5.2, 0.9, 1.9);
  kamin(b, 2.2, 10.4, -4.4, 0.62, 1.7);
  kamin(b, 3.1, 9.2, -8, 0.62, 1.9);
  // auf der Spitze eine goldene Kugel und das kleine Schiff
  const z = Z[1] + 0.12;
  F.rod([0, first - 0.05, z], [0, first + 1.9, z], 0.035, FARBE.eisen, { seg: lod ? 4 : 5 });
  F.ball(0, first + 0.52, z, 0.24, knopf, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.extrude(outward([[-0.4, 0.05], [0.2, 0], [0.46, 0.18], [-0.46, 0.2]].map(([p, q]) => [p, first + 1.3 + q])), z - 0.02, z + 0.02, ort, { bottom: true });
  F.extrude(outward([[-0.04, 0.24], [0.4, 0.26], [0.34, 0.74], [0, 0.7]].map(([p, q]) => [p, first + 1.3 + q])), z - 0.02, z + 0.02, knopf, { bottom: true });
}

// ---- Nummer 24: graues Holz, der Giebel ragt zweimal vor ---------------------------------------------------------------------------------------
const H24 = { mitte: -0.35, r: 4.5, y: [4.5, 8.6, 11.42, 12.96], first: 14.2 };
function haus24(b) {
  const { F, lod } = b;
  const { grau, hellgrau, neu, tief, bohle, gold, knopf, glas, holz } = FARBE;
  const { r, y: [Y1, Y2, Y3, Y4], first } = H24;
  F.box(0, 0, -TIEF / 2, 2 * r - 0.1, Y1, TIEF - 0.02, grau, { skip: 'tb' });
  // unten zwei große Schaufenster, links die Haustür, rechts der Eingang mit dem Gitter
  for (const [x0, x1] of [[-4.05, -2.6], [-2.3, -0.16], [0.06, 2.12], [2.3, 4.05]]) feld(b, x0, x1, 3.3, 4.08, hellgrau);
  scheibe(b, -2.32, -0.06, 0.3, 3.14);
  scheibe(b, 0.1, 2.22, 0.3, 3.14);
  F.rect(-3.5, 0.04, 0.02, 1.22, 3.06, hellgrau);
  for (const [y, h] of [[0.1, 1.98], [2.2, 0.82]]) b.G.rect(-3.56, y, 0.034, 0.92, h, glas, { licht: true });
  F.rect(3.2, 0.04, 0.02, 1.7, 2.72, tief);
  leiste(b, 3.2, 2.76, 1.74, 0.4, 0.06, grau);
  if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const [x, y] = [3.2 + s * (0.85 - (i % 3) * 0.55), 0.1 + Math.floor(i / 3) * 0.86];
    if (Math.abs(x - s * 0.55 - 3.2) < 0.86) b.at(0, 0, 0.03, 0, () => strebe(b, x, y, x - s * 0.55, y + 0.86, FARBE.blei, 0.035));
  }
  leiste(b, 0, 4.16, 2 * r - 0.14, 0.12, 0.1, grau);
  // das Stockwerk mit vier hohen Fenstern
  const Z = [0.24, 0.46, 0.66];
  const art = { balken: grau, streifen: gold };
  balkenkoepfe(b, r - 0.02, Y1, 0, Z[0], 8, art);
  stock(b, r, Y1, Y2 - 0.02, Z[0], grau);
  b.at(0, 0, Z[0], 0, () => {
    for (const [i, x] of [-3, -0.92, 0.98, 2.98].entries()) {
      fenster(b, x, Y1 + 1.16, 1.16, 2.34, { quer: 1, oben: 1, holm: 0.56 });
      feld(b, x - 0.62, x + 0.62, Y1 + 3.58, Y1 + 3.76, hellgrau);
      if (i % 2) keil(b, x, 1.2, 0.66, Y1 + 0.4, Y1 + 1.02, hellgrau); else feld(b, x - 0.6, x + 0.6, Y1 + 0.4, Y1 + 1.02, hellgrau);
    }
    for (const [x, w] of [[-4.12, 0.42], [-1.96, 0.42], [0.03, 0.16], [1.98, 0.2], [4.1, 0.26]]) {
      if (lod && w < 0.3) continue;
      for (const [y0, y1] of [[1.16, 2.3], [2.44, 3.76]]) feld(b, x - w / 2, x + w / 2, Y1 + y0, Y1 + y1, hellgrau);
      if (w > 0.3) eck(b, [[x - w / 2, Y1 + 1.02], [x + w / 2, Y1 + 1.02], [x + w / 2, Y1 + 0.4]], hellgrau); else feld(b, x - w / 2, x + w / 2, Y1 + 0.4, Y1 + 1.02, hellgrau);
    }
    // an den Ecken je eine bunte Säule
    for (const s of [-1, 1]) { F.box(s * (r - 0.07), Y1 + 0.5, 0.05, 0.1, 2.9, 0.1, gold, { skip: 'k', bottom: true }); if (!lod) for (const y of [0.4, 3.4]) F.box(s * (r - 0.07), Y1 + y, 0.06, 0.13, 0.16, 0.13, bohle, { skip: 'k', bottom: true }); }
  });
  // der Giebel, untere Hälfte
  balkenkoepfe(b, r - 0.02, Y2, Z[0], Z[1] - Z[0], 8, art);
  const R = r + 0.26;
  const yd = x => first - ((first - Y2 + 0.24) * x) / R;
  const breit = y => ((first - y) * R) / (first - Y2 + 0.24);
  const [m3, m4] = [breit(Y3 + 0.08), breit(Y4 + 0.08)];
  F.extrude([[-r, Y2], [r, Y2], [r, yd(r) - 0.08], [m3, Y3], [-m3, Y3], [-r, yd(r) - 0.08]], -TIEF, Z[1], grau, { bottom: true });
  b.at(0, 0, Z[1], 0, () => {
    for (const s of [-1, 1]) fenster(b, s * 0.72, Y2 + 1.2, 1.16, 1.44, { quer: 2 });
    feld(b, -0.62, 0.62, Y2 + 0.34, Y2 + 1.04, hellgrau);
    eckpaar(b, [[1.0, Y2 + 0.34], [1.6, Y2 + 0.34], [1.92, Y2 + 1.02], [0.8, Y2 + 1.02]].map(([x, y]) => [x + 0.04, y]), hellgrau);
    paar(b, 1.5, 2.1, Y2 + 1.2, Y2 + 2.44, hellgrau);
    eckpaar(b, [[2.24, Y2 + 1.2], [2.76, Y2 + 1.2], [2.76, yd(2.76) - 0.4], [2.24, Y2 + 2.44]], hellgrau);
    eckpaar(b, [[2.24, Y2 + 1.02], [2.76, Y2 + 1.02], [2.54, Y2 + 0.34], [2.36, Y2 + 0.34]], hellgrau);
    eckpaar(b, [[2.98, Y2 + 0.34], [3.96, Y2 + 0.34], [3.36, Y2 + 1.02], [2.98, Y2 + 1.02]], hellgrau);
    if (!lod) eckpaar(b, [[2.94, Y2 + 1.2], [3.18, Y2 + 1.2], [2.94, Y2 + 1.5]], hellgrau);
  });
  // obere Hälfte, darüber die kleine Spitze
  balkenkoepfe(b, m3 - 0.12, Y3, Z[1], Z[2] - Z[1], 4, art);
  F.extrude([[-m3, Y3], [m3, Y3], [0, first - 0.08]], Z[1] - 0.1, Z[2], grau, { bottom: true });
  b.at(0, 0, Z[2], 0, () => {
    eckpaar(b, [[0.3, Y3 + 0.24], [1.68, Y3 + 0.24], [0.98, Y3 + 0.92], [0.06, Y3 + 0.92]], hellgrau);
    eckpaar(b, [[0.09, Y3 + 1.04], [0.88, Y3 + 1.04], [0.72, Y3 + 1.2], [0.09, Y3 + 1.2]], hellgrau);
    leiste(b, 0, Y4 - 0.26, 2 * m4 - 0.1, 0.11, 0.07, gold);
    leiste(b, 0, Y4 - 0.15, 2 * m4 - 0.26, 0.09, 0.09, holz);
    eckpaar(b, [[0.09, Y4 + 0.06], [0.62, Y4 + 0.06], [0.09, Y4 + 0.62]], hellgrau);
  });
  giebeldach(b, R, Y2 - 0.24, first, -TIEF - 0.2, Z[1] + 0.3, neu, Z[1]);
  for (const s of [-1, 1]) {
    brett(b, [[s * R, Y2 - 0.22], [s * (m3 + 0.02), Y3 + 0.12]], 0.26, Z[1] + 0.26, Z[1] + 0.36, neu);
    // oben steht das Dach weiter vor
    const p = [[s * m3, Y3 + 0.12, Z[2] + 0.3], [s * m3, Y3 + 0.12, Z[1] + 0.2], [0, first + 0.04, Z[1] + 0.2], [0, first + 0.04, Z[2] + 0.3]];
    b.dach(() => F.quad(...(s > 0 ? p : p.reverse()), neu), DACH);
    brett(b, [[s * (m3 + 0.05), Y3 + 0.1], [0, first + 0.06]], 0.26, Z[2] + 0.26, Z[2] + 0.36, neu);
    F.box(s * (R + 0.02), Y2 - 0.38, (Z[1] + 0.24 - TIEF) / 2, 0.15, 0.15, Z[1] + 0.24 + TIEF, FARBE.ort, { bottom: true });
  }
  // auf der Spitze ein roter Stab, zwei goldene Kugeln und eine Wetterfahne
  const z = Z[2] + 0.1;
  F.rod([0, first - 0.05, z], [0, first + 0.62, z], 0.075, bohle, { seg: lod ? 4 : 6, r1: 0.05 });
  F.rod([0, first + 0.6, z], [0, first + 2.7, z], 0.03, FARBE.eisen, { seg: lod ? 4 : 5 });
  for (const [y, q] of [[0.74, 0.2], [1.72, 0.14]]) F.ball(0, first + y, z, q, knopf, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.box(-0.02, first + 2.2, z, 1.1, 0.05, 0.03, FARBE.eisen, { bottom: true });
  F.box(0.36, first + 2.12, z, 0.5, 0.42, 0.03, FARBE.eisen, { bottom: true });
}

// ---- Nummer 25: das breite helle Haus mit dem Dreiecksgiebel --------------------------------------------------------------------------------------
const H25 = { mitte: 13.35, r: 8.75, stock: 4.55, traufe: 8.75, giebel: [11.9, 14.72], first: 14.9, halb: 4.25 };
/** Fenster im breiten grauen Rahmen, unten der Blumenkasten aus Blech. */
function rahmenfenster(b, x, y, h, quer) {
  const { F, lod } = b;
  F.box(x, y, 0.02, 1.4, h, 0.09, FARBE.rahmen, { skip: 'k', bottom: true });
  F.box(x, y - 0.24, 0.12, 1.5, 0.26, 0.28, FARBE.rahmen, { skip: 'k', bottom: true });
  b.at(0, 0, 0.05, 0, () => fenster(b, x, y + 0.14, 1.12, h - 0.28, { quer: lod ? 0 : quer, holm: 0.76 }));
}
/** Zwischen zwei Fenstern drei Felder übereinander, durch das unterste läuft ein schräger Balken. s: seine Richtung */
function saeule(b, x, w, reihen, s) {
  const { rosa, beige } = FARBE;
  for (const [y0, y1] of reihen) feld(b, x - w / 2, x + w / 2, y0, y1, rosa);
  const [y0, y1] = reihen[0];
  if (!b.lod) b.at(0, 0, 0.014, 0, () => strebe(b, x - s * (w / 2 - 0.07), y0, x + s * (w / 2 - 0.07), y1, beige, 0.13));
}
function haus25(b) {
  const { F, G, lod } = b;
  const { beige, rosa, blei, quader, fuge, braun, holz, glas, tief } = FARBE;
  const { r, stock: Y1, traufe: Y2, giebel: [Y3, Y4], first, halb } = H25;
  // unten Platten aus gelbem Sandstein mit Fugen
  F.box(0, 0, -TIEF / 2, 2 * r, Y1, TIEF, quader, { skip: 'tb' });
  if (!lod) for (let i = 1; i < 8; i++) F.rect(0, i * 0.52, 0.01, 2 * r - 0.02, 0.028, fuge);
  for (const [x0, x1] of [[0.01 - r, -7.72], [-6.48, -1.2], [1.2, r - 0.01]]) F.box((x0 + x1) / 2, 0, 0.03, x1 - x0, 0.4, 0.1, quader, { skip: 'kb' }); // (offen vor den beiden Türen)
  for (const x of [-4.75, -2.4, 2.5, 4.8, 7]) {
    F.rect(x, 0.72, 0.024, 1.3, 2.42, holz);
    for (const [y, h] of [[0.8, 1.66], [2.56, 0.5]]) G.rect(x, y, 0.036, 1.14, h, glas, { licht: true });
  }
  F.rect(-7.1, 0.16, 0.024, 1.2, 2.96, tief);
  for (const [y, h] of [[0.2, 2.1], [2.42, 0.62]]) G.rect(-7.05, y, 0.036, 0.94, h, glas, { licht: true });
  F.box(-7.1, 0.02, 0.24, 1.7, 0.16, 0.5, quader, { skip: 'kb' });
  // der Eingang in der Mitte: ein Vorbau mit kleinem Giebel
  F.extrude([[-1.4, 2.5], [1.4, 2.5], [1.4, 3.16], [0, 3.62], [-1.4, 3.16]], 0, 0.42, quader, { bottom: true, caps: 'f' });
  for (const s of [-1, 1]) { F.box(s * 1.22, 0.02, 0.2, 0.34, 2.48, 0.4, quader, { skip: 'kb' }); brett(b, [[s * 1.56, 3.16], [0, 3.72]], 0.07, -0.02, 0.5, braun); }
  F.rect(0, 0.02, 0.02, 2.1, 2.48, tief);
  G.rect(0, 0.06, 0.034, 1.1, 1.96, glas, { licht: true });
  for (const x of [-0.6, 0, 0.6]) F.rect(x, 0.04, 0.05, 0.07, 2.02, holz);
  F.rect(0, 2.02, 0.05, 1.27, 0.07, holz);
  // das graue Gesims, darüber das helle Fachwerk mit sieben Fenstern
  leiste(b, 0, 4.12, 2 * r - 0.02, 0.2, 0.08, blei);
  leiste(b, 0, 4.32, 2 * r - 0.02, 0.23, 0.16, blei);
  F.box(0, Y1, -TIEF / 2, 2 * r - 0.04, Y2 - Y1 - 0.02, TIEF - 0.04, beige, { skip: 'tblr' });
  seiten(b, r - 0.02, Y1, Y2, first, { zv: -0.02, aus: 0.44 }, beige);
  const FEN = [-7, -4.7, -2.35, 0, 2.35, 4.7, 7];
  for (const [i, x] of FEN.entries()) {
    rahmenfenster(b, x, 5.5, 2.52, 2);
    feld(b, x - 0.66, x + 0.66, 4.76, 5.2, rosa);
    if (i) saeule(b, (x + FEN[i - 1]) / 2, 0.6, [[4.76, 5.77], [5.94, 6.97], [7.14, 8.2]], i % 2 ? -1 : 1);
  }
  for (const s of [-1, 1]) saeule(b, s * 8.13, 0.52, [[4.76, 5.77], [5.94, 6.97], [7.14, 8.2]], -s);
  // die Mitte reicht ein Stockwerk höher
  F.box(0, Y2 - 0.02, -1.98, 2 * halb, Y3 - Y2 + 0.02, 4, beige, { skip: 'ktb' });
  b.at(0, 0, 0.02, 0, () => {
    leiste(b, 0, Y2 - 0.36, 2 * halb - 0.02, 0.32, 0.1, blei);
    for (const x of [-2.35, 0, 2.35]) { rahmenfenster(b, x, 9.52, 1.86, 1); feld(b, x - 0.66, x + 0.66, 8.84, 9.22, rosa); }
    const oben = [[8.84, 9.98], [10.14, 11.42]];
    for (const [x, s] of [[-3.63, 1], [-1.17, -1], [1.17, 1], [3.63, -1]]) saeule(b, x, 0.62, oben, s);
    leiste(b, 0, Y3 - 0.26, 2 * halb + 0.1, 0.28, 0.16, blei);
  });
  // der Dreiecksgiebel mit dem Fenster aus zwei halben Rosetten
  const R = halb + 0.3;
  const yd = x => Y4 - ((Y4 - Y3 - 0.02) * x) / R;
  F.extrude([[-halb, Y3], [halb, Y3], [halb, yd(halb) - 0.07], [0, Y4 - 0.07], [-halb, yd(halb) - 0.07]], -5, 0.02, beige, { caps: 'f' });
  b.at(0, 0, 0.02, 0, () => {
    for (const s of [-1, 1]) brett(b, [[s * R, Y3 + 0.03], [0, Y4 + 0.03]], 0.2, -0.01, 0.24, blei);
    feld(b, -0.6, 0.6, Y3 + 0.16, Y3 + 0.5, rosa);
    paar(b, 0.82, 1.42, Y3 + 0.16, Y3 + 0.5, rosa);
    eckpaar(b, [[1.62, Y3 + 0.16], [3.5, Y3 + 0.16], [3.06, Y3 + 0.5], [1.62, Y3 + 0.5]], rosa);
    eckpaar(b, [[1.62, Y3 + 0.64], [2.72, Y3 + 0.64], [1.62, yd(1.62) - 0.42]], rosa);
    eckpaar(b, [[0.82, Y3 + 0.64], [1.42, Y3 + 0.64], [1.42, yd(1.42) - 0.42], [0.82, yd(0.82) - 0.42]], rosa);
    eck(b, [[-0.62, Y3 + 1.62], [0.62, Y3 + 1.62], [0.62, yd(0.62) - 0.42], [0, Y4 - 0.42], [-0.62, yd(0.62) - 0.42]], rosa);
    const y = Y3 + 1.04;
    F.box(0, y - 0.42, 0.02, 1.24, 0.86, 0.07, holz, { skip: 'k', bottom: true });
    G.extrude(circle(1, lod ? 8 : 18).map(([p, q]) => [p * 0.52, y + 0.01 + q * 0.36]), 0.055, 0.066, glas, { ...FLACH, licht: b.brennt(0, y) });
    F.rect(0, y - 0.4, 0.08, 0.07, 0.82, holz);
    if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; b.at(0, 0, 0.068, 0, () => strebe(b, s * 0.26 - Math.cos(a) * 0.2, y + 0.01 - Math.sin(a) * 0.29, s * 0.26 + Math.cos(a) * 0.2, y + 0.01 + Math.sin(a) * 0.29, holz, 0.03)); }
  });
  // das Dach: längs zum Platz, in der Mitte quer dazu, links und rechts je eine Gaube
  const [zv, zf, t] = [0.42, -TIEF / 2, Y2 - 0.02];
  const neig = (first - t) / (zv - zf);
  b.dach(() => {
    F.quad([-r - 0.16, t, zv], [r + 0.16, t, zv], [r + 0.16, first, zf], [-r - 0.16, first, zf], braun);
    F.quad([r + 0.16, t, -TIEF - 0.42], [-r - 0.16, t, -TIEF - 0.42], [-r - 0.16, first, zf], [r + 0.16, first, zf], braun);
    for (const s of [-1, 1]) { const p = [[s * R, Y3 + 0.08, 0.24], [s * R, Y3 + 0.08, zf + 0.4], [0, Y4 + 0.06, zf + 0.4], [0, Y4 + 0.06, 0.24]]; F.quad(...(s > 0 ? p : p.reverse()), braun); }
  }, DACH);
  ueberstand(b, r, 0.16, zv, zf, t, first);
  for (const s of [-1, 1]) {
    const [m, w] = [(s * (r + halb - 0.07)) / 2, r - halb + 0.23]; // (beginnt 15 cm vor der Ecke des Quergiebels, sonst sieht man dort unter das Dach)
    F.box(m, t - 0.13, zv, w, 0.15, 0.17, blei, { bottom: true });
    F.quad([m - w / 2, t - 0.08, zv], [m - w / 2, t - 0.08, -0.06], [m + w / 2, t - 0.08, -0.06], [m + w / 2, t - 0.08, zv], beige);
    b.at(s * (r + 0.12), 0, 0, -Math.PI / 2, () => brett(b, [[zv, t + 0.02], [zf, first + 0.02], [-TIEF - 0.42, t + 0.02]], 0.2, s > 0 ? -0.06 : -0.02, s > 0 ? 0.02 : 0.06, braun));
    rohr(b, s * (r - 0.02), 0.12, 0.4, t - 0.1);
    b.at(s * 6.75, 0, 0, 0, () => {
      const zg = zv - (9.3 - t) / neig; // hier steht die Vorderseite der Gaube
      F.box(0, 9.25, zg - 1, 1.42, 1.5, 2, beige, { skip: 'ktb' });
      b.at(0, 0, zg, 0, () => fenster(b, 0, 9.42, 0.96, 1.14, { quer: 1 }));
      F.extrude([[-0.76, 10.75], [0.76, 10.75], [0, 11.34]], zg - 2.4, zg + 0.08, rosa, { bottom: true, caps: 'f', sides: false });
      F.box(0, 10.7, zg + 0.06, 1.72, 0.1, 0.16, holz, { bottom: true });
      giebeldach(b, 0.94, 10.72, 11.5, zg - 2.6, zg + 0.2, braun, zg + 0.1);
      for (const q of [-1, 1]) brett(b, [[q * 0.94, 10.74], [0, 11.52]], 0.12, zg + 0.16, zg + 0.24, holz);
    });
  }
  kamin(b, -4.75, 13.6, zf + 0.2, 1.35, 2.2);
}

/** Zwischen zwei Häusern ein Tor aus Brettern. */
const tor = (b, x, w, h, farbe) => b.F.box(x, 0, -0.4, w, h, 0.1, farbe, { skip: 'kb' });

export const grosserPlanCelle = bauwerk(45.2, 13.2, 17.2, b => b.xf([0, 0, 0], [0, 0, 0], 1, () => {
  b.at(H22.mitte, 0, 0, 0, () => haus22(b));
  b.at(H23.mitte, 0, -0.03, 0, () => haus23(b));
  b.at(H24.mitte, 0, 0, 0, () => haus24(b));
  b.at(H25.mitte, 0, -0.05, 0, () => haus25(b));
  tor(b, -14.88, 0.6, 3.3, FARBE.gruen);
  tor(b, -5.1, 0.6, 3.1, FARBE.dunkel);
  tor(b, 4.38, 0.55, 3.1, FARBE.grau);
}));

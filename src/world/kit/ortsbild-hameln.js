// Hameln: das Hochzeitshaus von 1617 mit seiner langen Seite zum Platz, drei Zwerchhäusern und den großen Volutengiebeln an beiden Enden,
// links der Giebel mit dem Glockenspiel. Dahinter steht die Marktkirche St. Nicolai mit ihrem grünen Turmhelm.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die lange Seite steht bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { rundum } from './ortsbild-kirchen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flach, leiste } from './ortsbild-landsberg.js';

const SAND = mix(mix(FASSADE.muschel, STEIN.gelbsand, 0.28), FASSADE.kalk, 0.35);
const FARBE = {
  stein: SAND, band: mix(SAND, FASSADE.schiefer, 0.4), sims: mix(SAND, FASSADE.schiefer, 0.6), glatt: mix(SAND, FASSADE.travertin, 0.4), rolle: mix(SAND, FASSADE.schiefer, 0.5), rille: mix(SAND, FASSADE.anthrazit, 0.85),
  weiss: mix(FASSADE.weiss, FASSADE.frost, 0.5), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.3), tor: mix(HOLZ.laerche, FASSADE.ziegel, 0.4), tuer: mix(HOLZ.eiche, HOLZ.honig, 0.35),
  bronze: mix(mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.62), P.ink, 0.15), bronzehell: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.4), glocke: mix(mix(DECKE.blechgruen, P.ink, 0.5), FASSADE.schiefer, 0.2), patina: mix(DECKE.blechgruen, DECKE.kupfer, 0.4),
  dach: mix(mix(DECKE.braun, DECKE.holzschindel, 0.75), DECKE.pech, 0.45), first: mix(DECKE.holzschindel, DECKE.schindel, 0.5), gaube: mix(DECKE.dunkelrot, HOLZ.schwarz, 0.45), lamelle: mix(FASSADE.zink, FASSADE.blech, 0.4),
  putz: mix(PUTZ.land[0], FASSADE.duene, 0.5), eisen: mix(P.darkMetal, P.ink, 0.5), tafel: mix(FASSADE.travertin, FASSADE.kiesel, 0.4), rohr: mix(HOLZ.schwarz, P.ink, 0.2),
};
const NUR = { caps: 'f', sides: false };

// ---- Maße -------------------------------------------------------------------------------------------------------------------------------
const [L, T] = [21.25, 15.1]; // halbe Länge, Tiefe
const [TRAUFE, FIRST, UEBER] = [11.36, 20.6, 0.35]; // Dachkante, First, Überstand vorn
const MITTE = -T / 2;
const STEIL = (FIRST - TRAUFE) / (UEBER - MITTE);
const dachZ = y => UEBER - (y - TRAUFE) / STEIL; // so weit hinten liegt die vordere Dachfläche auf der Höhe y
const ZWERCH = [-14.2, 0.4, 14.1]; // die drei Zwerchhäuser
const ACHSEN = [-18.83, -14.64, -10.57, -6.62, -2.57, 1.31, 6.25, 10.7, 14.35, 18.75]; // Fensterpaare in den oberen Stockwerken
// Erdgeschoss: [x, Breite]
const UNTEN = [[-19.55, 0.86], [-18, 0.86], [-11.3, 0.86], [-9.7, 0.86], [-7.05, 0.86], [-5.55, 0.86], [1, 0.72], [2.07, 0.72], [4.33, 0.8], [6.8, 0.86], [8.4, 0.86], [10.6, 0.72], [11.65, 0.72], [18.75, 0.8], [20, 0.8]];
// Gesimse rund ums Haus: [unten, Höhe, Vorsprung]
const GESIMSE = [[4.02, 0.16, 0.07], [4.44, 0.3, 0.24], [5.2, 0.3, 0.24], [7.71, 0.13, 0.07], [8.12, 0.33, 0.26], [10.56, 0.2, 0.08], [10.98, 0.36, 0.34]];
// Bänder aus geschnitzten Steinen an der langen Seite: [unten, Höhe]
const BAENDER = [[1.92, 0.27], [2.5, 0.27], [3.02, 0.27], [3.7, 0.27], [6.03, 0.29], [6.63, 0.29], [7.23, 0.29], [9.02, 0.29], [9.52, 0.29], [10.14, 0.29]];

// ---- Einzelteile ------------------------------------------------------------------------------------------------------------------------
/** Ein weißes Fenster in der Mauer: x Mitte, y unten; o: { spalten, reihen, kaempfer (Anteil), vor } */
function licht(b, x, y, w, h, o = {}) {
  const { F, G, lod } = b;
  const { spalten = 1, reihen = 2, kaempfer = 0.5, vor = 0.03 } = o;
  const { weiss, glas } = FARBE;
  F.rect(x, y, vor, w, h, weiss);
  const an = b.brennt(x, y);
  if (lod) { G.rect(x, y + 0.08, vor + 0.02, w - 0.16, h - 0.16, glas, { licht: an }); return; }
  const mitte = y + h * kaempfer;
  for (const [y0, y1] of [[y + 0.07, mitte - 0.04], [mitte + 0.04, y + h - 0.07]]) {
    G.rect(x, y0, vor + 0.016, w - 0.14, y1 - y0, glas, { licht: an });
    for (let i = 1; i < spalten; i++) F.rect(x - w / 2 + (w * i) / spalten, y0, vor + 0.03, 0.05, y1 - y0, weiss);
    for (let i = 1; i < reihen; i++) F.rect(x, y0 + ((y1 - y0) * i) / reihen - 0.015, vor + 0.03, w - 0.14, 0.03, weiss);
  }
}
/** Eine Gruppe Fenster mit glattem Gewände: xs Mitten, w Breite eines Fensters. */
function gruppe(b, xs, y, w, h, o) {
  const { F } = b;
  const [a, e] = [xs[0] - w / 2, xs[xs.length - 1] + w / 2];
  F.rect((a + e) / 2, y - 0.1, 0.018, e - a + 0.26, h + 0.32, FARBE.glatt);
  for (const x of xs) licht(b, x, y, w, h, o);
}
/** Gesims an der Wand: Mitte m, Länge l, [unten, Höhe, Vorsprung]; das hohe ist zweistufig. */
function gesims(b, m, l, [y, h, vor]) {
  const { F, lod } = b;
  if (vor < 0.1 || lod) { F.box(m, y, vor / 2 - 0.005, l + 2 * vor, h, vor + 0.01, FARBE.sims, { bottom: true }); return; }
  F.box(m, y, vor * 0.3 - 0.005, l + 1.2 * vor, h * 0.45, vor * 0.6 + 0.01, FARBE.sims, { skip: 't', bottom: true });
  F.box(m, y + h * 0.45, vor / 2 - 0.005, l + 2 * vor, h * 0.55, vor + 0.01, FARBE.sims, { bottom: true });
}
/** Eine Rolle: runde Scheibe mit Rille, von der Mauerdicke d getragen. */
function rolle(b, x, y, r, z, d) {
  const { F, lod } = b;
  F.extrude(circle(r, lod ? 7 : 12, x, y), z - d, z, FARBE.rolle, { caps: 'fb' });
  if (lod) return;
  for (const [t, farbe, q] of [[0.72, FARBE.rille, 0.014], [0.5, FARBE.rolle, 0.026], [0.2, FARBE.rille, 0.038]]) F.extrude(circle(r * t, 10, x, y), z + q - 0.01, z + q, farbe, NUR);
}
/** Die beiden Voluten neben einem Giebelgeschoss: die Mauer endet bei x = s · halb, unten bei y, hoch h; m: Maßstab der Rollen. */
function voluten(b, halb, y, h, m = 1) {
  const { F, lod } = b;
  for (const s of [-1, 1]) {
    const p = [[halb - 0.05, 0], [halb + 1.75 * m, 0], [halb + 1.78 * m, 0.42 * m], [halb + 1.3 * m, 0.8 * m], [halb + 1.02 * m, 1.05 * m], [halb + 0.8 * m, 1.5 * m], [halb + 0.4 * m, h * 0.8], [halb + 0.22 * m, h - 0.02], [halb - 0.05, h - 0.02]];
    F.extrude(outward(p.map(([q, u]) => [s * q, y + u])), -0.34, -0.03, FARBE.stein, { caps: 'fb' });
    rolle(b, s * (halb + 1.33 * m), y + 0.42 * m, 0.42 * m, 0.06, 0.42);
    rolle(b, s * (halb + 0.82 * m), y + 1.26 * m, 0.4 * m, 0.05, 0.4);
    if (lod) continue;
    F.ball(s * (halb + 1.45 * m), y + 0.94 * m, -0.14, 0.12 * m, FARBE.sims, { ws: 7, hs: 5 });
    F.ball(s * (halb + 0.92 * m), y + 1.76 * m, -0.14, 0.12 * m, FARBE.sims, { ws: 7, hs: 5 });
  }
}
/** Kleiner Kopf unter einem Gesims. */
const konsole = (b, x, y) => { if (!b.lod) b.F.box(x, y - 0.3, 0.1, 0.2, 0.3, 0.2, FARBE.rolle, { skip: 'kt', bottom: true }); };
/** Glocke, die vor der Mauer hängt: x, Unterkante y, Radius r. */
function glocke(b, x, y, r) {
  const { F, lod } = b;
  const z = 0.1 + r * 1.15;
  if (lod) { F.frust(x, y, z, r * 1.9, r * 1.9, r, r, r * 1.7, FARBE.glocke, { skip: 'k' }); return; }
  const seg = r > 0.2 ? 9 : 6;
  F.lathe(x, y, z, r > 0.2 ? [[r, 0], [r * 0.94, r * 0.16], [r * 0.68, r * 0.62], [r * 0.58, r * 1.2], [r * 0.36, r * 1.6], [0, r * 1.7]] : [[r, 0], [r * 0.62, r * 0.7], [r * 0.5, r * 1.4], [0, r * 1.7]], FARBE.glocke, { seg, bottom: true });
  F.box(x, y + r * 1.64, z / 2, 0.04, 0.04, z + 0.04, FARBE.tief, { skip: 'k', bottom: true }); // der Arm, an dem sie hängt
}

// ---- Die lange Seite --------------------------------------------------------------------------------------------------------------------
/** Das große Tor: Bogen aus Stein mit Knöpfen, darin das Tor aus schrägen Brettern, darüber das Relief mit drei Figuren. */
function tor(b, x) {
  const { F, lod } = b;
  const { glatt, band, sims, tief, bronzehell, rolle: hell } = FARBE;
  const n = lod ? 8 : 16;
  F.extrude(arch(x, 3.3, 0, 3.94, n), 0, 0.14, glatt, { caps: 'f', holes: [arch(x, 2.5, 0.02, 3.52, n)] });
  F.extrude(arch(x, 2.5, 0.02, 3.52, n), 0.014, 0.026, tief, NUR);
  F.extrude(arch(x - 0.1, 2.12, 0.04, 3.2, n), 0.026, 0.04, FARBE.tor, NUR);
  F.rect(x - 0.1, 2.26, 0.056, 2.12, 0.14, bronzehell);
  for (const s of [-1, 1]) F.box(x + s * 1.46, 2.22, 0.12, 0.62, 0.2, 0.3, sims, { skip: 'k', bottom: true });
  if (lod) return;
  F.rect(x - 0.1, 0.06, 0.056, 0.06, 2.2, bronzehell);
  // die Bretter laufen schräg zur Mitte
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) F.quad(...(q => (s > 0 ? q : q.reverse()))([[x - 0.1 + s * 0.04, 0.2 + i * 0.4, 0.05], [x - 0.1 + s * 1.02, 0.5 + i * 0.4, 0.05], [x - 0.1 + s * 1.02, 0.54 + i * 0.4, 0.05], [x - 0.1 + s * 0.04, 0.24 + i * 0.4, 0.05]]), bronzehell);
  for (let i = 0; i <= 10; i++) {
    const w = (Math.PI * i) / 10;
    flach(b, circle(0.085, 6), x + Math.cos(w) * 1.45, 2.29 + Math.sin(w) * 1.45, 0.16, band);
  }
  for (const s of [-1, 1]) for (const y of [0.4, 0.8, 1.2, 1.6, 2]) flach(b, circle(0.085, 6), x + s * 1.45, y, 0.16, band);
  F.box(x, 3.66, 0.12, 0.3, 0.42, 0.24, sims, { skip: 'k', bottom: true });
  // drei Figuren im Fries über dem Tor
  for (const [d, w, h] of [[-0.85, 0.36, 0.42], [-0.14, 0.52, 0.38], [0.22, 0.24, 0.3], [0.82, 0.38, 0.42]]) { F.box(x + d, 4.75, 0.06, w * 0.8, h * 0.62, 0.12, hell, { skip: 'k' }); F.ball(x + d, 4.75 + h * 0.8, 0.08, h * 0.2, hell, { ws: 6, hs: 4 }); }
}
/** Eine der beiden Nebentüren: Pfeiler auf Sockeln, Balken und Dreiecksgiebel. */
function nebentuer(b, x, fluegel) {
  const { F, lod } = b;
  const { glatt, sims, tief, tuer, rolle: hell } = FARBE;
  F.rect(x, 0, 0.03, 1.9, 3.2, glatt);
  F.rect(x, 0.15, 0.044, 1.14, 2.52, tief);
  for (let i = 0; i < fluegel; i++) F.rect(x - 0.5 + (i + 0.5) / fluegel, 0.18, 0.058, 1 / fluegel - 0.05, 2.34, tuer);
  for (const s of [-1, 1]) {
    F.box(x + s * 0.8, 0, 0.17, 0.44, 0.75, 0.34, glatt, { skip: 'kb' });
    F.box(x + s * 0.8, 0.75, 0.13, 0.26, 1.95, 0.26, hell, { skip: 'kb' });
    if (!lod) F.box(x + s * 0.8, 2.52, 0.17, 0.38, 0.18, 0.34, sims, { skip: 'k', bottom: true });
  }
  F.box(x, 2.7, 0.16, 2.1, 0.36, 0.32, glatt, { skip: 'k', bottom: true });
  F.box(x, 3.06, 0.22, 2.5, 0.12, 0.44, sims, { skip: 'k', bottom: true });
  F.extrude([[x - 1.2, 3.18], [x + 1.2, 3.18], [x, 3.92]], 0, 0.4, sims, { caps: 'f' });
  F.extrude([[x - 0.86, 3.26], [x + 0.86, 3.26], [x, 3.78]], 0.4, 0.412, glatt, NUR);
  if (!lod) F.ball(x, 3.42, 0.42, 0.13, hell, { ws: 6, hs: 4 });
}
/** Ein Zwerchhaus: zwei Geschosse mit Lisenen und Köpfen, Voluten, oben der kleine Giebel mit Kugel und Fahne. */
function zwerchhaus(b, x) {
  const { F, lod } = b;
  const { stein, band, sims, dach, first, putz, patina, eisen } = FARBE;
  const [r, trauf, krone] = [2.77, 14.4, 16.95];
  b.at(x, 0, 0, 0, () => {
    F.extrude(outward([[-r, TRAUFE], [r, TRAUFE], [r, 14.5], [1.8, 14.5], [1.8, 16.55], [0.97, 16.55], [0.97, 17.9], [-0.97, 17.9], [-0.97, 16.55], [-1.8, 16.55], [-1.8, 14.5], [-r, 14.5]]), -0.4, 0, stein, { caps: 'fb' });
    const streifen = lod ? [] : [[11.72, 5.5], [12.86, 5.5], [13.42, 5.5], [13.98, 5.5], [15.02, 3.56], [15.62, 3.56], [17.1, 1.9]];
    for (const [y, w] of streifen) F.rect(0, y, 0.012, w, 0.27, band);
    for (const m of lod ? [] : [-2.5, -1.12, 1.12, 2.5]) { leiste(b, m, 11.4, 0.42, 1.02, 0.06, stein); leiste(b, m, 12.56, 0.42, 1.9, 0.06, stein); konsole(b, m, 14.46); }
    for (const m of lod ? [] : [-1.05, 1.05]) { leiste(b, m, 14.76, 0.36, 1.76, 0.06, stein); konsole(b, m, 16.5); }
    gesims(b, 0, 2 * r, [12.4, 0.16, 0.12]);
    gruppe(b, [-0.52, 0.52], 12.68, 0.62, 1.28);
    gesims(b, 0, 2 * r, [14.45, 0.3, 0.26]);
    voluten(b, 1.8, 14.74, 1.76, 0.6);
    gesims(b, 0, 3.6, [16.5, 0.24, 0.2]);
    voluten(b, 0.97, 16.74, 1.12, 0.42);
    gesims(b, 0, 1.94, [17.84, 0.18, 0.18]);
    // oben zwei schräge Balken, die Kugel und die Fahne aus Kupfer
    F.extrude([[-0.98, 18.02], [0.98, 18.02], [0.14, 18.95], [-0.14, 18.95]], -0.34, 0.1, sims, { caps: 'fb' });
    F.extrude([[-0.44, 18.1], [0.44, 18.1], [0, 18.66]], 0.1, 0.112, stein, NUR);
    F.ball(0, 19.08, -0.12, 0.2, sims, { ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
    F.rod([0, 19.2, -0.12], [0, 20.4, -0.12], 0.03, eisen, { seg: 4 });
    if (!lod) { F.ball(0, 19.72, -0.12, 0.11, patina, { ws: 7, hs: 5 }); F.box(-0.2, 20, -0.12, 0.36, 0.26, 0.03, patina, { bottom: true }); }
    // das Dach läuft in das große Dach hinein, die Wangen sind verputzt
    b.dach(() => {
      for (const s of [-1, 1]) {
        const q = [[s * (r + 0.05), trauf, -0.02], [0, krone, -0.02], [0, krone, dachZ(krone) - 0.12], [s * (r + 0.05), trauf, dachZ(trauf) - 0.12]];
        F.quad(...(s > 0 ? q.reverse() : q), dach);
      }
      if (!lod) F.box(0, krone - 0.05, (dachZ(krone) - 0.4) / 2, 0.26, 0.12, 0.4 - dachZ(krone) - 0.2, first, { bottom: true });
    });
    for (const s of [-1, 1]) {
      F.box(s * (r + 0.1), trauf - 0.16, dachZ(trauf) / 2 - 0.1, 0.16, 0.16, -dachZ(trauf) - 0.1, eisen, { bottom: true });
      const w = [[s * (r - 0.02), TRAUFE + 0.3, -0.4], [s * (r - 0.02), trauf - 0.06, -0.4], [s * (r - 0.02), trauf - 0.06, dachZ(trauf) - 0.05], [s * (r - 0.02), TRAUFE + 0.3, -0.45]];
      F.quad(...(s > 0 ? w.reverse() : w), putz);
    }
  });
}
/** Schleppgaube im großen Dach: x Mitte, w Breite, unten bei y; Fenster weiß oder, hoch oben, graue Lamellen. */
function gaube(b, x, w, y, h, fenster) {
  const { F, lod } = b;
  const { gaube: rot, dach, lamelle } = FARBE;
  const [vorn, oben] = [dachZ(y), y + h];
  const flachheit = 0.42;
  const hinten = z => oben + 0.05 + flachheit * (vorn + 0.25 - z);
  // dort trifft das flache Dach der Gaube auf das große
  const ende = (TRAUFE + STEIL * UEBER - oben - 0.05 - flachheit * (vorn + 0.25)) / (STEIL - flachheit);
  F.box(x, y - 0.25, (vorn + ende) / 2, w, h + 0.24, vorn - ende, rot, { skip: 'kbt' });
  for (const s of [-1, 1]) {
    const t = [[x + (s * w) / 2, oben - 0.02, vorn], [x + (s * w) / 2, oben - 0.02, ende + 0.1], [x + (s * w) / 2, hinten(ende) - 0.1, ende + 0.1]];
    F.tri(...(s > 0 ? t : [t[0], t[2], t[1]]), rot);
  }
  b.dach(() => {
    const e = w / 2 + 0.02;
    F.quad([x - e, hinten(vorn + 0.25), vorn + 0.25], [x + e, hinten(vorn + 0.25), vorn + 0.25], [x + e, hinten(ende - 0.1), ende - 0.1], [x - e, hinten(ende - 0.1), ende - 0.1], dach);
  });
  F.box(x, oben - 0.08, vorn + 0.12, w + 0.14, 0.15, 0.28, FARBE.eisen, { skip: 'k', bottom: true });
  b.at(x, 0, vorn, 0, () => {
    if (!fenster) { F.rect(0, y + 0.12, 0.03, w - 0.3, h - 0.3, lamelle); if (!lod) for (let i = 1; i < 4; i++) F.rect(0, y + 0.12 + (i * (h - 0.3)) / 4, 0.044, w - 0.36, 0.04, FARBE.eisen); return; }
    for (const s of [-1, 1]) licht(b, s * (w / 4 - 0.03), y + 0.1, w / 2 - 0.26, h - 0.28, { spalten: 2, reihen: 1 });
  });
}
function langseite(b) {
  const { F, lod } = b;
  const { stein, glatt, band, patina, rohr, rolle: hell } = FARBE;
  F.rect(0, 0, 0, 2 * L, TRAUFE, stein);
  // der Sockel und seine Leiste, offen vor dem Tor und den beiden Nebentüren
  const tore = [[ZWERCH[0], 1.6], [-1.65, 0.98], [14.5, 0.98]];
  for (let i = 0; i <= 3; i++) {
    const [l, r] = [i ? tore[i - 1][0] + tore[i - 1][1] : -L, i < 3 ? tore[i][0] - tore[i][1] : L];
    F.box((l + r) / 2 + (i === 3 ? 0.055 : i ? 0 : -0.055), 0, 0.055, r - l + (i % 3 ? 0 : 0.11), 1.24, 0.12, glatt, { skip: 'kb' });
    leiste(b, (l + r) / 2 + (i === 3 ? 0.075 : i ? 0 : -0.075), 1.24, r - l + (i % 3 ? 0 : 0.15), 0.12, 0.16, FARBE.sims);
  }
  for (const g of GESIMSE) gesims(b, 0, 2 * L, g);
  for (const [y, h] of BAENDER) F.rect(0, y, 0.009, 2 * L - 0.1, h, band);
  F.rect(0, 4.78, 0.012, 2 * L - 0.1, 0.38, band);
  tor(b, ZWERCH[0]);
  nebentuer(b, -1.65, 1);
  nebentuer(b, 14.5, 2);
  for (const [x, w] of UNTEN) gruppe(b, [x], 1.72, w, 1.96, { spalten: 2 });
  for (const x of ACHSEN) {
    gruppe(b, [x - 0.66, x + 0.66], 5.72, 0.82, 1.66, { spalten: 2 });
    gruppe(b, [x - 0.5, x + 0.5], 8.87, 0.62, 1.35);
  }
  // die Fallrohre: unten dunkel, oben grün
  for (const x of [-21.02, -8.25, 9.52, 21.02]) {
    F.box(x, 2, 0.36, 0.15, TRAUFE - 2.1, 0.15, patina, { skip: 'kbt' });
    if (!lod) F.box(x, 0.02, 0.36, 0.17, 2, 0.17, rohr, { skip: 'kb' });
  }
  if (lod) return;
  // Ranken und Köpfe im Fries
  for (const x of [-1.65, 14.5, 8.4]) { F.box(x, 4.78, 0.05, 0.4, 0.34, 0.1, hell, { skip: 'k' }); F.ball(x, 5.0, 0.12, 0.13, hell, { ws: 6, hs: 4 }); }
  for (let x = -20.6; x < 20.8; x += 1.03) if (Math.abs(x - ZWERCH[0]) > 1.4 && ![-1.65, 14.5, 8.4].some(q => Math.abs(x - q) < 0.5)) flach(b, circle(0.13, 6), x, 4.97, 0.026, hell);
  // Kellerfenster
  for (const x of [-18.8, -6.3, 7.6, 12.9]) F.rect(x, 0.36, 0.13, 0.8, 0.5, FARBE.tief);
}

// ---- Die Giebel -------------------------------------------------------------------------------------------------------------------------
const STUFEN = [[7.55, 12.84], [5.45, 15.25], [3.47, 17.9], [1.12, 20.15]]; // Giebelgeschosse: halbe Breite, Oberkante
/** Was beide Giebel gemeinsam haben: die Mauer mit ihren vier Geschossen, Gesimse und Voluten. */
function giebel(b) {
  const { F } = b;
  const { stein, glatt } = FARBE;
  const u = [];
  let y0 = 0;
  for (const [h, y1] of STUFEN) { u.push([h, y0], [h, y1]); y0 = y1; }
  F.extrude(outward([...u, ...u.map(([x, y]) => [-x, y]).reverse()]), -0.45, 0, stein, { caps: 'fb' });
  F.box(0, 0, 0.055, T - 0.01, 1.24, 0.12, glatt, { skip: 'kb' });
  leiste(b, 0, 1.24, T - 0.01, 0.12, 0.16, FARBE.sims);
  for (const g of GESIMSE) giebelsims(b, g);
  for (const g of [[12.3, 0.56, 0.3], [14.9, 0.36, 0.22], [17.33, 0.56, 0.26], [19.7, 0.46, 0.24]]) gesims(b, 0, 2 * STUFEN.find(([, y]) => y >= g[0] + 0.3)[0], g);
  voluten(b, 5.45, 12.84, 1.9);
  voluten(b, 3.47, 15.25, 1.9);
  voluten(b, 1.12, 17.9, 1.8);
}
/** Gesims am Giebel: es stößt vorn an das der langen Seite und läuft hinten um die Ecke. */
function giebelsims(b, [y, h, vor]) {
  const { F, lod } = b;
  const teile = vor < 0.1 || lod ? [[0, 1, 1]] : [[0, 0.45, 0.6], [0.45, 0.55, 1]];
  for (const [u, k, v] of teile) F.box(0, y + h * u, (vor * v) / 2 - 0.005, T, h * k, vor * v + 0.01, FARBE.sims, { skip: 'k', bottom: true });
}
/** Links der Giebel zum Pferdemarkt mit der Tür des Rattenfängerspiels und den 37 Glocken. */
function westgiebel(b) {
  const { F, lod } = b;
  const { stein, sims, bronze, bronzehell, tafel, tief, rolle: hell } = FARBE;
  for (const x of [-4.32, 0.29, 4.56]) gruppe(b, [x - 0.9, x, x + 0.9], 1.72, 0.64, 1.96, { reihen: 2 });
  for (const x of [-4.32, 4.56]) gruppe(b, [x - 0.88, x, x + 0.88], 5.72, 0.64, 1.66, { reihen: 2 });
  for (const x of [-4.22, 0.18, 4.4]) gruppe(b, [x - 0.52, x + 0.52], 8.87, 0.76, 1.35, { spalten: 2 });
  // die Tür aus Bronze: gerippte und glatte Dreiecke im Wechsel
  F.box(0.28, 5.62, 0.05, 2.42, 1.81, 0.12, tief, { skip: 'k', bottom: true });
  F.rect(0.28, 5.68, 0.124, 2.3, 1.69, bronze);
  for (const s of [-1, 1]) {
    const m = 0.28 + s * 0.575;
    F.tri([m - 0.55, 5.7, 0.138], [m + 0.55, 5.7, 0.138], [m, 6.5, 0.138], bronzehell);
    F.tri([m + 0.55, 7.35, 0.138], [m - 0.55, 7.35, 0.138], [m, 6.55, 0.138], bronzehell);
    if (!lod) for (let i = -2; i <= 2; i++) F.rect(m + i * 0.1, 6.06 + Math.abs(i) * 0.14, 0.15, 0.03, 0.9 - Math.abs(i) * 0.28, tief);
  }
  // Fenster in den Giebelgeschossen
  for (const x of [-3.5, 0.13, 3.6]) gruppe(b, [x - 0.5, x + 0.5], 12.96, 0.68, 1.1, { spalten: 2 });
  for (const x of [-1.42, 1.65]) gruppe(b, [x - 0.42, x + 0.42], 15.38, 0.56, 1);
  gruppe(b, [-0.34, 0.46], 18, 0.5, 0.68);
  F.rect(0, 16.62, 0.012, 6.8, 0.42, FARBE.band);
  // unten rechts die Inschriften und das Wappen
  for (const [x, w] of [[3.75, 0.95], [4.7, 0.8], [5.65, 0.95]]) F.box(x, 0.3, 0.13, w, 0.82, 0.05, x === 4.7 ? hell : tafel, { skip: 'kb' });
  // das kleine Dreieck oben mit dem Kopf darin und dem Aufsatz
  F.extrude([[-1.3, 20.15], [1.3, 20.15], [0, 21.2]], -0.4, 0.2, sims, { caps: 'fb' });
  F.extrude([[-0.9, 20.24], [0.9, 20.24], [0, 20.98]], 0.2, 0.212, stein, NUR);
  F.box(0, 21, -0.1, 0.5, 0.34, 0.3, sims, { bottom: true });
  F.ball(0, 21.5, -0.1, 0.22, sims, { ws: 8, hs: 6 });
  if (!lod) F.ball(0, 20.5, 0.24, 0.16, hell, { ws: 6, hs: 5 });
  // sechzehn kleine Glocken in einer Reihe, darüber einundzwanzig große und mittlere
  for (let i = 0; i < 16; i++) if (!lod || i % 2) glocke(b, -5.33 + i * 0.727, 11.62, 0.13);
  const GLOCKEN = [[-1.63, 13.45, 0.4], [2, 13.36, 0.4], [-5, 12.96, 0.33], [5.2, 12.6, 0.34], [-5, 13.95, 0.2], [-5.55, 13.1, 0.17], [-2.1, 12.94, 0.2], [-1.2, 12.92, 0.18], [1.54, 12.86, 0.18], [2.4, 12.82, 0.18], [5.2, 13.52, 0.2], [5.72, 12.72, 0.17],
    [-2.79, 16.12, 0.29], [-2.8, 15.6, 0.21], [-3.38, 15.34, 0.23], [0.2, 15.98, 0.28], [-0.17, 15.16, 0.25], [0.56, 15.1, 0.25], [2.98, 15.84, 0.3], [2.99, 15.28, 0.22], [3.55, 15, 0.24]];
  for (const [x, y, r] of GLOCKEN) if (!lod || r > 0.25) glocke(b, x, y, r);
  // die weißen Lilien der Maueranker
  if (!lod) for (const [x, y] of [[-6.6, 11.55], [-3.1, 11.48], [0.3, 11.46], [3.4, 11.44], [6.5, 11.4], [-2.15, 8.62], [2.35, 8.6]]) { F.box(x, y, 0.05, 0.05, 0.32, 0.06, FARBE.weiss, { skip: 'k', bottom: true }); F.box(x, y + 0.16, 0.05, 0.22, 0.06, 0.06, FARBE.weiss, { skip: 'k', bottom: true }); }
}
/** Rechts der Giebel zur Osterstraße: einzelne Fenster, Lisenen mit Köpfen und oben der Schornstein in der Mitte. */
function ostgiebel(b) {
  const { F, lod } = b;
  const { stein, sims } = FARBE;
  const einzeln = { spalten: 2 };
  for (const x of [-5.44, -3.32, -1.18, 1.07]) gruppe(b, [x], 1.72, 1.1, 1.96, einzeln);
  gruppe(b, [4.05, 5.45], 1.72, 0.98, 1.96, einzeln);
  for (const x of [-5.44, -3.32, 1.07]) gruppe(b, [x], 5.72, 1.06, 1.66, einzeln);
  gruppe(b, [4.15, 5.35], 5.72, 0.88, 1.66, einzeln);
  gruppe(b, [-5.06, -3.86], 8.87, 0.9, 1.35, einzeln);
  for (const x of [-0.9, 2.36]) gruppe(b, [x], 8.87, 0.84, 1.35, einzeln);
  gruppe(b, [4.45, 5.35], 8.87, 0.68, 1.35, einzeln);
  F.rect(-0.55, 6.9, 0.014, 0.24, 0.46, FARBE.tief);
  for (const x of [-3.95, -1.95, 1.95, 3.95]) gruppe(b, [x - 0.3, x + 0.3], 13.02, 0.44, 1.18);
  for (const x of [-1.95, 1.95]) gruppe(b, [x - 0.3, x + 0.3], 15.44, 0.44, 1.18);
  if (!lod) {
    for (const [y, h, xs] of [[11.4, 0.88, [-5, -3, -1, 1, 3, 5]], [12.86, 2.02, [-5, -3, -1, 1, 3, 5]], [15.28, 2.04, [-3, -1, 1, 3]], [17.92, 1.76, [-0.9, 0.9]]]) for (const x of xs) { leiste(b, x, y, 0.26, h, 0.05, stein); konsole(b, x, y + h + 0.02); }
  }
  // zwei Rollen neben dem Schornstein, der bündig über der Mauer steht
  for (const s of [-1, 1]) { rolle(b, s * 1.08, 20.5, 0.34, 0.04, 0.36); rolle(b, s * 0.72, 21.1, 0.26, 0.12, 0.2); }
  F.box(0, 20.15, 0.05, 0.5, 1.2, 0.12, sims, { skip: 'kb' });
}
/** Schornstein mit der steinernen Krone: zwei Bögen über Kreuz und ein Zapfen. */
function schornstein(b, x) {
  const { F, lod } = b;
  const { stein, sims } = FARBE;
  b.at(x, 0, MITTE, 0, () => {
    F.box(0, FIRST - 1.6, 0, 1.15, 23.02 - FIRST, 1.6, stein, { skip: 'tb' });
    b.dach(() => F.box(0, 21.42, 0, 1.45, 0.2, 1.9, sims, { bottom: true }));
    const n = lod ? 5 : 9;
    for (const w of [0, Math.PI / 2]) b.at(0, 0, 0, w, () => {
      const r = w ? 0.74 : 0.52;
      const bogen = k => Array.from({ length: n }, (_, i) => [Math.cos((Math.PI * i) / (n - 1)) * r * k, 21.62 + Math.sin((Math.PI * i) / (n - 1)) * 0.92 * k]);
      F.extrude(outward([...bogen(1), ...bogen(0.72).reverse()]), -0.11, 0.11, stein, { caps: 'fb' });
    });
    F.lathe(0, 22.48, 0, [[0.12, 0], [0.2, 0.14], [0.17, 0.3], [0.05, 0.5], [0, 0.72]], sims, { seg: lod ? 5 : 8 });
  });
}
function hausdach(b) {
  const { F, lod } = b;
  const { dach: ton, first, patina, putz } = FARBE;
  const l = L - 0.42;
  const r = 2.77;
  b.dach(() => {
    // vorn der Rand zwischen den Zwerchhäusern, darüber die ganze Fläche
    const y0 = TRAUFE + STEIL * UEBER;
    const kanten = [-l, ...ZWERCH.flatMap(x => [x - r, x + r]), l];
    for (let i = 0; i < kanten.length; i += 2) F.quad([kanten[i], TRAUFE, UEBER], [kanten[i + 1], TRAUFE, UEBER], [kanten[i + 1], y0, 0], [kanten[i], y0, 0], ton);
    F.quad([-l, y0, 0], [l, y0, 0], [l, FIRST, MITTE], [-l, FIRST, MITTE], ton);
    F.quad([l, TRAUFE, -T - UEBER], [-l, TRAUFE, -T - UEBER], [-l, FIRST, MITTE], [l, FIRST, MITTE], ton);
    F.box(0, FIRST - 0.08, MITTE, 2 * l - 0.02, 0.2, 0.36, first, { bottom: true });
  });
  const kanten = [-L, ...ZWERCH.flatMap(x => [x - r, x + r]), L];
  for (let i = 0; i < kanten.length; i += 2) F.box((kanten[i] + kanten[i + 1]) / 2, TRAUFE - 0.1, UEBER + 0.06, kanten[i + 1] - kanten[i] - 0.02, 0.14, 0.2, mix(patina, FARBE.eisen, 0.55), { bottom: true });
  // Rückseite: glatt verputzt
  b.at(0, 0, -T, Math.PI, () => F.rect(0, 0, 0, 2 * L, TRAUFE - 0.05, putz));
  for (const x of [ZWERCH[0], ZWERCH[1]]) { gaube(b, x + 3.95, 2.7, 12.6, 1.16, true); gaube(b, x + 7.4, 2.7, 12.6, 1.16, true); gaube(b, x + 4.6, 1.3, 16.3, 0.8, false); }
  if (!lod) gaube(b, -18.9, 1.5, 15.6, 0.9, true);
}
export const hochzeitshausHameln = quader(bauwerk(43.3, 15.6, 23.3, b => {
  langseite(b);
  b.at(-L, 0, MITTE, -Math.PI / 2, () => { giebel(b); westgiebel(b); });
  b.at(L, 0, MITTE, Math.PI / 2, () => { giebel(b); ostgiebel(b); });
  hausdach(b);
  schornstein(b, -L + 1.3);
  schornstein(b, L - 0.62);
  for (const x of ZWERCH) zwerchhaus(b, x);
}), FARBE.stein, FARBE.glatt);

// ---- Die Marktkirche St. Nicolai, von der Südseite gesehen ------------------------------------------------------------------------------
const KS = 0.67;
const KIRCHE = {
  stein: mix(mix(STEIN.gelbsand, FASSADE.muschel, 0.55), STEIN.bruch, 0.2), alt: mix(mix(STEIN.bruch, STEIN.gelbsand, 0.4), HOLZ.eiche, 0.12), sims: mix(STEIN.bruch, FASSADE.schiefer, 0.4), dach: mix(mix(DECKE.braun, DECKE.holzschindel, 0.5), DECKE.pech, 0.3),
  kupfer: mix(mix(DECKE.kupfer, LACK.salbei, 0.25), FASSADE.frost, 0.22), kupferdunkel: mix(DECKE.kupfer, DECKE.blechgruen, 0.6), lamelle: mix(HOLZ.schwarz, FASSADE.schiefer, 0.35), blei: mix(FASSADE.anthrazit, P.ink, 0.35), gold: P.gold, hell: mix(FASSADE.weiss, FASSADE.zink, 0.35),
};
const TURM = [-18.35, -12.75, 4.25, 32]; // Mitte x und z, halbe Breite, Höhe der Mauer
/** Quadrat mit abgeschnittenen Ecken: halbe Breite h, Schnitt c. */
const eckig = (h, c) => outward([[h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c], [-h + c, -h], [h - c, -h]]);
const oktagon = h => eckig(h, h * 0.586);
/** Eine Seite des Kirchturms in ihrer Ebene; i = 0 Süden, 1 Osten, 2 Norden, 3 Westen. */
function turmseite(b, i) {
  const { F, lod } = b;
  const { stein, sims, lamelle, gold } = KIRCHE;
  const { tief } = FARBE;
  F.rect(0, 0, 0, 8.5, 32, stein);
  leiste(b, 0, 25, 8.72, 0.34, 0.11, sims);
  const laeden = i ? [-2.35, 0, 2.35] : [-1.65, 1.65];
  for (const x of laeden) {
    const w = i ? 1.7 : 2.3;
    F.rect(x, 25.8, 0.03, w, 4, lamelle);
    if (!lod) for (let k = 1; k < 9; k++) F.rect(x, 25.8 + k * 0.44, 0.045, w - 0.1, 0.1, sims);
  }
  // die Uhr hat kein Blatt, nur zwölf Zeichen und die Zeiger
  if (!lod) for (let k = 0; k < 12; k++) { const a = (Math.PI * k) / 6; F.box(Math.sin(a) * 1.35, 27.7 + Math.cos(a) * 1.35, 0.12, 0.2, 0.26, 0.05, gold, { skip: 'k', bottom: true }); }
  F.quad([-0.1, 27.62, 0.16], [0.1, 27.5, 0.16], [0.95, 28.5, 0.16], [0.85, 28.6, 0.16], gold);
  F.quad([-0.75, 28.05, 0.18], [-0.85, 27.88, 0.18], [0.1, 27.55, 0.18], [0.16, 27.72, 0.18], gold);
  if (i === 2) return;
  if (i === 3) { F.rect(2.4, 5.4, 0.02, 1.1, 5.2, tief); F.rect(2.4, 0, 0.02, 1.3, 2.4, tief); if (!lod) for (const x of [2.13, 2.4, 2.67]) F.rect(x, 5.5, 0.034, 0.07, 5, KIRCHE.hell); }
  for (const x of [-1.15, 0, 1.15]) F.rect(x, 22.2, 0.02, 0.5, 1.7, tief);
  for (const [x, y] of [[0.3, 18.2], [-1.7, 13.6]]) F.rect(x, y, 0.02, 0.5, 1.5, tief);
}
function kirchturm(b) {
  const { F, lod } = b;
  const { kupfer, kupferdunkel, hell, gold, sims } = KIRCHE;
  rundum(b, 4, TURM[2], i => turmseite(b, i));
  F.box(0, 31.6, 0, 8.9, 0.42, 8.9, sims, { skip: 't', bottom: true });
  b.dach(() => {
    loft(F, [[eckig(4.2, 0.3), 31.95], [eckig(4.85, 0.35), 31.9], [eckig(4.2, 0.8), 32.75], [eckig(3.45, 1.1), 34], [eckig(2.75, 1.2), 36.1], [oktagon(2.4), 38.4], [oktagon(1.95), 43.8], [oktagon(1.46), 48.9]], kupfer);
    loft(F, [[oktagon(1.4), 48.86], [oktagon(1.9), 48.9], [oktagon(1.9), 49.2], [oktagon(1.6), 49.3]], kupferdunkel);
    loft(F, [[oktagon(1.6), 52.1], [oktagon(1.95), 52.16], [oktagon(1.9), 52.45], [oktagon(1.36), 53.4], [oktagon(0.72), 60.5], [oktagon(0.1), 67.6]], kupfer);
  });
  // die weiße Laterne
  loft(F, [[oktagon(1.58), 49.2], [oktagon(1.58), 52.2]], hell);
  if (!lod) rundum(b, 8, 1.58, () => { for (const x of [-0.3, 0.3]) F.rect(x, 49.6, 0.02, 0.42, 2.2, FARBE.glas); });
  F.ball(0, 67.8, 0, 0.32, gold, { ws: lod ? 6 : 8, hs: lod ? 4 : 6 });
  F.rod([0, 68, 0], [0, 71, 0], 0.07, FARBE.eisen, { seg: 4 });
  // die Wetterfahne ist ein goldenes Schiff
  F.box(0.3, 69.2, 0, 1.9, 0.5, 0.08, gold, { bottom: true });
  if (!lod) F.tri([-0.5, 69.7, 0.03], [1.1, 69.7, 0.03], [0.2, 70.6, 0.03], gold);
}
/** Giebel mit Decksteinen: halbe Breite r, unten bei t, Spitze h. Das Dach fängt erst dahinter an. */
function deckgiebel(b, r, t, h, farbe) {
  const { F } = b;
  F.extrude([[-r, t], [r, t], [0, h - 0.05]], -0.3, 0, farbe, NUR);
  const k = (h - t) / r;
  b.dach(() => { for (const s of [-1, 1]) F.extrude(outward([[s * (r + 0.12), t - 0.12 * k - 0.1], [s * (r + 0.12), t - 0.12 * k + 0.22], [0, h + 0.22], [0, h - 0.1]]), -0.34, 0.1, KIRCHE.sims, { caps: 'fb' }); });
}
/** Ein Joch des Seitenschiffs mit seinem Giebel: von x0 bis x1, Traufe t, Spitze h; tuer: unten eine Pforte. */
function joch(b, [x0, x1], t, h, tuer) {
  const { F, lod } = b;
  const { alt, stein, sims, dach, blei } = KIRCHE;
  const [m, r] = [(x0 + x1) / 2, (x1 - x0) / 2];
  const n = lod ? 5 : 9;
  b.at(m, 0, 0, 0, () => {
    F.rect(0, 0, 0, 2 * r, t, alt);
    deckgiebel(b, r, t, h, stein);
    F.rect(0.6, t + 2.4, 0.02, 0.45, 1.3, FARBE.tief);
    const y = tuer ? 5 : 3.4;
    F.extrude(arch(0, 3, y - 0.3, 9.6 - y, n, true), 0, 0.09, sims, { caps: 'f' });
    F.extrude(arch(0, 2.4, y, 9 - y, n, true), 0.09, 0.104, blei, NUR);
    if (!lod) for (const x of [-0.4, 0.4]) F.rect(x, y, 0.12, 0.1, 6.6 - y + 1.6, stein);
    if (tuer) { F.extrude(arch(0, 2.5, 0, 3.7, n, true), 0, 0.12, sims, { caps: 'f' }); F.extrude(arch(0, 1.8, 0.02, 3.2, n, true), 0.12, 0.134, FARBE.tief, NUR); }
    // Strebepfeiler an den Ecken
    for (const s of [-1, 1]) { F.box(s * (r - 0.05), 0, 0.5, 0.9, 6, 1, alt, { skip: 'kb' }); F.frust(s * (r - 0.05), 6, 0.45, 0.9, 1.06, 0.9, 0.3, 1.6, sims, { skip: 'b' }); }
    b.dach(() => {
      for (const s of [-1, 1]) {
        const q = [[s * r, t, -0.2], [0, h, -0.2], [0, h, -9.5], [s * r, t, -9.5]];
        F.quad(...(s > 0 ? q.reverse() : q), dach);
      }
    });
  });
}
function kirche(b) {
  const { F } = b;
  const { stein, alt, dach, sims, blei } = KIRCHE;
  b.at(TURM[0], 0, TURM[1], 0, () => kirchturm(b));
  joch(b, [-21.6, -12.6], 10.5, 17.6, false);
  joch(b, [-12.6, -4.1], 10.5, 17.2, true);
  joch(b, [-4.1, 4.4], 10.5, 17.2, false);
  joch(b, [4.4, 13], 11, 18.4, false);
  b.at(13, 0, -3.2, Math.PI / 2, () => F.rect(0, 0, 0, 6.4, 11, alt));
  // die Westwand des Seitenschiffs und das hohe Mittelschiff
  b.at(-21.6, 0, -4.3, -Math.PI / 2, () => F.rect(0, 0, 0, 8.6, 10.5, alt));
  F.box(-0.7, 0, -12.75, 27, 15.3, 13, stein, { skip: 'tb' });
  b.at(13, 0, -12.75, Math.PI / 2, () => deckgiebel(b, 6.6, 15.3, 23.6, stein));
  F.tri([-14.15, 15.05, -19.4], [-14.15, 15.05, -6.1], [-14.15, 23.4, -12.75], stein);
  b.dach(() => {
    F.quad([-14.2, 15.1, -5.9], [12.8, 15.1, -5.9], [12.8, 23.6, -12.75], [-14.2, 23.6, -12.75], dach);
    F.quad([12.8, 15.1, -19.6], [-14.2, 15.1, -19.6], [-14.2, 23.6, -12.75], [12.8, 23.6, -12.75], dach);
  });
  // das nördliche Seitenschiff schaut nur mit seiner Westseite hervor
  b.at(-21.6, 0, -19.3, -Math.PI / 2, () => F.extrude(outward([[-6, 0], [0, 0], [0, 14.4], [-6, 8.75]]), -34.4, 0, alt, { caps: 'fb' }));
  b.at(-21.65, 0, -19.3, -Math.PI / 2, () => b.dach(() => F.extrude(outward([[-6.1, 8.73], [0.05, 14.52], [0.05, 14.7], [-6.1, 8.91]]), -34.5, 0, dach, { caps: 'fb' })));
  // der Chor im Osten ist niedriger und endet in fünf Seiten
  const chor = [[13, -19], [18.6, -19], [22.2, -15.4], [22.2, -10.1], [18.6, -6.5], [13, -6.5]];
  loft(F, [[outward(chor), 0], [outward(chor), 10.4]], alt, { top: false });
  b.dach(() => loft(F, [[outward(chor.map(([x, z]) => [x > 13 ? x + 0.3 : x, z + (z < -12.75 ? -0.3 : 0.3)])), 10.3], [outward(chor.map(([x]) => [Math.min(x, 16.5), -12.75])), 17.4]], dach, { top: false, bottom: true }));
  for (const [x, z, a] of [[15.8, -6.5, 0], [20.4, -8.3, Math.PI / 4], [22.2, -12.75, Math.PI / 2]]) b.at(x, 0, z, a, () => { F.extrude(arch(0, 2.2, 2.8, 6.8, 7, true), 0, 0.09, sims, { caps: 'f' }); F.extrude(arch(0, 1.7, 3.1, 6.2, 7, true), 0.09, 0.104, blei, NUR); });
}
export const marktkircheHameln = quader(bauwerk(31, 15.8, 48, b => b.xf([0, 0, 0], [0, 0, 0], KS, () => kirche(b))), KIRCHE.stein, KIRCHE.alt);

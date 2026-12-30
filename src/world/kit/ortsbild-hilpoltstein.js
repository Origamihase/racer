// Hilpoltstein, der Marktplatz am Brunnenmännlein: das Rathaus von 1417 mit seinem Fachwerkgiebel über vier Bögen, daneben das rosa Haus und
// das schwarz-weiße Fachwerkhaus am selben Platz.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S verkleinert am Ende alles. +z zeigt zum Platz, die Giebelwand des Rathauses steht bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { rundum } from './ortsbild-kirchen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { flach } from './ortsbild-landsberg.js';

const S = 0.9;
const FARBE = {
  stein: mix(mix(STEIN.tuff, STEIN.bruch, 0.62), FASSADE.klinker, 0.08), bogen: mix(mix(STEIN.tuff, STEIN.bruch, 0.4), FASSADE.klinker, 0.4), rot: mix(mix(LACK.weinrot, FASSADE.dunkelrot, 0.4), FASSADE.stahl, 0.12), feld: mix(FASSADE.weiss, FASSADE.muschel, 0.1), putz: mix(FASSADE.creme, FASSADE.muschel, 0.12),
  tor: mix(FASSADE.blech, LACK.taube, 0.5), fuge: mix(FASSADE.blech, FASSADE.stahl, 0.45), rahmen: mix(LACK.taube, FASSADE.alu, 0.4), glas: mix(P.glass, P.glassDark, 0.55), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), stahl: mix(FASSADE.anthrazit, P.ink, 0.35), tafel: mix(STEIN.gelbsand, STEIN.bruch, 0.4),
  ziegel: mix(mix(DECKE.braun, DECKE.rot, 0.4), DECKE.tuffplatte, 0.12), first: mix(DECKE.dunkelrot, HOLZ.schwarz, 0.35), ring: FASSADE.frost, uhr: mix(LACK.taube, FASSADE.stahl, 0.35), strich: mix(P.ink, HOLZ.schwarz, 0.5), gold: P.gold, lamelle: mix(FASSADE.blech, FASSADE.zink, 0.3),
  kupfer: mix(DECKE.blechgruen, FASSADE.anthrazit, 0.35), patina: mix(DECKE.kupfer, DECKE.blechgruen, 0.4), glocke: mix(P.gold, HOLZ.schwarz, 0.5), kamin: mix(FASSADE.zink, FASSADE.muschel, 0.5), blech: mix(FASSADE.blech, FASSADE.stahl, 0.25),
  rosa: mix(mix(PUTZ.irisch[5], LACK.rosa, 0.12), FASSADE.alu, 0.25), flanke: mix(FASSADE.kiesel, PUTZ.irisch[5], 0.4), laden: mix(LACK.tanne, FASSADE.stahl, 0.35), leibung: mix(FASSADE.weiss, FASSADE.creme, 0.5), orange: mix(mix(DECKE.rot, DECKE.hellrot, 0.4), DECKE.braun, 0.25), tuer: mix(STEIN.gelbsand, FASSADE.creme, 0.35), steinhell: mix(STEIN.gelbsand, STEIN.tuff, 0.45),
  balken: mix(FASSADE.anthrazit, HOLZ.schwarz, 0.3), weiss: FASSADE.weiss, flaeche: mix(FASSADE.weiss, FASSADE.creme, 0.35), klappe: mix(FASSADE.alu, FASSADE.zink, 0.5), braun: mix(DECKE.braun, DECKE.dunkelrot, 0.35), laden2: mix(FASSADE.blech, FASSADE.zink, 0.45), rolle: mix(FASSADE.blech, FASSADE.zink, 0.75), pfeiler: mix(FASSADE.anthrazit, FASSADE.stahl, 0.4), schaufenster: mix(P.glassDark, FASSADE.anthrazit, 0.45), kirsch: mix(LACK.weinrot, P.ink, 0.25),
};
const NUR = { caps: 'f', sides: false };

/** Viele flache Felder aufs Mal: Vierecke als [x0, x1] in einer Zeile y0 bis y1. */
function zeile(b, z, [y0, y1], spannen, farbe) {
  for (const [x0, x1] of spannen) b.F.rect((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, farbe);
}
/** Beliebige Felder, jedes als Liste seiner Ecken. In der Ferne fallen die kleinsten weg. */
function felder(b, z, liste, farbe) {
  for (const p of liste) {
    const [xs, ys] = [p.map(q => q[0]), p.map(q => q[1])];
    if (b.lod && (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < 0.22) continue;
    flach(b, p, 0, 0, z, farbe);
  }
}
/** Schmaler Balken von Punkt zu Punkt auf der Wand. */
function schraeg(b, [x0, y0], [x1, y1], w, z, farbe) {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(-(y1 - y0) / l) * (w / 2), ((x1 - x0) / l) * (w / 2)];
  flach(b, [[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]], 0, 0, z, farbe);
}
/** Zweiflügeliges Fenster: x Mitte, y unten. o: { rahmen, z: so weit vor der Wand, quer: Höhen der Querhölzer als Anteil } */
function fenster(b, x, y, w, h, o) {
  const { F, G, lod } = b;
  const { rahmen, z = 0, quer = [0.62] } = o;
  F.box(x, y, z + 0.02, w, h, 0.06, rahmen, { skip: 'k', bottom: true });
  const licht = b.brennt(x, y);
  if (lod) { G.rect(x, y + 0.08, z + 0.066, w - 0.18, h - 0.16, FARBE.glas, { licht }); return; }
  for (const s of [-1, 1]) G.rect(x + s * (w / 4 - 0.015), y + 0.08, z + 0.064, w / 2 - 0.13, h - 0.16, FARBE.glas, { licht });
  for (const t of quer) F.rect(x, y + h * t, z + 0.077, w - 0.16, 0.045, rahmen);
}

// ==== Das Rathaus ==========================================================================================================================
const W = 16.4;
const TIEF = 20.2;
const M = 8.2;
const VOR = 0.1; // so weit steht das Fachwerk vor den Steinen
const DACH = { halb: 8.65, traufe: 8.2, steil: 1.474, vorn: 0.36, knick: 4.7, first: 20.95, walm: 4.75 };
const dachY = x => DACH.traufe + (DACH.halb - Math.abs(x - M)) * DACH.steil;

/** Bogen im Erdgeschoss: Ring aus Keilsteinen, darin ein Tor. x Mitte, w breit, Scheitel bei h, Bogen ab 2,45 m. */
function torbogen(b, x, w, h, streifen) {
  const { F, G, lod } = b;
  const { bogen, tor, fuge, glas, stein } = FARBE;
  const n = lod ? 5 : 12;
  const innen = flachbogen(x, w, 0.01, h - 0.01, h - 2.45, n);
  F.extrude(flachbogen(x, w + 0.7, 0, h + 0.35, h - 2.3, n), 0, 0.06, bogen, { caps: 'f', holes: [innen] });
  flach(b, innen, 0, 0, 0.02, tor);
  if (!lod) {
    // Fugen zwischen den Keilsteinen und zwischen den Brettern
    for (let i = 1; i < 9; i++) { const t = (i / 9 - 0.5) * 2; const y = h - Math.abs(t) ** 2.2 * (h - 2.4); schraeg(b, [x + t * (w / 2), y + 0.02], [x + t * (w / 2 + 0.34), y + 0.33 - Math.abs(t) * 0.12], 0.035, 0.073, stein); }
    for (let i = 1; i < 6; i++) F.rect(x - w / 2 + (w * i) / 6, 0.05, 0.033, 0.035, 2.35, fuge);
  }
  if (!streifen) return;
  const [y0, y1, gruppen] = streifen;
  for (const [l, r] of gruppen) {
    const k = lod ? 1 : 3;
    for (let i = 0; i < k; i++) G.rect(l + ((r - l) * (i + 0.5)) / k, y0, 0.046, (r - l) / k - 0.05, y1 - y0, glas, { licht: b.brennt(x, y0) });
  }
}
/** Die Haustür im zweiten Bogen: oben ein dreiteiliges Halbrund, darunter vier schmale Scheiben. */
function haustuer(b) {
  const { F, G, lod } = b;
  const { tor, fuge, glas, rahmen } = FARBE;
  torbogen(b, 6.225, 2.19, 3.2, null);
  F.rect(6.225, 0.05, 0.036, 1.9, 2.32, fuge);
  F.box(6.225, 2.36, 0.03, 2.1, 0.12, 0.07, tor, { skip: 'k', bottom: true });
  G.extrude(flachbogen(6.225, 1.8, 2.5, 0.58, 0.5, lod ? 4 : 8), 0.03, 0.044, glas, { ...NUR, licht: b.brennt(6, 2) });
  if (!lod) for (const x of [5.9, 6.55]) F.rect(x, 2.5, 0.058, 0.05, 0.56, rahmen);
  for (const x of lod ? [5.78, 6.67] : [5.55, 5.99, 6.45, 6.89]) G.rect(x, 0.6, 0.05, lod ? 0.6 : 0.24, 1.5, glas, { licht: b.brennt(6, 2) });
  if (!lod) F.rect(6.225, 0.05, 0.05, 0.05, 2.3, tor);
}

// Die weißen Felder im Fachwerk der Giebelwand, gemessen am Foto. Zeilen: [Höhen, [von, bis] …]
const ZEILEN = [
  [[12.95, 13.55], [[4.4, 4.94], [5.2, 5.78], [6.98, 7.4], [9.38, 9.74], [10.96, 11.49], [11.72, 12.27]]],
  [[13.38, 13.55], [[6, 6.78], [9.94, 10.7]]],
  [[12.12, 12.75], [[3.78, 4.14], [4.4, 5.04], [5.24, 5.82], [6.98, 7.4], [9.38, 9.77], [10.97, 11.48], [11.71, 12.3], [12.54, 12.86]]],
  [[11.4, 11.9], [[3.55, 4.16], [4.42, 5.04], [5.28, 6.07], [6.26, 7.06], [9.62, 10.36], [10.59, 11.53], [11.78, 12.32], [12.58, 13]]],
  [[10.1, 11.1], [[2.58, 3.06], [3.28, 3.71], [5.15, 5.56], [5.77, 6.26], [6.57, 7.02], [7.21, 7.71], [9.11, 9.56], [9.84, 10.26], [10.58, 10.97], [11.17, 11.6], [12.96, 13.36], [13.58, 13.99]]],
  [[10.85, 11.1], [[3.9, 4.88], [7.92, 8.88], [11.8, 12.73]]],
  [[9.3, 9.88], [[2.58, 3.05], [3.27, 3.72], [5.17, 5.52], [5.76, 6.27], [6.58, 7.02], [7.27, 7.73], [9.12, 9.58], [9.84, 10.27], [10.59, 10.98], [11.2, 11.6], [13.01, 13.33], [13.56, 14], [14.28, 14.73]]],
  [[8.48, 9.05], [[1.5, 2.33], [2.58, 3.73], [3.95, 5.03], [5.27, 6.28], [6.6, 7.71], [7.94, 8.9], [9.1, 10.28], [10.58, 11.28], [11.5, 12.22], [12.52, 13.05], [13.3, 14.01], [14.32, 14.9]]],
  [[7.75, 8.18], [[5.57, 6.75]]], [[6.23, 7.47], [[9.63, 10.25]]], [[5.27, 5.97], [[1.5, 2.85]]],
  [[4.74, 4.96], [[0.25, 0.92], [1.21, 2.05], [2.34, 2.92], [3.2, 3.94], [4.2, 5.15], [5.36, 6.1], [6.37, 7.1], [7.37, 8.19], [8.5, 9.33], [9.61, 10.33], [10.64, 11.37], [11.68, 12.47], [12.75, 13.7], [13.99, 15.1], [15.42, 16]]],
];
const SCHRAEGE = [
  [[3.51, 12.95], [3.98, 13.6], [4.13, 13.6], [4.13, 12.95]], [[12.52, 12.9], [12.52, 13.5], [12.68, 13.5], [13.06, 12.9]], [[2.96, 12.15], [3.38, 12.75], [3.57, 12.75], [3.57, 12.15]], [[13.09, 12.1], [13.09, 12.65], [13.18, 12.65], [13.55, 12.1]],
  [[2.43, 11.4], [2.81, 11.95], [3.35, 11.95], [3.35, 11.4]], [[13.23, 11.35], [13.21, 11.85], [13.71, 11.85], [14.06, 11.35]], [[1.5, 10.1], [2.2, 11.1], [2.29, 11.1], [2.29, 10.1]], [[14.25, 10.05], [14.25, 10.85], [14.3, 10.85], [14.87, 10.05]],
  [[0.96, 9.3], [1.35, 9.88], [2.31, 9.88], [2.31, 9.3]], [[14.93, 9.25], [14.93, 9.8], [15.06, 9.8], [15.39, 9.25]], [[0.52, 8.62], [0.8, 9.05], [1.31, 9.05], [1.31, 8.62]], [[15.13, 8.56], [15.13, 9], [15.55, 9], [15.84, 8.56]],
  [[7.27, 11.4], [7.27, 11.7], [7.6, 11.4]], [[9.1, 11.4], [9.33, 11.62], [9.33, 11.4]],
  // Hauptgeschoss, über den Fenstern
  [[0.65, 7.73], [0.95, 8.22], [1.83, 8.22], [1.83, 7.73]], [[0.25, 7.75], [0.25, 8.21], [0.72, 8.21], [0.43, 7.75]], [[2.07, 7.72], [2.07, 8.22], [2.82, 8.22], [3.13, 7.72]], [[3.12, 8.21], [3.4, 8.21], [3.9, 7.4], [3.9, 7.24], [3.73, 7.24]], [[3.65, 8.2], [3.9, 8.2], [3.9, 7.8]],
  [[4.22, 7.24], [4.22, 7.41], [4.69, 8.23], [5.02, 8.23], [4.43, 7.24]], [[4.22, 7.85], [4.22, 8.2], [4.47, 8.2]], [[4.94, 7.65], [5.26, 8.2], [5.35, 8.2], [5.35, 7.65]], [[6.98, 7.66], [6.98, 8.18], [7.66, 8.18], [8.03, 7.66]], [[7.94, 8.17], [8.2, 8.17], [8.2, 7.8]],
  [[8.52, 7.86], [8.52, 8.16], [8.71, 8.16]], [[8.72, 7.69], [9.01, 8.16], [10.1, 8.16], [10.1, 7.69]], [[10.3, 7.69], [10.3, 8.14], [11.42, 8.14], [11.69, 7.69]], [[11.7, 8.12], [11.93, 8.12], [12.46, 7.27], [12.46, 7.14], [12.28, 7.14]], [[12.2, 8.1], [12.45, 8.1], [12.45, 7.7]],
  [[12.79, 7.16], [12.79, 7.33], [13.29, 8.1], [13.48, 8.1], [12.94, 7.16]], [[12.77, 7.7], [12.77, 8.1], [13.01, 8.1]], [[13.58, 7.68], [13.78, 8.08], [15.36, 8.08], [15.66, 7.68]], [[15.66, 8.06], [16, 8.06], [16, 7.64]],
  // zwischen den Fenstern
  [[0.28, 6.81], [0.35, 7.48], [1.28, 7.48], [1.28, 6.24], [0.66, 6.24]], [[2.87, 6.24], [2.87, 7.47], [3.28, 7.47], [3.9, 6.46], [3.9, 6.24]], [[4.23, 6.25], [4.23, 6.47], [4.84, 7.46], [5.38, 7.46], [5.38, 6.25]], [[7.02, 6.24], [7.02, 7.48], [8.16, 7.48], [8.18, 6.66], [7.93, 6.24]],
  [[8.56, 6.71], [8.57, 7.46], [9.43, 7.46], [9.43, 6.23], [8.81, 6.23]], [[11.75, 6.22], [11.75, 7.45], [11.83, 7.45], [12.47, 6.4], [12.47, 6.22]], [[12.82, 6.2], [12.83, 6.44], [13.42, 7.43], [13.9, 7.43], [13.9, 6.2]], [[15.36, 6.2], [15.38, 7.42], [15.86, 7.42], [16, 7.2], [16, 6.61], [15.7, 6.18]],
  // unter den Fenstern
  [[0.34, 5.87], [0.34, 5.97], [0.53, 5.97], [0.95, 5.27], [0.74, 5.27]], [[0.82, 5.97], [1.28, 5.97], [1.28, 5.25]], [[3.23, 5.26], [3.21, 5.97], [3.9, 5.97], [3.9, 5.79], [3.55, 5.26]], [[4.23, 5.78], [4.23, 5.97], [6.85, 5.97], [6.85, 5.27], [4.57, 5.27]], [[7.06, 5.27], [7.09, 5.97], [7.75, 5.97], [7.39, 5.27]],
  [[7.7, 5.27], [8.08, 5.98], [8.15, 5.98], [8.15, 5.76], [7.91, 5.27]], [[8.59, 5.72], [8.59, 5.98], [8.69, 5.98], [9.1, 5.24], [8.89, 5.24]], [[8.97, 5.98], [11.72, 5.97], [11.72, 5.24], [9.39, 5.24]], [[11.85, 5.24], [11.94, 5.97], [12.47, 5.97], [12.47, 5.73], [12.12, 5.24]],
  [[12.82, 5.75], [12.82, 5.9], [15.4, 5.9], [14.97, 5.23], [13.16, 5.23]], [[15.42, 5.2], [15.83, 5.86], [16, 5.82], [15.63, 5.2]],
];

/** Die Uhr im Giebel: weißer Ring mit dunklen Strichen, innen blaugrau, goldene Zeiger. */
function uhr(b, x, y) {
  const { F, lod } = b;
  const { ring, uhr: innen, strich, gold, rot } = FARBE;
  const n = lod ? 12 : 24;
  b.at(x, y, VOR, 0, () => {
    F.extrude(circle(0.88, n), 0, 0.07, rot, { caps: 'f' });
    F.extrude(circle(0.82, n), 0.07, 0.083, ring, NUR);
    F.extrude(circle(0.52, n), 0.083, 0.096, innen, NUR);
    for (let i = 0; i < (lod ? 4 : 12); i++) {
      const w = (i * Math.PI * 2) / (lod ? 4 : 12);
      const [c, s] = [Math.cos(w), Math.sin(w)];
      flach(b, [[-0.05, 0.56], [0.05, 0.56], [0.05, 0.77], [-0.05, 0.77]].map(([p, q]) => [p * c + q * s, q * c - p * s]), 0, 0, 0.098, strich);
    }
    F.quad([-0.05, 0.02, 0.112], [0.04, -0.06, 0.112], [0.36, 0.26, 0.112], [0.3, 0.33, 0.112], gold);
    F.quad([-0.05, -0.02, 0.125], [0.05, 0.02, 0.125], [-0.1, 0.62, 0.125], [-0.16, 0.6, 0.125], gold);
  });
}
/** Schallladen im Giebel: roter Rahmen, darin schräge Bretter. */
function lamellen(b, x, y) {
  const { F, lod } = b;
  F.box(x, y, VOR + 0.02, 0.86, 1.16, 0.08, FARBE.rot, { skip: 'k', bottom: true });
  F.rect(x, y + 0.07, VOR + 0.072, 0.7, 1.02, FARBE.lamelle);
  if (!lod) for (let i = 0; i < 6; i++) F.rect(x, y + 0.11 + i * 0.165, VOR + 0.085, 0.7, 0.06, FARBE.fuge);
}
function giebelwand(b) {
  const { F, lod } = b;
  const { stein, rot, feld, tafel, rahmen, bogen } = FARBE;
  // unten Steine, sie laufen ein Stück um die Ecken
  F.box(M, 0, -0.475, W, 4.3, 0.95, stein, { skip: 'kb' });
  torbogen(b, 2.6, 2.6, 3.09, [1.37, 2.32, [[1.56, 2.14], [2.3, 2.9], [3.06, 3.68]]]);
  haustuer(b);
  torbogen(b, 10.07, 3.37, 3.2, [1.57, 2.5, [[8.7, 9.5], [9.62, 10.4], [10.58, 11.33]]]);
  torbogen(b, 14.1, 2.6, 3.3, [1.65, 2.52, [[13, 13.6], [13.76, 14.4], [14.55, 15.15]]]);
  F.box(7.77, 3.66, 0.03, 0.98, 0.76, 0.1, tafel, { skip: 'k', bottom: true }); // die Steintafel mit den Wappen
  if (!lod) for (const x of [7.55, 7.99]) flach(b, [[-0.16, 0.5], [-0.16, 0.2], [0, 0.04], [0.16, 0.2], [0.16, 0.5]], x, 3.76, 0.096, bogen);
  // die Köpfe der Deckenbalken, darauf das Fachwerk
  for (const x of [1.23, 2.12, 3, 4.05, 5.2, 6.2, 7.15, 8.32, 9.47, 10.5, 11.53, 12.6, 13.85, 14.97]) if (!lod) F.box(x, 4.27, 0.06, 0.3, 0.33, 0.24, rot, { skip: 'k', bottom: true });
  const oben = W + 0.05;
  const wand = [[-0.05, 4.25], [oben, 4.25], [oben, dachY(oben) - 0.14], [M + DACH.knick, dachY(M + DACH.knick) - 0.14], [M - DACH.knick, dachY(M + DACH.knick) - 0.14], [-0.05, dachY(oben) - 0.14]];
  F.extrude(outward(wand), VOR - 0.02, VOR, rot, NUR);
  F.quad([-0.05, 4.25, -0.4], [oben, 4.25, -0.4], [oben, 4.25, VOR], [-0.05, 4.25, VOR], rot);
  for (const [hoehe, stuecke] of ZEILEN) zeile(b, VOR + 0.014, hoehe, stuecke, feld);
  felder(b, VOR + 0.014, SCHRAEGE, feld);
  // Fenster in zwei Reihen
  const o = { rahmen, z: VOR };
  for (const [x, w] of [[2.075, 1.15], [6.185, 1.17], [10.925, 1.15], [14.65, 1.12]]) fenster(b, x, 6.22, w, 1.34, o);
  for (const x of [4.44, 8.435, 12.28]) fenster(b, x, 9.4, 0.98, 1.22, o);
  for (const x of [6.41, 10.365]) lamellen(b, x, 12.1);
  uhr(b, 8.37, 12.38);
}
/** Rechte Längsseite: unten Putz, oben weiße Felder mit roten Streben. x läuft von vorn nach hinten. */
function rechteSeite(b) {
  const { F, G, lod } = b;
  const { rot, rahmen, glas, stahl, tor } = FARBE;
  const o = { rahmen };
  for (const x of [1.66, 7.37, 13.57, 15.75]) fenster(b, x, 1.45, 0.78, 1.28, o);
  // der neue Eingang aus Stahl und Glas
  F.box(10.3, 0.02, 0.03, 2.6, 3.72, 0.1, stahl, { skip: 'kb' });
  for (const [x, w] of lod ? [[10.3, 2.3]] : [[9.5, 0.7], [10.3, 0.7], [11.1, 0.7]]) { G.rect(x, 0.14, 0.094, w, 2.7, glas, { licht: b.brennt(x, 1) }); G.rect(x, 3.12, 0.094, w, 0.5, glas, { licht: b.brennt(x, 1) }); }
  b.dach(() => F.box(10.3, 2.94, 0.56, 3, 0.1, 1.1, tor, { bottom: true }));
  // Fachwerk
  const z = 0.064;
  F.box(TIEF / 2, 4.25, 0.03, TIEF - 0.02, 0.42, 0.08, rot, { skip: 'k', bottom: true });
  F.box(TIEF / 2, 4.95, 0.03, TIEF - 0.02, 0.32, 0.08, rot, { skip: 'k', bottom: true });
  F.box(TIEF / 2, 7.58, 0.03, TIEF - 0.02, 0.6, 0.08, rot, { skip: 'k', bottom: true });
  for (const y of [6, 7.4]) F.rect(TIEF / 2, y, z, TIEF - 0.06, 0.2, rot);
  if (!lod) for (let i = 0; i < 21; i++) F.rect(0.45 + i * 0.97, 4.66, z, 0.26, 0.3, rot);
  const achsen = [1.27, 4.38, 7.32, 10.2, 13.2, 16.2, 19.1];
  for (const [i, x] of achsen.entries()) {
    for (const s of [-1, 1]) F.rect(x + s * 0.63, 5.26, z, 0.24, 2.34, rot);
    if (i === 0) continue;
    const m = (x + achsen[i - 1]) / 2;
    F.rect(m, 5.26, z, 0.26, 2.34, rot);
    // Fußstreben unten, Kopfstreben oben
    for (const s of [-1, 1]) { schraeg(b, [m, 5.95], [m + s * 0.62, 5.3], 0.17, z + 0.013, rot); schraeg(b, [m, 6.55], [m + s * 0.62, 7.5], 0.17, z + 0.013, rot); }
  }
  for (const x of achsen) fenster(b, x, 6.2, 0.98, 1.24, { rahmen, z: 0.05 });
  F.rect(0.13, 4.68, z, 0.26, 2.9, rot);
}
/** Linke Längsseite, x läuft von hinten nach vorn: Hier ist nur beim hinteren Teil noch Fachwerk zu sehen. */
function linkeSeite(b) {
  const { F, lod } = b;
  const { rot, rahmen, tor } = FARBE;
  const o = { rahmen };
  for (const x of [1.15, 4.1, 6.75, 12.95, 15.9, 18.75]) fenster(b, x, 1.65, 0.95, 1.6, o);
  F.box(9.8, 0.02, 0.03, 2.1, 2.9, 0.1, tor, { skip: 'kb' });
  F.box(TIEF / 2, 4.25, 0.03, TIEF - 0.02, 0.42, 0.08, rot, { skip: 'k', bottom: true });
  F.box(TIEF / 2, 7.8, 0.03, TIEF - 0.02, 0.38, 0.08, rot, { skip: 'k', bottom: true });
  for (const x of [1.67, 4, 6.52, 9.55, 12.55, 15.45, 18]) fenster(b, x, 6.2, 1.05, 1.32, o);
  if (!lod) for (const x of [0.4, 2.8, 5.25, 7.7]) F.rect(x, 4.67, 0.064, 0.24, 3.13, rot);
}
function rathausdach(b) {
  const { F, lod } = b;
  const { ziegel, first, rot, kamin, blech } = FARBE;
  const { halb, traufe, vorn, knick, first: f, walm } = DACH;
  const hinten = -TIEF - vorn;
  const yk = dachY(M + knick);
  b.dach(() => {
    for (const s of [-1, 1]) {
      const p = [[M + s * halb, traufe, vorn], [M + s * halb, traufe, hinten], [M + s * knick, yk, hinten], [M, f, hinten + walm], [M, f, vorn - walm], [M + s * knick, yk, vorn]];
      F.poly(s > 0 ? p : p.reverse(), ziegel);
    }
    F.tri([M - knick, yk, vorn], [M + knick, yk, vorn], [M, f, vorn - walm], ziegel);
    F.tri([M + knick, yk, hinten], [M - knick, yk, hinten], [M, f, hinten + walm], ziegel);
    if (!lod) F.box(M, f - 0.08, -TIEF / 2, 0.3, 0.18, TIEF - 2 * walm + 0.7, first);
  });
  // unter der Traufe und die Rinne
  for (const s of [-1, 1]) {
    F.quad(...[[M + s * halb, traufe, vorn], [M + s * halb, traufe, hinten], [M + s * (halb - 0.5), traufe + 0.1, hinten], [M + s * (halb - 0.5), traufe + 0.1, vorn]].slice()[s > 0 ? 'reverse' : 'slice'](), rot);
    F.box(M + s * (halb + 0.03), traufe - 0.12, (vorn + hinten) / 2, 0.16, 0.16, vorn - hinten - 0.1, blech, { bottom: true });
  }
  // rote Bretter an den Giebelkanten, vorn und hinten
  for (const [z, d] of [[VOR, vorn - 0.02 - VOR], [hinten + 0.02, vorn - 0.04]]) {
    for (const s of [-1, 1]) F.extrude(outward([[M + s * halb, traufe - 0.02], [M + s * knick, yk - 0.03], [M + s * (knick - 0.1), yk - 0.42], [M + s * (halb - 0.32), traufe - 0.02]]), z, z + d, rot, { caps: 'fb', bottom: true });
    F.box(M, yk - 0.4, z + d / 2, 2 * knick - 0.2, 0.3, d, rot, { bottom: true });
  }
  F.box(M, yk - 0.16, vorn - 0.05, 2 * knick + 0.06, 0.15, 0.12, first, { bottom: true });
  // die Rückwand bis unters Dach
  b.at(0, 0, -TIEF, Math.PI, () => F.extrude(outward([[0, 8], [0, dachY(0) - 0.14], [-(M - knick), yk - 0.14], [-(M + knick), yk - 0.14], [-W, dachY(W) - 0.14], [-W, 8]]), -0.02, 0, rot, NUR));
  F.box(M + 1.2, f - 3.6, -15.2, 0.8, 5, 1, kamin);
}
/** Der Dachreiter: sechseckig, ganz aus Kupfer, zwei offene Stockwerke mit den Glocken. */
function dachreiter(b) {
  const { F, lod } = b;
  const { kupfer, patina, glocke, gold, strich } = FARBE;
  const sechs = r => ngon(6, r, 0);
  b.at(M, 0, -9.2, 0, () => b.dach(() => {
    loft(F, [[sechs(0.88), 19.6], [sechs(0.88), 22.2], [sechs(1.02), 22.28], [sechs(1.02), 22.42]], kupfer);
    if (!lod) rundum(b, 6, 0.88 * Math.cos(Math.PI / 6), () => F.rect(0, 21.2, 0.013, 0.05, 1, patina), Math.PI / 6);
    for (const [y0, y1, r] of [[22.4, 23.55, 0.82], [23.8, 24.6, 0.7]]) {
      for (let i = 0; i < 6; i++) {
        const w = (i * Math.PI) / 3;
        b.at(Math.sin(w) * r, 0, Math.cos(w) * r, w, () => F.box(0, y0, 0, 0.2, y1 - y0, 0.18, kupfer, { skip: 'tb' }));
      }
      loft(F, [[sechs(r - 0.18), y1 - 0.3], [sechs(r + 0.08), y1 - 0.16], [sechs(r + 0.2), y1], [sechs(r + 0.2), y1 + 0.14], [sechs(r - 0.1), y1 + 0.26]], kupfer);
      F.lathe(0, y1 - 0.86, 0, [[0.32, 0], [0.24, 0.2], [0.18, 0.44], [0.05, 0.56]], glocke, { seg: lod ? 6 : 10 });
      F.rod([0, y1 - 0.34, -r], [0, y1 - 0.34, r], 0.06, strich, { seg: 4 });
    }
    loft(F, [[sechs(0.78), 24.72], [sechs(0.5), 24.98], [sechs(0.16), 25.3], [sechs(0.05), 25.6]], kupfer);
    F.ball(0, 26.55, 0, 0.2, gold, { ws: lod ? 6 : 9, hs: lod ? 4 : 7 });
  }));
  b.at(M, 0, -9.2, 0, () => {
    F.rod([0, 25.5, 0], [0, 27.7, 0], 0.045, strich, { seg: 5 });
    if (!lod) flach(b, [[0.05, 27.1], [0.62, 27.2], [0.5, 27.36], [0.62, 27.52], [0.05, 27.62]], 0, 0, 0.02, gold);
  });
}
function rathaus(b) {
  const { F } = b;
  const { putz, feld } = FARBE;
  F.box(M, 0, -(TIEF + 0.95) / 2, W, 4.26, TIEF - 0.95, putz, { skip: 'tbf' });
  F.box(M, 4.29, (VOR - TIEF) / 2, W + 0.1, dachY(W + 0.05) - 0.14 - 4.29, TIEF + VOR, feld, { skip: 'tf', bottom: true });
  giebelwand(b);
  b.at(W + 0.05, 0, 0, Math.PI / 2, () => rechteSeite(b));
  b.at(-0.05, 0, -TIEF, -Math.PI / 2, () => linkeSeite(b));
  rathausdach(b);
  dachreiter(b);
}

// ==== Das rosa Haus ========================================================================================================================
const ROSA = { w: 10.3, traufe: 7.1, spitze: 14.1, tief: 13.4 };
/** Fenster mit heller Leibung und grünen Läden. */
function ladenfenster(b, x, y, w, h, seiten = [-1, 1]) {
  const { F, lod } = b;
  const { leibung, laden } = FARBE;
  F.box(x, y - 0.12, 0.02, w + 0.3, h + 0.26, 0.07, leibung, { skip: 'k', bottom: true });
  fenster(b, x, y, w, h, { rahmen: FARBE.weiss, z: 0.035, quer: [0.34, 0.67] });
  for (const s of seiten) {
    F.box(x + s * (w / 2 + 0.42), y - 0.04, 0.03, 0.5, h + 0.12, 0.08, laden, { skip: 'k', bottom: true });
    if (!lod) for (const t of [0.12, 0.56]) F.rect(x + s * (w / 2 + 0.42), y + h * t, 0.083, 0.34, h * 0.36, mix(laden, FARBE.strich, 0.18));
  }
}
function rosahaus(b) {
  const { F, G, lod } = b;
  const { rosa, flanke, orange, leibung, tuer, stahl, glas, kamin, laden, tor } = FARBE;
  const { w, traufe, spitze, tief } = ROSA;
  const m = w / 2;
  const [halb, unten] = [m + 0.3, 6.95];
  const steil = (spitze - unten) / halb;
  const dach = x => unten + (halb - Math.abs(x - m)) * steil;
  F.extrude(outward([[0, 0], [w, 0], [w, dach(w) - 0.12], [m, spitze - 0.12], [0, dach(0) - 0.12]]), -0.3, 0, rosa, { caps: 'f' });
  F.box(m, 0, -(tief + 0.3) / 2, w - 0.02, traufe + 0.1, tief - 0.3, flanke, { skip: 'tbf' });
  b.at(0, 0, -tief, Math.PI, () => F.extrude(outward([[-0.01, 7], [-0.01, dach(0) - 0.14], [-m, spitze - 0.14], [-w + 0.01, dach(w) - 0.14], [-w + 0.01, 7]]), -0.02, 0, flanke, NUR));
  for (const x of [2.08, 6.6, 8.6]) ladenfenster(b, x, 1.45, 1, 1.6, x === 6.6 ? [-1] : x === 8.6 ? [-1, 1] : undefined);
  for (const x of [2.2, 5.4, 8.3]) ladenfenster(b, x, 4.95, 0.86, 1.42);
  for (const x of [4.2, 6.33]) ladenfenster(b, x, 8.2, 0.8, 1.28);
  ladenfenster(b, 5.12, 11.24, 0.5, 0.82);
  for (const s of [-1, 1]) { F.box(5.12 + s * 1.13, 11.12, 0.02, 0.36, 0.56, 0.06, leibung, { skip: 'k', bottom: true }); F.rect(5.12 + s * 1.13, 11.2, 0.063, 0.2, 0.38, FARBE.tief); }
  // die Tür in ihrem Rahmen aus Stein
  F.box(4.5, 0, 0.03, 1.5, 3.2, 0.12, tuer, { skip: 'kb' });
  F.rect(4.5, 0.05, 0.093, 1.1, 2.9, stahl);
  G.rect(4.5, 0.4, 0.106, 0.86, 2.4, glas, { licht: b.brennt(4, 1) });
  // helle Kanten am Giebel
  for (const s of [-1, 1]) F.extrude(outward([[m + s * halb, unten - 0.02], [m, spitze - 0.03], [m, spitze - 0.42], [m + s * (halb - 0.26), unten - 0.02]]), 0, 0.14, leibung, { caps: 'fb', bottom: true });
  b.dach(() => {
    for (const s of [-1, 1]) {
      const p = [[m + s * halb, unten, 0.16], [m + s * halb, unten, -tief - 0.1], [m, spitze, -tief - 0.1], [m, spitze, 0.16]];
      F.quad(...(s > 0 ? p : p.reverse()), orange);
    }
    if (!lod) F.box(m, spitze - 0.08, -tief / 2, 0.26, 0.16, tief, mix(orange, FARBE.first, 0.3));
  });
  for (const s of [-1, 1]) F.box(m + s * (halb + 0.02), unten - 0.12, -tief / 2, 0.15, 0.15, tief - 0.1, FARBE.blech, { bottom: true });
  F.box(m + 0.7, spitze - 2, -9.2, 0.75, 2.9, 0.75, kamin);
  // rechts: zwei kleine Fenster oben, ein Paar unten, auf dem Dach eine Gaube
  b.at(w - 0.01, 0, 0, Math.PI / 2, () => {
    for (const x of [6.4, 10.2]) fenster(b, x, 4.7, 0.72, 1.5, { rahmen: leibung });
    for (const x of [6.4, 10.2]) fenster(b, x, 2.4, 0.72, 0.62, { rahmen: leibung });
  });
  const y = 8.6;
  const gx = m + halb - (y - unten) / steil;
  b.at(gx, y, -7.4, Math.PI / 2, () => {
    F.box(0, -0.2, -0.75, 1.9, 1.2, 1.7, tor, { skip: 'kb' });
    fenster(b, 0, 0.12, 0.9, 0.74, { rahmen: FARBE.weiss, z: 0.1 });
    b.dach(() => F.quad([-1.1, 1, 0.3], [1.1, 1, 0.3], [1.1, 1 + 1.4, -1.72], [-1.1, 1 + 1.4, -1.72], orange));
    F.quad([-1.1, 0.96, 0.3], [-1.1, 2.36, -1.72], [1.1, 2.36, -1.72], [1.1, 0.96, 0.3], laden);
  });
}
/** Die Hofeinfahrt zwischen den Häusern: graublaues Tor in einem Bogen aus Stein, w breit. */
function einfahrt(b, w) {
  const { F, lod } = b;
  const { steinhell, tor, fuge, orange } = FARBE;
  const n = lod ? 5 : 10;
  const offen = flachbogen(w / 2 + 0.3, 2.5, 0.01, 2.6, 0.62, n);
  F.extrude(outward([[0, 0], [w, 0], [w, 3.1], [0, 3.1]]), -0.4, 0, steinhell, { caps: 'fb', holes: [offen] });
  F.extrude(offen, -0.2, -0.16, tor, NUR);
  if (!lod) for (let i = 1; i < 7; i++) F.rect(w / 2 - 0.95 + (2.5 * i) / 7, 0.05, -0.148, 0.04, 2.1, fuge);
  b.dach(() => F.box(w / 2, 3.1, -0.2, w, 0.14, 0.6, orange, { bottom: true }));
}

// ==== Das schwarz-weiße Fachwerkhaus =======================================================================================================
const HAUS = { w: 11.35, unten: 6.7, spitze: 14.83, halb: 5.98, tief: 16 };
// Weiße Felder, gemessen am geraden Foto der Giebelseite: erst der Giebel von oben nach unten, dann die Brüstung unter den Fenstern
const FACH = [
  [[5.33, 13.78], [5.54, 14.07], [5.57, 14.05], [5.57, 13.78]], [[5.81, 14.05], [6.01, 13.75], [5.83, 13.75]], [[6.09, 13.56], [6.16, 13.55], [6.55, 12.99], [6.13, 13]], [[4.85, 13.02], [5.17, 13.56], [5.26, 13.54], [5.24, 13.01]], [[4.84, 12.82], [5.22, 12.81], [4.98, 12.54]],
  [[4.13, 12.08], [4.63, 12.79], [4.84, 12.44], [4.48, 12.07]], [[5.45, 12.8], [5.91, 12.79], [5.69, 12.52]], [[6.12, 12.79], [6.56, 12.8], [6.42, 12.55], [6.37, 12.54]], [[6.74, 12.76], [7.21, 12.05], [6.92, 12.04], [6.55, 12.38]], [[5.1, 12.43], [5.24, 12.58], [5.24, 12.09], [5.08, 12.37]],
  [[6.13, 12.55], [6.32, 12.37], [6.19, 12.05], [6.14, 12.05]], [[4.74, 12.06], [4.91, 12.24], [4.96, 12.24], [5.06, 12.06]], [[5.48, 12.06], [5.72, 12.25], [5.93, 12.05], [5.8, 11.82], [5.57, 11.86]], [[3.62, 11.36], [3.89, 11.75], [3.94, 11.77], [3.95, 11.34]], [[4.2, 11.74], [4.28, 11.73], [4.55, 11.33], [4.21, 11.34]],
  [[4.48, 11.71], [5.03, 11.7], [5.05, 11.32], [4.75, 11.32]], [[5.32, 11.71], [6.12, 11.69], [6.11, 11.62], [5.33, 11.62]], [[6.36, 11.67], [6.92, 11.66], [6.71, 11.28], [6.36, 11.28]], [[6.89, 11.27], [7.11, 11.65], [7.24, 11.67], [7.21, 11.26]], [[7.45, 11.65], [7.53, 11.61], [7.75, 11.27], [7.47, 11.27]],
  [[3.46, 11.12], [3.95, 11.12], [3.65, 10.65], [3.12, 10.61]], [[4.66, 11.08], [4.75, 11.04], [5.05, 10.56], [4.67, 10.57]], [[6.37, 11.04], [6.56, 11.03], [6.44, 10.81], [6.37, 10.76]], [[6.46, 10.59], [6.74, 11.04], [6.8, 11.04], [6.77, 10.52], [6.47, 10.52]], [[7.49, 11.03], [7.93, 11.04], [8.3, 10.52], [7.83, 10.52]],
  [[2.46, 9.73], [2.93, 10.37], [3.46, 10.36], [3.01, 9.68]], [[3.3, 9.68], [3.72, 10.37], [3.97, 10.36], [3.97, 9.64]], [[4.48, 10.32], [4.86, 10.31], [4.67, 10.1], [4.64, 10.11]], [[6.61, 10.3], [7.01, 10.28], [6.83, 10.1], [6.79, 10.11]], [[7.51, 10.3], [7.75, 10.3], [8.22, 9.57], [7.53, 9.58]],
  [[4.23, 10.23], [4.28, 10.26], [4.53, 9.95], [4.25, 9.66]], [[5.09, 10.29], [5.09, 9.63], [4.8, 9.94]], [[6.41, 10.28], [6.72, 9.94], [6.43, 9.61], [6.41, 9.63]], [[8.01, 10.26], [8.48, 10.27], [8.95, 9.58], [8.47, 9.58]], [[7.22, 10.25], [7.24, 10.25], [7.25, 9.59], [6.94, 9.92]],
  [[5.33, 10.05], [5.48, 10.05], [5.66, 9.82], [5.48, 9.61], [5.36, 9.62]], [[6, 10.02], [6.18, 10.04], [6.2, 9.6], [6.05, 9.59], [5.87, 9.82]], [[4.62, 9.81], [4.66, 9.83], [4.82, 9.63], [4.48, 9.63]], [[6.82, 9.81], [7.03, 9.58], [6.63, 9.58]], [[2.5, 9.27], [3.34, 9.24], [3.03, 8.74], [2.53, 8.75]],
  [[2.1, 9.23], [2.16, 9.2], [2.16, 8.75], [1.8, 8.76]], [[3.59, 9.23], [4.01, 9.19], [4.25, 8.77], [4.06, 8.73], [3.3, 8.76]], [[4.22, 9.21], [4.69, 9.17], [4.97, 8.74], [4.5, 8.75]], [[5.34, 9.19], [5.56, 9.18], [5.56, 9], [5.34, 9]], [[5.79, 9.18], [6.18, 9.18], [6.17, 9.01], [5.78, 9.01]],
  [[6.87, 9.17], [7.28, 9.14], [6.98, 8.66], [6.49, 8.67]], [[8.17, 9.15], [8.94, 9.16], [8.95, 8.65], [8.46, 8.66]], [[7.49, 9.14], [7.96, 9.14], [8.23, 8.64], [7.25, 8.67]], [[9.26, 9.13], [9.31, 9.11], [9.65, 8.62], [9.24, 8.62]], [[1.22, 7.95], [1.62, 8.51], [2.16, 8.49], [1.84, 7.97]],
  [[2.52, 8.52], [2.93, 8.51], [2.72, 8.16], [2.51, 8.5]], [[2.85, 8.01], [3.15, 8.5], [3.42, 8.48], [3.41, 7.95], [2.88, 7.95]], [[4.12, 8.46], [4.42, 8.46], [4.69, 7.97], [4.15, 7.96]], [[6.48, 8.48], [6.91, 8.47], [6.74, 8.16], [6.66, 8.18]], [[4.64, 8.47], [5, 8.46], [4.84, 8.16], [4.8, 8.19]],
  [[7.1, 8.43], [7.35, 8.43], [7.36, 7.93], [6.87, 7.93]], [[9.25, 8.42], [9.77, 8.41], [10.19, 7.88], [9.62, 7.86]], [[8.12, 8.4], [8.39, 8.37], [8.66, 7.92], [8.15, 7.92]], [[8.59, 8.4], [8.91, 8.39], [8.78, 8.12], [8.74, 8.13]], [[1.99, 7.74], [2.2, 7.74], [2.18, 6.9], [1.44, 6.9]],
  [[0.48, 6.92], [1.09, 7.74], [1.68, 7.69], [1.2, 6.9]], [[2.5, 7.74], [2.69, 7.72], [3.14, 6.92], [2.5, 6.93]], [[3.59, 7.72], [3.97, 7.71], [3.8, 7.43], [3.62, 7.64]], [[4.17, 7.69], [4.55, 7.67], [4.14, 6.95], [3.9, 7.25]], [[3.34, 7.71], [3.65, 7.3], [3.43, 6.99], [3, 7.68]],
  [[4.84, 7.7], [5.05, 7.67], [5.05, 6.9], [4.4, 6.92]], [[6.5, 7.64], [6.74, 7.65], [7.21, 6.86], [6.51, 6.87]], [[6.98, 7.68], [7.33, 7.68], [7.64, 7.2], [7.44, 6.89]], [[7.55, 7.65], [7.88, 7.65], [7.72, 7.37]], [[8.78, 7.67], [8.95, 7.67], [8.98, 6.86], [8.33, 6.86]], [[8.12, 7.65], [8.51, 7.62], [8.07, 6.87], [7.84, 7.2]],
  [[9.26, 7.64], [9.43, 7.65], [9.92, 6.86], [9.29, 6.86]], [[9.74, 7.63], [10.38, 7.62], [10.89, 6.88], [10.19, 6.88]], [[5.36, 7.35], [5.54, 7.29], [5.67, 7.08], [5.53, 6.89], [5.36, 6.9]], [[6.09, 7.33], [6.25, 7.33], [6.25, 6.88], [6.11, 6.88], [5.9, 7.1]], [[3.64, 6.92], [3.77, 7.11], [3.91, 6.91]],
  [[0.33, 6.52], [3.85, 6.52], [3.85, 6.31], [0.33, 6.31]], [[4.19, 6.51], [6.7, 6.5], [6.7, 6.3], [4.19, 6.31]], [[7.12, 6.47], [10.97, 6.48], [10.97, 6.29], [7.12, 6.28]], [[0.32, 4.63], [1.1, 4.64], [1.4, 4.2], [1.15, 3.9], [0.92, 3.9]], [[2, 4.64], [2.22, 4.63], [2.51, 4.22], [2.26, 3.93], [1.97, 3.94], [1.73, 4.24]],
  [[2.45, 4.63], [2.7, 4.63], [2.77, 4.56], [2.63, 4.39]], [[2.97, 4.5], [3.11, 4.62], [3.81, 4.61], [3.26, 3.95], [2.99, 3.92], [2.75, 4.2]], [[1.4, 4.63], [1.72, 4.63], [1.56, 4.42]], [[10.4, 4.61], [11.02, 4.62], [10.51, 4], [10.35, 3.95], [10.15, 4.2]], [[4.2, 4.61], [5, 4.61], [5.32, 4.19], [5.09, 3.91], [4.8, 3.91]],
  [[7.18, 4.59], [7.86, 4.61], [8.15, 4.21], [7.95, 3.93], [7.72, 3.93]], [[8.06, 4.61], [8.45, 4.61], [8.27, 4.38]], [[9.45, 4.6], [9.59, 4.61], [9.87, 4.28], [9.68, 3.94], [9.49, 3.95], [9.25, 4.28]], [[5.29, 4.6], [5.62, 4.6], [5.48, 4.41], [5.41, 4.44]], [[8.38, 4.24], [8.72, 4.59], [8.95, 4.28], [8.7, 3.93], [8.59, 3.93]],
  [[5.9, 4.59], [6.75, 4.58], [6.15, 3.9], [5.86, 3.92], [5.61, 4.21]], [[3.48, 3.93], [3.67, 4.19], [3.85, 4.38], [3.86, 3.93]], [[4.16, 4.36], [4.55, 3.91], [4.17, 3.92]], [[0.29, 4.35], [0.7, 3.88], [0.31, 3.89]], [[7.1, 4.34], [7.48, 3.92], [7.11, 3.92]], [[6.42, 3.9], [6.68, 4.23], [6.78, 4.32], [6.78, 3.91]],
  [[10.71, 3.95], [11.03, 4.33], [11.07, 3.96]],
];
/** Fenster mit den hellgrauen Lamellenläden. */
function klappfenster(b, x) {
  const { F, lod } = b;
  const { klappe, weiss, blech } = FARBE;
  fenster(b, x, 4.9, 1, 1.12, { rahmen: weiss, z: 0.03 });
  for (const s of [-1, 1]) {
    F.box(x + s * 0.76, 4.86, 0.03, 0.46, 1.2, 0.09, klappe, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 7; i++) F.rect(x + s * 0.76, 4.95 + i * 0.15, 0.088, 0.34, 0.05, blech);
  }
}
/** Der Laden im Erdgeschoss steht ein Stück vor: graue Pfeiler, Schaufenster mit roten Sprossen, ein Rollladen. Ohne Schrift. */
function ladenfront(b) {
  const { F, G, lod } = b;
  const { laden2, rolle, pfeiler, schaufenster, kirsch, klappe } = FARBE;
  const v = 0.45;
  F.box(5.95, 0, v / 2 - 0.05, 10.1, 3.44, v + 0.1, laden2, { skip: 'kbt' });
  F.box(5.95, 2.98, v / 2 - 0.02, 10.3, 0.5, v + 0.2, klappe, { skip: 'k', bottom: true });
  b.dach(() => F.frust(5.95, 3.48, v / 2, 10.5, v + 0.34, 10.3, v - 0.1, 0.34, pfeiler, { bottom: true }));
  for (const [l, r] of [[2.18, 4.07], [4.66, 6.49], [8.63, 10.37]]) {
    F.rect((l + r) / 2, 0.12, v + 0.014, r - l, 2.76, kirsch);
    G.rect((l + r) / 2, 0.56, v + 0.028, r - l - 0.12, 1.8, schaufenster, { licht: true });
    G.rect((l + r) / 2, 2.43, v + 0.028, r - l - 0.12, 0.38, schaufenster, { licht: true });
    if (!lod) { F.rect((l + r) / 2, 0.16, v + 0.028, r - l - 0.12, 0.32, laden2); for (const t of [0.34, 0.66]) F.rect(l + (r - l) * t, 2.43, v + 0.041, 0.05, 0.38, kirsch); }
  }
  F.rect(7.6, 0.05, v + 0.014, 1.34, 2.82, rolle);
  if (!lod) for (let i = 1; i < 12; i++) F.rect(7.6, 0.05 + i * 0.235, v + 0.027, 1.34, 0.03, laden2);
  for (const x of [1, 2.06, 4.2, 4.54, 6.62, 6.82, 8.4, 8.52, 10.48, 10.9]) if (!lod || x < 2 || x > 10.6) F.box(x, 0, v + 0.02, 0.13, 2.98, 0.08, pfeiler, { skip: 'kbt' });
}
function fachwerkhaus(b) {
  const { F, lod } = b;
  const { balken, weiss, flaeche, braun, kamin, steinhell, blech } = FARBE;
  const { w, unten, spitze, halb, tief } = HAUS;
  const m = w / 2;
  const steil = (spitze - unten) / halb;
  const dach = x => unten + (halb - Math.abs(x - m)) * steil;
  F.extrude(outward([[0, 0], [w, 0], [w, dach(w) - 0.1], [m, spitze - 0.1], [0, dach(0) - 0.1]]), -0.3, 0, balken, { caps: 'f' });
  F.box(m, 0, -(tief + 0.3) / 2, w - 0.02, dach(w) - 0.1, tief - 0.3, flaeche, { skip: 'tbf' });
  b.at(0, 0, -tief, Math.PI, () => F.extrude(outward([[-0.01, 6.8], [-0.01, dach(0) - 0.12], [-m, spitze - 0.12], [-w + 0.01, dach(w) - 0.12], [-w + 0.01, 6.8]]), -0.02, 0, flaeche, NUR));
  const z = 0.014;
  for (const [l, r] of [[0.29, 3.85], [4.16, 6.8], [7.11, 11.06]]) F.rect((l + r) / 2, 4.85, z, r - l, 1.24, weiss);
  felder(b, z, FACH, weiss);
  F.rect(0.55, 0.05, z, 0.62, 3.3, weiss);
  for (const x of [1.76, 5.43, 7.93, 10.05]) klappfenster(b, x);
  // Fenster im Giebel: das bogenförmige, das große darunter, das kleine oben und vier Luken
  const o = { rahmen: weiss, z: 0.02 };
  fenster(b, 5.76, 7.68, 0.96, 1.06, o);
  fenster(b, 5.68, 13.02, 0.46, 0.5, { ...o, quer: [0.5] });
  F.extrude(arch(5.73, 0.96, 10.28, 1.06, lod ? 6 : 12), 0, 0.05, weiss, { caps: 'f', bottom: true });
  for (const s of [-1, 1]) for (const [y, h] of lod ? [[10.38, 0.76]] : [[10.38, 0.36], [10.8, 0.34]]) b.G.rect(5.73 + s * 0.2, y, 0.064, 0.32, h, FARBE.glas, { licht: b.brennt(5, 10) });
  if (!lod) for (const [x, y] of [[4.33, 10.62], [7.15, 10.56], [3.76, 8.02], [7.71, 7.98]]) fenster(b, x, y, 0.3, 0.44, { ...o, quer: [] });
  ladenfront(b);
  // Bretter an den Dachkanten
  for (const s of [-1, 1]) F.extrude(outward([[m + s * halb, unten - 0.02], [m, spitze - 0.03], [m, spitze - 0.36], [m + s * (halb - 0.26), unten - 0.02]]), 0, 0.16, balken, { caps: 'fb', bottom: true });
  b.dach(() => {
    for (const s of [-1, 1]) {
      const p = [[m + s * halb, unten, 0.2], [m + s * halb, unten, -tief - 0.1], [m, spitze, -tief - 0.1], [m, spitze, 0.2]];
      F.quad(...(s > 0 ? p : p.reverse()), braun);
    }
    if (!lod) F.box(m, spitze - 0.08, -tief / 2, 0.26, 0.16, tief, mix(braun, FARBE.first, 0.4));
  });
  for (const s of [-1, 1]) F.box(m + s * (halb + 0.02), unten - 0.12, -tief / 2, 0.15, 0.15, tief - 0.1, blech, { bottom: true });
  F.box(m + 0.9, spitze - 2.4, -7.4, 0.8, 3.2, 0.8, kamin);
  // Die rechte Seite: vorn sieben Meter Fachwerk über einem Sockel aus Stein, dahinter glatter Putz mit kleinen Fenstern
  b.at(w - 0.01, 0, 0, Math.PI / 2, () => {
    const l = 7.3;
    F.box(l / 2 + 0.03, 0, 0.06, l + 0.1, 1.05, 0.16, steinhell, { skip: 'kb' });
    F.rect(l / 2, 1.04, 0.012, l - 0.04, 5.5, balken);
    zeile(b, 0.026, [4.9, 6.06], [[0.2, 0.75], [0.95, 2.3], [2.5, 3.75], [3.95, 5.1], [5.3, 7.05]], flaeche);
    zeile(b, 0.026, [3.9, 4.65], [[0.2, 2.4], [2.62, 3.95], [4.15, 7.05]], flaeche);
    if (!lod) zeile(b, 0.026, [3.36, 3.56], [[0.3, 1.35], [1.75, 2.1], [2.45, 2.75], [3.15, 4.05], [4.45, 4.75], [5.05, 5.4], [5.75, 6.15], [6.4, 6.75]], flaeche);
    zeile(b, 0.026, [1.8, 2.96], [[0.16, 1.06], [1.24, 2.34], [2.56, 3.58], [3.78, 5], [5.18, 5.68], [5.82, 7.05]], flaeche);
    zeile(b, 0.026, [1.06, 1.56], [[0.16, 1.06], [1.24, 2.34], [2.56, 3.58], [3.78, 5], [5.18, 5.68], [5.82, 7.05]], flaeche);
    const kreuz = (x0, x1, y0, y1) => { schraeg(b, [x0, y0], [x1, y1], 0.15, 0.039, balken); schraeg(b, [x1, y0], [x0, y1], 0.15, 0.052, balken); };
    kreuz(2.6, 3.65, 4.9, 6.06);
    kreuz(5.45, 6.6, 4.9, 6.06);
    kreuz(1.3, 2.2, 3.9, 4.65);
    kreuz(2.75, 3.82, 3.9, 4.65);
    kreuz(4.35, 5.4, 3.9, 4.65);
    schraeg(b, [0.25, 4.65], [0.85, 3.9], 0.15, 0.039, balken);
    schraeg(b, [6, 3.9], [6.75, 4.65], 0.15, 0.039, balken);
    schraeg(b, [0.2, 1.95], [0.75, 2.96], 0.16, 0.039, balken);
    for (const x of [9.4, 12.6]) for (const y of [1.9, 4.75]) fenster(b, x, y, 0.8, 1.25, { rahmen: weiss });
  });
}

export const marktHilpoltstein = quader(bauwerk(41.4, 18.2, 25, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  const x0 = -22.95;
  b.at(x0, 0, 0, 0, () => rathaus(b));
  b.at(x0 + W + 4, 0, -3.4, 0, () => rosahaus(b));
  b.at(x0 + W + 4 + ROSA.w - 0.02, 0, -3.9, 0, () => einfahrt(b, 3.9));
  b.at(x0 + W + 4 + ROSA.w + 3.85, 0, -4, 0, () => fachwerkhaus(b));
})), FARBE.stein, FARBE.steinhell);

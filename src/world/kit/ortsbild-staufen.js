// Staufen im Breisgau, der Marktplatz am Fahnenträger: das weiße Rathaus mit den Staffelgiebeln, dem Uhrtürmchen, dem Volutengiebel und den
// gemalten Wappen, links davon das gelbe und das graue Haus unter ihrem gemeinsamen Dach.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Vorderwände stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { rundum } from './ortsbild-kirchen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flach, leiste } from './ortsbild-landsberg.js';

const FARBE = {
  weiss: mix(FASSADE.frost, FASSADE.zink, 0.12), sand: mix(mix(STEIN.rotsand, STEIN.tuff, 0.35), HOLZ.laerche, 0.12), sockel: mix(STEIN.rotsand, FASSADE.dunkelrot, 0.35), band: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.42),
  holz: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.66), glas: mix(P.glass, P.glassDark, 0.62), blei: mix(FASSADE.schiefer, P.ink, 0.3), tief: mix(DUNKEL, HOLZ.schwarz, 0.3), gold: P.gold, goldmatt: mix(P.gold, LACK.ocker, 0.4),
  dach: mix(mix(DECKE.braun, DECKE.dunkelrot, 0.38), HOLZ.schwarz, 0.44), first: mix(DECKE.dunkelrot, DECKE.braun, 0.5), ziegel: mix(DECKE.dunkelrot, HOLZ.schwarz, 0.25), traufe: mix(HOLZ.schwarz, DECKE.braun, 0.25), gesims: mix(FASSADE.anthrazit, FASSADE.schiefer, 0.4), hell: mix(FASSADE.kiesel, FASSADE.zink, 0.3),
  turm: mix(HOLZ.schwarz, DECKE.braun, 0.38), turmleiste: mix(FASSADE.schiefer, HOLZ.schwarz, 0.4), lamelle: mix(HOLZ.stamm, HOLZ.honig, 0.4), uhr: mix(P.petrol, P.ink, 0.35), kupfer: mix(DECKE.kupfer, FASSADE.frost, 0.16), knauf: mix(DECKE.kupfer, DECKE.blechgruen, 0.5), eisen: mix(P.darkMetal, P.ink, 0.5),
  erker: mix(STEIN.rotsand, HOLZ.laerche, 0.18), erkerdunkel: mix(STEIN.rotsand, HOLZ.ochsenblut, 0.45),
  gelb: mix(PUTZ.bunt[0], PUTZ.ocker[0], 0.3), braun: mix(HOLZ.laerche, HOLZ.ochsenblut, 0.35), laden: mix(HOLZ.ochsenblut, HOLZ.schwarz, 0.22), markise: mix(LACK.sonne, LACK.ocker, 0.45), fenster: mix(FASSADE.weiss, FASSADE.frost, 0.5),
  grau: mix(mix(FASSADE.zink, FASSADE.muschel, 0.45), FASSADE.weiss, 0.12), graurahmen: mix(FASSADE.anthrazit, FASSADE.schiefer, 0.6), gruen: mix(LACK.tanne, P.ink, 0.3), laub: LACK.oliv,
  altdach: mix(mix(DECKE.braun, DECKE.holzschindel, 0.45), DECKE.pech, 0.5), gaubendach: mix(DECKE.holzschindel, LACK.oliv, 0.3), kamin: mix(DECKE.dunkelrot, DECKE.braun, 0.4), licht: mix(FASSADE.frost, P.glass, 0.35),
  rot: mix(LACK.weinrot, HOLZ.ochsenblut, 0.25), blau: mix(LACK.kornblume, P.petrol, 0.4), wappengelb: LACK.sonne, schwarz: mix(HOLZ.schwarz, P.ink, 0.6), silber: mix(FASSADE.weiss, FASSADE.frost, 0.7), wappenband: mix(FASSADE.zink, FASSADE.anthrazit, 0.25),
};
const NUR = { caps: 'f', sides: false };

// ---- Maße -------------------------------------------------------------------------------------------------------------------------------
const TIEF = 16.8;
const MITTE = -8.3; // dort liegen die Firste
const VORN = 0.6; // Überstand der Dächer
const RATHAUS = { x: -1.15, w: 19.4, traufe: 15.4, first: 26.4 };
const HAEUSER = { links: -19.7, grenze: -10.65, traufe: 11.9, first: 23.3 };
const steil = ({ traufe, first }) => (first - traufe) / (VORN - MITTE);
/** So weit hinten liegt die vordere Dachfläche auf der Höhe y. */
const dachZ = (m, y) => VORN - (y - m.traufe) / steil(m);

// ---- Fenster ----------------------------------------------------------------------------------------------------------------------------
/** Ein Flügel mit Oberlicht und Bleiglas: x Mitte, y unten. */
function bleiglas(b, x, y, w, h, vor = 0.05) {
  const { F, G, lod } = b;
  const { holz, glas, blei } = FARBE;
  F.rect(x, y, vor + 0.012, w, h, holz);
  const an = b.brennt(x, y);
  const oben = h * 0.31;
  if (lod) { G.rect(x, y + 0.08, vor + 0.03, w - 0.15, h - 0.16, glas, { licht: an }); return; }
  for (const [y0, hh] of [[y + 0.08, h - oben - 0.13], [y + h - oben + 0.05, oben - 0.12]]) {
    G.rect(x, y0, vor + 0.026, w - 0.15, hh, glas, { licht: an });
    const n = Math.round(hh / 0.34);
    for (let i = 1; i < n; i++) F.rect(x, y0 + (hh * i) / n - 0.012, vor + 0.04, w - 0.15, 0.024, blei);
    F.rect(x, y0, vor + 0.04, 0.024, hh, blei);
  }
}
/**
 * Fenster in Dreiergruppen, das mittlere höher, in einem gestuften Rahmen aus rotem Stein. xs: Mitten, y unten, [l, r] Rand des Rahmens,
 * [kurz, lang] Höhen der Fenster.
 */
function staffelfenster(b, xs, y, [l, r], [kurz, lang]) {
  const { F } = b;
  const q = 0.6;
  const rand = [[l, y - 0.02], [l, y + kurz + 0.2]];
  for (let i = 1; i < xs.length; i += 3) rand.push([xs[i] - q, y + kurz + 0.2], [xs[i] - q, y + lang + 0.24], [xs[i] + q, y + lang + 0.24], [xs[i] + q, y + kurz + 0.2]);
  rand.push([r, y + kurz + 0.2], [r, y - 0.02]);
  F.extrude(outward(rand), 0, 0.05, FARBE.sand, { caps: 'f' });
  for (const [i, x] of xs.entries()) bleiglas(b, x, y, 0.76, i % 3 === 1 ? lang : kurz);
}
/** Bogen aus rotem Stein, außen w breit und h hoch, die Öffnung ist iw breit und ih hoch und fängt bei y an. */
function bogen(b, x, [w, h], [iw, ih], y, farbe) {
  const { F, lod } = b;
  const n = lod ? 7 : 14;
  F.extrude(arch(x, w, y ? y - 0.24 : 0, y ? h - y + 0.24 : h, n), 0, 0.07, FARBE.sand, { caps: 'f', bottom: !!y, holes: [arch(x, iw, y || 0.01, ih - (y || 0.01), n)] });
  F.extrude(arch(x, iw, y || 0.01, ih - (y || 0.01), n), 0.01, 0.022, farbe, NUR);
}
/** Fenster mit Rahmen und zwei Flügeln, l und r: Mitten der Läden daneben (oder null). o: { rahmen, holz, laden, breit } */
function wohnfenster(b, x, y, [w, h], laeden, o) {
  const { F, G, lod } = b;
  const { rahmen, holz, laden, breit = 0.64 } = o;
  F.box(x, y - 0.18, 0.035, w + 0.38, h + 0.36, 0.09, rahmen, { skip: 'k', bottom: true });
  F.rect(x, y, 0.094, w, h, holz);
  const an = b.brennt(x, y);
  for (const s of [-1, 1]) {
    G.rect(x + (s * w) / 4, y + 0.07, 0.108, w / 2 - 0.12, h - 0.14, FARBE.glas, { licht: an });
    if (!lod) for (const t of [0.36, 0.68]) F.rect(x + (s * w) / 4, y + h * t, 0.122, w / 2 - 0.12, 0.03, holz);
  }
  for (const [m, q] of laeden) {
    const lb = q ?? breit;
    F.box(m, y - 0.1, 0.05, lb, h + 0.2, 0.08, laden, { skip: 'k', bottom: true });
    if (!lod) for (let i = 1; i < 6; i++) F.rect(m, y - 0.1 + ((h + 0.2) * i) / 6, 0.103, lb - 0.14, 0.05, mix(laden, FARBE.schwarz, 0.35));
  }
}

// ---- Die gemalten Wappen ----------------------------------------------------------------------------------------------------------------
const SCHILD = [[-0.35, 0.8], [-0.35, 0.34], [-0.25, 0.12], [0, 0], [0.25, 0.12], [0.35, 0.34], [0.35, 0.8]];
const ADLER = [[0, 0.62], [0.06, 0.52], [0.24, 0.58], [0.26, 0.32], [0.1, 0.36], [0.12, 0.16], [0, 0.22], [-0.12, 0.16], [-0.1, 0.36], [-0.26, 0.32], [-0.24, 0.58], [-0.06, 0.52]];
const HIRSCH = [[-0.24, 0.2], [-0.14, 0.24], [-0.1, 0.36], [0.06, 0.38], [0.14, 0.2], [0.2, 0.22], [0.14, 0.44], [0.24, 0.6], [0.16, 0.66], [0.02, 0.52], [-0.16, 0.5], [-0.26, 0.4]];
const LOEWE = [[-0.16, 0], [-0.02, 0.02], [0.1, 0.24], [0.26, 0.2], [0.2, 0.4], [0.06, 0.44], [0.16, 0.62], [0.02, 0.76], [-0.16, 0.66], [-0.12, 0.44], [-0.24, 0.3], [-0.1, 0.24]];
const klein = (pts, m) => pts.map(([x, y]) => [x * m, y * m]);
/** Drei goldene Kelche, zwei oben, einer unten. */
function kelche(b, x, y, z) {
  for (const [q, u] of [[-0.16, 0.44], [0.16, 0.44], [0, 0.1]]) flach(b, [[-0.09, 0], [0.09, 0], [0.03, 0.06], [0.03, 0.12], [0.1, 0.26], [-0.1, 0.26], [-0.03, 0.12], [-0.03, 0.06]], x + q, y + u, z, FARBE.gold);
}
const MOTIV = {
  traube: (b, x, y) => { for (const [q, u] of [[-0.1, 0.44], [0.1, 0.44], [0, 0.42], [-0.05, 0.3], [0.05, 0.3], [0, 0.18]]) flach(b, circle(0.085, 6), x + q, y + u, 0.044, FARBE.blau); flach(b, [[-0.2, 0.54], [0.2, 0.54], [0, 0.72]], x, y, 0.045, FARBE.laub); },
  kelche: (b, x, y) => kelche(b, x, y, 0.044),
  hirsch: (b, x, y) => flach(b, HIRSCH, x, y, 0.044, FARBE.gold),
  adler: (b, x, y) => flach(b, klein(ADLER, 1.1), x, y, 0.044, FARBE.schwarz),
  adlerblau: (b, x, y) => { flach(b, klein(SCHILD, 0.74), x, y + 0.11, 0.044, FARBE.silber); flach(b, klein(ADLER, 0.86), x, y + 0.08, 0.057, FARBE.goldmatt); },
  balken: (b, x, y) => b.F.rect(x, y + 0.32, 0.044, 0.7, 0.22, FARBE.silber),
  kreuz: (b, x, y) => { flach(b, klein(SCHILD, 0.76), x, y + 0.1, 0.044, FARBE.silber); for (const s of [-1, 1]) flach(b, [[s * -0.25, 0.62], [s * -0.17, 0.7], [s * 0.2, 0.28], [s * 0.13, 0.2]], x, y, 0.057, FARBE.rot); },
  schraeg: (b, x, y) => flach(b, [[-0.35, 0.8], [-0.35, 0.58], [0.2, 0.09], [0.3, 0.22], [-0.13, 0.8]], x, y, 0.044, FARBE.rot),
  loewen: (b, x, y) => { for (const u of [0.58, 0.38, 0.18]) flach(b, [[-0.2, 0], [0.2, 0], [0.24, 0.13], [-0.2, 0.12]], x, y + u, 0.044, FARBE.schwarz); },
  geteilt: (b, x, y) => { flach(b, [[0, 0], [0.25, 0.12], [0.35, 0.34], [0.35, 0.8], [-0.06, 0.8]], x, y, 0.044, FARBE.wappengelb); flach(b, circle(0.19, 8), x, y + 0.46, 0.057, FARBE.silber); flach(b, klein(ADLER, 0.62), x, y + 0.22, 0.07, FARBE.schwarz); },
};
/** Ein Wappen an der Mauer: x Mitte, y Spitze unten; feld: Farbe, darüber das Spruchband. */
function wappen(b, x, y, feld, motiv, halter) {
  const { F, lod } = b;
  flach(b, klein(SCHILD, 1.1), x, y - 0.04, 0.018, FARBE.schwarz);
  flach(b, SCHILD, x, y, 0.031, feld);
  if (lod) return;
  MOTIV[motiv](b, x, y);
  F.rect(x, y + 0.87, 0.018, 0.88, 0.22, FARBE.gesims);
  F.rect(x, y + 0.89, 0.031, 0.84, 0.18, FARBE.silber);
  for (const s of [-1, 1]) F.rect(x + s * 0.58, y + 0.83, 0.017, 0.27, 0.19, FARBE.wappenband);
  F.rect(x, y + 0.95, 0.044, 0.6, 0.06, FARBE.blei);
  if (halter) for (const s of [-1, 1]) flach(b, LOEWE.map(([p, q]) => [s * p, q]), x + s * 0.66, y + 0.04, 0.018, halter);
}
// [Mitte, Spitze unten, Farbe, Bild, Schildhalter]
const WAPPEN = [
  [5.08, 9.58, 'silber', 'traube'], [6.68, 9.58, 'rot', 'kelche', 'goldmatt'], [8.28, 9.58, 'rot', 'hirsch'], [12.64, 8.3, 'wappengelb', 'loewen', 'hell'], [18.22, 8.36, 'rot', 'geteilt'],
  [2.89, 4.92, 'wappengelb', 'adler'], [5, 4.92, 'wappengelb', 'adler'], [7.09, 4.92, 'rot', 'kelche'], [9.22, 4.94, 'blau', 'adlerblau'], [11.31, 4.94, 'rot', 'balken'], [13.46, 4.95, 'blau', 'kreuz'], [15.57, 4.95, 'blau', 'hirsch'], [17.68, 4.96, 'wappengelb', 'schraeg'],
];

// ---- Das Rathaus ------------------------------------------------------------------------------------------------------------------------
/** Tür mit halbrundem Oberlicht in einem hohen Bogen. */
function bogentuer(b, x) {
  const { F, lod } = b;
  const { sand, tief, blei, gold, sockel } = FARBE;
  const n = lod ? 6 : 12;
  F.extrude(arch(x, 2.18, 0, 4.54, n), 0, 0.07, sand, { caps: 'f' });
  F.box(x, 0.02, 0.045, 1.6, 2.8, 0.09, tief, { skip: 'kb' });
  // das Oberlicht über dem Balken
  F.extrude(arch(x, 1.62, 3.34, 0.94, n), 0.07, 0.084, blei, NUR);
  if (lod) return;
  F.extrude(arch(x, 1.44, 3.42, 0.78, n), 0.084, 0.097, tief, NUR);
  for (const q of [-0.45, -0.15, 0.15, 0.45]) F.rect(x + q, 3.43, 0.108, 0.03, 0.55, blei);
  F.box(x, 2.84, 0.06, 1.86, 0.12, 0.14, sockel, { skip: 'k', bottom: true });
  // die Ecken der Türöffnung sind schräg, darunter sitzt je eine goldene Spitze
  for (const s of [-1, 1]) { flach(b, [[0, 0], [0.34, 0], [0.34, -0.42]].map(([p, q]) => [s * p, q]), x + s * 0.47, 2.82, 0.104, sand); flach(b, [[-0.05, 0], [0.05, 0], [0, 0.22]], x + s * 0.94, 1.74, 0.084, gold); }
}
function rathausfront(b) {
  const { F, G, lod } = b;
  const { weiss, sand, sockel, band, holz, tief, glas, eisen } = FARBE;
  const { w } = RATHAUS;
  F.box(1.1 + (w - 1.1) / 2, 0, -0.03, w - 1.1, 14.62, 0.06, weiss, { skip: 'tbk' });
  for (const [l, r] of [[0, 1.41], [3.59, 4.14], [8.16, 8.99], [11.17, w]]) F.box((l + r) / 2, 0, 0, r - l, 0.95, 0.16, sockel, { skip: 'kb' });
  for (const y of [6.28, 10.87]) leiste(b, 1.05 + (w - 0.98) / 2, y, w - 0.98, 0.2, 0.12, band);
  staffelfenster(b, [2.64, 3.63, 4.63, 5.79, 6.78, 7.76, 8.94, 9.92, 10.93], 11.09, [2.05, 11.54], [1.98, 2.25]);
  staffelfenster(b, [14.1, 15.27, 16.27], 11.09, [13.58, 16.86], [1.98, 2.25]);
  staffelfenster(b, [2.48, 3.49, 4.47, 5.67, 6.66, 7.65, 8.85, 9.83, 10.86], 6.5, [1.88, 11.46], [2, 2.35]);
  staffelfenster(b, [14.36, 15.36, 16.35], 6.5, [13.8, 16.92], [2, 2.35]);
  for (const [x, y, feld, bild, halter] of WAPPEN) wappen(b, x, y, FARBE[feld], bild, halter && FARBE[halter]);
  // das große Tor: hinter dem Bogen eine Wand aus Glas
  bogen(b, 6.15, [4.02, 4.76], [3.3, 4.31], 0, tief);
  G.rect(6.15, 0.3, 0.034, 1.36, 2.5, mix(glas, tief, 0.5), { licht: b.brennt(6, 1) });
  for (const x of [5.1, 7.2]) G.rect(x, 0.3, 0.034, 0.62, 2.5, mix(glas, tief, 0.5), { licht: b.brennt(x, 1) });
  if (!lod) for (const x of [5.44, 6.86]) F.rect(x, 0.05, 0.047, 0.07, 3.9, holz);
  if (!lod) F.rect(6.15, 2.82, 0.047, 3.16, 0.1, holz);
  bogentuer(b, 2.5);
  bogentuer(b, 10.08);
  // das hohe Fenster rechts
  bogen(b, 15.24, [2.44, 4.54], [1.81, 4.3], 1.56, holz);
  for (const s of [-1, 1]) G.rect(15.24 + s * 0.43, 1.68, 0.036, 0.74, 1.6, glas, { licht: b.brennt(15, 1) });
  G.extrude(arch(15.24, 1.58, 3.38, 0.8, lod ? 5 : 10), 0.024, 0.036, glas, { ...NUR, licht: b.brennt(15, 3) });
  if (lod) return;
  for (const s of [-1, 1]) for (const y of [2.08, 2.48, 2.88]) F.rect(15.24 + s * 0.43, y, 0.049, 0.74, 0.024, FARBE.blei);
  F.box(11.9, 2.18, 0.03, 1, 0.6, 0.08, sand, { skip: 'k', bottom: true });
  flach(b, circle(0.13, 8), 11.92, 2.4, 0.084, eisen);
  F.rod([0.3, 0.9, 0.02], [0.3, 14.8, 0.02], 0.07, FARBE.traufe, { seg: 6 });
}
const GIEBEL = 15.33; // Mitte des Volutengiebels
// Umriss von unten nach oben: [halbe Breite, Höhe]
const VOLUTE = [[4.07, 14.6], [4.05, 14.75], [3.99, 15.22], [3.81, 15.73], [3.49, 16.16], [3.06, 16.5], [2.69, 16.61], [2.69, 17.2], [2.6, 17.33], [2.19, 17.61], [1.79, 18.1], [1.52, 18.7], [1.4, 19.34], [1.44, 19.56], [1.29, 19.99], [0.95, 20.36], [0.56, 20.56], [0.27, 20.62], [0.27, 21.06]];
/** Der geschweifte Giebel mit Rändern aus rotem Stein und goldener Linie, oben die goldene Muschel. */
function volutengiebel(b) {
  const { F, lod } = b;
  const { weiss, sand, band, gold, holz, traufe } = FARBE;
  b.at(GIEBEL, 0, 0, 0, () => {
    F.extrude(outward([...VOLUTE, ...VOLUTE.map(([x, y]) => [-x, y]).reverse()]), -0.36, 0, weiss, { caps: 'fb' });
    // der Rand folgt der Kante: innen 0,24 m breit, davor die goldene Linie
    const innen = VOLUTE.map(([x, y], i) => {
      const [p, q] = [VOLUTE[Math.max(i - 1, 0)], VOLUTE[Math.min(i + 1, VOLUTE.length - 1)]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [(q[1] - p[1]) / l, (p[0] - q[0]) / l].map((n, k) => [x, y][k] - n * 0.24);
    });
    for (let i = 1; i < VOLUTE.length - 1; i++) for (const s of [-1, 1]) {
      const teil = (u, v, z, farbe) => {
        const punkt = (j, t) => [s * (VOLUTE[j][0] + (innen[j][0] - VOLUTE[j][0]) * t), VOLUTE[j][1] + (innen[j][1] - VOLUTE[j][1]) * t, z];
        const q = [punkt(i, u), punkt(i + 1, u), punkt(i + 1, v), punkt(i, v)];
        F.quad(...(s > 0 ? q : q.reverse()), farbe);
      };
      teil(0, 1, 0.014, sand);
      if (!lod) teil(0.12, 0.4, 0.027, gold);
    }
    for (const [y, h, halb, vor] of [[14.54, 0.18, 4.16, 0.2], [17.1, 0.18, 3.08, 0.18], [19.36, 0.18, 1.74, 0.16], [21.04, 0.2, 0.56, 0.16]]) {
      F.box(0, y, vor / 2 - 0.02, 2 * halb, h, vor + 0.04, band, { bottom: true });
      if (!lod) F.rect(0, y + h * 0.36, vor + 0.012, 2 * halb, h * 0.34, gold);
    }
    F.box(0, 21.22, -0.12, 0.72, 0.62, 0.44, traufe);
    F.ball(0, 21.62, 0.06, 0.32, gold, { ws: lod ? 7 : 11, hs: lod ? 5 : 8 });
    // das kleine Fenster oben, das Kreuzfenster darunter
    F.box(0, 17.86, 0.03, 0.92, 1.16, 0.08, sand, { skip: 'k', bottom: true });
    F.rect(0, 18.04, 0.074, 0.58, 0.84, holz);
    b.G.rect(0, 18.12, 0.088, 0.42, 0.66, FARBE.glas, { licht: b.brennt(3, 9) });
    F.box(0, 14.72, 0.03, 2.1, 2.04, 0.08, sand, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) for (const [y, h] of [[14.8, 1], [15.92, 0.64]]) { F.rect(s * 0.46, y, 0.074, 0.78, h, holz); b.G.rect(s * 0.46, y + 0.07, 0.088, 0.64, h - 0.14, FARBE.glas, { licht: b.brennt(s, y) }); }
  });
}
/** Ein Staffelgiebel, von vorn schaut man auf seine Schmalseite: x linke Kante. Auf jeder Stufe liegen schräge Ziegel. */
function staffelgiebel(b, x) {
  const { F, lod } = b;
  const { weiss, ziegel } = FARBE;
  const [n, breit, z0] = [12, 0.76, 0.12];
  const s = (-MITTE - z0) / n;
  const hoch = i => 17.7 + 0.9 * i;
  b.at(x + breit / 2, 0, 0, Math.PI / 2, () => {
    const vorn = Array.from({ length: n }, (_, i) => [[z0 + s * i, hoch(i)], [z0 + s * (i + 1), hoch(i)]]).flat();
    const hinten = vorn.map(([p, y]) => [-2 * MITTE - p, y]).reverse();
    F.extrude(outward([[z0, 15.1], ...vorn, ...hinten.slice(1), [-2 * MITTE - z0, 15.1]]), -breit / 2, breit / 2, weiss, { caps: 'fb' });
    b.dach(() => {
      for (let i = 0; i < n; i++) {
        const a = z0 + s * i;
        F.extrude(outward([[a - 0.12, hoch(i) - 0.02], [a + s - 0.02, hoch(i) - 0.02], [a + s - 0.02, hoch(i) + 0.36], [a - 0.12, hoch(i) + 0.08]]), -breit / 2 - 0.09, breit / 2 + 0.09, ziegel, { caps: 'fb' });
        if (!lod) F.box(-2 * MITTE - a - s / 2, hoch(i) - 0.02, 0, s, 0.12, breit + 0.16, ziegel, { bottom: true });
      }
    });
  });
}
/** Das Uhrtürmchen auf dem First: sechseckig, dunkles Holz, oben ein Helm aus Kupfer. */
function uhrturm(b, x) {
  const { F, lod } = b;
  const { turm, turmleiste, lamelle, uhr, gold, kupfer, knauf, eisen, tief } = FARBE;
  const sechs = r => ngon(6, r, 0);
  const wand = r => r * Math.cos(Math.PI / 6);
  b.at(x, 0, MITTE, 0, () => {
    loft(F, [[sechs(1.52), 23.4], [sechs(1.52), 27.6]], turm);
    loft(F, [[sechs(1.52), 27.5], [sechs(1.8), 27.62], [sechs(1.8), 27.92], [sechs(1.68), 28.06]], turmleiste);
    loft(F, [[sechs(1.68), 28], [sechs(1.68), 29.75]], turm);
    loft(F, [[sechs(1.68), 29.62], [sechs(1.86), 29.72], [sechs(1.86), 29.96], [sechs(1.7), 30.1]], turmleiste);
    loft(F, [[sechs(1.66), 30], [sechs(1.66), 32.1]], turm);
    loft(F, [[sechs(1.66), 31.9], [sechs(1.98), 32.14], [sechs(1.98), 32.62], [sechs(1.9), 32.66]], turm);
    rundum(b, 6, wand(1.66), () => {
      F.rect(0, 30.24, 0.014, 1.08, 1.6, tief);
      for (let i = 0; i < (lod ? 4 : 8); i++) F.rect(0, 30.3 + (i * 1.52) / (lod ? 4 : 8), 0.03, 0.96, lod ? 0.24 : 0.12, lamelle);
    });
    if (!lod) for (const [r, y0, y1] of [[1.52, 25.2, 27.5], [1.68, 28.1, 29.6]]) rundum(b, 6, wand(r), () => { for (const q of [-0.5, 0.5]) F.rect(q, y0, 0.014, 0.05, y1 - y0, turmleiste); });
    b.at(0, 0, wand(1.52), 0, () => { F.box(0, 26.15, 0.02, 0.56, 1.14, 0.06, turmleiste, { skip: 'k', bottom: true }); F.rect(0, 26.24, 0.062, 0.36, 0.94, tief); });
    // die Uhr: blau, mit goldenen Strichen
    b.at(0, 28.9, wand(1.68) + 0.02, 0, () => {
      F.extrude(circle(0.88, lod ? 12 : 24), -0.02, 0.1, gold, { caps: 'f' });
      F.extrude(circle(0.82, lod ? 12 : 24), 0.1, 0.112, uhr, NUR);
      for (let i = 0; i < (lod ? 0 : 12); i++) {
        const w = (i * Math.PI) / 6;
        const [c, s] = [Math.cos(w), Math.sin(w)];
        flach(b, [[-0.045, 0.54], [0.045, 0.54], [0.045, 0.76], [-0.045, 0.76]].map(([p, q]) => [p * c + q * s, q * c - p * s]), 0, 0, 0.126, gold);
      }
      F.quad([-0.07, 0.04, 0.142], [0.03, -0.1, 0.142], [0.48, -0.36, 0.142], [0.5, -0.31, 0.142], gold);
      F.quad([-0.03, 0.06, 0.155], [-0.05, -0.04, 0.155], [0.36, -0.12, 0.155], [0.38, -0.04, 0.155], gold);
    });
    b.dach(() => {
      loft(F, [[sechs(2), 32.58], [sechs(2.08), 32.6], [sechs(1.5), 33.02], [sechs(1.02), 33.62], [sechs(0.14), 36.95]], kupfer);
      loft(F, [[sechs(0.12), 36.86], [sechs(0.26), 36.92], [sechs(0.26), 37.04], [sechs(0.1), 37.14]], knauf);
      F.ball(0, 37.75, 0, 0.27, knauf, { ws: lod ? 6 : 9, hs: lod ? 4 : 7 });
    });
    F.rod([0, 37, 0], [0, 39.1, 0], 0.045, eisen, { seg: 5 });
    if (!lod) F.box(-0.22, 38.5, 0, 0.4, 0.3, 0.03, knauf, { bottom: true });
  });
}
function rathausdach(b) {
  const { F, G, lod } = b;
  const { dach, first, traufe, gesims, hell, holz } = FARBE;
  const [l, r] = [0.72, 10.94];
  const { traufe: t, first: f } = RATHAUS;
  const m = (l + r) / 2;
  b.dach(() => {
    F.quad([l, t, VORN], [r, t, VORN], [r, f, MITTE], [l, f, MITTE], dach);
    F.quad([r, t, -TIEF - 0.2], [l, t, -TIEF - 0.2], [l, f, MITTE], [r, f, MITTE], dach);
    if (!lod) F.box(m, f - 0.06, MITTE, r - l, 0.14, 0.3, first);
  });
  // die Traufe: dunkles Gesims, heller Streifen, Rinne
  F.box(5.6, 14.56, 0.08, 11.1, 0.3, 0.22, gesims, { bottom: true });
  F.box(5.6, 14.86, 0.16, 11.1, 0.2, 0.34, hell, { bottom: true });
  F.box(5.6, 15.06, 0.29, 11.24, 0.34, 0.66, traufe, { bottom: true });
  // die kleine Schleppgaube mit ihrem breiten Dach
  const y = 16.5;
  const z = dachZ(RATHAUS, y);
  F.box(5.9, y - 0.1, z - 0.55, 1.7, 0.72, 1.3, holz, { skip: 'kb' });
  G.rect(5.9, y + 0.12, z + 0.114, 1.3, 0.4, FARBE.glas, { licht: false });
  gaubendach(b, 5.9, 2.3, [z + 0.4, y + 0.66], [dachZ(RATHAUS, y + 2.1) - 0.06, y + 2.12], dach);
}
/** Flaches Dach einer Schleppgaube: von vorn [z, y] nach hinten [z, y], w breit. */
function gaubendach(b, x, w, [z0, y0], [z1, y1], farbe) {
  const { F } = b;
  const q = w / 2;
  b.dach(() => F.quad([x - q, y0, z0], [x + q, y0, z0], [x + q, y1, z1], [x - q, y1, z1], farbe));
  F.quad([x - q, y0 - 0.1, z0], [x - q, y1 - 0.1, z1], [x + q, y1 - 0.1, z1], [x + q, y0 - 0.1, z0], farbe);
  F.quad([x - q, y0 - 0.1, z0], [x + q, y0 - 0.1, z0], [x + q, y0, z0], [x - q, y0, z0], FARBE.traufe);
  F.quad([x + q, y0 - 0.1, z0], [x + q, y1 - 0.1, z1], [x + q, y1, z1], [x + q, y0, z0], farbe);
  F.quad([x - q, y1 - 0.1, z1], [x - q, y0 - 0.1, z0], [x - q, y0, z0], [x - q, y1, z1], farbe);
}
/** Das Dach hinter dem Volutengiebel: vorn und rechts abgewalmt, oben flach. */
function eckdach(b) {
  const { F } = b;
  const { dach, traufe } = FARBE;
  const [l, r, o] = [11.6, 19.3, 16];
  const [oben, hinten] = [19.7, -TIEF - 0.1];
  b.dach(() => {
    F.quad([l, 15.42, -0.3], [r, 15.42, -0.3], [o, oben, -3.6], [l, oben, -3.6], dach);
    F.quad([r, 15.42, -0.3], [r, 15.42, hinten], [o, oben, hinten], [o, oben, -3.6], dach);
    // unten läuft das Dach flach über die Traufe aus
    F.extrude(outward([[r - 0.1, 14.98], [r + 1, 14.98], [r + 1, 15.06], [r, 15.42], [r - 0.1, 15.42]]), hinten, -0.12, dach, { caps: 'fb' });
    F.quad([l, oben, -3.6], [o, oben, -3.6], [o, oben, hinten], [l, oben, hinten], traufe);
  });
  b.at(0, 0, hinten, Math.PI, () => F.extrude(outward([[-l, 15.2], [-r, 15.2], [-r, 15.42], [-o, oben], [-l, oben]]), -0.02, 0, FARBE.weiss, NUR));
}
/** Dunkle Traufe aus zwei Brettern an der rechten Seite: Mitte m, Länge l, unten bei y. */
function seitentraufe(b, m, l, y, vor) {
  const { F } = b;
  F.box(m, y, vor * 0.26 - 0.02, l, 0.3, vor * 0.52 + 0.04, FARBE.gesims, { bottom: true });
  F.box(m, y + 0.3, vor / 2 - 0.02, l + 0.02, 0.32, vor + 0.04, FARBE.traufe, { bottom: true });
}
const ERKER = { vorn: 5.3, breit: 3.3, tief: 1.3 };
/** Der Erker aus rotem Stein über zwei Stockwerke, in der Ebene der rechten Wand, x von vorn nach hinten. */
function erker(b) {
  const { F, G, lod } = b;
  const { erker: stein, erkerdunkel, holz, glas } = FARBE;
  const { breit: w, tief: t } = ERKER;
  b.at(ERKER.vorn + w / 2, 0, 0, 0, () => {
    // unten zwei Kragsteine, darauf der runde Bauch
    F.box(0, 3.55, t * 0.14, w * 0.5, 0.42, t * 0.28, stein, { skip: 'k', bottom: true });
    F.box(0, 3.95, t * 0.27, w * 0.74, 0.3, t * 0.54, stein, { skip: 'k', bottom: true });
    b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[0, 4.22], [-t * 0.66, 4.22], [-t * 0.86, 4.42], [-t * 0.96, 4.72], [-t, 5.1], [0, 5.1]]), -w / 2, w / 2, stein, { caps: 'fb' }));
    F.box(0, 5.08, t / 2, w, 9.5, t, stein, { skip: 'kbt' });
    for (const [y, h, vor] of [[5.02, 0.16, 0.1], [6.28, 0.22, 0.14], [10.02, 0.16, 0.1], [10.87, 0.22, 0.14]]) F.box(0, y, t / 2 + vor / 2 - 0.02, w + 2 * vor, h, t + vor, erkerdunkel, { skip: 'k', bottom: true });
    const licht = (x, z, y, br, h, um) => b.at(x, 0, z, um, () => {
      F.rect(0, y, 0.014, br, h, holz);
      for (const [y0, hh] of [[y + 0.07, h * 0.64], [y + h * 0.64 + 0.16, h * 0.36 - 0.24]]) G.rect(0, y0, 0.028, br - 0.16, hh, glas, { licht: b.brennt(x, y) });
      F.rect(0, y + h * 0.64 + 0.07, 0.03, br, 0.09, stein);
    });
    for (const [y, h] of [[6.62, 2.35], [11.24, 2.3]]) {
      for (const x of [-0.72, 0.72]) licht(x, t, y, 0.86, h, 0);
      licht(-w / 2, t / 2, y, 0.62, h, -Math.PI / 2);
      licht(w / 2, t / 2, y, 0.62, h, Math.PI / 2);
    }
    // Felder mit Schmuck unter den Fenstern
    if (!lod) for (const [x, z, um, br] of [[-0.72, t, 0, 1.1], [0.72, t, 0, 1.1], [-w / 2, t / 2, -Math.PI / 2, 0.95]]) b.at(x, 0, z, um, () => {
      F.rect(0, 5.34, 0.014, br, 0.78, erkerdunkel);
      F.rect(0, 5.4, 0.028, br - 0.12, 0.66, stein);
      flach(b, circle(0.2, 8), 0, 5.72, 0.042, erkerdunkel);
      for (const s of [-1, 1]) flach(b, circle(0.1, 6), s * 0.3, 5.74, 0.042, erkerdunkel);
    });
    // das flache Walmdach mit eigener Traufe
    F.box(0, 14.4, t / 2 + 0.2, w + 0.8, 0.3, t + 0.4, FARBE.gesims, { skip: 'k', bottom: true });
    F.box(0, 14.7, t / 2 + 0.4, w + 1.6, 0.32, t + 0.8, FARBE.traufe, { skip: 'k', bottom: true });
    b.dach(() => {
      const [q, z] = [w / 2 + 0.8, t + 0.8];
      F.quad([-q, 15.03, z], [q, 15.03, z], [q - 0.9, 15.4, 0.2], [-q + 0.9, 15.4, 0.2], FARBE.altdach);
      F.tri([-q, 15.03, 0.2], [-q, 15.03, z], [-q + 0.9, 15.4, 0.2], FARBE.altdach);
      F.tri([q, 15.03, z], [q, 15.03, 0.2], [q - 0.9, 15.4, 0.2], FARBE.altdach);
    });
  });
}
/** Die rechte Seite des Rathauses, x läuft von der vorderen Ecke nach hinten. */
function rechteSeite(b) {
  const { F, lod } = b;
  const { sockel, band, weiss, sand, holz, tief, traufe } = FARBE;
  const knick = 12.4;
  F.box(knick / 2, 0, 0, knick, 0.95, 0.16, sockel, { skip: 'k' });
  for (const y of [6.28, 10.87]) leiste(b, ERKER.vorn / 2 - 0.04, y, ERKER.vorn + 0.08, 0.2, 0.12, band);
  for (const y of [6.28, 10.87]) leiste(b, (ERKER.vorn + ERKER.breit + knick) / 2, y, knick - ERKER.vorn - ERKER.breit, 0.2, 0.12, band);
  staffelfenster(b, [1.65, 2.65, 3.65], 11.09, [1.13, 4.17], [1.98, 2.25]);
  staffelfenster(b, [1.65, 2.65, 3.65], 6.5, [1.13, 4.17], [2, 2.35]);
  bogen(b, 2.3, [2.44, 4.4], [1.81, 4.16], 0.98, holz);
  F.box(6.6, 0, 0.03, 1.9, 3.1, 0.09, sand, { skip: 'k' });
  F.rect(6.6, 0.02, 0.09, 1.4, 2.8, tief);
  bogen(b, 9.9, [2.3, 4.4], [1.7, 4.16], 0.98, holz);
  if (!lod) for (const x of [2.3, 9.9]) { F.rect(x, 1, 0.036, 0.09, 3.1, sand); F.rect(x, 2.9, 0.037, 1.7, 0.09, sand); }
  if (!lod) for (const x of [0.22, 11.9]) F.rod([x, 0.9, 0.08], [x, 14.4, 0.08], 0.07, traufe, { seg: 6 });
  seitentraufe(b, knick / 2 - 0.15, knick + 0.3, 14.4, 0.86);
  erker(b);
  // hinten steht das nächste Haus weiter vor
  F.box((knick + TIEF) / 2, 0, 0.7, TIEF - knick, 13.6, 1.5, weiss, { skip: 'kbt' });
  for (const y of [4.9, 9.4]) F.box((knick + TIEF) / 2, y, 0.76, TIEF - knick + 0.12, 0.24, 1.52, band, { skip: 'k', bottom: true });
  F.box((knick + TIEF) / 2, 13.5, 0.9, TIEF - knick + 0.5, 0.34, 1.9, traufe, { bottom: true });
  b.dach(() => {
    F.quad([knick - 0.25, 13.85, 1.85], [TIEF + 0.25, 13.85, 1.85], [TIEF + 0.25, 14.9, -0.05], [knick - 0.25, 14.9, -0.05], FARBE.altdach);
    F.tri([knick - 0.25, 13.85, -0.05], [knick - 0.25, 13.85, 1.85], [knick - 0.25, 14.9, -0.05], FARBE.altdach);
  });
}
function rathaus(b) {
  const { F } = b;
  const { w } = RATHAUS;
  F.box(w / 2, 0, -TIEF / 2 - 0.03, w, 15.3, TIEF - 0.06, FARBE.weiss, { skip: 'tb' });
  rathausfront(b);
  volutengiebel(b);
  rathausdach(b);
  staffelgiebel(b, 0);
  staffelgiebel(b, 10.9);
  uhrturm(b, 5.86);
  eckdach(b);
  b.at(w, 0, 0, Math.PI / 2, () => rechteSeite(b));
}

// ---- Die beiden Häuser links ------------------------------------------------------------------------------------------------------------
/** Breite Schleppgaube mit vier Fenstern: x Mitte, w Breite. */
function schleppgaube(b, x, w) {
  const { F, G, lod } = b;
  const { braun, licht, traufe, gaubendach: dach } = FARBE;
  const y = 12.9;
  const z = dachZ(HAEUSER, y);
  const oben = y + 1.32;
  F.box(x, y - 0.3, z - 1, w, 1.6, 2.1, traufe, { skip: 'kb' });
  const q = (w - 0.4) / 4;
  for (let i = 0; i < 4; i++) {
    const m = x - w / 2 + 0.2 + (i + 0.5) * q;
    F.rect(m, y + 0.1, z + 0.064, q - 0.06, 1.08, braun);
    G.rect(m, y + 0.18, z + 0.078, q - 0.24, 0.92, lod ? FARBE.glas : licht, { licht: b.brennt(m, y) });
  }
  const steigung = 0.42;
  const [z0, y0] = [z + 0.45, oben + 0.02];
  // dort trifft das flache Dach auf das große
  const z1 = (HAEUSER.traufe + steil(HAEUSER) * VORN - y0 - steigung * z0) / (steil(HAEUSER) - steigung);
  gaubendach(b, x, w + 0.5, [z0, y0], [z1 - 0.12, y0 + steigung * (z0 - z1 + 0.12)], dach);
}
function dachflaeche(b) {
  const { F, G, lod } = b;
  const { altdach, first, traufe, kamin, licht, eisen } = FARBE;
  const [l, r] = [HAEUSER.links, RATHAUS.x];
  const { traufe: t, first: f } = HAEUSER;
  const m = (l + r) / 2;
  b.dach(() => {
    F.quad([l - 0.2, t, VORN], [r, t, VORN], [r, f, MITTE], [l - 0.2, f, MITTE], altdach);
    F.quad([r, t, -TIEF - 0.2], [l - 0.2, t, -TIEF - 0.2], [l - 0.2, f, MITTE], [r, f, MITTE], altdach);
    if (!lod) F.box(m, f - 0.06, MITTE, r - l + 0.1, 0.14, 0.3, mix(altdach, first, 0.3));
  });
  schleppgaube(b, -5.9, 5);
  schleppgaube(b, -15.9, 4.9);
  const y = 17.4;
  const w = Math.atan(steil(HAEUSER));
  for (const x of [-18.3, -15.5, -12.4, -8.5, -3.9]) b.xf([x, y, dachZ(HAEUSER, y)], [w - Math.PI / 2, 0, 0], 1, () => {
    F.box(0, -0.6, 0, 1.34, 1.2, 0.18, traufe, { skip: 'k' });
    G.rect(0, -0.48, 0.105, 1.1, 0.96, licht, { licht: false });
  });
  F.box(-2.05, 21.4, MITTE + 0.5, 1.2, 2.9, 1, kamin);
  if (!lod) F.box(-2.05, 24.3, MITTE + 0.5, 1.3, 0.1, 1.1, eisen, { bottom: true });
}
function gelbesHaus(b) {
  const { F, G, lod } = b;
  const { gelb, braun, laden, markise, fenster, glas, tief, holz, traufe, graurahmen } = FARBE;
  const [l, r] = [HAEUSER.grenze, RATHAUS.x];
  const m = (l + r) / 2;
  F.box(m, 0, -TIEF / 2, r - l, 11.9, TIEF, gelb, { skip: 'tb' });
  const o = { rahmen: braun, holz: mix(braun, laden, 0.4), laden };
  for (const [y, h] of [[8.8, 1.68], [4.66, 1.7]]) {
    wohnfenster(b, -8.2, y, [1.14, h], [[-9.35], [-7.05]], o);
    wohnfenster(b, -4.97, y, [1.14, h], [[-6.12]], o);
    wohnfenster(b, -2.64, y, [1.14, h], [[-3.8], [-1.6, 0.58]], o);
  }
  F.box(m, 3.44, 0.09, r - l - 0.1, 0.16, 0.2, graurahmen, { skip: 'k', bottom: true });
  // Laden: Tür, zwei Schaufenster, Tafel
  F.box(-7.55, 0, 0.03, 1.6, 2.78, 0.09, tief, { skip: 'kb' });
  for (const s of [-1, 1]) G.rect(-7.55 + s * 0.38, 0.3, 0.09, 0.62, 2.2, mix(glas, tief, 0.4), { licht: b.brennt(s, 1) });
  for (const [x, w] of [[-5.4, 2.05], [-3.2, 1.95]]) { F.box(x, 0.9, 0.03, w, 1.94, 0.09, fenster, { skip: 'k', bottom: true }); G.rect(x, 1, 0.09, w - 0.2, 1.74, glas, { licht: b.brennt(x, 1) }); }
  F.box(-9.55, 0.95, 0.03, 1.3, 0.88, 0.09, holz, { skip: 'k', bottom: true });
  F.rect(-9.55, 1.03, 0.09, 1.14, 0.72, tief);
  // die gelbe Markise
  const [a, e] = [-10.45, -1.75];
  F.quad([a, 2.9, 0.95], [e, 2.9, 0.95], [e, 3.36, 0.1], [a, 3.36, 0.1], markise);
  F.quad([a, 3.34, 0.1], [e, 3.34, 0.1], [e, 2.88, 0.95], [a, 2.88, 0.95], mix(markise, traufe, 0.25));
  const n = lod ? 1 : 16;
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [a + ((e - a) * i) / n, a + ((e - a) * (i + 1)) / n];
    F.extrude(outward([[x0, 2.92], [x1, 2.92], [x1, 2.74], [(x0 + x1) / 2, 2.64], [x0, 2.74]]), 0.94, 0.955, markise, { caps: 'fb', sides: false });
  }
  // die braune Traufe, zwei Laternen, das Fallrohr an der Grenze
  F.box(m, 11.36, 0.09, r - l - 0.06, 0.26, 0.2, laden, { skip: 'k', bottom: true });
  F.box(m, 11.62, 0.29, r - l - 0.06, 0.3, 0.64, mix(laden, traufe, 0.5), { bottom: true });
  if (lod) return;
  for (const x of [-10.15, -2.2]) { F.box(x, 4, 0.3, 0.24, 0.4, 0.24, tief, { bottom: true }); F.box(x, 4.32, 0.14, 0.05, 0.05, 0.3, tief, { bottom: true }); }
  F.rod([l + 0.02, 0, 0.1], [l + 0.02, 11.4, 0.1], 0.07, traufe, { seg: 6 });
}
function grauesHaus(b) {
  const { F, G } = b;
  const { grau, graurahmen, gruen, fenster, glas, tief, traufe, holz } = FARBE;
  const [l, r] = [HAEUSER.links, HAEUSER.grenze];
  const m = (l + r) / 2;
  F.box(m, 0, -TIEF / 2 - 0.02, r - l, 11.9, TIEF, grau, { skip: 'tbr' });
  // die linke Giebelwand
  b.at(l, 0, 0, -Math.PI / 2, () => F.extrude(outward([[-TIEF, 11.8], [-0.02, 11.8], [-0.02, 12.6], [MITTE, HAEUSER.first - 0.16], [-TIEF, 12.04]]), -0.02, 0, grau, NUR));
  b.at(l, 0, 0, -Math.PI / 2, () => F.extrude(outward([[VORN, 11.88], [MITTE, HAEUSER.first - 0.02], [-TIEF - 0.2, 11.88], [-TIEF - 0.2, 11.62], [MITTE, HAEUSER.first - 0.34], [VORN, 11.62]]), -0.05, 0.18, traufe, { caps: 'fb' }));
  const o = { rahmen: graurahmen, holz: fenster, laden: gruen };
  for (const [y, h] of [[8.98, 1.68], [5.36, 1.68]]) {
    wohnfenster(b, -11.73, y, [0.94, h], [[-12.74], [-10.86, 0.36]], o);
    wohnfenster(b, -13.76, y, [0.94, h], [[-14.76, 0.6]], o);
    wohnfenster(b, -17.5, y, [0.94, h], [[-18.5], [-16.5]], o);
  }
  F.box(m, 3.44, 0.09, r - l - 0.1, 0.2, 0.24, tief, { skip: 'k', bottom: true });
  // unten ein langes Fensterband über einem dunklen Sockel
  F.box(-14.5, 0, 0.03, 7.4, 1.32, 0.09, mix(holz, graurahmen, 0.35), { skip: 'kb' });
  F.box(-14.5, 1.32, 0.04, 7.4, 1.96, 0.11, fenster, { skip: 'k', bottom: true });
  for (let i = 0; i < 6; i++) G.rect(-14.5 - 3.7 + 0.62 + i * 1.232, 1.42, 0.109, 1.08, 1.76, glas, { licht: b.brennt(i, 1) });
  F.box(-18.95, 0, 0.03, 0.96, 2.5, 0.09, tief, { skip: 'kb' });
  F.box(m, 11.36, 0.09, r - l, 0.26, 0.2, graurahmen, { skip: 'k', bottom: true });
  F.box(m - 0.1, 11.62, 0.29, r - l + 0.2, 0.3, 0.64, traufe, { bottom: true });
}

export const marktStaufen = bauwerk(39.4, TIEF, 39.5, b => {
  grauesHaus(b);
  gelbesHaus(b);
  dachflaeche(b);
  b.at(RATHAUS.x, 0, 0, 0, () => rathaus(b));
});

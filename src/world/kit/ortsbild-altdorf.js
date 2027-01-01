// Altdorf bei Nürnberg, der Schloßplatz mit dem Wallensteinbrunnen: vorn das Pflegschloss aus buntem Sandstein, in dem die Polizei sitzt,
// rechts daneben die Mauer mit dem Hoftor. Dahinter steht die Laurentiuskirche mit ihrem Turm (hinten).
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Brunnen.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader, sockelMitTor } from './ortsbild-bau.js';
import { arch, weathercock } from './haus-bau.js';
import { circle, loft, ngon, prism, rrect } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { beidseits, flach, leiste, oval } from './ortsbild-landsberg.js';

const S = 1.2;
const SAND = mix(mix(STEIN.sandstein, STEIN.hellsand, 0.42), STEIN.granit, 0.2);
const FARBE = {
  wand: SAND, gelb: mix(STEIN.hellsand, STEIN.granit, 0.12), rosa: mix(mix(STEIN.tuff, STEIN.rotsand, 0.35), STEIN.granit, 0.16), grau: mix(STEIN.granit, STEIN.hellsand, 0.28), ocker: mix(mix(STEIN.sandstein, LACK.ocker, 0.14), STEIN.granit, 0.1),
  braun: mix(STEIN.sandstein, STEIN.bruch, 0.42),
  gewaende: mix(STEIN.hellsand, STEIN.sandstein, 0.3), sims: mix(STEIN.granit, STEIN.sandstein, 0.45), tief: mix(DUNKEL, STEIN.bruch, 0.2), holz: mix(LACK.weinrot, HOLZ.dunkel, 0.5), glas: mix(P.glassDark, P.ink, 0.35),
  dach: mix(DECKE.hellrot, DECKE.orange, 0.3), first: mix(DECKE.rot, DECKE.orange, 0.35), rinne: mix(P.darkMetal, HOLZ.dunkel, 0.5), eisen: mix(P.darkMetal, P.ink, 0.4), balken: mix(HOLZ.schwarz, P.ink, 0.25), gaube: mix(LACK.weinrot, DECKE.dunkelrot, 0.5),
  weiss: FASSADE.weiss, hell: HOLZ.hell, bronze: mix(HOLZ.dunkel, P.ink, 0.3), tor: mix(HOLZ.dunkel, HOLZ.laerche, 0.4), schild: mix(P.marine, LACK.kornblume, 0.25), loewe: mix(STEIN.granit, STEIN.sandstein, 0.4),
};
const FLACH = { caps: 'f', sides: false };
const [L, TIEF, TRAUFE, FIRST] = [15.3, 14.2, 11.5, 18.4]; // halbe Länge, Tiefe, Dachkante, First
const ZM = -TIEF / 2;
const STEIL = (FIRST - 12) / (ZM + 0.5); // Neigung der vorderen Dachfläche über dem Knick (negativ: nach hinten hinauf)
const dachtiefe = y => (y - 12) / STEIL - 0.5;
const [WALM, WALMX] = [14.7, 12]; // Unterkante des Krüppelwalms, Ende des Firsts

/** Immer dieselbe Zahl zwischen 0 und 1 für zwei Zähler: So liegt jeder bunte Stein bei jedem Laden am selben Platz. */
const wurf = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Der bunte Sandstein: gelbe, rosa, graue und ockerfarbene Quader zwischen den hellen, Reihe für Reihe ab y. o: { reihen, samen, bis (Höhe: Breite der Wand dort) } */
function bunt(b, x0, x1, y, o) {
  if (b.lod) return;
  const { reihen, samen, schmal = () => 0 } = o;
  const farben = [FARBE.rosa, FARBE.gelb, FARBE.grau, FARBE.ocker, FARBE.braun, FARBE.grau];
  for (let j = 0; j < reihen; j++) {
    const ein = schmal(y + (j + 1) * 0.55);
    for (let x = x0 + ein, i = 0; x < x1 - ein - 0.3; i++) {
      const w = Math.min(x1 - ein - x, 0.7 + 0.9 * wurf(i + samen, j + 0.5));
      const t = wurf(i, j + samen);
      if (t < 0.56) b.F.rect(x + w / 2, y + j * 0.55, 0.012, w, 0.55, farben[Math.floor(t * 10.7)]);
      x += w;
    }
  }
}
/** Fenster mit zwei Flügeln zu je drei Scheiben: außen das Gewände aus Stein, unten eine dunkle Bank. */
function fenster(b, x, y, w = 0.9, h = 1.57, rand = 0.2) {
  const { F, G, lod } = b;
  const { gewaende, holz, glas, sims } = FARBE;
  F.box(x, y - rand * 0.4, 0.03, w + 2 * rand, h + rand * 1.4, 0.06, gewaende, { skip: 'k', bottom: true });
  F.rect(x, y, 0.07, w, h, holz);
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) G.rect(x + s * w * 0.24, y + 0.07, 0.08, w * 0.38, h - 0.14, glas, { licht });
  if (lod) return;
  for (const i of [1, 2]) F.rect(x, y + (h * i) / 3 - 0.025, 0.09, w - 0.08, 0.05, holz);
  F.box(x, y - rand * 0.4 - 0.09, 0.09, w + 2 * rand + 0.1, 0.09, 0.2, sims, { skip: 'k', bottom: true });
}
/** Buchstaben aus geraden Strichen in einem Feld der Höhe 1, nur die acht der Schrift über dem Portal. */
const SCHRIFT = [
  [[0, 0, 0, 1], [0, 1, 0.5, 0.92], [0.5, 0.92, 0.5, 0.54], [0.5, 0.54, 0, 0.46]], // P
  [[0, 0.1, 0, 0.9], [0, 0.95, 0.56, 0.95], [0.56, 0.9, 0.56, 0.1], [0.56, 0.05, 0, 0.05]], // O
  [[0, 0, 0, 1], [0, 0.05, 0.46, 0.05]], // L
  [[0, 0, 0, 1]], // I
  [[0, 0.95, 0.54, 0.95], [0.54, 0.93, 0, 0.07], [0, 0.05, 0.54, 0.05]], // Z
  [[0, 0, 0, 1], [0, 0.95, 0.48, 0.95], [0, 0.52, 0.42, 0.52], [0, 0.05, 0.48, 0.05]], // E
  [[0, 0, 0, 1]], // I
];
function polizei(b, x, y, h, z) {
  if (b.lod) return void b.F.rect(x, y + h * 0.35, z, h * 3.9, h * 0.3, FARBE.weiss);
  const breiten = SCHRIFT.map(zuege => Math.max(...zuege.flatMap(([p, , q]) => [p, q])));
  const luft = 0.27;
  let u = -(breiten.reduce((sum, w) => sum + w + luft, -luft)) / 2;
  for (const [i, zuege] of SCHRIFT.entries()) {
    for (const [ax, ay, bx, by] of zuege) {
      const l = Math.hypot(bx - ax, by - ay);
      const [ex, ey] = [((bx - ax) / l) * 0.075, ((by - ay) / l) * 0.075];
      b.F.quad(...[[ax + ey, ay - ex], [bx + ey, by - ex], [bx - ey, by + ex], [ax - ey, ay + ex]].map(([p, q]) => [x + (u + p) * h, y + q * h, z]), FARBE.weiss);
    }
    u += breiten[i] + luft;
  }
}
/** Bogen aus einzelnen Keilsteinen um (x, y), innen ri, außen ra, die Farben wechseln. */
function keilbogen(b, x, y, ri, ra, o) {
  const { n, von, bis, farben } = o;
  for (let i = 0; i < n; i++) {
    const [a, e] = [i, i + 1].map(k => (k / n) * Math.PI);
    const p = (r, w) => [x + r * Math.cos(w), y + r * Math.sin(w)];
    b.F.extrude([p(ri, a), p(ra, a), p(ra, e), p(ri, e)], von, bis, farben[i % farben.length], { caps: 'f', bottom: true });
  }
}
/** Nische mit einem steinernen Löwen, der einen Schild hält, darunter die Konsole. */
function loewe(b, x, s) {
  const { F, lod } = b;
  const { tief, loewe: stein, gewaende } = FARBE;
  F.box(x, 3.02, 0.02, 0.86, 1.3, 0.05, gewaende, { skip: 'k', bottom: true });
  F.extrude(arch(x, 0.62, 3.1, 1.12, lod ? 3 : 7), 0.045, 0.052, mix(tief, gewaende, 0.2), FLACH);
  F.frust(x, 2.62, 0.14, 0.2, 0.12, 0.7, 0.42, 0.48, stein, { skip: 'k', bottom: true });
  if (lod) return void F.box(x, 3.1, 0.2, 0.42, 0.85, 0.26, stein, { skip: 'kb' });
  // Leib, Mähne, Kopf und Pranken; der Schild steht neben ihm vor der Brust
  F.frust(x + s * 0.06, 3.1, 0.2, 0.4, 0.28, 0.28, 0.24, 0.6, stein, { skip: 'b' });
  F.ball(x + s * 0.05, 3.79, 0.22, 0.2, mix(stein, STEIN.sandstein, 0.4), { ws: 7, hs: 5 });
  F.box(x + s * 0.05, 3.68, 0.38, 0.17, 0.2, 0.14, stein, { bottom: true });
  for (const k of [-1, 1]) F.rod([x + k * 0.16, 3.62, 0.24], [x + k * 0.1 - s * 0.05, 3.42, 0.42], 0.055, stein, { seg: 5 });
  F.extrude([[-0.15, 3.52], [-0.15, 3.24], [0, 3.1], [0.15, 3.24], [0.15, 3.52]].map(([p, q]) => [x - s * 0.06 + p, q]), 0.38, 0.44, gewaende, { bottom: true });
}
/** Fensterband im Erdgeschoss: vier Scheiben zwischen geschnitzten Pfosten aus Holz. */
function fensterband(b, x0, x1) {
  const { F, G, lod } = b;
  const { gewaende, bronze: dunkelholz, tief, sims } = FARBE;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, 1.1, 0.03, w + 0.44, 1.75, 0.06, gewaende, { skip: 'k', bottom: true });
  F.rect(m, 1.24, 0.07, w, 1.37, dunkelholz);
  const licht = b.brennt(m, 1);
  for (let i = 0; i < 4; i++) G.rect(x0 + ((i + 0.5) * w) / 4, 1.33, 0.08, w / 4 - 0.18, 1.18, mix(tief, P.glassDark, 0.2), { licht });
  F.box(m, 0.98, 0.1, w + 0.5, 0.12, 0.24, sims, { skip: 'k', bottom: true });
  if (lod) return;
  for (let i = 0; i <= 4; i++) {
    const x = x0 + (i * w) / 4 + (i ? i === 4 ? -0.07 : 0 : 0.07);
    F.box(x, 1.24, 0.11, 0.13, 1.37, 0.09, dunkelholz, { skip: 'ktb' });
    F.frust(x, 1.72, 0.17, 0.13, 0.05, 0.18, 0.08, 0.2, dunkelholz, { skip: 'k', bottom: true });
  }
}

// ---- Das Portal ------------------------------------------------------------------------------------------------------------------------
const XP = -0.41;
function portal(b) {
  const { F, lod } = b;
  const { gewaende, bronze, weiss, tief, gelb, ocker, grau, rosa, eisen } = FARBE;
  const bogen = 2.05; // Kämpferhöhe
  // Gewände, der innere und der äußere Bogen
  for (const s of [-1, 1]) {
    leiste(b, XP + s * 1.19, 0, 0.42, bogen, 0.26, gewaende);
    leiste(b, XP + s * 1.61, 0, 0.42, bogen, 0.13, s < 0 ? ocker : grau);
  }
  if (lod) keilbogen(b, XP, bogen, 0.98, 1.83, { n: 6, von: 0, bis: 0.2, farben: [gewaende, ocker] });
  else {
    keilbogen(b, XP, bogen, 0.98, 1.4, { n: 9, von: 0, bis: 0.26, farben: [gewaende, gelb, gewaende] });
    keilbogen(b, XP, bogen, 1.4, 1.83, { n: 13, von: 0, bis: 0.13, farben: [ocker, gewaende, grau, rosa] });
  }
  F.extrude(arch(XP, 1.98, 0, 3.05, lod ? 6 : 12), 0.01, 0.03, tief, FLACH);
  polizei(b, -0.43, 2.2, 0.33, 0.06);
  // zweiflügelige Tür aus Bronze mit Rauten, auf jedem Flügel ein kleines rundes Wappen
  F.box(XP, 0, 0.05, 1.95, 2.02, 0.06, bronze, { skip: 'kb' });
  F.box(XP, 2.0, 0.07, 1.98, 0.1, 0.14, bronze, { skip: 'k', bottom: true });
  if (!lod) {
    F.rect(XP, 0.04, 0.085, 0.04, 1.94, P.ink);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) flach(b, [[0.19, 0], [0, 0.17], [-0.19, 0], [0, -0.17]], XP + s * (0.27 + i * 0.44), 0.26 + j * 0.37, 0.1, mix(bronze, HOLZ.laerche, 0.45));
    for (const [s, a, c] of [[-1, LACK.sonne, P.ink], [1, weiss, LACK.kornblume]]) {
      flach(b, circle(0.13, 10), XP + s * 0.49, 1.3, 0.125, a);
      flach(b, circle(0.065, 8), XP + s * 0.49, 1.3, 0.14, c);
    }
    F.box(XP, 0, 0.3, 2.5, 0.16, 0.6, FARBE.sims, { skip: 'kb' });
  }
  loewe(b, -2.34, 1);
  loewe(b, 1.91, -1);
  // zwei Wappen über dem Bogen, dazwischen die Kanonenkugel in der Wand
  for (const x of [-1.49, 1.1]) {
    F.box(x, 3.62, 0.03, 0.56, 0.68, 0.06, gewaende, { skip: 'k', bottom: true });
    F.extrude([[-0.17, 4.18], [-0.17, 3.88], [0, 3.71], [0.17, 3.88], [0.17, 4.18]].map(([p, q]) => [x + p, q]), 0.05, 0.1, mix(gewaende, STEIN.granit, 0.45), { caps: 'f', bottom: true });
  }
  if (lod) F.box(-0.24, 4.21, 0.05, 0.24, 0.24, 0.12, eisen, { skip: 'k', bottom: true });
  else F.ball(-0.24, 4.33, 0.03, 0.14, eisen, { ws: 8, hs: 6 });
}

// ---- Die Vorderseite ---------------------------------------------------------------------------------------------------------------------
const ACHSEN = [-13.59, -10.98, -8.42, -5.86, -3.15, -0.49, 2.29, 5.06, 7.72, 10.4, 13.16];
function vorderseite(b) {
  const { F, lod } = b;
  const { wand, gewaende, weiss, schild, sims, rinne, eisen, tief, balken, bronze } = FARBE;
  F.rect(0, 0, 0, 2 * L, TRAUFE - 0.1, wand);
  bunt(b, -L + 0.05, L - 0.05, 0.02, { reihen: 20, samen: 3 });
  for (const x of ACHSEN) { fenster(b, x, 8.9); fenster(b, x, 5.42); }
  portal(b);
  fensterband(b, 3.11, 5.44);
  fensterband(b, 7.78, 10.52);
  for (const x of [-4.98, -3.98]) { leiste(b, x, 0.86, 0.8, 1.42, 0.05, gewaende); F.rect(x, 0.98, 0.06, 0.5, 1.18, tief); if (!lod) F.box(x, 0.84, 0.08, 0.72, 0.1, 0.18, tief, { skip: 'k', bottom: true }); }
  // links die kleine Tür unter ihrem Bogen
  F.extrude(arch(-10.33, 2, 0, 2.67, lod ? 5 : 10), 0, 0.07, gewaende, { caps: 'f' });
  F.extrude(arch(-10.33, 1.12, 0.22, 2.28, lod ? 5 : 10), 0.075, 0.085, bronze, FLACH);
  F.box(-10.33, 0, 0.25, 1.5, 0.22, 0.5, sims, { skip: 'kb' });
  if (!lod) { F.box(-10.33, 0.24, 0.1, 0.05, 2.1, 0.03, tief, { skip: 'k' }); F.box(-10.1, 1.2, 0.1, 0.05, 0.16, 0.06, eisen, { skip: 'k', bottom: true }); }
  // die Tafel mit der Geschichte des Hauses und das blaue Schild der Polizei
  leiste(b, -4.3, 3.54, 1.29, 0.74, 0.07, mix(weiss, STEIN.hellsand, 0.4));
  if (!lod) for (let i = 0; i < 5; i++) F.rect(-4.3 + (i % 2) * 0.03, 3.62 + i * 0.12, 0.085, i === 4 ? 0.5 : 1.05, 0.045, mix(tief, STEIN.hellsand, 0.35));
  leiste(b, -2.52, 1.7, 0.45, 0.43, 0.08, schild);
  if (!lod) flach(b, circle(0.12, 8), -2.52, 1.95, 0.09, weiss);
  // Traufe: Brett, Sparrenköpfe, Rinne und die beiden Fallrohre
  F.box(0, TRAUFE - 0.35, 0.24, 2 * L, 0.24, 0.5, balken, { skip: 'k', bottom: true });
  if (!lod) for (let i = 0; i < 34; i++) F.box(-L + 0.45 + i * 0.9, TRAUFE - 0.5, 0.18, 0.14, 0.16, 0.36, balken, { skip: 'kt', bottom: true });
  F.box(0, TRAUFE - 0.26, 0.62, 2 * L + 0.5, 0.16, 0.18, rinne, { bottom: true });
  for (const x of [-6.96, 6.6]) {
    F.rod([x, 0.1, 0.13], [x, TRAUFE - 1.1, 0.13], 0.075, rinne, { seg: lod ? 4 : 6 });
    F.rod([x, TRAUFE - 1.14, 0.13], [x, TRAUFE - 0.2, 0.62], 0.075, rinne, { seg: lod ? 4 : 6 });
  }
  // zwei eiserne Haken zwischen den Fenstern
  if (!lod) for (const x of [-12.3, -7.15]) { F.rod([x, 6.75, 0], [x, 6.75, 0.32], 0.035, eisen, { seg: 4 }); F.rod([x, 6.73, 0.3], [x, 6.98, 0.38], 0.035, eisen, { seg: 4 }); }
}

// ---- Die Giebel und das Dach --------------------------------------------------------------------------------------------------------------
/** Giebelwand unter dem Krüppelwalm, gerechnet vom Fuß der Mitte aus; v: auf dieser Seite liegt die Vorderwand (−1 oder 1). */
function giebel(b, v) {
  const { F, lod } = b;
  const { wand, tief, gewaende } = FARBE;
  const halb = TIEF / 2;
  const oben = halb + dachtiefe(WALM); // so breit ist die Wand unter dem Walm
  F.extrude([[-halb, 0], [halb, 0], [halb, TRAUFE - 0.1], [halb - 0.5, 11.85], [oben, WALM - 0.12], [oben - 0.42, WALM + 0.2], [0.42 - oben, WALM + 0.2], [-oben, WALM - 0.12], [-halb + 0.5, 11.85], [-halb, TRAUFE - 0.1]], -0.4, 0, wand, { caps: 'f', sides: false });
  bunt(b, -halb + 0.05, halb - 0.05, 0.02, { reihen: 26, samen: v < 0 ? 40 : 60, schmal: y => Math.max(0, (y - 11.2) * 1.06) });
  const ab = d => v * (halb - d); // d Meter hinter der Vorderwand
  for (const d of [1.65, 5.5, 9.5]) { fenster(b, ab(d), 8.9); fenster(b, ab(d), 5.42); }
  // die kleinen Öffnungen im Dachgeschoss
  for (const [d, y] of [[5, 12.2], [8.6, 12.4]]) { F.box(ab(d), y - 0.12, 0.03, 0.72, 0.94, 0.06, gewaende, { skip: 'k', bottom: true }); F.rect(ab(d), y, 0.07, 0.46, 0.7, tief); }
  if (v < 0) return;
  // nur links: der zugemauerte Bogen und unten vier schmale Schlitze
  F.extrude(arch(ab(3), 1, 11.45, 1.2, lod ? 4 : 8), 0, 0.03, gewaende, { caps: 'f' });
  F.extrude(arch(ab(3), 0.66, 11.5, 0.98, lod ? 4 : 8), 0.034, 0.04, FARBE.rosa, FLACH);
  for (const d of [4.6, 6.6, 10.3, 12.4]) { F.box(ab(d), 1.03, 0.03, 0.62, 1.74, 0.06, gewaende, { skip: 'k', bottom: true }); F.rect(ab(d), 1.15, 0.07, 0.36, 1.5, tief); }
}
/** Gaube mit weißen Wangen, weinrotem Rahmen und eigenem Satteldach. */
function gaube(b, x) {
  const { F, G, lod } = b;
  const { gaube: rot, weiss, hell, glas, dach: ziegel } = FARBE;
  const z = dachtiefe(12.62);
  b.at(x, 0, z, 0, () => {
    F.box(0, 12.3, -0.95, 1.4, 1.9, 1.9, weiss, { skip: 'kbt' });
    F.box(0, 12.6, 0.02, 1.44, 1.58, 0.05, rot, { skip: 'k', bottom: true });
    F.rect(0, 12.82, 0.055, 1, 1.18, hell);
    const licht = b.brennt(x, 12);
    for (const s of [-1, 1]) G.rect(s * 0.245, 12.89, 0.065, 0.38, 1.04, glas, { licht });
    if (!lod) F.rect(0, 13.38, 0.075, 0.94, 0.05, hell);
    F.extrude([[-0.7, 14.2], [0.7, 14.2], [0, 14.86]], -0.1, 0.03, weiss, { caps: 'f' });
    if (!lod) F.box(0, 14.1, 0.055, 1.5, 0.12, 0.11, rot, { skip: 'k', bottom: true });
    // Ortgang vorn weinrot, dahinter die Ziegel
    F.extrude([[-0.95, 13.94], [0, 14.86], [0.95, 13.94], [0.95, 14.08], [0, 15], [-0.95, 14.08]].reverse(), 0.03, 0.2, rot, { bottom: true });
    b.dach(() => F.extrude([[-0.98, 13.95], [0, 14.9], [0.98, 13.95], [0.98, 14.12], [0, 15.07], [-0.98, 14.12]].reverse(), -2.9, 0.17, ziegel, { bottom: true }));
  });
}
function dach(b) {
  const { F, lod } = b;
  const { dach: ziegel, first, balken, eisen } = FARBE;
  const X = L + 0.32;
  const zw = dachtiefe(WALM);
  const vorn = [[0.55, 11.36], [-0.5, 12]];
  b.dach(() => {
    for (const s of [1, -1]) { // vorn und hinten
      const p = (x, z, y) => [s * x, y, s > 0 ? z : 2 * ZM - z];
      F.quad(p(-X, ...vorn[0]), p(X, ...vorn[0]), p(X, ...vorn[1]), p(-X, ...vorn[1]), ziegel);
      F.quad(p(-X, ...vorn[1]), p(X, ...vorn[1]), p(X, zw, WALM), p(-X, zw, WALM), ziegel);
      F.quad(p(-X, zw, WALM), p(X, zw, WALM), p(WALMX, ZM, FIRST), p(-WALMX, ZM, FIRST), ziegel);
      F.tri([s * X, WALM, s > 0 ? zw : 2 * ZM - zw], [s * X, WALM, s > 0 ? 2 * ZM - zw : zw], [s * WALMX, FIRST, ZM], ziegel);
      // Firstziegel auf den Graten
      for (const z of [zw, 2 * ZM - zw]) F.rod([s * X, WALM + 0.02, z], [s * WALMX, FIRST + 0.02, ZM], 0.13, first, { seg: lod ? 3 : 5, caps: true });
    }
    F.box(0, FIRST - 0.06, ZM, 2 * WALMX, 0.17, 0.3, first, { bottom: true });
  });
  // das Dach steht an den Giebeln etwas über: Bretter unter dem Rand
  for (const s of [-1, 1]) {
    b.at(s * L, 0, ZM, s * Math.PI / 2, () => {
      const h = TIEF / 2;
      const rand = [[h + 0.5, 11.36], [h - 0.5, 11.97], [h + zw, WALM - 0.03]];
      for (const k of [-1, 1]) {
        const leiste4 = [...rand.map(([x, y]) => [k * x, y]), ...[...rand].reverse().map(([x, y]) => [k * (x - 0.02), y - 0.26])];
        F.extrude(k > 0 ? leiste4 : leiste4.reverse(), 0, 0.316, balken, { bottom: true });
      }
      F.box(0, WALM - 0.24, 0.157, 2 * (h + zw), 0.232, 0.314, balken, { skip: 'k', bottom: true });
    });
  }
  for (let i = 0; i < 7; i++) gaube(b, -12.2 + i * 4.07);
  // Schneefang über der Traufe
  if (!lod) {
    F.box(0, 12.2, -0.36, 2 * L - 0.4, 0.05, 0.05, eisen, { bottom: true });
    for (let i = 0; i < 16; i++) F.box(-14.8 + i * 1.973, 11.98, -0.36, 0.05, 0.24, 0.05, eisen, { skip: 'tb' });
  }
}

// ---- Rechts die Mauer und das Hoftor ---------------------------------------------------------------------------------------------------------
function hofmauer(b) {
  const { F, lod } = b;
  const { wand, gewaende, tor, holz, weiss, rosa, ocker } = FARBE;
  const [ax, bx, bz] = [5.9, 13.3, 1.78];
  const l = Math.hypot(bx - ax, bz);
  b.at((ax + bx) / 2, 0, bz / 2, -Math.atan2(bz, bx - ax), () => {
    F.box(0, 0, 0, l, 1.3, 0.36, wand, { skip: 'btl' });
    F.box(0, 1.3, 0, l, 0.14, 0.5, gewaende, { bottom: true });
    if (!lod) for (let i = 0; i < 9; i++) F.rect(-l / 2 + 0.5 + i * 0.8, [0.05, 0.5, 0.9][i % 3], 0.19, 0.7, 0.38, i % 2 ? rosa : ocker);
    // brauner Schaukasten vor der Mauer
    F.box(-0.6, 0.7, 0.3, 1.5, 1.15, 0.14, tor, { bottom: true });
    F.rect(-0.6, 0.8, 0.38, 1.3, 0.95, mix(weiss, STEIN.hellsand, 0.3));
    for (const s of [-1, 1]) F.box(-0.6 + s * 0.68, 0, 0.3, 0.09, 0.72, 0.09, tor, { skip: 'tb' });
  });
  const pfeiler = x => {
    F.box(x, 0, bz, 0.72, 1.6, 0.72, wand, { skip: 'bt' });
    F.box(x, 1.6, bz, 0.86, 0.12, 0.86, gewaende, { bottom: true });
    // geschwungener Deckstein
    if (lod) F.frust(x, 1.72, bz, 0.78, 0.78, 0.2, 0.2, 0.34, gewaende, { skip: 'b' });
    else { F.frust(x, 1.72, bz, 0.8, 0.8, 0.5, 0.5, 0.12, gewaende, { skip: 'bt' }); F.frust(x, 1.84, bz, 0.5, 0.5, 0.36, 0.36, 0.14, gewaende, { skip: 'bt' }); F.frust(x, 1.98, bz, 0.36, 0.36, 0.1, 0.1, 0.1, gewaende, { skip: 'b' }); }
  };
  pfeiler(bx);
  pfeiler(18.95);
  // das Tor: zwei braune Flügel aus Metall
  for (const s of [-1, 1]) {
    const m = (bx + 18.95) / 2 + s * 1.2;
    F.box(m, 0.15, bz, 2.32, 1.35, 0.08, tor, { bottom: true });
    if (!lod) { for (let i = -2; i <= 2; i++) F.box(m + i * 0.46, 0.15, bz + 0.045, 0.05, 1.35, 0.03, holz, { skip: 'ktb' }); F.box(m, 1.5, bz, 2.36, 0.07, 0.13, holz, { bottom: true }); }
  }
}

export const pflegschlossAltdorf = quader(bauwerk(42.4, 18.4, 22.3, b => b.xf([-1.98 * S, 0, 0], [0, 0, 0], S, () => {
  const { F } = b;
  vorderseite(b);
  b.at(0, 0, -TIEF, Math.PI, () => { F.rect(0, 0, 0, 2 * L, TRAUFE - 0.1, FARBE.grau); F.box(0, TRAUFE - 0.35, 0.27, 2 * L, 0.24, 0.54, FARBE.balken, { skip: 'k', bottom: true }); });
  b.at(-L, 0, ZM, -Math.PI / 2, () => giebel(b, 1));
  b.at(L, 0, ZM, Math.PI / 2, () => giebel(b, -1));
  dach(b);
  hofmauer(b);
})), FARBE.wand, FARBE.gelb, FARBE.rosa, FARBE.grau, FARBE.ocker, FARBE.braun, FARBE.gewaende);

// ---- Dahinter die Laurentiuskirche ------------------------------------------------------------------------------------------------------------
// Von Südwesten gesehen wie vom Markt aus: links der Giebel, nach rechts die lange Südseite, dann der Turm, dahinter Chor und Sakristei.
// Die Südwand des Schiffs liegt bei z = 0, der Westgiebel bei x = 0.
const SL = 0.85;
const K = {
  stein: mix(mix(STEIN.sandstein, STEIN.hellsand, 0.25), STEIN.bruch, 0.5), hell: mix(mix(STEIN.sandstein, STEIN.hellsand, 0.5), STEIN.bruch, 0.3), kante: mix(mix(STEIN.sandstein, STEIN.bruch, 0.72), P.ink, 0.06),
  dunkel: mix(DUNKEL, P.ink, 0.2), dach: mix(DECKE.dunkelrot, DECKE.braun, 0.45), chor: mix(DECKE.hellrot, DECKE.orange, 0.35), blei: mix(DECKE.zinn, DECKE.braun, 0.35), schiefer: DECKE.schiefer, kupfer: mix(DECKE.kupfer, DECKE.blechgruen, 0.55),
  brett: mix(LACK.weinrot, HOLZ.dunkel, 0.55), eisen: FARBE.eisen, laden: mix(STEIN.granit, P.darkMetal, 0.35),
};
const [LANG, BREIT, HOCH, KFIRST] = [25.4, 28, 11.5, 24.3]; // Schiff: Länge, Breite, Dachkante, First
const [TX, TZ, TB] = [29.3, -3.1, 3.9]; // Mitte des Turms, halbe Breite
const ACHTEL = Math.PI / 8;

/** Hohes Fenster mit Bogen: Gewände, dunkles Glas und das Gitter; o: { spitz, rand, bank } */
function kirchenfenster(b, x, y, w, h, o = {}) {
  const { F, lod } = b;
  const { spitz = false, rand = 0.24, bank = true } = o;
  const n = lod ? 4 : 8;
  F.extrude(arch(x, w + 2 * rand, y - 0.05, h + rand + 0.05, n, spitz), 0, 0.09, K.hell, { caps: 'f', sides: !lod });
  F.extrude(arch(x, w, y, h, n, spitz), 0.094, 0.1, K.dunkel, FLACH);
  if (bank) F.box(x, y - 0.24, 0.14, w + 2 * rand + 0.3, 0.2, 0.3, K.kante, { skip: 'k', bottom: true });
  if (lod) return;
  const m = Math.floor((h - w * 0.5) / 0.95);
  for (let i = 1; i <= m; i++) F.rect(x, y + i * 0.95, 0.112, w, 0.05, FARBE.sims);
  F.rect(x, y, 0.108, 0.06, h - 0.12, FARBE.sims);
}
/** Kleines Fenster im Giebel: rechteckig, sein Gewände mit Sturz und Bank. */
function luke(b, x, y, w, h) {
  const { F, lod } = b;
  F.box(x, y - 0.2, 0.05, w + 0.5, h + 0.42, 0.1, K.hell, { skip: 'k', bottom: true });
  F.rect(x, y, 0.105, w, h, K.dunkel);
  if (!lod) { F.box(x, y + h + 0.2, 0.12, w + 0.7, 0.14, 0.24, K.kante, { skip: 'k', bottom: true }); F.box(x, y - 0.32, 0.12, w + 0.7, 0.14, 0.24, K.kante, { skip: 'k', bottom: true }); }
}
/** Ovales oder rundes Fenster in einem viereckigen Feld. */
function auge(b, x, y, rx, ry) {
  const { F, lod } = b;
  F.box(x, y - ry - 0.35, 0.03, 2 * rx + 0.6, 2 * ry + 0.7, 0.06, K.kante, { skip: 'k', bottom: true });
  const ring = k => oval(rx + k, ry + k, lod ? 8 : 14).map(([p, q]) => [x + p, y + q]);
  if (!lod) F.extrude(ring(0.2), 0.06, 0.14, K.hell, { caps: 'f', holes: [ring(0)] });
  F.extrude(ring(0), 0.064, 0.07, K.dunkel, FLACH);
}
/** Ball und Kreuz auf einer Spitze. */
function kreuz(b, x, y, z, h) {
  const { F, lod } = b;
  F.ball(x, y + 0.3, z, 0.36, K.eisen, { ws: lod ? 5 : 8, hs: lod ? 3 : 6 });
  F.box(x, y + 0.6, z, 0.12, h, 0.12, K.eisen, { skip: 'b' });
  F.box(x, y + 0.6 + h * 0.62, z, 0.12, 0.12, h * 0.55, K.eisen, { bottom: true });
}

// Umriss des Giebels rechts der Mitte: unten die große Schnecke neben dem Sockel, oben die kleine
const UNTEN = [[11.9, 14.6], [11, 14.95], [10, 15.7], [9.05, 16.8], [8.3, 18.1], [7.75, 19.5]];
const OBERTEIL = [[6.95, 20.05], [7, 20.75], [6.35, 21.25], [5.3, 21.75], [4.45, 22.55], [3.85, 23.45], [3.55, 24.3]];
/** Bleistreifen über einem Rand des Giebels, auf beiden Seiten. */
function deckblech(b, linie, dick = 0.2) {
  for (const s of [-1, 1]) {
    const pts = [...linie.map(([x, y]) => [s * (x - 0.03), y - 0.03]), ...[...linie].reverse().map(([x, y]) => [s * (x + dick * 0.75), y + dick])];
    b.dach(() => b.F.extrude(s > 0 ? pts : pts.reverse(), -0.95, 0.12, K.blei, { bottom: true }));
  }
}
function westgiebel(b) {
  const { F, lod } = b;
  const { stein, hell, kante, dunkel, blei } = K;
  const h = BREIT / 2;
  F.rect(0, 0, 0, BREIT, 12.5, stein);
  for (const s of [-1, 1]) leiste(b, s * (BREIT / 4 + 0.675), 0, BREIT / 2 - 1.15, 1.05, 0.2, kante); // der Sockel, offen vor dem Portal
  for (const s of [-1, 1]) {
    for (const [x, w] of [[6.55, 0.75], [h - 0.45, 0.86]]) { leiste(b, s * x, 1.05, w, 9.7, 0.14, hell); leiste(b, s * x, 10.75, w + 0.2, 0.4, 0.24, kante); }
    kirchenfenster(b, s * 9.6, 2, 1.35, 8.1);
    kirchenfenster(b, s * 4.1, 2, 1.35, 8.1);
  }
  // das Portal: Tür, darüber ein Feld mit ovalem Bild unter einem gebogenen Giebel
  leiste(b, 0, 0, 2.5, 6.9, 0.16, hell);
  F.rect(0, 0.1, 0.17, 1.3, 2.5, dunkel);
  leiste(b, 0, 2.75, 2.7, 0.4, 0.34, kante);
  F.box(0, 3.4, 0.17, 1.7, 3.1, 0.08, kante, { skip: 'k', bottom: true });
  F.extrude(oval(0.55, 0.95, lod ? 8 : 14).map(([p, q]) => [p, q + 5]), 0.2, 0.27, hell, { caps: 'f' });
  leiste(b, 0, 6.8, 2.9, 0.28, 0.45, kante);
  F.extrude([[-1.45, 7.06], [1.45, 7.06], [1.05, 7.6], [0.5, 7.92], [0, 8.02], [-0.5, 7.92], [-1.05, 7.6]], 0, 0.42, blei, { caps: 'f' });
  // Gebälk zwischen Wand und Giebel
  for (const [y, hh, vor] of [[11.35, 0.4, 0.2], [11.75, 0.35, 0.38], [12.1, 0.42, 0.6]]) F.box(0, y, vor / 2, BREIT + 2 * vor, hh, vor, kante); // (an den Ecken sieht man es auch von hinten)
  // der Giebel selbst, einen Meter dick
  F.extrude(beidseits([[13.6, 12.4], [13.6, 14.6], ...UNTEN]), -0.9, 0, stein, { caps: 'fb' });
  F.extrude(beidseits([[7.4, 19.9], ...OBERTEIL]), -0.9, 0, stein, { caps: 'fb' });
  deckblech(b, UNTEN);
  deckblech(b, OBERTEIL.slice(1));
  for (const [y, hh, vor] of [[19.4, 0.3, 0.2], [19.7, 0.32, 0.42]]) F.box(0, y, vor / 2 - 0.41, 15.5 + 2 * vor, hh, 0.82 + vor, kante, { bottom: true });
  for (const s of [-1, 1]) {
    leiste(b, s * 6.55, 12.55, 0.8, 6.8, 0.14, hell);
    if (!lod) leiste(b, s * 6.55, 18.7, 0.95, 0.5, 0.22, kante);
    luke(b, s * 2.75, 13.5, 1.05, 1.9);
    auge(b, s * 9.35, 14.35, 0.52, 0.72);
    auge(b, s * 3.4, 17.45, 0.5, 0.78);
    // Sockel an der Ecke mit einer Vase aus Stein
    F.box(s * 13.05, 12.52, -0.75, 1.7, 2.2, 1.7, hell, { skip: 'b' });
    F.box(s * 13.05, 14.72, -0.75, 2.05, 0.28, 2.05, kante, { bottom: true });
    F.lathe(s * 13.05, 15, -0.75, lod ? [[0.4, 0], [0.75, 1.4], [0.15, 2.7]] : [[0.5, 0], [0.28, 0.35], [0.3, 0.6], [0.7, 1.05], [0.78, 1.4], [0.5, 1.6], [0.3, 1.8], [0.42, 2.15], [0.12, 2.75]], mix(kante, hell, 0.3), { seg: lod ? 5 : 8 }); // (eigener Ton: ohne Quader)
  }
  luke(b, 0, 16.6, 1.05, 1.8);
  luke(b, 0, 21, 1.15, 1.85);
  // die Mitte: ovales Bild in einem Rahmen mit gebogenem Sturz
  F.box(0, 13.2, 0.06, 1.7, 2.3, 0.12, kante, { skip: 'k', bottom: true });
  F.extrude(oval(0.55, 0.95, lod ? 8 : 14).map(([p, q]) => [p, q + 14.35]), 0.12, 0.2, hell, { caps: 'f' });
  F.extrude([[-1.05, 15.5], [1.05, 15.5], [0.7, 15.9], [0, 16.05], [-0.7, 15.9]], 0, 0.34, blei, { caps: 'f', bottom: true });
  // oben der gebogene Abschluss mit Kugel und Kreuz
  F.box(0, 24.25, -0.35, 8.1, 0.42, 1.5, kante, { bottom: true });
  const teile = lod ? 4 : 8;
  const bogen = r => Array.from({ length: teile + 1 }, (_, i) => { const w = 0.72 * (1 - (2 * i) / teile); return [5.35 * r * Math.sin(w), 24.67 + 5.35 * r * (Math.cos(w) - Math.cos(0.72))]; });
  F.extrude(bogen(1), -0.85, 0, hell, { caps: 'fb' });
  b.dach(() => F.extrude([...bogen(1.08), ...bogen(1).reverse().map(([x, y]) => [x * 1.02, y - 0.02])].reverse(), -1.05, 0.32, blei, { bottom: true }));
  F.frust(0, 26, -0.4, 0.9, 0.7, 0.24, 0.24, 0.75, blei, { skip: 'b' });
  kreuz(b, 0, 26.7, -0.4, 2.1);
}
/** Südseite des Schiffs: fünf Fenster, unter jedem zweiten eine Tür, dazwischen flache Streifen. */
function suedseite(b) {
  const { F, lod } = b;
  const { stein, hell, kante, dunkel, brett } = K;
  F.rect(LANG / 2, 0, 0, LANG, HOCH + 0.1, stein);
  leiste(b, LANG / 2, 0, LANG, 1.05, 0.18, kante);
  for (let i = 0; i < 5; i++) {
    const x = 3 + i * 4.85;
    if (i % 2) kirchenfenster(b, x, 2.7, 1.4, 7.6);
    else {
      kirchenfenster(b, x, 5.5, 1.4, 4.8);
      leiste(b, x, 0, 2.5, 3.75, 0.19, hell);
      F.rect(x, 0.1, 0.2, 1.5, 2.95, dunkel);
      leiste(b, x, 3.75, 2.7, 0.3, 0.32, kante);
      leiste(b, x, 4.05, 3, 0.26, 0.5, kante);
    }
    if (i) leiste(b, x - 2.42, 1.05, 0.7, 9.9, 0.12, hell);
  }
  leiste(b, 0.5, 1.05, 0.95, 9.9, 0.14, hell);
  leiste(b, LANG / 2, 10.95, LANG, 0.4, 0.2, kante);
  F.box(LANG / 2 + 0.3, 11.32, 0.3, LANG - 0.6, 0.3, 0.6, brett, { skip: 'k', bottom: true });
  F.rod([1.25, 0.1, 0.24], [1.25, 11.3, 0.24], 0.09, K.eisen, { seg: lod ? 4 : 6 });
}
function schiff(b) {
  const { F } = b;
  const { stein, dach: ziegel, blei, hell, kante } = K;
  b.at(0, 0, -BREIT / 2, -Math.PI / 2, () => westgiebel(b));
  suedseite(b);
  b.at(LANG / 2, 0, -BREIT, Math.PI, () => F.rect(0, 0, 0, LANG, HOCH + 0.1, stein));
  b.dach(() => {
    const [x0, x1, m] = [0.85, LANG, -BREIT / 2];
    for (const s of [1, -1]) {
      const p = (x, y, z) => [x, y, s > 0 ? z : 2 * m - z];
      const [l, r] = s > 0 ? [x0, x1] : [x1, x0];
      F.quad(p(l, 11.6, 0.65), p(r, 11.6, 0.65), p(r, 13.2, -1.6), p(l, 13.2, -1.6), ziegel);
      F.quad(p(l, 13.2, -1.6), p(r, 13.2, -1.6), p(r, KFIRST, m), p(l, KFIRST, m), ziegel);
    }
    F.box((x0 + x1) / 2, KFIRST - 0.08, m, x1 - x0, 0.2, 0.36, mix(ziegel, DECKE.dunkelrot, 0.4), { bottom: true });
  });
  // der Ostgiebel mit seinem kleinen Aufsatz, man sieht ihn nur über dem Dach
  b.at(LANG, 0, -BREIT / 2, Math.PI / 2, () => {
    const linie = [[14.1, 11.4], [12.35, 13.75], [3.2, 21.95], [2.5, 23], [2.3, 25]];
    F.extrude(beidseits([[14, 0], ...linie]), -0.35, 0.35, stein, { caps: 'fb' });
    b.dach(() => { for (const s of [-1, 1]) { const pts = [...linie.map(([x, y]) => [s * (x - 0.03), y - 0.03]), ...[...linie].reverse().map(([x, y]) => [s * (x + 0.12), y + 0.16])]; F.extrude(s > 0 ? pts : pts.reverse(), -0.45, 0.45, blei, { bottom: true }); } });
    F.box(0, 25, 0, 5.4, 0.35, 1.2, kante, { bottom: true });
    F.extrude([[-2.4, 25.33], [2.4, 25.33], [1.5, 26.1], [0, 26.4], [-1.5, 26.1]], -0.4, 0.4, hell);
  });
}

/** Zifferblatt: schwarz, in der Mitte rot, Striche und Zeiger vergoldet. */
function uhr(b, y, r) {
  const { G, lod } = b;
  const gold = P.gold;
  G.disc(0, y, 0.04, r, P.ink, { seg: lod ? 10 : 20 });
  G.disc(0, y, 0.055, r * 0.52, LACK.geranie, { seg: lod ? 8 : 16 });
  const strich = (a, r0, r1, t, z) => { const [s, c] = [Math.sin(a), Math.cos(a)]; G.quad([s * r0 - c * t, y + c * r0 + s * t, z], [s * r0 + c * t, y + c * r0 - s * t, z], [s * r1 + c * t, y + c * r1 - s * t, z], [s * r1 - c * t, y + c * r1 + s * t, z], gold); };
  if (!lod) for (let i = 0; i < 12; i++) strich((i * Math.PI) / 6, r * 0.6, r * 0.95, r * 0.05, 0.06);
  strich(-Math.PI / 3, -r * 0.12, r * 0.5, r * 0.06, 0.07);
  strich(Math.PI / 3, -r * 0.12, r * 0.78, r * 0.045, 0.08);
}
/** Eine Seite des Turms; sued: mit Tür, blindem Bogen und Sonnenuhr. */
function turmseite(b, sued) {
  const { F, lod } = b;
  const { hell, kante, dunkel, laden } = K;
  for (const [y, hh] of [[12.1, 0.32], [16.7, 0.28], [22, 0.28]]) leiste(b, 0, y, 2 * TB + 0.24, hh, 0.12, kante);
  for (const s of [-1, 1]) {
    leiste(b, s * (TB - 0.55), 12.42, 1.1, 13.2, 0.1, hell);
    leiste(b, s * (TB - 0.55), 25.6, 1.3, 0.75, 0.24, kante);
    // zwei Schallfenster mit Lamellen
    F.extrude(arch(s * 1.3, 1.75, 22.75, 3, lod ? 4 : 8, true), 0, 0.08, hell, { caps: 'f' });
    F.extrude(arch(s * 1.3, 1.3, 22.85, 2.65, lod ? 4 : 8, true), 0.084, 0.09, dunkel, FLACH);
    if (!lod) for (let i = 0; i < 6; i++) F.box(s * 1.3, 22.95 + i * 0.3, 0.12, 1.24, 0.1, 0.1, laden, { skip: 'k', bottom: true });
  }
  // ein Spitzbogenfenster mit Laden
  F.extrude(arch(0, 1.9, 17.6, 3.6, lod ? 4 : 8, true), 0, 0.09, hell, { caps: 'f' });
  F.extrude(arch(0, 1.25, 17.75, 3, lod ? 4 : 8, true), 0.094, 0.1, dunkel, FLACH);
  F.rect(0, 17.75, 0.11, 1.2, 1.6, laden);
  if (!sued) return;
  F.extrude(arch(0, 2.2, 4.2, 7, lod ? 4 : 8), 0, 0.09, hell, { caps: 'f' });
  F.extrude(arch(0, 1.6, 4.4, 6.5, lod ? 4 : 8), 0.094, 0.1, kante, FLACH);
  leiste(b, 0, 0, 1.9, 3.4, 0.12, hell);
  F.rect(0, 0.1, 0.13, 1.15, 2.7, dunkel);
  leiste(b, 0, 3.4, 2.2, 0.3, 0.28, kante);
  // die Sonnenuhr
  leiste(b, 0, 12.9, 2.6, 3, 0.08, FARBE.weiss);
  F.rect(0, 13.1, 0.085, 2.2, 2.6, mix(FARBE.weiss, STEIN.sandstein, 0.55));
  if (!lod) {
    F.rod([0, 15.3, 0.09], [0, 14.5, 0.5], 0.03, K.eisen, { seg: 4 });
    for (let i = -3; i <= 3; i++) b.xf([0, 15.2, 0.095], [0, 0, i * 0.42], 1, () => F.rect(0, -1.75, 0, 0.05, 0.5, K.eisen));
  }
}
function kirchturm(b) {
  const { F, lod } = b;
  const { stein, hell, kante, dunkel, eisen, schiefer, kupfer } = K;
  F.box(0, 0, 0, 2 * TB, 27, 2 * TB, stein, { skip: 'tb' });
  sockelMitTor(F, 2 * TB, 2 * TB, 1.1, 0.2, kante, [[0, 0, 0.95]]);
  for (const [i, sued] of [[-1, false], [0, true], [1, false]]) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, TB, 0, () => turmseite(b, sued)));
  const quadrat = r => rrect(2 * r, 2 * r, 0, 0);
  loft(F, [[quadrat(TB + 0.1), 26.35], [quadrat(TB + 0.3), 26.75], [quadrat(TB + 0.35), 27.3], [quadrat(TB + 0.75), 27.7], [quadrat(TB + 0.8), 28.2]], kante, { bottom: true });
  // die Galerie: Geländer aus Eisen
  const r = TB + 0.68;
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    F.box(0, 29.32, r, 2 * r + 0.06, 0.08, 0.07, eisen, { bottom: true });
    F.box(0, 28.42, r, 2 * r, 0.05, 0.05, eisen, { bottom: true });
    const n = lod ? 4 : 16;
    for (let k = 0; k < n; k++) F.box(-r + (k * 2 * r) / n, 28.2, r, k % 4 ? 0.04 : 0.09, 1.14, k % 4 ? 0.04 : 0.09, eisen, { skip: 'tb' });
  });
  // das Achteck: auf den vier Hauptseiten eine Uhr, dazwischen kleine Fenster
  const acht = (inkreis) => ngon(8, inkreis / Math.cos(ACHTEL), ACHTEL);
  prism(F, acht(3.15), 28.1, 36.3, stein, { top: false });
  loft(F, [[acht(3.3), 35.3], [acht(3.3), 35.6]], kante, { bottom: true });
  loft(F, [[acht(3.25), 36], [acht(3.45), 36.3], [acht(3.8), 36.5], [acht(3.85), 36.95]], kante, { bottom: true });
  for (let i = -3; i <= 3; i++) b.at(0, 0, 0, i * 2 * ACHTEL, () => b.at(0, 0, 3.15, 0, () => {
    for (const s of [-1, 1]) if (!lod) leiste(b, s * 1.12, 28.2, 0.34, 7.1, 0.07, hell);
    F.box(0, 29, 0.05, 1.1, 1.5, 0.1, hell, { skip: 'k', bottom: true });
    F.rect(0, 29.15, 0.105, 0.72, 1.15, dunkel);
    if (i % 2 === 0) { uhr(b, 33.6, 1.12); F.rect(0, 31.4, 0.04, 0.55, 0.65, dunkel); return; }
    F.extrude(arch(0, 1.15, 32.7, 2.1, lod ? 4 : 8), 0, 0.09, hell, { caps: 'f' });
    F.extrude(arch(0, 0.75, 32.85, 1.75, lod ? 4 : 8), 0.094, 0.1, dunkel, FLACH);
    F.box(0, 33.45, 0.12, 0.8, 0.12, 0.08, hell, { skip: 'k', bottom: true });
  }));
  // Haube aus Schiefer, Laterne aus Kupfer, obenauf eine kleine Kappe mit Kugel und Hahn
  b.dach(() => loft(F, [[acht(3.92), 36.93], [acht(3.85), 37.6], [acht(3.45), 38.6], [acht(2.7), 39.45], [acht(1.95), 39.95], [acht(1.8), 40.4]], schiefer, { bottom: true }));
  prism(F, acht(0.85), 40.3, 43.2, dunkel, { top: false });
  loft(F, [[acht(1.85), 40.35], [acht(1.85), 40.75]], kupfer, { bottom: true });
  for (let i = 0; i < 8; i++) b.at(0, 0, 0, i * 2 * ACHTEL, () => {
    b.at(0, 0, 0, ACHTEL, () => F.box(0, 40.7, 1.68, 0.36, 2.4, 0.26, kupfer, { skip: 'tb' }));
    F.extrude([[-0.62, 42.3], [-0.42, 42.3], [-0.3, 42.62], [0, 42.76], [0.3, 42.62], [0.42, 42.3], [0.62, 42.3], [0.62, 43.1], [-0.62, 43.1]], 1.42, 1.56, kupfer, { bottom: true });
  });
  loft(F, [[acht(1.6), 43], [acht(2.1), 43.2], [acht(2.1), 43.45]], kupfer, { bottom: true });
  b.dach(() => {
    loft(F, [[acht(2.15), 43.43], [acht(1.95), 43.95], [acht(1.35), 44.75], [acht(0.6), 45.2], [acht(0.2), 45.7]], schiefer, { bottom: true });
    F.ball(0, 46.1, 0, 0.42, kupfer, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  });
  weathercock(b, 0, 46.4, 0);
}

/** Der Chor hinter dem Turm mit seinen Strebepfeilern und dem steilen Dach, davor die niedrige Sakristei. */
function altdorferChor(b) {
  const { F, lod } = b;
  const { stein, hell, kante, chor, eisen } = K;
  const [m, mx] = [-BREIT / 2, 36];
  const e = 5 * Math.tan(ACHTEL);
  const ecken = r => { const q = r * Math.tan(ACHTEL); return [[LANG + 0.3, m + r], [mx + q, m + r], [mx + r, m + q], [mx + r, m - q], [mx + q, m - r], [LANG + 0.3, m - r]]; };
  prism(F, ecken(5), 0, 10.6, stein, { top: false });
  loft(F, [[ecken(5.18), 0], [ecken(5.18), 1.1], [ecken(5), 1.3]], kante, { top: false });
  loft(F, [[ecken(5.05), 10.2], [ecken(5.5), 10.45], [ecken(5.57), 10.68]], kante, { bottom: true });
  b.dach(() => {
    const [u, k, o] = [ecken(5.6).map(([x, z]) => [x, 10.72, z]), ecken(4.7).map(([x, z]) => [x, 11.7, z]), [mx + 0.4, 17, m]];
    for (let i = 0; i < 5; i++) {
      F.quad(u[i], u[i + 1], k[i + 1], k[i], chor);
      if (i % 4) F.tri(k[i], k[i + 1], o, chor);
    }
    F.quad(k[0], k[1], o, [LANG + 0.3, 17, m], chor);
    F.quad(k[4], k[5], [LANG + 0.3, 17, m], o, chor);
  });
  kreuz(b, mx + 0.4, 16.9, m, 1.7);
  // Pfeiler an den Ecken des Chors, ihre schrägen Köpfe sind mit Ziegeln gedeckt
  for (const [x, z, a] of [[mx + e, m + 5, ACHTEL], [mx + 5, m + e, 3 * ACHTEL], [mx + 5, m - e, 5 * ACHTEL]]) b.at(x, 0, z, a, () => {
    F.box(0, 0, 0.75, 1.1, 5.2, 1.9, kante, { skip: 'b' });
    F.box(0, 5.2, 0.55, 1, 2.55, 1.5, stein, { skip: 'bt' });
    b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude([[-1.4, 7.7], [0.2, 7.7], [0.2, 9.4]], -0.58, 0.58, chor, { bottom: true })));
  });
  for (const a of [2 * ACHTEL, 4 * ACHTEL]) b.at(mx, 0, m, a, () => b.at(0, 0, 5, 0, () => kirchenfenster(b, 0, 4.2, 1.5, 5.6, { spitz: true })));
  // die Sakristei im Winkel zwischen Turm und Chor
  const [x0, x1, z0, z1] = [TX + TB, 38.9, -0.3, m + 5];
  F.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 4.5, z0 - z1, stein, { skip: 'tblk' });
  b.at((x0 + x1) / 2, 0, z0, 0, () => { luke(b, 0.2, 2, 0.95, 1.6); if (!lod) for (const s of [-1, 0, 1]) F.rect(0.2 + s * 0.26, 2, 0.12, 0.04, 1.6, eisen); });
  b.at(x1, 0, (z0 + z1) / 2, Math.PI / 2, () => { luke(b, 1.6, 2, 0.95, 1.6); if (!lod) for (const s of [-1, 0, 1]) F.rect(1.6 + s * 0.26, 2, 0.12, 0.04, 1.6, eisen); });
  F.box((x0 + x1) / 2 + 0.2, 4.4, (z0 + z1) / 2 + 0.2, x1 - x0 + 0.4, 0.3, z0 - z1 + 0.4, hell, { skip: 'lk', bottom: true });
  b.dach(() => {
    const [ex, ez, sp] = [x1 + 0.55, z0 + 0.55, [x0, 8.8, -5.4]];
    F.tri([x0, 4.68, ez], [ex, 4.68, ez], sp, K.dach);
    F.quad([ex, 4.68, ez], [ex, 4.68, z1], [x0, 8.8, z1], sp, K.dach);
  });
}
export const laurentiusAltdorf = quader(bauwerk(36.4, 25.4, 41.4, b => b.xf([-20.9 * SL, 0, -0.9 * SL], [0, 0, 0], SL, () => {
  schiff(b);
  b.at(TX, 0, TZ, 0, () => kirchturm(b));
  altdorferChor(b);
})), K.stein, K.hell, K.kante);

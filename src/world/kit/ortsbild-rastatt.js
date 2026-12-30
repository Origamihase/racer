// Rastatt, der Blick vom Bernhardusbrunnen in die Kaiserstraße: in der Mitte der runde Chor der Stadtkirche St. Alexander mit seiner
// Haube aus Schiefer, dahinter der Turm. Links stehen zwei niedrige alte Häuser, rechts drei hohe neue.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, outward, prism } from './wahrzeichen-formen.js';
import { achteck, FLACH as EBEN, rundum } from './ortsbild-kirchen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { fenster, haus } from './ortsbild-goerlitz.js';
import { klappe } from './ortsbild-riedlingen.js';
import { simszug } from './ortsbild-funchal.js';

const FARBE = {
  rueck: mix(FASSADE.schieferhell, FASSADE.kiesel, 0.35), // Rückwände, eigener Ton: So merkt die Prüfung, wenn vorn eine Wand fehlt
  putz: mix(PUTZ.land[1], FASSADE.creme, 0.4), rot: mix(mix(STEIN.rotsand, LACK.weinrot, 0.32), mix(FASSADE.schiefer, LACK.rosa, 0.3), 0.2), sims: mix(mix(STEIN.rotsand, LACK.weinrot, 0.4), mix(FASSADE.schiefer, LACK.rosa, 0.2), 0.24), kapitell: mix(mix(STEIN.rotsand, LACK.weinrot, 0.45), FASSADE.schiefer, 0.24), turm: mix(mix(STEIN.rotsand, LACK.weinrot, 0.2), FASSADE.schiefer, 0.3), lisene: mix(mix(STEIN.rotsand, LACK.weinrot, 0.25), FASSADE.schiefer, 0.42),
  schiefer: mix(DECKE.schiefer, LACK.kornblume, 0.2), rippe: mix(FASSADE.zink, FASSADE.blech, 0.4), ziegel: mix(mix(DECKE.braun, DECKE.holzschindel, 0.6), P.ink, 0.22), kupfer: mix(DECKE.kupfer, LACK.tuerkis, 0.2), gold: P.gold, blatt: P.ink, laterne: mix(FASSADE.zink, FASSADE.schiefer, 0.35), rinne: mix(FASSADE.stahl, P.ink, 0.4), kamin: mix(FASSADE.schiefer, HOLZ.schwarz, 0.6),
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.5), tief: mix(DUNKEL, P.ink, 0.4), brett: mix(HOLZ.schwarz, P.ink, 0.35),
  gelb: mix(PUTZ.land[1], LACK.sonne, 0.22), zitrone: mix(PUTZ.land[1], LACK.sonne, 0.42), rosa: mix(FASSADE.rosenstein, LACK.lachs, 0.42), pink: mix(mix(LACK.rosa, LACK.weinrot, 0.45), FASSADE.rosenstein, 0.3), streif: mix(LACK.weinrot, HOLZ.dunkel, 0.15),
  grau: mix(FASSADE.zink, FASSADE.beton, 0.35), hellgrau: mix(FASSADE.nebel, FASSADE.zink, 0.35), platte: mix(FASSADE.nebel, FASSADE.zink, 0.85), jalousie: mix(FASSADE.blech, FASSADE.anthrazit, 0.4), weiss: PUTZ.weiss[0], laden: mix(LACK.tanne, LACK.salbei, 0.5), blassladen: mix(FASSADE.nebel, LACK.taube, 0.3), blech: mix(FASSADE.dunkelrot, mix(LACK.weinrot, P.ink, 0.2), 0.6), marine: mix(LACK.kornblume, P.ink, 0.55),
  biber: mix(DECKE.braun, DECKE.rot, 0.12), altdach: mix(mix(DECKE.braun, DECKE.holzschindel, 0.5), P.ink, 0.3), rotdach: mix(mix(DECKE.braun, DECKE.rot, 0.15), DECKE.schindel, 0.15), sockel: mix(FASSADE.muschel, FASSADE.beton, 0.4),
};
const S = 0.95;
const TAU = Math.PI * 2;
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Die Kirche: Chor, Schiff und Turm -------------------------------------------------------------------------------------------------------
const KB = 10.05; // halbe Breite des Schiffs
const [KV, KT] = [-3.7, -19.3]; // vordere und hintere Wand des Schiffs
const [R, ZC] = [5.8, -4.3]; // der runde Chor: Radius und Mitte
const RAND = 1.466; // so weit läuft die Rundung nach beiden Seiten, bis sie auf die Wand trifft
const [TRAUFE, FIRST, WALM] = [12.24, 19.9, -12.5];
// Die Gesimse als Profil: [Vorsprung vor der Wand, Höhe], von unten nach oben. Sie laufen gerade um das Schiff und rund um den Chor.
const SOCKEL = [[0.1, 0], [0.1, 0.62], [0, 0.72]];
const BAND = [[0, 10], [0.13, 10], [0.13, 10.25], [0.19, 10.31], [0.19, 10.6], [0.28, 10.7], [0.28, 10.8], [0, 10.85]];
const KRANZ = [[0, 11.4], [0.1, 11.4], [0.1, 11.62], [0.2, 11.7], [0.28, 11.88], [0.5, 12.02], [0.5, 12.2]];
const RINNE = [[0.48, 12.12], [0.62, 12.14], [0.62, 12.3], [0.52, 12.31]];
const spiegel = pts => [...pts.map(([x, y]) => [-x, y]), ...[...pts].reverse()];

/** Pilaster aus rotem Sandstein mit seinem Kapitell. Über ihm springen das Band und der Fries mit vor. */
function pilaster(b, x, w) {
  const { F, lod } = b;
  const { rot, sims, kapitell } = FARBE;
  const box = (y, h, breit, vor, farbe, o) => F.box(x, y, vor / 2 - 0.06, breit, h, vor + 0.12, farbe, o);
  box(0, 0.74, w + 0.2, 0.26, sims, { skip: 'kb' });
  box(0.74, 8.6, w, 0.16, rot, { skip: 'kbt' });
  box(9.28, 0.09, w + 0.08, 0.2, sims, VORN);
  F.frust(x, 9.37, 0.05, w - 0.04, 0.3, w + 0.26, 0.5, 0.5, kapitell, { skip: 'kb' });
  box(9.86, 0.15, w + 0.32, 0.32, sims, VORN);
  box(10, 0.79, w + 0.14, 0.33, sims, VORN);
  box(10.79, 0.62, w + 0.02, 0.15, rot, { skip: 'kbt' });
  if (lod) return;
  // das Laub des Kapitells: zwei Reihen kleiner Blätter
  const n = Math.max(3, Math.round(w / 0.3));
  for (let i = 0; i < n; i++) for (const [y, z] of [[9.4, 0.21], [9.62, 0.27]]) F.box(x + ((i + (y > 9.5 ? 0.5 : 0.35)) / n - 0.43) * w * 1.04, y, z, 0.15, 0.17, 0.1, sims, VORN);
}
/** Über einem Fenster steigt das Band geschweift zu einer Spitze an, darunter sitzt der Schlussstein. */
function schwung(b, unten) {
  const { F } = b;
  F.extrude(outward([...spiegel([[1.08, 10.46], [1.08, 10.84], [0.72, 10.88], [0.36, 11]]).slice(0, 4), [0, 11.36], ...spiegel([[1.08, 10.46], [1.08, 10.84], [0.72, 10.88], [0.36, 11]]).slice(4), [0.7, 10.5], [0.34, 10.66], [0, 10.98], [-0.34, 10.66], [-0.7, 10.5]]), 0, 0.4, FARBE.sims, { caps: 'f', bottom: true });
  F.extrude([[-0.17, unten], [0.17, unten], [0.36, 10.7], [0, 11], [-0.36, 10.7]], 0, 0.31, FARBE.rot, { caps: 'f', bottom: true });
}
/** Sprossen aus Eisen vor einem Fenster: nx Felder breit, ny Felder hoch. */
function gitter(b, w, y, h, nx, ny, z) {
  if (b.lod) return;
  for (let i = 1; i < nx; i++) b.F.rect((i / nx - 0.5) * w, y, z, 0.06, h, FARBE.tief);
  for (let i = 1; i < ny; i++) b.F.rect(0, y + (h * i) / ny, z, w, 0.06, FARBE.tief);
}
/** Hohes Fenster mit rundem Kopf im roten Rahmen. */
function hochfenster(b, w) {
  const { F, G, lod } = b;
  const n = lod ? 5 : 10;
  const stich = w * 0.36;
  F.extrude(flachbogen(0, w + 0.76, 5.9, 4.28, stich + 0.14, n), 0, 0.17, FARBE.rot, { caps: 'f', bottom: true });
  F.box(0, 5.72, 0.1, w + 1, 0.22, 0.3, FARBE.sims, VORN);
  G.extrude(flachbogen(0, w, 6.3, 3.5, stich, n), 0.17, 0.185, FARBE.glas, { ...FLACH, licht: b.brennt(w, 6) });
  gitter(b, w, 6.3, 3.5 - stich, 3, 1, 0.2);
  if (!lod) { F.rect(0, 6.3, 0.2, 0.06, 3.46, FARBE.tief); for (const y of [7, 7.7, 8.4, 9.1]) F.rect(0, y, 0.2, w, 0.06, FARBE.tief); }
  schwung(b, 9.75);
}
/** Kleines Fenster darunter. */
function kleinfenster(b, w, y, h) {
  b.F.box(0, y - 0.3, 0.05, w + 0.6, h + 0.6, 0.18, FARBE.rot, VORN);
  b.G.rect(0, y, 0.155, w, h, FARBE.glas, { licht: b.brennt(w, y) });
  gitter(b, w, y, h, 3, 3, 0.17);
}
/** Das mittlere Feld des Chors: oben das runde Fenster, darunter ein helles Feld und ein kleines Fenster in einem gemeinsamen Rahmen. */
function mittelfeld(b) {
  const { F, G, lod } = b;
  const { rot, putz, glas, tief } = FARBE;
  const kreis = (r, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [r * Math.cos(a), 9.05 + r * Math.sin(a)]; });
  const bogen = Array.from({ length: lod ? 7 : 13 }, (_, i) => { const a = -0.62 + (i / (lod ? 6 : 12)) * (Math.PI + 1.24); return [1.2 * Math.cos(a), 9.05 + 1.2 * Math.sin(a)]; });
  F.extrude(outward([[-0.98, 4.6], [0.98, 4.6], ...bogen, [-0.98, 8.3]].filter(([x, y]) => y !== 8.3 || x > 0)), 0, 0.17, rot, { caps: 'f', bottom: true });
  F.rect(0, 6.12, 0.185, 1.36, 1.62, putz);
  G.extrude(kreis(0.84, lod ? 10 : 22), 0.17, 0.19, glas, { ...FLACH, licht: b.brennt(0, 9) });
  for (const s of [-1, 1]) G.rect(s * 0.31, 4.96, 0.185, 0.48, 0.78, glas, { licht: b.brennt(0, 5) });
  if (!lod) { F.rect(0, 8.21, 0.2, 0.05, 1.68, tief); F.rect(0, 9.03, 0.2, 1.66, 0.05, tief); G.extrude(kreis(0.36, 14), 0.2, 0.21, mix(glas, FASSADE.zink, 0.45), FLACH); }
  schwung(b, 9.95);
}
function chor(b) {
  const { F, lod } = b;
  const { putz, rot, sims, rinne, schiefer, kupfer } = FARBE;
  const rund = { a0: -RAND, a1: RAND, seg: lod ? 12 : 30 };
  const profil = p => p.map(([o, y]) => [R + o, y]);
  F.lathe(0, 0, ZC, [[R, 0], [R, 11.5]], putz, rund);
  F.lathe(0, 0, ZC, profil(SOCKEL), rot, rund);
  F.lathe(0, 0, ZC, profil(BAND), rot, rund);
  F.lathe(0, 0, ZC, profil(KRANZ), sims, rund);
  F.lathe(0, 0, ZC, profil(RINNE), rinne, rund);
  const feld = (grad, fn) => b.at(0, 0, ZC, (grad * Math.PI) / 180, () => b.at(0, 0, R, 0, fn));
  feld(0, () => mittelfeld(b));
  for (const s of [-1, 1]) {
    feld(s * 28, () => pilaster(b, 0, 1.36));
    feld(s * 55, () => hochfenster(b, 1.3));
    feld(s * 78, () => pilaster(b, 0, 0.62));
  }
  // die geschweifte Haube mit vier kleinen Luken, auf der Spitze ein Kegel, eine Kugel und das Kreuz aus Kupfer
  const haube = [[6.36, 0], [5.72, 0.5], [5.36, 1.2], [4.92, 2.1], [4.14, 3.1], [3.12, 3.9], [2.02, 4.55], [1.12, 5.05], [0.56, 5.5], [0.2, 6.1]];
  b.dach(() => {
    F.lathe(0, TRAUFE, ZC, haube, schiefer, { seg: lod ? 14 : 36 });
    for (const a of [-62, -21, 21, 62]) b.at(0, 0, ZC, (a * Math.PI) / 180, () => F.frust(0, TRAUFE + 1.15, 5.2, 0.52, 0.62, 0.46, 0.3, 0.62, rinne));
    F.lathe(0, TRAUFE + 6, ZC, [[0.3, 0], [0.16, 0.5], [0.07, 1.4]], kupfer, { seg: lod ? 5 : 10 });
    F.ball(0, TRAUFE + 7.62, ZC, 0.29, kupfer, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  });
  F.box(0, TRAUFE + 7.8, ZC, 0.09, 1.1, 0.09, kupfer, { bottom: true });
  F.box(0, TRAUFE + 8.42, ZC, 0.62, 0.09, 0.09, kupfer, { bottom: true });
}
function schiff(b) {
  const { F, lod } = b;
  const { putz, rot, sims, rinne, ziegel, rueck, kupfer, kamin } = FARBE;
  for (const s of [-1, 1]) {
    // die Wand neben dem Chor: ein hohes und ein kleines Fenster, links darunter noch eine Tür
    F.rect(s * (KB + R - 0.2) / 2, 0, KV, KB - R + 0.2, 11.5, putz);
    b.at(s * 7.72, 0, KV, 0, () => {
      hochfenster(b, 1.65);
      kleinfenster(b, 1.62, 2.75, 1.9);
      if (s < 0) { F.box(0, 0, 0.06, 1.7, 2.3, 0.2, rot, { skip: 'kb' }); F.rect(0, 0, 0.175, 1.1, 2, FARBE.brett); }
    });
    b.at(0, 0, KV, 0, () => { pilaster(b, s * (KB - 0.5), 0.95); if (!lod) F.rod([s * 6.12, 0.1, 0.32], [s * 6.12, 12.1, 0.32], 0.07, rinne, { seg: 5 }); });
    // die lange Seite mit drei Achsen, das Schiff ist hier kürzer als in echt
    b.at(s * KB, 0, (KV + KT) / 2, (s * Math.PI) / 2, () => {
      const l = KV - KT;
      F.rect(0, 0, 0, l, 11.5, putz);
      const achse = (l - 1) / 3;
      for (let i = 0; i <= 3; i++) pilaster(b, -l / 2 + 0.5 + i * achse, 0.95);
      for (let i = 0; i < 3; i++) b.at(-l / 2 + 0.5 + (i + 0.5) * achse, 0, 0, 0, () => { hochfenster(b, 1.75); kleinfenster(b, 1.62, 2.75, 1.9); });
    });
    const zug = [[R - 0.25, KV, 0, 1, 0], [KB, KV, 1, 1, 0], [KB, KT, 1, 0, 0]].map(([x, z, nx, nz, dy]) => [s * x, z, s * nx, nz, dy]);
    if (s < 0) zug.reverse();
    simszug(b, zug, SOCKEL, rot);
    simszug(b, zug, BAND, rot);
    simszug(b, zug, KRANZ, sims);
    simszug(b, zug, RINNE, rinne);
  }
  b.at(0, 0, KT, Math.PI, () => F.extrude([[-KB, 11.4], ...KRANZ.slice(1).map(([o, y]) => [KB + o, y]), [0, FIRST - 0.1], ...KRANZ.slice(1).map(([o, y]) => [-KB - o, y]).reverse()], -0.02, 0, rueck, FLACH));
  b.at(0, 0, KT, Math.PI, () => F.rect(0, 0, 0, 2 * KB, 11.4, rueck));
  const [e, zv, zh] = [KB + 0.57, KV + 0.57, KT - 0.05];
  b.dach(() => {
    F.tri([-e, TRAUFE, zv], [e, TRAUFE, zv], [0, FIRST, WALM], ziegel);
    F.quad([e, TRAUFE, zv], [e, TRAUFE, zh], [0, FIRST, zh], [0, FIRST, WALM], ziegel);
    F.quad([-e, TRAUFE, zh], [-e, TRAUFE, zv], [0, FIRST, WALM], [0, FIRST, zh], ziegel);
    // auf der Spitze des Walms ein Aufsatz aus Kupfer
    F.frust(0, FIRST - 0.3, WALM + 0.1, 0.9, 0.9, 0.36, 0.36, 0.62, kupfer);
    F.ball(0, FIRST + 0.95, WALM + 0.1, 0.24, kupfer, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
  });
  F.rod([0, FIRST + 0.3, WALM + 0.1], [0, FIRST + 1.7, WALM + 0.1], 0.06, kupfer, { seg: 5, caps: true });
  b.dach(() => F.box(-6.9, 13.5, -10.2, 0.85, 4.6, 0.85, kamin, { skip: 'b' }));
}
// Der Turm: ein Geviert aus rotem Sandstein, über jeder Uhr wölbt sich das Gesims
const [TM, TB] = [-16.3, 3.05];
const wolke = x => (Math.abs(x) < 1.4 ? 1.08 * Math.cos((Math.PI * x) / 2.8) ** 0.62 : 0);
function turmseite(b, i) {
  const { F, G, lod } = b;
  const { turm, lisene, sims, tief, brett, gold, blatt, rueck } = FARBE;
  const n = lod ? 6 : 12;
  const oben = Array.from({ length: n + 1 }, (_, k) => { const x = 1.4 - (2.8 * k) / n; return [x, 25.3 + wolke(x)]; });
  F.extrude([[-TB, 12], [TB, 12], [TB, 25.3], ...oben, [-TB, 25.3]], -0.02, 0, i === 2 ? rueck : turm, FLACH);
  if (i === 2) return;
  for (const s of [-1, 1]) {
    F.box(s * (TB - 0.5), 12, 0.04, 1, 12.5, 0.16, lisene, { skip: 'kbt' });
    F.box(s * (TB - 0.5), 24.5, 0.07, 1.14, 0.5, 0.26, sims, VORN);
  }
  // die Schallöffnung mit ihren Brettern
  F.extrude(arch(0, 1.86, 20.5, 4.06, lod ? 6 : 12), 0, 0.1, sims, { caps: 'f', bottom: true });
  F.extrude(arch(0, 1.3, 20.8, 3.5, lod ? 6 : 12), 0.1, 0.115, tief, FLACH);
  if (!lod) for (let k = 0; k < 9; k++) F.box(0, 20.9 + k * 0.32, 0.13, 1.24, 0.12, 0.1, brett, VORN);
  F.box(0, 20.32, 0.12, 2.1, 0.2, 0.34, sims, VORN);
  // das schwarze Zifferblatt mit goldenen Ziffern und Zeigern
  const scheibe = (r, z, farbe) => F.extrude(Array.from({ length: lod ? 12 : 26 }, (_, k) => { const a = (k / (lod ? 12 : 26)) * TAU; return [r * Math.cos(a), 25.62 + r * Math.sin(a)]; }), 0, z, farbe, { caps: 'f' });
  scheibe(0.95, 0.42, gold);
  scheibe(0.88, 0.44, blatt);
  if (!lod) for (let k = 0; k < 12; k++) b.xf([0, 25.62, 0.455], [0, 0, (k * Math.PI) / 6], 1, () => G.rect(0, 0.6, 0, 0.1, 0.2, gold));
  for (const [a, l] of [[-1.05, 0.44], [0.7, 0.64]]) b.xf([0, 25.62, a < 0 ? 0.47 : 0.485], [0, 0, a], 1, () => G.rect(0, -0.12, 0, 0.09, l + 0.12, gold));
}
function kirchturm(b) {
  const { F, lod } = b;
  const { sims, schiefer, rippe, laterne, gold, kupfer } = FARBE;
  const n = lod ? 6 : 12;
  const ring = (r, y) => [achteck(r / EBEN), y];
  b.at(0, 0, TM, 0, () => {
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      b.at(0, 0, TB, 0, () => turmseite(b, i));
      // das Gesims jeder Seite, es steigt über der Uhr an und trägt dort ein kleines rundes Dach
      const zug = [[-TB, TB, -1, 1, 0], [-1.4, TB, 0, 1, 0], ...Array.from({ length: n - 1 }, (_, k) => { const x = -1.4 + ((k + 1) * 2.8) / n; return [x, TB, 0, 1, wolke(x)]; }), [1.4, TB, 0, 1, 0], [TB, TB, 1, 1, 0]];
      simszug(b, zug, [[0, 25], [0.12, 25], [0.12, 25.28], [0.24, 25.42], [0.42, 25.6], [0.42, 25.84]], sims);
      const [v, k] = [TB + 0.42, 1.3 / 1.2];
      b.dach(() => { for (let q = 0; q < n; q++) { const [xa, xb] = [-1.4 + (q * 2.8) / n, -1.4 + ((q + 1) * 2.8) / n]; const [ya, yb] = [wolke(xa) + 0.02, wolke(xb) + 0.02]; F.quad([xa, 25.84 + ya, v], [xb, 25.84 + yb, v], [xb, 25.84 + yb, v - yb / k - 0.05], [xa, 25.84 + ya, v - ya / k - 0.05], schiefer); } });
    });
    // vom Geviert ins Achteck, darüber die große Zwiebel mit hellen Rippen
    const q = TB + 0.42;
    const e = 0.02;
    const geviert = [[q, e], [q, q - e], [q - e, q], [e, q], [-e, q], [-q + e, q], [-q, q - e], [-q, e], [-q, -e], [-q, -q + e], [-q + e, -q], [-e, -q], [e, -q], [q - e, -q], [q, -q + e], [q, -e]];
    const rund8 = r => { const a = achteck(r / EBEN); const [t, h] = [r * Math.tan(Math.PI / 8), a.length]; return h ? [[r, e], [r, t], [t, r], [e, r], [-e, r], [-t, r], [-r, t], [-r, e], [-r, -e], [-r, -t], [-t, -r], [-e, -r], [e, -r], [t, -r], [r, -t], [r, -e]] : a; };
    b.dach(() => {
      loft(F, [[geviert, 25.84], [rund8(2.27), 27.15]], schiefer);
      loft(F, [ring(2.24, 27.1), ring(2.72, 27.55), ring(3.12, 28.25), ring(3.27, 29.1), ring(3.1, 29.85), ring(2.6, 30.6), ring(1.9, 31.45), ring(1.45, 32.05), ring(1.28, 32.55)], schiefer);
    });
    const kante = [[2.24, 27.1], [2.72, 27.55], [3.12, 28.25], [3.27, 29.1], [3.1, 29.85], [2.6, 30.6], [1.9, 31.45], [1.45, 32.05], [1.28, 32.55]];
    b.dach(() => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * TAU) / 8; const p = ([r, y]) => [(r / EBEN) * Math.sin(a), y, (r / EBEN) * Math.cos(a)]; for (let k = lod ? 2 : 0; k + 1 < kante.length; k += lod ? 2 : 1) F.rod(p(kante[k]), p(kante[Math.min(k + (lod ? 2 : 1), kante.length - 1)]), 0.055, rippe, { seg: lod ? 3 : 4 }); } });
    // die offene Laterne mit ihren acht Pfosten
    loft(F, [ring(1.42, 32.5), ring(1.42, 32.78)], laterne, { bottom: true });
    const breit = 2 * 1.16 * Math.tan(Math.PI / 8);
    if (lod) { loft(F, [ring(1.16, 32.7), ring(1.16, 35.4)], laterne, { top: false }); rundum(b, 8, 1.16, () => F.extrude(arch(0, 0.56, 33, 2, 3), 0.02, 0.03, FARBE.tief, FLACH)); }
    else rundum(b, 8, 1.16, () => F.extrude([[-breit / 2, 32.7], [breit / 2, 32.7], [breit / 2, 35.4], [-breit / 2, 35.4]], -0.14, 0, laterne, { caps: 'fb', holes: [arch(0, 0.62, 32.9, 2.1, 7)] }));
    loft(F, [ring(1.2, 35.3), ring(1.5, 35.7), ring(1.5, 35.86)], laterne, { bottom: true });
    b.dach(() => loft(F, [ring(1.48, 35.86), ring(1.12, 36.35), ring(1.1, 36.5), ring(1.36, 36.85), ring(1.42, 37.25), ring(1.22, 37.75), ring(0.7, 38.25), ring(0.28, 38.6), ring(0.12, 38.9)], schiefer));
    F.lathe(0, 38.8, 0, [[0.16, 0], [0.1, 0.9], [0.06, 2.4]], kupfer, { seg: lod ? 4 : 8 });
    F.ball(0, 41.3, 0, 0.26, kupfer, { ws: lod ? 5 : 9, hs: lod ? 4 : 6 });
    F.box(0, 41.5, 0, 0.12, 2.5, 0.12, gold, { bottom: true });
    F.box(0, 42.75, 0, 1.3, 0.12, 0.12, gold, { bottom: true });
    if (!lod) for (const [x, y] of [[0.65, 42.81], [-0.65, 42.81], [0, 44]]) F.ball(x, y, 0, 0.12, gold, { ws: 6, hs: 4 });
  });
}

// ---- Die Häuser links und rechts ----------------------------------------------------------------------------------------------------------
const [HZ, TIEF] = [-1.4, 10]; // Vorderwand und Tiefe
/** Windbrett an der offenen Giebelseite s eines Hauses und das Gesims unter der hinteren Dachkante. */
function dachrand(b, r, s, traufe, first, farbe) {
  const k = (first - traufe) / (0.4 + TIEF / 2);
  b.at(s * r, 0, -TIEF / 2, (s * Math.PI) / 2, () => {
    const e = TIEF / 2 + 0.4;
    b.dach(() => { for (const q of [-1, 1]) b.F.extrude(outward([[0, first - 0.3], [0, first + 0.03], [q * e, first + 0.03 - e * k], [q * e, first - 0.3 - e * k]]), -0.02, 0.08, farbe, { caps: 'fb', bottom: true }); });
  });
  b.F.box(0, traufe - 0.42, -TIEF - 0.19, 2 * r - 0.02, 0.4, 0.38, FARBE.hellgrau, { skip: 'f', bottom: true });
}
/** Ein Ladenfenster im Erdgeschoss: dunkler Rahmen, große Scheibe. */
function laden(b, x, y, w, h, rahmen) {
  b.F.box(x, y - 0.1, 0.02, w + 0.2, h + 0.2, 0.08, rahmen, VORN);
  b.G.rect(x, y, 0.075, w, h, FARBE.glas, { licht: true });
}
function haeuserLinks(b) {
  const { F, lod } = b;
  const { gelb, rosa, grau, weiss, laden: gruen, blassladen, sockel, rinne, biber, altdach, marine, brett, hellgrau } = FARBE;
  // ganz außen das gelbe Haus: vier Fenster in grauen Rahmen, das linke mit grünen Läden
  haus(b, { x0: -24.4, x1: -17.4, traufe: 7.4, first: 13.1, wand: gelb, dach: biber, sims: hellgrau, rinne, tief: TIEF }, (r, y) => {
    F.rect(0, 0, 0.02, 2 * r, 0.5, sockel);
    for (const [i, x] of [-2.35, -0.45, 1.05, 2.55].entries()) {
      fenster(b, x, 4.2, 0.92, 1.75, { rahmen: grau, rand: 0.15, holz: weiss, quer: 1 });
      if (!i) for (const s of [-1, 1]) klappe(b, x + s * 0.88, 4.12, 0.5, 1.9, gruen);
    }
    laden(b, -2.2, 0.55, 2.1, 2.1, brett);
    laden(b, 0.05, 0.1, 1, 2.5, grau);
    laden(b, 1.45, 0.55, 1.05, 2, grau);
    laden(b, 2.8, 0.1, 0.9, 2.5, grau);
    // die gestreifte Markise über dem linken Laden
    const n = lod ? 4 : 8;
    for (let i = 0; i < n; i++) { const [xa, xb] = [-3.4 + (i * 2.4) / n, -3.4 + ((i + 1) * 2.4) / n]; F.quad([xa, 2.66, 0.95], [xb, 2.66, 0.95], [xb, 3.2, 0.06], [xa, 3.2, 0.06], i % 2 ? marine : weiss); F.quad([xa, 2.4, 0.95], [xb, 2.4, 0.95], [xb, 2.66, 0.95], [xa, 2.66, 0.95], i % 2 ? marine : weiss); F.quad([xb, 2.64, 0.94], [xa, 2.64, 0.94], [xa, 3.18, 0.05], [xb, 3.18, 0.05], marine); }
    F.rod([-1.3, 0.1, 0.1], [-1.3, 7.1, 0.1], 0.05, rinne, { seg: lod ? 4 : 6 });
    dachrand(b, r, -1, 7.4, 13.1, brett);
    for (const x of [-2.2, 0.4, 2.4]) b.dach(() => F.box(x, y(-1.9) - 0.12, -1.9, 0.5, 0.3, 0.4, rinne, { skip: 'b' }));
  });
  // daneben das schmale rosa Haus mit hellen Läden unter dem dunklen steilen Dach
  haus(b, { x0: -17.4, x1: -12.7, traufe: 7.6, first: 14.2, wand: rosa, dach: altdach, sims: hellgrau, rinne, tief: TIEF }, r => {
    F.rect(0, 0, 0.02, 2 * r, 0.4, sockel);
    dachrand(b, r, 1, 7.6, 14.2, brett);
    for (const x of [-1.5, 0, 1.5]) {
      fenster(b, x, 4.3, 0.62, 1.6, { rahmen: hellgrau, rand: 0.08, holz: weiss, quer: 1 });
      for (const s of [-1, 1]) klappe(b, x + s * 0.55, 4.24, 0.34, 1.7, blassladen);
    }
    laden(b, -1.15, 0.45, 1.75, 2.2, brett);
    laden(b, 0.95, 0.1, 1.7, 2.55, brett);
  });
}
/** Dreiteiliges Fenster unter seinem grauen Rollladenkasten. */
function dreiteilig(b, x, y, w, h, zu) {
  const { F, G, lod } = b;
  F.box(x, y - 0.12, 0.03, w + 0.2, h + 0.52, 0.1, FARBE.grau, VORN);
  F.rect(x, y, 0.09, w, h, FARBE.weiss);
  for (const k of [-1, 0, 1]) G.rect(x + (k * w) / 3, y + 0.07, 0.105, w / 3 - 0.12, h - 0.14, FARBE.glas, { licht: b.brennt(x + k, y) });
  if (!zu) return;
  F.rect(x, y + h * (1 - zu), 0.12, w, h * zu, FARBE.jalousie);
  if (!lod) for (let i = 1; i < 6; i++) F.rect(x, y + h * (1 - (zu * i) / 6), 0.132, w, 0.03, FARBE.grau);
}
/** Gaube aus Glas mit einem spitzen Dach aus rotem Blech. */
function glasgaube(b, x, y, z) {
  const { F, G } = b;
  const { weiss, blech, glas } = FARBE;
  b.at(x, y, z, 0, () => {
    F.box(0, 0, -0.9, 1.5, 1.75, 1.8, weiss, { skip: 'kbt' });
    F.tri([-0.75, 1.75, 0], [0.75, 1.75, 0], [0, 2.6, 0], weiss);
    for (const s of [-1, 1]) {
      G.rect(s * 0.34, 0.3, 0.02, 0.56, 1.35, glas, { licht: b.brennt(x + s, y) });
      G.tri(...(s > 0 ? [[0.05, 1.8, 0.02], [0.56, 1.8, 0.02], [0.05, 2.4, 0.02]] : [[-0.56, 1.8, 0.02], [-0.05, 1.8, 0.02], [-0.05, 2.4, 0.02]]), glas);
      b.at(s * 0.76, 0, -0.7, (s * Math.PI) / 2, () => G.rect(0, 0.75, 0.01, 0.9, 0.85, glas));
    }
    b.dach(() => F.extrude([[-0.94, 1.58], [-0.86, 1.52], [0, 2.52], [0.86, 1.52], [0.94, 1.58], [0, 2.7]], -3.2, 0.16, blech, { bottom: true }));
  });
}
function haeuserRechts(b) {
  const { F, G, lod } = b;
  const { pink, streif, platte, grau, hellgrau, weiss, zitrone, blech, glas, tief, rotdach, rueck, jalousie } = FARBE;
  const [X0, X1, X2] = [12.5, 17.8, 24.4];
  const REIHEN = [4.3, 7.25, 10.05];
  // das rosa Haus mit den breiten Fenstern, oben läuft ein Band aus hellen Platten um das flache Dach
  const [m, w] = [(X0 + X1) / 2, X1 - X0];
  b.at(m, 0, 0, 0, () => {
    F.rect(0, 0, 0, w, 12.4, pink);
    b.at(-w / 2, 0, -TIEF / 2, -Math.PI / 2, () => F.rect(0, 0, 0, TIEF, 12.4, pink));
    b.at(w / 2, 0, -TIEF / 2, Math.PI / 2, () => F.rect(0, 0, 0, TIEF, 12.4, pink));
    b.at(0, 0, -TIEF, Math.PI, () => F.rect(0, 0, 0, w, 12.4, rueck));
    for (const [i, y] of REIHEN.entries()) {
      F.box(0, y - 0.42, 0.01, w - 0.1, 0.16, 0.06, streif, VORN);
      for (const [k, x] of [-1.35, 1.1].entries()) dreiteilig(b, x, y, 1.95, 1.75, (i + k) % 3 === 0 ? 0.92 : (i + k) % 3 === 1 ? 0.35 : 0);
    }
    F.box(-0.1, 0, 0.02, w - 0.5, 3, 0.08, hellgrau, { skip: 'kb' });
    for (const x of [-1.75, 0, 1.6]) G.rect(x, 0.15, 0.075, 1.5, 2.45, glas, { licht: true });
    F.extrude([[-w / 2 + 0.1, 2.95], [w / 2 - 0.7, 2.95], [w / 2 - 0.7, 3.17], [-w / 2 + 0.1, 3.17]], 0, 1.15, grau, { caps: 'f', bottom: true });
    b.dach(() => F.box(0, 12.35, -TIEF / 2 + 0.15, w + 0.1, 1.5, TIEF + 0.5, platte, { bottom: true }));
    if (!lod) { for (const y of [12.85, 13.35]) F.rect(0, y, 0.412, w, 0.035, jalousie); for (let i = 1; i < 9; i++) F.rect(-w / 2 + (i * w) / 9, 12.4, 0.414, 0.035, 1.4, jalousie); }
  });
  // das gelbe Haus: unten kleine Bögen, darüber drei Reihen Fenster in grauen Rahmen, im Dach zwei Gauben aus Glas
  haus(b, { x0: X1, x1: X2, traufe: 12.5, first: 17.4, wand: zitrone, dach: rotdach, sims: hellgrau, rinne: blech, tief: TIEF }, (r, y) => {
    for (const x of [-1.35, 0.4, 2.15]) {
      F.extrude(arch(x, 1.72, 0, 3.02, lod ? 5 : 12), 0, 0.08, hellgrau, { caps: 'f' });
      F.extrude(arch(x, 1.3, 0, 2.76, lod ? 5 : 12), 0.08, 0.095, tief, FLACH);
      G.rect(x, 0.12, 0.11, 1, 1.9, glas, { licht: true });
    }
    for (const q of REIHEN) for (const x of [-1.5, 0, 1.35, 2.6]) fenster(b, x, q - 0.1, 0.78, 1.55, { rahmen: grau, rand: 0.13, holz: weiss, quer: 0 });
    dachrand(b, r, 1, 12.5, 17.4, blech);
    for (const x of [-0.75, 1.75]) glasgaube(b, x, y(-0.55) - 0.25, -0.55);
    b.dach(() => F.box(0.5, 16.4, -4.6, 0.7, 1.9, 0.7, FARBE.kamin, { skip: 'b' }));
  });
  // dazwischen steht der helle Erker vor, seine Fenster gehen um die Ecken, oben ein Dach aus rotem Blech
  b.at(X1 + 0.1, 0, 0, 0, () => {
    const plan = (q, v) => [[-0.86 - q, -0.4], [0.86 + q, -0.4], [0.86 + q, 0.02], [0.52 + q * 0.6, v + q], [-0.52 - q * 0.6, v + q], [-0.86 - q, 0.02]];
    prism(F, plan(0, 0.72), 3.45, 15.1, platte, { bottom: true });
    b.dach(() => loft(F, [[plan(0.08, 0.72), 15.1], [plan(0.08, 0.72), 15.22], [plan(-0.3, 0.3), 15.95]], blech, { bottom: true }));
    for (const y of [...REIHEN, 12.95]) {
      const an = b.brennt(18, y);
      F.box(0, y - 0.06, 0.73, 0.98, 1.72, 0.04, weiss, VORN);
      for (const s of [-1, 1]) {
        G.rect(s * 0.23, y + 0.03, 0.765, 0.38, 1.54, glas, { licht: an });
        b.at(s * 0.69, 0, 0.37, s * Math.atan2(0.7, 0.34), () => { F.rect(0, y - 0.06, 0.012, 0.7, 1.72, weiss); G.rect(0, y + 0.03, 0.026, 0.54, 1.54, glas, { licht: an }); });
      }
    }
  });
}

export const kaiserstrasseRastatt = quader(bauwerk(46.8, 18.5, 41.9, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  chor(b);
  schiff(b);
  kirchturm(b);
  b.at(0, 0, HZ, 0, () => {
    haeuserLinks(b);
    haeuserRechts(b);
  });
})), FARBE.turm, FARBE.lisene);

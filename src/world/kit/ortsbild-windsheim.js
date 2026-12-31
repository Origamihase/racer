// Bad Windsheim, das Rathaus am Marktplatz: Barockbau aus rotem Putz mit hellen Riesenpilastern über einer Bogenhalle aus Sandstein, in der Mitte der
// Balkon auf Säulenpaaren, über dem Gesims der Giebel mit der großen astronomischen Uhr und der Justitia. Quellen, Fotos und was vereinfacht ist,
// stehen Teil für Teil in plan/ORTE.md. Gerechnet ist in Metern, am Schluss kommt der Maßstab dazu. +z zeigt zum Platz, die rote Wand steht bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk, platzpflaster } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward, prism } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { strebe } from './ortsbild-fritzlar.js';
import { figur } from './ortsbild-muenster.js';

const FARBE = {
  rot: mix(LACK.weinrot, DECKE.dunkelrot, 0.35), creme: mix(FASSADE.creme, STEIN.hellsand, 0.12), gelb: mix(STEIN.gelbsand, LACK.ocker, 0.32), kapitell: mix(STEIN.gelbsand, LACK.ocker, 0.18), stein: mix(mix(FASSADE.sandstein, STEIN.gelbsand, 0.35), STEIN.bruch, 0.3), fuge: mix(STEIN.bruch, P.ink, 0.12),
  sockel: mix(STEIN.gelbsand, STEIN.hellsand, 0.4), weiss: mix(FASSADE.weiss, FASSADE.frost, 0.4), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), nische: mix(STEIN.bruch, STEIN.gelbsand, 0.3), marmor: mix(FASSADE.weiss, FASSADE.kiesel, 0.25),
  dach: mix(DECKE.rot, DECKE.braun, 0.65), band: mix(DECKE.anthrazit, P.ink, 0.5), haube: mix(DECKE.blechgruen, LACK.graphit, 0.55), holz: mix(HOLZ.schwarz, P.ink, 0.3), klinge: mix(LACK.graphit, P.ink, 0.4), gold: P.gold,
  tierkreis: mix(LACK.weinrot, HOLZ.dunkel, 0.45), blau: mix(LACK.kornblume, FASSADE.frost, 0.42), ziffer: mix(LACK.graphit, P.ink, 0.6), hell: mix(STEIN.hellsand, FASSADE.weiss, 0.35), stufe: mix(STEIN.granit, STEIN.bruch, 0.4),
};
const EBEN = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

const S = 0.9;
const [B, T] = [24.2, 20.6]; // halbe Breite und Tiefe des roten Hauses
const E = 24.5; // halbe Breite des Erdgeschosses, vorn steht es bei z = 0,3
const ACHSEN = [0, -5.35, 5.35, -10.4, 10.4, -15.3, 15.3, -20.35, 20.35];
const PFEILER = [-17.8, -12.85, -7.9, 7.9, 12.85, 17.8]; // dazu die beiden an der Mitte und die vier Ecken
const SEITE = [3.3, 8, 12.7, 17.35]; // Achsen der Seiten, von vorn gemessen
const MITTE = 0.2; // so weit steht die mittlere Achse vor
const [BOGEN, TOR] = [{ w: 2.7, h: 4.9 }, { w: 2.95, h: 5.1 }];

/** Bogenstreifen um (x, y) zwischen den Halbmessern r0 und r1, von a0 bis a1. */
function streif(x, y, r0, r1, n, a0 = 0, a1 = Math.PI) {
  const rund = (r) => Array.from({ length: n + 1 }, (_, i, a = a0 + ((a1 - a0) * i) / n) => [x + r * Math.cos(a), y + r * Math.sin(a)]);
  return outward([...rund(r1), ...rund(r0).reverse()]);
}
/** Vier schräge Flächen vom Rechteck [x0, x1, z0, z1] bei y zum Rechteck darüber bei yo. */
function mantel(b, [x0, x1, z0, z1], y, [u0, u1, w0, w1], yo, farbe) {
  const { F } = b;
  b.dach(() => {
    F.quad([x0, y, z1], [x1, y, z1], [u1, yo, w1], [u0, yo, w1], farbe);
    F.quad([x1, y, z0], [x0, y, z0], [u0, yo, w0], [u1, yo, w0], farbe);
    F.quad([x1, y, z1], [x1, y, z0], [u1, yo, w0], [u1, yo, w1], farbe);
    F.quad([x0, y, z0], [x0, y, z1], [u0, yo, w1], [u0, yo, w0], farbe);
  }, DACH);
}
const rahmen = v => [-B - v, B + v, -T - v, v]; // Grundriss des Hauses, um v weiter

// ---- Die Wand: Erdgeschoss, Pilaster, Fenster und Gesims -------------------------------------------------------------------------------------------------
/** Die Fugen zwischen den Steinlagen von x0 bis x1, an den Bögen setzen sie aus. */
function fugen(b, x0, x1, boegen) {
  for (let i = 0; i < 9; i++) {
    const y = 0.72 + i * 0.63;
    let links = x0;
    for (const { x, w, h } of [...boegen, { x: x1, w: -0.7, h: 0 }]) {
      const [r, auf] = [w / 2 + 0.35, y - (h - w / 2)];
      const halb = auf <= 0 ? r : auf < r ? Math.sqrt(r * r - auf * auf) : -1;
      if (halb < 0) continue;
      if (x - halb - links > 0.05) b.F.rect((links + x - halb) / 2, y, 0.012, x - halb - links, 0.07, FARBE.fuge);
      links = x + halb;
    }
  }
}
/** Schmuck am Bogen: Rand aus Stein und der Schlussstein mit einem Kopf. */
function bogenrand(b, x, { w, h }, kopf) {
  const { F, lod } = b;
  const { stein, hell } = FARBE;
  F.extrude(streif(x, h - w / 2, w / 2, w / 2 + 0.3, lod ? 4 : 10), 0, 0.07, stein, lod ? EBEN : { bottom: true });
  F.box(x, h - 0.12, 0.09, 0.56, 0.95, 0.2, stein, VORN);
  if (!lod && kopf) F.ball(x, h + 0.38, 0.24, 0.2, hell, { ws: 5, hs: 4, sy: 1.25 });
}
function erdgeschoss(b) {
  const { F, G, lod } = b;
  const { stein, stufe, tief, nische, glas, gelb, weiss, hell } = FARBE;
  const n = lod ? 4 : 10;
  const vorn = [...ACHSEN].sort((p, q) => p - q).map(x => ({ x, ...(x ? BOGEN : TOR) }));
  // die Vorderwand mit neun offenen Bögen, dahinter die Halle
  const kerbe = ({ x, w, h }) => [[x - w / 2, 0], ...arch(x, w, 0, h, n).slice(2).reverse(), [x + w / 2, 0]];
  F.extrude([[-E, 0], ...vorn.flatMap(kerbe), [E, 0], [E, 6.55], [-E, 6.55]], -0.6, 0.3, stein);
  F.box(0, 0, (-3.3 - T) / 2, 2 * E, 6.55, T - 3.3, stein, { skip: 'tbf' });
  F.rect(0, 0, -3.3, 2 * E, 6.55, nische);
  for (const s of [-1, 1]) {
    F.box(s * (E - 0.3), 0, -1.95, 0.6, 6.55, 2.7, stein, { skip: 'tbkf' });
    F.box(s * 1.75, 0, -1.95, 0.5, 5.5, 2.7, nische, { skip: 'tbkf' });
    F.quad([s * 13 - 11, 0.42, -0.6], [s * 13 + 11, 0.42, -0.6], [s * 13 + 11, 0.42, -3.3], [s * 13 - 11, 0.42, -3.3], stufe);
  }
  F.quad([-E, 5.5, -3.3], [E, 5.5, -3.3], [E, 5.5, -0.6], [-E, 5.5, -0.6], nische);
  b.at(0, 0, 0.3, 0, () => { fugen(b, -E, E, vorn); for (const v of vorn) bogenrand(b, v.x, v, v.x); });
  b.at(0, 0, -3.3, 0, () => {
    // in der Mitte geht der Weg durch das Haus, sonst sitzen Fenster und Türen in der Halle
    F.extrude(arch(0, 2.5, 0, 4.6, n), 0, 0.014, tief, EBEN);
    F.extrude(arch(0, 1.3, 0, 2.7, n), 0, 0.028, hell, EBEN);
    for (const x of ACHSEN.slice(1)) {
      if (Math.abs(x) < 6) { F.extrude(arch(x, 1.9, 0.42, 3.9, n), 0, 0.014, tief, EBEN); continue; }
      F.box(x, 1.3, 0.03, 1.9, 2.5, 0.1, gelb, VORN);
      G.rect(x, 1.55, 0.085, 1.4, 2, glas, { licht: b.brennt(x, 3) });
      F.rect(x, 1.55, 0.097, 0.08, 2, weiss);
    }
  });
  for (const v of vorn) if (v.x) {
    F.box(v.x, 0, -0.25, v.w - 0.02, 0.42, 0.7, stufe, { skip: 'kb' });
    F.box(v.x, 0, 0.32, v.w - 0.02, 0.21, 0.44, stufe, { skip: 'kb' });
  }
  for (const s of [-1, 1]) b.at(s * E, 0, 0, (s * Math.PI) / 2, () => {
    const seite = SEITE.map(u => ({ x: s * u, ...BOGEN })).sort((p, q) => p.x - q.x);
    fugen(b, s > 0 ? -0.3 : -T, s > 0 ? T : 0.3, seite);
    for (const v of seite) {
      const offen = Math.abs(v.x) < 4;
      F.extrude(arch(v.x, v.w, 0, v.h, n), 0, 0.014, offen ? tief : nische, EBEN);
      bogenrand(b, v.x, v, false);
      if (offen) { for (const i of [0, 1]) F.box(v.x, 0, 0.2, 2.4 - i * 0.02, 0.21 * (i + 1), 0.8 - i * 0.4, stufe, { skip: 'kb' }); continue; }
      F.box(v.x, 1.3, 0.04, 1.8, 2.6, 0.12, gelb, VORN);
      G.rect(v.x, 1.55, 0.105, 1.35, 2.1, glas, { licht: b.brennt(v.x, 5) });
      F.rect(v.x, 1.55, 0.117, 0.08, 2.1, weiss);
    }
  });
  for (const [y, h, v] of [[6.5, 0.2, 0.42], [6.7, 0.24, 0.6]]) F.box(0, y, -T / 2, 2 * (B + v), h, T + 2 * v, stein, { bottom: true });
}
// Lagen eines Pilasters von unten nach oben: Fuß, Höhe, Breite, wie weit vor der Wand, Farbe
const LAGEN = [
  [6.9, 0.52, 2.35, 0.42, 'sockel'], [7.42, 0.25, 2.2, 0.34, 'sockel'], [7.67, 8.92, 2.1, 0.18, 'creme'], [7.67, 8.92, 1.62, 0.28, 'creme'],
  [16.55, 0.85, 1.9, 0.36, 'kapitell'], [17.36, 0.24, 2.3, 0.52, 'kapitell'],
  [17.6, 0.18, 2.16, 0.46, 'creme'], [17.78, 1.02, 1.8, 0.3, 'creme'], [18.78, 0.2, 1.98, 0.42, 'creme'], [18.98, 0.2, 2.18, 0.55, 'creme'], [19.18, 0.24, 2.42, 0.68, 'creme'],
];
const NAH = new Set([1, 5, 6, 8, 9]); // diese Lagen sieht man nur aus der Nähe
/** Die Schnecken des Kapitells und die Muschel dazwischen, um x. */
function schnecken(b, x) {
  const { F, lod } = b;
  const { kapitell, fuge, hell } = FARBE;
  if (lod) { F.box(x, 16.5, 0.235, 2.7, 0.88, 0.47, kapitell, VORN); return; }
  for (const s of [-1, 1]) {
    b.at(x + s * 0.92, 16.95, 0, 0, () => {
      F.extrude(circle(0.46, 12), 0.2, 0.47, kapitell, { caps: 'f', bottom: true });
      F.extrude(circle(0.31, 10), 0.47, 0.482, fuge, { ...EBEN, holes: [circle(0.22, 10)] });
      F.extrude(circle(0.11, 6), 0.47, 0.5, hell, { caps: 'f' });
    });
  }
  F.ball(x, 17.28, 0.5, 0.26, hell, { ws: 5, hs: 4, sz: 0.5 });
}
function pilaster(b, x) {
  for (const [i, [y, h, w, vor, farbe]] of LAGEN.entries()) if (!b.lod || !NAH.has(i)) b.F.box(x, y, vor / 2, w, h, vor, FARBE[farbe], VORN);
  schnecken(b, x);
}
/** Der Pilaster an der Ecke (sx, sz: welche) läuft um sie herum. */
function eckpfeiler(b, sx, sz) {
  const { F } = b;
  for (const [i, [y, h, w, vor, farbe]] of LAGEN.entries()) {
    if (b.lod && NAH.has(i)) continue;
    const a = w / 2 + 1.05 + vor;
    F.box(sx * (B + vor - a / 2), y, sz > 0 ? vor - a / 2 : -T - vor + a / 2, a, h, a, FARBE[farbe], { bottom: true });
  }
}
/** Ein Fenster der Wand: Rahmen in Ocker, weiße Sprossen. stock 1: mit Brüstung und Aufsatz, stock 2: schlicht, stock 3: klein. */
function fenster(b, x, stock, wo) {
  const { F, G, lod } = b;
  const { gelb, weiss, glas, hell, sockel } = FARBE;
  const [y, w, h, quer] = [null, [7.5, 1.4, 2.5, 3], [12.45, 1.4, 2.5, 3], [17.32, 1.36, 1.1, 1]][stock];
  F.box(x, y - 0.27, 0.05, w + 0.56, h + 0.54, 0.14, gelb, VORN);
  if (!lod) F.box(x, y - 0.36, 0.08, w + 0.74, 0.12, 0.2, gelb, VORN);
  for (const s of [-1, 1]) G.rect(x + s * (w / 4), y, 0.132, w / 2 - 0.03, h, glas, { licht: b.brennt(wo, y) });
  F.rect(x, y, 0.145, 0.12, h, weiss);
  for (let i = 1; i <= (lod ? 1 : quer); i++) F.rect(x, y + (h * i) / ((lod ? 1 : quer) + 1) - 0.04, 0.142, w, 0.08, weiss);
  if (stock !== 1) return;
  F.box(x, 6.92, 0.045, 1.8, 0.24, 0.09, sockel, VORN);
  if (lod) { F.box(x, 10.26, 0.08, 1.5, 1.15, 0.16, gelb, VORN); return; }
  // der Aufsatz: über dem Fenster ein Gesims, das sich über dem Rundbild hebt
  F.box(x, 10.26, 0.07, 1.36, 0.86, 0.14, gelb, VORN);
  for (const s of [-1, 1]) F.box(x + s * 0.86, 10.96, 0.13, 0.5, 0.16, 0.26, gelb, VORN);
  F.extrude(streif(x, 10.8, 0.56, 0.72, 8, 0.24, Math.PI - 0.24), 0, 0.26, gelb, { bottom: true });
  F.extrude(circle(0.44, 12, x, 10.76), 0.13, 0.18, hell, { caps: 'f', bottom: true });
  F.ball(x, 10.78, 0.18, 0.21, hell, { ws: 5, hs: 4, sy: 1.25 });
}
function stockwerke(b) {
  const { F, lod } = b;
  const { rot, creme, band } = FARBE;
  F.box(0, 6.8, -T / 2, 2 * B, 12.8, T, rot, { skip: 'tb' });
  F.box(0, 6.8, MITTE / 2, 7.76, 12.8, MITTE, rot, { skip: 'ktb' });
  for (const [i, x] of ACHSEN.entries()) for (const stock of [1, 2, 3]) {
    if (!i) { if (stock > 1) b.at(0, 0, MITTE, 0, () => fenster(b, 0, stock, 3)); } else fenster(b, x, stock, i * 5 + stock);
  }
  for (const x of PFEILER) pilaster(b, x);
  b.at(0, 0, MITTE, 0, () => { for (const x of [-2.8, 2.8]) pilaster(b, x); });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) eckpfeiler(b, sx, sz);
    b.at(sx * 23.15, 0, 0, 0, () => schnecken(b, 0));
    b.at(sx * B, 0, 0, (sx * Math.PI) / 2, () => {
      schnecken(b, sx * 1.05);
      for (const u of [5.65, 10.35, 15.05]) pilaster(b, sx * u);
      for (const [i, u] of SEITE.entries()) for (const stock of [1, 2, 3]) fenster(b, sx * u, stock, i * 11 + stock * 3 + sx);
    });
  }
  // das Hauptgesims: fünf Lagen, jede ragt weiter vor, über der Mitte noch ein Stück
  for (const [y, h, v] of [[18.78, 0.22, 0.12], [19, 0.42, 0.24], [19.42, 0.3, 0.72], [19.72, 0.3, 0.84], [20.02, 0.4, 0.98]]) {
    F.box(0, y, -T / 2, 2 * (B + v), h, T + 2 * v, creme, { bottom: true, skip: y > 20 ? '' : 't' });
    F.box(0, y + 0.004, (v + 0.2) / 2, 8.1 + v / 2, h - 0.008, v + 0.2, creme, VORN);
  }
  b.dach(() => { F.box(0, 20.4, -T / 2, 2 * (B + 1.04), 0.13, T + 2.08, band, { bottom: true }); F.box(0, 20.39, 0.6, 8.8, 0.12, 1.26, band, { bottom: true }); });
  // zwei Fallrohre mit Trichter neben den Pilastern
  if (!lod) for (const x of [-9.2, 9.2]) { F.rod([x, 6.9, 0.16], [x, 19, 0.16], 0.08, band, { seg: 5 }); F.rod([x, 19, 0.16], [x, 19.5, 0.95], 0.08, band, { seg: 5 }); F.frust(x, 19.5, 1.02, 0.22, 0.22, 0.5, 0.4, 0.55, band, { bottom: true }); F.rod([x, 6.95, 0.7], [x, 0.1, 0.4], 0.08, band, { seg: 5 }); F.rod([x, 6.95, 0.7], [x, 7.2, 0.16], 0.08, band, { seg: 5 }); }
}

// ---- Die Mitte: Balkon auf vier Säulen, Balkontür mit Wappen, die kleine blaue Uhr ---------------------------------------------------------------------------
/** Grundriss des Balkons: an den Seiten gerade, in der Mitte nach vorn gewölbt. e: rundum weiter. */
const balkon = (e) => [[-3.7 - e, 0.1], [3.7 + e, 0.1], [3.7 + e, 1.72 + e], [2, 1.76 + e], [1.05, 2.02 + e], [0, 2.12 + e], [-1.05, 2.02 + e], [-2, 1.76 + e], [-3.7 - e, 1.72 + e]];
function mitte(b) {
  const { F, G, lod } = b;
  const { stein, fuge, hell, gelb, weiss, glas, tief, blau, ziffer, gold } = FARBE;
  const n = lod ? 4 : 10;
  for (const s of [-1, 1]) {
    F.box(s * 2.93, 0, 0.98, 1.9, 1, 1.4, stein, { skip: 'kb' });
    F.box(s * 2.93, 1, 0.42, 1.7, 4.9, 0.3, stein, { skip: 'ktb' });
    for (const x of [2.47, 3.4]) {
      F.cyl(s * x, 1, 1.15, 0.38, 0.35, 4.3, stein, { seg: lod ? 6 : 12, top: false });
      if (!lod) for (let i = 1; i < 7; i++) F.cyl(s * x, 1 + i * 0.6, 1.15, 0.385, 0.385, 0.07, fuge, { seg: 12, top: false });
      F.box(s * x, 5.25, 1.15, 0.88, 0.3, 0.88, stein, { bottom: true });
    }
  }
  prism(F, balkon(0), 5.55, 6.2, stein, { bottom: true, top: false });
  prism(F, balkon(0.12), 6.2, 6.62, stein, { bottom: true });
  prism(F, balkon(0.25), 6.62, 6.98, stein, { bottom: true });
  // die Brüstung: an den Seiten geschlossen, vorn mit Balustern
  for (const s of [-1, 1]) {
    F.box(s * 2.92, 6.98, 1.6, 1.5, 0.86, 0.26, stein, { skip: 'b' });
    F.box(s * 3.55, 6.98, 0.8, 0.26, 0.86, 1.35, stein, { skip: 'bf' });
  }
  if (lod) F.box(0, 6.98, 1.85, 4.4, 0.86, 0.16, stein, { skip: 'b' });
  else for (let i = -5; i <= 5; i++) { const [x, z] = [i * 0.38, 1.98 - 0.075 * i * i * 0.144 * 3.4 - 0.12]; F.lathe(x, 6.98, z, [[0.1, 0], [0.13, 0.28], [0.06, 0.62], [0.11, 0.87]], hell, { seg: 6 }); }
  const rand = [[-3.8, 0.1], [-3.8, 1.8], [-2, 1.8], [-1.05, 2.05], [0, 2.14], [1.05, 2.05], [2, 1.8], [3.8, 1.8], [3.8, 0.1], [3.4, 0.1], [3.4, 1.42], [2, 1.42], [1.05, 1.64], [0, 1.74], [-1.05, 1.64], [-2, 1.42], [-3.4, 1.42], [-3.4, 0.1]];
  prism(F, rand, 7.84, 8.02, stein, { bottom: true });
  b.at(0, 0, MITTE, 0, () => {
    // die Balkontür: Bogen zwischen zwei Pfosten, darüber ein Gesims
    F.box(0, 6.98, 0.05, 3.5, 3.9, 0.1, gelb, VORN);
    for (const s of [-1, 1]) { F.box(s * 1.24, 6.98, 0.12, 0.52, 3.6, 0.24, gelb, VORN); F.box(s * 1.36, 10.5, 0.16, 0.84, 0.3, 0.32, gelb, VORN); }
    F.extrude(streif(0, 10.5, 0.92, 1.16, n), 0, 0.26, gelb, { bottom: true });
    G.extrude(arch(0, 1.76, 7, 4.36, n), 0.1, 0.114, glas, { ...EBEN, licht: true });
    F.rect(0, 7, 0.13, 0.12, 4.3, weiss);
    for (const y of lod ? [9.2] : [8, 8.6, 9.2, 9.8, 10.44]) F.rect(0, y, 0.127, 1.76, y > 9 && y < 9.5 ? 0.2 : 0.08, weiss);
    // das Wappen mit Krone und zwei Putten
    F.extrude(outward([[-0.75, 12.2], [-0.5, 11.72], [0, 11.5], [0.5, 11.72], [0.75, 12.2], [0.95, 13.1], [0.6, 13.35], [-0.6, 13.35], [-0.95, 13.1]]), 0, 0.3, hell, { caps: 'f', bottom: true });
    F.extrude(circle(1, lod ? 8 : 14).map(([p, q]) => [p * 0.4, 12.4 + q * 0.5]), 0.3, 0.33, tief, { caps: 'f' });
    F.box(0, 13.3, 0.14, 1.1, 0.3, 0.28, hell, VORN);
    if (!lod) for (const s of [-1, 1]) { F.ball(s * 0.95, 12.95, 0.2, 0.34, hell, { ws: 7, hs: 5, sz: 0.6 }); figur(b, s * 1.45, 11.3, 0.3, 1.7, hell); strebe(b, s * 1.4, 12.2, s * 0.8, 12.6, hell, 0.2); }
    // die blaue Uhr
    b.at(0, 16.12, 0, 0, () => {
      const m = lod ? 8 : 20;
      F.extrude(circle(0.96, m), 0, 0.09, blau, { caps: 'f', bottom: true });
      F.extrude(circle(0.56, m), 0.09, 0.1, weiss, EBEN);
      if (lod) return;
      for (let i = 0; i < 12; i++) b.xf([0, 0, 0], [0, 0, (-i * Math.PI) / 6], 1, () => F.rect(0, 0.64, 0.102, i % 3 ? 0.07 : 0.14, 0.22, weiss));
      // der schwarze Adler
      F.extrude(outward([[0, 0.34], [0.09, 0.2], [0.4, 0.3], [0.32, -0.08], [0.12, -0.06], [0.16, -0.36], [-0.16, -0.36], [-0.12, -0.06], [-0.32, -0.08], [-0.4, 0.3], [-0.09, 0.2]]), 0.1, 0.112, ziffer, EBEN);
      b.at(0, 0, 0.115, 0, () => { strebe(b, 0, 0, 0.42, 0.5, gold, 0.06); strebe(b, 0, 0, -0.36, -0.2, gold, 0.07); });
    });
  });
}

// ---- Der Giebel mit der astronomischen Uhr und der Justitia --------------------------------------------------------------------------------------------------
/** Die große Uhr um (0, 0): goldener Rand, brauner Ring mit den Tierkreisbildern, schwarzer Ring mit goldenen Ziffern, in der Mitte weiß mit rotem Bild. */
function sternenuhr(b) {
  const { F, lod } = b;
  const { gold, tierkreis, ziffer, weiss, hell, rot, stufe } = FARBE;
  const m = lod ? 12 : 32;
  F.extrude(circle(2.1, m), 0, 0.12, gold, { caps: 'f', bottom: true });
  F.extrude(circle(2, m), 0.12, 0.13, tierkreis, EBEN);
  F.extrude(circle(1.5, m), 0.13, 0.142, ziffer, EBEN);
  F.extrude(circle(0.94, m), 0.142, 0.154, weiss, EBEN);
  F.extrude(outward([[-0.5, 0.3], [-0.2, 0.46], [0.1, 0.3], [0.5, 0.12], [0.56, -0.22], [0.2, -0.5], [-0.1, -0.24], [-0.46, -0.2]]), 0.154, 0.165, rot, EBEN);
  if (!lod) for (let i = 0; i < 12; i++) b.xf([0, 0, 0], [0, 0, (-i * Math.PI) / 6], 1, () => {
    for (const u of i % 3 === 0 ? [-0.13, 0, 0.13] : [-0.07, 0.07]) F.rect(u, 1.02, 0.15, 0.075, 0.4, gold);
    b.xf([0, 0, 0], [0, 0, Math.PI / 12], 1, () => F.rect(0, 1.52, 0.138, 0.05, 0.46, gold));
    // ein Tierbild: Rumpf, Kopf und Beine
    F.rect(0, 1.7, 0.14, 0.36, 0.14, hell);
    F.rect(0.2, 1.78, 0.144, 0.13, 0.13, hell);
    for (const u of [-0.13, 0.11]) F.rect(u, 1.6, 0.14, 0.06, 0.12, hell);
  });
  else for (let i = 0; i < 4; i++) b.xf([0, 0, 0], [0, 0, (i * Math.PI) / 2], 1, () => F.rect(0, 1.02, 0.15, 0.3, 0.4, gold));
  b.at(0, 0, 0.145, 0, () => strebe(b, -0.5, -0.28, 1.2, 0.72, stufe, 0.08)); // der Zeiger vor allen Scheiben
  F.extrude(circle(0.19, lod ? 5 : 8, 1.3, 0.8), 0.155, 0.195, gold, { caps: 'f' });
  F.extrude(circle(0.24, lod ? 5 : 8, -1.72, -0.72), 0.16, 0.185, gold, { caps: 'f' });
  F.extrude(circle(0.16, 6, -0.62, -0.1), 0.166, 0.19, gold, { caps: 'f' });
}
/** Weißer Adler am Rand des Giebels: Kopf nach außen, der Flügel zeigt zur Mitte. */
function adler(b, s, y, z) {
  const { F, lod } = b;
  const { marmor } = FARBE;
  const p = (pts) => outward(pts.map(([u, v]) => [s * u, y + v]));
  F.extrude(p([[2.9, 0], [3.5, 0], [3.78, 0.5], [3.7, 0.95], [3.35, 0.9], [2.9, 0.45]]), z - 0.32, z + 0.28, marmor, { bottom: true });
  F.extrude(p([[3.5, 0.55], [3.2, 1.35], [2.6, 1.28], [1.7, 0.95], [1.35, 0.55], [2.1, 0.42], [2.9, 0.1]]), z - 0.16, z + 0.16, marmor, { bottom: true });
  F.ball(s * 3.74, y + 1.08, z, 0.25, marmor, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
  if (!lod) F.rod([s * 3.9, y + 1.08, z], [s * 4.12, y + 0.94, z], 0.08, marmor, { seg: 4, r1: 0.02 });
}
/** Justitia: der rechte Arm hebt das dunkle Schwert, am linken hängt die Waage. */
function justitia(b, y, z) {
  const { F, lod } = b;
  const { marmor, klinge } = FARBE;
  const seg = lod ? 4 : 6;
  F.frust(0, y, z, 1.05, 0.9, 0.74, 0.6, 1.75, marmor, { skip: 'b' });
  F.frust(0, y + 1.74, z, 0.7, 0.54, 0.92, 0.56, 0.86, marmor, { skip: 'b' });
  F.rod([0, y + 2.5, z], [0, y + 2.86, z], 0.15, marmor, { seg });
  F.ball(0, y + 3.04, z, 0.29, marmor, { ws: seg + 2, hs: seg, sy: 1.15 });
  F.rod([-0.38, y + 2.42, z], [-0.92, y + 2.5, z + 0.1], 0.14, marmor, { seg });
  F.rod([-0.92, y + 2.5, z + 0.1], [-0.74, y + 3.26, z + 0.2], 0.12, marmor, { seg });
  F.rod([-0.86, y + 3.2, z + 0.2], [0.98, y + 3.66, z + 0.2], 0.07, klinge, { seg: 4 });
  F.rod([-0.62, y + 3.06, z + 0.2], [-0.68, y + 3.46, z + 0.2], 0.05, klinge, { seg: 4 });
  F.rod([0.4, y + 2.4, z], [0.72, y + 1.7, z + 0.1], 0.13, marmor, { seg });
  F.rod([0.72, y + 1.7, z + 0.1], [1.2, y + 1.52, z + 0.2], 0.11, marmor, { seg });
  F.rod([0.86, y + 1.36, z + 0.2], [1.74, y + 1.36, z + 0.2], 0.035, klinge, { seg: 4 });
  for (const x of [0.92, 1.68]) b.dach(() => F.cyl(x, y + 0.98, z + 0.2, 0.08, 0.24, 0.13, klinge, { seg: seg + 2 }));
  if (!lod) for (const x of [0.92, 1.68]) F.rod([x, y + 1.1, z + 0.2], [x, y + 1.36, z + 0.2], 0.02, klinge, { seg: 3 });
}
/** Vase auf dem Sockel neben dem Giebel. */
function vase(b, x, y, z) {
  const { F, lod } = b;
  F.lathe(x, y, z, [[0.42, 0], [0.42, 0.14], [0.16, 0.3], [0.2, 0.5], [0.62, 1], [0.68, 1.3], [0.5, 1.4], [0.24, 1.62], [0.14, 1.74], [0.17, 1.9], [0, 2.06]], FARBE.marmor, { seg: lod ? 6 : 12 });
  if (!lod) for (const s of [-1, 1]) { F.rod([x + s * 0.6, y + 1.02, z], [x + s * 0.92, y + 1.2, z], 0.06, FARBE.marmor, { seg: 4 }); F.rod([x + s * 0.92, y + 1.2, z], [x + s * 0.64, y + 1.36, z], 0.06, FARBE.marmor, { seg: 4 }); }
}
const [GZ, UHR] = [0.86, 24.4]; // Vorderseite des Giebels und Mitte der Uhr
const SCHWUNG = [[4, 25.1], [4.06, 23.9], [4.24, 23], [4.62, 22.2], [5.2, 21.54], [6, 21.06], [7, 20.84]];
function giebel(b) {
  const { F, G, lod } = b;
  const { rot, creme, band, glas, weiss } = FARBE;
  const n = lod ? 6 : 14;
  // der Mittelteil reicht nach hinten bis in das Dach
  F.box(0, 20.42, (GZ - 5) / 2, 8, 5.3, GZ + 5, creme, { skip: 'tb' });
  F.extrude(streif(0, UHR, 0, 2.62, n, 0.42, Math.PI - 0.42).filter((_, i) => i <= n + 1), -5.8, GZ, creme, { caps: 'f', sides: false });
  b.at(0, 0, GZ, 0, () => {
    F.extrude(outward([[-2.25, 20.55], [2.25, 20.55], [2.25, UHR], ...Array.from({ length: n - 1 }, (_, i, a = ((i + 1) / n) * Math.PI) => [2.25 * Math.cos(a), UHR + 2.25 * Math.sin(a)]), [-2.25, UHR]]), 0, 0.02, rot, EBEN);
    for (const s of [-1, 1]) F.rect(s * 3.06, 21, 0.014, 0.26, 3.8, rot);
    F.box(0, 20.84, 0.06, 1.7, 1.3, 0.12, creme, VORN);
    for (const s of [-1, 1]) G.rect(s * 0.36, 20.98, 0.132, 0.64, 1.02, glas, { licht: false });
    F.rect(0, 20.98, 0.14, 0.1, 1.02, weiss);
    b.at(0, UHR, 0.02, 0, () => sternenuhr(b));
    // Gesims: neben der Uhr gerade, darüber im Bogen
    for (const s of [-1, 1]) F.box(s * 3.36, 25.5, 0.12, 1.66, 0.34, 0.26, creme, VORN);
    F.extrude(streif(0, UHR, 2.3, 2.66, n, 0.42, Math.PI - 0.42), 0, 0.3, creme, { bottom: true });
  });
  b.dach(() => {
    for (const s of [-1, 1]) F.box(s * 3.4, 25.84, (GZ - 4.6) / 2, 1.72, 0.12, GZ + 5.4, band, { bottom: true });
    F.extrude(streif(0, UHR, 2.62, 2.78, n, 0.5, Math.PI - 0.5), -5.8, GZ + 0.36, band, { bottom: true });
  });
  for (const s of [-1, 1]) {
    const an = (pts) => outward(pts.map(([x, y]) => [s * x, y]));
    F.extrude(an([[3.98, 20.42], ...SCHWUNG.toReversed().map(([x, y]) => [x, y]).toSpliced(0, 0, [7, 20.42])]), -2.6, GZ - 0.02, creme, { bottom: false });
    F.extrude(an([[4.14, 20.62], [6.25, 20.62], [5.5, 20.96], [4.86, 21.5], [4.42, 22.2], [4.18, 22.9]]), GZ - 0.02, GZ, rot, EBEN);
    b.dach(() => F.extrude(an([...SCHWUNG, ...SCHWUNG.map(([x, y]) => [x + 0.08, y + 0.1]).reverse()]), -2.7, GZ + 0.1, band, { bottom: true }));
    b.dach(() => F.box(s * 7.95, 20.5, GZ - 0.7, 1.9, 0.42, 1.3, band));
    vase(b, s * 8.2, 20.92, GZ - 0.7);
    adler(b, s, 25.96, GZ - 0.5);
  }
  F.box(0, 27.04, GZ - 0.7, 1.5, 0.34, 1.1, creme, { skip: 'b' });
  justitia(b, 27.38, GZ - 0.7);
}

// ---- Das Dach ------------------------------------------------------------------------------------------------------------------------------------------------
/** Dachreiter hinter dem Giebel: acht Pfosten, Glocke, grüne Haube mit Spitze und Stern. */
function dachreiter(b, y, z) {
  const { F, lod } = b;
  const { holz, haube, klinge } = FARBE;
  const n = lod ? 6 : 8;
  F.box(0, y - 1.2, z, 2.6, 2.1, 2.6, holz, { skip: 'b' });
  b.dach(() => F.cyl(0, y + 0.88, z, 1.5, 1.4, 0.2, haube, { seg: n, bottom: true }));
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; F.rod([Math.cos(a) * 1.12, y + 1.06, z + Math.sin(a) * 1.12], [Math.cos(a) * 1.12, y + 3.12, z + Math.sin(a) * 1.12], 0.13, holz, { seg: 4 }); }
  if (!lod) F.rod([0, y + 2.45, z], [0, y + 3.2, z], 0.07, klinge, { seg: 4 });
  if (!lod) F.lathe(0, y + 1.7, z, [[0.5, 0], [0.4, 0.2], [0.3, 0.6], [0.1, 0.78], [0, 0.8]], klinge, { seg: 8, bottom: true });
  b.dach(() => {
    F.lathe(0, y + 3.1, z, [[1.62, 0], [1.6, 0.2], [1.34, 0.34], [1.36, 0.9], [1.1, 1.42], [0.6, 1.72], [0.24, 1.98], [0.1, 3]], haube, { seg: n, bottom: true });
    F.rod([0, y + 6, z], [0, y + 8, z], 0.06, klinge, { seg: 4 });
    F.ball(0, y + 6.3, z, 0.34, klinge, { ws: 7, hs: 5 });
    F.ball(0, y + 7.6, z, 0.17, klinge, { ws: 5, hs: 4 });
  });
}
function dach(b) {
  const { F, G, lod } = b;
  const { dach: ziegel, band, glas, holz } = FARBE;
  const STUFEN = [[0.98, 20.52], [-0.3, 21.6], [-1.55, 23.5], [-2.3, 25.4]];
  for (let i = 0; i < 3; i++) mantel(b, rahmen(STUFEN[i][0]), STUFEN[i][1], rahmen(STUFEN[i + 1][0]), STUFEN[i + 1][1], ziegel);
  // das dunkle Band am Knick
  const v = -1.96;
  b.dach(() => F.box(0, 25.36, -T / 2, 2 * (B + v), 0.42, T + 2 * v, band, { bottom: true }));
  mantel(b, rahmen(-2), 25.8, [-14.5, 14.5, -T / 2 - 0.02, -T / 2 + 0.02], 29.2, ziegel);
  b.dach(() => F.box(0, 29.1, -T / 2, 29.2, 0.2, 0.3, band, { bottom: true }));
  // Dachfenster: vorn vier kleine Luken, an den Seiten zwei Gauben
  for (const x of [-17.6, -13.2, 12, 20]) b.at(x, 22.62, -0.9, 0, () => b.xf([0, 0, 0], [-0.98, 0, 0], 1, () => { b.dach(() => F.box(0, -0.42, 0, 0.8, 0.9, 0.22, band, { bottom: true })); G.rect(0, -0.34, 0.122, 0.62, 0.74, glas, { licht: false }); }));
  for (const s of [-1, 1]) for (const u of [6.2, 14.2]) b.at(s * (B - 0.62), 22.3, -u, (s * Math.PI) / 2, () => {
    F.box(0, 0, -0.9, 1.15, 1.1, 1.9, holz, { bottom: true });
    if (!lod) G.rect(0, 0.2, 0.064, 0.76, 0.76, glas, { licht: false });
    b.dach(() => F.extrude([[-0.85, 1.06], [0.85, 1.06], [0.7, 1.26], [-0.7, 1.26]], -2.3, 0.3, holz, { bottom: true }));
  });
  dachreiter(b, 29.3, -T / 2);
}

export const rathausWindsheim = bauwerk(45.6, 18.6, 34.4, b => {
  platzpflaster(b.F, -22.8, 22.8, 0, -19.4);
  b.xf([0, 0, 0], [0, 0, 0], S, () => {
    erdgeschoss(b);
    stockwerke(b);
    mitte(b);
    giebel(b);
    dach(b);
  });
});

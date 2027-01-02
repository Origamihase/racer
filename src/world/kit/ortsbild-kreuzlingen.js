// Kreuzlingen, das ehemalige Kloster am Südhof, wie man es hinter dem Klosterhofbrunnen sieht: links der Südflügel mit seinem glatten Giebel,
// quer dahinter der lange Flügel mit dem Portal von 1761 und den grünen Läden. Dazu die Klosterkirche St. Ulrich mit Turm und Kapelle von Norden.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, grow, loft, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';

const S = 0.9;
const FARBE = {
  putz: mix(FASSADE.weiss, FASSADE.frost, 0.6), stein: mix(FASSADE.zink, FASSADE.muschel, 0.18), hell: mix(FASSADE.kiesel, FASSADE.nebel, 0.5), sockel: mix(FASSADE.zink, FASSADE.blech, 0.42),
  portal: mix(mix(STEIN.grauwacke, STEIN.granit, 0.4), STEIN.bruch, 0.2), profil: mix(STEIN.bruch, P.stone, 0.25), wappen: mix(mix(STEIN.bruch, STEIN.schiefer, 0.4), STEIN.tuff, 0.12), stufe: mix(STEIN.granit, FASSADE.zink, 0.4),
  laden: mix(mix(LACK.tanne, P.petrol, 0.55), P.ink, 0.12), lamelle: mix(mix(LACK.tanne, P.petrol, 0.65), P.ink, 0.5), holz: HOLZ.weiss, glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tuer: mix(mix(LACK.weinrot, HOLZ.laerche, 0.5), HOLZ.schwarz, 0.3),
  fuellung: mix(mix(LACK.weinrot, HOLZ.laerche, 0.55), HOLZ.schwarz, 0.55), ziegel: mix(mix(DECKE.braun, DECKE.pech, 0.6), P.ink, 0.22), first: mix(DECKE.braun, DECKE.pech, 0.45), wange: mix(mix(DECKE.dunkelrot, HOLZ.laerche, 0.45), DECKE.pech, 0.3), rinne: mix(DECKE.blechgruen, P.ink, 0.45),
  rohr: mix(FASSADE.stahl, DECKE.blechgruen, 0.3), eisen: mix(P.darkMetal, P.ink, 0.6), gold: P.gold, licht: LACK.sonne, rasen: P.grass[1], kies: mix(FASSADE.kalk, FASSADE.zink, 0.5), kugelbaum: mix(P.fir, P.crown[2], 0.45), topf: mix(STEIN.granit, STEIN.bruch, 0.4),
  quader: mix(mix(STEIN.granit, FASSADE.zink, 0.35), STEIN.bruch, 0.12), kupfer: mix(DECKE.kupfer, P.patina, 0.3), kupferdunkel: mix(mix(DECKE.kupfer, P.patina, 0.5), P.ink, 0.4), schall: mix(mix(LACK.weinrot, HOLZ.ochsenblut, 0.4), P.ink, 0.18), schalldunkel: mix(HOLZ.ochsenblut, P.ink, 0.6),
  uhr: mix(P.marine, P.signBlue, 0.45), blei: mix(mix(P.glassDark, FASSADE.anthrazit, 0.6), P.ink, 0.15), steg: mix(FASSADE.blech, FASSADE.zink, 0.4),
};
const FLACH = { caps: 'f', sides: false };

// ---- Das Kloster --------------------------------------------------------------------------------------------------------------------------
const [XL, XI, XR] = [-25.2, -14.4, 25.3]; // Außenwand und Hofwand des Südflügels, rechtes Ende des Portalflügels
const [ZF, ZV, ZH] = [2.4, -7.2, -18]; // Giebelwand des Südflügels, Hofwand und Rückwand des Portalflügels
const [CX, CZ] = [(XL + XI) / 2, (ZV + ZH) / 2]; // unter diesen Linien laufen die Firste
const HALB = 5.4;
const TRAUFE = 12.6;
const DACH = [[0, 20.8], [4.4, 14.42], [5.95, TRAUFE]]; // Querschnitt: Abstand vom First, Höhe; über der Traufe wird es flacher
const [UNTEN, MITTE, OBEN] = [1.9, 6.2, 9.95]; // so hoch liegen die Fensterbänke
const ACHSEN = Array.from({ length: 10 }, (_, i) => -12.4 + i * 3.95);
const TOR = ACHSEN[5];

/**
 * Fenster mit weißen Sprossen: zwei Flügel, darüber ein Oberlicht. o.laeden: grüne Läden daneben, sonst steht ringsum ein breites graues Gewände.
 * Die Sprossen stehen 3 cm vor dem Glas: Die Karte zieht Glas zwei Tiefenstufen vor (FRONT in citycore.js), in 200 m sind das 1 cm.
 */
function fenster(b, x, y, w, h, o = {}) {
  const { F, G, lod } = b;
  const { stein, hell, holz, glas, laden, lamelle, eisen } = FARBE;
  const { laeden, gitter } = o;
  const r = laeden ? 0.1 : 0.2;
  F.box(x, y - r, 0.03, w + 2 * r, h + 2 * r, 0.08, laeden ? hell : stein, { skip: 'k', bottom: true });
  F.box(x, y - r - 0.12, 0.08, w + 2 * r + 0.22, 0.13, 0.2, stein, { skip: 'k', bottom: true });
  F.rect(x, y, 0.09, w, h, holz);
  const licht = b.brennt(x, y);
  const [gw, gh] = [w - 0.14, h - 0.14];
  if (lod) for (const s of [-1, 1]) G.rect(x + s * gw * 0.26, y + 0.07, 0.11, gw * 0.45, gh, glas, { licht });
  else {
    G.rect(x, y + 0.07, 0.105, gw, gh, glas, { licht });
    F.rect(x, y + 0.05, 0.14, 0.13, gh + 0.03, holz);
    for (const s of [-1, 1]) F.rect(x + s * gw * 0.27, y + 0.06, 0.14, 0.04, gh, holz);
    F.rect(x, y + h * 0.7, 0.142, gw + 0.04, 0.1, holz);
    for (const t of [0.26, 0.48]) F.rect(x, y + h * t, 0.142, gw, 0.04, holz);
  }
  if (laeden) for (const s of [-1, 1]) {
    const m = x + s * (w / 2 + 0.44);
    F.box(m, y - 0.06, 0.05, 0.64, h + 0.12, 0.07, laden, { skip: 'k', bottom: true });
    F.rect(m, y + 0.06, 0.105, 0.44, h - 0.12, lamelle);
  }
  if (gitter && !lod) {
    for (let i = 0; i < 6; i++) F.rect(x + (i / 5 - 0.5) * (w + 0.3), y - 0.12, 0.2, 0.035, h + 0.24, eisen);
    for (const t of [0.02, 0.33, 0.66, 0.98]) F.rect(x, y - 0.1 + (h + 0.16) * t, 0.205, w + 0.36, 0.035, eisen);
  }
}
/** Schleppgaube auf dem Dach: x Mitte, sie steht 4,6 m vor dem First; +z zeigt zur Traufe. */
function gaube(b, x) {
  const { F, G, lod } = b;
  const { wange, holz, glas, ziegel } = FARBE;
  const dach = d => 20.8 - 1.45 * d;
  const [vorn, ende] = [4.62, 2.72];
  const [y0, y1] = [dach(vorn) - 0.05, 15.6];
  const oben = d => y1 + 0.62 * (vorn - d);
  for (const s of [-1, 1]) {
    const p = [[x + s * 0.82, y0, vorn], [x + s * 0.82, y1 - 0.07, vorn], [x + s * 0.82, dach(ende) - 0.05, ende]];
    F.tri(...(s > 0 ? [p[0], p[2], p[1]] : p), wange);
  }
  F.rect(x, y0, vorn, 1.64, y1 - 0.07 - y0, wange);
  F.rect(x, y0 + 0.2, vorn + 0.02, 1.28, 1.08, holz);
  for (const s of [-1, 1]) G.rect(x + s * 0.31, y0 + 0.27, vorn + 0.035, 0.5, 0.94, glas, { licht: b.brennt(x, 14) });
  if (!lod) F.rect(x, y0 + 0.74, vorn + 0.07, 1.2, 0.05, holz);
  F.box(x, y1 - 0.09, vorn + 0.07, 1.9, 0.1, 0.18, wange, { skip: 'kt', bottom: true });
  const [a, e] = [vorn + 0.2, ende - 0.25];
  b.dach(() => F.quad([x - 0.98, oben(a), a], [x + 0.98, oben(a), a], [x + 0.98, oben(e), e], [x - 0.98, oben(e), e], ziegel));
  for (const s of [-1, 1]) { const q = [[x + s * 0.98, oben(a) - 0.12, a], [x + s * 0.98, oben(a), a], [x + s * 0.98, oben(e), e]]; F.tri(...(s > 0 ? [q[0], q[2], q[1]] : q), wange); }
}
/** Das Dach über beiden Flügeln; im Winkel des Hofs treffen sie sich in einer Kehle. */
function klosterdach(b) {
  const { F, lod } = b;
  const { ziegel, first } = FARBE;
  const [zo, xo] = [ZF + 0.32, XR + 0.32];
  b.dach(() => {
    for (let i = 0; i + 1 < DACH.length; i++) {
      const [[o, yo], [u, yu]] = [DACH[i], DACH[i + 1]];
      F.quad([CX + u, yu, CZ + u], [xo, yu, CZ + u], [xo, yo, CZ + o], [CX + o, yo, CZ + o], ziegel);
      F.quad([xo, yu, CZ - u], [CX - u, yu, CZ - u], [CX - o, yo, CZ - o], [xo, yo, CZ - o], ziegel);
      F.quad([CX + u, yu, zo], [CX + u, yu, CZ + u], [CX + o, yo, CZ + o], [CX + o, yo, zo], ziegel);
      F.quad([CX - u, yu, CZ - u], [CX - u, yu, zo], [CX - o, yo, zo], [CX - o, yo, CZ - o], ziegel);
    }
    if (lod) return;
    F.box((CX + xo) / 2, 20.7, CZ, xo - CX, 0.2, 0.3, first, { skip: 'b' });
    F.box(CX, 20.7, (CZ + zo) / 2 + 0.1, 0.3, 0.2, zo - CZ - 0.2, first, { skip: 'bk' });
  });
}
/** Giebelwand unter dem Dach, Breite wie der Flügel, mit dem hellen Band unter den Ziegeln. */
function giebelwand(b) {
  const { F } = b;
  const { putz, hell, stein, sockel } = FARBE;
  const rand = (t, u = 0) => DACH.map(([d, y]) => [d + u, y - t]);
  const voll = [[HALB, 0], [HALB, 12.9], [4.4, 14.28], [0, 20.64]];
  F.extrude([...voll.map(([x, y]) => [x, y]), ...voll.slice(0, -1).map(([x, y]) => [-x, y]).reverse()], -0.3, 0, putz, FLACH);
  // das Band: außen folgt es dem Dach, innen liegt es 45 cm tiefer
  const [a, i] = [rand(0.03), rand(0.62)];
  for (const s of [-1, 1]) {
    const p = [...a, ...i.reverse()].map(([x, y]) => [s * x, y]);
    F.extrude(s > 0 ? p.reverse() : p, 0, 0.3, hell, { caps: 'f', bottom: true });
    // die Gesimse der Langseiten laufen ein Stück um die Ecke, darunter steht ein heller Streifen
    F.box(s * 4.98, 12.02, 0.1, 1.84, 0.5, 0.36, hell, { skip: 'k', bottom: true });
    F.box(s * (HALB - 0.32), 0.95, 0.02, 0.66, 11.08, 0.06, stein, { skip: 'kt' });
  }
  F.box(0, 0, 0.02, 2 * HALB + 0.03, 0.95, 0.1, sockel, { skip: 'kb' });
}
/** Hofwand von x0 bis x1: Putz, blaugrauer Sockel, Gesims und Rinne. */
function hofwand(b, x0, x1) {
  const { F } = b;
  const { putz, hell, sockel, rinne } = FARBE;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.rect(m, 0, 0, l, 12.95, putz);
  F.box(m, 0, 0.02, l, 0.95, 0.1, sockel, { skip: 'kb' });
  F.box(m, 11.98, 0.1, l, 0.24, 0.26, hell, { skip: 'k', bottom: true });
  F.box(m, 12.2, 0.2, l, 0.33, 0.5, hell, { skip: 'k', bottom: true });
  F.box(m, 12.44, 0.5, l + 0.06, 0.16, 0.14, rinne, { skip: 'k', bottom: true });
}
/** Fallrohr vor der Hofwand. */
function fallrohr(b, x) {
  const { F, lod } = b;
  if (lod) return;
  F.rod([x, 0.1, 0.2], [x, 11.7, 0.2], 0.07, FARBE.rohr, { seg: 5 });
  F.rod([x, 11.7, 0.2], [x, 12.44, 0.48], 0.07, FARBE.rohr, { seg: 5 });
}
/** Vase aus Stein mit einer goldenen Pflanze. */
function vase(b, x, y, z) {
  const { F, lod } = b;
  const { wappen: zier, gold } = FARBE;
  const profil = [[0.24, 0], [0.24, 0.07], [0.12, 0.14], [0.13, 0.2], [0.2, 0.3], [0.25, 0.52], [0.33, 0.66], [0.3, 0.75], [0.13, 0.8], [0.1, 1], [0.15, 1.08], [0, 1.09]];
  F.lathe(x, y, z, lod ? profil.filter((_, i) => i % 2 === 0) : profil, zier, { seg: lod ? 5 : 9 });
  if (lod) { b.dach(() => F.cyl(x, y + 1.05, z, 0.14, 0.02, 0.44, gold, { seg: 4 })); return; }
  b.dach(() => {
    F.rod([x, y + 1.05, z], [x + 0.03, y + 1.5, z], 0.025, gold, { seg: 4 });
    F.ball(x + 0.05, y + 1.52, z, 0.05, gold, { ws: 5, hs: 4 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const [h, r] = [1.16 + (i % 2) * 0.12, 0.17];
      F.tri([x - s * 0.04, y + h - 0.04, z + c * 0.04], [x + s * 0.04, y + h - 0.04, z - c * 0.04], [x + c * r, y + h + 0.17, z + s * r], gold);
      F.tri([x + s * 0.04, y + h - 0.04, z - c * 0.04], [x - s * 0.04, y + h - 0.04, z + c * 0.04], [x + c * r, y + h + 0.17, z + s * r], gold);
    }
  });
}
/** Das Wappen des Abts über dem Portal: ein ovaler Schild in geschwungenem Rahmen, darüber ein Kopf mit Mitra, zwei Krummstäbe und ein Schwert. */
function wappen(b, y) {
  const { F, lod } = b;
  const { wappen: farbe, portal: blass } = FARBE;
  const n = lod ? 10 : 34;
  const rand = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const r = lod ? 0.97 : 1 + 0.07 * Math.sin(a * 9 + 0.6) + 0.04 * Math.sin(a * 5); return [Math.cos(a) * 0.62 * r, y + 0.6 + Math.sin(a) * 0.6 * r - 0.04 * Math.cos(2 * a)]; });
  F.extrude(rand, 0, 0.12, farbe, { caps: 'f', bottom: true });
  F.extrude(circle(1, lod ? 8 : 16).map(([p, q]) => [p * 0.4, y + 0.63 + q * 0.33]), 0.12, 0.17, blass, { caps: 'f', bottom: true });
  if (lod) { F.extrude([[-0.16, y + 1.1], [0.16, y + 1.1], [0, y + 1.44]], 0, 0.14, farbe, { caps: 'f' }); return; }
  F.extrude(circle(1, 10).map(([p, q]) => [p * 0.12, y + 0.63 + q * 0.17]), 0.17, 0.2, farbe, { caps: 'f', bottom: true });
  // vier Felder: zwei mit einem Kreuz, zwei mit einem Balken
  F.rect(0, y + 0.8, 0.18, 0.02, 0.15, farbe); F.rect(0, y + 0.31, 0.18, 0.02, 0.15, farbe);
  for (const s of [-1, 1]) {
    F.rect(s * 0.26, y + 0.625, 0.18, 0.24, 0.02, farbe);
    const [x, m] = [s * 0.21, y + 0.63 - s * 0.13];
    F.rect(x, m - 0.07, 0.18, 0.025, 0.14, farbe); F.rect(x, m - 0.012, 0.181, 0.11, 0.025, farbe);
    F.rect(x, y + 0.6 + s * 0.13, 0.18, 0.15, 0.04, farbe);
  }
  F.ball(0, y + 1.2, 0.12, 0.095, farbe, { ws: 8, hs: 6 });
  F.extrude([[-0.11, y + 1.25], [0.11, y + 1.25], [0.12, y + 1.35], [0, y + 1.47], [-0.12, y + 1.35]], 0.03, 0.2, farbe, { caps: 'f', bottom: true });
  for (const s of [-1, 1]) {
    const fluegel = [[0.06, 1.08], [0.24, 1.12], [0.27, 1.24], [0.2, 1.2], [0.1, 1.2]].map(([p, q]) => [s * p, y + q]);
    F.extrude(outward(fluegel), 0, 0.1, farbe, { caps: 'f', bottom: true });
    F.rod([s * 0.36, y + 0.98, 0.05], [s * 0.42, y + 1.2, 0.05], 0.025, farbe, { seg: 5 });
    b.xf([s * 0.42, y + 1.25, 0.05], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.07, 0.022, farbe, { seg: 9, tube: 4 }));
  }
  F.rod([0.3, y + 1, 0.05], [0.56, y + 1.2, 0.05], 0.02, farbe, { seg: 4 });
}
/** Laterne an ihrem gedrehten Stab. */
function laterne(b, x) {
  const { F, G, lod } = b;
  const { eisen, licht } = FARBE;
  G.frust(x, 2.98, 0.3, 0.2, 0.2, 0.34, 0.34, 0.42, licht, { licht: true, bottom: true });
  b.dach(() => F.frust(x, 3.4, 0.3, 0.44, 0.44, 0.12, 0.12, 0.1, eisen, { bottom: true }));
  F.box(x, 3.5, 0.3, 0.12, 0.07, 0.12, eisen, { skip: 'b' });
  if (lod) return;
  F.rod([x, 2.42, 0.3], [x, 2.98, 0.3], 0.03, eisen, { seg: 5 });
  F.rod([x, 2.8, 0], [x, 2.8, 0.3], 0.03, eisen, { seg: 5 });
  F.ball(x, 2.4, 0.3, 0.05, eisen, { ws: 6, hs: 4 });
  for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.rod([x + p * 0.1, 2.98, 0.3 + q * 0.1], [x + p * 0.17, 3.4, 0.3 + q * 0.17], 0.014, eisen, { seg: 4 });
}
/** Das Portal von 1761: Pilaster und runder Bogen aus grauem Sandstein, darüber das Wappen zwischen zwei Vasen, davor fünf Stufen. */
function portal(b) {
  const { F, G, lod } = b;
  const { portal: farbe, profil, wappen: zier, tuer, fuellung, stufe, eisen, glas } = FARBE;
  const n = lod ? 6 : 14;
  const Y = 0.78;
  for (let k = 0; k < 5; k++) F.box(0, 0, (0.86 + k * 0.32) / 2 + 0.05, 4 + k * 0.38, Y - k * 0.156, 0.86 + k * 0.32, stufe, { skip: 'kb' });
  const tor = arch(0, 1.84, Y, 2.76, n);
  F.extrude([[-1.72, Y], [1.72, Y], [1.72, 4.3], [-1.72, 4.3]], 0.06, 0.24, farbe, { caps: 'f', holes: [tor.map(([x, y]) => [x, Math.max(y, Y + 0.004)])] });
  // die Tür: zwei Flügel mit Füllungen, darüber das vergitterte Oberlicht
  F.extrude(tor, 0.07, 0.085, tuer, FLACH);
  for (const s of lod ? [] : [-1, 1]) for (const [y, h] of [[Y + 0.12, 0.62], [Y + 0.86, 0.72]]) F.rect(s * 0.44, y, 0.107, 0.62, h, fuellung);
  G.extrude(arch(0, 1.56, 2.62, 0.78, n), 0.09, 0.105, glas, { ...FLACH, licht: true });
  F.rect(0, Y, 0.14, 0.1, 2.7, tuer);
  F.rect(0, 2.46, 0.143, 1.8, 0.16, tuer);
  if (!lod) for (const s of [-1, 1]) for (const r of [0.13, 0.24]) F.extrude(circle(r, 10).map(([p, q]) => [s * 0.38 + p, 2.86 + q]), 0.108, 0.14, eisen, { ...FLACH, holes: [circle(r - 0.03, 10).map(([p, q]) => [s * 0.38 + p, 2.86 + q])] });
  // der Bogen, seine Kämpfer und der Stein mit der Blume im Scheitel
  const [aussen, innen] = [arch(0, 2.32, 2.62, 1.16, n).slice(2), arch(0, 1.88, 2.62, 0.94, n).slice(2)];
  F.extrude([...aussen, ...innen.slice().reverse()], 0.24, 0.32, profil, { caps: 'f' });
  for (const s of [-1, 1]) F.box(s * 1.04, 2.42, 0.28, 0.3, 0.2, 0.16, profil, { skip: 'k', bottom: true });
  F.box(0, 3.46, 0.31, 0.34, 0.36, 0.2, zier, { skip: 'k', bottom: true });
  if (!lod) for (const [x, y] of [[-0.14, 3.74], [0.14, 3.74], [0, 3.6], [-0.08, 3.5], [0.08, 3.5]]) F.ball(x, y, 0.42, 0.075, zier, { ws: 5, hs: 4 });
  // die Pilaster mit Fuß und Kapitell
  for (const s of [-1, 1]) {
    F.box(s * 1.42, Y, 0.3, 0.42, 2.7, 0.2, farbe, { skip: 'kb' });
    F.box(s * 1.42, Y, 0.32, 0.54, 0.34, 0.3, farbe, { skip: 'kb' });
    F.box(s * 1.42, 3.42, 0.33, 0.56, 0.18, 0.28, profil, { skip: 'k', bottom: true });
    F.box(s * 1.42, 3.86, 0.31, 0.5, 0.44, 0.22, farbe, { skip: 'k', bottom: true });
    vase(b, s * 1.42, 4.6, 0.42);
    laterne(b, s * 2.32);
    if (!lod) { F.rod([s * 1.98, 1.68, 0.4], [s * 2.78, 1.02, 0.4], 0.025, eisen, { seg: 5 }); for (const [x, y0, y1] of [[2.02, 0.7, 1.66], [2.72, 0.1, 1.08]]) F.rod([s * x, y0, 0.4], [s * x, y1, 0.4], 0.022, eisen, { seg: 4 }); }
  }
  // das Gebälk, über den Pilastern vorgezogen
  F.box(0, 3.78, 0.28, 3.5, 0.12, 0.2, profil, { skip: 'k', bottom: true });
  F.box(0, 4.28, 0.3, 3.6, 0.16, 0.36, profil, { skip: 'k', bottom: true });
  F.box(0, 4.42, 0.34, 3.74, 0.16, 0.5, profil, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) { F.box(s * 1.42, 4.27, 0.36, 0.78, 0.17, 0.44, profil, { skip: 'k', bottom: true }); F.box(s * 1.46, 4.41, 0.38, 1.02, 0.18, 0.66, profil, { skip: 'k', bottom: true }); }
  wappen(b, 4.62);
}
/** Ein Kugelbaum in seinem Topf. */
function kugelbaum(b, x, z) {
  const { F, lod } = b;
  F.frust(x, 0.13, z, 0.5, 0.5, 0.62, 0.62, 0.5, FARBE.topf);
  F.rod([x, 0.6, z], [x, 1.5, z], 0.04, HOLZ.eiche, { seg: 5 });
  F.ball(x, 1.95, z, 0.55, FARBE.kugelbaum, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
}

export const klosterKreuzlingen = bauwerk(46.5, 17.4, 18.9, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  const { F, lod } = b;
  const { putz, rasen, kies, stein } = FARBE;
  klosterdach(b);
  // der Portalflügel zum Hof: unten Fenster in grauem Stein, darüber zweimal grüne Läden
  b.at(0, 0, ZV, 0, () => {
    hofwand(b, XI, XR);
    for (const [i, x] of ACHSEN.entries()) {
      if (i !== 5) fenster(b, x, UNTEN, 1.3, 1.85, { gitter: i > 3 });
      fenster(b, x, MITTE, 1.3, 1.85, { laeden: true });
      fenster(b, x, OBEN, 1.3, 1.75, { laeden: true });
      if (!lod && [0, 3, 4, 9].includes(i)) { F.rect(x + 0.1, 0.24, 0.085, 0.95, 0.42, stein); F.rect(x + 0.1, 0.31, 0.097, 0.8, 0.28, DUNKEL); }
    }
    for (const x of [XI + 0.35, (ACHSEN[6] + ACHSEN[7]) / 2 - 0.4, (ACHSEN[1] + ACHSEN[2]) / 2, XR - 0.4]) fallrohr(b, x);
    b.at(TOR, 0, 0, 0, () => portal(b));
    for (const i of [4, 6]) kugelbaum(b, ACHSEN[i] + (i > 5 ? -0.1 : 0.25), 0.95);
  });
  b.at(0, 0, CZ, 0, () => { for (const i of [1, 3, 5, 7, 9]) gaube(b, ACHSEN[i] - (i > 8 ? 0.6 : 0)); });
  // der Südflügel zum Hof, ohne Läden
  b.at(XI, 0, (ZF + ZV) / 2, Math.PI / 2, () => {
    const l = (ZF - ZV) / 2;
    hofwand(b, -l, l);
    for (const [i, x] of [-l + 1.75, -l + 5.05, -l + 8.2].entries()) {
      for (const [y, h] of [[UNTEN, 1.85], [MITTE, 1.85], [OBEN, 1.75]]) fenster(b, x, y, 1.3, h);
      if (!lod && i < 2) { F.rect(x + 0.2, 0.3, 0.085, 0.7, 0.42, stein); F.rect(x + 0.2, 0.37, 0.097, 0.56, 0.28, FARBE.hell); }
    }
    fallrohr(b, -l + 6.7);
  });
  b.at(CX, 0, -2, Math.PI / 2, () => { for (const x of [-0.3, 3]) gaube(b, x); });
  // der Giebel des Südflügels zum Platz
  b.at(CX, 0, ZF, 0, () => {
    giebelwand(b);
    for (const x of [-3.4, 0, 3.4]) for (const [y, h] of [[UNTEN, 1.85], [MITTE, 1.85], [OBEN, 1.75]]) fenster(b, x, y, 1.3, h);
    for (const x of [-2.3, 0, 2.3]) fenster(b, x, 12.75, 1.2, 1.75);
    fenster(b, 0, 16.2, 1.1, 1.4);
  });
  // rechts der Giebel des Portalflügels mit seinen Läden
  b.at(XR, 0, CZ, Math.PI / 2, () => {
    giebelwand(b);
    for (const x of [-3.2, 0, 3.2]) { fenster(b, x, MITTE, 1.2, 1.85, { laeden: true }); fenster(b, x, OBEN, 1.2, 1.75, { laeden: true }); }
    for (const x of [-1.65, 1.65]) fenster(b, x, 13.3, 1.15, 1.5, { laeden: true });
    fenster(b, 0, 16.6, 1.05, 1.3, { laeden: true });
  });
  // die Außenwand links und die Rückwand
  b.at(XL, 0, (ZF + ZH) / 2, -Math.PI / 2, () => F.rect(0, 0, 0, ZF - ZH, 12.95, putz));
  b.at((XL + XR) / 2, 0, ZH, Math.PI, () => F.rect(0, 0, 0, XR - XL, 12.95, putz));
  // Unterseite der Traufen außen herum
  for (const [m, z, w, t] of [[(XL + XR) / 2, ZH - 0.27, XR - XL + 1.1, 0.56]]) F.box(m, 12.3, z, w, 0.24, t, FARBE.hell, { bottom: true });
  F.box(XL - 0.27, 12.3, (ZF + ZH) / 2, 0.56, 0.24, ZF - ZH, FARBE.hell, { bottom: true });
  // im Hof ein Weg vor den Mauern und davor Rasen
  F.quad([XI, 0.133, 0], [XR, 0.133, 0], [XR, 0.133, ZV], [XI, 0.133, ZV], kies, { flat: true });
  F.box((XI + XR) / 2 + 0.9, 0.05, -2.2, XR - XI - 3, 0.15, 4, rasen, { skip: 'b' });
}));

// ---- Die Klosterkirche St. Ulrich, von Norden gesehen -----------------------------------------------------------------------------------------
const FIRST = 21.5;
const K = 1.033; // Steigung des großen Dachs
const ZK = -19.4; // unter dieser Linie läuft der First
const dachhoehe = z => FIRST - K * Math.abs(z - ZK);
const TURM = { x: -16, z: -10.75, w: 3.3, t: 2.65, band: [7, 13.9, 21.9], traufe: 30 };

/** Hohes Fenster mit rundem Bogen, bleiverglast; w und h messen das graue Gewände außen. */
function kirchenfenster(b, x, y, w, h) {
  const { F, lod } = b;
  const { quader, blei, steg } = FARBE;
  const n = lod ? 5 : 10;
  const [iw, ih] = [w - 0.68, h - 0.66];
  F.extrude(arch(x, w, y, h, n), 0, 0.07, quader, { caps: 'f', bottom: true });
  F.extrude(arch(x, iw, y + 0.32, ih, n), 0.07, 0.09, blei, FLACH);
  if (lod) return;
  F.box(x, y - 0.1, 0.08, w + 0.24, 0.14, 0.24, quader, { skip: 'k', bottom: true });
  for (const s of [-0.25, 0, 0.25]) F.rect(x + s * iw, y + 0.34, 0.11, 0.045, ih - (s ? iw * 0.16 : 0.03), steg);
  for (let k = 1; k * 0.95 < ih - iw / 2; k++) F.rect(x, y + 0.32 + k * 0.95, 0.112, iw, 0.045, steg);
}
/** Eckquader an der Kante x, abwechselnd lang und kurz. s zeigt in die Wand. */
function eckquader(b, x, s, y0, y1, kurz = 0.5, lang = 0.95) {
  const { F, lod } = b;
  const { quader } = FARBE;
  F.rect(x + (s * kurz) / 2, y0, 0.022, kurz, y1 - y0, quader);
  if (lod) return;
  const n = Math.round((y1 - y0) / 1.02);
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) F.rect(x + s * (lang / 2 + 0.01), y0 + (i + 0.24) * h, 0.03, lang - 0.02, h * 0.5, quader);
}
/** Eine Seite des Turms, halb so breit wie r. */
function turmwand(b, r) {
  const { F, lod } = b;
  const { putz, quader, schall, schalldunkel, uhr, gold, eisen } = FARBE;
  const { band, traufe: T } = TURM;
  const n = lod ? 5 : 12;
  F.rect(0, 0, 0, 2 * r, T - 0.4, putz);
  for (const s of [-1, 1]) for (const [y0, y1] of [[0, band[0]], [band[0] + 0.24, band[1]], [band[1] + 0.24, band[2]], [band[2] + 0.24, T - 0.5]]) eckquader(b, s * r, -s, y0, y1, 0.48, 0.86);
  for (const [y, h] of [[4.6, 1.1], [10, 1.2], [18, 1.3]]) { F.box(0, y - 0.12, 0.03, 0.6, h + 0.24, 0.08, quader, { skip: 'k', bottom: true }); F.rect(0, y, 0.083, 0.34, h, DUNKEL); }
  // die Schallöffnung mit ihren roten Lamellen
  F.extrude(arch(0, 2.7, band[2] + 0.24, 4.6, n), 0, 0.08, quader, { caps: 'f' });
  F.extrude(arch(0, 2.04, band[2] + 0.24, 4.26, n), 0.08, 0.093, schalldunkel, FLACH);
  const [y0, h] = [band[2] + 0.34, 3.26];
  for (let k = 0; k < (lod ? 5 : 13); k++) { const d = lod ? h / 5 : h / 13; F.rect(0, y0 + k * d, 0.106, 2, d * 0.62, schall); }
  for (let k = 0; k < (lod ? 1 : 3); k++) { const y = y0 + h + 0.03 + k * 0.25; const q = Math.sqrt(Math.max(0, 1.02 ** 2 - (y + 0.15 - y0 - h + 0.12) ** 2)); if (q > 0.2) F.rect(0, y, 0.106, 2 * q, 0.15, schall); }
  if (!lod) { F.rect(0, y0, 0.118, 0.1, 4.05, schall); F.rect(0, y0 + 1.9, 0.12, 2, 0.1, schall); }
  // die Uhr: blaues Blatt, schwarzer Ring mit goldenen Ziffern
  const y = 28.15;
  const m = lod ? 10 : 24;
  F.disc(0, y, 0.03, 1.12, eisen, { seg: m });
  F.disc(0, y, 0.045, 0.7, uhr, { seg: m });
  for (let k = 0; k < (lod ? 0 : 12); k++) b.xf([0, y, 0.05], [0, 0, (k * Math.PI) / 6], 1, () => F.rect(0, 0.76, 0, 0.13, 0.26, gold));
  for (const [a, l, w] of [[0.5, 0.5, 0.12], [-2.2, 0.8, 0.1]]) b.xf([0, y, 0.06], [0, 0, a], 1, () => F.rect(0, -0.12, 0, w, l + 0.12, gold));
}
/** Der Turm mit seiner flachen Haube aus Kupfer, der offenen Laterne, der kleinen Zwiebel und dem Kreuz. */
function turm(b) {
  const { F, lod } = b;
  const { quader, kupfer, kupferdunkel, gold, eisen } = FARBE;
  const { x, z, w, t, band, traufe: T } = TURM;
  const eck = (e, q = 1) => [[-w * q - e, -t * q - e], [w * q + e, -t * q - e], [w * q + e, t * q + e], [-w * q - e, t * q + e]];
  b.at(x, 0, z, 0, () => {
    b.at(0, 0, t, 0, () => turmwand(b, w));
    b.at(0, 0, -t, Math.PI, () => turmwand(b, w));
    b.at(w, 0, 0, Math.PI / 2, () => turmwand(b, t));
    b.at(-w, 0, 0, -Math.PI / 2, () => turmwand(b, t));
    for (const y of band) loft(F, [[eck(0.16), y], [eck(0.16), y + 0.24]], quader, { bottom: true });
    loft(F, [[eck(0.12), T - 0.6], [eck(0.3), T - 0.3], [eck(0.3), T - 0.02]], quader, { bottom: true });
    b.dach(() => {
      // die Haube wölbt sich über vier Seiten, unten steht sie als Blech vor
      const ringe = [[1, 0.46, T - 0.04], [1, 0.46, T + 0.08], [1, 0.02, T + 0.2], [0.97, 0, T + 0.75], [0.87, 0, T + 1.45], [0.68, 0, T + 2.1], [0.45, 0, T + 2.62], [0.24, 0.06, T + 2.95]];
      loft(F, (lod ? ringe.filter((_, i) => ![2, 4, 6].includes(i)) : ringe).map(([q, e, y]) => [eck(e, q), y]), kupfer, { bottom: true });
      if (!lod) for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) {
        // Stehfalze vorn und hinten
        const p = ringe.slice(3).map(([q, e, y]) => [(k / 3.5) * w * q, y + 0.03, s * (t * q + e + 0.03)]);
        for (let i = 0; i + 1 < p.length; i++) F.rod(p[i], p[i + 1], 0.035, kupferdunkel, { seg: 4 });
      }
    });
    // die Laterne: vier Pfosten mit Bögen, darin die kleine Glocke
    const L = T + 2.9;
    F.box(0, L, 0, 1.9, 0.12, 1.9, kupferdunkel, { skip: 'b' });
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.box(p * 0.76, L + 0.1, q * 0.76, 0.2, 2.8, 0.2, kupferdunkel, { skip: 'tb' });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => F.extrude([[-0.68, L + 2.05], ...Array.from({ length: 5 }, (_, k) => { const a = Math.PI - (k / 4) * Math.PI; return [Math.cos(a) * 0.6, L + 2.05 + Math.sin(a) * 0.55]; }), [0.68, L + 2.05], [0.68, L + 2.9], [-0.68, L + 2.9]], 0.7, 0.82, kupferdunkel, { caps: 'fb', bottom: true }));
    if (!lod) { F.lathe(0, L + 1.1, 0, [[0.36, 0], [0.24, 0.2], [0.2, 0.5], [0, 0.6]], eisen, { seg: 8 }); F.rod([0, L + 1.6, 0], [0, L + 2.8, 0], 0.03, eisen, { seg: 4 }); }
    b.dach(() => {
      F.frust(0, L + 2.86, 0, 2.1, 2.1, 2.75, 2.75, 0.28, kupferdunkel, { bottom: true });
      F.frust(0, L + 3.14, 0, 2.75, 2.75, 1.5, 1.5, 0.42, kupferdunkel, { skip: 'b' });
      const zwiebel = [[0.72, 0], [1.1, 0.34], [1.2, 0.78], [1.02, 1.26], [0.6, 1.66], [0.24, 2], [0.12, 2.5], [0.05, 3.1]];
      F.lathe(0, L + 3.5, 0, lod ? zwiebel.filter((_, i) => i !== 1 && i !== 5) : zwiebel, kupfer, { seg: lod ? 8 : 14 });
      F.ball(0, L + 6.75, 0, 0.3, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
    });
    F.box(0, L + 7, 0, 0.1, 3.3, 0.1, eisen, { skip: 'b' });
    F.box(0, L + 9, 0, 1.5, 0.1, 0.1, eisen, { bottom: true });
    if (!lod) for (const [p, q] of [[-0.75, 9.05], [0.75, 9.05], [0, 10.3]]) F.ball(p, L + q, 0, 0.13, gold, { ws: 6, hs: 4 });
  });
}
/** Langhaus, Chor und das eine große Dach darüber. */
function schiff(b) {
  const { F, lod } = b;
  const { putz, hell, quader, ziegel, first, gold, eisen } = FARBE;
  const [x0, x1] = [-7.6, 24.4]; // das Langhaus
  const chor = [[x0, -25.5], [-25.8, -25.5], [-28.95, -21.6], [-28.95, -17.2], [-25.8, -13.3], [x0, -13.3]];
  loft(F, [[chor, 0], [chor, 15]], putz, { top: false });
  loft(F, [[[[x0, -28.1], [x0, -10.7], [x1, -10.7], [x1, -28.1]], 0], [[[x0, -28.1], [x0, -10.7], [x1, -10.7], [x1, -28.1]], 12.3]], putz, { top: false });
  // wo das Langhaus breiter ist als der Chor, reicht seine Stirnwand bis unter das Dach
  for (const [a, c] of [[-10.7, -13.3], [-28.1, -25.5]]) { const p = [[x0 - 0.01, 12.2, a], [x0 - 0.01, dachhoehe(a) - 0.1, a], [x0 - 0.01, dachhoehe(c) - 0.1, c], [x0 - 0.01, 12.2, c]]; F.quad(...(a > c ? [p[3], p[0], p[1], p[2]] : [p[0], p[3], p[2], p[1]]), putz); }
  // Gesimse unter den Traufen
  loft(F, [[grow(chor, 0.12), 14.05], [grow(chor, 0.34), 14.4], [grow(chor, 0.34), 14.66]], hell, { bottom: true, top: false });
  for (const s of [-1, 1]) { const z = ZK + s * 8.7; F.box((x0 + x1) / 2, 11.45, z + s * 0.12, x1 - x0, 0.3, 0.3, hell, { bottom: true }); F.box((x0 + x1) / 2 - 0.1, 11.72, z + s * 0.2, x1 - x0 + 0.4, 0.3, 0.6, hell, { bottom: true }); }
  const [A, B] = [[-24.1, FIRST, ZK], [x1 - 0.1, FIRST, ZK]];
  const e = grow(chor, 0.52);
  const E = [[-26.05, -12.8], e[2], e[3], [-26.05, -26]].map(([x, z]) => [x, dachhoehe(-12.8), z]);
  const xs = x0 - 0.35;
  b.dach(() => {
    F.quad(E[0], [xs, dachhoehe(-12.8), -12.8], [xs, FIRST, ZK], A, ziegel);
    F.quad([xs, dachhoehe(-10.2), -10.2], [x1 - 0.1, dachhoehe(-10.2), -10.2], B, [xs, FIRST, ZK], ziegel);
    F.quad([xs, dachhoehe(-12.8), -26], E[3], A, [xs, FIRST, ZK], ziegel);
    F.quad([x1 - 0.1, dachhoehe(-10.2), -28.6], [xs, dachhoehe(-10.2), -28.6], [xs, FIRST, ZK], B, ziegel);
    for (const i of [0, 1, 2]) F.tri(E[i + 1], E[i], A, ziegel);
    if (!lod) F.box((A[0] + B[0]) / 2, FIRST - 0.1, ZK, B[0] - A[0], 0.2, 0.32, first, { skip: 'b' });
  });
  // die Kante des breiteren Dachs über dem Chor
  for (const s of [-1, 1]) b.at(xs, 0, ZK, -Math.PI / 2, () => { const p = [[6.6, dachhoehe(ZK + 6.6)], [9.2, dachhoehe(ZK + 9.2)], [9.2, dachhoehe(ZK + 9.2) - 0.24], [6.6, dachhoehe(ZK + 6.6) - 0.24]].map(([x, y]) => [s * x, y - 0.01]); F.extrude(s > 0 ? p.reverse() : p, -0.34, 0, hell, { caps: 'f', bottom: true }); });
  // Fenster und Eckquader nach Norden
  b.at(0, 0, -10.7, 0, () => { for (const x of [18.6, 13.2, 0.75, -4.4]) kirchenfenster(b, x, 3.1, 2.5, 7.5); eckquader(b, x0, 1, 0, 11.4); eckquader(b, x1, -1, 0, 11.4); });
  b.at(0, 0, -13.3, 0, () => { for (const x of [-10.2, -22.6]) kirchenfenster(b, x, 2.9, 2.5, 8.2); eckquader(b, -25.8, 1, 0, 14); });
  for (const [p, q, fensterda] of [[chor[3], chor[4], true], [chor[2], chor[3], false], [chor[1], chor[2], true]]) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(p[1] - q[1], q[0] - p[0]), () => { if (fensterda) kirchenfenster(b, 0, 2.9, 2.2, 8.2); for (const s of [-1, 1]) eckquader(b, (s * l) / 2, -s, 0, 14, 0.42, 0.75); });
  }
  b.at(0, 0, -28.1, Math.PI, () => { for (const x of [-20, -13.5, -4.5, 1.5]) kirchenfenster(b, x, 3.1, 2.5, 7.5); });
  // eine kleine Gaube im großen Dach
  F.box(-2.2, 13.6, -11.9, 1.5, 1.1, 1.7, first, { skip: 'kbt' });
  F.rect(-2.2, 13.9, -11.035, 1, 0.55, DUNKEL);
  b.dach(() => F.quad([-3.1, 14.6, -10.8], [-1.3, 14.6, -10.8], [-1.3, 15.6, -14.9], [-3.1, 15.6, -14.9], ziegel));
  // der Westgiebel steht mit seinem Schwung über dem Dach
  b.at(x1 + 0.3, 0, ZK, Math.PI / 2, () => {
    const halb = [[9, 0], [9, 15.9], [7.5, 15.9], [7.1, 16.5], [5.7, 17], [4.4, 18.2], [3.4, 19.9], [1.5, 20.9], [1.1, 21.6], [1.1, 22.7]];
    F.extrude([...halb, ...halb.map(([x, y]) => [-x, y]).reverse()], -0.62, 0, putz, { caps: 'fb' });
    for (const s of [-1, 1]) F.box(s * 8.3, 15.84, -0.31, 1.8, 0.4, 0.92, quader, { bottom: true });
    for (const s of [-1, 1]) F.box(s * 9.02, 12.1, -0.31, 0.36, 3.76, 0.78, quader, { bottom: true });
    F.box(0, 22.66, -0.31, 2.6, 0.32, 0.9, quader, { bottom: true });
    F.frust(0, 22.98, -0.31, 1.1, 0.6, 0.3, 0.3, 1.1, quader);
    F.ball(0, 24.3, -0.31, 0.26, gold, { ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
    F.rod([0, 24.5, -0.31], [0, 25.5, -0.31], 0.035, eisen, { seg: 4 });
  });
  // das Kreuz auf dem Chor
  F.ball(A[0], FIRST + 0.3, ZK, 0.2, gold, { ws: lod ? 5 : 8, hs: lod ? 3 : 5 });
  F.box(A[0], FIRST + 0.4, ZK, 0.08, 1.8, 0.08, eisen, { skip: 'b' });
  F.box(A[0], FIRST + 1.5, ZK, 0.8, 0.08, 0.08, eisen, { bottom: true });
}
/** Die Kapelle vor dem Langhaus: fünf Seiten, vorn das runde Fenster, darüber ein Zeltdach. */
function kapelle(b) {
  const { F, lod } = b;
  const { putz, hell, quader, ziegel, blei, steg, kupfer } = FARBE;
  const g = [[2.4, -10.8], [2.4, -2.7], [5.1, 0], [8.9, 0], [11.6, -2.7], [11.6, -10.8]];
  loft(F, [[g, 0], [g, 12.5]], putz, { top: false });
  loft(F, [[grow(g, 0.12), 11.75], [grow(g, 0.36), 12.05], [grow(g, 0.36), 12.32]], hell, { top: false, bottom: true });
  const r = grow(g, 0.55).reverse();
  const y = 12.36;
  const spitze = [7, 18.4, -5.5];
  const tief = ZK + (FIRST - 18.4) / K; // hier trifft der First auf das große Dach
  const wo = ZK + (FIRST - y) / K;
  const p = r.map(([x, z]) => [x, y, z]);
  b.dach(() => {
    for (const i of [1, 2, 3]) F.tri(p[i], p[i + 1], spitze, ziegel);
    F.quad([p[1][0], y, wo], p[1], spitze, [7, 18.4, tief], ziegel);
    F.quad(p[4], [p[4][0], y, wo], [7, 18.4, tief], spitze, ziegel);
    F.cyl(7, 18.05, -5.5, 0.36, 0.05, 0.55, kupfer, { seg: 6 });
  });
  const seiten = [[g[0], g[1]], [g[1], g[2]], [g[2], g[3]], [g[3], g[4]], [g[4], g[5]]];
  for (const [i, [a, c]] of seiten.entries()) {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    b.at((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, Math.atan2(a[1] - c[1], c[0] - a[0]), () => {
      for (const s of i === 0 ? [1] : i === 4 ? [-1] : [-1, 1]) eckquader(b, (s * l) / 2, -s, 0, 11.7, 0.4, 0.72);
      if (i !== 2) { kirchenfenster(b, i === 0 ? 1.4 : i === 4 ? -1.4 : 0, 3.1, 2.1, 7.5); return; }
      const n = lod ? 9 : 20;
      F.extrude(circle(1.14, n).map(([u, v]) => [u, 9.1 + v]), 0, 0.07, quader, { caps: 'f', bottom: true });
      F.extrude(circle(0.82, n).map(([u, v]) => [u, 9.1 + v]), 0.07, 0.083, blei, FLACH);
      if (!lod) for (const t of [-0.4, 0, 0.4]) { const q = 2 * Math.sqrt(0.8 ** 2 - t * t); F.rect(t, 9.1 - q / 2, 0.095, 0.05, q, steg); F.rect(0, 9.075 + t, 0.097, q, 0.05, steg); }
    });
  }
}
/** Die kleine Kapelle mit dem Ölberg am Westende: unten eine offene Halle auf Säulen, oben ein weißes Geschoss unter grünem Dach. */
function oelberg(b) {
  const { F, lod } = b;
  const { putz, hell, quader, kupfer, kupferdunkel, gold } = FARBE;
  b.at(26.55, 0, ZK, 0, () => {
    const acht = r => ngon(8, r, Math.PI / 8);
    loft(F, [[acht(1.9), 0], [acht(1.9), 2.7]], mix(putz, DUNKEL, 0.4), { top: false });
    for (const [x, z] of acht(2.5)) F.cyl(x, 0, z, 0.2, 0.17, 2.6, quader, { seg: lod ? 5 : 8, top: false });
    loft(F, [[acht(2.8), 2.55], [acht(2.8), 6.9]], putz, { bottom: true, top: false });
    loft(F, [[acht(2.95), 2.5], [acht(2.95), 2.8]], hell, { bottom: true });
    loft(F, [[acht(2.9), 6.6], [acht(3.05), 7.02]], hell, { bottom: true, top: false });
    for (const a of [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) b.at(0, 0, 0, a, () => b.at(0, 0, 2.8 * Math.cos(Math.PI / 8), 0, () => kirchenfenster(b, 0, 3.7, 1.24, 2.3)));
    b.dach(() => {
      const ringe = [[3.2, 6.98], [3.2, 7.1], [2.5, 7.75], [2.42, 8.2], [2.55, 8.3], [2.3, 9.3], [1.6, 10.1], [0.7, 10.55], [0.1, 10.8]];
      loft(F, (lod ? ringe.filter((_, i) => i !== 3 && i !== 7) : ringe).map(([r, y]) => [acht(r), y]), kupfer, { bottom: true });
      if (!lod) loft(F, [[acht(2.62), 8.16], [acht(2.62), 8.34]], kupferdunkel, { bottom: true });
      F.ball(0, 11, 0, 0.24, gold, { ws: 6, hs: 4 });
    });
  });
}
export const ulrichKreuzlingen = bauwerk(53.4, 25.7, 38.9, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  schiff(b);
  kapelle(b);
  turm(b);
  oelberg(b);
}));

// Neuwied, die evangelische Marktkirche, wie man sie hinter dem Marktbrunnen sieht: der hohe Turm mit Uhren, Giebeln und Schieferhelm, unten das
// Portal unter seinem spitzen Giebel, links und rechts die Treppentürme und das Kirchenschiff, davor Mauer, Zaun und Tor.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, y = 0 ist das Pflaster davor, die Kirche steht um T höher.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk, bruchstein, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, circle, loft, outward } from './wahrzeichen-formen.js';
import { achteck, FLACH as APO } from './ortsbild-kirchen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { brett, strebe } from './ortsbild-fritzlar.js';
import { leiste } from './ortsbild-landsberg.js';

const FARBE = {
  stein: mix(FASSADE.kalk, FASSADE.nussbaum, 0.4), mauer: mix(HOLZ.schwarz, PUTZ.japanisch[4], 0.5), rot: mix(HOLZ.eiche, STEIN.rotsand, 0.5), braun: mix(FASSADE.schiefer, HOLZ.eiche, 0.25), sand: mix(FASSADE.licht, STEIN.feldstein, 0.5), quader: mix(FASSADE.licht, STEIN.feldstein, 0.4),
  dunkel: mix(HOLZ.eiche, LACK.graphit, 0.6), schiefer: mix(FASSADE.anthrazit, FASSADE.stahl, 0.4), helm: mix(DECKE.anthrazit, STEIN.schiefer, 0.4), zink: mix(FASSADE.blech, FASSADE.zink, 0.4), basalt: mix(DECKE.schindel, P.ink, 0.75), rost: mix(DECKE.braun, FASSADE.nussbaum, 0.5),
  tuer: mix(LACK.kornblume, STEIN.grauwacke, 0.5), lamelle: mix(LACK.taube, PUTZ.baltisch[5], 0.25), stufe: mix(HOLZ.grau, PUTZ.japanisch[4], 0.6), gaube: mix(DECKE.braun, FASSADE.ziegel, 0.25), kugel: mix(LACK.tanne, P.ink, 0.4), laterne: mix(LACK.tanne, PUTZ.baltisch[3], 0.25),
  blatt: FASSADE.weiss, ziffer: mix(LACK.graphit, P.ink, 0.6), glas: mix(LACK.graphit, P.ink, 0.35), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), eisen: mix(P.darkMetal, P.ink, 0.4), kreuz: mix(FASSADE.nussbaum, LACK.ocker, 0.3), gras: DECKE.gras, milch: FASSADE.frost,
};
const EBEN = { caps: 'f', sides: false };
const S = 0.95;
const T = 1.6; // so hoch liegt der Kirchhof über dem Platz
const [TZ, TR] = [-6.65, 3.65]; // Mitte und halbe Breite des Turms
const UR = 3.95; // halbe Breite unten, bis zur Schräge über dem großen Fenster
const HINTEN = -20.6;

/** Ecksteine: abwechselnd lange und kurze helle Blöcke an der Kante x, sie liegen rechts (s = 1) oder links (s = −1) davon. */
function ecke(b, x, s, y0, y1, farbe = FARBE.quader) {
  const { F, lod } = b;
  if (lod) return void F.rect(x + s * 0.2, y0, 0.02, 0.4, y1 - y0, farbe);
  const n = Math.max(1, Math.round((y1 - y0) / 0.44));
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const w = i % 2 ? 0.26 : 0.46; F.rect(x + (s * w) / 2, y0 + i * h + 0.015, 0.014, w, h - 0.03, farbe); }
}
/** Einzelne rötliche und dunkle Steine, verstreut über eine Wand. frei(x, y): Dort liegt keiner. */
function streu(b, x0, x1, y0, y1, frei) {
  if (b.lod) return;
  const toene = [FARBE.rot, FARBE.braun, FARBE.rot, FARBE.sand, FARBE.rot, FARBE.braun];
  const n = Math.max(1, Math.floor((x1 - x0) / 0.8));
  for (let j = 0; y0 + j * 0.42 < y1 - 0.25; j++) for (let i = 0; i < n; i++) {
    const q = (i * 0.7548777 + j * 0.5698403 + ((i * j) % 7) * 0.13) % 1; // streut, bleibt aber bei jedem Bau gleich
    if (q > 0.44) continue;
    const w = 0.34 + ((q * 97) % 1) * 0.34;
    const [x, y] = [x0 + ((i + 0.5) * (x1 - x0)) / n + ((j % 2) - 0.5) * 0.08, y0 + j * 0.42];
    if (!frei?.(x, y)) b.F.rect(x, y, 0.009, w, 0.2, toene[Math.floor(q * 113) % 6]);
  }
}
/**
 * Strebepfeiler vor einer Wand bei z = 0, Mitte x. ringe von unten nach oben: [Höhe, Breite, so weit steht er vor]. Wird er schmaler,
 * liegt dort eine Schräge aus dunklen Platten.
 */
function pfeiler(b, x, ringe) {
  for (let i = 0; i + 1 < ringe.length; i++) {
    const [[y0, w0, a0], [y1, w1, a1]] = [ringe[i], ringe[i + 1]];
    if (y1 - y0 < 1e-6) continue;
    const gerade = w0 === w1 && a0 === a1;
    b.F.frust(x, y0, 0, w0, 2 * a0, w1, 2 * a1, y1 - y0, gerade ? FARBE.stein : i % 4 === 1 ? FARBE.dunkel : FARBE.sand, { skip: 'k', bottom: true });
    if (!gerade || y1 - y0 < 1.2) continue;
    b.at(x, 0, a0, 0, () => { for (const s of [-1, 1]) ecke(b, (-s * w0) / 2, s, y0 + 0.05, y1 - 0.02); streu(b, -w0 / 2 + 0.5, w0 / 2 - 0.5, y0 + 0.3, y1); });
  }
}
/** Spitzer kleiner Giebel aus Sandstein auf einem Pfeiler: Wand, Schräge links und rechts und die Dachflächen nach hinten. */
function haube(b, x, y, w, h, vorn, hinten) {
  const { F } = b;
  const r = w / 2;
  F.extrude([[x - r + 0.06, y], [x + r - 0.06, y], [x, y + h - 0.14]], hinten, vorn, FARBE.stein, { caps: 'f', bottom: true });
  brett(b, [[x - r - 0.05, y], [x, y + h], [x + r + 0.05, y]], 0.26, vorn - 0.16, vorn + 0.07, FARBE.quader);
  for (const s of [-1, 1]) {
    const p = [[x + s * r, y - 0.04, vorn - 0.1], [x + s * r, y - 0.04, hinten], [x, y + h - 0.08, hinten], [x, y + h - 0.08, vorn - 0.1]];
    b.dach(() => F.quad(...(s > 0 ? p : p.reverse()), FARBE.sand));
  }
}
/** Fries unter einer Dachkante: helles Band mit kleinen Kragsteinen. */
function fries(b, x0, x1, y) {
  const { F, lod } = b;
  const w = x1 - x0;
  F.box((x0 + x1) / 2, y, 0.08, w, 0.22, 0.2, FARBE.sand, { skip: 'k', bottom: true });
  if (lod) return;
  const n = Math.max(2, Math.round(w / 0.62));
  for (let i = 0; i < n; i++) F.box(x0 + ((i + 0.5) * w) / n, y - 0.24, 0.07, 0.24, 0.26, 0.15, FARBE.sand, { skip: 'kt', bottom: true });
}
/** Spitzbogen: die Fläche mit der Breite w ab y, h hoch, von z0 bis z1. */
const bogen = (b, x, w, y, h, z0, z1, farbe, o = {}) => b.F.extrude(arch(x, w, y, h, b.lod ? 4 : 8, true), z0, z1, farbe, { caps: 'f', ...o });
/** Großes Fenster: heller Rahmen, oben ein rundes, darunter zwei spitze Fenster. */
function masswerk(b, y, h) {
  const { G, lod } = b;
  const { sand, glas } = FARBE;
  bogen(b, 0, 2.7, y - 0.3, h + 0.6, -0.02, 0.1, sand);
  const ry = y + h - 1.35;
  const licht = b.brennt(0, y);
  G.extrude(circle(0.78, lod ? 8 : 16, 0, ry), 0.1, 0.112, glas, { ...EBEN, licht });
  for (const s of [-1, 1]) {
    G.extrude(arch(s * 0.52, 0.84, y, h - 2.35, lod ? 4 : 8, true), 0.1, 0.112, glas, { ...EBEN, licht });
    if (!lod) for (let i = 1; i < 5; i++) b.F.rect(s * 0.52, y + i * 0.86, 0.12, 0.8, 0.035, FARBE.eisen);
  }
  if (!lod) { b.F.rect(0, ry - 0.76, 0.12, 0.05, 1.52, FARBE.zink); b.F.rect(0, ry - 0.025, 0.122, 1.52, 0.05, FARBE.zink); }
  b.F.frust(0, y - 0.62, 0, 2.7, 0.7, 2.6, 0.2, 0.34, FARBE.dunkel, { skip: 'k', bottom: true });
}

// ---- Oben am Turm: Schallöffnungen, Uhr und Giebel, auf allen vier Seiten gleich -----------------------------------------------------------------
const [GLOCKEN, BAND, ECKEN, KRANZ] = [16.75, 24.4, 27, 29.7]; // Höhen: Fuß der Schallöffnungen, Gesims, Ecktürmchen und ihr Dachrand
function turmseite(b, hinten) {
  const { F, G, lod } = b;
  const { sand, dunkel, lamelle, tief, blatt, ziffer, stein, helm } = FARBE;
  const frei = (x, y) => (Math.abs(x) < 2.1 && y < 25.8) || Math.hypot(x, y - 26.85) < 1.95;
  for (const s of [-1, 1]) ecke(b, s * TR, -s, GLOCKEN + 0.1, BAND - 0.1);
  if (!hinten) { streu(b, -TR + 0.7, -1.9, GLOCKEN + 0.3, BAND, frei); streu(b, 1.9, TR - 0.7, GLOCKEN + 0.3, BAND, frei); streu(b, -2.6, 2.6, BAND + 0.4, 27, frei); }
  leiste(b, 0, BAND, 2 * TR + 0.14, 0.26, 0.15, dunkel);
  for (const s of [-1, 1]) {
    const x = s * 1.05;
    bogen(b, x, 1.62, GLOCKEN + 0.05, 8.72, -0.02, 0.18, sand);
    bogen(b, x, 1.14, BAND + 0.1, 0.82, 0.18, 0.192, blatt, EBEN);
    F.rect(x, GLOCKEN + 0.3, 0.192, 1.14, BAND - GLOCKEN - 0.2, tief);
    const n = lod ? 7 : 26;
    const d = (BAND - GLOCKEN - 0.3) / n;
    for (let i = 0; i < n; i++) { const y = GLOCKEN + 0.32 + i * d; F.quad([x - 0.56, y, 0.29], [x + 0.56, y, 0.29], [x + 0.56, y + d * 0.72, 0.2], [x - 0.56, y + d * 0.72, 0.2], lamelle); }
  }
  // die Uhr in ihrem Ring aus Sandstein, darüber der steile Giebel
  const y = 26.85;
  const ring = lod ? 10 : 24;
  F.extrude(circle(1.64, ring, 0, y), -0.02, 0.24, sand, { caps: 'f', holes: [circle(1.22, ring, 0, y)] });
  G.extrude(circle(1.23, ring, 0, y), 0.02, 0.14, blatt, EBEN);
  b.at(0, y, 0.142, 0, () => {
    if (!lod) for (let i = 0; i < 12; i++) { const [u, v] = [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)]; strebe(b, u * 0.86, v * 0.86, u * 1.08, v * 1.08, ziffer, i % 3 ? 0.07 : 0.12); }
    strebe(b, 0.05, -0.03, -0.5, 0.3, ziffer, 0.13);
    b.at(0, 0, 0.01, 0, () => strebe(b, -0.09, -0.05, 0.84, 0.5, ziffer, 0.09));
  });
  F.extrude([[-1.95, 27.2], [1.95, 27.2], [0, 32.7]], -1.4, 0, stein, { caps: 'f', bottom: true });
  if (!hinten) streu(b, -1.1, 1.1, 28.7, 30.4, (x, v) => Math.abs(x) > (32 - v) * 0.3);
  brett(b, [[-2.12, 27.1], [0, 33.1], [2.12, 27.1]], 0.95, -0.12, 0.2, FARBE.quader);
  for (const s of [-1, 1]) {
    const p = [[s * 2.02, 27.15, -0.05], [s * 2.02, 27.15, -2.6], [0, 32.9, -2.6], [0, 32.9, -0.05]];
    b.dach(() => F.quad(...(s > 0 ? p : p.reverse()), helm), DACH);
  }
}
function turmspitze(b) {
  const { F, lod } = b;
  const { stein, sand, dunkel, helm, zink, kugel, kreuz } = FARBE;
  const quadrat = (r, c) => chamfer(2 * r, 2 * r, c);
  F.box(0, 15, 0, 2 * TR, BAND - 15, 2 * TR, stein, { skip: 'tb' });
  loft(F, [[quadrat(TR, 0.03), BAND], [quadrat(TR, 0.75), ECKEN + 0.02]], stein, { top: false });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, TR, 0, () => turmseite(b, i === 2)));
  loft(F, [[achteck(3.3 / APO), ECKEN], [achteck(3.3 / APO), 29.5]], stein, { top: false });
  // an jeder Ecke ein achteckiges Türmchen, abgeschnitten, mit flachem Dach
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) b.at(sx * 2.66, 0, sz * 2.66, 0, () => {
    const o = r => achteck(r / APO);
    loft(F, [[o(1.16), ECKEN - 0.16], [o(1.16), ECKEN], [o(0.92), ECKEN + 0.5]], [dunkel, sand], { bottom: true, top: false });
    loft(F, [[o(0.92), ECKEN + 0.5], [o(0.92), 28.9]], stein, { top: false });
    loft(F, [[o(0.92), 28.9], [o(1.02), 29.1], [o(1.02), KRANZ - 0.06]], sand, { top: false });
    b.dach(() => {
      loft(F, [[o(1.1), KRANZ - 0.08], [o(1.1), KRANZ + 0.06]], zink, { bottom: true, top: false });
      loft(F, [[o(1.1), KRANZ + 0.06], [achteck(0).map(() => [-sx * 0.42, -sz * 0.42]), KRANZ + 1.35]], helm, { top: false });
    }, DACH);
  });
  // der Helm mit hellen Graten, darauf Kugel und Kreuz
  const [fuss, oben] = [3.36 / APO, 0.12];
  b.dach(() => loft(F, [[achteck(fuss), 29.42], [achteck(oben), 39.6]], helm, { bottom: true }), DACH);
  b.dach(() => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; const [u, v] = [Math.sin(a), Math.cos(a)]; F.rod([u * fuss, 29.42, v * fuss], [u * oben, 39.6, v * oben], lod ? 0.1 : 0.085, zink, { seg: 4, r1: 0.05 }); } });
  b.dach(() => F.ball(0, 39.9, 0, 0.42, kugel, { ws: lod ? 6 : 12, hs: lod ? 4 : 8 }));
  F.rod([0, 40.2, 0], [0, 42.5, 0], 0.07, kreuz, { seg: 5, caps: true });
  F.rod([-0.92, 41.4, 0], [0.92, 41.4, 0], 0.07, kreuz, { seg: 5, caps: true });
  if (!lod) b.xf([0, 41.4, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.48, 0.045, kreuz, { seg: 16, tube: 4 }));
}

// ---- Unten am Turm: Portal, großes Fenster und Strebepfeiler -------------------------------------------------------------------------------------
const STREBE = [[0, 1.6, 1.7], [3.3, 1.6, 1.7], [3.75, 1.43, 1.5], [7.9, 1.43, 1.5], [9, 1.43, 1.3], [12.3, 1.43, 1.3], [12.3, 1.62, 1.42], [12.42, 1.62, 1.42], [14.2, 1.12, 0.75], [15.35, 1.12, 0.75]];
function portal(b) {
  const { F, lod } = b;
  const { sand, tuer, tief, eisen } = FARBE;
  const V = 1.62; // so weit steht es vor der Turmwand
  const n = lod ? 4 : 10;
  // die Vorderseite mit dem Giebel und der Öffnung, innen geht es schräg hinein
  F.extrude([[-1.78, 0], [1.78, 0], [1.78, 4.2], [0, 7.8], [-1.78, 4.2]], 0, V, sand, { caps: 'f', holes: [arch(0, 3.3, 0.02, 5, n, true)] });
  brett(b, [[-2.12, 3.42], [0, 7.95], [2.12, 3.42]], 0.5, V - 0.3, V + 0.16, FARBE.quader);
  for (const s of [-1, 1]) {
    const p = [[s * 2.02, 3.5, V - 0.2], [s * 2.02, 3.5, 0], [0, 7.82, 0], [0, 7.82, V - 0.2]];
    b.dach(() => F.quad(...(s > 0 ? p : p.reverse()), sand));
  }
  bogen(b, 0, 3.3, 0.02, 5, 0.9, 1.02, sand, { holes: [arch(0, 2.72, 0.02, 4.64, n, true)] });
  bogen(b, 0, 2.74, 0.02, 4.66, 0.5, 0.52, sand, EBEN);
  if (!lod) for (const [q, w] of [[1.1, 3.42], [0.7, 2.86]]) b.xf([0, 0, q], [0, 0, 0], 1, () => { const [a, i] = [arch(0, w, 2.4, w * 0.82, n, true), arch(0, w - 0.24, 2.4, w * 0.82 - 0.14, n, true)]; F.extrude(a, 0, 0.09, FARBE.quader, { caps: 'f', holes: [i.map(([x, y]) => [x, Math.max(y, 2.41)])] }); });
  // zwei Säulen, die blaugraue Tür mit ihren Beschlägen, darüber das blinde Kleeblatt
  for (const s of [-1, 1]) {
    F.rod([s * 1.5, 0.3, 1.2], [s * 1.5, 2.3, 1.2], 0.11, FARBE.quader, { seg: lod ? 5 : 8 });
    F.frust(s * 1.5, 2.3, 1.2, 0.24, 0.24, 0.4, 0.4, 0.28, FARBE.quader, { bottom: true });
    F.box(s * 1.5, 0.02, 1.2, 0.36, 0.3, 0.36, sand, { skip: 'b' });
    F.rect(s * 0.56, 0.06, 0.55, 0.92, 2.52, tuer);
    if (lod) continue;
    for (let i = 1; i < 4; i++) F.rect(s * 0.56 + (i - 2) * 0.23, 0.08, 0.556, 0.02, 2.48, eisen);
    for (const y of [0.6, 1.98]) { b.at(0, 0, 0.552, 0, () => { strebe(b, s * 0.98, y, s * 0.24, y, eisen, 0.07); strebe(b, s * 0.34, y - 0.24, s * 0.34, y + 0.24, eisen, 0.05); }); F.extrude(circle(0.26, 10, s * 0.6, y), 0.56, 0.572, eisen, { ...EBEN, holes: [circle(0.2, 10, s * 0.6, y)] }); }
  }
  F.rect(0, 0.04, 0.54, 2.16, 2.62, tief);
  F.box(0, 0.04, 0.56, 0.2, 2.62, 0.1, sand, { skip: 'kb' });
  F.box(0, 2.62, 0.56, 2.5, 0.16, 0.12, sand, { skip: 'k', bottom: true });
  // (drei Bögen eines Kleeblatts, nur als feine Linie in der Fläche)
  for (const [u, v] of [[0, 0.3], [-0.29, -0.2], [0.29, -0.2]]) F.extrude(circle(0.34, lod ? 6 : 12, u, 3.62 + v), 0.52, lod ? 0.53 : 0.532 + (u + 0.29) * 0.01, FARBE.quader, EBEN);
  // im Giebel ein Kreuz mit vier runden Enden, auf der Spitze die Blume aus Stein
  b.at(0, 6.05, V, 0, () => {
    for (const [i, [u, v]] of [[0, 0.32], [0, -0.32], [-0.32, 0], [0.32, 0]].entries()) F.extrude(circle(0.31, lod ? 6 : 12, u, v), -0.01, 0.012 + i * 0.003, tief, EBEN);
    F.rect(0, -0.44, 0.034, 0.13, 0.88, sand);
    F.rect(0, -0.065, 0.036, 0.88, 0.13, sand);
  });
  F.frust(0, 7.6, V - 0.07, 0.5, 0.46, 0.24, 0.24, 0.85, sand, { bottom: true });
  F.box(0, 8.42, V - 0.07, 0.62, 0.16, 0.6, FARBE.dunkel, { bottom: true });
  for (const [u, v] of [[-0.3, 0], [0.3, 0], [0, 0.3], [0, -0.3]]) F.ball(u, 8.86, V - 0.07 + v, 0.24, sand, { ws: lod ? 5 : 7, hs: lod ? 3 : 5 });
  F.frust(0, 8.56, V - 0.07, 0.26, 0.26, 0.2, 0.2, 1.4, FARBE.quader, {});
}
function turmfuss(b) {
  const { F, G, lod } = b;
  const { stein, sand, dunkel, glas } = FARBE;
  F.box(0, 0, 0, 2 * UR, 15.2, 2 * UR, stein, { skip: 'tb' });
  const quadrat = r => chamfer(2 * r, 2 * r);
  loft(F, [[quadrat(UR + 0.14), 15.1], [quadrat(UR + 0.14), 15.36], [quadrat(TR), GLOCKEN]], [dunkel, sand], { bottom: true, top: false });
  b.at(0, 0, UR, 0, () => {
    for (const s of [-1, 1]) {
      pfeiler(b, s * 2.63, STREBE);
      haube(b, s * 2.63, 15.35, 1.3, 1.85, 0.82, -0.3);
    }
    portal(b);
    // zwischen den Pfeilern: Fries, das Fenster mit der Rosette und die drei Bahnen darunter
    fries(b, -1.9, 1.9, 14.72);
    streu(b, -1.8, 1.8, 13, 14.4, (x, y) => Math.abs(x) < 1.75 - (y - 13) * 0.5);
    leiste(b, 0, 7.8, 3.8, 0.24, 0.3, dunkel);
    F.frust(0, 8.04, 0, 3.6, 0.7, 3.2, 0.3, 0.4, dunkel, { skip: 'k' });
    bogen(b, 0, 3.1, 8.42, 6.3, -0.02, 0.16, sand, { holes: [arch(0, 2.5, 8.6, 5.8, lod ? 4 : 8, true)] });
    bogen(b, 0, 2.52, 8.6, 5.82, 0.02, 0.05, sand, EBEN);
    const licht = b.brennt(0, 9);
    b.at(0, 13, 0.05, 0, () => {
      if (lod) return void G.extrude(circle(0.8, 8), 0, 0.012, glas, { ...EBEN, licht });
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; G.extrude(circle(0.31, 9, Math.sin(a) * 0.53, Math.cos(a) * 0.53), 0, 0.012 + (i % 3) * 0.002, glas, { ...EBEN, licht }); }
      G.extrude(circle(0.4, 12), 0, 0.02, glas, { ...EBEN, licht });
      F.extrude(circle(0.36, 12), 0.02, 0.026, FARBE.zink, { ...EBEN, holes: [circle(0.31, 12)] });
    });
    leiste(b, 0, 11.86, 2.5, 0.22, 0.14, sand);
    for (const x of [-0.84, 0, 0.84]) {
      G.rect(x, 8.9, 0.064, 0.62, 2.86, glas, { licht });
      if (!lod) for (let i = 1; i < 6; i++) F.rect(x, 8.9 + i * 0.47, 0.074, 0.62, 0.03, FARBE.zink);
    }
  });
  // an den Seiten je ein Strebepfeiler, dahinter der niedrige Anbau unter seinem Pultdach aus Schiefer
  for (const s of [-1, 1]) b.at(0, 0, 0, (s * Math.PI) / 2, () => b.at(0, 0, UR, 0, () => {
    const v = -s * 2.63; // der Pfeiler steht zum Platz hin
    pfeiler(b, v, STREBE.map(([y, w, a]) => [y, w, a + 0.12]));
    haube(b, v, 15.35, 1.3, 1.85, 0.94, -0.3);
    const [x0, x1] = [v + s * 0.7, v + s * 3.6];
    const [m, w] = [(x0 + x1) / 2, Math.abs(x1 - x0)];
    F.box(m, 0, 0.75, w, 8.2, 1.5, stein, { skip: 'tkb' });
    F.extrude(outward([[0, 8.2], [1.5, 8.2], [0, 11.5]]), 0, w, stein, { caps: '', sides: false });
    for (const q of [-1, 1]) { const p = [[m + (q * w) / 2, 8.18, 0], [m + (q * w) / 2, 8.18, 1.5], [m + (q * w) / 2, 11.4, 0]]; F.poly(q < 0 ? p : p.reverse(), stein); }
    b.dach(() => F.quad([m - w / 2, 8.1, 1.68], [m + w / 2, 8.1, 1.68], [m + w / 2, 11.6, 0.02], [m - w / 2, 11.6, 0.02], FARBE.schiefer), DACH);
    b.at(m + s * 0.1, 0, 1.5, 0, () => {
      F.rect(0, 5.1, 0.02, 2.1, 2.5, sand);
      for (const x of [-0.64, 0, 0.64]) G.extrude(arch(x, 0.46, 5.4, 1.9, lod ? 4 : 6, true), 0.02, 0.032, glas, { ...EBEN, licht: b.brennt(x, 5) });
      leiste(b, 0, 3.3, w - 0.3, 0.24, 0.12, dunkel);
    });
  }));
}

// ---- Die Treppentürme links und rechts: vieleckig, mit spitzem Dach ------------------------------------------------------------------------------
function treppenturm(b, s) {
  const { F, G, lod } = b;
  const { stein, sand, dunkel, schiefer, zink, glas } = FARBE;
  const [r, zm, xm] = [1.36, -8.85, 5.5];
  const o = q => achteck(q / APO);
  F.box((s * (xm + 3.6)) / 2, 0, zm, xm - 3.6, 16, 2 * r - 0.02, stein, { skip: s > 0 ? 'tbl' : 'tbr' });
  b.at(s * xm, 0, zm, 0, () => {
    loft(F, [[o(r), 0], [o(r), 15.9]], stein, { top: false });
    for (const [y, q] of [[3.3, 0.12], [8, 0.1], [15.6, 0.14]]) loft(F, [[o(r + q), y], [o(r + q), y + 0.26]], y > 9 ? sand : dunkel, { bottom: true });
    // schmale Fenster, versetzt auf zwei Seiten wie die Stufen dahinter
    for (const [a, hoehen] of [[Math.PI / 4, [5.7, 9.3, 13.6]], [Math.PI / 2, [4.6, 8.6, 13.6]]]) b.at(0, 0, 0, s * a, () => b.at(0, 0, r, 0, () => {
      for (const y of hoehen) { F.rect(0, y - 0.14, 0.014, 0.62, 1.74, sand); G.rect(0, y, 0.026, 0.34, 1.42, glas, { licht: b.brennt(a, y) }); }
      if (!lod) for (const q of [-1, 1]) ecke(b, (q * r * 0.8284) / 2 * 0.98, -q, 0.2, 3.2);
    }));
    b.dach(() => loft(F, [[o(r + 0.24), 15.84], [o(0).map(() => [0, 0]), 21]], schiefer, { bottom: true, top: false }), DACH);
    b.dach(() => F.ball(0, 21.15, 0, 0.17, zink, { ws: 6, hs: 4 }));
  });
  // vom Dach läuft ein First hinüber zum Turm
  for (const q of [-1, 1]) {
    const p = [[s * 3.5, 15.84, zm + q * (r + 0.24)], [s * xm, 15.84, zm + q * (r + 0.24)], [s * xm, 20.96, zm], [s * 3.5, 20.96, zm]];
    b.dach(() => F.quad(...(q * s > 0 ? p : p.reverse()), schiefer), DACH);
  }
}

// ---- Das Schiff: vorn quer der Giebel mit dem Seitenportal, dahinter eine Achse mit großem Fenster ------------------------------------------------
const [BX, BZ, BR] = [10.2, -12.4, 2.2]; // Seitenjoch: halbe Breite der Kirche, Mitte, halbe Länge
const AX = 9.6; // Wand dahinter
const FIRST = 24.2;
function seitenjoch(b) {
  const { F, G, lod } = b;
  const { sand, tuer, glas, tief, dunkel, stein } = FARBE;
  const r = BR;
  // der Giebel steht über das Dach hinaus, auf ihm liegen helle Platten
  F.extrude([[-r - 0.05, 12.6], [r + 0.05, 12.6], [r + 0.05, 13.5], [0, 17.1], [-r - 0.05, 13.5]], -0.5, 0.02, stein, { bottom: true });
  brett(b, [[-r - 0.32, 13.4], [-r - 0.05, 13.55], [0, 17.4], [r + 0.05, 13.55], [r + 0.32, 13.4]], 0.34, -0.56, 0.12, FARBE.quader);
  F.frust(0, 17.2, -0.22, 0.34, 0.34, 0.14, 0.14, 1.1, sand, {});
  F.box(0, 18, -0.22, 0.56, 0.16, 0.2, sand, { bottom: true });
  for (const [x, y, h] of [[0, 13.7, 2.2], [-0.85, 13.7, 1.1], [0.85, 13.7, 1.1]]) {
    F.rect(x, y - 0.12, 0.034, 0.74, h + 0.24, sand);
    F.rect(x, y, 0.046, 0.46, h, tief);
    if (!lod) for (let i = 0; i < h / 0.2 - 1; i++) F.quad([x - 0.22, y + 0.04 + i * 0.2, 0.1], [x + 0.22, y + 0.04 + i * 0.2, 0.1], [x + 0.22, y + 0.17 + i * 0.2, 0.05], [x - 0.22, y + 0.17 + i * 0.2, 0.05], FARBE.lamelle);
  }
  fries(b, -r + 0.1, r - 0.1, 12.5);
  masswerk(b, 5.5, 6.3);
  leiste(b, 0, 3.5, 2 * r - 0.1, 0.24, 0.14, dunkel);
  streu(b, -r + 0.6, r - 0.6, 0.4, 12.2, (x, y) => (Math.abs(x) < 1.75 && y > 4.4) || Math.abs(x) < 1.5);
  // unten die kleine Tür unter ihrem spitzen Giebel, darüber ein rundes Fenster
  const d = lod ? 4 : 8;
  F.extrude([[-1.24, 0], [1.24, 0], [1.24, 3.9], [0, 6.3], [-1.24, 3.9]], 0, 0.42, sand, { caps: 'f' });
  brett(b, [[-1.42, 3.68], [0, 6.44], [1.42, 3.68]], 0.24, 0.2, 0.52, FARBE.quader);
  F.frust(0, 6.3, 0.36, 0.24, 0.24, 0.16, 0.16, 0.66, sand, {});
  F.extrude(arch(0, 1.86, 0.3, 4.1, d, true), 0.42, 0.436, dunkel, EBEN);
  F.extrude(arch(0, 1.7, 0.3, 4, d, true), 0.436, 0.45, sand, EBEN);
  F.rect(0, 0.3, 0.462, 1.5, 2.5, tief);
  for (const s of [-1, 1]) F.rect(s * 0.36, 0.34, 0.474, 0.66, 2.4, tuer);
  G.extrude(circle(0.48, lod ? 8 : 14, 0, 3.4), 0.45, 0.464, glas, { ...EBEN, licht: b.brennt(0, 3) });
  for (let i = 0; i < 2; i++) F.box(0, 0, 0.55 + i * 0.16, 2.3 + i * 0.3, 0.3 - i * 0.15, 0.7 + i * 0.32, FARBE.stufe, { skip: 'kb' });
  for (const s of [-1, 1]) ecke(b, s * r, -s, 3.9, 12.2);
}
function schiff(b) {
  const { F, G, lod } = b;
  const { stein, sand, dunkel, schiefer, zink, glas, tief, helm } = FARBE;
  const zv = BZ + BR; // hier beginnt es, gleich hinter dem Turm
  const dach = y => 5.1 * ((FIRST - y) / (FIRST - 16.4)); // halbe Breite des großen Dachs
  F.extrude([[-dach(16.4) + 0.1, 11.5], [dach(16.4) - 0.1, 11.5], [dach(16.4) - 0.1, 16.36], [0, FIRST - 0.14], [-dach(16.4) + 0.1, 16.36]], HINTEN, zv - 0.04, stein, { caps: 'fb', sides: false });
  b.dach(() => { for (const s of [-1, 1]) { const p = [[s * 5.22, 16.24, zv + 0.02], [s * 5.22, 16.24, HINTEN - 0.1], [0, FIRST, HINTEN - 0.1], [0, FIRST, zv + 0.02]]; F.quad(...(s > 0 ? p : p.reverse()), schiefer); } }, DACH);
  F.box(0, 0, (BZ - BR + HINTEN) / 2, 2 * AX, 12.95, BZ - BR - HINTEN, stein, { skip: 'tbf' });
  F.box(0, 0, BZ, 2 * BX, 12.7, 2 * BR, stein, { skip: 'tb' });
  for (const s of [-1, 1]) {
    // die Wand unter dem großen Dach, das Pultdach des Seitenschiffs und das Dach des Seitenjochs
    const zm = (BZ + HINTEN) / 2;
    F.box(s * 4.96, 12.5, zm, 0.2, 3.76, BZ - HINTEN, zink, { skip: 'tb' });
    const p = [[s * (AX + 0.34), 12.84, BZ - 0.3], [s * (AX + 0.34), 12.84, HINTEN - 0.1], [s * 5.02, 15.9, HINTEN - 0.1], [s * 5.02, 15.9, BZ - 0.3]];
    b.dach(() => F.quad(...(s > 0 ? p : p.reverse()), schiefer), DACH);
    const u = [[s * (AX + 0.34), 12.83, HINTEN - 0.1], [s * (AX + 0.34), 12.83, BZ - BR], [s * (AX - 0.06), 12.83, BZ - BR], [s * (AX - 0.06), 12.83, HINTEN - 0.1]];
    F.quad(...(s > 0 ? u : u.reverse()), tief);
    const h = [[s * AX, 12.9, HINTEN], [s * 5.02, 12.9, HINTEN], [s * 5.02, 15.84, HINTEN]];
    F.poly(s > 0 ? h : h.reverse(), stein);
    for (const q of [-1, 1]) {
      const v = [[s * 3.6, 12.64, BZ + q * (BR + 0.3)], [s * (BX - 0.44), 12.64, BZ + q * (BR + 0.3)], [s * (BX - 0.44), 16.6, BZ], [s * 3.6, 16.6, BZ]];
      b.dach(() => F.quad(...(q * s > 0 ? v : v.reverse()), schiefer), DACH);
      const w = [[s * 3.6, 12.63, BZ + q * (BR + 0.3)], [s * (BX - 0.44), 12.63, BZ + q * (BR + 0.3)], [s * (BX - 0.44), 12.63, BZ + q * (BR - 0.05)], [s * 3.6, 12.63, BZ + q * (BR - 0.05)]];
      F.quad(...(q * s > 0 ? w.reverse() : w), tief);
    }
    b.at(s * BX, 0, BZ, (s * Math.PI) / 2, () => seitenjoch(b));
    // vorn neben dem Turm: Fries, Gesims und Ecksteine
    b.at(0, 0, zv, 0, () => {
      fries(b, ...(s > 0 ? [6.9, BX - 0.2] : [-BX + 0.2, -6.9]), 12.24);
      leiste(b, s * 8.5, 3.3, 3.3, 0.24, 0.12, dunkel);
      ecke(b, s * BX, -s, 3.9, 12);
      streu(b, ...(s > 0 ? [7.1, BX - 0.7] : [-BX + 0.7, -7.1]), 0.4, 11.8);
    });
    // schräg an den Ecken des Seitenjochs die Strebepfeiler
    for (const [q, z] of [[1, BZ + BR], [-1, BZ - BR]]) b.at(s * (BX - 0.16), 0, z - q * 0.16, s * (q > 0 ? 1 : 3) * (Math.PI / 4), () => pfeiler(b, 0, [[0, 0.9, 1.3], [3.3, 0.9, 1.3], [3.8, 0.8, 1.1], [8.2, 0.8, 1.1], [9.6, 0.8, 0.8], [11, 0.8, 0.8], [12.3, 0.7, 0.25]]));
    // die nächste Achse: großes Fenster, darunter zwei kleine
    b.at(s * AX, 0, -17.4, (s * Math.PI) / 2, () => {
      masswerk(b, 5.5, 6.3);
      fries(b, -2.6, 2.6, 12.42);
      leiste(b, 0, 3.6, 5.2, 0.24, 0.14, dunkel);
      for (const x of [-0.72, 0.72]) { F.rect(x, 0.85, 0.02, 1.16, 2.72, sand); G.rect(x, 1.15, 0.034, 0.76, 2.2, glas, { licht: b.brennt(x, 1) }); }
      streu(b, -2.4, 2.4, 0.5, 12, (x, y) => Math.abs(x) < 1.8 || y < 0);
      pfeiler(b, s * 2.5, [[0, 1, 1], [3.5, 1, 1], [3.9, 0.96, 0.8], [11.6, 0.96, 0.8], [12.6, 0.9, 0.2]]);
    });
    // auf dem Dach ein Fensterchen unter seinem spitzen Hut
    const [dx, dz] = [dach(18.1), -17];
    b.at(s * (dx + 0.1), 18, dz, (s * Math.PI) / 2, () => {
      F.box(0, 0, -0.7, 0.86, 1.05, 1.4, FARBE.gaube, { skip: 'tb' });
      F.rect(0, 0.2, 0.014, 0.5, 0.62, tief);
      b.dach(() => F.frust(0, 1, -0.45, 1.16, 1.2, 0.08, 0.08, 2.1, helm, { bottom: true }), DACH);
      b.dach(() => F.ball(0, 3.2, -0.45, 0.11, zink, { ws: 5, hs: 3 }));
    });
  }
  if (!lod) F.box(0, FIRST - 0.06, (zv + HINTEN) / 2, 0.2, 0.12, zv - HINTEN - 0.2, zink, { bottom: true });
}

// ---- Davor: Mauer, Zaun, Tor und die Treppe zum Portal ---------------------------------------------------------------------------------------------
const [HALB, VORN, TOR] = [12.4, 2.15, 1.5]; // halbe Breite des Kirchhofs, Vorderseite der Mauer, halbe Breite des Tors
function hof(b) {
  const { F, lod } = b;
  const { mauer, gras, basalt, stufe, dunkel, rost } = FARBE;
  const [zh, zt] = [HINTEN - 0.02, -0.72];
  for (const s of [-1, 1]) {
    const [x0, x1] = [TOR + 0.3, HALB];
    F.box((s * (x0 + x1)) / 2, 0, (VORN + zh) / 2, x1 - x0, T - 0.06, VORN - zh, mauer, { skip: 'tb' });
    F.box((s * (x0 + x1)) / 2, T - 0.06, (VORN - 0.24 + zh) / 2, x1 - x0, 0.05, VORN - 0.24 - zh, gras, { skip: 'bfk' });
    b.dach(() => F.box((s * (x0 + x1 + 0.06)) / 2, T - 0.14, VORN - 0.18, x1 - x0 + 0.06, 0.3, 0.5, dunkel, { bottom: true }));
    F.box((s * (x0 + x1)) / 2, 0, VORN + 0.03, x1 - x0 - 0.05, 0.32, 0.1, dunkel, { skip: 'kb' });
    b.at(0, 0, VORN, 0, () => streu(b, ...(s > 0 ? [x0 + 0.3, x1 - 0.2] : [-x1 + 0.2, -x0 - 0.3]), 0.42, 1.4));
    zaun(b, s * (x0 + 0.5), s * (x1 - 0.1), VORN - 0.18);
    pfosten(b, s * (TOR + 0.42));
  }
  // zwischen den Pfosten neun Stufen, oben ein Absatz bis zum Portal
  const n = 9;
  const [d, h] = [(VORN - 0.25 - zt) / n, T / n];
  for (let i = 0; i < n; i++) {
    const z = VORN - 0.25 - i * d;
    F.box(0, 0, (z + zt - 1.4) / 2, 2 * TOR + 0.62, (i + 1) * h - 0.04, z - zt + 1.4, dunkel, { skip: 'tkblr' });
    F.box(0, (i + 1) * h - 0.05, (z + 0.03 + (i < n - 1 ? z - d : zt - 1.4)) / 2, 2 * TOR + 0.62, 0.05, z + 0.03 - (i < n - 1 ? z - d : zt - 1.4), stufe, { skip: 'klr', bottom: true });
  }
  F.box(0, 0, (zt - 1.4 + zh) / 2, 2 * TOR + 0.64, T - 0.03, zt - 1.4 - zh, basalt, { skip: 'bflr' });
  // links ist der Flügel zu, rechts steht er offen
  const fluegel = () => {
    F.box(0, 0.12, 0, 1.4, 0.07, 0.05, rost, { bottom: true });
    F.box(0, 1.15, 0, 1.4, 0.07, 0.05, rost, { bottom: true });
    F.box(0, 1.95, 0, 1.4, 0.07, 0.05, rost, { bottom: true });
    for (let i = 0; i <= (lod ? 3 : 8); i++) { const x = -0.68 + (i * 1.36) / (lod ? 3 : 8); F.box(x, 0.12, 0, i % 8 ? 0.035 : 0.07, i % 8 ? 2.1 : 2.4, 0.035, rost, { skip: 'b' }); }
    if (!lod) for (const x of [-0.34, 0.34]) for (const y of [0.4, 1.4]) { b.at(x, y, 0.02, 0, () => { strebe(b, -0.3, 0, 0.3, 0.5, rost, 0.04); strebe(b, -0.3, 0.5, 0.3, 0, rost, 0.04); }); }
  };
  b.at(-TOR + 0.74, 0, VORN - 0.1, 0, fluegel);
  b.at(TOR - 0.06, 0.6, VORN - 0.95, Math.PI / 2, fluegel);
}
/** Eiserner Zaun auf der Mauer: zwei Stangen, dünne Stäbe und alle zwei Meter ein Pfosten mit Spitze. */
function zaun(b, xa, xb, z) {
  const { F, lod } = b;
  const { rost } = FARBE;
  const [x0, x1] = [Math.min(xa, xb), Math.max(xa, xb)];
  const [m, w, y] = [(x0 + x1) / 2, x1 - x0, T + 0.16];
  for (const h of [0.12, 0.84]) F.box(m, y + h, z, w, 0.05, 0.05, rost, { bottom: true });
  const felder = Math.round(w / 1.9);
  for (let i = 0; i <= felder; i++) {
    const x = x0 + (i * w) / felder;
    F.box(x, y - 0.02, z, 0.07, 1.16, 0.07, rost, { skip: 'b' });
    F.frust(x, y + 1.14, z, 0.14, 0.14, 0.02, 0.02, 0.24, rost, { bottom: true });
    if (i === felder) break;
    const n = lod ? 3 : 7;
    for (let j = 1; j < n; j++) F.box(x + (j * w) / felder / n, y - 0.02, z, 0.03, 0.9, 0.03, rost, { skip: 'tb' });
  }
}
/** Torpfosten aus Basalt mit kleinem Giebel und Laterne. */
function pfosten(b, x) {
  const { F, G, lod } = b;
  const { basalt, dunkel, laterne, milch, eisen, tief } = FARBE;
  b.at(x, 0, VORN + 0.02, 0, () => {
    F.box(0, 0, 0, 1.02, 0.42, 1.02, basalt, { skip: 'b' });
    F.box(0, 0.42, 0, 0.94, 1.1, 0.94, basalt, { skip: 'tb' });
    F.frust(0, 1.52, 0, 0.94, 0.94, 0.76, 0.76, 0.3, dunkel, {});
    F.box(0, 1.82, 0, 0.74, 0.84, 0.74, basalt, { skip: 'tb' });
    F.box(0, 2.66, 0, 0.88, 0.14, 0.88, dunkel, { bottom: true });
    F.box(0, 2.8, 0, 0.7, 0.74, 0.7, basalt, { skip: 'tb' });
    if (!lod) for (const a of [0, Math.PI / 2, -Math.PI / 2]) b.at(0, 0, 0, a, () => b.at(0, 0, 0.35, 0, () => {
      brett(b, [[-0.42, 2.84], [0, 3.52], [0.42, 2.84]], 0.13, -0.02, 0.09, dunkel);
      for (const [i, [u, v]] of [[0, 0.1], [-0.09, -0.05], [0.09, -0.05]].entries()) F.extrude(circle(0.085, 8, u, 3.04 + v), 0, 0.012 + i * 0.002, tief, EBEN);
    }));
    F.box(0, 3.54, 0, 0.9, 0.16, 0.9, dunkel, { bottom: true });
    F.rod([0, 3.7, 0], [0, 3.86, 0], 0.09, eisen, { seg: 5 });
    G.frust(0, 3.86, 0, 0.36, 0.36, 0.56, 0.56, 0.5, milch, { bottom: true, licht: true });
    b.dach(() => F.frust(0, 4.36, 0, 0.76, 0.76, 0.12, 0.12, 0.26, laterne, { bottom: true }));
  });
}

export const marktkircheNeuwied = quader(bruchstein(bauwerk(24, 18.6, 42, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  hof(b);
  b.at(0, T, 0, 0, () => {
    b.at(0, 0, TZ, 0, () => { turmfuss(b); turmspitze(b); });
    for (const s of [-1, 1]) treppenturm(b, s);
    schiff(b);
  });
})), FARBE.stein, FARBE.mauer), FARBE.sand);

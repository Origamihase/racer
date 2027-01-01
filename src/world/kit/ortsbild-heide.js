// Heide, die St.-Jürgen-Kirche hinter dem St.-Georg-Brunnen: weiß gekalkt mit rotem Ziegeldach, dem Anbau zum Platz und dem
// schlanken, verschieferten Holzturm über dem Westgiebel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. x = 0 ist der Westgiebel, z = 0 die Vorderwand des Anbaus.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, davorFrei } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, ngon, outward } from './wahrzeichen-formen.js';
import { achteck, rundum } from './ortsbild-kirchen.js';

const { PI, cos, sin } = Math;
const S = 0.86;
const FARBE = {
  weiss: mix(PUTZ.hell[0], FASSADE.weiss, 0.55), holz: mix(FASSADE.weiss, FASSADE.kalk, 0.25), sockel: mix(FASSADE.kalk, STEIN.bruch, 0.2), ziegel: mix(DECKE.hellrot, DECKE.orange, 0.3), grat: mix(DECKE.hellrot, DECKE.moench, 0.35),
  schiefer: mix(DECKE.schiefer, DECKE.schieferhell, 0.4), helm: mix(DECKE.schiefer, FASSADE.anthrazit, 0.3), blei: mix(FASSADE.zink, DECKE.zinn, 0.4), kupfer: mix(P.petrol, FASSADE.nebel, 0.35), ort: mix(FASSADE.anthrazit, LACK.kornblume, 0.22),
  dunkel: mix(HOLZ.schwarz, FASSADE.anthrazit, 0.5), glas: mix(P.ink, FASSADE.anthrazit, 0.4), netz: mix(FASSADE.nebel, FASSADE.zink, 0.5), blau: mix(LACK.kornblume, P.petrol, 0.45), stein: mix(STEIN.kalk, STEIN.bruch, 0.3), gold: P.gold,
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ==== Maße =================================================================================================================================
const [HOCH, FIRST] = [5.5, 15.4]; // Oberkante der Mauern, First des Langhauses
const [ZV, ZH] = [-10.5, -22]; // Vorder- und Rückwand des Langhauses
const ZM = (ZV + ZH) / 2;
const NEIGUNG = (FIRST - HOCH) / ((ZV - ZH) / 2);
const [AL, AR, AFIRST] = [19.3, 31.1, 14.2]; // der Anbau: linke und rechte Wand, First
const CHOR = [[40.9, ZV], [44.4, -12], [46.6, -14.7], [46.6, -18.1], [44.5, -21.4], [40.9, ZH]];
const SPITZE = [39.7, FIRST, ZM];
const [TX, TZ] = [4.6, ZM]; // Achse des Turms

// ==== Fenster und Türen ====================================================================================================================
/** Rundbogenfenster: dunkles Glas im Bleinetz, darunter die Steinbank. x Mitte, y Unterkante. */
function fenster(b, x, y, w, h) {
  const { F, G, lod } = b;
  const n = lod ? 5 : 10;
  const form = arch(x, w, y, h, n);
  if (b.brennt(x, y)) G.extrude(form, 0.01, 0.02, FARBE.glas, { ...FLACH, licht: true });
  else F.extrude(form, 0.01, 0.02, FARBE.dunkel, FLACH);
  F.box(x, y - 0.13, 0.06, w + 0.24, 0.13, 0.2, FARBE.sockel, VORN);
  if (lod) return;
  for (const t of [-0.25, 0, 0.25]) F.rect(x + t * w, y, 0.032, 0.035, h - (t ? w * 0.07 : 0), FARBE.netz);
  for (let v = 1; v < 6; v++) F.rect(x, y + (h - w / 2) * v / 5 - 0.02, 0.034, w, 0.035, FARBE.netz);
}
/** Kurze schwarze Maueranker unter der Traufe. */
function anker(b, von, bis, n) {
  if (!b.lod) for (let i = 0; i < n; i++) b.F.box(von + (bis - von) * (i + 0.5) / n, HOCH - 1.05, 0.03, 0.07, 0.75, 0.06, FARBE.dunkel, VORN);
}

// ==== Mauern ===============================================================================================================================
function mauern(b) {
  const { F, lod } = b;
  const { weiss, sockel, dunkel, blau, stein, holz, netz } = FARBE;
  loft(F, [[[[0.4, ZV], ...CHOR, [0.4, ZH]], 0], [[[0.4, ZV], ...CHOR, [0.4, ZH]], HOCH]], weiss, {});
  F.box((AL + AR) / 2, 0, ZV / 2, AR - AL, HOCH, -ZV, weiss, { skip: 'kb' });
  F.box((AL + AR) / 2, 0, ZV / 2 + 0.06, AR - AL + 0.24, 0.45, -ZV, sockel, { skip: 'kb' });
  // Die Vorderwand des Anbaus: drei hohe Fenster, zwischen den ersten beiden die Sonnenuhr
  for (const x of [22, 25.1, 28.5]) fenster(b, x, 1.45, 1.15, 3.3);
  b.at(0, 0, 0, 0, () => anker(b, AL + 0.6, AR - 0.6, 7));
  if (!lod) {
    for (let i = 0; i < 9; i++) { const a = PI + (i + 0.5) / 9 * PI; F.rect(23.55 + cos(a) * 0.62, 3.5 + sin(a) * 0.62, 0.02, 0.09, 0.14, dunkel); }
    F.box(23.55, 3.42, 0.16, 0.2, 0.42, 0.34, dunkel, { bottom: true });
    for (let i = 0; i < 4; i++) F.rect(23.55, 2.5 - i * 0.26, 0.02, 0.6 - (i % 2) * 0.14, 0.1, dunkel);
  }
  // Die rechte Seite des Anbaus: zwei große Fenster, ein kleineres über der zugemauerten Tür
  b.at(AR, 0, 0, PI / 2, () => {
    fenster(b, 2.3, 1.45, 1.15, 3.3); fenster(b, 5.6, 1.45, 1.15, 3.3); fenster(b, 8.7, 2.45, 0.95, 2.2);
    F.extrude(arch(8.7, 1.05, 0.05, 2, lod ? 4 : 8), 0, 0.015, sockel, FLACH);
    anker(b, 0.5, 10, 7);
    F.box(0.45, 0, 0.1, 0.13, HOCH - 0.3, 0.13, netz, VORN);
  });
  // Die linke Seite des Anbaus und das Langhaus davor
  b.at(AL, 0, 0, -PI / 2, () => { for (const x of [-8, -5, -2]) fenster(b, x, 1.45, 1.15, 3.3); });
  b.at(0, 0, ZV, 0, () => {
    for (const x of [3.4, 7.2, 11, 14.8, 18]) fenster(b, x, 1.75, 1.1, 2.8);
    // Rechts vom Anbau die blaue Tür mit einem kurzen Fenster darüber, dann zwei hohe
    F.extrude(arch(33.2, 1.62, 0, 2.55, lod ? 5 : 10), 0, 0.02, sockel, FLACH);
    F.extrude(arch(33.2, 1.38, 0.05, 2.35, lod ? 5 : 10), 0.02, 0.05, blau, { caps: 'f' });
    if (!lod) { F.rect(33.2, 0.05, 0.056, 0.05, 2.3, dunkel); F.ball(33.36, 1.15, 0.09, 0.05, FARBE.gold, { ws: 5, hs: 4 }); }
    fenster(b, 33.2, 2.85, 1.1, 1.85); fenster(b, 36.4, 1.75, 1.1, 2.8); fenster(b, 39.2, 1.75, 1.1, 2.8);
    F.box(37.9, 0, 0.1, 0.13, HOCH - 0.3, 0.13, netz, VORN);
  });
  // Der Chor: in jeder Wand ein kurzes Fenster, an den Ecken Strebepfeiler mit Ziegelschräge
  for (let i = 0; i < 4; i++) {
    const [[x0, z0], [x1, z1]] = [CHOR[i], CHOR[i + 1]];
    b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0), () => fenster(b, 0, 2.35, 0.95, 2.1));
  }
  for (const [i, a] of [[0, 0.2], [1, 0.65], [2, 1.2], [3, 1.95]]) b.at(CHOR[i][0], 0, CHOR[i][1], a, () => {
    F.box(0, 0, 0.35, 0.85, 4.35, 0.9, weiss, { skip: 'kb' });
    b.dach(() => F.poly([[-0.5, 4.36, 0.88], [0.5, 4.36, 0.88], [0.5, 4.95, 0], [-0.5, 4.95, 0]], FARBE.ziegel));
  });
  // Der Westgiebel überragt das Dach, ein blaugrauer Ortgang fasst ihn ein
  b.at(0, 0, ZM, -PI / 2, () => {
    const h = (ZV - ZH) / 2;
    F.extrude([[-h - 0.1, 0], [h + 0.1, 0], [h + 0.1, HOCH + 0.35], [0, FIRST + 0.5], [-h - 0.1, HOCH + 0.35]], -0.55, 0, weiss, { caps: 'fb' });
    for (const s of [-1, 1]) F.extrude(outward([[s * (h + 0.22), HOCH + 0.3], [0, FIRST + 0.62], [0, FIRST + 0.02], [s * (h - 0.1), HOCH + 0.05]]), -0.62, 0.08, FARBE.ort, { caps: 'fb', bottom: true });
    for (const [y, w] of [[HOCH - 0.05, 2 * h], [9.6, 6.2], [12.6, 2.7]]) F.box(0, y, 0.06, w, 0.2, 0.22, sockel, VORN);
    fenster(b, 0, 10.2, 1.05, 2); for (const s of [-1, 1]) { fenster(b, s * 1.6, 6.3, 1.1, 2.4); fenster(b, s * 3.6, 1.9, 1.15, 2.6); }
    F.extrude(arch(0, 1.7, 0, 2.7, lod ? 5 : 10), 0, 0.05, blau, FLACH);
    F.box(0, 3, 0.05, 1.5, 1.5, 0.12, stein, VORN);
    if (!lod) for (const [x, y] of [[-3.9, 7], [3.9, 7], [-1.7, 10.9], [1.7, 10.9]]) F.box(x, y, 0.03, 0.07, 0.75, 0.06, dunkel, VORN);
  });
  // Weiße Bretter unter den Traufen
  F.box((0.6 + AL) / 2, HOCH - 0.3, ZV + 0.05, AL - 0.6, 0.2, 0.12, holz, VORN);
}

// ==== Dächer ===============================================================================================================================
const UEBER = 0.28; // so weit steht das Dach vor der Wand
const TRAUFE = HOCH + 0.12 - UEBER * NEIGUNG;
/** Ein Grat aus halbrunden Ziegeln. */
const grat = (b, p, q, r = 0.14) => b.F.rod(p, q, r, FARBE.grat, { seg: b.lod ? 3 : 5, caps: true });
function daecher(b) {
  const { F, lod } = b;
  const { ziegel, dunkel, blei } = FARBE;
  const auf = z => TRAUFE + (ZV + UEBER - z) * NEIGUNG; // Höhe der vorderen Dachfläche des Langhauses
  const oben = auf(ZM);
  const first = AFIRST;
  const xm = (AL + AR) / 2;
  const kehle = ZV + UEBER - (first - TRAUFE) / NEIGUNG;
  const steil = (first - TRAUFE) / ((AR - AL) / 2 + UEBER);
  const vorn = [xm, first, -3.6];
  // Der Traufrand des Chors, von der Mitte aus nach außen geschoben
  const rand = CHOR.map(([x, z]) => { const [dx, dz] = [x - 39.5, z - ZM]; const k = 1 + UEBER / Math.hypot(dx, dz); return [39.5 + dx * k, TRAUFE, ZM + dz * k]; });
  rand[0] = [40.9, TRAUFE, ZV + UEBER]; rand[5] = [40.9, TRAUFE, ZH - UEBER];
  const spitze = [SPITZE[0], oben, ZM];
  b.dach(() => {
    F.poly([[0.5, TRAUFE, ZV + UEBER], rand[0], spitze, [0.5, oben, ZM]], ziegel);
    F.poly([rand[5], [0.5, TRAUFE, ZH - UEBER], [0.5, oben, ZM], spitze], ziegel);
    for (let i = 0; i < 5; i++) F.poly([rand[i], rand[i + 1], spitze], ziegel);
    // Der Anbau: vorn abgewalmt, hinten läuft er in das Langhaus
    const [l, r, z] = [AL - UEBER, AR + UEBER, UEBER];
    F.poly([[l, TRAUFE, z], [r, TRAUFE, z], vorn], ziegel);
    F.poly([[r, TRAUFE, z], [r, TRAUFE, ZV + UEBER], [xm, first, kehle], vorn], ziegel);
    F.poly([[l, TRAUFE, ZV + UEBER], [l, TRAUFE, z], vorn, [xm, first, kehle]], ziegel);
    grat(b, [0.5, oben, ZM], spitze); grat(b, vorn, [xm, first, kehle]);
    for (const x of [l, r]) grat(b, [x, TRAUFE, z], vorn);
    for (let i = 0; i < 4; i++) grat(b, rand[i], spitze);
  });
  // Bleikehlen zwischen Anbau und Langhaus
  for (const s of [-1, 1]) {
    const x = xm + s * ((AR - AL) / 2 + UEBER);
    const [p, q] = [[x, TRAUFE + 0.1, ZV + UEBER + 0.05], [xm, first + 0.1, kehle + 0.05]];
    F.poly(s > 0 ? [[p[0] - 0.12, p[1] + 0.2, p[2]], [p[0] + 0.2, p[1] + 0.05, p[2] - 0.1], [q[0] + 0.2, q[1] + 0.05, q[2] - 0.1], [q[0], q[1] + 0.05, q[2]]] : [[p[0] - 0.2, p[1] + 0.05, p[2] - 0.1], [p[0] + 0.12, p[1] + 0.2, p[2]], [q[0], q[1] + 0.05, q[2]], [q[0] - 0.2, q[1] + 0.05, q[2] - 0.1]], blei);
  }
  // Dunkler Schatten unter den Traufen
  const y = TRAUFE - 0.02;
  F.box(xm, y - 0.12, UEBER - 0.06, AR - AL + 2 * UEBER, 0.12, 0.1, dunkel, { bottom: true });
  F.box(AR + UEBER - 0.06, y - 0.12, (ZV + UEBER) / 2, 0.1, 0.12, -ZV - 0.4, dunkel, { bottom: true });
  F.box(36.2, y - 0.12, ZV + UEBER - 0.06, 9.4, 0.12, 0.1, dunkel, { bottom: true });
  F.box(9.9, y - 0.12, ZV + UEBER - 0.06, 18.4, 0.12, 0.1, dunkel, { bottom: true });
  // Kleine Lüfterziegel
  if (lod) return;
  for (const [x, z] of [[33, -12.6], [35.4, -14.1], [36.6, -12.4], [38.2, -13.8], [34.4, -15.2]]) F.box(x, auf(z) - 0.02, z, 0.22, 0.2, 0.26, dunkel);
  b.at(xm, 0, 0, PI / 2, () => { for (const [x, v] of [[3.6, 0.2], [6.2, 0.2], [4.6, 0.45], [7.2, 0.45], [8.8, 0.2]]) { const h = (AR - AL) / 2 + UEBER - v * 6; F.box(x, TRAUFE + v * 6 * steil - 0.02, h, 0.22, 0.2, 0.26, dunkel); } });
}

// ==== Der Turm =============================================================================================================================
const EBEN = cos(PI / 8); // Abstand der acht Seiten von der Achse, Umkreis 1
/** Ein Gesims unter jedem Absatz. */
const absatz = (F, r, y, farbe) => loft(F, [[achteck(r), y], [achteck(r + 0.22), y + 0.12], [achteck(r + 0.22), y + 0.26]], farbe, { bottom: true });
/** Weißer Rahmen mit kleinem Dreiecksgiebel um eine Öffnung. */
function gerahmt(b, y, w, h, z, fn) {
  const { F } = b;
  F.box(0, y, z + 0.03, w, h, 0.1, FARBE.holz, VORN);
  F.box(0, y - 0.14, z + 0.07, w + 0.3, 0.14, 0.2, FARBE.holz, VORN);
  F.extrude([[-w / 2 - 0.26, y + h + 0.02], [w / 2 + 0.26, y + h + 0.02], [0, y + h + 0.72]], z - 0.1, z + 0.22, FARBE.holz, { caps: 'f', bottom: true });
  fn(z + 0.09);
}
function uhr(b, y, r, z) {
  const { F, lod } = b;
  const { dunkel, gold } = FARBE;
  F.rect(0, y - r - 0.12, z + 0.005, 2 * r + 0.24, 2 * r + 0.24, dunkel);
  if (lod) { F.extrude(ngon(8, r * 0.95, 0).map(([p, q]) => [p, q + y]), z + 0.01, z + 0.02, gold, { ...FLACH, holes: [ngon(8, r * 0.74, 0).map(([p, q]) => [p, q + y])] }); return; }
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; const [c, s] = [cos(a), sin(a)]; F.poly([[-0.075, r * 0.7], [0.075, r * 0.7], [0.095, r * 0.98], [-0.095, r * 0.98]].map(([p, q]) => [p * c - q * s, y + p * s + q * c, z + 0.02]), gold); }
  F.tri([-0.05, y, z + 0.03], [0.05, y, z + 0.03], [0.34, y + 0.6, z + 0.03], gold, { beide: true });
  F.tri([0, y - 0.05, z + 0.035], [0, y + 0.05, z + 0.035], [-0.42, y + 0.2, z + 0.035], gold, { beide: true });
}
function turm(b) {
  const { F, lod } = b;
  const { schiefer, helm, holz, dunkel, kupfer, gold, blei } = FARBE;
  const U = [3.5, 2.6, 1.85, 1.72].map(r => r / EBEN); // die drei Geschosse und die Laterne
  const n = lod ? 5 : 9;
  // Unten: verschiefert, am Fuß ausgestellt, Schalluken auf den Seiten zum Platz und nach Osten
  loft(F, [[achteck(U[0] + 0.12), 8], [achteck(U[0]), 13.4], [achteck(U[0]), 19]], schiefer, {});
  absatz(F, U[0], 19, schiefer);
  b.dach(() => loft(F, [[achteck(U[0] + 0.22), 19.26], [achteck(U[1] + 0.04), 20.05]], blei, {}));
  rundum(b, 8, 0, i => {
    if (i < 1 || i > 5 || (lod && i > 3)) return;
    gerahmt(b, 15.1, 1.72, 2.6, 3.5, z => {
      F.extrude(arch(0, 1.12, 15.35, 2.1, n), z, z + 0.012, dunkel, FLACH);
      if (!lod) for (let k = 0; k < 6; k++) F.box(0, 15.5 + k * 0.27, z + 0.05, 1.06, 0.07, 0.09, schiefer, VORN);
    });
  }, -PI / 2);
  // Mitte: vier Uhren
  loft(F, [[achteck(U[1]), 19.9], [achteck(U[1]), 25.4]], schiefer, {});
  absatz(F, U[1], 25.4, schiefer);
  b.dach(() => loft(F, [[achteck(U[1] + 0.22), 25.66], [achteck(U[2] + 0.04), 26.15]], blei, {}));
  rundum(b, 4, 0, () => gerahmt(b, 21.85, 1.98, 2.1, 2.6, z => uhr(b, 22.9, 0.86, z)));
  // Oben: vier weiße Bogenfenster
  loft(F, [[achteck(U[2]), 26], [achteck(U[2]), 28.6]], schiefer, {});
  rundum(b, 4, 0, () => {
    F.extrude(arch(0, 1.26, 26.35, 1.95, n), 1.8, 1.98, holz, { caps: 'f', bottom: true });
    F.extrude(arch(0, 0.86, 26.6, 1.5, n), 1.98, 1.992, dunkel, FLACH);
    if (!lod) { F.rect(0, 26.6, 2, 0.07, 1.48, holz); for (const y of [27, 27.45]) F.rect(0, y, 2.002, 0.86, 0.06, holz); }
  });
  galerie(b, U[3], n);
  // Der Helm: Schiefer, die Spitze aus grünem Kupfer, Kugel und Fahne
  b.dach(() => {
    loft(F, [[achteck(1.62), 31.05], [achteck(1.36), 32], [achteck(0.44), 40.4]], helm, { bottom: true });
    loft(F, [[achteck(0.47), 40.35], [achteck(0.12), 45.7]], kupfer, { bottom: true });
  });
  F.ball(0, 45.95, 0, 0.36, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
  F.rod([0, 46.2, 0], [0, 48, 0], 0.05, dunkel, { seg: 4 });
  F.poly([[0.05, 47, 0], [0.85, 47.1, 0], [0.85, 47.5, 0], [0.05, 47.6, 0]], dunkel, { beide: true });
}
/** Die offene Galerie: acht weiße Bögen mit Brüstung, darüber geschweifte Giebel mit goldenen Kugeln. */
function galerie(b, r, n) {
  const { F, lod } = b;
  const { holz, dunkel, gold, blei } = FARBE;
  const e = r * EBEN;
  const seite = 2 * r * sin(PI / 8);
  loft(F, [[achteck(r + 0.02), 28.55], [achteck(r + 0.3), 28.75], [achteck(r + 0.3), 28.95]], holz, { bottom: true });
  b.dach(() => loft(F, [[achteck(r + 0.3), 28.97], [achteck(0.7), 29]], blei, {}));
  F.lathe(0, 0, 0, [[0.62, 28.9], [0.62, 31.1]], dunkel, { seg: 6 });
  rundum(b, 8, 0, () => {
    // Bogenfeld auf zwei Pfosten
    F.extrude([[-seite / 2, 29], [-seite / 2 + 0.17, 29], ...arch(0, seite - 0.34, 29, 1.95, n).slice(2).reverse(), [seite / 2 - 0.17, 29], [seite / 2, 29], [seite / 2, 31.25], [-seite / 2, 31.25]], e - 0.24, e, holz, { caps: 'fb', bottom: true });
    F.box(0, 29.62, e - 0.08, seite, 0.12, 0.16, holz, { bottom: true });
    if (!lod) for (const s of [-0.36, -0.12, 0.12, 0.36]) F.box(s, 29, e - 0.08, 0.09, 0.64, 0.09, holz, { skip: 'bt' });
    // Der geschweifte Giebel darüber
    const h = 1.05;
    // (gerade Zahl von Stücken: Nur dann liegt ein Punkt auf der Spitze, auf der die Kugel sitzt)
    const m = n + n % 2;
    const kiel = Array.from({ length: m + 1 }, (_, i) => { const t = i / m * 2 - 1; const a = Math.abs(t); return [-t * (seite / 2 + 0.06), 31.45 + h * (1 - a) * (1 - 0.55 * Math.sin(a * PI))]; });
    F.extrude([[-seite / 2 - 0.06, 31.24], [seite / 2 + 0.06, 31.24], ...kiel], e - 0.06, e + 0.12, holz, { caps: 'fb', bottom: true });
    F.ball(0, 31.45 + h + 0.1, e + 0.03, 0.12, gold, { ws: lod ? 4 : 7, hs: lod ? 3 : 5 });
  });
  // An den Ecken kleine Spitzen
  if (!lod) rundum(b, 8, r + 0.06, () => { F.rod([0, 31.2, 0], [0, 32.5, 0], 0.07, holz, { seg: 4 }); F.ball(0, 32.55, 0, 0.1, gold, { ws: 6, hs: 4 }); }, PI / 8);
}
/** Der kleine Dachreiter: bleigrauer Fuß, weiße Laterne, silberne Zwiebel. */
function dachreiter(b) {
  const { F, lod } = b;
  const { blei, holz, dunkel, gold } = FARBE;
  const y = FIRST;
  loft(F, [[achteck(1.05), y - 1.5], [achteck(0.9), y + 0.75]], blei, {});
  loft(F, [[achteck(0.92), y + 0.7], [achteck(1.08), y + 0.82], [achteck(1.08), y + 0.98]], holz, { bottom: true });
  const r = 0.92;
  const [e, seite] = [r * EBEN, 2 * r * sin(PI / 8)];
  F.lathe(0, 0, 0, [[0.3, y + 0.9], [0.3, y + 3]], dunkel, { seg: 6 });
  F.poly(achteck(1.06).map(([p, q]) => [p, y + 0.985, q]).reverse(), blei);
  rundum(b, 8, 0, () => {
    F.extrude([[-seite / 2, y + 1], [-seite / 2 + 0.1, y + 1], ...arch(0, seite - 0.2, y + 1, 1.75, lod ? 4 : 7).slice(2).reverse(), [seite / 2 - 0.1, y + 1], [seite / 2, y + 1], [seite / 2, y + 3.05], [-seite / 2, y + 3.05]], e - 0.12, e, holz, { caps: 'fb', bottom: true });
    F.box(0, y + 1, e - 0.05, seite - 0.2, 0.55, 0.05, holz, { skip: 'b' });
  });
  loft(F, [[achteck(0.95), y + 3.05], [achteck(1.18), y + 3.2], [achteck(1.18), y + 3.36]], holz, { bottom: true });
  const seg = lod ? 8 : 14;
  b.dach(() => F.lathe(0, 0, 0, [[1.08, y + 3.36], [0.92, y + 3.62], [1.12, y + 4.05], [1.16, y + 4.45], [0.98, y + 4.95], [0.62, y + 5.4], [0.32, y + 5.9], [0.16, y + 6.6], [0.06, y + 7.5]], blei, { seg }));
  F.ball(0, y + 7.6, 0, 0.17, gold, { ws: 7, hs: 5 });
  F.rod([0, y + 7.7, 0], [0, y + 8.6, 0], 0.035, dunkel, { seg: 4 });
}
/** Die niedrige Hecke um die Kirche. */
function hecke(b) {
  const farbe = mix(mix(LACK.tanne, P.grass[2], 0.35), P.ink, 0.2);
  for (const [x0, x1, z] of [[0.6, AL - 0.6, -3.4], [AR + 0.9, 45.6, -3.4]]) b.F.box((x0 + x1) / 2, 0, z, x1 - x0, 1.05, 0.9, farbe, { skip: 'b' });
}

export const juergenHeide = davorFrei(bauwerk(41.4, 18.4, 41.6, b => b.xf([-23.4 * S, 0, 1.6], [0, 0, 0], S, () => {
  mauern(b);
  daecher(b);
  b.at(TX, 0, TZ, 0, () => turm(b));
  b.at(32.4, 0, ZM, 0, () => dachreiter(b));
  hecke(b);
})));

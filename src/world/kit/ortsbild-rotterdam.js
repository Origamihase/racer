// Rotterdam, die Kubushäuser von Piet Blom, wie man sie von der Straße Blaak aus sieht: eine Reihe gelber Würfel, die auf einer Ecke stehen,
// jeder auf einem sechseckigen Schaft aus Backstein, dazwischen die roten Fenster und die Glasvorbauten.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Achsen der vorderen Würfel stehen bei z = 0.
//
// Ein Würfel auf der Ecke: Drei gelbe Flächen schauen schräg nach unten, drei aus Zink schräg nach oben. Jede Fläche hat ihr eigenes Blatt
// mit u nach rechts und v die Schräge hinauf, der Nullpunkt liegt in der Mitte; die vier Ecken sind (0, ±E) und (±E, 0).
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { BACKSTEIN } from '../../curve.js';
import { bauwerk } from './ortsbild-bau.js';
import { grow, loft, ngon } from './wahrzeichen-formen.js';

const FARBE = {
  gelb: mix(P.signYellow, LACK.ocker, 0.4), fuge: mix(LACK.ocker, P.ink, 0.45), weiss: mix(FASSADE.weiss, FASSADE.frost, 0.6), grau: mix(FASSADE.beton, FASSADE.zink, 0.35),
  stahl: mix(FASSADE.blech, LACK.taube, 0.5), zink: mix(LACK.kornblume, DECKE.zinn, 0.66), falz: mix(LACK.kornblume, FASSADE.zink, 0.62), blech: mix(LACK.kornblume, DECKE.schiefer, 0.78),
  rost: mix(DECKE.zinn, HOLZ.honig, 0.36), rahmen: mix(FASSADE.weiss, FASSADE.creme, 0.3), glas: mix(LACK.graphit, P.ink, 0.35), dachglas: mix(LACK.taube, LACK.oliv, 0.4),
  ziegel: mix(FASSADE.klinker, STEIN.bruch, 0.75), beton: mix(FASSADE.beton, P.concrete, 0.55), anstrich: mix(FASSADE.frost, LACK.kornblume, 0.22), rot: mix(P.orange, LACK.weinrot, 0.55),
  spiegel: mix(LACK.taube, FASSADE.schiefer, 0.55), sprosse: mix(FASSADE.creme, LACK.sonne, 0.18), vorbau: mix(LACK.oliv, LACK.graphit, 0.45), dunkel: mix(DECKE.pech, P.ink, 0.5), tief: FASSADE.schiefer, pflaster: mix(FASSADE.beton, FASSADE.schiefer, 0.4),
  tafel: mix(LACK.tuerkis, FASSADE.frost, 0.45), gitter: FASSADE.schiefer,
};
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Die Maße --------------------------------------------------------------------------------------------------------------------
const ACHSE = 8.65; // so weit stehen die Würfel auseinander
const KANTE = ACHSE / Math.sqrt(1.5); // dann berühren sich zwei Nachbarn mit einer Fläche
const HALB = KANTE / 2 - 0.06; // halber Würfel, mit etwas Luft zum Nachbarn
const E = HALB * Math.SQRT2;
const NEIGUNG = Math.asin(1 / Math.sqrt(3));
const PLATTE = 7; // Oberkante der Fußgängerebene
const DICK = 0.75;
const SPITZE = PLATTE + 2.2; // die untere Ecke der Würfel
const MITTE = SPITZE + (KANTE * Math.sqrt(3)) / 2;
const SCHAFT = 2.3; // Umkreis des sechseckigen Schafts
const WAND = SCHAFT * Math.cos(Math.PI / 6); // Abstand seiner Seiten von der Achse
const GRAD = Math.PI / 180;
const REIHE = [-2, -1, 0, 1, 2].map(i => i * ACHSE);
const DAHINTER = [-0.5, 1.5].map(i => i * ACHSE);
const VERSATZ = -ACHSE * Math.sqrt(0.75);

const spiegel = (pts, s) => pts.map(([u, v]) => [u * s, v]);
/** Dünne Tafel auf einer Fläche, ihre Vorderseite bei z. */
const tafel = (t, pts, z, farbe, o) => t.extrude(pts, z - 0.012, z, farbe, { ...FLACH, ...o });
/** Dasselbe mit Kanten: es steht bis z vor. */
const kasten = (t, pts, z, farbe) => t.extrude(pts, 0, z, farbe, { caps: 'f' });
/** Fenster beliebiger Form: heller Rahmen, dunkles Glas. o: { breit: Rahmen, glas, licht } */
function fenster(b, pts, o) {
  const { F, G, lod } = b;
  const { breit = 0.075, glas = FARBE.glas, licht } = o;
  if (lod) tafel(F, pts, 0.05, FARBE.rahmen);
  else kasten(F, pts, 0.06, FARBE.rahmen);
  tafel(G, grow(pts, -breit), 0.078, glas, { licht });
}
/** Wo die Gerade nu·u + nv·v = c ein Vieleck ohne einspringende Ecken schneidet: zwei Punkte oder keiner. */
function schnitt(pts, [nu, nv], c) {
  const aus = [];
  for (const [i, [u, v]] of pts.entries()) {
    const [p, q] = pts[(i + 1) % pts.length];
    const [d, e] = [nu * u + nv * v - c, nu * p + nv * q - c];
    if (d * e < 0) aus.push([u + ((p - u) * d) / (d - e), v + ((q - v) * d) / (d - e)]);
  }
  return aus;
}
/** Schmaler Streifen von p nach q. */
function strich([p, q], breite) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [x, y] = [((q[1] - p[1]) / l) * breite / 2, ((q[0] - p[0]) / l) * breite / 2];
  return [[p[0] - x, p[1] + y], [p[0] + x, p[1] - y], [q[0] + x, q[1] - y], [q[0] - x, q[1] + y]];
}
/** Die Fugen der Bretter in einem gelben Feld, alle 38 cm. */
function fugen(b, feld, n) {
  const werte = feld.map(([u, v]) => n[0] * u + n[1] * v);
  const ende = Math.max(...werte) - 0.15;
  for (let c = Math.min(...werte) + 0.4; c < ende; c += 0.54) tafel(b.F, strich(schnitt(feld, n, c), 0.035), 0.014, FARBE.fuge);
}

// ---- Die gelbe Fläche ------------------------------------------------------------------------------------------------------------
const INNEN = E - 0.5; // bis hierher reicht die weiße Blende, gemessen als |u| + v
const GIEBEL = [[0.02, 3.55], [0.5, 3.55], [0.68, 3.73], [0.24, 4.17], [0.02, 3.96]];
const HOCHFENSTER = [[[0.02, 1.86], [0.53, 1.86], [0.53, 2.36], [0.02, 2.36]], [[0.02, 0.42], [0.53, 0.42], [0.53, 1.84], [0.02, 1.84]]];
const BAND = [[[1.77, 0.36], [2.32, 0.36], [2.32, 1.34], [1.77, 1.34]], [[2.34, 0.36], [2.9, 0.36], [2.9, 1.34], [2.34, 1.34]], [[2.92, 0.36], [3.94, 0.36], [4, 0.41], [3.07, 1.34], [2.92, 1.34]]];
const FELDER = [
  [[[0.53, 3.53], [0.68, 3.72], [3.06, 1.34], [0.53, 1.34]], [-1, 1]],
  [[[1.22, 0.36], [4.04, 0.36], [4.65, -0.25], [2.2, -2.7], [1.22, -1.72]], [1, 1]],
];
/** Eine gelbe Fläche. art: 'ganz', 'innen' (oben liegt der Nachbar an, dort fehlen die Fenster) oder 'schlicht' (von keiner Seite zu sehen). */
function gelbeFlaeche(b, art, wo) {
  const { F, lod } = b;
  F.quad([0, -E, 0], [E, 0, 0], [0, E, 0], [-E, 0, 0], FARBE.gelb);
  tafel(F, [[-0.53, -2.6], [0.53, -2.6], [0.53, 3.55], [-0.53, 3.55]], 0.016, FARBE.weiss);
  for (const s of [-1, 1]) {
    tafel(F, spiegel([[0.53, -2.7], [1.22, -2.7], [1.22, 1.35], [0.53, 1.35]], s), 0.016, FARBE.grau);
    tafel(F, spiegel([[1.22, -1.72], [2.2, -2.7], [1.95, -2.95], [1.22, -2.3]], s), 0.016, FARBE.stahl);
    if (art === 'schlicht') continue;
    // Weiße Blende unter dem Dachrand
    const blende = spiegel([[0, INNEN], [0, E], [E, 0], [E - 0.25, -0.25]], s);
    if (lod) tafel(F, blende, 0.04, FARBE.weiss);
    else kasten(F, blende, 0.055, FARBE.weiss);
    tafel(F, spiegel([[1.22, 0.36], [1.75, 0.36], [1.75, 1.34], [1.22, 1.34]], s), 0.016, FARBE.weiss);
    if (art === 'ganz') {
      fenster(b, spiegel(GIEBEL, s), { licht: b.brennt(wo, s) });
      for (const [i, scheibe] of HOCHFENSTER.entries()) fenster(b, spiegel(scheibe, s), { licht: b.brennt(wo + 1, i) });
    }
    for (const [i, scheibe] of BAND.entries()) fenster(b, spiegel(scheibe, s), { licht: b.brennt(wo + s * 2, i > 1) });
    if (lod) continue;
    for (const [feld, [nu, nv]] of FELDER) fugen(b, spiegel(feld, s), [nu * s, nv]);
    tafel(F, spiegel([[0.53, -0.39], [1.22, -0.39], [1.22, -0.36], [0.53, -0.36]], s), 0.03, FARBE.fuge);
    tafel(F, spiegel([[1.2, -2.2], [1.235, -2.2], [1.235, 1.34], [1.2, 1.34]], s), 0.03, FARBE.fuge);
  }
  if (art === 'ganz' && !lod) tafel(F, [[0, 4], [0.2, 4.2], [0, 4.4], [-0.2, 4.2]], 0.04, FARBE.gitter);
}

// ---- Die Fläche aus Zink ---------------------------------------------------------------------------------------------------------
/** Halber Umriss des gezackten Fensterbands unter der weißen Spitze. */
const ZACKEN = [[0.45, 2.4], [1.27, 3.22], [2.74, 1.75], [1.87, 0.92], [1.38, 1.42]];
const SCHEIBEN = [
  [[2.6, 1.8], [1.89, 1.09], [1.53, 1.45], [2.24, 2.16]], [[2.16, 2.24], [1.33, 3.07], [0.98, 2.72], [1.81, 1.89]], [[1.66, 1.77], [0.86, 2.57], [0.5, 2.27], [0.52, 1.56], [1.42, 1.55]],
];
const LUKE = [[[-0.42, -2.32], [-1.4, -3.1], [-0.46, -4.1], [-0.28, -4.02]], [[0.42, -2.32], [1.4, -3.1], [0.46, -4.1], [0.28, -4.02]]];
/** So weit nach oben und unten läuft ein Stehfalz an der Stelle u. */
function falzlaenge(u, luke) {
  const a = Math.abs(u);
  const oben = a < 1.38 ? 1.3 : a < 1.87 ? 1.3 - (a - 1.38) * 1.02 : a < 2.74 ? 0.8 + (a - 1.87) * 0.95 : E - 0.3 - a;
  const unten = luke && a < 1.6 ? (a < 0.6 ? -2.05 : -2.05 - (a - 0.6)) : a - E + 0.12;
  return [unten, oben];
}
/** Eine Fläche aus Zink. o: { spitze: mit Fensterband, luke: mit dem Fenster unten, dachfenster } */
function zinkFlaeche(b, o, wo) {
  const { F, G, lod } = b;
  F.quad([0, -E, 0], [E, 0, 0], [0, E, 0], [-E, 0, 0], FARBE.zink);
  const rand = ZACKEN.map(([u, v]) => [u, v - 0.14]);
  tafel(F, [[0, E], [-2.95, E - 2.95], [-2.68, 1.7], ...spiegel(rand.slice(0, 2), -1).reverse(), ...rand.slice(0, 2), [2.68, 1.7], [2.95, E - 2.95]], 0.03, FARBE.weiss);
  for (const s of [-1, 1]) tafel(F, spiegel([[2.97, E - 2.97], [E, 0], [E - 0.32, 0], [2.81, E - 3.13]], s), 0.03, FARBE.falz);
  if (o.spitze) {
    const zacken = [...ZACKEN, ...spiegel(ZACKEN, -1).reverse()];
    if (!lod) kasten(F, grow(zacken, 0.09), 0.05, FARBE.blech);
    tafel(F, zacken, 0.065, FARBE.rahmen);
    const glas = { glas: FARBE.dachglas, breit: 0.05 };
    tafel(G, [[-0.34, 1.57], [0.34, 1.57], [0.37, 2.24], [-0.37, 2.24]], 0.08, FARBE.dachglas, { licht: b.brennt(wo, 0) });
    for (const s of [-1, 1]) for (const [i, scheibe] of SCHEIBEN.entries()) tafel(G, spiegel(scheibe, s), 0.08, glas.glas, { licht: b.brennt(wo + s, i) });
    if (!lod) for (const u of [-0.55, 0, 0.55]) F.extrude([[u - 0.05, 2.62], [u + 0.05, 2.62], [u + 0.05, 4.45 - Math.abs(u) * 1.1], [u - 0.05, 4.45 - Math.abs(u) * 1.1]], 0.02, 0.075, FARBE.rahmen, { caps: 'f' });
  }
  if (o.luke) {
    const umriss = [[-0.58, -2.2], [0.58, -2.2], [1.52, -3.1], [0.5, -4.22], [-0.5, -4.22], [-1.52, -3.1]];
    if (!lod) kasten(F, grow(umriss, 0.09), 0.05, FARBE.blech);
    tafel(F, umriss, 0.065, FARBE.rahmen);
    for (const [i, scheibe] of LUKE.entries()) tafel(G, scheibe, 0.08, FARBE.dachglas, { licht: b.brennt(wo + 2, i) });
  }
  if (o.dachfenster) {
    kasten(F, [[-3.34, 1.02], [-2.88, 1.48], [-1.7, 0.3], [-2.16, -0.16]], 0.065, FARBE.rahmen);
    for (const [p, q] of [[0, 0.66], [0.7, 1.12]]) tafel(G, [[-3.24 + p, 1.02 - p], [-2.88 + p, 1.38 - p], [-2.88 + q, 1.38 - q], [-3.24 + q, 1.02 - q]], 0.08, FARBE.dachglas, { licht: b.brennt(wo + 3, p) });
  }
  if (lod) return;
  if (o.spitze) for (const [u, v, l] of [[-0.62, 1.25, 3.1], [0.2, 1.25, 2.6], [1.03, 1.25, 3.4]]) tafel(F, [[u - 0.09, v], [u + 0.09, v], [u + 0.03, v - l], [u - 0.03, v - l]], 0.014, FARBE.rost);
  for (let i = -11; i <= 11; i++) {
    const u = i * 0.41 + 0.001;
    const [unten, oben] = falzlaenge(u, o.luke);
    if (oben - unten < 0.3 || (o.dachfenster && u < -1.6 && u > -3.4)) continue;
    F.extrude([[u - 0.018, unten], [u + 0.018, unten], [u + 0.018, oben], [u - 0.018, oben]], 0, 0.045, FARBE.falz, FALZ);
  }
}
const FALZ = { caps: 'f' };

// ---- Der ganze Würfel ------------------------------------------------------------------------------------------------------------
/** Zeichnet auf eine der sechs Flächen: az ist ihre Himmelsrichtung (0 zum Platz, 90 nach rechts), dach heißt schräg nach oben. */
function auf(b, az, dach, fn) {
  b.at(0, MITTE, 0, az * GRAD, () => b.xf([0, 0, 0], [dach ? -NEIGUNG : NEIGUNG, 0, 0], 1, () => b.at(0, 0, HALB, 0, fn)));
}
/** Ein Haus mit Schaft bei x, z. o: { links, rechts: steht am Ende der Reihe, hinten: steht in der zweiten Reihe, dachfenster } */
function wuerfel(b, x, z, o) {
  b.at(x, 0, z, 0, () => {
    const wo = Math.round(x * 3 + z);
    auf(b, 30, false, () => gelbeFlaeche(b, o.hinten ? 'innen' : 'ganz', wo));
    auf(b, -90, false, () => gelbeFlaeche(b, o.links ? 'ganz' : 'innen', wo + 5));
    auf(b, 150, false, () => gelbeFlaeche(b, o.rechts ? 'ganz' : 'schlicht', wo + 9));
    b.dach(() => {
      auf(b, -30, true, () => zinkFlaeche(b, { spitze: true, luke: !o.hinten, dachfenster: o.dachfenster }, wo + 2));
      auf(b, 90, true, () => zinkFlaeche(b, { spitze: true, luke: o.rechts }, wo + 7));
      auf(b, 210, true, () => zinkFlaeche(b, {}, wo));
    });
    schaft(b, o, wo);
  });
}
/** Sechseckiger Schaft aus Backstein mit kleinen Fenstern und dem Fallrohr an der linken vorderen Ecke. */
function schaft(b, o, wo) {
  const { F } = b;
  const ring = ngon(6, SCHAFT);
  b.mauerwerk([FARBE.ziegel], () => loft(F, [[ring, PLATTE], [ring, SPITZE + 3.35]], FARBE.ziegel), BACKSTEIN);
  if (o.hinten) return;
  loft(F, [[ring, 0], [ring, PLATTE - DICK]], FARBE.anstrich, { top: false });
  b.at(0, PLATTE + 0.5, WAND, 0, () => fenster(b, [[-0.12, 0], [0.5, 0], [0.5, 1.2], [-0.12, 1.2]], { breit: 0.1, licht: b.brennt(wo, 1) }));
  for (const s of [-1, 1]) b.at(0, PLATTE + 3.05, 0, s * 60 * GRAD, () => b.at(-0.55 * s, 0, WAND, 0, () => fenster(b, [[-0.26, 0], [0.26, 0], [0.26, 1.02], [0, 1.3], [-0.26, 1.02]], { breit: 0.1, licht: b.brennt(wo, s) })));
  // Fallrohr: von der Ecke des Würfels die Kante hinunter, dann am Schaft bis zum Boden
  const r = (ab, y) => [-0.5 * ab, y, Math.cos(Math.PI / 6) * ab];
  const rohr = { seg: b.lod ? 3 : 6 };
  F.rod(r(KANTE * 0.79, SPITZE + KANTE * 0.545), r(SCHAFT + 0.08, SPITZE + 1.56), 0.075, FARBE.weiss, rohr);
  F.rod(r(SCHAFT + 0.08, SPITZE + 1.6), r(SCHAFT + 0.08, 0), 0.075, FARBE.weiss, rohr);
}

// ---- Zwischen den Schäften -------------------------------------------------------------------------------------------------------
/** Unterkante der beiden Würfel über einem Zwischenraum, x ab der Achse des linken. */
const decke = x => SPITZE + Math.min(x * Math.SQRT1_2, (ACHSE - x) * Math.SQRT2);
const FIRST = (ACHSE * Math.SQRT2) / (Math.SQRT1_2 + Math.SQRT2);
/** Das rot gerahmte Fenster, dessen Oberkante den Würfeln folgt. */
function rotesFenster(b, wo) {
  const { F, G } = b;
  const [l, r, y] = [SCHAFT - 0.03, ACHSE - SCHAFT + 0.03, SPITZE + 0.74];
  const oben = (x0, x1, ab) => [[x1, decke(x1) - ab], ...(x0 < FIRST && FIRST < x1 ? [[FIRST, decke(FIRST) - ab * 1.3]] : []), [x0, decke(x0) - ab]];
  F.extrude([[l, y], [r, y], ...oben(l, r, -0.14)], -0.35, 0, FARBE.rot);
  const w = (r - l) / 4;
  for (let i = 0; i < 4; i++) {
    const [x0, x1] = [l + i * w + 0.05, l + (i + 1) * w - 0.05];
    tafel(G, [[x0, y + 0.1], [x1, y + 0.1], ...oben(x0, x1, 0.1)], 0.02, FARBE.spiegel, { licht: b.brennt(wo, i) });
  }
}
/** Der Glasvorbau davor: vorn senkrecht, darüber schräg bis zum roten Fenster. */
function vorbau(b, wo) {
  const { F, G, lod } = b;
  const [vorn, traufe, kopf] = [1.84, PLATTE + 1.28, SPITZE + 0.72];
  const breite = z => ACHSE / 2 - SCHAFT + z * Math.tan(Math.PI / 6);
  const [u, o] = [breite(vorn) - 0.02, breite(0.05)];
  const schraeg = z => traufe + ((vorn - z) / (vorn - 0.05)) * (kopf - traufe);
  const hell = b.brennt(wo, 2);
  G.rect(0, PLATTE, vorn, 2 * u, traufe - PLATTE, FARBE.glas, { licht: hell });
  G.quad([-u, traufe, vorn], [u, traufe, vorn], [o, kopf, 0.05], [-o, kopf, 0.05], FARBE.vorbau, { licht: hell });
  F.box(0, PLATTE, vorn, 2 * u, 0.12, 0.1, FARBE.sprosse, { bottom: true });
  F.box(0, traufe - 0.06, vorn, 2 * u, 0.12, 0.12, FARBE.sprosse, { bottom: true });
  const n = lod ? 5 : 11;
  for (let i = 1; i < n; i++) {
    const x = (i / n - 0.5) * 2 * u;
    const z = Math.max(0.06, (Math.abs(x) - o) / Math.tan(Math.PI / 6));
    F.box(x, PLATTE + 0.1, vorn + 0.02, 0.07, traufe - PLATTE - 0.15, 0.07, FARBE.sprosse, { skip: 'ktb' });
    F.quad([x - 0.035, traufe + 0.05, vorn + 0.02], [x + 0.035, traufe + 0.05, vorn + 0.02], [x + 0.035, schraeg(z) + 0.04, z + 0.02], [x - 0.035, schraeg(z) + 0.04, z + 0.02], FARBE.sprosse);
  }
  if (!lod) F.box(0, PLATTE + 0.6, vorn + 0.01, 2 * u, 0.06, 0.05, FARBE.sprosse, { bottom: true });
}
/** Erdgeschoss zwischen zwei Schäften. art: 'eingang', 'tafeln' oder 'offen' (Durchgang unter der Fußgängerebene). */
function erdgeschoss(b, art, wo) {
  const { F, G, lod } = b;
  const unter = PLATTE - DICK;
  if (art === 'offen') return void F.box(0, unter - 1.05, 0.9, 5.1, 1.06, 0.5, FARBE.beton, { bottom: true });
  const z = 1.45;
  if (art === 'eingang') {
    F.box(0, 0, z - 3, 5.72, unter, 6, FARBE.anstrich, { skip: 'b' });
    F.box(0, unter - 1.75, z + 0.06, 5.6, 1.6, 0.12, FARBE.dunkel, VORN);
    G.rect(-0.45, 0.2, z + 0.02, 4.6, 4.2, FARBE.dunkel, { licht: b.brennt(wo, 3) });
    F.box(0.35, 2.35, z + 0.3, 2.9, 0.4, 0.6, FARBE.falz, VORN);
    if (!lod) for (const x of [-2.72, -1.55, -0.2, 0.92, 1.82]) F.box(x, 0.2, z + 0.05, 0.08, 4.2, 0.06, FARBE.falz, { skip: 'ktb' });
    return;
  }
  F.box(0, 2.5, z - 0.2, 5.72, unter - 2.5, 0.4, FARBE.sprosse, VORN);
  const spalten = [[-2.12, 1.3, FARBE.tafel], [-1.12, 0.5, FARBE.weiss], [0, 1.5, FARBE.tafel], [1.12, 0.5, FARBE.weiss], [2.12, 1.3, FARBE.tafel]];
  for (const [x, w, farbe] of spalten) for (const [y, h] of [[2.62, 1.66], [4.42, 1.72]]) F.rect(x, y, z + 0.015, w, h, farbe);
}
/** Weißes Geländer mit roten Pfosten am Ende der Fußgängerebene. */
function gelaender(b, x) {
  const { F, lod } = b;
  const [z0, z1] = [-9.3, -1.6];
  const [m, l] = [(z0 + z1) / 2, z1 - z0];
  for (const y of [0.12, 0.98]) F.box(x, PLATTE + y, m, 0.06, 0.08, l, FARBE.weiss, { bottom: true });
  for (let i = 0; i <= 6; i++) F.box(x, PLATTE, z0 + (i / 6) * l, 0.1, 1.12, 0.1, LACK.weinrot);
  if (!lod) for (let i = 0; i < 36; i++) F.box(x, PLATTE + 0.18, z0 + ((i + 0.5) / 36) * l, 0.03, 0.82, 0.1, FARBE.weiss, { skip: 'tb' });
}

function kubushaeuser(b) {
  const { F } = b;
  const rand = REIHE.at(-1) + SCHAFT + 0.12;
  // Pflaster in den Durchgängen, der Kern unter der Fußgängerebene und die Ebene selbst
  F.box(0, 0, -1.4, 2 * rand - 1.6, 0.09, 6.6, FARBE.pflaster, { skip: 'b' });
  F.box(0, 0, -7.3, 2 * rand - 1.4, PLATTE - DICK + 0.02, 5.4, FARBE.beton);
  F.rect(0, 0.1, -4.58, 2 * rand - 1.5, PLATTE - DICK - 0.12, FARBE.tief);
  const ebene = [[-rand, -10.2], [rand, -10.2], [rand, 0], [rand - 1.2, WAND + 0.07], [1.2 - rand, WAND + 0.07], [-rand, 0]];
  loft(F, [[ebene, PLATTE - DICK], [ebene, PLATTE]], FARBE.beton, { bottom: true });
  for (const [i, x] of REIHE.entries()) wuerfel(b, x, 0, { links: !i, rechts: i === 4, dachfenster: i === 3 });
  for (const x of DAHINTER) wuerfel(b, x, VERSATZ, { hinten: true });
  for (const [i, x] of REIHE.slice(0, 4).entries()) {
    b.at(x, 0, 0, 0, () => rotesFenster(b, i));
    b.at(x + ACHSE / 2, 0, 0, 0, () => {
      vorbau(b, i);
      erdgeschoss(b, ['eingang', 'tafeln', 'offen', 'offen'][i], i);
    });
  }
  for (const s of [-1, 1]) gelaender(b, s * (rand - 0.12));
}
export const kubushaeuserRotterdam = bauwerk(46.3, 14, 21.5, b => b.xf([0, 0, -2.4], [0, 0, 0], 1, () => kubushaeuser(b)));

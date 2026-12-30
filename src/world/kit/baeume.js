// Laubbaum, Fichte und Busch der Landschaft (Stylized 3D, Ausbaustufe: Prototyp B4, ausgerollt mit B5), rein aus
// Geometrie. scenery.js und xxl/forest.js zeichnen sie als Instanzen (world/rowcull.js wählt je Reihe die Form).
//
// Bauweise (nach Michaels Kurswechsel vom 12.12.2026: keine Blattkarten, eine skulptierte Formensprache für alle drei
// Pflanzen; Struktur aus der Wolkenkarte, kein eigenes Programm, kein zusätzlicher Zeichenaufruf):
// - Laubbaum: acht versetzte, runde Blattbüschel. Gestaffelte Ringe teilen sich alle Ecken, auch am Äquator.
//   Die Normale folgt dem Büschel, ein kleiner Anteil dem ganzen Baum. Astgabeln enden in den unteren Büscheln.
// - Farben je Ecke: Verlauf der Palette von unten nach oben (PAL.crown, Farbton im Fenster 135 bis 142° des Stil-Tests),
//   Oberseiten wärmer und heller, Unterseiten der Etagen und die Gabeln deutlich dunkler und kühler.
// - Busch: fünf runde, gestufte Polster, ihr Rand im Boden, starkes Boden-AO, fünf weiße Blüten auf der Oberfläche.
// - Fichte: fünf Quirle aus fünf bis sieben hängenden, gezackten Lappen, unregelmäßig verdreht und geneigt.
// - Drei Formen je Pflanze (nah, mittel, fern; kit/shapes.js formen). Weniger Ringe und Spitzen in der Ferne.
// - Blätter, Nadeln und Furchen der Rinde kommen aus der Struktur (world/oberflaeche.js). Welche davon, sagt die Weichheit
//   jeder Ecke (curve.js): 1 Laub, NADEL Fichte, RINDE Stamm.
// Alles bleibt in der Hüllkugel der Pflanzen vor B4 (tools/baeume-test.mjs hält sie fest).
import * as THREE from 'three';
import { PAL } from './palette.js';
import { rod, tube, fuse, formen, tone, paint } from './shapes.js';
import { stil } from './stil.js';
import { mulberry32, ohneWurf } from '../../util.js';
import { formWert, istWeich, weichheit, NADEL, RINDE } from '../../curve.js';

export const FOOT = 0.3;
const _a = new THREE.Color();
const _b = new THREE.Color();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

const TRUNK = [tone(PAL.trunk, 0.84), tone(PAL.trunk, 1.1)];

/** Normalen wie auf dem Ellipsoid um c mit den Halbachsen R (k: so viel davon, der Rest bleibt die eigene). */
export function kugel(geo, c, R, k = 1) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    _v.set((p.getX(i) - c[0]) / (R[0] * R[0]), (p.getY(i) - c[1]) / (R[1] * R[1]), (p.getZ(i) - c[2]) / (R[2] * R[2])).normalize();
    _n.fromBufferAttribute(n, i).multiplyScalar(1 - k).addScaledVector(_v, k).normalize();
    n.setXYZ(i, _n.x, _n.y, _n.z);
  }
  return geo;
}

/** Stamm: Schlauch mit leichtem Schwung von FOOT unter dem Boden bis top, Wurzelanlauf am Fuß. */
function stamm(top, r0, r1, { seg = 6, steps = 4, schwung = [0.12, 0.08], anlauf = 1.6 } = {}) {
  const pts = [0, 0.35, 0.7, 1].map((t) => [schwung[0] * t * t, -FOOT + (top + FOOT) * t, schwung[1] * t * t]);
  return [
    tube(pts, r0, { r1, seg, steps, col: TRUNK, ao: 0.1, y0: -FOOT, y1: top, weich: RINDE }),
    rod(r0 * anlauf, r0, 0.5, { at: [0, -0.2, 0], seg, col: TRUNK[0], ao: 0.1, weich: RINDE }),
  ];
}

/**
 * Eine Laubetage (Polster) um c: oben eine flache Kuppe aus Rand, Zwischenring (ring) und Scheitel, unten eine kurze,
 * flache Wölbung (schulter2: ein zweiter Ring zwischen Rand und Zwischenring, für runde Kuppen). Der Rand hat n Lappen (Radius r, auch [rx, rz]) und dazwischen n Kerben (um kerbe nach innen, etwas
 * höher). h: Höhe der Kuppe über dem Rand, u: Tiefe der Unterseite. dreh: Drehung um die Hochachse, kipp: Neigung
 * [dy/dx, dy/dz]. Der Rand hat oben und unten eigene Ecken (eine Kante zwischen Ober- und Unterseite), sonst teilen
 * sich die Flächen ihre Ecken: Auf dem Adreno kostet jede Ecke den ganzen Vertex-Shader (Biegung, Wind, weiches Licht),
 * facettierte Flächen mit eigenen Ecken kosteten in Runde 3 im Wald +0,7 ms. Ergebnis mit Index, glatten Normalen und
 * Rollen je Ecke (0 Unterseite, 1 Rand, 2 Zwischenring, 3 Scheitel) für die Farben.
 */
function etage({ c, r, h, u, n = 5, kerbe = 0.2, dreh = 0, kipp = [0, 0], ring = true, bauch = true, unterseite = true, schulter = [0.72, 0.55], schulter2 = null, ton = 1, amBoden = false, seed = 1, wieRing = ring, wieSchulter2 = !!schulter2, fern = false }) {
  const rnd = mulberry32(seed);
  const [rx, rz] = Array.isArray(r) ? r : [r, r];
  const m = 2 * n;
  const pos = [];
  const rolle = [];
  const ecke = (x, y, z, ro) => {
    pos.push(c[0] + x, c[1] + y + kipp[0] * x + kipp[1] * z, c[2] + z);
    rolle.push(ro);
    return rolle.length - 1;
  };
  const rand = [];
  const zw = [];
  const zw2 = [];
  for (let j = 0; j < m; j++) {
    const lappen = j % 2 === 0;
    const a = dreh + (j * Math.PI) / n + (rnd() - 0.5) * (0.3 * Math.PI) / n;
    const k = lappen ? 0.92 + rnd() * 0.16 : (1 - kerbe) * (0.94 + rnd() * 0.1);
    const dy = (lappen ? -0.08 : 0.1) * h + (rnd() - 0.5) * 0.14 * h;
    // amBoden: der ganze Rand knapp unter dem Boden (keine Lücke, keine Zacken am Fuß)
    const y = amBoden ? -0.05 - kipp[0] * Math.cos(a) * rx * k - kipp[1] * Math.sin(a) * rz * k : dy;
    rand.push([Math.cos(a) * rx * k, y, Math.sin(a) * rz * k]);
    const kz = k * schulter[0] * (0.95 + rnd() * 0.1);
    // wieRing, wieSchulter2: Zufall ziehen, als gäbe es diese Ringe (eine gröbere Form behält so den Rand der Nahform)
    const yz = wieRing ? rnd() : 0;
    if (ring) zw.push([Math.cos(a + 0.1) * rx * kz, (schulter[1] + (yz - 0.5) * 0.12) * h, Math.sin(a + 0.1) * rz * kz]);
    const r2 = wieSchulter2 ? [rnd(), rnd()] : null;
    if (schulter2) {
      const k2 = k * schulter2[0] * (0.96 + r2[0] * 0.08);
      zw2.push([Math.cos(a + 0.05) * rx * k2, (schulter2[1] + (r2[1] - 0.5) * 0.1) * h, Math.sin(a + 0.05) * rz * k2]);
    }
  }
  const oben = rand.map((p) => ecke(p[0], p[1], p[2], 1));
  const flanke = zw2.map((p) => ecke(p[0], p[1], p[2], 1.5));
  const mitte = zw.map((p) => ecke(p[0], p[1], p[2], 2));
  const scheitel = ecke((rnd() - 0.5) * 0.22 * rx, h, (rnd() - 0.5) * 0.22 * rz, 3);
  const unten = rand.map((p) => ecke(p[0], p[1], p[2], 0));
  const tief = bauch ? rand.map((p) => ecke(p[0] * 0.68, p[1] * 0.5 - u * 0.62, p[2] * 0.68, 0)) : null;
  const boden = ecke((rnd() - 0.5) * 0.15 * rx, -u, (rnd() - 0.5) * 0.15 * rz, 0);
  const idx = [];
  if (fern) {
    // Fernform: nur die Spitzen der Lappen, Dach zum Scheitel und (unterseite) Boden zum tiefsten Punkt
    for (let j = 0; j < m; j += 2) {
      const j1 = (j + 2) % m;
      if (ring) idx.push(oben[j], mitte[j], oben[j1], oben[j1], mitte[j], mitte[j1], mitte[j], scheitel, mitte[j1]);
      else idx.push(oben[j], scheitel, oben[j1]);
      if (unterseite) idx.push(unten[j], unten[j1], boden);
    }
  }
  for (let j = 0; j < m && !fern; j++) {
    const j1 = (j + 1) % m;
    if (schulter2) idx.push(oben[j], flanke[j], oben[j1], oben[j1], flanke[j], flanke[j1]);
    const o = schulter2 ? flanke : oben;
    if (ring) {
      idx.push(o[j], mitte[j], o[j1], o[j1], mitte[j], mitte[j1], mitte[j], scheitel, mitte[j1]);
    } else idx.push(o[j], scheitel, o[j1]);
    if (!unterseite) continue;
    if (bauch) idx.push(unten[j], unten[j1], tief[j], tief[j], unten[j1], tief[j1], tief[j], tief[j1], boden);
    else idx.push(unten[j], unten[j1], boden);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('rolle', new THREE.Float32BufferAttribute(rolle, 1));
  g.setAttribute('ton', new THREE.Float32BufferAttribute(new Float32Array(rolle.length).fill(ton), 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Farben einer Krone aus Etagen: Verlauf col über y0 … y1 (wie shapes.js paint), Oberseiten wärmer und heller (Scheitel
 * am meisten), Unterseiten dunkel und kühl, zur Kronenmitte c (Halbachsen R) dunkler; Normalen zu kugelK zur Kugel um c
 * (Unterseiten zu kugelU, sonst leuchten die Unterseiten der oberen Etagen). Organisch (cwForm weich).
 */
export function laub(g, { col, y0, y1, c, R, kugelK = 0.6, kugelU = 0.45, hell = 1.1, dunkel = 0.58, innen = 0.22, boden = 0, ton = 1, fuss = 1 }) {
  const p = g.attributes.position;
  const ro = g.attributes.rolle;
  const nn = g.attributes.normal;
  _a.setHex(stil(col[0]));
  _b.setHex(stil(col[1]));
  const arr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = clamp01((p.getY(i) - y0) / (y1 - y0));
    let r = _a.r + (_b.r - _a.r) * t;
    let gg = _a.g + (_b.g - _a.g) * t;
    let b = _a.b + (_b.b - _a.b) * t;
    const rolle = ro.getX(i);
    // Unterseite (0): dunkel, Rot zurück, Blau etwas mehr (kühl); ab dem Rand (1) heller bis zum Scheitel (3). Zwischen
    // beiden (nur ganz nah, bueschel) gemischt, wie es sonst die Fläche zwischen zwei Ringen täte
    const m = Math.min(1, rolle);
    const w = (hell - 1) * (Math.max(1, rolle) / 3);
    r *= m * (1 + w * 1.5) + (1 - m) * dunkel * 0.88;
    gg *= m * (1 + w) + (1 - m) * dunkel;
    b *= m * (1 - w * 0.6) + (1 - m) * dunkel * 1.08;
    const d = Math.min(1, Math.hypot((p.getX(i) - c[0]) / R[0], (p.getY(i) - c[1]) / R[1], (p.getZ(i) - c[2]) / R[2]));
    let k = ton * g.attributes.ton.getX(i) * (1 - innen * (1 - d)) * (rolle === 1 ? fuss : 1);
    // Boden-AO (Busch): bis 0,5 m über dem Boden dunkler
    if (boden) k *= 1 - boden * (1 - clamp01(p.getY(i) / 0.5)) ** 2;
    arr.set([r * k, gg * k, b * k], i * 3);
    // Normalen: Oberseite mehr Kugel als Unterseite
    const kk = m * kugelK + (1 - m) * kugelU;
    _v.set((p.getX(i) - c[0]) / (R[0] * R[0]), (p.getY(i) - c[1]) / (R[1] * R[1]), (p.getZ(i) - c[2]) / (R[2] * R[2])).normalize();
    _n.fromBufferAttribute(nn, i).multiplyScalar(1 - kk).addScaledVector(_v, kk).normalize();
    nn.setXYZ(i, _n.x, _n.y, _n.z);
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.setAttribute('cwForm', new THREE.BufferAttribute(new Float32Array(p.count).fill(formWert(null, true)), 1));
  g.deleteAttribute('rolle');
  g.deleteAttribute('ton');
  return g;
}

/** Astgabel: vom Stamm bei from schräg hinauf unter die Etage e (bis knapp unter ihre Unterseite). */
const gabel = (from, e, r) => {
  // Ende im Polster: 72 % des Wegs zur Mitte (innerhalb des tiefen Rings), über der Unterseite
  const to = [from[0] + (e.c[0] - from[0]) * 0.72, e.c[1] - e.u * 0.3, from[2] + (e.c[2] - from[2]) * 0.72];
  return tube([from, to], r, { r1: r * 0.5, seg: 4, steps: 1, col: TRUNK, ao: 0, weich: RINDE });
};

// --- Laubbaum -------------------------------------------------------------------------------------
// Eine Krone aus kompakten, leicht unregelmäßigen Ellipsoiden. Die Ringe sind um einen halben
// Schritt versetzt. So bleiben die Außenkanten auch schräg von unten rund. Licht und Farbe entstehen
// beim Bau einmal pro Ecke. Die hellen Spitzen liegen auf der Außenseite, die Zwickel bleiben kühl.
// n: Ecken rundum. Nah genügen auch fünf (30 statt 42 Dreiecke): Ein Fünfeck wäre im Umriss etwas schmaler als ein
// Siebeneck, um so viel wächst es. stufe −1: ganz nah (rowcull.js), ein Ring mehr; ein Hundertstel schmaler und zwei
// heller, damit der Baum beim Wechsel gleich groß und gleich hell bleibt (tools/baumarten-test.mjs).
export function bueschel({ c, r, h, u, seed }, stufe, n = stufe === 0 ? 7 : 4) {
  const rnd = mulberry32(seed);
  const ringe = 3 - stufe;
  const dreh = rnd() * Math.PI * 2;
  const pos = [], normal = [], idx = [], rolle = [], ton = [];
  const voll = stufe <= 0 ? ((stufe < 0 ? 0.99 : 1) * (7 * Math.sin(Math.PI / 7))) / (n * Math.sin(Math.PI / n)) : 1;
  const [rx, rz] = r.map((v) => v * voll);
  const ry = (h + u) / 2;
  const neigung = (rnd() - 0.5) * 0.34;
  const farbe = (0.92 + 0.16 * rnd()) * (stufe < 0 ? 1.02 : 1);
  for (let j = 0; j <= ringe + 1; j++) {
    const pol = j === 0 || j === ringe + 1;
    const t = Math.PI * (j / (ringe + 1) - 0.5);
    for (let i = 0; i < (pol ? 1 : n); i++) {
      const a = dreh + (i + 0.5 * (j % 2)) * 2 * Math.PI / n;
      const k = pol ? 1 : 0.94 + 0.12 * rnd();
      const x = Math.cos(a) * Math.cos(t), y = Math.sin(t), z = Math.sin(a) * Math.cos(t);
      pos.push(c[0] + rx * (x * k + y * neigung), c[1] + ry * (1 + y) - u, c[2] + rz * z * k);
      _n.set(x / rx, (y - neigung * x) / ry, z / rz).normalize();
      normal.push(_n.x, _n.y, _n.z);
      // Unterseite 0, Rand 1, Scheitel 3. Ganz nah liegt ein Ring zwischen Unterseite und Rand: Er bekommt, was an seiner
      // Stelle zwischen den Ringen der Nahform (−√½ und 0) steht
      rolle.push(stufe < 0 && y < 0 ? Math.max(0, 1 + y * Math.SQRT2) : y < -0.3 ? 0 : 1 + y * 2);
      ton.push(farbe * (0.9 + rnd() * 0.2));
    }
  }
  for (let i = 0; i < n; i++) {
    const a = 1 + i, b = 1 + (i + 1) % n;
    const top = 1 + n * ringe;
    idx.push(0, a, b, top, b + (ringe - 1) * n, a + (ringe - 1) * n);
    for (let j = 0; j < ringe - 1; j++) {
      const l = a + j * n, v = b + j * n;
      if (j % 2 === 0) idx.push(l, l + n, v + n, l, v + n, v);
      else idx.push(l, l + n, v, v, l + n, v + n);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('rolle', new THREE.Float32BufferAttribute(rolle, 1));
  g.setAttribute('ton', new THREE.Float32BufferAttribute(ton, 1));
  g.setIndex(idx);
  return g;
}

const DECID_COL = [tone(PAL.crown[0], 0.9), tone(PAL.crown[3], 1.12)];
const ETAGEN = [
  { c: [-1.45, 4.35, 0.50], r: [1.50, 1.44], h: 1.55, u: 1.18, seed: 3 },
  { c: [1.36, 4.40, -0.52], r: [1.6, 1.45], h: 1.60, u: 1.28, seed: 5 },
  { c: [0.45, 4.47, 1.44], r: [1.48, 1.30], h: 1.62, u: 1.10, seed: 7 },
  { c: [-0.66, 4.96, -1.32], r: [1.70, 1.42], h: 1.73, u: 1.44, seed: 11 },
  { c: [-1.05, 5.85, 0.35], r: [1.50, 1.54], h: 1.40, u: 1.28, seed: 13 },
  { c: [1.16, 5.75, 0.36], r: [1.36, 1.46], h: 1.32, u: 1.32, seed: 23 },
  { c: [0.34, 6.37, -0.57], r: [1.50, 1.44], h: 1.45, u: 1.48, seed: 17 },
  { c: [-0.28, 6.10, 1.36], r: [1.09, 1.04], h: 1.08, u: 1.01, seed: 19 },
];
const KM = [0.1, 5.1, 0.1];
const KR = [3.0, 2.45, 3.0];
export const BLATT = { kugelK: 0.32, kugelU: 0.33, hell: 1.24, dunkel: 0.63, innen: 0.47 };
/** Ecken der Büschel an den Bäumen der Landschaft: ganz nah (−1) acht, nah (0) fünf, mittel und fern vier. */
export const ecken = (stufe) => (stufe < 0 ? 8 : stufe ? 4 : 5);
const decidLaub = (stufe = 0) => laub(fuseRoh(ETAGEN.map((e) => bueschel(e, stufe, ecken(stufe)))), { col: DECID_COL, y0: 3.1, y1: 7.7, c: KM, R: KR, ...BLATT });
// Stamm bis in die Hauptkrone (sein Ende steckt im Polster darüber), drei Gabeln unter die unteren Etagen. Gabeln zu
// höheren Etagen müssten durch die unteren hindurch und stachen dort heraus (Runde 3).
const decidHolz = () => [stamm(4.9, 0.4, 0.2, { steps: 3 }), ...ETAGEN.slice(0, 3).map((e, i) => gabel([0.08, 2.7 + i * 0.12, 0.05], e, 0.14))];
// Alle Formen tragen dieselben acht Büschel. Mit der Entfernung fallen Ringe und Äste weg. (Nah haben sie seit dem
// 24.12.2026 fünf statt sieben Ecken rundum, 312 statt 408 Dreiecke: Der Umriss bleibt gleich breit, und der gesparte
// Teil bezahlt die Baumarten der Gegenden, baumarten.js. Dafür gibt es ganz nah eine mit acht Ecken und einem Ring mehr:
// Direkt an der Straße ist der Umriss jetzt runder als vorher.)
const decidFern = () => fuse(rod(0.4, 0.24, 3.7, { at: [0, -FOOT, 0], seg: 3, col: TRUNK, ao: 0.1 }), decidLaub(2));
const decidMitte = () => fuse(rod(0.4, 0.24, 3.7, { at: [0, -FOOT, 0], seg: 4, col: TRUNK, ao: 0.1 }), decidLaub(1));

/** Etagen (mit Index) hintereinander, ohne Ecken zu verschmelzen (Farben und Rollen kommen danach). */
export function fuseRoh(list) {
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(list[0].attributes)) {
    const n = list.reduce((s, x) => s + x.attributes[name].array.length, 0);
    const arr = new Float32Array(n);
    let at = 0;
    for (const x of list) {
      arr.set(x.attributes[name].array, at);
      at += x.attributes[name].array.length;
    }
    g.setAttribute(name, new THREE.BufferAttribute(arr, list[0].attributes[name].itemSize));
  }
  const idx = [];
  let off = 0;
  for (const x of list) {
    for (const i of x.index.array) idx.push(i + off);
    off += x.attributes.position.count;
  }
  g.setIndex(idx);
  return g;
}

// --- Fichte ---------------------------------------------------------------------------------------
// Quirle [Fuß y, Höhe, Radius, Lappen]: jeder ein gezackter Stern aus hängenden Lappen, bis 9,3 m hoch, Radius bis 2,5 m
const CONIFER_COL = [tone(PAL.conifer[1], 1.2), tone(PAL.conifer[0], 1.55, 0.95)];
const QUIRLE = [[1.45, 2.6, 2.4, 7], [2.95, 2.45, 2.0, 7], [4.45, 2.3, 1.62, 6], [5.9, 2.1, 1.22, 6], [7.35, 1.95, 0.8, 5]];
const FM = [0, 4.6, 0];
const FR = [2.5, 4.9, 2.5];
/**
 * Ein Quirl als Stern: Spitze oben, 2n Ecken im Kranz (Lappen außen und tiefer, Kerben innen und höher), unten zu
 * einem Punkt in der Achse. jitter: Unregelmäßigkeit der Lappen (0: glatt, für die Mittelform).
 */
export function quirl([y, h, R, n], i, { rnd, jitter = 1, droop = 0.3, kerbe = 0.58, fern = false, spitze = false }) {
  const base = i * 0.9 + rnd() * 0.6 * jitter;
  const tiltX = (rnd() - 0.5) * 0.09 * jitter;
  const tiltZ = (rnd() - 0.5) * 0.09 * jitter;
  const top = [0, y + h, 0];
  const bottom = [0, y + h * 0.28, 0];
  const ring = [];
  for (let j = 0; j < 2 * n; j++) {
    const lappen = j % 2 === 0;
    const a = base + (j * Math.PI) / n + (lappen ? (rnd() - 0.5) * 0.25 * jitter : 0);
    const r = lappen ? R * (1 - rnd() * 0.12 * jitter) : R * kerbe;
    const yy = lappen ? y - droop * (0.8 + rnd() * 0.4 * jitter) : y + h * 0.12;
    ring.push([r * Math.sin(a), yy + r * Math.sin(a) * tiltX * 2 + r * Math.cos(a) * tiltZ * 2, r * Math.cos(a)]);
  }
  const pos = [];
  const nrm = [];
  const slope = R / h;
  const push = (p, nn) => {
    pos.push(...p);
    nrm.push(...nn);
  };
  // Normale des Kegelmantels in Richtung des Punkts, zur Kugel um die Baummitte gebogen (kugel unten)
  const mantel = (p) => {
    const l = Math.hypot(p[0], p[2]) || 1;
    _v.set(p[0] / l, slope, p[2] / l).normalize();
    return [_v.x, _v.y, _v.z];
  };
  // Fernform: nur die Spitzen der Lappen
  const schritt = fern ? 2 : 1;
  for (let j = 0; j < 2 * n; j += schritt) {
    const p = ring[j];
    const q = ring[(j + schritt) % (2 * n)];
    const mid = [(p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2];
    // Umlauf gegen den Uhrzeigersinn von außen (sonst zeigt das Material, das nur Vorderseiten zeichnet, die
    // Innenseite der hinteren Hälfte)
    // (spitze: eine gemeinsame Ecke an der Spitze statt einer je Lappen, für die gröberen Formen)
    push(top, spitze ? [0, 1, 0] : mantel(mid));
    push(p, mantel(p));
    push(q, mantel(q));
    // Unterseite: nach unten, etwas nach außen
    const d = (pp) => {
      const l = Math.hypot(pp[0], pp[2]) || 1;
      _v.set((pp[0] / l) * 0.45, -1, (pp[2] / l) * 0.45).normalize();
      return [_v.x, _v.y, _v.z];
    };
    push(bottom, [0, -1, 0]);
    push(q, d(q));
    push(p, d(p));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return { g, ring };
}
function coniferKrone({ jitter, lappen = null, seed = 23, fern = false, spitze = false }) {
  const rnd = mulberry32(seed);
  const parts = QUIRLE.map((q, i) => {
    const qq = lappen ? [q[0], q[1], (q[2] * girth(q[3])) / girth(lappen), lappen] : q;
    const { g } = quirl(qq, i, { rnd, jitter, fern, spitze });
    // Verlauf je Quirl (unten dunkler), dazu über den ganzen Baum (untere Quirle dunkler)
    const k = 0.9 + 0.1 * (i / (QUIRLE.length - 1));
    const p = paint(g, CONIFER_COL, { ao: 0.2, under: 0.24, y0: q[0] - 0.4, y1: q[0] + q[1], weich: lappen ? 0.94 : NADEL });
    const c = p.attributes.color;
    for (let v = 0; v < c.count; v++) c.setXYZ(v, c.getX(v) * k, c.getY(v) * k, c.getZ(v) * k);
    return kugel(p, FM, FR, 0.35);
  });
  return { parts };
}
// mittlere Breite eines n-Ecks über alle Blickrichtungen (wie nature.js girth)
export const girth = (n) => (n / Math.PI) * Math.sin(Math.PI / n);
const coniferHolz = () => stamm(2.2, 0.3, 0.2, { seg: 5, steps: 2, schwung: [0.06, 0.04], anlauf: 1.6 });
const coniferNah = () => fuse(coniferHolz(), coniferKrone({ jitter: 1 }).parts);
const coniferFern = () => fuse(rod(0.3, 0.2, 2.5, { at: [0, -FOOT, 0], seg: 3, col: TRUNK, ao: 0.1 }), coniferKrone({ jitter: 1, lappen: 4, fern: true, spitze: true }).parts);
const coniferMitte = () => fuse(rod(0.3, 0.2, 2.5, { at: [0, -FOOT, 0], seg: 3, col: TRUNK, ao: 0.1 }), coniferKrone({ jitter: 1, lappen: 5, spitze: true }).parts);

// --- Busch ----------------------------------------------------------------------------------------
// fünf runde Polster, deren Rand ganz knapp unter dem Boden liegt (ohne Unterseite; 3 × 1,8 m, 1,45 m hoch wie bisher):
// ein hohes in der Mitte, vier niedrigere rundum, jedes am Fuß dunkler, damit es sich vom Nachbarn absetzt; kleine
// weiße Blüten mit gelber Mitte liegen flach auf dem Laub
const BUSH_COL = [tone(PAL.crown[2], 0.95), tone(PAL.crown[3], 1.12)];
const BLUETE = 0xf2eee0;
const POLSTER = [
  { c: [0.1, 0, -0.1], r: [0.82, 0.68], h: 1.2, n: 5, dreh: 0.5, seed: 31 },
  { c: [-0.78, 0, -0.18], r: [0.66, 0.58], h: 0.78, dreh: 2.2, kipp: [-0.05, 0], ton: 0.88, seed: 41 },
  { c: [0.88, 0, -0.12], r: [0.62, 0.56], h: 0.7, dreh: 1.2, kipp: [0.05, 0], ton: 1.07, seed: 37 },
  { c: [0.45, 0, 0.5], r: [0.52, 0.42], h: 0.56, n: 3, dreh: 1.7, kipp: [0.02, 0.05], ton: 0.93, seed: 43 },
  { c: [-0.45, 0, 0.48], r: [0.5, 0.42], h: 0.52, n: 3, dreh: 0.8, kipp: [-0.03, 0.05], ton: 1.04, seed: 59 },
];
const BM = [0, 0.35, 0];
const BR = [1.5, 1.05, 1.0];
const LAUB_BUSCH = { col: BUSH_COL, y0: 0, y1: 1.4, c: BM, R: BR, kugelK: 0.6, kugelU: 0.4, hell: 1.12, dunkel: 0.6, innen: 0.15, boden: 0.45, ton: 0.9, fuss: 0.7 };
const buschPolster = (o) => POLSTER.map((e) => etage({ n: 4, u: 0, kerbe: 0.12, unterseite: false, amBoden: true, schulter: [0.56, 0.86], schulter2: [0.9, 0.48], ...e, ...o }));
/** Höhe der Oberfläche der Etage g über (x, z): der höchste Schnitt eines ihrer Dreiecke mit der Senkrechten. */
function hoehe(g, x, z) {
  const P = g.attributes.position;
  const I = g.index.array;
  let best = -Infinity;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]];
    const ax = P.getX(a), az = P.getZ(a), bx = P.getX(b), bz = P.getZ(b), cx = P.getX(c), cz = P.getZ(c);
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-9) continue;
    const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
    const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    const l3 = 1 - l1 - l2;
    if (l1 < 0 || l2 < 0 || l3 < 0) continue;
    best = Math.max(best, l1 * P.getY(a) + l2 * P.getY(b) + l3 * P.getY(c));
  }
  return best;
}
// Blüten [Etage, Winkel, Anteil des Radius], dorthin gelegt, wo die Etage über ihren Nachbarn liegt und die Fläche groß
// genug für eine Blüte ist (auf einer Kante schwebte die Hälfte von ihr)
const BLUETEN = [[0, 1, 0.65], [0, 3.3, 0.35], [1, 2.6, 0.65], [2, 0.2, 0.6], [3, 1.6, 0.2]];
/** So viele Einträge im Index gehören den Blüten. Sie stehen am Ende der Nahform (bushNah): Ohne sie ist der Busch nur grün
 * (xxl/pflanzen.js buschBluete). */
export const BUSCH_BLUETEN = BLUETEN.length * 30;
function blueten(polster) {
  const oben = (x, z) => Math.max(...polster.map((g) => hoehe(g, x, z)));
  return BLUETEN.map(([e, a, f]) => {
    const p = POLSTER[e];
    const x = p.c[0] + Math.cos(a) * p.r[0] * f;
    const z = p.c[2] + Math.sin(a) * p.r[1] * f;
    // fünf Blätter um eine gelbe Mitte, flach auf dem Laub: Waagerecht liegend sahen sie von der Seite aus wie Papierhüte
    const n = new THREE.Vector3(oben(x - 0.08, z) - oben(x + 0.08, z), 0.16, oben(x, z - 0.08) - oben(x, z + 0.08)).normalize();
    const u = new THREE.Vector3(1, 0, 0).cross(n).normalize();
    const v = new THREE.Vector3().crossVectors(n, u);
    const mitte = new THREE.Vector3(x, oben(x, z), z);
    const pos = [];
    const nrm = [];
    const ecke = (r, w, h) => {
      _v.copy(mitte).addScaledVector(u, r * Math.cos(w)).addScaledVector(v, r * Math.sin(w)).addScaledVector(n, h);
      pos.push(_v.x, _v.y, _v.z);
      nrm.push(n.x, n.y, n.z);
    };
    ecke(0, 0, 0.045);
    for (let k = 0; k < 10; k++) ecke(k % 2 ? 0.085 : 0.122, a + (k * Math.PI) / 5, k % 2 ? 0.015 : 0.03);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setIndex(Array.from({ length: 10 }, (_, k) => [0, 1 + k, 1 + ((k + 1) % 10)]).flat());
    const q = paint(g, BLUETE, { ao: 0, weich: true });
    const c = q.attributes.color;
    const mal = (i, rr, gg, bb) => c.setXYZ(i, rr * c.getX(i), gg * c.getY(i), bb * c.getZ(i));
    for (let k = 0; k < 10; k++) {
      // (in jedem Dreieck liegt die erste Ecke in der Mitte; zwischen zwei Blättern ist es dunkler)
      mal(3 * k, 1, 0.72, 0.12);
      mal(3 * k + 1 + ((k + 1) % 2), 0.7, 0.62, 0.62);
    }
    return q;
  });
}
function bushNah() {
  const polster = buschPolster();
  const bl = blueten(polster);
  return fuse(laub(fuseRoh(polster), LAUB_BUSCH), bl);
}
const bushFern = () => fuse(laub(fuseRoh(buschPolster({ fern: true, ring: false, wieRing: true, schulter2: null, wieSchulter2: true })), LAUB_BUSCH));
const bushMitte = () => fuse(laub(fuseRoh(buschPolster({ fern: true, schulter2: null, wieSchulter2: true })), LAUB_BUSCH));

// --- Bäume der Orte (Paket B5) ----------------------------------------------------------------------
// Ortsbäume verwenden die gleichen Büschel wie der Wald. Jede Art behält ihre eigene Silhouette.
// liste: [[x, y, z, Radius, Höhenfaktor], …]. Beim Wechsel zur Ferne entfällt der kleine Seitenwuchs.
export function polsterKrone(liste, col, { grob = false, seed = 1, nadel = false } = {}) {
  return ohneWurf(() => {
    const pads = [];
    let y0 = Infinity;
    let y1 = -Infinity;
    let cx = 0;
    let cz = 0;
    let rmax = 0;
    let w = 0;
    liste.forEach(([x, y, z, r, sy = 1], i) => {
      const hh = r * sy;
      const s = seed * 7 + i * 4;
      pads.push(bueschel({ c: [x, y, z], r: [r, r * 0.96], h: hh * 0.97, u: hh * 0.92, seed: s }, grob ? 1 : 0));
      if (!grob && hh > 0.75 && liste.length <= 5) {
        const a = s * 2.4;
        pads.push(bueschel({ c: [x + 0.61 * r * Math.cos(a), y - hh * 0.21, z + 0.61 * r * Math.sin(a)],
          r: [0.53 * r, 0.51 * r], h: hh * 0.62, u: hh * 0.55, seed: s + 1 }, 0));
      }
      y0 = Math.min(y0, y - hh);
      y1 = Math.max(y1, y + hh);
      cx += x * r ** 3;
      cz += z * r ** 3;
      w += r ** 3;
      rmax = Math.max(rmax, Math.hypot(x, z) + r);
    });
    const c = [cx / w, (y0 + y1) / 2, cz / w];
    const R = [rmax, Math.max(0.5, (y1 - y0) / 2), rmax];
    // Unten und oben so hell wie die Bäume der Landschaft (DECID_COL, CONIFER_COL). Mit dem 1,5-Fachen war Laub oben creme.
    const [unten, oben] = nadel ? [1.2, 1.55] : [0.9, 1.12];
    const g = laub(fuseRoh(pads), { col: [tone(col, unten), tone(col, oben)], y0, y1, c, R, ...BLATT });
    if (nadel) g.userData.form = NADEL; // (Part.geometrie schreibt damit cwForm)
    return g;
  });
}

/**
 * Fichte der Orte: die Quirle der Landschaftsfichte (ohne Stamm) auf Radius r und Höhe h gebracht, Fuß im Ursprung;
 * grob: die Quirle der Mittelform.
 */
export function fichteKrone(r, h, { grob = false } = {}) {
  return ohneWurf(() => {
    const g = fuse(...coniferKrone(grob ? { jitter: 1, lappen: 5, spitze: true } : { jitter: 1 }).parts);
    const sx = r / 2.45;
    const sy = h / 9.3;
    const P = g.attributes.position;
    const N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      P.setXYZ(i, P.getX(i) * sx, P.getY(i) * sy, P.getZ(i) * sx);
      _n.set(N.getX(i) / sx, N.getY(i) / sy, N.getZ(i) / sx).normalize();
      N.setXYZ(i, _n.x, _n.y, _n.z);
    }
    g.userData.form = NADEL;
    return g;
  });
}

/** Grundfarben [unten, oben] je Pflanze (für den Prüfstand: Farbton der Palette). */
export const FARBEN = { decid: DECID_COL, conifer: CONIFER_COL, bush: BUSH_COL };

const BAU = {
  decid: { fein: () => fuse(decidHolz(), decidLaub(-1)), nah: () => fuse(decidHolz(), decidLaub()), mitte: decidMitte, fern: decidFern, mitte0: KM },
  conifer: { nah: coniferNah, mitte: coniferMitte, fern: coniferFern, mitte0: FM },
  bush: { nah: bushNah, mitte: bushMitte, fern: bushFern, mitte0: BM },
};
const CACHE = new Map();

// --- Abgleich der gröberen Formen (Ausrollen, Paket B5) -------------------------------------------------------
// Mittel- und Fernform sollen beim Wechsel (120 und 300 m) nicht auffallen: im Mittel über alle Blickrichtungen dieselbe
// Fläche, gleich hell und gleich farbig wie die Nahform (tools/formen-test.mjs misst es). Jede gröbere Form wird dazu
// um die Hochachse in der Breite (s) und über dem Boden in der Höhe (sy) gestreckt, ihre Normalen um t zur Kugel um die
// Kronenmitte gebogen (gleicht aus, wie stark sie auf den Sonnenstand anspricht) und ihre Farbe je Kanal mit k getönt.
// Die Werte sind gesucht, nicht geschätzt (Suche über dieselben Bilder wie der Test).
const ANGLEICH = {
  decid: {
    mitte: { s: 1.099, t: 0.02, zyl: -0.04, w: 0.43, k: [1.154, 1.155, 1.109] },
    fern: { s: 1.23, sy: 1.027, zyl: 0.28, w: 0.85, k: [1.085, 1.092, 1.086] },
  },
  conifer: {
    mitte: { s: 1.01, zyl: 0.412, w: 0.399, k: [1.05, 1.023, 0.985] },
    fern: { s: 0.88, sy: 1.03, t: 0.089, zyl: 0.627, w: 0.262, k: [1.244, 1.141, 1.107] },
  },
  bush: {
    mitte: { s: 1.075, t: 0.401, zyl: 0.2, w: 0.975, k: [1.215, 1.133, 1.23] },
    fern: { s: 1.175, sy: 1.235, t: 0.01, zyl: -0.01, w: 0, k: [1.535, 1.396, 1.478] },
  },
};
/** Geometrie g (an Ort und Stelle) nach a = { s, sy, t, k } angleichen; c: Kronenmitte. */
export function angleichen(g, { s = 1, sy = 1, t = 0, zyl = 0, w = 1, k = [1, 1, 1] } = {}, c = [0, 0, 0]) {
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const C = g.attributes.color;
  const F = g.attributes.cwForm;
  for (let i = 0; i < P.count; i++) {
    // (in der Höhe nur über dem Boden: der Fuß bleibt, wo er steckt)
    P.setXYZ(i, P.getX(i) * s, P.getY(i) > 0 ? P.getY(i) * sy : P.getY(i), P.getZ(i) * s);
    if (t || zyl) {
      _n.set(N.getX(i), N.getY(i), N.getZ(i));
      _v.set(P.getX(i) - c[0] * s, P.getY(i) - c[1] * sy, P.getZ(i) - c[2] * s).normalize();
      _n.lerp(_v, t).normalize();
      // zyl: zur Waagrechten nach außen (fängt weniger Licht von oben, mehr von der Seite)
      _v.set(P.getX(i) - c[0] * s, 0, P.getZ(i) - c[2] * s).normalize();
      _n.lerp(_v, zyl).normalize();
      N.setXYZ(i, _n.x, _n.y, _n.z);
    } else if (s !== sy) {
      // gestreckt: Normalen mit der inversen Streckung
      _n.set(N.getX(i) / s, N.getY(i) / sy, N.getZ(i) / s).normalize();
      N.setXYZ(i, _n.x, _n.y, _n.z);
    }
    if (C) C.setXYZ(i, C.getX(i) * k[0], C.getY(i) * k[1], C.getZ(i) * k[2]);
    // w: Weichheit (curve.js WEICH) der organischen Ecken mal w (größere, glattere Flächen fangen mehr vom weichen
    // Übergang und vom Kantenlicht als die vielen kleinen der Nahform)
    if (F && w !== 1 && istWeich(F.getX(i))) F.setX(i, formWert(null, weichheit(F.getX(i)) * w));
  }
  if (F) F.needsUpdate = true;
  P.needsUpdate = true;
  N.needsUpdate = true;
  if (C) C.needsUpdate = true;
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
/** Die drei Formen von name mit dem Abgleich a ({ mitte, fern }; Vorgabe ANGLEICH), ohne Zwischenspeicher. */
export function pflanzeMit(name, a = ANGLEICH[name]) {
  const b = BAU[name];
  return ohneWurf(() => {
    const mitte = angleichen(b.mitte(), a.mitte, b.mitte0);
    const fern = angleichen(b.fern(), a.fern, b.mitte0);
    return formen(b.nah(), mitte, fern, b.fein ? b.fein() : null);
  });
}

/**
 * Die neue Pflanze name ('decid', 'conifer', 'bush') als eine Geometrie mit drei Bereichen (kit/shapes.js formen,
 * userData.formen): nah, mittel, fern, der Laubbaum dazu ganz nah (userData.fein). Noch ohne
 * Wind (wind.js windGeo). Einmal gebaut, ohne Zahlen aus der Zufallsfolge des Spiels.
 */
export function neuePflanze(name) {
  if (!CACHE.has(name)) {
    CACHE.set(name, pflanzeMit(name));
  }
  return CACHE.get(name);
}

/** Dreiecke je Bereich [nah, mittel, fern], für Prüfstände und den Bericht. */
export const pflanzenZahlen = (name) => neuePflanze(name).userData.formen.map((f) => f.count / 3);

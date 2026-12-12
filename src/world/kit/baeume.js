// Prototyp der neuen Bäume (Stylized 3D, Ausbaustufe B4, Gate 1): Laubbaum, Fichte und Busch mit Hybridkrone.
// Nur hinter ?debug (__MA.baeume = 'neu', world/baumwechsel.js); das Spiel zeichnet weiter die Formen aus nature.js.
//
// Bauweise (Phase A, Teil 3 und 4; Entscheidung E4):
// - Krone: ein undurchsichtiger Kern aus groben Ballen oder Polstern, dazu 10 bis 14 Blattkarten nur am Rand. Die Karten sind
//   eine eigene Geometrie: rowcull.js zeichnet sie als zweiten Aufruf auf denselben Instanzen, nur in den nahen Reihen
//   des Hauptbilds, ohne Schatten (siehe KARTEN dort).
// - Normalen wie auf einer Kugel um die Kronenmitte (Kern und Karten): Das Licht läuft über die ganze Krone wie über
//   ein Kissen, die Karten leuchten nicht als einzelne Blätter auf.
// - Farben je Ecke: von unten nach oben heller, nach innen dunkler; Farbton der Palette (PAL.crown, PAL.conifer, im
//   Fenster 135 bis 142° des Stil-Tests).
// - Stamm als Schlauch mit Wurzelanlauf und leichtem Schwung, zwei, drei Aststummel in die Krone.
// - Fichte: fünf Quirle aus fünf bis sieben hängenden, gezackten Lappen, unregelmäßig verdreht und geneigt.
// - Je Pflanze drei Formen (nah, mittel, fern; kit/shapes.js formen): Die Mittelform ist der Kern gröber, ohne Karten,
//   die Fernform die aus nature.js (Paket B1), wie sie ist.
// Alles bleibt in der Hüllkugel der bisherigen Form (die Reihen in rowcull.js sind mit ihr gerechnet).
import * as THREE from 'three';
import { PAL } from './palette.js';
import { rod, tube, puffs, hull, fuse, formen, tone, paint } from './shapes.js';
import { fernform } from './nature.js';
import { stil } from './stil.js';
import { mulberry32, ohneWurf } from '../../util.js';
import { formWert } from '../../curve.js';

const FOOT = 0.3;
const _a = new THREE.Color();
const _b = new THREE.Color();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Zellen des Blattatlas (textures.js blattAtlas, 512 × 512, vier Zellen zu 256): [x, y] in Zellen, y von oben
export const ATLAS = { rund: [0, 0], lang: [1, 0], nadel: [0, 1], bluete: [1, 1] };

const TRUNK = [tone(PAL.trunk, 0.84), tone(PAL.trunk, 1.1)];

/** Normalen wie auf dem Ellipsoid um c mit den Halbachsen R (k: so viel davon, der Rest bleibt die eigene). */
function kugel(geo, c, R, k = 1) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    _v.set((p.getX(i) - c[0]) / (R[0] * R[0]), (p.getY(i) - c[1]) / (R[1] * R[1]), (p.getZ(i) - c[2]) / (R[2] * R[2])).normalize();
    _n.fromBufferAttribute(n, i).multiplyScalar(1 - k).addScaledVector(_v, k).normalize();
    n.setXYZ(i, _n.x, _n.y, _n.z);
  }
  return geo;
}

/** Nach innen dunkler: je Ecke mal (1 − innen · (1 − r)), r = Abstand zur Kronenmitte in Halbachsen (bis 1). */
function innen(geo, c, R, k) {
  const p = geo.attributes.position;
  const col = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const r = Math.min(1, Math.hypot((p.getX(i) - c[0]) / R[0], (p.getY(i) - c[1]) / R[1], (p.getZ(i) - c[2]) / R[2]));
    const f = 1 - k * (1 - r);
    col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
  }
  return geo;
}

/**
 * Blattkarten: je Eintrag { at: Mitte, u: erste Achse (halbe Breite), v: zweite Achse (halbe Höhe, zeigt nach
 * „oben“ im Bild der Zelle), zelle: ATLAS-Eintrag }. Normalen wie die Krone (Ellipsoid um c mit R), Farben als
 * Verlauf col über y0 … y1 und nach innen dunkler; organisch (cwForm, die Höhe trägt wind.js windGeo ein).
 */
function karten(list, { c, R, col, y0, y1, innen: ki = 0.2, grau = false, hell = 1.15 }) {
  const pos = [];
  const nrm = [];
  const uv = [];
  const farbe = [];
  const two = Array.isArray(col);
  _a.setHex(stil(two ? col[0] : col));
  _b.setHex(stil(two ? col[1] : col));
  const pad = 6 / 512;
  for (const { at, u, v, zelle } of list) {
    const [zx, zy] = ATLAS[zelle];
    const u0 = zx * 0.5 + pad;
    const u1 = zx * 0.5 + 0.5 - pad;
    // (Zeilen des Atlas von oben: v = 0 ist seine oberste Zeile, siehe textures.js blattAtlas)
    const vTop = zy * 0.5 + pad;
    const vBot = zy * 0.5 + 0.5 - pad;
    const ecke = (su, sv) => [at[0] + u[0] * su + v[0] * sv, at[1] + u[1] * su + v[1] * sv, at[2] + u[2] * su + v[2] * sv];
    const P = [ecke(-1, -1), ecke(1, -1), ecke(1, 1), ecke(-1, 1)];
    const T = [[u0, vBot], [u1, vBot], [u1, vTop], [u0, vTop]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z] = P[i];
      pos.push(x, y, z);
      uv.push(T[i][0], T[i][1]);
      _v.set((x - c[0]) / (R[0] * R[0]), (y - c[1]) / (R[1] * R[1]), (z - c[2]) / (R[2] * R[2])).normalize();
      nrm.push(_v.x, _v.y, _v.z);
      const t = clamp01((y - y0) / (y1 - y0));
      const r = Math.min(1, Math.hypot((x - c[0]) / R[0], (y - c[1]) / R[1], (z - c[2]) / R[2]));
      const f = (1 - ki * (1 - r)) * hell;
      if (grau) {
        // Zelle in ihren eigenen Farben (Blüten): nur der Verlauf der Helligkeit
        const g = (0.86 + 0.14 * t) * f;
        farbe.push(g, g, g);
      } else farbe.push((_a.r + (_b.r - _a.r) * t) * f, (_a.g + (_b.g - _a.g) * t) * f, (_a.b + (_b.b - _a.b) * t) * f);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
  g.setAttribute('cwForm', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(formWert(null, true)), 1));
  g.computeBoundingSphere();
  return g;
}

/** Fernster Schnitt des Strahls c + t · u mit einem der Ballen [x, y, z, r, sy] (0: keiner). */
function reichweite(list, c, u) {
  let best = 0;
  for (const [x, y, z, r, sy = 1] of list) {
    const q = [r, r * sy, r];
    let A = 0;
    let B = 0;
    let C = -1;
    [x, y, z].forEach((m, i) => {
      const d = (c[i] - m) / q[i];
      const w = u[i] / q[i];
      A += w * w;
      B += w * d;
      C += d * d;
    });
    const root = B * B - A * C;
    if (root >= 0) best = Math.max(best, (-B + Math.sqrt(root)) / A);
  }
  return best;
}

/**
 * n Karten am Rand eines Kerns aus Ballen: Richtungen gleichmäßig um die Hochachse (goldener Winkel), in der Höhe
 * zwischen e0 und e1 (Bogenmaß über der Waagrechten). Jede Karte sitzt mit ihrer Mitte knapp unter der Oberfläche
 * (tief) und steht schräg hinaus, so bricht sie den Umriss; Größe s (halbe Kante) mit ±15 %.
 */
function randKarten(list, c, n, { e0, e1, s, tief = 0.9, raus = 0.55, zelle, seed }) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const az = i * 2.39996 + (rnd() - 0.5) * 0.5;
    const el = e0 + (e1 - e0) * ((i + 0.5) / n + (rnd() - 0.5) * 0.3);
    const u = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
    const t = reichweite(list, c, u) * tief;
    const at = [c[0] + u[0] * t, c[1] + u[1] * t, c[2] + u[2] * t];
    // erste Achse waagrecht quer zur Richtung (leicht geneigt), zweite zwischen „nach außen“ und „hoch“
    const tilt = (rnd() - 0.5) * 0.6;
    const a1 = new THREE.Vector3(-Math.sin(az), tilt, Math.cos(az)).normalize();
    const out2 = new THREE.Vector3(...u);
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(out2, -out2.y).normalize();
    const a2 = out2.clone().multiplyScalar(raus).addScaledVector(up.lengthSq() > 1e-6 ? up : a1, 1 - raus).normalize();
    const k = s * (0.85 + rnd() * 0.3);
    out.push({ at, u: a1.multiplyScalar(k).toArray(), v: a2.multiplyScalar(k).toArray(), zelle });
  }
  return out;
}

/**
 * Karten je Polster: je Ballen je Karten am Rand, in Richtung von der Kronenmitte c zum Ballen (seitlich um ±spreiz
 * verdreht, leicht angehoben), sonst wie randKarten. So bekommt jedes Polster seinen eigenen wolkigen Rand.
 */
function polsterKarten(list, c, { je = 2, spreiz = 0.55, heben = 0.25, s, tief = 0.9, raus = 0.5, zelle, seed }) {
  const rnd = mulberry32(seed);
  const out = [];
  for (const [x, y, z] of list) {
    const az0 = Math.atan2(z - c[2], x - c[0]);
    const flach = Math.hypot(x - c[0], z - c[2]);
    const el0 = Math.atan2(y - c[1], Math.max(flach, 0.3)) + heben;
    for (let j = 0; j < je; j++) {
      const az = az0 + (je > 1 ? (j / (je - 1) - 0.5) * 2 * spreiz : 0) + (rnd() - 0.5) * 0.3;
      const el = Math.min(1.35, el0 + (rnd() - 0.5) * 0.4);
      const u = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
      const t = reichweite(list, c, u) * tief;
      const at = [c[0] + u[0] * t, c[1] + u[1] * t, c[2] + u[2] * t];
      const tilt = (rnd() - 0.5) * 0.6;
      const a1 = new THREE.Vector3(-Math.sin(az), tilt, Math.cos(az)).normalize();
      const out2 = new THREE.Vector3(...u);
      const up = new THREE.Vector3(0, 1, 0).addScaledVector(out2, -out2.y).normalize();
      const a2 = out2.clone().multiplyScalar(raus).addScaledVector(up.lengthSq() > 1e-6 ? up : a1, 1 - raus).normalize();
      const k = s * (0.85 + rnd() * 0.3);
      out.push({ at, u: a1.multiplyScalar(k).toArray(), v: a2.multiplyScalar(k).toArray(), zelle });
    }
  }
  return out;
}

/** Stamm: Schlauch mit leichtem Schwung von FOOT unter dem Boden bis top, Wurzelanlauf am Fuß. */
function stamm(top, r0, r1, { seg = 6, steps = 4, schwung = [0.12, 0.08], anlauf = 1.6 } = {}) {
  const pts = [0, 0.35, 0.7, 1].map((t) => [schwung[0] * t * t, -FOOT + (top + FOOT) * t, schwung[1] * t * t]);
  return [
    tube(pts, r0, { r1, seg, steps, col: TRUNK, ao: 0.1, y0: -FOOT, y1: top }),
    rod(r0 * anlauf, r0, 0.5, { at: [0, -0.2, 0], seg, col: TRUNK[0], ao: 0.1 }),
  ];
}

/** Aststummel von der Stammachse in Höhe y schräg hinauf in die Krone (Winkel a um die Hochachse). */
const stummel = (y, a, len, r) => tube([[0.08, y, 0.05], [0.08 + Math.cos(a) * len, y + len * 0.75, 0.05 + Math.sin(a) * len]], r, { r1: r * 0.55, seg: 4, steps: 1, col: TRUNK, ao: 0 });

// --- Laubbaum -------------------------------------------------------------------------------------
// Krone aus sechs Polstern verschiedener Größe (zweite Runde nach Michaels Durchsicht vom 12.12.: die drei großen
// Ballen lasen sich wie eine glatte Kugel). Jedes Polster bekommt nur halb die Kugelnormale der ganzen Krone, so
// fängt jedes sein eigenes Licht; tiefe Kehlen dazwischen. Mitte KM und Halbachsen KR für Normalen und Verlauf.
// Höhe bis 8 m, Radius bis 3,35 m wie bisher (die Karten ragen bis dorthin).
const DECID_COL = [tone(PAL.crown[0], 0.9), tone(PAL.crown[3], 1.12)];
const P6 = [8, 4, Math.PI];
const KRONE = [
  [0.15, 5.6, 0.1, 1.7, 0.86, P6, 1.06],
  [1.55, 4.6, 0.6, 1.5, 0.86, P6, 0.97],
  [-1.5, 4.75, -0.5, 1.55, 0.86, P6, 1.0],
  [0.4, 4.3, -1.55, 1.4, 0.88, P6, 0.94],
  [-0.5, 4.2, 1.5, 1.4, 0.88, P6, 1.03],
  [-0.6, 6.25, -0.55, 1.15, 0.86, P6, 1.08],
];
const KM = [0.0, 4.9, 0.0];
const KR = [3.0, 2.3, 3.0];
const decidKern = () => innen(kugel(puffs(KRONE, { soft: 0, crease: 0.42, cap: 0.3, col: DECID_COL, ao: 0.16, under: 0.12, y0: 3.0, y1: 7.2, weich: true }), KM, KR, 0.65), KM, KR, 0.25);
const decidHolz = () => [stamm(3.6, 0.4, 0.24), stummel(2.85, 0.4, 0.8, 0.12), stummel(3.1, 2.5, 0.75, 0.11), stummel(3.3, 4.4, 0.7, 0.1)];
// Blattbüschel-Karten: wenige große (Zelle 'rund' ist ein dichtes Büschel aus vier Polstern), halb im Kern, schräg
// hinaus, so wird der Umriss wolkig statt rund
const decidKarten = () => karten(polsterKarten(KRONE, KM, { je: 2, spreiz: 0.5, heben: 0.3, s: 1.0, tief: 0.95, raus: 0.45, zelle: 'rund', seed: 41 }), { c: KM, R: KR, col: DECID_COL, y0: 3.2, y1: 7.6 });
const decidMitte = () => fuse(rod(0.4, 0.24, 3.7, { at: [0, -FOOT, 0], seg: 4, col: TRUNK, ao: 0.1 }), innen(hull(KRONE, { seg: 7, bands: 4, grow: 1.05, facet: 0.25, cap: 0.3, col: DECID_COL, ao: 0.16, under: 0.12, y0: 3.2, y1: 7.2, weich: 0.94 }), KM, KR, 0.25));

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
function quirl([y, h, R, n], i, { rnd, jitter = 1, droop = 0.3, kerbe = 0.58 }) {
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
  for (let j = 0; j < 2 * n; j++) {
    const p = ring[j];
    const q = ring[(j + 1) % (2 * n)];
    const mid = [(p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2];
    push(top, mantel(mid));
    push(q, mantel(q));
    push(p, mantel(p));
    // Unterseite: nach unten, etwas nach außen
    const d = (pp) => {
      const l = Math.hypot(pp[0], pp[2]) || 1;
      _v.set((pp[0] / l) * 0.45, -1, (pp[2] / l) * 0.45).normalize();
      return [_v.x, _v.y, _v.z];
    };
    push(bottom, [0, -1, 0]);
    push(p, d(p));
    push(q, d(q));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return { g, ring };
}
function coniferKrone({ jitter, lappen = null, seed = 23 }) {
  const rnd = mulberry32(seed);
  const tips = [];
  const parts = QUIRLE.map((q, i) => {
    const qq = lappen ? [q[0], q[1], (q[2] * girth(q[3])) / girth(lappen), lappen] : q;
    const { g, ring } = quirl(qq, i, { rnd, jitter });
    if (i < 3) for (let j = 0; j < ring.length; j += 2) tips.push(ring[j]);
    // Verlauf je Quirl (unten dunkler), dazu über den ganzen Baum (untere Quirle dunkler)
    const k = 0.9 + 0.1 * (i / (QUIRLE.length - 1));
    const p = paint(g, CONIFER_COL, { ao: 0.2, under: 0.24, y0: q[0] - 0.4, y1: q[0] + q[1], weich: lappen ? 0.94 : true });
    const c = p.attributes.color;
    for (let v = 0; v < c.count; v++) c.setXYZ(v, c.getX(v) * k, c.getY(v) * k, c.getZ(v) * k);
    return kugel(p, FM, FR, 0.35);
  });
  return { parts, tips };
}
// mittlere Breite eines n-Ecks über alle Blickrichtungen (wie nature.js girth)
const girth = (n) => (n / Math.PI) * Math.sin(Math.PI / n);
const coniferHolz = () => stamm(2.2, 0.3, 0.2, { seg: 5, steps: 2, schwung: [0.06, 0.04], anlauf: 1.6 });
function coniferKarten() {
  const { tips } = coniferKrone({ jitter: 1 });
  const rnd = mulberry32(29);
  // zehn Zweige an den Spitzen der unteren drei Quirle, hängend, quer zur Richtung nach außen
  const pick = tips.filter((_, i) => i % 2 === 0).slice(0, 10);
  const list = pick.map((p) => {
    const l = Math.hypot(p[0], p[2]);
    const o = [p[0] / l, 0, p[2] / l];
    const q = [-o[2], 0, o[0]];
    const k = 0.5 + rnd() * 0.12;
    const at = [p[0] - o[0] * 0.18, p[1] - 0.05, p[2] - o[2] * 0.18];
    // zweite Achse: schräg nach außen und oben (die Zelle zeigt den Zweig von seinem Ansatz oben nach unten hängend)
    const v = new THREE.Vector3(o[0] * 0.55, 0.85, o[2] * 0.55).normalize().multiplyScalar(k * 0.72);
    return { at, u: q.map((x) => x * k), v: v.toArray(), zelle: 'nadel' };
  });
  return karten(list, { c: FM, R: FR, col: CONIFER_COL, y0: 1.0, y1: 9.3, innen: 0.15 });
}
const coniferNah = () => fuse(coniferHolz(), coniferKrone({ jitter: 1 }).parts);
const coniferMitte = () => fuse(rod(0.3, 0.2, 2.5, { at: [0, -FOOT, 0], seg: 3, col: TRUNK, ao: 0.1 }), coniferKrone({ jitter: 0, lappen: 4, seed: 23 }).parts);

// --- Busch ----------------------------------------------------------------------------------------
// zwei, drei Kuppen bis knapp unter den Boden (3 × 1,8 m, 1,45 m hoch wie bisher), Karten mit langen Blättern am Rand
// und zwei mit Blüten
const BUSH_COL = [tone(PAL.crown[2], 0.95), tone(PAL.crown[3], 1.12)];
const reach = (y, r) => Math.PI / 2 + Math.asin(Math.min(1, (y + 0.04) / r));
const BUSCH = [
  [0, 0.48, 0, 0.88, 0.98, [7, 3, reach(0.48, 0.88)]],
  [0.8, 0.32, 0.22, 0.62, 1, [6, 3, reach(0.32, 0.62)]],
  [-0.78, 0.3, -0.25, 0.6, 1, [6, 3, reach(0.3, 0.6)]],
];
const BM = [0, 0.35, 0];
const BR = [1.5, 1.05, 1.0];
const bushKern = () => innen(kugel(puffs(BUSCH, { floor: 0.02, soft: 0, crease: 0.3, cap: 0.35, col: BUSH_COL, ao: 0.16, under: 0.1, y0: 0, y1: 1.45, weich: true }), BM, BR, 0.75), BM, BR, 0.2);
function bushKarten() {
  const lang = randKarten(BUSCH, BM, 8, { e0: 0.05, e1: 1.2, s: 0.36, tief: 0.92, raus: 0.5, zelle: 'lang', seed: 53 });
  const bluete = randKarten(BUSCH, BM, 2, { e0: 0.5, e1: 1.1, s: 0.26, tief: 0.97, raus: 0.25, zelle: 'bluete', seed: 59 });
  return fuseKarten(karten(lang, { c: BM, R: BR, col: BUSH_COL, y0: 0, y1: 1.5 }), karten(bluete, { c: BM, R: BR, col: 0xffffff, y0: 0, y1: 1.5, grau: true }));
}
const bushMitte = () => fuse(innen(hull(BUSCH, { seg: 7, bands: 3, angle: Math.PI / 2, floor: 0.02, grow: 1.08, facet: 0.25, col: BUSH_COL, ao: 0.4, under: 0.1, cap: 0.5, y0: 0, y1: 1.5, weich: 0.95 }), BM, BR, 0.2));

/** Zwei Kartengeometrien (ohne Index) hintereinander. */
function fuseKarten(a, b) {
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(a.attributes)) {
    const A = a.attributes[name];
    const B = b.attributes[name];
    const arr = new Float32Array(A.array.length + B.array.length);
    arr.set(A.array);
    arr.set(B.array, A.array.length);
    g.setAttribute(name, new THREE.BufferAttribute(arr, A.itemSize));
  }
  g.computeBoundingSphere();
  return g;
}

/** Grundfarben [unten, oben] je Pflanze (für den Prüfstand: Farbton der Palette). */
export const FARBEN = { decid: DECID_COL, conifer: CONIFER_COL, bush: BUSH_COL };

const BAU = {
  decid: { nah: () => fuse(decidHolz(), decidKern()), mitte: decidMitte, karten: decidKarten },
  conifer: { nah: coniferNah, mitte: coniferMitte, karten: coniferKarten },
  bush: { nah: () => fuse(bushKern()), mitte: bushMitte, karten: bushKarten },
};
const CACHE = new Map();

/** Ohne Atlas-Koordinaten (Kern, Mittel- und Fernform): uv 0, damit alle vier Bereiche dieselben Attribute tragen. */
function mitUv(g) {
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}

/**
 * Die neue Pflanze name ('decid', 'conifer', 'bush') als eine Geometrie mit vier Bereichen (kit/shapes.js formen,
 * userData.formen): nah, mittel, fern wie nature.js dropInGeo, dazu als vierter die Blattkarten der Nahform. Die
 * Karten liegen mit in der Geometrie, damit three.js sie mit dem Netz auf die Grafikkarte lädt; gezeichnet werden sie
 * mit eigenem Material (rowcull.js KARTEN). Noch ohne Wind (wind.js windGeo: Die Höhe der Nahform gilt auch für die
 * Karten). Einmal gebaut, ohne Zahlen aus der Zufallsfolge des Spiels.
 */
export function neuePflanze(name) {
  if (!CACHE.has(name)) {
    const b = BAU[name];
    CACHE.set(name, ohneWurf(() => {
      const k = b.karten();
      k.setIndex(Array.from({ length: k.attributes.position.count }, (_, i) => i));
      return formen(mitUv(b.nah()), mitUv(b.mitte()), mitUv(fernform[name]()), k);
    }));
  }
  return CACHE.get(name);
}

/** Dreiecke je Bereich [nah, mittel, fern, Karten], für Prüfstände und den Bericht. */
export const pflanzenZahlen = (name) => neuePflanze(name).userData.formen.map((f) => f.count / 3);

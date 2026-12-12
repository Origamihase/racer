// Prototyp der neuen Bäume (Stylized 3D, Ausbaustufe B4, Gate 1): Laubbaum, Fichte und Busch rein aus Geometrie.
// Nur hinter ?debug (__MA.baeume = 'neu', world/baumwechsel.js); das Spiel zeichnet weiter die Formen aus nature.js.
//
// Bauweise (dritte Fassung nach Michaels Kurswechsel vom 12.12.: keine Blattkarten mehr, eine skulptierte Formensprache
// für alle drei Pflanzen wie bei der Fichte; keine Textur, kein eigenes Programm, kein zusätzlicher Zeichenaufruf):
// - Laubbaum: Krone aus fünf bis sieben Laubetagen (etage unten), jede ein flaches Polster mit gelapptem, eingekerbtem
//   Rand, unten abgeflacht. Untere Etagen breit, Hauptkrone versetzt, Spitze leicht verschoben. Astgabeln vom Stamm
//   reichen sichtbar unter die Polster.
// - Normalen: etwa 60 % Kugel um die Kronenmitte, 40 % die eigene des Polsters (geteilte Ecken, keine Facetten:
//   jede Ecke kostet auf dem Adreno den vollen Vertex-Shader). So läuft das Licht
//   über die ganze Krone wie über ein Kissen, und doch fängt jede Etage ihr eigenes.
// - Farben je Ecke: Verlauf der Palette von unten nach oben (PAL.crown, Farbton im Fenster 135 bis 142° des Stil-Tests),
//   Oberseiten wärmer und heller, Unterseiten der Etagen und die Gabeln deutlich dunkler und kühler.
// - Busch: fünf runde, gestufte Polster, ihr Rand im Boden, starkes Boden-AO, kleine weiße Blüten auf der Oberfläche.
// - Fichte: fünf Quirle aus fünf bis sieben hängenden, gezackten Lappen, unregelmäßig verdreht und geneigt.
// - Je Pflanze drei Formen (nah, mittel, fern; kit/shapes.js formen): die Mittelform gröber, die Fernform die aus
//   nature.js (Paket B1), wie sie ist.
// Alles bleibt in der Hüllkugel der bisherigen Form (die Reihen in rowcull.js sind mit ihr gerechnet).
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAL } from './palette.js';
import { rod, tube, fuse, formen, tone, paint } from './shapes.js';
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

/** Stamm: Schlauch mit leichtem Schwung von FOOT unter dem Boden bis top, Wurzelanlauf am Fuß. */
function stamm(top, r0, r1, { seg = 6, steps = 4, schwung = [0.12, 0.08], anlauf = 1.6 } = {}) {
  const pts = [0, 0.35, 0.7, 1].map((t) => [schwung[0] * t * t, -FOOT + (top + FOOT) * t, schwung[1] * t * t]);
  return [
    tube(pts, r0, { r1, seg, steps, col: TRUNK, ao: 0.1, y0: -FOOT, y1: top }),
    rod(r0 * anlauf, r0, 0.5, { at: [0, -0.2, 0], seg, col: TRUNK[0], ao: 0.1 }),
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
function etage({ c, r, h, u, n = 5, kerbe = 0.2, dreh = 0, kipp = [0, 0], ring = true, bauch = true, unterseite = true, schulter = [0.72, 0.55], schulter2 = null, ton = 1, amBoden = false, seed = 1 }) {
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
    if (ring) zw.push([Math.cos(a + 0.1) * rx * kz, (schulter[1] + (rnd() - 0.5) * 0.12) * h, Math.sin(a + 0.1) * rz * kz]);
    if (schulter2) {
      const k2 = k * schulter2[0] * (0.96 + rnd() * 0.08);
      zw2.push([Math.cos(a + 0.05) * rx * k2, (schulter2[1] + (rnd() - 0.5) * 0.1) * h, Math.sin(a + 0.05) * rz * k2]);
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
  for (let j = 0; j < m; j++) {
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
function laub(g, { col, y0, y1, c, R, kugelK = 0.6, kugelU = 0.45, hell = 1.1, dunkel = 0.58, innen = 0.22, boden = 0, ton = 1, fuss = 1 }) {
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
    if (rolle === 0) {
      // Unterseite: dunkel, Rot zurück, Blau etwas mehr (kühl)
      r *= dunkel * 0.88;
      gg *= dunkel;
      b *= dunkel * 1.08;
    } else {
      const w = (hell - 1) * (rolle / 3);
      r *= 1 + w * 1.5;
      gg *= 1 + w;
      b *= 1 - w * 0.6;
    }
    const d = Math.min(1, Math.hypot((p.getX(i) - c[0]) / R[0], (p.getY(i) - c[1]) / R[1], (p.getZ(i) - c[2]) / R[2]));
    let k = ton * g.attributes.ton.getX(i) * (1 - innen * (1 - d)) * (rolle === 1 ? fuss : 1);
    // Boden-AO (Busch): bis 0,5 m über dem Boden dunkler
    if (boden) k *= 1 - boden * (1 - clamp01(p.getY(i) / 0.5)) ** 2;
    arr.set([r * k, gg * k, b * k], i * 3);
    // Normalen: Oberseite mehr Kugel als Unterseite
    const kk = rolle === 0 ? kugelU : kugelK;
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
  return tube([from, to], r, { r1: r * 0.5, seg: 4, steps: 1, col: TRUNK, ao: 0 });
};

// --- Laubbaum -------------------------------------------------------------------------------------
// Acht Etagen: drei breite unten (3,8 bis 4,1 m), drei in der versetzten Hauptkrone, darüber eine kleinere und die
// leicht verschobene Spitze. Die Stockwerke überlappen nur wenig (Runde 3b: eng überlappende Etagen schnitten von unten
// hart ineinander). Höhe bis 8 m, Radius bis 3,3 m wie bisher. Mitte KM und Halbachsen KR für Normalen und Farben.
const DECID_COL = [tone(PAL.crown[0], 0.9), tone(PAL.crown[3], 1.12)];
const ETAGEN = [
  { c: [-1.45, 3.9, 0.45], r: [1.55, 1.4], h: 1.0, u: 0.6, dreh: 0.3, kipp: [-0.06, 0.02], seed: 3 },
  { c: [1.4, 3.8, -0.35], r: [1.55, 1.4], h: 1.0, u: 0.6, dreh: 1.1, kipp: [0.06, -0.03], seed: 5 },
  { c: [0.05, 4.05, 1.25], r: [1.35, 1.15], h: 0.95, u: 0.55, dreh: 2.0, kipp: [0, 0.06], seed: 7 },
  { c: [0.5, 5.3, -0.95], r: [1.6, 1.35], h: 1.0, u: 0.5, dreh: 0.7, kipp: [0.03, -0.05], seed: 11 },
  { c: [-0.9, 5.35, 0.35], r: [1.5, 1.35], h: 0.95, u: 0.48, dreh: 2.6, kipp: [-0.05, 0.03], seed: 13 },
  { c: [1.1, 5.2, 0.9], r: [1.2, 1.1], h: 0.85, u: 0.45, dreh: 1.9, kipp: [0.05, 0.04], seed: 23 },
  { c: [0.25, 6.4, -0.1], r: [1.4, 1.25], h: 0.95, u: 0.42, dreh: 1.6, bauch: false, seed: 17 },
  { c: [-0.35, 7.0, 0.25], r: [0.9, 0.85], h: 0.75, u: 0.35, dreh: 0.4, bauch: false, seed: 19 },
];
const KM = [0.1, 5.0, 0.1];
const KR = [3.0, 2.3, 3.0];
const decidLaub = (o) => laub(fuseRoh(ETAGEN.map((e) => etage({ n: 4, kerbe: 0.28, schulter: [0.8, 0.6], ...e, ...o }))), { col: DECID_COL, y0: 3.2, y1: 7.6, c: KM, R: KR });
// Stamm bis in die Hauptkrone (sein Ende steckt im Polster darüber), drei Gabeln unter die unteren Etagen. Gabeln zu
// höheren Etagen müssten durch die unteren hindurch und stachen dort heraus (Runde 3).
const decidHolz = () => [stamm(4.9, 0.4, 0.2, { steps: 3 }), ...ETAGEN.slice(0, 3).map((e, i) => gabel([0.08, 2.7 + i * 0.12, 0.05], e, 0.14))];
// Mittelform: dieselben Etagen ohne Zwischenring, vier Lappen; die Spitze fällt weg, Stamm als Stange
const decidMitte = () => fuse(rod(0.4, 0.24, 3.7, { at: [0, -FOOT, 0], seg: 4, col: TRUNK, ao: 0.1 }), laub(fuseRoh(ETAGEN.map((e) => etage({ kerbe: 0.18, ...e, n: 4, ring: false, bauch: false }))), { col: DECID_COL, y0: 3.2, y1: 7.6, c: KM, R: KR }));

/** Etagen (mit Index) hintereinander, ohne Ecken zu verschmelzen (Farben und Rollen kommen danach). */
function fuseRoh(list) {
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
  const parts = QUIRLE.map((q, i) => {
    const qq = lappen ? [q[0], q[1], (q[2] * girth(q[3])) / girth(lappen), lappen] : q;
    const { g } = quirl(qq, i, { rnd, jitter });
    // Verlauf je Quirl (unten dunkler), dazu über den ganzen Baum (untere Quirle dunkler)
    const k = 0.9 + 0.1 * (i / (QUIRLE.length - 1));
    const p = paint(g, CONIFER_COL, { ao: 0.2, under: 0.24, y0: q[0] - 0.4, y1: q[0] + q[1], weich: lappen ? 0.94 : true });
    const c = p.attributes.color;
    for (let v = 0; v < c.count; v++) c.setXYZ(v, c.getX(v) * k, c.getY(v) * k, c.getZ(v) * k);
    return kugel(p, FM, FR, 0.35);
  });
  return { parts };
}
// mittlere Breite eines n-Ecks über alle Blickrichtungen (wie nature.js girth)
const girth = (n) => (n / Math.PI) * Math.sin(Math.PI / n);
const coniferHolz = () => stamm(2.2, 0.3, 0.2, { seg: 5, steps: 2, schwung: [0.06, 0.04], anlauf: 1.6 });
const coniferNah = () => fuse(coniferHolz(), coniferKrone({ jitter: 1 }).parts);
const coniferMitte = () => fuse(rod(0.3, 0.2, 2.5, { at: [0, -FOOT, 0], seg: 3, col: TRUNK, ao: 0.1 }), coniferKrone({ jitter: 0, lappen: 4, seed: 23 }).parts);

// --- Busch ----------------------------------------------------------------------------------------
// fünf runde Polster, deren Rand ganz knapp unter dem Boden liegt (ohne Unterseite; 3 × 1,8 m, 1,45 m hoch wie bisher):
// ein hohes in der Mitte, vier niedrigere rundum, jedes am Fuß dunkler, damit es sich vom Nachbarn absetzt; kleine
// weiße Blüten (flache Oktaeder) liegen auf der Oberfläche, leicht erhaben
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
// Blüten [Etage, Winkel, Anteil des Radius], dorthin gelegt, wo die Etage oben liegt (über ihren Nachbarn)
const BLUETEN = [[0, 0.9, 0.5], [0, 3.9, 0.45], [1, 2.8, 0.5], [2, 0.2, 0.5], [3, 1.4, 0.35], [4, 1.9, 0.4]];
function blueten(polster) {
  return BLUETEN.map(([e, a, f]) => {
    const p = POLSTER[e];
    const x = p.c[0] + Math.cos(a) * p.r[0] * f;
    const z = p.c[2] + Math.sin(a) * p.r[1] * f;
    const y = Math.max(...polster.map((g) => hoehe(g, x, z)));
    // runde Normalen: sechs geteilte Ecken je Blüte statt 24 einzelner (die Ecken zahlt der Vertex-Shader)
    const o = new THREE.OctahedronGeometry(0.11);
    o.deleteAttribute('normal');
    o.deleteAttribute('uv');
    const g = mergeVertices(o);
    g.scale(1, 0.5, 1);
    g.computeVertexNormals();
    g.translate(x, y + 0.035, z);
    return paint(g, BLUETE, { ao: 0, weich: true });
  });
}
function bushNah() {
  const polster = buschPolster();
  const bl = blueten(polster);
  return fuse(laub(fuseRoh(polster), LAUB_BUSCH), bl);
}
const bushMitte = () => fuse(laub(fuseRoh(buschPolster({ n: 3, ring: false, schulter2: null })), LAUB_BUSCH));

/** Grundfarben [unten, oben] je Pflanze (für den Prüfstand: Farbton der Palette). */
export const FARBEN = { decid: DECID_COL, conifer: CONIFER_COL, bush: BUSH_COL };

const BAU = {
  decid: { nah: () => fuse(decidHolz(), decidLaub()), mitte: decidMitte },
  conifer: { nah: coniferNah, mitte: coniferMitte },
  bush: { nah: bushNah, mitte: bushMitte },
};
const CACHE = new Map();

/**
 * Die neue Pflanze name ('decid', 'conifer', 'bush') als eine Geometrie mit drei Bereichen (kit/shapes.js formen,
 * userData.formen): nah, mittel, fern wie nature.js dropInGeo. Noch ohne Wind (wind.js windGeo). Einmal gebaut, ohne
 * Zahlen aus der Zufallsfolge des Spiels.
 */
export function neuePflanze(name) {
  if (!CACHE.has(name)) {
    const b = BAU[name];
    CACHE.set(name, ohneWurf(() => formen(b.nah(), b.mitte(), ohneUv(fernform[name]()))));
  }
  return CACHE.get(name);
}

/** Fernform ohne uv (Nah- und Mittelform haben keine), damit alle Bereiche dieselben Attribute tragen. */
function ohneUv(g) {
  if (!g.attributes.uv) return g;
  const h = g.clone();
  h.deleteAttribute('uv');
  return h;
}

/** Dreiecke je Bereich [nah, mittel, fern], für Prüfstände und den Bericht. */
export const pflanzenZahlen = (name) => neuePflanze(name).userData.formen.map((f) => f.count / 3);

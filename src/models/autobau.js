// Bauplan der Autos (Ausbaustufe „Stylized 3D“: Paket B6 die Nahform, Paket B7 die Fernform, Polizei und das Ende des
// alten Autobaus).
//
// Ein Pkw ist hier ein einziges Netz, gezeichnet mit dem Material der Palette (models/fernform.js: eine Palette als
// Textur, je Fläche eine Spalte, je Wagenfarbe eine Zeile, beim Bremsen die nächste). Ein Auto kostet nah einen
// Zeichenaufruf (dazu Kennzeichen und, wenn sie leuchten, Blinker), fern einen.
// Fernform ab 200 m (bauplan grob): derselbe Plan an weniger Stellen (Enden, Haube, fünf je Radlauf, sonst höchstens
// 1,2 m Abstand), sieben der zehn Ringpunkte, Räder als Achtecke, Kennzeichen als Flächen der Palette, ohne
// Spiegelfuß. So bleibt die Silhouette der Nahform, nur gröber.
// Polizei: der Kombi mit blauem Band über die Flanken und gelbem Neonstreifen darüber (Spalten polizeiBlau,
// polizeiGelb), nah wie fern.
//
// Form: vier Grundsilhouetten nach dem Heck (Schrägheck, Stufenheck, Kombi/SUV, Kasten) aus den Maßen von CAR_TYPES.
// - Unterbau: ein grober Loft (Querschnitte an wenigen Stellen, zehn Punkte je Seite) mit Schweller, Kontakt-AO über
//   dem Schweller, leicht ausgestellten Kotflügeln über den Rädern und Radläufen, die aus dem Querschnitt selbst
//   hochgezogen sind (darunter das dunkle Radhaus, kein eigenes Netz).
// - Kabine: ein zweiter Loft auf dem Unterbau, nach oben verjüngt (die Seitenscheiben neigen sich nach innen), mit
//   schräger Front- und Heckscheibe, Säulen in Wagenfarbe, dunkler B-Säule und einem hellen Himmelsreflex oben im
//   Glas.
// - Front und Heck: waagrechte Bänder des letzten Querschnitts (Stoßfänger, Lufteinlass, Leuchtenband), darauf
//   Scheinwerfer und Rückleuchten als eingesetzte Flächen mit Lage (fernform.js LAGE_STUFEN), Räder als Zwölfecke.
// - Geteilte Ecken (Michaels Regel vom 12.12.): Netz.fertig schweißt alle Ecken mit gleichem Ort und gleicher Spalte zu
//   einer. Getrennt bleibt eine Ecke nur, wo die Farbe wechselt oder zwei Flächen schärfer als KANTE abknicken (dort
//   soll die Kante hart bleiben, etwa zwischen Haube und Scheibe).
import * as THREE from 'three';
import { TEIL, paletteUv, teilFarbe, SCHILD_FELD_ANTEIL } from './fernform.js';
import { LACK } from '../curve.js';
import { lerp } from '../util.js';

/** Flächen, die schärfer als so viele Grad abknicken, behalten eine harte Kante (eigene Ecken je Seite). */
const KANTE = 40;
const COS_KANTE = Math.cos((KANTE * Math.PI) / 180);

/** Stückweise linear durch [[u, y], …] (u aufsteigend), außerhalb festgehalten. */
function linie(pts) {
  return (u) => {
    if (u <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (u <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (u - pts[i - 1][0]) / Math.max(1e-6, pts[i][0] - pts[i - 1][0]));
    }
    return pts[pts.length - 1][1];
  };
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _n = new THREE.Vector3();

/** Dreiecke mit Spalte und Lage je Fläche; fertig() schweißt die Ecken und rechnet die Normalen. */
class Netz {
  constructor() {
    this.f = [];
    this.fest = false;
    // Glättgruppe der nächsten Flächen: Ecken teilen ihre Normale nur innerhalb einer Gruppe (harte Kante dazwischen)
    this.glatt = 0;
  }

  /** Dreieck a, b, c (je [x, y, z]); außen: grob nach außen zeigende Richtung, danach wird die Drehung gewählt. */
  tri(a, b, c, teil, aussen, lage = 0) {
    _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    _n.crossVectors(_a, _b);
    const fl = _n.length();
    if (fl < 1e-9) return;
    if (_n.x * aussen[0] + _n.y * aussen[1] + _n.z * aussen[2] < 0) [b, c] = [c, b];
    this.f.push({ p: [a, b, c], teil: TEIL[teil], lage, fest: this.fest, glatt: this.glatt });
  }

  /** fn baut schon beide Seiten (Front, Heck, Mitte): spiegeln lässt diese Flächen aus. */
  beide(fn) {
    this.fest = true;
    fn();
    this.fest = false;
  }

  quad(a, b, c, d, teil, aussen, lage = 0) {
    this.tri(a, b, c, teil, aussen, lage);
    this.tri(a, c, d, teil, aussen, lage);
  }

  /** Dasselbe gespiegelt (x → −x) noch einmal: rechte Hälfte gebaut, linke dazu. */
  spiegeln() {
    const n = this.f.length;
    for (let i = 0; i < n; i++) {
      const { p, teil, lage, fest, glatt } = this.f[i];
      if (fest || p.every((q) => Math.abs(q[0]) < 1e-6)) continue;
      const m = p.map((q) => [-q[0], q[1], q[2]]);
      this.f.push({ p: [m[0], m[2], m[1]], teil, lage, glatt });
    }
  }

  /**
   * Indizierte Geometrie: position, normal, uv (Spalte der Palette), lage. Ecken mit gleichem Ort werden geteilt,
   * solange Spalte und Lage gleich sind und die Flächen nicht über KANTE hinaus abknicken.
   */
  fertig() {
    const nrm = this.f.map(({ p }) => {
      _a.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
      _b.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
      return new THREE.Vector3().crossVectors(_a, _b); // Länge = doppelte Fläche (gewichtet die Mittelung)
    });
    const einh = nrm.map((v) => v.clone().normalize());
    const schl = (q) => `${Math.round(q[0] * 1e4)},${Math.round(q[1] * 1e4)},${Math.round(q[2] * 1e4)}`;
    // je Ort: alle Ecken (Fläche, Platz); dort in Gruppen nach Knick (gegen die erste Fläche der Gruppe) und Lage
    const orte = new Map();
    this.f.forEach((fa, fi) => fa.p.forEach((q, k) => {
      const s = schl(q);
      if (!orte.has(s)) orte.set(s, []);
      orte.get(s).push([fi, k]);
    }));
    const ecke = this.f.map(() => [0, 0, 0]);
    const P = [];
    const N = [];
    const UV = [];
    const L = [];
    for (const liste of orte.values()) {
      const gruppen = [];
      for (const [fi, k] of liste) {
        const { lage, glatt } = this.f[fi];
        let g = gruppen.find((gr) => gr.lage === lage && gr.glatt === glatt && einh[gr.erste].dot(einh[fi]) > COS_KANTE);
        if (!g) gruppen.push((g = { lage, glatt, erste: fi, n: new THREE.Vector3(), glieder: [] }));
        g.n.add(nrm[fi]);
        g.glieder.push([fi, k]);
      }
      // Gruppen, deren gemittelte Normalen am Ende doch näher als KANTE beieinanderliegen, sind eine Fläche (die
      // Zuordnung gegen die erste Fläche einer Gruppe trennt sonst manche Ecke, die geteilt sein könnte)
      for (let i = 0; i < gruppen.length; i++) {
        for (let j = i + 1; j < gruppen.length; j++) {
          const a = gruppen[i];
          const c = gruppen[j];
          const dot = a.n.clone().normalize().dot(c.n.clone().normalize());
          // über eine Gruppengrenze nur, wo die Normalen ohnehin gleich sind (dann wäre die Kante keine)
          if (a.lage !== c.lage || dot <= (a.glatt === c.glatt ? COS_KANTE : 0.9999)) continue;
          a.n.add(c.n);
          a.glieder.push(...c.glieder);
          gruppen.splice(j, 1);
          j = i;
        }
      }
      for (const g of gruppen) {
        g.n.normalize();
        // in der Gruppe je Spalte eine Ecke (gleiche Normale: der Farbwechsel knickt das Licht nicht)
        const je = new Map();
        for (const [fi, k] of g.glieder) {
          const t = this.f[fi].teil;
          if (!je.has(t)) {
            je.set(t, P.length / 3);
            const q = this.f[fi].p[k];
            P.push(q[0], q[1], q[2]);
            N.push(g.n.x, g.n.y, g.n.z);
            UV.push(...paletteUv(t));
            L.push(g.lage);
          }
          ecke[fi][k] = je.get(t);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setAttribute('lage', new THREE.Float32BufferAttribute(L, 1));
    geo.setIndex(ecke.flat());
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }
}

/**
 * Loft aus Querschnitten (rechte Hälfte, von der Mitte unten außen herum zur Mitte oben): ringe[i] = { u, pts: [[x, y],
 * …] } mit gleich vielen Punkten, Spalte je Feld teil(i, j) (Feld zwischen Querschnitt i, i + 1 und Punkt j, j + 1;
 * null: kein Feld), z(u) die Lage längs, glatt(j) die Glättgruppe der Felder zum Punkt j (harte Kanten zwischen den
 * Gruppen, Netz.glatt). Außen ergibt sich aus dieser Reihenfolge: quer × längs. (Code-Audit 11, R62-L1: Vorher zeigte ein
 * Feld von der Mitte des Wagens weg. Der obere Teil des Radhauses liegt darüber und zeigte deshalb ins Blech – über jedem
 * Rad sah man als helle Sichel durch den Wagen auf die Straße dahinter.)
 */
function loft(netz, ringe, teil, z, glatt = () => 0) {
  for (let i = 0; i < ringe.length - 1; i++) {
    const A = ringe[i];
    const B = ringe[i + 1];
    for (let j = 0; j < A.pts.length - 1; j++) {
      const t = teil(i, j);
      if (!t) continue;
      const a = [A.pts[j][0], A.pts[j][1], z(A.u)];
      const b = [A.pts[j + 1][0], A.pts[j + 1][1], z(A.u)];
      const c = [B.pts[j + 1][0], B.pts[j + 1][1], z(B.u)];
      const d = [B.pts[j][0], B.pts[j][1], z(B.u)];
      const quer = [0, 1, 2].map((k) => b[k] - a[k] + c[k] - d[k]);
      const laengs = [0, 1, 2].map((k) => d[k] - a[k] + c[k] - b[k]);
      const aussen = [quer[1] * laengs[2] - quer[2] * laengs[1], quer[2] * laengs[0] - quer[0] * laengs[2], quer[0] * laengs[1] - quer[1] * laengs[0]];
      netz.glatt = glatt(j);
      netz.quad(a, b, c, d, t, aussen);
      netz.glatt = 0;
    }
  }
}

/** Stirnfläche eines Querschnitts als waagrechte Bänder zwischen seinen Punkten (j bis j + 1, beide Seiten). */
function stirn(netz, ring, zz, dir, teil) {
  const P = ring.pts;
  for (let j = 0; j < P.length - 1; j++) {
    const t = teil(j);
    if (!t) continue;
    const [x0, y0] = P[j];
    const [x1, y1] = P[j + 1];
    netz.quad([-x0, y0, zz], [x0, y0, zz], [x1, y1, zz], [-x1, y1, zz], t, [0, 0, dir]);
  }
}

/** Rechteck in der Ebene z = zz (Front oder Heck), x0 … x1, y0 … y1, nach dir gerichtet; rechts und links. */
function feld(netz, x0, x1, y0, y1, zz, dir, teil, lage) {
  for (const s of [1, -1]) netz.quad([s * x0, y0, zz], [s * x1, y0, zz], [s * x1, y1, zz], [s * x0, y1, zz], teil, [0, 0, dir], lage);
}

/** Rad (Achtzehneck, Runde 2: vorher zwölf, wirkte eckig) um (x, r, zz) quer zur Fahrt, außen bei x + s · bw; Flanke, Felge, Nabe, Lauffläche, Innenseite. */
function rad(netz, s, x, r, zz, bw = 0.11) {
  const n = 18;
  const xa = x + s * bw;
  const xi = x - s * bw;
  const ring = (rr, xx) => Array.from({ length: n }, (_, i) => {
    const w = (i / n) * Math.PI * 2;
    return [xx, r + rr * Math.cos(w), zz + rr * Math.sin(w)];
  });
  const aussen = ring(r, xa);
  const innen = ring(r, xi);
  const felge = ring(r * 0.64, xa + s * 0.004);
  const nabe = ring(r * 0.22, xa + s * 0.012);
  const mitte = [xa + s * 0.014, r, zz];
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const radial = [0, aussen[i][1] + aussen[k][1] - 2 * r, aussen[i][2] + aussen[k][2] - 2 * zz];
    netz.quad(aussen[i], aussen[k], innen[k], innen[i], 'reifen', radial);
    netz.quad(aussen[i], aussen[k], felge[k], felge[i], 'reifen', [s, 0, 0]);
    netz.quad(felge[i], felge[k], nabe[k], nabe[i], 'felge', [s, 0, 0]);
    netz.tri(nabe[i], nabe[k], mitte, 'lippe', [s, 0, 0]);
    netz.tri(innen[i], innen[k], [xi, r, zz], 'reifen', [-s, 0, 0]);
  }
}

/**
 * Rad der Fernform: Achteck aus Lauffläche, Flanke und Felge (ohne Nabe und Innenseite; auf 200 m ist ein Rad zwei
 * bis drei Bildpunkte groß).
 */
function radGrob(netz, s, x, r, zz, bw = 0.11) {
  const n = 8;
  const xa = x + s * bw;
  const xi = x - s * bw;
  const ring = (rr, xx) => Array.from({ length: n }, (_, i) => {
    // (eine Ecke unten: das Rad steht wie das runde der Nahform auf dem Boden, eine flache Seite unten schwebte 2–4 cm)
    const w = (i / n) * Math.PI * 2;
    return [xx, r - rr * Math.cos(w), zz + rr * Math.sin(w)];
  });
  const aussen = ring(r, xa);
  const innen = ring(r, xi);
  const felge = ring(r * 0.64, xa + s * 0.004);
  // dunkle Nabe als Viereck auf jeder zweiten Ecke der Felge, so groß wie die runde der Nahform (0,22 · r; ohne sie war
  // die Felge auf 200 m von der Seite ein heller Fleck, wo die Nahform dunkel ist)
  const nabe = Array.from({ length: n / 2 }, (_, j) => {
    const w = ((2 * j) / n) * Math.PI * 2;
    const rr = r * 0.22 * Math.sqrt(Math.PI / 2);
    return [xa + s * 0.012, r - rr * Math.cos(w), zz + rr * Math.sin(w)];
  });
  for (let j = 0; j < n / 2; j++) {
    const a = felge[2 * j];
    const b = felge[2 * j + 1];
    const c = felge[(2 * j + 2) % n];
    const h0 = nabe[j];
    const h1 = nabe[(j + 1) % (n / 2)];
    netz.tri(a, b, h0, 'felge', [s, 0, 0]);
    netz.tri(b, c, h1, 'felge', [s, 0, 0]);
    netz.tri(b, h1, h0, 'felge', [s, 0, 0]);
  }
  netz.quad(nabe[0], nabe[1], nabe[2], nabe[3], 'lippe', [s, 0, 0]);
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const radial = [0, aussen[i][1] + aussen[k][1] - 2 * r, aussen[i][2] + aussen[k][2] - 2 * zz];
    netz.quad(aussen[i], aussen[k], innen[k], innen[i], 'reifen', radial);
    netz.quad(aussen[i], aussen[k], felge[k], felge[i], 'reifen', [s, 0, 0]);
    // (innen geschlossen wie die Nahform: schräg von hinten sah man sonst durch den Reifen)
    netz.tri(innen[i], innen[k], [xi, r, zz], 'reifen', [-s, 0, 0]);
  }
}

/**
 * Quader (Spiegel, Blinker) um die Mitte c mit halben Maßen h, alle sechs Seiten in einer Spalte (lageHeck: eigene Lage
 * der Seite nach +z). ohne: Seiten, die fehlen, weil sie an einem anderen Teil anliegen und nie zu sehen sind
 * ('y+': die obere, 'x+x-': beide Enden quer).
 */
function quader(netz, c, h, teil, lage = 0, lageHeck = lage, ohne = '') {
  const e = (sx, sy, sz) => [c[0] + sx * h[0], c[1] + sy * h[1], c[2] + sz * h[2]];
  for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    if (ohne.includes('xyz'[ax] + (s > 0 ? '+' : '-'))) continue;
    const pts = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = [0, 0, 0];
      v[ax] = s;
      v[(ax + 1) % 3] = a;
      v[(ax + 2) % 3] = b;
      pts.push(e(...v));
    }
    const d = [0, 0, 0];
    d[ax] = s;
    netz.quad(...pts, teil, d, ax === 2 && s === 1 ? lageHeck : lage);
  }
}

/**
 * Der Bauplan eines Typs (Maße aus models/vehicles.js CAR_TYPES): Silhouette, Querschnitte, Leuchten. Liefert die
 * Rechenwerte, aus denen pkwNetz (fahrender Verkehr) und parkNetz (geparkte Autos) bauen.
 */
export function bauplan(p, grob = false) {
  const { L, half, H, belt, hood, ws, re, ce, rear, axles, wr, cl, nose } = p;
  const box = rear === 'box';
  const sedan = rear === 'sedan';
  const rA = p.arch ?? wr + 0.07;
  // Oberkante des Unterbaus: Bug, Haube bis zur Frontscheibe, dahinter Gürtellinie, Kofferraumdeckel oder Heck
  const obenPts = [[0, nose - 0.03], [0.07, nose + 0.03], [0.2, nose + 0.07], [hood, belt]];
  if (sedan) obenPts.push([ce, belt + 0.05], [L - 0.2, belt + 0.03], [L - 0.07, belt - 0.02], [L, belt - 0.08]);
  else if (box) obenPts.push([L, belt]);
  else obenPts.push([L - 0.2, belt - 0.01], [L - 0.07, belt - 0.05], [L, belt - 0.11]);
  const oben = linie(obenPts);
  const unten = linie([[0, cl + 0.13], [0.3, cl], [L - 0.3, cl], [L, cl + 0.12]]);
  const breit = linie([[0, half - 0.2], [0.07, half - 0.09], [0.2, half - 0.035], [0.55, half], [L - 0.55, half], [L - 0.2, half - 0.035], [L - 0.07, half - 0.08], [L, half - 0.17]]);
  // Radlauf: Höhe der Kante über der Achse a (sonst −∞); Kotflügel: etwas nach außen über den Rädern
  const radlauf = (u) => {
    let y = -Infinity;
    for (const a of axles) if (Math.abs(u - a) < rA) y = Math.max(y, wr + Math.sqrt(rA * rA - (u - a) * (u - a)));
    return y;
  };
  const backe = (u) => {
    let k = 0;
    for (const a of axles) k = Math.max(k, 1 - Math.min(1, Math.max(0, (Math.abs(u - a) - rA * 0.6) / (rA * 0.9))));
    return 0.028 * k * k * (3 - 2 * k);
  };
  // Stellen der Querschnitte: Enden, Haube, Kabine, je Radlauf sieben, dazwischen höchstens 0,55 m. Fernform (grob):
  // Enden, Haube, je Radlauf fünf, dazwischen höchstens 1,2 m (auf 200 m ist ein Bildpunkt 20 cm groß)
  let us = grob ? [0, 0.2, hood, L - 0.2, L] : [0, 0.07, 0.2, 0.4, hood, L - 0.4, L - 0.2, L - 0.07, L];
  if (!box) us.push(ce);
  for (const a of axles) for (const k of grob ? [-1, -0.6, 0, 0.6, 1] : [-1, -0.87, -0.5, 0, 0.5, 0.87, 1]) us.push(a + k * rA);
  const weit = grob ? 1.2 : 0.55;
  us = [...new Set(us.map((u) => Math.round(Math.min(L, Math.max(0, u)) * 1000) / 1000))].sort((x, y) => x - y);
  const dicht = [];
  for (let i = 0; i < us.length; i++) {
    if (i && us[i] - dicht[dicht.length - 1] < (grob ? 0.06 : 0.03)) continue;
    if (i) {
      const n = Math.ceil((us[i] - dicht[dicht.length - 1]) / weit);
      const u0 = dicht[dicht.length - 1];
      for (let k = 1; k < n; k++) dicht.push(u0 + ((us[i] - u0) * k) / n);
    }
    dicht.push(us[i]);
  }
  // Querschnitt des Unterbaus: 0 Mitte unten, 1 Unterboden, 2–3 Schweller, 3–4 Kontakt-AO, 5 Flanke (Kotflügel),
  // 6 Schulter, 7 Kante, 8 Haube/Deckel, 9 Mitte oben
  const ringe = dicht.map((u) => {
    const yb = unten(u);
    const yt = oben(u);
    const h = yt - yb;
    const w = breit(u);
    const ar = radlauf(u);
    const y = [yb, yb, yb + Math.min(0.04, 0.08 * h), yb + Math.min(0.13, 0.25 * h), yb + Math.min(0.23, 0.4 * h), yb + 0.7 * h, yt - Math.min(0.08, 0.12 * h), yt, yt + 0.025, yt + 0.035];
    for (const j of [1, 2, 3, 4]) y[j] = Math.max(y[j], ar + (j - 1) * 0.004);
    for (let j = 5; j < 7; j++) y[j] = Math.max(y[j], y[j - 1] + 0.012);
    const x = [0, w - 0.24, w - 0.035, w, w + 0.006 + backe(u) * 0.6, w + 0.014 + backe(u), w, w - 0.06, w * 0.5, 0];
    return { u, pts: x.map((xx, j) => [xx, y[j]]) };
  });
  // Kabine: Oberkante, Breite unten und oben (eingezogen), Grenzen der Scheiben
  const beltEnd = sedan ? belt + 0.07 : belt + 0.12;
  const k0 = hood - 0.03;
  const k1 = box ? L : ce;
  // Kasten: Frontscheibe unten steil, oben in den Dachbogen gerundet (Runde 2: vorher ein gerader, flacher Keil).
  // Coupé (kurzes Dach, Sport): Dach flach bis weit hinter die Scheibe, dann Fließheck, keine B-Säule.
  const coupe = !box && re - ws < 1;
  const dachPts = box ? [[k0, belt], [hood + 0.1, lerp(belt, H, 0.5)], [lerp(hood + 0.1, ws, 0.6), lerp(belt, H, 0.9)], [ws, H], [L, H]] : coupe ? [[k0, belt], [lerp(hood, ws, 0.55), lerp(belt, H, 0.7)], [ws, H - 0.01], [re, H], [lerp(re, ce, 0.3), H - 0.03], [lerp(re, ce, 0.7), lerp(H, beltEnd, 0.6)], [ce, beltEnd]] : [[k0, belt], [lerp(hood, ws, 0.55), lerp(belt, H, 0.66)], [ws, H - 0.005], [(ws + re) / 2, H], [re, H - 0.02], [lerp(re, ce, 0.45), lerp(H, beltEnd, 0.5)], [ce, beltEnd]];
  const dach = linie(dachPts);
  let ku = coupe ? [k0, hood, lerp(hood, ws, 0.55), ws, (ws + re) / 2, re, lerp(re, ce, 0.3), lerp(re, ce, 0.7), ce] : [k0, hood, lerp(hood, ws, 0.55), ws, (ws + re) / 2 - 0.08, (ws + re) / 2 + 0.08, re, lerp(re, ce, 0.45), ce];
  if (box) ku = [k0, hood, hood + 0.1, lerp(hood + 0.1, ws, 0.6), ws, ws + 0.5, ws + 0.6, p.cargo, p.cargo + 0.12, ...Array.from({ length: Math.ceil((L - p.cargo) / 1.2) }, (_, i) => Math.min(L, p.cargo + 0.12 + (i + 1) * 1.2)), L];
  ku = [...new Set(ku.map((u) => Math.round(u * 1000) / 1000))].sort((x, y) => x - y).filter((u) => u >= k0 && u <= k1);
  const kab = ku.map((u) => {
    const wb = breit(u) - 0.07;
    const yb = oben(u);
    const yt = Math.max(dach(u), yb + 0.02);
    const wt = box ? wb - 0.05 : wb * 0.8;
    const y1 = yb + 0.03;
    const y3 = Math.max(y1 + 0.004, yt - (box ? 0.08 : 0.065));
    return { u, yt, pts: [[wb, yb - 0.04], [wb - 0.012, y1], [lerp(wb - 0.012, wt, 0.55), lerp(y1, y3, 0.55)], [wt, y3], [wt - (box ? 0.04 : 0.07), yt], [0, yt + (box ? 0.005 : 0.018)]] };
  });
  return { p, L, half, H, belt, hood, ws, re, ce, box, sedan, coupe, axles, wr, rA, oben, unten, breit, dach, ringe, kab, beltEnd, grob };
}

/** Spalte je Feld des Unterbaus (Querschnitt-Punkt j bis j + 1). */
const UNTERBAU = ['lippe', 'lippe', 'lackTief', 'lackTief', 'lack', 'lack', 'lack', 'lack', 'lack'];
/** Fernform: Punkte je Querschnitt (von den zehn der Nahform) und die Spalte je Feld dazwischen. */
const GROB_PUNKTE = [0, 1, 2, 4, 6, 7, 9];
const GROB_UNTERBAU = ['rad', 'lippe', 'lackTief', 'lack', 'lack', 'lack'];
/** Kennzeichen der Fernform als Feld nach hinten (Mitte auf Höhe y in der Ebene zz), links das blaue Feld. */
function schild(n, y, zz) {
  const xF = -0.26 + 0.52 * SCHILD_FELD_ANTEIL;
  const q = (x0, x1, teil) => n.quad([x0, y - 0.056, zz], [x1, y - 0.056, zz], [x1, y + 0.056, zz], [x0, y + 0.056, zz], teil, [0, 0, 1], 1);
  q(-0.26, xF, 'schildFeld');
  q(xF, 0.26, 'schild');
}

/** Höhe der Mitte des Kennzeichens (Kastenwagen tief am Stoßfänger, sonst zwischen Leuchtenband und Stoßfänger). */
function plateY(b) {
  const h = b.ringe[b.ringe.length - 1].pts;
  return b.box ? 0.55 : (h[4][1] + h[5][1]) / 2 + 0.02;
}

/** Das ganze Auto als Netz (Mitte im Ursprung, Bug bei −z wie models/vehicles.js carGeometry). */
function autoNetz(b) {
  const { L, box, sedan, ringe, kab, hood, ws, re, axles, wr, p } = b;
  const z = (u) => u - L / 2;
  const n = new Netz();
  const grob = b.grob;
  // Unterboden und Radhaus dunkel, Schweller und Stoßfänger fast schwarz, Kontakt-AO über dem Schweller
  // Glättgruppen (Michaels Runde 2: knackige Flächen statt Schlieren): Unterboden, Schweller, Flanke, Schulter, Haube
  // und Deckel; an den Grenzen eine harte Kante, innerhalb weich.
  // Fernform: sieben der zehn Punkte je Querschnitt (ohne die Kante des Kontakt-AO, die Mitte der Flanke und die Mitte
  // der Haube); Spalten und Gruppen wie bei den Feldern, die sie zusammenfassen
  const ringeG = grob ? ringe.map((r) => ({ ...r, pts: GROB_PUNKTE.map((j) => r.pts[j]) })) : ringe;
  // Polizei: blaues Band über die Flanke (vom Kontakt-AO bis zur Schulter), darüber der Neonstreifen auf der Schulter
  const pol = b.polizei ? (j, t) => (j === 4 || j === 5 ? 'polizeiBlau' : j === 6 ? 'polizeiGelb' : t) : (j, t) => t;
  if (grob) loft(n, ringeG, (i, j) => pol(GROB_PUNKTE[j] === 4 ? 4 : GROB_PUNKTE[j] === 6 ? 6 : -1, GROB_UNTERBAU[j]), z, (j) => [1, 2, 3, 3, 4, 5][j]);
  else loft(n, ringe, (i, j) => pol(j, j < 2 ? 'rad' : UNTERBAU[j]), z, (j) => [1, 1, 2, 2, 3, 3, 4, 5, 5][j]);
  // Kabine
  const uB = (ws + re) / 2;
  loft(n, kab, (i, j) => {
    const u0 = kab[i].u;
    const u1 = kab[i + 1].u;
    const um = (u0 + u1) / 2;
    if (j === 0) return 'lack';
    if (j === 3) return 'lack';
    if (j === 4) {
      if (um < hood) return 'lack';
      if (um < ws) return 'glas';
      if (!box && um > re) return 'glas';
      return 'lack';
    }
    // Seitenscheiben (unten Glas, oben der Himmelsreflex), B-Säule dunkel, hinten Säule in Wagenfarbe
    if (box) {
      if (um > ws + 0.6) return 'lack';
      if (um > ws + 0.5) return 'rahmen';
    } else {
      if (!sedan && p.rear === 'wagon' ? um > re + 0.02 : um > re - 0.04) return 'lack';
      if (!b.coupe && Math.abs(um - uB) < 0.081) return 'rahmen';
    }
    if (um < b.hood) return 'lack';
    return j === 1 ? 'glas' : 'glasHell';
  }, z, (j) => [6, 6, 6, 7, 8][j]);
  n.beide(() => {
    // Heck der Kabine (Kasten: die ganze Rückwand mit zwei Scheiben; sonst das Stück über dem Deckel)
    // (das unterste Band taucht in den Deckel ein; beim Kasten läge es in der Ebene der Rückwand des Unterbaus, siehe unten)
    const letzte = kab[kab.length - 1];
    stirn(n, letzte, z(letzte.u), 1, (j) => (j === 0 && (box || grob) ? null : 'lack'));
    // (vorn die Kante der Kabine über der Haube: offen sah man dort als helle Linie unter der Scheibe durch den Wagen)
    if (!grob) stirn(n, kab[0], z(kab[0].u), -1, () => 'lack');
    if (box) {
      feld(n, 0.08, b.breit(L) - 0.25, b.belt + 0.15, b.H - 0.35, z(L) + 0.004, 1, 'glas', 1);
      // (zwischen dem Unterbau, der zur Mitte hin steigt, und dem untersten Band der Rückwand ein Keil: Dort sah man als
      // helle Linie durch den Wagen. In der Fernform ist er auf 200 m schmaler als ein Bildpunkt)
      if (!grob) {
        const [, , , , , , , [x7, y7], [x8, y8], [x9, y9]] = ringe[ringe.length - 1].pts;
        const [xk, yk] = letzte.pts[1];
        const xm = x8 + ((x9 - x8) * (yk - y8)) / (y9 - y8);
        for (const s of [1, -1]) n.quad([s * x7, y7, z(L)], [s * x8, y8, z(L)], [s * xm, yk, z(L)], [s * xk, yk, z(L)], 'lack', [0, 0, 1]);
      }
    }
    // Front und Heck des Unterbaus: Bänder (Stoßfänger, Lufteinlass, Leuchtenband)
    if (grob) {
      stirn(n, ringeG[0], z(0), -1, (j) => (j < 1 ? 'rad' : j < 3 ? 'lippe' : 'lack'));
      stirn(n, ringeG[ringeG.length - 1], z(L), 1, (j) => (j < 1 ? 'rad' : j < 3 ? 'lippe' : 'lack'));
    } else {
      stirn(n, ringe[0], z(0), -1, (j) => (j < 2 ? 'rad' : j === 2 ? 'lippe' : j === 3 ? 'einlass' : 'lack'));
      stirn(n, ringe[ringe.length - 1], z(L), 1, (j) => (j < 4 ? (j < 2 ? 'rad' : 'lippe') : 'lack'));
    }
    const f = ringe[0].pts;
    const wF = f[5][0];
    // Scheinwerfer oben an der Front unter der Haubenkante (dunkler Rahmen, darin die helle Linse), dazwischen der Grill
    const yL1 = f[6][1] - 0.015;
    const yL0 = Math.max(f[4][1] + 0.02, yL1 - 0.13);
    feld(n, wF * 0.42, wF * 0.92, yL0, yL1, z(0) - 0.003, -1, 'rahmen', 1);
    feld(n, wF * 0.48, wF * 0.87, yL0 + 0.022, yL1 - 0.022, z(0) - 0.005, -1, 'linse', 2);
    feld(n, 0, wF * 0.36, yL0 + 0.01, yL1 - 0.03, z(0) - 0.003, -1, 'einlass', 1);
    // Rückleuchten (leuchten, Bremslicht über die Zeile der Palette)
    const h = ringe[ringe.length - 1].pts;
    const wH = h[5][0];
    if (box) {
      feld(n, wH - 0.2, wH - 0.05, 0.5, 0.98, z(L) + 0.004, 1, 'licht', 1);
    } else {
      const yT0 = h[5][1] - 0.02;
      const yT1 = Math.min(h[7][1] - 0.015, yT0 + 0.12);
      feld(n, wH * 0.5, wH * 0.93, yT0, yT1, z(L) + 0.004, 1, 'licht', 1);
    }
    // Fernform: das Kennzeichen als Feld (nah ist es ein eigenes Netz mit der Schrift), links das blaue Feld
    if (grob) schild(n, plateY(b), z(L) + 0.006);
  });
  // Außenspiegel: Gehäuse in Wagenfarbe auf dunklem Fuß an der Scheibenkante
  // (Fernform: nur das Gehäuse, ohne Fuß)
  const uS = hood + 0.16;
  const wS = b.breit(uS);
  const yS = b.oben(uS) + 0.09;
  quader(n, [wS + 0.07, yS, z(uS)], [0.075, 0.045, 0.03], 'lack');
  if (!grob) quader(n, [wS - 0.01, yS - 0.04, z(uS) + 0.005], [0.03, 0.02, 0.022], 'rahmen');
  n.beide(() => {
    // Wohnmobil: Alkoven über dem Fahrerhaus (ein Kasten in Wagenfarbe, unten ein dunkles Fensterband nach vorn)
    if (p.alkoven) {
      const a0 = 0.5;
      const a1 = p.cargo + 0.2;
      const hw = b.half + 0.01;
      // (fern aufgesetzt: Auf 1.300 m schien sonst die Kabine darin durch seine Seiten; nur nicht seine Rückseite, die
      // im Aufbau steckt: aufgesetzt schiene sie durch dessen Wand)
      quader(n, [0, b.H - 0.34, z((a0 + a1) / 2)], [hw, 0.34, (a1 - a0) / 2], 'lack', grob ? 1 : 0, 0);
      feld(n, 0.15, hw - 0.25, b.H - 0.5, b.H - 0.3, z(a0) - 0.003, -1, 'glas', grob ? 2 : 1);
    }
  });
  // Räder (sitzen im Radlauf: die Lauffläche bleibt unter der Kante, siehe bauplan)
  for (const a of axles) (grob ? radGrob : rad)(n, 1, b.half - 0.13, wr, z(a));
  n.spiegeln();
  return n.fertig();
}

const cache = new Map();
/**
 * Netz eines Pkw-Typs (p aus CAR_TYPES) samt Kennzeichen und Blinkern: { geo, plate, blinkL, blinkR, bauplan }.
 * Einmal gebaut, von allen Wagen geteilt.
 */
export function pkwNetz(key, p, { polizei = false } = {}) {
  if (cache.has(key)) return cache.get(key);
  const b = { ...bauplan(p), polizei };
  const geo = autoNetz(b);
  const { L } = b;
  const h = b.ringe[b.ringe.length - 1].pts;
  const f = b.ringe[0].pts;
  const plate = new THREE.PlaneGeometry(0.52, 0.112);
  plate.translate(0, plateY(b), L / 2 + 0.012);
  const blink = (s) => {
    const n = new Netz();
    const wF = f[5][0];
    const wH = h[5][0];
    // vorn unter dem Scheinwerfer, innen auf der flachen Front (Runde 2: am Stoßfänger stand er seitlich über die Ecke)
    const yL1 = f[6][1] - 0.015;
    const yL0 = Math.max(f[4][1] + 0.02, yL1 - 0.13);
    quader(n, [s * wF * 0.66, yL0 - 0.028, -L / 2 - 0.004], [0.075, 0.012, 0.004], 'blinker');
    const yB = b.box ? 1.04 : h[5][1] - 0.045;
    quader(n, [s * (b.box ? wH - 0.125 : wH * 0.72), yB, L / 2 + 0.006], [0.07, 0.02, 0.004], 'blinker');
    const g = n.fertig();
    g.deleteAttribute('uv');
    g.deleteAttribute('lage');
    return g;
  };
  const out = { geo, plate, blinkL: blink(-1), blinkR: blink(1), bauplan: b, fern: autoNetz({ ...bauplan(p, true), polizei }) };
  cache.set(key, out);
  return out;
}

/**
 * Zugmaschine des Sattelzugs im neuen Bauplan (Maße wie models/vehicles.js truckGeometry, TRUCK_L = 16,5, Bug bei −z):
 * Fahrerhaus als Loft mit gerundeten Frontkanten, Frontscheibe, Seitenfenster, Grill, Scheinwerfer, Sonnenblende,
 * dazu Rahmen, Tanks, Seitenschutz, Auflieger-Rahmen, Unterfahrschutz, Rückleuchten, Räder und das Fahrgestell
 * darunter (lkwFahrgestell) in einem Netz. Die Plane (Firmenschrift) und das Kennzeichen bleiben eigene Netze wie
 * bisher.
 */
export function lkwNetz(L, raeder) {
  if (cache.has('lkw')) return cache.get('lkw');
  const out = { geo: lkwBau(L, raeder, false), fern: lkwBau(L, raeder, true) };
  cache.set('lkw', out);
  return out;
}

/** Mitte eines Rads des Sattelzugs quer (Breite wdt): seine Außenseite liegt 2 cm innerhalb der Flanke bei 1,25 m. */
const lkwRadMitte = (wdt) => 1.25 - wdt / 2 - 0.02;

/**
 * Fahrgestell des Sattelzugs (der Eigentümer nach der Testfahrt, 17.12.2026: „Beim LKW gibt es nur Reifen, aber kein
 * Fahrgestell“ – die Räder standen frei unter dem Rahmen, der Unterfahrschutz hing in der Luft, und zwischen den Rädern
 * sah man unter dem Wagen durch). Maße in Metern; u längs ab dem Bug.
 * - achse: halbe Kante des Achsrohrs von Rad zu Rad, an der Zugmaschine wie am Auflieger (Auflieger-Achsen sind
 *   Vierkantrohre); jede endet einen Zentimeter im Reifen.
 * - traeger: die beiden Längsträger des Aufliegers unter dem Rahmen bis ans Heck – Mitte x und halbe Breite b quer,
 *   Unterkante y0, Oberkante y1 (dort liegt der Rahmen auf), von u0 bis u1.
 * - bock: an jeder Achse des Aufliegers ein Achsbock unter dem Träger (Lenker und Luftfeder als ein Block, die Achse
 *   läuft hindurch) – halbe Breite, Unterkante, so weit vor und hinter der Achse.
 * - halter: die beiden Halter, an denen der Unterfahrschutz am Rahmen hängt – halbe Breite, Unterkante (die Oberkante
 *   des Unterfahrschutzes), von u0 bis u1.
 * - stuetze: die Stützfüße hinter der Zugmaschine, außen am Träger – Mitte quer, halbe Kante, Unterkante, Lage längs;
 *   darunter die Fußplatte (halbe Kante platte, Dicke dick).
 * - kasten: der Palettenkasten zwischen Stützen und Achsen – halbe Breite (er bleibt hinter dem Seitenschutz),
 *   Unterkante, von u0 bis u1.
 */
const FAHRGESTELL = {
  achse: 0.07,
  traeger: { x: 0.55, b: 0.07, y0: 0.6, y1: 0.97, u0: 6.35, u1: 16.4 },
  bock: { b: 0.06, y0: 0.4, vor: 0.45, hinter: 0.3 },
  halter: { b: 0.05, y0: 0.675, u0: 16.4, u1: 16.5 },
  stuetze: { x: 0.68, b: 0.06, y0: 0.34, u: 6.6, platte: 0.11, dick: 0.06 },
  kasten: { b: 1.1, y0: 0.45, u0: 8.3, u1: 10.9 },
};

/**
 * Das Fahrgestell (FAHRGESTELL) ins Netz n: raeder [[u, Radius, Breite], …] wie in lkwBau, z(u) die Lage längs. Was
 * quer durchgeht, entsteht für beide Seiten in einem, der Rest rechts (lkwBau spiegelt). Seiten, die an einem anderen
 * Teil anliegen, fehlen (quader, ohne).
 * grob: Fernform – ohne Achsböcke und Fußplatten. Gemessen (tools/fernverkehr-test.mjs, Fernform gegen Nahform auf
 * 200 m): Ohne sie bleibt das Bild, wie es ist (größtes Feld 19,0 von 255 wie vor dem Fahrgestell); ohne die Halter
 * des Unterfahrschutzes wären es 55, ohne die Stützen 42, ohne Träger, Kasten oder Achsen 61 bis 79.
 */
function lkwFahrgestell(n, raeder, z, grob) {
  const F = FAHRGESTELL;
  const T = F.traeger;
  const mitte = (a, b) => (a + b) / 2;
  const halb = (a, b) => (b - a) / 2;
  n.beide(() => {
    // (bis einen Zentimeter hinter die Innenseite des Reifens: Dort ist sein Ende verdeckt, die Stirnseiten fehlen)
    for (const [u, r, wdt] of raeder) quader(n, [0, r, z(u)], [lkwRadMitte(wdt) - wdt / 2 + 0.01, F.achse, F.achse], 'rahmen', 0, 0, 'x+x-');
    const K = F.kasten;
    quader(n, [0, mitte(K.y0, T.y1), z(mitte(K.u0, K.u1))], [K.b, halb(K.y0, T.y1), halb(K.u0, K.u1)], 'lippe', 0, 0, 'y+');
  });
  quader(n, [T.x, mitte(T.y0, T.y1), z(mitte(T.u0, T.u1))], [T.b, halb(T.y0, T.y1), halb(T.u0, T.u1)], 'rahmen', 0, 0, 'y+');
  const H = F.halter;
  quader(n, [T.x, mitte(H.y0, T.y1), z(mitte(H.u0, H.u1))], [H.b, halb(H.y0, T.y1), halb(H.u0, H.u1)], 'felge', 0, 0, 'y+y-');
  const S = F.stuetze;
  quader(n, [S.x, mitte(S.y0, T.y1), z(S.u)], [S.b, halb(S.y0, T.y1), S.b], 'felge', 0, 0, 'y+');
  if (grob) return;
  quader(n, [S.x, S.y0 - S.dick / 2, z(S.u)], [S.platte, S.dick / 2, S.platte], 'felge');
  const B = F.bock;
  // (die Achsen des Aufliegers: alle hinter dem Anfang seiner Träger)
  for (const [u] of raeder) {
    if (u > T.u0) quader(n, [T.x, mitte(B.y0, T.y0), z(u + (B.hinter - B.vor) / 2)], [B.b, halb(B.y0, T.y0), (B.vor + B.hinter) / 2], 'rahmen', 0, 0, 'y+');
  }
}

/** Die Zugmaschine als Netz; grob: Fernform (weniger Querschnitte, Achteck-Räder, ohne Kleinteile). */
function lkwBau(L, raeder, grob) {
  const z = (u) => u - L / 2;
  const n = new Netz();
  const breite = linie([[0, 1.08], [0.06, 1.17], [0.2, 1.22], [0.4, 1.25]]);
  const dach = linie([[0, 3.45], [0.06, 3.6], [0.2, 3.7], [0.8, 3.76], [2.3, 3.78]]);
  const yb = 1.12;
  const yG = 2.25;
  const yF = 3.22;
  const ring = (u) => {
    const w = breite(u);
    const yt = dach(u);
    return { u, pts: [[0, yb], [w - 0.06, yb], [w, yb + 0.08], [w, yG], [w - 0.02, yF], [w - 0.1, yt - 0.12], [w - 0.3, yt], [0, yt + 0.02]] };
  };
  const ringe = (grob ? [0, 0.2, 0.3, 1.3, 2.3] : [0, 0.06, 0.2, 0.3, 0.4, 1.3, 2.3]).map(ring);
  loft(n, ringe, (i, j) => {
    const um = (ringe[i].u + ringe[i + 1].u) / 2;
    if (j < 2) return 'lippe';
    if (j === 3 && um > 0.3 && um < 1.3) return 'glas';
    return 'lack';
  }, z);
  n.beide(() => {
    const f = ringe[0];
    stirn(n, f, z(0), -1, (j) => (j < 2 ? 'lippe' : 'lack'));
    stirn(n, ringe[ringe.length - 1], z(2.3), 1, () => 'rahmen');
    const w0 = breite(0);
    feld(n, 0, w0 - 0.1, yG + 0.05, yF - 0.02, z(0) - 0.004, -1, 'glas', 1);
    feld(n, 0, w0 - 0.14, yF - 0.3, yF - 0.06, z(0) - 0.006, -1, 'glasHell', 2);
    feld(n, 0, 0.78, 1.42, 2.08, z(0) - 0.004, -1, 'einlass', 1);
    feld(n, 0.7, 1.03, 1.17, 1.4, z(0) - 0.004, -1, 'rahmen', 1);
    feld(n, 0.74, 0.99, 1.2, 1.37, z(0) - 0.006, -1, 'linse', 2);
    quader(n, [0, 3.38, z(0) - 0.1], [0.86, 0.05, 0.13], 'rahmen');
    quader(n, [0, 0.86, z(0.1)], [1.18, 0.25, 0.14], 'lippe');
    quader(n, [0, 0.78, z(3.25)], [0.5, 0.22, 2.7], 'lippe');
    quader(n, [0, 1.12, z(9.7)], [1.2, 0.15, 6.8], 'lippe');
    quader(n, [0, 0.6, z(16.45)], [1.2, 0.075, 0.06], 'felge');
    // (nah ist das Kennzeichen ein eigenes Netz mit der Schrift, wie bisher am Auflieger-Rahmen)
    if (grob) schild(n, 1.12, z(16.5) + 0.03);
  });
  // je Seite (rechts gebaut, gespiegelt): Trittstufe, Spiegel, Tank, Kotflügel, Seitenschutz, Rückleuchte
  // (Fernform: ohne Spiegelhalter; die Trittstufe bleibt, ohne sie fehlte vorn unten ein dunkler Block)
  quader(n, [1.1, 0.85, z(0.45)], [0.12, 0.22, 0.28], 'rahmen');
  quader(n, [1.4, 2.6, z(0.55)], [0.045, 0.28, 0.04], 'rahmen');
  if (!grob) quader(n, [1.3, 2.6, z(0.55)], [0.06, 0.02, 0.02], 'rahmen');
  quader(n, [0.95, 0.75, z(3.2)], [0.28, 0.28, 0.6], 'felge');
  quader(n, [0.95, 1.1, z(4.9)], [0.3, 0.03, 0.62], 'lippe');
  // (Seitenschutz fern aufgesetzt: Er steht nur 4,5 cm vor dem Rahmen)
  quader(n, [1.22, 0.95, z(9.12)], [0.025, 0.2, 3.55], 'felge', grob ? 1 : 0);
  quader(n, [0.95, 1.05, z(L) + 0.02], [0.2, 0.07, 0.025], 'licht', 1);
  for (const [u, r, wdt] of raeder) (grob ? radGrob : rad)(n, 1, lkwRadMitte(wdt), r, z(u), wdt / 2);
  lkwFahrgestell(n, raeder, z, grob);
  n.spiegeln();
  return n.fertig();
}

/** Zahlen eines Netzes für Prüfstände und Berichte: Dreiecke und Ecken. */
export const netzZahlen = (g) => ({ dreiecke: (g.index ? g.index.count : g.attributes.position.count) / 3, ecken: g.attributes.position.count });

/**
 * Geparktes Auto für den Stadtbaukasten (world/kit/street.js): dieselbe Form, Farben als Ecken-Farben (Lack weiß, die
 * Instanzfarbe färbt ihn), Lichter aus (Rückleuchten dunkelrot, Scheinwerfer grau, LAMP_OFF). Liefert drei Netze ohne
 * Index: lack (für den Eimer mit Instanzfarbe, in der Fläche als Lack vermerkt), glas (glänzend, als Glas vermerkt) und
 * rest. grob = true liefert die Fernform (Baukasten-Fassung lod 1).
 */
export function parkNetze(p, lampen, grob = false) {
  const geo = autoNetz(bauplan(p, grob));
  const uv = geo.attributes.uv;
  const farbe = new Map();
  const spalte = (i) => Math.round(uv.getX(i) * 32 - 0.5);
  const namen = Object.fromEntries(Object.entries(TEIL).map(([k, v]) => [v, k]));
  const zu = { licht: lampen.tail, linse: lampen.head };
  const teile = { lack: [], glas: [], rest: [] };
  const I = geo.index.array;
  const P = geo.attributes.position.array;
  const N = geo.attributes.normal.array;
  for (let t = 0; t < I.length; t += 3) {
    const name = namen[spalte(I[t])];
    const ziel = name === 'lack' || name === 'lackTief' ? teile.lack : name === 'glas' || name === 'glasHell' ? teile.glas : teile.rest;
    let c = farbe.get(name);
    if (!c) {
      if (zu[name] !== undefined) c = new THREE.Color(zu[name]).toArray();
      else c = name === 'lack' ? [1, 1, 1] : teilFarbe(name);
      farbe.set(name, c);
    }
    for (let k = 0; k < 3; k++) {
      const i = I[t + k];
      ziel.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], ...c]);
    }
  }
  const bau = (liste) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(liste.flatMap((e) => e.slice(0, 3)), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(liste.flatMap((e) => e.slice(3, 6)), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(liste.flatMap((e) => e.slice(6, 9)), 3));
    return g;
  };
  const lack = bau(teile.lack);
  lack.userData.form = LACK;
  const glas = bau(teile.glas);
  glas.userData.glas = true;
  return { lack, glas, rest: bau(teile.rest) };
}

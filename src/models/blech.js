// Blech: der Baukasten für die Netze der Fahrzeuge (models/karosserie.js, models/kastenwagen.js, models/sattelzug.js).
//
// Ein Fahrzeug ist ein einziges Netz mit dem Material der Palette (models/fernform.js). Jede Fläche trägt
// - eine Spalte der Palette (teil),
// - eine Lage (fernform.js LAGE_STUFEN: 0 Grund, 1, 2 … aufgesetzt und in der Tiefe zum Auge gerückt),
// - ob sie zur Hülle gehört (huelle): Nur die Hülle wirft Schatten, die Kleinteile darauf sieht man dort nicht.
// Eine Ecke ist [x, y, z] oder [x, y, z, nx, ny, nz]. Mit eigener Normale (aus der Fläche gerechnet, Klasse Flaeche)
// wirkt auch ein grobes Netz rund und spiegelt den Himmel ohne Facetten; ohne sie rechnet fertig() die Normalen aus den
// Dreiecken.
// Geteilte Ecken (der Eigentümer, 12.12.2026): fertig() schweißt alle Ecken mit gleichem Ort, gleicher Spalte und
// gleicher Normale zu einer. Getrennt bleibt eine Ecke nur, wo die Farbe wechselt oder eine Kante hart bleiben soll.
import * as THREE from 'three';
import { TEIL, paletteUv } from './fernform.js';
import { lerp } from '../util.js';

/** Flächen, die schärfer als so viele Grad abknicken, behalten eine harte Kante (eigene Ecken je Seite). */
const KANTE = 40;
const COS_KANTE = Math.cos((KANTE * Math.PI) / 180);

/** Stückweise linear durch [[u, y], …] (u aufsteigend), außerhalb festgehalten. */
export function linie(pts) {
  return (u) => {
    if (u <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (u <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (u - pts[i - 1][0]) / Math.max(1e-6, pts[i][0] - pts[i - 1][0]));
    }
    return pts[pts.length - 1][1];
  };
}

/**
 * Weiche Linie durch [[u, y], …] (u aufsteigend), außerhalb festgehalten: kubisch, ohne über die Punkte
 * hinauszuschwingen (Steigungen nach Fritsch und Carlson). Dächer, Gürtellinien und Hauben sind damit ohne Knick.
 */
export function kurve(pts) {
  const n = pts.length;
  if (n < 3) return linie(pts);
  const h = [];
  const d = [];
  for (let i = 0; i < n - 1; i++) {
    h.push(pts[i + 1][0] - pts[i][0]);
    d.push((pts[i + 1][1] - pts[i][1]) / h[i]);
  }
  const m = pts.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    if (d[i - 1] * d[i] <= 0) return 0;
    const [w1, w2] = [2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]];
    return (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  });
  return (u) => {
    if (u <= pts[0][0]) return pts[0][1];
    if (u >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (u > pts[i + 1][0]) i++;
    const t = (u - pts[i][0]) / h[i];
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

/** Einheitsvektor. */
export function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
export const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const punkt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Eine gekrümmte Fläche: f(a, b) → [x, y, z], aussen: grob nach außen zeigende Richtung (Vektor oder Funktion von a, b).
 * ecke(a, b, ueber) liefert den Punkt samt Normale (aus den beiden Ableitungen), um ueber Meter davor.
 */
export class Flaeche {
  constructor(f, aussen, da = 0.02, db = 0.03) {
    this.f = f;
    this.aussen = typeof aussen === 'function' ? aussen : () => aussen;
    this.da = da;
    this.db = db;
  }

  normale(a, b) {
    const { f, da, db } = this;
    const n = norm(kreuz(minus(f(a + da, b), f(a - da, b)), minus(f(a, b + db), f(a, b - db))));
    return punkt3(n, this.aussen(a, b)) < 0 ? [-n[0], -n[1], -n[2]] : n;
  }

  ecke(a, b, ueber = 0) {
    const p = this.f(a, b);
    const n = this.normale(a, b);
    return [p[0] + n[0] * ueber, p[1] + n[1] * ueber, p[2] + n[2] * ueber, n[0], n[1], n[2]];
  }
}

// Rechnen mit Zahlen statt mit Objekten: Ein Wagen hat 5.000 Dreiecke, alle entstehen beim Laden
/** x, y, z ab der Stelle i in das Feld a schreiben. */
function setze(a, i, x, y, z) {
  a[i] = x;
  a[i + 1] = y;
  a[i + 2] = z;
}
/** Den Vektor ab der Stelle i im Feld a auf die Länge 1 bringen. */
function einheit(a, i) {
  const l = Math.sqrt(a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2]) || 1;
  setze(a, i, a[i] / l, a[i + 1] / l, a[i + 2] / l);
}
/** Zum Vektor n die drei Zahlen ab der Stelle i im Feld a zählen. */
function dazu(n, a, i) {
  n[0] += a[i];
  n[1] += a[i + 1];
  n[2] += a[i + 2];
}
/**
 * Ein Ort auf 0,1 mm als eine Zahl (x bis ±3,2 m, y −3,2 bis 9,9 m, z bis ±13,1 m); Ecken eines Rads (achse) liegen für
 * sich, auch wo sie eine andere berühren.
 */
function ortsZahl(q, achse) {
  const [x, y, z] = [Math.round(q[0] * 1e4) + 32768, Math.round(q[1] * 1e4) + 32768, Math.round(q[2] * 1e4) + 131072];
  if (x < 0 || x > 65535 || y < 0 || y > 131071 || z < 0 || z > 262143) throw new Error(`blech.js: Ecke außerhalb des Wagens (${q.slice(0, 3).map((v) => v.toFixed(2)).join(', ')})`);
  return ((x * 131072 + y) * 262144 + z) * 2 + (achse ? 1 : 0);
}

/** Dreiecke mit Spalte, Lage und Hülle je Fläche; fertig() schweißt die Ecken und rechnet die fehlenden Normalen. */
export class Netz {
  constructor() {
    this.f = [];
    this.fest = false;
    // Glättgruppe der nächsten Flächen ohne eigene Normalen: Ecken teilen ihre Normale nur innerhalb einer Gruppe
    this.glatt = 0;
    // die nächsten Flächen gehören zur Hülle (werfen Schatten)
    this.huelle = true;
    // Schatten der nächsten Flächen (0 … 1), zusätzlich zu dem, den fertig() aus der Lage am Wagen rechnet
    this.dunkel = 0;
    // Achse des Rads, zu dem die nächsten Flächen gehören: [z, Höhe] (fernform.js dreht es); null: kein Rad
    this.achse = null;
  }

  /**
   * Dreieck a, b, c. aussen: grob nach außen zeigende Richtung, danach wird die Drehung gewählt; ohne sie zeigen die
   * eigenen Normalen der Ecken nach außen.
   */
  tri(a, b, c, teil, aussen, lage = 0) {
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (Math.sqrt(nx * nx + ny * ny + nz * nz) < 1e-9) return;
    const r = aussen ?? [a[3] + b[3] + c[3], a[4] + b[4] + c[4], a[5] + b[5] + c[5]];
    if (nx * r[0] + ny * r[1] + nz * r[2] < 0) [b, c] = [c, b];
    this.f.push({ p: [a, b, c], teil: TEIL[teil], lage, fest: this.fest, glatt: this.glatt, huelle: this.huelle, dunkel: this.dunkel, achse: this.achse });
  }

  quad(a, b, c, d, teil, aussen, lage = 0) {
    this.tri(a, b, c, teil, aussen, lage);
    this.tri(a, c, d, teil, aussen, lage);
  }

  /** fn baut schon beide Seiten (Front, Heck, Mitte): spiegeln lässt diese Flächen aus. */
  beide(fn) {
    const alt = this.fest;
    this.fest = true;
    fn();
    this.fest = alt;
  }

  /** fn baut Kleinteile auf der Hülle: Sie werfen keinen Schatten. */
  klein(fn) {
    const alt = this.huelle;
    this.huelle = false;
    fn();
    this.huelle = alt;
  }

  /** fn baut Flächen, die um d (0 … 1) dunkler sind: Fugen, Mulden, das Innere des Radhauses. */
  schatten(d, fn) {
    const alt = this.dunkel;
    this.dunkel = d;
    fn();
    this.dunkel = alt;
  }

  /** fn baut längs statt quer: Was darin x ist, wird z und umgekehrt (für Körper, die längs am Wagen liegen: Tanks). */
  laengs(fn) {
    const von = this.f.length;
    fn();
    const um = (q) => (q.length > 3 ? [q[2], q[1], q[0], q[5], q[4], q[3]] : [q[2], q[1], q[0]]);
    for (const fl of this.f.slice(von)) {
      const [a, b, c] = fl.p;
      fl.p = [um(a), um(c), um(b)];
    }
  }

  /** fn baut Flächen eines Rads mit der Achse bei z in der Höhe y: Sie drehen sich mit der Fahrt (fernform.js). */
  rollt(z, y, fn) {
    const alt = this.achse;
    this.achse = [z, y];
    fn();
    this.achse = alt;
  }

  /** Gitter aus Reihen gleich vieler Ecken P[i][j]; teil: Spalte oder Funktion (i, j) (null: kein Feld). */
  gitter(P, teil, lage = 0, aussen = null) {
    for (let i = 0; i < P.length - 1; i++) {
      for (let j = 0; j < P[i].length - 1; j++) {
        const t = typeof teil === 'function' ? teil(i, j) : teil;
        if (t) this.quad(P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1], t, aussen, lage);
      }
    }
  }

  /** Fächer um die Mitte m durch die Ecken R (geschlossen: der letzte Punkt schließt an den ersten an). */
  faecher(m, R, teil, lage = 0, aussen = null, geschlossen = true) {
    for (let i = 0; i < R.length - (geschlossen ? 0 : 1); i++) this.tri(m, R[i], R[(i + 1) % R.length], teil, aussen, lage);
  }

  /** Dasselbe gespiegelt (x → −x) noch einmal: rechte Hälfte gebaut, linke dazu. */
  spiegeln() {
    const n = this.f.length;
    const m = (q) => (q.length > 3 ? [-q[0], q[1], q[2], -q[3], q[4], q[5]] : [-q[0], q[1], q[2]]);
    for (let i = 0; i < n; i++) {
      const fl = this.f[i];
      if (fl.fest || fl.p.every((q) => Math.abs(q[0]) < 1e-6)) continue;
      const [a, b, c] = fl.p;
      this.f.push({ ...fl, p: [m(a), m(c), m(b)] });
    }
  }

  /**
   * Indizierte Geometrie: position, normal, uv (Spalte der Palette), lage (x: Lage in der Tiefe, y: Schatten 0 … 1,
   * z und w: Achse des Rads, zu dem die Ecke gehört, w = 0: keins).
   * Zuerst die Flächen der Hülle, danach die Kleinteile (userData.huelle: so viele Einträge des Index gehören zur Hülle).
   * schatten(x, y, z, nx, ny, nz, teil): wie dunkel eine Ecke nach ihrer Lage am Wagen ist (Nähe zum Boden).
   */
  fertig(schatten = () => 0) {
    const F = [...this.f.filter((f) => f.huelle), ...this.f.filter((f) => !f.huelle)];
    // Normale jeder Fläche: roh mit der doppelten Fläche als Länge (gewichtet die Mittelung), und als Einheitsvektor
    const roh = new Float64Array(F.length * 3);
    const einh = new Float64Array(F.length * 3);
    F.forEach(({ p: [a, b, c] }, i) => {
      const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      setze(roh, i * 3, uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      setze(einh, i * 3, roh[i * 3], roh[i * 3 + 1], roh[i * 3 + 2]);
      einheit(einh, i * 3);
    });
    // je Ort (auf 0,1 mm) alle Ecken, die dort liegen, als Kette: erste, letzte, naechste (Ecke = Fläche · 3 + Platz)
    const orte = new Map();
    const erste = [];
    const letzte = [];
    const naechste = new Int32Array(F.length * 3).fill(-1);
    F.forEach((fa, fi) => {
      for (let k = 0; k < 3; k++) {
        const s = ortsZahl(fa.p[k], fa.achse);
        const o = orte.get(s);
        const e = fi * 3 + k;
        if (o === undefined) {
          orte.set(s, erste.length);
          erste.push(e);
          letzte.push(e);
        } else {
          naechste[letzte[o]] = e;
          letzte[o] = e;
        }
      }
    });
    const index = new Array(F.length * 3);
    const P = [];
    const N = [];
    const UV = [];
    const L = [];
    const namen = Object.keys(TEIL);
    for (const start of erste) {
      const gruppen = [];
      // Ecken mit eigener Normale: eine Gruppe je Normale (auf 1° genau)
      const eigen = [];
      for (let e = start; e >= 0; e = naechste[e]) {
        const fi = Math.floor(e / 3);
        const { lage, glatt, dunkel, p } = F[fi];
        const q = p[e % 3];
        if (q.length > 3) {
          const [rx, ry, rz] = [Math.round(q[3] * 60), Math.round(q[4] * 60), Math.round(q[5] * 60)];
          let g = eigen.find((gr) => gr.rx === rx && gr.ry === ry && gr.rz === rz && gr.lage === lage && gr.dunkel === dunkel);
          if (!g) eigen.push((g = { lage, dunkel, rx, ry, rz, n: [0, 0, 0], glieder: [] }));
          dazu(g.n, q, 3);
          g.glieder.push(e);
          continue;
        }
        const i = fi * 3;
        let g = gruppen.find((gr) => gr.lage === lage && gr.dunkel === dunkel && gr.glatt === glatt && einh[gr.i] * einh[i] + einh[gr.i + 1] * einh[i + 1] + einh[gr.i + 2] * einh[i + 2] > COS_KANTE);
        if (!g) gruppen.push((g = { lage, dunkel, glatt, i, n: [0, 0, 0], glieder: [] }));
        dazu(g.n, roh, i);
        g.glieder.push(e);
      }
      // Gruppen, deren gemittelte Normalen am Ende doch näher als KANTE beieinanderliegen, sind eine Fläche (die
      // Zuordnung gegen die erste Fläche einer Gruppe trennt sonst manche Ecke, die geteilt sein könnte)
      for (let i = 0; i < gruppen.length; i++) {
        for (let j = i + 1; j < gruppen.length; j++) {
          const a = gruppen[i];
          const c = gruppen[j];
          const dot = punkt3(norm(a.n), norm(c.n));
          // über eine Gruppengrenze nur, wo die Normalen ohnehin gleich sind (dann wäre die Kante keine)
          if (a.lage !== c.lage || a.dunkel !== c.dunkel || dot <= (a.glatt === c.glatt ? COS_KANTE : 0.9999)) continue;
          dazu(a.n, c.n, 0);
          a.glieder.push(...c.glieder);
          gruppen.splice(j, 1);
          j = i;
        }
      }
      for (const g of [...gruppen, ...eigen]) {
        const n = norm(g.n);
        // in der Gruppe je Spalte eine Ecke (gleiche Normale: der Farbwechsel knickt das Licht nicht)
        const je = [];
        for (const e of g.glieder) {
          const { teil, p, achse } = F[Math.floor(e / 3)];
          if (je[teil] === undefined) {
            je[teil] = P.length / 3;
            const q = p[e % 3];
            P.push(q[0], q[1], q[2]);
            N.push(n[0], n[1], n[2]);
            UV.push(...paletteUv(teil));
            // (der Schatten im Radhaus bleibt oben, während sich das Rad dreht: den rechnet der Shader)
            L.push(g.lage, Math.min(1, Math.max(0, g.dunkel, achse ? 0 : schatten(q[0], q[1], q[2], n[0], n[1], n[2], namen[teil]))), achse ? achse[0] : 0, achse ? achse[1] : 0);
          }
          index[e] = je[teil];
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setAttribute('lage', new THREE.Float32BufferAttribute(L, 4));
    geo.setIndex(index);
    geo.userData.huelle = 3 * F.filter((f) => f.huelle).length;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }

  /** Geometrie nur mit Ort und Normale, für ein eigenes Material (Blinker): s = 1 wie gebaut, −1 gespiegelt. */
  einzeln(s) {
    if (s < 0) {
      const m = this.f.length;
      this.spiegeln();
      this.f = this.f.slice(m);
    }
    const geo = this.fertig();
    geo.deleteAttribute('uv');
    geo.deleteAttribute('lage');
    return geo;
  }
}

// ---------------------------------------------------------------------------
// Auflagen: Teile, die auf dem Blech oder dem Glas liegen (Scheiben, Leuchten, Grill, Fugen)

/** So weit (m) darf die vierte Ecke eines Felds neben der Ebene der drei anderen liegen, damit es als eben gilt. */
const EBEN = 0.0012;

/** Ort und Normale an der Stelle (a, b) eines Stücks: aus den Ecken des Dreiecks darin, in dem sie liegt. */
function auf(E, a, b) {
  let i = 1;
  const [p] = E;
  if (E.length > 3) {
    const r = E[2];
    if ((r.a - p.a) * (b - p.b) - (r.b - p.b) * (a - p.a) > 0) i = 2;
  }
  const [q, r] = [E[i], E[i + 1]];
  const f = (q.a - p.a) * (r.b - p.b) - (r.a - p.a) * (q.b - p.b);
  const s1 = ((a - p.a) * (r.b - p.b) - (r.a - p.a) * (b - p.b)) / f;
  const s2 = ((q.a - p.a) * (b - p.b) - (a - p.a) * (q.b - p.b)) / f;
  return p.e.map((v, k) => v + s1 * (q.e[k] - v) + s2 * (r.e[k] - v));
}

/** Wie weit die Stelle (a, b) innerhalb des Stücks liegt (mal der Länge der Kante, die ihr am nächsten ist): 0 am Rand. */
const tiefe = (E, a, b) => Math.min(...E.map((p, k) => {
  const q = E[(k + 1) % E.length];
  return (q.a - p.a) * (b - p.b) - (q.b - p.b) * (a - p.a);
}));

/**
 * Wohin sich die Auflage t an der Stelle (a, b) hebt, je Meter Abstand; n: ihre Normale dort. An einem Knick zeigen die
 * Normalen der Stücke (umher) auseinander: Dort gilt für alle dieselbe Richtung dazwischen, sonst klafft die Auflage an
 * ihm auf, und das Blech blitzt als Strich durch den Grill.
 */
function hub(t, umher, a, b, n) {
  if (tiefe(t.E, a, b) > 1e-7) return n;
  const N = umher.filter(({ E, a0, a1, b0, b1 }) => a > a0 - 1e-6 && a < a1 + 1e-6 && b > b0 - 1e-6 && b < b1 + 1e-6 && tiefe(E, a, b) > -1e-7)
    .map(({ E }) => norm(auf(E, a, b).slice(3)));
  if (N.length < 2) return n;
  const d = norm(N.reduce((s, m) => [s[0] + m[0], s[1] + m[1], s[2] + m[2]]));
  const k = Math.max(0.7, Math.min(...N.map((m) => punkt3(m, d))));
  return [d[0] / k, d[1] / k, d[2] / k];
}

/**
 * Ein Stück Oberfläche aus Feldern, die ihre Koordinaten (a, b) auf der Fläche kennen. auflegen schneidet einen Umriss
 * an ihren Kanten zu und hebt ihn um ein paar Millimeter an: So folgt die Auflage dem Netz darunter genau, in jeder
 * Form, und nirgends schaut Blech durch eine Leuchte.
 */
export class Grund {
  constructor() {
    this.d = [];
  }

  /** Stück mit den Ecken E ({ a, b, e: [x, y, z, nx, ny, nz] }), drei oder vier: links herum in (a, b), konvex. */
  stueck(E) {
    let f = 0;
    for (let i = 1; i < E.length - 1; i++) f += (E[i].a - E[0].a) * (E[i + 1].b - E[0].b) - (E[i + 1].a - E[0].a) * (E[i].b - E[0].b);
    if (Math.abs(f) < 1e-9) return;
    const D = f < 0 ? [...E].reverse() : E;
    const [A, B] = [D.map((e) => e.a), D.map((e) => e.b)];
    this.d.push({ E: D, a0: Math.min(...A), a1: Math.max(...A), b0: Math.min(...B), b1: Math.max(...B) });
  }

  /**
   * Viereck p, q, r, s (im Netz darunter zwei Dreiecke mit der Diagonale p–r). Ist es eben (auf EBEN genau), liegt eine
   * Auflage darauf in einem Stück, sonst je Dreieck in einem: Sie folgt dem Blech, ohne unnötig zu zerfallen.
   */
  quad(p, q, r, s) {
    const n = kreuz(minus(q.e, p.e), minus(r.e, p.e));
    const ab = Math.abs(punkt3(norm(n), minus(s.e, p.e)));
    const dreh = [p, q, r, s].map((_, i, E) => {
      const [u, v, w] = [E[i], E[(i + 1) % 4], E[(i + 2) % 4]];
      return (v.a - u.a) * (w.b - v.b) - (w.a - v.a) * (v.b - u.b);
    });
    if (ab < EBEN && Math.hypot(...n) > 1e-7 && (dreh.every((d) => d > 1e-9) || dreh.every((d) => d < -1e-9))) {
      this.stueck([p, q, r, s]);
      return;
    }
    this.stueck([p, q, r]);
    this.stueck([p, r, s]);
  }

  /** Gitter aus Reihen von Ecken { a, b, e }: Felder wie Netz.gitter. */
  gitter(P) {
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < P[i].length - 1; j++) this.quad(P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]);
  }

  /** Ecke [x, y, z, nx, ny, nz] an der Stelle (a, b) der Fläche, um ueber Meter davor; null, wo keine liegt. */
  ecke(a, b, ueber = 0) {
    const t = this.d.find(({ E, a0, a1, b0, b1 }) => a > a0 - 1e-6 && a < a1 + 1e-6 && b > b0 - 1e-6 && b < b1 + 1e-6 && tiefe(E, a, b) > -1e-7);
    if (!t) return null;
    const e = auf(t.E, a, b);
    const n = norm(e.slice(3));
    return [...n.map((v, i) => e[i] + v * ueber), ...n];
  }

  /**
   * Den konvexen Umriss [[a, b], …] an den Kanten der Fläche zuschneiden: Vielecke aus Ecken [x, y, z, nx, ny, nz, a, b],
   * um ueber Meter davor. links: auf der linken Seite des Wagens (a zählt dort wie rechts). glatt: Fläche, deren Normalen
   * gelten statt der des Netzes darunter (Leuchtengläser: Der Knick der Karosserie soll nicht durch sie laufen).
   */
  zuschnitt(umriss, { ueber = 0.004, links = false, glatt = null } = {}) {
    const A = umriss.map((q) => q[0]);
    const B = umriss.map((q) => q[1]);
    const [a0, a1, b0, b1] = [Math.min(...A), Math.max(...A), Math.min(...B), Math.max(...B)];
    const s = links ? -1 : 1;
    const stuecke = [];
    const umher = this.d.filter((t) => t.a1 > a0 - 1e-6 && t.a0 < a1 + 1e-6 && t.b1 > b0 - 1e-6 && t.b0 < b1 + 1e-6);
    for (const t of umher) {
      if (t.a1 <= a0 || t.a0 >= a1 || t.b1 <= b0 || t.b0 >= b1) continue;
      const { E } = t;
      // an jeder Kante des Stücks wird gekappt, was außerhalb liegt
      let V = umriss;
      for (let k = 0; k < E.length && V.length; k++) {
        const [p, q] = [E[k], E[(k + 1) % E.length]];
        const [ka, kb] = [q.a - p.a, q.b - p.b];
        const innen = (v) => ka * (v[1] - p.b) - kb * (v[0] - p.a);
        const W = [];
        for (let i = 0; i < V.length; i++) {
          const [v, w] = [V[i], V[(i + 1) % V.length]];
          const [dv, dw] = [innen(v), innen(w)];
          if (dv >= 0) W.push(v);
          if (dv * dw < 0) W.push([lerp(v[0], w[0], dv / (dv - dw)), lerp(v[1], w[1], dv / (dv - dw))]);
        }
        V = W;
      }
      if (V.length < 3) continue;
      stuecke.push(V.map(([a, b]) => {
        const [x, y, z, nx, ny, nz] = auf(E, a, b);
        const m = glatt ? glatt.normale(a, b) : norm([nx, ny, nz]);
        const h = glatt ? m : hub(t, umher, a, b, m);
        return [s * (x + h[0] * ueber), y + h[1] * ueber, z + h[2] * ueber, s * m[0], m[1], m[2], a, b];
      }));
    }
    return stuecke;
  }

  /** Den Umriss auflegen (zuschnitt), lage: Netz.tri. Mit links hat er rechts kein Gegenstück. */
  auflegen(netz, umriss, teil, { lage = 1, ...opt } = {}) {
    const bau = () => {
      for (const E of this.zuschnitt(umriss, opt)) for (let i = 1; i < E.length - 1; i++) netz.tri(E[0], E[i], E[i + 1], teil, null, lage);
    };
    if (opt.links) netz.beide(bau);
    else bau();
  }

  /** Alle Umrisse einer Liste auflegen (band, ring). */
  alle(netz, umrisse, teil, opt) {
    for (const u of umrisse) this.auflegen(netz, u, teil, opt);
  }
}

/** Folie mit eigener Textur auf einer Fläche (Schrift, Kennzeichen, Aufkleber): Sie folgt dem Netz darunter wie eine Auflage. */
export class Folie {
  constructor() {
    this.pos = [];
    this.nrm = [];
    this.uv = [];
    this.idx = [];
    this.platz = new Map();
  }

  /** Den Umriss auf den Grund legen; uv(a, b): Ort in der Textur. opt: Grund.zuschnitt. */
  auf(grund, umriss, uv, opt) {
    for (const E of grund.zuschnitt(umriss, opt)) {
      const I = E.map((e) => {
        const k = e.map((v) => Math.round(v * 1e4)).join();
        if (!this.platz.has(k)) {
          this.platz.set(k, this.pos.length / 3);
          this.pos.push(...e.slice(0, 3));
          this.nrm.push(...e.slice(3, 6));
          this.uv.push(...uv(e[6], e[7]));
        }
        return this.platz.get(k);
      });
      for (let i = 1; i < E.length - 1; i++) {
        const [a, b, c] = [E[0], E[i], E[i + 1]];
        const n = kreuz(minus(b, a), minus(c, a));
        if (n[0] ** 2 + n[1] ** 2 + n[2] ** 2 < 1e-16) continue;
        if (n[0] * a[3] + n[1] * a[4] + n[2] * a[5] > 0) this.idx.push(I[0], I[i], I[i + 1]);
        else this.idx.push(I[0], I[i + 1], I[i]);
      }
    }
    return this;
  }

  fertig() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setIndex(this.idx);
    geo.computeBoundingSphere();
    return geo;
  }
}

/** Vieleck mit runden Ecken: jede Ecke wird ein Bogen aus n Stücken mit etwa dem Radius r (m). */
export function rundeck(ecken, r, n = 2) {
  if (!r || !n) return ecken;
  return ecken.flatMap((q, i) => {
    const [v, w] = [ecken[(i + ecken.length - 1) % ecken.length], ecken[(i + 1) % ecken.length]];
    const zu = (e) => {
      const l = Math.hypot(e[0] - q[0], e[1] - q[1]);
      const k = Math.min(0.48, r / l);
      return [lerp(q[0], e[0], k), lerp(q[1], e[1], k)];
    };
    const [a, b] = [zu(v), zu(w)];
    return Array.from({ length: n + 1 }, (_, k) => {
      const t = k / n;
      return [0, 1].map((j) => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * q[j] + t * t * b[j]);
    });
  });
}

/** Ellipse als n-Eck um (a, b). */
export const oval = (a, b, ra, rb = ra, n = 12) => Array.from({ length: n }, (_, i) => {
  const w = ((i + 0.5) / n) * Math.PI * 2;
  return [a + ra * Math.cos(w), b + rb * Math.sin(w)];
});

/** Ring der Breite d in einer Ellipse als Liste von Vierecken; von, bis: Anteil am Umlauf. */
export function ring(a, b, ra, rb, d, n = 14, von = 0, bis = 1) {
  const pt = (i, e) => {
    const w = lerp(von, bis, i / n) * Math.PI * 2;
    return [a + (ra - e) * Math.cos(w), b + (rb - e) * Math.sin(w)];
  };
  return Array.from({ length: n }, (_, i) => [pt(i, 0), pt(i + 1, 0), pt(i + 1, d), pt(i, d)]);
}

/** Band der Breite b längs der Punkte [[a, b], …] als Liste von Vierecken (an den Knicken auf Gehrung). */
export function band(punkte, breit) {
  const m = punkte.length;
  const R = punkte.map((q, i) => {
    const r = (p, s) => {
      const l = Math.hypot(s[0] - p[0], s[1] - p[1]) || 1;
      return [(s[0] - p[0]) / l, (s[1] - p[1]) / l];
    };
    const v = i > 0 ? r(punkte[i - 1], q) : null;
    const w = i < m - 1 ? r(q, punkte[i + 1]) : null;
    const t = v && w ? [v[0] + w[0], v[1] + w[1]] : (v ?? w);
    const l = Math.hypot(t[0], t[1]) || 1;
    const quer = [-t[1] / l, t[0] / l];
    const g = v && w ? Math.max(0.5, Math.sqrt((1 + v[0] * w[0] + v[1] * w[1]) / 2)) : 1;
    return [-1, 1].map((s) => [q[0] + (s * breit * quer[0]) / (2 * g), q[1] + (s * breit * quer[1]) / (2 * g)]);
  });
  return Array.from({ length: m - 1 }, (_, i) => [R[i][0], R[i + 1][0], R[i + 1][1], R[i][1]]);
}

/** Viereck e (innen unten, außen unten, außen oben, innen oben) auf einen Teil verkleinert: Anteile s0 … s1, t0 … t1. */
export const teilfeld = (e, s0, s1, t0, t1) => {
  const p = (s, t) => [0, 1].map((i) => lerp(lerp(e[0][i], e[1][i], s), lerp(e[3][i], e[2][i], s), t));
  return [p(s0, t0), p(s1, t0), p(s1, t1), p(s0, t1)];
};
/** Punkt in einem Viereck nach Anteilen (s, t). */
export const imFeld = (e, [s, t]) => teilfeld(e, s, s, t, t)[0];

// ---------------------------------------------------------------------------
// Körper

/**
 * Quader um die Mitte c mit halben Maßen h, alle sechs Seiten in einer Spalte (lageHeck: eigene Lage der Seite nach +z).
 * ohne: Seiten, die fehlen, weil sie an einem anderen Teil anliegen und nie zu sehen sind ('y+': die obere, 'x+x-':
 * beide Enden quer).
 */
export function quader(netz, c, h, teil, lage = 0, lageHeck = lage, ohne = '') {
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

/** Konvexes Vieleck (gegen den Uhrzeigersinn oder umgekehrt) ringsum um r nach innen verschoben. */
function einwaerts(P, r) {
  const m = P.length;
  const f = P.reduce((s, q, i) => s + q[0] * P[(i + 1) % m][1] - P[(i + 1) % m][0] * q[1], 0) > 0 ? 1 : -1;
  const quer = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-f * (b[1] - a[1])) / l, (f * (b[0] - a[0])) / l];
  };
  return P.map((q, i) => {
    const [v, w] = [quer(P[(i + m - 1) % m], q), quer(q, P[(i + 1) % m])];
    const k = 1 / Math.max(0.25, 1 + v[0] * w[0] + v[1] * w[1]);
    return [q[0] + r * k * (v[0] + w[0]), q[1] + r * k * (v[1] + w[1])];
  });
}

/**
 * Körper aus einem Umriss von der Seite: das konvexe Vieleck [[z, y], …] von x = von bis x = bis gezogen, die Kanten
 * zu den Seitenflächen hin mit dem Radius r gerundet (in rund Stücken; Normalen weich, damit schon ein Stück rund wirkt).
 * von = 0: rechte Hälfte eines Körpers in der Wagenmitte (dort keine Seitenfläche, spiegeln baut die andere Hälfte).
 * teil: Spalte ringsum oder Funktion (Nummer der Kante), seite: Spalte der Seitenfläche. ohne: Nummern der Kanten, die
 * fehlen, weil sie an einem anderen Teil anliegen. Knicke des Umrisses unter weich Grad werden rund.
 */
export function profilkasten(netz, P, { von = 0, bis, r = 0.03, rund = 1, seite = null, ohne = [], weich = 50, lage = 0, innen = false }, teil) {
  const m = P.length;
  const f = P.reduce((s, q, i) => s + q[0] * P[(i + 1) % m][1] - P[(i + 1) % m][0] * q[1], 0) > 0 ? 1 : -1;
  // Normale je Kante (in der Ebene z, y nach außen) und je Kante an ihren beiden Enden (weich gemittelt oder hart)
  const K = P.map((q, i) => {
    const w = P[(i + 1) % m];
    const l = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1;
    return [(f * (w[1] - q[1])) / l, (-f * (w[0] - q[0])) / l];
  });
  const cosWeich = Math.cos((weich * Math.PI) / 180);
  const am = (i, j) => {
    const [a, b] = [K[i], K[j]];
    if (a[0] * b[0] + a[1] * b[1] < cosWeich) return a;
    const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  };
  // Schichten von der Mitte nach außen: [x, so weit einwärts, Anteil der Normale zur Seite]
  const kante = (x, s) => Array.from({ length: rund + 1 }, (_, k) => {
    const w = (k / rund) * (Math.PI / 2);
    return [x - s * r * (1 - Math.sin(w)), r * (1 - Math.cos(w)), s * Math.sin(w), Math.cos(w)];
  });
  const S = [...(von === 0 || innen ? [[von, 0, 0, 1]] : kante(von, -1).reverse()), ...kante(bis, 1)];
  const ringe = S.map((q) => einwaerts(P, q[1]));
  const farbe = typeof teil === 'function' ? teil : () => teil;
  for (let i = 0; i < m; i++) {
    if (ohne.includes(i)) continue;
    const j = (i + 1) % m;
    const [na, nb] = [am(i, (i + m - 1) % m), am(i, j)];
    for (let k = 0; k < S.length - 1; k++) {
      const e = (s, q, n) => [S[s][0], ringe[s][q][1], ringe[s][q][0], S[s][2], S[s][3] * n[1], S[s][3] * n[0]];
      netz.quad(e(k, i, na), e(k, j, nb), e(k + 1, j, nb), e(k + 1, i, na), farbe(i), null, lage);
    }
  }
  const deckel = (s, d) => {
    const R = ringe[s].map((q) => [S[s][0], q[1], q[0], d, 0, 0]);
    for (let i = 1; i < m - 1; i++) netz.tri(R[0], R[i], R[i + 1], seite ?? farbe(-1), null, lage);
  };
  deckel(S.length - 1, 1);
  if (von !== 0 && !innen) deckel(0, -1);
}

/** Kasten mit gerundeten Kanten: x von … bis (von = 0: rechte Hälfte), y0 … y1, z0 … z1 (sonst wie profilkasten). */
export function rundkasten(netz, [von, bis], [y0, y1], [z0, z1], r, teil, opt = {}) {
  const P = rundeck([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], r, opt.rund ?? 1);
  profilkasten(netz, P, { von, bis, r, weich: 80, ...opt }, teil);
}

/**
 * Stab mit vier- oder mehreckigem Querschnitt längs der Punkte [[x, y, z], …]: Halter, Rohre, Reling. r: halbe Breite
 * (Zahl oder je Punkt), hoch: Richtung, die im Querschnitt oben liegt.
 */
export function stab(netz, punkte, r, teil, { n = 4, lage = 0, hoch = [0, 1, 0], enden = true, platt = 1 } = {}) {
  const ringe = punkte.map((p, i) => {
    const t = norm(minus(punkte[Math.min(punkte.length - 1, i + 1)], punkte[Math.max(0, i - 1)]));
    const q = norm(kreuz(t, hoch));
    const o = norm(kreuz(q, t));
    const rr = typeof r === 'number' ? r : r[i];
    return Array.from({ length: n + 1 }, (_, k) => {
      const w = ((k + 0.5) / n) * Math.PI * 2;
      const f = rr / Math.cos(Math.PI / n);
      const [c, s] = [Math.cos(w) * f, Math.sin(w) * f * platt];
      return [p[0] + q[0] * c + o[0] * s, p[1] + q[1] * c + o[1] * s, p[2] + q[2] * c + o[2] * s];
    });
  });
  for (let i = 0; i < ringe.length - 1; i++) {
    const m = [0, 1, 2].map((k) => (punkte[i][k] + punkte[i + 1][k]) / 2);
    for (let k = 0; k < n; k++) {
      const [a, b, c, d] = [ringe[i][k], ringe[i][k + 1], ringe[i + 1][k + 1], ringe[i + 1][k]];
      const mitte = [0, 1, 2].map((j) => (a[j] + b[j] + c[j] + d[j]) / 4 - m[j]);
      netz.quad(a, b, c, d, teil, mitte, lage);
    }
  }
  if (!enden) return;
  for (const [i, j] of [[0, 1], [punkte.length - 1, punkte.length - 2]]) {
    netz.faecher(punkte[i], ringe[i].slice(0, n), teil, lage, minus(punkte[i], punkte[j]));
  }
}

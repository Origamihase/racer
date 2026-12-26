// Formen-Werkzeug für die Bausteine der Miniaturwelt: runde, weiche Grundformen mit eingebackener Schattierung.
// Jede Form kommt als Geometrie mit Position, Normale und Vertex-Farbe (am Fuß etwas dunkler, oben heller), so
// lesen sich die Körper auch ohne teures Licht. fuse() verschmilzt die Teile zu einer einzigen, indizierten
// Geometrie – ein Baustein ist damit ein Draw-Call und teilt sich Ecken, wo Fläche und Farbe glatt durchlaufen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { stil, abgeleitet } from './stil.js';
import { formWert } from '../../curve.js';
import { ohneWurf } from '../../util.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _w = new THREE.Vector3();
const _a = new THREE.Color();
const _b = new THREE.Color();
const _hsl = { h: 0, s: 0, l: 0 };
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Leere Form mit denselben Angaben je Ecke wie die, die später kommt (Lage, Normale, auf Wunsch UV). three.js übersetzt
 * für eine Form ohne Normalen ein eigenes Programm (seit 0.187), und das Material behält es, auch wenn die richtige Form
 * längst da ist: Der Lärmschutzwand fehlte so bis zum 24.12.2026 der Versatz ihrer Schatten.
 */
export function leereForm(uv = false) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([], 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute([], 2));
  return g;
}

/** Farbton heller (k > 1) oder dunkler machen, optional kräftiger (sat > 1); Hex rein, Hex raus. */
export function tone(hex, k, sat = 1) {
  _a.setHex(hex).getHSL(_hsl, THREE.SRGBColorSpace);
  return abgeleitet(_a.setHSL(_hsl.h, clamp01(_hsl.s * sat), clamp01(_hsl.l * k), THREE.SRGBColorSpace).getHex(), hex);
}

/** Zwei Farbtöne mischen (t = 0: a, t = 1: b). */
export function blend(a, b, t) {
  return abgeleitet(_a.setHex(a).lerp(_b.setHex(b), t).getHex(), a, b);
}

/**
 * Vertex-Farben setzen. col: Hex oder [unten, oben] (Verlauf über die Höhe y0 … y1, Vorgabe: Ausdehnung des
 * Teils). ao: so viel dunkler am Fuß (läuft nach oben weich aus), under: so viel dunkler an Unterseiten. Die Farben
 * laufen durch den Stilfilter (stil.js); Werte der Palette und reines Weiß bleiben, wie sie sind.
 * weich: organische Form (Laub, Röcke; curve.js WEICH) – das Teil bekommt cwForm mit diesem Kennzeichen (die Höhe
 * über dem Fuß trägt erst ein, wer die fertige Pflanze kennt: wind.js windGeo). fuse und formen geben Teilen ohne
 * cwForm eines ohne Kennzeichen, sobald eines der anderen eines hat.
 */
export function paint(geo, col = 0xffffff, { ao = 0.14, under = 0, y0, y1, weich } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  const pos = g.attributes.position;
  const nrm = g.attributes.normal;
  let lo = y0;
  let hi = y1;
  if (lo === undefined || hi === undefined) {
    g.computeBoundingBox();
    if (lo === undefined) lo = g.boundingBox.min.y;
    if (hi === undefined) hi = g.boundingBox.max.y;
  }
  const span = Math.max(1e-6, hi - lo);
  const two = Array.isArray(col);
  _a.setHex(stil(two ? col[0] : col));
  _b.setHex(stil(two ? col[1] : col));
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = clamp01((pos.getY(i) - lo) / span);
    let k = 1 - ao * (1 - t) * (1 - t);
    if (under) k *= 1 - under * Math.max(0, -nrm.getY(i));
    arr[i * 3] = (_a.r + (_b.r - _a.r) * t) * k;
    arr[i * 3 + 1] = (_a.g + (_b.g - _a.g) * t) * k;
    arr[i * 3 + 2] = (_a.b + (_b.b - _a.b) * t) * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (weich !== undefined) g.setAttribute('cwForm', new THREE.BufferAttribute(new Float32Array(pos.count).fill(formWert(null, weich)), 1));
  return g;
}

/**
 * Fehlt einem Teil cwForm, das ein anderes hat (siehe paint, weich), bekommt es eines ohne Kennzeichen (an einer
 * Kopie: das Teil kann auch anderswo stecken; ohneWurf: die Kopie zieht für ihre Kennung nicht aus der Zufallsfolge
 * des Spiels, der Bau zieht so viele Zahlen wie zuvor).
 */
function einheitlich(list) {
  if (list.some((g) => g.index) && list.some((g) => !g.index)) {
    // Gemischt (etwa geteiltes Laub neben gefärbten Röhren): die unindizierten Teile bekommen einen laufenden Index.
    list = list.map((g) => {
      if (g.index) return g;
      const h = ohneWurf(() => g.clone());
      h.setIndex([...Array(g.attributes.position.count).keys()]);
      return h;
    });
  }
  if (!list.some((g) => g.attributes.cwForm)) return list;
  return list.map((g) => {
    if (g.attributes.cwForm) return g;
    const h = ohneWurf(() => g.clone());
    h.setAttribute('cwForm', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(formWert(null, false)), 1));
    return h;
  });
}

/** Teil skalieren (s), drehen (rot, Euler XYZ) und verschieben (at), dann einfärben (col, ao, under, y0, y1, weich). */
function finish(g, { at, rot, s, col, ...shade } = {}) {
  if (at || rot || s) {
    _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
    _q.setFromEuler(_e);
    _p.set(at ? at[0] : 0, at ? at[1] : 0, at ? at[2] : 0);
    if (typeof s === 'number') _s.setScalar(s);
    else _s.set(s ? s[0] : 1, s ? s[1] : 1, s ? s[2] : 1);
    g.applyMatrix4(_m.compose(_p, _q, _s));
  }
  return paint(g, col, shade);
}

/**
 * Kugel/Ei (Ikosaeder, d = Feinheit). flat < 1 drückt die untere Hälfte platt (Wolken, Büsche, Hauben).
 * d = [Segmente, Bänder, Winkel]: statt des Ikosaeders eine unten offene Kuppel vom Scheitel bis zum Winkel (Bogenmaß
 * vom Scheitel, π/2 = Äquator) – für Laubballen, deren Unterseite ohnehin im Boden oder im Nachbarballen steckt.
 */
export function ball(r, { d = 1, flat = 1, ...o } = {}) {
  const g = Array.isArray(d) ? new THREE.SphereGeometry(r, d[0], d[1], 0, Math.PI * 2, 0, d[2]) : new THREE.IcosahedronGeometry(r, d);
  if (d === 0) {
    // auch der grobe Zwanzigflächner (Augen, Ohren, Büschel) soll weich schattieren: Normalen wie bei der Kugel
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      _p.fromBufferAttribute(p, i).normalize();
      n.setXYZ(i, _p.x, _p.y, _p.z);
    }
  }
  if (flat < 1) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) >= 0) continue;
      const y = p.getY(i) * flat;
      p.setY(i, y);
      _p.set(p.getX(i), y / (flat * flat), p.getZ(i)).normalize();
      n.setXYZ(i, _p.x, _p.y, _p.z);
    }
  }
  return finish(g, o);
}

/**
 * Stab/Stamm/Kegelstumpf, steht auf y = 0: unten r0, oben r1, Höhe h. caps: Deckel oben und unten, top: nur oben
 * (Pfosten, Stümpfe – die Unterseite steht ohnehin auf dem Boden).
 */
export function rod(r0, r1, h, { seg = 8, caps = false, top = false, hs = 1, ...o } = {}) {
  let g = new THREE.CylinderGeometry(r1, r0, h, seg, hs, !caps);
  g.translate(0, h / 2, 0);
  if (top && !caps) {
    // CircleGeometry beginnt bei +x, der Zylinder bei +z: eine Vierteldrehung bringt die Ecken zur Deckung
    const lid = new THREE.CircleGeometry(r1, seg).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(0, h, 0);
    g = mergeGeometries([g.toNonIndexed(), lid.toNonIndexed()]);
  }
  return finish(g, o);
}

/** Kegel, steht auf y = 0 (base: mit Bodenfläche). */
export function cone(r, h, { seg = 8, base = false, ...o } = {}) {
  const g = new THREE.ConeGeometry(r, h, seg, 1, !base);
  g.translate(0, h / 2, 0);
  return finish(g, o);
}

/** Scheibe (flach, Normale nach oben) in Höhe 0. */
export function disc(r, { seg = 10, ...o } = {}) {
  const g = new THREE.CircleGeometry(r, seg);
  g.rotateX(-Math.PI / 2);
  return finish(g, o);
}

/** Quader, steht auf y = 0. round: Kantenradius (dann mit weichen Kanten, rs = Unterteilung). */
export function box(w, h, d, { round = 0, rs = 1, ...o } = {}) {
  const g = round > 0 ? new RoundedBoxGeometry(w, h, d, rs, round) : new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  return finish(g, o);
}

/** Drehkörper um die y-Achse aus einem Profil [[r, y], …] von unten nach oben. */
export function lathe(profile, { seg = 10, ...o } = {}) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  return finish(g, o);
}

/**
 * Schlauch entlang von Punkten [[x, y, z], …] (weich durchgezogen): Äste, Hälse, Bügel, Schwänze. r1: Radius am
 * Ende (der Schlauch läuft von r gleichmäßig dorthin, etwa ein Hals, der zum Kopf hin schlanker wird).
 */
export function tube(points, r, { seg = 6, steps = 8, r1 = r, ...o } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, steps, r, seg, false);
  if (r1 !== r) {
    // TubeGeometry legt steps + 1 Ringe zu je seg + 1 Ecken an: jeden Ring um seinen Mittelpunkt strecken. Die
    // Normalen bleiben die des geraden Schlauchs – bei schlanker Verjüngung ist der Unterschied nicht zu sehen.
    const p = g.attributes.position;
    for (let i = 0; i <= steps; i++) {
      curve.getPointAt(i / steps, _w);
      const k = 1 + (r1 / r - 1) * (i / steps);
      for (let j = 0, v = i * (seg + 1); j <= seg; j++, v++) {
        p.setXYZ(v, _w.x + (p.getX(v) - _w.x) * k, _w.y + (p.getY(v) - _w.y) * k, _w.z + (p.getZ(v) - _w.z) * k);
      }
    }
  }
  return finish(g, o);
}

/** Gerade Stange von a nach b ([x, y, z]) mit Radius r: Streben, Holme, Haken. hs: Abschnitte entlang der Stange. */
export function bar(a, b, r, { seg = 8, caps = false, hs = 1, col, ...shade } = {}) {
  _w.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _w.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg, hs, !caps);
  g.translate(0, len / 2, 0);
  _q.setFromUnitVectors(_p.set(0, 1, 0), _w.normalize());
  g.applyMatrix4(_m.compose(_p.set(a[0], a[1], a[2]), _q, _s.set(1, 1, 1)));
  return paint(g, col, shade);
}

/**
 * Querschnitt entlang x ziehen, von x0 bis x1 in n Abschnitten (lange Teile quer über die Fahrbahn bleiben so
 * biegsam): profile [[y, z, ny, nz, col], …] läuft einmal um den Querschnitt herum, jede Ecke mit ihrer Normale und
 * Farbe. Zwei aufeinanderfolgende Punkte an derselben Stelle geben eine harte Kante (oder einen Farbsprung); die
 * Stirnseiten bleiben offen.
 */
export function sweep(profile, x0, x1, n = 1) {
  const pos = [];
  const nrm = [];
  const col = [];
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
  for (let j = 0; j < profile.length - 1; j++) {
    const A = profile[j];
    const B = profile[j + 1];
    if (A[0] === B[0] && A[1] === B[1]) continue;
    // Umlaufsinn so, dass die Fläche zur gemittelten Normale der beiden Ecken schaut
    const flip = (x1 - x0) * ((B[0] - A[0]) * (A[3] + B[3]) - (B[1] - A[1]) * (A[2] + B[2])) < 0;
    const [P, Q] = flip ? [B, A] : [A, B];
    for (let i = 0; i < n; i++) {
      const quad = [[xs[i], P], [xs[i + 1], P], [xs[i + 1], Q], [xs[i], P], [xs[i + 1], Q], [xs[i], Q]];
      for (const [x, [y, z, ny, nz, c]] of quad) {
        pos.push(x, y, z);
        nrm.push(0, ny, nz);
        _a.setHex(stil(c));
        col.push(_a.r, _a.g, _a.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/**
 * Ebene, konvexe Fläche aus Punkten [[x, y, z], …]; out zeigt grob nach außen und legt die Umlaufrichtung fest.
 * Die Normale ist die der Ebene (harte Kante zu den Nachbarflächen). both: auch von hinten sichtbar.
 */
export function face(pts, out, { both = false, ...o } = {}) {
  const a = new THREE.Vector3(...pts[0]);
  const n = new THREE.Vector3(...pts[1]).sub(a).cross(new THREE.Vector3(...pts[2]).sub(a)).normalize();
  const flip = n.dot(_p.set(out[0], out[1], out[2])) < 0;
  if (flip) n.negate();
  const P = flip ? [...pts].reverse() : pts;
  const pos = [];
  const nrm = [];
  for (let i = 1; i < P.length - 1; i++) {
    for (const p of [P[0], P[i], P[i + 1]]) {
      pos.push(p[0], p[1], p[2]);
      nrm.push(n.x, n.y, n.z);
    }
  }
  if (both) {
    // Rückseite (Blätter, Fahnen, Flügel): dieselben Dreiecke andersherum
    for (let i = 1; i < P.length - 1; i++) {
      for (const p of [P[0], P[i + 1], P[i]]) {
        pos.push(p[0], p[1], p[2]);
        nrm.push(-n.x, -n.y, -n.z);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return finish(g, o);
}

/**
 * Prisma: konvexer Umriss [[x, y], …] in der x-y-Ebene, entlang z von −d/2 bis +d/2 gezogen (Hauskörper mit
 * Giebel, Dachplatten, Tröge). ends: Stirnflächen mitbauen; skip: Kanten des Umrisses ohne Seitenfläche.
 */
export function prism(outline, d, { ends = true, skip = [], ...o } = {}) {
  const parts = [];
  const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length;
  const cy = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  const n = outline.length;
  for (let i = 0; i < n; i++) {
    if (skip.includes(i)) continue;
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[(i + 1) % n];
    const out = [(x0 + x1) / 2 - cx, (y0 + y1) / 2 - cy, 0];
    parts.push(face([[x0, y0, d / 2], [x1, y1, d / 2], [x1, y1, -d / 2], [x0, y0, -d / 2]], out));
  }
  if (ends) {
    parts.push(face(outline.map(([x, y]) => [x, y, d / 2]), [0, 0, 1]));
    parts.push(face(outline.map(([x, y]) => [x, y, -d / 2]), [0, 0, -1]));
  }
  return finish(mergeGeometries(parts), o);
}

/**
 * Haufen aus Kugeln [[x, y, z, r, sy = 1, d = 1, k = 1, f = flat], …] (Baumkronen, Büsche, Wolken). Dreiecke, die
 * ganz in einer Nachbarkugel stecken oder unter floor liegen, fallen weg: man sähe sie nie, sie kosteten nur
 * Rechenzeit. d wie bei ball (Feinheit oder Kuppel). k tönt eine Kugel heller oder dunkler als die anderen (Laub in
 * Büscheln statt ein Brocken), flat drückt die Unterseiten platt (siehe ball), f weicht davon für eine einzelne Kugel
 * ab (bei Wolken bleiben die oberen Ballen rund, nur die unteren bilden den flachen Boden).
 * Für Laub: soft (0…1) biegt die Normalen zur Hülle des ganzen Haufens hin – das Licht läuft dann weich über alle
 * Kugeln wie über ein Kissen, statt jede Kugel als eigenen Stein zu beleuchten; crease dunkelt die Kehlen ab, wo eine
 * Kugel in die nächste übergeht (so bleiben die Büschel trotzdem lesbar).
 */
export function puffs(list, { floor = -Infinity, flat = 1, soft = 0, crease = 0, cap = 0, ...o } = {}) {
  // wie tief ein Punkt in der nächsten Nachbarkugel steckt (< 1: drinnen, 1: auf ihrer Oberfläche). Bei einer
  // Kuppel zählt die Innenkugel ihrer Facetten: die ebenen Trapeze liegen bis zu gut 10 % innerhalb der runden Kugel,
  // ein Punkt dazwischen wäre durch eine Lücke zu sehen
  const depth = (x, y, z, self) => {
    let q = Infinity;
    for (let j = 0; j < list.length; j++) {
      if (j === self) continue;
      const [bx, by, bz, rb, sy = 1, d = 1, , f = flat] = list[j];
      const r = Array.isArray(d) ? rb * Math.cos(Math.PI / d[0]) * Math.cos(d[2] / (2 * d[1])) : rb;
      const dy = (y - by) / (r * sy * (y < by ? f : 1));
      q = Math.min(q, ((x - bx) / r) ** 2 + dy * dy + ((z - bz) / r) ** 2);
    }
    return q;
  };
  // Hülle: Ellipsoid um alle Kugeln (Mitte und Halbachsen der Umgebungsbox)
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const [x, y, z, r, sy = 1] of list) {
    const e = [r, r * sy, r];
    [x, y, z].forEach((c, a) => {
      lo[a] = Math.min(lo[a], c - e[a]);
      hi[a] = Math.max(hi[a], c + e[a]);
    });
  }
  const mid = lo.map((v, a) => (v + hi[a]) / 2);
  const rad2 = lo.map((v, a) => ((hi[a] - v) / 2) ** 2);
  const parts = [];
  list.forEach(([x, y, z, r, sy = 1, d = 1, k = 1, f = flat], self) => {
    const g = ball(r, { d, flat: f, s: [1, sy, 1], at: [x, y, z] });
    const p = g.attributes.position;
    const nr = g.attributes.normal;
    const pos = [];
    const nrm = [];
    const shade = [];
    for (let i = 0; i < p.count; i += 3) {
      let hidden = true;
      let low = true;
      for (let v = i; v < i + 3; v++) {
        if (depth(p.getX(v), p.getY(v), p.getZ(v), self) >= 0.9) hidden = false;
        if (p.getY(v) > floor) low = false;
      }
      if (hidden || low) continue;
      for (let v = i; v < i + 3; v++) {
        const [px, py, pz] = [p.getX(v), p.getY(v), p.getZ(v)];
        pos.push(px, py, pz);
        _p.set(nr.getX(v), nr.getY(v), nr.getZ(v));
        if (soft > 0) {
          _s.set((px - mid[0]) / rad2[0], (py - mid[1]) / rad2[1], (pz - mid[2]) / rad2[2]).normalize();
          _p.multiplyScalar(1 - soft).addScaledVector(_s, soft).normalize();
        }
        nrm.push(_p.x, _p.y, _p.z);
        const t = crease > 0 ? clamp01((depth(px, py, pz, self) - 0.9) / 0.9) : 1;
        const top = clamp01((nr.getY(v) - 0.15) / 0.85);
        shade.push(k * (1 - crease * (1 - t) * (1 - t)) * (1 + cap * top * top));
      }
    }
    const c = new THREE.BufferGeometry();
    c.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    c.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    c.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1));
    parts.push(c);
  });
  const g = finish(mergeGeometries(parts), o);
  const col = g.attributes.color;
  const shade = g.attributes.shade;
  for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * shade.getX(i), col.getY(i) * shade.getX(i), col.getZ(i) * shade.getX(i));
  g.deleteAttribute('shade');
  return g;
}

/**
 * Hülle um einen Kugelhaufen (list wie bei puffs) als ein einziges Stück: ein Gitter aus seg Spalten und bands Bändern
 * um die Mitte des Haufens, jede Ecke so weit hinausgeschoben, bis sie auf der äußersten Kugel liegt. Für die groben
 * Formen der Ferne (nature.js, Fernformen): der Umriss des Haufens mit einem Bruchteil der Dreiecke.
 * angle: so weit reicht das Gitter vom Scheitel hinab (π: rundum geschlossen, weniger: unten offene Kuppel, Büsche);
 * floor: tiefer reicht keine Ecke; turn: Drehung der Spalten um die Hochachse; grow streckt die Hülle von ihrer Mitte
 * aus (gleicht aus, dass ebene Flächen zwischen den Ecken innerhalb der runden Form liegen).
 * Farben wie bei puffs: Verlauf über die Höhe, ao, under, dazu die sonnige Kuppe (cap) und k für das Ganze (eine Zahl
 * oder je Farbkanal [r, g, b]). Die Normalen sind die des Ellipsoids um den Haufen: Das Licht läuft darüber wie über
 * ein Kissen (puffs mit soft = 1); facet (0…1) mischt die der ebenen Flächen dazu (bei wenigen, großen Flächen
 * leuchtet sonst im Gegenlicht ein Rand, den die runde Form von dort gar nicht zeigt).
 */
export function hull(list, { seg = 6, bands = 4, angle = Math.PI, floor = -Infinity, turn = 0, grow = 1, facet = 0, cap = 0, k = 1, ...o } = {}) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const [x, y, z, r, sy = 1] of list) {
    const e = [r, r * sy, r];
    [x, y, z].forEach((c, a) => {
      lo[a] = Math.min(lo[a], c - e[a]);
      hi[a] = Math.max(hi[a], c + e[a]);
    });
  }
  lo[1] = Math.max(lo[1], floor);
  const closed = angle >= Math.PI - 1e-6;
  // die Mitte, von der aus gemessen wird: bei der Kuppel am Boden, sonst die der Umgebungsbox
  const mid = [(lo[0] + hi[0]) / 2, closed ? (lo[1] + hi[1]) / 2 : lo[1], (lo[2] + hi[2]) / 2];
  const rad2 = [((hi[0] - lo[0]) / 2) ** 2, (closed ? (hi[1] - lo[1]) / 2 : hi[1] - lo[1]) ** 2, ((hi[2] - lo[2]) / 2) ** 2];
  // fernster Schnitt des Strahls mid + t · u mit einer der Kugeln (Ellipsoide mit Hochachse r · sy)
  const reach = (u) => {
    let best = 0;
    for (const [x, y, z, r, sy = 1] of list) {
      const q = [r, r * sy, r];
      let A = 0;
      let B = 0;
      let C = -1;
      [x, y, z].forEach((c, a) => {
        const d = (mid[a] - c) / q[a];
        const w = u[a] / q[a];
        A += w * w;
        B += w * d;
        C += d * d;
      });
      const root = B * B - A * C;
      if (root < 0) continue;
      best = Math.max(best, (-B + Math.sqrt(root)) / A);
    }
    return best;
  };
  const at = (i, j) => {
    const th = (i / bands) * angle;
    const ph = turn + (j / seg) * Math.PI * 2;
    const u = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
    const t = reach(u) * grow;
    return [mid[0] + u[0] * t, Math.max(floor, mid[1] + u[1] * t), mid[2] + u[2] * t];
  };
  const pos = [];
  const nrm = [];
  const shade = [];
  const tri = (a, b, c) => {
    // Umlaufsinn so, dass die Fläche von der Mitte weg schaut
    _p.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    _s.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    _p.cross(_s);
    if (_p.lengthSq() < 1e-12) return;
    const out = _p.x * (a[0] + b[0] + c[0] - 3 * mid[0]) + _p.y * (a[1] + b[1] + c[1] - 3 * mid[1]) + _p.z * (a[2] + b[2] + c[2] - 3 * mid[2]);
    _p.normalize().multiplyScalar(out >= 0 ? facet : -facet);
    for (const p of out >= 0 ? [a, b, c] : [a, c, b]) {
      pos.push(p[0], p[1], p[2]);
      _w.set((p[0] - mid[0]) / rad2[0], (p[1] - mid[1]) / rad2[1], (p[2] - mid[2]) / rad2[2]).normalize();
      const top = clamp01((_w.y - 0.15) / 0.85);
      shade.push(1 + cap * top * top);
      if (facet > 0) _w.multiplyScalar(1 - facet).add(_p).normalize();
      nrm.push(_w.x, _w.y, _w.z);
    }
  };
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < bands; i++) {
      const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)];
      if (i > 0) tri(a, c, b);
      if (i < bands - 1 || !closed) tri(b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  finish(g, o);
  const col = g.attributes.color;
  const [kr, kg, kb] = Array.isArray(k) ? k : [k, k, k];
  for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * shade[i] * kr, col.getY(i) * shade[i] * kg, col.getZ(i) * shade[i] * kb);
  return g;
}

/** Schon fertige Teile gemeinsam verschieben, drehen, skalieren (ihre Farben bleiben). */
export function move(parts, { at, rot, s } = {}) {
  _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0);
  _q.setFromEuler(_e);
  _p.set(at ? at[0] : 0, at ? at[1] : 0, at ? at[2] : 0);
  if (typeof s === 'number') _s.setScalar(s);
  else _s.set(s ? s[0] : 1, s ? s[1] : 1, s ? s[2] : 1);
  const m = new THREE.Matrix4().compose(_p, _q, _s);
  return [parts].flat(Infinity).filter(Boolean).map((g) => g.clone().applyMatrix4(m));
}

// Arbeitsspeicher von fuse, wächst mit dem größten Teil (je Bau neu angelegt müsste ihn der Browser bald wieder abräumen)
let werte = new Float64Array(0); // die gerundeten Werte jeder behaltenen Ecke
let tafel = new Int32Array(0); // offene Hash-Tafel darüber
let ecken = new Uint32Array(0); // je Ecke eines Dreiecks ihr Platz unter den behaltenen
const RASTER = 1e4;

/**
 * Teile zu einer indizierten Geometrie verschmelzen (null, wenn es keine gibt). Ecken, die in allen Attributen auf
 * 1e-4 gerundet gleich sind, werden eine (die erste bleibt), entartete Dreiecke (etwa an der Achse eines Drehkörpers)
 * fallen weg. Das Ergebnis ist Zahl für Zahl das von three.js (mergeGeometries, dann mergeVertices), nur baut es dafür
 * nicht je Ecke eine Zeichenkette: Eine Anschlussstelle hielt damit unterwegs das Bild an (fuse-test).
 */
export function fuse(...parts) {
  const list = einheitlich(parts.flat(Infinity).filter(Boolean));
  if (!list.length) return null;
  const namen = Object.keys(list[0].attributes);
  const masse = namen.map((k) => list[0].attributes[k].itemSize);
  const breit = masse.reduce((a, b) => a + b, 0);
  const n = list.reduce((a, g) => a + (g.index ?? g.attributes.position).count, 0);
  const maske = (1 << Math.ceil(Math.log2(n * 2 + 2))) - 1;
  if (werte.length < n * breit) werte = new Float64Array(n * breit);
  if (tafel.length <= maske) tafel = new Int32Array(maske + 1);
  if (ecken.length < n) ecken = new Uint32Array(n);
  tafel.fill(-1, 0, maske + 1);
  const aus = masse.map((sz) => new Float32Array(n * sz));
  let nu = 0;
  let ne = 0;
  for (const g of list) {
    if (Object.keys(g.attributes).length !== namen.length) throw new Error('fuse: Teile mit verschiedenen Attributen');
    const quelle = namen.map((k) => g.attributes[k].array);
    const ix = g.index ? g.index.array : null;
    const m = ix ? ix.length : g.attributes.position.count;
    for (let e = 0; e < m; e++) {
      const i = ix ? ix[e] : e;
      // die Werte der Ecke gleich an den Platz der nächsten neuen schreiben: gibt es sie schon, überschreibt ihn die folgende
      const neu = nu * breit;
      let h = 0;
      let w = neu;
      for (let a = 0; a < masse.length; a++) {
        const Q = quelle[a];
        for (let c = i * masse[a], bis = c + masse[a]; c < bis; c++) {
          const v = Math.trunc(Q[c] * RASTER + 0.5);
          werte[w++] = v;
          h = Math.imul(h ^ v, 0x9e3779b1);
          h ^= h >>> 15;
        }
      }
      let platz = h & maske;
      for (;;) {
        const p = tafel[platz];
        if (p < 0) {
          tafel[platz] = nu;
          for (let a = 0; a < masse.length; a++) for (let c = 0, sz = masse[a]; c < sz; c++) aus[a][nu * sz + c] = quelle[a][i * sz + c];
          ecken[ne++] = nu++;
          break;
        }
        let k = 0;
        while (k < breit && werte[p * breit + k] === werte[neu + k]) k++;
        if (k === breit) {
          ecken[ne++] = p;
          break;
        }
        platz = (platz + 1) & maske;
      }
    }
  }
  const pos = aus[namen.indexOf('position')];
  const same = (i, j) => i === j || Math.abs(pos[i * 3] - pos[j * 3]) + Math.abs(pos[i * 3 + 1] - pos[j * 3 + 1]) + Math.abs(pos[i * 3 + 2] - pos[j * 3 + 2]) < 1e-5;
  let nk = 0;
  for (let i = 0; i < ne; i += 3) {
    const a = ecken[i];
    const b = ecken[i + 1];
    const c = ecken[i + 2];
    if (same(a, b) || same(b, c) || same(a, c)) continue;
    ecken[nk++] = a;
    ecken[nk++] = b;
    ecken[nk++] = c;
  }
  // three.js zog hier zwei Kennungen: Die Zufallsfolge des Spiels läuft weiter wie bisher
  THREE.MathUtils.generateUUID();
  const g = new THREE.BufferGeometry();
  namen.forEach((k, a) => g.setAttribute(k, new THREE.BufferAttribute(aus[a].slice(0, nu * masse[a]), masse[a])));
  g.setIndex(new THREE.BufferAttribute((nu > 65535 ? Uint32Array : Uint16Array).from(ecken.subarray(0, nk)), 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/**
 * Wie fuse, aber in Raten (xxl/raten.js) und für viele Stücke, die sich keine Ecke teilen (Brücke, Pfosten, Lichtmasten):
 * stuecke ist eine Liste von Teilelisten, jede wird für sich verschmolzen, am Ende kommen alle hintereinander in eine
 * Geometrie. Ergebnis wie bei fuse (null, wenn es keine Teile gibt).
 */
export function* fuseRaten(stuecke) {
  const list = [];
  for (const teile of stuecke) {
    // (zwei Kennungen zieht fuse für das Ganze, unten: Die Zufallsfolge des Spiels läuft wie mit einem fuse)
    const g = ohneWurf(() => fuse(teile));
    if (g) list.push(g);
    yield;
  }
  if (!list.length) return null;
  THREE.MathUtils.generateUUID();
  const out = new THREE.BufferGeometry();
  const n = list.reduce((a, g) => a + g.attributes.position.count, 0);
  for (const k of Object.keys(list[0].attributes)) {
    const sz = list[0].attributes[k].itemSize;
    const arr = new Float32Array(n * sz);
    let at = 0;
    for (const g of list) {
      arr.set(g.attributes[k].array, at);
      at += g.attributes[k].array.length;
    }
    out.setAttribute(k, new THREE.BufferAttribute(arr, sz));
  }
  const ix = new (n > 65535 ? Uint32Array : Uint16Array)(list.reduce((a, g) => a + g.index.count, 0));
  let at = 0;
  let ab = 0;
  for (const g of list) {
    const I = g.index.array;
    for (let i = 0; i < I.length; i++) ix[at + i] = I[i] + ab;
    at += I.length;
    ab += g.attributes.position.count;
  }
  out.setIndex(new THREE.BufferAttribute(ix, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/**
 * Mehrere Formen desselben Dings (nah, mittel, fern; je eine Geometrie aus fuse, null: diese Form gibt es nicht)
 * hintereinander in einer Geometrie. geo.userData.formen = [{ start, count } | null, …] sind ihre Bereiche im Index
 * (ohne Index: in den Ecken): Gezeichnet wird je Instanz genau eine davon (world/rowcull.js wählt sie nach der
 * Entfernung). Die erste Form steht am Anfang, ihre Ecken und ihr Index bleiben, wie sie allein wären. Dieselbe
 * Geometrie zweimal genannt ist ein Bereich für beide Formen (formen(g, g, null): bis zur Mittelform dieselbe, in der
 * Ferne nichts). Als vierte darf eine noch feinere für ganz nah kommen: Ihr Bereich steht in geo.userData.fein.
 * Die optionale fünfte Form gilt nur in der Schattenkarte der Sonne und dort für alle Entfernungen.
 */
export function formen(...geos) {
  const list = [...new Set(geos.filter(Boolean))];
  const gleich = einheitlich(list);
  const g = list.length > 1 ? mergeGeometries(gleich) : list[0];
  const spans = new Map();
  let at = 0;
  for (const f of list) {
    const count = f.index ? f.index.count : f.attributes.position.count;
    spans.set(f, { start: at, count });
    at += count;
  }
  g.userData.formen = geos.slice(0, 3).map((f) => (f ? spans.get(f) : null));
  if (geos[3]) g.userData.fein = spans.get(geos[3]);
  if (geos[4]) g.userData.schatten = spans.get(geos[4]);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** Zahl der Dreiecke einer Geometrie. */
export const tris = (g) => (g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0);

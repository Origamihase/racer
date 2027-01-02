// Kleinteile, die mehrere Baukästen brauchen: Bank, Blumenkübel, Vögel, Bäumchen, Laternenkopf.
// Jede Funktion baut in den übergebenen Bau b; Maße in Metern, Ursprung am Fuß.
import * as THREE from 'three';
import { PAL, CITY, mix } from './citycore.js';
import { WINTER } from '../xxl/herbstlaub.js';
import { ohneWurf } from '../../util.js';
import { BUNTLAUB, RINDE } from '../../curve.js';
import { polsterKrone, fichteKrone } from './baeume.js';
import { pflanze } from './winterblumen.js';
import { kissen, strauss } from './blumen.js';
import { entenFarben, taubenFarben, tierStueck } from './tiere.js';

export const BLOOM = [PAL.red, PAL.signYellow, 0xf4a6c0, PAL.blossom[1], PAL.orange, 0xb07cc6];
export const MOSS = mix(CITY.leafDark, PAL.stone, 0.25);
const STEEL = mix(PAL.steel, 0xffffff, 0.15);
const TAU = Math.PI * 2;

/** Steht an oder auf einem Brunnen, ohne zu ihm zu gehören (citycore.js Bau.beiwerk). */
const beiwerk = (fn) => (b, ...rest) => {
  b.beiwerk(() => fn(b, ...rest));
};

/** Sitzbank: Holzlatten auf Steinwangen, Sitzrichtung +z. */
export const bench = beiwerk((b, x, y, z, ry = 0, o = {}) => {
  const { F } = b;
  const w = o.w ?? 1.9;
  const wood = o.col ?? CITY.wood;
  b.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) {
      F.rbox(s * (w / 2 - 0.22), 0, 0, 0.14, 0.42, 0.5, 0.05, o.leg ?? PAL.stone, { seg: 2 });
      b.xf([s * (w / 2 - 0.22), 0.4, -0.22], [-0.2, 0, 0], 1, () => F.box(0, 0, 0, 0.07, 0.52, 0.06, PAL.darkMetal, { skip: 'b' }));
    }
    for (let i = 0; i < 3; i++) F.box(0, 0.42, -0.16 + i * 0.17, w, 0.055, 0.14, wood, { skip: 'b', k: 1 - i * 0.03 });
    for (let i = 0; i < 2; i++) b.xf([0, 0.6 + i * 0.18, -0.26 - i * 0.036], [-0.2, 0, 0], 1, () => F.box(0, 0, 0, w, 0.14, 0.045, wood));
  });
});

/** Eine Blume um (x, y, z), etwa r groß: ein Büschel Laub mit einer Blüte in der Farbe col darauf, in CITY.leaf nur Laub. */
export const blossom = beiwerk((b, x, y, z, r, col) => {
  if (col === CITY.leaf) {
    kissen(b, x, y - r * 0.6, z, r * 1.15, r * 1.35, b.winter ? PAL.fir : col, { klein: true });
    return;
  }
  kissen(b, x, y - r * 0.8, z, r * 1.05, r * 1.15, b.winter ? PAL.fir : CITY.leaf, { klein: true });
  const a = x * 5.3 + z * 9.1;
  pflanze(b.F, [x, y + r * 0.42, z], [Math.sin(a) * 0.36, 0.86, Math.cos(a) * 0.36], r * 1.2, col, a, 1);
});

/** Runder Blumenkübel mit Blüten in den Farben cols. */
export const tub = beiwerk((b, x, y, z, r = 0.45, cols = BLOOM, o = {}) => {
  const { F } = b;
  const h = o.h ?? r * 1.1;
  const seg = b.lod > 0 ? 10 : 16;
  F.lathe(x, y, z, [[r * 0.78, 0], [r, h * 0.82], [r * 1.07, h * 0.86], [r * 1.07, h], [r * 0.9, h], ...(b.zu ? [[r * 0.9, h - 0.04]] : [])], o.pot ?? PAL.stone, { seg, ks: [0.84, 1, 1, 1, 0.8, 0.7], top: false, bottom: b.zu });
  F.disc(x, y + h - 0.03, z, r * 0.92, CITY.leafDark, { up: true, seg });
  strauss(b, x, y + h - 0.03, z, r * 0.91, r * 0.55, cols, b.lod > 0 ? 5 : o.n ? o.n + 3 : 11, r * 0.28);
});

/** Polster aus Moos oder niedrigem Grün: zwei, drei flache Kissen. */
export const moss = beiwerk((b, x, y, z, r, col = MOSS) => {
  const { F } = b;
  const lo = b.lod > 0;
  const o = { ws: lo ? 6 : 9, hs: lo ? 3 : 4, sy: 0.36, lat: [0.15, Math.PI / 2] };
  b.organisch(() => {
    F.ball(x, y - r * 0.06, z, r, col, o);
    if (lo) return;
    F.ball(x + r * 0.62, y - r * 0.05, z + r * 0.3, r * 0.62, mix(col, 0xffffff, 0.08), o);
    F.ball(x - r * 0.5, y - r * 0.05, z - r * 0.42, r * 0.55, mix(col, CITY.leafDark, 0.3), o);
  }, true);
});

/** Taube (tiere.js, Blick nach +z), sitzt auf y. */
export const pigeon = beiwerk((b, x, y, z, ry = 0, col = 0x9aa3ad) => {
  if (!b.lod) tierStueck(b, 'taube', x, y, z, ry, taubenFarben(col), 1.35);
});

/** Ente (tiere.js, Blick nach +z), schwimmt oder sitzt auf y; o.col und o.head färben sie. */
export const duck = beiwerk((b, x, y, z, ry = 0, o = {}) => {
  if (!b.lod) tierStueck(b, 'ente', x, y, z, ry, entenFarben(o.col ?? PAL.frame, o.head ?? 0x3f7d55));
});

/**
 * Weiche Laubkrone aus Ballen list = [[x, y, z, r, sy?], …]: jede Kugel fein geteilt, ihre Normalen zur Mitte des
 * ganzen Haufens geneigt (o.soft), damit die Ballen als eine weiche, plüschige Masse lesen statt als geschliffene
 * Steine; unten dunkler, oben eine sonnige Kuppe (o.g = [unten, oben]), in den Fugen zwischen zwei Ballen ein Hauch
 * Schatten (o.ao). Dreiecke, die ganz in einem Nachbarballen stecken, fallen weg. Eimer o.part (Standard F).
 */
export function puffs(b, list, col, o = {}) {
  const part = o.part ?? b.F;
  const lo = b.lod > 0;
  const soft = o.soft ?? 0.5;
  const ao = o.ao ?? 0.2;
  const [kLo, kHi] = o.g ?? [0.8, 1.12];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let wsum = 0;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const [x, y, z, r, sy = 1] of list) {
    const w = r * r * r;
    cx += x * w;
    cy += y * w;
    cz += z * w;
    wsum += w;
    y0 = Math.min(y0, y - r * sy);
    y1 = Math.max(y1, y + r * sy);
  }
  cx /= wsum;
  cy /= wsum;
  cz /= wsum;
  // Abstand eines Punkts zur Mitte eines Ballens in dessen Radien (1 = auf der Oberfläche)
  const rel = (px, py, pz, [x, y, z, r, sy = 1]) => Math.hypot(px - x, (py - y) / sy, pz - z) / r;
  list.forEach((ball, i) => {
    const [x, y, z, r, sy = 1] = ball;
    const ws = o.ws ?? (lo ? 7 : i === 0 ? 11 : 8);
    const hs = o.hs ?? (lo ? 4 : i === 0 ? 7 : 5);
    const P = [];
    const N = [];
    const K = [];
    const hid = [];
    for (let j = 0; j <= hs; j++) {
      const lat = -Math.PI / 2 + (Math.PI * j) / hs;
      for (let k = 0; k <= ws; k++) {
        // jeder Ballen um ein Stück verdreht: die Nähte liegen nicht übereinander
        const lon = (TAU * k) / ws + i * 0.7;
        const ex = Math.cos(lat) * Math.sin(lon);
        const ey = Math.sin(lat);
        const ez = Math.cos(lat) * Math.cos(lon);
        const px = x + ex * r;
        const py = y + ey * r * sy;
        const pz = z + ez * r;
        let nx = ex;
        let ny = ey / sy;
        let nz = ez;
        let l = Math.hypot(nx, ny, nz);
        let gx = px - cx;
        let gy = py - cy;
        let gz = pz - cz;
        const gl = Math.hypot(gx, gy, gz) || 1;
        nx = (nx / l) * (1 - soft) + (gx / gl) * soft;
        ny = (ny / l) * (1 - soft) + (gy / gl) * soft;
        nz = (nz / l) * (1 - soft) + (gz / gl) * soft;
        l = Math.hypot(nx, ny, nz) || 1;
        let kk = kLo + (kHi - kLo) * Math.min(1, Math.max(0, (py - y0) / (y1 - y0 || 1)));
        let inside = false;
        list.forEach((other, m) => {
          if (m === i) return;
          const d = rel(px, py, pz, other);
          if (d < 0.985) inside = true;
          else if (d < 1.3) kk *= 1 - ao * ((1.3 - d) / 0.3);
        });
        P.push(px, py, pz);
        N.push(nx / l, ny / l, nz / l);
        K.push(kk);
        hid.push(inside);
      }
    }
    const idx = [];
    const row = ws + 1;
    for (let j = 0; j < hs; j++) {
      for (let k = 0; k < ws; k++) {
        const a = j * row + k;
        const bb = a + 1;
        const c = a + row;
        const d = c + 1;
        if (!(hid[a] && hid[bb] && hid[d])) idx.push(a, bb, d);
        if (!(hid[a] && hid[d] && hid[c])) idx.push(a, d, c);
      }
    }
    b.organisch(() => part.mesh(P, N, idx, Array.isArray(col) ? col[i % col.length] : col, { k: o.k }, null, K), true);
  });
}

/** Rund geschnittener Straßenbaum. Die untere Rosette trägt die drei Astgabeln. */
export function crownBalls(x, cy, z, r, lo) {
  if (lo) return [[x, cy, z, r, 0.92]];
  const out = [];
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4 + 0.23;
    out.push([x + r * Math.cos(a) * 0.56, cy - r * (0.13 + (i % 3) * 0.08), z + r * Math.sin(a) * 0.56, r * 0.57]);
  }
  out.push([x + r * 0.34, cy + r * 0.29, z - r * 0.15, r * 0.64]);
  out.push([x - r * 0.28, cy + r * 0.33, z + r * 0.2, r * 0.61]);
  return out;
}

/**
 * Stamm eines Ortsbaums in der Formensprache des Laubbaums der Landschaft (kit/baeume.js): Wurzelanlauf am Fuß, leicht
 * geschwungen statt kerzengerade (schwung [x, z]: Versatz der Spitze; z als Bogen, so wird es ein sanftes S), verjüngt,
 * und nah mit Ästen, die schräg hinauf in die Polster der Krone laufen und dort enden (aeste: [[x, y, z], …] Ziele
 * in der Krone, ab: Höhe des Abzweigs als Anteil von th). col2: Farbe oben (Kiefer: oben orange Spiegelrinde).
 * Fern ein schlichter Kegelstumpf wie bisher. Gibt die Mitte des Stamms auf Höhe y zurück (für Rindenflecken).
 */
export function baumStamm(b, x, y, z, th, { r = 0.15, col = PAL.trunk, col2 = col, schwung = [0.1, 0.06], aeste = [], ab = 0.72, glatt = false } = {}) {
  const { F } = b;
  const near = b.lod === 0;
  const mitte = (t) => [x + schwung[0] * t * t, y + th * t, z + schwung[1] * Math.sin(Math.PI * t) + schwung[1] * 0.4 * t];
  const amStamm = (yy) => mitte(Math.max(0, Math.min(1, (yy - y) / th)));
  if (!near) {
    F.lathe(x, y, z, [[r + 0.05, 0], [r, 0.3], [r * 0.8, th]], col, { seg: 5, top: false });
    return amStamm;
  }
  b.organisch(() => {
    F.lathe(x, y, z, [[r * 1.75, -0.02], [r * 1.2, 0.16], [r, 0.42]], col, { seg: 6, top: false, ks: [0.8, 0.88, 0.95] });
    const T = [0, 0.33, 0.66, 1];
    for (let i = 0; i + 1 < T.length; i++) {
      const p0 = mitte(T[i]);
      const p1 = mitte(T[i + 1]);
      // ein Stück über die Fuge hinaus, damit am Knick kein Spalt aufgeht
      const q1 = i + 2 < T.length ? [p1[0] + (p1[0] - p0[0]) * 0.06, p1[1] + (p1[1] - p0[1]) * 0.06, p1[2] + (p1[2] - p0[2]) * 0.06] : p1;
      const ra = r * (1 - 0.3 * T[i]);
      const rb = r * (1 - 0.3 * T[i + 1]);
      F.rod(p0, q1, ra, col === col2 ? col : mix(col, col2, i / (T.length - 2)), { seg: 6, r1: rb, ks: [0.92, 1] });
    }
    aeste.forEach((to, i) => {
      const from = amStamm(y + th * (ab + ((i * 0.37) % 0.2) - 0.1));
      F.rod(from, to, r * 0.55, col2, { seg: 5, r1: r * 0.3, ks: [0.95, 0.8] });
    });
  }, glatt ? false : RINDE);
  return amStamm;
}

/** Ziele der Äste: unter die Mitte der Polster (bis knapp über ihre Unterseite), höchstens n, die untersten zuerst. */
export function astZiele(list, n = 3, x = 0, z = 0) {
  return list
    .filter(([px, , pz]) => Math.hypot(px - x, pz - z) > 0.3)
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map(([px, py, pz, r, sy = 1]) => [x + (px - x) * 0.78, py - r * sy * 0.25, z + (pz - z) * 0.78]);
}

const winterholz = new Map();
// Nah und fern derselbe Maßstab. Sonst zieht ein einzelner fehlender Zweig
// die ganze Fernform in die Breite (bei der Birke um 15 Prozent).
function baumpaar(art) {
  if (winterholz.has(art)) return winterholz.get(art);
  const baum = WINTER[art + 'Winter'];
  const [nah, fern] = ohneWurf(() => [baum(1), baum(3)]);
  let r = 0, h = 0;
  for (const { attributes: { position: p } } of [nah, fern]) {
    for (let i = 0; i < p.count; i++) {
      r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i)));
      h = Math.max(h, p.getY(i));
    }
  }
  const paar = { nah, fern, r, h };
  winterholz.set(art, paar);
  return paar;
}

/** Farbe der Laubbäume ohne Laub, am Platz wie an den Hängen der Wahrzeichen (berge.js). */
export const KAHLHOLZ = mix(PAL.timber, PAL.rindeTot[0], 0.25);

/** Straßenseite und Wahrzeichen benutzen dasselbe Winterholz. */
export function kahlerBaum(b, art, radius, hoehe, weit = b.lod > 0) {
  // Auf die im Plan reservierte Breite und Höhe beschränken, auch bei gedrehten Bäumen.
  const { nah, fern, r, h } = baumpaar(art);
  const holz = ohneWurf(() => (weit ? fern : nah).clone());
  const { position: p, color } = holz.attributes;
  const sk = radius / r;
  holz.scale(sk, hoehe / h, sk);
  const birke = art === 'birke';
  const licht = Array.from({ length: p.count }, (_, i) => color.getY(i) / (birke ? 0.65 : 0.1));
  // Die dünnen Reiser liegen zweimal mit entgegengesetztem Umlauf vor.
  // Richtet der Bau beide nach der Beleuchtungsnormalen aus, fehlt die Rückseite.
  b.organisch(() => b.F.mesh(p.array, holz.attributes.normal.array, holz.index.array,
    birke ? PAL.birch : KAHLHOLZ, { umlauf: true }, null, licht), RINDE);
}

// Nur ein Herbstton je Art. Auch bei einer langen Reise bleibt der Vorrat von
// polster() so auf zwei Farben je Krone begrenzt.
export const herbstton = (obst) => mix(PAL.gold, PAL.rust, obst ? 0.64 : 0.28);

/**
 * Ein Laubbaum mit eigener Form im Laub des Orts (b.ortslaub). Im Winter steht dort nur das Holz, r breit und h hoch ab y.
 * Sonst zeichnet belaubt ihn, im Herbst mit { ton, form } für die Krone, sonst mit {}. weit: Das Holz der Fernform genügt.
 */
export function jahresbaum(b, x, y, z, r, h, belaubt, weit) {
  const { ortslaub } = b;
  if (ortslaub?.buche < 0.5) b.at(x, y, z, x + z, () => kahlerBaum(b, 'decid', r, h, weit));
  else belaubt(ortslaub?.bunt >= 0.5 ? { ton: herbstton(false), form: BUNTLAUB } : {});
}

/** Kugelbäumchen: kurzer Stamm, runde Krone aus sieben Büscheln. r = Kronenradius, h = Gesamthöhe. */
export function ballTree(b, x, y, z, r = 1.5, h = 4.6, col = PAL.crown[1], o = {}) {
  if (b.ortslaub && b.ortslaub.buche < 0.5) {
    b.at(x, y, z, 0, () => kahlerBaum(b, 'decid', r, h));
    return;
  }
  const th = h - r * 1.5;
  const cy = y + th + r * 0.75;
  const lo = b.lod > 0 || o.puff === false;
  const list = crownBalls(x, cy, z, r, lo);
  // Stamm bis in die Krone, nah mit drei Ästen in die seitlichen Ballen (Schwung je nach Ort, aber fest)
  const s = Math.sin(x * 1.7 + z * 0.9);
  baumStamm(b, x, y, z, th + r * 0.55, { r: 0.15, schwung: [0.12 * s, 0.08], aeste: lo ? [] : astZiele(list, 3, x, z), ab: 0.62 });
  const bunt = b.ortslaub?.bunt >= 0.5;
  polster(b, list, bunt ? herbstton(false) : col, { grob: lo, form: bunt ? BUNTLAUB : true });
}

/**
 * Laubkrone aus gestuften Polstern (Stylized 3D, Paket B5; kit/baeume.js polsterKrone) an Stelle weicher Ballen:
 * list wie bei puffs ([x, y, z, r, sy]), col die Grundfarbe; o.grob ohne Zwischenringe (Fernfassung). Jede Krone
 * entsteht einmal je Liste und Farbe und wird dann nur noch in den Baustein gelegt.
 */
const KRONEN = new Map();
export function polster(b, list, col, o = {}) {
  const grob = !!o.grob || b.lod > 0;
  const key = JSON.stringify([list, col, grob, o.seed ?? 1, !!o.nadel]);
  let g = KRONEN.get(key);
  if (!g) KRONEN.set(key, (g = polsterKrone(list, col, { grob, seed: o.seed ?? 1, nadel: o.nadel })));
  (o.part ?? b.F).geometrie(g, o.form);
  return g;
}

const _ray = new THREE.Ray();
const _ta = new THREE.Vector3();
const _tb = new THREE.Vector3();
const _tc = new THREE.Vector3();
const _hit = new THREE.Vector3();
/**
 * Punkt der Kronenoberfläche g (polster) in Richtung a (Winkel um die Hochachse, x = sin a, z = cos a) auf Höhe y, von
 * außen gesucht; tiefer: so viele Meter zur Achse hinein. null, wenn die Krone dort keine Fläche hat. Für Blüten und
 * Früchte, die auf den Polstern sitzen sollen.
 */
export function aufKrone(g, a, y, tiefer = 0) {
  const dx = Math.sin(a);
  const dz = Math.cos(a);
  _ray.origin.set(dx * 20, y, dz * 20);
  _ray.direction.set(-dx, 0, -dz);
  const P = g.attributes.position;
  const n = g.index ? g.index.count : P.count;
  let best = Infinity;
  for (let t = 0; t < n; t += 3) {
    const i = (k) => (g.index ? g.index.getX(t + k) : t + k);
    _ta.fromBufferAttribute(P, i(0));
    _tb.fromBufferAttribute(P, i(1));
    _tc.fromBufferAttribute(P, i(2));
    if (_ray.intersectTriangle(_ta, _tb, _tc, false, _hit)) best = Math.min(best, _hit.distanceTo(_ray.origin));
  }
  if (best === Infinity) return null;
  const r = 20 - best - tiefer;
  return [dx * r, dz * r];
}

/** Fichte: r = Radius des untersten Quirls, h = Höhe. Ursprung am Fuß des Stamms. */
export function spruce(b, x, y, z, r = 2.2, h = 8) {
  const { F } = b;
  const lo = b.lod > 0;
  b.organisch(() => F.lathe(x, y, z, [[0.24, 0], [0.18, 0.25], [0.15, h * 0.3]], PAL.trunk, { seg: 6, top: false, ks: [0.8, 0.9, 1] }), RINDE);
  // Krone: die Quirle der Landschaftsfichte (Paket B5, kit/baeume.js fichteKrone), in ihren eigenen Farben
  b.danach(() => {
    const key = JSON.stringify(['fichte', r, h, lo]);
    let g = KRONEN.get(key);
    if (!g) KRONEN.set(key, (g = fichteKrone(r, h, { grob: lo })));
    b.at(x, y, z, 0, () => F.geometrie(g));
  });
}

/** Laternenkopf mit warmem Glas: hängt bei (x, y, z), Boden der Laterne. */
export function lantern(b, x, y, z, s = 1) {
  const { F, G } = b;
  F.lathe(x, y, z, [[0.07 * s, 0], [0.16 * s, 0.05 * s]], PAL.darkMetal, { seg: 6, bottom: true });
  G.lathe(x, y + 0.05 * s, z, [[0.15 * s, 0], [0.2 * s, 0.34 * s]], 0xffe9a8, { seg: 6, top: false, k: 1.15, licht: true });
  F.lathe(x, y + 0.39 * s, z, [[0.27 * s, 0], [0.12 * s, 0.14 * s], [0.03 * s, 0.2 * s]], PAL.darkMetal, { seg: 6, bottom: true });
  F.ball(x, y + 0.62 * s, z, 0.04 * s, PAL.darkMetal, { ws: 5, hs: 3 });
}

/** Niedriges Blumenbeet (Scheibe mit Blüten), Radius r. */
export const flowerBed = beiwerk((b, x, y, z, r, cols = BLOOM, seed = 3) => {
  const { F } = b;
  const seg = Math.min(32, Math.max(14, Math.round(r * 10)));
  F.lathe(x, y, z, [[r, 0], [r, 0.1], [r - 0.08, 0.16]], PAL.stone, { seg, ks: [0.85, 1, 1], top: false });
  F.disc(x, y + 0.15, z, r - 0.07, CITY.leafDark, { up: true, seg });
  if (b.lod > 0) return;
  strauss(b, x, y + 0.14, z, r - 0.1, 0.1 + r * 0.14, [0, 1, 2].map((i) => cols[(i + seed) % cols.length]), Math.round(9 + r * 13), 0.085 + r * 0.045);
});

/** Rad (Fahrrad, Auto): Ring in der Ebene x = konstant, Mitte (x, y, z), Radius r, Dicke t. */
export function wheel(b, x, y, z, r, t, col = CITY.ink, hub = STEEL) {
  const { F } = b;
  const near = b.lod === 0;
  b.xf([x, y, z], [0, 0, Math.PI / 2], 1, () => {
    F.torus(0, 0, 0, r - t, t, col, { seg: near ? 14 : 8, tube: near ? 5 : 3 });
    if (near) F.cyl(0, -0.02, 0, r * 0.22, r * 0.22, 0.04, hub, { seg: 8, bottom: true });
  });
}

/** Fahrrad, steht längs z (Vorderrad bei +z), Rahmenfarbe col. */
export function bike(b, x, z, col, ry = 0) {
  const { F } = b;
  b.at(x, 0, z, ry, () => {
    wheel(b, 0, 0.34, 0.52, 0.34, 0.035);
    wheel(b, 0, 0.34, -0.52, 0.34, 0.035);
    const P = { bb: [0, 0.32, -0.06], seat: [0, 0.82, -0.2], head: [0, 0.82, 0.38], rear: [0, 0.34, -0.52], front: [0, 0.34, 0.52] };
    for (const [p, q] of [[P.bb, P.seat], [P.bb, P.head], [P.seat, P.head], [P.bb, P.rear], [P.seat, P.rear], [P.head, P.front]]) F.rod(p, q, 0.025, col, { seg: 5 });
    F.rod([0, 0.82, -0.2], [0, 0.92, -0.24], 0.018, PAL.darkMetal, { seg: 4 });
    F.rbox(0, 0.92, -0.26, 0.12, 0.05, 0.24, 0.025, CITY.ink, { seg: 2 });
    F.rod([0, 0.82, 0.38], [0, 1.0, 0.33], 0.02, PAL.darkMetal, { seg: 4 });
    F.rod([-0.26, 1.0, 0.33], [0.26, 1.0, 0.33], 0.018, PAL.darkMetal, { seg: 4, caps: true });
    F.box(0, 0.98, 0.48, 0.3, 0.16, 0.22, mix(CITY.wood, 0xffffff, 0.1));
  });
}

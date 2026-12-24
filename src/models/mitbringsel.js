// Was Mini Adam auf dem Weihnachtsmarkt kauft (scenes/marktkauf.js): zu jedem Einkauf aus MARKT_SZENE
// (data-weihnachtsmarkt.js, ding) ein kleines Modell für seine Hände, dazu die Bananensaft-Kiste, auf der sein Karton
// steht. Gebaut wird erst, was er in die Hand nimmt.
//
// Rahmen: Der Ursprung liegt zwischen seinen Händen, +z zeigt von ihm weg zur Kamera, +y nach oben. GRIFF sagt, wie weit
// die Hände auseinander sind und wie hoch der Boden des Dings über ihnen liegt. Es ist etwas größer als in echt: Man soll
// es auch auf dem Handy erkennen.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W } from '../curve.js';
import { folge } from '../zufall.js';

const TAU = Math.PI * 2;
const F = {
  rot: 0xc9302c, weiss: 0xf8f2e6, gold: 0xf3b530, gruen: 0x2f8049, blau: 0x3f7fc4, rosa: 0xf09ab4, gelb: 0xf7d23e, schwarz: 0x1d1b1e,
  holz: 0xc8955a, schoko: 0x4b2817, lebkuchen: 0xa9622e, teig: 0xd9964a, waffel: 0xe3a652, crepe: 0xf1cf8e, banane: 0xf7e08a, papier: 0xfbf7ec, haut: 0xf0c4a0,
};

// --- Werkzeug --------------------------------------------------------------------------------------------------------
const C = new THREE.Color();
const E = new THREE.Euler();
const Q = new THREE.Quaternion();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Form an ihren Platz: at Ort, rot Drehung (x, y, z), s Maßstab (Zahl oder je Achse). */
function setz(geo, { at = [0, 0, 0], rot = null, s = 1 } = {}) {
  const k = typeof s === 'number' ? [s, s, s] : s;
  return geo.applyMatrix4(new THREE.Matrix4().compose(V(...at), rot ? Q.setFromEuler(E.set(...rot)) : Q.identity(), V(...k)));
}
/** Eckfarben: eine Farbe oder je Dreieck (x, y, z seiner Mitte) => Farbe, im Rahmen der Form, bevor sie an ihren Platz kommt. */
function farbig(geo, farbe) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  const mitte = (i, k) => (p.array[i * 3 + k] + p.array[i * 3 + 3 + k] + p.array[i * 3 + 6 + k]) / 3;
  for (let i = 0; i < p.count; i += 3) {
    C.set(typeof farbe === 'function' ? farbe(mitte(i, 0), mitte(i, 1), mitte(i, 2)) : farbe);
    for (let k = 0; k < 3; k++) C.toArray(c, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** Die Form um die Hochachse biegen (x += k · y²) und zu den Enden hin schlanker machen. */
function biege(geo, k, schlank = 0) {
  const p = geo.attributes.position;
  geo.computeBoundingBox();
  const h = Math.max(Math.abs(geo.boundingBox.min.y), geo.boundingBox.max.y);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const f = 1 - schlank * (y / h) ** 2;
    p.setXYZ(i, p.getX(i) * f + k * y * y, y, p.getZ(i) * f);
  }
  geo.computeVertexNormals();
  return geo;
}
/** Zwischen zwei Punkten [Halbmesser, Höhe] n gerade Stücke: Wo Streifen sind, braucht der Drehkörper Ringe. */
const ringe = (p, q, n) => Array.from({ length: n + 1 }, (_, i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]);
/** Herz in der xy-Ebene, w breit (die Spitze liegt zwischen zwei Punkten, also ist sie leicht rund). */
const herz = (w, n = 40) => Array.from({ length: n }, (_, i) => {
  const t = ((i + 0.5) / n) * TAU;
  return [(w / 32) * 16 * Math.sin(t) ** 3, (w / 32) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5)];
});
const stern = (r, innen, n = 5) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * TAU;
  const q = i % 2 ? innen : r;
  return [Math.sin(a) * q, Math.cos(a) * q];
});

/** Sammelt die Teile eines Dings: matt, glanz (glasiert, Schokolade, Blech), licht (Flamme) und glas. */
class Bau {
  constructor() {
    this.teile = { matt: [], glanz: [], licht: [], glas: [] };
  }

  form(geo, farbe, o = {}) {
    this.teile[o.art ?? 'matt'].push(setz(farbig(geo, farbe), o));
    return this;
  }

  kugel(r, farbe, o) {
    return this.form(new THREE.SphereGeometry(r, o?.fein ?? 18, Math.round((o?.fein ?? 18) * 0.65)), farbe, o);
  }

  /** Zylinder oder Kegelstumpf, der Boden bei y = 0. */
  rolle(unten, oben, h, farbe, o) {
    return this.form(new THREE.CylinderGeometry(oben, unten, h, o?.fein ?? 20).translate(0, h / 2, 0), farbe, o);
  }

  kasten(w, h, d, farbe, o) {
    return this.form(new RoundedBoxGeometry(w, h, d, 3, o?.rund ?? Math.min(w, h, d) * 0.3), farbe, o);
  }

  kapsel(r, l, farbe, o) {
    const n = o?.fein ?? 16;
    return this.form(biege(new THREE.CapsuleGeometry(r, l, n >> 1, n, o?.krumm ? 12 : 1), o?.krumm ?? 0, o?.schlank ?? 0), farbe, o);
  }

  /** Drehkörper: Punkte [Halbmesser, Höhe] von unten nach oben (außen hoch, innen wieder hinunter). */
  dreh(punkte, farbe, o) {
    return this.form(new THREE.LatheGeometry(punkte.map(([x, y]) => new THREE.Vector2(x, y)), o?.fein ?? 28), farbe, o);
  }

  /** Platte aus einem Umriss in der xy-Ebene, dick Meter stark und mit runder Kante, ihre Mitte bei z = 0. */
  platte(umriss, dick, farbe, o) {
    const fase = o?.fase ?? dick * 0.25;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(umriss.map(([x, y]) => new THREE.Vector2(x, y))), { depth: Math.max(1e-4, dick - 2 * fase), bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase, bevelOffset: -fase, bevelSegments: 2, curveSegments: 8 });
    return this.form(g.translate(0, 0, fase - dick / 2), farbe, o);
  }

  /** Band, Schnur oder Zuckerguss durch die Punkte; zu: ein geschlossener Ring. */
  schnur(punkte, r, farbe, o) {
    return this.form(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map((p) => V(p[0], p[1], p[2] ?? 0)), !!o?.zu), o?.stuecke ?? punkte.length * 4, r, 6, !!o?.zu), farbe, o);
  }

  ring(R, r, farbe, o) {
    return this.form(new THREE.TorusGeometry(R, r, 8, o?.fein ?? 26), farbe, o);
  }

  /** Ein anderes Ding hier hinein (at, rot, s). */
  dazu(bau, o) {
    for (const [art, liste] of Object.entries(bau.teile)) for (const g of liste) this.teile[art].push(setz(g, o));
    return this;
  }
}

/** Ein Gesicht auf einer Kugel vom Halbmesser r: zwei Augen, ein Mund (froh oder nicht), bei schlechter Laune Brauen. */
function gesicht(b, r, froh, o) {
  const g = new Bau();
  const auf = (a, h) => [Math.sin(a) * Math.cos(h) * r, Math.sin(h) * r, Math.cos(a) * Math.cos(h) * r];
  for (const s of [-1, 1]) {
    g.kugel(r * 0.13, F.schwarz, { at: auf(s * 0.36, 0.16), fein: 12, art: 'glanz' });
    g.kugel(r * 0.045, F.weiss, { at: auf(s * 0.36 + 0.05, 0.24).map((v) => v * 1.11), fein: 8 });
    if (!froh) g.schnur([auf(s * 0.58, 0.44), auf(s * 0.2, 0.3)].map((p) => p.map((v) => v * 1.02)), r * 0.05, F.schwarz);
  }
  g.schnur([-0.34, -0.17, 0, 0.17, 0.34].map((a) => auf(a, (froh ? -0.34 : -0.2) + (froh ? 1 : -1) * 1.3 * a * a)), r * 0.05, F.schwarz, { stuecke: 18 });
  return b.dazu(g, o);
}

// --- Die Mitbringsel --------------------------------------------------------------------------------------------------
/** Banane am Stiel mit Schokoüberzug, bunte Streusel; unten schaut noch Banane heraus. */
function schokobanane() {
  const b = new Bau();
  b.kapsel(0.026, 0.14, (x, y) => (y < -0.05 ? F.banane : F.schoko), { at: [0, 0.12, 0], krumm: 2.2, schlank: 0.34, art: 'glanz' });
  const rnd = folge(5);
  for (let i = 0; i < 26; i++) {
    const y = -0.04 + rnd() * 0.115;
    const a = rnd() * TAU;
    const r = 0.026 * (1 - 0.34 * (y / 0.096) ** 2) + 0.0005;
    b.kapsel(0.0022, 0.007, [F.rosa, F.weiss, F.gelb, F.blau, F.rot][i % 5], { at: [Math.cos(a) * r + 2.2 * y * y, 0.12 + y, Math.sin(a) * r], rot: [rnd() * 3, rnd() * 3, rnd() * 3], fein: 4 });
  }
  return b.rolle(0.0048, 0.0048, 0.1, F.holz, { at: [0.006, -0.055, 0], fein: 8 });
}
/** Schale aus Pappe, ihr Boden in der Mitte bei y = 0. */
const schale = (b, w, d, farbe = F.papier) => {
  b.kasten(w, 0.006, d, farbe, { rund: 0.002 });
  for (const s of [-1, 1]) {
    b.kasten(w + 0.012, 0.026, 0.005, farbe, { at: [0, 0.011, s * (d / 2 + 0.003)], rot: [s * 0.3, 0, 0], rund: 0.002 });
    b.kasten(0.005, 0.026, d + 0.008, farbe, { at: [s * (w / 2 + 0.003), 0.011, 0], rot: [0, 0, -s * 0.3], rund: 0.002 });
  }
  return b;
};
/** Spitztüte mit Streifen (zwei Farben), oben schaut heraus, was drin ist: n Mandeln in der Farbe kern. */
function tuete(a, c, kern) {
  const b = new Bau();
  b.dreh([...ringe([0.004, 0], [0.054, 0.165], 6), [0.05, 0.165], [0.004, 0.02]], (x, y) => (Math.floor(y / 0.0275) % 2 ? c : a), { at: [0, -0.06, 0] });
  const rnd = folge(9);
  for (let i = 0; i < 20; i++) {
    const q = i < 11 ? 1 : i < 18 ? 0.55 : 0.1;
    const w = i * 2.4;
    b.kugel(0.0135, kern[i % kern.length], { at: [Math.cos(w) * 0.038 * q, 0.106 + (1 - q) * 0.026 + rnd() * 0.006, Math.sin(w) * 0.038 * q], rot: [rnd() * 3, rnd() * 3, rnd() * 3], s: [1, 0.78, 1.5], fein: 10, art: 'glanz' });
  }
  return b;
}
/** Croissant, die Hörnchen nach unten: Wülste auf einem Bogen, in der Mitte am dicksten. */
function croissant(b, w, o) {
  const g = new Bau();
  for (let i = 0; i < 9; i++) {
    const t = (i - 4) / 4;
    const r = w * (0.23 - 0.15 * t * t);
    g.kugel(r, i % 2 ? 0xc67a30 : 0xe09a45, { at: [Math.sin(t * 1.25) * w * 0.42, Math.cos(t * 1.25) * w * 0.34 - w * 0.2, 0], rot: [0, 0, -t * 1.25], s: [0.62, 1, 1], fein: 12, art: 'glanz' });
  }
  return b.dazu(g, o);
}
/** Tanne aus drei Kegeln, h hoch. */
const tanne = (b, h, at, farbe = F.gruen) => {
  for (let i = 0; i < 3; i++) b.rolle(h * (0.32 - i * 0.08), 0, h * 0.46, farbe, { at: [at[0], at[1] + h * (0.1 + i * 0.22), at[2]], fein: 12 });
  return b.rolle(h * 0.05, h * 0.05, h * 0.14, F.holz, { at, fein: 6 });
};

/** Der kleine Stern als Stressball nach den drei Fotos des Besitzers (23.12.2026).
 * Zwei gewölbte Hälften mit einer schmalen Pressnaht. Das Gesicht ist nur vorn aufgedruckt. */
function stressstern(b) {
  const at = [0, 0.062, 0];
  // An jeder Spitze und in jedem Tal ein Stück der beiden Kanten durch einen runden Bogen ersetzen.
  const ecken = stern(0.116, 0.061).map(([x, y]) => new THREE.Vector2(x, y));
  const rand = ecken.flatMap((p, i) => {
    const ende = (d) => p.clone().lerp(ecken[(i + d + 10) % 10], i % 2 ? 0.16 : 0.23);
    return new THREE.QuadraticBezierCurve(ende(-1), p, ende(1)).getPoints(6);
  });
  const n = rand.length;
  const punkte = [];
  const index = [];
  const hoehe = (x, y) => 0.046 - 1.65 * (x * x + y * y);
  // Vom runden Gesicht zur Sternform und über die Naht am Äquator zur Rückseite.
  // Je Ring: Abstand zum Mittelpunkt (Anteil am Umriss, negativ für Kreisradien in m), Anteil an der Höhe.
  const profil = [[-0.022, 1], [-0.046, 1], [0.8, 0.97], [0.9, 0.82], [0.963, 0.6], [0.993, 0.32], [1, 0.05], [1.01, 0.022]];
  punkte.push(0, 0, hoehe(0, 0));
  const rueckseite = profil.slice().reverse().map(([radius, z]) => [radius, -z]);
  for (const [r, h] of [...profil, ...rueckseite]) {
    const anfang = punkte.length / 3;
    for (const [i, p] of rand.entries()) {
      const f = r < 0 ? -r / p.length() : r;
      const x = p.x * f;
      const y = p.y * f;
      punkte.push(x, y, h * hoehe(x, y));
      const a = anfang + i;
      const c = anfang + (i + 1) % n;
      if (anfang === 1) index.push(0, c, a);
      else index.push(a - n, c - n, a, a, c - n, c);
    }
  }
  const hinten = punkte.length / 3;
  punkte.push(0, 0, -hoehe(0, 0));
  for (let i = 0; i < n; i++) index.push(hinten, hinten - n + i, hinten - n + (i + 1) % n);
  const ball = new THREE.BufferGeometry();
  ball.setAttribute('position', new THREE.Float32BufferAttribute(punkte, 3));
  ball.setIndex(index);
  ball.computeVertexNormals();
  b.form(ball, (x, y, z) => (Math.abs(z) < 0.0005 ? 0xa57938 : 0xe9bc5a), { at, art: 'glanz' });

  // Die schwarze Farbe folgt der Wölbung bis zu den hochgezogenen Mundwinkeln.
  const druck = (form) => {
    const g = new THREE.ShapeGeometry(form, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, hoehe(p.getX(i), p.getY(i)) + 0.0006);
    g.computeVertexNormals();
    b.form(g, F.schwarz, { at });
  };
  for (const s of [-1, 1]) {
    const auge = new THREE.Shape();
    auge.absellipse(s * 0.012, 0.023, 0.0065, 0.009, 0, TAU);
    druck(auge);
  }
  const mund = new THREE.Shape();
  mund.moveTo(-0.046, 0.015);
  mund.quadraticCurveTo(-0.037, 0.016, -0.035, 0.021);
  mund.bezierCurveTo(-0.038, -0.022, 0.038, -0.022, 0.035, 0.021);
  mund.quadraticCurveTo(0.037, 0.016, 0.046, 0.015);
  mund.lineTo(0.038, 0.011);
  mund.bezierCurveTo(0.028, -0.032, -0.028, -0.032, -0.038, 0.011);
  mund.closePath();
  druck(mund);
  return b;
}

const DINGE = {
  stern: stressstern,

  // roter Becher mit weißem Streifen, Orangenscheibe und Zimtstange
  punsch: (b) => b.dreh([[0, 0], [0.043, 0], [0.049, 0.008], [0.0515, 0.045], [0.0535, 0.085], [0.056, 0.13], [0.0535, 0.134], [0.05, 0.128], [0.048, 0.1]], (x, y) => (y > 0.045 && y < 0.085 ? F.weiss : F.rot), { fein: 36, art: 'glanz' })
    .rolle(0.0485, 0.0485, 0.002, 0x8c2036, { at: [0, 0.113, 0], art: 'glanz' })
    .ring(0.031, 0.0085, F.rot, { at: [0.063, 0.07, 0], s: [0.85, 1.1, 1], art: 'glanz' })
    .rolle(0.036, 0.036, 0.007, 0xee7a12, { at: [-0.017, 0.128, 0.014], rot: [1.3, 0, 0.3], fein: 26 }).rolle(0.03, 0.03, 0.009, 0xffb040, { at: [-0.0173, 0.1277, 0.013], rot: [1.3, 0, 0.3], fein: 26 })
    .rolle(0.006, 0.006, 0.09, F.lebkuchen, { at: [0.02, 0.085, -0.01], rot: [-0.1, 0, -0.35], fein: 8 }),

  schokobanane: (b) => b.dazu(schokobanane(), { at: [0, 0.03, 0], rot: [0, 0, 0.12], s: 1.15 }),
  schokobananen: (b) => {
    for (const [i, w] of [0.55, 0, -0.55].entries()) b.dazu(schokobanane(), { at: [-w * 0.05, 0.035, i === 1 ? 0.012 : 0], rot: [0, i === 0 ? Math.PI : 0, i === 0 ? -w : w] });
    return b;
  },

  // ein krummes Brett in Giftgrün, darauf ein schiefes Gesicht
  schild: (b) => {
    b.platte([[-0.15, -0.075], [-0.02, -0.088], [0.156, -0.068], [0.144, 0.0], [0.158, 0.078], [0.03, 0.088], [-0.142, 0.07], [-0.155, 0.01]], 0.022, 0x9ac23c, { at: [0, 0.075, 0] });
    b.platte([[-0.132, -0.06], [0, -0.071], [0.134, -0.053], [0.13, 0.06], [0.02, 0.071], [-0.126, 0.055]], 0.006, 0xe8821f, { at: [0, 0.075, 0.0125], fase: 0.001 });
    b.kugel(0.017, F.schwarz, { at: [-0.05, 0.1, 0.016], s: [1, 1, 0.25] }).kugel(0.01, F.schwarz, { at: [0.042, 0.108, 0.016], s: [1, 1, 0.35] });
    b.schnur([[-0.066, 0.056], [-0.028, 0.034], [0.012, 0.05], [0.07, 0.022]].map(([x, y]) => [x, y, 0.017]), 0.0055, 0xb5179e);
    return b.schnur([[-0.12, 0.14], [-0.05, 0.215], [0.02, 0.225], [0.12, 0.148]], 0.0028, F.holz, { stuecke: 24 });
  },

  // zehn Zimtsterne in der Schale, ihr zugewandt
  zimtsterne: (b) => {
    const g = schale(new Bau(), 0.23, 0.15, 0xd9b382);
    const rnd = folge(3);
    for (let i = 0; i < 10; i++) {
      const [x, z] = i < 4 ? [-0.079 + i * 0.053, -0.045] : i < 7 ? [-0.055 + (i - 4) * 0.055, 0.004] : [-0.079 + (i - 7) * 0.079, 0.05];
      const o = { at: [x, 0.012 + (i % 3) * 0.005, z], rot: [-Math.PI / 2, 0, rnd() * 1.2] };
      g.platte(stern(0.0345, 0.0185, 6), 0.012, F.lebkuchen, o);
      g.platte(stern(0.0295, 0.0155, 6), 0.006, F.weiss, { ...o, at: [x, o.at[1] + 0.0075, z] });
    }
    return b.dazu(g, { at: [0, 0.05, 0.01], rot: [0.75, 0, 0] });
  },

  // Teelicht im Kranz aus Korken
  teekerze: (b) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      b.rolle(0.0225, 0.0235, 0.068, i % 2 ? 0xd2a36c : 0xc39158, { at: [Math.cos(a) * 0.066, (i % 3) * 0.004, Math.sin(a) * 0.066], fein: 12 });
    }
    b.rolle(0.05, 0.05, 0.05, 0xb98a55).rolle(0.041, 0.041, 0.034, 0xcfd3d6, { at: [0, 0.048, 0], art: 'glanz' });
    b.rolle(0.038, 0.038, 0.003, F.weiss, { at: [0, 0.08, 0] }).rolle(0.0018, 0.0018, 0.014, F.schwarz, { at: [0, 0.083, 0], fein: 6 });
    return b.dreh([[0, 0], [0.011, 0.01], [0.0125, 0.02], [0.008, 0.036], [0.003, 0.05], [0, 0.06]], (x, y) => (y > 0.026 ? 0xffb02e : 0xfff0b0), { at: [0, 0.089, 0], fein: 14, art: 'licht' });
  },

  // Plüsch-Elch mit rotem Schal
  elch: (b) => {
    const [fell, hell, schaufel] = [0x8a5a34, 0xc79a6b, 0xe6c391];
    b.kugel(0.058, fell, { at: [0, 0.048, 0], s: [1, 1.05, 0.9] }).kugel(0.036, hell, { at: [0, 0.044, 0.026], s: [1, 1.1, 0.8] });
    for (const s of [-1, 1]) {
      b.kapsel(0.0185, 0.04, fell, { at: [s * 0.034, 0.004, 0.04], rot: [1.25, 0, s * 0.35] }).kugel(0.0195, F.schoko, { at: [s * 0.048, 0.0, 0.066], s: [1, 1, 0.7] });
      b.kapsel(0.0145, 0.04, fell, { at: [s * 0.057, 0.062, 0.012], rot: [0.5, 0, s * 0.55] });
      b.kugel(0.017, fell, { at: [s * 0.046, 0.153, -0.004], rot: [0, 0, s * 0.9], s: [0.6, 1.3, 0.5] });
      b.platte([[0, 0], [0.018, 0.012], [0.05, 0.01], [0.072, 0.034], [0.06, 0.036], [0.066, 0.06], [0.046, 0.05], [0.042, 0.074], [0.026, 0.05], [0.004, 0.02]].map(([x, y]) => [s * x, y]), 0.014, schaufel, { at: [s * 0.02, 0.166, -0.006], fase: 0.004 });
      b.kugel(0.0062, F.schwarz, { at: [s * 0.019, 0.148, 0.036], fein: 10, art: 'glanz' }).kugel(0.0045, F.schwarz, { at: [s * 0.0125, 0.121, 0.071], fein: 8 });
    }
    b.kugel(0.041, fell, { at: [0, 0.138, 0.002] }).kugel(0.031, hell, { at: [0, 0.119, 0.042], s: [1.05, 0.9, 1.1] });
    return b.ring(0.037, 0.0125, F.rot, { at: [0, 0.099, 0.004], rot: [Math.PI / 2 - 0.12, 0, 0] }).kasten(0.022, 0.05, 0.012, F.rot, { at: [0.024, 0.07, 0.05], rot: [-0.25, 0, 0.12] });
  },

  // Lebkuchenherz am Band, Zuckerguss ringsum
  herz: (b) => {
    b.platte(herz(0.21), 0.026, F.lebkuchen, { at: [0, 0.07, 0], fase: 0.008 });
    const rand = herz(0.178, 34);
    b.schnur(rand.map(([x, y]) => [x, y + 0.07, 0.0135]), 0.0045, F.weiss, { zu: true, stuecke: 90 });
    for (const [i, [x, y]] of rand.entries()) if (i % 2 === 0) b.kugel(0.0062, F.weiss, { at: [x, y + 0.07, 0.014], fein: 8 });
    b.platte(herz(0.075), 0.01, F.rot, { at: [0, 0.075, 0.015], fase: 0.003 });
    for (const [x, y] of [[-0.055, 0.1], [0.055, 0.1], [0, 0.015]]) b.kugel(0.007, F.rosa, { at: [x, y, 0.014], fein: 8 });
    return b.schnur([[-0.05, 0.148], [-0.075, 0.2], [0, 0.245], [0.075, 0.2], [0.05, 0.148]], 0.004, F.rot, { stuecke: 30 });
  },

  // Plüschkugel mit zwei Gesichtern: vorn froh, hinten nicht (die Szene dreht sie um)
  wende: (b) => {
    b.form(new THREE.SphereGeometry(0.088, 30, 20), (x, y, z) => (z > 0 ? F.gelb : 0x4a6fc0), { at: [0, 0.075, 0] });
    b.ring(0.0875, 0.0045, F.weiss, { at: [0, 0.075, 0], fein: 40 });
    for (const s of [-1, 1]) b.kugel(0.026, (x, y, z) => (z > 0 ? F.gelb : 0x4a6fc0), { at: [s * 0.05, 0.146, 0], s: [1, 1, 0.8] });
    gesicht(b, 0.088, true, { at: [0, 0.075, 0] });
    return gesicht(b, 0.088, false, { at: [0, 0.075, 0], rot: [0, Math.PI, 0] });
  },

  // das schwarze Schaf der Familie
  schaf: (b) => {
    const rnd = folge(12);
    for (let i = 0; i < 26; i++) {
      const h = Math.acos(1 - (2 * (i + 0.5)) / 26);
      const a = i * 2.4;
      b.kugel(0.027 + rnd() * 0.004, 0x35323a, { at: [Math.cos(a) * Math.sin(h) * 0.066, 0.088 + Math.cos(h) * 0.044, Math.sin(a) * Math.sin(h) * 0.044], fein: 12 });
    }
    for (const [x, z] of [[-0.036, 0.022], [0.036, 0.022], [-0.036, -0.022], [0.036, -0.022]]) b.rolle(0.009, 0.0105, 0.052, F.schwarz, { at: [x, 0, z], fein: 10 });
    b.kugel(0.031, 0x57525c, { at: [0.058, 0.118, 0.04], s: [0.85, 1.1, 1] });
    for (let i = 0; i < 5; i++) b.kugel(0.0155, 0x35323a, { at: [0.036 + i * 0.011, 0.147 + (i % 2) * 0.004, 0.034], fein: 10 });
    for (const s of [-1, 1]) {
      b.kugel(0.013, 0x57525c, { at: [0.058 + s * 0.031, 0.124, 0.032], rot: [0, 0, s * 1.2], s: [0.6, 1.4, 0.6] });
      b.kugel(0.0072, F.weiss, { at: [0.058 + s * 0.0115, 0.126, 0.066], fein: 10 }).kugel(0.0038, F.schwarz, { at: [0.058 + s * 0.0115, 0.1265, 0.0722], fein: 8 });
    }
    return b;
  },

  // zwei Ohrhörer aus Wachs, mit Stiel, auf blauem Samt
  kopfhoerer: (b) => {
    const g = new Bau();
    g.kasten(0.216, 0.152, 0.022, 0x7a5230, { at: [0, 0, 0], rund: 0.006 }).kasten(0.196, 0.132, 0.022, 0x2c4a8c, { at: [0, 0, 0.005], rund: 0.008 });
    for (const s of [-1, 1]) {
      g.kapsel(0.0135, 0.066, F.papier, { at: [s * 0.047, -0.018, 0.026], rot: [0, 0, s * 0.1], art: 'glanz' });
      g.kugel(0.026, F.papier, { at: [s * 0.04, 0.03, 0.03], s: [1.1, 0.95, 0.8], art: 'glanz' }).kugel(0.0145, 0xe9dfc2, { at: [s * 0.0185, 0.034, 0.036], rot: [0, 0, s * 0.3], s: [0.9, 1.15, 0.9], art: 'glanz' });
      g.kapsel(0.0032, 0.01, 0x6f6752, { at: [s * 0.047, 0.031, 0.0495], rot: [0, 0, s * 0.1], fein: 8 }).kugel(0.006, 0xcfd3d6, { at: [s * 0.0525, -0.0555, 0.0275], fein: 10, art: 'glanz' });
    }
    return b.dazu(g, { at: [0, 0.075, 0.01], rot: [-0.35, 0, 0] });
  },

  // Ohrringe auf ihrer Karte: zwei Croissants am goldenen Haken
  croissant: (b) => {
    b.platte([[-0.115, -0.01], [0.115, -0.01], [0.115, 0.165], [-0.115, 0.165]], 0.005, 0x7fb7ad, { fase: 0.0015 }).platte([[-0.102, 0.003], [0.102, 0.003], [0.102, 0.152], [-0.102, 0.152]], 0.002, F.papier, { at: [0, 0, 0.003], fase: 0 });
    for (const s of [-1, 1]) {
      b.schnur([[s * 0.05, 0.136, 0.003], [s * 0.05, 0.146, 0.012], [s * 0.05, 0.13, 0.017], [s * 0.05, 0.102, 0.017]], 0.0026, F.gold, { art: 'glanz' });
      croissant(b, 0.092, { at: [s * 0.05, 0.078, 0.022] });
    }
    return b;
  },

  // Weihnachtsmann, gehäkelt: Reihe um Reihe
  haekel: (b) => {
    const reihen = (hell, dunkel) => (x, y) => (Math.floor((y + 1) / 0.0062) % 2 ? hell : dunkel);
    b.kugel(0.06, reihen(F.rot, 0xb02723), { at: [0, 0.045, 0], s: [1, 0.95, 0.9], fein: 26 }).ring(0.054, 0.009, F.schwarz, { at: [0, 0.036, 0], rot: [Math.PI / 2, 0, 0] });
    b.kasten(0.022, 0.018, 0.008, F.gold, { at: [0, 0.036, 0.06] });
    b.kugel(0.038, F.haut, { at: [0, 0.115, 0] });
    for (let i = 0; i < 9; i++) b.kugel(0.0165, F.weiss, { at: [Math.sin((i - 4) * 0.33) * 0.034, 0.096 - Math.cos((i - 4) * 0.5) * 0.012, Math.cos((i - 4) * 0.33) * 0.034], fein: 10 });
    b.kugel(0.0085, 0xe58a78, { at: [0, 0.116, 0.039], fein: 10 });
    for (const s of [-1, 1]) {
      b.kugel(0.0048, F.schwarz, { at: [s * 0.014, 0.126, 0.0355], fein: 8, art: 'glanz' });
      b.kapsel(0.0135, 0.034, F.rot, { at: [s * 0.058, 0.062, 0.016], rot: [0.5, 0, s * 0.6] }).kugel(0.0145, F.weiss, { at: [s * 0.07, 0.042, 0.028], fein: 10 });
      b.kugel(0.021, F.schwarz, { at: [s * 0.026, 0.0, 0.03], s: [1, 0.7, 1.3], fein: 12 });
    }
    b.dreh([[0.04, 0], [0.034, 0.024], [0.02, 0.052], [0.006, 0.078]], reihen(F.rot, 0xb02723), { at: [0, 0.133, 0], rot: [0, 0, -0.18] }).ring(0.037, 0.0095, F.weiss, { at: [0, 0.137, 0], rot: [Math.PI / 2, 0, 0] });
    return b.kugel(0.0135, F.weiss, { at: [0.015, 0.212, 0], fein: 10 });
  },

  mandeln: (b) => b.dazu(tuete(F.rot, F.weiss, [0x9a4f22, 0xb0632c, 0x86421c]), { at: [0, 0.03, 0], s: 1.15 }),

  // Mandeln mit Rettichgeschmack: weißgrün, auf der Tüte ein Rettich
  rettich: (b) => {
    b.dazu(tuete(F.papier, 0xb9d8a0, [0xeef2dc, 0xdfe9c4, 0xf6f4e6]), { at: [0, 0.03, 0], s: 1.15 });
    b.rolle(0.027, 0.027, 0.003, 0x3f8f57, { at: [0, 0.111, 0.0455], rot: [Math.PI / 2 - 0.3, 0, 0], s: [1, 1, 1.12], fein: 26 });
    b.kapsel(0.0095, 0.022, 0xffffff, { at: [0, 0.103, 0.0475], rot: [-0.3, 0, 0], schlank: 0.5, s: [1, 1, 0.5] });
    for (const s of [-1, 0, 1]) b.kugel(0.0052, 0xa9db8a, { at: [s * 0.0068, 0.1265 - Math.abs(s) * 0.0025, 0.0545], rot: [-0.3, 0, -s * 0.55], s: [0.7, 1.7, 0.5], fein: 10 });
    return b;
  },

  // eine Handvoll Lose, aufgefächert
  lose: (b) => {
    for (const [i, farbe] of [0xf2a7bb, 0xf6d55c, 0x8fc6e8, 0x9ed3a0, 0xf5a65b].entries()) {
      const g = new Bau();
      g.kasten(0.05, 0.14, 0.0022, farbe, { at: [0, 0.085, 0], rund: 0.001 }).kasten(0.05, 0.004, 0.003, F.weiss, { at: [0, 0.052, 0], rund: 0.001 });
      g.kasten(0.036, 0.02, 0.003, F.weiss, { at: [0, 0.075, 0], rund: 0.001 }).platte(stern(0.0165, 0.0075), 0.003, F.rot, { at: [0, 0.12, 0.0008], fase: 0.0005 });
      b.dazu(g, { at: [(i - 2) * 0.006, -0.02, i * 0.0045 - 0.009], rot: [0, 0, (2 - i) * 0.33] });
    }
    return b;
  },

  // drei Würste in der Pappschale, dazu Senf
  wuerste: (b) => {
    const g = schale(new Bau(), 0.23, 0.125);
    for (let i = 0; i < 3; i++) g.kapsel(0.0175, 0.155, i === 1 ? 0xa9532a : 0x97451f, { at: [0.002 * i, 0.021, -0.037 + i * 0.036], rot: [0, 0.03 * (i - 1), Math.PI / 2], krumm: 0.9 * (i % 2 ? 1 : -1), schlank: 0.22, art: 'glanz' });
    g.kugel(0.018, 0xe5b022, { at: [0.09, 0.012, 0.045], s: [1.2, 0.6, 1], art: 'glanz' });
    return b.dazu(g, { at: [0, 0.05, 0.01], rot: [0.75, 0, 0] });
  },

  // eine Postkarte, drauf sind Leute, die er nicht kennt
  postkarte: (b) => {
    const eben = (w, h, x, y, z, farbe) => b.platte([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], 0.0016, farbe, { at: [0, 0.075, z], fase: 0 });
    eben(0.24, 0.165, 0, 0, 0, F.papier);
    eben(0.22, 0.145, 0, 0, 0.0016, 0x86b9e0);
    eben(0.22, 0.05, 0, -0.0475, 0.0024, 0xf2f5f8);
    for (const [k, w] of [0.062, 0.048, 0.034].entries()) b.platte([[-w / 2, 0], [w / 2, 0], [0, w * 0.95]], 0.0016, F.gruen, { at: [-0.062, 0.05 + k * 0.024, 0.0034 + k * 0.0004], fase: 0 });
    b.platte(stern(0.0085, 0.004), 0.002, F.gelb, { at: [-0.062, 0.136, 0.005], fase: 0 });
    for (const [x, h, jacke, muetze] of [[0.012, 1, F.rot, F.blau], [0.056, 0.9, F.blau, F.rot]]) {
      eben(0.03 * h, 0.044 * h, x, -0.012, 0.004, jacke);
      eben(0.022 * h, 0.024 * h, x, -0.044, 0.0038, 0x3c4048);
      b.rolle(0.0125 * h, 0.0125 * h, 0.002, F.haut, { at: [x, 0.075 + 0.0225, 0.004], rot: [Math.PI / 2, 0, 0], fein: 16 });
      eben(0.025 * h, 0.01 * h, x, 0.034, 0.0052, muetze);
    }
    return b;
  },

  // Schneekugel: Häuschen und Tanne im Schnee
  schneekugel: (b) => {
    b.dreh([[0, 0], [0.074, 0], [0.076, 0.009], [0.0735, 0.018], [0.068, 0.03], [0.058, 0.044], [0, 0.044]], (x, y) => (y > 0.009 && y < 0.018 ? F.gold : F.rot), { fein: 32, art: 'glanz' });
    b.form(new THREE.SphereGeometry(0.071, 24, 8, 0, TAU, Math.PI * 0.6, Math.PI * 0.28), F.weiss, { at: [0, 0.112, 0] }).rolle(0.0665, 0.0665, 0.004, F.weiss, { at: [0, 0.087, 0], fein: 28 });
    b.kasten(0.036, 0.03, 0.03, 0xd98f4e, { at: [0.018, 0.105, 0.008], rund: 0.002 }).form(new THREE.CylinderGeometry(0.0285, 0.0285, 0.044, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), F.rot, { at: [0.018, 0.13, 0.008], s: [1, 0.72, 1] });
    b.kasten(0.009, 0.015, 0.002, 0x6b3d22, { at: [0.018, 0.098, 0.0235], rund: 0.0005 }).kasten(0.007, 0.008, 0.002, F.gelb, { at: [0.03, 0.108, 0.0235], rund: 0.0005, art: 'licht' });
    tanne(b, 0.062, [-0.026, 0.089, 0.002]);
    const rnd = folge(21);
    for (let i = 0; i < 34; i++) {
      const r = 0.064 * Math.cbrt(rnd());
      const a = rnd() * TAU;
      const h = rnd() * 1.5 - 0.35;
      if (h > -0.3) b.kugel(0.0022, 0xffffff, { at: [Math.cos(a) * Math.cos(h) * r, 0.115 + Math.sin(h) * r, Math.sin(a) * Math.cos(h) * r], fein: 6 });
    }
    return b.kugel(0.073, 0xffffff, { at: [0, 0.112, 0], fein: 34, art: 'glas' });
  },

  // Waffel mit Bananenscheiben
  waffel: (b) => {
    const g = schale(new Bau(), 0.2, 0.14);
    g.kasten(0.17, 0.018, 0.118, F.waffel, { at: [0, 0.016, 0], rund: 0.007 });
    for (let i = 0; i < 5; i++) g.kasten(0.009, 0.012, 0.112, 0xd08f3c, { at: [-0.068 + i * 0.034, 0.029, 0], rund: 0.004 });
    for (let i = 0; i < 4; i++) g.kasten(0.164, 0.012, 0.009, 0xd08f3c, { at: [0, 0.029, -0.048 + i * 0.032], rund: 0.004 });
    for (const [i, [x, z]] of [[-0.05, -0.022], [-0.012, 0.012], [0.03, -0.014], [0.056, 0.026], [-0.044, 0.034]].entries()) g.rolle(0.0205, 0.0205, 0.01, (px, y, pz) => (Math.hypot(px, pz) < 0.007 ? 0xd8b85c : F.banane), { at: [x, 0.034 + (i % 2) * 0.002, z], rot: [0.1 * (i - 2), 0, 0.08 * (i % 3)], fein: 20 });
    return b.dazu(g, { at: [0, 0.052, 0.01], rot: [0.8, 0, 0] });
  },

  // Crêpe-Tüte, aus der eine Waffel schaut
  crepe: (b) => {
    b.dreh([...ringe([0.006, 0], [0.047, 0.12], 5), [0.044, 0.12], [0.004, 0.01]], (x, y) => (Math.floor(y / 0.024) % 2 ? F.weiss : F.rot), { at: [0, -0.045, 0] });
    b.dreh([...ringe([0.03, 0], [0.058, 0.085], 7), [0.062, 0.1], [0.055, 0.101], [0.046, 0.085], [0.02, 0]], (x, y, z) => (Math.sin(Math.atan2(x, z) * 9 + y * 160) > 0.62 ? 0xd9a55a : F.crepe), { at: [0, 0.03, 0], fein: 40 });
    const g = new Bau();
    g.platte(herz(0.092, 30), 0.016, F.waffel, { fase: 0.004 });
    for (let i = -2; i <= 2; i++) {
      const l = 0.074 - Math.abs(i) * 0.012;
      g.kasten(0.0055, l, 0.021, 0xcf8c3a, { at: [i * 0.0155, 0.004, 0], rund: 0.002 }).kasten(l, 0.0055, 0.021, 0xcf8c3a, { at: [0, 0.006 + i * 0.0145, 0], rund: 0.002 });
    }
    return b.dazu(g, { at: [0, 0.145, 0.004], rot: [-0.08, 0, 0.14] });
  },
};

/** Alle Mitbringsel (MARKT_SZENE nennt sie unter ding; tools/marktkauf-test.mjs vergleicht beide Listen). */
export const MITBRINGSEL = Object.keys(DINGE);

/**
 * Wie er es hält: halb – so weit sind seine Hände von der Mitte entfernt, tief – so weit liegt der Ursprung des Dings
 * unter ihnen (Schalen und Figuren stehen auf den Händen, was einen Stiel hat, hält er daran).
 */
const HALT = { sonst: { halb: 0.07, tief: 0 }, punsch: { halb: 0.066, tief: 0.05 }, schokobanane: { halb: 0.03, tief: 0.06 }, schokobananen: { halb: 0.035, tief: 0 }, schild: { halb: 0.15, tief: 0.05 }, zimtsterne: { halb: 0.12, tief: 0.04 }, teekerze: { halb: 0.095, tief: 0.03 }, elch: { halb: 0.075, tief: 0.03 }, herz: { halb: 0.1, tief: 0.05 }, wende: { halb: 0.1, tief: 0.06 }, schaf: { halb: 0.07, tief: 0.02 }, kopfhoerer: { halb: 0.112, tief: 0.04 }, croissant: { halb: 0.12, tief: 0.03 }, haekel: { halb: 0.08, tief: 0.04 }, mandeln: { halb: 0.05, tief: 0.03 }, rettich: { halb: 0.05, tief: 0.03 }, lose: { halb: 0.035, tief: 0 }, wuerste: { halb: 0.12, tief: 0.04 }, postkarte: { halb: 0.125, tief: 0.05 }, schneekugel: { halb: 0.085, tief: 0.03 }, waffel: { halb: 0.105, tief: 0.04 }, crepe: { halb: 0.05, tief: 0.02 }, stern: { halb: 0.07, tief: 0.02 } };
export const haltVon = (ding) => HALT[ding] ?? HALT.sonst;

let stoffe = null;
/** Materialien der Dinge, einmal für alle: für die gebogene Welt, mit Eckfarben. */
const stoff = () => (stoffe ??= {
  matt: W.std({ vertexColors: true, roughness: 0.82 }),
  glanz: W.std({ vertexColors: true, roughness: 0.34 }),
  licht: W.basic({ vertexColors: true }),
  glas: W.std({ color: 0xe8f4ff, roughness: 0.08, transparent: true, opacity: 0.24, depthWrite: false }),
});

/** Das Mitbringsel ding (MITBRINGSEL) als Gruppe, je Stoff ein Netz. */
export function buildMitbringsel(ding) {
  const g = new THREE.Group();
  g.name = 'Mitbringsel ' + ding;
  for (const [art, liste] of Object.entries(DINGE[ding](new Bau()).teile)) {
    if (!liste.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(liste), stoff()[art]);
    for (const q of liste) q.dispose();
    mesh.name = art;
    mesh.castShadow = art === 'matt' || art === 'glanz';
    // (das Glas zuletzt, sonst fehlte, was darin steckt)
    mesh.renderOrder = art === 'glas' ? 2 : 0;
    g.add(mesh);
  }
  return g;
}

// --- Die Kiste --------------------------------------------------------------------------------------------------------
/** Getränkekiste für Bananensaft, darauf kommt der Karton (kaugummiautomat.js): Am Tresen braucht Mini Adam beide. */
export const KISTE = { w: 0.5, h: 0.3, d: 0.4 };
export function buildKiste() {
  const b = new Bau();
  const { w, h, d } = KISTE;
  const [gelb, dunkel] = [0xf2b71f, 0xc98f12];
  // Boden, vier Ecken, je Seite zwei Leisten, dazwischen sieht man die Flaschen
  b.kasten(w, 0.03, d, dunkel, { at: [0, 0.015, 0], rund: 0.006 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.kasten(0.05, h, 0.05, gelb, { at: [x * (w / 2 - 0.025), h / 2, z * (d / 2 - 0.025)], rund: 0.012 });
  for (const [y, hoch] of [[0.05, 0.08], [h - 0.05, 0.1]]) {
    for (const s of [-1, 1]) {
      b.kasten(w - 0.03, hoch, 0.022, gelb, { at: [0, y, s * (d / 2 - 0.016)], rund: 0.007 });
      b.kasten(0.022, hoch, d - 0.03, gelb, { at: [s * (w / 2 - 0.016), y, 0], rund: 0.007 });
    }
  }
  // Griffe an den Schmalseiten und ein Etikett in Bananenform vorn und hinten
  for (const s of [-1, 1]) {
    b.kasten(0.012, 0.03, 0.12, dunkel, { at: [s * (w / 2 - 0.003), h - 0.05, 0], rund: 0.005 });
    b.kasten(0.17, 0.076, 0.004, F.papier, { at: [0, h - 0.05, s * (d / 2 - 0.004)], rund: 0.0018 });
    b.kapsel(0.0125, 0.085, F.gelb, { at: [0, h - 0.058, s * (d / 2 - 0.001)], rot: [0, 0, Math.PI / 2], krumm: 7, schlank: 0.6, s: [1, 1, 0.3] });
  }
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 4; k++) {
      const at = [-0.176 + i * 0.088, 0.03, -0.129 + k * 0.086];
      b.dreh([[0.03, 0], [0.034, 0.02], [0.034, 0.045], [0.034, 0.115], [0.026, 0.16], [0.014, 0.2], [0.014, 0.225]], (x, y) => (y > 0.045 && y < 0.115 ? F.papier : 0xf3c53a), { at, fein: 10, art: 'glanz' });
      b.rolle(0.016, 0.016, 0.018, F.gruen, { at: [at[0], 0.252, at[2]], fein: 10 });
    }
  }
  const g = new THREE.Group();
  g.name = 'Bananensaft-Kiste';
  for (const art of ['matt', 'glanz']) {
    const mesh = new THREE.Mesh(mergeGeometries(b.teile[art]), stoff()[art]);
    mesh.castShadow = mesh.receiveShadow = art === 'matt';
    g.add(mesh);
  }
  return g;
}

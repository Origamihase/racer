// Was beim Besuch bei Ed Debevic’s auf den Tisch und auf Mini Adams Kopf kommt (scenes/eddebevics.js). Nach dem Video vom
// 17.07.2024 (youtu.be/MZrSvK8ITH8) und der Karte des Lokals: der Burger im roten Korb mit Pommes, Eistee mit blauem Halm, der
// weltweit kleinste Eisbecher, der riesige Brownie, die zerknüllte Rechnung und der Papierhut. Marken stehen nirgends darauf.
//
// Burger, Eisbecher und Brownie hat Codex modelliert (Zweig codex/chicago, 27.12.2026), dort noch als Mitbringsel.
//
// Rahmen: Der Boden des Dings liegt bei y = 0, +z zeigt zum Gast hin.
import * as THREE from 'three';
import { W } from '../curve.js';
import { folge } from '../zufall.js';
import { Bau, F, TAU, herz } from './mitbringsel-bau.js';
import { netze } from './mitbringsel.js';
import { pommes } from './mitbringsel-laden.js';

/** Flacher Teller, Halbmesser r. */
const teller = (b, r, farbe = F.weiss, o = {}) => b.dreh([[0, 0], [r * 0.6, 0], [r * 0.98, r * 0.13], [r, r * 0.15], [r * 0.96, r * 0.155], [r * 0.62, r * 0.05], [0, r * 0.045]], farbe, { fein: 40, art: 'glanz', ...o });

function burger(b, o) {
  // Vegetarisch. Die drei Gurkenscheiben hat Adam alle auf einem Fleck gefunden (5:03).
  const g = new Bau();
  const r = 0.083;
  g.dreh([[0, 0], [0.065, 0], [r, 0.01], [r, 0.029], [0, 0.03]], F.teig);
  for (let i = 0; i < 11; i++) {
    const a = (i * TAU) / 11;
    g.kugel(0.031, i % 2 ? 0x8ebe30 : 0x5b9429, { at: [0.064 * Math.sin(a), 0.033, 0.064 * Math.cos(a)], s: [1, 0.33, 1], rot: [0.22, a, (i % 2) * 0.3], fein: 10 });
  }
  g.dreh([[0, 0.037], [0.081, 0.037], [0.089, 0.045], [0.086, 0.061], [0.08, 0.066], [0, 0.066]], 0x6a2c15);
  g.rolle(0.084, 0.081, 0.014, 0xe53624, { at: [0, 0.066, 0] });
  for (let i = 0; i < 3; i++) g.rolle(0.028, 0.028, 0.007, 0x87a22a, { at: [-0.025 + i * 0.011, 0.079 + i * 0.006, 0.068], fein: 14 });
  g.dreh([[0, 0.088], [0.082, 0.088], [0.087, 0.098], [0.084, 0.114], [0.07, 0.13], [0.046, 0.141], [0.025, 0.145], [0, 0.146]], (x, y) => (y < 0.101 ? 0xffc674 : 0xd78130));
  for (let i = 0; i < 36; i++) {
    const q = Math.sqrt((i + 1) / 36);
    const a = i * 2.4;
    g.kugel(0.0045, 0xffe6a3, { at: [0.078 * q * Math.sin(a), 0.147 - 0.023 * q ** 2.65, 0.078 * q * Math.cos(a)], rot: [0.4 * q, a, 0], s: [0.54, 0.4, 1], fein: 6 });
  }
  return b.dazu(g, o);
}

/** Zerknülltes Papier, w × h: jedes Dreieck ein wenig anders im Licht. farbe(x, y): x −0,5 … 0,5, y 0 … 1 von unten. */
function knitter(b, w, h, tief, farbe, o) {
  const [nx, ny] = [16, 24];
  const g = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = g.attributes.position;
  const rnd = folge(1307);
  const mulde = Array.from({ length: 9 }, () => [rnd() - 0.5, rnd() - 0.5, 0.12 + rnd() * 0.2, rnd() * 2 - 1]);
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    let z = 0;
    for (const [mx, my, r, k] of mulde) z += k * Math.max(0, 1 - Math.hypot(x - mx, y - my) / r);
    p.setXYZ(i, (x + 0.012 * (rnd() - 0.5)) * w, (y + 0.5 + 0.008 * (rnd() - 0.5)) * h, (z + 0.25 * (rnd() - 0.5)) * tief);
  }
  // (Knicke statt weicher Falten: jede Fläche für sich; eine Vorder- und eine Rückseite)
  const flach = (geo) => {
    const q = geo.toNonIndexed();
    q.computeVertexNormals();
    return q;
  };
  const hinten = g.clone();
  hinten.index.array.reverse();
  b.form(flach(g), (x, y) => farbe(x / w, y / h), o);
  return b.form(flach(hinten), () => 0xf4efe2, o);
}

const DINGE = {
  /** Der rote Korb: Papier, Burger, Pommes, ein Becher Ketchup. */
  korb: (b) => {
    b.dreh([[0, 0], [0.13, 0], [0.165, 0.05], [0.172, 0.052], [0.17, 0.058], [0.16, 0.056], [0.125, 0.008], [0, 0.008]], (x, y, z) => (y > 0.045 || Math.sin(Math.atan2(z, x) * 18) > 0 ? 0xd8262c : 0xa81d22), { s: [1.12, 1, 0.86], fein: 72 });
    // das Papier: vier Zipfel ragen über den Rand
    for (let i = 0; i < 4; i++) b.platte([[-0.1, -0.1], [0.1, -0.1], [0.115, 0.1], [0, 0.128], [-0.115, 0.1]], 0.003, F.papier, { at: [0.055 * Math.sin(i * 1.57 + 0.7), 0.034, 0.045 * Math.cos(i * 1.57 + 0.7)], rot: [-1.22, i * 1.57 + 0.7, 0], fase: 0 });
    burger(b, { at: [-0.062, 0.022, 0.012], s: 0.98, rot: [0, 0.35, 0] });
    const rnd = folge(17);
    for (let i = 0; i < 34; i++) pommes(b, 0.07 + rnd() * 0.05, { at: [0.045 + rnd() * 0.095, 0.022 + (i % 4) * 0.012, -0.07 + rnd() * 0.13], rot: [1.1 + rnd() * 0.7, rnd() * 3.1, rnd() * 0.5] });
    b.dreh([[0, 0], [0.018, 0], [0.024, 0.026], [0.022, 0.026], [0.019, 0.02], [0, 0.02]], (x, y) => (y > 0.017 && Math.hypot(x) < 0.0205 ? 0xb5201c : F.weiss), { at: [0.1, 0.04, 0.075], fein: 16 });
  },
  /** Ungesüßter Eistee im geriffelten Glas, blauer Halm. */
  eistee: (b) => {
    const riffel = (r) => (x, y, z) => (Math.sin(Math.atan2(z, x) * 14) > 0.2 ? r : 0xa9500f);
    // (das Glas selbst sieht man nur über dem Tee und am dicken Boden, davor machte es den Tee milchig)
    b.dreh([[0, 0], [0.034, 0], [0.036, 0.008], [0, 0.008]], 0xe6eef2, { fein: 42, art: 'glanz' });
    b.dreh([[0, 0.007], [0.036, 0.007], [0.041, 0.06], [0.0425, 0.115], [0, 0.115]], riffel(0x8f3c08), { fein: 84, art: 'glanz' });
    b.dreh([[0.0425, 0.113], [0.044, 0.146], [0.0415, 0.146], [0.0405, 0.113]], F.weiss, { fein: 28, art: 'glas' });
    for (const [x, z, r] of [[0.012, 0.006, 0.4], [-0.014, 0.01, 1.2], [0.001, -0.016, 0.1]]) b.kasten(0.02, 0.018, 0.02, 0xf0cfa4, { at: [x, 0.116, z], rot: [r, r * 2, 0.3], rund: 0.004, art: 'glanz' });
    b.rolle(0.0042, 0.0042, 0.17, 0x2f7fd0, { at: [-0.008, 0.02, 0], rot: [0.1, 0, -0.17], fein: 8 });
  },
  /** Messer und Gabel auf einer Serviette (rot: Auf dem weißen Tisch sähe man sie sonst nicht). */
  besteck: (b) => {
    b.kasten(0.11, 0.006, 0.19, 0xd8262c, { at: [0, 0.003, 0], rund: 0.002 });
    const chrom = 0xd3dae0;
    b.kasten(0.009, 0.004, 0.07, chrom, { at: [-0.018, 0.0085, 0.036], art: 'glanz', rund: 0.0015 }).kasten(0.02, 0.0035, 0.034, chrom, { at: [-0.018, 0.0085, -0.012], art: 'glanz', rund: 0.0015 });
    for (let i = 0; i < 4; i++) b.kasten(0.0028, 0.003, 0.034, chrom, { at: [-0.0258 + i * 0.0052, 0.0085, -0.044], art: 'glanz', rund: 0 });
    b.kasten(0.01, 0.0045, 0.066, chrom, { at: [0.02, 0.0085, 0.038], art: 'glanz', rund: 0.0015 }).kasten(0.015, 0.003, 0.082, chrom, { at: [0.021, 0.0085, -0.034], art: 'glanz', rund: 0.0012 });
  },
  /** Der weltweit kleinste Eisbecher, auf einem sehr großen Teller. */
  sundae: (b) => {
    // Kleiner Fußbecher mit Schokosoße, Sahne und Kirsche (eddebevics.com/eds-menu-desserts-1/).
    const g = new Bau();
    g.dreh([[0, 0], [0.036, 0], [0.035, 0.005], [0.012, 0.012], [0.01, 0.023], [0.03, 0.036], [0.041, 0.066], [0.041, 0.077], [0, 0.077]], (x, y) => (y < 0.036 || y > 0.066 ? 0x9dd8ea : F.weiss), { art: 'glanz' });
    g.kugel(0.039, 0xffe9bd, { at: [0, 0.075, 0], s: [1, 0.85, 1] });
    g.kugel(0.032, F.schoko, { at: [0, 0.096, 0], s: [1, 0.48, 1], art: 'glanz' });
    g.schnur([[0, 0.097, 0.018], [-0.007, 0.091, 0.036], [-0.006, 0.07, 0.041], [0.001, 0.05, 0.037], [0.002, 0.037, 0.029]], 0.005, F.schoko, { art: 'glanz' });
    const sahne = Array.from({ length: 28 }, (_, i) => {
      const r = 0.028 - i * 0.001;
      return [r * Math.sin(i * 0.6), 0.101 + i * 0.0017, r * Math.cos(i * 0.6)];
    });
    g.schnur(sahne, 0.011, F.weiss, { stuecke: 52 });
    g.kugel(0.016, 0xce112d, { at: [0.009, 0.145, 0.006], art: 'glanz' });
    teller(b, 0.15);
    b.dazu(g, { at: [0, 0.007, 0], s: 0.5 });
  },
  /** Der Brownie: „USA! USA! Alles ist groß hier!“ (11:50) */
  brownie: (b) => {
    const g = teller(new Bau(), 0.15, F.weiss);
    // Ein dickes Stück mit gebrochener Kruste, Schokostücken und glänzenden Fäden aus Schokosoße.
    const rnd = folge(669);
    g.kasten(0.209, 0.082, 0.157, 0x592817, { at: [0, 0.049, 0], rund: 0.012 });
    for (let i = 0; i < 24; i++) {
      const [x, z] = [((i % 6) - 2.5) * 0.033, (Math.floor(i / 6) - 1.5) * 0.037];
      g.kasten(0.034, 0.011, 0.038, i % 3 ? 0x914726 : 0x7d3a25, { at: [x, 0.089, z], rot: [rnd() * 0.12, rnd() * 0.25, 0], rund: 0.002 });
      g.kugel(0.0065, F.schoko, { at: [x + rnd() * 0.018 - 0.009, 0.095, z], fein: 7 });
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.035;
      g.schnur([[x - 0.021, 0.086, -0.077], [x - 0.014, 0.097, -0.048], [x, 0.098, 0], [x + 0.013, 0.098, 0.06], [x + 0.017, 0.087, 0.078], [x + 0.017, 0.048 + rnd() * 0.03, 0.08]], 0.0045, 0x351611, { art: 'glanz' });
    }
    b.dazu(g, { s: 1.42 });
  },
  /** Die zerknüllte Rechnung mit einem Herz darauf. Der Ursprung liegt unten in der Mitte, sie steht aufrecht. */
  bon: (b) => {
    const rot = new THREE.Shape(herz(0.42).map(([x, y]) => new THREE.Vector2(x, y))).getPoints(1);
    const drin = (x, y) => {
      let k = false;
      for (let i = 0, j = rot.length - 1; i < rot.length; j = i++) if (rot[i].y > y !== rot[j].y > y && x < ((rot[j].x - rot[i].x) * (y - rot[i].y)) / (rot[j].y - rot[i].y) + rot[i].x) k = !k;
      return k;
    };
    knitter(b, 0.115, 0.17, 0.011, (x, y) => (drin(x, (y - 0.24) * 1.48) ? 0xd8262c : y > 0.42 && y < 0.86 && Math.abs(x) < 0.36 && Math.floor(y * 24) % 2 ? (x > 0.2 || x < 0.02 ? 0x9a968e : 0xf8f4ea) : y > 0.89 && y < 0.95 && Math.abs(x) < 0.3 ? 0x4a4a50 : 0xfbf8f0));
  },
  /** Die Speisekarte, sie liegt auf dem Tisch: „gehört dir nicht, nimm sie nicht mit nach Hause“ (0:42). */
  karte: (b) => {
    b.kasten(0.17, 0.006, 0.24, 0x35b6b0, { at: [0, 0.003, 0], rund: 0.002 });
    const bogen = (r, y0) => [[r, y0], ...Array.from({ length: 15 }, (_, i) => [r * Math.cos((i / 14) * Math.PI), r * Math.sin((i / 14) * Math.PI) + 0.02]), [-r, y0]];
    [[0.058, 0xd8262c, -0.085], [0.046, 0xffd12e, -0.012], [0.038, F.weiss, -0.012], [0.03, 0x2f6fc4, -0.012]].forEach(([r, f, y0], i) => b.platte(bogen(r, y0), 0.0016, f, { at: [0, 0.0066 + i * 0.0007, 0], rot: [-Math.PI / 2, 0, 0], fase: 0 }));
    for (let i = 0; i < 6; i++) b.kasten(0.008, 0.0012, 0.05, F.weiss, { at: [-0.0375 + i * 0.015, 0.0086, 0.052], rund: 0 });
  },
  /** Die Ketchupflasche in seiner Hand (die auf dem Tisch gehört zum Lokal). */
  ketchup: (b) => b.dreh([[0, 0], [0.026, 0], [0.028, 0.014], [0.028, 0.095], [0.016, 0.12], [0.016, 0.13], [0.011, 0.134], [0.003, 0.172], [0, 0.173]], 0xc8231e, { fein: 20, art: 'glanz' }),
  /** Was sie ihm vom Teller nimmt. */
  pommes: (b) => {
    for (let i = 0; i < 6; i++) pommes(b, 0.095 + (i % 3) * 0.012, { at: [(i - 2.5) * 0.009, -0.03, (i % 2) * 0.01], rot: [0.06 * (i % 3), 0, (2.5 - i) * 0.12] });
  },
  /** Die rote Sitzerhöhung auf der Bank: Mini Adam reicht sonst nicht an den Tisch. */
  sitz: (b) => b.kasten(0.38, 0.17, 0.36, 0xd8262c, { at: [0, 0.085, 0], rund: 0.03, art: 'glanz' }).kasten(0.38, 0.12, 0.05, 0xb81f25, { at: [0, 0.2, -0.165], rund: 0.02, art: 'glanz' }),
};
export const ED_DINGE = Object.keys(DINGE);

let stoffe = null;
/**
 * Materialien wie bei den Mitbringseln, aber eigene: Im Lokal ist es heller als draußen, dazu gibt es hier einen Faktor (hell).
 * Es sind dieselben Programme, also muss die Grafikkarte nichts neu übersetzen.
 */
const stoff = () => (stoffe ??= {
  matt: W.std({ vertexColors: true, roughness: 0.82 }),
  glanz: W.std({ vertexColors: true, roughness: 0.34 }),
  licht: W.basic({ vertexColors: true }),
  glas: W.std({ color: 0xe8f4ff, roughness: 0.08, transparent: true, opacity: 0.24, depthWrite: false }),
});
export function hell(k) {
  const s = stoff();
  s.matt.color.setScalar(k);
  s.glanz.color.setScalar(k);
}

export function buildEdDing(name) {
  const b = new Bau();
  DINGE[name](b);
  return netze('Ed Debevic’s: ' + name, b, stoff());
}

/** Papierhut, so weit, dass er über seine Cap passt: ein Schiffchen, vorn und hinten die Schrift (karte: die Leinwand des Lokals, feld: [u0, v0, u1, v1]). Ursprung: Mitte des Rands. */
export const HUT = { a: 0.158, b: 0.156, h: 0.125 };
export function buildPapierhut(karte, [u0, v0, u1, v1]) {
  const P = [];
  const UV = [];
  const I = [];
  const n = 48;
  const { a, b, h } = HUT;
  // unten ein Oval, oben schmaler; je halber Umfang einmal die Schrift
  const punkt = (i, oben) => {
    const w = (i / n) * TAU;
    const s = Math.sin(w);
    const c = Math.cos(w);
    return oben ? [a * 0.62 * s, h * (0.9 + 0.22 * c * c), b * 0.98 * c] : [a * s, 0.02 * c * c, b * c];
  };
  for (let i = 0; i <= n; i++) {
    // (die Mitte der Schrift liegt vorn, die der zweiten hinten)
    const q = (((i / n) * 2 + 0.5) % 1 + 1) % 1;
    const naht = i % (n / 2) === n / 4;
    for (const u of naht ? [1, 0] : [q]) for (const oben of [0, 1]) {
      P.push(...punkt(i, oben));
      UV.push(u0 + (u1 - u0) * u, oben ? v1 : v0);
    }
  }
  const spalte = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const naht = i % (n / 2) === n / 4;
    spalte.push([k, naht ? k + 1 : k]);
    k += naht ? 2 : 1;
  }
  for (let i = 0; i < n; i++) {
    const [p, q] = [spalte[i][1] * 2, spalte[i + 1][0] * 2];
    I.push(p, q, p + 1, q, q + 1, p + 1);
  }
  // oben die Falte: vom Rand zur Mitte hinunter
  const mitte = P.length / 3;
  P.push(0, h * 0.84, 0);
  UV.push(u0 + (u1 - u0) * 0.05, (v0 + v1) / 2);
  const rand = P.length / 3;
  for (let i = 0; i <= n; i++) {
    P.push(...punkt(i, 1));
    UV.push(u0 + (u1 - u0) * 0.05, (v0 + v1) / 2);
  }
  for (let i = 0; i < n; i++) I.push(rand + i, rand + i + 1, mitte);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const hut = new THREE.Mesh(g, W.std({ map: karte, roughness: 0.9 }));
  hut.name = 'Papierhut';
  hut.castShadow = true;
  return hut;
}

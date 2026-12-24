// Was in einer Scambetrugstüte steckt (data-funde.js SCAMTUETE, ding): Mini Adam packt sie am Stand aus (game/marktkauf.js,
// scenes/marktkauf.js). „Zu der Scambetrugstüte gehört aber auch das Unboxing“ (der Besitzer am 24.12.2026). Alles davon war
// wirklich in einer von Adams Tüten, die Quellen stehen in den Daten. Rahmen und Maße: mitbringsel.js, Werkzeug:
// mitbringsel-bau.js.
import * as THREE from 'three';
import { Bau, F, TAU, eck, fragezeichen, papiertuete, rund, stern, ton, verforme } from './mitbringsel-bau.js';

const PAPPE = 0xc9a171;
const FELL = 0x9a6438;
const KAKTUS = 0x4f9a4a;

/** Ein Plüschgesicht auf einer flachen Stelle: Augen, Backen, Mund; s: Maßstab, vorn bei z = 0. */
function lacht(b, s, o) {
  const g = new Bau();
  for (const q of [-1, 1]) {
    g.kugel(0.115 * s, F.schwarz, { at: [q * 0.3 * s, 0.1 * s, 0], s: [1, 1.2, 0.5], fein: 12, art: 'glanz' }).kugel(0.036 * s, F.weiss, { at: [(q * 0.3 + 0.04) * s, 0.16 * s, 0.05 * s], fein: 7 });
    g.kugel(0.1 * s, 0xf08a9a, { at: [q * 0.52 * s, -0.12 * s, -0.02 * s], s: [1.1, 0.7, 0.3], fein: 10 });
  }
  g.schnur([[-0.2, -0.12], [-0.1, -0.23], [0.1, -0.23], [0.2, -0.12]].map(([x, y]) => [x * s, y * s, 0.02 * s]), 0.035 * s, F.schwarz, { stuecke: 14 });
  return b.dazu(g, o);
}

export const SCAM_DINGE = {
  // „ein komplettes Headset“: Bügel, zwei Muscheln, Mikrofon
  headset: (b) => {
    const g = new Bau();
    const bogen = (r, n = 9) => Array.from({ length: n }, (_, i) => { const a = -1.42 + (2.84 * i) / (n - 1); return [Math.sin(a) * r, Math.cos(a) * r, 0]; });
    g.strang(bogen(0.083), () => 0.0072, 0xe6e8ec, { stuecke: 36, art: 'glanz' }).strang(bogen(0.074).slice(2, 7), (t) => 0.0088 * Math.sin(Math.PI * (0.18 + t * 0.64)), 0x4a4d58, { stuecke: 24 });
    for (const s of [-1, 1]) {
      g.rolle(0.034, 0.034, 0.021, 0xe6e8ec, { at: [s * 0.084, 0.0, 0], rot: [0, 0, -s * Math.PI / 2], s: [1.12, 1, 1], fein: 26, art: 'glanz' });
      g.ring(0.0245, 0.0105, 0x5a5e6a, { at: [s * 0.0785, 0, 0], rot: [0, Math.PI / 2, 0], s: [1, 1.12, 1], fein: 26 });
      g.rolle(0.021, 0.018, 0.005, 0x4fae5a, { at: [s * 0.104, 0, 0], rot: [0, 0, -s * Math.PI / 2], fein: 22, art: 'glanz' });
    }
    g.strang([[-0.098, -0.024, 0.012], [-0.092, -0.056, 0.036], [-0.058, -0.07, 0.062], [-0.024, -0.066, 0.072]], () => 0.0036, 0x2a2c33, { stuecke: 18, fein: 8 }).kugel(0.0115, 0x4a4d58, { at: [-0.018, -0.065, 0.073], s: [1.3, 1, 1], fein: 12 });
    g.schnur([[0.092, -0.036, 0], [0.094, -0.066, 0.008], [0.07, -0.086, 0.014], [0.04, -0.078, 0.01], [0.052, -0.06, 0.006], [0.078, -0.078, 0.004]], 0.0026, 0x2a2c33, { stuecke: 34 });
    return b.dazu(g, { at: [0, 0.095, 0], rot: [0, -0.42, 0] });
  },

  // „das Gegenteil von einem iPhone“: zusammengelegt, rot und weiß kariert
  tischdecke: (b) => {
    const g = new Bau();
    const [rot, hell, weiss] = [0xc9302c, 0xe58a82, F.papier];
    for (let k = 0; k < 4; k++) g.kasten(0.2 - k * 0.001, 0.0125, 0.142, k % 2 ? 0xf3e4da : weiss, { at: [0, k * 0.0135, 0], rund: 0.006 });
    // die Karos liegen auf der obersten Lage und hängen vorn ein Stück herunter
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 6; j++) {
        const farbe = i % 2 && j % 2 ? rot : i % 2 || j % 2 ? hell : weiss;
        g.kasten(0.0208, 0.003, 0.022, farbe, { at: [-0.0835 + i * 0.0209, 0.0475, -0.0565 + j * 0.0226], rund: 0.0008 });
      }
      g.kasten(0.0208, 0.05, 0.003, i % 2 ? hell : weiss, { at: [-0.0835 + i * 0.0209, 0.021, 0.0715], rund: 0.0008 }).kasten(0.0208, 0.018, 0.0034, i % 2 ? rot : hell, { at: [-0.0835 + i * 0.0209, 0.021, 0.0718], rund: 0.0008 });
    }
    return b.dazu(g, { at: [0, 0.052, 0], rot: [0.68, 0, 0] });
  },

  // für die Kamera, die hat es nötig
  reiniger: (b) => {
    b.dreh([[0, 0], [0.036, 0], [0.04, 0.006], [0.04, 0.095], [0.034, 0.118], [0.017, 0.134], [0.015, 0.146]], (x, y) => (y > 0.09 ? 0x9fdcf2 : 0x5ab4dc), { fein: 30, s: [1, 1, 0.72], art: 'glanz' });
    b.platte(eck(0.056, 0.064, 0, 0.05), 0.003, F.papier, { at: [0, 0, 0.0285], rot: [0, 0, 0], fase: 0.001 });
    b.platte(stern(0.02, 0.0065, 4), 0.004, F.gelb, { at: [-0.004, 0.054, 0.0305], fase: 0.0006 }).platte(stern(0.0095, 0.003, 4), 0.004, F.weiss, { at: [0.0155, 0.068, 0.0305], fase: 0 }).platte(stern(0.0085, 0.0028, 4), 0.004, 0x5ab4dc, { at: [0.0165, 0.038, 0.0305], fase: 0 });
    // Sprühkopf mit Abzug
    b.rolle(0.0165, 0.0165, 0.018, F.rot, { at: [0, 0.142, 0], fein: 20, art: 'glanz' }).kasten(0.072, 0.026, 0.024, F.weiss, { at: [-0.012, 0.176, 0], rund: 0.008, art: 'glanz' }).kasten(0.012, 0.02, 0.02, F.rot, { at: [-0.052, 0.177, 0], rund: 0.003, art: 'glanz' });
    b.strang([[-0.024, 0.164, 0], [-0.034, 0.148, 0], [-0.031, 0.128, 0]], (t) => 0.0055 - t * 0.001, F.rot, { stuecke: 9, fein: 8, art: 'glanz' });
    for (let i = 0; i < 9; i++) b.kugel(0.0022 + (i % 3) * 0.0009, 0xd8f2fc, { at: [-0.066 - i * 0.0052, 0.177 + Math.sin(i * 2.1) * i * 0.0026, Math.cos(i * 1.7) * 0.008], fein: 7, art: 'glanz' });
    return b;
  },

  // dunkel mit weißen Enden, dazu Funken (ganz schwarz wäre er vor seinem T-Shirt nicht zu sehen)
  zauberstab: (b) => {
    b.dazu(new Bau().rolle(0.0095, 0.0092, 0.03, F.weiss, { at: [0, -0.12, 0], fein: 18, art: 'glanz' }).rolle(0.0092, 0.0086, 0.18, 0x4b3a78, { at: [0, -0.09, 0], fein: 18, art: 'glanz' }).rolle(0.0086, 0.0082, 0.03, F.weiss, { at: [0, 0.09, 0], fein: 18, art: 'glanz' }), { at: [0, 0.095, 0], rot: [0, 0, -0.72] });
    for (const [x, y, r, w] of [[0.088, 0.2, 0.026, 0.2], [0.118, 0.158, 0.013, 0.7], [0.052, 0.214, 0.012, 0.1], [0.106, 0.228, 0.01, 0.5], [0.03, 0.186, 0.0075, 0.4]]) b.platte(stern(r, r * 0.36, 4), 0.004, r > 0.02 ? 0xffe27a : 0xfff3b8, { at: [x, y, 0.012], rot: [0, 0, w], fase: 0, art: 'licht' });
    return b;
  },

  // eine Kugel, aber kein Baum
  weihnachtskugel: (b) => {
    b.kugel(0.082, F.rot, { at: [0, 0.082, 0], fein: 40, art: 'glanz' });
    for (const [y, r] of [[0.02, 0.0036], [-0.02, 0.0036]]) b.ring(Math.sqrt(0.082 ** 2 - y * y), r, F.gold, { at: [0, 0.082 + y, 0], rot: [Math.PI / 2, 0, 0], fein: 44, art: 'glanz' });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      b.platte(stern(0.0125, 0.0055), 0.004, F.weiss, { at: [Math.sin(a) * 0.0825, 0.082, Math.cos(a) * 0.0825], rot: [0, a, 0], fase: 0.0006 });
    }
    b.dreh([[0, 0], [0.0195, 0], [0.0205, 0.004], [0.0185, 0.018], [0, 0.02]], F.gold, { at: [0, 0.158, 0], fein: 22, art: 'glanz' }).ring(0.0095, 0.0022, F.gold, { at: [0, 0.186, 0], fein: 20, art: 'glanz' });
    return b.schnur([[0, 0.194, 0], [-0.016, 0.215, 0], [0, 0.238, 0], [0.016, 0.215, 0], [0, 0.194, 0]], 0.0018, F.rot, { stuecke: 24 });
  },

  // aus Pappe, eine Stunde Probe getragen
  krone: (b) => {
    const [r, h, n] = [0.088, 0.062, 10];
    // ein Reif aus Pappe, je Zacke drei Knicke
    const wand = (aussen) => {
      const pos = [];
      const auf = (i, y) => { const a = (i / (n * 2)) * TAU; const q = (r + (aussen ? 0.0012 : -0.0012)) * (1 + y * 0.9); return [Math.sin(a) * q, y, Math.cos(a) * q]; };
      const drei = (p, q, s) => pos.push(...(aussen ? [p, q, s] : [p, s, q]).flat());
      for (let i = 0; i < n * 2; i++) {
        const [u0, u1] = [i % 2 ? h * 1.72 : h, i % 2 ? h : h * 1.72];
        drei(auf(i, 0), auf(i + 1, 0), auf(i + 1, u1));
        drei(auf(i, 0), auf(i + 1, u1), auf(i, u0));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      return g;
    };
    const g = new Bau();
    g.form(wand(true), F.gold).form(wand(false), ton(F.gold, 0.82));
    for (let i = 0; i < n; i++) {
      const [a, a2] = [((i * 2 + 1) / (n * 2)) * TAU, (i / n) * TAU];
      g.kugel(0.0082, F.weiss, { at: [Math.sin(a) * r * 1.1, h * 1.74, Math.cos(a) * r * 1.1], fein: 10 });
      g.platte(i % 2 ? rund(0.0105) : [[0, 0.0145], [0.0105, 0], [0, -0.0145], [-0.0105, 0]], 0.003, [F.rot, F.blau, F.gruen][i % 3], { at: [Math.sin(a) * r * 1.035, h * 0.56, Math.cos(a) * r * 1.035], rot: [-0.08, a, 0], fase: 0.0005 });
      g.kugel(0.0045, F.rot, { at: [Math.sin(a2) * r * 1.02, h * 0.2, Math.cos(a2) * r * 1.02], s: [1, 1, 0.6], fein: 8 });
    }
    return b.dazu(g, { at: [0, 0.03, 0], rot: [0.2, 0.157, 0.06] });
  },

  // aus dem Retourenautomaten: Er leuchtet, das ist mehr als erwartet
  ledstreifen: (b) => {
    const g = new Bau();
    const auf = (i, n = 60) => { const a = (i / n) * TAU * 2.6; const r = 0.036 + (i / n) * 0.05; return [Math.sin(a) * r, Math.cos(a) * r, 0]; };
    g.schnur(Array.from({ length: 61 }, (_, i) => auf(i)), 0.0068, 0xf3f1ea, { stuecke: 150 });
    const ende = auf(60);
    g.schnur([ende, [ende[0] - 0.012, ende[1] - 0.03, 0.006], [ende[0] - 0.045, ende[1] - 0.052, 0.012]], 0.0062, 0xf3f1ea, { stuecke: 14 });
    for (let i = 1; i < 30; i++) {
      const [x, y] = auf(i * 2);
      g.kugel(0.0064, new THREE.Color().setHSL(((i / 30) * 1.6) % 1, 1, 0.5).getHex(), { at: [x, y, 0.0062], s: [1, 1, 0.55], fein: 9, art: 'licht' });
    }
    // Kästchen mit drei Knöpfen
    g.kasten(0.052, 0.032, 0.012, F.weiss, { at: [ende[0] - 0.066, ende[1] - 0.062, 0.014], rot: [0, 0, 0.3], rund: 0.004, art: 'glanz' });
    for (const [i, c] of [F.rot, 0x4fae5a, F.blau].entries()) g.kugel(0.0048, c, { at: [ende[0] - 0.08 + i * 0.0135, ende[1] - 0.0664 + i * 0.0042, 0.0205], s: [1, 1, 0.5], fein: 9, art: 'glanz' });
    return b.dazu(g, { at: [0, 0.095, 0], rot: [-0.1, 0, 0] });
  },

  // „lediglich so groß“ ist die Figur. Der Karton nicht
  riesenbox: (b) => {
    const [w, h, d] = [0.236, 0.2, 0.085];
    b.kasten(w, h, 0.004, ton(PAPPE, 0.62), { at: [0, h / 2, -d / 2], rund: 0.001 });
    for (const s of [-1, 1]) b.kasten(0.005, h, d, 0x6b4bb0, { at: [(s * w) / 2, h / 2, 0], rund: 0.001 }).kasten(w, 0.005, d, 0x6b4bb0, { at: [0, s > 0 ? h : 0, 0], rund: 0.001 });
    // vorn ein Rahmen, dahinter viel Luft
    for (const s of [-1, 1]) b.kasten(0.022, h, 0.005, 0x7d5cc4, { at: [s * (w / 2 - 0.011), h / 2, d / 2], rund: 0.001 });
    b.kasten(w, 0.026, 0.005, 0x7d5cc4, { at: [0, 0.013, d / 2], rund: 0.001 }).kasten(w, 0.036, 0.005, 0x7d5cc4, { at: [0, h - 0.018, d / 2], rund: 0.001 });
    for (let i = 0; i < 5; i++) b.platte(stern(0.0105, 0.0045), 0.004, F.gelb, { at: [-0.084 + i * 0.042, h - 0.018, d / 2 + 0.003], fase: 0.0005 });
    for (let i = 0; i < 12; i++) b.kugel(0.0024, 0xf3e2c0, { at: [-0.082 + (i % 6) * 0.033, 0.075 + Math.floor(i / 6) * 0.05 + (i % 2) * 0.014, -d / 2 + 0.003], s: [1, 1, 0.3], fein: 7 });
    // die Figur: keine drei Zentimeter, auf einem Podest
    b.rolle(0.016, 0.014, 0.008, F.gold, { at: [0, 0.028, 0.006], fein: 18, art: 'glanz' });
    b.kapsel(0.0062, 0.008, F.rot, { at: [0, 0.046, 0.006], fein: 10 }).kugel(0.0072, F.haut, { at: [0, 0.0605, 0.006], fein: 12 }).kugel(0.0075, 0x5a3a22, { at: [0, 0.0628, 0.0045], s: [1, 0.8, 1], fein: 10 });
    for (const s of [-1, 1]) b.kugel(0.0011, F.schwarz, { at: [s * 0.0026, 0.0605, 0.0131], fein: 6 }).kapsel(0.0021, 0.008, F.rot, { at: [s * 0.0085, 0.051, 0.006], rot: [0, 0, s * 2.4], fein: 7 });
    return b.kasten(w - 0.046, h - 0.064, 0.002, 0xffffff, { at: [0, 0.026 + (h - 0.062) / 2, d / 2 - 0.001], rund: 0.0005, art: 'glas' });
  },

  // „Warum ist es da? Was will es hier?“ Man weiß es nicht
  irgendwas: (b) => {
    b.form(new THREE.TorusKnotGeometry(0.044, 0.0135, 120, 14, 2, 3), (x, y) => (Math.sin(Math.atan2(y, x) * 4) > 0 ? 0x35b0a8 : 0x2a8f94), { at: [0, 0.1, 0], art: 'glanz' });
    // eine Feder mit einem Ball, ein Saugnapf, eine Kurbel und ein Propeller
    b.schnur(Array.from({ length: 41 }, (_, i) => [0.036 + Math.cos(i * 0.785) * 0.0095, 0.142 + i * 0.0013, Math.sin(i * 0.785) * 0.0095]), 0.0018, 0xcfd3d6, { stuecke: 160, art: 'glanz' }).kugel(0.0145, F.rosa, { at: [0.036, 0.205, 0], fein: 16, art: 'glanz' });
    b.dreh([[0, 0.028], [0.008, 0.026], [0.01, 0.012], [0.034, 0], [0.032, 0.0035], [0.007, 0.009]].reverse(), F.rot, { at: [-0.005, 0.018, 0.004], fein: 24, art: 'glanz' });
    b.strang([[-0.05, 0.1, 0], [-0.084, 0.102, 0], [-0.088, 0.128, 0]], () => 0.0042, 0xcfd3d6, { stuecke: 14, fein: 9, art: 'glanz' }).kapsel(0.0085, 0.022, F.gelb, { at: [-0.088, 0.146, 0], fein: 12, art: 'glanz' });
    for (let i = 0; i < 3; i++) b.kugel(0.017, F.gelb, { at: [0.074 + Math.cos(i * 2.094 + 0.4) * 0.017, 0.086 + Math.sin(i * 2.094 + 0.4) * 0.017, 0.022], rot: [0.5, 0, i * 2.094 + 0.4], s: [1, 0.42, 0.16], fein: 12 });
    b.kugel(0.0062, F.rot, { at: [0.074, 0.086, 0.025], fein: 10, art: 'glanz' }).strang([[0.05, 0.09, 0.008], [0.074, 0.086, 0.02]], () => 0.0036, 0xcfd3d6, { stuecke: 4, fein: 8 });
    // und es schaut einen an
    return b.kugel(0.0155, 0xffffff, { at: [-0.004, 0.104, 0.024], fein: 18, art: 'glanz' }).kugel(0.0078, F.schwarz, { at: [0.0005, 0.1015, 0.0365], s: [1, 1, 0.5], fein: 12, art: 'glanz' });
  },

  // sieht aus wie eine Backform, der Chat wusste es besser
  eiswuerfelform: (b) => {
    const g = new Bau();
    g.kasten(0.232, 0.026, 0.128, 0x5ab4dc, { at: [0, 0.013, 0], rund: 0.008 }).kasten(0.244, 0.005, 0.14, 0x7cc7ee, { at: [0, 0.025, 0], rund: 0.002 });
    for (let i = 0; i < 8; i++) {
      const [x, z] = [-0.0825 + (i % 4) * 0.055, i < 4 ? -0.029 : 0.029];
      const form = i % 2 ? rund(0.0205) : stern(0.0245, 0.0145);
      g.platte(form.map(([p, q]) => [p * 1.12, q * 1.12]), 0.003, 0x3f8fc0, { at: [x, 0.027, z], rot: [-Math.PI / 2, 0, 0], fase: 0 });
      // zwei Eiswürfel schauen schon heraus
      g.platte(form.map(([p, q]) => [p * 0.94, q * 0.94]), 0.016, 0xe6f6fd, { at: [x, 0.029 + (i === 1 || i === 6 ? 0.012 : 0), z], rot: [-Math.PI / 2 + (i === 1 ? 0.3 : 0), 0, 0], fase: 0.004, art: 'glanz' });
    }
    return b.dazu(g, { at: [0, 0.055, 0.005], rot: [0.85, 0, 0] });
  },

  // den ganzen Stream lang vergessen, dass er ihn dabeihat
  bumerang: (b) => {
    const g = new Bau();
    const [punkte, dick] = [[[-0.118, -0.04, 0], [-0.086, 0.012, 0], [-0.044, 0.062, 0], [0, 0.084, 0], [0.044, 0.062, 0], [0.086, 0.012, 0], [0.118, -0.04, 0]], (t) => 0.0155 + 0.0065 * Math.sin(Math.PI * t)];
    g.strang(punkte, dick, 0xc8874a, { stuecke: 72, fein: 18, s: [1, 1, 0.42], art: 'glanz' });
    // an beiden Enden drei gemalte Ringe
    const bahn = new THREE.CatmullRomCurve3(punkte.map((v) => new THREE.Vector3(...v)));
    for (const [k, c] of [F.rot, F.gold, F.rot].entries()) {
      for (const t0 of [0.075 + k * 0.034, 0.891 - k * 0.034]) g.strang([0, 0.5, 1].map((q) => bahn.getPointAt(t0 + q * 0.034).toArray()), (t) => dick(t0 + t * 0.034) + (k === 1 ? 0.0027 : 0.0018), c, { stuecke: 5, fein: 18, s: [1, 1, 0.42], art: 'glanz' });
    }
    g.platte(stern(0.0125, 0.0056), 0.004, F.papier, { at: [0, 0.082, 0.0085], fase: 0.0006 });
    b.dazu(g, { at: [0, 0.075, 0], rot: [0, 0, 0.12] });
    // er kommt ja zurück
    for (const [r, a0] of [[0.142, 0.75], [0.158, 0.9]]) b.schnur(Array.from({ length: 7 }, (_, i) => { const a = a0 + (i / 6) * 0.75; return [Math.sin(a) * r, 0.05 + Math.cos(a) * r, -0.004]; }), 0.0018, F.weiss, { stuecke: 18 });
    return b;
  },

  // „Eine Bag in the Bag“
  tuetentuete: (b) => {
    papiertuete(b, 0.166, 0.15, 0.09, 0xe9b84a, { zacken: 7 });
    fragezeichen(b, 0.092, 0x2c4a8c, { at: [0, 0.026, 0.0475] });
    const klein = new Bau();
    papiertuete(klein, 0.104, 0.12, 0.05, F.papier, { zacken: 6 });
    fragezeichen(klein, 0.06, F.rot, { at: [0, 0.05, 0.0275] });
    return b.dazu(klein, { at: [0.008, 0.098, 0], rot: [0, 0.12, -0.12] });
  },

  // aus dem Greifautomaten, sein Name ist nicht überliefert
  baer: (b) => {
    b.kugel(0.054, FELL, { at: [0, 0.046, 0], s: [1, 1.06, 0.9], fein: 24 }).kugel(0.036, 0xe0bc8c, { at: [0, 0.044, 0.024], s: [1, 1.12, 0.75], fein: 18 });
    b.kugel(0.047, FELL, { at: [0, 0.135, 0.002], fein: 24 }).kugel(0.0225, 0xe0bc8c, { at: [0, 0.121, 0.038], s: [1.15, 0.85, 0.9], fein: 16 }).kugel(0.0072, F.schwarz, { at: [0, 0.13, 0.0575], s: [1.3, 0.9, 0.8], fein: 10, art: 'glanz' });
    b.schnur([[-0.0095, 0.115, 0.057], [0, 0.111, 0.0595], [0.0095, 0.115, 0.057]], 0.0016, F.schwarz, { stuecke: 8 });
    for (const s of [-1, 1]) {
      b.kugel(0.0185, FELL, { at: [s * 0.036, 0.172, -0.002], s: [1, 1, 0.55], fein: 14 }).kugel(0.0115, 0xe0bc8c, { at: [s * 0.036, 0.172, 0.006], s: [1, 1, 0.4], fein: 12 });
      b.kugel(0.0062, F.schwarz, { at: [s * 0.0175, 0.143, 0.0425], fein: 12, art: 'glanz' }).kugel(0.0019, F.weiss, { at: [s * 0.0175 + 0.0018, 0.1452, 0.048], fein: 6 });
      b.kapsel(0.0165, 0.036, FELL, { at: [s * 0.053, 0.066, 0.016], rot: [0.55, 0, s * 0.62], fein: 14 }).kapsel(0.0205, 0.028, FELL, { at: [s * 0.036, 0.008, 0.04], rot: [1.35, 0, s * 0.35], fein: 14 }).kugel(0.0165, 0xe0bc8c, { at: [s * 0.0445, 0.008, 0.0715], s: [1, 1.1, 0.4], fein: 12 });
    }
    // sein Namensschild
    b.schnur([[-0.03, 0.095, 0.036], [0, 0.086, 0.046], [0.03, 0.095, 0.036]], 0.0019, F.rot, { stuecke: 12 }).platte(eck(0.042, 0.036, 0, 0), 0.0025, F.papier, { at: [0, 0.066, 0.0535], rot: [-0.1, 0, 0], fase: 0.0005 });
    return fragezeichen(b, 0.0275, F.rot, { at: [0, 0.0525, 0.0555], rot: [-0.1, 0, 0] });
  },

  // von einer Stadtführung in Chemnitz
  spuelmittel: (b) => {
    b.dreh([[0, 0], [0.036, 0], [0.041, 0.006], [0.0415, 0.05], [0.036, 0.078], [0.0385, 0.105], [0.034, 0.128], [0.0155, 0.142], [0.0145, 0.152]], 0x7ac24a, { fein: 32, s: [1, 1, 0.66], art: 'glanz' });
    b.rolle(0.0165, 0.0155, 0.018, F.weiss, { at: [0, 0.15, 0], fein: 18, art: 'glanz' }).rolle(0.0075, 0.0058, 0.016, 0x2f8049, { at: [0, 0.167, 0], fein: 14, art: 'glanz' });
    // Etikett: ein blanker Teller mit einem Funkeln
    b.platte(eck(0.058, 0.066, 0, 0.044), 0.003, F.papier, { at: [0, 0, 0.0272], fase: 0.001 });
    b.platte(rund(0.0215), 0.004, 0x9fd4ec, { at: [0, 0.045, 0.029], fase: 0.0006 }).platte(rund(0.0135), 0.0052, F.weiss, { at: [0, 0.045, 0.029], fase: 0.0006 }).platte(stern(0.0105, 0.0035, 4), 0.007, F.gelb, { at: [0.0165, 0.064, 0.029], fase: 0 });
    for (const [x, y, z, r] of [[0.03, 0.184, 0.01, 0.0125], [-0.026, 0.192, 0.004, 0.0085], [0.052, 0.158, 0.014, 0.0075], [0.012, 0.21, -0.004, 0.0062], [-0.048, 0.166, 0.01, 0.0052]]) b.kugel(r * 0.2, 0xffffff, { at: [x - r * 0.35, y + r * 0.4, z + r * 0.75], fein: 7 }).kugel(r, 0xd8f2fc, { at: [x, y, z], fein: 16, art: 'glas' });
    return b;
  },

  // „einen fröhlichen Kaktus von der Kaktus“
  kaktus: (b) => {
    b.dreh([[0, 0], [0.036, 0], [0.047, 0.044], [0.053, 0.045], [0.053, 0.058], [0.045, 0.058], [0.043, 0.05]], 0xc9622e, { fein: 28 }).rolle(0.0435, 0.0435, 0.004, 0x6b472b, { at: [0, 0.048, 0], fein: 26 });
    const glied = (pts, dick, n) => {
      b.strang(pts, dick, KAKTUS, { stuecke: n, fein: 22 });
    };
    glied([[0, 0.045, 0], [0, 0.1, 0], [0, 0.152, 0], [0, 0.182, 0]], (t) => 0.0375 * Math.sqrt(Math.max(0.12, 1 - Math.max(0, t - 0.68) ** 2 * 8.4)), 30);
    glied([[-0.03, 0.1, 0], [-0.064, 0.1, 0], [-0.077, 0.115, 0], [-0.077, 0.148, 0]], () => 0.0155, 20);
    glied([[0.03, 0.118, 0], [0.062, 0.118, 0], [0.074, 0.132, 0], [0.074, 0.172, 0]], () => 0.0155, 20);
    // Stacheln aus Garn, ein Kreuzstich neben dem anderen
    for (let i = 0; i < 18; i++) {
      const a = (i % 6) * (TAU / 6) + 0.52 + Math.floor(i / 6) * 0.3;
      const y = 0.075 + Math.floor(i / 6) * 0.04;
      if (Math.abs(Math.sin(a)) < 0.55 && Math.cos(a) > 0 && y > 0.09) continue;
      for (const q of [-1, 1]) b.kasten(0.0018, 0.0095, 0.0018, 0xe9f4d8, { at: [Math.sin(a) * 0.0382, y, Math.cos(a) * 0.0382], rot: [0, a, q * 0.8], rund: 0.0005 });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.kasten(0.0018, 0.0085, 0.0018, 0xe9f4d8, { at: [s * 0.0755, 0.122 + i * 0.017 + (s > 0 ? 0.012 : 0), 0.016], rot: [0, 0, i % 2 ? 0.8 : -0.8], rund: 0.0005 });
    // eine Blüte obendrauf und das fröhliche Gesicht
    for (let i = 0; i < 6; i++) b.kugel(0.0115, F.rosa, { at: [Math.cos((i / 6) * TAU) * 0.0125, 0.2, Math.sin((i / 6) * TAU) * 0.0125], s: [1, 0.55, 1], fein: 10 });
    b.kugel(0.0082, F.gelb, { at: [0, 0.206, 0], fein: 10 });
    return lacht(b, 0.05, { at: [0, 0.137, 0.0365] });
  },

  // genau eins, in Papier gedreht
  bonscher: (b) => {
    const g = new Bau();
    const kern = verforme(new THREE.SphereGeometry(0.05, 48, 30), (v) => v.applyAxisAngle(new THREE.Vector3(1, 0, 0), (1.5 * v.x) / 0.05));
    g.form(kern, (x, y, z) => { const a = Math.atan2(y, z) + (1.5 * x) / 0.05; return Math.floor((((a / TAU) % 1) + 2) * 12) % 2 ? F.rot : F.weiss; }, { s: [1.12, 1, 1], art: 'glanz' });
    // die gedrehten Enden, fächerförmig gefaltet
    for (const s of [-1, 1]) {
      const zipfel = verforme(new THREE.CylinderGeometry(0.043, 0.0085, 0.052, 40, 6, true), (v) => {
        const t = (v.y + 0.026) / 0.052;
        const k = 1 + 0.28 * t * Math.sin(Math.atan2(v.z, v.x) * 9);
        v.set(v.x * k, v.y, v.z * k * 0.55);
      });
      const innen = zipfel.clone();
      const ix = innen.index.array;
      for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
      innen.computeVertexNormals();
      const farbe = (x, y, z) => (Math.sin(Math.atan2(z, x) * 9) > 0 ? 0xf6b8b0 : F.weiss);
      for (const teil of [zipfel, innen]) g.form(teil, farbe, { at: [s * 0.082, 0, 0], rot: [0, 0, -s * Math.PI / 2], art: 'glanz' });
      g.ring(0.0092, 0.0034, F.gold, { at: [s * 0.0565, 0, 0], rot: [0, Math.PI / 2, 0], fein: 18, art: 'glanz' });
    }
    return b.dazu(g, { at: [0, 0.075, 0], rot: [0.2, 0.15, 0.16] });
  },
};

/** Wie er es hält (mitbringsel.js haltVon). */
export const SCAM_HALT = {
  headset: { halb: 0.108, tief: 0.05 }, tischdecke: { halb: 0.11, tief: 0.04 }, reiniger: { halb: 0.044, tief: 0.05 }, zauberstab: { halb: 0.045, tief: 0.0 },
  weihnachtskugel: { halb: 0.085, tief: 0.05 }, krone: { halb: 0.095, tief: 0.02 }, ledstreifen: { halb: 0.09, tief: 0.05 }, riesenbox: { halb: 0.124, tief: 0.05 },
  irgendwas: { halb: 0.06, tief: 0.03 }, eiswuerfelform: { halb: 0.125, tief: 0.04 }, bumerang: { halb: 0.1, tief: 0.02 }, tuetentuete: { halb: 0.087, tief: 0.05 },
  baer: { halb: 0.066, tief: 0.03 }, spuelmittel: { halb: 0.045, tief: 0.05 }, kaktus: { halb: 0.052, tief: 0.02 }, bonscher: { halb: 0.075, tief: 0.04 },
};

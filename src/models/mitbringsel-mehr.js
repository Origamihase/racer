// Die Waren, die am 26.12.2026 mit dem Menü beim Mitleidskauf dazukamen (der Eigentümer: „oder Crêpe“ und „erweitere gerne die
// Auswahl mit der Hilfe des Wissensarchiv“). Jede gehört zu einem Eintrag in data-funde.js EINKAEUFE und einer Szene in
// data-platzladen.js LADEN_SZENE. Rahmen und Werkzeug wie in mitbringsel-laden.js.
import * as THREE from 'three';
import { folge } from '../zufall.js';
import { Bau, F, TAU, blatt, eck, herz, rund, schale, ton, verforme } from './mitbringsel-bau.js';
import { froschkopf, gekippt, pommes, stiel, waffeltuete } from './mitbringsel-laden.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
/** Tortenstück: die Spitze bei (0, 0), r lang, w Bogen breit, von y = 0 bis h. farbe(y, q): Höhe und Abstand zur Spitze. */
function ecke(b, r, w, h, farbe, o) {
  const form = new THREE.Shape([V2(0, 0), ...Array.from({ length: 13 }, (_, i) => V2(Math.sin((i / 12 - 0.5) * w) * r, Math.cos((i / 12 - 0.5) * w) * r))]);
  const g = new THREE.ExtrudeGeometry(form, { depth: h, bevelEnabled: false, steps: 14 }).rotateX(-Math.PI / 2);
  return b.form(g, (x, y, z) => farbe(y, Math.hypot(x, z)), o);
}
/** Flache Scheibe: ein Teller, sein Boden bei y = 0. */
const teller = (b, r, farbe = F.weiss) => b.dreh([[0, 0], [r * 0.6, 0], [r * 0.98, r * 0.13], [r, r * 0.15], [r * 0.96, r * 0.155], [r * 0.62, r * 0.05], [0, r * 0.045]], farbe, { fein: 44, art: 'glanz' });
/** Zitrone oder Kirschen als flaches Bild auf einem Stoff, s groß, an der Vorderseite bei z. */
function zitrone(b, s, x, y, z) {
  b.platte(rund(s, x, y, 0.74, 20), 0.003, 0xf6d32f, { at: [0, 0, z], rot: [0, 0, 0], fase: 0 });
  for (const q of [-1, 1]) b.platte(rund(s * 0.22, x + q * s * 1.02, y, 0.8, 10), 0.003, 0xf6d32f, { at: [0, 0, z], fase: 0 });
  return b.platte(rund(s * 0.26, x + s * 0.6, y + s * 0.92, 0.5, 10), 0.0034, F.gruen, { at: [0, 0, z], fase: 0 });
}
function kirschen(b, s, x, y, z) {
  for (const q of [-1, 1]) {
    b.platte(rund(s * 0.62, x + q * s * 0.68, y - s * 0.4, 1, 16), 0.003, 0xcf2230, { at: [0, 0, z], fase: 0 });
    b.schnur([[x + q * s * 0.68, y + s * 0.1, z + 0.002], [x + q * s * 0.3, y + s * 0.75, z + 0.002], [x, y + s * 1.2, z + 0.002]], s * 0.09, 0x3c7a35, { stuecke: 5 });
  }
  return b;
}

export const MEHR_DINGE = {
  // Chicago (MZrSvK8ITH8, 17.07.2024). Die Portionen sollen schon auf dem Tresen den Witz erzählen.
  brownie: (b) => {
    const g = teller(new Bau(), 0.146, 0x9de7e2);
    // Ein dickes Stück mit gebrochener Kruste, Schokostücken und glänzenden Fäden aus Schokosoße.
    const rnd = folge(669);
    g.kasten(0.209, 0.082, 0.157, 0x592817, { at: [0, 0.049, 0], rund: 0.012 });
    for (let i = 0; i < 24; i++) {
      const x = (i % 6 - 2.5) * 0.033, z = (Math.floor(i / 6) - 1.5) * 0.037;
      g.kasten(0.034, 0.011, 0.038, i % 3 ? 0x914726 : 0x7d3a25, { at: [x, 0.089, z], rot: [rnd() * 0.12, rnd() * 0.25, 0], rund: 0.002 });
      g.kugel(0.0065, F.schoko, { at: [x + rnd() * 0.018 - 0.009, 0.095, z], fein: 7 });
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.035;
      g.schnur([[x - 0.021, 0.086, -0.077], [x - 0.014, 0.097, -0.048], [x, 0.098, 0], [x + 0.013, 0.098, 0.06], [x + 0.017, 0.087, 0.078], [x + 0.017, 0.048 + rnd() * 0.03, 0.08]], 0.0045, 0x351611, { art: 'glanz' });
    }
    return b.dazu(g, { at: [0, 0.046, 0], rot: [0.34, -0.34, 0] });
  },
  burger: (b) => {
    // Vegetarisch. Die drei Gurkenscheiben hat Adam alle auf einem Fleck gefunden (5:03).
    const r = 0.083;
    b.dreh([[0, 0], [0.065, 0], [r, 0.01], [r, 0.029], [0, 0.03]], F.teig);
    for (let i = 0; i < 11; i++) {
      const a = i * TAU / 11;
      b.kugel(0.031, i % 2 ? 0x8ebe30 : 0x5b9429, { at: [0.064 * Math.sin(a), 0.033, 0.064 * Math.cos(a)], s: [1, 0.33, 1], rot: [0.22, a, i % 2 * 0.3], fein: 10 });
    }
    b.dreh([[0, 0.037], [0.081, 0.037], [0.089, 0.045], [0.086, 0.061], [0.08, 0.066], [0, 0.066]], 0x6a2c15);
    b.rolle(0.084, 0.081, 0.014, 0xe53624, { at: [0, 0.066, 0] });
    for (let i = 0; i < 3; i++) b.rolle(0.028, 0.028, 0.007, 0x87a22a, { at: [-0.025 + i * 0.011, 0.079 + i * 0.006, 0.068], fein: 14 });
    b.dreh([[0, 0.088], [0.082, 0.088], [0.087, 0.098], [0.084, 0.114], [0.07, 0.13], [0.046, 0.141], [0.025, 0.145], [0, 0.146]], (x, y) => y < 0.101 ? 0xffc674 : 0xd78130);
    for (let i = 0; i < 36; i++) {
      const q = Math.sqrt((i + 1) / 36), a = i * 2.4;
      b.kugel(0.0045, 0xffe6a3, { at: [0.078 * q * Math.sin(a), 0.147 - 0.023 * q ** 2.65, 0.078 * q * Math.cos(a)], rot: [0.4 * q, a, 0], s: [0.54, 0.4, 1], fein: 6 });
    }
    return b;
  },
  sundae: (b) => {
    // Kleiner Fußbecher mit Schokosoße, Sahne und Kirsche (eddebevics.com/eds-menu-desserts-1/).
    b.dreh([[0, 0], [0.036, 0], [0.035, 0.005], [0.012, 0.012], [0.01, 0.023], [0.03, 0.036], [0.041, 0.066], [0.041, 0.077], [0, 0.077]], (x, y) => y < 0.036 || y > 0.066 ? 0x9dd8ea : F.weiss, { art: 'glanz' });
    b.kugel(0.039, 0xffe9bd, { at: [0, 0.075, 0], s: [1, 0.85, 1] });
    b.kugel(0.032, F.schoko, { at: [0, 0.096, 0], s: [1, 0.48, 1], art: 'glanz' });
    b.schnur([[0, 0.097, 0.018], [-0.007, 0.091, 0.036], [-0.006, 0.07, 0.041], [0.001, 0.05, 0.037], [0.002, 0.037, 0.029]], 0.005, F.schoko, { art: 'glanz' });
    const sahne = Array.from({ length: 28 }, (_, i) => {
      const r = 0.028 - i * 0.001;
      return [r * Math.sin(i * 0.6), 0.101 + i * 0.0017, r * Math.cos(i * 0.6)];
    });
    b.schnur(sahne, 0.011, F.weiss, { stuecke: 52 });
    return b.kugel(0.016, 0xce112d, { at: [0.009, 0.145, 0.006], art: 'glanz' });
  },

  // --- Bäckerei
  // ein Stück vom Blech: Biskuit, Creme, Erdbeeren unter Tortenguss, ein Klecks Sahne
  erdbeerkuchen: (b) => {
    const g = teller(new Bau(), 0.108, 0xc9dbe8);
    ecke(g, 0.165, 0.86, 0.034, (y) => (y < 0.02 ? 0xe9b565 : 0xfff2d6), { at: [0, 0.007, 0.082] });
    ecke(g, 0.163, 0.84, 0.01, () => 0xd8263a, { at: [0, 0.041, 0.081], art: 'glanz' });
    for (const [x, z, s] of [[0, -0.026, 1], [-0.034, -0.058, 1.08], [0.034, -0.057, 1.05], [0, -0.066, 1.12], [0, 0.012, 0.82], [-0.018, -0.022, 0.8]]) {
      g.form(verforme(new THREE.SphereGeometry(0.017 * s, 16, 12), (v) => v.set(v.x * (1 - v.y * 14), v.y * 1.15, v.z * (1 - v.y * 14))), (px, py, pz) => (Math.sin(Math.atan2(px, pz) * 7) * Math.sin(py * 700) > 0.82 ? 0xf6c667 : 0xe3202f), { at: [x, 0.057, z], art: 'glanz' });
    }
    for (let i = 0; i < 5; i++) g.kugel(0.0145 - i * 0.0024, 0xfaf7ee, { at: [0.004 * Math.sin(i * 2), 0.054 + i * 0.0095, 0.043 + 0.003 * Math.cos(i * 2)], s: [1, 0.72, 1], fein: 14 });
    return b.dazu(g, { at: [0, 0.05, 0.01], rot: [0.62, 0.42, 0] });
  },
  // Lebkuchenherz mit der Kröte, die der Chat in München haben wollte
  kroetenherz: (b) => {
    b.platte(herz(0.2), 0.024, F.lebkuchen, { at: [0, 0.07, 0], fase: 0.007 });
    const rand = herz(0.172, 32);
    for (const [i, [x, y]] of rand.entries()) b.kugel(0.0072, i % 2 ? F.weiss : 0x8fd06a, { at: [x, y + 0.073, 0.0135], s: [1, 1, 0.7], fein: 9 });
    const g = new Bau();
    froschkopf(g, 0.094, 0.014);
    for (const q of [-1, 1]) for (const [x, y] of [[0.24, 0.12], [0.36, 0.06], [0.15, 0.22]]) g.platte(rund(0.0032, q * x * 0.094, y * 0.094 - 0.006), 0.003, 0x509341, { at: [0, 0, 0.0155], fase: 0 });
    b.dazu(g, { at: [0, 0.074, 0] });
    b.platte(herz(0.024, 20), 0.006, F.rot, { at: [0, 0.03, 0.0145], fase: 0.0015 });
    return b.schnur([[-0.052, 0.158, 0], [-0.062, 0.235, 0], [0, 0.285, 0], [0.062, 0.235, 0], [0.052, 0.158, 0]], 0.0042, 0x3f9a4a, { stuecke: 26 });
  },

  // --- Eisdiele: zwei Tüten, und zwar leer
  leerewaffeln: (b) => {
    for (const q of [-1, 1]) {
      const o = { at: [q * 0.022, -0.05, q * 0.006], rot: [0.12, 0, -q * 0.24] };
      waffeltuete(b, 0.046, 0.185, o);
      // innen dunkler, damit man sieht, dass nichts drin ist
      b.dreh([[0, 0.12], [0.028, 0.121], [0.0405, 0.1845]], 0xa9692a, o);
    }
    return b;
  },

  // --- Café
  // zur Ecke gefaltet, auf der Pappe, mit braunen Flecken, Puderzucker und zwei Marzipankartoffeln
  crepemarzipan: (b) => {
    const g = schale(new Bau(), 0.212, 0.172, 0xd8b98a);
    const [r, w] = [0.168, 1.2];
    for (let i = 0; i < 4; i++) ecke(g, r - i * 0.005, w - i * 0.07, 0.0062, (y, q) => (q > r - 0.014 - i * 0.005 ? 0xc07a2c : i % 2 ? 0xe3aa5e : 0xeebb62), { at: [-0.012 + i * 0.002, 0.004 + i * 0.0092, 0.084 - i * 0.002], rot: [0, 0.05 * (i % 2 ? 1 : -1), 0] });
    // was zwischen den Lagen herausquillt
    for (let i = 0; i < 10; i++) {
      const a = (i / 9 - 0.5) * 1.02;
      g.kugel(0.0098, i % 3 ? 0xf7ecc0 : 0xf2dfa4, { at: [-0.01 + Math.sin(a) * 0.159, 0.0205, 0.082 - Math.cos(a) * 0.159], s: [1.25, 0.8, 0.9], fein: 10 });
    }
    // die Flecken von der Platte, darüber der Zucker
    const rnd = folge(31);
    const auf = (weit, breit) => { const [a, q] = [(rnd() - 0.5) * breit, 0.04 + rnd() * weit]; return [-0.006 + Math.sin(a) * q, 0.0382, 0.078 - Math.cos(a) * q]; };
    for (let i = 0; i < 26; i++) g.rolle(1, 1, 0.0006, i % 3 ? 0xc98434 : 0xb06a22, { at: auf(0.1, 0.84), s: [0.0035 + rnd() * 0.0065, 1, 0.003 + rnd() * 0.004], rot: [0, rnd() * 3, 0], fein: 10 });
    for (let i = 0; i < 60; i++) g.kasten(0.0032, 0.0014, 0.0032, F.weiss, { at: auf(0.095, 0.8), rot: [0, rnd() * 3, 0], rund: 0 });
    for (const [x, z] of [[0.076, 0.044], [0.046, 0.062]]) g.kugel(0.0205, (px, py, pz) => (Math.sin(px * 900) * Math.sin(pz * 800) > 0.5 ? 0x8a5a3c : 0x6b4022), { at: [x, 0.022, z], fein: 14 });
    return b.dazu(g, gekippt(0.055, 0.82));
  },
  kaesekuchen: (b) => {
    const g = teller(new Bau(), 0.108, 0xc9dbe8);
    ecke(g, 0.168, 0.82, 0.06, (y, q) => (y < 0.007 || q > 0.1615 ? 0xb57840 : y > 0.0565 ? 0xd49446 : y > 0.052 ? 0xeebc5c : 0xffe6a8), { at: [0, 0.007, 0.084] });
    return b.dazu(g, { at: [0, 0.046, 0.01], rot: [0.5, 0.5, 0] });
  },

  // --- Kiosk: die Tafel aus Zürich, halb aus der Goldfolie
  schokolade: (b) => {
    const g = new Bau();
    g.kasten(0.108, 0.2, 0.012, F.schoko, { at: [0, 0.028, 0], rund: 0.002, art: 'glanz' });
    for (let i = 0; i < 4; i++) for (let k = 3; k < 7; k++) g.kasten(0.0225, 0.0235, 0.008, 0x5e3420, { at: [(i - 1.5) * 0.0258, -0.052 + k * 0.0272, 0.0065], rund: 0.0026, art: 'glanz' });
    // die Folie: ein zerknitterter Rand, darunter das Papier mit dem Berg
    const rnd = folge(12);
    for (let i = 0; i < 12; i++) g.platte([[-0.0062, 0], [0.0062, 0], [0.0045 + rnd() * 0.003, 0.012 + rnd() * 0.013], [-0.0055, 0.01 + rnd() * 0.01]], 0.0012, i % 2 ? F.gold : 0xffd978, { at: [(i - 5.5) * 0.0098, 0.022, 0.0125], rot: [0.32, 0, 0], fase: 0, art: 'glanz' });
    g.kasten(0.118, 0.115, 0.021, 0xb3202e, { at: [0, -0.032, 0], rund: 0.003 });
    g.platte([[-0.05, 0], [-0.022, 0.044], [-0.008, 0.024], [0.012, 0.054], [0.05, 0]], 0.0022, 0x6fa7d6, { at: [0, -0.074, 0.0112], fase: 0 });
    g.platte([[-0.0307, 0.0303], [-0.022, 0.044], [-0.0145, 0.0333], [-0.021, 0.029]], 0.0026, F.weiss, { at: [0, -0.074, 0.0114], fase: 0 }).platte([[0.0007, 0.0372], [0.012, 0.054], [0.0238, 0.0372], [0.0165, 0.041], [0.0105, 0.035]], 0.0026, F.weiss, { at: [0, -0.074, 0.0114], fase: 0 });
    g.kasten(0.12, 0.008, 0.0215, F.gold, { at: [0, 0.0215, 0], rund: 0.001, art: 'glanz' });
    return b.dazu(g, { at: [0, 0.09, 0], rot: [-0.06, 0.26, -0.08] });
  },

  // --- Buchladen: klein und dick, links Französisch, rechts Deutsch
  woerterbuch: (b) => {
    const [w, h, d] = [0.128, 0.176, 0.05];
    const g = new Bau();
    g.kasten(w - 0.004, h - 0.01, d - 0.008, (x, y, z) => (Math.floor(z * 900) % 2 ? 0xf4ecda : 0xe6d3ae), { at: [0.003, 0, 0], rund: 0 });
    for (const q of [-1, 1]) g.kasten(w, h, 0.0045, 0x274a86, { at: [0, 0, q * (d / 2 - 0.002)], rund: 0.0012 });
    g.kasten(0.006, h, d, 0x1f3b6d, { at: [-w / 2 + 0.002, 0, 0], rund: 0.002 });
    const z = d / 2 + 0.001;
    // zwei Sprechblasen in den Farben der beiden Länder
    const blase = (x, y, q, farben, quer) => {
      const [bw, bh] = [0.064, 0.042];
      g.platte([...eck(bw + 0.007, bh + 0.007, x, y)], 0.0024, F.weiss, { at: [0, 0, z], fase: 0 });
      g.platte([[x + q * 0.02, y - bh / 2 - 0.002], [x + q * 0.006, y - bh / 2 - 0.002], [x + q * 0.024, y - bh / 2 - 0.017]].sort((p, r) => q * (p[0] - r[0])), 0.0024, F.weiss, { at: [0, 0, z], fase: 0 });
      for (let i = 0; i < 3; i++) g.platte(quer ? eck(bw, bh / 3, x, y + bh / 3 - (i * bh) / 3) : eck(bw / 3, bh, x - bw / 3 + (i * bw) / 3, y), 0.0024, farben[i], { at: [0, 0, z + 0.0012], fase: 0 });
    };
    blase(-0.014, 0.046, -1, [0x2747a0, F.weiss, 0xd6303a], false);
    blase(0.016, -0.034, 1, [F.schwarz, 0xd6303a, F.gelb], true);
    g.schnur([[0.02, h / 2, 0.006], [0.022, h / 2 + 0.02, 0.01], [0.03, h / 2 + 0.03, 0.02]], 0.0028, F.rot, { stuecke: 8 });
    return b.dazu(g, { at: [0, 0.085, 0], rot: [0.02, 0.42, 0.05] });
  },

  // --- Blumenladen: der spricht alles nach, nur das eine nicht
  plapperkaktus: (b) => {
    const [gruen, hell] = [0x4fae4a, 0x9bdc6c];
    b.dreh([[0, 0], [0.043, 0], [0.056, 0.055], [0.061, 0.056], [0.061, 0.07], [0.053, 0.07], [0.05, 0.062], [0, 0.06]], (x, y) => (y > 0.054 ? 0xe58a4e : 0xcf6d35), { at: [0, -0.02, 0], fein: 36 });
    const rippen = (r, l, o) => {
      const k = verforme(new THREE.CapsuleGeometry(r, l, 10, 40), (v) => { const a = Math.atan2(v.z, v.x); const f = 1 + 0.07 * Math.cos(a * 10); v.set(v.x * f, v.y, v.z * f); });
      return b.form(k, (x, y, z) => (Math.cos(Math.atan2(z, x) * 10) > 0.72 ? hell : gruen), o);
    };
    rippen(0.04, 0.11, { at: [0, 0.125, 0] });
    for (const q of [-1, 1]) {
      rippen(0.0165, 0.02, { at: [q * 0.055, 0.115 + q * 0.012, 0.002], rot: [0, 0, q * 1.25] });
      rippen(0.0165, 0.034, { at: [q * 0.078, 0.147 + q * 0.012, 0.002], rot: [0, 0, -q * 0.12] });
      b.kugel(0.0098, F.weiss, { at: [q * 0.0155, 0.158, 0.037], fein: 14 }).kugel(0.0058, F.schwarz, { at: [q * 0.0148, 0.158, 0.0445], fein: 10, art: 'glanz' });
      b.kugel(0.0062, 0xf39aa6, { at: [q * 0.027, 0.141, 0.0335], s: [1, 0.7, 0.4], fein: 9 });
    }
    // der Mund steht offen: Er plappert
    b.kugel(0.0135, 0x7c1f2a, { at: [0, 0.134, 0.0375], s: [1.1, 0.95, 0.4], fein: 14 }).kugel(0.008, 0xf07a86, { at: [0, 0.129, 0.0405], s: [1.1, 0.6, 0.4], fein: 10 });
    for (let i = 0; i < 6; i++) b.kugel(0.0125, 0xf0569a, { at: [Math.cos((i / 6) * TAU) * 0.0155, 0.224, Math.sin((i / 6) * TAU) * 0.0155], s: [1, 0.6, 1], fein: 10 });
    return b.kugel(0.0098, F.gelb, { at: [0, 0.229, 0], fein: 10 });
  },

  // --- Spielzeugladen: aus blauem Ton, am Band
  okarina: (b) => {
    const g = new Bau();
    const koerper = verforme(new THREE.SphereGeometry(1, 32, 64).rotateZ(Math.PI / 2), (v) => v.set(v.x * 0.108, v.y * (0.047 - 0.012 * v.x), v.z * (0.036 - 0.008 * v.x)));
    g.form(koerper, (x) => ((x > -0.06 && x < -0.0509) || (x > 0.0764 && x < 0.0835) ? F.gold : 0x3f74c9), { art: 'glanz' });
    g.dreh([[0.0105, 0], [0.0128, 0.036], [0.0118, 0.058], [0.0085, 0.058], [0.0075, 0.03]], 0x3f74c9, { at: [-0.012, -0.034, 0.004], rot: [Math.PI - 0.1, 0, -0.16], s: [1.5, 1, 0.8], fein: 20, art: 'glanz' });
    // vier Löcher je Hand, sie liegen auf der Wölbung
    for (const [x, y, r] of [[-0.07, 0.012, 0.0058], [-0.046, 0.022, 0.0066], [-0.02, 0.0245, 0.0058], [-0.03, -0.006, 0.0072], [0.018, 0.0225, 0.0058], [0.04, 0.017, 0.0064], [0.061, 0.009, 0.0052], [0.028, -0.007, 0.007]]) {
      const [a, c] = [x / 0.108, y / (0.047 - 0.012 * (x / 0.108))];
      const z = (0.036 - 0.008 * a) * Math.sqrt(Math.max(0, 1 - a * a - c * c));
      g.kugel(r * 1.35, 0x2f5aa3, { at: [x, y, z - 0.0012], s: [1, 1, 0.35], fein: 14, art: 'glanz' }).kugel(r, 0x10182b, { at: [x, y, z + 0.0006], s: [1, 1, 0.25], fein: 12 });
    }
    b.dazu(g, { at: [0, 0.075, 0.01], rot: [-0.16, 0.1, 0.16] });
    return b.schnur([[0.1, 0.092, 0.006], [0.112, 0.05, 0.012], [0.085, 0.0, 0.02], [0.048, -0.018, 0.024], [0.032, -0.037, 0.022]], 0.0026, 0xb5342a, { stuecke: 22 }).kugel(0.008, F.gold, { at: [0.032, -0.04, 0.022], fein: 10, art: 'glanz' });
  },

  // --- Gemüseladen
  ananas: (b) => {
    const r = (t) => 0.052 * Math.sin(Math.PI * (0.13 + 0.76 * t)) ** 0.62;
    b.dreh(Array.from({ length: 13 }, (_, i) => [i === 0 || i === 12 ? 0.012 : r(i / 12) * 0.93, (i / 12) * 0.138]), 0xbc720e, { at: [0, -0.02, 0], fein: 30 });
    // Schuppen auf zwei Spiralen, jede mit einem dunklen Dorn
    for (let k = 0; k < 9; k++) for (let i = 0; i < 12; i++) {
      const t = 0.06 + (k / 8) * 0.88;
      const a = ((i + (k % 2) / 2) / 12) * TAU;
      const q = r(t);
      const o = { at: [Math.sin(a) * q * 0.93, -0.02 + t * 0.138, Math.cos(a) * q * 0.93], rot: [0, a, 0] };
      b.dazu(new Bau().kugel(0.0128, k % 3 === 1 ? 0xe8a32e : 0xe0932a, { s: [0.98 * (q / 0.052), 0.74, 0.5], fein: 8 }).kugel(0.0026, 0x6e4a1c, { at: [0, 0.001, 0.0064], fein: 5 }), o);
    }
    for (let i = 0; i < 26; i++) {
      const [a, h] = [i * 2.4, i / 25];
      // erst nach außen neigen, dann um die Mitte drehen
      b.dazu(blatt(new Bau(), 0.062 + 0.034 * h, 0.017 - 0.005 * h, i % 2 ? 0x4c883c : 0x5fa34b, { rot: [0.98 * (1 - h) + 0.06, 0, 0], at: [0, 0, 0.014 * (1 - h)] }), { at: [0, 0.112 + h * 0.012, 0], rot: [0, a, 0] });
    }
    return b;
  },
  melone: (b) => {
    const R = 0.098;
    const streifen = (x, y, z) => {
      const a = Math.atan2(z, x);
      const w = Math.sin(a * 9 + 0.55 * Math.sin(y * 95) + 0.35 * Math.sin(y * 210 + a * 3));
      return w > 0.42 ? 0x1f5a2c : w > 0.2 ? 0x37803c : 0x89bb5a;
    };
    const g = new Bau();
    g.form(verforme(new THREE.SphereGeometry(R, 84, 48), (v) => v.multiply(new THREE.Vector3(1, 0.93, 1))), streifen, { art: 'glanz' });
    stiel(g, R * 0.9, 0.026, 0.012);
    return b.dazu(g, { at: [0, 0.088, 0], rot: [0.34, 0, -0.3] });
  },

  // --- Imbiss: die große, mit Ketchup und Mayo
  grossepommes: (b) => {
    const g = schale(new Bau(), 0.205, 0.145, F.weiss);
    const rnd = folge(23);
    for (let i = 0; i < 48; i++) {
      const lage = i < 22 ? 0 : i < 37 ? 1 : i < 45 ? 2 : 3;
      const p = new Bau();
      pommes(p, 0.058 + rnd() * 0.026, { at: [0, -0.035, 0] });
      g.dazu(p, { at: [(rnd() - 0.5) * (0.15 - lage * 0.032), 0.013 + lage * 0.0115 + rnd() * 0.004, (rnd() - 0.5) * (0.084 - lage * 0.016)], rot: [Math.PI / 2 + (rnd() - 0.5) * (lage ? 0.4 : 0.1), (rnd() - 0.5) * 0.2, rnd() * Math.PI] });
    }
    // links Ketchup, rechts Mayo, je ein Klecks und eine Schleife darüber
    for (const [q, farbe] of [[-1, 0xc4211f], [1, 0xf7ecc0]]) {
      g.kugel(0.02, farbe, { at: [q * 0.028, 0.05, 0.006], s: [1.15, 0.5, 1], fein: 16, art: 'glanz' });
      g.schnur([[-0.026, 0.046, 0.026], [-0.012, 0.058, -0.018], [0.004, 0.06, 0.022], [0.016, 0.057, -0.012], [0.026, 0.046, 0.018]].map(([x, y, z]) => [q * 0.03 + x, y, z]), 0.0066, farbe, { stuecke: 40, art: 'glanz' });
    }
    return b.dazu(g, gekippt(0.05, 0.72));
  },

  // --- Pizzeria: „Da kannst du alles reindeuten“
  pizzapopcorn: (b) => {
    for (let i = 0; i < 16; i++) {
      const [a0, a1] = [(i / 16) * TAU, ((i + 1) / 16) * TAU];
      const [u, o] = [0.043, 0.061];
      const p = [[u, 0, a0], [u, 0, a1], [o, 0.145, a1], [o, 0.145 + 0.007, (a0 + a1) / 2], [o, 0.145, a0]].map(([r, y, a]) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
      const geo = new THREE.BufferGeometry().setFromPoints([p[0], p[1], p[2], p[0], p[2], p[4], p[4], p[2], p[3], p[2], p[1], p[0], p[4], p[2], p[0], p[3], p[2], p[4]]);
      geo.computeVertexNormals();
      b.form(geo, i % 2 ? F.weiss : 0xd4382c, { at: [0, -0.04, 0] });
    }
    b.rolle(0.043, 0.043, 0.002, F.weiss, { at: [0, -0.04, 0] }).rolle(0.052, 0.058, 0.02, 0xe9b04a, { at: [0, 0.078, 0] });
    const rnd = folge(17);
    for (let i = 0; i < 30; i++) {
      const [a, q] = [i * 2.4, 0.053 * Math.sqrt((i + 0.4) / 30)];
      const at = [Math.sin(a) * q, 0.106 + (0.053 - q) * 0.5 + rnd() * 0.004, Math.cos(a) * q];
      for (let k = 0; k < 4; k++) b.kugel(0.0088 + rnd() * 0.0025, [0xf7ecc0, 0xf3d98a, 0xf2b65a, 0xffe6a8][(i + k) % 4], { at: at.map((v) => v + (rnd() - 0.5) * 0.0125), fein: 8 });
      if (i % 4 === 0) b.kugel(0.0042, i % 8 ? 0x4c883c : 0xb8261c, { at: [at[0], at[1] + 0.0115, at[2] + 0.002], s: [1.4, 0.5, 1], fein: 6 });
    }
    // vorn drauf ein Stück Pizza
    const g = new Bau();
    g.platte([[-0.026, 0.024], [0.026, 0.024], [0, -0.034]], 0.004, 0xf0c552, { fase: 0.001 }).kapsel(0.0066, 0.045, 0xc07f38, { at: [0, 0.0265, 0.001], rot: [0, 0, Math.PI / 2], fein: 10 });
    for (const [x, y] of [[-0.009, 0.012], [0.01, 0.008], [0, -0.01]]) g.platte(rund(0.0062, x, y), 0.004, 0xc2301f, { at: [0, 0, 0.002], fase: 0 });
    return b.dazu(g, { at: [0, 0.03, 0.0555], rot: [-0.12, 0, 0] });
  },

  // --- Elektroladen
  usbkabel: (b) => {
    const g = new Bau();
    const pts = Array.from({ length: 57 }, (_, i) => {
      const a = (i / 56) * TAU * 2.6 + 2.2;
      const r = 0.05 + 0.005 * Math.sin(i * 0.9);
      return [Math.cos(a) * r * 0.82, Math.sin(a) * r * 1.35, (i / 56 - 0.5) * 0.03];
    });
    g.schnur(pts, 0.0052, 0x383740, { stuecke: 130 });
    // zusammengebunden, ein Stecker breit, einer schmal
    g.kasten(0.036, 0.02, 0.05, F.rot, { at: [-0.043, 0, 0], rund: 0.006 });
    const stecker = (w, h, innen, o) => g.dazu(new Bau().kasten(w * 1.35, 0.046, 0.017, 0x20232b, { at: [0, -0.012, 0], rund: 0.005 }).kasten(w, h, 0.0095, 0xcfdce2, { at: [0, h / 2 + 0.01, 0], rund: 0.0012, art: 'glanz' }).kasten(w * 0.8, 0.002, 0.004, innen, { at: [0, h + 0.0102, 0.001], rund: 0 }).rolle(0.0072, 0.0056, 0.016, 0x20232b, { at: [0, -0.05, 0], fein: 10 }), o);
    g.schnur([pts[0], [pts[0][0] - 0.004, pts[0][1] + 0.03, -0.02], [0.004, 0.104, -0.012]], 0.0052, 0x383740, { stuecke: 12 });
    g.schnur([pts[56], [pts[56][0] + 0.022, pts[56][1] + 0.016, 0.02], [0.077, 0.036, 0.022]], 0.0052, 0x383740, { stuecke: 12 });
    stecker(0.025, 0.032, 0x3f74c9, { at: [0.012, 0.145, -0.008], rot: [0, 0, -0.1] });
    stecker(0.0175, 0.022, 0x20232b, { at: [0.087, 0.084, 0.024], rot: [0, 0, -0.16] });
    return b.dazu(g, { at: [-0.012, 0.075, 0], rot: [-0.05, 0.12, 0] });
  },
  // die Scheibe schaut aus der Papphülle, darauf eine Weltkugel
  cdrom: (b) => {
    const g = new Bau();
    const regenbogen = (x, y) => new THREE.Color().setHSL((Math.atan2(y, x) / TAU * 2 + 2) % 1, 0.42, 0.78).getHex();
    g.form(new THREE.RingGeometry(0.014, 0.083, 64, 3), regenbogen, { at: [0.012, 0.062, 0.0014], art: 'glanz' }).form(new THREE.RingGeometry(0.014, 0.083, 64, 3).rotateY(Math.PI), 0xc9d3d9, { at: [0.012, 0.062, -0.0014], art: 'glanz' });
    g.form(new THREE.RingGeometry(0.0065, 0.014, 30), 0xe4ecf0, { at: [0.012, 0.062, 0.0015], art: 'glanz' });
    g.kasten(0.184, 0.184, 0.0085, 0x2a63b8, { at: [0, -0.018, 0], rund: 0.0008 });
    // die Aussparung zum Greifen
    g.platte(rund(0.026, 0, 0.0745, 0.7, 24).filter(([, y]) => y <= 0.0745), 0.0012, regenbogen, { at: [0, 0, 0.0046], fase: 0 });
    g.kugel(0.048, 0x7cc0ee, { at: [-0.012, -0.026, 0.004], s: [1, 1, 0.1], fein: 34 });
    for (const [x, y, sy] of [[0, 0, 1], [0, 0.024, 0.62], [0, -0.024, 0.62]]) g.schnur(Array.from({ length: 9 }, (_, i) => [-0.012 + (i / 8 - 0.5) * 0.094 * (sy === 1 ? 1 : 0.86) + x, -0.026 + y + 0.003 * Math.sin((i / 8) * Math.PI) * Math.sign(-y), 0.0088]), 0.0011, F.weiss, { stuecke: 14 });
    for (const q of [-0.024, 0, 0.024]) g.schnur(Array.from({ length: 9 }, (_, i) => { const t = (i / 8 - 0.5) * Math.PI; return [-0.012 + q * Math.cos(t), -0.026 + Math.sin(t) * 0.0475, 0.0088]; }), 0.0011, F.weiss, { stuecke: 16 });
    // der Pfeil, mit dem man damals überall draufklicken sollte
    g.platte([[0, 0], [0, -0.042], [0.0095, -0.033], [0.0155, -0.047], [0.0225, -0.044], [0.0165, -0.0305], [0.029, -0.0295]], 0.003, F.weiss, { at: [0.022, -0.03, 0.0105], fase: 0.0005 });
    g.platte(eck(0.15, 0.013, 0, -0.092), 0.0012, F.gelb, { at: [0, 0, 0.0048], fase: 0 });
    return b.dazu(g, { at: [0, 0.088, 0], rot: [-0.05, 0.24, 0.06] });
  },

  // --- Andenken: „Socken mit Zitrone und Kirschen“
  socken: (b) => {
    const umriss = [[-0.027, 0.09], [0.027, 0.09], [0.029, 0.0], [0.034, -0.022], [0.07, -0.046], [0.08, -0.064], [0.073, -0.082], [0.05, -0.088], [0, -0.084], [-0.024, -0.07], [-0.033, -0.045], [-0.03, 0]];
    const glatt = (p) => new THREE.SplineCurve([...p.map(([x, y]) => V2(x, y))]).getPoints(46).map((q) => [q.x, q.y]);
    const socke = (stoff, dunkel, muster, o) => {
      const s = new Bau();
      s.platte([umriss[0], ...glatt(umriss.slice(1)).slice(0)], 0.022, (x, y) => (y > 0.066 || (x > 0.056 && y < -0.03) || (x < -0.008 && y < -0.042) ? dunkel : stoff), { fase: 0.007 });
      for (let i = 0; i < 9; i++) s.kasten(0.0022, 0.026, 0.0235, ton(dunkel, 0.86), { at: [-0.024 + i * 0.006, 0.081, 0], rund: 0 });
      muster(s);
      return b.dazu(s, o);
    };
    socke(0x8fd0ea, 0x3f8fc0, (s) => { for (const [x, y] of [[-0.004, 0.044], [0.008, 0.012], [-0.012, -0.018], [0.03, -0.056]]) zitrone(s, 0.0088, x, y, 0.0115); }, { at: [-0.05, 0.082, -0.012], rot: [0, 0.12, 0.16] });
    return socke(0xfbe6ee, 0xe0668c, (s) => { for (const [x, y] of [[-0.008, 0.042], [0.01, 0.012], [-0.01, -0.018], [0.028, -0.054]]) kirschen(s, 0.0092, x, y, 0.0115); }, { at: [0.03, 0.074, 0.014], rot: [0, 0.06, -0.06] });
  },
};

/** Wie er sie hält (siehe mitbringsel.js HALT). */
export const MEHR_HALT = {
  brownie: { halb: 0.134, tief: 0.045 }, burger: { halb: 0.087, tief: 0.066 }, sundae: { halb: 0.043, tief: 0.042 },
  erdbeerkuchen: { halb: 0.102, tief: 0.03 }, kroetenherz: { halb: 0.1, tief: 0.04 }, leerewaffeln: { halb: 0.05, tief: 0.02 },
  crepemarzipan: { halb: 0.112, tief: 0.04 }, kaesekuchen: { halb: 0.102, tief: 0.03 }, schokolade: { halb: 0.068, tief: 0.04 },
  woerterbuch: { halb: 0.08, tief: 0.05 }, plapperkaktus: { halb: 0.062, tief: 0.03 }, okarina: { halb: 0.108, tief: 0.06 },
  ananas: { halb: 0.06, tief: 0.03 }, melone: { halb: 0.098, tief: 0.05 }, grossepommes: { halb: 0.108, tief: 0.04 },
  pizzapopcorn: { halb: 0.06, tief: 0.02 }, usbkabel: { halb: 0.07, tief: 0.05 }, cdrom: { halb: 0.1, tief: 0.05 }, socken: { halb: 0.085, tief: 0.05 },
};

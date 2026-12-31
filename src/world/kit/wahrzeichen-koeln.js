// Blick von Westen auf die drei Portale, vom Rhein auf den Chorschluss.
// Die beiden Turmhelme haben offene Felder zwischen den Graten.
import { CITY } from './citycore.js';
import { arch } from './town.js';
import { TAU, around, chamfer, ngon, prism, spire } from './wahrzeichen-formen.js';

const DOM = {
  stone: 0x82766c, light: 0xab9d88, dark: 0x312c2c, spire: 0x605852,
  pane: 0x303c49, lead: 0x858f98, turret: 0x939a99, plaza: 0xaea9a1,
};
export const domstein = [DOM.stone];
const wand = { g: [0.78, 1.02] };
const flach = { caps: 'f', sides: false };

// Schlanke Maßwerkfenster. In der Ferne bleibt die ganze Öffnung dunkel.
function fenster(b, x, y, w, h) {
  const { F, G } = b;
  const n = b.lod ? 4 : 8;
  G.extrude(arch(x, w, y, h, n, true), 0, 0.1, DOM.pane, flach);
  if (b.lod) return;
  const rand = arch(x, w + 0.9, y - 0.4, h + 1.5, n, true);
  const innen = arch(x, w - 0.2, y + 0.1, h - 0.45, n, true);
  F.extrude(rand, 0, 0.28, DOM.light, { ...flach, holes: [innen] });
  F.rect(x, y, 0.19, w * 0.07, h - 0.7, DOM.light);
  if (w >= 4) {
    for (const s of [-1, 1]) F.rect(x + s * w * 0.24, y, 0.19, 0.21, h - w * 0.54, DOM.light);
    F.rect(x, y + h * 0.58, 0.23, w, 0.3, DOM.light);
  }
}

// An jedem Portal reicht die äußere Leibung vor die Türflügel.
function portal(b) {
  const { F, G } = b;
  const n = b.lod ? 4 : 10;
  const innen = arch(0, 6, 0.2, 11, n, true);
  G.extrude(innen, 0, 0.1, DOM.dark, flach);
  F.extrude(arch(0, 8.3, 0.13, 14, n, true), 0.05, 1.85, DOM.light, { caps: 'f', holes: [innen] });
  if (!b.lod) {
    F.extrude(arch(0, 7.3, 0.18, 12.6, n, true), 1.78, 2.15, DOM.spire,
      { caps: 'f', holes: [arch(0, 6.5, 0.19, 11.6, n, true)] });
    F.rect(0, 0.2, 0.22, 0.35, 7.2, DOM.light);
    F.rect(0, 7.4, 0.22, 5.9, 0.36, DOM.light);
  }
}

// Die Rippen und die horizontalen Stege teilen sich die Kanten eines
// verjüngten Achtecks. Keine geschlossene Pyramide hinter dem Maßwerk.
function helm(b, cx, zc) {
  const { F } = b;
  const near = !b.lod;
  const tip = 147.7;
  const ring = ngon(8, 8.4, Math.PI / 8);
  const felder = near ? 6 : 3;
  for (let k = 0; k < 8; k++) {
    const [x, z] = ring[k];
    const [u, v] = ring[(k + 1) % 8];
    const p = (t, a) => [cx + (x + (u - x) * a) * (1 - t), 110 + (tip - 110) * t, zc + (z + (v - z) * a) * (1 - t)];
    // Der Ring läuft von links nach rechts um die y-Achse. Die freien
    // Innenseiten sieht man durch die Öffnungen auf der Gegenseite.
    const feld = (t, oben, l, r, farbe) => F.quad(p(t, l), p(oben, l), p(oben, r), p(t, r), farbe, { beide: true });
    feld(0, 0.9, 0, 0.22, DOM.light);
    feld(0, 0.9, 0.78, 1, DOM.spire);
    for (let i = 0; i < felder; i++) {
      const t = i * 0.9 / felder;
      feld(t, t + 0.16 / felder, 0.22, 0.78, DOM.spire);
    }
    F.tri(p(0.9, 0), p(1, 0), p(0.9, 1), DOM.spire);
  }
  // Krabben: kleine Knospen entlang der acht Grate
  const n = near ? 7 : 0;
  for (let k = 0; k < 8; k++) {
    const a = Math.PI / 8 + (k * TAU) / 8;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      const r = 8.4 * (1 - t) + 0.1;
      const y = 110 + (tip - 110) * t;
      const x = cx + Math.cos(a) * r;
      const z = zc + Math.sin(a) * r;
      const ox = Math.cos(a) * 1.4;
      const oz = Math.sin(a) * 1.4;
      F.tri([x - oz * 0.4, y - 0.8, z + ox * 0.4], [x + oz * 0.4, y - 0.8, z - ox * 0.4], [x + ox * 1.25, y + 0.6, z + oz * 1.25], DOM.spire, { k: 1.08 });
      F.tri([x + oz * 0.4, y - 0.8, z - ox * 0.4], [x - oz * 0.4, y - 0.8, z + ox * 0.4], [x - ox * 0.2, y + 1.2, z - oz * 0.2], DOM.spire, { k: 0.9 });
    }
  }
  // Kreuzblume: zwei gekreuzte Blattpaare und ein Knauf
  for (const ry of [0, Math.PI / 2]) {
    b.at(cx, 0, zc, ry, () => b.F.extrude([[0, tip - 1], [2.3, tip + 3.2], [0.5, tip + 3.6], [0, tip + 8], [-0.5, tip + 3.6], [-2.3, tip + 3.2]], -0.35, 0.35, DOM.spire, { crease: 2 }));
  }
  F.ball(cx, tip + 8.6, zc, 0.9, DOM.spire, { ws: 6, hs: 3 });
}

function westturm(b, cx) {
  const { F } = b;
  const z = -13.25;
  for (const [fuss, kopf, w] of [[0, 66, 26.5], [66, 90, 24.5], [90, 97, 22.5]]) {
    prism(F, chamfer(w, w, 0.6, cx, z), fuss, kopf - 1.2, DOM.stone, { ...wand, top: false });
    prism(F, chamfer(w + 1.2, w + 1.2, 0.8, cx, z), kopf - 1.2, kopf, DOM.light, { bottom: true });
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      const px = cx + dx * (w / 2 - 0.4);
      const pz = z + dz * (w / 2 - 0.4);
      prism(F, chamfer(2.4, 2.4, 0, px, pz), fuss, kopf + 0.55, DOM.light, { ...wand, top: kopf !== 97 });
      if (kopf === 97) spire(F, chamfer(3, 3, 0, px, pz), 97.55, 109, DOM.spire, { ax: px, az: pz, bottom: true });
    }
    if (fuss === 90) continue;
    around(b, cx, z, w, w, (l, seite) => {
      const vorne = seite === 'f';
      if (vorne && !fuss) portal(b);
      const reihen = fuss ? [[68, 17]] : [[vorne ? 19 : 6, vorne ? 18 : 30], [42, 19]];
      for (const [y, h] of reihen) {
        for (const x of [-l * 0.22, l * 0.22]) {
          fenster(b, x, y, l * 0.25, h);
          if (!b.lod) {
            const a = y + h - 3;
            for (const s of [-1, 1]) {
              // (mit Laibung bis an die Wand, vorher schwebte die Fläche einen halben Meter davor)
              const giebel = [[x, a + 5.2], [x + 4.2 * s, a], [x + 4.2 * s, a + 1.1], [x, a + 6.3]];
              F.extrude(s > 0 ? giebel : giebel.reverse(), 0.02, 0.46, DOM.light, { caps: 'f' });
            }
          }
        }
        if (!b.lod) {
          F.box(0, y - 0.8, 0.48, 1.35, h + 1.3, 1.5, DOM.light);
          F.box(0, y - 1.28, 0.6, w - 3, 0.64, 1.6, DOM.light);
        }
      }
    });
  }
  prism(F, ngon(8, 10.4, Math.PI / 8, 0, 0, cx, z), 97, 110, DOM.stone, wand);
  for (let k = 0; k < 8; k++) {
    const a = k * TAU / 8;
    const r = 10.4 * Math.cos(Math.PI / 8);
    b.at(cx + r * Math.sin(a), 0, z + r * Math.cos(a), a, () => fenster(b, 0, 98.4, 3.8, 10));
  }
  helm(b, cx, z);
}

function strebepfeiler(b, x, z, ax, az) {
  const { F } = b;
  prism(F, chamfer(2.2, 2.2, 0, x, z), 0, 30, DOM.light, { top: false, ...wand });
  spire(F, chamfer(2.6, 2.6, 0, x, z), 30, 37, DOM.spire, { ax: x, az: z });
  F.rod([x, 27, z], [ax, 38, az], 0.6, DOM.light, { seg: 4 });
  if (!b.lod) F.rod([x, 22, z], [ax, 31, az], 0.44, DOM.light, { seg: 4 });
}

function kirchenschiff(b) {
  const { F } = b;
  F.box(0, 0, -68.75, 45, 20, 84.5, DOM.stone, { skip: 'f', ...wand });
  F.box(0, 0, -68.75, 15, 43, 84.5, DOM.stone, { skip: 'fk', ...wand });
  b.gable(0, 43, -68.75, 15, 84.5, 18, DOM.lead, { glatt: true, axis: 'z', oe: 0.6, og: 0.1, giebel: DOM.stone });
  const quer = -90;
  F.box(0, 0, quer, 86, 43, 16, DOM.stone, wand);
  b.gable(0, 43, quer, 86, 16, 18, DOM.lead, { glatt: true, axis: 'x', oe: 0.6, og: 0.4, giebel: DOM.stone });
  for (const s of [-1, 1]) {
    const a = s * Math.PI / 2;
    b.at(s * 43, 0, quer, a, () => {
      portal(b);
      fenster(b, 0, 16, 10.4, 25);
      if (!b.lod) for (const x of [-7, 7]) {
        F.box(x, 0, 0.37, 1.5, 45, 2, DOM.light);
        spire(F, chamfer(2, 2, 0, x, 0.37), 45, 53, DOM.spire, { ax: x, az: 0.37 });
      }
    });
    for (const z of [-31, -40, -49, -58, -67, -76, -103]) {
      strebepfeiler(b, s * 23, z, s * 7.5, z);
      b.at(s * 7.5, 0, z, a, () => fenster(b, 0, 22, 4.8, 17));
      b.at(s * 22.5, 0, z, a, () => fenster(b, s * 4.5, 4, 4.1, 14));
    }
  }
  // Im lokalen System läuft das Langhaus nach −z. Auch der Chor und
  // seine äußeren Streben zeigen über das hintere Ende hinaus.
  const chor = [];
  for (let i = 0; i <= 5; i++) {
    const a = Math.PI + i * Math.PI / 5;
    const x = Math.cos(a), z = Math.sin(a);
    chor.push([x * 15, -111 + z * 15]);
    strebepfeiler(b, x * 23, -111 + z * 23, x * 14.8, -111 + z * 14.8);
    if (i) {
      const m = a - Math.PI / 10;
      const r = 15 * Math.cos(Math.PI / 10);
      b.at(r * Math.cos(m), 0, -111 + r * Math.sin(m), Math.PI / 2 - m, () => fenster(b, 0, 7, 5.8, 33));
    }
  }
  prism(F, chor, 0, 43, DOM.stone, { ...wand, top: false });
  spire(F, chor, 43, 61, DOM.lead, { ax: 0, az: -111 });
  prism(F, ngon(8, 3.4, Math.PI / 8, 0, 0, 0, quer), 58, 72, DOM.turret, wand);
  spire(F, ngon(8, 3.6, Math.PI / 8, 0, 0, 0, quer), 72, 103, DOM.turret, { ax: 0, az: quer });
  F.ball(0, 103.5, quer, 0.7, CITY.gold, { ws: 6, hs: 3 });
}

export function koelnerDom(b) {
  const { F } = b;
  // Die Domplatte reicht 15 m vor die Westfassade, ihre Vorderkante liegt auf z = 0.
  b.xf([0, 0, -12.75], [0, 0, 0], 0.85, () => {
    F.box(0, 0, -60, 100, 0.12, 150, DOM.plaza, { skip: 'b' });
    for (const x of [-17.5, 17.5]) westturm(b, x);
    F.box(0, 0, -13.25, 8.5, 44, 26.5, DOM.stone, wand);
    portal(b);
    fenster(b, 0, 16, 6.4, 25);
    F.extrude([[-4.25, 44], [4.25, 44], [0, 60]], -26.5, 0, DOM.stone, { crease: 2 });
    kirchenschiff(b);
  });
  return { w: 86, d: 128, h: 134 };
}

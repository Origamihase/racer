// Bild zur Durchsicht-Prüfung (tools/durchsicht-test.mjs): ein Bauteil aus einem ihrer Blicke, Löcher in Magenta.
//   node tools/durchsicht-bild.mjs <Baustein> [Blick 0–7, 0 = vorn] [Datei.png] [Breite]
// Ohne Grafikkarte, mit demselben Rasterer wie der Prüfstand; die Flächen grob schattiert.
import { writeFileSync } from 'node:fs';

const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) {
    t[k] = v;
    return true;
  },
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { dreieckeVon, blicke, grenzen, rastere } = await import('./lib/durchsicht.mjs');
const { PNG } = await import('pngjs');

const [name, blick = '0', datei = `durchsicht-${name}-${blick}.png`, breite = '480'] = process.argv.slice(2);
if (!name) {
  console.error('node tools/durchsicht-bild.mjs <Baustein> [Blick 0–7] [Datei.png] [Breite]');
  process.exit(1);
}
const city = createCityKit(W);
const K = ['town', 'street', 'rest', 'fountains', 'people', 'landmarks', 'terminal', 'modellstadt'].map((k) => city[k]).find((k) => k.list().includes(name));
if (!K) {
  console.error(`Baustein unbekannt: ${name}`);
  process.exit(1);
}
const tris = dreieckeVon(K.build(name), (o) => o.material === city.fountains.core.water);
const v = blicke(grenzen(tris))[+blick];
const w = +breite;
const h = Math.round(w * 0.75);
const { bild } = rastere(tris, v, w, h, true);
// Schattierung: Helligkeit der vordersten Vorderseite je Punkt (nur fürs Auge, nicht für die Messung)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const L = [0.4, 0.8, 0.45].map((x) => x / Math.hypot(0.4, 0.8, 0.45));
const z = new Float32Array(w * h).fill(Infinity);
const hell = new Float32Array(w * h).fill(0.7);
const { o, fw, r, up, th } = v;
const proj = (p) => {
  const d = sub(p, o);
  const zz = dot(d, fw);
  return [((dot(d, r) / zz / (th * (w / h))) * 0.5 + 0.5) * w, (0.5 - (dot(d, up) / zz / th) * 0.5) * h, zz];
};
for (const [a, b, c, beide] of tris) {
  const n = cross(sub(b, a), sub(c, a));
  if (!beide && dot(n, sub(a, o)) >= 0) continue;
  const P = [proj(a), proj(b), proj(c)];
  if (P.some((p) => p[2] < 0.05)) continue;
  const s = 0.35 + 0.65 * Math.max(0, dot(n, L) / (Math.hypot(...n) || 1));
  const [p0, p1, p2] = P;
  const area = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
  if (Math.abs(area) < 1e-12) continue;
  for (let y = Math.max(0, Math.floor(Math.min(p0[1], p1[1], p2[1]))); y <= Math.min(h - 1, Math.ceil(Math.max(p0[1], p1[1], p2[1]))); y++) {
    for (let x = Math.max(0, Math.floor(Math.min(p0[0], p1[0], p2[0]))); x <= Math.min(w - 1, Math.ceil(Math.max(p0[0], p1[0], p2[0]))); x++) {
      const w0 = ((p1[0] - x - 0.5) * (p2[1] - y - 0.5) - (p2[0] - x - 0.5) * (p1[1] - y - 0.5)) / area;
      const w1 = ((p2[0] - x - 0.5) * (p0[1] - y - 0.5) - (p0[0] - x - 0.5) * (p2[1] - y - 0.5)) / area;
      if (w0 < 0 || w1 < 0 || 1 - w0 - w1 < 0) continue;
      const zz = 1 / (w0 / p0[2] + w1 / p1[2] + (1 - w0 - w1) / p2[2]);
      if (zz < z[y * w + x]) {
        z[y * w + x] = zz;
        hell[y * w + x] = s;
      }
    }
  }
}
const png = new PNG({ width: w, height: h });
let loecher = 0;
for (let k = 0; k < w * h; k++) {
  let c = [170, 205, 235];
  if (bild[k] === 2) {
    c = [255, 0, 200];
    loecher++;
  } else if (bild[k] === 1) c = [200 * hell[k], 190 * hell[k], 175 * hell[k]];
  png.data.set([c[0], c[1], c[2], 255], k * 4);
}
writeFileSync(datei, PNG.sync.write(png));
console.log(`${datei}: ${name} aus Blick ${blick}, ${loecher} Bildpunkte Loch`);

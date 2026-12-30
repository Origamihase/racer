// Misst den Farbton jedes Hauptbrunnens, wie ihn der Fahrer beim Ankommen sieht, und schreibt src/world/kit/brunnenton.js:
//   node tools/brunnenton-messen.mjs            neu messen
//   node tools/brunnenton-messen.mjs --pruefen  nur vergleichen (kulisse-test)
// Der Ortsplan sucht damit eine Hauswand hinter dem Brunnen, vor der man ihn erkennt (kulisse.js). Gemittelt wird über alles,
// was man davon ab Kniehöhe sieht, ohne Wasser.
import { readFileSync, writeFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { abstand } = await import('../src/world/kit/kulisse.js');
const { vomWagen } = await import('./lib/brunnenblick.mjs');

const ZIEL = new URL('../src/world/kit/brunnenton.js', import.meta.url);
const kit = createCityKit(W).fountains;
// Blick vom Wagen auf den Brunnen, 25 m vor ihm: schräg von links, wie der Fahrer ihn beim Ankommen sieht
const VOR = 25;
const ZIELHOEHE = 1.6;
const AB = 0.3; // m: Pflaster und Beete darunter zählen nicht
const N = 128; // Bildpunkte je Seite
const GISCHT = 0xdfe9ee; // Strahlen und Schleier: Wo sie das meiste sind, zählt ihr Weiß

const srgb = (v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
/** Mittlere Farbe der sichtbaren Bildpunkte über AB, ohne Wasser: ein kleines Bild mit Tiefe, je Dreieck eine Farbe. */
export function tonVon(g, AUGE) {
  const L = Math.hypot(AUGE[0], AUGE[1] - ZIELHOEHE, AUGE[2]);
  const vor = [-AUGE[0] / L, (ZIELHOEHE - AUGE[1]) / L, -AUGE[2] / L];
  const rl = Math.hypot(vor[0], vor[2]);
  const rechts = [-vor[2] / rl, 0, vor[0] / rl];
  const auf = [rechts[1] * vor[2] - rechts[2] * vor[1], rechts[2] * vor[0] - rechts[0] * vor[2], rechts[0] * vor[1] - rechts[1] * vor[0]];
  const S = N / 0.62; // gut 34 Grad
  const tiefe = new Float32Array(N * N);
  const farbe = new Float32Array(N * N * 3).fill(-1);
  const nass = new Uint8Array(N * N);
  for (const [name, geo] of Object.entries(g)) {
    if (!geo?.attributes?.color) continue;
    const P = geo.attributes.position.array;
    const C = geo.attributes.color.array;
    for (let i = 0; i < P.length; i += 9) {
      const e = [0, 3, 6].map((k) => {
        const d = [0, 1, 2].map((j) => P[i + k + j] - AUGE[j]);
        const [x, y, z] = [rechts, auf, vor].map((a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]);
        return [N / 2 + (S * x) / z, N / 2 - (S * y) / z, 1 / z];
      });
      const A = (e[1][0] - e[0][0]) * (e[2][1] - e[0][1]) - (e[2][0] - e[0][0]) * (e[1][1] - e[0][1]);
      if (A >= -1e-9) continue; // Rückseite
      const hoch = (P[i + 1] + P[i + 4] + P[i + 7]) / 3 >= AB;
      const zaehlt = name !== 'water' && hoch;
      const [x0, y0] = [0, 1].map((k) => Math.max(0, Math.floor(Math.min(e[0][k], e[1][k], e[2][k]))));
      const [x1, y1] = [0, 1].map((k) => Math.min(N - 1, Math.ceil(Math.max(e[0][k], e[1][k], e[2][k]))));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const a = ((e[1][0] - x - 0.5) * (e[2][1] - y - 0.5) - (e[2][0] - x - 0.5) * (e[1][1] - y - 0.5)) / A;
        const b = ((e[2][0] - x - 0.5) * (e[0][1] - y - 0.5) - (e[0][0] - x - 0.5) * (e[2][1] - y - 0.5)) / A;
        if (a < 0 || b < 0 || a + b > 1) continue;
        const z = a * e[0][2] + b * e[1][2] + (1 - a - b) * e[2][2];
        const k = y * N + x;
        if (z <= tiefe[k]) continue;
        tiefe[k] = z;
        nass[k] = name === 'water' && hoch ? 1 : 0;
        for (let j = 0; j < 3; j++) farbe[3 * k + j] = zaehlt ? (C[i + j] + C[i + 3 + j] + C[i + 6 + j]) / 3 : -1;
      }
    }
  }
  const summe = [0, 0, 0];
  let n = 0;
  for (let k = 0; k < farbe.length; k += 3) {
    if (farbe[k] < 0) continue;
    n++;
    for (let j = 0; j < 3; j++) summe[j] += farbe[k + j];
  }
  return n > nass.reduce((a, b) => a + b, 0) ? summe.reduce((h, v) => h * 256 + srgb(v / n), 0) : GISCHT;
}

const rows = [];
for (const p of places) {
  const pass = passOf(p);
  const def = kit.ortsbrunnen(pass, p.key) ?? pass.kind;
  const ton = tonVon(kit.geo(def), vomWagen(p, VOR));
  rows.push([p.key, ton]);
}
if (process.argv.includes('--pruefen')) {
  const { BRUNNENTON } = await import('../src/world/kit/brunnenton.js');
  // (kleine Änderungen am Brunnen ändern seinen Ton kaum: Erst ein sichtbarer Unterschied verlangt eine neue Messung)
  const falsch = rows.filter(([k, t]) => BRUNNENTON[k] === undefined || abstand(BRUNNENTON[k], t) > 4);
  if (falsch.length || Object.keys(BRUNNENTON).length !== rows.length) {
    console.error(`src/world/kit/brunnenton.js passt nicht mehr zu ${falsch.length} Brunnen (${falsch.slice(0, 5).map(([k]) => k).join(', ')}): node tools/brunnenton-messen.mjs`);
    process.exit(1);
  }
  console.log(`Töne stimmen: ${rows.length} Brunnen`);
} else {
  const alt = readFileSync(ZIEL, 'utf8').split('export const')[0];
  writeFileSync(ZIEL, `${alt}export const BRUNNENTON = {\n${rows.map(([k, t]) => `  ${JSON.stringify(k)}: 0x${t.toString(16).padStart(6, '0')},`).join('\n')}\n};\n`);
  console.log(`${rows.length} Brunnen gemessen → src/world/kit/brunnenton.js`);
}

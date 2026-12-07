// Misst den Hauptbrunnen jedes Orts der Karte, so wie er in der Welt steht (Ortsbrunnen nach dem Brunnenpass, Art,
// Figur, Wappen, Hochstrahl), und schreibt die Maße für die Wertung von BrunnenTV nach src/game/brunnenmasse.js:
//   node tools/brunnen-messen.mjs          – neu messen und schreiben
//   node tools/brunnen-messen.mjs --pruefen – nur vergleichen (tools/wertung-test.mjs ruft das auf)
// Gemessen wird an der Geometrie, die das Spiel zeichnet (citycore.js Bau): die Strahlen (Part.jet: Zahl und der
// höchste Punkt des Wassers über dem Boden), die Größe (Breite, Tiefe, Höhe des Bausteins) und die Symmetrie aller
// Punkte von Stein, Figuren und Wasser – spiegelgleich (links/rechts um die Mitte) und drehgleich (um die Mitte,
// 1/k Umdrehung für k = 3 … 8). Was die Wertung sagt, steht so wirklich im Bild (Regel des Besitzers, 01.12.2026).
import { writeFileSync, readFileSync } from 'node:fs';

const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');

const ZIEL = new URL('../src/game/brunnenmasse.js', import.meta.url);
const city = createCityKit(W);
const kit = city.fountains;

// Rasterweite für den Vergleich gespiegelter und gedrehter Punkte (m): grob genug für Rundungen von Hand gesetzter
// Teile, fein genug, dass eine Figur am Rand, ein Wappen vorn oder ein Schwengel auffallen
const Q = 0.06;

/** Alle Punkte des Bausteins (Stein, Figuren, Glänzendes, Wasser), ohne Leuchtendes. */
function points(g) {
  const out = [];
  for (const k of ['tint', 'fixed', 'gloss', 'roof', 'water']) {
    const a = g[k]?.attributes.position.array;
    if (a) for (let i = 0; i < a.length; i += 3) out.push([a[i], a[i + 1], a[i + 2]]);
  }
  return out;
}

/** Anteil der Punkte, deren Bild unter f (x, z → x', z') wieder ein Punkt ist (auf Q genau, Nachbarzellen zählen). */
function share(P, f) {
  const key = (x, y, z) => `${x}|${y}|${z}`;
  const set = new Set(P.map(([x, y, z]) => key(Math.round(x / Q), Math.round(y / Q), Math.round(z / Q))));
  let hit = 0;
  for (const [x, y, z] of P) {
    const [u, w] = f(x, z);
    const a = Math.round(u / Q);
    const b = Math.round(y / Q);
    const c = Math.round(w / Q);
    let found = false;
    for (let i = -1; i <= 1 && !found; i++) for (let j = -1; j <= 1 && !found; j++) for (let k = -1; k <= 1 && !found; k++) found = set.has(key(a + i, b + j, c + k));
    if (found) hit++;
  }
  return P.length ? hit / P.length : 0;
}

function measure(g) {
  const P = points(g);
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const [x, , z] of P) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  // höchstens 6000 Punkte (gleichmäßig ausgedünnt): genügt für den Anteil, und das Messen bleibt schnell
  const step = Math.max(1, Math.floor(P.length / 6000));
  const S = P.filter((_, i) => i % step === 0);
  const spiegel = share(S, (x, z) => [2 * cx - x, z]);
  let rund = 0;
  let k = 0;
  for (let n = 3; n <= 8; n++) {
    const a = (2 * Math.PI) / n;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const v = share(S, (x, z) => [cx + (x - cx) * c - (z - cz) * s, cz + (x - cx) * s + (z - cz) * c]);
    if (v > rund + 0.02) {
      rund = v;
      k = n;
    }
  }
  return { spiegel, rund, k };
}

const r2 = (x) => Math.round(x * 100) / 100;
const rows = [];
const kinds = new Set();
for (const p of places) {
  const pass = passOf(p);
  const group = kit.forPlace(pass, p.key, 0);
  const def = group.userData.info.def ?? pass.kind;
  const g = kit.geo(def);
  const info = g.info;
  const m = measure(g);
  // [Spritzhöhe m, Strahlen, Breite, Tiefe, Höhe, spiegelgleich, drehgleich, Ordnung der Drehung]
  rows.push([p.key, [r2(info.jets?.top ?? 0), info.jets?.n ?? 0, r2(info.w ?? 0), r2(info.d ?? 0), r2(info.h ?? 0), r2(m.spiegel), r2(m.rund), m.k]]);
  kinds.add(pass.kind);
  group.userData.unref?.();
}

const text = `// Maße des Hauptbrunnens jedes Orts, wie er in der Welt steht – gemessen von tools/brunnen-messen.mjs an der
// Geometrie des Spiels (nicht von Hand: bei einer Änderung an Brunnen oder Brunnenpass neu messen; tools/wertung-test.mjs
// prüft, dass die Tabelle stimmt). Je Ort (Kennung der Karte):
// [Spritzhöhe in m über dem Boden, Zahl der Strahlen, Breite, Tiefe, Höhe in m, Anteil spiegelgleich, Anteil
//  drehgleich, Ordnung der besten Drehung (k: 1/k Umdrehung)]
// Reine Daten (läuft unter Node).
export const MASSE = {
${rows.map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}
};
`;

if (process.argv.includes('--pruefen')) {
  const alt = readFileSync(ZIEL, 'utf8');
  if (alt !== text) {
    console.error('src/game/brunnenmasse.js stimmt nicht mit den Brunnen überein: node tools/brunnen-messen.mjs');
    process.exit(1);
  }
  console.log(`Maße stimmen: ${rows.length} Orte, ${kinds.size} Arten`);
} else {
  writeFileSync(ZIEL, text);
  console.log(`${rows.length} Orte gemessen (${kinds.size} Arten) → src/game/brunnenmasse.js`);
}

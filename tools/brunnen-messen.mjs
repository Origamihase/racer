// Misst den Hauptbrunnen jedes Orts der Karte, so wie er in der Welt steht (Ortsbrunnen nach dem Brunnenpass, Art,
// Figur, Wappen, Hochstrahl), wo er ein Festkleid hat, auch in dem (lib/festkleider.mjs), und schreibt die Maße für die
// Wertung von BrunnenTV nach src/game/brunnenmasse.js:
//   node tools/brunnen-messen.mjs          – neu messen und schreiben
//   node tools/brunnen-messen.mjs --pruefen – nur vergleichen (tools/wertung-test.mjs ruft das auf)
// Gemessen wird an der Geometrie, die das Spiel zeichnet (citycore.js Bau): die Strahlen (Part.jet: Zahl und der
// höchste Punkt des Wassers über dem Boden), die Größe (Aufbauten über dem Pflaster) und die Symmetrie aller
// Punkte von Stein, Figuren und Wasser – spiegelgleich (links/rechts um die Mitte) und drehgleich (um die Mitte,
// 1/k Umdrehung für k = 3 … 8). Beiwerk (Kübel, Bänke, Tauben, Moos, Blumen: citycore.js Bau.beiwerk) zählt zur Größe der
// Anlage, aber nicht zur Symmetrie: Ein Kübel am Rand machte sonst aus einem runden Brunnen einen schiefen, und er
// verschob die Mitte, um die gemessen wird. Was die Wertung sagt, steht so wirklich im Bild (Regel des Besitzers,
// 01.12.2026). Steht ein Brunnen dem ankommenden Wagen zugewandt (kit/brunnen-ankunft.js), wird er zum Messen
// zurückgedreht: Er ist deshalb nicht breiter und nicht weniger spiegelgleich.
import { writeFileSync, readFileSync } from 'node:fs';
import { abweichung } from './lib/brunnenmasse-vergleich.mjs';

const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { passOf, kleidKey } = await import('../src/world/kit/brunnenpass.js');
const { jedesKleid } = await import('./lib/festkleider.mjs');

const ZIEL = new URL('../src/game/brunnenmasse.js', import.meta.url);
const city = createCityKit(W);
const kit = city.fountains;

// Rasterweite für den Vergleich gespiegelter und gedrehter Punkte (m): grob genug für Rundungen von Hand gesetzter
// Teile, fein genug, dass eine Figur am Rand, ein Wappen vorn oder ein Schwengel auffallen
const Q = 0.06;

/** Die feste Anlage einschließlich der Zierden, ohne das bis zu 10 cm hohe Pflaster (bau), ohne Beiwerk der Brunnen (kern).
 * Für die Symmetrie bei laufendem Betrieb kommen die Strahlen hinzu (keine zufälligen Tropfen). */
function points(g) {
  const bau = [];
  const kern = [];
  const strahlen = [];
  const dreh = g.info.ankunft?.dreh ?? 0;
  const [s, c] = [Math.sin(dreh), Math.cos(dreh)];
  for (const k of ['tint', 'fixed', 'gloss', 'roof', 'water']) {
    const attr = g[k]?.attributes;
    if (!attr) continue;
    const a = attr.position.array;
    const neben = (g.info.beiwerk ?? []).filter(([teil]) => teil === k);
    for (let i = 0; i < a.length; i += 3) {
      const p = dreh ? [a[i] * c - a[i + 2] * s, a[i + 1], a[i] * s + a[i + 2] * c] : [a[i], a[i + 1], a[i + 2]];
      if (k === 'water') {
        if (attr.aKind.array[i / 3] === 1) strahlen.push(p);
      } else if (p[1] > 0.101) {
        bau.push(p);
        if (!neben.some(([, von, bis]) => i / 3 >= von && i / 3 < bis)) kern.push(p);
      }
    }
  }
  return { bau, kern, strahlen };
}

// Je Achse reichen 2048 Zellen von 6 cm für die Modelle samt Strahlen.
const key = (x, y, z) => (x * 2048 + y) * 2048 + z;

/** Anteil der Punkte, deren Bild unter f (x, z → x', z') wieder ein Punkt ist (auf Q genau, Nachbarzellen zählen). */
function share(P, set, f) {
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

function measure(P) {
  let h = 0;
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const [x, y, z] of P) {
    h = Math.max(h, y);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  return { w: x1 - x0, d: z1 - z0, h, cx, cz };
}

function symmetry(P, { cx, cz }) {
  // Für den Treffer zählen alle Punkte, nur die Stichprobe wird ausgedünnt.
  const set = new Set(P.map(([x, y, z]) => key(Math.round(x / Q), Math.round(y / Q), Math.round(z / Q))));
  // höchstens 6000 Punkte (gleichmäßig ausgedünnt): genügt für den Anteil, und das Messen bleibt schnell
  const step = Math.max(1, Math.ceil(P.length / 6000));
  const S = P.filter((_, i) => i % step === 0);
  const spiegel = share(S, set, (x, z) => [2 * cx - x, z]);
  let rund = 0;
  let k = 0;
  for (let n = 3; n <= 8; n++) {
    const a = (2 * Math.PI) / n;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const v = share(S, set, (x, z) => [cx + (x - cx) * c - (z - cz) * s, cz + (x - cx) * s + (z - cz) * c]);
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
for (const p of jedesKleid(places)) {
  const pass = passOf(p);
  const group = kit.forPlace(pass, p.key, 0);
  const def = group.userData.info.def ?? pass.kind;
  const g = kit.geo(def);
  const info = g.info;
  const { bau, kern, strahlen } = points(g);
  if (!kern.length || !!strahlen.length !== !!info.jets) throw new Error(p.key + ': Aufbau oder Strahlen fehlen');
  const m = measure(bau);
  const mitte = measure(kern);
  const aus = symmetry(kern, mitte);
  const an = strahlen.length ? symmetry(kern.concat(strahlen), mitte) : aus;
  rows.push([kleidKey(p.key, pass), [r2(info.jets?.top ?? 0), info.jets?.n ?? 0, r2(m.w), r2(m.d), r2(m.h), r2(an.spiegel), r2(an.rund), an.k, r2(aus.spiegel), r2(aus.rund)]]);
  kinds.add(pass.kind);
  group.userData.unref?.();
}

const text = `// Maße des Hauptbrunnens jedes Orts, wie er in der Welt steht – gemessen von tools/brunnen-messen.mjs an der
// Geometrie des Spiels (nicht von Hand: bei einer Änderung an Brunnen oder Brunnenpass neu messen; tools/wertung-test.mjs
// prüft, dass die Tabelle stimmt). Je Ort (Kennung der Karte), am Ende die Brunnen im Festschmuck ('Birx:ostern'):
// [Spritzhöhe in m über dem Boden, Zahl der Strahlen, Breite, Tiefe und Höhe der Anlage über dem Pflaster in m,
//  Anteil spiegelgleich, Anteil drehgleich, Ordnung der besten Drehung, die beiden Anteile ohne Strahlen]
// Reine Daten (läuft unter Node).
export const MASSE = {
${rows.map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}
};
`;

if (process.argv.includes('--pruefen')) {
  const alt = readFileSync(ZIEL, 'utf8');
  const zeile = abweichung(alt, text);
  if (zeile) {
    console.error('src/game/brunnenmasse.js weicht ab. Neu messen mit node tools/brunnen-messen.mjs\n' + zeile);
    process.exit(1);
  }
  console.log(`Maße stimmen: ${rows.length} Brunnen, ${kinds.size} Arten`);
} else {
  writeFileSync(ZIEL, text);
  console.log(`${rows.length} Brunnen gemessen (${kinds.size} Arten) → src/game/brunnenmasse.js`);
}

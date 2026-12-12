// B8 Häuser-Prototyp (Gate 3, Schalter ?haeuser=neu): Dreiecksbudget der neuen Nahform je Hausbaustein,
// Fernform (ab 260 m) unverändert, keine kaputten Ecken. Ohne Schalter baut der Baukasten wie bisher
// (das prüfen Bilderbogen und Welt-Probe am Bild); hier wird HAEUSER.neu im Speicher umgeschaltet.
// Budget aus Phase A: je nahem Haus im Mittel +100 bis +170 Dreiecke; große Stadthäuser (Art city, viele
// flache Fenster) dürfen im Mittel bis +300, kein Baustein mehr als 40 % über seiner bisherigen Nahform.

// Minimaler DOM-Ersatz wie in citykit-test: die Baukästen malen ihre Schilder auf Canvas (hier ohne Bild)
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
const { HAEUSER } = await import('../src/world/kit/citycore.js');

const ARTEN = ['village', 'shop', 'town', 'city'];
const TEILE = ['tint', 'fixed', 'gloss', 'water', 'light'];
let fehler = 0;
const ok = (b, msg) => {
  if (!b) {
    fehler++;
    console.error('✗ ' + msg);
  }
};

/** Dreiecke, Ecken und eine Prüfsumme der Lagen eines gebauten Bausteins (alle Materialteile). */
function mass(g) {
  let tris = 0;
  let ecken = 0;
  let summe = 0;
  let kaputt = 0;
  for (const k of TEILE) {
    const x = g && g[k];
    if (!x) continue;
    const pos = x.attributes.position.array;
    tris += (x.index ? x.index.count : x.attributes.position.count) / 3;
    ecken += x.attributes.position.count;
    for (let i = 0; i < pos.length; i++) {
      if (!Number.isFinite(pos[i])) kaputt++;
      summe += pos[i] * ((i % 7) + 1);
    }
  }
  return { tris, ecken, summe, kaputt };
}

function baue() {
  const city = createCityKit(W);
  const out = {};
  for (const name of city.town.list()) {
    const kind = city.info(name).kind;
    if (!ARTEN.includes(kind)) continue;
    out[name] = { kind, nah: mass(city.town.geo(name, false)), fern: mass(city.town.geo(name, true)) };
  }
  return out;
}

HAEUSER.neu = false;
const alt = baue();
HAEUSER.neu = true;
const neu = baue();
HAEUSER.neu = false;

const je = {};
let schlimmst = { name: '', q: 0 };
const gleich = [];
for (const [name, a] of Object.entries(alt)) {
  const b = neu[name];
  ok(b, `${name}: fehlt im neuen Bau`);
  if (!b) continue;
  ok(b.nah.kaputt === 0 && b.fern.kaputt === 0, `${name}: ${b.nah.kaputt + b.fern.kaputt} ungültige Lagen`);
  ok(b.fern.tris === a.fern.tris && Math.abs(b.fern.summe - a.fern.summe) < 1e-3 * Math.max(1, Math.abs(a.fern.summe)),
    `${name}: Fernform geändert (${a.fern.tris} → ${b.fern.tris} Dreiecke)`);
  // Bausteine ohne Fenster nach Variante A (Wartehäuschen, Glastürme, Parkhaus …) bleiben, wie sie sind
  ok(b.nah.tris >= a.nah.tris, `${name}: neue Nahform ärmer (${a.nah.tris} → ${b.nah.tris})`);
  if (b.nah.tris === a.nah.tris) gleich.push(name);
  const q = b.nah.tris / a.nah.tris;
  if (q > schlimmst.q) schlimmst = { name, q };
  ok(q <= 1.4, `${name}: Nahform +${((q - 1) * 100).toFixed(0)} % (Grenze 40 %)`);
  const p = (je[a.kind] ??= { n: 0, plus: 0, ecken: 0 });
  p.n++;
  p.plus += b.nah.tris - a.nah.tris;
  p.ecken += b.nah.ecken - a.nah.ecken;
}
const zeilen = [];
for (const kind of ARTEN) {
  const p = je[kind];
  ok(p && p.n > 0, `keine Häuser der Art ${kind}`);
  if (!p) continue;
  const plus = p.plus / p.n;
  const grenze = kind === 'city' ? 300 : 170;
  ok(plus <= grenze, `${kind}: im Mittel +${plus.toFixed(0)} Dreiecke je Haus (Grenze +${grenze})`);
  ok(plus >= 60, `${kind}: im Mittel nur +${plus.toFixed(0)} Dreiecke, kommt die neue Nahform überhaupt an?`);
  zeilen.push(`${kind} ${p.n}× +${plus.toFixed(0)}`);
}

if (fehler) {
  console.error(`haeuser-test: ${fehler} Fehler`);
  process.exit(1);
}
console.log(`✓ haeuser-test: Nahform je Haus im Mittel ${zeilen.join(', ')} Dreiecke; höchstens +${((schlimmst.q - 1) * 100).toFixed(0)} % (${schlimmst.name}); Fernform unverändert; ${gleich.length} Bausteine ohne neue Fenster gleich`);

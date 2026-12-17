// Keine Baumkrone in einem Haus (Michael am 17.12.2026, Bild vor dem Kino in Ahlen: „Die neuen Bäume clippen sich in
// die Gebäude rein“). Der Ortsplan (layout.js kronenFrei) misst jede Krone gegen ein Zellenraster der Häuser
// (city.js formOf). Geprüft wird unabhängig davon an den Dreiecken: Jede Ecke der Krone ab 2,3 m Höhe (wie gebaut, an
// ihrem Platz und gedreht) gegen die Hüllen der Dreiecke jedes Hauses in der Nähe, je 0,5-m-Höhenband; als Klemme gilt,
// was mehr als 0,15 m in eine Hülle ragt. Dazu die Gegenprobe: Ohne kronenFrei (opts.formOf fehlt) klemmen in denselben
// Orten Kronen, an Kino, Hotel, Bürohaus oder Alpenhaus – die Messung sieht also, was das Bild zeigte.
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
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { dreieckeVon } = await import('./lib/durchsicht.mjs');

let failed = 0;
const ok = (c, msg) => {
  if (!c) {
    failed++;
    console.log('FEHLER: ' + msg);
  }
};
const city = createCityKit(W);
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const kitOf = (n) => ['town', 'street', 'rest'].map((k) => city[k]).find((k) => k.list().includes(n));
const KRONE = new Map();
const krone = (n) => {
  if (!KRONE.has(n)) KRONE.set(n, dreieckeVon(kitOf(n).build(n)).flatMap((t) => t.slice(0, 3)).filter((p) => p[1] > 2.3));
  return KRONE.get(n);
};
const B = 0.5;
const HUELLE = new Map();
const huelle = (n) => {
  if (!HUELLE.has(n)) {
    const bands = [];
    for (const t of dreieckeVon(kitOf(n).build(n))) {
      const e = t.slice(0, 3);
      const box = [Math.min(...e.map((p) => p[0])), Math.max(...e.map((p) => p[0])), Math.min(...e.map((p) => p[2])), Math.max(...e.map((p) => p[2]))];
      const ys = e.map((p) => p[1]);
      for (let k = Math.floor(Math.min(...ys) / B); k <= Math.floor(Math.max(...ys) / B); k++) (bands[k] ??= []).push(box);
    }
    HUELLE.set(n, bands);
  }
  return HUELLE.get(n);
};
/** Wie tief ragt die Krone des Baums it in ein Haus der Liste? [Meter, Haus] */
function klemme(it, haeuser) {
  const c = Math.cos(it.ry);
  const s = Math.sin(it.ry);
  let best = 0;
  let wen = null;
  for (const [lx, ly, lz] of krone(it.name)) {
    const wx = it.x + lx * c + lz * s;
    const wz = it.z - lx * s + lz * c;
    for (const h of haeuser) {
      if (Math.hypot(h.x - wx, h.z - wz) > 40) continue;
      const dx = wx - h.x;
      const dz = wz - h.z;
      const hc = Math.cos(h.ry);
      const hs = Math.sin(h.ry);
      const hx = dx * hc - dz * hs;
      const hz = dx * hs + dz * hc;
      for (const [x0, x1, z0, z1] of huelle(h.name)[Math.floor((it.y + ly - h.y) / B)] ?? []) {
        const pen = Math.min(hx - x0, x1 - hx, hz - z0, z1 - hz);
        if (pen > best) {
          best = pen;
          wen = h.name;
        }
      }
    }
  }
  return [best, wen];
}
// Orte mit Kino, Hotel, Bürohaus, Alpen- und Schwarzwaldhäusern, Kolonial- und Bäderläden (dort klemmte es)
const ORTE = ['Ahlen', 'Amsterdam', 'Augsburg', 'Aachen', 'Arles', 'Bonn', 'Bad Hindelang', 'Bacharach', 'Arona', 'Barcelona', 'Baden-Baden', 'Bergen', 'Frankfurt am Main', 'Hanau', 'Fulda', 'Binz', 'Titisee-Neustadt'];
const planOf = (p, mit) => {
  const sec = { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + townLen(p.pop), spotS: 5000 + Math.round(townLen(p.pop) * 0.6), frame: 7 };
  const K = mit ? city : { ...city, planTown: (pl, o) => city.planTown(pl, { ...o, formOf: null }) };
  return townPlan(K, sec);
};
let baeume = 0;
let vorher = 0;
let orte = 0;
for (const name of ORTE) {
  const p = places.find((q) => q.name === name);
  if (!p) continue;
  orte++;
  for (const mit of [false, true]) {
    const plan = planOf(p, mit);
    const haeuser = plan.items.filter((it) => HAUS.has(city.info(it.name).kind));
    for (const it of plan.items) {
      if (city.info(it.name).kind !== 'tree') continue;
      const [t, wen] = klemme(it, haeuser);
      if (!mit) {
        if (t > 0.15) vorher++;
        continue;
      }
      baeume++;
      ok(t <= 0.15, `${name}: ${it.name} bei u ${Math.round(-it.z)} ragt ${t.toFixed(2)} m in ${wen}`);
    }
  }
}
ok(orte >= 12, `nur ${orte} Orte gefunden`);
ok(vorher >= 10, `Gegenprobe: ohne kronenFrei klemmen nur ${vorher} Kronen (die Messung sieht die Klemmen nicht mehr)`);
console.log(`${orte} Orte, ${baeume} Bäume: keine Krone in einem Haus (ohne kronenFrei wären es ${vorher})`);
process.exit(failed ? 1 : 0);

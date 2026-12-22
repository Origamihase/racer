// Gleich hohe Flächen (Z-Fighting). Michaels Testfahrt am 16.12.2026: „Der rote Teppich vor dem Kino flimmert“. Der
// Teppich lag mit seiner Oberkante genau auf Gehweghöhe (STREET.top, 0,12 m): Teppich (Netz des Orts) und Gehweg (Netz
// des Straßenbaus) waren gleich tief, welcher gewann, entschied die Rundung, und die ändert sich mit jedem Meter der
// Fahrt. Jetzt liegt er 1 cm darüber. Geprüft wird die ganze Klasse, ohne Grafikkarte:
//  1. In den Lageplänen aller Orte (wie im Spiel, xxl/towns.js): keine nach oben weisende Fläche eines Bausteins (nah
//     und fern) bis auf TOL genau auf Gehweghöhe über dem Gehweg (zwischen Bordstein und Häuserflucht) und keine genau
//     auf Fahrbahnhöhe über der Fahrbahn. Gegenprobe: der alte Teppich fiele auf.
//  2. Die weichen Bodenflecken (citycore.js FLECK) liegen in einer Höhe, die keine Fläche eines Bausteins teilt, weder
//     über seinem Fuß noch auf Gehweghöhe über dem Fuß eines Hauses. Sie lagen 2 cm hoch, genau wie Türstufen, der
//     Vorplatz des Bahnhofs und die Sockel der Ladesäulen: Wer darüber ging, dessen Fleck flimmerte (gefunden mit der
//     Bildprüfung, die jedes Netz in eigener Farbe zeichnet und um 1 mm hin und her schiebt).
//   node tools/koplanar-test.mjs
const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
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
const { Bau, FLECK } = await import('../src/world/kit/citycore.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 30) console.error('FEHLER: ' + msg);
  }
}
const t0 = Date.now();
const city = createCityKit(W);
const TOL = 0.002; // so nah beieinander gelten zwei Flächen als gleich hoch
const MIN_AREA = 1e-4; // 1 cm²

/**
 * Flache, nach oben weisende Dreiecke einer Geometrie: { y (Höhe), lo, hi (tiefste und höchste Ecke), x, z (Schwerpunkt),
 * a (Fläche) } je Millimeter der Höhe.
 */
function obenflaechen(geos) {
  const map = new Map();
  for (const geo of geos) {
    if (!geo || !geo.attributes || !geo.attributes.position) continue;
    const P = geo.attributes.position.array;
    const idx = geo.index ? geo.index.array : null;
    const n = idx ? idx.length : P.length / 3;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = (idx ? idx[t] : t) * 3;
      const b = (idx ? idx[t + 1] : t + 1) * 3;
      const c = (idx ? idx[t + 2] : t + 2) * 3;
      const ux = P[b] - P[a];
      const uy = P[b + 1] - P[a + 1];
      const uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a];
      const vy = P[c + 1] - P[a + 1];
      const vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len < 2 * MIN_AREA || ny < 0.999 * len) continue;
      const y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3;
      const k = Math.round(y * 1000);
      let list = map.get(k);
      if (!list) map.set(k, (list = []));
      const lo = Math.min(P[a + 1], P[b + 1], P[c + 1]);
      const hi = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      list.push({ y, lo, hi, x: (P[a] + P[b] + P[c]) / 3, z: (P[a + 2] + P[b + 2] + P[c + 2]) / 3, a: len / 2 });
    }
  }
  return map;
}
const cache = new Map();
function flaechenVon(name, far) {
  const key = name + '|' + (far ? 1 : 0);
  let m = cache.get(key);
  if (m) return m;
  // (ein Baustein ohne make baut sich selbst, build: ohne Geometrie hier)
  const g = city.kitOf(name).geo(name, far);
  m = g ? obenflaechen([g.tint, g.fixed, g.roof, g.gloss, g.water, g.light]) : new Map();
  cache.set(key, m);
  return m;
}
/** Flächen der Karte m, die ganz in lokaler Höhe h (± tol) liegen (eine leicht schräge, die h nur kreuzt, zählt nicht). */
function inHoehe(m, h, tol) {
  const out = [];
  const k0 = Math.round((h - tol) * 1000);
  const k1 = Math.round((h + tol) * 1000);
  for (let k = k0; k <= k1; k++) for (const f of m.get(k) || []) if (f.lo >= h - tol && f.hi <= h + tol) out.push(f);
  return out;
}

// --- 1. Lagepläne: nichts genau auf dem Gehweg, nichts genau auf der Fahrbahn ----------------------------------------
// Gehweg: vom Bordstein bis zur Häuserflucht (STREET.pave) auf Höhe STREET.top, Fahrbahn dazwischen auf Höhe 0 (je ein
// Netz des Straßenbaus, roadkit.js); die Kanten selbst zählen nicht (dort stoßen Flächen nur aneinander)
const GEHWEG = [
  [STREET.curbR + 0.02, STREET.curbR + STREET.pave - 0.02],
  [STREET.curbL - STREET.pave + 0.02, STREET.curbL - 0.02],
];
const FAHRBAHN = [STREET.curbL + 0.05, STREET.curbR - 0.05];
const inBand = (x, [a, b]) => x > a && x < b;
/** Fehler eines Plan-Stücks it (name, x, y, z, ry, s) mit den Flächen m: [{ wo, x, z, a }]. */
function pruefeStueck(it, m) {
  const s = it.s ?? 1;
  const cs = Math.cos(it.ry ?? 0);
  const sn = Math.sin(it.ry ?? 0);
  const y = it.y ?? 0;
  const out = [];
  for (const [wo, H, baender] of [['Gehweg', STREET.top, GEHWEG], ['Fahrbahn', 0, [FAHRBAHN]]]) {
    let a = 0;
    let at = null;
    for (const f of inHoehe(m, (H - y) / s, TOL / s)) {
      const x = it.x + (f.x * cs + f.z * sn) * s;
      if (!baender.some((b) => inBand(x, b))) continue;
      a += f.a * s * s;
      at ||= [x, it.z + (-f.x * sn + f.z * cs) * s];
    }
    if (a > MIN_AREA) out.push({ wo, a, at });
  }
  return out;
}
{
  // Gegenprobe: der alte Teppich (Oberkante 0,12 m) vor einem Haus der rechten Seite fällt auf, der neue nicht
  const teppich = (h) => {
    const b = new Bau({ lod: 0 });
    b.F.box(0, 0, 1.2, 5, h, 2.4, 0xc03030, { skip: 'b', k: 0.9 });
    return obenflaechen([b.done({ name: 'teppich' }).fixed]);
  };
  const vorHaus = { x: STREET.curbR + STREET.pave, y: 0, z: -40, ry: -Math.PI / 2 };
  const alt = pruefeStueck(vorHaus, teppich(STREET.top));
  ok(alt.length === 1 && alt[0].wo === 'Gehweg' && Math.abs(alt[0].a - 12) < 0.01, `Gegenprobe: der alte Teppich (0,12 m) fällt nicht auf (${JSON.stringify(alt)})`);
  ok(pruefeStueck(vorHaus, teppich(0.13)).length === 0, 'Gegenprobe: der Teppich 1 cm über dem Gehweg fällt auf');
  ok(pruefeStueck({ ...vorHaus, x: -1.1, ry: Math.PI / 2 }, teppich(STREET.top)).length === 1, 'Gegenprobe: der alte Teppich links fällt nicht auf');
}
const funde = new Map();
let orte = 0;
let stuecke = 0;
for (const p of places) {
  const len = townLen(p.pop);
  const plan = townPlan(city, { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) });
  orte++;
  // (dazu Hochbahn, Tafeln und Schilder der SkylineTV-LIVE-Stadt)
  for (const it of [...plan.items, ...(plan.modell?.bauten ?? [])]) {
    if (!it.name) continue;
    stuecke++;
    for (const far of [false, true]) {
      for (const f of pruefeStueck(it, flaechenVon(it.name, far))) {
        const key = `${it.name}${far ? ' (fern)' : ''} auf ${f.wo === 'Gehweg' ? 'Gehweghöhe über dem Gehweg' : 'Fahrbahnhöhe über der Fahrbahn'}`;
        const r = funde.get(key) || { n: 0, a: 0, bsp: `${p.name}, x ${f.at[0].toFixed(2)} z ${f.at[1].toFixed(1)}, ${f.a.toFixed(3)} m²` };
        r.n++;
        r.a += f.a;
        funde.set(key, r);
      }
    }
  }
}
ok(orte === places.length && orte >= 400, `nur ${orte} Lagepläne geprüft`);
for (const [key, r] of funde) ok(false, `${key}: ${r.n}× im Lageplan (${r.a.toFixed(2)} m², z. B. ${r.bsp})`);

// --- 2. Bodenflecken: ihre Höhe teilt keine Fläche ------------------------------------------------------------------
let teile = 0;
const flecken = [];
for (const kn of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest', 'modellstadt']) {
  const kit = city[kn];
  for (const name of kit.list()) {
    for (const far of [false, true]) {
      const g = kit.geo(name, far);
      if (!g || (far && !(g.info && g.info.far))) continue;
      teile++;
      const m = flaechenVon(name, far);
      for (const h of [FLECK.y, STREET.top + FLECK.y]) {
        const a = inHoehe(m, h, TOL).reduce((s, f) => s + f.a, 0);
        if (a > MIN_AREA) flecken.push(`${kn}/${name}${far ? ' (fern)' : ''}: ${a.toFixed(3)} m² in ${h.toFixed(3)} m`);
      }
    }
  }
}
ok(teile > 1500, `nur ${teile} Bausteine geprüft`);
for (const f of flecken) ok(false, `Fläche in der Höhe der Bodenflecken (FLECK.y über dem Fuß oder über dem Gehweg): ${f}`);

console.log(`koplanar-test: ${orte} Lagepläne (${stuecke} Stücke), ${teile} Bausteine, ${checks} Prüfungen, ${fails} Fehler, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(fails ? 1 : 0);

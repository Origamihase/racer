// Tafeln und Masten im Ort stehen frei (Code-Audit 11, Runde 12, R12-W1, 19.12.2026): Die Ortsende-Tafel stand in 84
// der 427 Orte in einem geparkten Auto (67) oder unter der Krone eines Straßenbaums – der Ortsplan ließ Autos bis 2 m
// vor dem Ortsende parken, die Tafel steht 6 m davor im selben Streifen. Geprüft wird die ganze Klasse, ohne Grafik:
// Für jeden Ort der Karte, so wie die XXL-Welt ihn plant (xxl/towns.js townPlan), als Ortsdurchfahrt, als Startort und
// mit der Ladesäule hinter dem Brunnenplatz (parks.js postAt), steht auf dem Platz jeder Tafel und jedes Masts, den der
// Schilderplan in diesem Abschnitt aufstellt (signplan.js sectionSigns: Ortstafel, Ortsende, „Ladesäule … m“, Stele,
// Blitzer, Kaugummiautomat), nichts Hohes des Orts – gemessen wie bei den Blitzern (layout.js poleBlockers: 1,8 × 2 m,
// bei Bäumen die Krone). Gegenprobe an jedem dritten Ort: ohne die Masten des Schilderplans (opts.poles weg) findet dieselbe Prüfung die
// Ortsende-Tafeln von vorher.
//   node tools/tafelplatz-test.mjs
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
const { poleBlockers } = await import('../src/world/kit/layout.js');
const { places, townLen, spotIn } = await import('../src/map/graph.js');
const { postAt } = await import('../src/map/parks.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { sectionSigns } = await import('../src/world/xxl/signplan.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 30) console.error('FEHLER: ' + msg);
  }
}

const city = createCityKit(W);
const info = (n) => city.info(n);
/** Was auf den Plätzen der Tafeln und Masten des Abschnitts sec im Plan plan steht: ['Art bei u: Ding', …]. */
function verstellt(sec, plan) {
  const len = sec.s1 - sec.s0;
  const out = [];
  for (const e of sectionSigns(null, [], sec, [])) {
    const u = e.s - sec.s0;
    if (e.side !== 1 || u < 0 || u > len) continue;
    for (const i of poleBlockers(plan, { u, x: e.x }, info)) out.push(`${e.kind} bei u ${u.toFixed(1)}: ${plan.items[i].name} bei u ${(-plan.items[i].z).toFixed(1)}, x ${plan.items[i].x.toFixed(2)}`);
  }
  return out;
}

let tafeln = 0;
let hinter = 0;
let gegen = 0;
for (const p of places) {
  const len = townLen(p.pop);
  const spot = spotIn(len);
  const pa = postAt(p.i, len, spot);
  if (pa.after) hinter++;
  const arten = [
    ['Ortsdurchfahrt', { kind: 'stadt', place: p.i, node: 0, s0: 5000, s1: 5000 + len, spotS: 5000 + spot, postAt: pa, frame: 7 }],
    ['Startort', { kind: 'stadt', place: p.i, node: 0, s0: 0, s1: Math.max(len, 500), spotS: 0, start: true, frame: 7 }],
  ];
  for (const [art, sec] of arten) {
    const plan = townPlan(city, sec);
    tafeln += sectionSigns(null, [], sec, []).filter((e) => e.side === 1).length;
    const f = verstellt(sec, plan);
    ok(f.length === 0, `${p.name} (${art}): ${f.join('; ')}`);
  }
  // Gegenprobe (jeder dritte Ort, der Laufzeit wegen): ohne die Masten des Schilderplans steht vor dem Ortsende wieder etwas
  if (p.i % 3) continue;
  const sec = arten[0][1];
  const ohne = townPlan({ ...city, planTown: (pl, o) => city.planTown(pl, { ...o, poles: undefined }) }, sec);
  if (verstellt(sec, ohne).some((f) => f.startsWith('ortsende'))) gegen++;
}
ok(hinter > 20, `nur ${hinter} Orte mit der Ladesäule hinter dem Brunnenplatz`);
ok(gegen > 12, `Gegenprobe: ohne die Masten des Schilderplans nur ${gegen} Ortsende-Tafeln verstellt (vor der Korrektur 74 der 427 Orte)`);
console.log(`${places.length} Orte, ${tafeln} Tafeln und Masten im Ort, ${hinter} mit der Ladesäule hinter dem Brunnen; Gegenprobe ohne Masten (jeder dritte Ort): ${gegen} Ortsende-Tafeln verstellt`);
console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen` : `Alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);

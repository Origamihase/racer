// Tafeln und Masten im Ort stehen frei (Code-Audit 11, Runde 12, R12-W1, 19.12.2026): Die Ortsende-Tafel stand in 84
// der 427 Orte in einem geparkten Auto (67) oder unter der Krone eines Straßenbaums – der Ortsplan ließ Autos bis 2 m
// vor dem Ortsende parken, die Tafel steht 6 m davor im selben Streifen. Geprüft wird die ganze Klasse, ohne Grafik:
// Für jeden Ort der Karte, so wie die XXL-Welt ihn plant (xxl/towns.js townPlan), als Ortsdurchfahrt, als Startort und
// mit der Ladesäule hinter dem Brunnenplatz (parks.js postAt), steht auf dem Platz jeder Tafel und jedes Masts, den der
// Schilderplan in diesem Abschnitt aufstellt (signplan.js sectionSigns: Ortstafel, Ortsende, „Ladesäule … m“, Stele,
// Blitzer, Kaugummiautomat), nichts Hohes des Orts – gemessen wie bei den Blitzern (layout.js poleBlockers: 1,8 × 2 m,
// bei Bäumen die Krone). Gegenprobe an jedem dritten Ort: ohne die Masten des Schilderplans (opts.poles weg) findet dieselbe Prüfung die
// Ortsende-Tafeln von vorher.
//
// Und man sieht sie auch (Runde 84, A172, 01.01.2027): Kein geparktes Auto verdeckt „Ortsende“ oder „Ladesäule“ auf den
// letzten 60 m. Die Tafeln hingen auf 1,3 und 1,0 m Unterkante: In 152 der 427 Orte verdeckten Autos wenigstens ein Drittel
// von „Ortsende“, an 95 der 182 Säulen hinter dem Brunnen „Ladesäule 50 m“. Jetzt hängen sie auf 2 m, und der Lieferwagen
// (2,5 m hoch) parkt woanders (layout.js vorTafel). Gegenproben: mit der Unterkante von früher, und mit Lieferwagen.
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
const { poleBlockers, segHitsBox, STREET } = await import('../src/world/kit/layout.js');
const { places, townLen, spotIn } = await import('../src/map/graph.js');
const { postAt } = await import('../src/map/parks.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { sectionSigns } = await import('../src/world/xxl/signplan.js');
const { tafelMass } = await import('../src/world/xxl/signs.js');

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

/** So viele Meter vor der Tafel schaut der Fahrer hin (Auge STREET.eye, 1,2 m hoch). */
const BLICKE = [60, 50, 40, 30, 25, 20];
const AUGE = 1.2;
/**
 * Wie viel von der Tafel e des Abschnitts sec verdecken geparkte Autos höchstens, von den BLICKEN aus: 0 … 9 (drei mal
 * drei Punkte der Fläche). unten: Unterkante der Tafel (m).
 */
function verdeckt(sec, plan, e, unten) {
  const u = e.s - sec.s0;
  const { w, h } = tafelMass(e);
  const autos = plan.items.filter((it) => it.name.startsWith('car') && it.x > STREET.curbR && info(it.name).kind !== 'landmark' && -it.z < u + 2 && -it.z > u - 62);
  let max = 0;
  for (const d of BLICKE) {
    let n = 0;
    for (const a of [-0.38, 0, 0.38]) {
      for (const b of [0.12, 0.5, 0.88]) {
        const y = unten + b * h;
        // (höher als der Blick über seiner vorderen Kante: das Auto steht davor)
        if (autos.some(({ fp }) => segHitsBox(STREET.eye, d - u, e.x + a * w, -u, fp, 0) && fp.h > AUGE + (y - AUGE) * Math.min(1, (d - (u + fp.cz) + fp.hd) / d))) n++;
      }
    }
    max = Math.max(max, n);
  }
  return max;
}

let sichtbar = 0;
let tiefer = 0;
let hoch = 0;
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
    for (const e of sectionSigns(null, [], sec, [])) {
      if (!['ortsende', 'ladesaeule'].includes(e.kind) || e.s < sec.s0) continue;
      sichtbar++;
      const n = verdeckt(sec, plan, e, tafelMass(e).y);
      ok(n < 3, `${p.name} (${art}): Geparkte Autos verdecken ${n} von 9 Punkten der Tafel „${e.kind}“`);
      if (e.kind === 'ortsende' && verdeckt(sec, plan, e, 1.3) >= 3) tiefer++;
    }
  }
  // Gegenprobe (jeder dritte Ort, der Laufzeit wegen): ohne die Masten des Schilderplans steht vor dem Ortsende wieder etwas
  if (p.i % 3) continue;
  const sec = arten[0][1];
  const ohne = townPlan({ ...city, planTown: (pl, o) => city.planTown(pl, { ...o, poles: undefined }) }, sec);
  if (verstellt(sec, ohne).some((f) => f.startsWith('ortsende'))) gegen++;
  if (sectionSigns(null, [], sec, []).some((e) => e.kind === 'ortsende' && verdeckt(sec, ohne, e, tafelMass(e).y) >= 3)) hoch++;
}
ok(hinter > 20, `nur ${hinter} Orte mit der Ladesäule hinter dem Brunnenplatz`);
ok(gegen > 12, `Gegenprobe: ohne die Masten des Schilderplans nur ${gegen} Ortsende-Tafeln verstellt (vor der Korrektur 74 der 427 Orte)`);
ok(sichtbar > 860, `nur ${sichtbar} Tafeln auf freie Sicht geprüft`);
ok(tiefer > 100, `Gegenprobe: mit der Unterkante auf 1,3 m verdecken Autos nur ${tiefer} Ortsende-Tafeln`);
ok(hoch > 3, `Gegenprobe: mit Lieferwagen davor sind an jedem dritten Ort nur ${hoch} Ortsende-Tafeln verdeckt`);
console.log(`${places.length} Orte, ${tafeln} Tafeln und Masten im Ort, ${hinter} mit der Ladesäule hinter dem Brunnen; Gegenprobe ohne Masten (jeder dritte Ort): ${gegen} Ortsende-Tafeln verstellt. ${sichtbar} Tafeln frei zu sehen, mit der alten Unterkante ${tiefer} Ortsende-Tafeln hinter Autos, mit Lieferwagen ${hoch} an jedem dritten Ort`);
console.log(fails ? `${fails} von ${checks} Prüfungen fehlgeschlagen` : `Alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);

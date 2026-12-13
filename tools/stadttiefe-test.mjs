// Stadttiefe (Ausbaustufe „Stylized 3D“, Paket B9b, Prototyp hinter ?debug&stadttiefe=neu, layout.js planTiefe):
// zweite und stellenweise dritte Häuserreihe, Lücken hinter Parks und Plätzen geschlossen, Querstraßen-Stummel, Höfe und
// Gärten. Für jeden Ort der Karte, so wie die XXL-Welt ihn plant (xxl/towns.js townPlan):
//  - ohne Schalter ist der Plan derselbe wie bisher, mit Schalter kommt nur dazu (alles Übrige Stück für Stück gleich,
//    Brunnen, Gehende und Plätze ebenso);
//  - alles Neue steht in der Fernform (it.fern), stößt an kein Haus, Wahrzeichen und keinen Turm, ragt nicht in den
//    Fluss, bleibt zwischen 6 m hinter der Flucht und seiner tiefsten Hinterkante, in einer Sichtlücke erst ab der Tiefe,
//    ab der sie nichts mehr verdeckt, und die Brunnen bleiben vom Fahrersitz aus frei zu sehen;
//  - gebaut (Hanau, Fulda, Petersberg, Frankfurt, ein Dorf): gleich viele Zeichenaufrufe (Netze) und Materialien wie ohne,
//    höchstens +45 % Dreiecke im ganzen Ort; die Zahlen und die Bauzeit in Schritten stehen in der Ausgabe;
//  - die Zufallsfolge des Spiels (three.js würfelt die Kennungen der Geometrien) steht nach Plan und Bau jedes Orts an
//    derselben Stelle wie ohne Schalter (citycore.js stumm): Verkehr und Chat laufen in beiden Fassungen gleich, so
//    lassen sich die Bilder und die Bildzeit auf dem Laptop vergleichen. Gezählt in zwei frischen Prozessen (--wuerfe).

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
const L = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { riverHits } = await import('../src/map/rivers.js');

// Kindprozess: Würfe nach Plan und Bau einer Folge von Orten zählen (ohne oder mit Schalter)
const FOLGE = ['Bad Salzschlirf', 'Hanau', 'Petersberg', 'Fulda', 'Frankfurt am Main', 'Erlensee', 'Witzenhausen'];
if (process.argv[2] === '--wuerfe') {
  let n = 0;
  const r0 = Math.random;
  Math.random = () => (n++, r0());
  const kit = createCityKit(W);
  const an = process.argv[3] === '1';
  const out = [];
  for (const name of FOLGE) {
    const p = places.find((q) => q.name === name);
    const plan = kit.planTown(p, { len: townLen(p.pop), tiefe: an });
    out.push(n);
    kit.release?.(kit.buildTown(plan, {}));
    out.push(n);
  }
  console.log(JSON.stringify(out));
  process.exit(0);
}

const city = createCityKit(W);
const fehler = [];
const ok = (c, msg) => {
  if (!c && fehler.length < 40) fehler.push(msg);
  return c;
};
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const hoch = (it) => HAUS.has(city.info(it.name).kind) || city.info(it.name).kind === 'landmark';
const touches = (a, b, p = 0.3) => a[0] < b[1] - p && b[0] < a[1] - p && a[2] < b[3] - p && b[2] < a[3] - p;
const dOf = (side, b) => (side > 0 ? [b[0] - L.STREET.curbR, b[1] - L.STREET.curbR] : [L.STREET.curbL - b[1], L.STREET.curbL - b[0]]);
const planOf = (p, an) => {
  L.STADTTIEFE.neu = an;
  const sec = { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + townLen(p.pop), spotS: 5000 + Math.round(townLen(p.pop) * 0.6), frame: 7 };
  const plan = townPlan(city, sec);
  L.STADTTIEFE.neu = false;
  return plan;
};
const ohneTiefe = (items) => JSON.stringify(items.filter((it) => !it.tiefe));
const je = {};
let n = 0;
for (const p of places) {
  const a = planOf(p, false);
  const b = planOf(p, true);
  const name = p.name;
  ok(!a.tiefe && !a.items.some((it) => it.tiefe || it.fern), `${name}: ohne Schalter Stadttiefe im Plan`);
  ok(ohneTiefe(b.items) === JSON.stringify(a.items), `${name}: mit Schalter ist der übrige Plan anders`);
  ok(JSON.stringify(b.fountains) === JSON.stringify(a.fountains) && JSON.stringify(b.walkers) === JSON.stringify(a.walkers) && JSON.stringify(b.squares) === JSON.stringify(a.squares), `${name}: Brunnen, Gehende oder Plätze anders`);
  if (!b.tiefe) {
    ok(false, `${name}: keine Stadttiefe geplant`);
    continue;
  }
  const neu = b.items.filter((it) => it.tiefe);
  ok(neu.every((it) => it.fern === true), `${name}: Stadttiefe nicht in der Fernform`);
  const alt = b.items.filter((it) => !it.tiefe && hoch(it)).map((it) => L.aabb(it.fp));
  const haeuser = neu.filter((it) => HAUS.has(city.info(it.name).kind));
  for (const it of haeuser) {
    const bx = L.aabb(it.fp);
    const side = bx[0] + bx[1] > L.STREET.curbL + L.STREET.curbR ? 1 : -1;
    const [f, h] = dOf(side, bx);
    ok(f >= L.STREET.pave + 6 - 0.01 && h <= b.tiefe.maxD + 0.01, `${name}: ${it.name} bei u ${Math.round(-it.z)} liegt ${f.toFixed(1)}–${h.toFixed(1)} m hinter dem Bordstein`);
    ok(!alt.some((q) => touches(q, bx)), `${name}: ${it.name} bei u ${Math.round(-it.z)} stößt an ein Haus oder Wahrzeichen`);
    ok(!haeuser.some((o) => o !== it && touches(L.aabb(o.fp), bx)), `${name}: zwei Häuser der Stadttiefe übereinander bei u ${Math.round(-it.z)}`);
    ok(!b.river || !riverHits(b.river, bx[0], bx[1], -bx[3], -bx[2], b.river.bank), `${name}: ${it.name} im Fluss`);
    for (const v of b.tiefe.sicht) {
      if (v.side !== side || -bx[2] <= v.u0 - 2 || -bx[3] >= v.u1 + 2) continue;
      ok(v.tief !== null && f >= v.tief - 0.01, `${name}: ${it.name} verstellt die Sichtlücke ${Math.round(v.u0)}–${Math.round(v.u1)}`);
    }
  }
  for (const f of b.fountains) ok(L.sightBlockers(b, f).length === 0, `${name}: Brunnen ${f.kind} verdeckt`);
  const g = (je[b.size] ??= { orte: 0, haeuser: 0, stummel: 0 });
  g.orte++;
  g.haeuser += b.tiefe.haeuser;
  g.stummel += b.tiefe.stummel;
  n++;
}
// gebaut: Aufrufe und Materialien gleich, Dreiecke im Rahmen, Bauzeit in Schritten
const zeilen = [];
const zaehl = (g) => {
  let netze = 0;
  let tris = 0;
  const mats = new Set();
  g.traverse((o) => {
    if (!o.isMesh) return;
    netze++;
    mats.add(o.material.uuid ?? o.material);
    tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return { netze, tris, mats: mats.size };
};
const dorf = places.find((q) => q.pop < 3000 && townLen(q.pop) >= 300) ?? places[0];
for (const name of ['Hanau', 'Fulda', 'Petersberg', 'Frankfurt am Main', dorf.name]) {
  const p = places.find((q) => q.name === name);
  const r = {};
  // einmal vorweg gebaut: beide messen mit bekannten Bausteinen (warm), der erste Bau eines Orts zählt hier nicht
  for (const an of [false, true]) city.release?.(city.buildTown(planOf(p, an), {}));
  for (const an of [false, true]) {
    const g = city.buildTown(planOf(p, an), { lazy: true });
    const st = [];
    for (;;) {
      const t0 = performance.now();
      const mehr = g.step();
      st.push(performance.now() - t0);
      if (!mehr) break;
    }
    r[an] = { ...zaehl(g), ms: st.reduce((x, y) => x + y, 0), max: Math.max(...st) };
    city.release?.(g);
  }
  const z = (r.true.tris / r.false.tris - 1) * 100;
  ok(r.true.netze === r.false.netze && r.true.mats === r.false.mats, `${name}: ${r.false.netze} → ${r.true.netze} Netze, ${r.false.mats} → ${r.true.mats} Materialien`);
  ok(z <= 45, `${name}: +${z.toFixed(0)} % Dreiecke`);
  zeilen.push(`${name} ${Math.round(r.false.tris)} → ${Math.round(r.true.tris)} Dreiecke (+${z.toFixed(0)} %), ${r.true.netze} Netze wie ohne, Bau warm ${r.false.ms.toFixed(0)} → ${r.true.ms.toFixed(0)} ms (größter Schritt ${r.false.max.toFixed(0)} → ${r.true.max.toFixed(0)} ms)`);
}
{
  const { execFileSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const zaehle = (an) => JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--wuerfe', an ? '1' : '0'], { encoding: 'utf8' }));
  const a = zaehle(false);
  const b = zaehle(true);
  const i = a.findIndex((v, k) => v !== b[k]);
  ok(i < 0, `Zufallsfolge: nach ${i % 2 ? 'dem Bau' : 'dem Plan'} von ${FOLGE[i >> 1]} ${b[i]} statt ${a[i]} Würfe`);
  zeilen.push(`Zufallsfolge nach Plan und Bau von ${FOLGE.length} Orten wie ohne Schalter (${a[a.length - 1]} Würfe)`);
}
if (fehler.length) {
  console.log(fehler.map((f) => 'FEHLER: ' + f).join('\n'));
  process.exit(1);
}
console.log(`✓ stadttiefe-test: ${n} Orte; ` + Object.entries(je).map(([k, g]) => `${k} ${g.orte} Orte, ${(g.haeuser / g.orte).toFixed(0)} Häuser und ${(g.stummel / g.orte).toFixed(1)} Stummel je Ort`).join('; ') + '\n  ' + zeilen.join('\n  '));

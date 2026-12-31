// Stadttiefe (Ausbaustufe „Stylized 3D“, Paket B9b, layout.js planTiefe): zweite und stellenweise dritte Häuserreihe
// aus schlanken Hinterhäusern, Lücken hinter Parks und Plätzen geschlossen, im Dorf Nebengebäude hinter den Lücken der
// Zeile, in Stadt und Großstadt sparsam Querstraßen-Stummel mit Giebelhaus, Höfe und Gärten. Geprüft:
//  - die Hinterhäuser (town.js addHinter): höchstens 150 Dreiecke (offene Großstadthäuser 400), ohne Rückwand und ohne Boden (keine Wand- oder
//    Fensterfläche schaut nach hinten oder unten), geteilte Ecken;
//  - für jeden Ort der Karte, so wie die XXL-Welt ihn plant (xxl/towns.js townPlan): die Stadttiefe kommt nur dazu (der
//    Plan ohne sie, opts.tiefe false, ist Stück für Stück der übrige, Brunnen, Gehende und Plätze ebenso); alles Neue in
//    der Fernform (it.fern), jedes Haus ein Hinterhaus, stößt an kein Haus, Wahrzeichen und keinen Turm, ragt nicht in den
//    Fluss, bleibt zwischen 6 m hinter der Flucht und seiner tiefsten Hinterkante, in einer Sichtlücke erst ab der Tiefe,
//    ab der sie nichts mehr verdeckt, und die Brunnen bleiben vom Fahrersitz aus frei zu sehen;
//  - Dörfer: im Mittel mindestens 6 Nebengebäude 6–12 m hinter der Flucht; Stummel nur in Stadt und Großstadt, 12 m
//    breit, fast jeder mit seinem Giebelhaus;
//  - gebaut (Hanau, Fulda, Petersberg, Frankfurt, ein Dorf): gleich viele Zeichenaufrufe (Netze) und Materialien wie ohne,
//    höchstens +15 % Dreiecke im ganzen Ort; die Zahlen und die Bauzeit in Schritten stehen in der Ausgabe;
//  - die Zufallsfolge des Spiels (three.js würfelt die Kennungen der Geometrien) steht nach Plan und Bau jedes Orts an
//    derselben Stelle wie ohne Stadttiefe (citycore.js stumm): Verkehr und Chat laufen, wie sie liefen. Gezählt in zwei
//    frischen Prozessen (--wuerfe);
//  - in keinem Haus und Wahrzeichen steht ein Baum (weder Stamm noch Krone: ihr Kreis max(w, d)/2 um den Stamm), und
//    kein Boden- oder Heckenstück liegt ganz in einem (Audit 8, Befund BK-2, 16.12.2026: Bäume am Stummel und im Dorf
//    standen vor den hinteren Reihen, Bäume und Rasen einer Sichtlücke kamen ohne Prüfung – 124 Bäume wuchsen aus
//    Hinterhäusern und Glastürmen, gut 1500 Hofstücke lagen unsichtbar unter Häusern).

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

const { flaechen } = await import('./lib/ebenen.mjs');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const L = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { riverHits } = await import('../src/map/rivers.js');

// Kindprozess: Würfe nach Plan und Bau einer Folge von Orten zählen (ohne oder mit Stadttiefe)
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
    const plan = kit.planTown(p, { len: townLen(p.pop), ...(an ? {} : { tiefe: false }) });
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
// Punkt (x, z) gegen einen gedrehten Grundriss: wie weit außerhalb, je Achse (negativ: innen)
const achsen = (f, x, z) => {
  const c = Math.cos(f.ang);
  const s = Math.sin(f.ang);
  return [Math.abs((x - f.cx) * c - (z - f.cz) * s) - f.hw, Math.abs((x - f.cx) * s + (z - f.cz) * c) - f.hd];
};
const abstand = (f, x, z) => Math.hypot(...achsen(f, x, z).map((v) => Math.max(0, v)));
const drin = (f, x, z, pad) => achsen(f, x, z).every((v) => v <= pad);
const inHaus = { baeume: 0, tiefe: 0, boden: 0 };
const dOf = (side, b) => (side > 0 ? [b[0] - L.STREET.curbR, b[1] - L.STREET.curbR] : [L.STREET.curbL - b[1], L.STREET.curbL - b[0]]);
const planOf = (p, an) => {
  const sec = { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + townLen(p.pop), spotS: 5000 + Math.round(townLen(p.pop) * 0.6), frame: 7 };
  return townPlan({ ...city, planTown: (pl, o) => city.planTown(pl, an ? o : { ...o, tiefe: false }) }, sec);
};
// So weit ist es vom Punkt o in Richtung r bis zur ersten Vorderseite
const trifft = (tris, o, r) => {
  let nah = Infinity;
  for (const { p: [a, b, c], n } of tris) {
    const fall = n[0] * r[0] + n[1] * r[1] + n[2] * r[2];
    if (fall > -1e-6) continue;
    const t = [0, 1, 2].reduce((s, k) => s + (a[k] - o[k]) * n[k], 0) / fall;
    const q = o.map((v, k) => v + r[k] * t);
    const drin = [[a, b], [b, c], [c, a]].every(([u, v]) => {
      const [e, f] = [v.map((w, k) => w - u[k]), q.map((w, k) => w - u[k])];
      return (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] > -1e-6;
    });
    if (drin && t > 0) nah = Math.min(nah, t);
  }
  return nah;
};
// die Hinterhäuser selbst
{
  let traufen = 0;
  const namen = city.town.list().filter((n) => n.startsWith('hinter'));
  ok(namen.length >= 10, `nur ${namen.length} Hinterhäuser`);
  for (const name of namen) {
    const g = city.town.geo(name, true);
    ok(g === city.town.geo(name, false), `${name}: eigene Fernform (nah und fern sollten dieselbe sein)`);
    let tris = 0;
    for (const k of ['tint', 'fixed', 'gloss', 'roof']) {
      const geo = g[k];
      if (!geo) continue;
      tris += geo.attributes.position.count / 3;
      if (k === 'roof') continue;
      const N = geo.attributes.normal.array;
      let hinten = 0;
      let unten = 0;
      for (let i = 0; i < N.length; i += 3) {
        if (N[i + 2] < -0.7) hinten++;
        if (k !== 'fixed' && N[i + 1] < -0.7) unten++;
      }
      ok(hinten === 0, `${name}: ${hinten / 3} Dreiecke (${k}) schauen nach hinten`);
      ok(unten === 0, `${name}: ${unten / 3} Dreiecke (${k}) schauen nach unten`);
    }
    const offen = /^hinter(Hoch1|Hoch2|Block|Buero)-ufer$/.test(name);
    const grenze = offen ? 400 : 150;
    ok(tris >= 15 && tris <= grenze, `${name}: ${tris} Dreiecke (Hinterhaus: höchstens ${grenze})`);
    if (offen) {
      const p = g.gloss.attributes.position;
      for (const seite of [-1, 1]) {
        let glas = 0;
        for (let j = 0; j < p.count; j++) if (seite * p.getX(j) > g.info.w / 2 + 0.005) glas++;
        ok(glas >= 12, name + ' ohne Seitenfenster');
      }
    }
    ok(g.info.kind !== 'city' || g.info.h >= 15, `${name}: Großstadt-Hinterhaus nur ${g.info.h.toFixed(1)} m hoch`);
    // Über der Untersicht ist jede Traufe zu, seitlich und am Giebel: Ein waagerechter Strahl dicht darüber trifft gleich an ihrem Rand ein Brett und nicht
    // erst die Hauswand dahinter (Code-Audit 11, R84-A130: An den Häusern mit dem Giebel zur Straße klaffte dort die ganze Länge entlang ein Spalt)
    const alle = flaechen({ tint: g.tint, fixed: g.fixed, roof: g.roof });
    for (const { p, n } of alle) {
      if (n[1] > -0.99) continue;
      const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => f(p[0][k], p[1][k], p[2][k])));
      for (const [seite, k, r, weit] of [['vorn', 2, 1, 0], ['links', 0, -1, g.info.w / 2], ['rechts', 0, 1, g.info.w / 2]]) {
        const rand = r > 0 ? hi[k] : -lo[k];
        if (rand < weit + 0.2) continue;
        const o = lo.map((v, i) => (v + hi[i]) / 2);
        o[1] = lo[1] + 0.05;
        o[k] = r * (rand + 2);
        const da = trifft(alle, o, [0, 1, 2].map((i) => (i === k ? -r : 0))) - 2;
        ok(da < 0.1, `${name}: ${seite} klafft über der Untersicht des Dachs ein Spalt, erst ${da.toFixed(2)} m dahinter kommt etwas`);
        traufen++;
      }
    }
  }
  ok(traufen >= 100, `nur ${traufen} Traufen an den Hinterhäusern gemessen`);
}
// Blick durch die Lücke in Hannover zum Neuen Rathaus, wie bei der Fahrt nach Celle.
{
  const p = places.find((p) => p.name === 'Hannover');
  const sec = { kind: 'stadt', place: p.i, start: true, s0: -300, s1: townLen(p.pop) - 300, frame: 7 };
  const { items } = townPlan(city, sec, 'winter');
  const haus = (u, n) => items.find((i) => i.x < 0 && Math.round(-i.z) === u && i.name.startsWith(n))?.name;
  ok(haus(392, 'hinterBlock') === 'hinterBlock-ufer', 'kahler Wohnblock am Rathaus');
  ok(haus(410, 'hinterHoch') === 'hinterHoch1-ufer', 'kahles Hochhaus am Rathaus');
  ok(haus(420, 'hinterHoch') === 'hinterHoch1', 'teure Form auch in der verdeckten Reihe');
  ok(haus(443, 'shopCafe')?.endsWith('-kai'), 'freie Wand am Café');
  ok(haus(479, 'office')?.endsWith('-stufe'), 'Treppenhaus über den Dächern fehlt');
}
// (der bepflanzte Rand des Platzes kommt zuletzt dazu und hat seine eigene Prüfung: platzrand-test)
const ohneTiefe = (items) => JSON.stringify(items.filter((it) => !it.tiefe && !it.rand));
const je = {};
let n = 0;
for (const p of places) {
  const a = planOf(p, false);
  const b = planOf(p, true);
  const name = p.name;
  ok(!a.tiefe && !a.items.some((it) => it.tiefe || it.fern), `${name}: ohne Stadttiefe (opts.tiefe false) trotzdem welche im Plan`);
  ok(ohneTiefe(b.items) === JSON.stringify(a.items), `${name}: mit Stadttiefe ist der übrige Plan anders`);
  ok(JSON.stringify(b.fountains) === JSON.stringify(a.fountains) && JSON.stringify(b.walkers) === JSON.stringify(a.walkers) && JSON.stringify(b.squares) === JSON.stringify(a.squares), `${name}: Brunnen, Gehende oder Plätze anders`);
  if (!b.tiefe) {
    ok(false, `${name}: keine Stadttiefe geplant`);
    continue;
  }
  // (die Fronten an Main, Rhein und Elbe stehen schräg wie der Fluss und viel weiter außen: stadtufer-test)
  const neu = b.items.filter((it) => it.tiefe && !it.ufer);
  ok(neu.every((it) => it.fern === true), `${name}: Stadttiefe nicht in der Fernform`);
  const alt = b.items.filter((it) => !it.tiefe && hoch(it)).map((it) => L.aabb(it.fp));
  const haeuser = neu.filter((it) => HAUS.has(city.info(it.name).kind));
  ok(haeuser.every((it) => it.name.startsWith('hinter')), `${name}: Haus der Stadttiefe ohne Hinterhaus-Form (${haeuser.filter((it) => !it.name.startsWith('hinter')).map((it) => it.name).join(', ')})`);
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
  // kein Baum (Stamm oder Krone) in einem Haus oder Wahrzeichen, kein Boden- oder Heckenstück ganz darin (Befund BK-2)
  const haus = b.items.filter((it) => hoch(it));
  // (und keiner der Stadttiefe in einem Straßenbaum: In Bacharach standen zwei Stämme auf einem halben Meter. Gemessen bis 60 m neben der Straße)
  const strasse = b.items.filter((it) => !it.tiefe && Math.abs(it.x) < 60 && city.info(it.name).kind === 'tree');
  for (const it of b.items) {
    const info = city.info(it.name);
    if (info.kind === 'tree') {
      inHaus.baeume++;
      if (it.tiefe) inHaus.tiefe++;
      const r = Math.max(info.w, info.d) / 2;
      if (it.tiefe) ok(!strasse.some((q) => Math.hypot(q.x - it.x, q.z - it.z) < r - 0.05), `${name}: ${it.name} (Stadttiefe) bei u ${Math.round(-it.z)} steht in einem Straßenbaum`);
      const h = haus.find((q) => abstand(q.fp, it.x, it.z) < r - 0.05);
      ok(!h, `${name}: ${it.name}${it.tiefe ? ' (Stadttiefe)' : ''} bei u ${Math.round(-it.z)} mit ${h && abstand(h.fp, it.x, it.z) === 0 ? 'dem Stamm' : 'der Krone'} in ${h?.name}${h?.tiefe ? ' (Stadttiefe)' : ''}`);
    } else if (info.kind === 'ground' || /Hecke/.test(it.name)) {
      inHaus.boden++;
      const bx = L.aabb(it.fp);
      const h = haus.find((q) => q !== it && [[bx[0], bx[2]], [bx[1], bx[2]], [bx[1], bx[3]], [bx[0], bx[3]]].every(([x, z]) => drin(q.fp, x, z, 0.05)));
      ok(!h, `${name}: ${it.name}${it.tiefe ? ' (Stadttiefe)' : ''} bei u ${Math.round(-it.z)} liegt ganz in ${h?.name}`);
    }
  }
  const g = (je[b.size] ??= { orte: 0, haeuser: 0, stummel: 0, giebel: 0, neben: 0 });
  g.orte++;
  g.haeuser += b.tiefe.haeuser;
  g.stummel += b.tiefe.stummel;
  // (in der Großstadt schließt ein sechsgeschossiges Haus die Gasse ab, das auch sonst in den hinteren Reihen steht)
  const abschluss = neu.filter((it) => it.name === (b.size === 'gross' ? 'hinterHoch2' : 'hinterGiebel') || it.name === 'hinterGiebel');
  g.giebel += b.tiefe.quer.filter((q) => abschluss.some((it) => (it.x > 9) === (q.side > 0) && Math.abs(-it.z - q.u) < 0.1)).length;
  ok(b.size === 'stadt' || b.size === 'gross' || b.tiefe.stummel === 0, `${name}: Stummel in ${b.size === 'dorf' ? 'einem Dorf' : 'einer Kleinstadt'}`);
  for (const q of b.tiefe.quer) {
    const gassen = neu.filter((it) => it.name === 'gasse' && Math.abs(-it.z - q.u) < 0.01);
    ok(gassen.length >= 3, `${name}: Stummel bei u ${q.u} mit nur ${gassen.length} Gassenstücken`);
  }
  if (b.size === 'dorf') {
    g.neben += haeuser.filter((it) => {
      const bx = L.aabb(it.fp);
      const side = bx[0] + bx[1] > L.STREET.curbL + L.STREET.curbR ? 1 : -1;
      return dOf(side, bx)[0] <= L.STREET.pave + 12.01;
    }).length;
  }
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
  ok(z <= 15, `${name}: +${z.toFixed(0)} % Dreiecke`);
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
  zeilen.push(`Zufallsfolge nach Plan und Bau von ${FOLGE.length} Orten wie ohne Stadttiefe (${a[a.length - 1]} Würfe)`);
}
ok(inHaus.baeume > 5000 && inHaus.tiefe > 1000 && inHaus.boden > 50000, `Bäume und Böden gegen die Häuser nur an wenigen geprüft: ${JSON.stringify(inHaus)}`);
{
  const d = je.dorf;
  ok(d && d.neben / d.orte >= 6, `Dörfer: im Mittel nur ${d ? (d.neben / d.orte).toFixed(1) : 0} Nebengebäude 6–12 m hinter der Flucht`);
  const st = (je.stadt?.stummel ?? 0) + (je.gross?.stummel ?? 0);
  const gi = (je.stadt?.giebel ?? 0) + (je.gross?.giebel ?? 0);
  ok(st > 0 && gi >= st * 0.85, `Stummel: ${gi} Giebelhäuser für ${st} Stummel`);
}
if (fehler.length) {
  console.log(fehler.map((f) => 'FEHLER: ' + f).join('\n'));
  process.exit(1);
}
zeilen.push(`kein Baum und kein ganzes Boden- oder Heckenstück in einem Haus oder Wahrzeichen (${inHaus.baeume} Bäume, davon ${inHaus.tiefe} der Stadttiefe, ${inHaus.boden} Stücke)`);
console.log(`✓ stadttiefe-test: ${n} Orte; ` + Object.entries(je).map(([k, g]) => `${k} ${g.orte} Orte, ${(g.haeuser / g.orte).toFixed(0)} Häuser${k === 'dorf' ? ` (${(g.neben / g.orte).toFixed(1)} nah hinter der Zeile)` : ''} und ${(g.stummel / g.orte).toFixed(1)} Stummel je Ort`).join('; ') + '\n  ' + zeilen.join('\n  '));

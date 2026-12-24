// Häuser der Ausbaustufe „Stylized 3D“ (Pakete B8/B9): Dreiecksbudget der Nahform je Hausart gegen den Stand vor
// B8, Fernform (ab 260 m) gleich wie vor B8, keine kaputten Ecken. Dazu die geteilten Ecken (B9, composeGeo mit
// Index): jedes verschmolzene Stück zeichnet Dreieck für Dreieck Bit für Bit dasselbe wie ohne Index (gleiches Bild)
// und braucht je Hausart mindestens 40 % weniger Ecken.
// Budget aus Phase A, von Michael zu Gate 3 freigegeben: je nahem Haus im Mittel höchstens +170 Dreiecke gegen den
// Stand vor B8 (main cd1350e), Großstadt (Art city, viele flache Fenster) +300.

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
const { composeGeo } = await import('../src/world/kit/citycore.js');
const { SIEDLUNG } = await import('../src/world/kit/siedlung.js');
const { SIEDLUNGSHAEUSER } = await import('../src/world/kit/siedlung-haus.js');
const { UFERHAEUSER } = await import('../src/world/kit/uferhaus.js');

// Stand vor B8 (main cd1350e, gezählt mit derselben Zählung): Mittel der Dreiecke je Haus, nah und fern (shop fern bis
// 22.12.2026: 358; im Plattenbau bleibt die Achse mit dem Ladenzeichen ohne Loggia, Code-Audit 11 R61-D20)
const VORHER = {
  village: { nah: 1035, fern: 384 },
  shop: { nah: 1156, fern: 357 },
  town: { nah: 1011, fern: 378 },
  city: { nah: 996, fern: 746 },
};
const TEILE = ['tint', 'fixed', 'gloss', 'water', 'light', 'roof'];
let fehler = 0;
const ok = (b, msg) => {
  if (!b) {
    fehler++;
    console.error('✗ ' + msg);
  }
};

// gezählt wie vor B8 (ohne die Dachflächen, roof): so sind die Zahlen in VORHER entstanden
const tris = (g) => TEILE.filter((k) => k !== 'roof').reduce((n, k) => n + (g && g[k] ? g[k].attributes.position.count / 3 : 0), 0);
const kaputt = (g) => {
  let n = 0;
  for (const k of TEILE) {
    const x = g && g[k];
    if (!x) continue;
    for (const v of x.attributes.position.array) if (!Number.isFinite(v)) n++;
  }
  return n;
};

/** Ein verschmolzenes Stück mit Index gegen dasselbe ohne: Dreieck für Dreieck gleiche Bits in allen Attributen. */
function gleich(items) {
  const a = composeGeo(items, { teilen: false });
  const b = composeGeo(items);
  let ecken = [0, 0];
  for (const k of ['matte', 'gloss', 'water', 'light']) {
    const x = a[k];
    const y = b[k];
    if (!x || !y) {
      if (x || y) return { fehler: `${k}: nur in einer Fassung` };
      continue;
    }
    const I = y.index.array;
    if (I.length !== x.attributes.position.count) return { fehler: `${k}: ${I.length / 3} statt ${x.attributes.position.count / 3} Dreiecke` };
    for (const name of Object.keys(x.attributes)) {
      const A = x.attributes[name];
      const B = y.attributes[name];
      if (!B) return { fehler: `${k}: ${name} fehlt` };
      const ua = new Uint32Array(A.array.buffer, A.array.byteOffset, A.array.length);
      const ub = new Uint32Array(B.array.buffer, B.array.byteOffset, B.array.length);
      const sz = A.itemSize;
      for (let i = 0; i < I.length; i++) {
        for (let j = 0; j < sz; j++) if (ua[i * sz + j] !== ub[I[i] * sz + j]) return { fehler: `${k}: ${name} an Ecke ${i} anders` };
      }
    }
    ecken = [ecken[0] + x.attributes.position.count, ecken[1] + y.attributes.position.count];
  }
  return { ecken };
}

/** Wie weit ein Fassadenteil (gloss: Fenster, Läden, Türen, Schilder), das nach vorn schaut, über die Hauskante w / 2 ragt. */
function ueberDieKante(g, w) {
  const P = g?.gloss?.attributes.position.array ?? [];
  let weit = 0;
  for (let i = 0; i < P.length; i += 9) {
    const [ax, ay, bx, by] = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 6] - P[i], P[i + 7] - P[i + 1]];
    // (nach vorn: Die Dreiecke stehen in der Ebene der Front, z überall gleich, und laufen von vorn gesehen links herum)
    if (Math.abs(P[i + 5] - P[i + 2]) > 1e-3 || Math.abs(P[i + 8] - P[i + 2]) > 1e-3 || ax * by - ay * bx < 1e-3) continue;
    // (Schilder an Auslegern hängen weiter vorn, die Rückwand liegt tiefer)
    if (P[i + 2] < -0.5 || P[i + 2] > 0.4) continue;
    weit = Math.max(weit, Math.abs(P[i]) - w / 2, Math.abs(P[i + 3]) - w / 2, Math.abs(P[i + 6]) - w / 2);
  }
  return weit;
}

const city = createCityKit(W);
// die schlanken Hinterhäuser der Stadttiefe (B9b, town.js addHinter, haus-bau.js hinterhaus): Vor B8 gab es sie nicht,
// also zählen sie nicht ins Budget gegen VORHER (ihr eigenes prüft stadttiefe-test); kaputte Lagen und der Index werden
// auch bei ihnen geprüft. Ebenso die Häuser und Türme der Großstädte (24.12.2026, stadthaus.js und hochhaus.js; Budget in
// grossstadt-test), die ihrer Vorstädte (siedlung.js und siedlung-haus.js; Budget in vorstadt-test) und die am Flussufer
// (uferhaus.js, nah und fern dieselbe Form; Budget in stadtufer-test)
const nachB8 = (name) => /^(hinter|hoch)/.test(name) || /-gross(-eck[rl])?$/.test(name) || name in SIEDLUNG || name in SIEDLUNGSHAEUSER || name in UFERHAEUSER;
const je = {};
for (const name of city.town.list()) {
  const kind = city.info(name).kind;
  if (!VORHER[kind]) continue;
  const nah = city.town.geo(name, false);
  const fern = city.town.geo(name, true);
  ok(kaputt(nah) + kaputt(fern) === 0, `${name}: ungültige Lagen`);
  const kante = Math.max(ueberDieKante(nah, city.info(name).w), ueberDieKante(fern, city.info(name).w));
  // (am Wartehäuschen gehört der Mast mit dem Haltestellenschild daneben, am Eckhaus einer Großstadt der Eckturm)
  ok(kante < (/-eck[rl]$/.test(name) ? 0.9 : 0.02) || name === 'busShelter', `${name}: ein Fassadenteil (Fensterladen?) steht ${(kante * 100).toFixed(0)} cm über die Hauskante`);
  const p = nachB8(name) ? { n: 0, nah: 0, fern: 0, ohne: 0, mit: 0 } : (je[kind] ??= { n: 0, nah: 0, fern: 0, ohne: 0, mit: 0 });
  p.n++;
  p.nah += tris(nah);
  p.fern += tris(fern);
  // ein Haus allein und gedreht verschmolzen, nah und fern
  for (const g of [nah, fern]) {
    const r = gleich([{ g, x: 3, y: 0.5, z: -7, ry: 0.7, tint: 0xd9c3a0 }]);
    ok(!r.fehler, `${name}: mit Index nicht dasselbe Bild (${r.fehler})`);
    if (r.ecken && g === nah) {
      p.ohne += r.ecken[0];
      p.mit += r.ecken[1];
    }
  }
}
const zeilen = [];
for (const [kind, v] of Object.entries(VORHER)) {
  const p = je[kind];
  ok(p && p.n > 0, `keine Häuser der Art ${kind}`);
  if (!p) continue;
  const plus = p.nah / p.n - v.nah;
  const grenze = kind === 'city' ? 300 : 170;
  ok(plus <= grenze, `${kind}: im Mittel +${plus.toFixed(0)} Dreiecke je Haus gegen vor B8 (Grenze +${grenze})`);
  ok(plus >= 60, `${kind}: im Mittel nur +${plus.toFixed(0)} Dreiecke, ist die Nahform aus B8 da?`);
  // (Glastürme und Messe: Seit Code-Audit 11, Runde 62, brennt nachts in manchen Feldern der Glasbänder Licht, auch fern)
  const licht = kind === 'city' ? 25 : 1;
  ok(p.fern / p.n > v.fern - 1 && p.fern / p.n < v.fern + licht, `${kind}: Fernform im Mittel ${(p.fern / p.n).toFixed(0)} statt ${v.fern} Dreiecke`);
  const weg = 1 - p.mit / p.ohne;
  ok(weg >= 0.4, `${kind}: geteilt nur ${(weg * 100).toFixed(0)} % weniger Ecken (mindestens 40 %)`);
  zeilen.push(`${kind} ${p.n}× +${plus.toFixed(0)} Dreiecke, Ecken ${Math.round(p.ohne / p.n)} → ${Math.round(p.mit / p.n)} (−${(weg * 100).toFixed(0)} %)`);
}

// ein ganzes Ortsstück: viele Bausteine (Häuser, Bäume, Laternen …) zusammen, wie city.js die 100-m-Stücke baut
const namen = city.town.list();
const stueck = namen.slice(0, 60).map((name, i) => ({ g: city.town.geo(name, false), x: (i % 6) * 14, y: 0, z: -Math.floor(i / 6) * 12, ry: (i % 4) * 0.5, tint: 0xe9d7b0 }));
const r = gleich(stueck);
ok(!r.fehler, `Ortsstück aus 60 Bausteinen: mit Index nicht dasselbe Bild (${r.fehler})`);
if (r.ecken) zeilen.push(`Ortsstück aus 60 Bausteinen ${r.ecken[0]} → ${r.ecken[1]} Ecken`);

if (fehler) {
  console.error(`haeuser-test: ${fehler} Fehler`);
  process.exit(1);
}
console.log(`✓ haeuser-test: ${zeilen.join('; ')}; Fernform wie vor B8; mit Index Bit für Bit dasselbe Bild`);

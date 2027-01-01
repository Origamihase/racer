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
const { composeGeo, FENSTER_U } = await import('../src/world/kit/citycore.js');
const { SIEDLUNG } = await import('../src/world/kit/siedlung.js');
const { SIEDLUNGSHAEUSER } = await import('../src/world/kit/siedlung-haus.js');
const { UFERHAEUSER } = await import('../src/world/kit/uferhaus.js');

// Stand vor B8 (main cd1350e, gezählt mit derselben Zählung): Mittel der Dreiecke je Haus, nah und fern (shop fern bis
// 22.12.2026: 358; im Plattenbau bleibt die Achse mit dem Ladenzeichen ohne Loggia, Code-Audit 11 R61-D20; town fern bis
// 30.12.2026: 378; das amerikanische Wohnhaus ist kein Brownstone mit Freitreppe mehr)
const VORHER = {
  village: { nah: 1035, fern: 384 },
  shop: { nah: 1156, fern: 357 },
  town: { nah: 1011, fern: 376 },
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
// (uferhaus.js, nah und fern dieselbe Form; Budget in stadtufer-test). Für jede freie Platzwand gilt unten
// ein eigenes Budget gegenüber genau demselben Haus in der geschlossenen Zeile.
const nachB8 = (name) => /-(platz|kai|hof)$/.test(name) || /^(hinter|hoch)/.test(name) || /-gross(-eck[rl]|-stufe)?$/.test(name) || name in SIEDLUNG || name in SIEDLUNGSHAEUSER || name in UFERHAEUSER;
const je = {};
let varianten = 0;
let maxNah = 0;
let maxFern = 0;
for (const name of city.town.list()) {
  const kind = city.info(name).kind;
  if (!VORHER[kind]) continue;
  const nah = city.town.geo(name, false);
  const fern = city.town.geo(name, true);
  ok(kaputt(nah) + kaputt(fern) === 0, `${name}: ungültige Lagen`);
  const kante = Math.max(ueberDieKante(nah, city.info(name).w), ueberDieKante(fern, city.info(name).w));
  // (am Wartehäuschen gehört der Mast mit dem Haltestellenschild daneben, am Eckhaus einer Großstadt der Eckturm)
  ok(kante < (/-eck[rl](-platz)?$/.test(name) ? 0.9 : 0.02) || name === 'busShelter', `${name}: ein Fassadenteil (Fensterladen?) steht ${(kante * 100).toFixed(0)} cm über die Hauskante`);
  if (/-(platz|kai|hof)$/.test(name)) {
    const basis = name.replace(/-(platz|kai|hof)$/, '');
    const seite = name.endsWith('-platz') ? 1 : -1;
    const alt = city.town.geo(basis);
    const mehr = tris(nah) - tris(alt);
    const altFern = city.town.geo(basis, true);
    const weit = tris(fern) - tris(altFern);
    varianten++;
    maxNah = Math.max(maxNah, mehr);
    maxFern = Math.max(maxFern, weit);
    for (const k of TEILE) ok((!nah[k] || alt[k]) && (!fern[k] || altFern[k]), `${name}: zusätzliches Netz ${k}`);
    const a = platzfenster(nah, seite);
    const b = platzfenster(fern, seite);
    ok(a.glas >= 4 && b.glas >= 4 && a.an === b.an, `${name}: Fenster oder Licht fehlen an der Platzwand`);
    if (name.endsWith('-kai-platz')) for (const [vor, nach] of [[alt, nah], [altFern, fern]]) {
      const vorher = platzfenster(vor, -1), danach = platzfenster(nach, -1);
      ok(vorher.glas === danach.glas && vorher.an === danach.an, name + ': Die Fenster am Kai haben sich geändert');
    }
    ok(mehr <= 600 && weit <= 60, `${name}: Platzwand kostet ${mehr} nah und ${weit} fern`);
    for (const mass of ['w', 'd', 'h', 'eaves']) ok(alt.info[mass] === nah.info[mass], `${name}: ${mass} hat sich geändert`);
  }
  if (name.endsWith('-stufe')) {
    const basis = name.slice(0, -6);
    for (const [g, weit] of [[nah, false], [fern, true]]) {
      const alt = city.town.geo(basis, weit);
      const mehr = tris(g) - tris(alt);
      ok(mehr > 0 && mehr <= (weit ? 85 : 180), name + ' hat ' + mehr + ' zusätzliche Dreiecke');
      for (const mass of ['w', 'd', 'h', 'eaves']) ok(alt.info[mass] === g.info[mass], name + ' ändert ' + mass);
      const p = g.gloss.attributes.position;
      let oben = 0;
      for (let i = 0; i < p.count; i++) {
        if (p.getX(i) >= -g.info.w / 2 - 0.005 || p.getZ(i) > -0.3) continue;
        ok(p.getY(i) >= 18, name + ' hat Glas in der Brandwand');
        oben++;
      }
      ok(oben >= 6, name + ' hat kein Fenster im Treppenhaus');
    }
    ok(platzfenster(nah, -1).an === platzfenster(fern, -1).an, name + ' Lichtwechsel im Treppenhaus');
  }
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
const zeilen = [`${varianten} Platzwände mit höchstens +${maxNah} Dreiecken nah und +${maxFern} fern`];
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

// Die schrägen Flächen einer Mansarde tragen das Dachmaterial. Ihre beiden senkrechten
// Stirnseiten gehören dagegen zur Fassade, auch in der Fernform und beim Pariser Knickdach.
for (const name of ['shopBooks@gruenderzeit-platz', 'shopBooks@barock-platz', 'shopBakery@gruenderzeit-gross', 'shopBakery@haussmann-gross']) {
  for (const fern of [false, true]) {
    const g = city.town.geo(name, fern);
    const seiten = new Set();
    let schraegen = 0;
    for (const teil of ['tint', 'roof']) {
      const pos = g[teil].attributes.position;
      for (let i = 0; i < pos.count; i += 3) {
        const y = [pos.getY(i), pos.getY(i + 1), pos.getY(i + 2)];
        if (Math.min(...y) < g.info.h - 6 || Math.max(...y) - Math.min(...y) < 2.1) continue;
        const x = [pos.getX(i), pos.getX(i + 1), pos.getX(i + 2)];
        const z = [pos.getZ(i), pos.getZ(i + 1), pos.getZ(i + 2)];
        if (teil === 'roof' && Math.max(...x) - Math.min(...x) > 4) schraegen++;
        if (Math.max(...x) - Math.min(...x) > 1e-4 || Math.abs(Math.abs(x[0]) - g.info.w / 2) > 0.045 || Math.max(...z) - Math.min(...z) < 4) continue;
        seiten.add(teil + Math.sign(x[0]));
      }
    }
    ok(seiten.size === 2 && seiten.has('tint1') && seiten.has('tint-1') && schraegen >= 4, `${name} (fern=${fern}): Mansarde mit ${[...seiten]} und ${schraegen} schrägen Dachdreiecken`);
  }
}

// Vom Hauptplatz aus sieht man die rechte Hausseite des nächsten Hauses der Zeile.
// Aus den Dreiecken der tatsächlich gewählten Fassung lesen, ob es dort große Scheiben gibt
// und ob dieselben Fenster auch nach dem Wechsel zur Fernform leuchten.
function platzfenster(g, seite = 1) {
  const x = g.info.w / 2;
  const P = g.gloss?.attributes.position;
  const U = g.gloss?.attributes.uv;
  const an = [];
  const hell = [];
  let glas = 0;
  for (let i = 0; i < (P?.count ?? 0); i += 3) {
    const dx = seite * P.getX(i) - x;
    if (dx < 0.005 || dx > 0.15 || Math.abs(P.getX(i + 1) - P.getX(i)) > 1e-4 || Math.abs(P.getX(i + 2) - P.getX(i)) > 1e-4) continue;
    const z = [0, 1, 2].map((j) => P.getZ(i + j));
    const y = [0, 1, 2].map((j) => P.getY(i + j));
    if (Math.max(...z) > -0.3 || Math.max(...z) - Math.min(...z) < 0.65 || Math.max(...y) - Math.min(...y) < 0.86) continue;
    glas++;
    if (Math.abs(U.getX(i) - FENSTER_U) < 1e-4) {
      an.push([Math.min(...z), Math.min(...y)].join('/'));
      hell.push([Math.min(...z), Math.max(...z), Math.min(...y), Math.max(...y)]);
    }
  }
  return { glas, an: an.sort().join(','), hell };
}
/**
 * Leuchten nah und fern dieselben Fenster? Ein Hochhaus fasst fern zwei Schlitze zu einem zusammen (hochhaus.js schlitze):
 * Dann deckt sich jedes helle Fenster der Nahform wenigstens zur Hälfte mit einem der Fernform, und zu jedem der Fernform
 * gehört eines der Nahform.
 */
function gleichHell(nah, fern) {
  if (nah.an === fern.an) return true;
  const darin = ([a, e, u, o], [A, E, U, O]) => Math.min(e, E) - Math.max(a, A) > 0.5 * (e - a) && Math.min(o, O) - Math.max(u, U) > 0.5 * (o - u);
  return nah.hell.length > 0 && fern.hell.length > 0 && nah.hell.every((f) => fern.hell.some((g) => darin(f, g))) && fern.hell.every((g) => nah.hell.some((f) => darin(f, g)));
}
{
  // Gegenprobe: Ein Fenster mehr, das nur nah oder nur fern leuchtet, fällt auf
  const bild = (...hell) => ({ an: hell.join(), hell });
  const [l, r, weit] = [[-4, -2.4, 10, 18], [-1.2, 0.4, 10, 18], [-4.1, 0.5, 10, 18]];
  ok(gleichHell(bild(l, r), bild(weit)) && !gleichHell(bild(l, r), bild()) && !gleichHell(bild(), bild(weit)) && !gleichHell(bild(l, r, [3, 4, 10, 18]), bild(weit))
    && !gleichHell(bild(l, r), bild(weit, [3, 6, 10, 18])), 'Gegenprobe: Der Lichtwechsel zwischen Nah- und Fernform wird nicht erkannt');
}

{
  const { townPlan, islandOf } = await import('../src/world/xxl/towns.js');
  const { places, spotIn, townLen } = await import('../src/map/graph.js');
  const { PARK_STOP_AFTER, postAt } = await import('../src/map/parks.js');
  const { STREET } = await import('../src/world/kit/layout.js');
  const kahl = [];
  const reihe = (plan, side) => {
    const x = side < 0 ? STREET.curbL - STREET.pave : STREET.curbR + STREET.pave;
    return plan.items.filter(it => !it.tiefe && Math.abs(it.x - x) < 0.1 && it.ry === -side * Math.PI / 2
      && ['village', 'shop', 'town', 'city'].includes(city.info(it.name).kind)).sort((a, b) => b.z - a.z);
  };
  const offen = (it, seite, stelle) => {
    const nah = platzfenster(city.town.geo(it.name), seite);
    const fern = platzfenster(city.town.geo(it.name, true), seite);
    if (nah.glas < 4 || fern.glas < 4) kahl.push(stelle + ' (' + it.name + ')');
    ok(gleichHell(nah, fern), stelle + ' Lichtwechsel an ' + it.name);
  };
  let blockenden = 0;
  const ortsende = (zeile, side, ort) => {
    const haus = zeile.at(-1);
    if (!haus?.name.includes('-gross')) return;
    offen(haus, -side, ort + ' am Ortsende ' + (side < 0 ? 'links' : 'rechts'));
    blockenden++;
    return haus;
  };
  let waende = 0, vorInsel = 0, linkerRand = 0, luecken = 0, gassen = 0;
  for (const p of places) {
    const len = townLen(p.pop);
    // Wie bei Trip.addVisits. Die Position der Säule entscheidet auch, welches Haus an der Insel steht.
    const spot = spotIn(len);
    const post = postAt(p.i, len, spot);
    const sec = { kind: 'stadt', place: p.i, node: p.node, s0: 1000, s1: 1000 + len, spotS: 1000 + spot, postAt: post, postS: 1000 + post.halt - PARK_STOP_AFTER };
    const plan = townPlan(city, sec), insel = islandOf(sec);
    const platz = plan.squares.find((q) => q.kind === 'main');
    const zeile = plan.items.filter((it) => Math.abs(it.x - STREET.curbR - STREET.pave) < 0.1 && it.ry === -Math.PI / 2
      && ['village', 'shop', 'town', 'city'].includes(city.info(it.name).kind) && -it.z > platz.u1).sort((a, b) => b.z - a.z);
    const haus = zeile[0];
    ok(haus, p.name + ' ohne erstes Haus nach dem Platz');
    if (!haus) continue;
    const links = reihe(plan, -1);
    const davor = insel && links.findLast((i) => -i.z < insel.u0);
    if (davor) {
      vorInsel++;
      offen(davor, 1, p.name + ' vor der Brunneninsel');
    }
    const danach = insel && links.find((i) => -i.z > insel.u1);
    if (danach) {
      linkerRand++;
      const nah = platzfenster(city.town.geo(danach.name), -1);
      const fern = platzfenster(city.town.geo(danach.name, true), -1);
      if (nah.glas < 4 || fern.glas < 4) kahl.push(p.name + ' links (' + danach.name + ')');
      ok(gleichHell(nah, fern), p.name + ': Lichtwechsel links hinter dem Brunnen');
    }
    const linksOffen = new Set([danach]);
    const rechtsOffen = new Set([haus, davor]);
    // Auch hinter einem kleinen Nebenplatz liegt die linke Wand des nächsten Ladens frei.
    if (p.key === 'Siegen') for (const q of plan.squares) if (q.kind === 'extra' && q.side === -1) {
      const laden = links.find((it) => -it.z > q.u1);
      if (laden?.name === 'shopDriving@schiefer-kai' && Math.abs(-laden.z - laden.fp.hw - q.u1) < 0.1) linksOffen.add(laden);
    }
    for (const v of plan.tiefe.sicht) {
      if (v.side !== -1 || v.tief === null) continue;
      const vor = links.findLast(it => -it.z < v.u0);
      const nach = links.find(it => -it.z > v.u1);
      for (const [rand, seite] of [[vor, 1], [nach, -1]]) {
        if (!rand) continue;
        const abstand = seite === 1 ? v.u0 + rand.z : -rand.z - v.u1;
        if (abstand - city.info(rand.name).w / 2 >= 14) continue;
        (seite === 1 ? rechtsOffen : linksOffen).add(rand);
        offen(rand, seite, p.name + (seite === 1 ? ' vor' : ' nach') + ' der Sichtlücke');
        luecken++;
      }
    }
    // Gassen sind nicht unbedingt als Sichtlücke geplant. In Hannover blickt man aus
    // dem Abspann zwischen dem Bürohaus und dem Eckcafé genau auf das Neue Rathaus.
    if (p.pop >= 300000) for (const side of [-1, 1]) {
      const anDerStrasse = side < 0 ? links : reihe(plan, 1);
      const ende = ortsende(anDerStrasse, side, p.name);
      if (ende) (side === -1 ? rechtsOffen : linksOffen).add(ende);
      for (let i = 1; i < anDerStrasse.length; i++) {
        const a = anDerStrasse[i - 1], b = anDerStrasse[i];
        const abstand = a.z - b.z - a.fp.hw - b.fp.hw;
        if (Math.abs(abstand - 12) >= 0.7) continue;
        for (const [it, seite] of [[a, -side], [b, side]]) {
          if (!it.name.includes('-gross')) continue;
          (seite === 1 ? rechtsOffen : linksOffen).add(it);
          offen(it, seite, p.name + ' neben der Gasse');
          gassen++;
        }
      }
    }
    for (const it of plan.items) {
      if (it.name.endsWith('-platz')) ok(rechtsOffen.has(it), p.name + ': Platzwand in der geschlossenen Zeile');
      if (/-kai(-platz)?$/.test(it.name)) ok(linksOffen.has(it), p.name + ': Kaiwand in der geschlossenen Zeile');
    }
    // Auch bei freistehenden Häusern und Großstadtecken die tatsächliche Seitenwand prüfen.
    waende++;
    const nah = platzfenster(city.town.geo(haus.name));
    const fern = platzfenster(city.town.geo(haus.name, true));
    if (nah.glas < 4 || fern.glas < 4) kahl.push(p.name);
    ok(nah.an === fern.an, p.name + ': Lichtwechsel an der Platzwand');
  }
  // Auch das Haus hinter der Gasse kann eine einfache Stirnwand haben, etwa am Start in Chicago.
  const chicago = places.find(p => p.name === 'Chicago');
  const len = townLen(chicago.pop);
  const start = townPlan(city, { kind: 'stadt', start: true, place: chicago.i, s0: -300, s1: len - 300, spotS: 0 });
  const links = reihe(start, -1);
  const pizza = links.find(it => it.name.startsWith('shopPizza@') && Math.abs(it.z + 531) < 1);
  ok(pizza, 'Chicago: Pizzeria hinter der Gasse nicht gefunden');
  if (pizza) offen(pizza, -1, 'Chicago am Start');
  // Dieselbe Straße kann beim Start mit anderen Häusern enden. In Mannheim stehen dann
  // anstelle des Büro- und Wohnhauses zwei Läden gegenüber.
  const ma = places.find(p => p.name === 'Mannheim');
  const abfahrt = townPlan(city, { kind: 'stadt', start: true, place: ma.i, s0: -300, s1: townLen(ma.pop) - 300, spotS: 0 });
  for (const side of [-1, 1]) ok(ortsende(reihe(abfahrt, side), side, ma.name + ' am Start'), 'Mannheim ohne letzte Hauswand');
  ok(blockenden > 120, blockenden + ' freie Stirnwände am Ortsende geprüft');
  ok(gassen > 1000, gassen + ' Seiten an Querstraßen geprüft');
  ok(luecken >= 30, luecken + ' Sichtlücken geprüft');
  ok(waende === places.length, `${waende} von ${places.length} Hauptplätzen geprüft`);
  ok(linkerRand >= 425, `Nur ${linkerRand} linke Wände geprüft`);
  ok(vorInsel > 400, `Nur ${vorInsel} Häuser vor der Brunneninsel geprüft`);
  ok(!kahl.length, `${kahl.length} von ${waende + vorInsel + linkerRand + luecken + gassen + blockenden} freien Seitenwänden ohne Fenster, darunter ${kahl.slice(0, 8).join(', ')}`);
  zeilen.push(`${places.length} Hauptplätze, ${vorInsel} Wände vor der Brunneninsel, ${waende} rechte und ${linkerRand} linke Wände und ${luecken} Seiten an Sichtlücken, ${gassen} Seiten an Gassen, ${blockenden} am Ortsende`);
}

// Die Sichtprobe in Tokio, Chicago und Portland. Die Breite und Lage jeder
// Scheibe und der Ware werden am fertigen Netz gemessen, auch auf der linken Seite.
{
  function seitenwand(name, seite = 1) {
    const g = city.town.geo(name);
    const scheiben = new Set(), ware = new Set(), baender = new Set();
    let hell = false;
    for (const netz of [g.gloss, g.fixed]) {
      const { position: P, color: C } = netz.attributes;
      for (let i = 0; i < P.count; i += 3) {
        const tiefe = seite * P.getX(i) - g.info.w / 2;
        if (tiefe < 0.005 || tiefe > 0.03 || [1, 2].some(j => Math.abs(P.getX(i + j) - P.getX(i)) > 1e-4)) continue;
        const z = [0, 1, 2].map(j => P.getZ(i + j));
        const y = [0, 1, 2].map(j => P.getY(i + j));
        const w = Math.max(...z) - Math.min(...z), h = Math.max(...y) - Math.min(...y);
        if (netz === g.gloss && Math.min(...y) < 2 && w > 0.85 && h > 1) scheiben.add(Math.min(...z));
        if (Math.min(...y) > 0.3 && w > g.info.d * 0.8 && h > 0.08) baender.add(Math.min(...y));
        if (Math.abs(tiefe - 0.024) < 1e-4 && w > 0.1 && Math.min(...y) < 2) ware.add(w.toFixed(2));
        if (h > 4 && w < 0.3 && C.getY(i) > 0.3) hell = true;
      }
    }
    return { scheiben, ware, baender: [...baender], hell };
  }
  const tokio = seitenwand('townHouse1@japanese-platz');
  ok(!tokio.hell && tokio.baender.every(y => y > 3), 'Tokio: helle Eckpfosten oder Querleiste auf dem Holzsockel');
  const pizza = seitenwand('shopPizza@american-gross-kai', -1);
  const brot = seitenwand('shopBakery@american-gross-kai', -1);
  const friseur = seitenwand('shopBakery@american-gross-platz');
  const modern = seitenwand('apartment@modern-gross-platz');
  ok(pizza.scheiben.size === 2 && brot.scheiben.size === 1, 'Chicago und Portland: immer dieselben Schaufenster');
  ok(pizza.baender.length === 1 && Math.abs(pizza.baender[0] - 4.71) < 0.01 && !modern.baender.length, 'Das seitliche Gesims passt nicht zur Vorderseite');
  ok(brot.ware.has('0.52') && friseur.ware.has('0.16') && pizza.ware.has('0.58'), 'Die Auslage passt nicht zum vorderen Laden an dieser Ecke');
}

if (fehler) {
  console.error(`haeuser-test: ${fehler} Fehler`);
  process.exit(1);
}
console.log(`✓ haeuser-test: ${zeilen.join('; ')}; Fernform wie vor B8; mit Index Bit für Bit dasselbe Bild`);

// Prüft die Anlagen der Anschlussstellen ohne Grafik: node tools/anschluss-test.mjs
// (src/world/xxl/anschlussplan.js – Querstraße mit Brücke, Rampen und Schleifen der Gegenrichtung, Kreuze)
// 1. An jedem Knoten der Karte, an dem eine Autobahn ankommt bzw. abgeht, eine Anlage für die Ausfahrt und die
//    Einfahrt: gleich bei jedem Aufruf, ohne NaN, die Brücke vor der Gabelung bzw. hinter dem Einfädelpunkt, nichts
//    auf unserer Seite jenseits davon (dort laufen die eigene Rampe und der Zubringer), die Rampen links der
//    Gegenfahrbahn, beginnend am Rand der Fahrbahn und oben auf der Querstraße, nicht steiler als 8 %, keine Rampe
//    über einer anderen, Kreuze immer als Kreuz, die Linien des Navis genau die der Welt.
// 2. Abwechslung: alle Bauformen und Brückenarten kommen vor, keine macht mehr als die Hälfte aus; Länderfarben.
// 3. Fahrten: an echten Gabelungen und Einfädelpunkten (trip.js) liegen die Anlagen innerhalb ihres Abschnitts,
//    berühren keine Brücke über Wasser und keine Tafel am Rand.
// 4. Bau (src/world/xxl/anschluss.js): Aus dem Wagen sieht man durch nichts hindurch. Seiten und Unterseite aller Brücken
//    waren verkehrt herum gebaut (man sah von vorn die Innenseite gegenüber), und der Damm begann erst bis zu 2,3 m hinter
//    der Brücke: Neben jedem Böschungskegel klaffte ein Spalt bis zum Himmel.
const G = await import('../src/map/graph.js');
const { Trip, J } = await import('../src/game/trip.js');
const P = await import('../src/world/xxl/anschlussplan.js');
const { bridgesOf } = await import('../src/world/xxl/bridgeplan.js');
const { installDom } = await import('./lib/fakedom.mjs');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};

const { nodes, edges, deTo, deFrom, deKind } = G;
const { anschlussOf, alongOf, DECK_Y, OPP_EDGE, WIDTH } = P;
const LEN = 4000;
const plans = [];
const forms = {};
const types = {};
const byCc = {};
for (const nd of nodes) {
  const ins = [];
  const outs = [];
  for (const e of edges) {
    for (const de of [e.i * 2, e.i * 2 + 1]) {
      if (deKind(de) !== 'ab') continue;
      if (deTo(de) === nd.i) ins.push(de);
      if (deFrom(de) === nd.i) outs.push(de);
    }
  }
  const cases = [];
  if (ins.length) cases.push(['exit', { kind: 'ab', s0: 0, s1: LEN, len: LEN, de: ins[0], node: nd.i, fork: { s: LEN, node: nd.i, forced: false } }]);
  if (outs.length) cases.push(['merge', { kind: 'ab', s0: 0, s1: LEN, len: LEN, de: outs[0], node: deTo(outs[0]), merge: { s: 0 }, begins: false }]);
  for (const [type, sec] of cases) {
    const a = anschlussOf(sec, type);
    if (!a) continue;
    plans.push(a);
    const tag = `${nd.name} (${nd.cc}, ${type})`;
    forms[a.form] = (forms[a.form] || 0) + 1;
    types[a.bridge.type] = (types[a.bridge.type] || 0) + 1;
    (byCc[a.cc] = byCc[a.cc] || new Set()).add(a.bridge.rail);
    // gleich bei jedem Aufruf (auch nach dem Vergessen der Pläne)
    P.forgetPlans();
    const b = anschlussOf(sec, type);
    ok(JSON.stringify(a) === JSON.stringify(b), `${tag}: Plan nicht gleich bei jedem Aufruf`);
    ok(nd.kind !== 'kreuz' || a.form === 'kreuz', `${tag}: Kreuz nicht als Kreuz gebaut`);
    ok(nd.kind === 'kreuz' || a.form !== 'kreuz', `${tag}: Anschlussstelle als Kreuz gebaut`);
    // Brücke vor der Gabelung bzw. hinter dem Einfädelpunkt, mit Abstand zu Baken und Sperrfläche
    const d = type === 'exit' ? a.at - a.sc : a.sc - a.at;
    ok(d >= 130 && d <= 200, `${tag}: Brücke ${d.toFixed(0)} m vom Knoten`);
    let nan = false;
    for (const c of a.strands) for (const p of c.pts) if (!p.every(Number.isFinite)) nan = true;
    ok(!nan, `${tag}: NaN in einem Strang`);
    const cross = a.strands.filter((c) => c.kind !== 'rampe');
    const ramps = a.strands.filter((c) => c.kind === 'rampe');
    // unsere Seite: nichts jenseits der Brücke (dort die eigene Rampe, der Zubringer, die Auffahrt)
    for (const c of a.strands) {
      for (const p of c.pts) {
        if (p[1] <= 11.5) continue;
        const far = type === 'exit' ? p[0] > a.at - 100 : p[0] < a.at + 100;
        if (far) {
          ok(false, `${tag}: Strang ${c.kind} rechts bei s ${(p[0] - a.at).toFixed(0)} m vom Knoten`);
          break;
        }
      }
    }
    // Rampen: links der Gegenfahrbahn, Anfang/Ende am Fahrbahnrand (Höhe 0) und oben auf der Querstraße
    for (const r of ramps) {
      const ends = [r.pts[0], r.pts[r.pts.length - 1]];
      ok(ends.some((p) => p[2] < 0.05 && Math.abs(p[1] - (OPP_EDGE - WIDTH.rampe / 2)) < 0.3), `${tag}: Rampe beginnt nicht am Rand der Gegenfahrbahn`);
      ok(ends.some((p) => Math.abs(p[2] - DECK_Y) < 0.05), `${tag}: Rampe endet nicht auf der Höhe der Querstraße`);
      ok(r.pts.every((p) => p[1] <= OPP_EDGE - WIDTH.rampe / 2 + 0.01), `${tag}: Rampe reicht auf die Gegenfahrbahn`);
      const al = alongOf(r.pts);
      let steep = 0;
      for (let i = 1; i < r.pts.length; i++) {
        const g = Math.abs(r.pts[i][2] - r.pts[i - 1][2]) / Math.max(al[i] - al[i - 1], 1e-6);
        steep = Math.max(steep, g);
      }
      ok(steep <= 0.08, `${tag}: Rampe ${(steep * 100).toFixed(1)} % steil`);
    }
    // Querstraße: auf der Brücke auf Höhe, an beiden Enden unten im Land
    for (const c of cross) {
      const mid = c.pts.filter((p) => p[1] > a.bridge.x0 && p[1] < a.bridge.x1);
      ok(mid.length && mid.every((p) => Math.abs(p[2] - DECK_Y) < 1e-6), `${tag}: Querstraße auf der Brücke nicht auf Höhe`);
      ok(c.pts[0][2] < 0.01 && c.pts[c.pts.length - 1][2] < 0.01, `${tag}: Querstraße endet nicht am Boden`);
    }
    // keine Rampe über einer anderen (außer dort, wo beide an derselben Straße ankommen)
    for (let i = 0; i < ramps.length; i++) {
      for (let j = i + 1; j < ramps.length; j++) {
        let min = Infinity;
        for (const p of ramps[i].pts) {
          if (p[2] > DECK_Y - 0.6 || p[1] > OPP_EDGE - 8) continue;
          for (const q of ramps[j].pts) {
            if (q[2] > DECK_Y - 0.6 || q[1] > OPP_EDGE - 8) continue;
            min = Math.min(min, Math.hypot(p[0] - q[0], p[1] - q[1]));
          }
        }
        ok(min > WIDTH.rampe + 2, `${tag}: zwei Rampen ${min.toFixed(1)} m nah`);
      }
    }
    // Navi: die Querstraße (bzw. Mitte der kreuzenden Autobahn) und jede Rampe, so wie die Welt sie baut
    ok(a.navi.filter((n) => n.kind === 'rampe').length === ramps.length, `${tag}: Navi zeigt nicht alle Rampen`);
    for (const r of ramps) ok(a.navi.some((n) => n.pts === r.pts), `${tag}: Navi-Linie einer Rampe weicht von der Welt ab`);
    ok(a.gaps.length >= 1 && a.gaps.length <= 4, `${tag}: ${a.gaps.length} Lücken der Planke`);
    ok(a.yellow === ['US', 'CA', 'MX', 'NO', 'FI'].includes(a.cc), `${tag}: Mittellinie in der falschen Farbe`);
    ok(a.lamps.length > 0 || !['BE', 'NL', 'LU'].includes(a.cc), `${tag}: ohne Lichtmasten`);
  }
}
const nForms = Object.values(forms).reduce((x, y) => x + y, 0);
const nAs = nForms - (forms.kreuz || 0);
console.log(`${plans.length} Anlagen an ${nodes.length} Knoten · Bauformen ${JSON.stringify(forms)} · Brücken ${JSON.stringify(types)}`);
ok(plans.length > 300, `nur ${plans.length} Anlagen`);
for (const f of ['raute', 'kleeblatt', 'kleeblatt2', 'kreuz']) ok((forms[f] || 0) > 10, `Bauform ${f} fehlt fast`);
for (const f of ['raute', 'kleeblatt', 'kleeblatt2']) ok((forms[f] || 0) < nAs * 0.6, `Bauform ${f} zu häufig`);
for (const t of ['platte', 'voute', 'balken', 'stabbogen']) ok((types[t] || 0) > 10, `Brückenart ${t} fehlt fast`);
for (const t of Object.keys(types)) ok(types[t] < plans.length * 0.5, `Brückenart ${t} zu häufig`);
ok(byCc.FR && byCc.DE && ![...byCc.FR].some((c) => byCc.DE.has(c)), 'Frankreich und Deutschland mit gleichen Geländerfarben');

// --- 3. Fahrten --------------------------------------------------------------------------------------------------
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const places = G.places;
let seen = 0;
for (let t = 0; t < 6; t++) {
  let sd = Math.floor(rnd() * 1e6) + 1;
  const trip = new Trip({ rng: () => ((sd = (sd * 16807) % 2147483647) / 2147483647) });
  trip.setTarget(Math.floor(rnd() * places.length));
  const done = new Set();
  for (let s = 0; s < 120000; s += 5) {
    trip.update(s, J.L0 * 0.6);
    if (s % 200) continue;
    const av = trip.autobahnView();
    if (!av) continue;
    for (const a of P.anschluesseOf(av.secs)) {
      if (done.has(a)) continue;
      done.add(a);
      seen++;
      const sec = av.secs.find((c) => c.kind === 'ab' && a.sc >= c.s0 - 1 && a.sc <= c.s1 + 1);
      ok(!!sec, `Fahrt ${t}: Brücke ${a.key} liegt auf keinem Abschnitt der Autobahn`);
      for (const c of av.secs) {
        if (c.kind !== 'ab') continue;
        for (const b of bridgesOf(c)) ok(b.c1 < a.s0 - 40 || b.c0 > a.s1 + 40, `Fahrt ${t}: ${a.key} trifft eine Brücke über Wasser`);
      }
    }
  }
}
ok(seen > 20, `auf den Fahrten nur ${seen} Anlagen`);
console.log(`${seen} Anlagen auf 6 Fahrten`);

// --- 4. Bau ------------------------------------------------------------------------------------------------------
installDom();
const THREE = await import('three');
const { Anschluesse } = await import('../src/world/xxl/anschluss.js');
const { Raten } = await import('../src/world/xxl/raten.js');
const { flaechen, blick, verkehrt } = await import('./lib/ebenen.mjs');
const stoff = (side) => new THREE.MeshBasicMaterial({ side });
const eins = stoff(THREE.FrontSide);
const gelb = stoff(THREE.FrontSide);
const bau = new Anschluesse({ raten: new Raten(), mats: { asphalt: eins, asphaltUnder: eins, grass: eins, mark: eins, yellow: gelb, rail: stoff(THREE.DoubleSide) } });
// Die gelbe Linie muss auch beim gebauten Anschluss aus den Straßenmaterialien kommen (#541).
for (const cc of ['US', 'FI']) {
  const plan = plans.find((a) => a.cc === cc && a.yellow && a.strands.some((s) => s.centre === 'dash'));
  const linie = plan && bau.build(plan).group.getObjectByProperty('material', gelb);
  ok(linie?.geometry.hasAttribute('aMark'), `${cc}: gelbe Mittellinie fehlt oder hat ihr eigenes Material`);
}
const gebaut = {};
for (const a of plans) {
  const art = `${a.bridge.type}, ${a.form}`;
  if (gebaut[art]) continue;
  gebaut[art] = true;
  const teile = {};
  bau.build(a).group.traverse((m) => {
    if (m.isMesh && m.material.side === THREE.FrontSide) teile[Object.keys(teile).length] = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
  });
  const { m2, wo } = verkehrt(teile, 0.02);
  ok(m2 === 0, `${art}: ${m2.toFixed(0)} m² kehren ihren Normalen den Rücken, zuerst bei ${wo}`);
  // aus dem Wagen: 45 m davor auf jedes Ende der Brücke, dahinter zurück, darunter hinauf
  const { x0, x1, width } = a.bridge;
  const tris = flaechen(teile);
  for (const [name, auge, ziel] of [
    ['rechts', [3, 1.6, width / 2 + 40], [x1 + 1, 4.5, width / 2]],
    ['links', [-1, 1.6, width / 2 + 40], [x0 - 1, 4.5, width / 2]],
    ['rechts zurück', [3, 1.6, -width / 2 - 40], [x1 + 1, 4.5, -width / 2]],
    ['links zurück', [-1, 1.6, -width / 2 - 40], [x0 - 1, 4.5, -width / 2]],
    ['von unten', [3, 1.6, 4], [3, 7, -1]],
  ]) {
    const { kern, wokern, flaeche } = blick(tris, auge, ziel, 40, 160);
    ok(flaeche > 1e4 && kern === 0, `${art}, ${name}: ${kern.toFixed(0)} von ${flaeche.toFixed(0)} Bildpunkten offen, zuletzt bei ${wokern}`);
  }
}
ok(Object.keys(gebaut).length >= 14, `nur ${Object.keys(gebaut).length} Bauarten gebaut`);
// In Teilen gebaut: Bis das erste fertige Netz hängt, entstehen je Schritt höchstens so viele Ecken, sonst stockt das Bild
// (bis R84-A197 kam die ganze Brücke am Stück, bis zu 12.000)
const ECKEN_JE_TEIL = 5000;
{
  const setze = THREE.BufferGeometry.prototype.setAttribute;
  let ecken = 0;
  THREE.BufferGeometry.prototype.setAttribute = function zaehle(name, werte) {
    if (name === 'position') ecken += werte.count;
    return setze.call(this, name, werte);
  };
  const teilweise = new Anschluesse({ raten: { neu: (gen) => gen }, mats: bau.world.mats });
  const meiste = {};
  for (const a of plans) {
    const art = `${a.bridge.type}, ${a.form}`;
    if (meiste[art]) continue;
    const { group, bau: gen } = teilweise.build(a, 1, false);
    meiste[art] = [0, 0];
    for (let i = 1; ; i++) {
      ecken = 0;
      const { done } = gen.next();
      if (done || group.children.length) break;
      if (ecken > meiste[art][0]) meiste[art] = [ecken, i];
    }
  }
  THREE.BufferGeometry.prototype.setAttribute = setze;
  const zuviel = Object.entries(meiste).filter(([, [n]]) => n > ECKEN_JE_TEIL).map(([art, [n, i]]) => `${art}: ${n} im ${i}. Schritt`);
  ok(!zuviel.length, `mehr als ${ECKEN_JE_TEIL} Ecken in einem Schritt: ${zuviel.slice(0, 5).join(' | ')}`);
  ok(Object.values(meiste).every(([n]) => n > 1000), 'das Zählen der Ecken greift nicht mehr');
}
console.log(`${Object.keys(gebaut).length} Bauarten von Brücke und Anlage aus dem Wagen angesehen`);
console.log(`${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

// Prüft Brücken und Wasser ohne Grafik: node tools/bruecken-test.mjs
// Was die Karte als Brücke zeigt, ist in der Welt eine – und umgekehrt (COMMON.md §9). Fahrten kreuz und quer durch
// Europa, von jedem Startort aus und zu Zielen nah und fern; an jedem Abschnitt, den das Navi baut (map/navroute.js),
// gilt: Jede Stelle, an der sein Weg über Wasser der Karte führt (map/water.js), ist in der Welt eine Brücke über
// dieses Wasser (map/crossings.js sectionWater), und das Auto der Karte steht genau dann auf dem Strich des Flusses,
// wenn der Wagen über die Mitte der Brücke fährt. Jede Brücke der Welt liegt auf dem Weg der Karte über ihrem Wasser.
// Hat die Welt für mehrere Gewässer nur eine Brücke, liegen sie dicht um sie, und das Auto der Karte rast nicht dorthin.
// Dazu die Lage der Brücken: im Fenster ihres Abschnitts, nicht übereinander, für denselben Abschnitt dieselben.
// Und ihr Bau, jede Bauart aus dem Wagen angesehen: Nirgends sieht man durch ein Bauteil hindurch.
const G = await import('../src/map/graph.js');
const { Trip, J } = await import('../src/game/trip.js');
const { NavModel, sectionPieces } = await import('../src/map/navroute.js');
const { sectionWater, zubLine, townEdge, BRIDGE, lineWater } = await import('../src/map/crossings.js');
const { dePts } = await import('../src/map/navroute.js');
const { polyLength } = await import('../src/map/mapview.js');
const { secLinks } = await import('../src/map/linksverkehr.js');
const { startNode } = await import('../src/game/starts.js');
// die zwölf Startorte bis zum 07.12.2026 (seitdem kann jeder Ort einer sein; den Weg aus jedem prüft startorte-test)
const STARTS = ['Erlensee', 'Gelnhausen', 'Bad Vilbel', 'Idstein', 'Bad Orb', 'Langen', 'Friedrichsdorf', 'Bensheim', 'Schlüchtern', 'Bingen am Rhein', 'Wetzlar', 'Pfungstadt'];
const { checkSection } = await import('./bruecken-check.mjs');
const { closeScene } = await import('../src/map/roadahead.js');
const { bridgesOf } = await import('../src/world/xxl/bridgeplan.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};

// --- 1. Fahrten ---------------------------------------------------------------------------------------------------
let seed = Number(process.env.BRUECKEN_SEED || 7);
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stat = { trips: 0, steps: 0, sections: 0, bridges: 0, zub: 0, lakes: 0, navi: 0 };
const kinds = {};
const STEPS = Number(process.env.BRUECKEN_STEPS || 26000);
function drive(start, target, label) {
  let sd = Math.floor(rnd() * 1e6) + 1;
  const trip = new Trip({ start, rng: () => ((sd = (sd * 16807) % 2147483647) / 2147483647) });
  const nav = new NavModel(trip);
  trip.setTarget(target);
  const seen = new WeakSet();
  let x = J.L0;
  let arrived = false;
  let bad = 0;
  const verify = () => {
    for (const [id, c] of nav.cache) {
      if (seen.has(c)) continue;
      seen.add(c);
      const sec = nav.secById(id);
      if (!sec) continue;
      stat.sections++;
      for (const b of sectionWater(sec.orig || sec)) {
        stat.bridges++;
        kinds[sec.kind] = (kinds[sec.kind] || 0) + 1;
        if (b.cls === 3) stat.lakes++;
      }
      const msgs = checkSection(sec, c.pieces);
      for (const m of msgs) if (bad++ < 3) ok(false, `${label}: ${m}`);
      if (!msgs.length) ok(true, '');
    }
  };
  let n = 0;
  for (; n < STEPS && !arrived; n++) {
    const c = trip.section;
    const s = trip.s + (c.kind === 'stadt' ? 4 : c.kind === 'ab' || c.kind === 'land' ? 14 : 6);
    if (c.kind === 'ab') {
      const f = c.fork;
      if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s - c.s0 > J.accel) x = 5.625;
    } else x = J.L0;
    const q = trip.profile(s);
    x = Math.min(Math.max(x, q.xmin), q.xmax);
    for (const e of trip.update(s, x)) if (e.type === 'arrive' && e.place === target) arrived = true;
    nav.update(0.2);
    verify();
    if (n % 40 === 0) navi(trip, label, () => bad++ < 3);
  }
  stat.trips++;
  stat.steps += n;
  return arrived;
}
// Nahansicht des Navis (map/roadahead.js): jede Brücke voraus auf dem eigenen Weg zeigt ihr Wasser, quer unter der
// Straße an der Stelle der Brücke (die Ufer diesseits und jenseits)
function navi(trip, label, report) {
  const sc = closeScene(trip, 2200, 500);
  const av = trip.autobahnView();
  for (const sec of trip.cur.sections) {
    if (sec.s1 < trip.s || sec.s0 > trip.s + 1500 || !trip.visible(sec, trip.cur)) continue;
    if (sec.kind === 'stadt') continue;
    if (sec.kind === 'ab' && !(av && av.role === 'cur' && av.secs.includes(sec))) continue;
    for (const b of bridgesOf(sec)) {
      if (b.sc < trip.s + 30 || b.sc > Math.min(trip.s + 1500, sec.s1, sec.kind === 'ab' ? av.s1 : Infinity)) continue;
      stat.navi++;
      const w = sc.waters.find((q) => q.key === b.key + '@' + Math.round(b.sc));
      const d = b.sc - trip.s;
      // das Wasser an der Straße (die Stützstelle X = 0): diesseits davor, jenseits dahinter
      const i0 = w ? w.X.indexOf(0) : -1;
      const mid = (pts) => (i0 >= 0 ? pts[2 * i0] : NaN);
      const good = w && mid(w.near) < d && mid(w.far) > d && Math.abs(mid(w.far) - mid(w.near) - 2 * b.half * b.cos) < 0.5;
      if (!good && report()) ok(false, `${label}: Navi zeigt das Wasser der Brücke ${b.name} bei ${d.toFixed(0)} m nicht richtig`);
    }
  }
}
const placesOf = (n) => G.nodes[n].places.map((p) => p.place);
const big = G.places.map((p, i) => i).filter((i) => G.places[i].pop > 150000 && G.places[i].node >= 0);
let arrivedN = 0;
for (const id of STARTS) {
  const st = startNode(id);
  // zwei Ziele je Startort: eine Großstadt und ein beliebiger Ort
  for (const t of [big[Math.floor(rnd() * big.length)], Math.floor(rnd() * G.places.length)]) {
    if (placesOf(st).includes(t)) continue;
    if (drive(st, t, `${id} → ${G.places[t].name}`)) arrivedN++;
  }
}
// zwei Stellen, die der Startort-Prüfstand am 07.12.2026 fand: die Landstraße endet in Neuhausen am Rheinfall jenseits
// des Rheins (Zubringer mit Brücke statt Ortsdurchfahrt am Knoten, trip.js addLand), und aus Überlingen kehrt der Weg
// am Seeufer auf die Landstraße um (navroute.js: lieber scharf als über den Bodensee)
for (const [a, b] of [['Lörrach', 'Büsingen am Hochrhein'], ['Lörrach', 'Rust'], ['Friedrichshafen', 'Singen (Hohentwiel)'], ['Überlingen', 'Titisee-Neustadt']]) {
  const pa = G.places.find((p) => p.name === a);
  const pb = G.places.find((p) => p.name === b);
  ok(!!pa && !!pb, `${a} → ${b}: Orte fehlen`);
  if (pa && pb) ok(drive(pa.node, pb.i, `${a} → ${b}`), `${a} → ${b}: nicht angekommen`);
}
// Orte mit Wasser auf dem Zubringer: hin und wieder hinaus
const wetTowns = G.places.map((p, i) => i).filter((i) => G.places[i].node >= 0 && (zubLine({ kind: 'zub', place: i, node: G.places[i].node, back: false, park: -1 }) || { list: [] }).list.length);
for (const i of wetTowns.slice(0, 8)) {
  const nb = G.transitions(G.stateOfNode(G.places[i].node)).filter((t) => t.type === 'enter').map((t) => G.deTo(t.de));
  const from = nb.find((n) => G.nodes[n].places.length) ?? nb[0];
  if (from === undefined) continue;
  stat.zub++;
  if (drive(from, i, `${G.nodes[from].name} → ${G.places[i].name} (Zubringer über Wasser)`)) arrivedN++;
}
// Straßen über Seen (Gardasee, Mälaren, Saimaa …): über die ganze Kante zu einem Ort an ihrem Ende
{
  const { edgeWater } = await import('../src/map/crossings.js');
  let lakeTrips = 0;
  for (let i = 0; i < G.edges.length && lakeTrips < 5; i++) {
    const e = G.edges[i];
    if ((e.kind !== 'ab' && e.kind !== 'land') || !edgeWater(i).list.some((q) => q.cls === 3)) continue;
    const a = G.edges[i].a;
    const b = G.edges[i].b;
    const t = G.nodes[b].places.length ? G.nodes[b].places[0].place : -1;
    if (t < 0 || !G.nodes[a]) continue;
    lakeTrips++;
    if (drive(a, t, `${G.nodes[a].name} → ${G.places[t].name} (über einen See)`)) arrivedN++;
  }
  ok(lakeTrips >= 3, `Fahrten über Seen (${lakeTrips})`);
}
ok(stat.trips >= 25 && arrivedN >= stat.trips * 0.6, `Fahrten kommen an (${arrivedN} von ${stat.trips})`);
ok(stat.bridges > 150 && stat.lakes >= 2, `Brücken unterwegs geprüft (${stat.bridges}, davon ${stat.lakes} über Seen)`);
ok(stat.navi > 300, `Wasser der Brücken in der Nahansicht des Navis geprüft (${stat.navi})`);

// --- 2. Lage der Brücken auf allen Kanten --------------------------------------------------------------------------
// Dazu die Schräge (Audit 8, Befund K1, 16.12.2026): Sie zeigt in der Welt (und in der Nahansicht des Navis) wie der
// Fluss der Karte auf dem Weg in Fahrtrichtung (lineWater auf dePts, „+ = sein rechtes Ende liegt voraus“) – in beiden
// Richtungen jeder Kante; im Linksverkehr mit Absicht andersherum (die Simulation ist dort seitenverkehrt). Vorher
// drehte sectionWater das Vorzeichen für die Richtung b→a um: jede zweite Brücke stand verkehrt herum schräg.
// Und das Tempo des Autos der Karte (Fehlersuche 30.12.2026): Zwischen zwei Brücken läuft es höchstens EILE-mal so weit je
// Meter Straße wie im Mittel der Kante. Wo die Welt zwei Flüsse unter eine Brücke legt, die auf der Karte bis zu 14 km
// auseinander liegen, waren es bis zu 13,5-mal (A1 Kreuz Dortmund/Unna – Westhofener Kreuz: 12,6 km auf 80 m), auf 38
// davon mehr als 3-mal. (gemessen: 3,2-mal zwischen zwei Brücken je eines Flusses, unter einer gemeinsamen 3-mal)
const EILE = 3.3;
const tempo = { kanten: 0, mehrere: 0, max: 0 };
const schraeg = { 0: { ok: 0, bad: 0 }, 1: { ok: 0, bad: 0 }, links: 0 };
{
  let n = 0;
  let worst = 0;
  for (let i = 0; i < G.edges.length; i++) {
    const e = G.edges[i];
    if (e.kind !== 'ab' && e.kind !== 'land') continue;
    for (const dir of [0, 1]) {
      const de = i * 2 + dir;
      const len = G.edgeLen(e);
      if (!(len > 0)) continue;
      const sec = { kind: e.kind, de, s0: 0, len, s1: len };
      const B = sectionWater(sec);
      const win = BRIDGE.win[e.kind];
      const karte = lineWater(dePts(de));
      const spiegel = secLinks(sec) ? -1 : 1;
      for (let k = 0; k < B.length; k++) {
        n++;
        const b = B[k];
        // (eine Brücke über ein Wasser; fast senkrecht hat die Schräge kein Vorzeichen)
        const q = b.map.length === 1 ? karte.find((w) => Math.abs(w.a - b.map[0].a) < 1e-9 && w.name === b.name) : null;
        if (q && Math.abs(q.sin) >= 0.02) {
          const gut = Math.sign(b.ang) === Math.sign(q.sin) * spiegel;
          schraeg[dir][gut ? 'ok' : 'bad']++;
          if (spiegel < 0) schraeg.links++;
          ok(gut, `Kante ${i} ${dir ? 'b→a' : 'a→b'}${spiegel < 0 ? ' (Linksverkehr)' : ''}: Brücke über ${b.name} schräg mit ${((b.ang * 180) / Math.PI).toFixed(2)}°, der Fluss der Karte ${q.sin > 0 ? 'mit dem rechten Ende voraus' : 'mit dem rechten Ende hinten'} (sin ${q.sin.toFixed(3)})`);
        }
        if (len >= win[0] + win[1] + 2 * b.zone) ok(b.s - b.zone >= Math.min(win[0], len / 2) - 1e-6 && b.s + b.zone <= len - Math.min(win[1], len / 2) + 1e-6, `Kante ${i}: Brücke ${b.name} im Fenster`);
        if (k) ok(b.s - b.zone >= B[k - 1].s + B[k - 1].zone + BRIDGE.gap - 1e-6, `Kante ${i}: Brücken ${B[k - 1].name} und ${b.name} getrennt`);
        ok(Math.abs(b.ang) <= (BRIDGE.deg * Math.PI) / 180 + 1e-9 && b.half > 0 && b.drop > 0, `Kante ${i}: Brücke ${b.name} mit Maßen`);
        worst = Math.max(worst, b.half);
      }
      if (B.length) {
        const teile = sectionPieces({ ...sec, id: de, node: G.deTo(de), place: -1 }, null, undefined);
        const weit = teile.map((p) => polyLength(p.pts));
        const mittel = weit.reduce((a, b) => a + b, 0) / len;
        const v = Math.max(...teile.map((p, k) => weit[k] / (p.s1 - p.s0) / mittel));
        const strecke = `Kante ${i} ${dir ? 'b→a' : 'a→b'} (${G.deRoad(de).label} nach ${G.nodeTitle(G.deTo(de))})`;
        tempo.kanten++;
        tempo.max = Math.max(tempo.max, v);
        ok(v <= EILE, `${strecke}: Das Auto der Karte läuft zwischen zwei Brücken ${v.toFixed(1)}-mal so schnell wie im Mittel`);
        if (B.some((b) => b.map.length > 1)) {
          tempo.mehrere++;
          for (const m of checkSection({ ...sec, id: de }, teile)) ok(false, `${strecke}: ${m}`);
        }
      }
      const B2 = sectionWater({ ...sec });
      ok(B2.length === B.length && B2.every((b, k) => b.s === B[k].s && b.key === B[k].key), `Kante ${i}: dieselben Brücken für denselben Abschnitt`);
    }
  }
  ok(tempo.kanten > 1000 && tempo.mehrere >= 20, `Tempo auf der Karte nur an wenigen Kanten geprüft: ${JSON.stringify(tempo)}`);
  ok(n > 500, `Brücken auf den Kanten (${n}, breiteste ${worst.toFixed(0)} m halb)`);
  ok(schraeg[0].ok + schraeg[0].bad > 500 && schraeg[1].ok + schraeg[1].bad > 500 && schraeg.links > 10, `Schräge der Brücken nur an wenigen geprüft: ${JSON.stringify(schraeg)}`);
}

// --- 3. Ortsrand vor dem Wasser --------------------------------------------------------------------------------------
for (const i of wetTowns) {
  const p = G.places[i];
  const E = townEdge(i, p.node);
  const z = zubLine({ kind: 'zub', place: i, node: p.node, back: true, park: -1 });
  ok(!!z && z.P[0] === E.x && z.P[1] === E.y && z.list.length > 0, `${p.name}: der Zubringer zurück beginnt am Ortsrand vor dem Wasser`);
}

// --- 4. Bau ----------------------------------------------------------------------------------------------------------
// Runde 62, R62-L10 (22.12.2026): Dem Gesims am Rand jeder Flussbrücke fehlten die Innenseite und die Stirn. Man sah unter
// dem Geländer hindurch aufs Wasser, als wäre der Gehweg dort zu Ende.
const bauarten = new Set();
{
  const { THREE } = await import('./lib/xxlwelt.mjs');
  const { W } = await import('../src/curve.js');
  const { createCityKit } = await import('../src/world/kit/city.js');
  const { Bridges } = await import('../src/world/xxl/bridges.js');
  const { flaechen, blick } = await import('./lib/ebenen.mjs');
  const bau = new Bridges(createCityKit(W), null);
  for (const [i, e] of G.edges.entries()) {
    if (e.kind !== 'ab' && e.kind !== 'land') continue;
    const len = G.edgeLen(e);
    const sec = { kind: e.kind, de: i * 2, s0: 0, len, s1: len, profile: e.kind };
    for (const b of bridgesOf(sec)) {
      const art = `${e.kind === 'ab' ? 'Autobahn' : 'Landstraße'}, Wasser der Klasse ${b.cls}`;
      if (bauarten.has(art)) continue;
      bauarten.add(art);
      const { group, X } = bau.build(art, b, sec);
      const teile = {};
      group.traverse((m) => {
        if (m.isMesh && m.name !== 'Wasser' && m.material.side === THREE.FrontSide) teile[m.id] = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
      });
      const tris = flaechen(teile);
      const L = b.sc - b.c0;
      for (const [name, x, z, rand, weit] of [
        ['nach rechts', 3, 5, X.xR, 3],
        ['nach rechts voraus', 3, 5, X.xR, 15],
        ['nach links', -1, 5, X.xL, 7],
        ['vor der Brücke', 3, L + 10, X.xR, L * 0.2 + 3],
      ]) {
        const { hohl, flaeche } = blick(tris, [x + 0.013, 1.257, z + 0.017], [rand, 0.25, z - weit], 25, 240);
        ok(flaeche > 5000 && hohl === 0, `${art} (${b.name}), Blick ${name}: ${hohl.toFixed(0)} von ${flaeche.toFixed(0)} Bildpunkten offen`);
      }
    }
  }
  ok(bauarten.size >= 8, `nur ${bauarten.size} Bauarten von Brücken gebaut`);
}

console.log(fails ? `${fails} Fehler in ${checks} Prüfungen` : `Brücken: alles in Ordnung (${JSON.stringify({ ...stat, arrived: arrivedN, kinds, wetTowns: wetTowns.length, bauarten: bauarten.size })}; Schräge wie der Fluss der Karte: a→b ${schraeg[0].ok}, b→a ${schraeg[1].ok}, davon ${schraeg.links} im Linksverkehr gespiegelt; Auto der Karte auf ${tempo.kanten} Kanten mit Brücken höchstens ${tempo.max.toFixed(1)}-mal so schnell wie im Mittel, auf ${tempo.mehrere} davon mehrere Gewässer unter einer Brücke; ${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);

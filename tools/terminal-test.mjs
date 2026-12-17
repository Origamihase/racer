// Terminals der Überfahrten (Code-Audit 9, Befund DA4; Besitzer 17.12.2026, Karte „Sollen Gebote auch über Fähre,
// Eurotunnel oder Luftfracht führen?“, Option „Auch Luftfracht nach Übersee“): Gebote führen jetzt über jede Überfahrt,
// und die Welt baut an jeder ein Terminal (kit/terminalplan.js, kit/terminal.js). Vorher standen dort die Häuser eines
// deutschen Dorfs, auch am Frankfurter Flughafen und bei der Ankunft in New York, ohne Schiff und ohne Flugzeug.
// Für jede Überfahrt der Karte, in beiden Richtungen, Abfahrt und Ankunft, wie xxl/towns.js termPlan sie plant:
//  1. die Art passt zur Überfahrt (Fähre, Autozug, Eurotunnel, Luftfracht), der Plan ist bei gleicher Eingabe gleich;
//  2. auf der Fahrbahn steht nur, was sie überspannt (Schiff, Halle, Dach, Portal, Abfertigung), auf den Gehwegen nur
//     Laternen und die Kabinen der Abfertigung;
//  3. nichts steht in etwas anderem (Grundrisse), außer was dazugehört: der Zug auf dem Gleis, Gleis und Zug unter
//     Dach und im Portal, die Kabinen unter dem Dach der Abfertigung, der Hochlader an der Luke des Flugzeugs;
//  4. alles steht im Abschnitt, auf dem Vorfeld oder am Gehweg; an der Fähre steht außer dem Schiff nichts im Wasser;
//  5. die beiden Hälften stoßen am Übergang aneinander: Schiff, Halle, Dach, Portal und Gleis enden an der Abfahrt
//     genau am Ende des Abschnitts und beginnen drüben genau am Anfang, das Hafenbecken reicht von Kai zu Kai;
//  6. jede Art baut sich (Node, mit Boden): das Becken nur an der Fähre, alle Zahlen endlich.
//   node tools/terminal-test.mjs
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
const { STREET } = await import('../src/world/kit/layout.js');
const { TERM, terminalArt, vehicleLen } = await import('../src/world/kit/terminalplan.js');
const { edges, deKind, deRoad, deTo, nodes } = await import('../src/map/graph.js');
const { J } = await import('../src/game/trip.js');
const { termPlan } = await import('../src/world/xxl/towns.js');
const { kitTown } = await import('../src/world/xxl/plan.js');

let fails = 0;
let checks = 0;
const seen = new Map();
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  // gleiche Meldungen (ein Fehler in jeder Richtung jeder Überfahrt) nur einmal, mit Zahl
  const key = msg.replace(/^[^:]*: /, '');
  const n = (seen.get(key) ?? 0) + 1;
  seen.set(key, n);
  if (n === 1) console.error('FEHLER', msg);
}
const t0 = Date.now();
const city = createCityKit(W);

/** Ecken eines Grundrisses (fp aus layout.js footprint) in (x, z). */
function corners(fp) {
  const c = Math.cos(fp.ang);
  const s = Math.sin(fp.ang);
  const out = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const lx = a * fp.hw;
    const lz = b * fp.hd;
    out.push([fp.cx + lx * c + lz * s, fp.cz - lx * s + lz * c]);
  }
  return out;
}
/** Wie tief sich zwei Grundrisse überschneiden (Trennachsen; ≤ 0: gar nicht). */
function overlap(f, g) {
  const A = corners(f);
  const B = corners(g);
  let least = Infinity;
  for (const P of [A, B]) {
    for (let i = 0; i < 4; i++) {
      const [x0, z0] = P[i];
      const [x1, z1] = P[(i + 1) % 4];
      const nx = -(z1 - z0);
      const nz = x1 - x0;
      const l = Math.hypot(nx, nz);
      const pa = A.map(([x, z]) => (x * nx + z * nz) / l);
      const pb = B.map(([x, z]) => (x * nx + z * nz) / l);
      const d = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
      least = Math.min(least, d);
    }
  }
  return least;
}
const hull = (fp) => {
  const P = corners(fp);
  const xs = P.map((p) => p[0]);
  const us = P.map((p) => -p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), u0: Math.min(...us), u1: Math.max(...us) };
};

// was über der Fahrbahn steht, was zum Gleis gehört, was am Gehweg stehen darf
const SPAN = new Set(['faehre_heck', 'faehre_bug', 'frachthalle', 'verladehalle_ab', 'verladehalle_an', 'tunnelportal_ab', 'tunnelportal_an', 'checkin_dach']);
const TRACK = new Set(['gleis', 'autozug_wagen', 'shuttle_wagen', 'lok', 'shuttle_lok', 'prellbock', 'verladerampe']);
const WALK = new Set(['lampModern', 'checkin_kabine']);
const pair = (a, b, x, y) => (a === x && b === y) || (a === y && b === x);
function allowed(a, b) {
  if (SPAN.has(a) && TRACK.has(b)) return true;
  if (SPAN.has(b) && TRACK.has(a)) return true;
  if (TRACK.has(a) && TRACK.has(b) && (a === 'gleis' || b === 'gleis')) return true;
  return pair(a, b, 'checkin_dach', 'checkin_kabine') || pair(a, b, 'frachtflugzeug', 'hochlader');
}
const xR = STREET.curbR + STREET.pave;
const xL = STREET.curbL - STREET.pave;
const ART = { 'Fähre': 'faehre', Autozug: 'zug', Eurotunnel: 'tunnel', Luftfracht: 'flug' };
const VEHICLE = { faehre: ['faehre_heck', 'faehre_bug'], flug: ['frachthalle', 'frachthalle'], zug: ['verladehalle_ab', 'verladehalle_an'], tunnel: ['tunnelportal_ab', 'tunnelportal_an'] };

// --- 1. bis 5.: jede Überfahrt in beiden Richtungen ------------------------------------------------------------------
const zahl = { ueberfahrten: 0, plaene: 0, teile: 0, arten: {} };
for (let de = 0; de < edges.length * 2; de++) {
  const kind = deKind(de);
  if (kind !== 'faehre' && kind !== 'zug' && kind !== 'flug') continue;
  zahl.ueberfahrten++;
  const label = deRoad(de).label;
  const art = terminalArt(kind, label);
  const m = deTo(de);
  const where0 = `${label} ${nodes[de & 1 ? edges[de >> 1].b : edges[de >> 1].a].name} → ${nodes[m].name}`;
  ok(ART[label] === art, `${where0}: Terminal ${art} zur Überfahrt „${label}“`);
  zahl.arten[art] = (zahl.arten[art] ?? 0) + 1;
  const halves = [];
  for (const arrival of [false, true]) {
    const len = arrival ? J.termOut : J.term;
    const sec = { kind: 'term', node: arrival ? m : -1, de, transit: kind, transitTo: m, arrival, s0: 1000, s1: 1000 + len, place: -1 };
    const where = `${where0} (${arrival ? 'Ankunft' : 'Abfahrt'})`;
    ok(kitTown(sec), `${where}: kein Plan des Baukastens (plan.js kitTown)`);
    const plan = termPlan(city, sec);
    zahl.plaene++;
    ok(JSON.stringify(plan) === JSON.stringify(termPlan(city, sec)), `${where}: zweimal geplant, zwei Pläne`);
    const tm = plan.terminal;
    ok(tm && tm.art === art && tm.arrival === arrival && tm.len === len, `${where}: plan.terminal passt nicht (${tm && tm.art}, ${tm && tm.len})`);
    if (!arrival) ok(plan.place.name.includes(nodes[m].name), `${where}: die Tafel an der Einfahrt nennt nicht das Ziel (${plan.place.name})`);
    const V = vehicleLen(art);
    ok(tm.front === (arrival ? V : len - V), `${where}: front ${tm.front} statt ${arrival ? V : len - V}`);
    halves.push({ plan, len });
    // 2. Fahrbahn und Gehwege
    const items = plan.items;
    zahl.teile += items.length;
    for (const it of items) {
      // Laternen nur mit dem Mast (der Arm hängt über die Fahrbahn)
      const h = hull(it.fp.thin ?? it.fp);
      const name = it.name;
      if (!SPAN.has(name)) {
        const onRoad = h.x1 > STREET.curbL + 0.05 && h.x0 < STREET.curbR - 0.05;
        ok(!onRoad, `${where}: ${name} steht auf der Fahrbahn (x ${h.x0.toFixed(1)} … ${h.x1.toFixed(1)})`);
        const onWalk = h.x1 > xL + 0.05 && h.x0 < xR - 0.05;
        ok(!onWalk || WALK.has(name), `${where}: ${name} steht auf dem Gehweg (x ${h.x0.toFixed(1)} … ${h.x1.toFixed(1)})`);
        // 4. im Abschnitt und auf dem Vorfeld (oder am Gehweg)
        ok(h.u0 > -0.5 && h.u1 < len + 0.5, `${where}: ${name} reicht aus dem Abschnitt (u ${h.u0.toFixed(1)} … ${h.u1.toFixed(1)})`);
        const u = -it.z;
        const onApron = tm.apron.some((a) => it.x >= a.x0 - 0.5 && it.x <= a.x1 + 0.5 && u >= a.u0 - 2.5 && u <= a.u1 + 2.5);
        ok(onApron || WALK.has(name) || TRACK.has(name), `${where}: ${name} steht neben dem Vorfeld (x ${it.x.toFixed(1)}, u ${u.toFixed(1)})`);
        if (tm.sea) {
          const wet = arrival ? h.u0 < tm.quay - 0.05 : h.u1 > tm.quay + 0.05;
          ok(!wet, `${where}: ${name} steht im Hafenbecken (u ${h.u0.toFixed(1)} … ${h.u1.toFixed(1)}, Kai ${tm.quay})`);
        }
      } else {
        // was überspannt, steht mittig über der Straße bzw. (Dach, Portal) mit seiner eigenen Mitte daneben
        ok(h.x0 < STREET.curbL - STREET.pave && h.x1 > STREET.curbR + STREET.pave, `${where}: ${name} überspannt Fahrbahn und Gehwege nicht (x ${h.x0.toFixed(1)} … ${h.x1.toFixed(1)})`);
      }
    }
    // 3. Überschneidungen
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (allowed(a.name, b.name)) continue;
        const d = overlap(a.fp, b.fp);
        ok(d < 0.05, `${where}: ${a.name} und ${b.name} stehen ineinander (${d.toFixed(2)} m)`);
      }
    }
    // das Fahrzeug bzw. die Halle steht genau einmal da, an der Abfahrt bis ans Ende, drüben ab dem Anfang
    const veh = items.filter((it) => it.name === VEHICLE[art][arrival ? 1 : 0]);
    ok(veh.length === 1, `${where}: ${VEHICLE[art][arrival ? 1 : 0]} steht ${veh.length}-mal da`);
    if (veh.length === 1) {
      const h = hull(veh[0].fp);
      ok(Math.abs(arrival ? h.u0 : h.u1 - len) < 0.05 && Math.abs((arrival ? h.u1 : h.u0) - tm.front) < 0.05, `${where}: ${veh[0].name} liegt bei u ${h.u0.toFixed(2)} … ${h.u1.toFixed(2)} statt am Übergang bis ${tm.front}`);
    }
    // das Gleis endet genau am Übergang (beide Hälften)
    if (art === 'zug' || art === 'tunnel') {
      const g = items.filter((it) => it.name === 'gleis').map((it) => hull(it.fp));
      ok(g.length >= 3, `${where}: nur ${g.length} Stücke Gleis`);
      const edge = arrival ? Math.min(...g.map((h) => h.u0)) : Math.max(...g.map((h) => h.u1));
      ok(Math.abs(edge - (arrival ? 0 : len)) < 0.05, `${where}: das Gleis endet bei u ${edge.toFixed(2)}, nicht am Übergang`);
      // lückenlos
      const sorted = g.sort((p, q) => p.u0 - q.u0);
      for (let k = 1; k < sorted.length; k++) ok(Math.abs(sorted[k].u0 - sorted[k - 1].u1) < 0.05, `${where}: Lücke im Gleis bei u ${sorted[k - 1].u1.toFixed(2)}`);
      // der Prellbock steht am Ende des Gleises, die Rampe (Autozug) davor
      const first = sorted[0].u0;
      const last = sorted[sorted.length - 1].u1;
      for (const it of items.filter((q) => q.name === 'prellbock' || q.name === 'verladerampe')) {
        const u = -it.z;
        const end = it.name === 'verladerampe' ? Math.abs(u + 4.6 - first) : Math.min(Math.abs(u - first), Math.abs(u - last));
        ok(end < 0.05 && Math.abs(it.x - (TERM.cx + TERM.track)) < 0.01, `${where}: ${it.name} bei u ${u.toFixed(1)} steht nicht am Ende des Gleises (${first.toFixed(1)} … ${last.toFixed(1)})`);
      }
      ok(arrival || art === 'zug' ? true : items.some((q) => q.name === 'prellbock'), `${where}: kein Prellbock`);
      // der Zug steht auf dem Gleis
      for (const it of items.filter((q) => TRACK.has(q.name) && q.name !== 'gleis' && q.name !== 'verladerampe' && q.name !== 'prellbock')) {
        const h = hull(it.fp);
        const under = sorted.some((s) => s.u0 <= h.u0 + 1.0 && s.u1 >= h.u0 - 0.05) && sorted.some((s) => s.u0 <= h.u1 + 0.05 && s.u1 >= h.u1 - 1.0);
        ok(under && Math.abs(it.x - (TERM.cx + TERM.track)) < 0.01, `${where}: ${it.name} bei u ${h.u0.toFixed(1)} … ${h.u1.toFixed(1)} steht nicht auf dem Gleis`);
      }
    }
  }
  // 5. die beiden Hälften: Hafenbecken von Kai zu Kai
  const [dep, arr] = halves.map((h) => h.plan.terminal);
  if (art === 'faehre') {
    ok(dep.sea && arr.sea && dep.sea.u0 === dep.quay && dep.sea.u1 === dep.len && arr.sea.u0 === 0 && arr.sea.u1 === arr.quay, `${where0}: das Hafenbecken reicht nicht von Kai zu Kai`);
    ok(dep.len - dep.quay + arr.quay === 2 * TERM.ship.len, `${where0}: die Fähre ist ${dep.len - dep.quay + arr.quay} m lang statt ${2 * TERM.ship.len}`);
  } else ok(!dep.sea && !arr.sea && dep.quay === null && arr.quay === null, `${where0}: Hafenbecken ohne Fähre`);
}
ok(zahl.ueberfahrten >= 60, `nur ${zahl.ueberfahrten} Überfahrten (Richtungen) geprüft`);
for (const art of ['faehre', 'zug', 'tunnel', 'flug']) ok(zahl.arten[art] > 0, `keine Überfahrt der Art ${art} geprüft`);

// --- 6. jede Art gebaut, mit Boden ----------------------------------------------------------------------------------
const gebaut = {};
for (const [art, label] of [['faehre', 'Fähre'], ['flug', 'Luftfracht'], ['zug', 'Autozug'], ['tunnel', 'Eurotunnel']]) {
  for (const arrival of [false, true]) {
    const where = `${label} (${arrival ? 'Ankunft' : 'Abfahrt'})`;
    const plan = city.planTerminal({ art, label, to: 'Prüfstadt', arrival, len: arrival ? J.termOut : J.term, seed: 7 });
    let group;
    try {
      group = city.buildTown(plan);
    } catch (e) {
      ok(false, `${where}: Bau wirft (${e.message})`);
      continue;
    }
    let tris = 0;
    let bad = 0;
    group.traverse((o) => {
      if (!o.geometry) return;
      const p = o.geometry.attributes.position;
      tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
      for (const v of p.array) if (!Number.isFinite(v)) bad++;
    });
    ok(bad === 0, `${where}: ${bad} Zahlen in den Ecken nicht endlich`);
    ok(!!group.terminal, `${where}: kein Boden (group.terminal)`);
    ok(art === 'faehre' ? !!(group.sea && group.sea.children.length) : group.sea === null, `${where}: Hafenbecken ${group.sea ? 'da' : 'fehlt'}`);
    gebaut[`${art}${arrival ? '-an' : '-ab'}`] = Math.round(tris);
    city.release(group);
  }
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) {
  for (const [k, n] of seen) if (n > 1) console.error(`  (${n}-mal) ${k}`);
  process.exit(1);
}
console.log(`Terminals: ${zahl.ueberfahrten} Überfahrten in beiden Richtungen (${JSON.stringify(zahl.arten)}), ${zahl.plaene} Pläne mit ${zahl.teile} Teilen; gebaut (Dreiecke): ${JSON.stringify(gebaut)} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);

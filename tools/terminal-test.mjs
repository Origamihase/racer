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

// --- 6. jede Art gebaut, beide Hälften mit Boden, so wie die Welt sie aneinandersetzt --------------------------------
// (Durchsicht DA4, 17.12.2026, Befund W3: Bis dahin prüfte hier nur, ob der Bau wirft; 14 eingebaute Fehler der Welt
// – Loch des Beckens versetzt, Wasser ohne Loch, Kaimauer fehlt, Wasser oder Vorfeld auf falscher Höhe, gleich hohe
// Flächen – fand kein Prüfstand.)
//  a) keine gleich hohen, überlappenden Flächen verschiedener Netze oder Farben (Z-Fighting), samt Fahrbahn-Ersatz;
//     am Übergang zeigen beide Hälften denselben Querschnitt (keine Lücke, keine Stufe);
//  b) über der Fahrbahn bis 5 m Höhe nichts (Lichtraum: der Wagen fährt durch, die Orbit-Kamera steigt bis 4,8 m);
//  c) an der Fähre: Wasser unter Kai und Wiese, die Kaimauer über die ganze Breite außer unter dem Schiff, Vorfeld
//     zwischen Wiese und Gehweg; das Loch im Boden (towns.js seaHole) deckt das Wasser jeder Hälfte, die Löcher beider
//     Hälften stoßen am Übergang aneinander; die Wellen laufen über den Übergang ohne Sprung;
//  d) das Wasser zeigt sich nur mit Loch (showHoled), ein Terminal nur auf dem Weg des Wagens (townVisible).
const { Towns, townVisible } = await import('../src/world/xxl/towns.js');
const THREE = await import('three');

/**
 * Dreiecke (Weltlage) der nahen Fassung von root: {p: [Vector3 ×3], src, col, wagen}. Nur, was ein Netz gerade zeichnet:
 * Stehende Wagen stecken in mehreren (nah, mittel, fern, Schatten: kit/standwagen.js), jeder zeigt sich in einem.
 */
function dreiecke(root, src, out) {
  root.updateMatrixWorld(true);
  const fern = new Set();
  root.traverse((o) => {
    if (o.isLOD) for (const lv of o.levels) if (lv.distance !== 0) lv.object.traverse((q) => fern.add(q));
  });
  root.traverse((o) => {
    if (!o.isMesh || fern.has(o) || !o.visible) return;
    const g = o.geometry;
    const wagen = /^Stehende|^Kennzeichen/.test(o.name);
    const P = g.attributes.position;
    const C = g.attributes.color;
    const idx = g.index ? g.index.array : null;
    const ab = g.drawRange.start;
    const n = Math.min(idx ? idx.length : P.count, ab + g.drawRange.count);
    for (let i = ab; i < n; i += 3) {
      const ii = [0, 1, 2].map((k) => (idx ? idx[i + k] : i + k));
      const p = ii.map((j) => new THREE.Vector3().fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld));
      const col = C ? [0, 1, 2].map((c) => ii.reduce((a, j) => a + C.getComponent(j, c), 0) / 3) : [1, 1, 1];
      out.push({ p, src: src + '/' + o.uuid, col, ground: o.parent && o.parent.name === 'Boden des Terminals', sea: o.name === 'Hafenbecken', wagen });
    }
  });
}
/** Fahrbahn und Gehwege wie der Straßenbau (roadkit.js): Fahrbahn y 0, Gehwege y STREET.top, über length Meter. */
function strasse(out, length) {
  const q = (x0, x1, y, src) => {
    const a = new THREE.Vector3(x0, y, 0);
    const b = new THREE.Vector3(x1, y, 0);
    const c = new THREE.Vector3(x1, y, -length);
    const d = new THREE.Vector3(x0, y, -length);
    out.push({ p: [a, c, b], src, col: [0.5, 0.5, 0.5], road: true }, { p: [a, d, c], src, col: [0.5, 0.5, 0.5], road: true });
  };
  q(STREET.curbL, STREET.curbR, 0, 'strasse/fahrbahn');
  q(STREET.curbL - STREET.pave, STREET.curbL, STREET.top, 'strasse/gehweg');
  q(STREET.curbR, STREET.curbR + STREET.pave, STREET.top, 'strasse/gehweg');
}
/**
 * Paare gleich hoher (±1 mm), gleich gerichteter, sich überlappender Dreiecke aus verschiedenen Netzen oder Farben. (Nicht
 * innerhalb eines Wagens: Was auf seinem Blech liegt, trennt der Shader in der Tiefe, tools/autobau-test.mjs.)
 */
function koplanar(tris) {
  const eben = (t) => {
    const n = new THREE.Vector3().subVectors(t.p[1], t.p[0]).cross(new THREE.Vector3().subVectors(t.p[2], t.p[0]));
    const a = n.length() / 2;
    if (a < 1e-6) return null;
    n.normalize();
    return { n, d: n.dot(t.p[0]) };
  };
  const clip = (poly, a, b) => {
    const out = [];
    const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const sp = side(p);
      const sq = side(q);
      if (sp >= 0) out.push(p);
      if (sp >= 0 !== sq >= 0) {
        const t = sp / (sp - sq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  };
  const flaeche = (p) => {
    let s = 0;
    for (let i = 0; i < p.length; i++) {
      const q = p[(i + 1) % p.length];
      s += p[i][0] * q[1] - q[0] * p[i][1];
    }
    return s / 2;
  };
  const deckung = (t1, t2, n) => {
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    const pr = ax >= ay && ax >= az ? (v) => [v.y, v.z] : ay >= az ? (v) => [v.x, v.z] : (v) => [v.x, v.y];
    let A = t1.p.map(pr);
    let B = t2.p.map(pr);
    if (flaeche(A) < 0) A = A.reverse();
    if (flaeche(B) < 0) B = B.reverse();
    let poly = A;
    for (let i = 0; i < 3 && poly.length; i++) poly = clip(poly, B[i], B[(i + 1) % 3]);
    return poly.length >= 3 ? Math.abs(flaeche(poly)) : 0;
  };
  // Wie weit ein Dreieck höchstens von einer Ebene entfernt ist. Am Ort gemessen und nicht am Ursprung (d): Hundert Meter
  // von ihm liegen zwei Flächen, deren Normalen um ein Zehntausendstel abweichen, dort sonst zufällig gleich hoch (die
  // Auflagen der geparkten Autos seit dem 23.12.2026, in Wahrheit drei bis neun Millimeter vor dem Blech).
  const vonEbene = (t, e) => Math.max(...t.p.map((v) => Math.abs(e.n.dot(v) - e.d)));
  const huelle = (t) => {
    const mn = [Infinity, Infinity, Infinity];
    const mx = [-Infinity, -Infinity, -Infinity];
    for (const v of t.p) {
      mn[0] = Math.min(mn[0], v.x);
      mn[1] = Math.min(mn[1], v.y);
      mn[2] = Math.min(mn[2], v.z);
      mx[0] = Math.max(mx[0], v.x);
      mx[1] = Math.max(mx[1], v.y);
      mx[2] = Math.max(mx[2], v.z);
    }
    return [mn, mx];
  };
  const eimer = new Map();
  for (const t of tris) {
    const e = eben(t);
    if (!e) continue;
    t.e = e;
    const key = [Math.round(e.n.x * 200), Math.round(e.n.y * 200), Math.round(e.n.z * 200), Math.round(e.d * 500)].join(',');
    if (!eimer.has(key)) eimer.set(key, []);
    eimer.get(key).push(t);
  }
  const paare = new Map();
  for (const list of eimer.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const farbe = Math.abs(a.col[0] - b.col[0]) + Math.abs(a.col[1] - b.col[1]) + Math.abs(a.col[2] - b.col[2]) > 0.02;
        if ((a.wagen && b.wagen) || (a.src === b.src && !farbe) || Math.min(vonEbene(a, b.e), vonEbene(b, a.e)) > 0.001) continue;
        const [an, ax] = a.h ?? (a.h = huelle(a));
        const [bn, bx] = b.h ?? (b.h = huelle(b));
        if (an[0] > bx[0] + 1e-4 || bn[0] > ax[0] + 1e-4 || an[1] > bx[1] + 1e-4 || bn[1] > ax[1] + 1e-4 || an[2] > bx[2] + 1e-4 || bn[2] > ax[2] + 1e-4) continue;
        const f = deckung(a, b, a.e.n);
        if (f < 1e-4) continue;
        const k = `n (${a.e.n.x.toFixed(2)}, ${a.e.n.y.toFixed(2)}, ${a.e.n.z.toFixed(2)}) bei ${a.p[0].x.toFixed(2)}, ${a.p[0].y.toFixed(2)}, ${a.p[0].z.toFixed(2)}`;
        paare.set(k, (paare.get(k) ?? 0) + f);
      }
    }
  }
  return [...paare.entries()].sort((p, q) => q[1] - p[1]);
}

const gebaut = {};
for (const [art, label] of [['faehre', 'Fähre'], ['flug', 'Luftfracht'], ['zug', 'Autozug'], ['tunnel', 'Eurotunnel']]) {
  const halves = [];
  for (const arrival of [false, true]) {
    const where = `${label} (${arrival ? 'Ankunft' : 'Abfahrt'})`;
    const len = arrival ? J.termOut : J.term;
    const plan = city.planTerminal({ art, label, to: 'Prüfstadt', arrival, len, seed: 7 });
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
    halves.push({ plan, group, len, arrival, where });
  }
  if (halves.length < 2) {
    for (const h of halves) city.release(h.group);
    continue;
  }
  const [ab, an] = halves;
  // die Ankunft beginnt, wo die Abfahrt endet (derselbe Rahmen, wie trip.js die Abschnitte legt)
  an.group.position.z = -ab.len;
  const tris = [];
  dreiecke(ab.group, 'ab', tris);
  dreiecke(an.group, 'an', tris);
  strasse(tris, ab.len + an.len);

  // a) gleich hohe Flächen
  const paare = koplanar(tris);
  ok(!paare.length, `${label}: ${paare.length} Stellen mit gleich hohen, überlappenden Flächen (Z-Fighting), etwa ${paare.slice(0, 3).map(([k, f]) => `${k}: ${f.toFixed(3)} m²`).join('; ')}`);

  // a2) die Naht: was die Abfahrt am Übergang zeigt (Schiff, Halle, Dach, Portal, Gleis, Zug), setzt die Ankunft mit
  // demselben Querschnitt fort; ein Teil, das zu kurz ist oder zu spät beginnt, ließe eine Lücke oder eine Stufe
  const zNaht = -ab.len;
  const naht = (half) => {
    const pts = [];
    for (const t of tris) {
      if (t.road || t.ground || t.sea || !t.src.startsWith(half)) continue;
      for (const v of t.p) if (Math.abs(v.z - zNaht) < 0.02) pts.push([v.x, v.y]);
    }
    return pts;
  };
  const nahtAb = naht('ab');
  const nahtAn = naht('an');
  const fehlt = (A, B) => A.filter(([x, y]) => !B.some(([u, v]) => Math.abs(u - x) < 0.01 && Math.abs(v - y) < 0.01));
  const nurAb = fehlt(nahtAb, nahtAn);
  const nurAn = fehlt(nahtAn, nahtAb);
  ok(nahtAb.length > 0 && nahtAn.length > 0 && !nurAb.length && !nurAn.length, `${label}: am Übergang passen die Hälften nicht aufeinander (${nahtAb.length} Ecken der Abfahrt, ${nahtAn.length} der Ankunft; nur drüben fehlen ${nurAb.length}, nur hüben ${nurAn.length}, etwa ${[...nurAb, ...nurAn].slice(0, 3).map(([x, y]) => `(${x.toFixed(2)}, ${y.toFixed(2)})`).join(' ')})`);

  // b) Lichtraum über der Fahrbahn: von 0,3 bis 5 m Höhe nichts, das über die Fahrbahn ragt
  const im = [];
  for (const t of tris) {
    if (t.road || t.ground) continue;
    const ys = t.p.map((v) => v.y);
    const xs = t.p.map((v) => v.x);
    if (Math.min(...xs) >= STREET.curbR - 0.05 || Math.max(...xs) <= STREET.curbL + 0.05) continue;
    if (Math.max(...ys) <= 0.3 || Math.min(...ys) >= 5.0) continue;
    // (das Dreieck reicht in den Kasten: über der Fahrbahn und zwischen 0,3 und 5 m – genauer, als die Hülle sagt,
    // prüft ein Schnitt mit der Mitte der Fahrbahn nicht; die Teile hier sind Kästen und Platten)
    im.push(`${t.src.split('/')[0]} bei z ${t.p[0].z.toFixed(1)}, y ${Math.min(...ys).toFixed(2)} … ${Math.max(...ys).toFixed(2)}`);
  }
  ok(!im.length, `${label}: ${im.length} Dreiecke im Lichtraum über der Fahrbahn (0,3 … 5 m), etwa ${im.slice(0, 3).join('; ')}`);

  // c) Hafenbecken
  if (art === 'faehre') {
    const W = TERM.sea;
    ok(W.y < -1 && W.wall < W.y - 1 && TERM.apron.y > 0 && TERM.apron.y < STREET.top, `${label}: Höhen falsch (Wasser ${W.y}, Grund der Mauer ${W.wall}, Vorfeld ${TERM.apron.y})`);
    for (const h of halves) {
      const t = h.plan.terminal;
      const zq = -t.quay + h.group.position.z;
      // Wasser: alles auf W.y, zwischen Kai und Übergang, über die ganze Breite
      const wasser = tris.filter((q) => q.sea && q.src.startsWith(h.arrival ? 'an' : 'ab'));
      const wy = wasser.flatMap((q) => q.p.map((v) => v.y));
      const wz = wasser.flatMap((q) => q.p.map((v) => v.z));
      const wx = wasser.flatMap((q) => q.p.map((v) => v.x));
      const zU = h.group.position.z - (h.arrival ? 0 : h.len); // Übergang
      ok(wasser.length && wy.every((y) => Math.abs(y - W.y) < 1e-4), `${h.where}: Wasser nicht auf ${W.y} m`);
      ok(Math.abs(Math.max(...wz) - Math.min(...wz) - Math.abs(zq - zU) - W.over) < 0.01 && Math.min(...wx) <= TERM.cx - W.reach + 0.01 && Math.max(...wx) >= TERM.cx + W.reach - 0.01, `${h.where}: Wasser reicht nicht vom Kai zum Übergang über die ganze Breite (z ${Math.min(...wz).toFixed(2)} … ${Math.max(...wz).toFixed(2)}, Kai ${zq}, Übergang ${zU})`);
      // Kaimauer: senkrecht am Kai, vom Grund bis über die Kante, über die ganze Breite außer unter dem Schiff
      let mauer = 0;
      for (const q of tris) {
        if (!q.ground || q.sea || !q.src.startsWith(h.arrival ? 'an' : 'ab')) continue;
        if (!q.p.every((v) => Math.abs(v.z - zq) < 1e-3)) continue;
        const ys = q.p.map((v) => v.y);
        if (Math.min(...ys) > W.wall + 1e-3) continue;
        const e = new THREE.Vector3().subVectors(q.p[1], q.p[0]).cross(new THREE.Vector3().subVectors(q.p[2], q.p[0]));
        mauer += e.length() / 2;
      }
      const soll = (2 * W.reach - 2 * TERM.ship.beam) * (0.07 - W.wall);
      ok(Math.abs(mauer - soll) < 0.01 * soll, `${h.where}: Kaimauer ${mauer.toFixed(0)} m² statt ${soll.toFixed(0)} m²`);
      // Vorfeld: zwischen Wiese und Gehweg
      const vorfeld = tris.filter((q) => q.ground && !q.sea && q.p.every((v) => Math.abs(v.y - TERM.apron.y) < 1e-4));
      ok(vorfeld.length > 10, `${h.where}: kein Vorfeld auf ${TERM.apron.y} m`);
    }
    // das Loch im Boden je Hälfte (towns.js seaHole), Wagen 100 m vor der Abfahrt: deckt das Wasser, und beide Löcher
    // stoßen am Übergang aneinander
    const fake = { holes: [] };
    const holes = [];
    for (const h of halves) {
      const d0 = 100 + (h.arrival ? ab.len : 0);
      const g = { matrix: new THREE.Matrix4().makeTranslation(0, 0, -d0) };
      const it = { plan: h.plan, sec: { kind: 'term' } };
      Towns.prototype.seaHole.call(fake, it, g, d0);
      const hole = fake.holes.at(-1);
      // Rechteck des Lochs längs der Straße (tz = −1: Fahrtrichtung)
      const z0 = hole.z + hole.tz * hole.r0;
      const z1 = hole.z + hole.tz * hole.r1;
      holes.push({ h, hole, zMax: Math.max(z0, z1) + 100, zMin: Math.min(z0, z1) + 100, it });
      const wz = tris.filter((q) => q.sea && q.src.startsWith(h.arrival ? 'an' : 'ab')).flatMap((q) => q.p.map((v) => v.z));
      ok(Math.abs(hole.tx) < 1e-9 && hole.half >= TERM.sea.reach - 0.01 && Math.max(...wz) <= Math.max(z0, z1) + 100 + 1e-6 && Math.min(...wz) >= Math.min(z0, z1) + 100 - 1e-6 && hole.drop === -TERM.sea.y, `${h.where}: das Loch im Boden (z ${(Math.min(z0, z1) + 100).toFixed(2)} … ${(Math.max(z0, z1) + 100).toFixed(2)}, halb ${hole.half}) deckt das Wasser (z ${Math.min(...wz).toFixed(2)} … ${Math.max(...wz).toFixed(2)}) nicht`);
    }
    ok(holes.length === 2 && holes[0].zMin < holes[1].zMax - 0.5, `${label}: die Löcher der beiden Hälften stoßen am Übergang nicht aneinander`);
    // Wellen: v = 0 am Übergang in beiden Hälften
    const vAm = (h) => {
      const sea = h.group.sea.children[0];
      const pos = sea.geometry.attributes.position;
      const uv = sea.geometry.attributes.uv;
      const zU = h.arrival ? 0 : -h.len;
      const vs = [];
      for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getZ(i) - zU) < 0.6) vs.push(uv.getY(i) + (pos.getZ(i) - zU));
      return vs;
    };
    const va = vAm(ab);
    const vn = vAm(an);
    ok(va.length && vn.length && [...va, ...vn].every((v) => Math.abs(v) < 1e-3), `${label}: die Wellen springen am Übergang (v ${va.slice(0, 2).map((v) => v.toFixed(2))} gegen ${vn.slice(0, 2).map((v) => v.toFixed(2))})`);
    // d) Wasser nur mit Loch
    const T = { items: new Map() };
    const mk = (wet, holed) => {
      const grp = { sea: { visible: true } };
      T.items.set(T.items.size, { group: grp, wet, holed });
      return grp;
    };
    const g11 = mk(true, true);
    const g10 = mk(true, false);
    const g01 = mk(false, true);
    Towns.prototype.showHoled.call(T);
    ok(g11.sea.visible && !g10.sea.visible && !g01.sea.visible, `${label}: Wasser ohne Loch sichtbar oder mit Loch unsichtbar`);
  }
  for (const h of halves) city.release(h.group);
}
// e) Was dort steht und fährt: der Lkw in den Wartespuren und die Autos auf dem Autozug sind dieselben Fahrzeuge wie im
// Verkehr (bis zum 23.12.2026 zwei Kästen mit Rädern und ein Quader mit Dach; gezeichnet in kit/standwagen.js). Der Lkw ist
// samt seiner Plane rundum zu. Auf dem Zug steht jedes Auto mit den Rädern auf seinem Deck, zwischen den Pfosten, unter
// Zwischendeck oder Dach, und Stoßstange an Stoßstange bleibt Luft. Und beides bleibt im Budget.
{
  const { blick, flaechen } = await import('./lib/ebenen.mjs');
  const { dieWagen, massVon, wagenFlaechen } = await import('./lib/stehwagen.mjs');
  // [Baustein nah, fern; seine Wagen in der mittleren Form, in der Fernform, ihre Hülle im Schatten]
  const BUDGET = { lkw_stehend: [city.rest, [150, 40, 2600, 1100, 900]], autozug_wagen: [city.terminal, [600, 300, 14500, 4600, 2600]] };
  for (const [name, [kit, max]] of Object.entries(BUDGET)) {
    const i = kit.info(name);
    const zahlen = [...[false, true].map((f) => flaechen(kit.geo(name, f)).length), ...['mitte', 'fern', 'huelle'].map((f) => dieWagen(i, f).length)];
    ok(zahlen.every((n, k) => n <= max[k]), `${name}: ${zahlen.join(' / ')} Dreiecke (nah, fern, Wagen mittel, fern, im Schatten; Budget ${max.join(' / ')})`);
  }
  for (const form of ['nah', 'mitte', 'fern']) {
    const T = [...flaechen(city.rest.geo('lkw_stehend', form === 'fern')), ...dieWagen(city.rest.info('lkw_stehend'), form)];
    for (const grad of [20, 70, 110, 160, 200, 250, 290, 340]) {
      const w = (grad * Math.PI) / 180;
      const b = blick(T, [Math.sin(w) * 16, 2.4, Math.cos(w) * 16], [0, 1.8, 0], 70, 320);
      // (fern fehlt der Sonnenblende über der Frontscheibe die Rückseite: ein Bildpunkt)
      ok(b.kern <= (form === 'fern' ? 40 : 0), `lkw_stehend ${form}: aus ${grad}° sieht man durch das Blech (${b.kern.toFixed(0)} Bildpunkte bei ${b.wokern})`);
    }
  }
  const kasten = (T) => [0, 1, 2].map((k) => T.reduce(([a, b], t) => [Math.min(a, ...t.p.map((q) => q[k])), Math.max(b, ...t.p.map((q) => q[k]))], [Infinity, -Infinity]));
  const zug = flaechen(city.terminal.geo('autozug_wagen', false));
  // Böden, auf denen etwas stehen kann, und Decken darüber: waagerechte Flächen über der Mitte des Wagens
  const eben = (n) => [...new Set(zug.filter((t) => t.n[1] * n > 0.99 && Math.min(...t.p.map((q) => q[0])) < 0 && Math.max(...t.p.map((q) => q[0])) > 0).map((t) => +t.p[0][1].toFixed(3)))].sort((a, b) => a - b);
  const [boeden, decken] = [eben(1), eben(-1)];
  // Pfosten: zwischen ihnen hindurch
  const innen = Math.min(...zug.filter((t) => Math.abs(t.n[0]) > 0.99 && t.p.every((q) => q[1] > boeden[0] - 0.01) && Math.max(...t.p.map((q) => q[1])) > boeden[0] + 1).map((t) => Math.abs(t.p[0][0])));
  const autos = city.terminal.info('autozug_wagen').wagen;
  ok(autos.length === 9 && new Set(autos.map((w) => w.typ)).size >= 5 && new Set(autos.map((w) => w.farbe)).size === 9, `Autozug: ${autos.length} Autos, ${new Set(autos.map((w) => w.typ)).size} Typen, ${new Set(autos.map((w) => w.farbe)).size} Farben`);
  for (const w of autos) {
    const [x, y, z] = kasten(wagenFlaechen(w.typ, 'nah'));
    const decke = decken.find((d) => d > w.y + 0.5);
    ok(boeden.some((h) => Math.abs(h - w.y - y[0]) < 0.005) && w.y + y[1] < decke - 0.3 && Math.max(-x[0], x[1]) < innen - 0.1 && Math.abs(w.z) + z[1] < 13, `Autozug: ${w.typ} bei ${w.z} steht nicht frei auf seinem Deck (Räder ${(w.y + y[0]).toFixed(3)}, Böden ${boeden.join(', ')}; Dach ${(w.y + y[1]).toFixed(2)} unter ${decke}; halbe Breite ${x[1].toFixed(2)} zwischen Pfosten ${innen.toFixed(2)})`);
    for (const v of autos) if (v.y === w.y && v.z > w.z) ok(v.z - w.z > (massVon(v.typ).L + massVon(w.typ).L) / 2 + 0.3, `Autozug: ${w.typ} und ${v.typ} stehen ineinander (${(v.z - w.z).toFixed(2)} m)`);
  }
}
// f) Sichtbarkeit: Terminals nur auf dem Weg des Wagens, Orte auch auf anderen Wegen
{
  const cur = { id: 'eigen' };
  const fremd = { id: 'fremd' };
  const term = (path, hidden = false) => ({ sec: { kind: 'term' }, path, hidden });
  const ort = (path) => ({ sec: { kind: 'stadt' }, path, hidden: false });
  ok(townVisible(term(cur), true, cur) && !townVisible(term(fremd), true, cur) && !townVisible(term(cur), false, cur) && !townVisible(term(cur, true), true, cur), 'Sichtbarkeit eines Terminals: nur auf dem Weg des Wagens, im gestellten Rahmen, nicht verborgen');
  ok(townVisible(ort(fremd), true, cur) && townVisible(ort(cur), true, cur), 'Sichtbarkeit eines Orts auf einem anderen Weg');
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) {
  for (const [k, n] of seen) if (n > 1) console.error(`  (${n}-mal) ${k}`);
  process.exit(1);
}
console.log(`Terminals: ${zahl.ueberfahrten} Überfahrten in beiden Richtungen (${JSON.stringify(zahl.arten)}), ${zahl.plaene} Pläne mit ${zahl.teile} Teilen; gebaut (Dreiecke): ${JSON.stringify(gebaut)} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);

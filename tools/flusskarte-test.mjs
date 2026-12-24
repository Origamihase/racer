// Prüft die Flüsse auf der großen Karte und im Navi (src/map/waterdraw.js über mapview.js), ohne Grafik:
//   node tools/flusskarte-test.mjs
// Bei jedem Maßstab, vom ganzen Europa bis zur Navi-Nahansicht:
// 1. Der verdrängte Fluss kreuzt dieselben gezeichneten Straßen gleich oft wie der Fluss aus water.js –
//    die Brücken der Welt (crossings.js) bleiben, wo die Karte sie zeigt, und keine kommt dazu.
// 2. Kein Stück eines sichtbaren Flusses liegt unter einer Straße versteckt – außer an einer Kreuzung (Brücke) oder
//    dort, wo die Karte ihn über der Straße zeichnet (zwischen zwei Uferstraßen). Gezählt wird, wie viele km vorher
//    versteckt waren und wie viele jetzt.
// 3. Kein Punkt rückt weiter als nötig: höchstens so weit, wie der breiteste Strich samt Fluss und Luft verlangt.
// 4. Die Karte rechnet nur die Stücke, die ein Bild braucht (displacedChunk): Sie stimmen mit dem ganzen Fluss überein.
// 5. Kein Fluss läuft mehr als eine Mündung weit (2 km) auf der Linie eines Flusses anderen Namens (Lückenschlüsse).
// 6. Auch bei kleinem Maßstab (Reserve des Navis vor einer langen Überfahrt, die ganz hinausgezoomte Karte) kommt die
//    Verdrängung jedes Flusses ohne Ausnahme zu Ende und hält 1.
// 7. Wirft etwas mitten im Zeichnen der Karte, bleibt keine Leinwand mit offenem save() und Clip zurück.
globalThis.document = undefined;
const { RIVER_DRAW, RIVER_NAVI, bucketOf, kmPerUnit } = await import('../src/map/mapview.js');
const { waterData, WATER_CLASS, WATER_RANK, drawKey } = await import('../src/map/water.js');
const { DISPLACE } = await import('../src/map/waterdraw.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 30) console.log('FEHLER:', msg);
  }
};

function crosses(ax, ay, bx, by, cx, cy, dx, dy) {
  const rx = bx - ax;
  const ry = by - ay;
  const sx = dx - cx;
  const sy = dy - cy;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-18) return null;
  const qx = cx - ax;
  const qy = cy - ay;
  const t = (qx * sy - qy * sx) / den;
  const u = (qx * ry - qy * rx) / den;
  return t >= 0 && t < 1 && u >= 0 && u <= 1 ? t : null;
}

/** Strecken der gezeichneten Straßen in einem Gitter: [ax, ay, bx, by, Linie, Breite]. */
function roadGrid(roads, cell) {
  const map = new Map();
  roads.forEach((r, li) => {
    if (!r.w) return;
    const P = r.pts;
    for (let k = 0; k + 3 < P.length; k += 2) {
      const s = [P[k], P[k + 1], P[k + 2], P[k + 3], li, r.w];
      for (let i = Math.floor(Math.min(s[0], s[2]) / cell); i <= Math.floor(Math.max(s[0], s[2]) / cell); i++)
        for (let j = Math.floor(Math.min(s[1], s[3]) / cell); j <= Math.floor(Math.max(s[1], s[3]) / cell); j++) {
          const key = i * 100003 + j;
          if (!map.has(key)) map.set(key, []);
          map.get(key).push(s);
        }
    }
  });
  return {
    near(x0, y0, x1, y1) {
      const out = new Set();
      for (let i = Math.floor(Math.min(x0, x1) / cell); i <= Math.floor(Math.max(x0, x1) / cell); i++)
        for (let j = Math.floor(Math.min(y0, y1) / cell); j <= Math.floor(Math.max(y0, y1) / cell); j++)
          for (const s of map.get(i * 100003 + j) || []) out.add(s);
      return out;
    },
  };
}

/** Folge der gekreuzten Straßen (Linie) längs eines Linienzugs. */
function crossSeq(P, G) {
  const seq = [];
  for (let i = 0; i + 3 < P.length; i += 2) {
    const hits = [];
    for (const s of G.near(P[i], P[i + 1], P[i + 2], P[i + 3])) {
      const t = crosses(P[i], P[i + 1], P[i + 2], P[i + 3], s[0], s[1], s[2], s[3]);
      if (t !== null) hits.push([t, s[4]]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    for (const h of hits) seq.push(h[1]);
  }
  // gezählt je Straße: An einem Knoten kreuzt der Fluss zwei Straßen dicht hintereinander, dort darf die Reihenfolge
  // um Haaresbreite wechseln
  return seq.sort((a, b) => a - b);
}

const segDist = (x, y, s) => {
  const dx = s[2] - s[0];
  const dy = s[3] - s[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / l2)) : 0;
  return Math.hypot(x - s[0] - dx * t, y - s[1] - dy * t);
};

/**
 * km eines Flusses, die unter einer Straße liegen (Mitte jedes Stücks näher als halber Strich + halber Fluss), ohne
 * die Umgebung von Kreuzungen (along: so weit längs des Flusses um eine Kreuzung) und ohne Läufe über den Straßen.
 */
function hiddenKm(P, over, G, u, rp, alongPx) {
  // Stellen der Kreuzungen längs des Flusses
  const S = [0];
  for (let i = 2; i < P.length; i += 2) S.push(S[S.length - 1] + Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]));
  const cr = [];
  for (let i = 0; i + 3 < P.length; i += 2)
    for (const s of G.near(P[i], P[i + 1], P[i + 2], P[i + 3]))
      if (crosses(P[i], P[i + 1], P[i + 2], P[i + 3], s[0], s[1], s[2], s[3]) !== null) cr.push((S[i / 2] + S[i / 2 + 1]) / 2);
  let km = 0;
  for (let i = 0; i + 3 < P.length; i += 2) {
    if (over && over[i / 2] && over[i / 2 + 1]) continue;
    const mx = (P[i] + P[i + 2]) / 2;
    const my = (P[i + 1] + P[i + 3]) / 2;
    const sm = (S[i / 2] + S[i / 2 + 1]) / 2;
    if (cr.some((c) => Math.abs(c - sm) < alongPx * u)) continue;
    const r = 12 * u;
    let hid = false;
    for (const s of G.near(mx - r, my - r, mx + r, my + r)) if (segDist(mx, my, s) < (s[5] / 2 + rp / 2) * u * 0.9) hid = true;
    if (hid) km += (S[i / 2 + 1] - S[i / 2]) * kmPerUnit(my);
  }
  return km;
}

const W = waterData();
const report = [];
for (const css of [12, 30, 60, 120, 250, 500, 1000, 2500, 6000, 15000]) {
  const b = bucketOf(css);
  const X = RIVER_DRAW.displacerFor(css, b, true);
  const u = 1 / X.css;
  const G = roadGrid(X.roads, 0.05);
  let wMax = 0;
  for (const r of X.roads) wMax = Math.max(wMax, r.w);
  let before = 0;
  let after = 0;
  let worstMove = 0;
  let seqBad = 0;
  for (const r of W.rivers) {
    const y = r.pts[1];
    const k = X.kAt(y);
    if (k < WATER_RANK[r.rank].from) continue;
    const rp = Math.max(1, WATER_RANK[r.rank].px[0] * RIVER_NAVI); // Verdränger des Navis (kräftigere Flüsse)
    const res = X.D.run(r.pts, drawKey(r));
    // 1. dieselben Kreuzungen, je Straße gleich oft
    const a = crossSeq(r.pts, G).join(',');
    const z = crossSeq(res.pts, G).join(',');
    if (a !== z) seqBad++;
    ok(a === z, `Maßstab ${css}: ${r.name} (${r.i}) kreuzt andere Straßen: vorher [${a}] jetzt [${z}]`);
    // 2. versteckt vorher/nachher (Umgebung einer Kreuzung: drei Abstände weit)
    const along = 3 * (wMax / 2 + 6);
    before += hiddenKm(r.pts, null, G, u, rp, along);
    after += hiddenKm(res.pts, res.over, G, u, rp, along);
    // 3. nicht weiter als nötig: jeder alte Punkt liegt an seinem neuen Ort höchstens so weit weg, wie der breiteste
    //    Strich samt dem breitesten Fluss verlangt (der Fluss wird nah so breit wie in echt)
    const rpMax = Math.max(...WATER_RANK.map((C) => C.px[1] * RIVER_NAVI), ...WATER_CLASS.map((C) => C.km * k));
    const lim = (wMax / 2 + rpMax / 2 + 1.5) * u;
    for (let i = 0; i < r.pts.length / 2; i++) {
      const j = res.orig[i];
      const d = Math.hypot(res.pts[j * 2] - r.pts[i * 2], res.pts[j * 2 + 1] - r.pts[i * 2 + 1]);
      worstMove = Math.max(worstMove, d / u);
      ok(d <= lim, `Maßstab ${css}: ${r.name} Punkt ${i} rückt ${(d / u).toFixed(1)} px (erlaubt ${(lim / u).toFixed(1)})`);
    }
  }
  report.push(`Maßstab ${String(css).padStart(5)} px/Einheit: versteckt vorher ${before.toFixed(0).padStart(5)} km, jetzt ${after.toFixed(1).padStart(5)} km; weitester Ruck ${worstMove.toFixed(1)} px`);
  ok(after <= Math.max(5, before * 0.02), `Maßstab ${css}: noch ${after.toFixed(1)} km Fluss unter Straßen versteckt (vorher ${before.toFixed(0)})`);
  ok(seqBad === 0, `Maßstab ${css}: ${seqBad} Flüsse kreuzen andere Straßen`);
}

// 4. Stückweise wie im Bild = am Stück
{
  const chunks = RIVER_DRAW.riverChunks();
  for (const css of [60, 500, 6000]) {
    const X = RIVER_DRAW.displacerFor(css, bucketOf(css), true);
    const u = 1 / X.css;
    let worst = 0;
    for (const R of chunks) {
      if (R.chunks.length < 3) continue;
      const full = X.D.run(R.pts, R.key);
      R.chunks.forEach((ch, ci) => {
        const c = RIVER_DRAW.displacedChunk(X, R, ci);
        const s0 = full.orig[ch.i0];
        const s1 = full.orig[ch.i1];
        ok(c.pts.length === (s1 - s0 + 1) * 2, `Maßstab ${css}: Stück ${ci} von ${R.river} hat ${c.pts.length / 2} Punkte, am Stück ${s1 - s0 + 1}`);
        if (c.pts.length !== (s1 - s0 + 1) * 2) return;
        for (let i = 0; i < c.pts.length; i++) worst = Math.max(worst, Math.abs(c.pts[i] - full.pts[s0 * 2 + i]) / u);
      });
    }
    ok(worst < 0.5, `Maßstab ${css}: Stücke weichen bis ${worst.toFixed(2)} px vom ganzen Fluss ab`);
    report.push(`Stücke bei ${css}: größte Abweichung zum ganzen Fluss ${worst.toFixed(3)} px`);
  }
}

// 5. Kein Fluss liegt auf einem anderen: Ein Lückenschluss in tools/map/quelle/osm-fluesse.py ließ früher einen Fluss
//    weit auf der Linie eines anderen laufen (der Lignon 34 km auf der Loire, der Foron 25 km auf der Arve). Jeder
//    Fluss darf höchstens FREMD.km am Stück näher als FREMD.near km an einem Fluss anderen Namens liegen – so viel
//    braucht eine Mündung, die lang neben dem anderen herläuft (die Ilm bei Vohburg, die Erla bei Enns gut 1,5 km; der
//    Auszug schneidet ab 1 km, die Karte vereinfacht danach auf 0,12 km genau).
{
  const FREMD = { km: 2, near: 0.1, step: 0.05 };
  const cell = 0.02; // Karteneinheiten (≈ 1,4 km in Deutschland)
  const grid = new Map();
  W.rivers.forEach((r, ri) => {
    const P = r.pts;
    // jede Strecke auch in die Nachbarzellen, die näher als FREMD.near an ihr liegen (gefragt wird nur die eigene Zelle)
    for (let k = 0; k + 3 < P.length; k += 2) {
      const m = FREMD.near / kmPerUnit(P[k + 1]);
      for (let i = Math.floor((Math.min(P[k], P[k + 2]) - m) / cell); i <= Math.floor((Math.max(P[k], P[k + 2]) + m) / cell); i++)
        for (let j = Math.floor((Math.min(P[k + 1], P[k + 3]) - m) / cell); j <= Math.floor((Math.max(P[k + 1], P[k + 3]) + m) / cell); j++) {
          const key = i * 100003 + j;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push([P[k], P[k + 1], P[k + 2], P[k + 3], ri]);
        }
    }
  });
  const segD = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  };
  const worst = [];
  for (const r of W.rivers) {
    const P = r.pts;
    let run = 0;
    let best = 0;
    for (let k = 0; k + 3 < P.length; k += 2) {
      const ku = kmPerUnit(P[k + 1]);
      const L = Math.hypot(P[k + 2] - P[k], P[k + 3] - P[k + 1]) * ku;
      const n = Math.max(1, Math.ceil(L / FREMD.step));
      for (let t = 0; t < n; t++) {
        const x = P[k] + ((P[k + 2] - P[k]) * (t + 0.5)) / n;
        const y = P[k + 1] + ((P[k + 3] - P[k + 1]) * (t + 0.5)) / n;
        let on = false;
        for (const s of grid.get(Math.floor(x / cell) * 100003 + Math.floor(y / cell)) || [])
          if (W.rivers[s[4]].name !== r.name && segD(x, y, s[0], s[1], s[2], s[3]) * ku < FREMD.near) {
            on = true;
            break;
          }
        run = on ? run + L / n : 0;
        best = Math.max(best, run);
      }
    }
    if (best > 0.5) worst.push([best, r.name, r.i]);
    ok(best <= FREMD.km, `${r.name} (${r.i}) liegt ${best.toFixed(1)} km am Stück auf einem Fluss anderen Namens`);
  }
  worst.sort((a, b) => b[0] - a[0]);
  report.push(`Auf anderen Flüssen (km am Stück): ${worst.slice(0, 8).map(([km, n]) => `${n} ${km.toFixed(1)}`).join(', ') || 'keiner über 0,5 km'}`);
}

// 6. Kleine Maßstäbe (Audit 8, Befund C1, 16.12.2026): Vor einer langen Überfahrt hält das Navi eine Reserve bis hinab zu
//    0,03 Bildpunkten je km bereit (reserveK: hopK · 0,6), je nach Breite gut 0,5 bis 2 Bildpunkte je Einheit, oft mit
//    einer anderen Stufe der Ortspunkte als bucketOf (tiltJob macht zu große Ausschnitte gröber); die ganz hinausgezoomte
//    große Karte liegt bei gut 2,6. Dort warf die Verdrängung „Kreuzungen lassen sich nicht halten“ (die Rücknahme wanderte
//    je Runde nur einen Punkt rückwärts). Jetzt kommt sie bei jedem Maßstab zu Ende, spätestens eine Runde nach der ersten,
//    die ganz zurücknimmt, und hält die Kreuzungen (wie 1.): die Flüsse, die die Karte dort zeichnet, Stück für Stück wie
//    im Bild (displacedChunk: je ein Stück davor und danach), dazu alle Flüsse am Stück.
{
  const chunks = RIVER_DRAW.riverChunks();
  const maxRunden = DISPLACE.rounds + 1;
  // [Viertelstufe q des Maßstabs (2^(q/4) Bildpunkte je Einheit), Stufe der Ortspunkte gegen bucketOf, wie]
  const FAELLE = [
    [-4, 0, 'am Stück'], [-2, 3, 'am Stück'], [0, 0, 'Stücke'], [1, 1, 'Stücke'], [2, 3, 'Stücke'], [4, 0, 'Stücke'],
    [6, 2, 'Stücke'], [8, 0, 'alle'], [8, 3, 'Stücke'], [10, 0, 'alle'], [12, 2, 'alle'], [14, 0, 'alle'],
  ];
  for (const [q, db, wie] of FAELLE) {
    const css = 2 ** (q / 4) * 1.0001; // (knapp darüber: displacerFor rundet auf die Viertelstufe ab)
    const b = bucketOf(css) + db;
    const X = RIVER_DRAW.displacerFor(css, b, true);
    const G = roadGrid(X.roads, 0.05);
    // gezeichnet wird ein Fluss ab dem Maßstab seines Rangs (wie oben)
    const drawn = (r) => X.kAt(r.pts[1]) >= WATER_RANK[r.rank].from;
    const name = `Maßstab ${css.toFixed(2)} (Stufe ${b})`;
    const st = { n: 0, worst: 0, wirft: [], lang: [], kreuzt: [] };
    const check = (what, P, key) => {
      let res;
      try {
        res = X.D.run(P, key);
      } catch (e) {
        st.wirft.push(`${what}: ${e.message}`);
        return;
      }
      st.n++;
      if (res.runden <= maxRunden) st.worst = Math.max(st.worst, res.runden);
      else st.lang.push(`${what} (${res.runden})`);
      const a = crossSeq(P, G).join(',');
      const z = crossSeq(res.pts, G).join(',');
      if (a !== z) st.kreuzt.push(`${what}: vorher [${a}] jetzt [${z}]`);
    };
    if (wie === 'alle') {
      for (const r of W.rivers) check(`${r.name} (${r.i})`, r.pts, drawKey(r));
    } else {
      for (const R of chunks) {
        const r = W.rivers[R.river];
        if (!drawn(r)) continue;
        if (wie === 'am Stück') {
          check(`${r.name} (${r.i})`, R.pts, R.key);
          continue;
        }
        const C = R.chunks;
        for (let ci = 0; ci < C.length; ci++) {
          const a = C[Math.max(0, ci - 1)].i0;
          const z = C[Math.min(C.length - 1, ci + 1)].i1;
          check(`${r.name} (${r.i}) Stück ${ci}`, R.pts.subarray(a * 2, z * 2 + 2), R.key);
        }
      }
    }
    ok(!st.wirft.length, `${name}: ${st.wirft.length} Rechnungen werfen, etwa ${st.wirft.slice(0, 3).join('; ')}`);
    ok(!st.lang.length, `${name}: ${st.lang.length} Rechnungen brauchen mehr als ${maxRunden} Runden, etwa ${st.lang.slice(0, 3).join(', ')}`);
    ok(!st.kreuzt.length, `${name}: ${st.kreuzt.length} Flüsse kreuzen andere Straßen, etwa ${st.kreuzt.slice(0, 2).join('; ')}`);
    report.push(`${name}, ${wie}: ${st.n} Rechnungen ohne Ausnahme, höchstens ${st.worst} Runden`);
  }
}

// 7. Ein Wurf mitten im Zeichnen der Karte (Audit 8, Befund C1, 16.12.2026: die Verdrängung warf aus renderStatic heraus,
//    nach zwei save() mit Clip) lässt keine Leinwand mit offenem save(), Verschiebung oder Clip zurück. Die Leinwände der
//    Ausschnitte (drawTilted) zeichnen ein Stück nach dem anderen, die große Karte (drawTiles) und der Mittelbildschirm
//    mit dem Navi jedes Bild wieder: Ein Rest bliebe bis zum Neuladen. Geprüft mit Leinwänden und Pfaden, die save() und
//    restore() zählen und beim n-ten Aufruf werfen – an vielen Stellen verteilt über das ganze Zeichnen (Land, Flüsse,
//    Straßen, Orte, Namen; im Mittelbildschirm auch das Navi selbst). Eine neue Breite setzt eine Leinwand ganz zurück,
//    wie im Browser.
{
  const { MapPainter, View } = await import('../src/map/mapview.js');
  const { Trip, J } = await import('../src/game/trip.js');
  const { NavModel } = await import('../src/map/navroute.js');
  const { Warp } = await import('../src/map/warp.js');
  const { findPlace } = await import('../src/map/graph.js');
  const { CenterScreen } = await import('../src/cockpit/screen.js');
  const keep = { O: globalThis.OffscreenCanvas, P: globalThis.Path2D, doc: globalThis.document, warp: Warp.create };
  let calls = 0;
  let trap = 0; // der so vielte Aufruf (Leinwände und Pfade zusammen) wirft; 0: keiner
  const tick = () => {
    if (++calls === trap) throw new Error('Probe: Wurf beim Zeichnen');
  };
  const canvases = [];
  class Leinwand {
    constructor(w, h) {
      this.w = w;
      this.height = h;
      const t = { canvas: this, depth: 0 };
      this.ctx = new Proxy(t, {
        get: (o, k) => {
          if (k in o) return o[k];
          if (k === 'save') return () => (tick(), o.depth++);
          if (k === 'restore') return () => (tick(), o.depth > 0 && o.depth--);
          if (k === 'measureText') return (x) => ({ width: String(x).length * 7 });
          if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => (tick(), { addColorStop() {} });
          return tick;
        },
        set: (o, k, v) => ((o[k] = v), true),
      });
      canvases.push(this);
    }
    get width() {
      return this.w;
    }
    set width(v) {
      this.w = v;
      this.ctx.depth = 0; // (eine neue Breite setzt Bild und Zustand der Leinwand zurück)
    }
    getContext() {
      return this.ctx;
    }
  }
  globalThis.OffscreenCanvas = Leinwand;
  globalThis.Path2D = class {};
  for (const k of ['moveTo', 'lineTo', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'addPath']) globalThis.Path2D.prototype[k] = tick;
  Warp.create = () => ({ ready: true, resize() {}, stueck() {}, fertig() {}, draw: () => ({ width: 1, height: 1 }) });
  globalThis.document = { createElement: () => new Leinwand(300, 150) };
  const offen = () => canvases.filter((c) => c.ctx.depth !== 0).length;
  // zeichnet einmal ohne Wurf (zählt die Aufrufe), dann mit einem Wurf an n Stellen; jedes Mal muss die Ausnahme
  // herauskommen und danach jede Leinwand ohne offenes save() sein
  const probe = (name, make, n = 24) => {
    trap = 0;
    calls = 0;
    canvases.length = 0;
    make()();
    const all = calls;
    ok(all > 50 && !offen(), `${name}: ohne Wurf ${all} Aufrufe, ${offen()} Leinwände mit offenem save()`);
    const bad = [];
    for (let i = 1; i <= n; i++) {
      canvases.length = 0;
      const draw = make();
      calls = 0;
      trap = Math.max(1, Math.round((all * i) / (n + 1)));
      let thrown = false;
      try {
        draw();
      } catch (e) {
        thrown = /Probe/.test(e.message);
      }
      if (!thrown || offen()) bad.push(`Wurf beim ${trap}. Aufruf: ${thrown ? `${offen()} Leinwände mit offenem save()` : 'Ausnahme verschluckt'}`);
    }
    trap = 0;
    ok(!bad.length, `${name}: ${bad.length} von ${n} Würfen lassen eine Leinwand offen, etwa ${bad.slice(0, 3).join('; ')}`);
    report.push(`Wurf beim Zeichnen, ${name}: ${n} Stellen von ${all} Aufrufen, ${bad.length ? `${bad.length}-mal eine Leinwand offen` : 'keine Leinwand bleibt offen'}`);
  };
  // ein Stück eines Ausschnitts (mitten in einer größeren Leinwand, also mit Clip), um Donau und Inn bei Passau
  probe('renderStatic', () => {
    const P = new MapPainter({ theme: 'light', look: 'navi' });
    const c = new Leinwand(512, 512);
    return () => P.renderStatic(c.getContext('2d'), 13, -55.8, 120, 256, 256, 1, bucketOf(120), 128, 64);
  });
  // große Karte: Kacheln in ihre eigenen Leinwände, darüber gelegt auf die Leinwand der Karte
  probe('drawTiles', () => {
    const P = new MapPainter({ theme: 'light', look: 'navi' });
    const c = new Leinwand(800, 600);
    const v = new View().set(13.5, -55.6, 260, 0, 800, 600);
    return () => P.drawTiles(c.getContext('2d'), v, 1, Infinity);
  });
  // Mittelbildschirm mit Navi (schräg, die Ausschnitte über WebGL als Attrappe): Fahrt nach Hamburg, erstes Bild. Das Feld
  // des Wagens, Statusleiste und Dock zeichnet der Bildschirm aus dem ganzen Zustand des Spiels; die bleiben hier weg.
  probe('Mittelbildschirm', () => {
    let seed = 3;
    const trip = new Trip({ rng: () => ((seed = (seed * 16807) % 2147483647) / 2147483647) });
    const nav = new NavModel(trip);
    trip.setTarget(findPlace('Hamburg'));
    trip.update(trip.s + 2, J.L0);
    nav.update(1 / 15);
    const scr = new CenterScreen();
    scr.drawCarPanel = scr.drawTopBar = scr.drawDock = () => {};
    const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
    return () => scr.update(1 / 15, st);
  }, 16);
  globalThis.OffscreenCanvas = keep.O;
  globalThis.Path2D = keep.P;
  globalThis.document = keep.doc;
  Warp.create = keep.warp;
}

console.log(report.join('\n'));
console.log(`${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

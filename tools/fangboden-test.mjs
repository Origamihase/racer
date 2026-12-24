// Prüfstand für den Fangboden unter den Falten enger Kurven (src/world/xxl/fangboden.js), ohne Grafik.
//   node tools/fangboden-test.mjs
// Auf künstlichen Verläufen (enge Übergangsbögen mit Gefälle, mit und ohne Fluss innen, eine S-Kurve, eine
// Autobahnkurve) wird die Welt vor der Biegung abgetastet und mit curvePoint (dem CPU-Zwilling des Shaders) gebogen.
// Geprüft wird mit fangFind und fangBake (den CPU-Zwillingen von cwFangFind, den Tafeln, dem Netz und cwFangSeen):
//   1. Der Fangboden liegt überall unter der Welt: Jedes Feld seines Netzes liegt unter jedem Punkt von Boden und
//      Wasser aller Reihen der Tabelle, der hineinfällt (auch einer zweiten Kurve, die zurück in sein Netz biegt).
//   2. Er zeigt, was dort liegt: Das oberste Urbild eines Punkts biegt sich wieder genau auf ihn zurück, und es ist
//      nass genau dann, wenn dort ein Loch im Boden ist.
//   3. Die Falte ist abgedeckt: Wo zwei Teile der Welt übereinander liegen (der Keil bei St. Goar), zeichnet er dort,
//      wo man ihn durch die Lücke sieht – von Kameras rings um die Stelle, nah und fern, hoch und flach.
//   4. Nur enge Kurven bekommen einen: an der Autobahnkurve (R 420) und auf gerader Strecke keiner.
//   5. Er zeichnet nicht, wo keine Falte ist: steil von oben auf Stellen fern jeder Falte verwirft cwFangSeen, und das
//      Feld des Netzes fällt schon vorher weg (cwFangKeep) – aber nie dort, wo cwFangSeen zeichnete.
//   6. Neu gerechnet wird nur, wenn nötig (Fangboden.update mit einer Attrappe der Grafikkarte, der Spieler fährt durch
//      die Kurve): sofort bei neuer Kurve und bei Löchern in ihren Reihen, sonst nur, wenn ihr Verlauf um mehr als
//      FANG.tol wandert, dann je Kurve höchstens alle FANG.every Bilder und je Bild für höchstens eine; nach einem
//      Zurücksetzen der Grafikkarte alle. Der Fangboden zieht beim Bauen keinen Zufall der Welt (Math.random).
// (Was die Grafikkarte daraus macht – Tafeln gegen diese Zwillinge, Pixel an der Falte – prüft tools/fangboden-probe.mjs
// im Browser.)
import * as THREE from 'three';
import { curveTable, curvePoint, curveAt, curveShrink, W, CURVE_N, CURVE_D0, CURVE_DS } from '../src/curve.js';
import { Fangboden, fangFind, fangBake, FANG } from '../src/world/xxl/fangboden.js';
import { Ground, HOLES } from '../src/world/xxl/ground.js';
import { stuetzFehler } from './lib/stuetzpunkte.mjs';

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};

/**
 * Tabelle aus einem Verlauf füllen: kOf(d) Krümmung (1/m, links positiv), yOf(d) Höhe der Straße; der Spieler steht
 * bei d = 0 und fährt in Richtung −z.
 */
function fill(kOf, yOf) {
  const th = new Float64Array(CURVE_N);
  const qx = new Float64Array(CURVE_N);
  const qz = new Float64Array(CURVE_N);
  const j0 = Math.round(-CURVE_D0 / CURVE_DS);
  const step = (j, dir) => {
    // vom Nachbarn aus, fein unterteilt (Mittelpunktregel)
    const a = j - dir;
    let t = th[a];
    let x = qx[a];
    let z = qz[a];
    const n = 30;
    const h = (dir * CURVE_DS) / n;
    for (let i = 0; i < n; i++) {
      const d = CURVE_D0 + a * CURVE_DS + (i + 0.5) * h;
      const tm = t + (kOf(d) * h) / 2;
      x += -Math.sin(tm) * h;
      z += -Math.cos(tm) * h;
      t += kOf(d) * h;
    }
    th[j] = t;
    qx[j] = x;
    qz[j] = z;
  };
  for (let j = j0 + 1; j < CURVE_N; j++) step(j, 1);
  for (let j = j0 - 1; j >= 0; j--) step(j, -1);
  for (let j = 0; j < CURVE_N; j++) {
    const d = CURVE_D0 + j * CURVE_DS;
    curveTable.set(j, qx[j], qz[j], th[j], yOf(d), kOf(d), 0, (yOf(d + 0.5) - yOf(d - 0.5)) / 1);
  }
}
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Übergangsbogen: Klothoide über c Meter, Kreis R, Klothoide; Anfang a, Drehung turn (rad), Vorzeichen sg. */
const bend = (a, R, turn, c, sg) => {
  const arc = R * turn - c;
  return (d) => {
    const u = d - a;
    const k = 1 / R;
    if (u < 0 || u > arc + 2 * c) return 0;
    if (u < c) return (sg * k * u) / c;
    if (u < c + arc) return sg * k;
    return (sg * k * (arc + 2 * c - u)) / c;
  };
};
const fall = (a, b, dy) => (d) => dy * smooth((d - a) / (b - a));

// ein Fluss innen: Band längs der Straße vor der Kurve, wie riverbands.js (Loch im Raum vor der Krümmung)
const river = (x, d0, d1, half, drop) => ({ x, z: -d0, tx: 0, tz: -1, half, r0: 0, r1: d1 - d0, skew: 0, it: { b: { drop } } });
const holeTest = (holes) => (x, z) => {
  for (const h of holes) {
    const rx = x - h.x;
    const rz = z - h.z;
    const across = -rx * h.tz + rz * h.tx;
    const along = rx * h.tx + rz * h.tz - h.skew * across;
    if (Math.abs(across) < h.half && along > h.r0 && along < h.r1) return true;
  }
  return false;
};

const CASES = [
  // wie St. Goar: R 110 rechts, 75°, fällt 8 m, der Rhein innen (Wasserspiegel 2,6 m unter der Straße)
  { name: 'Rhein R 110 fallend', k: bend(0, 110, 1.31, 60, -1), y: fall(-20, 220, -8.3), holes: [river(160, -400, 700, 104, 2.6)], drop: 2.6, bends: 1, fold: true },
  // wie am Hang: R 163 rechts, fällt 5 m, kein Wasser
  { name: 'Hang R 163 fallend', k: bend(0, 163, 1.1, 50, -1), y: fall(0, 180, -5.1), holes: [], bends: 1, fold: true },
  // links herum, steigend, Fluss innen (wie an der Mosel)
  { name: 'Mosel R 116 links steigend', k: bend(0, 116, 1.6, 60, 1), y: fall(-30, 260, 6.2), holes: [river(-150, -400, 900, 90, 3.0)], drop: 3, bends: 1 },
  // S-Kurve aus zwei engen Bögen
  { name: 'S-Kurve', k: (d) => bend(0, 120, 1.1, 40, -1)(d) + bend(230, 130, 1.2, 40, 1)(d), y: fall(0, 400, -9), holes: [], bends: 2 },
  // wie am Hang bei Cochem: nach dem Bogen fällt die Straße weiter und biegt in einem zweiten Bogen zurück, ihr Ende
  // liegt tiefer im Netz des ersten
  { name: 'Kehre fallend', k: (d) => bend(0, 163, 1.1, 50, -1)(d) + bend(420, 140, 1.6, 50, -1)(d), y: fall(0, 800, -18), holes: [], bends: 2 },
  { name: 'Autobahn R 420', k: bend(30, 420, 0.8, 80, -1), y: fall(0, 300, -3), holes: [], bends: 0 },
  { name: 'gerade', k: () => 0, y: () => 0, holes: [], bends: 0 },
];

// Kameras um einen Punkt einer Falte: (Abstand, Höhe darüber) – vom anderen Ufer (40 m, 6 m), schräg von oben wie die
// Drohne (120 m, 20 m), vom Bankett (25 m, 3 m), flach von weit innen (175 m, 8 m: die Ansicht am Hang bei Cochem)
const VIEWS = [
  [40, 6],
  [120, 20],
  [25, 3],
  [175, 8],
];
/** Wo trifft der Blick von cam durch den Punkt g (dahinter) das Netz des Fangbodens? → [x, y, z] oder null (daneben). */
function hitFloor(K, cam, g) {
  const L = Math.hypot(g[0] - cam[0], g[1] - cam[1], g[2] - cam[2]);
  const dx = (g[0] - cam[0]) / L;
  const dy = (g[1] - cam[1]) / L;
  const dz = (g[2] - cam[2]) / L;
  for (let t = 0; t < 1500; t += 0.5) {
    const p = [g[0] + dx * t, g[1] + dy * t, g[2] + dz * t];
    const h = K.height(p[0], p[2]);
    if (h === null) return null;
    if (p[1] <= h) return p;
  }
  return null;
}

const fb = Object.create(Fangboden.prototype);
fb.bends = [];
const v = { x: 0, y: 0, z: 0 };
const S0 = 50000; // Stand des Spielers (s)
for (const C of CASES) {
  fill(C.k, C.y);
  fb.holes = C.holes;
  fb.band = null;
  const bends = fb.find(S0).map((b) => ({ ...b }));
  ok(bends.length === C.bends, `${C.name}: ${bends.length} Fangböden statt ${C.bends}`);
  const wet = holeTest(C.holes);
  let n = 0;
  let worst = Infinity;
  let back = 0;
  let wrongWet = 0;
  let missing = 0;
  let folds = 0;
  let foldOn = 0;
  let views = 0;
  let viewsOn = 0;
  let tops = 0;
  let wrongTop = 0;
  let calm = 0;
  let calmOn = 0;
  let culled = 0;
  let calmKept = 0;
  for (const b of bends) {
    fb.frame(b, S0);
    // Wasserspiegel: der des Flusses dieses Falls (nicht aus dem Code, den es zu prüfen gilt)
    ok(b.drop === (C.drop || 0), `${C.name}: Wasserspiegel ${b.drop} m statt ${C.drop || 0} m`);
    const drop = C.drop || 0;
    const K = fangBake(b, wet);
    // je 2-m-Zelle der gebogenen Welt: alle Flächen, die hineinfallen (Höhe, nass, Lage längs vor der Biegung)
    const cells = new Map();
    // die Welt vor der Biegung abtasten: Boden und Wasser aller Reihen der Tabelle (auch die einer anderen Kurve, die
    // zurück in dieses Netz biegt), gebogen wie im Shader
    const dA = CURVE_D0;
    const dB = CURVE_D0 + (CURVE_N - 1) * CURVE_DS;
    const seen = new Map();
    let probe = 0;
    for (let d = dA; d <= dB; d += 3) {
      for (let x = -700; x <= 700; x += 3) {
        const w = wet(x, -d);
        v.x = x;
        v.y = w ? -drop : 0;
        v.z = -d;
        curvePoint(v);
        const c = curveAt(d);
        // was die Rückfaltung (curve.js FOLD) tief unter den Boden senkt, sieht man nicht
        if (v.y < (w ? -drop : 0) * curveShrink(x, c.k, c.xr) + c.y - 0.5) continue;
        // (nur aus den Reihen der Kurve, die fangFind durchsucht: am Anfang der Tabelle gibt es keine Reihe davor; und
        // nur was nicht schon ein wenig sinkt – die Rückfaltung kennt der Fangboden nicht, er liegt unter ihr)
        if (d > CURVE_D0 + (b.j0 + 1) * CURVE_DS && d < CURVE_D0 + (b.j1 - 1) * CURVE_DS && v.y > (w ? -drop : 0) * curveShrink(x, c.k, c.xr) + c.y - 0.02) {
          const ck = Math.floor(v.x / 3) + ',' + Math.floor(v.z / 3);
          const e = [v.x, v.z, v.y, w, d, x, curveShrink(x, c.k, c.xr)];
          const cl = cells.get(ck);
          if (cl) cl.push(e);
          else cells.set(ck, [e]);
        }
        // Höhe des Netzes dort (Dreiecke wie THREE.PlaneGeometry)
        const top = K.height(v.x, v.z);
        if (top === null) continue;
        n++;
        worst = Math.min(worst, v.y - top);
        ok(v.y - top > 0.3, `${C.name}: Fangboden ${(top - v.y).toFixed(2)} m über der Welt (vor der Biegung x ${x}, d ${d}, gebogen ${v.x.toFixed(1)}, ${v.z.toFixed(1)})`);
        // jede dritte Probe (d beginnt nicht immer auf ganzen Metern, darum gezählt)
        if (probe++ % 3 === 0) {
          // jeder Punkt der Welt hat in der Tafel ein Urbild
          const t = K.cell(v.x, v.z);
          if (!t || t.y > 1e4) missing++;
          // Falte: zwei Teile der Welt, die vor der Biegung längs der Straße weit auseinander lagen, auf derselben
          // Stelle (2-m-Zelle). Quer auseinander zählt nicht: innen staucht die Biegung eine Reihe (curve.js U0) zu
          // einem Strich, das ist eine Fläche ohne Lücke darunter. Ist hier eine Lücke, sieht man durch sie den
          // Fangboden schräg dahinter: Von jeder Kamera aus (VIEWS, acht Richtungen) muss er dort zeichnen, wo der
          // Blick durch diesen Punkt sein Netz trifft (fangTest), solange das im Netz liegt.
          const key = Math.round(v.x / 2) + ',' + Math.round(v.z / 2);
          const o = seen.get(key);
          if (o && Math.abs(o[1] + d) > 40) {
            folds++;
            let all = true;
            for (const [dist, h] of VIEWS) {
              for (let a = 0; a < 8; a++) {
                const cam = [v.x + dist * Math.cos((a * Math.PI) / 4), v.y + h, v.z + dist * Math.sin((a * Math.PI) / 4)];
                const f = hitFloor(K, cam, [v.x, v.y, v.z]);
                if (!f) continue;
                views++;
                if (K.seen(cam, f)) {
                  viewsOn++;
                  // (und sein Feld des Netzes fällt dort nicht weg)
                  if (!K.keep(cam, f)) culled++;
                } else all = false;
              }
            }
            if (all) foldOn++;
          } else if (!o) seen.set(key, [x, -d]);
        }
      }
    }
    // oberstes Urbild an Falten, unabhängig von fangFind: Liegt ein Punkt der gebogenen Welt um mehr als 0,5 m über
    // allen Punkten eines anderen Teils der Welt (vor der Biegung längs mehr als 40 m entfernt) im Umkreis von 2,2 m (die Proben liegen 3 m auseinander), muss
    // fangFind dort ihn als oberstes Urbild finden (Teil der Welt längs auf 20 m) und nass wie er (fern vom Rand des
    // Lochs)
    let every = 0;
    for (const list of cells.values()) {
      for (const p of list) {
        if (every++ % 5) continue;
        const [px, pz, py, pw, pd, px0, shrink] = p;
        // (nicht an der freien Kante einer gestauchten Fläche: dort liegen Meter vor der Biegung auf Zentimetern, und
        // ein Punkt daneben ist schon außerhalb)
        if (shrink < 0.15) continue;
        let other = -Infinity;
        const gx = Math.floor(px / 3);
        const gz = Math.floor(pz / 3);
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            for (const o of cells.get(gx + dx + ',' + (gz + dz)) || []) {
              if (Math.abs(o[4] - pd) > 40 && Math.hypot(o[0] - px, o[1] - pz) < 2.2) other = Math.max(other, o[2]);
            }
          }
        }
        // (nur unter dem Netz: nur dort zeigt der Fangboden etwas)
        if (other === -Infinity || py - other < 0.5 || !K.cell(px, pz)) continue;
        // (nur wo jedes Urbild in der abgetasteten Welt liegt: quer höchstens 690 m, nicht gesenkt)
        const pre = [];
        const f = fangFind(px, pz, b.j0, b.j1, b.drop, wet, pre);
        const outside = pre.some((e) => {
          if (Math.abs(e.x) > 690 || -e.z <= CURVE_D0 + (b.j0 + 1) * CURVE_DS || -e.z >= CURVE_D0 + (b.j1 - 1) * CURVE_DS) return true;
          const ew = wet(e.x, e.z);
          v.x = e.x;
          v.y = ew ? -drop : 0;
          v.z = e.z;
          curvePoint(v);
          const c = curveAt(-e.z);
          return v.y < (ew ? -drop : 0) * curveShrink(e.x, c.k, c.xr) + c.y - 0.02;
        });
        if (outside) continue;
        tops++;
        const edge = [-2, 2].some((e) => wet(px0 + e, -pd) !== pw || wet(px0, -pd + e) !== pw);
        // (nass vergleichen nur, wo fangFind dieselbe Stelle vor der Biegung fand: innen staucht die Biegung, 1,5 m
        // gebogen sind dort viele Meter vor der Biegung, über den Rand des Lochs hinweg)
        if (!f.top || Math.abs(f.top.d - pd) > 20 || (!edge && Math.hypot(f.top.x - px0, f.top.d - pd) < 2 && f.top.wet !== pw)) {
          wrongTop++;
          if (wrongTop <= 3) ok(false, `${C.name}: oberstes Urbild bei (${px.toFixed(1)}, ${pz.toFixed(1)}) aus d ${f.top ? f.top.d.toFixed(0) : '–'} statt d ${pd.toFixed(0)}, ${(py - other).toFixed(2)} m höher (nass ${f.top ? f.top.wet : '–'} statt ${pw})`);
        }
      }
    }
    // nicht gesehen fern jeder Falte: steil von oben (30 m über der höchsten Straße, 14 m daneben) auf Punkte des Netzes,
    // in deren Umkreis von 15 Feldern (75 m) die Tafel keine Falte hat
    const T = FANG.tex;
    const k = T / FANG.cells;
    for (let vj = 1; vj < FANG.cells; vj++) {
      for (let vi = 1; vi < FANG.cells; vi++) {
        let near = false;
        for (let dj = -15; dj <= 15 && !near; dj++) {
          for (let di = -15; di <= 15 && !near; di++) {
            const ti = vi * k + di;
            const tj = vj * k + dj;
            if (ti >= 0 && tj >= 0 && ti < T && tj < T && K.tab[tj * T + ti].fold) near = true;
          }
        }
        if (near) continue;
        const f = K.at(vi, vj);
        for (let a = 0; a < 4; a++) {
          const cam = [f[0] + 10 * Math.cos(a * 1.57 + 0.4), b.yTop + 30, f[2] + 10 * Math.sin(a * 1.57 + 0.4)];
          calm++;
          if (K.seen(cam, f)) calmOn++;
          if (K.keep(cam, f)) calmKept++;
        }
      }
    }
    // das oberste Urbild biegt sich zurück auf den Punkt, und nass heißt Loch im Boden
    for (let gz = -1; gz <= 1; gz += 0.05) {
      for (let gx = -1; gx <= 1; gx += 0.05) {
        const px = b.x + gx * FANG.r;
        const pz = b.z + gz * FANG.r;
        const f = fangFind(px, pz, b.j0, b.j1, b.drop, wet);
        if (!f.top) continue;
        v.x = f.top.x;
        v.y = 0;
        v.z = f.top.z;
        curvePoint(v);
        const e = Math.hypot(v.x - px, v.z - pz);
        back = Math.max(back, e);
        // (geradlinig zwischen zwei Reihen: weit draußen quer zur Straße weicht das um Dezimeter ab, die Tafel hat 5 m)
        ok(e < 1, `${C.name}: oberstes Urbild von (${px.toFixed(1)}, ${pz.toFixed(1)}) biegt sich nach (${v.x.toFixed(1)}, ${v.z.toFixed(1)})`);
        if (f.top.wet !== wet(f.top.x, f.top.z)) wrongWet++;
      }
    }
  }
  ok(wrongWet === 0, `${C.name}: ${wrongWet} Urbilder falsch nass/trocken`);
  ok(wrongTop === 0, `${C.name}: an ${wrongTop} von ${tops} Falten-Zellen nicht das oberste Urbild`);
  if (C.fold) ok(tops > 50, `${C.name}: zu wenige Falten-Zellen mit Stufe geprüft (${tops})`);
  ok(calmOn === 0, `${C.name}: zeichnet fern jeder Falte (${calmOn} von ${calm} Blicken steil von oben)`);
  ok(culled === 0, `${C.name}: an ${culled} Blicken durch eine Falte fällt das Feld des Netzes weg (cwFangKeep)`);
  ok(!calm || calmKept < calm / 4, `${C.name}: fern jeder Falte bleiben ${calmKept} von ${calm} Feldern stehen (cwFangKeep spart dort nichts)`);
  if (C.bends) ok(calm > 200, `${C.name}: zu wenige Blicke fern der Falten (${calm})`);
  ok(missing === 0, `${C.name}: ${missing} Punkte der Welt ohne Urbild in der Tafel`);
  if (C.bends) ok(n > 1000, `${C.name}: zu wenige Punkte geprüft (${n})`);
  if (C.fold) ok(folds > 100, `${C.name}: keine Falte gefunden (${folds}) – der Fall prüft nicht, wofür er da ist`);
  ok(foldOn === folds, `${C.name}: Fangboden nur an ${foldOn} von ${folds} Falten von allen Kameras aus zu sehen (${viewsOn}/${views} Blicke)`);
  if (C.fold) ok(views > 1000, `${C.name}: zu wenige Blicke auf den Fangboden (${views})`);
  console.log(`${C.name.padEnd(28)} Fangböden ${bends.length} · ${n} Punkte · Abstand zur Welt mindestens ${Number.isFinite(worst) ? worst.toFixed(2) : '–'} m · Rückweg höchstens ${back.toFixed(3)} m · Falte ${foldOn}/${folds} Stichproben, ${viewsOn}/${views} Blicke · oberstes Urbild ${tops - wrongTop}/${tops} · fern der Falten ${calmOn}/${calm} gezeichnet, ${calmKept} Felder stehen`);
}

// 6. Neu rechnen: ein echter Fangboden (ohne Grafikkarte) mit Attrappen von Baukasten und Renderer
{
  await import('./lib/xxlwelt.mjs'); // Zeichenfläche der Wiesentextur
  const ground = new Ground(new THREE.Group());
  const core = { F: { lambert: (o) => W.lambert(o) } };
  const parent = new THREE.Group();
  // zieht der Bau Zufall, verschiebt er die Welt (Prüfstände mit festem Keim, Gegenverkehr)
  const random = Math.random;
  let draws = 0;
  Math.random = () => {
    draws++;
    return random();
  };
  let F;
  try {
    F = new Fangboden(parent, ground, core);
  } finally {
    Math.random = random;
  }
  ok(draws === 0, `der Fangboden zieht beim Bauen ${draws} Zufallszahlen der Welt`);
  const rand = F.rest;
  ok(!rand.visible && rand.geometry === ground.mesh.geometry, 'der Wiesenrand braucht das Netz des Bodens und bleibt zunächst aus');
  ground.update(168, 1);
  ok(rand.material.color === ground.mat.color && rand.material.map === ground.tex, 'die Regenfarbe oder Textur des Wiesenrands folgt dem Boden nicht');
  ok(!rand.material.depthWrite && rand.material.stencilWriteMask === 0 && rand.material.stencilFunc === THREE.NotEqualStencilFunc, 'der Wiesenrand überschreibt den Boden');
  // Rundfahrt, Halt 26 und 29: Beide Bodendurchgänge liefern dieselbe lange Kante. Die Welt-Probe
  // muss ein verschobenes oder fremdes Netz mit demselben Namen weiter als Bauteil prüfen.
  const scene = new THREE.Scene();
  scene.add(ground.mesh.parent, parent);
  const vorher = globalThis.__MA;
  try {
    fill(CASES[0].k, CASES[0].y);
    globalThis.__MA = { THREE, scene, camera: new THREE.PerspectiveCamera(), course: { at: curveAt }, welt: { ground, fang: F } };
    rand.visible = true;
    const messe = () => stuetzFehler([100, 300, null, 450]);
    const beide = messe();
    ok(beide.length === 2 && beide.every((x) => x.boden && x.fehler === beide[0].fehler && x.winkel === beide[0].winkel), 'Welt-Probe: Boden und Wiesenrand unterscheiden sich');
    const fremd = () => messe().filter((x) => !x.boden && x.fehler > 0.4 && x.winkel > 0.006);
    parent.position.x = 0.25;
    ok(fremd().length === 1, 'Welt-Probe: ein versetzter Wiesenrand gilt als Boden');
    parent.position.x = 0;
    rand.geometry = ground.mesh.geometry.clone();
    ok(fremd().length === 1, 'Welt-Probe: ein eigenes Netz gilt als Boden');
    rand.geometry = ground.mesh.geometry;
    rand.visible = false;
  } finally {
    if (vorher === undefined) delete globalThis.__MA;
    else globalThis.__MA = vorher;
  }
  let restore = null;
  let renders = 0;
  const gpu = { getRenderTarget: () => null, setRenderTarget() {}, render: () => renders++, domElement: { addEventListener: (n, f) => n === 'webglcontextrestored' && (restore = f) } };
  F.warm(gpu);
  ok(renders === 3 && F.baked === 0 && F.slots.every((S) => !S.sign), `warm: ${renders} Durchgänge statt 3 (die Programme der Tafeln beim Laden), baked ${F.baked}`);
  ok(typeof restore === 'function', 'warm: kein Zuhörer für das Zurücksetzen der Grafikkarte');
  // wie St. Goar, dazu eine zweite Kurve dahinter (zwei Plätze); der Spieler fährt aus 400 m davor 0,6 m je Bild
  const C = CASES[0];
  const k2 = bend(520, 130, 1.2, 40, 1);
  const setHoles = (list) => {
    let i = 0;
    for (const h of list) {
      ground.uHoleA.value[i].set(h.x, h.z, h.tx, h.tz);
      ground.uHoleB.value[i++].set(h.half, h.r0, h.r1, h.skew);
    }
    for (; i < HOLES; i++) ground.uHoleB.value[i].set(0, 0, 0, 0);
  };
  // wob: so weit wandert die zweite Kurve (m quer, langsam), wie ein Kurs, der sich weit voraus noch ändert
  const frame = (u, extra = [], wob = 0) => {
    fill((d) => C.k(d - 400 + u) + k2(d - 400 + u + wob * Math.sin(u / 9)), (d) => C.y(d - 400 + u));
    const holes = [...C.holes, ...extra].map((h) => ({ ...h, z: h.z - 400 + u }));
    setHoles(holes);
    const before = F.slots.map((S) => S.sign);
    const n0 = F.baked;
    F.update(gpu, S0 + u, holes);
    ok(rand.visible === F.slots.some((slot) => slot.holder.visible), 'der Wiesenrand fehlt oder zeichnet auch ohne Kurve');
    return { n: F.baked - n0, slots: F.slots.map((S, i) => S.sign !== before[i]) };
  };
  let u = 0;
  const r0 = frame(u);
  ok(r0.n === 2, `erste Kurven: ${r0.n} Tafeln statt 2 sofort gerechnet`);
  ok(F.slots.filter((S) => S.holder.visible).length === 2, 'nicht beide Fangböden sichtbar');
  ok(F.slots.some((S) => S.bend && S.meshes[1].visible), 'kein Wasser, obwohl der Rhein in die Reihen reicht');
  // gleichmäßig weiter (die Welt dreht sich nur starr um den Spieler): kaum neu rechnen
  let steady = 0;
  for (let i = 0; i < 300; i++) steady += frame((u += 0.6)).n;
  ok(steady <= 4, `starr weitergefahren: ${steady} Mal neu gerechnet (höchstens 4)`);
  // ein Loch in den Reihen der Kurven (der Fluss wird breiter): sofort, im selben Bild
  const wider = [{ ...river(160, -400, 700, 110, 2.6), z: 400 }];
  const rh = frame((u += 0.6), wider.map((h) => ({ ...h, half: 110 })));
  ok(rh.n >= 1, `neues Loch in den Reihen: nicht sofort neu gerechnet (${rh.n})`);
  // ein Loch weit hinter der Tabelle (außerhalb aller Reihen): nichts
  const far = { ...river(0, -2000, -1800, 20, 2.6), z: 2400 };
  let farN = frame((u += 0.6), [...wider, far]).n;
  for (let i = 0; i < 10; i++) farN += frame((u += 0.6), [...wider, far]).n;
  ok(farN === 0, `Loch außerhalb der Reihen: ${farN} Mal neu gerechnet`);
  // der Verlauf wandert (die zweite Kurve schwingt um bis zu 25 m): neu, aber je Kurve höchstens alle FANG.every Bilder
  // und je Bild höchstens eine
  const last = F.slots.map(() => -Infinity);
  const kinds = { 1: 0, 2: 0 };
  const stale0 = F.stale.bind(F);
  F.stale = (a, b) => {
    const r = stale0(a, b);
    if (r) kinds[r]++;
    return r;
  };
  let wobN = 0;
  let tooOften = 0;
  let twoAtOnce = 0;
  for (let i = 0; i < 240; i++) {
    const r = frame((u += 0.6), [...wider, far], 25);
    wobN += r.n;
    if (r.n > 1) twoAtOnce++;
    r.slots.forEach((b, k) => {
      if (!b || !F.slots[k].bend) return;
      // (hier fest: wer FANG.every unter 10 senkt, rechnet bei jeder Fahrt durch eine Kurve fast ständig)
      if (i - last[k] < Math.max(FANG.every, 10)) tooOften++;
      last[k] = i;
    });
  }
  F.stale = stale0;
  ok(wobN >= 4 && kinds[1] >= 2, `wandernder Verlauf: nur ${wobN} Mal neu gerechnet, ${kinds[1]} Mal als gewandert erkannt`);
  ok(wobN <= (2 * 240) / FANG.every + 2, `wandernder Verlauf: ${wobN} Mal neu gerechnet (höchstens ${(2 * 240) / FANG.every + 2})`);
  ok(!tooOften && !twoAtOnce, `wandernder Verlauf: ${tooOften} Mal schneller als alle ${FANG.every} Bilder, ${twoAtOnce} Bilder mit zwei Tafeln`);
  // nach dem Zurücksetzen der Grafikkarte sind die Tafeln leer: alle sofort neu
  restore();
  const rr = frame(u + 0.6, [...wider, far]);
  const live = F.slots.filter((S) => S.bend).length;
  ok(live >= 1 && rr.n === live, `nach dem Zurücksetzen der Grafikkarte ${rr.n} von ${live} Tafeln neu gerechnet`);
  console.log(`Neu rechnen: erste ${r0.n}, starr ${steady} in 300 Bildern, Loch sofort ${rh.n}, fernes Loch ${farN}, wandernd ${wobN} in 240 Bildern, nach Zurücksetzen ${rr.n}/${live}`);
}

console.log(fails ? `${fails} Fehler` : 'Fangboden: alles in Ordnung');
process.exit(fails ? 1 : 0);

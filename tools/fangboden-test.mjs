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
import { curveTable, curvePoint, curveAt, curveShrink, CURVE_N, CURVE_D0, CURVE_DS } from '../src/curve.js';
import { Fangboden, fangFind, fangBake, FANG } from '../src/world/xxl/fangboden.js';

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
  // wie St. Goar: R 110 rechts, 75°, fällt 8 m, der Rhein innen
  { name: 'Rhein R 110 fallend', k: bend(0, 110, 1.31, 60, -1), y: fall(-20, 220, -8.3), holes: [river(160, -400, 700, 104, 2.6)], bends: 1, fold: true },
  // wie am Hang: R 163 rechts, fällt 5 m, kein Wasser
  { name: 'Hang R 163 fallend', k: bend(0, 163, 1.1, 50, -1), y: fall(0, 180, -5.1), holes: [], bends: 1, fold: true },
  // links herum, steigend, Fluss innen (wie an der Mosel)
  { name: 'Mosel R 116 links steigend', k: bend(0, 116, 1.6, 60, 1), y: fall(-30, 260, 6.2), holes: [river(-150, -400, 900, 90, 3.0)], bends: 1 },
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
  for (const b of bends) {
    fb.frame(b, S0);
    const K = fangBake(b, wet);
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
        v.y = w ? -b.drop : 0;
        v.z = -d;
        curvePoint(v);
        const c = curveAt(d);
        // was die Rückfaltung (curve.js FOLD) tief unter den Boden senkt, sieht man nicht
        if (v.y < (w ? -b.drop : 0) * curveShrink(x, c.k, c.xr) + c.y - 0.5) continue;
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
                if (K.seen(cam, f)) viewsOn++;
                else all = false;
              }
            }
            if (all) foldOn++;
          } else if (!o) seen.set(key, [x, -d]);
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
  ok(missing === 0, `${C.name}: ${missing} Punkte der Welt ohne Urbild in der Tafel`);
  if (C.bends) ok(n > 1000, `${C.name}: zu wenige Punkte geprüft (${n})`);
  if (C.fold) ok(folds > 100, `${C.name}: keine Falte gefunden (${folds}) – der Fall prüft nicht, wofür er da ist`);
  ok(foldOn === folds, `${C.name}: Fangboden nur an ${foldOn} von ${folds} Falten von allen Kameras aus zu sehen (${viewsOn}/${views} Blicke)`);
  if (C.fold) ok(views > 1000, `${C.name}: zu wenige Blicke auf den Fangboden (${views})`);
  console.log(`${C.name.padEnd(28)} Fangböden ${bends.length} · ${n} Punkte · Abstand zur Welt mindestens ${Number.isFinite(worst) ? worst.toFixed(2) : '–'} m · Rückweg höchstens ${back.toFixed(3)} m · Falte ${foldOn}/${folds} Stichproben, ${viewsOn}/${views} Blicke`);
}

console.log(fails ? `${fails} Fehler` : 'Fangboden: alles in Ordnung');
process.exit(fails ? 1 : 0);

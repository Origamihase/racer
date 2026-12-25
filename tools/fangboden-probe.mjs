// Fangboden-Probe: was der Fangboden unter den Falten enger Kurven (src/world/xxl/fangboden.js) auf der Grafikkarte
// tut, im gebauten Spiel in Chromium (SwiftShader). tools/fangboden-test.mjs prüft die CPU-Zwillinge; hier wird geprüft,
// dass die Grafikkarte dasselbe rechnet und dass das Bild stimmt. Fährt keim 23 den Rhein hinab bis an die Mosel und
// prüft an drei engen Kurven mit Gefälle:
//   1. Die Programme der Tafeln entstehen beim Laden (Fangboden.warm), nicht an der ersten engen Kurve, und auch sonst
//      entsteht unterwegs keins für den Fangboden.
//   2. Tafeln: frisch gerechnet und zurückgelesen stimmen sie mit fangBake (CPU) überein – welche Felder ein Urbild
//      haben, Falte, nass, die Höhen des Netzes.
//   3. Bild: Himmel aus, Löschfarbe Magenta, ohne Tonemapper (dann ist jedes Loch in der Welt magenta). Ohne
//      Fangboden zeigt die Ansicht vom Moselufer den Keil, mit ihm ist er (fast) weg; und in jeder Ansicht ändert der
//      Fangboden nur Bildpunkte, die ohne ihn ein Loch waren – nie die Welt.
//   4. Ufer: Wo der Boden für einen Fluss ein Loch hat (ground.js HOLE_FRAG), sieht man darin Wasser und Böschung, nie
//      den Himmel. Die Drohnensicht wird vor Magenta und vor Grün aufgenommen: Wo sich die Bilder unterscheiden, ist
//      Himmel. Kein Bildpunkt darf das nur wegen des Lochs sein (ohne Loch deckt der Boden ihn zu). An der Mosel lief
//      bis zum 22.12.2026 am fernen Ufer eine Reihe heller Striche durch die Wiese.
//   5. Am Waldrand vor der Kehre bei Torfhaus darf der Himmel nicht unter den Bäumen durchscheinen.
//      Der Wiesenrand darf zugleich kein Dreieck durch das Cockpit in den Himmel spannen.
//      Vor den Kehren bei Traben-Trarbach und Torfhaus: Der Rasen von hinter der Kurve darf sich nicht über die Fahrbahn spannen.
//
//   npm run fangboden                       (braucht docs/game.js: npm run build)
//   npm run fangboden -- --bilder ORDNER    legt die Bilder ab (ohne | mit Fangboden; Ufer: mit | ohne Loch | Himmel im Loch)
//   npm run fangboden -- --docs ORDNER      ein anderer gebauter Stand (für die Gegenprobe)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { oeffne, alsPng, nebeneinander, DOCS } from './lib/spielseite.mjs';
import { curveTable } from '../src/curve.js';
import { fangBake, FANG } from '../src/world/xxl/fangboden.js';

const wert = (name, sonst) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : sonst;
};
const BILDER = wert('--bilder', null);
if (BILDER) mkdirSync(BILDER, { recursive: true });

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    console.log('FEHLER:', msg);
  }
};

// Fahrweg wie der Messkasten: Ziel ist immer das erste noch nicht erreichte, Sprünge höchstens 500 m (Kurs und
// Flüsse hängen davon ab)
const LEGS = ['Bacharach', 'St. Goar', 'Koblenz', 'Cochem', 'Traben-Trarbach'];
// Halte (der Reihe nach) und Ansichten [Kamera, Ziel, Blickwinkel] im Raum des Spielers. Wo gehalten wird: s des Wagens
// oder kurve [Ort, n] – am Anfang der n-ten engen Kurve hinter diesem Ort. Feste Meter hingen am Weg des Navis: Bis zum
// 22.12.2026 fuhr die Probe von St. Goar noch einmal nach Bacharach zurück (weiterfahrt-test), ohne diesen Fehler liegt
// alles dahinter 2,6 km früher. void: so viele Bildpunkte Loch zeigt die Ansicht ohne Fangboden mindestens (sonst prüft
// sie nicht, wofür sie da ist), im Rechteck box (x0, y0, x1, y1; am Horizont sieht man zwischen fernen Bäumen durch, das
// zählt nicht)
const HALTE = [
  // Anschlussstelle: flach über den Boden nach außen, wo die Tiefe des Bodens am Rand des Bilds auf 1 klemmt (ground.js)
  { name: 'Anschluss', s: 20900, views: { innen: { inner: [21020, 1.5, (2 / 6) * 2 * Math.PI] } } },
  { name: 'St. Goar', kurve: ['St. Goar', 1], views: { 'über den Rhein': { cam: [[-135, 6, -40], [-101, -2.6, -3], 55] }, oben: { cam: [[-60, 140, -60], [-110, 0, -60], 60] } } },
  { name: 'Hang bei Cochem', kurve: ['Koblenz', 4], views: { schräg: { cam: [[-120, 30, -150], [60, -2, -60], 55] } } },
  { name: 'Mosel', kurve: ['Koblenz', 5], views: { 'vom Ufer': { cam: [[-118, 2.2, -36.2], [-85.4, -1.7, 16.6], 55], void: 400, box: [0, 190, 640, 360] }, schräg: { cam: [[100, 25, -250], [-60, -2, -90], 55] } } },
];
// eng: Radius bis 170 m
const ENG = 1 / 170;

/** Größter Unterschied zweier Bilder im Bildpunkt k (0 … 255). */
const abstand = (a, b, k) => Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2]));
const magenta = (d, k) => d[k] > 150 && d[k + 2] > 150 && d[k + 1] < 110;

const s = await oeffne({ keim: 23, breite: 640, hoehe: 360, docs: wert('--docs', DOCS) });
/**
 * Ein Bild ohne Himmel, stattdessen die Löschfarbe farbe. cam: [Kamera, Ziel, Blickwinkel], sonst die Kamera des Spiels.
 * fang: mit Fangboden, loch: mit den Löchern des Bodens für die Flüsse.
 */
const aufnahme = async ({ cam = null, fang = true, loch = true, farbe = 0xff00ff }) => {
  const url = await s.ev(([cam, fang, loch, farbe]) => {
    const M = __MA;
    const c = M.camera;
    const sky = M.sky;
    M.welt.fang.group.visible = fang;
    if (cam) {
      const [p, l, fov] = cam;
      c.position.set(p[0], p[1], p[2]);
      c.fov = fov;
      if (c.view) c.view.enabled = false;
      c.updateProjectionMatrix();
      c.lookAt(l[0], l[1], l[2]);
      c.updateMatrixWorld(true);
      sky.root.position.set(c.position.x, 0, c.position.z);
      sky.dome.position.y = c.position.y;
      sky.placeShadow(c, M.game.player.s);
      sky.far.place(c, sky.sunDir, sky.farU, sky.farV, sky.farUp, sky.farOff);
    }
    const r = M.renderer;
    const cc = new M.THREE.Color();
    r.getClearColor(cc);
    const ca = r.getClearAlpha();
    // ohne Tonemapper: AgX entsättigt das reine Magenta der Löschfarbe, dann wäre kein Loch mehr als solches zu
    // erkennen. Die Welt zeichnet ohnehin in ein Ziel ohne Tonemapping; roh wird nur der letzte Schritt.
    const tm = r.toneMapping;
    r.toneMapping = M.THREE.NoToneMapping;
    const sv = sky.root.visible;
    // (Verkehr fährt in zwei Läufen nicht gleich: aus)
    const traffic = [];
    M.scene.traverse((o) => {
      if (o.name === 'Traffic' || o.name === 'Gegenverkehr') traffic.push([o, o.visible]);
    });
    for (const [o] of traffic) o.visible = false;
    sky.root.visible = false;
    r.setClearColor(farbe, 1);
    const B = M.welt.fang.ground.uHoleB.value;
    const breit = B.map((v) => v.x);
    if (!loch) for (const v of B) v.x = 0;
    let url;
    try {
      M.redraw();
      M.redraw();
      url = r.domElement.toDataURL('image/png');
    } finally {
      r.toneMapping = tm;
      sky.root.visible = sv;
      r.setClearColor(cc, ca);
      for (const [o, v] of traffic) o.visible = v;
      B.forEach((v, k) => (v.x = breit[k]));
      M.welt.fang.group.visible = true;
    }
    return url;
  }, [cam, fang, loch, farbe]);
  return PNG.sync.read(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
};
let ufer = 0; // Halte, an denen man in ein Loch des Bodens schaut

try {
  await s.ev(() => {
    __MA.rain(0);
    __MA.xxl.auto = false;
    __MA.xxl.choose(null);
  });
  // 1. beim Laden übersetzt: die Programme der drei Tafeln (je Material) und alle des Fangbodens bis hier
  const boot = await s.ev(() => {
    const F = __MA.welt.fang;
    const props = __MA.renderer.properties;
    window.__FANG_PROG = [F.bakeMat, F.minMat, F.foldMat].map((m) => props.get(m).currentProgram || null);
    window.__FANG_KEYS = new Set(__MA.renderer.info.programs.map((p) => p.cacheKey));
    return window.__FANG_PROG.map((p) => !!p);
  });
  ok(boot.every(Boolean), `Programme der Tafeln nicht beim Laden übersetzt: ${boot}`);
  await s.ev(([LEGS, ENG]) => {
    const T = __MA.trip;
    const ids = LEGS.map((n) => {
      __MA.xxl.target(n);
      return T.target;
    });
    __MA.xxl.target(null);
    const leg = () => {
      const k = ids.findIndex((id) => !T.visited.includes(id));
      return LEGS[k < 0 ? LEGS.length - 1 : k];
    };
    // nach jedem Sprung: wo die Orte enden, und die engen Kurven bis 650 m voraus, der Reihe nach [Anfang, Ende] (plant
    // die Fahrt sie neu, rückt ihr Anfang manchmal ein Stück in die davor: dieselbe Kurve)
    const enden = new Map();
    const kurven = [];
    const sprung = (d) => {
      const p = __MA.game.player;
      __MA.xxl.target(leg());
      __MA.xxl.warp(d);
      for (const c of T.cur.sections) if (c.kind === 'stadt') enden.set(c.place, c.s1);
      const nah = [];
      __MA.course.inst.eachBend((s0, s1, k) => {
        if (Math.abs(k) >= ENG && s0 < p.s + 650) nah.push([s0, s1]);
      });
      for (const b of nah.sort((x, y) => x[0] - y[0])) if (!kurven.length || b[0] >= kurven.at(-1)[1] - 1) kurven.push(b);
    };
    window.__fangKurve = ([ort, n]) => {
      const id = ids[LEGS.indexOf(ort)];
      for (let k = 0; k < 200; k++) {
        const b = kurven.filter((x) => x[0] >= (enden.get(id) ?? Infinity))[n - 1];
        if (b) return Math.round(b[0]) - 3;
        sprung(500);
      }
      throw new Error(`keine ${n}. enge Kurve hinter ${ort}: ${JSON.stringify(kurven.map((x) => x.map(Math.round)))}`);
    };
    window.__fangWalk = (S) => {
      const p = __MA.game.player;
      for (let n = 0; n < 1000 && S - 150 - p.s > 1; n++) sprung(Math.min(500, S - 150 - p.s));
      __MA.xxl.target(leg());
      __MA.xxl.standAt(S);
      p.speed = 0;
      p.vx = 0;
      __MA.camHook = null;
      __MA.view = 'drone';
      return S;
    };
  }, [LEGS, ENG]);

  for (const H of HALTE) {
    const halt = await s.ev(([S, kurve]) => window.__fangWalk(S ?? window.__fangKurve(kurve)), [H.s ?? null, H.kurve ?? null]);
    console.log(`${H.name}: Halt bei ${halt} m${H.kurve ? ` (${H.kurve[1]}. enge Kurve hinter ${H.kurve[0]})` : ''}`);
    await s.setzen(30);
    // 2. Tafeln frisch rechnen und zurücklesen
    const g = await s.ev(() => {
      const F = __MA.welt.fang;
      const r = __MA.renderer;
      const gl = r.getContext();
      const read = (rt) => {
        const n = rt.width;
        const buf = new Float32Array(n * n * 4);
        r.setRenderTarget(rt);
        gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, buf);
        r.setRenderTarget(null);
        return Array.from(buf);
      };
      const slots = [];
      for (const S of F.slots) {
        if (!S.bend || !S.holder.visible) continue;
        const b = S.bend;
        F.bake(r, S, b, __MA.game.player.s);
        slots.push({ b: { x: b.x, z: b.z, th: b.th, Y: b.Y, j0: b.j0, j1: b.j1, drop: b.drop, deep: b.deep, yFlat: b.yFlat, yTop: b.yTop }, tab: read(S.tab), min: read(S.min), fold: read(S.fold) });
      }
      return {
        table: Array.from(__MA.course.table.data),
        A: F.ground.uHoleA.value.map((v) => [v.x, v.y, v.z, v.w]),
        B: F.ground.uHoleB.value.map((v) => [v.x, v.y, v.z, v.w]),
        slots,
      };
    });
    ok(g.slots.length > 0, `${H.name}: kein Fangboden (die Probe prüft hier nichts)`);
    curveTable.data.set(g.table);
    // cwFangWet
    const wet = (x, z) =>
      g.A.some((a, k) => {
        const h = g.B[k];
        if (!h[0]) return false;
        const rx = x - a[0];
        const rz = z - a[1];
        const across = -rx * a[3] + rz * a[2];
        const along = rx * a[2] + rz * a[3] - h[3] * across;
        return Math.abs(across) < h[0] && along > h[1] && along < h[2];
      });
    for (const sl of g.slots) {
      const K = fangBake(sl.b, wet);
      const T = FANG.tex;
      let has = 0;
      let flags = 0;
      let cells = 0;
      for (let j = 0; j < T; j++) {
        for (let k = 0; k < T; k++) {
          const c = K.tab[j * T + k];
          const gx = sl.tab[(j * T + k) * 4];
          const gpuHas = gx < 15000;
          const cpuHas = c.y < 15000;
          cells++;
          if (gpuHas !== cpuHas) has++;
          else if (cpuHas && ((sl.tab[(j * T + k) * 4 + 2] > 0.5) !== c.fold || (sl.tab[(j * T + k) * 4 + 3] > 0.5) !== c.wet)) flags++;
        }
      }
      const M = FANG.cells + 1;
      let high = 0;
      for (let v = 0; v < M * M; v++) {
        const m = sl.min[v * 4];
        const y = (m > 15000 ? sl.b.yFlat - sl.b.Y : m) - sl.b.deep;
        if (Math.abs(y - K.mesh[v]) > 0.1) high++;
      }
      // (Ränder: half float und die Grenze zwischen zwei Reihen treffen GPU und CPU in einzelnen Feldern anders)
      ok(has <= cells * 0.001, `${H.name}: ${has} von ${cells} Feldern mit Urbild nur auf GPU oder CPU`);
      ok(flags <= cells * 0.003, `${H.name}: ${flags} Felder mit anderer Falte oder nass auf GPU und CPU`);
      ok(high <= M * M * 0.01, `${H.name}: ${high} von ${M * M} Punkten des Netzes mehr als 0,1 m anders auf GPU und CPU`);
      console.log(`${H.name}: Tafel GPU gegen CPU – Urbild anders ${has}, Falte/nass anders ${flags} von ${cells} Feldern, Netz anders ${high} von ${M * M}`);
    }
    // 4. Ufer (vor den Ansichten: Sie verstellen die Kamera)
    if (await s.ev(() => __MA.welt.fang.ground.uHoleB.value.some((v) => v.x > 0))) {
      const GRUEN = 0x00ff00;
      const [mit, mitG] = [await aufnahme({}), await aufnahme({ farbe: GRUEN })];
      const [zu, zuG] = [await aufnahme({ loch: false }), await aufnahme({ loch: false, farbe: GRUEN })];
      const gefunden = Buffer.alloc(mit.data.length, 255);
      const zeile = mit.width * 4;
      // Himmel auch ohne Loch: am Horizont und zwischen den Bäumen
      const echt = (k) => k < 0 || abstand(zu.data, zuG.data, k) > 8;
      let fluss = 0;
      let himmel = 0;
      for (let k = 0; k < mit.data.length; k += 4) {
        if (abstand(mit.data, zu.data, k) > 2) fluss++;
        // (die Zeile am Horizont selbst zählt nicht: Dort teilen sich Himmel und Ebene den Bildpunkt)
        if (abstand(mit.data, mitG.data, k) > 8 && !echt(k) && !echt(k - zeile)) {
          himmel++;
          gefunden.fill(0, k, k + 3);
        }
      }
      if (fluss > mit.width * mit.height * 0.01) ufer++;
      if (BILDER) writeFileSync(join(BILDER, `${H.name}-Ufer`.replace(/[ .]/g, '_') + '.png'), alsPng(nebeneinander([mit.data, zu.data, gefunden].map((data) => ({ w: mit.width, h: mit.height, data })))));
      ok(!himmel, `${H.name}: durch das Loch des Flusses im Boden scheint an ${himmel} Bildpunkten der Himmel`);
      console.log(`${H.name}, Ufer: Loch im Boden ${fluss} Bildpunkte, davon Himmel ${himmel}`);
    }
    // 3. Bild
    for (const [name, V] of Object.entries(H.views)) {
      // Blick vom Mittelpunkt einer Kurve flach nach außen (inner: [s der Kurve, Höhe über der höchsten Straße, Winkel])
      const cam =
        V.cam ||
        (await s.ev(([at, h, ang]) => {
          const p = __MA.game.player;
          let b = null;
          __MA.course.inst.eachBend((s0, s1, k) => {
            if (!b && s0 - 30 <= at && s1 + 30 >= at && Math.abs(k) >= 1 / 320) b = { d0: s0 - p.s, d1: s1 - p.s, k };
          });
          if (!b) {
            const all = [];
            __MA.course.inst.eachBend((s0, s1, k) => all.push([Math.round(s0), Math.round(s1), Math.round(1 / k)]));
            throw new Error(`keine Kurve bei ${at} (Wagen bei ${p.s.toFixed(0)}): ${JSON.stringify(all.filter((e) => Math.abs(e[0] - at) < 600))}`);
          }
          const c = { ...__MA.course.at((b.d0 + b.d1) / 2) };
          const sg = b.k > 0 ? -1 : 1;
          const R = 1 / Math.abs(b.k);
          const C = [c.x + sg * Math.cos(c.th) * R, c.z - sg * Math.sin(c.th) * R];
          let y = -1e9;
          for (let d = b.d0 - 300; d <= b.d1 + 300; d += 10) y = Math.max(y, __MA.course.at(d).y);
          return [[C[0], y + h, C[1]], [C[0] + 200 * Math.cos(ang), y - 3, C[1] + 200 * Math.sin(ang)], 60];
        }, V.inner));
      const off = await aufnahme({ cam, fang: false });
      const on = await aufnahme({ cam });
      await s.ev(() => {
        __MA.camHook = null;
        __MA.redraw();
      });
      // Loch: magenta (auch halb, an Kanten), das nicht mit dem Himmel oben im Bild zusammenhängt (ohne Himmel ist dort
      // alles magenta, auch zwischen den Bäumen)
      const W = off.width;
      const H2 = off.height;
      const tint = (d, k) => (d[k] + d[k + 2]) / 2 - d[k + 1] > 30;
      const holes = (d) => {
        const sky = new Uint8Array(W * H2);
        const stack = [];
        for (let x = 0; x < W; x++) if (magenta(d, x * 4)) stack.push(x);
        for (const p of stack) sky[p] = 1;
        while (stack.length) {
          const p = stack.pop();
          const x = p % W;
          for (const q of [p - W, p + W, x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1]) {
            if (q < 0 || q >= W * H2 || sky[q] || !magenta(d, q * 4)) continue;
            sky[q] = 1;
            stack.push(q);
          }
        }
        let n = 0;
        const [x0, y0, x1, y1] = V.box || [0, 0, W, H2];
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!sky[y * W + x] && magenta(d, (y * W + x) * 4)) n++;
        return n;
      };
      const voidOff = holes(off.data);
      const voidOn = holes(on.data);
      let world = 0;
      let changed = 0;
      for (let k = 0; k < W * H2 * 4; k += 4) {
        if (abstand(off.data, on.data, k) > 2) {
          changed++;
          if (!tint(off.data, k)) world++;
        }
      }
      if (BILDER) writeFileSync(join(BILDER, `${H.name}-${name}`.replace(/[ .]/g, '_') + '.png'), alsPng(nebeneinander([{ w: W, h: H2, data: off.data }, { w: W, h: H2, data: on.data }])));
      if (V.void) {
        ok(voidOff >= V.void, `${H.name}, ${name}: ohne Fangboden nur ${voidOff} Bildpunkte Loch (erwartet ≥ ${V.void}: zeigt die Ansicht den Keil noch?)`);
        ok(voidOn <= voidOff * 0.05, `${H.name}, ${name}: mit Fangboden noch ${voidOn} von ${voidOff} Bildpunkten Loch`);
      }
      // Welt: ohne Fangboden kein Loch, mit ihm anders. Erlaubt sind einzelne Bildpunkte: Durch feine Ritzen im Boden
      // sieht man an der fernen Ebene liegende Teile der Welt (Tiefe 1 wie leer, z. B. eine Böschung jenseits der
      // Falte bei St. Goar), dort zeichnet er so wie in einem Loch.
      ok(world <= W * H2 * 0.001, `${H.name}, ${name}: der Fangboden ändert ${world} Bildpunkte der Welt (kein Loch ohne ihn)`);
      console.log(`${H.name}, ${name}: Loch ohne Fangboden ${voidOff}, mit ${voidOn} Bildpunkten · geändert ${changed}, davon Welt ${world}`);
    }
  }
  ok(ufer > 0, 'kein Halt, an dem man in das Loch eines Flusses schaut (die Probe prüft die Ufer nicht)');
  // 1. unterwegs kein neues Programm für den Fangboden
  const progs = await s.ev(() => {
    const F = __MA.welt.fang;
    const props = __MA.renderer.properties;
    const same = [F.bakeMat, F.minMat, F.foldMat].map((m, k) => props.get(m).currentProgram === window.__FANG_PROG[k]);
    const neu = __MA.renderer.info.programs.map((p) => p.cacheKey).filter((k) => !window.__FANG_KEYS.has(k) && k.includes('fangboden'));
    return { same, neu: neu.length };
  });
  ok(progs.same.every(Boolean) && !progs.neu, `unterwegs neu übersetzt: Tafeln ${progs.same}, Netze ${progs.neu}`);

  // 5. Auf dem geraden Stück vor der Kehre lagen die Ecken eines Dreiecks des Bodens weit genug
  // auseinander, dass die Rückfaltung sie kaum senkte. Seine Mitte ging quer durch die Fahrbahn.
  // Bei Torfhaus kam der Streifen von der breiten Wiese mehr als einen Kilometer neben der Straße.
  // Derselbe Blick mit und ohne Boden muss über der eigenen Spur das gleiche Bild liefern.
  const anfahrt = (start, ziel, meter) => s.ev(([start, ziel, meter]) => {
    const { welt, xxl, orte, course, renderer } = __MA;
    welt.reset(orte.find((p) => p.name === start).node);
    // In Torfhaus kommt das Ziel erst nach dem Start. Die erste Kurve ist dann schon geplant.
    if (start === 'Torfhaus') course.inst.fill(welt.trip, 0, null);
    xxl.target(ziel);
    const p = { s: 0, x: 9 };
    welt.advance(p, meter, 5, (weg, ds) => course.inst.fill(welt.trip, weg, null, ds / 30));
    course.inst.fill(welt.trip, p.s, course.table, 1 / 30);
    course.table.commit(renderer);
    welt.fang.update(renderer, p.s, welt.holeList, welt.towns.band);
  }, [start, ziel, meter]);

  // Bei 72 km/h füllt der Wiesenrand nur für wenige Bilder den Himmel (24.12.2026).
  // Das letzte davon bei genau 1212 m. Gleiche Augenhöhe wie im Cockpit, waagerechter Blick.
  await anfahrt('Torfhaus', 'Clausthal-Zellerfeld', 1212);
  {
    const auge = { cam: [[8.61, 1.2, 0.28], [8.61, 1.2, -30], 58] };
    ok(await s.ev(() => __MA.welt.fang.rest.visible), 'Torfhaus bei 1212 m ohne aktiven Wiesenrand');
    const mit = await aufnahme(auge);
    await s.ev(() => { __MA.welt.fang.rest.visible = false; });
    const ohne = await aufnahme(auge);
    // Nur freien Himmel vergleichen. Ein anderer Farbwert auf einem Ast am Bildrand
    // sagt nichts darüber aus, ob der Wiesenrand den Hintergrund verdeckt.
    let himmel = 0;
    let blitz = 0;
    for (let y = 0; y < mit.height / 3; y++) for (let x = 0; x < mit.width; x++) {
      const i = (y * mit.width + x) * 4;
      if (!magenta(ohne.data, i)) continue;
      himmel++;
      if (abstand(mit.data, ohne.data, i) > 60) blitz++;
    }
    ok(himmel > 30000, `Torfhaus bei 1212 m: nur ${himmel} freie Bildpunkte am Himmel`);
    console.log(`Torfhaus bei 1212 m, Wiesenrand am Himmel: ${blitz} von ${himmel} Bildpunkten`);
    ok(blitz === 0, `Torfhaus bei 1212 m: Wiese blitzt am Himmel auf (${blitz} Bildpunkte)`);
  }

  // Rechts hinter dem letzten Baum darf unter dem Waldrand kein Himmel erscheinen. Die ganze
  // Szene zweimal vor verschiedenem Hintergrund zeigt auch kleine Löcher zwischen den Zweigen.
  await anfahrt('Torfhaus', 'Clausthal-Zellerfeld', 1360);
  const blick = [[9, 1.22, 0], [9, 1.22, -30], 58];
  const rand = async (oben) => {
    const a = await aufnahme({ cam: blick });
    const b = await aufnahme({ cam: blick, farbe: 0x00ff00 });
    let offen = 0;
    for (let y = oben; y < 181; y++) for (let x = 500; x < 640; x++) {
      if (abstand(a.data, b.data, (y * a.width + x) * 4) > 60) offen++;
    }
    return offen;
  };
  // Felder und Bäume aus #467 verdecken einen Teil der Lücke. Den Blick im Spiel
  // und das Loch im Boden getrennt prüfen. Der Nachweis von mindestens 300 offenen
  // Bildpunkten ohne Wiesenrand gilt für den freien Blick auf den Boden. Ohne
  // Bäume ist bis Zeile 171 der echte Himmel zu sehen, die Kante teilt Zeile 172.
  for (const frei of [false, true]) {
    const ort = frei ? 'Torfhaus ohne Bewuchs' : 'Torfhaus';
    if (frei) await s.ev(() => {
      for (const { props } of __MA.welt.frames.byId.values()) if (props) props.group.visible = false;
    });
    const oben = frei ? 173 : 165;
    const zu = await rand(oben);
    await s.ev(() => { __MA.welt.fang.rest.visible = false; });
    const auf = await rand(oben);
    await s.ev(() => { __MA.welt.fang.rest.visible = true; });
    console.log(`${ort}: Himmel unter dem Waldrand ohne und mit Wiesenrand ${auf} → ${zu} Bildpunkte`);
    if (frei) ok(auf >= 300, `${ort}: Gegenprobe zeigt nur ${auf} offene Bildpunkte`);
    ok(zu === 0 || zu < auf * 0.1, `${ort}: Himmel unter dem Waldrand in ${zu} von ${auf} Bildpunkten`);
  }

  for (const [start, ziel, meter] of [['Traben-Trarbach', 'Walldorf (Hessen)', 4446], ['Torfhaus', 'Clausthal-Zellerfeld', 1208]]) {
    await anfahrt(start, ziel, meter);
    await s.ev(() => {
      const { welt } = __MA;
      // Nur Fahrbahn und Boden in diesem letzten Vergleich. Keine Schatten anderer Gegenstände.
      __MA.scene.traverse((o) => {
        if (o.isMesh && o.material !== welt.mats.asphalt && o !== welt.ground.mesh) o.visible = false;
      });
      welt.ground.mesh.visible = true;
    });
    const spur = { cam: [[9, 1.22, 0], [9, 1.22, -30], 58], fang: false };
    const mit = await aufnahme(spur);
    await s.ev(() => { __MA.welt.ground.mesh.visible = false; });
    const ohne = await aufnahme(spur);
    let anders = 0;
    let strasse = 0;
    const oben = start === 'Torfhaus' ? 217 : 190;
    for (let y = oben; y < oben + 17; y++) for (let x = 309; x < 331; x++) {
      const i = (y * ohne.width + x) * 4;
      if (ohne.data[i + 1] > 15 && ohne.data[i + 1] >= 0.6 * ohne.data[i]) strasse++;
      if (abstand(mit.data, ohne.data, i) > 3) anders++;
    }
    console.log(`${start}: Der Boden ändert ${anders} von ${strasse} Bildpunkten auf der Straße`);
    ok(strasse >= 350, `${start}: In der Probe liegen nur ${strasse} Bildpunkte auf der Straße`);
    ok(anders === 0, `${start}: Der Boden ändert ${anders} Bildpunkte auf der eigenen Spur`);
  }
  ok(!s.fehler.length, `Fehler in der Seite: ${s.fehler.slice(0, 3).join(' · ')}`);
} finally {
  await s.zu();
}
console.log(fails ? `${fails} Fehler` : 'Fangboden-Probe grün');
process.exit(fails ? 1 : 0);

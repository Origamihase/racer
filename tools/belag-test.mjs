// Prüfstand Fahrbahn auf Fahrbahn (world/xxl/ground.js UNTER_Y; 29.12.2026): node tools/belag-test.mjs
// Michaels Testfahrt am 28.12.2026: „ab und zu blitzte noch etwas in der Ansicht nach vorne noch auf“. An jeder Ausfahrt und
// Auffahrt lag der Asphalt der Rampe genau so hoch wie der der Autobahn darüber. Beide sind verschieden geteilt und biegen
// sich mit der Straße: Wer oben lag, wechselte von Bild zu Bild. Trocken blitzte ein anderer Belag auf, bei Regen sprangen
// ganze Pfützen.
// Geprüft wird die gebaute Welt ohne Grafik (lib/xxlwelt.mjs) an Ausfahrten, Auffahrten, Anschlussstellen, Einmündungen,
// Anfang und Ende einer Autobahn, von oben gesehen, mit Proben alle 25 cm:
// 1. Wo zwei Fahrbahnen übereinander liegen, trennen sie mindestens LUFT.
// 2. Wo der tiefere Asphalt zu sehen ist, liegt kein Bankett höher als er. Es bliebe nur durch seinen Versatz dahinter, und der
//    reicht erst ab drei Metern vor der Kamera: Neben dem Wagen wüchse Gras über die Sperrfläche.
// 3. Eine einmündende Straße (roadkit.js stubInto) setzt an unserem Rand an, mit denselben Ecken. Sonst läge sie unter unserer
//    Straße, oder in Kurven klaffte ein Spalt.
import { makeWorld, THREE } from './lib/xxlwelt.mjs';
import { installDebug } from '../src/world/xxl/debug.js';
import { buildPiece, stubOf } from '../src/world/xxl/roadkit.js';
import { R_SAG } from '../src/game/course.js';

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 20) console.error('  FEHLER: ' + msg);
  }
};
const LUFT = 0.0045; // eine Sehne von 7 m weicht in der engsten Wanne um 4 mm vom Bogen ab
const RAUM = 0.5; // so weit übereinander (m) ist es eine Brücke
ok(LUFT > (7 * 7) / (8 * R_SAG), `LUFT ${LUFT} reicht nicht mehr für die engste Wanne (R_SAG ${R_SAG} m)`);
const W = makeWorld({ traffic: false, gegen: false });
const M = {};
installDebug(M, W.xxl, () => W.p);
W.start();
const { mats } = W.xxl;

/** Dreiecke eines Netzes in der ungebogenen Welt, je drei Ecken [x, y, z]; ohne senkrechte. */
const v = new THREE.Vector3();
function dreiecke(o) {
  o.updateWorldMatrix(true, false);
  const P = o.geometry.attributes.position;
  const I = o.geometry.index;
  const ecke = (i) => v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld).toArray();
  const out = [];
  for (let t = 0; t + 2 < (I ? I.count : P.count); t += 3) {
    const d = [ecke(t), ecke(t + 1), ecke(t + 2)];
    d.flaeche = Math.abs((d[1][0] - d[0][0]) * (d[2][2] - d[0][2]) - (d[2][0] - d[0][0]) * (d[1][2] - d[0][2])) / 2;
    d.o = o;
    if (d.flaeche > 1e-4) out.push(d);
  }
  return out;
}
/** Alle Flächen über und unter (x, z), nach Metern längs einsortiert: (x, z) → [[Höhe, Netz], …]. */
function karte(liste) {
  const faecher = new Map();
  for (const d of liste) {
    const z = d.map((e) => e[2]);
    for (let k = Math.floor(Math.min(...z) / 4); k <= Math.floor(Math.max(...z) / 4); k++) {
      if (!faecher.has(k)) faecher.set(k, []);
      faecher.get(k).push(d);
    }
  }
  return (x, z) => {
    const out = [];
    for (const d of faecher.get(Math.floor(z / 4)) ?? []) {
      const [p, q, r] = d;
      const n = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]);
      const a = ((x - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (z - p[2])) / n;
      const b = ((q[0] - p[0]) * (z - p[2]) - (x - p[0]) * (q[2] - p[2])) / n;
      if (a >= 0 && b >= 0 && a + b <= 1) out.push([p[1] + a * (q[1] - p[1]) + b * (r[1] - p[1]), d.o]);
    }
    return out;
  };
}
const wo = (o) => {
  for (let q = o; q; q = q.parent) if (/^XXL-(Stück|Anschluss|Knoten|Autobahn)/.test(q.name)) return q.name.replace(/^(XXL-Anschluss)-.*/, '$1');
  return o === W.road.road ? 'Autobahn' : '?';
};
const summe = new Map(); // was → { m2, wo zuerst }; Fahrbahnen über alle Stellen, Bankette je Stelle
const dazu = (was, m2, stelle) => {
  if (!summe.has(was)) summe.set(was, { m2: 0, stelle });
  summe.get(was).m2 += m2;
};
let [ueber, frei, orte] = [0, 0, 0];
function pruefe(ort) {
  orte++;
  const [strassen, gras] = [[], []];
  W.scene.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return;
    if (o === W.road.road || o.material === mats.asphalt || o.material === mats.asphaltUnder) strassen.push(...dreiecke(o));
    else if (o.material === mats.grass || o.material === W.road.grassMat) gras.push(...dreiecke(o));
  });
  // (die Autobahn hört im Shader an ihrem Anfang und Ende auf, ihr Netz läuft weiter: road.js uXxlClip)
  const [ab, bis] = W.road.zoneU.uXxlClip.value.toArray();
  const da = (o, z) => (o !== W.road.road && o.material !== W.road.grassMat) || (-z >= ab && -z <= bis);
  const [fahrbahn, bankett] = [strassen, gras].map(karte).map((k) => (x, z) => k(x, z).filter(([, o]) => da(o, z)));
  for (const d of strassen) {
    const [p, q, r] = d;
    const tief = d.o.material === mats.asphaltUnder;
    const N = Math.min(40, Math.max(2, Math.ceil(Math.sqrt(d.flaeche) / 0.25)));
    const m2 = d.flaeche / ((N * (N + 1)) / 2);
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
      const [b, c] = [(i + 1 / 3) / N, (j + 1 / 3) / N];
      const [x, y, z] = [0, 1, 2].map((k) => (1 - b - c) * p[k] + b * q[k] + c * r[k]);
      if (!da(d.o, z)) continue;
      const stelle = `${ort}: x ${x.toFixed(1)}, ${(-z).toFixed(1)} m voraus`;
      const darueber = fahrbahn(x, z).filter(([h, o]) => o !== d.o && h > y - 1e-6 && h < y + RAUM);
      for (const [h, o] of darueber) {
        ueber += m2;
        // (gleich hoch: jedes Paar nur einmal)
        if (h - y < LUFT && (h > y + 1e-6 || o.id > d.o.id)) dazu(`${[wo(d.o), wo(o)].sort().join(' und ')}: zwei Fahrbahnen auf gleicher Höhe`, m2, `${stelle}, ${((h - y) * 1000).toFixed(1)} mm`);
      }
      if (tief && !darueber.length) {
        frei += m2;
        for (const [h] of bankett(x, z)) if (h > y + 0.001 && h < y + RAUM) dazu(`${ort}, ${wo(d.o)}: Bankett über dem Asphalt`, m2, `${stelle}, ${((h - y) * 1000).toFixed(1)} mm`);
      }
    }
  }
}
// 3. Kanten der Dreiecke auf unserem Rand, von rechts (unsere Straße) und von links (die einmündende)
const fertig = new Set();
function naht(sec, prev, next) {
  const st = stubOf(sec, prev, next);
  const art = st && `${sec.kind} ${sec.profile} ${st.at}`;
  if (!st || fertig.has(art)) return;
  fertig.add(art);
  const [m0, m1] = [st.mund[0], st.mund.at(-1)];
  const [a, b] = [Math.max(sec.s0, st.a - 12), Math.min(sec.s1, st.b + 12)];
  // auch wenn mitten in der Mündung ein Stück Straße endet, genau an einer ihrer Stützstellen oder knapp daneben
  for (const grenze of [null, st.s + 1, st.s - 1.3, st.cut, ...st.mund.flatMap((m) => [m - 0.003, m, m + 0.003])]) {
    const kanten = { rechts: new Set(), links: new Set() };
    for (const [von, bis] of grenze === null ? [[a, b]] : [[a, grenze], [grenze, b]]) {
      buildPiece(mats, sec, prev, next, von, bis, false).traverse((o) => {
        if (o.material !== mats.asphalt) return;
        for (const d of dreiecke(o)) for (let i = 0; i < 3; i++) {
          const [p, q, r] = [d[i], d[(i + 1) % 3], d[(i + 2) % 3]].map(([x, , z]) => ({ x, s: -z }));
          const rand = (p.s + q.s) / 2 < st.cut ? st.near : st.far;
          if (Math.abs(p.x - rand) > 1e-4 || Math.abs(q.x - rand) > 1e-4 || Math.min(p.s, q.s) < m0 - 0.006 || Math.max(p.s, q.s) > m1 + 0.006) continue;
          kanten[r.x > rand ? 'rechts' : 'links'].add([p.s, q.s].sort((u, w) => u - w).map((s) => s.toFixed(3)).join(' bis '));
        }
      });
    }
    const [re, li] = [kanten.rechts, kanten.links].map((k) => [...k].sort().join(', '));
    ok(kanten.rechts.size >= 3 && re === li, `Einmündung ${art}${grenze === null ? '' : `, geteilt bei ${(grenze - m0).toFixed(3)} m`}: Unser Rand hat die Kanten ${re}, die einmündende Straße ${li}`);
  }
}

for (const [ziel, halte] of [
  ['Darmstadt', ['exit', 'merge']], ['Schwangau', ['exit', 'land']], ['Wien', ['exit', 'conn']], ['Leuna', ['exit', 'land']],
  ['Hanau', ['merge', 'exit', 'land']], ['Köln', ['exit']], ['London', ['exit', 'end', 'begin', 'merge']], ['Innsbruck', ['exit', 'land', 'conn']],
]) {
  M.xxl.target(ziel);
  for (const halt of halte) {
    if (!M.xxl.warpTo(halt, 60, 4e5)) continue;
    pruefe(`${ziel}, ${halt}`);
    W.xxl.trip.cur.sections.forEach((c, i, l) => naht(c, l[i - 1], l[i + 1]));
  }
}
// (die dritte Art, hinter der letzten Ausfahrt vor dem Ziel, ist erst geplant, wenn sie nahe ist)
M.xxl.target('Alsdorf');
for (let k = 0; k < 400 && fertig.size < 3; k++) {
  W.step(200, 30);
  W.xxl.trip.cur.sections.forEach((c, i, l) => naht(c, l[i - 1], l[i + 1]));
}
ok(fertig.size === 3, `Nur ${fertig.size} Arten von Einmündungen gefunden`);
ok(orte >= 16, `Nur ${orte} der Stellen gefunden`);
ok(ueber > 1000 && frei > 1000, `Zu wenig gefunden: ${ueber.toFixed(0)} m² Fahrbahn über Fahrbahn, ${frei.toFixed(0)} m² tieferer Asphalt frei`);
// (am Ende der Autobahn liegt der 8 cm breite Rand der Rampe frei, der sonst unter ihr steckt: 1,2 m² je Stelle)
for (const [was, e] of [...summe].sort()) ok(e.m2 < (/Bankett/.test(was) ? 1.5 : 1), `${was}, ${e.m2.toFixed(1)} m² (zuerst ${e.stelle})`);
console.log(`belag-test: ${checks} Prüfungen an ${orte} Stellen, ${ueber.toFixed(0)} m² Fahrbahn über Fahrbahn, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

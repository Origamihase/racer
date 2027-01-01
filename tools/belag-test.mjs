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
// 4. Keine Ecke einer Fahrbahn oder eines Banketts liegt mitten auf der Kante des Nachbarn. Die Straße biegt sich erst in der
//    Grafikkarte, zwischen verschiedenen Ecken bliebe eine Ritze, in der für ein Bild der Boden aufblitzt (bei London waren es
//    in 23 Bildern hintereinander zusammen 1.858 Bildpunkte).
// 5. Im Bogen einer Ausfahrt und einer Auffahrt steht kein Leitpfosten auf dem Asphalt, wo auch immer die Gabelung liegt (sie
//    stehen alle 50 m der Strecke): Hinter etwa jeder vierten Ausfahrt stand einer mitten auf der Sperrfläche (31.12.2026).
// 6. Endet die Autobahn an der Ausfahrt, bleibt hinter ihrem Ende neben der Rampe kein Asphalt liegen: Der Keil zwischen beiden
//    stand dort als Dreieck mit abgeschnittenen Kanten in der Wiese, 25 m lang und bis 6 m breit (31.12.2026).
import { makeWorld, THREE } from './lib/xxlwelt.mjs';
import { installDebug } from '../src/world/xxl/debug.js';
import { neighbours } from '../src/world/xxl/plan.js';
import { buildPiece, crossSection, curveShift, stubOf } from '../src/world/xxl/roadkit.js';
import { R_SAG } from '../src/game/course.js';
import { J } from '../src/game/trip.js';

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
    if (d.flaeche > 1e-6) out.push(d);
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
  // (ohne die Autobahn, sie teilt ihr Netz selbst und hat an ihrem Rand einen Streifen darunter, und ohne Brücken über uns)
  naehte(ort, [...strassen, ...gras].filter((d) => d.o !== W.road.road && d.o.material !== W.road.grassMat && d.every((e) => Math.abs(e[1]) < RAUM)));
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
// 4. Kanten ohne Gegenstück mit denselben Ecken; liegen zwei davon aufeinander, ist ihre Naht verschieden geteilt
const BOGEN = 110; // engster Radius einer Straße (course.js)
const offeneNaehte = new Map(); // zwischen wem → wo zuerst
let kantenzahl = 0;
function naehte(ort, netze) {
  const offen = new Map();
  const name = (q) => q.map((c) => Math.round(c * 5000)).join(' ');
  for (const d of netze) {
    const [p, q, r] = d;
    const e = (q[0] - p[0]) * (r[2] - p[2]) > (q[2] - p[2]) * (r[0] - p[0]) ? [p, q, r] : [p, r, q]; // alle gleich herum
    for (let i = 0; i < 3; i++) {
      const [a, b] = [e[i], e[(i + 1) % 3]];
      kantenzahl++;
      if (offen.get(`${name(b)}|${name(a)}`)?.pop()) continue;
      const k = `${name(a)}|${name(b)}`;
      if (!offen.has(k)) offen.set(k, []);
      offen.get(k).push({ a, b, o: d.o });
    }
  }
  const raster = new Map();
  for (const e of [...offen.values()].flat()) for (let z = Math.floor(Math.min(e.a[2], e.b[2])); z <= Math.max(e.a[2], e.b[2]); z++) {
    if (!raster.has(z)) raster.set(z, []);
    raster.get(z).push(e);
  }
  for (const [z, liste] of raster) for (const e of liste) for (const f of liste) {
    if (f === e || z !== Math.floor(Math.min(e.a[2], e.b[2]))) continue;
    const [dx, dz] = [e.b[0] - e.a[0], e.b[2] - e.a[2]];
    const L = Math.hypot(dx, dz);
    const lage = (q) => [((q[0] - e.a[0]) * dx + (q[2] - e.a[2]) * dz) / L, Math.abs((q[0] - e.a[0]) * dz - (q[2] - e.a[2]) * dx) / L, Math.abs(q[1] - e.a[1])];
    const [[ta, qa, ha], [tb, qb, hb]] = [f.a, f.b].map(lage);
    // auf derselben Geraden, gleich hoch, entgegengesetzt, mindestens 2 cm nebeneinander
    if (Math.max(qa, qb, ha, hb) > 0.002 || Math.min(ta, L) - Math.max(tb, 0) < 0.02) continue;
    // so weit klafft es im engsten Bogen; quer zur Fahrt bleibt die Kante gerade, dort trennt beide nur die Rundung
    const mm = Math.max(...[ta, tb].filter((t) => t > 0 && t < L).map((t) => (t * (L - t) * (dz / L) ** 2 * 1000) / (2 * BOGEN)), 0);
    const quer = Math.abs(dz) < 0.02 * L && ![e, f].some((k) => k.o.material === mats.grass); // (Gras neben Gras: Dort sieht man nur dasselbe Grün)
    const was = [wo(e.o), wo(f.o)].sort().join(' und ');
    if ((mm > 1 || quer) && !offeneNaehte.has(was)) offeneNaehte.set(was, `${ort}: ${(-e.a[2]).toFixed(1)} m voraus, ${quer ? 'quer' : `${mm.toFixed(1)} mm`}`);
  }
}
// 3. Kanten der Dreiecke auf unserem Rand, von rechts (unsere Straße) und von links (die einmündende)
const fertig = new Set();
function naht(sec, prev, next) {
  const st = stubOf(sec, prev, next);
  const art = st && `${sec.kind} ${sec.profile} ${st.at}`;
  if (!st || fertig.has(art)) return;
  fertig.add(art);
  const [a, b] = [Math.max(sec.s0, st.a - 12), Math.min(sec.s1, st.b + 12)];
  // auch wenn mitten in der Mündung oder ihrer Ausrundung ein Stück Straße endet, genau an einer Stützstelle oder knapp daneben
  const grenzen = [st.s + 1, st.s - 1.3, st.a + 1.7, st.b - 1.7, st.cut, ...st.rand.flatMap((m) => [m - 0.005, m - 0.003, m, m + 0.003, m + 0.005])].filter((g) => g > a + 1 && g < b - 1);
  for (const grenze of [null, ...grenzen]) {
    const kanten = { rechts: new Set(), links: new Set() };
    for (const [von, bis] of grenze === null ? [[a, b]] : [[a, grenze], [grenze, b]]) {
      buildPiece(mats, sec, prev, next, von, bis, false).traverse((o) => {
        if (o.material !== mats.asphalt) return;
        for (const d of dreiecke(o)) for (let i = 0; i < 3; i++) {
          const [p, q, r] = [d[i], d[(i + 1) % 3], d[(i + 2) % 3]].map(([x, , z]) => ({ x, s: -z }));
          const rand = (p.s + q.s) / 2 < st.cut ? st.near : st.far;
          if (Math.abs(p.x - rand) > 1e-4 || Math.abs(q.x - rand) > 1e-4) continue;
          const [von, bis] = [p.s, q.s].sort((u, w) => u - w);
          if (von < st.a - 0.006 || bis > st.b + 0.006 || bis < st.a + 0.006 || von > st.b - 0.006) continue; // (davor und dahinter ist sie nicht mehr da)
          kanten[r.x > rand ? 'rechts' : 'links'].add([von, bis].map((s) => s.toFixed(3)).join(' bis '));
        }
      });
    }
    const [re, li] = [kanten.rechts, kanten.links].map((k) => [...k].sort().join(', '));
    ok(kanten.rechts.size >= 7 && re === li, `Einmündung ${art}${grenze === null ? '' : `, geteilt ${(grenze - st.a).toFixed(3)} m nach ihrem Anfang`}: Unser Rand hat die Kanten ${re}, die einmündende Straße ${li}`);
  }
}

// 5. Dieselbe Ausfahrt und dieselbe Auffahrt, Meter für Meter verschoben: Wo stehen die Leitpfosten (roadkit.js delineator, am
//    weißen Kopf in 1,07 m Höhe zu erkennen), und liegt dort Asphalt?
const pfosten = new Map(); // Ausfahrt, Auffahrt → so viele Leitpfosten angesehen
function leitpfosten(sec, prev, next) {
  const art = { 'ramp exit': 'Ausfahrt', 'auf merge': 'Auffahrt' }[`${sec.kind} ${sec.link?.type}`];
  if (!art || pfosten.has(art)) return;
  pfosten.set(art, 0);
  for (let d = 0; d < 50; d++) {
    const link = { ...sec.link, s: sec.link.s + d };
    const q = { ...sec, s0: sec.s0 + d, s1: sec.s1 + d, link };
    const [a, b] = art === 'Ausfahrt' ? [link.s, link.s + J.cap] : [link.s - J.cap, link.s];
    const [asphalt, koepfe] = [[], new Map()];
    const stueck = buildPiece(mats, q, prev, next, a, b, true);
    stueck.traverse((o) => {
      if (o.material === mats.asphalt || o.material === mats.asphaltUnder) asphalt.push(...dreiecke(o));
      const P = o.material === mats.solid && o.geometry.attributes.position;
      for (let i = 0; P && i < P.count; i++) if (Math.abs(P.getY(i) - 1.07) < 0.004) {
        const u = Math.abs(Math.round((a - P.getZ(i)) / 50) * 50 - link.s);
        const wer = `${P.getX(i) > J.L0 + curveShift(u) ? 'rechts' : 'links'} steht ${u.toFixed(0)} m von der Gabelung`;
        koepfe.set(wer, [...(koepfe.get(wer) ?? []), [P.getX(i), P.getZ(i) - a]]);
      }
    });
    const boden = karte(asphalt);
    for (const [wer, ecken] of koepfe) {
      pfosten.set(art, pfosten.get(art) + 1);
      ok(!ecken.some(([x, z]) => boden(x, z).length), `${art}: Ein Leitpfosten ${wer} auf dem Asphalt`);
    }
  }
}

// 6. Asphalt links vom Rand der Rampe, ab J.endCap hinter der Gabelung (dort hört die Fahrbahn einer Autobahn auf, die endet)
let keil = null; // m² [wo die Autobahn weitergeht, wo sie endet]
function autobahnende(sec, prev, next) {
  if (keil || sec.kind !== 'ramp' || sec.link?.type !== 'exit' || !prev?.fork) return;
  const s0 = sec.link.s;
  keil = [false, true].map((forced) => {
    let m2 = 0;
    buildPiece(mats, sec, { ...prev, fork: { ...prev.fork, forced } }, next, s0, s0 + J.cap, true).traverse((o) => {
      if (o.material === mats.asphalt || o.material === mats.asphaltUnder) for (const d of dreiecke(o)) {
        const [x, s] = [0, 2].map((k) => (d[0][k] + d[1][k] + d[2][k]) / 3).map((q, k) => (k ? -q : q));
        if (s > s0 + J.endCap && x < crossSection(sec, prev, next, s, {}).aL + curveShift(s - s0) - 0.05) m2 += d.flaeche;
      }
    });
    return m2;
  });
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
    for (const { path } of W.xxl.trip.paths()) for (const c of path.sections) {
      const { prev, next } = neighbours(path, c);
      leitpfosten(c, prev, next);
      autobahnende(c, prev, next);
    }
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
ok(keil?.[0] > 40 && keil[1] < 0.05, `Neben der Rampe liegen ab ${J.endCap} m hinter der Gabelung ${keil?.[0].toFixed(1)} m² Asphalt (soll: mehr als 40, die Sperrfläche), hinter dem Ende einer Autobahn ${keil?.[1].toFixed(1)} m² (soll: keiner)`);
for (const art of ['Ausfahrt', 'Auffahrt']) ok(pfosten.get(art) > 80, `${art}: nur ${pfosten.get(art)} Leitpfosten angesehen`);
ok(ueber > 1000 && frei > 1000, `Zu wenig gefunden: ${ueber.toFixed(0)} m² Fahrbahn über Fahrbahn, ${frei.toFixed(0)} m² tieferer Asphalt frei`);
ok(kantenzahl > 2e5, `Nur ${kantenzahl} Kanten angesehen`);
for (const [was, stelle] of offeneNaehte) ok(false, `${was}: Naht verschieden geteilt (zuerst ${stelle})`);
// (am Ende der Autobahn liegt der 8 cm breite Rand der Rampe frei, der sonst unter ihr steckt: 1,2 m² je Stelle)
for (const [was, e] of [...summe].sort()) ok(e.m2 < (/Bankett/.test(was) ? 1.5 : 1), `${was}, ${e.m2.toFixed(1)} m² (zuerst ${e.stelle})`);
console.log(`belag-test: ${checks} Prüfungen an ${orte} Stellen, ${ueber.toFixed(0)} m² Fahrbahn über Fahrbahn, ${kantenzahl} Kanten, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

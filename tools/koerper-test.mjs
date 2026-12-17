// Ganze Körper in der gebogenen Welt (src/curve.js KOERPER): Häuser, Dächer und Bäume sinken hinter Schleifen und
// schrumpfen tief innen in engen Kurven als Ganzes um ihren Fuß, statt je Eckpunkt verschieden (Testfahrt 17.12.2026:
// „Hier fallen Häuser im Hintergrund in eine Schlucht, wenn man weiterfährt“ – an einer Schleife kippte ein Haus,
// Schornstein und Gaube schwebten daneben).
//   node tools/koerper-test.mjs   (Teil von npm test)
//
// Geprüft wird
//  1. die Abkürzung im Shader (cwKoerper): Sie fragt den Fuß nur nahe der beiden Stellen ab. Für jeden Punkt bis
//     KOERPER · 0,8 vom Fuß, an dem sie nicht fragt, müssen Fuß und Punkt beide gar nicht sinken und nicht schrumpfen –
//     sonst kippte der Körper dort doch. Über Tabellen mit der Schleife des Kleeblatts (270°), engen Landstraßen und
//     dem Endlos-Kurs, auf einem Gitter bis 1500 m neben der Straße.
//  2. dass auf gewöhnlichen Straßen fast nie gefragt wird (die Abfrage kostet im Vertex-Shader eine zweite Bahn).
//  3. die Shader: curveWorld und curveWorldN rufen cwKoerper, Instanzen setzen ihren Fuß, Ortsstücke lesen cwFussA.
//  4. composeGeo (kit/citycore.js): kleine Bausteine tragen ihren Fuß (um CURVE_FUSS versetzt), große keinen, und
//     vorab verschmolzene Stücke (Stadttiefe) behalten die Füße ihrer Häuser.
import * as THREE from 'three';
import { Course, PROBE_MARKS } from '../src/game/course.js';
import { curveTable, curveAt, curveOffset, curveShrink, CURVE_N, CURVE_D0, CURVE_DS, CURVE_GLSL, CURVE_FOLD, CURVE_U0, CURVE_KOERPER, CURVE_FUSS } from '../src/curve.js';
import { composeGeo } from '../src/world/kit/citycore.js';

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    if (fails <= 30) console.log('FEHLER:', msg);
  }
};
const fix = (v, n = 2) => v.toFixed(n).replace('.', ',');

const F = CURVE_FOLD;
const R = CURVE_KOERPER;
const sink = (d, X, Z) => {
  if (d < F.d) return 0;
  const t = Math.min(Math.max((Math.hypot(X, Z) - F.lo * d) / ((F.hi - F.lo) * d), 0), 1);
  return F.sink * (1 - t * t * (3 - 2 * t));
};
const fr = { x: 0, z: 0, th: 0, y: 0, k: 0, dk: 0, xr: 0, g: 0 };
/** Lage, Höhenfaktor und Absinken eines Punkts (x, d) wie im Shader. */
function punkt(x, d) {
  const c = curveAt(d, fr);
  const f = curveOffset(x, c.k, c.xr);
  const X = c.x + f * Math.cos(c.th);
  const Z = c.z - f * Math.sin(c.th);
  return { X, Z, k: c.k, dk: c.dk, xr: c.xr, fx: curveShrink(x, c.k, c.xr), sk: sink(d, X, Z) };
}
/** Die Abkürzung aus cwKoerper (CURVE_GLSL): fragt der Punkt (x, d) mit dem Fuß (xa, da) diesen ab? */
function fragt(x, d, p, xa, da) {
  const r = R * (2 + Math.abs((x - p.xr) * p.k));
  const fold = d > F.d - R && Math.hypot(p.X, p.Z) < F.hi * (d + R) + r;
  // kappa und Bezugslinie am Fuß gerade zwischen zwei Stützstellen (Zeile 1 der Tabelle), jenseits der Tabelle gerade
  const D = curveTable.data;
  const u = (da - CURVE_D0) / CURVE_DS;
  const j = Math.min(Math.max(Math.floor(u), 0), CURVE_N - 2);
  const t = Math.min(Math.max(u - j, 0), 1);
  const a1 = (CURVE_N + j) * 4;
  const ka = u - j === t ? D[a1] + (D[a1 + 4] - D[a1]) * t : 0;
  const xra = D[a1 + 1] + (D[a1 + 5] - D[a1 + 1]) * t;
  const innen = p.fx < 1 || (xra - xa) * ka > CURVE_U0;
  return fold || innen;
}

// --- 1. und 2.: die Abkürzung -------------------------------------------------------------------------------------
const XS = [-700, -600, -500, -420, -300, -200, -140, -90, -60, -35, -18, -9, 0, 9, 18, 35, 60, 90, 140, 200, 300, 420, 500, 600, 700];
const RING = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * 2 * Math.PI;
  for (const r of [0.4, 0.8]) RING.push([Math.cos(a) * R * r, Math.sin(a) * R * r]);
}
const stat = { zerrissen: 0, koerper: 0, punkte: 0, gefragt: 0, verpasst: 0, schlimmst: 0, wo: '' };
function pruefe(label, zaehlen) {
  let gefragt = 0;
  let punkte = 0;
  for (let d = 0; d <= 3300; d += 11.3) {
    for (const x0 of XS) {
      const fuss = punkt(x0, d);
      if (zaehlen) stat.koerper++;
      for (const [dx, dz] of RING) {
        const x = x0 + dx;
        const dd = d + dz;
        const p = punkt(x, dd);
        punkte++;
        if (fragt(x, dd, p, x0, d)) {
          gefragt++;
          continue;
        }
        // nicht gefragt: Dann gilt der Punkt für sich, und er muss wie sein Fuß weder sinken noch schrumpfen. Ausgenommen
        // Körper, die schon das Biegen zerreißt (am Ende des Übergangs einer Schleife liegen 20 m längs 700 m neben der
        // Straße mehrere hundert Meter auseinander): Für sie gibt es keine aufrechte Form, die Abkürzung ändert daran nichts
        if (Math.hypot(p.X - fuss.X, p.Z - fuss.Z) > 3 * Math.hypot(dx, dz)) {
          stat.zerrissen++;
          continue;
        }
        const fehl = Math.max(fuss.sk, p.sk, (1 - fuss.fx) * 10, (1 - p.fx) * 10);
        if (fehl > 0.01) {
          stat.verpasst++;
          if (fehl > stat.schlimmst) {
            stat.schlimmst = fehl;
            stat.wo = `${label}: Fuß x ${x0}, d ${fix(d, 0)}; Punkt ${fix(dx, 1)} | ${fix(dz, 1)} daneben (Fuß sinkt ${fix(fuss.sk)} m, Faktor ${fix(fuss.fx, 3)}; Punkt ${fix(p.sk)} m, ${fix(p.fx, 3)})`;
          }
        }
      }
    }
  }
  stat.punkte += punkte;
  stat.gefragt += gefragt;
  return gefragt / punkte;
}

{
  const c = new Course();
  c.mode = 'probe';
  c.resetVirtual('probe');
  const stellen = [];
  for (let s = PROBE_MARKS.Schleife; s < PROBE_MARKS.Schleife + 1400; s += 100) stellen.push(['Schleife', s]);
  for (let s = PROBE_MARKS['Landstraße']; s < PROBE_MARKS['Landstraße'] + 2000; s += 150) stellen.push(['Landstraße', s]);
  for (const s of [PROBE_MARKS['Enge Kurve'] + 300, PROBE_MARKS['S-Kurve'] + 200]) stellen.push(['Autobahn', s]);
  let sinkt = 0;
  for (const [name, s] of stellen) {
    c.fill(null, s, curveTable);
    pruefe(`Kurvenprobe ${name} bei ${s}`, true);
    // (die Prüfung muss die Stellen auch treffen: Hinter der Schleife sinkt tatsächlich etwas)
    if (name === 'Schleife') for (let d = 250; d < 1600; d += 25) for (const x of XS) if (punkt(x, d).sk > 1) sinkt++;
  }
  ok(sinkt > 50, `Schleife: Hinter der Schleife sinkt nichts (${sinkt} Punkte), die Prüfung träfe die Rückfaltung nicht`);
}
let anteil = 0;
{
  // Endlos-Kurs (Autobahn): Hier soll die Abfrage fast nie nötig sein
  const a = new Course();
  let n = 0;
  for (let s = 0; s < 24000; s += 4) {
    a.fill(null, s, curveTable, 4 / 38);
    if (s % 3000 === 0 && s > 0) {
      anteil += pruefe('Endlos-Kurs bei ' + s, false);
      n++;
    }
  }
  anteil /= n;
}
ok(stat.verpasst === 0, `Abkürzung verpasst ${stat.verpasst} Punkte, am schlimmsten ${stat.wo}`);
ok(anteil < 0.02, `auf der Autobahn fragen ${fix(anteil * 100, 1)} % der Punkte ihren Fuß ab (höchstens 2 %)`);

// --- 3. Die Shader ------------------------------------------------------------------------------------------------
ok((CURVE_GLSL.match(/if \(cwStarr\) cwKoerper\(w, p, k, xr, fx, sk\);/g) || []).length === 1, 'curveWorld ruft cwKoerper nicht');
ok(/cwKoerper\(w, p, k, xr, fx, sk\);\s*if \(fx != fx0\)/.test(CURVE_GLSL), 'curveWorldN ruft cwKoerper nicht');
{
  // die Tiefen-Materialien der Schatten sind wie jedes gebogene Material gepatcht (curve.js patchVertex)
  const v = THREE.ShaderLib.depth.vertexShader;
  ok(v.includes('cwFuss = modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );') && v.includes('cwStarr = true;'), 'Instanzen setzen ihren Fuß nicht (PROJECT)');
  ok(v.includes('attribute vec2 cwFussA;') && v.includes('cwFussA.x > 0.5 * CW_FUSS'), 'Ortsstücke lesen cwFussA nicht (PROJECT)');
}

// --- 4. composeGeo --------------------------------------------------------------------------------------------------
{
  const box = (w, h, d) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0).toNonIndexed();
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    return g;
  };
  const bau = (g) => ({ fixed: g, info: { kind: 'haus' } });
  const klein = { g: bau(box(10, 8, 12)), x: 30, y: 0, z: -40, ry: 0.5 };
  const gross = { g: bau(box(60, 0.2, 60)), x: -20, y: 0, z: -10 };
  const geo = composeGeo([klein, gross]).matte;
  const A = geo.attributes.cwFussA;
  ok(!!A && A.itemSize === 2, 'composeGeo: kein Attribut cwFussA');
  const nK = klein.g.fixed.attributes.position.count;
  let kleinOk = true;
  let grossOk = true;
  // (geteilte Ecken: die Reihenfolge der Bausteine bleibt, die Ecken je Baustein werden weniger)
  for (let i = 0; i < A.count; i++) {
    const x = A.getX(i);
    const z = A.getY(i);
    const imKleinen = geo.attributes.position.getY(i) > 0.21 || (Math.abs(geo.attributes.position.getX(i) - 30) < 9 && Math.abs(geo.attributes.position.getZ(i) + 40) < 9);
    if (imKleinen) kleinOk &&= Math.abs(x - CURVE_FUSS - 30) < 0.01 && Math.abs(z + 40) < 0.01;
    else grossOk &&= x === 0 && z === 0;
  }
  ok(nK > 0 && kleinOk, 'composeGeo: das Haus trägt nicht seinen Fuß (30 | −40)');
  ok(grossOk, 'composeGeo: ein Platz von 60 m trägt einen Fuß (er soll sich je Punkt mit dem Boden biegen)');
  // vorab verschmolzen (Stadttiefe, kit/city.js): die Füße der Häuser bleiben, mitgedreht und verschoben
  const vorab = composeGeo([{ g: bau(box(8, 6, 8)), x: 5, y: 0, z: 7 }]);
  const tief = composeGeo([{ g: { fixed: vorab.matte, info: { kind: 'tiefe' } }, x: 100, y: 0, z: 0, ry: Math.PI / 2 }]).matte.attributes.cwFussA;
  // gedreht um 90°: (5 | 7) → (5 · cos + 7 · sin | −5 · sin + 7 · cos) = (7 | −5)
  let tiefOk = tief.count > 0;
  for (let i = 0; i < tief.count; i++) tiefOk &&= Math.abs(tief.getX(i) - CURVE_FUSS - 107) < 0.01 && Math.abs(tief.getY(i) + 5) < 0.01;
  ok(tiefOk, 'composeGeo: vorab verschmolzene Häuser verlieren ihren Fuß');
}

console.log(`Körper: ${stat.koerper} Füße mit je ${RING.length} Punkten auf Schleife, Landstraße und Autobahn; Abkürzung fragt ${fix((stat.gefragt / stat.punkte) * 100, 1)} % ab, auf der Autobahn ${fix(anteil * 100, 2)} %; ${stat.zerrissen} Punkte zerreißt schon das Biegen`);
if (fails) {
  console.log(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');

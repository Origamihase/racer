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
//  5. Steife Körper (CURVE_STEIF; Testfahrt 24.12.2026: „Die Fenster dieser Kirchen auf der linken Seite flimmern - auch bei
//     Stillstand“): Häuser und Kirchen der Dörfer biegen sich nicht mit der Straße. Die Wand eines Kirchenschiffs hat nur an
//     ihren Enden Ecken und blieb gerade, die Fenster davor folgten der Kurve und steckten in ihr. Geprüft: Der Shader
//     (cwGanz, hier aus seinem Text gerechnet) und sein Zwilling curvePoint(v, fuss) legen jeden Punkt an dieselbe Stelle,
//     alle Abstände im Haus bleiben, seine Mitte steht, wo sie stand, und jedes Haus und jede Kirche trägt das Kennzeichen.
import * as THREE from 'three';
import { Course, PROBE_MARKS } from '../src/game/course.js';
import { curveTable, curveAt, curvePoint, curveOffset, curveShrink, CURVE_N, CURVE_DS, CURVE_GLSL, CURVE_FOLD, CURVE_U0, CURVE_KOERPER, CURVE_FUSS, CURVE_STEIF } from '../src/curve.js';
import { composeGeo } from '../src/world/kit/citycore.js';
import { BAUTEN, dorfbaute } from '../src/world/kit/dorfbauten.js';
import { GARTEN } from '../src/world/kit/dorfgarten.js';
import { rechner } from './lib/glsl.mjs';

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
  const u = (da - curveTable.d0) / CURVE_DS;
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

// --- 5. Steife Körper -----------------------------------------------------------------------------------------------
let tief = 0;
{
  const ENG = Number(/#define CW_ENG ([\d.]+)/.exec(CURVE_GLSL)[1]);
  ok((CURVE_GLSL.match(/vec4 a = cwSteif \? cwFuss : w;/g) || []).length === 2, 'curveWorld und curveWorldN fragen die Bahn eines steifen Körpers nicht an seinem Fuß ab');
  ok((CURVE_GLSL.match(/return cwGanz\(w, p, th, Y - sk, g, fx, 1\.0 \+ \(f - xr\) \* k\);/g) || []).length === 2, 'curveWorld und curveWorldN legen einen steifen Körper nicht im Ganzen hin (cwGanz)');
  for (const [name, { vertexShader: v }] of [['Tiefe', THREE.ShaderLib.depth], ['Abstand', THREE.ShaderLib.distance]]) {
    ok(v.includes('attribute float cwSteifA;') && v.includes('cwSteif = cwSteifA > 1.5;'), `${name}: Instanzen lesen cwSteifA nicht (PROJECT), ihr Schatten böge sich, sie selbst nicht`);
  }
  ok(CURVE_STEIF > 1.5, 'CURVE_STEIF gälte im Shader nicht als steif');
  const ganz = rechner(CURVE_GLSL, 'cwGanz');
  // ein Kirchenschiff von 20 m, Fuß in der Mitte, neben Kurven, wie sie an einer Landstraße vorkommen und enger
  let [n, schlimm, abstand, mitte] = [0, 0, 0, 0];
  const V = () => new THREE.Vector3();
  for (const R0 of [90, 110, 180, 300, 600]) for (const sinn of [-1, 1]) for (const g of [0, 0.06]) {
    // eine Bahn mit fester Krümmung und Steigung ab d = 0, wie course.fill sie schreibt
    const k = sinn / R0;
    curveTable.flat();
    for (let j = 0, x = 0, z = 0, th = 0; j < CURVE_N; j++) {
      const d = curveTable.d0 + j * CURVE_DS;
      if (d <= 0) curveTable.set(j, 0, -d, 0, 0, d < 0 ? 0 : k, 0, g);
      else {
        const m = th + (k * CURVE_DS) / 2;
        x -= Math.sin(m) * CURVE_DS;
        z -= Math.cos(m) * CURVE_DS;
        th += k * CURVE_DS;
        curveTable.set(j, x, z, th, g * d, k, 0, g);
      }
    }
    for (const x of [-70, -28, 28, 70]) for (const d of [60, 143]) {
      const F = V().set(x, 0.1, -d);
      const c = curveAt(d, {});
      const f = curveOffset(F.x, c.k, c.xr);
      const fx = curveShrink(F.x, c.k, c.xr);
      const p = [c.x + f * Math.cos(c.th), c.z - f * Math.sin(c.th)];
      const m = Math.min(fx, (1 + (f - c.xr) * c.k) / ENG);
      const bild = (q) => curvePoint(V().copy(q), F);
      const E = [];
      for (const dx of [-5, 0, 5]) for (const y of [0, 6, 20]) for (const dz of [-10, -4, 0, 4, 10]) E.push(V().set(x + dx, 0.1 + y, -d + dz));
      for (const q of E) {
        const G = ganz({ cwFuss: [F.x, F.y, F.z, 1], CW_ENG: ENG }, [q.x, q.y, q.z, 1], p, c.th, c.y - sink(d, ...p), c.g, fx, 1 + (f - c.xr) * c.k);
        const C = bild(q);
        schlimm = Math.max(schlimm, Math.hypot(G[0] - C.x, G[1] - C.y, G[2] - C.z));
        n++;
      }
      // waagrecht bleibt jeder Abstand, mal dem Maß m, um das ein Haus an einer sehr engen Stelle im Ganzen kleiner ist
      for (let i = 1; i < E.length; i++) {
        const [P, Q] = [bild(E[i]), bild(E[0])];
        abstand = Math.max(abstand, Math.abs(Math.hypot(P.x - Q.x, P.z - Q.z) - m * Math.hypot(E[i].x - E[0].x, E[i].z - E[0].z)));
      }
      mitte = Math.max(mitte, bild(F).distanceTo(curvePoint(V().copy(F))));
      // Gegenprobe: gebogen steckt das mittlere Fenster (1,5 cm vor der Wand) in einer Kurve hinter der Wand
      if (R0 === 300 && x === -28 && sinn < 0) {
        const wand = [-10, 10].map((dz) => curvePoint(V().set(x + 5, 3, -d + dz)));
        const fenster = curvePoint(V().set(x + 5.015, 3, -d));
        const t = V().subVectors(wand[1], wand[0]).normalize();
        const quer = V().subVectors(fenster, wand[0]);
        const vorn = V().subVectors(curvePoint(V().set(x + 6, 3, -d)), fenster).normalize();
        tief = Math.max(tief, -quer.addScaledVector(t, -quer.dot(t)).dot(vorn));
      }
    }
  }
  curveTable.flat();
  ok(n > 2000 && schlimm < 1e-6, `Shader und curvePoint legen einen steifen Körper verschieden hin (bis ${fix(schlimm, 4)} m)`);
  ok(abstand < 1e-6, `ein steifer Körper verzieht sich in der Kurve (bis ${fix(abstand, 3)} m)`);
  ok(mitte < 1e-6, `ein steifer Körper steht nicht mehr, wo sein Fuß steht (${fix(mitte, 3)} m daneben)`);
  ok(tief > 0.1, `Gegenprobe: gebogen müsste das Fenster in der Wand stecken (${fix(tief, 3)} m)`);
  // wer es ist: jedes Haus und jede Kirche der Dörfer, aber kein Zaun (Stück schließt an Stück)
  for (const name of ['siedlungshaus', 'fachwerkhof', 'schieferspitze', 'zwiebelturm', 'campanile']) {
    const { attributes, userData } = dorfbaute(name);
    const A = attributes.cwSteifA;
    let weit = 0;
    for (let i = 0; i < attributes.position.count; i++) weit = Math.max(weit, Math.hypot(attributes.position.getX(i), attributes.position.getZ(i)));
    ok(A && A.count === attributes.position.count && A.array.every((v) => v === CURVE_STEIF) && Math.abs(userData.steif - weit) < 1e-6, `${name} ist kein steifer Körper`);
  }
  for (const name of ['staketen', 'hecke', 'feldsteinmauer']) ok(GARTEN[name] && !dorfbaute(name).attributes.cwSteifA, `${name} ist steif, in der Kurve klafften Lücken zwischen den Stücken`);
  ok(Object.keys(BAUTEN).length > Object.keys(GARTEN).length + 100, 'dorfbauten.js kennt keine Häuser mehr');
}

console.log(`Körper: ${stat.koerper} Füße mit je ${RING.length} Punkten auf Schleife, Landstraße und Autobahn; Abkürzung fragt ${fix((stat.gefragt / stat.punkte) * 100, 1)} % ab, auf der Autobahn ${fix(anteil * 100, 2)} %; ${stat.zerrissen} Punkte zerreißt schon das Biegen; Häuser der Dörfer steif, gebogen steckten ihre Fenster ${fix(tief * 100, 0)} cm tief in der Wand`);
if (fails) {
  console.log(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');

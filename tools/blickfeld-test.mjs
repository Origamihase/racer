// Was eine Kamera nicht sehen kann, zeichnet sie nicht (src/world/blickfeld.js, Issue 659), ohne Grafik geprüft:
//   node tools/blickfeld-test.mjs
//
// 1. Jedes Dreieck liegt ganz in einem Quader seiner Scheibe, jede Instanz ganz in einem ihrer Quader.
// 2. Ein weggelassenes Netz hat nach dem Biegen keinen Eckpunkt im Bild: lange Straßenstücke und Gruppen von Pfosten auf
//    krummen Bahnen, in gedrehten und gescherten Rahmen, von vielen Kameras aus. Und umgekehrt: Was ganz hinter der Kamera
//    liegt, fällt auch weg (sonst spart es nichts).
// 3. Ein neues oder geändertes Netz geht einmal durch, die Schattenkarte der Sonne zeichnet weiter alles, ein Durchgang im
//    anderen lässt dem äußeren seine Kamera, ein steifer Körper fällt nie weg.
// 5. Der Bildvergleich der Welt-Probe (lib/blickfeld.mjs) schlägt auch an, wenn ein Zielbild ganz fehlt, leer oder anders groß
//    ist, nennt kein unschuldiges Netz und lässt nach einem Abbruch alles so, wie es war.
// Dass die Hüllkugel eines Quaders nach dem Biegen alles fasst (curveBound), rechnet reihen-test.mjs auf erdachten und echten
// Bahnen nach. Das fertige Bild vergleicht die Welt-Probe an jedem Halt Punkt für Punkt (Prüfung 11, lib/blickfeld.mjs).
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { curveTable, curvePoint, CURVE_N as N, CURVE_DS as DS, CURVE_D0 as D0 } from '../src/curve.js';
import { leereForm } from '../src/world/kit/shapes.js';
import { RANG_PUNKTE, blickVergleich, rangVergleich } from './lib/blickfeld.mjs';
import { blickZahl, installBlickfeld, nurImBlick, nurMitReihen, scheiben, scheibenInstanzen, setBlickfeld } from '../src/world/blickfeld.js';

let checks = 0;
let failed = 0;
const ok = (wahr, text) => {
  checks++;
  if (wahr) return;
  failed++;
  console.error('✘ ' + text);
};
let a = 4711;
const wurf = () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const zw = (von, bis) => von + (bis - von) * wurf();

/** Eine Bahn: gerade bis zum Wagen, davor und dahinter Bögen mit weichen Übergängen (k in 1/m), dazu etwas Steigung. */
function bahn(kMax, gMax) {
  const K = new Float64Array(N);
  const G = new Float64Array(N);
  let [k, zk, g, zg, bis] = [0, 0, 0, 0, 0];
  for (let j = 0; j < N; j++) {
    if (j >= bis) {
      bis = j + Math.floor(zw(6, 40));
      zk = wurf() < 0.3 ? 0 : zw(-kMax, kMax);
      zg = zw(-gMax, gMax);
    }
    K[j] = k += (zk - k) * 0.35;
    G[j] = g += (zg - g) * 0.2;
  }
  const j0 = Math.round(-D0 / DS);
  const [X, Z, TH, Y] = [0, 1, 2, 3].map(() => new Float64Array(N));
  const geh = (i, j, s) => {
    TH[j] = TH[i] + (s * DS * (K[i] + K[j])) / 2;
    Y[j] = Y[i] + (s * DS * (G[i] + G[j])) / 2;
    const m = (TH[i] + TH[j]) / 2;
    X[j] = X[i] - s * DS * Math.sin(m);
    Z[j] = Z[i] - s * DS * Math.cos(m);
  };
  for (let j = j0 + 1; j < N; j++) geh(j - 1, j, 1);
  for (let j = j0 - 1; j >= 0; j--) geh(j + 1, j, -1);
  for (let j = 0; j < N; j++) curveTable.set(j, X[j], Z[j], TH[j], Y[j], K[j], 0, G[j]);
  curveTable.commit();
}

/** Ein Band wie ein Straßenstück: von z0 nach z1 (kleiner werdend), Reihen alle etwa 4 m, mit einem Vorrat dahinter. */
function band(z0, lang, x0, x1, vorrat = 0) {
  const n = Math.ceil(lang / 4);
  const pos = [];
  const idx = [];
  for (let i = 0; i <= n; i++) for (const x of [x0, x1]) pos.push(x + zw(-0.2, 0.2), zw(0, 1.2), z0 - (lang * i) / n);
  for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const zahl = idx.length;
  for (let i = 0; i < vorrat; i++) {
    idx.push(pos.length / 3, pos.length / 3 + 1, pos.length / 3 + 2);
    for (let k = 0; k < 3; k++) pos.push(9000, 9000, 9000);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (vorrat) g.setDrawRange(0, zahl);
  return g;
}
const inQuader = (Q, p) => {
  for (let o = 0; o < Q.length; o += 6) if (p.every(([x, y, z]) => x >= Q[o] && y >= Q[o + 1] && z >= Q[o + 2] && x <= Q[o + 3] && y <= Q[o + 4] && z <= Q[o + 5])) return true;
  return false;
};
/** Die Ecken aller gezeichneten Dreiecke in der geraden Welt des Netzes. */
function ecken(mesh) {
  const P = mesh.geometry.attributes.position;
  const I = mesh.geometry.index;
  const { start, count } = mesh.geometry.drawRange;
  const aus = [];
  const bis = Math.min(I ? I.count : P.count, start + count);
  for (let i = start; i < bis; i++) aus.push(new THREE.Vector3().fromBufferAttribute(P, I ? I.getX(i) : i));
  if (!mesh.isInstancedMesh) return aus;
  const M = new THREE.Matrix4();
  return Array.from({ length: mesh.count }, (_, k) => (mesh.getMatrixAt(k, M), aus.map((v) => v.clone().applyMatrix4(M)))).flat();
}

// --- 1. Quader --------------------------------------------------------------------------------------------------------
{
  let fehlt = 0;
  let zahl = 0;
  for (let n = 0; n < 40; n++) {
    const g = band(zw(-300, 300), zw(3, 1500), zw(-90, 0), zw(1, 90), n % 3 ? 0 : 5);
    const Q = scheiben(g);
    const e = ecken(new THREE.Mesh(g)).map((v) => v.toArray());
    for (let i = 0; i < e.length; i += 3) {
      zahl++;
      if (!inQuader(Q, e.slice(i, i + 3))) fehlt++;
    }
    ok(Q.every((v) => Math.abs(v) < 5000), 'Quader: Was hinter dem Zeichenbereich liegt, zählt nicht');
  }
  ok(zahl > 10000 && !fehlt, `Quader: ${fehlt} von ${zahl} Dreiecken liegen in keinem`);
  const pfosten = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.8, 0.07), undefined, 200);
  const M = new THREE.Matrix4();
  for (let i = 0; i < 200; i++) pfosten.setMatrixAt(i, M.makeRotationY(zw(0, 6)).setPosition(zw(-20, 20), zw(-1, 1), zw(-600, 90)));
  const e = ecken(pfosten).map((v) => v.toArray());
  const Q = scheibenInstanzen(pfosten);
  // (1 mm: Die Eckpunkte der Instanzen rechnet three.js in float64, die Quader stehen in float32)
  for (let o = 0; o < Q.length; o++) Q[o] += o % 6 < 3 ? -0.001 : 0.001;
  ok(e.every((p) => inQuader(Q, [p])), 'Quader: eine Instanz ragt heraus');
  ok(scheiben(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3))).length === 0, 'Quader: ein leeres Netz hat keinen');
}

// --- 2. Nichts Sichtbares fehlt ---------------------------------------------------------------------------------------
{
  const kegel = new THREE.Frustum();
  const VP = new THREE.Matrix4();
  let weg = 0;
  let da = 0;
  let falsch = 0;
  let hinten = 0;
  let hintenDa = 0;
  let gezielt = 0;
  let verfehlt = 0;
  for (let n = 0; n < 60; n++) {
    bahn([0, 0.004, 0.012, 0.03][n % 4], 0.05);
    const netze = [];
    for (let i = 0; i < 12; i++) {
      let mesh;
      if (i % 4 === 3) {
        mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.8, 0.07), undefined, 60);
        const M = new THREE.Matrix4();
        const x = zw(-30, 30);
        for (let k = 0; k < 60; k++) mesh.setMatrixAt(k, M.makeTranslation(x, 0.4, -k * 3));
      } else mesh = new THREE.Mesh(band(0, zw(10, 500), zw(-60, 0), zw(1, 60)));
      // Rahmen wie im Knotenpunkt: verschoben, manche gedreht oder geschert
      mesh.matrixAutoUpdate = false;
      mesh.matrixWorld.makeTranslation(zw(-20, 20), 0, -zw(-500, 900));
      if (i % 3 === 1) mesh.matrixWorld.multiply(new THREE.Matrix4().makeRotationY(zw(-0.6, 0.6)));
      if (i % 3 === 2) mesh.matrixWorld.multiply(new THREE.Matrix4().makeShear(0, 0, 0, 0, zw(-0.3, 0.3), 0));
      nurImBlick(mesh);
      ok(mesh.intersectsFrustum(kegel) === true, 'Ein neues Netz geht einmal durch');
      netze.push([mesh, ecken(mesh).map((v) => curvePoint(v.applyMatrix4(mesh.matrixWorld)))]);
    }
    for (let k = 0; k < 8; k++) {
      const cam = new THREE.PerspectiveCamera([58, 21, 40, 30][k % 4], [1.78, 3.4, 5.3, 1.78][k % 4], 0.3, [3200, 700, 700, 900][k % 4]);
      cam.position.set(zw(-3, 3), zw(1, 9), zw(-4, 4));
      const w = [0, Math.PI, Math.PI / 2, zw(0, 6.28)][k % 4];
      cam.lookAt(cam.position.x - 40 * Math.sin(w), cam.position.y + zw(-6, 1), cam.position.z - 40 * Math.cos(w));
      cam.updateMatrixWorld();
      kegel.setFromProjectionMatrix(VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (const [mesh, punkte] of netze) {
        const sieht = mesh.intersectsFrustum(kegel);
        const drin = punkte.some((p) => kegel.containsPoint(p));
        if (sieht) da++;
        else weg++;
        if (drin && !sieht) falsch++;
        // auf gerader Bahn ganz hinter einer Kamera, die nach vorn schaut
        if (n % 4 === 0 && k % 4 === 0 && punkte.every((p) => p.z > cam.position.z + 60)) {
          hinten++;
          if (sieht) hintenDa++;
        }
      }
      // eine Kamera, die durch ein winziges Loch genau auf einen Eckpunkt schaut: Sie sieht ihn, also muss er da sein
      for (const [mesh, punkte] of netze) {
        const p = punkte[Math.floor(wurf() * punkte.length)];
        cam.fov = 0.05;
        cam.updateProjectionMatrix();
        cam.position.set(p.x + zw(-300, 300), p.y + zw(20, 200), p.z + zw(-300, 300));
        cam.lookAt(p);
        cam.updateMatrixWorld();
        kegel.setFromProjectionMatrix(VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        if (!kegel.containsPoint(p)) continue;
        gezielt++;
        if (!mesh.intersectsFrustum(kegel)) verfehlt++;
      }
    }
  }
  ok(!falsch, `${falsch} weggelassene Netze stehen im Bild`);
  ok(gezielt > 4000 && !verfehlt, `${verfehlt} von ${gezielt} Eckpunkten, auf die eine Kamera genau schaut, fehlen`);
  ok(weg > 1000 && da > 1000, `Zu wenig geprüft: ${weg} weggelassen, ${da} gezeichnet`);
  ok(hinten > 20 && !hintenDa, `${hintenDa} von ${hinten} Netzen ganz hinter der Kamera werden trotzdem gezeichnet`);
  console.log(`  ${weg} weggelassen, ${da} gezeichnet, ${falsch} davon zu Unrecht; ${gezielt} Eckpunkte gezielt angesehen, ${verfehlt} fehlen; ${hinten} Netze ganz hinter der Kamera, ${hintenDa} trotzdem gezeichnet`);
}

// --- 3. Regeln --------------------------------------------------------------------------------------------------------
{
  bahn(0, 0);
  const cam = new THREE.PerspectiveCamera(58, 1.78, 0.3, 3200);
  cam.updateMatrixWorld();
  const kegel = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const hinten = nurImBlick(new THREE.Mesh(band(300, 200, -5, 5)));
  const fragt = () => hinten.intersectsFrustum(kegel);
  ok(hinten.frustumCulled && fragt() && !fragt() && !fragt(), 'Einmal durch, dann weg');
  hinten.geometry.attributes.position.needsUpdate = true;
  ok(fragt() && !fragt(), 'Neue Ecken: wieder einmal durch');
  hinten.geometry.setDrawRange(0, 30);
  ok(fragt() && !fragt(), 'Anderer Zeichenbereich: wieder einmal durch');
  hinten.geometry = band(300, 100, -5, 5);
  ok(fragt() && !fragt(), 'Andere Geometrie: wieder einmal durch');
  hinten.matrixWorld.makeTranslation(0, 0, -250);
  ok(fragt(), 'Verschoben ins Bild: gezeichnet');
  hinten.matrixWorld.identity();
  ok(!fragt(), 'Zurück hinter die Kamera: weg');
  kegel.alles = true;
  ok(fragt(), 'Die Schattenkarte der Sonne (alles) zeichnet es trotzdem');
  kegel.alles = false;
  setBlickfeld(false);
  ok(fragt(), 'Ausgeschaltet: gezeichnet');
  setBlickfeld(true);
  // nur ein Stück der Bahn gibt es (road.js setZones)
  const clip = new THREE.Vector2(-1e6, 1e6);
  const vorn = nurImBlick(new THREE.Mesh(band(0, 900, -5, 5)), clip);
  vorn.intersectsFrustum(kegel);
  ok(vorn.intersectsFrustum(kegel), 'Fahrbahn voraus: gezeichnet');
  clip.set(-800, -300);
  vorn.matrixWorld.makeTranslation(0, 0, -0.5); // (der Wagen fährt, die Zone wandert mit)
  ok(!vorn.intersectsFrustum(kegel), 'Fahrbahn, die hinter dem Wagen endet: weg');
  clip.set(-800, 300);
  ok(vorn.intersectsFrustum(kegel), 'Nur die Zone hat sich geändert, sonst nichts: wieder da');
  // Der Zeichenbereich wandert bei gleicher Länge (Stirnflächen der Flüsse, setReach), oder er war leer und geht wieder auf:
  // Das andere Dreieck steht im Bild, mit und ohne Liste, auch für ein zweites Netz mit derselben Form
  for (const liste of [false, true]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([180, -180].flatMap((z) => [-1, 0, z, 1, 0, z, 0, 1, z]), 3));
    if (liste) g.setIndex([0, 1, 2, 3, 4, 5]);
    const zwei = [nurImBlick(new THREE.Mesh(g)), nurImBlick(new THREE.Mesh(g))];
    const sieht = () => zwei.map((m) => [m.intersectsFrustum(kegel), m.intersectsFrustum(kegel)][1]).join();
    for (const [von, zahl, soll] of [[0, 3, false], [3, 3, true], [0, 3, false], [0, 0, false], [0, Infinity, true], [6, Infinity, false], [3, Infinity, true]]) {
      g.setDrawRange(von, zahl);
      ok(sieht() === `${soll},${soll}`, `Zeichenbereich ${von} + ${zahl}${liste ? ' mit Liste' : ''}: ${sieht()} statt ${soll}`);
    }
  }
  // Eine Instanz, deren Drehung nur Nullen auf der Diagonale hat, ist trotzdem zu sehen; auf null geschrumpft nicht
  const gedreht = nurImBlick(new THREE.InstancedMesh(new THREE.BoxGeometry(), undefined, 1));
  gedreht.setMatrixAt(0, new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, -20, 0, 0, 0, 1));
  gedreht.intersectsFrustum(kegel);
  ok(gedreht.intersectsFrustum(kegel), 'Eine gedrehte Instanz im Bild fehlt');
  gedreht.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, 0, -20));
  gedreht.instanceMatrix.needsUpdate = true;
  gedreht.intersectsFrustum(kegel);
  ok(!gedreht.intersectsFrustum(kegel), 'Eine auf null geschrumpfte Instanz wird gezeichnet');

  // steif: nie weg
  const steif = nurImBlick(new THREE.Mesh(band(300, 200, -5, 5)));
  steif.geometry.setAttribute('cwFussA', new THREE.Float32BufferAttribute(new Float32Array(steif.geometry.attributes.position.count * 2), 2));
  steif.intersectsFrustum(kegel);
  ok(steif.intersectsFrustum(kegel), 'Ein steifer Körper wird immer gezeichnet');

  // Reihen: gefragt wird mit der Kamera des Durchgangs, auch in einem Durchgang im anderen
  const gefragt = [];
  const reihe = nurMitReihen(new THREE.InstancedMesh(leereForm(), undefined, 1), (r, k) => {
    gefragt.push([r, k]);
    return false;
  });
  const [aussen, innen] = [{ n: 'außen' }, { n: 'innen' }];
  let tief = 0;
  const antwort = [];
  const renderer = {
    render(szene, kamera) {
      antwort.push(reihe.intersectsFrustum({}));
      if (kamera === aussen && !tief++) {
        renderer.render(szene, innen);
        antwort.push(reihe.intersectsFrustum({}));
      }
    },
  };
  installBlickfeld(renderer);
  ok(reihe.intersectsFrustum({}) === true && !gefragt.length, 'Ohne Durchgang wird nichts weggelassen');
  renderer.render(null, aussen);
  ok(antwort.join() === 'true,false,false' && gefragt.map(([, k]) => k.n).join() === 'innen,außen', `Durchgang im Durchgang: ${antwort} ${gefragt.map(([, k]) => k?.n)}`);
  ok(blickZahl.gefragt > 0 && blickZahl.weg > 0 && blickZahl.weg < blickZahl.gefragt, 'Der Zähler zählt');
}

// --- 4. Im Spiel ------------------------------------------------------------------------------------------------------
{
  const quelle = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  ok(/this\.sun\.shadow\.getFrustum\(\)\.alles = true/.test(quelle('world/sky.js')) && new THREE.DirectionalLight().shadow.getFrustum() instanceof THREE.Frustum, 'Die Schattenkarte der Sonne zeichnet weiter alles (world/sky.js)');
  ok(/installBlickfeld\(renderer\);/.test(quelle('main.js')), 'main.js schaltet das Blickfeld ein');
  // Was in den langen Netzen der Straße wieder auf „immer zeichnen“ steht, kostet jeden Durchgang
  for (const f of ['world/road.js', 'world/scenery.js', 'world/xxl/roadkit.js', 'world/xxl/junction.js', 'world/xxl/anschluss.js', 'world/xxl/forest.js', 'world/xxl/saum.js', 'world/xxl/ufer.js', 'world/xxl/umland.js', 'world/xxl/riverbands.js', 'world/kit/curvesigns.js']) {
    ok(!/frustumCulled = false/.test(quelle(f)), `${f}: ein Netz steht auf frustumCulled = false, dafür gibt es nurImBlick`);
  }
}

// --- 5. Der Bildvergleich der Welt-Probe ---------------------------------------------------------------------------------
{
  // Ein Spiel aus vier Netzen: Jedes färbt einen Bildpunkt jedes Zielbilds. `fehlt` lässt der Rundgang mit Weglassen weg.
  const spiel = ({ fehlt = [], stoere = () => {} } = {}) => {
    let ziel = null;
    let gang = 0;
    const netze = ['Fahrbahn', 'Laterne', 'Allee', 'Wasser'].map((name) => ({ name, parent: { name: 'Welt' }, intersectsFrustum: () => !M.blickfeld || !fehlt.includes(name) }));
    const ziele = Array.from({ length: 4 }, () => ({ samples: 4, width: 4, height: 3, texture: { type: THREE.HalfFloatType } }));
    const M = {
      THREE,
      blickfeld: true,
      blickZahl: { weg: 1, gefragt: 4 },
      scene: { traverse: (f) => netze.forEach(f) },
      renderer: {
        setRenderTarget: (z) => (ziel = z),
        readRenderTargetPixels: (z, x, y, b, h, daten) => netze.forEach((n, i) => (daten[i * 4] = n.intersectsFrustum() ? 7 : 0)),
      },
      redraw() {
        const liste = [...ziele];
        stoere(++gang, liste, M);
        for (const z of liste) M.renderer.setRenderTarget(z);
        M.renderer.setRenderTarget(null);
      },
    };
    return { M, netze, ziele, ziel: () => ziel };
  };
  const vergleiche = (S) => {
    globalThis.__MA = S.M;
    try {
      return blickVergleich(true);
    } finally {
      delete globalThis.__MA;
    }
  };
  const gut = vergleiche(spiel());
  ok(gut.ziele.length === 4 && gut.bruch === null && !gut.anders.length && !gut.schuld.length, 'Bildvergleich: Gleiche Bilder sind gleich');
  const eins = vergleiche(spiel({ fehlt: ['Allee'] }));
  ok(!eins.bruch && eins.anders.length === 4 && eins.anders[0].punkte === 1 && eins.schuld.join() === 'Allee in Welt', `Bildvergleich: Die Allee fehlt, genannt wird ${eins.schuld}`);
  const zwei = vergleiche(spiel({ fehlt: ['Fahrbahn', 'Allee'] }));
  ok(zwei.anders[0]?.punkte === 2 && !zwei.schuld.length, `Bildvergleich: Zwei Netze fehlen, genannt wird ein drittes: ${zwei.schuld}`);
  // (Durchgang 2 ist der mit Weglassen, 3 der mit allem)
  for (const [was, stoere] of [
    ['mit allem fehlt ein Zielbild', (g, l) => g === 3 && l.pop()],
    ['mit allem fehlen alle', (g, l) => g === 3 && l.splice(0)],
    ['mit Weglassen fehlt eins', (g, l) => g === 2 && l.pop()],
    ['es gibt gar keins', (g, l) => l.splice(0)],
    ['eins ist ein anderes', (g, l) => g === 3 && (l[3] = { ...l[3] })],
    ['eins liegt quer', (g, l) => g === 3 && Object.assign(l[3], { width: 3, height: 4 })],
    ['eins ist kleiner', (g, l) => g === 3 && Object.assign(l[3], { height: 2 })],
    ['eins ist leer', (g, l) => g > 1 && Object.assign(l[3], { height: 0 })],
    ['eins hat eine andere Art', (g, l) => g === 3 && (l[3].texture = { type: THREE.UnsignedByteType })],
  ]) {
    let B;
    try {
      B = vergleiche(spiel({ stoere }));
    } catch (e) {
      B = { bruch: null, fehler: e.message };
    }
    ok(typeof B.bruch === 'string', `Bildvergleich: ${was}, und er sagt es nicht${B.fehler ? ` (${B.fehler})` : ''}`);
  }
  // Bricht ein Durchgang ab, misst der nächste Halt trotzdem richtig
  for (const g of [3, 4]) {
    const S = spiel({
      fehlt: ['Allee'],
      stoere: (n) => {
        if (n === g) throw new Error('Abbruch');
      },
    });
    const vorher = [S.M.renderer.setRenderTarget, ...S.netze.map((n) => n.intersectsFrustum)];
    let brach = false;
    try {
      vergleiche(S);
    } catch {
      brach = true;
    }
    ok(brach && S.M.blickfeld === true && [S.M.renderer.setRenderTarget, ...S.netze.map((n) => n.intersectsFrustum)].every((f, i) => f === vorher[i]), `Bildvergleich: Nach einem Abbruch in Durchgang ${g} bleibt etwas verstellt`);
  }

  // Das Cockpit in beiden Reihenfolgen: `alt` ist, was der Schirm mit dem Weltbild zuerst zeigt (anders = so viele Punkte)
  const cockpit = ({ anders = 0, masse = [[16, 9], [16, 9]], bricht = 0 } = {}) => {
    const weltbild = new THREE.Mesh(leereForm(), new THREE.MeshBasicMaterial());
    weltbild.name = 'Weltbild';
    const innen = new THREE.Scene();
    innen.add(weltbild);
    let gang = 0;
    let gezeichnet = 0;
    const gl = {
      get drawingBufferWidth() {
        return masse[gang > 2 ? 1 : 0][0];
      },
      get drawingBufferHeight() {
        return masse[gang > 2 ? 1 : 0][1];
      },
      readPixels: (x, y, b, h, f, t, daten) => {
        if (gang > 2) for (let i = 0; i < anders; i++) daten[i * 4 + 1] = 9;
      },
    };
    const renderer = {
      autoClear: true,
      getContext: () => gl,
      setRenderTarget() {},
      clearDepth() {},
      render() {
        if (gang > 2 && ++gezeichnet === bricht) throw new Error('Abbruch');
      },
    };
    const M = { THREE, renderer, cockpit: { scene: innen }, redraw: () => (gang++, renderer.render(innen, null)) };
    return { M, weltbild };
  };
  const reihe = (S) => {
    globalThis.__MA = S.M;
    try {
      return rangVergleich();
    } finally {
      delete globalThis.__MA;
    }
  };
  for (const n of [0, 1, RANG_PUNKTE, RANG_PUNKTE + 1, 144]) {
    const G = reihe(cockpit({ anders: n }));
    ok(G.punkte === n && G.mal === 1 && G.bruch === null, `Reihenfolge im Cockpit: ${n} Punkte anders, gezählt ${G.punkte} (${G.bruch})`);
  }
  for (const masse of [[[16, 9], [16, 0]], [[16, 0], [16, 0]], [[0, 0], [0, 0]], [[16, 9], [9, 16]]]) {
    ok(typeof reihe(cockpit({ masse })).bruch === 'string', `Reihenfolge im Cockpit: ${masse.map((m) => m.join(' × ')).join(' gegen ')} gilt als gleich`);
  }
  for (const bricht of [1, 2]) {
    const S = cockpit({ bricht });
    const [zeichne, wurfVorher] = [S.M.renderer.render, Math.random];
    let brach = false;
    try {
      reihe(S);
    } catch {
      brach = true;
    }
    ok(brach && S.M.renderer.autoClear === true && S.weltbild.visible && S.M.renderer.render === zeichne && Math.random === wurfVorher, `Reihenfolge im Cockpit: Nach einem Abbruch beim ${bricht}. Zeichnen bleibt etwas verstellt`);
  }
}

console.log(failed ? `Blickfeld: ${failed} von ${checks} Prüfungen falsch` : `Blickfeld: ${checks} Prüfungen bestanden`);
process.exit(failed ? 1 : 0);

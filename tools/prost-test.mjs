// Prost mit Bananensaft (Ladestopp, miniAdam.js raiseBottle): Die Flasche in Mini Adams Fensterhand bleibt im Wagen.
// (Clippingfehler, Screenshot von Michael am 17.12.2026: Beim Jubeln mit der Flasche – die Faust so hoch wie beim
// Jubeln ohne Flasche, CHEER_POS – stachen Hals und grüner Deckel oben durchs Glasdach; die Flasche ragt ja noch rund
// 20 cm über die Fingerspitzen hinaus.)
// Geprüft wird im gebauten Tesla (tesla.js) über die ganze Geste, alle 100 ms:
// 1. Jeder Punkt der Flasche liegt unter der Außenhaut (ein Strahl nach oben trifft Glas, den lackierten Rahmen oder seine
//    Leisten), auch wenn die Faust wippt; in der ersten Geste dazu mit mindestens LUFT Abstand in jeder Richtung der oberen
//    Halbkugel (Dach, Frontscheibe, Seitenfenster).
// 2. Auch die Hand selbst (der gehäutete Arm) bleibt darunter.
// 3. Die Flasche steckt nicht im Kopf und nicht im Körper.
// Gegenprobe: Mit der alten Haltung (Faust bei CHEER_POS, Flasche senkrecht) und dem Dach 10 cm tiefer findet derselbe
// Prüfstand Punkte über dem Dach – er würde den Fehler also sehen. (Bis zum Umbau der Außenhaut am 23.12.2026 stach sie
// auch ohne das durch, seitdem hat Mini Adam mehr Platz über dem Kopf.)
import * as THREE from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { buildTesla } = await import('../src/models/tesla.js');
const { BOTTLE_POS, BOTTLE_TILT } = await import('../src/models/miniAdam.js');
const { GESTURES } = await import('../src/models/adamMimic.js');

const LUFT = 0.04; // Meter Abstand der Flasche zum Glas
let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
  return c;
};

const tesla = buildTesla();
const adam = tesla.adam;
tesla.root.updateMatrixWorld(true);
const v = new THREE.Vector3();
const beidseitig = (o) => {
  const m = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  m.matrixAutoUpdate = false;
  m.matrixWorld.copy(o.matrixWorld);
  return m;
};
// nur die Außenhaut rund um seinen Platz: links, über den Türen, vom Fuß der Frontscheibe bis hinter seinen Sitz
const PLATZ = new THREE.Box3(new THREE.Vector3(-1.1, 0.9, -1), new THREE.Vector3(0.15, 2, 0.75));
const kasten3 = new THREE.Box3();
const oberteil = (g) => {
  const { position } = g.attributes;
  const i = g.index.array;
  const nah = [];
  for (let k = 0; k < i.length; k += 3) {
    kasten3.makeEmpty();
    for (let d = 0; d < 3; d++) kasten3.expandByPoint(v.fromBufferAttribute(position, i[k + d]));
    if (kasten3.intersectsBox(PLATZ)) nah.push(i[k], i[k + 1], i[k + 2]);
  }
  return new THREE.BufferGeometry().setAttribute('position', position).setIndex(nah);
};
const glas = [];
let scheiben = 0;
tesla.root.traverse((o) => {
  if (!o.isMesh) return;
  if (o.material === tesla.glass) scheiben++;
  else if (!tesla.damageHooks.netze.slice(0, 2).includes(o)) return;
  glas.push(beidseitig({ geometry: oberteil(o.geometry), matrixWorld: o.matrixWorld }));
});
ok(scheiben > 0, 'Im Tesla gibt es kein Glas');
ok(glas.length === 3, `Die Außenhaut des Tesla besteht aus ${glas.length} statt 3 Netzen (Glas, Lack, Anbauteile)`);
const teil = {};
adam.root.traverse((o) => {
  if (o.isMesh) teil[o.name] = o;
});

const rc = new THREE.Raycaster();
const OBEN = new THREE.Vector3(0, 1, 0);
// Richtungen der oberen Halbkugel (goldener Winkel)
const HALB = [];
for (let k = 0; k < 16; k++) {
  const y = 1 - k / 16;
  const r = Math.sqrt(1 - y * y);
  HALB.push(new THREE.Vector3(Math.cos(k * 2.39996) * r, y, Math.sin(k * 2.39996) * r));
}
const INNEN = [OBEN, new THREE.Vector3(0.3, 0.2, 0.93).normalize(), new THREE.Vector3(-1, 0.1, 0.2).normalize()];
const flasche = () => {
  let b = null;
  adam.root.traverse((o) => {
    if (o.name === 'bananensaft') b = o;
  });
  return b;
};
const punkte = (b, fn) =>
  b.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 2) fn(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  });
const unterGlas = (p) => {
  rc.set(p, OBEN);
  rc.far = 2;
  return rc.intersectObjects(glas, false).length > 0;
};

/** Eine ganze Geste ab Zeit t0; gibt die Zahlen zurück. */
function geste(t0, luftPruefen = true) {
  adam.animate(t0, {});
  adam.raiseBottle();
  const r = { bilder: 0, ueber: 0, luft: 9, armUeber: 0, imKoerper: 0 };
  for (let t = 0; t <= GESTURES.cheer + 0.4; t += 0.1) {
    adam.animate(t0 + t, {});
    tesla.root.updateMatrixWorld(true);
    const b = flasche();
    if (!b || !b.visible) continue;
    r.bilder++;
    const koerper = [teil.headMesh, teil.torso].map(beidseitig);
    const kasten = koerper.map((k) => new THREE.Box3().setFromObject(k));
    punkte(b, (p) => {
      if (!unterGlas(p)) r.ueber++;
      if (luftPruefen) for (const d of HALB) {
        rc.set(p, d);
        rc.far = 1;
        const h = rc.intersectObjects(glas, false);
        if (h.length) r.luft = Math.min(r.luft, h[0].distance);
      }
      for (const [ki, k] of koerper.entries()) {
        if (!kasten[ki].containsPoint(p)) continue;
        let n = 0;
        for (const d of INNEN) {
          rc.set(p, d);
          rc.far = 3;
          if (rc.intersectObject(k, false).length % 2) n++;
        }
        if (n === INNEN.length) r.imKoerper++;
      }
    });
    const arm = teil.armR;
    const pos = arm.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 2) {
      arm.getVertexPosition(i, v).applyMatrix4(arm.matrixWorld);
      if (!unterGlas(v)) r.armUeber++;
    }
  }
  return r;
}

console.log('Prost mit Bananensaft im Tesla');
// mehrere Startzeiten: die Faust wippt je nach Zeit anders
for (const t0 of [10, 31.3, 77.7]) {
  const r = geste(t0, t0 === 10);
  ok(r.bilder >= 10, `Start ${t0}: Die Flasche ist nur in ${r.bilder} Bildern zu sehen`);
  ok(r.ueber === 0, `Start ${t0}: ${r.ueber} Punkte der Flasche liegen über dem Glasdach`);
  ok(r.luft >= LUFT, `Start ${t0}: Die Flasche kommt dem Glas auf ${(r.luft * 100).toFixed(1)} cm nahe (mindestens ${LUFT * 100} cm)`);
  ok(r.armUeber === 0, `Start ${t0}: ${r.armUeber} Punkte der Hand liegen über dem Glasdach`);
  ok(r.imKoerper === 0, `Start ${t0}: ${r.imKoerper} Punkte der Flasche stecken in Kopf oder Körper`);
  console.log(`  Start ${t0}: ${r.bilder} Bilder` + (r.luft < 9 ? `, kleinster Abstand zum Glas ${(r.luft * 100).toFixed(1)} cm` : ''));
}

// Gegenprobe: die alte Haltung (Faust wie beim Jubeln, Flasche senkrecht) sticht durch ein Dach, das 10 cm tiefer liegt
const neu = BOTTLE_POS.clone();
BOTTLE_POS.set(0.235, 0.84, 0.15);
flasche().rotation.set(0, 0, Math.PI);
for (const g of glas) g.matrixWorld.elements[13] -= 0.1;
const alt = geste(200, false);
ok(alt.ueber > 0, 'Gegenprobe: Mit der alten Haltung findet der Prüfstand keine Punkte über dem Dach');
console.log(`  Gegenprobe alte Haltung: ${alt.ueber} Punkte über dem Dach (erwartet > 0)`);
BOTTLE_POS.copy(neu);
for (const g of glas) g.matrixWorld.elements[13] += 0.1;
flasche().rotation.set(0, 0, Math.PI + BOTTLE_TILT);

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);

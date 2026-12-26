// Die Kontur der echten Plüschfigur (25.12.2026) auch mit offenem Mund prüfen.
// Die Rückseite der Polster liegt in der Figur. Für den Kragen zählt die sichtbare Vorderkante.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { node } from './lib/fakedom.mjs';
import { keinWuerfel } from '../src/util.js';
import { buildMiniAdam } from '../src/models/miniAdam.js';
import { FABRIC, HEAD_C, faceSdf } from '../src/models/adamSculpt.js';

globalThis.document = { createElement: node };
const a = buildMiniAdam({ curved: false });
// Die erste Figur baut die gemeinsamen Geometrien und Texturen im Tesla. Danach
// verbrauchte eine Figur in 351de4a6 für die Kennungen ihrer Teile 168 Zahlen.
const wurf = Math.random;
let anzahl = 0;
try {
  Math.random = keinWuerfel(() => { anzahl++; return wurf(); });
  for (const curved of [true, false]) {
    anzahl = 0;
    buildMiniAdam({ curved });
    assert.equal(anzahl, 168, 'Figur verschiebt den Zufall der Fahrt');
  }
} finally {
  Math.random = wurf;
}
a.setPose('stand');
a.animate(0);
a.root.updateMatrixWorld(true);
const v = new THREE.Vector3();
const mitte = new THREE.Vector3(...HEAD_C);
const mesh = (name) => a.root.getObjectByName(name);
const kopf = mesh('headMesh'), mund = mesh('jaw'), mikro = mesh('micFoam');
const punkte = (o) => Array.from({ length: o.geometry.attributes.position.count }, (_, i) => o.getVertexPosition(i, new THREE.Vector3()));
const flor = (o, i) => o.geometry.attributes.plushFuzz.getX(i);
const bart = punkte(kopf).filter((p, i) => Math.abs(flor(kopf, i) - 1.4) < 0.001);
const tief = (ps) => Math.min(...ps.map((p) => p.y)) - mitte.y;
const kinn = tief(bart.filter((p) => Math.abs(p.x) < 0.02));
const seite = tief(bart.filter((p) => Math.abs(p.x) > 0.025));
assert.ok(kinn < -0.16 && kinn >= -0.215 && kinn >= seite - 0.015, 'Kinnbart hängt vom Kiefer herunter');
// WebGLMorphtargets legt je Ecke zwei Pixel (Position und Normale) nebeneinander.
// Die Welt-Probe begrenzt die Breite, jede weitere Zahl von Zielen kostet eigene Programme.
const formen = [];
a.head.traverse((o) => {
  if (!o.morphTargetInfluences?.length) return;
  formen.push(o.name);
  const g = o.geometry;
  const pixel = g.attributes.position.count * 2;
  assert.ok(pixel <= 2352, o.name + ': Texturfeld ' + pixel + ' px, Grenze 2352 px');
  assert.equal(o.morphTargetInfluences.length, 3, 'Abweichende Zahl der Bewegungsformen bei ' + o.name);
  for (const art of ['position', 'normal']) {
    assert.equal(g.morphAttributes[art].length, 3);
    for (const ziel of g.morphAttributes[art]) assert.equal(ziel.count, g.attributes.position.count);
  }
});
assert.deepEqual(formen.sort(), ['jaw', 'stache']);
const schnurrbart = mesh('stache');
for (const art of ['position', 'normal']) {
  const ziele = schnurrbart.geometry.morphAttributes[art];
  assert.ok(ziele[0].array.some(Boolean) && ziele[1].array.some(Boolean), 'Lächeln oder Schmollen fehlt');
  assert.ok(ziele[2].array.every((v) => v === 0), 'Beim Sprechen bewegt sich der Schnurrbart mit');
}
for (const laecheln of [-1, 0, 1]) for (const auf of [0, 0.3, 0.7, 1]) {
  mund.morphTargetInfluences.splice(0, 3, Math.max(0, laecheln), Math.max(0, -laecheln), auf);
  const lippe = punkte(mund).map((p) => p.add(mund.position).sub(mitte));
  assert.ok(lippe.every((p) => p.y > -0.15), 'Hängender Bart am Unterkiefer');
  const zunge = lippe.filter((p, i) => flor(mund, i) === 0.5);
  const sichtbar = zunge.filter((p) => faceSdf(p.x, p.y, p.z) > 0);
  assert.ok(zunge.length && sichtbar.every((p) => p.y > -0.116 && p.y < -0.09), 'Zunge unter der Lippe');
  if (auf === 0) assert.equal(sichtbar.length, 0, 'Zunge bei geschlossenem Mund sichtbar');
  if (auf === 1) assert.ok(sichtbar.length, 'Zunge beim Sprechen verschwunden');
}

assert.equal(a.mic.children.length, 1, 'Griff und Mikrofonkopf aus einem Stück');
const farbe = new THREE.Color(FABRIC.cap);
const { color, plushLogo } = mikro.geometry.attributes;
const form = punkte(mikro);
assert.ok(form.every((p, i) => v.fromBufferAttribute(color, i).distanceTo(new THREE.Vector3(farbe.r, farbe.g, farbe.b)) < 0.001), 'Mikrofon nicht schwarz');
const breite = (min, max) => new THREE.Box3().setFromPoints(form.filter((p) => p.y >= min && p.y <= max)).getSize(v).x;
assert.ok(breite(0.1, 0.15) > 2 * breite(-0.04, 0.045), 'Kopf zu schmal');
assert.ok(form.some((p, i) => p.z > 0.05 && Math.abs(plushLogo.getX(i) - 0.5) < 0.1 && Math.abs(plushLogo.getY(i) - 0.5) < 0.1), 'Logo fehlt vorn');
assert.ok(v.set(0, 0, 1).transformDirection(mikro.matrixWorld).z > 0.9, 'Logo zeigt nach hinten');

// Durch mehrere Kameras pro Bild muss der Aufdruck auch nach einem Seitenblick sofort wieder da sein.
const shader = { ...THREE.ShaderLib.physical, uniforms: {} };
mikro.material.onBeforeCompile(shader);
const kamera = new THREE.PerspectiveCamera();
function druck(winkel) {
  kamera.position.set(Math.sin(winkel) * 1.75, 0.692, Math.cos(winkel) * 1.75);
  kamera.updateMatrixWorld();
  mikro.onBeforeRender(null, null, kamera);
  return shader.uniforms.plushLogoAlpha?.value ?? 1;
}
assert.equal(druck(0), 1);
assert.equal(druck(Math.PI / 2), 0, 'Gezackter weißer Rand im Profil');
assert.equal(druck(-Math.PI / 2), 0, 'Aufdruck im Gegenprofil');
assert.ok(druck(1) > 0 && druck(1) < 1, 'Logo springt statt zu verblassen');
assert.equal(druck(0), 1, 'Logo nach dem Kameraschnitt verschwunden');
const parallel = new THREE.OrthographicCamera();
parallel.position.set(0, 0, 2);
parallel.rotation.y = Math.PI / 2;
parallel.updateMatrixWorld();
mikro.onBeforeRender(null, null, parallel);
assert.equal(shader.uniforms.plushLogoAlpha.value, 0, 'Bei Parallelprojektion zählt die Blickrichtung');

let dreiecke = 0;
a.root.traverseVisible((o) => { if (o.isMesh) dreiecke += o.geometry.index.count / 3; });
assert.ok(dreiecke <= 49283, 'Standfigur teurer als vor Lauf 24');
const m = new THREE.Matrix4();
const lippe = new THREE.Vector3();
let abstand = Infinity;
for (let i = 0; i < 180; i++) {
  if (i % 60 === 0) a.setMood(['happy', 'ouch', 'joy'][i / 60], 2);
  a.animate(i / 30, { talk: 1, look: Math.sin(i / 23) });
  a.root.updateMatrixWorld(true);
  assert.deepEqual(schnurrbart.morphTargetInfluences.slice(0, 2), mund.morphTargetInfluences.slice(0, 2));
  for (const o of [kopf, mund, schnurrbart]) {
    m.copy(mikro.matrixWorld).invert().multiply(o.matrixWorld);
    for (const p of o === kopf ? bart : punkte(mund)) {
      lippe.copy(p).applyMatrix4(m);
      const r = Math.hypot(lippe.x / 0.055, (lippe.y - 0.122) / 0.06, lippe.z / 0.053);
      abstand = Math.min(abstand, r);
    }
  }
}
assert.ok(abstand > 1, 'Mikrofon trifft Bart oder Mund');
a.setPose('drive');
assert.ok(!a.mic.visible, 'Mikrofon am Lenkrad');
console.log(`Kinn bei ${kinn.toFixed(4)}, ${dreiecke} Dreiecke, 180 Bilder mit Abstand zum Mikrofon (mindestens ${abstand.toFixed(2)} Radien)`);

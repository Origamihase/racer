// Das Selfie vor der Großfamilie (game/lafamila.js, Wunsch des Eigentümers vom 22.12.2026): Solange das Bild weg ist, springt Mini
// Adam aus dem Wagen und stellt sich mit dem Hausmeister vor den Markt, wie damals in Gifhorn: „Warte mal, ich muss ein
// Selfie machen, das geht nicht anders.“ (28.09.2017, youtu.be/XsAC2aZgJEk, 52:43). Aufgenommen wird es im nächsten Bild
// vor der Welt (bild.js), die Figur ist nur auf dem Foto zu sehen.
import * as THREE from 'three';
import { curvePoint } from '../curve.js';
import { buildMiniAdam, ADAM_DIM } from '../models/miniAdam.js';
import { ohneWurf } from '../util.js';

/**
 * Lagen im Ort: [x quer zur Straße, Höhe, m hinter der Mitte des Brunnenplatzes] · kamera, blick, fov (Grad, Bild 4:3):
 * vom Platz aus auf den Namen über dem Eingang · mann: dort [x, m] steht der Hausmeister und winkt · adam: Mini Adams
 * Kopf von der Kamera aus: m davor, zur Seite (+ rechts), höher; dreh: so weit (rad) schaut er an ihr vorbei; hand: die
 * Hand mit dem Handy, in seinen Körperkoordinaten.
 */
export const SELFIE = {
  kamera: [15, 1.7, -7], blick: [32, 4, -5], fov: 48,
  mann: [18.7, -7.75],
  adam: { vor: 1.12, seite: -0.4, hoch: -0.11, dreh: 0.06, hand: [-0.24, 0.66, 0.6], seiteHand: -1 },
};

const P = new THREE.Vector3();
const L = new THREE.Vector3();
const vor = new THREE.Vector3();
const rechts = new THREE.Vector3();
const greift = { side: 1, pos: new THREE.Vector3(), k: 1, palm: new THREE.Vector3(0, 0.3, 1).normalize() };
// In der Fensterhand bleibt das Mikrofon. Die andere hält das Handy.
const mikrofon = { side: 1, pos: new THREE.Vector3(0.24, 0.6, 0.23), k: 1, palm: new THREE.Vector3(-1, 0, -0.35).normalize() };
let figur = null;

/**
 * Mini Adam steht und hält das Handy (einmal gebaut, mitten in der Fahrt und deshalb in ohneWurf, util.js: Der Verkehr würfelt
 * danach weiter wie ohne Selfie; Geometrien und Programme teilt er mit dem im Wagen).
 */
function adam() {
  if (figur) return figur;
  figur = ohneWurf(() => buildMiniAdam({ curved: true, seed: 28 }));
  figur.setPose('stand');
  figur.mic.rotateY(-0.63); // LIVE zur Handykamera drehen
  return figur;
}

/**
 * Stellt cam vor den Markt und alle ins Bild, dann zeichnet fn(). famila: was vor der Großfamilie steht (xxl.towns.famila).
 */
export function mitSelfie(cam, famila, fn) {
  const S = SELFIE;
  const { group, lage } = famila;
  const an = (q, out) => out.set(q[0], q[1], -(lage.mitte + q[2]));
  // im Rahmen des Orts: Kamera, Blick und rechts davon
  an(S.kamera, P);
  vor.copy(an(S.blick, L)).sub(P).setY(0).normalize();
  rechts.set(-vor.z, 0, vor.x);
  const A = adam();
  A.root.position.copy(P).addScaledVector(vor, S.adam.vor).addScaledVector(rechts, S.adam.seite);
  A.root.position.y += S.adam.hoch - ADAM_DIM.head;
  A.root.rotation.y = Math.atan2(P.x - A.root.position.x, P.z - A.root.position.z) + S.adam.dreh;
  greift.side = S.adam.seiteHand;
  greift.pos.fromArray(S.adam.hand);
  // (ein Zeitsprung: Mimik und Haltung gelten sofort)
  A.setMood('joy', 3);
  A.lookAt([0, ADAM_DIM.head, 4], 9);
  A.animate(0);
  A.animate(0.4, { reach: greift, reach2: mikrofon });
  group.add(A.root);
  // (die Gruppe steht je Bild woanders, ihre Weltmatrix rechnet three erst beim Zeichnen)
  group.updateWorldMatrix(true, false);
  cam.fov = S.fov;
  cam.updateProjectionMatrix();
  cam.position.copy(curvePoint(P.applyMatrix4(group.matrixWorld)));
  cam.lookAt(curvePoint(L.applyMatrix4(group.matrixWorld)));
  cam.updateMatrixWorld();
  try {
    famila.posiert(S.mann, [S.kamera[0], S.kamera[2]], fn);
  } finally {
    A.root.removeFromParent();
  }
}

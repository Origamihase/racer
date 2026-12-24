// BrunnenTV Sport. Die Figur gehört zum Platz, der Fahrer und sein Wagen bleiben am Haltepunkt.
// Alle Bewegungen folgen der sichtbaren Zeit der Folge. Auch nach einer Pause bleibt der Fuß am selben Fleck.
import { Mesh, PlaneGeometry, Vector3 } from 'three';
import { W } from '../curve.js';
import { contactShadowTexture } from '../textures.js';
import { HIP } from '../models/adamSculpt.js';
import { ANTWORT_T } from '../game/rubriken.js';
import { brunnenRadius } from '../world/xxl/plan.js';
import { GARDEN } from '../world/kit/fountains.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { ohneWurf, smoothstep } from '../util.js';
import { TV } from '../world/xxl/brunnentv.js';
import { m } from './context.js';

const TAU = Math.PI * 2;
const ENDE = TV.nomi + 0.4;
const ANLAUF = 0.9;
const achse = new Vector3();
let adam;
let schatten;

function bauen() {
  adam = buildMiniAdam({ seed: 11 });
  // Auch ohne Schattenkarte bleibt er auf dem Pflaster. Wie die Schatten der Leute am Platz.
  const mat = W.basic({ color: 0x000000, map: contactShadowTexture(), transparent: true, opacity: 0.28, depthWrite: false });
  schatten = new Mesh(new PlaneGeometry(0.39, 0.42).rotateX(-Math.PI / 2), mat);
  schatten.renderOrder = -1;
  adam.root.add(schatten);
}

export function laufStart() {
  if (!adam) ohneWurf(bauen);
  adam.mic.visible = false;
  adam.setVest(m.tesla.adam.vest.visible);
  adam.animate(m.worldT);
  adam.setMood('happy', ENDE);
  m.scene.add(adam.root);
  return adam.root;
}

/** Eine Runde mit gleichmäßigem Antritt und Auslaufen. Der äußere Pflasterstreifen bleibt auch neben
 * dem Inselgarten frei (fountains.js). Die Schuhmitten liegen 8,5 cm links und rechts der Bahn. */
export function laufBahn(q, t) {
  const grenze = brunnenRadius(q);
  const fuss = q.object?.userData.info?.r ?? grenze;
  const rand = grenze - fuss >= GARDEN.min ? grenze : fuss;
  const r = q.r - (q.r - rand) * 0.45;
  const u = Math.min(ENDE, Math.max(0, t));
  const b = Math.min(u, ENDE - u, ANLAUF);
  const an = b * b / (2 * ANLAUF);
  const zeit = ENDE - ANLAUF;
  const strecke = u < ANLAUF ? an : u > zeit ? zeit - an : u - ANLAUF / 2;
  const winkel = TAU * strecke / zeit;
  const a = q.world.yaw + winkel;
  const tempo = b / ANLAUF;
  const v = TAU * r / zeit;
  // Die Schrittlänge wächst mit dem Tempo, ebenso die Schrittfrequenz. Ganze Doppelschritte bis ins Ziel.
  const paare = Math.round(zeit * (1.32 + v * 0.35));
  return { r, a, tempo, phase: winkel * paare, schritt: r / (HIP[1] * paare) };
}

// Wie die Beine pendeln die Oberarme aus dem Gelenk. Ein Handziel vor dem Bauch zog die
// Ellbogen nach außen und verdrehte die Arme bei jedem Schritt, wenn die Faust nach vorn zeigte.
function laufArm(arm, seite, schwung, tempo, gruss, t) {
  const lauf = 1 - gruss;
  const pendel = 0.06 + tempo * (0.56 * schwung - 0.18);
  const beugung = 0.28 + tempo * (1.20 + 0.12 * schwung);
  // Zum Gruß hebt er den Oberarm seitlich an. Der Unterarm richtet sich auf und winkt
  // aus dem Ellbogen. Die Handfläche zeigt dabei nach vorn.
  const hoch = 1.94;
  const seitlich = (0.22 + 0.05 * tempo) * lauf + hoch * gruss;
  arm.rotation.set(-pendel * lauf, 0, seite * seitlich, 'ZXY');
  const a = gruss * Math.PI / 2;
  const winken = Math.PI - hoch + 0.18 * Math.sin(t * 9);
  achse.set(-Math.cos(a), 0, seite * Math.sin(a));
  arm.userData.elbow.quaternion.setFromAxisAngle(achse, lauf * beugung + gruss * winken);
}

/** Seitliche Kamerafahrt, leicht vor ihm. In der Mitte geht die Kamera nach oben und zeigt auch den Weg ums Becken. */
export function laufBild(r, t) {
  const q = r.tv.fountain;
  const { r: radius, a, tempo, phase, schritt } = laufBahn(q, t);
  const sn = Math.sin(a);
  const cs = Math.cos(a);
  const schwung = Math.sin(phase);
  const gruss = smoothstep(ENDE - 0.28, ENDE + 0.36, t);
  const stimme = m.speech.current?.voiceKey;
  const spricht = stimme ? stimme === 'adam' : t >= ANTWORT_T && t < TV.nomi && m.game.t < m.game.voiceUntil - 0.6;
  adam.animate(m.worldT, { wave: gruss, talk: spricht ? 1 : 0 });
  laufArm(adam.armL, -1, schwung, tempo, gruss, m.worldT);
  laufArm(adam.armR, 1, -schwung, tempo, 0, m.worldT);
  // Die weichen Beine schwingen aus der Hüfte. Beim Abstoß heben sich beide Sohlen, die Kappe wippt mit.
  // Beim Aufsetzen ist die Geschwindigkeit des Fußes relativ zur Hüfte genau das Lauftempo.
  // Erst in der Luft holt das Bein weiter aus.
  const schrittwinkel = (schritt + 0.22 * schwung * schwung) * schwung * tempo;
  const lehne = 0.11 * tempo;
  adam.body.rotation.set(lehne, -0.07 * schwung * tempo, -0.05 * tempo);
  adam.legL.rotation.x = schrittwinkel - lehne;
  adam.legR.rotation.x = -schrittwinkel - lehne;
  const { root } = adam;
  const hub = 0.042 * schwung * schwung * tempo;
  root.position.set(q.world.x + radius * sn, q.world.y + hub, q.world.z + radius * cs);
  schatten.position.set(0, 0.006 - hub, 0.04);
  schatten.material.opacity = 0.28 - 2 * hub;
  root.rotation.y = a + Math.PI / 2 - 0.82 * gruss;
  const hoch = smoothstep(3.2, 7.3, t) * (1 - smoothstep(8.2, 12.6, t));
  const ab = 1.72 + 0.68 * hoch;
  const vor = 2.08 + 1.5 * hoch - 0.53 * gruss;
  m.camera.position.set(root.position.x + ab * sn + vor * cs, q.world.y + 1.2 + 5.2 * hoch, root.position.z + ab * cs - vor * sn);
  const innen = 0.54 + 1.2 * hoch;
  m.camera.lookAt(root.position.x - innen * sn, q.world.y + 0.68 + 0.12 * hoch, root.position.z - innen * cs);
  m.setFov(43, 62);
}

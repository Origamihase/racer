// BrunnenTV Sport (Eigentümer, 24.12.2026). Bei der mitfahrenden Kamera bleibt der geparkte Tesla
// sichtbar und der Fahrersitz leer. tv.js setzt Mini Adam am Ende und beim Abbruch zurück in den Wagen.
// Alle Bewegungen folgen der sichtbaren Zeit der Folge. Auch nach einer Pause bleibt der Fuß am selben Fleck.
import { Mesh, PlaneGeometry, Vector3 } from 'three';
import { W } from '../curve.js';
import { contactShadowTexture } from '../textures.js';
import { HIP } from '../models/adamSculpt.js';
import { ANTWORT_T } from '../game/rubriken.js';
import { brunnenRadius } from '../world/xxl/plan.js';
import { GARDEN } from '../world/kit/fountains.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { SPIEGEL } from '../map/linksverkehr.js';
import { ohneWurf, smoothstep } from '../util.js';
import { TV } from '../world/xxl/brunnentv.js';
import { m } from './context.js';

const TAU = Math.PI * 2;
const ENDE = TV.nomi + 0.4;
const ANLAUF = 0.9;
const achse = new Vector3();
let adam;
let schatten;
// Die Arme: mit dem Mikrofon auf der Seite des Brunnens, frei auf der Seite der Kamera (haende)
let mikro;
let frei;

function bauen() {
  adam = buildMiniAdam({ seed: 11 });
  // Nur beim Bauen drehen. Der Aufdruck zeigt zur mitfahrenden Kamera.
  adam.mic.rotateY(-0.74);
  // Auch ohne Schattenkarte bleibt er auf dem Pflaster. Wie die Schatten der Leute am Platz.
  const mat = W.basic({ color: 0x000000, map: contactShadowTexture(), transparent: true, opacity: 0.28, depthWrite: false });
  schatten = new Mesh(new PlaneGeometry(0.39, 0.42).rotateX(-Math.PI / 2), mat);
  schatten.renderOrder = -1;
  adam.root.add(schatten);
}

/**
 * Im Linksverkehr zeigt das Bild die Welt seitenverkehrt (world/spiegel.js), und das „LIVE“ auf T-Shirt, Kappe und Mikrofon
 * stünde verkehrt herum da. Dort kommt Mini Adam zurückgespiegelt hinein. Damit das Mikrofon auf der Seite des Brunnens
 * bleibt, trägt er es dann in der anderen Hand.
 */
function haende() {
  const links = SPIEGEL.on;
  const { mic, root } = adam;
  root.scale.x = links ? -1 : 1;
  mikro = links ? adam.armL : adam.armR;
  frei = links ? adam.armR : adam.armL;
  const { hand } = mikro.userData;
  if (mic.parent === hand) return;
  hand.add(mic);
  const { x, y, z, w } = mic.quaternion;
  mic.quaternion.set(x, -y, -z, w);
  mic.position.x *= -1;
}

export function laufStart() {
  if (!adam) ohneWurf(bauen);
  haende();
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

// Den Stiel aufrecht tragen. Der ganze Arm dreht sich aus der Schulter
// ein, im Ellbogen bleibt die Beugung in Laufrichtung. Beim Gruß hält
// Mini Adam das Mikrofon ruhig, nur die freie Hand winkt.
// seite: 1 armR, −1 armL (spiegelbildlich)
function mikroArm(arm, seite, schwung, tempo, gruss) {
  arm.rotation.set(-0.09 + tempo * (0.09 - 0.22 * schwung), -seite * Math.PI / 2, seite * 0.24, 'ZXY');
  arm.userData.elbow.rotation.set(0, 0, seite * (1.61 + 0.04 * tempo * schwung));
  // Beim Zuwenden zum Zuschauer dreht sich die Faust ein Stück mit.
  arm.userData.hand.rotation.set(0.58 * gruss, 0, seite * 0.16, 'ZXY');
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

/** Seitliche Kamerafahrt, leicht vor ihm. Auf der Gegengeraden weicht die Kamera auf Augenhöhe nach außen aus. */
export function laufBild(r, t) {
  const q = r.tv.fountain;
  const { r: radius, a, tempo, phase, schritt } = laufBahn(q, t);
  const sn = Math.sin(a);
  const cs = Math.cos(a);
  // (seite −1: Er ist gespiegelt, haende. Ein Schwung mit dem anderen Bein und Arm sieht dann im Bild aus wie sonst.)
  const seite = mikro === adam.armR ? 1 : -1;
  const schwung = seite * Math.sin(phase);
  const gruss = smoothstep(ENDE - 0.28, ENDE + 0.36, t);
  const stimme = m.speech.current?.voiceKey;
  const spricht = stimme ? stimme === 'adam' : t >= ANTWORT_T && t < TV.nomi && m.game.t < m.game.voiceUntil - 0.6;
  adam.animate(m.worldT, { wave: gruss, talk: spricht ? 1 : 0, winkt: -seite });
  laufArm(frei, -seite, seite * schwung, tempo, gruss, m.worldT);
  mikroArm(mikro, seite, -seite * schwung, tempo, gruss);
  // Die weichen Beine schwingen aus der Hüfte. Beim Abstoß heben sich beide Sohlen, die Kappe wippt mit.
  // Beim Aufsetzen ist die Geschwindigkeit des Fußes relativ zur Hüfte genau das Lauftempo.
  // Erst in der Luft holt das Bein weiter aus.
  const schrittwinkel = (schritt + 0.22 * schwung * schwung) * schwung * tempo;
  const lehne = 0.11 * tempo;
  adam.body.rotation.set(lehne, -0.07 * schwung * tempo, -0.05 * seite * tempo);
  adam.legL.rotation.x = schrittwinkel - lehne;
  adam.legR.rotation.x = -schrittwinkel - lehne;
  const { root } = adam;
  const hub = 0.042 * schwung * schwung * tempo;
  root.position.set(q.world.x + radius * sn, q.world.y + hub, q.world.z + radius * cs);
  schatten.position.set(0, 0.006 - hub, 0.04);
  schatten.material.opacity = 0.28 - 2 * hub;
  laufKamera(q.world, root.position, a, t);
  // Neben dem geparkten Wagen steht die Kamera näher an der Laufbahn.
  // Beim Gruß zu ihr drehen, sonst verschwindet die Hand hinter der Kappe.
  const dx = m.camera.position.x - root.position.x;
  const dz = m.camera.position.z - root.position.z;
  const blick = Math.atan2(dx * sn + dz * cs, dx * cs - dz * sn);
  root.rotation.y = a + Math.PI / 2 - blick * gruss;
}

export function laufKamera(welt, pos, a, t) {
  const sn = Math.sin(a);
  const cs = Math.cos(a);
  const gruss = smoothstep(ENDE - 0.28, ENDE + 0.36, t);
  const weit = smoothstep(3.2, 7.3, t) * (1 - smoothstep(8.2, 12.6, t));
  const ab = 1.72 + 2.6 * weit;
  const vor = 2.08 + 1.5 * weit - 0.53 * gruss;
  m.camera.position.set(pos.x + ab * sn + vor * cs, welt.y + 1.2 + 0.8 * weit, pos.z + ab * cs - vor * sn);
  // Am Wagen verläuft die Bahn auf der Inselseite. Die halbe Breite samt Spiegeln und
  // die halbe Länge auf die Querachse projizieren, auch wenn der Wagen leicht schräg steht.
  const e = m.carMatrix.elements;
  const grenze = e[12] - Math.abs(e[0]) * 1.12 - Math.abs(e[8]) * 2.45 - 0.14;
  const p = m.camera.position;
  const d = p.x - grenze;
  // Weicher Übergang über zwei Meter, ohne Sprung bei der An- oder Abfahrt.
  // Sind Läufer und Kamera gemeinsam vor der Haube oder hinter dem Heck, ist der Weg frei.
  const vorbei = Math.max(Math.min(p.z, pos.z), -Math.max(p.z, pos.z));
  const weg = (d < -1 ? 0 : d > 1 ? d : (d + 1) ** 2 / 4) * (1 - smoothstep(3, 10, vorbei));
  const eng = smoothstep(0, 1.5, weg);
  p.x -= weg;
  p.z -= 0.84 * eng;
  p.y += 0.52 * eng;
  const innen = (0.54 + 1.4 * weit) * (1 - eng);
  m.camera.lookAt(pos.x - innen * sn, welt.y + 0.68 + 0.5 * weit - 0.13 * eng, pos.z - innen * cs);
  m.setFov(43 + 10 * eng, 62);
}

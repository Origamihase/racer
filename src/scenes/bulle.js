// Der mechanische Bulle in Fort Worth (game/erlebnis.js, Sätze: data-erlebnis-bulle.js). Mini Adam unterschreibt 80 Seiten, steigt auf
// und fliegt herunter, und der Bulle behält seinen Hut. Beim nächsten Besuch braucht er einen neuen. Wie er sich festhält und welchen Hut
// er nimmt, sucht der Spieler aus.
//
// Ring, Bulle, Cowboy, Hüte und Papier gehören zum Ort (kit/bullenring.js, world/xxl/bullenring.js), Mini Adam bringt die Szene mit.
// Alles steht im Rahmen des Rings: y = 0 ist der Platz, +z zeigt zum heranfahrenden Wagen, −x zur Straße. Was jede dieser Szenen gleich
// macht, steht in erlebnis.js.
import * as THREE from 'three';
import { BALLEN, PULT, RING } from '../world/kit/bullenring.js';
import { HENKEL, KOPF, SITZ, ritt } from '../world/kit/bulle.js';
import { COWBOY, COWBOY_HUT, PAPIER } from '../world/xxl/bullenring.js';
import * as HA from '../world/kit/haltung.js';
import { BULLE_BESUCH } from '../data-erlebnis-bulle.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { clamp, lerp, smoothstep } from '../util.js';
import { m } from './context.js';
import { greift, greiftZu, hand, redet as redetGerade, reicht, seitJetzt, tutJetzt } from './erlebnis-spiel.js';

const { H } = HA;
const TAU = Math.PI * 2;
/** Oberkante der Matte, Oberkante des Wulsts. */
const MATTE = RING.matte + 0.008;
const WULST = RING.boden + 2 * RING.wulst - 0.02;
/** So hoch liegt er über der Matte, wenn er auf der Seite liegt. */
const SEITE = 0.17;
/** Mini Adams Plätze: x, y, z, Blick. */
const ORT = {
  vorn: [-0.3, RING.boden, 1.72, 0.08],
  wulst: [0.57, WULST, 0.42, -1.45],
  papier: [1.74, RING.boden, 1.08, -0.1],
  aufstieg: [0.12, MATTE, 0.3, -1.1],
  matte: [-0.98, MATTE, 0.42, -0.05],
  huete: [2.1, RING.boden, -1.28, 0],
  zuschauer: [-1.62, RING.boden, 1.68, 0.62],
};
/** Hier landet er nach dem Flug, auf der Seite. */
const LANDET = { p: new THREE.Vector3(-0.42, MATTE + SEITE, 0.55), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.05, 1.42, 'YXZ')) };
/** Und hier der Cowboy, er sitzt danach. */
const COWBOY_LANDET = { x: 0.02, z: 0.42, ry: 0.35 };
/** Der Flug: so lange dauert er (s), dann ist auch der Hut auf dem Kopf des Bullen. */
const FLUG = { adam: 1.15, hut: [0.05, 1.75] };
/** So liegt ein Hut auf Mini Adams Kopf (Rahmen des Kopfs). */
const AUF_ADAM = new THREE.Matrix4().makeRotationX(-0.08).setPosition(0, 0.195, 0.03);
/** Wie viele Sekunden der Cowboy schon oben ist, wenn wir zuschauen, und bei wie vielen er fliegt. */
const PROFI = { ab: 6, bis: 10 };

const LICHT = { tag: 3.5, nacht: 13, weit: 8, winkel: 0.95, von: [0.2, 3.3, 3.4], zu: [-0.3, 0.7, -0.2] };
const AM_BRETT = { ...LICHT, von: [1.9, 2.4, 1.4], zu: [2.0, 0.9, -1.4], weit: 6 };

/** Einstellungen (Felder: erlebnis.js). */
export const BULLE_SHOTS = {
  totale: { pos: [-1.5, 1.5, 6.6], look: [0, 1.6, 0], fov: 52, quer: 48, hin: [0.25, -0.05, -0.9], dauer: 4.6, hoch: { pos: [-0.9, 1.5, 7.8], look: [0, 2.0, 0], quer: 56 } },
  adam: { pos: [0.72, 1.08, 3.05], look: [-0.18, 0.86, 1.6], fov: 38, quer: 38, hin: [-0.05, 0, -0.14] },
  mustert: { pos: [-1.0, 1.35, 2.35], look: [0.16, 1.08, 0.2], fov: 42, felder: 42, hin: [0.08, 0, -0.1] },
  papier: { pos: [0.98, 1.17, 2.85], look: [1.66, 0.74, 1.2], fov: 38, felder: 38, hin: [0.06, 0, -0.12] },
  steigt: { pos: [-1.35, 1.4, 2.75], look: [-0.42, 1.0, -0.1], fov: 46, felder: 44, hin: [0.08, 0, -0.12] },
  ritt: { pos: [-1.55, 1.5, 3.05], look: [-0.62, 1.16, -0.35], fov: 50, felder: 50, hin: [0.1, 0, -0.16] },
  rittNah: { pos: [-1.1, 1.32, 1.95], look: [-0.62, 1.4, -0.35], fov: 46, quer: 46, hin: [0.06, 0, -0.1] },
  wartet: {
    pos: [-1.0, 1.55, 2.3], look: [-0.62, 1.34, -0.35], fov: 40, quer: 40, tafel: true, hin: [0.04, 0, -0.1], hoch: { look: [-0.62, 1.54, -0.35] },
    // Bleibt neben der Tafel nur ein niedriger Streifen (631 × 362), schaut sie höher, sonst säße er halb unter dem Chat
    imQuerformat: (F) => F.left === 0 && F.bottom - F.top >= 48 && F.bottom - F.top < 180 && { look: [-0.62, 1.56, -0.35] },
  },
  liegt: { pos: [-1.1, 1.35, 2.85], look: [-0.86, 0.62, 0.4], fov: 44, quer: 42, hin: [0.05, -0.03, -0.12] },
  hand: { pos: [-1.25, 1.35, 2.75], look: [-0.78, 0.98, 0.3], fov: 42, quer: 42, hin: [0.05, 0, -0.12] },
  huete: { pos: [2.02, 1.2, 0.6], look: [2.05, 1.06, -1.5], fov: 44, quer: 44, hin: [0.03, 0, -0.1], licht: AM_BRETT },
  wartetHut: { pos: [2.02, 1.2, 0.85], look: [2.05, 1.04, -1.5], fov: 44, quer: 46, tafel: true, hin: [0.03, 0, -0.08], licht: AM_BRETT, hoch: { look: [2.05, 0.97, -1.5] } },
  beraten: { pos: [2.3, 1.4, 1.05], look: [1.6, 1.2, -1.3], fov: 48, felder: 46, hin: [-0.04, 0, -0.1], licht: AM_BRETT },
  wurf: { pos: [0.75, 1.65, 3.6], look: [0.75, 1.12, -0.8], fov: 52, felder: 52, hin: [0, 0, -0.12], dauer: 2 },
  zuschauer: { pos: [0.1, 1.3, 4.1], look: [-0.86, 1.18, 0], fov: 46, felder: 46, hin: [-0.05, 0, -0.16], hoch: { pos: [-0.3, 1.3, 4.5], look: [-1.02, 1.2, 0], quer: 56 } },
  vorn: { pos: [0.15, 1.15, 3.9], look: [0.12, 0.98, 1.2], fov: 42, felder: 44, hin: [-0.02, 0, -0.16], hoch: { pos: [0.1, 1.15, 3.8], look: [-0.3, 0.98, 1.2], quer: 42 } },
};

// ort – was der Ort dazu gebaut hat, adam, da – das erste Bild ist gestellt, wo – Mini Adams Platz, basis – wohin der Bulle schaut, wild – wie sehr er bockt,
// los – seit wann, start – woher Mini Adam und sein Hut fliegen, bild – die letzte Einstellung, tut, nochmal – der letzte Schritt, und ob dieser dasselbe
// weitermacht, sek – was auf der Anzeige steht, schau – wohin der Bulle den Kopf dreht (seitlich, hoch)
const E = { ort: null, adam: null, da: false, wo: '', basis: 0, wild: 0, los: 0, sek: 0, tut: '', nochmal: false, start: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, hutVon: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, bild: '', schau: [0, 0] };
const rechts = hand(-1);
const links = hand(1);
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const S = new THREE.Vector3();
const M = new THREE.Matrix4();
const N = new THREE.Matrix4();
const XACHSE = new THREE.Vector3(1, 0, 0);

function bauen(rahmen) {
  E.adam = buildMiniAdam({ curved: true, seed: 57 });
  E.adam.root.rotation.order = 'YXZ';
  rahmen.add(E.adam.root);
}

function beginnt(ort) {
  Object.assign(E, { ort, da: false, wo: '', basis: 0.3, wild: 0, los: 0, sek: 0, tut: '', nochmal: false, bild: '' });
}

function endet(ort) {
  ort.ruhe();
  E.ort = null;
}

/** Wo Mini Adam ist, je nachdem, was er tut (sonst: vor dem Ring). 'bulle': Er sitzt auf ihm. */
const WO = {
  mustert: 'wulst', klopft: 'wulst', stapel: 'papier', unterschreibt: 'papier', steigt: 'aufstieg',
  reitetGleich: 'bulle', sucht: 'bulle', klammert: 'bulle', huepft: 'bulle', freihaendig: 'bulle', verkehrt: 'bulle', langsam: 'bulle', haengt: 'bulle', ueberrascht: 'bulle',
  sturz: 'fliegt', dankt: 'liegt', hand: 'matte', erklaert: 'matte', stolz: 'matte', breit: 'matte',
  suchtHut: 'huete', setztAuf: 'huete', beraet: 'huete', unschluessig: 'huete', wirftHut: 'huete',
  zuschaut: 'zuschauer', zufrieden: 'zuschauer',
};
/** Wie sehr der Bulle bockt (0 … 1). */
const WILD = { sucht: 0.5, klammert: 0.9, huepft: 1, freihaendig: 0.55, verkehrt: 0.9, langsam: 0.14, haengt: 0.85, ueberrascht: 1, zuschaut: 1 };
/** Wohin er dabei schaut (rad, 0: nach vorn). */
const BASIS = { begruesst: 0.3, hut: 0.3, mustert: 1.0, klopft: 1.0, stapel: 1.0, unterschreibt: 1.0, steigt: 0.35, reitetGleich: 0.3, verkehrt: Math.PI + 0.2, haengt: 0.55, sturz: 1.05, dankt: 1.05, hand: 1.05, erklaert: 1.05, stolz: 1.05, breit: 1.05, zuschaut: -0.2, zufrieden: -0.9, wirftHut: 1.15 };
const MIENE = {
  begruesst: ['happy', 3], hut: ['proud', 3], mustert: ['startled', 1.6], klopft: ['startled', 2.6], stapel: ['proud', 2.6], unterschreibt: ['sad', 3], steigt: ['startled', 2.4],
  sucht: ['startled', 3], klammert: ['startled', 3], huepft: ['ouch', 2.4], freihaendig: ['joy', 2.4], verkehrt: ['startled', 3], langsam: ['happy', 2], haengt: ['startled', 3], ueberrascht: ['startled', 3], sturz: ['startled', 1.1],
  dankt: ['joy', 3], hand: ['sad', 2.4], erklaert: ['startled', 2], stolz: ['proud', 3], breit: ['happy', 3], ohneHut: ['happy', 3], staunt: ['startled', 3], einsicht: ['proud', 3],
  setztAuf: ['joy', 3], beraet: ['happy', 3], unschluessig: ['sad', 2], wirftHut: ['startled', 2.2], zuschaut: ['joy', 4.4], zufrieden: ['proud', 2], salat: ['happy', 2.4], spass: ['joy', 2.4], fragtEuch: ['startled', 2], vergisst: ['proud', 3], erschrickt: ['startled', 2.2],
};
/** Mit diesem Schritt beginnt der Ritt, die Anzeige läuft los. */
const BEGINN = new Set(['sucht', 'freihaendig', 'langsam', 'ueberrascht', 'zuschaut']);

/** Ein Schritt beginnt. */
function schritt(s) {
  const { adam, ort } = E;
  E.nochmal = s.tut === E.tut;
  E.tut = s.tut;
  if (MIENE[s.tut]) adam.setMood(...MIENE[s.tut]);
  if (BEGINN.has(s.tut)) E.los = m.game.t - (s.tut === 'zuschaut' ? PROFI.ab : 0);
  // (nach einem Schnitt steht der Bulle schon richtig, sonst dreht er sich dorthin)
  if (s.bild !== E.bild) {
    E.bild = s.bild;
    if (!(s.tut in WILD) || s.tut === 'zuschaut') E.basis = BASIS[s.tut] ?? 0.3;
  }
  if (s.tut === 'sturz') {
    E.start.p.copy(adam.root.position);
    E.start.q.copy(adam.root.quaternion);
    imRing(N.multiplyMatrices(weltVon(adam.head), AUF_ADAM), ort).decompose(E.hutVon.p, E.hutVon.q, S);
  }
}
const weltVon = (o) => {
  o.updateWorldMatrix(true, false);
  return o.matrixWorld;
};
/** Aus der Welt in den Rahmen des Rings. */
const imRing = (mat, ort) => mat.premultiply(M.copy(weltVon(ort.group)).invert());

/** Der wievielte Hut ist der neue? Name wie in kit/bulle.js, null: noch keiner. */
const WAHL_HUT = ['nachschub', 'neutral', 'ballon'];
const neuerHut = (R) => {
  const { dinge, ohne } = BULLE_BESUCH.wahlen.hut;
  if (R.nr % 2 === 0 || !R.gibt) return null;
  return R.gibt === ohne ? 'amerika' : WAHL_HUT[dinge.indexOf(R.gibt)] ?? null;
};

// --- Der Bulle ----------------------------------------------------------------------------------------------------------------
const wende = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function stier(tut, ts, dt, schnitt) {
  const { bulle } = E.ort;
  const t = m.worldT;
  const folgt = 1 - Math.exp(-dt * 3.5);
  E.basis += wende((BASIS[tut] ?? (tut in WILD ? 0.1 : 0.3)) - E.basis) * folgt;
  let wild = WILD[tut] ?? 0;
  // (vom langsamen Anfang in den vollen Galopp, nach dem Sturz läuft er aus)
  if (tut === 'langsam') wild = lerp(0.12, 0.5, smoothstep(1.4, 2.4, ts));
  if (tut === 'zuschaut' && m.game.t - E.los > PROFI.bis) wild = 0.3;
  E.wild += (wild - E.wild) * (1 - Math.exp(-dt * (wild < E.wild ? 2.4 : 6)));
  const r = ritt(m.game.t - E.los + 0.8, E.wild);
  const dreht = E.basis + r.dreht;
  const ruhig = 1 - smoothstep(0.02, 0.25, E.wild);
  let nickt = r.nickt + ruhig * 0.03 * Math.sin(t * 1.4);
  let zu = lerp(0.05, 0.32, ruhig);
  // Blick: ruhig zu Mini Adam, im Galopp geradeaus und auch, wenn der hinter oder auf ihm ist
  const wo = WO[tut] ?? 'vorn';
  const [kx, , kz] = wo === 'liegt' ? LANDET.p : ORT[wo] ?? [RING.x, 0, RING.z];
  const seite = wende(Math.atan2(kx - RING.x, kz - RING.z) - dreht);
  const dort = (ORT[wo] || wo === 'liegt' ? 1 : 0) * (1 - smoothstep(2.2, 2.9, Math.abs(seite))) * (tut === 'steigt' ? 1 - smoothstep(1.25, 1.85, ts) : 1);
  const schau = [clamp(seite, -0.7, 0.7) * ruhig * dort, (wo === 'liegt' ? -0.45 : 0.02) * ruhig];
  const flink = schnitt ? 1 : 1 - Math.exp(-dt * 7);
  for (const i of [0, 1]) schau[i] = E.schau[i] += (schau[i] - E.schau[i]) * flink;
  let kippt = r.kippt;
  if (tut === 'klopft') {
    // er lässt sich nicht gern anstupsen: Er schüttelt den Kopf
    const w = smoothstep(1.5, 1.7, ts) * (1 - smoothstep(2.3, 2.6, ts));
    schau[0] += 0.35 * Math.sin(ts * 17) * w;
    zu = lerp(zu, 0.75, smoothstep(0.7, 0.9, ts) * (1 - smoothstep(1.4, 1.5, ts)));
  }
  if (tut === 'wirftHut') {
    // Kopf herunter und hoch
    nickt += 0.32 * smoothstep(0.05, 0.3, ts) * (1 - smoothstep(0.32, 0.5, ts)) - 0.42 * smoothstep(0.34, 0.5, ts) * (1 - smoothstep(0.6, 1.1, ts));
    kippt = 0;
  }
  if (tut === 'breit' || tut === 'erschrickt') {
    // er muht: Kopf hoch
    schau[1] += 0.4 * smoothstep(0.1, 0.35, ts) * (1 - smoothstep(1.0, 1.4, ts));
    zu = lerp(zu, 0.9, smoothstep(0.1, 0.3, ts) * (1 - smoothstep(0.9, 1.1, ts)));
  }
  if (Math.sin(t * 0.8) > 0.985 && ruhig > 0.5) zu = 1;
  bulle.stelle({ dreht, nickt, kippt, hoch: r.hoch, schau, zu, schwanz: r.schwanz });
}
/** Die Lage des Rumpfs im Rahmen des Rings. */
function rumpf() {
  const { root, leib } = E.ort.bulle;
  root.updateMatrix();
  leib.updateMatrix();
  return N.multiplyMatrices(root.matrix, leib.matrix);
}

// --- Mini Adam ---------------------------------------------------------------------------------------------------------------
/** Sein Sitz im Rahmen des Rumpfs: rollt – so weit hängt er zur Seite, hoch – so hoch hüpft er, neigt – Vorlage, kehrt – er sitzt verkehrt herum. */
function sitz(tut, ts) {
  const t = m.game.t - E.los;
  const o = { rollt: 0, hoch: 0, neigt: 0, kehrt: 0, z: SITZ.z };
  const stoss = Math.abs(Math.sin(6.1 * t + 0.6));
  if (tut === 'sucht') Object.assign(o, { hoch: 0.05 * stoss * E.wild, neigt: 0.12 });
  else if (tut === 'klammert') Object.assign(o, { hoch: 0.1 * stoss, neigt: 0.4 + 0.12 * Math.sin(6.1 * t) });
  else if (tut === 'huepft') Object.assign(o, { hoch: 0.05 + 0.2 * stoss, neigt: 0.16 });
  else if (tut === 'freihaendig') Object.assign(o, { hoch: 0.04 * stoss, neigt: -0.14 });
  else if (tut === 'verkehrt') {
    // ein Hüpfer, und er sitzt falsch herum
    const k = smoothstep(0, 0.4, ts);
    Object.assign(o, { kehrt: E.nochmal ? Math.PI : Math.PI * k, hoch: E.nochmal ? 0.08 * stoss : 0.3 * Math.sin(k * Math.PI) + 0.08 * stoss, neigt: 0.2, z: SITZ.z - 0.06 });
  } else if (tut === 'langsam') Object.assign(o, { hoch: 0.03 * stoss * smoothstep(1.4, 2.4, ts), neigt: 0.08 * Math.sin(ts * 2) });
  else if (tut === 'haengt') Object.assign(o, { rollt: E.nochmal ? 1.35 + 0.12 * Math.sin(t * 5) : 1.35 * smoothstep(0, 0.6, ts), neigt: 0.1 });
  else if (tut === 'ueberrascht') Object.assign(o, { hoch: 0.12 * stoss, neigt: 0.35 });
  return o;
}
/** Setzt seinen Körper auf den Bullen: Die Hüfte liegt auf der Decke, die Beine hat er weit auseinander. */
function aufsitzen(o) {
  const { root } = E.adam;
  M.copy(rumpf());
  M.multiply(N.makeRotationZ(-o.rollt));
  M.multiply(N.makeTranslation(0, SITZ.y - 0.135 + o.hoch, o.z));
  M.multiply(N.makeRotationY(o.kehrt)).multiply(N.makeRotationX(o.neigt));
  M.decompose(root.position, root.quaternion, S);
}

function stelleAdam(R, tut, ts) {
  const { adam } = E;
  const { root, legL, legR } = adam;
  const wo = WO[tut] ?? 'vorn';
  if (E.wo !== wo) {
    E.wo = wo;
    adam.setPose('stand');
  }
  adam.mic.visible = ['vorn', 'zuschauer'].includes(wo);
  legL.rotation.set(0, 0, 0);
  legR.rotation.set(0, 0, 0);
  /** Die Beine: b nach vorn (rad), s auseinander. */
  const beine = (b, s, bR = b) => {
    legL.rotation.set(b, 0, s);
    legR.rotation.set(bR, 0, -s);
  };
  const t = m.game.t - E.los;
  if (wo === 'bulle') {
    aufsitzen(sitz(tut, ts));
    const w = E.wild;
    beine(-0.35 + 0.3 * w * Math.sin(t * 12.2), 1.12 + 0.16 * w * Math.sin(t * 6.1), -0.35 + 0.3 * w * Math.sin(t * 12.2 + 1.3));
    return;
  }
  if (wo === 'fliegt' || wo === 'liegt') {
    const k = wo === 'liegt' ? 1 : clamp(ts / FLUG.adam, 0, 1);
    const { p, q } = E.start;
    const nach = ts - FLUG.adam;
    const huepf = wo === 'fliegt' && nach > 0 ? 0.13 * Math.abs(Math.sin(nach * 6.5)) * Math.exp(-nach * 3.4) : 0;
    root.position.lerpVectors(p, LANDET.p, k);
    root.position.y = lerp(p.y, LANDET.p.y, k * k) + 0.75 * 4 * k * (1 - k) * 0.6 + huepf;
    // (einmal ganz herum, dann auf die Seite)
    root.quaternion.copy(q).slerp(LANDET.q, smoothstep(0.15, 1, k));
    if (k < 1) root.quaternion.multiply(Q.setFromAxisAngle(XACHSE, TAU * smoothstep(0, 0.96, k)));
    if (wo === 'fliegt') beine(0.6 * Math.sin(ts * 15) * (1 - smoothstep(1.2, 1.6, ts)), 0.35 * (1 - 0.7 * smoothstep(1.2, 1.8, ts)), -0.6 * Math.sin(ts * 15) * (1 - smoothstep(1.2, 1.6, ts)));
    else beine(-0.15, 0.1, 0.25);
    return;
  }
  let [x, y, z, ry] = ORT[wo];
  let [rx, rz] = [0, 0];
  if (tut === 'mustert') {
    // er wippt auf dem weichen Wulst
    y -= 0.03 * Math.abs(Math.sin(ts * 5)) * (1 - smoothstep(1.4, 2.2, ts));
    rz = 0.07 * Math.sin(ts * 5) * (1 - smoothstep(1.4, 2.4, ts));
    ry -= 0.3 * smoothstep(0.3, 0.8, ts);
  } else if (tut === 'klopft') {
    ry -= 0.3;
    rx = 0.34 * smoothstep(0.2, 0.6, ts) * (1 - smoothstep(1.4, 1.65, ts)) - 0.12 * smoothstep(1.5, 1.7, ts) * (1 - smoothstep(2.4, 2.9, ts));
  } else if (tut === 'stapel' || tut === 'unterschreibt') rx = tut === 'stapel' ? 0.08 : 0.3;
  else if (tut === 'steigt') {
    // erst rutscht er ab, beim zweiten Mal ist er oben
    aufsitzen({ rollt: 0, hoch: 0, neigt: 0.1, kehrt: 0, z: SITZ.z });
    const k = smoothstep(1.25, 1.85, ts);
    const erst = smoothstep(0.25, 0.6, ts) * (1 - smoothstep(0.65, 1.05, ts));
    P.set(lerp(x, root.position.x, 0.45 * erst), y + 0.5 * erst, lerp(z, root.position.z, 0.45 * erst));
    Q.setFromEuler(new THREE.Euler(0.35 * erst, ry, 0, 'YXZ'));
    root.position.lerpVectors(P, S.copy(root.position), k);
    root.position.y += 0.28 * Math.sin(k * Math.PI);
    root.quaternion.slerpQuaternions(Q, N2.copy(root.quaternion), k);
    beine(-0.35 * k + 0.7 * Math.sin(ts * 14) * erst, 1.12 * k, -0.35 * k - 0.7 * Math.sin(ts * 14) * erst);
    return;
  } else if (tut === 'hand') {
    // er rappelt sich auf
    const k = smoothstep(0, 0.45, ts);
    rz = 1.42 * (1 - k);
    x = lerp(LANDET.p.x, x, k);
    z = lerp(LANDET.p.z, z, k);
    y += SEITE * (1 - k) + 0.1 * Math.sin(k * Math.PI);
  } else if (tut === 'breit') {
    // so breit war er: o-beinig steht er da
    const k = smoothstep(0.2, 0.6, ts);
    beine(0, 0.62 * k);
    y -= 0.045 * k;
  } else if (tut === 'zuschaut') y += 0.05 * Math.abs(Math.sin(ts * 7)) * smoothstep(3.6, 4.0, ts);
  else if (tut === 'beraet') ry = -0.55 * smoothstep(0, 0.4, ts);
  else if (tut === 'erschrickt') {
    y += 0.22 * Math.sin(clamp((ts - 0.15) / 0.4, 0, 1) * Math.PI);
    ry += 0.5 * smoothstep(0.5, 0.9, ts);
  }
  root.position.set(x, y, z);
  root.rotation.set(rx, ry, rz);
}
const N2 = new THREE.Quaternion();

/** Ein Punkt der Szene im Rahmen von Mini Adams Körper. */
const inAdam = ([x, y, z]) => {
  E.adam.root.updateMatrix();
  return P.set(x, y, z).applyMatrix4(M.copy(E.adam.root.matrix).invert());
};
/** Ein Punkt am Bullen im Rahmen des Rings. */
const amBullen = (x, y, z) => S.set(x, y, z).applyMatrix4(rumpf()).toArray();

function adamTut(R, tut, ts) {
  const { adam, ort } = E;
  const t = m.worldT;
  const s = R.phase === 'besuch' || R.phase === 'danach' ? R.schritt : null;
  const redet = redetGerade(R, 'adam');
  const w = t * 5.2;
  const auf = redet * (0.5 + 0.5 * Math.sin(w));
  greift(rechts, -0.26, 0.3 + 0.17 * auf, 0.12 + 0.05 * auf, 0, -1 + 1.4 * auf, 0.5);
  greift(links, 0.26, 0.3 + 0.03 * Math.sin(w * 0.5), 0.12, 0, -1, 0.5);
  if (adam.mic.visible) greift(links, 0.13, 0.5, 0.2, -0.7, -0.1, 0.2);
  const k = smoothstep(0.05, 0.4, ts);
  const kam = (h, x, y, z, anteil = k) => {
    const p = inAdam(kameraOrt(R)).clone();
    greiftZu(h, anteil, x, y, z, p.x - x, p.y - y, p.z - z);
  };
  /** Beide Hände am Griff (seite: nur eine). */
  const griff = (seite = 0) => {
    for (const [h, sx] of [[rechts, -1], [links, 1]]) {
      if (seite && seite !== sx) continue;
      const p = inAdam(amBullen(sx * 0.06, HENKEL[1] + 0.02, HENKEL[2]));
      greift(h, p.x, p.y, p.z, 0, -1, 0.1);
    }
  };
  const seit = m.game.t - E.los;
  if (tut === 'begruesst') kam(rechts, -0.26, 0.66 + 0.03 * Math.sin(w * 1.6), 0.08);
  else if (tut === 'hut' || tut === 'vergisst') greiftZu(rechts, k, -0.3, 0.8 + 0.01 * Math.sin(w), 0.1, 0.6, 0.6, -0.2);
  else if (tut === 'klopft') {
    const n = inAdam(amBullen(KOPF[0], KOPF[1] - 0.03, KOPF[2] + 0.33));
    greiftZu(rechts, smoothstep(0.3, 0.6, ts) * (1 - smoothstep(1.4, 1.6, ts)), n.x, n.y, n.z + 0.02 - 0.05 * Math.max(0, Math.sin((ts - 0.6) * 15)), 0, 0, 1);
    greiftZu(rechts, smoothstep(1.5, 1.7, ts), -0.24, 0.6, 0.16, 0.2, 0, 1);
  } else if (tut === 'stapel') {
    // die Hand liegt auf dem Stapel, die andere macht mit
    const p = inAdam([PAPIER.stapel[0] + 0.05, PAPIER.stapel[1] + PAPIER.hoch + 0.03 + 0.04 * Math.max(0, Math.sin(ts * 9)) * (1 - smoothstep(0.9, 1.2, ts)), PAPIER.stapel[2] - 0.12]);
    greift(rechts, p.x, p.y, p.z, 0, -1, 0.1);
    kam(links, 0.26, 0.58 + 0.03 * Math.sin(w), 0.14);
  } else if (tut === 'unterschreibt') {
    const p = inAdam(ort.sachen.stift.position.toArray());
    greift(rechts, p.x - 0.01, p.y + 0.06, p.z - 0.015, 0.6, -0.4, 0.4);
    const q = inAdam([PAPIER.blatt[0] + 0.12, PAPIER.blatt[1] + 0.025, PAPIER.blatt[2] - 0.08]);
    greift(links, q.x, q.y, q.z, 0, -1, 0.1);
  } else if (tut === 'steigt') {
    for (const [h, sx] of [[rechts, -1], [links, 1]]) greift(h, sx * 0.12, 0.62 - 0.35 * smoothstep(1.5, 1.9, ts), 0.24, 0, -0.4, 0.9);
    if (ts > 1.7) griff();
  } else if (tut === 'sucht') {
    // links, rechts: Wo ist hier die Leine?
    griff(1);
    greift(rechts, -0.24 + 0.1 * Math.sin(ts * 3.4), 0.36 + 0.1 * Math.sin(ts * 2.3), 0.24, 0, -1, 0.3);
  } else if (['reitetGleich', 'klammert', 'huepft', 'ueberrascht', 'langsam'].includes(tut)) griff();
  else if (tut === 'freihaendig') {
    // eine Hand kreist hoch in der Luft
    griff(1);
    greift(rechts, -0.26 + 0.08 * Math.cos(ts * 6), 0.82, 0.1 + 0.08 * Math.sin(ts * 6), 0.2, 0.2, 1);
  } else if (tut === 'verkehrt') {
    for (const [h, sx] of [[rechts, -1], [links, 1]]) greift(h, sx * 0.12, 0.2, 0.26, 0, -1, 0.1);
  } else if (tut === 'haengt') {
    for (const [h, sx] of [[rechts, -1], [links, 1]]) greift(h, sx * 0.13, 0.26, 0.24, 0, -1, 0.2);
    if (redet > 0) greift(links, 0.28, 0.6 + 0.08 * Math.sin(ts * 11), 0.12, 0.2, 0, 1);
  } else if (tut === 'sturz') {
    // im Flug rudern die Arme
    const f = 1 - smoothstep(FLUG.adam, FLUG.adam + 0.3, ts);
    greift(rechts, -0.3, 0.55 + 0.25 * Math.sin(ts * 14) * f, 0.1, 0, 0, 1);
    greift(links, 0.3, 0.55 - 0.25 * Math.sin(ts * 14) * f, 0.1, 0, 0, 1);
  } else if (tut === 'dankt') {
    // der obere Arm geht in die Luft
    greift(rechts, -0.2, 0.62, 0.2, 0, 0, 1);
    greiftZu(links, k, 0.42, 0.56 + 0.05 * Math.sin(ts * 7), 0.08, 0, 0.1, 1);
  } else if (tut === 'hand') kam(rechts, -0.2, 0.6 + 0.01 * Math.sin(w), 0.3, smoothstep(0.5, 0.9, ts));
  else if (tut === 'erklaert') {
    kam(rechts, -0.24 + 0.04 * Math.sin(ts * 15) * (1 - smoothstep(0.8, 1.2, ts)), 0.6, 0.22, 1);
  } else if (tut === 'stolz') {
    // die Hände in den Hüften
    greiftZu(rechts, k, -0.235, 0.27, 0.05, 0.9, 0, 0.3);
    greiftZu(links, k, 0.235, 0.27, 0.05, -0.9, 0, 0.3);
  } else if (tut === 'breit') {
    const g = smoothstep(0.2, 0.7, ts);
    greiftZu(rechts, g, -0.33, 0.5, 0.2, 1, 0, 0.2);
    greiftZu(links, g, 0.33, 0.5, 0.2, -1, 0, 0.2);
  } else if (tut === 'staunt') {
    kam(rechts, -0.26, 0.66, 0.1);
  } else if (tut === 'suchtHut' || tut === 'unschluessig') {
    // Hand ans Kinn
    greiftZu(rechts, k, -0.06, 0.6, 0.23, 0.2, 0.6, -0.8);
    greiftZu(links, k, 0.02, 0.42, 0.22, -0.4, 0, -0.9);
  } else if (tut === 'setztAuf') {
    // hinauf zum Brett und mit dem Hut auf den Kopf
    const g = smoothstep(0.05, 0.35, ts);
    const z = smoothstep(1.3, 1.7, ts);
    greiftZu(rechts, g * (1 - z), -0.27, 0.9 - 0.08 * smoothstep(0.6, 1.1, ts), 0.0, 0.7, 0.3, 0);
    greiftZu(links, g * (1 - z), 0.27, 0.9 - 0.08 * smoothstep(0.6, 1.1, ts), 0.0, -0.7, 0.3, 0);
    kam(rechts, -0.27, 0.62 + 0.03 * Math.sin(w), 0.16, z);
  } else if (tut === 'beraet') greiftZu(rechts, k, -0.3, 0.8, 0.06, 0.6, 0.6, -0.2);
  else if (tut === 'wirftHut') {
    const g = smoothstep(0.5, 0.9, ts) * (1 - smoothstep(1.9, 2.3, ts));
    greiftZu(rechts, g, -0.29, 0.82, 0.08, 0.6, 0.4, 0);
    greiftZu(links, g, 0.29, 0.82, 0.08, -0.6, 0.4, 0);
  } else if (tut === 'zuschaut') {
    // er zeigt hinüber
    const p = inAdam([RING.x, 1.4, RING.z]);
    P.copy(p).normalize().multiplyScalar(0.36);
    greiftZu(rechts, k, -0.15 + P.x, 0.5 + P.y * 0.8, P.z, 0, 0.2, 1);
  } else if (tut === 'zufrieden') greiftZu(rechts, k, -0.24, 0.72 + 0.05 * Math.sin(ts * 9), 0.16, 0.4, 0, 1);
  else if (tut === 'salat') kam(rechts, -0.24, 0.56 + 0.03 * Math.sin(w), 0.2);
  else if (tut === 'spass') kam(rechts, -0.26 + 0.07 * Math.sin(ts * 12) * (1 - smoothstep(1.4, 1.8, ts)), 0.64, 0.2);
  else if (tut === 'erschrickt') greiftZu(rechts, smoothstep(0.15, 0.35, ts), -0.29, 0.8, 0.08, 0.6, 0.4, 0);
  const reach = Object.assign(rechts, { k: 1 });
  const reach2 = Object.assign(links, { k: 1 });

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst dorthin, wo etwas geschieht
  const dort = [ort.cowboy.fig.position.x, ort.cowboy.fig.position.y + 1.55, ort.cowboy.fig.position.z];
  const bullenkopf = () => amBullen(KOPF[0], KOPF[1] + 0.05, KOPF[2] + 0.2);
  let ziel = kameraOrt(R);
  if (R.phase === 'wahl') ziel = Math.sin(t * 1.1) > -0.3 ? kameraOrt(R) : R.nr % 2 ? dort : [PULT.x, 1.3, PULT.z];
  else if (tut === 'mustert' || tut === 'klopft') ziel = bullenkopf();
  else if (tut === 'unterschreibt') ziel = ts < 1.6 ? PAPIER.blatt : kameraOrt(R);
  else if (tut === 'steigt') ziel = ts < 1.2 ? amBullen(0, 0.3, 0) : kameraOrt(R);
  else if (tut === 'sucht') ziel = Math.sin(ts * 1.7) > 0 ? amBullen(-0.2, 0.35, 0.5) : kameraOrt(R);
  else if (tut === 'huepft' || tut === 'klammert') ziel = Math.sin(seit * 2) > -0.4 ? kameraOrt(R) : bullenkopf();
  else if (tut === 'langsam') ziel = ts < 0.9 ? dort : kameraOrt(R);
  else if (tut === 'sturz') ziel = null;
  else if (tut === 'beraet') ziel = dort;
  else if (tut === 'unschluessig') ziel = Math.sin(ts * 1.9) > -0.1 ? kameraOrt(R) : dort;
  else if (tut === 'wirftHut') ziel = ts < 0.7 ? bullenkopf() : kameraOrt(R);
  else if (tut === 'zuschaut') ziel = ts < 0.7 || ts > 3.3 ? [RING.x, 1.4, RING.z] : kameraOrt(R);
  else if (tut === 'zufrieden') ziel = ts < 0.5 ? [COWBOY_LANDET.x, 1.0, COWBOY_LANDET.z] : kameraOrt(R);
  else if (!s?.zu && s && tut !== 'dankt' && tut !== 'erschrickt') ziel = kameraOrt(R);
  if (ziel) {
    const p = inAdam(ziel);
    adam.lookAt([p.x, p.y, p.z], 0.3);
  } else adam.lookAt([0, 0.5, 2], 0.3);
  adam.animate(t, { reach, reach2, talk: redet > 0 ? 1 : 0 });
  if (tut === 'huepft' || tut === 'klammert' || tut === 'ueberrascht') adam.head.rotation.z += 0.12 * Math.sin(seit * 9);
}

// --- Hüte --------------------------------------------------------------------------------------------------------------------
/** Ein Hut fliegt im Bogen von a nach b ({ p, q }), k: 0 … 1, dreht: so oft um sich selbst. */
function fliegt(name, a, b, k, hoch, dreht) {
  const hut = E.ort.huete[name];
  E.ort.hutAuf(name, null);
  hut.visible = true;
  hut.position.lerpVectors(a.p, b.p, k);
  hut.position.y += hoch * 4 * k * (1 - k);
  hut.quaternion.slerpQuaternions(a.q, b.q, k).multiply(Q.setFromAxisAngle(YACHSE, TAU * dreht * k));
}
const YACHSE = new THREE.Vector3(0, 1, 0);
const VON = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
const NACH = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
/** Er sitzt auf Mini Adams Kopf. */
function aufAdam(name, hebt = 0) {
  const hut = E.ort.huete[name];
  if (hut.parent !== E.adam.head) {
    E.ort.hutAuf(name, null);
    E.adam.head.add(hut);
  }
  hut.visible = true;
  AUF_ADAM.decompose(hut.position, hut.quaternion, S);
  hut.position.y += hebt;
}
/** Wo ein Hut auf Mini Adams Kopf wäre, im Rahmen des Rings. */
const platzAufAdam = (o) => {
  imRing(N.multiplyMatrices(weltVon(E.adam.head), AUF_ADAM), E.ort).decompose(o.p, o.q, S);
  return o;
};
const setzt = (name, wer) => {
  const { ort } = E;
  if (ort.traegt(name) !== wer || ort.huete[name].parent === E.adam.head) ort.hutAuf(name, wer);
  ort.huete[name].visible = wer !== null;
};

function huete(R, tut, ts) {
  const { ort } = E;
  const zweiter = R.nr % 2 === 1;
  const neu = neuerHut(R);
  const danach = R.phase === 'danach' || (R.phase === 'besuch' && R.gibt);
  const auf = tut === 'setztAuf' ? smoothstep(0.35, 1.15, ts) : danach ? 1 : 0;
  // Der mit viel Amerika: Mini Adam hat ihn auf, bis er fliegt, danach trägt ihn der Bulle
  if (!zweiter) {
    const k = clamp((ts - FLUG.hut[0]) / (FLUG.hut[1] - FLUG.hut[0]), 0, 1);
    if (tut === 'sturz' && k < 1) {
      ort.hutAuf('amerika', 'bulle');
      imRing(N.copy(weltVon(ort.huete.amerika)), ort).decompose(NACH.p, NACH.q, S);
      fliegt('amerika', E.hutVon, NACH, k, 0.75, 2);
    } else if (tut === 'sturz' || E.wo === 'liegt' || E.wo === 'matte') setzt('amerika', 'bulle');
    else aufAdam('amerika', E.wo === 'bulle' ? 0.03 * E.wild * Math.abs(Math.sin((m.game.t - E.los) * 6.1)) : 0);
  } else if (neu !== 'amerika' || R.phase === 'wahl' || tut === 'unschluessig') setzt('amerika', 'bulle');
  else if (tut === 'wirftHut') {
    const k = clamp((ts - 0.42) / 0.95, 0, 1);
    if (k <= 0) setzt('amerika', 'bulle');
    else if (k < 1) {
      ort.hutAuf('amerika', 'bulle');
      imRing(N.copy(weltVon(ort.huete.amerika)), ort).decompose(VON.p, VON.q, S);
      fliegt('amerika', VON, platzAufAdam(NACH), k, 0.55, 2);
    } else aufAdam('amerika');
  } else aufAdam('amerika', tut === 'erschrickt' ? huepfer(ts) : 0);
  for (const name of WAHL_HUT) {
    if (name !== neu || auf <= 0) setzt(name, 'brett');
    else if (auf < 1) {
      ort.hutAuf(name, 'brett');
      VON.p.copy(ort.huete[name].position);
      VON.q.copy(ort.huete[name].quaternion);
      fliegt(name, VON, platzAufAdam(NACH), auf, 0.16, 0);
    } else aufAdam(name, tut === 'erschrickt' ? huepfer(ts) : 0);
  }
  // Nimmt er den Luftballonhund, hat der Cowboy danach auch einen auf
  const ballon = neu === 'ballon' && auf >= 1 && tut !== 'setztAuf';
  setzt('cowboy', ballon ? null : 'cowboy');
  setzt('cowboyBallon', ballon ? 'cowboy' : null);
}
/** Vor Schreck hüpft auch der Hut. */
const huepfer = (ts) => 0.16 * Math.sin(clamp((ts - 0.2) / 0.45, 0, 1) * Math.PI);

// --- Papier, Anzeige ---------------------------------------------------------------------------------------------------------
function sachen(R, tut, ts) {
  const { sachen: D, zeigt } = E.ort;
  for (const n of ['stapel', 'blatt', 'stift', 'hebel']) D[n].visible = true;
  const schreibt = tut === 'unterschreibt';
  D.krakel.visible = schreibt ? ts > 0.9 : R.nr % 2 === 1 || !['begruesst', 'hut', 'mustert', 'klopft', 'stapel'].includes(tut);
  if (schreibt) {
    // die Spitze fährt über die Linie und schnell wieder zurück
    const s = (ts * 1.6) % 1;
    const k = s < 0.78 ? s / 0.78 : 1 - smoothstep(0.78, 1, s);
    D.stift.position.set(PAPIER.blatt[0] - 0.03 + 0.12 * k, PAPIER.blatt[1] + 0.006, PAPIER.blatt[2] + 0.105 + 0.014 * Math.sin(ts * 23));
    D.stift.rotation.set(-0.5, 0, 0.35);
  } else {
    D.stift.position.set(BALLEN.x + 0.36, PAPIER.blatt[1] + 0.008, BALLEN.z + 0.05);
    D.stift.rotation.set(Math.PI / 2, 0, 0.5);
  }
  // Seite um Seite fliegt über seine Schulter
  for (const [i, s] of D.seiten.entries()) {
    const k = schreibt ? (ts - 0.35 - i * 0.42) / 1.5 : -1;
    s.visible = k > 0 && k < 1;
    if (!s.visible) continue;
    const [x, y, z] = PAPIER.stapel;
    const seite = i % 2 ? 1 : -1;
    s.position.set(x + seite * (0.15 + 0.12 * i) * k + 0.08 * Math.sin(k * 9 + i), y + PAPIER.hoch + 1.5 * k * (1 - k) * 1.6 - 0.45 * k * k, z - 0.15 * k + 0.35 * k * k * (i % 3 ? 1 : -1));
    s.rotation.set(0.9 * Math.sin(k * 7 + i), i + 2.4 * k, 0.8 * Math.cos(k * 6 + i * 2));
  }
  const laeuft = tut in WILD;
  if (laeuft) E.sek = m.game.t - E.los;
  if (tut === 'zuschaut') E.sek = Math.min(E.sek, PROFI.bis);
  const zuEnde = ['sturz', 'dankt', 'hand', 'erklaert', 'stolz', 'breit', 'zufrieden'].includes(tut);
  zeigt(laeuft || zuEnde ? E.sek : tut === 'reitetGleich' ? 0 : null);
}

// --- Der Cowboy --------------------------------------------------------------------------------------------------------------
function cowboy(R, tut, ts) {
  const { cowboy: C, sachen: D } = E.ort;
  const { K, fig } = C;
  const redet = redetGerade(R, 'cowboy');
  const faehrt = (tut in WILD && tut !== 'zuschaut') || tut === 'sturz';
  D.hebel.rotation.set(0, 0, lerp(0.35, -0.5, faehrt ? E.wild : 0));
  const seit = m.game.t - E.los;
  if (tut === 'zuschaut' || tut === 'zufrieden') {
    // auf dem Bullen, dann im Bogen auf die Matte (bei „zufrieden“ ist er oft noch in der Luft)
    const faellt = clamp((seit - PROFI.bis) / 0.75, 0, 1);
    M.copy(rumpf()).multiply(N.makeTranslation(0, SITZ.y + 0.075 - K.hipY + 0.05 * E.wild * Math.abs(Math.sin(6.1 * seit)), SITZ.z));
    M.decompose(fig.position, fig.quaternion, S);
    if (faellt > 0) {
      const { x, z, ry } = COWBOY_LANDET;
      P.set(x, MATTE, z);
      fig.position.lerp(P, faellt);
      fig.position.y += 0.5 * 4 * faellt * (1 - faellt);
      fig.quaternion.slerp(Q.setFromAxisAngle(YACHSE, ry), faellt);
    }
    C.spiele((h, t) => {
      const q = K.bein / 0.6836;
      const w = 1 - faellt;
      if (faellt >= 1) {
        // er sitzt auf der Matte und hält sich den Kopf
        HA.sitzen(h, K, 0.0, t, 3);
        HA.hand(h, 1, 0.3, 0.42, 0.42, 0.9, -0.4, 0, 1);
        h[H.kx] += 0.12 + 0.05 * Math.sin(t * 2);
        return;
      }
      for (const [i, sx] of [[H.fL, 1], [H.fR, -1]]) {
        h[i] = lerp(sx * 0.1, (sx * (0.4 - K.hipX)) / q, w);
        h[i + 1] = lerp(0.2, (K.hipY - 0.5 - K.ANK) / q, w);
        h[i + 2] = lerp(0.25, 0.14 + 0.08 * Math.sin(seit * 6.1 + sx), w);
        h[i + 3] = -0.2;
        h[i + 4] = sx * 0.9 * w;
      }
      // eine Hand am Griff, die andere hoch in der Luft
      HA.hand(h, -1, 0.0, -0.62, 0.5, 0.7, -0.6, -0.3, w);
      HA.hand(h, 1, 0.55 + 0.12 * Math.sin(seit * 6.1), 0.72, -0.05, 0.9, -0.3, -0.4);
      h[H.rx] += -0.1 + 0.22 * Math.sin(seit * 6.1 + 2.4) * E.wild;
      h[H.kx] += 0.1;
    });
    return;
  }
  C.wo(E.wo === 'huete' ? COWBOY_HUT : COWBOY);
  C.spiele((h, t) => {
    // (er kaut)
    h[H.kx] += 0.06 + 0.025 * Math.sin(t * 7) * (tut === 'spass' || tut === 'fragtEuch' ? 0 : 1);
    if (E.wo === 'huete') {
      h[H.ky] += tut === 'beraet' ? 0.75 : 0.35;
      h[H.kx] += 0.18 - 0.12 * redet * Math.max(0, Math.sin(t * 3));
      HA.hand(h, 1, 0.3, -0.25 + 0.12 * Math.sin(t * 5.1), 0.6, 0.8, -0.7, -0.1, redet);
      HA.hand(h, -1, 0.12, -0.5, 0.18, 1, -0.2, -0.7, 0.9);
      h[H.kz] += 0.05 * Math.sin(t * 4.7) * redet;
      return;
    }
    reicht(h, C, -1, [PULT.x + 0.07 - 0.2 * Math.sin(D.hebel.rotation.z), PULT.h + 0.24, PULT.z], 1);
    HA.hand(h, 1, 0.16, -0.52, 0.12, 1, -0.2, -0.7, 0.9);
    if (tut === 'salat' || tut === 'spass' || tut === 'fragtEuch') h[H.ky] += 0.35;
    if (tut === 'stapel' || tut === 'unterschreibt') h[H.ky] += 0.5;
  });
}

// --- Bild --------------------------------------------------------------------------------------------------------------
const bild = (R) => (R.phase === 'aus' ? 'totale' : R.phase === 'wahl' ? (R.nr % 2 ? 'wartetHut' : 'wartet') : R.schritt?.bild);
const kameraOrt = (R) => BULLE_SHOTS[bild(R) ?? 'totale'].pos;

function zeichne(R, { dt, probe, schnitt }) {
  const { ort } = E;
  if (!E.da) {
    E.da = true;
    ort.behaelt(R.nr % 2 === 1);
    ort.ruhe();
    ort.spielt(true);
  }
  const aus = R.nr % 2 ? 'ohneHut' : 'begruesst';
  const tut = R.phase === 'aus' ? aus : R.phase === 'wahl' ? (R.nr % 2 ? 'suchtHut' : 'reitetGleich') : tutJetzt(R) ?? aus;
  const ts = R.phase === 'aus' ? 0 : seitJetzt(R);
  stier(tut, ts, dt, schnitt);
  stelleAdam(R, tut, ts);
  sachen(R, tut, ts);
  cowboy(R, tut, ts);
  adamTut(R, tut, ts);
  huete(R, tut, ts);
  // (ab der Landung gehört der Hut dem Bullen, bis er ihn wieder hergibt)
  if (tut === 'dankt') ort.behaelt(true);
  if (tut === 'wirftHut') ort.behaelt(false);
  if (probe) ort.probe();
}

/** Was außer den Leuten weich hinübergeht (hinueber.js). */
const dinge = (ort) => [ort.sachen.stift];

/** Diese Szene für erlebnis.js. */
export const BULLE_SZENE = { name: 'Der Bulle: Besuch', shots: BULLE_SHOTS, licht: LICHT, bauen, beginnt, endet, schritt, bild, zeichne, dinge, frei: [-0.3, 3.4, 5.2] };

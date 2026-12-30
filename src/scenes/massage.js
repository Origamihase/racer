// Die Wassermassage in San Francisco (game/erlebnis.js, Sätze und Einstellungen: data-erlebnis-massage.js). Mini Adam fragt nach dem
// Preis, legt sich auf den Bauch, der Deckel geht zu, und der Strahl fährt über Rücken und Füße. Wohin, sucht der Spieler aus.
// Beim zweiten Besuch fällt ihm danach der Kopfhörer in den Gully.
//
// Stand und Maschine gehören zum Ort (kit/wassermassage.js, world/xxl/wassermassage.js), Mini Adam und seine Sachen bringt die Szene
// mit. Alles steht im Rahmen des Stands: y = 0 ist der Platz, +z zeigt zum heranfahrenden Wagen, −x zur Straße. Was jede dieser
// Szenen gleich macht, steht in erlebnis.js.
import * as THREE from 'three';
import { MASSAGE as M } from '../world/kit/wassermassage.js';
import { AM_PULT, GULLY, LIEGT } from '../world/xxl/wassermassage.js';
import * as HA from '../world/kit/haltung.js';
import { MASSAGE_BESUCH } from '../data-erlebnis-massage.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { buildKiste, KISTE } from '../models/mitbringsel.js';
import { kartenzahlung } from '../models/kartenzahlung.js';
import { buildKopfhoerer, buildPapier } from '../models/massage.js';
import { smoothstep } from '../util.js';
import { m } from './context.js';
import { greift, greiftZu, hand, redet as redetGerade, seitJetzt, tutJetzt } from './erlebnis-spiel.js';

const { H } = HA;
const AUF_DER_KISTE = M.boden + KISTE.h;
/** Mini Adams Plätze im Stehen: x, y, z, Blick. */
const ORT = {
  platz: [-1.1, 0, 2.7, -0.12],
  kasse: [-0.05, AUF_DER_KISTE, 1.0, 1.15],
};
/** … und im Liegen: x, y, z, wohin sein Kopf zeigt, und wie hoch er die Brust hebt. */
const LAGE = {
  liege: [LIEGT.x, M.liege + LIEGT.y, M.z, -Math.PI / 2, LIEGT.brust],
  gully: [GULLY.x, LIEGT.y, GULLY.z - GULLY.r - 0.66, 0, 0.05],
};
/** Wo die Mitarbeiterin steht, wenn sie mit ihm redet, und wo sie ihm das Lesegerät hinhält. */
const REDET = { x: 0.95, z: 0.98, ry: -Math.PI / 2 + 0.25 };
const LESER = [0.44, 1.06, 1.12];
/** Der Hals in seinem Körper (models/miniAdam.js NECK): Um ihn nimmt er im Liegen den Kopf hoch. */
const HALS = new THREE.Vector3(0, 0.6, -0.006);

const IM_STAND = { tag: 5, nacht: 13, weit: 6, winkel: 0.8, von: [-2.2, 2.35, 1.5], zu: [-0.5, 0.95, -0.1] };
// Wenn er sie nach den Minuten fragt, schaut er zu ihr: Das Licht des Stands traf nur seinen Hinterkopf
const VON_IHR_HER = { ...IM_STAND, von: [1.5, 2.3, 2.4], zu: [0.05, 1.0, 1.0] };
const VOR_DEM_STAND = { tag: 0, nacht: 13, weit: 7, winkel: 0.8, von: [-0.7, 2.5, 5], zu: [-1.3, 0.6, 2.7] };

/** Einstellungen (Felder: erlebnis.js). */
export const MASSAGE_SHOTS = {
  totale: { pos: [-1.9, 1.15, 6.6], look: [-0.5, 1.6, 0.4], fov: 52, quer: 46, hin: [0.15, 0.05, -0.8], dauer: 4.6, licht: VOR_DEM_STAND, hoch: { look: [-0.2, 1.6, 0.4], quer: 54 } },
  preis: { pos: [-0.3, 0.7, 4.2], look: [-0.97, 0.9, 2.3], fov: 34, quer: 38, hin: [-0.02, 0.02, -0.14], licht: VOR_DEM_STAND, hoch: { look: [-1.07, 0.9, 2.3] } },
  adam: { pos: [-1.25, 0.86, 4.35], look: [-1.1, 0.74, 2.7], fov: 38, quer: 34, hin: [0.05, 0, -0.16], licht: VOR_DEM_STAND },
  sie: { pos: [-0.35, 1.42, 2.55], look: [0.88, 1.42, 0.95], fov: 38, quer: 34, hin: [0.06, 0, -0.12] },
  fragt: { pos: [0.62, 1.3, 2.7], look: [0.0, 1.13, 1.0], fov: 38, quer: 34, hin: [-0.05, 0, -0.14], licht: VON_IHR_HER },
  liegt: { pos: [-2.15, 1.75, 1.75], look: [-0.1, 1.02, -0.15], fov: 42, quer: 40, hin: [0.2, -0.05, -0.15] },
  kopf: { pos: [-2.0, 1.2, 0.42], look: [-0.78, 1.06, -0.1], fov: 38, quer: 34, hin: [0.12, 0, -0.04] },
  seite: { pos: [-0.75, 1.5, 1.45], look: [-0.3, 1.05, -0.1], fov: 44, quer: 40, hin: [0.25, -0.03, -0.1] },
  fuesse: { pos: [0.3, 1.45, 0.95], look: [-0.2, 0.98, -0.1], fov: 40, quer: 64, hin: [-0.08, -0.04, -0.06], hoch: { pos: [0.55, 1.95, 1.65], look: [-0.5, 1.0, -0.1], quer: 42 } },
  andere: { pos: [-1.0, 1.75, 1.4], look: [-0.2, 1.08, -0.1], fov: 44, quer: 40, hin: [0.3, -0.1, -0.05] },
  wartet: {
    pos: [-1.95, 1.4, 0.95], look: [-0.6, 1.04, -0.1], fov: 40, quer: 38, tafel: true, hin: [0.08, 0, -0.04], hoch: { look: [-0.6, 1.12, -0.1] },
    // Im kleinsten Fenster (360 × 300) bleibt links neben der Tafel nur eine Spalte: Die Kamera schaut an ihm vorbei nach links, dann liegt er darin
    imQuerformat: (F, hoehe) => F.left === 0 && F.right < 0.43 * hoehe && { look: [-0.86, 1.12, -0.3] },
  },
  zahlt: { pos: [0.0, 1.38, 2.85], look: [0.32, 1.18, 1.0], fov: 40, felder: 44, hin: [0.05, 0, -0.18], hoch: { quer: 38 } },
  neu: { pos: [-1.55, 0.78, 4.55], look: [-1.25, 0.78, 2.7], fov: 42, quer: 38, hin: [0.05, 0, -0.18], licht: VOR_DEM_STAND },
  loch: { pos: [GULLY.x + 0.24, 0.6, GULLY.z + 0.62], look: [GULLY.x, 0.04, GULLY.z - 0.04], fov: 38, quer: 34, hin: [-0.03, -0.06, -0.05], dauer: 1.6, licht: VOR_DEM_STAND },
  gully: { pos: [GULLY.x + 0.42, 0.62, GULLY.z + 1.25], look: [GULLY.x + 0.01, 0.28, GULLY.z - 0.42], fov: 40, quer: 36, hin: [-0.05, 0, -0.1], licht: VOR_DEM_STAND },
  wartetGully: {
    pos: [GULLY.x + 0.35, 0.72, GULLY.z + 1.2], look: [GULLY.x, 0.22, GULLY.z - 0.35], fov: 36, quer: 34, tafel: true, hin: [-0.05, 0, -0.08], hoch: { look: [GULLY.x, 0.27, GULLY.z - 0.35] },
    imQuerformat: (F) => F.left === 0 && F.right <= 100 && { look: [GULLY.x - 0.1, 0.27, GULLY.z - 0.35] },
    licht: VOR_DEM_STAND,
  },
};

// ort – was der Ort dazu gebaut hat, rahmen, adam, kiste, karte, leser, licht (sein Lämpchen), hoerer (der Kopfhörer), papier – was er
// aus dem Gully fischt, wo: Mini Adams Platz, zu: so weit ist der Deckel zu, strahl: Ort der beiden Bögen, wie stark sie sind,
// kopf: so weit nimmt er im Liegen den Kopf hoch (rad)
const E = { ort: null, rahmen: null, adam: null, kiste: null, karte: null, leser: null, licht: null, hoerer: null, papier: null, wo: '', zu: 0, strahl: [0, 0], kraft: [0, 0], kitzelt: 0, kopf: 0 };
const rechts = hand(-1);
const links = hand(1);
const P = new THREE.Vector3();
const X_ACHSE = new THREE.Vector3(1, 0, 0);
const NACKEN = new THREE.Quaternion();
const BASIS = new THREE.Matrix4();
const ACHSEN = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

function bauen(rahmen) {
  E.rahmen = rahmen;
  E.adam = buildMiniAdam({ curved: true, seed: 31 });
  E.kiste = buildKiste();
  Object.assign(E, kartenzahlung(E.adam.armL.userData.skin.material));
  E.hoerer = buildKopfhoerer();
  E.papier = buildPapier();
  rahmen.add(E.adam.root, E.kiste, E.leser, E.hoerer);
  E.adam.armL.userData.hand.add(E.karte, E.papier);
  // (die Karte quer in der Hand, wie bei der Großfamilie: Ihre Finger sind für den Tresen gemacht)
  E.karte.position.set(0, -0.1, 0.035);
  E.karte.rotation.set(0, Math.PI, 0);
  E.karte.getObjectByName('Kartengriff').visible = false;
  E.papier.position.set(0, -0.1, 0.03);
  // (das Lesegerät zeigt zu ihm und kippt zur Kamera)
  E.leser.position.set(...LESER);
  E.leser.rotation.set(0.7, Math.PI / 2, 0);
}

function beginnt(ort) {
  Object.assign(E, { ort, wo: '', zu: 0, strahl: [M.x1 - 0.2, M.x1 - 0.2], kraft: [0, 0], kitzelt: 0, kopf: 1.2 });
}

function endet(ort) {
  ort.ruhe();
  ort.sie.spiele(null);
  ort.sie.wo(null);
  E.ort = null;
}

/** Wo Mini Adam ist, je nachdem, was er tut. */
const WO = {
  zeigt: 'platz', erzaehlt: 'platz', neu: 'platz', jubelt: 'platz', faellt: 'platz', plumps: 'platz', ruft: 'platz',
  fragt: 'kasse', karte: 'kasse',
  zu: 'liege', auf: 'liege', sanft: 'liege', stark: 'liege', ruecken: 'liege', fuesse: 'liege', kitzelt: 'liege', maeher: 'liege', waehlt: 'liege',
  sucht: 'gully', zieht: 'gully', angelt: 'gully', empoert: 'gully', gruebelt: 'gully',
};
// ('curious' schaut zur Seite, auf ein Navi: hier nie)
const MIENE = {
  zeigt: ['happy', 3], erzaehlt: ['happy', 3], fragt: ['happy', 2.5], zu: ['happy', 1.8], sanft: ['happy', 2.4], stark: ['startled', 2.2], ruecken: ['proud', 3], fuesse: ['startled', 1.4], kitzelt: ['joy', 3],
  maeher: ['startled', 2.4], auf: ['happy', 2], karte: ['happy', 2.6], neu: ['proud', 3], jubelt: ['joy', 3], faellt: ['joy', 1.4], plumps: ['startled', 2], sucht: ['startled', 2.2], zieht: ['ouch', 1.4], angelt: ['proud', 2],
  empoert: ['startled', 2.4], ruft: ['startled', 2],
};
/** Der Strahl: wo er hin und her fährt (Mitte, wie weit), wie schnell, wie stark. */
const RUECKEN = LIEGT.x - 0.25;
const FUESSE = LIEGT.x - 0.02;
const STRAHL = {
  sanft: { x: RUECKEN, weit: 0.11, tempo: 1.3, k: 0.5 }, waehlt: { x: LIEGT.x - 0.17, weit: 0.18, tempo: 1.1, k: 0.5 },
  stark: { x: RUECKEN, weit: 0.11, tempo: 3.1, k: 1 }, ruecken: { x: RUECKEN - 0.02, weit: 0.08, tempo: 1.5, k: 1 },
  fuesse: { x: FUESSE, weit: 0.04, tempo: 2.2, k: 1 }, kitzelt: { x: FUESSE, weit: 0.04, tempo: 4.2, k: 1 }, maeher: { x: RUECKEN + 0.06, weit: 0.16, tempo: 4.4, k: 1 },
};

/** Ein Schritt beginnt. */
function schritt(s) {
  const { adam } = E;
  if (MIENE[s.tut]) adam.setMood(...MIENE[s.tut]);
  if (s.tut === 'jubelt' || s.tut === 'faellt') adam.gesture('cheer');
  if (s.tut === 'ruft') adam.gesture('wave');
}

/** Mini Adam kommt an seinen Platz wo. */
function stelle(wo) {
  if (E.wo === wo) return;
  E.wo = wo;
  const { root } = E.adam;
  E.adam.setPose('stand');
  if (ORT[wo]) {
    const [x, y, z, ry] = ORT[wo];
    root.position.set(x, y, z);
    root.rotation.set(0, ry, 0);
    E.kiste.position.set(x, M.boden, z);
    E.kiste.rotation.y = ry;
    return;
  }
  // auf dem Bauch: Der Kopf zeigt nach ry, vorn ist unten
  const [x, y, z, ry, brust] = LAGE[wo];
  const [quer, hoch, vorn] = ACHSEN;
  hoch.set(Math.sin(ry) * Math.cos(brust), Math.sin(brust), Math.cos(ry) * Math.cos(brust));
  vorn.set(Math.sin(ry) * Math.sin(brust), -Math.cos(brust), Math.cos(ry) * Math.sin(brust));
  root.position.set(x, y, z);
  root.quaternion.setFromRotationMatrix(BASIS.makeBasis(quer.crossVectors(hoch, vorn), hoch, vorn));
}

/** Ein Punkt der Szene in Mini Adams Körper. */
function inAdam([x, y, z]) {
  E.adam.root.updateWorldMatrix(true, false);
  E.rahmen.updateWorldMatrix(true, false);
  P.set(x, y, z).applyMatrix4(E.rahmen.matrixWorld);
  E.adam.root.worldToLocal(P);
  return P;
}

// --- Maschine und Mitarbeiterin ------------------------------------------------------------------------------------------
function maschine(tut, ts, t, dt) {
  const liegt = WO[tut] === 'liege';
  E.zu = tut === 'zu' ? smoothstep(0.25, 1.5, ts) : tut === 'auf' ? 1 - smoothstep(0.15, 1.2, ts) : liegt ? 1 : 0;
  const s = STRAHL[tut];
  const weich = 1 - Math.exp(-dt * 7);
  for (const i of [0, 1]) {
    // (das andere Gerät hat zwei Bögen, sie fahren gegeneinander)
    const an = s && (i === 0 || tut === 'maeher');
    E.kraft[i] = an ? s.k : 0;
    const ziel = an ? s.x + s.weit * Math.sin(t * s.tempo + i * Math.PI) : M.x1 - 0.2;
    E.strahl[i] += (ziel - E.strahl[i]) * weich;
  }
  E.kitzelt += ((tut === 'kitzelt' ? 1 : tut === 'fuesse' ? 0.45 : 0) - E.kitzelt) * weich;
  const boegen = [[E.strahl[0], E.kraft[0]]];
  if (tut === 'maeher') boegen.push([E.strahl[1], E.kraft[1]]);
  E.ort.maschine({ zu: E.zu, da: liegt ? 1 : 0, t, boegen, kitzelt: E.kitzelt, rot: tut === 'maeher' });
}

function mitarbeiterin(R, tut, ts) {
  const { sie } = E.ort;
  const redet = redetGerade(R, 'mitarbeiterin');
  const { K } = sie;
  const kassiert = tut === 'karte';
  const bedient = E.wo === 'liege';
  sie.wo(bedient ? AM_PULT : E.wo === 'kasse' ? REDET : null);
  E.leser.visible = kassiert;
  sie.spiele((h, t) => {
    if (kassiert) {
      // sie hält ihm das Lesegerät hin
      const vor = Math.hypot(LESER[0] - REDET.x, LESER[2] - REDET.z) - 0.06;
      HA.hand(h, 1, 0.05, (LESER[1] - 0.03 - M.boden - K.yS) / K.arm, vor / K.arm, 0.7, -0.75, -0.2, smoothstep(0, 0.3, ts));
      h[H.kx] += 0.28;
      return;
    }
    if (tut === 'fragt') HA.reden(h, t, redet, 5, false);
    // eine Hand am Pult, solange er liegt
    if (bedient) HA.hand(h, -1, 0.1 + 0.05 * Math.sin(t * 2.3), (1.17 - M.boden - K.yS) / K.arm, 0.3 / K.arm, 0.75, -0.7, -0.2, 1);
    h[H.kx] += bedient ? 0.2 : 0.12;
    h[H.ky] += bedient ? 0.3 : 0;
  });
}

// --- Mini Adam -------------------------------------------------------------------------------------------------------
/** Der Kopfhörer: aus dem Ohr im Bogen auf das Gitter, dort kippt er und ist weg. */
function kopfhoerer(tut, ts) {
  const { hoerer } = E;
  const z = GULLY.z + 0.07;
  hoerer.visible = (tut === 'faellt' && ts > 0.75) || (tut === 'plumps' && ts < 0.72);
  if (tut === 'faellt') {
    const k = smoothstep(0.75, 1.55, ts);
    hoerer.position.set(-1.28 + (GULLY.x + 1.28) * k, 0.74 + 0.9 * k - 1.6 * k * k, 2.78 + (z - 2.78) * k);
    hoerer.rotation.set(ts * 7, ts * 5, 0);
  } else if (tut === 'plumps') {
    const hopst = 0.05 * Math.abs(Math.sin(ts * 14)) * Math.exp(-ts * 6);
    const weg = smoothstep(0.42, 0.7, ts);
    hoerer.position.set(GULLY.x + 0.035 * smoothstep(0.25, 0.45, ts), 0.035 + hopst - 0.09 * weg * weg, z);
    hoerer.rotation.set(0.2 + 2.2 * Math.exp(-ts * 5), 0.6, -1.35 + 1.35 * weg);
  }
}

function adamTut(R, tut, ts, dt) {
  const { adam, karte, kiste, papier } = E;
  const s = R.schritt;
  const t = m.worldT;
  const redet = redetGerade(R, 'adam');
  const w = t * 4.4;
  const liegt = !!LAGE[E.wo];
  const wild = { stark: 1, maeher: 1.5, kitzelt: 1.2, fuesse: 0.5, ruecken: 0.25, sanft: 0.12, waehlt: 0.12 }[tut] ?? 0;
  if (liegt) adam.root.position.y = LAGE[E.wo][1] + 0.005 * wild * Math.sin(t * 43);
  karte.visible = tut === 'karte' && ts > 0.1;
  papier.visible = (tut === 'angelt' && ts > 1) || tut === 'empoert';
  adam.mic.visible = E.wo === 'platz' && !['jubelt', 'faellt', 'plumps', 'ruft'].includes(tut);
  kiste.visible = E.wo === 'kasse';
  E.licht.material.color.setHex(tut === 'karte' && ts > 1 ? 0x43e07c : 0xffad37);
  kopfhoerer(tut, ts);

  let [reach, reach2] = [null, null];
  const beide = () => {
    reach = Object.assign(rechts, { k: 1 });
    reach2 = Object.assign(links, { k: 1 });
  };
  if (E.wo === 'liege') {
    // die Hände auf dem Polster, die eine redet mit; wenn es wild wird, hält er sich fest
    const auf = redet * Math.max(0, Math.sin(w)) * (wild > 0.6 ? 0.3 : 1);
    greift(rechts, -0.2, 0.66 + 0.02 * wild * Math.sin(t * 19), 0.18 - 0.13 * auf, 0, 0.2, 1);
    greift(links, 0.2, 0.66 - 0.02 * wild * Math.sin(t * 17), 0.18, 0, 0.2, 1);
    beide();
  } else if (E.wo === 'gully') {
    const zieht = tut === 'zieht' ? 1 : 0;
    const ruck = zieht * Math.max(0, Math.sin(t * 9));
    greift(rechts, -0.14, 0.69 - 0.03 * ruck, 0.19 - 0.03 * ruck, 0, 0.2, 1);
    greift(links, 0.14, 0.69 - 0.03 * ruck, 0.19 - 0.03 * ruck, 0, 0.2, 1);
    beide();
    if (tut === 'angelt') {
      // hinunter durch das Gitter, und dann hält er es in die Kamera
      const k = smoothstep(0.9, 1.4, ts);
      greiftZu(rechts, k, -0.24, 0.72, -0.12, 0, 1, 0.4);
    } else if (tut === 'empoert') greift(rechts, -0.24 + 0.02 * Math.sin(w * 2) * redet, 0.72, -0.12 + 0.02 * Math.sin(w * 1.7) * redet, 0, 1, 0.4);
  } else if (tut === 'karte') {
    // erst zeigt er sie, dann hält er sie ans Gerät
    const k = inAdam(MASSAGE_SHOTS.zahlt.pos).toArray();
    const p = inAdam([LESER[0] - 0.05, LESER[1] + 0.1, LESER[2] + 0.05]);
    greift(rechts, -0.25, 0.58, 0.16, k[0] + 0.25, k[1] - 0.58, k[2] - 0.16);
    greiftZu(rechts, smoothstep(0.7, 1.15, ts) * (1 - smoothstep(2.1, 2.6, ts)), p.x, p.y, p.z, k[0] + 0.25, k[1] - 0.58, k[2] - 0.16);
    reach = Object.assign(rechts, { k: smoothstep(0, 0.3, ts) });
  } else if (tut === 'zeigt') {
    // zur Maschine hinter ihm
    greift(links, 0.27, 0.62 + 0.02 * Math.sin(w), -0.06, 0.4, 0.5, 0.6);
    reach2 = Object.assign(links, { k: smoothstep(0.1, 0.5, ts) });
  } else if (tut === 'ruft') {
    greift(rechts, -0.19, 0.68, 0.2, 0.5, 0, -0.4);
    reach = Object.assign(rechts, { k: smoothstep(0, 0.3, ts) });
  } else if (tut === 'fragt') {
    greift(rechts, -0.22, 0.46 + 0.08 * redet * Math.max(0, Math.sin(w)), 0.2, 0, 0.6, 0.8);
    reach = Object.assign(rechts, { k: 1 });
  }

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst dorthin, wo etwas geschieht
  let ziel;
  const waehlt = R.phase === 'wahl';
  if (R.phase === 'aus') ziel = [0, 1.4, 0];
  else if (s?.zu === 'chat' && !waehlt) ziel = MASSAGE_SHOTS[s.bild].pos;
  else if (E.wo === 'kasse') ziel = tut === 'karte' && ts < 1.6 ? LESER : [REDET.x, 1.6, REDET.z];
  else if (E.wo === 'liege') ziel = waehlt && Math.sin(t * 1.1) < 0 ? [-2.4, 1.0, 0.9] : MASSAGE_SHOTS.kopf.pos;
  else if (E.wo === 'gully' || tut === 'plumps') ziel = waehlt && Math.sin(t * 0.9) > 0.3 ? MASSAGE_SHOTS.wartetGully.pos : [GULLY.x, 0, GULLY.z];
  else ziel = MASSAGE_SHOTS.neu.pos;
  // Im Liegen nimmt er den Kopf in den Nacken: So weit, wie das Ziel über dem Boden steht
  const p = inAdam(ziel);
  if (liegt) {
    const hoch = Math.atan2(p.y - HALS.y, p.z - HALS.z);
    E.kopf += (Math.min(1.38, Math.max(0.5, hoch)) - E.kopf) * (1 - Math.exp(-dt * 6));
    NACKEN.setFromAxisAngle(X_ACHSE, E.kopf);
    p.sub(HALS).applyQuaternion(NACKEN).add(HALS);
  }
  adam.lookAt([p.x, p.y, p.z], 0.3);
  adam.animate(t, { reach, reach2, talk: redet > 0 ? 1 : 0 });
  if (liegt) {
    adam.head.quaternion.premultiply(NACKEN.invert());
    adam.head.rotation.z += 0.05 * wild * Math.sin(t * 31);
  }
}

// --- Bild --------------------------------------------------------------------------------------------------------------
const amGully = (R) => R.frage === MASSAGE_BESUCH.wahlen.holen;
const bild = (R) => (R.phase === 'aus' ? 'totale' : R.phase === 'wahl' ? (amGully(R) ? 'wartetGully' : 'wartet') : R.schritt?.bild);

function zeichne(R, { dt, probe }) {
  const tut = R.phase === 'aus' ? 'zeigt' : R.phase === 'wahl' ? (amGully(R) ? 'gruebelt' : 'waehlt') : tutJetzt(R) ?? 'zeigt';
  const ts = R.phase === 'aus' ? 0 : seitJetzt(R);
  stelle(WO[tut] ?? 'platz');
  maschine(tut, ts, m.worldT, dt);
  mitarbeiterin(R, tut, ts);
  adamTut(R, tut, ts, dt);
  if (!probe) return;
  for (const o of [E.kiste, E.karte, E.papier, E.leser, E.hoerer]) o.visible = true;
  E.ort.probe();
}

/** Diese Szene für erlebnis.js. */
export const MASSAGE_SZENE = { name: 'Die Wassermassage: Besuch', shots: MASSAGE_SHOTS, licht: IM_STAND, bauen, beginnt, endet, schritt, bild, zeichne, frei: [-1, 3.2, 5] };

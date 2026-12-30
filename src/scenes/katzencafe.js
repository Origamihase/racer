// Das Katzencafé in München (game/erlebnis.js, Sätze: data-erlebnis-katzencafe.js). Auf Mini Adams Stuhl sitzt schon eine Katze, die
// Leckerli sind begehrt, und am Ende liegt ihm eine auf der Schulter. Wer das Leckerli bekommt und was er nach der heißen Schokolade
// macht, sucht der Spieler aus.
//
// Café, Katzen, Inhaber und die Sachen auf dem Tisch gehören zum Ort (kit/katzencafe.js, world/xxl/katzencafe.js), Mini Adam bringt die
// Szene mit. Alles steht im Rahmen des Cafés: y = 0 ist der Platz, +z zeigt zum heranfahrenden Wagen, −x zur Straße. Was jede dieser
// Szenen gleich macht, steht in erlebnis.js.
import * as THREE from 'three';
import { CAFE, STUEHLE, TISCH } from '../world/kit/katzencafe.js';
import { DAHEIM, DOSE, GURKE, KATZEN, PLATZ, TASSE, WAGEN, WIRT, WIRT_VORN } from '../world/xxl/katzencafe.js';
import { Bau, PAL } from '../world/kit/citycore.js';
import * as HA from '../world/kit/haltung.js';
import { KATZENCAFE_BESUCH } from '../data-erlebnis-katzencafe.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { clamp, lerp, smoothstep } from '../util.js';
import { m } from './context.js';
import { greift, greiftZu, hand, handJetzt, redet as redetGerade, reicht, seitJetzt, tutJetzt } from './erlebnis-spiel.js';

const { H } = HA;
const S0 = STUEHLE[0];
/** Mini Adams Plätze: x, y, z, Blick. */
const ORT = {
  stuhl: [S0.x, S0.y - 0.17, S0.z + 0.06, 0],
  daneben: [-0.8, CAFE.boden, -0.46, 0.75],
  vorn: [-0.66, CAFE.boden, 1.14, 0.12],
  matte: [-0.95, CAFE.boden, 1.14, Math.PI / 2],
};
const WIRT_SEITE = { x: 0.98, z: 0.72, ry: -1.25 };
/** Der Kinderwagen auf dem Platz vor dem Café: hierhin schiebt Mini Adam ihn, von dort kommt er. */
const ROLLT = { x0: -3.4, x1: -1.45, z: 2.45, vor: 0.5 };
/** So weit beugt er sich, damit die Katze auf seinem Rücken Platz hat (rad). */
const BEUGT = 0.95;

const IM_CAFE = { tag: 4.5, nacht: 12, weit: 6.5, winkel: 0.95, von: [-0.5, 2.5, 2.2], zu: [-0.1, 0.8, -0.2] };
const VOR_DEM_CAFE = { tag: 3, nacht: 12, weit: 6.5, winkel: 0.95, von: [-0.6, 2.6, 4.2], zu: [-0.7, 0.6, 1.3] };

/** Einstellungen (Felder: erlebnis.js). */
export const KATZENCAFE_SHOTS = {
  totale: { pos: [-1.7, 1.3, 6.3], look: [0, 1.78, 0], fov: 54, quer: 46, hin: [0.2, 0.05, -0.8], dauer: 4.6, hoch: { pos: [-1.0, 1.4, 7.5], look: [0.05, 2.15, 0], quer: 58 } },
  leer: { pos: [-1.15, 1.5, 4.0], look: [0.05, 1.12, -0.4], fov: 52, quer: 52, hin: [0.12, 0.02, -0.5], dauer: 4 },
  stuhl: { pos: [0.08, 1.17, 1.12], look: [-0.55, 0.81, -0.42], fov: 38, felder: 38, hin: [-0.08, 0, -0.1] },
  beide: { pos: [-1.75, 1.42, 1.85], look: [0.2, 1.0, -0.38], fov: 50, felder: 50, hin: [0.12, 0, -0.08] },
  tisch: { pos: [-0.31, 1.14, 1.5], look: [-0.25, 0.92, -0.3], fov: 38, quer: 38, hin: [0.02, 0, -0.12] },
  // (von weiter oben: Die Graue springt vor seinem Gesicht auf den Tisch)
  hinsetzen: { pos: [-0.31, 1.89, 1.5], look: [-0.25, 0.92, -0.3], fov: 38, quer: 38, hin: [0.02, 0, -0.12] },
  tischWeit: { pos: [-1.1, 1.4, 1.42], look: [0.02, 0.97, -0.35], fov: 46, felder: 46, hin: [0.1, 0, -0.1] },
  mikro: { pos: [-0.3, 1.06, 1.12], look: [-0.25, 0.93, -0.16], fov: 42, quer: 42, hin: [0.02, 0, -0.06] },
  oben: { pos: [-0.72, 0.95, 1.05], look: [0.05, 1.45, -1.0], fov: 60, quer: 50, hin: [0.03, 0.02, -0.05] },
  beleidigt: { pos: [-0.3, 1.12, 1.4], look: [-0.19, 0.9, -0.2], fov: 40, quer: 40, hin: [0.03, 0, -0.1] },
  serviert: { pos: [-1.0, 1.42, 1.7], look: [0.55, 1.05, -0.2], fov: 48, felder: 46, hin: [0.1, 0, -0.1], hoch: { pos: [-1.3, 1.48, 2.2], look: [0.36, 1.05, -0.2] } },
  wirt: { pos: [-0.4, 1.5, 1.2], look: [1.2, 1.36, -0.42], fov: 42, quer: 38, hin: [0.1, 0, -0.06] },
  schaum: { pos: [-0.14, 1.06, 0.92], look: [-0.25, 0.99, -0.36], fov: 34, quer: 34, hin: [0, 0, -0.08] },
  spiegel: { pos: [1.12, 1.14, 0.74], look: [-0.2, 0.9, -0.08], fov: 42, quer: 42, hin: [-0.05, 0, -0.03] },
  vorn: { pos: [-0.35, 1.25, 3.55], look: [-0.36, 0.95, 1.1], fov: 42, felder: 44, hin: [0.04, 0, -0.14], licht: VOR_DEM_CAFE },
  egal: { pos: [-0.75, 0.82, 2.95], look: [-0.85, 0.62, 1.2], fov: 40, felder: 40, hin: [0.03, 0, -0.12], licht: VOR_DEM_CAFE },
  gebueckt: { pos: [-1.72, 1.08, 2.2], look: [-0.55, 0.66, 1.2], fov: 40, quer: 40, hin: [0.06, 0, -0.06], licht: VOR_DEM_CAFE },
  aufrecht: { pos: [-0.42, 0.95, 2.5], look: [-0.62, 0.76, 1.14], fov: 36, quer: 34, hin: [-0.03, 0.02, -0.12], licht: VOR_DEM_CAFE },
  yoga: { pos: [-0.2, 1.0, 3.35], look: [-0.06, 0.86, 1.0], fov: 42, felder: 44, hin: [0.05, 0, -0.14], licht: VOR_DEM_CAFE, hoch: { pos: [-0.14, 1.08, 4.4], look: [-0.02, 0.88, 1.0] } },
  gurke: { pos: [-0.38, 1.14, 1.34], look: [-0.19, 0.82, 0.0], fov: 40, quer: 40, hin: [0.03, -0.02, -0.08] },
  wagen: { pos: [-0.6, 1.35, 5.2], look: [-0.75, 0.82, 2.0], fov: 42, felder: 44, hin: [0.05, 0, -0.2], licht: { ...VOR_DEM_CAFE, von: [-0.6, 2.8, 5.0], zu: [-0.9, 0.6, 2.2] }, hoch: { pos: [-0.6, 1.55, 6.9], look: [-0.78, 0.88, 2.0] } },
  wartetErst: { pos: [-0.31, 1.18, 1.4], look: [-0.25, 0.94, -0.3], fov: 38, quer: 38, tafel: true, hin: [0.03, 0, -0.08], hoch: { look: [-0.25, 1.02, -0.3] } },
  wartetDann: {
    pos: [-0.31, 1.14, 1.26], look: [-0.25, 0.94, -0.36], fov: 38, quer: 38, tafel: true, hin: [0.03, 0, -0.08], hoch: { look: [-0.25, 1.0, -0.36] },
    // Bleibt neben der Tafel nur ein sehr niedriger Streifen (360 × 302), schaut sie noch etwas höher, sonst stieße sein Kopf an den Chat
    imQuerformat: (F) => F.left === 0 && F.bottom - F.top >= 48 && F.bottom - F.top < 120 && { look: [-0.25, 1.03, -0.36] },
  },
};

// ort – was der Ort dazu gebaut hat, adam, schaum – der auf seinem Schnurrbart, wo – sein Platz, k – je Katze, wo sie war, wohin sie will
// und seit wann, phi – so weit ist er vorgebeugt, schnitt – der Schritt beginnt mit einem anderen Bild
const E = { ort: null, rahmen: null, adam: null, schaum: null, wo: '', k: {}, phi: 0, schnitt: true };
const rechts = hand(-1);
const links = hand(1);
const P = new THREE.Vector3();
const Q = new THREE.Vector3();

function bauen(rahmen) {
  E.rahmen = rahmen;
  E.adam = buildMiniAdam({ curved: true, seed: 53 });
  E.adam.root.rotation.order = 'YXZ';
  rahmen.add(E.adam.root);
}

/** Milchschaum auf dem Schnurrbart, fest an seinem Kopf. */
function milchschaum(core) {
  const b = new Bau({ fade: 1, low: 1 });
  for (let i = -3; i <= 3; i++) b.F.ball(i * 0.017, 0.006 * Math.cos(i * 2.1) - 0.0012 * i * i, 0.004 * Math.sin(i * 1.7) - 0.0011 * i * i, 0.0135 - 0.0008 * i * i, PAL.frame, { ws: 10, hs: 7 });
  const mesh = new THREE.Mesh(b.done({}).fixed, core.matte);
  mesh.name = 'Milchschaum';
  return mesh;
}

function beginnt(ort) {
  if (!E.schaum) {
    E.schaum = milchschaum(ort.core);
    E.schaum.position.set(...SCHAUM);
    E.adam.head.add(E.schaum);
  }
  Object.assign(E, { ort, wo: '', phi: 0, schnitt: true });
  E.k = Object.fromEntries(KATZEN.map((n) => [n, { von: PLATZ[DAHEIM[n]], platz: DAHEIM[n], los: -1e9, dauer: 1 }]));
  ort.spielt(true);
}
/** Wo der Schaum am Kopf sitzt (Rahmen des Kopfs). */
const SCHAUM = [0, 0.05, 0.2];

function endet(ort) {
  ort.ruhe();
  E.ort = null;
}

/** Wo Mini Adam ist, je nachdem, was er tut (sonst: auf seinem Stuhl). */
const WO = {
  begruesst: 'daneben', besetzt: 'daneben', bittet: 'daneben', bittetNoch: 'daneben', raeumt: 'daneben',
  erklaert: 'vorn', egal: 'vorn', offensichtlich: 'vorn', uebergabe: 'vorn', gebueckt: 'vorn', beruhigt: 'vorn', fragtNach: 'vorn', richtetAuf: 'vorn', strahlt: 'vorn',
  yogaKatze: 'matte', yogaFrage: 'matte', yogaAdam: 'matte', wagenRollt: 'wagen', wagenSteht: 'wagen', wagenAuf: 'wagen', wagenKatze: 'wagen', wagenGeht: 'wagen',
};
// ('curious' schaut zur Seite, auf ein Navi, und 'ouch' macht die Augen zu)
const MIENE = {
  begruesst: ['joy', 3], besetzt: ['startled', 2.4], bittet: ['happy', 2], bittetNoch: ['sad', 2], raeumt: ['happy', 2], setztSich: ['proud', 2.6], schnuppert: ['joy', 3], zeigtChat: ['happy', 3], lockt: ['happy', 3], kommtRunter: ['startled', 2],
  besuch: ['joy', 2.6], frisst: ['happy', 1.3], aua: ['ouch', 1.2], naechste: ['happy', 2.6], pause: ['proud', 2.4], schimpft: ['startled', 2.2], beleidigt: ['sad', 3], klaut: ['startled', 2.2], erklaert: ['happy', 2.6], egal: ['proud', 3], offensichtlich: ['startled', 2.4],
  uebergabe: ['startled', 2.6], gebueckt: ['startled', 2.4], beruhigt: ['happy', 2], fragtNach: ['startled', 2], richtetAuf: ['happy', 3], strahlt: ['joy', 4], keineKatzen: ['startled', 3], werbegag: ['sad', 2.6], alleDa: ['startled', 3], serviert: ['happy', 3], heimlich: ['proud', 3],
  liebt: ['joy', 3], essen: ['happy', 3], spiegelt: ['happy', 3], empfiehlt: ['happy', 3], winkt: ['joy', 3], yogaKatze: ['happy', 2.6], yogaFrage: ['startled', 2], yogaAdam: ['proud', 2], gurkeKommt: ['proud', 2], gurkeLiegt: ['startled', 2.4], gurkeEgal: ['startled', 2.4], gurkeSchlaeft: ['startled', 2], lehrt: ['happy', 3],
  schlange: ['startled', 2.4], wagenRollt: ['proud', 3], wagenSteht: ['happy', 2.4], wagenAuf: ['startled', 1.6], wagenKatze: ['joy', 2.4], wagenGeht: ['startled', 2.4], chillt: ['happy', 3],
};

// --- Katzen ----------------------------------------------------------------------------------------------------------------
/** Eine Katze will nach platz: in los Sekunden, dauer lang unterwegs. Auf gleicher Höhe läuft sie, sonst springt sie (hoch: so hoch). */
function will(name, platz, los = 0, dauer = 0.75, hoch = 0.28) {
  const K = E.k[name];
  if (K.platz === platz) return;
  const { position: p, rotation: r } = E.ort.katzen[name].root;
  Object.assign(K, { von: [p.x, p.y, p.z, r.y, E.ort.katzen[name].wie], platz, los: m.game.t + los, dauer, hoch });
}
/** Ohne Weg: Sie ist schon dort. Bleibt die Einstellung stehen und die Katze ist darin zu sehen, geht sie hin. */
function ist(name, platz) {
  const { root } = E.ort.katzen[name];
  if (!E.schnitt && root.visible) return will(name, platz, 0, 0.6, 0.2);
  Object.assign(E.k[name], { von: PLATZ[platz], platz, los: -1e9, dauer: 1 });
}
const dreh = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** Einmal je Schritt: wer wohin geht. */
const GEHT = {
  begruesst: () => ist('rot', 'stuhl2'),
  besetzt: () => will('rot', 'stuhl', 0.5, 0.6),
  raeumt: () => will('rot', 'tischAb', 0.25, 0.55, 0.2),
  setztSich: () => will('grau', 'tischLinks', 0.7, 0.9, 0.3),
  schnuppert: () => {
    ist('grau', 'tischLinks');
    ist('rot', 'tisch');
  },
  lockt: () => {
    ist('rot', 'stuhl2');
    ist('grau', 'beimWirt');
  },
  kommtRunter: () => will('schwarz', 'tisch', 0.35, 0.75, 0.22),
  besuch: () => {
    ist('grau', 'beimWirt');
    ist('tiger', 'beimWirt2');
    ist('rot', 'stuhl2');
  },
  frisst: () => {
    will('rot', 'stuhl2', 0, 0.6);
    ist('grau', 'tisch');
  },
  pause: () => ist('grau', 'boden'),
  beleidigt: () => ist('rot', 'tischWeg'),
  klaut: () => {
    ist('grau', 'boden');
    ist('rot', 'stuhl2');
    will('rot', 'tisch', 0.5, 0.45, 0.2);
  },
  erklaert: () => {
    ist('rot', 'boden');
    for (const [n, p] of [['grau', 'stuhl2'], ['schwarz', 'tischAb'], ['tiger', 'regal0']]) ist(n, p);
  },
  egal: () => will('rot', 'bodenNah', 1.0, 0.9),
  offensichtlich: () => will('rot', 'beimVorn', 0.3, 1.5),
  uebergabe: () => ist('rot', 'schulter'),
  keineKatzen: () => KATZEN.forEach((n) => ist(n, 'hinterDerTheke')),
  alleDa: () => [['grau', 'tischAb'], ['rot', 'stuhl2'], ['schwarz', 'regal2'], ['bunt', 'theke'], ['tiger', 'regal3'], ['creme', 'regal1']].forEach(([n, p], i) => will(n, p, 0.15 + i * 0.33, 0.8, 0.45)),
  serviert: () => [['grau', 'beimWirt'], ['rot', 'stuhl2'], ['schwarz', 'regal2'], ['bunt', 'theke'], ['tiger', 'regal3'], ['creme', 'regal1']].forEach(([n, p]) => ist(n, p)),
  yogaKatze: () => ist('grau', 'matte'),
  gurkeKommt: () => ist('grau', 'tisch'),
  gurkeEgal: () => ist('grau', 'tischLiegt'),
  wagenRollt: () => {
    ist('tiger', 'wagen');
    ist('grau', 'bodenVorn');
  },
  lehrt: () => {
    ist('grau', 'tischSpiegel');
    ist('tiger', 'regal3');
  },
  empfiehlt: () => ist('grau', 'tischAb'),
  chillt: () => [['grau', 'tischLiegt'], ['bunt', 'kissen'], ['creme', 'baum'], ['tiger', 'regal0']].forEach(([n, p]) => ist(n, p)),
};
/** Plätze, die es nur in der Szene gibt. */
Object.assign(PLATZ, {
  tischWeg: [TISCH.x + 0.24, TISCH.y, TISCH.z + 0.04, 1.25, 'sitzt'],
  tischSpiegel: [TISCH.x - 0.2, TISCH.y, TISCH.z + 0.1, 1.9, 'sitzt'],
  beimVorn: [-0.24, CAFE.boden, 1.36, 0.5, 'sitzt'],
  bodenVorn: [-0.42, CAFE.boden, 1.42, -0.6, 'sitzt'],
});

/** Ein Schritt beginnt. */
function schritt(s, R, schnitt) {
  E.schnitt = schnitt;
  if (MIENE[s.tut]) E.adam.setMood(...MIENE[s.tut]);
  GEHT[s.tut]?.();
}

/** Ein Punkt an Mini Adams Körper im Rahmen des Cafés. */
const vonAdam = (x, y, z) => {
  E.adam.root.updateMatrix();
  return P.set(x, y, z).applyMatrix4(E.adam.root.matrix);
};

function katzen(R, tut, ts, schnitt) {
  const { ort } = E;
  const t = m.worldT;
  const [ax, ay, az] = E.adam.root.position.toArray();
  const gesicht = [ax, ay + 0.75, az];
  const kam = kameraOrt(R);
  for (const name of KATZEN) {
    const K = E.k[name];
    const kat = ort.katzen[name];
    const { root } = kat;
    root.visible = K.platz !== 'hinterDerTheke' && !(K.von === PLATZ.hinterDerTheke && m.game.t < K.los);
    const o = {};
    let ziel = gesicht;
    if (K.platz === 'schulter') {
      // Der Inhaber hebt sie hoch und legt sie Mini Adam auf den Rücken
      const auf = tut === 'uebergabe' ? smoothstep(1.6, 2.3, ts) : 1;
      const hoch = tut === 'uebergabe' ? smoothstep(0.35, 1.1, ts) : 1;
      // (aufrecht liegt sie auf seiner rechten Schulter, ihr Kopf neben seinem)
      const s = vonAdam(lerp(-0.1, 0.07, E.phi / BEUGT), lerp(0.46, 0.4, E.phi / BEUGT), -0.19 + 0.03 * (E.phi / BEUGT));
      const v = PLATZ.beimVorn;
      root.position.set(lerp(lerp(v[0], -0.1, hoch), s.x, auf), lerp(lerp(v[1], 0.92, hoch), s.y, auf) + 0.12 * Math.sin(auf * Math.PI), lerp(lerp(v[2], 1.3, hoch), s.z, auf));
      root.rotation.y = dreh(v[3], E.adam.root.rotation.y - Math.PI / 2, auf);
      kat.haltung(hoch < 0.15 ? 'sitzt' : 'liegt');
      ziel = kam;
      if (tut === 'strahlt') o.zu = smoothstep(1.2, 1.5, ts);
    } else if (K.platz === 'wagen') {
      const w = ort.sachen.wagen;
      const raus = tut === 'wagenAuf' ? smoothstep(0.35, 0.8, ts) : ['wagenKatze', 'wagenGeht'].includes(tut) ? 1 : 0;
      Q.set(...WAGEN.liegt).applyAxisAngle(YACHSE, w.rotation.y).add(w.position);
      root.position.set(Q.x, Q.y - 0.36 + 0.33 * raus, Q.z);
      root.rotation.y = w.rotation.y;
      kat.haltung('sitzt');
      root.visible = raus > 0;
      ziel = tut === 'wagenKatze' && ts > 0.6 ? kam : [0.2, 1.5, 1.1];
    } else {
      const N = PLATZ[K.platz];
      const k = clamp((m.game.t - K.los) / K.dauer, 0, 1);
      const [v, dx, dy, dz] = [K.von, N[0] - K.von[0], N[1] - K.von[1], N[2] - K.von[2]];
      const flach = Math.abs(dy) < 0.02;
      const weg = Math.hypot(dx, dz);
      if (k <= 0 || k >= 1) {
        const A = k >= 1 ? N : v;
        root.position.set(A[0], A[1], A[2]);
        root.rotation.y = A[3];
        kat.haltung(A[4]);
      } else {
        const e = flach ? k : k * k * (3 - 2 * k);
        root.position.set(v[0] + dx * e, v[1] + dy * e + (flach ? 0 : K.hoch * 4 * k * (1 - k)), v[2] + dz * e);
        const wohin = weg > 0.05 ? Math.atan2(dx, dz) : N[3];
        root.rotation.y = k < 0.8 ? dreh(v[3], wohin, smoothstep(0, 0.2, k)) : dreh(wohin, N[3], smoothstep(0.8, 1, k));
        kat.haltung('steht');
        if (flach) o.gang = (weg * k) / 0.045;
        else o.fliegt = clamp((dy + K.hoch * 4 * (1 - 2 * k)) / Math.max(0.35, weg), -1, 1);
        ziel = [N[0], N[1] + 0.3, N[2]];
      }
    }
    // wohin sie schaut und was sie dabei macht
    // (beim Warten auf die Wahl schauen alle in die Kamera)
    if (R.phase === 'wahl' || k0(tut, 'zeigtChat', 'alleDa', 'gurkeEgal', 'gurkeSchlaeft', 'schlange', 'empfiehlt', 'winkt')) ziel = kam;
    if (name === 'rot') {
      if (tut === 'schnuppert') ziel = vonAdam(0.13, 0.62, 0.24).toArray();
      if (tut === 'bittet' || tut === 'erklaert') ziel = Math.sin(ts * 1.2) > 0.2 ? gesicht : [-2, 0.6, 3];
      if (tut === 'egal') ziel = gesicht;
      if (tut === 'beleidigt') ziel = [1.6, 1.0, 1.4];
    }
    if (name === 'grau') {
      if (tut === 'yogaKatze' || tut === 'yogaFrage' || tut === 'yogaAdam') {
        o.streckt = tut === 'yogaKatze' ? smoothstep(0.4, 1.3, ts) : tut === 'yogaFrage' ? 1 - 0.3 * Math.sin(ts * 2) ** 2 : 1 - smoothstep(0.2, 0.8, ts);
        ziel = gesicht;
      }
      if (tut === 'gurkeKommt' || tut === 'gurkeLiegt') ziel = [GURKE[0], GURKE[1], GURKE[2]];
      if (tut === 'gurkeEgal' || tut === 'chillt') o.zu = smoothstep(0.8, 1.2, ts);
      if (tut === 'gurkeSchlaeft' || tut === 'schlange') o.zu = 1;
      if (tut === 'spiegelt') {
        o.pfote = pfoteHoch(ts);
        o.schief = 0.4 * kopfSchief(ts);
        // (halb zu ihm, halb zur Kamera)
        ziel = [0.05, 1.0, -0.16];
      }
      if (tut === 'winkt') o.pfote = smoothstep(0.2, 0.5, ts) * (0.86 + 0.14 * Math.sin(t * 9));
      if (tut === 'frisst') ziel = vonAdam(-0.05, 0.5, 0.35).toArray();
    }
    if (tut === 'chillt' && name !== 'schwarz') o.zu = smoothstep(0.6, 1.4, ts - KATZEN.indexOf(name) * 0.12);
    if (['lockt'].includes(tut)) ziel = vonAdam(LOCKT.x, 0.71, LOCKT.z).toArray();
    if (name === 'creme' && !k0(tut, 'alleDa', 'serviert', 'heimlich', 'liebt', 'essen', 'zeigtChat') && kat.wie === 'liegt') o.zu = 1;
    ort.lebt(name, t, ziel, o, schnitt);
  }
}
const YACHSE = new THREE.Vector3(0, 1, 0);
const k0 = (tut, ...liste) => liste.includes(tut);
/** Wer trainiert hier wen? Zweimal hebt die Katze die Pfote, dann legt sie den Kopf schief; Mini Adam macht es kurz danach nach. */
const pfoteHoch = (ts) => Math.max(smoothstep(0.4, 0.7, ts) * (1 - smoothstep(1.2, 1.5, ts)), smoothstep(2.0, 2.3, ts) * (1 - smoothstep(2.8, 3.1, ts)));
const kopfSchief = (ts) => smoothstep(3.2, 3.5, ts);

// --- Mini Adam ---------------------------------------------------------------------------------------------------------------
function stelleAdam(tut, ts) {
  const { adam, ort } = E;
  const { root } = adam;
  const wo = WO[tut] ?? 'stuhl';
  if (E.wo !== wo) {
    E.wo = wo;
    adam.setPose(wo === 'stuhl' ? 'drive' : 'stand');
  }
  // (auf dem Stuhl hält er das Mikrofon nur, wenn die Katzen daran riechen)
  adam.mic.visible = ['schnuppert', 'zeigtChat', 'empfiehlt', 'erklaert', 'egal', 'offensichtlich', 'strahlt', 'begruesst', 'besetzt', 'bittet', 'bittetNoch', 'raeumt'].includes(tut);
  let [rx, rz] = [0, 0];
  let [x, y, z, ry] = ORT[wo] ?? [0, 0, 0, 0];
  if (wo === 'stuhl') {
    adam.legL.rotation.x = adam.legR.rotation.x = -1.05;
    if (tut === 'setztSich') {
      // ein Hüpfer auf den Stuhl
      const k = smoothstep(0, 0.45, ts);
      const von = ORT.daneben;
      [x, y, z, ry] = [lerp(von[0], x, k), lerp(von[1], y, k) + 0.3 * Math.sin(k * Math.PI), lerp(von[2], z, k), lerp(von[3], ry, k)];
    }
    if (tut === 'aua') [rx, z] = [-0.16 * (1 - smoothstep(0.8, 1.6, ts)), z - 0.03 * (1 - smoothstep(0.8, 1.6, ts))];
    if (tut === 'beleidigt') ry = -0.75 * smoothstep(0.4, 0.9, ts);
    root.position.set(x, y, z);
    root.rotation.set(rx, ry, rz);
    return;
  }
  let beine;
  if (wo === 'wagen') {
    const k = tut === 'wagenRollt' ? clamp(ts / 2.7, 0, 1) : tut === 'wagenGeht' ? 1 - 0.9 * smoothstep(0.5, 2.4, ts) : 1;
    x = lerp(ROLLT.x0, ROLLT.x1, k);
    const laeuft = (tut === 'wagenRollt' && k < 1) || (tut === 'wagenGeht' && ts > 0.5);
    beine = laeuft ? 0.55 * Math.sin(ts * (tut === 'wagenGeht' ? 17 : 11)) : 0;
    root.position.set(x, 0.02 * Math.abs(beine), ROLLT.z);
    root.rotation.set(0.06, Math.PI / 2, 0);
    ort.sachen.wagen.position.set(x + ROLLT.vor, 0, ROLLT.z);
    ort.sachen.wagen.rotation.y = Math.PI / 2;
  } else {
    let phi = { gebueckt: 1, beruhigt: 1, fragtNach: 1 }[tut] ?? 0;
    if (tut === 'uebergabe') phi = smoothstep(0.7, 1.5, ts);
    if (tut === 'richtetAuf') phi = 1 - smoothstep(0.7, 2.0, ts);
    E.phi = phi * BEUGT;
    if (tut === 'egal') ry = lerp(ry, 1.35, smoothstep(0.2, 0.7, ts));
    if (tut === 'offensichtlich') ry = lerp(1.35, 0.5, smoothstep(0.5, 1.2, ts));
    if (tut === 'yogaAdam') {
      E.phi = 1.25 * smoothstep(0.2, 1.0, ts) * (1 - 0.7 * smoothstep(2.0, 2.4, ts)) + 0.05 * Math.sin(ts * 14) * smoothstep(1.0, 1.4, ts) * (1 - smoothstep(1.9, 2.1, ts));
      rz = 1.42 * smoothstep(1.95, 2.35, ts) ** 2;
    }
    rx = E.phi;
    // (er beugt sich in der Hüfte: Die Beine bleiben stehen)
    const h = adam.legL.position.y;
    beine = -rx * (1 - rz / 1.42);
    const s = Math.sin(rx) * h * (1 - rz / 1.42);
    root.position.set(x - Math.sin(ry) * s, y + h * (1 - Math.cos(rx)) * (1 - rz / 1.42) + 0.15 * (rz / 1.42), z - Math.cos(ry) * s);
    root.rotation.set(rx, ry, rz);
  }
  adam.legL.rotation.x = beine;
  adam.legR.rotation.x = E.wo === 'wagen' ? -beine : beine;
}

function sachen(R, tut, ts) {
  const { sachen: S } = E.ort;
  const danach = R.nr % 2 === 1;
  S.dose.visible = !danach && E.wo !== 'vorn';
  S.happen.visible = ['lockt', 'frisst', 'kommtRunter', 'klaut', 'naechste'].includes(tut) && !(tut === 'frisst' && ts > 1.5) && !(tut === 'klaut' && ts > 1.0) && !(tut === 'kommtRunter' && ts > 1.7);
  S.tasse.visible = S.teller.visible = danach && !['keineKatzen', 'werbegag', 'alleDa'].includes(tut) && !(tut === 'serviert' && ts < 0.1);
  S.gurke.visible = ['gurkeKommt', 'gurkeLiegt', 'gurkeEgal', 'gurkeSchlaeft', 'schlange'].includes(tut);
  S.wagen.visible = E.wo === 'wagen';
  S.verdeck.rotation.x = tut === 'wagenAuf' ? -1.15 * smoothstep(0.1, 0.5, ts) : ['wagenKatze', 'wagenGeht'].includes(tut) ? -1.15 : 0;
  S.dose.position.set(...DOSE);
  S.tasse.position.set(...TASSE);
  S.gurke.position.set(...GURKE);
  E.schaum.visible = (tut === 'heimlich' && ts > 1.1) || ['liebt', 'essen', 'waehltSpiel'].includes(tut);
  if (tut === 'pause' || tut === 'schimpft') S.dose.position.copy(vonAdam(0, 0.42, 0.27));
  if (tut === 'heimlich' || tut === 'liebt') S.tasse.position.copy(vonAdam(0, TRINKT.y(tut, ts) - 0.045, TRINKT.z(tut, ts)));
  if (tut === 'serviert') {
    // der Inhaber stellt sie hin
    const k = smoothstep(0.5, 1.3, ts);
    S.tasse.position.set(lerp(0.5, TASSE[0], k), lerp(1.08, TASSE[1], k * k), lerp(-0.24, TASSE[2], k));
  }
}
/** Leckerli und Gurke liegen in seiner rechten Hand, auch auf dem Weg dorthin (nach adamTut): so weit weg von ihrer Mitte. */
const IN_DER_HAND = { lockt: [0, 0.068, 0], naechste: [0, 0.04, 0.02], sonst: [0.02, 0.035, 0.04] };
function inDerHand(tut, ts) {
  const { happen, gurke } = E.ort.sachen;
  const { x, y, z } = handJetzt(E.adam, rechts);
  if (tut === 'gurkeKommt') {
    // … bis er sie auf den Tisch legt
    const k = smoothstep(0.5, 1.1, ts);
    const h = vonAdam(x + (-0.16 - rechts.pos.x) * k, y + 0.02 + (0.6 - rechts.pos.y) * k, z + 0.02 + (0.24 - rechts.pos.z) * k);
    gurke.position.set(lerp(h.x, GURKE[0], k), lerp(h.y, GURKE[1], k) + 0.1 * Math.sin(k * Math.PI), lerp(h.z, GURKE[2], k));
  }
  if (!happen.visible) return;
  const [dx, dy, dz] = IN_DER_HAND[tut] ?? IN_DER_HAND.sonst;
  happen.position.copy(vonAdam(x + dx, y + dy, z + dz));
}
/** Wo er die Tasse hält: erst trinkt er, dann ist sie vor seinem Bauch. */
const TRINKT = {
  y: (tut, ts) => (tut === 'heimlich' ? lerp(0.68, 0.5, smoothstep(0.9, 1.3, ts)) : 0.5 + 0.02 * Math.sin(ts * 3)),
  z: (tut, ts) => (tut === 'heimlich' ? lerp(0.27, 0.25, smoothstep(0.9, 1.3, ts)) : 0.25),
};
E.happen = [-0.04, 0.52, 0.29];
/** So hoch hält er das Leckerli für die Katze ganz oben: höher reicht sein Arm nicht (sonst schwebt es über der Hand). */
const LOCKT = { x: -0.33, y: (ts) => 0.65 + 0.025 * Math.sin(ts * 9), z: 0.12 };

/** Ein Punkt der Szene im Rahmen von Mini Adams Körper. */
const inAdam = ([x, y, z]) => {
  E.adam.root.updateMatrix();
  return Q.set(x, y, z).applyMatrix4(new THREE.Matrix4().copy(E.adam.root.matrix).invert());
};
const kopfVon = (wer, y = 1.55) => [wer.fig.position.x, wer.fig.position.y + y, wer.fig.position.z];

function adamTut(R, tut, ts) {
  const { adam, ort } = E;
  const t = m.worldT;
  const s = R.phase === 'besuch' || R.phase === 'danach' ? R.schritt : null;
  const redet = redetGerade(R, 'adam');
  const w = t * 5.2;
  const auf = redet * (0.5 + 0.5 * Math.sin(w));
  const sitzt = E.wo === 'stuhl';
  // Auf dem Tisch liegen die Hände, sonst hängen sie
  const flach = sitzt ? 0.36 : 0.3;
  greift(rechts, sitzt ? -0.17 : -0.26, flach + 0.17 * auf, (sitzt ? 0.22 : 0.12) + 0.03 * auf, 0, -1 + 1.4 * auf, 0.5);
  greift(links, sitzt ? 0.17 : 0.26, flach + 0.02 * Math.sin(w * 0.5), sitzt ? 0.22 : 0.12, 0, -1, 0.5);
  if (adam.mic.visible) greift(links, 0.13, 0.5, 0.2, -0.7, -0.1, 0.2);
  const k = smoothstep(0.05, 0.4, ts);
  const kam = (h, x, y, z, anteil = k) => {
    const p = inAdam(kameraOrt(R)).clone();
    greiftZu(h, anteil, x, y, z, p.x - x, p.y - y, p.z - z);
  };
  if (tut === 'begruesst') kam(rechts, -0.26, 0.68 + 0.03 * Math.sin(w * 1.6), 0.08);
  else if (tut === 'bittet' || tut === 'bittetNoch') {
    // er zeigt höflich auf seinen Stuhl
    greiftZu(rechts, k, -0.12, 0.48 + 0.03 * Math.sin(w), 0.28, 0, 0.8, 0.6);
  } else if (tut === 'schnuppert') greift(links, 0.13, 0.52, 0.26, -0.6, 0, 0.5);
  else if (tut === 'zeigtChat') kam(rechts, -0.24, 0.6 + 0.03 * Math.sin(w), 0.2);
  else if (tut === 'lockt') greiftZu(rechts, k, LOCKT.x, LOCKT.y(ts), LOCKT.z, 0, 0.6, -0.7);
  else if (tut === 'frisst' || tut === 'klaut' || tut === 'kommtRunter') greiftZu(rechts, 1, E.happen[0] - 0.02, E.happen[1] - 0.035, E.happen[2] - 0.04, 0, 1, 0.2);
  else if (tut === 'aua') {
    // die Hand weg und schütteln
    greift(rechts, -0.24 + 0.05 * Math.sin(ts * 22) * (1 - smoothstep(0.9, 1.3, ts)), 0.66, 0.1, 0.3, 0.1, 1);
  } else if (tut === 'naechste') greiftZu(rechts, k, -0.26, 0.62, 0.22, 0, 0.7, 0.6);
  else if (tut === 'pause') {
    // er hält die Dose fest
    greift(rechts, -0.075, 0.46, 0.26, 1, 0, -0.2);
    greift(links, 0.075, 0.46, 0.26, -1, 0, -0.2);
  } else if (tut === 'schimpft') {
    greift(links, 0.075, 0.46, 0.26, -1, 0, -0.2);
    greift(rechts, -0.2, 0.66 + 0.05 * Math.sin(ts * 8) * redet, 0.2, 0.3, 0, 1);
  } else if (tut === 'beleidigt' || tut === 'egal') {
    // die Arme verschränkt
    greiftZu(rechts, k, 0.09, 0.44, 0.2, 0.3, -0.2, -1);
    greiftZu(links, k, -0.09, 0.41, 0.22, -0.3, -0.2, -1);
  } else if (E.phi > 0.3 && E.wo === 'vorn') {
    // vorgebeugt stützt er sich auf die Knie
    const g = smoothstep(0.3, 0.8, E.phi);
    greiftZu(rechts, g, -0.17, 0.2, 0.2, 0, -1, 0.2);
    greiftZu(links, g, 0.17, 0.2, 0.2, 0, -1, 0.2);
  } else if (tut === 'strahlt') {
    // eine Hand geht zur Katze hinauf
    kam(rechts, -0.26, 0.66 + 0.02 * Math.sin(w), 0.1);
    greiftZu(links, k, 0.25, 0.6, 0.02, -0.4, 0.2, -0.9);
  } else if (tut === 'heimlich' || tut === 'liebt') {
    const [y, z] = [TRINKT.y(tut, ts), TRINKT.z(tut, ts)];
    greift(rechts, -0.07, y, z, 1, 0, -0.2);
    greift(links, 0.07, y, z, -1, 0, -0.2);
  } else if (tut === 'spiegelt') {
    greiftZu(rechts, pfoteHoch(ts - 0.35), -0.24, 0.7, 0.2, 0.2, -0.2, 1);
  } else if (tut === 'winkt') kam(rechts, -0.26 + 0.05 * Math.sin(t * 9), 0.72, 0.1);
  else if (tut === 'empfiehlt') kam(rechts, -0.25, 0.6 + 0.04 * Math.sin(w), 0.16);
  else if (tut === 'alleDa') {
    const g = smoothstep(0.3, 0.6, ts);
    greiftZu(rechts, g, -0.27, 0.72, 0.1, 0.2, 0, 1);
    greiftZu(links, g, 0.27, 0.72, 0.1, -0.2, 0, 1);
  } else if (tut === 'gurkeKommt') {
    const g = smoothstep(0.5, 1.1, ts);
    greift(rechts, lerp(-0.16, 0.0, g), lerp(0.6, 0.42, g), lerp(0.24, 0.36, g), 0, -1, 0.3);
  } else if (tut === 'yogaAdam') {
    const g = smoothstep(0.2, 0.9, ts);
    greiftZu(rechts, g, -0.2, 0.72, 0.18, 0, 0.2, 1);
    greiftZu(links, g, 0.2, 0.72, 0.18, 0, 0.2, 1);
  } else if (E.wo === 'wagen') {
    // die Hände am Griff
    for (const [h, seite] of [[rechts, -1], [links, 1]]) greift(h, seite * 0.12, WAGEN.griff[1] - 0.03, ROLLT.vor + WAGEN.griff[2] - 0.02 + 0.18, 0, -1, 0.2);
    if (tut === 'wagenKatze') greift(rechts, -0.24, 0.74, 0.1, 0.2, 0, 1);
  }
  const reach = Object.assign(rechts, { k: 1 });
  const reach2 = Object.assign(links, { k: 1 });

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst dorthin, wo etwas geschieht
  const katze = (n) => {
    const { root } = ort.katzen[n];
    return [root.position.x, root.position.y + 0.38, root.position.z];
  };
  let ziel;
  if (R.phase === 'aus') ziel = [0.4, 1.0, 5];
  else if (R.phase === 'wahl') ziel = Math.sin(t * 1.1) > -0.3 ? kameraOrt(R) : R.nr % 2 ? kopfVon(ort.wirt) : katze('grau');
  else if (s?.zu === 'chat' || tut === 'zeigtChat' || tut === 'winkt') ziel = kameraOrt(R);
  else if (tut === 'begruesst') ziel = kameraOrt(R);
  else if (['besetzt', 'bittet', 'bittetNoch', 'raeumt', 'setztSich', 'schnuppert', 'klaut', 'schimpft'].includes(tut)) ziel = katze('rot');
  else if (tut === 'lockt' || tut === 'kommtRunter') ziel = katze('schwarz');
  else if (tut === 'naechste') ziel = katze('rot');
  else if (['frisst', 'aua', 'pause', 'gurkeKommt', 'gurkeLiegt', 'gurkeEgal', 'gurkeSchlaeft', 'spiegelt'].includes(tut)) ziel = katze('grau');
  else if (tut === 'beleidigt') ziel = [-2.2, 1.2, 0.6];
  else if (tut === 'egal') ziel = ts < 2.2 ? [2.5, 1.2, 1.4] : katze('rot');
  else if (tut === 'erklaert') ziel = ts < 1.2 ? kopfVon(ort.wirt) : katze('rot');
  else if (tut === 'offensichtlich') ziel = ts < 0.8 ? [2.5, 1.2, 1.4] : katze('rot');
  else if (tut === 'uebergabe') ziel = ts < 0.9 ? kopfVon(ort.wirt) : null;
  else if (E.phi > 0.3 && E.wo === 'vorn') ziel = kameraOrt(R);
  else if (tut === 'alleDa') ziel = [0.6 * Math.sin(ts * 2.2), 1.2, 0.3];
  else if (E.wo === 'matte') ziel = tut === 'yogaAdam' && ts > 0.4 ? null : katze('grau');
  else if (E.wo === 'wagen') ziel = tut === 'wagenRollt' || tut === 'wagenGeht' ? [3, 0.8, 2.6] : tut === 'wagenSteht' ? kopfVon(ort.wirt) : katze('tiger');
  else ziel = kopfVon(ort.wirt);
  if (ziel) {
    const p = inAdam(ziel);
    adam.lookAt([p.x, p.y, p.z], 0.3);
  } else adam.lookAt([0, 0.5, 2], 0.3);
  adam.animate(t, { reach, reach2, talk: redet > 0 ? 1 : 0 });
  if (tut === 'spiegelt') adam.head.rotation.z += 0.35 * kopfSchief(ts - 0.4);
}

// --- Der Inhaber ---------------------------------------------------------------------------------------------------------------
function inhaber(R, tut, ts) {
  const { wirt, katzen: K } = E.ort;
  const redet = redetGerade(R, 'katzenwirt');
  wirt.wo(E.wo === 'vorn' ? WIRT_VORN : E.wo === 'matte' || E.wo === 'wagen' ? WIRT_SEITE : WIRT);
  wirt.spiele((h, t) => {
    const gestik = (seite, w = redet) => HA.hand(h, seite, 0.2, -0.3 + 0.12 * Math.sin(t * 5.3 + seite), 0.55, 0.8, -0.7, -0.1, w);
    if (tut === 'uebergabe') {
      // hinunter zur Katze, mit ihr hoch und hinüber
      const p = K.rot.root.position;
      const w = smoothstep(0.05, 0.4, ts) * (1 - smoothstep(2.3, 2.7, ts));
      const runter = smoothstep(0.05, 0.4, ts) * (1 - smoothstep(0.45, 1.1, ts));
      h[H.rx] += 0.75 * runter + 0.12 * w;
      h[H.bx] += 0.35 * runter;
      h[H.py] -= 0.1 * runter;
      for (const seite of [-1, 1]) reicht(h, wirt, seite, [p.x + 0.03, p.y + 0.12, p.z + seite * 0.1], w);
      h[H.kx] += 0.25;
      return;
    }
    if (tut === 'serviert') {
      const w = 1 - smoothstep(1.3, 1.8, ts);
      const p = E.ort.sachen.tasse.position;
      reicht(h, wirt, -1, [p.x + 0.09, p.y + 0.05, p.z], w);
      h[H.rx] += 0.32 * smoothstep(0.4, 1.1, ts) * w;
      h[H.kx] += 0.15 + 0.05 * Math.sin(t * 6) * redet;
      gestik(1, redet * 0.6);
      return;
    }
    if (tut === 'besuch' || tut === 'schlange') h[H.kx] += tut === 'besuch' ? 0.42 * smoothstep(0.7, 1.2, ts) : 0.2;
    else h[H.kx] += (E.wo === 'stuhl' ? 0.16 : 0.2) + 0.05 * Math.sin(t * 6.3) * redet;
    if (tut === 'besuch') h[H.ky] += 0.35 * smoothstep(0.7, 1.2, ts);
    if (tut === 'werbegag' || tut === 'keineKatzen') h[H.ky] -= 0.35;
    if (tut === 'wagenGeht') {
      // zur Tür zeigen
      reicht(h, wirt, -1, [-1.6, 1.5, 2.6], smoothstep(0.1, 0.5, ts));
      return;
    }
    gestik(-1);
    gestik(1, 0.5 * redet);
    h[H.kz] += 0.04 * Math.sin(t * 5.1) * redet;
  });
}

// --- Bild --------------------------------------------------------------------------------------------------------------
const erste = (R) => R.frage === KATZENCAFE_BESUCH.wahlen.leckerli;
const bild = (R) => (R.phase === 'aus' ? (R.nr % 2 ? 'leer' : 'totale') : R.phase === 'wahl' ? (erste(R) ? 'wartetErst' : 'wartetDann') : R.schritt?.bild);
const kameraOrt = (R) => KATZENCAFE_SHOTS[bild(R) ?? 'tisch'].pos;

function zeichne(R, { probe, schnitt }) {
  const aus = R.nr % 2 ? 'keineKatzen' : 'begruesst';
  const tut = R.phase === 'aus' ? aus : R.phase === 'wahl' ? (erste(R) ? 'waehltLeckerli' : 'waehltSpiel') : tutJetzt(R) ?? aus;
  const ts = R.phase === 'aus' ? 0 : seitJetzt(R);
  if (R.phase === 'aus') {
    E.schnitt = true;
    GEHT[aus]();
  }
  stelleAdam(tut, ts);
  sachen(R, tut, ts);
  katzen(R, tut, ts, schnitt);
  inhaber(R, tut, ts);
  adamTut(R, tut, ts);
  inDerHand(tut, ts);
  if (probe) {
    E.ort.probe();
    E.schaum.visible = true;
  }
}

/** Was außer den Leuten weich hinübergeht (hinueber.js). */
const dinge = (ort) => [ort.sachen.dose];

/** Diese Szene für erlebnis.js. */
export const KATZENCAFE_SZENE = { name: 'Das Katzencafé: Besuch', shots: KATZENCAFE_SHOTS, licht: IM_CAFE, bauen, beginnt, endet, schritt, bild, zeichne, dinge, frei: [-0.4, 2.6, 5.2] };

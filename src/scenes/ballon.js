// Die Ballonfahrt in Warstein (game/erlebnis.js, Sätze: data-erlebnis-ballon.js). Mini Adam hilft lieber nicht, steigt in den Korb und hebt
// wirklich ab. Oben sucht der Spieler aus, was er macht, dann geht es in drei Hüpfern wieder herunter. Beim nächsten Besuch trägt er
// die falsche Tasche und wird getauft: mit Feuer, Wasser oder Erde.
//
// Wiese, Ballon, Pilot und seine Sachen gehören zum Ort (kit/ballon.js, world/xxl/ballon.js), Mini Adam bringt die Szene mit. Alles steht
// im Rahmen der Wiese: y = 0 ist der Platz, +z zeigt zum heranfahrenden Wagen, −x zur Straße. Einstellungen mit bei: 'korb' fahren im
// Ballon mit, sie zählen ab der Mitte seines Bodens. Wie hoch er gerade ist, hängt nur vom Schritt und dessen Zeit ab (lage). Was jede
// dieser Szenen gleich macht, steht in erlebnis.js.
import * as THREE from 'three';
import { AM_HIMMEL, KORB, WIESE } from '../world/kit/ballon.js';
import { EIMER, KISTE, PILOT_KORB, PILOT_WIESE, TASCHEN } from '../world/xxl/ballon.js';
import * as HA from '../world/kit/haltung.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { clamp, lerp, smoothstep } from '../util.js';
import { m } from './context.js';
import { greift, greiftZu, hand, redet as redetGerade, reicht, seitJetzt, tutJetzt } from './erlebnis-spiel.js';

const { H } = HA;
const B0 = WIESE.boden;
/** So hoch fahren sie (m über der Wiese). */
export const OBEN = 24;
/** Nach so vielen Sekunden setzt der Korb auf, wenn ein Schritt mit einem Plumps beginnt (audio.js ballon 1). */
const PLUMPS = 0.35;
/** Mini Adams Plätze auf der Wiese: x, y, z, Blick. */
const ORT = {
  wiese: [1.2, B0, 2.0, 0.12],
  davor: [-0.72, B0, 1.74, 0.2],
  taschen: [1.42, B0, 1.42, -0.3],
  falsch: [1.55, B0, 1.75, 0.05],
  taufe: [1.24, B0, 1.5, 0.12],
};
/** Und im Korb: auf der Kiste (Rahmen des Korbs). */
const IM_KORB = [KISTE.x, KORB.platte + KISTE.h, KISTE.z];
/** Der Pilot bei der Taufe: gleich neben ihm. */
const PILOT_TAUFE = { x: 0.7, y: B0, z: 1.16, ry: 0.5 };
/** So sitzt die Erde auf seiner Mütze (Rahmen des Kopfs). */
const AUF_KAPPE = [0, 0.322, -0.01];

const LICHT = { tag: 3, nacht: 13, weit: 8, winkel: 0.95, von: [1.6, 3.2, 4.6], zu: [0.2, 1.0, 1.0] };
const KORBLICHT = { ...LICHT, von: [0.7, 2.1, 3.4], zu: [0.1, 1.3, 0], weit: 7 };
const korb = (o) => ({ bei: 'korb', licht: KORBLICHT, ...o });

/** Einstellungen (Felder: erlebnis.js). */
export const BALLON_SHOTS = {
  totale: { pos: [2.6, 1.25, 10.4], look: [-0.5, 4.75, 0.7], fov: 56, quer: 50, hin: [-0.85, -0.1, -4.6], blick: [1.05, -3.35, 0.9], dauer: 5, hoch: { pos: [2.4, 1.25, 11.6], look: [-0.6, 5.2, 0.7], quer: 40 } },
  adam: { pos: [1.75, 1.06, 3.95], look: [0.78, 1.0, 1.6], fov: 42, quer: 42, hin: [-0.05, 0, -0.14] },
  rein: { pos: [0.35, 1.25, 4.35], look: [-0.86, 1.02, 0.9], fov: 42, quer: 40, hin: [0, 0, -0.16] },
  heiss: korb({ pos: [0.75, 1.0, 2.35], look: [0.16, 1.62, 0], fov: 52, quer: 48, hin: [-0.03, 0, -0.1] }),
  beide: korb({ pos: [0.2, 1.5, 2.6], look: [0.02, 1.4, 0], fov: 42, felder: 40, hin: [0, 0, -0.1] }),
  start: korb({ pos: [1.45, 1.75, 2.75], look: [0.1, 1.3, 0], fov: 50, felder: 48, hin: [-0.05, 0.1, -0.1], dauer: 5 }),
  oben: korb({ pos: [1.05, 1.5, 2.45], look: [0.22, 1.35, 0], fov: 44, felder: 42, hin: [-0.05, 0, -0.12], hoch: { look: [0.22, 1.42, 0] } }),
  wartet: korb({ pos: [0.95, 1.4, 2.35], look: [0.44, 1.2, 0.3], fov: 40, quer: 40, tafel: true, hin: [-0.03, 0, -0.08], hoch: { look: [0.44, 1.36, 0.3] } }),
  inDerHand: korb({ pos: [0.95, 1.3, 2.3], look: [0.36, 1.3, 0.3], fov: 42, quer: 40, hin: [-0.04, 0, -0.1] }),
  runter: korb({ pos: [1.75, 1.75, 2.2], look: [0.32, 0.9, 0.1], fov: 56, quer: 50, hin: [-0.06, 0.08, -0.08] }),
  bunt: korb({ pos: [0.3, 1.2, 2.9], look: [0.34, 1.52, 0], fov: 48, quer: 48, hin: [0, 0, -0.1] }),
  dose: korb({ pos: [0.98, 1.5, 2.6], look: [1.12, 1.55, 0], fov: 44, quer: 44, hin: [-0.02, 0, -0.08], hoch: { look: [0.94, 1.55, 0] } }),
  dosePilot: korb({ pos: [0.34, 1.6, 2.6], look: [0.3, 1.52, 0], fov: 46, quer: 46, hin: [0, 0, -0.08] }),
  schrauber: korb({ pos: [1.15, 1.5, 2.75], look: [-0.72, 1.6, 0], fov: 46, quer: 50, hin: [-0.05, 0, -0.06], hoch: { look: [-0.55, 1.6, 0] } }),
  boden: { pos: [0.5, 0.78, 4.15], look: [-1.02, 1.12, 0.75], fov: 48, felder: 44, hin: [-0.04, 0, -0.14], hoch: { look: [-1.02, 1.6, 0.75] } },
  landet: { pos: [0.1, 1.2, 3.35], look: [-0.9, 1.14, 0.8], fov: 42, quer: 40, hin: [-0.03, 0, -0.1], hoch: { look: [-0.9, 1.38, 0.8] } },
  beideUnten: { pos: [-0.98, 1.5, 3.55], look: [-1.26, 1.4, 0.7], fov: 42, felder: 40, hin: [0, 0, -0.1], hoch: { look: [-1.26, 1.62, 0.7] } },
  taschen: { pos: [0.82, 1.3, 4.5], look: [0.78, 0.92, 1.0], fov: 44, felder: 44, hin: [0, 0, -0.16], hoch: { look: [0.78, 1.22, 1.0] } },
  falsch: { pos: [1.2, 1.02, 3.85], look: [1.28, 0.86, 1.6], fov: 42, felder: 42, hin: [0, 0, -0.14], hoch: { look: [1.28, 1.2, 1.6] } },
  pilot: { pos: [1.42, 1.3, 3.65], look: [0.98, 1.1, 1.2], fov: 42, felder: 42, hin: [-0.03, 0.02, -0.12], hoch: { look: [0.98, 1.5, 1.2] } },
  adam2: { pos: [1.5, 1.0, 3.3], look: [1.12, 0.92, 1.5], fov: 40, felder: 40, hin: [-0.02, 0, -0.1], hoch: { look: [1.12, 1.32, 1.5] } },
  wartetTaufe: { pos: [1.42, 1.1, 3.3], look: [1.24, 0.86, 1.5], fov: 40, quer: 40, tafel: true, hin: [-0.02, 0, -0.08], hoch: { look: [1.24, 1.0, 1.5] } },
  taufe: { pos: [1.5, 1.2, 3.55], look: [1.02, 1.02, 1.4], fov: 43, felder: 42, hin: [-0.02, 0, -0.1], hoch: { look: [1.02, 1.42, 1.4] } },
  urkunde: { pos: [1.42, 1.1, 3.5], look: [1.02, 0.95, 1.4], fov: 44, felder: 42, hin: [-0.02, 0, -0.1], hoch: { look: [1.02, 1.32, 1.4] } },
  // (von links: Der Pilot steht dann neben ihm und nicht ohne Kopf hinter ihm)
  telefon: { pos: [0.74, 0.98, 3.0], look: [1.25, 0.86, 1.5], fov: 38, quer: 38, hin: [0.02, 0, -0.1] },
};

// ort – was der Ort dazu gebaut hat, adam, da – das erste Bild ist gestellt, wo – Mini Adams Platz, taufe – was er schon abbekommen hat,
// eimer – so weit hat der Pilot den Eimer aufgehoben (0 … 1), leer – er hat ihn ausgekippt
const E = { ort: null, adam: null, da: false, wo: '', bild: '', eimer: 0, leer: false };
const rechts = hand(-1);
const links = hand(1);
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const M = new THREE.Matrix4();
const N = new THREE.Matrix4();

function bauen(rahmen) {
  E.adam = buildMiniAdam({ curved: true, seed: 71 });
  E.adam.root.rotation.order = 'YXZ';
  rahmen.add(E.adam.root);
}

function beginnt(ort) {
  Object.assign(E, { ort, da: false, wo: '', bild: '', eimer: 0, leer: false });
}

function endet(ort) {
  // (die Erde hängt an seinem Kopf: ruhe holt sie zurück)
  ort.ruhe();
  E.ort = null;
}

/** Wo Mini Adam ist, je nachdem, was er tut (sonst: im Korb). */
const WO = {
  begruesst: 'wiese', wartet: 'wiese', klettert: 'davor',
  bittet: 'taschen', nimmt: 'taschen', falsch: 'falsch', hilfe: 'falsch',
  erklaert: 'taufe', keinBock: 'taufe', feierlich: 'taufe', machtMit: 'taufe', fragtTaufe: 'taufe',
  feuerDa: 'taufe', feuer: 'taufe', eimerDa: 'taufe', guss: 'taufe', erde: 'taufe', erdeDrauf: 'taufe', alles: 'taufe',
  ueberreicht: 'taufe', ehre: 'taufe', telefon: 'taufe', spricht: 'taufe',
};
const MIENE = {
  begruesst: ['happy', 3], wartet: ['proud', 3], klettert: ['joy', 3], heiss: ['ouch', 2.4], eng: ['startled', 2], steigt: ['startled', 4], ruhig: ['happy', 3],
  haelt: ['proud', 3], guckt: ['joy', 3.4], fragtHuepfen: ['joy', 2.4], winktAb: ['happy', 1.6], huepft: ['joy', 3], rappt: ['proud', 4], verbeugt: ['happy', 2], geniesst: ['happy', 4],
  zeigtDose: ['startled', 3], beruhigt: ['sad', 2.4], staunt: ['startled', 3], sinkt: ['startled', 4], zaehlt: ['startled', 2], hebtNochmal: ['startled', 2.6], butterweich: ['proud', 2.4], dachte: ['startled', 2.4], gut: ['happy', 3],
  bittet: ['happy', 3], nimmt: ['proud', 3], falsch: ['startled', 3], hilfe: ['proud', 3], erklaert: ['startled', 2], keinBock: ['sad', 3], feierlich: ['startled', 2.4], machtMit: ['happy', 3],
  feuerDa: ['startled', 4], feuer: ['startled', 3], eimerDa: ['startled', 2.6], guss: ['ouch', 3], erde: ['startled', 3], erdeDrauf: ['sad', 3], alles: ['ouch', 4.4],
  ueberreicht: ['joy', 2.6], ehre: ['proud', 3], telefon: ['happy', 2.4], spricht: ['proud', 4],
};

/** Ein Schritt beginnt. */
function schritt(s) {
  if (MIENE[s.tut]) E.adam.setMood(...MIENE[s.tut]);
  E.bild = s.bild;
}

// --- Der Ballon ------------------------------------------------------------------------------------------------------------------------
/** In der Luft und unterwegs dorthin: So hoch ist er (m) nach ts Sekunden des Schritts. Sonst steht er am Boden. */
const HOCH = {
  steigt: (ts) => (ts < 5 ? 0.42 * ts * ts : 10.5 + 4.2 * (ts - 5)),
  ruhig: (ts) => OBEN - 6 * Math.exp(-ts / 1.5),
  sinkt: (ts) => OBEN - 2.6 * Math.max(0, ts - 0.4),
  // (er zählt herunter: fünfzig, vierzig, zwanzig, zehn)
  zaehlt: (ts) => 0.52 - 0.44 * smoothstep(0.2, 3.6, ts),
  hebtNochmal: (ts) => (ts < PLUMPS ? 0.08 * (1 - ts / PLUMPS) : 0.62 * smoothstep(PLUMPS, 2.2, ts)),
  butterweich: (ts) => (ts < PLUMPS ? 0.62 * (1 - (ts / PLUMPS) ** 2) : 0.3 * smoothstep(PLUMPS, 1.7, ts)),
  dachte: (ts) => (ts < PLUMPS ? 0.3 * (1 - (ts / PLUMPS) ** 2) : 0),
};
/** Dabei ist er ganz oben. */
const LUFT = new Set(['wahl', 'haelt', 'guckt', 'fragtHuepfen', 'winktAb', 'huepft', 'rappt', 'verbeugt', 'geniesst', 'zeigtDose', 'beruhigt', 'staunt']);
/** So stark brennt die Flamme. */
const HEIZT = {
  heiss: (ts) => smoothstep(0.05, 0.2, ts) * (1 - smoothstep(1.9, 2.2, ts)),
  steigt: (ts) => smoothstep(0.05, 0.2, ts) * (1 - smoothstep(3.0, 3.4, ts)),
};
/** Drei Hüpfer: Wie hoch ist er gerade in der Luft (0 … 1), und wie tief gibt der Korb danach nach (0 … 1)? */
const TAKT = 0.86;
const huepfer = (ts) => {
  const t = ts - 0.25;
  if (t < 0 || t > 3 * TAKT) return [0, t > 0 ? Math.exp(-(t - 3 * TAKT) * 4) * Math.sin((t - 3 * TAKT) * 9) : 0];
  const k = (t % TAKT) / TAKT;
  return [k < 0.6 ? 4 * (k / 0.6) * (1 - k / 0.6) : 0, k > 0.6 ? Math.sin(((k - 0.6) / 0.4) * Math.PI) : t > TAKT && k < 0.2 ? -0.3 * Math.sin((k / 0.2) * Math.PI) : 0];
};
function lage(R, tut, ts) {
  const { ort } = E;
  const t = m.game.t;
  let hoch = 0;
  let [neigt, rollt] = [0, 0];
  const luft = LUFT.has(tut) && !(tut === 'wahl' && R.nr % 2);
  if (luft) hoch = OBEN;
  else if (HOCH[tut]) hoch = HOCH[tut](ts);
  const frei = smoothstep(0.3, 6, hoch);
  // oben wiegt er sich ganz leicht
  hoch += frei * 0.16 * Math.sin(t * 0.6);
  neigt += frei * 0.012 * Math.sin(t * 0.8);
  rollt += frei * 0.016 * Math.sin(t * 0.65 + 1);
  if (tut === 'steigt') rollt += 0.05 * Math.sin(ts * 5) * Math.exp(-ts * 0.9);
  if (tut === 'huepft') {
    const [, gibt] = huepfer(ts);
    hoch -= 0.13 * gibt;
    rollt += 0.045 * Math.sin(ts * 7.2) * smoothstep(0.7, 1.1, ts);
  }
  // beim Aufsetzen kippelt er
  if (['hebtNochmal', 'butterweich', 'dachte'].includes(tut) && ts > PLUMPS) {
    const w = Math.exp(-(ts - PLUMPS) * 2.4);
    rollt += (tut === 'dachte' ? 0.13 : 0.06) * Math.sin((ts - PLUMPS) * 9) * w;
    neigt += 0.04 * Math.sin((ts - PLUMPS) * 7) * w;
  }
  // (liegt er schief auf, steht er auf einer Kante und sinkt nicht ein)
  if (hoch < 0.4) hoch = Math.max(hoch, (Math.abs(Math.sin(rollt)) * KORB.w) / 2 + (Math.abs(Math.sin(neigt)) * KORB.d) / 2);
  const wind = 0.4 + frei;
  ort.stelle({ hoch, neigt, rollt, schwingt: [0.012 * wind * Math.sin(t * 0.7) - 0.5 * neigt, 0.016 * wind * Math.sin(t * 0.53 + 1) - 0.5 * rollt] });
  ort.heizt(HEIZT[tut]?.(ts) ?? (R.phase === 'aus' ? Math.max(0, Math.sin(t * 1.4)) ** 0.5 * 0.8 : 0));
  // Die Zuckerdose verliert an Höhe, die anderen treiben dahin
  for (const [n, o] of Object.entries(ort.himmel)) {
    const { ort: wo, takt } = AM_HIMMEL[n];
    let y = wo[1] + 0.5 * Math.sin(t * 0.14 + takt * 2);
    if (n === 'dose') y += tut === 'zeigtDose' ? 1.6 - 1.0 * Math.min(ts, 5) : tut === 'beruhigt' ? -1.6 - 0.8 * Math.min(ts, 5) : tut === 'staunt' ? -9 : 1.6;
    o.position.set(KORB.x + wo[0] + 1.2 * Math.sin(t * 0.05 + takt), B0 + y, KORB.z + wo[2]);
  }
  ort.fahrt.updateMatrix();
}
/** Ein Punkt im Rahmen des Korbs, im Rahmen der Wiese. */
const vomKorb = ([x, y, z]) => S.set(x, y, z).applyMatrix4(E.ort.fahrt.matrix).toArray();

// --- Mini Adam ---------------------------------------------------------------------------------------------------------------------------
function stelleAdam(R, tut, ts) {
  const { adam, ort } = E;
  const { root, legL, legR } = adam;
  const wo = tut === 'wahl' ? (R.nr % 2 ? 'taufe' : 'korb') : WO[tut] ?? 'korb';
  if (E.wo !== wo) {
    E.wo = wo;
    adam.setPose('stand');
  }
  adam.mic.visible = wo === 'wiese' || tut === 'rappt';
  let [bl, br, spreizt] = [0, 0, 0];
  if (wo === 'korb') {
    let [x, y, z] = IM_KORB;
    let [rx, ry, rz] = [0, 0, 0];
    if (tut === 'heiss') {
      // er macht sich klein
      const k = smoothstep(0.15, 0.4, ts) * (1 - smoothstep(2.0, 2.4, ts));
      rx = 0.16 * k;
      z -= 0.06 * k;
      y -= 0.03 * k;
      x += 0.015 * Math.sin(ts * 26) * k;
    } else if (tut === 'eng') x += 0.03 * Math.sin(ts * 5) * (1 - smoothstep(1.6, 2.2, ts));
    else if (tut === 'guckt') [rx, ry] = [0.2 * smoothstep(0.1, 0.6, ts), 0.5 * smoothstep(0, 0.5, ts)];
    else if (tut === 'haelt') rx = 0.08;
    else if (tut === 'huepft') {
      const [h, gibt] = huepfer(ts);
      y += 0.26 * h - 0.02 * Math.max(0, gibt);
      [bl, br, spreizt] = [-0.35 * h, -0.35 * h, 0.12 * h];
    } else if (tut === 'rappt') {
      y += 0.018 * Math.abs(Math.sin(ts * Math.PI * 1.5));
      rz = 0.07 * Math.sin(ts * Math.PI * 1.5);
      ry = 0.15 * Math.sin(ts * Math.PI * 0.75);
    } else if (tut === 'verbeugt') rx = 0.42 * Math.sin(smoothstep(0.1, 1.5, ts) * Math.PI);
    else if (tut === 'zeigtDose' || tut === 'staunt') ry = (tut === 'staunt' ? -0.3 : 0.12) * smoothstep(0, 0.5, ts);
    else if (['hebtNochmal', 'butterweich', 'dachte'].includes(tut) && ts > PLUMPS) y += 0.09 * Math.abs(Math.sin((ts - PLUMPS) * 8)) * Math.exp(-(ts - PLUMPS) * 4);
    ort.fahrt.updateMatrix();
    M.copy(ort.fahrt.matrix).multiply(N.makeRotationFromEuler(EU.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)).decompose(root.position, root.quaternion, S);
  } else {
    let [x, y, z, ry] = ORT[wo];
    let [rx, rz] = [0, 0];
    if (tut === 'klettert') {
      // erst redet er, dann ein Satz über den Rand in den Korb
      const k = clamp((ts - 1.75) / 0.75, 0, 1);
      const [zx, zy, zz] = vomKorb(IM_KORB);
      const duckt = smoothstep(1.45, 1.7, ts) * (1 - smoothstep(1.75, 1.85, ts));
      y -= 0.04 * duckt;
      rx = 0.18 * duckt;
      [x, y, z] = [lerp(x, zx, k), lerp(y, zy, k) + 0.62 * 4 * k * (1 - k) * 0.95, lerp(z, zz, k)];
      ry *= 1 - k;
      [bl, br] = [-1.0 * Math.sin(k * Math.PI), -0.7 * Math.sin(k * Math.PI)];
      spreizt = 0.25 * Math.sin(k * Math.PI);
      if (ts > 2.5) y += 0.05 * Math.abs(Math.sin((ts - 2.5) * 9)) * Math.exp(-(ts - 2.5) * 4);
    } else if (tut === 'nimmt') {
      // zur Tasche, bücken, hochheben
      const k = smoothstep(0, 0.35, ts);
      ry = lerp(ry, -1.45, k * (1 - smoothstep(1.0, 1.4, ts))) + 0.3 * smoothstep(1.0, 1.4, ts);
      rx = 0.42 * smoothstep(0.35, 0.7, ts) * (1 - smoothstep(0.85, 1.15, ts));
      x -= 0.14 * k;
    } else if (tut === 'falsch') ry += 0.05 * Math.sin(ts * 4) * (1 - smoothstep(1.6, 2, ts));
    else if (tut === 'feuer' || tut === 'feuerDa') {
      // er lehnt sich weg vom Feuer
      const k = tut === 'feuer' ? 1 - 0.4 * smoothstep(1.6, 2, ts) : smoothstep(0, 0.4, ts);
      rz = -0.09 * k;
      x += 0.01 * Math.sin(ts * 24) * k;
    } else if (tut === 'guss' || (tut === 'alles' && ts > 1.4 && ts < 3.2)) {
      const k = tut === 'guss' ? ts - 0.7 : ts - 1.6;
      const nass = smoothstep(0, 0.2, k) * (1 - smoothstep(1.4, 1.7, k));
      y -= 0.03 * nass;
      rx = 0.12 * nass;
      // hinterher schüttelt er sich
      ry += 0.28 * Math.sin(k * 24) * smoothstep(1.6, 1.8, k) * (1 - smoothstep(2.2, 2.5, k));
    } else if (tut === 'telefon' || tut === 'spricht') ry -= 0.42;
    else if (tut === 'ehre') y += 0.03 * Math.abs(Math.sin(ts * 7)) * (1 - smoothstep(0.8, 1.1, ts));
    root.position.set(x, y, z);
    root.rotation.set(rx, ry, rz);
  }
  legL.rotation.set(bl, 0, spreizt);
  legR.rotation.set(br, 0, -spreizt);
}
const EU = new THREE.Euler();

/** Ein Punkt der Szene im Rahmen von Mini Adams Körper. */
const inAdam = ([x, y, z]) => {
  E.adam.root.updateMatrix();
  return P.set(x, y, z).applyMatrix4(M.copy(E.adam.root.matrix).invert());
};
/** Ein Punkt an Mini Adam im Rahmen der Wiese. */
const vonAdam = (x, y, z) => {
  E.adam.root.updateMatrix();
  return S.set(x, y, z).applyMatrix4(E.adam.root.matrix).toArray();
};
/** Wo ein Ballon am Himmel ist. */
const amHimmel = (n) => E.ort.himmel[n].position.toArray();
/** Wo der Pilot seine Augen hat. */
const pilotAugen = () => {
  const { fig, K } = E.ort.pilot;
  return [fig.position.x, fig.position.y + K.yN + K.kopfY, fig.position.z];
};

function adamTut(R, tut, ts) {
  const { adam } = E;
  const t = m.worldT;
  const s = R.phase === 'besuch' || R.phase === 'danach' ? R.schritt : null;
  const redet = redetGerade(R, 'adam');
  const w = t * 5.2;
  const auf = redet * (0.5 + 0.5 * Math.sin(w));
  const k = smoothstep(0.05, 0.4, ts);
  const imKorb = E.wo === 'korb' || (tut === 'klettert' && ts > 2.5);
  greift(rechts, -0.26, 0.3 + 0.17 * auf, 0.12 + 0.05 * auf, 0, -1 + 1.4 * auf, 0.5);
  greift(links, 0.26, 0.3 + 0.03 * Math.sin(w * 0.5), 0.12, 0, -1, 0.5);
  if (adam.mic.visible) greift(links, 0.13, 0.5, 0.2, -0.7, -0.1, 0.2);
  const kam = (h, x, y, z, anteil = k) => {
    const p = inAdam(kameraOrt(R)).clone();
    greiftZu(h, anteil, x, y, z, p.x - x, p.y - y, p.z - z);
  };
  /** Eine Hand auf den Rand vor ihm (a: im Anteil). */
  const rand = (h, a = 1) => {
    const p = inAdam(vomKorb([KISTE.x + h.side * 0.2, KORB.h + 0.06, KORB.d / 2 - 0.05])).clone();
    greiftZu(h, a, p.x, p.y, p.z, 0, -1, 0.15);
  };
  if (imKorb && tut !== 'klettert') {
    rand(links);
    rand(rechts, 1 - redet);
  }
  if (tut === 'begruesst') kam(rechts, -0.27, 0.64 + 0.03 * Math.sin(w * 1.6), 0.08);
  else if (tut === 'wartet') {
    // Hände weg: Er fasst nichts an
    kam(rechts, -0.27, 0.56 + 0.02 * Math.sin(w), 0.16);
  } else if (tut === 'klettert') {
    if (ts < 1.4) {
      const p = inAdam([-0.95, 1.05, 1.36]);
      greiftZu(rechts, k, clamp(p.x, -0.36, -0.1), 0.52, 0.2, 0, -0.2, -1);
    } else if (ts < 2.6) {
      const f = smoothstep(1.7, 1.85, ts);
      for (const h of [rechts, links]) greiftZu(h, f, h.side * 0.32, 0.72, 0.06, 0, 0.2, 1);
    } else for (const h of [rechts, links]) kam(h, h.side * 0.29, 0.74 + 0.03 * Math.sin(w), 0.08, smoothstep(2.55, 2.75, ts));
  } else if (tut === 'heiss') {
    // beide Hände über die Mütze
    const g = smoothstep(0.1, 0.35, ts) * (1 - smoothstep(2.1, 2.5, ts));
    for (const h of [rechts, links]) greiftZu(h, g, h.side * 0.17, 0.92 + 0.015 * Math.sin(ts * 22), 0.02, 0, 1, 0);
  } else if (tut === 'eng') {
    greiftZu(rechts, k * redet, -0.27, 0.5, 0.18 + 0.03 * Math.sin(w), 0.9, 0, 0.3);
    greiftZu(links, k * redet, 0.27, 0.5, 0.18 + 0.03 * Math.sin(w), -0.9, 0, 0.3);
  } else if (tut === 'steigt' || tut === 'sinkt') {
    rand(rechts);
    kam(rechts, -0.27, 0.62 + 0.03 * Math.sin(w), 0.16, smoothstep(1.8, 2.3, ts) * (1 - smoothstep(4.2, 4.6, ts)));
  } else if (tut === 'ruhig' || tut === 'geniesst') {
    // Er zeigt einmal weit über das Land, dann liegen beide Hände auf dem Rand
    const g = smoothstep(0.3, 0.8, ts) * (1 - smoothstep(2.6, 3.1, ts));
    greiftZu(rechts, g, -0.3 - 0.06 * Math.sin(ts * 1.6), 0.56 + 0.05 * Math.cos(ts * 1.6), 0.18, 0.2, 0.7, 0.6);
  } else if (tut === 'haelt') {
    // das Telefon über den Rand hinaus (weiter reicht sein Arm nicht, sonst schwebt es vor der Hand)
    greiftZu(rechts, smoothstep(0, 0.5, ts), -0.12, 0.6 + 0.008 * Math.sin(t * 2.4), 0.25, 0, 0.15, 1);
  } else if (tut === 'guckt') {
    kam(rechts, -0.27, 0.6 + 0.03 * Math.sin(w), 0.14, k * redet);
  } else if (tut === 'fragtHuepfen') kam(rechts, -0.25, 0.68 + 0.03 * Math.sin(w), 0.14);
  else if (tut === 'huepft') {
    const [h] = huepfer(ts);
    for (const q of [rechts, links]) greiftZu(q, k, q.side * 0.3, 0.6 + 0.2 * h, 0.1, 0, 0, 1);
  } else if (tut === 'rappt') {
    // das Mikrofon in der linken, die rechte gibt den Takt
    greift(links, 0.13, 0.5, 0.2, -0.7, -0.1, 0.2);
    const takt = Math.sin(ts * Math.PI * 3);
    greift(rechts, -0.25, 0.6 + 0.07 * takt, 0.22, 0.4, -0.7, 0.5);
  } else if (tut === 'verbeugt') {
    greiftZu(rechts, k, 0.02, 0.36, 0.23, 0, 0, -1);
    greiftZu(links, k, 0.34, 0.4, -0.02, 0, 0, 1);
  } else if (tut === 'zeigtDose' || tut === 'staunt') {
    const h = tut === 'staunt' ? rechts : links;
    const p = inAdam(amHimmel(tut === 'staunt' ? 'schrauber' : 'dose')).clone();
    p.y -= 0.5;
    p.normalize().multiplyScalar(0.34);
    // (er schaut nach vorn, sie sind hinter ihm: Die Hand zeigt am Kopf vorbei)
    greiftZu(h, k, h.side * 0.36, 0.7 + 0.4 * p.y, 0.02, 0, 0.2, 1);
  } else if (tut === 'zaehlt' || tut === 'butterweich') {
    if (tut === 'zaehlt') {
      // der Abstand zwischen den Händen wird immer kleiner
      const d = 0.34 * (1 - smoothstep(0.2, 3.6, ts)) + 0.05;
      greiftZu(rechts, k, -0.06, 0.42 + d, 0.3, 0, -1, 0);
      greiftZu(links, k, 0.06, 0.42, 0.3, 0, 1, 0);
    } else {
      const g = smoothstep(0.6, 0.9, ts);
      greiftZu(rechts, g, -0.2 + 0.12 * Math.sin((ts - 0.6) * 3), 0.5, 0.3, 0, -1, 0.1);
    }
  } else if (tut === 'hebtNochmal') {
    rand(rechts);
    kam(rechts, -0.28, 0.66 + 0.05 * Math.sin(ts * 9), 0.12, smoothstep(0.5, 0.8, ts));
  } else if (tut === 'dachte') {
    // er kratzt sich an der Mütze
    greiftZu(rechts, smoothstep(0.9, 1.3, ts), -0.2, 0.86 + 0.012 * Math.sin(ts * 16), 0.08, 0.7, 0.2, 0);
  } else if (tut === 'gut') kam(rechts, -0.27, 0.64 + 0.03 * Math.sin(ts * 9), 0.12);
  else if (tut === 'bittet') greiftZu(rechts, smoothstep(1.2, 1.6, ts), -0.2, 0.84, 0.14, 0.5, -0.6, 0.4);
  else if (tut === 'nimmt') {
    const p = inAdam(E.ort.sachen.falsch.position.toArray()).clone();
    const g = smoothstep(0.3, 0.7, ts) * (1 - smoothstep(0.85, 0.95, ts));
    greiftZu(rechts, g, p.x - 0.05, Math.max(0.12, p.y + 0.36), p.z, 0, -1, 0.2);
    traegt(smoothstep(0.85, 1.2, ts));
  } else if (tut === 'falsch' || tut === 'hilfe') {
    traegt(1);
    if (tut === 'hilfe') kam(rechts, -0.27, 0.62 + 0.03 * Math.sin(w), 0.14);
  } else if (tut === 'keinBock') {
    // die Arme vor der Brust
    greiftZu(rechts, k, 0.06, 0.4, 0.2, 0.3, 0, -1);
    greiftZu(links, k, -0.06, 0.36, 0.21, -0.3, 0, -1);
  } else if (tut === 'machtMit') kam(rechts, -0.27, 0.58 + 0.05 * Math.sin(w), 0.16);
  else if (tut === 'feuerDa' || tut === 'feuer') {
    // abwehrend: die Hand zwischen ihm und dem Feuer
    greiftZu(rechts, k, -0.24, 0.62 + 0.02 * Math.sin(ts * 13), 0.2, -0.6, 0.2, 0.6);
    greiftZu(links, k * redet, 0.27, 0.56, 0.16, 0, 0.2, 1);
  } else if (tut === 'eimerDa') greiftZu(rechts, k * redet, -0.12, 0.76, 0.24, 0.2, 0, -1);
  else if (tut === 'guss' || tut === 'alles') {
    const an = tut === 'guss' ? 0.7 : 1.5;
    const g = smoothstep(an, an + 0.25, ts) * (1 - smoothstep(an + 1.6, an + 2, ts));
    for (const h of [rechts, links]) greiftZu(h, g, h.side * 0.29, 0.5 + 0.03 * Math.sin(ts * 11 + h.side), 0.12, 0, 0.6, 0.6);
  } else if (tut === 'erdeDrauf') {
    // Was soll das? Beide Hände offen
    const g = k * (0.35 + 0.65 * redet);
    for (const h of [rechts, links]) greiftZu(h, g, h.side * 0.3, 0.44 + 0.03 * Math.sin(w), 0.18, 0, 1, 0.3);
  } else if (tut === 'ueberreicht' || tut === 'ehre') {
    const g = tut === 'ehre' ? 1 : smoothstep(0.9, 1.4, ts);
    greiftZu(rechts, g, -0.19, 0.38, 0.3, 0.8, 0, -0.5);
    greiftZu(links, g, 0.19, 0.38, 0.3, -0.8, 0, -0.5);
  } else if (tut === 'telefon' || tut === 'spricht') {
    // Sprachnachricht: das Telefon flach vor dem Mund
    greiftZu(rechts, tut === 'spricht' ? 1 : smoothstep(0.2, 0.7, ts), -0.11, 0.56 + 0.006 * Math.sin(w), 0.27, 0.35, 0.75, -0.5);
    greiftZu(links, 1, 0.235, 0.28, 0.05, -0.9, 0, 0.3);
  } else if (tut === 'wahl' && R.nr % 2) {
    // die Hand am Kinn
    greiftZu(rechts, k, -0.06, 0.6, 0.23, 0.2, 0.6, -0.8);
    greiftZu(links, k, 0.02, 0.42, 0.22, -0.4, 0, -0.9);
  }
  const reach = Object.assign(rechts, { k: 1 });
  const reach2 = Object.assign(links, { k: 1 });

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst dorthin, wo etwas geschieht
  const kamera = kameraOrt(R);
  const unten = vomKorb([1.6, -4, 3.2]);
  let ziel = s && !s.zu && s.w === 'adam' ? pilotAugen() : kamera;
  if (R.phase === 'wahl') ziel = Math.sin(t * 1.1) > -0.3 ? kamera : R.nr % 2 ? pilotAugen() : unten;
  else if (tut === 'klettert') ziel = ts < 0.7 ? vomKorb([0, 0.9, 0.3]) : kamera;
  else if (tut === 'heiss') ziel = ts < 0.3 ? vomKorb([0.1, 2.4, 0.1]) : kamera;
  else if (tut === 'steigt' || tut === 'sinkt') ziel = ts < 0.9 || Math.sin(ts * 1.9) < -0.5 ? unten : kamera;
  else if (tut === 'guckt') ziel = ts < 1.5 ? vomKorb([3.4, -3.2, 3.4]) : kamera;
  else if (tut === 'winktAb' || tut === 'beruhigt') ziel = pilotAugen();
  else if (tut === 'gut') ziel = ts < 1.6 ? pilotAugen() : kamera;
  else if (tut === 'huepft') ziel = kamera;
  else if (tut === 'zaehlt' || tut === 'hebtNochmal') ziel = Math.sin(ts * 2.2) > 0.1 ? vomKorb([1.1, -0.9, 1.7]) : kamera;
  else if (tut === 'dachte') ziel = ts < 1 ? vomKorb([1.0, -0.4, 1.8]) : kamera;
  else if (tut === 'nimmt') ziel = ts < 1.1 ? E.ort.sachen.falsch.position.toArray() : ts < 2 ? pilotAugen() : kamera;
  else if (tut === 'falsch') ziel = ts < 0.9 ? E.ort.sachen.falsch.position.toArray() : kamera;
  else if (tut === 'bittet' || tut === 'erklaert' || tut === 'feierlich') ziel = Math.sin(ts * 1.3) > -0.6 ? pilotAugen() : kamera;
  else if (tut === 'keinBock') ziel = ts < 1.2 ? pilotAugen() : kamera;
  else if (tut === 'feuerDa' || tut === 'feuer') ziel = Math.sin(ts * 1.5) > -0.5 ? E.ort.sachen.feuerzeug.position.toArray() : kamera;
  else if (tut === 'eimerDa') ziel = Math.sin(ts * 1.7) > -0.3 ? pilotAugen() : E.ort.sachen.eimer.position.toArray();
  else if (tut === 'erde') ziel = E.ort.sachen.erde.position.toArray();
  else if (tut === 'erdeDrauf') ziel = Math.sin(ts * 1.4) > 0.2 ? pilotAugen() : kamera;
  else if (tut === 'guss' || tut === 'alles') ziel = kamera;
  else if (tut === 'ueberreicht') ziel = ts < 1.6 ? E.ort.sachen.urkunde.position.toArray() : pilotAugen();
  else if (tut === 'ehre' || tut === 'spricht') ziel = kamera;
  else if (tut === 'telefon') ziel = ts < 1.4 ? kamera : E.ort.sachen.handy.position.toArray();
  const p = inAdam(ziel);
  adam.lookAt([p.x, p.y, p.z], 0.3);
  adam.animate(t, { reach, reach2, talk: redet > 0 ? 1 : 0 });
}
/** Er hält die Tasche mit beiden Händen vor sich (im Anteil k). */
function traegt(k) {
  greiftZu(rechts, k, -0.2, 0.3, 0.24, 0.9, 0.3, 0);
  greiftZu(links, k, 0.2, 0.3, 0.24, -0.9, 0.3, 0);
}

// --- Seine Sachen ----------------------------------------------------------------------------------------------------------------------------
/** Wann bei der Taufe was geschieht: Beginn des Feuers, des Wassers und der Erde (s im Schritt), oder null. */
const TEILE = { feuer: { feuer: 0.4 }, guss: { wasser: 0.7 }, erde: { erde: 0.9 }, alles: { feuer: -0.2, wasser: 1.5, erde: 4.1 } };
/** Bei der Taufe steht der Eimer rechts neben den Füßen des Piloten (sein Rahmen): Von dort hebt er ihn auf, und dort stellt er ihn wieder ab. */
const BEIM_PILOTEN = [-0.36, 0, 0.06];
/** Der Kopf mit der Mütze: ein Punkt darüber (Rahmen der Wiese). */
const ueberKopf = (hoch, zur = 0) => vonAdam(-zur, 0.945 + hoch, 0.02);

function sachen(R, tut, ts) {
  const { sachen: D, pilot: C } = E.ort;
  const { adam } = E;
  const T = TEILE[tut] ?? {};
  // Taschen: Die rote trägt er, danach steht sie neben ihm
  const f = D.falsch;
  const [x, y, z, ry] = TASCHEN.falsch;
  D.richtig.visible = f.visible = true;
  const hebt = tut === 'nimmt' ? smoothstep(0.75, 1.2, ts) : tut === 'falsch' || tut === 'hilfe' ? 1 : 0;
  if (hebt > 0) {
    const [hx, hy, hz] = vonAdam(0, 0.14, 0.31);
    f.position.set(lerp(x, hx, hebt), lerp(y, hy, hebt), lerp(z, hz, hebt));
    f.rotation.set(0, lerp(ry, adam.root.rotation.y, hebt), 0.05 * Math.sin(ts * 5) * hebt);
  } else if (E.wo === 'taufe') {
    f.position.set(2.15, B0, 0.95);
    f.rotation.set(0, 0.5, 0);
  } else {
    f.position.set(x, y, z);
    f.rotation.set(0, ry, 0);
  }

  // Feuer: Der Pilot hält das lange Feuerzeug, damit geht er an die Mütze
  const zuend = D.feuerzeug;
  zuend.visible = tut === 'feuerDa' || tut === 'feuer' || (tut === 'alles' && ts < 1.4);
  D.flaemmchen.visible = zuend.visible;
  zuend.scale.setScalar(tut === 'alles' ? 1 - 0.98 * smoothstep(1.15, 1.4, ts) : 1);
  if (zuend.visible) {
    const an = T.feuer !== undefined ? smoothstep(T.feuer, T.feuer + 0.5, ts) * (1 - smoothstep(T.feuer + 1.5, T.feuer + 1.9, ts)) : 0;
    const [ax, ay, az] = ueberKopf(0.02, 0.14);
    const wartet = [ax - 0.1, ay + 0.06, az + 0.16];
    zuend.position.set(lerp(wartet[0], ax - 0.12, an), lerp(wartet[1], ay + 0.12, an), lerp(wartet[2], az + 0.04, an));
    zuend.rotation.set(0, 0, lerp(-0.25, -2.15, an));
    const w = 1 + 0.18 * Math.sin(ts * 29) + 0.1 * Math.sin(ts * 43);
    D.flaemmchen.scale.set(0.2, 0.085 * w, 0.2);
    // (die Flamme steigt nach oben, wie immer er das Feuerzeug hält)
    D.flaemmchen.rotation.set(0, 0, -zuend.rotation.z);
  }
  for (const [i, o] of D.wolken.entries()) {
    const k = T.feuer !== undefined ? (ts - T.feuer - 0.6 - i * 0.3) / 1.5 : -1;
    o.visible = k > 0 && k < 1;
    if (!o.visible) continue;
    const [wx, wy, wz] = ueberKopf(0, 0.06);
    o.position.set(wx + 0.05 * Math.sin(k * 6 + i * 2), wy + 0.03 + 0.42 * k, wz + 0.04 * Math.cos(k * 5 + i));
    o.scale.setScalar((0.35 + 1.1 * k * (1 - 0.55 * k)) * (1 - 0.98 * smoothstep(0.7, 1, k)));
    o.rotation.y = i * 1.3 + k;
  }

  // Wasser: Der Eimer geht hoch, kippt, und alles läuft über ihn
  const ei = D.eimer;
  const giesst = T.wasser !== undefined ? ts - T.wasser : null;
  const inHand = tut === 'eimerDa' ? 1 : giesst === null ? 0 : smoothstep(-1.2, -0.75, giesst) * (1 - smoothstep(2.0, 2.4, giesst));
  E.eimer = inHand;
  if (inHand > 0) {
    // (vom Boden herauf, im Bogen um seine Beine)
    const [bx, by, bz] = BEIM_PILOTEN;
    const vor = pilotPunkt([lerp(bx, 0.05, inHand), lerp(by, 1.02, inHand), lerp(bz, 0.34, inHand) + 0.16 * Math.sin(inHand * Math.PI)]);
    const [ox, oy, oz] = ueberKopf(0.24, 0.13);
    const hoch = giesst === null ? 0 : smoothstep(-0.65, -0.05, giesst) * (1 - smoothstep(1.6, 2.1, giesst));
    ei.position.set(lerp(vor[0], ox - 0.05, hoch), lerp(vor[1], oy, hoch), lerp(vor[2], oz, hoch));
    const kippt = giesst === null ? 0 : smoothstep(0, 0.35, giesst) * (1 - smoothstep(1.5, 1.9, giesst));
    ei.rotation.set(0.12 * inHand, 0, -2.0 * kippt);
    D.buegel.rotation.set(lerp(-1.25, -0.3, smoothstep(0, 0.3, inHand)), 0, 0);
  } else {
    ei.position.set(...(R.phase === 'danach' && E.wo === 'taufe' ? pilotPunkt(BEIM_PILOTEN) : EIMER));
    ei.rotation.set(0, 0, 0);
    D.buegel.rotation.set(-1.25, 0, 0);
  }
  // (einmal ausgekippt, bleibt er leer)
  if (giesst > 0.3) E.leer = true;
  D.wasser.visible = !E.leer;
  for (const [i, o] of D.tropfen.entries()) {
    // erst fällt er aus dem Eimer auf die Mütze, dann läuft und spritzt er zur Seite weg
    const k = giesst === null ? -1 : giesst - 0.18 - (i / D.tropfen.length) * 1.15;
    o.visible = k > 0 && k < 0.75;
    if (!o.visible) continue;
    const a = i * 2.4;
    const [kx, ky, kz] = ueberKopf(0, 0);
    const [r, faellt] = [0.045 + 0.03 * (i % 3), 0.16];
    if (k < faellt) {
      const q = k / faellt;
      o.position.set(kx + r * Math.sin(a) * q - 0.03 * (1 - q), ky + 0.21 * (1 - q * q), kz + r * Math.cos(a) * q);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1.7);
    } else {
      const q = k - faellt;
      const v = 0.42 + 0.12 * (i % 4);
      const yy = ky - 0.02 + 0.55 * q * (i % 2) - 2.6 * q * q;
      o.position.set(kx + Math.sin(a) * (r + 0.09 + v * q), Math.max(B0 + 0.02, yy), kz + Math.cos(a) * (r + 0.09 + v * q));
      o.rotation.set(0, 0, -Math.sin(a) * 0.5);
      o.scale.setScalar(1.5 - 0.7 * q);
      if (yy < B0) o.visible = false;
    }
  }

  // Erde: ein Stück Wiese kommt auf die Mütze und bleibt dort
  const er = D.erde;
  const legt = T.erde !== undefined ? smoothstep(T.erde, T.erde + 0.7, ts) : 0;
  const drauf = tut === 'erdeDrauf' || (T.erde !== undefined && legt >= 1) || (R.nr % 2 === 1 && E.erde && ['ueberreicht', 'ehre', 'feierlich', 'telefon', 'spricht'].includes(tut) && R.phase !== 'wahl');
  er.visible = drauf || (T.erde !== undefined && ts > T.erde - 0.5);
  er.scale.setScalar(drauf ? 1 : smoothstep(-0.55, -0.2, ts - (T.erde ?? 0)));
  if (drauf) {
    E.erde = true;
    if (er.parent !== adam.head) adam.head.add(er);
    er.position.set(...AUF_KAPPE);
    er.rotation.set(-0.06, 0.4, 0);
  } else if (er.visible) {
    if (er.parent !== E.ort.group) E.ort.group.add(er);
    const vor = pilotPunkt([0.16, 1.16, 0.36]);
    const [ox, oy, oz] = ueberKopf(0.03, 0);
    er.position.set(lerp(vor[0], ox, legt), lerp(vor[1], oy, legt) + 0.18 * Math.sin(legt * Math.PI), lerp(vor[2], oz, legt));
    er.rotation.set(0, 0.4, 0);
  }

  // Urkunde: vom Pilot zu Mini Adam, er hält sie in die Kamera. Beim Telefonieren hat der Pilot sie wieder unter dem Arm
  const u = D.urkunde;
  u.visible = tut === 'ueberreicht' || tut === 'ehre';
  if (u.visible) {
    const gibt = tut === 'ehre' ? 1 : smoothstep(0.8, 1.5, ts);
    const vor = pilotPunkt([0.1, 1.12, 0.42]);
    const [ox, oy, oz] = vonAdam(0, 0.41, 0.34);
    u.position.set(lerp(vor[0], ox, gibt), lerp(vor[1], oy, gibt), lerp(vor[2], oz, gibt));
    u.rotation.set(-0.12, lerp(C.ort.ry, adam.root.rotation.y, gibt), 0.02 * Math.sin(ts * 3));
  }
}
/** Das Telefon in seiner rechten Hand. */
function handy(tut, ts) {
  const { adam } = E;
  const ha = E.ort.sachen.handy;
  ha.visible = tut === 'haelt' || tut === 'telefon' || tut === 'spricht';
  if (ha.visible) {
    const flach = tut !== 'haelt';
    const da = tut === 'spricht' ? 1 : smoothstep(flach ? 0.15 : 0, flach ? 0.5 : 0.35, ts);
    adam.root.updateMatrix();
    N.makeRotationFromEuler(EU.set(flach ? -1.05 : 0.05, flach ? 0.5 : Math.PI, 0, 'YXZ')).setPosition(rechts.pos.x + (flach ? 0.03 : 0.035), rechts.pos.y + (flach ? 0.03 : 0.075), rechts.pos.z + (flach ? 0.0 : 0.02));
    M.multiplyMatrices(adam.root.matrix, N).decompose(ha.position, ha.quaternion, S);
    ha.scale.setScalar(Math.max(0.01, da));
  }
}

// --- Der Pilot -------------------------------------------------------------------------------------------------------------------------------
/** Ein Punkt vor dem Piloten (sein Rahmen: x links, z vorn), im Rahmen der Wiese. */
function pilotPunkt([x, y, z]) {
  const { ort } = E.ort.pilot;
  const [s, c] = [Math.sin(ort.ry), Math.cos(ort.ry)];
  return [ort.x + x * c + z * s, ort.y + y, ort.z - x * s + z * c];
}
function pilotSteht() {
  const { pilot: C } = E.ort;
  C.imKorb = E.wo === 'korb' || E.wo === 'wiese' || E.wo === 'davor';
  C.wo(C.imKorb ? PILOT_KORB : E.wo === 'taufe' ? PILOT_TAUFE : PILOT_WIESE);
  // (gleich, nicht erst im nächsten Bild: Sonst hinge er dem Ballon beim Steigen hinterher)
  C.steht();
}
function pilotTut(R, tut, ts) {
  const { pilot: C, sachen: D } = E.ort;
  const redet = redetGerade(R, 'pilot');
  const heizt = HEIZT[tut]?.(ts) ?? 0;
  C.spiele((h, t) => {
    const reden = Math.sin(t * 5.1) * redet;
    if (C.imKorb) {
      // eine Hand am Brenner, die andere am Rand
      const griff = vomKorb([-0.19, 2.05, 0.04]);
      if (heizt > 0 || E.wo === 'wiese') reicht(h, C, 1, griff, 1);
      else HA.hand(h, 1, 0.16, -0.5, 0.34, 1, -0.4, -0.3, 1);
      HA.hand(h, -1, 0.1, -0.46, 0.42, 0.9, -0.5, -0.3, 1);
      if (tut === 'winktAb') {
        // nein, danke: Die Hand winkt ab, der Kopf auch
        HA.hand(h, 1, 0.12 + 0.12 * Math.sin(ts * 9), -0.12, 0.62, 0.8, -0.7, -0.1, smoothstep(0, 0.3, ts));
        h[H.ky] += 0.2 * Math.sin(ts * 8);
      } else if (tut === 'huepft') {
        // er hält sich mit beiden Händen fest
        const [, gibt] = huepfer(ts);
        reicht(h, C, 1, vomKorb([0.06, 2.12, 0.36]), 1);
        h[H.py] -= 0.05 * Math.max(0, gibt);
        h[H.kz] += 0.09 * Math.sin(ts * 7.2);
        h[H.kx] += 0.12;
      } else if (tut === 'beruhigt') HA.hand(h, 1, 0.2, -0.2 + 0.08 * reden, 0.6, 0.8, -0.7, -0.1, smoothstep(0, 0.35, ts));
      else if (tut === 'gut') HA.hand(h, 1, 0.25, -0.12 + 0.1 * reden, 0.55, 0.8, -0.7, -0.1, redet);
      else if (tut === 'eng' || tut === 'fragtHuepfen') h[H.ky] += 0.45;
      if (heizt > 0) h[H.kx] -= 0.28 * heizt;
      return;
    }
    HA.hand(h, 1, 0.12, -0.8, 0.12, 1, -0.2, -0.7, 0.9);
    HA.hand(h, -1, 0.12, -0.8, 0.12, 1, -0.2, -0.7, 0.9);
    if (tut === 'bittet') {
      // er zeigt auf die blaue
      reicht(h, C, -1, [TASCHEN.richtig[0] + 0.12, 0.85, TASCHEN.richtig[2] - 0.16], smoothstep(0.2, 0.6, ts));
      h[H.ky] += -0.35 * smoothstep(0.4, 0.8, ts) * (1 - smoothstep(1.7, 2.1, ts)) + 0.3 * smoothstep(2.1, 2.5, ts);
      return;
    }
    if (tut === 'nimmt' || tut === 'falsch' || tut === 'hilfe') {
      // Die andere! Er zeigt und schüttelt den Kopf, dann lacht er mit
      const w = tut === 'nimmt' ? smoothstep(1.2, 1.6, ts) : tut === 'falsch' ? 1 : 1 - smoothstep(0, 0.5, ts);
      reicht(h, C, -1, [TASCHEN.richtig[0] + 0.12, 0.85, TASCHEN.richtig[2] - 0.16], w);
      h[H.ky] += 0.35 + 0.2 * Math.sin(ts * 6.5) * w;
      if (tut === 'hilfe') HA.hand(h, 1, -0.05, 0.12, 0.42, 0.9, -0.5, 0, smoothstep(0.4, 0.9, ts));
      return;
    }
    // Taufe: Mini Adam steht links von ihm
    h[H.ky] += 0.25;
    h[H.kx] += 0.12;
    const zuAdam = (p, w) => reicht(h, C, 1, p, w);
    if (tut === 'erklaert' || tut === 'feierlich') {
      HA.hand(h, -1, 0.18, -0.16 + 0.12 * reden, 0.6, 0.8, -0.7, -0.1, redet);
      if (tut === 'feierlich') HA.hand(h, 1, -0.12, -0.12, 0.34, 0.9, -0.5, 0, 0.9);
      h[H.ky] += 0.12 * Math.sin(t * 1.3);
    } else if (D.feuerzeug.visible) {
      const { x, y, z } = D.feuerzeug.position;
      zuAdam([x, y, z], 1);
      // (mit der anderen Hand hebt er schon den Eimer auf)
      if (E.eimer > 0) reicht(h, C, -1, D.eimer.position.toArray(), E.eimer);
    } else if (E.eimer > 0 && E.eimer < 1) reicht(h, C, -1, D.eimer.position.toArray(), E.eimer);
    else if (E.eimer > 0) {
      const { x, y, z } = D.eimer.position;
      zuAdam([x + 0.02, y + 0.02, z - 0.06], 1);
      reicht(h, C, -1, [x - 0.12, y + 0.05, z + 0.05], 1);
      h[H.kx] += 0.1;
    } else if (D.erde.visible && D.erde.parent !== E.adam.head) {
      const { x, y, z } = D.erde.position;
      zuAdam([x - 0.02, y - 0.03, z], 1);
      reicht(h, C, -1, [x - 0.09, y - 0.03, z + 0.03], 1 - smoothstep(0, 0.5, ts - (TEILE[tut]?.erde ?? 0)));
    } else if (tut === 'ueberreicht') {
      const { x, y, z } = D.urkunde.position;
      const w = 1 - smoothstep(1.5, 1.9, ts);
      zuAdam([x + 0.02, y - 0.1, z - 0.02], w);
      reicht(h, C, -1, [x - 0.17, y - 0.06, z], w);
      if (w <= 0) HA.klatschen(h, t, 1, 3);
    } else if (tut === 'ehre') HA.klatschen(h, t, 1, 3);
    else if (tut === 'spricht') h[H.ky] += 0.1 + 0.18 * Math.sin(t * 5) * (1 - smoothstep(1.2, 1.6, ts));
  });
}

// --- Bild -----------------------------------------------------------------------------------------------------------------------------
const bild = (R) => (R.phase === 'aus' ? (R.nr % 2 ? 'taschen' : 'totale') : R.phase === 'wahl' ? (R.nr % 2 ? 'wartetTaufe' : 'wartet') : R.schritt?.bild);
const bei = () => E.ort.fahrt.position.toArray();
const kameraOrt = (R) => {
  const s = BALLON_SHOTS[bild(R) ?? 'totale'];
  if (s.bei) {
    const [x, y, z] = bei();
    return [s.pos[0] + x, s.pos[1] + y, s.pos[2] + z];
  }
  return s === BALLON_SHOTS.totale ? [1.75, 1.15, 5.8] : s.pos;
};

function zeichne(R, { probe }) {
  const { ort } = E;
  if (!E.da) {
    E.da = true;
    E.erde = false;
    ort.ruhe();
    ort.spielt(true);
  }
  const aus = R.nr % 2 ? 'bittet' : 'begruesst';
  const tut = R.phase === 'aus' ? aus : tutJetzt(R) ?? aus;
  const ts = R.phase === 'aus' ? 0 : seitJetzt(R);
  lage(R, tut, ts);
  stelleAdam(R, tut, ts);
  pilotSteht();
  sachen(R, tut, ts);
  pilotTut(R, tut, ts);
  adamTut(R, tut, ts);
  handy(tut, ts);
  if (probe) ort.probe();
}

/** Was außer den Leuten weich hinübergeht (hinueber.js). */
const dinge = (ort) => [ort.sachen.feuerzeug];

/** Diese Szene für erlebnis.js. */
export const BALLON_SZENE = { name: 'Der Ballon: Besuch', shots: BALLON_SHOTS, licht: LICHT, bauen, beginnt, endet, schritt, bild, zeichne, bei, dinge, frei: [0.8, 3.0, 5.4] };

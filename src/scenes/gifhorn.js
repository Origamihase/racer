// Bei der Großfamilie in Gifhorn (game/erlebnis.js, Sätze und Einstellungen: data-erlebnis-gifhorn.js). Mini Adam steigt vor dem
// überdachten Parkplatz aus, wirft auf seiner Kiste einen Euro ein und fährt Kinderauto. Was aus dem zweiten Euro wird, sucht der
// Spieler aus. Zum Schluss sitzt er im ersten Wagen einer Schlange aus leeren Einkaufswagen: geschlossen hinüber, umdrehen, zurück.
//
// Kinderauto, Einkaufswagen und Leute gehören zum Ort (world/xxl/kinderauto.js), Mini Adam, Münzen und Karten bringt die Szene mit.
// Alles steht im Rahmen des Wahrzeichens: z = 0 ist die Hinterkante des Brunnenplatzes, +z zeigt zur Straße. Was jede dieser Szenen
// gleich macht, steht in erlebnis.js.
import * as THREE from 'three';
import { STREET } from '../world/kit/layout.js';
import { KINDERAUTO, KINDERLENKRAD } from '../world/kit/lafamila.js';
import * as HA from '../world/kit/haltung.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { buildKiste, KISTE } from '../models/mitbringsel.js';
import { buildGuthabenkarte, buildMuenze } from '../models/gifhorn.js';
import { kartenzahlung } from '../models/kartenzahlung.js';
import { clamp, smoothstep } from '../util.js';
import { m } from './context.js';
import { greift, greiftZu, hand, redet as redetGerade, seitJetzt, tutJetzt } from './erlebnis-spiel.js';

const { H } = HA;
const T = STREET.top;
const [KX, KZ] = [KINDERAUTO.x, KINDERAUTO.z];

/** Der Schlitz des Münzkastens (kit/lafamila.js kinderauto). */
const SCHLITZ = [KX - 0.98, T + 0.86, KZ + 0.25];
/** Mini Adams Plätze: x, z, Blick, und wie hoch er steht. */
const ORT = {
  platz: [-4.3, 1.0, 0.12, 0],
  kiste: [KX - 1.42, KZ + 0.24, 1.36, KISTE.h],
  einwurf: [KX - 1.16, KZ + 0.5, 2.62, KISTE.h],
  kauf: [-4.15, 0.95, Math.PI / 2 - 0.35, KISTE.h],
  pfand: [-1.97, 1.24, -0.6, KISTE.h],
  boden: [-3.8, 1.1, 0.3, 0],
  leer: [-4.6, 0.5, 0.35, 0],
};
/** Auf dem Sitz des Kinderautos und im Korb des Einkaufswagens: x, y, z und Blick in deren Rahmen. */
const SITZ = [-0.15, 0.665, 0, Math.PI / 2];
const KORB = [0, 0.36, -0.06, 0];
/** Der gekaufte Einkaufswagen steht hier, die Kundin kommt von rechts und geht dorthin zurück. */
const GEKAUFT = { x: -2.8, z: 0.95, von: 2.6, tempo: 1.9 };
/** Wo der Euro auf dem Boden liegt. */
const LIEGT = [-3.42, T + 0.006, 1.42];

/** Die Schlange: hin auf der Gasse vor den Buchten (z hin), Kehre bei x, zurück auf z zurück; start: dort wartet der erste Wagen. */
const GASSE = { hin: -4.3, zurueck: -2.35, x: 4.4, start: -5.4, abstand: 1.95, tempo: 1.32 };
const KEHRE = { r: (GASSE.zurueck - GASSE.hin) / 2, lang: (Math.PI * (GASSE.zurueck - GASSE.hin)) / 2 };
/** Ein Wagen, der s Meter hinter dem Start der Schlange ist: [x, z, Blick]. */
export function aufGasse(s) {
  const x = GASSE.start + s;
  if (x <= GASSE.x) return [x, GASSE.hin, Math.PI / 2];
  const u = x - GASSE.x;
  if (u >= KEHRE.lang) return [GASSE.x - (u - KEHRE.lang), GASSE.zurueck, -Math.PI / 2];
  const a = (u / KEHRE.lang) * Math.PI;
  return [GASSE.x + Math.sin(a) * KEHRE.r, GASSE.hin + (1 - Math.cos(a)) * KEHRE.r, Math.PI / 2 - a];
}

const ZUM_AUTO = { tag: 0.9, nacht: 8, weit: 7, winkel: 0.8, von: [KX + 1.1, 2.5, 1.3], zu: [KX - 0.2, 1.2, KZ] };
const VOR_DEM_DACH = { tag: 0, nacht: 13, weit: 7, winkel: 0.8, von: [-3.2, 2.5, 3.4], zu: [-3.4, 0.9, 0.9] };
const UNTER_DEM_DACH = { tag: 1.5, nacht: 13, weit: 7, winkel: 0.85, von: [1.4, 1.9, 1.3], zu: [-0.2, 1, 0] };

/** Einstellungen (Felder: erlebnis.js). bei 'korb': pos und look zählen ab dem ersten Wagen der Schlange. */
export const GIFHORN_SHOTS = {
  totale: { pos: [-2.9, 1.0, 5.4], look: [-5.6, 2.05, 0], fov: 52, quer: 46, hin: [-0.35, 0.06, -0.7], dauer: 4.6, licht: VOR_DEM_DACH, hoch: { pos: [-2.6, 1.0, 4.9], look: [-6.9, 2.0, 0.1], quer: 60, hin: [0.2, 0.1, 0.25] } },
  adam: { pos: [-3.95, 0.98, 2.75], look: [-4.33, 0.86, 1.0], fov: 38, quer: 34, hin: [-0.06, 0, -0.16], licht: VOR_DEM_DACH },
  kasten: { pos: [-5.65, 1.5, 1.05], look: [-6.8, 1.16, -0.68], fov: 42, quer: 38, hin: [-0.06, -0.02, -0.12] },
  schlitz: { pos: [-5.92, 1.42, 0.2], look: [-6.68, 1.13, -0.58], fov: 40, quer: 36, hin: [-0.03, -0.02, -0.06], dauer: 1.8 },
  sitzt: { pos: [KX + 1.75, 1.45, 0.75], look: [KX - 0.05, 1.28, KZ], fov: 42, quer: 38, hin: [-0.12, 0, -0.1] },
  fahrt: { pos: [KX + 0.95, 1.2, 1.75], look: [KX - 0.02, 1.1, KZ], fov: 46, quer: 42, hin: [-0.75, 0.05, 0.05] },
  nah: { pos: [KX + 1.0, 1.62, 0.28], look: [KX - 0.13, 1.42, KZ], fov: 38, quer: 34, hin: [-0.05, 0, -0.06] },
  allein: { pos: [-1.6, 2.7, 5.2], look: [-5.4, 1.75, -1.8], fov: 46, quer: 42, hin: [1.1, 0.45, 0.9], dauer: 3.4 },
  euro: { pos: [KX + 0.98, 1.6, 0.3], look: [KX - 0.08, 1.34, KZ], fov: 40, quer: 36, hin: [-0.05, 0, -0.05] },
  wartet: {
    pos: [KX + 1.15, 1.58, 0.5], look: [KX - 0.1, 1.32, KZ], fov: 46, quer: 50, tafel: true, hin: [-0.05, 0, -0.04], hoch: { look: [KX - 0.1, 1.4, KZ] },
    // Bleibt neben der Tafel nur ein niedriger Streifen (631 × 362), schaut sie höher, sonst säße er halb unter dem Chat
    imQuerformat: (F) => F.left === 0 && F.bottom - F.top > 48 && F.bottom - F.top < 180 && { look: [KX - 0.1, 1.45, KZ] },
  },
  kundin: { pos: [-2.75, 1.5, 4.0], look: [-2.95, 1.22, 0.95], fov: 44, felder: 48, hin: [-0.05, 0, -0.2], licht: VOR_DEM_DACH, hoch: { pos: [-0.5, 1.62, 3.5], look: [-3.05, 1.2, 0.95], quer: 40 } },
  geht: { pos: [-2.55, 1.42, 2.75], look: [-4.05, 1.13, 0.95], fov: 42, quer: 38, hin: [0.1, 0, 0.12], licht: VOR_DEM_DACH },
  pfand: { pos: [-2.5, 1.5, 2.6], look: [-2.1, 1.16, 1.15], fov: 38, quer: 34, hin: [0.05, 0, -0.1], licht: VOR_DEM_DACH },
  boden: { pos: [-3.15, 0.78, 2.95], look: [-3.72, 0.62, 1.15], fov: 42, quer: 38, hin: [-0.04, -0.12, -0.12], licht: VOR_DEM_DACH },
  leer: { pos: [-3.08, 0.52, 2.8], look: [-3.95, 0.6, 0.6], fov: 46, quer: 40, hin: [-0.02, 0.03, 0.14], dauer: 4, licht: VOR_DEM_DACH },
  korb: { bei: 'korb', pos: [1.55, 1.42, 1.1], look: [-0.12, 1.18, 0], fov: 42, quer: 38, hin: [-0.08, 0, -0.05], licht: UNTER_DEM_DACH },
  party: { bei: 'korb', pos: [1.5, 1.66, 1.75], look: [-0.62, 1.34, 0], fov: 46, quer: 42, hin: [-0.1, 0, -0.08], licht: UNTER_DEM_DACH },
  party2: { bei: 'korb', pos: [-1.2, 1.68, 1.9], look: [-2.72, 1.34, 0], fov: 44, quer: 40, hin: [-0.08, 0, -0.08], licht: { ...UNTER_DEM_DACH, von: [-1, 1.9, 1.5], zu: [-2.7, 1.2, 0] } },
  schlange: { pos: [1.5, 1.7, -1.5], look: [-3.6, 1.0, -4.3], fov: 46, quer: 42, hin: [1.0, 0.12, 0.35], dauer: 5, licht: { ...UNTER_DEM_DACH, von: [2.4, 2.4, -1.4], zu: [-3, 0.9, -4.3] } },
  vorn: { bei: 'korb', pos: [1.75, 1.36, 0.95], look: [-0.3, 1.16, 0], fov: 44, quer: 40, hin: [0.1, 0.02, 0.1], licht: UNTER_DEM_DACH },
  kehrt: { pos: [7.4, 2.3, -0.7], look: [3.3, 0.85, -3.5], fov: 50, quer: 44, hin: [-0.4, 0.2, 0.7], dauer: 4, licht: { ...UNTER_DEM_DACH, von: [6.6, 2.6, -1], zu: [3.6, 0.9, -3.4] } },
};

// ort – was der Ort dazu gebaut hat, rahmen, adam, kiste, karte, gutschein, muenzen (zwei), schwung: so sehr schaukelt das Kinderauto
// (0 … 1), phase: wo es dabei gerade ist, losT – seit wann die Schlange rollt, wo – Mini Adams Platz, korb: der erste Wagen
const E = { ort: null, rahmen: null, adam: null, kiste: null, karte: null, gutschein: null, muenzen: [], schwung: 0, phase: 0, losT: null, wo: '', korb: [0, 0, 0] };
/** Mini Adams Hände: die rechte hält Karte und Münze, sie ist am Münzkasten der Kamera näher. */
const rechts = hand(-1);
const links = hand(1);
const P = new THREE.Vector3();

function bauen(rahmen) {
  E.rahmen = rahmen;
  E.adam = buildMiniAdam({ curved: true, seed: 28 });
  // (von ihm aus gesehen, wie im Tesla: +x zu seiner rechten Hand, +z zu ihm. Ohne die halbe Drehung griff jede Hand auf die
  // andere Seite, und beide Arme steckten im Bauch)
  const lenkrad = new THREE.Matrix4().makeRotationX(Math.PI / 2 - KINDERLENKRAD.kipp).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  E.adam.setWheel(lenkrad.setPosition(0, KINDERLENKRAD.y - SITZ[1], KINDERLENKRAD.x - SITZ[0]), KINDERLENKRAD.r);
  E.kiste = buildKiste();
  E.karte = kartenzahlung(E.adam.armL.userData.skin.material).karte;
  E.gutschein = buildGuthabenkarte();
  E.muenzen = [buildMuenze(), buildMuenze()];
  rahmen.add(E.adam.root, E.kiste, ...E.muenzen);
  E.adam.armL.userData.hand.add(E.karte, E.gutschein);
  // (beide quer in der Hand, die Vorderseite zur Kamera; die der Kreditkarte ist hinten, und ihre Finger sind für den Tresen gemacht)
  E.gutschein.position.set(0, -0.1, 0.035);
  E.gutschein.rotation.set(0, 0, Math.PI / 2);
  E.karte.position.copy(E.gutschein.position);
  E.karte.rotation.set(0, Math.PI, 0);
  E.karte.getObjectByName('Kartengriff').visible = false;
}

function beginnt(ort) {
  Object.assign(E, { ort, schwung: 0, phase: 0, losT: null, wo: '' });
}

function endet(ort) {
  // (Mini Adam sitzt im Kinderauto oder im Korb: Die gehören dem Ort)
  E.rahmen.add(E.adam.root);
  for (const p of [...ort.leute, ort.kundin]) p.zeige(false);
  ort.auto.rotation.set(0, 0, 0);
  ort.auto.position.y = T;
  E.ort = null;
}

/** Wo Mini Adam ist, je nachdem, was er tut. */
const WO = {
  zeigt: 'platz', erzaehlt: 'platz',
  karte: 'kiste', guthaben: 'kiste', muenzen: 'kiste', wirft: 'einwurf', drin: 'einwurf',
  sitzt: 'sitz', faehrt: 'sitz', stockt: 'sitz', aus: 'sitz', euro: 'sitz', wahl: 'sitz',
  kauft: 'kauf', nickt: 'kauf', ruft: 'kauf', pfand: 'pfand', legt: 'boden', wartet: 'leer',
  fragt: 'korb', plan: 'korb', plan2: 'korb', schlange: 'korb',
};
const MIENE = {
  zeigt: ['joy', 2.4], erzaehlt: ['proud', 3], karte: ['curious', 2.4], guthaben: ['curious', 2.2], muenzen: ['happy', 3], wirft: ['happy', 2], drin: ['joy', 1.5], sitzt: ['joy', 2.6], faehrt: ['joy', 3],
  stockt: ['startled', 1.2], aus: ['ouch', 1.6], euro: ['curious', 2.6], kauft: ['happy', 2.5], nickt: ['nod', 1.2], ruft: ['curious', 2], pfand: ['startled', 1.6], legt: ['wink', 1.2], wartet: ['curious', 2.6],
  fragt: ['happy', 3], plan: ['curious', 2.4], plan2: ['happy', 2.4], schlange: ['joy', 3],
};
const imStand = (wo) => wo !== 'sitz' && wo !== 'korb';

/** Ein Schritt beginnt. */
function schritt(s) {
  const { adam } = E;
  if (MIENE[s.tut]) adam.setMood(...MIENE[s.tut]);
  if (s.tut === 'schlange') E.losT ??= m.game.t;
  if (s.bild === 'allein' || s.tut === 'zeigt') adam.gesture('cheer');
  if (s.tut === 'plan' || s.tut === 'fragt') E.losT = null;
}

/** Mini Adam kommt an seinen Platz wo. */
function stelle(wo) {
  if (E.wo === wo) return;
  E.wo = wo;
  const { adam, ort, rahmen, kiste } = E;
  const { root } = adam;
  if (imStand(wo)) {
    const [x, z, ry, y] = ORT[wo];
    rahmen.add(root);
    adam.setPose('stand');
    root.position.set(x, T + y, z);
    root.rotation.y = ry;
    kiste.position.set(x, T, z);
    kiste.rotation.y = ry;
    return;
  }
  const [x, y, z, ry] = wo === 'sitz' ? SITZ : KORB;
  (wo === 'sitz' ? ort.auto : ort.leute[0].wagen).add(root);
  adam.setPose('drive');
  root.position.set(x, y, z);
  root.rotation.y = ry;
}

/** Ein Punkt der Szene in Mini Adams Körper. */
function inAdam([x, y, z]) {
  E.adam.root.updateWorldMatrix(true, false);
  E.rahmen.updateWorldMatrix(true, false);
  P.set(x, y, z).applyMatrix4(E.rahmen.matrixWorld);
  E.adam.root.worldToLocal(P);
  return [P.x, P.y, P.z];
}

// --- Kinderauto, Kundin und die Schlange -------------------------------------------------------------------------------
function kinderauto(tut, dt) {
  const { auto } = E.ort;
  const an = tut === 'faehrt';
  E.schwung = clamp(E.schwung + (an ? dt / 0.5 : -dt / (tut === 'stockt' ? 0.35 : 0.9)), 0, 1);
  E.phase += dt * (3.4 + 2.2 * E.schwung);
  const k = smoothstep(0, 1, E.schwung);
  auto.rotation.set(0.045 * Math.sin(E.phase * 0.5) * k, 0, 0.105 * Math.sin(E.phase) * k);
  auto.position.y = T + 0.022 * (1 - Math.cos(E.phase * 2)) * k;
}

function kundin(tut, ts, t, redet) {
  const { kundin: k } = E.ort;
  const da = ['kauft', 'nickt', 'ruft', 'pfand'].includes(tut);
  k.fig.visible = da && tut !== 'pfand';
  k.wagen.visible = da;
  if (!da) return;
  const { x, z, von, tempo } = GEKAUFT;
  const an = Math.min(1, ts / ((von - x) / tempo / 1.6));
  if (tut === 'kauft') {
    // (die letzten Schritte ist sie schon da, wenn er sie anspricht)
    const jetzt = x + (von - x) * 0.45 * (1 - smoothstep(0, 1, an));
    k.schiebt(jetzt, z, -Math.PI / 2, t, 3, an < 1 ? von - jetzt : null);
  } else if (tut === 'nickt') {
    k.schiebt(x, z, -Math.PI / 2, t, 3, null, (h) => {
      h[H.kx] += 0.22 * Math.abs(Math.sin(ts * 5)) * redet;
      HA.hand(h, -1, 0.25, 0.1, 0.62, 0.8, -0.6, 0, smoothstep(0, 0.35, ts));
    });
  } else {
    // sie geht und lässt den Wagen einfach stehen
    k.wagen.position.set(x, T, z);
    k.wagen.rotation.y = -Math.PI / 2;
    const weg = 1.25 * ts;
    k.fig.position.set(x + 1.05 + weg, T, z + 0.1);
    k.fig.rotation.y = Math.PI / 2;
    k.geht(weg);
  }
}

function schlange(R, tut, t) {
  const { leute } = E.ort;
  const da = ['fragt', 'plan', 'plan2', 'schlange'].includes(tut);
  const s0 = E.losT === null ? 0 : Math.max(0, m.game.t - E.losT) * GASSE.tempo * smoothstep(0, 0.8, m.game.t - E.losT);
  const spricht = { plan: 0, plan2: 1 }[tut];
  for (const [i, p] of leute.entries()) {
    p.zeige(da);
    if (!da) continue;
    const s = s0 - i * GASSE.abstand;
    const [x, z, ry] = aufGasse(s);
    if (i === 0) E.korb = [x, 0, z];
    const laut = i === spricht ? redetGerade(R, R.schritt.w) : 0;
    p.schiebt(x, z, ry, t, i + 2, tut === 'schlange' ? s + 20 : null, (h) => {
      if (i === spricht) {
        // sie zeigt, wie sie es meint: hinüber und zurück
        HA.hand(h, 1, 0.34 + 0.2 * Math.sin(t * 2.6), 0.12 + 0.1 * Math.sin(t * 5.2), 0.66, 0.9, -0.5, 0, 0.9 * laut);
        h[H.kx] += 0.07 * laut * Math.sin(t * 7.1);
        h[H.ky] += 0.35;
      } else if (spricht !== undefined) h[H.ky] += i < spricht ? 0.7 : 0.25;
      // (hinten freut sich einer)
      if (tut === 'schlange' && i % 3 === 2) HA.hand(h, 1, 0.2 + 0.12 * Math.sin(t * 8 + i), 0.86, 0.2, 0.9, 0.2, 0, 1);
    });
  }
}

// --- Mini Adam -------------------------------------------------------------------------------------------------------
/** Eine Münze liegt an seiner rechten Hand (nr: die wievielte), so gedreht, dass man sie sieht. */
function inHand(nr, weiter = 0) {
  const c = E.muenzen[nr];
  const h = E.adam.armL.userData.hand;
  h.add(c);
  c.position.set(0.012 - 0.062 * nr, -0.088 - 0.012 * nr, 0.036 + 0.012 * nr);
  c.rotation.set(0.1, weiter, Math.PI - 0.3 * nr);
  c.visible = true;
}

function adamTut(R, tut, ts) {
  const { adam, muenzen, karte, gutschein } = E;
  const g = m.game;
  const s = R.schritt;
  const t = m.worldT;
  const redet = redetGerade(R, 'adam');
  const w = t * 4.4;
  const imAuto = E.wo === 'sitz';
  for (const c of muenzen) c.visible = false;
  karte.visible = tut === 'karte' && ts > 0.1;
  gutschein.visible = tut === 'guthaben' && ts > 0.1;
  adam.mic.visible = E.wo === 'platz';
  E.kiste.visible = imStand(E.wo) && ORT[E.wo][3] > 0;
  let [reach, reach2] = [null, null];
  let steer = 0;
  // Er zeigt, was er in der Hand hat: neben dem Gesicht, die Handfläche zur Kamera
  const [kx, ky, kz] = inAdam(kameraOrt(R.phase === 'wahl' ? 'wartet' : s?.bild ?? 'totale'));
  const hoch = (k, x = -0.27, y = 0.6, z = 0.18) => {
    greift(rechts, x + 0.01 * Math.sin(w * 0.6), y + 0.018 * Math.sin(w) * redet, z, kx - x, ky - y, kz - z);
    reach = Object.assign(rechts, { k });
  };
  if (tut === 'karte' || tut === 'guthaben') hoch(smoothstep(0, 0.35, ts));
  else if (tut === 'muenzen') {
    hoch(1);
    inHand(0, 0.25 * Math.sin(w * 0.5));
    inHand(1, -0.25 * Math.sin(w * 0.5));
  } else if (tut === 'wirft' || tut === 'drin') {
    const [x, y, z] = inAdam(SCHLITZ);
    const hin = tut === 'drin' ? 1 - smoothstep(0.05, 0.45, ts) : smoothstep(0.05, 0.5, ts);
    hoch(1);
    greiftZu(rechts, hin, x, y + 0.02, z - 0.07, 0.6, -0.5, 0.6);
    if (tut === 'wirft' && ts < 0.62) inHand(0, 1.35 * hin);
  } else if (tut === 'euro' || tut === 'wahl') {
    hoch(1);
    inHand(0, 0.5 * Math.sin(t * 2.2));
  } else if (tut === 'faehrt') steer = 0.5 * Math.sin(t * 2.4);
  else if (tut === 'kauft') {
    // der Euro geht hinüber
    const k = smoothstep(0.5, 1, ts) * (1 - smoothstep(1.7, 2.1, ts));
    greift(rechts, -0.1, 0.42 + 0.1 * k, 0.2 + 0.12 * k, 0, 0.6, 0.8);
    reach = Object.assign(rechts, { k: smoothstep(0, 0.4, ts) });
    if (ts < 1.75) inHand(0);
  } else if (tut === 'ruft') {
    greift(rechts, -0.2, 0.62 + 0.05 * Math.sin(w * 1.6), 0.24, 0.2, 0.2, 1);
    greift(links, 0.2, 0.62 - 0.05 * Math.sin(w * 1.6), 0.24, -0.2, 0.2, 1);
    [reach, reach2] = [Object.assign(rechts, { k: smoothstep(0, 0.3, ts) }), Object.assign(links, { k: smoothstep(0, 0.3, ts) })];
  } else if (tut === 'pfand') {
    // aus dem Schloss am Griff in die Kamera
    const [x, y, z] = inAdam([GEKAUFT.x + 0.52, T + 1.03, GEKAUFT.z + 0.12]);
    const k = smoothstep(0.75, 1.3, ts);
    hoch(1);
    greiftZu(rechts, 1 - k, x, y, z - 0.03, 0, -0.6, 0.8);
    if (ts > 0.6) inHand(0, 0.4 * Math.sin(t * 3) * k);
  } else if (tut === 'legt') {
    const k = smoothstep(0.35, 0.95, ts);
    hoch(1, -0.2, 0.56, 0.22);
    greiftZu(rechts, k * (1 - smoothstep(1.35, 1.9, ts)), -0.13, 0.24, 0.27, 0, -1, 0.4);
    if (ts < 1) inHand(0);
  }
  if (E.wo === 'korb') {
    // die Hände auf dem Rand des Korbs, die eine redet mit
    greift(rechts, -0.21, 0.56 + 0.1 * redet * Math.max(0, Math.sin(w)), 0.17, 0, -1, 0.2);
    greift(links, 0.21, 0.56, 0.17, 0, -1, 0.2);
    [reach, reach2] = [Object.assign(rechts, { k: 1 }), Object.assign(links, { k: 1 })];
  }
  if (tut === 'legt' && ts >= 1 || tut === 'wartet') {
    // das letzte Stück fällt er, dreht sich noch und bleibt liegen
    const f = tut === 'wartet' ? 9 : ts - 1;
    const c = muenzen[0];
    E.rahmen.add(c);
    c.visible = true;
    const kipp = Math.PI / 2 - 1.15 * Math.exp(-3.2 * f) * Math.abs(Math.cos(f * 9));
    c.position.set(LIEGT[0], LIEGT[1] + 0.035 * Math.cos(kipp) + 0.2 * Math.max(0, 1 - f / 0.18) ** 2, LIEGT[2]);
    c.rotation.set(-kipp, 2.4 * Math.min(f, 1.6), 0, 'YXZ');
  }

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst dorthin, wo etwas geschieht
  let ziel = null;
  const zumChat = s?.zu === 'chat' && R.phase !== 'wahl';
  if (R.phase === 'aus') ziel = [-3.2, 1, 5];
  else if (zumChat) ziel = kameraOrt(s.bild);
  else if (tut === 'wirft' || tut === 'drin' || tut === 'karte' || tut === 'guthaben') ziel = SCHLITZ;
  else if (tut === 'kauft' || tut === 'nickt' || tut === 'ruft') {
    const p = E.ort.kundin.fig.position;
    ziel = [p.x, T + 1.45, p.z];
  } else if (tut === 'wahl') ziel = Math.sin(t * 1.1) > 0 ? kameraOrt('wartet') : null;
  else if (tut === 'wartet') ziel = [-4.6 + 4 * Math.sin(t * 0.9), 0.9, 4];
  else if (tut === 'plan' || tut === 'plan2') ziel = [E.korb[0] - (tut === 'plan2' ? 2.9 : 0.95), T + 1.5, E.korb[2] + 0.35];
  if (ziel) adam.lookAt(inAdam(ziel), 0.3);
  else if (imAuto) adam.lookAt('road', 0.3);
  adam.animate(t, { reach, reach2, steer, talk: redet > 0 ? 1 : 0 });
  // (im Schaukeln federt er etwas nach)
  adam.body.rotation.z = imAuto ? -0.35 * E.ort.auto.rotation.x : 0;
  if (tut === 'aus' && g.t - R.seit > 0.2) adam.head.rotation.x += 0.12;
}

/** Wo die Kamera in der Einstellung name steht, im Rahmen der Szene. */
function kameraOrt(name) {
  const { pos, bei: b } = GIFHORN_SHOTS[name];
  return b ? pos.map((v, i) => v + E.korb[i]) : pos;
}

// --- Bild --------------------------------------------------------------------------------------------------------------
const bild = (R) => (R.phase === 'aus' ? 'totale' : R.phase === 'wahl' ? 'wartet' : R.schritt?.bild);

function zeichne(R, { dt, probe }) {
  const tut = (R.phase === 'aus' ? 'zeigt' : tutJetzt(R)) ?? 'zeigt';
  const ts = R.phase === 'aus' ? 0 : seitJetzt(R);
  kinderauto(tut, dt);
  kundin(tut, ts, m.worldT, redetGerade(R, 'kundin'));
  schlange(R, tut, m.worldT);
  stelle(WO[tut] ?? 'platz');
  adamTut(R, tut, ts);
  if (!probe) return;
  for (const p of [...E.ort.leute, E.ort.kundin]) p.zeige(true);
  for (const o of [E.kiste, E.karte, E.gutschein, ...E.muenzen]) o.visible = true;
}

/** Diese Szene für erlebnis.js. */
export const GIFHORN_SZENE = { name: 'Bei der Großfamilie: Besuch', shots: GIFHORN_SHOTS, licht: ZUM_AUTO, bauen, beginnt, endet, schritt, bild, zeichne, bei: () => E.korb, frei: [-2.5, 3, 6.5] };

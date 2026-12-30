// Der Stand mit den Glückskeksen in Speyer (game/erlebnis.js, Sätze: data-erlebnis-kekse.js). Mini Adam verteilt Kekse mit fiesen Sprüchen
// und weiß dank Spickzettel, was in welchem steckt. Jedes Mal bekommen zwei andere Leute aus dem Discord einen (gast1 und gast2, mit
// Namensschild). Beim ersten Mal kommt dazu ein Fan, der ein Foto möchte, beim zweiten kommt er noch einmal und nach ihm eine Frau mit Hund, beim
// dritten ein Herr ohne Brille. Danach tritt er die Pappe platt, und den letzten Keks liest er selbst.
//
// Stand, Gäste, Kekse und Zettel gehören zum Ort (kit/kekse.js, world/xxl/kekse.js), Mini Adam bringt die Szene mit. Alles steht im Rahmen
// des Stands: y = 0 ist der Platz, +z zeigt zum heranfahrenden Wagen, −x zur Straße. Wer liest, hält den Zettel zwischen den beiden
// Hälften seines Kekses, der Kamera zugewandt: Jeder soll mitlesen können. Was jede dieser Szenen gleich macht, steht in erlebnis.js.
import * as THREE from 'three';
import { STREIFEN, THEKE, TONNE, TRITT } from '../world/kit/kekse.js';
import { KARTON, KISTE_ORT, KNICK, PLATZ_LEUTE } from '../world/xxl/kekse.js';
import { DOG_AT } from '../world/kit/layout.js';
import { GELENK, dreh } from '../world/kit/figur.js';
import * as HA from '../world/kit/haltung.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { clamp, lerp, smoothstep } from '../util.js';
import { m } from './context.js';
import { greift, greiftZu, hand, handJetzt, redet as redetGerade, reicht, seitJetzt, tutJetzt } from './erlebnis-spiel.js';

const { H } = HA;
/** Mini Adams Plätze: x, y, z, Blick. */
const ORT = {
  theke: [TRITT.x + 0.06, TRITT.h, TRITT.z + 0.02, 0.3],
  hund: [-0.52, 0, 0.44, 1.05],
  karton: [0.62, 0, 0.72, 0.3],
  tonne: [1.36, 0, -0.34, 0.45],
};
/** Hier steht, wer gerade dran ist, neben der Theke, und hier, wer wartet: x, z, Blick. */
const DRAN = [0.02, -0.66, -0.72];
const WARTET = [1.28, -0.72, -0.72];
/** Wer in welchem Akt wo ist. Wer fehlt, ist nicht da. */
const LEUTE = {
  sprueche: { gast1: DRAN, gast2: WARTET, keksherr: PLATZ_LEUTE.keksherr },
  fan: { keksfan: DRAN, keksherr: WARTET },
  brille: { keksherr: DRAN, gast1: WARTET },
  zweiter: { keksfan: DRAN, gast1: WARTET },
  dame: { keksfrau: DRAN },
  pappe: {},
  letzter: {},
};
/** … und wenn einer der beiden Gäste dran ist: Hinter dem ersten wartet der zweite, hinter dem wartet, wer danach kommt (beim dritten Besuch niemand). */
const DANACH = [{ keksfan: WARTET }, { keksfrau: WARTET }, {}];
const leuteBeimGast = (i, nr) => (i === 0 ? { gast1: DRAN, gast2: WARTET } : { gast2: DRAN, ...DANACH[nr % DANACH.length] });
/** Nach so vielen Sekunden bricht der Keks, wenn ein Schritt damit beginnt (audio.js kekse 0), der Blitz kommt (1), jeder Tritt (2) … */
const KNACKT = 0.4;
const BLITZT = 1.3;
const TRITTE = [1.35, 2.15, 2.95];
/** … und fliegt die Pappe in die Tonne (3) und schnappt der Hund zu (4). */
const FLIEGT = [1.1, 1.75];
const SCHNAPPT = 0.9;
/** So groß ist der Zettel zu sehen, und so weit links und rechts davon sind die Hälften und die Hände. */
const NEBEN = 0.262;

const LICHT = { tag: 3, nacht: 12, weit: 7, winkel: 0.95, von: [-0.3, 2.2, 2.9], zu: [-0.5, 1.05, -0.6] };
const RECHTS = { ...LICHT, von: [1.0, 2.8, 3.8], zu: [1.35, 0.5, 0] };

/** Einstellungen (Felder: erlebnis.js). */
export const KEKSE_SHOTS = {
  totale: { pos: [1.3, 1.5, 6.1], look: [-0.5, 1.55, -0.4], fov: 52, quer: 44, hin: [-1.45, -0.05, -3.1], blick: [-0.4, -0.18, -0.3], dauer: 4.6 },
  keks: { pos: [-0.82, 1.5, 0.66], look: [-0.98, 1.34, -0.8], fov: 38, quer: 38, hin: [-0.02, 0, -0.1] },
  name: { pos: [-0.82, 1.46, 0.74], look: [-0.98, 1.26, -0.8], fov: 40, quer: 38, hin: [-0.02, 0, -0.1] },
  zettel: { pos: [-0.86, 1.5, 0.62], look: [-0.86, 1.33, -0.8], fov: 38, quer: 38, hin: [-0.02, 0, -0.08] },
  beide: { pos: [-0.3, 1.5, 1.95], look: [-0.48, 1.3, -0.72], fov: 40, felder: 38, hin: [-0.02, 0, -0.12] },
  spruch: { pos: [-0.36, 1.36, 0.82], look: [-0.07, 1.24, -0.4], fov: 42, quer: 40, hin: [0.02, 0, -0.08] },
  spruchVor: { pos: [-0.5, 1.4, 0.86], look: [-0.47, 1.28, -0.6], fov: 44, felder: 46, hin: [0, 0, -0.08] },
  adam: { pos: [-0.8, 1.48, 0.72], look: [-0.94, 1.34, -0.8], fov: 38, quer: 38, hin: [-0.02, 0, -0.1] },
  spruchAdam: { pos: [-0.9, 1.5, 0.56], look: [-0.94, 1.29, -0.7], fov: 38, quer: 40, hin: [0, 0, -0.08] },
  foto: { pos: [-0.36, 1.48, 1.35], look: [-0.46, 1.32, -0.6], fov: 42, felder: 42, hin: [0, 0, -0.08] },
  dame: { pos: [0.06, 1.3, 2.7], look: [-0.34, 0.9, -0.4], fov: 42, felder: 40, hin: [-0.02, 0, -0.14] },
  hund: { pos: [0.02, 0.84, 2.4], look: [-0.14, 0.54, 0.3], fov: 40, quer: 40, hin: [-0.02, 0, -0.12] },
  schnauze: { pos: [0.16, 0.6, 1.95], look: [-0.16, 0.48, 0.36], fov: 36, quer: 38, hin: [-0.02, 0, -0.08] },
  karton: { pos: [0.8, 1.05, 3.75], look: [0.94, 0.84, 0.7], fov: 42, quer: 42, hin: [0.02, 0, -0.14], licht: RECHTS },
  tonne: { pos: [1.3, 1.12, 2.4], look: [1.68, 0.7, -0.6], fov: 42, felder: 42, hin: [0.02, 0, -0.14], licht: RECHTS },
  geht: { pos: [-0.7, 1.1, 4.0], look: [-0.9, 0.86, 0.5], fov: 42, quer: 42, hin: [-0.06, 0, -0.1] },
  wartet: { pos: [-0.72, 1.5, 0.9], look: [-0.88, 1.34, -0.8], fov: 40, quer: 40, tafel: true, hin: [-0.02, 0, -0.08] },
  // (die Frau mit dem Hund steht rechts neben ihm. Ist neben der Tafel nur wenig frei, zeigt die Kamera im Querformat vor allem ihn)
  wartetFrau: {
    pos: [0.24, 1.24, 1.95], look: [-0.34, 1.05, -0.4], fov: 40, quer: 40, tafel: true, hin: [-0.02, 0, -0.1], hoch: { look: [-0.5, 1.34, -0.6] },
    imQuerformat: (F, hoehe) => (F.left === 0 || F.right - F.left < 0.45 * hoehe) && { look: [-0.86, 1.34, -0.8] },
  },
};

// ort – was der Ort dazu gebaut hat, adam, wo – sein Platz, akt – der laufende (nach einer Wahl noch der davor), dran – wer dran ist, mitName – an
// seinem Keks hängt ein Namensschild,
// wovon – der Zettel, der zuletzt gelesen wurde, maul – die Schnauze des Hunds (Rahmen des Stands), schief – so hält er den Kopf
const E = { ort: null, adam: null, wo: '', akt: '', dran: null, mitName: false, wovon: null, maul: [0, 0.4, 0.3], schief: 0 };
const rechts = hand(-1);
const links = hand(1);
const P = new THREE.Vector3();
const Q = new THREE.Vector3();
const M = new THREE.Matrix4();

function bauen(rahmen) {
  E.adam = buildMiniAdam({ curved: true, seed: 83 });
  E.adam.root.rotation.order = 'YXZ';
  rahmen.add(E.adam.root);
}

function beginnt(ort, run) {
  Object.assign(E, { ort, wo: '', akt: '', dran: null, mitName: false, wovon: null, schief: 0 });
  ort.gaeste(run.gaeste);
  ort.spielt(true);
}

function endet(ort) {
  ort.ruhe();
  E.ort = null;
}

/** Wo Mini Adam ist, je nachdem, was er tut (sonst: hinter der Theke). */
const WO = { lobtHund: 'hund', gibtHund: 'hund', frisst: 'hund', traegtKarton: 'karton', platt: 'karton', liebtTonne: 'tonne', spendet: 'tonne', geht: 'geht' };
const MIENE = {
  begruesst: ['joy', 3], zeigtKeks: ['proud', 3], zeigtZettel: ['proud', 3], fragtBild: ['happy', 2], bietetAn: ['proud', 2.4], freutSich: ['happy', 2], sucht: ['proud', 3],
  liest: ['proud', 3], bedauert: ['sad', 2.4], spass: ['joy', 3], foto: ['joy', 3], erschrickt: ['startled', 2.4], ueberlegt: ['startled', 2], hofft: ['happy', 3], erzaehlt: ['happy', 3],
  fragtHerr: ['happy', 3], ohneBrille: ['proud', 2], gibtHerr: ['happy', 3], haeltWeg: ['proud', 3], liestVor: ['proud', 3], gibtRecht: ['joy', 2.4], gesteht: ['startled', 3],
  hatSchon: ['startled', 2], gibtNoch: ['joy', 3], zeigtName: ['proud', 3], gibtName: ['joy', 3], nett: ['proud', 3], andereMuetze: ['startled', 2.4], niete: ['sad', 2.4], prueftAkku: ['proud', 3], dasWars: ['happy', 2.4], passtDir: ['joy', 3], siehste: ['proud', 2.4], fragtFrau: ['happy', 3], liebtKekse: ['proud', 2.4], lobtHund: ['joy', 3], gibtHund: ['happy', 3], frisst: ['joy', 3],
  traegtKarton: ['happy', 3], platt: ['proud', 5], liebtTonne: ['joy', 3], spendet: ['proud', 3], nimmtLetzten: ['happy', 3], liestSelbst: ['startled', 3], geht: ['sad', 3],
};

/** Ein Schritt beginnt. */
function schritt(s, R) {
  if (MIENE[s.tut]) E.adam.setMood(...MIENE[s.tut]);
  if (s.wovon) E.wovon = s.wovon;
  if (R.akt !== E.akt && (s.gast !== undefined || LEUTE[R.akt])) stelleLeute(R.akt, s.gast, R.nr);
  if (s.tut === 'liestVor' || s.tut === 'haeltWeg') E.wovon = s.wovon ?? 'brille';
  if (s.tut === 'liestSelbst') E.wovon = 'gehen';
}

/** Ein neuer Akt: Wer dran ist, tritt an die Theke. */
function stelleLeute(akt, wievielter, nr) {
  E.akt = akt;
  E.wovon = null;
  E.mitName = wievielter !== undefined;
  const wer = E.mitName ? leuteBeimGast(wievielter, nr) : LEUTE[akt];
  E.dran = Object.keys(wer).find((n) => wer[n] === DRAN) ?? null;
  for (const [n, L] of Object.entries(E.ort.leute)) {
    L.da = !!wer[n];
    if (L.da) L.wo(wer[n]);
  }
}

// --- Punkte -----------------------------------------------------------------------------------------------------------------------------
/** Ein Punkt der Szene im Rahmen von Mini Adams Körper. */
const inAdam = ([x, y, z]) => {
  E.adam.root.updateMatrix();
  return P.set(x, y, z).applyMatrix4(M.copy(E.adam.root.matrix).invert());
};
/** Ein Punkt an Mini Adam im Rahmen des Stands. */
const vonAdam = (x, y, z) => {
  E.adam.root.updateMatrix();
  return Q.set(x, y, z).applyMatrix4(E.adam.root.matrix).toArray();
};
/** Ein Punkt bei einem der Gäste (sein Rahmen: x nach links, z nach vorn). */
const vonGast = ({ fig }, [x, y, z]) => {
  const [s, c] = [Math.sin(fig.rotation.y), Math.cos(fig.rotation.y)];
  return [fig.position.x + x * c + z * s, y, fig.position.z - x * s + z * c];
};
const augen = ({ fig, K }) => [fig.position.x, K.yN + K.kopfY, fig.position.z];
const mitte = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** Vor der Brust: Da hält ein Gast Keks und Zettel. */
const brust = (L) => vonGast(L, [0, L.K.yS - 0.1, 0.4]);

// --- Kekse und Zettel -------------------------------------------------------------------------------------------------------------------------
/** Der ganze Keks bei [x, y, z] (seine Mitte), gedreht. */
function zeigKeks([x, y, z], ry = 0, rx = 0) {
  const o = E.ort.sachen.keks;
  o.visible = true;
  o.position.set(x, y - 0.05, z);
  o.rotation.set(rx, ry, 0);
}
/**
 * Der Keks bricht bei p = [x, y, z] auseinander, nach vorn gewandt (ry): Bei k = 0 ist er noch ganz, bei 1 sind die Hälften links und rechts
 * vom Zettel, der dazwischen gespannt ist. ts seit dem Bruch (Sekunden, für die Krümel). kippt: so weit schaut der Zettel nach oben.
 */
function bricht(p, ry, k, ts, wovon, kippt = 0.2) {
  const { haelfte1, haelfte2, zettel, kruemel } = E.ort.sachen;
  const [s, c] = [Math.sin(ry), Math.cos(ry)];
  const an = (x) => [p[0] + x * c, p[1], p[2] - x * s];
  for (const [o, seite] of [[haelfte1, -1], [haelfte2, 1]]) {
    const [x, y, z] = an(seite * (NEBEN - 0.012) * k);
    o.visible = true;
    o.position.set(x, y - 0.05, z);
    o.rotation.set(0, ry, -seite * 0.35 * k);
  }
  const o = zettel[wovon];
  o.visible = k > 0.08;
  o.position.set(p[0] + 0.012 * s, p[1] - 0.004, p[2] + 0.012 * c);
  o.rotation.set(-kippt * k, ry, 0, 'YXZ');
  o.scale.set(Math.max(0.05, k), 0.35 + 0.65 * smoothstep(0.2, 0.8, k), 1);
  for (const [i, q] of kruemel.entries()) {
    const a = i * 2.4;
    const v = 0.12 + 0.05 * (i % 4);
    const y = p[1] + (0.5 + 0.12 * (i % 3)) * ts - 3.2 * ts * ts;
    q.visible = ts > 0 && y > 0.01 && ts < 0.9;
    q.position.set(p[0] + (v * Math.sin(a) * c + 0.1 * s) * ts * 1.6, y, p[2] + (0.12 + v * 0.6 * Math.cos(a)) * ts * 1.6 * c);
    q.rotation.set(ts * 9 + i, i, ts * 7);
    q.scale.setScalar(0.6 + 0.25 * (i % 3));
  }
}
/** Hinterher hält der Gast den Zettel in der linken Hand (z, seine Mitte) und eine Hälfte in der rechten (h). */
function haelt(L, z, h) {
  const { zettel, haelfte2 } = E.ort.sachen;
  const o = zettel[E.wovon];
  o.visible = true;
  o.position.set(...z);
  o.rotation.set(-0.5, L.fig.rotation.y, 0.12, 'YXZ');
  o.scale.setScalar(1);
  if (!h) return;
  haelfte2.visible = true;
  haelfte2.position.set(h[0], h[1] - 0.04, h[2]);
  haelfte2.rotation.set(0, L.fig.rotation.y, 0);
}

/** Das Schild mit dem Namen: Seine Schnur liegt um den Keks. Ist der zerbrochen, hängt sie noch über dem Zettel, der darin steckte. */
function namensschild(ts) {
  const { schlinge, keks, haelfte1, zettel } = E.ort.sachen;
  const anhaenger = E.ort.leute[E.dran].schild;
  const o = keks.visible ? keks : zettel[E.wovon];
  // (gleich nach dem Bruch ist der Zettel noch nicht zu sehen, aber schon an seinem Platz)
  if (!o?.visible && !haelfte1.visible) return;
  // (am Keks im Knick, am Zettel hinter der oberen Kante)
  P.set(0, keks.visible ? KNICK : STREIFEN.h / 2 - 0.004, keks.visible ? 0 : -0.006).applyEuler(o.rotation).add(o.position);
  schlinge.visible = keks.visible;
  schlinge.position.copy(P);
  schlinge.rotation.copy(o.rotation);
  anhaenger.visible = true;
  anhaenger.position.copy(P);
  anhaenger.rotation.set(0, o.rotation.y, 0.04 * Math.sin(ts * 3.4));
}

/** Der Keks geht von Mini Adam zu dem, der dran ist: Wo ist er nach ts Sekunden, und wer hat ihn (0 Mini Adam … 1 der Gast)? */
function uebergabe(L, ts) {
  const kiste = [KISTE_ORT[0] + 0.16, KISTE_ORT[1] + 0.22, KISTE_ORT[2] - 0.04];
  const da = [-0.46, 1.24, -0.5];
  const p = ts < 1.5 ? mitte(kiste, da, smoothstep(0.45, 1.1, ts)) : mitte(da, brust(L), smoothstep(1.5, 2.1, ts));
  return { p, hat: smoothstep(1.3, 1.5, ts), los: smoothstep(1.5, 1.7, ts) };
}
const GIBT = new Set(['gibtHerr', 'gibtNoch', 'gibtName']);
/** Hier ist die rechte Hand eines Gasts mit etwas anderem beschäftigt als mit seinem Keks. */
const HAND_FREI = new Set(['andereMuetze', 'prueftAkku']);

/** So groß ist der Karton noch, nachdem Mini Adam ts Sekunden getreten hat (1 … platt). */
const PLATT = 0.07;
const hoehe = (ts) => TRITTE.reduce((h, t, i) => lerp(h, [0.62, 0.3, PLATT][i], smoothstep(t, t + 0.09, ts)), 1);
/** Er springt darauf herum: Wie hoch sind seine Füße, und wie weit ist er in der Luft (0 … 1)? */
function tritt(ts) {
  const ab = TRITTE[0] - 0.62;
  if (ts < ab) return [0, 0, 0];
  const auf = smoothstep(ab, TRITTE[0], ts);
  let luft = 0;
  let y = hoehe(ts) * KARTON.h;
  if (ts < TRITTE[0]) {
    const k = (ts - ab) / (TRITTE[0] - ab);
    y = lerp(0, KARTON.h, k) + 0.24 * 4 * k * (1 - k);
    luft = Math.sin(k * Math.PI);
  } else for (const [i, t] of TRITTE.slice(1).entries()) {
    const los = TRITTE[i] + 0.2;
    if (ts <= los || ts >= t) continue;
    const k = (ts - los) / (t - los);
    luft = 4 * k * (1 - k);
    y += 0.2 * luft;
  }
  return [y, luft, auf];
}

/** Den Keks bringt seine rechte Hand, dann hält er ihn mit beiden (nach adamTut). */
function zeigtHer(tut, ts) {
  if (tut !== 'zeigtKeks' && tut !== 'zeigtName') return;
  const { x, y, z } = handJetzt(E.adam, rechts);
  zeigKeks(vonAdam(x + 0.11, y + (tut === 'zeigtKeks' ? 0.04 : 0.02), z + 0.02), E.adam.root.rotation.y + (tut === 'zeigtKeks' ? 0.35 : 0.1) * Math.sin(ts * 1.6), -0.1);
}

function sachen(R, tut, ts) {
  const { sachen: D, leute } = E.ort;
  for (const o of [D.keks, D.haelfte1, D.haelfte2, D.handy, D.knochen, leute.gast1.schild, leute.gast2.schild, D.schlinge, D.karton, D.blitz, ...D.kruemel, ...Object.values(D.zettel)]) o.visible = false;
  const L = E.dran && leute[E.dran];
  const { adam } = E;
  const ry = adam.root.rotation.y;
  const letzte = E.akt === 'letzter';
  D.kiste.visible = !letzte;
  D.leer.visible = letzte && !(tut === 'nimmtLetzten' && ts > 0.8) && tut !== 'liestSelbst';

  // Der Keks (zeigt Mini Adam ihn her: zeigtHer)
  if (L && GIBT.has(tut)) {
    const { p } = uebergabe(L, ts);
    if (ts > 0.4) zeigKeks(p, L.fig.rotation.y * smoothstep(1.5, 2.1, ts), 0);
  } else if (tut === 'nimmtLetzten' && ts > 0.8) {
    const k = smoothstep(0.8, 1.4, ts);
    zeigKeks(mitte([KISTE_ORT[0], KISTE_ORT[1] + 0.12, KISTE_ORT[2]], vonAdam(0.02, 0.53, 0.31), k), ry, 0);
  }
  // Er bricht, und der Zettel kommt heraus
  if (tut === 'liest' || tut === 'haeltWeg' || tut === 'liestSelbst') {
    const p = tut === 'liestSelbst' ? vonAdam(0, 0.5, 0.3) : tut === 'haeltWeg' ? ausgestreckt(L, ts) : brust(L);
    const dahin = tut === 'liestSelbst' ? ry : L.fig.rotation.y;
    if (ts < KNACKT) zeigKeks([p[0], p[1] + 0.01, p[2]], dahin, 0);
    else bricht(p, dahin, smoothstep(KNACKT, KNACKT + 0.5, ts), ts - KNACKT, E.wovon);
  } else if (tut === 'liestVor') bricht(ausgestreckt(L, 9), -0.05, 1, 9, E.wovon, 0.12);
  else if (L && E.wovon && !['fragtHerr', 'ohneBrille', 'fragtBild', 'foto'].includes(tut)) haelt(L, vonGast(L, TIEF.zettel), !HAND_FREI.has(tut) && vonGast(L, mitte(TIEF.haelfte, mund(L), isst(tut, ts))));

  // Der Spickzettel: Sonst liegt er auf der Theke
  const b = D.brett;
  b.visible = true;
  if (tut === 'zeigtZettel' || tut === 'sucht' || (tut === 'wahl' && E.wo === 'theke')) {
    // (erst greift er danach, dann hebt er ihn hoch)
    const da = tut === 'zeigtZettel' ? smoothstep(0.25, 0.65, ts) : 1;
    b.position.set(...mitte([-0.62, 1.0, -0.3], vonAdam(0.21, 0.6, 0.29), da));
    b.rotation.set(-0.08, ry - 0.2, -0.05 + 0.03 * Math.sin(ts * 2.2), 'YXZ');
  } else {
    b.position.set(-0.6, THEKE.h + 0.008, -0.22);
    b.rotation.set(-Math.PI / 2, 0, -0.2, 'YXZ');
  }

  // Das Telefon des Fans
  if (L && E.dran === 'keksfan') {
    if (tut === 'foto') {
      D.handy.visible = true;
      D.handy.position.set(...TELEFON);
      D.handy.rotation.set(0.12, Math.PI - 0.1, Math.PI / 2, 'YXZ');
      const k = (ts - BLITZT) / 0.32;
      D.blitz.visible = k > 0 && k < 1;
      D.blitz.position.set(TELEFON[0] - 0.05, TELEFON[1] + 0.03, TELEFON[2] + 0.03);
      D.blitz.scale.setScalar(0.3 + 1.5 * Math.sin(clamp(k, 0, 1) * Math.PI));
      D.blitz.rotation.set(0, 0, 0.5 * k);
    } else if (tut === 'fragtBild') {
      D.handy.visible = true;
      const [x, y, z] = vonGast(L, HOCH_TELEFON);
      D.handy.position.set(x, y + 0.02 * Math.sin(ts * 7), z);
      D.handy.rotation.set(-0.1, L.fig.rotation.y + 0.5, 0.1 * Math.sin(ts * 7), 'YXZ');
    }
  }
  // … und das eines Gasts: Wie voll ist der Akku?
  if (L && tut === 'prueftAkku' && ts > 0.3) {
    D.handy.visible = true;
    D.handy.position.set(...vonGast(L, akkuTelefon(L, ts)));
    // (der Bildschirm schaut zu ihm)
    D.handy.rotation.set(0.45, L.fig.rotation.y + Math.PI - 0.25, 0, 'YXZ');
  }

  // Der Keks für den Hund
  if (tut === 'gibtHund' || (tut === 'frisst' && ts < SCHNAPPT + 0.12)) {
    D.knochen.visible = true;
    // (erst zeigt er ihn her, dann hält er ihn dem Hund vor die Nase)
    const nase = mitte(E.maul, vonAdam(0, 0.45, 0.2), 0.3 * (1 - smoothstep(SCHNAPPT - 0.3, SCHNAPPT, tut === 'frisst' ? ts : 0)));
    D.knochen.position.set(...mitte(vonAdam(-0.17, 0.5, 0.33), nase, tut === 'gibtHund' ? smoothstep(1.6, 2.3, ts) : 1));
    D.knochen.rotation.set(0, ry + (tut === 'gibtHund' ? 1.2 : 0.4), 0.15, 'YXZ');
  }

  // Die Pappe: erst trägt er sie über dem Kopf, dann tritt er sie platt, dann fliegt sie in die Tonne
  const c = D.karton;
  c.scale.setScalar(1);
  if (tut === 'traegtKarton') {
    const ab = smoothstep(2.0, 2.5, ts);
    c.visible = true;
    c.position.set(...mitte(vonAdam(0, 0.955 + 0.012 * Math.abs(Math.sin(ts * 7)) * (1 - ab), 0), KARTON_ORT, ab));
    // (an ihm vorbei, nicht vor seinem Gesicht)
    c.position.y += 0.12 * Math.sin(ab * Math.PI);
    c.position.x += 0.22 * Math.sin(ab * Math.PI);
    c.rotation.set(0, lerp(ry, 0.12, ab), 0);
  } else if (tut === 'platt') {
    const h = hoehe(ts);
    c.visible = true;
    c.position.set(...KARTON_ORT);
    c.rotation.set(0, 0.12, 0);
    // (was in der Höhe fehlt, geht in die Breite)
    c.scale.set(1 + 0.12 * (1 - h), h, 1 + 0.14 * (1 - h));
  } else if (tut === 'liebtTonne' || tut === 'spendet') {
    c.visible = tut === 'liebtTonne' || ts < FLIEGT[1] + 0.12;
    c.scale.set(1.12, PLATT, 1.14);
    const liegt = [0.98, 0, 0.14];
    const hebt = tut === 'spendet' ? smoothstep(0.25, 0.75, ts) : 0;
    const k = tut === 'spendet' ? clamp((ts - FLIEGT[0]) / (FLIEGT[1] - FLIEGT[0]), 0, 1) : 0;
    const p = mitte(mitte(liegt, vonAdam(0, 0.97, 0.02), hebt), [TONNE.x, TONNE.h - 0.3, TONNE.z], k);
    c.position.set(p[0], p[1] + 0.55 * 4 * k * (1 - k) * 0.6, p[2]);
    c.rotation.set(0.5 * Math.sin(k * Math.PI), 0.1 * (1 - k), -0.9 * Math.sin(k * Math.PI));
  }
}
/** Der Karton steht hier, wenn er platt getreten wird. */
const KARTON_ORT = [1.12, 0, 0.72];
/** Hier hält der Fan sein Telefon für das Foto, und hier, wenn er danach fragt (sein Rahmen). */
const TELEFON = [-0.42, 1.43, -0.02];
const HOCH_TELEFON = [-0.3, 1.38, 0.34];
/** Hier, wenn er nachsieht, wie voll der Akku ist: Er holt es aus der Tasche und hält es sich vor die Augen. */
const akkuTelefon = (L, ts) => mitte([-0.26, L.K.hipY + 0.06, 0.16], [-0.17, L.K.yS + 0.03, 0.36], smoothstep(0.3, 0.8, ts));
/** Zettel und Hälfte nach dem Lesen (Rahmen des Gasts). */
const TIEF = { zettel: [0.2, 0.98, 0.34], haelfte: [-0.26, 1.02, 0.3] };
const mund = (L) => [-0.03, L.K.yN + L.K.kopfY - 0.07, 0.24];
/** Er isst den Keks: So weit ist er schon am Mund (0 … 1). */
const isst = (tut, ts) => (tut === 'hofft' && E.dran !== 'keksfrau' ? smoothstep(0.4, 0.8, ts) : 0);
/** Der Herr hält den Zettel weit weg, erst näher, dann noch weiter: Es hilft nichts. */
function ausgestreckt(L, ts) {
  const nah = vonGast(L, [0.02, L.K.yS + 0.02, 0.36]);
  const fern = [-0.46, 1.17, -0.3];
  return mitte(brust(L), mitte(nah, fern, ts > 8 ? 1 : 0.5 - 0.5 * Math.cos(clamp((ts - 1.1) / 1.4, 0, 1) * Math.PI)), smoothstep(KNACKT + 0.3, 1.1, ts));
}

// --- Mini Adam ------------------------------------------------------------------------------------------------------------------------------
function stelleAdam(R, tut, ts) {
  const { adam } = E;
  const { root, legL, legR } = adam;
  const wo = WO[tut] ?? 'theke';
  if (E.wo !== wo) {
    E.wo = wo;
    adam.setPose('stand');
  }
  adam.mic.visible = false;
  let [bl, br, spreizt] = [0, 0, 0];
  let [x, y, z, ry] = ORT[wo] ?? [0, 0, 0, 0];
  let [rx, rz] = [0, 0];
  if (tut === 'geht') {
    // Er geht wirklich: von der Theke zum Wagen
    const weg = 0.62 * ts;
    [x, z, ry] = [0.05 - weg, 0.5 + 0.12 * weg, -1.2];
    const w = ts * 8.2;
    [bl, br] = [0.5 * Math.sin(w), -0.5 * Math.sin(w)];
    y = 0.02 * Math.abs(Math.cos(w));
    rz = 0.04 * Math.sin(w);
  } else if (tut === 'traegtKarton') {
    // von links kommt er herein
    const k = clamp(ts / 1.6, 0, 1);
    const w = ts * 9;
    x = lerp(-0.15, x, k);
    const g = 1 - smoothstep(1.5, 1.7, ts);
    [bl, br] = [0.42 * Math.sin(w) * g, -0.42 * Math.sin(w) * g];
    y = 0.016 * Math.abs(Math.cos(w)) * g;
    ry = lerp(1.1, ry, smoothstep(1.4, 1.8, ts));
  } else if (tut === 'platt') {
    const [hoch, luft, auf] = tritt(ts);
    [x, z] = [lerp(x, KARTON_ORT[0], auf), lerp(z, KARTON_ORT[2], auf)];
    y = hoch;
    ry *= 1 - auf;
    [bl, br, spreizt] = [-0.75 * luft, -0.75 * luft, 0.14 * luft];
    // (nach jedem Tritt federt er)
    for (const t of TRITTE) if (ts > t) rx = Math.max(rx, 0.16 * Math.exp(-(ts - t) * 6));
  } else if (tut === 'liebtTonne') y += 0.05 * Math.abs(Math.sin(ts * 6)) * (1 - smoothstep(1.2, 1.5, ts));
  else if (tut === 'spendet') {
    ry = lerp(ry, 1.15, smoothstep(0.7, 1.0, ts) * (1 - smoothstep(1.9, 2.3, ts)));
    y += 0.07 * Math.sin(smoothstep(FLIEGT[0] - 0.12, FLIEGT[0] + 0.25, ts) * Math.PI);
  } else if (GIBT.has(tut)) {
    const k = smoothstep(0.6, 1.1, ts) * (1 - smoothstep(1.7, 2.2, ts));
    ry += 0.45 * k - 0.4 * smoothstep(0, 0.3, ts) * (1 - smoothstep(0.5, 0.8, ts));
    rz = -0.1 * k;
    x += 0.05 * k;
  } else if (tut === 'nimmtLetzten') ry -= 0.45 * smoothstep(0.2, 0.5, ts) * (1 - smoothstep(0.9, 1.3, ts));
  else if (tut === 'liestVor' || tut === 'haeltWeg') {
    // er beugt sich hinüber, damit er es lesen kann
    const k = tut === 'liestVor' ? smoothstep(0, 0.35, ts) : 0;
    ry += 0.42 * k;
    rz = -0.08 * k;
    x += 0.06 * k;
  } else if (tut === 'foto') [ry, x] = [0.12, x + 0.1];
  else if (tut === 'erschrickt') y += 0.05 * Math.sin(smoothstep(0, 0.3, ts) * Math.PI);
  else if (tut === 'gibtHund' || tut === 'frisst') {
    const k = tut === 'frisst' ? 1 - smoothstep(1.2, 1.6, ts) : smoothstep(1.6, 2.3, ts);
    rx = 0.2 * k;
  } else if (['liestSelbst', 'spruchAdam', 'zeigtKeks', 'zeigtName', 'zeigtZettel', 'gesteht'].includes(tut)) ry = 0.06;
  root.position.set(x, y, z);
  root.rotation.set(rx, ry, rz);
  legL.rotation.set(bl, 0, spreizt);
  legR.rotation.set(br, 0, -spreizt);
}

function adamTut(R, tut, ts) {
  const { adam, ort } = E;
  const t = m.worldT;
  const s = R.phase === 'besuch' || R.phase === 'danach' ? R.schritt : null;
  const redet = redetGerade(R, 'adam');
  const w = t * 5.2;
  const auf = redet * (0.5 + 0.5 * Math.sin(w));
  const k = smoothstep(0.05, 0.4, ts);
  const L = E.dran && ort.leute[E.dran];
  const kamera = kameraOrt(R);
  greift(rechts, -0.26, 0.32 + 0.16 * auf, 0.12 + 0.05 * auf, 0, -1 + 1.4 * auf, 0.5);
  greift(links, 0.26, 0.32 + 0.03 * Math.sin(w * 0.5), 0.12, 0, -1, 0.5);
  const kam = (h, x, y, z, anteil = k) => {
    const p = inAdam(kamera).clone();
    greiftZu(h, anteil, x, y, z, p.x - x, p.y - y, p.z - z);
  };
  /** Eine Hand an einen Punkt der Szene. */
  const an = (h, p, anteil, palm = [-h.side, 0, 0], neben = [0, 0, 0]) => {
    const q = inAdam(p).clone();
    greiftZu(h, anteil, q.x + neben[0], q.y + neben[1], q.z + neben[2], ...palm);
  };
  /** Beide Hände offen: Was soll man machen? */
  const offen = (g, y = 0.52) => {
    for (const h of [rechts, links]) greiftZu(h, g, h.side * 0.31, y + 0.03 * Math.sin(w), 0.16, 0, 1, 0.35);
  };
  if (tut === 'begruesst') kam(rechts, -0.28, 0.72 + 0.03 * Math.sin(w * 1.6), 0.1);
  // (nach dem Schnitt hat er den Keks schon in den Händen)
  else if (tut === 'zeigtKeks') for (const h of [rechts, links]) greift(h, h.side * 0.11, 0.49 + 0.012 * Math.sin(ts * 3), 0.29, -h.side, 0.3, 0);
  else if (tut === 'zeigtName') for (const h of [rechts, links]) greift(h, h.side * 0.11, 0.55 + 0.008 * Math.sin(ts * 3), 0.29, -h.side, 0.3, 0);
  else if (tut === 'zeigtZettel' || tut === 'sucht' || (tut === 'wahl' && E.wo === 'theke')) {
    an(links, ort.sachen.brett.position.toArray(), tut === 'zeigtZettel' ? smoothstep(0, 0.2, ts) : 1, [-0.6, 0.2, 0.5], [0.11, -0.07, 0]);
    if (tut === 'zeigtZettel') kam(rechts, -0.27, 0.58 + 0.03 * Math.sin(w), 0.12, k * redet);
    else {
      // der Finger geht die Zeilen entlang
      const y = 0.03 - 0.05 * (0.5 + 0.5 * Math.sin(ts * 1.9));
      an(rechts, ort.sachen.brett.position.toArray(), 1 - 0.8 * redet * (tut === 'sucht'), [0.5, 0, -0.8], [-0.09, y, 0.03]);
    }
  } else if (tut === 'bietetAn' || tut === 'fragtHerr') {
    // bitte sehr: die Hand über der Kiste, offen
    greiftZu(rechts, k, -0.36, 0.44, 0.14, 0, 0.9, 0.4);
    if (tut === 'fragtHerr') greiftZu(links, k * redet, 0.3, 0.5 + 0.03 * Math.sin(w), 0.16, 0, 0.8, 0.4);
  } else if (L && GIBT.has(tut)) {
    const { p, los } = uebergabe(L, ts);
    // (die rechte nimmt ihn aus der Kiste, vor der Brust übernimmt ihn die linke)
    const mitLinks = smoothstep(0.7, 0.85, ts);
    an(rechts, p, smoothstep(0.05, 0.4, ts) * (1 - mitLinks), [0.4, -0.5, 0.4], [-0.03, 0.04, 0]);
    an(links, p, mitLinks * (1 - los), [0, 0.6, 0.6], [-0.05, -0.05, 0]);
    if (tut === 'gibtHerr') {
      // so geht das: auseinanderbrechen
      const g = smoothstep(2.0, 2.4, ts) * redet;
      const zu = 0.5 + 0.5 * Math.cos(ts * 5);
      for (const h of [rechts, links]) greiftZu(h, g, h.side * (0.06 + 0.12 * (1 - zu)), 0.6, 0.28, -h.side, 0, 0.3);
    } else kam(rechts, -0.28, 0.66 + 0.03 * Math.sin(w), 0.12, redet * smoothstep(1.7, 2.1, ts));
  } else if (tut === 'liest' || tut === 'freutSich' || tut === 'ohneBrille' || tut === 'haeltWeg' || tut === 'liestVor' || tut === 'erzaehlt' || tut === 'prueftAkku') {
    // beide Hände auf die Theke, er wartet gespannt
    for (const h of [rechts, links]) greiftZu(h, k, h.side * 0.2, 0.33, 0.27, 0, -1, 0.2);
  } else if (tut === 'nett') {
    // die Hand aufs Herz
    greiftZu(rechts, k, 0.02, 0.5, 0.23, 0, 0, -1);
  } else if (tut === 'siehste') {
    // der Finger geht nach oben: Da sieht man es
    kam(rechts, -0.27, 0.74 + 0.02 * Math.sin(ts * 7), 0.14);
  } else if (['andereMuetze', 'bedauert', 'hofft', 'niete', 'dasWars', 'passtDir'].includes(tut)) offen(k * (0.45 + 0.55 * redet));
  else if (tut === 'spass') {
    // Quatsch! Er winkt ab
    for (const h of [rechts, links]) kam(h, h.side * (0.2 + 0.1 * Math.sin(ts * 9)), 0.6, 0.24, k * (1 - smoothstep(1.6, 2.0, ts)));
  } else if (tut === 'foto') {
    kam(rechts, -0.3, 0.78 + 0.02 * Math.sin(ts * 8), 0.08);
    kam(links, 0.3, 0.7, 0.08, 0);
  } else if (tut === 'erschrickt') {
    for (const h of [rechts, links]) greiftZu(h, k, h.side * 0.19, 0.76, 0.16, -h.side, 0, 0.2);
  } else if (tut === 'gibtRecht') {
    greiftZu(rechts, k, -0.2, 0.62, 0.24, 0.4, -0.4, 0.4);
    greiftZu(links, k, 0.24, 0.62, 0.24, -0.4, -0.4, 0.4);
  } else if (tut === 'gesteht') {
    greiftZu(rechts, k, 0.02, 0.5, 0.23, 0, 0, -1);
    greiftZu(links, k * redet, 0.3, 0.56 + 0.03 * Math.sin(w), 0.16, 0, 1, 0.3);
  } else if (tut === 'hatSchon') greiftZu(rechts, k, -0.06, 0.62, 0.23, 0.2, 0.6, -0.8);
  else if (tut === 'fragtFrau' || tut === 'liebtKekse') greiftZu(rechts, k, -0.36, 0.44, 0.14, 0, 0.9, 0.4);
  else if (tut === 'lobtHund') {
    for (const h of [rechts, links]) greiftZu(h, k, h.side * 0.16, 0.5 + 0.03 * Math.sin(w), 0.26, -h.side, 0, 0.3);
  } else if (tut === 'gibtHund' || tut === 'frisst') {
    if (ort.sachen.knochen.visible) an(rechts, ort.sachen.knochen.position.toArray(), k, [0.4, 0.4, 0.6], [-0.04, -0.03, -0.03]);
    else kam(rechts, -0.24, 0.56, 0.2, 1);
    if (tut === 'gibtHund') kam(links, 0.27, 0.5 + 0.03 * Math.sin(w), 0.12, k * redet * (1 - smoothstep(1.5, 1.9, ts)));
  } else if (tut === 'traegtKarton') {
    const g = 1 - smoothstep(2.3, 2.6, ts);
    for (const h of [rechts, links]) greiftZu(h, g, h.side * 0.24, 0.93, 0.02, 0, 1, 0);
  } else if (tut === 'platt') {
    const [, luft, drauf] = tritt(ts);
    for (const h of [rechts, links]) greiftZu(h, drauf * (0.35 + 0.65 * luft) * (1 - smoothstep(3.4, 3.8, ts)), h.side * 0.34, 0.6 + 0.12 * luft, 0.06, 0, 0, 1);
    // fertig: die Hände in die Seiten
    for (const h of [rechts, links]) greiftZu(h, smoothstep(3.5, 3.9, ts), h.side * 0.2, 0.34, 0.13, -h.side, 0, 0);
  } else if (tut === 'liebtTonne') {
    // so breit!
    for (const h of [rechts, links]) greiftZu(h, k, h.side * (0.33 - 0.05 * Math.sin(ts * 5) ** 2), 0.62, 0.12, -h.side, 0, 0.3);
  } else if (tut === 'spendet') {
    const traegt = smoothstep(0.1, 0.4, ts) * (1 - smoothstep(FLIEGT[0], FLIEGT[0] + 0.2, ts));
    for (const h of [rechts, links]) greiftZu(h, traegt, h.side * 0.24, lerp(0.5, 0.94, smoothstep(0.25, 0.75, ts)), 0.1, 0, 1, 0);
    // danach klopft er sich die Hände ab
    const klopft = smoothstep(2.1, 2.4, ts);
    for (const h of [rechts, links]) greiftZu(h, klopft, h.side * (0.03 + 0.05 * Math.sin(ts * 14) ** 2), 0.5 + h.side * 0.03 * Math.sin(ts * 14), 0.27, -h.side, 0, 0);
  } else if (tut === 'nimmtLetzten') {
    if (ts < 0.8) an(rechts, [KISTE_ORT[0], KISTE_ORT[1] + 0.2, KISTE_ORT[2]], smoothstep(0.2, 0.6, ts), [0, -1, 0.2], [0.1, 0, -0.04]);
    else for (const h of [rechts, links]) an(h, ort.sachen.keks.position.toArray(), h.side < 0 ? 1 : smoothstep(1.2, 1.6, ts), [-h.side, 0.3, 0], [h.side * 0.1, 0.02, -0.01]);
  } else if (tut === 'liestSelbst') {
    const d = lerp(0.09, NEBEN + 0.045, smoothstep(KNACKT, KNACKT + 0.5, ts));
    for (const h of [rechts, links]) greiftZu(h, 1, h.side * d, 0.49, 0.28, -h.side, 0.2, 0);
  } else if (tut === 'geht') {
    const a = Math.sin(ts * 8.2);
    greift(rechts, -0.27, 0.32, 0.12 + 0.1 * a, 1, 0, 0);
    greift(links, 0.27, 0.32, 0.12 - 0.1 * a, -1, 0, 0);
    kam(rechts, -0.29, 0.68 + 0.03 * Math.sin(ts * 10), 0.08, smoothstep(0.6, 0.9, ts) * (1 - smoothstep(2.0, 2.3, ts)));
  }
  const reach = Object.assign(rechts, { k: 1 });
  const reach2 = Object.assign(links, { k: 1 });

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst zu dem, der dran ist
  let ziel = L && !s?.zu ? augen(L) : kamera;
  if (tut === 'wahl') ziel = Math.sin(t * 1.1) > 0.1 ? kamera : E.wo === 'theke' && Math.sin(t * 0.7) > -0.4 ? ort.sachen.brett.position.toArray() : L ? augen(L) : kamera;
  else if (tut === 'sucht') ziel = ts < 1.2 ? ort.sachen.brett.position.toArray() : kamera;
  else if (tut === 'liest') ziel = ts > 0.8 && Math.sin(ts * 1.4) > 0.6 ? kamera : augen(L);
  else if (tut === 'liestVor') ziel = Math.sin(ts * 1.5) > 0 || ts < 1 ? ausgestreckt(L, 9) : augen(L);
  else if (tut === 'foto') ziel = TELEFON;
  else if (tut === 'liestSelbst') ziel = ts < 1.6 ? vonAdam(0, 0.5, 0.6) : kamera;
  else if (tut === 'nimmtLetzten') ziel = ts > 0.2 && ts < 1.3 ? [KISTE_ORT[0], KISTE_ORT[1] + 0.1, KISTE_ORT[2]] : kamera;
  else if (tut === 'lobtHund' || tut === 'gibtHund' || tut === 'frisst') ziel = Math.sin(ts * 1.1) > -0.5 ? hundKopf() : kamera;
  else if (tut === 'platt') ziel = ts > 0.7 && ts < 1.4 ? KARTON_ORT : kamera;
  else if (tut === 'liebtTonne') ziel = ts < 1.4 ? [TONNE.x, TONNE.h, TONNE.z + 0.2] : kamera;
  else if (tut === 'spendet') ziel = ts > 0.6 && ts < 2.0 ? [TONNE.x, TONNE.h, TONNE.z] : kamera;
  else if (tut === 'geht') ziel = ts > 0.5 && ts < 2.2 ? kamera : vonAdam(0, 0.7, 2);
  const p = inAdam(ziel);
  adam.lookAt([p.x, p.y, p.z], 0.3);
  adam.animate(t, { reach, reach2, talk: redet > 0 ? 1 : 0 });
}

// --- Die Gäste -------------------------------------------------------------------------------------------------------------------------------
/** Kopf und Augen gehen zu einem Punkt der Szene (im Anteil w). */
function schaut(h, L, ziel, w = 1) {
  const [x, y, z] = augen(L);
  const [dx, dy, dz] = [ziel[0] - x, ziel[1] - y, ziel[2] - z];
  let a = Math.atan2(dx, dz) - L.fig.rotation.y;
  a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.95, 0.95);
  h[H.ky] += (a - h[H.ky]) * w;
  h[H.kx] += (clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.25, 0.45) - h[H.kx]) * w;
}
const adamKopf = () => vonAdam(0, 0.76, 0);

function gaeste(R, tut, ts) {
  const { leute } = E.ort;
  const kamera = kameraOrt(R);
  for (const [name, L] of Object.entries(leute)) {
    if (!L.da) continue;
    const dran = name === E.dran;
    const redet = redetGerade(R, name);
    if (dran) L.wo([DRAN[0], DRAN[1], ['liest', 'foto'].includes(tut) ? (tut === 'foto' ? -0.28 : -0.22) : tut === 'liestVor' || tut === 'haeltWeg' ? -0.95 : DRAN[2]]);
    L.spiele((h, t) => (dran ? gast(h, t, L, name, tut, ts, redet, kamera) : wartend(h, t, L, tut, ts)));
  }
  hund(tut, ts);
}

/** Wer wartet, schaut zu und lacht mit. */
function wartend(h, t, L, tut, ts) {
  schaut(h, L, adamKopf(), 0.85);
  if (tut === 'begruesst') HA.winken(h, t, -1, smoothstep(0.4, 0.8, ts) * (1 - smoothstep(2.6, 3, ts)), 3);
  if (tut === 'liest' && ts > 1.6) h[H.kx] += 0.08 * Math.sin(ts * 9);
}

/** … und wer dran ist, spielt mit. */
function gast(h, t, L, name, tut, ts, redet, kamera) {
  const k = smoothstep(0.05, 0.4, ts);
  schaut(h, L, adamKopf());
  const an = (seite, p, w) => reicht(h, L, seite, p, w);
  const frau = name === 'keksfrau';
  // (mit Hund ist die linke Hand an der Leine: Zum Lesen nimmt sie die Leine übers Handgelenk)
  if (tut === 'liest' || tut === 'haeltWeg' || tut === 'liestVor') {
    const p = tut === 'liest' ? brust(L) : ausgestreckt(L, tut === 'haeltWeg' ? ts : 9);
    const ry = tut === 'liestVor' ? -0.05 : L.fig.rotation.y;
    const d = lerp(0.09, NEBEN + 0.05, tut === 'liestVor' ? 1 : smoothstep(KNACKT, KNACKT + 0.5, ts));
    for (const seite of [1, -1]) an(seite, [p[0] + seite * d * Math.cos(ry), p[1] - 0.02, p[2] - seite * d * Math.sin(ry)], 1);
    // erst auf den Zettel, dann zu den Zuschauern
    if (tut === 'liest') schaut(h, L, ts > KNACKT + 1.6 && Math.sin(ts * 1.7) > -0.2 ? kamera : [p[0], p[1] - 0.05, p[2]]);
    else {
      schaut(h, L, p);
      h[H.kx] -= 0.2;
      h[H.rx] -= 0.06;
    }
    return;
  }
  // was er noch in den Händen hat
  if (E.wovon && !['fragtHerr', 'ohneBrille', 'fragtBild', 'foto'].includes(tut)) {
    an(1, vonGast(L, [TIEF.zettel[0] + 0.2, TIEF.zettel[1] - 0.02, TIEF.zettel[2] - 0.02]), frau ? 0 : 1);
    const [x, y, z] = mitte(TIEF.haelfte, mund(L), isst(tut, ts));
    an(-1, vonGast(L, [x - 0.04, y - 0.02, z - 0.02]), 1);
  }
  h[H.kx] += 0.05 * redet * Math.sin(t * 5.2);
  if (tut === 'nett' || tut === 'passtDir') {
    // er nickt und hüpft einmal
    h[H.py] += 0.05 * Math.sin(clamp((ts - 0.5) / 0.35, 0, 1) * Math.PI);
    h[H.kx] += 0.1 * Math.sin(ts * 7) ** 2 * smoothstep(1.0, 1.3, ts);
  } else if (tut === 'andereMuetze') {
    // dunkelblau? Er fasst sich an die Mütze
    an(-1, vonGast(L, [-0.15, L.K.yN + L.K.kopfY + 0.1, 0.1]), k);
    h[H.kz] += 0.08 * k;
  } else if (tut === 'niete') {
    // so ein Pech: Er schüttelt den Kopf
    h[H.ky] += 0.13 * Math.sin(ts * 6) * k;
    h[H.kz] += 0.05 * k;
  } else if (tut === 'dasWars' || tut === 'siehste') h[H.kx] += 0.12 * Math.sin(ts * 6) ** 2 * k;
  else if (tut === 'prueftAkku') {
    // er schaut aufs Telefon und dann verblüfft zu Mini Adam
    const p = vonGast(L, akkuTelefon(L, ts));
    an(-1, [p[0], p[1] - 0.05, p[2]], smoothstep(0.05, 0.3, ts));
    schaut(h, L, p, smoothstep(0.5, 0.8, ts) * (1 - smoothstep(2.0, 2.3, ts)));
    h[H.kx] -= 0.12 * smoothstep(2.0, 2.3, ts);
  }
  if (tut === 'fragtBild') an(-1, vonGast(L, [HOCH_TELEFON[0] - 0.02, HOCH_TELEFON[1] - 0.05, HOCH_TELEFON[2] - 0.02]), k);
  else if (tut === 'freutSich') {
    h[H.py] -= 0.03 * Math.sin(ts * 9) ** 2;
    HA.klatschen(h, t, k, 2);
  } else if (tut === 'foto') {
    an(-1, [TELEFON[0] + 0.02, TELEFON[1] - 0.04, TELEFON[2] - 0.03], 1);
    HA.hand(h, 1, 0.3, 0.18, 0.45, 0.8, -0.7, -0.1, k);
    schaut(h, L, TELEFON);
    h[H.kz] += 0.1;
  } else if (tut === 'erschrickt' && !frau) h[H.kx] -= 0.1;
  else if (tut === 'ueberlegt') {
    // Hand ans Kinn
    an(-1, vonGast(L, [-0.05, L.K.yN + L.K.kopfY - 0.14, 0.2]), k);
    schaut(h, L, [0.6, 2.0, 1.2], 1 - smoothstep(1.2, 1.6, ts));
    h[H.ky] += 0.16 * Math.sin(ts * 7) * smoothstep(1.1, 1.4, ts);
  } else if (tut === 'hatSchon') {
    HA.hand(h, -1, 0.12 + 0.12 * Math.sin(ts * 8), -0.1, 0.6, 0.8, -0.7, -0.1, k);
    h[H.ky] += 0.14 * Math.sin(ts * 7);
  } else if (tut === 'ohneBrille') {
    // er tastet nach der Brille, die nicht da ist
    an(-1, vonGast(L, [-0.13, L.K.yN + L.K.kopfY + 0.02, 0.17]), k);
    HA.hand(h, 1, 0.24, -0.4, 0.5, 0.8, -0.7, -0.2, k * redet);
  } else if (GIBT.has(tut)) {
    const { p, hat } = uebergabe(L, ts);
    // (am Schild vorbei)
    const neben = tut === 'gibtName' ? 0.07 : 0;
    an(-1, [p[0] + 0.03 + neben, p[1] - 0.06 + 1.5 * neben, p[2] + 0.02], smoothstep(0.8, 1.25, ts));
    an(1, [p[0] + 0.09, p[1] - 0.05, p[2] + 0.01], smoothstep(1.7, 2.1, ts));
    if (ts > 1.2) schaut(h, L, p, hat * (1 - smoothstep(2.4, 2.8, ts)));
  } else if (tut === 'gibtRecht') {
    h[H.kx] += 0.14 * Math.sin(ts * 7) ** 2;
    h[H.rz] += 0.02 * Math.sin(ts * 7);
  } else if (tut === 'liebtKekse' && !E.wovon) an(-1, vonGast(L, [-0.02, L.K.yS - 0.1, 0.17]), k);
  else if (tut === 'erzaehlt') HA.reden(h, t, k, 4, false);
  else if (tut === 'lobtHund' || tut === 'gibtHund' || tut === 'frisst') schaut(h, L, hundKopf());
  else if (redet > 0 && !E.wovon) HA.hand(h, -1, 0.2, -0.3 + 0.08 * Math.sin(t * 5.2), 0.55, 0.8, -0.7, -0.2, redet);
}

// --- Der Hund ----------------------------------------------------------------------------------------------------------------------------
/** Ungefähr dort hat er seinen Kopf. */
const hundKopf = () => vonGast(E.ort.leute.keksfrau, [DOG_AT[0], 0.36, DOG_AT[2] + 0.1]);
/** Er sitzt vor ihr, dreht sich zu Mini Adam und frisst ihm aus der Hand. */
function hund(tut, ts) {
  const { fig } = E.ort.leute.keksfrau;
  const neugierig = tut === 'lobtHund' || tut === 'wahl';
  const zuAdam = ['lobtHund', 'gibtHund', 'frisst'].includes(tut);
  fig.userData.hund = (B, K) => {
    const t = m.worldT;
    const steht = tut === 'frisst' ? 1 : tut === 'gibtHund' ? smoothstep(0, 0.4, ts) : 0;
    // (von ihr aus: Mini Adam steht rechts vor ihm)
    const a = E.adam.root.position;
    const h = hundKopf();
    const hin = Math.atan2(a.x - h[0], a.z - h[2]) - fig.rotation.y;
    const yaw = zuAdam ? 0.62 * Math.atan2(Math.sin(hin), Math.cos(hin)) : 0.35;
    HA.hundGelenke(B, K.look.hund, DOG_AT[0], 0, DOG_AT[2], yaw, { sitz: 1 - steht, t, seed: 7, wedeln: zuAdam || tut === 'liebtKekse' ? 1 : 0.4 });
    // Der Kopf: zu Mini Adam, sonst neugierig zu dem, was es gibt
    const o = GELENK.hundKopf * 12;
    const kaut = tut === 'frisst' && ts > SCHNAPPT ? Math.sin((ts - SCHNAPPT) * 15) * (1 - smoothstep(2.4, 2.9, ts - SCHNAPPT)) : 0;
    const vor = tut === 'frisst' ? smoothstep(SCHNAPPT - 0.3, SCHNAPPT, ts) * (1 - smoothstep(SCHNAPPT + 0.15, SCHNAPPT + 0.5, ts)) : 0;
    // (schief, mal nach links, mal nach rechts, und danach wieder gerade)
    if (neugierig) E.schief = 0.28 * smoothstep(0.4, 0.7, ts) * clamp(6 * Math.sin(t * 0.9), -1, 1);
    const schief = neugierig ? E.schief : tut === 'gibtHund' ? E.schief * (1 - smoothstep(0, 0.3, ts)) : 0;
    dreh(B, o, zuAdam ? -0.1 + 0.3 * vor + 0.1 * kaut : -0.12, yaw + (zuAdam ? 0.4 * yaw : -0.5), schief);
    if (vor > 0) {
      B[o + 9] += 0.05 * vor * Math.sin(yaw);
      B[o + 11] += 0.05 * vor * Math.cos(yaw);
    }
    HA.leine(K, B);
    const punkt = (i) => B[o + i + 1] * 0.125 + B[o + i + 2] * 0.24 + B[o + 9 + i / 3];
    E.maul = vonGast(E.ort.leute.keksfrau, [punkt(0), punkt(3), punkt(6)]);
  };
}

// --- Bild -----------------------------------------------------------------------------------------------------------------------------
const bild = (R) => (R.phase === 'aus' ? 'totale' : R.phase === 'wahl' ? (E.dran === 'keksfrau' ? 'wartetFrau' : 'wartet') : R.schritt?.bild);
const kameraOrt = (R) => {
  const s = bild(R) ?? 'totale';
  return s === 'totale' ? [0.2, 1.4, 3.6] : KEKSE_SHOTS[s].pos;
};

function zeichne(R, { probe }) {
  // (solange er aussteigt, warten schon die auf ihn, mit denen der Besuch beginnt)
  const [erster] = R.schritte;
  if (!E.akt) stelleLeute(erster.akt);
  const tut = R.phase === 'aus' ? erster.tut : tutJetzt(R) ?? erster.tut;
  const ts = R.phase === 'aus' ? 0 : seitJetzt(R);
  stelleAdam(R, tut, ts);
  gaeste(R, tut, ts);
  sachen(R, tut, ts);
  adamTut(R, tut, ts);
  zeigtHer(tut, ts);
  if (E.mitName) namensschild(ts);
  if (probe) E.ort.probe();
}

/** Was außer den Leuten weich hinübergeht (hinueber.js). */
const dinge = ({ sachen: D, leute: { gast1, gast2 } }) => [D.keks, D.schlinge, gast1.schild, gast2.schild, D.brett];

/** Diese Szene für erlebnis.js. */
export const KEKSE_SZENE = { name: 'Die Glückskekse: Besuch', shots: KEKSE_SHOTS, licht: LICHT, bauen, beginnt, endet, schritt, bild, zeichne, dinge, frei: [0.2, 2.8, 5.0] };

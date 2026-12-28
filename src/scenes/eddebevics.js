// Der Besuch bei Ed Debevic’s in Chicago (game/eddebevics.js, Sätze und Einstellungen: data-eddebevics.js). Mini Adam sitzt auf
// einer Sitzerhöhung am ersten Tisch, gleich am Fenster zur Parklücke: Hinter ihm sieht man seinen Tesla stehen. Die Kellnerin
// kommt an den Tisch, schimpft, setzt ihm den Papierhut auf, bringt Burger, Nachtisch und die zerknüllte Rechnung, und beim
// lauten Lied tanzt das ganze Lokal. Lokal und Personal gehören zum Ort (world/xxl/eddebevics.js), alles andere bringt die
// Szene mit (models/eddebevics.js).
//
// scenes/marktkauf.js ruft hier an (mkBegin, mkPlace, mkStop), wenn hinter der Lücke das Lokal steht. Welcher Schritt gerade
// läuft, sagt run.schritt: bild wählt die Einstellung (ED_SHOTS), tut, was die beiden dabei tun (TUT).
//
// Redet er mit den Zuschauern (zu: 'chat'), schaut er in die Kamera, sonst sieht er die Kellnerin an.
import * as THREE from 'three';
import { ED } from '../world/kit/eddebevics.js';
import * as HA from '../world/kit/haltung.js';
import { genervt, tanzen } from '../world/xxl/eddebevics.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { ED_DINGE, buildEdDing, buildPapierhut, hell } from '../models/eddebevics.js';
import { kartenzahlung } from '../models/kartenzahlung.js';
import { ED_TAKT } from '../game/eddebevics.js';
import { curvePoint } from '../curve.js';
import { clamp, smoothstep } from '../util.js';
import { m } from './context.js';
import { aussteigen, playerCam } from './aussteigen.js';
import { engesFeld, insFreie, insMittelfeld } from './freiblick.js';

const { H } = HA;
const mix = THREE.MathUtils.lerp;
/** Hochkant sieht man die beiden vom Nachbartisch aus: Von dort stehen sie dicht nebeneinander. */
const NACHBAR = { pos: [-3.3, 1.78, 2.66], look: [-5.85, 1.12, 1.84], quer: 38 };

/** Mini Adams Platz: Füße seines Körpers auf der Sitzerhöhung, er schaut nach +x über den Tisch. Die Hände liegen auf der Tischkante. */
const SITZ = [ED.tische[0] - 0.6, ED.boden + 0.42, 2.42];
const TISCH = ED.boden + ED.tisch.h;
/** Wo die Kellnerin steht: [x, z, Blick]. An der Theke, dann an seinem Tisch. */
const STEHT = { fern: [-1.5, 0.75, -1.4], tisch: [-5.32, 1.38, -0.5] };
/** Wohin sie Dinge stellt (x, z auf dem Tisch), und wie sie gedreht sind. */
const PLATZ = {
  karte: [-5.47, 2.02, 1.35], eistee: [-5.83, 2.72, 0], korb: [-5.68, 2.32, 1.57], besteck: [-5.86, 2.04, 1.57],
  sundae: [-5.62, 2.3, 0.6], brownie: [-5.65, 2.3, 1.4], bon: [-5.68, 2.38, 1.25], leser: [-5.76, 2.1, -1.45],
};

/**
 * Einstellungen im Rahmen des Lokals (Ursprung: Mitte der Grundfläche, +z zur Front, −x zur Parklücke): pos, look, fov (Grad
 * hoch), quer (so viele Grad mindestens breit, fürs Hochformat), felder (stattdessen, wo zwei zu sehen sind: so breit ist es
 * zwischen den Feldern am Rand), hin: dorthin gleitet die Kamera, solange die Einstellung steht, blick: und so weit ihr Ziel. hoch: Im Hochformat
 * steht sie woanders, sonst passen die beiden nicht nebeneinander ins Bild.
 */
export const ED_SHOTS = {
  aussen: { pos: [-1.2, 2.0, 11.2], look: [-2.7, 2.75, 1.5], fov: 50, quer: 44, hin: [-3.0, -0.3, -4.9], blick: [-2.2, -1.2, 0.6], dauer: 4.6 },
  kommt: { pos: [-6.98, 1.62, 1.72], look: [-3.4, 1.28, 1.35], fov: 50, quer: 44, hin: [0.12, -0.03, 0] },
  kellnerin: { pos: [-5.66, 1.4, 3.05], look: [-5.36, 1.42, 1.14], fov: 40, quer: 34, hin: [0.03, 0.01, -0.12] },
  // (ein Wort, trocken: ganz nah)
  trocken: { pos: [-5.62, 1.45, 2.5], look: [-5.35, 1.47, 1.14], fov: 34, quer: 30, hin: [0.03, 0, -0.16], dauer: 1.6 },
  adam: { pos: [-4.96, 1.4, 2.32], look: [-6.24, 1.2, 2.44], fov: 38, quer: 34, hin: [-0.1, -0.01, 0] },
  zwei: { pos: [-4.36, 1.52, 3.04], look: [-5.9, 1.2, 1.78], fov: 46, felder: 51, hin: [-0.08, 0, -0.04], hoch: NACHBAR },
  hut: { pos: [-5.0, 1.62, 2.72], look: [-6.05, 1.34, 2.2], fov: 42, quer: 38, hin: [-0.08, -0.02, 0] },
  tisch: { pos: [-4.42, 1.64, 3.06], look: [-5.85, 1.1, 1.84], fov: 49, felder: 51, hin: [-0.12, -0.04, -0.03], hoch: NACHBAR },
  // (den kleinsten Eisbecher der Welt sieht man sonst nicht)
  lupe: { pos: [-5.2, 1.22, 2.66], look: [-5.62, 0.9, 2.31], fov: 30, quer: 30, hin: [-0.09, -0.05, -0.08], dauer: 1.8 },
  ruft: { pos: [-3.5, 1.56, 0.3], look: [-5.5, 1.36, 1.42], fov: 42, quer: 36, hin: [-0.14, 0, 0.06] },
  party: { pos: [-0.9, 1.5, 1.2], look: [3.7, 1.85, -1.75], fov: 54, quer: 46, hin: [0.9, 0.08, 0.1], dauer: 3 },
  party2: { pos: [-4.0, 1.78, 3.02], look: [-5.85, 1.22, 1.8], fov: 50, felder: 51, hin: [-0.3, -0.06, 0], dauer: 3, hoch: { ...NACHBAR, hin: [-0.2, 0, 0] } },
  klaut: { pos: [-4.42, 1.54, 3.04], look: [-5.86, 1.2, 1.84], fov: 46, felder: 51, hin: [-0.1, 0, -0.04], hoch: NACHBAR },
  usa: { pos: [-5.52, 1.14, 3.0], look: [-5.28, 1.56, 1.14], fov: 48, quer: 38, hin: [0.02, 0.02, -0.14] },
  rechnung: { pos: [-5.06, 1.36, 2.38], look: [-6.2, 1.2, 2.43], fov: 43, quer: 36, hin: [-0.1, -0.02, 0] },
  // (links steht das Info-Feld, rechts die Rechnung: Dazwischen müssen beide Platz haben)
  wartet: { pos: [-4.3, 1.58, 3.05], look: [-5.96, 1.18, 1.86], fov: 50, quer: 54, hin: [-0.06, 0, 0], hoch: NACHBAR },
  kasse: { pos: [-4.95, 1.52, 2.86], look: [-5.98, 1.02, 2.28], fov: 42, quer: 38, hin: [-0.06, -0.02, 0] },
};
/** Die Leuchte des Wagens kommt mit ins Lokal und hängt über dem Tisch: So hell bei Tag und bei Nacht, von und zu. */
export const ED_LICHT = { tag: 3.8, nacht: 3.8, von: [-5.35, 2.05, 2.75], zu: [-6.15, 1.1, 2.4] };
/** Bei der Party (Sekunden): So lange geht das Licht an, und dann kommt der zweite Blick. */
const PARTY = { an: 0.35, schnitt: 2.7 };
/** Wann die Kamera an den kleinsten Eisbecher heranspringt (Sekunden). */
const LUPE = 1.35;

// on und run stehen in mkRun (scenes/marktkauf.js), hier, was nur dieser Besuch braucht: ed – das Lokal, rahmen (hängt an ihm):
// Mini Adam, Tisch und Hut, schritt – der zuletzt begonnene, da – seit wann sie welches Ding bringt, weg – seit wann der Korb und
// leer – seit wann alles abgeräumt ist, rief – sie ruft gerade zur Theke, geht – ihr Weg { von, nach, ab, dauer }, hutAb – seit wann er den Hut bekommt, bunt 0 … 1
const E = { ed: null, rahmen: null, adam: null, hut: null, ding: {}, karte: null, leser: null, licht: null, schritt: null, da: {}, weg: null, leer: null, rief: false, geht: null, hutAb: null, bunt: 0, warm: false, shot: '', shotT: 0 };
const L = new THREE.Vector3();
const hand = (side) => ({ side, pos: new THREE.Vector3(), k: 1, palm: new THREE.Vector3() });
const links = hand(-1); // zum Fenster
const rechts = hand(1); // zum Gang, wo die Kellnerin steht

/** Ein Punkt des Lokals in Mini Adams Körper. */
const inAdam = ([x, y, z]) => [SITZ[2] - z, y - SITZ[1], x - SITZ[0]];
/** Seit wie vielen Sekunden läuft der Schritt? */
const lauf = (R) => m.game.t - R.seit;

function bauen() {
  E.adam = buildMiniAdam({ curved: true, seed: 23 });
  E.adam.setPose('drive');
  // (seine Beine liegen unter dem Tisch)
  E.adam.root.position.set(...SITZ);
  E.adam.root.rotation.y = Math.PI / 2;
  E.rahmen = new THREE.Group();
  E.rahmen.name = 'Besuch bei Ed Debevic’s';
  E.rahmen.add(E.adam.root);
  for (const name of ED_DINGE) {
    const d = (E.ding[name] = buildEdDing(name));
    d.visible = false;
    E.rahmen.add(d);
  }
  Object.assign(E, kartenzahlung(E.adam.armR.userData.skin.material));
  E.adam.armR.userData.hand.add(E.karte);
  E.rahmen.add(E.leser);
  const { sitz } = E.ding;
  sitz.position.set(SITZ[0] - 0.09, ED.boden + ED.bank.sitz, SITZ[2]);
  sitz.rotation.y = Math.PI / 2;
}

/** Der Wagen parkt gleich ein: Mini Adam und sein Tisch kommen ins Lokal ed. */
export function edBegin(r, ed) {
  if (!E.rahmen) bauen();
  E.hut?.removeFromParent();
  E.hut = buildPapierhut(ed.blatt.map, ed.feld('hut'));
  Object.assign(E, { ed, schritt: null, da: {}, weg: null, leer: null, rief: false, geht: null, hutAb: null, bunt: 0, warm: false, shot: '', shotT: 0 });
  E.rahmen.visible = false;
  E.rahmen.add(E.hut);
  ed.group.add(E.rahmen);
  for (const o of [m.tesla.cabinLight, m.tesla.cabinLight.target]) o.userData.woanders = new THREE.Vector3();
  stelle('fern');
  ed.leute.kellnerin.spiele(kellnerin);
}

export function edStop() {
  const { ed } = E;
  if (!ed) return;
  ed.bunt(0);
  Object.assign(ed.leute.kellnerin, { miene: 'boese', redet: 0 });
  for (const w of Object.values(ed.leute)) w.spiele(null);
  E.karte.visible = false;
  E.rahmen.removeFromParent();
  E.ed = null;
}

// --- Die Kellnerin ---------------------------------------------------------------------------------------------------
/** Sie steht sofort bei ort (STEHT). */
function stelle(ort) {
  const [x, z, ry] = STEHT[ort];
  E.geht = { von: [x, z, ry], nach: [x, z, ry], ab: -99, dauer: 0.01, weit: 0 };
}
/** Sie geht zu ort. */
function gehe(ort, tempo = 2.1) {
  const g = E.geht;
  const nach = STEHT[ort];
  const weit = Math.hypot(nach[0] - g.nach[0], nach[1] - g.nach[1]);
  E.geht = { von: g.nach, nach, ab: m.game.t, dauer: Math.max(0.3, weit / tempo), weit };
}

/** Ihr Kopf dreht sich zum Punkt p des Lokals, w: wie weit (0 … 1). */
function schautSie(h, [x, y, z], w = 1) {
  const { position: p, rotation } = E.ed.leute.kellnerin.group;
  const quer = Math.atan2(x - p.x, z - p.z) - rotation.y;
  const hoch = Math.atan2(p.y + 1.52 - y, Math.hypot(x - p.x, z - p.z));
  h[H.ky] += (clamp(Math.atan2(Math.sin(quer), Math.cos(quer)), -1, 1) - h[H.ky]) * w;
  h[H.kx] += (clamp(hoch, -0.3, 0.45) - h[H.kx]) * w;
}
const KOPF = [SITZ[0], SITZ[1] + 0.72, SITZ[2]];

/** Ihre Haltung in diesem Bild: gehen, dann stehen, wie es der Schritt will. */
function kellnerin(h, t) {
  const sie = E.ed.leute.kellnerin;
  const { run: R } = m.game.markt;
  const g = E.geht;
  const u = clamp((m.game.t - g.ab) / g.dauer, 0, 1);
  const [x, z] = [mix(g.von[0], g.nach[0], u), mix(g.von[1], g.nach[1], u)];
  const lang = g.weit > 0.05;
  const blick = lang ? Math.atan2(g.nach[0] - g.von[0], g.nach[1] - g.von[1]) : g.nach[2];
  // (am Ziel dreht sie sich auf den letzten Schritten zum Tisch)
  const dreh = lang ? mix(blick, g.nach[2], smoothstep(0.72, 1, u)) : g.nach[2];
  const s = R.schritt;
  const tut = R.phase === 'zahlt' || R.phase === 'wahl' ? R.phase : s?.tut;
  const ts = R.phase === 'wahl' || R.phase === 'zahlt' ? m.game.t - R.phaseT : lauf(R);
  const ruft = tut === 'ruft' ? smoothstep(0, 0.35, ts) : tut === 'party' || (tut === 'schuettelt' && E.rief) ? 1 : 0;
  E.rief = tut === 'ruft' || (tut === 'schuettelt' && E.rief);
  sie.stelle(x, 0, z, dreh + ruft * (tut === 'party' ? 0.9 : 2.75));
  if (u < 1 && lang) {
    HA.gehen(h, (g.weit * u) / HA.DOPPELSCHRITT, { arme: 0.8, K: sie.K });
    schautSie(h, KOPF, 0.6);
    return;
  }
  const S = R.satz;
  const spricht = S?.wer === 'kellnerin' && S.von !== null && m.game.t < S.von + S.dur ? 1 : 0;
  // Ihr Gesicht: finster, außer beim Tanzen, bei einem Kompliment und nach zu viel Trinkgeld. Der Mund geht mit dem Satz
  sie.miene = tut === 'party' || tut === 'usa' || (tut === 'geschmeichelt' && ts > 0.2) || (tut === 'laechelt' && ts > 1.6) ? 'lacht' : 'boese';
  const laut = Math.sin(t * 23) + Math.sin(t * 13.7);
  sie.redet = !spricht || sie.miene === 'lacht' && tut !== 'usa' && tut !== 'geschmeichelt' ? 0 : laut > (tut === 'ruft' || tut === 'usa' ? -0.6 : 0.9) ? 2 : laut > -0.7 ? 1 : 0;
  if (tut === 'party') {
    tanzen(h, t, smoothstep(0, 0.4, ts), 2.73, 2);
    return;
  }
  genervt(h, t, 1);
  h[H.ky] = 0;
  schautSie(h, ruft ? [1, 1.6, -2] : KOPF, 1);
  // (ein wenig nicken und den Kopf schief legen, wenn sie redet)
  h[H.kz] += 0.1 * spricht * Math.sin(t * 3.1);
  h[H.kx] += 0.05 * spricht * Math.sin(t * 7.3);
  if (ruft && tut === 'ruft') {
    // die Hand am Mund, die andere hoch
    HA.hand(h, -1, 0.02, 0.18, 0.55, 1, -0.4, -0.2, ruft);
    HA.hand(h, 1, 0.42 + 0.06 * Math.sin(t * 9), 0.8, 0.2, 1, -0.5, 0, ruft);
    return;
  }
  SIE_TUT[tut]?.(h, t, ts, spricht);
  if (!SIE_TUT[tut] && spricht) HA.reden(h, t, 0.8, 5, false);
}
/** Sie reicht mit der rechten Hand über den Tisch (0 … 1). */
const reicht = (h, k) => {
  HA.hand(h, -1, 0.02, -0.42, 0.9, 0.8, -0.5, -0.3, k);
  h[H.rx] += 0.42 * k;
  h[H.kx] -= 0.2 * k;
  // (mit einem halben Schritt an den Tisch)
  h[H.pz] += 0.12 * k;
};
const bringt = (h, t, ts) => reicht(h, smoothstep(0, 0.4, ts) * (1 - smoothstep(1.15, 1.6, ts)));
const SIE_TUT = {
  hutzeigen: (h, t, ts) => HA.hand(h, -1, 0.02, -0.1, 0.66, 0.8, -0.6, -0.3, smoothstep(0, 0.4, ts)),
  freut: (h) => HA.hand(h, -1, 0.02, -0.1, 0.66, 0.8, -0.6, -0.3, 1),
  hut: (h, t, ts) => {
    // sie beugt sich hinüber und setzt ihn auf
    const k = smoothstep(0, 0.5, ts) * (1 - smoothstep(0.95, 1.4, ts));
    HA.hand(h, -1, 0.02, -0.1, 0.66, 0.8, -0.6, -0.3, 1 - smoothstep(0.95, 1.4, ts));
    HA.hand(h, -1, 0.3, 0.02, 0.92, 0.8, -0.5, -0.3, k);
    h[H.rx] += 0.3 * k;
  },
  burger: bringt, besteck: bringt, sundae: bringt, brownie: bringt, rechnung: bringt,
  // ganz nah und von oben herab
  nah: (h, t, ts) => {
    const k = smoothstep(0, 0.3, ts);
    h[H.rx] += 0.2 * k;
    HA.hand(h, -1, 0.28, -0.52, 0.2, 1, 0.1, -0.5, k);
  },
  geschmeichelt: (h, t, ts) => {
    const k = smoothstep(0, 0.35, ts);
    HA.hand(h, 1, -0.2, -0.2, 0.42, 0.9, -0.7, -0.2, k);
    HA.hand(h, -1, -0.2, -0.24, 0.42, 0.9, -0.7, -0.2, k);
    h[H.kz] += 0.24 * k;
  },
  laechelt: (h, t, ts) => {
    const k = smoothstep(0.9, 1.5, ts);
    HA.hand(h, 1, -0.12, -0.16, 0.42, 0.9, -0.7, -0.2, k);
    HA.hand(h, -1, -0.12, -0.16, 0.42, 0.9, -0.7, -0.2, k);
    h[H.kz] += 0.2 * k;
  },
  // die offene Hand: Wo bleibt das Geld?
  sauer: (h, t, ts) => HA.hand(h, -1, 0.02, -0.34, 0.74, 0.8, -0.6, -0.4, smoothstep(0, 0.3, ts)),
  wahl: (h, t, ts) => {
    HA.hand(h, -1, 0.02, -0.34 + 0.03 * Math.abs(Math.sin(t * 5)), 0.7, 0.8, -0.6, -0.4, smoothstep(0.6, 1.1, ts));
    // der Fuß wippt
    h[H.fR + 3] = -0.22 * Math.max(0, Math.sin(t * 7));
  },
  usa: (h, t, ts) => HA.jubeln(h, t * 1.15, smoothstep(0, 0.3, ts), 1),
  klaut: (h, t, ts) => {
    // hin zum Korb, dann zum Mund
    const hin = smoothstep(0, 0.45, ts) * (1 - smoothstep(0.7, 1.15, ts));
    const mund = smoothstep(0.7, 1.2, ts);
    reicht(h, hin);
    HA.hand(h, -1, -0.12 + 0.02 * Math.sin(t * 11), 0.24 + 0.05 * Math.abs(Math.sin(t * 5.5)), 0.42, 0.9, -0.7, 0, mund);
  },
};

// --- Dinge auf dem Tisch -----------------------------------------------------------------------------------------------
/** Was sie bei welchem Schritt an den Tisch bringt. */
const BRINGT = { burger: 'korb', besteck: 'besteck', sundae: 'sundae', brownie: 'brownie', rechnung: 'bon' };
/** Was mit dem Schritt s beginnt: Wege, Dinge, Mienen. */
function beginne(s, R) {
  const { t } = m.game;
  const { adam } = E;
  if (s.tut === 'kommt') gehe('tisch');
  const name = BRINGT[s.tut];
  if (name) {
    E.da[name] = t;
    // (der Nachtisch kommt dahin, wo der Korb stand, und die Rechnung auf den leeren Tisch)
    if (name === 'sundae' || name === 'brownie') E.weg = t;
    if (name === 'bon') E.leer = t;
  }
  if (s.tut === 'hutzeigen') E.hutAb = null;
  if (s.tut === 'hut') E.hutAb = t;
  const MIENE = {
    staunt: ['startled', 1.6], freut: ['joy', 2.5], hut: ['joy', 2.6], erzaehlt: ['happy', 3], nickt: ['nod', 1.2], fragt: ['curious', 2], party: ['startled', 1.2],
    brownie: ['startled', 1.2], usa: ['joy', 2.5], zeigt: ['proud', 3], ketchup: ['happy', 2.5], klaut: ['startled', 1.5], laechelt: ['curious', 2], sauer: ['startled', 1.2], schuettelt: ['ouch', 1.4],
  }[s.tut];
  if (MIENE) adam.setMood(...MIENE);
  else if (s.w === 'adam') adam.setMood('happy', 2.4, 0.7);
  R.miene = s;
}

/** Ein Ding kommt aus ihrer Hand auf seinen Platz (ab: seit wann). */
function auftischen(name, ab, wegAb = null) {
  const d = E.ding[name];
  const [x, z, ry] = PLATZ[name];
  const u = m.game.t - ab;
  const k = smoothstep(0.35, 0.95, u);
  const { r } = E.ed.leute.kellnerin;
  const weg = wegAb === null ? 0 : smoothstep(0.1, 0.6, m.game.t - wegAb);
  d.visible = weg < 1;
  if (!d.visible) return;
  d.position.set(mix(r[0], x, k), mix(r[1] + 0.05, TISCH, k) + 0.05 * Math.sin(Math.PI * k), mix(r[2], z, k));
  // (abgeräumt wird zum Gang hin)
  if (weg) d.position.set(x + 0.2 * weg, TISCH + 0.3 * Math.sin((Math.PI / 2) * weg), z - 0.9 * weg);
  d.rotation.set(0, ry, 0);
}

function gedeck(R) {
  const { ding, da } = E;
  ding.sitz.visible = ding.eistee.visible = true;
  ding.eistee.position.set(PLATZ.eistee[0], TISCH, PLATZ.eistee[1]);
  ding.karte.visible = !da.korb || m.game.t - da.korb < 0.3;
  ding.karte.position.set(PLATZ.karte[0], TISCH, PLATZ.karte[1]);
  ding.karte.rotation.y = PLATZ.karte[2];
  for (const n of ['korb', 'besteck', 'sundae', 'brownie', 'bon', 'pommes', 'ketchup']) ding[n].visible = false;
  if (da.korb) auftischen('korb', da.korb, E.weg);
  if (da.besteck) auftischen('besteck', da.besteck, E.leer);
  for (const n of ['sundae', 'brownie']) if (da[n]) auftischen(n, da[n], E.leer);
  if (da.bon) auftischen('bon', da.bon);
  // im Liegen: Der Zettel lehnt schräg am Ketchup, bis er ihn hochhält
  const { bon } = ding;
  bon.scale.setScalar(1);
  if (bon.visible) bon.rotation.set(-1.15, PLATZ.bon[2], 0, 'YXZ');
  const { run } = m.game.markt;
  const tut = run.phase === 'besuch' ? R.schritt?.tut : null;
  if (tut === 'klaut') {
    const { r } = E.ed.leute.kellnerin;
    ding.pommes.visible = lauf(R) > 0.5 && lauf(R) < 2.6;
    ding.pommes.position.set(r[0] - 0.02, r[1] - 0.02, r[2] + 0.02);
    ding.pommes.scale.setScalar(1 - 0.7 * smoothstep(1.2, 2.6, lauf(R)));
  }
}

/** Der Papierhut: erst in ihrer Hand, dann auf Mini Adams Kopf. */
function hut(R) {
  const { hut: h, adam } = E;
  const tut = R.phase === 'besuch' ? R.schritt?.tut : null;
  const vor = tut === 'hutzeigen' || (tut === 'freut' && E.hutAb === null);
  h.visible = vor || E.hutAb !== null;
  if (!h.visible) return;
  const { r } = E.ed.leute.kellnerin;
  const u = E.hutAb === null ? 0 : m.game.t - E.hutAb;
  const k = smoothstep(0.42, 0.85, u);
  if (k < 1) {
    if (h.parent !== E.rahmen) E.rahmen.add(h);
    const auf = [KOPF[0], KOPF[1] + 0.135, KOPF[2]];
    h.position.set(mix(r[0], auf[0], k), mix(r[1] + 0.02, auf[1], k) + 0.12 * Math.sin(Math.PI * k), mix(r[2] + 0.06, auf[2], k));
    h.rotation.set(0, mix(0.25, Math.PI / 2, k), 0.1 * (1 - k));
  } else {
    if (h.parent !== adam.head) adam.head.add(h);
    // (er federt einmal nach und sitzt dann ein wenig schief)
    const f = u - 0.85;
    h.position.set(0, 0.262 + 0.03 * Math.exp(-7 * f) * Math.abs(Math.sin(f * 16)), 0);
    h.rotation.set(-0.05, 0, 0.07);
  }
}

// --- Mini Adam -------------------------------------------------------------------------------------------------------
const greift = (h, x, y, z, px, py, pz) => {
  h.pos.set(x, y, z);
  h.palm.set(px, py, pz).normalize();
};
function adamSitzt(R) {
  const { adam } = E;
  const g = m.game;
  const S = R.satz;
  const s = R.schritt;
  const redet = S?.wer === 'adam' && S.von !== null && g.t < S.von + S.dur ? smoothstep(0, 0.3, g.t - S.von) * smoothstep(0, 0.3, S.von + S.dur - g.t) : 0;
  const w = m.worldT * 4.4;
  const tut = R.phase === 'besuch' || R.phase === 'danach' ? s?.tut : R.phase;
  const ts = lauf(R);
  // die Hände auf der Tischkante; die zum Fenster redet mit
  const [ty, tz] = [TISCH + 0.045 - SITZ[1], 0.245];
  greift(links, -0.13 - 0.05 * redet, ty + redet * (0.12 + 0.04 * Math.sin(w)), tz - 0.02 * redet, 0.4 * redet, -1 + redet, 0.3);
  greift(rechts, 0.13, ty + 0.05 * redet * Math.max(0, Math.sin(w * 0.8 + 1)), tz, 0, -1, 0.3);
  if (tut === 'party') {
    // Die Hände an die Ohren: Lauter wollte er es ja nicht
    const k = smoothstep(0.1, 0.5, ts);
    for (const h of [links, rechts]) greift(h, mix(h.pos.x, h.side * 0.2, k), mix(h.pos.y, 0.69, k), mix(h.pos.z, 0.05, k), -h.side, 0.1, 0.2);
  } else if (tut === 'schuettelt') {
    for (const h of [links, rechts]) greift(h, h.side * 0.15 + 0.035 * Math.sin(m.worldT * 13), 0.5, 0.24, 0, 0.2, 1);
  } else if (tut === 'zeigt') {
    // die Rechnung mit beiden Händen in die Kamera
    const k = smoothstep(0, 0.45, ts);
    for (const h of [links, rechts]) greift(h, mix(h.pos.x, h.side * 0.098, k), mix(h.pos.y, 0.45, k), mix(h.pos.z, 0.245, k), -h.side, 0.1, 0.2);
    const { bon } = E.ding;
    bon.position.set(SITZ[0] + 0.29, SITZ[1] + mix(TISCH - SITZ[1], 0.385, k), SITZ[2]);
    bon.rotation.set(mix(-1.15, -0.1, k), Math.PI / 2, 0, 'YXZ');
    bon.scale.setScalar(1 + 0.18 * k);
  } else if (tut === 'ketchup') {
    const k = smoothstep(0, 0.4, ts);
    greift(rechts, mix(0.13, 0.12, k), mix(ty, 0.5 + 0.02 * Math.sin(w), k), mix(tz, 0.25, k), -0.6, 0, 0.6);
    const { ketchup } = E.ding;
    ketchup.visible = k > 0.3;
    ketchup.position.set(SITZ[0] + rechts.pos.z + 0.035, SITZ[1] + rechts.pos.y - 0.07, SITZ[2] - rechts.pos.x + 0.02);
  } else if (tut === 'usa') {
    const k = smoothstep(0.3, 0.7, ts);
    for (const h of [links, rechts]) greift(h, mix(h.pos.x, h.side * 0.22, k), mix(h.pos.y, 0.68 + 0.03 * Math.sin(m.worldT * 9 + h.side), k), mix(h.pos.z, 0.12, k), 0, 0.2, 1);
  } else if (tut === 'zahlt') {
    // Karte ans Gerät, bis es piept, dann zurück
    const nach = g.t - R.phaseT - ED_TAKT.karte;
    const hebt = smoothstep(-0.75, -0.45, nach) * (1 - smoothstep(0.3, 0.6, nach));
    const tippt = smoothstep(-0.5, -0.1, nach) * (1 - smoothstep(0.1, 0.35, nach));
    const [lx, , lz] = inAdam([PLATZ.leser[0], 0, PLATZ.leser[1]]);
    greift(rechts, mix(0.13, lx - 0.02, hebt), mix(ty, 0.56, hebt) - 0.07 * tippt, mix(tz, Math.min(0.27, lz - 0.14), hebt), 0, -1 + 0.4 * hebt, 0.3 - 0.2 * tippt);
  }
  E.karte.visible = R.phase === 'zahlt' && g.t - R.phaseT > 0.12 && g.t - R.phaseT < ED_TAKT.karte + 0.4;
  E.leser.visible = R.phase === 'zahlt';
  E.leser.position.set(PLATZ.leser[0], TISCH, PLATZ.leser[1]);
  E.leser.rotation.y = PLATZ.leser[2];
  E.licht.material.color.setHex(R.bezahlt ? 0x36ff86 : 0xffad37);

  // Blick: in die Kamera, wenn er mit den Zuschauern redet, sonst zur Kellnerin, auf das neue Ding oder zur Party
  const sie = E.ed.leute.kellnerin.group.position;
  const kam = ED_SHOTS.adam.pos;
  const neu = BRINGT[tut];
  let ziel = [sie.x, sie.y + 1.5, sie.z];
  if (s?.zu === 'chat' && R.phase !== 'wahl' && R.phase !== 'zahlt') ziel = tut === 'zeigt' ? ED_SHOTS.rechnung.pos : kam;
  else if (neu && ts > 0.4) ziel = [PLATZ[neu][0], TISCH + 0.08, PLATZ[neu][1]];
  else if (tut === 'party') ziel = [-1, 1.6, 0];
  else if (tut === 'wahl' && Math.sin(m.worldT * 1.3) > -0.2) ziel = [PLATZ.bon[0], TISCH, PLATZ.bon[1]];
  else if (tut === 'zahlt') ziel = [PLATZ.leser[0], TISCH, PLATZ.leser[1]];
  adam.lookAt(inAdam(ziel), 0.3);
  adam.animate(m.worldT, { reach: links, reach2: rechts, talk: redet > 0 ? 1 : 0 });
  if (tut === 'schuettelt') adam.head.rotation.y += 0.32 * Math.sin(m.worldT * 11) * smoothstep(0, 0.2, ts);
}

// --- Kamera ------------------------------------------------------------------------------------------------------------
function kamera(name) {
  const schmal = m.camera.aspect < 0.9 || (name === 'wartet' && engesFeld());
  const s = schmal ? { ...ED_SHOTS[name], ...ED_SHOTS[name].hoch } : ED_SHOTS[name];
  if (E.shot !== name) {
    E.shot = name;
    E.shotT = m.game.t;
  }
  const k = smoothstep(0, s.dauer ?? 3.2, m.game.t - E.shotT);
  E.rahmen.updateWorldMatrix(true, false);
  const ort = (v, [x, y, z]) => curvePoint(v.set(x, y, z).applyMatrix4(E.rahmen.matrixWorld));
  ort(m.camera.position, s.pos.map((v, i) => v + s.hin[i] * k));
  m.camera.lookAt(ort(L, s.blick ? s.look.map((v, i) => v + s.blick[i] * k) : s.look));
  if (name === 'wartet') insFreie(s.fov, s.quer);
  else if (s.felder && !schmal) insMittelfeld(s.fov, s.felder);
  else {
    m.setFov(s.fov, s.quer);
    // (im Hochformat liegen oben die Hinweise und unten der Untertitel: Die Gesichter rücken ein Stück höher)
    m.camera.rotateX(-0.05 * (1 - smoothstep(0.7, 1.4, m.camera.aspect)));
  }
  ort(m.tesla.cabinLight.userData.woanders, ED_LICHT.von);
  ort(m.tesla.cabinLight.target.userData.woanders, ED_LICHT.zu);
}

/** Welche Einstellung jetzt dran ist. */
function bild(R) {
  if (R.phase === 'aus') return 'aussen';
  if (R.phase === 'wahl') return 'wartet';
  if (R.phase === 'zahlt') return 'kasse';
  const s = R.schritt;
  if (!s) return E.shot || 'aussen';
  if (s.tut === 'nah') return 'trocken';
  if (s.tut === 'sundae' && lauf(R) > LUPE) return 'lupe';
  return s.tut === 'party' && lauf(R) > PARTY.schnitt ? 'party2' : s.bild;
}

/** Nach der Welt (mkPlace): Kamera, Figuren und Tisch dieses Bilds. Ergebnis: { inside } (Kamera im Cockpit). */
export function edPlace(r, dt) {
  const R = r.run;
  const g = m.game;
  if (R.phase === 'einparken' || R.phase === 'ausparken') {
    E.rahmen.visible = false;
    m.fxState.fade = 0;
    r.inside = playerCam(dt);
    return { inside: r.inside };
  }
  const outside = aussteigen(R.phase, g.t - R.phaseT, r.tuer);
  E.rahmen.visible = outside;
  if (!outside) {
    r.inside = playerCam(dt);
    return { inside: r.inside };
  }
  r.inside = false;
  m.drone.init = false;
  if (R.schritt && R.schritt !== E.schritt) {
    E.schritt = R.schritt;
    beginne(R.schritt, R);
  }
  // Discolicht: an mit dem Lied, danach klingt es langsam aus
  const an = R.schritt?.tut === 'party' && R.phase === 'besuch';
  E.bunt = clamp(E.bunt + (an ? dt / PARTY.an : -dt / 0.8), 0, 1);
  // Einmal im Dunkeln alles mitzeichnen, gleich nach dem Schnitt: Sonst ruckelt das Bild, wenn die Grafikkarte es zum ersten Mal sieht
  const probe = R.phase === 'aus' && m.fxState.fade > 0.8 && !E.warm;
  E.ed.bunt(probe ? 1 : E.bunt);
  hell(E.ed.hell() * 0.62);
  const { kollege } = E.ed.leute;
  if (an && !kollege.spiel) kollege.spiele((h, t) => tanzen(h, t, 1, 2.73, 6));
  else if (!an && kollege.spiel) kollege.spiele(null);
  gedeck(R);
  hut(R);
  adamSitzt(R);
  if (probe) for (const d of [...Object.values(E.ding), E.hut, E.karte, E.leser]) d.visible = true;
  else E.warm = true;
  kamera(bild(R));
  return { inside: false };
}

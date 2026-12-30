// Das Bild zu den Erlebnissen an der Parklücke (game/erlebnis.js, data-erlebnisse.js): aussteigen, Kamera, Licht und was jede
// dieser Szenen gleich macht. Was in welcher Stadt zu sehen ist, steht in einer Datei je Erlebnis (SZENEN). scenes/marktkauf.js ruft
// hier an (mkBegin, mkPlace, mkStop).
//
// Eine Szene: { name (so heißt ihr Rahmen), shots, licht, bauen(rahmen) – einmal, wenn sie zum ersten Mal gebraucht wird: Mini Adam
// und seine Sachen, beginnt(ort, R) – der Wagen parkt gleich ein: ort ist, was towns.js dazu gebaut hat, endet(ort), schritt(s, R, schnitt) – ein
// neuer Schritt beginnt, schnitt: mit einem anderen Bild, da darf alles gleich woanders sein, bild(R) – der Name der Einstellung (keiner: die letzte
// bleibt), zeichne(R, { dt, probe, schnitt }) – alles stellen; probe: einmal im Dunkeln alles zeigen, sonst ruckelt das Bild, wenn die Grafikkarte
// es zum ersten Mal sieht, dinge(ort) – Objekte, die ohne Schnitt von Schritt zu Schritt woanders sind: Wie Mini Adam und die Leute gehen sie dann
// weich hinüber (hinueber.js), kann fehlen }.
//
// Einstellungen (shots) stehen im Rahmen des Orts (ort.group): pos, look, fov (Grad hoch), quer (so viele Grad mindestens breit,
// fürs Hochformat), felder (stattdessen, wo zwei zu sehen sind: so breit ist es zwischen den Feldern am Rand), hin: dorthin gleitet
// die Kamera, solange die Einstellung steht, blick: und so weit ihr Ziel, dauer: in so vielen Sekunden. hoch: Im Hochformat steht sie
// woanders. tafel: Rechts steht die Tafel, das Ziel kommt in die freie Fläche daneben. bei: Alle Orte zählen ab einem Punkt, der sich
// bewegt (szene.bei(name)). imQuerformat(Feld, Höhe) kann je nach Platz neben der Tafel oder zwischen Info-Feld und Chat
// einen anderen Blick wählen. Ohne eigene Wahl gilt weiter hoch oder die normale Einstellung.
// licht: für diese Einstellung ein anderes als sonst in der Szene.
// frei (an der Szene): [x, z, Radius] im Rahmen des Orts. Dort ist in dieser Zeit keiner von den Leuten der Stadt zu sehen: Sie liefen
// sonst zwischen Kamera und Mini Adam durch.
// Licht: Die Leuchte des Wagens kommt mit (eine Lampe mehr übersetzte jedes Material neu): so hell bei Tag und bei Nacht, von und zu.
// Sie reicht nur 2,2 m weit; im Freien steht sie weiter weg: weit (m) und winkel (halber Kegel).
import * as THREE from 'three';
import { curvePoint } from '../curve.js';
import { smoothstep } from '../util.js';
import { portrait, tafelFrei, zwischenFeldern } from '../ui/sicht.js';
import { m } from './context.js';
import { aussteigen, playerCam } from './aussteigen.js';
import { hinueber } from './hinueber.js';
import { ZU_NIEDRIG, engesFeld, gehZurueck, insFreie, insMittelfeld } from './freiblick.js';
import { ED_SZENE } from './eddebevics.js';
import { GIFHORN_SZENE } from './gifhorn.js';
import { MASSAGE_SZENE } from './massage.js';
import { KASSE_SZENE } from './kasse.js';
import { BAELLEBAD_SZENE } from './baellebad.js';
import { KATZENCAFE_SZENE } from './katzencafe.js';
import { BULLE_SZENE } from './bulle.js';
import { BALLON_SZENE } from './ballon.js';
import { KEKSE_SZENE } from './kekse.js';

/** Je Erlebnis (data-erlebnisse.js) seine Szene. */
export const SZENEN = { edDebevics: ED_SZENE, kinderauto: GIFHORN_SZENE, wassermassage: MASSAGE_SZENE, kasse2: KASSE_SZENE, baellebad: BAELLEBAD_SZENE, katzencafe: KATZENCAFE_SZENE, bulle: BULLE_SZENE, ballon: BALLON_SZENE, glueckskekse: KEKSE_SZENE };

// szene: die laufende, rahmen: je Szene ihr Rahmen, ort: was towns.js gebaut hat, phase und schritt: die zuletzt begonnenen, warm: Im Dunkeln war
// schon alles zu sehen, shot, shotT: Einstellung und seit wann, leuchte: wie weit und breit die des Wagens sonst scheint
const E = { szene: null, rahmen: new Map(), ort: null, phase: '', schritt: null, warm: false, shot: '', shotT: 0, leuchte: null };
const L = new THREE.Vector3();
const weich = hinueber(() => m.worldT);

/** Der Wagen parkt gleich ein: Mini Adam und seine Sachen kommen an den Ort. */
export function erlebnisBegin(r, ort) {
  const szene = SZENEN[r.run.laden];
  let rahmen = E.rahmen.get(szene);
  if (!rahmen) {
    rahmen = new THREE.Group();
    rahmen.name = szene.name;
    szene.bauen(rahmen);
    E.rahmen.set(szene, rahmen);
  }
  Object.assign(E, { szene, ort, phase: '', schritt: null, warm: false, shot: '', shotT: 0 });
  const { cabinLight } = m.tesla;
  E.leuchte ??= [cabinLight.distance, cabinLight.angle];
  rahmen.visible = false;
  ort.group.add(rahmen);
  for (const o of [m.tesla.cabinLight, m.tesla.cabinLight.target]) o.userData.woanders = new THREE.Vector3();
  szene.beginnt(ort, r.run);
  weich.beginnt(ort, szene.dinge?.(ort));
}

/** Die Leute der Stadt (kit/leben.js) lassen den Platz der Szene frei, solange sie zu sehen ist. */
function platzDa(an) {
  const { szene, ort } = E;
  const leben = ort.group.parent?.leben;
  if (!leben || !szene.frei) return;
  const [x, z, r] = szene.frei;
  L.set(x, 0, z).applyEuler(ort.group.rotation).add(ort.group.position);
  leben.userData.frei = an ? { x: L.x, u: -L.z, r } : null;
}

export function erlebnisStop() {
  const { szene, ort } = E;
  if (!szene) return;
  platzDa(false);
  [m.tesla.cabinLight.distance, m.tesla.cabinLight.angle] = E.leuchte;
  weich.endet();
  szene.endet(ort);
  E.rahmen.get(szene).removeFromParent();
  E.szene = E.ort = null;
}

/** Wie hell die Leuchte des Wagens in dieser Szene ist, nacht: 0 Tag … 1 Nacht. */
export const erlebnisLicht = (nacht) => {
  const { tag, nacht: n } = E.szene?.shots[E.shot]?.licht ?? E.szene?.licht ?? { tag: 0, nacht: 0 };
  return tag + (n - tag) * nacht;
};

/** So viele Meter über und unter dem Ziel der Kamera bleiben neben der Tafel mindestens frei: Da passt ein ganzer Kopf hinein. */
const KOPF = 0.32;
/** Ist neben der Tafel weniger frei (Bildpunkte), schaut die Kamera auch im Querformat höher (hoch), auf den Kopf (600 × 360: 118 frei). */
const NIEDRIG = 120;
/** Die Kamera geht in die Einstellung name. */
function kamera(name) {
  const { szene } = E;
  const s0 = szene.shots[name];
  const [W, H] = [window.innerWidth, window.innerHeight];
  const F = tafelFrei(W, H);
  const hoehe = F.bottom - F.top;
  const schmal = portrait(W, H) || (s0.tafel && (engesFeld() || (hoehe > ZU_NIEDRIG && hoehe < NIEDRIG)));
  const querformat = W > H && s0.imQuerformat?.(s0.tafel ? F : zwischenFeldern(W, H), H);
  const variante = querformat || (schmal && s0.hoch);
  const s = variante ? { ...s0, ...variante } : s0;
  if (E.shot !== name) {
    E.shot = name;
    E.shotT = m.game.t;
  }
  const k = smoothstep(0, s.dauer ?? 3.2, m.game.t - E.shotT);
  const rahmen = E.rahmen.get(szene);
  rahmen.updateWorldMatrix(true, false);
  const [bx, by, bz] = s.bei ? szene.bei(s.bei) : [0, 0, 0];
  const ort = (v, [x, y, z]) => curvePoint(v.set(x + bx, y + by, z + bz).applyMatrix4(rahmen.matrixWorld));
  ort(m.camera.position, s.pos.map((v, i) => v + s.hin[i] * k));
  m.camera.lookAt(ort(L, s.blick ? s.look.map((v, i) => v + s.blick[i] * k) : s.look));
  const weg = m.camera.position.distanceTo(L);
  if (s.tafel) {
    // (quer muss neben der Tafel nicht die ganze Einstellung hineinpassen, nur wer zu sehen sein soll: s.breit, Meter nach jeder Seite)
    const quer = portrait(W, H) ? s.quer : 2 * THREE.MathUtils.RAD2DEG * Math.atan((s.breit ?? KOPF) / weg);
    insFreie(gehZurueck(F, s.fov, quer, weg, KOPF), s.quer);
  }
  else if (s.felder && !schmal) insMittelfeld(s.fov, s.felder);
  else {
    gehZurueck({ left: 0, right: W, top: 0, bottom: H }, s.fov, s.quer ?? 41, weg);
    m.setFov(s.fov, s.quer);
    // Auf hohen Handys reicht ein zweizeiliges Gebot bis über Mini Adams Augen. Bei 390 × 844
    // rücken die Augen rund 75 Pixel tiefer. In breiteren und niedrigeren Fenstern braucht der Untertitel den Platz.
    const schmalerStreifen = 1 - smoothstep(0.58, 1, m.camera.aspect);
    const platzUnten = smoothstep(500, 700, H);
    m.camera.rotateX(0.13 * schmalerStreifen * platzUnten - 0.05 * (1 - smoothstep(0.7, 1.4, m.camera.aspect)));
  }
  const licht = s.licht ?? szene.licht;
  m.tesla.cabinLight.distance = licht.weit ?? E.leuchte[0];
  m.tesla.cabinLight.angle = licht.winkel ?? E.leuchte[1];
  ort(m.tesla.cabinLight.userData.woanders, licht.von);
  ort(m.tesla.cabinLight.target.userData.woanders, licht.zu);
}

const weitAus = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
/** Stehen zwei Einstellungen fast am selben Platz (Speyer: keks und zettel), rückt das Bild nur. Dann soll darin auch nichts springen. */
const fastGleich = (a, b) => !!a && weitAus(a.pos, b.pos) < 0.3 && weitAus(a.look, b.look) < 0.4;

/** Nach der Welt (mkPlace): Kamera, Figuren und Dinge dieses Bilds. Ergebnis: { inside } (Kamera im Cockpit). */
export function erlebnisPlace(r, dt) {
  const R = r.run;
  const { szene } = E;
  const rahmen = E.rahmen.get(szene);
  let outside = false;
  if (R.phase === 'einparken' || R.phase === 'ausparken') m.fxState.fade = 0;
  else outside = aussteigen(R.phase, m.game.t - R.phaseT, r.tuer);
  if (rahmen.visible !== outside) platzDa(outside);
  rahmen.visible = outside;
  if (!outside) {
    r.inside = playerCam(dt);
    return { inside: r.inside };
  }
  r.inside = false;
  m.drone.init = false;
  const name = szene.bild(R) || E.shot || Object.keys(szene.shots)[0];
  const neu = R.phase !== E.phase || R.schritt !== E.schritt;
  const schnitt = name !== E.shot && !fastGleich(szene.shots[E.shot], szene.shots[name]);
  weich.vor(neu, schnitt);
  E.phase = R.phase;
  if (R.schritt && R.schritt !== E.schritt) szene.schritt(R.schritt, R, schnitt);
  E.schritt = R.schritt;
  // (gleich nach dem Schnitt, solange das Bild noch dunkel ist)
  const probe = R.phase === 'aus' && m.fxState.fade > 0.8 && !E.warm;
  szene.zeichne(R, { dt, probe, schnitt });
  if (!probe) E.warm = true;
  // Die Leute dort hat schon die Welt bewegt, vor der Szene (main/fahrt.js xxlStep). Beginnt ein Schritt, bekommen sie ihre Haltung noch
  // einmal: Sonst standen sie im ersten Bild nach jedem Schnitt noch so da wie davor, und in Speyer war es noch der Gast von vorhin
  // (Fehlersuche, 30.12.2026).
  const { ort } = E;
  if (neu && !probe) ort.update?.(m.worldT, -(ort.haus?.z ?? 0), true);
  weich.nach();
  kamera(name);
  return { inside: false };
}

// Der Einkauf an der Parklücke (game/marktkauf.js): Mini Adam steht auf Karton und Bananensaft-Kiste am Tresen, an der ersten
// Hütte des Weihnachtsmarkts oder an dem Laden, der dort steht, wenn kein Markt ist. Er redet mit den Leuten dort, bezahlt
// mit Karte und hält, was er bekommen hat, in die Kamera. Was die Szene vom Spiel braucht, holt sie über den Szenen-Kontext m
// (scenes/context.js); Hütte und Laden, wer darin steht und die Gäste gehören zum Ort (world/kit/weihnachtsmarkt-plan.js,
// platzladen-plan.js), Figur, Kisten und Mitbringsel (models/mitbringsel.js) bringt sie mit.
//
// Solange der Wagen einparkt, bleibt es bei der Kamera der Fahrt.
//
// Kameras: erst die Totale vom Platz (Hütte, Mini Adam auf seinen Kisten, der Wagen in der Bucht). Beim Aussuchen
// (Phase 'wahl', das Menü am Rand macht ui/kauftafel.js) liegen die Waren vor ihm auf dem Tresen (auslage), er sieht sie sich an, und
// was der Spieler markiert, hüpft einmal hoch. Alles bleibt danach liegen, das Ausgesuchte, bis er bezahlt hat und es ihm
// jemand reicht. Dann im Wechsel, wer
// gerade spricht – die Leute hinter dem Tresen über Mini Adams Schulter, Mini Adam über ihre –, beim Bezahlen über den Tresen,
// und zum Schluss von vorn, was er gekauft hat. Eine Scambetrugstüte packt er dort noch aus: Sie wackelt, das Ding springt
// oben heraus in seine Hände, und die leere Tüte fällt vor ihm auf den Boden. Der Wagen steht so lange (world.hold). Hat der
// Spieler nichts genommen (Phase 'nichts'), sagt Mini Adam das den Zuschauern und steigt ein; die Waren bleiben auf dem Tresen.
//
// In die Kamera schaut er nur, wenn er mit den Zuschauern redet (data-weihnachtsmarkt.js 'chat'). Redet er mit den Leuten am
// Stand, sind sie mit im Bild, und er sieht sie an (der Eigentümer, 24.12.2026, zu einem „Ihnen“ in die Kamera: „Wenn ein
// Passant gemeint war, fehlte der Passant“).
import * as THREE from 'three';
import { AUSPACKEN, KAUF } from '../game/marktkauf.js';
import { MARKT } from '../game/gags.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { buildKarton, KARTON } from '../models/kaugummiautomat.js';
import { buildKiste, buildMitbringsel, haltVon, KISTE } from '../models/mitbringsel.js';
import { kartenzahlung } from '../models/kartenzahlung.js';
import { curvePoint } from '../curve.js';
import { STREET, segHitsBox } from '../world/kit/layout.js';
import { SPIEGEL } from '../map/linksverkehr.js';
import { clamp, smoothstep } from '../util.js';
import { m } from './context.js';
import { aussteigen, playerCam } from './aussteigen.js';
import { engesFeld, insFreie } from './freiblick.js';
import { erlebnisBegin, erlebnisLicht, erlebnisPlace, erlebnisStop } from './erlebnis.js';

/**
 * Kameras im Rahmen der Hütte (Ursprung: ihre Mitte am Boden, +z von der Front weg zum heranfahrenden Wagen, der Wagen
 * steht bei −x): pos, look, fov (Grad hoch) und quer (so viele Grad mindestens breit, fürs Hochformat). x zählt ab Mini
 * Adam. hin: Dorthin gleitet die Kamera, solange die Einstellung steht, im Hochformat nur diesen Teil so nah heran (hochkant).
 * Die Einstellung stand schaut auf den, der dort steht (look x zählt ab ihm), und rückt näher heran, wenn er sonst hinter
 * Mini Adams Kopf stünde (standNah). gegen ist ihr Gegenschuss, aus der Hütte über die Schulter dessen, der dort steht: Wie weit
 * daneben und wohin sie schaut, rechnet gegenschuss aus. auswahl: von schräg oben auf die Waren zur Wahl und auf ihn dahinter, in der
 * Mitte dessen, was das Menü frei lässt (freiblick.js), und je Meter, den sie neben ihm liegen, um breiter Grad breiter. ding bleibt so weit weg, dass Mini Adams Satz bis zum Ende unter dem
 * Mitbringsel steht.
 */
export const MK_SHOTS = {
  totale: { pos: [1.5, 1.75, 6.4], look: [-0.75, 1.2, 0.6], fov: 46, quer: 40, hin: [-0.25, 0, -0.5] },
  // (der Laden trägt sein Zeichen auf dem Dach, im Norden bis fast 6 m hoch: Dafür steht sie weiter weg und schaut höher. Steht
  // da ein Brunnen dazwischen, wie am Start in Schwangau, kommt sie so nah wie die Totale heran, und in Rex bei Fulda schaut
  // sie links an ihm vorbei)
  laden: { pos: [1.75, 1.5, 8.4], look: [-0.7, 2.5, 0.6], fov: 48, quer: 42, hin: [-0.3, 0.05, -0.6] },
  seite: { pos: [-2.4, 1.7, 5.6], look: [0.35, 1.45, 0.6], fov: 48, quer: 42, hin: [0.25, 0, -0.45] },
  adam: { pos: [0.12, 1.66, 0.38], look: [0, 1.38, 1.62], fov: 44, quer: 42, hin: [-0.05, 0, 0.12] },
  auswahl: { pos: [0.05, 1.94, 0.18], look: [0, 1.33, 1.3], fov: 58, quer: 56, hin: [-0.03, -0.02, 0.05], breiter: 48 },
  // (auf dem Handy bleibt neben dem Menü nur ein schmales Feld, engesFeld: Von weiter hinten passen Augen und Waren hinein. Die
  // Kamera steht dann seitlich hinter dem am Stand, wie bei gegen)
  auswahlEng: { pos: [0.78, 1.95, -0.58], look: [0, 1.33, 1.35], fov: 60, quer: 40, hin: [0, 0, 0.06], breiter: 30 },
  kasse: { pos: [0.105, 1.86, 0.56], look: [0, 1.275, 1.42], fov: 51, quer: 42, hin: [-0.025, 0, 0.035] },
  stand: { pos: [0.6, 1.5, 2.4], look: [0, 1.48, 0], fov: 42, quer: 42, hin: [-0.05, 0, -0.12] },
  gegen: { pos: [1.02, 1.62, -0.72], look: [0, 1.45, 0], fov: 44, quer: 44, hin: [0, 0, 0.05] },
  wuerfel: { pos: [0.075, 1.59, 2.63], look: [0, 1.275, 1.86], fov: 39, quer: 42, hin: [-0.025, -0.03, -0.055], neigung: 0.24 },
  ding: { pos: [0.18, 1.5, 3.05], look: [0, 1.28, 1.7], fov: 42, quer: 42, hin: [-0.08, -0.06, -0.16], hochkant: 0.5 },
};
/**
 * Wo Mini Adam steht: x je Hütte, dort, wo auf dem Tresen eine Lücke in der Ware ist (world/kit/weihnachtsmarkt.js), z: mit
 * dem Bauch am Tresen; tresen: seine Oberkante, kante: bis dorthin reicht er. hoch: So hoch steht er auf seinen Kisten. wirt:
 * so weit vorn (z) steht hinter dem Tresen, wer verkauft.
 */
export const MK_STAND = {
  x: { xmasGluehwein: -0.42, xmasLebkuchen: 0.26, xmasSterne: 0, xmasMandeln: 0.52 },
  z: 1.62,
  tresen: 1.06,
  kante: 1.43,
  hoch: KISTE.h + KARTON.h,
  wirt: -0.05,
};
/**
 * Licht auf Mini Adam, wenn es dunkel ist (Stärke bei Nacht; Orte wie bei den Kameras): Dafür kommt die Innenraumleuchte des
 * Wagens mit, denn eine Lampe mehr übersetzte jedes Material neu (models/tesla.js cabinLight).
 */
export const MK_LICHT = { nacht: 3, tresen: { von: [0.4, 1.98, 0.5], zu: [0, 1.15, 1.62] }, ding: { von: [-0.75, 2, 2.95], zu: [0, 1.12, 1.65] } };
/** Wie hell die Leuchte des Wagens (main.js cabinLight) in dieser Szene ist, nacht: 0 Tag … 1 Nacht. */
export const mkLicht = (nacht) => (mkRun.run?.besuch ? erlebnisLicht(nacht) : MK_LICHT.nacht * nacht);
/**
 * Das Auspacken (Sekunden ab dem Augenblick, in dem die Tüte aufgeht): raus – so lange springt das Ding heraus und in seine
 * Hände, fall – dann lässt er die Tüte los. So weit vorn (z in seinem Körper) landet sie, vor seiner Kiste.
 */
export const MK_TUETE = { raus: 0.6, fall: 0.2, z: 0.44 };
/**
 * Die Waren zur Wahl liegen vor Mini Adam nebeneinander auf dem Tresen, hinter dem Kartenleser: hinten – bis dorthin (z) reichen
 * sie im Laden und (markt) an der Hütte, dann kommt, was dort schon steht, von und bis – so weit links und rechts (x) dürfen sie
 * liegen, wo auch ein Kessel oder eine Pfanne daneben steht, luecke: Abstand der Ränder, mitte: Mindestabstand der Mitten.
 * neben: Liegt ihre Mitte dann neben ihm, geht die Kamera um diesen Teil mit. blick: So viele Sekunden
 * sieht er jede an, solange noch nichts markiert ist. hoch und gross: So hoch hüpft eine markierte in sprung Sekunden, und um so
 * viel wächst sie.
 */
export const MK_AUSLAGE = { hinten: 1.07, markt: 0.95, von: { xmasGluehwein: -0.66 }, bis: { xmasMandeln: 0.6 }, luecke: 0.045, mitte: 0.2, neben: 0.87, blick: 0.9, hoch: 0.07, sprung: 0.38, gross: 0.12 };
/** Die Totale dreht sich bis zu so viele Grad nach links, wenn dann der geparkte Wagen mit rand Grad Abstand im Bild ist. */
export const MK_WAGEN = { grad: 16, rand: 9 };

// on: Szene läuft, run: game.automat, inside: Kamera im Cockpit, tuer: Tür auf/zu geklungen, shot/shotT: Einstellung und
// seit wann, wirt: wo hinter dem Tresen jemand steht (x), mensch: wer das ist (kit/leben.js), miene: für welchen Augenblick die
// Miene schon gesetzt ist, erste: ihre erste Einstellung, fans: die Fangruppe, die im Bild stand; rahmen (hängt am Ort), adam, karton, kiste, karte, leser, licht: bei der
// ersten Szene gebaut, ding: das Mitbringsel dieser Szene (ab der Entscheidung), inhalt: was in ihm steckt (Scambetrugstüte), auslage: die
// Waren zur Wahl auf dem Tresen ({ ding, x, y, z, seit }), von: wie das Mitbringsel da lag, als es ihm jemand reichte (nimm), ruht: seit wann das Gespräch läuft, versatz: so weit liegt ihre Mitte neben ihm, tiefe und breit: Zuschlag für tiefe Waren und eine breite Reihe von 0 bis 1, da: Sind die Waren gebaut? sp: −1, wenn Mini Adam
// zurückgespiegelt ist (Linksverkehr)
export const mkRun = { on: false, run: null, inside: false, tuer: {}, shot: '', shotT: 0, wirt: 0, mensch: null, miene: '', fans: null, ding: null, inhalt: null, auslage: [], von: new THREE.Matrix4(), ruht: 0, versatz: 0, tiefe: 0, breit: 0, da: false, sp: 1, rahmen: null, adam: null, karton: null, kiste: null, karte: null, leser: null, licht: null };
const L = new THREE.Vector3();
const P = new THREE.Vector3();
const INV = new THREE.Matrix4();
const GERADE = new THREE.Quaternion();
const EINS = new THREE.Vector3(1, 1, 1);
const BOX = new THREE.Box3();
const hand = (side) => ({ side, pos: new THREE.Vector3(), k: 0, palm: new THREE.Vector3() });
const links = hand(-1);
const rechts = hand(1);
/** Mini Adam als Kunde (kit/leben.js): So weit zur Seite sieht ihn, wer dort verkauft, und so laut redet der gerade. */
const kunde = { blick: 0, laut: 0 };
/** Wohin er schaut (in seinem Körper), wenn er die Zuschauer meint: in die Kamera der Einstellung adam. */
const KAMERA = [-0.1, 0.88, 1.18];
/** … und beim Zeigen in die der Einstellung ding. */
const VORN = [0.05, 0.8, 1.6];
/** Mini Adam schaut so viele Sekunden nach (x, y, z). */
const schau = ([x, y, z], sek) => mkRun.adam.lookAt([x * mkRun.sp, y, z], sek);

function bauen(r) {
  r.adam = buildMiniAdam({ curved: true, seed: 11 });
  r.adam.setPose('stand');
  // (das Mikrofon der Standpose bleibt im Auto: beide Hände sind frei)
  r.adam.mic.visible = false;
  r.kiste = buildKiste();
  r.karton = buildKarton();
  Object.assign(r, kartenzahlung(r.adam.armR.userData.skin.material));
  r.adam.armR.userData.hand.add(r.karte);
  r.rahmen = new THREE.Group();
  r.rahmen.name = 'Mitleidskauf';
  r.rahmen.add(r.kiste, r.karton, r.adam.root, r.leser);
}

/** Wer hinter dem Tresen der Hütte h steht (aus dem Plan): der Verkäufer, der höchstens einen Meter neben ihrer Mitte ist. */
const wirtAn = (plan, h) => plan.items.find((it) => /^(adventwirt|markt)_/.test(it.name) && Math.hypot(it.x - h.x, it.z - h.z) < 1);
/** … und wo (x in ihrem Rahmen). */
export function wirtX(plan, h) {
  const wirt = wirtAn(plan, h);
  return wirt ? (wirt.x - h.x) * Math.cos(h.ry) - (wirt.z - h.z) * Math.sin(h.ry) : 0;
}

/** Sieht die Kamera der Einstellung name den Laden h (Mini Adam steht bei x), oder steht im Ort etwas dazwischen, das höher ist als eine Bank oder ein Kind? */
function freierBlick(name, plan, h, x) {
  const { pos, hin } = MK_SHOTS[name];
  const [cx, cz] = [h.x + x + pos[0] + hin[0] / 2, h.z + pos[2]];
  return !plan.items.some((it) => it.fp.h > STREET.top + 1.3 && Math.abs(it.x - cx) < 12 && Math.abs(it.z - h.z) < 14 && !(it.x === h.x && it.z === h.z)
    && !/^(pavement|plaza|lawn)/.test(it.name) && segHitsBox(cx, cz, h.x + x, h.z + MK_STAND.z + 0.3, it.fp.thin ?? it.fp, 0.35));
}

/** Steht der Ort? Dann kommen Mini Adam und seine Kisten an die erste Hütte. */
export function mkBegin(run) {
  const ort = m.xxl.town(run.sec);
  if (!ort) return false;
  const r = mkRun;
  Object.assign(r, { on: true, run, inside: m.view === 'cockpit', tuer: {}, shot: '', shotT: 0, miene: '', fans: null });
  if (run.besuch) {
    erlebnisBegin(r, m.xxl.towns.erlebnis(run.sec));
    return true;
  }
  if (!r.adam) bauen(r);
  const h = run.huette;
  r.sp = SPIEGEL.on ? -1 : 1;
  // Das Gerät passt genau zwischen die Auslagen. Die rechte Hand reicht von der Kiste leicht zur Mitte.
  const mitte = MK_STAND.x[h.name.replace('Warm', '')] ?? 0;
  const x = mitte + 0.045 * r.sp;
  r.leser.position.set(mitte, MK_STAND.tresen, 1.266);
  const wirt = wirtAn(ort.plan, h);
  r.wirt = wirtX(ort.plan, h);
  r.erste = run.laden === MARKT ? 'totale' : (['laden', 'totale'].find((name) => freierBlick(name, ort.plan, h, x)) ?? 'seite');
  r.mensch = (wirt && ort.group.leben?.userData.leute.find((w) => Math.hypot(w.x - wirt.x, w.u + wirt.z) < 0.05)) ?? null;
  kunde.blick = Math.atan2(x - r.wirt, MK_STAND.z - MK_STAND.wirt);
  r.rahmen.position.set(h.x, STREET.top, h.z);
  r.rahmen.rotation.y = h.ry;
  r.kiste.position.set(x, 0, MK_STAND.z + 0.02);
  r.kiste.rotation.y = 0.05;
  r.karton.position.set(x, KISTE.h, MK_STAND.z + 0.01);
  r.karton.rotation.y = -0.1;
  r.adam.root.position.set(x, MK_STAND.hoch, MK_STAND.z);
  r.adam.root.rotation.y = Math.PI;
  // Im Linksverkehr zeigt das Bild die Welt seitenverkehrt (world/spiegel.js): Mini Adam und seine Kisten kommen
  // zurückgespiegelt hinein, sonst stünde das „LIVE“ auf seinem T-Shirt verkehrt herum da. Was er hält, hängt an ihm
  for (const o of [r.adam.root, r.kiste, r.karton]) o.scale.x = r.sp;
  r.karte.visible = r.rahmen.visible = false;
  ort.group.add(r.rahmen);
  for (const o of [m.tesla.cabinLight, m.tesla.cabinLight.target]) o.userData.woanders = new THREE.Vector3();
  // die Fangruppe des Brunnens steht an manchen Plätzen genau vor der Hütte
  const fans = ort.group.fans;
  if (fans?.visible && Math.abs(fans.position.x - h.x) < 5 && Math.abs(fans.position.z - h.z - 3.5) < 7.5) {
    fans.visible = false;
    r.fans = fans;
  }
  return true;
}

/**
 * Was er kauft, bekommt er in die Hände. Das steht erst nach dem Menü fest (game/marktkauf.js entscheide): Bis dahin liegt
 * alles, was zur Wahl steht, auf dem Tresen. Gebaut wird im ersten Bild nach dem Schnitt: Da ist es noch dunkel, und niemand
 * sieht, dass es etwas länger dauert.
 */
function waren(r) {
  const R = r.run;
  r.da = true;
  const { luecke, mitte } = MK_AUSLAGE;
  const hinten = R.laden === MARKT ? MK_AUSLAGE.markt : MK_AUSLAGE.hinten;
  r.auslage = R.wahl.dinge.map(({ ding: name }) => {
    const ding = buildMitbringsel(name);
    const box = BOX.setFromObject(ding);
    const [b, t] = [box.max.x - box.min.x, box.max.z - box.min.z];
    // (mit der Vorderseite zur Kamera im Laden)
    return { ding, b, t, mx: (box.min.x + box.max.x) / 2, x: 0, y: MK_STAND.tresen - box.min.y, z: hinten - t / 2 + (box.min.z + box.max.z) / 2, seit: null };
  });
  // Tiefe Schalen reichen weiter in Richtung Kamera, besonders wenn sie sich drehen. Zwischen 8 und 14 cm gibt die Kamera nach.
  r.tiefe = R.laden === MARKT ? smoothstep(0.08, 0.14, Math.max(...r.auslage.map((a) => a.t))) : 0;
  // Was im Menü oben steht, liegt im Bild links. Von innen gesehen ist das +x, im Linksverkehr zeigt das Bild alles gespiegelt.
  // Schmale Waren brauchen mehr Platz dazwischen, sonst fallen sie im Bild zusammen.
  const abstand = r.auslage.map((a, i, alle) => i ? Math.max(luecke, mitte - (alle[i - 1].b + a.b) / 2) : 0);
  let rand = r.auslage.reduce((summe, a, i) => summe + a.b + abstand[i], 0) / 2;
  r.breit = smoothstep(0.32, 0.37, rand);
  const { x } = r.adam.root.position;
  const huette = R.huette.name.replace('Warm', '');
  r.versatz = Math.max(MK_AUSLAGE.von[huette] + rand || -9, Math.min(MK_AUSLAGE.bis[huette] - rand || 9, x)) - x;
  for (const [i, a] of r.auslage.entries()) {
    rand -= abstand[i];
    a.x = x + r.versatz + r.sp * (rand - a.b / 2 + a.mx);
    rand -= a.b;
    r.rahmen.add(a.ding);
  }
  if (!R.inhalt) return;
  r.inhalt = buildMitbringsel(R.inhalt.ding);
  r.adam.body.add(r.inhalt);
}

/** Jemand reicht ihm, was er gekauft hat: Ab jetzt gehört es an seinen Körper, von: So lag es auf dem Tresen. */
function nimm(r) {
  r.ding.updateMatrix();
  r.von.copy(r.ding.matrix);
  r.adam.body.add(r.ding);
}

/** Die Waren auf dem Tresen: Die markierte hüpft hoch, wird etwas größer und dreht sich hin und her. */
function auslegen(r) {
  const { hoch, sprung, gross } = MK_AUSLAGE;
  const { t } = m.game;
  const { run } = r;
  const i = run.wahl.zeiger;
  // (wenn das Gespräch beginnt, dreht sich nichts mehr, und die Ware bleibt gerade liegen)
  const ruhig = r.ding ? 1 - smoothstep(0, 0.5, t - r.ruht) : 1;
  for (const [k, a] of r.auslage.entries()) {
    if (a.ding.parent !== r.rahmen) continue;
    if (k !== i) a.seit = null;
    else a.seit ??= t;
    const u = a.seit === null ? 0 : t - a.seit;
    const s = 1 + gross * smoothstep(0, sprung, u);
    // (und noch einmal, wenn es entschieden ist)
    const v = run.what ? t - Math.max(a.seit ?? 0, run.seit) : u;
    a.ding.visible = true;
    a.ding.position.set(a.x, MK_STAND.tresen + (a.y - MK_STAND.tresen) * s + (k === i ? hoch * Math.sin(Math.PI * clamp(v / sprung, 0, 1)) : 0), a.z);
    a.ding.rotation.y = Math.PI + 0.32 * ruhig * Math.sin(2.1 * Math.max(0, u - sprung));
    a.ding.scale.set(s * r.sp, s, s);
  }
}

/** Wo die Kamera steht, wenn Mini Adam aussucht (Einstellung s): [x, y, z], x ab ihm. */
function auswahlVon(r, s) {
  const wirt = r.wirt - r.adam.root.position.x;
  const x = s === MK_SHOTS.auswahlEng ? wirt + (wirt < -0.08 ? 1 : -1) * s.pos[0] : r.versatz * MK_AUSLAGE.neben + s.pos[0];
  return [x, s.pos[1], s.pos[2]];
}

/** Wohin er beim Aussuchen sieht: beim Fragen in die Kamera, sonst auf die markierte Ware oder auf eine nach der anderen. */
function musternd(r, tp, fragt) {
  const { x } = r.adam.root.position;
  if (fragt) {
    const [px, py, pz] = auswahlVon(r, engesFeld() ? MK_SHOTS.auswahlEng : MK_SHOTS.auswahl);
    return schau([-px, py - MK_STAND.hoch, MK_STAND.z - pz], 0.3);
  }
  const a = r.auslage[r.run.wahl.zeiger ?? Math.floor(tp / MK_AUSLAGE.blick) % r.auslage.length];
  schau([x - a.x, MK_STAND.tresen + 0.08 - MK_STAND.hoch, MK_STAND.z - a.z], 0.3);
}

/** Nach game.update: Ist der Einkauf vorbei, ist auch die Szene vorbei (Figur zurück ins Auto). */
export function mkTick() {
  if (mkRun.on && (m.game.automat !== mkRun.run || m.game.over)) mkStop();
}

export function mkStop() {
  const r = mkRun;
  if (r.run?.besuch) erlebnisStop();
  if (r.fans) r.fans.visible = true;
  if (r.mensch) r.mensch.kunde = null;
  for (const ding of [r.ding, r.inhalt, ...r.auslage.map((a) => a.ding)]) {
    ding?.removeFromParent();
    ding?.traverse((o) => o.geometry?.dispose());
  }
  r.rahmen?.removeFromParent();
  // Auch bei Neustart oder Rückkehr zum Titel mitten in der Zahlung. Die nächste
  // Szene verwendet dieselbe Hand und dasselbe Lesegerät wieder.
  if (r.karte) r.karte.visible = false;
  if (r.licht) r.licht.material.color.setHex(0xffad37);
  for (const o of [m.tesla.cabinLight, m.tesla.cabinLight.target]) o.userData.woanders = null;
  Object.assign(r, { on: false, run: null, inside: false, tuer: {}, shot: '', shotT: 0, wirt: 0, mensch: null, miene: '', fans: null, ding: null, inhalt: null, auslage: [], ruht: 0, versatz: 0, tiefe: 0, breit: 0, da: false, sp: 1 });
  m.tesla.adam.root.visible = true;
}

/**
 * Um so viel (rad) dreht sich eine Kamera bei (x, z), die nach (lx, lz) schaut und halb rad zur Seite sieht, weiter nach
 * links, damit der Wagen bei (wx, wz) mit ins Bild kommt (MK_WAGEN). 0, wenn er schon darin ist oder auch so nicht hineinkäme.
 */
export function wagenSchwenk(x, z, lx, lz, halb, wx, wz) {
  const RAD = Math.PI / 180;
  const fehlt = Math.atan2(x - wx, z - wz) - Math.atan2(x - lx, z - lz) + MK_WAGEN.rand * RAD - halb;
  return fehlt > 0 && fehlt <= MK_WAGEN.grad * RAD ? fehlt : 0;
}

/** So viel näher steht die Kamera an Mini Adams Schulter (er bei x), wenn der am Stand (bei wirt) links von ihm steht. */
export const standNah = (x, wirt) => Math.max(0, x - wirt) * 0.55;

/**
 * Der Gegenschuss (MK_SHOTS.gegen): Wo die Kamera steht (x) und wohin sie schaut (blick: rad, 0 geradeaus nach vorn), wenn Mini
 * Adam bei 0 steht und der am Stand bei wirt. Sie steht auf der Seite von ihm, auf der auch Mini Adam steht: So liegen beide im
 * Bild am weitesten auseinander, und Mini Adams Blick geht am weitesten an ihr vorbei. Stehen sie sich genau gegenüber, ist es
 * die Seite, auf der nicht der Chat vor dem am Stand liegt. halb: So viele rad sieht sie zur Seite. Ist das Bild schmal, rückt
 * sie dichter hinter ihn, um so mehr, je weiter Mini Adam zur Seite steht. Ist es breit, steht sie weiter neben ihm und schaut
 * mehr zu Mini Adam: Der am Stand füllt am Rand höchstens ein Drittel (bis zum 31.12.2026 mit langen Haaren über 40 %).
 */
export function gegenschuss(wirt, halb) {
  const { pos } = MK_SHOTS.gegen;
  const breit = smoothstep(0.38, 0.62, halb);
  const seite = wirt < -0.08 ? 1 : -1;
  const x = wirt + seite * mix(clamp(0.55 + 0.5 * wirt * seite, 0.15, 0.6), pos[0], breit);
  const adam = Math.atan2(-x, MK_STAND.z - pos[2]);
  const mensch = Math.atan2(wirt - x, MK_STAND.wirt - pos[2]);
  // (im breiten Bild liegt sein Kopf vier Fünftel des Wegs von der Mitte zum Rand, höchstens so weit, dass Mini Adam auf der anderen Hälfte bleibt)
  const amRand = mensch + seite * Math.min(Math.atan(0.82 * Math.tan(halb)), 0.53);
  return { x, blick: mix(mix(adam, mensch, 0.4), amRand, breit) };
}

/** So weit (rad) sieht die Kamera zur Seite. */
const halbeBreite = () => Math.atan(Math.tan((m.camera.fov * Math.PI) / 360) * m.camera.aspect);

/** Stellt die Kamera auf die Einstellung name; nach dem Schnitt gleitet sie noch ein Stück (hin). */
function kamera(name, dauer) {
  const r = mkRun;
  if (r.shot !== name) {
    r.shot = name;
    r.shotT = m.game.t;
  }
  const waehlt = name === 'auswahl';
  const s = MK_SHOTS[name === 'ding' && r.run.szene.ding === 'wuerfel' ? 'wuerfel' : waehlt && engesFeld() ? 'auswahlEng' : name];
  const k = smoothstep(0, dauer, m.game.t - r.shotT);
  const x = r.adam.root.position.x;
  r.rahmen.updateWorldMatrix(true, false);
  // (die Hütte steht bis zu 20 m vom Wagen: Steigt die Straße oder biegt sie ab, geht die Kamera mit)
  const ort = (v, px, py, pz) => curvePoint(v.set(x + px, py, pz).applyMatrix4(r.rahmen.matrixWorld));
  const stand = name === 'stand';
  m.setFov(s.fov, s.quer);
  // (im Hochformat ist neben Mini Adam kein Platz, er steht in der Mitte – und tiefer: Oben liegen die Hinweise)
  const quer = smoothstep(0.7, 1.4, m.camera.aspect);
  const heran = s.hin[2] * k * mix(s.hochkant ?? 1, 1, quer);
  if (name === 'gegen') {
    const g = gegenschuss(r.wirt - x, halbeBreite());
    ort(m.camera.position, g.x, s.pos[1], s.pos[2] + heran);
    m.camera.lookAt(ort(L, g.x + 2 * Math.sin(g.blick), s.look[1], s.pos[2] + heran + 2 * Math.cos(g.blick)));
  } else if (s === MK_SHOTS.auswahlEng) {
    const [px, py, pz] = auswahlVon(r, s);
    ort(m.camera.position, px, py, pz + s.hin[2] * k);
    m.camera.lookAt(ort(L, r.versatz * 0.95, s.look[1], s.look[2]));
  } else {
    // (liegen die Waren neben ihm, schaut sie auf eine Stelle zwischen ihm und ihnen, und ihr Bild wird breiter)
    const neben = waehlt ? r.versatz * MK_AUSLAGE.neben : 0;
    ort(m.camera.position, neben + s.pos[0] + s.hin[0] * k, s.pos[1] + s.hin[1] * k, s.pos[2] - (stand ? standNah(x, r.wirt) : 0) + heran);
    m.camera.lookAt(ort(L, stand ? r.wirt - x : neben + s.look[0] * quer, s.look[1], s.look[2]));
  }
  if (waehlt) {
    // Beim Heranfahren brauchen die Schokobananen am rechten Ende des Tresens bis zu vier Grad mehr Platz.
    const drehung = s === MK_SHOTS.auswahl && r.run.laden === MARKT ? 4 * smoothstep(0.16, 1, k) : 0;
    insFreie(s.fov + (s === MK_SHOTS.auswahl ? 3 * r.tiefe : 0), s.quer + s.breiter * Math.abs(r.versatz) + drehung, r.tiefe, r.breit);
  } else m.camera.rotateX((1 - quer) * (s.neigung ?? 0.13));
  // nachts leuchtet die Lampe aus dem Wagen (main.js cabinLight): vom Tresen her, beim Zeigen von vorn
  const l = MK_LICHT[name] || MK_LICHT.tresen;
  ort(m.tesla.cabinLight.userData.woanders, ...l.von);
  ort(m.tesla.cabinLight.target.userData.woanders, ...l.zu);
  if (name !== 'totale' && name !== 'laden') return;
  m.updateCarMatrix();
  P.setFromMatrixPosition(m.carMatrix).applyMatrix4(INV.copy(r.rahmen.matrixWorld).invert());
  m.camera.rotateOnWorldAxis(m.UP_AXIS, wagenSchwenk(x + s.pos[0], s.pos[2], x + s.look[0], s.look[2], halbeBreite(), P.x, P.z));
}

const mix = THREE.MathUtils.lerp;

/** Eine Hand greift zu (x, y, z) im Körper der Figur, mit der Handfläche nach (px, py, pz); k: wie weit. */
function greift(h, x, y, z, k, px, py, pz) {
  h.pos.set(x, y, z);
  h.palm.set(px, py, pz).normalize();
  h.k = k;
}

/**
 * Die Scambetrugstüte in seinen Händen (Phase 'auspacken', seit tp Sekunden): Sie wackelt immer mehr, dann ist sie offen (seit
 * offen Sekunden), das Ding springt oben heraus und landet bei y, z in seinen Händen, und die Tüte fällt auf den Boden.
 */
function auspacken(r, R, tp, offen, y, z) {
  const { ding: tuete, inhalt } = r;
  inhalt.visible = offen > 0;
  if (!offen) {
    if (R.phase !== 'auspacken') return;
    const k = smoothstep(0, 0.15, tp) * (0.05 + (0.11 * tp) / AUSPACKEN.wackelt);
    tuete.rotation.z = k * Math.sin(tp * 31);
    tuete.position.y += 0.1 * k * Math.abs(Math.sin(tp * 15.5));
    return;
  }
  const sprung = clamp(offen / MK_TUETE.raus, 0, 1);
  const da = smoothstep(0, 0.4, sprung);
  // (erst steckt es klein in der Tüte; über ihren Rand hinaus, dann in die Hände)
  const gross = 0.3 + 0.7 * da + 0.16 * Math.sin(Math.PI * sprung);
  inhalt.position.set(0, y + 0.19 * Math.sin(Math.PI * sprung), z);
  inhalt.scale.setScalar(gross);
  inhalt.rotation.z = 0.12 * Math.sin(sprung * Math.PI * 2) * (1 - sprung);
  const fall = Math.max(0, offen - MK_TUETE.fall);
  const boden = -MK_STAND.hoch + 0.004;
  const oben = tuete.position.y;
  const unten = Math.max(boden, oben - 4.9 * fall * fall);
  const weg = clamp((oben - unten) / (oben - boden), 0, 1);
  tuete.position.set(0.02 * weg, unten, mix(tuete.position.z, MK_TUETE.z, Math.sqrt(weg)));
  tuete.rotation.set(0.5 * Math.sin(Math.PI * weg), 0.35 * weg, 0);
}

/** Nach der Welt: Kamera, Figur und Mitbringsel dieses Bilds. Ergebnis: { inside } (Kamera im Cockpit). */
export function mkPlace(dt) {
  const r = mkRun;
  if (r.run.besuch) return erlebnisPlace(r, dt);
  const R = r.run;
  const g = m.game;
  const tp = g.t - R.phaseT;
  if (R.phase === 'einparken' || R.phase === 'ausparken') {
    r.rahmen.visible = false;
    // Beim Rangieren läuft aussteigen noch nicht oder nicht mehr. Die Fahrkamera braucht freie Sicht.
    m.fxState.fade = 0;
    r.inside = playerCam(dt);
    return { inside: r.inside };
  }
  const outside = aussteigen(R.phase, tp, r.tuer);
  r.rahmen.visible = outside;
  if (r.mensch) r.mensch.kunde = outside ? kunde : null;
  if (!outside) {
    r.inside = playerCam(dt);
    return { inside: r.inside };
  }
  r.inside = false;
  m.drone.init = false;
  if (!r.da) waren(r);
  const { szene } = R;
  // (die Waren zur Wahl liegen bis zum Schluss da; was er kauft, bis es ihm jemand reicht)
  const leer = R.phase === 'nichts' || (R.phase === 'ein' && !szene);
  const liegt = leer || R.phase === 'aus' || R.phase === 'wahl';
  if (!liegt && !r.ding) {
    r.ding = r.auslage[R.wahl.zeiger].ding;
    r.ruht = g.t;
  }
  const { adam, ding, karte } = r;
  const S = R.satz;
  const spricht = !!S && S.von !== null && g.t < S.von + S.dur;
  const zeigt = !leer && (R.phase === 'zeigen' || R.phase === 'auspacken' || R.phase === 'ein');
  // seit wann die Scambetrugstüte offen ist (Sekunden), und wie weit er schon hält, was darin war (0 … 1)
  const offen = R.offen ? g.t - R.offen : 0;
  const raus = smoothstep(0.1, 0.45, offen);
  const halt = { ...haltVon(szene?.ding) };
  const drin = R.inhalt && haltVon(R.inhalt.ding);
  // Hände: Am Tresen liegt die eine, die andere redet mit und hält die Karte ans Gerät; danach hält er das Ding mit beiden vor
  // der Brust
  const tisch = MK_STAND.tresen + 0.045 - MK_STAND.hoch;
  const vorn = MK_STAND.z - MK_STAND.kante + 0.02;
  // Die Ware über das Lesegerät heben. Erst nach der Drehung zum Wagen sinken beide Hände auf Brusthöhe.
  const [y, z] = [R.phase === 'gabe' ? 0.535 : 0.42, 0.225];
  const gibt = R.phase === 'gabe';
  const nach = tp - KAUF.zahlt;
  const nimmt = gibt ? smoothstep(0.35, 0.76, nach) : zeigt ? 1 : 0;
  const rede = spricht ? smoothstep(0, 0.35, g.t - S.von) * smoothstep(0, 0.35, S.von + S.dur - g.t) : 0;
  const redet = rede && S.wer === 'adam' ? rede : 0;
  kunde.laut = rede - redet;
  const w = m.worldT * 4.6;
  // Den Stressball beim Zeigen einmal drücken und loslassen. Die Hände gehen mit,
  // der weiche Stern weicht zur Seite der Kamera und nach oben aus.
  const druck = szene?.ding === 'stern' && R.phase === 'zeigen'
    ? smoothstep(0.18, 0.48, tp) * (1 - smoothstep(0.56, 0.86, tp)) : 0;
  const breite = 1 - druck * 0.19;
  const packt = mix(halt.halb * breite, drin?.halb ?? 0, raus);
  // links: erst auf dem Tresen, dann am Ding
  greift(links, mix(-0.13, -packt, nimmt), mix(tisch, y, nimmt), mix(vorn, z, nimmt), 1, nimmt, nimmt - 1 + 0.25 * nimmt, 0.3 - 0.2 * nimmt);
  // Erst hochnehmen, dann über dem Lesefeld senken. Nach dem Piepen nimmt er die Karte zurück,
  // bevor die Ware kommt. Die Karte bleibt bis zum Verstauen an der Hand, auch im Linksverkehr.
  const hebt = gibt ? smoothstep(0, 0.32, tp) * (1 - smoothstep(0.28, 0.56, nach)) : 0;
  const tippt = gibt ? smoothstep(0.29, 0.77, tp) * (1 - smoothstep(0.1, 0.35, nach)) : 0;
  const rx = mix(0.12 + 0.03 * redet, 0.082, tippt);
  const ry = mix(mix(tisch + redet * (0.1 + 0.03 * Math.sin(w)), 0.535, hebt), 0.464, tippt);
  const rz = mix(vorn + redet * 0.02 * Math.cos(w * 0.7) - 0.035 * hebt, 0.258, tippt);
  greift(rechts, mix(rx, packt, nimmt), mix(ry, y, nimmt), mix(rz, z, nimmt), 1, -nimmt - redet * 0.5, (-1 + redet * 0.9) * (1 - nimmt) + 0.25 * nimmt, 0.3 - 0.25 * tippt - 0.2 * nimmt);
  karte.visible = gibt && tp > 0.18 && nach < 0.35;
  r.licht.material.color.setHex(R.bezahlt ? 0x36ff86 : 0xffad37);
  auslegen(r);
  // Blick und Miene: zu dem, mit dem er redet, beim Zeigen erst aufs Ding, dann in die Kamera
  adam.root.rotation.y = zeigt ? 0.1 : Math.PI;
  const miene = R.phase === 'rede' ? `${R.i}` : R.phase + (R.offen ? ' offen' : '') + (liegt && szene ? ' entschieden' : '');
  if (r.miene !== miene) {
    r.miene = miene;
    if (R.phase === 'rede' || R.phase === 'nichts') {
      adam.setMood('happy', 2.4, S?.wer === 'stand' ? 0.4 : 1);
      schau(S?.zu === 'chat' ? KAMERA : [adam.root.position.x - r.wirt, KAMERA[1], MK_STAND.z - MK_STAND.wirt], 14);
    } else if (R.phase === 'wahl') adam.setMood(...(szene ? ['nod'] : ['happy', 2.4, 0.6]));
    else if (R.phase === 'gabe') {
      adam.setMood('nod');
      schau([0.045, 0.39, 0.36], KAUF.gabe);
    } else if (R.phase === 'zeigen') {
      adam.setMood('joy', 3.5);
      schau(VORN, 12);
    } else if (R.phase === 'auspacken' && !R.offen) {
      schau([0, 0.5, 0.3], AUSPACKEN.wackelt);
    } else if (R.phase === 'auspacken') {
      adam.setMood('startled', 0.6, 0.7);
      adam.setMood('joy', 4.5, 1, 0.5);
      schau(VORN, 12);
    }
  }
  if (R.phase === 'gabe' && nimmt > 0) schau([0, 0.42, 0.3], 0.2);
  if (R.phase === 'wahl') musternd(r, tp, spricht);
  // (Weltuhr wie Mini Adam im Wagen: Nach einer Pause rechnet seine Mimik keinen Schritt über die ganze Pause)
  adam.animate(m.worldT, { reach: links, reach2: rechts, talk: spricht && S.wer === 'adam' ? 1 : 0 });
  // Das Mitbringsel reicht ihm jemand über den Tresen, von dort, wo es liegt, und im Bogen über das Lesegerät (die Kamera steht auf
  // der anderen Seite)
  const gereicht = zeigt || (gibt && nach >= 0.35);
  if (gereicht && ding.parent !== adam.body) nimm(r);
  if (gereicht) {
    const da = zeigt ? 1 : smoothstep(0.35, 0.8, nach);
    // (erst hinauf, dann hinüber: So streift es nicht, was auf dem Tresen noch steht)
    const auf = smoothstep(0, 0.6, da);
    const hin = smoothstep(0.25, 1, da);
    // (sein Körper bewegt sich, er nickt gerade, der Platz auf dem Tresen nicht: deshalb erst nach animate)
    adam.body.updateWorldMatrix(true, false);
    r.rahmen.updateWorldMatrix(true, false);
    INV.copy(adam.body.matrixWorld).invert().multiply(r.rahmen.matrixWorld).multiply(r.von).decompose(L, ding.quaternion, ding.scale);
    ding.position.set(mix(L.x, 0, hin), mix(L.y, y - halt.tief, auf) + 0.12 * Math.sin(Math.PI * da), mix(L.z, z + 0.015, hin));
    ding.quaternion.slerp(GERADE, da);
    ding.scale.lerp(EINS, da);
    if (szene.ding === 'stern') ding.scale.multiply(L.set(breite, 1 / Math.sqrt(breite), 1 / Math.sqrt(breite)));
    // was zwei Seiten hat, dreht er einmal um
    if (szene.ding === 'wende' && zeigt) ding.rotation.y = Math.PI * smoothstep(0.9, 1.3, R.phase === 'ein' ? 9 : tp);
  }
  if (r.inhalt) r.inhalt.visible = false;
  if (drin) auspacken(r, R, tp, offen, y - drin.tief, z + 0.015);
  // Einmal im Dunkeln mitzeichnen, gleich nach dem Schnitt: Sonst ruckelt das Bild, wenn die Grafikkarte sie zum ersten Mal
  // sieht – mitten im Bezahlen
  if (R.phase === 'aus' && m.fxState.fade > 0.8) {
    karte.visible = true;
    if (r.inhalt) r.inhalt.visible = true;
  }
  // Kamera: Die Totale ist vorbei, bevor das Menü kommt, sonst verdeckte es im ersten Augenblick ihn und die Waren (Codex, 26.12.2026)
  if (zeigt) kamera('ding', 3.5);
  else if (R.phase === 'gabe') kamera('kasse', KAUF.gabe);
  else if (R.phase === 'aus') kamera(r.erste, 3);
  else if (R.phase === 'wahl') kamera('auswahl', 5);
  else if (leer) kamera('adam', 3);
  else kamera(S.wer === 'stand' ? 'stand' : S.zu === 'chat' ? 'adam' : 'gegen', 3);
  return { inside: false };
}

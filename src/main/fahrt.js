// Die Fahrt durch die XXL-Welt (aus main.js gelöst): eine neue Fahrt im Startort, Strecke, Navi und Horizont je Bild
// fortschreiben, Grenzen der Fahrbahn, Verkehr und Sammelsachen der sichtbaren Autobahn und wer von ihr mit auf unsere
// Straße hinausfährt, Gegenverkehr, und der Autopilot der Prüfstände. Welt, Spiel, Verkehr und die Szenen kommen über
// den Kontext m (scenes/context.js).
import { curveAt } from '../curve.js';
import { autoTarget, autoDrive, AUTO } from '../world/xxl/world.js';
import { CHARGE, chargeOf } from '../world/xxl/charge.js';
import { UnsereStrasse } from '../world/xxl/mitverkehr.js';
import { WagenSprache } from '../world/xxl/wagensprache.js';
import { standSeen } from '../world/xxl/popstand.js';
import { NavModel } from '../map/navroute.js';
import { unproject } from '../map/mapview.js';
import { skyline } from '../map/skyline.js';
import { startNode, startPlace } from '../game/starts.js';
import { chargeRun, chargePlug } from '../scenes/start.js';
import { stopRun, stopReset } from '../scenes/stop.js';
import { tvRun, tvStop } from '../scenes/tv.js';
import { kgRun, kgStop } from '../scenes/kaugummi.js';
import { mkRun, mkStop } from '../scenes/marktkauf.js';
import { m } from '../scenes/context.js';
import { gegenRempler } from '../game/game.js';
import { marktzeit } from '../data-weihnachtsmarkt.js';
import { kalender } from '../world/jahreszeit.js';
import { stelleTag } from '../game/festzeit.js';
import { aussenTemp } from '../game/zustand.js';
import { START_MINUTEN, stelleBreite } from '../game/tageszeit.js';

export const xxlLimits = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, posted: 0, slack: 0, slackR: 0, laneDrift: 0, closing: 0 };
let xxlTrafficFrame = null;
// in welcher Sprache neue Wagen beschriftet sind: der des Lands, in dem sie dazukommen
let wagenSprache = null;
// Navi der XXL-Fahrt (src/map/navroute.js): Lage auf der Karte, Route und Ansage, alles aus xxl.trip; je Fahrt ein Modell
export let xxlNav = null;
// was der Mittelbildschirm davon bekommt (st.nav, src/map/navview.js): Bieter und Gebot im roten Balken kommen vom
// Spiel (WorldNavi.screen), ohne Gebot dessen Texte für Balken (bar) und Kärtchen (wait); die Uhr ist die Reisezeit
// (Game.travelStep), in der navview.js die Ankunft rechnet
export const xxlScreenNav = { model: null, bidder: '', bid: '', bar: '', wait: '', clockMin: 0, visible: false, visited: null };
// und von der Straße für die Spuransicht (st.road, src/cockpit/screen.js)
export const xxlScreenRoad = { lanes: null, extraLane: null, autobahn: true };
/** Neue Fahrt bzw. Titel im Startort startId (game/starts.js): im Titel wartet der Wagen schon in dessen Ladepark. */
export function xxlStart(title) {
  const { xxl, traffic, game } = m;
  const p = game.player;
  // Eine Uhr für den Start. Feste prüfen den echten Tag und die Wahl, das Licht folgt dem Tag der Welt.
  const jetzt = title ? Date.now() : game.streamT;
  const wahl = title ? m.settings?.jahreszeit : game.jahreszeit;
  stelleTag(jetzt, wahl);
  xxl.towns.marktzeit = marktzeit(jetzt, wahl);
  xxl.towns.kalender = title ? kalender(jetzt, wahl) : game.kalender;
  xxl.towns.aussen = title ? aussenTemp(jetzt, 0, xxl.towns.kalender) : game.aussen;
  if (title) xxl.zustandCfg = null;
  xxl.towns.streamNr = title ? 0 : game.streamNr;
  xxl.towns.uhr = title ? (m.settings?.startzeit ?? START_MINUTEN) : game.clock;
  xxl.towns.kamera = m.camera;
  xxl.towns.gaeste = (laden) => game.markt.besuch.gaeste(laden);
  xxl.reset(startNode(m.startId), startPlace(m.startId));
  // am Navi-Ziel bleibt der Wagen am Brunnen stehen, bis das Spiel ihn weiterfahren lässt (BrunnenTV)
  xxl.arrival.hold = !title;
  m.courseTrip = xxl.trip;
  xxlNav = new NavModel(xxl.trip);
  traffic.strasse = new UnsereStrasse(xxl);
  (wagenSprache ??= new WagenSprache(xxl)).reset();
  traffic.spracheBei = m.gegen.spracheBei = (s) => wagenSprache.bei(s);
  traffic.reset();
  m.gegen.reset();
  m.pickups.reset();
  xxlTrafficFrame = null;
  // die Fahrt beginnt im Ladepark des Startorts (die erste am Supercharger in Erlensee): Dort wartet der Wagen schon im Titel
  const atCharger = title && !!chargeOf(xxl.trip.section);
  chargeRun.parked = false;
  // der Ladestopp ganz, nicht nur on und fadeT (Audit 9, Befund ZS2: rev blieb stehen – Rückfahrlicht und -kamera)
  stopReset();
  m.popStand.reset();
  tvStop();
  if (kgRun.on) kgStop();
  if (mkRun.on) mkStop();
  p.x = xxl.trip.x;
  // (ohne Ladepark: mit dem Tempo der Übergabe, charge.js CHARGE.vEnd; Strom gibt danach nur der Spieler)
  p.speed = title ? 0 : CHARGE.vEnd;
  xxl.update(p.s, p.x, 0);
  xxlNav.update(0);
  xxlHorizon(true);
  p.setLimits(xxl.limitsFor(xxlLimits));
  m.scenery.reset();
  // Die ersten Wagen schon vor dem ersten Fahrbild bauen. xxlTrafficFrame merkt sich den Aufbau.
  if (!title && xxl.view) {
    wagenSprache.update(p.s);
    autobahnAbgleichen(p);
  }
  if (atCharger) chargeRun.parked = chargePlug();
}
/**
 * Kurvenschilder der XXL-Fahrt stehen im Rahmen ihres Abschnitts: dessen Scherung für dieses Bild, oder null, solange
 * der Abschnitt nicht gezeichnet wird (eine Autobahn nur als die eine sichtbare, alles andere nach trip.visible).
 * Ohne das stünden die Tafeln einer Kurve hinter der Ausfahrt am Rand der Autobahn, bis man abgebogen ist.
 */
export function xxlSignShear(sec, path) {
  const xxl = m.xxl;
  if (sec.kind === 'ab') {
    const v = xxl.view;
    if (!v || v.frame !== sec.frame) return null;
  } else if (!path || !xxl.trip.visible(sec, path)) return null; // ohne Weg: längst zurückgelassen
  return xxl.shear.get(sec.frame) || null;
}
// Horizont der Gegend (map/skyline.js): neu gerechnet, sobald der Wagen ein Stück weiter ist (Kartenmaß), der Himmel
// führt die Hügelketten dann weich in die neue Form, voraus ganz langsam (sky.js KETTEN_TEMPO)
export const HORIZON = { km: 2.5, n: 180 };
const horizonAt = { x: NaN, y: NaN };
export function xxlHorizon(snap = false) {
  const P = xxlNav.pose;
  const { lat } = unproject(P.x, P.y);
  // Auf dem Straßenband ist der Wagen sofort drüben. Auf der Karte folgt er noch der Überfahrt.
  const sprung = xxlNav.hopPose();
  stelleBreite(sprung ? unproject(sprung.x, sprung.y).lat : lat);
  if (m.DEBUG && window.__MA && window.__MA.skyPsi != null) return;
  const kpu = 111.32 * Math.cos(lat * Math.PI / 180);
  if (!snap && Math.hypot(P.x - horizonAt.x, P.y - horizonAt.y) * kpu < HORIZON.km) return;
  const sk = skyline(P.x, P.y, HORIZON.n);
  if (!sk) return;
  horizonAt.x = P.x;
  horizonAt.y = P.y;
  m.sky.setSkyline(sk, snap, m.xxl.bodenfarbe.jetzt(), !!sprung);
}
/**
 * Läuft gerade eine Szene, die Mini Adams Wagen von außen zeigt (Ladestopp, BrunnenTV, Kaugummiautomat, Marktstand)?
 * Dann ist, wer auf unserer Straße hinter ihm wartet, fort, sobald ihn die Kamera nicht sieht – und gleich, wenn sie
 * mitten in ihm steht: Ihre Einstellungen liegen auch auf der Fahrbahn hinter dem Wagen.
 */
const vonAussen = () => [stopRun, tvRun, kgRun, mkRun].some((r) => r.on && !r.inside);
const szeneSiehtNicht = ({ v }) => {
  const r = v.length / 2 + 1;
  return v.group.position.distanceTo(m.camera.position) < r || !standSeen(v.group, [{ cam: m.camera }], r);
};
const alle = () => true;
let folgeLief = false; // lief schon im Bild davor eine Folge BrunnenTV, von außen gesehen?
/**
 * Eine Folge BrunnenTV hält den Brunnenplatz leer, sonst führe einer durchs Bild oder durch die Kamera. Beginnt sie im
 * Cockpit, springt das Bild auf den Platz (scenes/tv.js: im Schwarzen), und bei BrunnenTV Sport (tvRun.lauf) springt es
 * immer: In diesem Bild verschwinden alle. Sonst gleitet die Kamera der Drohne hinüber: Da verschwindet jeder erst, wenn
 * sie ihn nicht mehr sieht. Ergebnis für Gegenverkehr.folge.
 */
function platzFrei() {
  const laeuft = tvRun.on && !tvRun.inside;
  const sprung = laeuft && !folgeLief && (m.view === 'cockpit' || !!tvRun.lauf);
  folgeLief = laeuft;
  if (!laeuft) return null;
  return sprung ? alle : szeneSiehtNicht;
}
/** Die erste sichtbare Autobahn beim Start füllen, später beim Wechsel des Rahmens. */
function autobahnAbgleichen(p) {
  const { xxl, traffic, pickups, game } = m;
  const v = xxl.view;
  const frame = v ? v.frame : null;
  traffic.end = xxl.abEnd;
  traffic.begin = xxl.abBegin;
  if (frame !== xxlTrafficFrame) {
    // eine andere Autobahn (im Wald gewechselt): ihr Verkehr beginnt neu, die Szenerie wird neu gebaut. Wer am Ende der
    // alten mit über die Rampe hinausgefahren ist, fährt auf unserer Straße weiter (Eigentümer, 24.12.2026)
    xxlTrafficFrame = frame;
    traffic.wechsel();
    pickups.reset();
    m.scenery.wechsel(v, p.s);
    game.dropRoadside();
    if (v && v.role === 'ahead') traffic.populate(p.s, p.speed);
  } else if (xxl.zonesChanged) m.scenery.invalidate(p.s + 1300);
  xxl.zonesChanged = false;
  const sh = v ? xxl.shear.get(v.frame) : null;
  traffic.shear = sh || null;
  traffic.passive = !v || v.role !== 'cur';
  // am Ende der Autobahn fährt ihr Verkehr über dieselbe Rampe hinaus wie der Spieler: dort sieht er ihn weiter
  // (Audit 9, Befund FP3, world/traffic.js rampe)
  traffic.rampe = xxl.trip.onEndRamp(v);
  const bahn = !!sh && !xxl.maskAutobahn;
  traffic.verdeckt = !bahn;
  if (vonAussen()) traffic.hinterFrei(p.s, szeneSiehtNicht);
  traffic.group.visible = bahn || traffic.unterwegs();
  traffic.placeAll(p.s);
  if (sh) pickups.applyShear(sh, p.s);
  pickups.group.visible = bahn;
  game.offAutobahn = !v || v.role !== 'cur';
  // hinter der letzten Ausfahrt ist der Einsatz der Polizei vorbei (traffic.js hinaus): kein Blaulicht, kein Martinshorn
  if (game.policeCar && game.policeCar.weg) game.policeCar = null;
}

/** Einmal pro Bild nach der Bewegung: Strecke und Navi fortschreiben, Grenzen setzen, Verkehr und Sammelsachen einordnen. */
export function xxlStep(p, w, dt, flocken = 0) {
  // (Orte – Gehende, Wasser –, Ankunft an der Säule und Gegenverkehr laufen auf der Weltuhr: Sie steht in der Pause wie
  // die Welt. Audit 9, Befund ZT7, 16.12.2026: mit simT sprangen die Gehenden nach „Weiter“ an eine andere Stelle ihres
  // Wegs, und eine Pause an der Säule zählte als Stillstand zum Laden)
  const { xxl, game, worldT } = m;
  xxl.towns.uhr = m.state === 'title' ? (m.settings?.startzeit ?? START_MINUTEN) : game.clock;
  xxl.towns.spiegel = m.shownInside; // (nur das Cockpit hat einen Rückspiegel)
  xxl.update(p.s, p.x, w, p.speed, worldT, flocken);
  wagenSprache.update(p.s);
  xxlNav.update(dt);
  xxlHorizon();
  p.setLimits(xxl.limitsFor(xxlLimits));
  autobahnAbgleichen(p);
  // Gegenverkehr abseits der Autobahn: Ein Rempler zählt nur im Spiel (wer in die Gegenspur gerät, Game.onCrash), im
  // Abspann trennt er nur (gegenRempler – sonst rollte der Tesla durch den Entgegenkommenden, Audit 11, R9-V1)
  m.gegen.platz = xxl.trip.section?.kind === 'stadt' && (tvRun.on || mkRun.on || kgRun.on);
  m.gegen.folge = platzFrei();
  const gev = m.gegen.update(dt, xxl.trip, p, xxl.shear, worldT);
  gegenRempler(game, p, gev, m.state === 'drive' && game.running);
}
/**
 * Autopilot zum Prüfen (?debug, __MA.xxl.auto): folgt dem Navi, hält Spur und Tempo, lenkt in den Kurven mit. Ohne
 * pedale lenkt er nur, Strom und Bremse bleiben die der Eingabe (__MA.xxl.auto = 'lenken', die Pedal-Probe).
 */
export function xxlAuto(p, ctl, pedale = true) {
  const { xxl, game } = m;
  const { throttle, brake } = ctl;
  let k = 0;
  for (let d = 0; d <= AUTO.ahead; d += 20) k = Math.max(k, Math.abs(curveAt(d).k));
  // (in einer Baustelle mitten durch die Gasse und mit ihren 80: game/baustelle.js)
  autoDrive(ctl, p, game.bau.steer(autoTarget(xxl.trip, xxl.choice), p.s), Math.min(xxlLimits.vmax, game.bau.zoneLimit(p.s)), k);
  if (!pedale) {
    ctl.throttle = throttle;
    ctl.brake = brake;
  } else {
    // Wer auch die Pedale dem Autopiloten übergibt, übergibt sie ganz, einschließlich der kurzen Tipps.
    ctl.gasKey = ctl.brakeKey = false;
    ctl.gasTrigger = ctl.brakeTrigger = 0;
    ctl.pedalLog = null;
  }
}

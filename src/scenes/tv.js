// BrunnenTV am Navi-Ziel: Einstellungen, Megafon, Album-Standbild – aus main.js gelöst. Was die Folge vom Spiel
// braucht, holt sie über den Szenen-Kontext m (scenes/context.js).
import * as THREE from 'three';
import { TV, ONE_SIDED, FINALE_PLAN, brunnenSeite, brunnenSpitzen, brunnenSteine, dollyFor, megaphoneAt, schnittFolgen, shotAt, shotPose, lookAt as tvLookAt, tvShots, tvPlan, walteWo, windowAt } from '../world/xxl/brunnentv.js';
import { goalKind } from '../world/kit/layout.js';
import { places } from '../map/graph.js';
import { buildHandMegaphone } from '../models/megaphone.js';
import { clamp, smoothstep } from '../util.js';
import { standSeen } from '../world/xxl/popstand.js';
import { makeRegenbogen } from '../world/xxl/regenbogen.js';
import { m } from './context.js';
import { SPORT } from '../game/rubriken.js';
import { laufStart, laufBild } from './brunnenlauf.js';
import { spezialFx, spezialFxStop } from './spezial-fx.js';
import { ERZAEHLUNG } from '../game/finale.js';
import { zierPlan } from '../world/kit/brunnen-zier.js';

// Staffelfinale (finale.js): die Abschnitte der Folge (brunnentv.js FINALE_PLAN) – und dazu die Einstellungen der Erzählung
const FINALE_CAMS = [...new Set(ERZAEHLUNG.map((s) => s.cam))];

// --- BrunnenTV am Navi-Ziel (world/xxl/brunnentv.js TV, Game.startBrunnenTV) ----------------------------------------
// Der Wagen steht neben dem Brunnen, das Spiel läuft weiter und führt die Zeit der Folge (Sätze, Chat, OMI). Hier
// gehen das Fahrerfenster herunter und wieder hoch, Mini Adam hebt das Megafon (das vom Beifahrersitz, gebaut bei der
// ersten Folge) an den Mund und schaut zum Brunnen, und Kameras im Rahmen des Wagens zeigen die Folge (tvShots): nur
// kurz Mini Adam mit dem Megafon am Fenster („Fenster“ oder „Profil“), nach seiner Eröffnung nur noch der Brunnen auf
// Augenhöhe (Heran, Kreis, Aufblick …, dann der Schwenk um ihn oder der Gegenschwenk) – Wagen und Mini Adam sind dann
// nicht mehr im Bild, wie im echten BrunnenTV (seit 17.12.2026). Von der Drohne gleitet die Kamera in die erste, aus dem Cockpit wird kurz
// abgeblendet; zurück zur Kamera des Spielers geht es am Ende mit kurzem Abblenden. Überspringen lässt sich die Folge
// nicht (brunnentv.js): Tasten, Tipps aufs Bild und Gamepad-Knöpfe ändern an ihr nichts, sie endet bei TV.end, und der
// Spieler fährt los, wo er steht (Fenster zu, Megafon zurück).
// tv: game.tv, f: Mitte des Brunnens im Rahmen des Wagens, dreh: seine Drehung darin (0: Vorderseite nach hinten),
// shots: die drei Kameras, prop: das Megafon in der Hand,
// inside: Kamera im Cockpit, from / fromLook: Kamera beim Halt, seite: durch welches Fenster (1 Fahrer, −1 Beifahrer:
// der Brunnen liegt auf dessen Seite, im Linksverkehr – brunnenSeite)
export const tvRun = {
  on: false, tv: null, lauf: null, plan: null, f: new THREE.Vector3(), dreh: 0, shots: null, prop: null, inside: false, seite: 1,
  from: new THREE.Vector3(), fromLook: new THREE.Vector3(), pose: { pos: [0, 0, 0], look: [0, 0, 0] },
};
export const tvM = new THREE.Matrix4();
/** Meldet die Folge beim Spiel und am Bild an (main.js, einmal beim Laden). */
export function hookTv() {
  // Route des Abspanns: jede Marke (Folge, Ladestopp) liegt dort, wo das Navi den Wagen gerade zeigt
  m.game.onRouteMark = (mark) => {
    if (!m.xxlNav) return;
    mark.x = m.xxlNav.pose.x;
    mark.y = m.xxlNav.pose.y;
  };
  // (die Folge steht schon im Album, game.startBrunnenTV: sofort speichern, auch wenn der Stream gleich abbricht – wie
  // jeder Schreibvorgang über tabs, das vorher neu liest und zusammenführt, main/tabs.js write)
  m.game.onBrunnenTV = (e) => {
    m.tabs.write();
    tvBegin(e);
  };
}

/** Game.onBrunnenTV: Der Wagen steht am Brunnen. Ohne Brunnen der Welt (Prüfstand) läuft der Fahrplan ohne Bild. */
export function tvBegin(e) {
  const q = e.fountain;
  if (!q || !q.world) return;
  const r = tvRun;
  m.updateCarMatrix();
  // Mitte des Brunnens im Rahmen des haltenden Wagens (er steht still, also bleibt sie dort) und wohin seine Vorderseite
  // zeigt: zum Haltepunkt – steht der Wagen ein paar Meter davor oder dahinter, an ihm vorbei
  r.f.set(q.world.x, 0, q.world.z).applyMatrix4(tvM.copy(m.carMatrix).invert());
  const front = m.tmpV.set(Math.sin(q.world.yaw), 0, Math.cos(q.world.yaw)).transformDirection(tvM);
  r.dreh = Math.atan2(front.x, front.z);
  // fürs Standbild und die Kameras: Radius der Insel und Maße des Brunnens (r, h seines Bausteins)
  const fi = q.object ? q.object.userData.info : null;
  const pl = places[e.place];
  const key = pl ? pl.key : '';
  const oneSided = !!fi?.oneSided || (!!pl && ONE_SIDED.has(goalKind(pl)));
  // die Kamerafahrten dieser Folge (fest für Folge und Ort, nie fast dieselben wie eben)
  r.plan = tvPlan(e.n, key, r.plan);
  // Wo ist Walte? Er steht am Rand der Brunnen-Kamera (city.js group.walte): in seiner Folge läuft sie ab dem Ruf
  if (e.walte) r.plan = { ...r.plan, c: 'brunnen', d: 'brunnen' };
  // das Staffelfinale hat feste Abschnitte und für seine Erzählung eigene Einstellungen (finaleCam)
  const fin = !!(m.game.tv && m.game.tv.fin);
  if (fin) r.plan = { ...FINALE_PLAN };
  // (Laternen und Pfosten der Zierden: Der Schwenk fährt an ihnen vorbei, nicht hinter ihnen her)
  const posts = fi && fi.pass ? zierPlan(fi.pass) : null;
  r.seite = brunnenSeite(r.f.x, m.tesla.root.scale.x);
  const bau = fi && fi.r > 0 ? { r: fi.r, h: fi.h, spitzen: brunnenSpitzen(q.object, fi.r), zustand: q.object.userData.zustand } : {};
  r.shots = tvShots({ x: r.f.x, z: r.f.z }, q.r, { ...bau, dreh: r.dreh, oneSided, posts, seite: r.seite }, r.plan, fin ? FINALE_CAMS : []);
  Object.assign(r, { on: true, tv: e, inside: m.view === 'cockpit', picDone: false, isl: q.r, fi: { ...fi, ...bau } });
  // Sport beginnt direkt auf dem Platz, unabhängig von der vorherigen Kamera.
  if (m.game.tv?.rubrik === SPORT) {
    r.lauf = laufStart();
    m.tesla.setWindow(0);
    m.tesla.adam.root.visible = false;
    r.inside = false;
  }
  r.from.copy(m.camera.position);
  m.camera.getWorldDirection(r.fromLook).multiplyScalar(20).add(m.camera.position);
  if (!r.prop && !r.lauf) {
    r.prop = buildHandMegaphone();
    m.tesla.adam.holdMegaphone(r.prop);
    // die Figur der Facecam hält ihr eigenes (gerades) Megafon: Beide zeigen dasselbe
    m.facecam.adam.holdMegaphone(buildHandMegaphone({ curved: false }));
  }
  // Auf welcher Seite des Wagens liegt der Brunnen? Der Wagen hat sein Fahrerfenster links (−x), im Linksverkehr ist er
  // zurückgespiegelt (main.js setSpiegel, scale.x = −1) und sein Fahrerfenster liegt in der Simulation rechts – der
  // Brunnen auf der Insel links steht dann auf der Seite des Beifahrers. Dann geht dessen Fenster herunter, und Mini
  // Adam ruft mit dem Megafon dort hinaus (r.seite −1; sonst 1, das Fahrerfenster). (Der Besitzer, 20.12.2026: „Wenn der
  // Brunnen auf der Seite des Beifahrers ist, muss das Fenster auf der Beifahrerseite runter und Mini Adam ruft mit dem
  // Megafon aus der Beifahrerseite raus.“ – R51 F1: der Brunnenplatz bleibt, wo er ist.)
  // Mini Adam schaut zum Brunnen (Körperkoordinaten: +x zum Fahrerfenster, +z nach vorn; im Rahmen seines Wagens)
  const fx = r.f.x * Math.sign(m.tesla.root.scale.x);
  if (!r.lauf) m.adamDo((a) => a.lookAt([-fx, 0.85, -r.f.z], TV.look.off[0]));
  // Wo ist Walte? (memes.js folgeStart): Heute steht er halb hinter dem Brunnen (city.js group.walte), an einem Platz, an
  // dem ihn die Kamera auch zeigt (die Plätze stehen im Ortsplan, gemessen wird im Rahmen des Brunnens)
  r.walte = (e.walte && e.town && e.town.group && e.town.group.walte) || null;
  if (r.walte) {
    const brunnen = e.town.plan.fountains[0];
    const plaetze = e.town.plan.walte;
    if (brunnen && q.object && r.shots.brunnen) {
      const [sn, cs] = [Math.sin(q.heading), Math.cos(q.heading)];
      const beimBrunnen = plaetze.map(([x, , z]) => [(x - brunnen.x) * cs - (z - brunnen.z) * sn, (x - brunnen.x) * sn + (z - brunnen.z) * cs]);
      const { i } = walteWo(r.shots.brunnen, { x: r.f.x, z: r.f.z }, r.dreh, beimBrunnen, brunnenSteine(q.object), window.innerWidth / window.innerHeight);
      r.walte.position.fromArray(plaetze[i]);
    }
    r.walte.visible = true;
  }
  // Zeigt die Wertung einen Regenbogen (game/wertung.js), steht er im Sprühnebel über dem Becken (regenbogen.js)
  const w = m.game.tv && m.game.tv.wertung;
  bogenWeg();
  if (w && w.regenbogen) {
    r.bogen = makeRegenbogen(w.spritz);
    r.bogen.position.set(q.world.x, q.world.y + (fi && fi.water > 0 ? fi.water : 0.5), q.world.z);
    r.bogen.userData.set(0);
    m.scene.add(r.bogen);
  }
}

/** Der Regenbogen der Folge verschwindet (Ende der Folge, neue Folge). */
function bogenWeg() {
  const b = tvRun.bogen;
  if (!b) return;
  b.removeFromParent();
  b.userData.dispose();
  tvRun.bogen = null;
}

/** Nach game.update: Ist die Folge vorbei (ihr Fahrplan zu Ende), übernimmt der Spieler, wo er steht. */
export function tvTick() {
  const r = tvRun;
  if (m.game.tv && m.game.running && !m.game.over) return;
  // endet der Stream mitten in der Folge, bekommt das Album ihr Standbild jetzt (der Wagen steht noch am Brunnen)
  if (r.on && !r.picDone && m.game.over) {
    r.picDone = true;
    m.takeAlbumShot(r);
  }
  tvStop();
}

/** Fenster zu, Megafon zurück auf den Sitz, Szene aus (auch bei einer neuen Fahrt). */
/** Hupe während der Folge (main.js): Ist Walte gerade im Bild, ist er gefunden (memes.js walteSeen, einmal je Folge). */
export function tvHorn() {
  if (tvRun.walteView) m.game.memes.walteSeen();
}

export function tvStop() {
  // (die Folge, ihre Kameras und die Kamera im Cockpit auch – wie nach dem Laden; der Plan bleibt: die nächste Folge
  // wählt andere Fahrten als diese, tvPlan. Audit 9, Befund ZS2, 16.12.2026)
  // Sport endet schwarz. Auch bei einem Abbruch darf die Blende nicht in die nächste Szene reichen.
  if (tvRun.on) m.fxState.fade = 0;
  if (tvRun.lauf) {
    tvRun.lauf.removeFromParent();
    m.tesla.adam.root.visible = true;
  }
  Object.assign(tvRun, { on: false, tv: null, lauf: null, dreh: 0, shots: null, inside: false, seite: 1 });
  spezialFxStop();
  bogenWeg();
  if (tvRun.walte) tvRun.walte.visible = false;
  tvRun.walte = null;
  tvRun.walteView = false;
  m.tesla.setWindow(0);
  m.tesla.seatMegaphone(true);
  if (tvRun.prop) tvRun.prop.visible = false;
}

// Beim Ruf sieht man den ganzen Brunnen in der vorgesehenen Einstellung, auch mit Walte. Die Runde läuft weiter.
export function tvKamera(t) {
  if (tvRun.lauf && (t < TV.cams.mitte || t >= TV.nomi)) return 'lauf';
  return shotAt(t, tvRun.shots);
}

// Der Schwenk hält die Spitze im Bild. Bei hohen Fontänen (Halle, Hamburg) verschwand dadurch
// das Becken beim Ruf. Den unteren Bildrand bis zum Boden öffnen, der obere bleibt wo er ist.
// shotPose schreibt für jedes Bild eine neue Blickrichtung, der Plan der Folge bleibt unverändert.
function sportWinkel({ pos, look }, fov) {
  const d = Math.hypot(pos[0] - look[0], pos[2] - look[2]);
  const mitte = Math.atan2(look[1] - pos[1], d);
  const halb = THREE.MathUtils.degToRad(fov / 2);
  const unten = Math.atan2(-pos[1], d);
  if (mitte - halb > unten) {
    const oben = mitte + halb;
    look[1] = pos[1] + d * Math.tan((oben + unten) / 2);
    return THREE.MathUtils.radToDeg(oben - unten);
  }
  return fov;
}

/** Nach der Welt: Fenster, Megafon und Kamera dieses Bilds. Ergebnis: { inside, look, megafon } für Mini Adam. */
export function tvPlace(dt) {
  const r = tvRun;
  // (die sichtbare Zeit: im Staffelfinale steht sie still, solange Herr Schönnbrun erzählt – dann zeigt finaleCam das Bild)
  const t = m.game.tvVisT();
  const fc = m.game.finaleCam();
  m.updateCarMatrix();
  if (!r.lauf) m.tesla.setWindow(windowAt(t), r.seite);
  const mk = megaphoneAt(t);
  const ck = m.view === 'cockpit';
  let fade = 0;
  let inside = false;
  const S = r.shots;
  // die Kamera gehört nur auf den Brunnen: Nach der Eröffnung (oder mitten in der Regel) schneidet sie vom Fenster weg
  // (game/eroeffnung.js KAMERA; auch im Staffelfinale)
  schnittFolgen(S, m.game.tv);
  const shot = tvKamera(t);
  // die erste Einstellung der Folge (dorthin gleitet die Drohne, aus dem Cockpit wird abgeblendet) und die letzte
  const first = S.seq[0][2];
  const lastS = S[S.seq[S.seq.length - 1][2]];
  // hochkant fährt jede Kamera etwas zurück, damit Wagen und Brunnen ins schmale Bild passen (dollyFor)
  const aspect = window.innerWidth / window.innerHeight;
  if (r.lauf) {
    laufBild(r, t);
    if (shot !== 'lauf') {
      const s = S[shot];
      shotPose(s, t, r.pose, dollyFor(aspect, s.dolly));
      const fov = sportWinkel(r.pose, s.fov);
      m.camera.position.fromArray(r.pose.pos).applyMatrix4(m.carMatrix);
      m.camera.lookAt(m.tmpV2.fromArray(r.pose.look).applyMatrix4(m.carMatrix));
      m.setFov(fov);
    }
    fade = 1 - smoothstep(0, TV.fade, t) + smoothstep(TV.end - TV.fade, TV.end, t);
    m.drone.init = false;
  } else if (shot === first && ck && t < TV.fade) {
    // aus dem Cockpit: erst abblenden, dann steht die Totale da
    m.cockpit.placeCamera(m.camera, m.carMatrix, m.simT, 0, 0, dt);
    m.setFov(58);
    inside = true;
    fade = t / TV.fade;
  } else if (fc && S[fc.name]) {
    // Erzählung des Staffelfinales: jede Einstellung fährt ihre Bahn in der Länge ihres Satzes
    const s = { ...S[fc.name], t: [0, Math.max(0.5, fc.d)] };
    shotPose(s, fc.u, r.pose, dollyFor(aspect, s.dolly));
    m.camera.position.fromArray(r.pose.pos).applyMatrix4(m.carMatrix);
    m.camera.lookAt(m.tmpV2.fromArray(r.pose.look).applyMatrix4(m.carMatrix));
    m.setFov(s.fov);
  } else if (shot !== 'zurueck') {
    const s = S[shot];
    shotPose(s, t, r.pose, dollyFor(aspect, s.dolly));
    m.tmpV.fromArray(r.pose.pos).applyMatrix4(m.carMatrix);
    m.tmpV2.fromArray(r.pose.look).applyMatrix4(m.carMatrix);
    if (shot === first && !ck) {
      // von der Drohne gleitet die Kamera in die erste Einstellung
      const k = smoothstep(0, TV.card, t);
      m.tmpV.lerpVectors(r.from, m.tmpV, k);
      m.tmpV2.lerpVectors(r.fromLook, m.tmpV2, k);
    }
    m.camera.position.copy(m.tmpV);
    m.camera.lookAt(m.tmpV2);
    m.setFov(s.fov);
    if (shot === first && ck) fade = 1 - (t - TV.fade) / TV.fade;
  } else {
    // zurück zur Kamera des Spielers: kurz abblenden (aus der letzten Einstellung), dann steht seine Kamera da (Cockpit
    // oder Drohne hinter dem Wagen) und blendet auf – ein Gleiten von der Brunnen-Kamera vorn zur Drohne hinten führte
    // quer über den Wagen
    const sw = TV.back[0] + TV.fade;
    if (t < sw) {
      shotPose(lastS, TV.back[0], r.pose, dollyFor(aspect, lastS.dolly));
      m.camera.position.fromArray(r.pose.pos).applyMatrix4(m.carMatrix);
      m.camera.lookAt(m.tmpV2.fromArray(r.pose.look).applyMatrix4(m.carMatrix));
      m.setFov(lastS.fov);
      fade = (t - TV.back[0]) / TV.fade;
      m.drone.init = false;
    } else {
      if (ck) {
        m.cockpit.placeCamera(m.camera, m.carMatrix, m.simT, 0, 0, dt);
        m.setFov(58);
        inside = true;
      } else m.placeDrone(dt, 'follow');
      fade = 1 - (t - sw) / (TV.back[1] - sw);
    }
  }
  m.fxState.fade = clamp(fade, 0, 1);
  r.inside = inside;
  // der Regenbogen: zur Kamera gedreht (nur um die Senkrechte), blendet nach der Bauchbinde ein und zum Schluss aus
  if (r.bogen) {
    r.bogen.rotation.set(0, Math.atan2(m.camera.position.x - r.bogen.position.x, m.camera.position.z - r.bogen.position.z), 0);
    r.bogen.userData.set(0.78 * smoothstep(TV.card, TV.card + 1.5, t) * (1 - smoothstep(TV.back[0] - 0.6, TV.back[0], t)));
  }
  // Walte im Bild der Brunnen-Kamera (nicht im Abblenden): Wer ihn jetzt entdeckt und hupt, hat ihn gefunden (tvHorn)
  r.walteView = !!(r.walte && shot === 'brunnen' && fade < 0.5 && standSeen(r.walte, [{ cam: m.camera, far: 60 }]));
  // Spezialfolgen: Wasserspiel und Stickstoffnebel (spezial-fx.js)
  spezialFx(r, t);
  // das Megafon vom Beifahrersitz ist in seiner Hand
  m.tesla.seatMegaphone(!m.tesla.adam.megaphoneShown);
  // das Standbild fürs Album mit eigener Kamera
  if (!r.picDone && t >= m.ALBUM_PIC.t) {
    r.picDone = true;
    m.takeAlbumShot(r);
  }
  // (Kopf zum offenen Fenster: zum des Beifahrers andersherum, das Megafon in der Hand zu dieser Seite)
  if (r.lauf) return { inside: false, look: 0, megafon: 0, megaSeite: r.seite };
  return { inside, look: tvLookAt(t) * r.seite, megafon: mk, megaSeite: r.seite };
}

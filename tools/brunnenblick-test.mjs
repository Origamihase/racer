// Was man bei BrunnenTV wirklich im Bild sieht, durch die echte Szene (scenes/tv.js tvBegin, tvPlace, kameras.js setFov),
// mit dem gebauten Wagen, der echten Figur und dem gebauten Brunnen, in vier Bildformaten.
//   1. Mini Adams Gruß („Fenster“ und „Profil“, durchs Fenster des Fahrers und im Linksverkehr des Beifahrers): Augen,
//      Nase und Mund sind im Bild, und keine Säule, kein Holm und kein getöntes Glas steht davor, sein Kopf ist fast ganz
//      zu sehen. Geschnitten werden die Dreiecke des Wagens. (Fehlersuche 30.12.2026: „Profil“ zeigte in jeder zweiten
//      Folge nur den halben Kopf hinter der B-Säule, im Linksverkehr lief die A-Säule quer über das Gesicht.)
//   2. „Schöner Brunnen!“: Das Becken ist beim Ruf im Bild und bleibt es, über 6,5 m hoch auch die Spitze, wo beides
//      ohne Verzerrung hineinpasst, der Wagen nie. Der Blick geht ruhig dorthin, ohne Sprung. (Bis dahin füllte in
//      Hamburg, Hannover, Halle an der Saale und Genf ein Stück Wassersäule das Bild.) Dass an niedrigeren Brunnen beim
//      Heranfahren eine Figur vorn am Becken oben hinausragt, zählt hier nicht.
//   3. Stickstoff: Kein Bausch des Nebels steckt im Stein oder im Pflaster. (Bis dahin war er dort wie mit dem Lineal
//      abgeschnitten.)
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three';
import { installHud } from './lib/fakedom.mjs';

installHud();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { allPasses } = await import('../src/world/kit/brunnenpass.js');
const { applyZustand } = await import('../src/world/kit/brunnen-zustand.js');
const { TROCKEN } = await import('../src/game/zustand.js');
const { places } = await import('../src/map/graph.js');
const { linksIn } = await import('../src/map/linksverkehr.js');
const { WAY } = await import('../src/game/parts/ziel.js');
const { J, PROFILES } = await import('../src/game/trip.js');
const { squareOf, squareXmin, ZIEL_FENSTER, brunnenRadius } = await import('../src/world/xxl/plan.js');
const { SCHNITT, TV, carOff, tvPlan } = await import('../src/world/xxl/brunnentv.js');
const { buildTesla } = await import('../src/models/tesla.js');
const { setSceneContext } = await import('../src/scenes/context.js');
const { tvBegin, tvKamera, tvPlace, tvRun, tvStop } = await import('../src/scenes/tv.js');
const { carMatrix, setFov, updateCarMatrix, tmpV, tmpV2 } = await import('../src/main/kameras.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 30 || process.env.ALLF) console.error('FEHLER: ' + msg);
};
const GRAD = 180 / Math.PI;
const FORMATE = { quer: [1280, 720], handy: [844, 390], breit: [2560, 1080], hochkant: [390, 844] };
const noop = () => {};
let t = 0;
const scene = new Scene();
const kamera = new PerspectiveCamera(50, 16 / 9, 0.1, 3200);
const tesla = buildTesla();
scene.add(tesla.root);
const { adam } = tesla;
const player = { s: 502, x: 9, yaw: 0 };
const game = { player, running: true, tvVisT: () => t, finaleCam: () => null };
const m = {
  game, scene, view: 'drone', camera: kamera, carMatrix, updateCarMatrix, tmpV, tmpV2, setFov, tesla, drone: {}, fxState: {}, cockpit: { root: new Group() },
  facecam: { adam: { holdMegaphone: noop } }, adamDo: (f) => f(adam), placeDrone: noop, ALBUM_PIC: { t: 6 }, takeAlbumShot: noop,
};
setSceneContext(m);
const { fountains } = createCityKit(W);
const format = (name) => ([window.innerWidth, window.innerHeight] = FORMATE[name]);
/** Der Platz des Orts p mit gebautem Brunnen, dz Meter neben dem Haltepunkt, x: Spur des Wagens. */
function platz(p, zustand = null) {
  const sq = squareOf({ kind: 'stadt', place: p.i, spotS: 500 });
  const object = fountains.forPlace(allPasses().get(p.key), p.key, brunnenRadius(sq));
  if (zustand) applyZustand(object, zustand, fountains.core, sq.r);
  return { sq, object };
}
function beginne(p, { sq, object }, n, { dz = 0, x = J.L0, schnitt } = {}) {
  player.x = x;
  tesla.root.scale.x = linksIn(p.cc) ? -1 : 1;
  game.tv = { rubrik: null, schnitt };
  tvBegin({ place: p.i, n, fountain: { r: sq.r, object, world: { x: sq.x, y: 0, z: sq.stop - sq.s + dz, yaw: sq.heading } } });
}
/** Die erste Folge, deren Plan die gesuchten Einstellungen hat. */
function folge(p, will) {
  for (let n = 1; n < 400; n++) {
    const plan = tvPlan(n, p.key, null);
    if (Object.entries(will).every(([k, v]) => plan[k] === v)) return n;
  }
  throw new Error(`${p.name}: keine Folge mit ${JSON.stringify(will)}`);
}
const v = new Vector3();
const bild = (q) => {
  kamera.updateMatrixWorld();
  return v.copy(q).project(kamera);
};

// --- 1. Mini Adams Gruß ----------------------------------------------------------------------------------------------
const figur = new Set();
adam.root.traverse((o) => figur.add(o));
const strahl = new Raycaster();
/** Alles vom Wagen, was zwischen Kamera und Kopf stehen kann, als zwei Netze in der Welt: Blech und Innenraum, Glas. */
function kabine() {
  const ecken = [[], []];
  const tuer = [];
  tesla.root.updateMatrixWorld(true);
  tesla.root.traverseVisible((o) => {
    if (!o.isMesh || figur.has(o) || o.material.colorWrite === false) return;
    const { position: P, tuer: T } = o.geometry.attributes;
    const I = o.geometry.index;
    for (let i = 0, n = I ? I.count : P.count; i < n; i += 3) {
      const dreieck = [0, 1, 2].map((j) => new Vector3().fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(tesla.root.matrixWorld.clone().invert().multiply(o.matrixWorld)));
      if (dreieck.every((q) => q.y < 0.8) || dreieck.every((q) => q.z > 1.2) || dreieck.every((q) => q.z < -1.8)) continue;
      ecken[T ? 1 : 0].push(...dreieck.flatMap((q) => q.toArray()));
      if (T) tuer.push(T.getX(I ? I.getX(i) : i));
    }
  });
  const netz = (e) => new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(e), 3)), new MeshBasicMaterial({ side: DoubleSide }));
  return { blech: netz(ecken[0]), glas: netz(ecken[1]), tuer };
}
const { blech, glas, tuer } = kabine();
/** Sieht die Kamera den Punkt q (Welt)? Offen ist das Fenster nur über der Oberkante seiner Scheibe (tesla.js setWindow). */
function frei(q) {
  const weit = v.copy(q).sub(kamera.position).length();
  strahl.set(kamera.position, v.normalize());
  strahl.far = weit - 0.004;
  if (strahl.intersectObject(blech).length) return false;
  let offen = null;
  tesla.root.traverse((o) => (offen ??= o.material?.userData?.win?.value));
  return strahl.intersectObject(glas).every((h) => {
    const p = tesla.root.worldToLocal(h.point);
    return offen && tuer[h.faceIndex] > 0.5 && p.x * offen.y > 0 && p.y > offen.x;
  });
}
// Punkte im Gesicht, im Rahmen des Kopfs: Augen, Nasenspitze (der vorderste Punkt unter den Augen), Mund
const augen = adam.eyes.geometry.attributes.position;
const haupt = adam.head.getObjectByName('headMesh');
const gesicht = { 'das linke Auge': new Vector3(0, 0, -1), 'das rechte Auge': new Vector3(0, 0, -1), 'die Nase': new Vector3(0, 0, -1), 'der Mund': adam.jaw.position.clone() };
for (let i = 0; i < augen.count; i++) {
  const q = new Vector3().fromBufferAttribute(augen, i);
  const auge = gesicht[q.x < 0 ? 'das linke Auge' : 'das rechte Auge'];
  if (q.z > auge.z) auge.copy(q);
}
const punkte = [];
{
  const P = haupt.geometry.attributes.position;
  const N = haupt.geometry.attributes.normal;
  const hoch = gesicht['das linke Auge'].y - 0.02;
  for (let i = 0; i < P.count; i++) {
    const q = new Vector3().fromBufferAttribute(P, i);
    if (q.y < hoch && q.z > gesicht['die Nase'].z) gesicht['die Nase'].copy(q);
    if (i % Math.ceil(P.count / 200) === 0) punkte.push([q, new Vector3().fromBufferAttribute(N, i)]);
  }
}
const gruss = { bilder: 0, kopf: 1, seiten: new Set() };
let uhr = 0;
const orte = ['Würzburg', 'Hamburg', 'Mainz', 'Paris', 'London', 'Dublin', 'Valletta', 'Tokio', 'Kapstadt'].map((n) => places.find((p) => p.name === n));
for (const p of orte) {
  const wo = platz(p);
  for (const a of ['fenster', 'profil']) {
    for (const [dz, schnitt] of [[0, undefined], [ZIEL_FENSTER.after, SCHNITT[1]], [-WAY.before, SCHNITT[1]]]) {
      tvStop();
      tvRun.plan = null;
      beginne(p, wo, folge(p, { a }), { dz, schnitt });
      const ende = schnitt ?? TV.cams.fenster;
      gruss.seiten.add(`${a} ${tvRun.seite}`);
      for (let i = 0; i / 30 < ende; i++) {
        t = i / 30;
        format('quer');
        const { megafon, megaSeite, look } = tvPlace(1 / 30);
        adam.animate((uhr += 1 / 30), { megafon, megaSeite, look, talk: t > TV.line ? 0.6 : 0 });
        // (ab der Bauchbinde ist die Kamera da und das Fenster offen; danach genügt jede halbe Sekunde)
        if (t < 1.35 || i % 15 !== 11) continue;
        gruss.bilder++;
        tesla.root.updateMatrixWorld(true);
        const im = `${p.name}, „${a}“ ${dz} m neben dem Haltepunkt bei ${t.toFixed(1)} s`;
        blech.matrixWorld.copy(tesla.root.matrixWorld);
        glas.matrixWorld.copy(tesla.root.matrixWorld);
        for (const [was, q] of Object.entries(gesicht)) ok(frei(adam.head.localToWorld(q.clone())), `${im}: Vor Mini Adams Gesicht steht der Wagen, ${was} ist verdeckt`);
        const vorn = punkte.map(([q, n]) => [adam.head.localToWorld(q.clone()), n]).filter(([q, n]) => new Vector3().copy(n).transformDirection(haupt.matrixWorld).dot(v.copy(kamera.position).sub(q)) > 0);
        const anteil = vorn.filter(([q]) => frei(q)).length / vorn.length;
        gruss.kopf = Math.min(gruss.kopf, anteil);
        ok(vorn.length > 40 && anteil > 0.88, `${im}: Von Mini Adams Kopf sieht man nur ${(anteil * 100).toFixed(0)} %`);
        for (const f of Object.keys(FORMATE)) {
          format(f);
          tvPlace(0);
          for (const [was, q] of Object.entries(gesicht)) {
            const { x, y } = bild(adam.head.localToWorld(q.clone()));
            ok(Math.abs(x) < 0.85 && Math.abs(y) < 0.85, `${im}, ${f}: ${was} liegt außerhalb des Bilds (${x.toFixed(2)}, ${y.toFixed(2)})`);
          }
        }
      }
    }
  }
  tvStop();
  wo.object.userData.unref?.();
}
ok(gruss.seiten.size === 4 && gruss.bilder > 200, `nur ${gruss.bilder} Bilder vom Gruß (${[...gruss.seiten].join(', ')})`);

// --- 2. Der Ruf --------------------------------------------------------------------------------------------------------
const ruf = { orte: 0, halte: 0, ohneBecken: { quer: new Set(), handy: new Set(), breit: new Set(), hochkant: new Set() }, ohneSpitze: Object.fromEntries(Object.keys(FORMATE).map((f) => [f, new Set()])), blick: 0, zoom: 0, fov: 0 };
/** Was den gebauten Brunnen oben begrenzt: der höchste Punkt je Feld von 25 cm, ohne Laternen und Zaun daneben. */
const spitzen = (object) => {
  const { r } = object.userData.info;
  const felder = new Map();
  for (const n of object.children) {
    if (!n.visible || !n.geometry) continue;
    const P = n.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const q = new Vector3().fromBufferAttribute(P, i).applyMatrix4(n.matrix);
      if (Math.hypot(q.x, q.z) > r) continue;
      const k = `${Math.round(q.x * 4)} ${Math.round(q.z * 4)}`;
      if (!(felder.get(k)?.y >= q.y)) felder.set(k, q);
    }
  }
  return [...felder.values()].filter((q, _, alle) => q.y > 0.6 * Math.max(...alle.map((z) => z.y)));
};
function pruefeRuf(p, zustand = null) {
  const wo = platz(p, zustand);
  const oben = spitzen(wo.object);
  const turm = Math.max(...oben.map((q) => q.y)) > 6.5;
  const { water } = wo.object.userData.info;
  const { sq } = wo;
  ruf.orte++;
  const rand = (dz, lane, seite) => (seite < 0 ? Math.max(J.L0 - lane, squareXmin(sq, sq.stop + dz, PROFILES.stadt.xmin)) : Math.min(J.L0 + lane, PROFILES.stadt.xmax));
  const halte = zustand ? [[0, J.L0]] : [[0, J.L0], [ZIEL_FENSTER.after, rand(ZIEL_FENSTER.after, ZIEL_FENSTER.lane, 1)], [-WAY.before, rand(-WAY.before, WAY.lane, -1)]];
  for (const [i, [dz, x]] of halte.entries()) {
    ruf.halte++;
    tvStop();
    tvRun.plan = null;
    beginne(p, wo, folge(p, { c: (p.i + i) % 2 ? 'schwenk' : 'gegenschwenk' }), { dz, x });
    const world = new Vector3(sq.x, 0, sq.stop - sq.s + dz);
    const welt = (q) => new Vector3(q.x, Math.min(16, q.y), q.z).applyAxisAngle(kamera.up, sq.heading).add(world);
    const hoch = oben.map(welt);
    const becken = new Vector3(world.x, Math.min(0.4, water || 0.4), world.z);
    for (const f of Object.keys(FORMATE)) {
      format(f);
      const im = `${p.name}${zustand ? ` (${zustand})` : ''}, ${dz} m neben dem Haltepunkt, ${f}`;
      for (t = TV.call; t < TV.back[0]; t += 0.9) {
        tvPlace(0);
        const { pos, look } = tvRun.pose;
        const quer = Math.atan(Math.tan(kamera.fov / 2 / GRAD) * kamera.aspect) * GRAD;
        ok(carOff(pos, look) > quer, `${im}: Beim Ruf ragt der Wagen ins Bild`);
        ruf.fov = Math.max(ruf.fov, f === 'hochkant' ? 0 : kamera.fov);
        ok(kamera.fov <= (f === 'hochkant' ? 78 : 65), `${im}: Das Bild verzerrt, ${kamera.fov.toFixed(0)}° hoch`);
        ok(Math.abs(pos[1] - 1.55) < 0.01, `${im}: Die Kamera steht nicht auf Augenhöhe`);
        const spitze = Math.max(...hoch.map((q) => bild(q).y));
        const mitte = bild(becken).y;
        // (so weit liegen Becken und Spitze auseinander: Passt das ins Bild, muss beides zu sehen sein)
        const winkel = Math.max(...hoch.map((q) => Math.atan2(q.y - kamera.position.y, v.copy(q).sub(kamera.position).setY(0).length()))) - Math.atan2(becken.y - kamera.position.y, v.copy(becken).sub(kamera.position).setY(0).length());
        const eng = winkel * GRAD > (f === 'hochkant' ? 72 : f === 'quer' ? 59 : 49);
        // (in 21:9 ist manches Bild dafür zu niedrig: Dann bleibt die Spitze, wo sie zu sehen war, vom Becken der hintere Teil)
        ok(mitte > -1 || (f !== 'quer' && f !== 'hochkant' && eng && spitze <= 1), `${im}: Beim Ruf (${t.toFixed(1)} s) fehlt das Becken im Bild (${mitte.toFixed(2)})`);
        if (mitte <= -1) ruf.ohneBecken[f].add(p.name);
        // Der Blick auf das Becken schiebt keine Spitze hinaus, die sonst zu sehen wäre
        if (spitze > 1 && f !== 'hochkant') {
          const s = tvRun.shots[tvKamera(t)];
          const { ganz } = s;
          s.ganz = null;
          tvPlace(0);
          const sonst = Math.max(...hoch.map((q) => bild(q).y));
          s.ganz = ganz;
          tvPlace(0);
          ok(sonst > 0.99, `${im}: Beim Ruf (${t.toFixed(1)} s) ist die Spitze weg, die ohne den Blick aufs Becken im Bild wäre (${sonst.toFixed(2)}, jetzt ${spitze.toFixed(2)})`);
        }
        if (!turm) continue;
        if (spitze > 1) ruf.ohneSpitze[f].add(p.name);
        ok(spitze <= 1 || eng, `${im}: Beim Ruf (${t.toFixed(1)} s) fehlt die Spitze (${spitze.toFixed(2)}), dabei wären Becken und Spitze nur ${(winkel * GRAD).toFixed(0)}° auseinander`);
      }
      // Ruhig dorthin, bis zur Blende: höchstens 11° in der Sekunde, der Bildwinkel höchstens 5°, kein Ruck
      if (i || (f !== 'quer' && f !== 'hochkant')) continue;
      let vorher = null;
      for (let k = Math.ceil((TV.cams.brunnen + 0.01) * 30); k / 30 < TV.back[0] + TV.fade; k++) {
        t = k / 30;
        tvPlace(1 / 30);
        const neu = { hoch: Math.asin(kamera.getWorldDirection(v).y) * GRAD, fov: kamera.fov };
        if (vorher) {
          const [dh, df] = [Math.abs(neu.hoch - vorher.hoch) * 30, Math.abs(neu.fov - vorher.fov) * 30];
          ruf.blick = Math.max(ruf.blick, dh);
          ruf.zoom = Math.max(ruf.zoom, df);
          ok(dh < 11 && df < 5, `${im}: Der Blick springt bei ${t.toFixed(2)} s (${dh.toFixed(1)}° und ${df.toFixed(1)}° Bildwinkel in der Sekunde)`);
          if (vorher.dh !== undefined) ok(Math.abs(dh - vorher.dh) < 0.6, `${im}: Ruck im Blick bei ${t.toFixed(2)} s`);
          neu.dh = dh;
        }
        vorher = neu;
      }
    }
  }
  tvStop();
  wo.object.userData.unref?.();
}
for (const p of places) pruefeRuf(p);
// Ohne Wasser ist nur noch der Stein da: Auch dann gehört das Becken ins Bild
for (const name of ['Genf', 'Hannover', 'Hamburg', 'Halle an der Saale', 'Potsdam']) for (const z of TROCKEN) pruefeRuf(places.find((p) => p.name === name), z);
ok(ruf.ohneBecken.handy.size + ruf.ohneBecken.breit.size <= 8, `Becken fehlt beim Ruf an mehr Orten als nötig: ${[...ruf.ohneBecken.breit].join(', ')}`);
ok(ruf.orte >= places.length && ruf.ohneSpitze.quer.size <= 5, `Spitze fehlt beim Ruf an mehr Orten als nötig: ${[...ruf.ohneSpitze.quer].join(', ')}`);

// --- 3. Der Stickstoffnebel --------------------------------------------------------------------------------------------
const nebel = { bausche: 0, nah: 9 };
const halb = new Vector3();
const [rechts, oben] = [new Vector3(), new Vector3()];
for (const name of ['Marburg', 'Kassel', 'Mainz', 'Genf', 'Nürnberg', 'Trier', 'London', 'Rom', 'Friedrichstadt', 'Bad Salzig']) {
  const p = places.find((q) => q.name === name);
  const wo = platz(p, 'leer');
  for (const c of ['schwenk', 'gegenschwenk']) {
    tvStop();
    tvRun.plan = null;
    beginne(p, wo, folge(p, { c }));
    game.tv.spezial = { key: 'stickstoff' };
    wo.object.position.set(wo.sq.x, 0, wo.sq.stop - wo.sq.s);
    wo.object.rotation.y = wo.sq.heading;
    wo.object.updateMatrixWorld(true);
    for (const f of ['quer', 'hochkant']) {
      format(f);
      for (t = 13.6; t < 16.6; t += 0.7) {
        tvPlace(1 / 30);
        kamera.updateMatrixWorld();
        rechts.setFromMatrixColumn(kamera.matrixWorld, 0);
        oben.setFromMatrixColumn(kamera.matrixWorld, 1);
        const alle = scene.children.filter((o) => o.isGroup && o.visible).flatMap((g) => g.children.filter((o) => o.isSprite));
        ok(alle.length > 8, `${name}: kein Nebel bei ${t.toFixed(1)} s`);
        for (const s of alle) {
          nebel.bausche++;
          s.getWorldPosition(halb);
          nebel.nah = Math.min(nebel.nah, halb.distanceTo(kamera.position));
          // (weiter außen als sieben Zehntel des Radius ist ein Bausch fast durchsichtig)
          let zu = 0;
          for (let i = 0; i < 9; i++) {
            const q = v.copy(halb);
            if (i) q.addScaledVector(rechts, Math.cos((i * Math.PI) / 4) * 0.35 * s.scale.x).addScaledVector(oben, Math.sin((i * Math.PI) / 4) * 0.35 * s.scale.x);
            ok(q.y > 0, `${name}, ${f}: Ein Bausch steckt bei ${t.toFixed(1)} s im Pflaster`);
            strahl.far = q.sub(kamera.position).length();
            strahl.set(kamera.position, q.normalize());
            zu += strahl.intersectObject(wo.object, true).length ? 1 : 0;
          }
          ok(!zu, `${name}, ${f}: Der Brunnen schneidet bei ${t.toFixed(1)} s einen Bausch des Nebels ab`);
        }
      }
    }
  }
  tvStop();
  wo.object.userData.unref?.();
}

console.log(`Gruß: ${gruss.bilder} Bilder an ${orte.length} Orten, vom Kopf mindestens ${(gruss.kopf * 100).toFixed(0)} % zu sehen`);
console.log(`Ruf: ${ruf.halte} Halte, Bild höchstens ${ruf.fov.toFixed(0)}° hoch, Blick höchstens ${ruf.blick.toFixed(1)}°/s, Bildwinkel ${ruf.zoom.toFixed(1)}°/s; ohne Spitze ${Object.entries(ruf.ohneSpitze).map(([f, s]) => `${f}: ${[...s].join(', ') || 'keiner'}`).join(' · ')}; ohne Becken handy: ${[...ruf.ohneBecken.handy].join(', ') || 'keiner'} · breit: ${[...ruf.ohneBecken.breit].join(', ') || 'keiner'}`);
console.log(`Nebel: ${nebel.bausche} Bäusche geprüft, der nächste ${nebel.nah.toFixed(2)} m vor der Kamera`);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);

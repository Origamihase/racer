// Was man bei BrunnenTV wirklich im Bild sieht, durch die echte Szene (scenes/tv.js tvBegin, tvPlace, kameras.js setFov),
// mit dem gebauten Wagen, der echten Figur und dem gebauten Brunnen, in vier Bildformaten.
//   1. Mini Adams Gruß („Fenster“ und „Profil“, durchs Fenster des Fahrers und im Linksverkehr des Beifahrers): Augen,
//      Nase und Mund sind im Bild, und keine Säule, kein Holm und kein getöntes Glas steht davor, sein Kopf ist fast ganz
//      zu sehen. Geschnitten werden die Dreiecke des Wagens. (Fehlersuche 30.12.2026: „Profil“ zeigte in jeder zweiten
//      Folge nur den halben Kopf hinter der B-Säule, im Linksverkehr lief die A-Säule quer über das Gesicht.)
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three';
import { installHud } from './lib/fakedom.mjs';

installHud();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { allPasses } = await import('../src/world/kit/brunnenpass.js');
const { applyZustand } = await import('../src/world/kit/brunnen-zustand.js');
const { places } = await import('../src/map/graph.js');
const { linksIn } = await import('../src/map/linksverkehr.js');
const { WAY } = await import('../src/game/parts/ziel.js');
const { J } = await import('../src/game/trip.js');
const { squareOf, ZIEL_FENSTER, brunnenRadius } = await import('../src/world/xxl/plan.js');
const { SCHNITT, TV, tvPlan } = await import('../src/world/xxl/brunnentv.js');
const { buildTesla } = await import('../src/models/tesla.js');
const { setSceneContext } = await import('../src/scenes/context.js');
const { tvBegin, tvPlace, tvRun, tvStop } = await import('../src/scenes/tv.js');
const { carMatrix, setFov, updateCarMatrix, tmpV, tmpV2 } = await import('../src/main/kameras.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 30 || process.env.ALLF) console.error('FEHLER: ' + msg);
};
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

console.log(`Gruß: ${gruss.bilder} Bilder an ${orte.length} Orten, vom Kopf mindestens ${(gruss.kopf * 100).toFixed(0)} % zu sehen`);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);

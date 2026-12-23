// Programme vorab übersetzen (aus main.js boot gelöst): Was das erste Bild und die ersten Minuten der Fahrt zeichnen,
// übersetzt die Grafikkarte schon beim Laden – sonst ruckelt es mitten in der Fahrt (Audit 3, Befund 3). Szene,
// Kameras, Render-Ziele und Welt kommen über den Kontext m (scenes/context.js).
import * as THREE from 'three';
import { W } from '../curve.js';
import { ohneWurf } from '../util.js';
import { fernMuster } from '../models/fernform.js';
import { polizeiMuster } from '../models/vehicles.js';
import { standMuster } from '../world/kit/standwagen.js';
import { buildSchranke } from '../world/xxl/schranke.js';
import { makeRegenbogen } from '../world/xxl/regenbogen.js';
import { baueSpiegelungen, postScene } from './bild.js';
import { rearMuster } from '../cockpit/rearcam.js';
import { warmLiveCanvases } from '../cockpit/livecanvas.js';
import { nebelMuster } from '../scenes/spezial-fx.js';
import { stoffMuster } from '../world/kit/leben.js';
import { cityKit } from '../world/xxl/towns.js';
import { rehMuster } from '../world/xxl/forest.js';
import { m } from '../scenes/context.js';

export function warmPrograms() {
  const { renderer, scene, camera, tesla, xxl, scenery, pickups, cockpit, facecam, compScene, compCam, windshield } = m;
  // compile geht auch an unsichtbaren Teilen vorbei (Schadensbild, Wölkchen); nur was erst später entsteht, muss
  // hier kurz da sein: das offene Fahrerfenster (eigenes Programm, BrunnenTV) und der Vorpass der nassen Scheibe
  let scheibenForm = null;
  tesla.root.traverse((o) => {
    if (o.material === tesla.glass) scheibenForm = o.geometry;
  });
  tesla.setWindow(0.01);
  baueSpiegelungen();
  // was nicht an jedem Ladepark des Titels liegt (die Karte entscheidet, ob dort Äcker oder ein Dorf mit Kirche sind):
  // Äcker der Landstraße und der Autobahn, Schmuck der Dorfkirche, gelbe Markierung der Baustelle – je ein unsichtbar
  // kleines Stück zum Übersetzen
  const fieldGeo = new THREE.BufferGeometry();
  fieldGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -50, 0, 0.01, -50, 0, 0, -50, 0.01], 3));
  // mit Normalen wie die echten Äcker: three.js (ab 0.187) übersetzt sonst ein Programm ohne sie, und das Material
  // behält es auch für die Äcker, die dann anders beleuchtet wären
  fieldGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  fieldGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
  fieldGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  const fieldWarm = [xxl.mats.field, scenery.mats.field, W.lambert({ vertexColors: true }), scenery.bauGelbMat()].map((mat) => {
    const mesh = new THREE.Mesh(fieldGeo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  // was erst unterwegs entsteht (Audit 3, Befund 3: mitten in der Fahrt kamen 13 Programme dazu, jedes ein Ruckler):
  // je ein Stück jeder Sorte aus der Landschaft, die Bezahlschranke eines Orts und ein Koriander – sichtbar und ohne
  // Sichtprüfung, so dass auch der Schattenwurf (Tiefen-Programme mit Textur oder Alphatest) beim Start übersetzt wird
  const warmScenery = scenery.warmSamples();
  const warmGate = buildSchranke().group;
  const warmPickup = pickups.warmSample();
  const warmGroup = new THREE.Group();
  warmGroup.add(warmGate);
  // die Schattenwerfer der Orte (Audit 4, Befund 5): Ihre Tiefen-Programme entstanden erst im ersten Ort, je eins für
  // Mini Adams Arme (Skinning), die weichen Figuren mit Morph-Zielen, Instanzen und Ausgestanztes (Textur mit
  // Alphatest) – vier Ruckler in den ersten Minuten. Je ein winziges Muster wirft hier schon beim Laden Schatten.
  const schatten = schattenMuster();
  warmGroup.add(schatten.group);
  // die Scheibe des geschlossenen Fahrerfensters (oben öffnet setWindow es für sein eigenes Programm einen Spalt)
  const scheibe = new THREE.Mesh(scheibenForm, tesla.glass);
  scheibe.frustumCulled = false;
  scheibe.position.set(0, -50, 0);
  warmGroup.add(scheibe);
  // die Fernform des Verkehrs (Ausbaustufe „Stylized 3D“, Paket B2): Ihr Programm entstand sonst erst beim ersten
  // Fahrzeug jenseits von 200 m. Gebaut, ohne aus der Zufallsfolge des Spiels zu ziehen (sie bleibt wie zuvor)
  const fern = ohneWurf(fernMuster);
  fern.frustumCulled = false;
  fern.position.set(0, -50, 0);
  warmGroup.add(fern);
  // die stehenden Wagen der Orte
  const steht = ohneWurf(standMuster);
  steht.position.set(0, -50, 0);
  warmGroup.add(steht);
  // die Aufschrift des Streifenwagens (Audit 11 R65-A6): durchscheinend und nur von vorn, so gibt es sonst nichts
  const streife = ohneWurf(polizeiMuster);
  streife.frustumCulled = false;
  streife.position.set(0, -50, 0);
  warmGroup.add(streife);
  // ein Bausch des Stickstoffnebels einer Spezialfolge (R65-A7)
  const nebel = ohneWurf(nebelMuster);
  nebel.frustumCulled = false;
  nebel.position.set(0, -50, 0);
  warmGroup.add(nebel);
  // der Stoff der Menschen in den Orten (kit/pluesch.js): Am Ladepark des Titels steht keiner von ihnen
  const stoff = stoffMuster(cityKit().core);
  warmGroup.add(stoff);
  // und der Rehe am Waldrand (xxl/forest.js), dieselbe Art Stoff als Instanz
  const reh = ohneWurf(() => rehMuster(stoff.geometry));
  reh.frustumCulled = false;
  reh.position.set(0, -50, 0);
  warmGroup.add(reh);
  // der Regenbogen einer Folge BrunnenTV (Audit 9, Befund LF3, 16.12.2026): Jede Folge baut ihn mit eigenem Material
  // und gibt es an ihrem Ende frei, three.js mit ihm sein Programm – es entstand in jeder Folge mit Regenbogen neu,
  // mitten in der Kamerafahrt. Das Material dieses Musters bleibt (wie das ausgestanzte der Schattenwerfer): So behält
  // three.js das Programm, und jede Folge zeichnet mit ihm.
  const bogen = makeRegenbogen(2);
  bogen.userData.set(1);
  bogen.position.set(0, -50, 0);
  warmGroup.add(bogen);
  // Gras und Blumen am Rand (xxl/saum.js): Steht der Wagen beim Start in einem Ort, wächst dort keins
  xxl.saum.muster(warmGroup);
  scene.add(warmGroup);
  // Bild und Hilfslinien der Rückfahrkamera (Audit 11, Befund L2): Sie baut sich erst beim ersten R, ihre Programme
  // entstanden sonst beim ersten Einparken. Ein Muster mit denselben Materialien im Cockpit, ohne Zufall des Spiels
  const rueck = ohneWurf(rearMuster);
  cockpit.scene.add(rueck.group);
  const unculled = [];
  for (const root of [...warmScenery, warmGate, warmPickup]) {
    root.traverse((o) => {
      if (o.isMesh && o.frustumCulled) {
        o.frustumCulled = false;
        unculled.push(o);
      }
    });
  }
  try {
    // jedes Programm so, wie das erste Bild es braucht: Welt und Facecam zeichnen in ein Render-Ziel (ohne Tone-Mapping,
    // linear – ohne das gebundene Ziel übersetzte das erste Bild die ganze Welt noch einmal), Cockpit und Quads direkt
    m.sky.far.warm(renderer, scene, tesla.root);
    // die Tafeln des Fangbodens (xxl/fangboden.js) rechnen eigene Programme in eigene Ziele
    xxl.fang.warm(renderer);
    renderer.setRenderTarget(m.worldRT);
    renderer.compile(scene, camera);
    // das Rechteck, das Mittelbildschirm und OMI vor jedem Bild in ihre Texturen kopiert (cockpit/livecanvas.js)
    warmLiveCanvases(renderer, m.worldRT);
    // einmal die Schattenkarte der Sonne mit allen Mustern und dem Wagen zeichnen: compile übersetzt nur die Programme
    // der Materialien, die Tiefen-Programme der Schattenwerfer entstehen erst beim Zeichnen der Karte (Audit 4,
    // Befund 5 – Mini Adams Arme, sein Schnurrbart, die Kurvenschilder kamen sonst erst unterwegs dazu)
    if (renderer.shadowMap.enabled) {
      const shown = tesla.root.visible;
      tesla.root.visible = true;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      tesla.root.visible = shown;
    }
    // (Spiegel, Seitenfenster und Rückfahrkamera blenden den Wagen aus; seine Innenraumleuchte zählt trotzdem mit,
    // models/tesla.js – sie brauchen also dieselben Programme wie die Welt)
    renderer.setRenderTarget(facecam.rt);
    renderer.compile(facecam.scene, facecam.camera);
    renderer.setRenderTarget(null);
    renderer.compile(cockpit.scene, camera);
    renderer.compile(facecam.quadScene, facecam.quadCam);
    renderer.compile(compScene, compCam);
    renderer.compile(postScene, compCam);
    windshield.warm(renderer);
  } catch (e) {
    renderer.setRenderTarget(null);
  }
  tesla.setWindow(0);
  cockpit.scene.remove(rueck.group);
  rueck.frei();
  // (die Materialien bleiben: mit ihnen behält three.js die Programme)
  cockpit.rear.vorgewaermt = rueck.mats;
  for (const o of unculled) o.frustumCulled = true;
  scene.remove(warmGroup);
  fern.geometry.dispose();
  steht.geometry.dispose();
  streife.geometry.dispose();
  bogen.geometry.dispose();
  stoff.geometry.dispose();
  reh.dispose();
  schatten.dispose();
  scenery.warmDone(warmScenery);
  pickups.warmDone(warmPickup);
  for (const mesh of fieldWarm) scene.remove(mesh);
  fieldGeo.dispose();
}

/**
 * Je ein winziges Stück jeder Art von Schattenwerfer, die erst unterwegs dazukommt: mit Skinning, mit zwei Morph-Zielen
 * (Position und Normale, wie softMesh.js addMorphs), als Instanz, ausgestanzt (Textur mit Alphatest) und mit Schatten
 * von der Vorderseite. three.js baut für jede Art ein eigenes Tiefen-Programm; mit ihnen beim Laden übersetzt es alle vorab.
 */
function schattenMuster() {
  const group = new THREE.Group();
  const geos = [];
  const mats = [];
  const tri = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    geos.push(g);
    return g;
  };
  const mat = (o = {}) => {
    const lm = new THREE.MeshLambertMaterial(o);
    mats.push(lm);
    return lm;
  };
  // Skinning: ein Knochen
  const skin = tri();
  skin.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
  skin.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  const bone = new THREE.Bone();
  const skinned = new THREE.SkinnedMesh(skin, mat());
  skinned.add(bone);
  skinned.bind(new THREE.Skeleton([bone]));
  // zwei Morph-Ziele mit Normalen
  const morph = tri();
  const zero = () => new THREE.Float32BufferAttribute(new Float32Array(9), 3);
  morph.morphAttributes.position = [zero(), zero()];
  morph.morphAttributes.normal = [zero(), zero()];
  morph.morphTargetsRelative = true;
  const morphed = new THREE.Mesh(morph, mat());
  morphed.updateMorphTargets();
  // Instanzen
  const inst = new THREE.InstancedMesh(tri(), mat(), 1);
  inst.setMatrixAt(0, new THREE.Matrix4());
  // ausgestanzt: Textur mit Alphatest
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.needsUpdate = true;
  const cut = new THREE.Mesh(tri(), mat({ map: tex, alphaTest: 0.5 }));
  // Vorderseite wirft (shadowSide wie citycore.js matte: Brücken, Häuser der Orte)
  const front = new THREE.Mesh(tri(), mat({ shadowSide: THREE.FrontSide }));
  // (Werfer mit Textur, aber ohne Alphatest, brauchen kein eigenes Programm: world/sparsam.js reicht ihre Textur nicht an
  // die Tiefe weiter. Bis dahin entstand es erst unterwegs, Audit 9, Befund LF3, 16.12.2026)
  for (const o of [skinned, morphed, inst, front, cut]) {
    o.castShadow = true;
    o.receiveShadow = false;
    o.frustumCulled = false;
    o.position.set(0, -50, 0);
    group.add(o);
  }
  return {
    group,
    dispose() {
      for (const g of geos) if (g !== cut.geometry) g.dispose();
      // das ausgestanzte Material bleibt: three.js baut für Textur mit Alphatest je Material eine eigene Tiefen-Variante
      // und gäbe mit ihr auch ihr Programm wieder frei – der Aufkleber auf dem Dach übersetzte es dann in der
      // Drohnenansicht neu (Textur 1×1 Pixel, Dreieck: kaum Speicher)
      for (const lm of mats) if (lm !== cut.material) lm.dispose();
      inst.dispose();
      skinned.skeleton.dispose();
    },
  };
}

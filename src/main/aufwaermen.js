// Programme vorab übersetzen (aus main.js boot gelöst): Was das erste Bild und die ersten Minuten der Fahrt zeichnen,
// übersetzt die Grafikkarte schon beim Laden – sonst ruckelt es mitten in der Fahrt (Audit 3, Befund 3). Szene,
// Kameras, Render-Ziele und Welt kommen über den Kontext m (scenes/context.js).
import * as THREE from 'three';
import { W } from '../curve.js';
import { buildSchranke } from '../world/xxl/schranke.js';
import { postScene } from './bild.js';
import { m } from '../scenes/context.js';

export function warmPrograms() {
  const { renderer, scene, camera, tesla, xxl, scenery, pickups, cockpit, facecam, compScene, compCam, windshield } = m;
  // compile geht auch an unsichtbaren Teilen vorbei (Schadensbild, Wölkchen); nur was erst später entsteht, muss
  // hier kurz da sein: das offene Fahrerfenster (eigenes Programm, BrunnenTV) und der Vorpass der nassen Scheibe
  tesla.setWindow(0.01);
  // was nicht an jedem Ladepark des Titels liegt (die Karte entscheidet, ob dort Äcker oder ein Dorf mit Kirche sind):
  // Äcker der Landstraße und der Autobahn, Schmuck der Dorfkirche, gelbe Markierung der Baustelle – je ein unsichtbar
  // kleines Stück zum Übersetzen
  const fieldGeo = new THREE.BufferGeometry();
  fieldGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -50, 0, 0.01, -50, 0, 0, -50, 0.01], 3));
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
  scene.add(warmGroup);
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
    // Spiegel, Seitenfenster und Rückfahrkamera zeigen die Welt ohne den eigenen Wagen, also ohne seine
    // Innenraumleuchte: eine Lichtquelle weniger, für three.js je Material ein anderes Programm
    const shown = tesla.root.visible;
    tesla.root.visible = false;
    renderer.setRenderTarget(m.mirrorRT);
    renderer.compile(scene, m.rearCam);
    tesla.root.visible = shown;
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
  for (const o of unculled) o.frustumCulled = true;
  scene.remove(warmGroup);
  scenery.warmDone(warmScenery);
  pickups.warmDone(warmPickup);
  for (const mesh of fieldWarm) scene.remove(mesh);
  fieldGeo.dispose();
}

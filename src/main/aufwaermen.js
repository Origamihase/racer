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
  // die Schattenwerfer der Orte (Audit 4, Befund 5): Ihre Tiefen-Programme entstanden erst im ersten Ort, je eins für
  // Mini Adams Arme (Skinning), die weichen Figuren mit Morph-Zielen, Instanzen und Ausgestanztes (Textur mit
  // Alphatest) – vier Ruckler in den ersten Minuten. Je ein winziges Muster wirft hier schon beim Laden Schatten.
  const schatten = schattenMuster();
  warmGroup.add(schatten.group);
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
  schatten.dispose();
  scenery.warmDone(warmScenery);
  pickups.warmDone(warmPickup);
  for (const mesh of fieldWarm) scene.remove(mesh);
  fieldGeo.dispose();
}

/**
 * Je ein winziges Stück jeder Art von Schattenwerfer, die erst unterwegs dazukommt: mit Skinning, mit zwei Morph-Zielen
 * (Position und Normale, wie softMesh.js addMorphs), als Instanz und mit Textur und Alphatest. three.js baut für jede
 * Art ein eigenes Tiefen-Programm; mit ihnen beim Laden übersetzt es alle vier vorab.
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
    const m = new THREE.MeshLambertMaterial(o);
    mats.push(m);
    return m;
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
  for (const o of [skinned, morphed, inst, cut]) {
    o.castShadow = true;
    o.receiveShadow = false;
    o.frustumCulled = false;
    o.position.set(0, -50, 0);
    group.add(o);
  }
  return {
    group,
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      tex.dispose();
      inst.dispose();
      skinned.skeleton.dispose();
    },
  };
}

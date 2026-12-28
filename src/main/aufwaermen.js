// Programme vorab übersetzen (aus main.js boot gelöst): Was das erste Bild und die ersten Minuten der Fahrt zeichnen,
// übersetzt die Grafikkarte schon beim Laden – sonst ruckelt es mitten in der Fahrt (Audit 3, Befund 3). Szene,
// Kameras, Render-Ziele und Welt kommen über den Kontext m (scenes/context.js).
import * as THREE from 'three';
import { W } from '../curve.js';
import { ohneWurf } from '../util.js';
import { fernMuster } from '../models/fernform.js';
import { fremdeFolien } from '../models/aufschriften.js';
import { polizeiMuster } from '../models/vehicles.js';
import { standMuster } from '../world/kit/standwagen.js';
import { buildSchranke } from '../world/xxl/schranke.js';
import { makeRegenbogen } from '../world/xxl/regenbogen.js';
import { baueSpiegelungen, postScene, redraw } from './bild.js';
import { rearMuster } from '../cockpit/rearcam.js';
import { warmLiveCanvases } from '../cockpit/livecanvas.js';
import { nebelMuster } from '../scenes/spezial-fx.js';
import { stoffMuster } from '../world/kit/leben.js';
import { cityKit } from '../world/xxl/towns.js';
import { dorfMuster } from '../world/kit/dorfstoff.js';
import { rehMuster } from '../world/xxl/forest.js';
import { merkeKamera, placeScene } from './kameras.js';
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
  // was nicht an jedem Ladepark des Titels liegt (die Karte entscheidet, ob dort Äcker sind): Äcker der Landstraße und der
  // Autobahn, eingefärbte Stücke, die einzeln stehen, gelbe Markierung der Baustelle – je ein unsichtbar kleines Stück zum
  // Übersetzen
  const fieldGeo = new THREE.BufferGeometry();
  fieldGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -50, 0, 0.01, -50, 0, 0, -50, 0.01], 3));
  // mit Normalen wie die echten Äcker: three.js (ab 0.187) übersetzt sonst ein Programm ohne sie, und das Material
  // behält es auch für die Äcker, die dann anders beleuchtet wären
  fieldGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  fieldGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
  fieldGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  const fieldWarm = [xxl.mats.field, scenery.mats.field, W.lambert({ vertexColors: true }), scenery.bauGelbMat()].map((mat) => new THREE.Mesh(fieldGeo, mat));
  fieldWarm.push(scenery.warnlichtMuster(fieldGeo));
  for (const mesh of fieldWarm) {
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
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
  const schatten = schattenMuster(tesla.adam.jaw.geometry.morphAttributes);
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
  // und der Häuser der Dörfer am Straßenrand (kit/dorfstoff.js)
  const haus = ohneWurf(dorfMuster);
  haus.frustumCulled = false;
  haus.position.set(0, -50, 0);
  warmGroup.add(haus);
  // und dessen, was am Rand fest steht und liegt: Zäune, Steine, Heuballen (scenery.js, xxl/forest.js). Am Ladepark des
  // Titels gibt es oft nichts davon, dann zeichnete erst der erste Weidezaun mit diesem Stoff (Welt-Probe, 24.12.2026)
  const fest = new THREE.InstancedMesh(haus.geometry, scenery.stoffe.fest, 1);
  fest.setMatrixAt(0, new THREE.Matrix4());
  fest.setColorAt(0, new THREE.Color(1, 1, 1));
  fest.receiveShadow = fest.castShadow = true;
  fest.frustumCulled = false;
  fest.position.set(0, -50, 0);
  warmGroup.add(fest);
  // und glänzende Teile, jedes in seiner eigenen Farbe: die Bälle in Leuna (xxl/baellebad.js). Sonst entstünde ihr
  // Programm erst, wenn der Ort in Sicht kommt oder der Besuch beginnt (Szenen-Probe, 28.12.2026)
  const glanz = new THREE.InstancedMesh(haus.geometry, cityKit().core.glossy, 1);
  glanz.setMatrixAt(0, new THREE.Matrix4());
  glanz.setColorAt(0, new THREE.Color(1, 1, 1));
  glanz.receiveShadow = true;
  glanz.frustumCulled = false;
  glanz.position.set(0, -50, 0);
  warmGroup.add(glanz);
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
  // dazu von jeder Sorte Netz der drei Szenen ein Dreieck ohne Fläche: Es zeichnet mit, was gerade unsichtbar, leer oder
  // außerhalb des Bilds ist
  const sorten = ohneWurf(() => [scene, cockpit.scene, facecam.scene].map(sortenMuster));
  try {
    // jedes Programm so, wie das erste Bild es braucht: Welt und Facecam zeichnen in ein Render-Ziel (ohne Tone-Mapping,
    // linear – ohne das gebundene Ziel übersetzte das erste Bild die ganze Welt noch einmal), Cockpit und Quads direkt
    m.sky.far.warm(renderer, scene, tesla.root);
    // das Schilderblatt für Orte, in denen kein Deutsch gesprochen wird (kit/schilder-sprachen.js)
    cityKit().core.blaetter.vorwaermen(renderer);
    // und das für die Aufschriften der Fahrzeuge dort (models/aufschriften.js)
    ohneWurf(fremdeFolien).vorwaermen(renderer);
    // die Tafeln des Fangbodens (xxl/fangboden.js) rechnen eigene Programme in eigene Ziele
    xxl.fang.warm(renderer);
    // Die drei kleinen Baken vor der ersten Ausfahrt stehen beim Bau oft schon im Nahbereich.
    // Die drei Bilder der Streifen (64 × 192) vorab laden, damit sie dann nicht zur Ortstafel dazukommen.
    for (const mat of xxl.junctions.beaconMats) renderer.initTexture(mat.map);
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
    vorabBild();
    cockpit.screen.vorwaermen();
  } catch (e) {
    renderer.setRenderTarget(null);
  }
  for (const S of sorten) S.frei();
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
  haus.geometry.dispose();
  haus.dispose();
  fest.dispose();
  glanz.dispose();
  schatten.dispose();
  scenery.warmDone(warmScenery);
  pickups.warmDone(warmPickup);
  for (const mesh of fieldWarm) scene.remove(mesh);
  fieldGeo.dispose();
}

/**
 * Ein ganzes Bild der Fahrt schon beim Laden wirklich zeichnen, vom Fahrersitz aus: Rückspiegel, Welt, Cockpit, Seitenfenster
 * und Facecam. compile übersetzt nur die Programme, ihre Fassung für die Grafikkarte baut der Treiber erst beim ersten
 * Zeichnen, für jede Art von Zielbild (Zahl der Proben) eine eigene.
 */
function vorabBild() {
  const kameraZurueck = merkeKamera();
  // (wie am Ende der Startszene. Von außen baute das Cockpit die Figur am Steuer, die im Spiel niemand sieht)
  placeScene(0, null, 1, 0, 1);
  try {
    ohneWurf(() => redraw(true, true));
  } finally {
    kameraZurueck();
    // (sie zeigt erst wieder etwas, wenn sie in der Fahrt gefilmt hat)
    m.facecam.ready = false;
  }
}

/**
 * Zu jeder Sorte Netz einer Szene ein Dreieck ohne Fläche, das bis frei() mit im Bild ist: dasselbe Material, dieselbe Art
 * (Instanzen, Knochen, Punkte), dieselben Angaben je Ecke und derselbe Schatten, also dieselben Programme. So zeichnet
 * schon das Laden mit jedem einmal, auch wenn seine Teile noch unsichtbar, leer oder außerhalb des Bilds sind: Regen,
 * Kurvenschilder, Gras, der Ladestopp. Bis dahin ruckelte jedes bei seinem ersten Auftritt.
 */
function sortenMuster(scene) {
  const gruppe = new THREE.Group();
  const formen = new Map(); // Angaben je Ecke → Dreieck damit
  const da = new Set();
  const jeInstanz = (a) => !!(a.isInstancedBufferAttribute || a.data?.isInstancedInterleavedBuffer);
  const angaben = (g) => [
    ...Object.entries(g.attributes).map(([k, a]) => [k, a.itemSize, a.array.constructor.name, a.normalized, jeInstanz(a)]),
    ...Object.entries(g.morphAttributes).map(([k, ziele]) => ['Ziele', k, ziele.length]),
  ].join('|');
  const dreieck = (g, sorte) => {
    if (formen.has(sorte)) return formen.get(sorte);
    const leer = (a, ecken) => [new a.array.constructor(ecken * a.itemSize), a.itemSize, a.normalized];
    const d = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(g.attributes)) {
      d.setAttribute(k, jeInstanz(a) ? new THREE.InstancedBufferAttribute(...leer(a, 1)) : new THREE.BufferAttribute(...leer(a, 3)));
    }
    for (const [k, ziele] of Object.entries(g.morphAttributes)) d.morphAttributes[k] = ziele.map((a) => new THREE.BufferAttribute(...leer(a, 3)));
    d.morphTargetsRelative = g.morphTargetsRelative;
    formen.set(sorte, d);
    return d;
  };
  scene.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry.attributes.position) return;
    const sorte = angaben(o.geometry);
    for (const mat of [o.material].flat()) {
      const k = [mat.uuid, o.type, !!o.isInstancedMesh, !!o.instanceColor, o.castShadow, o.customDepthMaterial?.uuid, sorte].join();
      if (da.has(k)) continue;
      da.add(k);
      const g = dreieck(o.geometry, sorte);
      let p;
      if (o.isInstancedMesh) {
        p = new THREE.InstancedMesh(g, mat, 1);
        p.setMatrixAt(0, new THREE.Matrix4());
        if (o.instanceColor) p.setColorAt(0, new THREE.Color());
      } else if (o.isSkinnedMesh) {
        p = new THREE.SkinnedMesh(g, mat);
        p.bind(o.skeleton, o.bindMatrix);
      } else p = o.isPoints ? new THREE.Points(g, mat) : o.isLine ? new o.constructor(g, mat) : new THREE.Mesh(g, mat);
      p.frustumCulled = false;
      p.layers.enableAll();
      p.castShadow = o.castShadow;
      p.receiveShadow = o.receiveShadow;
      p.customDepthMaterial = o.customDepthMaterial;
      gruppe.add(p);
    }
  });
  scene.add(gruppe);
  return {
    frei() {
      scene.remove(gruppe);
      for (const p of gruppe.children) if (p.isInstancedMesh) p.dispose();
      for (const g of formen.values()) g.dispose();
    },
  };
}

/**
 * Je ein winziges Stück jeder Art von Schattenwerfer, die erst unterwegs dazukommt: mit Skinning, mit Morph-Zielen
 * (Position und Normale, wie softMesh.js addMorphs), als Instanz, ausgestanzt (Textur mit Alphatest) und mit Schatten
 * von der Vorderseite. three.js baut für jede Art ein eigenes Tiefen-Programm; mit ihnen beim Laden übersetzt es alle vorab.
 */
function schattenMuster(mund) {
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
  // So viele Ziele wie am echten Mund. Die alte feste Zahl erzeugte eigene Programme nur für das Muster.
  const morph = tri();
  const zero = () => new THREE.Float32BufferAttribute(new Float32Array(9), 3);
  morph.morphAttributes.position = mund.position.map(zero);
  morph.morphAttributes.normal = mund.normal.map(zero);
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

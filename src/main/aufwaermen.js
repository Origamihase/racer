// Programme vorab übersetzen (aus main.js boot gelöst): Was das erste Bild und die ersten Minuten der Fahrt zeichnen,
// übersetzt die Grafikkarte vor der Fahrt – sonst ruckelt es mittendrin (Audit 3, Befund 3). Szene, Kameras, Render-Ziele
// und Welt kommen über den Kontext m (scenes/context.js).
//
// Seit dem 29.12.2026 in zwei Teilen (Aufgabe 539). Auf dem Laptop des Eigentümers dauerte der Start 8,7 s, 6,4 davon hier:
// Übersetzt sind die 141 Programme nebeneinander in höchstens 2 s, aber ihre Fassung für die Grafikkarte baut der Treiber
// erst beim ersten Zeichnen, eins nach dem anderen, je etwa 50 ms und bei jedem Start neu. Der Titel zeichnet nur mit 51 von
// ihnen. Vor ihm gehen darum nur die Programme der Welt an den Treiber (warmBeginnen), was er zeigt, baut sein erstes Bild.
// Alles andere kommt dazu, während das Menü schon da ist, in kleinen Stücken vor jedem Bild (warmSchritt). Wer vorher
// losfährt, wartet auf den Rest (warmZuEnde): Vor der Fahrt ist alles fertig, wie bisher (Marke ma:compiled).
//
// Seit dem 31.12.2026 in drei Teilen: Das erste Bild des Titels stand auf demselben Laptop 3,3 s lang still, 2,9 davon für
// seine 54 Programme, und so lange sah man vom Menü nichts. Jetzt liegt das Menü schon über dem Ladebild, die Programme des
// Titels kommen ebenso in Stücken (warmTitel sagt, wann sie da sind), und erst dann zeichnet er sein erstes Bild.
// Welche das sind, sagt ein Probebild, das nichts zeichnet (probebild). Auf dem Laptop kam das erste Bild sonst 1,1 s später
// als zuvor: Dreizehn der 64 Programme davor brauchte es gar nicht.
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
import { art, fuer, istLeer, leereWarten } from '../world/sparsam.js';
import { stoffMuster } from '../world/kit/leben.js';
import { cityKit } from '../world/xxl/towns.js';
import { dorfMuster } from '../world/kit/dorfstoff.js';
import { rehMuster } from '../world/xxl/forest.js';
import { merkeKamera, placeScene } from './kameras.js';
import { m } from '../scenes/context.js';

let arbeit = null; // was noch fehlt (warmPrograms), null: alles fertig oder noch nicht begonnen
let fertig = false;
let titel = false;
// warmSchritt hört auf und wartet aufs nächste Bild: wenn noch kein Programm übersetzt ist, denn kein Stück soll das Menü
// aufhalten, und vor dem ersten Bild des Titels
const WARTE = 'warte';
const GEDULD = 4000; // ms: länger nicht (eine verlorene Grafikkarte meldet nie, dass sie fertig ist)
let geduldig = false;
/** Ist jedes Programm bereit, das der Titel zeigt? */
export const warmTitel = () => titel || fertig;
/** Ist jedes Programm bereit, das die Fahrt braucht? */
export const warmFertig = () => fertig;

/** Ein Stück weiter. false: Der Treiber übersetzt noch. */
function weiter() {
  const { done, value } = arbeit.next();
  if (!done) return value !== WARTE;
  arbeit = null;
  fertig = true;
  leereWarten(false);
  performance.mark('ma:compiled');
  return true;
}
/** Beim Laden, vor dem Menü. */
export function warmBeginnen() {
  leereWarten(true);
  arbeit = warmPrograms();
  weiter();
}
/**
 * Vor einem Bild des Titels: ein Stück, höchstens ms Millisekunden und ein Programm mehr. Danach steht auf der Leinwand
 * nichts Brauchbares, der Aufrufer zeichnet sein Bild neu.
 */
export function warmSchritt(ms) {
  const t0 = performance.now();
  geduldig = true;
  while (arbeit && performance.now() - t0 < ms && weiter());
  geduldig = false;
}
/** Alles, was noch fehlt, in einem Zug: vor der Fahrt und in den Proben. */
export function warmZuEnde() {
  while (arbeit) weiter();
}

// Erst eine Frage wartet auf die Grafikkarte: So zählt ihre Arbeit zu dem Stück, das sie braucht (warmSchritt)
const warteAufKarte = () => m.renderer.getContext().getError();
const WARM_LAYER = 29; // darauf liegt beim Aufwärmen nur, was gerade an der Reihe ist, und die Lichter

function* warmPrograms() {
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
  // Schert Mini Adam vor dem Lkw ein, braucht die Drohne den Lack samt Palette und die Ladung
  // des Tiefladers auch durchscheinend. Beide Programme entstanden sonst erst mitten im Spurwechsel.
  ohneWurf(() => {
    const lack = fernMuster();
    lack.material.transparent = true;
    const ladung = new THREE.Mesh(lack.geometry.clone(), W.std({ vertexColors: true, transparent: true }));
    ladung.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    for (const o of [lack, ladung]) {
      o.frustumCulled = false;
      o.position.set(0, -50, 0);
      warmGroup.add(o);
    }
  });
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
  // von jeder Sorte Netz der drei Szenen ein Dreieck ohne Fläche: Es zeichnet, was gerade unsichtbar, leer oder außerhalb
  // des Bilds ist. Die Muster oben haben damit ihre Arbeit getan, der Titel soll sie nicht sehen
  const sorten = ohneWurf(() => [scene, cockpit.scene, facecam.scene].map(sortenMuster));
  const [welt, innen, studio] = sorten;
  tesla.setWindow(0);
  cockpit.scene.remove(rueck.group);
  for (const o of unculled) o.frustumCulled = true;
  scene.remove(warmGroup);
  for (const mesh of fieldWarm) scene.remove(mesh);
  scenery.warmDone(warmScenery);
  pickups.warmDone(warmPickup);
  for (const o of [fern, steht, streife, bogen, stoff, haus]) o.geometry.dispose();
  for (const o of [reh, haus, fest, glanz]) o.dispose();
  fieldGeo.dispose();
  try {
    yield; // ab hier steht das Menü
    // (das erste Probebild bringt neue Netze auf die Grafikkarte und lässt dafür auch durch, was niemand sieht, blickfeld.js)
    probebild();
    yield;
    // jedes Programm so, wie das erste Bild es braucht: Welt und Facecam zeichnen in ein Render-Ziel (ohne Tone-Mapping,
    // linear – ohne das gebundene Ziel übersetzte das erste Bild die ganze Welt noch einmal), Cockpit und Quads direkt.
    // compile gibt sie nur in Auftrag: Übersetzt wird nebeneinander, gewartet erst, wenn eins gebraucht wird
    // Zuerst die Karte der fernen Schatten: Jedes Programm der Welt liest aus ihr, und ohne sie lehnt die Grafikkarte das
    // Zeichnen ab. Dann die der Sonne: compile übersetzt nur die Programme der Materialien, die Tiefen-Programme der
    // Schattenwerfer entstehen erst beim Zeichnen der Karte (Audit 4, Befund 5 – Mini Adams Arme, sein Schnurrbart, die
    // Kurvenschilder kamen sonst erst unterwegs dazu). Beide vor compile: Hinter den Programmen der Welt warteten sie auf alle
    // Zweimal: Der Titel läuft derweil weiter, und was dabei ins Bild kommt, baute sonst erst sein erstes Bild
    for (let mal = 0; mal < 2; mal++) {
      const gebraucht = probebild();
      yield* welt.fern(m.sky.far, tesla.root, gebraucht.fern);
      yield* welt.schatten(m.worldRT, gebraucht.schatten);
      welt.auftrag(m.worldRT, camera, gebraucht.welt);
      if (!mal) renderer.compile(compScene, compCam);
      yield;
      yield* welt.zeichnen(m.worldRT, gebraucht.welt);
    }
    renderer.setRenderTarget(null);
    renderer.render(compScene, compCam);
    titel = true;
    yield WARTE; // ab hier steht sein Bild, und der Rest kommt ebenso (ginge er schon in Auftrag, wartete das Bild auf ihn)
    // Auch hier zuerst die Schatten: Hinter dem Auftrag wartete beim ersten Besuch ein einziges Programm 0,9 s auf alle anderen
    yield* welt.fern(m.sky.far, tesla.root);
    if (m.quality.shadows) yield* welt.schatten(m.worldRT);
    welt.auftrag(m.worldRT, camera);
    yield;
    // (Spiegel, Seitenfenster und Rückfahrkamera blenden den Wagen aus; seine Innenraumleuchte zählt trotzdem mit,
    // models/tesla.js – sie brauchen also dieselben Programme wie die Welt)
    studio.auftrag(facecam.rt, facecam.camera);
    innen.auftrag(null, camera);
    renderer.compile(facecam.quadScene, facecam.quadCam);
    renderer.compile(postScene, compCam);
    yield;
    yield* welt.zeichnen(m.worldRT);
    yield* innen.zeichnen(null);
    yield* studio.zeichnen(facecam.rt);
    // das Schilderblatt für Orte, in denen kein Deutsch gesprochen wird (kit/schilder-sprachen.js)
    cityKit().core.blaetter.vorwaermen(renderer);
    // und das für die Aufschriften der Fahrzeuge dort (models/aufschriften.js)
    ohneWurf(fremdeFolien).vorwaermen(renderer);
    // die Tafeln des Fangbodens (xxl/fangboden.js) rechnen eigene Programme in eigene Ziele
    xxl.fang.warm(renderer);
    // Die drei kleinen Baken vor der ersten Ausfahrt stehen beim Bau oft schon im Nahbereich.
    // Ihre Bilder (130 × 308, mit und ohne Zahl) vorab laden, damit sie dann nicht zur Ortstafel dazukommen.
    for (const mat of xxl.junctions.beaconMats) renderer.initTexture(mat.map);
    // das Rechteck, das Mittelbildschirm und OMI vor jedem Bild in ihre Texturen kopiert (cockpit/livecanvas.js)
    warmLiveCanvases(renderer, m.worldRT);
    renderer.setRenderTarget(null);
    yield;
    windshield.warm(renderer);
    yield;
    for (const S of sorten) S.dazu();
    // (was kein Muster hat und hier noch leer ist, zeichnet jetzt einmal mit, sparsam.js)
    leereWarten(false);
    vorabBild();
    for (const S of sorten) S.weg();
    yield;
    cockpit.screen.vorwaermen();
  } catch (e) {
    renderer.setRenderTarget(null);
  }
  for (const S of sorten) S.frei();
  rueck.frei();
  // (die Materialien bleiben: mit ihnen behält three.js die Programme)
  cockpit.rear.vorgewaermt = rueck.mats;
  schatten.dispose();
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
 * Was das erste Bild des Titels zeichnet, ohne es zu zeichnen: Ein ganzes Bild läuft durch, mit allem, was three.js und die
 * Reihen am Rand dafür aussuchen, nur erreicht kein Aufruf für die Welt die Grafikkarte. welt und schatten: Stoff → Arten der
 * Netze damit (sparsam.js art), fern: nur die Arten, in der fernen Karte haben alle denselben Stoff.
 */
function probebild() {
  const { renderer } = m;
  const welt = new Map();
  const schatten = new Map();
  const fern = new Set();
  const merke = (liste, stoff, a) => (liste.get(stoff) ?? liste.set(stoff, new Set()).get(stoff)).add(a);
  const zeichne = renderer.renderBufferDirect;
  renderer.renderBufferDirect = (kamera, szene, geometry, stoff, o, teil) => {
    // (was nur einmal entsteht und dann bleibt, zeichnet wirklich: Mittelbildschirm und OMI, cockpit/livecanvas.js)
    if (szene && szene !== m.scene && szene !== m.compScene) return zeichne(kamera, szene, geometry, stoff, o, teil);
    if (istLeer(o, geometry)) return;
    const a = art(o, geometry);
    if (kamera === m.sky.far.camera) fern.add(a);
    else if (szene) merke(welt, stoff, a);
    // (die Karte der Sonne nennt keine Szene, und ihr Stoff ist der für die Tiefe)
    else for (const mat of [o.material].flat()) merke(schatten, mat, a);
  };
  try {
    ohneWurf(() => redraw(false));
  } finally {
    renderer.renderBufferDirect = zeichne;
  }
  return { welt, schatten, fern };
}

/**
 * Zu jeder Sorte Netz einer Szene ein Dreieck ohne Fläche: dasselbe Material, dieselbe Art (Instanzen, Knochen, Punkte),
 * dieselben Angaben je Ecke und derselbe Schatten, also dieselben Programme. So zeichnet schon das Aufwärmen mit jedem
 * einmal, auch wenn seine Teile noch unsichtbar, leer oder außerhalb des Bilds sind: Regen, Kurvenschilder, Gras, der
 * Ladestopp. Bis dahin ruckelte jedes bei seinem ersten Auftritt.
 * In der Szene sind sie nur zwischen dazu() und weg(). Ein Teil sind die Dreiecke, die mit demselben Programm zeichnen: ein
 * Stoff, eine Art Netz (sparsam.js), dieselben Angaben je Ecke. auftrag(ziel, kamera, nur) lässt sie für dieses Ziel
 * übersetzen, zeichnen(ziel, nur) zeichnet sie Teil für Teil hinein, ohne den Rest der Szene, jedes einmal. schatten(ziel,
 * nur) zeichnet bloß ihre Schatten, fern(karte, auto, nur) von jeder Art Netz eins in die ferne Karte. nur: erst einmal bloß
 * diese (probebild).
 */
function sortenMuster(scene) {
  const gruppe = new THREE.Group();
  const formen = new Map(); // Angaben je Ecke → Dreieck damit
  const da = new Set();
  const teile = new Map();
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
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.geometry.attributes.position) return;
    const sorte = angaben(o.geometry);
    for (const mat of [o.material].flat()) {
      const k = [mat.uuid, o.type, !!o.isInstancedMesh, !!o.instanceColor, o.castShadow, o.customDepthMaterial?.uuid, sorte].join();
      if (da.has(k)) continue;
      da.add(k);
      const g = o.isSprite ? null : dreieck(o.geometry, sorte);
      let p;
      if (o.isSprite) {
        p = new THREE.Sprite(mat);
        p.scale.setScalar(0);
        p.updateMatrixWorld();
      } else if (o.isInstancedMesh) {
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
      p.matrixAutoUpdate = false;
      const a = art(p, p.geometry);
      const t = [mat.uuid, a, sorte].join();
      if (!teile.has(t)) teile.set(t, { stoff: mat, a, muster: [] });
      teile.get(t).muster.push(p);
    }
  });
  const alle = [...teile.values()];
  const jedes = alle.flatMap((t) => t.muster);
  // was noch in Auftrag geht, zeichnet und Schatten wirft
  const offen = { auftrag: new Set(alle), welt: new Set(alle), schatten: new Set(alle.filter((t) => t.muster.some((p) => p.castShadow))) };
  const fernArten = new Map();
  for (const p of jedes) if (p.isMesh) fernArten.set(art(p, p.geometry), p);
  const nimm = (menge, nur) => [...menge].filter((t) => !nur || nur.get(t.stoff)?.has(t.a));
  const gebaut = new Set(); // Programme, die schon gezeichnet haben
  const lichter = () => scene.traverse((o) => o.isLight && o.layers.enable(WARM_LAYER));
  const bild = (muster, ziel, schatten) => {
    const { renderer } = m;
    const sonne = m.sky.sun.shadow.camera.layers;
    const { mask } = sonne;
    const kamera = new THREE.PerspectiveCamera();
    kamera.layers.set(WARM_LAYER);
    lichter();
    gruppe.add(...muster);
    scene.add(gruppe);
    const { matrixWorldAutoUpdate: auto, onBeforeRender: davor } = scene;
    scene.matrixWorldAutoUpdate = false;
    // (das Cockpit baute für diese Kamera von außen die Figur am Steuer)
    scene.onBeforeRender = () => {};
    // (die Karte der Sonne sieht sonst jeden Werfer der Szene, bei jedem Stück von neuem)
    sonne.set(WARM_LAYER);
    renderer.shadowMap.needsUpdate = schatten;
    renderer.setRenderTarget(ziel);
    try {
      renderer.render(scene, kamera);
    } finally {
      renderer.setRenderTarget(null);
      sonne.mask = mask;
      scene.matrixWorldAutoUpdate = auto;
      scene.onBeforeRender = davor;
      scene.remove(gruppe);
      gruppe.clear();
    }
  };
  return {
    dazu() {
      gruppe.add(...jedes);
      scene.add(gruppe);
    },
    weg() {
      scene.remove(gruppe);
      gruppe.clear();
    },
    auftrag(ziel, kamera, nur = null) {
      const { renderer } = m;
      const liste = nimm(offen.auftrag, nur);
      if (!liste.length) return;
      for (const t of liste) offen.auftrag.delete(t);
      gruppe.add(...liste.flatMap((t) => t.muster));
      renderer.setRenderTarget(ziel);
      try {
        renderer.compile(gruppe, kamera, scene);
      } finally {
        renderer.setRenderTarget(null);
        gruppe.clear();
      }
    },
    *fern(karte, auto, nur = null) {
      lichter();
      for (const [a, p] of [...fernArten]) {
        if (nur && !nur.has(a)) continue;
        fernArten.delete(a);
        gruppe.add(p);
        scene.add(gruppe);
        try {
          karte.warm(m.renderer, scene, auto, WARM_LAYER);
          warteAufKarte();
        } finally {
          this.weg();
        }
        yield;
      }
    },
    *schatten(ziel, nur = null) {
      for (const t of nimm(offen.schatten, nur)) {
        offen.schatten.delete(t);
        const werfer = t.muster.filter((p) => p.castShadow);
        // (danach sieht die Kamera sie nicht mehr)
        for (const p of werfer) p.onAfterShadow = () => p.layers.disable(WARM_LAYER);
        bild(werfer, ziel, true);
        for (const p of werfer) {
          delete p.onAfterShadow;
          p.layers.enableAll();
        }
        warteAufKarte();
        yield;
      }
    },
    *zeichnen(ziel, nur = null) {
      const { properties } = m.renderer;
      const liste = nimm(offen.welt, nur);
      const bereit = ({ stoff }) => [...(properties.get(stoff).programs?.values() ?? [])].every((p) => p.isReady());
      let bis = performance.now() + GEDULD;
      while (liste.length) {
        // zuerst, was schon übersetzt ist
        const i = geduldig && performance.now() < bis ? liste.findIndex(bereit) : 0;
        if (i < 0) {
          yield WARTE;
          continue;
        }
        bis = performance.now() + GEDULD;
        const [t] = liste.splice(i, 1);
        offen.welt.delete(t);
        bild(t.muster, ziel, false);
        const programm = properties.get(fuer(t.stoff, t.a) ?? t.stoff).currentProgram;
        if (!gebaut.has(programm)) warteAufKarte();
        gebaut.add(programm);
        yield;
      }
    },
    frei() {
      this.weg();
      for (const p of jedes) if (p.isInstancedMesh) p.dispose();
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

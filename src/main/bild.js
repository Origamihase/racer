// Das Bild (aus main.js gelöst): Welt → Regentropfen/Effekte → Cockpit → Effekte über allem → Facecam, dazu
// Rückspiegel, Rückfahrkamera, Seitenfenster der Facecam, das Blitzerfoto und die Standbilder des BrunnenTV-Albums.
// Renderer, Szenen, Kameras, Render-Ziele und Einstellungen kommen über den Kontext m (scenes/context.js); main.js
// legt die Effekte über allem und die Leinwand des Fotos an derselben Stelle wie früher an (initBild).
import * as THREE from 'three';
import { sunUniforms } from '../curve.js';
import { BODY } from '../models/teslaShape.js';
import { EYE } from '../cockpit/cockpit.js';
import { flushLiveCanvases } from '../cockpit/livecanvas.js';
import { FANG_LAYER } from '../world/xxl/fangboden.js';
import { Verkehrslicht } from '../world/xxl/lichtkarte.js';
import { stillShot, STILL } from '../world/xxl/brunnentv.js';
import { storePicture, PIC_MAX } from '../save.js';
import { laternenSpiegeln, Spiegelungen } from '../fx/spiegelung.js';
import { nassUniforms } from '../world/road.js';
import { platzDunst } from '../world/sky.js';
import { ohneWurf } from '../util.js';
import { leinwandLesbar } from '../lesbar.js';
import { NAH, carMatrix, localToWorld, tmpV, tmpV2 } from './kameras.js';
import { vorVerfolgerbild, nachVerfolgerbild } from '../camera/verfolger.js';
import { m } from '../scenes/context.js';
import { SPIEGEL } from '../world/spiegel.js';
import { fernZoom } from '../models/vehicles.js';
import { vorsSchild, mitBlitz, glanz, zeichenImFoto, kringel } from './beweisfoto.js';
import { mitSelfie } from './selfie.js';

// Bildeffekte über dem fertigen Bild aus Welt und Cockpit (sonst wirkt das Cockpit wie aufgeklebt):
// Vignette, Blitz und Überblendung per Mischung; Frosch-Grünstich und Funkloch-Bildstörung brauchen
// das fertige Bild, dafür wird es nur in diesen Momenten kopiert.
export let postScene = null;
let screenSize = null;
let screenTex = null;
let postMat = null;
// Blitzerfoto
let photoCanvas = null;
let photoCtx = null;

/** Effekte über allem (mit den Werten U des Weltbilds) und die Leinwand des Blitzerfotos anlegen. */
export function initBild(U) {
  postScene = new THREE.Scene();
  screenSize = new THREE.Vector2();
  postMat = new THREE.ShaderMaterial({
    uniforms: {
      tScreen: { value: null },
      uCopy: { value: 0 },
      uFade: U.uFade,
      uFlash: U.uFlash,
      uFlashColor: U.uFlashColor,
      uVignette: U.uVignette,
      uGreen: U.uGreen,
      uGlitch: U.uGlitch,
      uTime: U.uTime,
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
    uniform sampler2D tScreen;
    uniform float uCopy;
    uniform float uFade;
    uniform float uFlash;
    uniform vec3 uFlashColor;
    uniform float uVignette;
    uniform float uGreen;
    uniform float uGlitch;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 vc = vUv - 0.5;
      // gleiche Vignette wie im Weltbild (dort vor, hier nach der sRGB-Kodierung)
      float vig = pow(max(0.0, 1.0 - dot(vc, vc) * uVignette), 0.4545);
      float f = clamp(uFlash, 0.0, 1.0);
      float k = 1.0 - clamp(uFade, 0.0, 1.0);
      vec3 flash = min(uFlashColor * 4.0, vec3(1.0)) * f;
      if (uCopy > 0.5) {
        vec2 uv = vUv;
        if (uGlitch > 0.0) {
          float band = floor(uv.y * 30.0) + floor(uTime * 24.0);
          float r = fract(sin(band * 91.7) * 4375.85);
          uv.x += (r - 0.5) * 0.08 * uGlitch * step(0.6, r);
        }
        vec3 c = texture2D(tScreen, uv).rgb;
        float g = dot(c, vec3(0.3, 0.6, 0.1));
        c = mix(c, vec3(0.08, 1.0, 0.25) * (0.3 + g), uGreen * 0.65);
        gl_FragColor = vec4((c * vig * (1.0 - f) + flash) * k, 1.0);
      } else {
        // vormultipliziert: Bild * (1 - a) + Farbe
        gl_FragColor = vec4(flash * k, 1.0 - vig * (1.0 - f) * k);
      }
    }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  postQuad.frustumCulled = false;
  postScene.add(postQuad);

  photoCanvas = document.createElement('canvas');
  photoCanvas.width = 360;
  photoCanvas.height = 270;
  photoCtx = photoCanvas.getContext('2d');
}

// BrunnenTV-Album: ein Standbild jeder Folge (takeAlbumShot, 16:9, angezeigt halb so groß), reihum aus vier
// Blickwinkeln (brunnentv.js stillShot); Kamera und Leinwand entstehen erst bei der ersten Folge der Reise. t: Sekunde
// der Folge, q: Güte der Kodierung
export const ALBUM_PIC = { w: 288, h: 162, t: STILL.t, q: [0.72, 0.5] };
let albumCam = null;
let albumCanvas = null;
export let albumLast = null; // zuletzt aufgenommen (Prüfbilder, __MA.album): { n, pose (Blickwinkel), chars, type, stored, ms }

// das Spiel bestellt ein Foto: vom Blitzer ({ kmh, clock, limit }, ui.photo), von einem gefundenen Schild ({ schild },
// ui.beweisfoto) oder das Selfie vor der Großfamilie ({ selfie: Ortsdurchfahrt, fertig(url) }); aufgenommen wird es im nächsten
// Bild vor der Welt (renderFrame)
let photoRequest = null;
let blitzerfoto = null;
export function requestPhoto(o) {
  photoRequest = o;
}

let frameNo = 0;
let redrawAll = false; // __MA.redraw: jeden Durchgang neu zeichnen, auch die mit eigenem Takt
// Lage der Facecam in diesem Bild (ui.placeFacecam) oder null
let facecamBox = null;
export function setFacecamBox(box) {
  facecamBox = box;
}

/**
 * Denselben Stand noch einmal zeichnen, ohne dass die Welt weiterläuft (__MA.redraw, Vergleichsbilder): Jeder
 * Durchgang läuft neu, mit neuer Schattenkarte – auch Rückspiegel und Rückfahrkamera, die sonst ihren eigenen Takt
 * haben, und Facecam und Seitenfenster, die sonst nur jedes zweite oder dritte Bild und in der Pause gar nicht gefilmt
 * werden.
 * mitFacecam: Facecam und Seitenfenster auch dann filmen, wenn die Facecam in diesem Fenster keinen Platz hat (die
 * Prüfstände zeichnen 640 × 360, ui.facecamTarget braucht mehr). So kann die Welt-Probe das Bild zählen, das beim
 * Spielen im Cockpit jedes zweite oder dritte ist; das Bild selbst gilt nur für diese Zählung.
 */
export function redraw(cockpitOn, mitFacecam = false) {
  redrawAll = true;
  const box = facecamBox;
  // (unten links, so klein wie die kleinste, die es im Spiel gibt: ui.js FC_MIN_W)
  if (mitFacecam && cockpitOn && !box) facecamBox = { x: 14, y: window.innerHeight - 14 - 94.5, w: 168, h: 94.5, r: 12, alpha: 1 };
  try {
    renderFrame(cockpitOn);
  } finally {
    redrawAll = false;
    facecamBox = box;
  }
}

/** Die Scheibenwischer des Wagens, von außen gesehen (Drohne, Titel, Fotos), so wie sie im Cockpit gerade stehen. */
const stelleWischer = () => m.tesla.setWipers(m.windshield.angles[0], m.windshield.angles[1]);

function renderWorld(cam, { cockpitOn, drops }) {
  const { renderer, tesla, U } = m;
  tesla.root.visible = !cockpitOn;
  // (auch auf Fotos aus dem Cockpit heraus)
  if (!cockpitOn) stelleWischer();
  renderer.setRenderTarget(m.worldRT);
  // Nur die Außenkamera des Platzes und das Album. Kein Umschalten im Spiegel oder bei der Weiterfahrt.
  const platz = !cockpitOn && (m.gegen.platz || cam === albumCam);
  const folgt = !cockpitOn && cam === m.camera && m.verfolger;
  if (platz) platzDunst(true, m.game.weather?.level);
  try {
    if (folgt) vorVerfolgerbild();
    renderer.render(m.scene, cam);
  } finally {
    if (folgt) nachVerfolgerbild();
    if (platz) platzDunst(false);
  }
  renderer.setRenderTarget(null);
  U.uDrops.value = drops ? 1 : 0;
  // mit Cockpit kommen Blitz, Vignette & Co. erst danach über das ganze Bild (postPass)
  U.uPost.value = cockpitOn ? 0 : 1;
  if (!cockpitOn) renderer.render(m.compScene, m.compCam);
}

/**
 * Das Cockpit und dahinter das fertige Weltbild, in einem Durchgang: Erst zeichnet der Innenraum, dann füllt das Weltbild,
 * was er frei lässt (z = w in fx/windshield.js), zuletzt kommen Scheiben, Tropfen und alles andere Durchsichtige. Bis zum
 * 29.12.2026 lag das Weltbild zuerst auf dem ganzen Bildschirm, und Armaturenbrett, Lenkrad und Dachhimmel deckten danach
 * über die Hälfte davon wieder zu: Seine Farben, im Regen auch Wasserfilm und Lichthöfe, waren dort umsonst gerechnet.
 * Das Bild ist dasselbe bis auf einzelne Kantenpunkte (tools/lib/blickfeld.mjs RANG_PUNKTE).
 */
function renderCockpit() {
  const { renderer, cockpit, windshield, compInnen } = m;
  // (erst jetzt hinein: Beim Laden übersetzte renderer.compile das Programm sonst ein zweites Mal, mit den Lichtern des Cockpits)
  if (!compInnen.parent) cockpit.scene.add(compInnen);
  // Der Vorpass der nassen Scheibe zeichnet in ein eigenes Bild: vorher, nicht mitten im Durchgang des Bildschirms
  windshield.project(renderer);
  windshield.vorab = true;
  try {
    renderer.render(cockpit.scene, m.cockpitCam);
  } finally {
    windshield.vorab = false;
  }
}

const kopf = { pos: new THREE.Vector3(), q: new THREE.Quaternion(), qc: new THREE.Quaternion(), rel: new THREE.Matrix4(), inv: new THREE.Matrix4(), rp: new THREE.Vector3(), rq: new THREE.Quaternion(), sc: new THREE.Vector3() };
/**
 * Kamera im Cockpit bei Linksverkehr: merkt die Lage (kopf.pos, kopf.q) und setzt die Kamera der Welt auf die
 * gespiegelte Lage im Wagen (x im Wagen umgekehrt, Drehung gleich); kopf.qc ist die Drehung für die Kamera des
 * Cockpits (Drehung im Wagen gespiegelt: x, −y, −z, w).
 */
function spiegelKopf(camera) {
  camera.updateMatrixWorld();
  kopf.pos.copy(camera.position);
  kopf.q.copy(camera.quaternion);
  kopf.rel.copy(kopf.inv.copy(carMatrix).invert()).multiply(camera.matrixWorld);
  kopf.rel.decompose(kopf.rp, kopf.rq, kopf.sc);
  // Cockpit: gleiche Stelle, gespiegelte Drehung im Wagen
  const q = kopf.rq;
  const carQ = tmpQ.setFromRotationMatrix(carMatrix);
  kopf.qc.set(q.x, -q.y, -q.z, q.w).premultiply(carQ);
  // Welt: gespiegelte Stelle, gleiche Drehung
  kopf.rp.x = -kopf.rp.x;
  camera.position.copy(kopf.rp.applyMatrix4(carMatrix));
  camera.updateMatrixWorld();
}
const tmpQ = new THREE.Quaternion();

/**
 * Nachts: Scheinwerfer und Rücklichter aller Autos auf die Straße (world/xxl/lichtkarte.js), so wie sie in diesem Bild
 * stehen. Der eigene Wagen wirft hier nur sein rotes Licht nach hinten, sein Abblendlicht rechnet jede Fläche genau
 * (curve.js cwKegel).
 */
const verkehrslicht = new Verkehrslicht();
const strahlen = (autos) => {
  for (const { v } of autos) {
    const g = v.group;
    if (g.visible) verkehrslicht.wagen(g.position.x, -g.position.z, g.rotation.y, v.length, v.brake, g.scale.x);
  }
};
function lichterDerAutos() {
  if (sunUniforms.uLampe.value <= 0) return;
  verkehrslicht.leeren();
  if (m.traffic.group.visible) {
    strahlen(m.traffic.cars);
    strahlen(m.traffic.oncoming);
  }
  strahlen(m.gegen.cars);
  const e = carMatrix.elements;
  verkehrslicht.wagen(e[12], -e[14], Math.atan2(e[8], e[10]), BODY.L, m.tesla.bremst, 1, false);
  verkehrslicht.fertig();
}

const TESLA = { breit: 1.85, hoch: 1.44 }; // der eigene Wagen, ohne Außenspiegel
let spiegelungen = null;
/** Das Netz der Spiegelbilder in die Szene hängen, noch unsichtbar: So entsteht sein Programm beim Laden (warmPrograms). */
export function baueSpiegelungen() {
  if (spiegelungen) return;
  spiegelungen = ohneWurf(() => new Spiegelungen(m.xxl.mats.trockenU));
  m.scene.add(spiegelungen.mesh);
}
/**
 * Im Regen: die Spiegelbilder aller Autos auf der nassen Straße (fx/spiegelung.js), so wie sie in diesem Bild stehen, und
 * nachts die der Laternen. Trocken spiegelt nichts, und es wird auch nichts dafür gerechnet.
 */
function spiegelnDerStrasse(cockpitOn) {
  if (nassUniforms.uNass.value <= 0.02) {
    nassUniforms.uLaternenN.value = 0;
    if (spiegelungen) spiegelungen.mesh.visible = false;
    return;
  }
  baueSpiegelungen();
  laternenSpiegeln(m.xxl.licht);
  spiegelungen.leeren();
  const einer = (v, g, k) => spiegelungen.wagen(g.position.x, g.position.y, g.position.z, g.rotation.y, v.length, v.width, v.height, v.farbe ?? 0x8a8f96, v.brake, k);
  const alle = (autos) => {
    for (const { v } of autos) if (v.group.visible) einer(v, v.group, v.group.scale.x);
  };
  if (m.traffic.group.visible) {
    alle(m.traffic.cars);
    alle(m.traffic.oncoming);
  }
  alle(m.gegen.cars);
  if (!cockpitOn) {
    const e = carMatrix.elements;
    spiegelungen.wagen(e[12], 0, e[14], Math.atan2(e[8], e[10]), BODY.L, TESLA.breit, TESLA.hoch, 0x0b0c0e, m.tesla.bremst);
  }
  spiegelungen.fertig();
}

export function renderFrame(cockpitOn) {
  const { renderer, scene, camera } = m;
  frameNo++;
  // Nur die laufende Welt hat einen Bauplan. Ein Bild kann auch ohne Landschaft entstehen.
  const raten = m.xxl?.raten;
  // Vor netze.bild prüfen, ob dieses Bild schon für einen anderen Upload gebraucht wird.
  m.xxl?.signs?.vorladen(renderer);
  raten?.netze.bild(renderer, m.xxl.s, raten.ms === Infinity);
  // neue Bilder von Mittelbildschirm und OMI auf die Grafikkarte, bevor der erste Durchgang beginnt
  flushLiveCanvases(renderer);
  // Verkehr: weit vom Auge des Bilds die Fernform (models/fernform.js), für alle Durchgänge dieses Bilds dieselbe
  const zoom = fernZoom(camera);
  m.traffic.formen(camera.position.x, camera.position.z, zoom);
  m.gegen.formen(camera.position.x, camera.position.z, zoom);
  lichterDerAutos();
  spiegelnDerStrasse(cockpitOn);
  // Ist der Wagen von außen zu sehen, stehen seine Wischer wie im Cockpit
  if (!cockpitOn) stelleWischer();
  // Wo jedes Teil der Szene steht, rechnet ein Bild nur einmal: Zwischen seinen Durchgängen (weite Schattenkarte,
  // Spiegel, Hauptbild, Seitenfenster) bewegt sich nichts, und three.js rechnete es sonst vor jedem neu
  scene.updateMatrixWorld();
  scene.matrixWorldAutoUpdate = false;
  try {
    durchgaenge(cockpitOn);
  } finally {
    scene.matrixWorldAutoUpdate = true;
  }
}

/** Die Durchgänge eines Bilds (renderFrame hat alles gestellt). */
function durchgaenge(cockpitOn) {
  const { renderer, scene, tesla, cockpit, camera, facecam, simT } = m;
  // die weite Schattenkarte (Schatten der Landschaft) gilt für alle Durchgänge dieses Bilds
  m.sky.far.render(renderer, scene, tesla.root);
  // Auf dem Windows-ARM-Notebook blinkten beim Fahren ganze Schatten, wenn beide Karten direkt
  // aufeinanderfolgten. Die Befehle der weiten Karte vorher abschicken, ohne auf die GPU zu warten.
  if (m.quality.shadows) renderer.getContext().flush();
  // Die erste Kamera dieses Bilds zeichnet die feine Karte. Three setzt needsUpdate danach
  // zurück. Spiegel, Rückfahrkamera und Frontscheibe sehen so dieselben aktuellen Schatten,
  // auch wenn in diesem Bild nur eine der beiden Kameras nach hinten an der Reihe ist.
  renderer.shadowMap.needsUpdate = m.quality.shadows;
  // Innen- und Außenspiegel: immer das Spiegelbild der Straße (die Kofferraum-Kamera zeigt der Mittelbildschirm)
  if (cockpitOn && (redrawAll || frameNo % m.mirrorEvery() === 0)) {
    const rearCam = m.rearCam;
    // Rückspiegel: Blick nach hinten
    rearCam.position.copy(localToWorld(tmpV2.set(0, 1.32, 0.9)));
    rearCam.lookAt(localToWorld(tmpV2.set(0, 1.05, 40)));
    tesla.root.visible = false;
    renderer.setRenderTarget(m.mirrorRT);
    renderer.render(scene, rearCam);
  }
  // Rückfahrkamera für den Mittelbildschirm: nur in R und nur mit Cockpit (cockpit.rear.on), in halber Bildrate
  if (cockpitOn && cockpit.rear.on) {
    tesla.root.visible = false;
    cockpit.rear.render(renderer, scene, localToWorld, simT, m.settings.quality, redrawAll);
  }
  // Schon der Aufruf von toBlob kann 15 ms dauern. Erst im Bild nach dem Blitz
  // kodieren, bevor ein neues Foto dieselbe Leinwand beschreibt. toBlob nimmt
  // die Pixel beim Aufruf auf, auch wenn das JPEG erst später ankommt.
  if (blitzerfoto) {
    const { kmh, clock } = blitzerfoto;
    blitzerfoto = null;
    encodePicture(photoCanvas, 'image/jpeg', 0.82).then((url) => m.ui.photo(url, kmh, clock));
  }
  if (photoRequest) {
    // Fotos stellen Figuren und Blitzlicht um: Sie rechnen die Lagen selbst, und danach gilt wieder die Fahrt
    scene.matrixWorldAutoUpdate = true;
    if (photoRequest.schild) takeBeweis(photoRequest.schild);
    else if (photoRequest.selfie) takeSelfie(photoRequest);
    else takePhoto(photoRequest);
    photoRequest = null;
    scene.updateMatrixWorld();
    scene.matrixWorldAutoUpdate = false;
    // Beim Blitzerfoto wirft der eigene Wagen Schatten, im Cockpit ist er ausgeblendet.
    if (cockpitOn) renderer.shadowMap.needsUpdate = m.quality.shadows;
  }
  // Linksverkehr (world/spiegel.js): Die Welt wird gespiegelt gezeichnet, das Cockpit nicht. Damit das Auge auf dem
  // Fahrersitz links bleibt und Kopf und Innenraum zur echten Kurve drehen, sitzt die Kamera der Welt in der
  // Simulation rechts (gespiegelte Lage im Wagen) und die des Cockpits schaut gespiegelt (Drehung im Wagen)
  const mirrored = cockpitOn && SPIEGEL.on;
  if (mirrored) spiegelKopf(camera);
  const cockpitCam = m.cockpitCam;
  if (cockpitOn) {
    // schon vor dem Weltbild: Der Wasserfilm der Frontscheibe gehört zum Cockpit und wird im Kompositionsdurchgang
    // (renderWorld) mit dieser Kamera auf das Bild gelegt (fx/windshield.js project, main.js windshield.update).
    // (Audit 9, Befund RD5, 16.12.2026: Er nahm die Kamera der Welt, die im Linksverkehr dabei auf dem gespiegelten
    // Sitz sitzt – Film und Wischspuren lagen ein Drittel der Bildbreite zu weit links.)
    cockpitCam.position.copy(mirrored ? kopf.pos : camera.position);
    cockpitCam.quaternion.copy(mirrored ? kopf.qc : camera.quaternion);
    cockpitCam.fov = camera.fov;
    cockpitCam.aspect = camera.aspect;
    cockpitCam.updateProjectionMatrix();
  }
  renderWorld(camera, { cockpitOn, drops: cockpitOn });
  if (mirrored) {
    camera.position.copy(kopf.pos);
    camera.quaternion.copy(kopf.q);
    camera.updateMatrixWorld();
  }
  if (cockpitOn) {
    // Die rote REC-Lampe der Stream-Kamera blinkte sonst als verwischter roter Fleck durch den halbdurchsichtigen Chat
    const led = cockpit.recLed;
    const r = m.ui.chatRect;
    if (led.visible && r) {
      led.getWorldPosition(tmpV).project(cockpitCam);
      const x = ((tmpV.x + 1) / 2) * window.innerWidth;
      const y = ((1 - tmpV.y) / 2) * window.innerHeight;
      if (x > r.left - 8 && x < r.right + 8 && y > r.top - 8 && y < r.bottom + 8) led.visible = false;
    }
    renderCockpit();
    renderer.autoClear = false;
    postPass();
    // Facecam als Teil des Stream-Overlays über allem (Rahmen aus ui.js); neu gefilmt nur jedes 2. bzw. 3. Bild,
    // in der Pause gar nicht
    const fc = facecamBox;
    if (fc) {
      // (nach einem Zeitsprung – Pause, Test – sofort, damit nie ein altes Bild stehen bleibt)
      const due = redrawAll || (!m.paused && (frameNo % Math.max(2, m.mirrorEvery()) === 0 || Math.abs(simT - facecam.shotT) > 0.3));
      if (!facecam.ready || due) {
        if (m.sideOn()) renderSide();
        facecam.render(renderer, fc, m.settings.quality === 'auto' ? 'hoch' : m.settings.quality);
        facecam.shotT = simT;
      }
      facecam.draw(renderer, fc, { alpha: fc.alpha, glitch: m.U.uGlitch.value, t: simT });
    }
    renderer.autoClear = true;
  }
}

/** Seitenfenster der Facecam: die Welt links neben dem Wagen, vom Kopf des Fahrers aus (ohne den eigenen Wagen). */
function renderSide() {
  const { renderer, sideCam } = m;
  // Linksverkehr: Die Welt wird gespiegelt gezeichnet (world/spiegel.js), der Fahrersitz liegt dann in der Simulation
  // rechts, und links im Bild ist rechts in der Simulation – wie beim Hauptbild (spiegelKopf) sitzt die Kamera dort.
  // (Audit 9, Befund RD2, 16.12.2026: Sie saß links und schaute nach links, das gespiegelte Bild zeigte Fahrspuren und
  // Gegenfahrbahn statt Seitenstreifen, und die Landschaft lief rückwärts durchs Fenster.)
  const sx = SPIEGEL.on ? -1 : 1;
  sideCam.position.copy(localToWorld(tmpV2.set(sx * EYE.x, EYE.y, EYE.z)));
  // (waagerecht: Dann steht der Horizont im Fenster so hoch wie in der Heckscheibe, und Hauswände stehen gerade)
  sideCam.lookAt(localToWorld(tmpV2.set(sx * (EYE.x - 30), EYE.y, EYE.z)));
  // Der Ausschnitt liegt neben der Bildmitte (weiter nach hinten als nach vorn, main.js SIDE). Im Linksverkehr dreht
  // spiegel.js das Bild an der Mitte um, also liegt er dort auf der anderen Seite
  const { view } = sideCam;
  const ab = sx < 0 ? view.fullWidth - view.width : 0;
  if (view.offsetX !== ab) {
    view.offsetX = ab;
    sideCam.updateProjectionMatrix();
  }
  m.tesla.root.visible = false;
  // die Innenraumleuchte bleibt in der Szene (gleiche Zahl Lichter, models/tesla.js), leuchtet hier aber nicht
  const licht = m.tesla.cabinLight.intensity;
  m.tesla.cabinLight.intensity = 0;
  const clear = renderer.autoClear;
  renderer.autoClear = true;
  renderer.setRenderTarget(m.sideRT);
  renderer.render(m.scene, sideCam);
  renderer.setRenderTarget(null);
  renderer.autoClear = clear;
  m.tesla.cabinLight.intensity = licht;
}

/** Effekte über Welt und Cockpit zusammen (siehe postMat). */
function postPass() {
  const { renderer, U } = m;
  const copy = U.uGreen.value > 0.001 || U.uGlitch.value > 0.001;
  if (copy) {
    renderer.getDrawingBufferSize(screenSize);
    if (!screenTex || screenTex.image.width !== screenSize.x || screenTex.image.height !== screenSize.y) {
      if (screenTex) screenTex.dispose();
      screenTex = new THREE.FramebufferTexture(screenSize.x, screenSize.y);
      postMat.uniforms.tScreen.value = screenTex;
    }
    renderer.copyFramebufferToTexture(screenTex);
  }
  postMat.uniforms.uCopy.value = copy ? 1 : 0;
  renderer.render(postScene, m.compCam);
}

/**
 * Die Welt mit photoCam auf die Leinwand der Fotos (photoCtx): immer 4:3 (wie das Polaroid), auch auf dem Handy hochkant:
 * das Bild wird dafür verzerrt gerendert und beim Kopieren ins 4:3-Foto wieder entzerrt.
 */
function knipsen() {
  const { renderer, U, photoCam } = m;
  // nur ein Hauch Blitz über dem ganzen Bild (mehr macht das Foto grau und flau)
  const fl = U.uFlash.value;
  U.uFlash.value = 0.01;
  renderer.shadowMap.needsUpdate = m.quality.shadows;
  renderWorld(photoCam, { cockpitOn: false, drops: false });
  U.uFlash.value = fl;
  photoCtx.drawImage(renderer.domElement, 0, 0, renderer.domElement.width, renderer.domElement.height, 0, 0, photoCanvas.width, photoCanvas.height);
}

/** Blitzerfoto: der Tesla von vorne, Mini Adam hinterm Steuer, im Blitzlicht (limit: das Tempolimit am Blitzer). */
function takePhoto({ kmh, clock, limit = 120 }) {
  const { renderer, tesla, photoCam } = m;
  // ohne Grafik-Kontext kein Foto aus der leeren Leinwand (wie beim Standbild der Folge, takeAlbumShot; Audit 9, ZS7)
  if (renderer.getContext().isContextLost()) return;
  photoCam.aspect = 4 / 3;
  photoCam.fov = 24;
  photoCam.updateProjectionMatrix();
  photoCam.position.copy(localToWorld(tmpV2.set(2.6, 1.55, -10.5)));
  photoCam.lookAt(localToWorld(tmpV2.set(-0.3, 1.05, -0.3)));
  const light = tesla.cabinLight.intensity;
  tesla.cabinLight.intensity = 5;
  knipsen();
  tesla.cabinLight.intensity = light;
  // Datenzeile wie bei echten Blitzern
  photoCtx.fillStyle = 'rgba(0,0,0,0.55)';
  photoCtx.fillRect(0, 238, 360, 32);
  photoCtx.fillStyle = '#ffd21f';
  photoCtx.font = 'bold 17px "Courier New", monospace';
  photoCtx.textAlign = 'left';
  photoCtx.fillText(`${kmh} km/h   ${clock}   ERLAUBT ${limit}`, 10, 260);
  blitzerfoto = { kmh, clock };
}

/**
 * Beweisfoto von einem gefundenen Schild (game/schilderjagd.js): schild = { group, it, lage, feld, name, zeichen (Nummer des
 * falschen Zeichens im Namen), titel, ort }.
 */
function takeBeweis(schild) {
  const { renderer, tesla, photoCam } = m;
  if (renderer.getContext().isContextLost()) return;
  photoCam.aspect = 4 / 3;
  const { near } = photoCam;
  vorsSchild(photoCam, schild);
  mitBlitz(tesla.cabinLight, photoCam, knipsen);
  photoCam.near = near; // (nur hier fehlt, was dicht vor der Kamera steht: Das Selfie zeigt dort Mini Adam)
  glanz(photoCtx);
  const z = zeichenImFoto(photoCam, schild, photoCtx, schild.zeichen, SPIEGEL.on);
  if (z) kringel(photoCtx, z, schild.name[schild.zeichen] === ' ');
  encodePicture(photoCanvas, 'image/jpeg', 0.82).then((url) => m.ui.beweisfoto(url, schild.titel, schild.ort));
}

/** Das Selfie vor der Großfamilie in der Ortsdurchfahrt selfie (selfie.js); fertig(url) bekommt es, sobald es kodiert ist. */
function takeSelfie({ selfie, fertig }) {
  const { renderer, tesla, photoCam } = m;
  const famila = m.xxl.towns.famila(selfie);
  if (!famila || renderer.getContext().isContextLost()) return;
  photoCam.aspect = 4 / 3;
  mitSelfie(photoCam, famila, () => mitBlitz(tesla.cabinLight, photoCam, knipsen));
  encodePicture(photoCanvas, 'image/jpeg', 0.85).then((url) => url && fertig(url));
}

/**
 * Leinwand als data:-URL, ohne das laufende Bild aufzuhalten: toBlob kodiert im Hintergrund (der Inhalt gilt ab dem
 * Aufruf), FileReader macht daraus die URL. Ohne toBlob wie früher mit toDataURL. Klappt es nicht: null.
 * Ein Browser ohne WebP liefert PNG; dann bleibt es bei null, und der Aufrufer nimmt JPEG. Gibt er nur Rauschen heraus
 * (lesbar.js), ebenso: kein Foto statt eines bunten Vierecks.
 */
function encodePicture(canvas, type, q) {
  if (!leinwandLesbar()) return Promise.resolve(null);
  return new Promise((done) => {
    try {
      if (!canvas.toBlob) {
        done(encodeNow(canvas, type, q));
        return;
      }
      canvas.toBlob((blob) => {
        if (!blob || blob.type !== type) return done(null);
        const fr = new FileReader();
        fr.onload = () => done(typeof fr.result === 'string' ? fr.result : null);
        fr.onerror = () => done(null);
        fr.readAsDataURL(blob);
      }, type, q);
    } catch (e) {
      done(null);
    }
  });
}

/** Leinwand als data:-URL, sofort (toDataURL hält das Bild auf, solange es kodiert): Klappt es nicht, null. */
function encodeNow(canvas, type, q) {
  if (!leinwandLesbar()) return null;
  try {
    const url = canvas.toDataURL(type, q);
    return url.startsWith('data:' + type) ? url : null;
  } catch (e) {
    return null;
  }
}

/**
 * Standbild einer BrunnenTV-Folge fürs Album: reihum nach der Nummer der Folge von vorn, dreiviertel, tief
 * oder von oben (brunnentv.js stillShot) zur Sekunde
 * ALBUM_PIC.t, immer 16:9 (wie beim Blitzerfoto verzerrt gerendert und beim Verkleinern entzerrt), ohne
 * Abblenden; als WebP (sonst JPEG) unter eigenem Schlüssel gespeichert (save.js storePicture). Passt es nicht, zeigt
 * das Album für diese Folge eine gezeichnete Karte.
 */
export function takeAlbumShot(r, { sofort = false } = {}) {
  const { renderer, camera, U } = m;
  // Ohne Grafik-Kontext (verloren, main.js pausiert dann) zeichnet renderWorld nichts, kopiert würde die leere Leinwand:
  // dann kein Standbild, das Album zeigt für die Folge die gezeichnete Karte. (Audit 9, Befund ZS7, 16.12.2026: Nach dem
  // Verlust speicherten „Stream beenden“ und „Neustart“ aus der Pause ein durchsichtiges Bild als Standbild der Folge.)
  if (renderer.getContext().isContextLost()) return;
  const t0 = performance.now();
  const P = ALBUM_PIC;
  if (!albumCam) {
    albumCam = new THREE.PerspectiveCamera(46, P.w / P.h, NAH.szene, camera.far);
    albumCam.layers.enable(FANG_LAYER);
    albumCanvas = document.createElement('canvas');
    albumCanvas.width = P.w;
    albumCanvas.height = P.h;
  }
  const pose = stillShot({ x: r.f.x, z: r.f.z }, r.isl, { ...r.fi, dreh: r.dreh }, r.tv.n);
  albumCam.fov = pose.fov;
  albumCam.updateProjectionMatrix();
  albumCam.position.fromArray(pose.pos).applyMatrix4(carMatrix);
  albumCam.lookAt(tmpV2.fromArray(pose.look).applyMatrix4(carMatrix));
  const fade = U.uFade.value;
  U.uFade.value = 0;
  renderer.shadowMap.needsUpdate = m.quality.shadows;
  // Auch mitten im Lauf bleibt das Standbild dem Brunnen vorbehalten.
  if (r.lauf) r.lauf.visible = false;
  try {
    renderWorld(albumCam, { cockpitOn: false, drops: false });
  } finally {
    if (r.lauf) r.lauf.visible = true;
    U.uFade.value = fade;
  }
  const ctx = albumCanvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(renderer.domElement, 0, 0, renderer.domElement.width, renderer.domElement.height, 0, 0, P.w, P.h);
  const shot = { n: r.tv.n, pose: pose.kind, chars: 0, type: null, stored: null, ms: Math.round(performance.now() - t0) };
  // r.tv gehört beim Schreiben womöglich schon zur nächsten Folge. Den Eintrag dieser Aufnahme festhalten.
  const entry = r.tv.entry;
  albumLast = shot;
  // sofort: Die Seite endet jetzt (main.js leaveShot) – nichts Späteres läuft mehr, also gleich kodiert und gespeichert
  if (sofort) {
    let url = null;
    for (const q of P.q) {
      url = encodeNow(albumCanvas, 'image/webp', q) || encodeNow(albumCanvas, 'image/jpeg', q);
      if (!url || url.length <= PIC_MAX) break;
    }
    if (url && url.length > PIC_MAX) url = null;
    shot.chars = url ? url.length : 0;
    shot.type = url ? url.slice(5, url.indexOf(';')) : null;
    shot.stored = !!url && storePicture(shot.n, url, entry);
    return;
  }
  // kodiert wird abseits des Bildes (Audit 3, Befund 13), gespeichert, sobald der Browser Luft hat (alle Bilder lesen
  // und schreiben kostet ein paar ms); bis dahin stored null
  (async () => {
    let url = null;
    for (const q of P.q) {
      url = (await encodePicture(albumCanvas, 'image/webp', q)) || (await encodePicture(albumCanvas, 'image/jpeg', q));
      if (!url || url.length <= PIC_MAX) break;
    }
    if (url && url.length > PIC_MAX) url = null;
    shot.chars = url ? url.length : 0;
    shot.type = url ? url.slice(5, url.indexOf(';')) : null;
    if (!url) return void (shot.stored = false);
    const keep = () => (shot.stored = storePicture(shot.n, url, entry));
    if (window.requestIdleCallback) requestIdleCallback(keep, { timeout: 1500 });
    else setTimeout(keep, 0);
  })();
}

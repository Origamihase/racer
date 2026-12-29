// Weite Schattenkarte: Schatten der Landschaft. Die Schattenkarte der Sonne (sky.js, SHADOW) reicht nur gut 60 m
// zur Seite und 180 m voraus: Bäume, Büsche und Häuser am Rand standen dahinter ohne Schatten auf der Wiese. Diese
// zweite Karte fasst ein Vielfaches (FAR) und ist entsprechend gröber (bei „hoch“ rund 25 × 40 cm je Punkt): Sie
// gilt dort, wo die feine ausläuft, linear mit ihr überblendet (curve.js cwFarLit, getShadow in sky.js), so dass
// beide zusammen überall genau einen Schatten geben.
// Gezeichnet wird in jedem Bild, vor allen anderen Durchgängen: nur, was auf der Ebene FAR_LAYER liegt (Bewuchs,
// Häuser), mit einem Tiefen-Material für alles, gebogen wie die Welt (curve.js biegt three.js' Tiefen-Shader mit).
// Rückseiten statt Vorderseiten: Eine besonnte Fläche liegt dann sicher vor dem, was in der Karte steht, und kann
// sich nicht selbst gestreift beschatten; die abgewandte ist ohnehin ohne Sonne.
import * as THREE from 'three';
import { sunUniforms } from '../curve.js';

/** Was einen weiten Schatten wirft, liegt zusätzlich auf dieser Ebene (mesh.layers.enable). */
export const FAR_LAYER = 5;
// Kasten in Licht-Einheiten wie SHADOW in sky.js (u quer, v längs der Blickrichtung); seine Ränder stehen in curve.js
// (FAR_EDGE, FAR_FAR)
export const FAR = { u: 520, v: 800, back: 90, near: 10, depth: 1500, bias: 0.25 };

const _dir = new THREE.Vector3();
const _m = new THREE.Matrix4();
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/**
 * Der erste Aufruf beider Schattenkarten: ein Dreieck ohne Fläche. Es zeichnet nichts, es stellt nur ein, dass Tiefe ohne
 * Vergleich geschrieben wird (AlwaysDepth).
 *
 * Auf dem Laptop des Eigentümers (Adreno X1-85, Windows auf ARM, Direct3D 11) fehlten in manchen Bildern Stücke der Karten,
 * immer in Kästchen von 8 × 8 Punkten und mitten in Dreiecken. Für ein Bild lag dann ein Stück Wiese, Straße oder Baum in der
 * Sonne (Testfahrten 24.12.2026: „Ab und zu flimmert in der Ansicht nach vorne ortsunabhängig für ein paar Millisekunden ein
 * Stück Wiese ins Bild“, und 28.12.2026). Solche Kästchen gehören zu der groben Tiefe, mit der Grafikkarten Verdecktes früh
 * verwerfen. Ein Aufruf ohne Vergleich nimmt ihr die Grundlage, und die Karte lässt sie für den Rest des Durchgangs weg.
 * Ohne ihn fehlte auf der Fahrt in 104 von 9.161 geprüften Bildern etwas, mit ihm in keinem von über 30.000. Die Bildzeit
 * blieb an zehn von elf Stellen gleich, an einer im dichten Wald sind es 0,5 ms mehr (10,4 statt 9,9). Nachmessen:
 * tools/aufblitzen-geraet.js auf dem Gerät. In der CI zeigt sich der Fehler nicht, tools/himmel-test.mjs hält nur die
 * Reihenfolge fest.
 */
function kartenAnfang() {
  // dieselben Angaben je Ecke wie die Schattenwerfer: kein eigenes Programm
  const form = new THREE.BufferGeometry();
  for (const was of ['position', 'normal']) form.setAttribute(was, new THREE.BufferAttribute(new Float32Array(9), 3));
  // (shadowSide: sonst drehte three.js die Seite für die Karte der Sonne um, und das Material bräuchte zwei Programme)
  const mat = new THREE.MeshDepthMaterial({ side: THREE.BackSide, shadowSide: THREE.BackSide, depthFunc: THREE.AlwaysDepth });
  mat.colorWrite = false;
  mat.allowOverride = false; // die weite Karte zeichnet sonst alles mit einem Material
  const m = new THREE.Mesh(form, mat);
  m.name = 'Kartenanfang';
  m.customDepthMaterial = mat;
  m.castShadow = true;
  m.frustumCulled = false;
  m.renderOrder = -1e9;
  m.layers.set(FAR_LAYER); // keine Kamera eines Bilds sieht ihn, die der Sonne schon (sky.js)
  return m;
}

export class FarShadow {
  constructor() {
    this.size = 0;
    this.on = false;
    this.camera = new THREE.OrthographicCamera(-FAR.u / 2, FAR.u / 2, FAR.v / 2, -FAR.v / 2, FAR.near, FAR.depth);
    this.camera.up.set(0, 0, -1); // wie die Schattenkamera der Sonne: v wächst in Fahrtrichtung (place setzt es)
    this.camera.layers.set(FAR_LAYER);
    // Bewuchs überall in der Fernform (rowcull.js FORMEN): Ein Punkt der Karte ist 25 × 40 cm und gröber
    this.camera.userData.rowLod = 'weit';
    this.camera.matrixAutoUpdate = false;
    this.material = new THREE.MeshDepthMaterial({ side: THREE.BackSide });
    this.material.colorWrite = false;
    this.anfang = kartenAnfang();
    this.rt = null;
    this.setSize(0);
  }

  /** Auflösung der Karte (Punkte je Kante); 0 = aus (dann bleibt eine winzige, leere Karte: alles in der Sonne). */
  setSize(size) {
    const n = size || 4;
    this.on = size > 0;
    if (this.rt && this.rt.width === n) return;
    if (this.rt) this.rt.dispose();
    const depth = new THREE.DepthTexture(n, n, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare; // als sampler2DShadow gelesen: vier Punkte, weich gemittelt
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    // Farbe wird nie geschrieben noch gelesen: ein Kanal zu 8 Bit statt RGBA (bei 2048² 4 statt 16 MB)
    this.rt = new THREE.WebGLRenderTarget(n, n, { depthTexture: depth, generateMipmaps: false, format: THREE.RedFormat, type: THREE.UnsignedByteType });
    this.size = n;
    this.clear = true;
    sunUniforms.uFarMap.value = depth;
    if (!this.on) sunUniforms.uFar.value.x = 0;
  }

  /**
   * Kasten dorthin legen, wohin die Kamera schaut (wie Sky.placeShadow, nur weiter), auf ganze Punkte der Welt
   * eingerastet, damit Schattenkanten beim Fahren nicht flimmern. Die Achsen eU, eV, up und die Verschiebung off
   * (u, v: Lage des Spielers im Rahmen der Sonne) rechnet Sky.placeShadow, wie für die Karte der Sonne: Sie liegen
   * fest in der Welt und drehen sich nur alle FAR_DREH (sky.js) neu aus. Bis zur Testfahrt vom 16.12.2026 drehte sich
   * die Karte Bild für Bild mit dem Kurs und rastete nur auf das Rücken mit s ein.
   */
  place(camera, sunDir, eU, eV, up, off) {
    if (!this.on) return;
    camera.getWorldDirection(_dir);
    const len = Math.hypot(_dir.x, _dir.z);
    const fz = len > 1e-3 ? _dir.z / len : -1;
    const halfZ = FAR.v / 2 / Math.max(Math.abs(eV.z), 0.2);
    const x = camera.position.x * 0.5;
    const z = camera.position.z + fz * (halfZ - FAR.back);
    // auf das Raster in der Welt einrasten (wie Sky.placeShadow), dann längs der Sonne auf den Boden
    const tu = FAR.u / this.size;
    const tv = FAR.v / this.size;
    const u = Math.round((eU.x * x + eU.z * z + off.u) / tu) * tu - off.u;
    const v = Math.round((eV.x * x + eV.z * z + off.v) / tv) * tv - off.v;
    const t = -(u * eU.y + v * eV.y) / sunDir.y;
    const cx = u * eU.x + v * eV.x + t * sunDir.x;
    const cz = u * eU.z + v * eV.z + t * sunDir.z;
    const cam = this.camera;
    cam.up.copy(up);
    cam.position.set(cx, 0, cz).addScaledVector(sunDir, FAR.depth / 2);
    cam.updateMatrix(); // lookAt liest die Lage aus der Matrix
    cam.lookAt(cx, 0, cz);
    cam.updateMatrix();
    cam.updateMatrixWorld(true);
    // Welt → Karte (0 … 1) und Tiefe
    sunUniforms.uFarM.value.multiplyMatrices(BIAS, _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const U = sunUniforms.uFar.value;
    U.x = 1;
    U.y = FAR.bias / (FAR.depth - FAR.near);
    U.w = 1 / this.size;
    U.z = -fz; // Blick längs der Straße (+1 voraus … −1 zurück): dort läuft die Karte lang aus
  }

  /**
   * Beim Start: das Tiefen-Programm für jede Art von Netz der Szene übersetzen (mit und ohne Instanzen …), nicht nur
   * für die, die gerade einen weiten Schatten werfen. Sonst stockte das Bild, sobald unterwegs die erste neue Art
   * dazukommt.
   */
  warm(renderer, scene, car) {
    const { on } = this;
    const lent = [];
    scene.traverse((o) => {
      if (o.isMesh && !o.layers.isEnabled(FAR_LAYER)) {
        o.layers.enable(FAR_LAYER);
        lent.push(o);
      }
    });
    this.on = true;
    try {
      this.karte(renderer, scene, car);
    } finally {
      this.on = on;
      for (const o of lent) o.layers.disable(FAR_LAYER);
      this.clear = true;
    }
  }

  /**
   * Die Karte zeichnen (vor allen anderen Durchgängen des Bilds). car: der eigene Wagen, er bleibt draußen. Er wirft
   * hier keinen Schatten. (Seine Innenraumleuchte steht eigens in der Szene und zählt immer mit, siehe models/tesla.js.)
   */
  render(renderer, scene, car) {
    // Der Anfang der Karten muss das erste Kind der Szene sein: Die Karte der Sonne zeichnet in dieser Reihenfolge, die weite
    // nach renderOrder. Beim Aufwärmen fehlt er noch, compile() übersetzte sonst ein Programm für ihn, das niemand braucht.
    const { children } = scene;
    if (children[0] !== this.anfang) {
      scene.add(this.anfang);
      children.unshift(children.pop());
    }
    this.karte(renderer, scene, car);
  }

  karte(renderer, scene, car) {
    if (!this.on && !this.clear) return;
    const target = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace();
    const level = renderer.getActiveMipmapLevel();
    const { on } = this;
    const shown = car.visible;
    const { autoClear } = renderer;
    const { background, fog } = scene;
    const override = scene.overrideMaterial;
    try {
      renderer.setRenderTarget(this.rt);
      if (on) {
        car.visible = false;
        scene.overrideMaterial = this.material;
        // Nur die Tiefe löschen, ohne Hintergrund. Auch das Löschen selbst kann schon scheitern.
        scene.background = null;
        // Die feine Karte zeichnet three.js ohne Nebel. Die weite braucht ihn ebenso wenig.
        // Sonst übersetzt three.js drei identische Tiefenprogramme unter anderen Schlüsseln.
        scene.fog = null;
        renderer.autoClear = false;
        renderer.clear(false, true, false);
        renderer.render(scene, this.camera);
      } else renderer.clear();
      this.clear = false;
    } finally {
      if (on) {
        renderer.autoClear = autoClear;
        scene.background = background;
        scene.fog = fog;
        scene.overrideMaterial = override;
        car.visible = shown;
      }
      renderer.setRenderTarget(target, face, level);
    }
  }
}

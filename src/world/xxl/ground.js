// Der eine Boden der XXL-Welt: eine weiche Wiese im Kameraraum, knapp unter allen Straßen (y = −0,02), so weit und
// breit wie die Sicht und an den Rändern sanft abfallend (so verschwindet das Ende der Welt im Dunst). Er wird nie geschert und läuft nur mit s mit, darf also kein Muster haben, dessen Gleiten man
// neben einem gescherten Rahmen bemerken würde: nur feines, richtungsloses Gras. Felder, Wege und Teiche sind
// aufgenähte Flicken der Rahmen (siehe roadkit/forest), nie Teil dieses Bodens.
// Wo ein Fluss durch einen Ort fließt (kit/river.js), unter einer Brücke (bridges.js) oder neben der Straße her
// (riverbands.js, drei Löcher je Fluss), hat er ein Loch: ein Band, das der Shader ausspart (setHoles, bis zu HOLES
// zugleich, verteilt von world.js mergeHoles) – Wasser, Ufer und Kaimauern liegen tiefer als er.
import * as THREE from 'three';
import { CURVE_FOLD, W, sunUniforms } from '../../curve.js';
import { farbfeld } from '../oberflaeche.js';
import { GRASS_RGB } from '../../textures.js';
import { mulberry32 } from '../../util.js';
import { stripGeometry } from '../road.js';

export const GROUND_Y = -0.02;
const TILE = 7; // Meter je Texturkachel
// Was mit Versatz nach hinten liegt, rückt flach von der Seite gesehen so weit, dass seine Tiefe an der fernen Ebene
// klemmt (1, wie nach dem Löschen). Es markiert deshalb seine Bildpunkte in der Schablone (stencil): Der Himmel (sky.js)
// und der Fangboden (fangboden.js) zeichnen nur, wo Tiefe und Schablone leer sind – sonst deckten sie an solchen Kanten
// die Wiese zu. Jedes deckende Material mit Versatz nach hinten braucht darum BACK (tools/himmel-test.mjs).
export const STENCIL_BACK = 1;
export const BACK = { stencilWrite: true, stencilRef: STENCIL_BACK, stencilZPass: THREE.ReplaceStencilOp };
// Schichten (Polygon-Offset): Boden ganz unten, darüber Bankette, Flicken, Asphalt, Markierungen (siehe roadkit.js)
// feld: die Äcker der Autobahn (scenery.js), auf Höhe des Bodens. Sie laufen unter den Rampen der Ausfahrten durch und
// liegen deshalb hinter deren Banketten: Mit dem Versatz der Flicken schienen sie ab gut 20 m Entfernung durch den
// Grasstreifen, der nur 2 cm höher liegt, und die Grenze zwischen Gras und Korn wanderte vor dem Wagen her (Code-Audit 11,
// R62-L14, 22.12.2026)
export const LAYER = {
  ground: { polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 8, ...BACK },
  feld: { polygonOffset: true, polygonOffsetFactor: 2.5, polygonOffsetUnits: 5, ...BACK },
  verge: { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, ...BACK },
  patch: { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, ...BACK },
  // Rampenasphalt unter dem Asphalt der Hauptfahrbahn. Bei streifendem Blick auf schmale Dreiecke schob
  // der neigungsabhängige Versatz die Rampe bis hinter die Wiese. Zwei feste Tiefenstufen trennen die Beläge in der Ferne,
  // in der Nähe trennt sie UNTER_Y.
  under: { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2, ...BACK },
  mark: { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 },
  mark2: { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 },
};

/**
 * Um so viel (m) liegt Asphalt tiefer, wo er unter einer anderen Fahrbahn liegt: die Rampe unter der Autobahn, die
 * Einmündung unter der Straße. Beide sind verschieden fein in Dreiecke geteilt und biegen sich mit der Straße, ihre Höhen
 * stimmen deshalb nie ganz überein. Auf gleicher Höhe genügten die zwei Tiefenstufen von LAYER.under nicht: An der Ausfahrt lag
 * von Bild zu Bild einmal die Autobahn oben und einmal die Rampe, in bis zu einem Fünftel des Bilds. Trocken blitzte der
 * andere Belag auf, bei Regen sprangen ganze Pfützen (Testfahrt 28.12.2026: „ab und zu blitzte noch etwas in der Ansicht nach
 * vorne noch auf“). Eine Sehne von 7 m weicht in der engsten Wanne (course.js R_SAG) um 4 mm ab, eine von 10 m auf der
 * engsten Kuppe (R_CREST) um 3 mm.
 * Nur dort, nicht für den ganzen Belag: Die Bankette laufen auf Höhe der Fahrbahn unter ihm durch und bleiben allein durch
 * ihren Versatz dahinter. Der wiegt 6 mm erst ab 3 m vor der Kamera auf (bei 1080 Zeilen), näher am Wagen wüchse Gras über
 * den Asphalt (tools/belag-test.mjs).
 */
export const UNTER_Y = -0.006;

// Bankette laufen in den Boden aus: dieselbe Kachel an derselben Stelle wie der Boden (Lage vor der Krümmung, wie die
// Flusslöcher), Ton und Nässe von dessen Material. Gesetzt von Ground; die Kachel gleitet mit ihm (offset = s / TILE).
// uBoden: die Farbe des Bodens in der Gegend (bodenfarbe.js). Die Kachel zeigt grüne Wiese, die Matrix macht daraus das Gras,
// das Stroh oder die Erde, die dort liegen; als Einheitsmatrix bleibt die Wiese, wie sie ist. Jede Fläche mit einer Kachel
// der Wiese rechnet mit ihr (blendGround, grasBoden, bodenTon), sonst stünde eine Naht im Gras.
const BLEND_U = {
  uGroundMap: { value: null }, uGroundOff: { value: 0 }, uGroundTint: { value: new THREE.Color(1, 1, 1) }, uBoden: { value: new THREE.Matrix3() },
};
export const BODEN = BLEND_U.uBoden.value;
const SCHNEE = `
#ifdef CW_SUN
  diffuseColor.rgb = mix(diffuseColor.rgb, cwWeiss, cwSchneeflecken());
#endif
`;
const GEGEND_GLSL = `diffuseColor.rgb = uBoden * diffuseColor.rgb;${SCHNEE}`;

// Erst nach den Farben der Feldfrüchte auftragen. Unter der geschlossenen Decke haben
// Feld, Bankett und Wiese dieselbe Farbe, auch an der Autobahn.
export function feldSchnee(material) {
  const vorher = material.onBeforeCompile;
  material.onBeforeCompile = (sh, renderer) => {
    vorher(sh, renderer);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + SCHNEE);
  };
  material.customProgramCacheKey = () => 'curved-world-field';
}
/**
 * Material auf den Boden überblenden: share ist ein GLSL-Ausdruck (0 = eigenes Gras, 1 = genau der Boden), attr: der
 * Anteil kommt je Ecke aus dem Attribut aGround (sonst aus dem Fragment-Code davor, z. B. road.js zonePatch).
 */
export function blendGround(material, share, attr = false) {
  const base = material.onBeforeCompile;
  const key = material.customProgramCacheKey;
  material.onBeforeCompile = (sh, renderer) => {
    base(sh, renderer);
    Object.assign(sh.uniforms, BLEND_U);
    sh.vertexShader = (attr ? 'attribute float aGround;\nvarying float vGround;\n' : '') + 'uniform float uGroundOff;\nvarying vec2 vGroundUv;\n'
      + sh.vertexShader.replace(HOLE_AT, HOLE_AT + `\nvGroundUv = vec2(cwPos.x / ${TILE.toFixed(1)}, -cwPos.z / ${TILE.toFixed(1)} + uGroundOff);` + (attr ? '\nvGround = aGround;' : ''));
    sh.fragmentShader = (attr ? 'varying float vGround;\n' : '') + 'uniform sampler2D uGroundMap;\nuniform vec3 uGroundTint;\nuniform mat3 uBoden;\nvarying vec2 vGroundUv;\n'
      + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  diffuseColor.rgb = mix(diffuseColor.rgb, uGroundTint * texture2D(uGroundMap, vGroundUv).rgb, clamp(${share}, 0.0, 1.0));
  ${GEGEND_GLSL}`);
  };
  material.customProgramCacheKey = () => key.call(material) + '|boden';
  return material;
}

/** Eine Fläche, deren Kachel die Wiese ist (Dämme, Ufer, der Boden selbst), nimmt die Farbe der Gegend an. */
export function bodenTon(material) {
  const base = material.onBeforeCompile;
  const key = material.customProgramCacheKey;
  material.onBeforeCompile = (sh, renderer) => {
    base(sh, renderer);
    sh.uniforms.uBoden = BLEND_U.uBoden;
    sh.fragmentShader = 'uniform mat3 uBoden;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n  ${GEGEND_GLSL}`);
  };
  material.customProgramCacheKey = () => key.call(material) + '|gegend';
  return material;
}

/**
 * Farbe des Bodens am Fuß einer Instanz (vGras; world/gras.js): dieselbe Kachel an derselben Stelle wie die Wiese
 * darunter, über ein paar Handbreit gemittelt. So wachsen die Halme aus ihr, auch nass und wo sie heller oder kühler ist.
 */
export function grasBoden(material) {
  const base = material.onBeforeCompile;
  const key = material.customProgramCacheKey;
  material.onBeforeCompile = (sh, renderer) => {
    base(sh, renderer);
    Object.assign(sh.uniforms, BLEND_U);
    sh.vertexShader = 'uniform sampler2D uGroundMap;\nuniform float uGroundOff;\nuniform vec3 uGroundTint;\nuniform mat3 uBoden;\nvarying vec3 vGras;\n'
      + sh.vertexShader.replace(HOLE_AT, HOLE_AT + `\nvGras = uBoden * ( uGroundTint * textureLod( uGroundMap, vec2( cwFuss.x / ${TILE.toFixed(1)}, -cwFuss.z / ${TILE.toFixed(1)} + uGroundOff ), 3.0 ).rgb );`);
    sh.fragmentShader = 'varying vec3 vGras;\n' + sh.fragmentShader;
  };
  material.customProgramCacheKey = () => key.call(material) + '|grasboden';
  return material;
}

/** Feine, weiche Wiese ohne Richtung (kachelbar). */
export function meadowTexture(base = GRASS_RGB, seed = 31) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const rnd = mulberry32(seed);
  // Warmes, trockenes Gras in der Sonne, dazwischen kleine kühle Inseln. Die drei
  // Maßstäbe sind Teil derselben Kachel wie die Wiese selbst.
  const lichtung = farbfeld(S, S, 5, 5, seed + 1);
  const gras = farbfeld(S, S, 28, 26, seed + 2);
  const halm = farbfeld(S, S, 106, 74, seed + 3);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const sonne = lichtung(x, y);
      const n = sonne * 12 + gras(x, y) * 14 + halm(x, y) * 21 + (rnd() - 0.5) * 6;
      const k = (y * S + x) * 4;
      img.data[k] = base[0] + n * 1.15 + sonne * 9;
      img.data[k + 1] = base[1] + n * 0.86 - 8;
      img.data[k + 2] = base[2] + n * 0.47 - 9;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** z-Reihen des Bodens: hinter dem Auto reicht er weiter als die Autobahn (Rückspiegel), vorne bis in den Dunst. */
function groundRows() {
  const rows = [];
  let z = 460;
  while (z > -1820) {
    rows.push(z);
    z -= 2 + Math.abs(z) * 0.02;
  }
  rows.push(-1820);
  return rows;
}

const FLAT = 1100; // so weit nach beiden Seiten ist der Boden eben …
const EDGE = [2700, -8]; // … und fällt dann bis hierher ab (x, y)

/**
 * Spalten des Bodens (x ≥ 0, links gespiegelt). Der Boden biegt und neigt sich mit dem Verlauf der Straße
 * (curveWorld): in einer Kurve mit Steigung ist die wahre Fläche verwunden, jedes Dreieck dazwischen aber eben. Eine
 * schmale Spalte weicht deshalb um bis zu Steigung · Reihenabstand · Spaltenbreite / (4 · Halbmesser) von ihr ab,
 * eine Bahn von Rand zu Rand um die halbe Höhe zwischen zwei Reihen – der Boden läge dann in Balken quer über den
 * Straßen, die nur 2 cm über ihm liegen. Deshalb 4 m schmale Spalten, wo Straßen nah am Spieler liegen (engste
 * Landstraßenkurve, R 110 bei 10 %: unter 4 mm bis 100 m voraus, 1 cm in 400 m), nach außen je Spalte 12 % breiter:
 * neben dem eigenen Weg stehen fremde Straßen nur an Knotenpunkten, wo der Verlauf gerade ist, oder in der Ferne.
 */
function groundCols() {
  const xs = [0];
  for (let x = 0; ;) {
    const w = Math.max(4, x * 0.12);
    // die letzte Spalte schließt bündig an die Böschung an, statt einen schmalen Rest zu lassen
    if (x + w * 1.5 >= FLAT) break;
    x += w;
    xs.push(x);
  }
  xs.push(FLAT);
  return xs;
}

// Löcher der Flüsse: die Lage vor der Krümmung kommt aus dem Vertex-Shader (dort, wo curve.js sie berechnet). Je Loch
// uHoleA = (Punkt der Achse x, z, Richtung des Flusses x, z), uHoleB = (halbe Breite quer, Anfang und Ende längs,
// Schräge der Enden: längs je quer, aus der Scherung des Rahmens)
//
// Das Loch endet einen halben Bildpunkt vor seinem Rand (rand quer, ende längs). Verworfen wird immer der ganze
// Bildpunkt, nach der Lage seiner Mitte; die Böschung füllt aber nur den Teil, den sie wirklich bedeckt. Bis genau an den
// Rand verworfen, fehlte der Boden am fernen Ufer deshalb auch dort, wo der Punkt schon über die Böschung hinausreicht,
// und der Himmel schien durch: eine Reihe heller Striche in der Wiese (Moselkurve vor Cochem, 22.12.2026).
// Unbenutzte Löcher stehen hinten (setHoles): Beim ersten endet die Suche.
export const HOLES = 12;
const HOLE_AT = 'vec4 cwPos = modelMatrix * mvPosition;';
// Hinter engen Landstraßenkurven können zwei ferne Ecken auf gegenüberliegenden Seiten des Wagens
// landen (Traben-Trarbach). cwSink senkt nur die Ecken. Auch dazwischen darf die umgeschlagene Wiese
// nicht wieder über die nahe Straße reichen. Beide Lagen im Weltrahmen, unabhängig von der Kamera.
const BODEN_AT = 'mvPosition = viewMatrix * cwPos;';
const BODEN_VARYINGS = 'varying vec2 vRiverXZ;\nvarying vec2 vBodenXZ;\n';
// Im Kern der Falte senkt cwSink den Boden bereits ganz ab. Ein breites Dreieck mit
// Ecken beiderseits des Kerns kann dazwischen trotzdem quer durchs Cockpit laufen
// (Torfhaus, 1212 m). Darum die Grenze auch zwischen den Ecken prüfen.
const WIESENRAND = /* glsl */ `
  float kern = ${CURVE_FOLD.lo.toFixed(4)} * vRiverXZ.y;
  if (dot(vBodenXZ, vBodenXZ) < kern * kern) discard;`;
const loecher = (rest) => /* glsl */ `vec2 cwPx = dFdx( vRiverXZ );
vec2 cwPy = dFdy( vRiverXZ );
if (-vRiverXZ.y > ${CURVE_FOLD.d.toFixed(1)}) {
  // An den breiten äußeren Dreiecken auch den seitlichen Abstand einbeziehen. Von dort
  // zurückgefaltete Kanten erscheinen bei Lahnstein sonst als einzelne Punkte auf der Spur.
  float nah = ${CURVE_FOLD.hi.toFixed(4)} * vRiverXZ.y;
  float grenze = abs(vRiverXZ.x) > ${CURVE_FOLD.d.toFixed(1)} ? 0.25 * dot(vRiverXZ, vRiverXZ) : nah * nah;
  if (dot(vBodenXZ, vBodenXZ) ${rest ? '>=' : '<'} grenze) discard;${rest ? WIESENRAND : ''}
} ${rest ? 'else discard;' : ''}
for (int i = 0; i < ${HOLES}; i++) {
  vec4 ha = uHoleA[i];
  vec4 hb = uHoleB[i];
  if (hb.x == 0.0) break;
  vec2 rd = vRiverXZ - ha.xy;
  vec2 quer = vec2(-ha.w, ha.z);
  vec2 laengs = ha.zw - hb.w * quer;
  float along = dot(rd, laengs);
  float rand = 0.5 * (abs(dot(cwPx, quer)) + abs(dot(cwPy, quer)));
  float ende = 0.5 * (abs(dot(cwPx, laengs)) + abs(dot(cwPy, laengs)));
  if (abs(dot(rd, quer)) < hb.x - rand && along > hb.y + ende && along < hb.z - ende) discard;
}
#include <clipping_planes_fragment>`;

export class Ground {
  constructor(parent) {
    this.tex = meadowTexture();
    this.mat = bodenTon(W.lambert({ map: this.tex, ...LAYER.ground }));
    BLEND_U.uGroundMap.value = this.tex;
    BLEND_U.uGroundTint.value = this.mat.color;
    // Flussbänder im Raum vor der Krümmung (siehe loecher); Breite 0 = kein Loch
    this.uHoleA = { value: Array.from({ length: HOLES }, () => new THREE.Vector4(0, 0, 1, 0)) };
    this.uHoleB = { value: Array.from({ length: HOLES }, () => new THREE.Vector4(0, 0, 0, 0)) };
    this.bodenShader(this.mat, false);
    const uv = (x, y, z) => [x / TILE, -z / TILE];
    const xs = groundCols();
    const strips = [{ a: [-EDGE[0], EDGE[1]], b: [-FLAT, GROUND_Y], uv }];
    for (let i = xs.length - 1; i > 0; i--) strips.push({ a: [-xs[i], GROUND_Y], b: [-xs[i - 1], GROUND_Y], uv });
    for (let i = 1; i < xs.length; i++) strips.push({ a: [xs[i - 1], GROUND_Y], b: [xs[i], GROUND_Y], uv });
    strips.push({ a: [FLAT, GROUND_Y], b: [EDGE[0], EDGE[1]], uv });
    const geo = stripGeometry(strips, groundRows());
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.name = 'XXL-Boden';
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = -2;
    parent.add(this.mesh);
  }

  bodenShader(mat, rest) {
    const curved = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, renderer) => {
      curved(shader, renderer);
      shader.uniforms.uHoleA = this.uHoleA;
      shader.uniforms.uHoleB = this.uHoleB;
      shader.vertexShader = BODEN_VARYINGS + shader.vertexShader
        .replace(HOLE_AT, HOLE_AT + '\nvRiverXZ = cwPos.xz;')
        .replace(BODEN_AT, 'vBodenXZ = cwPos.xz;\n' + BODEN_AT);
      shader.fragmentShader = BODEN_VARYINGS + `uniform vec4 uHoleA[${HOLES}];\nuniform vec4 uHoleB[${HOLES}];\n`
        + shader.fragmentShader.replace('#include <clipping_planes_fragment>', loecher(rest));
      if (rest) {
        // Erst an der Kamera abschneiden. Mit z = w bereits im Vertex-Shader reichen
        // auch Dreiecke durch den Augpunkt bis an den oberen Bildrand.
        shader.vertexShader = shader.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_Position.z = gl_Position.w - 2.0;\n#include <logdepthbuf_vertex>');
        shader.fragmentShader = shader.fragmentShader.replace('#include <logdepthbuf_fragment>', '#include <logdepthbuf_fragment>\n gl_FragDepth = 1.0;');
      }
    };
    mat.customProgramCacheKey = () => rest ? 'curved-world|flussloch|rest' : 'curved-world|flussloch';
  }

  // Hinter der Kurve kann die zurückgefaltete Wiese der einzige Boden am Waldrand sein. Ihr zweiter
  // Durchgang füllt nur Lücken der Welt. Löcher der Flüsse, Regenfarbe, Gegend und die Textur gehören beiden.
  restWiese() {
    const mat = bodenTon(W.lambert({
      map: this.tex, transparent: true, depthWrite: false,
      stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: STENCIL_BACK, stencilWriteMask: 0,
    }));
    mat.color = this.mat.color;
    this.bodenShader(mat, true);
    const rest = new THREE.Mesh(this.mesh.geometry, mat);
    rest.name = 'Fangboden Wiesenrand';
    rest.frustumCulled = false;
    rest.receiveShadow = true;
    rest.visible = false;
    rest.renderOrder = -101;
    return rest;
  }

  update(s, wet) {
    this.tex.offset.y = (s / TILE) % 1;
    BLEND_U.uGroundOff.value = this.tex.offset.y;
    sunUniforms.uSchneeWeg.value = s % 128;
    this.mat.color.setScalar(1 - wet * 0.27);
  }

  /**
   * Die Löcher stellen: band wie Towns.band (xxl/towns.js, der Fluss eines Orts), holes wie Bridges.holes (nach Nähe:
   * [{ x, z, tx, tz, half, r0, r1 }]). Mehr als HOLES: die fernsten bleiben zu (dort liegt der Boden über dem Wasser).
   */
  setHoles(band, holes) {
    let k = 0;
    if (band.on) {
      // Towns.band: (nx, nz) quer zum Fluss, längs also (nz, −nx)
      this.uHoleA.value[k].set(band.x, band.z, band.nz, -band.nx);
      this.uHoleB.value[k++].set(band.half, -band.reach, band.reach, 0);
    }
    for (let i = 0; i < holes.length && k < HOLES; i++) {
      const h = holes[i];
      this.uHoleA.value[k].set(h.x, h.z, h.tx, h.tz);
      this.uHoleB.value[k++].set(h.half, h.r0, h.r1, h.skew || 0);
    }
    for (; k < HOLES; k++) this.uHoleB.value[k].set(0, 0, 0, 0);
  }
}

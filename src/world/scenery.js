// Landschaft entlang der Autobahn: Wälder, Felder, Dörfer, Windräder, Brücken mit Fan-Bannern,
// Schilderbrücken (ihre Tafeln beschriftet die Welt), Kilometerschilder, Blitzer
// und Wahrzeichen am Rand (Brunnen für BrunnenTV, Elsa).
// Die Welt ist in 100-m-Segmente geteilt, die vor dem Spieler neu gebaut werden.
import * as THREE from 'three';
import { FAR_LAYER } from './farshadow.js';
import { windMaterials, WIND_TAKT_Z } from './wind.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { W, sunUniforms } from '../curve.js';
import { BANNER } from '../data-aufschriften.js';
import { seitenTausch } from '../map/linksverkehr.js';
import {
  ROAD, signTexture, speedSignTexture, roundRect, grassTexture, fitTextCenter, masonryTexture,
} from '../textures.js';
import { buildElsa, animateElsa } from '../models/elsa.js';
import { mulberry32, fbm1, ohneWurf, smoothstep } from '../util.js';
import { MEDIAN_X, ONCOMING, GRASS_TINT } from './road.js';
import { bauFeld } from './kit/baufeld.js';
import { neuePflanze } from './kit/baeume.js';
import { box, rod, ball, lathe, bar, sweep, move, fuse, tone, blend, leereForm } from './kit/shapes.js';
import { PAL } from './kit/palette.js';
import { inSprache, wort } from '../aufschriften/sprachen.js';
import { zeichneBanner } from './kit/schilder.js';
import { frei } from './kit/stil.js';
import { bakenBetween, gelbRand, gelbLeit, gelbDecke, bauStil, BAU_FARBE } from './baustelle-plan.js';
import { fieldTexture } from './xxl/fieldtex.js';
import { CROPS, bestandVon, bestelle, frucht } from './xxl/flur.js';
import { WIESEN, wiesenplan } from './xxl/weide.js';
import { feldFlaechen } from './xxl/feldbau.js';
import { BESTAENDE, auswahl, dahinter, garten, pflanze, straeucher } from './xxl/bestand.js';
import { winterbeet } from './kit/winterblumen.js';
import { gartenjahr } from './xxl/gartenjahr.js';
import { luft as temperatur } from './jahreszeit.js';
import { GEGENDEN, waehle } from './xxl/gegend.js';
import { DORF, FLUR, NAHER_SCHATTEN, OHNE_SCHATTEN, PFLANZEN, TIERE, grundform, luft, pflanzGeo, schwer, tierStoff, wechsel } from './xxl/pflanzen.js';
import { ABSTAND, dorfVon, eckpunkte, grundriss, siedle } from './xxl/dorf.js';
import { bautenRaten, gebaut } from './kit/dorfbauten.js';
import { KIRCHEN } from './kit/dorfkirchen.js';
import { dorfStoff } from './kit/dorfstoff.js';
import { BACK, LAYER, bodenTon, feldSchnee } from './xxl/ground.js';
import { ROW, RowCull, cullByRows } from './rowcull.js';
import { nurImBlick } from './blickfeld.js';
import { schildLeinwand, schriftNeu, schriftTextur } from '../schrift.js';

// Eine gemeinsame Uhr für alle Baustellen. Ein Zyklus hat zwei weiche Übergänge von je 0,1 s.
const BAKEN_TAKT = 1.2;
function warnlicht(zeit) {
  const mat = W.basic({ color: 0xffc21a, transparent: true, depthWrite: false });
  const vorher = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    vorher.call(mat, shader, renderer);
    shader.uniforms.uBakenZeit = zeit;
    shader.uniforms.uBakenNacht = sunUniforms.uLampe;
    shader.vertexShader = /* glsl */ `
      attribute float bakePhase;
      uniform float uBakenZeit;
      varying vec3 vBake;
      float bakenPegel( float phase ) {
        float d = abs( mod( uBakenZeit - phase + 0.5, 1.0 ) - 0.5 );
        return 1.0 - smoothstep( 5.0 / 24.0, 7.0 / 24.0, d );
      }
    ` + shader.vertexShader.replace('#include <fog_vertex>', /* glsl */ `
      #include <fog_vertex>
      vBake.xy = abs( normal.z ) > 0.99 ? uv * 2.0 - 1.0 : vec2( 0.0 );
      vBake.z = bakenPegel( bakePhase );
      #ifdef USE_FOG
        // Das Licht ist im Dunst früher zu sehen als die Tafel. Den Rückblick begrenzt weiter vFogBack.
        vFogDepth *= mix( 1.0, 0.5, vBake.z );
      #endif
    `);
    shader.fragmentShader = /* glsl */ `
      uniform float uBakenNacht;
      varying vec3 vBake;
      vec4 bakenLicht( vec2 ort, float an ) {
        float r = length( ort );
        float linse = 1.0 - smoothstep( 0.38, 0.42, r );
        float schein = 0.42 * uBakenNacht * an * ( 1.0 - smoothstep( 0.38, 0.95, r ) );
        vec3 licht = mix( vec3( 0.24, 0.15, 0.20 ), vec3( 1.5, 1.36, 1.0 ), an );
        return vec4( licht, mix( schein, 1.0, linse ) );
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor *= bakenLicht( vBake.xy, vBake.z );');
  };
  mat.customProgramCacheKey = () => key.call(mat) + '|warnlicht';
  return mat;
}

export const SEG = 100;
// Äcker neben der Autobahn (XXL, wo die Karte Ackerland zeigt): Felder in Zellen längs der Strecke (Länge FC.len mit
// festem Zufall, über Abschnittsgrenzen hinweg), zwei Reihen tief, ab x0 von der Fahrbahnmitte; Raine dazwischen. Was
// darauf wächst, sagt die Gegend (xxl/flur.js). weit: So viel der Reihen am Rand, die an der Landstraße einzeln stehen,
// stehen hier einzeln; schritt, quer: Stützweite der Flächen; probe: alle so viel Meter wird gefragt, ob es hoch stehen darf.
// Wo die Karte Grünland zeigt, liegen in denselben Zellen Weiden und Wiesen (xxl/weide.js), nur eine Reihe tief (weide),
// die Zelle mindestens weideLen lang
const FC = { len: 140, jit: 0.4, rain: 3, x0: [37, 19], depth: [55, 130], weide: [45, 75], weideLen: 45, quads: 900, weit: 0.6, schritt: 10, quer: 20, probe: 10, tafeln: 23 };
// Wo nichts hoch stehen darf (fremdes Gebiet, Überführung, Rasthof), liegt der Acker flach wie eine Saat, die Weide leer
const FLACH = new WeakMap();
function flachVon(C) {
  // Auch unter der Brücke bleiben Farbe und Muster der heutigen Wiese
  // oder des geernteten Felds erhalten.
  if (!FLACH.has(C)) FLACH.set(C, C.wiese ? { ...C, leer: true } : { ...C, h: 0, vorn: 0, art: null, ballen: false });
  return FLACH.get(C);
}
const fhash = (i, j) => {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
/** Grenze der Feldzelle i (Strecke s). */
const fcEdge = (i) => i * FC.len + (fhash(i, 7) - 0.5) * FC.jit * FC.len;
const AHEAD = 17;
const BEHIND = 2;
const NSLOTS = AHEAD + BEHIND + 1;
// Reihen der Instanzen je Abschnitt (rowcull.js)
const SUB = Math.round(SEG / ROW);
// So viele Pflanzen einer Art haben in einem Abschnitt Platz, beide Seiten zusammen; was darüber hinausginge, wächst nicht
// (tools/gegenden-test.mjs zählt über alle Autobahnen der Karte nach)
const PLAETZE = {
  conifer: 400, kiefer: 260, buche: 260, birke: 260, decid: 230, laerche: 220, pinie: 210, palme: 210, totholz: 200, weide: 120, saeule: 70, kaktus: 60, olive: 220, obst: 160, kopfweide: 40,
  bush: 180, fern: 160, heide: 160, schilf: 120, roeschen: 130, stumpf: 90, fels: 80, felsturm: 14, polter: 12,
  halme: 90, bluete: 90, mais: 110, sonnenblume: 110, rebe: 260, rebstock: 260, hopfen: 170, hopfendraht: 170, kraut: 220, kohl: 220, lavendel: 200, tulpe: 250, damm: 270, kuerbis: 220, ballen: 90,
  // Weiden: Zäune, Heu, Blumen und Tiere (jede Herde ein paar Tiere)
  blumen: 135, latten: 150, draht: 120, litze: 120, bretter: 160, stangen: 210, zickzack: 160, mauer: 210, heumandl: 100, heuwand: 100, schober: 20, heustadel: 4,
  ...Object.fromEntries(TIERE.map((n) => [n, n === 'storch' ? 4 : 18])),
  // Dörfer (xxl/dorf.js)
  ...Object.fromEntries(DORF.map((n) => [n, KIRCHEN[n] ? 2 : 60])),
};
// Der Wald reicht so weit (m) neben die Autobahn; die ersten TIEFE Meter wachsen Reihe für Reihe wie an der Landstraße
const WALD = 120;
const TIEFE = 22;
// An der Autobahn sind die Bäume wie bisher etwas kleiner als an der Landstraße (dort 13 bis 17 m hoch, hier 10 bis 14)
const WUCHS = 0.82;
// leerer Platz im Vorrat der Bäume und Häuser (Größe 0)
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
// Bezugspunkt der Instanzen (Audit 8, Befund TW1, 16.12.2026): Bäume, Büsche und Häuser liegen in ihren Netzen
// bei z = −(s − ref), die Netze bei −ref in der Spur (die bei +s steht). Vorher lagen sie bei z = −s, das hob sich erst
// im Shader in float32 auf: Ab 262 km (524, 1049 km) sprangen sie in Stufen von 3 cm (6, 12 cm) statt gleichmäßig, im
// Schritttempo ein Bild still, im nächsten ein Sprung. ref rückt nach, sobald der Wagen REANCHOR Meter davon weg ist
// (wie der Bewuchs der Stücke, world.js PROP_REANCHOR: Instanzen bis rund 4 km davon, float32 genau auf 0,5 mm), auf
// ein Vielfaches von WIND_TAKT_Z: Beim Nachrücken schwingt keine Pflanze anders als vorher (wind.js). Auf den ersten
// gut 2 km bleibt ref 0, dort liegt alles wie früher.
const RUHE = 10; // Bilder zwischen einem Wechsel der Autobahn und dem ersten neuen Abschnitt (update)
const REANCHOR = 2048;

// Elsa-Statue: aus Mini Adams Sicht deckt der Innenspiegel rechts oben etwa 17–41° ab. Nah hinter der
// Leitplanke (der Sockel bleibt gut einen halben Meter hinter den Leitpfosten) und etwas größer als früher
// steht sie beim Heranfahren lange links vom Spiegel im freien Teil der Scheibe und ist dort gut zu erkennen.
export const ELSA_STATUE = { x: ROAD.right + 4.55, scale: 1.4 };
const ELSA_FAR = { x: ROAD.right + 8, scale: 1 }; // wo am Rand kein Platz ist: weiter draußen in alter Größe
const ELSA_ROOM = 12; // so viel Abstand (m) braucht sie am Rand zu Schildern, Blitzern und anderen Orten
// Freier Platz im Abschnitt: hinter Notrufsäule (30 m), Tafeln (40 m) und Brücken (50 m)
const LANDMARK_OFFSET = 75;
// Wo die Bestellungen des Spiels am Rand stehen (x quer zur Fahrbahn; placeRequest): Brunnen, Elsa (nah oder weiter
// draußen), Blitzer, Tempo-Schild (zwei Pfosten: rechts und am Mittelstreifen)
const FOUNTAIN_X = ROAD.right + 9;
const LANDMARK_X = [FOUNTAIN_X, ELSA_STATUE.x, ELSA_FAR.x];
const UEWAGEN_X = ROAD.right + 4.5; // Übertragungswagen (Memes): gleich hinter der Leitplanke
const REQUEST_X = { uewagen: [UEWAGEN_X], brunnen: [FOUNTAIN_X], elsa: [ELSA_STATUE.x, ELSA_FAR.x], blitzer: [ROAD.right + 1.6], speed: [ROAD.right + 1.3, MEDIAN_X], bauSchild: [ROAD.right + 1.3, MEDIAN_X] };
// Tempo- und Baustellenschilder: Ihr Stück steht bei x = 0 im Abschnitt (die Pfosten bei REQUEST_X), und buildSlot
// prüft auch diese Stelle (wouldBlock)
const MITTE = new Set(['speed', 'bauSchild']);
// Stücke auf der Fahrbahn (Baken und Markierung einer Baustelle): Sie brauchen nur die Fahrbahn, nicht das Gebiet am
// Rand (keepOut mit fahrbahn = true; Audit 8, Befund TW2, 16.12.2026)
const FAHRBAHN = new Set(['baken', 'bauLeit']);
const WAVE_T = 2.6; // so lange winkt Elsa zurück (s)

// Bildseiten von Schildern, Tafeln und Fenstern vor einer Fläche: Die Tiefenauflösung reicht in 450 m
// Entfernung nur noch für ≈ 5 cm (in 1,5 km für ≈ 50 cm). Der Polygon-Offset zieht die Bildseite um ein paar
// Tiefenstufen nach vorne, damit nichts dahinter durchflimmert, egal wie weit weg.
const FRONT = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };

/**
 * Rückseite einer Tafel: umriss liegt in ihrer Ebene (Bildseite nach +z), tafel ist ihr Mesh. Die Bildseite ist nur von
 * vorn zu sehen; ohne Rückseite stand im Spiegel und aus dem Seitenfenster nur der Pfosten da (Code-Audit 11, R62-L11,
 * 22.12.2026). Das Blech kommt mit dem Pfosten in ein Mesh (mats.steel), so kostet es keinen Zeichenaufruf.
 */
function ruecken(umriss, tafel) {
  tafel.updateMatrix();
  return umriss.clone().rotateY(Math.PI).applyMatrix4(tafel.matrix);
}

// Lärmschutzwand am Dorf: Mitte der 0,3 m dicken Wand. Davor bleibt Platz für den Blitzer (bis +1,95 m) und
// den Fuß der Schilderbrücke (bis +2,05 m), dahinter für die Brückenpfeiler (ab +2,9 m).
const WALL_X = ROAD.right + 2.35;
// Vor Wahrzeichen rechts der Fahrbahn bleibt die Wand offen: ab 140 m davor, damit man sie aus dem Cockpit schon
// aus ≈ 250 m sieht, bis 25 m dahinter. Kürzere Reststücke als 20 m entfallen.
const WALL_GAP = new Set(['brunnen', 'elsa', 'uewagen']);
const GAP_BEFORE = 140;
const GAP_AFTER = 25;
const WALL_MIN = 20;
// So viel Platz bleibt an den Dorfenden für die Kronen der Bäume draußen
const TREE_ROOM = 6;
// Überführung (makeBridge): Vorderseite der Widerlager (rechts; links gespiegelt), Wandstärke, Krone, Plateau des
// Damms, dahinter die Rampe (Länge, Kosinus-Verlauf) mit der Fahrbahn der Platte (halbe Breite road), am Fuß ein
// Feldweg (halbe Breite path) way Meter ins Land bis zu einem Querweg längs der Autobahn (cross Meter zu jeder
// Seite). Alle Längen ab der Wandvorderseite nach außen.
const BRIDGE = { face: 34, wall: 0.9, top: 6.9, crown: 5.9, plateau: 3, ramp: 42, road: 4.1, path: 1.75, way: 26, cross: 40 };
BRIDGE.foot = BRIDGE.wall + BRIDGE.plateau + BRIDGE.ramp;
/**
 * Das Dach der Überführung über der Autobahn (world/dach.js): Platte von Widerlager zu Widerlager (x0 … x1), längs half
 * zu jeder Seite der Mitte (Kappe mit Geländer 5,58 m, makeBridge), Oberkante y.
 */
export const OVERPASS = { half: 5.6, x0: ONCOMING(BRIDGE.face), x1: BRIDGE.face, y: BRIDGE.top };
BRIDGE.join = BRIDGE.foot + BRIDGE.way;
BRIDGE.end = BRIDGE.join + BRIDGE.path;
/** Höhe der Dammkrone u Meter hinter der Wandvorderseite (Plateau 5 cm unter der Wandkrone, dann die Rampe). */
function damTop(u) {
  const h = BRIDGE.top - 0.05;
  const t = (u - BRIDGE.wall - BRIDGE.plateau) / BRIDGE.ramp;
  return t <= 0 ? h : t >= 1 ? 0 : (h * (1 + Math.cos(Math.PI * t))) / 2;
}
/**
 * Stehen Damm oder Weg einer Überführung an (x, dz) (dz quer zur Brückenmitte), mit m Metern Rand? Unter der Platte
 * zählt nur, was die Dämme selbst überdecken.
 */
export function onBridgeLand(x, dz, m) {
  const u = x > MEDIAN_X ? x - BRIDGE.face : ONCOMING(BRIDGE.face) - x;
  if (u < -m || u > BRIDGE.end + m) return false;
  const a = Math.abs(dz);
  if (a < (u < BRIDGE.foot + 4 ? BRIDGE.road : BRIDGE.path) + m) return true;
  if (u > BRIDGE.join - BRIDGE.path - m && a < BRIDGE.cross + m) return true;
  return u < BRIDGE.foot + m && a < BRIDGE.crown + 1.5 * damTop(Math.max(0, u)) + m;
}

// ---------------------------------------------------------------------------
// Geometrien für Instanzen (gleicher Ursprung, gleiche Maße wie die alten Klötze).
// Exportiert, weil auch andere Teile der Welt (z. B. der Wald der XXL-Welt) mit denselben Bausteinen bauen.
export const coniferGeo = () => neuePflanze('conifer');
export const decidGeo = () => neuePflanze('decid');
export const bushGeo = () => neuePflanze('bush');

/**
 * Flächen aus ebenen, konvexen Vielecken. polys: [{ pts: [[x, y, z], …], out: [x, y, z] }], wobei out grob nach
 * außen zeigt und damit die Umlaufrichtung festlegt. uvFn(p, out) → [u, v]. Flache Normalen.
 */
function polyGeometry(polys, uvFn) {
  const pos = [];
  const uv = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (const { pts, out } of polys) {
    a.fromArray(pts[0]);
    b.fromArray(pts[1]).sub(a);
    c.fromArray(pts[2]).sub(a);
    const P = b.cross(c).dot(new THREE.Vector3(...out)) < 0 ? [...pts].reverse() : pts;
    for (let i = 1; i < P.length - 1; i++) {
      for (const p of [P[0], P[i], P[i + 1]]) {
        pos.push(...p);
        uv.push(...uvFn(p, out));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// Querschnitt der Wege an der Überführung: Anteil der halben Breite, Höhe, Farbe als Asphalt, Farbe als Feldweg
const WAY_PROFILE = (() => {
  const A = PAL.asphalt;
  const E = tone(A, 0.9);
  const [GRAVEL, RUT, MID, EDGE] = [0xa69676, 0x8a7b62, 0x86a34e, 0x7d8f4c];
  return [
    [-1.06, -0.14, E, EDGE], [-1, 0, A, GRAVEL], [-0.5, 0, A, RUT], [-0.18, 0, A, GRAVEL], [0, 0, A, MID],
    [0.18, 0, A, GRAVEL], [0.5, 0, A, RUT], [1, 0, A, GRAVEL], [1.06, -0.14, E, EDGE],
  ];
})();
/**
 * Weg als Band über Stationen [x, y, z, ax, az, w, k] (Mitte, Richtung quer, halbe Breite, 0 Asphalt … 1 Feldweg):
 * oben nach WAY_PROFILE, die schrägen Kanten 30 cm breit. Ohne Index, mit Normalen und Vertex-Farben (wie sweep).
 */
function wayStrip(st) {
  const n = WAY_PROFILE.length;
  const pos = [];
  const col = [];
  const ca = new THREE.Color();
  const cb = new THREE.Color();
  for (const [x, y, z, ax, az, w, k] of st) {
    for (const [f, dy, a, b] of WAY_PROFILE) {
      const d = Math.sign(f) * (Math.abs(f) > 1 ? w + 0.3 : Math.abs(f) * w);
      pos.push(x + ax * d, y + dy, z + az * d);
      ca.setHex(a).lerp(cb.setHex(b), k);
      col.push(ca.r, ca.g, ca.b);
    }
  }
  const idx = [];
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let i = 0; i < st.length - 1; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j;
      const b = a + n;
      // Umlauf so, dass die Fläche nach oben schaut
      const [p, q, r] = [P(a), P(a + 1), P(b)];
      const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
      if (up > 0) idx.push(a, a + 1, b, a + 1, b + 1, b);
      else idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

const OHNE_KARTE = { wald: BESTAENDE.mischwald, gegend: GEGENDEN.mitte, key: 'mitte' };
const OHNE_DORF = { key: 'mitte', form: 'haufen', kirchen: null, wand: true };

// ---------------------------------------------------------------------------
export class Scenery {
  constructor(scene) {
    this.track = new THREE.Group();
    this.track.name = 'Scenery';
    scene.add(this.track);
    // overpass: Mitte der Überführung des Abschnitts (Meter der Fahrt) oder null (overpasses, world/dach.js)
    this.slots = Array.from({ length: NSLOTS }, () => ({ k: -1, leer: false, alt: false, rahmen: null, items: [], overpass: null }));
    this.rahmen = null; // zu welcher Autobahn (Rahmen, xxl/frames.js) gehört, was jetzt gebaut wird; setzt die Welt
    this.requests = [];
    this.pools = new Map();
    this.animated = new Set();
    this.texCache = new Map();
    this.time = 0;
    this.bakenZeit = { value: 0 };
    this.mats = {
      concrete: W.std({ color: 0xbdb9ae, roughness: 0.92 }),
      concreteDark: W.std({ color: 0x8f8c84, roughness: 0.95 }),
      // Stahl steht oft hinter Schildtafeln (Pfosten, Mast). Schräg gesehene Pfostenflanken stachen aus 50–100 m
      // als feine helle Linie durch die Tafel davor; der Versatz wächst mit der Schräge und hält sie dahinter.
      // Frontal gesehene Flächen verschiebt er praktisch nicht. Lackiert statt blank (Materialklassen, curve.js KLASSE).
      steel: W.lack({ color: 0x9aa1a8, metalness: 0.3, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 0, ...BACK }),
      dark: W.std({ color: 0x2a2b2e, roughness: 0.7 }),
      white: W.std({ color: 0xf2f2ef, roughness: 0.6 }),
      orange: W.std({ color: 0xe86b12, roughness: 0.6 }), // Notrufsäule: Signalfarbe, ohne Stilfilter
      grass: bodenTon(W.lambert({ map: grassTexture() })), // wie das Bankett an der Fahrbahn (auch bei Regen gleich dunkel)
      stone: W.matt({ color: 0xa79e8e, roughness: 0.95 }),
      water: W.std({ color: 0x9ccfff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55, envMapIntensity: 1.5 }),
      redRoof: W.matt({ color: 0xa3402a }),
      glassBlue: W.std({ color: 0x5f7fa3, metalness: 0.8, roughness: 0.15, envMapIntensity: 1.2 }),
    };
    this.mats.grass.color = GRASS_TINT;
    this.mats.field = W.lambert({ map: fieldTexture(), vertexColors: true, side: THREE.DoubleSide, ...LAYER.feld });
    feldSchnee(this.mats.field);
    // Gebiete anderer Straßen (Keil an Knotenpunkten, vor dem Anfang und hinter dem Ende der Autobahn) bleiben frei
    // (setzt die Welt). keepOut(x, s, fahrbahn) → true: dort steht nichts (fahrbahn: ein Stück auf der Fahrbahn, es
    // braucht nur sie) · noCross(s0, s1) → true: keine Brücken, Schilderbrücken und Lärmschutzwände in diesem Stück.
    // null = alles erlaubt.
    this.keepOut = null;
    this.noCross = null;
    // XXL: wet(x, s) → true: dort liegen Wasser, Böschung oder Aue einer Brücke bzw. eines Flusses daneben (tiefer als
    // der Boden); dort liegt auch kein Acker. null = nirgends.
    this.wet = null;
    // Nässe 0 … 1 (Regen, setWet): eigenes Feld – wet ist die Abfrage oben (Audit 4, Befund 1: beide teilten sich den
    // Namen, und im Regen warf die Planung der Äcker in jedem Bild „this.wet is not a function“)
    this.nass = 0;
    // XXL: Landschaft der Karte neben der Autobahn (world/xxl/landcover.js): coverKind(s, side) → 'wald' | 'dorf' |
    // 'feld' | 'wiese' oder null (keine Daten: dann Zufall wie früher), undefined (dort ist noch keine Strecke geplant). Wald und Dörfer stehen so, wie das Navi sie zeigt.
    this.coverKind = null;
    this.kindCache = new Map();
    // XXL: Gegend und Waldbestand neben der Autobahn (world/xxl/gegend.js, bestand.js): bestand(s, side) → { wald, gegend,
    // key } (Einträge aus BESTAENDE und GEGENDEN, key: der Name der Gegend). Ohne die Welt steht überall der Mischwald aus der Mitte.
    this.bestand = null;
    // XXL: Dorf neben der Autobahn (world/xxl/dorf.js): dorf(s, side) → { key, form, kirchen, wand } (Gegend, Dorfform,
    // Stellen der Kirchen, Lärmschutzwand). Ohne die Welt steht überall ein Haufendorf der Mitte, je Abschnitt eine Kirche.
    this.dorf = null;
    // xxl/raten.js: Damit entstehen die Häuser des nächsten Dorfs vorab (dorfBereit); ohne baut sie der erste Abschnitt mit ihm
    this.raten = null;
    this.bestellt = new Set(); // diese Häuser entstehen gerade
    this.ruhe = 0; // so viele Bilder entsteht kein Abschnitt, der warten kann (update)
    this.frisch = true;
    // die Welt beschriftet die Schilderbrücken (COMMON.md 9: kein Zufallstext auf Schildern): gantryTexts(sSign) →
    // {a, b} (Zeilen {left, right} der beiden Tafeln) oder null (dann steht dort keine Schilderbrücke)
    this.gantryTexts = () => null;
    // Sprache der Schilder bei s (xxl/world.js, aufschriften/sprachen.js)
    this.schildSprache = () => 'de';
    // Fährt man bei s links? (xxl/world.js)
    this.linksBei = () => false;
    // Bezugspunkt der Instanzen (REANCHOR)
    this.ref = 0;

    this.makeInstanced();
  }

  /** XXL: Abschnitte ab Strecke sFrom beim nächsten update neu bauen (neue Knotenpunkte in der Ferne). */
  invalidate(sFrom) {
    for (const slot of this.slots) if (slot.k >= 0 && slot.k * SEG >= sFrom) slot.alt = true;
    for (const k of [...this.kindCache.keys()]) if (k * SEG >= sFrom - SEG) this.kindCache.delete(k);
  }

  makeInstanced() {
    // Bäume, Sträucher und Heide wiegen sich im Wind (wind.js), Häuser und Steine nicht
    this.stoffe = { plant: windMaterials(), fest: W.lambert({ vertexColors: true }) };
    this.inst = {};
    // Jeder Abschnitt hat feste Plätze (cap je Art) in einem Vorrat (mat, col); gezeichnet werden davon nur die besetzten
    // der gebauten Abschnitte, dicht hintereinander (pack). Früher liefen alle Plätze durch die Grafikkarte, die leeren
    // als Punkt ohne Größe: gut 1,2 Mio. Dreiecke je Durchgang (Sicht, Rückspiegel, Schatten), obwohl meist nur ein
    // Viertel bis ein Drittel davon steht.
    // Die besetzten liegen in Reihen entlang der Straße, hinten zuerst (rowcull.js): Rückspiegel, Schattenkarte und
    // Seitenfenster zeichnen nur bis zur letzten Reihe, die bei ihnen vorkommen kann. slotRows merkt sich die Hüllen
    // der Reihen je Abschnitt (SUB Reihen), cull bekommt sie beim Legen in der Reihenfolge der Strecke.
    // (Nach reset liegt in Plätzen, die die neue Fahrt noch nicht gebaut hat, der Bewuchs der alten. Er hat keine Reihe
    // und bleibt draußen, bis sein Abschnitt neu gebaut ist: Eine neue Fahrt beginnt wie nach frischem Laden. Vor den
    // Reihen wurde er bis dahin mitgezeichnet: nach einer Fahrt von weniger als gut 2 km auf den ersten 200 m der
    // nächsten, knapp 2 km voraus im Dunst. Dasselbe gilt für einen Abschnitt, den invalidate verwirft, während er
    // außerhalb des Baufensters liegt – das gibt es nur auf den ersten 200 m nach Rückwärtsfahren: Auch er fehlt, bis
    // er neu gebaut ist, weiter voraus, als der Dunst reicht.)
    this.slotRows = new RowCull();
    this.slotRows.reset(NSLOTS * SUB);
    this.cull = new RowCull();
    for (const name of ['conifer', 'decid', 'bush']) this.artAnlegen(name, pflanzGeo(name));
    this.instDirty = false;
  }

  /** Netz und Vorrat einer Art (PLAETZE je Abschnitt): Plüsch für die Tiere, der Stoff der Dörfer, sonst Wind oder festes Material. */
  artAnlegen(name, geo) {
    const mat = TIERE.includes(name) ? tierStoff() : DORF.includes(name) ? dorfStoff() : null;
    const { plant, fest } = this.stoffe;
    const wiegt = PFLANZEN.includes(name);
    const cap = PLAETZE[grundform(name)];
    const mesh = cullByRows(new THREE.InstancedMesh(geo, mat || (wiegt ? plant.mat : fest), cap * NSLOTS), this.cull);
    if (wiegt) mesh.customDepthMaterial = plant.depth;
    mesh.name = 'Rand:' + name;
    mesh.castShadow = !OHNE_SCHATTEN.has(name);
    if (mesh.castShadow && !NAHER_SCHATTEN.has(name)) mesh.layers.enable(FAR_LAYER);
    mesh.receiveShadow = !wiegt;
    mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.position.z = -this.ref;
    this.track.add(mesh);
    // (sub: Reihe des Platzes in seinem Abschnitt, ball: Hüllkugel der Form)
    const store = { mat: new Float32Array(cap * NSLOTS * 16), col: new Float32Array(cap * NSLOTS * 3).fill(1), sub: new Uint8Array(cap * NSLOTS) };
    for (let i = 0; i < cap * NSLOTS; i++) ZERO.toArray(store.mat, i * 16);
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    return (this.inst[name] = { mesh, cap, ball: geo.boundingSphere, ...store });
  }

  /**
   * Netz einer Art: Die Bäume der Gegenden (xxl/bestand.js) bekommen ihres, wenn der erste von ihnen gepflanzt wird. Ein
   * neues Programm für die Grafikkarte braucht keines davon (dasselbe Material, dieselben Attribute), und die
   * Zufallsfolge des Spiels läuft weiter wie ohne sie.
   */
  art(name) {
    return this.inst[name] || ohneWurf(() => this.artAnlegen(name, pflanzGeo(name)));
  }

  /** Alles, was am Rand wächst oder liegt, ohne die Häuser und Kirchen. */
  gewachsen() {
    return Object.keys(this.inst).filter((n) => !DORF.includes(n));
  }

  /** Die besetzten Plätze der gebauten Abschnitte dicht in die Netze legen (nach jeder Änderung, vor dem nächsten Bild). */
  pack() {
    this.instDirty = false;
    // die Abschnitte in der Reihenfolge der Strecke (die Plätze selbst laufen im Kreis), je Abschnitt SUB Reihen
    const order = [];
    for (let i = 0; i < NSLOTS; i++) if (this.slots[i].k >= 0) order.push(i);
    order.sort((a, b) => this.slots[a].k - this.slots[b].k);
    const rows = order.length * SUB;
    this.cull.reset(rows);
    for (let r = 0; r < rows; r++) this.cull.take(r, this.slotRows, order[(r / SUB) | 0] * SUB + (r % SUB));
    for (const def of Object.values(this.inst)) {
      const { mesh, mat, col, sub, cap } = def;
      const M = mesh.instanceMatrix;
      const C = mesh.instanceColor;
      const lagen = M.array;
      const farben = C.array;
      const start = new Uint32Array(rows + 1);
      let n = 0;
      for (let r = 0; r < rows; r++) {
        start[r] = n;
        const q = r % SUB;
        const i0 = order[(r / SUB) | 0] * cap;
        for (let i = i0; i < i0 + cap; i++) {
          const o = i * 16;
          if (sub[i] !== q || (mat[o] === 0 && mat[o + 1] === 0 && mat[o + 2] === 0)) continue; // andere Reihe, leerer Platz
          // Matrix und Farbe direkt kopieren. Zwei subarray-Aufrufe je Pflanze und Haus legten beim
          // Wechsel eines Abschnitts auf einmal über tausend kurzlebige Sichten auf die Felder an.
          for (let j = 0; j < 16; j++) lagen[n * 16 + j] = mat[o + j];
          for (let j = 0; j < 3; j++) farben[n * 3 + j] = col[i * 3 + j];
          n++;
        }
      }
      start[rows] = n;
      mesh.userData.rowStart = start;
      mesh.count = mesh.userData.rowTotal = n;
      // (Arten einer anderen Gegend stehen leer da: Sie kosten keinen Zeichenaufruf)
      mesh.visible = n > 0;
      // hochgeladen wird nur, was gezeichnet wird
      M.clearUpdateRanges();
      M.addUpdateRange(0, Math.max(1, n) * 16);
      M.needsUpdate = true;
      C.clearUpdateRanges();
      C.addUpdateRange(0, Math.max(1, n) * 3);
      C.needsUpdate = true;
    }
  }

  // --- Pools -------------------------------------------------------------
  acquire(type, factory) {
    if (!this.pools.has(type)) this.pools.set(type, []);
    const pool = this.pools.get(type);
    let obj = pool.find((o) => !o.userData.active);
    if (!obj) {
      obj = factory();
      obj.userData.type = type;
      pool.push(obj);
      this.track.add(obj);
    }
    obj.userData.active = true;
    obj.visible = true;
    return obj;
  }

  release(obj) {
    obj.userData.active = false;
    obj.visible = false;
    this.animated.delete(obj);
    if (obj.userData.onRelease) obj.userData.onRelease();
  }

  /** Ein Stück, das kein zweites Mal gebraucht wird, nach dem Abbau ganz entfernen: aus dem Vorrat, aus dem Baum, Geometrie frei (Material geteilt). */
  forget(obj) {
    const type = obj.userData.type;
    const pool = this.pools.get(type);
    if (pool) {
      const i = pool.indexOf(obj);
      if (i >= 0) pool.splice(i, 1);
      if (!pool.length) this.pools.delete(type);
    }
    this.track.remove(obj);
    if (obj.geometry) obj.geometry.dispose();
  }

  /**
   * Zum Übersetzen der Shader beim Start (main.js boot, Audit 3, Befund 3): je ein Stück jeder Sorte, die sonst erst
   * mitten in der Fahrt entsteht (Brunnen, Elsa-Statue, Übertragungswagen, Blitzer …). Sie stehen sichtbar im
   * Baum, bis warmDone sie wieder in ihre Vorräte legt – dort warten sie auf ihren ersten Einsatz.
   */
  warmSamples() {
    const kinds = {
      turbine: () => this.makeTurbine(), notruf: () => this.makeNotruf(),
      gantry: () => this.makeGantry(), bridge: () => this.makeBridge(), noisewall: () => this.makeNoiseWall(),
      brunnen: () => this.makeFountain(), elsaStatue: () => this.makeElsaStatue(), uewagen: () => this.makeUeWagen(),
      // (unter dem Schlüssel, unter dem placeRequest es holt – Audit 8, Befund W4: unter 'bauSchild' wartete es vergeblich)
      blitzer: () => this.makeBlitzer(), 'bauSchild:dreieck': () => this.makeBauSchild('dreieck'),
    };
    return Object.entries(kinds).map(([k, make]) => this.acquire(k, make));
  }

  warmDone(list) {
    for (const o of list) this.release(o);
  }

  /** Besonderen Ort bei Strecke s einplanen. Gibt eine ID zum Abbrechen zurück. */
  request(type, s, data = {}) {
    const id = Math.random().toString(36).slice(2);
    const r = { id, type, s, data, built: false };
    this.requests.push(r);
    // Falls das Segment schon steht: sofort einsetzen
    const k = Math.floor(s / SEG);
    const slot = this.slots[((k % NSLOTS) + NSLOTS) % NSLOTS];
    if (slot.k === k) this.placeRequest(slot, r);
    if (type !== 'elsa') this.makeRoom(r);
    // und eine schon stehende Lärmschutzwand davor öffnen
    if (WALL_GAP.has(type)) this.refreshWalls(s);
    return id;
  }

  /**
   * Alles abbauen: Eine neue Fahrt beginnt wieder bei 0 km, oder eine andere Autobahn ist zu sehen. sofort: Das nächste
   * Bild baut alles neu, sonst entsteht es nach und nach (update).
   */
  reset(sofort = true) {
    this.kindCache.clear();
    for (const slot of this.slots) {
      for (const it of slot.items) this.release(it);
      slot.items = [];
      slot.k = -1;
      slot.leer = true;
      slot.alt = false;
    }
    this.frisch = sofort;
    this.ruhe = RUHE;
    this.requests = [];
  }

  /**
   * Eine andere Autobahn ist zu sehen (view: trip.js autobahnView) oder keine mehr (null). Liegt sie noch über einen
   * Kilometer voraus, hat die Szenerie Zeit; die erste nach dem Start kann schon nah sein.
   */
  wechsel(view, s) {
    this.reset(!!view && !(view.role === 'ahead' && view.secs[0].s0 - s > 1000));
  }

  // --- Segment-Aufbau ------------------------------------------------------
  update(s, dt) {
    this.updating = true;
    this.time += dt;
    this.bakenZeit.value = (this.time % BAKEN_TAKT) / BAKEN_TAKT;
    this.track.position.z = s;
    if (Math.abs(s - this.ref) > REANCHOR) this.reanchor(Math.round(s / WIND_TAKT_Z) * WIND_TAKT_Z);
    const kNow = Math.floor(s / SEG);
    // Erscheint an einer Auffahrt die nächste Autobahn, sind alle Abschnitte auf einmal neu (reset). Sie beginnt erst J.show
    // Meter weiter, hinter dem Waldstück oder im Dunst (game/trip.js), und entsteht darum nach und nach: in jedem zweiten
    // Bild ein Abschnitt, der erste nach RUHE Bildern. Im Bild des Wechsels bauen schon Straße und Schilder (#549,
    // 29.12.2026: in Hamburg zwei Bilder von 35 ms). Ein neuer Stream und angehaltene Bildproben (raten.ms unendlich) bauen
    // alles sofort
    const { raten } = this;
    const gleich = this.frisch || !raten || raten.ms === Infinity;
    this.frisch = false;
    let darf = --this.ruhe < 0;
    for (let k = kNow - BEHIND; k <= kNow + AHEAD; k++) {
      if (k < 0) continue;
      const slotIdx = ((k % NSLOTS) + NSLOTS) % NSLOTS;
      const slot = this.slots[slotIdx];
      if (slot.k === k && !slot.alt) continue;
      // (auch der fernste Abschnitt wartet auf seine Häuser, und was invalidate neu gebaut haben will: Es liegt über einen
      // Kilometer voraus, und bis dahin steht dort, was vorher da stand)
      const wartet = slot.leer || slot.alt || k === kNow + AHEAD;
      if (!gleich && wartet && (!darf || !this.dorfBereit(k))) continue;
      const t0 = gleich ? 0 : performance.now();
      this.buildSlot(slotIdx, k);
      if (gleich) continue;
      raten.zeit += performance.now() - t0;
      darf = false;
      this.ruhe = 1;
    }
    for (const obj of this.animated) {
      const a = obj.userData.animate;
      if (a) a(this.time, dt);
      if (obj.userData.waveT > 0) this.waveFins(obj, dt);
    }
    // alte Anfragen aufräumen
    if (this.requests.length > 40) this.requests = this.requests.filter((r) => r.s > s - 500);
    this.updating = false;
    if (this.instDirty) this.pack();
  }

  /**
   * Stehen die Häuser der Dörfer im fernsten Abschnitt k bereit? Wenn nicht, entstehen sie in Raten (xxl/raten.js,
   * kit/dorfbauten.js), und der Abschnitt wartet auf sie: höchstens, bis der Wagen 100 m weiter ist, meist eine halbe
   * Sekunde. Er liegt 1.600 bis 1.700 m vor dem Wagen. Am Stück stockte es am ersten Dorf neben der Autobahn: 35 ms auf
   * dem Laptop des Eigentümers, 200 m hinter der Auffahrt in Hamburg (#549, 29.12.2026). Die Welt baut nur vor, was zur
   * Gegend ihrer eigenen Straße gehört (xxl/world.js baueVoraus), und früher ist die Strecke dort oft noch nicht geplant.
   */
  dorfBereit(k) {
    if (!this.raten) return true;
    const fehlt = [];
    for (const side of [1, -1]) if (this.dorfAuf(k, side)) fehlt.push(...dorfVon(this.dorfBei(k, side).key).arten.filter((name) => !gebaut(name)));
    if (!fehlt.length) return true;
    for (const name of fehlt) {
      if (this.bestellt.has(name)) continue;
      this.bestellt.add(name);
      this.raten.neu(bautenRaten(name), false);
    }
    return fehlt.every(gebaut);
  }

  /**
   * Neuer Bezugspunkt der Instanzen (REANCHOR): Die Netze rücken nach, die besetzten Plätze aller Abschnitte und die
   * Hüllen ihrer Reihen um ebenso viel zurück. In der Welt bleibt alles, wo es war (bis auf Rundung in float32,
   * höchstens 0,25 mm), und gelegt wird vor dem nächsten Bild (pack).
   */
  reanchor(ref) {
    const d = ref - this.ref;
    this.ref = ref;
    for (const def of Object.values(this.inst)) {
      def.mesh.position.z = -ref;
      const { mat } = def;
      for (let o = 0; o < mat.length; o += 16) if (mat[o] !== 0 || mat[o + 1] !== 0 || mat[o + 2] !== 0) mat[o + 14] += d;
    }
    this.slotRows.shiftZ(d);
    this.instDirty = true;
  }

  buildSlot(slotIdx, k) {
    const slot = this.slots[slotIdx];
    for (const it of slot.items) this.release(it);
    slot.items = [];
    slot.k = k;
    slot.leer = slot.alt = false;
    slot.rahmen = this.rahmen;
    slot.overpass = null;
    for (let q = 0; q < SUB; q++) this.slotRows.clearRow(slotIdx * SUB + q);
    const rnd = mulberry32(k * 7919 + 17);
    const s0 = k * SEG;
    const z0 = -s0;
    const counts = {};
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const col = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    // Äcker dieses Abschnitts (je Seite, wo die Karte Ackerland zeigt): Rechtecke [x0, x1, s0, s1]
    const fields = (slot.fields = this.planFields(k));
    const inFields = (x, z, r) => {
      const ss = -z;
      for (const f of fields) if (x > f[0] - r && x < f[1] + r && ss > f[2] - r && ss < f[3] + r) return true;
      return false;
    };
    // (feld: gehört auf den Acker; wo der hoch stehen darf, ist schon entschieden)
    const put = (name, x, y, z, scale, rotY, color, sx, sy, sz, feld = false) => {
      const neu = !this.inst[name];
      const def = this.art(name);
      const n = counts[name] ?? 0;
      if (neu || (!n && this.netze?.wartet(def.mesh))) this.netze?.vormerken(def.mesh, s0);
      if (n >= def.cap) return false;
      if (!feld && this.keepOut && this.keepOut(x, -z)) return false;
      if (!feld && fields.length && inFields(x, z, 2.5)) return false;
      counts[name] = n + 1;
      q.setFromAxisAngle(up, rotY);
      sc.set(sx ?? scale, sy ?? scale, sz ?? scale);
      // im Netz relativ zum Bezugspunkt (REANCHOR); keepOut, Äcker und Reihe oben und unten rechnen mit der Lage z
      m4.compose(v.set(x, y, z + this.ref), q, sc);
      const i = slotIdx * def.cap + n;
      m4.toArray(def.mat, i * 16);
      col.setHex(color).toArray(def.col, i * 3);
      // Reihe im Abschnitt nach dem Fußpunkt; ihre Hülle wächst um die Kugel der Form an dieser Stelle. Bäume melden
      // dazu ihren Maßstab: Die Reihe wechselt die Formen der Ferne um so viel später (xxl/pflanzen.js wechsel)
      const row = Math.min(SUB - 1, Math.max(0, Math.floor((-z - s0) / ROW)));
      def.sub[i] = row;
      v.copy(def.ball.center).applyMatrix4(m4);
      const big = Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z));
      this.slotRows.add(slotIdx * SUB + row, v.x, v.y, v.z, def.ball.radius * big, wechsel(def.mesh.geometry, big), (def.mesh.geometry.userData.steif ?? 0) * big);
      return true;
    };

    // Was über die Fahrbahn reicht (keine Brücken über die Fahrbahn an Knotenpunkten); die Überführung nur, wo ihre
    // Dämme und Wege auf eigenem Gebiet liegen
    const cross = this.kreuzt(k);
    const furn = this.furniture(k);
    const zb = z0 - 50;
    const bridge = this.ueberfuehrung(k);

    // Ein Baum oder Strauch der Gegend bei (x, z), Maßstab k0 … k1; arten: { Art: Gewicht } (bestand.js ART). wiegt: was
    // so gepflanzt ist, in Bäumen des alten Mischwalds (pflanzen.js schwer)
    let wiegt = 0;
    const setze = (g, arten, x, z, k0, k1, hoch = 1) => {
      const [art, farbe, form] = auswahl(arten, rnd, g);
      wiegt += schwer(art.t);
      const kk = Math.min(k0 + rnd() * (k1 - k0), art.max);
      return put(form, x, 0, z, 1, rnd() * 6.3, farbe, kk * art.b, kk * art.h * hoch * (0.92 + rnd() * 0.2), kk * art.b);
    };

    // Charakter des Abschnitts
    for (const side of [1, -1]) {
      const seed = side > 0 ? 11 : 23;
      // Landschaft der Karte (XXL) oder, ohne Daten, ein ruhiges Rauschen
      const kind = this.kinds(k)[side > 0 ? 1 : 0];
      const forest = kind ? (kind === 'wald' ? 1 : kind === 'wiese' ? 0.22 : 0.08) : smoothstep(0.05, 0.38, fbm1(k / 9, seed));
      const xMin = side > 0 ? 17 : 34;
      if (this.dorfAuf(k, side)) {
        this.baueDorf(k, side, bridge, rnd, put, setze);
        continue;
      }
      const { wald, gegend: g } = this.umgebung(s0 + SEG / 2, side);
      const wood = kind === 'wald';
      if (wood) {
        // Wald, wo die Karte Wald zeigt: Rand und erste Reihen genau wie an der Landstraße (bestand.js), dahinter lockerer
        pflanze(wald, g, rnd, s0, s0 + SEG, TIEFE, (form, d, s, breite, hoehe, rot, farbe) => {
          put(form, side * (xMin - 1 + d), 0, -s, 1, rot ?? (side < 0 ? 0 : Math.PI), farbe, breite * WUCHS, hoehe * WUCHS, breite * WUCHS);
        }, luft(wald, 'autobahn'));
        const h = dahinter(wald);
        for (let i = 0; i < h.n; i++) setze(g, h.arten, side * (xMin + TIEFE + Math.pow(rnd(), 0.8) * (WALD - TIEFE)), z0 - rnd() * SEG, h.k[0] * WUCHS, h.k[1] * WUCHS);
      } else {
        // Flur: Baumgruppen und Feldgehölze, jede aus ein, zwei Arten, ein paar Sträucher dabei
        for (const voll = wiegt + Math.floor(forest * 46) - 1; wiegt < voll; ) {
          const m = 2 + Math.floor(rnd() * 5);
          const weit = 4 + m * 1.6;
          // (die ganze Gruppe steht in ihrem Abschnitt)
          const x = xMin + 8 + Math.pow(rnd(), 0.7) * 108;
          const z = z0 - weit - rnd() * (SEG - 2 * weit);
          const arten = {};
          for (let i = 0; i < 2; i++) arten[waehle(g.frei, rnd())] = 1 + i;
          for (let i = 0; i < m; i++) {
            const a = rnd() * 6.3;
            const r = Math.sqrt(rnd()) * weit;
            if (rnd() < 0.72) setze(g, arten, side * (x + Math.cos(a) * r), z + Math.sin(a) * r, 0.8, 1.45);
            else setze(g, straeucher(g), side * (x + Math.cos(a) * r), z + Math.sin(a) * r, 0.8, 1.4);
          }
        }
      }
      // Straßenbegleitgrün
      const nNear = 3 + Math.floor(rnd() * 6);
      for (let i = 0; i < nNear; i++) {
        const x = side * (xMin - 1 + rnd() * 10);
        const z = z0 - rnd() * SEG;
        // Ein Teil der blühenden Büsche steht flacher am Saum. put berücksichtigt weiterhin Rampen, Felder und Brücken.
        if (wood || rnd() < 0.55) {
          const saum = i % 2 === 0;
          setze(g, straeucher(g), saum ? side * (xMin - 3 + i * 0.23) : x, z, 0.7, 1.6, saum ? 0.52 : 1);
        } else setze(g, g.frei, x, z, 0.55, 1.05);
      }
      // einzelne Bäume in den Feldern
      if (forest < 0.3) {
        const nF = Math.floor(rnd() * 5);
        for (let i = 0; i < nF; i++) setze(g, g.frei, side * (60 + rnd() * 380), z0 - rnd() * SEG, 0.9, 1.7);
        if (rnd() < g.wind) {
          const tb = this.acquire('turbine', () => this.makeTurbine());
          tb.position.set(side * (180 + rnd() * 520), 0, z0 - rnd() * SEG);
          tb.rotation.y = (rnd() - 0.5) * 0.6;
          tb.userData.phase = rnd() * 6;
          this.animated.add(tb);
          slot.items.push(tb);
        }
      }
    }

    if (fields.length) {
      // Wo auf den Äckern nichts hoch stehen darf: auf fremdem Gebiet (keepOut), auf Dämmen und Wegen einer Überführung, an
      // einem bestellten Ort. Die Nachbarn fragen dasselbe Feld und müssen dasselbe hören, auch zu dieser Überführung
      const orte = this.requests.filter((r) => Math.abs(r.s - s0 - SEG / 2) < 500).map((r) => this.plantFree(r)).filter(Boolean);
      const bruecken = [k - 2, k - 1, k, k + 1, k + 2].filter((j) => this.ueberfuehrung(j)).map((j) => (j + 0.5) * SEG);
      const hoch = (x, s) => !(this.keepOut && this.keepOut(x, s)) && !bruecken.some((sb) => onBridgeLand(x, s - sb, 8)) && !orte.some((o) => o(x, -s));
      this.buildFields(slot, fields, hoch, (art, x, s, rot, [sx, sy, sz], rgb, y) => {
        put(art, x, y, -s, 1, rot, rgb.reduce((h, c) => h * 256 + Math.round(c * 255), 0), sx, sy, sz, true);
      });
    }
    // Lärmschutzwand am Dorf (mit Lücken vor Wahrzeichen)
    if (this.hasWall(k) && cross) this.buildWall(slot);

    // Kilometerschild (alle 500 m)
    if (k % 5 === 0 && k > 0) {
      const sign = this.makeKmSign((s0 / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
      sign.position.set(ROAD.right + 1.2, 0, z0);
      slot.items.push(sign);
    }
    // Notrufsäule
    if (k % 20 === 10) {
      const n = this.acquire('notruf', () => this.makeNotruf());
      n.position.set(ROAD.right + 1.4, 0, z0 - 30);
      slot.items.push(n);
    }
    // Schilderbrücke mit Entfernungstafeln aus der Fahrt
    const gTexts = furn === 'gantry' && cross ? this.gantryTexts(s0 + 50) : null;
    if (gTexts) {
      const g = this.acquire('gantry', () => this.makeGantry());
      this.labelGantryWith(g, gTexts, s0 + 50);
      g.position.set(0, 0, z0 - 50);
      slot.items.push(g);
    } else if (bridge) {
      const b = this.acquire('bridge', () => this.makeBridge());
      this.labelBridge(b, rnd, -zb);
      b.position.set(0, 0, zb);
      slot.items.push(b);
      slot.overpass = -zb;
      // keine Bäume unter der Platte, auf Dämmen und Wegen (die Häuser halten schon beim Bauen Abstand, baueDorf)
      this.clearPlants((x, z) => (x > -70 && x < 52 && Math.abs(z - zb) < 20) || onBridgeLand(x, z - zb, 3.8), slotIdx);
    }

    // Angefragte Orte (auch schon einmal gebaute: invalidate baut ihren Abschnitt neu, und der Abbau oben hat sie
    // weggeräumt); auch der Platz für Orte aus Nachbarsegmenten bleibt frei von Bäumen
    for (const r of this.requests) {
      if (r.s >= s0 && r.s < s0 + SEG) this.placeRequest(slot, r);
      // (die Grundflächen reichen keine 30 m weit, siehe plantFree)
      const near = Math.abs(r.s - s0 - SEG / 2) < 400;
      const free = near && this.plantFree(r);
      if (free) this.clearPlants(free, slotIdx);
    }

    // XXL: was auf fremdem Gebiet stünde (Schilder, Windräder, Wahrzeichen …), bleibt unsichtbar. Nicht die Äcker: Ihre
    // Fläche hat keinen Fußpunkt, sie liegen nur, wo die Karte der gezeichneten Autobahn Ackerland zeigt, und nicht im
    // Nassen (planFields). (Audit 8, Befund TW1, 16.12.2026: Ihr Netz stand am Ursprung, geprüft wurde keepOut(0, 0) –
    // an einer Autobahn, die unterwegs beginnt, ist das „vor ihrem Anfang“, und alle Äcker dort blieben unsichtbar.)
    if (this.keepOut) {
      for (const it of slot.items) {
        if (it.userData.type === 'fields') continue;
        if (!this.keepOut(it.position.x, -it.position.z, it.userData.fahrbahn === true)) continue;
        it.visible = false;
        // eine Bestellung des Spiels: Es soll sie nicht mehr ansagen (blocked)
        const r = it.userData.requestId && this.requests.find((req) => req.id === it.userData.requestId);
        if (r) r.blocked = true;
      }
    }

    for (const name of Object.keys(this.inst)) {
      const def = this.inst[name];
      for (let n = counts[name] ?? 0; n < def.cap; n++) ZERO.toArray(def.mat, (slotIdx * def.cap + n) * 16);
    }
    this.instDirty = true;
  }

  /**
   * Das Dorf im Abschnitt k auf der Seite side (xxl/dorf.js), mit Bäumen in den Gärten. Alles bleibt im eigenen Abschnitt,
   * zum Nachbarabschnitt desselben Dorfs mit dem halben Abstand zweier Häuser, an den Dorfenden mit Platz für die Kronen der
   * Bäume draußen. Alles kommt aus rnd, bleibt also bei jedem Neubau des Abschnitts gleich.
   */
  baueDorf(k, side, bridge, rnd, put, setze) {
    const s0 = k * SEG;
    const mitte = s0 + SEG / 2;
    const { key, form, kirchen } = this.dorfBei(k, side);
    const { gegend: g, key: wo, ort } = this.umgebung(mitte, side);
    const jahr = gartenjahr(ort ? this.kalender : null, { key: wo, ...ort });
    const rand = (j) => (this.dorfAuf(j, side) ? ABSTAND / 2 : TREE_ROOM);
    // Damm und Wege einer Überführung: Häuser mit Vorgärten zu den Wegen, Bäume nur daneben
    const belegt = [];
    if (bridge) {
      const xf = Math.abs(side > 0 ? BRIDGE.face : ONCOMING(BRIDGE.face));
      belegt.push(
        grundriss(xf + BRIDGE.foot / 2, mitte, 2 * (BRIDGE.crown + 1.5 * BRIDGE.top + 1), BRIDGE.foot),
        grundriss(xf + (BRIDGE.foot + BRIDGE.join) / 2, mitte, 2 * (BRIDGE.road + 3), BRIDGE.way + 8),
        grundriss(xf + BRIDGE.join, mitte, 2 * (BRIDGE.cross + 1), 2 * (BRIDGE.path + 3)),
      );
    }
    siedle(key, rnd, s0 + rand(k - 1), s0 + SEG - rand(k + 1), {
      wo: 'ab', form, side, belegt,
      kirche: kirchen ? kirchen.find((s) => s >= s0 && s < s0 + SEG) ?? null : mitte,
      // (auf fremdem Gebiet, etwa einer Rampe, steht auch keine Ecke; die Front, im Modell +z, zeigt bei dreh = 0 zur Straße)
      put: (name, o, dreh, farbe) => !(this.keepOut && eckpunkte(o).some(([d, s]) => this.keepOut(side * d, s)))
        && put(jahr.form(name), side * o.d, 0, -o.s, 1, side < 0 ? Math.PI / 2 - dreh : dreh - Math.PI / 2, farbe),
      baum: (d, s, m, art) => setze(g, art === 'strauch' ? straeucher(g) : art ? { [art]: 1 } : garten(g), side * d, -s, m * 0.9, m * 1.1),
    });
  }

  /** Was die Karte neben dem Abschnitt k auf der Seite side an offenem Land zeigt: 'feld', 'wiese' oder null (Wald, Dorf). */
  flurArt(k, side) {
    const art = k >= 0 ? this.kinds(k)[side > 0 ? 1 : 0] : null;
    return art === 'feld' || art === 'wiese' ? art : null;
  }

  /**
   * Äcker und Weiden im Abschnitt k: je Seite mit offenem Land (flurArt) die Zellen, die ihn berühren, Äcker in zwei Reihen
   * quer zur Straße: [[x0, x1, s0, s1, Feld]], auf den Abschnitt zugeschnitten. Feld (flur.js) = { side, s0, s1, d0, d1,
   * along, hinten } mit crop oder den Angaben aus weide.js wiesenplan reicht so weit wie das ganze Feld. Rein aus Zahlen
   * (fester Zufall je Zelle), so passen die Stücke zweier Abschnitte aneinander.
   */
  planFields(k) {
    const out = [];
    const s0 = k * SEG;
    const s1 = s0 + SEG;
    for (const side of [-1, 1]) {
      const art = this.flurArt(k, side);
      if (!art) continue;
      const sd = side > 0 ? 1 : 2;
      let i = Math.floor(s0 / FC.len) - 1;
      while (fcEdge(i + 1) <= s0) i++;
      for (; fcEdge(i) < s1; i++) {
        // die ganze Zelle, so weit das Ackerland oder das Grünland reicht
        let a = fcEdge(i) + FC.rain / 2;
        let b = fcEdge(i + 1) - FC.rain / 2;
        if (b <= s0 || a >= s1) continue;
        for (let q = k; q * SEG > a; q--) if (this.flurArt(q - 1, side) !== art) a = q * SEG;
        for (let q = k + 1; q * SEG < b; q++) if (this.flurArt(q, side) !== art) b = q * SEG;
        const { key, ort } = this.umgebung((a + b) / 2, side);
        const x0 = FC.x0[side > 0 ? 1 : 0] + fhash(i, sd * 11) * 4;
        for (const feld of art === 'feld' ? this.ackerzelle(i, sd, x0, key, ort?.h) : this.weidezelle(i, sd, x0, key, a, b)) {
          const xa = Math.min(side * feld.d0, side * feld.d1);
          const xb = Math.max(side * feld.d0, side * feld.d1);
          for (const [p, q] of this.dry(xa, xb, a, b)) {
            // (auch den schmalsten Rest: In ihm liegen die Wand am Ende des Felds und der Querzaun der Weide)
            if (p < s1 && q > s0) out.push([xa, xb, Math.max(p, s0), Math.min(q, s1), { side, ...feld, s0: p, s1: q }]);
          }
        }
      }
    }
    return out;
  }

  /** Die ein, zwei Äcker hintereinander in der Zelle i ab x0; sd: Samen der Seite, key: Gegend. */
  ackerzelle(i, sd, x0, key, hoehe) {
    const d1 = FC.depth[0] + fhash(i, sd * 13) * (FC.depth[1] - FC.depth[0]);
    const d2 = FC.depth[0] + fhash(i, sd * 17) * (FC.depth[1] - FC.depth[0]);
    const rows = [[x0, x0 + d1, 19, 23]];
    if (fhash(i, sd * 29) < 0.75) rows.push([x0 + d1 + FC.rain, x0 + d1 + FC.rain + d2, 31, 37]);
    return rows.map(([n0, n1, r0, r1]) => {
      const crop = frucht(key, fhash(i, sd * r0));
      return { d0: n0, d1: n1, key, hoehe, crop, along: fhash(i, sd * r1) >= CROPS[crop].quer, hinten: n0 > x0 };
    });
  }

  /** Die Weide oder Wiese in der Zelle i zwischen a und b ab x0, oder keine (offene Wiese, zu kurzes Stück). */
  weidezelle(i, sd, x0, key, a, b) {
    if (b - a < FC.weideLen) return [];
    let n = 0;
    const plan = wiesenplan(key, () => fhash(i, sd * [41, 43, 47, 53, 59][n++]), 'ab', a);
    if (!plan) return [];
    const d1 = x0 + FC.weide[0] + fhash(i, sd * 61) * (FC.weide[1] - FC.weide[0]);
    return [{ d0: x0, d1, along: fhash(i, sd * 67) >= WIESEN[plan.wiese].quer, hinten: false, ...plan }];
  }

  /** Die Stücke von [a, b] (Strecke), auf denen ein Acker quer von xa bis xb nicht über Wasser oder Aue läge (wet). */
  dry(xa, xb, a, b) {
    if (!this.wet) return [[a, b]];
    const n = Math.max(1, Math.ceil((xb - xa) / 20));
    const xs = Array.from({ length: n + 1 }, (_, i) => xa + ((xb - xa) * i) / n);
    const out = [];
    let p = null;
    for (let s = a; ; s = Math.min(b, s + 2)) {
      const free = !xs.some((x) => this.wet(x, s));
      if (free && p === null) p = s;
      if ((!free || s >= b) && p !== null) {
        const q = free ? s : s - 2;
        if (q - p >= 5) out.push([p, q]);
        p = null;
      }
      if (s >= b) break;
    }
    return out;
  }

  /**
   * Das Feld f zwischen a und b, zerlegt in Stücke, auf denen es hoch stehen darf (hoch(x, s)), und solche, auf denen es
   * flach bleibt (eine Weide: leer): [[a, b, Feld, Frucht]]. Ein Stück ist am Ende des Felds oder an einer solchen Grenze zu Ende (dort
   * bekommt es eine Wand), nicht an der Grenze des Abschnitts. Gefragt wird immer für das ganze Feld und an denselben
   * Stellen, alle FC.probe Meter längs und FC.quer Meter quer, erst hinter den Tafeln am Rand (FC.tafeln): So sind sich zwei
   * Nachbarn über jede Grenze einig, und eine Rampe mitten im Acker fällt nicht durch (samt Abstand ist sie über 25 m breit).
   */
  feldStuecke(f, a, b, hoch) {
    const C = bestandVon(f, this.kalender);
    if (!C.h && !C.art && !C.ballen && !C.wiese) return [[a, b, f, C]];
    const von = Math.max(f.d0, FC.tafeln);
    const n = Math.max(1, Math.ceil((f.d1 - von) / FC.quer));
    const offen = (s) => {
      for (let i = 0; i <= n; i++) if (!hoch(f.side * (von + ((f.d1 - von) * i) / n), s)) return false;
      return true;
    };
    const out = [];
    let i = Math.floor(f.s0 / FC.probe);
    let vorn = offen(i * FC.probe);
    for (; i * FC.probe < f.s1; i++) {
      const hinten = offen((i + 1) * FC.probe);
      const darf = vorn && hinten;
      vorn = hinten;
      const l = out[out.length - 1];
      if (l && l.darf === darf) l.b = (i + 1) * FC.probe;
      else out.push({ a: l ? l.b : f.s0, b: (i + 1) * FC.probe, darf });
    }
    out[out.length - 1].b = f.s1;
    return out.filter((r) => r.b > a && r.a < b).map((r) => [Math.max(a, r.a), Math.min(b, r.b), { ...f, s0: r.a, s1: r.b, saat: f.s0 }, r.darf ? C : flachVon(C)]);
  }

  /**
   * Die Äcker und Weiden eines Abschnitts als ein Netz, Flächen und Seiten (xxl/feldbau.js), und was auf ihnen steht:
   * put(art, x, s, rot, [sx, sy, sz], rgb, y). hoch(x, s): Dort darf etwas in die Höhe wachsen.
   */
  buildFields(slot, fields, hoch, put) {
    const m = this.acquire('fields', () => {
      const geo = new THREE.BufferGeometry();
      const nv = FC.quads * 4;
      for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
        geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(nv * n), n).setUsage(THREE.DynamicDrawUsage));
      }
      const idx = new Uint32Array(FC.quads * 6);
      for (let q = 0; q < FC.quads; q++) idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const mesh = nurImBlick(new THREE.Mesh(geo, this.mats.field));
      mesh.receiveShadow = true;
      mesh.name = 'Äcker';
      return mesh;
    });
    const geo = m.geometry;
    const { position: P, normal: N, uv: U, color: F } = geo.attributes;
    const col = new THREE.Color();
    // (Audit 8, Befund TW1, 16.12.2026) Die Fläche steht am Anfang ihres Abschnitts, ihre Ecken liegen relativ dazu,
    // die Texturkoordinaten längs um ganze Kacheln zurückgezogen (die Textur wiederholt sich: dasselbe Bild). Vorher
    // standen sie bei z = −s im Netz am Ursprung und ruckelten nach Stunden wie die Bäume (REANCHOR); längs hatten die
    // Reihen bei 1000 km nur noch 1/8 Reihe Auflösung.
    const s0 = slot.k * SEG;
    m.position.z = -s0;
    let q = 0;
    for (const [, , p0, p1, feld] of fields) {
      for (const [a, b, f, C] of this.feldStuecke(feld, p0, p1, hoch)) {
        feldFlaechen(f, C, a, b, { bezug: s0, schritt: FC.schritt, quer: FC.quer, weit: FC.weit, kalender: this.kalender }, (ecken, farben, us, v, n) => {
          if (q >= FC.quads) return;
          for (let i = 0; i < 4; i++) {
            const vi = q * 4 + i;
            const [d, s, y] = ecken[i];
            P.setXYZ(vi, f.side * d, y, -(s - s0));
            N.setXYZ(vi, ...n);
            U.setXY(vi, us[i], v);
            col.setRGB(...farben[i], THREE.SRGBColorSpace).toArray(F.array, vi * 3);
          }
          q++;
        });
        // (Weiden: ohne Gatter, zur Autobahn führt keins, und mit Bäumen so groß wie im Wald daneben)
        bestelle(f, C, a, b, (art, d, s, rot, mass, rgb, y) => put(art, f.side * d, s, rot, mass, rgb, y), { weit: FC.weit, wuchs: WUCHS, tor: false, laub: f.wiese && this.umgebung((f.s0 + f.s1) / 2, f.side).gegend.laub });
      }
    }
    geo.setDrawRange(0, q * 6);
    for (const attr of [P, N, U, F]) attr.needsUpdate = true;
    slot.items.push(m);
  }

  /** Landschaft der Karte im Abschnitt k: [links, rechts] (Art oder null), zwischengespeichert. */
  kinds(k) {
    let v = this.kindCache.get(k);
    if (!v) {
      const s = k * SEG + SEG / 2;
      v = this.coverKind ? [this.coverKind(s, -1), this.coverKind(s, 1)] : [null, null];
      // undefined: die Strecke dort ist noch nicht geplant – nicht merken, später noch einmal fragen
      if (v[0] === undefined || v[1] === undefined) return [v[0] ?? null, v[1] ?? null];
      this.kindCache.set(k, v);
      if (this.kindCache.size > 400) this.kindCache.delete(this.kindCache.keys().next().value);
    }
    return v;
  }

  /** Gegend und Waldbestand neben der Autobahn bei s (bestand); ohne Karte der Mischwald der Mitte. */
  umgebung(s, side) {
    return (this.bestand && this.bestand(s, side)) || OHNE_KARTE;
  }

  /** Was für ein Dorf im Abschnitt k auf der Seite side steht (dorf); ohne Karte ein Haufendorf der Mitte. */
  dorfBei(k, side) {
    return (this.dorf && this.dorf((k + 0.5) * SEG, side)) || OHNE_DORF;
  }

  /** Steht im Abschnitt k auf der Seite side ein Dorf? */
  dorfAuf(k, side) {
    if (k < 4) return false;
    // XXL mit Landschaft der Karte: Dörfer stehen nur dort, wo die Karte Siedlung zeigt
    const [l, r] = this.kinds(k);
    if (l || r) return (side > 0 ? r : l) === 'dorf';
    return side > 0 ? k % 37 === 5 || k % 37 === 6 : k % 53 === 20 || k % 53 === 21;
  }

  /**
   * Die Überführungen der gebauten Abschnitte, deren Mitte zwischen lo und hi liegt (Meter der Fahrt), nach out (ohne
   * neue Felder je Bild). Nur, solange die Szenerie zu sehen ist: Ihre Abschnitte bleiben gebaut, wenn die gezeichnete
   * Autobahn verschwindet. Für das Dach über der Fahrbahn (world/dach.js, Maße in OVERPASS).
   */
  overpasses(lo, hi, out) {
    out.length = 0;
    if (!this.track.visible) return out;
    for (let i = 0; i < this.slots.length; i++) {
      const v = this.slots[i].overpass;
      if (v !== null && v > lo && v < hi) out.push(v);
    }
    return out;
  }

  /** Was im Abschnitt k über die Fahrbahn reicht: Schilderbrücke, Brücke (oder nichts). */
  furniture(k) {
    if (k % 13 === 7) return 'gantry';
    if (k % 23 === 15) return 'bridge';
    return null;
  }

  /** Darf im Abschnitt k etwas über die Fahrbahn reichen (kein Knotenpunkt in der Nähe)? */
  kreuzt(k) {
    return !this.noCross || !this.noCross(k * SEG - 60, (k + 1) * SEG + 60);
  }

  /** Steht in der Mitte des Abschnitts k eine Überführung? */
  ueberfuehrung(k) {
    return this.furniture(k) === 'bridge' && this.kreuzt(k) && this.bridgeFits((k + 0.5) * SEG);
  }

  /** Liegen Dämme und Wege einer Überführung bei Strecke s ganz auf eigenem Gebiet (keepOut)? */
  bridgeFits(s) {
    if (!this.keepOut) return true;
    for (let u = 0; u <= BRIDGE.end; u += 8) {
      const d = u < BRIDGE.foot ? BRIDGE.crown + 1.5 * damTop(u) : u > BRIDGE.join - 8 ? BRIDGE.cross : BRIDGE.path;
      // quer höchstens 8 m zwischen den Proben (sonst rutscht ein schmaler Flussarm durch)
      const n = Math.ceil(d / 8);
      for (const x of [BRIDGE.face + u, ONCOMING(BRIDGE.face) - u]) {
        for (let i = -n; i <= n; i++) if (this.keepOut(x, s + (d * i) / n)) return false;
      }
    }
    return true;
  }

  /** Hat Elsa bei Strecke s nah an der Leitplanke Platz (kein Schild, keine Brücke, keine Wand, kein anderer Ort)? */
  statueFree(s, self = null) {
    const k = Math.floor(s / SEG);
    const o = s - k * SEG;
    const furn = this.furniture(k);
    if (this.hasWall(k)) return false;
    if ((furn === 'gantry' || furn === 'bridge') && Math.abs(o - 50) < 15) return false;
    if (k % 20 === 10 && Math.abs(o - 30) < 5) return false; // Notrufsäule
    if ((k % 5 === 0 && o < 4) || ((k + 1) % 5 === 0 && o > SEG - 4)) return false; // Kilometerschild
    return !this.requests.some((q) => q !== self && Math.abs(q.s - s) < ELSA_ROOM);
  }

  /** Kommt nachträglich etwas neben eine nah am Rand stehende Elsa (Blitzer, Schild), rückt sie nach draußen. */
  makeRoom(r) {
    for (const q of this.requests) {
      if (q.type !== 'elsa' || q.spot !== ELSA_STATUE || Math.abs(q.s - r.s) >= ELSA_ROOM) continue;
      q.spot = ELSA_FAR;
      for (const slot of this.slots) {
        for (const o of slot.items) {
          if (o.userData.requestId !== q.id) continue;
          o.position.x = ELSA_FAR.x;
          o.scale.setScalar(ELSA_FAR.scale);
        }
      }
      // ihr Platz weiter draußen ist schon frei (plantFree gilt für die ganze Grundfläche am Rand)
    }
  }

  /**
   * Platz für Brunnen oder Elsa ab Strecke s: hinten im Abschnitt, wo am Rand nichts steht, ohne
   * Lärmschutzwand und ohne Brücke, Schilderbrücke oder Tafel davor, die den Blick verdecken.
   */
  landmarkSpot(s) {
    const k0 = Math.ceil((s - LANDMARK_OFFSET) / SEG);
    for (let k = k0; k < k0 + 12; k++) {
      const at = k * SEG + LANDMARK_OFFSET;
      const furn = this.furniture(k);
      if (!furn && this.statueFree(at) && !this.requests.some((q) => Math.abs(q.s - at) < 40) && this.edgeFree(LANDMARK_X, at)) return at;
    }
    return s;
  }

  /** Steht an Strecke s an keiner der Stellen xs fremdes Gebiet (Rampe, hinter dem Ende der Autobahn, Tafel)? */
  edgeFree(xs, s) {
    return !this.keepOut || !xs.some((x) => this.keepOut(x, s));
  }

  /**
   * Fände eine Bestellung type bei s keinen Platz? Dieselben Prüfungen wie placeRequest und buildSlot: die Stellen
   * REQUEST_X, bei Tempo- und Baustellenschildern auch ihre Lage x = 0 (MITTE), bei Baken und Markierung nur die
   * Fahrbahn (FAHRBAHN). Nur true heißt blockiert: Das Spiel fragt, bevor es bestellt (game/baustelle.js; Audit 8,
   * Befund TW2, 16.12.2026).
   */
  wouldBlock(type, s) {
    if (FAHRBAHN.has(type)) return !!this.keepOut && this.keepOut(0, s, true);
    const xs = REQUEST_X[type] || [0];
    return !this.edgeFree(MITTE.has(type) ? [...xs, 0] : xs, s);
  }

  /**
   * Konnte die Bestellung id nicht stehen (fremdes Gebiet, siehe keepOut)? Dann weiß das Spiel, dass es sie nicht
   * ansagen und nicht prüfen darf (ein Brunnen, den niemand sieht; ein Blitzer auf einer Rampe).
   */
  blocked(id) {
    const r = this.requests.find((q) => q.id === id);
    return !!(r && r.blocked);
  }

  /** Lage { x, scale } einer schon aufgestellten Statue (null, solange sie noch nicht steht). */
  placed(id) {
    const r = this.requests.find((q) => q.id === id);
    return (r && r.spot) || null;
  }

  /** Elsa winkt zurück (nach dem Hupen): ein paar Sekunden lang kräftig mit beiden Armen und hüpft dabei. */
  waveBack(id) {
    for (const slot of this.slots) {
      for (const o of slot.items) if (o.userData.requestId === id && o.userData.type === 'elsaStatue') o.userData.waveT = WAVE_T;
    }
  }

  waveFins(obj, dt) {
    const u = obj.userData;
    const elsa = obj.children.find((c) => c.name === 'Elsa');
    const { armL, armR } = elsa?.userData || {};
    if (!armL || !armR) return;
    if (u.elsaY === undefined) u.elsaY = elsa.position.y;
    u.waveT = Math.max(0, u.waveT - dt);
    // weich hinein und wieder heraus; animateElsa hat die Arme in diesem Bild schon gesetzt
    const f = Math.min(1, u.waveT / 0.5, (WAVE_T - u.waveT) / 0.25);
    const w = 0.55 + 0.45 * Math.sin(this.time * 12);
    armL.rotation.z += f * w * 0.9;
    armR.rotation.z -= f * w * 0.9;
    elsa.position.y = u.elsaY + f * Math.abs(Math.sin(this.time * 6)) * 0.1;
  }

  /** Steht in Segment k eine Lärmschutzwand? (rechts am Dorf und je ein Segment davor und danach) */
  hasWall(k) {
    return k > 2 && [k, k - 1, k + 1].some((j) => this.dorfAuf(j, 1) && this.dorfBei(j, 1).wand);
  }

  /**
   * Stücke [s0, s1] der Lärmschutzwand im ganzen Wandabschnitt um Segment k, ohne die Lücken vor Navi-Zielen
   * und Wahrzeichen. Die Enden liegen auf dem 5-m-Raster der Wandfelder.
   */
  wallPieces(k) {
    let a = k;
    while (this.hasWall(a - 1)) a--;
    let b = k;
    while (this.hasWall(b + 1)) b++;
    let pieces = [[a * SEG, (b + 1) * SEG]];
    for (const r of this.requests) {
      if (!WALL_GAP.has(r.type)) continue;
      const g0 = Math.floor((r.s - GAP_BEFORE) / 5) * 5;
      const g1 = Math.ceil((r.s + GAP_AFTER) / 5) * 5;
      pieces = pieces.flatMap(([p0, p1]) => (g1 <= p0 || g0 >= p1 ? [[p0, p1]] : [[p0, Math.min(p1, g0)], [Math.max(p0, g1), p1]]));
    }
    return pieces.filter(([p0, p1]) => p1 - p0 >= WALL_MIN);
  }

  /** Lärmschutzwand eines Segments (neu) aufbauen: nur die Stücke außerhalb der Lücken, mit Endpfosten. */
  buildWall(slot) {
    const old = slot.items.findIndex((o) => o.userData.type === 'noisewall');
    if (old >= 0) {
      this.release(slot.items[old]);
      slot.items.splice(old, 1);
    }
    const s0 = slot.k * SEG;
    const s1 = s0 + SEG;
    const parts = [];
    for (const [p0, p1] of this.wallPieces(slot.k)) {
      const a = Math.max(p0, s0);
      const b = Math.min(p1, s1);
      // [Anfang, Ende, Anfang ist ein Wandende, Ende ist ein Wandende]
      if (b - a > 0.5) parts.push([a, b, a === p0, b === p1]);
    }
    if (!parts.length) return;
    const w = this.acquire('noisewall', () => this.makeNoiseWall());
    w.userData.shape(parts, s0 + SEG / 2);
    w.position.set(WALL_X, 0, -(s0 + SEG / 2));
    slot.items.push(w);
  }

  /** Bäume und Büsche (oder names) entfernen, deren Fußpunkt (x, z) test erfüllt – nur in Segment slotIdx oder überall. */
  clearPlants(test, slotIdx = -1, names = this.gewachsen()) {
    for (const name of names) {
      const { mat, cap } = this.inst[name];
      const i0 = slotIdx < 0 ? 0 : slotIdx * cap;
      const i1 = slotIdx < 0 ? cap * NSLOTS : i0 + cap;
      let hit = false;
      for (let i = i0; i < i1; i++) {
        const o = i * 16;
        if (mat[o] === 0 && mat[o + 1] === 0 && mat[o + 2] === 0) continue; // leerer Platz
        // (z im Netz liegt relativ zum Bezugspunkt, test bekommt die Lage z = −s)
        if (test(mat[o + 12], mat[o + 14] - this.ref)) {
          ZERO.toArray(mat, o);
          hit = true;
        }
      }
      if (hit) this.instDirty = true;
    }
    // außerhalb von update (eine Bestellung mitten im Bild) gleich neu legen, sonst am Ende von update
    if (this.instDirty && !this.updating) this.pack();
  }

  /**
   * Wo im Abschnitt k Gras am Rand wachsen darf (xxl/saum.js), als Test (x, s): nicht auf fremdem Gebiet, auf Äckern,
   * unter Überführungen und auf ihren Dämmen, in der Lärmschutzwand, vor Wahrzeichen. null: Der Abschnitt steht noch
   * nicht, oder in ihm steht noch die Szenerie der vorigen Autobahn (neu gebaut wird sie erst nach xxl.update, main.js).
   */
  grasFrei(k) {
    const slot = this.slots[((k % NSLOTS) + NSLOTS) % NSLOTS];
    if (slot.k !== k || slot.rahmen !== this.rahmen) return null;
    const mitte = (k + 0.5) * SEG;
    const orte = this.requests.filter((r) => Math.abs(r.s - mitte) < 400).map((r) => this.plantFree(r)).filter(Boolean);
    const wand = this.hasWall(k);
    // Das fremde Gebiet hält viele Meter Abstand: Es reicht, einmal je Zelle von 3 × 5 m zu fragen (an einer
    // Anschlussstelle kostet die Frage 13 µs, für jedes Büschel gestellt 7 ms je Beet)
    const zellen = new Map();
    const fremd = (x, s) => {
      const i = Math.floor(x / 3);
      const j = Math.floor(s / 5);
      const key = i * 4096 + (j & 4095);
      let f = zellen.get(key);
      if (f === undefined) zellen.set(key, (f = this.keepOut((i + 0.5) * 3, (j + 0.5) * 5)));
      return f;
    };
    return (x, s) => {
      if (this.keepOut && fremd(x, s)) return false;
      if (wand && Math.abs(x - WALL_X) < 0.5) return false;
      for (const f of slot.fields) if (x > f[0] - 0.4 && x < f[1] + 0.4 && s > f[2] - 0.4 && s < f[3] + 0.4) return false;
      if (slot.overpass !== null && ((x > -70 && x < 52 && Math.abs(s - slot.overpass) < 9) || onBridgeLand(x, slot.overpass - s, 0.6))) return false;
      for (const o of orte) if (o(x, -s)) return false;
      return true;
    };
  }

  /** Bäume, Sträucher und was sonst am Rand steht (nichts, was auf Äcker und Weiden gehört), im Abschnitt k: fn(x, s, Maßstab der Breite, Art). */
  pflanzen(k, fn) {
    const slotIdx = ((k % NSLOTS) + NSLOTS) % NSLOTS;
    if (this.slots[slotIdx].k !== k) return;
    for (const name of this.gewachsen()) {
      if (FLUR.has(name)) continue;
      const { mat, cap } = this.inst[name];
      for (let i = slotIdx * cap; i < (slotIdx + 1) * cap; i++) {
        const o = i * 16;
        if (mat[o] === 0 && mat[o + 1] === 0 && mat[o + 2] === 0) continue; // leerer Platz
        fn(mat[o + 12], this.ref - mat[o + 14], Math.hypot(mat[o], mat[o + 1], mat[o + 2]), name);
      }
    }
  }

  /** Grundfläche eines angefragten Orts, auf der keine Bäume stehen dürfen, als Test (x, z), sonst null. */
  plantFree(r) {
    const z = -r.s;
    if (WALL_GAP.has(r.type)) return (x, zz) => x > ROAD.right && x < ROAD.right + 28 && Math.abs(zz - z) < 18;
    return null;
  }

  /** Neues Wahrzeichen bei s: schon stehende Wandsegmente in der Nähe neu zuschneiden. */
  refreshWalls(s) {
    for (const slot of this.slots) {
      if (slot.k < 0 || !this.hasWall(slot.k)) continue;
      if (Math.abs(slot.k * SEG + SEG / 2 - s) < GAP_BEFORE + GAP_AFTER + SEG + WALL_MIN) this.buildWall(slot);
    }
  }

  placeRequest(slot, r) {
    r.built = true;
    const z = -r.s;
    // auf fremdem Gebiet (Rampe, hinter dem Ende der Autobahn) steht nichts – wie alles andere am Rand (buildSlot); was
    // auf der Fahrbahn steht, braucht nur sie (FAHRBAHN)
    const fahrbahn = FAHRBAHN.has(r.type);
    if (fahrbahn ? this.keepOut && this.keepOut(0, r.s, true) : !this.edgeFree(REQUEST_X[r.type] || [0], r.s)) {
      r.blocked = true;
      return;
    }
    let obj;
    switch (r.type) {
      case 'brunnen':
        obj = this.acquire('brunnen', () => this.makeFountain());
        obj.position.set(FOUNTAIN_X, 0, z);
        this.animated.add(obj);
        break;
      case 'elsa': {
        obj = this.acquire('elsaStatue', () => this.makeElsaStatue());
        obj.userData.schild.map = this.elsaSchild(this.schildSprache(r.s));
        // wo am Rand schon etwas steht (Navi-Ziel neben Schild oder Wand), weiter draußen in alter Größe
        r.spot = this.statueFree(r.s, r) ? ELSA_STATUE : ELSA_FAR;
        obj.position.set(r.spot.x, 0, z);
        obj.scale.setScalar(r.spot.scale);
        obj.userData.waveT = 0;
        this.waveFins(obj, 0); // falls sie beim Abbau gerade winkte
        this.animated.add(obj);
        break;
      }
      // Übertragungswagen (Memes, memes.js): längs der Straße, die Schrift zur Fahrbahn, die Kamera auf den Wagen
      case 'uewagen':
        obj = this.acquire('uewagen', () => this.makeUeWagen());
        obj.position.set(UEWAGEN_X, 0, z);
        break;
      case 'blitzer':
        obj = this.acquire('blitzer', () => this.makeBlitzer());
        obj.userData.flash.material.emissiveIntensity = 0; // falls eine Fahrt mitten im Blitz endete
        obj.position.set(ROAD.right + 1.6, 0, z);
        break;
      // Tempo-Schild wie im Land (data.art, world/tempo-land.js; data.limit schon in der Einheit des Landes)
      case 'speed': {
        const { limit, art = 'eu', bau = false } = r.data;
        obj = this.acquire(`speed:${limit}:${art}${bau ? ':bau' : ''}`, () => this.makeSpeedSign(limit, art, bau));
        obj.position.set(0, 0, z);
        break;
      }
      // Baustelle (world/baustelle-plan.js): die Leitbaken eines Stücks (data.k: das wievielte 100-m-Stück ab dem
      // Beginn; jedes Stück sieht in jeder Baustelle gleich aus) und das Warnschild davor
      case 'baken':
        obj = this.acquire(`baken:${r.data.k}:${r.data.geraet || 'bake'}`, () => this.makeBaken(r.data.k, r.data.geraet));
        obj.position.set(0, 0, z);
        // Mit den Baken einsetzen. Eine eigene Bestellung würde für die Kennung
        // würfeln und den Zeitpunkt der Bereinigung alter Bestellungen ändern.
        if ([1, 3, 4, 6].includes(r.data.k)) {
          const k = r.data.k;
          const feld = this.acquire('bauFeld:' + k, () => ohneWurf(() => bauFeld(k, this.mats.bakeFoot)));
          feld.position.set(0, 0, z);
          feld.userData.fahrbahn = true;
          feld.userData.onRelease = () => this.forget(feld);
          feld.userData.animate = () => feld.userData.wetter(r.s - this.track.position.z, this.nass);
          feld.userData.animate();
          this.animated.add(feld);
          slot.items.push(feld);
        }
        break;
      // die Markierung des Stücks (Randlinien, Leitlinie, abgedeckte alte Linien): hängt vom Land ab (data.stil,
      // world/baustelle-plan.js, bauStil) und davon, wo im weißen Strichmuster die Baustelle beginnt (data.phase)
      case 'bauLeit': {
        const { k, phase, stil = 'gelb' } = r.data;
        obj = this.acquire(`bauLeit:${k}:${phase}:${stil}`, () => {
          const st = bauStil(stil);
          const u0 = k * 100;
          // (zuerst das Abdecken, darüber die neuen Linien: gezeichnet wird in dieser Reihenfolge)
          const all = [...gelbDecke(u0, u0 + 100, phase, st), ...gelbRand(u0, u0 + 100, st), ...gelbLeit(u0, u0 + 100, phase, st)];
          const m = this.makeBauGelb(all, k) || new THREE.Group();
          // gehört dieser einen Baustelle: Ihre Phase im Strichmuster kehrt kaum wieder, beim Abbau geht das Stück ganz
          // (Audit 8, Befund W4, 16.12.2026: blieb je Baustelle mit 6–8 eigenen Netzen unsichtbar im Vorrat, im Baum
          // und auf der Grafikkarte, über einen langen Stream ohne Ende)
          m.userData.onRelease = () => this.forget(m);
          return m;
        });
        obj.position.set(0, 0, z);
        break;
      }
      case 'bauSchild':
        obj = this.acquire('bauSchild:' + (r.data.schild || 'dreieck'), () => this.makeBauSchild(r.data.schild));
        obj.position.set(0, 0, z);
        break;
      default:
        return;
    }
    obj.userData.requestId = r.id;
    obj.userData.fahrbahn = fahrbahn;
    slot.items.push(obj);
    // Bäume, die schon im Weg stehen (auch in den Nachbarsegmenten), verschwinden
    const free = this.plantFree(r);
    if (free) this.clearPlants(free);
  }

  // --- Bauteile --------------------------------------------------------
  /** Leinwand-Textur, die dem Aufrufer gehört (er gibt sie mit seinem Stück frei); schrift: im Linksverkehr zurückgespiegelt (schrift.js), nicht bei Pfeilen. */
  leinwand(w, h, draw, schrift = true) {
    const c = schildLeinwand(w, h);
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (schrift) schriftTextur(t);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  /**
   * Leinwand-Textur (zwischengespeichert) für die Stücke der Vorräte. (Audit 8, Befund W1, 16.12.2026: Der Speicher warf
   * ab 91 Einträgen den ältesten hinaus und gab ihn frei, auch wenn ein Stück im Vorrat ihn noch zeigte; die
   * Kilometerschilder legten alle 500 m einen neuen Schlüssel an, nach rund 43 km waren BrunnenTV-Tafel, Elsa-Schild,
   * Ü-Wagen und Baustellenschild freigegeben und in schrift.js abgemeldet: im Linksverkehr Spiegelschrift.) Die Vorräte
   * leben so lange wie die Szenerie, ihre Texturen auch: Hier wird nichts freigegeben, und es gibt nur feste Schlüssel
   * (Baken, Baustellenschilder, Ü-Wagen, Brunnen, Elsa). Was je Stelle neu wäre, nimmt leinwand() oder malt auf seine
   * eigene (Banner, labelBridge).
   */
  canvasTex(key, w, h, draw, schrift = true) {
    if (this.texCache.has(key)) return this.texCache.get(key);
    const t = this.leinwand(w, h, draw, schrift);
    this.texCache.set(key, t);
    return t;
  }

  makeKmSign(text) {
    const g = new THREE.Group();
    this.kmGeo ??= { board: new THREE.PlaneGeometry(0.5, 0.38), post: null };
    // eigene Textur, freigegeben mit dem Schild (Audit 8, Befund W1: je Schild ein neuer Text, im Zwischenspeicher
    // verdrängten sie die Texturen der Vorräte)
    const tex = this.leinwand(128, 96, (ctx, w, h) => {
      ctx.fillStyle = '#fafaf5';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 5;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 46px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 2);
    });
    // ≥ 5 cm vor dem Pfosten (auch an der schräg gestellten Kante) und mit Polygon-Offset
    const board = new THREE.Mesh(this.kmGeo.board, W.std({ ...FRONT, map: tex, roughness: 0.6 }));
    board.position.set(0, 1.35, 0.1);
    board.rotation.y = -0.25;
    // (Pfosten und Rückseite der Tafel, für alle Schilder gleich)
    this.kmGeo.post ??= mergeGeometries([new THREE.BoxGeometry(0.08, 1.4, 0.08).translate(0, 0.7, 0), ruecken(this.kmGeo.board, board)]);
    g.add(new THREE.Mesh(this.kmGeo.post, this.mats.steel), board);
    g.userData.active = true;
    g.userData.onRelease = () => {
      board.material.dispose();
      tex.dispose();
      this.track.remove(g);
    };
    this.track.add(g);
    return g;
  }

  makeNotruf() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.28), this.mats.orange);
    body.position.y = 0.62;
    if (!this.mats.plate) this.mats.plate = W.std({ ...FRONT, color: 0xf2f2ef, roughness: 0.6 });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.25), this.mats.plate);
    plate.position.set(0, 0.95, 0.152);
    g.add(body, plate);
    return g;
  }

  makeGantry() {
    if (!this.mats.gantry) {
      // Rahmen, Füße und Rückwand als ein Stück mit Eckfarben; der Versatz wie beim Stahl (siehe mats.steel) hält
      // die Pfosten hinter den Tafeln. Die Tafeln: fünf Seiten im Rahmenton, die Bildseite (+z) zuletzt, so ist
      // jede Tafel zwei Draw-Calls statt sechs.
      this.mats.gantry = W.std({ vertexColors: true, metalness: 0.3, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 0, ...BACK });
      this.mats.panelEdge = W.std({ color: PAL.darkMetal, roughness: 0.6 });
      this.panelGeo = new THREE.BoxGeometry(7.2, 2.7, 0.16);
      const idx = Array.from(this.panelGeo.index.array);
      this.panelGeo.setIndex([...idx.slice(0, 24), ...idx.slice(30, 36), ...idx.slice(24, 30)]);
      this.panelGeo.clearGroups();
      this.panelGeo.addGroup(0, 30, 0);
      this.panelGeo.addGroup(30, 6, 1);
    }
    const g = new THREE.Group();
    const xl = MEDIAN_X - 0.4;
    const xr = ROAD.right + 1.6;
    const STEEL = PAL.steel;
    const parts = [];
    for (const x of [xl, xr]) {
      // schmal genug, dass der rechte Fuß vor der Lärmschutzwand bleibt; Stütze mit Fußplatte und Kappe
      parts.push(box(0.9, 0.5, 1.2, { round: 0.08, at: [x, 0, 0], col: PAL.concrete, ao: 0.3 }));
      parts.push(box(0.7, 0.06, 0.7, { round: 0.02, at: [x, 0.5, 0], col: tone(STEEL, 0.8), ao: 0 }));
      parts.push(box(0.5, 6.84, 0.5, { round: 0.1, rs: 2, at: [x, 0.56, 0], col: [tone(STEEL, 0.84), tone(STEEL, 1.05)], ao: 0.12 }));
      parts.push(box(0.58, 0.08, 0.58, { round: 0.03, at: [x, 7.4, 0], col: tone(STEEL, 1.08), ao: 0 }));
    }
    // Fachwerkträger: zwei Gurte und dazwischen Streben im Zickzack
    const span = xr - xl;
    for (const y of [6.3, 7.2]) parts.push(bar([xl, y, 0], [xr, y, 0], 0.11, { seg: 8, hs: 6, col: STEEL, ao: 0 }));
    for (let i = 0; i < 12; i++) {
      const a = xl + (span * i) / 12;
      const b = xl + (span * (i + 1)) / 12;
      const [ya, yb] = i % 2 ? [7.2, 6.3] : [6.3, 7.2];
      parts.push(bar([a, ya, 0], [b, yb, 0], 0.045, { seg: 6, col: tone(STEEL, 0.94), ao: 0 }));
    }
    // Träger hinter den Tafeln (z 0,06 … 0,18), freundlich grau statt schwarz. Die Tafeln sind 16 cm tiefe Kästen,
    // die 2 cm in ihm stecken: ihre Bildseite liegt 14 cm vor ihm (statt 2 cm) und hat einen Polygon-Offset, so
    // flimmert aus keiner Entfernung der Träger durch die Schrift.
    parts.push(box(15.0, 2.8, 0.12, { at: [0.075, 5.2, 0.12], col: [0x69727c, 0x8a939d], ao: 0 }));
    const frame = new THREE.Mesh(fuse(parts), this.mats.gantry);
    frame.castShadow = true;
    g.add(frame);
    g.userData.panels = [];
    for (const x of [-3.75, 3.9]) {
      const face = W.std({ ...FRONT, roughness: 0.5 });
      const panel = new THREE.Mesh(this.panelGeo, [this.mats.panelEdge, face]);
      panel.position.set(x, 6.6, 0.24);
      g.add(panel);
      g.userData.panels.push(face);
    }
    return g;
  }

  /** Beide Tafeln mit festen Zeilen beschriften ({a, b} aus gantryTexts), im Ausland mit den Namen von dort. */
  labelGantryWith(g, t, sSign) {
    g.userData.sSign = sSign;
    g.userData.texts = t;
    const [a, b] = g.userData.panels;
    for (const [m, rows] of [[a, t.a], [b, t.b]]) {
      if (m.map) m.map.dispose();
      const zeilen = inSprache(this.schildSprache(sSign), () => rows.map((r) => ({ ...r, left: wort(r.left) })));
      m.map = signTexture(zeilen, { w: 768, h: 288, arrows: null });
      m.needsUpdate = true;
    }
  }

  makeBridge() {
    if (!this.mats.bridge) {
      // Platte, Pfeiler, Geländer und Blumenkästen tragen ihre Farben in den Ecken: die ganze Brücke ist so ein
      // Draw-Call (früher einer je Geländerpfosten); dazu die Widerlager aus Sandstein und die Grasdämme
      this.mats.bridge = W.std({ vertexColors: true, roughness: 0.85 });
      this.mats.masonry = W.std({ map: masonryTexture(), roughness: 0.95 });
    }
    const g = new THREE.Group();
    // Die Platte reicht von Widerlager zu Widerlager (Vorderseiten symmetrisch zur Mittelleitplanke)
    const x1 = BRIDGE.face;
    const x0 = ONCOMING(x1);
    const n = 20;
    // Querschnitt der 1,1 m dicken Platte (halb, von der Mitte der Unterseite zur Mitte der Fahrbahn): unten weich
    // gerundete Kanten, oben die helle Kappe mit dem Geländer, 8 cm vorstehend mit einer feinen Schattenkante. Die
    // Unterseite ist bläulich getönt: dorthin kommt nur Licht vom grünen Boden, das sie sonst oliv färbte.
    const UNDER = 0xaea2de;
    const FACE = 0xc4b294;
    const CAP = 0xe2d8c3;
    const half = [[5.8, 0, -1, 0, UNDER]];
    for (let i = 0; i <= 4; i++) {
      const a = (-Math.PI / 2) * (1 - i / 4);
      half.push([6 + 0.2 * Math.sin(a), 5.3 + 0.2 * Math.cos(a), Math.sin(a), Math.cos(a), blend(UNDER, FACE, i / 4)]);
    }
    half.push([6.52, 5.5, 0, 1, FACE], [6.52, 5.5, -1, 0, blend(UNDER, CAP, 0.3)], [6.52, 5.58, -1, 0, blend(UNDER, CAP, 0.3)]);
    half.push([6.52, 5.58, 0, 1, CAP]);
    for (let i = 0; i <= 2; i++) {
      const a = (Math.PI / 2) * (i / 2);
      half.push([6.84 + 0.06 * Math.sin(a), 5.52 + 0.06 * Math.cos(a), Math.sin(a), Math.cos(a), CAP]);
    }
    half.push([6.9, 4.1, 1, 0, CAP], [6.9, 4.1, 1, 0, PAL.asphalt], [6.9, 0, 1, 0, PAL.asphalt]);
    const profile = [...half, ...half.map(([y, z, ny, nz, c]) => [y, -z, ny, -nz, c]).reverse()];
    const parts = [sweep(profile, x0, x1, n)];
    // Pfeiler nur neben den Fahrbahnen: einer im schmalen Mittelstreifen stünde mitten in den Leitplanken.
    // Rechts mit Platz für die Lärmschutzwand davor. Runde Säulen auf einem Sockel, oben ein Kapitell, das die
    // Platte weich aufnimmt (es steckt ein paar Zentimeter in ihr).
    const pillar = [
      lathe([[0.8, 0], [0.8, 0.22], [0.74, 0.32], [0.62, 0.38]], { seg: 16, col: tone(PAL.stone, 0.96), ao: 0.18 }),
      lathe([[0.62, 0.38], [0.58, 0.46], [0.55, 5.05]], { seg: 16, col: [tone(FACE, 0.92), FACE], ao: 0.06 }),
      lathe([[0.55, 5.05], [0.6, 5.22], [0.71, 5.37], [0.79, 5.5], [0.82, 5.62], [0.82, 5.86]], { seg: 16, col: CAP, ao: 0 }),
    ];
    for (const x of [ROAD.right + 3.5, ONCOMING(ROAD.right + 3.5)]) {
      for (const z of [-3.2, 3.2]) parts.push(move(pillar, { at: [x, 0, z] }));
    }
    // Geländer in freundlichem Grün: Handlauf, Knieholm und Pfosten alle 2,5 m, an beiden Enden ein Endpfosten
    const RAIL = 0x5f9f92;
    const shade = { ao: 0.12, y0: 6.9, y1: 8 };
    for (const z of [-5.4, 5.4]) {
      parts.push(bar([x0 + 0.2, 7.95, z], [x1 - 0.2, 7.95, z], 0.06, { seg: 8, hs: n, col: tone(RAIL, 1.1), ...shade }));
      parts.push(bar([x0 + 0.2, 7.45, z], [x1 - 0.2, 7.45, z], 0.035, { seg: 6, hs: n, col: RAIL, ...shade }));
      for (const x of [x0 + 0.2, x1 - 0.2]) parts.push(box(0.12, 1.12, 0.12, { at: [x, 6.9, z], col: RAIL, ...shade }));
      for (let x = x0 + 1.25; x <= x1 - 1.2; x += 2.5) parts.push(box(0.09, 1.05, 0.08, { at: [x, 6.9, z], col: RAIL, ...shade }));
    }
    // Blumenkästen außen am Geländer zur Fahrt hin, je mitten zwischen zwei Pfosten und nicht dort, wo das
    // Transparent hängen kann (x −16,5 … 12,5): Terrakottakasten mit hellem Rand, Blattpolster, rote und rosa
    // Geranien, vorn hängt etwas Grün über
    const BLOOM = [PAL.red, 0xf6a3bd, PAL.red, 0xfdfbf5, 0xf6a3bd, PAL.red, 0xf6a3bd];
    const kasten = [
      box(1.4, 0.3, 0.3, { round: 0.04, at: [0, -0.3, 0], col: [tone(PAL.brick, 0.85), PAL.brick], ao: 0 }),
      box(1.46, 0.05, 0.36, { at: [0, -0.04, 0], col: tone(PAL.brick, 1.18), ao: 0 }),
    ];
    const flowerBox = [];
    for (let i = 0; i < 3; i++) flowerBox.push(ball(0.3, { flat: 0.6, s: [1, 0.55, 0.7], at: [-0.45 + i * 0.45, 0.02, 0], col: [tone(PAL.crown[2], 0.9), PAL.crown[1]], ao: 0 }));
    BLOOM.forEach((col, i) => {
      const u = -0.6 + (i * 1.2) / (BLOOM.length - 1);
      flowerBox.push(ball(0.085, { at: [u, 0.17 + 0.03 * Math.cos(i * 2.1), 0.05 * Math.sin(i * 2.7)], col, ao: 0 }));
    });
    for (const u of [-0.42, 0.05, 0.5]) flowerBox.push(ball(0.1, { s: [1.4, 1, 0.6], at: [u, -0.06, 0.17], col: [tone(PAL.crown[0], 0.8), PAL.crown[0]], ao: 0 }));
    const blueten = [];
    for (const x of [18, 25.5, -37, -44.5]) {
      // Rückwand bei z = 5,42 am Knieholm (Mitte 5,40, Radius 3,5 cm).
      const stelle = { at: [x, 7.55, 5.57] };
      parts.push(move(kasten, stelle));
      blueten.push(...move(flowerBox, stelle));
    }
    // Widerlager: Sandsteinwand zur Autobahn, dahinter ein Damm mit Grasböschungen und der Fahrbahn darauf
    const ends = [this.makeAbutment(x1, 1), this.makeAbutment(x0, -1)];
    for (const e of ends) parts.push(e[2]);
    // Die Geranien kommen im selben Zeichenaufruf ganz ans Ende. Beim nächsten
    // Aufstellen der Brücke lässt sich der Bewuchs wieder ein- und ausblenden.
    const body = new THREE.Mesh(fuse(parts, blueten), this.mats.bridge);
    const bewuchs = blueten.reduce((sum, geo) => sum + (geo.index ?? geo.attributes.position).count, 0);
    g.userData.kasten = { geo: body.geometry, ohne: body.geometry.index.count - bewuchs };
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const wall = new THREE.Mesh(mergeGeometries(ends.map((e) => e[0])), this.mats.masonry);
    const bank = new THREE.Mesh(mergeGeometries(ends.map((e) => e[1])), this.mats.grass);
    for (const m of [wall, bank]) {
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    // 12 cm vor der Kappe und mit Polygon-Offset (sonst flimmert sie ab ≈ 650 m durch). Jede Brücke hat ihr eigenes Tuch
    // und wird neu bemalt, wenn sie in die Strecke kommt (labelBridge): So viele Sprüche es gibt, es bleiben ein paar
    // Leinwände.
    let tuch = null;
    const map = ohneWurf(() => this.leinwand(1024, 170, (ctx) => { tuch = ctx; }));
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.5, 8, 1), W.std({ map, ...FRONT, side: THREE.DoubleSide, roughness: 0.9 }));
    banner.position.set(-1.5, 6.9, 5.7);
    g.add(banner);
    g.userData.banner = banner;
    g.userData.tuch = tuch;
    return g;
  }

  /** Spruch der Fans auf das Tuch einer Brücke malen (Texte mit Quelle: data-aufschriften.js BANNER). */
  labelBridge(b, rnd, s) {
    const { geo, ohne } = b.userData.kasten;
    const ort = this.kalender && s != null && this.umgebung(s, 1).ort;
    const kalt = ort && winterbeet(Math.round(temperatur(this.kalender, ort.lat, ort.lon, ort.h)), ort.lat, this.kalender.datum);
    geo.setDrawRange(0, kalt ? ohne : geo.index.count);
    const { banner, tuch } = b.userData;
    // (im Linksverkehr keiner, der eine Seite nennt, dann der nächste: In England hing „Keep right, Adam!“ über der
    // Autobahn, 30.12.2026)
    let i = Math.floor(rnd() * BANNER.length);
    if (this.linksBei(s)) while (seitenTausch(BANNER[i].t) !== BANNER[i].t) i = (i + 1) % BANNER.length;
    const spruch = BANNER[i].t;
    inSprache(this.schildSprache(s), () => zeichneBanner(tuch, tuch.canvas.width, tuch.canvas.height, wort(spruch)));
    schriftNeu(banner.material.map);
    banner.position.x = -12 + rnd() * 20;
  }

  /**
   * Widerlager am Brückenende: Sandsteinwand mit der Vorderseite bei x = xf (zur Autobahn hin), oben so breit wie die
   * Platte, an den Seiten mit der Böschung (1 : 1,5) abgeschrägt; dahinter (Richtung dir) der Damm: ein kurzes
   * Plateau knapp unter der Wandkrone, dann die Rampe bis zum Boden (BRIDGE, damTop), zu den Seiten Grasböschungen.
   * Auf ihm läuft die Fahrbahn der Platte hinunter und wird am Fuß ein Feldweg ins Land.
   * Gibt die Geometrien [Wand, Damm, Weg] zurück (makeBridge fasst die Enden zusammen; der Weg trägt Vertex-Farben).
   */
  makeAbutment(xf, dir) {
    const T = BRIDGE.wall; // Wandstärke
    const top = BRIDGE.top; // Wandkrone = Oberseite der Platte
    const hw = BRIDGE.crown; // halbe Kronenbreite (Platte: 5,5)
    const run = 1.5 * top;
    const X = (u) => xf + dir * u;
    const face = (u) => [[X(u), 0, -(hw + run)], [X(u), 0, hw + run], [X(u), top, hw], [X(u), top, -hw]];
    const wallPolys = [
      { pts: face(0), out: [-dir, 0, 0] },
      { pts: face(T), out: [dir, 0, 0] },
      { pts: [[X(0), top, -hw], [X(0), top, hw], [X(T), top, hw], [X(T), top, -hw]], out: [0, 1, 0] },
    ];
    for (const sz of [1, -1]) {
      wallPolys.push({ pts: [[X(0), top, sz * hw], [X(0), 0, sz * (hw + run)], [X(T), 0, sz * (hw + run)], [X(T), top, sz * hw]], out: [0, 1, sz] });
    }
    // Mauerwerk (Kachel 3,6 m): die Lagen laufen waagerecht und die oberste schließt mit der Krone ab; auf den
    // schrägen Kronen liegen die Steine wie Abdeckplatten quer zur Falllinie
    const S = 3.6;
    const wallUv = ([x, y, z], out) => {
      if (out[0] !== 0) return [z / S, (y - top) / S];
      if (out[2] === 0) return [z / S, x / S];
      return [x / S, Math.hypot(top - y, Math.abs(z) - hw) / S];
    };
    const wall = polyGeometry(wallPolys, wallUv);
    // Damm in Stationen längs: Krone (Plateau 5 cm unter der Wandkrone, dann die Rampe), Böschungen 1 : 1,5 zu den
    // Seiten; die letzte Station liegt am Boden
    const us = [T, T + BRIDGE.plateau];
    for (let i = 1; i <= 10; i++) us.push(T + BRIDGE.plateau + (BRIDGE.ramp * i) / 10);
    const bankPolys = [];
    for (let i = 0; i < us.length - 1; i++) {
      const [ua, ub] = [us[i], us[i + 1]];
      const [ya, yb] = [damTop(ua), damTop(ub)];
      bankPolys.push({ pts: [[X(ua), ya, -hw], [X(ua), ya, hw], [X(ub), yb, hw], [X(ub), yb, -hw]], out: [0, 1, 0] });
      for (const sz of [1, -1]) {
        const pts = [[X(ua), ya, sz * hw], [X(ua), 0, sz * (hw + 1.5 * ya)], [X(ub), 0, sz * (hw + 1.5 * yb)]];
        if (yb > 0) pts.push([X(ub), yb, sz * hw]);
        bankPolys.push({ pts, out: [0, 1, sz] });
      }
    }
    // Gras wie am Bankett (6 m pro Kachel); auf den Böschungen entlang der Falllinie gemessen
    const uvFn = ([x, y, z], out) => (out[2] === 0 ? [x / 6, z / 6] : [x / 6, (y * 1.8) / 6]);
    return [wall, polyGeometry(bankPolys, uvFn), this.bridgeWay(X, dir)];
  }

  /**
   * Fahrbahn auf dem Damm (Asphalt wie auf der Platte, 7 cm über der Krone, Kanten schräg ins Gras), am Fuß der Rampe
   * schmaler werdend der Feldweg (Schotter mit zwei Fahrspuren und Grasstreifen) bis zum Querweg, der 3 cm höher
   * darüber liegt, die Enden sanft abgeschrägt. X(u): x u Meter hinter der Wandvorderseite.
   */
  bridgeWay(X, dir) {
    const B = BRIDGE;
    const st = [];
    const us = [0, B.wall + B.plateau];
    for (let i = 1; i <= 10; i++) us.push(B.wall + B.plateau + (B.ramp * i) / 10);
    for (let u = B.foot + 4; u < B.join; u += 6) us.push(u);
    us.push(B.join);
    for (const u of us) {
      // Breite: Fahrbahn bis kurz vor dem Fuß, dann der Feldweg; Farben gleiten dort vom Asphalt zum Schotter
      const k = smoothstep(B.foot - 12, B.foot + 6, u);
      st.push([X(u), damTop(Math.max(u, B.wall)) + 0.07, 0, 0, 1, B.road + (B.path - B.road) * k, k]);
    }
    const cross = [];
    const L = B.cross;
    for (const z of [-L - 0.6, -L, -L / 2, 0, L / 2, L, L + 0.6]) {
      const end = Math.abs(z) > L;
      cross.push([X(B.join), end ? -0.1 : 0.1, z, dir, 0, B.path + (end ? 0.25 : 0), 1]);
    }
    return mergeGeometries([wayStrip(st), wayStrip(cross)]);
  }

  /**
   * Dasselbe Schild rechts und am Mittelstreifen, je an einem Pfosten (Höhe top): das Bild tex auf b × h Metern, seine
   * Mitte auf Höhe y. umriss: die Rückseite des Schilds, so geschnitten wie das Bild auf seinem durchsichtigen Grund.
   */
  schildPaar(tex, b, h, y, top, umriss) {
    const g = new THREE.Group();
    const mat = W.std({ ...FRONT, map: tex, transparent: true, alphaTest: 0.4, roughness: 0.5 });
    const bild = new THREE.PlaneGeometry(b, h);
    const stahl = [];
    for (const x of [ROAD.right + 1.3, MEDIAN_X]) {
      const sign = new THREE.Mesh(bild, mat);
      sign.position.set(x, y, 0.1);
      stahl.push(new THREE.CylinderGeometry(0.04, 0.04, top, 6).translate(x, top / 2, 0), ruecken(umriss, sign));
      g.add(sign);
    }
    g.add(new THREE.Mesh(mergeGeometries(stahl), this.mats.steel));
    return g;
  }

  makeSpeedSign(limit, art = 'eu', bau = false) {
    // (Umriss wie in textures.js speedSignTexture, 256 Bildpunkte je Meter: rund, in Nordamerika eine hohe Tafel)
    const umriss = art === 'us' || art === 'ca' ? new THREE.PlaneGeometry(200 / 256, 250 / 256) : new THREE.CircleGeometry(122 / 256, 24);
    return this.schildPaar(speedSignTexture(limit, art, bau), 1.0, 1.0, 2.5, 2.6, umriss);
  }

  // Eigene kleine Probe zum Laden. Die echte Baustelle baut ihre Stücke und zieht ihre Kennungen
  // weiter erst auf der Fahrt. Muster und Leuchten teilen dasselbe Programm.
  warnlichtMuster(geo) {
    return ohneWurf(() => {
      geo.setAttribute('bakePhase', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
      return new THREE.Mesh(geo, warnlicht(this.bakenZeit));
    });
  }

  /**
   * Die Leitbaken des k-ten 100-m-Stücks einer Baustelle: rot-weiß gestreifte Tafeln auf schwarzem Fuß, oben eine
   * gelbe Warnleuchte – alles in drei Meshes (Tafeln, Füße, Leuchten). Die Streifen fallen zur Fahrbahn hin ab.
   * geraet (world/baustelle-plan.js, bauGeraet): in Großbritannien, Irland, Malta und Japan Leitkegel, in Nordamerika
   * Fässer (makeKegel) an denselben Stellen.
   */
  makeBaken(k, geraet = 'bake') {
    if (geraet === 'kegel' || geraet === 'fass') return this.makeKegel(k, geraet);
    if (!this.mats.bake) {
      const tex = this.canvasTex('leitbake', 64, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f4f4f0';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#d0202a';
        for (let i = -2; i < 8; i++) {
          ctx.beginPath();
          ctx.moveTo(0, i * 40);
          ctx.lineTo(w, i * 40 + 34);
          ctx.lineTo(w, i * 40 + 54);
          ctx.lineTo(0, i * 40 + 20);
          ctx.fill();
        }
        ctx.strokeStyle = '#9a9a96';
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, w, h);
      }, false);
      this.mats.bake = W.std({ map: tex, roughness: 0.45, side: THREE.DoubleSide });
      this.mats.bakeFoot = W.std({ vertexColors: true, roughness: 0.85 });
      this.mats.bakeLamp = warnlicht(this.bakenZeit);
    }
    const plates = [];
    const feet = [];
    const lamps = [];
    const plate = new THREE.PlaneGeometry(0.25, 1.0);
    plate.translate(0, 0.78, 0);
    // Baustellenzeug behält seine Farben (Stilfilter, kit/stil.js: Lesbarkeit beim Fahren geht vor)
    const foot = box(0.42, 0.1, 0.62, { col: frei(0x1c1c1e) });
    const post = box(0.05, 0.3, 0.05, { col: frei(0x2a2a2c) });
    const lamp = new THREE.CylinderGeometry(0.09, 0.09, 0.07, 10);
    lamp.rotateX(Math.PI / 2);
    // Nur die beiden Stirnflächen auf 22,5 cm Radius weiten. Die Linse füllt davon 40 % (9 cm).
    // Das lässt Platz für den Schein, ohne weitere Netze, Lichtquellen oder veränderten Mantel.
    const { position, normal } = lamp.attributes;
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(normal.getZ(i)) > 0.99) position.setXY(i, 2.5 * position.getX(i), 2.5 * position.getY(i));
    }
    // move kopiert mit der Leuchte auch deren Phase. Alle Linsen bleiben in einem Netz.
    const phase = new Float32Array(lamp.attributes.position.count);
    lamp.setAttribute('bakePhase', new THREE.BufferAttribute(phase, 1));
    for (const b of bakenBetween(k * 100, (k + 1) * 100)) {
      const z = -(b.u - k * 100);
      // (die Streifen fallen nach außen hin ab: links gespiegelt)
      plates.push(move(plate, { at: [b.x, 0, z], s: [b.side < 0 ? -1 : 1, 1, 1] }));
      feet.push(move([foot, post], { at: [b.x, 0, z] }));
      phase.fill(b.phase);
      lamps.push(move(lamp, { at: [b.x, 1.38, z] }));
    }
    const g = new THREE.Group();
    if (!plates.length) return g;
    g.add(new THREE.Mesh(mergeGeometries(plates.flat()), this.mats.bake));
    g.add(new THREE.Mesh(fuse(feet), this.mats.bakeFoot));
    g.add(new THREE.Mesh(mergeGeometries(lamps.flat()), this.mats.bakeLamp));
    return g;
  }

  /**
   * Leitkegel (geraet 'kegel': rot-orange mit weißem Rückstrahlband auf schwarzem Fuß, gut 75 cm) oder Fässer ('fass':
   * die orange-weiß gestreiften Tonnen Nordamerikas, 95 cm) des k-ten 100-m-Stücks, an den Stellen der Baken – ein
   * Mesh mit Eckfarben (dasselbe Material wie die Füße der Baken, kein neuer Shader). Fässer stehen etwas weiter
   * draußen, damit sie nicht auf der Randlinie stehen.
   */
  makeKegel(k, geraet) {
    if (!this.mats.bakeFoot) this.makeBaken(0);
    const parts = [];
    const one = [];
    const [orange, white, black] = frei([geraet === 'fass' ? 0xf0661c : 0xe2431f, 0xf4f4ee, 0x1c1c1e]);
    if (geraet === 'fass') {
      one.push(rod(0.36, 0.36, 0.07, { seg: 14, top: true, col: black }));
      const bands = [[0.07, 0.3, orange], [0.3, 0.45, white], [0.45, 0.6, orange], [0.6, 0.75, white], [0.75, 0.92, orange]];
      for (const [y0, y1, col] of bands) one.push(move(rod(0.285 - y0 * 0.03, 0.285 - y1 * 0.03, y1 - y0, { seg: 14, col }), { at: [0, y0, 0] }));
      one.push(move(rod(0.257, 0.2, 0.05, { seg: 14, top: true, col: orange }), { at: [0, 0.92, 0] }));
    } else {
      one.push(box(0.4, 0.04, 0.4, { col: black }));
      // Kegelmantel in drei Stücken: unten Orange, das weiße Band, oben Orange bis zur Spitze
      const r = (y) => 0.17 - (y - 0.04) * 0.19;
      for (const [y0, y1, col] of [[0.04, 0.44, orange], [0.44, 0.6, white], [0.6, 0.76, orange]]) {
        one.push(move(rod(r(y0), r(y1), y1 - y0, { seg: 12, top: y1 > 0.7, col }), { at: [0, y0, 0] }));
      }
    }
    const out = geraet === 'fass' ? 0.16 : 0;
    for (const b of bakenBetween(k * 100, (k + 1) * 100)) {
      const z = -(b.u - k * 100);
      parts.push(move(one, { at: [b.x + b.side * out, 0, z] }));
    }
    const g = new THREE.Group();
    if (!parts.length) return g;
    g.add(new THREE.Mesh(fuse(parts), this.mats.bakeFoot));
    return g;
  }

  /**
   * Linien der Baustelle (Stücke aus world/baustelle-plan.js: gelbRand, gelbLeit, gelbDecke, jedes mit seiner Farbe
   * col) des k-ten 100-m-Stücks als ein flaches Mesh knapp über dem Asphalt. Jede Linie ist ein viermal so breites
   * Band, dessen Textur nur in der Mitte deckt: So wird sie in der Ferne über die Mipmaps weich dünner, statt wie eine
   * hauchdünne Fläche zu flimmern und abzureißen. Die Farbe steckt in den Ecken (ein Material für alle Länder).
   */
  makeBauGelb(pieces, k) {
    if (!pieces.length) return null;
    const mat = this.bauGelbMat();
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    const Y = 0.006;
    const c = new THREE.Color();
    for (const p of pieces) {
      const za = -(p.ua - k * 100);
      const zb = -(p.ub - k * 100);
      // quer zur Linie (in x–z, die Linie läuft von a nach b)
      const dx = p.xb - p.xa;
      const dz = zb - za;
      const len = Math.hypot(dx, dz) || 1;
      const h = (p.w * 4) / 2;
      const nx = (-dz / len) * h;
      const nz = (dx / len) * h;
      const n = pos.length / 3;
      pos.push(p.xa - nx, Y, za - nz, p.xa + nx, Y, za + nz, p.xb - nx, Y, zb - nz, p.xb + nx, Y, zb + nz);
      uv.push(0, 0, 1, 0, 0, 1, 1, 1);
      c.set(BAU_FARBE[p.col] || BAU_FARBE.gelb);
      for (let i = 0; i < 4; i++) col.push(c.r, c.g, c.b);
      idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    return mesh;
  }

  /** Material der Baustellenmarkierung (einmal; main.js übersetzt es beim Laden vor, damit die erste Baustelle nicht ruckelt). */
  bauGelbMat() {
    if (this.mats.bauGelb) return this.mats.bauGelb;
    // (eigene Textur, nicht im Zwischenspeicher von canvasTex: der wirft alte Texturen hinaus)
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 4;
    const ctx = c.getContext('2d');
    // die Mitte (ein Viertel) deckend weiß (die Farbe bringen die Ecken mit), zum Rand je ein Pixel weich, sonst durchsichtig
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(23, 0, 18, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(24, 0, 16, 4);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.wrapT = THREE.RepeatWrapping;
    this.mats.bauGelb = W.std({
      map: tex, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.62, metalness: 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    });
    this.mats.bauGelb.userData.dry = this.mats.bauGelb.color.clone();
    this.setWet(this.nass);
    return this.mats.bauGelb;
  }

  /**
   * Nässe 0…1 (Regen): Die Markierung der Baustelle wird mit dem Asphalt dunkler (road.js, wetAsphalt), aber weniger
   * als er (Farbe auf dem Belag saugt kein Wasser) und glänzt nur halb so stark: sonst spiegelt sie den grauen Himmel,
   * und Gelb und Orange werden blass beige.
   */
  setWet(w) {
    this.nass = w;
    const m = this.mats.bauGelb;
    if (!m) return;
    m.color.copy(m.userData.dry).multiplyScalar(1 - w * 0.2);
    m.roughness = 0.62 - w * 0.2;
  }

  /**
   * Warnschild „Baustelle“ rechts und am Mittelstreifen, einen Kilometer vor der Sperrung, so wie im Land
   * (world/baustelle-plan.js, bauSchildArt): 'dreieck' Zeichen 123 (weiß, roter Rand) mit dem Zusatz „1 km“,
   * 'dreieckGelb' dasselbe auf gelbem Grund, 'gb' mit dem Zusatz „Roadworks“, 'usText' die orange Raute „ROAD WORK
   * AHEAD“, 'raute' / 'rauteGelb' die orange bzw. gelbe Raute mit dem Arbeiter und „1 km“.
   */
  makeBauSchild(art = 'dreieck') {
    const tex = this.canvasTex('bauSchild:' + art, 256, 300, (ctx, w) => {
      ctx.clearRect(0, 0, w, 300);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const raute = art === 'usText' || art === 'raute' || art === 'rauteGelb';
      const grund = art === 'dreieckGelb' || art === 'rauteGelb' ? '#f5c400' : raute ? '#f08a1c' : '#ffffff';
      if (raute) {
        // auf der Spitze stehendes Quadrat: schwarzer Rand, Grund, feiner schwarzer Innenrand
        const diamond = (r) => {
          ctx.beginPath();
          ctx.moveTo(128, 116 - r);
          ctx.lineTo(128 + r, 116);
          ctx.lineTo(128, 116 + r);
          ctx.lineTo(128 - r, 116);
          ctx.closePath();
        };
        ctx.fillStyle = '#111';
        diamond(114);
        ctx.fill();
        ctx.fillStyle = grund;
        diamond(108);
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        diamond(100);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#c8102e';
        ctx.beginPath();
        ctx.moveTo(128, 6);
        ctx.lineTo(250, 220);
        ctx.lineTo(6, 220);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = grund;
        ctx.beginPath();
        ctx.moveTo(128, 40);
        ctx.lineTo(220, 202);
        ctx.lineTo(36, 202);
        ctx.closePath();
        ctx.fill();
      }
      if (art === 'usText') {
        ctx.fillStyle = '#111';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 29px sans-serif';
        ctx.fillText('ROAD', 128, 84);
        ctx.fillText('WORK', 128, 116);
        ctx.fillText('AHEAD', 128, 148);
        return;
      }
      // der Arbeiter mit der Schaufel am Haufen (in der Raute etwas größer und höher)
      ctx.save();
      if (raute) {
        ctx.translate(128, 116);
        ctx.scale(1.05, 1.05);
        ctx.translate(-141, -146);
      }
      ctx.fillStyle = '#111';
      ctx.strokeStyle = '#111';
      ctx.beginPath();
      ctx.arc(112, 108, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(108, 122);
      ctx.lineTo(118, 158);
      ctx.lineTo(104, 190);
      ctx.moveTo(118, 158);
      ctx.lineTo(132, 188);
      ctx.moveTo(110, 128);
      ctx.lineTo(140, 150);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(128, 136);
      ctx.lineTo(160, 176);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(150, 194);
      ctx.quadraticCurveTo(176, 160, 200, 194);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Zusatzzeichen (auf gelbem bzw. orangem Grund in dessen Farbe)
      const text = art === 'gb' ? 'Roadworks' : '1 km';
      const pw = art === 'gb' ? 196 : 140;
      ctx.fillStyle = grund;
      ctx.fillRect(128 - pw / 2, 236, pw, 58);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 4;
      ctx.strokeRect(128 - pw / 2, 236, pw, 58);
      ctx.fillStyle = '#111';
      ctx.font = art === 'gb' ? 'bold 34px sans-serif' : 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 128, 266);
    });
    // Umriss der Rückseite in Bildpunkten wie oben: Dreieck oder Raute, darunter das Zusatzzeichen
    const flaeche = (...p) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(((x - 128) / 256) * 1.2, ((150 - y) / 300) * 1.4)));
    const teile = [art === 'usText' || art === 'raute' || art === 'rauteGelb' ? flaeche([128, 230], [242, 116], [128, 2], [14, 116]) : flaeche([6, 220], [250, 220], [128, 6])];
    const pw = art === 'gb' ? 200 : 144;
    if (art !== 'usText') teile.push(flaeche([128 - pw / 2, 296], [128 + pw / 2, 296], [128 + pw / 2, 234], [128 - pw / 2, 234]));
    return this.schildPaar(tex, 1.2, 1.4, 2.45, 2.9, new THREE.ShapeGeometry(teile));
  }

  /**
   * Übertragungswagen eines Lokalsenders (Memes: Adam schlich sich in Quizshow, Bundesliga und Lokalzeit): weißer
   * Kastenwagen (6,2 m, Front in Fahrtrichtung, −z), Sat-Schüssel auf dem Dach, Aufschrift „LOKAL-TV · LIVE“ zur
   * Fahrbahn (−x), davor eine Kamera auf dem Stativ mit rotem Licht, die auf die Straße zielt. Keine echte Marke.
   */
  makeUeWagen() {
    const g = new THREE.Group();
    const white = W.std({ color: 0xf1f1ee, roughness: 0.45, metalness: 0.1 });
    const dark = W.std({ color: 0x24262b, roughness: 0.6 });
    const glass = W.glas({ color: 0x1b2430 });
    // Kasten und Fahrerhaus
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 4.4), white);
    body.position.set(0, 1.65, 0.8);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.8, 1.8), white);
    cab.position.set(0, 1.3, -2.3);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 0.6), white);
    hood.position.set(0, 0.85, -3.4);
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.8), W.glas({ ...FRONT, color: 0x1b2430 }));
    // (senkrecht vor der Stirn des Fahrerhauses; gekippt steckte sie bis zum 22.12.2026 mit der unteren Hälfte darin)
    wind.position.set(0, 1.75, -3.21);
    wind.rotation.y = Math.PI;
    const side = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), glass);
    side.position.set(-1.06, 1.75, -2.4);
    side.rotation.y = -Math.PI / 2;
    const wheels = [];
    for (const [x, z] of [[-1.0, -2.7], [1.0, -2.7], [-1.0, 1.9], [1.0, 1.9]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14), dark);
      w.rotation.z = Math.PI / 2;
      w.position.set(x, 0.42, z);
      wheels.push(w);
    }
    // Aufschrift auf der Seite zur Fahrbahn und hinten
    const tex = this.canvasTex('uewagen', 512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#f1f1ee';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1f5fbf';
      ctx.fillRect(0, h * 0.68, w, h * 0.14);
      ctx.fillStyle = '#e5483a';
      ctx.fillRect(0, h * 0.84, w, h * 0.05);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1f5fbf';
      ctx.font = 'bold 92px Arial Black, Arial, sans-serif';
      fitTextCenter(ctx, 'LOKAL-TV', w / 2, h * 0.3, w - 40);
      ctx.fillStyle = '#e5483a';
      ctx.font = 'bold 54px Arial, sans-serif';
      fitTextCenter(ctx, '● LIVE', w / 2, h * 0.56, w - 40);
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), W.std({ ...FRONT, map: tex, roughness: 0.5 }));
    label.position.set(-1.105, 1.65, 0.8);
    label.rotation.y = -Math.PI / 2;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), W.std({ ...FRONT, map: tex, roughness: 0.5 }));
    back.position.set(0, 1.9, 3.005);
    // ausgefahrener Teleskopmast mit Sat-Schüssel: ragt weit über das Dach, so sieht man den Wagen schon von fern
    // (auch über Innenspiegel und Bildschirm hinweg)
    const mast = new THREE.Group();
    for (const [r, y0, y1] of [[0.11, 2.9, 5.2], [0.08, 5.2, 7.2], [0.06, 7.2, 8.6]]) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 10), this.mats.steel);
      seg.position.y = (y0 + y1) / 2;
      mast.add(seg);
    }
    mast.position.set(0.3, 0, 1.8);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 8, 0, Math.PI * 2, 0, 0.75), W.lack({ color: 0xe9eaec, side: THREE.DoubleSide }));
    dish.position.set(0.3, 8.75, 1.8);
    dish.rotation.set(0.5, 0, -0.9);
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), this.mats.steel);
    feed.position.set(0.0, 8.9, 2.05);
    feed.rotation.set(0.5, 0, -0.9);
    // rote Warnleuchte oben am Mast
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), W.basic({ color: 0xff3020 }));
    beacon.position.set(0.3, 8.66, 1.8);
    // Kamera auf dem Stativ vor dem Wagen, zielt schräg auf die Fahrbahn
    const cam = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.45, 6), dark);
      leg.position.set(Math.sin(a) * 0.22, 0.7, Math.cos(a) * 0.22);
      // (oben zusammen, am Boden gespreizt; bis zum 22.12.2026 stand das Stativ auf seiner Spitze)
      leg.rotation.set(-Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3);
      cam.add(leg);
    }
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.6), dark);
    camBody.position.set(0, 1.55, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 12), glass);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.55, -0.42);
    const tally = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), W.basic({ color: 0xff3020 }));
    tally.position.set(0, 1.76, -0.18);
    cam.add(camBody, lens, tally);
    cam.position.set(-0.4, 0, -4.7);
    cam.rotation.y = 2.3;
    g.add(body, cab, hood, wind, side, ...wheels, label, back, mast, dish, feed, beacon, cam);
    return g;
  }

  makeBlitzer() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.7, 0.55), W.lack({ color: 0x9da3a8, metalness: 0.3 }));
    body.position.y = 1.35;
    // Fenster 1,5 cm vor dem Gehäuse (statt 5 mm) und mit Polygon-Offset. Dunkel wie die Kameraaugen der Blitzer im
    // Ort (kit/street.js speedCamera): ein Kennzeichen des Blitzers, kein Fensterglas (curve.js W.glas)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.5), W.std({ ...FRONT, color: 0x101418, metalness: 0.3, roughness: 0.1 }));
    win.position.set(0, 2.2, 0.29);
    // die Blitzscheibe: weiß im Licht der Umgebung (nachts dunkel), hell nur im Blitz (flashBlitzer)
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), W.std({ ...FRONT, color: 0xffffff, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0 }));
    flash.position.set(0, 1.75, 0.29);
    g.add(body, win, flash);
    g.rotation.y = -0.35;
    g.userData.flash = flash;
    return g;
  }

  makeTurbine() {
    const g = new THREE.Group();
    const m = W.lack({ color: 0xf3f4f5, roughness: 0.55 });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.4, 92, 12), m);
    tower.position.y = 46;
    const nac = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.8, 10), m);
    nac.position.set(0, 93, -1);
    // Blätter 45 cm vor der Gondel (die Nabe steckt in ihr), sonst flimmern ihre Wurzeln in der Ferne mit ihr
    const rotor = new THREE.Group();
    rotor.position.set(0, 93, 4.7);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(2.0, 12, 10), m);
    hub.scale.set(1, 1, 1.4);
    rotor.add(hub);
    const bladeGeo = new THREE.BoxGeometry(2.4, 46, 0.5);
    bladeGeo.translate(0, 24, 0);
    const pos = bladeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setX(i, pos.getX(i) * (1 - (y / 50) * 0.75));
    }
    bladeGeo.computeVertexNormals();
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(bladeGeo, m);
      b.rotation.z = (i / 3) * Math.PI * 2;
      rotor.add(b);
    }
    g.add(tower, nac, rotor);
    g.userData.animate = (t) => {
      rotor.rotation.z = t * 1.3 + g.userData.phase;
    };
    return g;
  }

  /** Lärmschutzwand eines Segments; die Form kommt erst mit userData.shape (Lücken, Endpfosten). */
  makeNoiseWall() {
    if (!this.mats.noiseWall) {
      // ein Wandfeld (5 m) pro Texturkachel, links der Pfosten-Streifen; einmal gemalt, alle Wände teilen das Material
      const tex = (() => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.scale(2, 2);
        // salbeigrüne Lamellen, oben ein heller Abschluss, unten rankt Efeu mit ein paar Blüten
        const wash = ctx.createLinearGradient(0, 0, 0, 128);
        wash.addColorStop(0, '#b4cbb0');
        wash.addColorStop(1, '#98b59b');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, 256, 128);
        for (let y = 12; y < 128; y += 8) {
          ctx.fillStyle = y % 16 ? 'rgba(40,70,50,0.07)' : 'rgba(255,255,255,0.09)';
          ctx.fillRect(0, y, 256, 4);
        }
        ctx.fillStyle = '#e6ecdf';
        ctx.fillRect(0, 0, 256, 10);
        ctx.fillStyle = 'rgba(40,70,50,0.16)';
        ctx.fillRect(0, 10, 256, 2);
        // ein Feld ist 5 m breit und 4,2 m hoch: Kreise sind auf der Kachel Ellipsen (0,6 so hoch wie breit)
        const rnd = mulberry32(77);
        const leaves = ['#5f9e4a', '#6fae52', '#4f8f45', '#7ab95a'];
        const blob = (x, y, r) => {
          ctx.beginPath();
          ctx.ellipse(x, y, r, r * 0.6, 0, 0, 7);
          ctx.fill();
        };
        // je Feld eine Ranke: in der Feldmitte am höchsten, zu den Pfosten hin flach – so wirkt die Wiederholung
        // von Feld zu Feld gepflanzt statt gekachelt
        for (let i = 0; i < 76; i++) {
          const x = 14 + rnd() * 236;
          const top = 9 + 36 * Math.sin((Math.PI * (x - 10)) / 246) ** 2;
          const up = rnd() * rnd();
          ctx.fillStyle = leaves[i % 4];
          blob(x, 126 - up * top, 10 - up * 5 + rnd() * 3);
        }
        for (let i = 0; i < 10; i++) {
          ctx.fillStyle = i % 3 ? '#fdfbf5' : '#f7a8c4';
          blob(60 + rnd() * 150, 122 - rnd() * 18, 2.4);
        }
        ctx.fillStyle = '#74838a';
        ctx.fillRect(0, 0, 10, 128);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(2, 0, 2.5, 128);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        return t;
      })();
      this.mats.noiseWall = W.std({ map: tex, roughness: 0.8 });
      this.mats.wallPost = W.lack({ color: 0x74838a, metalness: 0.3, roughness: 0.55 });
      this.wallPostGeo = new THREE.BoxGeometry(0.42, 4.45, 0.24);
      this.wallPostGeo.translate(0, 2.225, 0);
    }
    const g = new THREE.Group();
    const wall = new THREE.Mesh(leereForm(true), this.mats.noiseWall);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const posts = new THREE.Mesh(leereForm(true), this.mats.wallPost);
    posts.castShadow = true;
    g.add(wall, posts);
    // parts: [s0, s1, Anfang offen, Ende offen] in Strecken-Metern, mid: Segmentmitte (dort steht die Gruppe)
    g.userData.shape = (parts, mid) => {
      const walls = [];
      const ends = [];
      for (const [a, b, openA, openB] of parts) {
        const len = b - a;
        const c = (a + b) / 2;
        const geo = new THREE.BoxGeometry(0.3, 4.2, len, 1, 1, Math.max(1, Math.round(len / 5)));
        // Textur an der Strecke festgemacht: die Wandfelder laufen über Segmentgrenzen und Lücken hinweg weiter
        const pos = geo.attributes.position;
        const uv = geo.attributes.uv;
        const nrm = geo.attributes.normal;
        for (let i = 0; i < pos.count; i++) {
          uv.setXY(i, (c - pos.getZ(i)) / 5, nrm.getY(i) > 0.5 ? 0.97 : (pos.getY(i) + 2.1) / 4.2);
        }
        geo.translate(0, 2.1, mid - c);
        walls.push(geo);
        // ein Stahlpfosten über jedem Wandende (deckt die Stirnseite ab)
        for (const [open, s] of [[openA, a], [openB, b]]) {
          if (open) ends.push(this.wallPostGeo.clone().translate(0, 0, mid - s));
        }
      }
      wall.geometry.dispose();
      wall.geometry = mergeGeometries(walls);
      posts.geometry.dispose();
      posts.geometry = ends.length ? mergeGeometries(ends) : leereForm(true);
      posts.visible = ends.length > 0;
      for (const x of [...walls, ...ends]) x.dispose();
    };
    return g;
  }

  makeFountain() {
    const g = new THREE.Group();
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.9, 28, 1, true), this.mats.stone);
    basin.position.y = 0.45;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.18, 8, 32), this.mats.stone);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.9;
    const water = new THREE.Mesh(new THREE.CircleGeometry(3.35, 28), this.mats.water);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.75;
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.4, 14), this.mats.stone);
    column.position.y = 1.2;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.35, 0.5, 20), this.mats.stone);
    bowl.position.y = 2.5;
    const jetMat = W.std({ color: 0xdff1ff, transparent: true, opacity: 0.55, roughness: 0.1, emissive: 0x335577, emissiveIntensity: 0.3 });
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.25, 2.2, 12, 1, true), jetMat);
    jet.position.y = 3.8;
    jet.rotation.x = Math.PI;
    const fall = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.4, 1.7, 24, 1, true), jetMat);
    fall.position.y = 1.65;
    // BrunnenTV-Schild
    const tex = this.canvasTex('brunnentv', 512, 200, (ctx, w, h) => {
      // ganz füllen (undurchsichtiges Schild: durchsichtige Ecken würden schwarz)
      ctx.fillStyle = '#3a1f63';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffd84a';
      // Arial Black ist breiter als Arial: beide Zeilen notfalls etwas kleiner, damit nichts am Rand abreißt
      ctx.font = 'bold 84px Arial Black, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitTextCenter(ctx, 'BrunnenTV', w / 2, h * 0.42, w - 40);
      ctx.fillStyle = '#ffffff';
      ctx.font = '34px Arial, sans-serif';
      fitTextCenter(ctx, 'mit Herrn Schönnbrun ⛲', w / 2, h * 0.78, w - 40);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.25), W.std({ ...FRONT, map: tex, roughness: 0.5 }));
    sign.position.set(-4.2, 2.3, 1.5);
    sign.rotation.y = 0.5;
    // der Pfosten steht ≈ 9 cm hinter dem schräg gestellten Schild (vorher ragte seine Kante bis 7 mm heran)
    const post = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(0.12, 1.8, 0.12).translate(-4.2, 0.9, 1.3), ruecken(sign.geometry, sign)]), this.mats.steel);
    g.add(basin, rim, water, column, bowl, jet, fall, sign, post);
    g.userData.animate = (t) => {
      jet.scale.y = 1 + Math.sin(t * 7) * 0.08;
      fall.scale.x = fall.scale.z = 1 + Math.sin(t * 5) * 0.03;
    };
    return g;
  }

  makeElsaStatue() {
    const g = new THREE.Group();
    // Sockel: 20-Eck mit einer Ecke bei Winkel 0 (+z), Radius unten 2.1, oben 1.8
    const PED_SEG = 20;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 1.2, PED_SEG), this.mats.stone);
    ped.position.y = 0.6;
    ped.castShadow = true; // wie Elsa obendrauf, sonst hängt ihr Schatten losgelöst im Gras
    const elsa = buildElsa({ curved: true });
    elsa.scale.setScalar(4.2);
    elsa.position.y = 1.2;
    elsa.rotation.y = -0.6;
    const tex = this.elsaSchild('de');
    // Das Schild schmiegt sich an den Sockel: ein Stück Kegelmantel über vier Sockelflächen, die Ecken
    // auf den Sockelecken, damit es überall gleich weit (≈ 2 cm) vor dem Stein sitzt. Mitte bei
    // -π/5 ≈ -0.6, also unter Elsas Blick zur Straße. Die Textur läuft mit dem Winkel, von außen
    // gelesen also von links nach rechts; die runden Ecken der Textur werden ausgestanzt. Ein
    // Polygon-Offset hält es auch aus der Ferne flimmerfrei vor dem Stein.
    const facet = (Math.PI * 2) / PED_SEG;
    const pedR = (y) => 2.1 - (0.3 * y) / 1.2; // Eckradius des Sockels in Höhe y
    const signH = 0.76; // 4 Flächen ≈ 2.43 m breit, also 3.2 : 1 wie die Textur
    const signY = 0.7;
    const gap = 0.021; // an den Ecken gemessen, senkrecht zur Fläche ≈ 2 cm
    const signGeo = new THREE.CylinderGeometry(pedR(signY + signH / 2) + gap, pedR(signY - signH / 2) + gap, signH, 4, 1, true, -4 * facet, 4 * facet);
    const sign = new THREE.Mesh(signGeo, W.std({ map: tex, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
    sign.position.y = signY;
    g.add(ped, elsa, sign);
    g.userData.animate = (t) => animateElsa(elsa, t);
    g.userData.schild = sign.material;
    return g;
  }

  /** „Elsa grüßt!“ am Sockel in der Sprache lang, je Sprache einmal gemalt. */
  elsaSchild(lang) {
    const male = () => this.canvasTex(lang === 'de' ? 'elsaSign' : 'elsaSign:' + lang, 512, 160, (ctx, w, h) => {
      ctx.fillStyle = '#1d3f9a';
      roundRect(ctx, 0, 0, w, h, 20);
      ctx.fill();
      ctx.fillStyle = '#f2c230';
      ctx.font = 'bold 66px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(inSprache(lang, () => wort('👑 Elsa grüßt!')), w / 2, h / 2 + 3, w - 36);
    });
    return lang === 'de' ? male() : ohneWurf(male);
  }

  /** Blitzer auslösen (weißer Blitz an der Säule). */
  flashBlitzer(on) {
    const pool = this.pools.get('blitzer') || [];
    for (const b of pool) {
      if (b.userData.active) b.userData.flash.material.emissiveIntensity = on ? 30 : 0;
    }
  }
}


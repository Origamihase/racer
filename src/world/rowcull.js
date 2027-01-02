// Bäume, Büsche und Häuser am Rand sind wenige große InstancedMesh (scenery.js, xxl/forest.js): je Art ein
// Zeichenaufruf für alles von 300 m hinter dem Wagen bis zum Horizont. three.js kann so ein Netz nur ganz zeichnen
// oder gar nicht, also lief es bisher in jedem Durchgang ganz durch die Grafikkarte: auch im Rückspiegel, der nur
// sieht, was hinter dem Wagen steht, in der Schattenkarte, die 220 m lang ist, und im Seitenfenster der Facecam.
// Gemessen auf der Autobahn (Adreno X1-85): knapp 5000 Instanzen, davon sieht der Rückspiegel 556, die Schattenkarte
// 521, das Seitenfenster 413; alle übrigen kosteten dort nur Rechenzeit für ihre Eckpunkte.
//
// Deshalb liegen die Instanzen in Reihen entlang der Straße (ROW Meter lang), aufsteigend von hinten nach vorn. Vor
// jedem Durchgang sucht RowCull die erste und die letzte Reihe, die diese Kamera überhaupt sehen kann, und gezeichnet
// werden nur die Instanzen dazwischen.
//
// Dass ein Durchgang weniger zeichnet, ändert am Bild nichts, solange nie eine Reihe fehlt, von der etwas zu sehen
// wäre. Dafür hat jede Reihe vier Quader um ihre Instanzen: links und rechts der Straße je einen für das Nahe (bis
// FAR Meter) und einen für das Ferne, damit ein Dorf am Horizont nicht die Hülle der Bäume am Straßenrand aufbläht.
// Geprüft wird eine Kugel um das, was beim Biegen der Welt aus dem Quader wird (curveBound in curve.js, mit
// Herleitung): eher zu groß als zu klein, im Zweifel wird gezeichnet.
//
// Formen der Ferne (Stylized 3D, Ausbaustufe B1). Bäume und Büsche tragen drei Formen in einer Geometrie
// (geometry.userData.formen, gebaut in kit/nature.js): nah, mittel, fern. Welche eine Reihe zeigt, hängt an ihrem
// Abstand zum Auge des Durchgangs (FORMEN): Die Reihen eines Durchgangs zerfallen so in höchstens sieben Stücke
// hintereinander (fern, mittel, nah, ganz nah, nah, mittel, fern), jedes ein eigener Zeichenaufruf mit dem Indexbereich
// seiner Form. „Ganz nah“ haben nur Bäume mit runden Laubbüscheln (geometry.userData.fein, 24.12.2026): Seit Alleen
// direkt an der Straße stehen, sah man dort im Umriss die Ecken der Nahform. Die feine gibt es allein im Hauptbild.
// Die Formen sind auf gleiche Fläche, Helligkeit und Farbe eingestellt (tools/formen-test.mjs); an den Schwellen ist
// ein Baum so klein, dass der Wechsel nicht auffällt. Das gilt für eine Pflanze in der Größe ihrer Geometrie. In der
// Welt stehen sie gestreckt, im Mittel 1,4-mal und bis 2,1-mal so groß, und eine doppelt so große Pflanze ist an
// derselben Schwelle doppelt so groß im Bild: Eine Reihe wechselt deshalb um den Maßstab ihrer größten Pflanze später
// (siehe FORMEN). Die Schattenkarte der Sonne ist davon ausgenommen: Sie zeichnet ihre Reihen wie vor Paket B1 (siehe
// FORMEN, „schatten“).
//
// Gezeichnet wird so: three.js zeichnet von einem InstancedMesh immer die Instanzen 0 … count − 1 mit der ganzen
// Geometrie. Das Netz selbst zeichnet deshalb im Durchgang nichts (count = 0); nach seinem Aufruf zeichnet sein Haken
// die Stücke über renderer.renderBufferDirect, jedes mit einem Stellvertreter des Netzes: demselben Objekt mit
// eigener Nummer, eigener Zahl von Instanzen und einer eigenen Sicht auf die Puffer der Lagen und Farben, die um die
// weggelassenen Instanzen später beginnt (derselbe Puffer auf der Grafikkarte, nur ein anderer Anfang beim Binden).
// Die eigene Nummer braucht es, weil three.js die Bindung der Puffer je InstancedMesh merkt (WebGLBindingStates):
// Jedes Stück jedes Durchgangs behält so seine Bindung und bindet nur neu, wenn sein Anfang wandert (alle 50 m).
//
// Anders als vor den Reihen ist die Reihenfolge, in der gezeichnet wird: die Instanzen eines Netzes nach Reihen statt
// nach Plätzen oder Plänen, und damit auch Netze desselben Materials untereinander (three.js ordnet sie nach dem
// Mittelpunkt ihrer Hüllkugel, und die setzt es in der Reihenfolge der Instanzen zusammen). Sehen kann man das nur,
// wo zwei Pflanzen ineinander stehen und ein Bildpunkt beider genau gleich tief liegt: Dort gewinnt, wer später
// gezeichnet wird, also vielleicht die andere als früher. Welche gewinnt, war auch vorher Zufall der Reihenfolge.
import * as THREE from 'three';
import { curveAt, curveBound, curveOffset, curveStamp } from '../curve.js';
import { ohneWurf } from '../util.js';
import { nurMitReihen } from './blickfeld.js';

/** Länge einer Reihe in Metern entlang der Straße. */
export const ROW = 50;
// Quader je Reihe: fern links, nah links, nah rechts, fern rechts (nach dem Mittelpunkt der Instanz)
const BANDS = 4;
const FAR = 100;

/**
 * Formen der Ferne: [Mittelform ab, Fernform ab, feinste Form bis] in Metern vom Auge, je Art von Durchgang
 * (camera.userData.rowLod; ohne Angabe „bild“). Ohne dritte Zahl zeigt der Durchgang nie die feinste. Gemessen wird
 * waagrecht bis zum nächsten Punkt des Streifens, in dem die Instanzen einer Reihe stehen, auf der gebogenen Bahn; Auge
 * ist die Kamera des Durchgangs oder die in camera.userData.rowEye (die Schattenkarten stehen hoch über der Welt, für
 * sie zählt der Abstand zur Kamera des Bilds). Holt das Auge die Ferne heran (schmaler als 58° Blickwinkel: Fotos,
 * BrunnenTV), wachsen die Schwellen im selben Maß.
 * Die Zahlen gelten für Pflanzen in der Größe ihrer Geometrie (Maßstab 1) und kleinere. Für eine Reihe mit größeren
 * wachsen beide Schwellen um den Maßstab ihrer größten Pflanze (RowCull.add: size): So ist keine Pflanze beim Wechsel
 * größer im Bild als eine in Normgröße an der Schwelle – ein doppelt so großer Baum wechselt im Hauptbild bei 240 und
 * 600 m. Gemessen auf der Rundfahrt der Welt-Probe (die Reihen tragen dort fast alle eine Pflanze vom Maßstab 1,4 bis
 * 2,1): Das kostet im Mittel 5 % der Dreiecke eines Bilds mit Cockpit (1,10 auf 1,16 Mio.).
 * - bild: Hauptbild, Fotos (Entscheidung E2 vom 10.12.2026).
 * - schatten: Schattenkarte der Sonne. null: keine Formen der Ferne, und hinten fehlt nichts – sie zeichnet ihre
 *   Reihen wie vor Paket B1, alle in der Nahform, von der ersten Instanz bis zur letzten Reihe, die sie sehen kann
 *   (auch die hinter ihrem Kasten). Gebaut war sie in B1 mit Formen ab 40 und 120 m und ohne die Reihen dahinter. Auf
 *   dem Laptop, an dem die Bildzeit gemessen wird (Adreno X1-85 unter Direct3D 11), kostet die Karte je nach Inhalt
 *   eine von zwei Zeiten, und mit weniger Inhalt fiel sie an einer Stelle in die längere. Gemessen am 10.12.2026 auf
 *   der Autobahn an der Kinzigbrücke, 1,4 km nach dem Start in Erlensee: 115.841 statt 164.288 Dreiecke in der Karte,
 *   das Bild mit Cockpit aber 0,2 bis 1,5 ms langsamer als vor B1; mit der Karte wie vor B1 0,65 bis 0,95 ms
 *   schneller. Jede Hälfte für sich (nur die Formen, nur das Weglassen) blieb dort langsam. Wonach der Treiber
 *   entscheidet, ist nicht geklärt (fünf winzige Zeichenaufrufe weniger machten dieselbe Karte wieder schnell): Sie
 *   bleibt deshalb genau, wie sie vor B1 war.
 * - spiegel: Rückspiegel und Rückfahrkamera, kleine Bilder (der Spiegel zeigt 60 m so groß wie das Hauptbild 290 m).
 * - seite: das Seitenfenster der Facecam, 125 Zeilen hoch (30 m dort wie 180 m im Hauptbild).
 * - weit: die weite Schattenkarte, 25 × 40 cm je Punkt und gröber: überall die Fernform.
 */
export const FORMEN = {
  bild: [120, 300, 40],
  schatten: null,
  spiegel: [60, 160],
  seite: [30, 80],
  weit: [0, 0],
};
const KLASSEN = Object.keys(FORMEN);
/**
 * Kleine Stücke zusammenlegen: Spart die gröbere Form eines Stücks weniger als so viele Dreiecke, wird es mit der
 * feineren Form seines Nachbarn gezeichnet, in dessen Zeichenaufruf. Jede Form für sich hieße sonst oft ein Aufruf
 * für eine Handvoll Büsche. Gemessen auf der Rundfahrt der Welt-Probe, in den Durchgängen mit Formen der Ferne (alle
 * außer der Schattenkarte der Sonne): im Mittel 3,3 Aufrufe je Bild mit Cockpit weniger für 8.600 Dreiecke mehr (von
 * 281.000 der Pflanzen dort). Bis zu diesem Wert kostet ein gesparter Aufruf unter 6.000 Dreiecke, darüber 7.000 bis
 * 13.000 (gerechnet bis 15.000).
 */
export const STUECK = 6000;
// Stücke eines Durchgangs in der Reihenfolge der Instanzen: fern hinten, mittel hinten, nah hinten, ganz nah, nah vorn,
// mittel vorn, fern vorn. Ihre Formen: 0 ganz nah, 1 nah, 2 mittel, 3 fern
const ROLES = 7;
const FORM_OF = [3, 2, 1, 0, 1, 2, 3];
const TAN29 = Math.tan((29 * Math.PI) / 180);
// (Zwischenspeicher für die Stücke eines Netzes: Grenzen, dann je Stück Form, Platz des Stellvertreters, Anfang, Ende)
const _cut = new Int32Array(ROLES + 1);
const _form = new Int8Array(ROLES);
const _slot = new Int8Array(ROLES);
const _from = new Int32Array(ROLES);
const _to = new Int32Array(ROLES);
// (die Bereiche der Geometrie zu diesen vier Formen)
const _F = [null, null, null, null];

// Zähler für Prüfstände und Messungen (?debug: __MA.rows): gezeichnete und vorhandene Instanzen seit dem letzten
// reset, davon je Form (nah, mittel, fern; fein: so viele der nahen in ihrer feinsten), Zeichenaufrufe der Stücke,
// gerechnete Hüllen
export const rowStats = { drawn: 0, total: 0, bounds: 0, calls: 0, forms: [0, 0, 0], fein: 0 };
// Für Prüfbilder und Messungen: aus zeichnet jeder Durchgang alle Instanzen. Ihre Reihenfolge bleibt die der Reihen,
// der Vergleich an/aus zeigt also genau das, worauf es ankommt: ob irgendwo eine Reihe fehlt
let enabled = true;
export function setRowCull(on) {
  enabled = !!on;
}
// dasselbe für das Weglassen von hinten: aus zeichnet jeder Durchgang ab der ersten Instanz
let fromBack = true;
export function setRowFirst(on) {
  fromBack = !!on;
}

const BOX = 6; // minx, miny, minz, maxx, maxy, maxz
const STRIP = 10; // vier Ecken (x, z) des Streifens in der gebogenen Welt, dann wie weit er links und rechts darüber hinausragt
const OPEN = 0; // Kugel dieses Stands noch nicht gerechnet
const BALL = 1; // Kugel gilt
const EMPTY = 2; // nichts in diesem Quader
const LAID = 3; // Kugel und Streifen gelten

/** Nummer des Quaders, in den eine Instanz der Reihe row mit Mittelpunkt x (im Raum des Netzes) gehört. */
export const rowBox = (row, x) => row * BANDS + (x < 0 ? (x < -FAR ? 0 : 1) : x < FAR ? 2 : 3);

const _frustum = new THREE.Frustum();
const _proj = new THREE.Matrix4();
const _sphere = new THREE.Sphere();
const _fr = { x: 0, z: 0, th: 0, y: 0, k: 0, dk: 0, xr: 0, g: 0 };
// Stellen längs eines Streifens (in halben Längen um seine Mitte): hinten, vorn, dann dazwischen (siehe lay)
const LAY = [-1, 1, -0.5, 0, 0.5];

/**
 * Wie weit der Punkt m einer Längskante über ihre Sehne p–q aus dem Viereck hinausragt (0: Er liegt auf der Seite
 * der gegenüberliegenden Ecke r, also im Viereck).
 */
function bulge(px, pz, qx, qz, mx, mz, rx, rz) {
  const ux = qx - px;
  const uz = qz - pz;
  const l = Math.sqrt(ux * ux + uz * uz);
  if (!(l > 0)) return Math.sqrt((mx - px) * (mx - px) + (mz - pz) * (mz - pz));
  const m = (ux * (mz - pz) - uz * (mx - px)) / l;
  return m * (ux * (rz - pz) - uz * (rx - px)) > 0 ? 0 : Math.abs(m);
}

/** Quadrat des Abstands von (x, z) zur Strecke a–b. */
function seg2(x, z, ax, az, bx, bz) {
  const ux = bx - ax;
  const uz = bz - az;
  const l = ux * ux + uz * uz;
  let t = l > 0 ? ((x - ax) * ux + (z - az) * uz) / l : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const dx = ax + t * ux - x;
  const dz = az + t * uz - z;
  return dx * dx + dz * dz;
}

export class RowCull {
  /** formen: eigene Schwellen je Art von Durchgang (wie FORMEN), für Pflanzen, die keine Bäume sind (xxl/saum.js). */
  constructor(formen = FORMEN) {
    this.formen = formen;
    this.n = 0;
    this.box = new Float32Array(0); // je Reihe BANDS Quader im Raum des Netzes
    this.ball = new Float32Array(0); // … und seine gebogene Hüllkugel (x, y, z, r) für den Stand stamp/mat
    this.strip = new Float32Array(0); // … und sein Streifen in der gebogenen Welt (für die Formen der Ferne, siehe lay)
    this.state = new Uint8Array(0);
    // je Reihe: um so viel später wechselt sie die Form – der Maßstab ihrer größten Pflanze, mindestens 1 (siehe FORMEN)
    this.size = new Float32Array(0);
    // je Quader: so weit reicht der größte steife Körper darin waagrecht um seinen Fuß (curve.js curveBound), 0: keiner
    this.steif = new Float32Array(0);
    this.stamp = -1;
    this.mat = new Float64Array(16);
    this.passes = new WeakMap(); // Kamera → Stand ihres letzten Durchgangs (siehe plan)
    this.over = 0; // nach dist2: so weit ragt der wahre Streifen auf der Seite des Punkts über das Viereck hinaus
  }

  /** Neu beginnen mit n leeren Reihen. */
  reset(n) {
    if (this.state.length < n * BANDS) {
      let cap = 64;
      while (cap < n * BANDS) cap *= 2;
      this.box = new Float32Array(cap * BOX);
      this.ball = new Float32Array(cap * 4);
      this.strip = new Float32Array(cap * STRIP);
      this.state = new Uint8Array(cap);
      this.size = new Float32Array(cap / BANDS);
      this.steif = new Float32Array(cap);
    }
    this.n = n;
    this.state.fill(EMPTY, 0, n * BANDS);
    this.size.fill(1, 0, n);
    this.steif.fill(0, 0, n * BANDS);
    this.stamp = -1;
    this.passes = new WeakMap();
  }

  /**
   * Eine Instanz in Reihe row: Kugel (x, y, z, r) im Raum des Netzes, in der sie ganz liegt. size: für eine Pflanze
   * mit Formen der Ferne ihr Maßstab gegenüber der Geometrie (das größte ihrer drei Maße); ihre Reihe wechselt die
   * Form um so viel später (siehe FORMEN). Für alles andere 0. steif: So weit reicht sie waagrecht um ihren Fuß, wenn sie
   * sich nicht mit der Straße biegt (Häuser und Kirchen der Dörfer, curve.js CURVE_STEIF); ihr Fuß liegt in der Kugel.
   */
  add(row, x, y, z, r, size = 0, steif = 0) {
    if (size > this.size[row]) this.size[row] = size;
    const i = rowBox(row, x);
    if (steif > this.steif[i]) this.steif[i] = steif;
    const o = i * BOX;
    const B = this.box;
    if (this.state[i] === EMPTY) {
      this.state[i] = OPEN;
      B[o] = x - r;
      B[o + 1] = y - r;
      B[o + 2] = z - r;
      B[o + 3] = x + r;
      B[o + 4] = y + r;
      B[o + 5] = z + r;
      return;
    }
    if (x - r < B[o]) B[o] = x - r;
    if (y - r < B[o + 1]) B[o + 1] = y - r;
    if (z - r < B[o + 2]) B[o + 2] = z - r;
    if (x + r > B[o + 3]) B[o + 3] = x + r;
    if (y + r > B[o + 4]) B[o + 4] = y + r;
    if (z + r > B[o + 5]) B[o + 5] = z + r;
  }

  /**
   * Alle Quader um dz längs z verschieben: Der Raum des Netzes ist nachgerückt (scenery.js reanchor; Audit 8, Befund
   * TW1, 16.12.2026). 1 mm nach außen, damit float32 keinen Quader kleiner rundet (bei den Längen dort höchstens 0,25 mm).
   */
  shiftZ(dz) {
    const B = this.box;
    for (let i = 0, n = this.n * BANDS; i < n; i++) {
      if (this.state[i] === EMPTY) continue;
      B[i * BOX + 2] += dz - 0.001;
      B[i * BOX + 5] += dz + 0.001;
      this.state[i] = OPEN;
    }
    this.stamp = -1;
  }

  /** Reihe row wieder leer. */
  clearRow(row) {
    this.state.fill(EMPTY, row * BANDS, (row + 1) * BANDS);
    this.steif.fill(0, row * BANDS, (row + 1) * BANDS);
    this.size[row] = 1;
  }

  /** Reihe row bekommt die Quader der Reihe fromRow von from, und ihre größte Pflanze. */
  take(row, from, fromRow) {
    if (from.size[fromRow] > this.size[row]) this.size[row] = from.size[fromRow];
    for (let band = 0; band < BANDS; band++) {
      const i = row * BANDS + band;
      const j = fromRow * BANDS + band;
      if (from.state[j] === EMPTY) continue;
      this.state[i] = OPEN;
      this.steif[i] = from.steif[j];
      for (let k = 0; k < BOX; k++) this.box[i * BOX + k] = from.box[j * BOX + k];
    }
  }

  /**
   * Was diese Kamera in diesem Durchgang zeichnet. object: das Netz (seine Weltmatrix trägt Lage und Scherung des
   * Rahmens). Je Durchgang (renderer.render oder Schattenkarte) einmal gerechnet, für alle Netze dieser Buchführung.
   * - first … last: erste und letzte Reihe, von der die Kamera etwas sehen kann (last < first: keine),
   * - n0 … n1: die Reihen in der Nahform (leer: n0 > n1),
   * - f0 … f1: davon die ganz nahen, die ihre feinste Form zeigen, wenn sie eine haben (n0 ≤ f0, f1 ≤ n1; leer: f0 > f1),
   * - m0 … m1: darum die Reihen bis zur Mittelform (m0 ≤ n0, n1 ≤ m1; leer: m0 > m1), alle übrigen in der Fernform.
   * Die Bereiche sind Hüllen: Zwischen zwei nahen Reihen bleibt auch eine fernere nah. Feiner als nötig ist erlaubt,
   * gröber nicht: Keine Reihe, deren Streifen näher am Auge liegt als ihre Schwelle (FORMEN, mal dem Maßstab ihrer
   * größten Pflanze), zeigt die gröbere Form.
   * Gesucht werden die Hüllen über alle Reihen, auch über die, die diese Kamera nicht sieht: Welche Form eine Reihe
   * zeigt, hängt so nur am Ort des Auges und nicht an seinem Blick. Sonst fiele eine Hülle zusammen, sobald die Reihe
   * an ihrem Ende aus dem Bild wandert, und baute sich mit der nächsten wieder auf – in einer Schleife der Autobahn,
   * wo die Bahn dem Auge von vorn wieder näher kommt, wechselten zehn ferne Reihen so mehrmals in einer Sekunde
   * zwischen Mittel- und Fernform (gemessen am 10.12.2026 an Halt 18 der Rundfahrt).
   * Ein Durchgang ohne Schwellen (FORMEN: null, die Schattenkarte der Sonne) zeichnet wie vor Paket B1: first ist 0,
   * alle Reihen bis last zeigen die Nahform.
   */
  plan(renderer, camera, object) {
    const frame = renderer.info.render.frame;
    let pass = this.passes.get(camera);
    if (!pass) this.passes.set(camera, (pass = { frame: -1, first: 0, last: -1, f0: 0, f1: -1, n0: 0, n1: -1, m0: 0, m1: -1, klass: 0 }));
    if (pass.frame === frame) return pass;
    pass.frame = frame;
    // Die Kugeln gelten, solange die Bahn (curveStamp) und die Lage des Netzes dieselben sind: in allen Durchgängen
    // eines Bilds
    const e = object.matrixWorld.elements;
    const M = this.mat;
    let same = this.stamp === curveStamp();
    for (let k = 0; same && k < 16; k++) same = M[k] === e[k];
    if (!same) {
      this.stamp = curveStamp();
      for (let k = 0; k < 16; k++) M[k] = e[k];
      const S = this.state;
      for (let i = 0, n = this.n * BANDS; i < n; i++) if (S[i] !== EMPTY) S[i] = OPEN;
    }
    const klass = KLASSEN.indexOf(camera.userData.rowLod);
    pass.klass = klass < 0 ? 0 : klass;
    // Schwellen dieser Art von Durchgang; null: Er zeichnet seine Reihen wie vor Paket B1 (FORMEN, „schatten“)
    const T = this.formen[KLASSEN[pass.klass]];
    let first = 0;
    let last = this.n - 1;
    if (enabled) {
      _frustum.setFromProjectionMatrix(_proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      while (last >= 0 && !this.rowSeen(last)) last--;
      // auch hinten fehlen die Reihen, die die Kamera nicht sehen kann (außer in einem Durchgang ohne Schwellen)
      if (fromBack && T !== null) while (first <= last && !this.rowSeen(first)) first++;
    }
    pass.first = first;
    pass.last = last;
    // ohne Formen der Ferne: alles nah, nichts ganz nah
    let n0 = first;
    let n1 = last;
    let m0 = first;
    let m1 = last;
    let f0 = first;
    let f1 = first - 1;
    if (T !== null && last >= first) {
      const eye = camera.userData.rowEye || camera;
      // (die Kamera des Durchgangs steht, wo ihre Weltmatrix sagt; ein fremdes Auge ohne Eltern dort, wo es das Spiel
      // für dieses Bild hingestellt hat, auch wenn three.js seine Matrix erst mit dem eigenen Durchgang nachzieht)
      const own = eye === camera || eye.parent !== null;
      const x = own ? eye.matrixWorld.elements[12] : eye.position.x;
      const z = own ? eye.matrixWorld.elements[14] : eye.position.z;
      const zoom = Math.max(1, eye.projectionMatrix.elements[5] * TAN29);
      const d1 = T[0] * zoom;
      const d2 = T[1] * zoom;
      // (jede Reihe mit ihren Schwellen: mal dem Maßstab ihrer größten Pflanze)
      const Z = this.size;
      // die Hüllen über alle Reihen: ma … mb bis zur Mittelform, darin na … nb in der Nahform
      const end = this.n - 1;
      let ma = 0;
      while (ma <= end && !this.within(ma, x, z, d2 * Z[ma])) ma++;
      let mb = end;
      if (ma <= end) while (!this.within(mb, x, z, d2 * Z[mb])) mb--;
      let na = ma;
      while (na <= mb && !this.within(na, x, z, d1 * Z[na])) na++;
      let nb = mb;
      if (na <= mb) while (!this.within(nb, x, z, d1 * Z[nb])) nb--;
      // … und davon, was diese Kamera sieht
      m0 = Math.max(ma, first);
      m1 = Math.min(mb, last);
      if (m0 > m1) {
        // nichts davon: alles fern
        m0 = n0 = last + 1;
        m1 = n1 = last;
      } else {
        n0 = Math.max(na, m0);
        n1 = Math.min(nb, m1);
        if (n0 > n1) {
          // nichts Nahes: alles von m0 bis m1 mittel
          n0 = m0;
          n1 = m0 - 1;
        }
      }
      f0 = n0;
      f1 = n0 - 1;
      if (T[2] && n0 <= n1) {
        const d0 = T[2] * zoom;
        let fa = na;
        while (fa <= nb && !this.within(fa, x, z, d0 * Z[fa])) fa++;
        let fb = nb;
        if (fa <= nb) while (!this.within(fb, x, z, d0 * Z[fb])) fb--;
        if (Math.max(fa, n0) <= Math.min(fb, n1)) {
          f0 = Math.max(fa, n0);
          f1 = Math.min(fb, n1);
        }
      }
    }
    pass.f0 = f0;
    pass.f1 = f1;
    pass.n0 = n0;
    pass.n1 = n1;
    pass.m0 = m0;
    pass.m1 = m1;
    return pass;
  }

  /** Letzte Reihe, von der diese Kamera in diesem Durchgang etwas sehen kann (−1: keine); siehe plan. */
  last(renderer, camera, object) {
    return this.plan(renderer, camera, object).last;
  }

  /** Erste Reihe, die diese Kamera in ihrem letzten Durchgang sehen konnte. */
  first(camera) {
    const pass = this.passes.get(camera);
    return pass ? pass.first : 0;
  }

  rowSeen(row) {
    for (let i = row * BANDS, end = i + BANDS; i < end; i++) if (this.seen(i)) return true;
    return false;
  }

  seen(i) {
    const st = this.state[i];
    if (st === EMPTY) return false;
    if (st === OPEN) this.bend(i);
    const A = this.ball;
    const o = i * 4;
    _sphere.center.set(A[o], A[o + 1], A[o + 2]);
    _sphere.radius = A[o + 3];
    return _frustum.intersectsSphere(_sphere);
  }

  /**
   * Steht etwas aus Reihe row waagrecht näher als d Meter an (x, z)? Im Stand des letzten plan(). Im Zweifel ja: Wo
   * die Längskante eines Streifens als Bogen über die Sehne seines Vierecks hinausragt, zählt der Bogen.
   */
  within(row, x, z, d) {
    if (!(d > 0)) return false;
    const A = this.ball;
    for (let i = row * BANDS, end = i + BANDS; i < end; i++) {
      const st = this.state[i];
      if (st === EMPTY) continue;
      if (st === OPEN) this.bend(i);
      // erst die Hüllkugel (billig): Was sie nicht erreicht, ist sicher weiter weg. Den Streifen brauchen so nur die
      // Quader in der Nähe der Schwellen, nicht die vielen am Horizont
      const dx = A[i * 4] - x;
      const dz = A[i * 4 + 2] - z;
      const reach = d + A[i * 4 + 3];
      if (dx * dx + dz * dz >= reach * reach) continue;
      const q = this.dist2(i, x, z);
      const e = d + this.over;
      if (q < e * e) return true;
    }
    return false;
  }

  /**
   * Quadrat des waagrechten Abstands von (x, z) zum Streifen des Quaders i: zu dem Viereck, das beim Biegen aus den
   * Ecken seines Grundrisses wird (0: der Punkt steht darin; leer: unendlich). Die Längskanten des wahren Streifens
   * sind Bögen. Danach steht in this.over, wie weit der Bogen auf der Seite des Punkts über das Viereck hinausragt:
   * So viel näher kann der wahre Streifen sein (auf der anderen Seite liegt er weiter weg als das Viereck);
   * unendlich an einer Kante, an der die Welt gestaucht wird (siehe lay).
   */
  dist2(i, x, z) {
    const st = this.state[i];
    this.over = 0;
    if (st !== LAID) {
      if (st === EMPTY) return Infinity;
      if (st === OPEN) this.bend(i);
      this.lay(i);
    }
    const S = this.strip;
    const o = i * STRIP;
    const ax = S[o];
    const az = S[o + 1];
    const bx = S[o + 2];
    const bz = S[o + 3];
    const cx = S[o + 4];
    const cz = S[o + 5];
    const ex = S[o + 6];
    const ez = S[o + 7];
    const s1 = (bx - ax) * (z - az) - (bz - az) * (x - ax);
    const s2 = (cx - bx) * (z - bz) - (cz - bz) * (x - bx);
    const s3 = (ex - cx) * (z - cz) - (ez - cz) * (x - cx);
    const s4 = (ax - ex) * (z - ez) - (az - ez) * (x - ex);
    // (alle vier 0: ein Streifen ohne Fläche und der Punkt auf seiner Linie; dann zählt der Abstand zur Strecke)
    if ((s1 !== 0 || s2 !== 0 || s3 !== 0 || s4 !== 0) && ((s1 >= 0 && s2 >= 0 && s3 >= 0 && s4 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0 && s4 <= 0))) return 0;
    // Umlaufsinn des Vierecks: Der Punkt steht links außen, wenn er jenseits der linken Kante e–a liegt (s4 gegen den
    // Umlaufsinn), rechts außen jenseits der rechten b–c (s2); ohne Fläche gilt der größere Überstand
    const turn = (bx - ax) * (ez - az) - (bz - az) * (ex - ax) + (ex - cx) * (bz - cz) - (ez - cz) * (bx - cx);
    if (turn === 0) this.over = Math.max(S[o + 8], S[o + 9]);
    else if (s4 * turn < 0) this.over = S[o + 8];
    else if (s2 * turn < 0) this.over = S[o + 9];
    return Math.min(seg2(x, z, ax, az, bx, bz), seg2(x, z, bx, bz, cx, cz), seg2(x, z, cx, cz, ex, ez), seg2(x, z, ex, ez, ax, az));
  }

  /** Für Prüfstände: gebogene Hüllkugel des Quaders i im Stand des letzten plan() als [x, y, z, r]; null: leer. */
  hull(i) {
    if (this.state[i] === EMPTY) return null;
    if (this.state[i] === OPEN) this.bend(i);
    return this.ball.subarray(i * 4, i * 4 + 4);
  }

  /** Quader i mit der Matrix des Netzes in die Simulation, dann die Hüllkugel dessen, was beim Biegen aus ihm wird. */
  bend(i) {
    const B = this.box;
    const o = i * BOX;
    const M = this.mat;
    const cx = (B[o] + B[o + 3]) / 2;
    const cy = (B[o + 1] + B[o + 4]) / 2;
    const cz = (B[o + 2] + B[o + 5]) / 2;
    const hx = (B[o + 3] - B[o]) / 2;
    const hy = (B[o + 4] - B[o + 1]) / 2;
    const hz = (B[o + 5] - B[o + 2]) / 2;
    // Die Matrix ist affin (Verschiebung, im Knotenpunkt eine Scherung): Der Quader wird ein Spat. Der Quader längs
    // der Achsen, der ihn einschließt, hat die halben Kanten |M| · h.
    const ex = Math.abs(M[0]) * hx + Math.abs(M[4]) * hy + Math.abs(M[8]) * hz;
    const ey = Math.abs(M[1]) * hx + Math.abs(M[5]) * hy + Math.abs(M[9]) * hz;
    const ez = Math.abs(M[2]) * hx + Math.abs(M[6]) * hy + Math.abs(M[10]) * hz;
    _sphere.center.set(M[0] * cx + M[4] * cy + M[8] * cz + M[12], M[1] * cx + M[5] * cy + M[9] * cz + M[13], M[2] * cx + M[6] * cy + M[10] * cz + M[14]);
    rowStats.bounds++;
    // (ein gescherter Rahmen zieht auch einen steifen Körper in die Länge: höchstens um die Wurzel aus größter Spalten- mal
    // größter Zeilensumme seiner waagrechten Achsen)
    const steif = this.steif[i] && this.steif[i] * Math.sqrt(Math.max(Math.abs(M[0]) + Math.abs(M[2]), Math.abs(M[8]) + Math.abs(M[10])) * Math.max(Math.abs(M[0]) + Math.abs(M[8]), Math.abs(M[2]) + Math.abs(M[10])));
    curveBound(_sphere, ex, ey, ez, steif);
    this.state[i] = BALL;
    const A = this.ball;
    A[i * 4] = _sphere.center.x;
    A[i * 4 + 1] = _sphere.center.y;
    A[i * 4 + 2] = _sphere.center.z;
    A[i * 4 + 3] = _sphere.radius;
  }

  /**
   * Streifen des Quaders i (nach bend): sein Grundriss in der gebogenen Welt als Viereck aus den vier gebogenen Ecken,
   * dazu wie weit die Längskanten, in Wahrheit Bögen, links und rechts über die Sehnen des Vierecks hinausragen
   * (gemessen an drei Stellen dazwischen; beim Kreisbogen sitzt der Stich in der Mitte). Tief innen in einer Kurve, wo
   * die Welt gestaucht wird (curveOffset), ist eine Kante kein Bogen mehr: Für sie gilt der Überstand als unendlich,
   * von ihrer Seite aus zählt allein die Hüllkugel (im Zweifel fein). Gebraucht nur nah an einer Schwelle (siehe
   * within).
   */
  lay(i) {
    const B = this.box;
    const o = i * BOX;
    const M = this.mat;
    const cx = (B[o] + B[o + 3]) / 2;
    const cy = (B[o + 1] + B[o + 4]) / 2;
    const cz = (B[o + 2] + B[o + 5]) / 2;
    const hx = (B[o + 3] - B[o]) / 2;
    const hy = (B[o + 4] - B[o + 1]) / 2;
    const hz = (B[o + 5] - B[o + 2]) / 2;
    const ex = Math.abs(M[0]) * hx + Math.abs(M[4]) * hy + Math.abs(M[8]) * hz;
    const ez = Math.abs(M[2]) * hx + Math.abs(M[6]) * hy + Math.abs(M[10]) * hz;
    const px = M[0] * cx + M[4] * cy + M[8] * cz + M[12];
    const d = -(M[2] * cx + M[6] * cy + M[10] * cz + M[14]);
    // die Querlagen px − ex … px + ex, gebogen wie curvePoint: erst hinten und vorn (die Ecken, im Umlauf hinten
    // links, hinten rechts, vorn rechts, vorn links), dann die Stellen dazwischen
    const x0 = px - ex;
    const x1 = px + ex;
    const S = this.strip;
    const s = i * STRIP;
    let left = 0;
    let right = 0;
    for (let at = 0; at < LAY.length; at++) {
      const c = curveAt(d + LAY[at] * ez, _fr);
      const cos = Math.cos(c.th);
      const sin = Math.sin(c.th);
      const f0 = curveOffset(x0, c.k, c.xr);
      const f1 = curveOffset(x1, c.k, c.xr);
      if (f0 !== x0) left = Infinity;
      if (f1 !== x1) right = Infinity;
      const lx = c.x + f0 * cos;
      const lz = c.z - f0 * sin;
      const rx = c.x + f1 * cos;
      const rz = c.z - f1 * sin;
      if (at === 0) {
        S[s] = lx;
        S[s + 1] = lz;
        S[s + 2] = rx;
        S[s + 3] = rz;
      } else if (at === 1) {
        S[s + 4] = rx;
        S[s + 5] = rz;
        S[s + 6] = lx;
        S[s + 7] = lz;
      } else {
        left = Math.max(left, bulge(S[s + 6], S[s + 7], S[s], S[s + 1], lx, lz, S[s + 2], S[s + 3]));
        right = Math.max(right, bulge(S[s + 2], S[s + 3], S[s + 4], S[s + 5], rx, rz, S[s], S[s + 1]));
      }
    }
    S[s + 8] = left;
    S[s + 9] = right;
    this.state[i] = LAID;
  }
}

// Lagen und Farben der Instanzen liegen je in einem InstancedInterleavedBuffer: So kann ein Stück eine zweite Sicht
// auf denselben Speicher bekommen, die um die weggelassenen Instanzen später beginnt. Für alle, die das Netz füllen,
// verhalten sich instanceMatrix und instanceColor wie zuvor (array, count, needsUpdate, setUsage, addUpdateRange,
// clearUpdateRanges, setMatrixAt, setColorAt).
class RowAttr extends THREE.InterleavedBufferAttribute {
  setUsage(usage) {
    this.data.setUsage(usage);
    return this;
  }
  get usage() {
    return this.data.usage;
  }
  addUpdateRange(start, count) {
    this.data.addUpdateRange(start, count);
  }
  clearUpdateRanges() {
    this.data.clearUpdateRanges();
  }
  get updateRanges() {
    return this.data.updateRanges;
  }
  // InstancedMesh.dispose ruft seit three.js 0.187 instanceMatrix.dispose() und instanceColor.dispose(); bei
  // BufferAttribute meldet das nur dem WebGPU-Renderer etwas, unter WebGL bleibt es wie vorher folgenlos
  dispose() {}
}

// Nummern der Stellvertreter: negativ (die von three.js zählen von 0 aufwärts). three.js merkt sich je Geometrie und
// Nummer eine Bindung der Puffer; wird ein Netz verworfen, gehen seine Nummern an das nächste mit derselben Geometrie
// (es bindet dann in dieselben Plätze neu, statt dass verwaiste liegen bleiben).
let nextId = -1;
const spare = new Map();

/**
 * Ein InstancedMesh, dessen Instanzen nach Reihen sortiert sind, zeichnet in jedem Durchgang nur die Reihen, die
 * dessen Kamera sehen kann, und jede in der Form, die zu ihrem Abstand passt (siehe oben).
 * mesh.userData.rowStart[row] = erste Instanz der Reihe (Länge Reihen + 1, am Ende alle), mesh.userData.rowTotal =
 * alle Instanzen; beides setzt, wer das Netz füllt. Zwischen den Durchgängen gilt mesh.count = rowTotal.
 */
export function cullByRows(mesh, cull) {
  const im = mesh.instanceMatrix;
  let matrices = null;
  let colors = null;
  if (im) {
    matrices = new THREE.InstancedInterleavedBuffer(im.array, 16, 1);
    matrices.setUsage(im.usage);
    mesh.instanceMatrix = new RowAttr(matrices, 16, 0);
    // die Farben gleich anlegen (weiß, bis setColorAt sie setzt): Sie brauchen dieselbe zweite Sicht wie die Lagen
    // (ohneWurf: Der zweite Puffer je Netz zieht für seine Kennung nicht aus der Zufallsfolge des Spiels)
    colors = ohneWurf(() => new THREE.InstancedInterleavedBuffer(mesh.instanceColor ? mesh.instanceColor.array : new Float32Array(im.count * 3).fill(1), 3, 1));
    mesh.instanceColor = new RowAttr(colors, 3, 0);
  }
  const baseM = mesh.instanceMatrix;
  const baseC = mesh.instanceColor;
  // Stellvertreter je Art von Durchgang und Stück
  const slots = new Array(KLASSEN.length * ROLES).fill(null);
  const ids = [];
  const slot = (k) => {
    let p = slots[k];
    if (p) return p;
    const pool = spare.get(mesh.geometry.id);
    const id = pool && pool.length ? pool.pop() : nextId--;
    ids.push(id);
    p = slots[k] = Object.create(mesh);
    Object.defineProperty(p, 'id', { value: id });
    p.count = 0;
    p.instanceMatrix = baseM;
    p.instanceColor = baseC;
    return p;
  };
  if (mesh.addEventListener) {
    mesh.addEventListener('dispose', () => {
      const gid = mesh.geometry.id;
      if (!spare.has(gid)) spare.set(gid, []);
      spare.get(gid).push(...ids);
      ids.length = 0;
      slots.fill(null);
    });
  }
  /** Erste Instanz der Reihe row (hinter der letzten Reihe: alle). */
  const at = (row) => {
    const start = mesh.userData.rowStart;
    const total = mesh.userData.rowTotal;
    return row < start.length ? Math.min(total, start[row]) : total;
  };
  /** Instanzen s … s + n − 1 als Stück k zeichnen, mit dem Indexbereich group (null: die ganze Geometrie). */
  const draw = (renderer, camera, scene, geometry, material, k, s, n, group) => {
    const p = slot(k);
    p.count = n;
    if (matrices && p.instanceMatrix.offset !== s * 16) {
      p.instanceMatrix = s ? new RowAttr(matrices, 16, s * 16) : baseM;
      p.instanceColor = s ? new RowAttr(colors, 3, s * 3) : baseC;
    }
    rowStats.calls++;
    renderer.renderBufferDirect(camera, scene, geometry, material, p, group);
  };
  // Das Netz selbst zeichnet im Durchgang nichts (count 0), danach gelten wieder alle Instanzen
  const before = (renderer, camera) => {
    cull.plan(renderer, camera, mesh);
    mesh.count = 0;
  };
  const after = (renderer, camera, scene, geometry, material) => {
    const total = mesh.userData.rowTotal;
    mesh.count = total;
    rowStats.total += total;
    const pass = cull.passes.get(camera);
    if (!pass || pass.last < pass.first || !total) return;
    const F = geometry.userData.formen;
    const k0 = pass.klass * ROLES;
    if (!F) {
      const s = at(pass.first);
      const n = at(pass.last + 1) - s;
      if (n <= 0) return;
      rowStats.drawn += n;
      rowStats.forms[0] += n;
      draw(renderer, camera, scene, geometry, material, k0, s, n, null);
      return;
    }
    _F[0] = geometry.userData.fein || F[0];
    // Nur für die Sonne darf das Holz unter der gleichen Krone einfacher sein.
    // Es bleibt bei einer Form für alle Entfernungen und bei denselben Reihen.
    _F[1] = camera.userData.rowLod === 'schatten' ? (geometry.userData.schatten ?? F[0]) : F[0];
    _F[2] = F[1];
    _F[3] = F[2];
    // Grenzen der sieben Stücke in den Instanzen (siehe plan: leere Bereiche fallen zusammen)
    _cut[0] = at(pass.first);
    _cut[1] = at(pass.m0);
    _cut[2] = at(pass.n0);
    _cut[3] = at(pass.f0);
    _cut[4] = at(pass.f1 + 1);
    _cut[5] = at(pass.n1 + 1);
    _cut[6] = at(pass.m1 + 1);
    _cut[7] = at(pass.last + 1);
    // Stücke mit Instanzen, deren Form es gibt (der Farn hat in der Ferne keine). Nachbarn mit demselben Bereich der
    // Geometrie sind ein Stück: mittel hinten und vorn, wenn nichts nah ist, beim Farn nah und mittel, und ganz nah und
    // nah, wo es keine feinste Form gibt.
    let n = 0;
    for (let k = 0; k < ROLES; k++) {
      const form = FORM_OF[k];
      if (_cut[k + 1] <= _cut[k] || !_F[form]) continue;
      if (n && _F[_form[n - 1]] === _F[form] && _to[n - 1] === _cut[k]) {
        _to[n - 1] = _cut[k + 1];
        continue;
      }
      _form[n] = form;
      _slot[n] = k;
      _from[n] = _cut[k];
      _to[n] = _cut[k + 1];
      n++;
    }
    // Kleine Stücke zum feineren Nachbarn (STUECK), von außen nach innen: erst die fernen, dann die mittleren und nahen
    for (let form = 3; form > 0 && n > 1; form--) {
      for (let i = 0; i < n; i++) {
        if (_form[i] !== form) continue;
        const j = i > 0 && _form[i - 1] < form && _to[i - 1] === _from[i] ? i - 1 : i + 1 < n && _form[i + 1] < form && _to[i] === _from[i + 1] ? i + 1 : -1;
        if (j < 0 || (_to[i] - _from[i]) * (_F[_form[j]].count - _F[form].count) > STUECK * 3) continue;
        if (j < i) _to[j] = _to[i];
        else _from[j] = _from[i];
        for (let q = i; q < n - 1; q++) {
          _form[q] = _form[q + 1];
          _slot[q] = _slot[q + 1];
          _from[q] = _from[q + 1];
          _to[q] = _to[q + 1];
        }
        n--;
        i--;
      }
    }
    // gezeichnet von der feinsten Form zur gröbsten (das Nahe verdeckt das Ferne)
    for (let form = 0; form < 4; form++) {
      for (let i = 0; i < n; i++) {
        if (_form[i] !== form) continue;
        const count = _to[i] - _from[i];
        rowStats.drawn += count;
        rowStats.forms[form ? form - 1 : 0] += count;
        if (!form && geometry.userData.fein) rowStats.fein += count;
        draw(renderer, camera, scene, geometry, material, k0 + _slot[i], _from[i], count, _F[form]);
      }
    }
  };
  mesh.userData.rowStart = new Uint32Array(1);
  mesh.userData.rowTotal = 0;
  // Ohne eine Reihe, die diese Kamera sieht, kommt das Netz gar nicht erst in ihre Liste (blickfeld.js)
  nurMitReihen(mesh, (renderer, camera) => {
    const pass = cull.plan(renderer, camera, mesh);
    return pass.last >= pass.first && at(pass.last + 1) > at(pass.first);
  });
  mesh.onBeforeRender = (renderer, scene, camera) => before(renderer, camera);
  mesh.onAfterRender = (renderer, scene, camera, geometry, material) => after(renderer, camera, scene, geometry, material);
  mesh.onBeforeShadow = (renderer, object, camera, shadowCamera) => before(renderer, shadowCamera);
  mesh.onAfterShadow = (renderer, object, camera, shadowCamera, geometry, depthMaterial) => after(renderer, shadowCamera, null, geometry, depthMaterial);
  return mesh;
}

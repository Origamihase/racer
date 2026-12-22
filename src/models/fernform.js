// Material der Autos (Ausbaustufe „Stylized 3D“: Palette seit Paket B2, Formen seit Paket B7 in models/autobau.js).
//
// Jeder Pkw und die Zugmaschine des Sattelzugs sind nah wie fern ein einziges Netz mit einem Material: Die Farbe jeder
// Fläche kommt aus einer kleinen Palette (eine Textur, 32 × 128 Bildpunkte). Jede Fläche zeigt mit ihrer
// Textur-Koordinate auf eine Spalte (TEIL), jede Wagenfarbe hat zwei Zeilen (Rücklicht, Bremslicht). Zwei weitere
// Zeilen tragen, wo es leuchtet (nur die Rücklichter) und wie rau und wie metallisch jedes Teil ist. Alle Autos teilen
// sich damit ein Shader-Programm und eine Textur; Bremsen wechselt nur das Material (nächste Zeile). Nachts leuchten
// dazu die Scheinwerfer (Spalte linse, Grün in der Zeile der Leuchten).
// Verkehr steht bis rund 1.300 m vor dem Wagen in der Welt, und die Tiefe des Bilds löst dort nur noch 40 cm auf. Wo
// zwei Flächen dicht hintereinander liegen (Kennzeichen und Leuchten vor dem Blech, Räder vor dem Radhaus), trägt die
// vordere eine Lage (Attribut lage, LAGE_STUFEN): Das Material rückt sie in der Tiefe zum Auge, im Bild bleibt sie, wo
// sie ist. Dazu die Plane des Sattelzugs für die Ferne (planeFern). Geprüft in tools/fernverkehr-test.mjs und
// tools/autobau-test.mjs.
import * as THREE from 'three';
import { W, METALL_MAX, REGENLICHT_GLSL } from '../curve.js';

const SPALTEN = 32;
const ZEILEN = 128;
const MASKE = ZEILEN - 2; // Zeile: wo es leuchtet
const WERTE = ZEILEN - 1; // Zeile: Rauheit (Grün) und Metall (Blau, in Teilen von METALL_MAX)
/** So viele Wagenfarben fasst die Palette (je zwei Zeilen); wer darüber hinaus käme, behielte die Nahform. */
export const FARBEN_MAX = MASKE / 2;

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const byte = (v) => Math.round(255 * Math.min(1, Math.max(0, srgb(v))));
/** Farbe 0xrrggbb als lineare Anteile. */
const lin = (h) => [linear(((h >> 16) & 255) / 255), linear(((h >> 8) & 255) / 255), linear((h & 255) / 255)];
/** Mischung nach Flächenanteil: [[Farbe (linear), Anteil], …]. */
const misch = (teile) => [0, 1, 2].map((i) => teile.reduce((a, [f, w]) => a + f[i] * w, 0));

// Grundfarben (wie die Materialien der früheren Nahform, models/vehicles.js vor Paket B7)
const GLAS = lin(0x2c3d52);
const REIFEN = lin(0x121212);
const FELGE = lin(0x9a9fa6);
const RADHAUS = lin(0x0c0c0d);
const LIPPE_F = lin(0x1b1b1d);
const LINSE = lin(0xe4ecf4);
const EINLASS = lin(0x222326);
// Kennzeichen (textures.js plateTexture: heller Grund, schwarzer Rand und Schrift, links das blaue Feld): zwei Flächen
// in den Mitteln der Textur, das blaue Feld (die linken 29 von 256 Texeln, 5,9 cm) und der Rest. Im Browser über die
// 16 Kennzeichen des Verkehrs gemessen, linear (am 11.12.2026 mit der Schrift des Prüfrechners; der Rest liegt je nach
// Länge der Schrift zwischen 0,60 und 0,68, das Feld ist bei allen gleich). Als eine Fläche im Mittel des Ganzen
// (0,58) war sein linkes Ende von hinten der größte Unterschied zur Nahform. Am fertigen Stand nachgemessen
// (tools/fernverkehr-mess.mjs, dunkler Lack, neun Typen aus drei Blicken von hinten auf 200 m): als eine Fläche bis
// 46 von 255 daneben und 14 Bildpunkte über 32; mit dem Feld bis 32,5 und einer (unter dem Sattelzug, wo der Fernform
// der Bodenschatten fehlt).
const SCHILD = [0.644, 0.644, 0.615];
const SCHILD_FELD = [0.075, 0.099, 0.286];
export const SCHILD_FELD_ANTEIL = 29 / 256;
// Blech und Kleinteile: Rauheit und Metall der Materialien der Nahform
const LACK = { r: 0.36, m: 0.28 };
const KLEIN = { r: 0.6, m: 0.15 };
// Rad von der Seite: Um die Felge liegt ein dunkler Fleck aus Reifen und Radhaus (radlaufUmriss). Anteile an seiner
// Fläche im Mittel der acht Typen; das Radhaus hat beim Sportwagen 0,13, beim Kleinwagen 0,36 – beide Farben sind fast
// schwarz, eine Spalte der Palette genügt für alle
const RING_RAD = { reifen: 0.7, haus: 0.3 };

/**
 * Spalten der Palette: f Farbe (fest oder aus der Zeile: Wagenfarbe lack, Bremslicht an?), r Rauheit, m Metall,
 * licht: leuchtet (Rück- und Bremslicht), vorn: leuchtet nachts (Scheinwerfer).
 */
const TEILE = [
  ['lack', { f: (z) => z.lack, ...LACK }],
  ['glas', { f: () => GLAS, r: 0.12, m: METALL_MAX }],
  ['rad', { f: () => misch([[REIFEN, RING_RAD.reifen], [RADHAUS, RING_RAD.haus]]), r: RING_RAD.reifen * KLEIN.r + RING_RAD.haus * 0.85, m: RING_RAD.reifen * KLEIN.m }],
  ['felge', { f: () => FELGE, ...KLEIN }],
  ['reifen', { f: () => REIFEN, ...KLEIN }],
  ['lippe', { f: () => LIPPE_F, ...KLEIN }],
  ['linse', { f: () => LINSE, ...KLEIN, vorn: true }],
  ['einlass', { f: () => EINLASS, ...KLEIN }],
  ['licht', { f: (z) => lin(z.brems ? 0x5a0a0a : 0x2a0505), r: 0.3, m: 0, licht: true }],
  ['schild', { f: () => SCHILD, r: 0.6, m: 0 }],
  ['schildFeld', { f: () => SCHILD_FELD, r: 0.6, m: 0 }],
  // Bauplan der Pkw (Paket B6, models/autobau.js): Lack im Kontakt-AO über
  // dem Schweller, der helle Himmelsreflex oben in den Scheiben, dunkle Fensterrahmen und B-Säulen, Blinkerglas
  ['lackTief', { f: (z) => z.lack.map((v) => v * 0.7), ...LACK }],
  ['glasHell', { f: () => misch([[GLAS, 0.62], [lin(0x9fb6cc), 0.38]]), r: 0.12, m: METALL_MAX }],
  ['rahmen', { f: () => lin(0x16181b), ...KLEIN }],
  ['blinker', { f: () => lin(0xd98a2b), r: 0.3, m: 0 }],
  // Polizei (Paket B7): blaues Band über die Flanken und der Neonstreifen darüber, wie die frühere Lackierung
  ['polizeiBlau', { f: () => lin(0x1b4ea3), ...LACK }],
  ['polizeiGelb', { f: () => lin(0xd7e64a), ...LACK }],
];
/** Nummer der Spalte je Teil. */
export const TEIL = Object.fromEntries(TEILE.map(([name], i) => [name, i]));
/** Textur-Koordinate, mit der eine Fläche die Spalte teil der Palette liest (die Zeile wählt das Material). */
export const paletteUv = (teil) => [(teil + 0.5) / SPALTEN, 0.5 / ZEILEN];
/**
 * Farbe (linear) einer Spalte für eine Wagenfarbe ohne Palette (geparkte Autos im Stadtbaukasten, models/autobau.js):
 * lack 0xrrggbb oder null für Weiß (dort färbt die Instanzfarbe).
 */
export const teilFarbe = (name, lack = 0xffffff) => TEILE[TEIL[name]][1].f({ lack: lin(lack), brems: false });
// Das blaue Feld des Kennzeichens: von hinten gesehen links, bei kleinem x (Netz.platte: links)

let P = null;
/** Die Palette: Textur, vergebene Zeilen je Wagenfarbe, Materialien je Wagenfarbe. */
function palette() {
  if (P) return P;
  const data = new Uint8Array(SPALTEN * ZEILEN * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  TEILE.forEach(([, t], s) => {
    const a = (MASKE * SPALTEN + s) * 4;
    data[a] = t.licht ? 255 : 0; // (Rot: Rück- und Bremslicht, Grün: Scheinwerfer)
    data[a + 1] = t.vorn ? 255 : 0;
    data[a + 2] = 0;
    const b = (WERTE * SPALTEN + s) * 4;
    data[b + 1] = byte(t.r);
    data[b + 2] = byte(t.m / METALL_MAX);
  });
  const basis = new THREE.DataTexture(data, SPALTEN, ZEILEN, THREE.RGBAFormat, THREE.UnsignedByteType);
  basis.colorSpace = THREE.SRGBColorSpace;
  basis.needsUpdate = true;
  /**
   * Dieselbe Textur, um zeile Zeilen verschoben: Jedes Material liest so seine Zeile, die Grafikkarte hält nur eine
   * Textur (gleiche Quelle, gleiche Einstellungen).
   */
  const blick = (zeile) => {
    const t = basis.clone();
    t.offset.set(0, zeile / ZEILEN);
    t.needsUpdate = true;
    return t;
  };
  P = { data, basis, blick, zeilen: new Map(), mats: new Map(), maske: blick(MASKE), werte: blick(WERTE) };
  return P;
}

/** Die beiden Zeilen einer Wagenfarbe (Rücklicht, Bremslicht) anlegen; −1, wenn die Palette voll ist. */
function zeileVon(farbe) {
  const p = palette();
  if (p.zeilen.has(farbe)) return p.zeilen.get(farbe);
  if (p.zeilen.size >= FARBEN_MAX) return -1;
  const zeile = p.zeilen.size * 2;
  p.zeilen.set(farbe, zeile);
  for (const brems of [0, 1]) {
    const z = { lack: lin(farbe), brems: !!brems };
    TEILE.forEach(([, t], s) => {
      const f = t.f(z);
      const a = ((zeile + brems) * SPALTEN + s) * 4;
      for (let i = 0; i < 3; i++) p.data[a + i] = byte(f[i]);
    });
  }
  return zeile;
}

/**
 * So viele Schritte der Tiefe des Bilds rückt eine aufgesetzte Fläche (Netz.auf) zum Auge, so viele wie die
 * aufgesetzten Teile der Nahform (models/vehicles.js AUF). Ein Schritt ist der kleinste Unterschied, den der
 * Tiefenpuffer hält: bei 24 Bit und der nahen Ebene der Hauptkamera (0,25 m) im Abstand z rund z² / (0,25 · 2²⁴) –
 * auf 200 m knapp 1 cm, auf 400 m 3,8 cm, auf 800 m 15 cm. Was dichter hintereinander liegt, trennt das Bild nicht
 * mehr: Fallen zwei Flächen in denselben Schritt, bleibt stehen, was später gezeichnet wird, und weil die Grafikkarte
 * die Tiefe auch nur auf etwa einen Schritt genau rechnet, hängt es von ihrer Rundung ab, welche das ist – die Wand
 * des Fahrerhauses oder die Seitenscheibe des Sattelzugs, die 2 bis 7 cm vor ihr steht. Die Nahform gibt ihren
 * aufgesetzten Teilen dafür einen festen Tiefenversatz am Material; die Fernform hat nur ein Material, also trägt
 * jede Ecke ihre Lage (Attribut lage: 0 Grund, 1 aufgesetzt, −1 zurückgesetzt: Netz.hinter), und das Material rückt
 * danach.
 *
 * Was die Lagen ausmachen (fertiger Stand, 11.12.2026, im wahren Bildmaßstab, Abweichung in Stufen von 255):
 * - Im Browser des Prüfrechners (tools/fernverkehr-mess.mjs --tiefe: das Bild mit der Tiefe des Spiels gegen dasselbe
 *   mit hundertmal feinerer) weicht die Fernform mit Lagen auf 300 / 400 / 600 / 800 m höchstens 7 / 6 / 7 / 9 ab,
 *   ohne sie 18 / 26 / 30 / 41. Dieser Browser rechnet das Bild ohne Grafikkarte; dort hält offenbar schon die
 *   Reihenfolge im Netz (von innen nach außen) das meiste.
 * - tools/fernverkehr-test.mjs rechnet deshalb beide ungünstigen Fälle der Rundung: mit Lagen beim Sattelzug auf
 *   500 m höchstens 18, ohne sie 162 (seine Scheiben verschwinden in der Wand).
 */
export const LAGE_STUFEN = 4;
// (Tiefe im Bild: 0 … 1 in 2²⁴ Schritten; in den Koordinaten vor der Teilung durch w zählt sie von −1 bis 1)
const LAGE_SCHRITT = 2 ** -23;
const PROJEKTION = 'gl_Position = projectionMatrix * mvPosition;';

// Nachts leuchten die Scheinwerfer (Grün der Maske), so stark wie die des eigenen Wagens (models/tesla.js setLicht):
// uLampe steht für alle (curve.js, main.js). Bei Regen sind sie auch am Tag an (curve.js REGENLICHT). Geparkte Autos haben eigenes Material und bleiben dunkel (parkNetze).
const LEUCHTEN = '#include <emissivemap_fragment>';
const SCHEINWERFER = `${LEUCHTEN}
totalEmissiveRadiance += vec3(1.6, 1.72, 1.9) * (max(uLampe, ${REGENLICHT_GLSL}) * emissiveColor.g);`;

/**
 * Das Material rückt Ecken nach ihrem Attribut lage in der Tiefe (LAGE_STUFEN je Lage zum Auge); die Lage im Bild bleibt.
 * Dazu leuchten nachts die Scheinwerfer (SCHEINWERFER).
 */
function mitLage(mat) {
  const gebogen = mat.onBeforeCompile;
  const schluessel = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    gebogen.call(mat, shader, renderer);
    if (!shader.vertexShader.includes(PROJEKTION)) throw new Error('fernform.js: curve.js projiziert anders als erwartet');
    // (toExponential: immer eine Kommazahl – „0“ wäre im Shader eine ganze Zahl und ließe ihn nicht übersetzen)
    shader.fragmentShader = 'uniform float uNass;\n' + shader.fragmentShader;
    shader.vertexShader = 'attribute float lage;\n' + shader.vertexShader.replace(PROJEKTION, `${PROJEKTION}\ngl_Position.z -= lage * ${(LAGE_STUFEN * LAGE_SCHRITT).toExponential()} * gl_Position.w;`);
    shader.fragmentShader = shader.fragmentShader.replace(LEUCHTEN, SCHEINWERFER);
  };
  mat.customProgramCacheKey = () => schluessel.call(mat) + '|lage';
  return mat;
}

/**
 * Die beiden Materialien der Fernform in dieser Wagenfarbe: [mit Rücklicht, mit Bremslicht]; null, wenn die Palette
 * voll ist. leuchten: Leuchtstärke [Rücklicht jetzt, Bremslicht] (models/vehicles.js LIGHTS, setVehicleLights).
 */
export function fernMaterialien(farbe, leuchten) {
  const p = palette();
  if (p.mats.has(farbe)) return p.mats.get(farbe);
  const zeile = zeileVon(farbe);
  if (zeile < 0) return null;
  const m = [0, 1].map((brems) => fernMaterial(p.blick(zeile + brems), leuchten[brems]));
  p.mats.set(farbe, m);
  return m;
}

/** Material der Fernform, das die Palette mit map liest (ein Blick auf ihre Zeilen), Rücklicht in der Stärke licht. */
function fernMaterial(map, licht) {
  const p = palette();
  return mitLage(W.std({
    map, emissiveMap: p.maske, roughnessMap: p.werte, metalnessMap: p.werte,
    emissive: 0xff0000, emissiveIntensity: licht, roughness: 1, metalness: METALL_MAX, envMapIntensity: 0.95,
  }));
}

/**
 * Für das Vorwärmen beim Laden (main/aufwaermen.js): ein winziges Dreieck mit einem Material wie dem der Fernform,
 * ohne eigene Zeile in der Palette. Ohne es entstand das Programm der Fernform erst mitten in der Fahrt, beim ersten
 * Fahrzeug jenseits der Schwelle (Browser-Probe). Das Material bleibt danach liegen: Mit ihm gäbe three.js auch das
 * Programm wieder frei. In ohneWurf aufrufen.
 */
export function fernMuster() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0, 0.01], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
  g.setAttribute('lage', new THREE.Float32BufferAttribute([0, 0, 0], 1));
  return new THREE.Mesh(g, fernMaterial(palette().basis, 0));
}

/** Alle Materialien mit Rücklicht (setVehicleLights stellt ihre Leuchtstärke mit dem Wetter). */
export function fernRuecklichter() {
  const out = [];
  if (P) for (const [ruck] of P.mats.values()) out.push(ruck);
  return out;
}

/** Für Prüfstände: Farbe (linear), Rauheit, Metall und Leuchten einer Spalte, wie sie in der Palette stehen. */
export function paletteLesen(farbe, teil, brems = false) {
  const p = palette();
  const zeile = zeileVon(farbe);
  if (zeile < 0) return null;
  const at = (z) => ((z * SPALTEN + teil) * 4);
  const a = at(zeile + (brems ? 1 : 0));
  const f = [0, 1, 2].map((i) => linear(p.data[a + i] / 255));
  return { f, r: linear(p.data[at(WERTE) + 1] / 255), m: linear(p.data[at(WERTE) + 2] / 255) * METALL_MAX, licht: p.data[at(MASKE)] / 255, vorn: p.data[at(MASKE) + 1] / 255, zeile, zeilen: p.zeilen.size };
}

/**
 * Stelle auf dem Heckportal (Anteil der Breite ab links und der Höhe ab oben), an der nur die Farbe der Plane liegt:
 * zwischen dem Schild mit der Zeile und dem Streifen der Firma, neben der Verschlussstange (aufschriften.js zeichneHeck,
 * Bildpunkt 86, 241 von 384 × 384) – auch in der seitenverkehrten Kopie für den Linksverkehr: Dort liegt sie neben der
 * anderen Stange.
 */
const HECK_GRUND = [86.5 / 384, 241.5 / 384];

/**
 * Plane des Sattelzugs für die Ferne aus dem Quader der Nahform (BoxGeometry in der Reihenfolge +x, −x, +y, −y, +z,
 * −z): zwei Gruppen statt drei. Gruppe 0 (Material der Seiten): beide Seiten; Gruppe 1 (Material des Heckportals): das
 * Heckportal, dazu Dach und Stirnwand, deren Textur-Koordinaten auf einen Fleck zusammenfallen, der die Farbe der Plane
 * hat (HECK_GRUND). Der Boden fehlt (dicht darunter liegt der Rahmen). index: der Index des Quaders in seiner
 * ursprünglichen Reihenfolge (je Seite sechs Einträge).
 * (Code-Audit 11 R60-D2, 22.12.2026: Der Fleck lag auf der Seite der Plane, links oben. Im Linksverkehr zeigt sie eine
 * seitenverkehrte Kopie ihrer Leinwand, schrift.js – dort lag er im farbigen Block am anderen Ende, und bei 8 von 34
 * Firmen waren Dach und Stirnwand in der Ferne braun, grün oder schwarz statt in der Farbe der Plane.)
 */
export function planeFern(quader, index) {
  const g = new THREE.BufferGeometry();
  const uv = quader.attributes.uv.clone();
  // (je Seite vier Ecken: 8–11 Dach, 20–23 Stirnwand)
  for (const i of [8, 9, 10, 11, 20, 21, 22, 23]) uv.setXY(i, HECK_GRUND[0], 1 - HECK_GRUND[1]);
  g.setAttribute('position', quader.attributes.position);
  g.setAttribute('normal', quader.attributes.normal);
  g.setAttribute('uv', uv);
  g.setIndex(seiten(index, [0, 1, 2, 5, 4]));
  g.addGroup(0, 12, 0);
  g.addGroup(12, 18, 1);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/** Aus dem Index eines Quaders (je Seite sechs Einträge) die genannten Seiten in dieser Reihenfolge. */
export function seiten(index, welche) {
  return welche.flatMap((f) => Array.from(index.slice(f * 6, f * 6 + 6)));
}

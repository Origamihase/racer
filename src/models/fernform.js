// Fernformen des Verkehrs (Ausbaustufe „Stylized 3D“, Paket B2, 10.12.2026).
//
// Weit vom Auge (models/vehicles.js FERN) zeichnet sich ein Auto als ein einziges grobes Netz mit einem Material: ein
// Zeichenaufruf und 636 bis 906 Dreiecke statt sieben Aufrufen und 7.800 bis 9.500 Dreiecken. Der Sattelzug braucht
// drei Aufrufe (Zugmaschine samt Fahrgestell, Plane, Heckportal) statt acht. Auf 200 m ist ein Auto im Bild noch
// sechs bis neun Bildpunkte breit; was dort zählt, bleibt: Umriss, Wagenfarbe, das dunkle Band der Scheiben, Räder,
// die dunkle Lippe der Stoßfänger, Scheinwerfer, Rück- und Bremslicht, Kennzeichen. Verglichen wird jede Fernform mit
// ihrer Nahform ohne Grafik in tools/fernverkehr-test.mjs, im wahren Bildmaßstab im Browser mit
// tools/fernverkehr-mess.mjs.
//
// - Der Umriss kommt aus denselben Querschnitten wie die Nahform (loft.js loftPoint), nur an wenigen Stellen und mit
//   wenigen Ringpunkten abgetastet. Die Normalen sind je Zelle der Haut an die wahre Fläche angepasst (zellNormalen):
//   Das Licht fällt im Mittel über die Zelle wie auf die Nahform, auch wo die wahre Fläche zwischen zwei Querschnitten
//   erst eben läuft und dann knickt (Heckscheibe unter der Dachkante, Flanke unter der Schulter).
// - Scheiben, Räder, Stoßfänger, Leuchten und Kennzeichen sind keine eigenen Netze, sondern Flächen dieses einen
//   Netzes. Was die Nahform millimeterdicht auf das Blech legt (Leuchten, Kennzeichen, Lippen), ist hier ein Stück der
//   Fläche selbst: Das Heck ist eine Platte mit ausgesparten Feldern, Lippe und Scheinwerfer sind Zellen der Haut.
// - Verkehr steht bis rund 1.300 m vor dem Wagen in der Welt, und die Tiefe des Bilds löst dort nur noch 40 cm auf
//   (auf 200 m 1 cm). Wo zwei Flächen dichter hintereinander liegen und sich das nicht vermeiden lässt – die Scheibe
//   eines Rads vor dem Blech, die Dachkappe über der Glaskuppel, die Fenster des Sattelzugs vor seiner Wand –, trägt
//   die vordere eine Lage (Attribut lage, LAGE_STUFEN): Das Material rückt sie in der Tiefe zum Auge, im Bild bleibt
//   sie, wo sie ist. Was in einer anderen Form steckt und nie zu sehen wäre, fehlt ganz (Netz.deckelUeber).
// - Die Farbe jeder Fläche kommt aus einer kleinen Palette (eine Textur, 32 × 128 Bildpunkte): Jede Fläche zeigt mit
//   ihrer Textur-Koordinate auf eine Spalte (TEIL), jede Wagenfarbe hat zwei Zeilen (Rücklicht, Bremslicht). Zwei
//   weitere Zeilen tragen, wo es leuchtet (nur die Rücklichter) und wie rau und wie metallisch jedes Teil ist, so wie
//   die Materialien der Nahform. Alle Fernformen teilen sich damit ein Shader-Programm und eine Textur.
import * as THREE from 'three';
import { W, METALL_MAX } from '../curve.js';
import { loftPoint } from './loft.js';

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

// Farben der Nahform (models/vehicles.js carGeometry, truckGeometry, mats)
const GLAS = lin(0x2c3d52);
const REIFEN = lin(0x121212);
const FELGE = lin(0x9a9fa6);
const RADHAUS = lin(0x0c0c0d);
const LIPPE_F = lin(0x1b1b1d);
const LINSE = lin(0xe4ecf4);
const LINSENRAHMEN = lin(0x2c3138);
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
/**
 * Scheinwerfer der Pkw: Linse und ihr dunkler Rahmen sind bei der Nahform Flächenstücke auf der Karosserie
 * (models/vehicles.js carGeometry): u Meter hinter dem Bug, phi Ringwinkel (Bogenmaß, loft.js loftPoint). Die Fernform
 * legt Querschnitt und Ringpunkte ihrer Haut auf die Ränder der Linse: Die Linse ist dann eine eigene Zelle, so groß
 * wie bei der Nahform. Als das ganze vordere Eck (0° bis 46°, die ersten 16 cm) noch eine Fläche in der Mischfarbe
 * aus Linse, Rahmen und Blech war, zeigte es von vorn mehr helles Glas als die Nahform, über eine größere Fläche
 * verteilt, und auf dunklem Lack war der Scheinwerfer auf 200 m deutlich heller als der der Nahform.
 */
export const SCHEINWERFER = { linse: { u: [0.035, 0.15], phi: [0.3, 0.7] }, rahmen: { u: [0.025, 0.17], phi: [0.2, 0.8] } };
// Querschnitte der Karosserie vorn: Ende der Rundung des Bugs, Ende der dunklen Lippe (Meter hinter dem Bug)
const BUG_RUND = 0.06;
const BUG_LIPPE = 0.16;
// Ringpunkt über dem vorderen Eck (Grad): bis dorthin reicht die Zelle über der Linse
const ECK_OBEN = 70;
// Anteil des Rahmens an den Zellen um die Linse (nach Fläche auf der Karosserie; was unter einem Zehntel bliebe, fällt
// weg): vor ihr (Bug bis Linse), in ihr hinter der Rundung (die Linse endet 1 cm vor der Lippe), unter ihr (Wagenmitte
// bis Linse) und über ihr (Linse bis ECK_OBEN)
const RAHMEN = (() => {
  const { linse: l, rahmen: r } = SCHEINWERFER;
  return {
    vorn: (l.u[0] - r.u[0]) / l.u[0],
    hinten: (BUG_LIPPE - l.u[1]) / (BUG_LIPPE - BUG_RUND),
    unten: (l.phi[0] - r.phi[0]) / l.phi[0],
    oben: (r.phi[1] - l.phi[1]) / ((ECK_OBEN * Math.PI) / 180 - l.phi[1]),
  };
})();
// Rad von der Seite: Um die Felge liegt ein dunkler Fleck aus Reifen und Radhaus (radlaufUmriss). Anteile an seiner
// Fläche im Mittel der acht Typen; das Radhaus hat beim Sportwagen 0,13, beim Kleinwagen 0,36 – beide Farben sind fast
// schwarz, eine Spalte der Palette genügt für alle
const RING_RAD = { reifen: 0.7, haus: 0.3 };

/**
 * Spalten der Palette: f Farbe (fest oder aus der Zeile: Wagenfarbe lack, Bremslicht an?), r Rauheit, m Metall,
 * licht: leuchtet (Rück- und Bremslicht).
 */
const TEILE = [
  ['lack', { f: (z) => z.lack, ...LACK }],
  ['glas', { f: () => GLAS, r: 0.12, m: METALL_MAX }],
  ['rad', { f: () => misch([[REIFEN, RING_RAD.reifen], [RADHAUS, RING_RAD.haus]]), r: RING_RAD.reifen * KLEIN.r + RING_RAD.haus * 0.85, m: RING_RAD.reifen * KLEIN.m }],
  ['felge', { f: () => FELGE, ...KLEIN }],
  ['reifen', { f: () => REIFEN, ...KLEIN }],
  ['lippe', { f: () => LIPPE_F, ...KLEIN }],
  // Scheinwerfer: die Linse (vor und hinter dem Ende der Rundung des Bugs), dann die Zellen um sie, Blech mit Rahmen
  ['linse', { f: () => LINSE, ...KLEIN }],
  ['lampe', { f: () => misch([[LINSE, 1 - RAHMEN.hinten], [LINSENRAHMEN, RAHMEN.hinten]]), ...KLEIN }],
  ...['vorn', 'unten', 'oben'].map((wo) => [`rahmen${wo[0].toUpperCase()}${wo.slice(1)}`, {
    f: (z) => misch([[LINSENRAHMEN, RAHMEN[wo]], [z.lack, 1 - RAHMEN[wo]]]),
    r: RAHMEN[wo] * KLEIN.r + (1 - RAHMEN[wo]) * LACK.r,
    m: RAHMEN[wo] * KLEIN.m + (1 - RAHMEN[wo]) * LACK.m,
  }]),
  ['einlass', { f: () => EINLASS, ...KLEIN }],
  ['licht', { f: (z) => lin(z.brems ? 0x5a0a0a : 0x2a0505), r: 0.3, m: 0, licht: true }],
  ['schild', { f: () => SCHILD, r: 0.6, m: 0 }],
  ['schildFeld', { f: () => SCHILD_FELD, r: 0.6, m: 0 }],
  // Sattelzug
  ['lkwGlas', { f: () => lin(0x182028), ...KLEIN }],
  ['lkwStoss', { f: () => lin(0x2a2a2c), ...KLEIN }],
  ['lkwGrill', { f: () => lin(0x2f3236), ...KLEIN }],
  ['lkwBlende', { f: () => lin(0x1e1e20), ...KLEIN }],
  ['lkwRahmen', { f: () => lin(0x222224), ...KLEIN }],
  ['lkwTraeger', { f: () => lin(0x2b2c2e), ...KLEIN }],
  ['lkwTank', { f: () => lin(0xb9bec4), ...KLEIN }],
  ['lkwLampe', { f: () => lin(0xe7eef5), ...KLEIN }],
  ['lkwSchutz', { f: () => lin(0x9aa0a6), ...KLEIN }],
  ['lkwFelge', { f: () => lin(0x8a8f96), ...KLEIN }],
  // Nahform der Pkw im neuen Bauplan (Paket B6, models/autobau.js; Prüfschalter __MA.autos): Lack im Kontakt-AO über
  // dem Schweller, der helle Himmelsreflex oben in den Scheiben, dunkle Fensterrahmen und B-Säulen, Blinkerglas
  ['lackTief', { f: (z) => z.lack.map((v) => v * 0.7), ...LACK }],
  ['glasHell', { f: () => misch([[GLAS, 0.62], [lin(0x9fb6cc), 0.38]]), r: 0.12, m: METALL_MAX }],
  ['rahmen', { f: () => lin(0x16181b), ...KLEIN }],
  ['blinker', { f: () => lin(0xd98a2b), r: 0.3, m: 0 }],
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
const SCHILD_LINKS = { anteil: SCHILD_FELD_ANTEIL, teil: TEIL.schildFeld };

let P = null;
/** Die Palette: Textur, vergebene Zeilen je Wagenfarbe, Materialien je Wagenfarbe. */
function palette() {
  if (P) return P;
  const data = new Uint8Array(SPALTEN * ZEILEN * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  TEILE.forEach(([, t], s) => {
    const a = (MASKE * SPALTEN + s) * 4;
    data[a] = data[a + 1] = data[a + 2] = t.licht ? 255 : 0;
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

/** Das Material rückt Ecken nach ihrem Attribut lage in der Tiefe (LAGE_STUFEN je Lage zum Auge); die Lage im Bild bleibt. */
function mitLage(mat) {
  const gebogen = mat.onBeforeCompile;
  const schluessel = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    gebogen.call(mat, shader, renderer);
    if (!shader.vertexShader.includes(PROJEKTION)) throw new Error('fernform.js: curve.js projiziert anders als erwartet');
    // (toExponential: immer eine Kommazahl – „0“ wäre im Shader eine ganze Zahl und ließe ihn nicht übersetzen)
    shader.vertexShader = 'attribute float lage;\n' + shader.vertexShader.replace(PROJEKTION, `${PROJEKTION}\ngl_Position.z -= lage * ${(LAGE_STUFEN * LAGE_SCHRITT).toExponential()} * gl_Position.w;`);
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
  return { f, r: linear(p.data[at(WERTE) + 1] / 255), m: linear(p.data[at(WERTE) + 2] / 255) * METALL_MAX, licht: p.data[at(MASKE)] / 255, zeile, zeilen: p.zeilen.size };
}

// ---------------------------------------------------------------------------
// Netz aus einzelnen Dreiecken; jede Ecke trägt ihre Normale und die Spalte ihres Teils
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _g = new THREE.Vector3();
const _du = new THREE.Vector3();
const _dp = new THREE.Vector3();
const _t = new THREE.Vector3();
const VORN = new THREE.Vector3(0, 0, -1);
const HINTEN = new THREE.Vector3(0, 0, 1);
const OBEN = new THREE.Vector3(0, 1, 0);
const UNTEN = new THREE.Vector3(0, -1, 0);
const SEITE = { 1: new THREE.Vector3(1, 0, 0), [-1]: new THREE.Vector3(-1, 0, 0) };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * Umriss einer Walze vom Radius r um ihre Mitte als Vieleck: je Ecke [längs, hoch, Normale längs, Normale hoch] (die
 * Normale radial: Das Licht läuft über den Mantel wie über die runde Walze).
 *
 * Sonst ein regelmäßiges Achteck von der Fläche fl, oben und unten eine ebene Seite: im Bild so viel Fläche wie der
 * Kreis, mit den wenigsten Dreiecken. Es ist 2,6 % niedriger als der Kreis und steht an den Ecken 5,4 % über ihn
 * hinaus. Beim Reifen eines Autos stört beides nicht (seine Oberkante verschwindet in der Karosserie, von vorn und
 * von hinten sieht man nur seine Breite und seine Standfläche), bei den Tanks des Sattelzugs auch nicht (30 cm
 * Radius: 8 mm).
 *
 * rund (Räder des Sattelzugs): ein Zwölfeck mit den Ecken auf dem Kreis, eine oben und eine unten wie beim Reifen der
 * Nahform (der hat 16). Diese Räder stehen frei, und 1 cm über denen des Aufliegers liegt sein Rahmen: Durch den Spalt
 * sieht man von hinten die helle Straße. Mit 2,5 cm zu niedrigen Achtecken ist er dreieinhalbmal so hoch. Am fertigen
 * Stand nachgemessen (tools/fernverkehr-mess.mjs, 200 m, zehn Blicke, 11.12.2026): mit Achtecken schräg von hinten
 * bis 61 von 255 daneben und 13 Bildpunkte über 32, schräg von vorn bis 73; mit dem Zwölfeck 19 und 22, kein
 * Bildpunkt über 32. Ein gestrecktes Achteck (so hoch wie der Kreis, dafür schmaler) und eins auf der Ecke halfen nur
 * von hinten: Von der Seite und schräg von vorn blieb beim ersten die ebene Oberseite, beim zweiten standen die Ecken
 * über.
 */
function walzenUmriss(fl, r, rund) {
  const n = rund ? 12 : 8;
  // (halbe Höhe des Achtecks zwischen zwei gegenüberliegenden Seiten, daraus der Abstand seiner Ecken)
  const R = rund ? r : Math.sqrt(fl / (8 * Math.tan(Math.PI / 8))) / Math.cos(Math.PI / 8);
  return Array.from({ length: n }, (_, i) => {
    const w = (rund ? 0 : Math.PI / 8) + (i * 2 * Math.PI) / n;
    return [R * Math.cos(w), R * Math.sin(w), Math.cos(w), Math.sin(w)];
  });
}

/** Umriss walzenUmriss als Ecken [längs, Höhe] eines Rads, das auf dem Boden steht. */
function radUmriss(fl, r, rund) {
  const E = walzenUmriss(fl, r, rund);
  const mitte = -Math.min(...E.map((e) => e[1]));
  return E.map(([c, si]) => [c, mitte + si]);
}

// Regelmäßiges Achteck von der Fläche des Kreises vom Radius 1, eine Seite oben: Abstand seiner Seiten von der Mitte
// und halbe Länge einer Seite
const ACHT = (() => {
  const R = Math.sqrt(Math.PI / (8 * Math.tan(Math.PI / 8))) / Math.cos(Math.PI / 8);
  return { seite: R * Math.cos(Math.PI / 8), halb: R * Math.sin(Math.PI / 8) };
})();

/**
 * Umriss des dunklen Flecks, als den man das Rad eines Autos von der Seite sieht, als Achteck mit senkrechten Seiten
 * (Ecken [längs, Höhe] in der Reihenfolge von walzenUmriss). Über der Achse ist es der halbe Kreis des Radlaufs
 * (Radius lauf): die obere Hälfte des Achtecks von seiner Fläche. Unter der Achse sind es der halbe Reifen (Radius r)
 * und beiderseits von ihm das dunkle Radhaus zwischen dem Unterboden (Höhe boden) und der Achse: Die Seiten laufen
 * deshalb in der Breite des Radlaufs weiter hinunter und dann schräg zur Standfläche des Reifens, so weit, dass auch
 * diese Fläche stimmt. Ein gleichmäßiges Achteck von der Fläche des Ganzen war zu schmal: Von der Seite fehlte ihm
 * an beiden Flanken des Rads ein dunkler Streifen.
 */
function radlaufUmriss(r, lauf, boden) {
  const B = ACHT.seite * lauf;
  const b0 = ACHT.halb * r;
  const unten = (Math.PI * r * r) / 2 + 2 * (lauf - r) * Math.max(0, r - boden);
  const y1 = Math.min(r, Math.max(0, (2 * B * r - unten) / (B - b0)));
  const yS = r + ACHT.halb * lauf;
  const yO = r + ACHT.seite * lauf;
  return [[B, yS], [ACHT.halb * lauf, yO], [-ACHT.halb * lauf, yO], [-B, yS], [-B, y1], [-b0, 0], [b0, 0], [B, y1]];
}

// So weit bleibt die Radscheibe eines Autos überall vor der wahren Fläche seiner Karosserie (die Haut der Fernform
// folgt ihr nur auf Zentimeter, und auf 200 m löst die Tiefe des Bilds rund 1 cm auf; wie weit die Scheiben vor der
// Haut selbst liegen, misst tools/fernverkehr-test.mjs nach)
const RADSPIEL = 0.02;

/**
 * Lage der Radscheibe eines Autos quer zum Wagen für jede ihrer Ecken: auf dem Reifen (reifen), wo das geht, sonst
 * knapp vor dem Blech (aussen). hoehen: Höhe jeder Ecke, kanten: Paare von Ecken, die eine Kante der Scheibe
 * verbindet, breit(y): halbe Breite der Karosserie in der Höhe y über die Länge des Rads.
 * Die Haut der Fernform hat keinen Radlauf; um die Höhe ihrer größten Breite steht sie weiter außen als der Reifen und
 * verdeckte die Scheibe. Ecken einer Höhe liegen deshalb außen, wenn das Blech dort näher als RADSPIEL an die Ebene
 * des Reifens kommt – oder irgendwo entlang einer Kante näher an die Scheibe, die zwischen einer Ecke auf dem Reifen
 * und einer äußeren schräg steht. Gibt die Lage zur Nummer einer Ecke zurück.
 */
function scheibeVor(hoehen, kanten, breit, reifen, aussen) {
  const stufe = hoehen.map((y) => Math.round(y * 1e4));
  const ys = [...new Set(stufe)].sort((a, b) => a - b);
  const vor = ys.map((y) => breit(y / 1e4) + RADSPIEL > reifen);
  const paare = kanten.map(([a, b]) => [ys.indexOf(stufe[a]), ys.indexOf(stufe[b])]).filter(([i, j]) => i !== j);
  /** Bleibt die Kante von der Höhe i (auf dem Reifen) zur Höhe j überall vor dem Blech? */
  const frei = (i, j) => {
    const xj = vor[j] ? aussen : reifen;
    for (let k = 1; k < 8; k++) if (breit((ys[i] + ((ys[j] - ys[i]) * k) / 8) / 1e4) + RADSPIEL > reifen + ((xj - reifen) * k) / 8) return false;
    return true;
  };
  for (let nochmal = true; nochmal; ) {
    nochmal = false;
    for (const [a, b] of paare) {
      for (const [i, j] of [[a, b], [b, a]]) if (!vor[i] && !frei(i, j)) vor[i] = nochmal = true;
    }
  }
  return (ecke) => (vor[ys.indexOf(stufe[ecke])] ? aussen : reifen);
}

class Netz {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.uv = [];
    this.lage = [];
    // Lage dessen, was gerade gebaut wird: 0 Grund, 1 aufgesetzt (auf), −1 zurückgesetzt (hinter); LAGE_STUFEN
    this.oben = 0;
    this.felder = [];
    this.haeute = [];
  }

  ecke(q, teil) {
    this.pos.push(q.p.x, q.p.y, q.p.z);
    this.nor.push(q.n.x, q.n.y, q.n.z);
    this.uv.push((teil + 0.5) / SPALTEN, 0.5 / ZEILEN);
    this.lage.push(this.oben);
  }

  /**
   * Was bau() baut, ist aufgesetzt: Es liegt dicht über einer anderen Fläche des Netzes und rückt in der Tiefe des
   * Bilds zum Auge (LAGE_STUFEN). Nur für Flächen, die nichts anderes dicht vor sich haben – was aufgesetzt ist,
   * scheint durch alles, was weniger als diese Stufen vor ihm liegt.
   */
  auf(bau) {
    return this.inLage(1, bau);
  }

  /**
   * Was bau() baut, ist zurückgesetzt: eine Wand, vor der andere Flächen des Netzes enden (die Stirnwand des
   * Kofferaufbaus hinter dem Fahrerhaus). Sie rückt in der Tiefe des Bilds vom Auge weg, damit an der Kante gewinnt,
   * was vor ihr steht. Nur für Flächen, hinter denen nichts liegt, was man sehen könnte.
   */
  hinter(bau) {
    return this.inLage(-1, bau);
  }

  inLage(lage, bau) {
    const vorher = this.oben;
    this.oben = lage;
    const aus = bau();
    this.oben = vorher;
    return aus;
  }

  /** Dreieck; außen ist, wohin die Normalen seiner Ecken zeigen (die Wicklung richtet sich danach). */
  dreieck(a, b, c, teil) {
    _g.crossVectors(_e1.subVectors(b.p, a.p), _e2.subVectors(c.p, a.p));
    // (ohne Fläche: wo ein Querschnitt zu einem Strich zusammenfällt, etwa der Bug des flachen Sportwagens)
    if (_g.lengthSq() < 1e-14) return;
    const aussen = _g.x * (a.n.x + b.n.x + c.n.x) + _g.y * (a.n.y + b.n.y + c.n.y) + _g.z * (a.n.z + b.n.z + c.n.z);
    this.ecke(a, teil);
    this.ecke(aussen < 0 ? c : b, teil);
    this.ecke(aussen < 0 ? b : c, teil);
  }

  /**
   * Haut einer Loft-Form zwischen den Querschnitten an den Stellen us, jeder mit den Ringpunkten ring (Grad);
   * geschlossen: Der Ring schließt sich (sonst bleibt er zwischen dem letzten und dem ersten Punkt offen). u0, u1:
   * Enden der Form. teilVon(i, k): Spalte der Fläche zwischen den Stellen i und i + 1 hinter dem Ringpunkt k. Die
   * Ecken liegen auf der wahren Fläche, ihre Normalen sind je Zelle angepasst (zellNormalen): An den Grenzen der
   * Zellen entstehen dadurch Kanten im Licht, zusätzliche Dreiecke nicht. Gibt die Querschnitte zurück (Punkte mit
   * der Normale der wahren Fläche dort, für Deckel und Platten). name: wie die Haut im Prüfstand heißt (der misst,
   * wie weit sie zwischen ihren Querschnitten von der wahren Fläche abweicht: hautAbweichung). aufVon(i, k): Diese
   * Zelle ist aufgesetzt (auf), die anderen nicht.
   */
  hautVon(name, shape, us, ring, u0, u1, geschlossen, teilVon, aufVon = null) {
    this.haeute.push({ name, shape, us, ring });
    const ringe = us.map((u) => querschnitt(shape, u, ring, u0, u1, geschlossen));
    const n = ring.length;
    const vorher = this.oben;
    for (let i = 0; i < us.length - 1; i++) {
      for (let k = 0; k < (geschlossen ? n : n - 1); k++) {
        const k1 = (k + 1) % n;
        const teil = teilVon(i, k);
        if (aufVon) this.oben = aufVon(i, k) ? 1 : 0;
        const [n00, n10, n01, n11] = zellNormalen(shape, us[i], us[i + 1], ring[k], ring[k1] + (k1 ? 0 : 360), u0, u1);
        const A = { p: ringe[i][k].p, n: n00 };
        const B = { p: ringe[i][k1].p, n: n10 };
        const C = { p: ringe[i + 1][k].p, n: n01 };
        const D = { p: ringe[i + 1][k1].p, n: n11 };
        // (gleiche Diagonale wie loft.js)
        this.dreieck(A, B, C, teil);
        this.dreieck(B, D, C, teil);
      }
    }
    this.oben = vorher;
    return ringe;
  }

  /** Ebene Fläche (gewölbter Umriss, als Fächer) mit einer Normale. */
  flach(punkte, n, teil) {
    const e = punkte.map((p) => ({ p, n }));
    for (let i = 1; i < e.length - 1; i++) this.dreieck(e[0], e[i], e[i + 1], teil);
  }

  /**
   * Deckel einer Haut, soweit ihn eine andere Form nicht verdeckt: vom Vieleck punkte (ein Querschnitt, alle Punkte in
   * einer Ebene quer zum Wagen) der Teil über dem Umriss unter ([[x, y], …], der Querschnitt der anderen Form in
   * derselben Ebene); neben dem Umriss bleibt der Deckel ganz. Was unter dem Umriss läge, steckt in der anderen Form:
   * Aus der Nähe sähe man es nicht, in der Ferne, wo die Tiefe des Bilds beide nicht mehr trennt, flimmerte es durch
   * sie hindurch. Die Ecken des Deckels auf seinem eigenen Rand bleiben, wo sie sind (keine neuen Ecken auf den Kanten
   * der Haut); neue entstehen nur entlang des Schnitts. Gibt die Zahl der Dreiecke zurück.
   */
  deckelUeber(punkte, unter, n, teil) {
    const z = punkte[0].z;
    const vorher = this.pos.length;
    for (const rand of ueberDem(punkte.map((p) => [p.x, p.y]), unter)) {
      const v2 = rand.map(([x, y]) => new THREE.Vector2(x, y));
      const ecke = (q) => ({ p: V3(q.x, q.y, z), n });
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v2, [])) this.dreieck(ecke(v2[i]), ecke(v2[j]), ecke(v2[k]), teil);
    }
    return (this.pos.length - vorher) / 9;
  }

  /**
   * Platte in der Ebene z mit ausgesparten Feldern: umriss [[x, y], …], felder [{ name, pts: [[x, y], …], teil }].
   * Die Felder liegen in der Platte, nicht darüber (kein Flimmern in der Ferne). Ein Feld, das nicht ganz in den
   * Umriss passt, rückt in kleinen Schritten zur Mitte; passt es auch dann nicht oder träfe es ein anderes, fällt es
   * weg (der Prüfstand verlangt, dass bei den Fahrzeugen des Spiels alle da sind).
   * links: { anteil, teil } teilt ein Feld aus rechteck(): Sein linker Teil (bei kleinem x, so viel von der Breite)
   * liegt in einer anderen Spalte. An der Trennlinie hat der Rand des Felds oben und unten je eine Ecke, einen
   * Zehntelmillimeter nach innen gerückt: So bekommt auch die Platte dort Ecken (ein Punkt genau auf der Kante fiele
   * beim Zerlegen weg, und an der Naht könnten Bildpunkte offen bleiben).
   */
  platte(umriss, z, n, teil, felder) {
    const mitte = [umriss.reduce((a, q) => a + q[0], 0) / umriss.length, umriss.reduce((a, q) => a + q[1], 0) / umriss.length];
    const gesetzt = [];
    for (const f of felder) {
      let pts = f.pts;
      let ok = false;
      for (let schritt = 0; schritt <= 60 && !ok; schritt++) {
        if (schritt) {
          const c = [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];
          const d = Math.hypot(mitte[0] - c[0], mitte[1] - c[1]) || 1;
          pts = pts.map(([x, y]) => [x + ((mitte[0] - c[0]) / d) * 0.005, y + ((mitte[1] - c[1]) / d) * 0.005]);
        }
        ok = pts.every(([x, y]) => innen(umriss, x, y, 0.006));
      }
      if (!ok || gesetzt.some((g) => trifft(g.pts, pts, 0.006))) continue;
      // Rand des Lochs und die Stücke, aus denen das Feld besteht (meist eins)
      let rand = pts;
      let stuecke = [{ pts, teil: f.teil }];
      if (f.links) {
        const [a, b, c, d] = pts;
        const xm = a[0] + (b[0] - a[0]) * f.links.anteil;
        const unten = [xm, a[1] + 1e-4];
        const oben = [xm, d[1] - 1e-4];
        rand = [a, unten, b, c, oben, d];
        stuecke = [{ pts: [a, unten, oben, d], teil: f.links.teil }, { pts: [unten, b, c, oben], teil: f.teil }];
      }
      gesetzt.push({ pts, rand, stuecke });
      this.felder.push(f.name);
    }
    const v2 = (q) => new THREE.Vector2(q[0], q[1]);
    const kontur = umriss.map(v2);
    const loecher = gesetzt.map((f) => f.rand.map(v2));
    const alle = kontur.concat(...loecher);
    const ecke = (q) => ({ p: V3(q.x, q.y, z), n });
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(kontur, loecher)) this.dreieck(ecke(alle[i]), ecke(alle[j]), ecke(alle[k]), teil);
    for (const f of gesetzt) {
      for (const st of f.stuecke) {
        const pts = st.pts.map(v2);
        for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts, [])) this.dreieck(ecke(pts[i]), ecke(pts[j]), ecke(pts[k]), st.teil);
      }
    }
  }

  /**
   * Flächen eines Quaders: welche aus l (−x), r (+x), v (−z, vorn), h (+z, hinten), o (oben), u (unten). rx: um
   * seine Mitte um die Querachse gedreht (Bogenmaß, wie loft.js boxAt).
   */
  kasten(x0, x1, y0, y1, z0, z1, teil, welche, rx = 0) {
    const F = {
      l: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], SEITE[-1]],
      r: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], SEITE[1]],
      v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], VORN],
      h: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], HINTEN],
      o: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], OBEN],
      u: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], UNTEN],
    };
    const c = Math.cos(rx);
    const s = Math.sin(rx);
    const ym = (y0 + y1) / 2;
    const zm = (z0 + z1) / 2;
    const dreh = (x, y, z) => V3(x, ym + (y - ym) * c - (z - zm) * s, zm + (y - ym) * s + (z - zm) * c);
    for (const f of welche) {
      const n = F[f][4];
      this.flach(F[f].slice(0, 4).map((q) => dreh(q[0], q[1], q[2])), rx ? V3(n.x, n.y * c - n.z * s, n.y * s + n.z * c) : n, teil);
    }
  }

  /**
   * Walze vom Radius r als Prisma mit dem Querschnitt walzenUmriss (ein Achteck von der Fläche des Kreises; rund: ein
   * Zwölfeck). achse 'x': quer zum Wagen (Reifen), 'z': längs (Tank); von, bis: ihre Enden auf dieser Achse; h: Höhe
   * ihrer Mitte, q: ihre Mitte auf der anderen waagrechten Achse. boden: beim Achteck auch die Seite zum Boden hin
   * (ein Reifen steht darauf, dort fehlt sie). deckel: Enden mit Deckel, aus 'von' und 'bis'.
   */
  walze(achse, von, bis, h, q, r, teil, { boden = true, deckel = [], rund = false } = {}) {
    const quer = achse === 'x';
    const E = walzenUmriss(Math.PI * r * r, r, rund);
    const n = E.length;
    const ecke = (k, wo) => {
      const [c, s, nc, ns] = E[k % n];
      return quer ? { p: V3(wo, h + s, q + c), n: V3(0, ns, nc) } : { p: V3(q + c, h + s, wo), n: V3(nc, ns, 0) };
    };
    for (let k = 0; k < n; k++) {
      // (Achteck, k = 5: die Seite zwischen 247,5° und 292,5°, zum Boden)
      if (!rund && k === 5 && !boden) continue;
      const [A, B, C, D] = [ecke(k, von), ecke(k + 1, von), ecke(k, bis), ecke(k + 1, bis)];
      this.dreieck(A, B, C, teil);
      this.dreieck(B, D, C, teil);
    }
    for (const d of deckel) {
      const wo = d === 'von' ? von : bis;
      // (nach außen: vom anderen Ende weg)
      const aus = (d === 'von' ? von - bis : bis - von) > 0 ? 1 : -1;
      this.flach(Array.from({ length: n }, (_, k) => ecke(k, wo).p), quer ? SEITE[aus] : aus > 0 ? HINTEN : VORN, teil);
    }
  }

  /**
   * Reifen des Rads der Seite s (±1) als Walze von xi bis xa (walze; rund: Zwölfeck), Mitte bei zc, steht auf dem
   * Boden, innen mit Deckel: von vorn, von hinten und schräg unter dem Wagen hindurch ist er so zu sehen wie der runde
   * der Nahform – unter dem Wagen in ganzer Breite, darüber der Streifen, um den er seitlich über die Flanke
   * hinaussteht (beim Auto wenige Zentimeter; was innerhalb der Karosserie liegt, verdeckt ihre Haut, beim Sattelzug
   * steht das Rad frei unter dem Rahmen). Außen schließt ihn die Scheibe des Rads (rad).
   */
  reifen(s, zc, r, xi, xa, rund = false) {
    const hoch = -Math.min(...walzenUmriss(Math.PI * r * r, r, rund).map((e) => e[1]));
    this.walze('x', s * xi, s * xa, hoch, zc, r, TEIL.reifen, { boden: false, deckel: ['von'], rund });
  }

  /**
   * Rad von der Seite s (±1): eine Scheibe mit dem Umriss umriss (Ecken [längs, Höhe] über dem Boden in der
   * Reihenfolge von walzenUmriss: radUmriss, radlaufUmriss), Mitte bei zc, in der Farbe ring; darin die Felge von der
   * Fläche ihrer Scheibe (Radius kFelge mal r) um die Radmitte, in der Farbe felge – ein Vieleck mit halb so vielen
   * Ecken, jede zwischen zwei Ecken des Umrisses (Quadrat beim Auto, Sechseck beim Sattelzug; rund: Der Umriss ist
   * ein Zwölfeck mit einer Ecke oben). Auf 200 m ist das Rad eines Autos zweieinhalb Bildpunkte groß: Die helle Mitte
   * im dunklen Ring bleibt zu sehen, ihre Form nicht.
   * x: Lage der Scheibe quer zum Wagen – eine Zahl (eben) oder eine Funktion, die aus den Höhen aller Ecken und den
   * Kanten zwischen ihnen die Lage je Ecke macht (scheibeVor; die Ecken der Felge zählen hinter denen des Umrisses).
   */
  rad(s, x, zc, umriss, r, ring, felge, kFelge, rund = false) {
    const n = SEITE[s];
    const N = umriss.length;
    const m = N / 2;
    const Rf = kFelge * r * Math.sqrt((2 * Math.PI) / (m * Math.sin((2 * Math.PI) / m)));
    // Ecken [längs, Höhe]: erst die des Umrisses, dann die der Felge
    const Q = umriss.concat(Array.from({ length: m }, (_, j) => {
      // (in der Richtung zwischen zwei Ecken des Umrisses, wie walzenUmriss sie zählt)
      const w = (rund ? 0 : Math.PI / 8) + ((2 * j + 0.5) * 2 * Math.PI) / N;
      return [Rf * Math.cos(w), r + Rf * Math.sin(w)];
    }));
    const D = [];
    for (let k = 1; k < m - 1; k++) D.push([N, N + k, N + k + 1, felge]);
    for (let j = 0; j < m; j++) {
      const [a, b, c] = [2 * j, 2 * j + 1, (2 * j + 2) % N];
      D.push([a, b, N + j, ring], [N + j, b, c, ring], [N + j, c, N + ((j + 1) % m), ring]);
    }
    const xVon = typeof x === 'function' ? x(Q.map((e) => e[1]), D.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]])) : () => x;
    const E = Q.map(([c, y], i) => ({ p: V3(s * xVon(i), y, zc + c), n }));
    for (const [a, b, c, teil] of D) this.dreieck(E[a], E[b], E[c], teil);
  }

  fertig() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('lage', new THREE.Float32BufferAttribute(this.lage, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    g.userData.felder = this.felder;
    g.userData.haeute = this.haeute;
    return g;
  }
}

/** Liegt (x, y) im Vieleck und mindestens rand von jeder Kante entfernt? */
function innen(poly, x, y, rand) {
  let drin = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
    if (rand > 0 && abstand(x, y, poly[i], poly[j]) < rand) return false;
  }
  return drin;
}

/** Abstand des Punkts (x, y) von der Strecke a–b. */
function abstand(x, y, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy);
}

/** Kommen sich zwei Vielecke näher als rand (oder liegt eins im anderen)? */
function trifft(a, b, rand) {
  const kreuzt = (p, q, r, s) => {
    const o = (u, v, w) => Math.sign((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]));
    return o(p, q, r) !== o(p, q, s) && o(r, s, p) !== o(r, s, q);
  };
  for (let i = 0; i < a.length; i++) {
    const p = a[i];
    const q = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) {
      const r = b[j];
      const s = b[(j + 1) % b.length];
      if (kreuzt(p, q, r, s)) return true;
      if (Math.min(abstand(p[0], p[1], r, s), abstand(r[0], r[1], p, q)) < rand) return true;
    }
  }
  return innen(b, a[0][0], a[0][1], 0) || innen(a, b[0][0], b[0][1], 0);
}

const rechteck = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Unter- und Oberkante des Vielecks poly ([[x, y], …]) an der Stelle x: [unten, oben]; null, wo es nicht hinreicht. */
function spanne(poly, x) {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (xi > x === xj > x) continue;
    const y = yi + ((x - xi) * (yj - yi)) / (xj - xi);
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return hi < lo ? null : [lo, hi];
}

/**
 * Der Teil des Vielecks poly ([[x, y], …], an jeder Stelle x eine Unter- und eine Oberkante), der über der Oberkante
 * des Vielecks unter liegt (neben unter: alles): eine Liste von Umrissen, meist einer, keiner, wenn nichts übersteht.
 * Gerechnet in senkrechten Streifen zwischen den Ecken beider Vielecke: Darin sind alle Kanten gerade, und die untere
 * Grenze des Rests ist die höhere von poly-unten und unter-oben. Ecken hat der Umriss nur, wo eine seiner beiden
 * Grenzen knickt; die auf dem Rand von poly sind dessen Ecken selbst.
 */
function ueberDem(poly, unter) {
  const EPS = 1e-7;
  const x0 = Math.min(...poly.map((q) => q[0]));
  const x1 = Math.max(...poly.map((q) => q[0]));
  const xs = [...new Set([...poly, ...unter].map((q) => q[0]).filter((x) => x >= x0 && x <= x1))].sort((a, b) => a - b);
  // Streifen [xa, xb] mit unterer (l) und oberer Grenze (u) an beiden Enden; eigen: Die untere Grenze ist die von poly
  const streifen = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const [xa, xb] = [xs[i], xs[i + 1]];
    if (xb - xa < EPS) continue;
    // (zwei Stellen im Inneren: Dort trifft die Senkrechte keine Ecke; aus ihnen die Geraden bis zu den Enden)
    const [p1, p2] = [spanne(poly, xa + (xb - xa) / 3), spanne(poly, xa + ((xb - xa) * 2) / 3)];
    const [q1, q2] = [spanne(unter, xa + (xb - xa) / 3), spanne(unter, xa + ((xb - xa) * 2) / 3)];
    if (!p1 || !p2) continue;
    const enden = (f1, f2) => [2 * f1 - f2, 2 * f2 - f1];
    const lo = enden(p1[0], p2[0]);
    const hi = enden(p1[1], p2[1]);
    const dach = q1 && q2 ? enden(q1[1], q2[1]) : null;
    // Stellen (Anteil 0 … 1), an denen die Oberkante von unter eine der beiden Kanten von poly kreuzt
    const t = [0, 1];
    if (dach) {
      for (const kante of [lo, hi]) {
        const [a, b] = [dach[0] - kante[0], dach[1] - kante[1]];
        if (a > EPS !== b > EPS && Math.abs(a - b) > EPS) {
          const k = a / (a - b);
          if (k > 1e-6 && k < 1 - 1e-6) t.push(k);
        }
      }
      t.sort((a, b) => a - b);
    }
    for (let j = 0; j < t.length - 1; j++) {
      const bei = (kante, k) => kante[0] + (kante[1] - kante[0]) * k;
      const m = (t[j] + t[j + 1]) / 2;
      const eigen = !dach || bei(lo, m) >= bei(dach, m);
      const l = eigen ? lo : dach;
      if (bei(hi, m) - bei(l, m) < EPS) continue;
      const x = (k) => xa + (xb - xa) * k;
      streifen.push({ xa: x(t[j]), xb: x(t[j + 1]), la: bei(l, t[j]), lb: bei(l, t[j + 1]), ua: bei(hi, t[j]), ub: bei(hi, t[j + 1]), eigen });
    }
  }
  /** Eine Höhe auf dem Rand von poly: die seiner Ecke an dieser Stelle, wenn dort eine liegt. */
  const fest = (x, y) => {
    for (const q of poly) if (q[0] === x && Math.abs(q[1] - y) < 1e-9) return q[1];
    return y;
  };
  /** Knickt die Grenze zwischen den Streifen a und b (l: die untere, sonst die obere)? */
  const knick = (a, b, l) => {
    if (l && a.eigen !== b.eigen) return true;
    const [ya, ym, yb] = l ? [a.la, a.lb, b.lb] : [a.ua, a.ub, b.ub];
    return Math.abs(ym - (ya + ((yb - ya) * (a.xb - a.xa)) / (b.xb - a.xa))) > 1e-9;
  };
  // Zusammenhängende Streifen zu Umrissen: untere Grenze von links nach rechts, obere zurück
  const umrisse = [];
  for (let i = 0; i < streifen.length; ) {
    let j = i;
    while (j + 1 < streifen.length && Math.abs(streifen[j + 1].xa - streifen[j].xb) < EPS && streifen[j].ub - streifen[j].lb > EPS) j++;
    const S = streifen.slice(i, j + 1);
    const unten = [[S[0].xa, S[0].eigen ? fest(S[0].xa, S[0].la) : S[0].la]];
    const oben = [[S[0].xa, fest(S[0].xa, S[0].ua)]];
    S.forEach((s, k) => {
      const letzter = k === S.length - 1;
      if (letzter || knick(s, S[k + 1], true)) unten.push([s.xb, s.eigen || (!letzter && S[k + 1].eigen) ? fest(s.xb, s.lb) : s.lb]);
      if (letzter || knick(s, S[k + 1], false)) oben.push([s.xb, fest(s.xb, s.ub)]);
    });
    const rand = [...unten, ...oben.reverse()].filter((q, k, alle) => {
      const v = alle[(k + alle.length - 1) % alle.length];
      return Math.hypot(q[0] - v[0], q[1] - v[1]) > EPS;
    });
    if (rand.length >= 3) umrisse.push(rand);
    i = j + 1;
  }
  return umrisse;
}

/** Halbe Breite der wahren Fläche einer Loft-Form an der Stelle u in der Höhe y (0, wo sie dort nicht hinreicht). */
function breiteIn(shape, u, y) {
  // (rechte Hälfte des Rings, −90° bis 90°: Die Höhe wächst mit dem Winkel)
  let lo = -Math.PI / 2;
  let hi = Math.PI / 2;
  if (y <= loftPoint(shape, u, lo, _t).y || y >= loftPoint(shape, u, hi, _t).y) return 0;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (loftPoint(shape, u, m, _t).y < y) lo = m;
    else hi = m;
  }
  return loftPoint(shape, u, (lo + hi) / 2, _t).x;
}

/**
 * Punkt der wahren Fläche einer Loft-Form an der Stelle u beim Ringwinkel grad, mit ihrer Normale dort (nach außen).
 * u0, u1: Enden der Form (die Steigung längs wird nur innerhalb genommen).
 */
function hautPunkt(shape, u, grad, u0, u1) {
  const phi = (grad * Math.PI) / 180;
  const h = 1e-3;
  const p = loftPoint(shape, u, phi, new THREE.Vector3());
  loftPoint(shape, Math.min(u1, u + h), phi, _du).sub(loftPoint(shape, Math.max(u0, u - h), phi, _t));
  loftPoint(shape, u, phi + h, _dp).sub(loftPoint(shape, u, phi - h, _t));
  const n = new THREE.Vector3().crossVectors(_du, _dp);
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  if (n.lengthSq() < 1e-18) n.set(c, s, 0);
  n.normalize();
  if (n.x * c + n.y * s < 0) n.negate();
  return { p, n };
}

/**
 * Querschnitt einer Loft-Form an der Stelle u als Vieleck durch die Ringpunkte ring (Grad), flächentreu: Lägen die
 * Ecken auf der wahren Linie, verliefe jede Sehne innerhalb der Rundung, und der Umriss wäre ringsum zu klein (der
 * Karosserie eines Autos fehlten in ihrer Mitte 2,7 % ihres Querschnitts, an den Rundungen 2 bis 3 cm). Jede
 * Ecke rückt deshalb um ein Drittel der Pfeilhöhen ihrer beiden Sehnen nach außen: Die Sehnen schneiden die wahre
 * Linie dann so, dass außen so viel dazukommt, wie innen fehlt. Die Normalen bleiben die der wahren Fläche.
 */
function querschnitt(shape, u, ring, u0, u1, geschlossen) {
  const Q = ring.map((grad) => hautPunkt(shape, u, grad, u0, u1));
  const n = ring.length;
  const schub = new Array(n).fill(0);
  for (let k = 0; k < (geschlossen ? n : n - 1); k++) {
    const k1 = (k + 1) % n;
    const [mitte] = sehnenWinkel(shape, u, ring[k], ring[k1] + (k1 ? 0 : 360), [0.5]);
    const a = Q[k].p;
    const b = Q[k1].p;
    const m = loftPoint(shape, u, (mitte * Math.PI) / 180, _t);
    // Pfeilhöhe: Abstand der wahren Linie von der Sehne, nach außen gezählt (außen: wohin die Normalen zeigen)
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    const l = Math.hypot(sx, sy);
    if (l < 1e-6) continue;
    const aussen = Math.sign(-sy * (Q[k].n.x + Q[k1].n.x) + sx * (Q[k].n.y + Q[k1].n.y)) || 1;
    const pfeil = (aussen * (-sy * (m.x - a.x) + sx * (m.y - a.y))) / l;
    schub[k] += pfeil / 3;
    schub[k1] += pfeil / 3;
  }
  Q.forEach((q, k) => {
    const l = Math.hypot(q.n.x, q.n.y);
    if (l > 1e-6) q.p.set(q.p.x + (q.n.x / l) * schub[k], q.p.y + (q.n.y / l) * schub[k], q.p.z);
  });
  return Q;
}

/**
 * Umriss ([[x, y], …]) einer Haut der Fernform mit geschlossenem Ring (Netz.hautVon) an der Stelle u zwischen zwei
 * ihrer Querschnitte us: der Schnitt durch ihre Dreiecke – je Zelle der Punkt auf der Kante von Ring zu Ring und der
 * auf ihrer Diagonale.
 */
function hautSchnitt(shape, us, ring, u0, u1, u) {
  let i = 0;
  while (i < us.length - 2 && us[i + 1] < u) i++;
  const t = Math.min(1, Math.max(0, (u - us[i]) / (us[i + 1] - us[i])));
  const A = querschnitt(shape, us[i], ring, u0, u1, true);
  const B = querschnitt(shape, us[i + 1], ring, u0, u1, true);
  const aus = [];
  for (let k = 0; k < ring.length; k++) {
    const k1 = (k + 1) % ring.length;
    aus.push([A[k].p.x + (B[k].p.x - A[k].p.x) * t, A[k].p.y + (B[k].p.y - A[k].p.y) * t]);
    // (Diagonale der Zelle: von der Ecke k + 1 des vorderen Rings zur Ecke k des hinteren, Netz.hautVon)
    aus.push([A[k1].p.x + (B[k].p.x - A[k1].p.x) * t, A[k1].p.y + (B[k].p.y - A[k1].p.y) * t]);
  }
  return aus;
}

// Normalen einer Zelle der Haut. Eine Zelle liegt zwischen zwei Querschnitten und zwei Ringpunkten und besteht aus
// zwei Dreiecken; die Grafikkarte mischt die Normalen der Ecken geradlinig über jedes Dreieck. Nähme man an den Ecken
// die Normalen der wahren Fläche, stimmte das Licht nur dort: Wo die wahre Fläche erst eben läuft und dann knickt,
// verteilte sich der Knick über die ganze Zelle, und die spiegelnde Heckscheibe zeigte ein anderes Stück Himmel als
// die der Nahform (im Mittel 9° bis 15° daneben). Stattdessen: die wahre Normale an 4 × 4 Stellen der Zelle nehmen
// und die vier Ecknormalen suchen, deren Mischung diese 16 am besten trifft (kleinste Quadrate).
const PROBEN = [0.125, 0.375, 0.625, 0.875];
/** Anteile der vier Ecken (00, 10, 01, 11; erste Stelle: längs des Rings, zweite: von Querschnitt zu Querschnitt). */
const eckAnteile = (a, b) => (a + b <= 1 ? [1 - a - b, a, b, 0] : [0, 1 - b, 1 - a, a + b - 1]);
/** Ausgleich: AUSGLEICH[Probe][Ecke], die Ecknormale ist die Summe der wahren Normalen mal diesen Zahlen. */
const AUSGLEICH = (() => {
  const A = [];
  for (const b of PROBEN) for (const a of PROBEN) A.push(eckAnteile(a, b));
  const M = new THREE.Matrix4();
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) M.elements[j * 4 + i] = A.reduce((sum, w) => sum + w[i] * w[j], 0);
  M.invert();
  return A.map((w) => [0, 1, 2, 3].map((c) => [0, 1, 2, 3].reduce((sum, j) => sum + M.elements[j * 4 + c] * w[j], 0)));
})();

/**
 * Ringwinkel (Grad) zwischen gA und gB, deren Punkte auf dem Querschnitt bei u die Sehne vom ersten zum letzten in
 * den Anteilen anteile teilen. Gleiche Schritte im Winkel lägen falsch: Der Querschnitt ist ein gerundetes Rechteck,
 * auf seinen geraden Seiten ändert sich der Winkel kaum, in den Ecken fast nur er.
 */
function sehnenWinkel(shape, u, gA, gB, anteile = PROBEN) {
  const fA = (gA * Math.PI) / 180;
  const fB = (gB * Math.PI) / 180;
  const p0 = loftPoint(shape, u, fA, new THREE.Vector3());
  const sehne = loftPoint(shape, u, fB, new THREE.Vector3()).sub(p0);
  const l2 = sehne.lengthSq();
  return anteile.map((a) => {
    // (Querschnitt zu einem Punkt zusammengefallen)
    if (l2 < 1e-10) return gA + (gB - gA) * a;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 30; i++) {
      const mitte = (lo + hi) / 2;
      if (loftPoint(shape, u, fA + (fB - fA) * mitte, _t).sub(p0).dot(sehne) / l2 < a) lo = mitte;
      else hi = mitte;
    }
    return gA + ((gB - gA) * (lo + hi)) / 2;
  });
}

/**
 * Die vier Ecknormalen der Zelle zwischen den Stellen uA und uB und den Ringwinkeln gA und gB (Grad), in der
 * Reihenfolge (uA, gA), (uA, gB), (uB, gA), (uB, gB).
 */
function zellNormalen(shape, uA, uB, gA, gB, u0, u1) {
  const ecken = [V3(0, 0, 0), V3(0, 0, 0), V3(0, 0, 0), V3(0, 0, 0)];
  let probe = 0;
  for (const b of PROBEN) {
    const u = uA + (uB - uA) * b;
    for (const grad of sehnenWinkel(shape, u, gA, gB)) {
      const { n } = hautPunkt(shape, u, grad, u0, u1);
      const w = AUSGLEICH[probe++];
      for (let c = 0; c < 4; c++) ecken[c].addScaledVector(n, w[c]);
    }
  }
  // (ohne Richtung, wo sich die Normalen der Zelle aufheben: dann die der wahren Fläche an dieser Ecke)
  return ecken.map((n, c) => (n.lengthSq() > 1e-6 ? n.normalize() : hautPunkt(shape, c < 2 ? uA : uB, c % 2 ? gB : gA, u0, u1).n));
}

/**
 * Wie weit eine Haut (Netz.hautVon: { shape, us, ring }) zwischen ihren Querschnitten von der wahren Fläche abweicht:
 * Sie verbindet die Ringpunkte zweier Querschnitte geradlinig, die wahre Fläche wölbt sich dazwischen (die Kurven der
 * Baupläne schwingen zwischen ihren Stützpunkten über, die Breite bleibt lange gleich und fällt dann zum Heck). Gibt
 * den größten Abstand in der Ebene des Querschnitts zurück (m) und wo er liegt. Für den Prüfstand: Fernen Verkehr
 * sieht man längs dieser Linien, jeder Zentimeter verschiebt dort den Umriss.
 */
export function hautAbweichung({ shape, us, ring }) {
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const m = new THREE.Vector3();
  let max = 0;
  let wo = null;
  for (let i = 0; i < us.length - 1; i++) {
    for (const grad of ring) {
      const phi = (grad * Math.PI) / 180;
      loftPoint(shape, us[i], phi, a);
      loftPoint(shape, us[i + 1], phi, b);
      for (let j = 1; j < 24; j++) {
        const t = j / 24;
        const u = us[i] + (us[i + 1] - us[i]) * t;
        loftPoint(shape, u, phi, m);
        const d = Math.hypot(a.x + (b.x - a.x) * t - m.x, a.y + (b.y - a.y) * t - m.y);
        if (d > max) [max, wo] = [d, { u, grad }];
      }
    }
  }
  return { max, wo };
}

// Mehr als ein Achtel Bildpunkt an der Schwelle (2,5 cm auf 200 m) soll keine Haut zwischen zwei Querschnitten von
// der wahren Fläche abweichen
export const GENAU = 0.025;

/**
 * Die Stellen us, ergänzt um Querschnitte, bis die Haut zwischen von und bis nirgends mehr als GENAU von der wahren
 * Fläche abweicht (hautAbweichung): Solange ein Abschnitt darüber liegt, bekommt der schlechteste an seiner
 * schlechtesten Stelle einen Querschnitt dazu. Die Stellen in us sind die, an denen der Bauplan etwas Festes hat
 * (Lippen, Scheinwerfer, Dachkanten, Knicke der Kurven); was sich dazwischen wölbt, findet die Regel selbst – auch
 * dann noch, wenn jemand einen Bauplan ändert.
 */
function verfeinert(shape, us, ring, von = us[0], bis = us[us.length - 1]) {
  const aus = us.slice();
  for (let rest = 24; rest > 0; rest--) {
    let schlecht = null;
    for (let i = 0; i < aus.length - 1; i++) {
      if (aus[i] < von - 1e-9 || aus[i + 1] > bis + 1e-9) continue;
      const a = hautAbweichung({ shape, us: [aus[i], aus[i + 1]], ring });
      if (a.max > GENAU && (!schlecht || a.max > schlecht.max)) schlecht = { ...a, i };
    }
    if (!schlecht) break;
    aus.splice(schlecht.i + 1, 0, schlecht.wo.u);
  }
  return aus;
}

// Ringpunkte der Karosserie (Grad; −90 unten, 0 rechts, 90 oben): größte Breite (0°, 180°) und Dachmitte genau,
// −24° ist die Oberkante der dunklen Lippe, am vorderen Eck liegen zwei auf dem unteren und dem oberen Rand der Linse
// des Scheinwerfers (17° und 40°)
const LINSE_GRAD = SCHEINWERFER.linse.phi.map((p) => (p * 180) / Math.PI);
const RING = [-90, -58, -24, 0, LINSE_GRAD[0], LINSE_GRAD[1], ECK_OBEN, 90, 180 - ECK_OBEN, 180 - LINSE_GRAD[1], 180 - LINSE_GRAD[0], 180, 204, 238];
const LIPPE = new Set([0, 1, 12, 13]);
// Zellen des vorderen Ecks (hinter welchem Ringpunkt): unter der Linse, die Linse, über ihr
const ECK_UNTEN = new Set([3, 10]);
const ECK_LINSE = new Set([4, 9]);
const ECK_UEBER = new Set([5, 8]);
// Glaskuppel: offen, beginnt unter der Gürtellinie im Blech; 24,5° ist die Kante des Dachs in Wagenfarbe, 57° die
// Rundung der Dachkante (ohne sie wäre das Dach der Pkw von hinten ein Zelt: zwischen Kante und Scheitel bis 6 cm
// unter der wahren Linie, mit ihr höchstens 1,4 cm)
const GLASRING = [-60, -30, 0, 24.5, 57, 90, 123, 155.5, 180, 210, 240];
const DACH = new Set([3, 4, 5, 6]);
// Kofferaufbau und Alkoven (fast Quader mit runden Kanten): je Ecke drei Punkte. Mit einem einzigen bei 45° war die
// Seite zwischen Ecke und Mitte bis zu 7 cm zu schmal – ein Drittel Bildpunkt entlang der ganzen hellen Wand
const KASTENRING = [-90, -65, -45, -25, 0, 25, 45, 65, 90, 115, 135, 155, 180, 205, 225, 245];
// Zellen des Alkovens über seinen unteren Rundungen (hinter welchem Ringpunkt): Seiten, obere Rundungen, Oberseite
const ALKOVEN_OBEN = (k) => k >= 3 && k <= 12;
// Dachkappe über dem Fahrerhaus des Transporters (8,5 cm flach); ihre Oberseite: die Zellen hinter 30° und 90°
const KAPPENRING = [-90, -30, 0, 30, 90, 150, 180, 210];
const KAPPE_OBEN = new Set([3, 4]);

/**
 * Querschnitt-Stellen des Dachs zwischen seinem Anfang u0 und seinem Ende u1: beide Enden und dazwischen die Scheitel
 * der Dachlinie in der vorderen und in der hinteren Hälfte (wo die Oberkante der Glaskuppel am höchsten ist). Liegt
 * ein Scheitel am Rand seiner Hälfte (die Linie hat dort keinen Buckel) oder dicht an einer anderen Stelle, fällt er
 * weg.
 */
function dachStellen(glass, u0, u1) {
  const mitte = (u0 + u1) / 2;
  const scheitel = (a, b) => {
    let best = a;
    for (let i = 0; i <= 64; i++) {
      const u = a + ((b - a) * i) / 64;
      if (glass.t(u) > glass.t(best)) best = u;
    }
    return best;
  };
  const us = [u0];
  for (const u of [scheitel(u0, mitte), scheitel(mitte, u1)]) if (u - us[us.length - 1] > 0.1 && u1 - u > 0.1) us.push(u);
  // (keine Buckel: ein Querschnitt in der Mitte, wie gehabt)
  if (us.length === 1) us.push(mitte);
  us.push(u1);
  return us;
}

/**
 * Fernform eines Autos aus seinem Bauplan (models/vehicles.js carGeometry: fern):
 * { p: Maße (CAR_TYPES), body: Karosserie ohne Radläufe, glass: Glaskuppel, gU0, gEnd: ihre Enden, dach: Anfang und
 *   Ende des Dachs in Wagenfarbe auf der Glaskuppel (null beim Kastenwagen), tailX, tailY: Mitte der Rückleuchten,
 *   plateY: Höhe des Kennzeichens, kasten, alkoven, kappe: Aufbauten und Dachkappe des Fahrerhauses (oder null),
 *   einlass: Lufteinlass vor der Stirnfläche { breit, hoch, y: Höhe seiner Mitte } }.
 */
export function autoFern(F) {
  const { p, body, glass, gU0, gEnd } = F;
  const { L, hood, ws, ce, half, wr, axles } = p;
  const box = p.rear === 'box';
  const N = new Netz();
  const xy = (ring) => ring.map((q) => [q.p.x, q.p.y]);
  const z = (u) => u - L / 2;

  // Wo zwei Flächen dicht hintereinander liegen und dieselbe Richtung haben, trennt sie die Tiefe des Bilds in der
  // Ferne nicht mehr (LAGE_STUFEN). Dreierlei hält das Bild dort ruhig:
  // - Was auf einer anderen Fläche liegt, ist aufgesetzt (N.auf) und rückt in der Tiefe zum Auge: die Scheiben der
  //   Räder vor dem Blech, die Dachkappe und der Alkoven über der Glaskuppel, der Lufteinlass des Sportwagens.
  // - Was in einer anderen Form steckt, fällt weg, wo das ohne Aufwand geht: Die Deckel der Glaskuppel und der
  //   Dachkappe enden am Umriss dessen, was vor ihnen liegt (N.deckelUeber).
  // - Im Übrigen ist das Netz von innen nach außen gebaut: Fallen zwei Flächen des Grunds in denselben Schritt der
  //   Tiefe, bleibt meist stehen, was später gezeichnet wird. Also erst die Reifen (über ihnen liegt das Blech), dann
  //   die Scheiben, die Karosserie, die Aufbauten, zuletzt die Scheiben der Räder.
  // tools/fernverkehr-test.mjs rechnet das Bild jeder Fernform mit so grober Tiefe, in beiden ungünstigen Fällen (die
  // spätere Fläche gewinnt, die spätere verliert) und ohne je eine Gruppe aufgesetzter Flächen als Gegenprobe.
  for (const a of axles) for (const s of [-1, 1]) N.reifen(s, z(a), wr, half - 0.24, half - 0.02);

  // Querschnitt-Stellen der Karosserie (was sie bedeuten: unten, wo ihre Haut gebaut wird) – schon hier, weil die
  // Deckel der Glaskuppel an ihrem Umriss enden
  const us = verfeinert(body, [0, SCHEINWERFER.linse.u[0], BUG_RUND, BUG_LIPPE, 0.4, hood, L - 0.9, L - 0.3, L - 0.18, L - 0.06, L], RING, BUG_LIPPE, L - 0.18);
  const rumpf = (u) => hautSchnitt(body, us, RING, 0, L, u);

  // Glaskuppel, beim Pkw mit dem Dach in Wagenfarbe zwischen Frontscheibe und Heckscheibe. Das Dach beginnt und
  // endet, wo das der Nahform es tut (F.dach). Dazwischen läuft die Dachlinie der Nahform nicht gerade: Ihre Kurve
  // steigt hinter der Frontscheibe und vor der Heckscheibe über die Dachmitte, bei Kombi und SUV je 2 cm (curve1
  // schwingt zwischen seinen Stützpunkten über). Die Fernform hat an diesen beiden Scheiteln eigene Querschnitte: Von
  // hinten und von vorn sieht man den höchsten als hellen Bogen über der Scheibe, von der Seite beide als Dachlinie.
  // Beim Kastenwagen reicht die Kuppel bis zum Aufbau, über ihr liegt die Dachkappe oder der Alkoven.
  // Dazwischen wieder, was die Wölbung verlangt (verfeinert): Die Frontscheibe des Kastenwagens etwa steht in der
  // Mitte 10 bis 12 cm über der Geraden von der Haube zur Dachkante.
  // (Kastenwagen: Kuppel und Dachkappe enden an der Stirnwand des Aufbaus – was dahinter im Aufbau steckte, schiene
  // durch die zurückgesetzte Wand)
  const wand = box ? F.kasten.u0 : null;
  const gus = verfeinert(glass, box ? [gU0, ws, wand] : [gU0, ...dachStellen(glass, F.dach[0], F.dach[1]), ce], GLASRING);
  const imDach = (i) => !box && gus[i] > F.dach[0] - 1e-9 && gus[i + 1] < F.dach[1] + 1e-9;
  const glas = N.hautVon('glas', glass, gus, GLASRING, gU0, gEnd, false, (i, k) => (imDach(i) && DACH.has(k) ? TEIL.lack : TEIL.glas));
  // Deckel der Kuppel: nur, was über die Karosserie hinausragt. Vorn beginnt die Kuppel unter der Haube, hinten
  // endet sie beim Pkw im Heck (beim Kastenwagen im Aufbau, ohne Deckel); der Rest steckte im Blech – der hintere
  // Deckel des Kombis 2 bis 8 cm vor der Rundung seines Hecks, wo die Tiefe des Bilds ab 300 m nicht mehr überall
  // trennt.
  N.auf(() => {
    N.deckelUeber(glas[0].map((q) => q.p), rumpf(gU0), VORN, TEIL.glas);
    if (!box) N.deckelUeber(glas[glas.length - 1].map((q) => q.p), rumpf(gEnd), HINTEN, TEIL.glas);
  });

  // Karosserie: Bug, Ende seiner Rundung, Ende der Lippe, volle Breite fast erreicht, Haube, Beginn der Verjüngung
  // zum Heck, Beginn des Anstiegs am Unterboden, Beginn der hinteren Lippe, Beginn der Rundung des Hecks, Heck. Fernen
  // Verkehr sieht man fast immer von hinten oder von vorn, also längs dieser Stellen: Was zwischen zwei Querschnitten
  // geradlinig verbunden statt gewölbt ist, verschiebt dort den Umriss. Die Rundungen an Bug und Heck (je 6 cm) sind
  // die Oberkante des Wagens unter den Scheiben (ohne den Querschnitt am Beginn der hinteren Rundung fiele das Heck
  // schon ab der Lippe schräg ab, seine Oberkante läge bis 8 cm zu tief); die Breite ist zwischen 0,9 m hinter dem
  // Bug und 0,9 m vor dem Heck gleich (ohne den Querschnitt bei 0,4 m wäre die Flanke der Pkw dort 1,5 bis 3 cm zu
  // schmal, ohne den bei L − 0,9 m die aller Typen 2 bis 2,6 cm).
  // Bei L − 0,3 m beginnt der Unterboden zum Heck hin zu steigen. Ohne diesen Querschnitt war er ab L − 0,9 m eine
  // einzige flache Rampe: Von hinten sieht man sie unter sehr flachem Winkel, dann spiegelt sie den hellen Horizont –
  // unter dem Heck eines dunklen Wagens stand ein heller Streifen.
  // Dazu vorn der Anfang der Linse des Scheinwerfers (SCHEINWERFER): Mit den beiden Ringpunkten auf ihren Rändern ist
  // sie eine eigene Zelle der Haut, vor und hinter dem Ende der Rundung.
  // Zwischen der vorderen und der hinteren Lippe kommen dazu, wo sich die Form sonst mehr als GENAU von der geraden
  // Verbindung entfernte (verfeinert): Die Oberkante etwa steigt hinter der Haube 3 bis 6 cm über die Gerade zum Heck.
  // (Die Stellen us stehen oben, bei der Glaskuppel.)
  const letzter = us.length - 1;
  const ringe = N.hautVon('karosserie', body, us, RING, 0, L, true, (i, k) => {
    const vorn = i < 3;
    if ((vorn || i >= letzter - 2) && LIPPE.has(k)) return TEIL.lippe;
    if (!vorn) return TEIL.lack;
    if (ECK_LINSE.has(k)) return [TEIL.rahmenVorn, TEIL.linse, TEIL.lampe][i];
    return i === 0 ? TEIL.lack : ECK_UNTEN.has(k) ? TEIL.rahmenUnten : ECK_UEBER.has(k) ? TEIL.rahmenOben : TEIL.lack;
  });
  // Stirnfläche mit dem Lufteinlass als Feld. Beim flachen Sportwagen ist sie nur ein Strich: Dort steht der Einlass
  // wie bei der Nahform frei davor.
  const E = F.einlass;
  const einlass = rechteck(-E.breit / 2, E.breit / 2, E.y - E.hoch / 2, E.y + E.hoch / 2);
  N.platte(xy(ringe[0]), z(0), VORN, TEIL.lack, [{ name: 'einlass', pts: einlass, teil: TEIL.einlass }]);
  if (!N.felder.includes('einlass')) {
    N.auf(() => N.flach(einlass.map(([x, y]) => V3(x, y, z(0) - 0.006)), VORN, TEIL.einlass));
    N.felder.push('einlass');
  }
  N.platte(xy(ringe[letzter]), z(L), HINTEN, TEIL.lack, [
    { name: 'licht-links', pts: rechteck(-F.tailX - 0.15, -F.tailX + 0.15, F.tailY - 0.06, F.tailY + 0.06), teil: TEIL.licht },
    { name: 'licht-rechts', pts: rechteck(F.tailX - 0.15, F.tailX + 0.15, F.tailY - 0.06, F.tailY + 0.06), teil: TEIL.licht },
    { name: 'schild', pts: rechteck(-0.26, 0.26, F.plateY - 0.056, F.plateY + 0.056), teil: TEIL.schild, links: SCHILD_LINKS },
  ]);

  let kastenUmriss = null;
  if (F.kasten) {
    const K = F.kasten;
    // Der Aufbau ist so breit wie der Wagen und wird wie er auf den letzten 0,9 m schmaler, erst kaum, ab L − 0,3 m
    // schnell. Mit nur seinen beiden Enden als Querschnitten wäre die Wand eine Ebene von vorn bis hinten und davor
    // bis 8 cm zu schmal: Von hinten fehlte dem Transporter an jeder Kante gut ein Drittel Bildpunkt (am fertigen
    // Stand nachgemessen, tools/fernverkehr-mess.mjs, dunkler Lack auf 200 m von hinten: bis 64 von 255 daneben und
    // drei Bildpunkte über 32; mit den Querschnitten 15 und keiner).
    const kus = verfeinert(K, [K.u0, L - 0.9, L - 0.3, K.u1], KASTENRING);
    const aus = N.hautVon('kasten', K, kus, KASTENRING, K.u0, K.u1, true, () => TEIL.lack);
    // Stirnwand: Vor ihr enden die Glaskuppel und die Dachkappe, man sieht von ihr nur einen Rahmen von wenigen
    // Zentimetern um das Fahrerhaus. Schräg von vorn liegt die Wand der Kuppel dicht vor diesem Rahmen; die Stirnwand
    // ist zurückgesetzt, damit dort die Kuppel gewinnt (ohne das stand im ungünstigen Fall ein heller Streifen auf
    // der Seitenscheibe).
    N.hinter(() => N.flach(aus[0].map((q) => q.p), VORN, TEIL.lack));
    N.flach(aus[aus.length - 1].map((q) => q.p), HINTEN, TEIL.lack);
    kastenUmriss = (u) => hautSchnitt(K, kus, KASTENRING, K.u0, K.u1, u);
  }
  if (F.alkoven) {
    // Alkoven: Er umschließt den oberen Teil der Glaskuppel und reicht 20 cm in den Aufbau; ihre Seiten und das Dach
    // des Aufbaus liegen wenige Zentimeter unter seinen. Seiten und Oberseite sind deshalb aufgesetzt (ALKOVEN_OBEN),
    // vor ihnen liegt nichts. Die Unterseite und die unteren Rundungen sind Grund: Vor ihnen stehen die Frontscheibe
    // und die Seitenscheiben (aufgesetzt schienen sie durch deren oberen Rand).
    // Hinten ragt er an den oberen Ecken über den Aufbau hinaus (der ist dort stärker gerundet): Von seinem hinteren
    // Deckel bleibt dieser Rand – ohne ihn sah man von hinten in den Alkoven hinein.
    const A = F.alkoven;
    const aus = N.hautVon('alkoven', A, verfeinert(A, [A.u0, 1.2, A.u1], KASTENRING), KASTENRING, A.u0, A.u1, true, () => TEIL.lack, (i, k) => ALKOVEN_OBEN(k));
    N.flach(aus[0].map((q) => q.p), VORN, TEIL.lack);
    N.deckelUeber(aus[aus.length - 1].map((q) => q.p), kastenUmriss(A.u1), HINTEN, TEIL.lack);
  }
  if (F.kappe) {
    // Dachkappe des Fahrerhauses: eine flache Platte über der Glaskuppel (ihre Stirnseite ist von vorn der helle
    // Streifen über der Frontscheibe); hinten endet sie an der Stirnwand des Aufbaus.
    // Ihre Oberseite (zwischen den Ringpunkten 30° und 150°) liegt in der Wagenmitte dicht über der Haut der Kuppel:
    // Sie ist aufgesetzt. Von der Stirnseite bleibt, was über den Querschnitt der Kuppel an ihrem Anfang hinausragt
    // (der Rest steckte hinter der Scheibe und schien in der Ferne durch sie hindurch). Unterseite und Seiten sind
    // Grund: Außen stehen sie frei über der Kuppel, innen verschwinden sie in ihr.
    // Feiner ist hier nicht besser: Ein eigener Querschnitt der Kuppel am Anfang der Kappe und ein feinerer Umriss für
    // die Unterkante der Stirnseite brachten nachgemessen nichts (tools/fernverkehr-mess.mjs, 200 m, weißer Lack,
    // zehn Blicke: größter Bildpunkt 55 statt 48, sieben Bildpunkte über 32 statt sechs; nur von vorn 25 statt 26).
    const K = F.kappe;
    const aus = N.hautVon('kappe', K, verfeinert(K, [K.u0, ws, wand], KAPPENRING), KAPPENRING, K.u0, K.u1, true, () => TEIL.lack, (i, k) => KAPPE_OBEN.has(k));
    N.auf(() => N.deckelUeber(aus[0].map((q) => q.p), xy(querschnitt(glass, K.u0, GLASRING, gU0, gEnd, false)), VORN, TEIL.lack));
  }

  // Außenspiegel: nur die Flächen nach vorn und nach hinten (von der Seite sind sie 6 cm schmal)
  const uSp = hood + 0.25;
  for (const s of [-1, 1]) {
    const [xa, xb] = [s * (half - 0.045), s * (half + 0.105)].sort((a, b) => a - b);
    N.kasten(xa, xb, p.belt + 0.0275, p.belt + 0.1125, z(uSp) - 0.03, z(uSp) + 0.03, TEIL.lippe, 'vh');
  }

  // Räder. Von der Seite ist ein Rad ein dunkler Fleck mit heller Mitte: der Reifen, über ihm der Radlauf, neben ihm
  // das Radhaus bis hinunter zum Unterboden (radlaufUmriss), darin die Felge. Die Scheibe mit diesem Umriss liegt, wo
  // es geht, auf der Flanke des Reifens (2 cm hinter der breitesten Stelle des Wagens) wie Reifen und Radhaus der
  // Nahform, und nur dort 3 cm vor der breitesten Stelle, wo die Haut der Karosserie sie sonst verdeckte (scheibeVor:
  // Die Haut hat keinen Radlauf, um die Höhe ihrer größten Breite steht sie vor dem Reifen). Von vorn und von hinten
  // sieht man den Reifen als Walze, wo er wirklich steht (oben: N.reifen).
  // Zuerst stand die ganze Scheibe 3 cm vor der breitesten Stelle, also 5 cm vor dem Reifen, und war ein
  // gleichmäßiges Achteck von der Fläche des Flecks: Schräg von hinten und von vorn ragte sie unten als dunkle Kante
  // neben den Wagen, und von der Seite war der Fleck je Seite gut 2 cm schmaler als der Radlauf (beim Sportwagen
  // mit seinem engen Radlauf 0,6 cm).
  const rArch = p.arch ?? wr + 0.07;
  for (const a of axles) {
    const umriss = radlaufUmriss(wr, rArch, body.b(a));
    const weit = Math.max(...umriss.map((e) => Math.abs(e[0])));
    // (halbe Breite der Karosserie in der Höhe y, wo das Rad steht: die größte über seine Länge)
    const breit = (y) => Math.max(...[-1, -0.5, 0, 0.5, 1].map((d) => breiteIn(body, a + d * weit, y)));
    const x = (hoehen, kanten) => scheibeVor(hoehen, kanten, breit, half - 0.02, half + 0.03);
    // (aufgesetzt: Die Scheibe liegt dicht vor der Haut der Karosserie, an der engsten Stelle 1,9 cm)
    for (const s of [-1, 1]) N.auf(() => N.rad(s, x, z(a), umriss, wr, TEIL.rad, TEIL.felge, 0.62));
  }
  return N.fertig();
}

// Ringpunkte des Fahrerhauses (fast ein Quader; zwischen 0° und 30° wölbt sich die Wand, 8° hält sie in der Breite)
const KABINENRING = [-90, -65, -45, -25, 0, 8, 30, 60, 90, 120, 150, 172, 180, 205, 225, 245];

/**
 * Fernform des Sattelzugs ohne Plane: Fahrerhaus, Fahrgestell, Räder, Leuchten (models/vehicles.js truckGeometry:
 * fern = { kabine: Form des Fahrerhauses, u1: sein Ende, raeder: [[u, Radius, Breite], …], L }). Die Maße der
 * Anbauteile stehen hier wie dort; der Prüfstand hält beide Formen gegeneinander.
 */
export function lkwFern(F) {
  const { kabine, u1, raeder, L } = F;
  const N = new Netz();
  const z = (u) => u - L / 2;
  // Reihenfolge im Netz: von innen nach außen, was auf etwas liegt, nach dem, worauf es liegt; und was dicht vor
  // einer anderen Fläche liegt, ist aufgesetzt (N.auf; siehe autoFern): die Frontscheibe, die Außenseiten der
  // Seitenfenster und des Seitenschutzes, die Stirnseiten der Sonnenblende und des Stoßfängers. Reifen zuerst: Hinter
  // den letzten liegt der Unterfahrschutz
  for (const [u, r, breit] of raeder) for (const s of [-1, 1]) N.reifen(s, z(u), r, 1.23 - breit, 1.23, true);
  // (0,25 und 1,25: zwischen ihnen liegen die Seitenfenster; dazu, was die Rundung der Stirn verlangt)
  const us = verfeinert(kabine, [0, 0.25, 1.25, u1], KABINENRING);
  const ringe = N.hautVon('fahrerhaus', kabine, us, KABINENRING, 0, u1, true, () => TEIL.lack);
  // Front: Grill (um die Scheinwerfer ausgespart) und Scheinwerfer als Felder
  N.platte(ringe[0].map((q) => [q.p.x, q.p.y]), z(0), VORN, TEIL.lack, [
    { name: 'lampe-links', pts: rechteck(-1.0, -0.7, 1.19, 1.31), teil: TEIL.lkwLampe },
    { name: 'lampe-rechts', pts: rechteck(0.7, 1.0, 1.19, 1.31), teil: TEIL.lkwLampe },
    {
      name: 'grill',
      pts: [[-0.85, 1.15], [0.85, 1.15], [0.85, 1.18], [0.69, 1.18], [0.69, 1.32], [0.85, 1.32], [0.85, 2.05], [-0.85, 2.05], [-0.85, 1.32], [-0.69, 1.32], [-0.69, 1.18], [-0.85, 1.18]],
      teil: TEIL.lkwGrill,
    },
  ]);
  // Die Frontscheibe steht wie bei der Nahform als flacher, leicht geneigter Kasten vor der Front, seine Vorderseite
  // unten 5 cm und oben 12 cm vor ihr: Schräg von vorn verdeckt sie deshalb ein Stück mehr von der Kante des
  // Fahrerhauses als ein Feld in der Front. Sie ist nach der Front gebaut und aufgesetzt: Ab rund 480 m ist ein
  // Schritt der Tiefe größer als ihr kleinster Abstand zur Front, ab 700 m größer als ihr größter – dann entschiede
  // sonst die Rundung der Tiefe, ob man die Scheibe sieht oder ein Fahrerhaus in einer Fläche Wagenfarbe
  // (aufgesetzt ist die Fläche nach vorn; die schmalen Seiten stehen quer zur Front und brauchen es nicht)
  N.auf(() => N.kasten(-1.0, 1.0, 2.195, 3.245, z(0) - 0.085, z(0) - 0.035, TEIL.lkwGlas, 'v', -0.06));
  N.kasten(-1.0, 1.0, 2.195, 3.245, z(0) - 0.085, z(0) - 0.035, TEIL.lkwGlas, 'lr', -0.06);
  N.flach(ringe[ringe.length - 1].map((q) => q.p), HINTEN, TEIL.lack);
  // Stoßfänger: auch seine Rückseite (von hinten sieht man sie unter dem ganzen Zug hindurch neben dem Rahmen). Seine
  // Stirnseite ist aufgesetzt: Sie steht 1 cm vor dem unteren Rand der Front
  N.auf(() => N.kasten(-1.15, 1.15, 0.575, 0.925, z(-0.01), z(0.11), TEIL.lkwStoss, 'v'));
  N.kasten(-1.15, 1.15, 0.575, 0.925, z(-0.01), z(0.11), TEIL.lkwStoss, 'lrh');
  // Sonnenblende: nach hinten geneigt wie die der Nahform, von vorn sieht man deshalb auch ihre Unterseite
  // (aufgesetzt ist nur ihre Stirnseite, in der Wagenmitte 16 bis 20 cm vor der Stirn des Fahrerhauses: Ober- und
  // Unterseite laufen hinten in seine Rundung und schienen sonst durch sie hindurch)
  N.auf(() => N.kasten(-0.9, 0.9, 3.34, 3.46, z(0.05) - 0.175, z(0.05) + 0.175, TEIL.lkwBlende, 'v', 0.25));
  N.kasten(-0.9, 0.9, 3.34, 3.46, z(0.05) - 0.175, z(0.05) + 0.175, TEIL.lkwBlende, 'oulr', 0.25);
  // Spiegel: stehen seitlich über den Auflieger hinaus (von hinten und von vorn zu sehen). Daneben die Seitenfenster:
  // flache Kästen wie bei der Nahform, die gut 2 cm aus der Wand stehen (oben, wo sie sich neigt, 7 cm) – ihre
  // Außenseite und ihre Stirnseiten (von vorn und von hinten der dunkle Strich an der Kante des Fahrerhauses neben
  // dem Spiegel). Als Zellen der Haut wären sie schiefe Vierecke, weil das Fahrerhaus nach vorn niedriger wird, mit
  // den Ecken neben denen der Nahform.
  for (const s of [-1, 1]) {
    // (die Spiegel bleiben Grund: Aufgesetzt schiene der der abgewandten Seite in der Ferne durch die Ecke des
    // Fahrerhauses, hinter der er schräg von vorn gut einen halben Meter zurückliegt. Vor dem Fenster der eigenen Seite
    // verliert er dafür in der Ferne gegen dessen aufgesetzte Außenseite – dunkel auf dunkel)
    N.kasten(s < 0 ? -1.42 : 1.34, s < 0 ? -1.34 : 1.42, 2.325, 2.875, z(0.55) - 0.03, z(0.55) + 0.03, TEIL.lippe, 'vh');
    N.auf(() => N.kasten(s < 0 ? -1.275 : 1.235, s < 0 ? -1.235 : 1.275, 2.325, 3.175, z(0.25), z(1.25), TEIL.lkwGlas, s < 0 ? 'l' : 'r'));
    N.kasten(s < 0 ? -1.275 : 1.235, s < 0 ? -1.235 : 1.275, 2.325, 3.175, z(0.25), z(1.25), TEIL.lkwGlas, 'vh');
  }
  // Rahmen: auch seine Enden (von hinten sieht man ihn unter dem Auflieger zwischen den Rädern, von vorn unter dem
  // Fahrerhaus)
  N.kasten(-0.5, 0.5, 0.555, 1.005, z(0.6), z(5.8), TEIL.lkwRahmen, 'lrvh');
  // Tanks: liegende Walzen, mit beiden Deckeln (schräg von vorn und von hinten sieht man sie hell zwischen den Rädern)
  for (const s of [-1, 1]) N.walze('z', z(2.6), z(3.8), 0.75, s * 0.95, 0.3, TEIL.lkwTank, { deckel: ['von', 'bis'] });
  // Auflieger-Rahmen: Seiten, die Stirnseite (schräg von vorn sieht man sie dunkel in der Lücke zwischen Fahrerhaus
  // und Plane) und das Heck mit Leuchten und Kennzeichen
  N.kasten(-1.2, 1.2, 0.97, 1.27, z(2.9), z(L), TEIL.lkwTraeger, 'lrv');
  N.platte(rechteck(-1.2, 1.2, 0.97, 1.27), z(L), HINTEN, TEIL.lkwTraeger, [
    { name: 'licht-links', pts: rechteck(-1.15, -0.75, 0.98, 1.12), teil: TEIL.licht },
    { name: 'licht-rechts', pts: rechteck(0.75, 1.15, 0.98, 1.12), teil: TEIL.licht },
    { name: 'schild', pts: rechteck(-0.26, 0.26, 1.064, 1.176), teil: TEIL.schild, links: SCHILD_LINKS },
  ]);
  // Seitenschutz: zwei Bretter, nach dem Rahmen des Aufliegers (ihre obere Hälfte liegt 6,5 cm vor seiner Seite).
  // Auch ihre Innenseiten: Schräg von hinten und von vorn sieht man unter dem Zug hindurch auf das Brett der anderen
  // Seite. Ohne die Innenseite steht dort der helle Dunst der Ferne (am fertigen Stand nachgemessen, 200 m: schräg
  // von hinten bis 46 von 255 daneben, schräg von vorn bis 62; mit ihr 19 und 22)
  for (const s of [-1, 1]) {
    N.auf(() => N.kasten(s * 1.24 - 0.025, s * 1.24 + 0.025, 0.75, 1.15, z(5.57), z(12.67), TEIL.lkwSchutz, s < 0 ? 'l' : 'r'));
    N.kasten(s * 1.24 - 0.025, s * 1.24 + 0.025, 0.75, 1.15, z(5.57), z(12.67), TEIL.lkwSchutz, s < 0 ? 'rvh' : 'lvh');
  }
  N.kasten(-1.2, 1.2, 0.525, 0.675, z(16.39), z(16.51), TEIL.lkwSchutz, 'hlr'); // Unterfahrschutz
  // Räder: rund (walzenUmriss), die Scheibe bündig auf dem Reifen (1 cm davor sah man schräg von hinten am Rand in die
  // offene Walze)
  for (const [u, r] of raeder) for (const s of [-1, 1]) N.rad(s, 1.23, z(u), radUmriss(Math.PI * r * r, r, true), r, TEIL.reifen, TEIL.lkwFelge, 0.6, true);
  return N.fertig();
}

/**
 * Plane des Sattelzugs für die Ferne aus dem Quader der Nahform (BoxGeometry in der Reihenfolge +x, −x, +y, −y, +z,
 * −z): zwei Gruppen statt drei. Gruppe 0 (Material der Seiten): beide Seiten, dazu Dach und Stirnwand, deren
 * Textur-Koordinaten auf einen Fleck des einfarbigen Planengrunds zusammenfallen (links oben zwischen zwei Falten,
 * über der Schrift: Bildpunkt 32, 8 von 1024 × 256, textures.js trailerTexture); Gruppe 1: das Heckportal. Der Boden
 * fehlt (dicht darunter liegt der Rahmen). index: der Index des Quaders in seiner ursprünglichen Reihenfolge (je
 * Seite sechs Einträge).
 */
export function planeFern(quader, index) {
  const g = new THREE.BufferGeometry();
  const uv = quader.attributes.uv.clone();
  // (je Seite vier Ecken: 8–11 Dach, 20–23 Stirnwand)
  for (const i of [8, 9, 10, 11, 20, 21, 22, 23]) uv.setXY(i, 32.5 / 1024, 1 - 8.5 / 256);
  g.setAttribute('position', quader.attributes.position);
  g.setAttribute('normal', quader.attributes.normal);
  g.setAttribute('uv', uv);
  g.setIndex(seiten(index, [0, 1, 2, 5, 4]));
  g.addGroup(0, 24, 0);
  g.addGroup(24, 6, 1);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/** Aus dem Index eines Quaders (je Seite sechs Einträge) die genannten Seiten in dieser Reihenfolge. */
export function seiten(index, welche) {
  return welche.flatMap((f) => Array.from(index.slice(f * 6, f * 6 + 6)));
}

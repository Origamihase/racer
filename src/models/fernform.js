// Material der Autos (die Netze dazu: models/autobau.js).
//
// Jeder Pkw und der Sattelzug ohne seine Plane sind in jeder Form ein einziges Netz mit einem Material: Die Farbe jeder
// Fläche kommt aus einer kleinen Palette (eine Textur, 64 × 256 Bildpunkte). Jede Fläche zeigt mit ihrer
// Textur-Koordinate auf eine Spalte (TEIL), jede Wagenfarbe hat zwei Zeilen (Rücklicht, Bremslicht). Weitere Zeilen
// tragen, wo es leuchtet (mit und ohne Bremse) und wie rau und wie metallisch jedes Teil ist. Alle Autos teilen
// sich damit ein Shader-Programm und eine Textur; Bremsen wechselt nur das Material (nächste Zeile). Nachts leuchten
// dazu die Scheinwerfer (Grün in den Zeilen der Leuchten).
// Stehende Wagen (world/kit/standwagen.js) nehmen dieselbe Palette, je Farbe eine eigene Zeile: Lichter aus.
// Verkehr steht bis rund 1.300 m vor dem Wagen in der Welt, und die Tiefe des Bilds löst dort nur noch 40 cm auf. Wo
// zwei Flächen dicht hintereinander liegen (Kennzeichen und Leuchten vor dem Blech, Räder vor dem Radhaus), trägt die
// vordere eine Lage (Attribut lage, LAGE_STUFEN): Das Material rückt sie in der Tiefe zum Auge, im Bild bleibt sie, wo
// sie ist. Dasselbe Attribut trägt den Schatten jeder Ecke und die Achse der Räder (mitLage). Dazu die Plane des
// Sattelzugs für die Ferne (planeFern). Geprüft in tools/fernverkehr-test.mjs und tools/autobau-test.mjs.
import * as THREE from 'three';
import { W, METALL_MAX, REGENLICHT_GLSL } from '../curve.js';
import { LACK as FARBE, PAL } from '../world/kit/palette.js';

/** Spalten der Palette (eine je Teil); eine Textur-Koordinate u gehört zur Spalte u · SPALTEN − 0,5. */
export const SPALTEN = 64;
const ZEILEN = 256;
const STAND = 128; // ab dieser Zeile die stehenden Wagen
const MASKE_AUS = ZEILEN - 4; // Zeile: Es leuchtet nichts (stehende Wagen)
const MASKE_BREMS = ZEILEN - 3; // Zeile: wo es beim Bremsen leuchtet
const MASKE = ZEILEN - 2; // Zeile: wo es sonst leuchtet
const WERTE = ZEILEN - 1; // Zeile: Rauheit (Grün) und Metall (Blau, in Teilen von METALL_MAX)
/** So viele Wagenfarben fasst die Palette (je zwei Zeilen); wer darüber hinaus käme, behielte die Nahform. */
export const FARBEN_MAX = STAND / 2;
/** So viele Farben fasst sie für stehende Wagen (je eine Zeile). */
export const STAND_MAX = MASKE_AUS - STAND;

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
const RAHMEN = lin(0x16181b);
const CHROM = lin(0xc9ced6);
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
// Blech und Kleinteile: Rauheit und Metall. Der Lack spiegelt den Himmel klar genug, dass man die Wölbung von Haube und
// Flanke liest (bis zum 23.12.2026 Rauheit 0,36: ein stumpfer Schimmer), und bleibt matter als das Spielerauto
const LACK = { r: 0.24, m: 0.24 };
const KLEIN = { r: 0.6, m: 0.15 };
const GLANZ = { r: 0.12, m: METALL_MAX };
/** Was man durch getöntes Glas sieht: die Farbe f, zum Anteil k aus dem Glas davor. */
const hinterGlas = (f, k = 0.5) => misch([[GLAS, k], [lin(f), 1 - k]]);
// Wer im Wagen sitzt, hängt an der Lackfarbe (Zeile der Palette): Kleidung, Haut und Haare am Steuer, und ob jemand
// daneben sitzt. Ist der Platz leer, haben alle Teile der zweiten Figur die Farbe des Sitzes.
const KLEIDUNG = [PAL.roof[4], PAL.door[0], PAL.gold, PAL.grass[2], PAL.wall[6], PAL.door[2], PAL.door[1], PAL.marine];
const HAUT = [0xe8b898, 0xd9a583, 0xb97f5a, 0xefc6a6, 0x8a5a3e];
const HAAR = [PAL.walnut, PAL.ink, PAL.wood, PAL.granite, PAL.trunk, PAL.timber];
const SITZ = 0x0d1016;
/** Lackfarbe der Polizei (Silber). In ihrem Wagen sitzen zwei in Uniform. */
export const POLIZEI_LACK = 0xd9dde2;
/** Aus einer Liste nach der Lackfarbe wählen (n: der wievielte Griff). */
const nachLack = (z, liste, n) => liste[(Math.imul((z.farbe ?? 0) ^ (n * 0x9e3779b9), 0x85ebca6b) >>> 11) % liste.length];
const jemand = (z) => z.farbe === POLIZEI_LACK || nachLack(z, [true, false, true, false, false], 7);
// Haaransatz unter der Dienstmütze und ihr Schirm.
const haar = (z, n) => (z.farbe === POLIZEI_LACK ? PAL.ink : nachLack(z, HAAR, n));
const kleidung = (z, n) => (z.farbe === POLIZEI_LACK ? PAL.marine : nachLack(z, KLEIDUNG, n));
// Fahrer und Beifahrer teilen sich das Netz. Auch die Lichtpunkte der Augen verschwinden mit dem Beifahrer.
const insassen = (name, f) => [
  [name, { insasse: true, f: (z) => f(z, 0), ...GLANZ }],
  [name + '2', { insasse: true, f: (z) => (jemand(z) ? f(z, 3) : hinterGlas(SITZ, 0.35)), ...GLANZ }],
];
// Radhaus und Unterboden: fast schwarz, zwischen der Farbe der Reifen und der eines Radhauses im Schatten
const RING_RAD = { reifen: 0.7, haus: 0.3 };

/**
 * Spalten der Palette: f Farbe (fest oder aus der Zeile: Wagenfarbe lack, Bremslicht an?), r Rauheit, m Metall,
 * licht: Anteil, mit dem es rot leuchtet, [mit dem Rücklicht, beim Bremsen], vorn: leuchtet nachts (Scheinwerfer),
 * nachts: leuchtet nachts in der eigenen Farbe (Seitenleuchten).
 */
const TEILE = [
  ['lack', { f: (z) => z.lack, ...LACK }],
  ['glas', { f: () => GLAS, r: 0.12, m: METALL_MAX }],
  ['rad', { f: () => misch([[REIFEN, RING_RAD.reifen], [RADHAUS, RING_RAD.haus]]), r: RING_RAD.reifen * KLEIN.r + RING_RAD.haus * 0.85, m: RING_RAD.reifen * KLEIN.m }],
  ['felge', { f: () => FELGE, ...KLEIN }],
  ['reifen', { f: () => REIFEN, r: 0.95, m: 0 }],
  ['lippe', { f: () => LIPPE_F, ...KLEIN }],
  ['linse', { f: () => LINSE, ...KLEIN, vorn: true }],
  ['einlass', { f: () => EINLASS, ...KLEIN }],
  ['licht', { f: (z) => lin(z.brems ? 0x5a0a0a : 0x2a0505), r: 0.3, m: 0, licht: [1, 1] }],
  ['schild', { f: () => SCHILD, r: 0.6, m: 0 }],
  ['schildFeld', { f: () => SCHILD_FELD, r: 0.6, m: 0 }],
  // Lack im Schatten über dem Schweller, der helle Himmelsreflex oben in den Scheiben, dunkle Fensterrahmen und
  // B-Säulen, Blinkerglas
  ['lackTief', { f: (z) => z.lack.map((v) => v * 0.7), ...LACK }],
  ['glasHell', { f: () => misch([[GLAS, 0.62], [lin(0x9fb6cc), 0.38]]), r: 0.12, m: METALL_MAX }],
  ['rahmen', { f: () => RAHMEN, r: 0.85, m: 0 }],
  // (Wischer: etwas bläulich, neutrales Schwarz sähe auf dem dunkelblauen Glas braun aus)
  ['wischer', { f: () => lin(SITZ), r: 0.55, m: 0 }],
  ['blinker', { f: () => lin(0xd98a2b), r: 0.3, m: 0 }],
  // Polizei (Paket B7): blaues Band über die Flanken und der Neonstreifen darüber, wie die frühere Lackierung
  ['polizeiBlau', { f: () => lin(0x1b4ea3), ...LACK }],
  ['polizeiGelb', { f: () => lin(0xd7e64a), ...LACK }],
  // Feinheiten der Nahform (23.12.2026, models/karosserie.js): Fugen zwischen Türen und Hauben (dunkler Lack statt
  // Schwarz, sonst flimmern sie), Zierleisten und Auspuff, das rote Glas um die Leuchten, was nur beim Bremsen
  // leuchtet, Tagfahrlicht, die Mulde der Felge, und hinter den Scheiben: Sitze, Gesicht, Haare und Kleidung
  ['fuge', { f: (z) => z.lack.map((v) => v * 0.3 + 0.002), r: 0.6, m: 0 }],
  ['chrom', { f: () => CHROM, r: 0.2, m: METALL_MAX }],
  // (Das Glas glimmt mit: Die Bänder des Rücklichts sind zwei Zentimeter schmal. Ohne das Glas darum gäben sie nur ein
  // Viertel des Lichts, und auf 100 m sähe man sie nachts kaum)
  ['lichtGlas', { f: () => lin(0x6e1114), r: 0.14, m: 0.1, licht: [0.45, 0.5] }],
  ['bremse', { f: (z) => lin(z.brems ? 0x8a0a0a : 0x4a0d0f), r: 0.14, m: 0, licht: [0, 1] }],
  ['tagfahr', { f: () => lin(0xf6fafe), r: 0.3, m: 0, vorn: true }],
  ['felgeTief', { f: () => lin(PAL.ink), ...KLEIN }],
  ['sitz', { f: () => hinterGlas(SITZ, 0.35), ...GLANZ }],
  ...insassen('gesicht', (z, i) => hinterGlas(nachLack(z, HAUT, 1 + i), 0.42)),
  ...insassen('haare', (z, i) => hinterGlas(haar(z, 2 + i), 0.35)),
  ...insassen('jacke', (z, i) => hinterGlas(kleidung(z, 3 + i), 0.45)),
  ...insassen('garn', () => hinterGlas(0x190f1c, 0.1)),
  ...insassen('lichtpunkt', () => hinterGlas(0xfff9ea, 0.22)),
  ...insassen('stoff', (z, i) => hinterGlas(nachLack(z, HAUT, 1 + i), 0.14)),
  ...insassen('augenrand', () => hinterGlas(0xfff4e3, 0.43)),
  ...insassen('wange', (z, i) => misch([[hinterGlas(nachLack(z, HAUT, 1 + i), 0.3), 0.55], [lin(0xbd4d49), 0.45]])),
  ...insassen('naht', (z, i) => hinterGlas(lin(kleidung(z, 3 + i))[1] > 0.4 ? 0x7f5251 : 0xffe6bc, 0.4)),
  ['seitenlicht', { f: () => lin(PAL.orange), r: 0.3, m: 0, nachts: true }],
  ['klarglas', { f: () => lin(PAL.steel), r: 0.14, m: 0.2 }],
  // ein Grill mit hellen Streben oder einem Rahmen aus Chrom, als eine Fläche (fern sind sie schmaler als ein Bildpunkt)
  ['grillFern', { f: () => misch([[EINLASS, 0.82], [CHROM, 0.18]]), ...KLEIN }],
  // helles Dach zum farbigen Wagen (Kleinwagen), Bremssattel (Sportwagen)
  ['dachHell', { f: () => lin(PAL.frame), ...LACK }],
  ['sattel', { f: () => lin(PAL.red), r: 0.35, m: 0.1 }],
  // Wohnmobil: die beiden Zierstreifen
  ['zierA', { f: () => lin(PAL.door[0]), ...LACK }],
  ['zierB', { f: () => lin(PAL.roof[2]), ...LACK }],
  // Beide im Streifenwagen tragen dieselbe Uniform. Diese vier Spalten benutzt nur das Polizeinetz.
  ['dienst', { insasse: true, f: () => hinterGlas(PAL.marine, 0.1), ...GLANZ }],
  ['band', { insasse: true, f: () => hinterGlas(PAL.frame, 0.19), ...GLANZ }],
  ['knopf', { insasse: true, f: () => hinterGlas(PAL.gold, 0.1), ...GLANZ }],
  ['uniform', { insasse: true, f: () => hinterGlas(FARBE.kornblume, 0.14), ...GLANZ }],
];
if (TEILE.length > SPALTEN) throw new Error('fernform.js: mehr Spalten, als die Palette hat');
/** Nummer der Spalte je Teil. */
// Stehende Wagen nutzen dieselben Netze. Auch kleinste Details der Figuren bleiben auf dem Parkplatz weg.
export const INSASSEN_SPALTEN = new Set(TEILE.flatMap(([, teil], i) => teil.insasse ? [i] : []));
export const TEIL = Object.fromEntries(TEILE.map(([name], i) => [name, i]));
/** Textur-Koordinate, mit der eine Fläche die Spalte teil der Palette liest (die Zeile wählt das Material). */
export const paletteUv = (teil) => [(teil + 0.5) / SPALTEN, 0.5 / ZEILEN];
/**
 * Lichter stehender Wagen sind aus (der Eigentümer, 21.11.2026: „Parkende Autos sollten kein aktives Rücklicht haben“):
 * dunkelrotes Glas hinten, graues vorn. Es leuchtet nur der fahrende Verkehr.
 */
export const LAMPE_AUS = { licht: 0x6a2420, linse: 0x8f8c82, tagfahr: 0x8f8c82 };

let P = null;
/** Die Palette: Textur, vergebene Zeilen je Wagenfarbe, Materialien je Wagenfarbe. */
function palette() {
  if (P) return P;
  const data = new Uint8Array(SPALTEN * ZEILEN * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  TEILE.forEach(([, t], s) => {
    for (const [zeile, brems] of [[MASKE, 0], [MASKE_BREMS, 1]]) {
      const a = (zeile * SPALTEN + s) * 4;
      // (Rot: Rück- und Bremslicht, Grün: Scheinwerfer, Blau: nachts in der eigenen Farbe)
      data[a] = byte(t.licht?.[brems] ?? 0);
      data[a + 1] = t.vorn ? 255 : 0;
      data[a + 2] = t.nachts ? 255 : 0;
    }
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
  P = { data, basis, blick, zeilen: new Map(), mats: new Map(), maske: [blick(MASKE), blick(MASKE_BREMS)], werte: blick(WERTE), stand: new Map(), steht: null };
  return P;
}

/** Eine Zeile der Palette füllen: farbeVon(Teil, Name) → [r, g, b] linear. */
function zeileFuellen(zeile, farbeVon) {
  TEILE.forEach(([name, t], s) => {
    const f = farbeVon(t, name);
    const a = (zeile * SPALTEN + s) * 4;
    for (let i = 0; i < 3; i++) P.data[a + i] = byte(f[i]);
  });
}

/** Die beiden Zeilen einer Wagenfarbe (Rücklicht, Bremslicht) anlegen; −1, wenn die Palette voll ist. */
function zeileVon(farbe) {
  const p = palette();
  if (p.zeilen.has(farbe)) return p.zeilen.get(farbe);
  if (p.zeilen.size >= FARBEN_MAX) return -1;
  const zeile = p.zeilen.size * 2;
  p.zeilen.set(farbe, zeile);
  for (const brems of [0, 1]) {
    const z = { farbe, lack: lin(farbe), brems: !!brems };
    zeileFuellen(zeile + brems, (t) => t.f(z));
  }
  return zeile;
}

/** Die Zeile einer Lackfarbe für stehende Wagen (Lichter aus, LAMPE_AUS). */
function standZeile(farbe) {
  const p = palette();
  if (p.stand.has(farbe)) return p.stand.get(farbe);
  if (p.stand.size >= STAND_MAX) throw new Error('fernform.js: mehr Farben stehender Wagen, als die Palette fasst');
  const zeile = STAND + p.stand.size;
  p.stand.set(farbe, zeile);
  const z = { farbe, lack: lin(farbe), brems: false };
  zeileFuellen(zeile, (t, name) => (LAMPE_AUS[name] === undefined ? t.f(z) : lin(LAMPE_AUS[name])));
  // (die Grafikkarte hat die Palette schon: Mit der nächsten Textur, die sie braucht, bekommt sie die neue Zeile)
  if (p.steht) p.steht.map.needsUpdate = true;
  return zeile;
}
/** Textur-Koordinate v, mit der eine Ecke eines verschmolzenen Netzes (standMaterial) die Zeile dieser Farbe liest. */
export const standV = (farbe) => (standZeile(farbe) + 0.5) / ZEILEN;

/**
 * So viele Schritte der Tiefe des Bilds rückt eine aufgesetzte Fläche je Lage zum Auge, so viele wie Kennzeichen und
 * Folien, die eigene Netze sind (models/vehicles.js AUF). Ein Schritt ist der kleinste Unterschied, den der
 * Tiefenpuffer hält: bei 24 Bit und der nahen Ebene der Hauptkamera (0,25 m) im Abstand z rund z² / (0,25 · 2²⁴) –
 * auf 200 m knapp 1 cm, auf 400 m 3,8 cm, auf 800 m 15 cm. Was dichter hintereinander liegt, trennt das Bild nicht
 * mehr: Fallen zwei Flächen in denselben Schritt, bleibt stehen, was später gezeichnet wird, und weil die Grafikkarte
 * die Tiefe auch nur auf etwa einen Schritt genau rechnet, hängt es von ihrer Rundung ab, welche das ist – die Wand
 * des Fahrerhauses oder die Seitenscheibe des Sattelzugs, die 2 bis 7 cm vor ihr steht. Eigene Netze bekommen dafür
 * einen festen Tiefenversatz am Material; der Wagen selbst hat nur ein Material, also trägt jede Ecke ihre Lage
 * (Attribut lage: 0 Grund, 1 und mehr aufgesetzt: models/blech.js), und das Material rückt danach.
 *
 * Was die Lagen ausmachen (im wahren Bildmaßstab, Abweichung in Stufen von 255):
 * - Fernform vom 11.12.2026 im Browser des Prüfrechners (tools/fernverkehr-mess.mjs --tiefe: das Bild mit der Tiefe
 *   des Spiels gegen dasselbe mit hundertmal feinerer): mit Lagen auf 300 / 400 / 600 / 800 m höchstens 7 / 6 / 7 / 9,
 *   ohne sie 18 / 26 / 30 / 41. Dieser Browser rechnet das Bild ohne Grafikkarte; dort hält offenbar schon die
 *   Reihenfolge im Netz (von innen nach außen) das meiste.
 * - tools/fernverkehr-test.mjs rechnet deshalb beide ungünstigen Fälle der Rundung (Stand 23.12.2026): mit Lagen beim
 *   Sattelzug auf 500 m höchstens 11, ohne sie 167 (seine Scheiben verschwinden in der Wand).
 */
export const LAGE_STUFEN = 4;
// (Tiefe im Bild: 0 … 1 in 2²⁴ Schritten; in den Koordinaten vor der Teilung durch w zählt sie von −1 bis 1)
const LAGE_SCHRITT = 2 ** -23;
const PROJEKTION = 'gl_Position = projectionMatrix * mvPosition;';

// Nachts leuchten die Scheinwerfer (Grün der Maske), so stark wie die des eigenen Wagens (models/tesla.js setLicht):
// uLampe steht für alle (curve.js, main.js). Bei Regen sind sie auch am Tag an (curve.js REGENLICHT). Stehende Wagen
// lesen eine Maske, in der nichts leuchtet (standMaterial).
const LEUCHTEN = '#include <emissivemap_fragment>';
const SCHEINWERFER = `${LEUCHTEN}
totalEmissiveRadiance += (vec3(1.6, 1.72, 1.9) * emissiveColor.g + diffuseColor.rgb * (1.7 * emissiveColor.b)) * max(uLampe, ${REGENLICHT_GLSL});`;
/**
 * Räder drehen sich im Shader: Jede Ecke eines Rads kennt seine Achse (Attribut lage, z und w), den Winkel (rad)
 * trägt das Netz in seiner Breite (Vehicle.rolle: scale.x = 1 + RAD_MASS · Winkel, ein halber Millimeter an der
 * Flanke) – so brauchen die Räder weder ein eigenes Netz noch ein eigenes Material.
 */
export const RAD_MASS = 5e-4;
const NORMALE = '#include <beginnormal_vertex>';
const ORT = '#include <begin_vertex>';
const RAD_GLSL = `
vec2 cwRad( vec2 q ) {
  float w = ( length( modelMatrix[ 0 ].xyz ) / length( modelMatrix[ 1 ].xyz ) - 1.0 ) * ${(1 / RAD_MASS).toFixed(1)};
  float c = cos( w );
  float s = sin( w );
  return vec2( q.x * c + q.y * s, q.y * c - q.x * s );
}
`;
// Schatten einer Ecke (Attribut lage, y: unter dem Wagen, im Radhaus, in Fugen und Mulden): nimmt dort alles Licht, das
// von außen kommt, Sonne wie Himmel, und lässt, was selbst leuchtet
const NACH_LICHT = '#include <aomap_fragment>';
const DUNKEL = `${NACH_LICHT}
float cwHell = 1.0 - vDunkel;
reflectedLight.directDiffuse *= cwHell;
reflectedLight.indirectDiffuse *= cwHell;
reflectedLight.directSpecular *= cwHell;
reflectedLight.indirectSpecular *= cwHell;`;

/**
 * Was die Ecken der Wagen tragen (Attribut lage): x die Lage in der Tiefe (LAGE_STUFEN je Lage zum Auge, im Bild bleibt
 * die Ecke, wo sie ist), y ihr Schatten (DUNKEL), z und w bei Rädern Ort und Höhe der Achse. Dazu leuchten nachts die
 * Scheinwerfer (SCHEINWERFER).
 */
function mitLage(mat) {
  const gebogen = mat.onBeforeCompile;
  const schluessel = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    gebogen.call(mat, shader, renderer);
    if (!shader.vertexShader.includes(PROJEKTION)) throw new Error('fernform.js: curve.js projiziert anders als erwartet');
    if (!shader.fragmentShader.includes(NACH_LICHT)) throw new Error('fernform.js: three.js rechnet das Licht anders als erwartet');
    if (!shader.vertexShader.includes(NORMALE) || !shader.vertexShader.includes(ORT)) throw new Error('fernform.js: three.js setzt die Ecken anders als erwartet');
    // (toExponential: immer eine Kommazahl – „0“ wäre im Shader eine ganze Zahl und ließe ihn nicht übersetzen)
    shader.fragmentShader = 'uniform float uNass;\nvarying float vDunkel;\n' + shader.fragmentShader;
    shader.vertexShader = `attribute vec4 lage;\nvarying float vDunkel;${RAD_GLSL}` + shader.vertexShader
      .replace(NORMALE, `${NORMALE}\nif ( lage.w > 0.0 ) objectNormal.yz = cwRad( objectNormal.yz );`)
      .replace(ORT, `${ORT}
vDunkel = lage.y;
if ( lage.w > 0.0 ) {
  transformed.yz = lage.wz + cwRad( transformed.yz - lage.wz );
  vDunkel = max( vDunkel, 0.35 * clamp( ( transformed.y / lage.w - 1.0 ) * 1.1, 0.0, 1.0 ) );
}`)
      .replace(PROJEKTION, `${PROJEKTION}\ngl_Position.z -= lage.x * ${(LAGE_STUFEN * LAGE_SCHRITT).toExponential()} * gl_Position.w;`);
    shader.fragmentShader = shader.fragmentShader.replace(LEUCHTEN, SCHEINWERFER).replace(NACH_LICHT, DUNKEL);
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
  const m = [0, 1].map((brems) => fernMaterial(p.blick(zeile + brems), leuchten[brems], p.maske[brems]));
  p.mats.set(farbe, m);
  return m;
}

/**
 * Material stehender Wagen (world/kit/standwagen.js), dasselbe Programm wie das der fahrenden. Mit farbe: für einen
 * Wagen in den Netzen des Verkehrs, seine Zeile wählt die Textur. Ohne: für viele Wagen in einem Netz, jede Ecke nennt
 * ihre Zeile selbst (v aus standV); wo es leuchtet und wie rau alles ist, steht für alle in derselben Zeile, die
 * Texturen dafür dehnen sie über die ganze Höhe (repeat.y = 0). In ohneWurf aufrufen.
 */
export function standMaterial(farbe = null) {
  const p = palette();
  if (farbe !== null) return fernMaterial(p.blick(standZeile(farbe)), 0, p.blick(MASKE_AUS));
  if (!p.steht) {
    const ueberall = (zeile) => {
      const t = p.blick(zeile);
      t.repeat.y = 0;
      t.offset.y = (zeile + 0.5) / ZEILEN;
      return t;
    };
    p.steht = fernMaterial(p.blick(0), 0, ueberall(MASKE_AUS), ueberall(WERTE));
  }
  return p.steht;
}

/**
 * Material der Fernform, das die Palette mit map liest (ein Blick auf ihre Zeilen), Rücklicht in der Stärke licht; maske:
 * wo es leuchtet (beim Bremsen auch, was sonst dunkel bleibt), werte: Rauheit und Metall.
 */
function fernMaterial(map, licht, maske = palette().maske[0], werte = palette().werte) {
  return mitLage(W.std({
    map, emissiveMap: maske, roughnessMap: werte, metalnessMap: werte,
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
  g.setAttribute('lage', new THREE.Float32BufferAttribute(new Array(12).fill(0), 4));
  return new THREE.Mesh(g, fernMaterial(palette().basis, 0));
}

/** Alle Materialien mit Rücklicht (setVehicleLights stellt ihre Leuchtstärke mit dem Wetter). */
export function fernRuecklichter() {
  const out = [];
  if (P) for (const [ruck] of P.mats.values()) out.push(ruck);
  return out;
}

/**
 * Für Prüfstände: Farbe (linear), Rauheit, Metall und Leuchten einer Spalte, wie sie in der Palette stehen. brems: beim
 * Bremsen, 'steht': die Zeile der stehenden Wagen.
 */
export function paletteLesen(farbe, teil, brems = false) {
  const p = palette();
  const steht = brems === 'steht';
  const zeile = steht ? standZeile(farbe) : zeileVon(farbe);
  if (zeile < 0) return null;
  const at = (z) => ((z * SPALTEN + teil) * 4);
  const a = at(zeile + (brems && !steht ? 1 : 0));
  const f = [0, 1, 2].map((i) => linear(p.data[a + i] / 255));
  const leucht = at(steht ? MASKE_AUS : brems ? MASKE_BREMS : MASKE);
  return { f, r: linear(p.data[at(WERTE) + 1] / 255), m: linear(p.data[at(WERTE) + 2] / 255) * METALL_MAX, licht: linear(p.data[leucht] / 255), vorn: p.data[leucht + 1] / 255, nachts: p.data[leucht + 2] / 255, zeile, zeilen: p.zeilen.size };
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

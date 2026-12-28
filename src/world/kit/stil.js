// Stilfilter der Miniaturwelt (Stylized 3D, Paket P2 vom 09.12.2026). Rund 84 % der Farbwerte der Bausteine stehen als
// Zahl im Code statt in der Palette. Der Filter zieht jeden dieser Werte einmal, beim Bauen, auf die Regeln des
// Styleguides – weich, ohne harte Kante, im Farbraum OKLab (L Helligkeit 0 … 1, C Buntheit, h Farbton):
//   - Helligkeit: bis 0,88 und ab 0,34 unverändert, darüber und darunter läuft sie weich gegen 0,94 und 0,28 (Wände
//     und Fassaden: ab 0,84 gegen 0,90, damit die Fensterrahmen hell davor stehen);
//   - Buntheit: bis 0,15 unverändert, darüber weich gedämpft (höchstens gut 0,2);
//   - Grün: um 30 % des Abstands zum Wiesengrün (Farbton von PAL.grass[1], um 132°) gedreht; ab 138° läuft das aus,
//     Laubkronen und Nadelbaumgrün (ab 148°) bleiben kühl;
//   - fast neutrale Graue werden leicht warm (Farbton um 80°).
// Unverändert durch kommen: alle Werte der Palette (PAL hier, CITY in citycore.js), was aus ihnen abgetönt oder gemischt
// ist (tone, blend, mix), reines Weiß und Schwarz (im Baukasten der neutrale Faktor für Instanzfarbe und Textur) und
// was ein Baustein mit frei() anmeldet: Lichter, Ampeln, Baustellenzeug, das Pflaster am Brunnenplatz. Kopien alter
// Palettenwerte bekommen den neuen Wert der Palette. Jeder Wert wird einmal gerechnet und gemerkt; im laufenden Bild
// kostet der Filter nichts.
import { PAL } from './palette.js';

const FREI = new Set([0xffffff, 0x000000]);
const MERK = new Map();
/** Farben, die beim Bauen erst frei wurden, als andere Bausteine sie schon gefiltert trugen (tools/bausteine-test.mjs: keine). */
export const spaetFrei = new Set();

// Werte der Palette bis zum 09.12.2026 → neue Werte. Kopien im Code (etwa 0x7ab648 für eine Hecke) folgen damit der
// Palette, statt eigens gefiltert zu werden. 0x75bd56 war der Grundton der Wiese (textures.js GRASS_RGB).
export const UMZUG = new Map([
  [0x8fc75a, PAL.grass[0]], [0x7ab648, PAL.grass[1]], [0x75bd56, PAL.grass[1]], [0x5e9a3c, PAL.grass[2]],
  [0xe9d27a, PAL.field[0]], [0xd8be5e, PAL.field[1]],
  [0x5aa046, PAL.crown[0]], [0x6fb352, PAL.crown[1]], [0x4a8f4a, PAL.crown[2]], [0x86bf5c, PAL.crown[3]],
  [0x3f7d55, PAL.conifer[0]], [0x356f4c, PAL.conifer[1]],
  [0xece7dc, PAL.birch], [0x8fd3f4, PAL.water],
  [0xd4553a, PAL.roof[0]], [0xb9482f, PAL.roof[1]], [0xe07a45, PAL.roof[2]],
  [0xfff3d6, PAL.wall[0]], [0xffe1a8, PAL.wall[1]], [0xf7c9b0, PAL.wall[2]], [0xd8ecf5, PAL.wall[3]],
  [0xe6f2d5, PAL.wall[4]], [0xf4d6e0, PAL.wall[5]], [0xfaf7f0, PAL.wall[6]], [0xfdfbf5, PAL.frame],
  [0x70747a, PAL.asphalt], [0x7c8086, PAL.asphaltTown], [0xd9d4c8, PAL.sidewalk],
]);

/**
 * Farbwerte vom Filter ausnehmen: Zahlen, Listen und Objekte mit Zahlen (etwa eine Tabelle von Lampenfarben). Gibt
 * das Übergebene zurück.
 */
export function frei(werte) {
  if (typeof werte === 'number') {
    if ((MERK.get(werte) ?? werte) !== werte) spaetFrei.add(werte);
    FREI.add(werte);
    MERK.delete(werte);
    MERK.delete(werte + 0x1000000);
  } else if (werte && typeof werte === 'object') {
    for (const w of Array.isArray(werte) ? werte : Object.values(werte)) frei(w);
  }
  return werte;
}

/** Kommt der Wert unverändert durch den Filter (Palette, davon abgeleitet, angemeldet)? */
export const istFrei = (hex) => FREI.has(hex);

/** Abgetöntes oder Gemischtes aus lauter freien Werten ist selbst frei (gibt das Ergebnis zurück). */
export function abgeleitet(ergebnis, a, b = a) {
  if (FREI.has(a) && FREI.has(b) && !FREI.has(ergebnis)) frei(ergebnis);
  return ergebnis;
}

/**
 * Der Stilfilter: sRGB-Hex rein, sRGB-Hex raus (alles andere, etwa schon lineare Listen, kommt unverändert zurück).
 * wand: Farbe einer Wand oder Fassade (Instanzfarbe der Häuser): ihre Helligkeit bleibt unter 0,90, damit weiße
 * Fensterrahmen (PAL.frame, L 0,96) sich auch auf weißen Fassaden abheben.
 */
export function stil(hex, wand = false) {
  if (typeof hex !== 'number' || FREI.has(hex)) return hex;
  const key = wand ? hex + 0x1000000 : hex;
  let v = MERK.get(key);
  if (v === undefined) {
    v = UMZUG.get(hex) ?? filtere(hex, wand);
    MERK.set(key, v);
  }
  return v;
}

/**
 * Die Farbe, mindestens so hell wie L (OKLab), Farbton und Buntheit bleiben. Für Glas der Welt (curve.js W.glas):
 * Scheiben werden nie schwärzer als L 0,35, sonst stehen sie als Löcher in der Fassade.
 */
export function hell(hex, L) {
  const [l, a, b] = lab(hex);
  return l >= L ? hex : hexAus(L, a, b);
}

// --- Rechnung in OKLab ---------------------------------------------------------------------------------------------
const zuLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const zuSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
// weiche Grenzen: bis k unverändert, dahinter läuft der Wert glatt (tanh) gegen m
const oben = (x, k, m) => (x <= k ? x : k + (m - k) * Math.tanh((x - k) / (m - k)));
const unten = (x, k, m) => (x >= k ? x : k - (k - m) * Math.tanh((k - x) / (k - m)));
const glatt = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const GRAD = Math.PI / 180;
const WARM = [0.007 * Math.cos(80 * GRAD), 0.007 * Math.sin(80 * GRAD)];
let wiese = null; // Farbton des Wiesengrüns PAL.grass[1] (beim ersten Gebrauch gerechnet)

function lab(hex) {
  const r = zuLin(((hex >> 16) & 255) / 255);
  const g = zuLin(((hex >> 8) & 255) / 255);
  const b = zuLin((hex & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function rgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

const imRaum = (c) => c[0] >= -1e-6 && c[0] <= 1 + 1e-6 && c[1] >= -1e-6 && c[1] <= 1 + 1e-6 && c[2] >= -1e-6 && c[2] <= 1 + 1e-6;

/** OKLab → sRGB-Hex; liegt die Farbe außerhalb von sRGB, sinkt nur ihre Buntheit, bis sie hineinpasst. */
function hexAus(L, a, b) {
  let c = rgb(L, a, b);
  if (!imRaum(c)) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 20; i++) {
      const k = (lo + hi) / 2;
      if (imRaum(rgb(L, a * k, b * k))) lo = k;
      else hi = k;
    }
    c = rgb(L, a * lo, b * lo);
  }
  const k8 = (v) => Math.round(Math.min(1, Math.max(0, zuSrgb(v))) * 255);
  return (k8(c[0]) << 16) | (k8(c[1]) << 8) | k8(c[2]);
}

function filtere(hex, wand) {
  let [L, a, b] = lab(hex);
  L = unten(wand ? oben(L, 0.84, 0.9) : oben(L, 0.88, 0.94), 0.34, 0.28);
  let C = Math.hypot(a, b);
  let h = Math.atan2(b, a) / GRAD;
  if (h < 0) h += 360;
  C = oben(C, 0.15, 0.2);
  if (wiese === null) {
    const w = lab(PAL.grass[1]);
    wiese = (Math.atan2(w[2], w[1]) / GRAD + 360) % 360;
  }
  if (C > 0.02) h += 0.3 * glatt(100, 112, h) * (1 - glatt(138, 148, h)) * (wiese - h);
  a = C * Math.cos(h * GRAD);
  b = C * Math.sin(h * GRAD);
  if (C < 0.02) {
    const s = 0.85 * (1 - C / 0.02);
    a += (WARM[0] - a) * s;
    b += (WARM[1] - b) * s;
  }
  return hexAus(L, a, b);
}

frei(PAL);

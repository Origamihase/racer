// Der Kalender für die ganze Welt. Auf dem Spielstand, am Wochentag und an den Keimen bleibt das echte Datum.
// Quellen der Monatsmittel und der Blatt- und Blütentermine sowie die Näherungen fürs Spiel in plan/GEGENDEN.md.
import { clamp, lerp, mulberry32, smoothstep } from '../util.js';
import { STATIONEN } from './klimadaten.js';

export const JAHRESZEITEN = ['datum', 'fruehling', 'sommer', 'herbst', 'winter'];
const TERMINE = { fruehling: [3, 25], sommer: [6, 15], herbst: [9, 20], winter: [0, 20] };

/** Zeitstempel in der Landschaft. In der Vorauswahl bleibt auch die Uhrzeit des Originals erhalten. */
export function weltTag(t, wahl) {
  if (t == null || !Object.hasOwn(TERMINE, wahl)) return t ?? null;
  const [monat, tag] = TERMINE[wahl];
  return new Date(new Date(t).getFullYear(), monat, tag, 12).getTime();
}

/** Meteorologische Jahreszeit am Ort. Der erste Tag eines Monats ändert keinen Messwert und kein Blatt sprunghaft. */
export function jahreszeit(t, lat = 51) {
  const monat = new Date(t).getMonth();
  return ['winter', 'fruehling', 'sommer', 'herbst'][Math.floor(((monat + (lat < 0 ? 7 : 1)) % 12) / 3)];
}

// Abstand der Monatsmitten in einem Jahr ohne Schalttag. Der 29. Februar bekommt einen eigenen halben Schritt.
const MITTE = [16, 45.5, 75, 105.5, 136, 166.5, 197, 228, 258.5, 289, 319.5, 350];
// Januar in Frankfurt/Main 2,3 °C. Im Spiel bleibt die Mitte der zehn Wintertage im Flachland bei 0,5 °C.
// Außerhalb des Winters und in warmen Breiten klingt dieser Unterschied aus.
const WINTER = [1.8, 1.8, 0.6, 0, 0, 0, 0, 0, 0, 0, 0.6, 1.8];

/** Dieselben zehn Wetterlagen je Stream wie bisher. Die manuelle Winterfahrt nimmt die kälteste. */
export const wetterLos = (salt) => Math.floor(mulberry32((salt ^ 0x7e3a1f) >>> 0)() * 10);

/** Einmal je Fahrt, vor dem Aufbau der Welt. Zeitabstände aus Kalenderdaten, unabhängig von der Sommerzeit. */
export function kalender(t, wahl = 'datum', salt = 0) {
  if (t == null) return null;
  const datum = weltTag(t, wahl);
  const d = new Date(datum), m = d.getMonth(), tag = d.getDate();
  const nr = m === 1 && tag === 29 ? 59.5 : (Date.UTC(2025, m, tag) - Date.UTC(2025, 0, 0)) / 86400000;
  const i = nr < MITTE[m] ? m - 1 : m;
  const a = (i + 12) % 12, b = (a + 1) % 12;
  const start = MITTE[a] - (i < 0 ? 365 : 0);
  const ende = MITTE[b] + (i === 11 ? 365 : 0);
  const anteil = (nr - start) / (ende - start);
  const los = wahl === 'winter' ? 0 : wetterLos(salt);
  return { datum, wahl, nr, a, b, anteil, los, winter: lerp(WINTER[a], WINTER[b], anteil) };
}

/** Trockene Luft am Ort, in °C. Die Höhe der Station zuerst auf die Höhe der Straße umrechnen.
 * Alle Stationen weich gewichten. Eine wechselnde Auswahl der nächsten N erzeugt sichtbare Sprünge. */
export function luft(k, lat, lon, h) {
  const km = 111 * Math.cos(lat * Math.PI / 180);
  let summe = 0, gewicht = 0;
  for (const z of STATIONEN) {
    const x = (z[1] - lon) * km, y = (z[0] - lat) * 111;
    const r = 42 * 42 + x * x + y * y;
    const w = 1 / (r * r);
    summe += w * (lerp(z[k.a + 3], z[k.b + 3], k.anteil) + (z[2] - h) * 0.006);
    gewicht += w;
  }
  return summe / gewicht - k.winter * smoothstep(37, 47, lat) + k.los - 4.5;
}

/** Schnee am Ort von einem Hauch bei −1 °C bis zur geschlossenen Decke bei −2 °C. */
export const schneedecke = (grad) => smoothstep(-0.5, -2, grad);

const GRUPPEN = {
  mitte: 'marsch nordseeinsel foehr altesland knicks ostsee seen spreewald oberlausitz brandenburg heide altmark moor niederrhein muensterland ruhrgebiet boerde leipzig bergisch wetterau mosel weinrhein weinstrasse kaiserstuhl rheinebene wuerttemberg bodensee oberschwaben mainfranken nordhessen thueringen sachsen reichswald mittelfranken hallertau niederbayern oberland mitte wien steiermark mittelland elsass',
  gebirge: 'harz weserbergland sauerland siegerland westerwald pfaelzerwald eifel hunsrueck spessart schwarzwald alb rhoen vogelsberg thueringerwald erzgebirge fraenkischealb oberpfalz bayerwald alpen ardennen kroatien',
  westen: 'polder veluwe flandern nordfrankreich landes atlantik england schottland irland',
  osten: 'masowien schlesien litauen boehmen slawonien',
  norden: 'daenemark schweden norwegen finnland',
  polar: 'lappland',
  mittelmeer: 'provence mittelmeer toskana sueditalien portugal malta',
  suedland: 'poebene apennin meseta',
  inseln: 'kanaren karibik florida',
  trocken: 'jordanien suedwesten',
  kontinental: 'armenien grossesbecken rockies praerie grosseseen',
  ostkueste: 'suedstaaten texas neuengland',
  westkueste: 'pazifik',
  kalifornien: 'kalifornien',
  mexiko: 'mexiko',
  kap: 'kap',
  japan: 'japan',
};
export const KLIMA = Object.fromEntries(Object.entries(GRUPPEN).flatMap(([zone, orte]) => orte.split(' ').map((ort) => [ort, zone])));

// Verschiebung von Frühling und Herbst in Tagen gegenüber dem mitteleuropäischen Flachland.
const LAGE = {
  mitte: [0, 0], gebirge: [0, 0], westen: [-6, 7], osten: [3, -3], norden: [13, -9], polar: [44, -39],
  mittelmeer: [-23, 24], suedland: [-11, 13], inseln: [0, 0], trocken: [-20, 20], kontinental: [2, -8],
  ostkueste: [-7, 7], westkueste: [-10, 12], kalifornien: [-24, 28], mexiko: [-25, 24], kap: [-18, 12], japan: [-10, 22],
};
// Tag der Blattentfaltung, der Färbung und des Falls, dann die jeweiligen Unterschiede im Bergland.
const LAUB = {
  birke: [104, 281, 300, 11, -3, -3], buche: [114, 288, 304, 5, -9, -6], eiche: [118, 293, 310, 10, -4, -3],
  laerche: [98, 298, 313, 12, -4, -1], obst: [111, 280, 302, 9, -7, -4],
};
const GRUEN = /kiefer$|fichte$|tanne$|palme$|^(conifer|douglasie|christbaum|pinie|zypresse|eukalyptus|wacholder|steineiche|olive|kaktus|macchie)$/;

// Für Arten mit gleichem Laubkalender genügt im Wald ein Wert je Standort.
export function laubart(art) {
  if (GRUEN.test(art)) return null;
  const name = art.replace(/^(jung|moor|zwerg)/, '');
  return LAUB[name] ? name : 'buche';
}

// Hier wachsen vor allem immergrüne Laubbäume und Sträucher (Steineiche, Ölbaum, Macchie), ein heller Austrieb fällt nicht auf.
const IMMERGRUEN = new Set(['inseln', 'mittelmeer', 'kalifornien', 'trocken', 'mexiko', 'kap']);

/** Anteile von 0 bis 1. art ist der botanische Name aus bestand.js, vor der Zuordnung zu den gemeinsamen Formen.
 * So verliert eine Pappel ihre Blätter und die gleich geformte Zypresse behält ihre Nadeln. */
export function natur(k, gegend, h, art = 'buche') {
  if (!k) return { laub: 1, bunt: 0, bluete: 0, frisch: 0 };
  const zone = KLIMA[gegend];
  const d = 1 + (k.nr - 1 + (zone === 'kap' ? 182 : 0)) % 365;
  const [frueh, spaet] = LAGE[zone];
  const berg = clamp((h - 100) / 650, 0, 2.5);
  const jahr = laubart(art);
  const [a, b, c, da, db, dc] = LAUB[jahr ?? 'buche'];
  const start = a + frueh + berg * da, farbe = b + spaet + berg * db, fall = c + spaet + berg * dc;
  const gruen = !jahr || zone === 'inseln';
  const laub = gruen ? 1 : smoothstep(start - 12, start + 15, d) * (1 - smoothstep(fall - 8, fall + 19, d));
  const bunt = gruen ? 0 : laub * smoothstep(farbe - 12, farbe + 8, d);
  const apfel = d - frueh - 9 * berg;
  const bluete = art === 'obst' && !gruen ? smoothstep(106, 122, apfel) * (1 - smoothstep(123, 138, apfel)) : 0;
  // junges Laub: hell und gelblich grün, nach sechs, sieben Wochen so dunkel wie im Sommer (weich hinein, solange die Bäume
  // noch kahl sind)
  const frisch = gruen || IMMERGRUEN.has(zone) ? 0 : smoothstep(start - 25, start - 6, d) * (1 - smoothstep(start + 12, start + 48, d));
  return { laub, bunt, bluete, frisch };
}

/** Vergleichstag für den Acker im mitteleuropäischen Anbaukalender.
 * Der Beginn des Austriebs dient als Näherung für die Verschiebung der Arbeiten.
 * Am Kap liegen die Jahreszeiten ein halbes Jahr versetzt, in den ganzjährig
 * grünen Gegenden gilt der mitteleuropäische Winter nicht. */
export function feldtag(k, gegend) {
  const zone = KLIMA[gegend] ?? 'mitte';
  if (zone === 'inseln') return null;
  const versatz = (zone === 'kap' ? 182 : 0) - LAGE[zone][0];
  return 1 + (k.nr - 1 + versatz + 365) % 365;
}

// Tag, an dem im Garten Tulpen, Sommerblumen, Astern und der Winter an der Reihe sind, im mitteleuropäischen Flachland.
const GARTEN = { fruehling: 60, sommer: 152, herbst: 274, winter: 335 };
/** Was im Garten der Gegend an der Reihe ist: 'fruehling', 'sommer', 'herbst' oder 'winter'. null: Dort blüht es das ganze
 * Jahr. Der Frühling verschiebt sich mit dem Austrieb, der Herbst mit der Färbung. */
export function gartenzeit(k, gegend) {
  const zone = KLIMA[gegend] ?? 'mitte';
  if (zone === 'inseln') return null;
  const [frueh, spaet] = LAGE[zone];
  const d = 1 + (k.nr - 1 + (zone === 'kap' ? 182 : 0)) % 365;
  if (d >= GARTEN.winter + spaet || d < GARTEN.fruehling + frueh) return 'winter';
  return d < GARTEN.sommer + frueh ? 'fruehling' : d < GARTEN.herbst + spaet ? 'sommer' : 'herbst';
}

/** Tragen die Büsche am Straßenrand (kit/baeume.js) dort, auf h Metern, heute Blüten? Sobald die Bäume belaubt sind und bis
 * zum Herbst, ohne Winter das ganze Jahr. */
export function buschblueht(k, gegend, h) {
  const zeit = k && gartenzeit(k, gegend);
  return !zeit || ((zeit === 'fruehling' || zeit === 'sommer') && natur(k, gegend, h).laub > 0.5);
}

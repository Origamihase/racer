// Baut den Nachthimmel des Spiels: src/world/sterne-daten.js. Er zeigt den echten Himmel über Erlensee an Heiligabend
// 2026 um 18:30 Uhr: jeden Stern bis Größe 6 an seiner Stelle und den fast vollen Mond.
// Aufruf: node tools/map/sterne.mjs <stars.6.json>
//
// Sterne: data/stars.6.json aus dem npm-Paket d3-celestial 0.7.35 (© 2015 Olaf Frohn, BSD-3-Clause, gelesen am
// 23.12.2026), zusammengestellt aus dem Katalog XHIP (Anderson und Francis 2012, VizieR V/137D). Das Paket wird nur als
// Daten gelesen, kein Code daraus läuft. Je Stern: Rektaszension und Deklination (J2000, Grad), mag (Helligkeit), bv (Farbe).
// Mond: Ort am Himmel aus PyEphem 4.2.1, seine Drehung nach den Formeln der IAU (Archinal u. a. 2011, Reihe bis E4),
// Lage und Größe der Meere aus https://www.fourmilab.ch/earthview/lunarform/maria.html (USGS), große Meere aus mehreren
// Kreisen zusammengesetzt.
//
// Richtungen im Kartenrahmen: x Osten, y oben, z Süden. Ein Stern sind sechs Zeichen zu 6 Bit (base64url-Alphabet),
// gelesen in src/world/nachthimmel.js: x und y in der Himmelskarte (stereographisch, 0 bis 1) je zwei, Helligkeit
// und Farbe je eins.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ZIEL = fileURLToPath(new URL('../../src/world/sterne-daten.js', import.meta.url));
const ZEIT = Date.UTC(2026, 11, 24, 17, 30);
const ORT = { breite: 50.163, laenge: 8.9782 }; // Erlensee
const MOND = { ra: 104.6, dek: 25.32 }; // von dort aus gesehen, zur ZEIT
const HELLSTE = 6;

// Mitte und Radius: Breite (Nord), Länge (Ost), Kilometer
const MEERE = [
  ['Imbrium', 34, -16, 530], ['Serenitatis', 28, 18, 330], ['Tranquillitatis', 11, 28, 340], ['Tranquillitatis', 3, 37, 270],
  ['Crisium', 17, 59.1, 215], ['Fecunditatis', -3, 50, 260], ['Fecunditatis', -13, 53, 230], ['Nectaris', -15.2, 35.5, 165],
  ['Vaporum', 13.3, 3.6, 120], ['Procellarum', 40, -57, 290], ['Procellarum', 19, -57, 400], ['Procellarum', 25, -40, 240],
  ['Procellarum', 1, -49, 330], ['Insularum', 6, -29, 230], ['Cognitum', -9, -24, 230], ['Nubium', -21, -15, 320], ['Humorum', -24.4, -38.6, 205],
  ['Frigoris', 53, -42, 150], ['Frigoris', 57, -26, 150], ['Frigoris', 58, -9, 150], ['Frigoris', 57, 8, 150], ['Frigoris', 54, 24, 150],
];
const TYCHO = [-43.3, -11.4];

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const RAD = Math.PI / 180;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => a.map((x) => x / Math.sqrt(dot(a, a)));
const summe = (...teile) => teile.reduce((s, [v, k]) => s.map((x, i) => x + v[i] * k), [0, 0, 0]);
const richtung = (laenge, breite) => [Math.cos(breite * RAD) * Math.cos(laenge * RAD), Math.cos(breite * RAD) * Math.sin(laenge * RAD), Math.sin(breite * RAD)];

const tage = (ZEIT - Date.UTC(2000, 0, 1, 12)) / 864e5; // seit J2000
const sternzeit = 280.46061837 + 360.98564736629 * tage + ORT.laenge;
/** Aus Rektaszension und Deklination (Grad, vom Tag) die Richtung im Kartenrahmen. */
const amHimmel = (v) => {
  const [osten, hoch] = [richtung(sternzeit + 90, 0), richtung(sternzeit, ORT.breite)];
  return [dot(v, osten), dot(v, hoch), -dot(v, kreuz(hoch, osten))];
};
/** Von J2000 auf den Tag: Die Erdachse wandert, in 27 Jahren um 0,37° (Meeus, Astronomical Algorithms, 21.1). */
const vomTag = (ra, dek) => {
  const jahre = tage / 365.25;
  return richtung(ra + (jahre * (46.124 + 20.043 * Math.sin(ra * RAD) * Math.tan(dek * RAD))) / 3600, dek + (jahre * 20.043 * Math.cos(ra * RAD)) / 3600);
};

// --- Sterne ---
const packe = (wert, stufen) => {
  const n = Math.min(stufen - 1, Math.max(0, Math.round(wert * (stufen - 1))));
  return stufen > 64 ? ABC[n >> 6] + ABC[n & 63] : ABC[n];
};
/** Aus dem Farbindex B−V die Temperatur in Kelvin (Ballesteros 2012, EPL 97, 34008). */
const waerme = (bv) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
const sterne = JSON.parse(readFileSync(process.argv[2], 'utf8')).features.map(({ properties: { mag, bv }, geometry: { coordinates: [ra, dek] } }) => (
  // (ohne Farbindex: 0,4; der Index 0 ist eine Farbe, die von Wega)
  { v: amHimmel(vomTag(ra, dek)), hell: mag, kelvin: waerme(bv === '' || bv == null ? 0.4 : Number(bv)) }
)).filter((s) => s.hell <= HELLSTE && s.v[1] > 0.02).sort((a, b) => a.hell - b.hell);
const text = sterne.map(({ v, hell, kelvin }) => packe((v[0] / (1 + v[1]) + 1) / 2, 4096) + packe((v[2] / (1 + v[1]) + 1) / 2, 4096)
  + packe(10 ** (-0.1 * (hell + 1.5)), 64) + packe(Math.log2(kelvin / 2500) / 3, 64)).join('');

// --- Mond ---
const [e1, e2, e3, e4] = [125.045 - 0.0529921 * tage, 250.089 - 0.1059842 * tage, 260.008 + 13.0120009 * tage, 176.625 + 13.3407154 * tage].map((x) => x * RAD);
const polRa = 269.9949 - 3.8787 * Math.sin(e1) - 0.1204 * Math.sin(e2) + 0.07 * Math.sin(e3) - 0.0172 * Math.sin(e4);
const polDek = 66.5392 + 1.5419 * Math.cos(e1) + 0.0239 * Math.cos(e2) - 0.0278 * Math.cos(e3) + 0.0068 * Math.cos(e4);
const drehung = 38.3213 + 13.17635815 * tage + 3.561 * Math.sin(e1) + 0.1208 * Math.sin(e2) - 0.0642 * Math.sin(e3) + 0.0158 * Math.sin(e4);
const pol = richtung(polRa, polDek);
const knoten = richtung(polRa + 90, 0);
/** Ein Ort auf dem Mond (Breite, Länge) als Richtung vom Mittelpunkt des Mondes aus, im Kartenrahmen. */
const aufDemMond = (breite, laenge) => {
  const p = richtung(laenge + drehung, breite);
  return amHimmel(summe([knoten, p[0]], [kreuz(pol, knoten), p[1]], [pol, p[2]]));
};
const mond = amHimmel(richtung(MOND.ra, MOND.dek));
// Achsen seines Gesichts, wie man es sieht: oben (der Nordpol des Mondes), rechts, zum Betrachter
const nord = aufDemMond(90, 0);
const oben = norm(summe([nord, 1], [mond, -dot(nord, mond)]));
const rechts = kreuz(mond, oben);
const gesicht = ([breite, laenge]) => { const p = aufDemMond(breite, laenge); return [dot(p, rechts), dot(p, oben), -dot(p, mond)]; };
const f = (v, n = 3) => `[${v.map((x) => Number(x.toFixed(n))).join(', ')}]`;

writeFileSync(ZIEL, `// ERZEUGT von tools/map/sterne.mjs, nicht von Hand ändern: der Himmel über Erlensee an Heiligabend 2026 um 18:30 Uhr.
// Sterne nach data/stars.6.json aus d3-celestial (© 2015 Olaf Frohn, BSD-3-Clause; Lizenztext in src/map/credits.js),
// Quellen des Mondes siehe dort.
/** ${sterne.length} Sterne bis Größe ${String(HELLSTE).replace('.', ',')}, die hellsten zuerst, je sechs Zeichen (gelesen von nachthimmel.js). */
export const STERNE = '${text}';
/** Richtung zum Mond und wohin sein Nordpol zeigt (x Osten, y oben, z Süden). */
export const MOND = { richtung: ${f(mond, 5)}, oben: ${f(oben, 5)} };
/** Die Meere auf seinem Gesicht: Mitte (rechts, oben, zum Betrachter) auf der Einheitskugel und Radius in Kilometern. */
export const MEERE = [${MEERE.map(([, b, l, km]) => f([...gesicht([b, l]), km])).join(', ')}];
/** Der Krater Tycho mit seinem hellen Kranz. */
export const TYCHO = ${f(gesicht(TYCHO))};
`);
const lage = (v) => `${((Math.atan2(v[0], -v[2]) / RAD + 360) % 360).toFixed(2)}° / ${(Math.asin(v[1]) / RAD).toFixed(2)}°`;
console.log(`${sterne.length} Sterne, ${text.length} Zeichen, Mond ${lage(mond)}, sein Norden ${(Math.atan2(-oben[0] * mond[2] + oben[2] * mond[0], oben[1]) / RAD).toFixed(1)}° neben der Senkrechten`);

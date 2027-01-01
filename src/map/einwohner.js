// Wie viele Menschen in einem Ort wohnen, so wie es auf der Ortskarte steht (ui/mapscreen.js).
//
// In data.js ist die Einwohnerzahl zugleich das Maß des gebauten Orts: Länge, Häuser und Brunnen richten sich danach.
// Sie bleibt dort, wie sie ist. Hier steht, was die Karte stattdessen nennt, wo die Zahl zu einem Namensvetter gehört,
// nur geschätzt war, um mehr als ein Zehntel überholt ist oder ganz fehlt. Quellen: tools/map/README.md, Abschnitt
// „Einwohner auf der Ortskarte“.
import { fmtNum } from '../util.js';

export const EINWOHNER = {
  // Bis zum 1.1.2027 stand hier die Zahl eines anderen Orts mit diesem Namen
  Alfeld: 1125, // 19.138 hat Alfeld an der Leine
  'Borken (Hessen)': 12268, // Borken im Münsterland
  'Fredericksburg (Texas)': 10875, // Fredericksburg in Virginia
  Friedrichstadt: 2563, // der Dresdner Stadtteil
  Kirchheim: 3623, // Kirchheim unter Teck
  'Rüdersdorf bei Berlin': 15889, // Rüdersdorf in Thüringen
  Walldorf: 18767, // Walldorf in Baden
  // grob geschätzt, weil das Ortsverzeichnis sie nicht kennt
  'Bay Lake': 29, 'Lake Buena Vista': 24, Haverslev: 772, 'Corte Belluno': 5423,
  Dautphetal: 11466, Diemelsee: 4507, Fuldabrück: 8474, Gründau: 14560, Haunetal: 2795, Lahnau: 8181, Pohlheim: 17677,
  // überholt
  Berlin: 3700577, 'Bad Kreuznach': 54168, Erlangen: 115928, Erlensee: 15907, Flensburg: 96326, 'Frankfurt am Main': 756021,
  'Fränkisch-Crumbach': 2910, Gersfeld: 5352, Hanau: 97956, Leipzig: 611850, 'Offenbach am Main': 132746, Ulrichstein: 2728,
  Wacken: 2098, Warstein: 24647, Wien: 2042036, 'Neuhausen am Rheinfall': 11834, Romanshorn: 11487, Zernez: 1579,
  Luxemburg: 137696, Amsterdam: 941927, Rotterdam: 673804, Prag: 1397880, Montpellier: 310240, Caorle: 11085,
  Rom: 2746984, Sirmione: 8556, Adeje: 50612, Arona: 89036, Celrà: 5613, Amman: 4000000, Kissimmee: 79226,
  'Santo Domingo Este': 1029117,
  // Ortsteile, Höfe und eine ganze Landschaft ohne eigene Zahl. Zu Torfhaus sagte Adam am 7.12.2017, der Ort sei so
  // klein, dass nicht einmal Wikipedia eine kenne
  Bröllin: 0, Haidt: 0, Halhjem: 0, Halsskov: 0, Jakobsbad: 0, Köckern: 0, Lappland: 0, Prora: 0, Rex: 0, Röttle: 0,
  Torfhaus: 0,
};

/** „12.268 Einwohner“, bei runden Zahlen „rund 17.000 Einwohner“, ohne Zahl ''. */
export function einwohnerText(p) {
  const n = EINWOHNER[p.key] ?? p.pop;
  if (!(n > 0)) return '';
  return `${n % (n < 1000 ? 50 : 100) ? '' : 'rund '}${fmtNum(n)} Einwohner`;
}

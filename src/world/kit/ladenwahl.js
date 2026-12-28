// Welcher Laden an der Parklücke eines Orts steht und in welcher Bauweise: je Ort fest, ohne Würfel des Spiels. Zuerst der
// Laden, in dem Adam dort wirklich etwas gekauft hat (data-platzladen.js LADEN_ORTE). Alle anderen Orte wählen der Reihe
// nach, jeder nach seinem nächsten Nachbarn: So steht im nächsten Ort auf dem Weg ein anderer.
import { LADEN_ARTEN, LADEN_ORTE } from '../../data-platzladen.js';
import { ERLEBNIS_ORTE, KULISSE } from '../../data-erlebnisse.js';
import { places } from '../../map/graph.js';
import { linksIn } from '../../map/linksverkehr.js';
import { hashString, mulberry32 } from '../../util.js';
import { spracheVon } from '../../aufschriften/sprachen.js';
import { letternIn } from './ladenlettern.js';
import { profileOf } from './ortsprofil.js';
import { BACKSTEINE } from './palette.js';
import { nachbarschaft } from './schilder.js';
import { weighted } from './steckbrief.js';

/** Bauweise des Ladens (platzladen.js) je Ortsbild (steckbrief.js LOOK_KEYS); alle anderen: verputzt mit Walmdach. */
const BAUWEISE = {
  fachwerk: 'fachwerk', altstadt: 'fachwerk', laube: 'fachwerk',
  alpine: 'holz', schwarzwald: 'holz', nordic: 'nordisch',
  brick: 'backstein', dutch: 'backstein', british: 'backstein',
  platte: 'flach', nachkrieg: 'flach', american: 'flach', japanese: 'flach',
};
// Wandfarben: Holz natur, dunkel, honiggelb (im Norden streicht man es in den Farben des Orts), Backstein nur in Tönen, die
// der Ort dafür hat, sonst rot; alles andere in den Wandfarben des Orts
const HOLZ = [0xc89a66, 0x9a6b45, 0xb98a5a];
const STEINE = new Set(Object.values(BACKSTEINE).flat());
/** So viel zählt es, dass eine Art noch selten ist, neben den Nachbarn (der übernächste zählt 0,5, schilder.js). */
const SELTEN = 0.4;

let wahl = null; // je Ort (Nummer in places) der Schlüssel seines Ladens
function alleWaehlen() {
  const { nachbarn, folge } = nachbarschaft();
  // Ein örtlicher Ersatz wie die Großfamilie zählt in der Verteilung noch wie der alte Laden.
  // Sonst wählen auch Orte weit hinter Gifhorn wegen der veränderten Häufigkeit neu.
  const fest = places.map((p) => KULISSE[p.key] ?? LADEN_ORTE[p.key]);
  const w = fest.map((ort) => ort?.ersetzt ?? ort?.laden ?? null);
  const arten = Object.entries(LADEN_ARTEN).filter(([, a]) => a.teil > 0);
  // je Art: wie viele Orte sie haben, und wie viele sie nach ihrem Anteil hätten
  const hat = Object.fromEntries(arten.map(([art]) => [art, 0]));
  const soll = { ...hat };
  for (const i of folge) {
    const p = places[i];
    const geht = arten.filter(([, a]) => (!a.kueste || profileOf(p).kueste) && !(a.lettern && linksIn(p.cc)));
    const teile = geht.reduce((n, [, a]) => n + a.teil, 0);
    if (!w[i]) {
      const last = Object.fromEntries(geht.map(([art]) => [art, 0]));
      for (const [j, gewicht] of nachbarn[i]) if (w[j] in last) last[w[j]] += gewicht;
      const wert = ([art, a]) => last[art] + SELTEN * (hat[art] - soll[art]) / a.teil + (hashString(art + ' ' + p.key) % 100) / 400;
      w[i] = geht.reduce((x, y) => (wert(y) < wert(x) ? y : x))[0];
    }
    hat[w[i]]++;
    for (const [art, a] of geht) soll[art] += a.teil / teile;
  }
  return w.map((art, i) => fest[i]?.laden ?? ERLEBNIS_ORTE[places[i].key] ?? art);
}

/** Der Laden an der Parklücke des Orts place (places[…]): Schlüssel aus LADEN_ARTEN oder ein Erlebnis (data-erlebnisse.js). */
export function ladenOf(place) {
  wahl ??= alleWaehlen();
  return wahl[place.i];
}

/** Was der Ortsplan von ihm wissen muss (platzladen-plan.js planLaden): { laden, bau, lettern, wand, dach } in den Farben des Orts. */
export function ladenWunsch(place) {
  const { looks, walls, roofs } = profileOf(place);
  const zufall = mulberry32(hashString('Laden ' + place.key));
  const bau = BAUWEISE[looks[0][0]] ?? 'putz';
  let waende = bau === 'holz' ? HOLZ : walls;
  if (bau === 'backstein') waende = walls.filter((c) => STEINE.has(c));
  if (!waende.length) waende = BACKSTEINE.backstein;
  const laden = ladenOf(place);
  return { laden, bau, lettern: letternIn(laden, spracheVon(place)), wand: waende[Math.floor(zufall() * waende.length)], dach: weighted(roofs, zufall()) };
}

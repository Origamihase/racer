// Welche Blumen in welcher Gegend am Straßenrand blühen (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in das
// Spiel“). Bis dahin wuchsen überall dieselben fünf Farben derselben Blume, auch in Texas und am Polarkreis. Jetzt sind es die, die
// dort im Sommer wirklich am Weg stehen: Lupinen in Schweden, Fingerhut in England, Goldmohn in Kalifornien, in Jordanien keine.
// Wo und wann jede blüht, steht mit Quelle in plan/GEGENDEN.md („Die Wiesenblumen“), ihre Formen in kit/wiesenblumen.js, wo auf der
// Wiese sie wachsen in gras.js grasRand.
import { BLUMEN } from '../kit/palette.js';
import { BODEN } from './bodenfarbe.js';

/** Art: [Form (kit/wiesenblumen.js), Farben der Blüten (kit/palette.js BLUMEN), Größe]. */
export const ARTEN = {
  margerite: ['korb', ['weiss']],
  strauchmargerite: ['korb', ['weiss'], 1.35],
  hahnenfuss: ['korb', ['gelb'], 0.85],
  wuestengold: ['korb', ['gelb'], 0.95],
  lichtnelke: ['korb', ['rosa']],
  wegwarte: ['korb', ['himmel']],
  arnika: ['korb', ['gold'], 1.1],
  aster: ['korb', ['lila', 'lila', 'rosa'], 1.1],
  goldmohn: ['korb', ['orange'], 1.05],
  cosmea: ['korb', ['rosa', 'weiss', 'magenta'], 1.4],
  ballonblume: ['korb', ['blau'], 1.05],
  maedchenauge: ['auge', ['gelb'], 0.9],
  mohn: ['auge', ['rot'], 1.05],
  kornblume: ['auge', ['blau'], 0.85],
  flockenblume: ['auge', ['lila'], 0.9],
  rudbeckia: ['auge', ['gold'], 1.15],
  sonnenblume: ['auge', ['gelb'], 2.1],
  sonnenhut: ['auge', ['rosa', 'magenta'], 1.35],
  kokardenblume: ['auge', ['rot', 'orange'], 1.05],
  kapringelblume: ['auge', ['orange'], 0.95],
  lupine: ['kerze', ['blau', 'lila', 'blau', 'rosa'], 1.05],
  fingerhut: ['kerze', ['magenta', 'magenta', 'rosa'], 1.2],
  weidenroeschen: ['kerze', ['magenta'], 1.15],
  natternkopf: ['kerze', ['blau'], 0.7],
  taginaste: ['kerze', ['rot'], 1.7],
  koenigskerze: ['kerze', ['gelb'], 1.3],
  enzian: ['kerze', ['gelb'], 1.05],
  glockenblume: ['kerze', ['lila'], 0.5],
  lavendel: ['kerze', ['lila'], 0.6],
  prachtscharte: ['kerze', ['lila', 'magenta'], 1],
  kastilleja: ['kerze', ['rot'], 0.6],
  montbretie: ['kerze', ['orange'], 0.75],
  moehre: ['dolde', ['weiss'], 1.05],
  kerbel: ['dolde', ['weiss'], 1.25],
  schafgarbe: ['dolde', ['weiss'], 0.75],
  rainfarn: ['dolde', ['gold'], 1.1],
  greiskraut: ['dolde', ['gelb'], 1],
  goldrute: ['dolde', ['gelb'], 1.3],
  fenchel: ['dolde', ['gelb'], 1.45],
  strohblume: ['dolde', ['gold'], 0.6],
  phlox: ['dolde', ['rosa', 'rot', 'weiss'], 0.55],
  wandelroeschen: ['dolde', ['orange', 'rosa', 'gelb'], 0.85],
};

// Wiesen, auf denen in mehreren Gegenden dasselbe blüht
const KUESTE = 'greiskraut margerite lichtnelke hahnenfuss moehre weidenroeschen';
const SAND = 'kornblume mohn rainfarn wegwarte natternkopf koenigskerze';
const EBENE = 'margerite hahnenfuss lichtnelke moehre mohn wegwarte';
const FINGERHUT = 'fingerhut margerite weidenroeschen hahnenfuss flockenblume';
const LUPINE = 'lupine margerite flockenblume weidenroeschen glockenblume';
const WARM = 'mohn wegwarte moehre margerite natternkopf flockenblume';
const ALPENVORLAND = 'margerite hahnenfuss glockenblume lichtnelke kerbel';
const NORDEN = 'lupine weidenroeschen margerite glockenblume schafgarbe';
const OSTEN = 'kornblume rainfarn mohn wegwarte moehre';
const SUEDEN = 'fenchel strohblume mohn moehre';

/** Gegend (gegend.js): ihre Arten, so gereiht, dass Nachbarn sich unterscheiden; '' ist eine Gegend ohne Blumen am Weg. */
export const FLOR = {
  marsch: KUESTE, altesland: KUESTE, knicks: KUESTE, ostsee: 'mohn kornblume margerite greiskraut moehre', moor: KUESTE,
  seen: SAND, spreewald: SAND, oberlausitz: SAND, brandenburg: SAND, altmark: SAND, heide: 'natternkopf schafgarbe koenigskerze rainfarn margerite', leipzig: SAND, sachsen: SAND,
  niederrhein: EBENE, muensterland: EBENE, ruhrgebiet: 'greiskraut goldrute natternkopf margerite rainfarn', boerde: OSTEN,
  harz: FINGERHUT, sauerland: FINGERHUT, siegerland: FINGERHUT, bergisch: FINGERHUT, westerwald: FINGERHUT, eifel: FINGERHUT, hunsrueck: FINGERHUT, pfaelzerwald: FINGERHUT, schwarzwald: 'fingerhut enzian margerite weidenroeschen flockenblume',
  weserbergland: LUPINE, spessart: LUPINE, rhoen: LUPINE, vogelsberg: LUPINE, nordhessen: LUPINE, thueringerwald: LUPINE, erzgebirge: LUPINE, bayerwald: LUPINE, oberpfalz: LUPINE,
  wetterau: WARM, mosel: WARM, weinrhein: WARM, weinstrasse: WARM, kaiserstuhl: WARM, rheinebene: 'mohn goldrute wegwarte moehre margerite', wuerttemberg: WARM, mainfranken: WARM, thueringen: WARM,
  reichswald: SAND, mittelfranken: WARM, fraenkischealb: 'flockenblume glockenblume margerite wegwarte natternkopf', alb: 'flockenblume glockenblume margerite wegwarte enzian', hallertau: EBENE, niederbayern: EBENE,
  bodensee: ALPENVORLAND, oberschwaben: ALPENVORLAND, oberland: 'margerite hahnenfuss glockenblume arnika kerbel', alpen: 'enzian margerite arnika glockenblume weidenroeschen',
  mitte: 'margerite mohn kornblume hahnenfuss lichtnelke wegwarte',
  wien: 'mohn wegwarte natternkopf moehre koenigskerze', steiermark: ALPENVORLAND, mittelland: ALPENVORLAND, elsass: WARM,
  nordfrankreich: 'mohn moehre margerite kornblume wegwarte', landes: 'moehre fenchel montbretie wegwarte',
  provence: 'lavendel mohn lavendel strohblume fenchel', mittelmeer: SUEDEN, toskana: 'mohn wegwarte fenchel moehre strohblume', sueditalien: SUEDEN,
  poebene: 'mohn wegwarte moehre margerite', apennin: 'margerite mohn flockenblume wegwarte moehre', meseta: 'mohn lavendel fenchel strohblume',
  atlantik: 'fingerhut moehre margerite fenchel', portugal: 'fenchel montbretie moehre mohn', kanaren: 'strauchmargerite taginaste fenchel',
  polder: KUESTE, veluwe: 'fingerhut schafgarbe margerite rainfarn', flandern: EBENE, ardennen: FINGERHUT, daenemark: 'margerite mohn greiskraut moehre weidenroeschen',
  schweden: NORDEN, norwegen: 'weidenroeschen lupine margerite fingerhut glockenblume', finnland: NORDEN, lappland: 'weidenroeschen glockenblume hahnenfuss',
  masowien: OSTEN, schlesien: OSTEN, litauen: 'kornblume margerite rainfarn wegwarte lupine', boehmen: 'margerite wegwarte lupine mohn rainfarn', slawonien: 'wegwarte mohn moehre rainfarn', kroatien: 'strohblume wegwarte fenchel moehre',
  england: 'margerite fingerhut greiskraut hahnenfuss kerbel weidenroeschen', schottland: 'fingerhut glockenblume weidenroeschen greiskraut margerite', irland: 'montbretie fingerhut hahnenfuss margerite greiskraut',
  malta: 'fenchel moehre wegwarte', florida: 'maedchenauge phlox kokardenblume wandelroeschen', suedstaaten: 'rudbeckia phlox maedchenauge moehre sonnenhut',
  texas: 'kokardenblume sonnenblume phlox rudbeckia', praerie: 'sonnenblume prachtscharte rudbeckia sonnenhut goldrute', neuengland: 'aster goldrute rudbeckia moehre margerite', grosseseen: 'goldrute rudbeckia moehre prachtscharte wegwarte aster',
  rockies: 'kastilleja lupine sonnenblume weidenroeschen', suedwesten: 'wuestengold', grossesbecken: 'kastilleja sonnenblume', kalifornien: 'goldmohn goldmohn lupine', pazifik: 'lupine fingerhut weidenroeschen margerite moehre',
  mexiko: 'cosmea sonnenblume wuestengold', karibik: 'wandelroeschen', jordanien: '', armenien: 'mohn koenigskerze wegwarte moehre', kap: 'kapringelblume', japan: 'cosmea ballonblume weidenroeschen',
};

const wiesen = new Map();
/**
 * Was in der Gegend key am Rand wächst: { arten: [{ form, farben, gross }], ab: wie selten es blüht (gras.js grasRand), halme:
 * Anteil der Grasbüschel, die auf ihrem Boden Platz finden }.
 */
export function wiesenflor(key) {
  let w = wiesen.get(key);
  if (!w) {
    const { gruen } = BODEN[key] ?? BODEN.mitte;
    const arten = (FLOR[key] ?? FLOR.mitte).split(' ').filter(Boolean).map((n) => ({ form: ARTEN[n][0], farben: ARTEN[n][1].map((f) => BLUMEN[f]), gross: ARTEN[n][2] ?? 1 }));
    // (auf nackter Erde steht nur hier und da ein Büschel, und noch seltener blüht eins)
    wiesen.set(key, (w = { arten, ab: arten.length ? 0.02 + 0.4 * (1 - gruen) : Infinity, halme: 0.35 + 0.65 * gruen }));
  }
  return w;
}

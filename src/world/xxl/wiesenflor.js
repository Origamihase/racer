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
  marsch: KUESTE, altesland: KUESTE, nordseeinsel: KUESTE, foehr: KUESTE, knicks: KUESTE, ostsee: 'mohn kornblume margerite greiskraut moehre', moor: KUESTE,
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

// Erster und letzter Blühmonat vor Ort, einschließlich. Die Kapringelblume
// hat hier bereits den südafrikanischen Frühling. Belege in plan/GEGENDEN.md.
const BLUETE = {
  margerite: [5, 9], strauchmargerite: [1, 12], hahnenfuss: [5, 10], wuestengold: [4, 10],
  lichtnelke: [5, 6], wegwarte: [6, 10], arnika: [5, 8], aster: [8, 10],
  goldmohn: [3, 7], cosmea: [7, 10], ballonblume: [7, 8], maedchenauge: [4, 8],
  mohn: [5, 7], kornblume: [6, 9], flockenblume: [6, 10], rudbeckia: [7, 9],
  sonnenblume: [7, 9], sonnenhut: [6, 8], kokardenblume: [5, 9], kapringelblume: [8, 10],
  lupine: [5, 8], fingerhut: [6, 8], weidenroeschen: [6, 8], natternkopf: [5, 9],
  taginaste: [5, 7], koenigskerze: [6, 8], enzian: [6, 8], glockenblume: [6, 9],
  lavendel: [6, 8], prachtscharte: [7, 9], kastilleja: [5, 8], montbretie: [7, 10],
  moehre: [5, 9], kerbel: [4, 7], schafgarbe: [5, 9], rainfarn: [6, 9],
  greiskraut: [7, 7], goldrute: [7, 10], fenchel: [6, 9], strohblume: [5, 8],
  phlox: [3, 7], wandelroeschen: [1, 12],
};

const wiesen = new Map();
/**
 * Was in der Gegend key am Rand wächst: { arten: [{ form, farben, gross, ruht }], ab: wie selten es blüht (gras.js grasRand), halme:
 * Anteil der Grasbüschel, die auf ihrem Boden Platz finden }.
 */
export function wiesenflor(key, kalender) {
  const monat = kalender ? new Date(kalender.datum).getMonth() + 1 : 0;
  if (!wiesen.has(key)) wiesen.set(key, []);
  const monate = wiesen.get(key);
  let w = monate[monat];
  if (!w) {
    const { gruen } = BODEN[key] ?? BODEN.mitte;
    // Die Reihenfolge bleibt fest, sonst kämen die Blumen jeden Monat woanders heraus.
    const arten = (FLOR[key] ?? FLOR.mitte).split(' ').filter(Boolean).map((n) => {
      const [form, farben, gross = 1] = ARTEN[n];
      const [von, bis] = BLUETE[n];
      return { form, farben: farben.map((f) => BLUMEN[f]), gross, ruht: monat > 0 && (monat < von || monat > bis) };
    });
    // (auf nackter Erde steht nur hier und da ein Büschel, und noch seltener blüht eins)
    w = { arten, ab: arten.length ? 0.02 + 0.4 * (1 - gruen) : Infinity, halme: 0.35 + 0.65 * gruen };
    monate[monat] = w;
  }
  return w;
}

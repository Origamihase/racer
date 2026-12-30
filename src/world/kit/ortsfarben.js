// Farben der Häuser eines Orts (30.12.2026, Eigentümer: „Geh bitte nochmal jede Stadt durch. Suche nach Fehlern und
// Optimierungspotenzial.“): In 127 von 427 Orten trugen sieben von zehn Häusern denselben Ton. Zilshausen war schwarz,
// Schwangau braun, Meldorf rot, Beverungen beige, obwohl der Steckbrief auch andere Farben nennt: Häuser aus Backstein, Schiefer
// oder Holz nahmen immer nur die Töne ihres Baustoffs, und weiß und creme sehen auf der Straße gleich aus.
//
// Hier steht, welche Farben ein Haus in einem Ort tragen kann: zuerst die des Steckbriefs, auch an gemauerten und verkleideten
// Häusern (geschlämmter Backstein, weiß gestrichene Verschalung, verputztes Obergeschoss), und wo sie zu ähnlich sind, zwei bis
// drei Töne mehr, die zur Bauweise passen. Rein rechnerisch, ohne three.js.
import { PAL } from './palette.js';
import { WALLS } from './steckbrief.js';
import { abstand } from './kulisse.js';
import { stil } from './stil.js';

/** Ab diesem Abstand (kulisse.js) liest man zwei Wände auf der Straße als zwei Farben. */
export const VERSCHIEDEN = 12;

// Weiß heißt weiß: Der Stilfilter macht aus diesen Tönen Hellgrau und Beige (0xfaf7f0 wird 0xe4d8c8), und die Sonne scheint warm.
// Neben den Fensterrahmen wirkten die Bädervillen in Binz sandfarben. PAL.tuenche ist deshalb einen Hauch kühl. „Am häufigsten sind
// die Fassaden in weiß getüncht“ (de.wikipedia.org/wiki/Bäderarchitektur)
const WEISS = new Map([...new Set([...WALLS.weiss, ...WALLS.bad, WALLS.mittelmeer.at(-1)])].map((c, i) => [c, PAL.tuenche[i % PAL.tuenche.length]]));
/** Der Anstrich zu einem Ton aus den Paletten der Steckbriefe. */
export const anstrich = (c) => WEISS.get(c) ?? c;

// Woraus die Häuser einer Bauweise sind (Paletten in steckbrief.js) und welcher Teil von ihnen eine andere Farbe aus dem
// Steckbrief trägt. bunt: Holzhäuser in Skandinavien, Reihenhäuser in Großbritannien und Amerika sind gestrichen, wie der Ort es sagt
const STOFF = {
  brick: { aus: ['backstein', 'klinker', 'gelbklinker'], putz: 0.34 },
  dutch: { aus: ['backstein', 'klinker', 'gelbklinker'], putz: 0.34 },
  schiefer: { aus: ['schiefer'], putz: 0.42 },
  sandstein: { aus: ['sandrot', 'sandgelb'], putz: 0.42 },
  alpine: { aus: ['holz'], putz: 0.4 },
  schwarzwald: { aus: ['holz'], putz: 0.25 },
  nordic: { aus: ['falun', 'holz'], bunt: true },
  british: { aus: ['backstein', 'klinker', 'gelbklinker'], bunt: true },
  american: { aus: ['backstein', 'klinker'], bunt: true },
};
// Was zur Bauweise passt, wenn die Farben des Steckbriefs einander zu ähnlich sind: dieselben Putzfarben, die ihre Häuser in
// haus-regionen.js tragen, nur kräftiger. Pariser Haustein, der Kalkstein der Levante und Japan bleiben einfarbig, das ist ihr Bild.
// Bäder: „die seltenen nicht-weißen Pendants“ in „Bordeauxrot, Olivgrün, Beige und Blau“ (Wikipedia, wie oben)
const DAZU = {
  default: 'gelb rose gruen blau', fachwerk: 'ocker rose weiss gruen', schiefer: 'weiss gelb', kurort: 'gelb rose blau', gruenderzeit: 'sandgelb rose grau gelb',
  sandstein: 'weiss sandgelb creme', brick: 'weiss gelbklinker', dutch: 'gelbklinker weiss', alpine: 'gelb rose weiss gruen', schwarzwald: 'rose gelb gruen',
  barock: 'barock', platte: 'saniert blau gruen', nachkrieg: 'gelb gruen rose blau', baeder: 'blau creme gruen', med: 'mittelmeer rose', nordic: 'gelb falun blau weiss',
  british: 'creme gruen', american: 'pastell', laube: 'ocker rose gruen', kolonial: 'kolonial', altstadt: 'altstadt',
};
const SELTEN = { baeder: 0.15 }; // so viele Häuser dürfen aus der Reihe fallen, sonst DAZU_ANTEIL
const DAZU_ANTEIL = 0.4;
const EINFARBIG = 0.6; // ab diesem Anteil eines Tons kommt etwas dazu
const PLAETZE = 24; // so lang ist die Liste, aus der das Haus eine Farbe zieht

const gleich = (a, b) => abstand(stil(a, true), stil(b, true)) < VERSCHIEDEN;
/** Anteil des häufigsten Tons in einer Liste. */
export const groessterAnteil = (liste) => Math.max(...liste.map((c) => liste.filter((q) => gleich(c, q)).length)) / liste.length;
/** Eine Liste, in der anteil der Plätze auf b entfällt, der Rest auf a, beide der Reihe nach. */
const mische = (a, b, anteil) => {
  const n = Math.round(PLAETZE * anteil);
  return Array.from({ length: PLAETZE }, (_, i) => (i < n ? b[i % b.length] : a[(i - n) % a.length]));
};
/** Bis zu drei Töne aus DAZU, die sich von allen in liste und voneinander abheben; h: je Ort andere. */
function dazu(kleid, liste, h) {
  const out = [];
  const palettes = (DAZU[kleid] ?? '').split(' ').filter(Boolean);
  // (reihum aus jeder Palette eine: Sonst wären es drei Gelbtöne)
  for (let k = 0; k < 4 && out.length < 3; k++) for (const p of palettes) {
    const c = anstrich(WALLS[p][(h + k) % WALLS[p].length]);
    if (out.length < 3 && ![...liste, ...out].some((q) => gleich(c, q))) out.push(c);
  }
  return out;
}

/** Bauweise eines Hauses: aus seinem Namen („townHouse1@brick-eckr“), ohne Angabe die erste des Orts. */
export const kleidVon = (name, prof) => /@([a-z]+)/.exec(name)?.[1] ?? prof.looks[0][0];

/**
 * Die Farben, aus denen ein Haus in diesem Ort zieht (häufige stehen öfter da): name und info des Bausteins, prof der aufgelöste
 * Steckbrief (steckbrief.js), h eine feste Zahl des Orts, grund: Töne des Baustoffs, wenn der Steckbrief keinen nennt.
 */
export function hausfarben(name, info, prof, h, grund) {
  const kleid = kleidVon(name, prof);
  const stoff = info.material ? STOFF[kleid] : null;
  const toene = (filter) => [...new Set(prof.farben.filter(([p]) => filter(p)).flatMap(([, t]) => t.map(anstrich)))];
  if (stoff) {
    const stein = toene((p) => stoff.aus.includes(p));
    const putz = toene((p) => !stoff.aus.includes(p));
    if (stoff.bunt && putz.length) return erweitert(kleid, [...stein, ...putz], h);
    const roh = stein.length ? stein : grund;
    // (nennt er sonst nichts, ist es ein Haus von vieren)
    const anders = putz.length ? putz.filter((c) => !roh.some((q) => gleich(c, q))) : dazu(kleid, roh, h);
    return anders.length ? mische(roh, anders, putz.length ? stoff.putz : 0.26) : roh;
  }
  if (info.material) return grund;
  const walls = prof.walls.map(anstrich);
  return walls.length ? erweitert(kleid, walls, h) : info.tints ?? [];
}
/** Die Farben selbst, oder mit ein paar mehr, wenn sie auf der Straße fast alle gleich aussehen. */
function erweitert(kleid, liste, h) {
  if (groessterAnteil(liste) < EINFARBIG) return liste;
  const mehr = dazu(kleid, liste, h);
  return mehr.length ? mische(liste, mehr, SELTEN[kleid] ?? DAZU_ANTEIL) : liste;
}

// Die Gäste am Stand mit den Glückskeksen (kekse.js), die bei jedem Besuch andere sind: echte Leute aus dem SkylineTV-Discord
// (data-discord.js), wie sie der Eigentümer genannt hat (#657, 29.12.2026: „Die Leute sollen sich abwechseln.“). Wer dran ist, sagt
// game/erlebnis.js. Hier steht, wie sie aussehen und was auf dem Namensschild an ihrem Keks steht.
//
// Wie jemand wirklich aussieht, wissen wir nicht, und aus einem Anzeigenamen raten wir es nicht: Alle sind freundliche Plüschleute ohne Bart,
// Zopf und Rock. Frisur, Farben, Mütze, Schal und Brille kommen aus dem Namen, so sieht jeder immer gleich aus und kaum einer wie der andere.
import { Bau, CITY, PAL, compose, mix, rng } from '../kit/citycore.js';
import { KEKS_FARBEN as C } from '../kit/kekse.js';
import { leuchtschrift, schreibbar, zeilenbreite } from '../kit/leuchtschrift.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { koerper } from '../kit/figur.js';
import { clamp, hashString, ohneWurf } from '../../util.js';

const [, , GRUEN, GELB, LILA, ORANGE, TUERKIS, ROSA] = CITY.cloth;
/** Farben für Jacke und Pullover, dazu ihr Farbton: Zwei Gäste zusammen tragen nie denselben. Rot, Blau und Graugrün haben die Frau, der Fan und der Herr. */
const OBEN = [
  [mix(ORANGE, PAL.hay, 0.3), 'gelb'], [mix(GRUEN, PAL.stone, 0.1), 'gruen'], [mix(LILA, PAL.stone, 0.05), 'lila'], [mix(GELB, PAL.stone, 0.08), 'gelb'], [mix(TUERKIS, PAL.stone, 0.08), 'tuerkis'],
  [mix(ROSA, PAL.stone, 0.06), 'rosa'], [mix(PAL.petrol, PAL.frame, 0.2), 'tuerkis'], [mix(PAL.rust, PAL.stone, 0.15), 'rost'], [mix(CITY.sandDark, PAL.frame, 0.3), 'gelb'], [mix(LILA, PAL.ink, 0.4), 'lila'],
  [mix(PAL.fir, PAL.frame, 0.2), 'gruen'],
];
const FRISUREN = ['kurz', 'tolle', 'scheitel', 'locken', 'bubi'];
// (kein graues Haar: Auch das wäre geraten)
const [BRAUN, SCHWARZ, BLOND, , ROT] = CITY.hair;
const HAARE = [BRAUN, mix(BRAUN, SCHWARZ, 0.5), BLOND, mix(BLOND, BRAUN, 0.5), mix(ROT, BRAUN, 0.35)];
const HOSEN = [PAL.darkMetal, mix(PAL.marine, PAL.frame, 0.2), mix(PAL.granite, PAL.darkMetal, 0.5), mix(PAL.marine, PAL.granite, 0.3)];
/** Was aus dem Baukasten der Menschen (garderobe.js) nicht dazugehört: Beide Hände müssen frei sein, und nichts verdeckt den Zettel. */
const WEG = ['tasche', 'umhaenge', 'rucksack', 'stock', 'schirm', 'telefon', 'gitarre', 'hund', 'rockLang', 'eng', 'schal', 'schuerze', 'brille', 'aermel', 'bauch', 'hut', 'bart', 'handschuh'];

/** Der Steckbrief zu einem Namen (kit/figur.js). blaueMuetze: wer sie für seinen Zettel braucht, nicht: diesen Farbton (look.ton) hat schon jemand. */
export function gastLook(name, { blaueMuetze = false, nicht = null } = {}) {
  const saat = hashString('Keksgast ' + name);
  const r = rng(saat);
  const aus = (l) => l[Math.floor(r() * l.length)];
  const look = kleide('mann', saat % 1000, 12);
  for (const k of WEG) delete look[k];
  let i = Math.floor(r() * OBEN.length);
  while (OBEN[i][1] === nicht) i = (i + 1) % OBEN.length;
  const [oben, ton] = OBEN[i];
  Object.assign(look, {
    ton,
    s: 0.96 + 0.02 * Math.floor(r() * 4), statur: 0.94 + 0.04 * Math.floor(r() * 4), gross: 1,
    oben: aus(['jacke', 'jacke', 'hoodie', 'pulli', 'mantel']), unten: 'hose', schuh: aus(['sneaker', 'stiefel']), haar: aus(FRISUREN),
  });
  const [hut, schal, brille] = [r(), r() < 0.35, r() < 0.2];
  if (blaueMuetze || hut < 0.36) Object.assign(look, { hut: 'muetze', bommel: !blaueMuetze && r() < 0.6 });
  else if (hut < 0.56) look.hut = 'kappe';
  if (schal) look.schal = true;
  if (brille) look.brille = true;
  // (Mütze und Schal in einem anderen Farbton als die Jacke)
  const andere = OBEN.filter(([, t]) => t !== ton).map(([f]) => f);
  const kopf = aus(andere);
  const dunkel = (look.farben.haut & 255) < 0x70;
  Object.assign(look.farben, {
    haar: dunkel ? mix(SCHWARZ, BRAUN, 0.5 * r()) : aus(HAARE), oben, zweit: r() < 0.6 ? C.papier : mix(oben, PAL.ink, 0.25), hose: aus(HOSEN), schuh: look.schuh === 'sneaker' ? C.papier : PAL.timber, sohle: C.papier,
    hut: kopf, hut2: mix(kopf, C.papier, 0.4), schal: aus(andere),
  });
  // (auf dem Zettel steht „schwarz“, sie ist aber dunkelblau)
  if (blaueMuetze) Object.assign(look.farben, { hut: mix(PAL.marine, PAL.darkMetal, 0.5), hut2: mix(PAL.marine, PAL.darkMetal, 0.3) });
  return look;
}

/** Maße des Namensschilds (m): Es hängt so weit unter dem Knick des Kekses, ist so hoch und je nach Name so breit. */
export const SCHILD = { oben: 0.14, h: 0.078, von: 0.16, bis: 0.34 };
/** Was auf dem Schild von name steht, und wie groß. */
export function schildMass(name) {
  const text = schreibbar(name);
  const w = clamp(zeilenbreite(text, 0.042) + 0.036, SCHILD.von, SCHILD.bis);
  return { text, w, groesse: Math.min(0.042, (w - 0.036) / zeilenbreite(text, 1)) };
}
/** Das Namensschild an einem Keks: Es hängt an einer Schnur, sein Ursprung ist oben im Knick des Kekses. */
function schild(b, name) {
  const { F } = b;
  const { h, oben } = SCHILD;
  const { text, w, groesse } = schildMass(name);
  for (const s of [-1, 1]) F.rod([s * 0.003, 0.004, 0], [s * 0.035, -oben - 0.008, 0], 0.0028, C.linie, { seg: 6 });
  F.extrude([[-w / 2, -oben - h], [w / 2, -oben - h], [w / 2, -oben - 0.018], [w / 2 - 0.018, -oben], [-w / 2 + 0.018, -oben], [-w / 2, -oben - 0.018]], -0.0025, 0.0025, C.papier, { caps: 'fb' });
  for (const seite of [0, Math.PI]) b.xf([0, 0, 0], [0, seite, 0], 1, () => leuchtschrift(b, text, 0, -oben - h / 2 - groesse / 2, 0.0032, groesse, C.schrift, { teil: F, dick: 0.085 }));
}

/** Zwei Listen von Gästen, bei denen niemand neu gebaut werden muss. */
export const gleicheGaeste = (a, b) => a.length === b.length && a.every((x, i) => x.name === b[i].name && (x.akt === 'muetze') === (b[i].akt === 'muetze'));

/** Die Gäste gaeste ([{ name, akt }], game/erlebnis.js), in Teilen gebaut: [{ fig, K, look, schild }]. */
export function* gaesteRaten(core, gaeste) {
  const raus = [];
  for (const { name, akt } of gaeste) {
    const look = gastLook(name, { blaueMuetze: akt === 'muetze', nicht: raus[0]?.look.ton });
    const fig = yield* einzelnerRaten(core, look);
    fig.name = 'Gast: ' + name;
    const am = ohneWurf(() => {
      const b = new Bau({ fade: 1, low: 1 });
      schild(b, name);
      return compose(core, [{ g: b.done({}) }], { shadows: true });
    });
    am.name = 'Namensschild: ' + name;
    raus.push({ fig, K: koerper(look), look, schild: am });
    yield;
  }
  return raus;
}

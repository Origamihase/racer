// Kaugummiautomaten in den Orten (der Besitzer am 29.11.2026: „Kaugummiautomaten wären eine gute Sidequest“ – und zum
// Vorschlag: „Das klingt gut“). Rein rechnerisch (ohne three.js, auch für die Node-Tests): welcher Ort einen Automaten
// hat, wo er an der Ortsdurchfahrt steht und welche Kammern er hat. Die Welt baut ihn aus diesem Plan (Eintrag
// 'kaugummi' in signplan.js, gebaut von signs.js mit models/kaugummiautomat.js; der Ortsplan hält ihm den Platz frei
// wie einem Blitzer, kit/layout.js Regel 8), das Spiel bietet ihn aus demselben Plan an (game/kaugummi.js) – eine
// Wahrheit.
//
// Der echte Hintergrund (SkylineTV-Wiki):
// - Nur in Deutschland: Im Stream aus Monaco und Nizza (09.03.2022) hält das Wiki fest, dass „in Deutschland
//   Kaugummiautomaten die Straßen zieren“, in Nizza aber nicht.
// - Gifhorn: Der Stream „Tesla-Navi ferngesteuert“ (06.02.2022) endete mit Kanalpunktewetten an einem Kaugummiautomaten
//   in unmittelbarer Nähe des Supermarkt-Parkplatzes, an dem das Navi-Ziel lag. Hier steht er gleich hinter dem
//   Brunnenplatz, dem Ziel des Orts in diesem Spiel.
// - Alsfeld (Karton-Action, 12.02.2022): Kanalpunktewetten an einem Kaugummiautomaten, „wobei die rechte Ausgabesäule
//   sich als defekt erwies“. Hier gibt die rechte Kammer nie etwas heraus.
// - Borken (Hessen): der siebenkammrige Automat in Dillich (Stream 483, 24.03.2022, „Am 7-Fach-Kaugummiautomaten“).
// - Die Kammern und Preise des Dillicher Automaten: Kaugummis der Sorte „Supers Assorted“ für 10 Cent, „Sticky Fun“
//   (Glibber-Spielzeug) und „Cola Gum Balls“ für 20 Cent, in einigen Kammern Kleinspielzeug. Die Sortennamen auf den
//   Schildern sind Markennamen: Hier heißen die Kammern beschreibend (Regel des Besitzers: keine echten Marken).
//
// Ortskoordinaten wie im Stadtbaukasten (kit/layout.js): u = Meter ab Ortsbeginn, x seitlich (eigene Spur 9,0,
// Bordstein rechts 11,0, Streifen bis 13,2, Häuserflucht 16,0). Der Automat hängt an einem verzinkten Pfosten hinten im
// Streifen, die Front zum heranfahrenden Wagen; wer ihn benutzt, steht im Streifen vor ihm.
import { places } from '../../map/graph.js';
import { hashKey } from '../kit/layout.js';
import { POST_ZONE, squareOf } from './plan.js';
import { chargeOf, steleOf, CHARGE } from './charge.js';
import { schrankeOf } from './schranke.js';
import { camerasOf } from './blitzer.js';
import { RIVER, riverOfSec, riverSpan } from '../../map/rivers.js';

export const AUTOMAT = {
  share: 0.34, // Anteil der deutschen Orte mit Automat (die drei echten haben immer einen)
  from: 70, // im Ort frühestens hier (hinter Ortstafel, Schranke und den ersten Laternen) …
  end: 50, // … und spätestens so weit vor dem Ortsende
  keep: 26, // so weit bleibt er von Ladepark, Stele, Schranke, Blitzer, Brunnenplatz und Brücke weg
  after: 18, // Gifhorn: so weit hinter dem Brunnenplatz
  x: 12.9, // Pfosten hinten im Streifen (der Gehweg beginnt bei 13,2)
  // Halt: Der Wagen steht in der eigenen Spur mit seiner Mitte so weit vor dem Automaten (bis back dahinter, ahead
  // davor, höchstens lane Meter neben der Spurmitte und langsamer als still m/s), dann bietet ihn der Rand an
  stop: { at: -1.2, back: 7, ahead: 3, lane: 2, still: 0.3 },
  // Maße des Gehäuses je Kammer (models/kaugummiautomat.js baut danach): Breite, Höhe, Tiefe, Unterkante
  w: 0.2,
  wNarrow: 0.165, // beim Siebenfachen sind die Kammern schmaler
  h: 0.62,
  d: 0.19,
  y: 0.72,
};

/**
 * Die Kammerarten: Name auf dem Schild, Preis je Ziehung (Euro), was herauskommt (Farben mit Gewicht) und wie oft
 * eine Münze verschwindet, ohne dass etwas kommt (Scambetrug: „liegt vor, wenn trotz eingeworfener Münze kein
 * Automateninhalt gezogen werden kann“, Wiki). Gezogen wurde in Dillich viel, ein Scambetrug kam in 25 Ziehungen der
 * Wetten 2 und 3 nicht vor: selten also.
 */
export const KAMMER = {
  bunt: {
    name: 'Bunte Kaugummis',
    preis: 0.1,
    scam: 0.04,
    ding: 'Kaugummi',
    farben: { rot: 0.24, weiss: 0.2, gelb: 0.15, gruen: 0.14, blau: 0.11, orange: 0.1, rosa: 0.06 },
  },
  glibber: {
    name: 'Glibber-Spielzeug',
    preis: 0.2,
    scam: 0.05,
    ding: 'Glibber-Spielzeug',
    farben: { gelb: 0.3, gruen: 0.24, rot: 0.18, blau: 0.16, lila: 0.12 },
  },
  cola: { name: 'Cola-Kugeln', preis: 0.2, scam: 0.02, ding: 'Cola-Kugel', farben: { braun: 1 } },
  spielzeug: {
    name: 'Kleinspielzeug',
    preis: 0.2,
    scam: 0.05,
    ding: 'Kleinspielzeug',
    farben: { ring: 0.3, flummi: 0.3, figur: 0.25, sticker: 0.15 },
  },
};

/** Farben und Dinge, wie das Heft und der Chat sie nennen. */
export const FARBE = {
  rot: 'rot', weiss: 'weiß', gelb: 'gelb', gruen: 'grün', blau: 'blau', orange: 'orange', rosa: 'rosa', lila: 'lila', braun: 'braun',
  ring: 'Plastikring', flummi: 'Flummi', figur: 'Minifigur', sticker: 'Sticker',
};

/** Farben der Dinge (Kugeln, Kapseln; das Heft im Album malt sie so). */
export const BALL = {
  rot: '#d8262b', weiss: '#f2efe6', gelb: '#f6cf2a', gruen: '#3aa84a', blau: '#2c6ddb', orange: '#f2862a', rosa: '#f39ac2', lila: '#8f58d8', braun: '#5b3420',
  ring: '#e0b43a', flummi: '#e8473f', figur: '#47a7e8', sticker: '#f6cf2a',
};

/** Die drei echten Automaten des Wikis (Schlüssel der Karte). */
export const ECHT = {
  Gifhorn: { kammern: ['bunt', 'cola', 'glibber'], farbe: 'rot', datum: '06.02.2022', echt: 'gifhorn' },
  // (die rechte Ausgabesäule ist defekt: Dort kommt nie etwas)
  Alsfeld: { kammern: ['bunt', 'cola', 'glibber'], farbe: 'rot', defekt: 2, datum: '12.02.2022', echt: 'alsfeld' },
  'Borken (Hessen)': { kammern: ['bunt', 'glibber', 'cola', 'spielzeug', 'bunt', 'glibber', 'spielzeug'], farbe: 'rot', datum: '24.03.2022', echt: 'dillich' },
};

/** Gehäusefarben der übrigen Automaten (die meisten rot wie die echten). */
const FARBEN = ['rot', 'rot', 'rot', 'rot', 'blau', 'gruen', 'gelb'];
// Kammern der übrigen: immer bunte Kaugummis, dazu eine oder zwei andere
const SATZ = [['bunt', 'cola'], ['bunt', 'glibber'], ['bunt', 'cola', 'glibber'], ['bunt', 'glibber', 'cola'], ['bunt', 'spielzeug'], ['bunt', 'cola', 'spielzeug'], ['bunt', 'glibber', 'spielzeug', 'cola']];

const frac = (h) => (h % 10007) / 10007;

/** Hat dieser Ort der Karte einen Kaugummiautomaten? (fest je Ort, nur in Deutschland) */
export function hatAutomat(p) {
  if (!p || p.cc !== 'DE') return false;
  return !!ECHT[p.key] || frac(hashKey('Kaugummiautomat ' + p.key)) < AUTOMAT.share;
}

/** Alle Orte der Karte mit Automat (für das Heft: so viele gibt es). */
let alle = null;
export function automatenOrte() {
  if (!alle) alle = places.filter(hatAutomat);
  return alle;
}

/** Wie der Automat eines Orts aussieht: Kammern, Gehäusefarbe, kaputte Kammer (Index oder −1), echter Hintergrund. */
export function automatArt(p) {
  const e = ECHT[p.key];
  if (e) return { kammern: e.kammern.slice(), farbe: e.farbe, defekt: e.defekt ?? -1, echt: e.echt, datum: e.datum };
  const h = hashKey('Kaugummikammern ' + p.key);
  return { kammern: SATZ[h % SATZ.length].slice(), farbe: FARBEN[(h >>> 8) % FARBEN.length], defekt: -1, echt: null, datum: null };
}

/** Bereiche einer Ortsdurchfahrt (u), in denen kein Automat steht. */
function keepOut(sec) {
  const K = AUTOMAT.keep;
  const out = [];
  const c = chargeOf(sec);
  if (c) {
    // Auch vor dem Automaten soll nur seine Aktion angeboten werden. Hinter der Säule reicht
    // das Ladeangebot weiter als der gebaute Park. Ein Dezimeter Reserve für das Runden in spot.
    const ende = sec.postAt ? sec.postAt.halt + POST_ZONE.ahead + AUTOMAT.stop.back - AUTOMAT.stop.at + 0.1 : 0;
    out.push([c.u - CHARGE.half - K, Math.max(c.u + CHARGE.half + K, ende)]);
  }
  const st = steleOf(sec);
  if (st) out.push([st.u - K, st.u + K]);
  const sb = schrankeOf(sec);
  if (sb) out.push([sb.u - K, sb.u + K]);
  for (const cam of camerasOf(sec)) out.push([cam.u - K, cam.u + K]);
  const q = squareOf(sec);
  if (q) out.push([q.s0 - sec.s0 - K, q.s1 - sec.s0 + K]);
  const rv = riverOfSec(sec, places);
  if (rv) {
    const [u0, u1] = riverSpan(rv, RIVER.deck[0], RIVER.deck[1], rv.bank);
    out.push([u0 - K, u1 + K]);
  }
  // die Tafel einer Ladesäule hinter dem Brunnenplatz (signplan.js): 50 m davor
  if (sec.postAt && sec.postAt.after) out.push([sec.postAt.u - sec.postAt.sign - K, sec.postAt.u - sec.postAt.sign + K]);
  return out;
}

/** Platz im Ort (u) oder null, wenn keiner frei bleibt. */
function spot(sec, p) {
  const len = sec.s1 - sec.s0;
  const a = AUTOMAT.from;
  const b = len - AUTOMAT.end;
  if (b <= a) return null;
  const out = keepOut(sec);
  const free = (u) => u > a && u < b && !out.some(([lo, hi]) => u > lo && u < hi);
  // Gifhorn: gleich am Platz des Ziels (dem Brunnenplatz), wie am Parkplatz des Navi-Ziels am 06.02.2022 – dahinter,
  // sonst davor (dahinter steht in Gifhorn der Blitzer)
  if (ECHT[p.key]?.echt === 'gifhorn') {
    const q = squareOf(sec);
    if (q) {
      for (let k = 0; k < 16; k++) {
        const d = AUTOMAT.keep + AUTOMAT.after + (k >> 1) * 6;
        const u = k % 2 ? q.s0 - sec.s0 - d : q.s1 - sec.s0 + d;
        if (free(u)) return Math.round(u * 10) / 10;
      }
    }
  }
  const h = hashKey('Kaugummiplatz ' + p.key);
  for (let k = 0; k < 16; k++) {
    const u = a + frac(h + k * 7919) * (b - a);
    if (free(u)) return Math.round(u * 10) / 10;
  }
  // Kein Zufallsplatz frei (kurze Orte mit Ladepark, Blitzer und Brunnenplatz, etwa Dassow und Torfhaus): die Mitte
  // der längsten freien Lücke. Sonst zählte das Heft einen Automaten (hatAutomat), der nirgends steht, und „x von N
  // Automaten“ ließe sich nie füllen (Audit 11 R44-P1).
  const cuts = [a, b, ...out.flat()].filter((u) => u >= a && u <= b).sort((x, y) => x - y);
  let best = null;
  for (let i = 0; i + 1 < cuts.length; i++) {
    const m = (cuts[i] + cuts[i + 1]) / 2;
    if (free(m) && (!best || cuts[i + 1] - cuts[i] > best[1])) best = [m, cuts[i + 1] - cuts[i]];
  }
  return best ? Math.round(best[0] * 10) / 10 : null;
}

const cache = new WeakMap();
/**
 * Der Kaugummiautomat einer Ortsdurchfahrt oder null: { key, place, u (ab Ortsbeginn), s (Meter der Fahrt), x, frame,
 * kammern, farbe, defekt, echt, datum, w (Breite einer Kammer) }. Nicht am Start, nicht in Ladeparks hinter Ausfahrten,
 * nur in Orten mit Automat (hatAutomat). Derselbe Abschnitt bekommt denselben.
 */
export function automatOf(sec) {
  if (!sec) return null;
  if (cache.has(sec)) return cache.get(sec);
  let a = null;
  const p = sec.kind === 'stadt' && !sec.start ? places[sec.place] : null;
  if (p && hatAutomat(p)) {
    const u = spot(sec, p);
    if (u !== null) {
      const art = automatArt(p);
      a = {
        key: 'kaugummi|' + sec.id + '|' + Math.round(u * 10),
        place: sec.place,
        u,
        s: sec.s0 + u,
        x: AUTOMAT.x,
        frame: sec.frame,
        w: art.kammern.length > 4 ? AUTOMAT.wNarrow : AUTOMAT.w,
        ...art,
      };
    }
  }
  cache.set(sec, a);
  return a;
}

/**
 * Was der Ortsplan rund um den Automaten frei hält (kit/layout.js Regel 8, je ein Kasten ±0,9 m quer, ±1 m längs): den
 * Pfosten mit dem Gehäuse, den Platz davor, auf dem Mini Adam steht, und den Gehweg daneben, von dem aus die Kameras der
 * Ziehung schauen. Bäume, Laternen, Bänke und parkende Autos stehen dort nicht.
 */
export function automatFrei(a) {
  const half = automatBreite(a) / 2;
  const out = [];
  for (let dx = -half + 0.5; dx < half + 0.5; dx += 1.4) out.push({ u: a.u, x: a.x + Math.min(dx, half - 0.4) });
  // der Streifen davor und dahinter (auch keine parkenden Autos) und der Gehweg daneben
  for (let du = -5.4; du <= 4.2; du += 1.6) out.push({ u: a.u + du, x: a.x - 0.8 });
  for (const du of [-1.6, -3.2, 1.4]) out.push({ u: a.u + du, x: a.x + 1.5 });
  out.push({ u: a.u - 4.6, x: a.x + 1.8 });
  return out;
}

/** Breite des ganzen Gehäuses (alle Kammern nebeneinander). */
export const automatBreite = (a) => a.kammern.length * a.w;

/**
 * Steht der Wagen (Mitte bei s, seitlich x, Tempo v in m/s) so neben dem Automaten a, dass er ihn benutzen kann?
 * (AUTOMAT.stop: in der eigenen Spur, knapp vor oder neben ihm, fast still)
 */
export function nebenAutomat(a, s, x, v, lane = 9) {
  if (!a) return false;
  const d = s - (a.s + AUTOMAT.stop.at);
  return Math.abs(v) <= AUTOMAT.stop.still && d >= -AUTOMAT.stop.back && d <= AUTOMAT.stop.ahead && Math.abs(x - lane) <= AUTOMAT.stop.lane;
}

// Parklücke am Weihnachtsmarkt (der Besitzer am 22.12.2026: „Man könnte sich bei den Weihnachtsmärkten auf einen Parkplatz
// stellen. Dann beginnt eine Szene, ähnlich wie beim Kaugummiautomaten.“ Und danach: „Bei den Weihnachtsmärkten sollen
// einige Autos parken. Für Mini Adam ist aber immer eine Lücke frei, damit er auch parken kann.“). Rein rechnerisch, ohne
// three.js: wo die Lücke liegt, wie weit ihr Bordstein zurückweicht und wo der Wagen parkt. Alle
// fragen hier nach: der Straßenbau (roadkit.js), der Ortsplan (kit/weihnachtsmarkt-plan.js: Schild, parkende Autos, was in
// ihr stünde), die Parkfahrt (parkfahrt.js) und das Spiel (game/marktkauf.js). Welche Ortsdurchfahrt eine
// hat, sagt plan.js buchtOf.
//
// Sie ist eine Bucht rechts hinter dem Brunnen. Die Autos stehen davor und dahinter auf dem Streifen am Bordstein wie
// überall im Ort, eines zwischen der zweiten Laterne des Brunnens (höchstens 6,1 m hinter seiner Mitte) und der Lücke. In
// ihr steht an allen 33 Plätzen nichts (gemessen am Ortsplan als Durchfahrt und als Startort).
import { STREET } from '../kit/layout.js';

/** Weihnachtsmarktzeit dieser Fahrt (data-weihnachtsmarkt.js marktzeit), '' = keine: ohne Markt auch keine Bucht. */
export const MARKT = { zeit: '' };

/**
 * ab: Anfang hinter der Mitte des Brunnenplatzes, lang: Länge am Bordstein, rein/raus: So lang läuft er am Anfang und am
 * Ende schräg, tief: So weit weicht er zurück, x: Hier steht der Wagen nach dem Einparken.
 */
export const BUCHT = { ab: 10.6, lang: 19.4, rein: 2.6, raus: 6.5, tief: 2.45, x: 12 };

/** Kante des Bordsteins in der Bucht (x), dort beginnt der Gehweg. */
export const BUCHT_RAND = STREET.curbR + BUCHT.tief;

/** So weit weicht der Bordstein bei s zurück (0 … BUCHT.tief). b: { s0, s1 }, s in denselben Metern. */
export function buchtTiefe(b, s) {
  const k = Math.min((s - b.s0) / BUCHT.rein, (b.s1 - s) / BUCHT.raus);
  return BUCHT.tief * Math.min(1, Math.max(0, k));
}

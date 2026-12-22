// Parkbucht am Weihnachtsmarkt (der Besitzer am 22.12.2026: „Man könnte sich bei den Weihnachtsmärkten auf einen Parkplatz
// stellen. Dann beginnt eine Szene, ähnlich wie beim Kaugummiautomaten.“). Rein rechnerisch, ohne three.js: wo die Bucht
// liegt, wie weit ihr Bordstein zurückweicht und wie weit der Wagen darin nach rechts darf. Alle fragen hier nach: der
// Straßenbau (roadkit.js), der Ortsplan (kit/weihnachtsmarkt-plan.js: Schild, was in ihr stünde), die Grenzen des Wagens
// (plan.js limitsFor) und das Spiel (game/marktkauf.js). Welche Ortsdurchfahrt eine hat, sagt plan.js buchtOf.
//
// Sie liegt rechts gleich hinter dem Brunnen: An allen 33 Plätzen steht dort zwischen der zweiten Laterne des Brunnens
// (höchstens 5,9 m hinter seiner Mitte) und dem Ende der Bucht nichts im Streifen am Bordstein (gemessen am Ortsplan als
// Durchfahrt und als Startort; nur in Bad Hersfeld eine Laterne, die der Plan auf den Gehweg dahinter stellt).
import { STREET } from '../kit/layout.js';

/** Weihnachtsmarktzeit dieser Fahrt (data-weihnachtsmarkt.js marktzeit), '' = keine: ohne Markt auch keine Bucht. */
export const MARKT = { zeit: '' };

/**
 * ab: Anfang hinter der Mitte des Brunnenplatzes, lang: Länge am Bordstein, rein/raus: So lang läuft er am Anfang und am
 * Ende schräg, tief: So weit weicht er zurück (über den ganzen Streifen, der Gehweg dahinter bleibt), x: So steht der Wagen
 * in ihrer Mitte (für den Spurhalteassistenten und den Spurwechsel per Tipp eine zweite Spur), halb: halber Wagen samt
 * Rand, um den er früher frei wird und später enger, vor: So weit davor schrammt niemand mehr am Bordstein: Wer früh
 * einlenkt, gleitet an ihm entlang in die Bucht.
 */
export const BUCHT = { ab: 6.6, lang: 23.4, rein: 5, raus: 6.5, tief: 2.45, x: 12, halb: 2.4, vor: 18 };

/** Kante des Bordsteins in der Bucht (x), dort beginnt der Gehweg. */
export const BUCHT_RAND = STREET.curbR + BUCHT.tief;

/** So weit weicht der Bordstein bei s zurück (0 … BUCHT.tief). b: { s0, s1 }, s in denselben Metern. */
export function buchtTiefe(b, s) {
  const k = Math.min((s - b.s0) / BUCHT.rein, (b.s1 - s) / BUCHT.raus);
  return BUCHT.tief * Math.min(1, Math.max(0, k));
}

/** So weit darf die Wagenmitte bei s weiter nach rechts als in der Spur: Vorn und hinten muss der Wagen hineinpassen. */
export const buchtPlatz = (b, s) => Math.min(buchtTiefe(b, s - BUCHT.halb), buchtTiefe(b, s + BUCHT.halb));

/** Grenzen des Wagens (plan.js limitsFor, out.right steht schon) an der Bucht b bei s weiten. */
export function buchtGrenzen(b, s, out) {
  if (s < b.s0 - BUCHT.vor || s > b.s1 + BUCHT.halb) return;
  const platz = buchtPlatz(b, s);
  out.right += platz;
  // hinein schrammt niemand; wer am Ende noch nach rechts lenkt, trifft dort den Bordstein wie überall
  if (s < b.s1 - BUCHT.raus - BUCHT.halb) out.slackR = 9;
  if (platz > BUCHT.tief - 0.01) out.extraLane = BUCHT.x;
}

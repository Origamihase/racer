// Parklücke am Weihnachtsmarkt (der Besitzer am 22.12.2026: „Man könnte sich bei den Weihnachtsmärkten auf einen Parkplatz
// stellen. Dann beginnt eine Szene, ähnlich wie beim Kaugummiautomaten.“ Und danach: „Bei den Weihnachtsmärkten sollen
// einige Autos parken. Für Mini Adam ist aber immer eine Lücke frei, damit er auch parken kann.“). Rein rechnerisch, ohne
// three.js: wo die Lücke liegt, wie weit ihr Bordstein zurückweicht und wie weit der Wagen darin nach rechts darf. Alle
// fragen hier nach: der Straßenbau (roadkit.js), der Ortsplan (kit/weihnachtsmarkt-plan.js: Schild, parkende Autos, was in
// ihr stünde), die Grenzen des Wagens (plan.js limitsFor) und das Spiel (game/marktkauf.js). Welche Ortsdurchfahrt eine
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
 * Ende schräg, tief: So weit weicht er zurück (über den ganzen Streifen, der Gehweg dahinter bleibt), x: So steht der Wagen
 * in ihrer Mitte (für den Spurhalteassistenten und den Spurwechsel per Tipp eine zweite Spur), halb: halber Wagen samt
 * Rand, um den er früher frei wird und später enger, vor: So weit davor schrammt niemand mehr am Bordstein: Wer früh
 * einlenkt, gleitet neben dem parkenden Auto in die Lücke.
 */
export const BUCHT = { ab: 10.6, lang: 19.4, rein: 2.6, raus: 6.5, tief: 2.45, x: 12, halb: 2.4, vor: 18 };

const LUFT = 0.3; // so weit bleibt die Mitte einer Spur vom Rand weg (player.js LANE_MARGIN)

/** Kante des Bordsteins in der Bucht (x), dort beginnt der Gehweg. */
export const BUCHT_RAND = STREET.curbR + BUCHT.tief;

/** So weit weicht der Bordstein bei s zurück (0 … BUCHT.tief). b: { s0, s1 }, s in denselben Metern. */
export function buchtTiefe(b, s) {
  const k = Math.min((s - b.s0) / BUCHT.rein, (b.s1 - s) / BUCHT.raus);
  return BUCHT.tief * Math.min(1, Math.max(0, k));
}

/** So weit darf die Wagenmitte bei s weiter nach rechts als in der Spur: Vorn und hinten muss der Wagen hineinpassen. */
export const buchtPlatz = (b, s) => Math.min(buchtTiefe(b, s - BUCHT.halb), buchtTiefe(b, s + BUCHT.halb));

/**
 * Grenzen des Wagens (plan.js limitsFor, out.right und out.back stehen schon) an der Bucht b bei s weiten; x: So weit
 * rechts steht seine Mitte.
 */
export function buchtGrenzen(b, s, x, out) {
  if (s < b.s0 - BUCHT.vor || s > b.s1 + BUCHT.halb) return;
  const platz = buchtPlatz(b, s);
  const drin = x - out.right; // so weit steht er schon weiter rechts, als die Spur reicht
  out.right += platz;
  // hinein schrammt niemand; wer am Ende noch nach rechts lenkt, trifft dort den Bordstein wie überall
  const hinein = s < b.s1 - BUCHT.raus - BUCHT.halb;
  if (hinein) out.slackR = 9;
  // Die Spur in die Lücke beginnt, wo sein Heck am Auto davor vorbei ist: Von dort führen Wisch, Tipp und
  // Spurhalteassistent hinein (player.js setLimits), und wer schon neben seiner Spur steht, wird nicht wieder hinausgezogen
  if (hinein && s > b.s0 + BUCHT.halb) out.extraLane = BUCHT.x;
  // Rückwärts hält er vor dem Auto hinter ihm (dort läuft der Bordstein schräg und schöbe ihn seitlich aus der Lücke)
  if (drin > LUFT) out.back = Math.max(out.back, b.s0 + BUCHT.halb + Math.min(1, (drin + LUFT) / BUCHT.tief) * BUCHT.rein);
}

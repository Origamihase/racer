// Feste nur in ihrer Zeit („Ansagen müssen zur aktuellen Situation passen“, der Besitzer). Der Tag ist der des Streams
// (game.streamT), nach dem Kalender des Rechners:
// – Festschmuck (istZeit): Die Osterkrone in Hilpoltstein und die Lichterbögen in Sosberg hingen das ganze Jahr. „Zu
//   Weihnachten seh ich viele Sachen für Ostern“, „Osterdeko soll es zu Ostern geben. Weihnachtsdeko zu Weihnachten.“ (der
//   Besitzer, 24.12.2026). Außerhalb ihrer Zeit steht dort derselbe Brunnen ohne Schmuck (world/kit/brunnenpass.js), und
//   in der SkylineTV-LIVE-Stadt verkauft im Sommer niemand Weihnachtsbäume (world/kit/modellstadt-plan.js). Chatzeilen und
//   Durchsagen, die von so etwas reden, tragen das Stichwort advent (game/parts/ereignisse.js).
// – Festtagswünsche (passtZumTag): „Frohe Ostern!“ ruft Mini Adam nur an Ostern (Code-Audit 11, R61-I). Ebenso, was nur
//   an manchen Wochentagen stimmt.

import { weltTag } from '../world/jahreszeit.js';

const TAG = 24 * 3600 * 1000;

/** Der Ostersonntag des Jahres (gregorianischer Kalender, Rechnung nach Meeus/Jones/Butcher), 12 Uhr Ortszeit. */
export function ostersonntag(jahr) {
  const a = jahr % 19;
  const b = Math.floor(jahr / 100);
  const c = jahr % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(jahr, Math.floor(n / 31) - 1, (n % 31) + 1, 12);
}

/** Der erste Advent des Jahres (der vierte Sonntag vor dem 25. Dezember), 12 Uhr Ortszeit. */
export function ersterAdvent(jahr) {
  const heiligabend = new Date(jahr, 11, 24, 12);
  return new Date(jahr, 11, 24 - heiligabend.getDay() - 21, 12);
}

// So viele Tage vor und nach dem Ostersonntag hängt der Osterschmuck. Üblich ist er von Palmsonntag bis zwei Wochen nach
// Ostern, manche Orte sind früher dran: Die Vorlage aus Auerswalde ist von dreizehn Tagen vor Ostern 2025, die aus
// Hilpoltstein von acht Tagen vor Ostern 2011 (Quellen in plan/BRUNNEN.md).
const OSTERSCHMUCK = 14.5;

// Wann etwas da ist, das nur zu seiner Zeit in den Orten steht (d: der Tag, 12 Uhr). Zwei Zeiten können sich überschneiden:
// Ostern 2038 ist am 25. April.
const ZEITEN = {
  // Osterschmuck: zwei Wochen vor bis zwei Wochen nach dem Ostersonntag
  ostern: (d) => Math.abs(d - ostersonntag(d.getFullYear())) < OSTERSCHMUCK * TAG,
  // Adventsschmuck: vom ersten Advent bis zum 6. Januar (so lange wie die Weihnachtsmärkte, data-weihnachtsmarkt.js)
  advent: (d) => d >= ersterAdvent(d.getFullYear()) || (d.getMonth() === 0 && d.getDate() <= 6),
  halloween: (d) => d.getMonth() === 9 && d.getDate() >= 24,
  // Maibaum: vom Abend vor dem 1. Mai bis zum Ende des Monats
  mai: (d) => d.getMonth() === 4 || (d.getMonth() === 3 && d.getDate() === 30),
};

/** Der Tag t (ms), 12 Uhr Ortszeit. */
const mittag = (t) => new Date(new Date(t).setHours(12, 0, 0, 0));

/** Nur nach dem echten Datum gibt es Feste. Ein fest gewählter 25. April kann mitten in der Osterzeit liegen. */
export const feste = (wahl = 'datum') => wahl === 'datum';
export const istZeitAm = (zeit, t, wahl) => feste(wahl) && t != null && ZEITEN[zeit](mittag(t));

// Mehrjährige Ortszeichen bleiben im Datumsmodus das ganze Jahr stehen, auch außerhalb der Festzeit.
export let nachDatum = true;
let tag = null;
let zeiten = [];

/**
 * Der Tag (ms), nach dem sich die Orte richten: main/fahrt.js stellt ihn vor jeder Fahrt und im Titel, bevor ein Ort gebaut
 * wird. null: keiner, dann ist nichts Festliches da.
 */
export function stelleTag(t, wahl) {
  nachDatum = feste(wahl);
  tag = weltTag(t, wahl);
  zeiten = tag === null ? [] : Object.keys(ZEITEN).filter((zeit) => istZeitAm(zeit, t, wahl));
}

/** Der gestellte Tag (ms), null: keiner. */
export const heute = () => tag;

/** Ist am gestellten Tag die angegebene Festzeit? Ohne zeit immer: So fragt, was das ganze Jahr steht. */
export const istZeit = (zeit) => !zeit || zeiten.includes(zeit);

const OSTERN = /frohe\w* ostern/i;
const ADVENT = /(?:frohe|schöne)\w* advent/i;
// (der Wochenmarkt auf dem Haarlemmerplein in Amsterdam: Im Spiel läuft der Brunnen auch mittwochs. Dann schrieb der Chat
// neben den Fontänen, mittwochs bleibe er aus – Code-Audit 11 R67-A8, 23.12.2026)
const MITTWOCHS_AUS = /brunnen mittwochs aus/i;

/** Passt der Satz zum Tag t (ms)? Nur Festtagswünsche und der Ruhetag eines Brunnens haben eine Zeit, alles andere passt immer. */
export function passtZumTag(satz, t, wahl) {
  const d = mittag(t);
  const jahr = d.getFullYear();
  // von Palmsonntag bis zum Sonntag nach Ostern
  if (OSTERN.test(satz)) return feste(wahl) && Math.abs(d - ostersonntag(jahr)) < 7.5 * TAG;
  // vom ersten Advent bis Heiligabend
  if (ADVENT.test(satz)) return feste(wahl) && d >= ersterAdvent(jahr) && (d.getMonth() < 11 || d.getDate() <= 24);
  if (MITTWOCHS_AUS.test(satz)) return d.getDay() !== 3;
  return true;
}

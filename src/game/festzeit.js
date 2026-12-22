// Festtagswünsche nur in ihrer Zeit („Ansagen müssen zur aktuellen Situation passen“, der Besitzer): Manche Brunnen
// stehen das ganze Jahr im Festschmuck da – die Osterkrone in Hilpoltstein, die Lichterbögen in Sosberg –, „Frohe
// Ostern!“ ruft Mini Adam dort aber nur an Ostern (Code-Audit 11, R61-I). Der Tag ist der des Streams (game.streamT),
// nach dem Kalender des Rechners.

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

const OSTERN = /frohe\w* ostern/i;
const ADVENT = /(?:frohe|schöne)\w* advent/i;

/** Passt der Satz zum Tag t (ms)? Nur Festtagswünsche haben eine Zeit, alles andere passt immer. */
export function passtZumTag(satz, t) {
  const d = new Date(t);
  d.setHours(12, 0, 0, 0);
  const jahr = d.getFullYear();
  // von Palmsonntag bis zum Sonntag nach Ostern
  if (OSTERN.test(satz)) return Math.abs(d - ostersonntag(jahr)) < 7.5 * TAG;
  // vom ersten Advent bis Heiligabend
  if (ADVENT.test(satz)) return d >= ersterAdvent(jahr) && (d.getMonth() < 11 || d.getDate() <= 24);
  return true;
}

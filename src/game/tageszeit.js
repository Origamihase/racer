// Alle Tageszeiten verwenden die Minuten der Reiseuhr. Sie zählt auch nach Mitternacht
// weiter, weil u.a. Quoten, Wetten und Album mit der verstrichenen Zeit rechnen.
export const START_MINUTEN = 10 * 60;
const MORGEN = 5 * 60;
const ABEND = 20 * 60;
// So viele Minuten vor der Nacht beginnt es draußen zu dunkeln (und so viele nach ihr wird es hell).
const DAEMMERUNG = 70;
// Die beste Sendezeit im Fernsehen: ab 20 Uhr, bis hierhin.
const PRIMETIME_ENDE = 23 * 60;

export function istNacht(minuten) {
  const jetzt = minuten % 1440;
  return jetzt >= ABEND || jetzt < MORGEN;
}

/** Es wird gerade dunkel: vom ersten Schatten am Himmel, bis die Nacht da ist. */
export function wirdDunkel(minuten) {
  const rest = ABEND - (minuten % 1440);
  return rest > 0 && rest < DAEMMERUNG;
}

/** Draußen ist es hell: Tag, ohne die dunkle Hälfte der Dämmerung am Morgen und am Abend. */
export function istHell(minuten) {
  return tageslicht(minuten).nacht < 0.5;
}

export function istPrimetime(minuten) {
  const jetzt = minuten % 1440;
  return jetzt >= ABEND && jetzt < PRIMETIME_ENDE;
}

function weich(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

// Sonnenuntergang und -aufgang dauern je zwei Reisestunden. Bei 19 bzw. 6 Uhr
// steht warmes Licht am Horizont, anschließend wechseln die Farben ins Blaue.
// Der Aufrufer behält sein Objekt über alle Bilder.
export function tageslicht(minuten, out = {}) {
  const m = minuten % 1440;
  const rand = Math.min(m - MORGEN, ABEND - m);
  out.gold = weich((120 - rand) / 60) * weich(rand / 60);
  out.nacht = weich(1 - rand / DAEMMERUNG);
  out.lampen = weich((85 - rand) / 45);
  return out;
}

// Im Wagen bleibt nachts (nacht 0 … 1) so viel weniger übrig: vom Himmel, der sich dort spiegelt oder durchs Glas
// scheint, vom Licht der Kabine und vom Streulicht, das von hinten und von der Seite hereinfällt. Cockpit und Facecam
// filmen denselben Innenraum und rechnen deshalb mit denselben Zahlen.
export const KABINE_NACHT = { himmel: 0.85, kabine: 0.63, streulicht: 0.76 };

// Draußen bleibt nachts so viel von dem, was sich in Lack, Glas und Metall spiegelt (world/sky.js). Straße und Häuser
// bleiben gut doppelt so hell (uTag). Ein schwarzer Wagen besteht fast nur aus Spiegelung und gleicht das selbst aus
// (models/teslaStoff.js nachthimmel).
export const SPIEGELUNG_NACHT = 0.06;

export function dunklesDisplay(minuten) {
  const m = minuten % 1440;
  return m < MORGEN + 60 || m >= ABEND - 60;
}

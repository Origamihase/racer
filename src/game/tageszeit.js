// Alle Tageszeiten verwenden die Minuten der Reiseuhr. Sie zählt auch nach Mitternacht
// weiter, weil u.a. Quoten, Wetten und Album mit der verstrichenen Zeit rechnen.
export const START_MINUTEN = 10 * 60;
const MORGEN = 5 * 60;
const ABEND = 20 * 60;

export function istNacht(minuten) {
  const jetzt = minuten % 1440;
  return jetzt >= ABEND || jetzt < MORGEN;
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
  out.nacht = weich(1 - rand / 70);
  out.lampen = weich((85 - rand) / 45);
  return out;
}

export function dunklesDisplay(minuten) {
  const m = minuten % 1440;
  return m < MORGEN + 60 || m >= ABEND - 60;
}

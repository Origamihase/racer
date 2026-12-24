// Alle Tageszeiten verwenden die Minuten der Reiseuhr. Sie zählt auch nach Mitternacht
// weiter, weil u.a. Quoten, Wetten und Album mit der verstrichenen Zeit rechnen.
import { heute } from './festzeit.js';

export const START_MINUTEN = 10 * 60;
const FRUEH = 5 * 60;
const SPAET = 20 * 60;
// So viele Minuten vor der Nacht beginnt es draußen zu dunkeln (und so viele nach ihr wird es hell).
const DAEMMERUNG = 70;
// Die beste Sendezeit im Fernsehen: ab 20 Uhr, bis hierhin.
const PRIMETIME_ENDE = 23 * 60;

// Die Reiseuhr bleibt in allen Ländern dieselbe, auch für den Beginn der europäischen Sommerzeit.
function letzterSonntag(jahr, monat) {
  const ende = new Date(jahr, monat + 1, 0, 12);
  return ende.getDate() - ende.getDay();
}

const RAD = Math.PI / 180;
const GRENZE = Math.sin(-6 * RAD); // Ende der bürgerlichen Dämmerung

/** Auf- und Untergang bei −6° in Minuten der Reiseuhr, ohne die Spielgrenzen für polare Tage. */
export function sonnenzeiten(tag, breite) {
  const datum = new Date(tag);
  const jahr = datum.getFullYear(), monat = datum.getMonth(), nr = datum.getDate();
  const sommer = (monat > 2 || (monat === 2 && nr >= letzterSonntag(jahr, 2)))
    && (monat < 9 || (monat === 9 && nr < letzterSonntag(jahr, 9)));
  const mittag = (sommer ? 13 : 12) * 60 + 20;
  // Sonnenstand nach der Näherung des US Naval Observatory (aa.usno.navy.mil/faq/sun_approx).
  // Vom örtlichen Kalendertag ausgehen. Ganze Tage seit J2000 ohne Versatz durch die Zeitumstellung.
  const tage = (Date.UTC(jahr, monat, nr) - Date.UTC(2000, 0, 1)) / 86400000;
  const g = (357.529 + 0.98560028 * tage) * RAD;
  const lambda = (280.459 + 0.98564736 * tage + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const delta = Math.asin(Math.sin((23.439 - 0.00000036 * tage) * RAD) * Math.sin(lambda));
  const phi = breite * RAD;
  const cosH = (GRENZE - Math.sin(phi) * Math.sin(delta)) / (Math.cos(phi) * Math.cos(delta));
  const halb = Math.acos(Math.max(-1, Math.min(1, cosH))) * 4 / RAD;
  return { morgen: mittag - halb, abend: mittag + halb };
}

// Prüfstände ohne gestellten Tag behalten das bisherige Licht. Der Wagen fährt stets unter
// demselben Himmel wie die Wertung, der Chat und das Display. Ein neues Ziel ändert ihn nicht.
let ort = 51.3;
let letzteBreite, letzterTag;
let morgen = FRUEH, abend = SPAET;

export function stelleBreite(breite) {
  ort = breite;
}

function aktualisiere() {
  const tag = heute();
  if (tag === letzterTag && Math.abs(ort - letzteBreite) < 0.01) return;
  letzterTag = tag;
  letzteBreite = ort;
  if (tag === null) {
    morgen = FRUEH;
    abend = SPAET;
    return;
  }
  const zeit = sonnenzeiten(tag, ort);
  const mitte = (zeit.morgen + zeit.abend) / 2;
  // Auch am Pol gibt es im Spiel wenigstens drei Stunden Nacht und sechs Stunden Tag.
  const halb = Math.max(180, Math.min(630, zeit.abend - mitte));
  morgen = mitte - halb;
  abend = mitte + halb;
}

/** Für Abschiede und späte Sendungen gilt die Uhr, selbst am hellen Sommerabend. */
export function istSpaet(minuten) {
  const jetzt = minuten % 1440;
  return jetzt >= SPAET || jetzt < FRUEH;
}

export function istNacht(minuten) {
  aktualisiere();
  const jetzt = minuten % 1440;
  return jetzt >= abend || jetzt < morgen;
}

/** Es wird gerade dunkel: vom ersten Schatten am Himmel, bis die Nacht da ist. */
export function wirdDunkel(minuten) {
  aktualisiere();
  const rest = abend - (minuten % 1440);
  return rest > 0 && rest < DAEMMERUNG;
}

/** Draußen ist es hell: Tag, ohne die dunkle Hälfte der Dämmerung am Morgen und am Abend. */
export function istHell(minuten) {
  return tageslicht(minuten).nacht < 0.5;
}

export function istPrimetime(minuten) {
  const jetzt = minuten % 1440;
  return jetzt >= SPAET && jetzt < PRIMETIME_ENDE;
}

function weich(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

// Eine Stunde vor der Nacht bzw. nach ihr steht warmes Licht am Horizont.
// Der Aufrufer behält sein Objekt über alle Bilder.
export function tageslicht(minuten, out = {}) {
  aktualisiere();
  const m = minuten % 1440;
  const rand = Math.min(m - morgen, abend - m);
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
  aktualisiere();
  const m = minuten % 1440;
  return m < morgen + 60 || m >= abend - 60;
}

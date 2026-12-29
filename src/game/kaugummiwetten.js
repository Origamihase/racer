// Kanalpunktewetten am siebenfachen Automaten in Dillich, Wiki zum 24.03.2022.
// Nummern 1, 3 und 4 sind die ursprünglichen Fragen an der bunten Kammer.
// Die erste Runde mit fünf Zügen ist der Spielwunsch vom 25.12.2026, kein Zitat.
// Auflösung, Zuordnung der Farben und Geld hängen nie vom Zeitpunkt des Tastendrucks ab.
import { FARBE } from '../world/xxl/kaugummi.js';
import { farbchance, leerchance } from './kaugummivorrat.js';

export const ANZAHL = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'];

/** „ein oranger“, „zwei orange“, „ein rosa Kaugummi“. */
export function farbwort(f, plural = false) {
  const wort = FARBE[f];
  return wort === 'rosa' ? wort : wort.replace(/e$/, '') + (plural ? 'e' : 'er');
}

/** Eine Spende nur bei richtigem Tipp. Keine Abbuchung für eine verlorene Wette. */
const gewinn = (p) => p >= 0.6 ? 5 : p >= 0.4 ? 10 : 15;
function wette(nr, n, farbe, soll, frage, kurz) {
  const kaputt = nr === 'alsfeld';
  const p = kaputt ? 0 : farbe ? farbchance(farbe, n, soll) : leerchance(n);
  return {
    nr, n, farbe, soll, frage, kurz, kaputt, kammer: kaputt ? 'glibber' : 'bunt',
    original: typeof nr === 'number', p, ja: gewinn(p), nein: gewinn(1 - p),
    hat: (z) => kaputt ? z.n - z.scam : farbe ? z.farben[farbe] || 0 : z.scam,
  };
}

function farbwette(f, n, soll = 1) {
  const menge = ANZAHL[soll] + ' ' + farbwort(f, soll > 1);
  const ziel = menge + (soll === 1 ? ' Kaugummi' : ' Kaugummis');
  const frage = soll === 1 ? 'Ist ' + (f === 'rosa' ? ziel : menge) + ' dabei?' : 'Sind mindestens ' + menge + ' dabei?';
  return wette(f + '-' + n + '-' + soll, n, f, soll, 'Mini Adam zieht ' + ANZAHL[n] + ' Kaugummis. ' + frage, ziel);
}

// Bei allen neuen Fragen liegt die Chance für „Ja“ zwischen 35 und 65 Prozent.
// Verschiedene Anzahlen je Farbe und ein zweiter Durchgang mit zwei Treffern als Ziel.
export const FARBWETTEN = [
  farbwette('rot', 5), farbwette('gelb', 4), farbwette('rosa', 6), farbwette('gruen', 5),
  farbwette('weiss', 3), farbwette('blau', 6), farbwette('orange', 4),
  farbwette('rot', 8, 2), farbwette('gelb', 10, 2), farbwette('rosa', 14, 2), farbwette('gruen', 11, 2),
  farbwette('weiss', 11, 2), farbwette('blau', 12, 2), farbwette('orange', 10, 2),
];
export const DILLICH = [
  wette(1, 1, 'rot', 1, 'Ist der nächste Kaugummi ein roter?', 'Ein roter Kaugummi'),
  wette(3, 15, null, 1, 'Kommt bei fünfzehn Ziehungen mindestens einmal nichts heraus? Das wäre Scambetrug.', 'Ein Scambetrug in fünfzehn Zügen'),
  wette(4, 20, 'weiss', 5, 'Sind unter zwanzig Ziehungen mindestens fünf weiße Kaugummis dabei?', 'Fünf weiße Kaugummis'),
];
export const KG_WETTEN = [...FARBWETTEN, ...DILLICH];
// Im Wiki zum 12.02.2022 ist die rechte Ausgabesäule in Alsfeld kaputt.
export const KG_KAPUTT = wette('alsfeld', 1, null, 1, 'Mini Adam dreht rechts. Kommt überhaupt etwas heraus?', 'Die rechte Säule in Alsfeld');

/** Die Antwort steht fest, sobald genug Treffer da sind oder auch Doppelzüge nicht mehr reichen. */
export function antwort(w, z) {
  const fehlt = w.soll - w.hat(z);
  if (fehlt <= 0) return 'ja';
  const rest = w.n - z.n;
  return fehlt > rest * (w.farbe ? 2 : 1) ? 'nein' : null;
}

/** Nur der Chat tippt mit, falls die Frist verstreicht. Der Anteil verrät das Los nicht. */
export function chatAnteil(w, rnd) {
  const prozent = Math.round(w.p * 100 + (rnd() - 0.5) * 36);
  return Math.max(3, Math.min(97, prozent === 50 ? (rnd() < 0.5 ? 49 : 51) : prozent));
}

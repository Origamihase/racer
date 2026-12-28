// In welcher Sprache die Schilder eines Orts stehen (Wünsche des Eigentümers, 28.12.2026, #589): „Ich würde deutsch nur in
// Österreich, Deutschland, Südtirol, Liechtenstein und der Schweiz wählen.“, „Im Zweifel lieber englisch“, „In Frankreich
// muss zB alles französisch beschildert sein“. Ohne Abhängigkeiten von der Grafik.
import { aufDeutsch } from '../data-aufschriften.js';
import { FAHRZEUGE } from './fahrzeuge.js';
import { BRUECKENBANNER, CENT, GEWAESSER, MUSTER, ORTSNAMEN, TAFELN } from './strasse.js';
import { TEXTE } from './texte.js';

/** Sprache je Land (cc der Orte). Was hier fehlt (Jordanien, Armenien, Japan …), ist Englisch beschildert. */
const LANDESSPRACHE = {
  FR: 'fr', MC: 'fr', LU: 'fr', BE: 'fr',
  ES: 'es', MX: 'es', DO: 'es',
  IT: 'it', VA: 'it',
  PT: 'pt', CV: 'pt',
  NL: 'nl', PL: 'pl', DK: 'da', SE: 'sv', NO: 'no', FI: 'fi', CZ: 'cs', HR: 'hr', LT: 'lt',
};

// In Flandern spricht man Niederländisch
const FLANDERN = new Set(['Antwerpen', 'Gent', 'Rasthof Gistel', 'Rasthof Oud-Turnhout']);

/** Sprache der Schilder an einem Ort ({ cc, key }) oder Knoten ({ cc, name }) der Karte: 'de', 'fr' …; ohne Land (unbekannt) Deutsch. */
export function spracheVon(ort) {
  const key = ort?.key ?? ort?.name;
  if (!ort?.cc || aufDeutsch({ cc: ort.cc, key })) return 'de';
  return FLANDERN.has(key) ? 'nl' : LANDESSPRACHE[ort.cc] ?? 'en';
}

/** Alle Aufschriften mit ihren Übersetzungen (tools/landessprache-test.mjs). */
export const WOERTER = { ...TAFELN, ...BRUECKENBANNER, ...TEXTE, ...FAHRZEUGE };
const VORNE = Object.keys(MUSTER);

/**
 * Der deutsche Text einer Aufschrift in der Sprache lang; fehlt er dort, auf Englisch. Orte heißen wie in ihrem Land
 * („Nice“ statt „Nizza“), was gar nicht übersetzt ist (Namen, Zahlen), bleibt stehen.
 */
export function uebersetzt(text, lang) {
  if (lang === 'de') return text;
  const t = WOERTER[text];
  let out = t?.[lang] ?? t?.en ?? ORTSNAMEN[text];
  if (out === undefined) {
    const v = VORNE.find((x) => text.startsWith(x));
    out = v ? (MUSTER[v][lang] ?? MUSTER[v].en).replace('{}', uebersetzt(text.slice(v.length), lang)) : text;
  }
  // (im Französischen steht vor !, ?, : und ; ein Leerzeichen, an dem keine Zeile enden darf)
  return lang === 'fr' ? out.replace(/ (?=[!?:;])/g, '\u00a0') : out;
}

let gerade = 'de';
/** fn() zeichnet Schilder in der Sprache lang (wort). */
export function inSprache(lang, fn) {
  const vor = gerade;
  gerade = lang;
  try {
    return fn();
  } finally {
    gerade = vor;
  }
}
/**
 * Ein Eintrag aus src/data-aufschriften.js (Läden, Plakate, Fahrzeuge …) in der Sprache, die gerade gezeichnet wird. deutsch: sein
 * deutscher Text, nach ihm richtet sich die Aufmachung, die in jeder Sprache dieselbe ist. aus: die kaputten Buchstaben
 * eines Leuchtschilds, etwa an derselben Stelle des Namens.
 */
export function eintragWort(f) {
  if (gerade === 'de') return f;
  const out = { ...f, deutsch: f.n ?? f.t };
  for (const k of ['n', 's', 't']) if (f[k]) out[k] = wort(f[k]);
  if (f.aus) {
    const plaetze = [...out.n].flatMap((b, i) => (b === ' ' ? [] : [i]));
    out.aus = [...new Set(f.aus.map((i) => plaetze[Math.min(plaetze.length - 1, Math.round((i / f.n.length) * plaetze.length))]))];
  }
  return out;
}
/** So steht text auf dem Schild, das gerade gezeichnet wird (inSprache), sonst Deutsch. */
export const wort = (text) => uebersetzt(text, gerade);
/** Name eines Gewässers der Karte auf dem Schild an seiner Brücke. */
export const gewaesser = (name) => GEWAESSER[gerade]?.[name] ?? name;
/** „10 Cent“ auf einem Schild. */
export const centWort = (n) => (CENT[gerade] ?? '{} Cent').replace('{}', n);
/** In welcher Sprache gerade gezeichnet wird. */
export const schildSprache = () => gerade;

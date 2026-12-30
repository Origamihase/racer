// Die Wertung von BrunnenTV (der Besitzer am 05.12.2026: „Bau das bitte auch ein“ und „muss alles ins Game“): Herr
// Schönnbrun bewertet nach dem Ruf jeden Brunnen so, wie Adam es auf dem Kanal BrunnenTV immer wieder tat – nach
// Spritzhöhe („spritz hoch!“, Augsburg 2017; „25 Meter über den Erdboden“, Alsterfontäne 2022), nach den vielen
// Fontänen („alle Fontanellen“, Mailand 2019; „wie viele Spritzer da sind“, Landshut 2017), nach der Symmetrie („wie
// schön symmetrisch das ist“, Hamburg 2017; „so symmetrisch … wie man 360 Grad daran gedacht hat“, Teplitz 2021), nach
// dem Licht („Schönes Licht! Schönes Brunnen!“, Stuttgart 2017) und mit Regenbogen („Schön, Brunnen und Regenbogen!“,
// Hamburg 2017 und 2022). Dazu ein Fantasiemaß („er wirkt klein, doch in Wirklichkeit ist er 12,5 Meter lang“,
// Mannheim 2019) und das Fazit („Insgesamt mein Fazit“, Mainz 2018) auf seiner Skala vom subtilen Brunnen bis zum
// „wahrhaftigen VIP-Brunnen“ (Fritzlar 2019). Quelle: wissensarchiv/brunnentv/befunde.md (alle 94 Videos).
//
// Die Regel des Besitzers (01.12.2026): Was BrunnenTV über einen Brunnen sagt, muss man sehen. Darum misst die Wertung,
// was gezeichnet ist: Spritzhöhe, Strahlen, Größe und Symmetrie stammen aus der Geometrie des Brunnens
// (brunnenmasse.js, gemessen von tools/brunnen-messen.mjs), das Licht aus Wetter und Reiseuhr, und ein
// Regenbogen nur, wenn die Folge ihn auch zeigt (scenes/tv.js malt ihn in den Sprühnebel). Gold nur, wo die Figur
// vergoldet ist. Der Zustand eines Brunnens (aus, leer, gefroren, kaputt, mit Zaun) kommt aus der Folge (tv.zustand).
// Reine Daten und Logik ohne Grafik (läuft unter Node).
import { START_MINUTEN, istNacht, tageslicht } from './tageszeit.js';
import { MASSE } from './brunnenmasse.js';
import { passOf, kleidKey } from '../world/kit/brunnenpass.js';

/** Die Stufen der Skala (Gesamtwertung bis … von 10), mit Adams Worten und wo er sie sagte. */
export const STUFEN = [
  { bis: 3, key: 'subtil', titel: 'Ein ganz, ganz subtiler Brunnen', quelle: 'Ravensburg 2017', fazit: ['Ein ganz, ganz subtiler Brunnen.', 'Ganz subtil. Schöner Brunnen.'] },
  { bis: 5, key: 'nice', titel: 'Ein richtig nicer Brunnen', quelle: 'Hamburg 2017', fazit: ['Ein richtig nicer Brunnen!', 'Fazit: ein richtig nicer Brunnen!'] },
  { bis: 6, key: 'schmuck', titel: 'Ein Schmuckstück', quelle: 'Görlitz 2021', fazit: ['Ein Schmuckstück!', 'Mein Fazit: ein Schmuckstück!'] },
  { bis: 7, key: 'edel', titel: 'Ein edler Brunnen', quelle: 'Fritzlar 2019', fazit: ['Ach, was für ein edler Brunnen!', 'Insgesamt mein Fazit: edel!'] },
  { bis: 8, key: 'edelste', titel: 'Der edelste Brunnen', quelle: 'Fritzlar 2019', fazit: ['Es ist der edelste Brunnen!', 'Fazit: der edelste Brunnen!'] },
  { bis: 9, key: 'muss', titel: 'So muss ein Brunnen aussehen', quelle: 'Magdeburg 2019', fazit: ['So muss ein Brunnen aussehen!', 'Fazit: So muss ein Brunnen aussehen!'] },
  { bis: 10, key: 'vip', titel: 'Ein wahrhaftiger VIP-Brunnen', quelle: 'Fritzlar 2019', fazit: ['Ein wahrhaftiger VIP-Brunnen!', 'Fazit: ein wahrhaftiger VIP-Brunnen!'] },
];

/**
 * Zustände eines Brunnens (die Folge bringt sie mit, tv.zustand): was die Wertung dann sagt. deckel: höchste
 * Gesamtwertung, fazit: Adams Satz (Oker 2017 „außer Betrieb, aber trotzdem ist es ein Brunnen“, Wilhelmshaven 2017
 * „der Brunnen ist aus, aus, aus“, Solingen 2017 „ein ausgelaufener Brunnen“, Uelzen 2019 „Der heutige Brunnen ist aus
 * Eis“, Nürnberg 2018 „ein paar waren kaputt, andere hatten einen Zaun“), titel: die Stufe auf der Karte.
 */
export const ZUSTAND = {
  aus: { deckel: 4, titel: 'Außer Betrieb, aber trotzdem ein Brunnen', fazit: ['Aber trotzdem ist es ein Brunnen.', 'Der Brunnen ist aus, aus, aus.'], strahlen: false },
  leer: { deckel: 3, titel: 'Ein ausgelaufener Brunnen', fazit: ['Heute ist ein ausgelaufener Brunnen.', 'Aber trotzdem ist es ein Brunnen.'], strahlen: false },
  gefroren: { deckel: 5, titel: 'Der heutige Brunnen ist aus Eis', fazit: ['Der heutige Brunnen ist aus Eis.'], strahlen: false },
  kaputt: { deckel: 3, titel: 'Ein trauriger Brunnen', fazit: ['Aber trotzdem ist es ein Brunnen.'], strahlen: false },
  zaun: { deckel: 5, titel: 'Ein Brunnen mit Zaun', fazit: ['Dieser hier hat einen Zaun.', 'Aber trotzdem ist es ein Brunnen.'], strahlen: true },
};

const LICHT_ICON = { sonne: '☀️', regen: '🌧️', schnee: '❄️', wolken: '⛅', nacht: '🌙', daemmerung: '🌆' };

/** Dasselbe Licht wie in der Szene (game.weather und die Reiseuhr in Minuten). */
export function lichtAus(weather, clock = START_MINUTEN) {
  const level = weather?.level ?? 0;
  const sky = weather?.sky ?? 0;
  if (level > 0.2 && (weather.flocken ?? 0) > 0.5) return { key: 'schnee', text: 'Schneefall', punkte: 6 };
  if (level > 0.2) return { key: 'regen', text: 'Regen', punkte: 4 };
  if (istNacht(clock)) return { key: 'nacht', text: 'Nacht', punkte: 6 };
  const phase = tageslicht(clock);
  if (phase.nacht >= 0.5) return { key: 'daemmerung', text: 'Dämmerung', punkte: 6 };
  if (level > 0.05 || sky > 0.3) return { key: 'wolken', text: 'Wolkenlicht', punkte: 6 };
  return { key: 'sonne', text: phase.gold >= 0.5 ? 'Warmes Licht' : 'Schönes Licht!', punkte: 9 };
}

/** Punkte (1 … 10) für die Spritzhöhe in Metern über dem Boden; ohne Strahl 1. */
export function spritzPunkte(top) {
  if (!(top > 0)) return 1;
  return Math.min(10, Math.max(2, 2 + 3 * Math.log2(1 + top)));
}

/** Punkte (2 … 10) und Wort für die Symmetrie aus den Anteilen spiegel- und drehgleich (tools/brunnen-messen.mjs). */
export function symmetrie(spiegel, rund) {
  const v = Math.max(rund, 0.88 * spiegel);
  const punkte = Math.min(10, Math.max(2, 2 + ((v - 0.2) / (0.85 - 0.2)) * 8));
  const text = rund >= 0.94 ? 'rundum symmetrisch' : spiegel >= 0.93 ? 'spiegelgleich' : spiegel >= 0.6 ? 'fast symmetrisch' : 'ganz eigen';
  return { punkte, text };
}

/** Zahl mit deutschem Komma (eine Nachkommastelle, ohne „,0“). */
export function meter(x) {
  const r = Math.round(x * 10) / 10;
  return (Number.isInteger(r) ? String(r) : r.toFixed(1).replace('.', ',')) + '\u00a0m';
}

/** Die Stufe zur Gesamtwertung (1 … 10). */
export function stufeZu(gesamt) {
  return STUFEN.find((s) => gesamt <= s.bis) ?? STUFEN[STUFEN.length - 1];
}

/**
 * Die Wertung des Hauptbrunnens von place (Ort der Karte). R: Zufall der Folge (Regenbogen, Fantasiemaß), weather:
 * das Wetter jetzt (lichtAus), zustand: 'an' oder einer aus ZUSTAND, nachRegen: der letzte Schauer ist gerade vorbei
 * (Regenbogen wahrscheinlicher), force: eine Stufe erzwingen (Finale in Nürnberg: 'vip'; Prüfstände), bogen: den
 * Regenbogen erzwingen (true) oder verbieten (false; Prüfbilder).
 * Ergebnis: { zeilen: [{ icon, name, wert, punkte }], gesamt, stufe, titel, fazit: [Sätze], regenbogen, zustand,
 * spritz, strahlen, groesse, fantasie }.
 */
export function wertungFor(place, { R = Math.random, weather = null, clock = START_MINUTEN, zustand = 'an', nachRegen = false, force = null, bogen = null } = {}) {
  const key = place?.key ?? place?.name;
  const pass = place ? passOf(place) : null;
  const m = MASSE[kleidKey(key, pass)] ?? [0, 0, 4, 4, 2, 0.8, 0.6, 4];
  const [top0, n0, w, d, h, spiegel, rund, , spiegelAus = spiegel, rundAus = rund] = m;
  const Z = ZUSTAND[zustand] ?? null;
  // ein Brunnen, der aus ist, spritzt nicht (so zeigt ihn die Folge)
  const an = !Z || Z.strahlen;
  const top = an ? top0 : 0;
  const n = an ? n0 : 0;
  const licht = lichtAus(weather, clock);
  // Regenbogen: nur in der Sonne, nur mit Sprühnebel (ein Strahl ab 1,5 m) – nach einem Schauer öfter
  // (bogen: true/false erzwingt ihn für Prüfbilder – nur wo Wasser spritzt)
  const zufall = R() < (nachRegen ? 0.6 : top >= 3 ? 0.22 : 0.12);
  const regenbogen = an && top > 0 && (bogen ?? (licht.key === 'sonne' && top >= 1.5 && zufall));
  // Fantasiemaß: die längste Seite drei- bis achtmal so groß, auf halbe Meter (Mannheim 2019: 12,5 m)
  const groesse = Math.max(w, d);
  const fantasie = Math.round(groesse * (3 + R() * 5) * 2) / 2;
  const sp = spritzPunkte(top) + (n >= 10 ? 1 : 0);
  const sy = an ? symmetrie(spiegel, rund) : symmetrie(spiegelAus, rundAus);
  const gold = !!(pass && pass.fig && pass.mat === 'gold');
  const zeilen = [
    { icon: '💦', name: 'Spritzhöhe', wert: top > 0 ? meter(top) : 'kein Strahl', punkte: Math.min(10, sp) },
    { icon: '⛲', name: 'Strahlen', wert: n > 0 ? String(n) : 'keine', punkte: null },
    { icon: '🔁', name: 'Symmetrie', wert: sy.text, punkte: sy.punkte },
    { icon: LICHT_ICON[licht.key], name: 'Licht', wert: licht.text, punkte: licht.punkte },
    { icon: '🌈', name: 'Regenbogen', wert: regenbogen ? 'Ja!' : 'nein', punkte: null },
  ];
  if (gold) zeilen.push({ icon: '✨', name: 'Gold', wert: 'Figur vergoldet', punkte: null });
  zeilen.push({ icon: '📏', name: 'Anlage', wert: `${meter(w)} × ${meter(d)}`, punkte: null });
  // (ohne Gold und Regenbogen bleibt der wahrhaftige VIP-Brunnen selten: Er muss sich die Höchstwertung verdienen)
  let gesamt = Math.round((Math.min(10, sp) + sy.punkte + licht.punkte) / 3 - 0.6 + (gold ? 1 : 0) + (regenbogen ? 1.5 : 0));
  gesamt = Math.max(1, Math.min(10, gesamt));
  if (Z) gesamt = Math.min(gesamt, Z.deckel);
  let stufe = stufeZu(gesamt);
  if (force) {
    stufe = STUFEN.find((s) => s.key === force) ?? stufe;
    gesamt = Math.max(gesamt, stufe.bis);
  }
  const titel = Z && !force ? Z.titel : stufe.titel;
  const fazit = Z && !force ? Z.fazit : regenbogen && gesamt >= 8 ? [...stufe.fazit, 'Schön, Brunnen und Regenbogen!'] : stufe.fazit;
  return { zeilen, gesamt, stufe, titel, fazit, regenbogen, zustand: Z ? zustand : 'an', spritz: top, strahlen: n, groesse, fantasie, hoehe: h };
}

/**
 * Was der Chat zur Wertung sagt: zur Stufe (Rufe wie in den Videos), zum Regenbogen, zum Regen („Dieser Regen ist auch
 * ein schöner Brunnen“, Görlitz 2021), zum Fantasiemaß und – bei der Höchstwertung mit Regenbogen – Adams
 * Überwältigung („Es ist zu schön. Ich kann das nicht.“, Berlin 2020).
 */
export const WERTUNG_CHAT = {
  subtil: ['Subtil, aber schön 😌', 'Ganz, ganz subtil 🤏', 'Schlicht und schön'],
  nice: ['Richtig nice 👌', 'Ein richtig nicer Brunnen 💦', 'Schöner Brunnen! 💦'],
  schmuck: ['Ein Schmuckstück 💎', 'Schmuckstück! ✨', 'Was für ein Schmuckstück 😍'],
  edel: ['EDEL ✨', 'Was für ein edler Brunnen 🥂', 'Edel, edel'],
  edelste: ['DER EDELSTE 🥂✨', 'Es ist der edelste Brunnen ✨', 'Edel, edel 🥂'],
  muss: ['So muss ein Brunnen aussehen 👏', 'Genau so muss er aussehen ⛲', 'Fast VIP! 👀'],
  vip: ['VIP-BRUNNEN 👑', 'WAHRHAFTIGER VIP-BRUNNEN 👑💦', 'Zehn von zehn! 👑', 'VIP! VIP! VIP! 👑'],
  zustand: ['Trotzdem ein Brunnen ❤', 'Armer Brunnen 😢', 'Wir sammeln fleißig, auch solche Brunnen 😅'],
  regenbogen: ['REGENBOGEN 🌈', 'Brunnen UND Regenbogen 🌈⛲', 'Seht ihr den Regenbogen?! 🌈'],
  regen: ['Dieser Regen ist auch ein schöner Brunnen 🌧️', 'Der Regen ist auch ein schöner Brunnen 💦'],
  schnee: ['Ein Brunnen im Schneegestöber ❄️⛲', 'Oben Schnee, unten Wasser. Schöner Brunnen! ❄️💦'],
  fantasie: ['Nach Adams Maßband bestimmt {m} 😂', 'Adam schätzt wieder {m} 📏', '{m}?? Glaub ich sofort 😂'],
  zuSchoen: ['Es ist zu schön. Ich kann das nicht. 😭', 'Zu schön 😭🌈'],
};

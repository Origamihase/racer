// Das Staffelfinale von BrunnenTV am Schönen Brunnen in Nürnberg. Das Vorbild: der Stream vom 01.02.2018 in Nürnberg
// (Wiki: „Der ‚Schöne Brunnen‘ in Nürnberg wurde als Staffelfinale von BrunnenTV eingesetzt“; Wiki BrunnenTV: „der
// Brunnen-Endgegner im Stream in Nürnberg bereits besiegt … damit die erste Staffel von BrunnenTV zu Ende“) und das
// Video „Der Schöne Brunnen in Nürnberg | BrunnenTV“ (CKEbhT30HXs, 108 s): Herr Schönenbrunn erzählt von seiner
// jahrelangen Suche, fragt, ob das ein schöner Brunnen ist – und diesmal sagen die Leute ja. „Wirklich. Wirklich.
// Wirklich. Ein schöner Brunnen.“ Danach lacht er lange. Die Zusammenfassung des Streams sagt dazu: „Der Brunnen mit
// dem Namen Schöner Brunnen gibt Adams erfundenem Charakter heute den Rest.“
//
// Im Spiel: Die erste Folge eines Spielstands an diesem Brunnen ist das Finale. Bis zum Bild „Brunnen“ läuft sie wie
// jede Folge (Bauchbinde „🏆 Staffelfinale“, Hymne, Megafon hoch); statt des Grußes beginnt Mini Adam als Herr
// Schönnbrun zu erzählen, Satz für Satz nach dem Video, und die Folge hält so lange an (ERZAEHLUNG, eigene Kameras).
// Der Chat sagt ja, wo im Video die Leute ja sagen. Dann kommt der Ruf „Schöner Brunnen!“ wie in jeder Folge (der
// Besitzer: „sonst ist es kein BrunnenTV“), danach sein Lachen und OMIs Satz zum Staffelfinale.
// Jede gesprochene Zeile steht so (gekürzt) im Video; Satzzeichen für die Sprachausgabe.
// Reine Daten und Logik ohne Grafik (läuft unter Node, tools/finale-test.mjs).
import { TV } from '../world/xxl/brunnentv.js';

/** Der Ort des Finales (Ortsschlüssel der Karte) und wie die Bauchbinde es nennt. */
export const FINALE = { key: 'finale', place: 'Nürnberg', name: 'Staffelfinale', icon: '🏆' };

/**
 * Wo die Erzählung in die Folge eingeschoben wird: zu Beginn des Bilds „Brunnen“ (das Megafon ist oben, das Fenster
 * offen), vor dem Ruf. Bis zum Ende der Erzählung steht die Zeit der Folge dort still.
 */
export const FINALE_AT = () => TV.cams.brunnen;

/**
 * Die Erzählung: say (Mini Adam durchs Megafon, als Herr Schönnbrun), cam (die Einstellung dazu, brunnentv.js
 * tvShots: seit dem 17.12.2026 nur Fahrten auf den Brunnen, auf Augenhöhe – Wagen und Mini Adam sind nicht im Bild,
 * der Besitzer: „Mini Adam sollte während BrunnenTV nicht zu sehen sein.“; die beiden Fragen bekommen dieselbe Fahrt), pause (Sekunden danach), chat (was der Chat danach schreibt: ja: ein Schwall Ja wie die Leute im Video;
 * suche: was er auf der Suche gesehen hat, aus dem Album), dabei (ein Zuschauer antwortet wie die Leute im Video).
 */
export const ERZAEHLUNG = [
  { say: 'Hab viele Brunnen gesehen. Viele waren aus, viele waren an.', cam: 'schwenk', pause: 0.6 },
  { say: 'Ein paar waren kaputt, andere hatten einen Zaun.', cam: 'kreis', pause: 1.2, chat: 'suche' },
  { say: 'Wir haben so viel gemeinsam durchgemacht.', cam: 'brunnen', pause: 0.8 },
  { say: 'Doch lange habe ich gesucht nach dem schönen Brunnen, der mich verzaubert.', cam: 'gegenschwenk', pause: 0.5 },
  { say: 'Nach der großen Liebe. Nach der schönen Liebe.', cam: 'nah', pause: 0.8 },
  { say: 'Und so kam ich nach Nürnberg und fand diesen Brunnen.', cam: 'gegenkreis', pause: 0.6 },
  { say: 'Ist das ein schöner Brunnen?', cam: 'heran', pause: 3.2, chat: 'ja' },
  { say: 'Normalerweise liefen alle Leute weg. Doch diesmal sagten die Leute ja.', cam: 'schwenk', pause: 0.6 },
  { say: 'Ist der schöne Brunnen ein schöner Brunnen?', cam: 'heran', pause: 3.4, chat: 'dabei' },
  { say: 'Okay. Okay. Dann ist es ja wirklich. Wirklich. Wirklich.', cam: 'aufblick', pause: 0.3 },
];

/** Der Gruß des Finales (statt des Grußes jeder Folge): der erste Satz des Videos. */
export const FINALE_GRUSS = 'Ich bin jahrelang gereist, hunderte Kilometer.';

/** Was der Chat im Finale schreibt. */
export const FINALE_CHAT = {
  // zu Beginn (statt einer Zeile über den Brunnen)
  start: ['DER SCHÖNE BRUNNEN 😱', 'Staffelfinale!!! 🏆', 'Das ist er. Der schöne Brunnen. 🥲', 'So ein goldenes großes Ding ✨'],
  // „Ist das ein schöner Brunnen?“ – „Und alle Leute sagten ja.“
  ja: ['JA!', 'Ja!!!', 'JAAA ⛲', 'ja', 'JA! Schöner Brunnen!', 'Jaaaa 😍', 'JA JA JA', 'Ja, schöner Brunnen!'],
  // „Sie sagten, ja, der schöne Brunnen ist ein schöner Brunnen. Herr Schönenbrunn.“
  dabei: ['Ja, der schöne Brunnen ist ein schöner Brunnen.', 'Herr Schönnbrun! 🎩'],
  // nach dem Ruf: er lacht
  lachen: ['😂😂😂', 'Er lacht 😂', 'Ich kann nicht mehr 😂', 'Wirklich. Wirklich. Wirklich. 😂'],
};
/** Der Untertitel seines Lachens (so schreibt es das Transkript) und was die Stimme davon spricht. */
export const FINALE_LACHEN = { text: 'Ääähääähähähäähähähähä!', say: 'Hä hä hä hä hä hä hä!' };
/** Sekunden nach dem Ruf, wann er lacht (er muss vor OMI fertig sein). */
export const LACHEN_NACH = 2.2;
/** OMI zum Staffelfinale (statt ihres Satzes über den Brunnen). */
export const FINALE_OMI = 'Staffelfinale. Herr Schönnbrun hat den schönen Brunnen gefunden.';

/**
 * Was der Chat bei „Ein paar waren kaputt, andere hatten einen Zaun“ über die eigene Suche weiß (z: Zähler je Zustand
 * aus dem Album, suche()): eine Zeile, wenn er schon etwas gesehen hat, sonst null.
 */
export function sucheZeile(z) {
  const teile = [];
  if (z.aus) teile.push(`${z.aus}× aus`);
  if (z.leer) teile.push(`${z.leer}× leer`);
  if (z.kaputt) teile.push(`${z.kaputt}× kaputt`);
  if (z.zaun) teile.push(`${z.zaun}× mit Zaun`);
  if (z.gefroren) teile.push(`${z.gefroren}× aus Eis`);
  if (!teile.length) return null;
  return `Wir waren dabei: ${teile.join(', ')} 🥲`;
}

/** Ist die Folge an diesem Ort das Finale? Nur die erste am Schönen Brunnen je Spielstand (album.fin). */
export function isFinale(album, key) {
  return key === FINALE.place && !(album && album.fin);
}

/**
 * Sichtbare Zeit einer Folge (für Kameras, Fenster, Megafon und den Fahrplan TV): t = Sekunden seit dem Halt, fin =
 * tv.fin ({ at, x }: Beginn der Erzählung, ihre Länge, solange sie läuft null). Ohne Finale t selbst.
 */
export function visT(t, fin) {
  if (!fin || t < fin.at) return t;
  if (fin.x === null || fin.x === undefined) return fin.at;
  return Math.max(fin.at, t - fin.x);
}

// Die Tabelle plan/FUNDSTUECKE.md: jedes Fundstück aus src/data-funde.js mit Fundstelle, zum Nachlesen und Nachhören,
// dazu die Geschichte (der Kommentar über dem Eintrag) und was jemand im Chat dazu sagt. Neu schreiben:
// node tools/aufschriften-liste.mjs; tools/fundstuecke-test.mjs prüft, dass sie zum Quelltext passt.
import * as F from '../../src/data-funde.js';
import { LADEN_SZENE } from '../../src/data-platzladen.js';
import { MARKT_SZENE } from '../../src/data-weihnachtsmarkt.js';
import { abschnitt, anlaesse, punkt } from './quellen.mjs';
import { fmtCent } from '../../src/util.js';

export const DATEI = 'src/data-funde.js';

/** Die Listen in src/data-funde.js: Name, Überschrift, wo sie im Spiel stehen. */
export const LISTEN = [
  ['MYSTERYBOX', 'In der Mysterybox', 'Etwa alle zehn Minuten schenkt jemand Mini Adam eine. Was drin war, steht am Rand oben, danach sagt jemand im Chat etwas dazu.'],
  ['BOX_DANACH', 'Nach dem Auspacken', 'Das schreibt der Chat zu jeder Box, gleich was drin war.'],
  ['WITZE', 'Flachwitze', 'Steckt ein Flachwitz in der Box, erzählt ihn der Schenker im Chat.'],
  ['PAKET_INHALT', 'Im Paket', 'Hat Mini Adam nach einer Folge BrunnenTV sein Paket aus der Packstation geholt, sagt James, was drin war. Danach sagt jemand etwas dazu.'],
  ['EINKAEUFE', 'Mitleidskäufe', 'Hinter fast jedem Brunnenplatz ist eine Parklücke frei. Dort steigt Mini Adam aus, und der Kauf ist eine kleine Szene: das ganze Jahr in einem Laden, in 33 Orten vom 1. November bis zum 6. Januar auf dem Weihnachtsmarkt („an der Hütte“). Was dabei gesprochen wird, steht am Ende der Geschichte; auch diese Sätze sind wirklich so gefallen (Fundstellen in `src/data-platzladen.js` und `src/data-weihnachtsmarkt.js`). Hält er sonst irgendwo vor einem kleinen Laden, kauft er dort im Vorbeigehen etwas. Danach sagt jemand etwas zu genau diesem Kauf. Gibt es beim Einparken mehrere bezahlbare Artikel, entscheidet der Chat. Im Laden steht Adams damaliger Einkauf mit zur Wahl, sofern das Geld reicht. Am Weihnachtsmarkt haben die örtlichen Einkäufe Vorrang. Nur die Schneekugel in Nürnberg und die Rettich-Mandeln in Essen hat Adam bloß bewundert, und der Waffel-Crêpe aus Kiel ist der Titel des Streams von dort.'],
  ['MITLEID_CHAT', 'Der Chat zum Mitleidskauf', 'Der Chat feiert einen Mitleidskauf wie den Ruf „Schöner Brunnen!“: Zuerst sagt jemand etwas zum Ding selbst (Tabelle oben), dann rufen zwei „Mitleidskauf!“, und fünf jubeln. Dabei zitiert er, was Adam zu Mitleidskäufen gesagt hat. „Davor“ kommt nur an der Parklücke, solange Mini Adam noch aussucht.'],
  ['MITLEID_GEGEN', 'Der Chat, wenn der Spieler etwas anderes nimmt', 'Beim Mitleidskauf stimmt der Chat ab, das letzte Wort hat der Spieler. Nimmt er etwas anderes, ist der Chat enttäuscht, wie 2017 in Weingarten „wegen des falschen Herzes“, und die Stimmung sinkt. {t} ist, was der Chat wollte, {n} dasselbe beim Namen, {d}, was es geworden ist.'],
  ['MITLEID_FUER', 'Der Chat, wenn er bekommt, was er wollte', 'Das schreibt einer, sobald feststeht, dass Mini Adam beim Mitleidskauf nimmt, was der Chat gewählt hat.'],
  ['NICHTS_SATZ', 'Wenn der Spieler nichts nimmt', 'Nimmt der Spieler am Tresen nichts, kauft Mini Adam auch nichts. Er konnte sich nicht entscheiden, und einen dieser Sätze sagt er noch, bevor er wieder einsteigt.'],
  ['NICHTS_CHAT', 'Der Chat, wenn der Spieler nichts nimmt', 'Das schreibt der Chat, wenn Mini Adam am Tresen nichts gekauft hat.'],
  ['SCAMTUETE', 'In der Scambetrugstüte', 'Kauft Mini Adam eine Scambetrugstüte, packt er sie gleich am Stand aus. Was drin war, steht am Rand oben, und er hält es in die Kamera. In den Tüten ist nur, was auch in Adams Tüten war.'],
  ['SCAM_DAVOR', 'Vor dem Auspacken der Scambetrugstüte', 'Das ruft der Chat, solange die Tüte noch zu ist.'],
  ['SCAM_DANACH', 'Nach dem Auspacken der Scambetrugstüte', 'Das sagt jemand im Chat zu jeder Tüte, gleich was drin war.'],
  ['MEGAFON', 'Durchs Megafon', 'Kauft jemand die Aktion mit dem Megafon, ruft Mini Adam eines davon.'],
];

/**
 * Was in der Szene an der Parklücke gesprochen wird: zu diesem Kauf (src/data-weihnachtsmarkt.js MARKT_SZENE,
 * src/data-platzladen.js LADEN_SZENE) oder zu dem, was in der Scambetrugstüte war (satz).
 */
function gespraech(e) {
  const s = e.laden && (e.laden === 'weihnachtsmarkt' ? MARKT_SZENE : LADEN_SZENE)[e.t];
  const saetze = s ? [...s.rede.map(([, satz]) => satz), s.dazu] : e.satz ? [e.satz] : [];
  return saetze.length > 0 && `In der Szene: ${saetze.map((satz) => `„${satz}“`).join(' – ')}`;
}

/** Wo es das Ding nur gibt, wenn es an einen Ort gehört. */
const nurDort = (e) => e.ort && (e.laden === 'weihnachtsmarkt' ? `Vom Markt in ${e.ort}.` : `Nur in ${e.ort}.`);

/** Der ganze Inhalt von plan/FUNDSTUECKE.md. */
export function tabelle() {
  const warum = anlaesse(DATEI);
  const out = [
    '# Fundstücke aus dem SkylineTV-Wissensarchiv',
    '',
    'Michael, 22.12.2026: „Bitte sorge für mehr Content aus dem Wissensarchiv.“ Hier steht zu jedem Ding, das im Spiel aus',
    'einer Mysterybox oder einem Paket kommt oder über eine Ladentheke geht, wann Adam es wirklich in der Hand hatte.',
    '',
    'Das Vorbild der Mysteryboxen sind seine „Scambetrugstüten“: Auf zwei Messen verkaufte er 2024 und 2025 Tüten voller',
    'Sachen aus seinen Streams und erzählte zu jeder die Geschichte. Im Paket liegt, was ihm Zuschauer geschenkt haben, und',
    'in den Läden, was er dort gekauft oder bestellt hat, viele davon auf seinen Streams vom Flohmarkt 2022. Die Tüten selbst',
    'gibt es seit dem 24.12.2026 auch zu kaufen (Michael: „Scambetrugstüten passen auch zu einem Mitleidskauf“).',
    '',
    'Diese Seite wird aus [`src/data-funde.js`](../src/data-funde.js) erzeugt: dort ändern, dann',
    '`node tools/aufschriften-liste.mjs`. `tools/fundstuecke-test.mjs` prüft, dass alles zusammenpasst und jede Quelle im',
    'Archiv steht.',
  ];
  for (const [name, titel, wo] of LISTEN) {
    const mitChat = F[name].some((e) => e.c);
    const spalten = ['Im Spiel', mitChat && 'Im Chat dazu', 'Geschichte'].filter(Boolean).join(' | ');
    out.push(...abschnitt(titel, wo, spalten, F[name].map((e, i) => {
      const geschichte = [nurDort(e), warum[name][i] && punkt(warum[name][i]), e.preis && `Kostet wie damals ${fmtCent(e.preis)}.`, gespraech(e)].filter(Boolean).join(' ');
      const wo = e.laden ? F.LAEDEN[e.laden][0] : e.wann === 'vor' ? 'Davor' : '';
      return { text: wo ? `${wo}: ${e.t}` : e.t, dazu: mitChat ? [e.c ?? '', geschichte] : geschichte, q: e.q };
    })));
  }
  return out.join('\n') + '\n';
}

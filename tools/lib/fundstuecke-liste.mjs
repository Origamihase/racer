// Die Tabelle plan/FUNDSTUECKE.md: jedes Fundstück aus src/data-funde.js mit Fundstelle, zum Nachlesen und Nachhören,
// dazu die Geschichte (der Kommentar über dem Eintrag) und was jemand im Chat dazu sagt. Neu schreiben:
// node tools/aufschriften-liste.mjs; tools/fundstuecke-test.mjs prüft, dass sie zum Quelltext passt.
import * as F from '../../src/data-funde.js';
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
  ['EINKAEUFE', 'Mitleidskäufe', 'Hält Mini Adam in einem Ort vor einem kleinen Laden, kauft er dort etwas. Danach sagt jemand etwas zu genau diesem Kauf. „An der Hütte“ heißt: auf dem Weihnachtsmarkt, vom 1. November bis zum 6. Januar. Dort hält der Wagen in der Parklücke, und der Kauf ist eine kleine Szene. Was dabei gesprochen wird, steht am Ende der Geschichte; auch diese Sätze sind wirklich so gefallen (Fundstellen in `src/data-weihnachtsmarkt.js`). Gibt es etwas von Adams eigenem Besuch auf diesem Markt, kauft Mini Adam dort genau das, auf den anderen Märkten irgendetwas davon. Nur die Schneekugel in Nürnberg und die Rettich-Mandeln in Essen hat Adam bloß bewundert, und der Waffel-Crêpe aus Kiel ist der Titel des Streams von dort.'],
  ['MITLEID_CHAT', 'Der Chat zum Mitleidskauf', 'Der Chat feiert einen Mitleidskauf wie den Ruf „Schöner Brunnen!“: Zuerst sagt jemand etwas zum Ding selbst (Tabelle oben), dann rufen zwei „Mitleidskauf!“, und fünf jubeln. Dabei zitiert er, was Adam zu Mitleidskäufen gesagt hat. „Davor“ kommt nur auf dem Weihnachtsmarkt, solange Mini Adam noch aussucht.'],
  ['MEGAFON', 'Durchs Megafon', 'Kauft jemand die Aktion mit dem Megafon, ruft Mini Adam eines davon.'],
];

/** Was in der Szene am Weihnachtsmarkt zu diesem Kauf gesprochen wird (src/data-weihnachtsmarkt.js MARKT_SZENE). */
function gespraech(e) {
  const s = e.laden === 'weihnachtsmarkt' && MARKT_SZENE[e.t];
  return s && `In der Szene: ${[...s.rede.map(([, satz]) => satz), s.dazu].map((satz) => `„${satz}“`).join(' – ')}`;
}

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
    'in den Läden, was er dort gekauft oder bestellt hat, viele davon auf seinen Streams vom Flohmarkt 2022.',
    '',
    'Diese Seite wird aus [`src/data-funde.js`](../src/data-funde.js) erzeugt: dort ändern, dann',
    '`node tools/aufschriften-liste.mjs`. `tools/fundstuecke-test.mjs` prüft, dass alles zusammenpasst und jede Quelle im',
    'Archiv steht.',
  ];
  for (const [name, titel, wo] of LISTEN) {
    const mitChat = F[name].some((e) => e.c);
    const spalten = ['Im Spiel', mitChat && 'Im Chat dazu', 'Geschichte'].filter(Boolean).join(' | ');
    out.push(...abschnitt(titel, wo, spalten, F[name].map((e, i) => {
      const geschichte = [e.ort && `Vom Markt in ${e.ort}.`, warum[name][i] && punkt(warum[name][i]), e.preis && `Kostet wie damals ${fmtCent(e.preis)}.`, gespraech(e)].filter(Boolean).join(' ');
      const wo = e.laden ? F.LAEDEN[e.laden][0] : e.wann === 'vor' ? 'Davor' : '';
      return { text: wo ? `${wo}: ${e.t}` : e.t, dazu: mitChat ? [e.c ?? '', geschichte] : geschichte, q: e.q };
    })));
  }
  return out.join('\n') + '\n';
}

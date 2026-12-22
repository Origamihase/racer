// Die Tabelle plan/SPENDENTEXTE.md: jeder Text aus src/data-spenden.js und jeder Beruf aus src/data-berufe.js mit
// Fundstelle, zum Nachlesen und Nachhören, und wo es etwas zu erzählen gibt, mit der Geschichte dazu (der Kommentar über
// dem Eintrag). Neu schreiben: node tools/aufschriften-liste.mjs; tools/spendentexte-test.mjs prüft, dass sie zum
// Quelltext passt.
import { BERUFE, WIKI_LISTE } from '../../src/data-berufe.js';
import * as S from '../../src/data-spenden.js';
import { abschnitt, anlaesse } from './quellen.mjs';

export const DATEIEN = { spenden: 'src/data-spenden.js', berufe: 'src/data-berufe.js' };

/** Die Listen in src/data-spenden.js: Name, Überschrift, wo sie im Spiel stehen. */
export const LISTEN = [
  ['SPENDENZWECKE', 'Wofür gespendet wird', 'Etwa bei jeder dritten Spende nennt James im Chat, wofür sie ist: „… hat 5,00 € für »irgendwas mit B« gespendet!“'],
  ['SPENDENGRUESSE', 'Was jemand dazuschreibt', 'Manche Spende nennt keinen Zweck, sondern grüßt: „… hat 5,00 € gespendet: »Grüße an alle!«“'],
  ['ORTSSPENDEN', 'Ortsspenden', 'An jedem erreichten Ziel spendet der Chat. Bei der ersten Ortsspende steht ein Text über diesen Ort, wenn es einen gibt, bei den übrigen ab und zu irgendeiner.'],
];

const satz = (...teile) => teile.filter(Boolean).join(' ');

/** Der ganze Inhalt von plan/SPENDENTEXTE.md. */
export function tabelle() {
  const warum = anlaesse(DATEIEN.spenden);
  const out = [
    '# Spendentexte und Berufe aus dem SkylineTV-Wissensarchiv',
    '',
    'Michael, 22.12.2026: „Bitte sorge für mehr Content aus dem Wissensarchiv.“ Hier steht zu jedem Text, den Zuschauer im',
    'Spiel zu ihrer Spende schreiben, und zu jeder erlogenen Berufsbezeichnung im Abspann, woher sie kommt.',
    '',
    'In den Streams von 2017 bis 2019 entschieden Ortsspenden, wohin Adam am nächsten Donnerstag fuhr: Wer spendete,',
    'schrieb einen Ort dazu, und wofür am meisten zusammenkam, das wurde es. Viele schrieben etwas ganz anderes. Das Wiki',
    'führt für 66 Streams eine Tabelle darüber.',
    '',
    'Diese Seite wird aus [`src/data-spenden.js`](../src/data-spenden.js) und [`src/data-berufe.js`](../src/data-berufe.js)',
    'erzeugt: dort ändern, dann `node tools/aufschriften-liste.mjs`. `tools/spendentexte-test.mjs` prüft, dass alles',
    'zusammenpasst und jede Quelle im Archiv steht.',
  ];
  for (const [name, titel, wo] of LISTEN) {
    out.push(...abschnitt(titel, wo, 'Text | Dazu', S[name].map((e, i) => ({
      text: e.t, q: e.q, dazu: satz(warum[name][i] && punkt(warum[name][i]), e.dann && `Die nächste Spende antwortet: »${e.dann}«`, e.ort && `Kommt in ${e.ort}.`),
    }))));
  }
  const dazu = anlaesse(DATEIEN.berufe).BERUFE;
  out.push(...abschnitt('Erlogene Berufe', 'Im Abspann als „Erlogene Berufsbezeichnung des Tages“, je nach Strecke ein anderer.', 'Mini Adam, … | Stream',
    BERUFE.map((b, i) => ({ text: b.job, q: b.q ?? WIKI_LISTE, dazu: satz(punkt(b.src), dazu[i] && punkt(dazu[i])) }))));
  return out.join('\n') + '\n';
}

/** Mit großem Anfang und einem Punkt am Ende, wenn noch kein Satzzeichen dasteht. */
function punkt(t) {
  return t[0].toUpperCase() + t.slice(1) + (/[.!?…)“]$/.test(t) ? '' : '.');
}

// Die Tabelle plan/AUFSCHRIFTEN.md: jede Aufschrift aus src/data-aufschriften.js mit Anlass und Fundstelle, zum
// Nachlesen und Nachhören. Der Anlass ist der Kommentar über dem Eintrag, die Titel der Videos kommen aus dem Archiv
// (lib/quellen.mjs). Neu schreiben: node tools/aufschriften-liste.mjs; tools/aufschriften-test.mjs prüft, dass sie zum
// Quelltext passt.
import * as A from '../../src/data-aufschriften.js';
import { APOSTROPH, SCHILDER } from '../../src/data-apostroph.js';
import { LAFAMILA_TEXT } from '../../src/data-lafamila.js';
import { abschnitt, anlaesse } from './quellen.mjs';

export const DATEI = 'src/data-aufschriften.js';

/** Die Listen in src/data-aufschriften.js: Name, Überschrift, wo sie im Spiel stehen. */
export const LISTEN = [
  ['SPEDITIONEN', 'Planen der Sattelzüge', 'Firma und Spruch auf beiden Seiten der Plane, die Firma klein am Heck.'],
  ['HECKZEILEN', 'Heckportale der Sattelzüge', 'Das Schild, das liest, wer hinter dem Lkw fährt.'],
  ['TRANSPORTER', 'Transporter', 'Tafel auf beiden Seiten und am Heck, der Wagen in der Farbe der Firma. Die Formate mit „TV“ im Namen fahren als Übertragungswagen.'],
  ['WOHNMOBILE', 'Wohnmobile', 'Ein Band auf beiden Seiten und am Heck.'],
  ['AUFKLEBER', 'Aufkleber', 'Auf der Heckscheibe etwa jedes zehnten Pkw, fahrend wie geparkt.'],
  ['KENNZEICHEN', 'Kennzeichen', 'Mit gültigen Kürzeln deutscher Städte und Kreise.'],
  ['LAEDEN', 'Ladenschilder', 'An den Geschäften aller Orte. Wo Adam etwas entdeckt hat, hängt es am ersten Laden seiner Art, überall sonst wechseln sich alle ab, zusammen mit den Schildern von früher.'],
  ['FILME', 'Filmplakate', 'In den beiden Schaukästen der Kinos.'],
  ['PLAKATE', 'Plakate', 'An Haltestellen und Litfaßsäulen, verteilt wie die Ladenschilder.'],
  ['FANSCHILDER', 'Schilder der Fans', 'Pappschilder am Ziel und auf den Plätzen.'],
  ['BANNER', 'Banner an den Brücken', 'Bemalte Bettlaken an den Brücken über die Autobahn.'],
];

/** Der Text eines Eintrags, wie er zu lesen ist (ohne die Zeichen für den Zeilenumbruch). */
export const klartext = (f) => {
  const t = f.n ?? f.t;
  return (f.s ? `${t} – ${f.s}` : t).replace(/-\|(?=\p{Ll})/gu, '').replaceAll('|', ' ');
};

/** Was der Chat ruft, wenn er ein Schild mit Deppenapostroph entdeckt (src/data-apostroph.js): { text, dazu: wann, q }. */
function deppenapostroph() {
  const zeilen = (liste, dazu) => liste.map((l) => ({ text: l.t, dazu, q: l.q }));
  return [
    ...zeilen(APOSTROPH.suche, 'Gleich kommt das erste.'),
    ...zeilen(APOSTROPH.ruf, 'Jemand entdeckt eins.'),
    ...zeilen(APOSTROPH.echo, 'Ein anderer stimmt ein.'),
    ...zeilen(APOSTROPH.jubel, 'Mini Adam hat gehupt: gefunden.'),
    ...zeilen([APOSTROPH.alle], 'Alle in einem Stream gefunden.'),
    ...Object.entries(SCHILDER).flatMap(([n, S]) => [
      ...zeilen(S.ruf ?? [], `Jemand entdeckt „${n}“.`),
      ...S.dazu.map((d) => ({ text: d.z.join(' – '), dazu: `Zu „${n}“.`, q: d.q })),
    ]),
  ];
}

/** Die Großfamilie in Gifhorn und ihr Hausmeister (src/data-lafamila.js): { text, dazu: wann, q }. */
function laFamila() {
  const T = LAFAMILA_TEXT;
  const zeilen = (liste, dazu) => liste.map((l) => ({ text: l.t, dazu, q: l.q }));
  return [
    ...T.ausruf.flatMap((a) => [
      { text: a.t, dazu: 'Der Lautsprecher auf dem Dach, kurz bevor Mini Adam da ist.', q: a.q },
      { text: a.chat.join(' – '), dazu: 'Der Chat zu diesem Namen, eine der Zeilen.', q: a.q },
    ]),
    ...zeilen(T.wer, 'Ein anderer ahnt, wer dahintersteckt.'),
    ...zeilen([T.ruf], 'Der Hausmeister ruft. Dann rauscht das Bild, Chat und Radio sind weg.'),
    ...zeilen(T.da, 'Der Chat erkennt ihn.'),
    ...zeilen(T.omi, 'OMI, wenn alles wieder da ist.'),
    ...zeilen(T.danach, 'Der Chat, drei davon.'),
    ...zeilen(T.selfie.chat, `Unten rechts liegt ein Selfie: „${T.selfie.titel}“, darunter ${T.selfie.zeile}`),
    ...zeilen(T.sterne, 'Mini Adam hat dem Hausmeister gehupt.'),
    ...zeilen([T.james], 'Dafür spendet jemand.'),
    ...zeilen(T.winkt, 'Mini Adam kommt bald noch einmal vorbei.'),
    ...Object.entries(T.wagen).flatMap(([firma, liste]) => liste.map((f) => ({ text: f.z.join(' – '), dazu: `Unterwegs, wenn „${firma}“ vor Mini Adam fährt.`, q: f.q }))),
    ...T.gehupt.map((l) => ({ text: l.t, dazu: `${{ adam: 'Mini Adam hupt dem Transporter trotzdem', chat: 'Einer im Chat hupt dem Transporter per Fernsteuerung' }[l.wer] ?? 'Jemand hupt dem Transporter trotzdem'}. Der Hausmeister ruft, und die Frequenzen sind weg.`, q: l.q })),
    ...zeilen(T.gerettet, 'Der Transporter ist weg, und niemand hat gehupt.'),
    ...T.frage.map((f) => ({ text: f.z.join(' – '), dazu: f.nur ? `Nur in ${f.nur}.` : `Ab und zu in einem anderen Ort${f.ausser ? `, nicht in ${f.ausser}` : ''}.`, q: f.q })),
  ];
}

/** Der ganze Inhalt von plan/AUFSCHRIFTEN.md. */
export function tabelle() {
  const warum = anlaesse(DATEI);
  const out = [
    '# Aufschriften aus dem SkylineTV-Wissensarchiv',
    '',
    'Michael, 22.12.2026: „Verwende das Wissensarchiv auch für neue Beschriftungen auf Kraftfahrzeugen, Gebäuden, etc“.',
    'Hier steht zu jeder Aufschrift im Spiel, woher sie kommt, mit einem Link genau an die Stelle.',
    '',
    'Diese Seite wird aus [`src/data-aufschriften.js`](../src/data-aufschriften.js) erzeugt: dort ändern, dann',
    '`node tools/aufschriften-liste.mjs`. `tools/aufschriften-test.mjs` prüft, dass beide zusammenpassen und jede Quelle im',
    'Archiv steht.',
  ];
  for (const [name, titel, wo] of LISTEN) {
    out.push(...abschnitt(titel, wo, 'Aufschrift | Anlass', A[name].map((f, i) => ({ text: klartext(f), dazu: (warum[name][i] ?? '') + (f.ort ? ` Hängt zuerst in ${f.ort}.` : '') + (f.en ? ` Außerhalb des deutschen Sprachraums: ${klartext({ t: f.en })}` : ''), q: f.q }))));
  }
  out.push(...abschnitt('Deppenapostroph', 'Was der Chat zu den falschen Apostrophen auf den Ladenschildern sagt. {wort} ist das, was auf dem Schild steht, {seite} rechts oder links. Aus [`src/data-apostroph.js`](../src/data-apostroph.js).', 'Zeile | Wann', deppenapostroph()));
  out.push(...abschnitt('Die Großfamilie', 'Der Supermarkt mit dem überdachten Parkplatz in Gifhorn und sein Hausmeister. In „…“ steht nur, was wörtlich gefallen ist; {ort}, {km}, {name} und {betrag} füllt das Spiel. Aus [`src/data-lafamila.js`](../src/data-lafamila.js).', 'Zeile | Wann', laFamila()));
  return out.join('\n') + '\n';
}

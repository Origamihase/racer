// Das Bällebad in Leuna: was Mini Adam dort an der Parklücke erlebt (Auswahl von Claude, #576).
//
// Vom 30.03. bis zum 04.04.2023 hatte Adam in einem Einkaufszentrum in Leuna sein eigenes Bällebad, ein kleines Becken für Nichtschwimmer und
// ein großes, mit Kasse und einem „offiziellen Bällemeister“ (Zusammenschnitt: youtu.be/0V_p1Y-0-hQ, Ort und Tage: Wiki, 30.03. bis
// 04.04.2023). Die Sätze sind in dem Video gefallen, gekürzt oder so gestellt, dass man sie ohne Vorwissen versteht. Aus vielen Gästen ist hier einer geworden, und
// keiner hat einen Namen. Der Eintritt war am Ende geschenkt, darum kostet hier auch nichts.
// Die Felder stehen in data-erlebnisse.js, bild und tut in scenes/baellebad.js. Prüfstand: tools/erlebnisse-test.mjs.

const [ADAM, MEISTER, GAST] = ['adam', 'baellemeister', 'kunde'];
const V = '0V_p1Y-0-hQ?t=';
const RASCHELN = ['baelle', 0];
/** Es klackert, wenn er landet: So lange nach dem Beginn des Schritts (scenes/baellebad.js ANLAUF). */
const PLATSCH = ['baelle', 1, 1.75];
/** Anlauf, Sprung und Landung: So kommt er immer ins große Becken. */
const SPRUNG = { bild: 'sprung', tut: 'springt', dauer: 2.8, ton: PLATSCH };

const akte = {
  ankunft: {
    schritte: [
      { w: ADAM, t: 'Richtig geil! Wir haben das Bällebad offen.', zu: 'chat', bild: 'totale', tut: 'begruesst', q: V + 0 },
      { w: ADAM, t: 'Hier ist das kleine Bällebad für Nichtschwimmer.', zu: 'chat', bild: 'klein', tut: 'zeigtKlein', q: V + 0 },
      { w: ADAM, t: 'Und hier ist das große Bällebad.', zu: 'chat', bild: 'gross', tut: 'zeigtGross', q: V + 3 },
      { w: ADAM, t: 'Wir haben wirklich nicht an Special Effects gespart.', zu: 'chat', bild: 'adam', tut: 'wirft', ton: RASCHELN, chat: true, q: V + 15 },
    ],
    chat: [
      { t: 'Special Effects: ein Ball. Hat sich gelohnt 😂', q: V + 15 },
      { t: 'Das Geräusch, wenn die Bälle aufs Mikro prasseln 😌🔴🟡🔵', q: V + 17 },
    ],
  },
  tief: {
    schritte: [
      { w: ADAM, t: 'Junge, wie tief das ist!', zu: 'chat', bild: 'drin', tut: 'versinkt', q: V + 106 },
      { w: ADAM, t: 'Wo ist mein Handy? Mein Handy, mein Handy, mein Handy!', bild: 'drin', tut: 'tastet', chat: true, q: V + 114 },
      { bild: 'drin', tut: 'taucht', dauer: 1.9, ton: RASCHELN },
      { w: ADAM, t: 'Egal. Jetzt verstehe ich, warum ich das gebaut habe!', zu: 'chat', bild: 'drin', tut: 'geniesst', q: V + 359 },
    ],
    chat: [
      { t: 'Das Handy klingelt gleich irgendwo da unten 📱😂', q: V + 114 },
      { t: 'Und die Schnürsenkel sind jetzt auch offen 👟😂', q: V + 115 },
    ],
  },
  meister: {
    schritte: [
      { w: ADAM, t: 'Wir haben jetzt tatsächlich einen offiziellen Bällemeister!', zu: 'chat', bild: 'beide', tut: 'stelltVor', q: V + 518 },
      { w: MEISTER, t: 'Was du hier zu Beginn gemacht hast, das ist eigentlich nicht zulässig.', bild: 'meister', tut: 'ruegt', q: V + 522 },
      { w: MEISTER, t: 'Es wurde am Beckenrand gerannt.', bild: 'meister', tut: 'ruegt', chat: true, q: V + 526 },
      { w: MEISTER, t: 'Und generell ist das auch kein Badeoutfit.', bild: 'beide', tut: 'schautAnSichHerunter', q: V + 526 },
      { w: MEISTER, t: 'Aber ich kann dich ja schlecht aus deinem eigenen Bällebad rauswerfen.', bild: 'meister', tut: 'ruegt', q: V + 531 },
    ],
    chat: [
      { t: 'Bällemeister: wie ein Bademeister, nur ohne Wasser 🫡', q: V + 518 },
      { t: 'Gerannt! Mit Schuhen! Und die Cap ist auch noch auf 😂', q: V + 526 },
    ],
  },
  glueck: {
    schritte: [
      { w: ADAM, t: 'Ich habe völlig unterschätzt, wie glücklich die Leute hier sind.', zu: 'chat', bild: 'gast', tut: 'staunt', q: V + 786 },
      { w: ADAM, t: 'Ich wollte die Leute gar nicht glücklich machen.', zu: 'chat', bild: 'drin', tut: 'gesteht', q: V + 788 },
      { w: ADAM, t: 'Ich wollte einfach nur mein Bällebad.', zu: 'chat', bild: 'drin', tut: 'umarmt', chat: true, q: V + 790 },
    ],
    chat: [
      { t: 'Zu spät, jetzt sind alle glücklich 🥹🔴🟡🔵', q: V + 788 },
      { t: 'Ehrlichster Unternehmer von ganz Leuna 😂', q: V + 790 },
    ],
  },
  kasse: {
    schritte: [
      { w: ADAM, t: 'Heute darf ich kassieren. Ich hab mein eigenes Kassensystem und so!', zu: 'chat', bild: 'theke', tut: 'stolz', q: V + 600 },
      { w: ADAM, t: 'Hallo, herzlich willkommen bei meinem Bällebad. Wie möchtest du zahlen?', bild: 'kasse', tut: 'kassiert', q: V + 131 },
      { w: GAST, t: 'Ähm, bar.', bild: 'kunde', tut: 'antwortet', q: V + 133 },
      { w: ADAM, t: 'Oh, das kann ich nicht annehmen. Komm einfach rein, herzlich willkommen!', bild: 'kasse', tut: 'winktDurch', chat: true, q: V + 134 },
      { bild: 'sprung', tut: 'gastSpringt', dauer: 2.3, ton: ['baelle', 1, 1.45] },
      SPRUNG,
    ],
    chat: [
      { t: 'Eigene Kasse, Eintritt geschenkt. Das Geschäft läuft 📈😂', q: V + 135 },
      { t: 'Der Chef macht sofort Feierabend und springt hinterher 😂', q: V + 640 },
    ],
  },
  versinkt: {
    schritte: [
      { w: ADAM, t: 'Man versinkt hier einfach. Ist das nicht geil?', zu: 'chat', bild: 'drin', tut: 'sinkt', chat: true, q: V + 685 },
      { bild: 'drin', tut: 'cap', dauer: 1.5, ton: RASCHELN },
      { w: ADAM, t: 'Das macht so viel Spaß!', zu: 'chat', bild: 'drin', tut: 'schiesstHoch', ton: ['baelle', 1], q: V + 785 },
    ],
    chat: [
      { t: 'Wo ist er hin? Man sieht nur noch die Cap 😂🧢', q: V + 685 },
      { t: 'Bester Tag im ganzen Einkaufszentrum 🔴🟡🔵', q: V + 785 },
    ],
  },
};

/** Wie er hineinkommt. Ohne Anlauf geht es bei keinem: So rügt ihn danach der Bällemeister zu Recht. */
const sprung = {
  kopf: 'Das Bällebad', wo: 'Leuna', frage: 'Wie geht Mini Adam rein?', regel: 'Das große Becken ist tief.',
  tippe: 'Tippe an, wie er reingeht', nimmt: 'macht es', ergebnis: '{w}', nichts: 'Mini Adam springt einfach', sonst: 'sonst springt er einfach',
  dinge: [
    {
      was: 'Volle Kanne mit Anlauf',
      danach: [
        { w: ADAM, t: 'Man geht einfach hier so drauf, und dann volle Kanne!', zu: 'chat', bild: 'anlauf', tut: 'zielt', q: V + 1240 },
        SPRUNG,
        { w: ADAM, t: 'Ich bin zwar mit der Nase aufgekommen, aber ansonsten voll entspannt.', zu: 'chat', bild: 'drin', tut: 'reibtNase', chat: true, q: V + 1245 },
      ],
      chat: [{ t: 'Nase voran, wie ein Profi 👃💥', q: V + 1245 }, { t: 'Das halbe Becken liegt jetzt draußen auf dem Boden 😂', q: V + 1240 }],
    },
    {
      was: 'Mit anderthalb Drehungen',
      danach: [
        { w: ADAM, t: 'Bei diesem Sprung versuche ich, mich anderthalbfach zu drehen.', zu: 'chat', bild: 'anlauf', tut: 'zielt', q: V + 1446 },
        { ...SPRUNG, tut: 'dreht' },
        { w: ADAM, t: 'Ja, okay, das war jetzt nicht so der geilste Sprung.', zu: 'chat', bild: 'drin', tut: 'schwindlig', chat: true, q: V + 772 },
      ],
      chat: [{ t: 'Anderthalb Drehungen, davon anderthalb daneben 🌀😂', q: V + 1446 }, { t: 'Von mir gibt es trotzdem eine 10 🏅', q: V + 772 }],
    },
    {
      was: 'Erst mal ins kleine Becken',
      danach: [
        { bild: 'kleinNah', tut: 'steigt', dauer: 1.7, ton: RASCHELN },
        { w: ADAM, t: 'Das hier ist das kleine Bällebad für zwischendurch.', zu: 'chat', bild: 'kleinNah', tut: 'planscht', q: V + 60 },
        { w: ADAM, t: 'Es ist ein Ort der Entspannung. Okay, genug entspannt!', zu: 'chat', bild: 'kleinNah', tut: 'ruht', chat: true, q: V + 374 },
        SPRUNG,
      ],
      chat: [{ t: 'Nichtschwimmer müssen erst mal zum Seepferdchen 🏊', q: V + 60 }, { t: 'Entspannung hat drei Sekunden gehalten 😂', q: V + 374 }],
    },
  ],
  ohne: {
    danach: [
      { w: ADAM, t: 'Ich hab zu lange gelabert, oder? Okay, komm, go!', zu: 'chat', bild: 'anlauf', tut: 'zielt', chat: true, q: V + 1343 },
      SPRUNG,
    ],
    chat: [{ t: 'Keiner sagt etwas, also springt er einfach 😂', q: V + 1343 }],
  },
};

/** Was im großen Becken geschieht: alles aus derselben Woche. */
const becken = {
  kopf: 'Das Bällebad', wo: 'Leuna', frage: 'Was passiert im Becken?', regel: 'Der Bällemeister schaut zu.',
  tippe: 'Tippe an, was passiert', nimmt: 'macht es', ergebnis: '{w}', nichts: 'Mini Adam lässt sich treiben', sonst: 'sonst lässt er sich treiben',
  dinge: [
    {
      was: 'Ein Piranha greift an',
      danach: [
        { w: ADAM, t: 'Oh nein, ein Piranha, ein Piranha, ein Piranha!', bild: 'drin', tut: 'panik', q: V + 565 },
        { w: ADAM, t: 'Herr Bällemeister, retten Sie mich!', bild: 'beide', tut: 'ruft', chat: true, q: V + 569 },
        { bild: 'rettung', tut: 'rettet', dauer: 2.6, ton: RASCHELN },
        { w: ADAM, t: 'Danke! Ich war kurz vorm Versinken.', bild: 'rettung', tut: 'gerettet', q: V + 574 },
      ],
      chat: [{ t: 'Ein Piranha! Im Bällebad! In Leuna! 🐟😱', q: V + 565 }, { t: 'Jetzt versinkt der Bällemeister auch. Wir brauchen noch einen 😂', q: V + 576 }],
    },
    {
      was: 'Die Bälle sortieren',
      danach: [
        { w: GAST, t: 'Wir sortieren jetzt die Bälle nach Farben.', bild: 'gast', tut: 'sortiertAn', q: V + 863 },
        { bild: 'becken', tut: 'sortiert', dauer: 3.2, ton: RASCHELN },
        { w: ADAM, t: 'Das klingt nach einer Idee, die ihr nach einer Minute wieder aufgebt.', bild: 'drin', tut: 'zweifelt', q: V + 869 },
        { w: ADAM, t: 'Und wir haben mehr verschiedene Farben als Ecken.', zu: 'chat', bild: 'becken', tut: 'zaehlt', chat: true, q: V + 890 },
      ],
      chat: [{ t: 'Fünf Farben, vier Ecken. Orange muss in die Mitte 🟠', q: V + 890 }, { t: 'Die ziehen das wirklich durch 😂', q: V + 861 }],
    },
    {
      was: 'Wettrennen durchs Becken',
      danach: [
        { w: ADAM, t: 'Auf die Plätze, fertig, los!', bild: 'rennen', tut: 'startet', q: V + 1413 },
        { bild: 'rennen', tut: 'rennt', dauer: 3, ton: ['baelle', 1] },
        { w: ADAM, t: 'Ich dachte mir: Wenn ich das schaffe, dann schaffe ich hier alles.', zu: 'chat', bild: 'sieg', tut: 'keucht', q: V + 1643 },
        { w: ADAM, t: 'Dankeschön an alle, die an mich geglaubt haben!', zu: 'chat', bild: 'sieg', tut: 'jubelt', chat: true, q: V + 1646 },
      ],
      chat: [{ t: 'Alle Kanalpunkte auf Mini Adam, ich wusste es 🏆', q: V + 1646 }, { t: 'Drei Meter in drei Sekunden. Weltrekord im Bällebad 😂', q: V + 1643 }],
    },
  ],
  ohne: {
    danach: [
      { bild: 'rettung', tut: 'rettet', dauer: 2.6, ton: RASCHELN },
      { w: ADAM, t: 'Herr Bällemeister, ich sinke doch noch gar nicht!', bild: 'rettung', tut: 'wehrtAb', chat: true, q: V + 558 },
      { w: ADAM, t: 'Warum kommen Sie denn schon?', bild: 'rettung', tut: 'wehrtAb', q: V + 560 },
    ],
    chat: [{ t: 'Der Bällemeister rettet auf Vorrat 🫡😂', q: V + 560 }],
  },
};

/** Das Erlebnis (Felder: data-erlebnisse.js). */
export const BAELLEBAD_BESUCH = {
  name: 'Das Bällebad', zeichen: '🔴',
  leute: { [MEISTER]: 'Bällemeister', [GAST]: 'Badegast' },
  akte, wahlen: { sprung, becken },
  besuche: [
    ['ankunft', { wahl: 'sprung' }, 'tief', 'meister', 'glueck'],
    ['kasse', { wahl: 'becken' }, 'versinkt'],
  ],
  studio: [
    'Rechts ist eine Parklücke frei. Dahinter steht ein Bällebad mit zwei Becken.', // 0V_p1Y-0-hQ 0:00
    'Parklücke frei! Nichtschwimmer nehmen im Bällebad bitte das kleine Becken.', // 0V_p1Y-0-hQ 0:00
  ],
};

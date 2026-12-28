// Die Massagemaschine in San Francisco: was Mini Adam an der Parklücke erlebt. Der Eigentümer, 28.12.2026: „In San Francisco soll
// es beim Parkplatz die Massage geben. (Die Massagemaschine mit dem Wasserstrahl)“
//
// Am 01.01.2022 kam Adam am Pier an so einer Maschine vorbei (youtu.be/DveQdqttqB8, ab 8:39): Man legt sich angezogen hinein,
// eine Folie hält das Wasser ab, und Düsen fahren vom Nacken bis zu den Füßen darüber. Jeder Satz ist dort gefallen, gekürzt ist
// mancher, erfunden keiner. Mit der Mitarbeiterin sprach er Englisch, das steht hier auf Deutsch. Gleich danach fiel ihm der
// Kopfhörer in einen Gully (zweiter Besuch).
//
// Wie die Maschine hieß, steht nirgends: Auf dem Stand steht nur WATER MASSAGE. Den Satz „wie viel Geld du gerade dafür bezahlst“
// hatte vorher das Ortsgedächtnis (data-orte-chat.js), jetzt sagt er ihn selbst.
// Die Felder stehen in data-erlebnisse.js, bild und tut in scenes/massage.js. Prüfstand: tools/erlebnisse-test.mjs.

const [ADAM, SIE] = ['adam', 'mitarbeiterin'];
const V = 'DveQdqttqB8?t=';
const KARTE = { euro: 30, t: '💦 30 Euro für zehn Minuten Wassermassage' };
const SANFT = ['wassermassage', 0];
const STARK = ['wassermassage', 1];
const AUS = ['stopMusik'];

const akte = {
  ankunft: {
    schritte: [
      { w: ADAM, t: 'Was ist das denn? Das sieht sehr interessant.', zu: 'chat', bild: 'totale', tut: 'zeigt', q: V + 519 },
      { w: ADAM, t: 'Was kostet der Spaß? Ach, das waren so 30, 40 Dollar.', zu: 'chat', bild: 'preis', tut: 'erzaehlt', chat: true, q: V + 532 },
      { w: ADAM, t: 'Die Zuschauer haben mich überzeugt, dass eine Aquamassage unausweichlich ist.', zu: 'chat', bild: 'adam', tut: 'erzaehlt', q: V + 536 },
    ],
    chat: [
      { t: 'Rein da, rein da! 💦', q: V + 535 },
      { t: 'Man legt sich angezogen rein und bleibt trocken: Dazwischen liegt eine Folie 💦', q: V + 528 },
    ],
  },
  sanft: {
    schritte: [
      { w: SIE, t: 'Das geht von zehn bis zwanzig Minuten.', bild: 'sie', tut: 'fragt', q: V + 552 },
      { w: ADAM, t: 'Ja, zehn Minuten ist gut.', bild: 'fragt', tut: 'fragt', q: V + 561 },
      { bild: 'liegt', tut: 'zu', dauer: 1.9 },
      { w: ADAM, t: 'Es fühlt sich nicht unangenehm an.', zu: 'chat', bild: 'kopf', tut: 'sanft', ton: SANFT, q: V + 580 },
      { w: ADAM, t: 'Ich sag, wie es ist: Wir brauchen es härter.', zu: 'chat', bild: 'kopf', tut: 'sanft', q: V + 579 },
      { bild: 'seite', tut: 'stark', dauer: 1.6, ton: STARK },
      { w: ADAM, t: 'Auf einmal von Level 20 auf Level 1000!', zu: 'chat', bild: 'kopf', tut: 'stark', chat: true, q: V + 589 },
    ],
    chat: [
      { t: 'Er wollte es ja so 😂💦', q: V + 579 },
      { t: 'Level 1000! Wie eine Waschstraße, nur für Mini Adam 🚗💦', q: V + 589 },
    ],
  },
  gut: {
    schritte: [
      { w: ADAM, t: 'Ist das gut, wird im Chat gefragt.', zu: 'chat', bild: 'kopf', tut: 'sanft', ton: SANFT, chat: true, q: V + 646 },
      { bild: 'liegt', tut: 'auf', dauer: 1.5, ton: AUS },
      { w: SIE, t: 'Wie war es?', bild: 'sie', tut: 'fragt', q: V + 687 },
      { w: ADAM, t: 'Es war sehr entspannend, ja.', bild: 'fragt', tut: 'fragt', q: V + 688 },
      { w: ADAM, t: 'Ich würde mit Karte bezahlen.', bild: 'zahlt', tut: 'karte', zahlt: KARTE, q: V + 701 },
    ],
    chat: [
      { t: 'Und? Ist es gut? 👀💦', q: V + 646 },
      { t: 'Entspannend sieht das nicht aus 😂', q: V + 688 },
    ],
  },
  neu: {
    schritte: [
      { w: ADAM, t: 'Ich bin ein neuer Mensch. Ich bin völlig entspannt.', zu: 'chat', bild: 'adam', tut: 'neu', q: V + 719 },
      { w: ADAM, t: 'Hallo, San Francisco!', zu: 'chat', bild: 'neu', tut: 'jubelt', chat: true, q: V + 723 },
    ],
    chat: [
      { t: 'Ein neuer Mensch für 30 Euro, das ist geschenkt 😂', q: V + 719 },
      { t: 'Einmal Mini Adam, frisch durchgespült 💦', q: V + 719 },
    ],
  },
  nochmal: {
    schritte: [
      { w: SIE, t: 'Das geht von zehn bis zwanzig Minuten.', bild: 'sie', tut: 'fragt', q: V + 552 },
      { w: ADAM, t: 'Ist das für die Beine?', bild: 'fragt', tut: 'fragt', q: V + 526 },
      { bild: 'liegt', tut: 'zu', dauer: 1.9 },
      { w: ADAM, t: 'Junge, was hat sie angemacht?', zu: 'chat', bild: 'kopf', tut: 'stark', ton: STARK, chat: true, q: V + 641 },
      { bild: 'seite', tut: 'stark', dauer: 1.8 },
      { w: ADAM, t: 'Oh, das Wasser ist viel wärmer.', zu: 'chat', bild: 'kopf', tut: 'stark', q: V + 639 },
    ],
    chat: [
      { t: 'Er liegt schon wieder drin 😂💦', q: V + 641 },
      { t: '2022 bekam er hier 20 Minuten und musste nur zehn bezahlen 👀', q: V + 690 },
    ],
  },
  aspekte: {
    schritte: [
      { w: ADAM, t: 'Du musst halt ausblenden, wie viel Geld du gerade dafür bezahlst.', zu: 'chat', bild: 'kopf', tut: 'sanft', ton: SANFT, q: V + 648 },
      { w: ADAM, t: 'Und dass er ab und zu mal die Füße kitzelt.', zu: 'chat', bild: 'fuesse', tut: 'fuesse', q: V + 652 },
      { w: ADAM, t: 'Das sind die zwei schlimmsten Aspekte hierbei.', zu: 'chat', bild: 'kopf', tut: 'sanft', chat: true, q: V + 655 },
      { bild: 'liegt', tut: 'auf', dauer: 1.5, ton: AUS },
      { w: ADAM, t: 'Ich würde mit Karte bezahlen.', bild: 'zahlt', tut: 'karte', zahlt: KARTE, q: V + 701 },
    ],
    chat: [
      { t: 'Der Preis und die Füße. Sonst alles super 😂', q: V + 655 },
      { t: 'Kitzlig an den Fußsohlen, gut zu wissen 👀', q: V + 652 },
    ],
  },
  gully: {
    schritte: [
      { w: ADAM, t: 'Ich bin ein neuer Mensch.', zu: 'chat', bild: 'neu', tut: 'faellt', q: V + 719 },
      { bild: 'loch', tut: 'plumps', dauer: 1.5, ton: ['plumps'] },
      { w: ADAM, t: 'Ja, der ist jetzt wirklich weg, oder?', zu: 'chat', bild: 'gully', tut: 'sucht', chat: true, q: 'https://clips.twitch.tv/BumblingAssiduousStorkNerfRedBlaster-Hdkiw2_J4XsVCSmp 0:13' },
    ],
    chat: [
      { t: 'Der Kopfhörer liegt im Gully! Genau wie 2022 😱', q: V + 750 },
      { t: 'Da liegt jetzt das Sprachstudio drin 😂', q: 'https://clips.twitch.tv/BumblingAssiduousStorkNerfRedBlaster-Hdkiw2_J4XsVCSmp' },
    ],
  },
};

/** Wohin der Strahl fährt: So ging es damals auch hin und her, bis sie das Gerät wechselten. */
const strahl = {
  kopf: 'Water Massage', wo: 'San Francisco', frage: 'Wohin mit dem Strahl?', regel: 'Mini Adam liegt noch in der Maschine.',
  tippe: 'Tippe an, wohin der Strahl geht', nimmt: 'macht das', ergebnis: '{w}', nichts: 'Die Maschine macht, was sie will', sonst: 'sonst entscheidet die Maschine',
  dinge: [
    {
      was: 'Den Rücken massieren',
      danach: [
        { bild: 'seite', tut: 'ruecken', dauer: 1.8 },
        { w: ADAM, t: 'So, wenn es am Rücken ist, ist es angenehm.', zu: 'chat', bild: 'kopf', tut: 'ruecken', chat: true, q: V + 595 },
      ],
      chat: [{ t: 'Endlich entspannt er sich 😌💦', q: V + 595 }, { t: 'Genau da lassen! Bloß nicht zu den Füßen 😂', q: V + 600 }],
    },
    {
      was: 'Zu den Füßen fahren',
      danach: [
        { w: ADAM, t: 'Jetzt geht es wieder unten an die Füße.', zu: 'chat', bild: 'fuesse', tut: 'fuesse', q: V + 600 },
        { w: ADAM, t: 'Oh, das kitzelt, das kitzelt!', bild: 'kopf', tut: 'kitzelt', chat: true, q: V + 608 },
        { w: ADAM, t: 'Der soll die Füße nicht machen! Komm hoch, komm hoch!', bild: 'fuesse', tut: 'kitzelt', q: V + 657 },
        { w: ADAM, t: 'Sei eine brave Maschine.', bild: 'kopf', tut: 'ruecken', q: V + 664 },
      ],
      chat: [{ t: 'Nicht die Fußsohlen! 😂😂😂', q: V + 600 }, { t: 'Er redet der Maschine gut zu 😂', q: V + 664 }],
    },
    {
      was: 'Das andere Gerät nehmen',
      danach: [
        { w: ADAM, t: 'Okay Leute, wir wechseln mal das Gerät.', zu: 'chat', bild: 'kopf', tut: 'sanft', ton: SANFT, q: V + 630 },
        { bild: 'andere', tut: 'maeher', dauer: 1.8, ton: STARK },
        { w: ADAM, t: 'Alter, die hat den Mähdrescher angemacht!', zu: 'chat', bild: 'kopf', tut: 'maeher', chat: true, q: V + 635 },
        { w: ADAM, t: 'Oh, das Wasser ist viel wärmer.', zu: 'chat', bild: 'kopf', tut: 'maeher', q: V + 639 },
      ],
      chat: [{ t: 'Mähdrescher 😂😂😂', q: V + 635 }, { t: 'Das andere Gerät war wohl für Lastwagen 🚛💦', q: V + 635 }],
    },
  ],
  ohne: {
    danach: [
      { w: ADAM, t: 'Halt, wieder die Füße!', bild: 'fuesse', tut: 'fuesse', q: V + 622 },
      { w: ADAM, t: 'Oh, das kitzelt, das kitzelt!', bild: 'kopf', tut: 'kitzelt', chat: true, q: V + 608 },
    ],
    chat: [{ t: 'Keiner lenkt, und prompt geht es an die Füße 😂', q: V + 622 }],
  },
};

/** Was er am Gully versucht: alles davon stammt aus denselben zwei Minuten. */
const holen = {
  kopf: 'Der Gully', wo: 'San Francisco', frage: 'Wie kommt er da ran?', regel: 'Der Kopfhörer liegt im Gully.',
  tippe: 'Tippe an, was er versucht', nimmt: 'macht das', ergebnis: '{w}', nichts: 'Der Kopfhörer bleibt, wo er ist', sonst: 'sonst bleibt der Kopfhörer drin',
  dinge: [
    {
      was: 'Am Deckel ziehen',
      danach: [
        { bild: 'gully', tut: 'zieht', dauer: 1.5 },
        { w: ADAM, t: 'Das ist so fest. Hey, die haben das verschweißt!', zu: 'chat', bild: 'gully', tut: 'zieht', chat: true, q: V + 747 },
      ],
      chat: [{ t: 'Verschweißt! Da ist er wohl nicht der Erste 😂', q: V + 750 }, { t: 'Man bräuchte ganz dünne, sehr lange Arme 😂', q: V + 760 }],
    },
    {
      was: 'Den weißen Punkt angeln',
      danach: [
        { bild: 'loch', tut: 'angelt', dauer: 1.6 },
        { w: ADAM, t: 'Ihr wollt, dass ich Müll hier rausfische?', zu: 'chat', bild: 'gully', tut: 'angelt', chat: true, q: V + 777 },
        { w: ADAM, t: 'Was wollt ihr mir für einen Müll andrehen eigentlich?', zu: 'chat', bild: 'gully', tut: 'empoert', q: V + 777 },
      ],
      chat: [{ t: 'Da, der weiße Punkt! Direkt vor deinem Fuß! 👀', q: V + 772 }, { t: 'Es war Müll. Wir waren uns so sicher 😂', q: V + 777 }],
    },
    {
      was: 'Um Hilfe rufen',
      danach: [
        { w: ADAM, t: 'Oh, hallo, San Francisco! I need help.', bild: 'neu', tut: 'ruft', chat: true, q: V + 751 },
        { w: ADAM, t: 'Das ist tatsächlich mehrere Meter tiefer.', zu: 'chat', bild: 'gully', tut: 'sucht', q: V + 760 },
      ],
      chat: [{ t: 'Ganz San Francisco schaut weg 😂', q: V + 752 }, { t: 'HELP! 🆘🎧', q: V + 753 }],
    },
  ],
  ohne: {
    danach: [{ w: ADAM, t: 'Meine halbe Technik da in so einem Gully.', zu: 'chat', bild: 'gully', tut: 'sucht', chat: true, q: V + 787 }],
    chat: [{ t: 'Mach’s gut, kleiner Kopfhörer 🎧😢', q: V + 787 }],
  },
};

/** Das Erlebnis (Felder: data-erlebnisse.js). */
export const MASSAGE_BESUCH = {
  name: 'Die Wassermassage', zeichen: '💦', posten: 'Wassermassage', arm: '💦 Für die Wassermassage reicht die Streamkasse nicht',
  leute: { [SIE]: 'Mitarbeiterin' },
  akte, wahlen: { strahl, holen },
  besuche: [
    ['ankunft', 'sanft', { wahl: 'strahl' }, 'gut', 'neu'],
    ['nochmal', 'aspekte', 'gully', { wahl: 'holen' }],
  ],
  studio: [
    'Rechts ist eine Parklücke frei. Dort steht eine Massagemaschine mit Wasserstrahl.', // DveQdqttqB8 8:40
    'Parklücke frei! Daneben gibt es eine Wassermassage für dreißig Euro.', // DveQdqttqB8 8:52
  ],
};

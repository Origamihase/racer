// Glückskekse in Speyer: was Mini Adam dort an der Parklücke erlebt (Auswahl von Claude, #601).
//
// Am 05.01.2025 erschien das Video vom Weihnachtsmarkt in Speyer (youtu.be/5UPO34y5bkY). Adam hatte „bestialische, fiese und ironische
// Sprüche“ in echte Glückskekse drucken lassen und verteilte sie, mit einem Spickzettel, auf dem stand, was in welchem Keks steckt. Wer ein
// Foto wollte, zog vorher einen Keks, und dann stand darin: „Nein, du bekommst kein Foto.“ Es gab natürlich trotzdem eins.
//
// Die Sätze sind dort gefallen, die in eigenen Worten tragen frei: true (data-erlebnisse.js). Aus „Haben Sie das?“ wird beim Herd „Hast du das?“, weil ihn hier ein
// Fan bekommt. Die Kekse waren umsonst (12:10), darum kosten sie auch hier nichts. Der Stand ist ausgedacht: Adam trug sie in einer Kiste
// herum. Die Gäste mit Namensschild sind echte Leute aus dem Discord (data-discord.js), bei jedem Besuch andere (#657, der Eigentümer, 29.12.2026:
// „Die Leute sollen sich abwechseln.“). Mini Adam sagt ihren Namen und liest ihnen den Zettel vor, sie selbst sagen nichts: Erfunden wird ihnen
// kein Satz. Die Felder stehen in data-erlebnisse.js, bild und tut in scenes/kekse.js. Prüfstand: tools/erlebnisse-test.mjs.

import { DISCORD_NAMEN } from './data-discord.js';

const [ADAM, FAN, HERR, FRAU] = ['adam', 'keksfan', 'keksherr', 'keksfrau'];
const V = '5UPO34y5bkY?t=';
const KNACK = ['kekse', 0];
const FOTO = ['kekse', 1];
const PLATT = ['kekse', 2];
const TONNE = ['kekse', 3];
const HAPPS = ['kekse', 4];

/** Zum Schluss gibt es immer ein Foto. */
const foto = { bild: 'foto', tut: 'foto', dauer: 2.8, ton: FOTO };

const akte = {
  sprueche: {
    schritte: [
      { w: ADAM, t: 'Ich habe fiese und ironische Sprüche in Glückskekse drucken lassen.', zu: 'chat', bild: 'totale', tut: 'begruesst', q: V + 5 },
      { w: ADAM, t: 'Das sieht aus wie ein Industriekeks, ist aber hoch manipuliert.', zu: 'chat', bild: 'keks', tut: 'zeigtKeks', chat: true, q: V + 22 },
      { w: ADAM, t: 'Und das ist meine kleine Hilfe: Hier steht, was in welchem Keks drin ist.', zu: 'chat', bild: 'zettel', tut: 'zeigtZettel', q: V + 12 },
    ],
    chat: [
      { t: 'Glückskekse, nur ohne das Glück 🥠😈', q: V + 5 },
      { t: 'Ein Spickzettel für Kekse. Der Mann ist vorbereitet 📝🥠', q: V + 12 },
      { t: 'Professionell hergestellt, professionell gemein 👌🥠', q: V + 26 },
    ],
  },
  // --- Was ein Discord-Fan bekommt (gaeste unten): {gast} ist sein Name. Jeder Keks hat einen anderen Zettel
  danke: {
    schritte: [
      { w: ADAM, t: '{gast}, hier ist auch ein Keks für dich.', bild: 'name', tut: 'zeigtName', dauer: 3, q: V + 302 },
      { w: ADAM, t: 'Glaub mal nicht, dass ich den für dich individualisiert habe.', bild: 'beide', tut: 'gibtName', chat: true, q: V + 303 },
      { bild: 'beide', tut: 'haeltWeg', wovon: 'danke', dauer: 1.6, ton: KNACK },
      { w: ADAM, t: 'Danke für deine Hilfe heute.', bild: 'spruchVor', tut: 'liestVor', wovon: 'danke', dauer: 3.2, q: V + 305 },
      { w: ADAM, t: 'Mensch, was bin ich aber nett.', bild: 'beide', tut: 'nett', q: V + 310 },
    ],
    chat: [
      { t: 'Da hängt ein Namensschild dran 😂🥠', q: V + 303 },
      { t: 'Völlig unironisch nett? Von einem dieser Kekse? 🤨💚', q: V + 308 },
    ],
  },
  rose: {
    schritte: [
      { w: ADAM, t: 'Hier, {gast}, nimm dir auch einen.', bild: 'name', tut: 'zeigtName', dauer: 3, q: V + 202 },
      { bild: 'beide', tut: 'gibtName', dauer: 2.6 },
      { bild: 'beide', tut: 'haeltWeg', wovon: 'rose', dauer: 1.6, ton: KNACK },
      { w: ADAM, t: 'Ich habe heute keine Rosen für dich.', bild: 'spruchVor', tut: 'liestVor', wovon: 'rose', dauer: 3.2, chat: true, q: V + 147 },
      { w: ADAM, t: 'Schade, das ist dann leider eine Niete.', bild: 'beide', tut: 'niete', q: V + 151 },
    ],
    chat: [
      { t: 'Keine Rosen, aber ein Keks. Auch romantisch 🌹🥠', q: V + 147 },
      { t: '„Es gibt auch Gewinne“, hat er gesagt 😂', q: V + 152 },
    ],
  },
  muetze: {
    schritte: [
      { w: ADAM, t: '{gast}, dieser Keks ist für dich.', bild: 'name', tut: 'zeigtName', dauer: 3, q: V + 1177 },
      { bild: 'beide', tut: 'gibtName', dauer: 2.6 },
      { bild: 'beide', tut: 'haeltWeg', wovon: 'muetze', dauer: 1.6, ton: KNACK },
      { w: ADAM, t: 'Deine schwarze Mütze wird dir viel Glück bringen.', bild: 'spruchVor', tut: 'liestVor', wovon: 'muetze', dauer: 3.4, chat: true, q: V + 460 },
      { w: ADAM, t: 'Die ist ja dunkelblau! Das machen wir in der Postproduction anders.', bild: 'beide', tut: 'andereMuetze', q: V + 469 },
    ],
    chat: [
      { t: 'Schwarz? Die Mütze ist dunkelblau 😂', q: V + 467 },
      { t: 'Dunkelblau bringt bestimmt auch Glück 🍀', q: V + 467 },
    ],
  },
  akku: {
    schritte: [
      { w: ADAM, t: 'Hier, {gast}, vielleicht bringt es dir Glück.', bild: 'name', tut: 'zeigtName', dauer: 3, q: V + 200 },
      { bild: 'beide', tut: 'gibtName', dauer: 2.6 },
      { bild: 'beide', tut: 'haeltWeg', wovon: 'akku', dauer: 1.6, ton: KNACK },
      { w: ADAM, t: 'Dein Handyakku ist zwischen 40 und 50 Prozent.', bild: 'spruchVor', tut: 'liestVor', wovon: 'akku', dauer: 3.4, q: V + 224 },
      { w: ADAM, t: 'Prüf mal! Statistisch gesehen müsste das aufgehen.', bild: 'beide', tut: 'prueftAkku', dauer: 3.4, chat: true, q: V + 226 },
    ],
    chat: [
      { t: '43 Prozent! Woher weiß der Keks das? 😳🔋', q: V + 224 },
      { t: 'Damals waren es 69 Prozent. Knapp vorbei 😅🔋', q: V + 228 },
    ],
  },
  scam: {
    schritte: [
      { w: ADAM, t: '{gast}, das soll deiner sein.', bild: 'name', tut: 'zeigtName', dauer: 3, q: V + 418 },
      { bild: 'beide', tut: 'gibtName', dauer: 2.6 },
      { bild: 'beide', tut: 'haeltWeg', wovon: 'scam', dauer: 1.6, ton: KNACK },
      { w: ADAM, t: 'Glückwunsch zum echten Scam-Betrug.', bild: 'spruchVor', tut: 'liestVor', wovon: 'scam', dauer: 3.2, chat: true, q: V + 472 },
      { w: ADAM, t: 'Ja gut, das ist dann leider alles.', bild: 'beide', tut: 'dasWars', q: V + 474 },
    ],
    chat: [
      { t: 'Endlich mal ein ehrlicher Scam-Betrug 🥠👏', q: V + 472 },
      { t: 'Und umsonst war er auch noch 😂', q: V + 730 },
    ],
  },
  eis: {
    schritte: [
      { w: ADAM, t: '{gast}, ich suche dir was raus.', bild: 'name', tut: 'zeigtName', dauer: 3, q: V + 319 },
      { w: ADAM, t: 'Hier bekommt jeder seinen individuellen Keks.', bild: 'beide', tut: 'gibtName', dauer: 2.6, q: V + 456 },
      { bild: 'beide', tut: 'haeltWeg', wovon: 'eis', dauer: 1.6, ton: KNACK },
      { w: ADAM, t: 'Gutschein für eine Kugel Eis, einlösbar ab Juli.', bild: 'spruchVor', tut: 'liestVor', wovon: 'eis', dauer: 3.4, chat: true, q: V + 345 },
      { w: ADAM, t: 'Das ist doch mal was für dich!', bild: 'beide', tut: 'passtDir', q: V + 350 },
    ],
    chat: [
      { t: 'Ein Keks mit Kleingedrucktem 😂🍦', q: V + 345 },
      { t: 'Endlich mal ein Gewinn! Eis geht immer 🍦🎉', q: V + 352 },
    ],
  },
  weihnachten: {
    schritte: [
      { w: ADAM, t: '{gast}, du kriegst auch einen.', bild: 'name', tut: 'zeigtName', dauer: 3, q: V + 451 },
      { bild: 'beide', tut: 'gibtName', dauer: 2.6 },
      { bild: 'beide', tut: 'haeltWeg', wovon: 'weihnachten', dauer: 1.6, ton: KNACK },
      { w: ADAM, t: 'Der Weihnachtsmann war selbst nicht brav.', bild: 'spruchVor', tut: 'liestVor', wovon: 'weihnachten', dauer: 3.2, chat: true, q: V + 737 },
      { w: ADAM, t: 'Ja, siehst du mal.', bild: 'beide', tut: 'siehste', dauer: 2, q: V + 740 },
    ],
    chat: [
      { t: 'Und uns fragt er jedes Jahr, ob wir brav waren! 🎅😤', q: V + 737 },
      { t: 'Der Keks verrät alles 🥠🤫', q: V + 737 },
    ],
  },
  fan: {
    // (mit eigener Einstellung: Gerade stand noch ein Gast da, und das Telefon ist danach wieder weg)
    schritte: [
      { w: FAN, t: 'Könnten wir vielleicht ein Bild zusammen machen?', bild: 'foto', tut: 'fragtBild', q: V + 679 },
      { w: ADAM, t: 'Ja, klar. Magst du vorher einen Glückskeks ziehen?', bild: 'beide', tut: 'bietetAn', q: V + 680 },
      { w: FAN, t: 'Ja, auch gerne.', bild: 'beide', tut: 'freutSich', dauer: 1.8, q: V + 682 },
      { w: ADAM, t: 'Es gibt ein paar Gewinne und viele, viele Verluste.', zu: 'chat', bild: 'zettel', tut: 'sucht', chat: true, q: V + 255 },
    ],
    chat: [
      { t: 'Er wollte doch nur ein Foto 😅📸', q: V + 679 },
      { t: 'Nimm nicht den fiesen! Oder doch. Nimm den fiesen 🥠😈', q: V + 255 },
    ],
  },
  brille: {
    schritte: [
      { w: ADAM, t: 'Wollen Sie auch einen Glückskeks ziehen?', bild: 'beide', tut: 'fragtHerr', q: V + 615 },
      { w: HERR, t: 'Ja, aber ich habe jetzt keine Brille mit.', bild: 'beide', tut: 'ohneBrille', q: V + 617 },
      { w: ADAM, t: 'Sie müssen den nur auseinanderbrechen. Das bringt mehr Glück.', bild: 'beide', tut: 'gibtHerr', q: V + 620 },
      { w: HERR, t: 'Und was steht da drauf?', bild: 'beide', tut: 'haeltWeg', dauer: 2.8, ton: KNACK, q: V + 622 },
      { w: ADAM, t: 'Nehmen Sie nächstes Mal Ihre Lesebrille mit.', bild: 'spruchVor', tut: 'liestVor', dauer: 3.4, chat: true, q: V + 623 },
      { w: HERR, t: 'Da hat der Keks vollkommen recht, ja.', bild: 'beide', tut: 'gibtRecht', q: V + 628 },
      { w: ADAM, t: 'Er hält das für Zufall! Offenbar bin ich der wahre Scam-Betrüger hier.', zu: 'chat', bild: 'adam', tut: 'gesteht', q: V + 645 },
    ],
    chat: [
      { t: 'Der Keks wusste es vorher 🔮🥠', q: V + 623 },
      { t: 'Keks gegessen, Rat bekommen, gelacht. Mehr Glück geht nicht 😂', q: V + 636 },
    ],
  },
  zweiter: {
    schritte: [
      { w: FAN, t: 'Ein Bild, ein Bild!', bild: 'foto', tut: 'fragtBild', dauer: 1.8, q: V + 505 },
      { w: ADAM, t: 'Ja! Willst du vorher einen Glückskeks ziehen?', bild: 'beide', tut: 'bietetAn', q: V + 505 },
      { w: FAN, t: 'Ich habe schon einen gezogen, ich war der Erste.', bild: 'beide', tut: 'hatSchon', q: V + 507 },
      { w: ADAM, t: 'Du kriegst noch einen, komm. Wir brauchen den Content.', bild: 'beide', tut: 'gibtNoch', chat: true, q: V + 510 },
      { w: FAN, t: 'Du wirst morgen Glück haben, aber heute hast du nur diesen Keks.', bild: 'spruch', tut: 'liest', wovon: 'morgen', dauer: 4, ton: KNACK, q: V + 526 },
      { w: ADAM, t: 'Da kann man dem Keks keinen Vorwurf machen. Er hat sich Mühe gegeben.', bild: 'beide', tut: 'bedauert', q: V + 529 },
    ],
    chat: [
      { t: 'Content vor Glück. Immer 🎬🥠', q: V + 510 },
      { t: 'Der Keks hat sein Bestes gegeben. Morgen dann 🍀🥠', q: V + 526 },
    ],
  },
  dame: {
    schritte: [
      { w: ADAM, t: 'Hallo, wollen Sie auch einen Glückskeks?', bild: 'dame', tut: 'fragtFrau', q: V + 368 },
      { w: FRAU, t: 'Oh ja, ich liebe Glückskekse.', bild: 'dame', tut: 'liebtKekse', chat: true, q: V + 369 },
    ],
    chat: [{ t: 'Sie liebt Glückskekse. Noch 😬🥠', q: V + 369 }],
  },
  pappe: {
    schritte: [
      { w: ADAM, t: 'Und jetzt entsorge ich Gewerbemüll.', zu: 'chat', bild: 'karton', tut: 'traegtKarton', q: V + 791 },
      { w: ADAM, t: 'Wie ein guter Bürger trete ich natürlich vorher die Pappe platt.', zu: 'chat', bild: 'karton', tut: 'platt', dauer: 5.4, ton: PLATT, q: V + 793 },
      { w: ADAM, t: 'Boah, das ist ein richtig breiter Mülleimer. Ich liebe es.', zu: 'chat', bild: 'tonne', tut: 'liebtTonne', chat: true, q: V + 799 },
      { w: ADAM, t: 'Warte, ich spende dem Mülleimer noch mehr.', bild: 'tonne', tut: 'spendet', dauer: 3.6, ton: TONNE, q: V + 802 },
    ],
    chat: [
      { t: 'Er tritt die Pappe platt! Ein guter Bürger 📦👏', q: V + 793 },
      { t: 'Der Mülleimer bekommt heute die meisten Spenden 🗑️💶', q: V + 802 },
    ],
  },
  letzter: {
    schritte: [
      { w: ADAM, t: 'Den letzten Keks muss ich halt auch noch loswerden.', zu: 'chat', bild: 'adam', tut: 'nimmtLetzten', q: V + 755 },
      { w: ADAM, t: 'An deiner Stelle würde ich jetzt einfach gehen.', bild: 'spruchAdam', tut: 'liestSelbst', dauer: 3.8, ton: KNACK, chat: true, q: V + 593 },
      { bild: 'geht', tut: 'geht', dauer: 3.2 },
    ],
    chat: [
      { t: 'Der letzte Keks kennt ihn einfach zu gut 🥠😂', q: V + 593 },
      { t: 'Und er hört auf den Keks! 🚶💨', q: V + 593 },
    ],
  },
};

/** Der Fan möchte ein Foto. Welchen Keks bekommt er? */
const fan = {
  kopf: 'Die Glückskekse', wo: 'Speyer', frage: 'Welchen Keks bekommt der Fan?', regel: 'Mini Adam schaut auf den Zettel.',
  tippe: 'Tippe an, welchen er bekommt', nimmt: 'gibt ihn her', ergebnis: '{w}', nichts: 'Der Fan greift einfach zu', sonst: 'sonst greift der Fan einfach zu',
  dinge: [
    {
      was: 'Den ohne Foto',
      danach: [
        { w: FAN, t: 'Nein, du bekommst kein Foto.', bild: 'spruch', tut: 'liest', wovon: 'foto', dauer: 3.4, ton: KNACK, chat: true, q: V + 684 },
        { w: ADAM, t: 'Das kann man vielleicht als Pech bezeichnen.', bild: 'beide', tut: 'bedauert', q: V + 689 },
        { w: ADAM, t: 'War Spaß, wir können ein Foto machen.', bild: 'beide', tut: 'spass', q: V + 705 },
        foto,
      ],
      chat: [{ t: 'Kein Foto. Da steht es, schwarz auf weiß 📄😂', q: V + 684 }, { t: 'Damals hat er zu lange gewartet, da war der Fan schon weg 😬', q: V + 719 }],
    },
    {
      was: 'Den mit dem Herd',
      danach: [
        { w: FAN, t: 'Du hast den Herd angelassen.', bild: 'spruch', tut: 'liest', wovon: 'herd', dauer: 3.4, ton: KNACK, chat: true, q: V + 142 },
        { w: ADAM, t: 'Oh, hast du das?', bild: 'beide', tut: 'erschrickt', dauer: 2, q: V + 144 },
        { w: FAN, t: 'Nee, eher nicht.', bild: 'beide', tut: 'ueberlegt', dauer: 2.2, q: V + 145 },
        foto,
      ],
      chat: [{ t: 'Moment. Habe ich meinen ausgemacht? 😳🍳', q: V + 142 }, { t: 'Das ist kein Glückskeks, das ist ein Sorgenkeks 🥠😬', q: V + 142 }],
    },
    {
      was: 'Den Platzhalter',
      danach: [
        { w: FAN, t: 'Dies ist ein Platzhalter. Bitte nicht vorlesen.', bild: 'spruch', tut: 'liest', wovon: 'platz', dauer: 3.8, ton: KNACK, chat: true, q: V + 156 },
        { w: ADAM, t: 'Okay, das ist blöd gelaufen.', bild: 'beide', tut: 'bedauert', q: V + 158 },
        { w: ADAM, t: 'Na ja, aber ich hoffe, es hat geschmeckt.', bild: 'beide', tut: 'hofft', q: V + 162 },
        foto,
      ],
      chat: [{ t: 'Er hat es vorgelesen! Da stand extra: nicht vorlesen! 😂', q: V + 157 }, { t: 'Den Spruch wollte er wohl noch austauschen 🥠🫣', q: V + 160 }],
    },
  ],
  ohne: {
    danach: [
      { w: FAN, t: 'Dein Glück befindet sich in einem anderen Keks.', bild: 'spruch', tut: 'liest', wovon: 'anderer', dauer: 3.8, ton: KNACK, chat: true, q: V + 265 },
      { w: ADAM, t: 'Ja, es soll halt nicht so sein.', bild: 'beide', tut: 'bedauert', q: V + 272 },
      foto,
    ],
    chat: [{ t: 'Dann eben den nächsten Keks. Und den nächsten 🥠🥠🥠', q: V + 265 }],
  },
};

/** Und welchen die Frau mit dem Hund? */
const dame = {
  kopf: 'Die Glückskekse', wo: 'Speyer', frage: 'Welchen Keks bekommt sie?', regel: 'Ihr Hund schaut auch schon.',
  tippe: 'Tippe an, welchen sie bekommt', nimmt: 'gibt ihn her', ergebnis: '{w}', nichts: 'Sie sucht sich selbst einen aus', sonst: 'sonst sucht sie sich selbst einen aus',
  dinge: [
    {
      was: 'Den mit dem Gewinn',
      danach: [
        { w: FRAU, t: 'Herzlichen Glückwunsch, Sie haben 0 Euro gewonnen.', bild: 'spruch', tut: 'liest', wovon: 'gewinn', dauer: 3.8, ton: KNACK, chat: true, q: V + 330 },
        { w: ADAM, t: 'Das ist kein Gewinn, aber vielleicht trotzdem ein leckerer Keks.', bild: 'dame', tut: 'hofft', q: V + 476 },
      ],
      chat: [{ t: '0 Euro! Und das steuerfrei 🎉💶', q: V + 330 }, { t: 'Glückwunsch! Gibt’s die auch in bar? 😂', q: V + 330 }],
    },
    {
      was: 'Den mit dem Start-up',
      danach: [
        { w: FRAU, t: 'Ich bin jetzt gerade dabei, einen Online-Shop zu machen.', bild: 'dame', tut: 'erzaehlt', q: V + 550 },
        { w: FRAU, t: 'Dein Start-up wird scheitern.', bild: 'spruch', tut: 'liest', wovon: 'startup', dauer: 3.4, ton: KNACK, chat: true, q: V + 552 },
        { w: ADAM, t: 'Also, das mit dem Online-Shop wusste ich ja nicht!', bild: 'dame', tut: 'erschrickt', q: V + 556 },
      ],
      chat: [{ t: 'Autsch. Von einem Keks 😬🥠', q: V + 552 }, { t: 'Der Zufall hat heute wirklich schlechte Laune 😂', q: V + 562 }],
    },
    {
      was: 'Den für den Hund',
      danach: [
        { w: ADAM, t: 'Schöner Hund!', bild: 'hund', tut: 'lobtHund', dauer: 2.2, q: V + 383 },
        { w: ADAM, t: 'Ich habe extra noch einen Keks für Hunde.', bild: 'hund', tut: 'gibtHund', q: V + 389 },
        { bild: 'schnauze', tut: 'frisst', dauer: 3.2, chat: true, ton: HAPPS },
      ],
      chat: [{ t: 'Der Einzige, der heute wirklich Glück hatte 🐶🍀', q: V + 389 }, { t: 'Damals war der Hund schon weg, bis er den Keks fand 😅🐶', q: V + 389 }],
    },
  ],
  ohne: {
    danach: [
      { w: FRAU, t: 'Dies ist ein Scherzkeks.', bild: 'spruch', tut: 'liest', wovon: 'scherz', dauer: 3.2, ton: KNACK, chat: true, q: V + 657 },
      { w: FRAU, t: 'Ja, gut.', bild: 'dame', tut: 'liebtKekse', dauer: 1.8, q: V + 658 },
      { w: ADAM, t: 'Da hat der Autor wahrscheinlich versucht, lustig zu sein.', bild: 'dame', tut: 'hofft', q: V + 660 },
    ],
    chat: [{ t: 'Der Autor steht direkt vor ihr 😂🥠', q: V + 660 }],
  },
  // (diesen Keks nur, solange dort der Weihnachtsmarkt steht. Code-Audit 11 R80-A4, 30.12.2026: Auch im Juli schickte er sie zum
  // Glühweinstand, und Mini Adam sagte: „Dann finden Sie dort weiteres Glück“)
  ohneMarkt: {
    danach: [
      { w: FRAU, t: 'Dein Weg zum Erfolg ist die Schlange zum Glühweinstand.', bild: 'spruch', tut: 'liest', wovon: 'erfolg', dauer: 4, ton: KNACK, chat: true, q: V + 371 },
      { w: FRAU, t: 'Perfekt.', bild: 'dame', tut: 'liebtKekse', dauer: 1.8, q: V + 377 },
      { w: ADAM, t: 'Sehr gut. Dann finden Sie dort weiteres Glück.', bild: 'dame', tut: 'hofft', q: V + 378 },
    ],
    chat: [{ t: 'Endlich ein Keks mit einem brauchbaren Rat 👌🥠', q: V + 371 }],
  },
};

/** Was auf den Zetteln steht, in zwei Zeilen: der Name in wovon → die Zeilen (gemalt in kit/kekse.js). */
export const ZETTEL = {
  foto: ['NEIN, DU BEKOMMST', 'KEIN FOTO.'], herd: ['DU HAST DEN HERD', 'ANGELASSEN.'], platz: ['DIES IST EIN PLATZHALTER.', 'BITTE NICHT VORLESEN.'],
  anderer: ['DEIN GLÜCK BEFINDET SICH', 'IN EINEM ANDEREN KEKS.'], brille: ['NEHMEN SIE NÄCHSTES MAL', 'IHRE LESEBRILLE MIT.'], morgen: ['DU WIRST MORGEN GLÜCK HABEN,', 'ABER HEUTE HAST DU NUR DIESEN KEKS.'],
  gewinn: ['HERZLICHEN GLÜCKWUNSCH,', 'SIE HABEN 0 EURO GEWONNEN.'], startup: ['DEIN START-UP', 'WIRD SCHEITERN.'], erfolg: ['DEIN WEG ZUM ERFOLG IST DIE', 'SCHLANGE ZUM GLÜHWEINSTAND.'], scherz: ['DIES IST', 'EIN SCHERZKEKS.'],
  danke: ['DANKE FÜR', 'DEINE HILFE HEUTE.'], muetze: ['DEINE SCHWARZE MÜTZE WIRD', 'DIR VIEL GLÜCK BRINGEN.'], rose: ['ICH HABE HEUTE KEINE', 'ROSEN FÜR DICH.'],
  akku: ['DEIN HANDYAKKU IST ZWISCHEN', '40 UND 50 PROZENT.'], scam: ['GLÜCKWUNSCH ZUM', 'ECHTEN SCAM-BETRUG.'], eis: ['GUTSCHEIN FÜR EINE KUGEL EIS,', 'EINLÖSBAR AB JULI.'],
  weihnachten: ['DER WEIHNACHTSMANN WAR', 'SELBST NICHT BRAV.'],
  gehen: ['AN DEINER STELLE WÜRDE ICH', 'JETZT EINFACH GEHEN.'],
};

/** Das Erlebnis (Felder: data-erlebnisse.js). */
export const KEKSE_BESUCH = {
  name: 'Die Glückskekse', zeichen: '🥠',
  leute: { [FAN]: 'Fan', [HERR]: 'Passant', [FRAU]: 'Passantin' },
  akte, wahlen: { fan, dame },
  // Bei jedem Besuch bekommen zwei andere einen Keks (der Eigentümer, 29.12.2026: „Die Leute sollen sich abwechseln.“)
  gaeste: { namen: DISCORD_NAMEN, je: 2, akte: ['danke', 'rose', 'muetze', 'akku', 'scam', 'eis', 'weihnachten'] },
  besuche: [
    ['sprueche', { gast: 0 }, { gast: 1 }, 'fan', { wahl: 'fan' }],
    ['zweiter', { gast: 0 }, { gast: 1 }, 'dame', { wahl: 'dame' }],
    ['brille', { gast: 0 }, { gast: 1 }, 'pappe', 'letzter'],
  ],
  studio: [
    'Rechts ist eine Parklücke frei. Daneben gibt es Glückskekse. Das Glück ist nicht garantiert.', // 5UPO34y5bkY 4:15
    'Parklücke frei! Mini Adam verteilt dort Glückskekse. Lesen Sie den Zettel auf eigene Gefahr.', // 5UPO34y5bkY 0:05
  ],
};

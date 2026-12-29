// Ed Debbie’s in Chicago: was beim Besuch gesprochen wird. Der Eigentümer, 28.12.2026: „In Chicago muss der Parkplatz für Ed
// Debevic’s sein. … Es wird kein Mitleidskauf, sonder ein Besuch der besonderen Art.“ Und: „Die Unfreundlichkeit ist Absicht :)“
// Der Name ist ausgedacht: „Den originalen Namen würde ich hier nicht verwenden. Nimm etwas, nah am Original, dass man leichter
// aussprechen kann.“ (der Eigentümer am selben Tag). Den echten tragen nur noch die Quellen.
//
// Adam war am 17.07.2024 im Stream dort (youtu.be/MZrSvK8ITH8). Die Sätze sind aus diesem Video, auf Deutsch: Die Kellnerin
// sprach es, und wie dort siezen sich beide. Manche sind gekürzt oder mit ein paar Worten verbunden (data-erlebnisse.js). Sie heißt hier nur „Kellnerin“ und ist nicht ihr Abbild.
//
// Ein Besuch ist eine Folge von Akten (ED_BESUCHE), jeder Akt eine Folge von Schritten: w – wer spricht, t – was, zu – 'chat':
// Er redet mit den Zuschauern und schaut in die Kamera, sonst redet er mit
// ihr und sieht sie an · bild – die Einstellung, tut – was dabei geschieht (beides:
// scenes/eddebevics.js) · dauer – so viele Sekunden dauert der Schritt mindestens, ohne t genau so lange ·
// ton: ['diner', wie laut] – die Musik im Lokal · chat: Ab hier schreibt der Chat die Zeilen dieses Akts · q: der Beleg, in
// derselben Schreibweise wie in src/data-aufschriften.js. Alle Felder stehen in data-erlebnisse.js, wann was dran ist, in
// game/erlebnis.js. Prüfstand: tools/eddebevics-test.mjs.

const V = 'MZrSvK8ITH8?t=';
const [ADAM, SIE] = ['adam', 'kellnerin'];

export const ED_AKTE = {
  loser: {
    schritte: [
      { w: ADAM, t: 'Ich bin hungrig und dachte, ich kann hier was essen.', bild: 'aussen', tut: 'wartet', q: V + 22 },
      { w: SIE, t: 'Was ist los, Loser? Willkommen bei Ed Debbie’s!', bild: 'kommt', tut: 'kommt', ton: ['diner', 0], chat: true, q: V + 55 },
      { bild: 'adam', tut: 'staunt', dauer: 0.9 },
    ],
    chat: [
      { t: 'Keine Sorge, die sind hier mit Absicht unfreundlich 😂', q: V + 0 },
      { t: '„Was ist los, Loser?“ Ich liebe den Laden jetzt schon 😂', q: V + 55 },
      { t: 'Draußen hängt extra ein Warnschild: nur für Gäste, die Spaß verstehen ⚠️', q: V + 0 },
    ],
  },
  benommen: {
    schritte: [
      { w: ADAM, t: 'Da bin ich wieder! Oder hab ich mich schon schlecht benommen?', bild: 'aussen', tut: 'wartet', q: V + 189 },
      { w: SIE, t: 'Natürlich. Sie sind durch die Tür gelaufen.', bild: 'kommt', tut: 'kommt', ton: ['diner', 0], chat: true, q: V + 190 },
      { bild: 'adam', tut: 'staunt', dauer: 0.9 },
    ],
    chat: [
      { t: 'Kaum ist er da, hat er schon alles falsch gemacht 😂', q: V + 190 },
      { t: 'So begrüßt man hier Stammgäste! Mit Absicht 😂', q: V + 0 },
      { t: 'Er hätte durchs Fenster kommen sollen 🪟😂', q: V + 190 },
    ],
  },
  hut: {
    schritte: [
      { w: SIE, t: 'Wollen Sie einen Hut?', bild: 'kellnerin', tut: 'hutzeigen', q: V + 71 },
      { w: ADAM, t: 'Das wäre super geil, ja.', bild: 'adam', tut: 'freut', q: V + 75 },
      { bild: 'hut', tut: 'hut', dauer: 1.7, chat: true },
    ],
    chat: [
      { t: 'DER PAPIERHUT 😍 Den hatte Adam in Chicago auch auf', q: V + 71 },
      { t: 'Steht ihm besser als jede Krone 👑😂', q: V + 71 },
    ],
  },
  besteck: {
    schritte: [
      { w: SIE, t: 'Brauchen Sie Besteck?', bild: 'kellnerin', tut: 'fragt', q: V + 101 },
      { w: ADAM, t: 'Ja, das wäre super.', bild: 'adam', tut: 'nickt', q: V + 102 },
      { w: SIE, t: 'Natürlich. Sie sind Deutscher.', bild: 'tisch', tut: 'besteck', chat: true, q: V + 103 },
      { w: ADAM, t: 'Da hat sie die ganze Nettigkeit auch wieder ausgeglichen.', zu: 'chat', bild: 'adam', tut: 'erzaehlt', q: V + 114 },
    ],
    chat: [
      { t: 'Wer hier Besteck nimmt, ist Deutscher. Erwischt 😂🍴', q: V + 103 },
      { t: 'Zwei Sekunden nett, dann gleich wieder gemein 😂', q: V + 114 },
    ],
  },
  burger: {
    schritte: [
      { w: SIE, t: 'Hier ist Ihr Unmöglich-Burger. Genauso unmöglich wie Sie.', bild: 'tisch', tut: 'burger', chat: true, q: V + 176 },
      { w: ADAM, t: 'Ja, mit solchen Leuten kann ich arbeiten.', zu: 'chat', bild: 'adam', tut: 'erzaehlt', q: V + 159 },
    ],
    chat: [
      { t: 'Unmöglich-Burger für einen unmöglichen Gast 🍔😂', q: V + 176 },
      { t: 'Drei Gurkenscheiben, alle auf einem Haufen 🥒😂', q: V + 311 },
      { t: 'Vegetarisch und trotzdem gemein 🍔', q: V + 87 },
    ],
  },
  trinkgeld: {
    schritte: [
      { w: ADAM, t: 'Gebe ich mehr Trinkgeld, wenn Sie unfreundlich oder wenn Sie freundlich sind?', bild: 'zwei', tut: 'fragt', q: V + 133 },
      { w: SIE, t: 'Unfreundlich.', bild: 'kellnerin', tut: 'nah', q: V + 137 },
      { w: ADAM, t: 'Okay, je unfreundlicher, desto besser.', bild: 'adam', tut: 'nickt', chat: true, q: V + 138 },
    ],
    chat: [
      { t: 'Merken: je unfreundlicher, desto mehr Trinkgeld 💵', q: V + 138 },
      { t: 'Hier wird fürs Schimpfen bezahlt 😂💵', q: V + 272 },
    ],
  },
  kunst: {
    schritte: [
      { w: ADAM, t: 'Was studiert man, um so unfreundlich zu sein?', bild: 'zwei', tut: 'fragt', q: V + 232 },
      { w: SIE, t: 'Kunst.', bild: 'kellnerin', tut: 'nah', q: V + 234 },
      { w: ADAM, t: 'Oh ja, das ergibt Sinn.', bild: 'adam', tut: 'nickt', chat: true, q: V + 235 },
    ],
    chat: [
      { t: 'Kunst! Das ergibt wirklich Sinn 🎨😂', q: V + 235 },
      { t: 'Unfreundlich sein ist hier eine Kunst 🎨', q: V + 234 },
    ],
  },
  licht: {
    schritte: [
      { w: ADAM, t: 'Die Lichter hier funkeln genauso wie Sie.', bild: 'zwei', tut: 'fragt', q: V + 274 },
      { w: SIE, t: 'Oh, das ist so süß!', bild: 'kellnerin', tut: 'geschmeichelt', q: V + 277 },
      { w: ADAM, t: 'Das war gar nicht als Kompliment gemeint.', bild: 'adam', tut: 'schuettelt', chat: true, q: V + 279 },
    ],
    chat: [
      { t: 'Oha, er kann auch unfreundlich 😂', q: V + 279 },
      { t: 'Eins zu eins! Jetzt wird es spannend 😂', q: V + 279 },
    ],
  },
  hunger: {
    schritte: [
      { w: ADAM, t: 'Sie werden langsam ganz schön freundlich. Das gefällt mir nicht.', bild: 'zwei', tut: 'fragt', q: V + 683 },
      { w: SIE, t: 'Das ist jetzt mein Essen. Ich habe Hunger!', bild: 'klaut', tut: 'klaut', chat: true, q: V + 685 },
      { w: ADAM, t: 'Darf es noch Ketchup dazu sein?', bild: 'adam', tut: 'ketchup', q: V + 691 },
    ],
    chat: [
      { t: 'Sie isst ihm die Pommes weg 😂🍟', q: V + 685 },
      { t: 'DIE POMMES! 😱🍟', q: V + 685 },
      { t: 'Und er bietet ihr noch Ketchup an 😂', q: V + 691 },
    ],
  },
  musik: {
    schritte: [
      { w: ADAM, t: 'Die Musik ist ja ziemlich laut. Gehört das so?', bild: 'zwei', tut: 'fragt', q: V + 419 },
      { w: SIE, t: 'Er will die Musik ein bisschen lauter!', bild: 'ruft', tut: 'ruft', q: V + 430 },
      { w: ADAM, t: 'No, no, no!', bild: 'adam', tut: 'schuettelt', q: V + 433 },
      { bild: 'party', tut: 'party', ton: ['diner', 1], dauer: 5.4, chat: true },
      { w: ADAM, t: 'Warum schreit hier alle zwei Minuten irgendein anderer Mitarbeiter rum?', zu: 'chat', bild: 'adam', tut: 'erzaehlt', ton: ['diner', 0.4], q: V + 370 },
    ],
    chat: [
      { t: 'LAUTER!!! 🔊🔊🔊', q: V + 430 },
      { t: 'Er wollte es LEISER 😂😂😂', q: V + 419 },
      { t: 'Die tanzt auf der Theke! 💃😍', q: 'https://en.wikipedia.org/wiki/Ed_Debevic%27s' },
      { t: 'Partypeople, das ist unser Laden 🕺💃', q: V + 430 },
      { t: 'Ich verstehe kein Wort mehr 😂🎶', q: V + 430 },
    ],
  },
  sundae: {
    schritte: [
      { w: SIE, t: 'Bitte schön, der weltweit kleinste Eisbecher!', bild: 'tisch', tut: 'sundae', dauer: 3.4, chat: true, q: V + 511 },
      { w: ADAM, t: 'Ich freue mich darauf, die Pommes in das Eis zu dippen.', zu: 'chat', bild: 'adam', tut: 'erzaehlt', q: V + 575 },
      { w: SIE, t: 'Sie reden zu viel.', bild: 'kellnerin', tut: 'nah', q: V + 541 },
    ],
    chat: [
      { t: 'Wo ist der Eisbecher? Ich brauche eine Lupe 🔍😂', q: V + 511 },
      { t: 'Ich habe Full HD und sehe ihn trotzdem kaum 🍨😂', q: V + 511 },
      { t: 'Pommes ins Eis? Das sollte er wirklich nicht tun 🍟🍨', q: V + 581 },
    ],
  },
  brownie: {
    schritte: [
      { w: ADAM, t: 'Dankeschön! Das ist ja riesengroß!', bild: 'tisch', tut: 'brownie', q: V + 708 },
      { w: SIE, t: 'USA! USA! Alles ist groß hier!', bild: 'usa', tut: 'usa', dauer: 2.6, chat: true, q: V + 710 },
    ],
    chat: [
      { t: 'USA! USA! USA! 🦅', q: V + 710 },
      { t: 'Der Brownie ist größer als sein Kopf 😂🍫', q: V + 708 },
      { t: 'Das war damals Adams Lieblingsmoment 😍', q: V + 1118 },
    ],
  },
  rechnung: {
    schritte: [
      { w: SIE, t: 'Hier ist Ihre Rechnung.', bild: 'tisch', tut: 'rechnung', q: V + 804 },
      { w: ADAM, t: 'Liebes Finanzamt: Das gehört hier so, dass die Rechnung zerknüllt ist.', zu: 'chat', bild: 'rechnung', tut: 'zeigt', chat: true, q: V + 840 },
    ],
    chat: [
      { t: 'Zerknüllt! Das Finanzamt wird sich freuen 🧾😂', q: V + 840 },
      { t: 'Trinkgeld nicht vergessen! Je unfreundlicher, desto mehr 💵', q: V + 138 },
    ],
  },
};

/** Die Besuche der Reihe nach: Beim ersten kommt, was in jedem Fall dabei sein muss, danach etwas Neues, dann von vorn. */
export const ED_BESUCHE = [
  ['loser', 'hut', 'burger', 'trinkgeld', 'musik', 'brownie', 'rechnung'],
  ['benommen', 'hut', 'besteck', 'burger', 'kunst', 'musik', 'sundae', 'rechnung'],
  ['loser', 'hut', 'licht', 'burger', 'hunger', 'musik', 'brownie', 'rechnung'],
];

/** Burger, Eistee, Nachtisch: das kostet es jedes Mal. */
export const ED_RECHNUNG = 28;
/**
 * Das Trinkgeld sucht der Spieler aus (Euro). Hier gilt: je unfreundlicher, desto mehr (2:13, 2:18). was: wie schlimm sie war.
 * danach: was dann geschieht. Wer nichts nimmt, gibt keins (OHNE). Lächeln darf sie nicht: Zu viel Trinkgeld macht sie
 * freundlich, und wer dort lächelt, gehört nicht in den Laden (14:12).
 */
export const ED_TRINKGELD = [
  {
    euro: 2, was: 'War ja fast nett',
    danach: [
      { w: SIE, t: 'Zwei Euro? Wo ist mein Geld?', bild: 'kellnerin', tut: 'sauer', chat: true, q: V + 859 },
      { w: ADAM, t: 'Ich hab selten so ein schlechtes Gefühl nach einem Gespräch gehabt.', zu: 'chat', bild: 'adam', tut: 'erzaehlt', q: V + 837 },
    ],
    chat: [{ t: 'Zwei Euro! Dafür schaut sie jetzt doppelt so böse 😂', q: V + 138 }, { t: 'Er läuft in die falsche Richtung. Hauptsache weg hier 😂', q: V + 1191 }],
  },
  {
    euro: 8, was: 'Schön unhöflich',
    danach: [
      { w: SIE, t: 'Es war wirklich schrecklich, Sie heute zu bedienen.', bild: 'kellnerin', tut: 'nah', chat: true, q: V + 962 },
      { w: ADAM, t: 'Es hat mir mindestens genauso schlecht gefallen wie Ihnen.', bild: 'zwei', tut: 'fragt', q: V + 1041 },
    ],
    chat: [{ t: 'Das war hier ein Kompliment. Glaube ich 😂', q: V + 962 }, { t: 'Perfektes Trinkgeld für perfekte Beleidigungen 💵😂', q: V + 138 }],
  },
  {
    euro: 20, was: 'Einfach schrecklich',
    danach: [
      { w: SIE, t: 'Es war wirklich schrecklich, Sie heute zu bedienen.', bild: 'kellnerin', tut: 'laechelt', chat: true, q: V + 962 },
      { w: ADAM, t: 'Die hat gelächelt. Die gehört nicht in den Laden hier.', zu: 'chat', bild: 'adam', tut: 'staunt', q: V + 852 },
    ],
    chat: [{ t: 'SIE HAT GELÄCHELT 😱😱😱', q: V + 852 }, { t: 'Zwanzig Euro! Da vergisst sie glatt, böse zu gucken 😂', q: V + 852 }],
  },
];
export const ED_OHNE = {
  euro: 0,
  danach: [
    { w: SIE, t: 'Wo ist mein Geld?', bild: 'kellnerin', tut: 'sauer', chat: true, q: V + 859 },
    { w: ADAM, t: 'Okay, wir müssen jetzt hier dringend weg.', zu: 'chat', bild: 'adam', tut: 'erzaehlt', q: V + 1187 },
  ],
  chat: [{ t: 'Kein Trinkgeld?! LAUF 😂', q: V + 859 }, { t: 'Er läuft in die falsche Richtung. Hauptsache weg hier 😂', q: V + 1191 }],
};

/** Das Sprachstudio, wenn der Wagen auf die Lücke zufährt: Wer den Stream nicht kennt, soll wissen, worauf er sich einlässt. */
export const ED_STUDIO = [
  'Hunger? Rechts vor Ed Debbie’s ist eine Parklücke frei. Unfreundlich sind die da mit Absicht.', // 1:54, 2:13
  'Parklücke frei bei Ed Debbie’s! Das ist nichts für Gäste, die keinen Spaß verstehen.', // das Warnschild an der Tür, 0:00
];

export const ED_TEXT = {
  name: 'Ed Debbie’s',
  // (am Rand, wenn er bezahlt hat: {t} das Trinkgeld)
  bezahlt: '🍔 Ed Debbie’s: Rechnung und {t} Trinkgeld',
  ohne: '🍔 Ed Debbie’s: Rechnung bezahlt, kein Trinkgeld',
  arm: '🍔 Für Ed Debbie’s reicht die Streamkasse nicht',
};

/** Das Erlebnis (data-erlebnisse.js): Beim Trinkgeld steht am Rand die Rechnung, und bezahlt wird mit Karte. */
export const ED_DEBBIES = {
  name: ED_TEXT.name, zeichen: '🍔', posten: ED_TEXT.name, leute: { kellnerin: 'Kellnerin' }, akte: ED_AKTE, studio: ED_STUDIO, arm: ED_TEXT.arm,
  besuche: ED_BESUCHE.map((akte) => [...akte, { wahl: 'trinkgeld' }]),
  wahlen: {
    trinkgeld: {
      art: 'rechnung', kopf: ED_TEXT.name, wo: 'Rechnung: {r}', frage: 'Wie viel Trinkgeld?', regel: 'Hier gilt: je unfreundlicher, desto mehr!',
      tippe: 'Tippe das Trinkgeld an', nimmt: 'gibt', ergebnis: 'Mini Adam gibt {t} Trinkgeld', sonst: 'sonst gibt er keins',
      dinge: ED_TRINKGELD, ohne: ED_OHNE, karte: { rechnung: ED_RECHNUNG, bezahlt: ED_TEXT.bezahlt, ohne: ED_TEXT.ohne },
    },
  },
};

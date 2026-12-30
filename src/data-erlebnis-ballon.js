// Der Heißluftballon in Warstein: was Mini Adam dort an der Parklücke erlebt (Auswahl von Claude, #601).
//
// Am 09.09.2023 war Adam bei der Montgolfiade in Warstein (youtu.be/vjdKsrctiBo). Er half lieber nicht beim Aufbau, trug die falsche Tasche,
// flog mit und sah zu, wie eine Zuckerdose an Höhe verlor. Weil es seine erste Fahrt war, wurde er danach getauft und in den Adelsstand der
// Ballonfahrer aufgenommen. Die Sätze sind dort gefallen, die in eigenen Worten tragen frei: true (data-erlebnisse.js). Nur die „12.000 Leute“ heißen hier
// Partypeople, wie überall im Spiel. Was die Fahrt gekostet hat, sagt das Video nicht, darum kostet sie hier nichts. Getauft wurde mit
// Feuer, Bier und Erde: Hier reicht Wasser.
// Die Felder stehen in data-erlebnisse.js, bild und tut in scenes/ballon.js. Prüfstand: tools/erlebnisse-test.mjs.

const [ADAM, PILOT] = ['adam', 'pilot'];
const V = 'vjdKsrctiBo?t=';
const FEUER = ['ballon', 0];
const PLUMPS = ['ballon', 1];
const LIED = ['ballon', 2];
const GUSS = ['ballon', 3];
const GUSS_NACH_DEM_FEUER = ['ballon', 3, 0.8];
const ZISCH = ['ballon', 4];

const akte = {
  helfen: {
    schritte: [
      { w: ADAM, t: 'Ich will beim Aufbau nichts falsch machen, deswegen helfe ich lieber nicht.', zu: 'chat', bild: 'totale', tut: 'begruesst', q: V + 2 },
      { w: ADAM, t: 'Hier sitzt wirklich jeder Handgriff, solange ich nicht mit anpacke.', zu: 'chat', bild: 'adam', tut: 'wartet', chat: true, q: V + 13 },
      { w: ADAM, t: 'Passt ihr 12.000 Partypeople da alle mit rein? Wir probieren es aus!', bild: 'rein', tut: 'klettert', dauer: 3.4, q: V + 332 },
    ],
    chat: [
      { t: 'Seine Aufgabe: nichts anfassen. Das macht er richtig gut 👏🎈', q: V + 13 },
      { t: 'Der Pilot baut auf, Adam moderiert 🎤🎈', q: V + 2 },
      { t: '12.000 von uns in einem Korb. Ich nehme die Ecke 🙋🎈', q: V + 332 },
    ],
  },
  abheben: {
    schritte: [
      { w: ADAM, t: 'Heiß, heiß, heiß!', bild: 'heiss', tut: 'heiss', dauer: 2.4, ton: FEUER, q: V + 337 },
      { w: ADAM, t: 'Schon krass eng hier drin. Aber es hätte noch enger sein können.', zu: 'chat', bild: 'beide', tut: 'eng', q: V + 377 },
      { w: ADAM, t: 'Alter, wir heben einfach ab! Was ist denn hier los?', bild: 'start', tut: 'steigt', dauer: 5, chat: true, ton: FEUER, q: V + 387 },
      { w: ADAM, t: 'Und zack, Flamme aus, alles ruhig.', zu: 'chat', bild: 'oben', tut: 'ruhig', dauer: 3.6, q: V + 401 },
    ],
    chat: [
      { t: 'Er hebt wirklich ab! 😱🎈', q: V + 387 },
      { t: 'Und wer passt jetzt auf den Wagen auf? 🚗👋', q: V + 387 },
    ],
  },
  zuckerdose: {
    schritte: [
      { w: ADAM, t: 'Der Ballon da ist eine Zuckerdose! Der Chat vermeldet, dass sie untergeht.', zu: 'chat', bild: 'dose', tut: 'zeigtDose', dauer: 3, chat: true, q: V + 499 },
      { w: PILOT, t: 'Keine Sorge, die hat nur ein bisschen an Höhe verloren.', bild: 'dosePilot', tut: 'beruhigt', q: V + 504 },
      { w: ADAM, t: 'Und der da ist ein Schraubendreher, mitten in der Landschaft. Wie surreal!', zu: 'chat', bild: 'schrauber', tut: 'staunt', q: V + 592 },
    ],
    chat: [
      { t: 'Ein Ballon in Form einer Zuckerdose. Und Zucker löst sich eben auf 🍬🎈', q: V + 499 },
      { t: 'Rettet die Zuckerdose! 🆘', q: V + 503 },
      { t: 'Wer hat denn da oben seinen Schraubendreher vergessen? 🪛🎈', q: V + 592 },
    ],
  },
  landung: {
    schritte: [
      { w: ADAM, t: 'Oh, jetzt geht es aber schnell nach unten.', bild: 'oben', tut: 'sinkt', dauer: 5.2, q: V + 934 },
      { w: ADAM, t: 'Noch 50 Zentimeter, 40 Zentimeter, 20 Zentimeter, 10 Zentimeter …', bild: 'boden', tut: 'zaehlt', q: V + 940 },
      { w: ADAM, t: 'Oh, wir heben wieder ab!', bild: 'boden', tut: 'hebtNochmal', dauer: 2.9, ton: PLUMPS, q: V + 945 },
      { w: ADAM, t: 'Eine butterweiche Landung.', zu: 'chat', bild: 'boden', tut: 'butterweich', dauer: 2.6, ton: PLUMPS, chat: true, q: V + 956 },
      { w: ADAM, t: 'Hui! Ich dachte, wir waren schon auf dem Boden.', bild: 'landet', tut: 'dachte', ton: PLUMPS, q: V + 958 },
      { w: PILOT, t: 'So, jetzt sind wir wirklich unten.', frei: true, bild: 'beideUnten', tut: 'gut', q: V + 963 },
    ],
    chat: [
      { t: 'Butterweich. Aber mit Klümpchen 🧈😂', q: V + 956 },
      { t: '2023 ist er mit dem Ballon im Mist gelandet. Diesmal auf der Wiese 🎈', q: V + 1039 },
    ],
  },
  tasche: {
    schritte: [
      { w: PILOT, t: 'Willst du helfen? Du kannst mal eben die Tasche rausnehmen.', bild: 'taschen', tut: 'bittet', q: V + 23 },
      { w: ADAM, t: 'Oh, cool! Ich darf eine Tasche rausnehmen!', bild: 'taschen', tut: 'nimmt', dauer: 3, q: V + 25 },
      { w: ADAM, t: 'Oh, ich glaube, wir haben die falsche mitgenommen.', zu: 'chat', bild: 'falsch', tut: 'falsch', chat: true, q: V + 30 },
      { w: ADAM, t: 'Da war ich doch schon mal eine große Hilfe.', zu: 'chat', bild: 'falsch', tut: 'hilfe', q: V + 37 },
    ],
    chat: [
      { t: 'Er hatte genau eine Aufgabe 👜😂', q: V + 25 },
      { t: 'Praktikum als Taschenträger: nach fünf Sekunden vorbei 👜🎈', q: V + 30 },
    ],
  },
  tradition: {
    schritte: [
      { w: PILOT, t: 'Wir müssen hier nur noch zusammenpacken. Und dich taufen!', bild: 'pilot', tut: 'erklaert', q: V + 1201 },
      { w: ADAM, t: 'Taufen? Gar keinen Bock, muss ich dir ganz ehrlich sagen.', bild: 'adam2', tut: 'keinBock', q: V + 1206 },
      { w: PILOT, t: 'Aber du bist doch zum ersten Mal Ballon gefahren.', bild: 'pilot', tut: 'erklaert', q: V + 1328 },
      { w: PILOT, t: 'Da wirst du in den Adelsstand der Ballonfahrer aufgenommen.', bild: 'pilot', tut: 'feierlich', q: V + 1331 },
      { w: ADAM, t: 'Ergibt für mich keinen Sinn, aber ich mache das mal mit.', zu: 'chat', bild: 'adam2', tut: 'machtMit', chat: true, q: V + 1454 },
    ],
    chat: [
      { t: 'Wer das erste Mal Ballon fährt, wird danach getauft. Alte Tradition! 🎈', q: V + 1325 },
      { t: 'Den Ballon gibt es seit 1783. So lange warten die schon auf Adam 😂', q: V + 1335 },
    ],
  },
  baron: {
    schritte: [
      { w: PILOT, t: 'So, jetzt bist du adelig.', bild: 'urkunde', tut: 'ueberreicht', dauer: 2.8, q: V + 1522 },
      { w: ADAM, t: 'Das ist mir wirklich eine große Ehre.', bild: 'urkunde', tut: 'ehre', q: V + 1516 },
      { w: PILOT, t: 'Jetzt bist du etwas Höheres und brauchst keinen Haushalt mehr zu machen.', bild: 'pilot', tut: 'feierlich', q: V + 1388 },
      { w: ADAM, t: 'Dann lass mich ganz kurz eine Sprachnachricht nach Hause schicken.', bild: 'telefon', tut: 'telefon', q: V + 1396 },
      { w: ADAM, t: 'Hi, ich bringe jetzt nicht mehr den Müll runter.', bild: 'telefon', tut: 'spricht', chat: true, q: V + 1398 },
      { w: ADAM, t: 'Ich sehe jetzt überhaupt keine Verpflichtung mehr, mich daran zu beteiligen.', bild: 'telefon', tut: 'spricht', q: V + 1400 },
    ],
    chat: [
      { t: 'Baron Adam ist jetzt etwas Höheres. Der Müll bleibt stehen 👑🗑️', q: V + 1398 },
      { t: 'Abgeschickt hat er die Sprachnachricht damals zum Glück nie 😅', q: V + 1412 },
    ],
  },
};

/** Oben angekommen: Was macht er mit der Aussicht? */
const hoehe = {
  kopf: 'Die Ballonfahrt', wo: 'Warstein', frage: 'Was macht Mini Adam da oben?', regel: 'Der Pilot hält sich lieber fest.',
  tippe: 'Tippe an, was er macht', nimmt: 'macht es', ergebnis: '{w}', nichts: 'Er genießt die Ruhe', sonst: 'sonst genießt er einfach die Ruhe',
  dinge: [
    {
      was: 'Nach unten gucken',
      danach: [
        { w: ADAM, t: 'Chat, ich hab euch jetzt in der Hand. Macht euch keine Sorgen.', zu: 'chat', bild: 'inDerHand', tut: 'haelt', chat: true, q: V + 438 },
        { w: ADAM, t: 'Geil sieht das aus!', zu: 'chat', bild: 'runter', tut: 'guckt', dauer: 3.4, q: V + 446 },
      ],
      chat: [{ t: 'Bitte nicht fallen lassen! Wir sind alle da drin! 😱📱', q: V + 438 }, { t: 'Unter ihm ist nur eine kleine Holzplatte. Nicht dran denken 😬', q: V + 678 }],
    },
    {
      was: 'Hüpfen auf drei',
      danach: [
        { w: ADAM, t: 'Was haltet ihr von Hüpfen auf drei?', bild: 'beide', tut: 'fragtHuepfen', q: V + 466 },
        { w: PILOT, t: 'Davon halte ich nicht so viel.', bild: 'beide', tut: 'winktAb', dauer: 1.8, q: V + 468 },
        { bild: 'beide', tut: 'huepft', dauer: 3, chat: true, ton: PLUMPS },
      ],
      chat: [{ t: 'Eins, zwei … er macht es wirklich! 😳🎈', q: V + 466 }, { t: 'Der Pilot zählt gerade die Schrauben im Boden 😬', q: V + 468 }],
    },
    {
      was: 'Ein Lied machen',
      danach: [
        { w: ADAM, t: 'Es war noch nie so ruhig in so einer fantastischen Höhe.', zu: 'chat', bild: 'oben', tut: 'rappt', ton: LIED, q: V + 515 },
        { w: ADAM, t: 'Ey, die Ballons werden immer bunter. So viel Farben, so viel Formen!', zu: 'chat', bild: 'bunt', tut: 'rappt', chat: true, q: V + 524 },
        { bild: 'bunt', tut: 'verbeugt', dauer: 1.8, ton: ['stopMusik'] },
      ],
      chat: [{ t: 'MC Adam, live aus dem Himmel 🎤🎈', q: V + 514 }, { t: 'Das erste Konzert, bei dem der Künstler wirklich abhebt 🎤', q: V + 508 }],
    },
  ],
  ohne: {
    danach: [{ w: ADAM, t: 'Es ist total ruhig hier oben, und man merkt vom Wind nicht so viel.', zu: 'chat', bild: 'oben', tut: 'geniesst', chat: true, q: V + 476 }],
    chat: [{ t: 'Psst! Er genießt 🤫🎈', q: V + 476 }],
  },
};

/** Die Taufe. Beim echten Mal kam alles nacheinander (22:08 bis 25:22), hier sucht der Spieler aus, was er abbekommt. */
const taufe = {
  kopf: 'Die Ballontaufe', wo: 'Warstein', frage: 'Womit wird Mini Adam getauft?', regel: 'So wird man adelig, sagt der Pilot.',
  tippe: 'Tippe an, was er abbekommt', nimmt: 'tauft ihn', ergebnis: '{w}', nichts: 'Der Pilot nimmt einfach alles', sonst: 'sonst nimmt der Pilot einfach alles',
  dinge: [
    {
      was: 'Mit Feuer',
      danach: [
        { w: ADAM, t: 'Mit Feuer? Aber das brennt doch dann! Warte doch mal kurz!', bild: 'taufe', tut: 'feuerDa', chat: true, q: V + 1465 },
        { w: PILOT, t: 'Keine Angst, ich bin Feuerwehrmann.', bild: 'taufe', tut: 'feuerDa', q: V + 1470 },
        { w: ADAM, t: 'Ja, aber hast du gerade ein Löschfahrzeug dabei?', bild: 'taufe', tut: 'feuerDa', q: V + 1472 },
        { w: PILOT, t: 'Dann taufe ich dich jetzt mit dem Feuer, das uns in die Lüfte gebracht hat.', bild: 'taufe', tut: 'feuer', ton: ZISCH, q: V + 1476 },
      ],
      chat: [{ t: 'Plüsch und Feuer. Was soll da schon schiefgehen? 🔥😬', q: V + 1465 }, { t: 'Es riecht ein bisschen nach angebranntem Plüschmann 🔥😳', q: V + 1422 }],
    },
    {
      was: 'Mit Wasser',
      danach: [
        { w: ADAM, t: 'Kommt das Wasser dann gleich auf mein Gesicht?', bild: 'taufe', tut: 'eimerDa', q: V + 1434 },
        { w: PILOT, t: 'Nee, hier oben drauf.', bild: 'taufe', tut: 'eimerDa', dauer: 1.8, q: V + 1436 },
        { w: ADAM, t: 'Oben? Da habe ich eh keine Haare mehr.', bild: 'taufe', tut: 'eimerDa', q: V + 1439 },
        { bild: 'taufe', tut: 'guss', dauer: 3.2, chat: true, ton: GUSS },
      ],
      chat: [{ t: 'Damals war es Bier. Mini Adam bekommt Wasser 🪣💦', q: V + 1482 }, { t: 'Jetzt ist er ein nasser Plüschmann 💦😂', q: V + 1495 }],
    },
    {
      was: 'Mit Erde von der Wiese',
      danach: [
        { w: PILOT, t: 'Und jetzt kommt Erde oben drauf, von der Wiese, auf der wir gelandet sind.', bild: 'taufe', tut: 'erde', dauer: 3, q: V + 1440 },
        { w: ADAM, t: 'Was wollt ihr denn eigentlich von mir? Ich kam doch in friedlicher Mission.', bild: 'taufe', tut: 'erdeDrauf', chat: true, q: V + 1486 },
        { w: ADAM, t: 'Habt ihr hier zufällig so mobile Duschen?', bild: 'taufe', tut: 'erdeDrauf', q: V + 1520 },
      ],
      chat: [{ t: 'Endlich wächst da oben etwas 🌱😂', q: V + 1439 }, { t: 'Einmal gießen, dann wird daraus eine richtige Wiese 🌱💦', q: V + 1442 }],
    },
  ],
  ohne: {
    danach: [
      { bild: 'taufe', tut: 'alles', dauer: 5, ton: GUSS_NACH_DEM_FEUER },
      { w: ADAM, t: 'Und ihr macht das mit jedem, oder was?', bild: 'taufe', tut: 'erdeDrauf', chat: true, q: V + 1500 },
      { w: ADAM, t: 'Habt ihr hier zufällig so mobile Duschen?', bild: 'taufe', tut: 'erdeDrauf', q: V + 1520 },
    ],
    chat: [{ t: 'Feuer, Wasser, Erde. Luft hatte er schon 🎈😂', q: V + 1482 }],
  },
};

/** Das Erlebnis (Felder: data-erlebnisse.js). */
export const BALLON_BESUCH = {
  name: 'Die Ballonfahrt', zeichen: '🎈',
  leute: { [PILOT]: 'Pilot' },
  akte, wahlen: { hoehe, taufe },
  besuche: [
    ['helfen', 'abheben', { wahl: 'hoehe' }, 'zuckerdose', 'landung'],
    ['tasche', 'tradition', { wahl: 'taufe' }, 'baron'],
  ],
  studio: [
    'Rechts ist eine Parklücke frei. Dahinter wartet ein Heißluftballon. Bitte nicht helfen.', // vjdKsrctiBo 0:02
    'Parklücke frei! Der Ballon hebt gleich ab. Mini Adam darf eine Tasche tragen.', // vjdKsrctiBo 0:23
  ],
};

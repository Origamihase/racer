// Das Katzencafé in München: was Mini Adam dort an der Parklücke erlebt (Auswahl von Claude, #576).
//
// Adam war in München in einem Café, in dem sechs Katzen wohnen (Zusammenschnitt vom 28.03.2019: youtu.be/QNVpx1TMaTo). Der
// Inhaber gab ihm Leckerli für die Katzen, Kuchen und eine heiße Schokolade, und am Ende lag eine Katze auf Adams Schulter. Jeder Satz
// ist in dem Video gefallen, gekürzt ist mancher, erfunden keiner. Das Café, der Inhaber und die Katzen haben hier keine Namen. Kuchen und
// Schokolade waren damals geschenkt, darum kostet hier auch nichts.
// Die Felder stehen in data-erlebnisse.js, bild und tut in scenes/katzencafe.js. Prüfstand: tools/erlebnisse-test.mjs.

const [ADAM, WIRT] = ['adam', 'katzenwirt'];
const V = 'QNVpx1TMaTo?t=';
const MIAU = ['katze', 0];
const SCHNURRT = ['katze', 1];

const akte = {
  ankunft: {
    schritte: [
      { w: WIRT, t: 'Wir sind wirklich zu Gast bei den Katzen.', bild: 'totale', tut: 'begruesst', q: V + 72 },
      { w: WIRT, t: 'Also die Katzen können machen, was sie wollen.', bild: 'beide', tut: 'besetzt', ton: MIAU, q: V + 74 },
      { w: ADAM, t: 'Katze, würdest du dich bequemen, meinen Platz freizumachen?', bild: 'stuhl', tut: 'bittet', chat: true, q: V + 314 },
      { w: ADAM, t: 'Ich weiß, du stehst hier an Stelle 1.', bild: 'stuhl', tut: 'bittetNoch', q: V + 317 },
      { bild: 'stuhl', tut: 'raeumt', dauer: 1.5 },
      { w: ADAM, t: 'Dankeschön.', bild: 'tisch', tut: 'setztSich', q: V + 323 },
    ],
    chat: [
      { t: 'Der Stuhl gehört ihr. Du hast nur bezahlt 😼', q: V + 74 },
      { t: 'Stelle 1: die Katze. Stelle 2: auch eine Katze. Mini Adam: Stelle 7 😂', q: V + 317 },
    ],
  },
  mikro: {
    schritte: [
      { w: ADAM, t: 'Ja, das ist das Mikro.', bild: 'mikro', tut: 'schnuppert', ton: SCHNURRT, q: V + 271 },
      { w: ADAM, t: 'Guck mal, hier habt ihr noch den Chat, liebe Katzen.', bild: 'tisch', tut: 'zeigtChat', chat: true, q: V + 272 },
    ],
    chat: [
      { t: 'Hallo, liebe Katzen! 👋🐈', q: V + 272 },
      { t: 'Wir werden angestarrt. Keiner bewegt sich 👀🐈', q: V + 272 },
    ],
  },
  schulter: {
    schritte: [
      { w: WIRT, t: 'Umso mehr du sie ignorierst, umso eher kommt sie.', bild: 'vorn', tut: 'erklaert', q: V + 523 },
      { w: ADAM, t: 'Okay, du bist mir egal.', bild: 'egal', tut: 'egal', q: V + 525 },
      { w: WIRT, t: 'Ja, aber jetzt ist es so offensichtlich.', bild: 'vorn', tut: 'offensichtlich', chat: true, q: V + 527 },
      { w: WIRT, t: 'Schau, man kann auch eine Übergabe machen.', bild: 'vorn', tut: 'uebergabe', dauer: 2.8, ton: MIAU, q: V + 530 },
      { w: ADAM, t: 'Gibt es auch ein Übergabeprotokoll?', bild: 'gebueckt', tut: 'gebueckt', q: V + 535 },
      { w: ADAM, t: 'Ich muss so bleiben.', bild: 'gebueckt', tut: 'gebueckt', q: V + 542 },
      { w: WIRT, t: 'Alles easy.', bild: 'vorn', tut: 'beruhigt', q: V + 547 },
      { w: ADAM, t: 'Ey, ich kann wirklich?', bild: 'gebueckt', tut: 'fragtNach', q: V + 550 },
      { w: ADAM, t: 'Okay, sorry, Katz, ich bin ein Mensch.', bild: 'aufrecht', tut: 'richtetAuf', q: V + 554 },
      { w: ADAM, t: 'Wie cool.', zu: 'chat', bild: 'aufrecht', tut: 'strahlt', ton: SCHNURRT, q: V + 561 },
    ],
    chat: [
      { t: 'Unauffälligkeit: 0 von 10 😂', q: V + 527 },
      { t: 'Einmal unterschreiben für eine Katze, gebraucht, voll funktionsfähig 📋🐈', q: V + 535 },
      { t: 'Das ist jetzt ein Schal. Der schnurrt 🧣🐈', q: V + 561 },
    ],
  },
  werbegag: {
    schritte: [
      { w: WIRT, t: 'Die Leute sagen, es gibt hier keine Katzen.', bild: 'leer', tut: 'keineKatzen', q: V + 114 },
      { w: WIRT, t: 'Sag ich: Das ist so ein Werbegag.', bild: 'wirt', tut: 'werbegag', q: V + 114 },
      { w: WIRT, t: 'Da muss gar keine Katze da sein. Ich muss nur sagen, ich hab Katzen.', bild: 'wirt', tut: 'werbegag', chat: true, q: V + 118 },
      { bild: 'leer', tut: 'alleDa', dauer: 3.2, ton: MIAU },
    ],
    chat: [
      { t: 'Ein Katzencafé ohne Katzen. Also ein Café 😂', q: V + 114 },
      { t: 'Hinter der Theke bewegt sich was 👀', q: V + 118 },
    ],
  },
  schokolade: {
    schritte: [
      { w: WIRT, t: 'Mal eine heiße Schokolade mit Hafermilch.', bild: 'serviert', tut: 'serviert', q: V + 335 },
      { w: ADAM, t: 'Ich hab grad mal probiert, heimlich.', zu: 'chat', bild: 'schaum', tut: 'heimlich', chat: true, q: V + 332 },
      { w: ADAM, t: 'Ich liebe dieses Zeug.', zu: 'chat', bild: 'schaum', tut: 'liebt', q: V + 362 },
      { w: WIRT, t: 'Die kommen wegen den Katzen, aber kommen wieder wegen dem Essen.', bild: 'serviert', tut: 'essen', q: V + 251 },
    ],
    chat: [
      { t: 'Heimlich. Mit Milchschaum im Schnurrbart 🥛😂', q: V + 332 },
      { t: 'Die Katzen gucken alle auf den Kuchen. Sag nichts 🍰👀', q: V + 251 },
    ],
  },
  konditioniert: {
    schritte: [
      { w: WIRT, t: 'Katzen können dich besser konditionieren als du sie.', bild: 'serviert', tut: 'lehrt', q: V + 399 },
      { bild: 'spiegel', tut: 'spiegelt', dauer: 4.6, chat: true },
      { w: ADAM, t: 'Wenn man in München unterwegs ist, kann man hier gerne vorbeischauen.', zu: 'chat', bild: 'tisch', tut: 'empfiehlt', q: V + 506 },
      { w: ADAM, t: 'Ich bedanke mich.', zu: 'chat', bild: 'tisch', tut: 'winkt', ton: SCHNURRT, q: V + 510 },
    ],
    chat: [
      { t: 'Pfote hoch, Hand hoch. Wer trainiert hier wen? 😂🐾', q: V + 399 },
      { t: 'Braver Mini Adam! Der bekommt jetzt auch ein Leckerli 🐟', q: V + 399 },
    ],
  },
};

/** Wer bekommt etwas aus der Dose? */
const leckerli = {
  kopf: 'Das Katzencafé', wo: 'München', frage: 'Wer bekommt das Leckerli?', regel: 'Alle Katzen schauen zu.',
  tippe: 'Tippe an, wer es bekommt', nimmt: 'macht es', ergebnis: '{w}', nichts: 'Die Katze nimmt es sich selbst', sonst: 'sonst nimmt es sich eine Katze',
  dinge: [
    {
      was: 'Die Katze ganz oben',
      danach: [
        { w: ADAM, t: 'Ja, willst du haben? Dann komm runter.', bild: 'oben', tut: 'lockt', q: V + 292 },
        { bild: 'tischWeit', tut: 'kommtRunter', dauer: 2.2, ton: MIAU },
        { w: ADAM, t: 'Oh, guck mal, du hast auch Besuch bekommen.', bild: 'serviert', tut: 'besuch', chat: true, q: V + 295 },
      ],
      chat: [{ t: 'Zwei Meter Sprung für ein Leckerli. Respekt 🐈‍⬛🏅', q: V + 292 }, { t: 'Der Inhaber wird gerade eingekreist 😂', q: V + 295 }],
    },
    {
      was: 'Die Katze von der Theke',
      danach: [
        { bild: 'tischWeit', tut: 'frisst', dauer: 2.2 },
        { w: ADAM, t: 'Aua, du Ferkel.', bild: 'tisch', tut: 'aua', chat: true, q: V + 279 },
        { w: ADAM, t: 'Ja, komm, du kriegst als nächstes.', bild: 'tischWeit', tut: 'naechste', q: V + 284 },
      ],
      chat: [{ t: 'Ein Leckerli mit Finger. Das ist die große Portion 😂', q: V + 279 }, { t: 'Bitte hinten anstellen. Ohne zu drängeln 🐈🐈🐈', q: V + 284 }],
    },
    {
      was: 'Keine, jetzt ist Pause',
      danach: [
        { w: ADAM, t: 'Jetzt ist erst mal Pause. Tut mir leid.', bild: 'tisch', tut: 'pause', q: V + 298 },
        { w: ADAM, t: 'Du gierst zu viel, weißt du?', bild: 'tisch', tut: 'schimpft', q: V + 300 },
        { w: ADAM, t: 'Jegliche Kommunikation ist beendet mit dir.', bild: 'beleidigt', tut: 'beleidigt', dauer: 3, chat: true, q: V + 312 },
      ],
      chat: [{ t: 'Beide schmollen. Wer zuerst guckt, hat verloren 😤🐈', q: V + 312 }, { t: 'Die Katze hat zuerst aufgelegt 📵😂', q: V + 312 }],
    },
  ],
  ohne: {
    danach: [
      { bild: 'tischWeit', tut: 'klaut', dauer: 2.2, ton: MIAU },
      { w: ADAM, t: 'Man muss irgendwann auch mal wissen, wann Schluss ist.', bild: 'tisch', tut: 'schimpft', chat: true, q: V + 302 },
    ],
    chat: [{ t: 'Zu lange überlegt. Die Katze nicht 🐾😂', q: V + 302 }],
  },
};

/** Und wie geht es nach der Schokolade weiter? */
const spiel = {
  kopf: 'Das Katzencafé', wo: 'München', frage: 'Was macht Mini Adam jetzt?', regel: 'Der Inhaber hilft gern.',
  tippe: 'Tippe an, was er macht', nimmt: 'macht es', ergebnis: '{w}', nichts: 'Mini Adam bleibt sitzen', sonst: 'sonst bleibt er sitzen',
  dinge: [
    {
      was: 'Yoga mit der Katze',
      danach: [
        { w: WIRT, t: 'Katzen können Yoga.', bild: 'yoga', tut: 'yogaKatze', dauer: 2.6, q: V + 503 },
        { w: WIRT, t: 'Kannst du das auch machen?', bild: 'yoga', tut: 'yogaFrage', q: V + 505 },
        { bild: 'yoga', tut: 'yogaAdam', dauer: 3.8, chat: true, ton: ['katze', 2, 2.1] },
      ],
      chat: [{ t: 'Der herabschauende Plüschmann 🧘😂', q: V + 503 }, { t: 'Katze: 10 Punkte. Mini Adam: liegt 😂', q: V + 505 }],
    },
    {
      was: 'Eine Gurke danebenlegen',
      danach: [
        { bild: 'gurke', tut: 'gurkeKommt', dauer: 1.6 },
        { w: WIRT, t: 'Ich hab ihm mal so eine Gurke hingelegt.', bild: 'serviert', tut: 'gurkeLiegt', q: V + 493 },
        { w: WIRT, t: 'Und er hat gesagt, das ist ihm wurscht.', bild: 'serviert', tut: 'gurkeEgal', q: V + 494 },
        { bild: 'gurke', tut: 'gurkeSchlaeft', dauer: 2.2, ton: SCHNURRT, chat: true },
        { w: WIRT, t: 'Die schaut aus wie eine Schlange.', bild: 'serviert', tut: 'schlange', q: V + 497 },
      ],
      chat: [{ t: 'Ernst gemeinte Frage: Haben die Angst vor Gurken? Antwort: nein 🥒', q: V + 474 }, { t: 'Angst hat hier nur die Gurke 🥒😂', q: V + 494 }],
    },
    {
      was: 'Den seltsamsten Gast spielen',
      danach: [
        { w: WIRT, t: 'Da kam mal wirklich jemand rein mit dem Kinderwagen.', bild: 'wagen', tut: 'wagenRollt', dauer: 3, q: V + 428 },
        { w: WIRT, t: 'Und ich dachte: Oh mei, süß.', bild: 'wagen', tut: 'wagenSteht', q: V + 430 },
        { bild: 'wagen', tut: 'wagenAuf', dauer: 1.3, ton: MIAU },
        { w: WIRT, t: 'Eine Katze!', bild: 'wagen', tut: 'wagenKatze', chat: true, q: V + 438 },
        { w: WIRT, t: 'Hey, da ist die Tür, sorry.', bild: 'wagen', tut: 'wagenGeht', dauer: 2.6, q: V + 439 },
      ],
      chat: [{ t: 'Wer bringt denn seine eigene Katze ins Katzencafé mit? 😂🐈', q: V + 438 }, { t: 'Süßes Baby. Ganz der Papa. Moment, Schnurrhaare?! 👶🐈', q: V + 430 }],
    },
  ],
  ohne: {
    danach: [{ w: WIRT, t: 'Und bei uns chillen die halt rum.', bild: 'leer', tut: 'chillt', dauer: 3, ton: SCHNURRT, chat: true, q: V + 71 }],
    chat: [{ t: 'Alle liegen. Mini Adam hat sich angepasst 😌🐈', q: V + 71 }],
  },
};

/** Das Erlebnis (Felder: data-erlebnisse.js). */
export const KATZENCAFE_BESUCH = {
  name: 'Das Katzencafé', zeichen: '🐈',
  leute: { [WIRT]: 'Inhaber' },
  akte, wahlen: { leckerli, spiel },
  besuche: [
    ['ankunft', 'mikro', { wahl: 'leckerli' }, 'schulter'],
    ['werbegag', 'schokolade', { wahl: 'spiel' }, 'konditioniert'],
  ],
  studio: [
    'Rechts ist eine Parklücke frei. Dahinter bist du zu Gast bei sechs Katzen.', // QNVpx1TMaTo 1:12, 1:50
    'Parklücke frei! Im Katzencafé steht die Katze an Stelle 1. Mini Adam danach.', // QNVpx1TMaTo 5:17
  ],
};

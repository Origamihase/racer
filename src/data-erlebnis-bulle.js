// Der mechanische Bulle in Fort Worth: was Mini Adam dort an der Parklücke erlebt (Auswahl von Claude, #576).
//
// Am 08.03.2024 war Adam in den Stockyards, dem „Tor zum Wilden Westen“ (youtu.be/oCXGwkaOkxw). Von den Spenden der Zuschauer kaufte er
// sich einen Hut mit sehr viel Amerika, unterschrieb 80 Seiten Haftungsausschluss und flog vom Bullen. Danach schaute er nach, ob die
// anderen auch herunterfliegen. Die Sätze sind dort gefallen, die in eigenen Worten tragen frei: true (data-erlebnisse.js). Mit dem Cowboy, der ihn zu seinem Hut
// beriet, sprach er Englisch, das steht hier auf Deutsch. Was der Ritt gekostet hat, sagt das Video nicht, darum kostet er hier nichts, und
// den Hut haben die Zuschauer schon bezahlt.
// Die Felder stehen in data-erlebnisse.js, bild und tut in scenes/bulle.js. Prüfstand: tools/erlebnisse-test.mjs.

const [ADAM, COWBOY] = ['adam', 'cowboy'];
const V = 'oCXGwkaOkxw?t=';
const RITT = ['bulle', 0];
const PLUMPS = ['bulle', 1];
const PAPIER = ['bulle', 2];
const MUH = ['bulle', 3];

/** Er fliegt: Die Musik bricht ab, wenn er losfliegt, und er landet auf der Matte (scenes/bulle.js FLUG). */
const STURZ = { bild: 'ritt', tut: 'sturz', dauer: 2.5, ton: PLUMPS };

const akte = {
  ankunft: {
    schritte: [
      { w: ADAM, t: 'Da ist der mechanische Bulle! Mit dem kann man reiten.', zu: 'chat', bild: 'totale', tut: 'begruesst', q: V + 39 },
      { w: ADAM, t: 'Und ich mit meinem Amerika-Hut. Wie sieht das aus? Ein Touristendulli!', zu: 'chat', bild: 'adam', tut: 'hut', chat: true, q: V + 732 },
      { w: ADAM, t: 'Mal gucken, wie heftig der ist.', bild: 'mustert', tut: 'mustert', ton: MUH, q: V + 734 },
      { w: ADAM, t: 'Der ist ja fest wie eine Wand. Kein Kuscheltier, so in dem Sinne.', bild: 'mustert', tut: 'klopft', q: V + 744 },
    ],
    chat: [
      { t: 'Der Hut ist breiter als er selbst 🤠😂', q: V + 725 },
      { t: 'Plüschmann gegen Bulle. Einer von beiden hat Hörner 🐂', q: V + 734 },
    ],
  },
  papier: {
    schritte: [
      { w: ADAM, t: 'Okay, Partypeople, es geht los!', zu: 'chat', bild: 'papier', tut: 'stapel', ton: PAPIER, q: V + 764 },
      { w: ADAM, t: 'Ich muss nur noch 80 Seiten Haftungsausschluss unterschreiben.', zu: 'chat', bild: 'papier', tut: 'unterschreibt', chat: true, q: V + 765 },
      { w: ADAM, t: 'Und wie komme ich hier überhaupt hoch?', bild: 'steigt', tut: 'steigt', dauer: 2.6, q: V + 770 },
    ],
    chat: [
      { t: 'Seite 79: Der Bulle kann nichts dafür 📄🐂', q: V + 765 },
      { t: 'Seite 80: Der Hut auch nicht 📄🤠', q: V + 765 },
    ],
  },
  landung: {
    schritte: [
      { w: ADAM, t: 'Thank you so much, Texas!', bild: 'liegt', tut: 'dankt', q: V + 812 },
      { w: ADAM, t: 'Au! Ihr müsst euch mal meine Hand ansehen.', zu: 'chat', bild: 'hand', tut: 'hand', q: V + 818 },
      { w: ADAM, t: 'Alter, das Reiten ist gar nicht so einfach.', zu: 'chat', bild: 'hand', tut: 'erklaert', chat: true, q: V + 828 },
      { w: ADAM, t: 'Eigentlich kann ich ja reiten, wisst ihr?', zu: 'chat', bild: 'hand', tut: 'stolz', q: V + 834 },
      { w: ADAM, t: 'Aber das war so ein richtig breites Gefährt.', zu: 'chat', bild: 'hand', tut: 'breit', ton: MUH, q: V + 842 },
    ],
    chat: [
      { t: 'Der Bulle trägt jetzt seinen Hut. Steht ihm 🐂🤠', q: V + 812 },
      { t: '1:0 für das breite Gefährt 🐂🏆', q: V + 842 },
    ],
  },
  hutgeld: {
    schritte: [
      { w: ADAM, t: 'Da bin ich wieder! Und ihr habt ja Dutzende Donations geschickt.', zu: 'chat', bild: 'totale', tut: 'ohneHut', q: V + 371 },
      { w: ADAM, t: 'Ach, die sind gar nicht für die Hotelkosten? Die sind für einen neuen Hut?', zu: 'chat', bild: 'adam', tut: 'staunt', chat: true, q: V + 376 },
      { w: ADAM, t: 'Ach, na klar. Dann hole ich mir einen neuen Hut!', zu: 'chat', bild: 'adam', tut: 'einsicht', q: V + 382 },
    ],
    chat: [
      { t: 'Das Geld ist für den Hut! Schlafen kannst du im Auto 🤠', q: V + 376 },
      { t: 'Den alten hat der Bulle noch auf. Frag ihn lieber nicht 🐂', q: V + 382 },
    ],
  },
  rache: {
    schritte: [
      { w: ADAM, t: 'Guck mal, die anderen fliegen auch nach 10 Sekunden runter!', zu: 'chat', bild: 'zuschauer', tut: 'zuschaut', dauer: 4.4, chat: true, ton: RITT, q: V + 847 },
      { bild: 'zuschauer', tut: 'zufrieden', dauer: 1.8, ton: ['stopMusik'] },
    ],
    chat: [
      { t: 'Und der macht das beruflich! 😂', q: V + 847 },
      { t: 'Gleichstand. Der Bulle hat gegen beide gewonnen 🐂🏆', q: V + 850 },
    ],
  },
  salat: {
    schritte: [
      { w: ADAM, t: 'Jetzt habe ich Hunger. Ich frage mal, ob sie hier auch Salat haben.', zu: 'chat', bild: 'vorn', tut: 'salat', q: V + 301 },
      { w: ADAM, t: 'Nein, Spaß, um Gottes willen!', zu: 'chat', bild: 'vorn', tut: 'spass', chat: true, q: V + 305 },
      { w: ADAM, t: 'Was denkt ihr eigentlich? Salat, in Texas?', zu: 'chat', bild: 'vorn', tut: 'fragtEuch', q: V + 306 },
      { w: ADAM, t: 'Dass ich diesen Hut aufhabe, vergesse ich immer nach 2 Sekunden.', zu: 'chat', bild: 'vorn', tut: 'vergisst', q: V + 702 },
      { bild: 'vorn', tut: 'erschrickt', dauer: 2.2, ton: MUH },
    ],
    chat: [
      { t: 'Einmal Salat, bitte. Für den Bullen 🥗🐂', q: V + 301 },
      { t: 'Der Cowboy hat kurz aufgehört zu kauen 😶🤠', q: V + 306 },
    ],
  },
};

/** Wie reitet er? Herunter fliegt er immer (die Überschrift des Videos: „ICH VERSAGE beim BULLENREITEN!“). */
const griff = {
  kopf: 'Das Bullenreiten', wo: 'Fort Worth', frage: 'Wie hält sich Mini Adam fest?', regel: 'Der Cowboy hat die Hand am Hebel.',
  tippe: 'Tippe an, wie er reitet', nimmt: 'macht es', ergebnis: '{w}', nichts: 'Der Bulle wartet nicht', sonst: 'sonst fängt der Bulle einfach an',
  dinge: [
    {
      was: 'Mit beiden Händen am Griff',
      danach: [
        { w: ADAM, t: 'Hier ist ja keine richtige Leine, wo man sich festhalten kann!', bild: 'rittNah', tut: 'sucht', ton: RITT, q: V + 775 },
        { w: ADAM, t: 'Oh Gott, oh Gott, oh Gott!', bild: 'ritt', tut: 'klammert', q: V + 787 },
        { w: ADAM, t: 'Alter, ist das schwer!', bild: 'rittNah', tut: 'huepft', chat: true, q: V + 793 },
        STURZ,
      ],
      chat: [{ t: 'Anschnallen kann man sich da nicht? 😳', q: V + 775 }, { t: 'Zwischen ihm und dem Bullen ist Platz für noch jemanden 😂', q: V + 793 }],
    },
    {
      was: 'Freihändig, wie ein Cowboy',
      danach: [
        { w: ADAM, t: 'Ich will doch reiten!', bild: 'rittNah', tut: 'freihaendig', ton: RITT, q: V + 795 },
        { w: ADAM, t: 'Aber doch nicht so!', bild: 'ritt', tut: 'verkehrt', chat: true, q: V + 797 },
        { w: ADAM, t: 'Junge, ist das schwer!', bild: 'ritt', tut: 'verkehrt', q: V + 799 },
        STURZ,
      ],
      chat: [{ t: 'Falsch herum! Der Griff ist vorne! 🐂😂', q: V + 797 }, { t: 'So sieht er wenigstens, wo er herkommt 🤠', q: V + 797 }],
    },
    {
      was: 'Erst mal ganz langsam',
      danach: [
        { w: ADAM, t: 'Noch nicht, noch nicht!', bild: 'rittNah', tut: 'langsam', dauer: 2.4, ton: RITT, q: V + 773 },
        { w: ADAM, t: 'Moment, Moment!', bild: 'ritt', tut: 'haengt', q: V + 794 },
        { w: ADAM, t: 'Nein, nein, nein, nein, nein!', bild: 'ritt', tut: 'haengt', chat: true, q: V + 804 },
        STURZ,
      ],
      chat: [{ t: 'Man kann ihn auch von der Seite reiten. Steht auf Seite 43 📄😂', q: V + 804 }, { t: 'Der war doch eben noch ganz lieb 🥺🐂', q: V + 773 }],
    },
  ],
  ohne: {
    danach: [{ w: ADAM, t: 'Alter, noch nicht! Ich bin noch gar nicht so weit!', bild: 'ritt', tut: 'ueberrascht', chat: true, ton: RITT, q: V + 772 }, STURZ],
    chat: [{ t: 'Mini Adam war noch am Überlegen. Der Bulle nicht 🐂💨', q: V + 772 }],
  },
};

/** Der neue Hut. Den alten trägt der Bulle. */
const hut = {
  kopf: 'Das Bullenreiten', wo: 'Fort Worth', frage: 'Welchen Hut nimmt er?', regel: 'Die Zuschauer haben ihn schon bezahlt.',
  tippe: 'Tippe an, welcher es wird', nimmt: 'setzt ihn auf', ergebnis: '{w}', nichts: 'Der Bulle hilft ihm', sonst: 'sonst hilft ihm der Bulle',
  dinge: [
    {
      was: 'Den mit ganz viel Amerika',
      danach: [
        { w: ADAM, t: 'Ist das too much America?', zu: 'chat', bild: 'huete', tut: 'setztAuf', dauer: 2, chat: true, q: V + 407 },
        { w: COWBOY, t: 'Das ist eine persönliche Entscheidung.', bild: 'beraten', tut: 'beraet', q: V + 1025 },
      ],
      chat: [{ t: 'Nein! Genau genug America! 🤠', q: V + 407 }, { t: 'Jetzt haben er und der Bulle den gleichen Hut 😂', q: V + 407 }],
    },
    {
      was: 'Den neutralen',
      danach: [
        { w: ADAM, t: 'Ich nehme den hier. Der ist ein bisschen neutraler.', zu: 'chat', bild: 'huete', tut: 'setztAuf', dauer: 2, q: V + 398 },
        { w: COWBOY, t: 'Gut so. Privat trage ich auch einen ganz anderen Hut.', bild: 'beraten', tut: 'beraet', chat: true, q: V + 1027 },
      ],
      chat: [{ t: 'Der Cowboy ist gar kein Cowboy?! 😱🤠', q: V + 1027 }, { t: 'Zu Hause trägt er bestimmt eine Cap 🧢', q: V + 1027 }],
    },
    {
      was: 'Einen aus Luftballons',
      danach: [
        { w: ADAM, t: 'Hier lassen sich alle was aus Luftballons modellieren. Dann ich auch!', zu: 'chat', bild: 'huete', tut: 'setztAuf', dauer: 2, q: V + 857 },
        { w: COWBOY, t: 'Der steht dir gut, weißt du?', bild: 'beraten', tut: 'beraet', chat: true, q: V + 1034 },
      ],
      chat: [{ t: 'Cowboyhut aus Luftballons. Jetzt fürchtet sich der Bulle 😂🎈', q: V + 857 }, { t: 'Nicht in die Nähe der Hörner gehen! 🎈🐂', q: V + 857 }],
    },
  ],
  ohne: {
    danach: [
      { w: ADAM, t: 'Ich bin ein bisschen unschlüssig.', zu: 'chat', bild: 'huete', tut: 'unschluessig', q: V + 396 },
      { bild: 'wurf', tut: 'wirftHut', dauer: 2.4, ton: MUH, chat: true },
    ],
    chat: [{ t: 'Der Bulle hat entschieden. Er wollte ihn eh loswerden 🐂🤠', q: V + 396 }],
  },
};

/** Das Erlebnis (Felder: data-erlebnisse.js). */
export const BULLE_BESUCH = {
  name: 'Das Bullenreiten', zeichen: '🐂',
  leute: { [COWBOY]: 'Cowboy' },
  akte, wahlen: { griff, hut },
  besuche: [
    ['ankunft', 'papier', { wahl: 'griff' }, 'landung'],
    ['hutgeld', { wahl: 'hut' }, 'rache', 'salat'],
  ],
  studio: [
    'Rechts ist eine Parklücke frei. Dahinter wartet ein Bulle, auf dem man reiten kann.', // oCXGwkaOkxw 0:39
    'Parklücke frei! Dahinter steht ein Bulle. Hut auf, Mini Adam!', // oCXGwkaOkxw 0:47, 12:05
  ],
};

// Kasse 2 in Königsbrunn: was Mini Adam dort an der Parklücke erlebt (Auswahl von Claude, #576).
//
// Am 03.11.2024 (youtu.be/Y9PHiBktB7o, „Der langsamste Kassierer der Welt“) saß Adam in Königsbrunn nach Ladenschluss zum ersten Mal an einer
// Supermarktkasse, am 23.02.2026 (youtu.be/1id6oxNrd5k) kassierte er dort echte Kunden ab. Jeder Satz ist in einem der beiden Videos
// gefallen, gekürzt ist mancher, erfunden keiner. Aus den vielen Kunden ist hier einer geworden. Die Leute aus dem Markt haben keine
// Namen, und der Markt auch nicht. Mini Adam sitzt also zum Arbeiten da: Es kostet nichts.
// Die Felder stehen in data-erlebnisse.js, bild und tut in scenes/kasse.js. Prüfstand: tools/erlebnisse-test.mjs.

const [ADAM, KUNDE] = ['adam', 'kunde'];
const V24 = 'Y9PHiBktB7o?t=';
const V26 = '1id6oxNrd5k?t=';
const PIEP = ['scanner'];
const BAND = ['laufband'];
const GONG = ['gong'];

const akte = {
  dienst: {
    schritte: [
      { w: ADAM, t: 'Okay, ich bin bereit für den Dienst.', zu: 'chat', bild: 'totale', tut: 'bereit', q: V24 + 206 },
      { w: ADAM, t: 'Wir haben gar keine Kasse 2, oder?', zu: 'chat', bild: 'adam', tut: 'sucht', chat: true, q: V24 + 207 },
      { w: ADAM, t: 'Sag mir das, ich bin neu hier.', bild: 'adam', tut: 'fragt', q: V24 + 213 },
    ],
    chat: [
      { t: 'Doch! Das Schild „Kasse 2“ hängt genau über dir 😂', q: V24 + 207 },
      { t: 'Der langsamste Kassierer der Welt hat Dienst 🐌🛒', q: V24 + 0 },
    ],
  },
  band: {
    schritte: [
      { w: ADAM, t: 'Also was erwarten Sie? Dass ich jetzt hier die Waren auf das Laufband lege?', bild: 'adam', tut: 'fragt', q: V24 + 247 },
      { bild: 'kunde', tut: 'legt', dauer: 2.2 },
      { bild: 'band', tut: 'band', dauer: 1.8, ton: BAND },
      { w: ADAM, t: 'Oha, das ist alles vollautomatisch.', zu: 'chat', bild: 'band', tut: 'stopp', chat: true, q: V24 + 279 },
      { w: ADAM, t: 'Das könnte ich jetzt auch den ganzen Tag machen.', zu: 'chat', bild: 'band', tut: 'stopp', ton: BAND, q: V24 + 286 },
    ],
    chat: [
      { t: 'Vor, stopp, vor, stopp. Er spielt mit dem Laufband 😂', q: V24 + 280 },
      { t: 'Kasse 1 hätte schon Feierabend 🐌', q: V24 + 0 },
    ],
  },
  gurke: {
    schritte: [
      { w: ADAM, t: 'Ist das so eine Atombirne?', bild: 'hand', tut: 'pomelo', q: V24 + 495 },
      { w: KUNDE, t: 'Eine Pomelo?', bild: 'kunde', tut: 'antwortet', q: V24 + 498 },
      { bild: 'scanner', tut: 'scannt', dauer: 1.5, ton: PIEP },
      { w: ADAM, t: 'Ah, Sie meinen, die Gurke ist der Warentrenner?', bild: 'hand', tut: 'gurke', q: V24 + 626 },
      { w: KUNDE, t: 'Ja, genau.', bild: 'kunde', tut: 'antwortet', q: V24 + 628 },
      { w: ADAM, t: 'So, den Warentrenner packe ich dann hier zu den anderen Warentrennern.', bild: 'trenner', tut: 'einsortiert', chat: true, q: V24 + 632 },
    ],
    chat: [
      { t: 'Ein Trenner trennt den Einkauf vom nächsten. Seiner ist aus Gurke 🥒😂', q: V24 + 626 },
      { t: 'Und welche Ware hat die Gurke jetzt getrennt? 👀', q: V24 + 6 },
    ],
  },
  makrele: {
    schritte: [
      { bild: 'scanner', tut: 'makrele', dauer: 1.3, ton: PIEP },
      { w: ADAM, t: 'Makrelenfilet?', bild: 'hand', tut: 'dose', chat: true, q: V24 + 433 },
    ],
    chat: [{ t: 'Das Makrelenfilet war ein Versehen, sagt der Kunde. Und jetzt? 🐟', q: V24 + 444 }],
  },
  jackpot: {
    schritte: [
      { w: ADAM, t: 'Oh, Jackpot! Sie haben gewonnen.', bild: 'adam', tut: 'jubelt', ton: ['kasse'], q: V24 + 684 },
      { w: ADAM, t: 'Sie kriegen endlich Ihr Essen, für das Sie komplett bezahlen.', bild: 'beide', tut: 'fertig', chat: true, q: V24 + 685 },
      { w: ADAM, t: 'Sie kriegen 19 Treuepunkte.', bild: 'hand', tut: 'treue', q: V24 + 689 },
      { w: ADAM, t: 'Mensch, warum habe ich hier heute angefangen?', zu: 'chat', bild: 'adam', tut: 'seufzt', q: V24 + 719 },
    ],
    chat: [
      { t: '„Für das Sie komplett bezahlen“, der beste Gewinn aller Zeiten 😂', q: V24 + 685 },
      { t: '19 Treuepunkte für so viel Geduld! 🐌', q: V24 + 689 },
    ],
  },
  rekord: {
    schritte: [
      { w: ADAM, t: 'Ich versuche, einen kleinen Scan-Rekord aufzustellen.', zu: 'chat', bild: 'totale', tut: 'rekord', q: V24 + 93 },
      { bild: 'scanner', tut: 'rast', dauer: 2.4, ton: ['scanner', 6] },
      { w: ADAM, t: 'Der piept immer doppelt.', bild: 'adam', tut: 'staunt', ton: ['scanner', 2], chat: true, q: V26 + 359 },
      { w: ADAM, t: 'Wir haben Stau.', zu: 'chat', bild: 'stau', tut: 'stau', q: V26 + 550 },
    ],
    chat: [
      { t: 'Einmal für die Flasche, einmal für das Pfand. Deshalb piept es doppelt 🍾', q: V26 + 362 },
      { t: 'Rekord! So langsam war noch keiner 🐌😂', q: V24 + 0 },
    ],
  },
  wein: {
    schritte: [
      { w: ADAM, t: 'Oh, ist Kunde über 16?', bild: 'hand', tut: 'wein', q: V24 + 468 },
      { w: KUNDE, t: 'Ich trinke ganz gerne Wein, und ich darf das.', bild: 'kunde', tut: 'antwortet', q: V24 + 475 },
      { w: ADAM, t: 'Wann ist dein Geburtsdatum?', bild: 'adam', tut: 'wein', q: V24 + 477 },
      { bild: 'kunde', tut: 'ueberlegt', dauer: 2 },
      { w: ADAM, t: 'Oh, der hat aber überlegt.', zu: 'chat', bild: 'adam', tut: 'wein', chat: true, q: V24 + 482 },
      { w: ADAM, t: 'Die Mehrheit sagt, du bist nicht über 16.', bild: 'adam', tut: 'wein', q: V24 + 487 },
      { w: ADAM, t: 'Das müssen wir zur Seite legen.', bild: 'weg', tut: 'weg', q: V24 + 490 },
    ],
    chat: [
      { t: 'Unter 16! Ganz klar 😂', q: V24 + 482 },
      { t: 'Ich sage höchstens 15 👀', q: V24 + 487 },
    ],
  },
  rueckgeld: {
    schritte: [
      { w: ADAM, t: 'Bevorzugen Sie im Rückgeld lieber große oder kleine Münzen?', bild: 'beide', tut: 'lade', ton: ['kasse'], q: V26 + 760 },
      { w: KUNDE, t: 'Lieber klein.', bild: 'kunde', tut: 'antwortet', q: V26 + 763 },
      { w: ADAM, t: 'Dann gebe ich Ihnen das alles auf 1-Cent-Basis raus.', bild: 'muenzen', tut: 'schuettet', ton: ['muenzen'], chat: true, q: V26 + 764 },
      { bild: 'muenzen', tut: 'schuettet', dauer: 1.2 },
    ],
    chat: [
      { t: 'Er wollte es klein. Jetzt hat er es klein 😂🪙', q: V26 + 764 },
      { t: 'Bis er das gezählt hat, ist hier Ladenschluss 🐌', q: V26 + 890 },
    ],
  },
  herz: {
    schritte: [
      { w: ADAM, t: 'Also ich habe festgestellt, dass ich noch ein paar Sachen lernen muss.', zu: 'chat', bild: 'adam', tut: 'seufzt', q: V26 + 1073 },
      { w: ADAM, t: 'Was ich weiß, ist, dass mein Herz hier definitiv an Kasse 2 hängt.', zu: 'chat', bild: 'schild', tut: 'herz', chat: true, q: V26 + 1077 },
    ],
    chat: [
      { t: 'Kasse 2 für immer ❤️🛒', q: V26 + 1077 },
      { t: 'Ich stelle mich nur noch bei dir an! 🐌❤️', q: V26 + 1077 },
    ],
  },
};

/** Das Makrelenfilet war ein Versehen. Was macht Kasse 2? */
const scan = {
  kopf: 'Kasse 2', wo: 'Königsbrunn', frage: 'Was macht der Kassierer?', regel: 'Den Fisch will der Kunde nicht mehr.',
  tippe: 'Tippe an, was er macht', nimmt: 'macht es', ergebnis: '{w}', nichts: 'Der Fisch bleibt auf dem Kassenbon', sonst: 'sonst bleibt der Fisch auf dem Kassenbon',
  dinge: [
    {
      was: 'Den Fisch stornieren',
      danach: [
        { w: ADAM, t: 'Oh, Storno, nein!', bild: 'adam', tut: 'storno', ton: ['scanner', 3], q: V24 + 441 },
        { w: ADAM, t: 'Das tut mir leid, das wird sich jetzt um ungefähr 15 Minuten verzögern.', bild: 'bon', tut: 'bon', ton: ['bondrucker'], chat: true, q: V24 + 452 },
        { bild: 'bon', tut: 'bon', dauer: 1.4 },
      ],
      chat: [{ t: '15 Minuten für eine Dose Fisch 😂🐟', q: V24 + 452 }, { t: 'Der Kassenbon wird immer länger! 🧾', q: V24 + 595 }],
    },
    {
      was: 'Die Kiste im Kopf rechnen',
      danach: [
        { w: ADAM, t: 'Wir rechnen einfach zum Quadrat.', zu: 'chat', bild: 'kiste', tut: 'rechnet', q: V24 + 529 },
        { w: ADAM, t: '4 mal 2, 4, 6. 4 mal 6, 12, 24.', bild: 'kiste', tut: 'rechnet', chat: true, q: V24 + 531 },
        { w: KUNDE, t: 'Machen Sie das immer so?', bild: 'kunde', tut: 'antwortet', q: V24 + 548 },
        { w: ADAM, t: 'Ich habe meine eigenen Methoden.', bild: 'adam', tut: 'stolz', q: V24 + 549 },
      ],
      chat: [{ t: '24 Flaschen sind es wirklich. Fragt nicht, wie er darauf kam 😂', q: V24 + 556 }, { t: 'Mathe an Kasse 2: 4 mal 2 ist 4 ist 6 🤓', q: V24 + 531 }],
    },
    {
      was: 'Erst mal Pause machen',
      danach: [
        { w: ADAM, t: 'Da gehe ich jetzt erst mal in Pause.', bild: 'adam', tut: 'stolz', q: V24 + 253 },
        { w: ADAM, t: 'Wenn Sie fertig sind, melden Sie sich. Machen Sie einen Ausruf.', bild: 'adam', tut: 'fragt', chat: true, q: V24 + 255 },
        { bild: 'leer', tut: 'pause', dauer: 3 },
      ],
      chat: [{ t: 'Eine Minute gearbeitet, erste Pause 😂☕', q: V24 + 253 }, { t: 'Kasse 2 bitte! Hallo? Kasse 2? 📢', q: V24 + 257 }],
    },
  ],
  ohne: {
    danach: [
      { w: ADAM, t: 'Also ich habe die Preise nicht gemacht, wissen Sie?', bild: 'beide', tut: 'fragt', chat: true, q: V24 + 522 },
    ],
    chat: [{ t: 'Den Fisch bezahlt er jetzt einfach mit 😂🐟', q: V24 + 522 }],
  },
};

/** Er hat das Mikrofon für die Durchsagen entdeckt. Alle vier hat er dort wirklich gemacht. */
const durchsage = {
  kopf: 'Kasse 2', wo: 'Mikrofon', frage: 'Was sagt er durch?', regel: 'Der ganze Supermarkt hört mit.',
  tippe: 'Tippe an, was er durchsagt', nimmt: 'sagt das', ergebnis: '{w}', nichts: 'Kasse 2 macht zu', sonst: 'sonst macht Kasse 2 zu',
  dinge: [
    {
      was: 'Den Ladenschluss',
      danach: [
        { w: ADAM, t: 'Verehrte Kunden, dieser Supermarkt schließt in 6 Minuten, 5 Minuten, 4 Minuten.', bild: 'mikro', tut: 'sagt', ton: GONG, q: V26 + 1042 },
        { w: ADAM, t: 'Das Team bedankt sich für Ihre Treue und empfiehlt Kasse 2.', bild: 'mikro', tut: 'sagt', chat: true, q: V26 + 1063 },
      ],
      chat: [{ t: '6, 5, 4! An Kasse 2 vergeht die Zeit wie im Flug 😂', q: V26 + 1042 }, { t: 'Werbung für die eigene Kasse, stark 😂', q: V26 + 1068 }],
    },
    {
      was: 'Eine Begrüßung',
      danach: [
        { w: ADAM, t: 'Meine Damen und Herren, willkommen im IC.', bild: 'mikro', tut: 'sagt', ton: GONG, q: V26 + 1023 },
        { w: ADAM, t: 'Das war falsch. Das war falsch.', bild: 'mikro', tut: 'ertappt', chat: true, q: V26 + 1025 },
        { w: ADAM, t: 'Ich habe das von früher noch.', zu: 'chat', bild: 'adam', tut: 'seufzt', q: V26 + 1028 },
      ],
      chat: [{ t: 'Nächster Halt: Tiefkühlregal 🚄😂', q: V26 + 1023 }, { t: 'Einmal Zugansage, immer Zugansage 😂', q: V26 + 1028 }],
    },
    {
      was: 'Hilfe an Kasse 2',
      danach: [
        { w: ADAM, t: 'Bitte einmal Kasse 2! Wo bleibst du denn?', bild: 'mikro', tut: 'sagt', ton: GONG, q: V26 + 315 },
        { w: ADAM, t: 'Aber es ist lieb, oder? Klang das lieb?', bild: 'mikro', tut: 'ertappt', chat: true, q: V26 + 320 },
        { w: KUNDE, t: 'Naja, ungewohnt.', bild: 'kunde', tut: 'antwortet', q: V26 + 323 },
      ],
      chat: [{ t: 'Bei der Durchsage wäre ich auch nicht gekommen 😂', q: V26 + 315 }, { t: 'Es kommt keiner. Kasse 2 bleibt allein 🥲', q: V26 + 316 }],
    },
  ],
  ohne: {
    danach: [
      { w: ADAM, t: 'Liebe Kundschaft, auch Kasse 2 hat nun geschlossen.', bild: 'mikro', tut: 'sagt', ton: GONG, q: V26 + 1129 },
      { w: ADAM, t: 'Bedanken Sie sich nicht bei uns, bedanken Sie sich bei Bayern.', bild: 'mikro', tut: 'sagt', chat: true, q: V26 + 1133 },
    ],
    chat: [{ t: 'In Bayern ist um 20 Uhr Schluss. Auch für Kasse 2 😂', q: V26 + 1138 }],
  },
};

/** Das Erlebnis (Felder: data-erlebnisse.js). */
export const KASSE_BESUCH = {
  name: 'Kasse 2', zeichen: '🛒',
  leute: { [KUNDE]: 'Kunde' },
  akte, wahlen: { scan, durchsage },
  besuche: [
    ['dienst', 'band', 'gurke', 'makrele', { wahl: 'scan' }, 'jackpot'],
    ['rekord', 'wein', 'rueckgeld', { wahl: 'durchsage' }, 'herz'],
  ],
  studio: [
    'Rechts ist eine Parklücke frei. Dort sucht ein Supermarkt jemanden für Kasse 2.', // Y9PHiBktB7o 3:27
    'Parklücke frei! Daneben wartet der langsamste Kassierer der Welt auf Kundschaft.', // Y9PHiBktB7o, der Titel
  ],
};

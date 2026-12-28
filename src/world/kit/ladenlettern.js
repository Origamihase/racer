// Die Läden, deren Name aus Buchstaben auf der Tafel steht statt im Schilder-Atlas (platzladen.js, leuchtschrift.js): je Sprache
// des Lands (aufschriften/sprachen.js, #589) der Text und seine Höhe in Metern. Fehlt eine Sprache, steht er auf Englisch da.
// Scambetrug: Adams Wort, bei dem Betrug auf Englisch und Deutsch hintereinander steht. „SCAM“ bleibt darum überall stehen,
// das zweite Wort wechselt.
export const LETTERN = {
  andenken: {
    de: ['ANDENKEN', 0.27],
    en: ['SOUVENIRS', 0.27],
    es: ['RECUERDOS', 0.27],
  },
  scambetrug: {
    de: ['SCAMBETRUGSTÜTEN', 0.18],
    en: ['SCAM FRAUD BAGS', 0.19],
    fr: ['SACS SCAM ARNAQUE', 0.17],
    es: ['BOLSAS SCAM ESTAFA', 0.165],
    no: ['SCAMSVINDELPOSER', 0.18],
  },
};
/** In welcher Sprache ein solcher Laden in einem Land mit der Sprache lang beschriftet ist; andere Läden: 'de' (der Atlas). */
export const letternIn = (laden, lang) => (!LETTERN[laden] ? 'de' : LETTERN[laden][lang] ? lang : 'en');

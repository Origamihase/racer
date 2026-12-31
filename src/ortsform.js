// Ortsnamen im Satz: Auf einer Insel ist man „auf Sylt“, und ein Name mit Artikel behält ihn: „in der Vatikanstadt“,
// „Grüße in die SkylineTV-LIVE-Stadt“. Alle übrigen Orte der Karte stehen ohne Artikel hinter „in“, „aus“, „nach“ und
// „an“. (Code-Audit 11 R61-I2, 22.12.2026: Jeder Satz mit Platzhalter setzte den Namen nackt ein – „BrunnenTV live aus
// SkylineTV-LIVE-Stadt!“, „Wir sind erfolgreich in Sylt angekommen!“.)
const INSEL = { in: 'auf', aus: 'von' };
const MIT_DIE = { in: 'in der', aus: 'aus der', nach: 'in die', an: 'an die' };
const VORWORT = new Map([
  ['Sylt', INSEL],
  ['Helgoland', INSEL],
  ['Vatikanstadt', MIT_DIE],
  ['SkylineTV-LIVE-Stadt', MIT_DIE],
  // (die Küste, nach der die Gemeinde heißt)
  ['Wurster Nordseeküste', { in: 'an der', aus: 'von der', nach: 'an die', an: 'an die' }],
]);

/** Ist der Ort name eine Insel? Wer dort auf der Straße ist, ist schon da. */
export const istInsel = (name) => VORWORT.get(name) === INSEL;

/** Das Vorwort wort („in“, „aus“, „nach“, „an“, auch groß) und der Ort name, wie man beides sagt: „auf Sylt“. */
export function vorOrt(wort, name) {
  const w = VORWORT.get(name)?.[wort.toLowerCase()];
  if (!w) return `${wort} ${name}`;
  return (wort[0] === wort[0].toLowerCase() ? w : w[0].toUpperCase() + w.slice(1)) + ' ' + name;
}

/** Setzt für jedes {k} in text wert(k) ein, ein Vorwort davor passt sich dem Ort an (vorOrt). */
export function setzeEin(text, wert) {
  return text.replace(/(?:\b(in|aus|nach|an|In|Aus|Nach|An) )?\{(\w+)\}/g, (_, wort, k) => {
    const w = wert(k);
    return wort ? vorOrt(wort, String(w)) : w;
  });
}

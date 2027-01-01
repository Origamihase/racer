// Gibt der Browser zurück, was auf einer Leinwand steht? (Ohne Abhängigkeiten, wie schrift.js.)
//
// Firefox mit „privacy.resistFingerprinting“, der Mullvad-Browser und der Tor-Browser geben stattdessen Rauschen zurück,
// damit eine Seite den Rechner nicht an feinen Unterschieden beim Malen wiedererkennt. Wer so ein Bild ändert und
// zurückschreibt, malt buntes Rauschen: die Wiese unter der Leitplanke auf jeder Autobahn, im Linksverkehr die Schrift auf
// Schildern, das Foto im Album. (Audit 11, A204, 1.1.2027.) In privaten Fenstern weichen nur einzelne Punkte um eine
// Stufe ab, das sieht niemand.

/** null: Noch hat niemand nachgesehen. (Ein Prüfstand, der nur so tut, als male er, sagt es hier selbst.) */
export const LEINWAND = { lesbar: null };

/** Eine bekannte Farbe malen und zurücklesen. */
function nachsehen() {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 4;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#336699';
    ctx.fillRect(0, 0, 4, 4);
    const farbe = [0x33, 0x66, 0x99, 0xff];
    return ctx.getImageData(0, 0, 4, 4).data.every((v, i) => Math.abs(v - farbe[i % 4]) < 5);
  } catch (e) {
    return false; // (ohne Leinwand liest auch niemand)
  }
}

export const leinwandLesbar = () => (LEINWAND.lesbar ??= nachsehen());

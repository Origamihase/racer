// Neuere Emojis auf älteren Geräten (Code-Audit 11, Runde 63, Befund A5, 22.12.2026). Chrome und Edge zeichnen Emojis mit
// der Schrift des Systems, und die von Windows 10 ist beim Stand von 2019 stehen geblieben (Emoji 12.0); auch ältere
// Handys und Macs bekommen keine neuen Zeichen mehr. Gut 150 Zeilen in Chat, Hinweisen und Menüs endeten dort mit einem
// leeren Kästchen, und die Sportreifen im Shop hatten eins als Bild.
// Was dem Gerät fehlt, zeigt das Spiel dort mit einem alten Zeichen, das dasselbe meint. Auf jedem anderen Gerät bleibt
// alles, wie es ist.

/**
 * Emoji → Ersatz, den jedes Gerät kennt (höchstens Emoji 11). Jedes neuere Emoji in den Texten braucht hier einen
 * Eintrag; tools/emoji-test.mjs nennt die, die fehlen.
 */
export const ERSATZ = {
  // 2020 (Emoji 13)
  '🥲': '🥺', '🛼': '👟', '🦭': '🌊', '🧋': '🥤', '🪃': '🔄', '🪄': '✨', '🪆': '🎎', '🪙': '💰', '🪚': '🔨', '🪛': '🔧', '🪞': '👀', '🪟': '🏠',
  '🪣': '💧', '🪥': '😁', '🪧': '📍', '🪨': '🗿', '🪱': '🐛', '🪵': '🌲', '🪶': '🐦', '🫀': '💓', '🫂': '🤗',
  // 2021 (Emoji 14)
  '🛝': '🎢', '🛞': '🏎️', '🥹': '🥺', '🪩': '✨', '🪪': '🎫', '🫡': '👍', '🫣': '🙈', '🫧': '💦',
  // 2022 (Emoji 15)
  '🪽': '🕊️', '🪿': '🦆', '🫎': '🦌', '🫛': '🌱',
};

const FELD = 24; // Bildpunkte je Zeichen in der Probe

/**
 * Welche der Zeichen malt das Gerät nicht? Eine Probe in reinem Blau: Ein Emoji bringt seine eigenen Farben mit, das
 * Kästchen für ein unbekanntes Zeichen nimmt die Schriftfarbe. Kommt schon 😀 ohne eigene Farben heraus, hat das Gerät
 * gar keine bunten Emojis, und die Probe sagt nichts: Dann fehlt nichts.
 */
export function fehlendeEmojis(zeichen, leinwand = document.createElement('canvas')) {
  const alle = ['😀', ...zeichen];
  leinwand.width = FELD * alle.length;
  leinwand.height = FELD;
  const ctx = leinwand.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.font = '16px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#00f';
  alle.forEach((z, i) => ctx.fillText(z, i * FELD, FELD / 2));
  const { data } = ctx.getImageData(0, 0, leinwand.width, FELD);
  const bunt = alle.map(() => false);
  for (let p = 0; p < data.length; p += 4) {
    if (data[p + 3] > 100 && (data[p] > 60 || data[p + 1] > 60)) bunt[Math.floor(((p / 4) % leinwand.width) / FELD)] = true;
  }
  return bunt[0] ? zeichen.filter((z, i) => !bunt[i + 1]) : [];
}

let nachziehen = () => {};
/**
 * Setzt den Ersatz in allem ein, was seit eben geschrieben wurde. Wer einen neuen Text sofort misst, ruft das vorher: Ein
 * Kästchen ist schmaler als sein Ersatz, und die Zeile bricht danach vielleicht um (ui.js trimChat).
 */
export const emojisJetzt = () => nachziehen();

/**
 * Setzt unter wurzel überall den Ersatz ein, auch in Texten, die erst später kommen. Ein Beobachter statt eines Aufrufs an
 * jeder Stelle, die Text ins Bild setzt: So gilt es für alle Menüs und jede neue Zeile, und er läuft nur, wo etwas fehlt.
 * Er kommt nach dem Schreiben und vor dem nächsten Bild an die Reihe, das Kästchen sieht man nie.
 */
export function emojisErsetzen(wurzel = document.body, fehlt = fehlendeEmojis(Object.keys(ERSATZ))) {
  if (!fehlt.length) return;
  const muster = new RegExp(`[${fehlt.join('')}]`, 'gu');
  const richten = (knoten) => {
    if (knoten.nodeType === 3) {
      const text = knoten.data.replace(muster, (z) => ERSATZ[z]);
      if (text !== knoten.data) knoten.data = text;
    } else knoten.childNodes.forEach(richten);
  };
  const alle = (liste) => {
    for (const m of liste) {
      if (m.type === 'characterData') richten(m.target);
      else m.addedNodes.forEach(richten);
    }
  };
  richten(wurzel);
  const beobachter = new MutationObserver(alle);
  beobachter.observe(wurzel, { subtree: true, childList: true, characterData: true });
  nachziehen = () => alle(beobachter.takeRecords());
}

// Text in ein Feld setzen: so groß wie möglich, wenn nötig auf mehrere Zeilen umbrochen (Aufschriften der Fahrzeuge,
// models/aufschriften.js). Ohne Abhängigkeiten.

/** Schriften der Aufschriften: Größe (px) → Angabe für ctx.font. Was ein Gerät nicht hat, ersetzt die nächste der Reihe. */
export const SCHRIFTEN = {
  fett: (px) => `900 ${px}px "Arial Black", "Archivo Black", Arial, sans-serif`,
  schraeg: (px) => `italic 900 ${px}px "Arial Black", "Archivo Black", Arial, sans-serif`,
  klar: (px) => `bold ${px}px Arial, Helvetica, sans-serif`,
  schmal: (px) => `${px}px Impact, "Arial Narrow", "Roboto Condensed", sans-serif`,
  serif: (px) => `bold ${px}px Georgia, "Times New Roman", serif`,
  rund: (px) => `bold ${px}px "Trebuchet MS", Verdana, sans-serif`,
  comic: (px) => `bold ${px}px "Comic Sans MS", "Comic Neue", "Chalkboard SE", cursive`,
  maschine: (px) => `bold ${px}px "Courier New", Courier, monospace`,
  kennzeichen: (px) => `bold ${px}px "DIN Alternate", "Arial Narrow", Arial, sans-serif`,
};

// Stellen, an denen eine Zeile enden darf: nach einem Leerzeichen und nach einem Bindestrich hinter einem längeren Wort
// („Zwischenrechnungs-|TV“, nicht „Lkw-Rennen“ oder „0800-BRUNNEN“); „|“ erzwingt sie
function stuecke(text) {
  const out = [];
  for (const wort of text.split(' ')) {
    // (ohne \p{L}: Den Ausdruck schriebe esbuild für die Zielbrowser um, siehe tools/mindestbrowser-test.mjs)
    const m = /^([^\s\d-]{4,}-)(.+)$/.exec(wort);
    (m ? [m[1], m[2]] : [wort]).forEach((t, i) => out.push({ t, luecke: i === 0 }));
  }
  return out;
}

/** Alle Aufteilungen von n Stücken in z Zeilen, als Liste der Zeilenanfänge. */
function aufteilungen(n, z) {
  if (z === 1) return [[0]];
  const out = [];
  const weiter = (liste, ab) => {
    if (liste.length === z) {
      out.push(liste);
      return;
    }
    for (let i = ab; i <= n - (z - liste.length); i++) weiter([...liste, i], i + 1);
  };
  weiter([0], 1);
  return out;
}

const fuege = (st, a, b) => st.slice(a, b).map((s, i) => (i && s.luecke ? ' ' : '') + s.t).join('');

/**
 * text so umbrechen, dass er mit der größten Schrift in ein Feld der Breite w und Höhe h passt: höchstens zeilen Zeilen,
 * höchstens max px groß, abstand: Zeilenabstand in Schriftgrößen. Liefert { zeilen: [Text …], px, hoch (Höhe des
 * Satzes) }.
 */
export function umbruch(ctx, text, schrift, w, h, { zeilen = 1, max = 200, abstand = 1.08 } = {}) {
  const REF = 100;
  ctx.font = schrift(REF);
  const breite = (t) => ctx.measureText(t).width;
  const fest = text.split('|');
  let kandidaten;
  if (fest.length > 1) kandidaten = [fest];
  else {
    const st = stuecke(text);
    kandidaten = [];
    for (let z = 1; z <= Math.min(zeilen, st.length); z++) {
      for (const a of aufteilungen(st.length, z)) kandidaten.push(a.map((von, i) => fuege(st, von, a[i + 1] ?? st.length)));
    }
  }
  let best = null;
  for (const zz of kandidaten) {
    const bs = zz.map(breite);
    const b = Math.max(1, ...bs);
    const px = Math.min(max, (REF * w) / b, h / (1 + (zz.length - 1) * abstand));
    // (eine Zeile mehr muss sich lohnen; bei gleicher Größe die gleichmäßigeren Zeilen)
    const ungleich = bs.reduce((a, x) => a + (1 - x / b) ** 2, 0) / bs.length;
    const wert = px * (1 - 0.04 * zz.length - 0.12 * ungleich);
    if (!best || wert > best.wert) best = { zeilen: zz, px, wert };
  }
  const px = Math.max(6, Math.floor(best.px));
  return { zeilen: best.zeilen, px, hoch: px * (1 + (best.zeilen.length - 1) * abstand) };
}

/**
 * text in das Feld [x, y, w, h] setzen (senkrecht mittig). o: schrift (SCHRIFTEN), farbe, zeilen, max, abstand,
 * links: linksbündig statt mittig, rand/randBreite: Umrandung der Buchstaben. Gibt den Umbruch zurück (umbruch).
 */
export function setze(ctx, text, [x, y, w, h], { schrift = SCHRIFTEN.klar, farbe = '#222', links = false, rand = null, randBreite = 0, abstand = 1.08, ...o } = {}) {
  const u = umbruch(ctx, text, schrift, w, h, { abstand, ...o });
  ctx.font = schrift(u.px);
  ctx.textAlign = links ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  const X = links ? x : x + w / 2;
  u.zeilen.forEach((z, i) => {
    // (Großbuchstaben sitzen etwas über der Mitte der Schrift)
    const Y = y + h / 2 + (i - (u.zeilen.length - 1) / 2) * u.px * abstand + u.px * 0.04;
    if (rand) {
      ctx.strokeStyle = rand;
      ctx.lineWidth = randBreite;
      ctx.lineJoin = 'round';
      ctx.strokeText(z, X, Y);
    }
    ctx.fillStyle = farbe;
    ctx.fillText(z, X, Y);
  });
  return u;
}

/** Eine Zeile je Brunnen in src/game/brunnenmasse.js. Auch Leerzeile und Dateiende unterscheiden. */
export function abweichung(alt, neu) {
  if (alt === neu) return '';
  const a = alt.split('\n');
  const b = neu.split('\n');
  let i = 0;
  while (a[i] === b[i]) i++;
  const zeile = s => s === undefined ? '(Dateiende)' : JSON.stringify(s);
  return `Zeile ${i + 1}\nGespeichert  ${zeile(a[i])}\nGemessen     ${zeile(b[i])}`;
}

/** Bei gepufferten Kindprozessen ist auch die leere Standardausgabe ein Objekt. */
export function messfehler(e) {
  return e.stderr?.toString().trim() || e.stdout?.toString().trim() || e.message;
}

// Das Kaugummi-Heft im Spielstand (save.kaugummi): was an den Kaugummiautomaten über alle Streams gezogen wurde
// (game/kaugummi.js zählt, ui/album.js zeigt es). Eigene Datei ohne Abhängigkeiten, damit save.js sie laden kann.

/** Die Kaugummi-Seite eines Spielstands (fehlt sie, gibt es hier eine leere). */
export function heftOf(save) {
  if (!save.kaugummi || typeof save.kaugummi !== 'object') save.kaugummi = cleanHeft(null);
  return save.kaugummi;
}

/**
 * Das Kaugummi-Heft aus dem Speicher: z Ziehungen, s Scambetrüge, r Runden, w gewonnene Wetten, d doppelte Ziehungen,
 * f Zähler je „Kammer:Farbe“, o Ziehungen je Ort (Schlüssel der Karte). Was keine Zahl ist, fällt weg.
 */
export function cleanHeft(raw) {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const map = (m) => {
    const out = {};
    if (m && typeof m === 'object' && !Array.isArray(m)) for (const [k, v] of Object.entries(m)) if (num(v) > 0) out[k] = num(v);
    return out;
  };
  return { z: num(r.z), s: num(r.s), r: num(r.r), w: num(r.w), d: num(r.d), f: map(r.f), o: map(r.o) };
}

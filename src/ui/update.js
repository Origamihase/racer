// Die Uhrzeit hilft beim Lesen. Beim Vergleich zählt nur die Kennung von game.js, auch bei zwei
// Veröffentlichungen in derselben Minute. Die Zeit der HTML-Seite muss zur geladenen Spielversion gehören.
export function versionsText(kennung, stand) {
  if (!kennung || kennung === 'dev') return 'Unbekannt';
  const [version, iso] = (stand || '').split(' ');
  const datum = new Date(iso);
  if (kennung !== version || !Number.isFinite(datum.getTime())) return kennung;
  return datum.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + '\u00a0Uhr';
}

// Erst die Einstiegsseite verrät dem Browser die neuen Adressen von Spiel und Stil (ci.yml,
// Versionsmarke). Eine Fehlerseite oder ein Anmeldefenster im WLAN ist kein Update.
async function onlineVersion(signal) {
  // Bei einer lokalen Kopie darf Chrome kein file: abrufen. Dort genügt das Neuladen der Datei.
  if (location.protocol === 'file:') return { online: '' };
  const antwort = await fetch(location.href, { cache: 'reload', mode: 'same-origin', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer', signal });
  if (antwort.status !== 200) return null;
  const seite = await antwort.text();
  const spiel = seite.match(/\bs\.src\s*=\s*['"]game\.js(?:\?v=([\da-f]+))?['"]/);
  const stil = seite.match(/\bhref=['"]style\.css(?:\?v=([\da-f]+))?['"]/);
  if (!spiel || !stil || spiel[1] !== stil[1]) return null;
  return { online: spiel[1] ?? '', stand: seite.match(/<html [^>]*data-stand="([^"]+)"/)?.[1] };
}

/** Beim Öffnen und vor dem Neuladen prüfen. Die Verbindung kann inzwischen weg sein. */
export async function pruefeUpdate(ab, stand) {
  const uhr = setTimeout(() => ab.abort(), 8000);
  const seite = await onlineVersion(ab.signal).catch(() => null);
  clearTimeout(uhr);
  if (!seite || ab.signal.aborted) return { online: null, status: 'fehler' };
  return { ...seite, status: seite.online && seite.online === stand ? 'gleich' : 'neu' };
}

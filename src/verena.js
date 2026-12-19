// Ist Verena gerade auf Twitch live? (Besitzer, 19.12.2026: „in einer ruhigen Phase (zB im Menü) prüfen, ob Verena
// gerade auf Twitch live ist. Wenn ja, soll ein kleiner ‚versteckter‘ Hinweis in den Chat kommen.“ – „In ruhigen
// Momenten deshalb, um keine Performanceprobleme zu bereiten“.)
//
// Das Spiel läuft ohne eigenen Server (GitHub Pages), und die Twitch-API verlangt einen geheimen Schlüssel. Deshalb
// fragt es den freien Dienst decapi.me: …/twitch/uptime/verena antwortet als Text mit der Sendedauer („1 hour,
// 6 minutes, 39 seconds“) oder „verena is offline“, ohne Schlüssel und für jede Seite lesbar (CORS *).
//
// Gefragt wird nur in ruhigen Momenten (main.js: Titelbild, Pausenmenü, Startszene am Ladepark – nie während der
// Fahrt), höchstens alle VERENA.every Millisekunden, nur bei sichtbarer Seite und nie in Prüfständen (Playwright:
// navigator.webdriver). Ein Fehler, eine Zeitüberschreitung oder eine unklare Antwort heißt „nicht live“ – leise, ohne
// Meldung. Zeiten sind Zeitspannen (performance.now, keine Wanduhr). Die Antwort gilt VERENA.gilt Millisekunden; der
// Hinweis selbst steht in data.js (CREW.verenaLive) und kommt über die Herz-Zuschauerin (game/parts/stream.js).
// Der einzige Weg des Spiels ins Netz (tools/menues-test.mjs): ein GET ohne Cookies, ohne Herkunft, ohne Inhalt.
export const VERENA = {
  kanal: 'verena',
  url: 'https://decapi.me/twitch/uptime/verena',
  every: 10 * 60 * 1000,
  gilt: 30 * 60 * 1000,
  timeout: 8000,
};

const stand = { live: false, at: -Infinity, gefragt: -Infinity, laeuft: false };

/** Die Antwort von decapi.me lesen: live nur, wenn sie eine Sendedauer nennt (alles andere: nicht live). */
export function liveAusAntwort(text) {
  const t = String(text || '').trim().toLowerCase();
  if (!t || t.length > 120 || t.includes('offline') || t.includes('error') || t.includes('not found')) return false;
  return /^\d+ (second|minute|hour|day)s?\b/.test(t);
}

/** Wäre jetzt eine Frage erlaubt? (Abstand, Seite sichtbar, kein Prüfstand, fetch vorhanden) */
function darfFragen(now) {
  if (stand.laeuft || now - stand.gefragt < VERENA.every) return false;
  if (typeof fetch !== 'function' || typeof navigator === 'undefined') return false;
  if (navigator.webdriver || navigator.onLine === false) return false;
  if (typeof document !== 'undefined' && document.hidden) return false;
  return true;
}

/** In einem ruhigen Moment aufrufen: fragt (höchstens alle VERENA.every) im Hintergrund nach. Kehrt sofort zurück. */
export function verenaPruefen(now = performance.now()) {
  if (!darfFragen(now)) return;
  stand.laeuft = true;
  stand.gefragt = now;
  const ab = typeof AbortController === 'function' ? new AbortController() : null;
  const uhr = ab ? setTimeout(() => ab.abort(), VERENA.timeout) : 0;
  fetch(VERENA.url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ab?.signal })
    .then((r) => (r.ok ? r.text() : ''))
    .then((text) => {
      stand.live = liveAusAntwort(text);
      stand.at = performance.now();
    })
    .catch(() => {
      stand.live = false;
      stand.at = performance.now();
    })
    .finally(() => {
      clearTimeout(uhr);
      stand.laeuft = false;
    });
}

/** War Verena bei der letzten Frage live, und ist die Antwort noch frisch? */
export function verenaLive(now = performance.now()) {
  return stand.live && now - stand.at < VERENA.gilt;
}

/** Nur für Prüfstände: den Stand von außen setzen. */
export function verenaSetzen(live, at = performance.now()) {
  stand.live = !!live;
  stand.at = at;
}

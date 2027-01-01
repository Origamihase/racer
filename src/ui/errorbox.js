// Fehlerkasten (Audit 3, Befund 5): Wirft das Spiel einen Fehler, stand das Bild bisher ohne jeden Hinweis still, und
// ein Fehler beim Aufbau ließ den Ladebildschirm für immer stehen. Jetzt steht am unteren linken Rand ein kleiner
// Kasten mit der Meldung und der Stelle im Code – genug für ein Bildschirmfoto, mit dem sich der Fehler finden lässt.
// Er liegt am Rand (nichts erscheint mitten im Bild) und lässt sich wegklicken. Ohne DOM (Prüfstände) tut er nichts.
// Als erstes Modul in main.js geladen, damit er auch Fehler beim Aufbau der anderen Module sieht.

/** Stand des Spiels (build.mjs setzt den Commit ein; ohne Build, in den Prüfständen: dev). */
// eslint-disable-next-line no-undef
export const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev';
/** So viele verschiedene Meldungen zeigt der Kasten höchstens; gleiche zählt er nur hoch. */
const MAX = 4;
// Meldung → { row, n, count } – jede, die der Kasten kennt; row und count sind null, wo er sie nicht (mehr) zeigt: über
// MAX hinaus oder weggeklickt. Sie zählt dann still weiter und steht nicht noch einmal in der Konsole.
const shown = new Map();
let box = null;
let rows = 0; // Zeilen im Kasten

/** Die Stelle im Code: erste Zeile des Stapels, die auf game.js zeigt (Zeile:Spalte im Bundle). */
function where(err) {
  const st = err && typeof err.stack === 'string' ? err.stack.split('\n') : [];
  const line = st.find((l) => /game\.js:\d+:\d+/.test(l)) || st[1] || '';
  return line.trim().replace(/^at\s+/, '').replace(/\(?(?:file|https?):\/\/[^)]*\/(game\.js:\d+:\d+)\)?/, '$1').slice(0, 120);
}

function ensureBox() {
  if (box || typeof document === 'undefined' || !document.body) return box;
  box = document.createElement('div');
  box.className = 'errbox';
  box.setAttribute('role', 'alert');
  const head = document.createElement('div');
  head.className = 'errbox-head';
  head.textContent = '⚠️ Fehler im Spiel – bitte ein Bildschirmfoto machen';
  const close = document.createElement('button');
  close.className = 'errbox-close';
  close.type = 'button';
  close.textContent = '×';
  close.title = 'Ausblenden';
  // nur ausblenden, nicht vergessen (Audit 9, Befund LF2, 16.12.2026): Das × löschte auch das Gedächtnis, und ein
  // Fehler, der in jedem Bild wiederkommt (der Normalfall in der Spielschleife), stellte den Kasten im nächsten Bild
  // wieder auf. Was er kennt, zählt jetzt still weiter; erst eine neue Meldung zeigt ihn wieder.
  close.addEventListener('click', () => {
    for (const e of shown.values()) {
      e.row?.remove();
      e.row = e.count = null;
    }
    rows = 0;
    box.remove();
  });
  head.appendChild(close);
  box.appendChild(head);
  return box;
}

/**
 * Einen Fehler melden (err: Error oder irgendetwas, das geworfen wurde; context: wo, z. B. 'Bild', 'Start').
 * Gibt true zurück, wenn er neu ist.
 */
export function reportError(err, context = '') {
  const msg = (err && err.message) || String(err);
  const key = context + '|' + msg;
  const had = shown.get(key);
  if (had) {
    had.n++;
    if (had.count) had.count.textContent = ` ×${had.n}`;
    return false;
  }
  // (die eine gewollte Fehlermeldung des Spiels in der Konsole: der Fehler selbst, mit Stapel – je Meldung einmal)
  // eslint-disable-next-line no-console
  if (typeof console !== 'undefined') console.error(context ? `[${context}]` : '', err);
  // (ohne DOM, in den Prüfständen, merkt er sich nichts: Dort steht jeder Fehler in der Konsole)
  if (!ensureBox()) return true;
  const known = { row: null, n: 1, count: null };
  shown.set(key, known);
  // (über MAX hinaus gemerkt, nicht gezeigt: Bisher kam eine solche Meldung nie ins Gedächtnis, und jede Wiederholung
  // schrieb sie neu in die Konsole, in jedem Bild – Audit 9, Befund LF2)
  if (rows >= MAX) return true;
  const row = document.createElement('div');
  row.className = 'errbox-row';
  const text = document.createElement('span');
  text.textContent = (context ? context + ': ' : '') + msg.slice(0, 200);
  const count = document.createElement('span');
  count.className = 'errbox-count';
  const at = document.createElement('div');
  at.className = 'errbox-at';
  at.textContent = `${where(err)} · Stand ${BUILD}`;
  row.append(text, count, at);
  box.appendChild(row);
  known.row = row;
  known.count = count;
  rows++;
  if (!box.parentNode) document.body.appendChild(box);
  // steht noch der Ladebildschirm, sagt auch er, dass es nicht weitergeht (liegt schon das Menü darüber, geht es weiter)
  const status = document.querySelector('#loading:not(.menue) .load-status');
  if (status && !status.dataset.fehler) {
    status.dataset.fehler = '1';
    status.textContent = 'Das Spiel konnte nicht starten. Die Meldung steht unten links.';
  }
  return true;
}

/**
 * Einen Rückruf rufen: fn(...args), und was er wirft, steht im Fehlerkasten (context), statt weiterzufliegen. Für
 * Rückrufe in Warteschlangen und Verteilern, nach denen es weitergehen muss (Audit 9, Befund LF1, 16.12.2026: Ein
 * Fehler in einem Rückruf der Sprachausgabe ließ sie bis zum nächsten Stream verstummen, einer in einem Hörer der Welt
 * nahm den übrigen die Ereignisse des Bilds). tools/rueckrufe-test.mjs sucht jede Schleife, die Rückrufe ungeschützt ruft.
 */
export function rufe(fn, context, ...args) {
  try {
    return fn?.(...args);
  } catch (e) {
    reportError(e, context);
  }
}

if (typeof window !== 'undefined' && window.addEventListener) {
  // („ResizeObserver loop …“ meldet der Browser als Fehler, obwohl nichts kaputt ist: Er hat eine Größenmeldung nur aufs
  // nächste Bild verschoben)
  window.addEventListener('error', (e) => {
    if (!e.error && /^ResizeObserver loop (completed with undelivered notifications|limit exceeded)\.?$/.test(e.message)) return;
    // (steht schon auf dem Schirm, main.js: kein WebGL. 30.12.2026: Neben der Tafel, die sagt, was zu tun ist, stand unten
    // links noch „Skript: Error creating WebGL context“)
    if (e.error?.gemeldet) return;
    reportError(e.error || e.message, 'Skript');
  });
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason, 'Ablauf'));
}

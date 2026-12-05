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
const shown = new Map(); // Meldung → { row, n }
let box = null;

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
  close.addEventListener('click', () => {
    box.remove();
    box = null;
    shown.clear();
  });
  head.appendChild(close);
  box.appendChild(head);
  document.body.appendChild(box);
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
    had.count.textContent = ` ×${had.n}`;
    return false;
  }
  // (die eine gewollte Fehlermeldung des Spiels in der Konsole: der Fehler selbst, mit Stapel)
  // eslint-disable-next-line no-console
  if (typeof console !== 'undefined') console.error(context ? `[${context}]` : '', err);
  if (shown.size >= MAX || !ensureBox()) return true;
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
  shown.set(key, { row, n: 1, count });
  // steht noch der Ladebildschirm, sagt auch er, dass es nicht weitergeht
  const status = document.querySelector('#loading .load-status');
  if (status && !status.dataset.fehler) {
    status.dataset.fehler = '1';
    status.textContent = 'Das Spiel konnte nicht starten. Die Meldung steht unten links.';
  }
  return true;
}

if (typeof window !== 'undefined' && window.addEventListener) {
  // („ResizeObserver loop …“ meldet der Browser als Fehler, obwohl nichts kaputt ist: Er hat eine Größenmeldung nur aufs
  // nächste Bild verschoben)
  window.addEventListener('error', (e) => {
    if (/ResizeObserver loop/.test(String(e.message))) return;
    reportError(e.error || e.message, 'Skript');
  });
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason, 'Ablauf'));
}

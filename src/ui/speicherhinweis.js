// Speichern scheitert (Code-Audit 11, Befund B1, 19.12.2026): Ist der Speicher der Herkunft voll (origamihase.github.io
// teilt ihn mit jeder anderen Seite desselben Kontos) oder gesperrt, nahm localStorage keinen Spielstand mehr – und das
// Spiel lief still weiter. Der Abspann zeigte das neue Guthaben, nach dem Neuladen war der Stream fort. Jetzt sagt das
// Spiel es, solange Speichern scheitert; es hört auf, sobald ein Schreibvorgang wieder durchkommt. Was die Seite in der
// Zeit geändert hat, hält src/main/tabs.js fest und schreibt es beim nächsten Versuch mit (jeder Schreibvorgang, jeder
// Zwischenstand, beim Verbergen und Verlassen).
//
// Wo es steht (Code-Audit 11, Runde 2, Befund V2: auf Handy und Tablet lag die Zeile unten rechts über den Pedalen, den
// Untertiteln und dem untersten Knopf der Pause; der Eigentümer entschied am 19.12.2026 „Menüs fest, Fahrt kurz als
// Toast“ – „In Pause, Titel und Abspann steht er als Zeile; während der Fahrt kommt er nur kurz als Toast am Rand.“):
// - In jedem Menü (Titel, Pause, Abspann, Shop, Steuerung, Einstellungen, Über das Spiel, Album, Karte) steht die Zeile
//   in der Karte des Menüs, auf jedem Gerät (src/ui/menus.js speicherPlatz) – mit einem ⓘ dahinter, das erklärt, was
//   los ist (SPEICHER_ERKLAERUNG; „Stelle in den Menüs auch ein kleines Infosymbol hinter der Meldung. Wenn man darauf
//   klickt, soll dieser Fehler erklärt werden.“). Die Ecke unten rechts bleibt dort leer (im Titel steht „Beta“).
// - Außerhalb der Menüs am Desktop (Maus und Tastatur) wie bisher die Zeile unten rechts am Rand (nichts mitten im
//   Bild, HUD-Regel; dort liegt keine Bedienung).
// - Außerhalb der Menüs auf Touch (pointer: coarse – dann liegen unten die Pedale und Knöpfe, in der Fahrt wie in
//   BrunnenTV, beim Ladestopp und am Kaugummiautomaten; in der Startszene unten OMIs Gruß) keine Zeile, sondern der
//   Hinweis oben im Streifen der Hinweise (ui.toast, der kurze Satz SPIELSTAND_NICHT_GESPEICHERT_KURZ), kurz wie jeder
//   andere. Höchstens einmal je Stream (speicherToast, aus main.js in jedem Bild mit state 'drive' ohne Pause und
//   Menü – nur dann steht der Streifen oben): wenn Speichern dann zu scheitern beginnt – oder, scheitert es schon
//   (etwa seit dem Titel), sobald im neuen Stream gefahren wird. Scheitert es im selben Stream ein zweites Mal, kommt
//   kein zweiter Toast: Steht der Speicher knapp an der Grenze, gelingt und scheitert Speichern abwechselnd, und alle
//   15 s ein Hinweis wäre zu viel. Wie es gerade steht, sagt jedes Menü (die Pause ist einen Tipp entfernt).
// Ohne DOM (Prüfstände) merkt es sich nur den Zustand.
import { SPIELSTAND_NICHT_GESPEICHERT, SPIELSTAND_NICHT_GESPEICHERT_KURZ, SPEICHER_ERKLAERUNG } from '../data.js';

let an = false;
let el = null;
// Touch-Bedienung (main.js: IS_TOUCH): außerhalb der Menüs keine Zeile, sondern der Toast
let touch = false;
// was ein offenes Menü neu setzt, wenn sich der Zustand ändert (src/ui/menus.js)
let menu = null;
// der Stream, in dem der Toast schon kam (speicherToast)
let toastIn;

/** Scheitert das Speichern gerade (der Hinweis steht)? */
export const speicherFehlt = () => an;

/** Wie die Seite den Hinweis zeigt: touch (Handy, Tablet), menu() setzt ihn im offenen Menü neu. */
export function speicherAnzeige(o = {}) {
  if ('touch' in o) touch = !!o.touch;
  if ('menu' in o) menu = o.menu;
  ecke();
}

/** Der letzte Schreibvorgang des Spielstands ist gescheitert (fehlt = true) oder durchgekommen (false). */
export function speicherHinweis(fehlt) {
  if (an === !!fehlt) return;
  an = !!fehlt;
  ecke();
  menu?.();
}

const hatDom = () => typeof document !== 'undefined' && !!document.body && typeof document.createElement === 'function';

/** Die Zeile unten rechts am Rand: nur ohne Touch (in den Menüs blendet style.css sie aus, dort steht sie in der Karte). */
function ecke() {
  if (!hatDom()) return;
  if (!el) {
    el = document.createElement('div');
    el.className = 'speicher-hinweis';
    el.setAttribute('role', 'status');
    el.textContent = SPIELSTAND_NICHT_GESPEICHERT;
  }
  if (an && !touch) document.body.appendChild(el);
  else el.remove();
}

/**
 * Touch, während gefahren wird (main.js, jedes Bild, solange kein Menü offen ist): Scheitert Speichern und kam der
 * Hinweis in diesem Stream (stream: seine Kennung) noch nicht, kommt er jetzt über toast(text). Ergebnis: kam er?
 */
export function speicherToast(stream, toast) {
  if (!an || toastIn === stream) return false;
  toastIn = stream;
  toast(SPIELSTAND_NICHT_GESPEICHERT_KURZ);
  return true;
}

function knoten(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

/**
 * Die Zeile für ein Menü: der Text und dahinter das ⓘ, ein Knopf wie die übrigen des Menüs (Klasse btn: Pfeile, Enter,
 * Gamepad; data-action speicherinfo öffnet und schließt die Erklärung). offen: Die Erklärung steht gerade da.
 */
export function speicherZeile(offen = false) {
  const p = knoten('p', 'speicher-zeile');
  p.setAttribute('role', 'status');
  knoten('span', 'speicher-text', p, SPIELSTAND_NICHT_GESPEICHERT + ' ');
  const b = knoten('button', 'btn speicher-info', p, 'ⓘ');
  b.type = 'button';
  b.dataset.action = 'speicherinfo';
  b.title = SPEICHER_ERKLAERUNG.titel;
  b.setAttribute('aria-label', SPEICHER_ERKLAERUNG.titel);
  b.setAttribute('aria-expanded', String(offen));
  b.setAttribute('aria-controls', 'speicher-erklaerung');
  return p;
}

/** Die Erklärung hinter dem ⓘ: was passiert ist, was es heißt, was hilft – und oben ein Knopf, der sie schließt. */
export function speicherErklaerung() {
  const box = knoten('div', 'speicher-erklaerung');
  box.id = 'speicher-erklaerung';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', SPEICHER_ERKLAERUNG.titel);
  // (der Knopf zum Schließen oben neben der Überschrift: Auf dem Handy ist die Erklärung höher als der Platz über der
  // Knopfzeile, er bleibt trotzdem gleich zu sehen)
  const kopf = knoten('div', 'speicher-kopf', box);
  knoten('h3', '', kopf, SPEICHER_ERKLAERUNG.titel);
  const zu = knoten('button', 'btn speicher-zu', kopf, '✕ Schließen');
  zu.type = 'button';
  zu.dataset.action = 'speicherinfo';
  for (const [frage, text] of SPEICHER_ERKLAERUNG.absaetze) {
    const p = knoten('p', '', box);
    knoten('b', '', p, frage + ' ');
    p.append(text);
  }
  return box;
}

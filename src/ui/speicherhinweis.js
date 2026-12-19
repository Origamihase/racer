// Speichern scheitert (Code-Audit 11, Befund B1, 19.12.2026): Ist der Speicher der Herkunft voll (origamihase.github.io
// teilt ihn mit jeder anderen Seite desselben Kontos) oder gesperrt, nahm localStorage keinen Spielstand mehr – und das
// Spiel lief still weiter. Der Abspann zeigte das neue Guthaben, nach dem Neuladen war der Stream fort. Jetzt steht,
// solange Speichern scheitert, unten rechts am Rand eine kleine Zeile (nichts mitten im Bild, HUD-Regel); sie geht
// weg, sobald ein Schreibvorgang wieder durchkommt. Was die Seite in der Zeit geändert hat, hält src/main/tabs.js fest
// und schreibt es beim nächsten Versuch mit (jeder Schreibvorgang, jeder Zwischenstand, beim Verbergen und Verlassen).
// Ohne DOM (Prüfstände) merkt es sich nur den Zustand.
import { SPIELSTAND_NICHT_GESPEICHERT } from '../data.js';

let an = false;
let el = null;

/** Scheitert das Speichern gerade (der Hinweis steht)? */
export const speicherFehlt = () => an;

/** Der letzte Schreibvorgang des Spielstands ist gescheitert (fehlt = true) oder durchgekommen (false). */
export function speicherHinweis(fehlt) {
  if (an === !!fehlt) return;
  an = !!fehlt;
  if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') return;
  if (!el) {
    el = document.createElement('div');
    el.className = 'speicher-hinweis';
    el.setAttribute('role', 'status');
    el.textContent = SPIELSTAND_NICHT_GESPEICHERT;
  }
  if (an) document.body.appendChild(el);
  else el.remove();
}

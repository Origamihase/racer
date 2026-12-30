// Steuerungsübersicht (Pause und Titel: menus.js render_controls; dazu die Tasten der Tipps in first-tips.js): jede
// Zeile aus den echten Belegungen – Tastatur und Gamepad aus src/input.js (ACTIONS, PAD_BUTTONS, PAD_DRIVE), Touch aus
// src/ui/touch.js (TOUCH_BUTTONS, TOUCH_LABELS), das Vollbild aus src/ui/fullscreen.js (FULLSCREEN_KEY). Ändert sich
// eine Belegung, ändert sich die Übersicht mit; tools/menues-test.mjs prüft, dass jede belegte Taste und jeder Knopf
// hier steht und nichts, was nirgends belegt ist. Ohne DOM.
import { ACTIONS, PAD_BUTTONS, PAD_DRIVE } from '../input.js';
import { AKTIONEN, TOUCH_BUTTONS, TOUCH_LABELS } from './touch.js';
import { FULLSCREEN_KEY } from './fullscreen.js';

const KEY_NAMES = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Leertaste', Escape: 'Esc', Enter: 'Enter', NumpadEnter: 'Enter' };
// Belegung der Tastatur des Systems (e.code → Zeichen), sobald loadKeyLayout sie hat; sonst null
let layout = null;
/**
 * Name einer Taste (e.code): Pfeile als Pfeil, Buchstaben als Buchstabe – mit der Belegung des Systems das Zeichen, das
 * auf dieser Taste steht (Audit 9, Befund BR7, 16.12.2026: e.code heißt nach der US-Taste; auf AZERTY stand „W“, „A“,
 * „M“ an Tasten, die dort Z, Q und das Komma sind). Ohne Belegung (Firefox, Safari, Node) die US-Namen wie bisher.
 */
export const keyName = (code) => KEY_NAMES[code] || layoutName(code) || code.replace(/^(Key|Digit)/, '');
/** Zeichen einer Buchstabentaste in der Belegung des Systems (groß) oder null: keine Belegung, kein sichtbares Zeichen. */
function layoutName(code) {
  const ch = layout && /^Key[A-Z]$/.test(code) ? layout.get(code) : null;
  return typeof ch === 'string' && /^\S$/u.test(ch) ? ch.toUpperCase() : null;
}
/** Die Belegung setzen (Map e.code → Zeichen wie navigator.keyboard.getLayoutMap, null: US-Namen). */
export function setKeyLayout(map) {
  layout = map && typeof map.get === 'function' ? map : null;
}
/**
 * Die Belegung des Systems laden (navigator.keyboard.getLayoutMap, nur Chrome und Edge); then danach, etwa um ein offenes
 * Menü neu zu zeichnen. Ohne die Schnittstelle oder bei einer Absage bleibt alles, wie es ist.
 */
export function loadKeyLayout(then) {
  const kb = typeof navigator !== 'undefined' ? navigator.keyboard : null;
  if (!kb || typeof kb.getLayoutMap !== 'function') return;
  // (ein Rahmen ohne Erlaubnis „keyboard-map“ sagt ab oder wirft: dann bleiben die US-Namen)
  Promise.resolve()
    .then(() => kb.getLayoutMap())
    .then(
      (map) => {
        setKeyLayout(map);
        if (then) then();
      },
      () => {},
    );
}

// Knöpfe der Standard-Belegung, wie sie auf den meisten Pads heißen (Xbox-Schrift), das Steuerkreuz als ✚
const PAD_NAMES = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Back', 9: 'Start', 10: 'L3', 11: 'R3' };
const DPAD = { 12: '↑', 13: '↓', 14: '←', 15: '→' };
/** Name eines Gamepad-Knopfs (Nummer der Standard-Belegung). */
export const padName = (i) => (DPAD[i] ? '✚ ' + DPAD[i] : PAD_NAMES[i] ?? 'Knopf ' + i);

/** Tasten einer Aktion, in der Reihenfolge der Tabelle (['↑', 'W']). Beide Enter heißen gleich und stehen einmal da. */
export const keysOf = (action) => [...new Set(Object.keys(ACTIONS).filter((c) => ACTIONS[c] === action).map(keyName))];
/** Gamepad-Knöpfe einer Aktion (['Y']). */
export const padOf = (action) => Object.keys(PAD_BUTTONS).filter((i) => PAD_BUTTONS[i] === action).map((i) => padName(+i));
/** Beschriftung des Touch-Knopfs einer Aktion (mit Symbol) oder null. */
export function touchOf(action) {
  const t = AKTIONEN[action] || TOUCH_BUTTONS.find((b) => b.action === action);
  return t ? (t.icon ? t.icon + ' ' + t.label : t.label) : null;
}

/** Was eine Taste der Tipps zeigt (first-tips.js): für das Gerät die erste Belegung der Aktion. */
export function deviceKey(action, device) {
  if (device === 'touch') return touchOf(action);
  return (device === 'gamepad' ? padOf(action) : keysOf(action))[0] ?? null;
}

/**
 * Wie ein Hinweis am Rand die Taste einer Aktion nennt, passend zum Gerät, mit dem gerade gespielt wird (Game.device):
 * am Gamepad „Knopf RB“, sonst „Taste E“ mit dem Zeichen der Belegung des Systems (keyName); kappe: nur „RB“ bzw. „E“.
 * (Code-Audit 11 R40-E1, 20.12.2026: „⛲ BrunnenTV hier: Taste B“, „🔌 Ladesäule: Jetzt laden mit Taste L“ und
 * „🍬 Kaugummiautomat: Taste K“ standen fest da, auch am Gamepad – dessen Knopf B schaltet die Kamera um)
 */
export function hinweisTaste(action, device, kappe = false) {
  // Auch das Sprachstudio nennt bei einer Ortsaktion immer die gemeinsame Taste.
  if (Object.hasOwn(AKTIONEN, action)) action = 'aktion';
  const pad = device === 'gamepad';
  const k = pad ? padOf(action)[0] : keysOf(action)[0];
  return kappe ? k : (pad ? 'Knopf ' : 'Taste ') + k;
}

/**
 * So nennt eine Stimme ein Satzzeichen, das auf der Taste steht (Belegung des Systems, etwa Dvorak): „Drück Punkt“ –
 * „Drück .“ spräche sie als Pause.
 */
const GESPROCHEN = { '.': 'Punkt', ',': 'Komma', ';': 'Semikolon', "'": 'Apostroph', '-': 'Bindestrich' };
/** Die Taste einer Aktion, wie eine Stimme sie nennt: „E“, am Gamepad „RB“. */
export function tasteGesprochen(action, device) {
  const k = hinweisTaste(action, device, true);
  return GESPROCHEN[k] ?? k;
}

/**
 * Was ein kurzer Tipp auf die Lenktasten tut, je nach „Spurwechsel per Tipp“ (ds: drive-settings.js). Steht auf „So
 * steuerst du“ und in der Übersicht „Steuerung“. (30.12.2026: Dort stand auch mit „Ein“ „ein Stück zur Seite“)
 */
export const tippText = (ds) => (ds.tipLane ? 'kurz tippen: eine Spur weiter · halten: frei lenken' : 'kurz tippen: ein Stück zur Seite · halten: Spur wechseln');

/**
 * Die Zeilen der Übersicht: { id, text, keys, pad, touch, note } – keys/pad/touch sind Listen gleichwertiger
 * Belegungen (leer: auf diesem Gerät nicht belegt), note eine kurze Erklärung darunter. id ist die Aktion aus den
 * Tabellen (lenken: left/right, die übrigen Zeilen ohne eigene Aktion heißen nach dem, was sie tun).
 */
export function controlRows(ds = {}) {
  const pair = (a, b) => keysOf(a).map((k, i) => k + ' ' + keysOf(b)[i]);
  const one = (action, text, note) => ({ id: action, text, keys: keysOf(action), pad: padOf(action), touch: touchOf(action) ? [touchOf(action)] : [], note });
  const vorOrt = (action, text, note) => ({
    ...one(action, text, note),
    keys: [...keysOf('aktion'), ...keysOf(action)],
    pad: [...padOf('aktion'), ...padOf(action)],
  });
  const stick = PAD_DRIVE.stick === 0 ? 'Linker Stick' : 'Rechter Stick';
  const brake = { keys: keysOf('brake'), pad: PAD_DRIVE.brake.map(padName), touch: [TOUCH_LABELS.brake] };
  return [
    {
      id: 'left/right', text: 'Lenken', keys: pair('left', 'right'), pad: [stick, '✚ ' + DPAD[PAD_DRIVE.left] + ' ' + DPAD[PAD_DRIVE.right]],
      touch: [TOUCH_LABELS.drag, TOUCH_LABELS.left + ' ' + TOUCH_LABELS.right],
      note: tippText(ds).replace('kurz', 'Kurz').replace(' ·', ',') + '. Touch: links ziehen (kurz wischen wechselt die Spur) oder die Lenkknöpfe – einstellbar unter Fahren.',
    },
    { id: 'gas', text: 'Strom geben', keys: keysOf('gas'), pad: PAD_DRIVE.gas.map(padName), touch: [TOUCH_LABELS.gas] },
    { id: 'brake', text: 'Bremsen', ...brake },
    { id: 'reverse', text: 'Rückwärtsgang', ...brake, note: 'Im Stand die Bremse halten: R ist drin, die Bremse fährt rückwärts. Strom bremst und legt wieder D ein.' },
    one('horn', 'Hupen', 'Brunnen und Elsa grüßen.'),
    one('megafon', 'Megafon', 'Eine Durchsage – wer vor dir fährt, macht Platz.'),
    { ...one('aktion', 'Aktion', 'Laden, BrunnenTV, Kaugummi oder Einparken. Neben der freien Parklücke im Ort anhalten und drücken. Der Wagen parkt selbst ein und aus.'), touch: [touchOf('einparken')] },
    { id: 'kaufwahl', text: 'Mitleidskauf: Ware aussuchen', keys: pair('gas', 'brake'), pad: ['✚ ' + DPAD[PAD_DRIVE.gas[1]] + ' ' + DPAD[PAD_DRIVE.brake[1]]], touch: ['Ware antippen'], note: 'Steht Mini Adam am Tresen, stimmt der Chat im Menü ab. Das letzte Wort hast du: Die Aktionstaste nimmt die markierte Ware.' },
    vorOrt('brunnen', 'BrunnenTV unterwegs', 'Neben einem Brunnen auf dem Weg anhalten und die Aktionstaste drücken.'),
    vorOrt('kaugummi', 'Kaugummiautomat', `Kündigt der Chat einen an (🍬 im Navi): daneben selbst anhalten, dann diese Taste. Links für Ja, rechts für Nein. Danach kurbelst du mit dieser Taste schneller.`),
    {
      ...vorOrt('ladestopp', 'Laden', 'An Säule oder Bucht gleich hier laden. Beim Warten erneut drücken, um abzubrechen. Bei wenig Akku Stopp einplanen, mit der Ladetaste auch bei vollem Akku.'),
      touch: [touchOf('ladestopp'), touchOf('laden'), touchOf('ladeabbruch')],
    },
    one('camera', 'Kamera: Cockpit oder Drohne'),
    one('wiper', 'Scheibenwischer von Hand'),
    one('pause', 'Pause'),
    { ...one('confirm', 'Tipps der ersten Minuten abschalten'), touch: ['✕ am Tipp'] },
    one('chat', 'Chat ein oder aus', 'Auch unter Einstellungen.'),
    one('mute', 'Geräusche an oder aus', 'Auch unter Einstellungen. Dort haben auch die Stimmen einen Schalter.'),
    { ...one('radio', 'Autoradio umschalten', 'Zuerst aus, dann JAM FM, Bayern 1, Bananensaft Boost, Push Don’t Blush und wieder aus. Auch im Hauptmenü und in der Pause.'), touch: ['📻 im Menü'] },
    { id: 'fullscreen', text: 'Vollbild an oder aus', keys: [keyName(FULLSCREEN_KEY)], pad: [], touch: ['⛶ im Menü'] },
  ];
}

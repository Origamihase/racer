// Touch-Bedienung für Daumen im Querformat (ersetzt die vier kleinen Knöpfe):
//  links  – „Wischen“: Daumen irgendwo aufsetzen und zur Seite ziehen (stufenlos, ein weicher Knopf zeigt den
//           Ausschlag), kurz wischen wechselt die Spur; „Tasten“: zwei große Lenkknöpfe wie die Pfeiltasten.
//  rechts – Bremse (groß) und Strom.
// Mehrere Finger gleichzeitig (jeder Zeiger für sich, mit Pointer-Capture); Drehen, Pause und Fokusverlust lassen alles
// los. Die Rechenregeln (Totzone, Kennlinie, Wischen) stehen in touch-model.js.
import { eventTime } from '../input.js';
import { dragToAnalog, swipeDir, TOUCH } from './touch-model.js';

// Alle Aufschriften derselben Taste, auch für die Steuerungsübersicht. Das Symbol und der zugängliche Name
// wechseln zusammen mit der Funktion. Die Taste bleibt immer an derselben Stelle.
export const AKTIONEN = {
  ladestopp: { icon: '🔌', label: 'Ladestopp einplanen' },
  laden: { icon: '🔌', label: 'Jetzt laden' },
  ladeabbruch: { icon: '✕', label: 'Abbrechen' },
  brunnen: { icon: '⛲', label: 'BrunnenTV hier' },
  kaugummi: { icon: '🍬', label: 'Kaugummi ziehen' },
  einparken: { icon: '🅿️', label: 'Einparken' },
};

/** Knöpfe am Rand (main.js). Der Aktionsknopf ist nur zu sehen, wenn gerade etwas möglich ist. */
export const TOUCH_BUTTONS = [
  { action: 'horn', label: '📯', cls: 't-small t-horn' },
  { action: 'wiper', label: '🌧️', cls: 't-small t-wiper' },
  { action: 'megafon', label: '📢', cls: 't-small t-megafon' },
  { action: 'camera', label: '🎥', cls: 't-small t-camera' },
  { action: 'pause', label: '⏸', cls: 't-small t-pause' },
  { action: 'aktion', label: 'Aktion', cls: 't-aktion' },
];
/** Nur bei einem Wechsel neu schreiben, auch wenn gerade ein Finger auf der Taste liegt. */
export function zeigeAktion(knopf, art) {
  if (knopf.dataset.aktion === art) return;
  knopf.dataset.aktion = art;
  knopf.classList.toggle('show', !!art);
  if (!art) return;
  const { icon, label } = AKTIONEN[art];
  knopf.setAttribute('aria-label', label);
  knopf.replaceChildren(Object.assign(document.createElement('span'), { textContent: icon }), ' ' + label);
}
/** Lenken und Pedale (Beschriftung wie auf dem Schirm). */
export const TOUCH_LABELS = { left: '◀', right: '▶', drag: '◀ ziehen ▶', brake: 'Bremse', gas: 'Strom' };

const el = (tag, cls, parent, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
};

export class TouchControls {
  /** @param {HTMLElement} root der .touch-Container @param {import('../input.js').Input} input */
  constructor(root, input) {
    this.root = root;
    this.input = input;
    this.mode = 'wischen';
    this.drag = null; // { id, x0, y0, t0, x, y }
    this.drags = 0;
    this.inSzene = '';
    // Lenkfläche links (unter den kleinen Knöpfen, damit die oben bleiben)
    this.zone = el('div', 'tc-zone');
    root.insertBefore(this.zone, root.firstChild);
    this.base = el('div', 'tc-base', this.zone);
    this.knob = el('div', 'tc-knob', this.zone);
    this.hint = el('div', 'tc-hint', this.zone, TOUCH_LABELS.drag);
    // Erst beim Ziehen beschleunigt ein Tipp ins Bild. Vorher sind nur Ja und Nein auf der Tafel aktiv.
    this.tipp = el('div', 'tc-tipp');
    root.insertBefore(this.tipp, root.firstChild);
    input.bindTouch(this.tipp, 'kaugummi');
    // Lenkknöpfe (Bedienung „Tasten“)
    this.left = el('button', 't-left tc-key', root, TOUCH_LABELS.left);
    this.right = el('button', 't-right tc-key', root, TOUCH_LABELS.right);
    for (const [b, dir] of [[this.left, -1], [this.right, 1]]) {
      b.type = 'button';
      this.bindKey(b, dir);
    }
    // Pedale
    this.brake = el('button', 't-brake tc-pedal', root, TOUCH_LABELS.brake);
    this.gas = el('button', 't-gas tc-pedal', root, TOUCH_LABELS.gas);
    for (const [b, k] of [[this.brake, 'brake'], [this.gas, 'gas']]) {
      b.type = 'button';
      this.bindPedal(b, k);
    }
    this.bindZone();
    // Nach dem Loslassen schickt der Browser einen click an die Stelle des Fingers – hat sich dort inzwischen ein Menü
    // geöffnet, träfe er dessen Knopf (Input.bindTouch, ⏸ → „Karte“ vom 08.12.2026). Für alles in .touch, auch die
    // Pedale, Lenkknöpfe und die Lenkfläche: (Audit 11, R6-H1, 19.12.2026: Wer beim Ende des Streams die Bremse oder
    // einen Lenkknopf hielt, tippte beim Loslassen im Abspann „Hauptmenü“, „Nochmal“ oder „Shop“ an)
    // (nur wo er sich verhindern lässt: Nach einem Zug ist touchend nicht abbrechbar – dann kommt auch kein click –, und
    // Chromium meldet den Versuch als Fehler in der Konsole)
    root.addEventListener('touchend', (e) => e.cancelable && e.preventDefault(), { passive: false });
    const reset = () => this.reset();
    window.addEventListener('blur', reset);
    window.addEventListener('orientationchange', reset);
    window.addEventListener('resize', () => {
      if (this.drag) this.reset();
    });
    document.addEventListener('visibilitychange', reset);
    input.onReleaseAll = () => this.reset(false);
    this.configure({ touchMode: 'wischen', cruise: false });
  }

  /** Einstellungen übernehmen (Bedienung, Tempomat). */
  configure(ds) {
    this.mode = ds.touchMode === 'tasten' ? 'tasten' : 'wischen';
    this.root.classList.toggle('tc-tasten', this.mode === 'tasten');
    this.root.classList.toggle('tc-cruise', !!ds.cruise);
    this.gas.textContent = ds.cruise ? TOUCH_LABELS.gas + ' +' : TOUCH_LABELS.gas;
    this.reset();
  }

  /**
   * Szene, in der der Wagen steht, als Klasse am body ('' = er fährt): Dort bleiben nur die Knöpfe, die etwas tun, die
   * anderen lägen auf dem Bild (style.css: folge, szene-automat, szene-halt). Was ein Finger gerade hielt, ist los, sonst
   * führe der Wagen nach der Szene von selbst an.
   */
  szene(name) {
    if (name === this.inSzene) return;
    if (this.inSzene) document.body.classList.remove(this.inSzene);
    if (name) document.body.classList.add(name);
    this.inSzene = name;
    this.reset();
  }

  /** Alles loslassen (Drehen, Pause, Fokusverlust). release: false, wenn die Eingabe selbst gerade loslässt. */
  reset(release = true) {
    this.drag = null;
    this.zone.classList.remove('active');
    this.input.touch.analog = 0;
    this.input.touch.lane = 0;
    if (release) {
      this.input.touchPedal('gas', false);
      this.input.touchPedal('brake', false);
      this.input.cancelSteer('touch-l');
      this.input.cancelSteer('touch-r');
    }
    for (const b of [this.left, this.right, this.brake, this.gas]) b.classList.remove('down');
    for (const held of this.held.values()) held.clear();
  }

  radius() {
    // auf kleinen Handys ein kürzerer Weg für vollen Einschlag
    return Math.max(44, Math.min(TOUCH.radius, Math.min(window.innerWidth, window.innerHeight) * 0.16));
  }

  bindZone() {
    const z = this.zone;
    z.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'wischen' || this.drag) return;
      e.preventDefault();
      try {
        z.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ältere Browser */
      }
      const r = z.getBoundingClientRect();
      this.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: eventTime(e), x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top };
      this.input.lastDevice = 'touch';
      this.input.anyKey = true;
      z.classList.add('active');
      z.style.setProperty('--tc-r', this.radius() + 'px');
      this.base.style.transform = `translate(${this.drag.ox}px, ${this.drag.oy}px)`;
      this.place(0);
    });
    z.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id) return;
      e.preventDefault();
      d.x = e.clientX;
      d.y = e.clientY;
      const R = this.radius();
      const dx = Math.max(-R, Math.min(R, d.x - d.x0));
      this.input.touch.analog = dragToAnalog(dx, R);
      this.place(dx);
    });
    const end = (e) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id) return;
      e.preventDefault();
      const ms = eventTime(e) - d.t0;
      const dir = e.type === 'pointerup' ? swipeDir(e.clientX - d.x0, e.clientY - d.y0, ms) : 0;
      this.input.touch.analog = 0;
      if (dir) this.input.touch.lane = dir;
      this.drag = null;
      this.drags++;
      if (this.drags >= 6) this.hint.classList.add('gone');
      z.classList.remove('active');
    };
    z.addEventListener('pointerup', end);
    z.addEventListener('pointercancel', end);
    z.addEventListener('lostpointercapture', end);
  }

  place(dx) {
    const d = this.drag;
    if (!d) return;
    this.knob.style.transform = `translate(${d.ox + dx}px, ${d.oy}px)`;
  }

  /**
   * Die Finger auf einem Lenkknopf oder Pedal (Zeiger-Nummern): Er ist los, wenn der letzte sich hebt – nicht schon der
   * erste von zweien (Audit 11, R6-H3, 19.12.2026). reset() leert sie, damit kein verlorener Finger ihn hält.
   */
  holding(b) {
    const held = new Set();
    (this.held ||= new Map()).set(b, held);
    return held;
  }

  /** Ein Finger hebt sich (pointerup, pointercancel, lostpointercapture): true, wenn der Knopf damit los ist. */
  lifted(held, id) {
    if (!held.delete(id)) return false;
    return held.size === 0;
  }

  bindKey(b, dir) {
    const id = dir < 0 ? 'touch-l' : 'touch-r';
    const held = this.holding(b);
    const on = (e) => {
      e.preventDefault();
      try {
        b.setPointerCapture(e.pointerId);
      } catch (err) {
        /* egal */
      }
      held.add(e.pointerId);
      b.classList.add('down');
      this.input.touchSteer(id, dir, true, eventTime(e));
    };
    const off = (e) => {
      e.preventDefault();
      if (!this.lifted(held, e.pointerId)) return;
      b.classList.remove('down');
      if (e.type === 'pointerup') this.input.touchSteer(id, dir, false, eventTime(e));
      else this.input.cancelSteer(id, eventTime(e));
    };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', off);
  }

  bindPedal(b, key) {
    const held = this.holding(b);
    const on = (e) => {
      e.preventDefault();
      try {
        b.setPointerCapture(e.pointerId);
      } catch (err) {
        /* egal */
      }
      held.add(e.pointerId);
      b.classList.add('down');
      this.input.lastDevice = 'touch';
      this.input.touchPedal(key, true, eventTime(e));
    };
    const off = (e) => {
      e.preventDefault();
      if (!this.lifted(held, e.pointerId)) return;
      b.classList.remove('down');
      this.input.touchPedal(key, false, eventTime(e));
    };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', off);
  }
}

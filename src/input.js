// Eingabe: Tastatur (Pfeile und WASD), Gamepad und Touch (src/ui/touch.js schreibt hier hinein).
//
// Lenktasten zählen pro physischer Taste (e.code): Wer beide Richtungen hält, lenkt in die zuletzt gedrückte;
// lässt er sie los, gilt wieder die andere. Tastenwiederholungen zählen nicht, nur der gehaltene Zustand. Jede
// Änderung der Lenkrichtung wird mit ihrem Zeitpunkt aufgezeichnet und an die Fahrphysik als Anteil am Bild
// weitergegeben (steerLog): Ein Tipp wirkt im richtigen Teilschritt, egal ob der Rechner 30 oder 144 Bilder pro
// Sekunde schafft. Fokusverlust (Alt-Tab, Klick daneben, Tab im Hintergrund) lässt alle Tasten los.
import { escapeTaken } from './ui/fullscreen.js';

// Belegung: Tastatur (e.code → Aktion), Gamepad in der Standard-Belegung des Browsers (Knopfnummer → Aktion) und die
// Fahrt am Gamepad (PAD_DRIVE: Stick, Trigger, Steuerkreuz). Die Steuerungsübersicht (src/ui/controls.js) liest genau
// diese Tabellen – sie zeigt nur, was hier wirklich belegt ist.
export const ACTIONS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas',
  ArrowDown: 'brake', KeyS: 'brake', Space: 'horn', KeyX: 'wiper', KeyH: 'megafon', Escape: 'pause', KeyP: 'pause',
  KeyV: 'camera', KeyM: 'mute', Enter: 'confirm', NumpadEnter: 'confirm', KeyC: 'chat', KeyE: 'aktion', KeyL: 'ladestopp', KeyB: 'brunnen', KeyK: 'kaugummi', KeyR: 'radio',
};
export const PAD_BUTTONS = { 0: 'horn', 1: 'camera', 2: 'wiper', 3: 'megafon', 4: 'ladestopp', 5: 'aktion', 8: 'confirm', 9: 'pause' };
export const PAD_DRIVE = { stick: 0, gas: [7, 12], brake: [6, 13], left: 14, right: 15 };
const STEER_DIR = { left: -1, right: 1 };
// Fahrtasten: Browser soll damit weder scrollen noch Kurzbefehle auslösen
const DRIVE_KEYS = new Set(['left', 'right', 'gas', 'brake', 'horn']);
// Tasten, die überall wirken, auch in jedem Menü (main.js step: Ton, Chat, Radio) – auch an einem gewählten Regler
export const GLOBAL_KEYS = new Set(['mute', 'chat', 'radio']);

/**
 * Lenktasten ohne DOM (auch für die Tests unter Node): gehaltene Tasten in der Reihenfolge des Drückens, die
 * zuletzt gedrückte gewinnt. Zeiten in Millisekunden (wie event.timeStamp und performance.now()).
 */
export class SteerKeys {
  constructor() {
    this.down = []; // [{ id, dir }] in der Reihenfolge des Drückens
    this.dir = 0;
    this.edges = []; // [[Zeit, Richtung]] seit dem letzten take()
    this.taken = 0; // Richtung nach der letzten Kante, die take() genommen hat (der Stand am Ende seines Fensters)
  }

  press(id, dir, t) {
    if (this.down.some((d) => d.id === id)) return; // Wiederholung oder doppelt gemeldet
    this.down.push({ id, dir });
    this.changed(t);
  }

  release(id, t) {
    const i = this.down.findIndex((d) => d.id === id);
    if (i < 0) return;
    this.down.splice(i, 1);
    this.changed(t);
  }

  releaseAll(t) {
    if (!this.down.length) return;
    this.down.length = 0;
    this.changed(t);
  }

  changed(t) {
    const d = this.down.length ? this.down[this.down.length - 1].dir : 0;
    if (d === this.dir) return;
    this.dir = d;
    this.edges.push([t, d]);
  }

  /**
   * Kanten im Zeitfenster (t0, t1] als [Anteil 0 … 1, Richtung] für die Fahrphysik; taken ist danach der Stand bei t1.
   * Kanten vor t0 (spät zugestellte Ereignisse) liegen am Bildanfang; Kanten nach t1 bleiben im Protokoll für den
   * nächsten Teilschritt. (Audit 9, Befund ZT2, 16.12.2026: Ein Bild unter 20 je Sekunde rechnet mehrere Schritte –
   * vorher nahm der erste alle Kanten des Bilds, gestaucht auf seine Zeit, und derselbe Tipp lenkte mal zu wenig, mal
   * fast doppelt so weit)
   */
  take(t0, t1, out = []) {
    out.length = 0;
    const span = t1 - t0;
    let n = 0;
    for (const [t, d] of this.edges) {
      if (t > t1) break;
      out.push([span > 0 ? Math.max(0, (t - t0) / span) : 1, d]);
      this.taken = d;
      n++;
    }
    this.edges.splice(0, n);
    return out;
  }
}

/**
 * Zeitpunkte (ms, wie performance.now()), zu denen die Teilschritte eines Bilds die Eingabe abfragen (main.js frame):
 * die Zeit von der letzten Abfrage t0 bis jetzt t1 gleichmäßig auf die Schritte verteilt – bei einem gekappten Bild (über
 * 1/4 s) ist das die echte Zeit, linear auf die gerechnete abgebildet. Jede Tastenkante wirkt so in dem Schritt, in
 * dessen Zeit sie fiel (Audit 9, Befund ZT2, 16.12.2026).
 */
export function stepTimes(t0, t1, steps, out = []) {
  out.length = steps;
  for (let i = 0; i < steps; i++) out[i] = i === steps - 1 ? t1 : t0 + ((t1 - t0) * (i + 1)) / steps;
  return out;
}

/**
 * Dauer des Bilds davor (s), aus dem Abstand seiner Zeitmarken (main.js frame). Firefox mit Schutz vor Fingerabdrücken rundet
 * sie auf 1/60 s: Etwa jedes zehnte Bild hat dort dieselbe Marke wie das davor, und das nächste liegt doppelt so weit weg. Es
 * zählt trotzdem 1/60 s, und das nächste gibt sie zurück. So läuft das Bild gleichmäßig und die Uhr richtig. (Audit 11, A204,
 * 1.1.2027: Dort ging alles um ein Zehntel zu schnell.)
 */
export function bildDauer() {
  let vor = 0; // so viel ist schon gezählt, was die Marken noch nicht zeigen
  return (dt) => {
    if (!(dt > 0)) {
      if (dt === 0) vor = Math.min(vor + 1 / 60, 1 / 20);
      return 1 / 60;
    }
    const k = Math.min(vor, dt / 2);
    vor -= k;
    return dt - k;
  };
}

/** Stick: Totzone, dann eine sanfte Kurve (fein um die Mitte, voll am Anschlag). */
export function stickCurve(a, dead = 0.12, gamma = 1.6) {
  const m = Math.abs(a);
  if (m <= dead) return 0;
  return Math.sign(a) * Math.pow(Math.min(1, (m - dead) / (1 - dead)), gamma);
}

/**
 * Ein Gerät, dessen Belegung der Browser nicht kennt (mapping ''): ein Lenkrad mit Pedalen, ein Joystick, unter Linux auch
 * manche Maus oder Tastatur, die sich als Joystick meldet. Auf denselben Nummern liegt dort oft etwas anderes. Ein Pedal
 * steht losgelassen am Anschlag, ein Ganghebel hält seinen Knopf gedrückt, und die Achsen einer solchen Maus hängen für
 * immer am Rand. Darum zählt an so einem Gerät ein Stick oder ein Knopf zum Fahren erst, wenn er einmal in Ruhe war (ruhe,
 * Input.merkeRuhe), und einen rechten Stick hat es nicht: Auf seiner Achse liegt am Lenkrad die Bremse. (Code-Audit 11
 * R84-A211, 02.01.2027: Mit einem Lenkrad am Rechner rollte jede lange Karte von selbst ans Ende, mit so einer Maus
 * lenkte der Wagen für immer nach links.)
 */
const fremd = (p) => p.mapping === '';
const PAD_RUHE = 0.3; // so nah an der Mitte blättert ein Stick noch nicht (menuPadState)
const PAD_ZUG = 0.05; // so weit geht ein Abzug ins Leere
const zaehlt = (p, was, ruhe) => !fremd(p) || !!ruhe?.has(p.index + ':' + was);

/** Achse i des Pads p: 0 links–rechts, 1 hinauf–hinunter (linker Stick), 3 hinauf–hinunter (rechter Stick). */
const padStick = (p, i, ruhe) => (zaehlt(p, 'stick' + i, ruhe) && p.axes[i]) || 0;

/** Ist Knopf i zum Fahren (PAD_DRIVE) an Pad p gedrückt? */
const padDrueckt = (p, i, ruhe) => zaehlt(p, 'knopf' + i, ruhe) && !!p.buttons[i]?.pressed;

/**
 * Gamepad im Menü (main.js pollMenuPad): der Stand aller verbundenen Pads zusammen – Steuerkreuz oder linker Stick für
 * ↑ ↓ ← →, A, B, Start und der rechte Stick (ry, der stärkste Ausschlag) zum Scrollen. Wie in der Fahrt (Input.poll)
 * zählt jedes Pad. (Audit 11 R9-I1: Die Menüs lasen nur das erste Pad der Liste – mit einem zweiten Pad oder einem
 * Gerät, das sich als Gamepad meldet, auf Platz 0 startete A im Titel nichts, und aus der Pause, die Start in der Fahrt
 * geöffnet hatte, kam das Pad nicht mehr heraus.) ruhe: Input.ruhe
 */
export function menuPadState(pads, ruhe) {
  const st = { up: false, down: false, left: false, right: false, a: false, b: false, start: false, ry: 0 };
  for (const pd of pads || []) {
    if (!pd || !pd.connected) continue;
    const b = (i) => !!pd.buttons[i]?.pressed;
    const kreuz = (i) => padDrueckt(pd, i, ruhe);
    const ax = padStick(pd, 0, ruhe);
    const ay = padStick(pd, 1, ruhe);
    st.up ||= kreuz(12) || ay < -0.6;
    st.down ||= kreuz(13) || ay > 0.6;
    st.left ||= kreuz(14) || ax < -0.6;
    st.right ||= kreuz(15) || ax > 0.6;
    st.a ||= b(0);
    st.b ||= b(1);
    st.start ||= b(9);
    const ry = padStick(pd, 3, ruhe);
    if (Math.abs(ry) > Math.abs(st.ry)) st.ry = ry;
  }
  return st;
}

/**
 * So viele Pixel rollt eine lange Karte am rechten Stick (ry, −1 … 1) in dt Sekunden: hinter der Totzone, bei ganz
 * gekipptem Stick gut 1.000 Pixel je Sekunde. (Code-Audit 11 R69-F1, 23.12.2026: Sie rollte je Bild gleich weit, auf einem
 * Schirm mit 240 Hz also viermal so schnell wie auf einem mit 60)
 */
export function padRoll(ry, dt) {
  const weg = Math.abs(ry) - 0.25;
  return weg > 0 ? Math.sign(ry) * weg * 1440 * dt : 0;
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Zeitpunkt eines Ereignisses auf der Uhr von performance.now(). Ältere Browser zählen event.timeStamp anders (ab
 * 1970); weicht er mehr als eine Sekunde ab, gilt jetzt. Nie später als jetzt: Eine Kante aus der Zukunft wartete sonst
 * auf einen späteren Teilschritt (SteerKeys.take).
 */
export function eventTime(e, tn = now()) {
  return e && e.timeStamp > 0 && Math.abs(e.timeStamp - tn) < 1000 ? Math.min(e.timeStamp, tn) : tn;
}

export class Input {
  constructor() {
    this.codes = new Set(); // gehaltene physische Tasten (e.code)
    this.sk = new SteerKeys();
    this.pressed = new Set();
    // gehaltene Aktionen (abgeleitet aus den Tasten)
    this.keys = new Set();
    // Touch (src/ui/touch.js): Zug-Lenkung −1 … 1, Spurwechsel-Wunsch, Pedale
    this.touch = { left: false, right: false, gas: false, brake: false, analog: 0, lane: 0 };
    this.steer = 0;
    this.steerKey = 0;
    this.steerLog = [];
    this.steerCancelled = false;
    this.analog = 0;
    this.lane = 0;
    this.throttle = 0;
    this.brake = 0;
    this.pedalEdges = []; // Zeitpunkt und Tastenstand unmittelbar vor der Änderung (Tastatur und Touch)
    this.pedalLog = []; // Abschnitte dieses Schritts bis zur letzten Änderung
    this.digitalGas = this.digitalBrake = false;
    this.anyKey = false;
    this.lastPoll = now();
    this.vibration = true; // Einstellung „Vibration“ (Handy und Gamepad)
    // bis zur ersten Eingabe: Handy und Tablet spielen mit Touch
    this.lastDevice = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';
    this.map = ACTIONS;
    this.pads = []; // ein gemeinsamer Stand für Fahrt, Menü und Rütteln
    this.padsBlocked = false;
    this.padPrev = {};
    this.padSteer = {};
    this.padSeen = new Set(); // Pads dieses poll (Index als Text)
    this.ruhe = new Set(); // was an einem Gerät mit unbekannter Belegung schon einmal in Ruhe war (merkeRuhe)
    this.padWer = {}; // welches Gerät an diesem Platz (Index) hängt (vergissPad)
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    // Fokus weg: nichts darf hängen bleiben
    window.addEventListener('blur', () => this.releaseAll());
    window.addEventListener('pagehide', () => this.releaseAll());
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.releaseAll();
      });
    }
  }

  onKey(e, down) {
    const a = ACTIONS[e.code];
    // Eingabefelder behalten ihre Tasten. Die einzigen des Spiels sind Regler (Lautstärken, Lenkempfindlichkeit): Dort
    // wirken M, C und R wie überall (Audit 11 R9-I4: Mit gewähltem Regler taten sie nichts, an jedem Knopf daneben schon)
    if (down && e.target && /input|textarea|select/i.test(e.target.tagName) && !(e.target.type === 'range' && GLOBAL_KEYS.has(a))) return;
    // Esc im Vollbild beendet es (der Browser): keine Pause, kein Überspringen (ui/fullscreen.js)
    if (down && escapeTaken(e)) return;
    const t = eventTime(e);
    // Befehlstaste (macOS): Tasten, die währenddessen losgelassen werden, melden kein keyup – also alles loslassen
    // und Kurzbefehle mit ihr nicht als Fahrtasten zählen
    if (down && (e.code === 'MetaLeft' || e.code === 'MetaRight')) {
      this.releaseAll(t);
      return;
    }
    // Kurzbefehle mit ⌘, Strg oder Alt gehören dem Browser (Strg+C kopiert, Strg+D setzt ein Lesezeichen, Alt+D geht in
    // die Adressleiste): keine Spielaktion, kein Überspringen, kein preventDefault – wie bei der Taste F (fullscreen.js).
    // Shift bleibt erlaubt (e.code hängt nicht davon ab); losgelassen wird weiter mit keyup. (Audit 9, Befund BR1,
    // 16.12.2026: Strg+C schaltete den Chat ab, Strg+M den Ton, Strg+L plante einen Ladestopp, Strg+D lenkte, und
    // Strg+D, Strg+S, Strg+A und Alt+D taten im Browser nichts mehr)
    if (down && (e.metaKey || e.ctrlKey || e.altKey)) return;
    if (!down) {
      if (!this.codes.has(e.code)) return;
      this.codes.delete(e.code);
      if (a in STEER_DIR) this.sk.release(e.code, t);
      this.syncKeys(t);
      return;
    }
    // Wiederholungen zählen nicht – nur, ob die Taste gehalten wird. Eine Wiederholung ohne vorheriges Drücken
    // (die Taste war beim Fokuswechsel schon unten) bleibt ebenfalls ohne Wirkung, bis sie neu gedrückt wird.
    // Das gilt auch fürs Überspringen einer Szene (anyKey). (Audit 9, Befund BR5, 16.12.2026: anyKey stand vor dieser
    // Prüfung – Enter auf „Losfahren“ oder ↑ etwas länger gehalten übersprang die Startszene mit der Wiederholung)
    const repeat = e.repeat || this.codes.has(e.code);
    if (!repeat) this.anyKey = true;
    this.lastDevice = 'keyboard';
    if (!a) return;
    // Fahrtasten nicht scrollen lassen (auch nicht mit ihren Wiederholungen), aber Leertaste und Pfeile auf sichtbaren
    // Menü-Knöpfen dem Browser lassen. Die Buchstaben des Spiels gehören immer ihm: Wer in Firefox „Beim Tippen auf der
    // Seite suchen“ eingeschaltet hat, bekam sonst mit jedem X, H oder V die Suchleiste, und sie nahm dem Wagen die
    // Tastatur (Audit 11, R84-A212, 2.1.2027, im echten Firefox gemessen)
    const onButton = e.target && e.target.tagName === 'BUTTON' && e.target.offsetParent !== null;
    if (/^Key/.test(e.code) || (DRIVE_KEYS.has(a) && !onButton)) e.preventDefault();
    if (repeat) return;
    this.codes.add(e.code);
    if (!this.keys.has(a)) this.pressed.add(a);
    if (a in STEER_DIR) this.sk.press(e.code, STEER_DIR[a], t);
    this.syncKeys(t);
  }

  syncKeys(t) {
    this.keys.clear();
    for (const c of this.codes) this.keys.add(ACTIONS[c]);
    this.recordPedals(t);
  }

  touchPedal(key, down, t = now()) {
    this.touch[key] = down;
    this.recordPedals(t);
  }

  // Nur Änderungen des gemeinsamen Pedals zählen. Wer W hält und ↑ dazunimmt, beginnt keine neue Rampe.
  recordPedals(t) {
    const gas = this.keys.has('gas') || this.touch.gas;
    const brake = this.keys.has('brake') || this.touch.brake;
    if (gas === this.digitalGas && brake === this.digitalBrake) return;
    // Verspätete Ereignisse bleiben in der Reihenfolge, in der der Browser sie zugestellt hat.
    const last = this.pedalEdges.at(-1);
    this.pedalEdges.push({ t: last ? Math.max(last.t, t) : t, gas: this.digitalGas, brake: this.digitalBrake });
    this.digitalGas = gas;
    this.digitalBrake = brake;
  }

  /** Wie bei der Lenkung bleibt ein kurzer Tipp zwischen zwei Bildern erhalten. Jeder Eintrag gilt bis zum
   * angegebenen Anteil des Schritts. Danach gilt der Stand am Schrittende, auch vor einer noch wartenden Kante. */
  takePedals(t, padGas, padBrake) {
    const span = t - this.lastPoll;
    this.pedalLog.length = 0;
    for (const e of this.pedalEdges) {
      if (e.t > t) break;
      const until = span > 0 ? Math.max(0, (e.t - this.lastPoll) / span) : 0;
      this.pedalLog.push({ until, gas: padGas || e.gas, brake: padBrake || e.brake });
    }
    if (this.pedalLog.length) this.pedalEdges.splice(0, this.pedalLog.length);
    const next = this.pedalEdges[0];
    this.gasKey = padGas || (next ? next.gas : this.digitalGas);
    this.brakeKey = padBrake || (next ? next.brake : this.digitalBrake);
  }

  /** Alle Tasten loslassen (Fokusverlust, Menü zu). */
  releaseAll(t = now()) {
    this.codes.clear();
    this.keys.clear();
    this.sk.releaseAll(t);
    this.discardSteering();
    // das Steuerkreuz ist damit auch los (noch gehalten, lenkt es beim nächsten poll wieder); padPrev bleibt, sonst
    // zählte ein gehaltener Knopf als neuer Druck
    this.padSteer = {};
    this.touch.left = this.touch.right = this.touch.gas = this.touch.brake = false;
    this.touch.analog = this.touch.lane = 0;
    this.pedalEdges.length = this.pedalLog.length = 0;
    this.digitalGas = this.digitalBrake = false;
    this.gasKey = this.brakeKey = false;
    this.throttle = this.brake = this.gasTrigger = this.brakeTrigger = 0;
    if (this.onReleaseAll) this.onReleaseAll();
  }

  /** Eine erzwungene Freigabe ist kein kurzer Tipp. Auch ein noch nicht abgeholter Druck darf nach der
   * Rückkehr keinen Spurwechsel auslösen. Bereits laufende Spurwechsel bleiben in der Fahrphysik erhalten. */
  discardSteering() {
    this.sk.edges.length = this.steerLog.length = 0;
    this.sk.taken = this.steerKey = this.steer = this.sk.dir;
    this.lane = this.analog = 0;
    this.steerCancelled = true;
  }

  /** Eine Quelle bricht ab (Berührung, Gamepad). Hält eine andere dieselbe Richtung weiter, läuft deren Druck
   * durchgehend fort: Verworfen begänne er neu, und das baldige Loslassen zählte als Tipp. */
  cancelSteer(id, t = now()) {
    const active = this.sk.down.at(-1)?.id === id;
    const dir = this.sk.dir;
    this.sk.release(id, t);
    if (active && this.sk.dir !== dir) this.discardSteering();
  }

  /** Touch-Tasten (Bedienung „Tasten“) lenken wie die Tastatur, mit Zeitstempel. */
  touchSteer(id, dir, down, t = now()) {
    // nur ein Druck zeigt das Gerät an: Loslassen kommt auch vom Zurücksetzen (Start, Pause), am Rechner ohne Touch
    if (down) {
      this.lastDevice = 'touch';
      this.sk.press(id, dir, t);
    } else this.sk.release(id, t);
  }

  bindTouch(el, action) {
    const on = (e) => {
      e.preventDefault();
      this.lastDevice = 'touch';
      if (action === 'gas' || action === 'brake') this.touchPedal(action, true, eventTime(e));
      else if (action in this.touch) this.touch[action] = true;
      else this.pressed.add(action);
    };
    const off = (e) => {
      e.preventDefault();
      if (action === 'gas' || action === 'brake') this.touchPedal(action, false, eventTime(e));
      else if (action in this.touch) this.touch[action] = false;
    };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
    // Nach dem Loslassen schickt der Browser noch einen click an die Stelle des Fingers. Hat der Knopf inzwischen etwas
    // geöffnet, trifft dieser click, was jetzt dort liegt: Am Handy hochkant lag unter ⏸ im Pausenmenü „Karte“, und
    // jedes Antippen von ⏸ öffnete die Karte (gefunden von der Safari-Probe am 08.12.2026). preventDefault auf
    // pointerdown verhindert diesen click nicht, auf touchend schon.
    el.addEventListener('touchend', (e) => e.cancelable && e.preventDefault(), { passive: false });
  }

  /** Eine Seite kann die Gamepad-API haben, aber laut Permissions Policy nicht benutzen. Ein SecurityError
   * gilt für dieses Dokument. Nach anderen, vorübergehenden Fehlern beim nächsten Schritt erneut versuchen. */
  readGamepads() {
    if (this.padsBlocked || typeof navigator === 'undefined') return [];
    try {
      return navigator.getGamepads?.() ?? [];
    } catch (e) {
      if (e?.name === 'SecurityError') this.padsBlocked = true;
      return [];
    }
  }

  /**
   * Was an Gerät p mit unbekannter Belegung gerade in Ruhe ist, zählt ab jetzt (fremd, oben). In Ruhe ist nur, was auch den Wagen in
   * Ruhe lässt. (Codex, 2.1.2027: Ein Rad oder ein Abzug auf einem Viertel seines Wegs galt als losgelassen und fuhr von allein.)
   */
  merkeRuhe(p) {
    if (stickCurve(p.axes[0] || 0) === 0) this.ruhe.add(p.index + ':stick0');
    if (Math.abs(p.axes[1] || 0) < PAD_RUHE) this.ruhe.add(p.index + ':stick1');
    for (const i of [...PAD_DRIVE.gas, ...PAD_DRIVE.brake, PAD_DRIVE.left, PAD_DRIVE.right]) {
      if (!p.buttons[i]?.pressed && !(p.buttons[i]?.value > PAD_ZUG)) this.ruhe.add(p.index + ':knopf' + i);
    }
  }

  /**
   * Das Gerät an Platz i ist weg (Kabel gezogen, Akku leer) oder gegen ein anderes getauscht. Es meldet kein Loslassen mehr:
   * seine Tasten jetzt loslassen, sonst lenkt ein gehaltenes Steuerkreuz für immer weiter. Und für das nächste Gerät am
   * selben Platz gilt nichts davon.
   */
  vergissPad(i, t) {
    const vonIhm = (key) => key.startsWith(i + ':');
    for (const id in this.padSteer) {
      if (!vonIhm(id.slice(3))) continue;
      if (this.padSteer[id]) this.cancelSteer(id, t);
      delete this.padSteer[id];
    }
    for (const key in this.padPrev) if (vonIhm(key)) delete this.padPrev[key];
    for (const key of this.ruhe) if (vonIhm(key)) this.ruhe.delete(key);
    delete this.padWer[i];
  }

  /**
   * Einmal je Schritt vor der Fahrphysik. t: Zeitpunkt des Schritts (ms, wie performance.now(); main.js stepTimes) –
   * Lenkkanten nach t bleiben für den nächsten Schritt liegen.
   */
  poll(t = now()) {
    if (t < this.lastPoll) t = this.lastPoll;
    const tNow = Math.max(t, now());
    let padGas = false;
    let padBrake = false;
    // Pedal-Analog: Trigger am Gamepad (stufenlos). Ohne ihn kommt das Pedal von einer Taste, einem Knopf oder vom
    // Touch – das baut sich in der Fahrphysik beim Halten auf (Player PEDAL), der Trigger wirkt direkt
    let gasAn = 0;
    let brakeAn = 0;
    let analog = this.touch.analog || 0;
    this.pads = this.readGamepads();
    const seen = this.padSeen;
    seen.clear();
    for (const p of this.pads) {
      if (!p || !p.connected) continue;
      seen.add(String(p.index));
      const wer = `${p.id} ${p.mapping}`;
      if ((this.padWer[p.index] ?? wer) !== wer) this.vergissPad(p.index, t);
      this.padWer[p.index] = wer;
      if (fremd(p)) this.merkeRuhe(p);
      const gedrueckt = (i) => padDrueckt(p, i, this.ruhe);
      // Stick: Totzone und sanfte Kennlinie; der Stick hat Vorrang vor dem Touch-Zug
      const ax = stickCurve(padStick(p, PAD_DRIVE.stick, this.ruhe));
      if (ax !== 0) {
        analog = ax;
        this.lastDevice = 'gamepad';
      }
      const zug = (i) => (zaehlt(p, 'knopf' + i, this.ruhe) && p.buttons[i]?.value) || 0;
      const rt = zug(PAD_DRIVE.gas[0]);
      const lt = zug(PAD_DRIVE.brake[0]);
      if (rt > PAD_ZUG) gasAn = Math.max(gasAn, Math.min(1, (rt - PAD_ZUG) / 0.9));
      if (lt > PAD_ZUG) brakeAn = Math.max(brakeAn, Math.min(1, (lt - PAD_ZUG) / 0.9));
      if (gedrueckt(PAD_DRIVE.gas[1])) padGas = true;
      if (gedrueckt(PAD_DRIVE.brake[1])) padBrake = true;
      if (rt > PAD_ZUG || lt > PAD_ZUG) this.lastDevice = 'gamepad';
      // Steuerkreuz: digital wie die Pfeiltasten (Zeitpunkt: letzte Meldung des Pads; nach t wartet die Kante wie eine
      // Taste auf ihren Teilschritt)
      const pt = p.timestamp > 0 && p.timestamp <= tNow ? Math.max(this.lastPoll, p.timestamp) : t;
      for (const [i, dir] of [[PAD_DRIVE.left, -1], [PAD_DRIVE.right, 1]]) {
        const id = 'pad' + p.index + ':' + i;
        const down = gedrueckt(i);
        if (down !== !!this.padSteer[id]) {
          this.padSteer[id] = down;
          if (down) {
            this.sk.press(id, dir, pt);
            this.pressed.add(dir < 0 ? 'left' : 'right');
            this.lastDevice = 'gamepad';
            this.anyKey = true;
          } else this.sk.release(id, pt);
        }
      }
      // Steuerkreuz hinauf und hinunter: hält Strom und Bremse wie bisher, und jeder neue Druck zählt wie der auf W oder S (im
      // Menü beim Mitleidskauf geht es damit durch die Waren)
      for (const [i, was] of [[PAD_DRIVE.gas[1], 'gas'], [PAD_DRIVE.brake[1], 'brake']]) {
        if (gedrueckt(i) && !this.padPrev[p.index + ':' + i]) this.pressed.add(was);
      }
      // Knöpfe: jeder neue Druck zählt als Taste (überspringt eine Szene wie an der Tastatur), die belegten lösen ihre
      // Aktion aus – pro Gamepad gemerkt, sonst löst ein zweites Pad den Knopf in jedem Bild neu aus
      p.buttons.forEach((b, i) => {
        const key = p.index + ':' + i;
        const down = !!b?.pressed;
        if (down && !this.padPrev[key]) {
          if (PAD_BUTTONS[i]) this.pressed.add(PAD_BUTTONS[i]);
          this.anyKey = true;
          this.lastDevice = 'gamepad';
        }
        this.padPrev[key] = down;
      });
    }
    for (const i in this.padWer) if (!seen.has(i)) this.vergissPad(i, t);
    this.sk.take(this.lastPoll, t, this.steerLog);
    this.takePedals(t, padGas, padBrake);
    this.lastPoll = t;
    this.analog = Math.max(-1, Math.min(1, analog));
    // steerKey: Lenktasten am Ende des Schritts (zu steerLog); steer: mit Taste deren Richtung, sonst der stufenlose Wert
    this.steerKey = this.sk.taken;
    this.steer = this.steerKey !== 0 ? this.steerKey : this.analog;
    this.lane = this.touch.lane;
    this.touch.lane = 0;
    // Den Trigger erst in Player mit der aufgebauten Kraft der Taste vergleichen.
    this.gasTrigger = gasAn;
    this.brakeTrigger = brakeAn;
    this.throttle = this.gasKey ? 1 : gasAn;
    this.brake = this.brakeKey ? 1 : brakeAn;
  }

  /** Rütteln: Gamepad (wo der Browser es kann) und Handy (Einstellung „Vibration“). */
  rumble(strength = 0.5, ms = 120) {
    if (!this.vibration) return;
    try {
      if (this.lastDevice === 'gamepad') {
        for (const p of this.pads) {
          const va = p && p.vibrationActuator;
          if (va && va.playEffect) {
            va.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * 0.6 + 0.2) }).catch(() => {});
          }
        }
      } else if (this.lastDevice === 'touch' && navigator.vibrate) navigator.vibrate(Math.round(ms * (0.5 + strength * 0.5)));
    } catch (e) {
      /* Rütteln ist Beiwerk */
    }
  }

  /** Wurde die Aktion seit dem letzten Bild gedrückt? */
  take(action) {
    if (this.pressed.has(action)) {
      this.pressed.delete(action);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
    this.anyKey = false;
    this.steerCancelled = false;
  }
}

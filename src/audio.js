// Geräusche mit der Web-Audio-API:
// E-Motor-Surren, Abrollgeräusch, Fahrtwind, Regen, Wischer-Motor, Hupe,
// Martinshorn, Spenden-Pling, OMI-Gong, Crash und kleine Jingles. Aufnahmen für die Kasse und den Wololo-Clip (WOLOLO).
//
// Wie laut etwas klingt, sagt vol nicht: Von einem schmal gefilterten Rauschen (noiseBurst) lässt der Filter nur einen
// kleinen Teil durch (bei 620 Hz und q 5 etwa ein Zwanzigstel), und schon nach einem Achtel seiner Dauer ist es auf ein
// Drittel gefallen. Darum waren bis zum 22.12.2026 (Code-Audit 11, Runde 63) das Rubbeln des Wischers, das Lachen vom
// Band, die Fugen der Fahrbahn, das ABS und das Klappern des beschädigten Wagens im Fahrgeräusch nicht zu hören. Jedes
// Geräusch steht in tools/lib/hoerprobe.mjs mit den Lagen, in denen man es hören muss; die Klick-Probe misst das nach.
import { clamp } from './util.js';
import { zufall } from './zufall.js';

// eigener Zufall (zufall.js): was nur das Bild oder den Klang ausschmückt, zieht nicht aus Math.random
const OPTIK = zufall('optik');

/**
 * Der Piepser des Radarwarners: n Doppeltöne (freq, je dur Sekunden, der zweite gap später), alle every Sekunden, ab
 * start; die Fahrgeräusche tragen so lange duck[1] (für duck[0] Sekunden). tools/radar-test.mjs prüft, dass er über
 * Motor, Abrollen und Wind bei 130 km/h zu hören ist.
 */
export const RADAR_BEEP = { freq: [2637, 3136], dur: 0.075, gap: 0.085, every: 0.2, n: 3, start: 0.05, vol: 0.07, duck: [0.75, 0.4] };

/**
 * Die Hupe (Audio.horn): Tiefton und Hochton eines Fanfarenpaars in Hz, ihre Anteile, leichte Verstimmung in Cent,
 * Einsatz in s, Ausklang (Zeitkonstante in s), Länge eines Tipps auf die Taste in s, Lautstärke und Schnarren.
 * Die Länge bleibt unter dem Abstand des Hupkonzerts (0,45 s), damit die drei Huper einzeln zu hören sind.
 */
export const HORN = { freq: [410, 512], mix: [1, 0.85], detune: [-4, 3], attack: 0.012, release: 0.022, dur: 0.36, vol: 0.065, rasp: 0.2 };

/**
 * Wololo (Chat-Aktion, data.js AKTIONEN): der einzige Clip aus einer Datei, url relativ zu index.html. Er läuft über ein
 * <audio>-Element (wie das Lied im Radio: so klingt er auch, wenn das Spiel per Doppelklick ohne Server läuft), mit
 * level() mal vol – also unter den Reglern Gesamt und Effekte, ohne Geräusche stumm. dur: Länge in s; so lange sind
 * Motor, Abrollen und Wind leiser (duck).
 */
export const WOLOLO = { url: 'audio/wololo.mp3', vol: 0.8, dur: 1.6, duck: 0.5 };

/**
 * Musik (Audio.musik: Herrn Schönnbruns Hymne, der Walzer zum Wasserspiel): update legt ihre Noten Stück für Stück auf
 * die Uhr des Audio-Kontexts, vor Sekunden im Voraus (so übersteht sie ein Bild, das hängt), über einen eigenen Knoten.
 * In der Pause blendet sie aus (blende: Zeitkonstante in s) und geht danach dort weiter, wo sie stand – im Takt mit der
 * Folge, deren Zeit auch steht; stopMusik bricht sie ab. spaet: Hing ein Bild länger als vor, entfällt eine Note, die
 * schon so viele Sekunden vorbei sein sollte, statt nachzuklappern. aus: so lange klingt die letzte Note eines Stücks
 * höchstens nach (s). (Audit 9, Befund ZS4, 16.12.2026: Der Walzer lag beim Beginn der Folge ganz im Voraus auf der Uhr
 * – er spielte über dem Pausenmenü zu Ende, in den Abspann und in die Startszene des nächsten Streams.)
 */
export const MUSIK = { vor: 1, spaet: 0.1, blende: 0.02, aus: 2 };

export class Audio {
  /** makeClip: baut das Abspielgerät für Wololo (im Browser ein <audio>-Element; die Prüfstände geben eine Attrappe). */
  constructor(makeClip = () => new window.Audio()) {
    this.makeClip = makeClip;
    this.wololoEl = null;
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.8;
    // Regler „Effekte“ (Einstellungen): alle Geräusche dieser Klasse, unter dem Gesamtregler volume
    this.effects = 1;
    this.ready = false;
    // kurz leiser (duckFor): bis duckUntil (Zeit des Audio-Kontexts) tragen Motor, Abrollen und Wind nur duckTo
    this.duckUntil = 0;
    this.duckTo = 1;
    // Musik (MUSIK): die laufenden Stücke, ihr Knoten (in der Pause keiner) und ob sie gerade steht
    this.stuecke = [];
    this.musikBus = null;
    this.musikSteht = false;
  }

  /** Ton anhalten (z. B. wenn der Tab in den Hintergrund geht). */
  suspend() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
  }

  /**
   * Ton fortsetzen (Tab wieder sichtbar, jede Nutzer-Geste über init): in jedem Zustand außer 'running' und 'closed'.
   * Neben 'suspended' kennt WebKit (Safari, jeder Browser auf dem iPhone) 'interrupted' – nach Anruf, Siri, Wecker oder
   * App-Wechsel. (Audit 8, Befund UT-8, 16.12.2026: Fortgesetzt wurde nur 'suspended'; nach einer solchen Unterbrechung
   * blieben Motor, Effekte und Klicks wohl stumm bis zum Neuladen – ein Verdacht, ohne iPhone nicht nachgestellt.)
   */
  resume() {
    const s = this.ctx && this.ctx.state;
    if (s && s !== 'running' && s !== 'closed') this.ctx.resume().catch(() => {});
  }

  /**
   * Muss nach einer Nutzer-Geste aufgerufen werden. Ohne Web Audio bleibt das Spiel still. (Audit 11, Befund B3,
   * 18.12.2026: Fehlte der Konstruktor, war das abgefangen; warf er – älteres Safari bei zu vielen Audio-Kontexten,
   * Erweiterungen, die Web Audio sperren –, flog der Fehler aus startRun, und „Losfahren“ tat nichts. Jetzt bleibt der
   * Ton aus, ready falsch, und es wird nicht bei jeder Geste ein neuer Kontext versucht.)
   */
  init() {
    if (this.ctx) {
      this.resume();
      return;
    }
    if (this.ohneTon) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.aufbauen(new AC());
    } catch (e) {
      try {
        this.ctx?.close?.()?.catch?.(() => {});
      } catch (e2) {
        // (schon zu)
      }
      this.ctx = null;
      this.master = null;
      this.ready = false;
      this.ohneTon = true;
      console.warn('Mini Adam: kein Ton (Web Audio nicht verfügbar)', e);
    }
  }

  /** Den Graphen der Geräusche auf dem Kontext ctx aufbauen (init). */
  aufbauen(ctx) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.level();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    this.amb = ctx.createGain();
    this.amb.connect(this.master);

    // Rauschquelle
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = OPTIK.random() * 2 - 1;
    this.noiseBuf = buf;
    const noise = () => {
      const n = ctx.createBufferSource();
      n.buffer = buf;
      n.loop = true;
      n.start();
      return n;
    };

    // E-Motor: zwei Töne + Inverter-Pfeifen
    this.motor = ctx.createGain();
    this.motor.gain.value = 0;
    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'bandpass';
    motorFilter.Q.value = 2;
    this.motorFilter = motorFilter;
    this.oscA = ctx.createOscillator();
    this.oscA.type = 'sawtooth';
    this.oscB = ctx.createOscillator();
    this.oscB.type = 'sine';
    this.oscA.connect(motorFilter);
    this.oscB.connect(motorFilter);
    motorFilter.connect(this.motor).connect(this.amb);
    this.oscA.start();
    this.oscB.start();
    this.whine = ctx.createOscillator();
    this.whine.type = 'sine';
    this.whineGain = ctx.createGain();
    this.whineGain.gain.value = 0;
    this.whine.connect(this.whineGain).connect(this.amb);
    this.whine.start();

    // Abrollen
    const road = noise();
    this.roadFilter = ctx.createBiquadFilter();
    this.roadFilter.type = 'lowpass';
    this.roadGain = ctx.createGain();
    this.roadGain.gain.value = 0;
    road.connect(this.roadFilter).connect(this.roadGain).connect(this.amb);
    // Wind
    const wind = noise();
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 700;
    this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    wind.connect(this.windFilter).connect(this.windGain).connect(this.amb);
    // Regen auf dem Dach
    const rain = noise();
    const rf = ctx.createBiquadFilter();
    rf.type = 'highpass';
    rf.frequency.value = 1800;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    rain.connect(rf).connect(this.rainGain).connect(this.amb);
    // Martinshorn
    this.siren = ctx.createOscillator();
    this.siren.type = 'triangle';
    this.sirenGain = ctx.createGain();
    this.sirenGain.gain.value = 0;
    const sf = ctx.createBiquadFilter();
    sf.type = 'lowpass';
    sf.frequency.value = 2200;
    this.siren.connect(sf).connect(this.sirenGain).connect(this.sfx);
    this.siren.start();
    this.ready = true;
    this.rainTick = 0;
  }

  /** Lautstärke aller Geräusche: Gesamtregler mal Effekte-Regler, stumm ohne Geräusche. */
  level() {
    return this.enabled ? clamp(this.volume * this.effects, 0, 1) : 0;
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.05);
  }

  /** Laufende Geräusche an den Fahrzustand anpassen. */
  update(dt, { speed, throttle, rain: schauer, flocken = 0, sirenLevel, inCabin = true, paused = false, squeal = 0, rattle = 0, abs = 0, rough = 0 }) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const v = paused ? 0 : speed;
    const cab = inCabin ? 1 : 0.7;
    const duck = t < this.duckUntil ? this.duckTo : 1;
    this.oscA.frequency.setTargetAtTime(60 + v * 7.5, t, 0.05);
    this.oscB.frequency.setTargetAtTime(120 + v * 15, t, 0.05);
    this.motorFilter.frequency.setTargetAtTime(300 + v * 30, t, 0.05);
    this.motor.gain.setTargetAtTime(paused ? 0 : (0.012 + throttle * 0.03 + v * 0.0004) * cab * duck, t, 0.08);
    this.whine.frequency.setTargetAtTime(500 + v * 48, t, 0.05);
    this.whineGain.gain.setTargetAtTime(paused ? 0 : (0.0025 + throttle * 0.006) * Math.min(1, v / 8) * duck, t, 0.08);
    // Abrollen: ein rauer Belag (Ort, Standstreifen: game/fahrbahn.js) rauscht lauter und tiefer
    this.roadFilter.frequency.setTargetAtTime((200 + v * 22) * (1 - 0.3 * rough), t, 0.1);
    this.roadGain.gain.setTargetAtTime(paused ? 0 : clamp(v / 60, 0, 1) * 0.11 * (0.85 + 0.8 * rough) * cab * duck, t, 0.1);
    this.windGain.gain.setTargetAtTime(paused ? 0 : clamp((v / 65) ** 2, 0, 1) * 0.08 * duck, t, 0.1);
    this.windFilter.frequency.setTargetAtTime(500 + v * 14, t, 0.1);
    // Schnee fällt lautlos aufs Dach
    const rain = schauer * (1 - flocken);
    this.rainGain.gain.setTargetAtTime(paused ? 0 : rain * 0.05 * (0.7 + v / 120), t, 0.3);
    // Tropfen-Ticks
    if (!paused && rain > 0.1) {
      this.rainTick -= dt;
      if (this.rainTick <= 0) {
        this.rainTick = 0.02 + OPTIK.random() * 0.12 / rain;
        this.tick(2000 + OPTIK.random() * 3000, 0.012 * rain);
      }
    }
    // Martinshorn (zwei Töne, eine Quarte auseinander)
    const ph = (t % 1.4) < 0.7;
    this.siren.frequency.setTargetAtTime(ph ? 440 : 587, t, 0.01);
    this.sirenGain.gain.setTargetAtTime(paused ? 0 : sirenLevel * 0.05, t, 0.1);
    // Reifen an der Haftgrenze, Klappern des beschädigten Wagens
    if (squeal > 0 || this.squealGain) this.squeal(paused ? 0 : squeal);
    if (!paused) this.rattle(rattle, v, dt);
    // ABS: leises, schnelles Rattern der Bremse bei Vollbremsung (abs 0 … 1, mit Sportbremsen sanfter)
    this.absT = (this.absT || 0) - dt;
    if (!paused && abs > 0 && this.absT <= 0) {
      this.absT = 1 / 14;
      this.noiseBurst(0.05, 0.28 * abs * cab * duck, { type: 'bandpass', freq: 330 + OPTIK.random() * 60, q: 1.2 });
    }
    this.musikTakt(t, paused);
  }

  // --- Kaugummiautomat (scenes/kaugummi-ton.js sagt, wann) ----------------------------------------------------------

  /** Mini Adam steigt aus: Tür auf und zu, der Karton aus Alsfeld plumpst auf den Gehweg. */
  kgAussteigen() {
    this.tuer(0);
    this.noiseBurst(0.12, 0.09, { type: 'lowpass', freq: 260, q: 1.4, when: 0.55 });
    this.tone(150, 0.1, 'triangle', 0.05, 0.55, 90);
  }

  /** Mini Adam steigt wieder ein: Tür zu. */
  kgEinsteigen() {
    this.tuer(0, true);
  }

  /** Autotür: das Schloss klickt auf, (zu: nur) der dumpfe Schlag. */
  tuer(when = 0, nurZu = false) {
    if (!nurZu) this.tone(1900, 0.025, 'square', 0.0375, when, 1300);
    const w = when + (nurZu ? 0 : 0.32);
    this.noiseBurst(0.14, 0.325, { type: 'lowpass', freq: 220, q: 1.1, when: w });
    this.tone(95, 0.12, 'sine', 0.225, w, 70);
    this.tone(2400, 0.02, 'square', 0.025, w + 0.01, 1800);
  }

  /**
   * Münze in den Schlitz: ein heller Blechklang, dann klimpert sie innen hinunter. fluss: Es geht Schlag auf Schlag, dann
   * nur der Blechklang, leiser.
   */
  kgMuenze(fluss = false) {
    const v = fluss ? 0.45 : 1;
    this.tone(3520, 0.16, 'sine', 0.14 * v);
    this.tone(5280, 0.09, 'sine', 0.072 * v);
    if (!fluss) for (let i = 0; i < 4; i++) this.tone(2400 - i * 260, 0.035, 'triangle', 0.088 * (1 - i * 0.18), 0.1 + i * 0.055 - i * i * 0.006);
  }

  /**
   * Mini Adam dreht den Griff (der Besitzer, 17.12.2026: „mir wäre lieber, wenn man Mini Adam hört, wie er beim Automaten
   * dreht“). Jeder Zahn der Ratsche klingt gleich. Ein Treffer klingt erst bei der Ausgabe.
   */
  kgRaste() {
    this.noiseBurst(0.024, 0.24, { type: 'bandpass', freq: 1800, q: 3 });
    this.tone(720, 0.03, 'square', 0.026, 0, 540);
  }

  /** … und hält ihn an: Die Scheibe fällt mit einem satten Klack-Klonk in die Raste. */
  kgHalt() {
    this.noiseBurst(0.09, 0.4, { type: 'lowpass', freq: 520, q: 2 });
    this.tone(150, 0.14, 'sine', 0.14, 0, 95);
    this.tone(1250, 0.04, 'square', 0.03, 0.005, 900);
  }

  /** Ein Treffer, q (0 … 1) des Ziels ist geschafft: Jeder klingt etwas höher als der davor. */
  kgTreffer(q = 0) {
    const f = 523.25 * 2 ** Math.min(1, Math.max(0, +q || 0));
    this.tone(f, 0.12, 'triangle', 0.075);
    this.tone(f * 1.5, 0.22, 'sine', 0.05, 0.06);
  }

  /**
   * Das Ding rollt in die Ausgabe und schlägt an die Klappe: ein Kaugummi dumpf (tock), eine Kapsel mit
   * Glibber-Spielzeug hohl und plastikhell; zwei auf einmal (doppelt) klackern zweimal.
   */
  kgFall(kapsel = false, doppelt = false) {
    this.noiseBurst(0.22, 0.045, { type: 'bandpass', freq: 520, q: 2, slideTo: 300 });
    const hit = (w) => {
      if (kapsel) {
        this.tone(1250, 0.06, 'triangle', 0.075, w, 1050);
        this.tone(640, 0.08, 'sine', 0.0525, w + 0.005);
      } else {
        this.tone(520, 0.07, 'sine', 0.09, w, 380);
        this.noiseBurst(0.03, 0.06, { type: 'lowpass', freq: 900, when: w });
      }
    };
    hit(0.2);
    hit(0.31);
    if (doppelt) {
      hit(0.27);
      hit(0.38);
    }
  }

  /** Scambetrug: Der Griff ist herum, aber es fällt nichts – nur ein hohles Klonk im leeren Schacht. */
  kgLeer() {
    this.tone(180, 0.22, 'sine', 0.05, 0.12, 150);
    this.noiseBurst(0.08, 0.025, { type: 'bandpass', freq: 380, q: 6, when: 0.12 });
  }

  /** Die Blechklappe der Ausgabe geht auf (ein kurzes Quietschen). */
  kgKlappe() {
    this.tone(1650, 0.11, 'sawtooth', 0.048, 0, 2150);
    this.noiseBurst(0.04, 0.12, { type: 'highpass', freq: 2500 });
  }

  /** … und schlägt wieder zu. */
  kgKlappeZu() {
    this.noiseBurst(0.04, 0.3, { type: 'bandpass', freq: 1400, q: 1.5 });
    this.tone(880, 0.05, 'square', 0.075, 0, 700);
  }

  /** Mini Adam schaut in die leere Klappe: ein trauriges „Wah-wah-wah-waaah“ wie eine gestopfte Posaune. */
  kgScam() {
    const t = [[0, 392, 0.2], [0.22, 370, 0.2], [0.44, 349.23, 0.2], [0.66, 329.63, 0.6]];
    for (const [w, f, d] of t) {
      this.tone(f, d, 'sawtooth', 0.022, w, d > 0.3 ? f * 0.94 : null);
      this.tone(f / 2, d, 'sine', 0.02, w);
    }
  }

  /** Wette gewonnen: ein kleiner Tusch. */
  kgJa() {
    [659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.06, i * 0.09));
    this.tone(1318.5, 0.45, 'sine', 0.04, 0.27);
  }

  /** Wette verloren: zwei Töne hinunter, nicht weiter schlimm. */
  kgNein() {
    this.tone(392, 0.2, 'triangle', 0.06);
    this.tone(311.13, 0.42, 'triangle', 0.055, 0.2);
  }

  /** Ein Rad über eine Fuge (game/fahrbahn.js): ein dumpfes Klack, power 0 … 1. */
  thump(power) {
    if (!this.ready || power <= 0) return;
    this.noiseBurst(0.07 + 0.05 * power, 0.12 + 0.42 * power, { type: 'lowpass', freq: 300 + 250 * power, q: 1 });
  }

  // --- Einmal-Geräusche ------------------------------------------------
  env(node, t0, a, peak, decay) {
    // schon vor t0 leise: Bis zu ihrem ersten Ereignis trägt eine Verstärkung ihren Grundwert 1. Fällt der Start der
    // Quelle auf den Abtastwert davor, geht ein Knacks in voller Stärke durch – hörbar bei Rauschen mit Hochpass, der den
    // Sprung vom Stillstand auf den ersten Rauschwert ganz durchlässt (16.12.2026, OfflineAudioContext: Spitze 0,71
    // statt 0,18 in der Hörprobe am Kaugummiautomaten; betraf auch Plätschern in BrunnenTV-Hymne und Wasserspiel)
    node.gain.value = 0.0001;
    node.gain.setValueAtTime(0.0001, t0);
    node.gain.exponentialRampToValueAtTime(peak, t0 + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t0 + a + decay);
  }

  /** Ein Ton (out: wohin er klingt, sonst zu den Geräuschen). */
  tone(freq, dur = 0.2, type = 'sine', vol = 0.15, when = 0, slideTo = null, out = this.sfx) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = ctx.createGain();
    this.env(g, t0, 0.008, vol, dur);
    o.connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  /** Ein Rauschen (out: wohin es klingt, sonst zu den Geräuschen; versatz: wo im Rauschen es beginnt, sonst zufällig). */
  noiseBurst(dur, vol, { type = 'lowpass', freq = 1000, q = 0.7, when = 0, slideTo = null, out = this.sfx, versatz = null } = {}) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t0, 0.01, vol, dur);
    n.connect(f).connect(g).connect(out);
    n.start(t0, versatz ?? OPTIK.random());
    n.stop(t0 + dur + 0.05);
  }

  tick(freq, vol) {
    this.tone(freq, 0.03, 'sine', vol);
  }

  /** Ein Stift am Glücksrad schnellt am Zeiger vorbei (memes.js radDreht): ein kurzes, trockenes Klack. */
  radKlack() {
    this.noiseBurst(0.025, 0.19, { type: 'bandpass', freq: 2600, q: 2.4 });
    this.tone(820, 0.03, 'triangle', 0.06);
  }

  nomiChime() {
    this.tone(1318.5, 0.35, 'sine', 0.09);
    this.tone(987.8, 0.5, 'sine', 0.08, 0.14);
    this.tone(2637, 0.2, 'sine', 0.02, 0.0);
  }

  naviAlert() {
    this.tone(880, 0.12, 'sine', 0.1);
    this.tone(1174.7, 0.18, 'sine', 0.1, 0.13);
  }

  pling() {
    this.tone(1567.98, 0.25, 'triangle', 0.08);
    this.tone(2093, 0.4, 'sine', 0.06, 0.06);
  }

  /** Kurze Bestätigung des Kartenlesers. Mono, 16 kHz, PCM 8 Bit (Sound), auch offline ohne Ladezeit. */
  kasse() {
    if (!this.ready) return;
    if (!this.kassenton) {
      const pcm = atob('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAP8AAQD/AAEA/wABAP8AAQAAAAEA/wABAP8AAQD/AQH//wEB//8CAf4AAgD+AAIA/gECAP4BAgD+AAIB/f8DAf3/BAH9/gQC/P4EA/z9BAT8+wQF+/oFB/v5BQf6+QYI+vgFB/v4BAn99gMK/vUCDP7zAg3+8gIP/vEADwDw/hAD7fwTA+z9FAPt/RMD7PwTA+78EATw+Q4I8/YLCvb1CQv48gUP++8FE/vsBRX86gMY/uYCG/3iAx/94QUh/OAGIPzjBBv+6AAXAun6Fwjo9xoL5PQdDuP1HQvn9xkM6/UYD+vzGBDr8BUS7e8SEvHuDhX06wwX9ucJGvbhCCD33Qkk99sJJPXaCiX12woj9t4JIvrgAx8B4fofB933JAjb+ScI2vklB9z3Iwnd9CEP4e4gFN7rIxTa7CQT3+4eFefqGRzr4hQj7toTKurTGSzk1B0t5dYcK+jWFyrs1xIq8NYPK/XYCyn52QQoANn9KQfY+SsK1/grC9f1LA7W9CwQ2vInE93uJhTa7CYU3O0jFuLpHh3o4xgi7NwTJevYFinp2Rko6tsWKO/XDi320Qoz98sJOfbGDz3uxRM47soPN/XJCTz8wgVC+bsHRPW5DkfvvxY/7skRNfTNBjP+ywA4A8n9OwfI/TwFxfw4Asn7NAfO+TUMzvc2C832MAjQ9SwL1/UmEeLuHhrk4Rog4tkcKOTZICzl1x8t49MbLOXQGTLnzh835M8iNOHPHC7izhgw6c4VNe/MEzvwwxI96MEVO+rFFj3wxxI98sMNPPPDCj32xA1A98oQN/fQBi79zvwyBMr8PAnH+z4JxPo8AsT9NALQ/DAM1vYwEdTxKQ3Y7iAS4+scHO3lEiP01ggu9MkKNvLJEDnzzA8288oKNPLHBzT4ygY4/84DNALP+isFz/EsENDrNRzN6D0ew+M+F7vlPBLD7DsXzO03Gc3mMRnL4DAbzOM0HtDpMxnS5ikY0d4nHdTfLCTa5C0j2+EnHtjfIR3f4Rwl7NwZLu3VFivq0w4n8dYLL/7WCDP/0AAy/sX+N/jECTr4zg40/NMBLAHN9C4MzO03G8zqQB/E5D4bv905H8PbPivH2kEux9g5J8XQLybL0Swx29EpOeLKHjngwBg44MQaOOnPGTby0Awy98gANf3FADwEygI+Bcr9MwLK8igH0+4nGN3pLSLZ4ykc1NsiHtfZJSnf3Sks4NojJ9rUICPX2iYi3uUmJuTcHynbzCAs084sL9PWNzHO2Tciyd0pGNThIx/h5CUk4+QhHt/eGRre4B4e5egiIunmHh/i2xkb2dogHt3oKiDh6icY2OUgENXmIRLb8CsW3/UpD9rxHwTZ8hkH5vUZE+/xGhjp5xYV4eMZF+TrIRvo8R4V6OwTDeboDhHs6xUZ8fAVFfLtCw/y6gQQ+u8EFQf0/xQJ8PUNCO/xCw308Q4T9PISDvD3DgXy+wkC+AAH//4EAQAD//0EAvr/BgD5AQf/+gIG/vsCBP79AQL//gACAP4AAgD/AAEA/wABAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQD/AAEA/wEB//8BAP8AAQD/AAEA/wABAP8AAQD/AAEA/wABAP8AAQAAAAAAAAAAAAAAAAAAAAAAAAABAP8AAQD/AAEA/wABAP8AAQD/AAEA/wABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
      this.kassenton = this.ctx.createBuffer(1, pcm.length, 16000);
      const kanal = this.kassenton.getChannelData(0);
      for (let i = 0; i < pcm.length; i++) kanal[i] = (pcm.charCodeAt(i) << 24 >> 24) / 1024;
    }
    const ton = this.ctx.createBufferSource();
    ton.buffer = this.kassenton;
    ton.connect(this.sfx);
    ton.start(this.ctx.currentTime);
    ton.stop(this.ctx.currentTime + 0.114);
  }

  coin() {
    this.tone(987.8, 0.08, 'square', 0.04);
    this.tone(1318.5, 0.3, 'square', 0.04, 0.07);
  }

  /**
   * Haarscharf überholt (Game.onNearMiss): zwei leise, helle Töne nach oben – kein Rauschen, kein Zischen. Mit jedem
   * Manöver einer Serie (n) liegen sie einen Ganzton höher, höchstens fünf Stufen.
   */
  clip(n = 1) {
    if (!this.ready) return;
    const k = 2 ** ((2 * Math.min(Math.max(n, 1) - 1, 5)) / 12);
    this.tone(784 * k, 0.09, 'triangle', 0.045);
    this.tone(1175 * k, 0.16, 'triangle', 0.04, 0.075);
  }

  chime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.07, i * 0.07));
  }

  bad() {
    this.tone(330, 0.25, 'sawtooth', 0.05, 0, 180);
  }

  /** Rempler, je nach Zone und Wucht (m/s) etwas anders – immer mit einem kleinen Plüsch-„Boing“. */
  crash(zone = 'front', power = 8) {
    const k = clamp(0.55 + power / 25, 0.55, 1);
    if (zone === 'left' || zone === 'right') {
      this.tone(95, 0.35, 'sine', 0.35 * k, 0, 45);
      this.noiseBurst(0.4, 0.22 * k, { type: 'bandpass', freq: 2200, slideTo: 700, q: 2 });
    } else if (zone === 'rear') {
      this.tone(110, 0.4, 'sine', 0.4 * k, 0, 40);
      this.noiseBurst(0.3, 0.28 * k, { freq: 2400, slideTo: 400 });
      this.tone(1900, 0.06, 'square', 0.025 * k, 0.05);
    } else {
      this.tone(70, 0.5, 'sine', 0.5 * k, 0, 30);
      this.noiseBurst(0.45, 0.4 * k, { freq: 1800, slideTo: 300 });
      this.noiseBurst(0.25, 0.18 * k, { type: 'bandpass', freq: 3500, q: 3, when: 0.03 });
    }
    this.tone(420, 0.22, 'sine', 0.05, 0.08, 230);
  }

  /** Reifen quietschen an der Haftgrenze (0 … 1), läuft dauerhaft und wird nur lauter oder leiser. */
  squeal(level) {
    if (!this.ready) return;
    const ctx = this.ctx;
    if (!this.squealGain) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      n.loop = true;
      this.squealFilter = ctx.createBiquadFilter();
      this.squealFilter.type = 'bandpass';
      this.squealFilter.Q.value = 9;
      this.squealGain = ctx.createGain();
      this.squealGain.gain.value = 0;
      n.connect(this.squealFilter).connect(this.squealGain).connect(this.sfx);
      n.start();
    }
    const t = ctx.currentTime;
    const l = clamp(level, 0, 1);
    this.squealFilter.frequency.setTargetAtTime(1150 + 380 * l + Math.sin(t * 9) * 40, t, 0.05);
    this.squealGain.gain.setTargetAtTime(l * l * 0.07, t, 0.08);
  }

  /** Leises Klappern, das mit dem Schaden wächst (0 … 3) – nur bei Fahrt. */
  rattle(level, speed, dt) {
    if (!this.ready || level <= 0 || speed < 3) return;
    this.rattleT = (this.rattleT || 0) - dt;
    if (this.rattleT > 0) return;
    this.rattleT = (0.09 + OPTIK.random() * 0.5) / (0.4 + level * 0.45) / Math.min(1.5, 0.5 + speed / 40);
    const f = 900 + OPTIK.random() * 1600;
    this.noiseBurst(0.04, 0.015 + level * 0.03, { type: 'bandpass', freq: f, q: 5 });
    if (level >= 2 && OPTIK.random() < 0.3) this.tone(380 + OPTIK.random() * 300, 0.03, 'triangle', 0.012 + level * 0.005);
  }

  scrape() {
    this.noiseBurst(0.35, 0.12, { type: 'bandpass', freq: 2600, q: 6 });
  }

  whoosh() {
    this.noiseBurst(0.5, 0.18, { type: 'bandpass', freq: 400, slideTo: 2500, q: 1.5 });
  }

  /** Die stehenden Wischer rucken: Der Motor stößt an, das Gummi klebt. */
  wiperTwitch() {
    this.tone(75, 0.14, 'sawtooth', 0.06);
    this.tone(300, 0.12, 'triangle', 0.045, 0, 210);
    this.noiseBurst(0.09, 0.27, { type: 'bandpass', freq: 900, q: 3 });
  }

  wiperSweep() {
    this.tone(70, 0.9, 'sawtooth', 0.035);
    this.tone(1400, 0.35, 'sine', 0.012, 0.2, 1800);
  }

  /** Der Wischermotor zieht an und verhungert (Beginn eines Versuchs, der hängen bleibt). */
  wiperStrain() {
    this.tone(72, 0.34, 'sawtooth', 0.07, 0, 128);
    this.tone(290, 0.32, 'triangle', 0.03, 0.02, 520);
  }

  /** Das Gummi rubbelt über die Scheibe: n ganz kurze Stöße (when = Verzögerung in s). */
  wiperStutter(n = 4, when = 0) {
    for (let i = 0; i < n; i++) {
      this.noiseBurst(0.04, 0.4, { type: 'bandpass', freq: 620 + 90 * i, q: 3, when: when + i * 0.045 });
    }
  }

  /** Der Motor gibt auf: kurzes, absinkendes Brummen. */
  wiperGiveUp() {
    this.tone(96, 0.3, 'sawtooth', 0.045, 0, 52);
    this.tone(384, 0.28, 'triangle', 0.03, 0, 208);
  }

  /** Der Wischer fällt auf den Anschlag der Parkstellung zurück. */
  wiperClack() {
    this.tone(170, 0.05, 'triangle', 0.055, 0, 85);
    this.noiseBurst(0.022, 0.04, { type: 'highpass', freq: 2400 });
  }

  /** Trockenes Gummi quietscht über trockenes Glas (Fehlalarm ohne Regen). */
  wiperSqueak() {
    this.tone(880, 0.12, 'triangle', 0.03, 0, 1480);
    this.tone(1020, 0.14, 'triangle', 0.028, 0.17, 1720);
    this.noiseBurst(0.1, 0.012, { type: 'bandpass', freq: 2600, q: 12, when: 0.02 });
    this.noiseBurst(0.1, 0.012, { type: 'bandpass', freq: 3000, q: 12, when: 0.19 });
  }

  /**
   * Die Hupe: ein Paar Fanfaren wie unter der Stoßstange, Tiefton und Hochton eine große Terz auseinander (HORN).
   * Beide klingen gleich laut, solange gehupt wird – kein abklingendes Pling –, setzen in ein paar Millisekunden ein
   * und verstummen ebenso kurz, ohne Knacken und ohne Tonhöhenrutschen. Den blechernen Klang macht die Membran:
   * ein Obertonspektrum mit einer Resonanz um 2,6 kHz (hornWave), dazu ein Hauch Schnarren aus gefiltertem Rauschen.
   * Hochton und Tiefton schwingen wie zwei echte Hörner nicht ganz gleich, daher die leichte Schwebung.
   */
  horn(dur = HORN.dur) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + 0.005;
    const t1 = t0 + dur;
    const end = t1 + HORN.release * 6;
    // ein Ausgang für beide Hörner: Einsatz (kurz etwas kräftiger, wie die anschlagende Membran), Halten, Ausklang
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t0);
    out.gain.linearRampToValueAtTime(HORN.vol * 1.15, t0 + HORN.attack);
    out.gain.setTargetAtTime(HORN.vol, t0 + HORN.attack, 0.04);
    out.gain.setTargetAtTime(0, t1, HORN.release);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;
    lp.Q.value = 0.5;
    out.connect(lp).connect(this.sfx);
    HORN.freq.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.setPeriodicWave(this.hornWave(f));
      o.frequency.setValueAtTime(f, t0);
      o.detune.setValueAtTime(HORN.detune[i], t0);
      const g = ctx.createGain();
      g.gain.value = HORN.mix[i];
      o.connect(g).connect(out);
      o.start(t0);
      o.stop(end);
    });
    // Schnarren der Membran
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 3;
    const ng = ctx.createGain();
    ng.gain.value = HORN.rasp;
    n.connect(bp).connect(ng).connect(out);
    n.start(t0, OPTIK.random());
    n.stop(end);
  }

  /** Die Schwingungsform eines Horns mit Grundton f (einmal gebaut, dann gemerkt). */
  hornWave(f) {
    this.hornWaves = this.hornWaves || new Map();
    let w = this.hornWaves.get(f);
    if (w) return w;
    const N = Math.min(40, Math.floor(6000 / f));
    const re = new Float32Array(N + 1);
    const im = new Float32Array(N + 1);
    for (let k = 1; k <= N; k++) {
      // abfallende Obertöne, die Membranresonanz hebt die um 2,6 kHz an
      const res = Math.exp(-(((k * f - 2600) / 900) ** 2));
      im[k] = (k ** -0.85) * (1 + 1.6 * res) * (k % 2 ? 1 : 0.8);
    }
    w = this.ctx.createPeriodicWave(re, im);
    this.hornWaves.set(f, w);
    return w;
  }

  flash() {
    this.noiseBurst(0.05, 0.15, { type: 'highpass', freq: 3000 });
    this.tone(3200, 0.6, 'sine', 0.02, 0.05, 6000);
  }

  megafon() {
    this.tone(900, 0.4, 'square', 0.04, 0, 1300);
  }

  /** Ding-Dong aus dem Lautsprecher eines Markts, gleich wird jemand ausgerufen (die Großfamilie, game/lafamila.js). */
  marktGong() {
    [[0, 830.6], [0.45, 622.25]].forEach(([t, f]) => {
      this.tone(f, 0.75, 'sine', 0.11, t);
      this.tone(f * 3, 0.25, 'sine', 0.012, t);
    });
  }

  /** Die Frequenzen gehen weg (die Großfamilie): ein Pfeifen, das nach unten rutscht, dann secs Sekunden Rauschen wie zwischen zwei Sendern. */
  rauschen(secs) {
    this.tone(2600, 0.7, 'sine', 0.035, 0, 180);
    this.noiseBurst(secs, 0.1, { type: 'bandpass', freq: 2600, q: 0.6, when: 0.15, slideTo: 900 });
  }

  /** Das Abspielgerät für Wololo (einmal gebaut; null, wo es keins gibt, etwa ohne Browser). */
  clipGeraet() {
    if (!this.wololoEl) {
      try {
        this.wololoEl = this.makeClip();
      } catch (e) {
        return null;
      }
      this.wololoEl.preload = 'auto';
    }
    return this.wololoEl;
  }

  /**
   * iPhone/iPad (WebKit): Das Abspielgerät von Wololo spielt ohne Nutzer-Geste erst, wenn es einmal in einer gestartet
   * wurde (wie das Radio, radio.js unlock). main.js ruft das in jeder Geste, bis es geklappt hat: ohne Adresse starten
   * und gleich anhalten (still), nur solange es nichts spielt. (Audit 9, Befund BR2, 16.12.2026: Wololo kommt aus dem
   * Chat, nie in einer Geste – auf dem iPhone spielte der Clip nie.)
   */
  unlockClip() {
    if (this.clipFrei || this.clipOffen) return;
    const el = this.clipGeraet();
    if (!el || el.paused === false) return;
    const p = el.play?.();
    el.pause?.();
    if (!p || !p.then) {
      this.clipFrei = true;
      return;
    }
    // (abgelehnt mit NotAllowedError: Diese Geste zählte nicht als Geste – die nächste versucht es wieder)
    this.clipOffen = true;
    p.then(
      () => (this.clipFrei = true),
      (e) => (this.clipFrei = !e || e.name !== 'NotAllowedError'),
    ).finally(() => (this.clipOffen = false));
  }

  /** Wololo abspielen (von vorn, auch wenn er noch läuft). Gibt die Lautstärke zurück (0: stumm, nichts gespielt). */
  wololo() {
    const v = this.level() * WOLOLO.vol;
    if (!(v > 0)) return 0;
    const el = this.clipGeraet();
    if (!el) return 0;
    // (die Adresse erst beim ersten Wololo: Freigegeben wird das Gerät ohne, unlockClip)
    if (!el.src) el.src = WOLOLO.url;
    try {
      el.currentTime = 0;
    } catch (e) {
      /* noch nicht geladen: startet ohnehin von vorn */
    }
    el.volume = v;
    const p = el.play?.();
    if (p && p.catch) p.catch(() => {});
    this.duckFor(WOLOLO.dur, WOLOLO.duck);
    return v;
  }

  /** Der Brunnen antwortet im Interview (game/rubriken.js): Plätschern und ein paar Blasen, die aufsteigen. */
  brunnenBlubb() {
    this.noiseBurst(1.2, 0.05, { type: 'bandpass', freq: 900, q: 0.8, slideTo: 1600 });
    const blasen = [[0.05, 320], [0.28, 410], [0.46, 290], [0.7, 480], [0.95, 360]];
    for (const [w, f] of blasen) this.tone(f, 0.09, 'sine', 0.07, w, f * 2.4);
  }

  /**
   * Ein Piepton mit flachem Dach: in 6 ms an, gleich laut gehalten, in 12 ms aus. Ein abklingender Ton (tone) hat seine
   * Kraft in den ersten 20 ms – so einer geht bei 130 km/h unter Abrollen und Wind unter.
   */
  beep(freq, dur, vol, when = 0, type = 'square') {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    const g = ctx.createGain();
    // (wie env: schon vor t0 still)
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
    g.gain.setValueAtTime(vol, t0 + dur - 0.012);
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(g).connect(this.sfx);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  /** Motor, Abrollen und Wind für secs Sekunden auf den Anteil to (update führt es aus, sanft wie jede Änderung). */
  duckFor(secs, to) {
    if (!this.ready) return;
    this.duckUntil = this.ctx.currentTime + secs;
    this.duckTo = to;
  }

  /**
   * Radarwarner: drei Doppelpiepser des kleinen Kästchens, hoch und höher (RADAR_BEEP) – über 2 kHz, wo das Ohr am
   * besten hört und Abrollen und Fahrtwind kaum noch Kraft haben; solange er piept, sind die Fahrgeräusche leiser.
   * OMIs Gong folgt, wenn er fertig ist (game.js RADAR.lead).
   */
  radar() {
    const B = RADAR_BEEP;
    this.duckFor(B.duck[0], B.duck[1]);
    for (let i = 0; i < B.n; i++) B.freq.forEach((f, k) => this.beep(f, B.dur, B.vol, B.start + i * B.every + k * B.gap));
  }

  /** Gang gewechselt: R zwei kurze steigende Zirper (wie der Radarwarner, nur leiser), D einer. */
  gear(g) {
    if (g === 'R') for (let i = 0; i < 2; i++) this.tone(1397, 0.07, 'triangle', 0.04, i * 0.11, 1568);
    else this.tone(1175, 0.07, 'triangle', 0.035, 0, 1319);
  }

  /** Ladestecker löst sich: die Verriegelung der Buchse klickt, das Relais in der Säule fällt dumpf ab. */
  unplug() {
    this.tone(2637, 0.02, 'square', 0.02, 0, 1568);
    this.tone(196, 0.07, 'triangle', 0.06, 0.03, 98);
    this.tone(2093, 0.02, 'square', 0.012, 0.12, 1319);
  }

  click() {
    this.tone(1200, 0.04, 'square', 0.02);
  }

  jingle() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.06, i * 0.12));
  }

  /** Zuschlag der Auktion: ein Hammerschlag, dann eine kurze Fanfare. */
  /** Gong der Navi-Durchsage (ein neues Ziel): drei Töne abwärts wie am Bahnsteig, laut genug für ein großes Ding. */
  naviGong() {
    [[0, 987.77], [0.32, 783.99], [0.64, 659.25]].forEach(([t, f]) => {
      this.tone(f, 0.7, 'sine', 0.13, t);
      this.tone(f * 2, 0.35, 'sine', 0.02, t);
    });
  }

  zuschlag() {
    this.noiseBurst(0.08, 0.12, { type: 'lowpass', freq: 900 });
    [392, 523.25, 659.25].forEach((f, i) => this.tone(f, 0.11, 'square', 0.035, 0.12 + i * 0.1));
    this.tone(783.99, 0.5, 'triangle', 0.07, 0.42);
    this.tone(1046.5, 0.45, 'sine', 0.03, 0.44);
  }

  brunnenJingle() {
    [392, 523.25, 659.25, 523.25, 784].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.07, i * 0.16));
    this.noiseBurst(1.2, 0.03, { type: 'highpass', freq: 4000, when: 0.1 });
  }

  /**
   * Die Hymne von Herrn Schönnbrun (Wiki: er hat eine eigene) zu Beginn jeder Folge BrunnenTV: eine eigene kleine
   * Melodie in C-Dur, gut zwei Sekunden, ohne Text – aufsteigend wie ein Strahl, zum Schluss ein Tusch und ein Plätschern.
   */
  schoennbrunHymne() {
    if (!this.ready) return;
    const melody = [
      [0, 392, 0.14], [0.15, 523.25, 0.14], [0.3, 659.25, 0.14], [0.45, 783.99, 0.3], [0.8, 659.25, 0.14], [0.95, 783.99, 0.14],
      [1.1, 880, 0.28], [1.42, 783.99, 0.14], [1.57, 659.25, 0.14], [1.72, 587.33, 0.14], [1.87, 523.25, 0.55],
    ];
    const noten = [];
    for (const [t, f, d] of melody) noten.push(this.musikTon(t, f, d, 'triangle', 0.06));
    for (const [t, f, d] of [[0, 130.81, 0.4], [0.8, 98, 0.4], [1.87, 130.81, 0.6]]) noten.push(this.musikTon(t, f, d, 'sine', 0.05));
    noten.push(this.musikTon(1.87, 659.25, 0.5, 'sine', 0.022), this.musikTon(1.87, 783.99, 0.5, 'sine', 0.018));
    noten.push(this.musikRauschen(1.95, 0.8, 0.025, 3500));
    this.musik(noten);
  }

  /**
   * Musik zum Wasserspiel (BrunnenTV Spezial, game/spezialfolgen.js – wie die Wassershow am Bellagio mit Musik): ein
   * leiser Walzer unter den Sätzen der Folge, ab when Sekunden, gut dur Sekunden lang, zum Schluss ein Plätschern.
   */
  wasserspiel(dur = 8, when = 3.3) {
    if (!this.ready) return;
    const beat = 0.42;
    // je Takt: Bass auf eins, zwei Akkordtöne auf zwei und drei; darüber eine Melodie, die steigt wie ein Strahl
    const chords = [[174.61, 349.23, 440], [130.81, 329.63, 392], [146.83, 349.23, 440], [130.81, 329.63, 466.16]];
    const melody = [523.25, 587.33, 659.25, 698.46, 783.99, 698.46, 659.25, 587.33, 523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25];
    const bars = Math.max(1, Math.floor(dur / (beat * 3)));
    const noten = [];
    for (let b = 0; b < bars; b++) {
      const t0 = when + b * beat * 3;
      const [bass, x, y] = chords[b % chords.length];
      noten.push(this.musikTon(t0, bass, beat * 0.9, 'sine', 0.045));
      for (const k of [1, 2]) {
        noten.push(this.musikTon(t0 + k * beat, x, beat * 0.5, 'triangle', 0.018));
        noten.push(this.musikTon(t0 + k * beat, y, beat * 0.5, 'triangle', 0.016));
      }
      for (let k = 0; k < 3; k++) noten.push(this.musikTon(t0 + k * beat, melody[(b * 3 + k) % melody.length], beat * 0.85, 'triangle', 0.03));
    }
    noten.push(this.musikRauschen(when + bars * beat * 3, 1.4, 0.02, 3800));
    this.musik(noten);
  }

  /**
   * Die Musik bei Ed Debbie’s (game/erlebnis.js), ein eigener Boogie in C über zwölf Takte: laufender Bass, Schlagzeug, ein
   * paar Töne Melodie. laut: 0 leise nebenbei … 1 aufgedreht, dann kommen Melodie und Becken dazu. Läuft er schon, ändert
   * sich nur, wie laut er ist: Jede Note fragt erst, wenn sie an der Reihe ist. stopMusik beendet ihn.
   */
  diner(laut = 0) {
    this.dinerLaut = laut;
    if (!this.ready || this.stuecke.includes(this.dinerStueck)) return;
    const schlag = 60 / 164;
    const hz = (n) => 65.406 * 2 ** (n / 12); // Halbtöne über dem großen C
    const L = (leise, voll) => leise + (voll - leise) * this.dinerLaut;
    const noten = [];
    const ton = (t, n, dur, type, leise, voll) => noten.push([t, (when, out) => this.tone(hz(n), dur, type, L(leise, voll), when, null, out)]);
    const rausch = (t, dur, freq, leise, voll) => {
      const versatz = OPTIK.random();
      noten.push([t, (when, out) => this.noiseBurst(dur, L(leise, voll), { type: 'highpass', freq, when, out, versatz })]);
    };
    const stufen = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
    const bass = [0, 4, 7, 9, 10, 9, 7, 4];
    const saetze = [[12, null, 16, 19, null, 21, 19, null], [null, 24, null, 21, 19, null, 16, null], [15, 16, null, 19, null, 21, null, 24], [24, 24, null, 22, 21, null, 19, null]];
    for (let takt = 0; takt < 12 * 7; takt++) {
      const t0 = takt * 4 * schlag;
      const s = stufen[takt % 12];
      const satz = saetze[(takt * 3 + Math.floor(takt / 12)) % 4];
      for (let i = 0; i < 8; i++) {
        // (jede zweite Achtel kommt etwas später: Swing)
        const t = t0 + (i + (i % 2 ? 0.24 : 0)) * schlag * 0.5;
        ton(t, s + bass[i], schlag * 0.46, 'triangle', 0.028, 0.075);
        if (i % 2) for (const n of [28, 31, 34]) ton(t, s + n, 0.09, 'sawtooth', 0.003, 0.009);
        if (satz[i] !== null) ton(t, s + satz[i] + 24, schlag * 0.42, 'square', 0.004, 0.019);
        rausch(t, 0.04, 7500, 0.005, 0.022);
        if (i === 2 || i === 6) rausch(t, 0.12, 1800, 0.012, 0.055);
      }
    }
    this.musik(noten);
    this.dinerStueck = this.stuecke.at(-1);
  }

  /**
   * Das Kinderauto vor der Großfamilie in Gifhorn (data-erlebnis-gifhorn.js): eine eigene kleine Melodie wie aus einer
   * Spieldose, G-Dur, acht Takte, etwas scheppernd, darunter brummt der Motor im Takt. Sie läuft, bis stopMusik sie beendet
   * (die Fahrt ist zu Ende), sonst gut eine halbe Minute.
   */
  kinderauto() {
    if (!this.ready) return;
    const schlag = 60 / 152;
    const hz = (n) => 392 * 2 ** (n / 12); // Halbtöne über dem g1
    // je Takt vier Viertel, ein Paar sind zwei Achtel
    const melodie = [
      [0, 4, 7, 4], [[9, 7], 4, 7, null], [5, 9, [12, 9], 5], [[7, 5], 2, 4, null],
      [0, 4, 7, [12, 11]], [9, 5, 9, null], [[7, 9], 7, [5, 4], 2], [0, [4, 7], 12, null],
    ];
    const bass = [0, 0, 5, 7, 0, 5, 7, 0];
    const noten = [];
    for (let takt = 0; takt < 8 * 3; takt++) {
      const t0 = takt * 4 * schlag;
      const b = bass[takt % 8];
      for (let i = 0; i < 4; i++) {
        const t = t0 + i * schlag;
        noten.push(this.musikTon(t, hz(b - 24 + (i % 2 ? 7 : 0)), schlag * 0.4, 'triangle', 0.045));
        if (i % 2) noten.push(this.musikTon(t, hz(b + 4), schlag * 0.22, 'square', 0.005), this.musikTon(t, hz(b + 7), schlag * 0.22, 'square', 0.005));
        const n = melodie[takt % 8][i];
        for (const [k, ton] of (Array.isArray(n) ? n : [n]).entries()) {
          if (ton === null) continue;
          // (ein zweiter Ton knapp daneben: So klingt ein Lautsprecher, den schon viele Kinder gehört haben)
          noten.push(this.musikTon(t + k * schlag * 0.5, hz(ton + 12), schlag * 0.8, 'triangle', 0.05), this.musikTon(t + k * schlag * 0.5, hz(ton + 24.12), schlag * 0.35, 'sine', 0.016));
        }
      }
      for (let i = 0; i < 8; i++) noten.push(this.musikTon(t0 + i * schlag * 0.5, 58 + 6 * (i % 2), schlag * 0.5, 'sawtooth', 0.009));
    }
    this.musik(noten);
  }

  /**
   * Die Massagemaschine in San Francisco (data-erlebnis-massage.js): Der Strahl prasselt auf die Folie, hin und her, darunter brummt
   * die Pumpe. stark: 0 sanft, 1 voll aufgedreht. Läuft sie schon, ändert sich nur das. stopMusik stellt sie ab.
   */
  wassermassage(stark = 0) {
    this.strahlStark = stark;
    if (!this.ready || this.stuecke.includes(this.strahlStueck)) return;
    const L = (sanft, voll) => sanft + (voll - sanft) * this.strahlStark;
    const noten = [];
    const takt = 0.16;
    for (let i = 0; i < 60 / takt; i++) {
      // (er fährt hin und her: mal heller, mal dumpfer)
      const hell = 0.5 + 0.5 * Math.sin(i * takt * 2.4);
      const versatz = OPTIK.random();
      noten.push([i * takt, (when, out) => this.noiseBurst(0.24, L(0.016, 0.045) * (0.8 + 0.4 * hell), { type: 'bandpass', freq: L(1500, 1900) + 1300 * hell, q: 0.8, when, out, versatz })]);
      if (i % 2 === 0) noten.push([i * takt, (when, out) => this.tone(L(54, 74), takt * 1.9, 'sawtooth', L(0.006, 0.014), when, null, out)]);
    }
    this.musik(noten);
    this.strahlStueck = this.stuecke.at(-1);
  }

  /** Etwas Kleines fällt durch ein Gitter: ein Klick, eine Pause, tief unten ein Platsch. */
  plumps() {
    if (!this.ready) return;
    this.tone(2100, 0.05, 'triangle', 0.06);
    this.tone(2700, 0.04, 'triangle', 0.04, 0.09);
    this.noiseBurst(0.3, 0.09, { type: 'bandpass', freq: 900, slideTo: 320, q: 1.6, when: 0.62 });
    this.tone(330, 0.16, 'sine', 0.07, 0.62, 140);
  }

  // --- Kasse 2 in Königsbrunn (data-erlebnis-kasse.js) ---
  /** Der Scanner piept, n-mal hintereinander. */
  scanner(n = 1) {
    if (!this.ready) return;
    for (let i = 0; i < n; i++) {
      this.tone(1960, 0.09, 'square', 0.028, i * 0.3);
      this.tone(3920, 0.07, 'sine', 0.012, i * 0.3);
    }
  }

  /** Das Laufband ruckt an, surrt und hält wieder. */
  laufband() {
    if (!this.ready) return;
    this.tone(70, 1.5, 'sawtooth', 0.018, 0.02, 92);
    this.tone(141, 1.5, 'triangle', 0.02, 0.02, 184);
    this.noiseBurst(1.5, 0.02, { type: 'bandpass', freq: 640, slideTo: 820, q: 0.9 });
    this.noiseBurst(0.09, 0.07, { type: 'lowpass', freq: 380 });
    this.noiseBurst(0.1, 0.06, { type: 'lowpass', freq: 320, when: 1.5 });
  }

  /** Der Gong vor der Durchsage: drei Töne nach unten. */
  gong() {
    if (!this.ready) return;
    for (const [i, hz] of [784, 659, 523].entries()) {
      this.tone(hz, 0.75, 'sine', 0.075, i * 0.26);
      this.tone(hz * 2.01, 0.4, 'sine', 0.018, i * 0.26);
    }
  }

  /** Der Drucker rattert, der Kassenbon wird lang. */
  bondrucker() {
    if (!this.ready) return;
    const noten = [];
    for (let i = 0; i < 46; i++) {
      // (nach jeder Zeile rückt das Papier weiter)
      if (i % 8 === 7) continue;
      const versatz = OPTIK.random();
      noten.push([i * 0.075, (when, out) => this.noiseBurst(0.055, i % 2 ? 0.045 : 0.032, { type: 'bandpass', freq: 2300 + 500 * (i % 3), q: 2.4, when, out, versatz })]);
    }
    this.musik(noten);
  }

  /** Eine Handvoll Kleingeld prasselt auf den Tresen. */
  muenzen() {
    if (!this.ready) return;
    const noten = [];
    for (let i = 0; i < 40; i++) {
      const hz = 3100 + 2300 * OPTIK.random();
      const t = 0.15 + 2.3 * (i / 40) + 0.05 * OPTIK.random();
      noten.push([t, (when, out) => {
        this.tone(hz, 0.09, 'triangle', 0.02, when, null, out);
        this.tone(hz * 1.51, 0.06, 'sine', 0.012, when, null, out);
      }]);
    }
    this.musik(noten);
  }

  // --- Das Katzencafé in München (data-erlebnis-katzencafe.js) ---
  /** 0: eine Katze miaut, 1: sie schnurrt, 2: jemand kippt weich um; ab: so viele Sekunden später. */
  katze(was = 0, ab = 0) {
    if (!this.ready) return;
    if (was === 2) {
      this.noiseBurst(0.22, 0.12, { type: 'lowpass', freq: 420, slideTo: 120, when: ab });
      this.tone(150, 0.18, 'sine', 0.09, ab, 70);
      return;
    }
    if (was === 0) {
      // „Mi“ steigt, „au“ fällt: Grundton und zwei Obertöne, die Näselnde dazwischen lauter
      for (const [k, laut, art] of [[1, 0.035, 'triangle'], [2, 0.022, 'sawtooth'], [3, 0.012, 'triangle']]) {
        this.tone(520 * k, 0.17, art, laut, ab, 760 * k);
        this.tone(760 * k, 0.42, art, laut * 0.9, ab + 0.14, 430 * k);
      }
      return;
    }
    // Schnurren: 25 kleine Stöße in der Sekunde, beim Einatmen etwas heller
    const noten = [];
    for (let i = 0; i < 60; i++) {
      const t = ab + i * 0.04;
      const ein = Math.sin((i / 30) * Math.PI * 2) > 0;
      const laut = Math.min(1, (i + 1) / 6, (60 - i) / 8);
      const versatz = (i * 0.37) % 1;
      noten.push([t, (when, out) => {
        this.noiseBurst(0.032, 0.16 * laut, { type: 'lowpass', freq: ein ? 300 : 210, when, out, versatz });
        this.tone(ein ? 58 : 50, 0.034, 'triangle', 0.07 * laut, when, 40, out);
      }]);
    }
    this.musik(noten);
  }

  // --- Der Bulle in Fort Worth (data-erlebnis-bulle.js) ---
  /**
   * 0: Der Ritt beginnt, ein eigener schneller Hoedown in G, darunter surrt der Motor des Bullen, bis er vorbei ist (höchstens eine
   * halbe Minute). 1: Er ist vorbei: Die Musik bricht ab, jemand fliegt durch die Luft und plumpst auf die Matte. 2: Blättern und
   * Kritzeln. 3: Der Bulle muht.
   */
  bulle(was = 0) {
    if (!this.ready) return;
    if (was === 1) {
      this.stopMusik();
      this.tone(310, 0.95, 'triangle', 0.05, 0.05, 900);
      this.tone(900, 0.4, 'triangle', 0.03, 0.75, 240);
      for (const [ab, laut] of [[1.13, 1], [1.55, 0.4], [1.85, 0.18]]) {
        this.noiseBurst(0.26, 0.2 * laut, { type: 'lowpass', freq: 500, slideTo: 110, when: ab });
        this.tone(120, 0.22, 'sine', 0.16 * laut, ab, 52);
      }
      return;
    }
    if (was === 2) {
      for (let i = 0; i < 9; i++) this.noiseBurst(0.09, 0.05 + 0.02 * (i % 3), { type: 'bandpass', freq: 2600 + 500 * (i % 4), slideTo: 5200, when: 0.1 + i * 0.16 });
      return;
    }
    if (was === 3) {
      // „Mmm“ mit geschlossenem Maul, dann öffnet es sich: Die Obertöne kommen dazu und der Ton fällt
      for (const [k, laut] of [[1, 0.075], [2, 0.05], [3, 0.032], [4, 0.018]]) {
        this.tone(104 * k, 0.4, 'triangle', laut * (k > 1 ? 0.4 : 1), 0.05, 128 * k);
        this.tone(128 * k, 0.95, k > 1 ? 'sawtooth' : 'triangle', laut * (k > 1 ? 0.45 : 1), 0.38, 92 * k);
      }
      return;
    }
    const schlag = 60 / 126;
    const hz = (n) => 196 * 2 ** (n / 12); // Halbtöne über dem g
    // die Fiedel: je Takt acht Achtel; darunter Bass und Nachschlag, dazu klatscht jemand
    const melodie = [
      [12, 14, 16, 12, 19, 16, 14, 12], [16, 19, 21, 19, 16, 14, 12, 14], [17, 16, 17, 21, 24, 21, 17, 16], [14, 16, 14, 11, 7, 9, 11, 14],
      [12, 14, 16, 19, 24, 19, 16, 19], [21, 24, 21, 19, 16, 19, 16, 14], [14, 18, 21, 18, 14, 16, 18, 21], [19, 16, 14, 11, 12, null, 12, null],
    ];
    const stufe = [0, 0, 5, 7, 0, 0, 7, 0];
    const noten = [];
    for (let takt = 0; takt < 8 * 3; takt++) {
      const t0 = takt * 2 * schlag;
      const b = stufe[takt % 8];
      for (let i = 0; i < 8; i++) {
        const n = melodie[takt % 8][i];
        const t = t0 + (i * schlag) / 4;
        if (n !== null) {
          noten.push(this.musikTon(t, hz(n + 12), schlag * 0.27, 'sawtooth', i % 4 ? 0.013 : 0.02));
          if (i % 4 === 0) noten.push(this.musikTon(t, hz(b + 7), schlag * 0.3, 'sawtooth', 0.008));
        }
      }
      for (let i = 0; i < 2; i++) {
        const t = t0 + i * schlag;
        noten.push(this.musikTon(t, hz(b - 12 - (i ? 5 : 0)), schlag * 0.45, 'triangle', 0.075));
        for (const n of [4, 7, 12]) noten.push(this.musikTon(t + schlag / 2, hz(b + n), schlag * 0.18, 'square', 0.006));
        noten.push(this.musikRauschen(t + schlag / 2, 0.07, 0.05, 1500));
      }
      // der Motor surrt auf und ab
      for (let i = 0; i < 4; i++) noten.push(this.musikTon(t0 + (i * schlag) / 2, 62 + 16 * Math.sin((takt * 4 + i) * 0.9), schlag * 0.55, 'sawtooth', 0.012));
    }
    this.musik(noten);
  }

  // --- Der Heißluftballon in Warstein (data-erlebnis-ballon.js) ---
  /**
   * 0: Der Brenner faucht. 1: Der Korb setzt auf, nach einem Drittel einer Sekunde. 2: Mini Adams Lied, ein eigener ruhiger Takt mit ein paar
   * hellen Tönen (höchstens eine halbe Minute). 3: Ein Eimer Wasser wird ausgekippt, ab Sekunden später. 4: Es zischt, wo das Feuer den Plüsch
   * berührt.
   */
  ballon(was = 0, ab = 0) {
    if (!this.ready) return;
    if (was === 1) {
      this.noiseBurst(0.3, 0.2, { type: 'lowpass', freq: 520, slideTo: 110, when: 0.33 });
      this.tone(115, 0.24, 'sine', 0.17, 0.33, 50);
      // die Weide knarzt
      for (let i = 0; i < 4; i++) this.tone(420 + 90 * (i % 2), 0.07, 'sawtooth', 0.012, 0.42 + i * 0.09, 300);
      return;
    }
    if (was === 3) {
      this.noiseBurst(1.3, 0.13, { type: 'bandpass', freq: 1500, slideTo: 620, q: 0.6, when: ab + 0.75 });
      for (let i = 0; i < 14; i++) this.tone(700 + 520 * ((i * 0.37) % 1), 0.06, 'sine', 0.03 * (1 - i / 18), ab + 1.0 + i * 0.11, 380 + 300 * ((i * 0.61) % 1));
      return;
    }
    if (was === 4) {
      this.noiseBurst(1.0, 0.07, { type: 'highpass', freq: 3800, slideTo: 6500, when: 1.0 });
      this.noiseBurst(0.12, 0.1, { type: 'bandpass', freq: 2400, slideTo: 900, when: 0.1 });
      return;
    }
    if (was === 0) {
      // erst zischt das Gas, dann faucht die Flamme, zuletzt fällt sie zusammen
      this.noiseBurst(0.2, 0.07, { type: 'highpass', freq: 3200, when: 0 });
      this.noiseBurst(2.3, 0.2, { type: 'lowpass', freq: 900, slideTo: 420, when: 0.08 });
      this.noiseBurst(2.1, 0.09, { type: 'bandpass', freq: 1500, slideTo: 900, q: 0.8, when: 0.1 });
      return;
    }
    const schlag = 60 / 88;
    const hz = (n) => 220 * 2 ** (n / 12); // Halbtöne über dem a
    const stufe = [0, -4, 3, -2];
    const melodie = [[12, null, 15, 19, null, 15, 12, null], [12, null, 15, 20, null, 19, 15, null], [15, null, 19, 22, null, 19, 15, 12], [14, null, 17, 22, 19, null, 14, null]];
    const noten = [];
    for (let takt = 0; takt < 11; takt++) {
      const t0 = takt * 4 * schlag;
      const b = stufe[takt % 4];
      for (const [i, n] of melodie[takt % 4].entries()) if (n !== null) noten.push(this.musikTon(t0 + (i * schlag) / 2, hz(n), schlag * 0.6, 'triangle', 0.028));
      for (const n of [0, 7, takt % 4 === 0 ? 15 : 16]) noten.push(this.musikTon(t0, hz(b + n), schlag * 3.6, 'sine', 0.016));
      for (const i of [0, 1.5, 2.5]) noten.push(this.musikTon(t0 + i * schlag, hz(b - 24), schlag * 0.5, 'triangle', 0.085));
      for (const i of [1, 3]) noten.push(this.musikRauschen(t0 + i * schlag, 0.13, 0.06, 1700));
      for (let i = 0; i < 8; i++) noten.push(this.musikRauschen(t0 + (i * schlag) / 2 + (i % 2 ? 0.045 : 0), 0.035, 0.018, 6500));
    }
    this.musik(noten);
  }

  // --- Der Stand mit den Glückskeksen in Speyer (data-erlebnis-kekse.js) ---
  /**
   * Zu hören ist jedes, wenn es im Bild geschieht (scenes/kekse.js). 0: Ein Keks bricht. 1: Das Telefon macht ein Foto. 2: Dreimal springt
   * jemand auf einen Karton. 3: Pappe fliegt in die Tonne. 4: Ein Hund schnappt zu und kaut.
   */
  kekse(was = 0) {
    if (!this.ready) return;
    if (was === 0) {
      for (const [ab, laut] of [[0.38, 1], [0.41, 0.6], [0.5, 0.35], [0.57, 0.25]]) this.noiseBurst(0.045, 0.2 * laut, { type: 'bandpass', freq: 2300 - 500 * laut, slideTo: 1200, q: 1.2, when: ab });
      this.tone(520, 0.04, 'triangle', 0.06, 0.38, 240);
      // der Zettel raschelt
      for (let i = 0; i < 4; i++) this.noiseBurst(0.07, 0.022, { type: 'highpass', freq: 4200 + 600 * (i % 2), when: 0.66 + i * 0.07 });
    } else if (was === 1) {
      this.noiseBurst(0.03, 0.12, { type: 'highpass', freq: 3600, when: 1.3 });
      this.noiseBurst(0.05, 0.1, { type: 'bandpass', freq: 1900, slideTo: 900, when: 1.38 });
      this.tone(1760, 0.09, 'sine', 0.03, 1.3, 1320);
    } else if (was === 2) {
      for (const [ab, tief] of [[1.35, 170], [2.15, 140], [2.95, 105]]) {
        this.noiseBurst(0.2, 0.2, { type: 'lowpass', freq: 900, slideTo: 160, when: ab });
        this.tone(tief, 0.16, 'sine', 0.14, ab, tief * 0.5);
        for (let i = 0; i < 3; i++) this.noiseBurst(0.05, 0.05, { type: 'bandpass', freq: 1300 + 300 * i, when: ab + 0.05 + i * 0.05 });
      }
    } else if (was === 3) {
      this.noiseBurst(0.5, 0.05, { type: 'bandpass', freq: 700, slideTo: 1500, q: 0.7, when: 1.12 });
      this.noiseBurst(0.24, 0.18, { type: 'lowpass', freq: 700, slideTo: 140, when: 1.78 });
      this.tone(98, 0.3, 'triangle', 0.13, 1.78, 70);
    } else {
      this.noiseBurst(0.05, 0.12, { type: 'bandpass', freq: 1500, slideTo: 700, when: 0.9 });
      for (let i = 0; i < 6; i++) this.noiseBurst(0.06, 0.07 - 0.007 * i, { type: 'bandpass', freq: 1900 - 250 * (i % 2), slideTo: 1100, q: 1.1, when: 1.12 + i * 0.21 });
    }
  }

  // --- Das Bällebad in Leuna (data-erlebnis-baellebad.js) ---
  /** Plastikbälle klackern aneinander. sprung 0: jemand wühlt darin, 1: jemand springt hinein; ab: so viele Sekunden später. */
  baelle(sprung = 0, ab = 0) {
    if (!this.ready) return;
    const noten = [];
    const [n, lang] = sprung ? [58, 1.7] : [22, 1.5];
    for (let i = 0; i < n; i++) {
      // (beim Sprung erst ein Schwall, dann fallen die letzten zurück)
      const t = ab + lang * (i / n) ** (sprung ? 2.1 : 1) + 0.04 * OPTIK.random();
      const hz = 420 + 520 * OPTIK.random();
      const laut = sprung ? 1 - 0.75 * (i / n) : 0.45 + 0.3 * Math.sin(i * 0.9);
      const versatz = OPTIK.random();
      noten.push([t, (when, out) => {
        this.tone(hz, 0.05, 'triangle', 0.03 * laut, when, hz * 0.8, out);
        this.noiseBurst(0.035, 0.055 * laut, { type: 'bandpass', freq: hz * 3.4, q: 3, when, out, versatz });
      }]);
    }
    if (sprung) noten.push([ab, (when, out) => this.noiseBurst(0.35, 0.1, { type: 'lowpass', freq: 520, slideTo: 180, when, out, versatz: 0.3 })]);
    noten.sort((x, y) => x[0] - y[0]);
    this.musik(noten);
  }

  // --- Musik (MUSIK) ---------------------------------------------------------------------------
  /** Eine Note eines Stücks: zur Sekunde t ein Ton (wie tone). */
  musikTon(t, freq, dur, type, vol) {
    return [t, (when, out) => this.tone(freq, dur, type, vol, when, null, out)];
  }

  /** Eine Note eines Stücks: zur Sekunde t ein Plätschern (hohes Rauschen; der Zufall jetzt gezogen wie bisher). */
  musikRauschen(t, dur, vol, freq) {
    const versatz = OPTIK.random();
    return [t, (when, out) => this.noiseBurst(dur, vol, { type: 'highpass', freq, when, out, versatz })];
  }

  /**
   * Ein Musikstück spielen: noten = [[Sekunde ab jetzt, spiel(when, out)], …] – spiel legt seinen Ton when Sekunden nach
   * jetzt auf den Knoten out. Gelegt wird erst kurz vorher (musikTakt), so steht es mit der Pause still.
   */
  musik(noten) {
    if (!this.ready || !noten.length) return;
    const s = { noten: noten.slice().sort((a, b) => a[0] - b[0]), i: 0, anker: this.ctx.currentTime, pos: 0 };
    s.ende = s.noten[s.noten.length - 1][0] + MUSIK.aus;
    this.stuecke.push(s);
    if (!this.musikSteht) this.musikLegen(s, this.ctx.currentTime);
  }

  /** Die Noten eines Stücks bis MUSIK.vor Sekunden nach t auf die Uhr legen. */
  musikLegen(s, t) {
    if (!this.musikBus) {
      this.musikBus = this.ctx.createGain();
      this.musikBus.connect(this.sfx);
    }
    while (s.i < s.noten.length && s.anker + s.noten[s.i][0] < t + MUSIK.vor) {
      const [nt, spiel] = s.noten[s.i++];
      const when = s.anker + nt - t;
      if (when > -MUSIK.spaet) spiel(Math.max(0, when), this.musikBus);
    }
  }

  /**
   * Jedes Bild (update): Pause – die Musik blendet aus und merkt sich, wo sie steht (was schon gelegt war, aber noch nicht
   * erklungen ist, kommt danach noch einmal); weiter – ab dort, über einen neuen Knoten; sonst die nächsten Noten legen.
   */
  musikTakt(t, paused) {
    if (paused !== this.musikSteht) {
      this.musikSteht = paused;
      if (paused) {
        this.musikAus(t);
        for (const s of this.stuecke) {
          s.pos = t - s.anker;
          while (s.i > 0 && s.noten[s.i - 1][0] >= s.pos) s.i--;
        }
      } else for (const s of this.stuecke) s.anker = t - s.pos;
    }
    if (paused || !this.stuecke.length) return;
    this.stuecke = this.stuecke.filter((s) => t < s.anker + s.ende);
    for (const s of this.stuecke) this.musikLegen(s, t);
  }

  /** Den Knoten der Musik ausblenden und loslassen (was dort noch gelegt ist, bleibt stumm). */
  musikAus(t) {
    if (!this.musikBus) return;
    this.musikBus.gain.setTargetAtTime(0, t, MUSIK.blende);
    this.musikBus = null;
  }

  /** Die Musik bricht ab: Ende des Streams, Neustart, Titel, Ende der Folge (game.js, parts/ziel.js). */
  stopMusik() {
    if (this.ctx) this.musikAus(this.ctx.currentTime);
    this.stuecke = [];
  }

  record() {
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.08, i * 0.1));
  }

  /**
   * Lachen vom Band (game/memes.js, der Lach-Schwall im Chat): ein kurzes Sitcom-Publikum – viele „Ha“ aus gefiltertem
   * Rauschen in der Höhe von Stimmen, versetzt und leiser werdend, darunter ein warmer Teppich.
   */
  sitcomLaugh() {
    if (!this.ready) return;
    this.noiseBurst(1.6, 0.08, { type: 'bandpass', freq: 650, q: 1.2 });
    for (let v = 0; v < 5; v++) {
      const f = 520 + v * 170 + OPTIK.random() * 80;
      const off = v * 0.045 + OPTIK.random() * 0.05;
      const n = 6 + Math.floor(OPTIK.random() * 3);
      for (let i = 0; i < n; i++) {
        const fall = 1 - i / (n + 2);
        this.noiseBurst(0.13, 0.16 * fall, { type: 'bandpass', freq: f * (1 + 0.06 * Math.sin(i)), q: 5, when: off + i * (0.16 + v * 0.01) });
      }
    }
  }

  confetti() {
    this.noiseBurst(0.15, 0.3, { type: 'lowpass', freq: 600 });
    for (let i = 0; i < 8; i++) this.tone(1500 + OPTIK.random() * 2500, 0.05, 'sine', 0.02, 0.1 + i * 0.04);
  }
}

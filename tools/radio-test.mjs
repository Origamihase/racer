// Prüfstand Autoradio (src/radio.js): zuerst aus, Taste R schaltet aus → JAM FM → Bayern 1 → Bananensaft Boost →
// Push Don’t Blush → aus,
// eine Adresse, die nicht geht, führt zur nächsten (keine: „kein Empfang“), leiser beim Sprechen, stumm ohne Ton; der
// Chat hört mit. Bananensaft Boost ist ein Lied aus docs/audio/: von vorn, im Hintergrund angehalten, am Ende Radio aus.
import { readFileSync, statSync } from 'node:fs';
import { Radio, RADIO } from '../src/radio.js';
import { Speech } from '../src/speech.js';
import { LISTE } from '../src/game/studio.js';
import { ACTIONS } from '../src/input.js';
import { RADIO_LINES, RADIO_ANSAGE } from '../src/data.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { mainSource } from './lib/main-source.mjs';
import { DEFAULT_SAVE, cleanSettings } from '../src/save.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

/** Attrappe eines <audio>-Elements: merkt sich die Adressen, play() gelingt oder nicht (fail). */
function fakeAudio(fail = () => false) {
  const el = {
    src: '', volume: 1, paused: true, played: [], on: {},
    addEventListener(k, f) {
      (this.on[k] ||= []).push(f);
    },
    emit(k) {
      for (const f of this.on[k] || []) f();
    },
    play() {
      this.paused = false;
      this.played.push(this.src);
      return fail(this.src) ? Promise.reject(new Error('nein')) : Promise.resolve();
    },
    // (wie ein echtes Gerät: angehalten gleich, gemeldet danach, und nur, wenn es lief)
    pause() {
      if (this.paused) return;
      this.paused = true;
      queueMicrotask(() => this.emit('pause'));
    },
    removeAttribute(k) {
      if (k === 'src') this.src = '';
    },
    load() {},
    removeEventListener() {},
    currentTime: 0,
    muted: false,
  };
  return el;
}
const tick = () => new Promise((r) => setTimeout(r, 0));

// Sender: JAM FM zuerst, dann Bayern 1, dann das Lied Bananensaft Boost; Webradio nur https (die Seite läuft über https)
ok(RADIO.stations.map((s) => s.id).join() === 'jamfm,bayern1,bananensaft,pushdontblush', `Sender: ${RADIO.stations.map((s) => s.id)}`);
const live = RADIO.stations.filter((s) => !s.song);
ok(live.every((s) => s.urls.length >= 2 && s.urls.every((u) => u.startsWith('https://'))), 'Adressen: mindestens zwei je Sender, nur https');
// das Lied liegt in docs/ (geht mit GitHub Pages live) und ist eine echte MP3 von vernünftiger Größe
for (const S of RADIO.stations.filter((s) => s.song)) {
  ok(S.urls.length === 1 && !/^[a-z]+:/.test(S.urls[0]), `${S.name}: Adresse ${S.urls}`);
  const file = new URL('../docs/' + S.urls[0], import.meta.url);
  let size = 0;
  try {
    size = statSync(file).size;
  } catch {}
  ok(size > 100e3 && size < 8e6, `${S.name}: ${S.urls[0]} fehlt oder ist ${size} Byte groß`);
  const head = size ? readFileSync(file).subarray(0, 3) : Buffer.alloc(3);
  ok(head.toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0), `${S.name}: keine MP3`);
  ok(RADIO_LINES[S.id]?.length && RADIO_LINES[S.id + 'Ende']?.length, `${S.name}: Chat-Zeilen fehlen`);
}
ok(ACTIONS.KeyR === 'radio', 'Taste R schaltet das Radio nicht');

// zuerst aus, dann der Reihe nach
{
  let el = null;
  const r = new Radio(() => (el = fakeAudio()));
  ok(r.index === -1 && r.label === null && r.status === 'aus' && el === null, 'Radio ist am Anfang nicht aus');
  const order = [r.cycle(), r.cycle(), r.cycle(), r.cycle(), r.cycle()].map((s) => s && s.id);
  ok(order.join() === 'jamfm,bayern1,bananensaft,pushdontblush,', `Reihenfolge: ${order}`);
  ok(el.paused && el.src === '' && r.label === null, 'aus: spielt noch');
  r.cycle();
  ok(el.src === RADIO.stations[0].urls[0] && r.status === 'sucht' && /sucht/.test(r.label), `JAM FM: ${el.src} ${r.status}`);
  el.emit('playing');
  ok(r.status === 'an' && r.label === 'JAM FM', `Empfang: ${r.status} ${r.label}`);
  // Lautstärke: weich auf RADIO.vol, beim Sprechen leiser, ohne Ton stumm
  for (let i = 0; i < 60; i++) r.update(1 / 30, { sound: true });
  ok(Math.abs(el.volume - RADIO.vol) < 0.01, `Lautstärke ${el.volume}`);
  for (let i = 0; i < 60; i++) r.update(1 / 30, { sound: true, duck: true });
  ok(Math.abs(el.volume - RADIO.vol * RADIO.duck) < 0.01, `beim Sprechen ${el.volume}`);
  // der Regler in den Einstellungen (gain = Radio-Lautstärke mal Lautstärke): Standard 0,5 · 0,8 ergibt 0,28
  for (let i = 0; i < 60; i++) r.update(1 / 30, { sound: true, gain: DEFAULT_SAVE.settings.radioVolume * DEFAULT_SAVE.settings.volume });
  ok(Math.abs(el.volume - 0.28) < 0.01, `Standard-Lautstärke ${el.volume.toFixed(3)} statt 0,28 (Michael: 0,55 „ein wenig laut“)`);
  for (let i = 0; i < 60; i++) r.update(1 / 30, { sound: false });
  ok(el.volume < 0.01, `ohne Ton ${el.volume}`);
  // Seite im Hintergrund: anhalten, danach wieder live
  r.hold(true);
  ok(el.paused, 'im Hintergrund spielt es weiter');
  r.hold(false);
  ok(!el.paused && el.src === RADIO.stations[0].urls[0], 'danach nicht wieder an');
  r.off();
  ok(r.index === -1 && el.paused, 'off()');
}

// Bananensaft Boost: jedes Mal von vorn, im Hintergrund angehalten und danach weiter (nicht von vorn), am Ende aus
{
  let el = null;
  const r = new Radio(() => (el = fakeAudio()));
  const song = RADIO.stations.findIndex((s) => s.song);
  const changes = [];
  r.onChange = (x) => changes.push([x.status, x.ended]);
  r.tune(song);
  ok(el.src === RADIO.stations[song].urls[0] && el.played.length === 1 && el.loop === false, `Lied: ${el.src} ${el.loop}`);
  el.emit('playing');
  ok(r.label === 'Bananensaft Boost', `Anzeige: ${r.label}`);
  r.hold(true);
  ok(el.paused, 'Lied spielt im Hintergrund weiter');
  el.src = 'ABSOLUT/' + el.src; // (der Browser macht die Adresse absolut; ein neues src hieße: von vorn)
  r.hold(false);
  ok(!el.paused && el.src.startsWith('ABSOLUT/') && el.played.length === 2, `nach dem Hintergrund: ${el.src}`);
  // (wie der Browser: Setzt play() ein angehaltenes Lied fort, meldet das Gerät wieder playing)
  el.emit('playing');
  // nach 2,5 Minuten Lied (länger als RADIO.wait) sucht es nicht neu
  for (let i = 0; i < 30 * 160; i++) r.update(1 / 30, { sound: true });
  ok(el.played.length === 2 && r.status === 'an', `während des Lieds neu gestartet: ${el.played.length} ${r.status}`);
  // am Ende von Bananensaft Boost ist Push Don’t Blush dran (Eigentümer, 16.12.2026: „Nach dem Song Bananensaft Boost
  // und der nachträglichen Ansage, startet leider der nächste Song nicht.“) – im Stream wartet es auf seine Ansagen
  r.cueNext = true;
  const t0 = r.tuned;
  el.emit('ended');
  ok(r.station?.id === 'pushdontblush' && r.status === 'ansage' && r.ended && r.tuned !== t0 && el.src === 'audio/push-dont-blush.mp3', `nach Bananensaft Boost nicht Push Don’t Blush: ${r.station?.id} ${r.status}`);
  ok(changes.some(([st, e]) => st === 'ansage' && e), 'am Ende kein onChange mit ended');
  // das Ende meldet sich genau einmal (justEnded), auch wenn das nächste Lied danach anspielt
  let enden = 0;
  r.onChange = (x) => x.justEnded && enden++;
  ok(r.endedSong?.id === 'bananensaft', `welches Lied zu Ende ist: ${r.endedSong?.id}`);
  r.release(r.tuned);
  ok(r.status === 'sucht' && !el.paused, `Push Don’t Blush beginnt nach der Ansage nicht: ${r.status}`);
  el.emit('playing');
  ok(enden === 0 && r.status === 'an', `Ende von Bananensaft Boost noch einmal gemeldet: ${enden}`);
  // ohne Stream (cueNext false: Pause) beginnt es gleich
  r.tune(song);
  r.cueNext = false;
  el.emit('ended');
  ok(r.station?.id === 'pushdontblush' && r.status === 'sucht' && !el.paused, `in der Pause wartet Push Don’t Blush: ${r.status}`);
  // ein Live-Strom, der „endet“, schaltet das Radio nicht aus
  r.tune(0);
  ok(!r.ended, 'ended bleibt nach dem Umschalten');
  el.emit('ended');
  ok(r.index === 0, 'Webradio schaltet bei ended aus');
  // wieder Bananensaft Boost: von vorn
  r.tune(song);
  ok(el.src === RADIO.stations[song].urls[0], 'Lied fängt nicht von vorn an');
  // Push Don’t Blush (gleich nach Bananensaft Boost): auch nach diesem Lied ist das Radio aus, es geht nicht weiter
  const push = RADIO.stations.findIndex((s) => s.id === 'pushdontblush');
  ok(push === song + 1 && RADIO.stations[push].song, `Push Don’t Blush nicht nach Bananensaft Boost: ${push}`);
  r.tune(push);
  el.emit('playing');
  ok(r.label === 'Push Don’t Blush' && el.src === 'audio/push-dont-blush.mp3', `Push Don’t Blush: ${r.label} ${el.src}`);
  el.emit('ended');
  ok(r.index === -1 && r.status === 'aus' && r.ended && r.endedSong?.id === 'pushdontblush' && el.paused, `nach Push Don’t Blush nicht aus: ${r.index} ${r.endedSong?.id}`);
}

// im Stream: erst die Ansage, dann das Lied (Eigentümer, 07.12.2026). cue startet das Gerät in der Geste (Autoplay)
// und hält es gleich stumm am Anfang an; release() lässt das Lied von vorn laufen; ohne Freigabe nach RADIO.cueMax
{
  let el = null;
  const r = new Radio(() => (el = fakeAudio()));
  const song = RADIO.stations.findIndex((s) => s.song);
  r.tune(song, { cue: true });
  await tick();
  ok(r.status === 'ansage' && el.paused && el.played.length === 1 && el.currentTime === 0, `Lied wartet nicht auf die Ansage: ${r.status} ${el.paused}`);
  el.emit('playing');
  ok(r.status === 'ansage', 'playing während der Ansage zählt als Empfang');
  for (let i = 0; i < 30 * 15; i++) r.update(1 / 30, { sound: true });
  ok(r.status === 'ansage' && el.paused && el.volume === 0, `Lied läuft während der Ansage: ${r.status} ${el.volume}`);
  el.currentTime = 3;
  r.release();
  ok(!el.paused && !el.muted && el.currentTime === 0 && r.status === 'sucht' && el.played.length === 2, `nach der Ansage kein Lied: ${r.status} ${el.paused}`);
  el.emit('playing');
  ok(r.status === 'an', `Lied an: ${r.status}`);
  r.release();
  ok(el.played.length === 2, 'release ohne Ansage startet neu');
  // keine Freigabe: spätestens nach RADIO.cueMax
  r.tune(-1);
  r.tune(song, { cue: true });
  await tick();
  for (let i = 0; i < 30 * (RADIO.cueMax + 1); i++) r.update(1 / 30, { sound: true });
  ok(r.status !== 'ansage' && !el.paused, `ohne Freigabe nie: ${r.status}`);
  // Webradio wartet nie
  r.tune(0, { cue: true });
  ok(r.status === 'sucht', `JAM FM wartet: ${r.status}`);
  // die Ansage zu Push Don’t Blush gibt nur Push Don’t Blush frei: wurde währenddessen bis Bananensaft Boost
  // weitergeschaltet, wartet Bananensaft Boost auf seine eigene Ansage (Eigentümer, 16.12.2026: „Ansage zur
  // Wiederbelebung, aber dann kommt der Song Bananensaft Boost“)
  const pdb = RADIO.stations.findIndex((s) => s.id === 'pushdontblush');
  const banane = RADIO.stations.findIndex((s) => s.id === 'bananensaft');
  r.tune(pdb, { cue: true });
  const alt = r.tuned;
  r.tune(-1);
  r.tune(banane, { cue: true });
  const neu = r.tuned;
  await tick();
  r.release(alt);
  ok(r.status === 'ansage' && el.paused && r.station.id === 'bananensaft', `fremde Ansage startet das Lied: ${r.status} ${r.station?.id}`);
  r.release(neu);
  ok(r.status === 'sucht' && !el.paused && el.src.endsWith('bananensaft-boost.mp3'), `eigene Ansage startet das Lied nicht: ${r.status}`);
}

// Lied in der Pause gewählt (Knopf im Pausenmenü) oder kurz vor Esc: Seine Ansage kommt in Spielzeit (Game.onRadio,
// later) und steht in der Pause still – die Frist des Radios (RADIO.cueMax) auch. (Audit 9, Befund ZT4, 16.12.2026: Sie
// zählte Bildzeit weiter; nach 20 s lief das Lied mitten in der Pause los, nach „Weiter“ sagte das Studio ein Lied an, das
// schon lief.) Der Sender selbst spielt in der Pause weiter: Wer zu lange sucht, versucht auch dort die nächste Adresse.
{
  let el = null;
  const r = new Radio(() => (el = fakeAudio()));
  const song = RADIO.stations.findIndex((s) => s.song);
  r.tune(song, { cue: true });
  await tick();
  for (let i = 0; i < 30 * 60; i++) r.update(1 / 30, { sound: true, paused: true });
  ok(r.status === 'ansage' && el.paused && el.played.length === 1, `Lied in der Pause gewählt: Nach 60 s Pause läuft es ohne seine Ansage (${r.status})`);
  for (let i = 0; i < 30 * (RADIO.cueMax - 1); i++) r.update(1 / 30, { sound: true });
  ok(r.status === 'ansage', `nach der Pause: Das Lied wartet nicht mehr die ganze Frist auf seine Ansage (${r.status})`);
  for (let i = 0; i < 30 * 2; i++) r.update(1 / 30, { sound: true });
  ok(r.status !== 'ansage' && !el.paused, `nach der Pause ohne Freigabe nie: ${r.status}`);
  const live = new Radio(() => (el = fakeAudio()));
  live.tune(0);
  live.update(RADIO.wait + 0.1, { paused: true });
  ok(el.src === RADIO.stations[0].urls[1], 'in der Pause: Ein Sender, der zu lange sucht, versucht nicht die nächste Adresse');
}

// eine Adresse geht nicht: die nächste; keine geht: „kein Empfang“
{
  let el = null;
  const r = new Radio(() => (el = fakeAudio((u) => u === RADIO.stations[0].urls[0])));
  const changes = [];
  r.onChange = (x) => changes.push(x.status);
  r.cycle();
  await tick();
  ok(el.played.length === 2 && el.src === RADIO.stations[0].urls[1], `nächste Adresse: ${el.played}`);
  const all = new Radio(() => (el = fakeAudio(() => true)));
  all.cycle();
  for (let i = 0; i < 5; i++) await tick();
  ok(all.status === 'kein Empfang' && /kein Empfang/.test(all.label) && el.played.length === RADIO.stations[0].urls.length, `alle aus: ${all.status} ${el.played.length}`);
  // ein Fehler, doppelt gemeldet (Ereignis und play()), überspringt nur eine Adresse
  const twice = new Radio(() => (el = fakeAudio((u) => u === RADIO.stations[0].urls[0])));
  twice.cycle();
  el.emit('error');
  for (let i = 0; i < 3; i++) await tick();
  ok(el.src === RADIO.stations[0].urls[1] && el.played.length === 2, `doppelter Fehler: ${el.played}`);
  // wer zu lange sucht, versucht die nächste Adresse
  const slow = new Radio(() => (el = fakeAudio()));
  slow.cycle();
  slow.update(RADIO.wait + 0.1);
  ok(el.src === RADIO.stations[0].urls[1], 'zu lange gesucht: keine nächste Adresse');
}

// Unterbricht das Radio selbst ein offenes play() (Hintergrund, Ansage, Umschalten, aus), ist das kein Empfangsfehler.
// (Audit 9, Befund BR4, 16.12.2026: Der Tab ging in den Hintergrund, während ein Sender noch suchte – der Browser lehnte
// das offene play() mit AbortError ab, und das Radio sprang auf die nächste Adresse und startete sie im Hintergrund; ein
// Lied meldete „kein Empfang“.) Die Attrappe verhält sich dabei wie der Browser: play() bleibt offen, bis der Strom
// läuft; pause(), eine neue Adresse und load() lehnen es mit AbortError ab.
{
  const browserAudio = () => {
    const el = fakeAudio();
    let offen = null;
    let src = '';
    const abbruch = (warum) => {
      if (!offen) return;
      const o = offen;
      offen = null;
      o.reject(Object.assign(new Error(`The play() request was interrupted by ${warum}.`), { name: 'AbortError' }));
    };
    Object.defineProperty(el, 'src', {
      get: () => src,
      set: (v) => {
        abbruch('a new load request');
        src = v;
      },
    });
    el.play = function () {
      this.paused = false;
      this.played.push(src);
      return new Promise((resolve, reject) => (offen = { resolve, reject }));
    };
    el.pause = function () {
      this.paused = true;
      abbruch('a call to pause()');
    };
    el.load = () => abbruch('a new load request');
    // der Strom läuft
    el.start = () => {
      offen?.resolve();
      offen = null;
      el.emit('playing');
    };
    return el;
  };
  const ticks = async () => {
    for (let i = 0; i < 4; i++) await tick();
  };
  const song = RADIO.stations.findIndex((s) => s.song);
  const hinten = (r) => r.hold(true);
  const faelle = [
    ['Live-Sender sucht, Tab geht in den Hintergrund', (r) => r.tune(0), hinten],
    ['Lied sucht, Tab geht in den Hintergrund', (r) => r.tune(song), hinten],
    ['Lied wartet auf die Ansage, Tab geht in den Hintergrund', (r) => r.tune(song, { cue: true }), hinten],
    ['Lied nach der Ansage sucht, Tab geht in den Hintergrund', (r) => (r.tune(song, { cue: true }), r.release()), hinten],
    ['Live-Sender sucht, weitergeschaltet', (r) => r.tune(0), (r) => r.cycle()],
    ['Live-Sender sucht, ausgeschaltet', (r) => r.tune(0), (r) => r.off()],
  ];
  for (const [name, an, dazwischen] of faelle) {
    let el = null;
    const r = new Radio(() => (el = browserAudio()));
    const meldungen = [];
    r.onChange = (x) => meldungen.push(x.status);
    an(r);
    await ticks();
    const vorher = { index: r.index, status: r.status, played: el.played.length };
    dazwischen(r);
    await ticks();
    const nachher = r.index === vorher.index ? vorher.status : r.status;
    ok(
      r.url === 0 && r.status === nachher && !meldungen.includes('kein Empfang') && el.played.length === vorher.played + (r.index !== vorher.index && r.index >= 0 ? 1 : 0),
      `${name}: Der Abbruch zählt als Empfangsfehler (Status ${vorher.status} → ${r.status}, Adresse ${r.url}, ${el.played.length - vorher.played} neue play(): ${el.played.slice(vorher.played).join(', ')})`,
    );
    // wieder sichtbar: Der Sender steigt wieder ein (ein Lied spielt weiter), und läuft er, ist er an
    if (dazwischen === hinten) {
      r.hold(false);
      await ticks();
      if (r.status !== 'ansage') {
        el.start();
        ok(r.status === 'an' && !el.paused && r.url === 0, `${name}: danach nicht wieder an (${r.status}, Adresse ${r.url}, ${el.paused ? 'angehalten' : 'spielt'})`);
      }
    }
  }
  // Gegenprobe: Ein echter Fehler (keine Quelle) zählt weiter
  let el = null;
  const r = new Radio(() => (el = browserAudio()));
  r.tune(0);
  el.play = function () {
    this.played.push(this.src);
    return Promise.reject(Object.assign(new Error('no supported source'), { name: 'NotSupportedError' }));
  };
  r.failed();
  await ticks();
  ok(r.status === 'kein Empfang' && el.played.length === RADIO.stations[0].urls.length, `Gegenprobe: Ein echter Fehler zählt nicht (${r.status}, ${el.played.length} Adressen)`);
}

// Jeder Versuch, einen Sender oder ein Lied zu starten, hat seine vollen RADIO.wait Sekunden – auch nach langem Empfang.
// (Audit 11 R10-T2, 19.12.2026: Beim Wiedereinstieg nach dem Hintergrund, hold(false), lief die Uhr since seit dem
// Umschalten weiter; nach mehr als RADIO.wait Sekunden Empfang sprang der Sender im ersten Bild auf die nächste Adresse,
// nach der dritten Rückkehr in den Tab hieß es „kein Empfang“.) Alle Wege, die play() aufrufen: Umschalten, nächste
// Adresse, Rückkehr aus dem Hintergrund, Freigabe nach der Ansage, das nächste Lied nach dem Ende.
{
  const song = RADIO.stations.findIndex((s) => s.song);
  const wege = [
    ['Rückkehr aus dem Hintergrund (Sender)', 0, (r) => (r.hold(true), r.hold(false))],
    ['Rückkehr aus dem Hintergrund (Lied)', song, (r) => (r.hold(true), r.hold(false))],
    ['Weiterschalten', 0, (r) => r.cycle()],
    ['nächste Adresse nach einem Fehler', 0, (r) => r.failed()],
    ['Lied nach seiner Ansage', 0, (r) => (r.tune(song, { cue: true }), r.release())],
    ['nächstes Lied nach dem Ende', song, (r, el) => ((r.cueNext = false), el.emit('ended'))],
  ];
  for (const [name, start, weg] of wege) {
    let el = null;
    const r = new Radio(() => (el = fakeAudio()));
    // (play() wartet wie ein Strom, der noch anläuft)
    r.geraet();
    el.play = function () {
      this.paused = false;
      this.played.push(this.src);
      return new Promise(() => {});
    };
    r.tune(start);
    el.emit('playing');
    for (let i = 0; i < 30 * (RADIO.wait + 20); i++) r.update(1 / 30, { sound: true });
    weg(r, el);
    const vorher = { index: r.index, url: r.url, src: el.src };
    r.update(1 / 60, { sound: true });
    ok(r.status !== 'kein Empfang' && r.index === vorher.index && r.url === vorher.url && el.src === vorher.src, `${name}: Nach langem Empfang gilt der neue Versuch im ersten Bild als gescheitert (${r.status}, Adresse ${vorher.url} → ${r.url})`);
  }
}

// Im Hintergrund (hold(true)) startet kein Weg das Gerät; mit der Rückkehr (hold(false)) spielt, was dran ist. (Audit 11
// R11-D1, 19.12.2026: Begann in einem anderen Tab ein Stream, endete der verborgene, und Game.end gab das Lied frei, das
// auf seine Ansage wartete – Bananensaft Boost spielte im verborgenen Tab.) Alle Wege, die play() oder el.play() rufen.
{
  const song = RADIO.stations.findIndex((s) => s.song);
  const wege = [
    ['Freigabe nach der Ansage', () => song, (r) => r.release(), (r, el) => el.src === RADIO.stations[song].urls[0]],
    ['Ansage entfällt nach RADIO.cueMax', () => song, (r) => r.update(RADIO.cueMax + 1, { sound: true }), (r, el) => el.src === RADIO.stations[song].urls[0]],
    ['nächste Adresse nach einem Fehler', () => 0, (r, el) => el.emit('error'), (r) => r.url === 1],
    ['Umschalten', () => 0, (r) => r.cycle(), (r) => r.index === 1],
    ['nächstes Lied nach dem Ende', () => song, (r, el) => ((r.cueNext = false), el.emit('ended')), (r) => r.index === song + 1],
  ];
  for (const [name, start, weg, danach] of wege) {
    let el = null;
    const r = new Radio(() => (el = fakeAudio()));
    r.tune(start(), { cue: name.includes('Ansage') });
    if (!name.includes('Ansage')) el.emit('playing');
    r.hold(true);
    const n = el.played.length;
    weg(r, el);
    ok(el.paused && el.played.length === n, `${name}: Das Radio spielt im Hintergrund los (${el.played.slice(n).join(', ')})`);
    r.hold(false);
    ok(!el.paused && el.played.length > n && danach(r, el), `${name}: Nach der Rückkehr spielt es nicht (${r.status}, ${el.src})`);
  }
}

// Reißt ein Sender ab, der schon lief, steigt das Radio wieder ein. (Code-Audit 11 R84-A201, 1.1.2027, in Chromium
// nachgestellt: Schließt der Sender die Verbindung, meldet der Browser das wie das Ende eines Lieds, ended, und kommt nichts
// mehr nach, nur waiting – beides keinen Fehler. Das Radio blieb stumm, und das Display nannte weiter den Sender.)
for (const [i, S] of RADIO.stations.entries()) {
  const neu = (anlauf = 0) => {
    let el = null;
    const r = new Radio(() => (el = fakeAudio()));
    r.tune(i);
    for (let k = 0; k < anlauf * 30; k++) r.update(1 / 30, { sound: true });
    el.emit('playing');
    const meldungen = [];
    r.onChange = (x) => meldungen.push(x.status);
    const lauf = (sek) => {
      for (let k = 0; k < sek * 30; k++) r.update(1 / 30, { sound: true });
    };
    return { r, el, meldungen, lauf };
  };
  if (!S.song) {
    // zu Ende nach gutem Empfang: dieselbe Adresse noch einmal, und er spielt wieder
    const a = neu();
    a.lauf(RADIO.lief + 5);
    a.el.emit('ended');
    ok(a.r.index === i && a.r.url === 0 && a.el.played.length === 2 && a.el.src === S.urls[0] && a.r.status === 'sucht', `${S.name} zu Ende: Das Radio steigt nicht wieder ein (${a.r.status}, ${a.el.played.length} Starts)`);
    a.el.emit('playing');
    a.lauf(2);
    ok(a.r.status === 'an' && a.el.volume > 0.5 * RADIO.vol && a.meldungen.join() === 'sucht,an', `${S.name} zu Ende: danach ${a.r.status}, Lautstärke ${a.el.volume.toFixed(2)}, gemeldet ${a.meldungen}`);
    // gleich wieder zu Ende: Die Adresse taugt nicht, die nächste ist dran, nach der letzten „kein Empfang“ (nie im Kreis)
    const b = neu();
    for (let u = 0; u < S.urls.length; u++) {
      b.lauf(5);
      ok(b.r.url === u && b.r.status === 'an', `${S.name}, Adresse ${u}: ${b.r.status}, ${b.r.url}`);
      b.el.emit('ended');
      if (!b.el.paused) b.el.emit('playing');
    }
    ok(b.r.status === 'kein Empfang' && b.el.played.length === S.urls.length, `${S.name} endet jedes Mal nach fünf Sekunden: ${b.r.status} nach ${b.el.played.length} Starts`);
    // Es zählt, wie lange die Adresse zu hören war, nicht die Suche davor oder dazwischen. (Codex, 1.1.2027: Kurz vor dem Ende
    // kamen fünf Sekunden keine Daten, und das Radio wechselte nach 65 Sekunden gutem Empfang die Adresse.)
    for (const [was, anlauf, teile, bleibt] of [
      ['65 s Empfang, 5 s ohne Daten, Ende', 0, [65, -5], true],
      ['65 s Empfang, 5 s ohne Daten, 2 s Empfang, Ende', 0, [65, -5, 2], true],
      ['11 s Anlauf, 50 s Empfang, Ende', 11, [50], false],
      ['40 s Empfang, 5 s ohne Daten, 19 s Empfang, Ende', 0, [40, -5, 19], false],
      ['genau 60 s Empfang, Ende', 0, [RADIO.lief], true],
      ['zweimal 30 s Empfang mit 4 s Pause, Ende', 0, [30, -4, 30], true],
      ['40 s Empfang, 5 s ohne Daten, 21 s Empfang, Ende', 0, [40, -5, 21], true],
    ]) {
      const f = neu(anlauf);
      teile.forEach((sek, k) => {
        if (k) f.el.emit(sek < 0 ? 'waiting' : 'playing');
        f.lauf(Math.abs(sek));
      });
      f.el.emit('ended');
      ok(f.r.url === (bleibt ? 0 : 1) && f.el.played.length === 2 && f.r.status === 'sucht', `${S.name}, ${was}: Adresse ${f.r.url}, ${f.el.played.length} Starts, ${f.r.status}`);
    }
  }
  // kurz ohne Daten: niemand merkt es, auch nicht, wenn es oft vorkommt
  const c = neu();
  for (let k = 0; k < 5; k++) {
    c.lauf(10);
    c.el.emit('waiting');
    c.lauf(RADIO.still - 1);
    c.el.emit('playing');
  }
  c.lauf(RADIO.wait + 5);
  ok(c.r.status === 'an' && !c.meldungen.length && c.el.played.length === 1, `${S.name}, kurz ohne Daten: ${c.r.status}, gemeldet ${c.meldungen}`);
  // länger ohne Daten: Das Display sagt es, und kommt der Strom von selbst zurück, ist er wieder an
  const d = neu();
  d.lauf(30);
  d.el.emit('waiting');
  d.lauf(RADIO.still + 2);
  ok(d.r.status === 'sucht' && d.r.label.endsWith('sucht …') && d.el.played.length === 1, `${S.name}, ${RADIO.still + 2} s ohne Daten: ${d.r.label}`);
  d.el.emit('playing');
  d.lauf(RADIO.wait + 5);
  ok(d.r.status === 'an' && d.el.played.length === 1 && d.meldungen.join() === 'sucht,an', `${S.name}, die Daten sind wieder da: ${d.r.status}, gemeldet ${d.meldungen}`);
  // er bleibt weg: die nächste Adresse, ein Lied hat keine
  d.el.emit('waiting');
  d.lauf(RADIO.still + RADIO.wait + 1);
  ok(S.song ? d.r.status === 'kein Empfang' : d.r.url === 1 && d.r.status === 'sucht' && d.el.src === S.urls[1], `${S.name}, ${RADIO.still + RADIO.wait + 1} s ohne Daten: ${d.r.status}, Adresse ${d.r.url}`);
  // wer danach umschaltet, fängt neu an: Der neue Sender erbt das Warten des alten nicht
  const e = neu();
  e.lauf(30);
  e.el.emit('waiting');
  e.r.tune((i + 1) % 2);
  e.r.laeuft();
  e.lauf(RADIO.still + 2);
  ok(e.r.status === 'an', `${S.name}: Nach dem Umschalten gilt das Warten des alten Senders weiter (${e.r.status})`);
}

// Hält jemand anderes das Gerät an – die Pausetaste der Tastatur oder des Headsets gilt dem Radio, am Handy der Browser, wenn
// der Kopfhörer weg ist –, sagt das Display es, und R macht mit demselben Sender weiter. (Code-Audit 11 R84-A206, 2.1.2027:
// Das Radio blieb stumm, das Display nannte weiter den Sender, und R schaltete zum nächsten.)
for (const [i, S] of RADIO.stations.entries()) {
  const neu = () => {
    let el = null;
    const r = new Radio(() => (el = fakeAudio()));
    r.tune(i);
    el.emit('playing');
    const meldungen = [];
    r.onChange = (x) => meldungen.push(x.status);
    const lauf = (sek) => {
      for (let k = 0; k < sek * 30; k++) r.update(1 / 30, { sound: true });
    };
    lauf(20);
    el.currentTime = 20;
    return { r, el, meldungen, lauf };
  };
  // die Wiedergabetaste: Das Gerät spielt von selbst weiter
  const a = neu();
  a.el.pause();
  await tick();
  ok(a.r.status === 'angehalten' && a.r.label === S.name + ' · angehalten' && a.r.index === i, `${S.name}, Pausetaste: ${a.r.label}`);
  a.lauf(RADIO.lief + RADIO.wait + 5);
  ok(a.r.status === 'angehalten' && a.el.paused && a.el.played.length === 1 && a.el.volume < 0.01, `${S.name}, Pausetaste: nach gut einer Minute ${a.r.status}, ${a.el.played.length} Starts, Lautstärke ${a.el.volume.toFixed(2)}`);
  a.r.hold(true);
  a.r.hold(false);
  await tick();
  ok(a.r.status === 'angehalten' && a.el.paused, `${S.name}, Pausetaste, kurz in einem anderen Tab: ${a.r.status}`);
  a.el.play();
  a.el.emit('playing');
  a.lauf(3);
  ok(a.r.status === 'an' && a.el.volume > 0.5 * RADIO.vol && a.meldungen.join() === 'angehalten,an', `${S.name}, Wiedergabetaste: ${a.r.status}, Lautstärke ${a.el.volume.toFixed(2)}, gemeldet ${a.meldungen}`);
  // R (main.js radioCycle fragt zuerst weiter): derselbe Sender, ein Lied dort, wo es stand
  const b = neu();
  b.el.pause();
  await tick();
  ok(b.r.weiter() === true && !b.el.paused && b.r.index === i && b.r.url === 0 && b.el.src === S.urls[0] && b.r.status === 'sucht', `${S.name}, Pausetaste, dann R: ${b.r.label}, ${b.el.src}`);
  await tick();
  b.el.emit('playing');
  b.lauf(3);
  ok(b.r.status === 'an' && b.el.currentTime === 20, `${S.name}, Pausetaste, dann R: danach ${b.r.status}, Stelle ${b.el.currentTime}`);
  ok(b.r.weiter() === false && b.r.status === 'an', `${S.name}: weiter() ohne Pause davor setzt etwas fort`);
  // solange es noch sucht, ebenso (sonst spränge es nach RADIO.wait auf die nächste Adresse und spielte los)
  const c = neu();
  c.r.tune(i);
  c.el.pause();
  await tick();
  c.lauf(RADIO.wait + 5);
  ok(c.r.status === 'angehalten' && c.el.paused && c.r.url === 0, `${S.name}, Pausetaste beim Suchen: ${c.r.status}, Adresse ${c.r.url}`);
  // … und wenn die Adresse erst jetzt ihren Fehler meldet, auch. R versucht sie noch einmal, und dann gilt ihr Fehler
  const starts = c.el.played.length;
  c.el.emit('error');
  c.lauf(1);
  ok(c.r.status === 'angehalten' && c.el.paused && c.r.url === 0 && c.el.played.length === starts, `${S.name}, angehalten: Ein später Fehler der Adresse hebt die Pause auf (${c.r.status}, Adresse ${c.r.url})`);
  ok(c.r.weiter() && !c.el.paused && c.r.status === 'sucht' && c.el.src === S.urls[0], `${S.name}, R nach dem späten Fehler: ${c.r.status}, ${c.el.src}`);
  c.el.emit('error');
  ok(S.urls[1] ? c.r.url === 1 && !c.el.paused && c.el.src === S.urls[1] : c.r.status === 'kein Empfang', `${S.name}, danach noch ein Fehler: ${c.r.status}, Adresse ${c.r.url}`);
  // was das Radio selbst anhält, gilt nicht: Hintergrund, Ausschalten, Umschalten, kein Empfang, das Warten auf die Ansage
  for (const [name, tun, soll] of [
    ['Hintergrund', (r) => r.hold(true), 'an'],
    ['Ausschalten', (r) => r.tune(-1), 'aus'],
    ['Umschalten', (r) => r.tune((i + 1) % RADIO.stations.length), 'sucht'],
    ['kein Empfang', (r) => S.urls.forEach(() => r.failed()), 'kein Empfang'],
    ['Ansage', (r) => r.tune(RADIO.stations.findIndex((x) => x.song), { cue: true }), 'ansage'],
  ]) {
    const d = neu();
    tun(d.r);
    await tick();
    ok(d.r.status === soll && !d.meldungen.includes('angehalten'), `${S.name}, ${name}: ${d.r.status} statt ${soll}, gemeldet ${d.meldungen}`);
  }
  // zu Ende: Das Gerät meldet erst pause, dann ended
  const e = neu();
  e.el.ended = true;
  e.el.pause();
  await tick();
  ok(e.r.status === 'an' && !e.meldungen.length, `${S.name} zu Ende: erst ${e.r.status}, gemeldet ${e.meldungen}`);
}
// … und die Taste R und der Knopf gehen diesen Weg, der Knopf sagt es
{
  const m = mainSource();
  const fn = m.slice(m.indexOf('\nfunction radioCycle('), m.indexOf('\n}', m.indexOf('\nfunction radioCycle(')));
  ok(fn.indexOf('radio.weiter()') > 0 && fn.indexOf('radio.weiter()') < fn.indexOf('radio.cycle('), 'main.js radioCycle: schaltet um, statt ein angehaltenes Radio fortzusetzen');
  const knopf = /\nfunction radioButtonLabel\(\) \{[\s\S]*?\n\}/.exec(m)?.[0] ?? '';
  const text = (status) => new Function('radio', `${knopf}; return radioButtonLabel();`)({ status, station: { name: 'JAM FM' }, label: 'JAM FM · ' + status });
  ok(text('angehalten') === '📻 JAM FM · angehalten' && text('an') === '📻 JAM FM', `Knopf in der Pause: „${text('angehalten')}“, „${text('an')}“`);
}

// Rückkehr zum Tab, während ein Lied läuft: Startet der Browser es nicht wieder, meldet das Radio „kein Empfang“. (Codex,
// 22.12.2026: Es stand weiter auf „an“, das Gerät blieb angehalten.) Eine Ablehnung, die das Radio selbst auslöst
// (AbortError durch erneutes Pausieren) oder die zu einem überholten Versuch gehört, zählt nicht.
for (const S of RADIO.stations.filter((x) => x.song)) {
  const nein = (name) => Promise.reject(Object.assign(new Error(name), { name }));
  const wege = [
    ['abgelehnt', () => nein('NotAllowedError'), () => {}, 'kein Empfang'],
    ['bleibt hängen', () => new Promise(() => {}), (r) => r.update(RADIO.wait + 1, { sound: true }), 'kein Empfang'],
    ['spielt weiter', () => Promise.resolve(), (r) => r.update(RADIO.wait + 1, { sound: true }), 'an'],
    ['gleich wieder im Hintergrund', () => nein('AbortError'), (r) => r.hold(true), 'sucht'],
    ['überholt vom Umschalten', () => nein('NotAllowedError'), (r) => r.off(), 'aus'],
  ];
  for (const [name, antwort, danach, soll] of wege) {
    let el = null;
    const r = new Radio(() => (el = fakeAudio()));
    r.tune(RADIO.stations.indexOf(S));
    el.emit('playing');
    r.update(30, { sound: true });
    el.currentTime = 30;
    r.hold(true);
    const spiel = el.play;
    el.play = function () {
      spiel.call(this);
      const p = antwort();
      p.catch(() => (this.paused = true));
      return p;
    };
    r.hold(false);
    if (name.startsWith('überholt') || name.startsWith('gleich')) danach(r);
    await new Promise((f) => setTimeout(f));
    if (!name.startsWith('überholt') && !name.startsWith('gleich')) danach(r);
    ok(r.status === soll, `${S.name}, Rückkehr zum Tab, ${name}: ${r.status} statt ${soll}`);
    if (soll === 'an') ok(!el.paused && el.currentTime === 30, `${S.name}: spielt nach der Rückkehr nicht an derselben Stelle weiter (${el.currentTime})`);
    // eine zweite Rückkehr nach dem erneuten Pausieren spielt wieder
    if (soll === 'sucht') {
      el.play = spiel;
      r.hold(false);
      el.emit('playing');
      ok(r.status === 'an' && !el.paused, `${S.name}: nach der zweiten Rückkehr ${r.status}`);
    }
  }
}

// im Stream: der Chat hört mit (nicht bei jedem schnellen Weiterschalten)
{
  const S = makeStream({ driver: DRIVERS.mittel, seed: 2, endless: true });
  const g = S.game;
  S.step(5);
  const n0 = S.log.chat.length;
  // (30.12.2026: Der Chat antwortete auf den ersten Tastendruck statt auf den Sender, der dann lief, auch wenn er keinen
  // Empfang hatte)
  const zu = (ab) => [...new Set(S.log.chat.slice(ab).flatMap((c) => Object.keys(RADIO_LINES).filter((k) => RADIO_LINES[k].includes(c.text))))].join();
  g.onRadio('jamfm');
  g.onRadio('bayern1');
  S.step(5);
  ok(zu(n0) === 'bayern1', `Chat zum Radio: weitergeschaltet bis Bayern 1, er schreibt zu „${zu(n0)}“`);
  const n00 = S.log.chat.length;
  g.onRadio('jamfm');
  S.step(5);
  ok(zu(n00) === '', `Chat zum Radio: antwortet auf jedes schnelle Weiterschalten (${zu(n00)})`);
  S.step(10);
  g.onRadio('jamfm');
  S.step(0.3);
  g.onRadio(null);
  const naus = S.log.chat.length;
  S.step(5);
  ok(zu(naus) === 'aus', `Chat zum Radio: an und gleich wieder aus, er schreibt zu „${zu(naus)}“`);
  S.step(10);
  // (Hinweis von Codex, 30.12.2026: Die Zeilen kommen bis zu 2 s nach der Prüfung des Senders. Wer genau dazwischen
  // umschaltete, ausschaltete oder den Empfang verlor, las noch zweimal den alten Sender)
  for (const [was, tun, soll] of [['weitergeschaltet', () => g.onRadio('bayern1'), 'bayern1'], ['ausgeschaltet', () => g.onRadio(null), 'aus'], ['ohne Empfang', () => (g.radioSpielt = () => false), '']]) {
    g.radioSpielt = () => true;
    g.onRadio('jamfm');
    S.step(1.26);
    const ab = S.log.chat.length;
    tun();
    S.step(6);
    ok(zu(ab) === soll, `Chat zum Radio: 1,26 s nach JAM FM ${was}, er schreibt zu „${zu(ab)}“ statt „${soll}“`);
    S.step(12);
  }
  let empfang = false;
  g.radioSpielt = () => empfang;
  const nk = S.log.chat.length;
  g.onRadio('jamfm');
  S.step(8);
  ok(zu(nk) === '', 'Chat zum Radio: JAM FM ohne Empfang, der Chat freut sich über die Musik');
  empfang = true;
  S.step(3);
  ok(zu(nk) === 'jamfm', `Chat zum Radio: JAM FM hat jetzt Empfang, er schreibt zu „${zu(nk)}“`);
  delete g.radioSpielt;
  S.step(10);
  g.onRadio(null);
  S.step(5);
  ok(S.log.chat.some((c) => RADIO_LINES.aus.includes(c.text)), 'Chat zum Ausschalten');
  S.step(10);
  const n1 = S.log.chat.length;
  g.onRadio('bananensaftEnde');
  S.step(5);
  ok(S.log.chat.slice(n1).some((c) => RADIO_LINES.bananensaftEnde.includes(c.text)), 'Chat zum Ende von Bananensaft Boost');
  // das Sprachstudio sagt das Lied an (beim Einschalten und am Ende), mit Adams echten Worten; beim schnellen
  // Weiterschalten entfällt die Ansage
  const said = [];
  const orig = g.studio.radio.bind(g.studio);
  g.studio.radio = (t, done) => (said.push(t), orig(t, done));
  S.step(10);
  g.onRadio('bananensaft');
  S.step(3);
  ok(said.length === 1 && RADIO_ANSAGE.bananensaft.includes(said[0]), `Ansage beim Einschalten: ${said}`);
  S.step(10);
  g.onRadio('bananensaftEnde');
  S.step(3);
  ok(said.length === 2 && RADIO_ANSAGE.bananensaftEnde.includes(said[1]), `Ansage am Ende: ${said}`);
  S.step(10);
  g.onRadio('bananensaft');
  S.step(0.5);
  g.onRadio(null);
  S.step(3);
  ok(said.length === 2, 'Ansage trotz Weiterschalten');
  // done: kommt, wenn die Ansage zu Ende ist (dann beginnt das Lied), und gleich bei Sendern ohne Ansage
  S.step(10);
  // (die Sprachausgabe der Simulation meldet kein Ende: hier endet jeder Satz nach seiner Dauer)
  const say0 = g.speech.say;
  g.speech.say = (text, voice, o) => {
    const d = say0(text, voice, o);
    if (d && o?.onEnd) g.later(d, o.onEnd);
    return d;
  };
  let fertig = 0;
  g.onRadio('bananensaft', () => fertig++);
  S.step(0.3);
  ok(fertig === 0, 'Lied beginnt vor der Ansage');
  S.step(20);
  ok(fertig === 1, `Lied beginnt nach der Ansage nicht: ${fertig}`);
  g.onRadio('jamfm', () => fertig++);
  ok(fertig === 2, 'JAM FM wartet auf eine Ansage');
  // in der Pause umgeschaltet: das Lied läuft schon, das Studio sagt nichts hinterher
  S.step(10);
  const n1b = said.length;
  g.onRadio('bananensaft', null, { ansage: false });
  S.step(5);
  ok(said.length === n1b, `Ansage nach dem Umschalten in der Pause: ${said.slice(n1b)}`);
  // Push Don’t Blush: Ansage beim Einschalten (das Lied beginnt danach) und am Ende, Chat beim Ende
  S.step(10);
  const n2 = said.length;
  g.onRadio('pushdontblush', () => fertig++);
  S.step(0.3);
  ok(fertig === 2, 'Push Don’t Blush beginnt vor der Ansage');
  S.step(25);
  ok(fertig === 3 && RADIO_ANSAGE.pushdontblush.includes(said[n2]), `Ansage Push Don’t Blush: ${said.slice(n2)} ${fertig}`);
  S.step(10);
  const n3 = S.log.chat.length;
  g.onRadio('pushdontblushEnde');
  S.step(5);
  ok(RADIO_ANSAGE.pushdontblushEnde.includes(said[n2 + 1]), `Ansage am Ende von Push Don’t Blush: ${said.slice(n2)}`);
  ok(S.log.chat.slice(n3).some((c) => RADIO_LINES.pushdontblushEnde.includes(c.text)), 'Chat zum Ende von Push Don’t Blush');
  // während der Ansage zu Push Don’t Blush bis Bananensaft Boost weitergeschaltet (Eigentümer, 16.12.2026: „Ansage zur
  // Wiederbelebung, aber dann kommt der Song Bananensaft Boost“): Die alte Ansage endet, Bananensaft Boost bekommt
  // seine eigene, und erst danach beginnt es
  S.step(10);
  // (hier mit der echten Warteschlange der Sprachausgabe, speech.js. Bis es so weit ist, spricht die des Simulators: Die echte
  // geht nach der echten Zeit, beim Vorspulen stünde ihr erster Satz still und alles andere dahinter. Mit RUETTEL=47 am 2.1.2027)
  const simuliert = g.speech;
  const sp = new Speech();
  Object.defineProperty(sp, 'hoerbar', { value: true }); // (wie auf einem Gerät mit deutscher Stimme: Game.radioDuck, onRadio)
  // (in einem Augenblick, in dem das Studio sprechen darf – nicht während BrunnenTV, im Funkloch, beim Laden, am
  // Kaugummiautomaten: studio.js radio – und niemand spricht; beginnt eins davon mittendrin, noch einmal etwas später.
  // Die Rüttel-Probe fand es am 17.12.2026: Mit RUETTEL=1 lief hier gerade eine Folge BrunnenTV, und die Ansage entfiel.
  // Auch kurz vor einer Folge wartet sie: speech.js vorFolge, mit Gong und Vorlauf höchstens 35 s. Mit RUETTEL=9 am 2.1.2027)
  const stumm = () => !!(g.tv || g.funkloch > 0 || g.charging || g.automat || g.folgeIn() < 40);
  let lauf = null;
  for (let versuch = 0; versuch < 20 && !lauf; versuch++) {
    g.speech = simuliert;
    for (let i = 0; i < 600 && stumm(); i++) S.step(0.5);
    g.speech = sp;
    const n4 = said.length;
    const r = { gestoert: false, bananeFrei: 0 };
    // (gleich beginnt eine Folge: Die lange Ansage wartet sie zu Recht ab, speech.js vorFolge. Rüttel-Probe mit 9, 2.1.2027)
    const schritt = (dt) => {
      S.step(dt);
      if (stumm() || sp.queue.some((q) => sp.vorFolge(q))) r.gestoert = true;
    };
    g.onRadio('pushdontblush', () => {});
    schritt(1);
    // (ein Satz, der in der Zwischenzeit kam, spricht zuerst – hier vorgespult; mit RUETTEL=5 eine Begrüßung im Chat)
    for (let i = 0; i < 5 && sp.current && sp.current.text !== said[n4] && sp.pending(said[n4]); i++) sp.cancelCurrent();
    r.spricht = sp.current?.text === said[n4] && RADIO_ANSAGE.pushdontblush.includes(said[n4]);
    r.jetzt = sp.current?.text;
    g.onRadio(null);
    g.onRadio('jamfm');
    g.onRadio('bayern1');
    g.onRadio('bananensaft', () => r.bananeFrei++);
    r.weiter = sp.pending(said[n4]);
    schritt(1);
    // (vor ihr spricht, was schon wartete – etwa eine Navi-Durchsage, die während der alten Ansage kam: Niemand fällt
    // einem ins Wort, speech.js; hier vorgespult. Mit RUETTEL=3 kam eine.)
    for (let i = 0; i < 5 && sp.current && sp.current.text !== said[n4 + 1] && r.bananeFrei === 0; i++) sp.cancelCurrent();
    r.eigene = RADIO_ANSAGE.bananensaft.includes(said[n4 + 1]) && sp.current?.text === said[n4 + 1] && r.bananeFrei === 0;
    r.texte = said.slice(n4);
    r.vorher = r.bananeFrei;
    sp.cancelCurrent();
    r.danach = r.bananeFrei;
    sp.stopAll();
    if (!r.gestoert) lauf = r;
  }
  ok(lauf, 'Radio: In 20 Versuchen kein Augenblick, in dem das Studio sprechen darf – der Fall prüft nichts');
  if (lauf) {
    ok(lauf.spricht, `Ansage Push Don’t Blush spricht nicht: ${lauf.jetzt}`);
    ok(!lauf.weiter, 'alte Ansage spricht nach dem Umschalten weiter');
    ok(lauf.eigene, `keine eigene Ansage für Bananensaft Boost: ${lauf.texte} ${lauf.vorher}`);
    ok(lauf.danach === 1, `Bananensaft Boost beginnt nach seiner Ansage nicht: ${lauf.danach}`);
  }
}
// Hört man keine Stimme („Sprache“ aus, Regler auf null, kein deutsches Gerät: speech.hoerbar), wird für sie auch nichts
// leiser, und ein Lied wartet nicht stumm auf seine Ansage. Die Folge BrunnenTV bleibt der leise Moment. (30.12.2026: 161
// Absenkungen in 30 Minuten, ohne dass jemand sprach)
{
  const S = makeStream({ driver: DRIVERS.mittel, seed: 6, endless: true });
  const g = S.game;
  S.step(5);
  const sp = new Speech();
  let hoerbar = true;
  Object.defineProperty(sp, 'hoerbar', { get: () => hoerbar });
  g.speech = sp;
  for (let i = 0; i < 600 && (g.tv || g.charging || g.automat || g.funkloch > 0 || sp.busy || sp.queue.length || g.radioDuck); i++) S.step(0.5);
  sp.say('Ein Satz, den man hört oder nicht hört, je nachdem.', 'board', { priority: true });
  g.voiceUntil = g.t + 5;
  ok(sp.busy && g.radioDuck === true, 'Radio: wird für eine hörbare Stimme nicht leiser');
  hoerbar = false;
  ok(g.radioDuck === false, 'Radio: wird leiser, obwohl man keine Stimme hört');
  g.tv = g.tv || {};
  ok(g.radioDuck === true, 'Radio: in der Folge BrunnenTV nicht leiser');
  g.tv = null;
  sp.stopAll();
  g.voiceUntil = g.t;
  for (const [h, soll] of [[false, true], [true, false]]) {
    hoerbar = h;
    for (let i = 0; i < 600 && (g.tv || g.charging || g.automat || g.funkloch > 0 || sp.busy || sp.queue.length || sp.satzPause); i++) S.step(0.5);
    let frei = false;
    g.onRadio(null);
    g.onRadio('bananensaft', () => (frei = true));
    S.step(1);
    ok(frei === soll, `Radio: Das Lied ${frei ? 'beginnt' : 'wartet'} nach 1 s, die Ansage ist ${h ? 'zu hören' : 'nicht zu hören'}`);
    sp.stopAll();
  }
}
// Ansagen und Umschalten im Stream, wie im Spiel: echtes Radio (Attrappe des Geräts), echte Sprachausgabe, Verdrahtung
// wie main.js radioCycle und radio.onChange (die Zeilen prüft der Abschnitt „main.js“ unten). Jede Ansage gehört zu
// genau einem Umschalten (radio.tuned, Game.onRadio). (Audit 10, 18.12.2026: S1 – während der Abschlussansage von
// Bananensaft Boost weitergeschaltet, sagte das Studio danach Push Don’t Blush an, das Radio war aus; S4 – endete das
// Lied in der Pause, fiel die Abschlussansage weg; P5 – ein Lied, das noch auf seine Ansage wartete, blieb im neuen
// Stream bis RADIO.cueMax stumm.)
{
  const stand = () => {
    const S = makeStream({ driver: DRIVERS.mittel, seed: 4, endless: true });
    const g = S.game;
    S.step(5);
    const sp = new Speech();
    Object.defineProperty(sp, 'hoerbar', { value: true }); // (wie auf einem Gerät mit deutscher Stimme: Game.radioDuck, onRadio)
    g.speech = sp;
    let el = null;
    const r = new Radio(() => (el = fakeAudio()));
    const said = [];
    const orig = g.studio.radio.bind(g.studio);
    g.studio.radio = (t, done) => (said.push(t), orig(t, done));
    // main.js radioCycle (im Stream, nicht in der Pause) und radio.onChange
    const umschalten = () => {
      const St = r.cycle({ cue: true });
      const tuned = r.tuned;
      g.onRadio(St && St.id, () => r.release(tuned), { ansage: true, tuned });
    };
    r.onChange = (x) => {
      if (!x.justEnded) return;
      const tuned = x.tuned;
      const next = x.station;
      g.onRadioEnde(x.endedSong.id, next && next.id, { tuned, release: next && x.status === 'ansage' ? () => r.release(tuned) : null });
    };
    const stumm = () => !!(g.tv || g.funkloch > 0 || g.charging || g.automat);
    const ruhig = () => {
      for (let i = 0; i < 2000 && (stumm() || sp.busy || sp.queue.length || sp.satzPause); i++) S.step(0.5);
      return !stumm();
    };
    // spricht, bis die Ansage text dran ist (was schon wartete, vorgespult)
    const bisAnsage = (liste) => {
      for (let i = 0; i < 6 && sp.current && !liste.includes(sp.current.text); i++) sp.cancelCurrent();
      return liste.includes(sp.current?.text);
    };
    const ansagen = () => said.map((t) => Object.keys(RADIO_ANSAGE).find((k) => RADIO_ANSAGE[k].includes(t)));
    return { S, g, sp, r, el: () => el, umschalten, ruhig, bisAnsage, ansagen, said };
  };
  const banane = RADIO.stations.findIndex((s) => s.id === 'bananensaft');

  // #541. Die Stimme ist vor der Schätzung fertig. Beim Weiterschalten in der
  // Satzpause darf die wartende Liedansage die alte Schätzung nicht zurückholen.
  {
    const A = stand();
    const { sp, g, r } = A;
    ok(A.ruhig() && !g.radioDuck, 'Jobliste und Radio ohne ruhigen Anfang');
    g.fiveVorlesen();
    g.studio.update();
    const kopf = sp.current;
    const bis = g.studio.until;
    r.tune(banane - 1);
    A.umschalten();
    A.S.step(1.8);
    ok(kopf && sp.current === kopf && bis > g.t + LISTE.pause && sp.queue.some((q) => q.text === A.said[0]),
      'Die Liedansage wartet nicht hinter der Jobliste');
    kopf?.fertig();
    A.umschalten();
    A.umschalten();
    A.umschalten();
    ok(r.station?.id === 'jamfm' && !sp.busy && !sp.queue.length && Math.abs(g.studio.until - g.t - LISTE.pause) < 1e-6,
      'Nach dem Weiterschalten dauert die Satzpause der Jobliste noch ' + (g.studio.until - g.t).toFixed(2) + ' s');
    sp.stopAll();
  }

  // #541. Wieder auf einem Sender, die Ansage ist entfallen. Kein leises Radio ohne Stimme.
  for (const fall of ['wartet', 'spricht', 'neuere Stimme', 'ältere Stimme', 'neuerer Studiosatz', 'älterer Studiosatz']) {
    const A = stand();
    const { sp, g, r } = A;
    ok(A.ruhig() && !g.radioDuck, fall + ' kein ruhiger Anfang');
    if (fall === 'wartet') sp.say('Ein Moment, bitte.', 'board');
    const alt = g.t + 4;
    if (fall === 'ältere Stimme') g.voiceUntil = alt;
    if (fall === 'älterer Studiosatz') g.studio.until = alt;
    r.tune(banane - 1);
    A.umschalten();
    A.S.step(0.7);
    ok(A.said.length === 1 && sp.pending(A.said[0]), fall + ' keine Liedansage');
    const neu = g.t + 22;
    if (fall === 'neuere Stimme') g.voiceUntil = neu;
    if (fall === 'neuerer Studiosatz') g.studio.until = neu;
    A.umschalten();
    A.umschalten();
    A.umschalten();
    if (fall === 'wartet') sp.current.fertig();
    ok(r.station?.id === 'jamfm' && !sp.busy && !sp.queue.length, fall + ' nicht still oder falscher Sender');
    A.el().emit('playing');
    r.update(RADIO.fade, { duck: g.radioDuck });
    const v = A.el().volume / RADIO.vol;
    const frei = fall === 'wartet' || fall === 'spricht';
    if (!frei) {
      const bis = fall.endsWith('Stimme') ? g.voiceUntil : g.studio.until;
      ok(bis === (fall.startsWith('älter') ? alt : neu), fall + ' fremde Frist verändert');
    }
    ok(Math.abs(v - (frei ? 1 : RADIO.duck)) < 1e-6,
      fall + ' nach dem Weiterschalten bei ' + Math.round(100 * v) + ' Prozent, Rest ' + (g.studio.until - g.t).toFixed(2) + ' s');
    sp.stopAll();
  }

  // S1: Bananensaft Boost endet im Stream, die Abschlussansage spricht – Mini Adam schaltet weiter (Push Don’t Blush → aus)
  {
    const A = stand();
    ok(A.ruhig(), 'S1: kein ruhiger Augenblick');
    A.r.cueNext = true;
    A.r.tune(banane);
    A.el().emit('ended');
    A.S.step(1);
    ok(A.r.station?.id === 'pushdontblush' && A.r.status === 'ansage', `S1: nach dem Lied wartet nicht Push Don’t Blush: ${A.r.station?.id} ${A.r.status}`);
    ok(A.bisAnsage(RADIO_ANSAGE.bananensaftEnde), `S1: Abschlussansage spricht nicht: ${A.sp.current?.text}`);
    A.umschalten();
    ok(A.r.index === -1 && A.g.radioId === null, `S1: nach dem Weiterschalten radioId ${A.g.radioId} (Radio ${A.r.station?.id ?? 'aus'})`);
    A.S.step(3);
    for (let i = 0; i < 6 && A.sp.current; i++) A.sp.cancelCurrent(), A.S.step(1);
    ok(!A.ansagen().includes('pushdontblush'), `S1: nach dem Weiterschalten sagt das Studio an: ${A.ansagen()}`);
    ok(A.g.radioId === null && A.r.status === 'aus', `S1: danach radioId ${A.g.radioId}, Radio ${A.r.status}`);
    // … und weiter auf JAM FM: die Chat-Zeilen gehören dazu, radioId ist jamfm
    A.umschalten();
    A.S.step(2);
    ok(A.g.radioId === 'jamfm', `S1: JAM FM, radioId ${A.g.radioId}`);
    A.sp.stopAll();
  }
  // Gegenprobe: ohne Weiterschalten kommen Abschlussansage, Ansage Push Don’t Blush und danach das Lied
  {
    const A = stand();
    ok(A.ruhig(), 'Gegenprobe: kein ruhiger Augenblick');
    A.r.cueNext = true;
    A.r.tune(banane);
    A.el().emit('ended');
    A.S.step(1);
    ok(A.bisAnsage(RADIO_ANSAGE.bananensaftEnde), `Gegenprobe: Abschlussansage spricht nicht: ${A.sp.current?.text}`);
    A.sp.cancelCurrent();
    A.S.step(1);
    ok(A.bisAnsage(RADIO_ANSAGE.pushdontblush) && A.r.status === 'ansage', `Gegenprobe: keine Ansage Push Don’t Blush: ${A.ansagen()} ${A.r.status}`);
    A.sp.cancelCurrent();
    ok(A.r.status === 'sucht' && A.g.radioId === 'pushdontblush', `Gegenprobe: Push Don’t Blush beginnt nach seiner Ansage nicht: ${A.r.status} ${A.g.radioId}`);
    A.sp.stopAll();
  }
  // S4: Bananensaft Boost endet in der Pause (cueNext false: Push Don’t Blush läuft gleich) – nach „Weiter“ kommt die
  // Abschlussansage (in Spielzeit), radioId ist Push Don’t Blush
  {
    const A = stand();
    ok(A.ruhig(), 'S4: kein ruhiger Augenblick');
    A.r.cueNext = false;
    A.r.tune(banane);
    A.el().emit('ended');
    ok(A.r.station?.id === 'pushdontblush' && A.r.status === 'sucht', `S4: Push Don’t Blush läuft nicht gleich: ${A.r.status}`);
    A.S.step(1.5);
    ok(A.ansagen().join() === 'bananensaftEnde', `S4: Ansagen nach dem Ende in der Pause: ${A.ansagen()}`);
    ok(A.g.radioId === 'pushdontblush', `S4: radioId ${A.g.radioId}`);
    A.sp.stopAll();
  }
  // #541. Der Stream wechselt vor, während oder nach der Abschlussansage.
  // Das nächste Lied wartet dann auch nicht mehr auf seine eigene Ansage.
  for (const art of [0, 0.3, 0.55, 0.65, 1, 'wartet', 'danach', 'aus']) for (const ende of ['neu', 'quit', 'tab']) {
    const A = stand();
    const { S, g, r, sp } = A;
    const name = 'Liedwechsel ' + art + ' / ' + ende;
    ok(A.ruhig(), name + ' kein ruhiger Augenblick');
    r.cueNext = true;
    r.tune(banane);
    A.el().emit('playing');
    if (art === 'wartet') sp.say('Ein Moment, bitte.', 'board', { priority: true });
    A.el().emit('ended');
    await Promise.resolve();
    ok(r.status === 'ansage' && r.station?.id === 'pushdontblush', name + ' nächstes Lied wartet nicht');
    const t = typeof art === 'number' ? art : 1;
    if (t) S.step(t);
    for (let j = 0; j < t * 60; j++) r.update(1 / 60);
    if (art === 'wartet') ok(sp.queue.some(q => q.text === A.said[0]), name + ' Abschlussansage wartet nicht');
    else if (t > 0.6) ok(A.bisAnsage(RADIO_ANSAGE.bananensaftEnde), name + ' Abschlussansage fehlt');
    if (art === 'danach') sp.cancelCurrent();
    if (art === 'aus') A.umschalten();
    const n = A.el().played.length;
    sp.pause(true);
    if (ende === 'tab') r.hold(true);
    for (let j = 0; j < 60; j++) r.update(1 / 60, { paused: true });
    if (ende === 'neu') g.start({ upgrades: {}, best: {}, wallet: 0 });
    else g.end(ende);
    if (ende === 'tab') {
      ok(A.el().paused && A.el().played.length === n, name + ' im Hintergrund losgespielt');
      r.hold(false);
    }
    await Promise.resolve();
    if (art === 'aus') ok(A.el().paused && r.status === 'aus' && A.el().played.length === n, name + ' wieder eingeschaltet');
    else {
      ok(!g.radioDone && !A.el().paused && r.station?.id === 'pushdontblush' && A.el().played.length === n + 1,
        name + ' wartet nach dem Wechsel oder startet mehrfach, ' + r.status + ', Starts ' + (A.el().played.length - n));
      A.el().emit('playing');
      for (let j = 0; j < 60; j++) r.update(1 / 60);
      ok(A.el().volume > 0.5 * RADIO.vol, name + ' bleibt stumm');
    }
    sp.stopAll();
  }

  // P5: auf Bananensaft Boost geschaltet, die Ansage wartet noch – der Stream beginnt neu (Game.start) oder endet
  // (Game.end): Das Lied wartet nicht mehr auf eine Ansage, die nie kommt
  // (die Klasse dahinter: speech.stopAll wirft die Warteschlange weg – jeder wartende Satz bekommt onDrop, wie say es
  // verspricht; sonst wartet, wer an onDrop hängt – ein Lied, ein Angebot am Rand, ein Untertitel –, vergeblich)
  {
    const sp = new Speech();
    Object.defineProperty(sp, 'hoerbar', { value: true }); // (wie auf einem Gerät mit deutscher Stimme: Game.radioDuck, onRadio)
    const weg = [];
    sp.say('Der erste Satz spricht.', 'board', { onDrop: () => weg.push(1) });
    sp.say('Der zweite wartet.', 'board', { onDrop: () => weg.push(2) });
    sp.say('Der dritte wartet mit Vorrang.', 'board', { priority: true, onDrop: () => weg.push(3) });
    sp.stopAll();
    ok(weg.includes(2) && weg.includes(3) && !sp.queue.length, `speech.stopAll: wartende Sätze ohne onDrop (${weg})`);
  }
  for (const [name, wann, aus] of [
    ['Neustart, Ansage noch in game.later', 0.3, (g) => g.start({ upgrades: {}, best: {}, wallet: 0 })],
    ['Neustart, Ansage wartet in der Sprachausgabe', 1, (g) => g.start({ upgrades: {}, best: {}, wallet: 0 })],
    ['Streamende, Ansage noch in game.later', 0.3, (g) => g.end('quit')],
    ['Streamende, Ansage wartet in der Sprachausgabe', 1, (g) => g.end('quit')],
  ]) {
    const A = stand();
    ok(A.ruhig(), `P5 ${name}: kein ruhiger Augenblick`);
    A.r.tune(banane - 1);
    // (vor ihr spricht noch jemand: Sie wartet in der Warteschlange)
    A.sp.say('Ein langer Satz, der noch eine ganze Weile dauert, bevor jemand anderes sprechen darf.', 'board', { priority: true });
    A.umschalten();
    ok(A.r.station?.id === 'bananensaft' && A.r.status === 'ansage', `P5 ${name}: Lied wartet nicht auf seine Ansage: ${A.r.status}`);
    A.S.step(wann);
    ok(wann < 0.6 ? !A.said.length : A.sp.pending(A.said[0]) && A.sp.current?.text !== A.said[0], `P5 ${name}: Ansage steht nicht, wo sie soll (${A.said.length})`);
    aus(A.g);
    ok(A.r.status !== 'ansage', `P5 ${name}: Das Lied wartet weiter stumm auf seine Ansage (${A.r.status})`);
    A.sp.stopAll();
  }
}

// die Ansagen: nur Adams echte Worte aus dem Stream (Transkript vom Eigentümer, 07.12.2026)
ok(RADIO_ANSAGE.bananensaft.every((t) => t.includes('Origamihase') && t.includes('Krass, ist das selbst geschrieben? Weil das hat so viele Insider.')), 'Ansage beim Einschalten');
ok(RADIO_ANSAGE.bananensaftEnde.every((t) => /Adam damals: (Das ist stabil\.|Ey, Wahnsinn!)$/.test(t)), 'Ansage am Ende');
// Push Don’t Blush (Eigentümer, 12.12.2026): als unveröffentlicht angesagt, mit dem Thema aus dem Stream (lbItN-BYlKE:
// 61 % der Frauen ohne Wiederbelebung, 95 % männliche Trainingspuppen), ohne Marke oder Sponsor
ok(RADIO_ANSAGE.pushdontblush.every((t) => t.includes('Origamihase') && /nveröffentlicht/.test(t) && t.includes('95 Prozent aller Erste-Hilfe-Trainingspuppen haben einen männlichen Körper')), 'Ansage Push Don’t Blush');
ok(RADIO_ANSAGE.pushdontblush.every((t) => t.includes('61 Prozent aller Frauen bekommen im Notfall in der Öffentlichkeit keine Herz-Lungen-Wiederbelebung')), 'Ansage Push Don’t Blush ohne die 61 % (Eigentümer: die Fakten auf jeden Fall nennen)');
ok(![...RADIO_ANSAGE.pushdontblush, ...RADIO_ANSAGE.pushdontblushEnde, ...RADIO_LINES.pushdontblush, ...RADIO_LINES.pushdontblushEnde].some((t) => /axa|uefa/i.test(t)), 'Marke in Push Don’t Blush');

// main.js: das Radio gehört dem Wagen, ist beim Laden aus, läuft in den nächsten Stream weiter und wird nicht gespeichert
{
  const m = mainSource();
  ok(/const radio = new Radio\(\)/.test(m) && !/settings\.radio(?!Volume)|save\.radio/.test(m), 'Radio wird gespeichert oder fehlt');
  // ein neuer Stream lässt das Radio weiterspielen (Eigentümer, 17.12.2026: „wird das Radio gestoppt und spielt nicht
  // weiter - das ist schade“): Nur Seite verlassen (pagehide) schaltet es aus
  const startRun = m.slice(m.indexOf('function startRun'), m.indexOf('\nfunction', m.indexOf('function startRun') + 10));
  ok(startRun.length > 100 && !/radio\.(off|tune|stop)\(/.test(startRun), 'neuer Stream schaltet das Radio aus');
  // (die Verdrahtung, die der Abschnitt „Ansagen und Umschalten“ oben nachbaut – ändert sie sich hier, dort auch)
  ok(m.includes("else game.onRadioEnde(song.id, next && next.id, { tuned, release: next && r.status === 'ansage' ? () => radio.release(tuned) : null });"), 'Ende des Lieds nicht verdrahtet wie im Prüfstand (Game.onRadioEnde)');
  ok(m.includes('if (game.running) game.onRadio(S && S.id, live ? () => radio.release(tuned) : null, { ansage: live, tuned });'), 'Umschalten nicht verdrahtet wie im Prüfstand (Game.onRadio mit tuned)');
  ok(/radio\.cueNext = \(game\.running && !paused\) \|\| imAbspann\(\)/.test(m), 'nächstes Lied weiß nicht, ob es auf seine Ansage wartet');
  // im Abspann sagt das Studio die Lieder auch an, und nach Bananensaft Boost kommt Push Don’t Blush (Eigentümer, 17.12.2026)
  ok(/if \(imAbspann\(\)\) abspannAnsage\(song\.id \+ 'Ende', next \? \(\) => abspannAnsage\(next\.id, \(\) => radio\.release\(tuned\), tuned\) : null, tuned\)/.test(m) && /else if \(abspann\) abspannAnsage\(S && S\.id, \(\) => radio\.release\(tuned\), tuned\)/.test(m), 'im Abspann keine Ansagen fürs Radio');
  // (auch dort gehört jede Ansage zu einem Umschalten: done der Abschlussansage, die das Weiterschalten zurückzieht, sagt
  // nichts mehr an – wie Game.onRadio, Audit 10 S1)
  ok(/function abspannAnsage\(id, done = null, tuned = radio\.tuned\) \{[\s\S]{0,300}if \(tuned !== radio\.tuned\) return void done\?\.\(\);\s*if \(abspannText\)/.test(m), 'Abspann: Ansage nach dem Weiterschalten');
  // das Lied beginnt nur nach seiner eigenen Ansage; in der Pause sofort und ohne Ansage (Eigentümer, 16.12.2026)
  ok(/const tuned = radio\.tuned/.test(m) && /radio\.release\(tuned\)/.test(m) && !/radio\.release\(\)/.test(m), 'Ansage gibt jedes wartende Lied frei');
  ok(/const live = game\.running && !paused/.test(m) && /radio\.cycle\(\{ cue: live \|\| abspann \}\)/.test(m) && /\{ ansage: live, tuned \}/.test(m), 'in der Pause wartet das Lied auf die Ansage');
  ok(/input\.take\('radio'\)\) radioCycle\(\)/.test(m) && /a === 'radio'/.test(m) && /radio\.update\(dt/.test(m) && /st\.radio = radio\.label/.test(m), 'Radio nicht verdrahtet');
  ok(/st\.radio/.test(readFileSync(new URL('../src/cockpit/screen.js', import.meta.url), 'utf8')), 'Mittelbildschirm zeigt das Radio nicht');
  // Leiser, solange jemand spricht – im Stream (Game.radioDuck) und im Abspann: dort solange die Sprachausgabe spricht
  // (die Antwort der Stadtpolizei nach einer Verhaftung, eine Liedansage, auch nach einem verborgenen Tab) und kurz nach
  // einer Liedansage. (Code-Audit 11 R41-Z2, 20.12.2026: Im Abspann galt nur eine Frist auf der Wanduhr ab dem Einreihen
  // der Liedansage – unter der Stadtpolizei blieb das Radio laut.) Die echten Funktionen aus main.js, mit gestellter Lage.
  ok(/radio\.update\(dt, \{[^}]*duck: radioLeise\(\),/.test(m), 'radio.update bekommt duck nicht aus radioLeise()');
  const fn = (name) => /\nfunction (\w+)\(\) \{\n[\s\S]*?\n\}/g.exec(m.slice(m.indexOf('\nfunction ' + name + '(')))?.[0] || '';
  const quelle = fn('imAbspann') + fn('radioLeise');
  ok(quelle.includes('function imAbspann') && quelle.includes('function radioLeise'), 'imAbspann oder radioLeise in main.js nicht gefunden');
  const alt = fn('imAbspann') + 'function radioLeise() { return game.radioDuck || (imAbspann() && performance.now() < abspannBis); }';
  const leise = (lage, q = quelle.includes('function radioLeise') ? quelle : alt) => new Function('scope', `with (scope) { ${q}; return radioLeise(); }`)(lage);
  const lage = (o) => ({ game: { running: false, radioDuck: false }, paused: false, state: 'over', speech: { busy: false }, abspannBis: 0, performance: { now: () => 5000 }, ...o });
  ok(leise(lage({ speech: { busy: true } })), 'Abspann: Das Radio bleibt laut, während die Stadtpolizei antwortet (die Sprachausgabe spricht)');
  ok(leise(lage({ state: 'ending', speech: { busy: true } })), 'Abspann (ausrollen): Das Radio bleibt laut, während jemand spricht');
  ok(leise(lage({ abspannBis: 5500 })), 'Abspann: Das Radio wird kurz nach der Liedansage nicht mehr leise');
  ok(!leise(lage({ abspannBis: 4000 })), 'Abspann: Das Radio bleibt leise, obwohl niemand spricht');
  ok(!leise(lage({ state: 'title', speech: { busy: true } })), 'Titel: Das Radio wird leise (nur Stream und Abspann)');
  ok(leise(lage({ game: { running: true, radioDuck: true }, state: 'drive' })) && !leise(lage({ game: { running: true, radioDuck: false }, state: 'drive', speech: { busy: true } })), 'Im Stream gilt Game.radioDuck');
  // In der Pause steht der Satz, und niemand spricht: Das Radio klingt so laut wie eingestellt, auch wer es dort regelt, hört
  // es. (R78-A19, 24.12.2026: Es blieb die ganze Pause auf RADIO.duck, wenn vorher jemand sprach oder eine Folge lief)
  for (const [was, o] of [['jemand spricht', { game: { running: true, radioDuck: true }, state: 'drive', speech: { busy: true } }], ['eine Folge läuft', { game: { running: true, radioDuck: true }, state: 'drive' }]]) {
    ok(leise(lage(o)) && !leise(lage({ ...o, paused: true })), `Pause, und ${was}: Das Radio bleibt leise, obwohl niemand spricht`);
  }
  // Gegenprobe: die Regel bis R41-Z2 (nur die Frist der Liedansage) fällt bei der Stadtpolizei auf
  ok(!leise(lage({ speech: { busy: true } }), alt), 'Gegenprobe: Die alte Regel macht das Radio unter der Stadtpolizei leise – die Prüfung sieht nichts');
}

// Der Knopf „📻 …“ in der Pause sagt den Sender, der läuft – nach jedem Wechsel, gleich von wo (Code-Audit 11 R29-E1,
// 19.12.2026: Taste R in der Pause schaltete weiter, der Knopf blieb bei „📻 Radio aus“; nur der Klick auf ihn und das
// Ende eines Lieds schrieben ihn neu). Die ganze Art: (1) Jeder Wechsel des Radios meldet sich über onChange, und
// danach ist radio.station der neue Sender – Weiterschalten durch alle Sender bis aus, Ende eines Lieds (auch mit
// Ansage des nächsten), eine Adresse ohne Empfang; (2) main.js schreibt den Knopf in onChange vor jeder Bedingung, und
// sonst nirgends (kein Weg, der einen eigenen Stand vom Knopf führt).
{
  const gemeldet = [];
  let el;
  const r = new Radio(() => (el = fakeAudio()));
  r.onChange = (x) => gemeldet.push(x.station ? x.station.id : 'aus');
  const wechsel = (was, f) => {
    gemeldet.length = 0;
    f();
    const jetzt = r.station ? r.station.id : 'aus';
    ok(gemeldet.length >= 1 && gemeldet[gemeldet.length - 1] === jetzt, `Radio: ${was} – onChange ${gemeldet.length ? 'meldet ' + gemeldet.join(', ') : 'meldet nichts'}, es läuft ${jetzt}`);
  };
  for (let i = 0; i <= RADIO.stations.length; i++) wechsel(`Weiterschalten ${i + 1}`, () => r.cycle({ cue: i % 2 === 1 }));
  const lied = RADIO.stations.findIndex((s) => s.song);
  r.tune(lied);
  r.cueNext = true;
  wechsel('Ende eines Lieds', () => el.emit('ended'));
  const tot = new Radio(() => (el = fakeAudio(() => true)));
  tot.onChange = (x) => gemeldet.push(x.status === 'kein Empfang' ? 'kein Empfang' : x.station ? x.station.id : 'aus');
  gemeldet.length = 0;
  tot.cycle();
  for (let i = 0; i < 6; i++) el.emit('error');
  ok(gemeldet.includes('kein Empfang'), `Radio ohne Empfang: onChange meldet ${gemeldet.join(', ')}`);
  // Die Zeile unter „📻 Radio“ im Titel (Wunsch des Eigentümers, 24.12.2026) nennt auch den Empfang (radio.label). Was auch
  // geschieht: Zuletzt gemeldet ist, was gilt. (Beim Bau gefunden: Brach ein Sender ab oder stieg er nach dem Hintergrund
  // neu ein, suchte er wieder und meldete es nicht)
  const letztes = RADIO.stations.length - 1;
  for (const [was, sender, f, soll] of [
    ['eingeschaltet', 0, () => {}, 'JAM FM · sucht …'],
    ['der Sender spielt', 0, (x, a) => a.emit('playing'), 'JAM FM'],
    ['der Sender bricht ab, die nächste Adresse', 0, (x, a) => (a.emit('playing'), a.emit('error')), 'JAM FM · sucht …'],
    ['der Sender läuft nicht an, die nächste Adresse', 0, (x, a) => (a.emit('playing'), a.emit('error'), x.update(RADIO.wait + 1)), 'JAM FM · sucht …'],
    ['keine Adresse geht', 0, (x, a) => RADIO.stations[0].urls.forEach(() => a.emit('error')), 'JAM FM · kein Empfang'],
    ['aus dem Hintergrund zurück (Sender)', 0, (x, a) => (a.emit('playing'), x.hold(true), x.hold(false)), 'JAM FM · sucht …'],
    ['aus dem Hintergrund zurück (Lied)', lied, (x, a) => (a.emit('playing'), x.hold(true), x.hold(false)), 'Bananensaft Boost · sucht …'],
    ['ein Lied wartet auf seine Ansage', lied, (x) => x.tune(lied, { cue: true }), 'Bananensaft Boost · gleich …'],
    ['die Ansage ist vorbei', lied, (x) => (x.tune(lied, { cue: true }), x.release()), 'Bananensaft Boost · sucht …'],
    ['das erste Lied ist zu Ende', lied, (x, a) => (a.emit('playing'), a.emit('ended')), 'Push Don’t Blush · sucht …'],
    ['das letzte Lied ist zu Ende', letztes, (x, a) => (a.emit('playing'), a.emit('ended')), null],
    ['ausgeschaltet', 0, (x) => x.off(), null],
  ]) {
    const zeile = [];
    const x = new Radio(() => (el = fakeAudio()));
    x.onChange = (y) => zeile.push(y.label);
    x.tune(sender);
    f(x, el);
    ok(x.label === soll && zeile.at(-1) === soll, `Titel, ${was}: Das Radio sagt „${x.label}“, gemeldet ist „${zeile.at(-1)}“ (erwartet „${soll}“)`);
  }
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const i0 = m.indexOf('radio.onChange = (r) => {');
  const vorBedingung = i0 < 0 ? '' : m.slice(i0, m.indexOf('if (', i0));
  ok(/querySelectorAll\('\.radio-btn'\)\) b\.textContent = radioButtonLabel\(\)/.test(vorBedingung), 'main.js radio.onChange: schreibt den Knopf „📻 …“ nicht bei jedem Wechsel (vor jeder Bedingung)');
  ok(/^ {2}menus\.radioZeile\(\);$/m.test(vorBedingung), 'main.js radio.onChange: schreibt die Zeile unter „📻 Radio“ im Titel nicht bei jedem Wechsel (vor jeder Bedingung)');
  // (was dort steht: der Sender mit seinem Empfang, sonst „aus“; blau nur, solange er läuft oder sucht. Die echte Zeile aus main.js)
  const stand = /^ +radioStand: (\(\) => \(\{.*\}\)),$/m.exec(m)?.[1] ?? 'null';
  const liest = (x) => JSON.stringify(new Function('radio', `return (${stand})?.()`)(x));
  const x = new Radio(() => (el = fakeAudio()));
  const lauf = [liest(x)];
  x.tune(0);
  lauf.push(liest(x));
  el.emit('playing');
  lauf.push(liest(x));
  el.pause();
  await tick();
  lauf.push(liest(x));
  x.weiter();
  RADIO.stations[0].urls.forEach(() => el.emit('error'));
  lauf.push(liest(x));
  ok(lauf.join() === '{"text":"aus","an":false},{"text":"JAM FM · sucht …","an":true},{"text":"JAM FM","an":true},{"text":"JAM FM · angehalten","an":false},{"text":"JAM FM · kein Empfang","an":false}', `main.js radioStand: ${lauf.join(' ')}`);
  const schreiber = [...mainSource().matchAll(/(?<!function )radioButtonLabel\(\)/g)].length;
  ok(schreiber === 2, `main.js: radioButtonLabel() an ${schreiber} Stellen statt 2 (radioLabel fürs Zeichnen, radio.onChange) – ein eigener Weg zum Knopf?`);
}

// main.js: Was in jedem Bild auch in der Pause läuft (nach dem Block if (!frozen) in step), weiß von der Pause – es bekommt
// paused/frozen oder dt = 0. Sonst zählt eine Frist, die auf ein Ereignis der Spielzeit wartet, die Pause mit (Audit 9,
// Befund ZT4: radio.update bekam nur dt, die Frist der Ansage lief weiter).
{
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  /** Index der schließenden Klammer zur öffnenden bei i (Klammern in Zeichenketten und Kommentaren zählen mit – reicht hier). */
  const zu = (text, i, auf = '{', ab = '}') => {
    let tief = 0;
    for (let k = i; k < text.length; k++) {
      if (text[k] === auf) tief++;
      else if (text[k] === ab && --tief === 0) return k;
    }
    return -1;
  };
  const f0 = main.indexOf('function step(');
  const stepEnde = zu(main, main.indexOf('{', main.indexOf(')', f0)));
  const fz = main.indexOf('if (!frozen) {', f0);
  const nachPause = fz > 0 && fz < stepEnde ? main.slice(zu(main, main.indexOf('{', fz)) + 1, stepEnde) : '';
  const aufrufe = [];
  for (const m of nachPause.matchAll(/\b([\w.]+\.update|placeFacecam)\(/g)) {
    const a = m.index + m[0].length - 1;
    aufrufe.push({ name: m[1], args: nachPause.slice(a, zu(nachPause, a, '(', ')') + 1) });
  }
  const blind = aufrufe.filter((x) => !/\b(paused|frozen)\b/.test(x.args));
  ok(aufrufe.length >= 4 && aufrufe.some((x) => x.name === 'radio.update'), `main.js step: nach if (!frozen) nur ${aufrufe.length} Aufrufe gefunden (${aufrufe.map((x) => x.name)}) – sucht die Prüfung noch richtig?`);
  ok(!blind.length, `main.js step: läuft auch in der Pause und weiß nichts von ihr: ${blind.map((x) => x.name + x.args.slice(0, 60)).join(' | ')}`);
}

// Einstellungen: der Regler steht unter „Lautstärke“, sein Wert wird geprüft gespeichert
{
  ok(cleanSettings({ radioVolume: 2 }).radioVolume === 0.5 && cleanSettings({ radioVolume: 0.2 }).radioVolume === 0.2, 'Radio-Lautstärke im Spielstand');
  const menus = readFileSync(new URL('../src/ui/menus.js', import.meta.url), 'utf8');
  ok(/slider\('radioVolume', '📻 Radio'/.test(menus) && /this\.h\.setting\(key, parseFloat/.test(menus), 'Regler Radio-Lautstärke fehlt in den Einstellungen');
  ok(/gain: settings\.radioVolume \* settings\.volume/.test(mainSource()), 'Regler wirkt nicht aufs Radio');
  ok(/gain: [^,]*\(game\.radioStumm \? 0 : 1\)/.test(mainSource()), 'das Radio spielt weiter, während der Hausmeister der Großfamilie alle Frequenzen löscht');
}

console.log(`radio-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);

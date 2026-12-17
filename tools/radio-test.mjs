// Prüfstand Autoradio (src/radio.js): zuerst aus, Taste R schaltet aus → JAM FM → Bayern 1 → Bananensaft Boost →
// Push Don’t Blush → aus,
// eine Adresse, die nicht geht, führt zur nächsten (keine: „kein Empfang“), leiser beim Sprechen, stumm ohne Ton; der
// Chat hört mit. Bananensaft Boost ist ein Lied aus docs/audio/: von vorn, im Hintergrund angehalten, am Ende Radio aus.
import { readFileSync, statSync } from 'node:fs';
import { Radio, RADIO } from '../src/radio.js';
import { Speech } from '../src/speech.js';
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
    pause() {
      this.paused = true;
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

// im Stream: der Chat hört mit (nicht bei jedem schnellen Weiterschalten)
{
  const S = makeStream({ driver: DRIVERS.mittel, seed: 2, endless: true });
  const g = S.game;
  S.step(5);
  const n0 = S.log.chat.length;
  g.onRadio('jamfm');
  g.onRadio('bayern1');
  S.step(5);
  const lines = S.log.chat.slice(n0).map((c) => c.text);
  ok(lines.some((t) => RADIO_LINES.jamfm.includes(t)) && !lines.some((t) => RADIO_LINES.bayern1.includes(t)), `Chat zum Radio: ${lines.join(' | ')}`);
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
  // (hier mit der echten Warteschlange der Sprachausgabe, speech.js)
  const sp = new Speech();
  g.speech = sp;
  g.ui.studio = (t, d) => ({ text: t, t: d });
  const n4 = said.length;
  let pdbFrei = 0;
  let bananeFrei = 0;
  g.onRadio('pushdontblush', () => pdbFrei++);
  S.step(1);
  ok(sp.current?.text === said[n4] && RADIO_ANSAGE.pushdontblush.includes(said[n4]), `Ansage Push Don’t Blush spricht nicht: ${sp.current?.text}`);
  g.onRadio(null);
  g.onRadio('jamfm');
  g.onRadio('bayern1');
  g.onRadio('bananensaft', () => bananeFrei++);
  ok(!sp.pending(said[n4]), 'alte Ansage spricht nach dem Umschalten weiter');
  S.step(1);
  ok(RADIO_ANSAGE.bananensaft.includes(said[n4 + 1]) && sp.current?.text === said[n4 + 1] && bananeFrei === 0, `keine eigene Ansage für Bananensaft Boost: ${said.slice(n4)} ${bananeFrei}`);
  sp.cancelCurrent();
  ok(bananeFrei === 1, `Bananensaft Boost beginnt nach seiner Ansage nicht: ${bananeFrei}`);
  sp.stopAll();
}
// die Ansagen: nur Adams echte Worte aus dem Stream (Transkript vom Eigentümer, 07.12.2026)
ok(RADIO_ANSAGE.bananensaft.every((t) => t.includes('Origamihase') && t.includes('Krass, ist das selbst geschrieben? Weil das hat so viele Insider.')), 'Ansage beim Einschalten');
ok(RADIO_ANSAGE.bananensaftEnde.every((t) => /Adam damals: (Das ist stabil\.|Ey, Wahnsinn!)$/.test(t)), 'Ansage am Ende');
// Push Don’t Blush (Eigentümer, 12.12.2026): als unveröffentlicht angesagt, mit dem Thema aus dem Stream (lbItN-BYlKE:
// 61 % der Frauen ohne Wiederbelebung, 95 % männliche Trainingspuppen), ohne Marke oder Sponsor
ok(RADIO_ANSAGE.pushdontblush.every((t) => t.includes('Origamihase') && /nveröffentlicht/.test(t) && t.includes('95 Prozent aller Erste-Hilfe-Trainingspuppen haben einen männlichen Körper')), 'Ansage Push Don’t Blush');
ok(RADIO_ANSAGE.pushdontblush.every((t) => t.includes('61 Prozent aller Frauen bekommen im Notfall in der Öffentlichkeit keine Herz-Lungen-Wiederbelebung')), 'Ansage Push Don’t Blush ohne die 61 % (Eigentümer: die Fakten auf jeden Fall nennen)');
ok(![...RADIO_ANSAGE.pushdontblush, ...RADIO_ANSAGE.pushdontblushEnde, ...RADIO_LINES.pushdontblush, ...RADIO_LINES.pushdontblushEnde].some((t) => /axa|uefa/i.test(t)), 'Marke in Push Don’t Blush');

// main.js: das Radio gehört dem Wagen, ist zuerst aus und wird nicht gespeichert
{
  const m = mainSource();
  ok(/const radio = new Radio\(\)/.test(m) && !/settings\.radio(?!Volume)|save\.radio/.test(m), 'Radio wird gespeichert oder fehlt');
  ok(/if \(r\.justEnded\)[\s\S]{0,600}game\.onRadio\(song\.id \+ 'Ende', \(\) => game\.onRadio\(next\.id, \(\) => radio\.release\(tuned\)\)\)/.test(m), 'Ende des Lieds nicht verdrahtet (Abschlussansage, dann Ansage und Lied)');
  ok(/radio\.cueNext = \(game\.running && !paused\) \|\| imAbspann\(\)/.test(m), 'nächstes Lied weiß nicht, ob es auf seine Ansage wartet');
  // im Abspann sagt das Studio die Lieder auch an, und nach Bananensaft Boost kommt Push Don’t Blush (Eigentümer, 17.12.2026)
  ok(/if \(imAbspann\(\)\) abspannAnsage\(song\.id \+ 'Ende', next \? \(\) => abspannAnsage\(next\.id, \(\) => radio\.release\(tuned\)\)/.test(m) && /else if \(abspann\) abspannAnsage\(S && S\.id, \(\) => radio\.release\(tuned\)\)/.test(m), 'im Abspann keine Ansagen fürs Radio');
  // das Lied beginnt nur nach seiner eigenen Ansage; in der Pause sofort und ohne Ansage (Eigentümer, 16.12.2026)
  ok(/const tuned = radio\.tuned/.test(m) && /radio\.release\(tuned\)/.test(m) && !/radio\.release\(\)/.test(m), 'Ansage gibt jedes wartende Lied frei');
  ok(/const live = game\.running && !paused/.test(m) && /radio\.cycle\(\{ cue: live \|\| abspann \}\)/.test(m) && /\{ ansage: live \}/.test(m), 'in der Pause wartet das Lied auf die Ansage');
  ok(/input\.take\('radio'\)\) radioCycle\(\)/.test(m) && /a === 'radio'/.test(m) && /radio\.update\(dt/.test(m) && /st\.radio = radio\.label/.test(m), 'Radio nicht verdrahtet');
  ok(/st\.radio/.test(readFileSync(new URL('../src/cockpit/screen.js', import.meta.url), 'utf8')), 'Mittelbildschirm zeigt das Radio nicht');
}

// Einstellungen: der Regler steht unter „Lautstärke“, sein Wert wird geprüft gespeichert
{
  ok(cleanSettings({ radioVolume: 2 }).radioVolume === 0.5 && cleanSettings({ radioVolume: 0.2 }).radioVolume === 0.2, 'Radio-Lautstärke im Spielstand');
  const menus = readFileSync(new URL('../src/ui/menus.js', import.meta.url), 'utf8');
  ok(/slider\('radioVolume', '📻 Radio'/.test(menus) && /this\.h\.setting\(key, parseFloat/.test(menus), 'Regler Radio-Lautstärke fehlt in den Einstellungen');
  ok(/gain: settings\.radioVolume \* settings\.volume/.test(mainSource()), 'Regler wirkt nicht aufs Radio');
}

console.log(`radio-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);

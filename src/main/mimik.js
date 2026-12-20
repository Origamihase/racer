// Mini Adams Mimik (aus main.js gelöst): Spielereignisse kommen über game.onMood und werden zu Stimmung, Geste und
// Blick – für beide Figuren gleich: die im Auto (Drohne, Titel, Abspann) und die in der Facecam. Eine Stimme hat Adam
// nicht: er „redet“ in kurzen Stücken mit dem Chat (Mund im Silbentakt, Blick in die Kamera) und hört zu, solange OMI
// oder eine Sprachdurchsage spricht. Figuren, Spiel, Welt, Sprache und Uhr kommen über den Kontext m
// (scenes/context.js).
import { walkerToWave, winkSeite } from '../game/wave.js';
import { SPIEGEL } from '../map/linksverkehr.js';
import { clamp } from '../util.js';
import { m } from '../scenes/context.js';

const adamCtl = { talkFrom: 0, talkUntil: 0, talk: 0, chatK: 0, nextChat: 14, megafon: -1, voice: null, camUntil: 0, quiet: 0, doze: 0, wiperT: 0 };
const hash01 = (k) => {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export function adamDo(fn) {
  for (const a of m.adams) fn(a);
  // dazu die Figur, die freie Kameras im Cockpit sehen (baut das Cockpit erst beim ersten Blick von außen)
  if (m.cockpit.driver) fn(m.cockpit.driver);
}
/** In die Kamera schauen; so lange zieht ihn auch OMI nicht weg. */
function adamToCamera(sec) {
  adamDo((a) => a.lookAt('camera', sec));
  adamCtl.camUntil = Math.max(adamCtl.camUntil, m.worldT + sec);
}
/** Adam spricht in inSec Sekunden für dur Sekunden (verlängert, was schon läuft). */
function adamSay(dur, inSec = 0) {
  const c = adamCtl;
  const from = m.worldT + inSec;
  if (from > c.talkUntil) c.talkFrom = from;
  c.talkUntil = Math.max(c.talkUntil, from + dur);
}
/** Stimmung aus dem Spiel (MOODS in adamMimic.js) oder ein Auftritt: wave, donation, cheer, wiper, megafon. */
export function adamMood(name, k = 1, o = null) {
  adamCtl.quiet = 0;
  switch (name) {
    case 'wave': {
      // winken, nur aus den Anlässen der Regel (game/wave.js: Intro, Fußgänger am Gehweg, „Wink mal!“ im Chat, nach
      // einem Rempler): in die Kamera schauen und „Hallo!“ – zum Fußgänger hin (o.look) still; k < 1 ist der kleine,
      // verlegene Gruß nach einem Rempler. Die offene Hand zeigt die Handfläche dem, den er grüßt
      const small = k < 1;
      const look = o && o.look;
      adamDo((a) => {
        a.gesture('wave', k, look || 'camera');
        a.setMood('happy', small ? 1.6 : 2.4, small ? 0.3 : 0.6);
        if (look) a.lookAt(look, 2.2);
      });
      if (!look) adamToCamera(small ? 1.8 : 2.6);
      if (!look && !small) adamSay(1.6, 0.5);
      break;
    }
    case 'donation':
      // kurz aufs Handy mit dem Chat, lächeln, nicken (wenn er wieder aufschaut), bedanken – der Arm bleibt unten, auch
      // bei großen Spenden (game/wave.js: in der Fahrt geht er nur zum Winken hoch)
      adamDo((a) => {
        a.lookAt('chat', 1.1);
        a.setMood('happy', 1.4 + 1.6 * k, 0.45 + 0.55 * k);
        a.setMood('nod', undefined, 0.5 + 0.5 * k, 1.1);
      });
      adamSay(1.2 + k, 1.2);
      break;
    case 'cheer':
      // Ziel erreicht: er hüpft vor Freude auf dem Sitz, beide Hände bleiben am Lenkrad
      adamDo((a) => a.setMood('joy', 3, k));
      adamToCamera(2.2);
      adamSay(2, 0.9);
      break;
    case 'wiper':
      // der Wischer zuckt nur: hinschauen – im Schauer zucken die stehenden Wischer alle paar Sekunden, dann schaut er
      // nur ab und zu hin (sonst blickte er den ganzen Schauer lang nach oben und nie mehr in die Kamera)
      if (m.worldT < adamCtl.wiperT) break;
      adamCtl.wiperT = m.worldT + 6 + 4 * hash01(m.worldT);
      adamDo((a) => a.setMood('rain', 2.2, k));
      break;
    case 'megafon':
      // durchs Megafon spricht er selbst (k = Dauer)
      adamCtl.megafon = m.worldT + k;
      adamSay(k, 0.1);
      break;
    default:
      adamDo((a) => a.setMood(name, undefined, k));
  }
}

// Fußgänger auf dem Gehweg eines Orts: alle 0,25 s nachsehen, ob gleich einer vorbeizieht – dann winkt Mini Adam ihm
// zu (zum Gehweg hin geschaut), einmal je Durchfahrt, frühestens WAVE.cool Sekunden nach dem letzten Gruß und nur im
// Schritttempo (game/wave.js)
let walkerT = 0;
export function waveAtWalkers(dt, p) {
  walkerT -= dt;
  if (walkerT > 0) return;
  walkerT = 0.25;
  const xxl = m.xxl;
  const game = m.game;
  const sec = xxl.trip.section;
  if (!sec || sec.kind !== 'stadt') return;
  const town = xxl.town(sec);
  // (im Linksverkehr liegt der Gehweg vor seinem Fenster in der Simulation rechts: winkSeite, R49-L1)
  const who = town && town.plan ? walkerToWave(game.waves, game.t, p.speed, town.plan.items, p.s - sec.s0, sec, winkSeite(SPIEGEL.on)) : null;
  if (who) game.waveAt('gehsteig', { look: 'window', passage: sec });
}

/** Pro Bild: Sprechen, Zuhören und Müdigkeit (leerer Akku) zu den Animationswerten o dazurechnen. */
export function adamFrame(dt, o) {
  const c = adamCtl;
  // (Weltuhr wie die Figuren: In der Pause stehen Sprechen, Blick und Megafon mit ihr)
  const t = m.worldT;
  const state = m.state;
  const cur = m.speech.current;
  // wer gerade spricht (während des Megafons ist er es selbst)
  const voice = cur && t > c.megafon ? cur.voiceKey : null;
  if (voice !== c.voice) {
    if (t > c.camUntil) {
      if (voice === 'board') adamDo((a) => a.lookAt('nomi', 1.4));
      else if (voice) adamDo((a) => a.lookAt('chat', 1.6));
    }
    c.voice = voice;
  }
  // von selbst ab und zu ein paar Worte in die Kamera – nur in der Fahrt und wenn sonst niemand spricht
  if (state === 'drive' && !voice) {
    c.nextChat -= dt;
    if (c.nextChat <= 0) {
      c.chatK++;
      c.nextChat = 16 + 26 * hash01(c.chatK);
      const dur = 1.4 + 2.2 * hash01(c.chatK + 0.5);
      adamSay(dur);
      adamToCamera(dur + 0.3);
    }
  }
  const talking = t >= c.talkFrom && t < c.talkUntil && !voice;
  c.talk = clamp(c.talk + (talking ? dt / 0.15 : -dt / 0.25), 0, 1);
  o.talk = c.talk;
  // müde: fast leerer Akku, oder lange passiert nichts (dann langsam schwere Lider, bis das nächste Ereignis kommt)
  c.quiet = state === 'drive' && !voice ? c.quiet + dt : 0;
  c.doze = clamp(c.doze + (c.quiet > 50 ? dt / 12 : -dt / 0.6), 0, 1);
  const battery = state === 'drive' ? clamp((14 - m.game.player.battery) / 14, 0, 1) : 0;
  o.sleepy = Math.max(battery * 0.85, c.doze * 0.5);
  return o;
}

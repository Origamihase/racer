// Messwerkzeug: Wer unterbricht wen in der Sprachausgabe, und wie lange wartet wer? Hängt die echte Warteschlange
// (speech.js) in simulierte Streams (stream-sim, mit Live-Memes, Akku und Mini Adams Megafon) – mit einer Spieluhr statt
// Date.now/setTimeout – und zählt je Sprecherart: gesprochen, mitten im Satz abgebrochen (von wem), verfallen,
// abgewiesen, Wartezeit. Gebaut für die Prüfung vom 09.12.2026 (Besitzer: „Prüfe bitte, ob eine Sprachdurchsage eine
// andere Sprachdurchsage unterbricht …“); der Prüfstand sprache-test.mjs nutzt messen().
//   node tools/sprache-probe.mjs [Minuten je Stream, Standard 20]
import { fileURLToPath } from 'node:url';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Speech } from '../src/speech.js';

/** Die Art eines Satzes nach Stimme und Optionen (wie ihn das Spiel einreiht). */
export function art(voice, o) {
  if (o.episode) return 'BrunnenTV-Folge';
  if (o.ds) return 'Sprachdurchsage (gekauft)';
  if (voice === 'board') return o.stale === Infinity ? 'Navi-Durchsage' : o.priority && o.stale <= 5 ? 'OMI (Ausfahrt, Blitzer)' : o.priority ? 'OMI (wichtig)' : 'OMI (Geplauder)';
  if (/^sprachstudio/.test(voice)) return o.priority ? 'Sprachstudio (Durchsage/Radio)' : o.stale ? 'Sprachstudio (Tipp)' : 'Sprachstudio';
  if (voice === 'adam') return o.keep || (o.priority && o.stale <= 5) ? 'Megafon (Taste H)' : 'Mini Adam / Megafon-Wunsch';
  return 'sonst: ' + voice;
}

export const LAEUFE = [['mittel', 11], ['zuegig', 14], ['gemuetlich', 12], ['troedler', 13], ['mittel', 21], ['zuegig', 22]];

/**
 * Misst die Streams laeufe ([Fahrer, Saat]) zu je min Minuten. Ergebnis: { sum: Map(Art → { n, ok, cut, drop, rej,
 * wait[] }), cuts: Map('Art ← von wem' → Anzahl), saetze: [{ k, text, t0, started, wait, frist (davon zählt für stale),
 * stale, cutBy, cutByText (der Satz, der dabei eingereiht wurde), dropped }] }. Navi-Durchsagen tragen dazu die Nummer ihres Auftrags (auftrag) und, wenn sie
 * deshalb entfielen, die des neueren (ersetztDurch) – oder noch einmal ihre eigene: Dann sprang das Ziel in einem laufenden
 * Rennen weiter, und angesagt wird erst dessen Gewinner. Jeder ihrer Gongs merkt sich, ob sie da noch galt (galt).
 */
export function messen({ min = 20, laeufe = LAEUFE, vorbereiten } = {}) {
  // --- Spieluhr: Date.now und setTimeout laufen mit der Spielzeit ---------------------------------------------------
  const saved = { now: Date.now, perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let now = 1e12;
  let timers = [];
  let tid = 0;
  Date.now = () => now;
  // (und die monotone Uhr: Mit ihr misst die Sprachausgabe ihre Zeitspannen, speech.js)
  performance.now = Date.now;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: now + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((t) => t.id !== id));
  const advance = (ms) => {
    const end = now + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      const t = timers[0];
      if (!t || t.at > end) break;
      timers.shift();
      now = Math.max(now, t.at);
      t.fn();
    }
    now = end;
  };
  const sum = new Map();
  const cuts = new Map();
  const saetze = [];
  const row = (k) => sum.get(k) || (sum.set(k, { n: 0, ok: 0, cut: 0, drop: 0, rej: 0, wait: [] }), sum.get(k));
  // Der Auftrag, der gerade gilt (Game.auction.said), als Nummer: Auch zum selben Ziel gibt es mehrere – „Ein Cent mehr“ und
  // der Gewinner eines Rennens sagen es mit neuem Betrag noch einmal an. (Bis 22.12.2026 stand hier nur der Ort, und eine
  // Durchsage, die der Cent mehr ersetzt hatte, galt als verloren: RUETTEL=6, trödelnd/13, Würzburg für 210 und 210,01 €.)
  const nummern = new WeakMap();
  let nummer = 0;
  const auftrag = (game) => {
    const { said } = game.auction;
    if (said && !nummern.has(said)) nummern.set(said, ++nummer);
    return said ? nummern.get(said) : undefined;
  };
  try {
    for (const [drv, seed] of laeufe) {
      timers = [];
      const sim = makeStream({ driver: DRIVERS[drv], seed, endless: true, live: true, charge: true });
      const { game } = sim;
      // (die Untertitel des Simulators sind Zahlen; die echte UI gibt ein Objekt, dessen t onDrop auf 0 setzt)
      for (const m of ['nomi', 'naviDurchsage', 'studio', 'studioDurchsage', 'megafon', 'durchsage', 'adam']) {
        const f = game.ui[m];
        game.ui[m] = (...a) => (f(...a), { t: 1 });
      }
      const sp = new Speech();
      game.speech = sp;
      // wer gerade spricht oder abbricht (für „von wem“; werSatz: der Satz, der dabei eingereiht wird)
      let wer = null;
      let werSatz = null;
      const mit = (obj, m, name) => {
        const f = obj[m].bind(obj);
        obj[m] = (...a) => {
          const vor = wer;
          wer = name;
          try {
            return f(...a);
          } finally {
            wer = vor;
          }
        };
      };
      mit(game.studio, 'hush', 'OMI (Studio verstummt)');
      mit(game, 'updateDurchsagen', 'Ladestopp beginnt');
      mit(sp, 'episode', 'Beginn BrunnenTV');
      // (OMI nimmt ihre Ansage einer Ausfahrt zurück, die nicht mehr stimmt, wenn keine Richtigstellung mehr geht: Audit 9, N2)
      mit(game, 'exitUnsay', 'OMI nimmt die Ausfahrt zurück');
      // Wartete ein Satz schon vor einer Folge, weil er nicht mehr fertig geworden wäre, zählt seine Frist erst ab ihrem Ende
      // (speech.js episode, again): opts → Messung, für diesen Neubeginn. (Bis 27.12.2026 zählte die Probe vom Sagen an, und
      // OMIs „Regen erkannt“ vier Sekunden vor einer Folge galt als verspätet: RUETTEL=4, trödelnd/13)
      const messung = new WeakMap();
      const folge = sp.episode;
      sp.episode = (on) => {
        if (!on && sp.inEpisode) for (const q of sp.queue) if (q.again && messung.has(q.opts)) messung.get(q.opts).ab = game.t;
        return folge(on);
      };
      const say = sp.say.bind(sp);
      // Beginnt im Navi-Gong ein Ladestopp, merkt sich Game.say die Durchsage in heldSay. sayHeld
      // reiht sie nach der Szene mit neuem Gong wieder ein. Sie ist noch derselbe Auftrag: announceTarget
      // gibt jedem Gebot seinen eigenen Wortlaut (dieselbe Funktion bleibt, auch wenn Texte gleich sind).
      const gehalten = new Map();
      // Ein neues Gebot während der Szene wartet schon in heldSay, bevor es bei Speech
      // ankommt. Den Zeitpunkt nur für die tatsächlich dort hinterlegte Durchsage merken.
      const vorgemerkt = new WeakMap();
      const bestelle = game.say.bind(game);
      game.say = (text, mood, opts) => {
        const n = game.heldSay.length;
        const d = bestelle(text, mood, opts);
        if (opts?.navi && opts.wortlaut && game.heldSay[n]?.[3].wortlaut === opts.wortlaut) vorgemerkt.set(opts.wortlaut, game.t);
        return d;
      };
      // Wurde das Ziel in der Szene überboten, lässt Game.say die zurückgestellte Durchsage danach entfallen, bevor sie die
      // Sprachausgabe erreicht. Die des neuen Ziels wartete mit und kommt gleich dahinter – auch im Nachlauf.
      let folgt = false;
      let nachlauf = false;
      const lauf = `${drv}/${seed}`;
      const haengt = (s) => !s.ended && !s.cutBy && s.dropped === undefined && !s.rejected;
      sp.say = (text, voice = 'board', opts = {}) => {
        // im Nachlauf zählt auch die Fortsetzung eines Auftrags aus der Messzeit, und eine neuere Navi-Durchsage, solange
        // noch eine wartet: Sie ersetzt die wartende
        const alt = gehalten.get(opts.wortlaut);
        const k = art(voice, opts);
        if (nachlauf && !alt && !(k === 'Navi-Durchsage' && (folgt || saetze.some((s) => s.lauf === lauf && s.k === k && haengt(s))))) return say(text, voice, opts);
        if (k === 'Navi-Durchsage') folgt = false;
        const r = row(k);
        const rec = alt || { lauf, k, text, t0: game.t, started: null, stale: sp.staleOf({ opts }), starts: [] };
        if (alt) gehalten.delete(opts.wortlaut);
        else {
          r.n++;
          saetze.push(rec);
        }
        const o = { ...opts };
        messung.set(o, rec);
        // Wurde das Ziel vor OMIs Gong überboten? Nur den tatsächlichen Aufruf von wortlaut beobachten.
        if (k === 'Navi-Durchsage' && opts.wortlaut) {
          if (!alt) {
            rec.auftrag = auftrag(game);
            rec.vorgemerkt = vorgemerkt.get(opts.wortlaut);
          }
          o.wortlaut = () => {
            const satz = opts.wortlaut();
            if (satz === null) {
              rec.ersetztDurch = auftrag(game);
              // (im Rennen überboten: Die Durchsage zum Gewinner steht noch aus, auch im Nachlauf)
              if (rec.ersetztDurch === rec.auftrag) folgt = true;
            }
            return satz;
          };
        }
        // OMIs Gong (opts.gong, Game.say): wann er klang und wer da gerade sprach (frei: niemand außer ihr)
        if (opts.gong) {
          const g = opts.gong;
          rec.gongSec = g.sec;
          rec.gongs ||= [];
          const galt = () => (k === 'Navi-Durchsage' && opts.wortlaut ? { galt: opts.wortlaut() !== null } : {});
          o.gong = { ...g, ton: () => (rec.gongs.push({ t: game.t, frei: !sp.current || sp.current.opts === o, ...galt() }), g.ton?.()) };
          if (k === 'Navi-Durchsage' && opts.wortlaut && g.weiter) {
            o.gong.weiter = () => {
              const weiter = g.weiter();
              const h = game.heldSay.find((x) => x[3].wortlaut === opts.wortlaut);
              if (weiter === false && (game.tv || game.charging || game.automat) && h) {
                rec.gongs.at(-1).gehalten = game.t;
                gehalten.set(opts.wortlaut, rec);
                const { onDrop } = h[3];
                h[3].onDrop = () => {
                  if (gehalten.delete(opts.wortlaut)) {
                    (rec.drops ||= []).push(game.t);
                    r.drop++;
                    rec.dropped = game.t - rec.t0;
                    rec.ersetztDurch = auftrag(game);
                    folgt = true;
                  }
                  onDrop?.();
                };
              }
              return weiter;
            };
          }
        }
        o.onStart = (d, satz) => {
          rec.starts.push(game.t);
          if (rec.started === null) {
            rec.started = game.t;
            rec.wait = game.t - rec.t0;
            rec.frist = game.t - (rec.ab ?? rec.t0);
          }
          opts.onStart?.(d, satz);
        };
        o.onDrop = () => {
          (rec.drops ||= []).push(game.t);
          if (rec.started !== null && !rec.ended) {
            r.cut++;
            const by = wer || '?';
            rec.cutBy = by;
            rec.cutByText = werSatz;
            rec.cutAfter = game.t - rec.started;
            const key = `${k} ← ${by}`;
            cuts.set(key, (cuts.get(key) || 0) + 1);
          } else if (rec.started === null) {
            r.drop++;
            rec.dropped = game.t - rec.t0;
          }
          opts.onDrop?.();
        };
        o.onEnd = () => {
          if (rec.started !== null && !rec.cutBy && !rec.ended) {
            rec.ended = true;
            r.ok++;
            r.wait.push(rec.wait);
          }
          opts.onEnd?.();
        };
        const vor = [wer, werSatz];
        wer = k;
        werSatz = text;
        const d = say(text, voice, o);
        [wer, werSatz] = vor;
        if (!d) {
          r.rej++;
          rec.rejected = true;
        }
        return d;
      };
      vorbereiten?.(game);
      for (let t = 0; t < min * 60 * 30; t++) {
        if (!sim.step(sim.DT)) break;
        advance(1000 * sim.DT);
        // Mini Adam drückt ab und zu selbst das Megafon (Taste H)
        if (t % (30 * 47) === 0 && !game.tv && !game.charging) game.useMegafon();
      }
      // Nachlauf: Der Stream endet nicht mit der Messzeit. Was kurz vor Schluss eingereiht wurde (etwa eine
      // Navi-Durchsage in den letzten Sekunden hinter einem Megafon-Ruf), bekommt die Zeit, die es im Spiel auch hätte –
      // sonst zählte das Abschneiden der Messung als „nicht ganz gesprochen“ (Rüttel-Probe 09./10.12.2026).
      nachlauf = true;
      const erste = saetze.findIndex((s) => s.lauf === lauf);
      const offen = () => folgt || (erste >= 0 && saetze.slice(erste).some(haengt));
      for (let t = 0; t < 3 * 60 * 30 && offen(); t++) {
        if (!sim.step(sim.DT)) break;
        advance(1000 * sim.DT);
      }
      sp.stopAll();
    }
  } finally {
    Date.now = saved.now;
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  return { sum, cuts, saetze };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const MIN = Number(process.argv[2]) || 20;
  const { sum, cuts, saetze } = messen({ min: MIN });
  const pct = (a, n) => (n ? ((100 * a) / n).toFixed(0) + ' %' : '–');
  const q = (xs, p) => (xs.length ? xs.slice().sort((a, b) => a - b)[Math.floor(p * (xs.length - 1))].toFixed(1) : '–');
  console.log(`${LAEUFE.length} Streams zu ${MIN} min (echte Warteschlange speech.js, Dauer geschätzt):\n`);
  console.log('Art'.padEnd(34) + 'Sätze  ganz   abgebr. verfallen abgewiesen  Wartezeit Median/90%/max');
  for (const [k, r] of [...sum].sort()) console.log(k.padEnd(34) + String(r.n).padStart(5) + pct(r.ok, r.n).padStart(7) + String(r.cut).padStart(8) + String(r.drop).padStart(10) + String(r.rej).padStart(11) + `     ${q(r.wait, 0.5)} / ${q(r.wait, 0.9)} / ${q(r.wait, 1)} s`);
  console.log('\nMitten im Satz abgebrochen (wer ← von wem):');
  for (const [k, n] of [...cuts].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}`);
  console.log('\nBeispiele (abgebrochen):');
  for (const s of saetze.filter((x) => x.cutBy).slice(0, 25)) console.log(`  ${s.lauf} ${s.t0.toFixed(0)} s: „${s.text.slice(0, 60)}“ (${s.k}) nach ${s.cutAfter.toFixed(1)} s von ${s.cutBy}`);
  console.log('\nVerfallen, ohne zu sprechen:');
  for (const s of saetze.filter((x) => x.dropped !== undefined).slice(0, 25)) console.log(`  ${s.lauf} ${s.t0.toFixed(0)} s: „${s.text.slice(0, 60)}“ (${s.k}) nach ${s.dropped.toFixed(1)} s Warten`);
}

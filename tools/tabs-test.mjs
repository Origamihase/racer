// Prüft ohne Browser, wer den offenen Stream einer Seite bucht (src/main/tabs.js, src/save.js settlePending/settled):
// Neuladen (F5), Tab zu und wieder auf, Absturz, Handy verwirft den Tab, zwei und drei Tabs, verborgen und vom Browser
// eingefroren, bfcache (Sperren gehalten oder freigegeben), zurückgestellte Systemuhr, alte Spielstände – mit Web Locks
// und ohne (Safari vor 15.4). Jede Seite ist ein echtes Tabs-Objekt über einem geteilten Ersatz für localStorage (mit
// storage-Ereignissen an die anderen Seiten) und einem Ersatz für navigator.locks (Sperren gehen beim Tod der Seite frei,
// Anfragen warten in einer Schlange); Ereignisse, Sperren und Zeitgeber kommen als Aufgaben je Seite, deren Reihenfolge
// der Prüfstand wählt.
// (Audit 9, Befunde ZS1/ZT1, ZS6/ZT3, ZT8, 16.12.2026: Nach F5 buchte die neue Seite den Stream nie, ein Tab, der länger
// als 45 s pausiert im Hintergrund lag, wurde doppelt gebucht, eine zurückgestellte Uhr hielt ihn für laufend.)
//
// 1. Fälle der Befunde mit festem Ablauf und erwarteten Zahlen.
// 2. Zufallsabläufe (je Art der Sperren einige hundert): Seiten öffnen, Streams starten, fahren, Zwischenstände,
//    beenden, verbergen, einfrieren, abstürzen, schließen, neu laden, bfcache hinein und heraus, Uhr vor und zurück, dazu
//    die Aufgaben der Seiten in zufälliger Reihenfolge. Am Ende gehen alle Seiten zu, eine neue öffnet sich – dann steht
//    jeder Stream genau einmal im Guthaben, in Strecke und Statistik: mit seinen Zahlen vom Ende, oder, endete seine
//    Seite vorher, mit denen seines letzten Zwischenstands.
// node tools/tabs-test.mjs
import { mulberry32 } from '../src/util.js';
import { Tabs, TAB_LOCK } from '../src/main/tabs.js';
import { loadSave, storeSave, SAVE_KEY, PENDING_LIVE_MS, DEFAULT_SAVE } from '../src/save.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const tick = () => new Promise((r) => setImmediate(r));
// Fehler in den Rückrufen der Sperren meldet tabs.js mit reportError (in der Konsole): Hier zählen sie als Fehler der Welt
let welt = null;
const konsole = console.error;
console.error = (...a) => {
  if (welt && a[0] === '[Spielstand]') welt.errors.push(a[1] instanceof Error ? a[1] : new Error(String(a[1])));
  else konsole(...a);
};

// navigator.locks, das jede Anfrage verweigert (wie für eine Seite, deren Herkunft keine Sperren bekommt)
const VERWEIGERT = { request: () => Promise.reject(Object.assign(new Error('Sperren verweigert'), { name: 'SecurityError' })) };

// --- die Welt: geteilter Speicher, Sperren, Seiten -----------------------------------------------------------------------
class Welt {
  /**
   * locks: 'halten' (der bfcache hält die Sperren einer Seite), 'frei' (er gibt sie frei), 'verweigert' (navigator.locks
   * gibt es, aber jede Anfrage scheitert) oder null (keine Web Locks).
   */
  constructor(locks) {
    this.locks = locks;
    // (wirken die Sperren?)
    this.sperren = locks === 'halten' || locks === 'frei';
    this.box = new Map();
    this.pages = new Set();
    this.current = null;
    this.clock = 1_797_000_000_000;
    this.held = new Map(); // Name der Sperre → Seite
    this.queue = new Map(); // Name der Sperre → wartende Anfragen
    this.streams = [];
    this.errors = [];
    const w = this;
    welt = this;
    globalThis.localStorage = {
      getItem: (k) => (w.box.has(k) ? w.box.get(k) : null),
      setItem: (k, v) => {
        w.box.set(k, String(v));
        w.notify(k, String(v));
      },
      removeItem: (k) => {
        w.box.delete(k);
        w.notify(k, null);
      },
    };
  }

  // storage-Ereignis an alle anderen lebenden Seiten (eine Seite im bfcache bekommt keins: Sie ist nicht aktiv)
  notify(key, newValue) {
    for (const p of this.pages) if (p !== this.current && !p.cached) p.tasks.push({ kind: 'storage', run: () => p.onStorage({ key, newValue }) });
  }

  /** Code der Seite p laufen lassen, samt allem, was daraus sofort folgt (Mikroaufgaben: await, Sperren frei). */
  async run(p, fn) {
    if (p.dead) return;
    this.current = p;
    try {
      fn();
    } catch (e) {
      this.errors.push(e);
    }
    await tick();
    this.current = null;
  }

  // --- navigator.locks: request(name, [opts], cb), exklusiv, in der Reihenfolge der Anfragen ---
  locksFor(p) {
    const w = this;
    return {
      request(name, a, b) {
        const cb = typeof a === 'function' ? a : b;
        const opts = typeof a === 'function' ? {} : a || {};
        return new Promise((resolve, reject) => {
          const req = { p, name, cb, resolve, reject };
          const q = w.queue.get(name) || [];
          if (!w.held.has(name) && !q.length) w.grant(req);
          else if (opts.ifAvailable) p.tasks.push({ kind: 'lock', run: () => w.call(req, null, false) });
          else w.queue.set(name, [...q, req]);
        });
      },
    };
  }
  grant(req) {
    this.held.set(req.name, req.p);
    req.p.held.add(req.name);
    req.p.tasks.push({ kind: 'lock', run: () => this.call(req, { name: req.name, mode: 'exclusive' }, true) });
  }
  call(req, lock, holds) {
    let r;
    try {
      r = req.cb(lock);
    } catch (e) {
      r = Promise.reject(e);
    }
    Promise.resolve(r).then(
      (v) => {
        if (holds) this.release(req.name, req.p);
        req.resolve(v);
      },
      (e) => {
        if (holds) this.release(req.name, req.p);
        req.reject(e);
      },
    );
  }
  release(name, p) {
    if (this.held.get(name) !== p) return;
    this.held.delete(name);
    p.held.delete(name);
    const q = this.queue.get(name) || [];
    const next = q.shift();
    if (next) this.grant(next);
  }
  /** Die Seite gibt alle Sperren frei und zieht ihre Anfragen zurück (sie endet, oder der bfcache gibt sie frei). */
  drop(p) {
    for (const [name, q] of this.queue) this.queue.set(name, q.filter((r) => r.p !== p));
    for (const name of [...p.held]) this.release(name, p);
  }

  // --- Seiten ---
  async open(name) {
    const p = new Seite(this, name);
    this.pages.add(p);
    await this.run(p, () => p.boot());
    return p;
  }
  kill(p) {
    if (p.dead) return;
    p.dead = true;
    this.pages.delete(p);
    p.tasks.length = 0;
    this.drop(p);
  }
  /** Tab schließen: pagehide (nicht in den bfcache), dann ist die Seite fort. */
  async close(p) {
    await this.run(p, () => p.pagehide(false));
    this.kill(p);
  }
  /** F5: die alte Seite schließt, die neue (neue Kennung) lädt. */
  async reload(p, name) {
    await this.close(p);
    return this.open(name);
  }
  async cacheIn(p) {
    await this.run(p, () => p.pagehide(true));
    p.cached = true;
    if (this.locks === 'frei') this.drop(p);
  }
  async cacheOut(p) {
    p.cached = false;
    await this.run(p, () => p.tabs.restore());
  }
  /** Vor einer Handlung des Spielers: die storage-Ereignisse der Seite sind angekommen (andere Aufgaben warten). */
  async fresh(p) {
    for (;;) {
      const i = p.tasks.findIndex((t) => t.kind === 'storage');
      if (i < 0 || p.frozen || p.cached || p.dead) return;
      const [t] = p.tasks.splice(i, 1);
      await this.run(p, t.run);
    }
  }
  async act(p, fn) {
    // (lag: Die Ereignisse anderer Tabs kommen erst später an – der Tab handelt mit einem alten Stand im Speicher)
    if (!this.lag) await this.fresh(p);
    await this.run(p, fn);
  }
  /** Eine anstehende Aufgabe einer Seite, die laufen kann (rnd wählt, sonst die erste). */
  async step(rnd = null) {
    const ready = [...this.pages].filter((p) => !p.frozen && !p.cached && p.tasks.length);
    if (!ready.length) return false;
    const p = rnd ? ready[Math.floor(rnd() * ready.length)] : ready[0];
    const t = p.tasks.shift();
    await this.run(p, t.run);
    return true;
  }
  async idle(rnd = null) {
    for (let i = 0; i < 5000; i++) if (!(await this.step(rnd))) return;
    this.errors.push(new Error('Aufgaben hören nicht auf'));
  }

  /** Was gebucht sein muss: jeder Stream einmal, mit den Zahlen vom Ende oder seines letzten Zwischenstands. */
  expected() {
    const e = { money: 0, distance: 0, runs: 0, naviReached: 0, crashes: 0 };
    for (const r of this.streams) {
      const v = r.final || r.written;
      if (!v) continue;
      e.money += v.money;
      e.distance += v.distance;
      e.naviReached += v.naviReached;
      e.crashes += v.crashes;
      e.runs++;
    }
    return e;
  }
}

class Seite {
  constructor(w, name) {
    this.w = w;
    this.name = name;
    this.tasks = [];
    this.held = new Set();
    this.frozen = false;
    this.cached = false;
    this.dead = false;
    this.game = null;
    this.booked = 0;
  }
  boot() {
    const w = this.w;
    this.save = loadSave();
    this.tabs = new Tabs(this.save, {
      id: this.name,
      locks: w.locks === 'verweigert' ? VERWEIGERT : w.locks ? w.locksFor(this) : null,
      now: () => w.clock,
      wait: () => new Promise((r) => this.tasks.push({ kind: 'timer', run: r })),
      hooks: {
        open: () => !!(this.game && this.game.open),
        // (wann immer Tabs einen Zwischenstand schreibt – auch von selbst, nach einer Buchung –, ist er gespeichert)
        interim: () => (this.game.rec.written = this.values()),
        settings: () => this.save.settings,
        endHere: () => this.end(),
        booked: () => this.booked++,
      },
    });
    // wie main.js beim Laden: buchen, was liegen blieb, und den Spielstand schreiben
    if (this.tabs.recover()) storeSave(this.save);
    storeSave(this.save);
  }
  values() {
    const g = this.game;
    return { money: g.money, distance: g.distance, peakViewers: g.peak, naviReached: g.navi, crashes: g.crashes };
  }
  // main.js startRun: einen offenen Stream abrechnen (Neustart), dann den neuen beginnen
  start() {
    if (this.game && this.game.open) this.end();
    this.tabs.begin();
    this.save.streamNote = null;
    storeSave(this.save);
    const rec = { page: this.name, since: this.tabs.since, final: null, written: null };
    this.w.streams.push(rec);
    this.game = { open: true, money: 0, distance: 0, peak: 0, navi: 0, crashes: 0, rec };
  }
  drive(money, distance, rnd = Math.random) {
    const g = this.game;
    if (!g || !g.open) return;
    g.money += money;
    g.distance += distance;
    g.peak = Math.max(g.peak, Math.round(rnd() * 900));
    if (rnd() < 0.15) g.navi++;
    if (rnd() < 0.15) g.crashes++;
  }
  // main.js storeInterim (alle 15 s, beim Verbergen; gone beim Verlassen der Seite)
  interim(gone = false) {
    this.tabs.interim(gone);
  }
  // wie Chromium beim Verlassen einer sichtbaren Seite (auch in den bfcache): erst pagehide, dann visibilitychange
  // (hidden) – main.js schreibt bei beiden den Zwischenstand, gone nur bei pagehide; ein nachgestelltes pagehide der
  // Prüfstände (persisted fehlt) schreibt nur den Zwischenstand
  pagehide(persisted) {
    this.interim(persisted === false);
    if (persisted !== undefined) this.interim();
  }
  // main.js bookRun: Ende des Streams (auch „im anderen Tab weiter“)
  end() {
    const g = this.game;
    if (!g || !g.open) return;
    g.open = false;
    g.rec.final = this.values();
    this.tabs.settle(g.rec.final);
    storeSave(this.save);
  }
  onStorage(e) {
    if (e.key !== SAVE_KEY || !e.newValue) return;
    this.tabs.sync();
  }
}

const stored = () => loadSave();
const near = (a, b) => Math.abs(a - b) < 1e-6;

/** Alles gebucht, genau einmal? (lies: der Spielstand im Speicher gegen die Streams der Welt) */
function balanced(w, was) {
  const s = stored();
  const e = w.expected();
  ok(near(s.wallet, e.money), `${was}: Guthaben ${s.wallet} statt ${e.money}`);
  ok(s.stats.runs === e.runs, `${was}: ${s.stats.runs} Streams gezählt statt ${e.runs}`);
  ok(near(s.stats.reiseKm * 1000, e.distance), `${was}: ${(s.stats.reiseKm * 1000).toFixed(1)} Reisemeter statt ${e.distance}`);
  ok(s.stats.naviReached === e.naviReached && s.stats.crashes === e.crashes, `${was}: Ziele/Rempler ${s.stats.naviReached}/${s.stats.crashes} statt ${e.naviReached}/${e.crashes}`);
  ok(!w.errors.length, `${was}: Fehler ${w.errors.map((x) => x.message).join(' | ')}`);
}

/**
 * Zum Schluss gehen alle Seiten zu (eingefrorene und im bfcache verworfen, sonst mit pagehide oder abgestürzt), eine
 * neue öffnet sich und bucht, was liegen blieb (ohne Web Locks erst, wenn die Zeitregel es erlaubt) – dann muss jeder
 * Stream genau einmal gebucht sein, und kein Zwischenstand steht mehr da.
 */
async function finish(w, was, rnd = () => 0.9) {
  for (const p of [...w.pages]) {
    if (p.frozen || p.cached || rnd() < 0.4) w.kill(p);
    else await w.close(p);
  }
  // (ohne Web Locks: später als die Zeitregel, auch nach einer zurückgestellten Uhr)
  const p = stored().pending;
  if (!w.sperren) w.clock = Math.max(w.clock, p && p.at ? p.at : 0) + PENDING_LIVE_MS + 1000;
  await w.open('zuletzt');
  await w.idle(rnd);
  balanced(w, was);
  ok(!stored().pending, `${was}: Am Ende steht noch ein Zwischenstand da: ${JSON.stringify(stored().pending)}`);
}

const MODES = ['halten', 'frei', 'verweigert', null];
const label = (m) => (m === 'verweigert' ? 'Web Locks verweigert' : m ? `Web Locks, bfcache ${m === 'halten' ? 'hält' : 'gibt frei'}` : 'ohne Web Locks');
// (wirken die Sperren in dieser Art? Verweigert der Browser sie, gilt dasselbe wie ohne)
const wirken = (m) => m === 'halten' || m === 'frei';

// --- 1. die Fälle der Befunde -----------------------------------------------------------------------------------------
for (const mode of MODES) {
  const L = label(mode);
  // ZS1/ZT1: F5 mitten im Stream – die neue Seite bucht ihn, der Titel sagt es, der nächste Stream überschreibt nichts
  {
    const w = new Welt(mode);
    let a = await w.open('a1');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(340, 300));
    await w.act(a, () => a.interim());
    await w.act(a, () => a.drive(35, 37));
    a = await w.reload(a, 'a2');
    await w.idle();
    const s = stored();
    ok(s.wallet === 375 && s.stats.runs === 1 && !s.pending && s.streamNote && s.streamNote.money === 375, `${L}: F5 mitten im Stream nicht gebucht: Guthaben ${s.wallet}, Streams ${s.stats.runs}, offen ${JSON.stringify(s.pending)}, Hinweis ${JSON.stringify(s.streamNote)}`);
    ok(a.save.wallet === 375 && a.save.streamNote && (wirken(mode) ? a.booked === 1 : true), `${L}: Die neu geladene Seite zeigt das gebuchte Guthaben nicht (${a.save.wallet}, neu gezeichnet ${a.booked})`);
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(10, 50));
    await w.act(a, () => a.interim());
    await w.act(a, () => a.end());
    await finish(w, `${L}, F5 und nächster Stream`);
  }
  // ZS1: Tab zu und binnen 45 s wieder geöffnet (neue Kennung)
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(120, 400));
    await w.act(a, () => a.interim());
    await w.close(a);
    w.clock += 5000;
    const b = await w.open('b');
    await w.idle();
    ok(stored().wallet === 120 && stored().stats.runs === 1 && b.save.streamNote, `${L}: Tab zu und gleich wieder auf: nicht gebucht (${stored().wallet})`);
    await finish(w, `${L}, Tab zu und wieder auf`);
  }
  // Absturz (kein pagehide), gleich wieder geöffnet: mit Web Locks sofort gebucht; ohne gilt er 45 s als laufend – dann
  // bucht ihn der erste Zwischenstand des nächsten Streams, statt ihn zu überschreiben
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(-80, 200));
    await w.act(a, () => a.interim());
    await w.act(a, () => a.drive(30, 30));
    w.kill(a);
    w.clock += 2000;
    const b = await w.open('b');
    await w.idle();
    if (wirken(mode)) ok(stored().wallet === -80 && stored().stats.runs === 1, `${L}: Absturz, gleich wieder geöffnet: nicht gebucht (${stored().wallet})`);
    await w.act(b, () => b.start());
    await w.act(b, () => b.drive(15, 20));
    await w.act(b, () => b.interim());
    ok(stored().wallet === -80 && stored().stats.runs === 1, `${L}: Der Zwischenstand eines abgestürzten Tabs wird überschrieben statt gebucht (${stored().wallet}, ${stored().stats.runs} Streams)`);
    await w.act(b, () => b.end());
    await finish(w, `${L}, Absturz`);
  }
  // ZS6/ZT3: Tab A liegt pausiert über 45 s im Hintergrund, der Spieler öffnet das Spiel noch einmal – und fährt dort los,
  // oder kehrt zu A zurück und fährt dort weiter: Der Stream von A zählt einmal
  for (const weg of ['neu', 'weiter']) {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(340, 342));
    await w.act(a, () => a.interim()); // visibilitychange: verborgen, Zwischenstand
    w.clock += 47_000;
    const b = await w.open('b');
    await w.idle();
    if (wirken(mode)) ok(stored().wallet === 0 && stored().stats.runs === 0 && !b.save.streamNote && b.save.pending && b.save.pending.tab === 'a', `${L}: Der zweite Tab bucht den Stream eines Tabs, der im Hintergrund noch läuft (${stored().wallet})`);
    if (weg === 'neu') {
      await w.act(b, () => b.start());
      await w.act(b, () => b.drive(5, 7));
      await w.act(b, () => b.interim());
      await w.idle();
      ok(!a.game.open && a.game.rec.final, `${L}: Tab A endet nicht, als B einen Stream startet`);
      ok(stored().wallet === 340 && stored().stats.runs === 1, `${L}: Stream von A nach dem Start in B nicht genau einmal gebucht (${stored().wallet}, ${stored().stats.runs} Streams)`);
    } else {
      await w.act(a, () => a.drive(400, 139));
      await w.act(a, () => a.end());
      await w.idle();
      ok(stored().wallet === 740 && stored().stats.runs === 1 && near(stored().stats.reiseKm, 0.481), `${L}: Stream von A doppelt oder halb gebucht (${stored().wallet}, ${stored().stats.runs} Streams, ${stored().stats.reiseKm} km)`);
    }
    await finish(w, `${L}, Tab im Hintergrund (${weg})`);
  }
  // zwei Tabs: A schließt mitten im Stream, B steht im Titel – B bucht ihn (und sagt es), einmal
  {
    const w = new Welt(mode);
    const b = await w.open('b');
    const c = await w.open('c');
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(222, 900));
    await w.act(a, () => a.interim());
    await w.act(a, () => a.drive(11, 10));
    await w.close(a);
    await w.idle(mulberry32(7));
    const s = stored();
    ok(s.wallet === 233 && s.stats.runs === 1 && !s.pending, `${L}: A schließt, B und C im Titel: ${s.wallet} € gebucht, ${s.stats.runs} Streams, offen ${JSON.stringify(s.pending)}`);
    ok(b.save.wallet === 233 && c.save.wallet === 233 && b.booked + c.booked === 1, `${L}: Die Titel zeigen ${b.save.wallet}/${c.save.wallet} €, gebucht von ${b.booked + c.booked} Tabs`);
    // … und der nächste Stream in B überschreibt nichts
    await w.act(b, () => b.start());
    await w.act(b, () => b.drive(1, 1));
    await w.act(b, () => b.interim());
    await w.act(b, () => b.end());
    await w.idle();
    await finish(w, `${L}, A schließt, B und C im Titel`);
  }
  // Der letzte Zwischenstand von A (pagehide, in ihrem Prozess geschrieben) kommt erst an, nachdem B ihre Sperre bekam
  // und den vorigen gebucht hat – er trägt As Stand des Spielstands, ohne diese Buchung: B bucht ihn gleich, und der
  // Stream steht genau einmal da (TAB_WAIT reichte nicht)
  if (wirken(mode)) {
    const w = new Welt(mode);
    const a = await w.open('a');
    const b = await w.open('b');
    await w.idle();
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(100, 300));
    await w.act(a, () => a.interim());
    await w.idle();
    await w.act(a, () => a.drive(30, 60));
    const spaet = JSON.stringify({ ...a.save, pending: { ...a.values(), tab: 'a', at: w.clock, since: a.tabs.since, gone: true }, wid: 'a-zuletzt' });
    a.game.rec.written = a.values();
    w.kill(a);
    await w.idle();
    ok(stored().wallet === 100 && !stored().pending, `${L}: verspätet: B bucht den Zwischenstand von A nicht (${stored().wallet})`);
    localStorage.setItem(SAVE_KEY, spaet);
    await w.idle();
    const s = stored();
    ok(s.wallet === 130 && s.stats.runs === 1 && !s.pending && b.save.wallet === 130, `${L}: verspätet: ${s.wallet} € statt 130, ${s.stats.runs} Streams, offen ${JSON.stringify(s.pending)}`);
    await finish(w, `${L}, letzter Zwischenstand verspätet`);
  }
  // A eingefroren im Hintergrund (Handy), B startet einen Stream, dann verwirft der Browser A: Der Zwischenstand von A
  // ist nicht verloren (B hat ihn vor dem Überschreiben gebucht)
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(90, 300));
    await w.act(a, () => a.interim());
    a.frozen = true;
    const b = await w.open('b');
    await w.idle();
    await w.act(b, () => b.start());
    await w.act(b, () => b.drive(20, 40));
    await w.act(b, () => b.interim());
    w.kill(a);
    await w.idle();
    await w.act(b, () => b.end());
    await w.idle();
    ok(stored().wallet === 110 && stored().stats.runs === 2, `${L}: eingefroren, verworfen: ${stored().wallet} € statt 110, ${stored().stats.runs} Streams`);
    await finish(w, `${L}, eingefroren und verworfen`);
  }
  // … oder A taut wieder auf: Es endet („weiter im anderen Tab“) und bucht nur den Rest
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(90, 300));
    await w.act(a, () => a.interim());
    a.frozen = true;
    const b = await w.open('b');
    await w.act(b, () => b.start());
    await w.act(b, () => b.drive(20, 40));
    await w.act(b, () => b.interim());
    a.frozen = false;
    await w.idle();
    ok(!a.game.open, `${L}: A taut auf und läuft weiter, obwohl B einen neueren Stream hat`);
    await w.act(b, () => b.end());
    await finish(w, `${L}, eingefroren und aufgetaut`);
  }
  // bfcache: A geht mitten im Stream in den bfcache; B öffnet (und bucht, wenn der Browser die Sperre freigab); A kommt
  // zurück und fährt weiter, oder B startet und A kommt danach zurück – immer einmal gebucht
  for (const weg of ['zurueck', 'b-startet', 'weg']) {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(70, 100));
    await w.act(a, () => a.interim());
    await w.act(a, () => a.drive(5, 5));
    await w.cacheIn(a);
    const b = await w.open('b');
    await w.idle();
    if (weg === 'b-startet') {
      await w.act(b, () => b.start());
      await w.act(b, () => b.drive(3, 3));
      await w.act(b, () => b.interim());
      await w.idle();
    }
    if (weg === 'weg') w.kill(a);
    else {
      await w.cacheOut(a);
      await w.idle();
      await w.act(a, () => a.drive(25, 25));
      await w.act(a, () => a.interim());
      await w.act(a, () => a.end());
      await w.idle();
    }
    if (b.game && b.game.open) await w.act(b, () => b.end());
    await w.idle();
    // (mit Web Locks ist alles gebucht, sobald die Seiten zur Ruhe kommen; ohne bucht den verworfenen Stream erst der
    // nächste Start nach der Zeitregel: finish)
    if (wirken(mode) || weg !== 'weg') {
      const s = stored();
      const e = w.expected();
      ok(near(s.wallet, e.money) && s.stats.runs === e.runs, `${L}: bfcache (${weg}): ${s.wallet} € und ${s.stats.runs} Streams statt ${e.money} € und ${e.runs}`);
    }
    await finish(w, `${L}, bfcache (${weg})`);
  }
  // ZT8: Systemuhr nach dem Absturz zurückgestellt – der Zwischenstand „aus der Zukunft“ wird trotzdem gebucht
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(64, 64));
    await w.act(a, () => a.interim());
    w.kill(a);
    w.clock -= 3_600_000;
    await w.open('b');
    await w.idle();
    ok(stored().wallet === 64 && stored().stats.runs === 1, `${L}: Uhr zurückgestellt: Zwischenstand gilt weiter als laufend (${stored().wallet} €)`);
    await finish(w, `${L}, Uhr zurückgestellt`);
  }
  // ZT8: Uhr zwischen zwei Starts zurückgestellt – trotzdem endet der ältere Stream, nicht der neue
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    const b = await w.open('b');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(10, 10));
    await w.act(a, () => a.interim());
    w.clock -= 3_600_000;
    await w.act(b, () => b.start());
    await w.act(b, () => b.drive(1, 1));
    await w.act(b, () => b.interim());
    await w.idle();
    ok(!a.game.open && b.game.open, `${L}: Uhr zurückgestellt: Es endet der neue Stream statt des älteren (A offen ${a.game.open}, B offen ${b.game.open})`);
    await w.act(b, () => b.end());
    await finish(w, `${L}, Uhr zwischen zwei Starts zurückgestellt`);
  }
  // wie browser-smoke „Zwei Tabs“: B bucht den laufenden Stream von A nicht; startet B, endet A und ist einmal gebucht
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(50, 80));
    await w.act(a, () => a.pagehide(undefined)); // nachgestelltes pagehide ohne persisted: nur der Zwischenstand
    const b = await w.open('b');
    await w.idle();
    ok(stored().wallet === 0 && !b.save.streamNote && b.save.pending && b.save.pending.tab === 'a', `${L}: Der zweite Tab bucht den laufenden Stream des ersten (${stored().wallet})`);
    await w.act(a, () => a.drive(6, 6));
    await w.act(b, () => b.start());
    await w.act(b, () => b.drive(2, 2));
    await w.act(b, () => b.interim());
    await w.idle();
    ok(!a.game.open && stored().wallet === 56 && stored().stats.runs === 1 && stored().pending && stored().pending.tab === 'b', `${L}: Zwei Tabs: A ${a.game.open ? 'läuft weiter' : 'endet'}, ${stored().wallet} € gebucht, ${stored().stats.runs} Streams, offen ${JSON.stringify(stored().pending)}`);
    await w.act(b, () => b.end());
    await finish(w, `${L}, zwei Tabs wie browser-smoke`);
  }
  // alte Spielstände: ein Zwischenstand ohne Kennung (vor Audit 3) oder ohne Beginn wird gebucht, einmal
  for (const alt of [{ money: 12, distance: 300 }, { money: 13, distance: 300, tab: 'altertab', at: 1_797_000_000_000 - 3_600_000 }]) {
    const w = new Welt(mode);
    w.box.set(SAVE_KEY, JSON.stringify({ ...DEFAULT_SAVE, wallet: 100, pending: { peakViewers: 5, naviReached: 1, crashes: 0, ...alt } }));
    const b = await w.open('b');
    await w.idle();
    ok(stored().wallet === 100 + alt.money && stored().stats.runs === 1 && !stored().pending && b.save.streamNote, `${L}: alter Zwischenstand ${JSON.stringify(alt)} nicht gebucht (${stored().wallet})`);
  }
}

// --- 2. Zufallsabläufe ------------------------------------------------------------------------------------------------
const RUNS = Number(process.env.TABS_LAEUFE) || 300;
let actions = 0;
for (const mode of MODES) {
  for (let seed = 1; seed <= RUNS; seed++) {
    // (zum Nachstellen eines Ablaufs: TABS_NUR=ohne:44 oder halten:30 oder frei:29)
    if (process.env.TABS_NUR && process.env.TABS_NUR !== `${mode || 'ohne'}:${seed}`) continue;
    const rnd = mulberry32(seed * 7919 + (mode === 'halten' ? 1 : mode === 'frei' ? 2 : mode === 'verweigert' ? 4 : 3));
    const w = new Welt(mode);
    // jeder zweite Ablauf: storage-Ereignisse kommen nur in den Aufgaben an, auch nach Handlungen des Spielers
    w.lag = seed % 2 === 0;
    const log = [];
    let n = 0;
    const live = () => [...w.pages].filter((p) => !p.frozen && !p.cached);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const steps = 25 + Math.floor(rnd() * 40);
    for (let i = 0; i < steps; i++) {
      w.clock += 1 + Math.floor(rnd() * 3000);
      const r = rnd();
      const p = pick(live());
      const all = [...w.pages];
      let what;
      if (!w.pages.size || (r < 0.08 && w.pages.size < 3)) {
        what = 'öffnen';
        await w.open('t' + ++n);
      } else if (r < 0.32) {
        // Aufgaben der Seiten (storage, Sperren, Zeitgeber) in zufälliger Reihenfolge
        what = 'Aufgaben';
        for (let k = 1 + Math.floor(rnd() * 4); k > 0; k--) await w.step(rnd);
      } else if (!p) {
        what = 'warten';
      } else if (r < 0.4) {
        what = `${p.name} startet`;
        await w.act(p, () => p.start());
      } else if (r < 0.55) {
        what = `${p.name} fährt`;
        await w.act(p, () => p.drive(Math.floor(rnd() * 90) - 30, Math.floor(rnd() * 400), rnd));
      } else if (r < 0.65) {
        what = `${p.name} Zwischenstand`;
        await w.act(p, () => p.interim());
      } else if (r < 0.69) {
        what = `${p.name} beendet`;
        await w.act(p, () => p.end());
      } else if (r < 0.72) {
        what = `${p.name} friert ein`;
        await w.act(p, () => p.interim());
        p.frozen = true;
      } else if (r < 0.75 && all.some((q) => q.frozen)) {
        const q = pick(all.filter((x) => x.frozen));
        what = `${q.name} taut auf`;
        q.frozen = false;
      } else if (r < 0.78) {
        const q = pick(all);
        what = `${q.name} stürzt ab`;
        w.kill(q);
      } else if (r < 0.81) {
        what = `${p.name} geht zu`;
        await w.close(p);
      } else if (r < 0.85) {
        what = `${p.name} lädt neu`;
        await w.reload(p, 't' + ++n);
      } else if (r < 0.88) {
        what = `${p.name} in den bfcache`;
        await w.cacheIn(p);
      } else if (r < 0.91 && all.some((q) => q.cached)) {
        const q = pick(all.filter((x) => x.cached));
        what = `${q.name} aus dem bfcache ${rnd() < 0.7 ? 'zurück' : 'verworfen'}`;
        if (what.endsWith('zurück')) await w.cacheOut(q);
        else w.kill(q);
      } else if (r < 0.94) {
        const d = rnd() < 0.5 ? 40_000 + Math.floor(rnd() * 30_000) : -Math.floor(rnd() * 3_600_000);
        what = `Uhr ${d > 0 ? '+' : ''}${Math.round(d / 1000)} s`;
        w.clock += d;
      } else {
        what = `${p.name} verborgen`;
        await w.act(p, () => p.interim());
      }
      log.push(what);
      if (process.env.TABS_SPUR) {
        const st = stored();
        console.error(`   ${what} → ${st.wallet} €, ${st.stats.runs} Streams, offen ${st.pending ? st.pending.tab + (st.pending.gone ? ' (fort)' : '') : '–'}, settled ${JSON.stringify(st.settled.map((e) => e.tab))}`);
      }
      actions++;
    }
    const before = fails;
    await finish(w, `${label(mode)}, Zufallsablauf ${seed}${w.lag ? ' (Ereignisse verspätet)' : ''}`, rnd);
    if (fails > before) {
      console.error(`  Ablauf: ${log.join(' · ')}`);
      if (process.env.TABS_ZEIGE) for (const r of w.streams) console.error('   ', JSON.stringify(r));
      if (fails > 40) break;
    }
  }
}
console.log(`Zufallsabläufe: ${RUNS} je Art der Sperren, ${actions} Handlungen`);

// --- 3. Sperren: Name je Tab, das Lebenszeichen wird gehalten -----------------------------------------------------------
{
  const w = new Welt('halten');
  const a = await w.open('a');
  await w.idle();
  ok(w.held.get(TAB_LOCK + 'a') === a, 'Ein Tab hält seine Sperre nicht');
  const b = await w.open('b');
  await w.idle();
  ok(w.held.get(TAB_LOCK + 'a') === a && w.held.get(TAB_LOCK + 'b') === b, 'Ein zweiter Tab nimmt dem ersten die Sperre');
}

console.log(`Tabs: ${checks} Prüfungen`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');

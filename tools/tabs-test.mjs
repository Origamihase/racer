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
// (Folge zu Audit 9, 17.12.2026: Jede Seite hat ihre eigene Kopie des Speichers, wie im Browser – der Schreibvorgang
// eines anderen Tabs kommt dort erst als Nachricht an (ipc), das storage-Ereignis danach. Schreibt eine Seite, bevor die
// Nachricht da ist, überschreibt sie, was sie nicht kennt: So verlor browser-smoke „Zwei Tabs“ unter Last die Buchung
// des ersten Tabs. Und main.js schrieb Besuche, Käufe und Einstellungen am Neulesen vorbei.)
//
// 1. Fälle der Befunde mit festem Ablauf und erwarteten Zahlen; zwei Schreibvorgänge im selben Augenblick (Buchung
//    gegen Zwischenstand, Kauf gegen Buchung, beide buchen denselben Stream), mit Gegenprobe (das Neulesen von vorher,
//    das ersetzt statt zusammenzuführen, verliert die Buchung).
// 2. Zufallsabläufe (je Art der Sperren einige hundert): Seiten öffnen, Streams starten, fahren, Zwischenstände,
//    beenden, verbergen, einfrieren, abstürzen, schließen, neu laden, bfcache hinein und heraus, Uhr vor und zurück,
//    kaufen, Orte besuchen, Einstellungen, zwei Seiten handeln im selben Augenblick (die zweite kennt den Schreibvorgang
//    der ersten noch nicht), dazu die Aufgaben der Seiten in zufälliger Reihenfolge. Am Ende gehen alle Seiten zu, eine
//    neue öffnet sich – dann steht jeder Stream genau einmal im Guthaben, in Strecke und Statistik: mit seinen Zahlen vom
//    Ende, oder, endete seine Seite vorher, mit denen seines letzten Zwischenstands; jeder Kauf, jeder Besuch und jeder
//    gezählte Stammgast genau einmal.
// 2b. Zufallsabläufe mit Zurücksetzen: Am Ende zählt genau, was eine Seite in der Zeit des Spielstands tat, die am Ende
//    gilt (zweite Durchsicht der Folge zu Audit 9, 17.12.2026).
// 3. Die Sperre je Tab. 3b, 3c. Das Laden: Der Start schreibt, bevor das Spiel steht, und ein anderer Tab schreibt dazwischen.
// 4. Statisch: Außer save.js und main/tabs.js schreibt niemand im Spiel den Spielstand (storeSave, localStorage).
// node tools/tabs-test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mulberry32 } from '../src/util.js';
import { Tabs, TAB_LOCK } from '../src/main/tabs.js';
import { speicherFehlt } from '../src/ui/speicherhinweis.js';
import { loadSave, resetSave, refundMegafon, SAVE_KEY, PENDING_LIVE_MS, SETTLED_MAX, DEFAULT_SAVE, VV_SPAN, countEpisode } from '../src/save.js';
import { upcomingStart } from '../src/game/starts.js';
import { STAMM } from '../src/data.js';
import { stempelStream } from '../src/game/gedaechtnis.js';

// der Stammgast, den jeder Stream zählt (stamm.js: nur Namen aus STAMM bleiben im Spielstand)
const GAST = STAMM[0].name;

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
    // was die Seiten getan haben, das genau einmal im Spielstand stehen muss: Käufe (je Artikel, Summe der Preise),
    // Besuche (je Ort), gezählte Stammgäste
    this.kaeufe = {};
    this.ausgaben = 0;
    this.besuche = {};
    this.stamm = 0;
    // der Beginn jedes Streams, den eine Seite seit dem letzten Zurücksetzen begonnen hat (game.start stempelStream):
    // Der letzte Stream im Spielstand ist einer davon oder unbekannt (Audit 11 R5-K1)
    this.stempel = new Set();
    this.seq = 0;
    const w = this;
    welt = this;
    // (box: was der Browser gespeichert hat; jede Seite liest ihre eigene Kopie, cache)
    globalThis.localStorage = {
      getItem: (k) => {
        const m = w.current ? w.current.cache : w.box;
        return m.has(k) ? m.get(k) : null;
      },
      setItem: (k, v) => w.write(k, String(v)),
      removeItem: (k) => w.write(k, null),
    };
  }

  /**
   * Ein Schreibvorgang: Der Browser übernimmt ihn gleich (in der Reihenfolge, in der sie ankommen), die schreibende Seite
   * sieht ihn in ihrer Kopie; jede andere erst, wenn seine Nachricht dort ankommt (ipc, eine Aufgabe der Seite) – danach
   * das storage-Ereignis.
   */
  write(k, v) {
    const seq = ++this.seq;
    if (v === null) this.box.delete(k);
    else this.box.set(k, v);
    const p = this.current;
    if (p) {
      if (v === null) p.cache.delete(k);
      else p.cache.set(k, v);
      p.mine.set(k, seq);
    }
    for (const q of this.pages) if (q !== p && !q.dead) q.tasks.push({ kind: 'ipc', run: () => q.ipc(k, v, seq) });
  }

  /** Code der Seite p laufen lassen, samt allem, was daraus sofort folgt (Mikroaufgaben: await, Sperren frei). */
  async run(p, fn) {
    if (p.dead) return undefined;
    this.current = p;
    let r;
    try {
      r = fn();
    } catch (e) {
      this.errors.push(e);
    }
    await tick();
    this.current = null;
    return r;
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
  /**
   * Alle Aufgaben der Seite p laufen (Nachrichten, storage-Ereignisse, Zeitgeber, Sperren): Zeit vergeht für sie, bevor
   * sie abstürzt.
   */
  async pass(p) {
    for (let i = 0; i < 200 && p.tasks.length && !p.frozen && !p.cached && !p.dead; i++) await this.task(p, p.tasks.shift());
  }
  /**
   * Ein Augenblick vergeht (Millisekunden), bevor eine Seite endet, einfriert oder in den bfcache geht, und danach: Die
   * Nachrichten aller Schreibvorgänge bis dahin kommen in jeder laufenden Seite an (ihre Kopie des Speichers; die
   * storage-Ereignisse warten noch). Schreibt eine Seite im selben Augenblick, in dem eine andere endet, über deren
   * letzten Schreibvorgang hinweg, ist er fort – das kann ohne „nur, wenn unverändert“ niemand verhindern
   * (src/main/tabs.js), und hier geschieht es darum nicht. (Eingefrorene Seiten und die im bfcache bekommen die
   * Nachrichten erst danach.)
   */
  async zeit() {
    for (const q of [...this.pages]) {
      for (;;) {
        if (q.frozen || q.cached || q.dead) break;
        const i = q.tasks.findIndex((t) => t.kind === 'ipc');
        if (i < 0) break;
        const [t] = q.tasks.splice(i, 1);
        await this.run(q, t.run);
      }
    }
  }
  /**
   * Eine Aufgabe der Seite p. Ein Zeitgeber läuft erst nach seiner Wartezeit (100 ms und mehr): Die Nachrichten der
   * Schreibvorgänge, die andere Tabs bis dahin geschickt haben, sind dann angekommen – sie brauchen Millisekunden, und der
   * Browser drosselt sie auch im Hintergrund nicht. (Nur was im selben Augenblick geschrieben wird, kennt die Seite noch
   * nicht: act zugleich.)
   */
  async task(p, t) {
    if (t.kind === 'timer') await this.fresh(p, false);
    await this.run(p, t.run);
  }
  /**
   * Keine laufende Seite hinkt um mehr als max Schreibvorgänge anderer Tabs hinterher: Nachrichten kommen in Millisekunden
   * an; eine Seite, deren Hauptfaden blockiert ist, verpasst nur, was andere in dieser Zeit schreiben.
   */
  async nachfuehren(max) {
    for (const q of [...this.pages]) {
      for (;;) {
        if (q.frozen || q.cached || q.dead) break;
        const ipc = q.tasks.filter((t) => t.kind === 'ipc');
        if (ipc.length <= max) break;
        q.tasks.splice(q.tasks.indexOf(ipc[0]), 1);
        await this.run(q, ipc[0].run);
      }
    }
  }
  /**
   * Eine eingefrorene Seite taut auf. Ihre Kopie des Speichers ist dann wieder die neueste: Chromium führt sie je Prozess
   * nach, nicht je Seite (Annahme des Prüfstands; ihre storage-Ereignisse kommen erst jetzt an).
   */
  async thaw(q) {
    q.frozen = false;
    for (;;) {
      const i = q.tasks.findIndex((t) => t.kind === 'ipc');
      if (i < 0 || q.dead) return;
      const [t] = q.tasks.splice(i, 1);
      await this.run(q, t.run);
    }
  }
  /**
   * Tab schließen: Was andere Tabs geschrieben haben, ist angekommen, auch ihre storage-Ereignisse – ein Zeitgeber aber
   * vielleicht noch nicht (der Tab geht binnen 100 ms nach einem Schreibvorgang eines anderen zu: TAB_BACK); dann pagehide
   * (nicht in den bfcache), und die Seite ist fort.
   */
  async close(p) {
    await this.zeit();
    await this.fresh(p);
    await this.run(p, () => p.pagehide(false));
    this.kill(p);
    await this.zeit();
  }
  /** Die Seite stürzt ab – zuvor laufen alle ihre Aufgaben, auch die Zeitgeber (nicht im Augenblick eines Schreibvorgangs). */
  async crash(p) {
    await this.zeit();
    await this.pass(p);
    this.kill(p);
    await this.zeit();
  }
  /**
   * Die Seite wird verborgen (Zwischenstand) und dann eingefroren: Nachrichten und storage-Ereignisse sind bis dahin
   * angekommen, ein Zeitgeber vielleicht nicht (im Hintergrund gedrosselt); beim Einfrieren schreibt main.js noch einmal
   * (freeze).
   */
  async freeze(p) {
    await this.act(p, () => p.interim());
    await this.zeit();
    await this.fresh(p);
    await this.run(p, () => p.einfrieren());
    p.frozen = true;
    await this.zeit();
  }
  /** F5: die alte Seite schließt, die neue (neue Kennung) lädt. */
  async reload(p, name) {
    await this.close(p);
    return this.open(name);
  }
  /** In den bfcache: wie beim Schließen, nur bleibt die Seite (ihre Zeitgeber laufen erst, wenn sie zurückkommt). */
  async cacheIn(p) {
    await this.zeit();
    await this.fresh(p);
    await this.run(p, () => p.pagehide(true));
    p.cached = true;
    if (this.locks === 'frei') this.drop(p);
    await this.zeit();
  }
  async cacheOut(p) {
    p.cached = false;
    // (zurück aus dem bfcache liest die Seite den Speicher, wie er jetzt ist; Ereignisse kamen dort keine an)
    p.cache = new Map(this.box);
    p.tasks = p.tasks.filter((t) => t.kind !== 'ipc' && t.kind !== 'storage');
    await this.run(p, () => p.tabs.restore());
  }
  /**
   * Vor einer Handlung des Spielers: Die Nachrichten der Schreibvorgänge anderer Tabs sind angekommen (ipc), mit events
   * auch ihre storage-Ereignisse (andere Aufgaben warten).
   */
  async fresh(p, events = true) {
    for (;;) {
      const i = p.tasks.findIndex((t) => t.kind === 'ipc' || (events && t.kind === 'storage'));
      if (i < 0 || p.frozen || p.cached || p.dead) return;
      const [t] = p.tasks.splice(i, 1);
      await this.run(p, t.run);
    }
  }
  /**
   * Eine Handlung des Spielers. lag: Die storage-Ereignisse anderer Tabs kommen erst später an (die Nachrichten mit dem
   * Speicher schon). zugleich: Die Seite handelt im selben Augenblick wie eine andere – deren Schreibvorgang kennt sie
   * noch nicht, auch ihre Kopie des Speichers nicht.
   */
  async act(p, fn, zugleich = false) {
    if (!zugleich) await this.fresh(p, !this.lag);
    return this.run(p, fn);
  }
  /** Eine anstehende Aufgabe einer Seite, die laufen kann (rnd wählt, sonst die erste). */
  async step(rnd = null) {
    const ready = [...this.pages].filter((p) => !p.frozen && !p.cached && p.tasks.length);
    if (!ready.length) return false;
    const p = rnd ? ready[Math.floor(rnd() * ready.length)] : ready[0];
    await this.task(p, p.tasks.shift());
    return true;
  }
  async idle(rnd = null) {
    for (let i = 0; i < 5000; i++) if (!(await this.step(rnd))) return;
    this.errors.push(new Error('Aufgaben hören nicht auf'));
  }

  /**
   * Ein Tab hat den Spielstand zurückgesetzt: Was bis dahin gebucht, gekauft, besucht und gezählt war, ist fort – auch
   * was ein anderer Tab im selben Augenblick noch zum alten Stand schrieb. Nur ein Stream, der jetzt noch läuft, zählt
   * im neuen Stand (sein Ende bucht ihn ganz).
   */
  vergessen() {
    this.streams = this.streams.filter((r) => !r.final);
    this.kaeufe = {};
    this.ausgaben = 0;
    this.besuche = {};
    this.stamm = 0;
    this.stempel = new Set();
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
    // die Kopie des Speichers dieser Seite (beim Laden der Stand im Browser), und was sie selbst zuletzt geschrieben hat
    this.cache = new Map(w.box);
    this.mine = new Map();
    // so viele Stammgäste sind gezählt (game.start), aber noch nicht geschrieben (mehr als einer, wenn ein Schreibvorgang
    // scheiterte: Speicher voll)
    this.stammOffen = 0;
    // die Einstellungen dieser Seite (main.js settings)
    this.settings = null;
  }
  /** Die Nachricht eines Schreibvorgangs eines anderen Tabs kommt an: erst die Kopie, dann das storage-Ereignis. */
  ipc(k, v, seq) {
    // (hat diese Seite den Schlüssel danach selbst geschrieben, gilt im Browser ihr Wert)
    if ((this.mine.get(k) || 0) > seq) return;
    if (v === null) this.cache.delete(k);
    else this.cache.set(k, v);
    this.tasks.push({ kind: 'storage', run: () => this.onStorage({ key: k, newValue: v }) });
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
        settings: () => this.settings,
        endHere: () => this.end(),
        booked: () => this.booked++,
      },
    });
    // jeder Schreibvorgang der Seite: Ein gezählter Stammgast ist damit gespeichert
    const store = this.tabs.store.bind(this.tabs);
    this.tabs.store = () => {
      const ok = store();
      if (ok && this.stammOffen) {
        w.stamm += this.stammOffen;
        this.stammOffen = 0;
      }
      return ok;
    };
    // wie main.js beim Laden: buchen, was liegen blieb, und den Spielstand schreiben
    if (this.tabs.recover()) this.tabs.write();
    this.tabs.write();
    this.settings = this.save.settings;
  }
  values() {
    const g = this.game;
    return { money: g.money, distance: g.distance, peakViewers: g.peak, naviReached: g.navi, crashes: g.crashes };
  }
  // main.js startRun: einen offenen Stream abrechnen (Neustart), dann den neuen beginnen; game.start zählt einen
  // Stammgast (stamm.js), geschrieben mit dem nächsten Schreibvorgang
  start() {
    if (this.game && this.game.open) this.end();
    this.tabs.begin();
    this.tabs.write(() => (this.save.streamNote = null));
    const rec = { page: this.name, since: this.tabs.since, final: null, written: null };
    this.w.streams.push(rec);
    this.game = { open: true, money: 0, distance: 0, peak: 0, navi: 0, crashes: 0, rec };
    const st = this.save.stamm || (this.save.stamm = {});
    const e = st[GAST] || (st[GAST] = { n: 0, m: 0, b: 0, towns: [] });
    e.n++;
    this.stammOffen++;
    // (game.start merkt sich auch den Beginn des Streams, gedaechtnis.js – eine eigene Zahl je Stream)
    rec.t = 1_000_000 + this.w.streams.length;
    stempelStream(this.save, rec.t);
    this.w.stempel.add(rec.t);
  }
  // main.js buy: mit dem neuesten Guthaben entscheiden (fresh), dann kaufen und schreiben
  kaufen(id, preis) {
    this.tabs.fresh();
    if (this.save.wallet < preis) return false;
    this.tabs.write(() => {
      this.save.wallet = Math.round((this.save.wallet - preis) * 100) / 100;
      this.save.upgrades[id] = (this.save.upgrades[id] || 0) + 1;
    });
    this.w.kaeufe[id] = (this.w.kaeufe[id] || 0) + 1;
    this.w.ausgaben = Math.round((this.w.ausgaben + preis) * 100) / 100;
    return true;
  }
  // main.js xxl.on (arrive/pass): ein Ort besucht
  besuchen(ort) {
    this.tabs.write(() => (this.save.visits[ort] = (this.save.visits[ort] || 0) + 1));
    this.w.besuche[ort] = (this.w.besuche[ort] || 0) + 1;
  }
  // main.js setting / Tasten M und C: eine Einstellung dieser Seite
  einstellen(rnd) {
    this.settings.volume = Math.round(rnd() * 100) / 100;
    this.tabs.write(() => (this.save.settings = this.settings));
  }
  // main.js resetSave (Titel, „Spielstand zurücksetzen“): ein neuer Spielstand, eine neue Zeit (era); die Einstellungen
  // dieser Seite sind danach die des neuen Stands
  zuruecksetzen() {
    this.tabs.write(() => {
      const fresh = resetSave(this.save);
      for (const k of Object.keys(this.save)) delete this.save[k];
      Object.assign(this.save, fresh);
    });
    this.settings = this.save.settings;
  }
  // tv.js: eine Folge BrunnenTV kommt ins Album (album.js ändert den Spielstand, dann schreibt tv.js mit tabs.write)
  folge(ort) {
    const a = this.save.album;
    a.n++;
    a.list.push({ n: a.n, p: ort });
    // (wie album.js addEpisode: die Zusammenfassung der ganzen Reise zählt mit – Audit 11, Befund L1)
    countEpisode(a, a.list.at(-1));
    this.tabs.write();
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
  // main.js: freeze (der Browser friert die verborgene Seite ein)
  einfrieren() {
    this.tabs.interim();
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
    // (tabs.settle schreibt den Spielstand)
    this.tabs.settle(g.rec.final);
  }
  onStorage(e) {
    if (e.key !== SAVE_KEY || !e.newValue) return;
    this.tabs.sync();
  }
}

const stored = () => loadSave();
const near = (a, b) => Math.abs(a - b) < 1e-6;
/** Ein Spielstand, wie ihn ein Stand des Spiels von vor dem 17.12.2026 schreibt: ohne Buchführung der Tabs. */
const altStand = (s) => {
  const o = { ...s };
  for (const k of ['era', 'gone', 'vv', 'n']) delete o[k];
  return o;
};

/** Alles gebucht, genau einmal? (lies: der Spielstand im Speicher gegen die Streams der Welt) */
function balanced(w, was) {
  const s = stored();
  const e = w.expected();
  ok(near(s.wallet, e.money - w.ausgaben), `${was}: Guthaben ${s.wallet} statt ${e.money}${w.ausgaben ? ` − ${w.ausgaben}` : ''}`);
  const up = Object.fromEntries(Object.entries(s.upgrades).filter(([, n]) => n));
  ok(JSON.stringify(Object.entries(up).sort()) === JSON.stringify(Object.entries(w.kaeufe).sort()), `${was}: Käufe ${JSON.stringify(up)} statt ${JSON.stringify(w.kaeufe)}`);
  ok(JSON.stringify(Object.entries(s.visits).sort()) === JSON.stringify(Object.entries(w.besuche).sort()), `${was}: Besuche ${JSON.stringify(s.visits)} statt ${JSON.stringify(w.besuche)}`);
  const stamm = (s.stamm[GAST] && s.stamm[GAST].n) || 0;
  ok(stamm === w.stamm, `${was}: ${stamm} Streams mit Stammgast gezählt statt ${w.stamm}`);
  ok(s.stats.runs === e.runs, `${was}: ${s.stats.runs} Streams gezählt statt ${e.runs}`);
  ok(near(s.stats.reiseKm * 1000, e.distance), `${was}: ${(s.stats.reiseKm * 1000).toFixed(1)} Reisemeter statt ${e.distance}`);
  ok(s.stats.naviReached === e.naviReached && s.stats.crashes === e.crashes, `${was}: Ziele/Rempler ${s.stats.naviReached}/${s.stats.crashes} statt ${e.naviReached}/${e.crashes}`);
  ok(s.letzterStream === null || w.stempel.has(s.letzterStream), `${was}: letzter Stream ${s.letzterStream} – keine Seite hat ihn seit dem Zurücksetzen begonnen`);
  ok(!w.errors.length, `${was}: Fehler ${w.errors.map((x) => x.message).join(' | ')}`);
}

/**
 * Zum Schluss gehen alle Seiten zu (eingefrorene und im bfcache verworfen, sonst mit pagehide oder abgestürzt), eine
 * neue öffnet sich und bucht, was liegen blieb (ohne Web Locks erst, wenn die Zeitregel es erlaubt) – dann muss jeder
 * Stream genau einmal gebucht sein, und kein Zwischenstand steht mehr da.
 */
async function finish(w, was, rnd = () => 0.9) {
  for (const p of [...w.pages]) {
    if (p.frozen || p.cached || rnd() < 0.4) await w.crash(p);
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

/**
 * Gegenprobe: das Neulesen von vorher (bis PR 232) – es ersetzte den Spielstand der Seite durch den gelesenen (nur ihr
 * Zwischenstand und ihre Einstellungen blieben) und schrieb nichts zurück.
 */
function altesNeulesen(p) {
  p.tabs.reload = function (st) {
    const save = this.save;
    const own = save.pending && save.pending.tab === this.tab ? save.pending : null;
    const theirs = st.pending && st.pending.tab && st.pending.tab !== this.tab ? st.pending : null;
    st.settings = this.h.settings();
    for (const k of Object.keys(save)) delete save[k];
    Object.assign(save, st);
    save.pending = theirs || own;
    return theirs;
  };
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
  // #543: B lädt bei laufendem Stream wiederholt neu. A kann seine bereits gebuchte Fahrt erst danach
  // abrechnen. Sie darf weder beim eigenen Ende noch beim Wechsel zu einem neuen Stream in B doppelt zählen.
  const grenzen = [SETTLED_MAX - 1, SETTLED_MAX, SETTLED_MAX + 1].flatMap((anzahl) => [55.63, -44.18].map((betrag) => ({ anzahl, betrag })));
  for (const { anzahl, betrag } of grenzen) {
    const wechsel = anzahl > SETTLED_MAX;
    const w = new Welt(mode);
    const fall = `${L}, ${betrag} €, A angehalten, B lädt ${anzahl} Mal neu, Ende durch ${wechsel ? 'Tabwechsel' : 'A'}`;
    const a = await w.open('a');
    await w.act(a, () => {
      a.start();
      a.drive(betrag, 10000, () => 0);
    });
    await w.freeze(a);
    let b = await w.open('b0');
    for (let i = 1; i <= anzahl; i++) {
      await w.act(b, () => {
        b.start();
        b.drive(1.11, 1000, () => 1);
        b.interim();
      });
      b = await w.reload(b, 'b' + i);
      await w.idle();
    }
    const s = stored();
    ok(!s.pending && near(s.wallet, betrag + anzahl * 1.11) && s.stats.runs === anzahl + 1, `${fall}: Stand vor dem Fortsetzen falsch`);
    if (wechsel) await w.act(b, () => {
      b.start();
      b.drive(4.44, 500);
      b.interim();
    });
    await w.thaw(a);
    await w.fresh(a);
    ok(a.game.open === !wechsel, `${fall}: falscher Tab beendet`);
    await w.act(a, () => {
      a.drive(1.15, 200);
      a.end();
    });
    await w.idle();
    await finish(w, fall);
  }
  // #543: Der erste Tab kehrt aus dem Zurück-Cache zurück. Die Seiten des zweiten Tabs
  // wurden für die Rückkehr vorgemerkt und haben deshalb kein gone geschrieben.
  for (const { anzahl, betrag } of grenzen) {
    const w = new Welt(mode);
    const fall = `${L}, ${betrag} €, A kehrt nach ${anzahl} Seitenwechseln in B zurück`;
    const a = await w.open('a');
    await w.act(a, () => {
      a.start();
      a.drive(betrag, 10000, () => 0);
    });
    await w.cacheIn(a);
    const seiten = [];
    for (let i = 0; i < anzahl; i++) {
      const b = await w.open('b' + i);
      await w.act(b, () => {
        b.start();
        b.drive(1.11, 1000, () => 1);
        b.interim();
      });
      await w.cacheIn(b);
      seiten.push(b);
    }
    const c = await w.open('c');
    await w.act(c, () => {
      c.start();
      c.interim();
      c.end();
    });
    await w.idle();
    const s = stored();
    ok(!s.pending && near(s.wallet, betrag + anzahl * 1.11) && s.stats.runs === anzahl + 2, `${fall}: Stand vor der Rückkehr falsch`);
    await w.cacheOut(a);
    await w.act(a, () => {
      a.drive(1.15, 200, () => 1);
      a.end();
    });
    await w.idle();
    // Auch beim Wiederöffnen weiterer Seiten darf A keinen noch benötigten Beleg verdrängt haben.
    if (anzahl > SETTLED_MAX) {
      for (const b of seiten) {
        await w.cacheOut(b);
        await w.act(b, () => b.end());
        await w.idle();
      }
    }
    await finish(w, fall);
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
  // Nach Freigabe der Sperre darf ein Lesefehler weder die Buchung verhindern noch einen älteren Betrag buchen.
  if (wirken(mode)) for (const ende of ['Absturz', 'Schließen']) {
    const w = new Welt(mode);
    const a = await w.open('a');
    const b = await w.open('b');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(222, 900));
    await w.act(a, () => a.interim());
    await w.idle();
    const schliesst = ende === 'Schließen';
    if (schliesst) {
      await w.act(a, () => a.drive(11, 10));
      await w.close(a);
    } else await w.crash(a);
    // Der neue Text ist schon da, das Ereignis kommt erst nach der Buchung.
    const spaeter = b.tasks.filter((t) => t.kind === 'storage');
    b.tasks = b.tasks.filter((t) => t.kind !== 'storage');
    const lesen = localStorage.getItem;
    let n = 0;
    localStorage.getItem = (k) => {
      if (k === SAVE_KEY && ++n === (schliesst ? 2 : 1)) throw new Error('Zugriff gesperrt');
      return lesen(k);
    };
    await w.idle();
    localStorage.getItem = lesen;
    const soll = schliesst ? 233 : 222;
    const s = stored();
    const was = `${L}, Lesefehler bei ${ende}`;
    ok(!s.pending && s.wallet === soll && s.stats.runs === 1 && b.save.wallet === soll && b.booked === 1, `${was}: Speicher ${s.wallet} €, Seite ${b.save.wallet} €, erwartet ${soll} €`);
    b.tasks.push(...spaeter);
    await w.idle();
    await finish(w, was);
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
    ok(b.save.wallet === 233 && c.save.wallet === 233 && (wirken(mode) ? b.booked + c.booked === 1 : b.booked + c.booked >= 1), `${L}: Die Titel zeigen ${b.save.wallet}/${c.save.wallet} €, gebucht von ${b.booked + c.booked} Tabs`);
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
  // zwei Schreibvorgänge im selben Augenblick (Folge zu Audit 9, 17.12.2026): Der zweite Tab kennt den ersten noch nicht
  // und schreibt über ihn hinweg; der erste liest das, führt zusammen und schreibt zurück, was fehlt. Gegenprobe: Mit dem
  // Neulesen von vorher (ersetzen) ist die Buchung verloren – sonst prüfte der Fall nichts.
  for (const alt of [false, true]) {
    // a) wie browser-smoke „Zwei Tabs“ unter Last: B startet und bucht dabei den Zwischenstand von A (Regel 1), A endet
    //    und bucht den Rest – im selben Augenblick schreibt B seinen nächsten Zwischenstand, ohne die Buchung zu kennen
    {
      const w = new Welt(mode);
      const a = await w.open('a');
      await w.act(a, () => a.start());
      await w.act(a, () => a.drive(40, 500));
      await w.act(a, () => a.interim());
      await w.act(a, () => a.drive(10, 100));
      const b = await w.open('b');
      await w.idle();
      if (alt) for (const p of [a, b]) altesNeulesen(p);
      await w.act(b, () => b.start());
      await w.act(b, () => b.drive(3, 30));
      await w.act(b, () => b.interim());
      // (A liest den Zwischenstand von B: Dort läuft ein neuerer Stream, A endet und bucht)
      await w.fresh(a);
      await w.act(b, () => b.interim(), true);
      await w.idle();
      const s = stored();
      const recht = !a.game.open && s.wallet === 50 && s.stats.runs === 1 && s.pending && s.pending.tab === 'b';
      if (alt) ok(!recht, `${L}: Gegenprobe Buchung gegen Zwischenstand: Auch das alte Neulesen verliert nichts (${s.wallet} €)`);
      else {
        ok(recht, `${L}: Buchung gegen Zwischenstand im selben Augenblick: ${s.wallet} € statt 50, ${s.stats.runs} Streams, offen ${JSON.stringify(s.pending)}`);
        await w.act(b, () => b.end());
        await finish(w, `${L}, Buchung gegen Zwischenstand im selben Augenblick`);
      }
    }
    // b) Kauf gegen Buchung: A rechnet seinen Stream ab, B kauft im selben Augenblick mit dem Guthaben von davor
    {
      const w = new Welt(mode);
      const a = await w.open('a');
      await w.act(a, () => a.start());
      await w.act(a, () => a.drive(100, 900));
      await w.act(a, () => a.end());
      await w.act(a, () => a.start());
      await w.act(a, () => a.drive(60, 700));
      await w.act(a, () => a.interim());
      await w.act(a, () => a.drive(15, 200));
      const b = await w.open('b');
      await w.idle();
      if (alt) for (const p of [a, b]) altesNeulesen(p);
      await w.fresh(b);
      await w.act(a, () => a.end());
      const gekauft = await w.act(b, () => b.kaufen('radar', 50), true);
      await w.idle();
      const s = stored();
      const recht = s.wallet === 125 && s.upgrades.radar === 1 && s.stats.runs === 2 && !s.pending;
      if (alt) ok(!recht, `${L}: Gegenprobe Kauf gegen Buchung: Auch das alte Neulesen verliert nichts (${s.wallet} €)`);
      else {
        ok(recht && gekauft !== false, `${L}: Kauf gegen Buchung im selben Augenblick: ${s.wallet} € statt 125, Käufe ${JSON.stringify(s.upgrades)}, ${s.stats.runs} Streams, offen ${JSON.stringify(s.pending)}`);
        await finish(w, `${L}, Kauf gegen Buchung im selben Augenblick`);
      }
    }
  }
  // der letzte Stream (save.letzterStream, gedaechtnis.js; Audit 11 R5-K1, 19.12.2026): B schreibt den Beginn seines
  // Streams (mit dem ersten Zwischenstand) im selben Augenblick, in dem A seinen abrechnet (A kennt ihn noch nicht und
  // schreibt darüber hinweg) – danach steht der Beginn von B im Spielstand, nicht der von A und nicht keiner, und die
  // Buchung von A ist auch da
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(30, 300));
    await w.act(a, () => a.interim());
    const b = await w.open('b');
    await w.idle();
    await w.act(b, () => b.start());
    await w.act(b, () => b.interim());
    await w.act(a, () => a.end(), true);
    await w.idle();
    const tB = b.game.rec.t;
    ok(stored().letzterStream === tB && b.save.letzterStream === tB && a.save.letzterStream === tB && stored().wallet === 30, `${L}: B beginnt, während A abrechnet: letzter Stream ${stored().letzterStream} (A ${a.save.letzterStream}, B ${b.save.letzterStream}) statt ${tB}, ${stored().wallet} € statt 30`);
    await w.act(b, () => b.end());
    await finish(w, `${L}, Beginn gegen Buchung im selben Augenblick`);
  }
  // c) ohne Sperren: Zwei Tabs im Titel buchen den Zwischenstand einer verlassenen Seite im selben Augenblick – er zählt
  //    einmal (mit Sperren bekommt die Sperre der Seite immer nur einer)
  if (!wirken(mode)) {
    const w = new Welt(mode);
    const b = await w.open('b');
    const c = await w.open('c');
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(70, 800));
    await w.idle();
    await w.close(a);
    // (in C ist die Nachricht da, das storage-Ereignis wartet; B bucht und schreibt; dann bucht C, ohne das zu kennen)
    await w.fresh(c, false);
    await w.fresh(b);
    await w.run(c, c.tasks.shift().run);
    ok(b.booked === 1 && c.booked === 1, `${L}: Beide Tabs buchen denselben Stream: B ${b.booked}, C ${c.booked} – der Fall prüft nichts`);
    await w.idle();
    const s = stored();
    ok(s.wallet === 70 && s.stats.runs === 1 && b.save.wallet === 70 && c.save.wallet === 70, `${L}: Beide buchen denselben Stream im selben Augenblick: ${s.wallet} € (B ${b.save.wallet}, C ${c.save.wallet}), ${s.stats.runs} Streams`);
    await finish(w, `${L}, beide buchen denselben Stream`);
  }
  // alte Spielstände: ein Zwischenstand ohne Kennung (vor Audit 3) oder ohne Beginn wird gebucht, einmal
  for (const alt of [{ money: 12, distance: 300 }, { money: 13, distance: 300, tab: 'altertab', at: 1_797_000_000_000 - 3_600_000 }]) {
    const w = new Welt(mode);
    w.box.set(SAVE_KEY, JSON.stringify({ ...DEFAULT_SAVE, wallet: 100, pending: { peakViewers: 5, naviReached: 1, crashes: 0, ...alt } }));
    const b = await w.open('b');
    await w.idle();
    ok(stored().wallet === 100 + alt.money && stored().stats.runs === 1 && !stored().pending && b.save.streamNote, `${L}: alter Zwischenstand ${JSON.stringify(alt)} nicht gebucht (${stored().wallet})`);
  }
  // Audit 10, Z1: Derselbe alte Zwischenstand, zwei Seiten lesen ihn im selben Augenblick (der Browser stellt beide Tabs
  // wieder her) – jede Form alter Zwischenstände: ohne Kennung, ohne Beginn, ohne Zeit. Beide buchen ihn; er zählt einmal.
  // (Vorher kam er ohne (tab, since) nicht in settled, und das Zusammenführen legte die zweite Buchung als Änderung auf
  // die erste: doppelt im Guthaben, zwei Streams.)
  for (const alt of [
    { money: 40, distance: 4000, at: 1_797_000_000_000 - 3_600_000 },
    { money: 41, distance: 4100 },
    { money: 42, distance: 4200, tab: 'altertab', at: 1_797_000_000_000 - 3_600_000 },
    { money: 43, distance: 4300, tab: 'altertab' },
  ]) {
    const w = new Welt(mode);
    w.box.set(SAVE_KEY, JSON.stringify(altStand({ ...DEFAULT_SAVE, wallet: 100, pending: { peakViewers: 5, naviReached: 1, crashes: 0, ...alt } })));
    // (beide Seiten haben den Speicher von vorher, bevor eine schreibt)
    const a = new Seite(w, 'a');
    const b = new Seite(w, 'b');
    w.pages.add(a);
    w.pages.add(b);
    await w.run(a, () => a.boot());
    await w.run(b, () => b.boot());
    await w.idle();
    const s = stored();
    ok(s.wallet === 100 + alt.money && s.stats.runs === 1 && near(s.stats.reiseKm * 1000, alt.distance) && !s.pending && a.save.wallet === s.wallet && b.save.wallet === s.wallet, `${L}: alter Zwischenstand ${JSON.stringify(alt)}, zwei Seiten lesen ihn zugleich: ${s.wallet} € (A ${a.save.wallet}, B ${b.save.wallet}), ${s.stats.runs} Streams – erwartet ${100 + alt.money} €, einer`);
  }
  // Audit 10, Z2: Ein Tab des alten Spiels (vor PR 232: keine Web Locks, kein settled; Zwischenstand im Format von
  // b94909b alle 15 s, am Ende settleStream ganz, sein storage-Hörer übernimmt den gelesenen Stand) streamt, ein Tab des
  // neuen Spiels öffnet. Der neue darf den laufenden Stream nicht buchen – das alte Spiel hält keine Sperre, er bekäme
  // sie sofort; für seinen Zwischenstand gilt die Zeitregel. Am Ende zählt der Stream einmal. (Vorher: 180 statt 150 €,
  // zwei Streams.)
  // Zweite Art: Der neue Tab startet selbst einen Stream – das alte Spiel sieht den neueren und beendet seinen, ganz
  // gebucht; der neue darf ihn vorher nicht nach Regel 1 buchen (er kennt settled nicht).
  for (const weg of ['offen', 'startet']) {
    const w = new Welt(mode);
    const alt = (f) => {
      const s = JSON.parse(w.box.get(SAVE_KEY));
      f(s);
      w.write(SAVE_KEY, JSON.stringify(s));
    };
    w.box.set(SAVE_KEY, JSON.stringify(altStand({ ...DEFAULT_SAVE, wallet: 100 })));
    const since = w.clock - 60_000;
    const zwischen = (money, distance) => alt((s) => (s.pending = { money, distance, peakViewers: 10, naviReached: 1, crashes: 0, tab: 'altertab01', at: w.clock, since }));
    zwischen(30, 3000);
    const b = await w.open('b');
    await w.idle();
    ok(stored().wallet === 100 && stored().stats.runs === 0 && b.save.pending && b.save.pending.tab === 'altertab01', `${L}: Ein Tab des alten Spiels streamt – der neue Tab bucht dessen laufenden Stream (${stored().wallet} €, ${stored().stats.runs} Streams)`);
    w.clock += 15_000;
    zwischen(40, 4000);
    await w.idle();
    ok(stored().wallet === 100 && stored().stats.runs === 0, `${L}: Ein Tab des alten Spiels streamt – der neue Tab bucht dessen nächsten Zwischenstand (${stored().wallet} €)`);
    w.clock += 15_000;
    if (weg === 'startet') {
      await w.act(b, () => b.start());
      await w.act(b, () => b.drive(7, 70));
      await w.act(b, () => b.interim());
      await w.idle();
      ok(stored().wallet === 100 && stored().stats.runs === 0, `${L}: Der neue Tab startet einen Stream und bucht dabei den laufenden des alten Spiels (${stored().wallet} €, ${stored().stats.runs} Streams)`);
    }
    // (das Ende im alten Spiel – am Ende seines Streams, oder es sah den neueren im anderen Tab: sein Zwischenstand weg
    // oder der des anderen übernommen, den ganzen Stream ins Guthaben)
    alt((s) => {
      if (!s.pending || s.pending.tab === 'altertab01') s.pending = null;
      s.wallet += 50;
      s.stats.runs += 1;
      s.stats.reiseKm += 5;
    });
    await w.idle();
    if (weg === 'startet') await w.act(b, () => b.end());
    await w.idle();
    const soll = weg === 'startet' ? 157 : 150;
    const runs = weg === 'startet' ? 2 : 1;
    ok(stored().wallet === soll && stored().stats.runs === runs && b.save.wallet === soll, `${L}: Stream im Tab des alten Spiels (neuer Tab ${weg}) nicht genau einmal gebucht: ${stored().wallet} € (B ${b.save.wallet}), ${stored().stats.runs} Streams – erwartet ${soll} €, ${runs}`);
  }
  // … und der Zwischenstand des neuen Spiels trägt sein Zeichen (lk), auch nachdem er gespeichert und gelesen ist –
  // sonst gälte für jeden die Zeitregel, und ein Tab, der über 45 s pausiert, würde wieder gebucht (ZS6)
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(5, 50));
    await w.act(a, () => a.interim());
    ok(stored().pending && stored().pending.lk === 1, `${L}: Der Zwischenstand des neuen Spiels trägt kein Zeichen (lk): ${JSON.stringify(stored().pending)}`);
    await w.act(a, () => a.end());
    await finish(w, `${L}, Zeichen des Zwischenstands`);
  }
  // --- Durchsicht der Folge zu Audit 9 (17.12.2026, audit9/folge-review.md): je Befund ein fester Ablauf ---
  // #1/#5: Zurücksetzen gegen einen Schreibvorgang im selben Augenblick (der andere Tab kennt das Zurücksetzen noch nicht,
  // oder der zurücksetzende seinen Besuch nicht; oder beide setzen zurück): Das Zurücksetzen gilt – kein Minus, keine
  // alten Rekorde, kein altes Album, und was der andere dabei noch zum alten Stand schrieb, ist mit ihm fort. (Vorher
  // legte das Zusammenführen den alten Stand als Unterschied wieder darauf: Rekorde und Album kamen zurück, über einen
  // leeren Schlüssel −500 €.) Danach zählt alles wieder, einmal.
  for (const erst of ['zuruecksetzen', 'besuch', 'beide']) {
    const w = new Welt(mode);
    const a = await w.open('a');
    const b = await w.open('b');
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(500, 4000));
    await w.act(a, () => a.end());
    await w.act(b, () => b.besuchen('Hanau'));
    await w.act(a, () => a.folge('Hanau'));
    await w.act(b, () => b.tabs.write(() => Object.assign(b.save.best, { reise: 80000, earned: 300, viewers: 900 })));
    await w.act(b, () => b.kaufen('radar', 20));
    await w.idle();
    const vor = stored();
    ok(vor.wallet === 480 && vor.album.list.length === 1 && vor.best.reise === 80000 && vor.visits.Hanau === 1, `${L}: Zurücksetzen (${erst}): Der Stand davor stimmt nicht – der Fall prüft nichts`);
    if (erst === 'zuruecksetzen') {
      await w.act(a, () => a.zuruecksetzen());
      await w.act(b, () => b.besuchen('Fulda'), true);
    } else if (erst === 'besuch') {
      await w.act(b, () => b.besuchen('Fulda'));
      await w.act(a, () => a.zuruecksetzen(), true);
    } else {
      await w.act(a, () => a.zuruecksetzen());
      await w.act(b, () => b.zuruecksetzen(), true);
    }
    w.vergessen();
    await w.idle();
    const s = stored();
    const leer = (v) => !Object.keys(v).length;
    ok(s.wallet === 0 && s.stats.runs === 0 && s.stats.reiseKm === 0 && leer(s.visits) && leer(s.upgrades) && !s.album.list.length && s.album.n === 0 && s.best.reise === 0 && s.best.earned === 0 && s.best.viewers === 0 && !s.settled.length && leer(s.stamm), `${L}: Zurücksetzen (${erst}) im selben Augenblick wie ein Schreibvorgang: Im Speicher steht ${JSON.stringify({ wallet: s.wallet, stats: s.stats, visits: s.visits, upgrades: s.upgrades, album: s.album, best: s.best, settled: s.settled.length, stamm: s.stamm })}`);
    ok(a.save.wallet === 0 && b.save.wallet === 0 && leer(a.save.visits) && leer(b.save.visits) && a.save.era === s.era && b.save.era === s.era, `${L}: Zurücksetzen (${erst}): Die Seiten zeigen ${a.save.wallet}/${b.save.wallet} €, Besuche ${JSON.stringify(a.save.visits)}/${JSON.stringify(b.save.visits)}, Zeit ${a.save.era}/${b.save.era} statt ${s.era}`);
    await w.act(b, () => b.besuchen('Kassel'));
    await w.act(a, () => a.besuchen('Kassel'));
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(25, 300));
    await w.act(a, () => a.interim());
    await w.act(b, () => b.folge('Kassel'), true);
    await w.act(a, () => a.end());
    await w.idle();
    ok(stored().album.list.length === 1 && stored().album.list[0].p === 'Kassel', `${L}: Zurücksetzen (${erst}): Die Folge danach fehlt im Album (${JSON.stringify(stored().album)})`);
    await finish(w, `${L}, Zurücksetzen gegen einen Schreibvorgang (${erst})`);
  }
  // #1: Ein Stand des Spiels vor dieser Folge setzt zurück: Er löscht den Schlüssel und schreibt dann den neuen Stand,
  // ohne Buchführung. Ein Tab liest dazwischen den leeren Schlüssel und sieht nach, ohne zu schreiben (ein abgelehnter
  // Kauf), oder schreibt seinen Zwischenstand (ein Spielstand ohne Kennung, wie vor dem 16.12.) – danach gilt der neue
  // Stand ohne Minus (vorher: −500 € und −12 Streams, für immer), und der Stream, der dabei lief, zählt darin einmal.
  for (const dazwischen of ['nachsehen', 'zwischenstand']) {
    const w = new Welt(mode);
    const alt = altStand;
    w.box.set(SAVE_KEY, JSON.stringify(alt({ ...DEFAULT_SAVE, wallet: 500, stats: { ...DEFAULT_SAVE.stats, runs: 12 }, visits: { Hanau: 3 }, ...(dazwischen === 'nachsehen' ? { wid: 'alt-1' } : {}) })));
    const a = await w.open('a');
    const b = await w.open('b');
    await w.idle();
    if (dazwischen === 'zwischenstand') {
      await w.act(b, () => b.start());
      await w.act(b, () => b.drive(30, 100));
      await w.act(b, () => b.interim());
      await w.idle();
    }
    w.write(SAVE_KEY, null);
    await w.fresh(b, false);
    if (dazwischen === 'nachsehen') ok((await w.act(b, () => b.kaufen('weste', 9999), true)) === false, `${L}: leerer Schlüssel: Der Kauf über das Guthaben hinaus gelingt`);
    else await w.act(b, () => b.interim(), true);
    w.write(SAVE_KEY, JSON.stringify(alt({ ...DEFAULT_SAVE, wid: 'alt-2' })));
    w.vergessen();
    await w.idle();
    const s = stored();
    ok(s.wallet === 0 && s.stats.runs === 0 && !Object.keys(s.visits).length && a.save.wallet === 0 && b.save.wallet === 0, `${L}: leerer Schlüssel beim Zurücksetzen eines alten Stands (${dazwischen}): ${s.wallet} € (Seiten ${a.save.wallet}/${b.save.wallet}), ${s.stats.runs} Streams, Besuche ${JSON.stringify(s.visits)}`);
    // … und danach zählen zwei Besuche im selben Augenblick je einmal: Der Stand ohne Buchführung beginnt für beide Tabs
    // dieselbe Zeit des Spielstands (main/tabs.js annehmen) – ohne sie trüge keiner mehr nach, was ihm fehlt
    await w.act(a, () => a.besuchen('Hanau'));
    await w.act(b, () => b.besuchen('Fulda'), true);
    await w.idle();
    ok(stored().visits.Hanau === 1 && stored().visits.Fulda === 1, `${L}: nach dem Zurücksetzen eines alten Stands (${dazwischen}): zwei Besuche im selben Augenblick: ${JSON.stringify(stored().visits)}`);
    if (dazwischen === 'zwischenstand') {
      ok(b.game.open && s.pending && s.pending.tab === 'b', `${L}: leerer Schlüssel: Der laufende Stream hat keinen Zwischenstand mehr im neuen Stand (${JSON.stringify(s.pending)})`);
      await w.act(b, () => b.drive(7, 50));
      await w.act(b, () => b.end());
    }
    await finish(w, `${L}, leerer Schlüssel beim Zurücksetzen (${dazwischen})`);
  }
  // #6: Ein Stand des Spiels vor Audit 9 schreibt die Schreibkennung zurück, die er gelesen hat (und die Buchführung, die
  // er nicht kennt, unverändert): Seine Buchung gilt – auch wenn er dabei über einen Besuch dieses Tabs hinwegschrieb,
  // den er noch nicht kannte; den trägt dieser Tab nach. (Vorher galt derselbe Stand, weil dieselbe Kennung dastand: Der
  // Tab blieb bei 0 € und schrieb 0 € zurück.)
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    await w.act(a, () => a.besuchen('Hanau'));
    await w.idle();
    const altBucht = (t, geld) => w.write(SAVE_KEY, JSON.stringify({ ...t, wallet: t.wallet + geld, stats: { ...t.stats, runs: t.stats.runs + 1 } }));
    w.streams.push({ page: 'alt', since: 0, final: { money: 100, distance: 0, peakViewers: 0, naviReached: 0, crashes: 0 }, written: null });
    altBucht(JSON.parse(w.box.get(SAVE_KEY)), 100);
    await w.idle();
    await w.act(a, () => a.besuchen('Fulda'));
    await w.idle();
    let s = stored();
    ok(s.wallet === 100 && s.stats.runs === 1 && s.visits.Fulda === 1 && a.save.wallet === 100, `${L}: Schreibvorgang eines alten Stands mit derselben Kennung: ${s.wallet} € (Seite ${a.save.wallet}), ${s.stats.runs} Streams, Besuche ${JSON.stringify(s.visits)}`);
    // … und im selben Augenblick wie ein Besuch dieses Tabs, den er nicht kennt
    const t0 = JSON.parse(w.box.get(SAVE_KEY));
    await w.act(a, () => a.besuchen('Kassel'));
    w.streams.push({ page: 'alt', since: 1, final: { money: 30, distance: 0, peakViewers: 0, naviReached: 0, crashes: 0 }, written: null });
    altBucht(t0, 30);
    await w.idle();
    s = stored();
    ok(s.wallet === 130 && s.stats.runs === 2 && s.visits.Hanau === 1 && s.visits.Fulda === 1 && s.visits.Kassel === 1 && a.save.wallet === 130, `${L}: alter Stand schreibt über einen Besuch hinweg: ${s.wallet} € (Seite ${a.save.wallet}), ${s.stats.runs} Streams, Besuche ${JSON.stringify(s.visits)}`);
    await finish(w, `${L}, alter Stand schreibt mit derselben Kennung`);
  }
  // #3: drei Tabs über Kreuz (wie die Durchsicht, p2-drei) – A besucht Hanau (kauft), B im selben Augenblick Fulda
  // (kauft etwas anderes), A liest den Stand von B, C schreibt aus einer alten Kopie Kassel (kauft ein Drittes); A und B
  // lesen den von C, B schreibt zurück, dann A: Jeder Besuch zählt einmal, jeder Kauf einmal bezahlt. (Vorher legte A
  // auf den Stand von B, was A nur über C kannte, ein zweites Mal: Fulda zweimal, die Weste zweimal bezahlt.)
  for (const art of ['besuch', 'kauf']) {
    const w = new Welt(mode);
    const a = await w.open('a');
    const b = await w.open('b');
    const c = await w.open('c');
    await w.idle();
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(200, 300));
    await w.act(a, () => a.end());
    await w.idle();
    const tun = (p, ort, ding) => (art === 'besuch' ? p.besuchen(ort) : p.kaufen(ding, 30));
    await w.act(a, () => tun(a, 'Hanau', 'radar'));
    await w.act(b, () => tun(b, 'Fulda', 'weste'), true);
    await w.fresh(a);
    await w.act(c, () => tun(c, 'Kassel', 'boost'), true);
    await w.fresh(a);
    await w.fresh(b);
    await w.pass(b);
    await w.pass(a);
    await w.idle();
    const s = stored();
    const recht = art === 'besuch' ? s.visits.Hanau === 1 && s.visits.Fulda === 1 && s.visits.Kassel === 1 && s.wallet === 200 : s.upgrades.radar === 1 && s.upgrades.weste === 1 && s.upgrades.boost === 1 && s.wallet === 110;
    ok(recht && s.stats.runs === 1, `${L}: drei Tabs über Kreuz (${art}): Besuche ${JSON.stringify(s.visits)}, Käufe ${JSON.stringify(s.upgrades)}, ${s.wallet} €, ${s.stats.runs} Streams`);
    for (const p of [a, b, c]) ok(JSON.stringify(p.save.visits) === JSON.stringify(s.visits) && JSON.stringify(p.save.upgrades) === JSON.stringify(s.upgrades) && p.save.wallet === s.wallet, `${L}: drei Tabs über Kreuz (${art}): Seite ${p.name} zeigt ${p.save.wallet} €, ${JSON.stringify(p.save.visits)}, ${JSON.stringify(p.save.upgrades)}`);
    await finish(w, `${L}, drei Tabs über Kreuz (${art})`);
  }
  // #4: A rechnet ab und kauft, B schreibt im selben Augenblick aus einer alten Kopie darüber, A liest das – und wird
  // geschlossen, eingefroren oder geht in den bfcache und wird verworfen, bevor sein Zeitgeber zurückschreibt: Buchung und
  // Kauf bleiben (vorher: 0 € und 0 Streams; ohne offenen Stream schrieb beim Verlassen niemand zurück)
  for (const weg of ['zu', 'eingefroren', 'bfcache']) {
    const w = new Welt(mode);
    const a = await w.open('a');
    const b = await w.open('b');
    await w.idle();
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(40, 100));
    await w.act(a, () => a.end());
    await w.act(a, () => a.kaufen('radar', 15));
    await w.act(b, () => b.einstellen(mulberry32(1)), true);
    await w.fresh(a);
    ok(a.tabs.owe && a.tasks.some((t) => t.kind === 'timer'), `${L}: verlassen vor dem Zurückschreiben (${weg}): A schuldet nichts – der Fall prüft nichts`);
    if (weg === 'zu') await w.close(a);
    else if (weg === 'eingefroren') {
      await w.freeze(a);
      w.kill(a);
    } else {
      await w.cacheIn(a);
      w.kill(a);
    }
    await w.idle();
    const s = stored();
    ok(s.wallet === 25 && s.stats.runs === 1 && s.upgrades.radar === 1, `${L}: verlassen vor dem Zurückschreiben (${weg}): ${s.wallet} € statt 25, ${s.stats.runs} Streams, Käufe ${JSON.stringify(s.upgrades)}`);
    await finish(w, `${L}, verlassen vor dem Zurückschreiben (${weg})`);
  }
  // #7: Ein Besuch (tabs.write mitten in game.update) liest den neueren Stream eines anderen Tabs, dessen storage-Ereignis
  // noch nicht da ist: Der Stream hier endet erst mit dem Ereignis (sync), nicht mitten im Rückruf des Spiels
  {
    const w = new Welt(mode);
    const a = await w.open('a');
    const b = await w.open('b');
    await w.idle();
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(30, 60));
    await w.act(a, () => a.interim());
    await w.act(b, () => b.start());
    await w.act(b, () => b.drive(2, 5));
    await w.act(b, () => b.interim());
    await w.zeit();
    ok(a.tasks.some((t) => t.kind === 'storage'), `${L}: Rückruf: Das storage-Ereignis ist schon da – der Fall prüft nichts`);
    await w.run(a, () => a.besuchen('Hanau'));
    ok(a.game.open, `${L}: Ein Besuch (tabs.write) beendet den Stream mitten im Rückruf des Spiels`);
    await w.idle();
    ok(!a.game.open && b.game.open, `${L}: Rückruf: Nach dem storage-Ereignis läuft A ${a.game.open ? 'weiter' : 'nicht mehr'}, B ${b.game.open ? 'läuft' : 'nicht mehr'}`);
    await w.act(b, () => b.end());
    await finish(w, `${L}, Schreibvorgang im Rückruf des Spiels`);
  }
  // #2: Die Liste der Buchungen (settled) ist voll von Teilbuchungen, die nie fertig werden (achtmal F5 mitten im
  // Stream) – A rechnet ab, und B bucht im selben Augenblick den Zwischenstand von A (Regel 1): Der Stream zählt einmal
  // (vorher fiel die fertige Buchung als erste aus der vollen Liste: +90 € und 2 Streams statt +50 € und 1)
  {
    const w = new Welt(mode);
    let a = await w.open('a0');
    for (let i = 1; i <= 8; i++) {
      await w.act(a, () => a.start());
      await w.act(a, () => a.drive(5, 10));
      await w.act(a, () => a.interim());
      a = await w.reload(a, 'a' + i);
      await w.idle();
    }
    const b = await w.open('b');
    await w.idle();
    ok(stored().wallet === 40 && stored().stats.runs === 8 && stored().settled.filter((e) => !e.fin).length >= 8, `${L}: volle Liste: ${stored().wallet} € und ${stored().settled.length} Buchungen davor – der Fall prüft nichts`);
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(50, 100));
    await w.act(a, () => a.interim());
    await w.act(b, () => b.start());
    await w.act(a, () => a.end(), true);
    await w.act(b, () => b.interim(), true);
    await w.idle();
    const s = stored();
    ok(s.wallet === 90 && s.stats.runs === 9, `${L}: volle Liste, Abrechnung gegen Regel 1 im selben Augenblick: ${s.wallet} € statt 90, ${s.stats.runs} Streams statt 9`);
    await w.act(b, () => b.end());
    await finish(w, `${L}, volle Liste der Buchungen`);
  }
  // Ein Tab schrieb seinen Zwischenstand aus einer alten Kopie über den eines neueren Streams (sein älterer läuft weiter);
  // der neuere liest das und schreibt einen Besuch, bevor sein Zeitgeber zurückschreibt – dann stürzt er ab: Sein
  // Zwischenstand kommt vorher noch zurück (der Besuch schrieb ihn nicht, er schuldet ihn weiter: ownOwe), und jeder
  // Stream zählt einmal
  {
    const w = new Welt(mode);
    const b = await w.open('b');
    const a = await w.open('a');
    await w.idle();
    await w.act(b, () => b.start());
    await w.act(b, () => b.drive(10, 100));
    await w.act(b, () => b.interim());
    await w.idle();
    await w.act(a, () => a.start());
    await w.act(a, () => a.drive(20, 200));
    await w.act(a, () => a.interim());
    await w.act(b, () => b.drive(1, 10), true);
    await w.act(b, () => b.interim(), true);
    await w.act(a, () => a.besuchen('Hanau'));
    ok(stored().pending && stored().pending.tab === 'b' && a.game.open, `${L}: Besuch vor dem Zurückschreiben: Im Speicher steht ${JSON.stringify(stored().pending)} – der Fall prüft nichts`);
    await w.crash(a);
    await w.idle();
    ok(!b.game.open, `${L}: Besuch vor dem Zurückschreiben, Absturz: Der ältere Stream läuft weiter – der Zwischenstand des neueren kam nicht zurück`);
    await finish(w, `${L}, überschriebener Zwischenstand, Besuch, Absturz`);
  }
  // Die Buchführung wächst nicht mit jedem Tab, der je offen war (jedes Neuladen ist ein neuer Tab): Der Eintrag eines
  // Tabs fällt, wenn er VV_SPAN Schreibvorgänge lang nichts geändert hat
  if (mode === null) {
    const w = new Welt(mode);
    const n = VV_SPAN + 40;
    for (let i = 0; i < n; i++) {
      const p = await w.open('t' + i);
      await w.act(p, () => p.besuchen('Hanau'));
      await w.close(p);
    }
    const s = stored();
    ok(Object.keys(s.vv).length <= VV_SPAN + 1 && s.visits.Hanau === n, `${L}: nach ${n} Tabs nacheinander: ${Object.keys(s.vv).length} Einträge in der Buchführung (höchstens ${VV_SPAN + 1}), ${s.visits.Hanau} Besuche`);
  }

  // --- Zweite Durchsicht der Folge (17.12.2026, audit9/folge-review2.md): je Befund ein fester Ablauf ---
  // Befund 1: A setzt zurück. C streamt, weiß es schon und besucht Hanau; B weiß es noch nicht und schreibt aus seiner
  // alten Kopie (den Zwischenstand seines neueren Streams, oder einen Besuch in Kassel). C liest das und schreibt noch
  // einmal, bevor A zurückschreibt – oder geht zu, oder B stirbt gleich nach seinem Schreibvorgang. Was C seit dem
  // Zurücksetzen getan hat, bleibt: sein Stream ganz, sein Besuch; der Stream von B zählt mit seinem letzten
  // Zwischenstand, auch wenn B ihn nie wieder schreibt (Regel 1 und 3); sein Besuch aus der alten Kopie ist mit dem
  // Zurücksetzen fort (Gegenstück: B kannte das Zurücksetzen schon, dann zählt er). Vorher übernahm C den überholten Stand,
  // legte, was er seither getan hatte, als Änderung einer anderen Zeit beiseite, und es war fort – der Besuch, ein ganzer
  // Stream (in allen zwölf Abläufen der Durchsicht).
  for (const art of ['endet', 'besuch', 'zu', 'stirbt']) {
    for (const kennt of [false, true]) {
      const was = `${L}: Zurücksetzen, dann schreibt ein Tab aus seiner alten Kopie (${art === 'stirbt' ? 'B stirbt gleich danach' : 'C ' + art}${kennt ? ', B kennt es schon' : ''})`;
      const neuer = art === 'endet' || art === 'stirbt';
      const w = new Welt(mode);
      const a = await w.open('a');
      const b = await w.open('b');
      const c = await w.open('c');
      await w.idle();
      await w.act(c, () => c.start());
      await w.act(c, () => c.drive(100, 500));
      await w.act(c, () => c.interim());
      await w.idle();
      if (neuer) {
        // B startet einen neueren Stream (noch ohne Zwischenstand), alle wissen es
        w.clock += 1000;
        await w.act(b, () => b.start());
        await w.act(b, () => b.einstellen(mulberry32(7)));
        await w.idle();
      }
      const alt = stored().era;
      // A setzt zurück; C und A wissen es, B noch nicht (sein Hauptfaden ist beschäftigt) – außer im Gegenstück
      await w.act(a, () => a.zuruecksetzen());
      w.vergessen();
      await w.fresh(c);
      await w.act(c, () => c.besuchen('Hanau'));
      await w.fresh(a);
      if (kennt) await w.fresh(b);
      // B schreibt: den Zwischenstand seines Streams (Regel 1 bucht vorher den von C) oder einen Besuch
      if (neuer) {
        await w.act(b, () => b.drive(20, 100), true);
        await w.act(b, () => b.interim(), true);
      } else {
        await w.act(b, () => b.besuchen('Kassel'), true);
        // (aus der alten Kopie: mit dem Zurücksetzen fort)
        if (!kennt) delete w.besuche.Kassel;
      }
      if (!kennt) ok(stored().era === alt && c.save.era !== alt, `${was}: Im Speicher steht kein Stand der alten Zeit – der Fall prüft nichts`);
      // C liest ihn (der Stream von B ist neuer: C endet hier und rechnet ab), und B stirbt jetzt oder lebt weiter
      await w.fresh(c);
      if (art === 'stirbt') w.kill(b);
      if (art === 'zu') {
        await w.act(c, () => c.end());
        await w.run(c, () => c.pagehide(false));
        w.kill(c);
      } else {
        if (art === 'besuch') await w.act(c, () => c.drive(5, 5));
        await w.act(c, () => c.interim());
      }
      await w.fresh(a);
      await w.idle();
      if (!b.dead && b.game && b.game.open) {
        await w.act(b, () => b.drive(10, 10));
        await w.act(b, () => b.end());
      }
      if (c.game && c.game.open) await w.act(c, () => c.end());
      await w.idle();
      // (finish: alle Seiten zu, eine neue bucht, was liegen blieb – jeder Stream, Besuch und Stammgast genau einmal)
      await finish(w, was);
      const s = stored();
      const streams = [c.game.rec.final, ...(neuer ? [b.game.rec.final || b.game.rec.written] : [])];
      const soll = {
        wallet: streams.reduce((x, r) => x + r.money, 0),
        runs: streams.length,
        km: streams.reduce((x, r) => x + r.distance, 0) / 1000,
        visits: { Hanau: 1, ...(!neuer && kennt ? { Kassel: 1 } : {}) },
      };
      const ist = { wallet: s.wallet, runs: s.stats.runs, km: s.stats.reiseKm, visits: s.visits };
      ok(near(ist.wallet, soll.wallet) && ist.runs === soll.runs && near(ist.km, soll.km) && JSON.stringify(ist.visits) === JSON.stringify(soll.visits), `${was}: Im Speicher ${JSON.stringify(ist)} statt ${JSON.stringify(soll)}`);
      ok(s.era !== alt, `${was}: Am Ende steht ein Stand der alten Zeit da`);
    }
  }
  // Befund 2: Ein Stand des Spiels von vor dem 17.12.2026 setzt einen langen Spielstand zurück – sein neuer Stand hat
  // keine Buchführung, n beginnt wieder bei 0. Danach besucht A Hanau und B im selben Augenblick Fulda: Beide zählen.
  // (Vorher vergaß A jede neue Änderung, sobald er sie schrieb – er hatte ein n über VV_SPAN gesehen –, und konnte sie
  // nicht mehr nachtragen. Gegenstück: derselbe Ablauf ohne das Zurücksetzen.)
  for (const zurueck of [true, false]) {
    const was = `${L}: ${VV_SPAN + 6} Schreibvorgänge, ${zurueck ? 'dann setzt ein alter Stand des Spiels zurück' : 'ohne Zurücksetzen'}, dann zwei Besuche im selben Augenblick`;
    const w = new Welt(mode);
    const a = await w.open('a');
    const b = await w.open('b');
    await w.idle();
    for (let i = 0; i < VV_SPAN + 6; i++) await w.act(a, () => a.besuchen('Ort' + (i % 5)));
    await w.idle();
    ok(a.tabs.maxN > VV_SPAN, `${was}: A hat kein n über ${VV_SPAN} gesehen (${a.tabs.maxN}) – der Fall prüft nichts`);
    if (zurueck) {
      w.write(SAVE_KEY, null);
      w.write(SAVE_KEY, JSON.stringify(altStand({ ...DEFAULT_SAVE, wid: 'alt-zurueck' })));
      w.vergessen();
      await w.idle();
      ok(stored().n === 0 && !Object.keys(stored().visits).length, `${was}: Der alte Stand setzt nicht zurück – der Fall prüft nichts`);
    }
    await w.act(a, () => a.besuchen('Hanau'));
    await w.act(b, () => b.besuchen('Fulda'), true);
    await w.idle();
    const s = stored();
    ok(s.visits.Hanau === 1 && s.visits.Fulda === 1, `${was}: Hanau ${s.visits.Hanau}, Fulda ${s.visits.Fulda} statt je 1`);
    await finish(w, was);
  }
  // Wenn nur das Lesen gesperrt ist, darf A den neueren Stand von B nicht durch die eigene Kopie ersetzen.
  // Sobald A wieder lesen kann, müssen die Besuche beider Seiten genau einmal dastehen (#540).
  for (const anzahl of [1, 3, 30]) {
    const was = `${L}: Lesen gesperrt bei ${anzahl} Schreibversuchen`;
    const w = new Welt(mode);
    const a = await w.open('a');
    ok(w.box.has(SAVE_KEY) && !a.tabs.failed && !speicherFehlt(), `${was}: Schon der erste Start bei leerem Speicher scheitert`);
    const b = await w.open('b');
    await w.idle();
    await w.run(b, () => b.besuchen('Fulda'));
    await w.zeit();
    w.kill(b);
    const vorher = w.seq;
    const lesen = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => {
      if (k === SAVE_KEY && w.current === a) throw Object.assign(new Error('Lesen gesperrt'), { name: 'SecurityError' });
      return lesen(k);
    };
    for (let i = 0; i < anzahl; i++) await w.run(a, () => a.besuchen('Hanau'));
    globalThis.localStorage.getItem = lesen;
    ok(w.seq === vorher && stored().visits.Fulda === 1, `${was}: A schreibt, ohne den Besuch von B gelesen zu haben`);
    ok(a.tabs.failed && speicherFehlt() && a.save.visits.Hanau === anzahl, `${was}: Hinweis oder Besuche der Seite fehlen`);
    await w.run(a, () => a.besuchen('Hanau'));
    const s = stored();
    ok(s.visits.Fulda === 1 && s.visits.Hanau === anzahl + 1 && !a.tabs.failed && !speicherFehlt(), `${was}: Nach Freigabe ${JSON.stringify(s.visits)}, Hinweis ${speicherFehlt()}`);
    await finish(w, was);
  }
  // Befund 3: Ein Besuch kommt nicht in den Speicher (voll oder gesperrt); danach nimmt er wieder an, und die Seite geht
  // ohne offenen Stream zu oder wird eingefroren: Beim Verlassen schreibt sie ihn. (Vorher schrieb sie ohne Stream nur,
  // was dem Stand im Speicher fehlte, seit ein anderer darüber geschrieben hatte – nicht, was nie hineinkam. Gegenstück:
  // mit offenem Stream.)
  // (Audit 11, Befund B1, 19.12.2026: Solange Speichern scheitert, steht der Hinweis am Rand – speicherhinweis.js –, und
  // er geht, sobald ein Schreibvorgang wieder durchkommt; der bringt mit, was vorher nicht in den Speicher kam. Vorher
  // lief alles still weiter. Variante „nächster Schreibvorgang“: die Seite bleibt offen und schreibt etwas Neues.)
  for (const [weg, stream] of [['zu', false], ['eingefroren', false], ['zu, Stream offen', true], ['nächster Schreibvorgang', false], ['nächster Zwischenstand', true]]) {
    const was = `${L}: Speicher voll, dann wieder frei, dann ${weg}`;
    const w = new Welt(mode);
    const setItem = globalThis.localStorage.setItem;
    globalThis.localStorage.setItem = (k, v) => {
      if (w.current && w.current.voll) throw Object.assign(new Error('Speicher voll'), { name: 'QuotaExceededError' });
      return setItem(k, v);
    };
    const a = await w.open('a');
    await w.idle();
    if (stream) await w.act(a, () => a.start());
    a.voll = true;
    await w.act(a, () => a.besuchen('Hanau'));
    ok(!stored().visits.Hanau && a.tabs.log.some((d) => d.n === undefined), `${was}: Der Besuch kam doch in den Speicher – der Fall prüft nichts`);
    ok(a.tabs.failed === true && speicherFehlt() === true && a.save.visits.Hanau === 1, `${was}: Speichern scheitert still (failed ${a.tabs.failed}, Hinweis ${speicherFehlt()}, Besuch im Spielstand der Seite ${a.save.visits.Hanau})`);
    a.voll = false;
    if (weg === 'nächster Schreibvorgang' || weg === 'nächster Zwischenstand') {
      if (weg === 'nächster Schreibvorgang') await w.act(a, () => a.besuchen('Fulda'));
      else await w.act(a, () => a.interim());
      ok(stored().visits.Hanau === 1 && (weg !== 'nächster Schreibvorgang' || stored().visits.Fulda === 1) && a.tabs.failed === false && speicherFehlt() === false, `${was}: ${JSON.stringify(stored().visits)}, failed ${a.tabs.failed}, Hinweis ${speicherFehlt()} – der Besuch aus der vollen Zeit fehlt oder der Hinweis bleibt`);
      await w.close(a);
    } else if (weg === 'eingefroren') {
      await w.freeze(a);
      w.kill(a);
    } else await w.close(a);
    ok(stored().visits.Hanau === 1, `${was}: Hanau ${stored().visits.Hanau || 0} statt 1, nachdem die Seite endete`);
    await finish(w, was);
  }
}

// --- 2. Zufallsabläufe ------------------------------------------------------------------------------------------------
const RUNS = Number(process.env.TABS_LAEUFE) || 300;
// so viele Schreibvorgänge anderer Tabs verpasst eine Seite höchstens (nachfuehren), und mit so vielen handelt sie
// auch einmal, ohne sie zu kennen
const RUECK = 3;
let actions = 0;
for (const mode of MODES) {
  for (let seed = 1; seed <= RUNS; seed++) {
    // (zum Nachstellen eines Ablaufs: TABS_NUR=ohne:44 oder halten:30 oder frei:29)
    if (process.env.TABS_NUR && process.env.TABS_NUR !== `${mode || 'ohne'}:${seed}`) continue;
    const rnd = mulberry32(seed * 7919 + (mode === 'halten' ? 1 : mode === 'frei' ? 2 : mode === 'verweigert' ? 4 : 3));
    const w = new Welt(mode);
    // jeder zweite Ablauf: storage-Ereignisse kommen nur in den Aufgaben an, auch nach Handlungen des Spielers
    w.lag = seed % 2 === 0;
    // jeder dritte: settled ist schon voll – Teilbuchungen von Tabs, die mitten im Stream endeten (F5, Absturz: Sie
    // werden nie fertig), und fertig gebuchte Streams
    if (seed % 3 === 0) {
      const alt = (i, fin) => ({ tab: `alt${i}`, since: 1_700_000_000_000 + i, money: 1, distance: 1, naviReached: 0, crashes: 0, at: 1_700_000_000_000 + i, ...(fin ? { fin: true } : {}) });
      w.box.set(SAVE_KEY, JSON.stringify({ ...DEFAULT_SAVE, settled: [...Array.from({ length: 8 }, (_, i) => alt(i, false)), ...Array.from({ length: 8 }, (_, i) => alt(i + 8, true))] }));
    }
    const log = [];
    let n = 0;
    const live = () => [...w.pages].filter((p) => !p.frozen && !p.cached);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const steps = 25 + Math.floor(rnd() * 40);
    // eine Handlung des Spielers in Seite q (Kauf, Besuch, Einstellung, Start, Zwischenstand, Ende): Ergebnis ihr Name
    const handlung = (q) => {
      const x = rnd();
      if (x < 0.25) {
        const preis = 5 + Math.floor(rnd() * 56);
        const id = pick(['radar', 'weste', 'boost']);
        return [`${q.name} kauft ${id} für ${preis} €`, () => q.kaufen(id, preis)];
      }
      if (x < 0.45) {
        const ort = pick(['Hanau', 'Fulda', 'Kassel']);
        return [`${q.name} besucht ${ort}`, () => q.besuchen(ort)];
      }
      if (x < 0.55) return [`${q.name} stellt ein`, () => q.einstellen(rnd)];
      if (x < 0.7) return [`${q.name} startet`, () => q.start()];
      if (x < 0.9) {
        const m = Math.floor(rnd() * 90) - 30;
        const d = Math.floor(rnd() * 400);
        return [`${q.name} fährt, Zwischenstand`, () => (q.drive(m, d, rnd), q.interim())];
      }
      return [`${q.name} beendet`, () => q.end()];
    };
    for (let i = 0; i < steps; i++) {
      w.clock += 1 + Math.floor(rnd() * 3000);
      const r = rnd();
      const p = pick(live());
      const all = [...w.pages];
      let what;
      if (p && rnd() < 0.3) {
        const b = pick(live().filter((q) => q !== p));
        const verpasst = p.tasks.filter((t) => t.kind === 'ipc').length;
        if (verpasst && rnd() < 0.3) {
          // p handelt mit ihrer alten Kopie: Ihr fehlen bis zu RUECK Schreibvorgänge anderer Tabs (nicht nur einer)
          const [was, fn] = handlung(p);
          what = `${was} (kennt ${verpasst} nicht)`;
          await w.act(p, fn, true);
        } else if (!b || rnd() < 0.4) {
          const [was, fn] = handlung(p);
          what = was;
          await w.act(p, fn);
        } else {
          // zwei Seiten im selben Augenblick: b kennt die Schreibvorgänge von p noch nicht (ihre Nachricht ist unterwegs)
          await w.fresh(b, !w.lag);
          const [was1, fn1] = handlung(p);
          const [was2, fn2] = handlung(b);
          what = `zugleich: ${was1} | ${was2}`;
          await w.act(p, fn1);
          await w.act(b, fn2, true);
        }
      } else if (!w.pages.size || (r < 0.08 && w.pages.size < 4)) {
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
        await w.freeze(p);
      } else if (r < 0.75 && all.some((q) => q.frozen)) {
        const q = pick(all.filter((x) => x.frozen));
        what = `${q.name} taut auf`;
        await w.thaw(q);
      } else if (r < 0.78) {
        const q = pick(all);
        what = `${q.name} stürzt ab`;
        await w.crash(q);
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
      await w.nachfuehren(RUECK);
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

// --- 2b. Zufallsabläufe mit Zurücksetzen (zweite Durchsicht der Folge, 17.12.2026) -------------------------------------
// Bis zu vier Tabs: Geschenke ins Guthaben (für eine Buchung), Käufe, Besuche, Folgen im Album, Einstellungen und
// Zurücksetzen, auch im selben Augenblick und aus alten Kopien; dazu öffnen, schließen, neu laden, abstürzen, einfrieren
// und auftauen, bfcache. Am Ende zählt jede Handlung genau dann, wenn die Seite gleich nach ihrem Schreibvorgang in der
// Zeit des Spielstands war, die am Ende gilt – was sie in einer älteren tat, ist mit dem Zurücksetzen fort. Jeder vierte
// Ablauf auch mit Streams (dann ohne Prüfung des Guthabens: Ein Stream, der über ein Zurücksetzen läuft, bucht ganz in
// den neuen Stand). Grenze: Zwei Folgen mit derselben Nummer – ein Tab nahm sie, während ein anderer seine nachtrug –
// zählen einmal (PRUEFEN.md).
const RESETS = Number(process.env.TABS_RESETS) || 150;
let resetLaeufe = 0;
for (const mode of MODES) {
  for (let seed = 1; seed <= RESETS; seed++) {
    if (process.env.TABS_NUR && process.env.TABS_NUR !== `z:${mode || 'ohne'}:${seed}`) continue;
    const rnd = mulberry32(seed * 7907 + (mode === 'halten' ? 1 : mode === 'frei' ? 2 : mode === 'verweigert' ? 4 : 3));
    const w = new Welt(mode);
    w.lag = seed % 2 === 0;
    const tabs = 2 + (seed % 3);
    const streams = seed % 4 === 0;
    const items = [];
    const log = [];
    let n = 0;
    const live = () => [...w.pages].filter((p) => !p.frozen && !p.cached);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    // (die Zeit des Spielstands, in der die Seite gleich nach ihrem Schreibvorgang ist)
    const merke = (q, kind, v) => items.push({ era: q.save.era, kind, v });
    const handlung = (q, allein) => {
      const x = rnd();
      if (x < 0.06) return [`${q.name} setzt zurück`, () => q.zuruecksetzen()];
      if (x < 0.3) {
        const g = 10 + Math.floor(rnd() * 90);
        return [`${q.name} bekommt ${g} €`, () => (q.tabs.write(() => (q.save.wallet = Math.round((q.save.wallet + g) * 100) / 100)), merke(q, 'geld', g))];
      }
      if (x < 0.45) {
        const preis = 5 + Math.floor(rnd() * 40);
        const id = pick(['radar', 'weste', 'boost']);
        return [`${q.name} kauft ${id} für ${preis} €`, () => q.kaufen(id, preis) && merke(q, 'kauf', { id, preis })];
      }
      if (x < 0.65) {
        const ort = pick(['Hanau', 'Fulda', 'Kassel']);
        return [`${q.name} besucht ${ort}`, () => (q.besuchen(ort), merke(q, 'besuch', ort))];
      }
      if (streams && x < 0.75) {
        const y = rnd();
        if (y < 0.3) return [`${q.name} startet`, () => q.start()];
        if (y < 0.85) return [`${q.name} fährt, Zwischenstand`, () => (q.drive(Math.floor(rnd() * 90) - 30, Math.floor(rnd() * 400), rnd), q.interim())];
        return [`${q.name} beendet`, () => q.end()];
      }
      // (die Folge ändert den Spielstand vor dem Schreiben, wie im Spiel: Sie gehört in die Zeit, die die Seite dann hat)
      if (allein && x < 0.8) {
        return [
          `${q.name} Folge`,
          () => {
            const era = q.save.era;
            const nr = q.save.album.n + 1;
            q.folge(q.name);
            items.push({ era, kind: 'folge', v: nr, ort: q.name });
          },
        ];
      }
      return [`${q.name} stellt ein`, () => q.einstellen(rnd)];
    };
    const steps = 25 + Math.floor(rnd() * 45);
    for (let i = 0; i < steps; i++) {
      w.clock += 1 + Math.floor(rnd() * 3000);
      const r = rnd();
      const p = pick(live());
      const all = [...w.pages];
      let what;
      if (p && rnd() < 0.45) {
        const andere = live().filter((q) => q !== p);
        const verpasst = p.tasks.filter((t) => t.kind === 'ipc').length;
        if (verpasst && rnd() < 0.5) {
          const [was, fn] = handlung(p, false);
          what = `${was} (kennt ${verpasst} nicht)`;
          await w.act(p, fn, true);
        } else if (!andere.length || rnd() < 0.35) {
          const [was, fn] = handlung(p, true);
          what = was;
          // (eine Folge kommt von einer Seite, die ihre storage-Ereignisse gelesen hat: der streamende Tab)
          if (was.endsWith('Folge')) await w.fresh(p, true);
          await w.act(p, fn);
        } else {
          // bis zu drei Seiten im selben Augenblick
          const k = 1 + Math.floor(rnd() * Math.min(andere.length, tabs - 1));
          const gruppe = [p];
          const rest = [...andere];
          while (gruppe.length < k + 1 && rest.length) gruppe.push(rest.splice(Math.floor(rnd() * rest.length), 1)[0]);
          for (const q of gruppe) await w.fresh(q, !w.lag);
          const acts = gruppe.map((q) => handlung(q, false));
          what = `zugleich: ${acts.map((x) => x[0]).join(' | ')}`;
          for (const [j, q] of gruppe.entries()) await w.act(q, acts[j][1], true);
        }
      } else if (!w.pages.size || (r < 0.1 && w.pages.size < tabs)) {
        what = 'öffnen';
        await w.open('t' + ++n);
      } else if (r < 0.4) {
        what = 'Aufgaben';
        for (let k = 1 + Math.floor(rnd() * 4); k > 0; k--) await w.step(rnd);
      } else if (!p) {
        what = 'warten';
      } else if (r < 0.5) {
        what = `${p.name} friert ein`;
        await w.freeze(p);
      } else if (r < 0.58 && all.some((q) => q.frozen)) {
        const q = pick(all.filter((x) => x.frozen));
        what = `${q.name} taut auf`;
        await w.thaw(q);
      } else if (r < 0.62) {
        const q = pick(all);
        what = `${q.name} stürzt ab`;
        await w.crash(q);
      } else if (r < 0.66) {
        what = `${p.name} geht zu`;
        await w.close(p);
      } else if (r < 0.72) {
        what = `${p.name} lädt neu`;
        await w.reload(p, 't' + ++n);
      } else if (r < 0.77) {
        what = `${p.name} in den bfcache`;
        await w.cacheIn(p);
      } else if (r < 0.84 && all.some((q) => q.cached)) {
        const q = pick(all.filter((x) => x.cached));
        what = `${q.name} aus dem bfcache ${rnd() < 0.7 ? 'zurück' : 'verworfen'}`;
        if (what.endsWith('zurück')) await w.cacheOut(q);
        else w.kill(q);
      } else {
        what = 'Aufgaben*';
        await w.step(rnd);
      }
      await w.nachfuehren(RUECK);
      log.push(what);
      if (process.env.TABS_SPUR) {
        const st = stored();
        console.error(`   ${what} → Zeit ${String(st.era).slice(-4)}, ${st.wallet} €, Besuche ${JSON.stringify(st.visits)}, Käufe ${JSON.stringify(st.upgrades)}, Album ${st.album.list.length} | ${[...w.pages].map((q) => q.name + ':' + String(q.save.era).slice(-4) + (q.frozen ? ' eingefroren' : q.cached ? ' bfcache' : '')).join(' ')}`);
      }
    }
    for (const p of [...w.pages]) {
      if (p.frozen || p.cached || rnd() < 0.3) await w.crash(p);
      else await w.close(p);
    }
    await w.open('zuletzt');
    await w.idle(rnd);
    const s = stored();
    const soll = { wallet: 0, visits: {}, upgrades: {}, album: 0, orte: {} };
    const nummern = new Set();
    for (const it of items.filter((x) => x.era === s.era)) {
      if (it.kind === 'geld') soll.wallet += it.v;
      if (it.kind === 'kauf') {
        soll.wallet -= it.v.preis;
        soll.upgrades[it.v.id] = (soll.upgrades[it.v.id] || 0) + 1;
      }
      if (it.kind === 'besuch') soll.visits[it.v] = (soll.visits[it.v] || 0) + 1;
      if (it.kind === 'folge') {
        nummern.add(it.v);
        // (die Zusammenfassung des Albums zählt jede Folge, die eine Seite aufnahm, genau einmal – auch die beiden, die
        // dieselbe Nummer bekamen und von denen die Liste eine behält: Audit 11, Befund L1)
        soll.orte[it.ort] = (soll.orte[it.ort] || 0) + 1;
      }
    }
    soll.wallet = Math.round(soll.wallet * 100) / 100;
    soll.album = nummern.size;
    const sortiert = (o) => JSON.stringify(Object.entries(o).filter(([, v]) => v).sort());
    const ist = { wallet: s.wallet, visits: s.visits, upgrades: s.upgrades, album: s.album.list.length, orte: s.album.orte };
    const recht = (streams || near(ist.wallet, soll.wallet)) && sortiert(ist.visits) === sortiert(soll.visits) && sortiert(ist.upgrades) === sortiert(soll.upgrades) && ist.album === soll.album && sortiert(ist.orte) === sortiert(soll.orte) && sortiert(s.album.ziele) === sortiert(soll.orte) && sortiert(s.album.z) === sortiert(nummern.size || Object.keys(soll.orte).length ? { an: Object.values(soll.orte).reduce((x, y) => x + y, 0) } : {});
    const was = `${label(mode)}, Zufallsablauf mit Zurücksetzen ${seed} (bis ${tabs} Tabs${streams ? ', mit Streams' : ''}${w.lag ? ', Ereignisse verspätet' : ''})`;
    ok(recht, `${was}: Im Speicher ${JSON.stringify(ist)} statt ${JSON.stringify(soll)}`);
    ok(!w.errors.length, `${was}: Fehler ${w.errors.map((x) => x.message).join(' | ')}`);
    if (!recht) {
      console.error(`  Ablauf: ${log.join(' · ')}`);
      if (fails > 40) break;
    }
    resetLaeufe++;
  }
}
console.log(`Zufallsabläufe mit Zurücksetzen: ${resetLaeufe}`);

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

// --- 3b. Laden: main.js schreibt, bevor das Spiel steht ---------------------------------------------------------------
// main.js baut Tabs und schreibt gleich (recover, Megafon, Startort) – das Spiel, sein Zustand und streamOpen gibt es da
// noch nicht (const weiter unten: im Modul ein ReferenceError, im Bundle „… is not a function“, und die Seite lädt nie).
// Bis dahin ruft Tabs keinen Haken, was auch im Speicher steht. (Folge zu Audit 9, 17.12.2026: store fragte open(), um
// ownOwe zu löschen – die Browser-Probe fand es: „jue is not a function“ beim Laden)
for (const locks of ['halten', null]) {
  const lagen = [
    ['leer', null],
    ['Stand ohne Zwischenstand', { ...DEFAULT_SAVE, wallet: 12 }],
    ['eigener alter Zwischenstand (gone)', { ...DEFAULT_SAVE, pending: { money: 5, distance: 50, peakViewers: 1, naviReached: 0, crashes: 0, tab: 'weg', at: 1, since: 1, gone: true } }],
    ['Zwischenstand eines laufenden Tabs', { ...DEFAULT_SAVE, pending: { money: 7, distance: 70, peakViewers: 1, naviReached: 0, crashes: 0, tab: 'lebt', at: 1_797_000_000_000, since: 1 } }],
    ['Stand vor dieser Folge (ohne Buchführung)', (() => {
      const o = { ...DEFAULT_SAVE, wallet: 3, wid: 'alt' };
      for (const k of ['era', 'vv', 'n']) delete o[k];
      return o;
    })()],
  ];
  for (const [was, stand] of lagen) {
    const w = new Welt(locks);
    if (stand) w.box.set(SAVE_KEY, JSON.stringify(stand));
    const gerufen = [];
    let fehler = null;
    await w.run({ cache: w.box, mine: new Map(), tasks: [], dead: false }, () => {
      try {
        const save = loadSave();
        const nie = (h) => () => {
          gerufen.push(h);
          throw new ReferenceError(`Cannot access '${h}' before initialization`);
        };
        const tabs = new Tabs(save, {
          id: 'neu',
          locks: locks ? { request: () => new Promise(() => {}) } : null,
          now: () => w.clock,
          wait: () => new Promise(() => {}),
          hooks: { open: nie('open'), interim: nie('interim'), settings: nie('settings'), endHere: nie('endHere'), booked: nie('booked') },
        });
        // wie main.js: in einem Schreibvorgang buchen, was liegen blieb, und der Startort
        tabs.write(() => {
          tabs.recover();
          save.startNext = 'Hanau';
        });
      } catch (e) {
        fehler = e;
      }
    });
    ok(!fehler && !gerufen.length, `${label(locks)}: Beim Laden (${was}) ruft Tabs Haken des Spiels, das es noch nicht gibt: ${gerufen.join(', ')}${fehler ? ` – ${fehler.message}` : ''}`);
  }
}

// --- 3c. Laden: Der Spielstand wird mehrmals gelesen, und dazwischen schreibt ein anderer Tab -----------------------------
// loadSave, der Bau von Tabs und der erste Schreibvorgang lesen je für sich. Kam ein neuer Stand zwischen dem ersten und dem
// zweiten Lesen an, oder scheiterte nur das erste, überschrieb der Start ihn mit dem alten: 100 € statt 2837,77 €, und der
// offene Zwischenstand war fort. Kam er zwischen dem zweiten und dem dritten an, griff der Start auf Einstellungen zu, die es
// noch nicht gab, und das Spiel lud nie. Hier läuft der Startabschnitt aus main.js selbst, der Speicher liefert je Lesen,
// was dort stand. (Von Codex gefunden, 29.12.2026, https://github.com/Origamihase/racer/issues/540)
{
  const quelle = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const teil = /^const save = loadSave\(\);$[\s\S]*?^(?:let )?settings = save\.settings;$/m.exec(quelle);
  ok(!!teil && teil[0].includes('new Tabs(') && teil[0].includes('upcomingStart(save)'), 'Der Startabschnitt von main.js (loadSave bis settings) ist nicht zu finden');
  const start = new Function(
    'loadSave', 'Tabs', 'refundMegafon', 'upcomingStart', 'speicherAnzeige', 'IS_TOUCH', 'bindSeitenMass', 'emojisErsetzen', 'document', 'streamOpen', 'menus',
    `${teil ? teil[0] : ''}\nreturn { save, settings, tabs, startId };`,
  );
  const zwischen = { money: 2737.77, distance: 5500, peakViewers: 40, naviReached: 1, crashes: 0, tab: 'vor', at: 1, since: 1, gone: true, lk: 1 };
  const stand = (o) => ({ ...structuredClone(DEFAULT_SAVE), era: 'e1', vv: { x: 3 }, n: 3, wid: 'x', visits: { Hanau: 1, Fulda: 2 }, ...o });
  const alt = stand({ wallet: 100, settings: { ...DEFAULT_SAVE.settings, volume: 0.2 } });
  const fertig = stand({ wallet: 2837.77, n: 4, vv: { x: 4 }, visits: { Hanau: 1, Fulda: 3 }, settings: { ...DEFAULT_SAVE.settings, volume: 0.7 } });
  const offen = { ...alt, n: 4, vv: { x: 4 }, pending: zwischen, settings: fertig.settings };
  // (ein Zwischenstand aus dem Spiel von vor den Kennungen der Tabs)
  const ohneKennung = { ...offen, pending: { money: 2737.77, distance: 5500 } };
  // (wer das Megafon noch als Kauf im Spielstand hat, bekommt seinen Preis zurück, auch wenn dieser Stand erst jetzt kommt)
  const megafon = { ...fertig, wallet: 2387.77, upgrades: { ...fertig.upgrades, megafon: 1 } };
  const WIRFT = Symbol('SecurityError');
  const echt = globalThis.localStorage;
  // die Sperre jener Seite ist frei: Wer sich anstellt, bekommt sie gleich (null: keine Web Locks, kaputt: verweigert)
  const FREI = { request: (name, a, b) => Promise.resolve().then(() => (typeof a === 'function' ? a : b)({ name })) };
  for (const [sperre, locks] of [['ohne Web Locks', null], ['Sperre frei', FREI], ['Sperren verweigert', VERWEIGERT]]) for (const [was, neu] of [['fertig gebucht', fertig], ['mit offenem Zwischenstand', offen], ['mit altem Zwischenstand ohne Kennung', ohneKennung], ['mit gekauftem Megafon', megafon]]) {
    const A = JSON.stringify(alt);
    const B = JSON.stringify(neu);
    // was die ersten Lesevorgänge liefern, danach immer B oder was der Start selbst geschrieben hat
    for (const [wann, folge] of [['nichts dazwischen', [B]], ['vor dem zweiten Lesen', [A, B]], ['vor dem dritten Lesen', [A, A, B]], ['das erste Lesen leer', [null, B]], ['das erste Lesen scheitert', [WIRFT, B]], ['das zweite Lesen scheitert', [B, WIRFT, B]], ['das dritte Lesen scheitert', [A, A, WIRFT, B]], ['bis zum nächsten Schreiben gesperrt', [A, A, WIRFT, WIRFT]], ['beim Start ganz gesperrt', [WIRFT, WIRFT, WIRFT, WIRFT]]]) {
      let box = B;
      let i = 0;
      globalThis.localStorage = {
        getItem: (k) => {
          if (k !== SAVE_KEY) return null;
          const v = i < folge.length ? folge[i++] : box;
          if (v === WIRFT) throw Object.assign(new Error('Zugriff verweigert'), { name: 'SecurityError' });
          return v;
        },
        setItem: (k, v) => {
          if (k !== SAVE_KEY) return;
          box = v;
          i = folge.length;
        },
        removeItem: () => {},
      };
      const fall = `Laden, ein anderer Tab schreibt (${was}, ${wann}, ${sperre})`;
      try {
        const MitSperre = class extends Tabs {
          constructor(save, o) {
            super(save, { ...o, locks, wait: tick });
          }
        };
        const laden = () => start(loadSave, MitSperre, refundMegafon, upcomingStart, () => {}, false, () => {}, () => {}, { getElementById: () => null }, () => false, { refresh: () => {} });
        const seite = laden();
        if (folge.at(-1) === WIRFT) {
          // Erst nach dem Start lesbar. Ein Besuch schreibt den neuen Stand, der nächste Start muss ihn wiederfinden.
          ok(box === B && seite.tabs.failed, `${fall}: Der gesperrte Stand wurde überschrieben oder der Hinweis fehlt`);
          for (let t = 0; t < 4; t++) await tick();
          seite.tabs.write(() => (seite.save.visits.Mainz = 1));
          const naechste = laden();
          for (let t = 0; t < 4; t++) await tick();
          const da = loadSave();
          ok(!da.pending && da.wallet === 2837.77 && naechste.save.wallet === da.wallet, `${fall}: Nach Freigabe ${da.wallet} € statt 2837,77 €`);
          ok(da.visits.Mainz === 1 && da.visits.Fulda === neu.visits.Fulda && !seite.tabs.failed, `${fall}: Nach Freigabe fehlen Besuche oder der Speicherhinweis bleibt`);
          continue;
        }
        for (let t = 0; t < 4; t++) await tick();
        // der Titel zeigt den Spielstand dieser Seite: Die Buchung und die Erstattung stehen schon beim ersten Mal da
        ok(seite.save.wallet === 2837.77 && !seite.save.pending, `${fall}: Der Titel zeigt ${seite.save.wallet} €${seite.save.pending ? ' und bucht den Zwischenstand nicht' : ''} statt 2837,77 €`);
        if (neu === offen) ok(seite.save.streamNote && seite.save.streamNote.money === zwischen.money, `${fall}: Der Titel sagt nicht, was der Stream gebracht hat`);
        if (neu === megafon) ok(seite.save.megafonNote === 450 && !('megafon' in seite.save.upgrades), `${fall}: Das Megafon ist nicht erstattet`);
        const da = loadSave();
        ok(!da.pending && da.wallet === 2837.77, `${fall}: Am Ende stehen ${da.wallet} € im Guthaben statt 2837,77 €`);
        ok(da.visits.Fulda === neu.visits.Fulda, `${fall}: Fulda hat ${da.visits.Fulda} Besuche statt ${neu.visits.Fulda}`);
        ok(seite.settings === seite.save.settings && seite.settings.volume === 0.7 && da.settings.volume === 0.7, `${fall}: Es gelten nicht die Einstellungen des neuen Stands`);
        ok(da.startNext === seite.startId, `${fall}: Der gezogene Startort steht nicht im Speicher`);
      } catch (e) {
        ok(false, `${fall}: Das Spiel startet nicht: ${e.message}`);
      }
    }
  }
  globalThis.localStorage = echt;
}

// --- 4. statisch: Wer schreibt den Spielstand? ---------------------------------------------------------------------------
// (Folge zu Audit 9, 17.12.2026) Nur save.js und main/tabs.js: Jeder andere Schreibvorgang geht über tabs.write, das
// vorher neu liest und zusammenführt. main.js schrieb Besuche, Käufe, Einstellungen und den Startort mit storeSave
// direkt, tv.js die Folge von BrunnenTV – über die Buchung eines anderen Tabs hinweg, die ihre Seite noch nicht kannte.
{
  const SRC = fileURLToPath(new URL('../src/', import.meta.url));
  const ERLAUBT = new Set(['save.js', 'main/tabs.js']);
  // (ohne Kommentare: Die erklären storeSave auch anderswo)
  const ohneKommentare = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const schreiber = (rel, text) => {
    const t = ohneKommentare(text);
    const was = [];
    if (!ERLAUBT.has(rel) && /\bstoreSave\b/.test(t)) was.push(`${rel} schreibt den Spielstand am Neulesen vorbei (storeSave) – über tabs.write`);
    if (rel !== 'save.js' && /localStorage\s*\.\s*(setItem|removeItem)\s*\(\s*(SAVE_KEY|['"`]mini-adam-tesla-navi-v1['"`])/.test(t)) was.push(`${rel} schreibt den Spielstand selbst in localStorage`);
    return was;
  };
  const dateien = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? dateien(join(d, e.name)) : e.name.endsWith('.js') ? [join(d, e.name)] : []));
  const files = dateien(SRC).map((p) => relative(SRC, p).split(sep).join('/'));
  for (const rel of files) for (const m of schreiber(rel, readFileSync(join(SRC, rel), 'utf8'))) ok(false, m);
  ok(files.length > 50 && files.includes('main.js') && files.includes('main/tabs.js'), `Die Dateien des Spiels nicht gefunden (${files.length})`);
  // Gegenprobe: so schrieb main.js vorher (und ein Kommentar zählt nicht)
  ok(schreiber('main.js', "import { loadSave, storeSave } from './save.js';\nif (recovered) storeSave(save);").length === 1, 'Die Prüfung findet storeSave in main.js nicht');
  ok(schreiber('scenes/tv.js', "// storeSave(save) schrieb hier\nm.tabs.write();").length === 0, 'Die Prüfung hält einen Kommentar für einen Schreibvorgang');
  ok(schreiber('ui/x.js', "localStorage.setItem(SAVE_KEY, json);").length === 1, 'Die Prüfung findet localStorage.setItem(SAVE_KEY) nicht');
  // (zweite Durchsicht, 17.12.2026) Wer zurücksetzt, gibt den Stand davor mit: Seine Zeit kommt in gone, und ein Stand
  // aus ihr, den ein anderer Tab danach noch schreibt, gilt als überholt (Abschnitt 1, Befund 1; menus.js ruft nur den
  // Haken in main.js)
  const aufrufe = [];
  for (const rel of files) for (const m of ohneKommentare(readFileSync(join(SRC, rel), 'utf8')).matchAll(/(?<![.\w])resetSave\(([^)]*)\)/g)) if (rel !== 'save.js') aufrufe.push(`${rel}: resetSave(${m[1]})`);
  ok(aufrufe.length >= 1 && aufrufe.every((a) => /resetSave\(save\)$/.test(a)), `Zurücksetzen ohne den Stand davor: ${aufrufe.join(', ') || 'kein Aufruf gefunden'}`);
}

// main.js titelStart echt (für die Abschnitte 5 und 5b): steht der Titel, der Startort nach dem Spielstand und der Wagen
// dort (Attrappen für upcomingStart, tabs und xxlStart; box.startId statt der Variablen startId)
const titelStartQuelle = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').match(/\nfunction titelStart\(\) \{\n([\s\S]*?)\n\}\n/);
ok(!!titelStartQuelle, 'main.js: titelStart nicht gefunden');
const titelStartVon = (state, save, upcomingStart, tabs, xxlStart, box) =>
  new Function('state', 'save', 'upcomingStart', 'tabs', 'xxlStart', 'box', titelStartQuelle ? titelStartQuelle[1].replace(/\bstartId\b/g, 'box.startId') : '').bind(null, state, save, upcomingStart, tabs, xxlStart, box);

// 5. Was diese Seite zeigt, nachdem ein anderer Tab geschrieben hat (main.js nachAnderemTab): Jedes Menü, das das
// Guthaben aus dem Spielstand zeigt (Titel, Shop, Abspann), wird in jedem Zustand neu gezeichnet, in dem es offen sein
// kann – den Shop öffnet jedes Menü mit einem Knopf zu ihm (menus.js render_…). (Audit 11 R11-S1: Titel; R14-Z2: Shop
// und Abspann blieben im Abspann beim alten Stand, „0,00 €“ im Shop bei 77 € im Speicher.) Die Funktion läuft echt,
// mit Attrappen für das übrige main.js; in der Fahrt zeichnet sie nichts und zieht keinen Startort.
{
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const menusSrc = readFileSync(new URL('../src/ui/menus.js', import.meta.url), 'utf8');
  const m = main.match(/\nfunction nachAnderemTab\(vorher\) \{\n([\s\S]*?)\n\}\n/);
  ok(!!m, 'main.js: nachAnderemTab nicht gefunden');
  const shopVon = [...menusSrc.matchAll(/\n {2}render_(\w+)\(\w+, \w+\) \{([\s\S]*?)\n {2}\}\n/g)].filter((r) => /button\([^)]*'shop'\)/.test(r[2])).map((r) => r[1]);
  ok(shopVon.includes('title') && shopVon.includes('over'), `menus.js: der Shop öffnet sich aus ${shopVon.join(', ') || 'keinem Menü'} (Prüfung leer?)`);
  // der Zustand von main.js, in dem ein Menü der obersten Ebene steht
  const zustandVon = { title: 'title', over: 'over', pause: 'drive' };
  // (… und die große Karte, die der Titel öffnet: Sie nennt den Startort des nächsten Streams, „Hier startet der nächste
  // Stream“, und zeigt dort den Wagen – Code-Audit 11 R38-D2, 20.12.2026: bis zum Schließen der alte Ort; menus.js gibt
  // ihr den neuen Stand an Ort und Stelle, MapScreen.stand, karte-test)
  const karteVon = [...menusSrc.matchAll(/\n {2}render_(\w+)\(\w+, \w+\) \{([\s\S]*?)\n {2}\}\n/g)].filter((r) => /button\([^)]*'karte'\)/.test(r[2])).map((r) => r[1]);
  ok(karteVon.includes('title'), `menus.js: die Karte öffnet sich aus ${karteVon.join(', ') || 'keinem Menü'} (Prüfung leer?)`);
  const offen = [{ name: 'title', state: 'title' }, { name: 'over', state: 'over' }, ...shopVon.map((v) => ({ name: 'shop', state: zustandVon[v] })), ...karteVon.filter((v) => zustandVon[v] !== 'drive').map((v) => ({ name: 'karte', state: zustandVon[v] }))];
  const lauf = (state, calls, gezeigt) => {
    const box = { startId: 'X' };
    const save = { startNext: 'X' };
    const titelStart = titelStartVon(state, save, () => (calls.push('start'), 'Y'), { write: () => calls.push('write') }, () => calls.push('xxlStart'), box);
    const fn = new Function('vorher', 'state', 'save', 'titelStart', 'gezeigt', 'applyCosmetics', 'menus', 'box', m[1].replace(/\bstartId\b/g, 'box.startId'));
    fn('alt', state, save, titelStart, gezeigt, () => calls.push('kosmetik'), { refresh: (n) => calls.push('refresh ' + n) }, box);
  };
  for (const { name, state } of m ? offen : []) {
    const calls = [];
    lauf(state, calls, () => 'neu');
    ok(calls.includes('refresh ' + name), `nachAnderemTab: ${name} ist im Zustand ${state} offen und zeigt nach dem Schreibvorgang eines anderen Tabs den alten Stand (${calls.join(', ')})`);
  }
  // in der Fahrt (Pause offen): nichts neu, kein Startort, keine Ausstattung mitten im Stream
  if (m) {
    const calls = [];
    lauf('drive', calls, () => 'neu');
    ok(calls.length === 0, `nachAnderemTab in der Fahrt: ${calls.join(', ')}`);
  }
}

// 5b. „Spielstand zurücksetzen“ (main.js, Haken resetSave der Menüs) ersetzt den Spielstand dieser Seite wie das
// Schreiben eines anderen Tabs: Steht der Titel, gilt danach der Startort des neuen Spielstands, und der Wagen steht dort
// (titelStart). (Code-Audit 11 R36-M1, 20.12.2026: Nach dem Zurücksetzen sagte der Titel „Start Erlensee“, der Wagen
// stand weiter im Ladepark von Fulda, die Karte nannte Fulda „Hier startet der nächste Stream“, „Losfahren“ begann in
// Erlensee.) Der Haken läuft echt, mit Attrappen; in der Fahrt (Zurücksetzen aus der Pause) zieht er keinen Startort.
{
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const r = main.match(/\n {2}resetSave: \(\) => \{\n([\s\S]*?)\n {2}\},\n/);
  ok(!!r, 'main.js: der Haken resetSave nicht gefunden');
  for (const state of ['title', 'drive']) {
    const calls = [];
    const box = { startId: 'Fulda' };
    const save = { startNext: 'Fulda', wallet: 5, settings: {} };
    // (der neue Spielstand nennt keinen Startort: upcomingStart zieht Erlensee, den ersten)
    const upcomingStart = (s) => (s.startNext ||= 'Erlensee');
    const tabs = { write: (f) => (calls.push('write'), f?.()) };
    const titelStart = titelStartVon(state, save, upcomingStart, tabs, () => calls.push('xxlStart ' + box.startId), box);
    const fn = new Function('save', 'tabs', 'resetSave', 'titelStart', 'applyCosmetics', 'applySettings', 'shopRefund', 'settings', r ? r[1] : '');
    fn(save, tabs, () => ({ startNext: null, wallet: 0, settings: {} }), titelStart, () => calls.push('kosmetik'), () => calls.push('einstellungen'), 0, save.settings);
    if (state === 'title') ok(box.startId === 'Erlensee' && calls.includes('xxlStart Erlensee') && save.startNext === 'Erlensee', `Zurücksetzen im Titel: Der Wagen steht in ${box.startId}, der Spielstand nennt ${save.startNext} (${calls.join(', ')})`);
    else ok(box.startId === 'Fulda' && !calls.some((c) => c.startsWith('xxlStart')), `Zurücksetzen aus der Pause: Startort gezogen, Welt neu (${calls.join(', ')})`);
  }
}

// 6. Ein Menü öffnet main.js mit denselben Daten, mit denen es neu gezeichnet wird (dataFor: refresh, Zurück aus einem
// Untermenü). Sonst zeigt es beim Öffnen einen alten Stand, den erst das nächste Neuzeichnen richtet – nachAnderemTab
// zeichnet aber nur, wenn sich danach noch etwas ändert. (Audit 11 R15-D1: Der Abspann öffnete nach dem Vorlauf mit dem
// Guthaben von finishRun; kaufte ein anderer Tab in diesen 2,6 s ein, stand „Guthaben · jetzt 500,00 €“ bei 200 € im
// Speicher.) Jeder Aufruf menus.show('<Menü>', <Daten>) in main.js: Gibt dataFor für dieses Menü etwas zurück, sind die
// Daten genau das (derselbe Ausdruck).
{
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const df = main.match(/\n {2}dataFor: \(name, data\) => \{\n([\s\S]*?)\n {2}\},\n/);
  ok(!!df, 'main.js: dataFor nicht gefunden');
  const liefert = new Map([...(df ? df[1] : '').matchAll(/if \(name === '(\w+)'\) return (.+);/g)].map((x) => [x[1], x[2]]));
  const aufrufe = [...main.matchAll(/menus\.show\('(\w+)', (.+)\);/g)];
  ok(liefert.size >= 4 && aufrufe.length >= 3, `Prüfung leer? dataFor für ${[...liefert.keys()].join(', ')}, ${aufrufe.length} Aufrufe von menus.show`);
  for (const [, name, daten] of aufrufe) {
    if (!liefert.has(name)) continue;
    const soll = liefert.get(name);
    ok(soll === daten || soll.split(/[?:]/).map((x) => x.trim()).includes(daten), `main.js öffnet ${name} mit „${daten}“, dataFor zeichnet es mit „${soll}“ neu – beim Öffnen ein anderer Stand als nach dem Neuzeichnen`);
  }
}

console.log(`Tabs: ${checks} Prüfungen`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');

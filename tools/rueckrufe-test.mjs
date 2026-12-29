// Kein Rückruf in einer Warteschlange oder einem Verteiler hält die übrigen auf (Code-Audit 9, Befund LF1, 16.12.2026):
// node tools/rueckrufe-test.mjs
//
// Anlass: Ein einziger Fehler in einem Rückruf der Sprachausgabe (onStart, etwa im Untertitel) flog aus pump, bevor der
// Satz seine Uhr hatte. busy blieb stehen, und OMI, Sprachstudio, Durchsagen und ihre Untertitel schwiegen bis zum
// nächsten Stream; der Fehlerkasten zeigte nur den einen Fehler. Dieselbe Form bei den geplanten Kleinigkeiten des
// Spiels (Game.later: die übrigen fälligen dieses Bilds waren schon aus der Liste und gingen verloren) und bei den
// Zuhörern der Welt (XxlWorld.on: Die Fahrt hatte die Ereignisse des Bilds schon verbraucht, die übrigen Zuhörer und
// die Ankunft am Brunnen sahen sie nie).
// Die Klasse: Rückrufe, die der Reihe nach drankommen, wo ein Fehler in einem die übrigen auslässt.
// 1. Am Quelltext (espree): Jede Schleife in src/, die gespeicherte Rückrufe ruft – das Element selbst (f()), seinen
//    Rückruf (q.fn(), q.opts.onDrop?.()) oder ein Element über den Zähler (list[k](…)) –, ruft sie in einem try-Block
//    oder über rufe (src/ui/errorbox.js), oder sie steht in ERLAUBT mit dem Grund.
// 2. Am echten Code, mit je einem Rückruf, der wirft: Die Sprachausgabe spricht den nächsten Satz (Fehler in onStart,
//    in onEnd, in onDrop beim Verfallen und beim Abbrechen durch eine Folge), Game.later ruft die übrigen fälligen,
//    XxlWorld gibt jedem Zuhörer jedes Ereignis (auch 'rest') und rechnet ihr Bild zu Ende, der Wechsel ins Vollbild und
//    die geladene Landschaft erreichen jeden. Der Fehler steht im Fehlerkasten (ohne DOM: console.error mit Ort).
import { readFileSync } from 'node:fs';
import * as espree from 'espree';
import { dateien } from './lib/quelltexte.mjs';
import { PRUEF_ZEIT } from './lib/pruefuhr.mjs';

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// was der Fehlerkasten meldet (ohne DOM: console.error('[Ort]', Fehler)) – die übrigen Ausgaben bleiben
const gemeldet = [];
const echtError = console.error;
console.error = (...a) => {
  if (typeof a[0] === 'string' && /^\[(Sprache|Bild|Welt|Vollbild|Landschaft)\]$/.test(a[0])) gemeldet.push(`${a[0]} ${a[1]?.message ?? a[1]}`);
  else echtError(...a);
};
const meldet = (ort, text) => gemeldet.filter((g) => g === `[${ort}] ${text}`).length;

// --- 1. am Quelltext ------------------------------------------------------------------------------------------------
/** Schleifen, die Rückrufe mit Absicht ohne Schutz rufen: [Datei, Kennung (Stück der Schleife), Grund]. */
const ERLAUBT = [
  ['src/ui/mapscreen.js', 'offs.forEach((f) => f())', 'meldet die eigenen Hörer der Karte ab (removeEventListener, disconnect) – keine Rückrufe anderer'],
  ['src/world/kit/figur.js', 'Object.entries(lod === 3 ? TEILE_WEIT : TEILE)) {', 'Körperteile einer Figur beim Bau (feste Tabelle): Wirft eins, fehlt die Figur ganz – ein Fehler beim Aufbau, keine Warteschlange'],
  ['src/world/kit/figur.js', 'for (const teil of look.hut ? H.hut : H.teile) teil(N, K, nah);', 'Teile einer Frisur beim Bau (feste Tabelle): wie die Körperteile'],
  ['src/world/kit/leben.js', 'for (const T of netze) T.at.position.onUpload(() =>', 'meldet je Netz einen Hörer bei three.js an (onUpload der Geometrie) – hier wird kein Rückruf gerufen'],
  ['src/world/kit/ortsstuecke-sueden.js', 'for (const [i, was] of inhalt.entries()) {', 'Speisen in den Fächern des Automaten beim Bau (feste Tabelle im selben Baustein): wie die Körperteile einer Figur'],
  ['src/map/navroute.js', 'const P = [pen.x, pen.y]; tries[t](P);', 'Versuche einer Wegrechnung (eigene Funktionen, der Reihe nach probiert) – keine Rückrufe anderer'],
  ['src/map/navroute.js', 'const P = [x0, y0]; tries[t](P);', 'Versuche einer Wegrechnung (eigene Funktionen, der Reihe nach probiert) – keine Rückrufe anderer'],
  ['src/map/navroute.js', 'const Q = [pen.x, pen.y]; tries[t](Q);', 'Versuche einer Wegrechnung (eigene Funktionen, der Reihe nach probiert) – keine Rückrufe anderer'],
  ['src/save.js', 'Object.entries(SETTING_OK)) if (!ok(s[k]))', 'Prüfer der Einstellungen aus einer festen Tabelle (reine Funktionen) – keine Rückrufe anderer'],
  ['src/map/navview.js', 'for (const [sg, shut] of [[1, (i) =>', 'die zwei Seiten einer Baustelle im Navi (eigene Funktionen, gleich in der Liste geschrieben) – keine Rückrufe anderer'],
  ['src/world/scenery.js', 'for (const o of orte) if (o(x, -s)) return false;', 'freie Flächen um angefragte Orte (plantFree, reine Funktionen derselben Klasse) – keine Rückrufe anderer'],
  ['src/world/scenery.js', 'orte.some((o) => o(x, -s))', 'dieselben freien Flächen, gefragt für die Äcker – keine Rückrufe anderer'],
  ['src/world/xxl/dorf.js', 'UNTER[ort.key]?.find(([, da]) => da(ort))', 'Grenzen der Gebiete aus einer festen Tabelle (reine Funktionen) – keine Rückrufe anderer'],
];
/** So heißen Rückrufe an einem Element (q.fn, opts.onStart …). */
const RUECKRUF = /^(fn|cb|callback|handler|listener|on[A-Z]\w*)$/;
const SCHLEIFE = new Set(['forEach', 'map', 'some', 'every', 'filter', 'find']);
const FUNKTION = new Set(['FunctionExpression', 'ArrowFunctionExpression', 'FunctionDeclaration']);

/** Die Namen aus const f, const [a, b], const { x } … */
function namen(p, out = []) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'VariableDeclaration') for (const d of p.declarations) namen(d.id, out);
  else if (p.type === 'ArrayPattern') for (const e of p.elements) namen(e, out);
  else if (p.type === 'ObjectPattern') for (const q of p.properties) namen(q.value ?? q.argument, out);
  else if (p.type === 'AssignmentPattern') namen(p.left, out);
  else if (p.type === 'RestElement') namen(p.argument, out);
  return out;
}

/** Ruft call einen Rückruf des Elements (elemente) oder ein Element über den Zähler (zaehler)? */
function trifft(call, elemente, zaehler) {
  const c = call.callee.type === 'ChainExpression' ? call.callee.expression : call.callee;
  if (c.type === 'Identifier') return elemente.includes(c.name);
  if (c.type !== 'MemberExpression') return false;
  if (c.computed) return c.property.type === 'Identifier' && zaehler.includes(c.property.name);
  if (!RUECKRUF.test(c.property.name)) return false;
  let w = c.object;
  while (w.type === 'MemberExpression' || w.type === 'ChainExpression') w = w.type === 'ChainExpression' ? w.expression : w.object;
  return w.type === 'Identifier' && elemente.includes(w.name);
}

/** Aufrufe in body, die trifft – ohne die in einem try-Block und in inneren Funktionen (die laufen später, je für sich). */
function ungeschuetzt(body, elemente, zaehler, out) {
  const geh = (n) => {
    if (!n || typeof n.type !== 'string') return;
    if (n !== body && FUNKTION.has(n.type)) return;
    if (n.type === 'TryStatement') {
      geh(n.handler);
      geh(n.finalizer);
      return;
    }
    if (n.type === 'CallExpression' && trifft(n, elemente, zaehler)) out.push(n);
    for (const k in n) {
      if (k === 'parent') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(geh);
      else if (v && typeof v.type === 'string') geh(v);
    }
  };
  geh(body);
}

/** Alle Schleifen einer Quelle, die Rückrufe ungeschützt rufen: [{ zeile, schleife (Leerraum zusammengezogen) }] */
function schleifen(code) {
  const ast = espree.parse(code, { ecmaVersion: 'latest', sourceType: 'module', loc: true, range: true });
  const out = [];
  const pruefe = (loop, body, elemente, zaehler) => {
    const treffer = [];
    ungeschuetzt(body, elemente, zaehler, treffer);
    if (treffer.length) out.push({ zeile: loop.loc.start.line, schleife: code.slice(loop.range[0], loop.range[1]).replace(/\s+/g, ' ') });
  };
  const walk = (n) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'ForOfStatement' || n.type === 'ForInStatement') pruefe(n, n.body, namen(n.left), n.type === 'ForInStatement' ? namen(n.left) : []);
    else if (n.type === 'ForStatement') pruefe(n, n.body, [], namen(n.init));
    else if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && SCHLEIFE.has(n.callee.property.name)) {
      const f = n.arguments[0];
      if (f && (f.type === 'ArrowFunctionExpression' || f.type === 'FunctionExpression')) pruefe(n, f.body, namen(f.params[0]), namen(f.params[1]));
    }
    for (const k in n) {
      const v = n[k];
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v.type === 'string') walk(v);
    }
  };
  walk(ast);
  return out;
}

/** Ungeschützte Schleifen ohne Eintrag in ERLAUBT, und Einträge, die nicht genau eine treffen. */
function pruefeDateien(quellen) {
  const fremd = [];
  const treffer = new Map(ERLAUBT.map((e) => [e, 0]));
  for (const [datei, code] of quellen) {
    for (const s of schleifen(code)) {
      const passt = ERLAUBT.filter(([d, k]) => d === datei && s.schleife.includes(k));
      for (const e of passt) treffer.set(e, treffer.get(e) + 1);
      if (passt.length !== 1) fremd.push(`${datei}:${s.zeile} ${passt.length ? `trifft ${passt.length} Einträge in ERLAUBT` : 'ruft Rückrufe ungeschützt'}: ${s.schleife.slice(0, 110)}`);
    }
  }
  return { fremd, treffer };
}

// die Regel selbst, an kleinen Stücken (Gegenproben)
{
  const n = (code) => schleifen(code).length;
  ok(n('for (const cb of subs) cb(ev);') === 1, 'Regel: for (const cb of subs) cb(ev) fällt nicht auf (fullscreen.js vor Audit 9)');
  ok(n('for (const q of due) q.fn();') === 1, 'Regel: q.fn() fällt nicht auf (Game.later vor Audit 9)');
  ok(n('for (const q of gone) q.opts.onDrop?.();') === 1, 'Regel: q.opts.onDrop?.() fällt nicht auf (Speech.prune vor Audit 9)');
  ok(n('for (let i = 0; i < ev.length; i++) for (let k = 0; k < this.listeners.length; k++) this.listeners[k](ev[i]);') === 1, 'Regel: this.listeners[k](…) fällt nicht auf (XxlWorld vor Audit 9)');
  ok(n('subs.forEach((f) => f(1));') === 1 && n('subs.forEach(function (f) { f(); });') === 1, 'Regel: forEach((f) => f()) fällt nicht auf');
  ok(n('for (const f of subs) { try { f(); } catch (e) { reportError(e); } }') === 0, 'Regel: ein Aufruf im try-Block gilt als ungeschützt');
  ok(n("for (const f of subs) rufe(f, 'X');") === 0, 'Regel: rufe gilt als ungeschützt');
  ok(n('for (const f of subs) setTimeout(() => f());') === 0, 'Regel: ein Rückruf, der später je für sich läuft, gilt als ungeschützt');
  ok(n('for (const c of cars) c.update(dt); for (let i = 0; i < n; i++) a[i] = f(i);') === 0, 'Regel: Methoden der Elemente und andere Aufrufe gelten als Rückrufe');
  const neu = pruefeDateien([['src/ui/mapscreen.js', 'this.off = () => offs.forEach((f) => f());\nfor (const h of hs) h();']]);
  ok(neu.fremd.length === 1 && /src\/ui\/mapscreen\.js:2 ruft/.test(neu.fremd[0]), `Regel: eine neue ungeschützte Schleife neben einer erlaubten fällt nicht auf (${neu.fremd.join(' | ')})`);
}

const quellen = dateien('src').map((d) => [d, readFileSync(new URL('../' + d, import.meta.url), 'utf8')]);
const { fremd, treffer } = pruefeDateien(quellen);
ok(quellen.length > 100, `nur ${quellen.length} Dateien gelesen`);
for (const f of fremd) ok(false, `${f} – je Rückruf über rufe (src/ui/errorbox.js) oder im try-Block, sonst mit Grund in ERLAUBT (tools/rueckrufe-test.mjs)`);
for (const [e, n] of treffer) ok(n === 1, `ERLAUBT: „${e[1]}“ in ${e[0]} trifft ${n} Schleifen statt einer (${e[2]}) – veraltet oder zu ungenau`);

// --- 2. Sprachausgabe: ein Fehler in einem Rückruf hält die Warteschlange nicht an ------------------------------------
// (Uhr und Zeitgeber laufen hier von Hand: Ohne Browser spricht ein Satz so lange, wie er geschätzt ist)
{
  const echt = { now: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let jetzt = 0;
  let tid = 0;
  let timers = [];
  const entwichen = [];
  performance.now = () => jetzt;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: jetzt + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((t) => t.id !== id));
  /** ms Millisekunden weiter; was aus einem Zeitgeber fliegt, landet in entwichen */
  const laufe = (ms) => {
    const bis = jetzt + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      const t = timers[0];
      if (!t || t.at > bis) break;
      timers.shift();
      jetzt = t.at;
      try {
        t.fn();
      } catch (e) {
        entwichen.push(e.message);
      }
    }
    jetzt = bis;
  };
  try {
    const { Speech } = await import('../src/speech.js');
    const fall = (name, auf) => {
      const sp = new Speech();
      const log = [];
      const sag = (text, opts = {}) => {
        try {
          sp.say(text, 'board', opts);
        } catch (e) {
          log.push('say warf: ' + e.message);
        }
      };
      entwichen.length = 0;
      const vorher = gemeldet.length;
      const fehler = auf(sp, sag, log);
      laufe(60e3);
      const neu = gemeldet.slice(vorher);
      ok(log.includes('Start danach'), `Sprache, ${name}: Der nächste Satz kommt nie (${log.join(' · ') || 'nichts'}; busy=${sp.busy}, wartend ${sp.queue.length})`);
      ok(!log.some((l) => l.startsWith('say warf')) && !entwichen.length, `Sprache, ${name}: Der Fehler flog aus der Sprachausgabe (${[...log.filter((l) => l.startsWith('say')), ...entwichen].join(' · ')})`);
      ok(neu.length === 1 && neu[0] === `[Sprache] ${fehler}`, `Sprache, ${name}: Der Fehler steht nicht einmal im Fehlerkasten (${neu.join(' · ') || 'nichts'})`);
      sp.stopAll();
      return log;
    };
    // ein Fehler im Untertitel (onStart): Bisher hatte der Satz dann keine Uhr, und busy blieb stehen
    fall('Fehler in onStart', (sp, sag, log) => {
      sag('OMI: Akku bei 50 Prozent.', { priority: true, onStart: () => { throw new Error('Probe: Untertitel'); } });
      sag('Und weiter geht es.', { priority: true, onStart: () => log.push('Start danach') });
      return 'Probe: Untertitel';
    });
    // ein Fehler am Ende eines Satzes (onEnd): Bisher kam der nächste erst mit dem nächsten say
    fall('Fehler in onEnd', (sp, sag, log) => {
      sag('Ein Satz.', { onEnd: () => { throw new Error('Probe: Satzende'); } });
      sag('Und weiter geht es.', { onStart: () => log.push('Start danach') });
      return 'Probe: Satzende';
    });
    // zwei verfallen, der erste wirft in onDrop: Bisher fehlte das onDrop des zweiten, und pump brach ab
    const v = fall('Fehler in onDrop beim Verfallen', (sp, sag, log) => {
      sag('Ein langer Satz, der so lange spricht, dass die beiden dahinter in der Zwischenzeit verfallen, weil sie nicht warten dürfen.');
      sag('Verfällt eins.', { stale: 1, onDrop: () => { throw new Error('Probe: Verfallen'); } });
      sag('Verfällt zwei.', { stale: 1, onDrop: () => log.push('Drop zwei') });
      sag('Und weiter geht es.', { stale: Infinity, onStart: () => log.push('Start danach') });
      return 'Probe: Verfallen';
    });
    ok(v.includes('Drop zwei'), `Sprache: Der zweite verfallene Satz bekam kein onDrop (${v.join(' · ')})`);
    // ein Satz der Folge beginnt mitten in einem anderen, dessen onDrop wirft: Bisher fehlten sein onEnd (der Untertitel
    // bliebe) und der Beginn der Folge
    const a = fall('Fehler in onDrop beim Abbrechen', (sp, sag, log) => {
      sag('Ein Satz, den der Beginn der Folge abbricht, weil er noch lange sprechen würde.', { onDrop: () => { throw new Error('Probe: Abbruch'); }, onEnd: () => log.push('Ende abgebrochen') });
      sag('Schöner Brunnen!', { episode: true, onStart: () => log.push('Start danach') });
      return 'Probe: Abbruch';
    });
    ok(a.includes('Ende abgebrochen'), `Sprache: Der abgebrochene Satz bekam kein onEnd (${a.join(' · ')})`);
  } finally {
    performance.now = echt.now;
    globalThis.setTimeout = echt.setTimeout;
    globalThis.clearTimeout = echt.clearTimeout;
  }
}

// --- 3. Landschaft: Wer auf sie wartet, erfährt es, auch wenn einer davor wirft ---------------------------------------
{
  const { loadLandscape, onLandscape, landscapeReady } = await import('../src/map/landscape.js');
  const la = [];
  onLandscape(() => la.push('a'));
  onLandscape(() => {
    la.push('b');
    throw new Error('Probe: Landschaft');
  });
  onLandscape(() => la.push('c'));
  let flog = null;
  try {
    await loadLandscape();
  } catch (e) {
    flog = e;
  }
  ok(la.join(',') === 'a,b,c' && landscapeReady(), `Landschaft: Nach einem Fehler erfuhren es nicht alle (${la.join(',')})`);
  ok(!flog && meldet('Landschaft', 'Probe: Landschaft') === 1, `Landschaft: Der Fehler steht nicht im Fehlerkasten${flog ? ', das Laden schlug fehl: ' + flog.message : ''}`);
}

// --- 4. Vollbild: Jeder hört den Wechsel ---------------------------------------------------------------------------
{
  const hoerer = {};
  const doc = { fullscreenEnabled: true, fullscreenElement: null, documentElement: {}, addEventListener: (t, f) => (hoerer[t] = f) };
  const vorher = globalThis.document;
  globalThis.document = doc;
  try {
    const { onFullscreenChange } = await import('../src/ui/fullscreen.js');
    const fs = [];
    onFullscreenChange(() => {
      fs.push('a');
      throw new Error('Probe: Vollbild');
    });
    onFullscreenChange((ev) => fs.push(ev.on ? 'b an' : 'b aus'));
    doc.fullscreenElement = doc.documentElement;
    let flog = null;
    try {
      hoerer.fullscreenchange();
    } catch (e) {
      flog = e;
    }
    ok(fs.join(',') === 'a,b an' && !flog, `Vollbild: Nach einem Fehler hörten nicht alle den Wechsel (${fs.join(',')}${flog ? '; ' + flog.message : ''})`);
    ok(meldet('Vollbild', 'Probe: Vollbild') === 1, 'Vollbild: Der Fehler steht nicht im Fehlerkasten');
  } finally {
    globalThis.document = vorher;
  }
}

// --- 5. Game.later: Jede fällige Kleinigkeit kommt dran ----------------------------------------------------------------
{
  const { Game } = await import('../src/game/game.js');
  const { Trip } = await import('../src/game/trip.js');
  const { Arrival } = await import('../src/world/xxl/plan.js');
  const NONE = [];
  const noop = () => {};
  const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });
  const h = {};
  const g = new Game({
    uhr: () => PRUEF_ZEIT,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => 1, landmarkSpot: (x) => x, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(), windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }), audio: loose(), speech: loose({ say: () => 2.5, busy: false, queue: NONE, current: null }),
    ui: loose(), fx: loose(), pickups: loose({ update: () => NONE }),
    world: { trip: () => h.trip, stopping: () => false, release: noop, square: () => null, town: () => null, setZustand: noop },
  });
  h.trip = new Trip({ rng: Math.random });
  h.arrival = new Arrival();
  g.start({ upgrades: {}, best: {}, stats: {}, album: { n: 0, list: [] } });
  // (nur die Proben: Was der Start selbst plant, bleibt außen vor)
  g.queue = [];
  const lief = [];
  g.later(0, () => lief.push('a'));
  g.later(0, () => {
    throw new Error('Probe: geplant eins');
  });
  g.later(0, () => lief.push('c'));
  g.later(0, () => {
    throw new Error('Probe: geplant zwei');
  });
  g.later(0, () => lief.push('e'));
  g.later(60, () => lief.push('später'));
  let flog = null;
  try {
    g.update(1 / 30, { steer: 0, throttle: 0, brake: 0 });
  } catch (e) {
    flog = e;
  }
  ok(lief.join(',') === 'a,c,e', `Game.later: Nach einem Fehler liefen die übrigen fälligen nicht (${lief.join(',')})`);
  ok(flog?.message === 'Probe: geplant eins', `Game.later: Der erste Fehler fliegt nicht weiter wie bisher (Spielschleife: Fehlerkasten „Bild“, Prüfstände: laut) – ${flog ? flog.message : 'nichts'}`);
  ok(meldet('Bild', 'Probe: geplant zwei') === 1, 'Game.later: Der zweite Fehler steht nicht im Fehlerkasten');
  ok(g.queue.length === 1 && !lief.includes('später'), `Game.later: ${g.queue.length} statt einer Kleinigkeit warten noch`);
}

// --- 6. XxlWorld: Jeder Zuhörer bekommt jedes Ereignis, und die Welt rechnet ihr Bild zu Ende ---------------------------
// (die Welt braucht die Landschaft: Schlug ihr Laden oben fehl, fehlt die Welt)
const welt = await import('./lib/xxlwelt.mjs').catch((e) => ok(false, `XxlWorld: Welt nicht gebaut (${e.message})`));
if (welt) {
  const W = welt.makeWorld({ traffic: false, gegen: false });
  W.start();
  const xxl = W.xxl;
  // ein Bild mit zwei Ereignissen der Fahrt und dem Halt am Brunnen ('rest')
  let spritze = true;
  const T = xxl.trip;
  const { vorDemBrunnen } = await import('./lib/brunnenhalt.mjs');
  const ort = vorDemBrunnen(T);
  W.p.s = T.s;
  W.step(ort.spotS - T.s + 1, 6);
  ok(xxl.arrival.pending?.sec === ort, 'XxlWorld: Halt am Brunnen nicht erreicht');
  const tripUpdate = T.update;
  T.update = function (...a) {
    const ev = tripUpdate.apply(this, a);
    return spritze ? [...ev, { type: 'probe', n: 1 }, { type: 'probe', n: 2 }] : ev;
  };
  let fertig = false;
  const ju = xxl.junctions.update;
  xxl.junctions.update = function (...a) {
    if (spritze) fertig = true;
    return ju.apply(this, a);
  };
  const got = { a: [], b: [] };
  const name = (e) => e.type + (e.n ?? '');
  xxl.on((e) => {
    if (e.type !== 'probe' && e.type !== 'rest') return;
    got.a.push(name(e));
    if (e.type === 'rest') ok(e.sec === ort && e.place === ort.place, 'XxlWorld: Halt am falschen Brunnen');
    if (e.n === 1) throw new Error('Probe: Zuhörer');
  });
  xxl.on((e) => (e.type === 'probe' || e.type === 'rest') && got.b.push(name(e)));
  let flog = null;
  try {
    W.step(0.01, 0.1); // steht im Fenster: Arrival meldet nach den beiden Proben „rest“
  } catch (e) {
    flog = e;
  }
  spritze = false;
  ok(got.b.join(',') === 'probe1,probe2,rest' && got.a.join(',') === 'probe1,probe2,rest', `XxlWorld: Nach einem Fehler bekamen nicht alle jedes Ereignis (erster ${got.a.join(',')}, zweiter ${got.b.join(',') || 'nichts'})`);
  ok(fertig && !flog, `XxlWorld: Die Welt rechnete ihr Bild nicht zu Ende${flog ? ' (' + flog.message + ')' : ''}`);
  ok(meldet('Welt', 'Probe: Zuhörer') === 1, 'XxlWorld: Der Fehler steht nicht im Fehlerkasten');
}

console.error = echtError;
const erlaubt = ERLAUBT.length;
console.log(fails ? `rueckrufe-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `rueckrufe-test: alles gut (${checks} Prüfungen; ${quellen.length} Dateien gelesen, ${erlaubt} Schleifen mit Grund ungeschützt; Sprachausgabe, Landschaft, Vollbild, Game.later, XxlWorld mit werfendem Rückruf)`);
process.exit(fails ? 1 : 0);

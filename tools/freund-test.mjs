// „Ich frage für einen Freund“ (src/game/freund.js) mit der echten Satzwarteschlange. node tools/freund-test.mjs
import assert from 'node:assert/strict';
import { Freund, FREUND, FREUND_FRAGEN, FREUND_CHAT } from '../src/game/freund.js';
import { FACTS } from '../src/game/parts/ereignisse.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { mitStimme } from './lib/stimme.mjs';

const FRAGEN = new Map(FREUND_FRAGEN.map((f) => [f.frage, f]));

// Die Texte: jede Frage mit der Floskel, kurz genug für Ansage und Chat, Stichworte, die es gibt.
for (const f of FREUND_FRAGEN) {
  assert.match(f.frage, /Ich frage( nur)?( mal)? für einen Freund\.$/, f.id);
  assert.ok(f.frage.length <= 95 && !/\d/.test(f.frage), `Frage zu lang oder mit Ziffern: ${f.frage}`);
  assert.ok(f.chat.length >= 3, `${f.id}: weniger als drei Antworten`);
  for (const k of f.wenn?.split(' ') ?? []) assert.ok(FACTS[k], `${f.id}: Stichwort ${k}`);
}
const zeilen = [...FREUND_FRAGEN.flatMap((f) => f.chat), ...FREUND_CHAT];
assert.equal(new Set(zeilen).size, zeilen.length, 'eine Antwort steht doppelt');
for (const z of zeilen) assert.ok(z.length <= 92, `Chatzeile zu lang: ${z}`);

function probe(teste, stimme) {
  mitStimme(({ spricht, takt }) => {
    const { game: g } = makeStream({ seed: 17 });
    const saetze = spricht(g);
    const fragen = () => saetze.filter((s) => FRAGEN.has(s.text)).map((s) => FRAGEN.get(s.text).id);
    const chat = [];
    g.chat = (text, name) => chat.push({ text, name });
    // ruhige Fahrt: kein Studio, keine Durchsage in der Nähe
    g.studio.soon = () => false;
    g.folgeIn = () => Infinity;
    g.navi.target = null;
    g.t = g.freund.faellig;
    const bild = (dt = 0) => {
      g.t += dt;
      takt();
      g.freund.update();
    };
    teste(g, bild, fragen, chat, saetze);
  }, stimme);
}

// Der Anlass geht vor, und jeder Anlass bekommt seine eigene Frage.
const ANLASS = {
  recht: (g) => g.ds.moment('blitz'),
  schaden: (g) => g.ds.moment('rempler'),
  zucker: (g) => g.ds.moment('laden'),
  spende: (g) => g.ds.moment('spende', 'Test'),
  stau: (g) => { g.stuck = true; },
  wlan: (g) => { g.funklochT = g.t - 20; },
};
assert.deepEqual(Object.keys(ANLASS).sort(), FREUND_FRAGEN.filter((f) => f.anlass).map((f) => f.id).sort());
for (const [id, los] of Object.entries(ANLASS)) probe((g, bild, fragen) => {
  bild();
  assert.deepEqual(fragen(), [], 'eine allgemeine Frage wartet erst auf einen Anlass');
  los(g);
  bild();
  assert.deepEqual(fragen(), [id]);
});

// Ohne Anlass kommt nach einer Weile eine allgemeine, danach ist lange Ruhe.
probe((g, bild, fragen) => {
  bild(FREUND.anlass + 1);
  assert.equal(fragen().length, 1);
  assert.ok(!FREUND_FRAGEN.find((f) => f.id === fragen()[0]).anlass);
  bild(30);
  g.ds.moment('blitz');
  bild(FREUND.abstand[0] - 31);
  assert.equal(fragen().length, 1, 'die nächste Frage kam zu früh');
});

// Nie in eine Szene, eine andere Stimme, eine bezahlte Durchsage oder kurz vor eine Folge hinein.
const STOERT = {
  folge: (g) => { g.tv = {}; },
  halt: (g) => { g.halt = {}; },
  laden: (g) => { g.akku.charging = {}; },
  automat: (g) => { g.kaugummi.run = {}; },
  funkloch: (g) => { g.funkloch = 5; },
  vorbei: (g) => { g.over = { reason: 'verhaftet' }; },
  stimme: (g) => g.speech.say('Der Brunnen ist zugefroren.', 'board'),
  pause: (g) => { g.voiceUntil = g.t; },
  durchsage: (g) => { g.ds.pending = {}; },
  extra: (g) => { g.ds.extra = 1; },
  luecke: (g) => { g.dsHold = g.t + 5; },
  studio: (g) => { g.studio.soon = () => true; },
  gleich: (g) => { g.folgeIn = () => 6; },
};
for (const [fall, los] of Object.entries(STOERT)) probe((g, bild, fragen) => {
  g.ds.moment('blitz');
  los(g);
  bild();
  assert.deepEqual(fragen(), [], fall);
});

// Verlorene Stimme und abgebrochene Frage lösen auch ohne ausdrückliches onDrop keine Antwort aus.
// Ohne aktivierte Stimme ist die vollständig gezeigte Frage dagegen beabsichtigt.
for (const ende of ['aus', 'fehler', 'hakt', 'stumm']) probe((g, bild, fragen, chat, saetze) => {
  const sp = g.speech;
  const geplante = [];
  g.later = (dt, fn) => geplante.push(fn);
  if (ende === 'stumm') sp.enabled = false;
  if (ende === 'hakt') globalThis.window.speechSynthesis.speak = () => {};
  g.freund.stelle(FREUND_FRAGEN[0]);
  bild(0.1);
  if (ende === 'aus') {
    sp.pause(true);
    sp.enabled = false;
    sp.stopAll();
    sp.pause(false);
  } else if (ende === 'fehler') sp.current.u.onerror({ error: 'interrupted' });
  for (let i = 0; i < 400; i++) bild(0.05);
  for (const fn of geplante) fn();
  assert.equal(chat.length, ende === 'stumm' ? 3 : 0, ende);
  assert.equal(saetze[0].ganz, ende === 'stumm', ende);
  assert.ok(!sp.busy && !sp.queue.length);
});

// Drei Antworten von drei Leuten: zwei auf die Frage, dazwischen eine auf den Freund, alle erst nach dem letzten Wort,
// auch wenn die Stimme langsamer spricht als geschätzt. Bricht die Frage kurz vor Schluss ab, antwortet keiner.
for (const tempo of [1, 1.5, 2]) for (const f of FREUND_FRAGEN) {
  let dauer = 0;
  for (const abbruch of [false, true]) probe((g, bild, fragen, chat, saetze) => {
    const spaeter = [];
    g.later = (dt, fn) => spaeter.push({ t: g.t + dt, fn });
    const los = g.t;
    g.freund.stelle(f);
    // Die langsame Stimme meldet ihren Beginn. Ohne Startsignal würde hier der Notstopp die Frage beenden.
    if (tempo > 1) g.speech.current.u.onstart();
    const satz = saetze.at(-1);
    assert.equal(satz.text, f.frage);
    let ende = null;
    while (g.t < los + 40) {
      bild(1 / 30);
      if (abbruch && ende === null && g.t - los > dauer - 0.2) {
        assert.equal(satz.bis, null, 'der Abbruch kam zu spät für diese Probe');
        g.speech.cancelCurrent(true);
      }
      if (ende === null && satz.bis !== null) ende = g.t;
      for (const s of spaeter.splice(0)) {
        if (s.t > g.t) spaeter.push(s);
        else s.fn();
      }
      if (ende === null) assert.equal(chat.length, 0, `${f.id}, Tempo ${tempo}: die Antwort kommt vor dem Ende der Frage`);
    }
    assert.ok(ende !== null, 'die Frage endet nie');
    assert.equal(chat.length, abbruch ? 0 : 3, `${f.id}, Tempo ${tempo}`);
    assert.equal(satz.ganz, !abbruch);
    if (abbruch) return;
    dauer = ende - los;
    assert.ok(f.chat.includes(chat[0].text) && FREUND_CHAT.includes(chat[1].text) && f.chat.includes(chat[2].text));
    assert.equal(new Set(chat.map((c) => c.name)).size, 3);
  }, { tempo });
}

// Auch wenn der Vorrat mitten in einer Frage leer wird, sagen nie zwei Leute dasselbe.
for (let seed = 1; seed <= 200; seed++) {
  const chat = [];
  const g = {
    t: 0, voiceUntil: 0, ui: { adam: () => ({}) }, later: (dt, fn) => fn(), chat: (text) => chat.push(text),
    speech: { say: (text, wer, o) => { o.onStart(6); o.onEnd(); } },
  };
  const freund = new Freund(g);
  freund.reset(seed);
  for (const f of [...FREUND_FRAGEN, ...FREUND_FRAGEN, ...FREUND_FRAGEN]) {
    chat.length = 0;
    freund.stelle(f);
    assert.equal(new Set(chat).size, 3, `Keim ${seed}, ${f.id}: ${chat.join(' | ')}`);
  }
}

// Anderthalb Stunden Stream: Jede Frage stimmt, wenn sie beginnt, keine redet jemandem hinein, keine kommt zweimal.
mitStimme(({ spricht, takt }) => {
  const s = makeStream({ seed: 13, driver: DRIVERS.zuegig, charge: true, live: true, wallet: 15000 });
  const g = s.game;
  const saetze = spricht(g);
  const zeile = g.ui.adam;
  const gestellt = [];
  g.ui.adam = (text, ...rest) => {
    const f = FRAGEN.get(text);
    if (f) gestellt.push({ id: f.id, t: g.t, passt: g.freund.passt(f), frei: !g.tv && !g.charging && !g.automat && !(g.funkloch > 0) });
    return zeile(text, ...rest);
  };
  while (g.t < 5400 && !g.over) {
    s.step(s.DT);
    takt();
  }
  assert.ok(gestellt.length >= 2 && gestellt.length <= 14, `${gestellt.length} Fragen in ${Math.round(g.t / 60)} Minuten`);
  assert.equal(new Set(gestellt.map((x) => x.id)).size, Math.min(gestellt.length, FREUND_FRAGEN.length));
  for (const [i, x] of gestellt.entries()) {
    assert.ok(x.passt && x.frei, x.id);
    if (i) assert.ok(x.t - gestellt[i - 1].t >= FREUND.abstand[0]);
  }
  for (const [i, x] of saetze.entries()) if (FRAGEN.has(x.text) && i) assert.ok(saetze[i - 1].bis !== null && saetze[i - 1].bis <= x.von, x.text);
  console.log('Für einen Freund:', gestellt.map((x) => `${(x.t / 60).toFixed(0)} min ${x.id}`).join(', '));
}, { tempo: 1.15 });

// Überraschungen mit der echten Satzwarteschlange und der Uhr des Spiels. node tools/oha-test.mjs
import assert from 'node:assert/strict';
import { aussprache } from '../src/speech.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { mitStimme } from './lib/stimme.mjs';

const istRuf = (s) => s.voice === 'adam' && /^Oha\b/.test(s.text);
const geschenke = (g, count) => g.onStream({ type: 'sub', kind: 'gift', count, amount: 5 * count });

// Erst die Meldung von James, bei 20 Geschenken die Reaktion. Auch auf dem alten Zweig ausführbar.
mitStimme(({ spricht, takt }) => {
  const s = makeStream({ seed: 13 });
  const g = s.game;
  const log = spricht(g);
  geschenke(g, 10);
  s.step(s.DT);
  takt();
  assert.ok(!log.some(istRuf));
  geschenke(g, 20);
  s.step(s.DT);
  takt();
  assert.ok(log.some(istRuf), 'Keine Antwort auf 20 verschenkte Abos trotz freier Stimme');
  assert.ok(g.voiceUntil > g.t, 'Das Radio muss auch bei der kurzen Reaktion leiser bleiben');
});
assert.equal(aussprache('Oha!'), 'Oha!');

function probe(teste) {
  mitStimme(({ spricht, takt }) => {
    const { game: g } = makeStream({ seed: 17 });
    const saetze = spricht(g);
    const rufe = () => saetze.filter(istRuf);
    const zeit = (dt) => {
      // Vor großen Sprüngen den letzten Satz samt Sprechpause auslaufen lassen.
      if (dt > 60) {
        g.t += 30;
        takt();
        dt -= 30;
      }
      g.t += dt;
      takt();
      g.oha.ruf();
    };
    g.t = 60;
    teste(g, zeit, rufe, saetze);
  });
}

// Wenn die Stimme belegt ist, nur das Gesicht. Auch nach dem letzten Wort kein nachgeholter Ruf.
probe((g, zeit, rufe, saetze) => {
  let miene = '';
  g.onMood = (m) => { miene = m; };
  g.speech.say('Der Brunnen ist zugefroren.', 'board');
  geschenke(g, 20);
  zeit(0.1);
  assert.equal(miene, 'startled');
  zeit(10);
  zeit(1);
  assert.ok(saetze[0].ganz);
  assert.equal(rufe().length, 0);
});

// Auch die reservierte Stille vor und nach einer Durchsage bleibt frei,
// selbst wenn die Stimme selbst inzwischen nichts sagt.
probe((g, zeit, rufe) => {
  g.voiceUntil = g.t + 2.5;
  geschenke(g, 20);
  zeit(0.1);
  zeit(3);
  assert.equal(rufe().length, 0, 'Oha in der Sprechpause');
  geschenke(g, 20);
  zeit(0.1);
  assert.equal(rufe().length, 1, 'Auch der nächste Anlass blieb stumm');
});

// Das Studio liest wirklich vor, dann reagiert Mini Adam. Auch Abbrüche lösen in Speech onEnd aus.
for (const abbruch of [false, true]) probe((g, zeit, rufe, saetze) => {
  g.studio.donated('Test', 100);
  g.studio.update();
  for (let i = 0; i < 50 && !saetze.length; i++) zeit(0.05);
  assert.ok(saetze[0]?.voice.startsWith('sprachstudio'));
  if (abbruch) g.speech.cancelCurrent(true);
  for (let i = 0; i < 400; i++) zeit(0.05);
  assert.equal(rufe().length, abbruch ? 0 : 1);
  if (!abbruch) {
    const d = rufe()[0].von - saetze[0].bis;
    assert.ok(saetze[0].ganz && d >= 0 && d <= 0.7);
  }
});

// Ein abgebrochener Satz räumt über onEnd auf, löst aber keine Antwort aus.
// Früher war nur cancelCurrent(true) abgedeckt. Bei einem Stopp während des Sprechens,
// bei onerror und bei einem ausbleibenden Ende erkannte die Antwort den Abbruch nicht.
for (const art of ['spende', 'gebot']) for (const ende of ['normal', 'stumm', 'aus', 'abbruch', 'fehler', 'hakt']) {
  probe((g, zeit, rufe, saetze) => {
    const sp = g.speech;
    const anlaesse = [];
    const merke = g.oha.merke.bind(g.oha);
    g.oha.merke = (a, gilt) => {
      anlaesse.push(a);
      merke(a, gilt);
    };
    if (ende === 'stumm') sp.enabled = false;
    if (ende === 'hakt') globalThis.window.speechSynthesis.speak = () => {};
    if (art === 'spende') {
      g.studio.donated('Test', 100);
      g.studio.update();
    } else {
      g.later = (s, fn) => setTimeout(fn, 1000 * s);
      const ziel = { name: 'Leuna' };
      Object.assign(g.navi, { target: ziel, bidder: 'Test', bid: 120, cent: 0 });
      g.auction.said = null;
      g.announceTarget(ziel, true, '', true);
    }
    for (let i = 0; i < 50 && !saetze.length; i++) zeit(0.05);
    assert.ok(saetze[0]?.voice.startsWith(art === 'spende' ? 'sprachstudio' : 'board'));
    zeit(0.1);
    if (ende === 'aus') {
      sp.pause(true);
      sp.enabled = false;
      sp.stopAll();
    } else if (ende === 'abbruch') sp.cancelCurrent(true);
    else if (ende === 'fehler') sp.current.u.onerror({ error: 'interrupted' });
    for (let i = 0; i < 400; i++) zeit(0.05);
    const ganz = ende === 'normal' || ende === 'stumm';
    assert.deepEqual(anlaesse, ganz ? [art] : [], art + ' ' + ende);
    assert.equal(saetze[0].ganz, ganz);
    if (!ganz) assert.equal(rufe().length, 0);
    assert.ok(!sp.busy && !sp.queue.length);
  });
}

for (const fall of ['tv', 'halt', 'funkloch', 'automat', 'laden', 'stopp', 'vorbei', 'regen', 'zu spät', 'rempler']) probe((g, zeit, rufe) => {
  if (fall === 'regen') {
    g.weather.front = 0.01;
    g.weather.next = 0.6;
    g.updateWeather(0.1, 0);
    g.weather.active = false;
  } else if (fall === 'rempler') g.onNearMiss();
  else geschenke(g, 20);
  if (fall === 'tv' || fall === 'halt') g[fall] = {};
  if (fall === 'funkloch') g.funkloch = 10;
  if (fall === 'automat') g.kaugummi.run = {};
  if (fall === 'laden') g.akku.charging = {};
  if (fall === 'stopp') g.navi.stopping = true;
  if (fall === 'vorbei') g.over = { reason: 'verhaftet' };
  if (fall === 'rempler') {
    g.onCrash({ car: { s: g.player.s, speed: 20, len: 4.6, behavior: 'normal' }, lonOverlap: 3, latOverlap: 0.3, dx: 1, ds: 0 });
    assert.equal(g.stats.crashes, 1);
  }
  zeit(fall === 'zu spät' ? 0.701 : 0.01);
  assert.equal(rufe().length, 0, fall);
});

probe((g, zeit, rufe) => {
  g.onNearMiss();
  zeit(0.01);
  assert.equal(rufe()[0].text, 'Oha!');
});

// Auch die Pause nach dem letzten Satz gehört zur Frist. Die alte Reaktion belegt keinen Platz im Stundenlimit.
probe((g, zeit, rufe) => {
  g.speech.say('Willkommen!', 'board');
  zeit(5);
  geschenke(g, 20);
  g.oha.ruf();
  assert.equal(g.speech.queue.length, 1);
  zeit(0.71);
  assert.equal(rufe().length, 0);
  geschenke(g, 20);
  zeit(0);
  assert.equal(rufe().length, 1);
});

probe((g, zeit, rufe) => {
  g.world.chargeSpot = () => ({ post: 42 });
  const ruf = (art) => { g.oha.merke(art); zeit(0); };
  g.akku.offerHint();
  zeit(0);
  assert.equal(rufe().length, 1);
  zeit(239.99);
  ruf('blitz');
  assert.equal(rufe().length, 1);
  zeit(0.01);
  ruf('blitz');
  assert.equal(rufe().length, 2);
  zeit(240);
  ruf('blitz');
  ruf('laden');
  assert.equal(rufe().length, 2);
  for (let i = 0; i < 6; i++) {
    ruf(i % 2 ? 'blitz' : 'knapp');
    zeit(240);
  }
  ruf('raid');
  assert.equal(rufe().length, 8);
  zeit(3600 - 8 * 240);
  ruf('raid');
  assert.equal(rufe().length, 9);
});

// Zwei Stunden am Stück. Tatsächlicher Sprechbeginn, Mimik, Untertitel, Anlass und Einhaltung des gleitenden Fensters.
mitStimme(({ spricht, takt }) => {
  const s = makeStream({ seed: 13, driver: DRIVERS.zuegig, charge: true, live: true, wallet: 15000 });
  const g = s.game;
  const saetze = spricht(g);
  const anlass = new Map();
  const merke = g.oha.merke.bind(g.oha);
  g.oha.merke = (art, gilt) => {
    anlass.set(art, { t: g.t, gilt });
    merke(art, gilt);
  };
  let miene;
  const rufe = [];
  const zeile = g.ui.adam;
  g.onMood = (m) => { if (m === 'startled') miene = g.t; };
  g.ui.adam = (text, ...rest) => {
    if (/^Oha\b/.test(text)) {
      const art = g.oha.zuletzt;
      const { t, gilt } = anlass.get(art);
      rufe.push({
        t: g.t, text, art, miene, ab: t, gilt: !gilt || !!gilt(),
        frei: !g.tv && !g.automat && !g.charging && !(g.funkloch > 0) && !g.over,
        regen: g.weather.active && g.weather.level > 0,
      });
    }
    return zeile(text, ...rest);
  };
  while (g.t < 7200 && !g.over) {
    s.step(s.DT);
    takt();
  }
  assert.ok(g.t >= 7200 && rufe.length > 0);
  assert.equal(saetze.filter(istRuf).length, rufe.length);
  for (const [i, r] of rufe.entries()) {
    assert.equal(r.miene, r.t);
    assert.ok(r.t - r.ab >= 0 && r.t - r.ab <= 0.7);
    assert.ok(r.gilt && r.frei);
    if (r.text.includes('nass')) assert.ok(r.art === 'regen' && r.regen);
    if (r.text.includes('Eskalation')) assert.equal(r.art, 'spende');
    if (r.text.includes('Wow')) assert.equal(r.art, 'gebot');
    if (r.text.includes('groß')) assert.equal(r.art, 'raid');
    if (r.text.includes('lieb')) assert.equal(r.art, 'abos');
    if (r.text.includes('laden')) assert.equal(r.art, 'laden');
    if (i) {
      assert.notEqual(rufe[i - 1].art, r.art);
      assert.ok(r.t - rufe[i - 1].t >= 240);
    }
    if (i >= 8) assert.ok(r.t - rufe[i - 8].t >= 3600);
  }
  for (const [i, satz] of saetze.entries()) {
    if (!istRuf(satz)) continue;
    assert.ok(rufe.some((r) => r.text === satz.text && r.t === satz.von));
    if (i) assert.ok(saetze[i - 1].bis !== null && saetze[i - 1].bis <= satz.von);
    if (satz.bis !== null) assert.ok(satz.ganz);
  }
  console.log('Oha!', rufe.length, 'Rufe in zwei Stunden.', rufe.map((r) => r.art).join(', '));
}, { tempo: 1.15 });

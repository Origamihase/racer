// Abstimmung beim Einparken. Ausgewertet werden die sichtbaren Zeilen, nicht die vorab gezogenen Stimmen.
import assert from 'node:assert/strict';
import { abschnitt, druck, HALTE, neben } from './lib/parkluecke.mjs';
import { places } from '../src/map/graph.js';
import { buchtOf } from '../src/world/xxl/plan.js';
import { LADEN_ORTE, LADEN_SZENE } from '../src/data-platzladen.js';
import { MARKT_ORTE, MARKT_SZENE } from '../src/data-weihnachtsmarkt.js';
import { MARKT } from '../src/game/gags.js';
import { mitStimme } from './lib/stimme.mjs';

const ort = (key, laden, seed, money = 100) => {
  const sec = abschnitt(places.find((p) => p.key === key), false);
  const b = buchtOf(sec);
  const [s, x] = HALTE(b)[seed % 5];
  const S = neben(sec, { markt: { huetten: [{}], laden } }, s, x, { money, seed });
  return { ...S, b, sec };
};

const berlin = ort('Berlin', 'shopVeg', 1);
const amStand = berlin.g.markt.angebot(berlin.sec);
assert.ok(amStand.length > 1 && amStand.some((e) => e.t === 'eine Berliner Birne'), 'In Berlin gibt es keine Auswahl neben der Birne');

let anzahl = 0;
let solo = 0;
let gesprochen = 0;
const einstiege = new Set();
let dazu = -Infinity;
// Dieselbe Szene, dasselbe Sprechtempo und derselbe Haltepunkt. Die Dauer hängt auch vom
// Vorlesen von Zahlen ab (etwa bei der Currywurst), deshalb je Artikel mit und ohne Wahl.
function ohneWahl(key, laden, seed, e) {
  const { g, step } = ort(key, laden, seed);
  return mitStimme(({ spricht, takt }) => {
    spricht(g);
    g.markt.angebot = () => [e];
    g.markt.hinweis();
    assert.equal(druck({ g }), 'einparken');
    let aus;
    step(60, () => {
      takt();
      if (g.markt.run?.phase === 'ausparken') aus ??= g.t;
    });
    assert.ok(aus);
    return aus;
  });
}

function kaufe(key, laden, seed, money = 100) {
  const mit = mitStimme(({ spricht, takt }) => {
    const { g, log, sec, step } = ort(key, laden, seed, money);
    const saetze = spricht(g);
    const angebot = g.markt.angebot(sec);
    if (!angebot.length) {
      assert.ok(!g.markt.press() && !g.markt.run);
      return;
    }
    const preise = new Map(angebot.map((e) => [e.t, g.gags.preisHoechstens(laden, e)]));
    const reden = laden === MARKT ? MARKT_SZENE : LADEN_SZENE;
    assert.ok(angebot.every((e) => reden[e.t] && preise.get(e.t) <= money));
    g.markt.hinweis();
    assert.equal(druck({ g }), 'einparken');
    const r = g.markt.run;
    // Bei 1703 und 1704 begegnet derselbe Nick zweimal hintereinander.
    if (!anzahl && r.wahl) g.markt.n = 1702;
    const frage = log.toast.find((a) => a.key === 'kaufwahl');
    const optionen = frage?.text.split('? ')[1]?.split(' · ').map((t, i) => {
      assert.ok(t.startsWith(i + 1 + ') '));
      return t.slice(3);
    });
    let tresen = null;
    let aus = null;
    let parkt = null;
    step(60, () => {
      takt();
      if (r.phase === 'aus') parkt ??= g.t;
      if (r.phase === 'rede') tresen ??= g.t;
      if (r.phase === 'ausparken') aus ??= g.t;
    });
    assert.ok(tresen && aus && parkt && !g.markt.run);
    assert.ok(g.money >= 0 && log.zahlungen === 1);
    const stimmen = log.chat.filter((a) => /^(die )?[123]!?$/.test(a.text));
    const einladung = saetze.filter((s) => s.voice === 'adam' && s.von < parkt);
    assert.ok(log.chat.every((a) => a.name !== 'Mini Adam'));
    if (angebot.length === 1) {
      solo++;
      assert.ok(!frage && !stimmen.length && !einladung.length);
      return;
    }
    anzahl++;
    if (einladung.length) {
      gesprochen++;
      einstiege.add(einladung[0].text);
      assert.ok(einladung.length === 1 && einladung[0].ganz && einladung[0].bis < tresen);
    }
    assert.ok(optionen && [2, 3].includes(optionen.length) && new Set(optionen).size === optionen.length);
    assert.ok(optionen.every((t) => preise.has(t)));
    const damals = LADEN_ORTE[key];
    if (damals?.laden === laden) for (const t of damals.t) if (preise.has(t)) assert.ok(optionen.includes(t));
    const punkte = optionen.map(() => 0);
    const sieg = log.toast.filter((a) => a.key === 'kaufwahl')[1];
    assert.ok(sieg && sieg.t < tresen);
    assert.ok(stimmen.length >= 3 && stimmen.length <= 4);
    for (let i = 1; i < stimmen.length; i++) {
      const abstand = stimmen[i].t - stimmen[i - 1].t;
      assert.ok(abstand >= 0.89 && abstand <= 1.11, key + ' mit ' + abstand + ' s zwischen zwei Stimmen');
    }
    const nicks = stimmen.map((a) => a.name.toLowerCase());
    assert.equal(new Set(nicks).size, stimmen.length, 'Zwei Stimmen vom selben Nick in ' + key + ' · ' + nicks.join(', '));
    for (const a of stimmen) {
      assert.ok(a.t > frage.t && a.t < sieg.t);
      const n = Number(a.text.match(/[123]/)[0]);
      assert.ok(n <= punkte.length);
      punkte[n - 1]++;
    }
    const max = Math.max(...punkte);
    const i = punkte.indexOf(max);
    assert.equal(i, punkte.lastIndexOf(max));
    assert.ok(sieg.text.includes((i + 1) + ' gewinnt · ' + optionen[i] + ' · ' + max + ' von ' + stimmen.length));
    assert.equal(r.what.t, optionen[i]);
    assert.ok(log.toast.some((a) => a.key === 'mitleid' && a.text.includes(': ' + (r.what.kurz ?? optionen[i]) + ' ·')));
    return { ende: aus, artikel: r.what };
  });
  if (mit) {
    const delta = mit.ende - ohneWahl(key, laden, seed, mit.artikel);
    assert.ok(delta <= 1 + 1e-9, key + ' dauert ' + delta + ' s länger');
    dazu = Math.max(dazu, delta);
  }
}

// Alle Orte mit festem Kauf und alle 33 Weihnachtsmärkte, auch bei kleinem Budget.
for (const [key, { laden }] of Object.entries(LADEN_ORTE)) {
  kaufe(key, laden, anzahl + solo);
  kaufe(key, laden, anzahl + solo, 3);
}
for (const key of Object.keys(MARKT_ORTE)) kaufe(key, MARKT, anzahl + solo);
assert.ok(anzahl > 30 && solo > 0 && gesprochen > 0 && gesprochen < anzahl);
assert.ok(einstiege.size >= 2);

// Wechsel der Auswahl, Gewinnanteil des örtlichen Artikels und ein eigener Zufall.
let orte = 0;
for (const [key, { laden, t }] of Object.entries(LADEN_ORTE)) {
  const { g, sec } = ort(key, laden, 11);
  const dinge = g.markt.angebot(sec);
  assert.ok(dinge.every((e) => !e.ort || e.ort === key));
  if (dinge.length < 2) continue;
  let vorher = '';
  let siege = 0;
  let frage;
  for (let i = 0; i < 1000; i++) {
    const w = g.markt.wahl.plane(dinge, t, g.gags.fund.laden[laden]);
    const auswahl = w.auswahl.map((e) => e.t);
    assert.ok(auswahl.includes(t[0]));
    if (w.what.t === t[0]) siege++;
    if (w.frage) {
      assert.notEqual(w.frage, frage);
      frage = w.frage;
    }
    const heute = (dinge.length > 2 ? auswahl.sort() : auswahl).join('|');
    assert.notEqual(heute, vorher);
    vorher = heute;
  }
  assert.ok(siege > 400 && siege < 600, key + ' ' + siege);
  orte++;
}
console.log(anzahl, 'Abstimmungen,', solo, 'ohne Wahl,', gesprochen, 'Einladungen,', orte, 'Orte mit örtlichem Favoriten. Höchstens', dazu, 's länger.');

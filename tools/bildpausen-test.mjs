// #549 – Die Vorarbeit in der Fahrt darf ein Bild nicht unnötig aufhalten.
// Prüfen, wie viel in einem Schritt passiert. Stoppuhrwerte hängen vom Gerät ab.
import assert from 'node:assert/strict';
import { gehweg, WEG } from '../src/world/kit/stadtleben.js';
import { goalName } from '../src/world/kit/layout.js';
import { places } from '../src/map/graph.js';
import { NaviScreen } from '../src/map/navview.js';

// Die beiden Bahnen eines langen Gehwegs beruhen aufeinander. Dazwischen darf ein Bild vergehen.
for (const side of [1, -1]) {
  const plan = { len: 1500, items: [], squares: [], fountains: [], gehweg: { sperren: [{ side, u0: 60, u1: 70 }] } };
  const rechts = gehweg(plan, () => {}, 1);
  const links = gehweg(plan, () => {}, -1);
  for (const weg of [rechts, links]) {
    assert.equal(typeof weg.next, 'function', 'Beide Spuren entstehen noch am Stück');
    assert.equal(weg.next().done, false, 'Keine Pause zwischen den Spuren');
  }
  for (const weg of [links, rechts]) {
    const { done, value: g } = weg.next();
    assert.ok(done && g.ok[25 / WEG.takt], 'Freies Stück am Anfang fehlt');
    const gesperrt = side === 1 ? rechts : links;
    assert.equal(g.ok[65 / WEG.takt], Number(weg !== gesperrt), 'Sperre auf der falschen Seite');
    assert.ok(g.c[25 / WEG.takt] < g.h[25 / WEG.takt], 'Spuren vertauscht');
  }
}

// Dieselbe untere Karte mit und ohne Ziel, Platz für die kleinste, mittlere und größte Schrift.
function karte(ziel, platz) {
  const target = ziel ? places.findIndex((p) => p.name === 'Lüneburg') : -1;
  const text = ziel ? '⛲ ' + goalName(places[target]) : 'Warte auf das nächste Gebot';
  const m = { trip: { target, km: 42 }, route: ziel, remainingKm: () => 4 };
  const messungen = [];
  let groesse;
  const ctx = {
    beginPath() {}, moveTo() {}, arcTo() {}, closePath() {}, fill() {},
    measureText(t) {
      if (t !== text) return { width: 120 };
      const px = parseInt(this.font.match(/(\d+)px/)[1]);
      messungen.push(px);
      return { width: t.length * px / 2 };
    },
    fillText(t) {
      if (t === text) groesse = parseInt(this.font.match(/(\d+)px/)[1]);
    },
  };
  const w = 28 + (ziel ? 46 : 50) + 120 + text.length * platz / 2;
  NaviScreen.prototype.drawBottom.call({ fahrt: m, drawProgress() {} }, ctx, m, { toTarget: '4 km' }, { wait: text }, w, 320, 'light');
  assert.equal(groesse, Math.min(ziel ? 21 : 20, Math.floor(platz)), 'Schriftgröße für ' + text);
  assert.equal(messungen.length, 1, text + ' wurde in diesen Größen gemessen: ' + messungen.join(', '));
}
for (const ziel of [true, false]) for (const platz of [ziel ? 15 : 16, 18.8, 24]) karte(ziel, platz);

// Dieselben Brunnen sofort und in wechselnden Teilen bauen. Keine fremden Figuren,
// Farben oder Wasserläufe nach der Pause und kein zusätzlicher Zufallswert.
{
  const { installDom } = await import('./lib/fakedom.mjs');
  installDom();
  const { W } = await import('../src/curve.js');
  const { createFountainKit } = await import('../src/world/kit/fountains.js');
  const { passOf } = await import('../src/world/kit/brunnenpass.js');
  const namen = ['Lüneburg', 'SkylineTV-LIVE-Stadt', 'Prag', 'Romanshorn', 'Friedrichshafen', 'Berlin'];
  const sofort = createFountainKit(W);
  const spaeter = createFountainKit(W);
  const schritte = namen.map((name) => {
    const pass = passOf(places.find((p) => p.key === name));
    const def = spaeter.ortsbrunnen(pass, name);
    sofort.hold(def);
    spaeter.hold(def);
    return { def, gen: spaeter.vorab(pass.kind, 9.5, def), vorher: sofort.geo(def), teile: 0 };
  });
  const w = Math.random;
  let wuerfe = 0;
  try {
    Math.random = () => { wuerfe++; return w(); };
    let weiter;
    do {
      weiter = false;
      for (const q of schritte) {
        if (q.gen.next().done) continue;
        if (!spaeter.built(q.def)) q.teile++;
        weiter = true;
      }
    } while (weiter);
  } finally {
    Math.random = w;
  }
  assert.equal(wuerfe, 0, 'Der Vorbau greift in den Zufall der Fahrt ein');
  for (const { def, vorher, teile } of schritte) {
    assert.ok(teile >= 2, def + ' hat vor dem fertigen Netz nur ' + teile + ' Pause(n)');
    const nachher = spaeter.geo(def);
    assert.deepEqual(nachher.info, vorher.info, def);
    for (const k of ['fixed', 'tint', 'gloss', 'water', 'light', 'roof']) {
      const a = vorher[k], b = nachher[k];
      assert.equal(!!a, !!b, def + ' ' + k);
      if (!a) continue;
      assert.deepEqual(b.index?.array, a.index?.array, def + ' ' + k);
      for (const [name, attr] of Object.entries(a.attributes)) {
        assert.deepEqual(b.attributes[name].array, attr.array, def + ' ' + k + ' ' + name);
      }
    }
    spaeter.unref(def);
    sofort.unref(def);
  }

  // Mikrofon und Garten sind bepflanzt. Nach dem Bau der grünen Netze muss auch
  // das zweite, winterliche Modell mehr als eine Pause zulassen.
  const name = 'SkylineTV-LIVE-Stadt';
  const pass = passOf(places.find((p) => p.key === name));
  const k = createFountainKit(W);
  const def = k.ortsbrunnen(pass, name);
  k.hold(def);
  const gruen = k.geo(def);
  const garten = k.gartenName(pass.kind, 9.5, gruen);
  const gang = k.vorab(pass.kind, 9.5, def, true);
  let brunnenTeile = 0, gartenTeile = 0;
  while (!gang.next().done) {
    if (!gruen.winter) brunnenTeile++;
    if (k.built(garten) && !k.geo(garten).winter) gartenTeile++;
  }
  assert.ok(brunnenTeile >= 3 && gartenTeile >= 3, 'Winterform am Stück: ' + [brunnenTeile, gartenTeile]);
  k.unref(def);
}

console.log('bildpausen-test: beide Gehwege, sechs Kärtchen und sechs Brunnen grün');

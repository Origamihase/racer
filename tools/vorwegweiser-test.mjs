// Vorwegweiser vor Erfurt (#549): Die große Schrifttextur kam erst beim Zeichnen auf die Grafikkarte.
// Den wirklichen Plan und die Texturen verwenden. Der Renderer zählt die Bestellungen und meldet das Freigeben.
import assert from 'node:assert/strict';
import { G, THREE } from './lib/xxlwelt.mjs';
import { Trip } from '../src/game/trip.js';
import { autoTarget, AHEAD } from '../src/world/xxl/plan.js';
import { Raten } from '../src/world/xxl/raten.js';
import { Fernnetze } from '../src/world/xxl/fernnetze.js';
import { Signs } from '../src/world/xxl/signs.js';
import { schriftZahl } from '../src/schrift.js';
import { keinWuerfel } from '../src/util.js';

const ort = (key) => G.places.find((p) => p.key === key);
const start = ort('Eisenach');
// Vorladen, Austauschen und Abbauen sind eine Fahrt. Bei jeder Wiederholung in der
// Rüttel-Probe müssen auch die Schilder, der Speicher und ihre Zähler neu anfangen.
{
  const T = new Trip({ start: start.node, place: start.i });
  T.update(T.s, T.x, 36);
  T.setTarget(ort('Erfurt').i, true);
  while (T.s < 2020) T.update(T.s + 5, autoTarget(T, null), 36);
  const { secs } = T.autobahnView();
  const raten = new Raten();
  const netze = new Fernnetze();
  raten.netze = netze;
  const track = new THREE.Group();
  const S = new Signs({ raten, s: T.s, scenery: { mats: { steel: new THREE.MeshBasicMaterial() } }, frames: { get: () => ({ track }) } });
  const geladen = [];
  let frei = 0;
  const renderer = {
    initTexture(tex) {
      geladen.push(tex);
      tex.addEventListener('dispose', () => frei++);
    },
  };
  const fern = T.s + AHEAD;
  S.sync(T, [[secs, secs]], fern, fern + 400, fern);
  const e = S.entries.find((q) => q.kind === 'vorweg');
  assert.ok(e, 'Auf dem Weg nach Erfurt fehlt der Vorwegweiser im Plan');
  const plane = (abschnitte, bis = fern) => {
    S.sync(T, [[abschnitte, abschnitte]], e.s, e.s, bis);
    S.attach();
  };
  const bild = () => {
    raten.takt();
    S.vorladen?.(renderer);
  };
  // Die geteilte Geometrie beim Vergleich der Zufallsfolgen in beiden Fahrten schon vorfinden.
  plane(secs, e.s);
  S.reset();
  const vorher = schriftZahl();
  plane(secs);
  const ms = raten.ms;
  for (const zeit of [0, Infinity]) {
    raten.ms = zeit;
    bild();
  }
  raten.ms = ms;
  for (const liste of [netze.offen, netze.neu]) {
    liste.push({});
    bild();
    liste.pop();
  }
  raten.zeit = ms / 2;
  S.vorladen?.(renderer);
  assert.equal(geladen.length, 0, 'Vorladen trotz belegtem Bild oder ohne Raten');
  // Hinter der Ausfahrt bleibt die verlassene Autobahn noch kurz in der Welt.
  S.world.view = { role: 'ghost' };
  bild();
  assert.equal(geladen.length, 0, 'Noch einen Wegweiser für die verlassene Autobahn geladen');
  S.world.view = { role: 'cur' };

  // Im ersten freien Bild genau einmal laden. Die Tafel bleibt bis zur normalen Baugrenze außerhalb der Szene.
  const { random } = Math;
  let wuerfe = 0;
  Math.random = keinWuerfel(() => (wuerfe++, random()));
  try {
    // Mit gestellter Uhr dauert die Bestellung genau eine Rate.
    const { now } = performance;
    // Nur der erste Aufruf entscheidet, ob Chromium das Schild für die Textur zurücklesen muss.
    const stifte = new WeakMap();
    const { createElement } = document;
    try {
      document.createElement = (tag) => {
        const c = createElement(tag);
        if (tag === 'canvas') {
          const { getContext } = c;
          c.getContext = (typ, opt) => {
            if (typ === '2d' && !stifte.has(c)) stifte.set(c, opt?.willReadFrequently);
            return getContext.call(c, typ, opt);
          };
        }
        return c;
      };
      performance.now = () => geladen.length * ms;
      bild();
      assert.equal(geladen.length, 1, 'Kein Vorladen im freien Bild');
      assert.equal(stifte.get(geladen[0].image), true, 'Die vorgeladene Beschriftung braucht schon beim ersten 2D-Aufruf willReadFrequently');
      assert.equal(raten.zeit, ms, 'Die Bildzeit enthält den Auftrag an die Grafikkarte nicht');
    } finally {
      document.createElement = createElement;
      performance.now = now;
    }
    plane(secs);
    bild();
    assert.equal(geladen.length, 1, 'Dieselbe Textur noch einmal bestellt');
    assert.equal(wuerfe, 0, 'Das Vorladen verändert die Zufallsfolge vor dem Schild');
    assert.equal(track.children.length, 0);
    assert.equal(S.list()[0].built, false);
    plane(secs, e.s);
    const schild = S.items.get(e.key);
    assert.equal(schild.group.parent, track);
    assert.ok(schild.mat.map === geladen[0], 'Trotz Vorladen kommt eine neue Textur');
    assert.equal(frei, 0);
    S.reset();
    assert.equal(frei, 1, 'Beim Abbau die Ladung genau einmal freigeben');
    const mit = wuerfe;
    wuerfe = 0;
    // Gegenprobe ohne freies Bild. Die Tafel muss trotzdem vollständig erscheinen.
    plane(secs, e.s);
    assert.ok(S.items.get(e.key).mat.map !== geladen[0]);
    assert.equal(wuerfe, mit, 'Die Zufallsfolge nach der Tafel hängt vom Vorladen ab');
    S.reset();
  } finally {
    Math.random = random;
  }

  // Gleicher Schlüssel, neuer Abschnitt und anderer Text. Auch eine noch nicht verbaute Textur wird freigegeben.
  plane(secs);
  bild();
  const neu = secs.map((c) => c.fork ? { ...c, fork: { ...c.fork, forced: !c.fork.forced } } : c);
  plane(neu, e.s);
  const ersatz = S.items.get(e.key);
  assert.notDeepEqual(ersatz.entry.texts, e.texts);
  assert.ok(ersatz.mat.map !== geladen[1], 'Das neue Schild trägt noch den alten Text');
  assert.equal(frei, 2);
  S.reset();
  plane(secs);
  bild();
  plane([]);
  assert.equal(frei, 3, 'Nach dem Zielwechsel bleibt die vorbereitete Tafel liegen');
  plane(secs);
  bild();
  S.reset();
  bild();
  assert.equal(geladen.length, 4);
  assert.equal(frei, geladen.length);
  assert.equal(schriftZahl(), vorher, 'Die Schrift der Tafel ist noch angemeldet');
}
console.log('Vorwegweiser auf der Fahrt nach Erfurt rechtzeitig geladen, angezeigt und freigegeben');

// Zielwechsel in Hanau und Hamburg (#549). Beim Umplanen wechseln die Schlüssel ganzer
// Straßenstücke und manchmal auch der Rahmen. Nur neue Daten brauchen neue Puffer auf der Grafikkarte.
import assert from 'node:assert/strict';
import { G, makeWorld, THREE } from './lib/xxlwelt.mjs';
import { kalender } from '../src/world/jahreszeit.js';
import { RATE_MS } from '../src/world/xxl/raten.js';
import { addProp, PROP, PropSet } from '../src/world/xxl/forest.js';

const ort = (name) => G.places.find((p) => p.name === name);
const W = makeWorld({ traffic: false, gegen: false });
const X = W.xxl;
const renderer = { initTexture() {} };
X.raten.ms = RATE_MS;
X.towns.kalender = kalender(Date.UTC(2026, 11, 29, 12), 'winter');
const v = 130 / 3.6;
const bild = () => X.raten.netze.bild(renderer, W.p.s, false);
const weg = new Set();

function strassen() {
  const netze = new Set();
  for (const p of X.pieces.values()) {
    for (const m of p.group.children) {
      if (!m.isMesh || m === p.fountain) continue;
      const g = m.geometry;
      assert(!weg.has(g), 'Eine bereits freigegebene Geometrie hängt in der Straße');
      assert(!netze.has(g), 'Zwei Stücke besitzen dieselbe Geometrie');
      netze.add(g);
    }
  }
  return netze;
}

// RowAttr teilt sich den Speicher mit den Stellvertretern der einzelnen Zeichenaufrufe.
const puffer = (a) => a.data ?? a;
function pflanzen() {
  const stand = new Map();
  for (const fv of X.frames.byId.values()) {
    if (!fv.props) continue;
    assert(fv.props.group.parent === fv.track, 'Bäume noch im vorigen Rahmen');
    for (const m of fv.props.meshes) {
      if (!m?.visible) continue;
      const lagen = puffer(m.instanceMatrix);
      const farben = puffer(m.instanceColor);
      stand.set(m, [lagen, lagen.version, farben, farben.version]);
    }
  }
  return stand;
}

function wechsel(start, von, ziel, s) {
  W.start(ort(start));
  X.trip.setTarget(ort(von).i, true);
  while (W.p.s < s) {
    W.step(Math.min(8, s - W.p.s), v);
    bild();
  }
  for (let i = 0; i < 32; i++) bild();
  const vorher = strassen();
  const baum = pflanzen();
  const spuren = new Set(X.pieces.values());
  const frei = (e) => {
    assert(!weg.has(e.target), 'Eine Geometrie wurde zweimal freigegeben');
    weg.add(e.target);
  };
  for (const g of vorher) g.addEventListener('dispose', frei);

  X.trip.setTarget(ort(ziel).i, true);
  W.step(v / 60, v);
  bild();
  const neue = [...X.pieces.values()].filter((p) => !spuren.has(p));
  assert.equal(neue.length, 2, start + ' prüft den Austausch der beiden Stücke nicht mehr');
  const jetzt = strassen();
  for (const g of vorher) assert.equal(weg.has(g), !jetzt.has(g), 'Beim Austausch falsch freigegeben');
  for (const g of jetzt) g.addEventListener('dispose', frei);
  const neu = [...jetzt].filter((g) => !vorher.has(g));
  const arbeit = [];
  for (const [m, daten] of pflanzen()) {
    if (daten.some((wert, i) => wert !== baum.get(m)?.[i])) arbeit.push(m.name);
  }
  if (start === 'Hanau') {
    assert.equal(neu.length, 3, 'Nur drei Straßennetze ändern sich an der Abzweigung in Hanau');
    assert.deepEqual(arbeit, [], 'Die unveränderten Bäume der Abzweigung ziehen in neue Puffer');
  } else {
    assert.equal(neu.length, 0, 'In Hamburg ändert sich nur das Ziel der Auffahrt');
    assert.deepEqual(arbeit.sort(), ['XXL-bush', 'XXL-decidWinter'], 'Nur Büsche und Laubbäume ändern ihre Daten');
  }
  X.reset();
  for (const g of jetzt) assert(weg.has(g), 'Beim Neustart fehlt die Freigabe');
}
wechsel('Hanau', 'Köln', 'Gelnhausen', 988);
wechsel('Hamburg', 'Berlin', 'Bremen', 1224);

// Auch bei gleicher Anzahl an Ecken müssen geänderte Markierungen und Indizes ankommen.
// Eine Übernahme darf nur einmal stattfinden, auch wenn Material und Form doppelt vorkommen.
{
  const stoff = new THREE.MeshBasicMaterial();
  const tafel = (marke, index = [0, 1, 2]) => {
    const form = new THREE.BufferGeometry();
    form.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 1, 1, 0, 0], 3));
    form.setAttribute('aMark', new THREE.Float32BufferAttribute([0, 0, marke], 1));
    form.setIndex(index);
    return new THREE.Mesh(form, stoff);
  };
  const vorher = tafel(1), daneben = tafel(1);
  const markierung = tafel(2), richtung = tafel(1, [0, 2, 1]), gleich = tafel(1), doppelt = tafel(1);
  const alt = vorher.geometry, zweite = daneben.geometry;
  X.raten.netze.uebernimmBelag({ group: new THREE.Group().add(vorher, daneben) }, { group: new THREE.Group().add(markierung, richtung, gleich, doppelt) });
  assert(gleich.geometry === alt, 'Der gleiche Belag kam nicht am richtigen Platz an');
  assert(doppelt.geometry === zweite, 'Der zweite gleiche Belag wurde unnötig neu geladen');
  assert(vorher.geometry !== alt && daneben.geometry !== zweite);
  assert.equal(markierung.geometry.attributes.aMark.getX(2), 2);
  assert.equal(richtung.geometry.index.getX(1), 2);
}

// Auch bei gleicher Länge und derselben Art können eine Farbe oder eine Lage wechseln.
const P = new PropSet(new THREE.Group());
function buche(x, farbe) {
  const plan = [];
  addProp(plan, PROP.bucheWinter, x, 1780, 1, 1, 1, 0, farbe);
  P.fill([plan], 0, null, null, true);
  const m = P.meshes[PROP.bucheWinter];
  return [puffer(m.instanceMatrix).version, puffer(m.instanceColor).version];
}
const a = buche(2, 0xffffff);
assert.deepEqual(buche(2, 0xffffff), a);
const b = buche(2, 0xff8800);
assert(b[1] > a[1], 'Neue Farbe nicht übertragen');
assert(buche(3, 0xff8800)[0] > b[0], 'Neue Lage nicht übertragen');
console.log('Zielwechsel in Hanau und Hamburg, Farbe, Lage und Freigabe in Ordnung');

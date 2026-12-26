// Baugruben im Spiel. Die Sperrung, die Kennungen und die übrigen Bestellungen
// bleiben wie vorher. Hier laufen alle drei Sorten Leitgeräte durch den echten
// Aufbau und Abbau. Auf der Fahrbahn ist +x rechts, die Fahrt wächst nach −z.
import { strict as assert } from 'node:assert';
import { makeWorld } from './lib/xxlwelt.mjs';
import { keinWuerfel } from '../src/util.js';
import { curveTable } from '../src/curve.js';
import { BAUFELD } from '../src/world/kit/palette.js';
import { bauGasse } from '../src/world/baustelle-plan.js';
import { Baustelle } from '../src/game/baustelle.js';

const sc = makeWorld({ traffic: false, gegen: false }).scenery;
const teile = [1, 3, 4, 6];
const s0 = 523.5;
const plan = (land) => Baustelle.prototype.bestellungen(s0, land);
const feld = (k) => sc.pools.get('bauFeld:' + k)?.[0];

// Jeder Zufallswurf beim Bau würde unter anderem den nächsten Wagen ändern.
// Die Kennungen der bisherigen Baken und Schilder bleiben unangetastet.
const holen = sc.acquire;
let gebaut = 0, wuerfe = 0;
sc.acquire = function (art, fabrik) {
  if (!art.startsWith('bauFeld:')) return holen.call(this, art, fabrik);
  const zufall = Math.random;
  Math.random = keinWuerfel(() => { wuerfe++; return zufall(); });
  try {
    gebaut++;
    return holen.call(this, art, fabrik);
  } finally {
    Math.random = zufall;
  }
};

// In den geraden Abschnitten sind die Grenzen konstant. Mit allen Ecken
// liegen daher auch Kanten und Flächen außerhalb der Gasse.
function lage(k, geo, versatz = 0) {
  const { position: p } = geo.attributes;
  const [von, bis] = k === 1 ? [120, 230] : k === 6 ? [570, 670] : [340, 460];
  let abstand = Infinity;
  for (let i = 0; i < p.count; i++) {
    // Auch die Schneide unten am Löffel zählt beim Versetzen des Baggers.
    const u = k * 100 - p.getZ(i);
    if (versatz && (u < 150 || u >= 162)) continue;
    const x = p.getX(i) + versatz;
    assert.ok(u >= von && u <= bis && Math.abs(x) <= 7.5, 'innerhalb der gesperrten Geraden');
    assert.ok(p.getY(i) >= 0.05 && p.getY(i) <= 3.2, 'über dem Belag und unter 3,20 m');
    const g = bauGasse(u);
    abstand = Math.min(abstand, k === 1 || k === 6 ? g.left - x : x - g.right);
  }
  return abstand;
}

// Das Kiesbett in Feld C hatte einen durchgehenden, rechteckigen Streifen je Meterstück.
// An der ebenen Sohle die Breite und den Versatz der seitlichen Kanten messen.
function kiesbett(geo) {
  const pos = geo.attributes.position;
  const rand = new Set();
  const farben = new Set();
  let flaeche = 0;
  for (let i = 0; i < (geo.index?.count ?? pos.count); i += 3) {
    const e = [i, i + 1, i + 2].map(j => geo.index?.getX(j) ?? j);
    if (!e.every(j => Math.abs(pos.getY(j) - 0.08) < 1e-5)) continue;
    const x = e.map(j => pos.getX(j));
    const z = e.map(j => pos.getZ(j));
    const teil = ((x[2] - x[0]) * (z[1] - z[0]) - (x[1] - x[0]) * (z[2] - z[0])) / 2;
    assert.ok(teil > 0, 'Dreieck im Kiesbett umgeschlagen');
    flaeche += teil;
    for (let k = 0; k < 3; k++) {
      const l = (k + 1) % 3;
      if (Math.abs(x[k] - x[l]) > 1.8 && Math.abs(z[k] - z[l]) < 0.04) rand.add(z[k]);
    }
    farben.add(Math.round(1000 * geo.attributes.color.getX(e[0])));
  }
  assert.ok(flaeche > 75 && flaeche < 100, 'Über die ganze Länge liegt Schotter');
  assert.ok(rand.size < 4, 'Durchgehende Querlinien im Kiesbett: ' + rand.size);
  assert.ok(farben.size >= 6, 'Zu grobe Farbstufen im Schotter');
}
for (const c of [...BAUFELD.erde, ...BAUFELD.sohle, ...BAUFELD.kante]) {
  const rot = c >> 16;
  const gruen = (c >> 8) & 255;
  assert.ok(rot <= 128 && rot - gruen <= 24, 'Aushub leuchtet ziegelrot');
}

for (const [land, art] of [['DE', 'bake'], ['GB', 'kegel'], ['US', 'fass']]) {
  sc.reset();
  gebaut = 0;
  sc.keepOut = (x, s, fahrbahn) => !fahrbahn;
  const baken = plan(land).filter(([typ]) => typ === 'baken');
  assert.equal(baken.length, 8);
  assert.ok(baken.every(([, , d]) => d.geraet === art));
  // Vor oder nach Aufbau des Straßenstücks: beide Wege nach placeRequest.
  if (land === 'GB') sc.update(s0, 0);
  for (const [typ, s, daten] of baken) sc.request(typ, s, daten);
  sc.update(s0, 0);
  assert.equal(sc.requests.length, 8);
  assert.equal(gebaut, teile.length);
  assert.equal(wuerfe, 0);
  assert.equal(sc.requests.filter((r) => r.blocked).length, 0);
  assert.equal([...sc.pools.keys()].filter((t) => t.startsWith('bauFeld:')).length, teile.length);
  let dreiecke = 0, abstand = Infinity;
  const frei = new Set();
  const felder = teile.map(feld);
  for (const k of teile) {
    const m = feld(k);
    assert.ok(m.isMesh && m.visible && m.userData.active && m.parent === sc.track);
    assert.equal(m.material, sc.mats.bakeFoot);
    assert.equal(m.position.z, -s0 - 100 * k);
    const geo = m.geometry;
    if (k === 6) kiesbett(geo);
    dreiecke += (geo.index ?? geo.attributes.position).count / 3;
    abstand = Math.min(abstand, lage(k, geo));
    geo.addEventListener('dispose', () => frei.add(k));
    for (const a of Object.values(geo.attributes)) assert.ok(a.array.every(Number.isFinite));
    const { color, position } = geo.attributes;
    const trocken = color.array.slice();
    m.userData.wetter(0, 1);
    assert.ok(color.array.every((wert, i) => wert <= trocken[i] && wert >= 0));
    assert.notDeepEqual(color.array, trocken);
    const stand = color.version;
    m.userData.wetter(0, 1);
    assert.equal(color.version, stand, 'Keine neuen Eckfarben bei gleichbleibendem Wetter');
    const j = Math.round((50 - curveTable.d0) / curveTable.ds);
    curveTable.schnee(j, 1);
    m.userData.wetter(0, 0);
    let hell = 0;
    for (let i = 0; i < color.count; i++) {
      if (color.getZ(i) > 1.2) hell++;
      if (position.getY(i) > 0.8) assert.equal(color.getX(i), trocken[i * 3], 'Bagger behält seine Farbe');
    }
    assert.ok(hell > 120, 'Schnee auf der Erde');
    curveTable.schnee(j, 0);
    m.userData.wetter(0, 0);
    assert.deepEqual(color.array, trocken);
  }
  assert.ok(dreiecke > 0 && dreiecke <= 4000);
  assert.ok(abstand >= 0.6);
  assert.ok(lage(1, feld(1).geometry, 1) < 0.6, 'Versatz um einen Meter wird erkannt');
  // Komplett herausfahren, beim letzten Mal ein Neustart mitten in der Baustelle.
  if (land === 'US') sc.reset();
  else sc.update(s0 + 3000, 0);
  assert.equal(frei.size, teile.length);
  assert.ok(felder.every((m) => !m.parent && !sc.animated.has(m) && !sc.pools.has(m.userData.type)));
  console.log(land, dreiecke, 'Dreiecke, Abstand', abstand.toFixed(2), 'm, alle vier Stücke freigegeben');
}

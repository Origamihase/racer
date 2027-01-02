// Zielwechsel in Hanau und Hamburg (#549). Beim Umplanen wechseln die Schlüssel ganzer
// Straßenstücke und manchmal auch der Rahmen. Nur neue Daten brauchen neue Puffer auf der Grafikkarte.
import assert from 'node:assert/strict';
import { G, makeWorld, THREE } from './lib/xxlwelt.mjs';
import { kalender } from '../src/world/jahreszeit.js';
import { NAH, RATE_MS } from '../src/world/xxl/raten.js';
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

function frei(e) {
  assert(!weg.has(e.target), 'Eine Geometrie wurde zweimal freigegeben');
  weg.add(e.target);
}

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

// Verschwindet der Startort, fällt nur ein Stück ohne Pflanzen weg. Der Abgleich
// darf auch das hinterste Grasbeet erst beim nächsten Wechsel vorn freigeben (#549).
for (const [von, nach] of [['Celle', 'Uelzen'], ['Hanau', 'Köln'], ['Hamburg', 'Berlin']]) {
  W.start(ort(von));
  X.trip.setTarget(ort(nach).i, true);
  const ende = X.trip.section.s1 + 300;
  while (W.p.s < ende - 25) {
    W.step(25, v);
    bild();
  }
  const alt = [...X.pieces.values()].filter((p) => p.sec.start && p.sec.kind === 'stadt');
  assert(alt.length && alt.every((p) => !p.props.length));
  // In Hamburg wird die Auffahrt am letzten Zubringer erst im nächsten Bild fertig.
  // Vor dem Vergleich den ausstehenden Abgleich noch am selben Ort zeichnen (#549).
  if (X.nextSync <= W.p.s) {
    W.step(0, v);
    bild();
    assert(X.nextSync > W.p.s, von + ' wartet nach dem zweiten Bild noch auf einen Abgleich');
  }
  const vorher = pflanzen();
  assert(vorher.size);
  W.step(26, v);
  bild();
  assert(alt.every((p) => !X.pieces.has(p.key)));
  const jetzt = pflanzen();
  assert.equal(jetzt.size, vorher.size);
  for (const [m, daten] of jetzt) {
    assert(daten.every((wert, i) => wert === vorher.get(m)?.[i]), von + ' überträgt unveränderte Pflanzen erneut');
  }
}

{
  W.start(ort('Celle'));
  X.trip.setTarget(ort('Uelzen').i, true);
  while (W.p.s < 740) W.step(20, v);
  W.step(38, v);
  while (W.p.s < 802.5) W.step(0.5, v);
  const gras = () => [...X.frames.byId.values()].flatMap((f) => (f.saum?.netze ?? [])
    .filter((m) => m?.visible).map((m) => [m.count, puffer(m.instanceMatrix).version, puffer(m.instanceColor).version]));
  const stand = gras();
  assert(stand.length);
  const nr = X.abgleiche;
  W.step(0.5, v);
  assert(X.abgleiche > nr);
  assert.deepEqual(gras(), stand, 'Celle überträgt das Gras mitten im Beet erneut');
  W.step(1, v);
  assert.notDeepEqual(gras(), stand, 'Das nächste Grasbeet fehlt');
}

// Beim Zurücksetzen kann derselbe Ort wiederkommen, ehe alle Puffer des ersten
// Aufbaus frei sind. Nur gezeichnete Bilder zählen, auch bei mehreren Abgängen (#549).
{
  W.start(ort('Celle'));
  X.trip.setTarget(ort('Uelzen').i, true);
  while (W.p.s < 775) W.step(25, v);
  W.step(23, v);
  bild();
  const alt = new Set();
  const frei = new Set();
  function abfahrt() {
    const t = [...X.towns.items.values()].find((it) => it.sec.start);
    assert(t.group && !t.group.pending);
    t.group.traverse((o) => {
      const g = o.geometry;
      if (!g?.userData.merged) return;
      assert(!alt.has(g), 'Der neue Ort übernimmt eine noch ausstehende Geometrie');
      alt.add(g);
      g.addEventListener('dispose', () => {
        assert(!frei.has(g), 'Geometrie des Orts doppelt freigegeben');
        frei.add(g);
      });
    });
    W.step(3, v);
    assert(!t.group.parent && !X.towns.items.has(t.key));
  }
  function zurueck() {
    W.p.s -= 3;
    X.nextSync = W.p.s;
    W.step(0, v);
    X.nextSync = W.p.s + 3;
  }
  abfahrt();
  assert(alt.size > 10);
  assert.equal(frei.size, 0, 'Ortsgeometrien wurden vor dem nächsten Bild freigegeben');
  // Zurück über die Sichtgrenze, dort neu abgleichen und wieder hinaus.
  zurueck();
  abfahrt();
  assert.equal(frei.size, 0);
  while (frei.size < alt.size) {
    const vorher = frei.size;
    bild();
    assert(frei.size > vorher && frei.size <= vorher + 2, 'Freigabe der Ortsgeometrien je Bild');
  }
  zurueck();
  abfahrt();
  bild();
  assert(frei.size < alt.size);
  W.start(ort('Hanau'));
  assert.equal(frei.size, alt.size, 'Beim Neustart bleiben Puffer des alten Ortes übrig');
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


// Beim dritten Stück wechselt auch die Zahl der Teile. Direkt in der Spur zählen, damit
// eine Lücke, eine Doppelung oder eine zweite, unsichtbar gebliebene Gruppe auffällt.
function abzweig(s) {
  W.start(ort('Hanau'));
  X.trip.setTarget(ort('Köln').i, true);
  while (W.p.s < s) {
    W.step(Math.min(8, s - W.p.s), v);
    bild();
  }
  for (let i = 0; i < 32; i++) bild();
}

function spur() {
  const netze = new Set(), sichtbar = new Set();
  for (const fv of X.frames.byId.values()) for (const gruppe of fv.track.children) {
    const wald = gruppe.name === 'XXL-Bewuchs';
    if (!wald && !gruppe.name.startsWith('XXL-Stück ')) continue;
    if (!gruppe.visible) continue;
    for (const m of gruppe.children) {
      if (!m.isMesh || !m.layers.mask || !m.visible) continue;
      const daten = wald ? puffer(m.instanceMatrix) : m.geometry;
      let ab = -gruppe.position.z;
      if (wald) {
        const anzahl = m.userData.rowStart.at(-1);
        let z = -Infinity;
        for (let i = 0; i < anzahl; i++) z = Math.max(z, daten.array[16 * i + 14]);
        ab -= z;
      }
      if (ab - W.p.s > NAH) netze.add(daten);
      if (wald ? m.userData.rowTotal > 0 : m.geometry.drawRange.start < m.geometry.index.count) {
        assert(!sichtbar.has(daten), 'Dasselbe Netz zweimal in der Spur');
        sichtbar.add(daten);
      }
    }
  }
  return { netze, sichtbar };
}
function umweg(s) {
  abzweig(s);
  const vorher = spur();
  X.trip.setTarget(ort('Gelnhausen').i, true);
  W.step(v / 60, v);
  const hoch = [];
  const bereit = new Set(vorher.netze);
  const folge = [];
  for (let i = 0; i < 8; i++) {
    bild();
    const { netze, sichtbar } = spur();
    const neu = [...netze].filter((m) => !bereit.has(m));
    for (const m of neu) bereit.add(m);
    hoch.push(neu.length);
    folge.push(sichtbar);
  }
  const ziel = folge.at(-1);
  const anders = [...ziel].filter((m) => !vorher.sichtbar.has(m));
  assert(anders.length > 3, 'Das dritte Stück hat sich nicht geändert');
  assert(hoch.every((n) => n <= 3), 'Zu viele ferne Netze bei ' + s + ' m in Hanau: ' + hoch);
  if (s === 1097) assert.deepEqual(hoch, [3, 3, 3, 0, 0, 0, 0, 0], 'Beim Umblenden kommen noch Daten');
  for (const [j, sichtbar] of folge.entries()) {
    const soll = j < hoch.findLastIndex((n) => n) + 1 ? vorher.sichtbar : ziel;
    assert(gleich(sichtbar, soll), 'Unvollständige Straße oder Bäume im Bild ' + (j + 1));
  }
  console.log('Hanau', s, hoch.join('/'), anders.length);
}
umweg(1007);
umweg(1097);
umweg(1232);

// Vor der ersten Zeichnung zweimal umplanen, danach mitten im Laden noch einmal.
// Die verworfenen Straßen müssen verschwinden, der Ausgangszustand bleibt lückenlos.
function umplanen(name) {
  X.trip.setTarget(ort(name).i, true);
  W.step(v / 60, v);
}
function gleich(a, b) {
  return a.size === b.size && [...a].every((g) => b.has(g));
}
// Auch bei der abschnittsweisen Rüttel-Probe müssen die Vergleichsnetze aus
// derselben Fahrt stammen. Der Neustart am Ende gibt sie alle frei.
{
  abzweig(1097);
  const anfang = spur().sichtbar;
  for (let i = 0; i < 3; i++) {
    umplanen('Gelnhausen');
    const dazwischen = [...strassen()].filter((g) => !anfang.has(g));
    assert(dazwischen.length, 'Kein Ersatz gebaut');
    for (const g of dazwischen) g.addEventListener('dispose', frei);
    for (let j = 0; j < i; j++) {
      bild();
      assert(gleich(anfang, spur().sichtbar), 'Alte Spur beim Vorladen unterbrochen');
    }
    umplanen('Köln');
    bild();
    assert(gleich(anfang, spur().sichtbar), 'Rückkehr zur Ausgangsstrecke mit Lücken');
    assert(dazwischen.every((g) => weg.has(g)), 'Ein verworfener Abschnitt blieb zurück');
  }
  umplanen('Gelnhausen');
  bild();
  const aenderung = strassen();
  for (const g of aenderung) g.addEventListener('dispose', frei);
  X.reset();
  assert([...aenderung].every((g) => weg.has(g)), 'Neustart lässt vorbereitete Stücke übrig');
  assert(!X.raten.netze.wechsel.size, 'Nach dem Neustart läuft der Wechsel weiter');
}

for (const fest of [true, false]) {
  abzweig(1097);
  const alt = spur().sichtbar;
  umplanen('Gelnhausen');
  bild();
  assert(gleich(alt, spur().sichtbar));
  X.raten.netze.bild(renderer, W.p.s + (fest ? 0 : 26), fest);
  const jetzt = spur().sichtbar;
  assert(!gleich(alt, jetzt) && gleich(jetzt, new Set([...strassen(), ...[...pflanzen().values()].map(([m]) => m)])), 'Nach einem Sprung fehlt der neue Abschnitt');
  for (const g of strassen()) assert(!g.drawRange.start, 'Die Straße bleibt ausgeblendet');
  for (const m of pflanzen().keys()) assert.equal(m.userData.rowTotal, m.userData.rowStart.at(-1), 'Nach einem Sprung fehlen Bäume');
}
console.log('Zielwechsel, Rücknahme, Neustart und Sprung in Ordnung');

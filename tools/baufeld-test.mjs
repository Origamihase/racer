// Baugruben im Spiel. Die Sperrung, die Kennungen und die übrigen Bestellungen
// bleiben wie vorher. Hier laufen alle drei Sorten Leitgeräte durch den echten
// Aufbau und Abbau. Auf der Fahrbahn ist +x rechts, die Fahrt wächst nach −z.
import { strict as assert } from 'node:assert';
import { makeWorld } from './lib/xxlwelt.mjs';
import { keinWuerfel } from '../src/util.js';
import { curveTable, sunUniforms } from '../src/curve.js';
import { BAUFELD } from '../src/world/kit/palette.js';
import * as THREE from 'three';
import { rechner } from './lib/glsl.mjs';
import { BAU, bakenBetween, bauGasse } from '../src/world/baustelle-plan.js';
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

// Vom echten Netz über das Phasenattribut bis zur im Spiel verwendeten Farbrechnung.
function warnleuchten(art) {
  const links = [];
  for (let k = 0; k < 8; k++) {
    const gruppe = sc.pools.get('baken:' + k + ':' + art)[0];
    const lichter = [];
    gruppe.traverse(o => { if (o.isMesh && o.material === sc.mats.bakeLamp) lichter.push(o); });
    assert.equal(lichter.length, art === 'bake' ? 1 : 0, 'nur Baken tragen Leuchten, ein Netz pro Stück');
    if (!lichter.length) continue;
    assert.equal(gruppe.children.length, 3);
    const { bakePhase, position, normal, uv } = lichter[0].geometry.attributes;
    assert.ok(bakePhase && bakePhase.count === position.count, 'Leuchten ohne Blinkphase');
    const stellen = bakenBetween(k * 100, (k + 1) * 100);
    const n = position.count / stellen.length;
    assert.ok(Number.isInteger(n) && n > 0);
    for (const [j, b] of stellen.entries()) {
      const phase = bakePhase.getX(j * n);
      for (let i = j * n; i < (j + 1) * n; i++) {
        assert.equal(bakePhase.getX(i), phase);
        const r = Math.hypot(position.getX(i) - b.x, position.getY(i) - 1.38);
        const breite = Math.abs(normal.getZ(i)) > 0.99 ? 0.225 * Math.hypot(2 * uv.getX(i) - 1, 2 * uv.getY(i) - 1) : 0.09;
        assert.ok(Math.abs(r - breite) < 1e-5, 'Platz für den Schein bei gleich großer Linse');
        assert.ok(Math.abs(k * 100 - position.getZ(i) - b.u) < 0.1);
      }
      if (b.side < 0) links.push({ u: b.u, phase });
      else assert.equal(phase, links.at(-1).phase, 'gegenüberliegende Baken');
    }
  }
  if (art !== 'bake') return;
  const anfang = links.filter(b => b.u < BAU.taper);
  assert.ok(anfang.at(-1).u > 100 && anfang.at(-1).u < 200);
  for (const [i, b] of links.entries()) {
    if (b.u < BAU.taper) assert.ok(Math.abs(b.phase - i / anfang.length) < 1e-6, 'Lauflicht bei ' + b.u);
    else if (i > anfang.length) assert.equal(Math.abs(b.phase - links[i - 1].phase), 0.5, 'Wechsel bei ' + b.u);
  }
  const muster = sc.warnlichtMuster(new THREE.PlaneGeometry(0.01, 0.01));
  assert.equal(muster.material.customProgramCacheKey(), sc.mats.bakeLamp.customProgramCacheKey(), 'Programm schon beim Laden');
  assert.equal(muster.geometry.attributes.bakePhase.count, muster.geometry.attributes.position.count);
  const shader = { ...THREE.ShaderLib.basic, uniforms: {} };
  sc.mats.bakeLamp.onBeforeCompile(shader);
  assert.ok(shader.uniforms.uCurve && shader.uniforms.uBakenZeit && shader.vertexShader.includes('bakenPegel( bakePhase )'));
  assert.ok(shader.vertexShader.includes('vFogDepth *= mix( 1.0, 0.5, vBake.z )'));
  assert.equal(shader.uniforms.uBakenNacht, sunUniforms.uLampe);
  assert.ok(shader.fragmentShader.includes('diffuseColor *= bakenLicht( vBake.xy, vBake.z )'));
  assert.ok(sc.mats.bakeLamp.transparent && !sc.mats.bakeLamp.depthWrite);
  const pegel = rechner(shader.vertexShader, 'bakenPegel');
  const licht = rechner(shader.fragmentShader, 'bakenLicht');
  const alpha = (r, an, nacht) => licht({ uBakenNacht: nacht }, [r, 0], an)[3];
  for (const an of [0, 1]) for (const nacht of [0, 1]) {
    assert.equal(alpha(0.37, an, nacht), 1);
    assert.equal(alpha(0.96, an, nacht), 0);
    if (an && nacht) {
      const verlauf = [0.43, 0.57, 0.72, 0.85].map(r => alpha(r, an, nacht));
      assert.ok(verlauf.every((a, i) => a > 0 && a < (i ? verlauf[i - 1] : 0.5)));
    } else assert.equal(alpha(0.43, an, nacht), 0);
  }
  const farbe = (phase) => licht({ uBakenNacht: 0 }, [0, 0], pegel({ uBakenZeit: shader.uniforms.uBakenZeit.value }, phase));
  const stufe = () => farbe(links[0].phase);
  for (const hz of [20, 30, 60]) {
    const folge = [], dauer = 1.2 * hz;
    for (let i = 0; i < 2 * dauer; i++) {
      const wert = stufe();
      folge.push(wert[0]);
      const nachbar = farbe(links[anfang.length + 1].phase);
      assert.ok(Math.abs(wert[0] + nachbar[0] - 1.74) < 1e-6, 'gegenläufiges Blinken');
      sc.update(s0, 0);
      assert.deepEqual(stufe(), wert, 'im Stand ohne Zeitschritt');
      sc.update(s0, 1 / hz);
    }
    const hell = Math.max(...folge), dunkel = Math.min(...folge);
    assert.ok(hell >= 1 && dunkel > 0 && dunkel < 0.3 * hell);
    let wechsel = 0;
    for (let i = 0; i < folge.length; i++) {
      const jetzt = folge[i], vorher = folge.at(i - 1);
      assert.ok(Math.abs(jetzt - folge[(i + dauer) % folge.length]) < 1e-6);
      if ((jetzt > 0.87) !== (vorher > 0.87)) wechsel++;
      assert.ok(Math.abs(jetzt - vorher) <= 1.5 * (hell - dunkel) / (0.1 * hz) + 1e-6, 'zu schneller Wechsel bei ' + hz + ' Hz');
    }
    assert.equal(wechsel, 4, 'zwei Takte bei ' + hz + ' Hz');
  }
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
  warnleuchten(art);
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

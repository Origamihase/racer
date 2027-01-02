// Bauen in Raten (src/world/xxl/raten.js): node tools/raten-test.mjs
//
// Anlass („Grafik weiter verbessern“, 22.12.2026): Jede Anschlussstelle, jede Flussbrücke und jeder Fluss neben der Straße
// entstand auf einen Schlag, anderthalb Kilometer vor dem Wagen, und hielt dabei das Bild 20 bis 140 ms an. Seitdem
// entstehen sie in Teilen. Das darf man nur daran merken, dass nichts mehr stockt:
// 1. Raten selbst, mit gestellter Uhr: je Bild so viele Teile, wie nach dem Straßenbau in die Zeit passen, und keiner mehr,
//    wenn sie verbraucht ist; nahe Bauten sofort ganz; steht die Uhr (Proben im Browser), alles im selben Bild; ein
//    aufgegebener Bau baut nicht weiter, räumt auf und hält die übrigen nicht auf. Was ein Besitzer selbst einteilt (die
//    Orte, tools/ortsraten-test.mjs), bekommt nur, was die anderen vom Bild übrig lassen. In einem Bild mit neuer Straße
//    beginnt kein Teil in der Ferne (#549: Straße und ein ganzer Brunnen kamen vor Celle zusammen).
// 2. Fahrten durch dieselbe Welt, einmal alles sofort, einmal ein Teil je Bild:
//    - ein Bauwerk besteht aus vielen Teilen, keiner davon ist der halbe Bau, und kein Bild baut mehr als einen, auch
//      nicht einen am Bauwerk und einen am Ort (nahe ausgenommen),
//    - solange etwas fehlt, ist nichts davon zu sehen, und der Boden hat dort noch kein Loch,
//    - näher als NAH steht jedes Bauwerk ganz da,
//    - fertig ist es Zahl für Zahl dasselbe.
//    Und einmal, ohne dass je Zeit zum Bauen bleibt: Auch dann steht es rechtzeitig da.
//    Und einmal mit vielen neuen Zielen: Was weit voraus schon zu sehen war, fehlt danach in keinem Bild („ab und zu blitzte
//    noch etwas in der Ansicht nach vorne auf“, 28.12.2026: Bäume und Straße 1,5 km voraus waren für Augenblicke weg).
// 3. Dasselbe Bauwerk noch einmal, am Stück und in Raten: Es zieht gleich oft Zufall, die Folge des Spiels verschiebt sich
//    nicht. Wer mitten im Bau abräumt, räumt alles ab, und gebaut wird daran nichts mehr.
import { leereForm } from '../src/world/kit/shapes.js';
import { Fernnetze } from '../src/world/xxl/fernnetze.js';
import { makeWorld, ziele, THREE, G } from './lib/xxlwelt.mjs';
import { neighbours, squareOf } from '../src/world/xxl/plan.js';
import { Raten, NAH, RATE_MS } from '../src/world/xxl/raten.js';
import { ROW } from '../src/world/rowcull.js';
import { FOG } from '../src/world/sky.js';

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  if (++fails <= 20) console.error('FEHLER: ' + msg);
};

// Der erste Blick auf die Ausfahrt bei Erlensee lud 18 Geometrien in einem Bild. Auf dem Weg nach Uelzen
// kamen beide Arten Pflaster im selben Bild wie die Ortstafel. Den Strom der Netze mit echten Schichten prüfen.
{
  const f = new Fernnetze();
  const szene = new THREE.Group();
  const geladen = [];
  const renderer = { initTexture: (t) => geladen.push(t) };
  const bild = (s = 0, fest = false) => f.bild(renderer, s, fest);
  const baue = () => {
    const g = new THREE.Group();
    szene.add(g);
    const geo = leereForm();
    for (let i = 0; i < 13; i++) {
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: i < 2 ? new THREE.Texture() : null }));
      o.layers.enable(2);
      g.add(o);
    }
    const aus = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
    aus.visible = false;
    g.add(aus);
    return g;
  };
  const alle = (g) => g.children.filter((o) => o.layers.mask === 5).length;
  const start = baue();
  f.vormerken(start, 1800);
  bild();
  ok(alle(start) === 13, 'beim Start fehlt die Ferne');
  const a = baue(), b = baue();
  b.visible = false;
  // Zwei Beläge aus verschiedenen Orten teilen sich die Textur. Eine im Spiel ausgeblendete
  // Schicht darf durch das Freigeben der anderen Netze nicht sichtbar werden.
  b.children[1].material.map = a.children[0].material.map;
  const gesperrt = new THREE.Mesh(leereForm(), new THREE.MeshBasicMaterial());
  gesperrt.layers.disableAll();
  a.children[3].add(gesperrt);
  f.vormerken(a, NAH + 250);
  f.vormerken(b, NAH + 200);
  let gezeigt = 0;
  for (let k = 0; k < 15; k++) {
    const n = geladen.length;
    bild(k);
    const z = alle(a) + alle(b);
    ok(z >= gezeigt && z - gezeigt <= 3 && geladen.length - n <= 1, 'zu viel auf einmal in Bild ' + k);
    ok(!gesperrt.layers.mask, 'Gesperrte Schicht freigegeben');
    if (!k) ok(z === 0 && !geladen.length, 'im Bild der Ortstafel kommen auch die neuen Netze');
    for (const g of [a, b]) {
      ok(!g.children.at(-1).visible && g.children.at(-1).layers.mask === 1 && g.visible === (g === a), 'Sichtbarkeit verändert');
      for (const o of g.children.slice(0, 2)) ok(!o.layers.mask || geladen.includes(o.material.map), 'Pflaster ohne Textur');
    }
    gezeigt = z;
  }
  ok(gezeigt === 26 && geladen.length === 3 && new Set(geladen).size === 3, 'Ort nicht ganz da oder Textur doppelt geladen');
  // Die 300-m-Bake erreicht die Grenze, während der Knoten noch in der Schlange steht.
  // Auch wenn das Bild seine drei Plätze schon verbraucht hat, darf sie jetzt nicht mehr fehlen.
  f.reset();
  bild();
  const knoten = baue();
  knoten.children[0].material.map = knoten.children[1].material.map = null;
  const bake = knoten.children[11];
  bake.userData.netzAb = NAH + 2;
  f.vormerken(knoten, NAH + 302);
  bild(1);
  ok(!bake.layers.mask, 'Die noch ferne Bake wartet nicht');
  bild(2);
  ok(bake.layers.mask === 5 && !knoten.children[10].layers.mask, 'Die vorderste Bake wartet im Nahbereich auf den Knoten');
  f.reset();
  ok(alle(knoten) === 13, 'Die übrigen Netze des Knotens kommen beim Reset nicht zurück');
  for (const fall of ['nah', 'Sprung', 'fest', 'Abbau', 'Reset']) {
    f.reset();
    bild();
    const c = baue();
    f.vormerken(c, fall === 'nah' ? NAH + 3 : NAH + 220);
    bild(1);
    ok(!alle(c), fall + ' beginnt nicht verteilt');
    if (fall === 'Abbau') szene.remove(c);
    if (fall === 'Reset') f.reset();
    bild(fall === 'Sprung' ? 100 : 4, fall === 'fest');
    ok(alle(c) === 13 && geladen.length === 3, fall + ' lässt ein Netz aus oder lädt noch eine Textur');
  }
}

// Eine zunächst ferne Art taucht noch im selben oder erst im nächsten Bild
// auch am Straßenrand auf. Den Nahbereich einschließlich Schatten sofort zeigen.
{
  const { PROP, PropSet, addProp } = await import('../src/world/xxl/forest.js');
  const baum = (s) => {
    const liste = [];
    addProp(liste, PROP.bucheWinter, 6, s, 1, 1, 1, 0, 0xffffff);
    return liste;
  };
  for (const naechstes of [false, true]) {
    const f = new Fernnetze();
    const szene = new THREE.Group();
    const p = new PropSet(szene);
    f.bild(null, 0, false);
    const davor = new THREE.Group();
    szene.add(davor);
    for (let n = 0; n < 6; n++) davor.add(new THREE.Mesh(leereForm(), new THREE.MeshBasicMaterial()));
    f.vormerken(davor, NAH + 100);
    p.fill([baum(NAH + 350)], 0, f);
    const m = p.meshes[PROP.bucheWinter];
    const maske = m.layers.mask;
    if (naechstes) f.bild(null, 0, false);
    ok(f.wartet(m) && (!naechstes || !m.layers.mask), 'Die ferne Buche wartet nicht');
    p.fill([baum(NAH + 350), baum(21)], 0, f);
    f.bild(null, 0, false);
    ok(m.layers.mask === maske && maske && !f.wartet(m), 'Die nahe Buche oder ihr Schatten fehlt');
  }
}

// Was weit voraus schon zu sehen war, wartet nicht noch einmal: Der Wald wächst dort um ein Stück und das Netz seiner Art
// braucht mehr Platz, oder ein neues Ziel legt alles in einem anderen Rahmen noch einmal an.
{
  const { PROP, PropSet, addProp } = await import('../src/world/xxl/forest.js');
  const wald = (s) => {
    const liste = [];
    for (let i = 0; i < 50; i++) addProp(liste, PROP.bucheWinter, 6 + i, s, 1, 1, 1, 0, 0xffffff);
    return liste;
  };
  const f = new Fernnetze();
  const szene = new THREE.Group();
  let s = 0;
  const bild = () => f.bild(null, s++, false);
  bild();
  const [a, b] = [wald(NAH + 100), wald(NAH + 240)];
  const buchen = (p) => p.meshes[PROP.bucheWinter];
  const p = new PropSet(szene);
  p.fill([a], 0, f);
  const klein = buchen(p);
  bild();
  ok(!klein.layers.mask, 'Ein ganz neuer Wald weit voraus wartet nicht');
  bild();
  ok(klein.layers.mask, 'Der neue Wald kommt nicht');
  p.fill([a, b], 0, f, [p.zuSehen(f)]);
  bild();
  ok(buchen(p) !== klein, 'Das Netz der Buchen ist nicht gewachsen, der Fall prüft nichts');
  ok(buchen(p).layers.mask, 'Der Wald wächst um ein Stück, und die Bäume, die schon dastanden, fehlen');
  const q = new PropSet(szene);
  const da = p.zuSehen(f);
  q.fill([a, b], 0, f, [da, da]);
  bild();
  ok(buchen(q).layers.mask, 'Nach einem neuen Ziel steht der Wald in einem anderen Rahmen und fehlt erst einmal');
  // Ziele Schlag auf Schlag: Das Netz, in dem er jetzt steht, wartet noch auf andere Bäume, oder darauf, dass es überhaupt
  // drankommt (leer geräumt, bevor es zu sehen war). Er kommt trotzdem gleich
  for (const [leer, zweimal] of [[false, false], [true, false], [true, true]]) {
    const davor = new THREE.Group();
    szene.add(davor);
    for (let n = 0; n < 12; n++) davor.add(new THREE.Mesh(leereForm(), new THREE.MeshBasicMaterial()));
    f.vormerken(davor, NAH + 100);
    const r = new PropSet(szene);
    r.fill([b], 0, f);
    bild();
    if (leer) r.fill([], 0, f);
    bild();
    ok(f.wartet(buchen(r)) && !r.zuSehen(f)[PROP.bucheWinter], 'Das Netz wartet nicht mehr, der Fall prüft nichts');
    r.fill(leer ? [a] : [b, a], 0, f, leer ? [da] : [r.zuSehen(f), da]);
    // Zweiter Wechsel noch vor demselben Bild. Die Freigabe muss mit dem Baum weiterziehen.
    if (zweimal) {
      const t = new PropSet(szene);
      t.fill([a], 0, f, [r.zuSehen(f)]);
      r.fill([], 0, f);
      bild();
      ok(buchen(t).layers.mask, 'Die Buchen fehlen nach zwei Umzügen vor demselben Bild');
    } else bild();
    ok(buchen(r).layers.mask && !f.wartet(buchen(r)), `Der Wald zieht in ein Netz um, das ${leer ? 'leer geräumt' : 'mit anderen Bäumen'} noch wartet, und fehlt erst einmal`);
    for (let n = 0; n < 6; n++) bild();
  }
}

// Auch am Autobahnrand kann dasselbe Haus im nächsten Abschnitt ein zweites Mal
// stehen. Die Plätze werden beim Bauen einzeln belegt und erst danach zusammengelegt.
{
  const { Scenery, SEG } = await import('../src/world/scenery.js');
  const fern = Math.ceil(NAH / SEG) + 4;
  for (const naechstes of [false, true]) {
    const szene = new THREE.Group();
    const rand = new Scenery(szene);
    const f = rand.netze = new Fernnetze();
    f.bild(null, 0, false);
    rand.planFields = () => [];
    rand.dorfAuf = (k) => k === fern || k === 0;
    rand.baueDorf = (k, seite, br, rnd, put) => put('fachwerkhof', seite * 32, 0, -k * SEG - 20, 1, 0, 0xffffff);
    rand.buildSlot(0, fern);
    const haus = rand.inst.fachwerkhof.mesh;
    const maske = haus.layers.mask;
    if (naechstes) f.bild(null, 0, false);
    ok(f.wartet(haus) && (!naechstes || !haus.layers.mask), 'Fachwerkhof in der Ferne wartet nicht');
    rand.buildSlot(1, 0);
    rand.pack();
    f.bild(null, 0, false);
    ok(haus.count === 4 && haus.layers.mask === maske && maske && !f.wartet(haus), 'Fachwerkhof oder Schatten am Straßenrand fehlt');
  }
}

// --- 1. Raten mit gestellter Uhr -------------------------------------------------------------------------------------
{
  const echt = performance.now;
  let uhr = 0;
  performance.now = () => uhr;
  const log = [];
  /** Ein Bau aus Teilen, die je so lange dauern (ms). */
  function* bauen(name, dauern) {
    for (const [i, d] of dauern.entries()) {
      uhr += d;
      log.push(name + i);
      if (i < dauern.length - 1) yield;
    }
  }
  const bild = (R) => {
    log.length = 0;
    R.takt();
    return log.join(' ');
  };
  let R = new Raten();
  ok(R.ms === RATE_MS && RATE_MS > 0 && RATE_MS <= 8, `je Bild ${R.ms} ms: mehr als ein halbes Bild (16,7 ms) darf der Bau nie kosten`);
  R.ms = 4;
  R.takt();
  const a = R.neu(bauen('a', [1, 1, 1, 1, 1, 9, 1]), false);
  ok(log.join(' ') === 'a0 a1 a2 a3' && a.offen, `Teile von 1 ms im ersten Bild: „${log.join(' ')}“ statt vier`);
  const b = R.neu(bauen('b', [1, 1]), false);
  ok(log.length === 4 && b.offen, 'ein zweiter Bau beginnt, obwohl die Zeit des Bilds verbraucht ist');
  ok(bild(R) === 'a4 a5' && a.offen, `zweites Bild: „${log.join(' ')}“: ein Teil, der länger dauert als die Zeit eines Bilds, geht noch, danach keiner mehr`);
  ok(bild(R) === 'a6 b0 b1' && !a.offen && !b.offen, `drittes Bild: „${log.join(' ')}“: der älteste Bau zuerst, dann der nächste`);
  ok(bild(R) === '', 'es wird weitergebaut, obwohl alles steht');
  // Schon angefangene und neu angemeldete Bauten teilen sich den Rest mit dem Ort.
  R.takt(2);
  const weg = R.neu(bauen('w', [1, 1, 1]), false);
  ok(weg.offen && log.join(' ') === 'w0 w1', 'nach zwei Millisekunden Straße bleiben nur zwei Millisekunden übrig');
  log.length = 0;
  R.takt(5);
  const haus = R.neu(bauen('h', [1]), false);
  ok(!log.length && weg.offen && haus.offen, 'nach fünf Millisekunden Straße darf auch ein neuer Bau noch nicht anfangen');
  ok(bild(R) === 'w2 h0' && !weg.offen && !haus.offen, 'im nächsten Bild müssen die wartenden Teile in Reihenfolge drankommen');
  // nahe Bauten: alles im selben Bild, auch wenn die Zeit verbraucht ist, und ohne die anderen vorzuziehen
  R.takt();
  const c = R.neu(bauen('c', [5, 5, 5]), false);
  log.length = 0;
  const d = R.neu(bauen('d', [5, 5, 5]), true);
  ok(log.join(' ') === 'd0 d1 d2' && !d.offen && c.offen, `ein naher Bau: „${log.join(' ')}“ statt aller drei Teile sofort`);
  R.fertig(c);
  ok(log.join(' ') === 'd0 d1 d2 c1 c2' && !c.offen, `ein Bau, der nahe herankommt: „${log.join(' ')}“`);
  ok(bild(R) === '', 'ein fertig gemachter Bau baut noch einmal');
  // aufgegeben: nichts mehr davon, die übrigen gehen weiter
  R.takt();
  const e = R.neu(bauen('e', [5, 5, 5]), false);
  const f = R.neu(bauen('f', [5, 5]), false);
  R.lass(e);
  ok(bild(R) === 'f0' && f.offen, `nach dem Aufgeben: „${log.join(' ')}“ statt des nächsten Baus`);
  // ein Bau, den sein Besitzer einteilt: so viele Teile, wie die anderen vom Bild übrig lassen; aufgegeben räumt er auf
  R = new Raten();
  R.ms = 4;
  R.takt();
  log.length = 0;
  let geraeumt = 0;
  const ort = { gen: (function* () {
    try {
      yield* bauen('o', [1, 1, 1, 1, 1, 1]);
    } finally {
      geraeumt++;
    }
  })(), offen: true };
  R.neu(bauen('i', [1, 1, 1]), false);
  ok(!R.baue(ort) && log.join(' ') === 'i0 i1 i2 o0', `ein Ort neben einem Bauwerk: „${log.join(' ')}“ statt eines Teils in der Zeit, die noch bleibt`);
  ok(!R.baue(ort) && log.length === 4, 'ein Ort baut weiter, obwohl die Zeit des Bilds verbraucht ist');
  bild(R);
  ok(!R.baue(ort) && log.join(' ') === 'o1 o2 o3 o4' && ort.offen, `im nächsten Bild: „${log.join(' ')}“ statt vier Teilen am Ort`);
  R.lass(ort);
  bild(R);
  R.baue(ort);
  ok(geraeumt === 1 && !log.length && !ort.offen, `ein aufgegebener Ort räumt ${geraeumt}-mal auf und baut danach „${log.join(' ')}“`);
  // steht die Uhr, ist jeder Bau im selben Bild fertig
  R = new Raten();
  R.takt();
  log.length = 0;
  const g = R.neu(bauen('g', [0, 0, 0, 0]), false);
  const h = R.neu(bauen('h', [0, 0]), false);
  ok(!g.offen && !h.offen && log.length === 6, `mit stehender Uhr: „${log.join(' ')}“ statt allem im selben Bild`);
  performance.now = echt;
}

// --- 2. Fahrten ------------------------------------------------------------------------------------------------------
const bytes = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
/** Alles, was an einem Bauwerk zu sehen ist, als Text: Netze der Reihe nach mit Lage, Zahlen und dem gezeigten Bereich. */
function abdruck(group) {
  const out = [];
  group.traverse((o) => {
    out.push([o.type, o.name, o.position.toArray(), o.rotation.toArray().slice(0, 3), o.scale.toArray(), o.castShadow, o.receiveShadow, o.frustumCulled].join());
    if (!o.geometry) return;
    for (const [k, at] of Object.entries(o.geometry.attributes)) out.push(k + bytes(at.array));
    if (o.geometry.index) out.push('i' + bytes(o.geometry.index.array));
  });
  return out.join('|');
}

const echteUhr = performance.now.bind(performance);
/**
 * km Kilometer zu den Zielen von keim fahren, mit gestellter Uhr: Jeder Teil dauert eine Millisekunde, sonst steht sie.
 * ms: so viele Teile dürfen je Bild sein. jeBild(W, arten, teile, amOrt) nach jedem Schritt; teile: die Bauten, an denen
 * dieses Bild gebaut hat, je Teil einmal, amOrt: so viele Teile dazu an Orten. schritt: so viele Meter je Schritt, wechsel:
 * alle so viele Schritte ein neues Ziel.
 * Ergebnis: fertig, Schlüssel → { art, it, teile, zeiten (echte ms je Teil), abdruck }.
 */
function fahre(keim, km, ms, jeBild, { schritt = 8, wechsel = Infinity } = {}) {
  const { random } = Math;
  const { now } = performance;
  let uhr = 0;
  let z = 12345;
  performance.now = () => uhr;
  Math.random = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const W = makeWorld({ traffic: false, gegen: false });
  const { xxl } = W;
  const R = xxl.raten;
  R.ms = ms;
  // jeden Teil mitzählen
  const teile = [];
  const neu = R.neu.bind(R);
  R.neu = (gen, sofort) => {
    const zahl = { teile: 0, zeiten: [] };
    const mit = {
      next() {
        const t = echteUhr();
        const r = gen.next();
        zahl.zeiten.push(echteUhr() - t);
        uhr++;
        zahl.teile++;
        teile.push(zahl);
        return r;
      },
      return: () => gen.return(),
    };
    return Object.assign(neu(mit, sofort), { zahl });
  };
  // … auch die der Orte, in derselben Zeit
  let amOrt = 0;
  const { baue } = R;
  R.baue = (bau) => {
    const { gen } = bau;
    if (!gen.gezaehlt) bau.gen = { gezaehlt: true, return: () => gen.return(), next: () => (uhr++, amOrt++, gen.next()) };
    return baue.call(R, bau);
  };
  const fertig = new Map();
  const arten = { Anschlussstelle: xxl.anschluesse, Flussbrücke: xxl.bridges, Uferfluss: xxl.bands };
  W.start();
  const T = xxl.trip;
  const naechstes = ziele(keim);
  T.setTarget(naechstes(), true);
  // Ein Straßenstück braucht in Celle schon die ganze Zeit des Bilds (#549). Auch vorher darf kein
  // aufschiebbarer Teil dazukommen. Nahe Bauten laufen über fertig, die zählen hier nicht.
  let strasse = 0, teileAufZeit = 0, strassenbilder = 0, doppelt = 0;
  const { buildPiece } = xxl;
  xxl.buildPiece = (...args) => {
    const p = buildPiece.apply(xxl, args);
    strasse++;
    uhr += RATE_MS;
    return p;
  };
  const { miss } = R;
  R.miss = (bau) => {
    teileAufZeit++;
    miss.call(R, bau);
  };
  const ende = W.p.s + km * 1000;
  for (let bild = 1; W.p.s < ende; bild++) {
    teile.length = 0;
    amOrt = 0;
    strasse = teileAufZeit = 0;
    W.step(schritt, 36);
    if (strasse) {
      strassenbilder++;
      if (teileAufZeit) doppelt++;
    }
    if ((T.visited.length && T.target < 0) || bild % wechsel === 0) T.setTarget(naechstes(), true);
    for (const [art, quelle] of Object.entries(arten)) {
      for (const [key, it] of quelle.items) {
        if (!it.bau.offen && !fertig.has(key)) fertig.set(key, { art, it, ...it.bau.zahl, abdruck: abdruck(it.group) });
      }
    }
    if (jeBild) jeBild(W, arten, teile, amOrt);
  }
  Math.random = random;
  performance.now = now;
  return { W, fertig, arten, strassenbilder, doppelt };
}

// Die Landstraße hinter Uelzen lässt die Straße im Ort stehen. Der Zubringer hinter Lüneburg ändert sie (#549).
// Den Brunnen nur einmal, in einem eigenen Bild, und spätestens an der Nahgrenze aufstellen.
// Bei grober Uhr fällt weder die Straße noch der Brunnen auf einen neuen Zeitstempel.
for (const grob of [false, true]) {
  const { now } = performance;
  let uhr = 0;
  performance.now = () => uhr;
  try {
    const W = makeWorld({ traffic: false, gegen: false });
    const X = W.xxl;
    const R = X.raten;
    const celle = G.places.find((p) => p.key === 'Celle');
    const ziel = G.places.find((p) => p.key === 'Uelzen');
    const { buildPiece, makeFountain } = X;
    let gebaut = 0;
    let abgebaut = 0;
    X.buildPiece = (...args) => {
      if (!grob) uhr++;
      return buildPiece.apply(X, args);
    };
    X.makeFountain = (opts) => {
      const f = makeFountain(opts);
      if (opts.place === ziel.i) {
        gebaut++;
        if (!grob) uhr += RATE_MS;
        const weg = f.userData.dispose;
        f.userData.dispose = () => {
          abgebaut++;
          weg();
        };
      }
      return f;
    };
    const bisZumPlatz = (ms) => {
      R.ms = ms;
      W.start(celle);
      X.trip.setTarget(ziel.i, true);
      X.advance(W.p, 2070);
      while (W.p.s < 2400) {
        W.step(5, 36);
        for (const p of X.pieces.values()) {
          if (p.sec.place !== ziel.i) continue;
          const sq = squareOf(p.sec);
          if (sq && p.a <= sq.s && sq.s < p.b) return p;
        }
      }
      throw new Error('Das Straßenstück am Brunnen in Uelzen fehlt');
    };
    // Straßenbau und Ferne teilen sich kein Bild, auch wenn von der Rate noch etwas übrig ist
    for (const [ms, strasse, soll] of [[RATE_MS, 1, 0], [RATE_MS, 0, RATE_MS], [Infinity, 1, 20]]) {
      let teile = 0;
      const gen = (function* () {
        for (; teile < 20; yield uhr++) teile++;
      })();
      R.ms = ms;
      R.offen = [{ gen, offen: true }];
      X.bautakt(false, grob ? 0 : strasse, strasse > 0);
      ok(teile === soll, `Nach ${strasse} ms Straße entstehen bei Rate ${ms} noch ${teile} Teile in der Ferne statt ${soll}`);
      for (const bau of R.offen.splice(0)) R.lass(bau);
    }
    X.zustandCfg = { force: 'gefroren' };
    const p = bisZumPlatz(RATE_MS);
    const fall = grob ? 'Uelzen bei gleicher Uhrzeit' : 'Uelzen';
    ok(!p.fountain && !gebaut, fall + ' baut den Brunnen im Bild der Straße');
    ok(R.zeit >= RATE_MS, fall + ' lässt im Bild der Straße weitere Arbeiten zu');
    const zustand = X.zustandOf(p.sec);
    W.step(5, 36);
    const f = p.fountain;
    ok(f && R.zeit === RATE_MS && gebaut === 1, fall + ' baut den Brunnen nicht in der nächsten Rate');
    ok(f && zustand === 'gefroren' && f.userData.zustand === zustand, 'der Zustand des Brunnens ändert sich beim Bau');
    // Beide Orte bestehen aus zwei Stücken, der Brunnen steht im zweiten. In beiden Fällen hat der
    // Nachbar das Profil „land“. Nur in Lüneburg muss das zweite Stück den Brunnen an ein neues abgeben.
    const nachbar = (ort, bis, art) => {
      const stuecke = () => [...X.pieces.values()].filter((q) => q.sec.kind === 'stadt' && q.sec.place === ort.i).sort((a, b) => a.a - b.a);
      while (W.p.s < bis - 60) W.step(5, 36);
      const [anfang, ende] = stuecke();
      const brunnen = ende?.fountain;
      if (!brunnen || neighbours(X.trip.cur, ende.sec).next) throw new Error(`${ort.key}: Brunnen fehlt oder der Nachbar steht schon fest`);
      while (W.p.s < bis) W.step(5, 36);
      const [vorn, hinten] = stuecke();
      const { next } = neighbours(X.trip.cur, ende.sec);
      ok(next?.kind === art && next.profile === 'land', `${ort.key}: erwarteter Anschluss ${art} fehlt`);
      ok(vorn === anfang && vorn.group.parent, `${ort.key}: das erste Stück entsteht neu oder fehlt`);
      if (art === 'land') ok(hinten === ende, `${ort.key}: das Stück am Brunnen entsteht für dieselbe Landstraße neu`);
      else ok(hinten !== ende && !ende.group.parent, `${ort.key}: das Stück am Brunnen wechselt beim Zubringer nicht`);
      ok(hinten?.fountain === brunnen && brunnen.parent === hinten.group && hinten.group.parent && X.square(hinten.sec)?.object === brunnen,
        `${ort.key}: beim neuen Nachbarn verschwindet der Brunnen oder entsteht noch einmal`);
    };
    nachbar(ziel, 2600, 'land');
    ok(p.fountain === f && gebaut === 1 && !abgebaut, 'Uelzen gibt den Brunnen ab oder baut ihn erneut');
    X.advance(W.p, 4960 - W.p.s);
    nachbar(G.places.find((q) => q.key === 'Lüneburg'), 5340, 'zub');
    const leer = bisZumPlatz(0);
    ok(abgebaut === 1 && !leer.fountain, 'der alte Brunnen bleibt oder der neue kommt zu früh');
    W.step(leer.a - NAH - W.p.s - 1, 36);
    ok(!leer.fountain, 'ohne Zeit beginnt der Brunnen vor der Nahgrenze');
    W.step(1, 36);
    ok(leer.fountain && gebaut === 2, 'an der Nahgrenze fehlt der Brunnen zwischen zwei Abgleichen');
    bisZumPlatz(0);
    X.reset();
    R.ms = RATE_MS;
    X.update(X.trip.s, X.trip.x, 0);
    ok(gebaut === 2 && abgebaut === 2, 'nach dem Neustart kommt ein aufgegebener Brunnen nach');
  } finally {
    performance.now = now;
  }
}

// Bei Erlensee wird die Auffahrt erst bekannt, wenn das letzte Stück der
// Verbindungsfahrbahn schon steht. Die beiden Bauten auf zwei Bilder verteilen.
// An der Naht trägt nur ein Stück die Pfosten, zur Autobahn hin bleibt der rechte.
{
  const { now } = performance;
  let uhr = 0;
  performance.now = () => uhr;
  try {
    const W = makeWorld({ traffic: false, gegen: false });
    const X = W.xxl;
    const { buildPiece } = X;
    const neu = [];
    X.buildPiece = (...args) => {
      const p = buildPiece.apply(X, args);
      neu.push(p);
      // Bei Rate null liefert auch die Uhr zweimal denselben Wert.
      if (X.raten.ms !== 0) uhr++;
      return p;
    };
    const pfosten = (p) => p.group.children.find((m) => m.material === X.mats.solid && !m.castShadow)?.geometry.attributes.position;
    const anNaht = (p, s) => {
      const pos = pfosten(p);
      const x = [];
      for (let i = 0; i < pos?.count; i += 20) {
        if (Math.abs(p.a - pos.getZ(i) - s) < 0.04) x.push(Math.round(100 * (pos.getX(i) + pos.getX(i + 4)) / 2));
      }
      return x;
    };
    const start = () => {
      W.start(G.places.find((p) => p.key === 'Erlensee'));
      X.trip.setTarget(G.places.find((p) => p.key === 'Petersberg').i, true);
    };
    let vergleich;
    for (const ms of [Infinity, RATE_MS, 0]) {
      X.raten.ms = ms;
      start();
      const ende = [...X.pieces.values()].find((p) => p.sec.kind === 'auf' && p.b === 800);
      ok(ende && anNaht(ende, 800).length === 1, 'Erlensee: rechter Pfosten am Übergang zur Autobahn fehlt');
      X.advance(W.p, 2499);
      neu.length = 0;
      W.step(2, 36);
      ok(neu.length === (ms === Infinity ? 2 : 1) && neu[0].b === 4100, 'Erlensee: falscher Bauschritt an der Auffahrt bei Rate ' + ms);
      W.step(0, 36);
      const [a, b] = neu;
      ok(neu.length === 2 && b?.a === 4100 && a.group.parent && b.group.parent, 'Erlensee: Auffahrt fehlt im zweiten Bild');
      if (!a || !b) continue;
      ok([...anNaht(a, 4100), ...anNaht(b, 4100)].join() === '588,1187', 'Erlensee: fehlende oder doppelte Pfosten an der Auffahrt');
      ok(pfosten(a)?.count === 330 * 20 && pfosten(b)?.count === 164 * 20, 'Erlensee: Anzahl oder Form der Pfosten verändert');
      const bild = abdruck(a.group) + abdruck(b.group);
      vergleich ??= bild;
      ok(bild === vergleich, 'Erlensee: die Aufteilung ändert die fertige Straße');
    }
    // Bei 130 km/h mit und ohne eine halbe Sekunde Stillstand des Bilds
    // beim Bau beider Teile. Bis zum Ende des Dunsts muss jedes Bild Asphalt zeigen.
    const v = 130 / 3.6;
    const renderer = { initTexture() {} };
    const bis = () => {
      const s = W.p.s;
      X.raten.netze.bild(renderer, s, false);
      let ende = s;
      for (const p of [...X.pieces.values()].sort((a, b) => a.a - b.a)) {
        if (p.path !== X.trip.cur || p.b <= ende || !p.group.parent || !p.group.visible) continue;
        const asphalt = p.group.children.find((m) => m.material === X.mats.asphalt);
        if (!asphalt?.visible || !asphalt.layers.mask) continue;
        const g = asphalt.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        if (p.a - g.boundingBox.max.z <= ende + 0.001) ende = Math.max(ende, p.a - g.boundingBox.min.z);
      }
      return ende - s;
    };
    X.raten.ms = RATE_MS;
    for (const ruckler of [0, 1, 2]) {
      start();
      X.advance(W.p, 2499.95);
      let frei = bis();
      for (let bild = 1; bild <= 185; bild++) {
        W.step(v * (bild === ruckler ? 0.5 : 1 / 60), v);
        frei = Math.min(frei, bis());
      }
      ok(frei >= FOG.far, `Erlensee: nur ${frei} m durchgehende Fahrbahn bei 130 km/h, Ruckler in Bild ${ruckler}`);
    }
    // Bei 2.500 m beginnt auch der nächste Abschnitt der Kulisse, der fernste. Er wartet, bis beide Straßenstücke stehen
    // (#680, Aufgabe 12: Zubringer und Abschnitt 42 entstanden im selben Bild).
    const S = W.scenery;
    const { buildSlot } = S;
    S.raten = X.raten;
    const slots = [];
    S.buildSlot = function (i, k) {
      slots.push(k);
      return buildSlot.call(this, i, k);
    };
    start();
    X.advance(W.p, 2499);
    for (let i = 0; i < 90 && !(S.ruhe <= 0 && S.slots.some((q) => q.k === 41)); i++) W.step(0, v);
    ok(S.slots.some((q) => q.k === 41) && !S.slots.some((q) => q.k === 42), 'Erlensee: Die Kulisse steht vor 2.500 m nicht bereit');
    const folge = [];
    for (let bild = 1; bild <= 9; bild++) {
      neu.length = slots.length = 0;
      W.step(bild === 1 ? 2 : v / 60, v);
      X.raten.netze.bild(renderer, W.p.s, false);
      if (neu.length || slots.length) folge.push([...neu.map((p) => 'Straße ' + p.a), ...slots.map((k) => 'Kulisse ' + k)].join(' + '));
    }
    ok(folge.join(', ') === 'Straße 3770, Straße 4100, Kulisse 42', 'Erlensee: nicht ein Bau je Bild: ' + folge.join(', '));
    X.reset();
  } finally {
    performance.now = now;
  }
}

const KEIM = 12;
const KM = 40;
/** Zählt auf einer Fahrt, was nicht sein darf. */
function mitzaehlen() {
  const n = { bilder: 0, teile: 0, amOrt: 0, eilig: 0, wartend: 0, mehrere: 0, zuSehen: 0, loch: 0, naheOffen: 0, mitLoch: 0, baken: 0, fehlt: 0 };
  const nahe = new Set();
  const renderer = { initTexture() {} };
  const jeBild = (W, arten, teile, amOrt) => {
    n.bilder++;
    const { s } = W.p;
    // Die erste Bake steht 300 m vor der Gabelung und kommt schon vor ihr in den Nahbereich.
    W.xxl.raten.netze.bild(renderer, s, false);
    for (const it of W.xxl.junctions.items.values()) {
      if (it.type !== 'exit') continue;
      for (const m of it.group.children) {
        if (!m.userData.shared || it.link.s - m.position.z - s > NAH) continue;
        n.baken++;
        if (!m.layers.mask) n.fehlt++;
      }
    }
    const loecher = new Set([...arten.Flussbrücke.holes, ...arten.Uferfluss.holes].map((h) => h.it));
    let eilig = false;
    for (const quelle of Object.values(arten)) {
      for (const [key, it] of quelle.items) {
        const vorn = it.plan ? it.plan.s0 : it.b.e0 ?? it.b.c0;
        if (vorn < s + NAH) nahe.add(key);
        if (nahe.has(key) && teile.includes(it.bau.zahl)) eilig = true;
        if (!it.bau.offen) {
          if (loecher.has(it)) n.mitLoch++;
          continue;
        }
        n.wartend++;
        if (it.group.visible) n.zuSehen++;
        if (loecher.has(it)) n.loch++;
        if (vorn < s + NAH - 40) n.naheOffen++; // (die Welt gleicht nur alle 25 m ab)
      }
    }
    n.teile += teile.length;
    n.amOrt += amOrt;
    if (eilig) n.eilig += teile.length;
    // mehr als ein Teil in einem Bild: nur, wenn ein naher Bau oder ein naher Ort (towns.js BUILD_NOW) fertig werden musste
    else if (teile.length + amOrt > 1 && ![...W.xxl.towns.items.values()].some((it) => it.sec.s0 - s < 460)) n.mehrere++;
  };
  return { n, jeBild };
}

/** Zählt auf einer Fahrt, was weit voraus ganz zu sehen war und im nächsten Bild noch dasteht, aber wartet. */
function bleibtStehen() {
  const n = { verglichen: 0, weg: 0, strasse: 0, wald: 0, wo: '' };
  const renderer = { initTexture() {} };
  let zuletzt = new Map();
  const jeBild = (W) => {
    const { s } = W.p;
    W.xxl.raten.netze.bild(renderer, s, false);
    // (in einem Netz stehen die Pflanzen nach Reihen geordnet, innerhalb einer Reihe bunt gemischt)
    const reihe = Math.floor((s + NAH) / ROW) * ROW;
    const jetzt = new Map(); // Stelle → { o (Netz oder Gruppe), da: ganz zu sehen? }
    // (dieselbe Straße, auch wenn sie nach einem neuen Ziel zu einer anderen Autobahn führt)
    for (const { a, sec, group } of W.xxl.pieces.values()) {
      if (a > s + NAH) jetzt.set(`Straße ${sec.kind} ${Math.round(a)}`, { o: group, da: group.children.every((o) => !o.isMesh || o.layers.mask) });
    }
    for (const { props, propRef } of W.xxl.frames.byId.values()) {
      for (const o of props?.meshes ?? []) {
        if (!o?.visible) continue;
        const lage = o.instanceMatrix.array;
        for (let i = o.userData.rowTotal - 1; i >= 0; i--) {
          const wo = propRef - lage[i * 16 + 14];
          if (wo < reihe) break;
          if (wo < s + NAH) continue;
          const k = `${o.name} ${wo.toFixed(1)} ${lage[i * 16 + 12].toFixed(1)}`;
          if (!jetzt.get(k)?.da) jetzt.set(k, { o, da: o.layers.mask !== 0 });
        }
      }
    }
    for (const [k, vor] of zuletzt) {
      const nach = jetzt.get(k);
      if (!vor.da || !nach) continue;
      n.verglichen++;
      if (vor.o !== nach.o) n[k.startsWith('Straße') ? 'strasse' : 'wald']++;
      if (nach.da) continue;
      n.weg++;
      n.wo ||= `${k} bei ${Math.round(s)} m`;
    }
    zuletzt = jetzt;
  };
  return { n, jeBild };
}

fahre(KEIM, 3, Infinity); // was es nur einmal gibt (Wasser, Schilder), entsteht mit dem ersten Bauwerk: vorab
const sofort = fahre(KEIM, KM, Infinity);
const { n, jeBild } = mitzaehlen();
const raten = fahre(KEIM, KM, 1, jeBild);
ok(raten.strassenbilder > 0, 'die Fahrt prüft kein Bild mit einem neuen Straßenstück');
ok(!raten.doppelt, `${raten.doppelt} Bilder bauen noch an der Ferne, obwohl das Straßenstück die ganze Zeit braucht`);
const nie = mitzaehlen();
const ohneZeit = fahre(KEIM, KM, 0, nie.jeBild);

const zahl = {};
const anteil = {};
for (const [key, f] of raten.fertig) {
  (zahl[f.art] ??= []).push(f.teile);
  // (Einen einzelnen Teil hält auch einmal der Rechner auf. Jeder entstand aber auf allen drei Fahrten, da gilt seine
  // kürzeste Zeit, und von allen Bauten der beste. Uferflüsse sind es nur zwei: Aus einer Fahrt allein las der Prüfstand
  // auf einem vollen Rechner auch einmal 54 % statt 16 %, 23.12.2026)
  const zeiten = [sofort, raten, ohneZeit].map((x) => x.fertig.get(key)?.zeiten).filter((l) => l?.length === f.teile);
  const kurz = f.zeiten.map((_, i) => Math.min(...zeiten.map((l) => l[i])));
  anteil[f.art] = Math.min(anteil[f.art] ?? 1, Math.max(...kurz) / kurz.reduce((a, b) => a + b));
}
for (const art of Object.keys(raten.arten)) {
  ok(zahl[art]?.length >= 2, `${art}: nur ${zahl[art]?.length ?? 0} auf der Fahrt, zu wenig zum Prüfen (anderer Keim)`);
  ok(Math.min(...(zahl[art] ?? [0])) >= 8, `${art}: der Bau besteht aus nur ${Math.min(...(zahl[art] ?? [0]))} Teilen`);
  ok(anteil[art] < 0.5, `${art}: ein einziger Teil braucht ${Math.round(anteil[art] * 100)} % der Zeit des ganzen Baus`);
}
ok(n.wartend > 300, `nur ${n.wartend}-mal wartete ein Bauwerk auf seine Teile, die Fahrt prüft das kaum`);
ok(n.mitLoch > 0, 'kein fertiger Fluss mit seinem Loch im Boden, die Fahrt prüft die Löcher nicht');
ok(n.amOrt > 1000, `nur ${n.amOrt} Teile an Orten, die Fahrt prüft nicht, ob sie sich die Zeit mit den Bauwerken teilen`);
ok(!n.mehrere, `${n.mehrere} Bilder bauten mehr als einen Teil, obwohl die Zeit verbraucht war`);
// (am Anfang der Fahrt steht einiges schon nah; unterwegs muss die Ferne reichen, sonst stockt es eben dort, wo es eilt)
ok(n.eilig < n.teile / 3, `${n.eilig} von ${n.teile} Teilen kamen erst, als es eilte: In der Ferne wird zu wenig gebaut`);
for (const [wie, m] of [['mit einem Teil je Bild', n], ['ohne Zeit zum Bauen', nie.n]]) {
  ok(m.baken > 0 && !m.fehlt, `${wie}: ${m.fehlt} von ${m.baken} nahen Ausfahrtbaken fehlen`);
  ok(!m.zuSehen, `${wie}: ${m.zuSehen}-mal war ein halb gebautes Bauwerk zu sehen`);
  ok(!m.loch, `${wie}: ${m.loch}-mal hatte der Boden schon ein Loch, bevor der Fluss darin stand`);
  ok(!m.naheOffen, `${wie}: ${m.naheOffen}-mal stand ein Bauwerk näher als ${NAH} m noch nicht ganz da`);
}
{
  const fern = bleibtStehen();
  fahre(KEIM, 10, 1, fern.jeBild, { wechsel: 10 });
  ok(fern.n.strasse >= 3 && fern.n.wald >= 200, `nur ${fern.n.strasse} Stücke Straße und ${fern.n.wald} Pflanzen weit voraus noch einmal gebaut, die Fahrt prüft das kaum`);
  ok(!fern.n.weg, `${fern.n.weg} von ${fern.n.verglichen}-mal war etwas weit voraus zu sehen und im nächsten Bild weg, etwa ${fern.n.wo}`);
  // Ziele Schlag auf Schlag, zwei Schritte je Bild: Ein Wald zieht um und gleich wieder zurück, in ein Netz, das noch wartet
  const schlag = bleibtStehen();
  let schritte = 0;
  fahre(49, 0.75, 1, (W) => ++schritte % 2 || schlag.jeBild(W), { schritt: 2, wechsel: 2 });
  ok(schlag.n.wald >= 2000, `nur ${schlag.n.wald} Pflanzen weit voraus umgezogen, die Fahrt prüft das kaum`);
  ok(!schlag.n.weg, `Ziele Schlag auf Schlag: ${schlag.n.weg} von ${schlag.n.verglichen}-mal war etwas weit voraus zu sehen und im nächsten Bild weg, etwa ${schlag.n.wo}`);
}
let gleich = 0;
for (const [wie, fahrt] of [['mit einem Teil je Bild', raten], ['ohne Zeit zum Bauen', ohneZeit]]) {
  for (const [key, f] of fahrt.fertig) {
    const g = sofort.fertig.get(key);
    ok(g, `${wie}: ${f.art} ${key} entstand nur in Raten`);
    if (!g) continue;
    ok(g.abdruck === f.abdruck, `${wie}: ${f.art} ${key} sieht anders aus als am Stück gebaut`);
    gleich++;
  }
}
ok(gleich >= 40, `nur ${gleich} Bauwerke verglichen`);

// --- 3. noch einmal bauen, mitten im Bau abräumen --------------------------------------------------------------------
{
  const { W, arten, fertig } = raten;
  const R = W.xxl.raten;
  for (const q of Object.values(arten)) q.reset();
  R.offen.length = 0;
  R.ms = 1e-9; // je Bild ein Teil
  for (const [art, quelle] of Object.entries(arten)) {
    /** Das Bauwerk da der Fahrt noch einmal beginnen. */
    const baue = (da, nah) => {
      const it = { Anschlussstelle: () => quelle.build(da.plan, da.frame, nah), Flussbrücke: () => quelle.build(da.key, da.b, da.sec, nah), Uferfluss: () => quelle.build(da.b, da.sec, nah) }[art]();
      quelle.items.set('probe', it);
      return it;
    };
    const alle = [...fertig.values()].filter((f) => f.art === art).map((f) => f.it);
    const { random } = Math;
    for (const da of alle.slice(0, 5)) {
      const wuerfe = [true, false].map((nah) => {
        let k = 0;
        Math.random = () => (k++, random());
        const it = baue(da, nah);
        for (let i = 0; it.bau.offen && i < 1000; i++) R.takt();
        ok(!it.bau.offen, `${art}: nach 1000 Bildern immer noch nicht fertig`);
        Math.random = random;
        quelle.reset();
        return k;
      });
      ok(wuerfe[0] === wuerfe[1], `${art}: in Raten gebaut zieht sie ${wuerfe[1]} statt ${wuerfe[0]} Zufallszahlen`);
    }
    for (const nach of [1, 6, 11]) {
      const it = baue(alle[0], false);
      for (let i = 0; it.bau.zahl.teile < nach && i < 100; i++) R.takt();
      ok(it.bau.offen, `${art}: nach ${nach} Teilen schon fertig, zum Abräumen mitten im Bau zu spät`);
      const netze = [];
      it.group.traverse((o) => o.geometry && netze.push(o.geometry));
      let frei = 0;
      for (const g of netze) g.addEventListener('dispose', () => frei++);
      const { teile } = it.bau.zahl;
      quelle.reset();
      for (let k = 0; k < 5; k++) R.takt();
      ok(it.bau.zahl.teile === teile, `${art}: nach ${nach} Teilen abgeräumt, gebaut wird daran trotzdem weiter`);
      ok(!it.group.parent && !quelle.items.size, `${art}: nach ${nach} Teilen abgeräumt, hängt aber noch in der Welt`);
      ok(frei === netze.length, `${art}: nach ${nach} Teilen abgeräumt, ${netze.length - frei} von ${netze.length} Netzen bleiben im Speicher`);
    }
  }
}

const art = (a) => `${zahl[a]?.length ?? 0} × ${a} (${Math.min(...(zahl[a] ?? [0]))} bis ${Math.max(...(zahl[a] ?? [0]))} Teile, der längste ${Math.round(anteil[a] * 100)} % der Zeit)`;
console.log(`Raten: ${KM} km, ${n.bilder} Bilder, ${Object.keys(raten.arten).map(art).join(', ')}; ${gleich} wie am Stück gebaut; ${checks} Prüfungen`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');
process.exit(0);

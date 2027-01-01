// Orte in Raten (xxl/towns.js, kit/city.js planOrt und ortsBau, xxl/raten.js): node tools/ortsraten-test.mjs
//
// Anlass („Grafik weiter verbessern“, 22.12.2026): Ein Ort wuchs zwar schon Bild für Bild, aber in großen Happen: der Plan
// bis zu 70 ms am Stück, sein Gerüst 40, jeder neue Baustein bis zu 40 und jede Häuserzeile 15, wo ein Bild 16 hat. Seitdem
// ist all das in Teile zerlegt (raten.js); am ersten Weihnachtsmarkt einer Fahrt hatte es sogar eine halbe Sekunde
// gestockt, weil der Plan für jeden neuen Baustein von vorn begann. Merken darf man die Teile nur daran, dass nichts mehr
// stockt:
// 1. Anfahrt auf Orte jeder Art mit gestellter Uhr: einmal alles sofort, einmal ein Teil je Bild, einmal so eilig, dass der
//    Wagen mitten im Bau ankommt:
//    - derselbe Plan und Zahl für Zahl dieselben Netze, gleich oft Zufall,
//    - je Bild höchstens ein Teil, und kein Teil ist groß gegen den ganzen Bau,
//    - ein Stück ist erst zu sehen, wenn es ganz dasteht,
//    - näher als 450 m steht der Ort ganz da,
//    - sein Zielbrunnen, den die Welt in einem Zug mit dem Stück Straße seiner Insel hinstellt, ist dann schon vorbereitet.
// 2. Zwei Orte zugleich: Ihre Teile wechseln sich ab, jeder wird wie allein.
// 3. Mitten im Bau abgeräumt: kein Schild bleibt im Speicher, nichts hängt in der Welt, gebaut wird daran nichts mehr, und
//    was nur diesem Ort gehört (sein Brunnen, seine Wahrzeichen), verlässt den Baukasten.
//    Mitten im Bau vor den Ort gesprungen: Er steht sofort da, und nichts davon doppelt.
// 4. Brunnen und Garten im Winter: Ihre grüne und ihre winterliche Form entstehen in getrennten Teilen.
// 5. Kein Teil geht für jede Stelle, die er prüft, durch den ganzen Ort: gezählt, nicht gestoppt, wie oft er nach den Angaben
//    eines Bausteins fragt. An der Parklücke am Platz waren es in Lahti 218.256 Fragen in einem Teil, 60 ms am Stück.
import { createHash } from 'node:crypto';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { places, townLen, edges, deKind, deTo } = await import('../src/map/graph.js');
const { PARK } = await import('../src/map/parks.js');
const { J } = await import('../src/game/trip.js');
const { Towns } = await import('../src/world/xxl/towns.js');
const { Fernnetze } = await import('../src/world/xxl/fernnetze.js');
const { brunnenRadius, squareOf } = await import('../src/world/xxl/plan.js');

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  if (++fails <= 20) console.error('FEHLER: ' + msg);
};

const S0 = 5000;
const BUILD_NOW = 450; // (towns.js)
const echteUhr = performance.now.bind(performance);
let uhr = 0; // steht, nur jeder Teil in Raten dauert eine Millisekunde
performance.now = () => uhr;
let wuerfe = 0;
let z = 0;
Math.random = () => (wuerfe++, (z = (z * 16807) % 2147483647) / 2147483647);
// Jeder Baustein, der entsteht: nah oder fern, ein Haus so gut wie ein Wahrzeichen, ein Brunnen oder sein Garten
const gebaut = [];
const { done } = Bau.prototype;
Bau.prototype.done = function (info) {
  gebaut.push(info);
  return done.call(this, info);
};

// So oft fragte bisher jemand einen Baukasten, der durch zaehle ging, nach den Angaben eines Bausteins
let fragen = 0;
const zaehle = (kit) => {
  for (const k of [kit.town, kit.street, kit.fountains, kit.people, kit.landmarks, kit.rest, kit.terminal, kit.modellstadt]) {
    const { info } = k;
    k.info = (name) => (fragen++, info(name));
  }
  return kit;
};

/** Die Ortsdurchfahrt durch den Ort key, der bei s0 beginnt. */
function durchfahrt(key, mehr) {
  const p = places.find((q) => q.key === key || q.name === key);
  const len = townLen(p.pop);
  const s0 = mehr?.s0 ?? S0;
  return { kind: 'stadt', place: p.i, s0, s1: s0 + len, spotS: s0 + Math.round(len * 0.6), frame: 1, ...mehr };
}

/** Prüfsumme über alles, was an einem Ort zu sehen ist: Netze der Reihe nach mit Lage, Stufen und Zahlen. */
function abdruck(group) {
  const h = createHash('sha1');
  const zahlen = (a) => h.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  group.traverse((o) => {
    if (o !== group) h.update([o.type, o.name, o.visible, ...o.position, ...o.quaternion, ...o.scale, o.castShadow, o.receiveShadow, ...(o.isLOD ? o.levels.map((l) => l.distance) : [])].join());
    if (o.isInstancedMesh) zahlen(o.instanceMatrix.array);
    for (const [k, at] of Object.entries(o.geometry?.attributes ?? {})) {
      h.update(k);
      zahlen(at.array);
    }
    if (o.geometry?.index) zahlen(o.geometry.index.array);
  });
  return h.digest('hex');
}
/** Was in group gerade zu sehen ist: Objekt → seine Ecken. */
function zuSehen(group) {
  const out = new Map();
  group.traverseVisible((o) => out.set(o, o.geometry?.attributes.position.count ?? 0));
  return out;
}

/**
 * Den Zielbrunnen der Ortsdurchfahrt sec hinstellen, wie die Welt es mit dem Stück Straße seiner Insel tut (null, wo es
 * keinen gibt): { neu: so viele Bausteine mussten dafür erst entstehen, ungeteilt: so viele Netze noch geteilte Ecken
 * bekommen, garten, summe }.
 */
function zielbrunnen(towns, sec) {
  const sq = squareOf(sec);
  if (!sq) return null;
  const F = towns.kit.fountains;
  const r = brunnenRadius(sq);
  const vorher = gebaut.length;
  const { kind, pass, key } = towns.fountainPass(r, sec.place);
  const teile = Object.values(F.geo((pass && F.ortsbrunnen(pass, key)) ?? kind)).filter((g) => g?.isBufferGeometry);
  const ungeteilt = teile.filter((g) => !g.userData.teil).length;
  const obj = towns.fountain({ r, place: sec.place, seed: 7 });
  const ecken = obj.children.reduce((n, m) => n + (m.geometry?.index?.count ?? 0), 0);
  const out = { neu: gebaut.length - vorher, ungeteilt, garten: ecken > teile.reduce((n, g) => n + g.attributes.position.count, 0), summe: abdruck(obj) };
  obj.userData.dispose();
  return out;
}

/**
 * Die Orte secs anfahren, je Bild schritt Meter und so viele Teile, wie in ms passen, bis sie alle stehen (danach abgeräumt).
 * Ergebnis: orte, je Ort { plan, summe, rest (Meter bis zu ihm, als er fertig war), geruest (nach so vielen Teilen stand er,
 * noch ohne Stücke), stuecke: je Stück { ecken, teile }, halbe: nach diesen Teilen war ein Stück halb gebaut und hatte schon
 * Zusätze, brunnen: sein Zielbrunnen, hingestellt, sobald er steht }, teile: je Teil in Raten seine Dauer (echte ms), neu: je
 * Teil die Bausteine, die darin entstanden, gefragt: je Teil, wie oft er nach Angaben fragte (zaehle), wuerfe und n: was nicht
 * sein darf. bis: nach so vielen Teilen aufhören; Ergebnis dann: die Welt, wie sie ist ({ root, towns, teile }).
 */
function anfahrt(kit, secs, { ms, schritt = 0.6, markt = '', bis = Infinity }) {
  const root = new THREE.Group();
  const towns = new Towns(root);
  towns.kit = kit;
  towns.marktzeit = markt;
  const R = towns.raten;
  R.ms = ms;
  const teile = [];
  const neu = [];
  const gefragt = [];
  let jetzt = [];
  const { baue } = R;
  R.baue = (bau) => {
    if (bau.teile === undefined) {
      const { gen } = bau;
      bau.teile = 0;
      bau.gen = {
        next() {
          const t = echteUhr();
          const vorher = gebaut.length;
          const bisher = fragen;
          const r = gen.next();
          teile.push(echteUhr() - t);
          neu.push(gebaut.slice(vorher));
          gefragt.push(fragen - bisher);
          jetzt.push(bau);
          bau.teile++;
          uhr++;
          return r;
        },
        return: () => gen.return(),
      };
    }
    return baue.call(R, bau);
  };
  const shear = new Map(secs.map((sec) => [sec.frame, { a: 0, b: 0 }]));
  const n = { bilder: 0, mehrere: 0, abwechselnd: 0, stuecke: 0, halb: 0, naheOffen: 0 };
  const orte = secs.map((sec) => ({ sec, stuecke: [], halbe: [], sicht: new Map(), offen: 0, kinder: 0 }));
  z = 7;
  wuerfe = 0;
  towns.begin();
  for (const sec of secs) towns.need(sec, null);
  towns.sweep();
  for (let s = secs[0].s0 - 1700; s < secs.at(-1).s0 && orte.some((o) => !o.summe); s += schritt) {
    jetzt = [];
    const eilt = orte.some((o) => !o.summe && o.sec.s0 - s < BUILD_NOW);
    towns.update(s, shear, 0, 0, null);
    n.bilder++;
    if (!eilt && jetzt.length > ms) n.mehrere++;
    if (new Set(jetzt).size > 1) n.abwechselnd++;
    if ([...towns.items.values()].filter((t) => t.stueck?.teile > 0).length > 1) n.stuecke++;
    if (teile.length >= bis) return { root, towns, teile };
    let stehen = 0;
    for (const o of orte) {
      const t = towns.of(o.sec);
      if (o.sec.s0 - s < BUILD_NOW && (!t || t.group.pending)) n.naheOffen++;
      if (!t) continue;
      stehen++;
      o.geruest ??= teile.length;
      const g = t.group;
      o.brunnen ??= zielbrunnen(towns, o.sec);
      // (Zusätze eines Ortsstücks, Tafeln zum Beispiel, hängen schon am Ort und warten unsichtbar, bis es fertig ist)
      if (o.offen === g.pending && g.children.length > o.kinder) o.halbe.push(teile.length);
      else o.kinder = g.children.length;
      // solange kein Stück fertig wird, kommt nichts dazu
      const sicht = zuSehen(g);
      const dazu = [...sicht.keys()].filter((q) => !o.sicht.has(q));
      if (o.sicht.size && dazu.length && o.offen === g.pending) n.halb++;
      const stueck = jetzt.at(-1);
      if (o.sicht.size && o.offen === g.pending + 1 && stueck) o.stuecke.push({ ecken: dazu.reduce((a, q) => a + sicht.get(q), 0), teile: stueck.teile });
      o.offen = g.pending;
      o.sicht = sicht;
      if (g.pending || o.summe) continue;
      Object.assign(o, { plan: JSON.stringify(t.plan), summe: abdruck(g), rest: o.sec.s0 - s });
    }
    // was noch nicht als Ort dasteht, hängt auch nicht in der Welt
    if (root.children.length !== stehen) n.halb++;
  }
  towns.reset();
  return { teile, neu, gefragt, n, orte, wuerfe };
}

/**
 * anfahrt auf sec, wenn der Baukasten alles hat, was er behält: so oft, bis zweimal gleich viele Teile entstehen. Zweimal reicht
 * nicht immer: Von den Körperteilen der Leute merkt sich figur.js 1200 und wirft dann die ältesten weg. Fällt das in die erste
 * Anfahrt, entstehen in der zweiten ein paar noch einmal (30.12.2026: 2214 statt 2207 Teile, je nachdem, wer unterwegs ist).
 */
function eingespielt(kit, sec, wie) {
  let da = anfahrt(kit, [sec], wie);
  for (let k = 0, davor = -1; k < 6 && da.teile.length !== davor; k++) {
    davor = da.teile.length;
    da = anfahrt(kit, [sec], wie);
  }
  return da;
}

// --- 1. Anfahrt auf Orte jeder Art -----------------------------------------------------------------------------------
const faehre = Array.from({ length: edges.length * 2 }, (_, de) => de).find((de) => deKind(de) === 'faehre');
const WOHIN = {
  'Hanau (am Fluss)': [durchfahrt('Hanau')],
  'Fulda (Weihnachtsmarkt)': [durchfahrt('Fulda'), 'winter'],
  'Dinxperlo (Mühle)': [durchfahrt('Dinxperlo')],
  'Bacharach (Dorf)': [durchfahrt('Bacharach'), 'winter'],
  'SkylineTV-LIVE-Stadt': [durchfahrt('SkylineTV-LIVE-Stadt')],
  'Erlensee (Start der Fahrt)': [durchfahrt('Erlensee', { start: true })],
  Ladepark: [{ kind: 'park', park: 0, s0: S0, s1: S0 + PARK.len, spotS: S0 + PARK.halt - 2, frame: 1 }],
  Fährhafen: [{ kind: 'term', node: -1, de: faehre, transit: 'faehre', transitTo: deTo(faehre), arrival: false, s0: S0, s1: S0 + J.term, place: -1, frame: 1 }],
};
// So viele Ecken darf ein Teil höchstens verschmelzen (citycore.js ECKEN_RATE und der Baustein, mit dem er endet). Fünf Teile
// hat auch das kleinste verschmolzene Stück, sie zählen nicht
const ECKEN_JE_TEIL = 13000; // (bis R84-A197, mit 12.000 je Teil, waren es bis zu 16.700)
const allein = new Map();
let teileAlle = 0;
let laengster = 1;
let stuecke = 0;
let mittenDrin = 0; // so oft kam der Wagen mitten im Bau an
let gaerten = 0; // so viele Zielbrunnen stehen in einem Garten
const meiste = []; // [so oft fragte ein Teil nach den Angaben eines Bausteins, Ort], für 5.
for (const [wo, [sec, markt]] of Object.entries(WOHIN)) {
  // (die erste Fahrt füllt, was sich das Spiel für alle Baukästen merkt; danach ziehen alle gleich viel Zufall)
  const raten = anfahrt(zaehle(createCityKit(W)), [sec], { ms: 1, markt });
  meiste.push([Math.max(...raten.gefragt), wo]);
  const sofort = anfahrt(createCityKit(W), [sec], { ms: Infinity, markt });
  const eilig = anfahrt(createCityKit(W), [sec], { ms: 1, schritt: 3, markt });
  const [a, b, c] = [sofort, raten, eilig].map((q) => q.orte[0]);
  allein.set(sec, a.summe);
  for (const [wie, q, o] of [['ein Teil je Bild', raten, b], ['eilig', eilig, c]]) {
    ok(o.plan === a.plan, `${wo}, ${wie}: ein anderer Plan als am Stück`);
    ok(o.summe === a.summe, `${wo}, ${wie}: sieht anders aus als am Stück gebaut`);
    ok(!q.n.mehrere, `${wo}, ${wie}: ${q.n.mehrere} Bilder bauten mehr als einen Teil, obwohl die Zeit verbraucht war`);
    ok(!q.n.halb, `${wo}, ${wie}: ${q.n.halb}-mal war etwas zu sehen, das noch nicht fertig war`);
    ok(!q.n.naheOffen, `${wo}, ${wie}: ${q.n.naheOffen}-mal stand der Ort näher als ${BUILD_NOW} m noch nicht ganz da`);
  }
  // sein Zielbrunnen: so fertig vorbereitet, dass nichts mehr entsteht, und derselbe wie ganz ohne Vorbereitung
  const ohne = zielbrunnen(Object.assign(new Towns(new THREE.Group()), { kit: createCityKit(W) }), sec);
  ok(!ohne || (ohne.neu && ohne.ungeteilt), `${wo}: Auch ohne Vorbereitung entsteht für den Zielbrunnen nichts, die Prüfung sieht nichts`);
  ok(b.brunnen?.summe === ohne?.summe, `${wo}: Der vorbereitete Zielbrunnen sieht anders aus`);
  ok(!b.brunnen?.neu && !b.brunnen?.ungeteilt, `${wo}: Beim Hinstellen des Zielbrunnens entstehen erst ${b.brunnen?.neu} Bausteine, ${b.brunnen?.ungeteilt} Netze sind nicht vorbereitet`);
  if (ohne?.garten) gaerten++;
  // Park und Hafen sind schnell geplant, nur ihre Bausteine kosten: jeder für sich
  if (sec.kind !== 'stadt') ok(raten.neu.every((q) => q.length < 2), `${wo}: ${raten.neu.filter((q) => q.length > 1).length}-mal entstanden mehrere Bausteine in einem Teil`);
  ok(eilig.wuerfe === sofort.wuerfe, `${wo}: in Raten gebaut zieht er ${eilig.wuerfe} statt ${sofort.wuerfe} Zufallszahlen`);
  ok(a.rest > 800, `${wo}: am Stück gebaut steht er erst ${a.rest.toFixed(0)} m vor dem Wagen`);
  if (c.rest <= BUILD_NOW) mittenDrin++;
  for (const q of b.stuecke) {
    stuecke++;
    ok(q.ecken / Math.max(1, q.teile - 5) < ECKEN_JE_TEIL, `${wo}: Ein Stück mit ${q.ecken} Ecken entsteht in ${q.teile} Teilen`);
  }
  teileAlle += raten.teile.length;
  for (const q of [raten, eilig]) laengster = Math.min(laengster, Math.max(...q.teile) / q.teile.reduce((x, y) => x + y, 0));
}
ok(mittenDrin >= 5, `nur an ${mittenDrin} Orten kam der eilige Wagen mitten im Bau an, das prüft kaum, ob er dann fertig wird`);
ok(stuecke >= 40, `nur ${stuecke} Stücke gemessen`);
ok(gaerten, 'kein Zielbrunnen steht in einem Garten, ob der vorbereitet ist, bleibt ungeprüft');
// (gemessen am besten Ort: Einen einzelnen Teil hält auch einmal der Rechner auf)
ok(laengster < 0.1, `an jedem Ort braucht ein einziger Teil mindestens ${Math.round(laengster * 100)} % der Zeit des ganzen Baus`);

// --- 2. Zwei Orte zugleich -------------------------------------------------------------------------------------------
{
  const [nah] = WOHIN['Fulda (Weihnachtsmarkt)'];
  const [dorf] = WOHIN['Bacharach (Dorf)'];
  // (fast gleich weit weg: So sind auch ihre nahen Stücke zugleich in Arbeit)
  const fern = { ...dorf, s0: S0 + 10, s1: dorf.s1 + 10, spotS: dorf.spotS + 10, frame: 2 };
  const { orte, n } = anfahrt(createCityKit(W), [nah, fern], { ms: 3, markt: 'winter' });
  ok(orte[0].summe === allein.get(nah) && orte[1].summe === allein.get(dorf), 'zwei Orte zugleich: einer sieht anders aus als allein gebaut');
  ok(n.abwechselnd > 5 && n.stuecke > 5, `zwei Orte zugleich: nur in ${n.abwechselnd} Bildern entstand etwas an beiden, nur in ${n.stuecke} an Stücken von beiden`);
  ok(!n.halb && !n.naheOffen && !n.mehrere, `zwei Orte zugleich: ${JSON.stringify(n)}`);
}

// --- 3. Mitten im Bau abräumen ---------------------------------------------------------------------------------------
{
  const kit = createCityKit(W);
  // (hier hat schon das Gerüst ein Schild: „Entführt“)
  const [sec] = WOHIN['SkylineTV-LIVE-Stadt'];
  const texte = () => kit.core.textMats.size;
  const langsam = { ms: 1, schritt: 0.3 }; // langsam genug, dass der ganze Ort in Raten entsteht
  const ganz = eingespielt(kit, sec, langsam);
  const { geruest, halbe } = ganz.orte[0];
  const alle = ganz.teile.length;
  const vorher = texte();
  let schilder = 0; // so oft hatte ein Ort, der noch nicht stand, schon Schilder
  let stehend = 0; // … stand er schon, aber noch nicht mit allen Stücken
  for (const nach of [1, 100, geruest >> 1, geruest - 9, geruest - 4, geruest - 1, geruest + 4, geruest + 30, (geruest + alle) >> 1, alle - 3]) {
    const { root, towns, teile } = anfahrt(kit, [sec], { ...langsam, bis: nach });
    const da = towns.of(sec);
    if (!da && texte() > vorher) schilder++;
    if (da?.group.pending) stehend++;
    const inst = [];
    const netze = [];
    root.traverse((o) => {
      if (o.isInstancedMesh) inst.push(o);
      if (o.geometry?.userData.merged) netze.push(o.geometry);
    });
    let frei = 0;
    for (const o of [...inst, ...netze]) o.addEventListener('dispose', () => frei++);
    // Selbst im laufenden Spiel geht ein abgebrochener Bau sofort ganz (#549).
    towns.raten.netze = new Fernnetze();
    towns.raten.netze.bild({}, 0, false);
    towns.begin();
    towns.sweep();
    const wo = `nach ${teile.length} Teilen abgeräumt`;
    ok(texte() === vorher, `${wo}: ${texte() - vorher} Schilder bleiben im Speicher`);
    ok(!root.children.length && !towns.items.size, `${wo}: noch etwas davon in der Welt`);
    ok(frei === inst.length + netze.length, `${wo}: ${inst.length + netze.length - frei} Netze bleiben im Speicher`);
    const stand = teile.length;
    for (let k = 0; k < 5; k++) towns.update(sec.s0 - 1000, new Map(), 0, 0, null);
    ok(teile.length === stand, `${wo}: gebaut wird daran trotzdem weiter`);
  }
  ok(schilder && stehend, `beim Abräumen hatte ${schilder}-mal ein halber Ort schon Schilder, ${stehend}-mal fehlten nur Stücke: Die Prüfung sieht nicht beides`);
  const wieder = anfahrt(kit, [sec], langsam);
  ok(wieder.orte[0].summe === allein.get(sec), 'nach dem Abräumen noch einmal gebaut: sieht anders aus');
  // … oder der Wagen steht plötzlich davor (Sprung in der Welt): Das angefangene Stück wird fertig, nicht doppelt gebaut
  ok(halbe.length, 'nie war ein Stück mit Zusätzen halb fertig, der Sprung mitten hinein prüft nichts');
  for (const nach of [geruest + 3, ...halbe.slice(0, 3)]) {
    const { towns } = anfahrt(kit, [sec], { ...langsam, bis: nach });
    towns.update(sec.s0 - BUILD_NOW + 10, new Map([[sec.frame, { a: 0, b: 0 }]]), 0, 0, null);
    const { group } = towns.of(sec);
    ok(!group.pending && abdruck(group) === allein.get(sec), `nach ${nach} Teilen vor den Ort gesprungen: ${group.pending} Stücke fehlen, oder er sieht anders aus`);
    towns.reset();
    ok(texte() === vorher, `nach ${nach} Teilen vor den Ort gesprungen, dann abgeräumt: ${texte() - vorher} Schilder bleiben im Speicher`);
  }
}

// … und was nur ihm gehört, sein Brunnen und seine Wahrzeichen: genau dann abgeräumt, wenn es eben entstanden ist
{
  const kit = createCityKit(W);
  const [sec] = WOHIN['Dinxperlo (Mühle)'];
  const eigen = (info) => info.kind === 'landmark' || info.name.startsWith('Ort:');
  const da = () => [kit.fountains, kit.landmarks].flatMap((k) => k.list().filter((name) => eigen({ name, kind: k === kit.landmarks ? 'landmark' : '' }) && (k.built(name) || k.built(name, true))));
  const langsam = { ms: 1, schritt: 0.3 };
  const stellen = eingespielt(kit, sec, langsam).neu.flatMap((q, i) => (q.some(eigen) ? [i + 1] : []));
  ok(stellen.length >= 3, `nur ${stellen.length} Teile bauen etwas, das nur diesem Ort gehört (erwartet: Brunnen, Mühle fern, Mühle nah)`);
  for (const nach of stellen) {
    const { towns } = anfahrt(kit, [sec], { ...langsam, bis: nach });
    const vorher = da();
    towns.begin();
    towns.sweep();
    ok(vorher.length && !da().length, `Dinxperlo nach ${nach} Teilen abgeräumt: Im Baukasten bleiben ${da().join(', ')} (vorher: ${vorher.join(', ')})`);
  }
}

// --- 4. Brunnen und Garten im Winter: je Form ein eigener Teil --------------------------------------------------------
// Mit Blumen gibt es sie grün und winterlich. In einem Teil entstanden beide Formen, in Bonn 27 ms am Stück (#549).
{
  let [winterlich, viel] = [0, ''];
  for (const key of ['Bonn', 'Bad Vilbel', 'Uelzen', 'Lüneburg']) {
    const sec = durchfahrt(key);
    const towns = Object.assign(new Towns(new THREE.Group()), { kit: createCityKit(W) });
    const F = towns.kit.fountains;
    const r = brunnenRadius(squareOf(sec));
    const { kind, pass, key: ort } = towns.fountainPass(r, sec.place);
    const def = (pass && F.ortsbrunnen(pass, ort)) ?? kind;
    if (def !== kind) F.hold(def);
    const anfang = gebaut.length;
    for (let von = anfang, gen = F.vorab(kind, r, def, true); !gen.next().done; von = gebaut.length) if (gebaut.length > von + 1) viel += ` ${key} ${gebaut.length - von}`;
    const fertig = gebaut.length;
    winterlich += fertig - anfang - new Set(gebaut.slice(anfang).map((info) => info.name)).size; // (beide Formen heißen gleich)
    const f = F.onIsland(kind, r, def, true);
    ok(gebaut.length === fertig, `${key}: Beim Hinstellen im Winter entstehen noch ${gebaut.length - fertig} Formen`);
    f.userData.dispose?.();
  }
  ok(winterlich >= 2 && !viel, `${winterlich} Winterformen, mehr als eine Form in einem Teil:${viel}`);
}

// --- 5. Kein Teil fragt zu oft ----------------------------------------------------------------------------------------
// (Code-Audit 11, R84-A189, 1.1.2027: Wo an der Parklücke am Platz ein Auto stehen darf, suchte der Plan alle 10 cm neu, und für
// jede Stelle ging er durch alle Stücke des Orts. Eine Großstadt hat rund tausend: Viermal durch alle darf ein Teil gehen)
{
  const FRAGEN_JE_TEIL = 4000;
  for (const key of ['Lahti', 'Alsdorf']) {
    const { gefragt, orte } = anfahrt(zaehle(createCityKit(W)), [durchfahrt(key)], { ms: 1 });
    ok(orte[0].summe, `${key}: Der Ort stand nie ganz da, so sieht die Prüfung nicht jeden Teil`);
    meiste.push([Math.max(...gefragt), key]);
  }
  meiste.sort((a, b) => b[0] - a[0]);
  const [[n, wo]] = meiste;
  ok(meiste.length === 2 + Object.keys(WOHIN).length && n > 300 && n < FRAGEN_JE_TEIL, `${wo}: Ein Teil fragt ${n}-mal nach den Angaben eines Bausteins (höchstens ${FRAGEN_JE_TEIL})`);
  console.log(`Fragen nach Bausteinen: höchstens ${n} in einem Teil (${wo})`);
}

console.log(`Orte in Raten: ${Object.keys(WOHIN).length} Orte, ${teileAlle} Teile, der längste ${(laengster * 100).toFixed(0)} % der Zeit eines Orts, ${stuecke} Stücke; ${checks} Prüfungen`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');
process.exit(0);

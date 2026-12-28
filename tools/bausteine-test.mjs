// Geometrie der Baukästen (src/world/kit, Code-Audit 8, Befund BK-1, 16.12.2026): Jede Geometrie jedes Bausteins der
// sechs Baukästen (Häuser, Straße, Brunnen, Menschen, Wahrzeichen, Rastanlage), nah und fern, und jeder der 427
// Ortsbrunnen (forPlace: eigener Stein, Figur, Wappen, Zierden und Garten auf der Insel), nah und fern: alle Attribute
// endlich, gleich viele Einträge, der Index im Bereich. Vorher hatte der Eimer des Ziehbrunnens (fountainWell) 84 Ecken
// mit der Farbe NaN – ks mit einem Wert weniger als das Profil –, und composeGeo trug sie in 22 Ortsbrunnen, darunter
// Erlensee, wo jede Fahrt beginnt. Dazu die Klasse an ihrer Quelle: lathe wirft, wenn ks oder die Farben je Band
// kürzer sind als das Profil (Gegenprobe).
// Und die Freigabe (Befund BK-3, 16.12.2026): Was ein gebautes Stück (Ort, Ladepark, Rastanlage, Zielbrunnen,
// Ortsbrunnen in jedem Zustand, Sonderbausteine, Wahrzeichen mit Drehteilen) eigens bekommt, gibt kit.release frei;
// was es mit anderen teilt, bleibt. Vorher blieben die Bodenflecken der Gehenden jedes Orts im Speicher und auf der
// Grafikkarte, ein Netz je durchfahrenem Ort.
//   node tools/bausteine-test.mjs
import { createHash } from 'node:crypto';

const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) {
    t[k] = v;
    return true;
  },
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const { W } = await import('../src/curve.js');
const { spaetFrei } = await import('../src/world/kit/stil.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const L = await import('../src/world/kit/layout.js');
const { kleidKey, passOf } = await import('../src/world/kit/brunnenpass.js');
const { places, townLen } = await import('../src/map/graph.js');
const { jedesKleid } = await import('./lib/festkleider.mjs');
const THREE = await import('three');
const { townPlan, parkPlan } = await import('../src/world/xxl/towns.js');
const { applyZustand } = await import('../src/world/kit/brunnen-zustand.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 30) console.error('FEHLER: ' + msg);
  }
}
const t0 = Date.now();
const city = createCityKit(W);

/** Alle Attribute endlich und gleich lang, der Index im Bereich. Gibt die Zahl der Geometrien zurück (1). */
function endlich(where, geo) {
  const n = geo.attributes.position ? geo.attributes.position.count : 0;
  for (const [name, at] of Object.entries(geo.attributes)) {
    ok(at.count === n, `${where}: ${name} hat ${at.count} Einträge, position ${n}`);
    const a = at.array;
    let bad = 0;
    for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) bad++;
    ok(!bad, `${where}: ${bad} Werte in ${name} nicht endlich`);
  }
  if (geo.index) {
    const ix = geo.index.array;
    let max = -1;
    for (let i = 0; i < ix.length; i++) if (ix[i] > max) max = ix[i];
    ok(max < n, `${where}: Index ${max} bei ${n} Ecken`);
  }
  return 1;
}
/** Jede Geometrie in g (Teile eines Bausteins: tint, fixed, gloss, water, light, roof …). */
function teile(where, g) {
  let n = 0;
  for (const [k, v] of Object.entries(g)) if (v && v.isBufferGeometry) n += endlich(`${where}.${k}`, v);
  for (const k of ['w', 'd', 'h', 'r']) if (g.info && g.info[k] !== undefined) ok(Number.isFinite(g.info[k]), `${where}: info.${k} = ${g.info[k]}`);
  return n;
}
/** Jede Geometrie eines gebauten Objekts. */
function gebaut(where, obj) {
  let n = 0;
  obj.traverse((o) => {
    if (o.geometry) n += endlich(`${where} ${o.name || o.type}`, o.geometry);
  });
  return n;
}

// --- 1. jeder Baustein, nah und fern -------------------------------------------------------------------------------
const zahl = { bausteine: 0, geos: 0, gebaut: 0, orte: 0, ortGeos: 0 };
for (const kn of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest', 'terminal', 'modellstadt']) {
  const kit = city[kn];
  for (const name of kit.list()) {
    zahl.bausteine++;
    let g;
    let f;
    try {
      g = kit.geo(name, false);
      f = g && kit.geo(name, true);
    } catch (e) {
      ok(false, `${kn}/${name}: Bau wirft (${e.message})`);
      continue;
    }
    if (g) {
      zahl.geos += teile(`${kn}/${name}`, g);
      if (f && f !== g) zahl.geos += teile(`${kn}/${name} (fern)`, f);
      continue;
    }
    // nur gebaut (Schilder mit Schrift, Banner, Riesenrad, Fangruppe …); der Boden der Rastanlage braucht ihren Plan (unten)
    if (kit.info(name)?.kind === 'ground') continue;
    let obj;
    try {
      obj = kit.build(name, {});
    } catch (e) {
      ok(false, `${kn}/${name}: ohne Angaben nicht zu bauen (${e.message}) – hier mit Angaben prüfen`);
      continue;
    }
    zahl.gebaut++;
    zahl.geos += gebaut(`${kn}/${name}`, obj);
    city.release(obj);
  }
}
// Eine Farbe ist überall dieselbe: Mischt ein Baustein (mix) aus freien Farben genau eine, die andere als eigene Zahl tragen und
// die der Stilfilter dort schon verändert hat, sähen diese danach anders aus als davor (28.12.2026: das Tower-Dach am Flughafen)
ok(!spaetFrei.size, `Diese Farben tragen die einen Bausteine gefiltert und die anderen frei: ${[...spaetFrei].map((x) => `0x${x.toString(16)}`).join(', ')} – beim Mischen den Anteil etwas ändern`);
// die Rastanlage als Ganzes (mit ihrem Boden)
{
  const rest = city.buildRest(city.planRest({ name: 'Hanau', title: 'Rasthof Prüfung', seed: 4 }));
  zahl.geos += gebaut('Rastanlage', rest);
  city.release(rest);
}
// jedes Terminal einer Überfahrt (Fähre, Luftfracht, Autozug, Eurotunnel; Abfahrt und Ankunft) als Ganzes, mit Boden
for (const [art, label] of [['faehre', 'Fähre'], ['flug', 'Luftfracht'], ['zug', 'Autozug'], ['tunnel', 'Eurotunnel']]) {
  for (const arrival of [false, true]) {
    const term = city.buildTown(city.planTerminal({ art, label, to: 'Prüfstadt', arrival, len: arrival ? 150 : 220, seed: 5 }));
    zahl.geos += gebaut(`Terminal ${label} ${arrival ? 'Ankunft' : 'Abfahrt'}`, term);
    city.release(term);
  }
}
ok(zahl.bausteine > 1000 && zahl.geos > 3000, `nur ${zahl.bausteine} Bausteine mit ${zahl.geos} Geometrien geprüft`);

// --- 2. jeder Ortsbrunnen, nah (mit Garten und Zierden) und fern ----------------------------------------------------
const F = city.fountains;
const modelle = new Map();
for (const p of jedesKleid(places)) {
  const pass = passOf(p);
  const wo = kleidKey(p.name, pass);
  let grp;
  let fern;
  try {
    grp = F.forPlace(pass, p.key, L.islandRadius(p));
    fern = F.geo(grp.userData.info.def || pass.kind, true);
  } catch (e) {
    ok(false, `${wo} (${pass.kind}): Bau wirft (${e.message})`);
    continue;
  }
  // Nur die Positionen, ohne Name, Farben, Texttafeln und den eventuell angebauten Inselgarten.
  const g = F.geo(grp.userData.info.def || pass.kind);
  const summe = createHash('sha256');
  for (const k of ['fixed', 'gloss', 'tint', 'roof', 'water']) {
    if (g[k]) summe.update(g[k].attributes.position.array);
  }
  const id = summe.digest('hex');
  ok(!modelle.has(id), `${wo}: gleicher Brunnen wie in ${modelle.get(id)}`);
  modelle.set(id, wo);
  if (!pass.fest) zahl.orte++;
  zahl.ortGeos += gebaut(`${wo} (${pass.kind})`, grp);
  zahl.ortGeos += teile(`${wo} (${pass.kind}, fern)`, fern);
  city.release(grp);
}
ok(zahl.orte === places.length && zahl.orte >= 400, `nur ${zahl.orte} Ortsbrunnen geprüft`);

// --- 3. lathe wirft, wenn Helligkeiten oder Farben fehlen (Gegenprobe) -----------------------------------------------
{
  const prof = [[0.1, 0], [0.2, 0.1], [0.15, 0.2]];
  const wirft = (col, o) => {
    try {
      new Bau({ lod: 0 }).F.lathe(0, 0, 0, prof, col, o);
      return false;
    } catch {
      return true;
    }
  };
  ok(wirft(0xffffff, { ks: [1, 0.9] }), 'lathe: ks mit 2 Werten für 3 Profilpunkte wirft nicht (die Ecken würden NaN)');
  ok(wirft([0xffffff], {}), 'lathe: 1 Farbe für 2 Bänder wirft nicht');
  ok(!wirft([0xffffff, 0x808080], { ks: [1, 0.9, 0.8] }) && !wirft(0xffffff, {}), 'lathe wirft auch mit passenden Angaben');
}

// --- 4. Freigabe: Eigenes geht mit, Geteiltes bleibt (Befund BK-3) -------------------------------------------------
// Jedes Stück wird zweimal gleich gebaut. Eine Geometrie (oder ein InstancedMesh mit seinen Puffern), die nur im
// ersten Bau steckt, gehört ihm allein: Nach kit.release muss sie freigegeben sein (sonst hält three.js Puffer und
// VAO bis zum Ende der Fahrt). Eine, die auch der zweite Bau nutzt, ist geteilt (Baustein, Texttafel, Arme der
// Fangruppe) und darf es nicht sein – der zweite steht ja noch.
const weg = new WeakSet();
for (const K of [THREE.BufferGeometry, THREE.InstancedMesh]) {
  const d = K.prototype.dispose;
  K.prototype.dispose = function () {
    weg.add(this);
    return d.call(this);
  };
}
const frei = { stuecke: 0, eigen: 0, geteilt: 0, leben: 0 };
function freigabe(where, bau) {
  let a;
  let b;
  try {
    a = bau();
    b = bau();
  } catch (e) {
    ok(false, `${where}: Bau wirft (${e.message})`);
    return;
  }
  const inhalt = (g) => {
    const s = new Set();
    g.traverse((o) => {
      if (o.geometry) s.add(o.geometry);
      if (o.isInstancedMesh) s.add(o);
    });
    return s;
  };
  const A = inhalt(a);
  const B = inhalt(b);
  a.traverse((o) => {
    if (o.name === 'Leben') frei.leben++;
  });
  city.release(a);
  const name = (x) => (x.isInstancedMesh ? 'InstancedMesh' : x.type) + (x.attributes?.position ? ':' + x.attributes.position.count : '');
  const nichtFrei = [...A].filter((x) => !B.has(x) && !weg.has(x));
  const zuFrei = [...A].filter((x) => B.has(x) && weg.has(x));
  ok(!nichtFrei.length, `${where}: ${nichtFrei.length} eigene Geometrien nach release nicht freigegeben (${nichtFrei.map(name).join(', ')})`);
  ok(!zuFrei.length, `${where}: ${zuFrei.length} geteilte Geometrien freigegeben, die der zweite Bau noch nutzt (${zuFrei.map(name).join(', ')})`);
  frei.stuecke++;
  frei.eigen += [...A].filter((x) => !B.has(x)).length;
  frei.geteilt += [...A].filter((x) => B.has(x)).length;
  city.release(b);
}
{
  // Orte: je Größe der erste, dazu Erlensee (Start, Supercharger), Frankfurt am Main und Köln (Fluss, Wahrzeichen),
  // Amsterdam (Hochhäuser), London (Linksverkehr) und die SkylineTV-LIVE-Stadt (Hochbahn, Modellbauer, Schrift) – mit den
  // Plänen wie im Spiel (xxl/towns.js)
  const wahl = new Map();
  for (const p of places) {
    const sz = L.sizeOf(p.pop ?? 0);
    if (!wahl.has(sz)) wahl.set(sz, p);
  }
  for (const n of ['Erlensee', 'Frankfurt am Main', 'Köln', 'Amsterdam', 'London', 'SkylineTV-LIVE-Stadt']) {
    const p = places.find((q) => q.name === n);
    ok(!!p, `Ort ${n} fehlt`);
    if (p) wahl.set(n, p);
  }
  for (const p of wahl.values()) {
    const len = townLen(p.pop);
    const plan = townPlan(city, { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) });
    freigabe(`Ort ${p.name} (${plan.size})`, () => city.buildTown(plan));
  }
  for (let k = 0; k < 3; k++) {
    const plan = parkPlan(city, { kind: 'park', park: k, s0: 0, s1: 600 });
    freigabe(`Ladepark ${k}`, () => city.buildTown(plan));
  }
  const rest = city.planRest({ name: 'Hanau', title: 'Rasthof Prüfung', seed: 4 });
  freigabe('Rastanlage', () => city.buildRest(rest));
  for (const size of ['dorf', 'klein', 'stadt', 'gross']) freigabe(`Zielbrunnen ${size}`, () => city.goalFountain({ size, seed: 3 }));
  // der Ortsbrunnen, wie ihn xxl/towns.js fountain baut, in jedem Zustand der Suche (game/zustand.js)
  const p = places.find((q) => q.name === 'Erlensee');
  for (const z of [null, 'aus', 'leer', 'gefroren', 'kaputt', 'zaun']) {
    freigabe(`Ortsbrunnen ${p.name} ${z || 'heil'}`, () => {
      const o = F.forPlace(passOf(p), p.key, 6);
      if (z) applyZustand(o, z, F.core, 6);
      return o;
    });
  }
  // was nicht nur zusammengesetzt wird: die Sonderbausteine (Schilder, Banner …) und Wahrzeichen mit Drehteilen
  for (const kn of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest', 'terminal', 'modellstadt']) {
    const kit = city[kn];
    for (const name of kit.list()) {
      const info = kit.info(name);
      if (info.kind === 'ground' || info.kind === 'part') continue;
      if (kit.geo(name) && !info.animated) continue;
      freigabe(`${kn}/${name}`, () => kit.build(name, {}));
    }
  }
  ok(frei.stuecke > 40 && frei.eigen > 500 && frei.geteilt > 50 && frei.leben >= 5, `Freigabe nur an wenigen geprüft: ${JSON.stringify(frei)}`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log(`Bausteine: ${zahl.bausteine} (${zahl.gebaut} nur gebaut) mit ${zahl.geos} Geometrien, ${zahl.orte} Ortsbrunnen mit ${zahl.ortGeos} Geometrien – alle Attribute endlich; Freigabe an ${frei.stuecke} Stücken: ${frei.eigen} eigene Geometrien frei (${frei.leben} Orte mit Menschen), ${frei.geteilt} geteilte geblieben · ${((Date.now() - t0) / 1000).toFixed(1)} s`);

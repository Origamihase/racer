// Geometrie der Baukästen (src/world/kit, Code-Audit 8, Befund BK-1, 16.12.2026): Jede Geometrie jedes Bausteins der
// sechs Baukästen (Häuser, Straße, Brunnen, Menschen, Wahrzeichen, Rastanlage), nah und fern, und jeder der 427
// Ortsbrunnen (forPlace: eigener Stein, Figur, Wappen, Zierden und Garten auf der Insel), nah und fern: alle Attribute
// endlich, gleich viele Einträge, der Index im Bereich. Vorher hatte der Eimer des Ziehbrunnens (fountainWell) 84 Ecken
// mit der Farbe NaN – ks mit einem Wert weniger als das Profil –, und composeGeo trug sie in 22 Ortsbrunnen, darunter
// Erlensee, wo jede Fahrt beginnt. Dazu die Klasse an ihrer Quelle: lathe wirft, wenn ks oder die Farben je Band
// kürzer sind als das Profil (Gegenprobe).
//   node tools/bausteine-test.mjs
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
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const L = await import('../src/world/kit/layout.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { places } = await import('../src/map/graph.js');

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
for (const kn of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest']) {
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
// die Rastanlage als Ganzes (mit ihrem Boden)
{
  const rest = city.buildRest(city.planRest({ name: 'Hanau', title: 'Rasthof Prüfung', seed: 4 }));
  zahl.geos += gebaut('Rastanlage', rest);
  city.release(rest);
}
ok(zahl.bausteine > 1000 && zahl.geos > 3000, `nur ${zahl.bausteine} Bausteine mit ${zahl.geos} Geometrien geprüft`);

// --- 2. jeder Ortsbrunnen, nah (mit Garten und Zierden) und fern ----------------------------------------------------
const F = city.fountains;
for (const p of places) {
  const pass = passOf(p);
  let grp;
  let fern;
  try {
    grp = F.forPlace(pass, p.key, L.islandRadius(p));
    fern = F.geo(grp.userData.info.def || pass.kind, true);
  } catch (e) {
    ok(false, `${p.name} (${pass.kind}): Bau wirft (${e.message})`);
    continue;
  }
  zahl.orte++;
  zahl.ortGeos += gebaut(`${p.name} (${pass.kind})`, grp);
  zahl.ortGeos += teile(`${p.name} (${pass.kind}, fern)`, fern);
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

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log(`Bausteine: ${zahl.bausteine} (${zahl.gebaut} nur gebaut) mit ${zahl.geos} Geometrien, ${zahl.orte} Ortsbrunnen mit ${zahl.ortGeos} Geometrien – alle Attribute endlich · ${((Date.now() - t0) / 1000).toFixed(1)} s`);

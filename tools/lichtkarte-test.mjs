// Prüfstand für das Lampenlicht (src/world/xxl/lichtkarte.js, src/curve.js cwLaternen und cwGlanz). „Grafik weiter
// verbessern“, 22.12.2026: Laternen und Schaufenster glühten nur selbst; die Straße darunter, die Hauswände, die
// Menschen und die Autos daneben blieben dunkelblau, und die Scheinwerfer der anderen Autos warfen kein Licht.
// Geprüft wird ohne Grafik, in der ganzen XXL-Welt und mit der Formel des Shaders selbst (tools/lib/glsl.mjs liest sie
// aus seinem Text). Wo eine Lampe hängt, sagen ihre Flächen im Netz der Welt, nicht die Liste der Lichtkarte:
// 1. Bausteine: Jeder Baustein der Orte mit leuchtenden Flächen hat dort Lichtquellen, wo sie sitzen, mit ihrer ganzen
//    Fläche und ihrer Blickrichtung. Eine Laterne ist genau eine Quelle.
// 2. Orte: Unter jeder Laterne ist es hell, vor jeder Haustürlampe, unter dem Dach des Ladeparks und des Terminals, unter
//    dem Flutlicht, um jeden Brunnen und vor den Hütten des Weihnachtsmarkts auch, vor jedem Schaufenster heller als
//    dahinter. Weit weg von jeder Lampe ist es dunkel, hoch über der Laterne auch. Fast nichts ist überstrahlt.
// 3. Ring: Was beim Fahren Zeile für Zeile entstanden ist, gleicht einer frisch gerechneten Karte, auch nach Sprüngen,
//    in neuen Orten und am Autobahnkreuz. Nah am Wagen stimmt sie in jedem Bild, und keines rechnet dafür die halbe Karte.
// 4. Ausfahrt: Das Licht der Masten bleibt unter ihnen, auch wenn sich ihre Autobahn neben der Rampe wegdreht.
// 5. Tag: Es wird nichts gerechnet und nichts zur Grafikkarte geschickt. Wird es mitten in einer Stadt dunkel, verteilt
//    sich die Arbeit auf mehrere Bilder.
// 6. Autos: vorn weiß, hinten rot, beim Bremsen heller; das Licht fährt mit und lässt keine Spur zurück. Der eigene
//    Wagen wirft nur rotes (seine Scheinwerfer sind genauer: cwKegel).
// 7. Spiegelbild: Schaut der gespiegelte Strahl zur Laterne, ist es hell, daneben nicht. An einer scharfen Kante, an der er
//    sich je Bildpunkt um viele Grad dreht, bleibt es nah am Mittel über den Bildpunkt (sonst: eine Kette heller Punkte). Bei
//    einer fernen Laterne genügen dafür anderthalb.
//   node tools/lichtkarte-test.mjs
import { makeWorld, THREE, G } from './lib/xxlwelt.mjs';
import { rechner, bildVon } from './lib/glsl.mjs';

const { W: WELT, sunUniforms, LICHTKARTE: K, LICHT_TEX, GLANZ_TEX, VERKEHR_TEX } = await import('../src/curve.js');
const { LICHT, JE_BILD, Lichtkarte, Verkehrslicht, quellenVon } = await import('../src/world/xxl/lichtkarte.js');
const { FENSTER_U } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { installDebug } = await import('../src/world/xxl/debug.js');
const { PARKS, PARK } = await import('../src/map/parks.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
  return c;
};
/** Eine Reihe gleicher Prüfungen: meldet höchstens drei Fehler im Einzelnen. */
const alle = (was, liste, gut, sag) => {
  const schlecht = liste.filter((x) => !gut(x));
  checks += liste.length;
  fails += schlecht.length;
  if (schlecht.length) console.error(`FEHLER: ${was}: ${schlecht.length} von ${liste.length} nicht. ${schlecht.slice(0, 3).map(sag).join(' | ')}`);
};
const z2 = (v) => v.toFixed(2);

// Die Formeln des Shaders, wie sie auf der Grafikkarte laufen, und ihre Bilder aus den Uniforms des Materials
const mat = WELT.phys({ clearcoat: 1 });
const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
mat.onBeforeCompile(sh, {});
const laternen = rechner(sh.fragmentShader, 'cwLaternen');
const [glanz, leuchte, breit] = ['cwGlanz', 'cwLeuchte', 'cwBreit'].map((f) => rechner(sh.fragmentShader, f));
const uni = {};
for (const [k, u] of Object.entries(sh.uniforms)) if (u.value?.isDataTexture) uni[k] = bildVon(u.value);
const UP = [0, 1, 0];
/** Lampenlicht (rot, grün, blau) an der Stelle p der geraden Welt (x quer, y hoch, z = −Meter voraus), Normale n. */
const licht = (p, n = UP) => laternen({ ...uni, uLampe: 1, uLichtRing: sunUniforms.uLichtRing.value, vCwGerade: p }, n);
const imLack = rechner(`vec3 imLack( vec3 normal ) { vec3 outgoingLight = vec3( 0.0 ); ${/vec3 cwR = [^]*?cwGlanz\([^;]*;/.exec(sh.fragmentShader)[0]} return outgoingLight; }`, 'imLack');
/** Wie hell sich eine Leuchte am Punkt p im Strahl r spiegelt, der sich über den Bildpunkt um dreht verändert (0: ebener Lack). */
const spiegelbild = (p, r, dreht = [0, 0, 0]) => {
  const U = { ...uni, uLampe: 1, uLichtRing: sunUniforms.uLichtRing.value, vCwGerade: p, vViewPosition: UP, viewMatrix: 0, cwG: 1 };
  Object.assign(U, { inverseTransformDirection: () => r, dFdx: () => dreht, dFdy: () => [0, 0, 0] });
  Object.assign(U, { cwBreit: (x) => breit(U, x), cwLeuchte: (x) => leuchte(U, x), cwGlanz: (x, b) => glanz(U, x, b) });
  return imLack(U, UP)[0];
};

/** Leuchtende Dreiecke einer Geometrie, in Stücke unter zwei Metern geteilt: { c: Mitte, n: Normale, a: Fläche }; fenster: nur die mit FENSTER_U. */
function flaechen(geo, fenster) {
  if (!geo) return [];
  const P = geo.attributes.position;
  const U = geo.attributes.uv;
  const I = geo.index;
  const out = [];
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  const n = I ? I.count : P.count;
  for (let t = 0; t < n; t += 3) {
    const i = [0, 1, 2].map((k) => (I ? I.getX(t + k) : t + k));
    if (fenster && Math.abs(U.getX(i[0]) - FENSTER_U) > 1e-4) continue;
    i.forEach((k, j) => v[j].fromBufferAttribute(P, k));
    const quer = new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0]));
    const a = quer.length() / 2;
    if (a < 1e-6) continue;
    quer.normalize();
    // (in m × m gleiche Stücke: m auf den Seiten, dazwischen auf dem Kopf stehende)
    const m = Math.min(40, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) / 2));
    const e1 = v[1].clone().sub(v[0]).divideScalar(m);
    const e2 = v[2].clone().sub(v[0]).divideScalar(m);
    for (let p = 0; p < m; p++) for (let q = 0; p + q < m; q++) for (const w of p + q < m - 1 ? [1 / 3, 2 / 3] : [1 / 3]) {
      out.push({ c: v[0].clone().addScaledVector(e1, p + w).addScaledVector(e2, q + w), n: quer, a: a / (m * m), fenster });
    }
  }
  return out;
}
const leuchtet = (geo) => (geo ? [...flaechen(geo.gloss, true), ...flaechen(geo.light, false)] : []);

const W = makeWorld({ traffic: false, gegen: false });
const M = {};
installDebug(M, W.xxl, () => W.p);
const T = () => W.xxl.trip;
const netz = new Map();

// --- 5. Dämmerung (zuerst: Hier hat noch kein Baustein seine Lichtquellen) ------------------------------------------------
// Bausteine und Zeilen kommen verteilt auf viele Bilder.
{
  W.start();
  sunUniforms.uLampe.value = 0;
  nach('Marburg', 120);
  W.step(1, 14);
  sunUniforms.uLampe.value = 1e-4;
  const { licht: karte, towns, anschluesse, shear } = W.xxl;
  const bilder = Array.from({ length: 40 }, () => arbeit(() => karte.update(W.p.s, anschluesse.lichter(W.p.s, shear, towns.lichter(W.p.s, shear)))));
  const summe = (was) => bilder.reduce((s, b) => s + b[was], 0);
  const meist = (was) => Math.max(...bilder.map((b) => b[was]));
  ok(summe('zeilen') >= K.l && summe('bausteine') > 20, `Marburg, es wird dunkel: nur ${summe('zeilen')} Zeilen und ${summe('bausteine')} Bausteine gerechnet`);
  for (const [was, wort] of [['zeilen', 'Zeilen'], ['bausteine', 'Bausteinen']]) ok(meist(was) < 0.4 * summe(was), `Marburg, es wird dunkel: Ein Bild rechnet ${meist(was)} von ${summe(was)} ${wort}, das ruckelt`);
  ok(bilder.slice(-10).every((b) => !b.zeilen && !b.bausteine), 'Marburg, es wird dunkel: Nach 30 Bildern ist die Karte nicht fertig');
  wieFrisch('Marburg, es wird dunkel');
}

// --- 1. Bausteine -------------------------------------------------------------------------------------------------------
const stadt = createCityKit(WELT);
{
  let mit = 0;
  let laternenZahl = 0;
  const kits = Object.entries(stadt).filter(([, k]) => k && typeof k.list === 'function');
  for (const [, kit] of kits) for (const name of kit.list()) {
    const lampe = kit.info(name).kind === 'lamp';
    // (Riesenrad und Windmühlenflügel drehen sich: Ihr Licht wandert und fehlt der festen Karte mit Absicht, siehe lampen)
    if (name.includes(':spin')) continue;
    const geo = kit.geo(name);
    // (was nach oben schaut, beleuchtet nur den Himmel; was höher als bis sitzt, dessen Schein käme am Boden nicht an –
    // gezählt wird anderthalb Meter darunter und darüber, ein Fenster kann quer über der Grenze liegen)
    const unter = (t, mehr) => lampe || (t.n.y < 0.6 && t.c.y <= (t.n.y < -0.6 ? LICHT.decke : t.fenster ? LICHT.fenster : LICHT.leuchten).bis + mehr);
    const oben = leuchtet(geo).filter((t) => unter(t, 1.5));
    const hell = oben.filter((t) => unter(t, -1.5));
    const Q = quellenVon({ kitOf: () => kit, info: (n) => kit.info(n) }, name);
    if (lampe) {
      if (!hell.length) {
        ok(!Q.length, `${name}: dunkel, hat aber ${Q.length} Lichtquellen`);
        continue;
      }
      laternenZahl++;
      ok(Q.length === 1 && Q[0].art === 'laterne', `${name}: Die Laterne ist ${Q.length} Lichtquellen statt einer`);
    }
    const summe = (l) => l.reduce((s, q) => s + q.a, 0);
    if (summe(hell) < 0.3) continue;
    mit++;
    ok(summe(Q) > 0.75 * summe(hell) && summe(Q) < 1.02 * summe(oben), `${name}: ${z2(summe(hell))} bis ${z2(summe(oben))} m² leuchten, die Lichtquellen haben ${z2(summe(Q))} m²`);
    alle(`${name}: neben jeder leuchtenden Fläche sitzt eine Lichtquelle`, hell.filter((t) => t.a > 0.06), (t) => Q.some((q) => (
      Math.hypot(q.x - t.c.x, q.y - t.c.y, q.z - t.c.z) < 2.6 && (lampe || q.nx * t.n.x + q.ny * t.n.y + q.nz * t.n.z > 0.3)
    )), (t) => `bei ${[t.c.x, t.c.y, t.c.z].map(z2).join(' / ')} nicht`);
  }
  ok(laternenZahl === 4 && mit > 500, `Nur ${mit} leuchtende Bausteine, davon ${laternenZahl} Laternen: Der Prüfstand sieht sie nicht mehr`);
  console.log(`  ${mit} leuchtende Bausteine, davon ${laternenZahl} Laternen`);
}

// --- 2. Orte ------------------------------------------------------------------------------------------------------------
/** Bis vor Meter vor den Brunnenplatz des Orts name fahren (in den Ladepark name, oder ans Terminal auf dem Weg nach name). */
function nach(name, vor) {
  const park = PARKS.findIndex((p) => p.name === name);
  if (park >= 0) {
    T().setStop(park);
    for (let i = 0; i < 60 && !(T().section.kind === 'park' && T().section.park === park); i++) M.xxl.warpTo('park', -PARK.halt + vor, 3e6);
  } else if (name === 'Helgoland') {
    M.xxl.target(name);
    M.xxl.warpTo('term', vor, 3e6);
    W.scene.updateMatrixWorld(true);
    return ok(T().section.kind === 'term', `${name}: Der Wagen kommt nicht ans Fährterminal`);
  } else {
    M.xxl.target(name);
    for (let i = 0; i < 60 && !(T().section.kind === 'stadt' && G.places[T().section.place]?.name === name); i++) {
      if (i) W.xxl.advance(W.p, 300);
      M.xxl.warpTo('spot', vor, 3e6);
    }
  }
  W.scene.updateMatrixWorld(true);
  return ok(G.places[T().section.place]?.name === name || PARKS[T().section.park]?.name === name, `${name}: Der Wagen kommt dort nicht an`);
}
/** Alles, was in der Welt gerade steht und leuchtet: { p: Stelle in der geraden Welt, n: Blickrichtung, a, art, name }. */
const lampen = () => {
  const out = [];
  for (const it of W.xxl.towns.items.values()) {
    if (!it.group?.visible) continue;
    for (const e of [...it.plan.items, ...(it.plan.modell?.bauten ?? [])]) {
      if (e.external || e.tiefe) continue;
      const { kind, flutlicht } = W.xxl.towns.kit.info(e.name);
      if (e.name.includes(':spin')) ok(false, `${e.name} dreht sich und steht trotzdem in einem Ortsplan: Dann braucht die Karte sein Licht`);
      const lampe = kind === 'lamp' || flutlicht;
      const m = new THREE.Matrix4().makeRotationY(e.ry).setPosition(e.x, e.y, e.z).premultiply(it.group.matrixWorld);
      const hier = (netz.get(e.name) ?? netz.set(e.name, leuchtet(W.xxl.towns.kit.kitOf(e.name).geo?.(e.name))).get(e.name));
      const teile = lampe && hier.length ? [{ c: hier.reduce((s, t) => s.addScaledVector(t.c, 1 / hier.length), new THREE.Vector3()), n: hier[0].n, a: 1 }] : hier;
      for (const t of teile) {
        const p = t.c.clone().applyMatrix4(m);
        out.push({ p, n: t.n.clone().transformDirection(m), a: t.a, art: lampe ? 'laterne' : t.n.y < -0.6 ? 'decke' : t.fenster ? 'fenster' : 'leuchten', name: e.name, ry: e.ry });
      }
    }
  }
  return out;
};
const imBereich = (p, rand = 6) => p.x > K.x0 + rand && p.x < K.x0 + K.breit - rand && p.z < K.hinten - 40 && p.z > -0.7 * (K.lang - K.hinten);
const hell = (x, y, z, n) => licht([x, y, z], n)[0];
const wo = (p) => `bei x ${z2(p.x)}, ${z2(-p.z)} m voraus`;
/** Die Karte, wie sie beim Fahren entstanden ist, gegen eine frisch gerechnete mit denselben Quellen (3.). */
function wieFrisch(wann) {
  const { licht: karte } = W.xxl;
  const soll = W.xxl.anschluesse.lichter(W.p.s, W.xxl.shear, W.xxl.towns.lichter(W.p.s, W.xxl.shear));
  ok(soll.length === karte.orte.length && soll.every((o, i) => o.quellen === karte.orte[i].quellen && o.s0 === karte.orte[i].s0), `${wann}: Die Karte rechnet mit ${karte.orte.length} Orten statt ${soll.length}`);
  const bilder = [LICHT_TEX, GLANZ_TEX].map((x) => x.image.data);
  const sofort = bilder.map((d) => d.slice());
  // (weit voraus darf noch etwas fehlen: Das kommt in den nächsten Bildern)
  for (let i = 0; i < 9; i++) karte.update(W.p.s, soll);
  const war = bilder.map((d) => d.slice());
  const frisch = new Lichtkarte();
  const orte = karte.orte.map((o) => ({ s0: o.s0, quellen: o.quellen, a: o.c + o.b * W.p.s, b: o.b }));
  for (let i = 0; i < 9; i++) frisch.update(W.p.s, orte);
  const anders = (alt, zeilen) => bilder.reduce((s, d, i) => s + d.reduce((k, v, j) => k + (zeilen(Math.floor(j / (d.length / K.l))) && Math.abs(v - alt[i][j]) > 1), 0), 0);
  const nah = (z) => ((((z - W.p.s + K.hinten) % K.l) + K.l) % K.l) - K.hinten < JE_BILD.nah - 1;
  ok(anders(war, () => true) === 0, `${wann}: ${anders(war, () => true)} Werte der Karte sind beim Fahren anders entstanden als frisch gerechnet`);
  if (sunUniforms.uLampe.value > JE_BILD.sacht) ok(anders(sofort, nah) === 0, `${wann}: ${anders(sofort, nah)} Werte der Karte nah am Wagen stimmen noch nicht`);
}
/** f ausführen und zählen, was dabei die Lichtkarte rechnet: { zeilen, bausteine }, von denen sie die Lichtquellen sucht. */
function arbeit(f) {
  const { licht: karte, towns: { kit } } = W.xxl;
  const n = { zeilen: 0, bausteine: 0 };
  const { kitOf } = kit;
  karte.zeile = function zeile(S) { n.zeilen++; return Lichtkarte.prototype.zeile.call(this, S); };
  kit.kitOf = (name) => { n.bausteine++; return kitOf.call(kit, name); };
  f();
  delete karte.zeile;
  kit.kitOf = kitOf;
  return n;
}

W.start();
sunUniforms.uLampe.value = 1;
let brunnenZahl = 0;
let tueren = 0;
let huetten = 0;
for (const [name, vor, markt = ''] of [['Hanau', 120], ['Cochem', 140], ['Ladepark Aschaffenburg', 60], ['SkylineTV-LIVE-Stadt', 120], ['London', 150], ['Helgoland', -40], ['Fulda', 120, 'winter'], ['Nürnberg', 120, 'winter']]) {
  W.xxl.towns.marktzeit = markt;
  if (!nach(name, vor)) continue;
  wieFrisch(`${name}, nach dem Sprung`);
  const L = lampen().filter((l) => imBereich(l.p));
  const L1 = L.filter((l) => l.art === 'laterne');
  const S = L.filter((l) => l.art === 'fenster' && l.p.y < 2.6 && l.a > 0.5 && Math.abs(l.n.y) < 0.3);
  const D = L.filter((l) => l.art === 'decke' && l.p.y > 2.4 && l.p.y < 6.6 && l.a > 0.1);
  const park = name.startsWith('Ladepark') || name === 'Helgoland';
  ok(L1.length >= (park ? 4 : 12) && (park ? D.length > 50 : S.length > 50), `${name}: nur ${L1.length} Laternen, ${S.length} Schaufenster, ${D.length} leuchtende Decken im Bereich`);
  alle(`${name}: Unter der Laterne ist es hell`, L1, (l) => hell(l.p.x, 0.15, l.p.z) > 0.4, (l) => `${z2(hell(l.p.x, 0.15, l.p.z))} ${wo(l.p)}`);
  alle(`${name}: Hoch über der Laterne ist es dunkel`, L1, (l) => hell(l.p.x, l.p.y + 6, l.p.z) < 0.01, (l) => `${z2(hell(l.p.x, l.p.y + 6, l.p.z))} ${wo(l.p)}`);
  alle(`${name}: Unter einer leuchtenden Decke ist es hell`, D, (l) => hell(l.p.x, 0.15, l.p.z) > 0.15, (l) => `${z2(hell(l.p.x, 0.15, l.p.z))} ${wo(l.p)}`);
  // Schaufenster: anderthalb Meter davor heller als zwei Meter dahinter (dort scheinen nur andere Lampen hin)
  const vorn = (l) => hell(l.p.x + 1.5 * l.n.x, 0.15, l.p.z + 1.5 * l.n.z);
  const hinten = (l) => hell(l.p.x - 2 * l.n.x, 0.15, l.p.z - 2 * l.n.z);
  alle(`${name}: Vor dem Schaufenster ist es hell`, S, (l) => vorn(l) > 0.05, (l) => `${z2(vorn(l))} ${wo(l.p)}`);
  // die kleine Laterne neben der Haustür: ein Schein auf dem Boden davor
  const H = L.filter((l) => l.art === 'fenster' && l.a < 0.02 && l.p.y > 1.5 && l.p.y < 2.6);
  const davor = (l) => hell(l.p.x + 0.8 * Math.sin(l.ry), 0.15, l.p.z + 0.8 * Math.cos(l.ry));
  alle(`${name}: Vor der Laterne an der Haustür ist es hell`, H, (l) => davor(l) > 0.04, (l) => `${z2(davor(l))} ${wo(l.p)}`);
  tueren += H.length;
  if (name === 'Helgoland') {
    // die Flutlichtmasten stehen am Rand der Karte: acht Meter zur Straße hin
    const M25 = lampen().filter((l) => l.p.y > 15 && -l.p.z > -40 && -l.p.z < 200);
    ok(M25.length >= 3, `${name}: nur ${M25.length} Flutlichtmasten`);
    alle(`${name}: Unter dem Flutlicht ist das Vorfeld hell`, M25, (l) => hell(l.p.x - Math.sign(l.p.x) * 8, 0.1, l.p.z) > 0.25, (l) => `${z2(hell(l.p.x - Math.sign(l.p.x) * 8, 0.1, l.p.z))} ${wo(l.p)}`);
  }
  if (S.length) {
    const mittel = (f) => S.reduce((s, l) => s + f(l), 0) / S.length;
    ok(mittel(vorn) > 2.5 * mittel(hinten), `${name}: Vor den Schaufenstern ist es im Mittel ${z2(mittel(vorn))} hell, dahinter ${z2(mittel(hinten))}`);
  }
  // Brunnen: am Rand, auf dem Platz davor und an seiner Vorderseite, der am Ziel heller als jeder andere
  for (const it of W.xxl.towns.items.values()) for (const f of it.group?.visible ? (it.plan.fountains ?? []) : []) {
    const p = new THREE.Vector3(f.x, 0, f.z).applyMatrix4(it.group.matrixWorld);
    if (!imBereich(p)) continue;
    brunnenZahl++;
    const zumAuto = [Math.sign(-p.x), 0, 0];
    for (const [stelle, v, muss] of [
      ['am Rand', hell(p.x, 0.3, p.z + f.r), f.goal ? 0.85 : 0.2],
      ['auf dem Platz davor', hell(p.x, 0.15, p.z + f.r + 2), 0.08],
      ['an seiner Vorderseite', hell(p.x + zumAuto[0] * 0.3, f.h * 0.4, p.z, zumAuto), f.goal ? 0.4 : 0.08],
    ]) ok(v > muss, `${name}: Der Brunnen ist ${stelle} nur ${z2(v)} hell`);
    ok(hell(p.x, 2.2 * f.h + 1, p.z) < 0.02 || L1.some((l) => l.p.distanceTo(p) < 16), `${name}: Hoch über dem Brunnen ist es hell`);
  }
  // Weihnachtsmarkt: vor jeder Hütte und rund um den Baum liegt warmes Licht, und es fällt auch auf die Gäste davor
  for (const it of markt ? W.xxl.towns.items.values() : []) {
    const m = it.group?.visible && it.plan.markt;
    if (!m) continue;
    const welt = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(it.group.matrixWorld);
    const richtung = (x, z) => new THREE.Vector3(x, 0, z).transformDirection(it.group.matrixWorld).toArray();
    const H2 = m.huetten.map((h) => ({ ...h, vor: [Math.sin(h.ry), Math.cos(h.ry)], p: welt(h.x + 2.5 * Math.sin(h.ry), 0.15, h.z + 2.5 * Math.cos(h.ry)) })).filter((h) => imBereich(h.p));
    huetten += H2.length;
    alle(`${name}: Vor der Hütte ist es hell`, H2, (h) => hell(...h.p) > 0.25, (h) => `${z2(hell(...h.p))} ${wo(h.p)}`);
    alle(`${name}: Der Gast vor der Hütte hat Licht im Gesicht`, H2, (h) => hell(h.p.x, 1.4, h.p.z, richtung(-h.vor[0], -h.vor[1])) > 0.12, (h) => `${z2(hell(h.p.x, 1.4, h.p.z, richtung(-h.vor[0], -h.vor[1])))} ${wo(h.p)}`);
    const rund = [0, 1, 2, 3, 4, 5].map((i) => welt(m.baum.x + 2.5 * Math.cos(i), 0.15, m.baum.z + 2.5 * Math.sin(i))).filter((p) => imBereich(p));
    alle(`${name}: Um den Baum mit seinen Lichterketten ist es hell`, rund, (p) => hell(...p) > 0.15, (p) => `${z2(hell(...p))} ${wo(p)}`);
  }
  // Weit weg von allem, was leuchtet, ist es dunkel; und überstrahlt ist fast nichts
  let finster = 0;
  const licht2 = [];
  const quellen = lampen();
  for (let x = K.x0 + 2; x < K.x0 + K.breit; x += 4) for (let z = 60; z > -240; z -= 4) {
    const weit = quellen.every((l) => Math.hypot(l.p.x - x, l.p.z - z) > (l.art === 'laterne' ? (l.p.y > 15 ? 36 : 14) : l.art === 'decke' ? 15 : 10));
    if (!weit) continue;
    finster++;
    const v = hell(x, 0.15, z);
    if (v > 0.03) licht2.push(`${z2(v)} bei x ${x}, ${-z} m voraus`);
  }
  ok(finster > 100 && licht2.length <= 0.02 * finster + 3, `${name}: An ${licht2.length} von ${finster} Stellen weit weg von jeder Lampe ist es hell: ${licht2.slice(0, 3).join(' | ')}`);
  const satt = LICHT_TEX.image.data.reduce((s, v, i) => s + (i % 4 < 3 && v === 255), 0) / (K.b * K.l * 3);
  ok(satt < 0.01, `${name}: ${z2(100 * satt)} % der Karte sind überstrahlt`);
  if (name === 'Hanau') {
    // --- 7. Spiegelbild: von der Motorhaube zu jeder Laterne in der Nähe und daneben
    const P = [W.p.x, 0.9, -1.5];
    const strahl = (x, z) => new THREE.Vector3(x - P[0], 5.5 - P[1], z - P[2]).normalize().toArray();
    const nah = L1.filter((l) => Math.hypot(l.p.x - P[0], l.p.z - P[2]) < 14);
    ok(nah.length >= 2, `Hanau: nur ${nah.length} Laternen nah am Wagen`);
    alle('Hanau: Im Lack spiegelt sich die Laterne', nah, (l) => spiegelbild(P, strahl(l.p.x, l.p.z)) > 0.5, (l) => `${z2(spiegelbild(P, strahl(l.p.x, l.p.z)))} ${wo(l.p)}`);
    alle('Hanau: Neben der Laterne spiegelt sich nichts', nah, (l) => spiegelbild(P, strahl(l.p.x, l.p.z + 6)) < 0.05, (l) => `${z2(spiegelbild(P, strahl(l.p.x, l.p.z + 6)))} ${wo(l.p)}`);
    ok(spiegelbild(P, [0.99, 0.05, 0]) === 0 && spiegelbild([0, 9, 0], [0, 1, 0]) === 0, 'Ein flacher Strahl oder eine Wand weit oben spiegelt eine Laterne');
    // An einer scharfen Kante dreht sich der Strahl von einem Bildpunkt zum nächsten um viele Grad (grad: um so viel dreht sich
    // die Normale). Eine Leuchte steht dort in jedem Bildpunkt so hell, wie sie über ihn verteilt ist. Mit nur einer Stelle je
    // Bildpunkt (zur Gegenprobe) war die Kante eine Kette heller Punkte. Gemessen: mittlerer Fehler gegen das Mittel aus
    // 80 Stellen. Die Kante liegt quer zur Leuchte, und jeder Bildpunkt trifft sie ein wenig höher oder tiefer. Eine Leuchte
    // 18 Meter voraus ist im Lack so klein, dass schon anderthalb Grad genügen (an den Türen, an der Kante des Kofferdeckels)
    const hin = new THREE.Vector3(P[0] - W.p.x - 3, P[1] - 3.2, P[2] - 7).normalize(); // (Blick der Drohne)
    const minus = (a, b) => a.map((x, i) => x - b[i]);
    for (const [grad, voraus] of [[1.5, 18], [3, 18], [6], [12], [25], [45]]) {
      const fehler = [0, 0];
      for (const l of nah) {
        const p = voraus ? [P[0], P[1], l.p.z + voraus] : P;
        const hinauf = new THREE.Vector3(l.p.x - p[0], 5.5 - p[1], l.p.z - p[2]).normalize();
        const halb = hinauf.clone().sub(hin).normalize();
        const kante = new THREE.Vector3().crossVectors(voraus ? hinauf : halb, new THREE.Vector3(0, 1, 0)).normalize();
        const r = (w) => hin.clone().reflect(halb.clone().applyAxisAngle(kante, (w * Math.PI) / 180)).toArray();
        for (let i = 0; i < 28; i++) {
          const w = ((i + 0.5) / 28 - 0.5) * grad;
          const soll = Array.from({ length: 80 }, (_, k) => spiegelbild(p, r(w + ((k + 0.5) / 80 - 0.5) * grad))).reduce((s, v) => s + v, 0) / 80;
          [[0, 0, 0], minus(r(w + grad), r(w))].forEach((dreht, k) => { fehler[k] += (spiegelbild(p, r(w), dreht) - soll) ** 2 / (28 * nah.length); });
        }
      }
      const [einmal, jetzt] = fehler.map(Math.sqrt);
      ok(einmal > 0.1 && jetzt < 0.45 * einmal, `Hanau: Dreht sich die Normale je Bildpunkt um ${grad}°, ist das Spiegelbild einer ${voraus ? 'fernen' : 'nahen'} Laterne um ${z2(jetzt)} falsch (mit nur einer Stelle je Bildpunkt um ${z2(einmal)}): An den Kanten des Tesla stehen helle Punkte`);
    }
  }
}
W.xxl.towns.marktzeit = '';
ok(brunnenZahl >= 4 && tueren > 100 && huetten >= 8, `Nur ${brunnenZahl} Brunnen, ${tueren} Flächen von Haustürlaternen und ${huetten} Hütten im Bereich: Der Prüfstand sieht sie nicht mehr`);

// --- 3. Ring: durch einen Ort fahren, in ungleichen Schritten, und darüber hinaus ----------------------------------------
nach('Cochem', 160);
for (let k = 0; k < 4; k++) {
  for (let i = 0; i < 20; i++) {
    const n = arbeit(() => W.step(2.3 + ((i * 7) % 11) * 0.95, 14));
    ok(n.zeilen < K.l / 5, `Cochem, ${k * 20 + i}. Schritt: Ein Bild rechnet ${n.zeilen} von ${K.l} Zeilen der Karte`);
  }
  wieFrisch(`Cochem, ${(k + 1) * 20} Schritte`);
}
nach('Fulda', 160);
{
  const { licht: karte, anschluesse, towns, shear } = W.xxl;
  const orte = anschluesse.lichter(W.p.s, shear, towns.lichter(W.p.s, shear));
  // verrutscht der Ort in jedem Bild (enge Rampe), kommt jede seiner Zeilen trotzdem alle paar Bilder dran
  const zuletzt = new Map();
  karte.zeile = (S) => zuletzt.set(S, bild);
  let bild = 0;
  for (; bild < 20; bild++) karte.update(W.p.s, orte.map((o) => ({ ...o, a: o.a + 3 * bild })));
  delete karte.zeile;
  const liegen = [...zuletzt].filter(([S, b]) => b < 14 && orte.some((o) => S > o.s0 + o.quellen[0].u && S < o.s0 + o.quellen.at(-1).u)).length;
  ok(orte.length > 0 && zuletzt.size > K.l / 4 && liegen === 0, `Fulda: ${liegen} von ${zuletzt.size} Zeilen bleiben liegen, wenn der Ort in jedem Bild verrutscht`);
  // fällt ein Ort weg (anderes Ziel), bleibt sein Licht nicht liegen
  for (let i = 0; i < 9; i++) karte.update(W.p.s, orte);
  const an = LICHT_TEX.image.data.some((v) => v > 0);
  for (let i = 0; i < 9; i++) karte.update(W.p.s, []);
  ok(an && LICHT_TEX.image.data.every((v) => v === 0), 'Fulda: Fällt der Ort weg, bleibt sein Licht auf der Straße liegen');
}

// --- 4. Auffahrt mit Lichtmasten ----------------------------------------------------------------------------------------
// Auf einer Auffahrt liegt die Autobahn vor uns noch in einem anderen, schrägen Rahmen. Auf dem Weg von Erlensee nach
// Enschede stehen an einer davon Lichtmasten.
{
  const scheiben = new Map();
  /** Die Lampen aller Masten im Bereich: { p: Stelle in der geraden Welt, b: wie schräg ihr Rahmen liegt }. */
  const masten = () => {
    const out = [];
    for (const it of W.xxl.anschluesse.items.values()) {
      const rahmen = W.xxl.shear.get(it.frame);
      if (!rahmen || !it.plan.lamps.length) continue;
      if (!scheiben.has(it)) {
        const teile = [];
        it.group.traverse((o) => { if (o.geometry?.attributes.uv) for (const t of flaechen(o.geometry, true)) if (t.n.y < -0.9) teile.push([o, t.c]); });
        scheiben.set(it, teile);
      }
      for (const [o, c] of scheiben.get(it)) out.push({ p: c.clone().applyMatrix4(o.matrixWorld), b: Math.abs(rahmen.b) });
    }
    return out.filter((m) => imBereich(m.p, 3));
  };
  W.start();
  M.xxl.target('Enschede');
  let geprueft = 0;
  let schraeg = 0;
  for (let i = 0; i < 20 && schraeg < 20 && M.xxl.warpTo('merge', 260, 3e6); i++) {
    for (let k = 0; k < 36; k++) {
      W.step(8, 22);
      // (für die acht Meter braucht der Wagen gut zwanzig Bilder)
      for (let i = 0; i < 5; i++) W.xxl.licht.update(W.p.s, W.xxl.licht.jetzt);
      const da = masten();
      if (!da.length && k > 24) break;
      geprueft += da.length;
      schraeg += da.filter((m) => m.b > 0.03).length;
      // (ein Teil der Masten steht an Rampen: Der Boden liegt gut zehn Meter unter der Lampe)
      const unten = ({ p }) => hell(p.x, Math.max(0, p.y - 10), p.z);
      alle(`Auffahrt bei ${(T().s / 1000).toFixed(2)} km: Unter dem Lichtmast ist es hell`, da, (m) => unten(m) > 0.3, (m) => `${z2(unten(m))} ${wo(m.p)}, Lampe ${z2(m.p.y)} m hoch, Rahmen ${z2(m.b)}`);
      if (da.length && k % 9 === 0) wieFrisch(`Auffahrt bei ${(T().s / 1000).toFixed(2)} km`);
    }
  }
  ok(schraeg >= 20, `Auffahrt: nur ${geprueft} Lampen geprüft, davon ${schraeg} an einer schrägen Autobahn`);
  if (process.env.LAUT) console.log('  Auffahrt', geprueft, schraeg, T().s);
}

// --- 5. Tag -------------------------------------------------------------------------------------------------------------
{
  nach('Hanau', 200);
  sunUniforms.uLampe.value = 0;
  W.step(1, 14);
  const stand = [LICHT_TEX.version, GLANZ_TEX.version];
  const { towns } = W.xxl;
  let gefragt = 0;
  towns.lichter = function lichter(...a) { gefragt++; return Object.getPrototypeOf(towns).lichter.apply(this, a); };
  for (let i = 0; i < 20; i++) W.step(5, 14);
  ok(LICHT_TEX.version === stand[0] && GLANZ_TEX.version === stand[1], 'Am Tag geht die Lichtkarte zur Grafikkarte');
  ok(gefragt === 0, `Am Tag sucht die Welt ${gefragt} Mal nach Lampen`);
  sunUniforms.uLampe.value = 0.02;
  W.step(1, 14);
  ok(gefragt === 1 && LICHT_TEX.version > stand[0], 'Gehen die Lampen an, wird die Karte nicht gerechnet');
  wieFrisch('Hanau, die Lampen gehen an');
  delete towns.lichter;
  sunUniforms.uLampe.value = 1;
}

// --- 6. Autos -----------------------------------------------------------------------------------------------------------
{
  const V = new Verkehrslicht();
  LICHT_TEX.image.data.fill(0); // (nur das Licht der Autos)
  const auf = (x, d) => licht([x, 0.02, -d]);
  const bild = (...autos) => { V.leeren(); for (const a of autos) V.wagen(...a); V.fertig(); };
  const LEN = 4.6;
  bild([3.5, 40, 0, LEN, false]);
  for (const [was, ri, x, d] of [['vor uns', 1, 3.5, 40], ['der entgegenkommt', -1, -3.5, 60]]) {
    bild([x, d, ri > 0 ? 0 : Math.PI, LEN, false]);
    const vorn = auf(x, d + ri * (LEN / 2 + 8));
    const hinten = auf(x, d - ri * (LEN / 2 + 1));
    const neben = auf(x + 7, d);
    ok(vorn[0] > 0.3 && vorn[2] > 0.7 * vorn[0], `Wagen ${was}: vor ihm ${vorn.map(z2).join(' / ')}, kein weißes Licht`);
    ok(hinten[0] > 0.05 && hinten[1] < 0.15 * hinten[0], `Wagen ${was}: hinter ihm ${hinten.map(z2).join(' / ')}, kein rotes Licht`);
    ok(neben[0] < 0.01, `Wagen ${was}: Es leuchtet neben ihm (${z2(neben[0])})`);
    bild([x, d, ri > 0 ? 0 : Math.PI, LEN, true]);
    ok(auf(x, d - ri * (LEN / 2 + 1))[0] > 1.5 * hinten[0], `Wagen ${was}: Das Bremslicht ist nicht heller als das Rücklicht`);
  }
  // der eigene Wagen: nur hinten rot
  bild([1.75, 0, 0, LEN, true, 1, false]);
  const weiss = VERKEHR_TEX.image.data.reduce((s, v, i) => s + (i % 2 ? 0 : v), 0);
  ok(weiss === 0 && auf(1.75, -LEN / 2 - 1)[0] > 0.1, 'Der eigene Wagen wirft weißes Licht in die Karte oder kein rotes hinter sich');
  // fährt weiter: keine Spur; niemand mehr da: einmal leeren, dann nichts mehr zur Grafikkarte
  bild([3.5, 90, 0, LEN, false]);
  ok(auf(1.75, -LEN / 2 - 1)[0] === 0 && auf(3.5, 100)[0] > 0.3, 'Das Licht eines Wagens bleibt liegen, wenn er weiterfährt');
  const v0 = VERKEHR_TEX.version;
  bild();
  ok(VERKEHR_TEX.version === v0 + 1 && VERKEHR_TEX.image.data.every((v) => v === 0), 'Der letzte Wagen ist weg, sein Licht noch da');
  bild();
  ok(VERKEHR_TEX.version === v0 + 1, 'Ohne Autos geht trotzdem in jedem Bild etwas zur Grafikkarte');
  // dichter Verkehr: nichts läuft über
  bild(...Array.from({ length: 30 }, (_, i) => [3.5, 4 + i * 5, 0, LEN, true]));
  ok(Math.max(...auf(3.5, 60)) <= 1.7, `Im Stau ist die Straße ${z2(Math.max(...auf(3.5, 60)))} hell`);
}
console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

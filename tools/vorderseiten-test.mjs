// Jede Fläche der Welt zeigt ihre Vorderseite (Code-Audit 11, R62-L7 und L8, 22.12.2026). Das Spiel zeichnet Flächen nur
// von vorn: Widerspricht der Umlauf eines Dreiecks seiner Normalen, fehlt es von außen, und man sieht durch das Bauteil
// auf die Innenseite gegenüber oder in die Landschaft. So standen bis zum 22.12.2026 die Brücken aller 1507
// Anschlussstellen (Seiten, Kappen und Untersicht), und so hing jedes Ladekabel. Aufgefallen war es nirgends: Die
// übrigen Prüfstände messen Lage und Farbe, und im Bild fehlte nur, was man dort erwartet hätte.
// Geprüft ohne Grafik mit der ganzen Welt (tools/lib/xxlwelt.mjs) auf Fahrten, die jede Art von Bauwerk einmal hinstellen:
// Autobahn mit Verkehr, Anschlussstellen und Kreuzen, Flussbrücken, Orte von nah und fern, Landstraße, Ladepark, alle vier
// Überfahrten, Linksverkehr und die SkylineTV-LIVE-Stadt:
//  1. In jedem Netz kehren höchstens ein paar Splitter (ERLAUBT) ihren Normalen den Rücken. Laub zählt nicht: Seine
//     Normalen sind mit Absicht verbogen, damit es weich beleuchtet ist (alles, was sich im Wind wiegt, wind.js cwWind).
//  2. Keine Instanz ist gespiegelt gesetzt: Bei ganzen Netzen dreht three.js die Vorderseite dann mit, bei Instanzen nicht.
//   node tools/vorderseiten-test.mjs
import { makeWorld, THREE, G } from './lib/xxlwelt.mjs';

const { autoTarget } = await import('../src/world/xxl/world.js');

// m² je Netz. wasser: Fernfassungen der Brunnen, dort hat ein Strahl drei Seiten mit runden Normalen (bis 0,38 gemessen)
const ERLAUBT = { fest: 0.1, wasser: 0.6 };
// [Start, Ziel, erst ohne Bild bis in einen Abschnitt dieser Art, dann so viele Sprünge, Meter je Sprung]
const FAHRTEN = [
  ['Hannover', 'Kassel', null, 24, 600],
  ['Köln', 'Düsseldorf', null, 24, 500],
  ['St. Goar', 'Koblenz', null, 16, 500],
  ['SkylineTV-LIVE-Stadt', 'Hamburg', null, 6, 250],
  ['Tokio', 'Osaka', null, 10, 500],
  ['Hannover', 'Kassel', 'park', 4, 100],
  ['Rostock', 'Malmö', 'term', 8, 200],
  ['London', 'Brüssel', 'term', 8, 200],
  ['Sylt', 'Hamburg', 'term', 8, 200],
  ['Frankfurt am Main', 'New York City', 'term', 8, 200],
];

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};

const [A, B, C, N] = [0, 1, 2, 3].map(() => new THREE.Vector3());
/** Wie viel Fläche des Netzes o ihren Normalen den Rücken kehrt, in m²: { falsch, alle, wo }. */
function gewendet(o) {
  const g = o.geometry;
  const { position: P, normal: NO } = g.attributes;
  const I = g.index;
  const n = (I ?? P).count;
  const out = { falsch: 0, alle: 0, wo: '' };
  // (Gruppen zählen nur bei mehreren Materialien)
  const teile = Array.isArray(o.material) ? g.groups.map((q) => [q.start, q.count, o.material[q.materialIndex]]) : [[0, n, o.material]];
  for (const [von, zahl, stoff] of teile) {
    if (stoff?.side !== THREE.FrontSide) continue;
    for (let i = von; i + 2 < Math.min(von + zahl, n); i += 3) {
      const e = [i, i + 1, i + 2].map((k) => (I ? I.getX(k) : k));
      A.fromBufferAttribute(P, e[0]);
      B.fromBufferAttribute(P, e[1]).sub(A);
      C.fromBufferAttribute(P, e[2]).sub(A);
      N.crossVectors(B, C);
      const m2 = N.length() / 2;
      if (!(m2 > 1e-7)) continue;
      out.alle += m2;
      N.normalize();
      // (Mittel der drei Eckennormalen: −1 heißt genau verkehrt herum)
      const d = e.reduce((s, k) => s + B.fromBufferAttribute(NO, k).normalize().dot(N), 0) / 3;
      if (d > -0.1) continue;
      if (!out.falsch) out.wo = A.toArray().map((v) => v.toFixed(1)).join(' / ');
      out.falsch += m2;
    }
  }
  return out;
}
const M = new THREE.Matrix4();
/** So viele Instanzen des Netzes o sind gespiegelt gesetzt (rowTotal: Netze mit Reihen, rowcull.js). */
function gespiegelt(o) {
  let n = 0;
  for (let i = 0; i < Math.max(o.count, o.userData.rowTotal ?? 0); i++) {
    o.getMatrixAt(i, M);
    if (M.determinant() < 0) n++;
  }
  return n;
}
const vorne = (o) => [].concat(o.material).some((m) => m.side === THREE.FrontSide);
const pfad = (o) => {
  const n = [];
  for (let q = o; q; q = q.parent) n.unshift(q.name || q.type);
  return n.join('/');
};

// --- Gegenprobe: ein gewendetes und ein richtiges Netz, eine gespiegelte Instanz ---------------------------------------
{
  const stoff = new THREE.MeshBasicMaterial();
  const kiste = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), stoff);
  const vorher = gewendet(kiste);
  const I = kiste.geometry.index.array;
  for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
  const nachher = gewendet(kiste);
  ok(vorher.falsch === 0 && Math.abs(nachher.falsch - 6) < 1e-6 && nachher.alle === vorher.alle, `Gegenprobe: ein Würfel mit ${vorher.falsch} m², gewendet mit ${nachher.falsch} von 6 m² gemeldet`);
  const zwei = new THREE.InstancedMesh(kiste.geometry, stoff, 2);
  zwei.setMatrixAt(0, M.makeScale(1, 1, 1));
  zwei.setMatrixAt(1, M.makeScale(-1, 1, 1));
  ok(gespiegelt(zwei) === 1, `Gegenprobe: ${gespiegelt(zwei)} von einer gespiegelten Instanz gemeldet`);
}

// --- Die Fahrten ---------------------------------------------------------------------------------------------------------
const welt = makeWorld();
const { xxl } = welt;
const gesehen = new WeakSet();
const zahl = { netze: 0, dreiecke: 0 };
const arten = {};
function pruefe(wo) {
  welt.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || !g.attributes.normal || g.attributes.cwWind) return;
    if (o.isInstancedMesh && vorne(o)) {
      const n = gespiegelt(o);
      ok(n === 0, `${wo}, ${pfad(o)}: ${n} Instanzen gespiegelt gesetzt`);
    }
    if (gesehen.has(g)) return;
    gesehen.add(g);
    zahl.netze++;
    zahl.dreiecke += (g.index ?? g.attributes.position).count / 3;
    const { falsch, alle, wo: stelle } = gewendet(o);
    ok(falsch <= ERLAUBT[g.attributes.aFlow ? 'wasser' : 'fest'], `${wo}, ${pfad(o)}: ${falsch.toFixed(2)} von ${alle.toFixed(1)} m² kehren ihren Normalen den Rücken, zuerst bei ${stelle}`);
  });
}
const nr = (name) => G.places.findIndex((p) => p.name === name);
const t0 = Date.now();
for (const [start, ziel, bis, spruenge, meter] of FAHRTEN) {
  xxl.reset(G.places[nr(start)].node, nr(start));
  welt.p = { s: xxl.trip.s, x: xxl.trip.x, speed: 30, v: 30, len: 4.8, w: 1.9, kmh: 108 };
  welt.frame = null;
  xxl.update(welt.p.s, welt.p.x, 0, 30, welt.t);
  xxl.trip.setTarget(nr(ziel));
  for (let m = 0; bis && xxl.trip.section.kind !== bis && m < 6e5; m += 20) {
    welt.p.s += 20;
    welt.p.x = autoTarget(xxl.trip, null);
    xxl.trip.update(welt.p.s, welt.p.x);
  }
  ok(!bis || xxl.trip.section.kind === bis, `${start} → ${ziel}: kein Abschnitt „${bis}“ auf dem Weg`);
  for (let k = 0; k <= spruenge; k++) {
    if (k || bis) xxl.advance(welt.p, k ? meter : 1, 20);
    for (let i = 0; i < 3; i++) welt.step(2, 30);
    arten[xxl.trip.section.kind] = (arten[xxl.trip.section.kind] ?? 0) + 1;
    pruefe(`${start} → ${ziel} bei ${(welt.p.s / 1000).toFixed(1)} km`);
  }
}
ok(zahl.netze > 2000 && ['stadt', 'zub', 'ab', 'land', 'ramp', 'conn', 'park', 'term'].every((a) => arten[a]), `zu wenig gesehen: ${zahl.netze} Netze, Abschnitte ${JSON.stringify(arten)}`);

console.log(`Vorderseiten: ${zahl.netze} Netze mit ${Math.round(zahl.dreiecke / 1000)} Tausend Dreiecken auf ${FAHRTEN.length} Fahrten in ${((Date.now() - t0) / 1000).toFixed(1)} s, Halte je Abschnitt ${JSON.stringify(arten)}`);
console.log(`vorderseiten-test: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

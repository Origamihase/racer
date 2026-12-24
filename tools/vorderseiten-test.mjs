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
//     Und was von beiden Seiten im Netz steht, kann von keiner fehlen (die Halme auf dem Rasen am Brunnen, kit/blumen.js).
//  2. Keine Instanz ist gespiegelt gesetzt: Bei ganzen Netzen dreht three.js die Vorderseite dann mit, bei Instanzen nicht.
//  3. Jede Tafel hat einen Rücken (R62-L11): Ein Bild auf einem Rechteck ist nur von vorn zu sehen. Bis zum 22.12.2026
//     stand hinter den Namen der Flüsse, den Tempo- und Baustellenschildern, den Kilometertafeln und der BrunnenTV-Tafel
//     nur der Pfosten: im Spiegel, und bei den Flussnamen der Gegenrichtung auch vorn, sah man ein Schild ohne Tafel.
//  4. Nichts scheint durch den Rasen (R62-L13 und L14): Bankette und Böschungen sind mit Tiefenversatz gezeichnet
//     (xxl/ground.js LAYER), damit Asphalt und Markierungen sicher darauf liegen. Eine Fläche knapp darunter mit weniger
//     Versatz gewinnt deshalb in der Ferne. So zeigte sich der Sockel der Brückenpfeiler als grauer Splitter in der
//     Böschung, und an Ausfahrten wich das Bankett der Rampe ab gut 20 m Entfernung dem Acker darunter.
//   node tools/vorderseiten-test.mjs
import { makeWorld, THREE, G } from './lib/xxlwelt.mjs';

const { autoTarget } = await import('../src/world/xxl/world.js');
const { LAYER } = await import('../src/world/xxl/ground.js');

// So nah hinter dem Bild (m) muss etwas liegen: ein Blech, eine Hauswand, die Karosserie
const RUECKEN = 0.35;
// So viel Fläche (m²) darf unter einem Rasen durchscheinen, und so tief (m) reicht sein Versatz: Bei f Bildpunkten
// Brennweite liegt er in r Metern Entfernung je Stufe r / f Meter tiefer (1080 Zeilen, 60 m)
const RASEN = { tief: 0.06, flaeche: 0.3, voraus: 150 };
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
const M = new THREE.Matrix4();
/** Steht das Dreieck ab Ecke i des Netzes g daneben noch einmal, von der anderen Seite? */
function doppelt({ index: I, attributes: { position: P } }, i) {
  const ort = (k) => ((q) => [P.getX(q), P.getY(q), P.getZ(q)].join())(I ? I.getX(k) : k);
  const [a, b, c] = [ort(i), ort(i + 1), ort(i + 2)];
  return [i - 3, i + 3].some((j) => {
    if (j < 0 || j + 2 >= (I ?? P).count) return false;
    const q = [ort(j), ort(j + 1), ort(j + 2)];
    const k = q.indexOf(a);
    return k >= 0 && q[(k + 1) % 3] === c && q[(k + 2) % 3] === b;
  });
}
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
      if (d > -0.1 || doppelt(g, i)) continue;
      if (!out.falsch) out.wo = A.toArray().map((v) => v.toFixed(1)).join(' / ');
      out.falsch += m2;
    }
  }
  return out;
}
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

const [strahl, lokal, treffer, inv, lage] = [new THREE.Ray(), new THREE.Ray(), new THREE.Vector3(), new THREE.Matrix4(), new THREE.Matrix4()];
/** Trifft der Strahl (Welt) auf den ersten weit Metern das Netz o oder eine seiner Instanzen, egal von welcher Seite? */
function trifft(o, weit) {
  const g = o.geometry;
  const { position: P } = g.attributes;
  if (!g.boundingBox) g.computeBoundingBox();
  const n = (g.index ?? P).count;
  for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
    lage.copy(o.matrixWorld);
    if (o.isInstancedMesh) lage.multiply((o.getMatrixAt(k, M), M));
    if (Math.abs(lage.determinant()) < 1e-9) continue;
    lokal.copy(strahl).applyMatrix4(inv.copy(lage).invert());
    if (!lokal.intersectsBox(g.boundingBox)) continue;
    for (let i = 0; i + 2 < n; i += 3) {
      [A, B, C].forEach((v, e) => v.fromBufferAttribute(P, g.index ? g.index.getX(i + e) : i + e));
      if (lokal.intersectTriangle(A, B, C, false, treffer) && treffer.applyMatrix4(lage).distanceTo(strahl.origin) <= weit) return true;
    }
  }
  return false;
}
/**
 * Ist o eine aufrechte Tafel (ein Rechteck, nur von vorn gezeichnet)? Was noch keine Größe hat, zählt nicht: Ein Wagen
 * wächst aus dem Nichts (traffic.js appearScale), und an seinem Kennzeichen war im ersten Bild ringsum alles offen
 * (Rüttel-Probe, 22.12.2026, Verschiebung 17).
 */
const tafel = (o) => o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position?.count === 4 && o.geometry.attributes.normal && vorne(o) && Math.abs(o.matrixWorld.determinant()) > 1e-9 && Math.abs(N.fromBufferAttribute(o.geometry.attributes.normal, 0).transformDirection(o.matrixWorld).y) < 0.7;
const pfad = (o) => {
  const n = [];
  for (let q = o; q; q = q.parent) n.unshift(q.name || q.type);
  return n.join('/');
};
const netze = (wurzel, ohne) => {
  const n = [];
  wurzel.traverse((q) => q.isMesh && q !== ohne && q.geometry.attributes.position && n.push(q));
  return n;
};
/** An so vielen von vier Stellen der Tafel o liegt nichts dahinter (neben der Mitte, dort steht oft ein Pfosten). */
function offen(o) {
  const g = o.geometry;
  const P = g.attributes.position;
  // (im Ort liegen die Bauteile zu großen Netzen zusammengefasst, nur ihre Tafeln hängen einzeln in einer Gruppe)
  let ort = o.parent;
  while (ort && !ort.name.startsWith('Ort ')) ort = ort.parent;
  const nah = netze(o.parent, o);
  let weit = null;
  let n = 0;
  for (const u of [0.38, 0.62]) for (const v of [0.38, 0.5]) {
    // (PlaneGeometry: links oben, rechts oben, links unten, rechts unten; der Strahl beginnt 1 cm vor dem Bild)
    N.fromBufferAttribute(g.attributes.normal, 0).transformDirection(o.matrixWorld).negate();
    strahl.origin.set(0, 0, 0);
    [(1 - u) * v, u * v, (1 - u) * (1 - v), u * (1 - v)].forEach((w, k) => strahl.origin.addScaledVector(A.fromBufferAttribute(P, k), w));
    strahl.origin.applyMatrix4(o.matrixWorld).addScaledVector(N, -0.01);
    strahl.direction.copy(N);
    if (nah.some((q) => trifft(q, RUECKEN + 0.01))) continue;
    if (ort) weit ??= netze(ort, o);
    if (!weit?.some((q) => trifft(q, RUECKEN + 0.01))) n++;
  }
  return n;
}

const versatz = (o) => (o.material.polygonOffset ? o.material.polygonOffsetFactor : 0);
const FELD = 5; // Raster der Rasenflächen (m)
/**
 * Was unter den Rasenflächen von wurzel durchscheint, je Paar von Netzen: Map „unten unter oben“ → { flaeche (m²), wo }.
 * Es zählen Dreiecke, die nach oben schauen und ganz unter dem Rasen liegen, höchstens so tief wie sein Versatz reicht.
 * Rasen unter Rasen sieht man nicht: wiese sind die Stoffe, die ohne Versatz so aussehen (die Böschungen der Flüsse).
 */
function durchschein(wurzel, wiese = []) {
  const rasen = new Map();
  const drei = (o, tu) => {
    const { position: P } = o.geometry.attributes;
    const I = o.geometry.index;
    const { start, count } = o.geometry.drawRange;
    for (let i = start; i + 2 < Math.min(start + count, (I ?? P).count); i += 3) {
      const e = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld));
      if (Math.max(...e.map((q) => q.z)) < -RASEN.voraus || Math.min(...e.map((q) => q.z)) > 10) continue;
      const n = new THREE.Vector3().crossVectors(B.subVectors(e[1], e[0]), C.subVectors(e[2], e[0]));
      const flaeche = n.length() / 2;
      if (flaeche > 1e-3 && (n.divideScalar(2 * flaeche), n.y > 0.3)) tu(e, n, flaeche);
    }
  };
  const flach = (o) => o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.transparent && o.geometry.attributes.position && o.name !== 'XXL-Boden';
  const alle = [];
  wurzel.traverseVisible((o) => flach(o) && alle.push(o));
  for (const o of alle) {
    if (versatz(o) < 2) continue;
    drei(o, (e, n) => {
      const [x, z] = ['x', 'z'].map((a) => [Math.min(...e.map((q) => q[a])), Math.max(...e.map((q) => q[a]))].map((v) => Math.floor(v / FELD)));
      for (let a = x[0]; a <= x[1]; a++) for (let b = z[0]; b <= z[1]; b++) {
        const key = `${a},${b}`;
        if (!rasen.has(key)) rasen.set(key, []);
        rasen.get(key).push({ o, e, n });
      }
    });
  }
  const aus = new Map();
  const seite = (p, q, m) => (q.x - p.x) * (m.z - p.z) - (q.z - p.z) * (m.x - p.x);
  for (const o of alle) {
    if (versatz(o) >= 2 || wiese.includes(o.material)) continue;
    drei(o, (e, _, flaeche) => {
      const m = N.copy(e[0]).add(e[1]).add(e[2]).divideScalar(3);
      for (const r of rasen.get(`${Math.floor(m.x / FELD)},${Math.floor(m.z / FELD)}`) ?? []) {
        const tief = (versatz(r.o) - versatz(o)) * RASEN.tief;
        const s = [0, 1, 2].map((k) => Math.sign(seite(r.e[k], r.e[(k + 1) % 3], m)));
        if (s[0] !== s[1] || s[1] !== s[2]) continue;
        if (!e.every((q) => { const h = A.subVectors(r.e[0], q).dot(r.n); return h > 0.004 && h < tief; })) continue;
        const key = `${pfad(o)} unter ${pfad(r.o)}`;
        const q = aus.get(key) ?? { flaeche: 0, wo: m.toArray().map((v) => v.toFixed(1)).join(' / ') };
        q.flaeche += flaeche;
        aus.set(key, q);
        break;
      }
    });
  }
  return aus;
}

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
  // ein Schild nur mit Pfosten ist offen, mit einem Blech dahinter zu
  const schild = new THREE.Group();
  const bild = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), stoff);
  const pfosten = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3, 0.08), stoff);
  pfosten.position.z = -0.1;
  schild.add(bild, pfosten);
  schild.updateMatrixWorld(true);
  const ohne = offen(bild);
  schild.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI), stoff));
  schild.updateMatrixWorld(true);
  ok(tafel(bild) && !tafel(pfosten) && ohne === 4 && offen(bild) === 0, `Gegenprobe: ein Schild ohne Blech ist an ${ohne} von 4 Stellen offen, mit Blech an ${offen(bild)}`);
  schild.scale.setScalar(0);
  schild.updateMatrixWorld(true);
  ok(!tafel(bild), 'Gegenprobe: ein Schild ohne Größe zählt als Tafel');
}

{
  // eine graue Platte 3 cm unter dem Rasen scheint durch, 30 cm darunter oder mit demselben Versatz nicht
  const wiese = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(LAYER.verge));
  const platte = (y, stoff) => {
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(stoff));
    p.position.set(3, y, -4);
    g.add(wiese.clone(), p);
    g.updateMatrixWorld(true);
    return [...durchschein(g).values()].reduce((q, v) => q + v.flaeche, 0);
  };
  const [knapp, tief, gleich] = [platte(-0.03), platte(-0.3), platte(-0.03, LAYER.verge)];
  ok(Math.abs(knapp - 4) < 1e-6 && tief === 0 && gleich === 0, `Gegenprobe: unter dem Rasen scheinen ${knapp} m² durch (3 cm tief), ${tief} (30 cm), ${gleich} (gleicher Versatz)`);
}

// --- Die Fahrten ---------------------------------------------------------------------------------------------------------
const welt = makeWorld();
const { xxl } = welt;

// Kassel Richtung Würzburg, s = 3658 m, Blick über die Rampe. Fast von der Seite gesehen werden die Dreiecke
// schmal. Der Tiefenunterschied je Bildpunkt kann dann den Asphalt hinter die Wiese schieben. Zwei Messungen
// am selben Bildpunkt (1080 Zeilen): Entfernung und größte Änderung von 1/z je Bildpunkt auf dem Dreieck.
// Perspektivische Tiefe bei einer Nahgrenze von 25 cm und 24 Bit, größere Werte sind weiter weg.
{
  const tiefe = (m, z, gefaelle) => {
    const nah = 0.25;
    const f = nah * 3200 / (3200 - nah);
    const versatz = m.polygonOffset ? m.polygonOffsetFactor * f * gefaelle + m.polygonOffsetUnits / 2 ** 24 : 0;
    return f * (1 / nah - 1 / z) + versatz;
  };
  const rampe = (m) => tiefe(m, 92.794, 0.011627);
  const rasen = tiefe(xxl.ground.mat, 107.163, 0.000733);
  const unten = rampe(xxl.mats.asphaltUnder);
  ok(unten < rasen, 'Der Rampenasphalt bleibt vor dem weiter entfernten Rasen, auch bei streifendem Blick');
  ok(unten > rampe(welt.road.roadMat) && unten > rampe(xxl.mats.asphalt), 'Am Keil liegt der Rampenasphalt hinter dem der Hauptfahrbahn');
  ok(rampe({ polygonOffset: true, polygonOffsetFactor: 0.5, polygonOffsetUnits: 1 }) > rasen, 'Gegenprobe: Die Wiese scheint mit dem alten Versatz durch');
}
const gesehen = new WeakSet();
const zahl = { netze: 0, dreiecke: 0, tafeln: 0 };
const tafeln = new Set();
function pruefeTafeln(wurzel, wo) {
  wurzel.updateMatrixWorld(true);
  wurzel.traverse((o) => {
    if (!tafel(o)) return;
    // (dieselbe Tafel an derselben Stelle desselben Bauteils nur einmal)
    const key = [o.matrix.elements.map((v) => v.toFixed(2)), ...o.parent.children.map((q) => q.geometry?.uuid ?? '')].join();
    if (tafeln.has(key)) return;
    tafeln.add(key);
    zahl.tafeln++;
    const n = offen(o);
    o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    ok(n === 0, `${wo}, ${pfad(o)}: Tafel ${(max.x - min.x).toFixed(2)} × ${(max.y - min.y).toFixed(2)} m ist von hinten offen (an ${n} von 4 Stellen)`);
  });
}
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
// die Schilder einer Baustelle in allen Ländern (auf den Fahrten kommt keine)
for (const art of ['dreieck', 'dreieckGelb', 'gb', 'usText', 'raute', 'rauteGelb']) pruefeTafeln(welt.scenery.makeBauSchild(art), `Baustellenschild „${art}“`);
for (const art of ['eu', 'gelb', 'kmh', 'gb', 'jp', 'us', 'ca']) for (const limit of [80, 'ende']) pruefeTafeln(welt.scenery.makeSpeedSign(limit, art, true), `Tempo-Schild „${art}“ ${limit}`);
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
    pruefeTafeln(welt.scene, `${start} → ${ziel} bei ${(welt.p.s / 1000).toFixed(1)} km`);
    for (const [was, { flaeche, wo }] of durchschein(welt.scene, [xxl.bridges.bankMat, xxl.bridges.plugMat])) ok(flaeche <= RASEN.flaeche, `${start} → ${ziel} bei ${(welt.p.s / 1000).toFixed(1)} km: ${flaeche.toFixed(1)} m² scheinen durch den Rasen, ${was}, zuerst bei ${wo}`);
  }
}
ok(zahl.netze > 2000 && zahl.tafeln > 80 && ['stadt', 'zub', 'ab', 'land', 'ramp', 'conn', 'park', 'term'].every((a) => arten[a]), `zu wenig gesehen: ${zahl.netze} Netze, ${zahl.tafeln} Tafeln, Abschnitte ${JSON.stringify(arten)}`);

console.log(`Vorderseiten: ${zahl.netze} Netze mit ${Math.round(zahl.dreiecke / 1000)} Tausend Dreiecken und ${zahl.tafeln} Tafeln auf ${FAHRTEN.length} Fahrten in ${((Date.now() - t0) / 1000).toFixed(1)} s, Halte je Abschnitt ${JSON.stringify(arten)}`);
console.log(`vorderseiten-test: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

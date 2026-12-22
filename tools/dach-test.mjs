// Dächer über der Fahrbahn (world/dach.js; Besitzer, 20.12.2026, zu „Im Autodeck der Fähre, in der Frachthalle, im
// Tunnelportal und unter Autobahnbrücken regnet es weiter, auch auf der Scheibe“: „Das seh ich als Fehler in der
// Spielwelt und sollte behoben werden“). Darunter fällt kein Regen (fx/rain.js), und auf die Scheiben kommen keine neuen
// Tropfen (fx/windshield.js setCover). Geprüft ohne Grafikkarte, an der gebauten Welt:
//  1. Terminals (Fähre, Frachthalle, Verladedach, Eurotunnel, je Abfahrt und Ankunft, mit dem Abfertigungsdach) und
//     Ladepark, wie die Welt sie baut (buildTown): Über jedem Punkt der Fahrbahn und der Gehwege, den ein Kasten deckt,
//     liegt ein Dach, nicht höher als der Kasten sagt; über keinem Punkt außerhalb liegt ein Dach (ein Stück Geometrie,
//     das auch 0,8 m daneben noch über einem hängt – Laternen und Spursignale zählen so nicht). Lücken eines Kastens
//     oder ein Dach ohne Kasten fallen so auf, auch für neue Bauteile.
//  2. Überführungen der Szenerie (scenery.js makeBridge, OVERPASS) auf 30 km Autobahn ebenso; ohne sichtbare Szenerie
//     (Landstraße) zählt keine.
//  3. Brücken der Anschlussstellen (anschlussplan.js): der Wagen auf der Fahrbahn darunter gedeckt, 3 m davor und
//     dahinter nicht.
//  4. Daecher sammelt aus Fahrt, Anschlussstellen, Orten und Szenerie, die Abdeckung geht an den Rändern weich von 0
//     auf 1, und eine Fahrt ohne Dach (Landstraße, Autobahn ohne Brücke) bleibt überall bei 0.
//  5. Scheibe: unter dem Dach kommen im Schauer keine neuen Tropfen, die vorhandenen trocknen ab, die Wischer laufen
//     weiter nach dem Wetter; draußen regnet es wie vorher (Gegenprobe).
//  6. Trocken unter großen Dächern (Entscheidung des Eigentümers 20.12.2026: „Ja, unter großen Dächern trocken“): Unter
//     Abfertigungsdach, Autodeck, Frachthalle, Verladedach und Röhre jeder Überfahrt nehmen Asphalt und Markierung im
//     Regen ihre trockenen Werte, davor, dahinter und unter Brücken (Anschlussstellen) bleiben sie nass; der Shader
//     bekommt die Kästen und die Werte, die road.js wetAsphalt bei Nässe 0 gibt; unter dem Dach spritzt hinter einem
//     Auto keine Gischt, unter der Brücke schon.
//   node tools/dach-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { terminalDaecher, terminalArt } = await import('../src/world/kit/terminalplan.js');
const { J } = await import('../src/game/trip.js');
const { edges, deKind, deRoad } = await import('../src/map/graph.js');
const { Scenery, OVERPASS } = await import('../src/world/scenery.js');
const { Daecher, terminalBoxes, ladeBoxes, anschlussBox, coverBox, DACH_RAND } = await import('../src/world/dach.js');
const { Windshield } = await import('../src/fx/windshield.js');

let fails = 0;
let checks = 0;
const seen = new Map();
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  const key = msg.replace(/\d+(\.\d+)?/g, '#');
  const n = (seen.get(key) ?? 0) + 1;
  seen.set(key, n);
  if (n <= 3) console.error('FEHLER', msg);
}
const t0 = Date.now();

// --- Dreiecke von oben: Raster in (x, z), je Zelle die Dreiecke, die über Augenhöhe liegen ------------------------------
const AUGE = 1.6;
const ZELLE = 2;
function raster(root, skip = () => false) {
  root.updateMatrixWorld(true);
  const fern = new Set();
  root.traverse((o) => {
    if (o.isLOD) for (const lv of o.levels) if (lv.distance !== 0) lv.object.traverse((q) => fern.add(q));
  });
  const cells = new Map();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  root.traverse((o) => {
    if (!o.isMesh || fern.has(o) || skip(o)) return;
    const P = o.geometry.attributes.position;
    const idx = o.geometry.index ? o.geometry.index.array : null;
    const n = idx ? idx.length : P.count;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, idx ? idx[i + k] : i + k).applyMatrix4(o.matrixWorld);
      if (Math.max(v[0].y, v[1].y, v[2].y) < AUGE) continue;
      const t = v.map((p) => [p.x, p.y, p.z]);
      const x0 = Math.floor(Math.min(t[0][0], t[1][0], t[2][0]) / ZELLE);
      const x1 = Math.floor(Math.max(t[0][0], t[1][0], t[2][0]) / ZELLE);
      const z0 = Math.floor(Math.min(t[0][2], t[1][2], t[2][2]) / ZELLE);
      const z1 = Math.floor(Math.max(t[0][2], t[1][2], t[2][2]) / ZELLE);
      if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4000) continue;
      for (let a = x0; a <= x1; a++) {
        for (let b = z0; b <= z1; b++) {
          const key = a * 100000 + b;
          let c = cells.get(key);
          if (!c) cells.set(key, (c = []));
          c.push(t);
        }
      }
    }
  });
  return cells;
}
/** Höhe des niedrigsten Dreiecks über (x, z) zwischen AUGE und yMax, sonst Infinity. */
function ueber(cells, x, z, yMax) {
  const c = cells.get(Math.floor(x / ZELLE) * 100000 + Math.floor(z / ZELLE));
  if (!c) return Infinity;
  let best = Infinity;
  for (const [a, b, d] of c) {
    const det = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2]);
    if (Math.abs(det) < 1e-9) continue;
    const l1 = ((b[2] - d[2]) * (x - d[0]) + (d[0] - b[0]) * (z - d[2])) / det;
    const l2 = ((d[2] - a[2]) * (x - d[0]) + (a[0] - d[0]) * (z - d[2])) / det;
    const l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const y = l1 * a[1] + l2 * b[1] + l3 * d[1];
    if (y > AUGE && y <= yMax && y < best) best = y;
  }
  return best;
}
/** Liegt über (x, z) ein Dach (bis yMax), das auch 0,8 m daneben in jede Richtung noch darüber liegt? */
function dachUeber(cells, x, z, yMax) {
  for (const [dx, dz] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) if (ueber(cells, x + dx, z + dz, yMax) === Infinity) return false;
  return true;
}
/** Abstand zum nächsten Rand eines Kastens (innen positiv). */
const rand = (list, s, x) => list.reduce((m, b) => Math.max(m, Math.min(s - b.s0, b.s1 - s, x - b.x0, b.x1 - x)), -Infinity);

/**
 * Prüft die Kästen list (Meter ab s0 = 0 wie im Plan) gegen die Geometrie cells über den Punkten u in [u0, u1] und x in
 * xs; zählt gedeckte und freie Punkte. Am Rand (bis 1,2 m) nichts, dort zählt der weiche Übergang.
 */
function vergleiche(where, cells, list, u0, u1, xs, zahl) {
  for (let u = u0; u <= u1; u += 1) {
    for (const x of xs) {
      const r = rand(list, u, x);
      if (Math.abs(r) < 1.2) continue;
      if (r > 0) {
        const b = list.find((q) => Math.min(u - q.s0, q.s1 - u, x - q.x0, q.x1 - x) > 0);
        zahl.unter++;
        ok(dachUeber(cells, x, -u, b.y + 0.7), `${where}: bei u ${u}, x ${x} sagt der Kasten „Dach bis ${b.y} m“, darüber liegt keins so tief (niedrigstes ${ueber(cells, x, -u, 40).toFixed(2)} m)`);
      } else {
        zahl.frei++;
        ok(!dachUeber(cells, x, -u, 16), `${where}: bei u ${u}, x ${x} liegt ein Dach (${ueber(cells, x, -u, 16).toFixed(2)} m) ohne Kasten`);
      }
    }
  }
}

const city = createCityKit(W);
// Fahrbahn und Gehwege (x von der Außenkante des linken bis zu der des rechten Gehwegs)
const XS = [];
for (let x = STREET.curbL - STREET.pave + 0.4; x <= STREET.curbR + STREET.pave - 0.4; x += 1.5) XS.push(+x.toFixed(2));

// --- 1. Terminals und Ladepark ------------------------------------------------------------------------------------
const zahl1 = { unter: 0, frei: 0 };
const arten = {};
for (const [art, label] of [['faehre', 'Fähre'], ['flug', 'Luftfracht'], ['zug', 'Autozug'], ['tunnel', 'Eurotunnel']]) {
  for (const arrival of [false, true]) {
    const where = `${label} (${arrival ? 'Ankunft' : 'Abfahrt'})`;
    const len = arrival ? J.termOut : J.term;
    const plan = city.planTerminal({ art, label, to: 'Prüfstadt', arrival, len, seed: 7 });
    const list = terminalDaecher(art, arrival, len).map((d) => ({ s0: d.u0, s1: d.u1, x0: d.x0, x1: d.x1, y: d.y }));
    ok(list.length === (arrival ? 1 : 2), `${where}: ${list.length} Dächer statt ${arrival ? 1 : 2}`);
    const cells = raster(city.buildTown(plan));
    const vor = zahl1.unter;
    vergleiche(where, cells, list, 0, len, XS, zahl1);
    // auch seitlich bis an die Wände: so weit reicht der Kasten, so weit darf der Regen fehlen
    for (const b of list) vergleiche(`${where} (seitlich)`, cells, list, b.s0, b.s1, [b.x0 + 1.5, b.x1 - 1.5], zahl1);
    arten[where] = zahl1.unter - vor;
  }
}
// der Ladepark (Ladestopp: der Wagen steht rückwärts in der Heldenbucht unter dem Ladedach)
{
  const plan = city.planPark({ title: 'Ladepark Prüfung', len: 250, u: 110 });
  const list = ladeBoxes({ s0: 0 }, plan.charge);
  const cells = raster(city.buildTown(plan));
  const xs = [];
  for (let x = plan.charge.x - 2; x <= plan.charge.x + 8; x += 1) xs.push(x);
  const vor = zahl1.unter;
  // (nur auf dem Park und vor ihm: davor und dahinter stehen Bäume, unter deren Kronen es regnet)
  vergleiche('Ladepark', cells, list, 97, 123, xs, zahl1);
  arten.Ladepark = zahl1.unter - vor;
}
for (const [k, n] of Object.entries(arten)) ok(n > 8, `${k}: nur ${n} gedeckte Punkte geprüft`);

// --- 2. Überführungen der Szenerie -------------------------------------------------------------------------------
const zahl2 = { unter: 0, frei: 0, bruecken: 0 };
{
  const sc = new Scenery(new THREE.Scene());
  sc.gantryTexts = () => null;
  const gesehen = new Set();
  const out = [];
  for (let s = 0; s < 30000; s += 400) {
    sc.update(s, 0);
    sc.track.position.z = 0;
    for (const slot of sc.slots) {
      if (slot.overpass === null || gesehen.has(slot.overpass)) continue;
      gesehen.add(slot.overpass);
      const sb = slot.overpass;
      const br = slot.items.find((o) => o.userData.type === 'bridge');
      ok(br && Math.abs(-br.position.z - sb) < 1e-6, `Überführung bei ${sb}: kein Bauteil dort`);
      if (!br) continue;
      zahl2.bruecken++;
      sc.track.updateMatrixWorld(true);
      const cells = raster(br);
      const list = [{ s0: sb - OVERPASS.half, s1: sb + OVERPASS.half, x0: OVERPASS.x0, x1: OVERPASS.x1, y: OVERPASS.y }];
      const xs = [];
      for (let x = -30; x <= 20; x += 2.5) xs.push(x);
      vergleiche(`Überführung bei ${sb}`, cells, list, sb - 20, sb + 20, xs, zahl2);
    }
    // overpasses meldet genau die gebauten
    sc.overpasses(s - 1000, s + 1000, out);
    const soll = sc.slots.filter((q) => q.overpass !== null && q.overpass > s - 1000 && q.overpass < s + 1000).length;
    ok(out.length === soll, `bei ${s}: overpasses meldet ${out.length} statt ${soll}`);
  }
  ok(zahl2.bruecken >= 3, `auf 30 km nur ${zahl2.bruecken} Überführungen gebaut`);
  sc.update([...gesehen][0] - 300, 0);
  // ohne sichtbare Szenerie (Landstraße: die gezeichnete Autobahn ist weg, die Abschnitte bleiben gebaut) keine
  const any = sc.slots.find((q) => q.overpass !== null);
  sc.track.visible = false;
  ok(any && sc.overpasses(-1e9, 1e9, []).length === 0, 'unsichtbare Szenerie meldet noch Überführungen');
  sc.track.visible = true;
  if (!any) throw new Error('dach-test: keine Überführung gebaut');
  const D = new Daecher();
  D.collect({ scenery: sc, lo: any.overpass - 50, hi: any.overpass + 50 });
  ok(D.cover(any.overpass, 6) === 1 && D.cover(any.overpass + OVERPASS.half + 2, 6) === 0, 'Daecher: unter der Überführung nicht gedeckt bzw. daneben gedeckt');
  sc.track.visible = false;
  D.collect({ scenery: sc, lo: any.overpass - 50, hi: any.overpass + 50 });
  ok(D.cover(any.overpass, 6) === 0, 'Daecher: Überführung zählt ohne sichtbare Szenerie');
}

// --- 3. Brücken der Anschlussstellen (aus dem Plan; anschluss-test prüft den Plan selbst) ------------------------
const zahl3 = { anlagen: 0 };
const anschlussPlaene = [];
{
  const { anschlussOf } = await import('../src/world/xxl/anschlussplan.js');
  const { Trip } = await import('../src/game/trip.js');
  const { places } = await import('../src/map/graph.js');
  const trip = new Trip({ start: places.findIndex((p) => p.name === 'Erlensee'), place: null });
  for (let s = 0; s < 120000 && zahl3.anlagen < 6; s += 200) {
    trip.update(s, 9);
    for (const c of trip.cur.sections) {
      for (const t of ['merge', 'exit']) {
        const a = c.kind === 'ab' ? anschlussOf(c, t) : null;
        if (!a || a.seen) continue;
        a.seen = true;
        zahl3.anlagen++;
        anschlussPlaene.push(a);
        const D = new Daecher();
        D.collect({ anschluesse: [a], lo: a.sc - 100, hi: a.sc + 100 });
        const b = anschlussBox(a);
        ok(Math.abs(b.s1 - b.s0 - a.bridge.width) < 1e-9 && b.x0 < 0 && b.x1 > 12, `Anschluss ${a.key}: Kasten ${JSON.stringify(b)}`);
        for (const x of [7, 9, 11]) {
          ok(D.cover(a.sc, x) === 1, `Anschluss ${a.key}: auf der Fahrbahn (x ${x}) unter der Brücke nicht gedeckt`);
          ok(D.cover(a.sc - a.bridge.width / 2 - 3, x) === 0 && D.cover(a.sc + a.bridge.width / 2 + 3, x) === 0, `Anschluss ${a.key}: 3 m vor bzw. hinter der Brücke gedeckt`);
        }
      }
    }
  }
  ok(zahl3.anlagen >= 2, `nur ${zahl3.anlagen} Anschlussstellen gefunden`);
}

// --- 4. Sammeln aus der Fahrt, weicher Rand, Kontrolle ohne Dach ---------------------------------------------------
{
  let ueber = 0;
  for (let de = 0; de < edges.length * 2; de++) {
    const kind = deKind(de);
    if (kind !== 'faehre' && kind !== 'zug' && kind !== 'flug') continue;
    ueber++;
    const art = terminalArt(kind, deRoad(de).label);
    const ab = { kind: 'term', de, transit: kind, arrival: false, s0: 1000, s1: 1000 + J.term };
    const an = { kind: 'term', de, transit: kind, arrival: true, s0: ab.s1, s1: ab.s1 + J.termOut };
    const D = new Daecher();
    const secs = [{ kind: 'land', s0: 0, s1: 1000 }, ab, an, { kind: 'land', s0: an.s1, s1: an.s1 + 1000 }];
    const where = `${deRoad(de).label} ${de}`;
    // am Übergang (Fahrzeug beider Hälften), in der Abfertigung, auf dem Vorfeld, auf der Landstraße davor
    D.collect({ sections: secs, lo: ab.s1 - 40, hi: ab.s1 + 40 });
    ok(D.cover(ab.s1 - 5, 9) === 1 && D.cover(ab.s1 + 5, 9) === 1, `${where} (${art}): am Übergang nicht gedeckt`);
    D.collect({ sections: secs, lo: ab.s0, hi: ab.s0 + 80 });
    ok(D.cover(ab.s0 + 52, 9) === 1, `${where}: unter dem Abfertigungsdach nicht gedeckt`);
    ok(D.cover(ab.s0 + 30, 9) === 0 && D.cover(ab.s0 + 70, 9) === 0, `${where}: vor bzw. hinter dem Abfertigungsdach gedeckt`);
    D.collect({ sections: secs, lo: 900, hi: 1000 });
    ok(D.n === 0 && D.cover(950, 9) === 0, `${where}: auf der Landstraße davor gedeckt`);
    D.collect({ sections: secs, lo: an.s0 + 100, hi: an.s1 + 200 });
    ok(D.cover(an.s0 + 110, 9) === 0 && D.cover(an.s1 + 50, 9) === 0, `${where}: hinter der Ankunft gedeckt`);
    ok(terminalBoxes(ab) === terminalBoxes(ab), `${where}: Kästen nicht gemerkt (neue Felder je Bild)`);
  }
  ok(ueber >= 60, `nur ${ueber} Richtungen von Überfahrten`);
  // weicher Rand: über DACH_RAND stetig und monoton von 0 auf 1
  const b = { s0: 100, s1: 200, x0: 0, x1: 20, y: 6 };
  let prev = -1;
  let sprung = 0;
  for (let s = 98; s <= 102; s += 0.05) {
    const c = coverBox(b, s, 10);
    sprung = Math.max(sprung, c - Math.max(prev, 0));
    ok(c >= prev - 1e-9, `Rand: nicht monoton bei ${s.toFixed(2)}`);
    prev = c;
  }
  ok(coverBox(b, 100 - DACH_RAND / 2, 10) === 0 && coverBox(b, 100 + DACH_RAND / 2, 10) === 1 && sprung < 0.1, `Rand: kein weicher Übergang (größter Schritt ${sprung})`);
  // Ladepark über die Orte (nur auf dem eigenen Weg)
  const plan = city.planPark({ title: 'Ladepark Prüfung', len: 250, u: 110 });
  const weg = {};
  const towns = new Map([['p', { sec: { s0: 5000 }, plan, path: weg }]]);
  const D = new Daecher();
  D.collect({ towns, path: weg, lo: 5000, hi: 5250 });
  const xb = plan.charge.x + 3.3;
  ok(D.cover(5000 + 110 - 1.3, xb) === 1, 'Ladepark: Heldenbucht nicht gedeckt');
  ok(D.cover(5000 + 110 - 1.3, 9) === 0 && D.cover(5000 + 125, xb) === 0, 'Ladepark: Fahrbahn bzw. hinter dem Park gedeckt');
  D.collect({ towns, path: {}, lo: 5000, hi: 5250 });
  ok(D.cover(5000 + 110 - 1.3, xb) === 0, 'Ladepark auf einem anderen Weg zählt');
}

// --- 5. Scheibe ------------------------------------------------------------------------------------------------
{
  const cam = new THREE.PerspectiveCamera();
  const car = new THREE.Matrix4();
  const lauf = (cover, sek, ws = new Windshield()) => {
    ws.setRain(1);
    ws.setCover(cover);
    for (let i = 0; i < sek * 30; i++) ws.update(1 / 30, { speed: 20, camera: cam, carMatrix: car });
    return ws;
  };
  const draussen = lauf(0, 8);
  ok(draussen.drops.length > 50, `Gegenprobe: im Schauer ohne Dach nur ${draussen.drops.length} Tropfen`);
  const n0 = draussen.drops.length;
  const ws = draussen;
  ws.setCover(1);
  // neue Regentropfen (spawnDrop); was ein laufender Tropfen hinter sich lässt, ist kein neuer Regen
  let neu = 0;
  const spawn = ws.spawnDrop.bind(ws);
  ws.spawnDrop = () => (neu++, spawn());
  for (let i = 0; i < 30 * 8; i++) ws.update(1 / 30, { speed: 20, camera: cam, carMatrix: car });
  ok(neu === 0, `unter dem Dach ${neu} neue Tropfen`);
  ok(ws.drops.length < n0 * 0.2, `unter dem Dach nach 8 s noch ${ws.drops.length} von ${n0} Tropfen (trocknen nicht ab)`);
  ok(ws.wet < 0.05, `unter dem Dach nach 8 s Film noch ${ws.wet.toFixed(2)}`);
  ok(ws.sensed && ws.mode !== 'park', `unter dem Dach steht der Wischer (Sensor ${ws.sensed}, ${ws.mode}) – er geht nach dem Wetter`);
  // wieder draußen: es regnet wieder auf die Scheibe
  lauf(0, 4, ws);
  ok(neu > 30 && ws.drops.length > 30, `nach dem Dach nur ${neu} neue, ${ws.drops.length} Tropfen`);
}

// --- 6. Trocken unter großen Dächern -------------------------------------------------------------------------------
const zahl6 = { richtungen: 0 };
{
  const { RoadMaterials, trockenAnteil } = await import('../src/world/xxl/roadkit.js');
  const { ASPHALT, wetAsphalt } = await import('../src/world/road.js');
  const { Rain } = await import('../src/fx/rain.js');
  const { TROCKEN_MAX, TROCKEN_SICHT } = await import('../src/world/dach.js');
  // (Leinwand als Attrappe wie in stil-test: die Texturen werden gebaut, aber nicht gemalt)
  const bild = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  const leinwand = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => bild(w, h) : k === 'createImageData' ? (w, h) => bild(w, h) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  const ce = document.createElement;
  document.createElement = (tag) => (tag === 'canvas' ? { width: 0, height: 0, getContext: () => leinwand, style: {} } : ce.call(document, tag));
  const mats = new RoadMaterials();
  document.createElement = ce;
  mats.setWet(1);
  const nassAsphalt = mats.asphalt.roughness;
  // die trockenen Werte: wie road.js wetAsphalt bei Nässe 0 (Rauheit, Farbe relativ zu nass)
  const tr = { roughness: 0, envMapIntensity: 0, color: new THREE.Color() };
  wetAsphalt(tr, 0);
  const u = mats.asphalt.userData.trocken.value;
  ok(Math.abs(u.x - tr.roughness) < 1e-6 && Math.abs(u.y * mats.asphalt.color.r - tr.color.r) < 1e-6, `trockene Werte des Asphalts ${u.toArray()} statt Rauheit ${tr.roughness}, Farbe ${tr.color.r}`);
  ok(nassAsphalt < ASPHALT.roughness - 0.3, `nasser Asphalt nicht glatter (${nassAsphalt})`);
  // der Shader: Kästen und trockene Werte kommen an, Rauheit und Farbe werden gemischt (three.js-Bausteine da)
  for (const [name, m] of [['Asphalt', mats.asphalt], ['Asphalt darunter', mats.asphaltUnder], ['Markierung', mats.mark], ['Markierung 2', mats.mark2]]) {
    const lib = THREE.ShaderLib.standard;
    const sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
    m.onBeforeCompile(sh, null);
    ok(sh.uniforms.uTrocken === mats.trockenU.uTrocken && sh.uniforms.uDry && sh.uniforms.uDry.value === m.userData.trocken.value, `${name}: Uniforms uTrocken/uDry fehlen im Shader`);
    ok(/vTrocken = vec2\(-trockenW\.z, trockenW\.x\)/.test(sh.vertexShader), `${name}: Vertex-Shader ohne Lage vTrocken`);
    ok(sh.fragmentShader.includes('roughnessFactor = mix(roughnessFactor, uDry.x, trockenK)') && sh.fragmentShader.includes('diffuseColor.rgb *= mix(1.0, uDry.y, trockenK)'), `${name}: Fragment-Shader mischt Rauheit bzw. Farbe nicht`);
    // Himmelslicht und Spiegelung unter dem Dach wie auf derselben Fahrbahn bei trockenem Wetter. three.js nimmt das
    // envMapIntensity des Materials nur, wenn es ein eigenes envMap hat, sonst das der Szene, nass wie trocken; der
    // Shader darf dann nichts dazurechnen (R60-L13: mal 0,2, unter jedem Dach lag im Regen ein fast schwarzer Streifen)
    const wirkt = (x) => (m.envMap ? x.envMapIntensity : 1);
    const dazu = /envMapIntensity\s*\*\s*\w/.test(sh.fragmentShader) ? m.userData.trocken.value.z : 1;
    ok(Math.abs(wirkt(m) * dazu - wirkt(tr)) < 1e-6, `${name}: unter dem Dach ${(wirkt(m) * dazu).toFixed(2)} vom Himmelslicht, trocken ${wirkt(tr).toFixed(2)}`);
    ok(m.customProgramCacheKey() !== 'curved-world' && /trocken/.test(m.customProgramCacheKey()), `${name}: Programm teilt sich den Schlüssel mit ungepatchten Materialien (${m.customProgramCacheKey()})`);
  }
  const rain = new Rain(new THREE.Scene(), 50);
  const gischt = (D, s, sAuto, x) => {
    rain.sprayData.length = 0;
    rain.update(1 / 30, 0, { speed: 25, s, camX: 0, intensity: 1, roofs: D });
    const auto = {};
    for (let i = 0; i < 30; i++) rain.emit(x, s - sAuto, 1.9, 25, 1, 1 / 30, auto);
    return rain.sprayData.length;
  };
  for (let de = 0; de < edges.length * 2; de++) {
    const kind = deKind(de);
    if (kind !== 'faehre' && kind !== 'zug' && kind !== 'flug') continue;
    zahl6.richtungen++;
    const art = terminalArt(kind, deRoad(de).label);
    const ab = { kind: 'term', de, transit: kind, arrival: false, s0: 1000, s1: 1000 + J.term };
    const an = { kind: 'term', de, transit: kind, arrival: true, s0: ab.s1, s1: ab.s1 + J.termOut };
    const secs = [{ kind: 'land', s0: 0, s1: 1000 }, ab, an, { kind: 'land', s0: an.s1, s1: an.s1 + 1000 }];
    const where = `${deRoad(de).label} ${de} (${art})`;
    const D = new Daecher();
    // der Wagen vor dem Terminal: alle Dächer beider Hälften liegen in der Sicht und kommen in den Shader
    const s = 950;
    D.trocken(secs, s - TROCKEN_SICHT.hinter, s + TROCKEN_SICHT.voraus);
    const alle = [...terminalBoxes(ab), ...terminalBoxes(an)];
    ok(D.nDry === alle.length && D.nDry <= TROCKEN_MAX, `${where}: ${D.nDry} trockene Dächer statt ${alle.length}`);
    mats.setTrocken(D, s);
    const B = mats.trockenU.uTrocken.value;
    const anteil = (sw, x) => trockenAnteil(B, sw - s, x);
    for (const x of [5, 9, 12]) {
      ok(anteil(ab.s0 + 52, x) === 1, `${where}: unter dem Abfertigungsdach (x ${x}) nass`);
      ok(anteil(ab.s1 - 10, x) === 1 && anteil(an.s0 + 10, x) === 1, `${where}: im Fahrzeug bzw. in der Halle am Übergang (x ${x}) nass`);
      ok(anteil(ab.s0 + 30, x) === 0 && anteil(ab.s0 + 70, x) === 0, `${where}: vor bzw. hinter dem Abfertigungsdach (x ${x}) trocken`);
      ok(anteil(950, x) === 0 && anteil(an.s1 + 50, x) === 0, `${where}: auf der Landstraße vor bzw. hinter dem Terminal (x ${x}) trocken`);
    }
    // dieselben Stellen wie trockenCover (der Gischt)
    ok(D.trockenCover(ab.s1 - 10, 9) === 1 && D.trockenCover(ab.s0 + 30, 9) === 0, `${where}: trockenCover passt nicht zum Shader`);
    // Gischt: im Fahrzeug keine, auf der Landstraße davor schon
    if (zahl6.richtungen <= 8) {
      ok(gischt(D, ab.s1 - 20, ab.s1 - 10, 9) === 0, `${where}: Gischt hinter einem Auto im Fahrzeug`);
      ok(gischt(D, 940, 950, 9) > 0, `${where}: Gegenprobe – keine Gischt hinter einem Auto auf der Landstraße`);
    }
  }
  ok(zahl6.richtungen >= 60, `nur ${zahl6.richtungen} Richtungen von Überfahrten`);
  // unter Brücken bleibt die Fahrbahn nass, mit Gischt (sie regnen nicht, trocken sind sie nicht)
  for (const a of anschlussPlaene) {
    const D = new Daecher();
    D.collect({ anschluesse: [a], lo: a.sc - 100, hi: a.sc + 100 });
    D.trocken([], a.sc - TROCKEN_SICHT.hinter, a.sc + TROCKEN_SICHT.voraus);
    mats.setTrocken(D, a.sc - 20);
    ok(D.cover(a.sc, 9) === 1 && D.nDry === 0 && trockenAnteil(mats.trockenU.uTrocken.value, 20, 9) === 0, `Anschluss ${a.key}: unter der Brücke trocken`);
    ok(gischt(D, a.sc - 20, a.sc, 9) > 0, `Anschluss ${a.key}: unter der Brücke keine Gischt`);
  }
  // ohne Dächer: überall nass
  mats.setTrocken(null, 0);
  ok(trockenAnteil(mats.trockenU.uTrocken.value, 0, 9) === 0, 'ohne Dächer trocken');
}

console.log(`dach-test: Terminals und Ladepark ${zahl1.unter} gedeckte und ${zahl1.frei} freie Punkte, ${zahl2.bruecken} Überführungen (${zahl2.unter}/${zahl2.frei}), ${zahl3.anlagen} Anschlussstellen, trocken unter Dächern ${zahl6.richtungen} Richtungen, in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (fails) {
  console.error(`dach-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`dach-test: alle ${checks} Prüfungen bestanden`);

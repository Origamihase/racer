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
//  7. Im Lack des Tesla (Besitzer, 22.12.2026: „Der Tesla von Mini Adam sieht noch nicht optimal aus“; auch unter dem
//     Ladedach und unter Brücken spiegelte er nur Himmel, und die Haube glänzte dort golden in der Sonne): Das nächste
//     Dach hängt im Lack so hoch wie gebaut, und der Shader trifft es genau dort, wo ein Strahl den Kasten trifft, in
//     Schiff, Halle und Röhre auch die Wände. Jede Leuchte unter einem Dach steht im Lack, wo sie in der Welt hängt, und keine
//     sonst. An einer scharfen Kante, an der sich die Normale je Bildpunkt um viele Grad dreht, bleibt ihr Spiegelbild nah am
//     Mittel über den Bildpunkt (sonst: eine Kette heller Punkte an der Haube), auf ebenem Lack ist es genau. Beim Fahren
//     springt nichts um, und auf keinen Teil des Wagens scheint unter dem Dach die Sonne.
//   node tools/dach-test.mjs
import { readFileSync } from 'node:fs';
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
const { Daecher, terminalBoxes, ladeBoxes, anschlussBox, overpassBox, coverBox, DACH_RAND, DACH_BILD } = await import('../src/world/dach.js');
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
    const C = o.geometry.attributes.color;
    const idx = o.geometry.index ? o.geometry.index.array : null;
    const n = idx ? idx.length : P.count;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, idx ? idx[i + k] : i + k).applyMatrix4(o.matrixWorld);
      if (Math.max(v[0].y, v[1].y, v[2].y) < AUGE) continue;
      const t = v.map((p) => [p.x, p.y, p.z]);
      // (warmweiß und ganz hell: eine Leuchte, kein Spursignal und nicht die helle Unterseite eines Dachs)
      const [r, g, b] = C ? [C.getX(idx ? idx[i] : i), C.getY(idx ? idx[i] : i), C.getZ(idx ? idx[i] : i)] : [0, 0, 0];
      t.leuchte = r > 0.99 && g > 0.85 * r && b < 0.75 * r;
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
// gebaute Dächer für 7.: { where, cells, b: Kasten wie im Spiel (Meter ab dem Bezug der Geometrie), x: dort fährt der Wagen }
const gebaut = [];
// dasselbe für Abfahrt und Ankunft zusammen, wie sie auf der Fahrt aneinanderstoßen (b: beide Kästen, mitte: der Übergang)
const paare = [];
// Fahrbahn und Gehwege (x von der Außenkante des linken bis zu der des rechten Gehwegs)
const XS = [];
for (let x = STREET.curbL - STREET.pave + 0.4; x <= STREET.curbR + STREET.pave - 0.4; x += 1.5) XS.push(+x.toFixed(2));

// --- 1. Terminals und Ladepark ------------------------------------------------------------------------------------
const zahl1 = { unter: 0, frei: 0 };
const arten = {};
for (const [art, label] of [['faehre', 'Fähre'], ['flug', 'Luftfracht'], ['zug', 'Autozug'], ['tunnel', 'Eurotunnel']]) {
  const beide = new THREE.Group();
  const paar = { where: `${label} (beide Hälften)`, b: [], x: 9, mitte: J.term };
  paare.push(paar);
  for (const arrival of [false, true]) {
    const where = `${label} (${arrival ? 'Ankunft' : 'Abfahrt'})`;
    const len = arrival ? J.termOut : J.term;
    const plan = city.planTerminal({ art, label, to: 'Prüfstadt', arrival, len, seed: 7 });
    const list = terminalDaecher(art, arrival, len).map((d) => ({ s0: d.u0, s1: d.u1, x0: d.x0, x1: d.x1, y: d.y, hell: d.hell, licht: d.licht, zu: d.zu }));
    ok(list.length === (arrival ? 1 : 2), `${where}: ${list.length} Dächer statt ${arrival ? 1 : 2}`);
    const ort = city.buildTown(plan);
    const cells = raster(ort);
    const vor = zahl1.unter;
    vergleiche(where, cells, list, 0, len, XS, zahl1);
    // auch seitlich bis an die Wände: so weit reicht der Kasten, so weit darf der Regen fehlen
    for (const b of list) vergleiche(`${where} (seitlich)`, cells, list, b.s0, b.s1, [b.x0 + 1.5, b.x1 - 1.5], zahl1);
    for (const b of list) gebaut.push({ where, cells, b, x: 9 });
    arten[where] = zahl1.unter - vor;
    const ab = arrival ? J.term : 0;
    paar.b.push(...list.slice(-1).map((b) => ({ ...b, s0: b.s0 + ab, s1: b.s1 + ab })));
    ort.position.z -= ab;
    beide.add(ort);
  }
  paar.cells = raster(beide);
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
  for (const b of list) gebaut.push({ where: 'Ladepark', cells, b, x: plan.charge.x + 3.3, park: true });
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
      if (zahl2.bruecken === 1) gebaut.push({ where: 'Überführung', cells, b: overpassBox(sb), x: 9 });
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

// Beide Enden desselben Strichs prüfen. Bei der Überfahrt schneidet ein schräger Strich die Dachkante,
// obwohl sein Anfang noch über dem Dach liegt. Auf der Brücke selbst muss es weiter regnen.
const { Rain } = await import('../src/fx/rain.js');
const { rechner: regenRechner } = await import('./lib/glsl.mjs');
const { DACH_GLSL } = await import('../src/fx/ueberdacht.js');
const probe = new Rain(new THREE.Scene(), 1);
const regenText = probe.lines.material.vertexShader;
const rechnung = regenText.slice(regenText.indexOf('vec3 p = position;', regenText.lastIndexOf('void main()')), regenText.lastIndexOf('vLicht = cwTag(p);'));
const dachText = DACH_GLSL.replace(/cwSample\(d,[^;]*\);/g, 'Q = vec2(0.0, -d); th = 0.0; Y = d * steigung;');
const imDach = regenRechner(dachText, 'ueberdacht');
const alphaOhneDach = regenRechner(`float regenAlpha() { float vA; ${rechnung} return vA; }`, 'regenAlpha');
const regenAlpha = (U) => alphaOhneDach({ ...U, ueberdacht: (p) => imDach({ uRoofN: U.uRoof.length, ...U }, p) });
// Der Schnee fällt unter denselben Dächern nicht: dieselbe Rechnung, dieselben Werte
ok(probe.schnee.netz.material.vertexShader.includes(DACH_GLSL) && /vA \*= \(1\.0 - ueberdacht\(fest\)\)/.test(probe.schnee.netz.material.vertexShader), 'Schneefall: Die Flocken fragen nicht nach dem Dach');
for (const k of ['uRoof', 'uRoofY', 'uRoofN']) ok(probe.schnee.netz.material.uniforms[k] === probe.lines.material.uniforms[k], `Schneefall: ${k} ist nicht das des Regens`);
function regenAmDach(wo, y) {
  for (const speed of [0, 30, 55]) {
    const laenge = 0.35 + speed * 0.012;
    const dy = 11 * laenge / Math.hypot(11, speed);
    const dz = speed * laenge / Math.hypot(11, speed);
    // Auf der Geraden und bei 6 % Gefälle steht das untere Ende bei d = 8, zehn Zentimeter unter oder über dem Dach.
    for (const steigung of [0, -0.06]) for (const aEnd of [0, 1]) {
      const alpha = (abstand, x = 0) => regenAlpha({
        position: [x, y + abstand + 8 * steigung + dy, 47 - dz], aEnd, steigung, uSpeed: speed,
        uTime: 0, uS: 0, uCam: [0, 0, 0], DACH_MAX: 1, uRoof: [[7.5, 8.5, -2, 2]], uRoofY: [y],
      });
      ok(alpha(-0.1) === 0, wo + ': Strich schneidet die Dachkante, Ende ' + aEnd);
      ok(alpha(-0.01) === 0, wo + ': Strich direkt unter der Decke, Ende ' + aEnd);
      ok(alpha(0.1) === 1 && alpha(-0.1, 3) === 1, wo + ': Regen über oder neben dem Dach fehlt');
    }
  }
}

// Vom Parkplatz in Gifhorn sind schon von der Straßenkante aus die ersten Meter im Regenfeld.
// Derselbe Bau steht im Startort weiter hinten als auf der Durchfahrt. Die Weltkoordinaten und
// die an den Regen-Shader übergebenen Werte an der gebauten Dachplatte prüfen.
{
  const { townPlan } = await import('../src/world/xxl/towns.js');
  const { places, townLen } = await import('../src/map/graph.js');
  const regen = new Rain(new THREE.Scene(), 8);
  const p = places.find((q) => q.key === 'Gifhorn');
  const len = townLen(p.pop);
  const weg = {};
  const D = new Daecher();
  for (const start of [false, true]) {
    const s0 = start ? -300 : 5678;
    const sec = { kind: 'stadt', start, place: p.i, s0, s1: start ? 200 : s0 + len, spotS: start ? 0 : s0 + len * 0.6 };
    const plan = townPlan(city, sec, start ? 'winter' : '');
    const markt = plan.items.find((it) => it.name === 'laFamila');
    const ort = city.buildTown(plan);
    const cells = raster(ort);
    const s = s0 - markt.z;
    const towns = new Map([['Gifhorn', { sec, plan, path: weg }]]);
    const Q = { towns, path: weg, lo: s - 30, hi: s + 70 };
    const wo = 'Großfamilie ' + (start ? 'am Start' : 'auf der Durchfahrt');
    D.collect(Q);
    regen.update(1 / 30, 0, { speed: 0, s, camX: 9, intensity: 1, roofs: D });
    const u = regen.uniforms;
    regenAmDach(wo, Math.max(...u.uRoofY.value));
    const innen = (d, x) => u.uRoof.value.some((b, i) => d > b.x && d < b.y && x > b.z && x < b.w && u.uRoofY.value[i] >= 3.9);
    for (const d of [-17, 0, 17]) {
      for (const dx of [2.4, 5, 11]) {
        const x = markt.x + dx;
        const y = ueber(cells, x, markt.z - d, 4.1);
        ok(y >= 3.9 && y <= 4.1, wo + ' Dachplatte fehlt bei ' + [d, x, y]);
        ok(D.cover(s + d, x) === 1 && innen(d, x), wo + ' Regen unter dem Dach bei ' + [d, x]);
      }
      ok(!D.cover(s + d, markt.x - 1) && !innen(d, markt.x - 1), wo + ' davor fehlt der Regen');
    }
    for (const d of [-19, 19]) ok(!D.cover(s + d, markt.x + 5), wo + ' zu breit');
    ok(!D.cover(s, 9), wo + ' Fahrbahn gedeckt');
    D.collect({ ...Q, path: {} });
    ok(!D.cover(s, markt.x + 3), wo + ' fremder Zweig zählt');
    D.collect({ ...Q, lo: s + 20, hi: s + 120 });
    ok(!D.cover(s, markt.x + 3), wo + ' außerhalb der Sichtweite');
    city.release(ort);
  }
}

// Beim Bezahlen schaut die Kamera unter dem Dach hervor. In Frankfurt am Main
// stand im Dezember ein ganzer Regenstrich links vor dem Tresen, noch unter dem Giebel.
{
  const { townPlan } = await import('../src/world/xxl/towns.js');
  const { places, townLen } = await import('../src/map/graph.js');
  const regen = new Rain(new THREE.Scene(), 8);
  const p = places.find((q) => q.key === 'Frankfurt am Main');
  const len = townLen(p.pop);
  const s0 = 7843;
  const sec = { kind: 'stadt', place: p.i, s0, s1: s0 + len, spotS: s0 + Math.round(len * 0.6) };
  for (const zeit of ['winter', '']) {
    const plan = townPlan(city, sec, zeit);
    const h = plan.markt.huetten[0];
    const ort = city.buildTown(plan);
    const cells = raster(ort);
    const s = s0 - h.z;
    const towns = new Map([[p.key, { sec, plan }]]);
    const D = new Daecher();
    D.collect({ towns, lo: s - 30, hi: s + 70, s, x: h.x });
    regen.update(1 / 30, 0, { speed: 0, s, camX: h.x, intensity: 1, roofs: D });
    const u = regen.uniforms;
    const x = h.x + 0.8;
    // Im Vertex-Shader erreicht smoothstep erst 30 cm hinter dem Rand die volle
    // Deckung. Auch schwache, bildhohe Striche fallen direkt vor der Kamera auf.
    regenAmDach(h.name, Math.max(...u.uRoofY.value));
    const abstand = (z) => Math.max(...u.uRoof.value.map((b, i) => u.uRoofY.value[i] > 2
      ? Math.min(-z - b.x, b.y + z, x - b.z, b.w - x) : -Infinity));
    for (const z of [-0.5, 0.5, 1.32]) {
      ok(ueber(cells, x, h.z + z, 5) < Infinity, h.name + ' am Prüfpunkt fehlt das Dach ' + z);
      ok(abstand(z) >= 0.3, h.name + ' Regen am Verkaufstresen ' + z);
    }
    ok(abstand(2.16) <= -0.3, h.name + ' vor dem Stand muss es regnen');
    ok(!D.cover(s, 9), h.name + ' unter dem Vordach wurde auch die Straße trocken');
    ok(D.naechstes(s, 9).k === 0, h.name + ' weit seitlicher Verkaufsstand überdeckt den Lack');
    city.release(ort);
  }
}

// Mehr Dächer als Plätze im Shader. Das nächste darf nicht von der Reihenfolge abhängen,
// auch wenn es als letztes aus der Szenerie kommt.
{
  const { DACH_MAX } = await import('../src/world/dach.js');
  const s = 5042;
  const Q = { s, x: 8, lo: s - 30, hi: s + 70 };
  const anschluesse = Array.from({ length: DACH_MAX + 1 }, (_, i) => ({
    bridge: { sc: s + i, width: 3, x0: 12 + i, x1: 14 + i, y: 6 },
  }));
  const D = new Daecher();
  for (const liste of [anschluesse, [...anschluesse].reverse()]) {
    D.collect({ ...Q, anschluesse: liste, scenery: { overpasses: () => [s] } });
    ok(D.n === DACH_MAX && D.cover(s, Q.x) === 1, 'Das nächste Dach fehlt, wenn der Regen alle Kästen belegt hat');
    const xs = D.box.map((b) => b.x0);
    ok(xs.includes(12) && !xs.includes(12 + DACH_MAX), 'Nähere Dächer müssen vor weiter entfernten zählen');
  }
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
  // Die erste gelbe Mittellinie unterwegs (Fort Worth, #541) braucht dasselbe Programm wie die weiße beim Start.
  ok(mats.yellow.customProgramCacheKey() === mats.mark.customProgramCacheKey(), 'Gelbe Mittellinie braucht ein eigenes Programm');
  ok(mats.yellow.color.getHex() === 0xf2c230 && mats.mark.color.getHex() === 0xf2f0e8, 'Farbe der gelben oder weißen Markierung verloren');
  ok(mats.yellow.roughness === mats.mark.roughness && mats.yellow.roughness < mats.yellow.userData.trocken.value.x, 'Gelbe Mittellinie wird bei Regen nicht wie die weiße nass');
  // die trockenen Werte: wie road.js wetAsphalt bei Nässe 0 (Rauheit, Farbe relativ zu nass)
  const tr = { roughness: 0, envMapIntensity: 0, color: new THREE.Color() };
  wetAsphalt(tr, 0);
  const u = mats.asphalt.userData.trocken.value;
  ok(Math.abs(u.x - tr.roughness) < 1e-6 && Math.abs(u.y * mats.asphalt.color.r - tr.color.r) < 1e-6, `trockene Werte des Asphalts ${u.toArray()} statt Rauheit ${tr.roughness}, Farbe ${tr.color.r}`);
  ok(nassAsphalt < ASPHALT.roughness - 0.3, `nasser Asphalt nicht glatter (${nassAsphalt})`);
  // der Shader: Kästen und trockene Werte kommen an, Rauheit und Farbe werden gemischt (three.js-Bausteine da)
  for (const [name, m] of [['Asphalt', mats.asphalt], ['Asphalt darunter', mats.asphaltUnder], ['Markierung', mats.mark], ['Markierung 2', mats.mark2], ['Gelbe Mittellinie', mats.yellow]]) {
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

// --- 7. Im Lack des Tesla -------------------------------------------------------------------------------------------
const zahl7 = { strahlen: 0, treffer: 0, daneben: 0, lichter: 0, sprung: 0 };
{
  const stoffe = await import('../src/models/teslaStoff.js');
  const { Anschluesse } = await import('../src/world/xxl/anschluss.js');
  const { Raten } = await import('../src/world/xxl/raten.js');
  const { rechner } = await import('./lib/glsl.mjs');
  // die Brücken der Anschlussstellen, wie die Welt sie baut (Bezug: ihre Mitte)
  const eins = new THREE.MeshBasicMaterial();
  const bau = new Anschluesse({ raten: new Raten(), mats: { asphalt: eins, asphaltUnder: eins, grass: eins, mark: eins, yellow: eins, rail: eins } });
  for (const a of anschlussPlaene) {
    const g = bau.build(a).group;
    g.position.z = 0;
    const b = anschlussBox(a);
    gebaut.push({ where: `Brücke ${a.key} (${a.bridge.type})`, cells: raster(g), b: { ...b, s0: b.s0 - a.sc, s1: b.s1 - a.sc }, x: 9, genau: 0.7 });
  }
  // Höhe: die Unterseite über der Straße, in der Mitte aller Punkte (Binder und Spursignale ragen tiefer). Die Brücken der
  // Anschlussstellen sind je nach Bauart über der Fahrbahn 0,45 bis 1,65 m dick, im Lack sind sie alle gleich
  for (const g of gebaut) {
    regenAmDach(g.where, g.b.y);
    g.D = new Daecher();
    g.D.add(g.b);
    const h = [];
    for (let s = g.b.s0 + 1; s <= g.b.s1 - 1; s += 1) for (let x = g.x - 6; x <= g.x + 3; x += 1.5) h.push(ueber(g.cells, x, -s, 40));
    h.sort((p, q) => p - q);
    const soll = h[h.length >> 1];
    const { unten } = g.D.box[0];
    ok(Math.abs(unten - soll) < (g.genau ?? 0.1), `${g.where}: Im Lack hängt das Dach ${unten.toFixed(2)} m hoch, gebaut ist es bei ${soll.toFixed(2)} m`);
  }

  // Wände: Wo zu steht, sieht man aus dem Wagen links und rechts wirklich auf eine (2,5 m über der Straße)
  const seitlich = (cells, z2, von, bis) => {
    for (let x = Math.min(von, bis); x <= Math.max(von, bis); x += ZELLE) {
      for (const [a, b, d] of cells.get(Math.floor(x / ZELLE) * 100000 + Math.floor(z2 / ZELLE)) ?? []) {
        const det = (b[2] - d[2]) * (a[1] - d[1]) + (d[1] - b[1]) * (a[2] - d[2]);
        if (Math.abs(det) < 1e-9) continue;
        const l1 = ((b[2] - d[2]) * (2.5 - d[1]) + (d[1] - b[1]) * (z2 - d[2])) / det;
        const l2 = ((d[2] - a[2]) * (2.5 - d[1]) + (a[1] - d[1]) * (z2 - d[2])) / det;
        if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) return true;
      }
    }
    return false;
  };
  const zu = gebaut.filter((g) => g.b.zu);
  ok(zu.length === 6, `${zu.length} Dächer mit Wänden statt Fähre, Frachthalle und Eurotunnel hin und zurück`);
  for (const g of zu) {
    for (const seite of [g.b.x0 - 0.5, g.b.x1 + 0.5]) {
      // (drüben ragt das Dach der Fähre mit dem Bugvisier 6 m über ihre Wände hinaus)
      const meter = Array.from({ length: Math.floor(Math.min(g.b.s1 - g.b.s0, 74)) - 4 }, (_, i) => g.b.s0 + 2 + i);
      const frei = meter.filter((s) => !seitlich(g.cells, -s, g.x, seite));
      ok(frei.length < 0.05 * meter.length, `${g.where}: Auf ${frei.length} von ${meter.length} m fehlt bei x ${seite.toFixed(1)} die Wand, die im Lack steht`);
    }
  }

  // Der Shader: wo ein Strahl r vom Punkt p der Welt den Kasten trifft (gerechnet mit dem Text, den das Spiel übersetzt)
  const NAMEN = ['uUmDach', 'uUmDecke', 'uUmUnten', 'uUmReihe', 'uUmLeuchte', 'uUmWand'];
  const u = stoffe.umfeld(new THREE.Vector3());
  const teile = {
    Lack: stoffe.lackMaterial({}, u), Glas: stoffe.glasMaterial({}, u), Fenster: stoffe.fensterMaterial({}, u, { value: new THREE.Vector2() }),
    Unlackiertes: stoffe.stoffMaterial(u), Leuchten: stoffe.lichtMaterial(u),
  };
  const text = {};
  for (const [name, m] of Object.entries(teile)) {
    const lib = m.isMeshPhysicalMaterial ? THREE.ShaderLib.physical : THREE.ShaderLib.standard;
    const sh = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
    m.onBeforeCompile(sh);
    ok(NAMEN.every((k) => sh.uniforms[k] === u[k]), `${name}: Der Shader bekommt das Dach nicht`);
    text[name] = sh.fragmentShader;
  }
  const werte = () => Object.fromEntries(NAMEN.map((k) => [k, u[k].value.toArray()]));
  const imLack = rechner(text.Lack, 'cwDach');
  const EBEN = [0, 0, 0]; // (cwBreit auf ebenem Lack: der Strahl dreht sich über den Bildpunkt nicht)
  const einheit = (v) => v.map((x) => x / Math.hypot(...v));
  /** Was der Klarlack mit der Normale n im Blick hin spiegelt (rot), wenn sich die Normale über den Bildpunkt um grad dreht. */
  const imPunkt = (() => {
    const abschnitt = /#include <lights_fragment_maps>\n\{([^]*?)\n\}/.exec(text.Lack)[1];
    const f = rechner(`vec3 imPunkt( vec3 geometryViewDir, vec3 normal, vec3 radiance, vec3 clearcoatRadiance ) {${abschnitt}\nreturn clearcoatRadiance; }`, 'imPunkt');
    const V = { viewMatrix: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], inverseTransformDirection: (r) => r, material: { roughness: 0.3, clearcoatRoughness: 0.03 }, dFdy: () => [0, 0, 0] };
    V.cwNachts = () => [0, 0, 0]; // (am Tag)
    for (const k of ['cwBreit', 'cwLage', 'cwReihe', 'cwUmfeld', 'cwDach', 'cwSpiegelbild']) {
      const g = rechner(text.Lack, k);
      V[k] = (...a) => g(V, ...a);
    }
    return (hier, hin, n, grad) => {
      const blick = new THREE.Vector3().fromArray(hin);
      V.dFdx = () => {
        const quer = new THREE.Vector3().crossVectors(new THREE.Vector3().fromArray(n), new THREE.Vector3(0, 1, 0)).normalize();
        const [a, b] = [0, grad].map((w) => blick.clone().reflect(new THREE.Vector3().fromArray(n).applyAxisAngle(quer, (w * Math.PI) / 180)));
        return b.sub(a).toArray();
      };
      return f(Object.assign(V, hier), hin.map((x) => -x), n, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5])[0];
    };
  })();
  /** Trifft der Strahl den Kasten d (ein Quader der Welt, der Wagen bei s) oder eine seiner Wände, vorn und hinten um rand größer? */
  const trifft = (d, s, p, r, rand) => {
    const quader = (x0, x1, y0, y1) => {
      let [t0, t1] = [0, Infinity];
      for (const [k, von, bis] of [[0, x0, x1], [1, y0, y1], [2, s - d.s1 - rand, s - d.s0 + rand]]) {
        const [a, b] = [(von - p[k]) / r[k], (bis - p[k]) / r[k]];
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      }
      return t0 < t1;
    };
    if (quader(d.x0 - rand, d.x1 + rand, d.unten, d.unten + d.dick)) return 'Dach';
    return d.zu && (quader(d.x0 - 1, d.x0, -1, d.unten) || quader(d.x1, d.x1 + 1, -1, d.unten)) ? 'Wand' : '';
  };
  /** Anteil der Strahlen, bei denen der Shader etwas anderes sieht als den Kasten (Halbkugel um die Fahrtrichtungen). */
  const falsch = (f) => {
    let [n, daneben, treffer, waende, dicht] = [0, 0, 0, 0, 0];
    for (const g of gebaut) for (const ds of [-14, -4, 0, 3, 9]) {
      const s = (ds < 0 ? g.b.s0 : ds > 0 ? g.b.s1 : (g.b.s0 + g.b.s1) / 2) + ds;
      const d = g.D.naechstes(s, g.x);
      stoffe.dach(u, d, s, 1);
      const U = werte();
      ok(d.k === 1, `${g.where}: ${Math.abs(ds)} m daneben ist das Dach im Lack schon zu ${(100 * (1 - d.k)).toFixed(0)} % weg`);
      for (let i = 0; i < 160; i++) {
        const y = 0.08 + (0.9 * (i + 0.5)) / 160;
        const w = i * 2.39996;
        const r = [Math.sqrt(1 - y * y) * Math.cos(w), y, Math.sqrt(1 - y * y) * Math.sin(w)];
        const p = [g.x + 0.8 * Math.sin(i), 0.6 + (0.8 * (i % 7)) / 6, 2.2 * Math.cos(3 * i)];
        const [innen, aussen] = [trifft(d, s, p, r, -0.05), trifft(d, s, p, r, 0.05)];
        if (innen !== aussen) continue;
        n++;
        const an = f(U, p, r, EBEN, 0)[3];
        if (innen) treffer++;
        if (innen === 'Wand') [waende, dicht] = [waende + 1, dicht + an];
        if (innen ? an < 0.5 : an > 0.5) daneben++;
      }
    }
    return { n, treffer, anteil: daneben / n, daneben, waende, dicht: dicht / waende };
  };
  const jetzt = falsch(imLack);
  Object.assign(zahl7, { strahlen: jetzt.n, treffer: jetzt.treffer, daneben: jetzt.daneben });
  // (an einer Ecke zählt der Shader einen Strahl mit, der knapp daran vorbeigeht: Er rechnet die Kante als Streifen)
  ok(jetzt.treffer > 0.2 * jetzt.n && jetzt.treffer < 0.8 * jetzt.n && jetzt.anteil < 0.01, `Im Lack steht ${jetzt.daneben}-mal von ${jetzt.n} etwas anderes als das Dach (${jetzt.treffer} Strahlen treffen es)`);
  ok(jetzt.waende > 200 && jetzt.dicht > 0.95, `Im Lack sind die Wände von Fähre, Frachthalle und Eurotunnel nur zu ${(100 * jetzt.dicht).toFixed(0)} % zu sehen (${jetzt.waende} Strahlen)`);
  const alt = text.Lack.replace('max(a, b) - uUmDach.xy, uUmDach.zw - min(a, b)', 'max(a, b) - uUmDach.xy, uUmDach.zw - min(a, b) + uUmDach.xy');
  ok(alt !== text.Lack && falsch(rechner(alt, 'cwDach')).anteil > 0.1, 'Im Lack: Die Gegenprobe mit verrutschtem Dach fällt nicht auf');

  // Leuchten: Jede über der Straße steht im Lack, wo sie hängt, 30 cm neben ihrem Rand steht wieder die Unterseite des Dachs, und
  // es sind so viele wie gebaut (die über dem Gleis des Autozugs fehlen). d: das Dach im Lack, der Wagen bei s
  const leuchten = (g, d, s) => {
    stoffe.dach(u, d, s, 1);
    const U = werte();
    const alle = new Map();
    for (const c of g.cells.values()) for (const t of c) if (t.leuchte) {
      const [x, y, z2] = [0, 1, 2].map((k) => [Math.min(...t.map((q) => q[k])), Math.max(...t.map((q) => q[k]))]);
      if (y[1] - y[0] > 0.001 || y[0] < d.unten - 1 || y[0] > d.unten || Math.abs((x[0] + x[1]) / 2 - g.x) > 17 || -z2[1] < d.s0 || -z2[0] > d.s1) continue;
      alle.set([...x, ...z2].map((q) => q.toFixed(2)).join(), [...x, ...z2]);
    }
    const imBild = (U.uUmLeuchte[0] + 1) * (U.uUmLeuchte[1] + 1) * U.uUmDecke[3];
    ok(alle.size === imBild, `${g.where}: Unter dem Dach hängen ${alle.size} Leuchten, im Lack stehen ${imBild}`);
    for (const [x0, x1, z0, z1] of alle.values()) {
      const [x, z2] = [(x0 + x1) / 2, (z0 + z1) / 2 + s];
      const p = [x - 0.5, 1, z2 + 0.7];
      for (const [dx, dz, hell] of [[0, 0, true], [x1 - x + 0.3, 0, false], [x0 - x - 0.3, 0, false], [0, (z1 - z0) / 2 + 0.3, false], [0, (z0 - z1) / 2 - 0.3, false]]) {
        zahl7.lichter++;
        const [rot, , , an] = imLack(U, p, einheit([x + dx - p[0], d.unten - p[1], z2 + dz - p[2]]), EBEN, 0);
        ok(an > 0.9 && (hell ? rot > 2 : rot > 0.1 && rot < 0.4), `${g.where}: Bei x ${(x + dx).toFixed(2)}, ${(s - z2 - dz).toFixed(1)} m hängt ${hell ? 'eine' : 'keine'} Leuchte, im Lack steht ${rot.toFixed(2)}`);
      }
    }
    return { U, alle: [...alle.values()] };
  };
  for (const g of gebaut) if (!g.park) for (const s of [g.b.s0 - 8, (g.b.s0 + g.b.s1) / 2]) leuchten(g, g.D.naechstes(s, g.x), s);
  // Abfahrt und Ankunft stoßen am Übergang aneinander und sind im Lack ein Dach: Davor wie dahinter stehen darin die Leuchten von
  // beiden, jede wo sie hängt. Sonst springen sie dort um (gefunden von Codex, 23.12.2026)
  for (const g of paare) {
    const D3 = new Daecher();
    for (const b of g.b) D3.add(b);
    for (const ds of [-30, -8, -0.01, 0.01, 8, 30]) leuchten(g, D3.naechstes(g.mitte + ds, g.x), g.mitte + ds);
  }
  // am Ladepark sind die beiden Dächer im Lack eines, vom linken wie vom rechten aus gesehen
  const park = gebaut.filter((g) => g.park);
  const D = new Daecher();
  for (const g of park) D.add(g.b);
  const d = D.naechstes(park[0].b.s0 + 2, park[0].x);
  for (const s of [park[0].b.s0 + 2, park[1].b.s1 - 2]) {
    D.naechstes(s, park[0].x);
    ok(Math.abs(d.s1 - d.s0 - (park[1].b.s1 - park[0].b.s0)) < 1e-9 && d.k === 1, `Ladepark: Im Lack sind die beiden Dächer ${(d.s1 - d.s0).toFixed(1)} m breit statt als eines`);
    const { U, alle } = leuchten(park[0], d, s);
    // Die Grundschicht des Lacks ist rau: Dort verläuft das Licht der Leuchten. Blieb es so hell, wurde die ganze Haube grau
    const p = [park[0].x, 0.95, 0];
    const zum = einheit([(alle[0][0] + alle[0][1]) / 2 - p[0], d.unten - p[1], (alle[0][2] + alle[0][3]) / 2 + s - p[2]]);
    const [blank, rauh] = [0.05, 0.5].map((rau) => imLack(U, p, zum, EBEN, rau)[0]);
    ok(blank > 2 && rauh < 0.3 * blank, `Ladepark: In der rauen Schicht des Lacks ist ein Lichtband ${rauh.toFixed(2)} hell, im Klarlack ${blank.toFixed(2)}`);
    // An einer scharfen Kante dreht sich der gespiegelte Strahl von einem Bildpunkt zum nächsten um viele Grad (grad: um so viel
    // dreht sich die Normale). Mit nur einer Stelle je Bildpunkt (zur Gegenprobe) war die Kante der Haube im Titel eine Kette
    // heller Punkte. Gemessen: mittlerer Fehler gegen das Mittel aus 60 Stellen. Auf ebenem Lack genügt eine Stelle
    const hin = einheit([p[0] - park[0].x - 1.2, p[1] - 1.6, p[2] - 5]);
    const hier = { ...U, uUmOrt: [p[0], 0, 0], uUmWeg: 0, uUmHimmel: [1, 1, 1], vCwGerade: p };
    const [V3, HOCH] = [(v) => new THREE.Vector3().fromArray(v), new THREE.Vector3(0, 1, 0)];
    for (const grad of [0.2, 6, 12, 25]) {
      const f = { einmal: 0, jetzt: 0, n: 0 };
      for (const l of alle.slice(0, 12)) {
        const halb = V3(einheit([(l[0] + l[1]) / 2 - p[0], d.unten - p[1], (l[2] + l[3]) / 2 + s - p[2]])).sub(V3(hin)).normalize();
        if (halb.y < 0.3) continue; // (schräg von hinten: Die Kante läge unter dem Wagen)
        const kante = new THREE.Vector3().crossVectors(halb, HOCH).normalize();
        const n = (w) => halb.clone().applyAxisAngle(kante, (w * Math.PI) / 180).toArray();
        for (let i = 0; i < 28; i++) {
          const w = ((i + 0.5) / 28 - 0.5) * grad;
          const soll = Array.from({ length: 60 }, (_, k) => imPunkt(hier, hin, n(w + ((k + 0.5) / 60 - 0.5) * grad), 0)).reduce((q, v) => q + v, 0) / 60;
          const [einmal, jetzt] = [0, grad].map((g) => imPunkt(hier, hin, n(w), g));
          f.einmal += (einmal - soll) ** 2;
          f.jetzt += (jetzt - soll) ** 2;
          f.n++;
        }
      }
      const [einmal, jetzt] = [f.einmal, f.jetzt].map((q) => Math.sqrt(q / f.n));
      if (grad < 1) ok(f.n > 50 && Math.max(einmal, jetzt) < 0.02, `Ladepark: Auf ebenem Lack ist das Spiegelbild der Leuchten um ${jetzt.toFixed(3)} falsch`);
      else ok(einmal > 0.4 && jetzt < 0.6 * einmal, `Ladepark: Dreht sich die Normale je Bildpunkt um ${grad}°, ist das Spiegelbild der Leuchten um ${jetzt.toFixed(2)} falsch (mit nur einer Stelle je Bildpunkt um ${einmal.toFixed(2)}): An den Kanten des Tesla stehen helle Punkte`);
    }
  }

  // Beim Fahren springt im Lack nichts um: Auf 20 cm ändert sich im Mittel über 60 Blicke nach oben nur wenig
  const blicke = Array.from({ length: 60 }, (_, i) => {
    const y = 0.1 + (0.88 * (i + 0.5)) / 60;
    return [Math.sqrt(1 - y * y) * Math.cos(i * 2.39996), y, Math.sqrt(1 - y * y) * Math.sin(i * 2.39996)];
  });
  const fahrt = (name, sammle, von, bis, x) => {
    const D2 = new Daecher();
    const daecher = new Set();
    let [vorher, sprung, wo] = [blicke.map(() => 0), 0, 0];
    for (let s = von; s <= bis; s += 0.2) {
      sammle(D2, s);
      const e = D2.naechstes(s, x);
      stoffe.dach(u, e, s, 1);
      const W2 = werte();
      const bild = blicke.map((r) => (e.k > 0 ? imLack(W2, [x, 1, 0], r, EBEN, 0)[3] : 0));
      const anders = bild.reduce((m, w, i) => m + Math.abs(w - vorher[i]) / bild.length, 0);
      if (anders > sprung) [sprung, wo] = [anders, s];
      if (e.k > 0.9) daecher.add(Math.round(e.s0));
      vorher = bild;
    }
    ok(sprung < 0.08, `${name}: Bei ${wo.toFixed(1)} m springt das Bild im Lack um (${(100 * sprung).toFixed(0)} % auf 20 cm)`);
    zahl7.sprung = Math.max(zahl7.sprung, sprung);
    return daecher.size;
  };
  const szene = { overpasses: (lo, hi, out) => { out.length = 0; for (const s of [1000, 1019, 1100]) if (s > lo && s < hi) out.push(s); return out; } };
  ok(fahrt('Drei Überführungen', (D2, s) => D2.collect({ scenery: szene, lo: s - 30, hi: s + 70 }), 900, 1200, 9) >= 3, 'Drei Überführungen: Nicht jede kommt in den Lack');
  const gefahren = new Set();
  for (let de = 0; de < edges.length * 2; de++) {
    const kind = deKind(de);
    if ((kind !== 'faehre' && kind !== 'zug' && kind !== 'flug') || gefahren.has(terminalArt(kind, deRoad(de).label))) continue;
    gefahren.add(terminalArt(kind, deRoad(de).label));
    const ab = { kind: 'term', de, transit: kind, arrival: false, s0: 1000, s1: 1000 + J.term };
    const an = { kind: 'term', de, transit: kind, arrival: true, s0: ab.s1, s1: ab.s1 + J.termOut };
    ok(fahrt(`${deRoad(de).label} ${de}`, (D2, s) => D2.collect({ sections: [ab, an], lo: s - 30, hi: s + 70 }), 950, an.s1 + 50, 9) >= 2, `${deRoad(de).label} ${de}: Abfertigungsdach und Fahrzeug kommen nicht in den Lack`);
  }
  ok(gefahren.size === 4, `Nur an ${gefahren.size} von vier Arten der Terminals vorbeigefahren`);
  // nach dem Ladepark (die Kästen werden wiederverwendet) leuchtet unter einer Brücke nichts, und bei Nacht ist sie dunkel
  D.collect({ scenery: szene, lo: 970, hi: 1070 });
  const br = D.naechstes(1000, 9);
  ok(br === d && !br.hell && !br.licht && !br.zu && br.k === 1, 'Nach dem Ladepark leuchtet im Lack auch die nächste Brücke');
  const hell = (dach, tag) => {
    stoffe.dach(u, dach, 1000, tag);
    return imLack(werte(), [9, 1, 0], [0, 1, 0], EBEN, 0)[0];
  };
  ok(hell(br, 1) > 0.1 && hell(br, 1) < 0.35 && hell(br, 0.13) < 0.05, `Brücke im Lack: am Tag ${hell(br, 1).toFixed(2)}, nachts ${hell(br, 0.13).toFixed(2)} (dunkler als der Himmel, heller als nichts)`);
  const frei = new Daecher().naechstes(1000, 9);
  stoffe.dach(u, frei, 1000, 1);
  ok(frei.k === 0 && imLack(werte(), [9, 1, 0], [0, 1, 0], EBEN, 0)[3] === 0, 'Ohne Dach steht trotzdem eines im Lack');
  const hinten = +/Q\.lo = s - (\d+);/.exec(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'))[1];
  ok(DACH_BILD[1] < hinten, `Im Lack ist ein Dach noch ${DACH_BILD[1]} m hinter dem Wagen zu sehen, gesammelt wird nur ${hinten} m weit: Dort springt es weg`);
  ok(DACH_BILD[0] >= 14, `Im Lack verschwindet eine Brücke schon ${DACH_BILD[0]} m weiter: Bei tiefer Sonne liegt der Wagen dort noch in ihrem Schatten`);
  // Sonne: auf jedem Teil des Wagens zählt nur, was am Dach vorbeikommt, bevor das Licht gerechnet wird
  const schatten = 'if (uUmDecke.z > 0.0) cwSunK *= 1.0 - cwDach(vCwGerade, inverseTransformDirection(directionalLights[0].direction, viewMatrix), vec3(0.0), 0.0).a;';
  for (const [name, f] of Object.entries(text)) {
    const [anfang, dach, licht] = ['float cwSunK = cwSunAt();', schatten, 'directLight.color *= cwSunK;'].map((x) => f.indexOf(x));
    ok(anfang > 0 && dach > anfang && licht > dach, `${name}: Unter einem Dach scheint die Sonne darauf`);
  }
}

console.log(`dach-test: Terminals und Ladepark ${zahl1.unter} gedeckte und ${zahl1.frei} freie Punkte, ${zahl2.bruecken} Überführungen (${zahl2.unter}/${zahl2.frei}), ${zahl3.anlagen} Anschlussstellen, trocken unter Dächern ${zahl6.richtungen} Richtungen, im Lack ${zahl7.treffer} von ${zahl7.strahlen} Strahlen am Dach (${zahl7.daneben} falsch), größter Sprung ${(100 * zahl7.sprung).toFixed(1)} %, ${zahl7.lichter} Stellen an Leuchten, in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (fails) {
  console.error(`dach-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`dach-test: alle ${checks} Prüfungen bestanden`);

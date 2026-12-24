// BrunnenTV neben dem Haltepunkt, ohne Grafik an jedem Ort mit seinem gebauten Brunnen und Ortsplan. Halten darf der
// Wagen am Navi-Ziel von 2 m vor bis 4 m hinter dem Haltepunkt (plan.js ZIEL_FENSTER), unterwegs von 6 m davor bis 2 m
// dahinter (ziel.js WAY), dicht an der Insel oder am rechten Rand. brunnen-test und brunnensicht-test messen nur am
// Haltepunkt selbst, dort schaut der Brunnen genau zum Wagen. (Audit 11 R61-C1 bis C3, 22.12.2026, zwei Fälle von Codex:
// Daneben schnitten die Fahrten 763-mal die Spitze ab, zeigten 1 267-mal den Wagen und 49-mal eine Laterne vor dem
// Brunnen, 5 131-mal einen Wandbrunnen von der Seite oder von hinten; 206 Standbilder entstanden im Wagen.)
//   1. Jede Fahrt „nur Brunnen“: kein Wagen im Bild, keine Laterne davor, die Vorderseite zu sehen, die Spitze im Bild.
//   2. Standbilder fürs Album: Kamera außerhalb des Wagens, der Brunnen im Bild, immer ohne den Wagen.
//   3. „Wo ist Walte?“: Seine Folge zeigt ihn an jedem Ort mindestens zur Hälfte, und er steht frei am Bordstein.
import { readFileSync } from 'node:fs';
import { Box3, Frustum, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { allPasses } = await import('../src/world/kit/brunnenpass.js');
const { places, townLen } = await import('../src/map/graph.js');
const { jedesKleid } = await import('./lib/festkleider.mjs');
const { goalKind } = await import('../src/world/kit/layout.js');
const { zierPlan } = await import('../src/world/kit/brunnen-zier.js');
const { applyZustand } = await import('../src/world/kit/brunnen-zustand.js');
const { TROCKEN } = await import('../src/game/zustand.js');
const { ZIEL_FENSTER, squareOf, squareXmin } = await import('../src/world/xxl/plan.js');
const { CLASSIC, NUR_BRUNNEN, NUR_HALB, ONE_SIDED, POST_OFF, brunnenSpitzen, brunnenSteine, carOff, postClear, shotPose, stillShot, tvShots, walteWo } = await import('../src/world/xxl/brunnentv.js');
const { WAY } = await import('../src/game/parts/ziel.js');
const { J, PROFILES } = await import('../src/game/trip.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 30) console.error('FEHLER: ' + msg);
  }
};
const GRAD = 180 / Math.PI;
const winkel = (a) => Math.abs(a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI) * GRAD;
/** Halber Blickwinkel quer (Grad) bei fov senkrecht in 16:9. */
const quer = (fov) => Math.atan(Math.tan(fov / 2 / GRAD) * (16 / 9)) * GRAD;

const SHOTS = [...NUR_BRUNNEN];
// Die Fahrten, die den ganzen Brunnen zeigen: am Anfang (0) oder am Ende (1)
const GANZ = { schwenk: 0, gegenschwenk: 0, heran: 0, aufblick: 1 };
const { city, fountains } = (() => {
  const c = createCityKit(W);
  return { city: c, fountains: c.fountains };
})();
const summe = { brunnen: 0, halte: 0, walte: 0, platz: {} };
// Bei steilem Blick nach unten kann die vordere Ecke des Wagens unten ins Bild ragen,
// obwohl sein Winkel von oben gesehen außerhalb liegt (Waldbreitbach). Alle vier Bildränder prüfen.
const kamera = new PerspectiveCamera(45, 16 / 9, 0.1, 3200);
const bild = new Frustum();
const wagenBox = new Box3(new Vector3(-1.12, 0, -2.45), new Vector3(1.12, 1.5, 2.45));

/** So hoch steht der höchste Punkt des Brunnens im Bild (1: am oberen Rand); bis 16 m wie tvShots, Genf darf hinaus. */
function spitzeImBild(s, u, punkte) {
  const { pos, look } = shotPose({ ...s, t: [0, 1] }, u);
  const vor = new Vector3(...look).sub(new Vector3(...pos)).normalize();
  const auf = new Vector3(0, 1, 0).addScaledVector(vor, -vor.y).normalize();
  const tan = Math.tan(s.fov / 2 / GRAD);
  let y = -1;
  for (const q of punkte) {
    const d = [q[0] - pos[0], q[1] - pos[1], q[2] - pos[2]];
    const tief = d[0] * vor.x + d[1] * vor.y + d[2] * vor.z;
    if (tief > 0.2) y = Math.max(y, (d[0] * auf.x + d[1] * auf.y + d[2] * auf.z) / tief / tan);
  }
  return y;
}

function beckenImBild(pos, look, fov, f, water) {
  kamera.fov = fov;
  kamera.position.fromArray(pos);
  kamera.lookAt(...look);
  kamera.updateProjectionMatrix();
  kamera.updateMatrixWorld();
  bild.setFromProjectionMatrix(new Matrix4().multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
  return bild.containsPoint(new Vector3(f.x, water, f.z));
}

// Beim Ruf war in Genf nur das Hotel zu sehen. Bei ausbleibender Fontäne muss der Schwenk das Becken treffen.
for (const name of ['Genf', 'Hannover', 'Hamburg', 'Halle an der Saale', 'Wien', 'Tokio']) {
  const p = places.find((ort) => ort.name === name);
  const len = townLen(p.pop);
  const sq = squareOf({ kind: 'stadt', place: p.i, s0: 0, s1: len, spotS: Math.round(len * 0.6) });
  const f = { x: sq.x - J.L0, z: sq.stop - sq.s };
  for (const z of TROCKEN) {
    const obj = fountains.forPlace(allPasses().get(p.key), p.key, sq.r - 0.45);
    applyZustand(obj, z, fountains.core, sq.r);
    const { r, h, water } = obj.userData.info;
    const fi = { r, h, spitzen: brunnenSpitzen(obj, r), dreh: sq.heading, zustand: z };
    const shots = tvShots(f, sq.r, fi, CLASSIC, SHOTS);
    for (const art of ['schwenk', 'gegenschwenk', 'heran']) {
      for (const u of [0, 0.5, 1]) {
        const s = shots[art];
        const { pos, look } = shotPose({ ...s, t: [0, 1] }, u);
        ok(beckenImBild(pos, look, s.fov, f, water), `${name} (${z}), ${art} bei ${u}: Beckenmitte außerhalb des Bilds`);
        ok(carOff(pos, look) > NUR_HALB, `${name} (${z}), ${art} bei ${u}: Der Wagen steht im Bild`);
      }
    }
    for (let n = 1; n <= 4; n++) {
      const { kind, pos, look, fov } = stillShot(f, sq.r, fi, n);
      ok(beckenImBild(pos, look, fov, f, water), `${name} (${z}), ${kind}: Beckenmitte fehlt im Album`);
      ok(!bild.intersectsBox(wagenBox), `${name} (${z}), ${kind}: Wagen im Album`);
    }
    obj.userData.unref?.();
  }
}

for (const p of jedesKleid(places)) {
  summe.brunnen++;
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
  const sq = squareOf(sec);
  const pass = allPasses().get(p.key);
  const obj = fountains.forPlace(pass, p.key, sq.r - 0.45);
  const { r, h, oneSided } = obj.userData.info;
  const eins = !!oneSided || ONE_SIDED.has(goalKind(p));
  const posts = zierPlan(pass);
  const lampen = [...(posts?.lamps ?? []).map((q) => [q[0], q[1], POST_OFF.lamp]), ...(posts?.sign ? [[posts.sign[0], posts.sign[1], POST_OFF.sign]] : [])];
  const fi = { r, h, oneSided: eins, posts, spitzen: brunnenSpitzen(obj, r), dreh: sq.heading };
  const [sn, cs] = [Math.sin(sq.heading), Math.cos(sq.heading)];
  const halte = [];
  for (const dz of [-WAY.before, -4, -ZIEL_FENSTER.before, 0, WAY.after, ZIEL_FENSTER.after]) {
    const lane = dz < -ZIEL_FENSTER.before ? WAY.lane : ZIEL_FENSTER.lane;
    halte.push([dz, Math.max(J.L0 - lane, squareXmin(sq, sq.stop + dz, PROFILES.stadt.xmin))], [dz, Math.min(J.L0 + lane, PROFILES.stadt.xmax)]);
  }
  for (const [dz, x] of halte) {
    summe.halte++;
    const f = { x: sq.x - x, z: -(sq.s - sq.stop - dz) };
    const welt = (q) => [f.x + q[0] * cs + q[2] * sn, q[1], f.z - q[0] * sn + q[2] * cs];
    const wo = `${p.name}, ${dz} m neben dem Haltepunkt, Wagen bei ${x.toFixed(2)} m`;
    const S = tvShots(f, sq.r, fi, CLASSIC, SHOTS);
    const oben = fi.spitzen.map((q) => welt([q[0], Math.min(16, q[1]) + 0.12, q[2]]));
    // --- 1. Fahrten
    for (const name of SHOTS) {
      const s = S[name];
      let wagen = 180;
      let seite = 0;
      let lampe = false;
      for (const u of [0, 0.5, 1]) {
        const { pos, look } = shotPose({ ...s, t: [0, 1] }, u);
        wagen = Math.min(wagen, carOff(pos, look));
        seite = Math.max(seite, winkel(Math.atan2(pos[0] - f.x, pos[2] - f.z) - sq.heading));
        const D = Math.hypot(pos[0] - f.x, pos[2] - f.z);
        // (nah am Brunnen steht eine Laterne kaum einmal außerhalb der strengen Grenze: Hier zählt, was vor ihm steht)
        lampe ||= lampen.some(([lx, lz]) => !postClear(pos, [f.x, f.z], welt([lx, 0, lz]), D, 8, 1.2));
      }
      ok(wagen > NUR_HALB, `${wo}, „${name}“: Der Wagen steht im Bild, ${wagen.toFixed(0)}° neben der Mitte`);
      ok(!lampe, `${wo}, „${name}“: Eine Laterne oder Tafel steht vor dem Brunnen`);
      ok(seite < (eins ? 81 : 101), `${wo}, „${name}“: ${seite.toFixed(0)}° neben der Vorderseite des Brunnens`);
      if (name in GANZ) {
        const y = spitzeImBild(s, GANZ[name], oben);
        ok(y <= 1, `${wo}, „${name}“: Die Spitze ist oben abgeschnitten, um ${((y - 1) * 50).toFixed(0)} % der Bildhöhe`);
      }
    }
    // --- 2. Standbilder
    for (let n = 1; n <= 4; n++) {
      const { kind, pos, look, fov } = stillShot(f, sq.r, fi, n);
      const im = `${wo}, Standbild „${kind}“`;
      if (pos[1] < 1.5) ok(Math.abs(pos[0]) > 0.95 || Math.abs(pos[2]) > 2.4, `${im}: Die Kamera steht im Wagen`);
      const mitte = winkel(Math.atan2(f.x - pos[0], f.z - pos[2]) - Math.atan2(look[0] - pos[0], look[2] - pos[2]));
      ok(mitte < quer(fov) - 5, `${im}: Der Brunnen steht ${mitte.toFixed(0)}° neben der Bildmitte`);
      ok(carOff(pos, look) > quer(fov), `${im}: Der Wagen steht im Bild`);
      if (['Worms', 'Arles', 'Leipzig'].includes(p.name) && kind !== 'tief') {
        const y = spitzeImBild({ a: pos, b: pos, look, fov }, 0, oben);
        ok(y <= 1, `${im}: Spitze über dem Bildrand (${y.toFixed(2)})`);
      }
      kamera.fov = fov;
      kamera.updateProjectionMatrix();
      kamera.position.fromArray(pos);
      kamera.lookAt(...look);
      kamera.updateMatrixWorld();
      bild.setFromProjectionMatrix(new Matrix4().multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
      ok(!bild.intersectsBox(wagenBox), `${im}: Eine Ecke des Wagens ragt ins Bild`);
      if (eins) {
        const seite = winkel(Math.atan2(pos[0] - f.x, pos[2] - f.z) - sq.heading);
        ok(seite < 81, `${im}: ${seite.toFixed(0)}° neben der Vorderseite`);
      }
    }
  }
  // --- 3. Walte
  const plan = townPlan(city, sec);
  const main = plan.fountains[0];
  const plaetze = plan.walte.map(([x, , z]) => [(x - main.x) * cs - (z - main.z) * sn, (x - main.x) * sn + (z - main.z) * cs]);
  const steine = brunnenSteine(obj);
  const gewohnt = plan.items.find((it) => it.name === 'walte').fp;
  ok(Math.hypot(plan.walte[0][0] - gewohnt.cx, plan.walte[0][2] - gewohnt.cz) < 0.3, `${p.name}: Walte ist nicht an seinem ersten Platz gebaut`);
  for (const [dz, x] of [[0, J.L0], [halte[2][0], halte[2][1]], [halte[8][0], halte[8][1]], [halte[11][0], halte[11][1]]]) {
    const f = { x: sq.x - x, z: -(sq.s - sq.stop - dz) };
    const { brunnen } = tvShots(f, sq.r, fi, CLASSIC, ['brunnen']);
    const { i, sicht } = walteWo(brunnen, f, sq.heading, plaetze, steine);
    summe.walte++;
    summe.platz[i] = (summe.platz[i] ?? 0) + 1;
    ok(sicht >= 0.5, `${p.name}, ${dz} m neben dem Haltepunkt: Von Walte sieht man im Mittel nur ${(sicht * 100).toFixed(0)} %`);
    // (gegengerechnet mit three.js, an jedem zwanzigsten Ort: Trifft der Blick auf seinen Kopf vorher einen Stein?)
    if (p.i % 20 || dz) continue;
    const kopf = (q) => {
      const { pos } = shotPose({ ...brunnen, t: [0, 1] }, q);
      const o = new Vector3((pos[0] - f.x) * cs - (pos[2] - f.z) * sn, pos[1], (pos[0] - f.x) * sn + (pos[2] - f.z) * cs);
      const d = new Vector3(plaetze[i][0], 1.58, plaetze[i][1]).sub(o);
      const strahl = new Raycaster(o, d.clone().normalize(), 0, d.length());
      return !obj.children.some((m) => {
        if (!m.geometry || m.material?.transparent) return false;
        const k = new Mesh(m.geometry, new MeshBasicMaterial({ side: 2 }));
        k.matrixWorld.copy(m.matrix);
        return strahl.intersectObject(k).length > 0;
      });
    };
    ok([0, 0.5, 1].filter(kopf).length > 1, `${p.name}: walteWo sagt ${(sicht * 100).toFixed(0)} %, aber sein Kopf ist die meiste Zeit verdeckt`);
  }
  // (kein Haus, Baum, Pfosten oder Tisch an seinem Platz; am ersten steht er seit jeher)
  for (const [x, , z] of plan.walte.slice(1)) {
    const steht = plan.items.find((it) => {
      if (it.name === 'walte' || /^(pavement|plaza|lawn)/.test(it.name) || it.fp.h <= 0.1) return false;
      const { cx, cz, hw, hd, ang } = it.fp.thin ?? it.fp;
      const [dx, dz] = [x - cx, z - cz];
      const [c, s] = [Math.cos(ang), Math.sin(ang)];
      return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - hw), Math.max(0, Math.abs(dx * s + dz * c) - hd)) < 0.25;
    });
    ok(!steht, `${p.name}: Walte stünde bei ${x.toFixed(1)} / ${z.toFixed(1)} in „${steht?.name}“`);
  }
  obj.userData.unref?.();
}
ok(summe.brunnen >= places.length && summe.halte === 12 * summe.brunnen && SHOTS.length >= 8, `nur ${summe.halte} Halte mit ${SHOTS.length} Fahrten geprüft`);
// Die Szene gibt den Kameras mit, was sie dafür brauchen
{
  const tv = readFileSync(new URL('../src/scenes/tv.js', import.meta.url), 'utf8');
  const bild = readFileSync(new URL('../src/main/bild.js', import.meta.url), 'utf8');
  ok(/zustand: q\.object\.userData\.zustand/.test(tv) && /fi: \{ \.\.\.fi, \.\.\.bau \}/.test(tv), 'scenes/tv.js gibt den Zustand des gebauten Brunnens nicht an Fahrt und Standbild weiter');
  ok(/r\.dreh = Math\.atan2\(/.test(tv) && /tvShots\([^\n]*dreh: r\.dreh/.test(tv), 'scenes/tv.js gibt den Fahrten die Drehung des Brunnens nicht mit');
  ok(/stillShot\([^\n]*dreh: r\.dreh/.test(bild), 'main/bild.js gibt dem Standbild die Drehung des Brunnens nicht mit');
  ok(/walteWo\(r\.shots\.brunnen/.test(tv) && /r\.walte\.position\.fromArray\(plaetze\[i\]\)/.test(tv), 'scenes/tv.js stellt Walte nicht an den Platz, den die Kamera zeigt');
}
console.log(`BrunnenTV neben dem Haltepunkt: ${summe.brunnen} Brunnen, ${summe.halte} Halte, je ${SHOTS.length} Fahrten und vier Standbilder; Walte an ${summe.walte} Halten zu sehen (Platz ${Object.entries(summe.platz).map(([k, v]) => `${+k + 1}: ${v}`).join(', ')})`);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);

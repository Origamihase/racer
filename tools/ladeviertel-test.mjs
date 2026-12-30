// Blick über den Ladepark im Hauptmenü. Die Sichtprüfung verwendet den wirklichen
// Kamerastand und die fertigen Grundrisse, unabhängig von der Wahl der Parzellen.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { mulberry32 } from '../src/util.js';
import { places, townLen } from '../src/map/graph.js';
import { Trip } from '../src/game/trip.js';
import { startList, startPlace } from '../src/game/starts.js';
import { CHARGE_TITLE } from '../src/scenes/start.js';
import { groundAt, rollPose } from '../src/world/xxl/charge.js';
import { aabb } from '../src/world/kit/layout.js';
import { townPlan } from '../src/world/xxl/towns.js';
import { W } from '../src/curve.js';
import { createCityKit } from '../src/world/kit/city.js';

installDom();
const kit = createCityKit(W);
const fehler = [];
const pruefe = (gut, msg) => { if (!gut) fehler.push(msg); };

// Höhe der Kamera am Horizont. Eine Spalte zählt genau einmal, ob eine Baumkrone
// das Haus dahinter verdeckt oder mehrere Häuser hintereinander stehen.
function bildbreite(plan, links) {
  const q = rollPose(plan.charge.u, 0, {}, links);
  const position = (v) => new Vector3(...v).applyAxisAngle(new Vector3(0, 1, 0), -q.yaw)
    .add(new Vector3(q.x, groundAt(q.x), -q.u));
  const kamera = new PerspectiveCamera(44, 16 / 9, 0.1, 130);
  kamera.position.copy(position(CHARGE_TITLE.pos));
  kamera.lookAt(position(CHARGE_TITLE.look));
  kamera.updateMatrixWorld();
  const { x, y, z } = kamera.position;
  const spalten = new Uint8Array(670); // 32 bis 99 % der Bildbreite
  for (const it of plan.items) {
    if (!it.fp || it.fp.h <= 3 || Math.hypot(it.fp.cx - x, it.fp.cz - z) > 130) continue;
    const [l, r, a, b] = aabb(it.fp);
    if (l < plan.charge.park[1]) continue;
    const werte = [];
    for (const X of [l, r]) for (const Z of [a, b]) {
      const punkt = new Vector3(X, y, Z).applyMatrix4(kamera.matrixWorldInverse);
      // Auch eine Ecke seitlich hinter der Kamera liegt außerhalb des Bildrands.
      punkt.z = Math.min(-0.1, punkt.z);
      werte.push(Math.round(500 * (1 + punkt.applyMatrix4(kamera.projectionMatrix).x)) - 320);
    }
    const von = Math.max(0, Math.min(...werte));
    const bis = Math.min(spalten.length, Math.max(...werte));
    if (bis > von) spalten.fill(1, von, bis);
  }
  return spalten.reduce((s, v) => s + v, 0) / spalten.length;
}

const typisch = {
  Wurzen: 'hinterGruender', Alsfeld: 'hinterBalken', Cochem: 'hinterBalken', 'Lüneburg': 'hinterBackstein',
  Schwangau: 'hinterAlm', 'Los Angeles': 'treePalme',
};
const messen = [];
function pruefeOrt(plan, links = false) {
  const n = plan.place.name;
  const wert = bildbreite(plan, links);
  messen.push(wert);
  pruefe(wert >= 0.55 && wert <= 0.85, n + ': ' + (wert * 100).toFixed(1) + ' % belegt');
  const hof = plan.items.filter((it) => it.ladehof);
  pruefe(hof.length && hof.every((it) => it.tiefe && it.fern && aabb(it.fp)[0] > plan.charge.park[1]), n + ': Ausfahrt nicht frei oder Hof fehlt');
  const haeuser = hof.filter((it) => kit.info(it.name).hinter);
  pruefe(haeuser.length >= 2 && haeuser.every((it) => it.ry === -Math.PI / 2), n + ': keine zwei Fassaden zum Ladepark');
  // (hinter dem Ladepark ist Wiese: Der Baum steht dort ohne Baumscheibe)
  if (typisch[n]) pruefe(hof.some((it) => it.name.replace(/Wiese$/, '') === typisch[n]), n + ': ' + typisch[n] + ' fehlt');
  if (n === 'Frankfurt am Main') pruefe(haeuser.some((it) => it.fp.h > 15), n + ': Hochhaus fehlt');
  const weg = hof.find((it) => it.name === 'gartenPfad');
  const figur = hof.find((it) => kit.info(it.name).kind === 'person');
  pruefe(weg && figur && Math.abs(weg.z - figur.z) < 10 && Math.abs(weg.x - figur.x) < 1.5, n + ': niemand am Weg');
}

for (const id of startList()) {
  const pi = startPlace(id);
  const sec = new Trip({ start: places[pi].node, place: pi, rng: mulberry32(3) }).section;
  pruefeOrt(townPlan(kit, sec));
}
console.log(messen.length + ' Startorte, ' + [Math.min(...messen), messen.reduce((s, w) => s + w, 0) / messen.length,
  Math.max(...messen)].map((w) => (w * 100).toFixed(1) + ' %').join(' / ') + ' (min / Mittel / max)');
// Inseln mit Linksverkehr sind kein Startort. Beim Laden steht der Wagen in der Nachbarbucht.
for (const name of ['London', 'Dublin', 'Tokio']) {
  const p = places.find((ort) => ort.name === name);
  const len = townLen(p.pop);
  const plan = townPlan(kit, { kind: 'stadt', place: p.i, node: p.node, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) });
  pruefe(plan.charge.kind.endsWith('_links'), name + ': falsche Bucht');
  pruefeOrt(plan, true);
}
assert.equal(fehler.length, 0, fehler.length + ' Fehler\n' + fehler.slice(0, 12).join('\n'));

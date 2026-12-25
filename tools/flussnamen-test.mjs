// Flussnamen in Navi und großer Karte. Die Nullstelle ist der unabhängig berechnete Schnitt mit der Straße.
// Auch der Schriftabstand in beiden Richtungen muss auf genau diesem Flussstück beginnen.
import assert from 'node:assert/strict';
import { ctx2d, installDom } from './lib/fakedom.mjs';
import { edges, findPlace, places } from '../src/map/graph.js';
import { edgeWater, townRiverOnMap, waterAlong, zubLine } from '../src/map/crossings.js';
import { waterData } from '../src/map/water.js';
import { kmPerUnit, THEMES, View } from '../src/map/mapview.js';

let fluesse = 0;
let seen = 0;
function pruefe(q) {
  if (q.cls === 3) {
    assert.equal(waterAlong(q, 0), null, 'See ohne Flusslauf');
    seen++;
    return;
  }
  const k = kmPerUnit(q.y);
  const trifft = (p, x, y) => p && Math.hypot(p.x - x, p.y - y) * k < 1e-6;
  assert.ok(trifft(waterAlong(q, 0), q.x, q.y), q.name + ' beginnt nicht an der Brücke');
  const R = waterData().rivers[q.ri].pts;
  for (const dir of [-1, 1]) {
    const j = 2 * (dir === 1 ? q.j + 1 : q.j);
    const dx = R[j] - q.x;
    const dy = R[j + 1] - q.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-10) continue;
    const p = waterAlong(q, dir * len / 2);
    assert.ok(trifft(p, q.x + dx / 2, q.y + dy / 2), q.name + ' falsches Ufer ' + dir);
    assert.ok(dir * (p.dx * dx + p.dy * dy) / len > 0.99999, q.name + ' falsche Schriftrichtung');
  }
  fluesse++;
}

for (const e of edges) for (const q of edgeWater(e.i).list) pruefe(q);
const strassen = fluesse;
for (const [place, p] of places.entries()) {
  for (const back of [false, true]) {
    const z = zubLine({ kind: 'zub', place, node: p.node, back, park: -1 });
    for (const q of z?.list || []) pruefe(q);
  }
}
const zubringer = fluesse - strassen;
for (const place of places.keys()) {
  const ort = townRiverOnMap(place);
  if (ort) pruefe(ort.w);
}
const orte = fluesse - strassen - zubringer;
assert.ok(strassen > 0 && zubringer > 0 && orte > 0 && seen > 0);

// In Köln liegt die erste Schriftposition auf dem Stadtnamen. Der Rhein passt auf die andere Seite der Brücke.
installDom();
const { MapScreen } = await import('../src/ui/mapscreen.js');
const karte = new MapScreen();
const ctx = ctx2d();
const koeln = findPlace('Köln');
const r = townRiverOnMap(koeln).w;
const v = new View().set(r.x, r.y, kmPerUnit(r.y) * 32, 0, 480, 272);
let mitte;
let rhein;
ctx.translate = (x, y) => { mitte = [x, y]; };
ctx.fillText = (text) => { if (text === 'Rhein') rhein = mitte; };
karte.w = v.w;
karte.h = v.h;
karte.ps = 1;
karte.nav = { pose: { x: 0, y: 0, dx: 0, dy: -1 }, rivers: [r], trail: [] };
karte.drawTrip(ctx, v, THEMES.light, false);
assert.ok(rhein && rhein[1] < v.oy && v.oy - rhein[1] < 40, 'Rhein verdeckt Köln oder steht zu weit von der Brücke');

// Derselbe Ausschnitt im Navi mit seinen größeren und unabhängig platzierten Ortsnamen.
const { NaviScreen } = await import('../src/map/navview.js');
const navi = new NaviScreen();
const W = 560;
const H = 452;
navi.view.set(r.x, r.y, v.scale, 0, W, H);
navi.cam.set(W / 2, H / 2, 0, 760);
navi.carY = 0.82;
rhein = undefined;
let stadt;
ctx.fillText = (text) => {
  if (text === 'Rhein') rhein = mitte;
  if (text === 'Köln') stadt = true;
};
navi.drawMapMarks(ctx, { trip: { target: -1 }, rivers: [r] }, {}, THEMES.light, 'light', W, H, null, {});
assert.ok(stadt && rhein && rhein[1] < H / 2 && H / 2 - rhein[1] < 60, 'Navi muss Köln und Rhein getrennt setzen');
console.log(`${strassen} Straßen, ${zubringer} Zubringer, ${orte} Ortsflüsse, ${seen} Seen und Schriftlage in Köln auf Karte und Navi geprüft.`);

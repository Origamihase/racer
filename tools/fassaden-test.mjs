// Baukasten der Stadt, beide Entfernungen. Aufruf: node tools/fassaden-test.mjs
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { Bau, PAL } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { town, landmarks } = createCityKit(W);
const fehler = [];

// Zwei konvexe Flächen schneiden sich, wenn sie auf jeder Kantennormalen überlappen.
// Auch den Rand schräger Streben prüfen. Eine gemeinsame Kante ist erlaubt.
function schnitt(a, b) {
  function getrennt(p, q) {
    return p.some(([x, y], i) => {
      const [u, v] = p[(i + 1) % p.length];
      const proj = ([s, t]) => (u - x) * t - (v - y) * s;
      const l = p.map(proj);
      const r = q.map(proj);
      return Math.min(...l) >= Math.max(...r) - 1e-6 || Math.min(...r) >= Math.max(...l) - 1e-6;
    });
  }
  return !getrennt(a, b) && !getrennt(b, a);
}

// Direkt beim Bau alle regionalen Varianten mitnehmen. In lokalen Wandkoordinaten
// vergleichen, auch wenn die Fenster beim Umschalten auf die Fernform etwas vorrücken.
function fachwerk() {
  const teil = Object.getPrototypeOf(new Bau().G);
  const { quad } = teil;
  const { win } = Bau.prototype;
  const typen = new Set();
  const wand = b => b.m.elements.join(',');
  let balken, fenster;
  try {
    teil.quad = function (a, b, c, d, farbe, opt) {
      if (this === this.bau.G && farbe === PAL.timber) balken.push({ w: wand(this.bau), p: [a, b, c, d] });
      return quad.call(this, a, b, c, d, farbe, opt);
    };
    Bau.prototype.win = function (x, y, w, h, opt) {
      const l = x - w / 2;
      const r = x + w / 2;
      fenster.push({ w: wand(this), p: [[l, y], [r, y], [r, y + h], [l, y + h]] });
      return win.call(this, x, y, w, h, opt);
    };
    for (const name of town.list()) for (const fern of [false, true]) {
      balken = [];
      fenster = [];
      town.geo(name, fern);
      if (!balken.length || !fenster.length) continue;
      typen.add(name);
      const treffer = fenster.filter(f => balken.some(b => b.w === f.w && schnitt(b.p, f.p)));
      if (treffer.length) fehler.push(name + (fern ? ' fern' : ' nah') + ' – Balken in ' + treffer.length + ' Fenstern');
    }
  } finally {
    teil.quad = quad;
    Bau.prototype.win = win;
  }
  assert.ok(typen.has('timberHouse1') && typen.has('timberHouse2') && typen.has('inn') && [...typen].some(t => t.endsWith('@fachwerk')));
  console.log(typen.size + ' Fachwerktypen geprüft');
}

function dreiecke(geo, pruefe) {
  const p = geo.attributes.position;
  const punkt = i => {
    const j = geo.index ? geo.index.getX(i) : i;
    return [p.getX(j), p.getY(j), p.getZ(j)];
  };
  for (let i = 0; i < (geo.index ?? p).count; i += 3) pruefe([punkt(i), punkt(i + 1), punkt(i + 2)]);
}

fachwerk();
// Der Dachreiter steht im First. Alle drei Bogenfenster müssen auf seinen Wänden sitzen.
const rathaus = town.geo('townHall');
const seiten = new Set();
dreiecke(rathaus.gloss, ecken => {
  for (const [x, y, z] of ecken) {
    if (y < 15.6 || y > 17.1) continue;
    const dz = z + rathaus.info.d / 2;
    seiten.add(Math.abs(dz) > 1.03 ? 'frei' : Math.abs(x) > 0.9 ? Math.sign(x) : dz > 0.9 ? 'vorn' : 'innen');
  }
});
if (seiten.size !== 3 || ![1, -1, 'vorn'].every(s => seiten.has(s))) fehler.push('Rathausfenster am Dachreiter – ' + [...seiten]);

for (const fern of [false, true]) {
  // Frauenkirche: Die dunklen Steinfelder dürfen sich keine Fläche mit den Fenstern teilen.
  const kirche = landmarks.geo('frauenkircheDresden', fern).gloss;
  for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    // Modellmaßstab 0,8. Vom Mittelpunkt z = -24 bis zu den Scheiben sind es 21,03.
    const wand = [];
    dreiecke(kirche, ecken => {
      if (ecken.every(([x, y, z]) => y < 27 * 0.8 && Math.abs(x * nx + (z + 24 * 0.8) * nz - 21.03 * 0.8) < 0.001)) {
        wand.push(ecken.map(([x, y, z]) => [x * nz - z * nx, y]));
      }
    });
    assert.ok(wand.length > 10);
    if (wand.some((a, i) => wand.slice(i + 1).some(b => schnitt(a, b)))) {
      fehler.push(`Dresden – überlagerte Fenster an Wand ${nx}/${nz} ${fern ? 'fern' : 'nah'}`);
    }
  }

  // Maison Carrée: Ein waagerechter Schnitt durch die Vorhalle muss sechs
  // voneinander getrennte Säulenschäfte ergeben (Vorlage in plan/ORTE.md).
  const x = [];
  dreiecke(landmarks.geo('platz-Nîmes', fern).fixed, ecken => {
    if (ecken.some(p => p[1] < 8) && ecken.some(p => p[1] >= 8) && ecken.every(p => p[2] > -4 && p[0] < 7)) {
      for (const p of ecken) x.push(p[0]);
    }
  });
  x.sort((a, b) => a - b);
  const n = x.filter((v, i) => !i || v - x[i - 1] > 0.7).length;
  if (n !== 6) fehler.push('Nîmes – ' + n + ' statt sechs Säulen ' + (fern ? 'fern' : 'nah'));
}
assert.equal(fehler.length, 0, fehler.join('\n'));

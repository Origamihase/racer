// Baukasten der Stadt, beide Entfernungen. Aufruf: node tools/fassaden-test.mjs
import assert from 'node:assert/strict';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { atlasUV, Bau, PAL } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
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

// Vom Betrachter aus auf ein Detail schauen. Positive Abstände sind vor
// dem Prüfpunkt, negative dahinter. Nur gleich gerichtete Flächen zählen.
const material = new MeshBasicMaterial();
const mesh = g => new Mesh(g, material);
const strahl = new Raycaster();
function abstand(teile, punkt, normal) {
  strahl.set(punkt.clone().addScaledVector(normal, 0.15), normal.clone().negate());
  const hit = strahl.intersectObjects(teile).find(t => t.face.normal.dot(normal) > 0.999);
  return hit ? 0.15 - hit.distance : -Infinity;
}

// Von oben auf die tatsächlichen Dachflächen schauen. Die oberste zählt, damit
// ein Fenster in einer Gaube nicht gegen das Hauptdach darunter geprüft wird.
function dachkante(g, name, fern) {
  const dach = [g.roof, g.fixed].filter(Boolean).map(mesh);
  const p = g.gloss.attributes.position;
  const oben = new Map();
  // Bei zusammengesetzten Höfen und Häuserzeilen fehlt eine gemeinsame Traufhöhe.
  const abY = (g.info.eaves ?? 0) - 0.6;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < abY) continue;
    const key = x + ',' + z;
    if (!oben.has(key) || y > oben.get(key).y) oben.set(key, new Vector3(x, y, z));
  }
  const ab = new Vector3(0, -1, 0);
  let raus = 0;
  let treffer = 0;
  for (const v of oben.values()) {
    strahl.set(new Vector3(v.x, g.info.h + 1, v.z), ab);
    const hit = strahl.intersectObjects(dach).find(t => t.face.normal.y > 0.1 && t.face.normal.y < 0.9999);
    if (!hit) continue;
    // Nur in der Nähe der Dachhaut messen. Weiter unten liegen z. B.
    // schräge Markisen, auf dem First kann ein Wetterhahn stehen.
    const h = v.y - hit.point.y;
    if (Math.abs(h) > 0.6) continue;
    treffer++;
    raus = Math.max(raus, h);
  }
  if (['shopBakery@sandstein', 'timberHouse1', 'townHouse4@british', 'cottage2@dutch'].includes(name)) {
    assert.ok(treffer, name + ' – keine Prüfpunkte an der Dachkante');
  }
  if (raus > 0.0005) fehler.push(name + (fern ? ' fern' : ' nah') + ' – ' + Math.round(raus * 1000) + ' mm über dem Dach');
}

// Direkt beim Bau alle regionalen Varianten mitnehmen. In lokalen Wandkoordinaten
// vergleichen, auch wenn die Fenster beim Umschalten auf die Fernform etwas vorrücken.
function hausfassaden() {
  const teil = Object.getPrototypeOf(new Bau().G);
  const { quad, rect } = teil;
  const { door } = Bau.prototype;
  const typen = new Set();
  const wand = b => b.m.elements.join(',');
  let balken, fenster, oberlicht;
  let scheiben = 0, tueren = 0, fugen = 0;
  const gleicheEcke = (a, b) => a.every((v, i) => Math.fround(v) === Math.fround(b[i]));
  try {
    teil.quad = function (a, b, c, d, farbe, opt) {
      if (this === this.bau.G && farbe === PAL.timber) balken.push({ w: wand(this.bau), p: [a, b, c, d] });
      return quad.call(this, a, b, c, d, farbe, opt);
    };
    // Nur die Scheiben aus win und winA haben das Merkmal licht (auch bei false).
    // So zählen etwa Eckbretter aus demselben Material nicht als Glas.
    teil.rect = function (x, y, z, w, h, farbe, opt) {
      if (this === this.bau.G && opt?.licht !== undefined) {
        const l = x - w / 2;
        const r = x + w / 2;
        fenster.push({
          w: wand(this.bau), p: [[l, y], [r, y], [r, y + h], [l, y + h]],
          punkt: new Vector3(x, y + h / 2, z).applyMatrix4(this.bau.m),
          normal: new Vector3(0, 0, 1).transformDirection(this.bau.m),
        });
      }
      return rect.call(this, x, y, z, w, h, farbe, opt);
    };
    Bau.prototype.door = function (x, w, h, farbe, opt) {
      // Einen Zentimeter unter der Oberkante des Rahmens über dem Oberlicht.
      if (opt?.light && !this.lod) oberlicht.push(new Vector3(x, (opt.y ?? 0) + h + 0.42 + (opt.fw ?? 0.1) - 0.01, 0).applyMatrix4(this.m));
      return door.call(this, x, w, h, farbe, opt);
    };
    for (const name of town.list()) for (const fern of [false, true]) {
      balken = [];
      fenster = [];
      oberlicht = [];
      const g = town.geo(name, fern);
      if (!g || !fenster.length) continue;
      if (g.info.eaves || balken.length) dachkante(g, name, fern);
      const haus = [g.fixed, g.tint].filter(Boolean).map(mesh);
      scheiben += fenster.length;
      if (fenster.some(f => abstand(haus, f.punkt, f.normal) >= -0.0005)) fehler.push(name + ' – Wand vor Scheibe ' + (fern ? 'fern' : 'nah'));
      for (const punkt of oberlicht) {
        const n = new Vector3(0, 0, 1);
        const rahmen = abstand([mesh(g.gloss)], punkt, n);
        if (abstand(haus, punkt, n) >= rahmen - 0.0005) fehler.push(name + ' – Gesims im Türrahmen');
        tueren++;
      }
      if (!balken.length) continue;
      typen.add(name);
      // Durchgehende waagerechte Balken ober- und unterhalb einer Fuge
      // brauchen dieselben Eckpunkte, auch an der Schwelle des Giebels.
      const riegel = balken.filter(({ p: [a, b] }) => a[1] === b[1] && a[0] < 0 && b[0] > 0);
      for (const { w, p: [a, b] } of riegel) {
        const unten = riegel.find(r => r.w === w && Math.abs(r.p[2][1] - a[1]) < 1e-6);
        if (!unten) continue;
        fugen++;
        if (!gleicheEcke(a, unten.p[3]) || !gleicheEcke(b, unten.p[2])) {
          fehler.push(name + (fern ? ' fern' : ' nah') + ' – versetzte Balkenkanten auf ' + a[1].toFixed(2) + ' m Höhe');
        }
      }
      const treffer = fenster.filter(f => balken.some(b => b.w === f.w && schnitt(b.p, f.p)));
      if (treffer.length) fehler.push(name + (fern ? ' fern' : ' nah') + ' – Balken in ' + treffer.length + ' Fenstern');
    }
  } finally {
    teil.quad = quad;
    teil.rect = rect;
    Bau.prototype.door = door;
  }
  assert.ok(typen.has('timberHouse1') && typen.has('timberHouse2') && typen.has('inn') && [...typen].some(t => t.endsWith('@fachwerk')));
  assert.ok(scheiben && tueren && fugen);
  console.log(typen.size + ' Fachwerktypen, ' + fugen + ' Balkenfugen, ' + scheiben + ' Scheiben und ' + tueren + ' Oberlichter geprüft');
}

function dreiecke(geo, pruefe) {
  const p = geo.attributes.position;
  const punkt = i => {
    const j = geo.index ? geo.index.getX(i) : i;
    return [p.getX(j), p.getY(j), p.getZ(j)];
  };
  for (let i = 0; i < (geo.index ?? p).count; i += 3) pruefe([punkt(i), punkt(i + 1), punkt(i + 2)]);
}

hausfassaden();
// Die beschriftete Fläche am fertigen Haus über ihr Feld im Atlas finden.
// Auch den unteren Rand aus Fahrerhöhe prüfen, den ein Vordach von vorn frei lässt.
function tafel(name, feld, fern, seite = 1) {
  const g = town.geo(name, fern);
  const teile = [g.gloss, g.tint, g.fixed, g.roof].filter(Boolean).map(mesh);
  const { position, normal, uv } = g.gloss.attributes;
  const [u, v, bisU, bisV] = atlasUV(feld);
  const ecken = [], rest = [];
  for (let i = 0; i < position.count; i++) {
    const aufschrift = normal.getZ(i) * seite > 0.99 && uv.getX(i) >= u && uv.getX(i) <= bisU && uv.getY(i) >= v && uv.getY(i) <= bisV;
    (aufschrift ? ecken : rest).push(new Vector3().fromBufferAttribute(position, i));
  }
  const ort = name + ' ' + feld + (fern ? ' fern' : ' nah') + (seite < 0 ? ' hinten' : '');
  assert.ok(ecken.length >= 4, ort + ' fehlt');
  // Bei offenen Kästen bildet das Schild selbst den Deckel. Zwischen seinen
  // Ecken und den Seitenwänden darf kein Spalt zum Himmel bleiben.
  if (['s:hotel', 's:kaufhaus', 'y:bus'].includes(feld) && ecken.some(p => !rest.some(q => q.equals(p)))) {
    fehler.push(ort + ' – Schild schließt den Kasten nicht');
  }
  const box = new Box3().setFromPoints(ecken);
  const mitte = box.getCenter(new Vector3());
  const rechts = STREET.curbR + STREET.pave - STREET.eye;
  const links = STREET.eye - STREET.curbL + STREET.pave;
  for (const d of [0, rechts, links]) {
    const verdeckt = (u, v) => {
      const ziel = new Vector3().lerpVectors(box.min, box.max, u);
      ziel.y = box.min.y + v * (box.max.y - box.min.y);
      const auge = d ? new Vector3(mitte.x, STREET.eyeY, seite * d) : ziel.clone().add(new Vector3(0, 0, seite * 5));
      strahl.set(auge, ziel.clone().sub(auge).normalize());
      const hit = strahl.intersectObjects(teile)[0];
      return !hit || hit.point.distanceTo(ziel) > 0.002;
    };
    if ([0.02, 0.2, 0.5, 0.8, 0.98].some(x => [0.01, 0.25, 0.5, 0.75, 0.99].some(y => verdeckt(x, y)))) {
      fehler.push(ort + ' – verdeckt ' + (d ? 'aus ' + d.toFixed(1) + ' m' : 'von vorn'));
    }
  }
}
for (const fern of [false, true]) {
  tafel('fireStation', 's:feuerwehr', fern);
  tafel('townHall', 's:rathaus', fern);
  tafel('marketHall', 's:markthalle', fern);
  tafel('chargePark', 's:cafe', fern);
  tafel('cinema', 's:kino', fern);
  tafel('hotel', 'hotel', fern);
  tafel('hotel', 's:hotel', fern);
  tafel('deptStore', 's:kaufhaus', fern);
  tafel('busShelter', 'y:bus', fern);
  tafel('busShelter', 'y:bus', fern, -1);
}

// Laubengang vor der zurückgesetzten Fassade. Der Gehweg läuft unter ihm weiter.
for (const fern of [false, true]) {
  const laube = town.geo('shopBakery@laube', fern);
  const boden = abstand([mesh(laube.fixed)], new Vector3(0.15, STREET.top, -0.3), new Vector3(0, 1, 0));
  if (boden <= 0.001) fehler.push('Laubengang auf Gehweghöhe');

  // Augsburger Rathaus. Blick auf die Mitte des Adlers im Dreiecksgiebel.
  const augsburg = landmarks.geo('augsburgerRathaus', fern);
  const n = new Vector3(0, 0, 1);
  const punkt = new Vector3(7, 37, -0.9).multiplyScalar(0.85);
  if (abstand([mesh(augsburg.gloss)], punkt, n) <= abstand([mesh(augsburg.fixed)], punkt, n) + 0.001) fehler.push('Adler in Giebelwand');
}
// Fenster am Tambour unter der Kuppel der Frauenkirche.
const dresden = landmarks.geo('frauenkircheDresden');
const glas = mesh(dresden.gloss);
const trommel = mesh(dresden.fixed);
for (let i = 0; i < 12; i++) {
  const a = (4 * i + 1) * Math.PI / 24;
  const n = new Vector3(Math.sin(a), 0, Math.cos(a));
  const punkt = new Vector3(0, 33, -24).addScaledVector(n, 13.5).multiplyScalar(0.8);
  if (abstand([glas], punkt, n) <= abstand([trommel], punkt, n)) fehler.push('Verdecktes Fenster am Tambour ' + i);
}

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

// Vom Platz aus die wirklich sichtbare Wand messen. Ein Innenhof hinter der ersten Wand
// zählt nicht. Daraufgemalte Rechtecke allein gliedern dagegen keine freiliegende Fassade.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
import { flaechen, gesetzt } from './lib/ebenen.mjs';

installDom();
const { W, QUADER, GROSS, weichheit, istAngestrahlt } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const kit = createCityKit(W).landmarks;

// Orthogonal von jeder Seite, alle 20 cm. Der kleine Versatz vermeidet die Kanten auf ganzen Metern.
function sichtbar(tris) {
  const d = 5, w = 600, h = 400;
  const tiefe = new Float64Array(w * h).fill(-Infinity);
  const wand = new Uint8Array(w * h), doppelt = new Uint8Array(w * h);
  for (const { p, n } of tris) {
    if (n[2] < 1e-6) continue;
    const [a, b, c] = p.map(([x, y, z]) => [x * d + w / 2 - 0.337, y * d - 0.431, z]);
    const q = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    const x0 = Math.ceil(Math.min(a[0], b[0], c[0])), x1 = Math.floor(Math.max(a[0], b[0], c[0]));
    const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))), y1 = Math.floor(Math.max(a[1], b[1], c[1]));
    assert.ok(x0 >= 0 && x1 < w && y1 < h, 'Bauwerk ragt aus dem Messraster');
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / q;
      const v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / q;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const i = y * w + x, z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
      if (Math.abs(z - tiefe[i]) < 0.0003) doppelt[i] = 1;
      else if (z > tiefe[i]) doppelt[i] = 0;
      if (z > tiefe[i]) {
        tiefe[i] = z;
        wand[i] = n[2] > 0.9999;
      }
    }
  }
  // Größtes Rechteck ohne nennenswerten Vorsprung. Für jede rechte obere Ecke die
  // gleich tiefen Spalten nach links ablaufen. Die kürzeste Säule bestimmt die Höhe.
  const spalten = new Int32Array(w);
  let groesste = 0, gleich = 0, gesamt = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!wand[i]) {
      spalten[x] = 0;
      continue;
    }
    gleich += doppelt[i];
    gesamt++;
    spalten[x] = 1 + (wand[i - w] && Math.abs(tiefe[i - w] - tiefe[i]) < 0.06 ? spalten[x] : 0);
    let hoehe = spalten[x];
    for (let j = x; j >= 0 && spalten[j] && Math.abs(tiefe[i] - tiefe[y * w + j]) < 0.06; j--) {
      hoehe = Math.min(hoehe, spalten[j]);
      groesste = Math.max(groesste, hoehe * (x - j + 1));
    }
  }
  return { frei: groesste / (d * d), gleich: gleich / (d * d), gesamt: gesamt / (d * d) };
}

for (const fern of [false, true]) {
  const geo = kit.geo('neuesRathaus', fern), t = flaechen(geo);
  const form = fern ? 'fern' : 'nah';
  const f = geo.fixed.attributes.cwForm;
  let stein = 0;
  for (let i = 0; i < f.count; i++) {
    if (weichheit(f.getX(i)) === QUADER + GROSS && istAngestrahlt(f.getX(i))) stein++;
  }
  assert.ok(stein > 900, form + ' ohne angestrahltes Quadermauerwerk');
  // Vom Teich sah man früher die Eingänge. Alle drei Portale gehören auf die Nordseite.
  const glas = geo.gloss.attributes.position;
  const portale = new Set();
  for (let i = 0; i < glas.count; i++) {
    const x = glas.getX(i) / 0.72;
    if (Math.abs(x) > 15 || glas.getY(i) > 1) continue;
    assert.ok(glas.getZ(i) < -53 * 0.72, form + ' hat ein Portal am Teich');
    portale.add(Math.round(x / 10.5));
  }
  assert.deepEqual(portale, new Set([-1, 0, 1]), form + ' ohne drei Portale');
  // Die Hauptachse liegt bei -53 m, das Gebäude ist im Baukasten auf 72 % verkleinert.
  const mitte = gesetzt(t, { z: 53 * 0.72 });
  for (const [seite, ry] of [['Teich', 0], ['Nord', Math.PI], ['West', -Math.PI / 2], ['Ost', Math.PI / 2]]) {
    const { frei, gleich, gesamt } = sichtbar(gesetzt(mitte, { ry }));
    const wo = 'Neues Rathaus ' + form + ', ' + seite;
    console.log(wo, gesamt, 'm² Wand, größte glatte Fläche', frei, 'm², doppelt', gleich, 'm²');
    assert.ok(gesamt > 650, wo + ' fehlt');
    assert.equal(gleich, 0, wo + ' hat übereinanderliegende Flächen');
    // In der Ferne nur die Farbe der Gesimse. Hier bleiben die großen Vorsprünge der Flügel.
    assert.ok(frei <= (fern ? 490 : 90), wo + ' ist zu glatt');
  }
  assert.ok(t.length <= (fern ? 2500 : 6500), form + ' hat ' + t.length + ' Dreiecke');
}

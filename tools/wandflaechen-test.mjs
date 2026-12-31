// Vom Platz aus die wirklich sichtbare Wand messen. Ein Innenhof hinter der ersten Wand
// zählt nicht. Daraufgemalte Rechtecke allein gliedern dagegen keine freiliegende Fassade.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
import { blick, flaechen, flimmern, gesetzt } from './lib/ebenen.mjs';

installDom();
const { strahl } = await import('./lib/stehwagen.mjs');
const { W, QUADER, GROSS, BACKSTEIN, weichheit, istAngestrahlt } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const kit = createCityKit(W).landmarks;

// Orthogonal von jeder Seite, alle 20 cm. Der kleine Versatz vermeidet die Kanten auf ganzen Metern.
function sichtbar(tris, bis = Infinity, d = 5) {
  const w = 700, h = 600;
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
  let groesste = 0, unten = 0, gleich = 0, gesamt = 0;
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
    if (y + 0.431 < bis * d) unten = groesste;
  }
  return { unten: unten / (d * d), frei: groesste / (d * d), gleich: gleich / (d * d), gesamt: gesamt / (d * d) };
}

// Kleine Kreuzungen gehen im 20-cm-Raster unter. Die Bauteile hier einzeln prüfen,
// auch wenn beide Flächen dieselbe Farbe haben und man das Flimmern kaum sieht.
const { createSchlossKit, landmarkFor } = await import('../src/world/kit/landmarks.js');
const { places } = await import('../src/map/graph.js');
const { Bau, atlasUV, release } = await import('../src/world/kit/citycore.js');

// Dasselbe Modell in mehreren Orten. Fenster und Dach prüfen, bevor der Ort beide Fassungen freigibt.
const waende = new Map();
for (const ort of places.filter((p) => landmarkFor(p).some((it) => it.name === 'schloss'))) {
  const name = ort.key ?? ort.name;
  const bausatz = createSchlossKit(W, name);
  const stuecke = [];
  for (const far of [false, true]) {
    const bau = name + (far ? ' fern' : ' nah');
    stuecke.push(bausatz.build('schloss', { far }));
    const t = flaechen(bausatz.geo('schloss', far));
    const uhr = strahl(t, [0, 21.1, -20], [0, 0, -1]);
    const dach = strahl(t, [0, 26, -32], [0, -1, 0]);
    const wand = t.find(({ p, n }) => n[2] > 0.99 && p.every((v) => Math.abs(v[2] + 26) < 0.001 && Math.abs(v[0]) === 15));
    assert.equal(uhr < 6, name === 'Mannheim', bau + ' Uhrenaufsatz');
    assert.ok(dach < 5, bau + ' offenes Dach über dem Mittelbau');
    assert.ok(wand, bau + ' Wand fehlt');
    const farbe = [...wand.c.slice(0, 3)];
    if (far) assert.deepEqual(farbe, waende.get(name), bau + ' wechselt die Farbe');
    else waende.set(name, farbe);
  }
  for (const teil of stuecke) release(teil);
  for (const far of [false, true]) assert.ok(!bausatz.built('schloss', far), name + ' bleibt im Cache');
}
for (const [name, farbe] of waende) {
  if (!['Mannheim', 'Hanau', 'Darmstadt'].includes(name)) assert.notDeepEqual(farbe, waende.get('Mannheim'), name + ' trägt noch Mannheimer Putz');
}
assert.ok(waende.get('Münster')[0] > 3 * waende.get('Münster')[1], 'Münster braucht roten Backstein');
assert.ok(waende.get('Celle').every((c) => c > 0.5), 'Celle braucht weißen Putz');

const { archWin } = await import('../src/world/kit/haus-bau.js');
const { goldDial, baroqueHelm } = await import('../src/world/kit/wahrzeichen-berlin-bis-hannover.js');
for (const [name, bauen] of [
  ['Fenstersprossen', (b) => archWin(b, 0, 0.5, 2.4, 3.6)],
  ['Uhrzeiger', (b) => goldDial(b, 0, 2, 1.15, 0xcaa840, 0x120f08)],
]) {
  const b = new Bau({ lod: 0 });
  bauen(b);
  const { gleich, gesamt } = sichtbar(flaechen({ gloss: b.G.geometry() }), Infinity, 100);
  assert.ok(gesamt > 1, name + ' fehlen');
  assert.equal(gleich, 0, name + ' liegen übereinander');
}
for (const lod of [0, 1]) {
  const b = new Bau({ lod });
  baroqueHelm(b, 0, 0, 0, 1, { roof: 0x524842, gold: 0xcaa840, deep: 0x120f08, light: 0xd9c699 });
  const kreuz = flaechen({ fixed: b.F.geometry() }).filter((t) => t.p.every((p) => p[1] > 18.9));
  const { gleich, gesamt } = sichtbar(kreuz, Infinity, 20);
  assert.ok(gesamt > 0.5, 'Turmkreuz fehlt');
  assert.equal(gleich, 0, 'Am Turmkreuz liegen die Balken in derselben Ebene');
}

// Zwischen dem Turmschaft und dem etwas größeren Gesims darf man von unten
// nicht durchsehen. Je ein Strahl in die Mitte jeder Seite, knapp unter dem Ring.
function unterseite(t, bau, x, y, z, r, seg, faktor) {
  const unten = t.filter(({ n }) => n[1] < -0.9999);
  const radius = r * Math.cos(Math.PI / seg);
  for (let i = 0; i < seg; i++) {
    const a = 2 * (i + 0.5) * Math.PI / seg;
    const o = [x + radius * Math.sin(a), y - 0.02, z + radius * Math.cos(a)].map((q) => q * faktor);
    assert.ok(strahl(unten, o, [0, 1, 0]) < 0.025, bau + ' offen unter dem Gesims bei ' + [x, y, z] + ', Seite ' + i);
  }
}

// Jede Figur muss vom Sockel bis zum Kopf zusammenhängen. Die alten Spalten
// zwischen den Teilen waren 2,7 bis 9 cm breit.
function standbild(t, bau, x, fuss, kopf, z, faktor) {
  for (let y = fuss; y < kopf; y += 0.02) {
    const von = [x * faktor, y * faktor, (z + 1) * faktor];
    assert.ok(strahl(t, von, [0, 0, -1]) < faktor, bau + ' Figur fehlt oder unterbrochen bei ' + [x, y, z]);
  }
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
  // Die drei Portale am Trammplatz liegen auf der verdeckten Nordseite.
  // Weder dort noch auf der Teichseite sollen Türen im Erdgeschoss auftauchen.
  for (const { p, g } of t) if (g) for (const [x, y] of p) {
    assert.ok(Math.abs(x) > 15 * 0.72 || y > 1, form + ' hat ein Portal am Mittelbau');
  }
  pruefeRueckseite(t, form + ' Neues Rathaus', fern ? 92 : 305);
  for (const x of [-13.2, 13.2]) for (const z of [-66.2, -39.8]) {
    unterseite(t, form + ' Neues Rathaus', x, 45, z, 2.4, fern ? 6 : 8, 0.72);
  }
  // Südansicht vom Maschteich. Neben dem Saal je ein quadratischer Turm,
  // darüber verjüngt sich das Kupferdach bis zur Laterne. Der äußere Giebel liegt tiefer.
  for (const s of [-1, 1]) {
    const tiefe = (x, y) => strahl(t, [s * x * 0.72, y * 0.72, 0], [0, 0, -1]) / 0.72;
    const spitze = strahl(t, [s * 42 * 0.72, 80 * 0.72, -24 * 0.72], [0, -1, 0]) / 0.72;
    assert.ok(spitze > 5 && spitze < 12, form + ' Höhe des Südturms ' + s);
    for (const dx of [-4, 4]) assert.ok(tiefe(42 + dx, 38) < 21, form + ' schmaler Turmschaft ' + [s, dx]);
    assert.ok(tiefe(42, 51) < tiefe(42, 58) && tiefe(42, 61) < 25, form + ' Dach und Laterne am Südturm ' + s);
    assert.ok(tiefe(55.5, 33) < 22 && tiefe(55.5, 41) > 40, form + ' Giebel neben dem Turm ' + s);
  }
  // Vom Maschteich endet die große Kupferfläche schon unter der
  // zweigeschossigen Laterne. Die hat unten einen breiteren Umgang.
  const kuppel = (x, y) => strahl(t, [x * 0.72, y * 0.72, 0], [0, 0, -1]) / 0.72;
  assert.ok(kuppel(7, 64) < 53 && kuppel(6, 74) === Infinity, form + ' Höhe der großen Kuppel');
  assert.ok(kuppel(3.6, 74) < 53 && kuppel(3.6, 83) === Infinity && kuppel(2, 83) < 53, form + ' Abstufung der Laterne');
  // Die Hauptachse liegt bei -53 m, das Gebäude ist im Baukasten auf 72 % verkleinert.
  const mitte = gesetzt(t, { z: 53 * 0.72 });
  for (const [seite, ry] of [['Teich', 0], ['Nord', Math.PI], ['West', -Math.PI / 2], ['Ost', Math.PI / 2]]) {
    const { frei, gleich, gesamt } = sichtbar(gesetzt(mitte, { ry }));
    const wo = 'Neues Rathaus ' + form + ', ' + seite;
    console.log(wo, gesamt, 'm² Wand, größte glatte Fläche', frei, 'm², doppelt', gleich, 'm²');
    assert.ok(gesamt > 650, wo + ' fehlt');
    assert.equal(gleich, 0, wo + ' hat übereinanderliegende Flächen');
    // Die geschlossene Nordseite ist vom Platz aus verdeckt. In der Ferne bleiben die Vorsprünge der Flügel.
    if (seite !== 'Nord') assert.ok(frei <= (fern ? 490 : 90), wo + ' ist zu glatt');
  }
  assert.ok(t.length <= (fern ? 2279 : 6380), form + ' hat ' + t.length + ' Dreiecke'); // (nah mit der Unterseite der Dächer, Bau.dach)
}

// Die Straße liegt vor dem Modell. Gerade nach hinten gerichtete Scheiben an
// den folgenden Bauten sind selbst im seitlichen Blick der Drohne verdeckt.
// Schräge Chorfenster können dagegen in der Anfahrt sichtbar werden.
// Maximal so viele kleine Dreiecke (< 1,5 m²) hinten in der Nah- und Fernform.
const rueckseite = {
  fuldaerDom: [42, 0], kurhaus: [40, 20], bremerRathaus: [96, 0], michel: [54, 0],
  magdeburgerDom: [68, 20], freiburgerMuenster: [72, 24], mainzerDom: [60, 26],
  frauenkirche: [56, 10], schloss: [0, 0],
};
function pruefeRueckseite(t, bau, grenze, rahmen = 0) {
  const tiefe = t.map(({ p }) => (p[0][2] + p[1][2] + p[2][2]) / 3);
  const hinten = Math.min(...tiefe) * 0.65 + Math.max(...tiefe) * 0.35;
  let klein = 0;
  for (const [i, { n, p, g }] of t.entries()) {
    if (n[2] >= -0.7) continue;
    if (g && n[2] <= -0.9999) {
      // Die Schmalkanten der seitlichen Bogenfenster in Bremen und Hamburg
      // sind bis zu sieben Zentimeter tief und bleiben erhalten.
      const x = p.map((v) => v[0]);
      assert.ok(Math.max(...x) - Math.min(...x) < rahmen, bau + ' mit Glas auf der verdeckten Rückwand');
    }
    if (tiefe[i] >= hinten) continue;
    const [a, b, c] = p;
    // Halber Betrag des Kreuzprodukts. n ist die Einheitsnormale der Fläche.
    const fl = Math.abs(((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (2 * n[2]));
    if (fl < 1.5) klein++;
  }
  assert.ok(klein <= grenze, bau + ': ' + klein + ' kleine Dreiecke auf der Rückseite');
}

// Am Michel zusätzlich bis zur Traufe messen. Der hohe Turm verdeckt sonst im
// Messwert einen Rückfall am Langhaus. Höhen und Flächen im Maßstab des Spiels.
const bauten = [
  // Name, Mauerwerk, Mindestfläche pro Ansicht, größte glatte Fläche vorn, seitlich, hinten, Dreiecke (nah mit der Unterseite der
  // Dächer, Bau.dach)
  ['fuldaerDom', QUADER, 1000, [60, 90, 285], [150, 240, 285], [5930, 3116]],
  ['kurhaus', QUADER, 250, [65, 70, null], [260, 190, null], [2775, 909]],
  ['bremerRathaus', BACKSTEIN, 270, [160, 75, 620], [185, 135, 620], [3015, 1259]],
  ['michel', BACKSTEIN, 1400, [210, 210, null], [210, 210, null], [5556, 1682]],
  ['magdeburgerDom', QUADER + GROSS, 480, [155, 245, 140], [155, 245, 140], [2700, 1250]],
  ['freiburgerMuenster', QUADER + GROSS, 510, [125, 185, 100], [125, 190, 100], [3700, 1200]],
  ['mainzerDom', QUADER + GROSS, 440, [220, 180, null], [220, 180, null], [3055, 1550]],
  ['frauenkirche', BACKSTEIN, 75, [180, 120, 35], [185, 205, 35], [2800, 1450]],
  ['schloss', null, 300, [285, 165, null], [285, 165, null], [2550, 1200]],
];
for (const [name, material, mindestens, nah, weit, budget] of bauten) for (const fern of [false, true]) {
  const geo = kit.geo(name, fern), t = flaechen(geo);
  const bau = name + (fern ? ' fern' : ' nah');
  const rahmen = name === 'michel' || name === 'bremerRathaus' ? 0.071 : 0;
  pruefeRueckseite(t, bau, rueckseite[name][fern ? 1 : 0], rahmen);
  // Das gemeinsame Schlossmodell hat Putz statt offenem Mauerwerk.
  if (material !== null) {
    const f = geo.fixed.attributes.cwForm;
    let stein = 0;
    for (let i = 0; i < f.count; i++) {
      if (weichheit(f.getX(i)) === material && istAngestrahlt(f.getX(i))) stein++;
    }
    assert.ok(stein > 0, bau + ' ohne angestrahltes Mauerwerk');
  }
  assert.ok(t.length <= budget[fern ? 1 : 0], bau + ' hat ' + t.length + ' Dreiecke');
  if (name === 'bremerRathaus') {
    // Auf dem Foto von 2026 ist nur der schmale First grün, die Dachhaut dunkel.
    const dach = t.filter(({ p, n }) => n[1] > 0.5 && p.every(([, y, z]) => y >= 15 && z < -11) && p.some(([, y]) => y >= 24) && p.some(([, y]) => y < 16));
    assert.ok(dach.length >= 4 && dach.every(({ c }) => c[0] > c[1] && c[1] < 0.25), bau + ' Dachfarbe');
    if (!fern) {
      const first = t.filter(({ c }) => c[1] > c[0]);
      for (const s of [-1, 1]) {
        assert.ok(strahl(first, [s * 9, 26, -20.5], [0, -1, 0]) < 1, bau + ' grüner First fehlt');
        assert.ok(strahl(t, [s * 8, 16.25, -10], [0, 0, -1]) < 2, bau + ' Geländer am Dach fehlt');
      }
    }
  }
  if (name === 'bremerRathaus' && !fern) {
    // Durchgehendes Steinband mit elf Reliefs, ohne aufgesetzte Rauten.
    // Vom Rand der Laube aus messen, damit der Roland den Blick nicht verstellt.
    for (let i = -5; i <= 5; i++) {
      const weg = (dx) => strahl(t, [i * 3.78 + dx, 5.58, -8.7], [0, 0, -1]);
      const mitte = weg(0);
      assert.ok(mitte < weg(1.81) && weg(1.81) < 0.29 && Math.abs(mitte - weg(1)) < 0.001, bau + ' Steinband über Bogen ' + (i + 6));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      standbild(t, bau, s * (8.95 + 3.78 * i), 6.81, 10.1, -11.57, 1);
    }
  }
  if (name === 'kurhaus') {
    if (!fern) {
      const [u0, v0, u1, v1] = atlasUV('s:kurhaus');
      const { uv } = geo.gloss.attributes;
      let schrift = 0;
      for (let i = 0; i < uv.count; i++) {
        if (uv.getX(i) >= u0 && uv.getX(i) <= u1 && uv.getY(i) >= v0 && uv.getY(i) <= v1) schrift++;
      }
      assert.equal(schrift, 6, bau + ' Inschrift am Portikus');
      // Die Tafel soll sich nicht durch eine andere Farbe oder ein anderes Material abzeichnen.
      const fries = t.filter(({ g, p }) => g && p.every(([, y, z]) => Math.abs(z + 2.46 * 0.62) < 0.001 && y > 18.5 * 0.62 && y < 20.5 * 0.62));
      for (const x of [-15, 0, 15]) {
        assert.ok(strahl(fries, [x * 0.62, 19.5 * 0.62, 0], [0, 0, -1]) < 1.53, bau + ' Fries endet vor ' + x);
      }
      for (const f of fries) assert.deepEqual(f.c, fries[0].c, bau + ' Farbwechsel hinter der Inschrift');
      assert.ok(strahl(t, [0, 23 * 0.62, 0], [0, 0, -1]) < 1.5, bau + ' Wappen im Giebel');
      for (const s of [-1, 1]) {
        assert.ok(strahl(t, [s * 22 * 0.62, 12 * 0.62, 0], [0, 0, -1]) > 6.17, bau + ' Relief auf der Gebäudekante');
      }
      for (const s of [-1, 1]) for (let i = 1; i < 6; i++) {
        const x = s * (22 + i * 5.6);
        assert.ok(strahl(t, [x * 0.62, 12 * 0.62, 0], [0, 0, -1]) < 6.14, bau + ' rundes Relief bei ' + x);
      }
    }
    // Die seitlichen Rahmen der hohen Fenster liegen in einer Ebene vor der Wand.
    if (!fern) for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const x = s * (19.2 + i * 5.6);
      const weg = (dx, y) => strahl(t, [(x + dx) * 0.62, y * 0.62, 0], [0, 0, -1]);
      for (const seite of [-1, 1]) {
        const rand = weg(seite * 1.41, 3.2);
        assert.ok(rand < weg(seite, 3.2) && Math.abs(rand - weg(seite * 1.55, 3.2)) < 0.001, bau + ' schräger oder fehlender Rahmen bei ' + [x, seite]);
        assert.ok(weg(seite, 1.28) < rand, bau + ' Gesims fehlt bei ' + x);
      }
    }
    // Alle fünf Auftritte bis zum Podest. Früher ragte das Podest 1,83 m über die letzte Stufe hinaus.
    for (const x of [-12, 0, 12]) {
      let vorher;
      for (let i = 0; i <= 5; i++) {
        const d = strahl(t, [x * 0.62, (i + 0.5) * 2.35 / 6 * 0.62, 0], [0, 0, -1]);
        assert.ok(Number.isFinite(d) && (!i || d - vorher > 0.24 && d - vorher < 0.29), bau + ' Freitreppe bei ' + [x, i]);
        vorher = d;
      }
    }
    // In der Fernform ersetzt eine geschlossene Brüstung die Stützen.
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
      const o = [(s * 36 - 13 + 2.2 * i) * 0.62, 16.9 * 0.62, -8 * 0.62];
      assert.ok(strahl(t, o, [0, 0, -1]) < 1.3, bau + ' schwebende Brüstung bei ' + [s, i]);
    }
  }
  if (name === 'fuldaerDom') {
    const dunkel = t.filter((q) => q.g === 1 && q.c[0] < 0.3);
    for (const x of [-13.55, 13.55]) for (const y of [2.4, 7.1]) {
      const von = [x * 0.9, y * 0.9, 0];
      assert.ok(strahl(dunkel, von, [0, 0, -1]) < 0.72, bau + ' Seitentür oder Rundfenster fehlt bei ' + [x, y]);
    }
    // Wie auf der Frontaufnahme liegen die drei Öffnungen jeder Seite direkt im Stein.
    for (const x of [-10.4, 10.4]) for (const y of [13.65, 16.4, 19.15]) {
      const weg = (teile, dx, dy) => strahl(teile, [(x + dx) * 0.9, (y + dy) * 0.9, 0], [0, 0, -1]);
      const loch = weg(dunkel, 0, 0);
      assert.ok(loch < 0.72 && loch === weg(t, 0, 0), bau + ' Öffnung fehlt bei ' + [x, y]);
      for (const s of [-1, 1]) {
        assert.ok(Math.abs(weg(t, s * 0.5, 0) - 0.72) < 0.001 && Math.abs(weg(t, 0, s * 0.54) - 0.72) < 0.001, bau + ' Rahmen bei ' + [x, y, s]);
      }
    }
    unterseite(t, bau, 0, 33.6, -50, 8.9, fern ? 10 : 16, 0.9);
    unterseite(t, bau, 0, 46.2, -50, 2.2, fern ? 6 : 8, 0.9);
    standbild(t, bau, 0, 33.49, 36, -1.1, 0.9);
    if (!fern) for (const x of [-3.7, 3.7]) standbild(t, bau, x, 13.39, 17.1, -0.51, 0.9);
    // Am hinteren Giebel ragte die Wand 9 cm aus dem Dach. Vom Chor aus
    // müssen wir die Dachkante vor der darunterliegenden Wand treffen.
    for (const x of [-14, -11, 11, 14]) {
      const y = 33 - 11 * Math.abs(x) / 16;
      const weg = (h) => strahl(t, [x * 0.9, h * 0.9, -100], [0, 0, 1]);
      const wand = weg(y - 1), dach = weg(y + 0.04);
      assert.ok(Number.isFinite(wand) && dach < wand - 0.05, bau + ' ohne Dachüberstand am Giebel bei x = ' + x);
    }
  }
  if (name === 'michel' && !fern) {
    // Die Fahne über der Kugel verschwand beim Blick von hinten.
    for (const s of [-1, 1]) {
      const o = [-22.45 * 0.85, 129.76 * 0.85, -25 * 0.85 + s];
      const weg = strahl(t.filter((v) => s * v.n[2] > 0.99), o, [0, 0, -s]);
      assert.ok(Math.abs(weg - 1) < 0.05, bau + ' Wetterfahne fehlt auf Seite ' + s);
    }
    // Von Westen auf die Figur zu Füßen des Engels. Der rechte Flügel ragt über die liegende Figur hinaus.
    const bronze = t.filter(({ c }) => c[1] > c[0] * 1.4 && c[1] > c[2]);
    for (const [x, y] of [[-0.58, 10.74], [1.32, 11.48]]) {
      const abstand = strahl(bronze, [-34, y * 0.85, (-25 + x) * 0.85], [1, 0, 0]);
      assert.ok(abstand < 2.45, bau + ' Figur auf dem Sockel fehlt bei ' + [x, y]);
    }
    // Kopf und beide Unterarme müssen VOR der Sockelkante sichtbar sein.
    for (const [x, y] of [[-0.58, 10.56], [-1.17, 10.38], [1.17, 10.38]]) {
      const o = [-34, y * 0.85, (-25 + x) * 0.85];
      const vorn = strahl(bronze, o, [1, 0, 0]);
      assert.ok(vorn < 1.86 && vorn === strahl(t, o, [1, 0, 0]), bau + ' Figur im Sockel bei ' + [x, y]);
    }
  }
  if (name === 'freiburgerMuenster') {
    // Nur im Süden gibt es drei offene Bögen. Im Norden steht ein einzelnes Portal.
    for (const s of [-1, 1]) for (const x of [-3, 0, 3]) {
      const o = [s * 20, 2.5 * 0.85, (-72.5 + x) * 0.85];
      const tor = strahl(t.filter((v) => v.g), o, [-s, 0, 0]);
      assert.equal(tor < 20 - 18 * 0.85, s === 1 || x === 0, bau + ' falsche Toröffnung ' + [s, x]);
    }
    for (const s of [-1, 1]) for (const x of [-2.7, 0, 2.7]) {
      const o = [s * 20, 10 * 0.85, (-72.5 + x) * 0.85];
      const scheibe = strahl(t.filter((v) => v.g), o, [-s, 0, 0]);
      const wand = strahl(t.filter((v) => !v.g), o, [-s, 0, 0]);
      assert.equal(scheibe < wand, s < 0 || x !== 0, bau + ' Fenster unter der Rose ' + [s, x]);
      if (s > 0 && x === 0) assert.ok(wand < 20 - 18.1 * 0.85, bau + ' Figur fehlt');
    }
    // Von unten zwischen den Kanten des Turms und des etwas breiteren Helms.
    // Ohne Abschluss trifft der Strahl erst weit oben die Dachschräge.
    const unten = t.filter(({ n }) => n[1] < -0.9999);
    const r = 2.95 * Math.cos(Math.PI / 8);
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const o = [(s * 13.5 + r * Math.sin(a)) * 0.85, 47.9 * 0.85, (-80.5 + r * Math.cos(a)) * 0.85];
      assert.ok(strahl(unten, o, [0, 1, 0]) < 0.09, bau + ' offen unter Turmhelm ' + s + ' an Seite ' + k);
    }
  }
  if (name === 'magdeburgerDom') {
    // Die Westtürme sind bis unter das Glockengeschoss viereckig.
    for (const s of [-1, 1]) {
      const o = [s * 15 * 0.85, 64 * 0.85, 1];
      assert.ok(strahl(t, o, [0, 0, -1]) < 1.01, bau + ' Turm ' + s + ' zu früh achteckig');
      // Ein 17 cm hoher Spalt zwischen Gesims und Achteck lässt sich in
      // der Gesamtansicht übersehen. Entlang der Turmmitte die Wand abtasten.
      const stein = t.filter((v) => !v.g && v.n[2] > 0.7 && v.p.some(([x, y]) => s * x > 4 && y >= 47));
      // Das Glockengeschoss bleibt bis dicht unter der Spitze fast so breit wie der Schaft.
      for (const y of [74, 83]) {
        const d = strahl(stein, [s * 11 * 0.85, y * 0.85, 1], [0, 0, -1]);
        assert.ok(d < 1.8, bau + ' Achteck zu schmal oder Helm zu lang auf Höhe ' + y);
      }
      for (let i = 0; i < 250; i++) {
        const y = (5605 + i * 10) / 100;
        const abstand = strahl(stein, [s * 11 * 0.85, y * 0.85, 1], [0, 0, -1]);
        assert.ok(abstand < 4, bau + ' Spalt im Turm ' + s + ' auf Höhe ' + y);
      }
    }
    if (!fern) {
      const zeiger = t.filter(({ g, p }) => g && p.every(([x, y, z]) => Math.abs(x) < 1.3 && y > 31 && y < 34 && z > -0.79));
      assert.ok(zeiger.length >= 2, bau + ' Westgiebel ohne Uhrzeiger');
    }
    // Knapp vor der Wand muss der seitliche Strahl die Schmalseite des
    // Steinbands treffen. In der Ferne bleibt nur die aufgemalte Linie.
    if (!fern) for (const s of [-1, 1]) for (const y of [12.35, 31.35]) {
      const o = [s * 4.95 * 0.85, y * 0.85, -0.99 * 0.85];
      assert.ok(strahl(t, o, [-s, 0, 0]) < 0.05, bau + ' mit abgesetztem Steinband auf Höhe ' + y);
    }
    // In der geraden Chorwand zwischen Querhaus und Rundung fehlte rechts das
    // Fenster. Neben der mittleren Sprosse muss auf beiden Seiten Glas liegen.
    for (const s of [-1, 1]) {
      const o = [s * 20, 10, -93.4 * 0.85], r = [-s, 0, 0];
      const glas = strahl(t.filter((v) => v.g === 1), o, r);
      assert.ok(glas < strahl(t.filter((v) => !v.g), o, r), bau + ' ohne Chorfenster auf Seite ' + s);
    }
  }
  if (name === 'mainzerDom') {
    // Vom Leichhof aus sieht man schon über dem Querhaus die abgeschrägten
    // Ecken. Auch die beiden Geschosse unter der Spitze bestehen aus Sandstein.
    const west = (x, y) => strahl(t, [(x - 40) * 0.8, y * 0.8, 0], [0, 0, -1]) / 0.8;
    assert.ok(west(-7, 43) > west(0, 43) + 2, bau + ' Westturm unten viereckig');
    const helm = t.filter((v) => !v.g && v.p.every(([x, y]) => Math.abs(x + 32) < 9 && y >= 46.4) && v.c[0] > v.c[2] * 1.5);
    for (const y of [61, 68]) {
      assert.ok(strahl(helm, [-32, y * 0.8, 0], [0, 0, -1]) < 20.4, bau + ' steinerner Helm auf Höhe ' + y);
    }
    // Der achteckige Ostturm steht über den Rand des Querhauses hinaus.
    // Knapp neben der Traufe von unten auf die beiden überstehenden Ecken.
    for (const z of [-29, -22]) {
      const o = [43 * 0.8, 29 * 0.8, z * 0.8];
      const decke = strahl(t.filter((v) => v.n[1] < -0.99), o, [0, 1, 0]);
      assert.ok(Math.abs(decke - 0.8) < 0.001, bau + ' Ostturm unten offen bei z = ' + z);
    }
    // Zum Leichhof hat das Querhaus kleine Bogenfenster im Giebel.
    for (const x of [-2.4, 0, 2.4]) {
      const o = [(-40 + x) * 0.8, 31.7 * 0.8, 1];
      assert.ok(strahl(t.filter((v) => v.g), o, [0, 0, -1]) < 1.4, bau + ' Giebelfenster bei ' + x);
    }
    // Von oben konnte man zwischen Langhaus und westlichem Querhaus bis zum Boden sehen.
    for (const x of [-31.8, -31.5, -31.2]) for (const z of [-38.3, -36, -32, -26, -20, -15, -12]) {
      assert.ok(strahl(t, [x * 0.8, 100, z * 0.8], [0, -1, 0]) < 90, bau + ' offen bei ' + [x, z]);
    }
  }
  if (name === 'frauenkirche') {
    // Zwischen den Türmen ist das Westdach abgewalmt. Am First liegt
    // die Dachfläche weiter zurück als über dem großen Fenster.
    const west = (y) => strahl(t, [0.2, y * 0.9, 0], [0, 0, -1]);
    assert.ok(west(56) > west(42) + 6 && west(56) < 19, bau + ' Westdach ohne Walm');
    // Die Hauben sind breiter als hoch. Auch über der Galerie muss die
    // Rundung noch bis dicht unter die beiden goldenen Kugeln reichen.
    for (const s of [-1, 1]) {
      const o = [s * 12.75 * 0.9, 86 * 0.9, 3];
      assert.ok(strahl(t, o, [0, 0, -1]) < 5.3, bau + ' Turmhaube zu spitz auf Seite ' + s);
    }
    // Hinter dem Chor sah man von unten in das Dach. Von beiden Seiten schräg hinaufsehen.
    for (const s of [-1, 1]) {
      // Unter der Traufe hindurch bis zum Gesims. Bei nur 33 m Breite
      // führte dieser Blick an der Wand vorbei bis tief ins Dach.
      const bisGesims = strahl(t, [s * 20.3 * 0.9, 32.4 * 0.9, -46], [-s, 1.375, 0]);
      assert.ok(bisGesims < 3, bau + ' offen unter der Traufe auf Seite ' + s);
      const d = 105 / Math.SQRT2;
      const { kern } = blick(t, [s * d, 2, -46 - d], [0, 34, -46], 67, 384);
      assert.equal(kern, 0, bau + ' mit offenem Chordach');
    }
  }
  if (name === 'schloss') {
    // Die erste Fensterachse neben dem Vorbau war pro Scheibe rund einen halben
    // Meter verdeckt. Beide Außenkanten müssen von vorn frei sein.
    const scheiben = t.filter((v) => v.g && v.n[2] > 0.99);
    for (const s of [-1, 1]) for (const y of [2.7, 7.8, 13.4]) for (const dx of [-0.66, 0.66]) {
      const o = [s * 8.57 + dx, y, -20];
      const fenster = strahl(scheiben, o, [0, 0, -1]);
      assert.ok(fenster < 6 && fenster === strahl(t, o, [0, 0, -1]), bau + ' Fenster neben dem Vorbau verdeckt bei ' + o);
    }
    // Im Mittelbau liegen über den Eingängen zwei Fensterreihen.
    for (const x of [-4, 0, 4]) for (const y of [8, 13]) {
      const o = [x, y, -20];
      const glas = strahl(t.filter((v) => v.g), o, [0, 0, -1]);
      assert.ok(glas < strahl(t.filter((v) => !v.g), o, [0, 0, -1]), bau + ' Fenster im Mittelbau fehlt bei ' + [x, y]);
    }
  }
  if (['magdeburgerDom', 'freiburgerMuenster', 'mainzerDom', 'michel', 'bremerRathaus', 'kurhaus', 'fuldaerDom'].includes(name)) {
    const ring = (r, h, z) => Array.from({ length: 12 }, (_, i) => [r * Math.cos(i * Math.PI / 6), h, z + r * Math.sin(i * Math.PI / 6)]);
    const { px, wo } = flimmern(t, [...ring(76, 2, -44), ...ring(95, 40, -44), ...ring(53, 110, -32), ...ring(24, 56, -6)]);
    assert.equal(px, 0, bau + ' flimmert bei ' + wo);
  }
  let min = Infinity, max = -Infinity;
  for (const { p } of t) for (const v of p) {
    min = Math.min(min, v[2]);
    max = Math.max(max, v[2]);
  }
  const mitte = gesetzt(t, { z: -(min + max) / 2 });
  const [vorn, seite, hinten] = fern ? weit : nah;
  for (const [i, grenze] of [vorn, seite, hinten, seite].entries()) {
    const wo = bau + ', Blick auf ' + ['+Z', '-X', '-Z', '+X'][i];
    const { frei, unten, gleich, gesamt } = sichtbar(gesetzt(mitte, { ry: i * Math.PI / 2 }), 25 * 0.85);
    console.log(wo, gesamt, 'm² Wand, größte glatte Fläche', frei, 'm², doppelt', gleich, 'm²');
    assert.ok(gesamt >= mindestens, wo + ' fehlt');
    assert.equal(gleich, 0, wo + ' hat übereinanderliegende Flächen');
    // null: Die verdeckte Wand bleibt geschlossen und frei von Schmuck.
    if (grenze !== null) assert.ok(frei <= grenze, wo + ' hat ' + frei + ' m² glatte Wand');
    if (name === 'michel' && grenze !== null) assert.ok(unten <= 170, wo + ' bis zur Traufe ' + unten + ' m² glatte Wand');
  }
}

// Der Kaispeicher ist ein Keil. Die Rückwand verläuft schräg und wird
// vom rechtwinkligen Wandraster nicht als Stirnfläche erfasst.
const { FENSTER_U } = await import('../src/world/kit/citycore.js');
for (const fern of [false, true]) {
  const geo = kit.geo('elbphilharmonie', fern);
  const bau = 'Elbphilharmonie ' + (fern ? 'fern' : 'nah');
  const { position, normal, uv } = geo.gloss.attributes;
  for (const [seite, dx, dz] of [['vorn', 0, 1], ['Osten', 1, 0], ['hinten', -63, -124], ['Westen', -1, 0]]) {
    let luken = 0, hell = 0, dunkel = 0;
    for (let i = 0; i < position.count; i += 3) {
      if (normal.getX(i) * dx + normal.getZ(i) * dz < 0.99 * Math.hypot(dx, dz)) continue;
      if (position.getY(i) < 37 * 0.85) luken++;
      else if (Math.abs(uv.getX(i) - FENSTER_U) < 0.0001) hell++;
      else dunkel++;
    }
    const wo = bau + ', ' + seite;
    if (seite === 'hinten') {
      assert.equal(luken, 0, wo + ' mit verdeckten Luken');
      assert.ok(hell + dunkel <= 180, wo + ' mit zu feiner Glasteilung');
    } else assert.ok(luken >= (fern ? 4 : 12), wo + ' ohne Lukenreihe');
    assert.ok(hell > 0 && dunkel > 0, wo + ' ohne hell und dunkel gemischte Glasfelder');
  }
  const t = flaechen(geo);
  // Die Ostkante der Glaskrone hat zwei Senken, getrennt durch eine Spitze.
  const kante = (z) => 100 - strahl(t, [57.9 * 0.85, 100, z * 0.85], [0, -1, 0]);
  for (const z of [-22.75, -60.25]) assert.ok(kante(z) + 2 < kante(-41.5), bau + ' Ostkante gerade bei ' + z);
  pruefeRueckseite(t, bau, 0);
  assert.ok(t.length <= (fern ? 760 : 3270), bau + ' zu viele Dreiecke');
}

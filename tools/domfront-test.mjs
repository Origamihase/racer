// Freie Fassaden an der Strecke (#532). Von der Straße und vom Platz aus auf die
// fertigen Flächen sehen. Was eine Wand oder Säule verdeckt, zählt nicht.
import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { landmarks } = createCityKit(W);
const material = new MeshBasicMaterial();

function front(name, fern, punkt, richtung) {
  const geo = landmarks.geo(name, fern);
  const teile = [geo.fixed, geo.gloss].map(g => new Mesh(g, material));
  const strahl = new Raycaster();
  return (x, y) => {
    strahl.set(punkt(x, y), richtung);
    const treffer = strahl.intersectObjects(teile)[0];
    assert.ok(treffer, name + ' offen bei ' + [x, y]);
    const rot = treffer.object.geometry.attributes.color.getX(treffer.face.a);
    return { glas: treffer.object.geometry === geo.gloss, ab: treffer.distance, rot };
  };
}

/** Farbe (rot, grün, blau) und Entfernung des ersten Treffers, null, wo man daran vorbeisieht. */
function blick(name, fern) {
  const geo = landmarks.geo(name, fern);
  const teile = [geo.fixed, geo.gloss].map(g => new Mesh(g, material));
  const strahl = new Raycaster();
  return (von, richtung) => {
    strahl.set(new Vector3(...von), new Vector3(...richtung).normalize());
    const treffer = strahl.intersectObjects(teile)[0];
    const farbe = treffer?.object.geometry.attributes.color;
    return treffer ? { ab: treffer.distance, rgb: [farbe.getX(treffer.face.a), farbe.getY(treffer.face.a), farbe.getZ(treffer.face.a)] } : null;
  };
}

/** Alle Vorderseiten hintereinander, von vorn nach hinten. */
function schichten(name, fern) {
  const geo = landmarks.geo(name, fern);
  const teile = [geo.fixed, geo.gloss].map(g => new Mesh(g, material));
  const strahl = new Raycaster();
  return (von, richtung) => {
    strahl.set(new Vector3(...von), new Vector3(...richtung));
    return strahl.intersectObjects(teile).map(t => ({ ab: t.distance, n: t.face.normal, rot: t.object.geometry.attributes.color.getX(t.face.a) }));
  };
}

for (const fern of [false, true]) {
  const west = front('stephansdom', fern, (x, y) => new Vector3(-40, 0.62 * y, 0.62 * (x - 40)), new Vector3(1, 0, 0));
  const tor = west(0.7, 3);
  assert.ok(tor.glas && west(3.8, 11).ab - tor.ab > 0.5, 'Wien ohne vortretendes Riesentor');
  assert.ok(west(0.6, 12).glas && west(0.6, 22).glas && !west(3, 22).glas, 'Wien ohne hohes Fenster über dem Tor');
  assert.ok(Math.abs(west(2.6, 2).rot - west(3.2, 2).rot) < 0.06, 'Wien mit heller Kante am Riesentor');
  const dach = Array.from({ length: 20 }, (_, i) => west(0.35, 33 + i));
  assert.ok(west(0.35, 30.9).ab < dach[0].ab - 1.5 && dach.at(-1).ab > dach[0].ab + 1, 'Wien ohne Brüstung oder Dachschräge');
  assert.ok(dach.filter(p => p.rot < 0.2).length >= 4 && dach.filter(p => p.rot > 0.5).length >= 4, 'Wien ohne Dachmuster nach Westen');
  for (const x of [-13.5, 13.5]) {
    const dunkel = (dx, y) => west(x + dx, y).rot < 0.18;
    assert.ok(dunkel(1.05, 9.75) && dunkel(0.25, 10.65) && !dunkel(1.5, 10.65), 'Wien ohne äußere Rosette');
    assert.ok(dunkel(0.45, 17) && dunkel(0.1, 20.7) && !dunkel(0.85, 20.7), 'Wien ohne äußeres Spitzbogenfenster');
  }
  for (const x of [-7.5, 7.5]) {
    assert.ok(west(x, 11.6).glas && !west(x, 13.7).glas, 'Rundfenster am Heidenturm fehlt');
    for (let i = 0; i < 4; i++) {
      const y = 31 + 3.5 * i;
      assert.ok(west(x, y).glas && !west(x, y + 2.25).glas, 'Heidenturm ohne gestaffelte Öffnungen');
    }
  }

  // Vom Wagen aus steht der Dom 330 bis 560 m entfernt, eine Tiefenstufe ist dort bis zu 4 cm groß. Verschieden gefärbte
  // Lagen mit 1 bis 2 cm Abstand flimmerten. Hinter jeder sichtbaren Fläche der Westfront muss 6 cm weit Luft sein (#680).
  // Nur gleich gerichtete Flächen zählen, an Kanten und Traufen treffen sich zwei Flächen ohnehin.
  const lagen = schichten('stephansdom', fern);
  const eng = [];
  for (let x = -15.9; x < 16; x += 0.31) for (let y = 0.353; y < 50; y += 0.47) {
    const [vorn, danach] = lagen([-40, 0.62 * y, 0.62 * (x - 40)], [1, 0, 0]);
    if (danach && danach.ab - vorn.ab < 0.06 && danach.n.dot(vorn.n) > 0.98 && Math.abs(danach.rot - vorn.rot) > 0.02) eng.push(`${x.toFixed(1)}/${y.toFixed(1)} ${((danach.ab - vorn.ab) * 100).toFixed(1)} cm`);
  }
  assert.ok(!eng.length, `Wien${fern ? ' fern' : ''} mit zu dicht liegenden Lagen an ${eng.length} Stellen: ${eng.slice(0, 6).join(', ')}`);

  // Die Heidentürme überragen den First (58) und enden spitz bei 69, dazwischen ist Luft (#680)
  const stephan = blick('stephansdom', fern);
  const umriss = (x, y) => stephan([-40, 0.62 * y, 0.62 * (x - 40)], [1, 0, 0]);
  for (const s of [-1, 1]) {
    for (const y of [50, 55, 59, 62, 66]) assert.ok(umriss(s * 7.5, y)?.ab < umriss(s * 7.5, 45).ab + 3, `Wien ohne hohen Heidenturm bei ${y}`);
    assert.ok(!umriss(s * 7.5, 70) && !umriss(s * 10.4, 62), 'Wien mit zu hohem oder zu breitem Heidenturm');
  }
  assert.ok(!umriss(0, 62), 'Wien ohne Lücke zwischen den Heidentürmen');

  // Mainz, von Westen auf die beiden Enden und die Mitte der Galerie.
  const chor = front('mainzerDom', fern, (z, y) => new Vector3(-60, 0.8 * y, 0.8 * (z - 25.5)), new Vector3(1, 0, 0));
  for (const z of [-5.63, -0.85, 0.85, 8.49]) {
    assert.ok(chor(z, 22.8).glas && !chor(z, 20).glas, 'Mainz ohne Bogenreihe unter dem Chordach');
  }
  assert.ok(!chor(-8.49, 22.8).glas, 'Mainz mit verdeckten Bögen auf der Rückseite');
  assert.ok(chor(0.7, 32.4).glas && !chor(2.6, 32.4).glas, 'Mainz ohne Rosette im Westgiebel');
  for (const s of [-1, 1]) {
    const fenster = (dz, y) => chor(s * (17 + dz), y).rot < 0.18;
    assert.ok(fenster(2.1, 19) && fenster(0, 21.1) && !fenster(2.1, 21.1) && !fenster(0, 15), 'Mainz ohne Rundfenster am Querhaus');

    // Die Westtürme stehen vor dem Querhaus. Ein Achteck ist in der
    // Mitte eben, seine beiden äußeren Flächen weichen um 45 Grad zurück.
    const turm = (dz, y) => chor(s * (10.72 + dz), y);
    const mitte = turm(0, 30).ab;
    assert.ok(mitte < 19 && turm(0, 44).ab < 20, 'Mainz ohne gestuften Turm am Westchor');
    for (const r of [-1, 1]) {
      assert.ok(Math.abs(turm(r * 0.7, 30).ab - mitte) < 0.01, 'Mainz mit rundem Westturm');
      const ecke = turm(r * 1.7, 30).ab;
      assert.ok(ecke > mitte + 0.4 && Math.abs(ecke - turm(r * 1.4, 30).ab - 0.24) < 0.01, 'Mainz ohne schräge Turmecke');
    }
    for (const y of [34.5, 39.5]) assert.ok(turm(0.3, y).rot < 0.18, 'Mainz ohne Turmfenster');
    assert.ok(turm(0, 45).rot < 0.18 && turm(0.45, 45).rot > 0.18, 'Mainz ohne Fenster am Aufsatz');
  }

  // Die Wandvorlagen zwischen den hohen Fenstern des Langhauses müssen sich
  // auch aus der Ferne um mindestens 6 cm vom Glas abheben (wandflaechen).
  const schiff = front('mainzerDom', fern, (x, y) => new Vector3(x * 0.8, y * 0.8, 0), new Vector3(0, 0, -1));
  for (const x of [-14, -7, 0, 7, 14]) {
    const fenster = schiff(x, 22);
    assert.ok(fenster.glas, 'Mainz ohne Obergadenfenster bei ' + x);
    for (const dx of [-3.5, 3.5]) {
      assert.ok(fenster.ab - schiff(x + dx, 22).ab >= 0.06, 'Mainz ohne erkennbare Wandvorlage bei ' + (x + dx));
    }
  }

  const limmat = front('grossmuenster', fern, (x, y) => new Vector3(x, y, 0), new Vector3(0, 0, -1));
  for (const s of [-1, 1]) {
    const seite = front('grossmuenster', fern, (z, y) => new Vector3(s * 30, y, z - 43), new Vector3(-s, 0, 0));
    const turm = (x, y) => limmat(s * 6.5 + x, y);
    const helm = turm(0, 45);
    assert.ok(helm.rot > 0.32 && helm.ab > 39.65 && helm.ab < 40.55 && turm(0, 49.5).ab < 43, 'Zürich ohne schlanken hellen Helm');
    assert.ok(limmat(1.9 * s, 7).rot < 0.2 && limmat(1.9 * s, 4).rot > 0.4, 'Zürich ohne unteres Fenster');
    for (const blick of [turm, seite]) {
      for (const y of [26, 30.75, 32.3]) assert.ok(blick(0.9, y).glas && !blick(2.3, y).glas, 'Zürich ohne Bogenfenster');
      assert.ok(blick(0.65, 29.8).ab < blick(0.65, 32.3).ab - 0.15, 'Zürich ohne Gesims');
    }
  }

  // Über dem Chor steht der schlanke rote Dachreiter (#680)
  const reiter = blick('grossmuenster', fern)([30, 36.8, -77], [-1, 0, 0]);
  assert.ok(reiter && reiter.rgb[0] > 3 * reiter.rgb[1], `Zürich ohne roten Dachreiter (${reiter?.rgb.map(v => v.toFixed(2))})`);
  assert.ok(!blick('grossmuenster', fern)([30, 36.8, -72], [-1, 0, 0]), 'Zürich mit zu breitem Dachreiter');

  for (const y of [2.4, 5, 7]) assert.ok(limmat(0, y).rot > 0.4 && !limmat(0, y).glas, 'Zürich mit Tor zur Limmat');
  assert.ok(limmat(0, 14.8).rot < 0.2 && limmat(0, 21.7).rot < 0.2 && limmat(1.7, 21.7).rot > 0.4, 'Zürich ohne großen Rundbogen');
  if (!fern) assert.ok(limmat(0.9, 14.8).rot > 0.4 && limmat(-0.9, 14.8).rot > 0.4, 'Zürich ohne Rauten im Rundbogen');

  // Helsinki steht 0,837-mal so groß wie in Wirklichkeit da, die Terrasse liegt 6,45 m hoch, die Kuppel über z = -51,5 (#680)
  const [hx, hy] = [v => 0.837 * v, v => 6.45 + 0.837 * v];
  const platz = front('helsinkiDom', fern, (x, y) => new Vector3(hx(x), hy(y), 0), new Vector3(0, 0, -1));
  const giebel = (blick) => {
    const feld = blick(0, 16.5);
    const rand = (x, y) => blick(x, y).ab < feld.ab - 0.25;
    assert.ok(rand(0, 14.6), 'Helsinki ohne Gesims über den Säulen');
    for (const x of [-5.85, 5.85]) {
      assert.ok(rand(x, 16.46), 'Helsinki ohne schräges Gesims');
      assert.ok(!rand(x, 15.8), 'Helsinki mit verdecktem Giebelfeld');
    }
  };
  giebel(platz);
  for (const s of [-1, 1]) giebel(front('helsinkiDom', fern, (z, y) => new Vector3(s * 35, hy(y), hx(z) - 51.5), new Vector3(-s, 0, 0)));
  assert.ok(!platz(0.5, 2.5).glas && platz(0.5, 4.6).glas, 'Helsinki ohne Tür und Oberlicht');
  for (const x of [-19, 19]) {
    assert.ok(platz(x, 2.5).glas && platz(x, 8.9).glas, 'Helsinki ohne beide Fensterreihen');
    assert.ok(platz(x, 6.1).ab < platz(x, 8.9).ab - 0.25, 'Gesims zwischen den Fenstern fehlt');
  }
  // Im Tambour sitzt das Zifferblatt über dem mittleren Fenster. Auf beiden
  // Seiten daneben ist ein kleines Oberfenster anstelle einer zweiten Uhr.
  const uhr = platz(0.5, 38.1);
  assert.ok(!uhr.glas && uhr.ab > 45.8 && uhr.ab < 46 && platz(0.5, 32.9).glas, 'Uhr oder Fenster von einer Säule verdeckt');
  for (const x of [-2.93, 2.93]) assert.ok(platz(x, 37.2).glas, 'Oberfenster neben der Uhr fehlt');
  // Vier eckige Türmchen: ihre Wand ist eben. Auf der großen Kuppel sitzen Kugel und Kreuz aus Gold, keine weiße Laterne (#680)
  const dom = blick('helsinkiDom', fern);
  const davor = (x, y) => dom([hx(x), hy(y), 0], [0, 0, -1]);
  for (const s of [-1, 1]) {
    const wand = [-2.4, -0.3, 2.4].map(u => davor(13.05 * s + u, 27.5));
    assert.ok(wand.every(w => w && Math.abs(w.ab - wand[0].ab) < 0.3), 'Helsinki mit runden Ecktürmen');
  }
  for (const y of [56.5, 58]) {
    const gold = davor(0, y)?.rgb;
    assert.ok(gold && gold[0] > 2.5 * gold[2], `Helsinki ohne goldene Kugel mit Kreuz (${gold?.map(v => v.toFixed(2))})`);
  }
  // Grundriss wie in Wirklichkeit: ein Kreuz, 57 m von Säule zu Säule, mit vier gleichen Vorhallen, der Tambour nur 15 m dick.
  // Bis zum 2.1.2027 war der Dom im Spiel 41 m breit und sein Tambour 18 m dick, das Verhältnis passte nicht zum Foto.
  for (const s of [-1, 1]) {
    assert.ok(davor(28.2 * s, 6) && !davor(30.5 * s, 6), 'Helsinki: Die Vorhallen an den Seiten stehen nicht 28 m neben der Kuppel');
    assert.ok(davor(10.2 * s, 6).ab < 51.5 - hx(28), 'Helsinki: Die Vorhalle am Platz ist nicht 20 m breit');
    assert.ok(davor(7.2 * s, 36) && !davor(8.4 * s, 36), 'Helsinki: Der Tambour ist zu dick oder zu dünn');
  }
  const seiten = [0, 1, 2, 3].map(k => [[0.5, 2.5], [10.2, 6], [8.3, 6], [19, 2.5], [28.2, 6], [5, 16.46], [13, 20], [0.5, 38.1]].map(([u, y]) => {
    const [s, c] = [Math.sin(k * Math.PI / 2), Math.cos(k * Math.PI / 2)];
    return dom([hx(u) * c + 60 * s, hy(y), -51.5 + 60 * c - hx(u) * s], [-s, 0, -c])?.ab ?? 0;
  }));
  assert.ok(seiten.every(l => l.every((v, i) => v > 0 && Math.abs(v - seiten[0][i]) < 0.05)), `Helsinki: Die vier Seiten sind verschieden (${seiten.map(l => l.map(v => v.toFixed(1)).join(' ')).join(' | ')})`);
  // Gegenprobe an der geschlossenen Mauer neben dem Fenster.
  assert.ok(!platz(20.9, 8.9).glas && !west(9.5, 11.6).glas, 'Stein fälschlich als Fenster erkannt');
}
// Die Brüstung vor dem Wiener Rautendach endet unter ihrem hellen Gesims. Steckte sie 4 cm darin, lagen ihre beiden Enden
// auf einem 2,5 cm hohen Streifen genau in der Ebene des Gesimses (gefunden von Codex, 2.1.2027, #680)
for (const fern of [false, true]) {
  const durch = schichten('stephansdom', fern);
  for (const s of [-1, 1]) for (const y of [31.085, 31.102, 31.115]) for (const x of [-50.87, -50.7]) {
    const [erste, zweite] = durch([0.62 * x, 0.62 * y, 0.62 * (-40 + s * 5.79)], [0, 0, -s]).filter(l => l.ab < 0.2);
    assert.ok(erste && !(zweite && zweite.ab - erste.ab < 0.001), `Wien: Zwei Flächen liegen am Ende der Brüstung genau aufeinander (${s}, ${y})`);
  }
}
console.log('Domfronten in Wien, Mainz, Zürich und Helsinki nah und fern geprüft');

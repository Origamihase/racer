// Die Brücken am Brunnenplatz (#672), aus den fertigen Dreiecken beider Modellstufen.
// Auf der alten Strecke endeten acht Fahrbahnen frei in der Luft. Ein Blick nur auf den
// Begrenzungskasten reicht nicht aus, denn in der Mitte gab es schon vorher Pfeiler.
import assert from 'node:assert/strict';
import { Color, Ray, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { blick, flaechen } from './lib/ebenen.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const kit = createCityKit(W).landmarks;
const seiten = [-1, 1];
let zahl = 0;
const fehler = [];

function modell(name, fern) {
  const geo = kit.geo(name, fern);
  const dreiecke = flaechen(geo).map(t => ({ ...t, ecken: t.p.map(p => new Vector3(...p)) }));
  const pruefe = (ok, was) => {
    zahl++;
    if (!ok) fehler.push(name + (fern ? ' fern' : ' nah') + ' · ' + was);
  };
  // Der erste Treffer zählt. Ein Streifen Wasser unter einer soliden Platte genügt nicht.
  const strahl = new Ray();
  const punkt = new Vector3();
  function treffer(x, y, z, oben = false) {
    strahl.origin.set(x, y, z);
    strahl.direction.set(0, oben ? -1 : 0, oben ? 0 : -1);
    let abstand = Infinity;
    let vorn = null;
    for (const t of dreiecke) {
      if (!strahl.intersectTriangle(...t.ecken, true, punkt)) continue;
      const d = strahl.origin.distanceTo(punkt);
      if (d >= abstand) continue;
      abstand = d;
      vorn = { y: punkt.y, z: punkt.z, wasser: t.g === 2, glanz: t.g === 1, farbe: t.c };
    }
    return vorn;
  }
  const vonVorn = (x, y) => treffer(x, y, 2);
  const vonOben = (x, z, y = 40) => treffer(x, y, z, true);
  // Die Oberkante der Seitenwand muss bis an die Unterseite des Pultdachs reichen.
  function anschluss(x, z, seite) {
    const rand = x + seite * 0.2;
    const dach = vonOben(rand, z, 6);
    strahl.origin.set(rand, 3.5, z);
    strahl.direction.set(0, 1, 0);
    let unten = Infinity;
    for (const t of dreiecke) {
      if (strahl.intersectTriangle(...t.ecken, true, punkt)) unten = Math.min(unten, punkt.y);
    }
    if (!dach || !Number.isFinite(unten)) return false;
    pruefe(dach.y - unten > 0.05, 'Wand und Dachhaut treffen oben zusammen bei ' + seite + ' / ' + z);
    strahl.origin.set(rand, unten - 0.035, z);
    strahl.direction.set(-seite, 0, 0);
    return dreiecke.some(t => strahl.intersectTriangle(...t.ecken, true, punkt) && Math.abs(punkt.x - x) < 0.1);
  }
  function wasser(mitte, z, pegel = 0.39) {
    for (const x of [mitte - 0.7, mitte, mitte + 0.7]) {
      const t = vonOben(x, z, 0.99);
      pruefe(t?.wasser && Math.abs(t.y - pegel) < 0.01, 'kein offenes Wasser unter dem Bogen bei x = ' + x.toFixed(2) + ', z = ' + z);
    }
  }
  function auflager(mitte, halb, h) {
    for (const s of seiten) {
      const x = mitte + s * halb;
      let luecke;
      for (let y = 0.19; y < h; y += 0.12) {
        if (!vonVorn(x, y)) {
          luecke = y;
          break;
        }
      }
      pruefe(luecke === undefined, 'Lücke im Auflager bei x = ' + x.toFixed(2) + ', y = ' + luecke?.toFixed(2));
    }
  }
  function ansicht(o, breite) {
    const { w, h, d } = geo.info;
    const ziel = [0, h * 0.45, -d / 2];
    const abstand = Math.hypot(o[0], o[1] - ziel[1], o[2] - ziel[2]);
    const fov = Math.min(100, (360 / Math.PI) * Math.atan(Math.hypot(w, h, d) / (2 * abstand)));
    return blick(dreiecke, o, ziel, fov, breite);
  }
  // Die Stirnseiten der Brüstungen sind schmal. Auch eine Überlappung unterhalb
  // der allgemeinen Toleranz aus ortsbau ist von der Seite als Streifen zu sehen.
  function bruestung() {
    for (const o of [[-44.6, 1.3, 24], [-18.7, 1.3, 24], [17.6, 1.3, 24], [80.3, 3, 26]]) {
      const bild = ansicht(o, 200);
      pruefe(!bild.flimmert, 'Flimmern von x = ' + o[0] + ' bei ' + bild.wo);
    }
  }
  return { pruefe, vonVorn, vonOben, wasser, auflager, bruestung, ansicht, anschluss };
}

for (const fern of [false, true]) {
  const rendsburg = modell('platz-Rendsburg', fern);
  rendsburg.auflager(0, 19.55, 17.64);
  rendsburg.wasser(0, -4.5);
  const gondel = rendsburg.vonOben(0, -4.5, 6);
  rendsburg.pruefe(gondel?.y > 1 && gondel.y < 2 && !gondel.wasser, 'die Schwebefähre fehlt');
  for (const s of seiten) rendsburg.pruefe(rendsburg.vonVorn(s * 4, 12) && !rendsburg.vonVorn(s * 3, 12), 'Aufhängung der Fähre');

  const solingen = modell('platz-Solingen', fern);
  solingen.auflager(0, 19.55, 17.64);
  solingen.wasser(0, -4.5);
  // Neben dem Stahlfuß darf der Hang nicht tiefer liegen als das Ende der Stütze.
  for (const s of seiten) for (const x of [12.7, 15.3]) for (const z of [-2.4, -6.6]) {
    const rand = z > -4.5 ? z + 0.26 : z - 0.26;
    const grund = solingen.vonOben(s * x, rand, 16.9);
    solingen.pruefe(grund?.y >= 7.3, 'freies Ende der Stahlstütze bei ' + s * x + ' / ' + z);
  }
  solingen.pruefe(!solingen.vonVorn(0, 9.3) && solingen.vonVorn(0, 16.75), 'Stahlbogen über der Wupper');
  for (const s of seiten) {
    for (const x of [3.25, 4.72, 6.19, 7.66]) {
      solingen.pruefe(solingen.vonVorn(s * x, 19.9)?.glanz && !solingen.vonVorn(s * x, 19.1)?.glanz, 'Seitenfenster am Zug bei ' + s * x);
    }
    for (const x of [1.73, 9.16]) solingen.pruefe(solingen.vonVorn(s * x, 19)?.z > -2.98, 'Tür fehlt bei ' + s * x);
    for (const x of [1.87, 2.85, 9.15, 10.13]) solingen.pruefe(solingen.vonVorn(s * x, 18.1), 'Rad fehlt bei ' + s * x);
    solingen.pruefe(!solingen.vonVorn(s * 8, 18.06), 'zwischen den Drehgestellen ist der Zug unten geschlossen');
  }

  const hafen = modell('platz-Wilhelmshaven', fern);
  hafen.auflager(-3.5, 13.55, 4.15);
  hafen.wasser(-3.5, -4);
  for (const s of seiten) hafen.pruefe(hafen.vonVorn(-3.5 + s * 7.7, 13) && !hafen.vonVorn(-3.5, 2.4), 'Portal oder Durchfahrt');

  for (const [ort, r] of [['Reutte (Österreich)', 14.5], ['Sosberg', 13]]) {
    const m = modell('platz-' + ort, fern);
    const y = m.vonOben(0, -4)?.y;
    m.pruefe(y > 8 && y < 10 && !m.vonVorn(0, 5), 'kein freies Tal unter dem Steg');
    m.auflager(0, r - 0.6, y + 1.52);
    for (const s of seiten) {
      const berg = m.vonOben(s * (r - 1.5), -4)?.y;
      m.pruefe(berg > y + 1.3 && berg < y + 2.3, 'Steg hängt nicht durch');
      m.pruefe(!m.vonVorn(s * r * 0.66, y + 2.5), 'hoher Straßenpylon am Fußgängersteg');
    }
    if (ort === 'Sosberg') m.wasser(0, -4);
  }

  for (const [ort, h, x] of [['Halsskov', 5.3, 12], ['Portland', 9.2, 9]]) {
    const m = modell('platz-' + ort, fern);
    m.auflager(0, 18.6, h + 0.5);
    m.wasser(0, -4.21);
    for (const s of seiten) {
      m.pruefe(m.vonVorn(s * x, 18) && !m.vonVorn(0, h - 1.8), 'Pylon oder Durchfahrt');
      if (ort === 'Portland') m.pruefe(!m.vonVorn(s * 13.63, 4) && m.vonVorn(s * 9.75, 4), 'Bogen der Rampe');
    }
  }

  const bahn = modell('platz-Bay Lake', fern);
  bahn.auflager(0, 14.79, 9.4);
  bahn.pruefe(bahn.vonOben(0, -2.17)?.y > 11 && bahn.vonOben(0, -6.83)?.y > 9 && !bahn.vonOben(0, -4.5), 'zwei getrennte Träger');
  bahn.pruefe(bahn.vonVorn(2.5, 11.3)?.glanz, 'Fensterband der Einschienenbahn');

  const tech = modell('platz-Céret', fern);
  tech.wasser(0, -3);
  tech.bruestung();
  tech.auflager(0, 8.18, 6.65);
  tech.pruefe(!tech.vonVorn(0, 6) && tech.vonVorn(0, 8.3) && tech.vonVorn(0, 9.6), 'Hauptbogen oder Scheitel');
  for (const x of [-7.91, -7.03, -5.96, 6.39, 7.7]) tech.pruefe(!tech.vonVorn(x, 5.1) && tech.vonVorn(x, 4.1), 'Durchbruch bei ' + x);

  const regnitz = modell('hinten-Bamberg', fern);
  for (const x of [-12.25, -4.75, 11]) {
    regnitz.wasser(x, -5);
    regnitz.pruefe(!regnitz.vonVorn(x, 3.2), 'Brückenbogen zu bei ' + x);
  }
  const tal = modell('platz-Netzschkau', fern);
  tal.wasser(4.5, -2);
  // Besonnte Pfeiler im Foto von 2012 (ORTE.md). Das Rot der oberen und
  // unteren Reihe war mehr als doppelt so gesättigt wie der alte Ziegel.
  for (const [x, y] of [[0, 5], [0, 15], [2, 22]]) {
    const c = tal.vonVorn(x, y)?.farbe;
    const { r, g, b } = c ? new Color().fromArray(c).convertLinearToSRGB() : {};
    tal.pruefe(r > g && g > b && r - b > 0.12 && r - b < 0.25, 'Ziegelfarbe in Höhe ' + y);
  }
  for (const x of [-13.5, -4.5, 4.5, 13.5]) {
    tal.pruefe(!tal.vonVorn(x, 5) && tal.vonOben(x, -2, 4)?.y > 0.2, 'kein Tal unter dem Bogen bei ' + x);
  }
  // 2 m nach vorn verschoben hätte die Wasserfläche noch dieselbe Breite und Höhe.
  const donau = modell('hinten-Regensburg', fern);
  donau.bruestung();
  for (const x of [12.2, 18.6]) donau.wasser(x, -4.1, 0.42);

  // Heute stehen an diesen beiden Plätzen die geschlossene Bastion und die Stiftskirche.
  const burg = modell('platz-Bielefeld', fern);
  const stift = modell('platz-St. Goar', fern);
  for (const x of [6, 9, 12]) burg.pruefe(burg.vonVorn(x, 9), 'Loch in der Bastion bei ' + x);
  for (const x of [-8, 0, 8]) stift.pruefe(stift.vonVorn(x, 3.5), 'offener Bogen an der Kirche bei ' + x);
  for (const s of seiten) for (const z of [-2, -3.5]) {
    stift.pruefe(stift.anschluss(5.6 + s * 3.3, z, s), 'Spalt unter dem Dach der Vorhalle bei ' + s + ' / ' + z);
  }
  // Von oben reichte die Innenseite der Bastion nicht bis zum Hang. An der Vorhalle
  // flimmerten die beiden Eckpfeiler von der Straße und von der Drohne aus.
  for (const o of [[-29, 24, 7], [-16, 22, 10]]) {
    const bild = burg.ansicht(o, 310);
    burg.pruefe(!bild.kern, 'offene Innenseite der Bastion bei ' + bild.wokern);
  }
  for (const o of [[35.7, 1.3, 25], [0, 20, 19]]) {
    const bild = stift.ansicht(o, 310);
    stift.pruefe(!bild.flimmert, 'Flimmern an der Vorhalle bei ' + bild.wo);
  }
}
assert.equal(fehler.length, 0, fehler.join('\n'));
console.log('Platzbrücken: 14 Orte, nah und fern, ' + zahl + ' Prüfungen.');

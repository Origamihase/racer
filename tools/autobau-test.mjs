// Bauplan der Autos (Stylized 3D, Pakete B6 und B7; src/models/autobau.js), ohne Grafik:
// node tools/autobau-test.mjs
//   1. Bau je Typ (acht Pkw-Typen, der Polizei-Kombi und die Zugmaschine des Sattelzugs), nah und fern: Dreiecke und
//      Ecken im Budget, Ecken geteilt (Michaels Regel vom 12.12.: keine zwei Ecken am selben Ort mit gleicher Spalte,
//      gleicher Lage und gleicher Normale), keine doppelten Flächen, links und rechts gleich, Spalten nur aus der
//      Palette; die Fernform im Umriss der Nahform; die Polizei mit blauem Band und Neonstreifen, sonst keiner.
//      Man sieht nirgends durch das Blech (Code-Audit 11, R62-L1: Der obere Teil der Radhäuser zeigte nach innen, über
//      jedem Rad stand eine helle Sichel, unter der Frontscheibe und am Heck der Kästen ein heller Strich).
//   2. Räder: stehen auf dem Boden (kein Schweben), ragen nicht über die Flanke hinaus, die Lauffläche bleibt unter
//      der Kante ihres Radlaufs (kein Durchstoßen des Blechs nach oben).
//      Fahrgestell des Sattelzugs (Testfahrt 17.12.2026: „nur Reifen, aber kein Fahrgestell“), mit Strahlen durch das
//      Netz geprüft: Jedes Rad hängt an einer Achse von Rad zu Rad, der Unterfahrschutz an seinen Haltern, unter dem
//      Auflieger sieht man weder von der Seite noch von hinten durch, Stützfüße und Palettenkasten stehen – nah wie
//      fern; Gegenprobe ohne die Flächen des Fahrgestells. Der Schwertransport bringt keine zweiten Räder mit.
//   3. Zeichnen (alle Arten des Verkehrs): ein Netz mit dem Material der Palette (dasselbe Objekt nah und fern: kein
//      neues Programm, keine neue Textur), Bremsen über deren zweite Zeile; Pkw nah zwei Aufrufe, fern einer; in der
//      Ferne nur die Fernform; Polizei, Begleitfahrzeug und Schwertransport bleiben nah. Vom alten Autobau ist nichts
//      mehr da (kein Prüfschalter, keine alten Netze).
//   4. Geparkte Autos (Stadtbaukasten): dieselbe Form nah und fern ohne Index mit Ecken-Farben, Lack weiß für die
//      Instanzfarbe.
import * as THREE from 'three';

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
// Leinwand als Attrappe (Kennzeichen und Planen malen im Spiel auf eine Zeichenfläche), wie tools/fernverkehr-test.mjs
const leinwand = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a[a.length - 2] * a[a.length - 1] * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => leinwand, style: {} }) };

let wuerfe = 0;
const zufall = Math.random;
Math.random = () => {
  wuerfe++;
  return zufall();
};
const { pkwNetz, lkwNetz, parkNetze, netzZahlen, bauplan } = await import('../src/models/autobau.js');
const { TEIL } = await import('../src/models/fernform.js');
const { ohneWurf } = await import('../src/util.js');
const vehicles = await import('../src/models/vehicles.js');
const { Vehicle, CAR_TYPES } = vehicles;

// --- 1. Bau ---------------------------------------------------------------------------------------------------
console.log('1. Bau');
// Budget: die alte Nahform hatte je Pkw 7.756 bis 9.504 Dreiecke und 6.397 bis 6.980 Ecken in sechs Netzen. Die neue
// lag in Runde 1 bei 1.500 bis 1.750 Dreiecken und Ecken; Runde 2 (Michael, 12.12.: rundere Räder mit 18 statt 12
// Segmenten, harte Kanten an Schweller, Flanke und Schulter) hebt sie auf 1.700 bis 1.950. Zugmaschine alt 1.968
// Dreiecke in vier Netzen, neu rund 1.900 (zehn Räder). Die Grenzen lassen gut 10 % Luft über dem Bau.
// Sattelzug seit dem 17.12.2026 mit Fahrgestell (Michael nach der Testfahrt: „Beim LKW gibt es nur Reifen, aber kein
// Fahrgestell“): 2.068 Dreiecke und 2.489 Ecken statt 1.878 und 2.109 – fünf Achsen, zwei Längsträger, sechs
// Achsböcke, zwei Halter des Unterfahrschutzes, zwei Stützfüße mit Platte und ein Palettenkasten, zusammen 190
// Dreiecke (Seiten, die an einem anderen Teil anliegen, sind nicht gebaut).
const BUDGET = { dreiecke: 2150, ecken: 2150 };
const BUDGET_LKW = { dreiecke: 2300, ecken: 2750 };
// Fernform (Paket B7, bauplan grob): Pkw 805 bis 973 Dreiecke und 1.059 bis 1.216 Ecken, Zugmaschine 902 und 1.314
// (die Fernform aus Paket B2 hatte 636 bis 906 Dreiecke, Sattelzug 942, ohne geteilte Ecken). Darin die Räder
// innen geschlossen und mit Nabe, die Trittstufe der Zugmaschine (der Vergleich mit der Nahform in
// tools/fernverkehr-test.mjs fand sie fehlend). Wieder gut 10 % Luft.
// Sattelzug mit Fahrgestell: 1.008 Dreiecke und 1.526 Ecken (ohne Achsböcke und Fußplatten, die auf 200 m nichts am
// Bild ändern; alles andere braucht die Fernform, damit sie der Nahform gleicht – gemessen in fernverkehr-test).
const BUDGET_FERN = { dreiecke: 1070, ecken: 1340 };
const BUDGET_LKW_FERN = { dreiecke: 1110, ecken: 1680 };
// Im Spiel entstehen die Netze in ohneWurf (src/util.js, models/vehicles.js prewarmVehicles): Die Zufallsfolge des
// Spiels bleibt im Takt, ohne Schalter läuft alles wie vorher.
const w0 = wuerfe;
const TRUCK_L = 16.5;
const RAEDER = [[1.35, 0.52, 0.32], [4.9, 0.52, 0.55], [13.3, 0.48, 0.5], [14.6, 0.48, 0.5], [15.9, 0.48, 0.5]];
const netze = [];
ohneWurf(() => {
  for (const k of Object.keys(CAR_TYPES)) {
    const n = pkwNetz(k, CAR_TYPES[k]);
    netze.push([k, n.geo, n.fern]);
  }
  const pol = pkwNetz('polizei', CAR_TYPES.kombi, { polizei: true });
  netze.push(['polizei', pol.geo, pol.fern]);
  const l = lkwNetz(TRUCK_L, RAEDER);
  netze.push(['lkw', l.geo, l.fern]);
});
const formen = netze.flatMap(([k, nah, fern]) => [[k, nah, false], [k + ' fern', fern, true]]);
ok(wuerfe === w0, `der Bau in ohneWurf zieht keine Zahl aus der Folge des Spiels (${wuerfe - w0})`);
const spalten = new Set(Object.values(TEIL));
// Doppelt ist eine Ecke, die eine andere am selben Ort mit gleicher Spalte, Lage und (fast) gleicher Normale schon
// gibt: Die hätte geteilt sein können. Getrennte Normalen sind gewollt (Knick über KANTE oder Grenze einer Glättgruppe).
const GLEICH = Math.cos((1 * Math.PI) / 180);
for (const [k, g, grob] of formen) {
  const z = netzZahlen(g);
  const lkw = k.startsWith('lkw');
  const B = grob ? (lkw ? BUDGET_LKW_FERN : BUDGET_FERN) : lkw ? BUDGET_LKW : BUDGET;
  ok(z.dreiecke <= B.dreiecke && z.ecken <= B.ecken, `${k}: ${z.dreiecke} Dreiecke, ${z.ecken} Ecken (Budget ${B.dreiecke} / ${B.ecken})`);
  ok(Object.keys(g.attributes).sort().join() === 'lage,normal,position,uv' && !!g.index, `${k}: indiziert, Attribute position, normal, uv, lage`);
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const UV = g.attributes.uv;
  const LA = g.attributes.lage;
  const spalte = (i) => Math.round(UV.getX(i) * 32 - 0.5);
  // geteilte Ecken: am selben Ort mit gleicher Spalte und Lage nur, wo die Normalen über KANTE auseinanderliegen
  const orte = new Map();
  let doppelt = 0;
  for (let i = 0; i < P.count; i++) {
    const s = `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)},${spalte(i)},${LA.getX(i)}`;
    const n = new THREE.Vector3().fromBufferAttribute(N, i);
    const da = orte.get(s) ?? [];
    if (da.some((m) => m.dot(n) > GLEICH)) doppelt++;
    da.push(n);
    orte.set(s, da);
  }
  ok(doppelt === 0, `${k}: keine Ecke doppelt, die geteilt sein könnte (${doppelt}); ${(P.count / z.dreiecke).toFixed(2)} Ecken je Dreieck (facettiert wären es 3)`);
  let fremd = 0;
  for (let i = 0; i < UV.count; i++) if (!spalten.has(spalte(i)) || Math.abs(UV.getY(i) - 0.5 / 128) > 1e-6) fremd++;
  ok(fremd === 0 && Math.max(...spalten) < 32, `${k}: Spalten nur aus der Palette (${spalten.size} von 32 belegt)`);
  let blau = 0;
  let gelb = 0;
  for (let i = 0; i < UV.count; i++) {
    if (spalte(i) === TEIL.polizeiBlau) blau++;
    if (spalte(i) === TEIL.polizeiGelb) gelb++;
  }
  ok(k.startsWith('polizei') ? blau > 0 && gelb > 0 : blau + gelb === 0, `${k}: ${k.startsWith('polizei') ? 'blaues Band und Neonstreifen' : 'ohne Farben der Polizei'} (${blau} / ${gelb} Ecken)`);
  // doppelte Flächen (dieselben drei Orte zweimal) und Spiegelgleichheit
  const I = g.index.array;
  const ort = (i) => `${Math.round(P.getX(i) * 1e3)},${Math.round(P.getY(i) * 1e3)},${Math.round(P.getZ(i) * 1e3)}`;
  const flaechen = new Set();
  let zweimal = 0;
  for (let t = 0; t < I.length; t += 3) {
    const s = [ort(I[t]), ort(I[t + 1]), ort(I[t + 2])].sort().join('|');
    if (flaechen.has(s)) zweimal++;
    flaechen.add(s);
  }
  ok(zweimal === 0, `${k}: keine Fläche doppelt (${zweimal})`);
  // (außer dem blauen Feld am linken Rand des Kennzeichens, das die Fernform als Fläche trägt)
  const alle = new Set(Array.from({ length: P.count }, (_, i) => ort(i)));
  let einseitig = 0;
  const schild = (i) => spalte(i) === TEIL.schild || spalte(i) === TEIL.schildFeld;
  for (let i = 0; i < P.count; i++) if (!schild(i) && !alle.has(`${Math.round(-P.getX(i) * 1e3)},${Math.round(P.getY(i) * 1e3)},${Math.round(P.getZ(i) * 1e3)}`)) einseitig++;
  ok(einseitig === 0, `${k}: links und rechts gleich (${einseitig} Ecken ohne Gegenstück)`);
}

// Dicht: Aus zwölf Richtungen und drei Höhen liegt nirgends eine Rückseite vorn, hinter der man durch den Wagen auf die
// Straße sieht (Anteil an der Fläche des Wagens; die Sicheln über den Rädern waren 0,3 bis 1,1 %).
const { blick } = await import('./lib/ebenen.mjs');
const dreiecke = (g) => {
  const P = g.attributes.position;
  const farbe = new Float32Array(9).fill(0.5);
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  const out = [];
  for (let t = 0; t < g.index.count; t += 3) {
    v.forEach((q, k) => q.fromBufferAttribute(P, g.index.array[t + k]));
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
    if (n.length() > 1e-9) out.push({ p: v.map((q) => q.toArray()), n: n.normalize().toArray(), c: farbe, g: 0 });
  }
  return out;
};
for (const [k, g, grob] of formen) {
  if (grob) continue;
  const T = dreiecke(g);
  const weit = k.startsWith('lkw') ? 14 : 6;
  let offen = { anteil: 0 };
  for (const y of [0.5, 1.25, 2.6]) for (let grad = 4; grad < 360; grad += 30) {
    const a = (grad * Math.PI) / 180;
    const b = blick(T, [Math.sin(a) * weit + 0.013, y + 0.007, Math.cos(a) * weit + 0.017], [0.003, weit / 10, 0.007], 60, 240);
    const anteil = (100 * b.hohl) / b.flaeche;
    if (anteil > offen.anteil) offen = { anteil, grad, y };
  }
  ok(offen.anteil <= 0.06, `${k}: nirgends sieht man durch das Blech (${offen.anteil.toFixed(2)} % der Fläche${offen.anteil ? `, aus ${offen.grad}° und ${offen.y} m Höhe` : ''})`);
}

// Umriss: die Fernform füllt denselben Raum wie die Nahform (Länge, Breite, Höhe je bis 3 cm; ohne Spiegel, die
// fern fehlen dürfen, misst die Breite an Rädern und Flanke: gleiche Box ohne den Spiegelfuß)
for (const [k, nah, fern] of netze) {
  nah.computeBoundingBox();
  fern.computeBoundingBox();
  const a = nah.boundingBox;
  const b = fern.boundingBox;
  const d = Math.max(Math.abs(a.max.y - b.max.y), Math.abs(a.min.y - b.min.y), Math.abs(a.max.z - b.max.z), Math.abs(a.min.z - b.min.z));
  const breite = [a.max.x, b.max.x];
  ok(d <= 0.03 && b.max.x <= a.max.x + 0.005 && b.max.x > a.max.x - 0.12, `${k}: Fernform im Umriss der Nahform (Länge, Höhe bis ${(d * 100).toFixed(1)} cm; halbe Breite ${breite.map((x) => x.toFixed(3)).join(' / ')} m)`);
}

// --- 2. Räder -------------------------------------------------------------------------------------------------
console.log('2. Räder');
for (const [k, g] of formen) {
  const P = g.attributes.position;
  const UV = g.attributes.uv;
  let unten = Infinity;
  let aussen = 0;
  let breit = 0;
  for (let i = 0; i < P.count; i++) {
    const s = Math.round(UV.getX(i) * 32 - 0.5);
    breit = Math.max(breit, Math.abs(P.getX(i)) * (s === TEIL.reifen ? 0 : 1));
    if (s !== TEIL.reifen) continue;
    unten = Math.min(unten, P.getY(i));
    aussen = Math.max(aussen, Math.abs(P.getX(i)));
  }
  ok(Math.abs(unten) < 0.01, `${k}: Räder stehen auf dem Boden (Unterkante ${(unten * 100).toFixed(1)} cm)`);
  ok(aussen <= breit + 0.005, `${k}: Räder ragen nicht über die Flanke (${aussen.toFixed(3)} gegen ${breit.toFixed(3)} m)`);
}
for (const k of Object.keys(CAR_TYPES)) {
  const b = bauplan(CAR_TYPES[k]);
  const p = CAR_TYPES[k];
  // Kante des Radlaufs über der Achse gegen die Oberkante des Reifens
  const luft = Math.min(...p.axles.map((a) => b.ringe.reduce((m, r) => (Math.abs(r.u - a) < 0.02 ? Math.min(m, r.pts[2][1]) : m), Infinity) - 2 * p.wr));
  ok(luft > 0, `${k}: Lauffläche unter der Kante des Radlaufs (${(luft * 100).toFixed(1)} cm Luft)`);
}

// Fahrgestell des Sattelzugs. Der Eigentümer nach der Testfahrt (17.12.2026, Bild von hinten aus dem Wagen): „Beim LKW
// gibt es nur Reifen, aber kein Fahrgestell“ – die Räder standen frei unter dem Rahmen, der Unterfahrschutz hing in der
// Luft, zwischen den Rädern sah man unter dem Wagen durch. Geprüft wird mit Strahlen durch das Netz (erster Treffer),
// nah und fern: von unten an jeder Achse (in der Mitte und kurz vor beiden Rädern), von der Seite zwischen den Achsen,
// an Haltern, Stützfüßen und Palettenkasten, von hinten auf der Mittellinie.
{
  const z = (u) => u - TRUCK_L / 2;
  const werfer = new THREE.Raycaster();
  const beidseitig = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  /** Erster Treffer eines Strahls von (x, y, u) in Richtung d im Netz g: Entfernung in Metern (Infinity: keiner). */
  const treffer = (g, [x, y, u], d) => {
    werfer.set(new THREE.Vector3(x, y, z(u)), new THREE.Vector3(...d));
    const hits = werfer.intersectObject(new THREE.Mesh(g, beidseitig));
    return hits.length ? hits[0].distance : Infinity;
  };
  const AUF = [0, 1, 0];
  const VON_RECHTS = [-1, 0, 0];
  const VON_HINTEN = [0, 0, -1];
  const nahe = (a, b, tol = 0.03) => Math.abs(a - b) <= tol;
  const auflieger = RAEDER.filter(([u]) => u > 6);
  /** Was dem Netz g am Fahrgestell fehlt (leer: alles da). nah: auch die Teile, die nur die Nahform hat. */
  const maengel = (g, nah) => {
    const fehlt = [];
    // Achse: von unten trifft der Strahl zuerst ihre Unterkante (höchstens 15 cm unter der Radmitte), in der Mitte und
    // 5 cm vor der Innenseite beider Räder
    for (const [u, r, wdt] of RAEDER) {
      const innen = 1.25 - wdt - 0.02;
      const da = [-(innen - 0.05), 0, innen - 0.05].every((x) => {
        const h = treffer(g, [x, 0, u], AUF);
        return h >= r - 0.15 && h <= r;
      });
      if (!da) fehlt.push(`Achse bei ${u} m`);
    }
    // Halter des Unterfahrschutzes: zwischen seiner Oberkante (0,675) und dem Rahmen (0,97), von der Seite getroffen
    for (const s of [1, -1]) {
      const d = treffer(g, [2 * s, 0.82, 16.45], [-s, 0, 0]);
      if (!(d > 1.3 && d < 1.6)) fehlt.push(`Halter des Unterfahrschutzes ${s > 0 ? 'rechts' : 'links'}`);
    }
    // kein Durchblick: von der Seite zwischen den Achsen des Aufliegers (in der Lücke zwischen zwei Reifen, auf halber
    // Höhe zwischen Achse und Rahmen) trifft der Strahl den Längsträger der zugewandten Seite
    for (let i = 0; i + 1 < auflieger.length; i++) {
      const u = (auflieger[i][0] + auflieger[i + 1][0]) / 2;
      const d = treffer(g, [2, 0.8, u], VON_RECHTS);
      if (!(d > 1.2 && d < 1.6)) fehlt.push(`Längsträger zwischen den Achsen bei ${u.toFixed(2)} m (Durchblick von der Seite)`);
    }
    // … und von hinten auf der Mittellinie in Höhe der Radmitte die letzte Achse (nicht erst die Zugmaschine)
    const letzte = auflieger[auflieger.length - 1];
    const dH = treffer(g, [0, letzte[1], TRUCK_L + 1], VON_HINTEN);
    if (!nahe(dH, TRUCK_L + 1 - letzte[0], 0.15)) fehlt.push('Durchblick von hinten bis unter die Zugmaschine');
    // Stützfüße (unter dem Seitenschutz zu sehen) und Palettenkasten, von der Seite
    if (!(treffer(g, [2, 0.5, 6.6], VON_RECHTS) < 1.4)) fehlt.push('Stützfuß');
    if (!(treffer(g, [2, 0.6, 9.6], VON_RECHTS) < 1.0)) fehlt.push('Palettenkasten');
    if (nah) {
      // Achsbock: unter dem Längsträger kurz vor jeder Achse des Aufliegers (von unten zuerst getroffen, unter der Achse)
      for (const [u, r] of auflieger) if (!(treffer(g, [0.55, 0, u - 0.3], AUF) < r)) fehlt.push(`Achsbock bei ${u} m`);
      // Fußplatte: breiter als der Stützfuß (9 cm neben seiner Mitte von unten getroffen)
      if (!(treffer(g, [0.68 + 0.09, 0, 6.6], AUF) < 0.4)) fehlt.push('Fußplatte');
    }
    return fehlt;
  };
  /** Das Netz ohne die Flächen des Fahrgestells (Gegenprobe): wie der Sattelzug bis zum 17.12.2026. */
  const ohneFahrgestell = (g) => {
    const P = g.attributes.position;
    const UV = g.attributes.uv;
    const I = g.index.array;
    const bleibt = [];
    for (let t = 0; t < I.length; t += 3) {
      const e = [I[t], I[t + 1], I[t + 2]];
      const teil = Math.round(UV.getX(e[0]) * 32 - 0.5);
      const alle = (f) => e.every((i) => f(Math.abs(P.getX(i)), P.getY(i), P.getZ(i) + TRUCK_L / 2));
      const weg = (teil === TEIL.rahmen && alle((x, y, u) => y <= 0.975 && u >= 1)) // Achsen, Längsträger, Achsböcke
        || (teil === TEIL.felge && alle((x, y, u) => y <= 0.975 && u >= 6 && x >= 0.45 && x <= 0.8)) // Halter, Stützfüße
        || (teil === TEIL.lippe && alle((x, y, u) => y >= 0.44 && y <= 0.975 && x <= 1.11 && u >= 8.29 && u <= 10.91)); // Kasten
      if (!weg) bleibt.push(...e);
    }
    const out = g.clone();
    out.setIndex(bleibt);
    return out;
  };
  const [, lkwNah, lkwFern] = netze.find(([k]) => k === 'lkw');
  for (const [name, g, nah] of [['lkw', lkwNah, true], ['lkw fern', lkwFern, false]]) {
    const fehlt = maengel(g, nah);
    ok(fehlt.length === 0, `${name}: Fahrgestell – Achsen von Rad zu Rad, Halter des Unterfahrschutzes, Längsträger, Stützfüße, Palettenkasten${nah ? ', Achsböcke, Fußplatten' : ''}; kein Durchblick unter dem Auflieger${fehlt.length ? ' – es fehlt: ' + fehlt.join('; ') : ''}`);
    const alt = ohneFahrgestell(g);
    const weg = (g.index.count - alt.index.count) / 3;
    const gegen = maengel(alt, nah);
    const soll = RAEDER.length + 2 + (auflieger.length - 1) + 1 + 2 + (nah ? auflieger.length + 1 : 0);
    ok(gegen.length === soll, `${name}, Gegenprobe ohne die ${weg} Dreiecke des Fahrgestells (der Sattelzug bis zum 17.12.2026): ${gegen.length} von ${soll} Mängeln erkannt${gegen.length === soll ? '' : ' – gemeldet: ' + gegen.join('; ')}`);
  }
}

// --- 3. Zeichnen ----------------------------------------------------------------------------------------------
console.log('3. Zeichnen');
ok(!('AUTOS' in vehicles), 'kein Prüfschalter AUTOS mehr (E3)');
const sichtbar = (v) => {
  const m = [];
  v.group.traverseVisible((o) => o.isMesh && o !== v.ground && !(v.blinkL === o || v.blinkR === o) && m.push(o));
  return m;
};
const aufrufe = (ms) => ms.reduce((s, o) => s + (Array.isArray(o.material) ? o.geometry.groups.length : 1), 0);
// Aufrufe nah (fern) je Art; bis Paket B6 nah: Pkw sieben, Sattelzug acht, Polizei elf
const SOLL = { lkw: [5, 3], polizei: [5], begleit: [4], schwer: [4] };
for (const kind of [...Object.keys(CAR_TYPES), 'lkw', 'polizei', 'begleit', 'schwer']) {
  const v = new Vehicle(kind, { color: 0x3f8fd0, plate: 'FD-BR 1', company: 0 });
  const [nahSoll, fernSoll] = SOLL[kind] ?? [2, 1];
  v.setFern(false);
  const nah = sichtbar(v);
  ok(aufrufe(nah) === nahSoll && nah.includes(v.koerper) && v.koerper.material === v.fernMats[0], `${kind}: nah ${aufrufe(nah)} Aufrufe, Körper mit dem Material der Palette`);
  ok(!('neuNah' in v) && !v.body && !v.cab && !v.details, `${kind}: keine Netze des alten Autobaus`);
  v.setBrake(true);
  ok(v.koerper.material === v.fernMats[1], `${kind}: Bremslicht über die zweite Zeile der Palette`);
  v.setBrake(false);
  v.setFern(true);
  const fern = sichtbar(v);
  if (fernSoll) {
    ok(fern.every((o) => v.fern.includes(o)) && aufrufe(fern) === fernSoll && v.fern[0].material === v.fernMats[0], `${kind}: in der Ferne nur die Fernform (${aufrufe(fern)} ${aufrufe(fern) === 1 ? 'Aufruf' : 'Aufrufe'}, dasselbe Material)`);
    v.setBrake(true);
    ok(v.fern[0].material === v.fernMats[1], `${kind}: Bremslicht auch fern`);
    v.setBrake(false);
  } else ok(!v.fern && fern.length === nah.length, `${kind}: bleibt nah (selten, eigene Lichter)`);
  if (kind === 'schwer') {
    // (bis zum 17.12.2026 brachte der Tieflader sechs eigene Reifen ohne Felge mit: Sie steckten halb in den Rädern,
    // die das Netz des Sattelzugs seit Paket B7 selbst hat. Tiefstes Teil der Ladung ist seitdem ihr Unterfahrschutz.)
    v.cargo.geometry.computeBoundingBox();
    const unten = v.cargo.geometry.boundingBox.min.y;
    ok(unten > 0.5, `schwer: Der Tieflader bringt keine zweiten Räder mit (tiefstes Teil der Ladung ${(unten * 100).toFixed(1)} cm über der Straße; Räder und Fahrgestell kommen aus dem Netz des Sattelzugs)`);
  }
}

// --- 4. Geparkte Autos ----------------------------------------------------------------------------------------
console.log('4. Geparkte Autos');
for (const k of ['klein', 'kompakt', 'suv']) for (const grob of [false, true]) {
  const t = parkNetze(CAR_TYPES[k], { tail: 0x5a1414, head: 0x9a9a9a }, grob);
  const n = t.lack.attributes.position.count + t.glas.attributes.position.count + t.rest.attributes.position.count;
  const fahrend = pkwNetz(k, CAR_TYPES[k]);
  ok(!t.lack.index && !!t.lack.attributes.color && n / 3 === netzZahlen(grob ? fahrend.fern : fahrend.geo).dreiecke, `${k}${grob ? ' fern' : ''}: ${n / 3} Dreiecke ohne Index mit Ecken-Farben, so viele wie die fahrende Form`);
  const c = t.lack.attributes.color;
  let weiss = 0;
  for (let i = 0; i < c.count; i++) if (c.getX(i) === 1 && c.getY(i) === 1 && c.getZ(i) === 1) weiss++;
  ok(weiss > c.count / 2, `${k}${grob ? ' fern' : ''}: Lack weiß (die Instanzfarbe färbt ihn), ${weiss} von ${c.count} Ecken`);
}

// --- 5. Aufgesetzte Flächen -------------------------------------------------------------------------------------
// (Audit 9, Befund RD3, 16.12.2026) Laufschrift der Polizei in der Heckscheibe, Kennzeichen, die Folie „POLIZEI“ auf
// den Flanken, Tafeln und Aufkleber sind eigene flache Netze vor der Karosserie. Gemessen längs ihrer Normalen gegen das
// echte Netz der Karosserie (Strahl von außen) liegt jeder Punkt ihrer Fläche – bei der Folie, wo die Schrift steht –
// 1 bis 40 mm davor, und so parallel zur Fläche, dass der Abstand über ein Teil um höchstens 15 mm schwankt: nichts
// steckt darin, nichts steht schräg ab. (Bis Audit 9 lag die Laufschrift seit B7 28° flacher als die Scheibe: oben 5 cm
// darin.)
console.log('5. Aufgesetzte Flächen');
{
  const strahl = new THREE.Raycaster();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const p = new THREE.Vector3();
  const dreieck = new THREE.Triangle();
  // Abstände der Punkte eines Teils (je Dreieck ein Raster) zu den Netzen ziele; schrift(u): nur dort, wo gedruckt ist
  const abstaende = (teil, ziele, schrift) => {
    const g = teil.geometry;
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const idx = g.index ? g.index.array : [...Array(pos.count).keys()];
    const r = { min: Infinity, max: -Infinity, ohne: 0, n: 0 };
    for (let f = 0; f < idx.length; f += 3) {
      a.fromBufferAttribute(pos, idx[f]).applyMatrix4(teil.matrixWorld);
      b.fromBufferAttribute(pos, idx[f + 1]).applyMatrix4(teil.matrixWorld);
      c.fromBufferAttribute(pos, idx[f + 2]).applyMatrix4(teil.matrixWorld);
      dreieck.set(a, b, c).getNormal(n);
      for (let i = 0; i <= 8; i++) {
        for (let j = 0; j <= 8 - i; j++) {
          const [wa, wb] = [i / 8, j / 8];
          const wc = 1 - wa - wb;
          if (schrift && !schrift(uv.getX(idx[f]) * wa + uv.getX(idx[f + 1]) * wb + uv.getX(idx[f + 2]) * wc)) continue;
          p.set(0, 0, 0).addScaledVector(a, wa).addScaledVector(b, wb).addScaledVector(c, wc);
          strahl.set(p.addScaledVector(n, 0.5), n.clone().negate());
          strahl.far = 1;
          const h = strahl.intersectObjects(ziele, false)[0];
          r.n++;
          if (!h) r.ohne++;
          else {
            r.min = Math.min(r.min, h.distance - 0.5);
            r.max = Math.max(r.max, h.distance - 0.5);
          }
        }
      }
    }
    return r;
  };
  const mm = (x) => (x * 1000).toFixed(1);
  for (const kind of [...Object.keys(CAR_TYPES), 'lkw', 'polizei', 'begleit', 'schwer']) {
    const v = new Vehicle(kind, { color: 0x3f8fd0, plate: 'FD-BR 1', company: 0 });
    v.setFern(false);
    if (v.police) v.setPoliceText('POLIZEI GIFHORN');
    v.group.updateMatrixWorld(true);
    const ziele = [v.koerper, v.trailer, v.cargo].filter(Boolean);
    const teile = [['Kennzeichen', v.plate, null]];
    // Tafeln der Transporter und Wohnmobile, Aufkleber der Pkw (seit dem 22.12.2026, models/aufschriften.js)
    if (v.tafel) teile.push(['Tafel', v.tafel, null]);
    if (v.kleber) teile.push(['Aufkleber', v.kleber, null]);
    if (v.police) {
      teile.push(['Laufschrift', v.display, null]);
      // die Folie: das einzige durchsichtige Netz mit Bild außer der Laufschrift; „POLIZEI“ steht auf 22 … 78 % ihrer Länge
      const folie = v.group.children.filter((o) => o.isMesh && o !== v.display && o !== v.plate && o !== v.ground && o.material.map && o.material.transparent);
      ok(folie.length === 1, `${kind}: ${folie.length} Folien statt einer`);
      if (folie.length) teile.push(['Folie', folie[0], (u) => u >= 0.22 && u <= 0.78]);
    }
    for (const [name, teil, schrift] of teile) {
      const r = abstaende(teil, ziele, schrift);
      ok(r.n > 0 && !r.ohne && r.min >= 0.001 && r.max <= 0.04 && r.max - r.min <= 0.015,
        `${kind}: ${name} ${mm(r.min)} … ${mm(r.max)} mm vor der Karosserie (${r.ohne} von ${r.n} Punkten ohne Fläche dahinter)`);
    }
  }
}

Math.random = zufall;
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nalle Prüfungen bestanden');
process.exit(fails ? 1 : 0);

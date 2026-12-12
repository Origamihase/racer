// Neuer Bauplan der Autos (Stylized 3D, Ausbaustufe B6 Gate 2, Prototyp hinter __MA.autos; src/models/autobau.js),
// ohne Grafik:
// node tools/autobau-test.mjs
//   1. Bau je Typ (acht Pkw-Typen und die Zugmaschine des Sattelzugs): Dreiecke und Ecken im Budget, Ecken geteilt
//      (Michaels Regel vom 12.12.: keine zwei Ecken am selben Ort mit gleicher Spalte, gleicher Lage und gleicher
//      Normale), keine doppelten Flächen, links und rechts gleich, Spalten nur aus der Palette der Fernform.
//   2. Räder: stehen auf dem Boden (kein Schweben), ragen nicht über die Flanke hinaus, die Lauffläche bleibt unter
//      der Kante ihres Radlaufs (kein Durchstoßen des Blechs nach oben).
//   3. Zeichnen: ohne Schalter ist die neue Form unsichtbar und das Spiel zeichnet wie vorher; mit Schalter ein Netz
//      mit dem Material der Fernform (dasselbe Objekt: kein neues Programm, keine neue Textur), Bremsen über dessen
//      zweite Zeile; Pkw zwei Aufrufe statt sechs, Sattelzug fünf statt sieben.
//   4. Geparkte Autos (Stadtbaukasten): dieselbe Form ohne Index mit Ecken-Farben, Lack weiß für die Instanzfarbe.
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
const { Vehicle, CAR_TYPES, AUTOS } = await import('../src/models/vehicles.js');

// --- 1. Bau ---------------------------------------------------------------------------------------------------
console.log('1. Bau');
// Budget: die alte Nahform hatte je Pkw 7.756 bis 9.504 Dreiecke und 6.397 bis 6.980 Ecken in sechs Netzen. Die neue
// lag in Runde 1 bei 1.500 bis 1.750 Dreiecken und Ecken; Runde 2 (Michael, 12.12.: rundere Räder mit 18 statt 12
// Segmenten, harte Kanten an Schweller, Flanke und Schulter) hebt sie auf 1.700 bis 1.950. Zugmaschine alt 1.968
// Dreiecke in vier Netzen, neu rund 1.900 (zehn Räder). Die Grenzen lassen gut 10 % Luft über dem Bau.
const BUDGET = { dreiecke: 2150, ecken: 2150 };
const BUDGET_LKW = { dreiecke: 2100, ecken: 2350 };
// Im Spiel entstehen die Netze in ohneWurf (src/util.js, models/vehicles.js prewarmVehicles): Die Zufallsfolge des
// Spiels bleibt im Takt, ohne Schalter läuft alles wie vorher.
const w0 = wuerfe;
const TRUCK_L = 16.5;
const RAEDER = [[1.35, 0.52, 0.32], [4.9, 0.52, 0.55], [13.3, 0.48, 0.5], [14.6, 0.48, 0.5], [15.9, 0.48, 0.5]];
const netze = [];
ohneWurf(() => {
  for (const k of Object.keys(CAR_TYPES)) netze.push([k, pkwNetz(k, CAR_TYPES[k]).geo]);
  netze.push(['lkw', lkwNetz(TRUCK_L, RAEDER).geo]);
});
ok(wuerfe === w0, `der Bau in ohneWurf zieht keine Zahl aus der Folge des Spiels (${wuerfe - w0})`);
const spalten = new Set(Object.values(TEIL));
// Doppelt ist eine Ecke, die eine andere am selben Ort mit gleicher Spalte, Lage und (fast) gleicher Normale schon
// gibt: Die hätte geteilt sein können. Getrennte Normalen sind gewollt (Knick über KANTE oder Grenze einer Glättgruppe).
const GLEICH = Math.cos((1 * Math.PI) / 180);
for (const [k, g] of netze) {
  const z = netzZahlen(g);
  const B = k === 'lkw' ? BUDGET_LKW : BUDGET;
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
  ok(fremd === 0 && Math.max(...spalten) < 32, `${k}: Spalten nur aus der Palette der Fernform (${spalten.size} von 32 belegt)`);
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
  const alle = new Set(Array.from({ length: P.count }, (_, i) => ort(i)));
  let einseitig = 0;
  for (let i = 0; i < P.count; i++) if (!alle.has(`${Math.round(-P.getX(i) * 1e3)},${Math.round(P.getY(i) * 1e3)},${Math.round(P.getZ(i) * 1e3)}`)) einseitig++;
  ok(einseitig === 0, `${k}: links und rechts gleich (${einseitig} Ecken ohne Gegenstück)`);
}

// --- 2. Räder -------------------------------------------------------------------------------------------------
console.log('2. Räder');
for (const [k, g] of netze) {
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

// --- 3. Zeichnen ----------------------------------------------------------------------------------------------
console.log('3. Zeichnen');
const sichtbar = (v) => {
  const m = [];
  v.group.traverseVisible((o) => o.isMesh && o !== v.ground && !(v.blinkL === o || v.blinkR === o) && m.push(o));
  return m;
};
const aufrufe = (ms) => ms.reduce((s, o) => s + (Array.isArray(o.material) ? o.geometry.groups.length : 1), 0);
ok(AUTOS.neu === false, 'ohne ?autos=neu ist der Schalter aus');
for (const kind of [...Object.keys(CAR_TYPES), 'lkw']) {
  const v = new Vehicle(kind, { color: 0x3f8fd0, plate: 'FD-BR 1', company: 0 });
  v.setFern(false);
  const alt = sichtbar(v);
  ok(!!v.neuNah && v.neuNah.every((o) => !o.visible), `${kind}: neue Form gebaut und unsichtbar (${aufrufe(alt)} Aufrufe wie bisher)`);
  AUTOS.neu = true;
  v.setFern(false);
  const neu = sichtbar(v);
  const soll = kind === 'lkw' ? 5 : 2;
  ok(aufrufe(neu) === soll && aufrufe(neu) < aufrufe(alt), `${kind}: neu ${aufrufe(neu)} Aufrufe statt ${aufrufe(alt)}`);
  ok(v.neuNah[0].material === v.fernMats[0] && v.fern[0].material === v.fernMats[0], `${kind}: Material der Fernform (dasselbe Objekt, kein neues Programm, keine neue Textur)`);
  v.setBrake(true);
  ok(v.neuNah[0].material === v.fernMats[1], `${kind}: Bremslicht über die zweite Zeile der Palette`);
  v.setBrake(false);
  v.setFern(true);
  ok(sichtbar(v).every((o) => v.fern.includes(o)), `${kind}: in der Ferne nur die Fernform`);
  AUTOS.neu = false;
  v.setFern(false);
  ok(sichtbar(v).length === alt.length && v.neuNah.every((o) => !o.visible), `${kind}: Schalter aus, wieder die alte Form`);
}

// --- 4. Geparkte Autos ----------------------------------------------------------------------------------------
console.log('4. Geparkte Autos');
for (const k of ['klein', 'kompakt', 'suv']) {
  const t = parkNetze(CAR_TYPES[k], { tail: 0x5a1414, head: 0x9a9a9a });
  const n = t.lack.attributes.position.count + t.glas.attributes.position.count + t.rest.attributes.position.count;
  ok(!t.lack.index && !!t.lack.attributes.color && n / 3 === netzZahlen(pkwNetz(k, CAR_TYPES[k]).geo).dreiecke, `${k}: ${n / 3} Dreiecke ohne Index mit Ecken-Farben, so viele wie die fahrende Form`);
  const c = t.lack.attributes.color;
  let weiss = 0;
  for (let i = 0; i < c.count; i++) if (c.getX(i) === 1 && c.getY(i) === 1 && c.getZ(i) === 1) weiss++;
  ok(weiss > c.count / 2, `${k}: Lack weiß (die Instanzfarbe färbt ihn), ${weiss} von ${c.count} Ecken`);
}

Math.random = zufall;
console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nalle Prüfungen bestanden');
process.exit(fails ? 1 : 0);

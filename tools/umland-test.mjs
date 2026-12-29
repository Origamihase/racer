// Aus dem Korb des Ballons sieht man eine Landschaft und keine Kulisse (#631; der Eigentümer, 29.12.2026: „Ich glaube, dass bei der
// Heißluftballonfahrt wieder der ungute Kulisseneffekt kommt“): Hinter der Häuserzeile von Warstein lag nur leere Wiese, dahinter ein weißer
// Streifen und davor gemalte Hügel. Geprüft wird das Umland (src/world/xxl/umland-plan.js, umland.js) für mehrere Fahrten und Jahreszeiten:
//
//   1. Rundum zu: In jeder Richtung, in die eine Kamera im Korb schaut, steigt das Land bis über die Augenhöhe. Bodennebel, leere Wiese und
//      der Fuß der gemalten Hügel sind nirgends zu sehen. Und das Netz hat kein Loch.
//   2. Ein Ort: Häuser, Kirche, Gärten. Kein Haus steht in einem anderen, in einem Haus der Hauptstraße oder auf einer Straße.
//   3. Alles steht auf dem Boden, und am Weg der Straße bleibt es flach: Dort steht der Wald der Strecke.
//   4. Es kommt in kleinen Teilen, bleibt unter der Zahl an Bäumen, die gemessen flüssig ist, und ist nur beim Besuch zu sehen.
//   5. Jahreszeiten: Im Winter sind die Kühe im Stall und die Buchen kahl.
// node tools/umland-test.mjs
import { abschnitt, city } from './lib/parkluecke.mjs';

const { places } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { eckpunkte, lueckeZu } = await import('../src/world/xxl/dorf.js');
const { AUGE, KIRCHE, LAND, ORT, hoehe, umlandPlan } = await import('../src/world/xxl/umland-plan.js');
const { umlandRaten } = await import('../src/world/xxl/umland.js');
const { BALLON_SHOTS, OBEN } = await import('../src/scenes/ballon.js');
const { PropSet } = await import('../src/world/xxl/forest.js');
const { ballonRaten } = await import('../src/world/xxl/ballon.js');
const { Group, Vector3 } = await import('three');

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (c) return;
  fehler++;
  if (fehler <= 40) console.log('FEHLER: ' + msg);
};

// --- 1. Rundum zu --------------------------------------------------------------------------------------------------------------------------
const imKorb = Object.values(BALLON_SHOTS).filter((s) => s.bei);
ok(imKorb.length > 5, 'keine Bilder aus dem Korb');
const hoechstes = OBEN + Math.max(...imKorb.map((s) => s.pos[1])) + 0.6; // (samt Boden des Korbs)
ok(AUGE.y >= hoechstes, `Die Kamera ist ${hoechstes.toFixed(1)} m hoch, gerechnet ist mit ${AUGE.y}`);
for (const s of imKorb) ok(s.look[2] < s.pos[2] && Math.abs(s.look[0] - s.pos[0]) < s.pos[2] - s.look[2], 'Eine Kamera im Korb schaut nicht in Fahrtrichtung: Hinter dem Korb ist nichts gebaut');
/** Höchster Punkt des Lands in der Richtung w (Grad, 0: die Straße entlang), als Winkel über der Waagrechten. */
function kamm(w) {
  const [a, b] = [Math.sin((w * Math.PI) / 180), Math.cos((w * Math.PI) / 180)];
  let hoch = -90;
  for (let d = 20; ; d += 5) {
    const [x, u] = [AUGE.x + d * a, AUGE.u + d * b];
    if (Math.abs(x) > LAND.aussen - 16 || u > LAND.u1 - 16 || u < LAND.u0) return hoch;
    hoch = Math.max(hoch, (Math.atan2(hoehe(x, u) - AUGE.y, d) * 180) / Math.PI);
  }
}
for (let w = -90; w <= 90; w += 1) ok(kamm(w) > 0, `Bei ${w}° sieht man über das Land hinaus (${kamm(w).toFixed(1)}°)`);

// --- 3. Am Weg der Straße bleibt es flach -----------------------------------------------------------------------------------------------------
for (let u = LAND.u0; u < LAND.riegel; u += 7) for (let x = -LAND.waldrand; x <= LAND.waldrand; x += 4) ok(hoehe(x, u) < 0.001, `Bei (${x}, ${u}) steigt der Boden neben der Straße (${hoehe(x, u).toFixed(2)} m)`);
for (let u = LAND.u0; u < ORT.ende; u += 7) for (let x = -ORT.breit; x <= ORT.breit; x += 6) ok(hoehe(x, u) < 1, `Bei (${x}, ${u}) steht der Ort am Hang (${hoehe(x, u).toFixed(2)} m)`);

/** Höhe des gebauten Netzes senkrecht unter (x, u), null: kein Dreieck. */
function bodenVon({ attributes: { position: P }, index: { array: I } }) {
  const kasten = new Map();
  const nr = (x, u) => Math.floor(x / 20) * 1000 + Math.floor(u / 20);
  for (let i = 0; i < I.length; i += 3) {
    const e = [0, 1, 2].map((k) => [P.getX(I[i + k]), -P.getZ(I[i + k]), P.getY(I[i + k])]);
    const [xs, us] = [0, 1].map((a) => e.map((q) => q[a]));
    for (let x = Math.floor(Math.min(...xs) / 20); x <= Math.floor(Math.max(...xs) / 20); x++) for (let u = Math.floor(Math.min(...us) / 20); u <= Math.floor(Math.max(...us) / 20); u++) {
      const n = x * 1000 + u;
      if (!kasten.has(n)) kasten.set(n, []);
      kasten.get(n).push(e);
    }
  }
  return (x, u) => {
    let hoch = null;
    for (const [[x0, u0, y0], [x1, u1, y1], [x2, u2, y2]] of kasten.get(nr(x, u)) ?? []) {
      const n = (x1 - x0) * (u2 - u0) - (x2 - x0) * (u1 - u0);
      const a = ((x - x0) * (u2 - u0) - (x2 - x0) * (u - u0)) / n;
      const b = ((x1 - x0) * (u - u0) - (x - x0) * (u1 - u0)) / n;
      if (a > -1e-6 && b > -1e-6 && a + b < 1 + 1e-6) hoch = Math.max(hoch ?? -Infinity, y0 + a * (y1 - y0) + b * (y2 - y0));
    }
    return hoch;
  };
}

// --- 2. bis 5. Mehrere Fahrten ----------------------------------------------------------------------------------------------------------------
new PropSet(new Group()).fill([[]], 0); // (die Bäume der Strecke gibt es im Spiel dann schon)
const wo = places.findIndex((p) => p.name === 'Warstein');
const zahl = (U, ...formen) => [...U.dinge, ...U.wald].filter(([f]) => formen.includes(f)).length;
for (const [monat, tag] of [[0, 20], [4, 5], [6, 10], [9, 20], [10, 25]]) {
  const was = `${tag}.${monat + 1}.`;
  const k = kalender(Date.UTC(2027, monat, tag, 12), 'datum', monat);
  const plan = townPlan(city, abschnitt(places[wo], false), '', k);
  const raten = umlandRaten(plan, k);
  let teile = 0;
  let langsam = 0;
  let wobei = 0;
  let L = null;
  while (!L) {
    const t = performance.now();
    const r = raten.next();
    const ms = performance.now() - t;
    teile++;
    if (ms > langsam) [langsam, wobei] = [ms, teile];
    if (r.done) L = r.value;
  }
  ok(teile > 100, `${was}: Das Umland kommt in nur ${teile} Teilen`);
  if (langsam > 40) console.log(`Meldung: ${was}: Der langsamste Teil (${wobei} von ${teile}) dauert ${langsam.toFixed(0)} ms`);
  const U = L.plan;
  ok(!L.group.visible, `${was}: Das Umland ist schon vor dem Besuch zu sehen`);
  L.zeige(true);
  ok(L.group.visible, `${was}: Beim Besuch fehlt das Umland`);

  // Häuser
  const haeuser = U.dinge.filter(([f]) => ['bergischhaus', 'siedlungshaus', 'fachwerkhof', 'fachwerkscheune', KIRCHE.name].includes(f));
  ok(haeuser.length >= 60, `${was}: nur ${haeuser.length} Häuser`);
  ok(haeuser.filter(([f]) => f === KIRCHE.name).length === 1, `${was}: Die Kirche fehlt`);
  for (const seite of [-1, 1]) ok(haeuser.filter(([, x]) => x * seite > 0).length >= 22, `${was}: ${seite < 0 ? 'Links' : 'Rechts'} der Straße stehen zu wenige Häuser`);
  const bauten = U.bauten.filter((o) => o.a[0] ** 2 + o.a[1] ** 2 < 380); // (ohne den freien Platz um die Kirche)
  for (const [i, a] of bauten.entries()) for (const b of bauten.slice(i + 1)) ok(lueckeZu(a, b) > 1.5, `${was}: Zwei Häuser stehen ineinander, bei (${a.d.toFixed(0)}, ${a.s.toFixed(0)})`);
  const alte = plan.items.filter((i) => i.fp?.h > 2.5 && i.fp.hw > 1.5).map(({ fp }) => {
    const [c, s] = [Math.cos(fp.ang ?? 0), Math.sin(fp.ang ?? 0)];
    return { d: fp.cx, s: -fp.cz, a: [c * fp.hw, s * fp.hw], b: [-s * fp.hd, c * fp.hd] };
  });
  ok(alte.length > 40, `${was}: Der Ort hat nur ${alte.length} Häuser`);
  for (const a of bauten) {
    for (const b of alte) ok(Math.hypot(a.d - b.d, a.s - b.s) > 40 || lueckeZu(a, b) > 0.3, `${was}: Ein Haus steht in einem der Hauptstraße, bei (${a.d.toFixed(0)}, ${a.s.toFixed(0)})`);
    for (const { L: P, breit } of U.linien) if (P.length > 2) for (const [x, u] of P) {
      const e = eckpunkte(a);
      const drin = e.every(([d0, s0], i) => {
        const [d1, s1] = e[(i + 1) % 4];
        return ((d1 - d0) * (u - s0) - (s1 - s0) * (x - d0)) * Math.sign((e[1][0] - e[0][0]) * (e[2][1] - e[0][1]) - (e[1][1] - e[0][1]) * (e[2][0] - e[0][0])) > 0;
      });
      ok(!drin && e.every(([d, s]) => Math.hypot(d - x, s - u) > breit / 2), `${was}: Ein Haus steht auf einer Straße, bei (${x.toFixed(0)}, ${u.toFixed(0)})`);
    }
  }
  // nichts auf der Hauptstraße
  for (const [f, x, u] of [...U.dinge, ...U.wald]) ok(Math.abs(x) > 34 || u > LAND.riegel, `${was}: ${f} steht an der Hauptstraße, bei (${x.toFixed(0)}, ${u.toFixed(0)})`);
  // Alles auf dem Boden, und zwar auf dem gebauten Netz, nicht auf der gerechneten Höhe: Am äußeren Rand hingen Bäume neben dem Boden in der
  // Luft (Codex, 29.12.2026), und am steilen Hang steckten andere bis zu drei Meter darin
  const boden = bodenVon(L.group.getObjectByName('Felder und Hügel').geometry);
  for (const [f, x, u, y] of [...U.dinge, ...U.wald]) {
    if (Math.abs(x) < LAND.innen + 30 && u > ORT.ende - 10 && u < LAND.riegel) continue; // (der Boden der Strecke)
    const b = boden(x, u);
    ok(b !== null, `${was}: Unter ${f} ist kein Boden, bei (${x.toFixed(0)}, ${u.toFixed(0)})`);
    ok(b === null || (y - b < 0.06 && b - y < 1.8), `${was}: ${f} steht ${(y - b).toFixed(2)} m über dem gebauten Boden, bei (${x.toFixed(0)}, ${u.toFixed(0)})`);
  }
  // Grenzen: gemessen am 29.12.2026 bis 7000 Pflanzen und Häuser, dabei höchstens 2,3 Mio. Dreiecke im Bild (Cockpit: bis 3 Mio.)
  ok(U.dinge.length + U.wald.length < 8600, `${was}: ${U.dinge.length + U.wald.length} Bäume und Häuser`);

  // Das Netz: Jede Kante, die nur zu einem Dreieck gehört, liegt am Rand des Lands oder am Rand eines Wegs
  if (monat === 9) {
    const { position } = L.group.getObjectByName('Felder und Hügel').geometry.attributes;
    const I = L.group.getObjectByName('Felder und Hügel').geometry.index.array;
    const ecke = (i) => `${position.getX(i).toFixed(2)} ${position.getZ(i).toFixed(2)}`;
    const kanten = new Map();
    const erdwege = position.count - U.linien.filter((l) => l.erde).reduce((n, l) => n + 2 * l.L.length, 0);
    for (let i = 0; i < I.length; i += 3) if (I[i] < erdwege) for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) {
      const [a, b] = [I[i + p], I[i + q]];
      const key = [ecke(a), ecke(b)].sort().join('|');
      kanten.set(key, [(kanten.get(key)?.[0] ?? 0) + 1, position.getX(a), -position.getZ(a), position.getX(b), -position.getZ(b)]);
    }
    const [vorn, hinten] = [ORT.ende - ((ORT.ende - LAND.u0) % LAND.zelle), LAND.riegel];
    let rand = 0;
    for (const [n, x0, u0, x1, u1] of kanten.values()) {
      if (n > 1) continue;
      rand++;
      const amRand = (x, u) => Math.abs(x) > LAND.aussen - 16 || u < LAND.u0 + 16 || u > LAND.u1 - 16 || Math.abs(x) <= LAND.innen + 0.01 || (Math.abs(x) <= LAND.innen + 30.01 && u >= vorn - 0.01 && u <= hinten + 0.01);
      ok(amRand(x0, u0) && amRand(x1, u1), `Im Land ist ein Loch, bei (${x0.toFixed(0)}, ${u0.toFixed(0)})`);
    }
    ok(rand > 200 && kanten.size > 8000, `Das Netz hat ${kanten.size} Kanten, ${rand} davon am Rand`);
  }

  // Jahreszeit
  const kuehe = zahl(U, 'schwarzbunt', 'rind');
  ok(monat >= 4 && monat <= 6 ? kuehe > 5 : monat !== 0 || kuehe === 0, `${was}: ${kuehe} Kühe auf der Weide`);
  ok(monat === 0 ? zahl(U, 'bucheWinter') > 200 && !zahl(U, 'buche', 'decid') : monat !== 6 || (zahl(U, 'buche') > 200 && !zahl(U, 'bucheWinter')), `${was}: Die Buchen tragen das falsche Laub`);
  L.dispose();
}

// Vom Wagen aus bleibt Warstein, wie es war: Das Umland ist nur beim Besuch da
{
  const plan = townPlan(city, abschnitt(places[wo], false), '');
  const raten = ballonRaten(city, plan, null);
  let r = raten.next();
  while (!r.done) r = raten.next();
  const ort = r.value;
  const da = () => ort.umland.group.visible;
  ok(!da(), 'Das Umland ist vor dem Besuch zu sehen');
  ort.spielt(true);
  ok(da(), 'Beim Besuch fehlt das Umland');
  ort.ruhe();
  ok(!da(), 'Nach dem Besuch bleibt das Umland stehen');
  ort.probe();
  ok(da(), 'Im Bild im Dunkeln fehlt das Umland: Dann stockt es beim Abheben');
  // (im Rahmen des Orts: Die Kirche steht, wo der Plan sie hat, und nicht um den Korb gedreht oder verschoben)
  ort.group.updateMatrixWorld(true);
  const [x, y, z] = [0, 0, 0].map((_, i) => ort.umland.group.matrixWorld.elements[12 + i]);
  ok(Math.hypot(x, y, z) < 1e-6 && Math.abs(ort.umland.group.matrixWorld.elements[0] - 1) < 1e-6, `Das Umland liegt um (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}) daneben`);
  const korb = ort.fahrt.getWorldPosition(new Vector3());
  ok(Math.hypot(korb.x - AUGE.x, -korb.z - AUGE.u) < 8, `Der Korb steigt bei (${korb.x.toFixed(0)}, ${(-korb.z).toFixed(0)}) auf, gerechnet ist mit (${AUGE.x}, ${AUGE.u})`);
  ort.dispose();
}

// Zweimal gerechnet ist zweimal dasselbe
const wieder = [0, 1].map(() => JSON.stringify(umlandPlan(null, [[60, 300, 6]])));
ok(wieder[0] === wieder[1], 'Dasselbe Umland sieht beim zweiten Mal anders aus');

console.log(fehler ? `umland-test: ${fehler} Fehler in ${geprueft} Prüfungen` : `umland-test: in Ordnung, ${geprueft} Prüfungen`);
process.exit(fehler ? 1 : 0);

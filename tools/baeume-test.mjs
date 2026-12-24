// Die neuen Bäume (Stylized 3D, Ausbaustufe B4 Gate 1, ausgerollt in B5; src/world/kit/baeume.js), rein aus Geometrie
// (keine Blattkarten, keine Textur, kein eigenes Programm), ohne Grafik:
// node tools/baeume-test.mjs
//   1. Bau: drei Bereiche (nah, mittel, fern), Dreiecke im Budget, Ecken geteilt (Michaels Regel vom 12.12.), alles
//      in der Hüllkugel der Pflanze vor B4 (die Reihen sind mit ihr gerechnet), Wind und Schattierung, keine
//      Atlas-Koordinaten. Wie gleich die gröberen Formen der Nahform sind, prüft tools/formen-test.mjs.
//   2. Farben: Farbton der Palette; beim Laubbaum die Unterseiten der Etagen deutlich dunkler und kühler als die
//      Oberseiten; der Busch hat Blüten.
//   3. Zeichnen in den Reihen: ein Material, höchstens ein Aufruf je Form und Stück; Blattatlas, Kartenzeichnung und
//      der Prüfschalter des Prototyps (__MA.baeume, world/baumwechsel.js) sind fort (E3).
//   4. Die Laubbäume der Orte (kit/street.js, polsterKrone) sind oben so kräftig grün wie die der Landschaft. Bis zum
//      23.12.2026 waren sie auf das Anderthalbfache aufgehellt und standen in der Sonne cremeweiß da.
import * as THREE from 'three';

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const { neuePflanze, pflanzenZahlen, FARBEN } = await import('../src/world/kit/baeume.js');
const { windGeo, WIND } = await import('../src/world/wind.js');
const { istWeich, weichheit, NADEL, RINDE } = await import('../src/curve.js');
const { PAL } = await import('../src/world/kit/palette.js');
const { oklab, farbton } = await import('./lib/stilmass.mjs');

// --- 1. Bau ---------------------------------------------------------------------------------------------------
console.log('1. Bau');
// Laubbaum: Michaels Vorgabe vom 12.12. (etwa 300 bis 450). Busch: fünf runde Polster mit zwei Ringen und fünf Blüten,
// mehr als die alte Form (148), auf dem Adreno zählt die Fläche, nicht die Dreiecke (Laptop-Messung B4). Fichte wie
// angenommen.
const BUDGET = { decid: [300, 450], conifer: [150, 180], bush: [150, 240] };
// Ecken der Nahform (jede zählt der Vertex-Shader mit Biegung, Wind und Licht voll): Runde 3 hatte die Polster facettiert,
// jede Fläche mit eigenen Ecken, und kostete auf dem Adreno bis +1,2 ms (Laptop-Messung 12.12.). Seither teilen die
// Polster ihre Ecken; die Grenze lässt etwa 10 % Luft über dem Bau.
const ECKEN = { decid: 350, conifer: 240, bush: 175 };
// Ecken der gröberen Formen: Sie stehen ab 120 und 300 m zu Hunderten in einer Reihe, auf dem Adreno zählt jede.
// Polster und Quirle teilen ihre Ecken (die Fichte ab der Mittelform auch die Spitze jedes Quirls); die Grenze lässt
// etwa 10 % Luft über dem Bau
const ECKEN_GROB = { decid: [165, 95], conifer: [128, 62], bush: [48, 27] };
// Hüllkugel der Pflanzen vor Paket B4 (nature.js dropInGeo, main d26eac4): Mitte und Halbmesser in Metern
const HUELLE = { decid: [[-0.0373, 3.8966, 0.0846], 4.2277], conifer: [[0, 4.5, 0], 4.812], bush: [[0.0642, 0.7866, 0], 1.7546] };
for (const art of ['decid', 'conifer', 'bush']) {
  const S = { center: new THREE.Vector3(...HUELLE[art][0]), radius: HUELLE[art][1] };
  const g = neuePflanze(art);
  const F = g.userData.formen;
  const z = pflanzenZahlen(art);
  ok(F.length === 3 && F.every(Boolean), `${art}: drei Bereiche nah, mittel, fern`);
  const [lo, hi] = BUDGET[art];
  ok(z[0] >= lo && z[0] <= hi, `${art}: Nahform ${z[0]} Dreiecke (Budget ${lo} bis ${hi})`);
  ok(z[1] < z[0] && z[2] < z[1], `${art}: Mittelform ${z[1]}, Fernform ${z[2]} gröber als die Nahform`);
  const ecken = F.map((f) => {
    const e = new Set();
    for (let k = f.start; k < f.start + f.count; k++) e.add(g.index.getX(k));
    return e.size;
  });
  ok(ecken[0] <= ECKEN[art], `${art}: Nahform ${ecken[0]} Ecken (höchstens ${ECKEN[art]}, geteilt statt facettiert)`);
  ok(ecken[1] <= ECKEN_GROB[art][0] && ecken[2] <= ECKEN_GROB[art][1], `${art}: Mittelform ${ecken[1]}, Fernform ${ecken[2]} Ecken (höchstens ${ECKEN_GROB[art].join(' und ')})`);
  ok(!g.attributes.uv && Object.keys(g.attributes).sort().join() === 'color,cwForm,normal,position',
    `${art}: dieselben Attribute wie die Pflanzen vor B4, ohne Atlas-Koordinaten (${Object.keys(g.attributes).join(', ')})`);
  // Hüllkugel: Die Reihen rechnen mit der Kugel der Geometrie selbst (scenery.js inst.ball, xxl/forest.js ball), über
  // alle drei Formen; was übersteht, wird also richtig weggelassen. Die gröberen Formen sind für dieselbe Fläche etwas
  // breiter gestreckt (Fichte fern etwas höher); gegen die Pflanze vor B4 stehen sie bis 0,3 m über, so bleiben die
  // Abstände der Pflanzungen (scenery.js DECID_CROWN, TREE_ROOM) stimmig
  const P = g.attributes.position;
  let over = -Infinity;
  for (let i = 0; i < P.count; i++) over = Math.max(over, Math.hypot(P.getX(i) - S.center.x, P.getY(i) - S.center.y, P.getZ(i) - S.center.z) - S.radius);
  ok(over <= 0.3, `${art}: alle drei Formen höchstens 0,3 m über der Hüllkugel der Pflanze vor B4 (größter Überstand ${over.toFixed(3)} m)`);
  const w = windGeo(g);
  const ws = w.attributes.cwWind;
  let wmax = 0;
  for (let i = 0; i < ws.count; i++) wmax = Math.max(wmax, ws.getX(i));
  ok(wmax <= 1 + 1e-6 && WIND.rain * WIND.peak <= WIND.max + 1e-9, `${art}: Wind höchstens ${WIND.max} m`);
  // Laub organisch (weich), an seiner Weichheit erkennt der Shader Blätter und Nadeln; der Stamm ist hart und hat Rinde
  const cf = w.attributes.cwForm;
  const zahl = {};
  for (let k = F[0].start; k < F[0].start + F[0].count; k++) {
    const v = weichheit(cf.getX(w.index.getX(k)));
    zahl[v] = (zahl[v] ?? 0) + 1;
  }
  const laub = art === 'conifer' ? NADEL : 1;
  ok(zahl[laub] > F[0].count * 0.5 && Object.keys(zahl).every((v) => [String(laub), String(RINDE)].includes(v)), `${art}: Laub der Nahform organisch (Ecken je Weichheit: ${Object.entries(zahl).map((e) => e.join(' × ')).join(', ')})`);
}

// --- 2. Farben ------------------------------------------------------------------------------------------------
console.log('2. Farben');
const lch = (v) => {
  const [L, a, b] = oklab((v >> 16) & 255, (v >> 8) & 255, v & 255);
  return [L, Math.hypot(a, b), farbton(a, b)];
};
for (const art of ['decid', 'bush']) for (const x of FARBEN[art]) {
  const h = lch(x)[2];
  ok(h >= 133 && h <= 144, `${art}: Laub ${x.toString(16)} bei ${h.toFixed(1)}° (Kronen 135 bis 142°, ±2° für den Verlauf)`);
}
for (const x of FARBEN.conifer) {
  const h = lch(x)[2];
  const ref = lch(PAL.conifer[0])[2];
  ok(Math.abs(h - ref) <= 6, `conifer: ${x.toString(16)} bei ${h.toFixed(1)}° (Palette ${ref.toFixed(1)}°)`);
}
// Laubbaum: Ober- und Unterseiten der Etagen (Normale nach oben, nach unten) im Mittel
const lin2s = (c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
const seiten = (art, gruen = true) => {
  const g = neuePflanze(art);
  const F = g.userData.formen[0];
  const C = g.attributes.color;
  const N = g.attributes.normal;
  const W = g.attributes.cwForm;
  const acc = { oben: [0, 0, 0, 0], unten: [0, 0, 0, 0], weiss: 0 };
  for (let k = F.start; k < F.start + F.count; k++) {
    const i = g.index.getX(k);
    if (!istWeich(W.getX(i))) continue;
    if (C.getX(i) > 0.6 && C.getZ(i) > 0.6) {
      acc.weiss++;
      continue;
    }
    const t = N.getY(i) > 0.5 ? 'oben' : N.getY(i) < -0.2 ? 'unten' : null;
    if (!t || !gruen) continue;
    acc[t][0] += C.getX(i);
    acc[t][1] += C.getY(i);
    acc[t][2] += C.getZ(i);
    acc[t][3]++;
  }
  const lchOf = (a) => {
    const [L, A, B] = oklab(...a.slice(0, 3).map((x) => lin2s(x / a[3])));
    return [L, farbton(A, B)];
  };
  return { oben: lchOf(acc.oben), unten: acc.unten[3] ? lchOf(acc.unten) : null, weiss: acc.weiss };
};
const d = seiten('decid');
ok(d.unten && d.unten[0] <= d.oben[0] * 0.85, `decid: Unterseiten dunkler (L ${d.unten && d.unten[0].toFixed(3)} gegen ${d.oben[0].toFixed(3)} oben)`);
ok(d.unten && d.unten[1] > d.oben[1] && d.oben[1] >= 133 && d.unten[1] <= 144, `decid: Unterseiten kühler (Farbton ${d.unten && d.unten[1].toFixed(1)}° gegen ${d.oben[1].toFixed(1)}° oben, beide im Fenster)`);
const bu = seiten('bush', false);
ok(bu.weiss >= 5 * 10, `bush: Blüten (${bu.weiss / 10} mit je fünf hellen Spitzen)`);
{
  // Unterkante im Boden: der Rand jedes Polsters liegt unter null (keine Kerbe zwischen Busch und Wiese)
  const g = neuePflanze('bush');
  const F = g.userData.formen[0];
  const P = g.attributes.position;
  let tief = Infinity;
  for (let k = F.start; k < F.start + F.count; k++) tief = Math.min(tief, P.getY(g.index.getX(k)));
  ok(tief <= -0.03, `bush: Unterkante im Boden (tiefste Ecke ${tief.toFixed(3)} m)`);
}

// --- 4. Zeichnen in den Reihen ------------------------------------------------------------------------------
console.log('3. Zeichnen in den Reihen');
const RC = await import('../src/world/rowcull.js');
const TX = await import('../src/textures.js');
const { RowCull, cullByRows, ROW } = RC;
ok(!('KARTEN' in RC) && !('blattAtlas' in TX) && !('karten' in RC.rowStats), 'kein Blattatlas, keine Kartenzeichnung, kein Kartenzähler');
const cull = new RowCull();
const rows = 12;
cull.reset(rows);
const JE = 40; // Bäume je Reihe (genug, dass kein Stück zum Nachbarn fällt, rowcull.js STUECK)
const mat = new THREE.MeshBasicMaterial();
const mesh = cullByRows(new THREE.InstancedMesh(neuePflanze('decid'), mat, rows * JE), cull);
mesh.userData.rowStart = new Uint32Array(rows + 1);
const _m = new THREE.Matrix4();
for (let r = 0; r < rows; r++) {
  // je Reihe JE Bäume 6 m neben der Straße, Reihe r bei z = −r · ROW
  for (let j = 0; j < JE; j++) mesh.setMatrixAt(r * JE + j, _m.makeTranslation(6, 0, -r * ROW - (ROW * (j + 0.5)) / JE));
  mesh.userData.rowStart[r + 1] = (r + 1) * JE;
  cull.add(r, 6, 4, -r * ROW - ROW / 2, 4.3, 1);
}
mesh.userData.rowTotal = rows * JE;
mesh.updateMatrixWorld(true);
const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 2000);
cam.position.set(0, 1.4, 0);
cam.lookAt(0, 1.4, -100);
cam.updateMatrixWorld(true);
cam.updateProjectionMatrix();
const calls = [];
let frame = 0;
const renderer = { info: { render: { get frame() { return frame; } } }, renderBufferDirect: (c, s, geo, m, p, group) => calls.push({ m, n: p.count, group, geo }) };
const pass = (scene, lod) => {
  frame++;
  calls.length = 0;
  cam.userData.rowLod = lod;
  mesh.onBeforeRender(renderer, scene, cam);
  mesh.onAfterRender(renderer, scene, cam, mesh.geometry, mesh.material);
  // (Formen: 0 ganz nah, 1 nah, 2 mittel, 3 fern)
  return calls.map((c) => ({ ...c, form: [mesh.geometry.userData.fein, ...mesh.geometry.userData.formen].indexOf(c.group) }));
};
const scene = new THREE.Scene();
const BAU = await import('../src/world/kit/baeume.js');
ok(!('setBaeume' in BAU) && !('baumNetz' in BAU), 'kein Prüfschalter mehr (E3)');
for (const [lod, name] of [[undefined, 'Hauptbild'], ['spiegel', 'Rückspiegel'], ['seite', 'Seitenfenster'], [null, 'Schattenkarte']]) {
  const sc = lod === null ? null : scene;
  const n = pass(sc, lod || undefined);
  const formen = n.map((c) => c.form);
  ok(n.length > 0 && n.every((c) => c.m === mat && c.form >= 0) && new Set(formen).size === formen.length && formen.join() === [...formen].sort().join(),
    `${name}: ${n.length} Aufrufe (Formen ${formen.join(', ')}), je Form höchstens einer, dasselbe Material, ${n.reduce((s, c) => s + c.n, 0)} Bäume`);
}

// --- 5. Die Bäume der Orte ------------------------------------------------------------------------------------
console.log('4. Die Laubbäume der Orte');
{
  const { installDom } = await import('./lib/fakedom.mjs');
  installDom();
  const { W } = await import('../src/curve.js');
  const { createStreetKit } = await import('../src/world/kit/street.js');
  const kit = createStreetKit(W);
  // Laub oben in der Krone (Normale nach oben) im Mittel: Helligkeit und Anteil von Blau an Grün. Je blasser, desto mehr Blau
  const krone = (g, von = 0, zahl = Infinity) => {
    const { normal: N, color: C, cwForm: F, position: P } = g.attributes;
    const m = [0, 0, 0, 0];
    for (let k = von; k < Math.min(von + zahl, g.index ? g.index.count : P.count); k++) {
      const i = g.index ? g.index.getX(k) : k;
      if (weichheit(F.getX(i)) !== 1 || N.getY(i) < 0.5 || P.getY(i) < 2.5) continue;
      [C.getX(i), C.getY(i), C.getZ(i), 1].forEach((v, j) => (m[j] += v));
    }
    const [r, gr, b] = m.map((v) => v / m[3]);
    return m[3] ? { hell: 0.2126 * r + 0.7152 * gr + 0.0722 * b, blass: b / gr } : null;
  };
  const w = neuePflanze('decid');
  const wald = krone(w, w.userData.formen[0].start, w.userData.formen[0].count);
  let n = 0;
  for (const name of kit.list().filter((x) => /tree/i.test(x))) {
    const { fixed } = kit.geo(name);
    const o = fixed && krone(fixed);
    if (!o) continue; // (Nadelbäume, Palme, Baumstumpf)
    n++;
    ok(o.hell < 1.45 * wald.hell && o.blass < 1.75 * wald.blass, `${name}: oben ${(o.hell / wald.hell).toFixed(2)}-mal so hell und ${(o.blass / wald.blass).toFixed(2)}-mal so blass wie der Laubbaum der Landschaft`);
  }
  ok(n >= 10, `${n} Arten Laubbäume in den Orten`);
}

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung.');
process.exit(fails ? 1 : 0);

// Prototyp der neuen Bäume (Stylized 3D, Ausbaustufe B4, Gate 1; src/world/kit/baeume.js, world/baumwechsel.js), rein
// aus Geometrie (Kurswechsel vom 12.12.: keine Blattkarten, keine Textur, kein eigenes Programm), ohne Grafik:
// node tools/baeume-test.mjs
//   1. Bau: drei Bereiche (nah, mittel, fern), Dreiecke im Budget, Fernform die aus Paket B1, alles in der Hüllkugel
//      der bisherigen Pflanze (die Reihen sind mit ihr gerechnet), Wind und Schattierung, keine Atlas-Koordinaten.
//   2. Farben: Farbton der Palette; beim Laubbaum die Unterseiten der Etagen deutlich dunkler und kühler als die
//      Oberseiten; der Busch hat Blüten.
//   3. Schalter: tauscht die Geometrie in allen angemeldeten Netzen und wieder zurück, zieht nichts aus der
//      Zufallsfolge des Spiels, hängt nichts an die Netze (kein zweites Material).
//   4. Zeichnen in den Reihen: dasselbe Material, höchstens ein Aufruf je Stück wie bei den alten Bäumen; Blattatlas
//      und Kartenzeichnung gibt es nicht mehr.
import * as THREE from 'three';

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const random = Math.random;
let drawn = 0;
Math.random = () => (drawn++, random());
const { dropInGeo } = await import('../src/world/kit/nature.js');
const { neuePflanze, pflanzenZahlen, FARBEN } = await import('../src/world/kit/baeume.js');
const { windGeo, WIND } = await import('../src/world/wind.js');
const { weichheit } = await import('../src/curve.js');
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
for (const art of ['decid', 'conifer', 'bush']) {
  const alt = dropInGeo(art);
  alt.computeBoundingSphere();
  const S = alt.boundingSphere;
  const g = neuePflanze(art);
  const F = g.userData.formen;
  const z = pflanzenZahlen(art);
  ok(F.length === 3 && F.every(Boolean), `${art}: drei Bereiche nah, mittel, fern`);
  const [lo, hi] = BUDGET[art];
  ok(z[0] >= lo && z[0] <= hi, `${art}: Nahform ${z[0]} Dreiecke (Budget ${lo} bis ${hi})`);
  ok(z[1] < z[0] && z[2] < z[1], `${art}: Mittelform ${z[1]}, Fernform ${z[2]} gröber als die Nahform`);
  ok(z[2] === alt.userData.formen[2].count / 3, `${art}: Fernform die aus Paket B1`);
  const ecken = new Set();
  for (let k = F[0].start; k < F[0].start + F[0].count; k++) ecken.add(g.index.getX(k));
  ok(ecken.size <= ECKEN[art], `${art}: Nahform ${ecken.size} Ecken (höchstens ${ECKEN[art]}, geteilt statt facettiert)`);
  ok(!g.attributes.uv && Object.keys(g.attributes).sort().join() === Object.keys(alt.attributes).filter((n) => n !== 'uv').concat(alt.attributes.cwForm ? [] : ['cwForm']).sort().join(),
    `${art}: dieselben Attribute wie die alte Form, ohne Atlas-Koordinaten (${Object.keys(g.attributes).join(', ')})`);
  // in der Hüllkugel der bisherigen Pflanze (die Reihen haben 0,25 m Luft, der Wind braucht 0,15 davon)
  const P = g.attributes.position;
  let over = -Infinity;
  for (let i = 0; i < P.count; i++) over = Math.max(over, Math.hypot(P.getX(i) - S.center.x, P.getY(i) - S.center.y, P.getZ(i) - S.center.z) - S.radius);
  ok(over <= 0.005, `${art}: alles in der Hüllkugel der bisherigen Pflanze (größter Überstand ${over.toFixed(3)} m)`);
  const w = windGeo(g);
  const ws = w.attributes.cwWind;
  let wmax = 0;
  for (let i = 0; i < ws.count; i++) wmax = Math.max(wmax, ws.getX(i));
  ok(wmax <= 1 + 1e-6 && WIND.rain * WIND.peak <= WIND.max + 1e-9, `${art}: Wind höchstens ${WIND.max} m`);
  // Laub organisch (weich), der Stamm nicht
  const cf = w.attributes.cwForm;
  let weich = 0;
  for (let k = F[0].start; k < F[0].start + F[0].count; k++) if (weichheit(cf.getX(w.index.getX(k))) >= 1) weich++;
  ok(weich > F[0].count * 0.5, `${art}: Laub der Nahform organisch (${Math.round((100 * weich) / F[0].count)} % der Ecken)`);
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
    if (weichheit(W.getX(i)) < 0.5) continue;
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
ok(bu.weiss >= 5 * 24, `bush: Blüten (${bu.weiss / 24} flache Oktaeder)`);
{
  // Unterkante im Boden: der Rand jedes Polsters liegt unter null (keine Kerbe zwischen Busch und Wiese)
  const g = neuePflanze('bush');
  const F = g.userData.formen[0];
  const P = g.attributes.position;
  let tief = Infinity;
  for (let k = F.start; k < F.start + F.count; k++) tief = Math.min(tief, P.getY(g.index.getX(k)));
  ok(tief <= -0.03, `bush: Unterkante im Boden (tiefste Ecke ${tief.toFixed(3)} m)`);
}

// --- 3. Schalter ----------------------------------------------------------------------------------------------
console.log('3. Schalter');
const { baumNetz, setBaeume, baeumeNeu } = await import('../src/world/baumwechsel.js');
const mat = new THREE.MeshBasicMaterial();
const netze = ['decid', 'conifer', 'bush', 'fern'].map((art) => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, 4);
  return { m, art, alt: m.geometry };
});
for (const n of netze) baumNetz(n.m, n.art);
const n0 = drawn;
setBaeume(true);
ok(baeumeNeu() && netze.slice(0, 3).every((n) => n.m.geometry !== n.alt && n.m.geometry.userData.formen.length === 3 && n.m.material === mat && Object.keys(n.m.userData).length === 0)
  && netze[3].m.geometry === netze[3].alt, 'neu: Bäume und Büsche bekommen die neue Geometrie (Material und userData wie zuvor), der Farn bleibt');
ok(drawn === n0, `der Bau beim ersten Einschalten zieht nichts aus Math.random (${drawn - n0})`);
const spaet = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, 4);
baumNetz(spaet, 'conifer');
ok(spaet.geometry === netze[1].m.geometry, 'ein später angelegtes Netz (neue Ortsstücke) folgt dem Schalter');
setBaeume(false);
ok(!baeumeNeu() && netze.every((n) => n.m.geometry === n.alt), 'alt: alles wieder wie gebaut');

// --- 4. Zeichnen in den Reihen ------------------------------------------------------------------------------
console.log('4. Zeichnen in den Reihen');
const RC = await import('../src/world/rowcull.js');
const TX = await import('../src/textures.js');
const { RowCull, cullByRows, ROW } = RC;
ok(!('KARTEN' in RC) && !('blattAtlas' in TX) && !('karten' in RC.rowStats), 'kein Blattatlas, keine Kartenzeichnung, kein Kartenzähler');
const cull = new RowCull();
const rows = 12;
cull.reset(rows);
const JE = 40; // Bäume je Reihe (genug, dass kein Stück zum Nachbarn fällt, rowcull.js STUECK)
const mesh = cullByRows(new THREE.InstancedMesh(dropInGeo('decid'), mat, rows * JE), cull);
baumNetz(mesh, 'decid');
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
  return calls.map((c) => ({ ...c, form: mesh.geometry.userData.formen.indexOf(c.group) }));
};
const scene = new THREE.Scene();
for (const [lod, name] of [[undefined, 'Hauptbild'], ['spiegel', 'Rückspiegel'], ['seite', 'Seitenfenster'], [null, 'Schattenkarte']]) {
  const sc = lod === null ? null : scene;
  setBaeume(false);
  const a = pass(sc, lod || undefined);
  setBaeume(true);
  const n = pass(sc, lod || undefined);
  ok(n.every((c) => c.m === mat && c.form >= 0) && n.length === a.length && n.map((c) => c.form).join() === a.map((c) => c.form).join() && n.reduce((s, c) => s + c.n, 0) === a.reduce((s, c) => s + c.n, 0),
    `${name}: ${n.length} Aufrufe wie bei den alten Bäumen (Formen ${n.map((c) => c.form).join(', ') || 'keine'}), dasselbe Material`);
}
setBaeume(false);

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung.');
process.exit(fails ? 1 : 0);

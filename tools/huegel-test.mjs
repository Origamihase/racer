// Prüfstand Hügelketten am Horizont (world/sky.js, Gemini-Prüfung O1, 02.12.2026): node tools/huegel-test.mjs
// Neuer Horizont der Gegend (alle 2,5 km): Die Ketten blenden auf der Grafikkarte von der alten in die neue Form. Hier
// ohne Grafik nachgerechnet, was zu sehen ist (aY0 → position.y beim Stand uMix), für echte Horizonte (Alpen,
// Rhön, Hamburg):
// 1. Die CPU rechnet die Ketten je neuem Horizont genau einmal (in Raten, eine Kette je Bild), nicht in jedem Bild.
// 2. Die Bewegung ist weich: kein Sprung beim Start, beim Wechsel mitten im Überblenden oder am Ende; jedes Bild
//    bewegt sich (kein Stehen und Springen wie früher jedes zweite Bild), kein Schritt größer als 25 m auf ~2 km.
// 3. Nichts klappt um: In jeder Spalte liegen die Reihen der Kette übereinander (Fuß unter Kamm unter Baumkrone).
// 4. Fertig sieht es Bit für Bit so aus wie sofort gesetzt (snap), und uMix steht wieder auf 1 (Shader ohne mix).
// 5. Ferndetails und Windräder wandern mit der nahen Kette (kein Schweben, kein Einsinken).
// 6. Abends dämmern die Hügel mit dem Land davor: gedämpft und warm („Grafik weiter verbessern“, 22.12.2026: Sie hatten
//    nur den Tag und die Nacht, um 19 Uhr leuchteten sie grün vor einem Land mit halb so viel Licht).
import * as THREE from 'three';
const { loadLandscape } = await import('../src/map/landscape.js');
const { skyline } = await import('../src/map/skyline.js');
const { Sky } = await import('../src/world/sky.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 30) console.log('  FEHLER: ' + msg);
  }
};
await loadLandscape();
const RAD = Math.PI / 180;
const ring = (lat, lon) => skyline(lon, -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD, 180);

// nur die Hügel des Himmels (ohne Renderer): dieselben Methoden wie im Spiel
const sky = Object.create(Sky.prototype);
sky.uniforms = { uFog: { value: new THREE.Color() }, uOvercast: { value: 0 } };
sky.sunDirMap = new THREE.Vector3(0.52, 0.6, 0.6).normalize();
sky.sunDir = sky.sunDirMap.clone();
sky.buildHills();
let fills = 0;
const fill = sky.fillRidges;
sky.fillRidges = function (...a) {
  fills++;
  return fill.apply(this, a);
};

/** Was die Grafikkarte zeigt (HILL_VERT): y je Punkt, für Ketten oder Ferndetails. */
const shown = (geo) => {
  const P = geo.attributes.position.array;
  const Y0 = geo.attributes.aY0.array;
  const s = sky.hillBlendMat.uniforms.uMix.value;
  const y = new Float64Array(P.length / 3);
  for (let i = 0; i < y.length; i++) y[i] = s < 1 ? Y0[i] + (P[i * 3 + 1] - Y0[i]) * s : P[i * 3 + 1];
  return y;
};
const maxDiff = (a, b) => {
  let m = 0;
  for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]));
  return m;
};
const flipped = (y) => {
  let n = 0;
  for (const L of sky.hillLayers) {
    for (let k = 0; k < L.angles.length; k++) for (let r = 1; r < L.rows; r++) if (y[L.v0 + k * L.rows + r] < y[L.v0 + k * L.rows + r - 1] - 1e-3) n++;
  }
  return n;
};
// Ferndetails: Abstand zur nahen Kette an ihrem Winkel bleibt, wie gebaut (detBase)
const detailOff = () => {
  const yd = shown(sky.detGeo);
  const B = sky.hillBlend;
  const near = (a) => {
    // die nahe Kette beim Stand s: alte und neue Höhe wie die Punkte der Kette überblendet
    return B.oldNear(a) + (sky.nearHeight(a) - B.oldNear(a)) * sky.hillBlendMat.uniforms.uMix.value;
  };
  let m = 0;
  for (let i = 0; i < yd.length; i += 7) m = Math.max(m, Math.abs(yd[i] - sky.detBase[i] - near(sky.detAng[i])));
  for (const r of sky.rotorSpots) m = Math.max(m, Math.abs(r.pos.y - (near(r.a) - 2 + r.hub)));
  return m;
};
const snapNear = () => {
  const c = {};
  for (const k in sky.horizon.cur) c[k] = Float32Array.from(sky.horizon.cur[k]);
  return (a) => {
    const keep = sky.horizon;
    sky.horizon = { cur: c };
    const h = sky.nearHeight(a);
    sky.horizon = keep;
    return h;
  };
};

const ORTE = {
  alpen: [ring(47.49, 11.1), ring(47.4, 11.1)],
  rhoen: [ring(50.5, 9.95), ring(50.43, 9.95)],
  hamburg: [ring(53.55, 10.0), ring(53.48, 10.0)],
  'hamburg→alpen': [ring(53.55, 10.0), ring(47.49, 11.1)],
};
const dt = 1 / 30;
for (const [name, [A, B]] of Object.entries(ORTE)) {
  sky.setSkyline(A, true);
  sky.hillBlend.oldNear = snapNear();
  let prev = shown(sky.ridgeGeo);
  const start = prev;
  fills = 0;
  sky.setSkyline(B, false);
  ok(maxDiff(shown(sky.ridgeGeo), prev) === 0, `${name}: Sprung beim neuen Horizont`);
  let maxStep = 0;
  let still = 0;
  let flip = 0;
  let det = 0;
  let f = 0;
  for (; f < 400 && (f < 5 || sky.hillBlend.moving || sky.hillBlend.job >= 0); f++) {
    const n0 = fills;
    sky.stepHorizon(dt);
    ok(fills - n0 <= 1, `${name}: Bild ${f} rechnet ${fills - n0}-mal Ketten`);
    const y = shown(sky.ridgeGeo);
    const step = maxDiff(y, prev);
    maxStep = Math.max(maxStep, step);
    if (f >= 4 && sky.hillBlend.moving && step === 0) still++;
    flip += flipped(y);
    det = Math.max(det, detailOff());
    prev = y;
  }
  ok(fills === sky.hillLayers.length, `${name}: ${fills}-mal Ketten gerechnet statt ${sky.hillLayers.length} Raten`);
  ok(f > 100 && f < 200, `${name}: Überblenden dauert ${f} Bilder (gewollt gut 4 s)`);
  ok(maxStep < 25, `${name}: Schritt von ${maxStep.toFixed(1)} m in einem Bild`);
  ok(still === 0, `${name}: ${still} Bilder ohne Bewegung mitten im Überblenden`);
  ok(flip === 0, `${name}: ${flip} umgeklappte Punkte`);
  ok(det < 0.01, `${name}: Ferndetails/Windräder ${det.toFixed(3)} m neben der Kette`);
  ok(sky.hillBlendMat.uniforms.uMix.value === 1, `${name}: uMix am Ende ${sky.hillBlendMat.uniforms.uMix.value}`);
  ok(maxDiff(prev, start) > 1, `${name}: Kette hat sich nicht bewegt`);
  // fertig = sofort gesetzt, Bit für Bit
  const got = ['position', 'color', 'aHaze'].map((k) => Float32Array.from(sky.ridgeGeo.attributes[k].array));
  const gotDet = Float32Array.from(sky.detGeo.attributes.position.array);
  sky.setSkyline(B, true);
  ['position', 'color', 'aHaze'].forEach((k, i) => ok(maxDiff(got[i], sky.ridgeGeo.attributes[k].array) === 0, `${name}: ${k} weicht vom sofort gesetzten Horizont ab`));
  ok(maxDiff(gotDet, sky.detGeo.attributes.position.array) === 0, `${name}: Ferndetails weichen vom sofort gesetzten Horizont ab`);
}

// Wechsel mitten im Überblenden (der nächste Horizont kommt, solange der letzte noch einläuft) und während der Raten
{
  const [A, B] = ORTE.alpen;
  const C = ORTE.rhoen[0];
  sky.setSkyline(A, true);
  sky.setSkyline(B, false);
  for (let f = 0; f < 30; f++) sky.stepHorizon(dt);
  const y0 = shown(sky.ridgeGeo);
  const d0 = shown(sky.detGeo);
  const r0 = sky.rotorSpots.map((r) => r.pos.y);
  sky.setSkyline(C, false);
  // (alte Form in 32-Bit-Zahlen festgehalten wie auf der Grafikkarte: Rundung unter einem Millimeter)
  ok(maxDiff(shown(sky.ridgeGeo), y0) < 1e-3 && maxDiff(shown(sky.detGeo), d0) < 1e-3, `Sprung beim Wechsel mitten im Überblenden: ${maxDiff(shown(sky.ridgeGeo), y0)} m`);
  ok(sky.rotorSpots.every((r, i) => Math.abs(r.pos.y - r0[i]) < 1e-3), 'Windräder springen beim Wechsel');
  sky.stepHorizon(dt);
  sky.setSkyline(A, false); // noch in den Raten
  ok(maxDiff(shown(sky.ridgeGeo), y0) < 1e-3, 'Sprung beim Wechsel während der Raten');
  let prev = y0;
  let maxStep = 0;
  let flip = 0;
  for (let f = 0; f < 300; f++) {
    sky.stepHorizon(dt);
    const y = shown(sky.ridgeGeo);
    maxStep = Math.max(maxStep, maxDiff(y, prev));
    flip += flipped(y);
    prev = y;
  }
  ok(maxStep < 25 && flip === 0, `Wechsel: Schritt ${maxStep.toFixed(1)} m, ${flip} umgeklappt`);
  ok(!sky.hillBlend.moving && sky.hillBlendMat.uniforms.uMix.value === 1, 'Wechsel: Überblenden endet nicht');
}

// ohne Horizont der Gegend (Titel): sofort die erfundenen Kuppen
sky.setSkyline(null);
ok(sky.hillBlendMat.uniforms.uMix.value === 1 && sky.hillBlend.job === -1 && !sky.hillBlend.moving, 'ohne Horizont nicht sofort fertig');

{
  // (aus dem Shader der Ketten gelesen: der Faktor bei uTimeSky.y = 1, klarer Himmel)
  const m = sky.hillBlendMat.fragmentShader.match(/mix\(vec3\(1\.0\), vec3\(([\d., ]+)\), uTimeSky\.y/);
  const [r, g, b] = m ? m[1].split(',').map(Number) : [1, 1, 1];
  const hell = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  ok(hell <= 0.75 && r > 1.2 * g, `abends sind die Hügel noch ${Math.round(hell * 100)} % so hell wie mittags (das Land davor rund die Hälfte)${r > 1.2 * g ? '' : ' und nicht wärmer'}`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

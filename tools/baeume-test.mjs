// Prototyp der neuen Bäume (Stylized 3D, Ausbaustufe B4, Gate 1; src/world/kit/baeume.js, world/baumwechsel.js,
// Blattatlas in src/textures.js, Blattkarten in world/rowcull.js KARTEN) ohne Grafik:
// node tools/baeume-test.mjs
//   1. Bau: vier Bereiche (nah, mittel, fern, Karten), Dreiecke im Budget (Phase A, Teil 4), Fernform die aus Paket B1,
//      alles in der Hüllkugel der bisherigen Pflanze (die Reihen sind mit ihr gerechnet), Wind und Schattierung.
//   2. Farben: Farbton der Palette, Karten nicht dunkler als der Kern.
//   3. Atlas: vier Zellen, jede Karte nur in ihrer Zelle, die Mipmaps halten die Deckung, kein dunkler Saum.
//   4. Schalter: tauscht Geometrie und Karten in allen angemeldeten Netzen und wieder zurück, zieht nichts aus der
//      Zufallsfolge des Spiels.
//   5. Karten in den Reihen: nur im Hauptbild, nur nahe Reihen bis zur Kartenweite, nie in der Schattenkarte.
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
const { neuePflanze, pflanzenZahlen, FARBEN, ATLAS } = await import('../src/world/kit/baeume.js');
const { windGeo, WIND } = await import('../src/world/wind.js');
const { weichheit } = await import('../src/curve.js');
const { PAL } = await import('../src/world/kit/palette.js');
const { oklab, farbton } = await import('./lib/stilmass.mjs');

// --- 1. Bau ---------------------------------------------------------------------------------------------------
console.log('1. Bau');
// Laubbaum seit der zweiten Runde (12.12.) über dem Budget aus Phase A (~250): sechs Polster mit acht Segmenten, sonst
// sieht man die Kanten. Höchstens etwas über der alten Nahform (302); auf dem Adreno kosten die Kerne Fläche, nicht
// Dreiecke (Laptop-Messung B4: weniger Dreiecke als bisher und trotzdem +0,27 ms)
const BUDGET = { decid: [280, 360], conifer: [150, 180], bush: [80, 120] };
for (const art of ['decid', 'conifer', 'bush']) {
  const alt = dropInGeo(art);
  alt.computeBoundingSphere();
  const S = alt.boundingSphere;
  const g = neuePflanze(art);
  const F = g.userData.formen;
  const z = pflanzenZahlen(art);
  ok(F.length === 4 && F.every(Boolean), `${art}: vier Bereiche nah, mittel, fern, Karten`);
  const [lo, hi] = BUDGET[art];
  ok(z[0] >= lo && z[0] <= hi, `${art}: Nahform ${z[0]} Dreiecke (Budget ${lo} bis ${hi})`);
  ok(z[1] < z[0] && z[2] < z[1], `${art}: Mittelform ${z[1]}, Fernform ${z[2]} gröber als die Nahform`);
  ok(z[3] >= 20 && z[3] <= 28, `${art}: ${z[3] / 2} Karten (10 bis 14)`);
  ok(z[2] === alt.userData.formen[2].count / 3, `${art}: Fernform die aus Paket B1`);
  // in der Hüllkugel der bisherigen Pflanze (die Reihen haben 0,25 m Luft, der Wind braucht 0,15 davon)
  const P = g.attributes.position;
  let over = -Infinity;
  for (let i = 0; i < P.count; i++) over = Math.max(over, Math.hypot(P.getX(i) - S.center.x, P.getY(i) - S.center.y, P.getZ(i) - S.center.z) - S.radius);
  ok(over <= 0.005, `${art}: alles in der Hüllkugel der bisherigen Pflanze (größter Überstand ${over.toFixed(3)} m)`);
  const w = windGeo(g);
  const ws = w.attributes.cwWind;
  let wmax = 0;
  for (let i = 0; i < ws.count; i++) wmax = Math.max(wmax, ws.getX(i));
  ok(wmax <= 1 + 1e-6 && WIND.rain * WIND.peak <= WIND.max + 1e-9, `${art}: Wind höchstens ${WIND.max} m (auch die Karten)`);
  // Karten und Kern organisch (weich), uv nur auf den Karten
  const cf = w.attributes.cwForm;
  const uv = w.attributes.uv;
  let hart = 0;
  let uvFalsch = 0;
  for (let k = F[3].start; k < F[3].start + F[3].count; k++) {
    const i = w.index.getX(k);
    if (weichheit(cf.getX(i)) < 1) hart++;
    if (uv.getX(i) <= 0 && uv.getY(i) <= 0) uvFalsch++;
  }
  ok(hart === 0 && uvFalsch === 0, `${art}: Karten organisch und mit Atlas-Koordinaten (${hart} hart, ${uvFalsch} ohne)`);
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
for (const art of ['decid', 'conifer']) {
  const g = neuePflanze(art);
  const F = g.userData.formen;
  const C = g.attributes.color;
  // (nur das Laub: der Stamm ist nicht organisch)
  const W = windGeo(g).attributes.cwForm;
  const mittel = (f) => {
    let s = 0;
    let n = 0;
    for (let k = f.start; k < f.start + f.count; k++) {
      const i = g.index.getX(k);
      if (weichheit(W.getX(i)) < 0.5) continue;
      s += (C.getX(i) + C.getY(i) + C.getZ(i)) / 3;
      n++;
    }
    return s / n;
  };
  const kern = mittel(F[0]);
  const karte = mittel(F[3]);
  // Die Texel der Blätter sind im Mittel gut 0,85 hell: mit ihnen gleich hell oder etwas heller als der Kern
  ok(karte * 0.85 >= kern * 0.9 && karte * 0.85 <= kern * 1.35, `${art}: Karten am Rand ${karte.toFixed(3)} (mal Atlas ≈ ${(karte * 0.85).toFixed(3)}) gegen Laub des Kerns ${kern.toFixed(3)} (Rand und Kuppe heller, nie dunkler)`);
}

// --- 3. Atlas -------------------------------------------------------------------------------------------------
console.log('3. Atlas');
const { blattAtlas } = await import('../src/textures.js');
const vor = drawn;
const tex = blattAtlas();
ok(tex.mipmaps.length === 10 && tex.mipmaps[0].width === 512 && tex.colorSpace === THREE.SRGBColorSpace && !tex.generateMipmaps, 'Atlas 512², zehn Mipmap-Stufen, sRGB');
const deckung = (m, z) => {
  const w = m.width;
  const h = w / 2;
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) if (m.data[((Math.floor(z / 2) * h + y) * w + (z % 2) * h + x) * 4 + 3] > 127) n++;
  return n / (h * h);
};
for (let z = 0; z < 4; z++) {
  const d0 = deckung(tex.mipmaps[0], z);
  const d4 = deckung(tex.mipmaps[4], z);
  ok(d0 > 0.08 && Math.abs(d4 - d0) < 0.05, `Zelle ${z}: Deckung ${d0.toFixed(3)} in voller Größe, ${d4.toFixed(3)} auf Stufe 4 (32²)`);
}
// unter dem Durchsichtigen die Farbe der Blätter, kein Schwarz (sonst ein dunkler Saum bei linearer Filterung)
const d = tex.mipmaps[0].data;
let schwarz = 0;
let leer = 0;
for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 0) {
  leer++;
  if (d[i] + d[i + 1] + d[i + 2] < 60) schwarz++;
}
ok(leer > 0 && schwarz / leer < 0.01, `Farbe läuft unter dem Durchsichtigen weiter (${schwarz} von ${leer} leeren Punkten schwarz)`);
for (const art of ['decid', 'conifer', 'bush']) {
  const g = neuePflanze(art);
  const F = g.userData.formen[3];
  const uv = g.attributes.uv;
  let raus = 0;
  for (let k = F.start; k < F.start + F.count; k += 6) {
    const zellen = new Set();
    for (let j = 0; j < 6; j++) {
      const i = g.index.getX(k + j);
      zellen.add(Math.floor(uv.getX(i) * 2 - 1e-6 * (uv.getX(i) > 0.5)) + ',' + Math.floor(uv.getY(i) * 2 - 1e-6 * (uv.getY(i) > 0.5)));
    }
    if (zellen.size !== 1) raus++;
  }
  ok(raus === 0, `${art}: jede Karte bleibt in ihrer Zelle des Atlas (${Object.keys(ATLAS).length} Zellen)`);
}
ok(drawn === vor, 'Atlas zieht nichts aus Math.random');

// --- 4. Schalter ----------------------------------------------------------------------------------------------
console.log('4. Schalter');
const { baumNetz, setBaeume, baeumeNeu } = await import('../src/world/baumwechsel.js');
const mat = new THREE.MeshBasicMaterial();
const netze = ['decid', 'conifer', 'bush', 'fern'].map((art) => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, 4);
  return { m, art, alt: m.geometry };
});
for (const n of netze) baumNetz(n.m, n.art);
const n0 = drawn;
setBaeume(true);
ok(baeumeNeu() && netze.slice(0, 3).every((n) => n.m.geometry !== n.alt && n.m.geometry.userData.formen.length === 4 && n.m.userData.karten && n.m.userData.karten.map === tex)
  && netze[3].m.geometry === netze[3].alt && !netze[3].m.userData.karten, 'neu: Bäume und Büsche bekommen Geometrie und Karten, der Farn bleibt');
ok(drawn === n0, `der Bau beim ersten Einschalten zieht nichts aus Math.random (${drawn - n0})`);
const spaet = new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, 4);
baumNetz(spaet, 'conifer');
ok(spaet.geometry === netze[1].m.geometry, 'ein später angelegtes Netz (neue Ortsstücke) folgt dem Schalter');
setBaeume(false);
ok(!baeumeNeu() && netze.every((n) => n.m.geometry === n.alt && !n.m.userData.karten), 'alt: alles wieder wie gebaut');
const km = netze[0].m.userData;
ok(km.karten === null || km.karten === undefined, 'alt: keine Karten');

// --- 5. Karten in den Reihen ----------------------------------------------------------------------------------
console.log('5. Karten in den Reihen');
const { RowCull, cullByRows, KARTEN, rowStats, ROW } = await import('../src/world/rowcull.js');
setBaeume(true);
const cull = new RowCull();
const rows = 12;
cull.reset(rows);
const mesh = cullByRows(new THREE.InstancedMesh(new THREE.BoxGeometry(), mat, rows), cull);
baumNetz(mesh, 'decid');
mesh.userData.rowStart = new Uint32Array(rows + 1);
const _m = new THREE.Matrix4();
for (let r = 0; r < rows; r++) {
  // je Reihe ein Baum 6 m neben der Straße, Reihe r bei z = −r · ROW
  mesh.setMatrixAt(r, _m.makeTranslation(6, 0, -r * ROW - ROW / 2));
  mesh.userData.rowStart[r + 1] = r + 1;
  cull.add(r, 6, 4, -r * ROW - ROW / 2, 4.3, 1);
}
mesh.userData.rowTotal = rows;
mesh.updateMatrixWorld(true);
const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 2000);
cam.position.set(0, 1.4, 0);
cam.lookAt(0, 1.4, -100);
cam.updateMatrixWorld(true);
cam.updateProjectionMatrix();
const calls = [];
let frame = 0;
const renderer = { info: { render: { get frame() { return frame; } } }, renderBufferDirect: (c, s, geo, m, p, group) => calls.push({ m, n: p.count, group }) };
const pass = (scene, lod) => {
  frame++;
  calls.length = 0;
  cam.userData.rowLod = lod;
  mesh.onBeforeRender(renderer, scene, cam);
  mesh.onAfterRender(renderer, scene, cam, mesh.geometry, mesh.material);
  const k = calls.filter((c) => c.m === mesh.userData.karten);
  return { karten: k.reduce((a, c) => a + c.n, 0), range: k[0] && k[0].group, nah: calls.filter((c) => c.m !== mesh.userData.karten && mesh.geometry.userData.formen && c.group === mesh.geometry.userData.formen[0]).reduce((a, c) => a + c.n, 0) };
};
const scene = new THREE.Scene();
KARTEN.an = true;
KARTEN.weite = 70;
const a = pass(scene);
ok(a.karten > 0 && a.karten <= a.nah && a.range === mesh.geometry.userData.formen[3], `Hauptbild, 70 m: Karten auf ${a.karten} von ${a.nah} nahen Bäumen, mit dem Bereich der Karten`);
KARTEN.weite = 120;
const b = pass(scene);
ok(b.karten > a.karten && b.karten <= b.nah, `120 m: Karten auf ${b.karten} Bäumen (mehr als bei 70 m, höchstens die nahen)`);
ok(pass(null).karten === 0, 'Schattenkarte (ohne Szene): keine Karten');
ok(pass(scene, 'spiegel').karten === 0 && pass(scene, 'seite').karten === 0, 'Rückspiegel und Seitenfenster: keine Karten');
KARTEN.an = false;
ok(pass(scene).karten === 0, 'Qualität ohne Karten (mittel, niedrig, Auto ab der zweiten Sparstufe): keine');
KARTEN.an = true;
setBaeume(false);
ok(pass(scene).karten === 0, 'alte Bäume: keine Karten');
ok(typeof rowStats.karten === 'number', 'Zähler der Karten in rowStats (__MA.rows)');
KARTEN.weite = 70;

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung.');
process.exit(fails ? 1 : 0);

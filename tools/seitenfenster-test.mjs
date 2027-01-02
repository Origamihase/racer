// Prüfstand Seitenfenster der Facecam (Code-Audit 11, R84-A227, 2.1.2027). In der Scheibe der Fahrertür hinter Mini Adam steht
// das Bild der Seitenkamera (main.js SIDE, main/bild.js renderSide). Bis zum 2.1.2027 war es nur halb so hoch wie die Scheibe:
// Darunter zog der Shader seine letzte Zeile bis zur Tür hinunter, und statt Straße oder Wiese stand dort eine Wand aus
// senkrechten Streifen – in jeder Fahrt, gefunden auf drei Bildschirmfotos vom Laptop des Eigentümers.
//   node tools/seitenfenster-test.mjs
// Der Prüfstand baut die echte Facecam ohne Grafikkarte, schickt durch 64 × 36 Punkte ihres Bilds je einen Strahl in die
// Kabine und rechnet für jeden, der die Scheibe trifft, mit dem echten Shader aus, welche Stelle des Bilds dort steht:
// 1. Das Bild reicht über die ganze Scheibe, die man sieht: Keine Stelle liegt an seinem Rand oder dahinter.
// 2. Es ist nicht verzerrt: Ein Meter Scheibe hat in der Höhe so viele Bildpunkte wie in der Breite.
// 3. Der Horizont steht so hoch wie das Auge der Facecam, also so hoch wie in der Heckscheibe, und liegt waagerecht.
// 4. Vorn am Wagen ist vorn im Bild.
// 5. Im Linksverkehr (die Welt ist dann gespiegelt) zeigt es dasselbe, seitenverkehrt zurückgedreht.
// 6. Die Kabine ist dicht: Oberhalb der Rückbank geht kein Blick an ihr vorbei ins Leere.
// 7. Ohne Seitenkamera (Qualität „niedrig“, „Auto“ auf langsamen Geräten) steht dort ein Stück aus dem Bild des Rückspiegels,
//    und auch das füllt die Scheibe, ist nicht verzerrt und hat seinen Horizont auf Augenhöhe. (Bis zum 2.1.2027 zog dann eine
//    gemalte Wiese mit Weidezaun vorbei, auch mitten in der Stadt, nachts und im Schnee.)
import { readFileSync } from 'node:fs';
import { THREE } from './lib/xxlwelt.mjs'; // (samt Zeichenflächen mit Bilddaten für die Texturen)
import { bildpunkt } from './lib/glsl.mjs';
import { Facecam } from '../src/cockpit/facecam.js';
import { installSpiegelRender, SPIEGEL } from '../src/world/spiegel.js';

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 20) console.error('  FEHLER: ' + msg);
  }
};
const lies = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const grad = (x) => (x * 180) / Math.PI;

// --- die Seitenkamera, wie main.js sie anlegt und bild.js sie stellt ---------------------------------------------------
const main = lies('main.js');
const anlegen = main.slice(main.indexOf('const SIDE = {'), main.indexOf("sideCam.userData.rowLod = 'seite';"));
const { SIDE, sideCam } = new Function('THREE', `${anlegen}\nreturn { SIDE, sideCam };`)(THREE);
const bild = lies('main/bild.js');
const block = bild.slice(bild.indexOf('  const sx = SPIEGEL.on'), bild.indexOf('  m.tesla.root.visible = false;\n  // die Innenraumleuchte'));
ok(/sideCam\.position/.test(block) && /sideCam\.lookAt/.test(block), 'bild.js: renderSide stellt die Seitenkamera nicht mehr dort, wo dieser Prüfstand liest');
const stellen = new Function('sideCam', 'localToWorld', 'tmpV2', 'EYE', 'SPIEGEL', block);
// (gezeichnet wird mit der Projektion, die spiegel.js dem Durchgang gibt: im Linksverkehr an der Bildmitte umgedreht)
const welt = {};
const grafik = { render: (_, k) => (grafik.projektion = k.projectionMatrix.clone()), renderBufferDirect() {}, state: { setMaterial() {} } };
installSpiegelRender(grafik, welt);
/** Die Richtung in der Welt an der Stelle [x, y] (0 … 1) des Bilds einer Kamera. */
const durch = (kamera) => {
  kamera.updateMatrixWorld(true);
  grafik.render(welt, kamera);
  const zurueck = kamera.matrixWorld.clone().multiply(grafik.projektion.clone().invert());
  const ort = kamera.position.clone();
  return ([x, y]) => new THREE.Vector3(2 * x - 1, 2 * y - 1, 0.5).applyMatrix4(zurueck).sub(ort).normalize();
};
/** Die Seitenkamera stellen wie im Spiel. Zurück: Richtung in der Welt an der Stelle [x, y] (0 … 1) ihres Bilds. */
const seite = (links) => {
  const vorher = SPIEGEL.on;
  SPIEGEL.on = links;
  stellen(sideCam, (v) => v, new THREE.Vector3(), { x: -0.38, y: 1.2, z: 0.3 }, SPIEGEL);
  const r = durch(sideCam);
  SPIEGEL.on = vorher;
  return r;
};
const richtung = seite(false);

// --- die Facecam --------------------------------------------------------------------------------------------------------
const f = new Facecam();
f.scene.updateMatrixWorld(true);
f.camera.updateMatrixWorld(true);
let scheibe = null;
f.scene.traverse((o) => {
  if (o.isMesh && o.material === f.winMat) scheibe = o;
});
const shader = bildpunkt(f.winMat.fragmentShader.replace(/^\s+/gm, '')); // (Funktionen sucht er am Zeilenanfang)
const ORT = ([x, y]) => [x, y, 1, 1]; // (ein Bild, das seine eigenen Maße zeigt)
const LEER = () => [NaN, NaN, NaN, 1];
/** Welche Stelle des Bilds der Seitenkamera (ohne sie: des Rückspiegels) steht an der Stelle [u, v] der Scheibe? */
const stelle = ([u, v], uWorld = 1) => {
  const c = shader({
    vUv: [u, v], tWorld: uWorld ? ORT : LEER, uWorld, tSpiegel: uWorld ? LEER : ORT, uSpiegel: f.winMat.uniforms.uSpiegel.value.toArray(), uRain: 0, uFlocken: 0, uDrift: 0, uTag: 1,
  });
  return [c[0] / c[2], c[1] / c[2]];
};
// Maßstab der Scheibe: wie viele Meter sind eine Einheit u (längs, z) und v (hoch, y)?
const { position: P, uv: UV } = scheibe.geometry.attributes;
const jeEinheit = (ort, wert) => {
  let a = 0;
  let b = 0;
  for (let i = 1; i < P.count; i++) {
    if (wert(i) < wert(a)) a = i;
    if (wert(i) > wert(b)) b = i;
  }
  return Math.abs((ort(b) - ort(a)) / (wert(b) - wert(a)));
};
const mU = jeEinheit((i) => P.getZ(i), (i) => UV.getX(i));
const mV = jeEinheit((i) => P.getY(i), (i) => UV.getY(i));

const B = 64;
const H = 36;
const strahl = new THREE.Raycaster();
const gesehen = []; // { uv, ort } je Strahl, der zuerst die Scheibe der Fahrertür trifft
const leer = []; // Strahlen, die nichts treffen
for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) {
  const ndc = new THREE.Vector2(((i + 0.5) / B) * 2 - 1, 1 - ((j + 0.5) / H) * 2);
  strahl.setFromCamera(ndc, f.camera);
  const [t] = strahl.intersectObject(f.scene, true);
  if (!t) leer.push([i, j]);
  else if (t.object === scheibe) gesehen.push({ uv: [t.uv.x, t.uv.y], ort: t.point });
}
console.log(`Seitenfenster: ${gesehen.length} von ${B * H} Strahlen treffen die Scheibe, Höhe ${Math.min(...gesehen.map((g) => g.ort.y)).toFixed(2)} bis ${Math.max(...gesehen.map((g) => g.ort.y)).toFixed(2)} m, Bild ${SIDE.w} × ${SIDE.h}`);
ok(gesehen.length > 250 && gesehen.some((g) => g.ort.y < 0.56) && gesehen.some((g) => g.ort.y > 0.96), `Nur ${gesehen.length} Strahlen treffen die Scheibe, oder sie fehlt oben oder unten`);

// --- 1. Das Bild reicht über die ganze Scheibe ---------------------------------------------------------------------------
{
  const rand = gesehen.filter((g) => {
    const [x, y] = stelle(g.uv);
    return !(x > 0 && x < 1 && y > 0 && y < 1);
  });
  ok(!rand.length, `Auf ${rand.length} von ${gesehen.length} Stellen der Scheibe ist das Bild zu Ende, dort steht seine letzte Zeile oder Spalte (etwa bei ${rand[0]?.ort.toArray().map((v) => v.toFixed(2))})`);
}

// --- 2. Nicht verzerrt -----------------------------------------------------------------------------------------------------
{
  const e = 1e-3;
  let min = Infinity;
  let max = 0;
  for (const { uv: [u, v] } of gesehen) {
    const breit = (Math.abs(stelle([u + e, v])[0] - stelle([u - e, v])[0]) * SIDE.w) / (2 * e * mU);
    const hoch = (Math.abs(stelle([u, v + e])[1] - stelle([u, v - e])[1]) * SIDE.h) / (2 * e * mV);
    min = Math.min(min, hoch / breit);
    max = Math.max(max, hoch / breit);
  }
  ok(min > 0.95 && max < 1.05, `Auf einem Meter Scheibe stehen in der Höhe ${min.toFixed(2)}- bis ${max.toFixed(2)}-mal so viele Bildpunkte wie in der Breite, das Bild ist verzerrt`);
  // die Kamera selbst verzerrt auch nicht: gleich viele Bildpunkte je Winkel in beide Richtungen
  const E = sideCam.projectionMatrix.elements;
  const f0 = (E[0] * SIDE.w) / 2;
  const f1 = (E[5] * SIDE.h) / 2;
  ok(Math.abs(f0 / f1 - 1) < 1e-6, `Seitenkamera: Brennweite ${f0.toFixed(1)} Spalten, aber ${f1.toFixed(1)} Zeilen`);
}

// --- 3. Der Horizont, 4. vorn ist vorn ---------------------------------------------------------------------------------------
const auge = f.camera.position.y;
const uv = (y, z) => {
  const [z0, u0] = [P.getZ(0), UV.getX(0)];
  const su = Math.sign((UV.getX(P.count - 1) - u0) * (P.getZ(P.count - 1) - z0)) || -1;
  return [u0 + (su * (z - z0)) / mU, UV.getY(0) + (y - P.getY(0)) / mV];
};
{
  ok(gesehen.every((g) => Math.hypot(...uv(g.ort.y, g.ort.z).map((w, k) => w - g.uv[k])) < 1e-3), 'Der Maßstab der Scheibe stimmt nicht mit ihren Ecken überein');
  for (const z of [0.1, -0.3, -0.8]) {
    const r = richtung(stelle(uv(auge, z)));
    ok(Math.abs(grad(Math.asin(r.y))) < 0.6, `Auf Augenhöhe der Facecam (${auge} m, z = ${z}) zeigt das Seitenfenster nicht den Horizont, sondern ${grad(Math.asin(r.y)).toFixed(1)}° davon`);
  }
  const vorn = richtung(stelle(uv(auge, 0.1)));
  const hinten = richtung(stelle(uv(auge, -0.8)));
  ok(vorn.z < hinten.z && vorn.x < 0 && hinten.x < 0, 'Im Seitenfenster ist vorn und hinten vertauscht, oder es zeigt die andere Seite');
  const lot = new THREE.Vector3(0, 1, 0).transformDirection(sideCam.matrixWorldInverse);
  ok(lot.y > 0.9999, `Die Seitenkamera schaut ${grad(Math.acos(Math.min(1, lot.y))).toFixed(1)}° schräg, Hauswände laufen dann im Fenster schief`);
}

// --- 5. Linksverkehr -------------------------------------------------------------------------------------------------------
{
  const gespiegelt = seite(true);
  let weit = 0;
  for (const g of gesehen) {
    const w = stelle(g.uv);
    const r = richtung(w);
    const l = gespiegelt(w);
    weit = Math.max(weit, grad(Math.acos(Math.min(1, r.dot(l.set(-l.x, l.y, l.z))))));
  }
  ok(weit < 0.1, `Im Linksverkehr zeigt das Seitenfenster etwas anderes als im Rechtsverkehr, bis zu ${weit.toFixed(1)}° daneben`);
  seite(false);
}

// --- 6. Die Kabine ist dicht -------------------------------------------------------------------------------------------------
{
  // (unter der Lehne der Rückbank ist es dunkel, dort endet die Kabine)
  const bank = 0.2;
  const oben = leer.filter(([i, j]) => {
    strahl.setFromCamera(new THREE.Vector2(((i + 0.5) / B) * 2 - 1, 1 - ((j + 0.5) / H) * 2), f.camera);
    const { origin: o, direction: d } = strahl.ray;
    return o.y + (d.y * (-1.26 - o.z)) / d.z > bank;
  });
  ok(!oben.length, `${oben.length} Strahlen gehen an der Kabine vorbei ins Leere, etwa bei Bildpunkt ${oben[0]} von ${B} × ${H}`);
}

// --- 7. Ohne Seitenkamera: der Rückspiegel -----------------------------------------------------------------------------------
{
  const [wie] = main.match(/const rearCam = new THREE\.PerspectiveCamera\(.*?\);/);
  const rearCam = new Function('THREE', `${wie}\nreturn rearCam;`)(THREE);
  const stelleSpiegel = bild.match(/rearCam\.position\.copy\(.*\n\s*rearCam\.lookAt\(.*/)[0];
  new Function('rearCam', 'localToWorld', 'tmpV2', stelleSpiegel)(rearCam, (v) => v, new THREE.Vector3());
  ok(/facecam\.setRearView\(mirrorRT\.texture, rearCam\)/.test(main), 'main.js: Die Facecam bekommt das Bild des Rückspiegels ohne seine Kamera');
  f.setRearView(new THREE.Texture(), rearCam);
  const r = durch(rearCam);
  const rand = gesehen.filter((g) => !stelle(g.uv, 0).every((w) => w > 0 && w < 1));
  ok(!rand.length, `Ohne Seitenkamera ist auf ${rand.length} von ${gesehen.length} Stellen der Scheibe das Bild des Rückspiegels zu Ende`);
  // eine Hauswand längs der Straße, 10 m links vom Wagen: wo trifft sie der Blick durch die Scheibe?
  const wand = (p) => {
    const d = r(stelle(p, 0));
    const weit = (-10 - rearCam.position.x) / d.x;
    return weit > 0 ? [rearCam.position.z + d.z * weit, rearCam.position.y + d.y * weit] : [NaN, NaN];
  };
  const e = 1e-3;
  let min = Infinity;
  let max = 0;
  for (const { uv: [u, v] } of gesehen) {
    const breit = Math.abs(wand([u + e, v])[0] - wand([u - e, v])[0]) / mU;
    const hoch = Math.abs(wand([u, v + e])[1] - wand([u, v - e])[1]) / mV;
    min = Math.min(min, hoch / breit);
    max = Math.max(max, hoch / breit);
  }
  ok(min > 0.95 && max < 1.05, `Ohne Seitenkamera sind Hauswände im Seitenfenster verzerrt: ${min.toFixed(2)}- bis ${max.toFixed(2)}-mal so hoch wie breit`);
  for (const z of [0.1, -0.3, -0.8]) {
    const h = grad(Math.asin(r(stelle(uv(auge, z), 0)).y));
    ok(Math.abs(h) < 0.6, `Ohne Seitenkamera zeigt das Seitenfenster auf Augenhöhe (z = ${z}) nicht den Horizont, sondern ${h.toFixed(1)}° davon`);
  }
  const [vorn, hinten] = [0.1, -0.8].map((z) => wand(uv(auge, z))[0]);
  ok(vorn > 0 && vorn < hinten, `Ohne Seitenkamera steht im Seitenfenster vorn, was ${vorn?.toFixed(1)} m hinter dem Wagen ist, und hinten ${hinten?.toFixed(1)} m`);
  SPIEGEL.on = true;
  const l = durch(rearCam);
  SPIEGEL.on = false;
  ok(gesehen.every((g) => l(stelle(g.uv, 0)).x > 0), 'Im Linksverkehr zeigt das Seitenfenster ohne Seitenkamera die falsche Straßenseite');
  ok(!/gemalt|tFar|tNear/.test(f.winMat.fragmentShader), 'Im Seitenfenster zieht wieder eine gemalte Landschaft vorbei');
}

console.log(fails ? `${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `${checks} Prüfungen, alles in Ordnung`);
process.exit(fails ? 1 : 0);

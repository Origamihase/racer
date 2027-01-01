// Prüfstand Licht der Welt (src/world/light.js), Wolkenschatten (src/curve.js) und weite Schattenkarte
// (src/world/farshadow.js): Das kräftige Schönwetterlicht macht das Bild nicht heller oder
// dunkler als das frühere, weiche (eine besonnte Wiese bekommt gleich viel Licht), es macht nur die Schatten tiefer
// und bläulich. Und im Regen ist alles, wie es war: Ab Bewölkung FAIR_END gilt Wert für Wert das frühere Licht.
import { LIGHT, FAIR_END, worldLight, linear } from '../src/world/light.js';
import * as THREE from 'three';
import { CLOUD, SHADOW_FADE, cloudField, cloudSunAt, setCloudShadows, sunUniforms, W, WEICH, FIGUR, STANDBILD, NADEL, RINDE, HANG, WIESE, REETDACH, KUPPEL, STOFFDACH, BACKSTEIN, BRUCHSTEIN, QUADER, GROSS, ECKE, rundmauer, formWert, istAngestrahlt, istWeich, weichheit, weich, weichUniforms, STRAHLER } from '../src/curve.js';
import { rechner } from './lib/glsl.mjs';
import { FarShadow, FAR, FAR_LAYER } from '../src/world/farshadow.js';
import { readFileSync } from 'node:fs';
import { WIND, windGeo, windSway, setWind, windUniforms, windMaterials, WIND_GLSL } from '../src/world/wind.js';
import { coniferGeo, decidGeo, bushGeo } from '../src/world/scenery.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const lerp = (a, b, t) => a + (b - a) * t;
const Y = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b; // Helligkeit
const pct = (x) => `${(x * 100).toFixed(1)} %`;

// Höhe der Sonne: dieselbe Richtung wie in world/sky.js (dort gelesen, damit beide nicht auseinanderlaufen)
const sky = readFileSync(new URL('../src/world/sky.js', import.meta.url), 'utf8');
const m = /sunDirMap = new THREE\.Vector3\(([\d.]+), ([\d.]+), ([\d.]+)\)\.normalize\(\)/.exec(sky);
ok(!!m, 'world/sky.js: Richtung der Sonne gefunden');
const [sx, sy, sz] = m ? m.slice(1).map(Number) : [0.52, 0.6, 0.6];
const up = sy / Math.hypot(sx, sy, sz);
ok(/worldLight\(o, this\.light\)/.test(sky) && !/SUN_FAIR|HEMI_FAIR/.test(sky), 'world/sky.js nimmt das Licht aus worldLight');

// Licht auf einer waagrechten Fläche (three.js ohne Faktor π): in der Sonne und im Schatten
const lit = (L) => L.sunColor.map((c, i) => L.sun * c * up + L.hemi * L.sky[i]);
const shade = (L) => L.sky.map((c) => L.hemi * c);
// Licht auf einer senkrechten Wand, die von der Sonne weg zeigt: je zur Hälfte Himmel und Boden
const wall = (L) => L.sky.map((c, i) => L.hemi * 0.5 * (c + L.ground[i]));
// das frühere Gesetz: vom weichen Schönwetterlicht geradewegs zum Regen
const old = (o) => {
  const { soft: a, rain: b } = LIGHT;
  return { sun: lerp(a.sun, b.sun, o), hemi: lerp(a.hemi, b.hemi, o), sunColor: a.sunColor, sky: a.sky.map((c, i) => lerp(c, b.sky[i], o)), ground: a.ground };
};
const same = (A, B) => Math.abs(A.sun - B.sun) < 1e-12 && Math.abs(A.hemi - B.hemi) < 1e-12
  && ['sunColor', 'sky', 'ground'].every((k) => A[k].every((c, i) => Math.abs(c - B[k][i]) < 1e-12));

// 1. Das frühere Licht steht hier so, wie es im Spiel war
{
  const { soft, rain } = LIGHT;
  ok(soft.sun === 3.05 && soft.hemi === 2.05 && String(soft.sky) === '0.69,0.79,1' && same({ ...soft, sunColor: linear(0xfff0d9), ground: linear(0xc3cf9c) }, soft),
    'früheres Schönwetterlicht: Sonne 3,05 (fff0d9), Himmel 2,05 (0,69 0,79 1,0), Boden c3cf9c');
  ok(rain.sun === 0.36 && rain.hemi === 1.6 && String(rain.sky) === '0.6,0.66,0.74' && String(rain.sunColor) === String(soft.sunColor) && String(rain.ground) === String(soft.ground),
    'Regen: Sonne 0,36, Himmel 1,6 (0,6 0,66 0,74), Farben von Sonne und Boden wie früher');
}

// 2. Schönes Wetter: gleich hell in der Sonne, deutlich tiefere, blauere Schatten
{
  const neu = worldLight(0);
  const alt = old(0);
  ok(same(neu, LIGHT.fair), 'Bewölkung 0 ist das Schönwetterlicht');
  const k = Y(lit(neu)) / Y(lit(alt));
  ok(Math.abs(k - 1) < 0.02, `besonnte Wiese: ${pct(k)} der früheren Helligkeit (erlaubt ±2 %)`);
  const rNeu = Y(shade(neu)) / Y(lit(neu));
  const rAlt = Y(shade(alt)) / Y(lit(alt));
  ok(rNeu > 0.2 && rNeu < 0.3, `Schatten auf der Wiese: ${pct(rNeu)} des Lichts in der Sonne (früher ${pct(rAlt)}; gewollt 20 bis 30 %)`);
  ok(Math.abs(rAlt - 0.5) < 0.03, `früher war der Schatten halb so hell (${pct(rAlt)})`);
  const blue = (c) => c[2] / c[0];
  ok(blue(shade(neu)) > blue(shade(alt)) * 1.5, `der Schatten ist bläulicher (Blau zu Rot ${blue(shade(neu)).toFixed(2)}, früher ${blue(shade(alt)).toFixed(2)})`);
  ok(neu.sunColor[2] / neu.sunColor[0] < alt.sunColor[2] / alt.sunColor[0], 'die Sonne ist wärmer');
  const w = Y(wall(neu)) / Y(wall(alt));
  ok(w > 0.55 && w < 0.8, `Wand im Schatten: ${pct(w)} der früheren Helligkeit (nicht unter 55 %: Schattenseiten sollen nicht zulaufen)`);
  const mx = Math.max(...lit(neu)) / Math.max(...lit(alt));
  ok(mx < 1.25, `kein Farbkanal in der Sonne über dem 1,25-Fachen von früher (${mx.toFixed(2)}): helle Flächen brennen nicht aus`);
}

// 2a. Bodenlicht bei schönem Wetter (Stylized 3D, Paket P5): so hell wie das frühere olivgrüne (±2 %), aber warm
// (Rot zu Grün mindestens ein Siebtel höher). Das frühere Licht und der Regen behalten ihr Bodenlicht (Punkt 1).
{
  const neu = LIGHT.fair.ground;
  const alt = linear(0xc3cf9c);
  const k = Y(neu) / Y(alt);
  ok(Math.abs(k - 1) < 0.02, `Bodenlicht bei Sonne: ${pct(k)} der früheren Helligkeit (erlaubt ±2 %)`);
  const warm = (c) => c[0] / c[1];
  ok(warm(neu) > warm(alt) * 1.15, `Bodenlicht bei Sonne warm statt olivgrün (Rot zu Grün ${warm(neu).toFixed(2)}, früher ${warm(alt).toFixed(2)})`);
}

// 3. Regen wie früher: ab FAIR_END Wert für Wert das frühere Gesetz
{
  ok(FAIR_END > 0.3 && FAIR_END <= 0.55, `FAIR_END ${FAIR_END}: unter der Bewölkung eines Schauers (ab 0,57)`);
  let bad = 0;
  for (let o = FAIR_END; o <= 1 + 1e-9; o += 0.01) if (!same(worldLight(Math.min(1, o)), old(Math.min(1, o)))) bad++;
  ok(bad === 0, `Bewölkung ${FAIR_END} bis 1: das frühere Licht (${bad} Abweichungen)`);
  ok(same(worldLight(1), { ...LIGHT.rain }), 'Bewölkung 1 ist der Regen');
}

// 4. Dazwischen: stetig, die Sonne nimmt mit jeder Wolke ab, die besonnte Wiese wird nie heller als bei schönem Wetter
{
  let jump = 0;
  let up2 = 0;
  let bright = 0;
  let prev = worldLight(0);
  const y0 = Y(lit(prev));
  for (let i = 1; i <= 1000; i++) {
    const L = worldLight(i / 1000);
    if (Math.abs(L.sun - prev.sun) > 0.02 || Math.abs(L.hemi - prev.hemi) > 0.01 || L.sky.some((c, j) => Math.abs(c - prev.sky[j]) > 0.01)) jump++;
    if (L.sun > prev.sun) up2++;
    if (Y(lit(L)) > y0 + 1e-9) bright++;
    prev = L;
  }
  ok(jump === 0, `kein Sprung zwischen Bewölkung 0 und 1 (${jump})`);
  ok(up2 === 0, `die Sonne wird mit der Bewölkung nie stärker (${up2})`);
  ok(bright === 0, `die besonnte Wiese ist nie heller als bei schönem Wetter (${bright})`);
}

// 5. worldLight schreibt in das mitgegebene Ziel und legt je Aufruf nichts Neues an
{
  const out = worldLight(0);
  const refs = [out.sunColor, out.sky, out.ground];
  const r = worldLight(0.3, out);
  ok(r === out && refs[0] === out.sunColor && refs[1] === out.sky && refs[2] === out.ground, 'worldLight füllt das Ziel, ohne Felder zu ersetzen');
  ok(LIGHT.fair.sun === 4.88 && same(worldLight(0), LIGHT.fair), 'das Ziel eines früheren Aufrufs ändert die Tabelle nicht');
}

// 6. Wolkenschatten (src/curve.js): Die Kachel ist nahtlos, die Flecken liegen am Boden fest und ziehen nur mit dem
// Wind, und die Rechnung für Innenraum und Facecam (cloudSunAt) ist dieselbe wie im Shader
{
  const n = CLOUD.n;
  const f = cloudField();
  let cover = 0;
  let max = 0;
  let seam = 0;
  let step = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = f[j * n + i];
    if (v > 0) cover++;
    max = Math.max(max, v);
    const right = f[j * n + ((i + 1) % n)];
    const down = f[((j + 1) % n) * n + i];
    const d = Math.max(Math.abs(v - right), Math.abs(v - down));
    step = Math.max(step, d);
    if (i === n - 1 || j === n - 1) seam = Math.max(seam, d);
  }
  ok(f.length === n * n && max === 255, `Kachel ${n} × ${n}, dichteste Stelle 255 (${max})`);
  ok(cover / f.length > 0.3 && cover / f.length < 0.5, `${pct(cover / f.length)} der Fläche liegen unter einem Fleck (gewollt 30 bis 50 %)`);
  ok(step <= 80, `weiche Ränder: von Punkt zu Punkt (${(CLOUD.tile / n).toFixed(1)} m) höchstens ${step} von 255 (erlaubt 80)`);
  ok(seam <= step && seam > 0, `nahtlos: über den Rand der Kachel höchstens ${seam} von 255, nicht mehr als mitten in ihr`);

  // am Boden fest: Ein Punkt, der 300 m voraus liegt, hat nach 120 m Fahrt (dann 180 m voraus) denselben Schatten
  let drift = 0;
  let lo = 1;
  let hi = 0;
  for (let k = 0; k < 400; k++) {
    const x = (k * 37) % 400 - 200;
    const s = 1000 + k * 917.3;
    setCloudShadows(s, 50, 1);
    const a = cloudSunAt(x, -300);
    setCloudShadows(s + 120, 50, 1);
    drift = Math.max(drift, Math.abs(a - cloudSunAt(x, -180)));
    lo = Math.min(lo, a);
    hi = Math.max(hi, a);
  }
  ok(drift < 1e-6, `Flecken liegen am Boden fest (größte Abweichung nach 120 m Fahrt ${drift.toExponential(1)})`);
  ok(Math.abs(lo - (1 - CLOUD.strength)) < 0.01 && hi === 1, `Anteil der Sonne zwischen ${lo.toFixed(2)} und ${hi} (Stärke ${CLOUD.strength})`);
  // mit dem Wind: Nach t Sekunden liegt derselbe Schatten wind · t weiter
  setCloudShadows(5000, 0, 1);
  const before = [];
  for (let k = 0; k < 50; k++) before.push(cloudSunAt(k * 13 - 300, -k * 29));
  setCloudShadows(5000, 40, 1);
  let wind = 0;
  for (let k = 0; k < 50; k++) wind = Math.max(wind, Math.abs(before[k] - cloudSunAt(k * 13 - 300 - CLOUD.wind[0] * 40, -k * 29 - CLOUD.wind[1] * 40)));
  ok(wind < 1e-6, `Flecken ziehen mit dem Wind (${CLOUD.wind} m/s; Abweichung ${wind.toExponential(1)})`);
  // die Kachel liegt schräg: entlang der Straße wiederholt sich der Schatten nicht nach einer Kachellänge
  setCloudShadows(0, 0, 1);
  let rep = 0;
  for (let k = 0; k < 200; k++) rep = Math.max(rep, Math.abs(cloudSunAt(0, -k * 7) - cloudSunAt(0, -k * 7 - CLOUD.tile)));
  ok(rep > 0.2, `schräge Kachel: ${CLOUD.tile} m weiter liegt ein anderer Schatten (Unterschied bis ${rep.toFixed(2)})`);
  // und auch nicht nach einigen Kacheln: Wie nah kommt die Kachel entlang der Straße (0 bis 12 km) wieder an dieselbe Stelle?
  {
    const T = CLOUD.tile, c = Math.cos(CLOUD.turn) / T, sn = Math.sin(CLOUD.turn) / T;
    const f = (v) => Math.min(v - Math.floor(v), Math.ceil(v) - v);
    let miss = Infinity, at = 0;
    for (let d = 1000; d <= 12000; d += 5) {
      const m = Math.hypot(f(sn * d), f(c * d)) * T;
      if (m < miss) { miss = m; at = d; }
    }
    ok(miss >= 40, `entlang der Straße kehrt die Kachel in 12 km höchstens bis auf ${miss.toFixed(0)} m wieder (bei ${at} m)`);
  }
  // aus: Stärke 0, überall volle Sonne; unter 0 und über 1 wird begrenzt
  setCloudShadows(777, 9, 0);
  let off = 1;
  for (let k = 0; k < 100; k++) off = Math.min(off, cloudSunAt(k * 11, -k * 53));
  ok(off === 1, 'Stärke 0: überall volle Sonne');
  setCloudShadows(777, 9, -0.4);
  ok(sunUniforms.uCloud.value.z === 0, 'negative Stärke wird 0 (Bewölkung über CLOUD.end)');
  setCloudShadows(777, 9, 3);
  ok(sunUniforms.uCloud.value.z === CLOUD.strength, 'Stärke über 1 wird begrenzt');
  ok(sunUniforms.uCloud.value.x >= 0 && sunUniforms.uCloud.value.x < 1 && sunUniforms.uCloud.value.y >= 0 && sunUniforms.uCloud.value.y < 1, 'Versatz bleibt in der Kachel (auch nach vielen Kilometern genau)');
  ok(CLOUD.end < FAIR_END, `Schatten sind weg (Bewölkung ${CLOUD.end}), bevor das Schönwetterlicht es ist (${FAIR_END})`);
  // der Himmel reicht sie weiter, und wer das Sonnenlicht selbst liest, rechnet den Anteil ein
  ok(/setCloudShadows\(s, this\.cloudT, this\.cloudK \* \(1 - o \/ CLOUD\.end\)\)/.test(sky), 'world/sky.js stellt die Wolkenschatten in jedem Bild');
  const kit = ['citycore', 'brunnenwasser'].map((f) => readFileSync(new URL(`../src/world/kit/${f}.js`, import.meta.url), 'utf8')).join('\n');
  const reads = kit.split('directionalLights[0].color').slice(1);
  const ohne = reads.filter((s) => !/\bcwSunK\b/.test(s.slice(0, 260)));
  ok(reads.length >= 3 && !ohne.length, `Stadtbaukasten und Wasser: ${ohne.length} von ${reads.length} Stellen lesen das Sonnenlicht selbst, ohne den Wolkenschatten einzurechnen: ${ohne.map((s) => s.slice(0, 60).trim()).join(' … ')}`);
}

// 7. Weite Schattenkarte (src/world/farshadow.js): Der Kasten liegt vor der Kamera, rastet auf ganze Punkte der Welt
// ein (sonst flimmern Schattenkanten beim Fahren) und rechnet die Welt richtig in die Karte um
{
  const far = new FarShadow();
  ok(!far.on && sunUniforms.uFar.value.x === 0 && sunUniforms.uFarMap.value === far.rt.depthTexture, 'aus: Stärke 0, eine winzige leere Karte hängt am Shader');
  far.setSize(2048);
  ok(far.on && far.rt.width === 2048 && sunUniforms.uFarMap.value === far.rt.depthTexture, 'an: Karte 2048 × 2048 hängt am Shader');
  ok(far.rt.depthTexture.compareFunction === THREE.LessEqualCompare && far.material.side === THREE.BackSide, 'Tiefenvergleich in der Karte, Rückseiten als Schattenwerfer');
  // Sonne und Achsen wie world/sky.js bei Kurs psi
  const axes = (psi) => {
    const sun = new THREE.Vector3(sx, sy, sz).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -psi);
    const eU = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 0, -1), sun).normalize();
    const eV = new THREE.Vector3().crossVectors(sun, eU);
    return { sun, eU, eV };
  };
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 3200);
  // Oben in der Karte liegt voraus (Sky.placeShadow: farUp)
  const VOR = new THREE.Vector3(0, 0, -1);
  const at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(sunUniforms.uFarM.value);
  let worst = 0;
  let depthBad = 0;
  let snapBad = 0;
  let coverBad = 0;
  for (let k = 0; k < 60; k++) {
    const psi = (k - 30) * 0.1;
    const { sun, eU, eV } = axes(psi);
    cam.position.set((k % 7) - 3, 1.3 + (k % 5), 0);
    cam.lookAt(cam.position.x + Math.sin(k * 0.05) * 0.2, 1, -50);
    cam.updateMatrixWorld(true);
    // geradeaus: Der Spieler steht nach s Metern bei z = −s im Rahmen der Sonne (Sky.placeShadow, farOff)
    const s = 1000 + k * 333.3;
    const off = { u: -eU.z * s, v: -eV.z * s };
    far.place(cam, sun, eU, eV, VOR, off);
    // Mitte des Kastens am Boden
    const c = far.camera.position.clone().addScaledVector(sun, -FAR.depth / 2);
    const m = at(c.x, 0, c.z);
    worst = Math.max(worst, Math.abs(m.x - 0.5), Math.abs(m.y - 0.5));
    // ein Punkt näher an der Sonne hat die kleinere Tiefe, und der Boden liegt mitten im Tiefenbereich
    const up = at(c.x + sun.x * 30, sun.y * 30, c.z + sun.z * 30);
    if (!(up.z < m.z && m.z > 0.3 && m.z < 0.7 && Math.abs(up.x - m.x) < 1e-6 && Math.abs(up.y - m.y) < 1e-6)) depthBad++;
    // der Boden vom Wagen bis 500 m voraus und 150 m zur Seite liegt in der Karte (bei Kurs der Straße bis ±1,2 rad)
    if (Math.abs(psi) <= 1.2) for (const [x, z] of [[0, 0], [0, -500], [150, -200], [-150, -200], [0, 40]]) {
      const q = at(x, 0, z);
      if (!(q.x > 0.02 && q.x < 0.98 && q.y > 0.02 && q.y < 0.98)) coverBad++;
    }
    // eingerastet: die Lage der Karte gegen die Welt (die mit s nach +z rückt) ist ein ganzes Vielfaches eines Punkts
    const u = eU.x * c.x + eU.z * c.z + off.u;
    const v = eV.x * c.x + eV.z * c.z + off.v;
    const fu = Math.abs(u / (FAR.u / far.size) - Math.round(u / (FAR.u / far.size)));
    const fv = Math.abs(v / (FAR.v / far.size) - Math.round(v / (FAR.v / far.size)));
    if (fu > 1e-6 || fv > 1e-6) snapBad++;
  }
  ok(worst < 1e-9, `die Mitte des Kastens liegt in der Mitte der Karte (Abweichung ${worst.toExponential(1)})`);
  ok(depthBad === 0, `Tiefe wächst von der Sonne weg, der Boden liegt mitten im Tiefenbereich (${depthBad} Verstöße)`);
  ok(coverBad === 0, `der Boden vom Wagen bis 500 m voraus und 150 m zur Seite liegt in der Karte (${coverBad} Punkte draußen)`);
  ok(snapBad === 0, `der Kasten rastet auf ganze Punkte der Welt ein (${snapBad} Verstöße)`);
  const U = sunUniforms.uFar.value;
  ok(U.x === 1 && U.y > 0 && U.y < 0.001 && U.w === 1 / 2048, `Stärke 1, Luft ${(U.y * (FAR.depth - FAR.near)).toFixed(2)} m, Punktgröße 1/2048`);
  far.setSize(0);
  ok(!far.on && U.x === 0, 'wieder aus: Stärke 0');
  const before = sunUniforms.uFarM.value.clone();
  far.place(cam, ...Object.values(axes(0)), VOR, { u: 0, v: 5 });
  ok(before.equals(sunUniforms.uFarM.value) && U.x === 0, 'aus: place stellt nichts');
  // dieselben Ränder wie die feine Karte, und wer Schatten wirft, liegt auf der Ebene der weiten Karte
  const curveSrc = readFileSync(new URL('../src/curve.js', import.meta.url), 'utf8');
  ok(Number(SHADOW_FADE.edge) === 0.04 && Number(SHADOW_FADE.far) === 0.29, 'Ränder der feinen Karte wie zuvor');
  // Übergabe zwischen den Karten: getShadow (sky.js) blendet linear vom Anteil der weiten zu dem der feinen. So
  // bleibt ein Schatten, den beide sehen, im ganzen Übergang voll (früher multipliziert: bei halbem Gewicht 25 % Sonne)
  const skySrc = readFileSync(new URL('../src/world/sky.js', import.meta.url), 'utf8');
  ok(skySrc.includes('return mix( cwFarLit, mix( 1.0, shadow, shadowIntensity ), shFade );'), 'sky.js: feine und weite Karte linear überblendet');
  ok(/#if ! \( defined\( USE_SHADOWMAP \) && NUM_DIR_LIGHT_SHADOWS > 0 \)\n    cwSunK \*= cwFarLit;/.test(curveSrc) && !/cwSunK \*= mix\( 1\.0, cwLit/.test(curveSrc),
    'curve.js: mit feiner Karte steckt die weite nicht noch einmal in cwSunK (das bleibt den Wolken)');
  const mix = (a, b, t) => a + (b - a) * t;
  const hand = (near, far, fN) => mix(far, mix(1, near, 1), fN);
  let worstBand = 0, worstLit = 1;
  for (let fN = 0; fN <= 1.0001; fN += 0.05) {
    worstBand = Math.max(worstBand, hand(0, 0, fN));
    worstLit = Math.min(worstLit, hand(1, 1, fN));
  }
  ok(worstBand === 0 && worstLit === 1, `im Übergang: Schatten beider Karten bleibt voll (höchstens ${pct(worstBand)} Sonne), Sonne beider bleibt Sonne`);
  for (const f of ['world/xxl/forest.js', 'world/scenery.js', 'world/kit/citycore.js']) {
    ok(/layers\.enable\(FAR_LAYER\)/.test(readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')), `${f}: Schattenwerfer liegen auf der Ebene der weiten Karte`);
  }
  ok(far.camera.layers.mask === 1 << FAR_LAYER, 'die Kamera der weiten Karte sieht nur diese Ebene');
}


// Nach einer fehlgeschlagenen Schattenkarte müssen auch der nächste Durchgang und das Aufwärmen
// den ursprünglichen Wagen, Hintergrund und das bisherige Renderziel vorfinden.
for (const art of ['an', 'aus', 'warm']) {
  for (const abbruch of art === 'aus' ? ['clear'] : ['clear', 'render']) {
    const far = new FarShadow();
    if (art === 'an') far.setSize(2048);
    const szene = new THREE.Scene();
    const wagen = new THREE.Mesh();
    wagen.visible = art !== 'warm';
    szene.add(wagen);
    const material = new THREE.MeshBasicMaterial();
    const hintergrund = new THREE.Color(0x74a3ce);
    szene.overrideMaterial = material;
    szene.background = hintergrund;
    const nebel = new THREE.Fog(0xcedbec, 140, 400);
    szene.fog = nebel;
    const vorher = {};
    let ziel = vorher;
    let seite = 2;
    let stufe = 1;
    const fehler = new Error(abbruch);
    let sturz = true;
    let geloescht = 0;
    let gezeichnet = 0;
    const fall = `${art} mit Fehler in ${abbruch}`;
    const renderer = {
      autoClear: true,
      getRenderTarget: () => ziel,
      getActiveCubeFace: () => seite,
      getActiveMipmapLevel: () => stufe,
      setRenderTarget(z, s = 0, m = 0) { ziel = z; seite = s; stufe = m; },
      clear() {
        geloescht++;
        ok(ziel === far.rt, fall + ' löscht außerhalb der Karte');
        if (sturz && abbruch === 'clear') throw fehler;
      },
      render() {
        gezeichnet++;
        ok(!szene.fog, fall + ' übersetzt die Tiefenprogramme für die weite Karte mit Nebel ein zweites Mal');
        ok(!wagen.visible && !this.autoClear && !szene.background && szene.overrideMaterial === far.material, fall + ' zeichnet mit falschen Einstellungen');
        ok(far.camera.layers.mask === 1 << (art === 'warm' ? 29 : FAR_LAYER), fall + ' sieht die falsche Ebene');
        if (sturz && abbruch === 'render') throw fehler;
      },
    };
    const lauf = () => art === 'warm' ? far.warm(renderer, szene, wagen, 29) : far.render(renderer, szene, wagen);
    const pruefe = () => {
      ok(ziel === vorher && seite === 2 && stufe === 1, fall + ' lässt das falsche Renderziel aktiv');
      ok(szene.fog === nebel, fall + ' verliert den Nebel für das nächste Bild');
      ok(renderer.autoClear && szene.background === hintergrund && szene.overrideMaterial === material, fall + ' verstellt die Szene');
      ok(wagen.visible === (art !== 'warm') && !wagen.layers.isEnabled(FAR_LAYER) && far.on === (art === 'an') && far.camera.layers.mask === 1 << FAR_LAYER, fall + ' verstellt Wagen, Schatten oder Ebene');
    };
    let aufgefangen;
    try {
      lauf();
    } catch (e) {
      aufgefangen = e;
    }
    ok(aufgefangen === fehler, fall + ' verschluckt die ursprüngliche Ausnahme');
    pruefe();
    sturz = false;
    lauf();
    pruefe();
    if (art === 'aus') lauf();
    ok(geloescht === 2 && gezeichnet === (art === 'aus' ? 0 : abbruch === 'render' ? 2 : 1), fall + ' wiederholt die Karte falsch');
  }
}

// Wind in Bäumen und Büschen (src/world/wind.js)
{
  // der Fuß steht, die Spitze schwingt, nichts mehr als 1
  for (const [name, g] of [['Nadelbaum', coniferGeo()], ['Laubbaum', decidGeo()], ['Busch', bushGeo()]]) {
    windGeo(g);
    const p = g.attributes.position;
    const w = g.attributes.cwWind;
    let lo = Infinity, hi = 0, base = 0, h = 0, minY = Infinity;
    for (let i = 0; i < p.count; i++) {
      h = Math.max(h, p.getY(i));
      minY = Math.min(minY, p.getY(i));
    }
    for (let i = 0; i < p.count; i++) {
      lo = Math.min(lo, w.getX(i));
      hi = Math.max(hi, w.getX(i));
      if (p.getY(i) < 0.05 * h) base = Math.max(base, w.getX(i));
    }
    ok(minY >= -0.31, `${name}: Fuß bei y = 0, Stamm höchstens 0,3 m im Boden (tiefster Punkt ${minY.toFixed(2)} m)`);
    ok(lo >= 0 && hi <= 1 && hi > 0.3, `${name}: Gewicht 0 … ${hi.toFixed(2)} (Höhe ${h.toFixed(1)} m)`);
    ok(base < 0.01, `${name}: am Fuß bewegt sich nichts (${base.toFixed(4)})`);
    ok(windGeo(g) === g && g.attributes.cwWind === w, `${name}: zweimal eintragen ändert nichts`);
  }
  // nie weiter als die Luft der Hüllen der Reihen, bei Regen kräftiger, und es bewegt sich wirklich
  let worst = 0;
  for (const o of [0, 0.5, 1]) {
    setWind(0, o);
    for (let t = 0; t < 60; t += 0.37) for (let x = -300; x <= 300; x += 37) worst = Math.max(worst, Math.abs(windSway(x, -x * 1.7, t)));
  }
  ok(worst <= WIND.max && WIND.max < 0.25, `größter Ausschlag ${worst.toFixed(3)} m (Grenze ${WIND.max} m, Luft der Hüllen 0,25 m)`);
  setWind(0, 0);
  const fair = windUniforms.uWind.value.y;
  setWind(0, 1);
  ok(windUniforms.uWind.value.y > fair * 1.3, 'bei Regen weht es kräftiger');
  setWind(0, 0);
  let span = -Infinity;
  let low = Infinity;
  for (let t = 0; t < 20; t += 0.1) {
    span = Math.max(span, windSway(10, 20, t));
    low = Math.min(low, windSway(10, 20, t));
  }
  ok(span - low > 0.08, `die Spitze eines großen Baums wandert ${((span - low) * 100).toFixed(0)} cm hin und her`);
  // Nachbarn schwingen nicht im Gleichtakt
  let differ = 0;
  for (let t = 0; t < 20; t += 0.5) differ = Math.max(differ, Math.abs(windSway(0, 0, t) - windSway(13, 7, t)));
  ok(differ > 0.02, `Nachbarn schwingen gegeneinander versetzt (${(differ * 100).toFixed(0)} cm)`);
  // Shader: dieselbe Rechnung, eigene Programme für Bild und Schatten, Stelle in PROJECT vorhanden
  ok(/sin\( uWind\.x \* 1\.3 - cwPh \) \* 0\.55 \+ sin\( uWind\.x \* 2\.9 - cwPh \* 1\.7 \) \* 0\.25 \+ 0\.45/.test(WIND_GLSL)
    && Math.abs(0.55 + 0.25 + 0.45 - WIND.peak) < 1e-9, 'Shader und windSway rechnen gleich');
  const { mat, depth } = windMaterials();
  ok(mat.customProgramCacheKey() !== 'curved-world' && depth.customProgramCacheKey() !== mat.customProgramCacheKey(), 'eigene Programme für Bild und Schatten');
  ok(depth.depthPacking === THREE.RGBADepthPacking, 'Schatten-Tiefe wie bei three.js gepackt');
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader };
  depth.onBeforeCompile(sh);
  ok(sh.vertexShader.includes('cwWind * cwS') && sh.uniforms.uWind === windUniforms.uWind, 'Tiefen-Shader bekommt den Wind');
  const curveSrc = readFileSync(new URL('../src/curve.js', import.meta.url), 'utf8');
  // (dazwischen setzen Instanzen und Ortsstücke nur ihren Fuß für die ganzen Körper, KOERPER: Die Lage bleibt)
  ok(/mvPosition = instanceMatrix \* mvPosition;\n  \/\/ CW_WIND\n(?:(?:  .*|#else)\n)*#endif\nvec4 cwPos/.test(curveSrc), 'Wind nach dem Legen der Instanz, vor dem Biegen');
  ok(!/mvPosition = instanceMatrix \* mvPosition;\n  \/\/ CW_WIND\n(?:(?:  .*|#else)\n)*?.*mvPosition\s*[*+-]?=[\s\S]*?\nvec4 cwPos/.test(curveSrc), 'zwischen Wind und Biegen ändert nichts die Lage');
  for (const f of ['world/xxl/forest.js', 'world/scenery.js']) {
    const src = readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    ok(/customDepthMaterial = /.test(src) && /\bpflanzGeo\(/.test(src), `${f}: Pflanzen mit Wind, Schatten schwingen mit`);
  }
  // (beide holen ihre Pflanzen aus xxl/pflanzen.js: Was wächst, wiegt sich, Steine und Holz nicht)
  const { PFLANZEN, WALD, pflanzGeo } = await import('../src/world/xxl/pflanzen.js');
  const falsch = WALD.filter((name) => !!pflanzGeo(name).attributes.cwWind !== PFLANZEN.includes(name));
  ok(PFLANZEN.length > 15 && WALD.length > PFLANZEN.length && !falsch.length, `xxl/pflanzen.js: ${PFLANZEN.length} Pflanzen wiegen sich im Wind, ${WALD.length - PFLANZEN.length} Waldsachen nicht (${falsch.join(', ') || 'keine Ausnahme'})`);
}

// Weiche Formen und Kontakt-AO (src/curve.js WEICH, Stylized 3D, Paket B3). Für harte Flächen rechnet der Shader
// genau wie Lambert: Darum gelten alle Werte oben unverändert (Wiese, Schatten, Wand). Organische Formen (Kronen,
// Büsche, Figuren) bekommen einen weichen Übergang ins Dunkle und ein schmales, warmes Kantenlicht; was auf dem Boden
// steht, ein schmales, kräftiges Kontakt-AO am Fuß über dem breiten, weichen Verlauf seiner Farben.
{
  // dieselbe Rechnung wie RE_Direct_Weich und WEICH_FUSS (s: Weichheit 0 … 1; cos: Sonne zur Fläche; nv: Blick zur
  // Fläche; h: Höhe über dem Fuß in Bandbreiten; ny: wie sehr die Fläche nach oben zeigt)
  const kl = (v) => Math.min(1, Math.max(0, v));
  const sonne = (cos, s) => kl((cos + WEICH.wrap * s) / (1 + WEICH.wrap * s));
  const rand = (cos, nv, s) => WEICH.rim * s * (1 - kl(nv)) ** 4 * kl(cos * 2 + 0.3);
  const fuss = (h, ny) => {
    const t = kl(h);
    return 1 - WEICH.fuss * (1 - t * t * (3 - 2 * t)) ** 2 * (1 - Math.max(ny, 0));
  };
  let hart = 0;
  for (let c = -1; c <= 1; c += 0.01) for (let nv = 0; nv <= 1; nv += 0.05) hart = Math.max(hart, Math.abs(sonne(c, 0) - Math.max(c, 0)), rand(c, nv, 0));
  ok(hart === 0, 'hart (Weichheit 0): Sonne genau wie Lambert, kein Kantenlicht');
  ok(fuss(2, 0) === 1 && fuss(1, 0) === 1 && fuss(0, 1) === 1, 'kein Kontakt-AO ohne Fuß, ab einer Bandbreite über dem Fuß und auf Flächen, die nach oben zeigen');
  // weicher Übergang: die Sonnenseite bleibt, wie sie war; der Knick rückt in den Schatten
  const k0 = sonne(0, 1);
  let mono = true;
  let nieDunkler = true;
  for (let c = -1; c < 1; c += 0.01) {
    mono &&= sonne(c + 0.01, 1) >= sonne(c, 1);
    nieDunkler &&= sonne(c, 1) >= Math.max(c, 0) - 1e-12;
  }
  ok(sonne(1, 1) === 1 && mono && nieDunkler, 'weich, voll beschienen so hell wie hart (die Sonnenseite wird nicht heller); nie dunkler als hart, stetig');
  ok(k0 > 0.15 && k0 < 0.3, `weich, an der Schattengrenze ${pct(k0)} der Sonne statt 0 (gewollt 15 bis 30 %)`);
  ok(sonne(-WEICH.wrap, 1) === 0 && sonne(-WEICH.wrap + 0.05, 1) > 0, `ganz im Schatten erst ${WEICH.wrap} jenseits der Grenze`);
  // Kantenlicht: schmal, nur auf der Sonnenseite, warm; es hängt an der Sonne samt Wolken und Schatten (directLight.color)
  ok(rand(1, 1, 1) === 0 && Math.abs(rand(1, 0, 1) - WEICH.rim) < 1e-12 && WEICH.rim <= 0.35, `Kantenlicht 0 bei Blick auf die Fläche, ${pct(WEICH.rim)} der Sonne bei streifendem Blick (höchstens 35 %)`);
  ok(rand(1, 0.5, 1) < 0.025 && rand(1, 0.3, 1) < 0.1, `schmal: bei halb streifendem Blick ${pct(rand(1, 0.5, 1))}, bei 0,3 ${pct(rand(1, 0.3, 1))}`);
  ok(rand(-0.15, 0, 1) === 0 && rand(0.35, 0, 1) === WEICH.rim, 'nur, wo die Sonne hinkommt: von der Sonne abgewandt keins, ab cos 0,35 volles');
  ok(WEICH.farbe[0] === 1 && WEICH.farbe[0] > WEICH.farbe[1] && WEICH.farbe[1] > WEICH.farbe[2], `warm (${WEICH.farbe.join(' ')})`);
  // Kontakt-AO: schmal und kräftig über dem breiten Verlauf
  ok(Math.abs(1 - fuss(0, 0) - WEICH.fuss) < 1e-12 && WEICH.fuss >= 0.15 && WEICH.fuss <= 0.3, `am Fuß ${pct(1 - fuss(0, 0))} dunkler (gewollt 15 bis 30 %)`);
  ok(1 - fuss(0.5, 0) < 0.07 && 1 - fuss(0.25, 0) > 0.1, `nach oben schnell weg: ein Viertel Bandbreite ${pct(1 - fuss(0.25, 0))}, halbe ${pct(1 - fuss(0.5, 0))}`);
  // Zahl je Eckpunkt: Weichheit in Hundertsteln und Höhe kommen im Shader (32 Bit) heraus, wie sie hineingingen
  let kod = 0;
  for (let n = 0; n <= 100; n++) {
    for (let h = -3; h <= 60; h += 0.37) {
      const v = Math.fround(formWert(h, n / 100));
      const cwN = Math.floor((v + 500) / 1000);
      kod = Math.max(kod, Math.abs(cwN / 100 - n / 100), Math.abs(v - 1000 * cwN - h));
      if (weichheit(v) !== n / 100) kod = Infinity;
    }
  }
  ok(kod < 0.01, `cwForm: Weichheit genau, Höhe auf ${kod.toFixed(4)} Bandbreiten genau (32 Bit)`);
  ok(formWert(null, true) === 100002 && formWert(null, false) === 2 && formWert(1e6, false) === 499, 'ohne Fuß: Höhe 2 (kein Band); große Höhen auf 499 begrenzt');
  // Shader: weich() fügt genau das ein, Uniforms geteilt; ausgeschaltet (Prüfschalter) das Programm wie vor Paket B3
  const curveSrc = readFileSync(new URL('../src/curve.js', import.meta.url), 'utf8');
  // die günstigere Fassung (Korrektur nach B3) springt nur dort über die Rechnung, wo sie nichts ändert
  ok(curveSrc.includes('float dotNL = saturate( ( cwD + cwW ) / ( 1.0 + cwW ) );') && curveSrc.includes('float cwW = uWeich.x * vCw.x;')
    && curveSrc.includes('float cwS = saturate( cwD * 2.0 + 0.3 );') && curveSrc.includes('irradiance += ( uWeich.y * vCw.x * cwV * cwV * cwS ) * directLight.color * uWeichFarbe;')
    && curveSrc.includes('diffuseColor.rgb *= 1.0 - uWeich.z * cwF * cwF * vCw.z;') && curveSrc.includes('float cwF = 1.0 - smoothstep( 0.0, 1.0, cwFuss );'),
  'Shader und diese Rechnung stimmen überein (Übergang, Kantenlicht an der Sonne, Kontakt-AO)');
  ok(curveSrc.includes('\tif ( vCw.x > ${HART} ) {') && curveSrc.includes('const HART = 0.105;') && curveSrc.includes('\t\tirradiance = saturate( cwD ) * directLight.color;') && curveSrc.includes('if ( cwFuss < 1.0 ) {')
    && curveSrc.includes('\t\tif ( cwS > 0.0 ) {') && hart === 0 && fuss(1, 0) === 1 && fuss(1, 1) === 1 && rand(-0.15, 0, 1) === 0,
  'abgekürzt nur, wo die volle Rechnung (fast) dasselbe ergibt: Weichheit 0 (Dach, Rinde, Mauern und Marktplane bis 0,10) = Lambert, abgewandt kein Kantenlicht, ab einer Bandbreite Faktor 1');
  // … und er liest cwForm wie formWert und weichheit (Weichheit aus den Tausendern, Höhe aus dem Rest)
  ok(curveSrc.includes('float cwN = floor( ( cwForm + 500.0 ) / 1000.0 );') && curveSrc.includes('cwWeich = cwHart ? 0.0 : cwN * 0.01;')
    && curveSrc.includes('float cwHoch = cwForm - 1000.0 * cwN;') && curveSrc.includes('vCw = vec4( cwN * 0.01, cwHoch, 1.0 - max( objectNormal.y, 0.0 ), 0.0 );'),
  'Shader liest cwForm wie formWert (Weichheit, Höhe über dem Fuß, senkrechte Flächen)');
  const probe = (m) => {
    const sh = { uniforms: THREE.UniformsUtils.clone(THREE.ShaderLib.lambert.uniforms), vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
    m.onBeforeCompile(sh, null);
    return sh;
  };
  const hartMat = W.lambert({ vertexColors: true });
  const weichMat = weich(W.lambert({ vertexColors: true }));
  const a = probe(hartMat);
  const b = probe(weichMat);
  ok(b.vertexShader.includes('attribute float cwForm;') && b.fragmentShader.includes('#define RE_Direct RE_Direct_Weich') && b.uniforms.uWeich === weichUniforms.uWeich
    && b.vertexShader.replace(/#define CW_WEICH[^]*?float cwWeich;\n/, '').replace(/float cwN = [^]*transformed\.y -= [^\n]*\n/, '') === a.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n')
    && (b.vertexShader.match(/varying /g) || []).length === (a.vertexShader.match(/varying /g) || []).length + 1,
  'weich(): dasselbe Programm wie hart, dazu nur cwForm, Übergang, Kantenlicht und Kontakt-AO');
  ok(weichMat.customProgramCacheKey() === hartMat.customProgramCacheKey() + '|weich', 'eigener Schlüssel, nur ein Programm mehr Text, keine neue Variante je Weichheit');
  // Die Struktur des Putzes braucht die Richtung der Fläche. An einer Hauskante genau längs zum Blick gibt es keine: Dort
  // kam 0/0 heraus, ein schwarzer Punkt, den die nasse Frontscheibe für ein Bild zu einem großen Fleck verwischte
  {
    const F = b.fragmentShader;
    const von = F.indexOf('vec3 cwFlaeche = ');
    const struktur = von > 0 && rechner(`float k() { ${F.slice(von, F.indexOf('vec3 cwNatur = ', von))} return maserung; }`, 'k');
    // (eine Wand liest das Korn, den zweiten Kanal; der Rest der Karte ist hier ganz hell)
    const auf = (x, y, hell) => struktur({ vCw: [0, 3, 1], diffuseColor: [0.6, 0.6, 0.6], vCwOrt: [3.2, 1.1, 7.4], uCloudTex: () => [1, hell, 1, 1], dFdx: () => x, dFdy: () => y });
    ok(struktur && [[[0.01, 0, 0], [0, 0.01, 0]], [[0, 0, -2], [0, 3, 0]], [[1e-4, 2e-4, 0], [0, 1e-4, 1e-4]]].every(([x, y]) => Math.abs(auf(x, y, 0.8) - 0.3) < 1e-6 && Math.abs(auf(x, y, 0.2) + 0.3) < 1e-6), 'die Struktur der Flächen kommt nicht aus ihrem Bild');
    ok(struktur && [[[0, 0, 0], [0, 0, 0]], [[0.01, 0.02, 0], [0.01, 0.02, 0]], [[0, 0.3, 0], [0, 0, 0]]].every(([x, y]) => auf(x, y, 0.8) === 0), 'eine Hauskante genau längs zum Blick wird zu einem schwarzen Punkt (0/0)');
  }
  // Blätter hat nur Laub („Grafik weiter verbessern“, Teil 12): Die Struktur der Baumkronen lag seit Teil 2 auf allem
  // Weichen, das grün ist, auch auf Standbildern aus Bronze und auf Leuten in Grün. Gerechnet mit dem Text des Shaders
  {
    const zeile = /float blatt = [^;]*;/.exec(b.fragmentShader)?.[0];
    const blatt = zeile && rechner(`float k() { ${zeile} return blatt; }`, 'k');
    const [laub, patina, rinde] = [[0.08, 0.29, 0.05], [0.16, 0.27, 0.21], [0.2, 0.12, 0.06]];
    // (cwS: Menschen und Tiere haben keinen Ort und damit kein Korn, sonst liefe es über ihre Kleidung)
    const an = (w, c, cwS = 1) => blatt({ vCw: [Math.fround(formWert(3, w) - 3) / 1e5, 3, 1], diffuseColor: c, cwS });
    ok(blatt && [true, NADEL, 0.94, 0.86, 0.5].every((w) => Math.abs(an(w, laub) - Number(w)) < 1e-6) && an(true, rinde) === 0 && an(RINDE, rinde) === 0, 'Laub hat keine Blätter, oder seine Rinde hat welche');
    ok(blatt && [laub, patina].every((c) => an(STANDBILD, c) === 0 && an(FIGUR, c, 0) === 0 && an(false, c) === 0), 'Standbilder aus Bronze und Leute in Grün sehen aus wie Büsche');
    ok(STANDBILD > 0.95 && formWert(null, STANDBILD) !== formWert(null, true) && weichheit(formWert(1, STANDBILD)) === STANDBILD, 'Ein Standbild ist nicht mehr weich, oder nicht von Laub zu unterscheiden');
  }
  // Laub und Rasen folgen dem Kalender (29.12.2026, uLaub und uWiese aus xxl/bodenfarbe.js), gerechnet mit dem Text des Shaders:
  // Im Frühling ist Laub heller, im Winter ist Rasen matter. Gelb wird davon nichts, das es nicht schon war, und Nadeln,
  // Rinde, Mauern und Leute in Grün bleiben, wie sie sind
  {
    const F = b.fragmentShader;
    const von = F.indexOf('vec3 cwNatur = ');
    const natur = von > 0 && rechner(`vec3 k() { ${F.slice(von, F.indexOf('diffuseColor.rgb = cwNatur;', von))} return cwNatur; }`, 'k');
    const [laub, birke, rasen, rinde] = [[0.08, 0.29, 0.05], [0.42, 0.6, 0.12], [0.1, 0.25, 0.06], [0.2, 0.12, 0.06]];
    const [uLaub, uWiese] = [[1.9, 1.45, 1.1], [2.2, 0.8, 1.1, 0.95]];
    const an = (w, c, { liegt = 1, blatt = 0, ...werte } = {}) => natur({ vCw: [w, 0, 1], diffuseColor: c, blatt, cwRinde: Math.abs(w - RINDE) < 0.005, cwFlaeche: [0.1, liegt, 0], uLaub, uWiese, ...werte });
    const gleich = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 1e-9);
    const rotJeGruen = ([r, g]) => r / g;
    ok(natur && an(1, laub, { blatt: 1 })[1] > 1.3 * laub[1] && rotJeGruen(an(1, laub, { blatt: 1 })) < 0.83 && gleich(an(1, birke, { blatt: 1 }), birke), 'Junges Laub ist nicht heller als im Sommer, oder es wird gelb');
    ok(natur && [RINDE, WIESE, HANG].every((w) => !gleich(an(w, rasen), rasen) && rotJeGruen(an(w, rasen)) <= 0.95 + 1e-9), 'Rasen, Halme oder Bergwiesen bleiben im Winter sommergrün, oder sie werden rot');
    ok(natur && gleich(an(NADEL, laub, { blatt: NADEL }), laub) && gleich(an(RINDE, rinde), rinde) && gleich(an(RINDE, rasen, { liegt: 0 }), rasen) && gleich(an(FIGUR, laub), laub) && gleich(an(0, laub), laub), 'Nadeln, Rinde, Wände oder Leute in Grün ändern sich mit der Wiese');
    ok(natur && gleich(an(RINDE, rasen, { uWiese: [1, 1, 1, 0] }), rasen) && gleich(an(1, laub, { blatt: 1, uLaub: [1, 1, 1] }), laub), 'Im Sommer sehen Laub oder Rasen anders aus als bisher');
  }
  // Strahler („Grafik weiter verbessern“, Teil 14): Burgen, Dome und Rathäuser waren nachts nur dunkle Umrisse. Eine Fläche
  // mit dem Kennzeichen behält ihre Weichheit, ihre Höhe und ihr Kontakt-AO und bekommt nachts warmes Licht von unten:
  // die Wand am Fuß am meisten, oben weniger, Dächer fast nichts, der Fels unter der Burg einen Schimmer. Gerechnet mit dem
  // Text des Shaders
  {
    const V = b.vertexShader;
    const lies = rechner(`vec3 k() { float cwWeich = 0.0; ${V.slice(V.indexOf('float cwN = '), V.indexOf('#ifdef CW_SUN', V.indexOf('float cwN = ')))} return vec3( cwN, cwHoch, cwWeich ); }`, 'k');
    let daneben = 0;
    // (eine runde Mauer, rundmauer, ist im Licht eine Wand wie jede andere)
    const mauern = [BACKSTEIN, BRUCHSTEIN, QUADER, BRUCHSTEIN + GROSS, QUADER + GROSS];
    const rund = new Map(mauern.flatMap((m) => [0.1, 6.6, 40].map((r) => [rundmauer(r, m), m])));
    for (const art of [0, 0.01, RINDE, REETDACH, KUPPEL, STOFFDACH, 0.11, ...mauern, BRUCHSTEIN + ECKE, ...rund.keys(), 0.5, NADEL, STANDBILD, true, FIGUR]) for (const an of [false, true]) for (const h of [null, -150, -3, 0, 0.7, 12, 390]) {
      const v = Math.fround(formWert(h, art, an));
      const [n, hoch, grad] = lies({ cwForm: v });
      const soll = art === FIGUR ? 101 : Math.round(Number(rund.get(art) ?? art) * 100);
      const organisch = soll > 100 * STOFFDACH;
      if (Math.abs(grad - (organisch ? soll / 100 : 0)) > 1e-6) daneben++;
      if (n !== soll || Math.abs(hoch - (h ?? 2) - (an ? 1000 : 0)) > 0.02 || istAngestrahlt(v) !== an || weichheit(v) !== soll / 100 || istWeich(v) !== organisch) daneben++;
    }
    ok(!daneben, `Strahler: ${daneben} Kennzeichen kommen im Shader anders an, als formWert sie schreibt`);
    const F = b.fragmentShader;
    const ao = rechner(`vec3 k( vec3 c ) { ${F.slice(F.indexOf('float cwFuss = '), F.indexOf('#include', F.indexOf('float cwFuss = '))).replaceAll('diffuseColor.rgb', 'c')} return c; }`, 'k');
    const dunkel = (y) => ao({ vCw: [0, y, 1], uWeich: [WEICH.wrap, WEICH.rim, WEICH.fuss, 0] }, [1, 1, 1])[0];
    ok([0, 0.2, 0.6, 1, 30].every((h) => Math.abs(dunkel(h) - fuss(h, 0)) < 1e-9 && Math.abs(dunkel(1000 + h) - fuss(h, 0)) < 1e-9), 'Strahler: Eine angestrahlte Mauer hat am Fuß ein anderes Kontakt-AO');
    ok(dunkel(1000 - 20) === 1 && dunkel(-20) === fuss(0, 0), 'Strahler: Der Berg unter einer angestrahlten Burg ist auch am Tag dunkler');
    const von = F.indexOf('if ( uLampe > 0.0 ) {');
    const strahl = von > 0 && rechner(`vec3 k( vec3 outgoingLight ) { ${F.slice(von, F.indexOf('#endif', von))} return outgoingLight; }`, 'k');
    // Eine Fläche h Bandbreiten über den Strahlern und s Meter längs der Wand, die im Modell nach n schaut; dreh: so weit ist
    // der Bau in der Welt gedreht
    const korn = Number(/position \* ([\d.]+)/.exec(V)[1]);
    const um = ([x, y, z], w) => [x * Math.cos(w) - z * Math.sin(w), y, x * Math.sin(w) + z * Math.cos(w)];
    const kreuz = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    const punkt = (h, n, { uLampe = 1, an = true, form = 0, c = 1, ort = [0, 0, 0], dreh = 0, flach = n } = {}) => {
      const t = Math.abs(flach[1]) > 0.9 ? [1, 0, 0] : kreuz([0, 1, 0], flach);
      const quer = kreuz(flach, t);
      const [dFdx, dFdy] = [t, quer].map((v) => () => um(v, dreh).map((x) => -x)); // (vViewPosition zeigt zum Betrachter)
      const cwFlaeche = kreuz(t, quer).map((x) => x * korn * korn);
      return strahl({ uLampe, vCw: [form, an ? 1000 + h : h, 1], normal: um(n, dreh), viewMatrix: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], inverseTransformDirection: (x) => x, diffuseColor: [c, c, c], vCwOrt: ort.map((v) => v * korn), cwFlaeche, vViewPosition: [0, 0, 0], dFdx, dFdy }, [0, 0, 0]);
    };
    const [vorn, seite, dach] = [[1, 0, 0], [0, 0, 1], [0, 1, 0]];
    // Die Wand im Mittel von Strahler zu Strahler
    const reihe = (h, n, o = {}) => Array.from({ length: 16 }, (_, i) => punkt(h, n, { ...o, ort: [n[2] * i * STRAHLER.abstand / 16, 0, n[0] * i * STRAHLER.abstand / 16] }));
    const licht = (h, n, o) => { const L = reihe(h, n, o); return [0, 1, 2].map((k) => L.reduce((a, v) => a + v[k] / L.length, 0)); };
    ok(strahl && licht(0, vorn, { uLampe: 0 }).every((v) => v === 0) && licht(20, vorn, { an: false }).every((v) => v === 0), 'Strahler leuchten am Tag oder auf Flächen ohne Kennzeichen');
    ok(strahl && licht(4, vorn)[0] > 0.3 && licht(4, vorn)[0] < 0.7 && licht(4, vorn)[0] > 1.8 * licht(4, vorn)[2], `Strahler: unten ${licht(4, vorn).map((v) => v.toFixed(2)).join(' ')}, gewollt ist helles, warmes Licht`);
    ok(strahl && [20, 60, 150, 390].every((h, i, L) => !i || licht(h, vorn)[0] < licht(L[i - 1], vorn)[0]) && licht(390, vorn)[0] > 0.1, 'Strahler: nach oben wird es nicht dunkler, oder die Turmspitze steht im Dunkeln');
    ok(strahl && licht(4, dach)[0] === 0 && licht(4, seite)[0] < 0.8 * licht(4, vorn)[0] && licht(4, seite)[0] > 0.3 * licht(4, vorn)[0], 'Strahler: Dach, Seite und Front sind gleich hell');
    ok(strahl && Math.abs(licht(4, vorn, { uLampe: 0.5 })[0] - licht(4, vorn)[0] / 2) < 1e-9, 'Strahler springen in der Dämmerung an, statt mit den Laternen heller zu werden');
    const stein = (c, form = 0) => licht(4, vorn, { form, c })[0];
    ok(strahl && stein(0.16) > 0.45 * stein(0.62) && stein(0.16) < 0.8 * stein(0.62) && stein(0.16, STANDBILD) === stein(0.16), 'Strahler: Der dunkle Stein des Kölner Doms verschwindet neben einer hellen Burg');
    ok(strahl && [1, 1.01].every((form) => stein(0.16, form) < 0.3 * stein(0.62, form)), 'Strahler: Das Laub am Burgberg leuchtet wie Stein');
    ok(strahl && licht(-15, vorn)[0] < 0.6 * licht(-0.1, vorn)[0] && licht(-15, vorn)[0] > 0.2 * licht(-0.1, vorn)[0] && licht(-110, vorn)[0] < 0.01, 'Strahler: Der Schein auf dem Fels unter der Burg läuft nicht aus');
    // Lichtkegel: Unten steht alle paar Meter ein heller Fleck, weiter oben laufen sie ineinander, nirgends brennt es aus
    const spanne = (h, n = vorn, o = {}) => { const L = reihe(h, n, o).map((v) => v[0]); return [Math.min(...L), Math.max(...L)]; };
    ok(strahl && [vorn, seite].every((n) => spanne(1, n)[1] > 3 * spanne(1, n)[0] && spanne(8, n)[1] > 1.5 * spanne(8, n)[0] && spanne(60, n)[1] < 1.1 * spanne(60, n)[0]), `Strahler: keine Lichtkegel am Fuß der Wand, oder sie laufen oben nicht zusammen (${[1, 8, 60].map((h) => spanne(h).map((v) => v.toFixed(2)).join(' bis ')).join(', ')})`);
    ok(strahl && [0, 1, 3, 8, 15, 30].every((h) => spanne(h)[1] < 1), 'Strahler: Eine helle Wand brennt im Lichtkegel aus');
    // … und sie stehen am Bau: Fährt man vorbei oder um die Kurve, dreht er sich in der Welt, das Muster bleibt
    const muster = (dreh, n) => { const L = reihe(3, n, { dreh }).map((v) => v[0]); return L.map((v) => v / Math.max(...L)); };
    ok(strahl && [vorn, seite, [-1, 0, 0]].every((n) => [0.4, 1.2, 2.5, -2].every((w) => muster(w, n).every((v, i) => Math.abs(v - muster(0, n)[i]) < 1e-6))), 'Strahler: Die Lichtkegel wandern über die Wand, wenn sich der Bau in der Welt dreht');
    // … und auf einem runden Turm aus zwölf Seiten hat das Licht keine Kante
    let [sprung, hellste] = [0, 0];
    for (const dreh of [0, 0.9]) for (let i = 0, vor = null; i <= 720; i++) {
      const w = (i * Math.PI) / 360;
      const ecke = Math.floor((w + 1e-9) / (Math.PI / 6)) * (Math.PI / 6) + Math.PI / 12;
      const v = punkt(6, [Math.cos(w), 0, Math.sin(w)], { dreh, flach: [Math.cos(ecke), 0, Math.sin(ecke)], ort: [17 + 5 * Math.cos(w), 0, -9 + 5 * Math.sin(w)] })[0];
      if (vor !== null) sprung = Math.max(sprung, Math.abs(v - vor));
      hellste = Math.max(hellste, v);
      vor = v;
    }
    ok(strahl && hellste > 0.3 && sprung < 0.06 * hellste, `Strahler: Auf einem runden Turm springt das Licht um ${(100 * sprung / hellste).toFixed(0)} %`);
  }
  const cSrc = readFileSync(new URL('../src/curve.js', import.meta.url), 'utf8');
  ok(!cSrc.includes('weichAn') && !cSrc.includes('weichAlt') && !cSrc.includes('setWeich'), 'Prüfschalter von Paket B3 (schattierung, weichAlt) sind wieder weg (Entscheidung E3)');
  // weich sind nur die Pflanzen im Wind und das matte Material des Stadtbaukastens; alles andere bleibt hart
  ok(windMaterials().mat.customProgramCacheKey().endsWith('|weich'), 'Pflanzen im Wind: weich');
  const kitSrc = readFileSync(new URL('../src/world/kit/citycore.js', import.meta.url), 'utf8');
  ok(/matte: weich\(soften\(/.test(kitSrc) && (kitSrc.match(/\bweich\(/g) || []).length === 1, 'Stadtbaukasten: nur das matte Material weich (Glänzendes, Wasser, Leuchtendes, Texttafeln hart)');
  // Schatten: Wer mit der Vorderseite Schatten wirft (Stadtbaukasten), fragt die Schattenkarte für organische Formen
  // nach außen versetzt ab, sonst schnitte der eigene Schatten den weichen Übergang bei Lichteinfall 0 hart ab (sky.js)
  const aussenMat = weich(W.lambert({ vertexColors: true }), { aussen: true });
  ok(probe(aussenMat).vertexShader.includes('#define CW_WEICH_AUSSEN') && !b.vertexShader.includes('CW_WEICH_AUSSEN')
    && aussenMat.customProgramCacheKey() === hartMat.customProgramCacheKey() + '|weich-aussen'
    && /#ifdef CW_WEICH_AUSSEN\s*shSide = mix\( shSide, 1\.0, cwWeich \);\s*#endif/.test(sky)
    && /matte: weich\(soften\(Object\.assign\([^\n]*shadowSide: THREE\.FrontSide \}\)\), \{ aussen: true \}\)/.test(kitSrc),
  'Schatten mit der Vorderseite (Stadtbaukasten): organische Formen fragen die Schattenkarte nach außen versetzt ab, mit eigenem Schlüssel');
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

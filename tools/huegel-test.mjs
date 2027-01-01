// Prüfstand Hügelketten am Horizont (world/sky.js, Gemini-Prüfung O1, 02.12.2026): node tools/huegel-test.mjs
// Neuer Horizont der Gegend (alle 2,5 km): Die Ketten blenden auf der Grafikkarte von der alten in die neue Form. Hier
// ohne Grafik nachgerechnet, was zu sehen ist (aY0 → position.y beim Stand uMix), für echte Horizonte (Alpen,
// Rhön, Hamburg):
// 1. Die CPU rechnet die Ketten je Stück des Wegs genau einmal (in Raten, eine Kette je Bild), nicht in jedem Bild, und am
//    Ziel gar nicht mehr. Auf der Überfahrt (rasch) ist es ein einziges Stück, auf der Straße geht es voraus langsam
//    (KETTEN_TEMPO; was man davon beim Fahren sieht, misst bergfahrt-test).
// 2. Die Bewegung ist weich: kein Sprung beim Start, beim Wechsel mitten im Überblenden oder am Ende; jedes Bild
//    bewegt sich (kein Stehen und Springen wie früher jedes zweite Bild), kein Schritt größer als 25 m auf ~2 km.
// 3. Nichts klappt um: In jeder Spalte liegen die Reihen der Kette übereinander (Fuß unter Kamm unter Baumkrone).
// 4. Fertig sieht es Bit für Bit so aus wie sofort gesetzt (snap), und uMix steht wieder auf 1 (Shader ohne mix).
// 5. Ferndetails und Windräder wandern mit der nahen Kette (kein Schweben, kein Einsinken). Auf Fels steht kein Windrad,
//    Dörfer liegen vor hohen Bergen unten am Hang.
// 6. Abends dämmern die Hügel mit dem Land davor: gedämpft und warm („Grafik weiter verbessern“, 22.12.2026: Sie hatten
//    nur den Tag und die Nacht, um 19 Uhr leuchteten sie grün vor einem Land mit halb so viel Licht).
// 7. Die Hänge (world/hang.js, 22.12.2026; vorher ein Farbverlauf): Der Shader der Ketten wird in Node gerechnet
//    (lib/glsl.mjs) und angesehen. Muster ohne Naht, aus der Ferne ruhig, Wald nach den Daten, Fels nur im Hochgebirge
//    und nur oben, Gipfel statt gekappter Mauern, der Dunst liegt unten, nachts leuchten Fenster, Wolken stehen dahinter.
//    Dazu, was sie schnell hält: weite Dreiecke unter dem Kronensaum (ohne Spalt), kein Muster im vollen Dunst.
// 8. Nur, was es in der Gegend gibt (Durchsicht vom 30.12.2026): In Florida, Holland und Berlin stand eine 160 m hohe
//    Bergkette, über Teneriffa lag im Juli Schnee, am Nationalpark Berchtesgaden drehten sich Windräder, hinter Bay Lake
//    stand ein Dorf mit Kirchturm, und die Wälder an kahlen Hängen waren glatte dunkle Ovale.
import * as THREE from 'three';
import { bildpunkt, bildVon } from './lib/glsl.mjs';
const { loadLandscape } = await import('../src/map/landscape.js');
const { skyline, ringAt } = await import('../src/map/skyline.js');
const { Sky, KETTEN_TEMPO } = await import('../src/world/sky.js');
const { kalender } = await import('../src/world/jahreszeit.js');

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
const huegel = sky.buildHills();
let fills = 0;
const fill = sky.fillRidges;
sky.fillRidges = function (...a) {
  fills++;
  return fill.apply(this, a);
};

/** Was die Grafikkarte zeigt (HILL_VERT): y je Punkt, für Ketten oder Ferndetails; und was auf den Ketten wächst. */
const shown = (geo) => {
  const P = geo.attributes.position.array;
  const Y0 = geo.attributes.aY0.array;
  const s = sky.hillBlendMat.uniforms.uMix.value;
  const y = new Float64Array(P.length / 3);
  for (let i = 0; i < y.length; i++) y[i] = s < 1 ? Y0[i] + (P[i * 3 + 1] - Y0[i]) * s : P[i * 3 + 1];
  return y;
};
const shownLand = () => {
  const { aLand, aLand0 } = sky.ridgeGeo.attributes;
  const s = sky.hillBlendMat.uniforms.uMix.value;
  return aLand.array.map((x, i) => (s < 1 ? aLand0.array[i] + (x - aLand0.array[i]) * s : x));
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
// Ferndetails: Sie stehen beim Stand s dort, wo ihr Fuß an der alten und der neuen Kette liegt (detailFuss, Größe
// detailMass), dazwischen überblendet wie die Kette selbst
const detailOff = () => {
  const yd = shown(sky.detGeo);
  const s = sky.hillBlendMat.uniforms.uMix.value;
  const zwischen = (alt, neu) => alt + (neu - alt) * s;
  const alt = sky.hillBlend.alt;
  let m = 0;
  for (let i = 0; i < yd.length; i += 7) {
    const k = sky.detStelle[i];
    const d = sky.detStellen[k];
    const da = alt.stellen[k];
    // (ganz klein ist nichts zu sehen: Da liegen sie irgendwo zwischen Kamm und Horizont)
    if (!da.mass && (!d.mass || s === 0 || sky.horizon.rasch)) continue;
    const fuss = d.mass || !sky.horizon.rasch ? sky.detailFuss(d.a, d.dorf) : -60;
    m = Math.max(m, Math.abs(yd[i] - zwischen(da.fuss + sky.detBase[i] * da.mass, fuss + sky.detBase[i] * d.mass)));
  }
  sky.rotorSpots.forEach((r, i) => {
    const mass = r.k1;
    m = Math.max(m, Math.abs(r.pos.y - zwischen(alt.rotoren[i].y, sky.detailFuss(r.a, false) + (r.hub - 2) * mass)), 50 * Math.abs(r.k - zwischen(alt.rotoren[i].k, mass)));
  });
  return m;
};
// Fuß an der Kette von jetzt (aus den Höhen gerechnet, nicht aus dem, was placeDetails ablegt) und die Größe von jetzt
const festhalten = () => ({
  stellen: sky.detStellen.map((d) => ({ fuss: sky.detailFuss(d.a, d.dorf), mass: d.mass })),
  rotoren: sky.rotorSpots.map((r) => ({ y: sky.detailFuss(r.a, false) + (r.hub - 2) * r.k, k: r.k })),
});

const ORTE = {
  alpen: [ring(47.49, 11.1), ring(47.4, 11.1)],
  rhoen: [ring(50.5, 9.95), ring(50.43, 9.95)],
  hamburg: [ring(53.55, 10.0), ring(53.48, 10.0)],
  'hamburg→alpen': [ring(53.55, 10.0), ring(47.49, 11.1)],
  'rhön→zernez': [ring(50.5, 9.95), ring(46.7, 10.09)], // (bis in den Fels: Dort schrumpfen Windräder und Turm weg)
};
const dt = 1 / 30;
for (const [ort, [A, B]] of Object.entries(ORTE)) for (const rasch of [true, false]) {
  const name = ort + (rasch ? ', Überfahrt' : '');
  const unterwegs = () => sky.hillBlend.moving || sky.hillBlend.job >= 0;
  sky.setSkyline(A, true);
  sky.hillBlend.alt = festhalten();
  let prev = shown(sky.ridgeGeo);
  const start = prev;
  fills = 0;
  sky.setSkyline(B, false, null, rasch);
  ok(maxDiff(shown(sky.ridgeGeo), prev) === 0, `${name}: Sprung beim neuen Horizont`);
  let maxStep = 0;
  let still = 0;
  let flip = 0;
  let det = 0;
  let f = 0;
  let stuecke = 0;
  let nurDetails = false; // die Ketten sind da, nur Windräder, Turm und Dörfer noch nicht
  let voraus = 0;
  for (; f < 2000 && unterwegs(); f++) {
    const n0 = fills;
    const { job, moving } = sky.hillBlend;
    // (am Ende der ersten Raten steht das nächste Stück fest: Die alte Form ist die von eben)
    if (job === sky.hillLayers.length - 1) {
      sky.hillBlend.alt = festhalten();
      stuecke++;
      nurDetails = false;
    }
    // (die ersten beiden Stücke Bild für Bild, der lange Rest in halben Sekunden)
    const schritt = f < 420 ? dt : 0.5;
    sky.stepHorizon(schritt);
    if (job < 0 && sky.hillBlend.job === 2 * sky.hillLayers.length) {
      sky.hillBlend.alt = festhalten();
      nurDetails = true;
    }
    ok(fills - n0 <= 1, `${name}: Bild ${f} rechnet ${fills - n0}-mal Ketten`);
    const y = shown(sky.ridgeGeo);
    const step = maxDiff(y, prev);
    maxStep = Math.max(maxStep, (step * dt) / schritt);
    if (moving && !nurDetails && step === 0) still++;
    // (Norden ist vorn)
    for (const L of sky.hillLayers) voraus = Math.max(voraus, (Math.abs(y[L.v0 + L.rows - 1] - prev[L.v0 + L.rows - 1]) / schritt / L.R) * (180 / Math.PI));
    flip += flipped(y);
    det = Math.max(det, detailOff());
    prev = y;
  }
  ok(!unterwegs() && !sky.ziel, `${name}: nach ${f} Bildern nicht am Ziel`);
  ok(fills === stuecke * sky.hillLayers.length, `${name}: ${fills}-mal Ketten gerechnet statt ${sky.hillLayers.length} Raten in ${stuecke} Stücken`);
  if (rasch) ok(stuecke === 1 && f > 100 && f < 200, `${name}: Überblenden dauert ${f} Bilder in ${stuecke} Stücken (gewollt gut 4 s in einem)`);
  // (Bäume auf dem Kamm wachsen mit dem Wald, darum etwas Luft)
  else ok(voraus < 1.5 * KETTEN_TEMPO.waechst, `${name}: Voraus ändert sich der Kamm um ${voraus.toFixed(2)}° je Sekunde`);
  for (let i = 0; i < 20; i++) sky.stepHorizon(dt);
  ok(fills === stuecke * sky.hillLayers.length, `${name}: am Ziel rechnet die CPU weiter`);
  ok(maxStep < 25, `${name}: Schritt von ${maxStep.toFixed(1)} m in einem Bild`);
  ok(still === 0, `${name}: ${still} Bilder ohne Bewegung mitten im Überblenden`);
  ok(flip === 0, `${name}: ${flip} umgeklappte Punkte`);
  ok(det < 0.01, `${name}: Ferndetails/Windräder ${det.toFixed(3)} m neben der Kette`);
  ok(sky.hillBlendMat.uniforms.uMix.value === 1, `${name}: uMix am Ende ${sky.hillBlendMat.uniforms.uMix.value}`);
  ok(maxDiff(prev, start) > 1, `${name}: Kette hat sich nicht bewegt`);
  // fertig = sofort gesetzt, Bit für Bit
  const got = ['position', 'color', 'aHaze', 'aLand'].map((k) => Float32Array.from(sky.ridgeGeo.attributes[k].array));
  const gotDet = Float32Array.from(sky.detGeo.attributes.position.array);
  sky.setSkyline(B, true);
  ['position', 'color', 'aHaze', 'aLand'].forEach((k, i) => ok(maxDiff(got[i], sky.ridgeGeo.attributes[k].array) === 0, `${name}: ${k} weicht vom sofort gesetzten Horizont ab`));
  ok(maxDiff(gotDet, sky.detGeo.attributes.position.array) === 0, `${name}: Ferndetails weichen vom sofort gesetzten Horizont ab`);
}

// Wechsel mitten im Überblenden (der nächste Horizont kommt, solange der letzte noch einläuft) und während der Raten
for (const [A, B, C] of [[...ORTE.alpen, ORTE.rhoen[0]], [...ORTE['rhön→zernez'], ORTE.hamburg[0]]]) {
  sky.setSkyline(A, true);
  sky.setSkyline(B, false);
  for (let f = 0; f < 30; f++) sky.stepHorizon(dt);
  const y0 = shown(sky.ridgeGeo);
  const w0 = shownLand();
  const d0 = shown(sky.detGeo);
  const r0 = sky.rotorSpots.map((r) => [r.pos.y, r.k]);
  sky.setSkyline(C, false);
  // (alte Form in 32-Bit-Zahlen festgehalten wie auf der Grafikkarte: Rundung unter einem Millimeter)
  ok(maxDiff(shown(sky.ridgeGeo), y0) < 1e-3 && maxDiff(shown(sky.detGeo), d0) < 1e-3, `Sprung beim Wechsel mitten im Überblenden: ${maxDiff(shown(sky.ridgeGeo), y0)} m`);
  ok(sky.rotorSpots.every((r, i) => Math.abs(r.pos.y - r0[i][0]) < 1e-3 && Math.abs(r.k - r0[i][1]) < 1e-5), 'Windräder springen beim Wechsel');
  ok(maxDiff(shownLand(), w0) < 1e-5, 'Wald, Fels und Schnee springen beim Wechsel');
  sky.stepHorizon(dt);
  const y1 = shown(sky.ridgeGeo);
  sky.setSkyline(A, false); // gleich noch ein Ziel
  ok(maxDiff(shown(sky.ridgeGeo), y1) < 1e-3, 'Sprung beim nächsten Wechsel');
  // … und noch eins, während das nächste Stück gerechnet wird
  for (let f = 0; f < 400 && sky.hillBlend.job !== 2; f++) sky.stepHorizon(dt);
  const y2 = shown(sky.ridgeGeo);
  sky.setSkyline(C, false);
  sky.stepHorizon(dt);
  ok(sky.hillBlend.job === 0 && maxDiff(shown(sky.ridgeGeo), y2) < 1e-3, 'Sprung beim Wechsel während der Raten');
  let prev = y2;
  let maxStep = 0;
  let flip = 0;
  for (let f = 0; f < 1500 && (sky.hillBlend.moving || sky.hillBlend.job >= 0); f++) {
    sky.stepHorizon(f < 420 ? dt : 0.5);
    const y = shown(sky.ridgeGeo);
    if (f < 420) maxStep = Math.max(maxStep, maxDiff(y, prev));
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

/* ---- 7. Die Hänge: der Shader der Ketten, in Node gerechnet ---- */
{
  const [, MITTEL, NAH] = sky.hillLayers;
  const uKarte = bildVon(sky.hillBlendMat.uniforms.uKarte.value);
  const rechne = bildpunkt(sky.hillBlendMat.fragmentShader, { uKarte, uReben: 0 });
  const hell = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const zwischen = (a, b, t) => (Array.isArray(a) ? a.map((x, i) => zwischen(x, b[i], t)) : a + (b - a) * t);
  /** Ein Punkt der Kette L beim Winkel a in der Höhe y, wie ihn der Shader bekommt (HILL_VERT). */
  const punkt = (L, a, y) => {
    const at = sky.ridgeGeo.attributes;
    // Spalten links und rechts davon: für die Flanke nur die gleichmäßigen (L.grob), für den Kronensaum darüber alle
    const nachbarn = (gilt) => {
      let k = 1;
      while (k < L.angles.length - 1 && (L.angles[k] < a || !gilt(k))) k++;
      let j = k - 1;
      while (!gilt(j)) j--;
      return [j, k];
    };
    const zwei = ([j, k], f) => zwischen(f(j), f(k), (a - L.angles[j]) / (L.angles[k] - L.angles[j]));
    const flanke = nachbarn((k) => L.grob[k]);
    const da = y <= zwei(flanke, (k) => at.position.getY(L.v0 + k * L.rows + 2)) ? flanke : nachbarn(() => true);
    const lies = (name, v) => Array.from(at[name].array.subarray(v * at[name].itemSize, (v + 1) * at[name].itemSize));
    const spalte = (s) => {
      const v0 = L.v0 + s * L.rows;
      let r = 2;
      while (r < L.rows - 1 && at.position.getY(v0 + r) < y) r++;
      const [y0, y1] = [at.position.getY(v0 + r - 1), at.position.getY(v0 + r)];
      const t = y1 > y0 ? Math.min(1, Math.max(0, (y - y0) / (y1 - y0))) : 0;
      return ['color', 'aHaze', 'aHang', 'aLand'].map((n) => zwischen(lies(n, v0 + r - 1), lies(n, v0 + r), t));
    };
    const [vColor, [vHaze], aHang, vLand] = zwei(da, spalte);
    const { x: sx, z: sz } = sky.sunDirMap;
    return { mass: aHang[3], vColor, vHaze, vLand, vUp: y, vBack: 0, vHang: [aHang[0], aHang[1], aHang[2], y * aHang[3]], vSonne: [Math.cos(a) * sx + Math.sin(a) * sz, Math.cos(a) * sz - Math.sin(a) * sx] };
  };
  const TAG = { uDecke: 0, uReben: 0, uWald: [0, 0], uTimeSky: [0, 0], uFog: [0, 0, 0], uOvercast: 0 };
  /** Farbe dort; meter = Meter je Bildpunkt (gut 1 in der Fahrt, im Rückspiegel ein Vielfaches). */
  const farbe = (L, a, y, { meter = 1.2, ...werte } = {}) => {
    const p = punkt(L, a, y);
    const c = rechne({ ...TAG, ...p, fwidth: () => [meter * p.mass, 0], ...werte });
    if (!c.every(Number.isFinite)) throw new Error(`keine Farbe bei ${L.key} ${a} ${y}: ${c}`);
    return c.slice(0, 3);
  };
  const HORIZONT = { kinzigtal: ring(48.3, 8.2), rhoen: ORTE.rhoen[0], hamburg: ORTE.hamburg[0], innsbruck: ring(47.27, 11.39), lienz: ring(46.83, 12.77), zernez: ring(46.7, 10.09) };
  const TAU = 2 * Math.PI;
  const rundum = (n) => Array.from({ length: n }, (_, i) => ((i + 0.3) / n) * TAU);
  const hoehe = (L, a) => sky.layerH(sky.hillLayers.indexOf(L), a);
  const anteil = (liste, f) => liste.filter(f).length / Math.max(1, liste.length);
  const steinig = (c) => c[2] > c[1]; // Stein und Schnee sind bläulich, Wald, Felder und Häuser nicht (nahe und mittlere Kette)

  // Muster statt Farbverlauf: 12 m weiter ist es oft deutlich heller oder dunkler. Ist das ein einziger Bildpunkt (im
  // Rückspiegel), ist der Wald eine ruhige Fläche: Einzelne Bäume flimmerten dort bei jeder Bewegung
  sky.setSkyline(HORIZONT.kinzigtal, true);
  for (const [L, soll] of [[NAH, 0.4], [MITTEL, 0.2]]) {
    const orte = rundum(240).map((a, i) => [a, 25 + (0.75 * hoehe(L, a) - 25) * ((i * 0.618) % 1)]).filter(([, y]) => y >= 25);
    const anders = (weiter, meter, um) => ([a, y]) => {
      const [p, q] = [hell(farbe(L, a, y, { meter })), hell(farbe(L, a + weiter / L.R, y, { meter }))];
      return Math.abs(p - q) > um * Math.max(p, q);
    };
    const bunt = anteil(orte, anders(12, 1.2, 0.1));
    ok(orte.length > 100 && bunt > soll, `Kette ${L.key}: nur an ${Math.round(100 * bunt)} % der Stellen ist 12 m weiter etwas anderes zu sehen, der Hang ist ein Farbverlauf`);
    const imWald = orte.filter(([a, y]) => [0, 12 / L.R].every((d) => {
      const { vHang: q, vLand } = punkt(L, a + d, y);
      return rechne.waldig([q[0], q[3]]) + rechne.bewuchs(vLand, vLand[3]) > 0.56;
    }));
    const unruhig = anteil(imWald, anders(12, 12, 0.05));
    ok(imWald.length > 15 && unruhig < 0.15, `Kette ${L.key}: im Spiegel flimmert der Wald, an ${Math.round(100 * unruhig)} % der Stellen springt die Helligkeit von Bildpunkt zu Bildpunkt`);
    const [nah, fern] = [1.2, 12].map((meter) => imWald.reduce((summe, [a, y]) => summe + hell(farbe(L, a, y, { meter })), 0));
    ok(Math.abs(fern / nah - 1) < 0.12, `Kette ${L.key}: im Spiegel ist der Wald ${Math.round((100 * fern) / nah)} % so hell wie voraus`);
  }

  // Schnee vor dem Horizont setzt sich an den Hängen fort. Auch bei einer halben Decke
  // und mit den größeren Bildpunkten im Spiegel bleibt die Abstufung erkennbar.
  for (const L of sky.hillLayers) {
    const winkel = rundum(120).filter((a) => hoehe(L, a) > 40);
    for (const meter of [1.2, 12]) {
      const mittel = [0, 0.5, 1].map((uDecke) => winkel.reduce((summe, a) =>
        summe + hell(farbe(L, a, 0.72 * hoehe(L, a), { uDecke, meter })), 0) / winkel.length);
      ok(winkel.length > 10 && mittel[0] < mittel[1] && mittel[1] < mittel[2], `Kette ${L.key} bei ${meter} m je Bildpunkt, ohne, mit halber und ganzer Decke ${mittel.join(', ')}`);
    }
  }

  // Laubwald auf den Hängen (29.12.2026): im Winter kahl und braun, im Frühling heller als im Sommer. Nadelwald bleibt grün
  for (const L of [NAH, MITTEL]) for (const meter of [1.2, 12]) {
    const orte = rundum(240).map((a, i) => [a, 25 + (0.75 * hoehe(L, a) - 25) * ((i * 0.618) % 1)]).filter(([, y]) => y >= 25);
    const [sommer, winter, fruehling] = [[0, 0], [1, 0], [0, 1]].map((uWald) => orte.reduce((S, [a, y]) => farbe(L, a, y, { uWald, meter }).map((v, i) => S[i] + v), [0, 0, 0]));
    const gruen = ([r, g]) => g / r;
    ok(gruen(winter) < 0.95 * gruen(sommer) && (meter > 6 || hell(fruehling) > 1.01 * hell(sommer)), `Kette ${L.key} bei ${meter} m je Bildpunkt: Grün je Rot im Sommer ${gruen(sommer).toFixed(2)}, im Winter ${gruen(winter).toFixed(2)}, Helligkeit im Frühling ${(hell(fruehling) / hell(sommer)).toFixed(3)} mal Sommer`);
  }

  // Weinberge (30.12.2026): Wo an den Hängen Wein wächst, steht unten weniger Wald, und Zeilen laufen den Hang hinauf
  {
    const L = NAH;
    const orte = rundum(400).map((a, i) => [a, 25 + (0.6 * hoehe(L, a) - 25) * ((i * 0.618) % 1)]).filter(([, y]) => y >= 25);
    const [wald, wein] = [0, 1].map((uReben) => orte.map(([a, y]) => farbe(L, a, y, { uReben })));
    const anders = anteil(orte.map((_, i) => i), (i) => wald[i].some((v, k) => Math.abs(v - wein[i][k]) > 0.015));
    ok(anders > 0.3 && hell(wein.reduce((S, c) => S.map((v, i) => v + c[i]))) > 1.03 * hell(wald.reduce((S, c) => S.map((v, i) => v + c[i]))), `Weinberge: nur ${(100 * anders).toFixed(0)} % des Hangs sehen anders aus als ohne`);
    const { WEINBAU } = await import('../src/world/hang.js');
    const { GEGENDEN } = await import('../src/world/xxl/gegend.js');
    const fremd = [...WEINBAU].filter((k) => !GEGENDEN[k]);
    ok(WEINBAU.size > 4 && !fremd.length, `Weinbau in unbekannten Gegenden: ${fremd.join(', ')}`);
  }

  // keine Naht bei Norden: erste und letzte Spalte gleich, und die Zählung der Gipfel beginnt und endet in einer Scharte
  sky.setSkyline(HORIZONT.rhoen, true);
  for (const L of sky.hillLayers) {
    let naht = 0;
    for (let y = 1; y < 0.98 * hoehe(L, 0); y += 2.3) naht = Math.max(naht, ...farbe(L, 0, y).map((c, i) => Math.abs(c - farbe(L, TAU, y)[i])));
    ok(naht < 0.004, `Kette ${L.key}: Naht bei Norden, die Farben unterscheiden sich um ${naht.toFixed(3)}`);
    const w = L.angles.map((a) => sky.gipfel(L, a));
    ok(w[0] === 0 && w.at(-1) === L.spitzen.length && w.every((x, i) => !i || (x > w[i - 1] && x - w[i - 1] < 0.51)), `Kette ${L.key}: das Gipfelmaß steigt nicht gleichmäßig von 0 auf ${L.spitzen.length}`);
    const stuetzen = new Set(L.angles.map((a) => Math.round(a * 1e6)));
    const daneben = L.spitzen.filter((s) => !stuetzen.has(Math.round(s.a * 1e6)) || !stuetzen.has(Math.round(s.m * 1e6))).length;
    ok(daneben === 0, `Kette ${L.key}: ${daneben} Gipfel oder Scharten liegen zwischen den Stützstellen und werden stumpf`);
  }

  // Senkrecht durch jede Kette geschnitten liegt Dreieck an Dreieck. Der dichte Kronensaum reicht dabei unter die Kante
  // der Flanke mit ihren weiten Stützstellen, sonst blitzte dazwischen der Himmel durch. Schmale Dreiecke bleiben dem
  // Saum vorbehalten: Vier Pixel breite über den ganzen Hang kosteten am Laptop so viel wie das halbe Muster
  for (const name of ['kinzigtal', 'hamburg', 'zernez']) {
    sky.setSkyline(HORIZONT[name], true);
    const { index, attributes: { position } } = sky.ridgeGeo;
    for (const L of sky.hillLayers) {
      const dreiecke = [];
      for (let i = 0; i < index.count; i += 3) {
        const v = [0, 1, 2].map((j) => index.getX(i + j) - L.v0);
        if (v.some((x) => x < 0 || x >= L.angles.length * L.rows)) continue;
        dreiecke.push(v.map((x) => [L.angles[Math.floor(x / L.rows)], position.getY(L.v0 + x)]).sort((p, q) => p[0] - q[0]));
      }
      const schmal = dreiecke.filter((d) => Math.min(...d.map((p) => p[1])) < 1 && (d[2][0] - d[0][0]) * L.R < 12).length;
      ok(schmal === 0, `${name}, Kette ${L.key}: ${schmal} schmale Dreiecke reichen bis zum Fuß`);
      let spalt = -Infinity;
      for (const a of rundum(900)) {
        const strecken = dreiecke.filter((d) => d[0][0] <= a && a <= d[2][0]).map(([p, q, r]) => {
          const bei = (u, w) => u[1] + ((w[1] - u[1]) * (a - u[0])) / (w[0] - u[0]);
          return [bei(p, r), a < q[0] ? bei(p, q) : bei(q, r)].sort((x, y) => x - y);
        }).sort((x, y) => x[0] - y[0]);
        let bis = -70;
        for (const [von, zu] of strecken) {
          if (zu - von > 1e-3) spalt = Math.max(spalt, von - bis);
          bis = Math.max(bis, zu);
        }
        if (bis < hoehe(L, a) - 0.5) spalt = Infinity;
      }
      ok(spalt < 0.01, `${name}, Kette ${L.key}: zwischen den Dreiecken klafft ein Spalt von ${spalt.toFixed(2)} m`);
    }
  }

  // Was ganz im Dunst steckt, kostet kein Muster: der Fuß unter dem Horizont und bei Regen alles
  {
    let gelesen = 0;
    const zaehlt = bildpunkt(sky.hillBlendMat.fragmentShader, { uKarte: (...a) => (gelesen++, uKarte(...a)) });
    const kosten = (y, uOvercast) => {
      gelesen = 0;
      for (const a of rundum(40)) zaehlt({ ...TAG, ...punkt(NAH, a, y), fwidth: () => [1.2, 0], uOvercast });
      return gelesen;
    };
    ok(kosten(40, 0) > 0 && kosten(-20, 0) === 0 && kosten(40, 1) === 0, 'im vollen Dunst wird das Muster umsonst gerechnet');
  }

  {
    // die Karte der Verläufe schließt sich rundum: Der Schritt von der letzten zur ersten Spalte passt zu denen daneben
    const { data, width, height } = sky.hillBlendMat.uniforms.uKarte.value.image;
    const knick = (i, k) => {
      let max = 0;
      for (let j = 0; j < height; j++) {
        const [p, q, r, s] = [-1, 0, 1, 2].map((d) => data[(j * width + ((i + d + width) % width)) * 4 + k]);
        max = Math.max(max, Math.abs(r - q - (q - p + s - r) / 2));
      }
      return max;
    };
    for (const k of [0, 1, 2, 3]) {
      const innen = Math.max(...Array.from({ length: width - 3 }, (_, i) => knick(i + 1, k)));
      ok(knick(width - 1, k) <= innen, `Karte der Verläufe, Kanal ${k}: Naht bei Norden, ein Knick von ${knick(width - 1, k)} Stufen statt höchstens ${innen}`);
    }
  }

  // Bäume: keiner wird abgeschnitten, weil der Shader zu wenige Reihen durchsucht
  {
    const text = sky.hillBlendMat.fragmentShader;
    const mehr = text.replace('float r = unten - float(k);', 'float r = unten + 1.0 - float(k);').replace(/k < \d+; k\+\+/, 'k < 7; k++');
    ok(mehr !== text && /k < 7/.test(mehr) && mehr.includes('unten + 1.0'), 'die Schleife über die Baumreihen ist nicht zu finden');
    const alle = bildpunkt(mehr, { uKarte, uReben: 0 });
    let ab = 0;
    for (let i = 0; i < 2500; i++) {
      const q = [(i * 1097.3) % rechne.UMFANG, (i * 7.31) % 260];
      const land = [(i % 7) / 6, 0, 0, 0.6];
      const [b, c] = [rechne, alle].map((f) => f.baeume(q, land, 0.4, 1.2));
      if ([0, 1, 3].some((k) => Math.abs(b[k] - c[k]) > 1e-9)) ab++;
    }
    ok(ab === 0, `an ${ab} von 2500 Stellen fehlt ein Stück Baum`);
  }

  // Wald nach den Daten der Gegend: mehr davon, wo die Karte Wald zeigt, und oben mehr als unten
  {
    const orte = Array.from({ length: 900 }, (_, i) => [(i * 1097.3) % rechne.UMFANG, (i * 7.31) % 260]);
    const wald = (daten, t) => anteil(orte, (q) => rechne.waldig(q) + rechne.bewuchs([daten, 0, 0, t], t) > 0.5);
    const reihe = [0.05, 0.35, 0.65, 0.95].map((w) => wald(w, 0.5));
    ok(reihe.every((x, i) => !i || x > reihe[i - 1] + 0.05) && reihe[0] < 0.3 && reihe[3] > 0.6, `bei 5, 35, 65 und 95 % Wald auf der Karte tragen die Hänge ${reihe.map((x) => Math.round(100 * x)).join(', ')} %`);
    ok(wald(0.5, 0.9) > wald(0.5, 0.1) + 0.05, 'oben am Hang steht nicht mehr Wald als unten');
  }

  // Fels und Schnee nur im Hochgebirge und nur oben; dort Gipfel und Scharten statt einer Mauer auf der größten Höhe
  for (const name of ['kinzigtal', 'rhoen', 'hamburg', 'innsbruck', 'zernez']) {
    sky.setSkyline(HORIZONT[name], true);
    for (const L of [NAH, MITTEL]) {
      // höchster und niedrigster Kamm nach der Karte, 10° zu beiden Seiten
      const umher = (a) => Array.from({ length: 11 }, (_, i) => ringAt(HORIZONT[name][L.kamm], a + (i - 5) * 0.035));
      const hoch = rundum(150).filter((a) => Math.min(...umher(a)) > 2350);
      const ohne = rundum(150).filter((a) => Math.max(...umher(a)) < 1650 && hoehe(L, a) > 40);
      const fels = (orte, t) => anteil(orte, (a) => steinig(farbe(L, a, t * hoehe(L, a))));
      if (hoch.length > 9) {
        ok(fels(hoch, 0.88) > 0.85 && fels(hoch, 0.2) === 0, `${name}, Kette ${L.key}: im Hochgebirge ist oben zu ${Math.round(100 * fels(hoch, 0.88))} % und unten zu ${Math.round(100 * fels(hoch, 0.2))} % Fels`);
      }
      ok(fels(ohne, 0.9) === 0 && fels(ohne, 0.5) === 0, `${name}, Kette ${L.key}: Fels, wo die Karte kein Hochgebirge zeigt`);
    }
    for (const L of sky.hillLayers) {
      const H = L.angles.map((a) => hoehe(L, a));
      const gekappt = anteil(H, (h) => h > 0.985 * L.max);
      ok(gekappt < 0.03, `${name}, Kette ${L.key}: ${Math.round(100 * gekappt)} % des Kamms liegen waagerecht auf der größten Höhe`);
    }
  }
  ok(HORIZONT.zernez.topN.some((h) => h > 2600), 'Zernez hat kein Hochgebirge in der Nähe, die Prüfung vom Fels ist leer');

  // auf Fels steht kein Windrad und kein Turm, vor hohen Hängen liegen die Dörfer unten
  const aufFels = sky.rotorSpots.filter((r) => ringAt(HORIZONT.zernez.topN, r.a) > 2350);
  ok(aufFels.length > 2 && aufFels.every((r) => r.k === 0), 'Zernez: ein Windrad dreht sich auf dem Fels');
  const doerfer = sky.detStellen.filter((d) => d.dorf && sky.nearHeight(d.a) > 180);
  ok(doerfer.length > 20 && doerfer.every((d) => d.fuss < 0.6 * sky.nearHeight(d.a)), 'Zernez: ein Dorf liegt oben auf dem Berg');
  sky.setSkyline(HORIZONT.hamburg, true);
  ok(sky.detStellen.every((d) => d.mass === 1 && Math.abs(d.fuss - sky.nearHeight(d.a)) < 1e-6) && sky.rotorSpots.every((r) => r.k === 1), 'Hamburg: Dörfer und Windräder stehen nicht mehr auf dem Kamm');

  // der Dunst liegt unten: am Fuß dicht, damit die Hügel ohne Kante aus dem Boden wachsen, 60 m höher fast klar
  sky.setSkyline(HORIZONT.kinzigtal, true);
  const berg = rundum(400).filter((a) => hoehe(NAH, a) > 130 && hoehe(MITTEL, a) > 130);
  const dunst = (L, a, y) => farbe(L, a, y, { uFog: [1, 1, 1] })[1] - farbe(L, a, y)[1];
  for (const L of [NAH, MITTEL]) {
    const [unten, oben] = [1, 60].map((y) => berg.map((a) => dunst(L, a, y)));
    ok(berg.length > 10 && Math.min(...unten) > 0.95 && Math.max(...oben) < 0.25, `Kette ${L.key}: Dunst am Fuß ab ${Math.min(...unten).toFixed(2)}, 60 m höher bis ${Math.max(...oben).toFixed(2)}`);
  }

  // nachts leuchten die Fenster der Dörfer und Höfe, am Tag und am Abend nicht
  {
    const NACHT = { uTimeSky: [1, 0] };
    const scheibe = (zeit) => hell(rechne({ ...TAG, vColor: [9, 9, 9], vHaze: 0.1, vUp: 60, vBack: 0, vHang: [0, 0, 0, 0], vLand: [0, 0, 0, 0], vSonne: [0, 0], fwidth: () => [1, 0], uTimeSky: zeit }));
    ok(scheibe([0, 0]) < 0.08 && scheibe([0, 1]) < 0.08 && scheibe([1, 0]) > 0.6, `Fenster der Dörfer: Tag ${scheibe([0, 0]).toFixed(2)}, Abend ${scheibe([0, 1]).toFixed(2)}, Nacht ${scheibe([1, 0]).toFixed(2)}`);
    // je Hof die Stelle, an der sein mittleres Fenster sitzt; im Wald und am Waldrand (dort schnitte er ihn an) steht keiner
    const frei = [];
    const imWald = [];
    for (const name of ['lienz', 'innsbruck', 'kinzigtal']) {
      sky.setSkyline(HORIZONT[name], true);
      for (let i = 0; i < 72; i++) for (let j = 0; j < 5; j++) {
        const q = [((i + 0.5) / 72) * rechne.UMFANG, (j + 0.5) * 64];
        const m = rechne.hof(q);
        const [x, y] = [q[0] - m[0], q[1] - m[1] + 3.6];
        const a = (x / rechne.UMFANG) * TAU;
        if (!m[2] || y < 30 || y > 0.7 * hoehe(NAH, a)) continue;
        const { vLand } = punkt(NAH, a, y);
        const dicht = rechne.waldig([x, y - 3.6]) + rechne.bewuchs(vLand, vLand[3]);
        if (vLand[1] > 0 || (dicht > 0.45 && dicht < 0.465)) continue;
        const nachts = (weiter) => hell(farbe(NAH, a + weiter / NAH.R, y, NACHT));
        (dicht < 0.46 ? frei : imWald).push({ dicht, fenster: nachts(0), daneben: nachts(30), tags: hell(farbe(NAH, a, y)) });
      }
    }
    const hellt = frei.filter((o) => o.fenster > 0.3).length;
    ok(frei.length > 7 && hellt > 0.9 * frei.length, `nur ${hellt} von ${frei.length} Höfen in den Wiesen haben nachts Licht`);
    ok(imWald.filter((o) => o.dicht < 0.53).length > 3 && imWald.every((o) => o.fenster < 0.06), 'im Wald oder am Waldrand leuchtet ein Fenster');
    ok(frei.every((o) => o.daneben < 0.06), 'nachts leuchtet nicht nur das Fenster, sondern der Hang');
    ok(frei.every((o) => o.tags < 0.8), 'am Tag leuchtet ein Fenster');
    // steht ein Baum davor, verdeckt er das Licht
    let verdeckt = 0;
    let durch = 0;
    for (let i = 0; i < 72 * 40; i++) {
      const q = [((i % 72) + 0.5) * (rechne.UMFANG / 72), (Math.floor(i / 72) + 0.5) * 64];
      const m = rechne.hof(q);
      const fenster = [q[0] - m[0], q[1] - m[1] + 3.6];
      const land = [0.3, 0, 0, 0.4];
      if (!m[2] || rechne.waldig(fenster) + rechne.bewuchs(land, land[3]) > 0.45 || rechne.baeume(fenster, land, 0.4, 1.2)[0] < 0.95) continue;
      verdeckt++;
      if (rechne.hang([0.15, 0.46, 0.1], [fenster[0], 1.5, 1, fenster[1]], land, [0.4, 0.6], 1.2)[3] > 0.1) durch++;
    }
    ok(verdeckt > 3 && !durch, `durch ${durch} von ${verdeckt} Bäumen scheint das Fenster dahinter`);
  }

  // Wolken stehen immer hinter der fernsten Kette (davor schnitt ihr flacher Boden durch den Hang): Sie kommen nach ihr und
  // nur dorthin, wo noch nichts steht (sky.js SKY_ORDER; himmel-test vergleicht die Folge mit der echten Tiefe)
  const [wolken] = sky.buildClouds().children;
  const kette = huegel.children.find((o) => o.geometry === sky.ridgeGeo);
  ok(wolken.renderOrder > kette.renderOrder && [wolken, kette].every((o) => o.material.stencilWrite && o.material.stencilFunc === THREE.EqualStencilFunc), 'nahe Wolken stehen vor den Hügeln');
}

/* ---- 8. Nur, was es in der Gegend gibt ---- */
{
  const boden = (gegend, tag = '2026-07-12') => ({ farbe: [0.1, 0.2, 0.05], wiese: [0.1, 0.2, 0.05], gruen: 1, gegend, tag: kalender(Date.parse(tag + 'T12:00:00Z')) });
  const setze = (lat, lon, ...b) => sky.setSkyline(ring(lat, lon), true, boden(...b));
  const winkel = Array.from({ length: 360 }, (_, i) => i * RAD);
  // Höhe über dem Horizont in Grad, Schnee: das meiste rundum
  const hoch = () => Math.max(...sky.hillLayers.map((L, li) => Math.max(...winkel.map((a) => Math.atan(sky.layerH(li, a) / L.R) / RAD))));
  const schnee = () => {
    const { array } = sky.ridgeGeo.attributes.aLand;
    let m = 0;
    for (let i = 2; i < array.length; i += 4) m = Math.max(m, array[i]);
    return m;
  };
  const raeder = () => sky.rotorSpots.filter((r) => r.k > 0 && r.pos.y > 0).length;
  const doerfer = () => sky.detStellen.filter((d) => d.dorf && d.mass > 0 && d.fuss >= 0).length;

  for (const [name, lat, lon, gegend] of [['Bay Lake', 28.4, -81.57, 'florida'], ['Miami', 25.77, -80.19, 'florida'], ['Amsterdam', 52.37, 4.9, 'polder'], ['Berlin', 52.52, 13.4, 'brandenburg']]) {
    setze(lat, lon, gegend);
    ok(hoch() < 2, `${name}: Berge bis ${hoch().toFixed(1)}° über dem Horizont, wo das Land flach ist`);
    ok(gegend !== 'florida' || doerfer() === 0, `${name}: Am Horizont steht ein Dorf mit deutschem Kirchturm`);
    ok(gegend === 'florida' || (doerfer() > 20 && raeder() === 10), `${name}: Dörfer oder Windräder fehlen`);
  }
  for (const tag of ['2026-07-12', '2026-01-15']) {
    setze(28.1, -16.68, 'kanaren', tag);
    ok(schnee() === 0 && hoch() > 6, `Teneriffa am ${tag}: Schnee ${schnee().toFixed(2)} auf Bergen, die ${hoch().toFixed(1)}° hoch stehen`);
  }
  const alpen = ['2026-07-12', '2026-01-15'].map((tag) => (setze(47.27, 11.39, 'alpen', tag), schnee()));
  ok(alpen[0] > 0.2 && alpen[1] > alpen[0], `Innsbruck: Schnee auf den Gipfeln im Juli ${alpen[0].toFixed(2)}, im Januar ${alpen[1].toFixed(2)}`);
  const wind = [[47.63, 13.0, 'alpen'], [47.51, 10.37, 'alpen'], [48.6, 11.8, 'hallertau'], [52.1, 11.2, 'boerde']].map((o) => (setze(...o), raeder()));
  ok(wind.join() === '0,0,3,10', `Windräder in Berchtesgaden, Bad Hindelang, der Hallertau und der Börde: ${wind.join(', ')} statt 0, 0, 3, 10`);

  // Kommen Windräder dazu, wachsen sie aus dem Kamm: Die alte Form liegt Punkt für Punkt dort, wo ihr Fuß steht, und was es schon
  // gab, bleibt stehen (Codex beim Gegenprüfen von Lauf 76, 01.01.2027: 261 von 580 Punkten kamen von 60 m unter dem Horizont).
  // Ebenso bei der schnellen Überblendung (Überfahrt, nach einem Schauer): Dort kam der Mast von unten, der Rotor vom Kamm
  for (const rasch of [false, true]) {
    setze(53.55, 10, 'foehr');
    const gab = sky.detStellen.map((d) => d.mass > 0);
    const stand = shown(sky.detGeo);
    sky.setSkyline(ring(53.55, 10), false, boden('marsch'), rasch);
    for (let i = 0; i < 60 && !sky.hillBlend.moving; i++) sky.stepHorizon(1 / 60);
    const Y0 = sky.detGeo.attributes.aY0.array;
    let [neu, falsch, tief] = [0, 0, 0];
    for (let i = 0; i < Y0.length; i++) {
      const d = sky.detStellen[sky.detStelle[i]];
      if (!gab[sky.detStelle[i]] && !d.mass) continue; // (die gibt es auch weiter nicht)
      const soll = gab[sky.detStelle[i]] ? stand[i] : sky.detailFuss(d.a, d.dorf);
      if (!gab[sky.detStelle[i]]) neu++;
      if (Math.abs(Y0[i] - soll) > 0.01) falsch++;
      tief = Math.max(tief, soll - Y0[i]);
    }
    ok(neu > 300 && !falsch, `Neue Windräder${rasch ? ' bei schneller Überblendung' : ''}: ${falsch} Punkte beginnen nicht auf dem Kamm (${neu} neue), bis ${tief.toFixed(0)} m zu tief`);
  }

  const wein = [[50.15, 7.17, 'mosel'], [50.5, 9.9, 'rhoen']].map((o) => (setze(...o), sky.hillBlendMat.uniforms.uReben.value));
  ok(wein.join() === '1,0', `Weinberge an der Mosel und in der Rhön: ${wein.join(', ')} statt 1, 0`);

  // Waldränder: ausgefranst, nicht glatt und rund. Gezählt an der Karte: Wechsel von Wald zu Wiese längs des Hangs
  const { data, width, height } = sky.hillBlendMat.uniforms.uKarte.value.image;
  let wechsel = 0;
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) if (data[(j * width + i) * 4] > 148 !== data[(j * width + ((i + 1) % width)) * 4] > 148) wechsel++;
  ok(wechsel / height > 45, `Wald an kahlen Hängen: nur ${(wechsel / height).toFixed(0)} Ränder rundum, das sind glatte Ovale`);
  // und dort kein sattes Dunkelgrün: Auf Teneriffas Erde ist die Fläche des Walds nicht so grün wie in Hessen
  const rechne = bildpunkt(sky.hillBlendMat.fragmentShader, { uKarte: () => [0.9, 0.5, 0.5, 0.5], uDecke: 0, uReben: 0, uWald: [0, 0] });
  const gruen = (farbe) => {
    const c = rechne.hang(farbe, [500, 1.5, 1, 60], [0.6, 0, 0, 0.5], [0, 0.5], 12);
    return c[1] / c[0];
  };
  ok(gruen([0.3, 0.22, 0.15]) < 0.55 * gruen([0.15, 0.46, 0.1]), `Wald an kahlen Hängen: Grün zu Rot ${gruen([0.3, 0.22, 0.15]).toFixed(1)}, auf Wiesen ${gruen([0.15, 0.46, 0.1]).toFixed(1)}`);
  // Auch der nackte Fels ist dort erdig, nicht blaugrau: Hell und kühl sah er ohne Schnee noch verschneit aus
  const stein = (farbe) => {
    const c = rechne.hang(farbe, [500, 1.5, 0, 60], [0, 1, 0, 0.9], [0, 0.5], 12);
    return c[2] / c[0];
  };
  ok(stein([0.3, 0.22, 0.15]) < 0.8 && stein([0.15, 0.46, 0.1]) > 1.1, `Fels: Blau zu Rot auf kahler Erde ${stein([0.3, 0.22, 0.15]).toFixed(2)}, in den Alpen ${stein([0.15, 0.46, 0.1]).toFixed(2)}`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

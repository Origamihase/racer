// Freier Blick auf die Wahrzeichen hinter den Häusern („Grafik weiter verbessern“, Teil 13, 23.12.2026): Zu jedem gehört eine
// Sichtlücke in der Häuserzeile. In acht kleinen Dörfern (Bacharach, Rust, St. Goar …) fehlte sie, und auch sonst sah man vom
// Wahrzeichen im Schnitt nur gut die Hälfte, vom Hochzeitsturm in Darmstadt gar nichts und vom Schloss in Hanau 3 von 100
// Bildpunkten: In der Lücke standen die Hinterhäuser der zweiten Reihe, vor dem Eiffelturm ein Glasturm, und in Heidelberg
// zeigte sie auf den Hang neben dem Schloss. Geprüft an allen Orten der Karte, aus der Drohne auf der Anfahrt (gezeichnet in
// einen kleinen Tiefenpuffer, ohne Grafikkarte):
//   1. Was hinter der ersten Häuserzeile steht (Hinterhäuser, ihre Bäume, Glastürme), nimmt keinem Wahrzeichen mehr als ein paar
//      Bildpunkte von dem, was man ohne sie sähe, die Bäume allein so gut wie nichts. Eine Gasse, an deren Ende deshalb kein
//      Giebelhaus stehen kann (Großstadt: hinterHoch2), gibt es dort nicht: Sie endete im Leeren.
//   2. Von der besten Stelle aus sieht man das Wahrzeichen zum größten Teil, die Häuserzeile verdeckt wenig.
//   3. Steht das Hauptstück nicht in der Mitte (info.mitte: das Schloss am Hang, die Buchstaben, der Leuchtturm vor dem Strand),
//      dann sieht man dieses Stück.
// node tools/wahrzeichenblick-test.mjs [Ort,Ort]      ZEIGE=1 nennt jedes Wahrzeichen
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');

const nur = process.argv[2]?.split(',');
const city = createCityKit(W);
let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  fails++;
  console.log('FEHLER: ' + text);
};

// Bild der Drohne (9,2 m hinter dem Wagen, 3,3 m hoch, Blick auf einen Punkt 14 m vor ihm in 1 m Höhe)
const [B, H] = [128, 72];
const BRENN = H / 2 / Math.tan((58 * Math.PI) / 360);
const NEIGUNG = Math.atan(2.3 / 23.2);
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
// womit eine Querstraße endet (layout.js TIEFE.giebel): in der Stadt ein Giebelhaus, in der Großstadt ein sechsgeschossiges Haus
const GIEBEL = new Set(['hinterGiebel', 'hinterHoch2']);
const tief = new Float32Array(B * H);
const wer = new Uint8Array(B * H);

/** Ecken der Fernform eines Bausteins (so sieht man ihn auf der Anfahrt), einmal gelesen. */
const netze = new Map();
function netz(name) {
  let p = netze.get(name);
  if (p) return p;
  const { kind } = city.info(name);
  const g = (kind === 'landmark' ? city.landmarks : kind === 'tree' ? city.street : city.town).geo(name, true);
  const Q = [];
  for (const geo of Object.values(g)) {
    const pos = geo?.attributes?.position;
    if (!pos) continue;
    const n = geo.index ? geo.index.count : pos.count;
    for (let i = 0; i < n; i++) {
      const v = geo.index ? geo.index.getX(i) : i;
      Q.push(pos.getX(v), pos.getY(v), pos.getZ(v));
    }
  }
  p = Float64Array.from(Q);
  netze.set(name, p);
  return p;
}

/**
 * Zeichnet das Stück it des Plans für ein Auge bei (cx, cy, cz), Blick die Straße entlang; marke = wem ein Bildpunkt gehört;
 * haupt(x, z): Dreiecke um diese Stelle des Stücks bekommen die Marke 3.
 */
function zeichne(it, cx, cy, cz, marke, haupt) {
  const tri = netz(it.name);
  const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
  const [cp, sp] = [Math.cos(NEIGUNG), Math.sin(NEIGUNG)];
  const P = new Float64Array(9);
  for (let i = 0; i < tri.length; i += 9) {
    let vorn = true;
    for (let k = 0; k < 9 && vorn; k += 3) {
      const wx = it.x + tri[i + k] * c + tri[i + k + 2] * s - cx;
      const wy = (it.y ?? 0) + tri[i + k + 1] - cy;
      const wz = it.z - tri[i + k] * s + tri[i + k + 2] * c - cz;
      const d = -wz * cp - wy * sp;
      vorn = d >= 1;
      P[k] = B / 2 + (BRENN * wx) / d;
      P[k + 1] = H / 2 - (BRENN * (wy * cp - wz * sp)) / d;
      P[k + 2] = 1 / d;
    }
    if (!vorn) continue;
    const [x0, y0, a0, x1, y1, a1, x2, y2, a2] = P;
    const xa = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - 0.5));
    const xb = Math.min(B - 1, Math.floor(Math.max(x0, x1, x2) - 0.5));
    const ya = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5));
    const yb = Math.min(H - 1, Math.floor(Math.max(y0, y1, y2) - 0.5));
    const den = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (xa > xb || ya > yb || Math.abs(den) < 1e-9) continue;
    const m = haupt?.((tri[i] + tri[i + 3] + tri[i + 6]) / 3, (tri[i + 2] + tri[i + 5] + tri[i + 8]) / 3) ? 3 : marke;
    for (let y = ya; y <= yb; y++) {
      for (let x = xa; x <= xb; x++) {
        const px = x + 0.5 - x0;
        const py = y + 0.5 - y0;
        const u = (px * (y2 - y0) - (x2 - x0) * py) / den;
        const v = ((x1 - x0) * py - px * (y1 - y0)) / den;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const a = a0 + (a1 - a0) * u + (a2 - a0) * v;
        const o = y * B + x;
        if (a > tief[o]) {
          tief[o] = a;
          wer[o] = m;
        }
      }
    }
  }
}

const werte = [];
for (const p of places) {
  if (nur && !nur.includes(p.name)) continue;
  const len = townLen(p.pop);
  const plan = townPlan(city, { kind: 'stadt', place: p.i, s0: 5000, s1: 5000 + len, spotS: 5000 + Math.round(len * 0.6), frame: 7 });
  for (const l of plan.landmarks) {
    if (l.slot !== 'skyline' || !l.placed) continue;
    ok(l.view !== null, `${p.name}, ${l.name}: ohne Sichtlücke in der Häuserzeile`);
    if (l.view === null) continue;
    const it = plan.items.find((i) => i.name === l.name);
    const { w: breite, mitte } = city.info(l.name);
    // Die Kuppeln in Passau standen 235 m tief hinter der Festung, vom Dom sah man fast nur Dächer davor (30.12.2026)
    if (l.name.startsWith('hinten-') && plan.landmarks.some((q) => q.name.startsWith('burg-'))) ok(STREET.curbL - it.x < 60, `${p.name}, ${l.name}: steht ${Math.round(STREET.curbL - it.x)} m hinter der Straße statt vor der Burg`);
    const [von, bis] = [l.view - 80, l.u + breite / 2 + 40];
    ok(bis > von, `${p.name}, ${l.name}: Nach vorn ist die Suche nach Häusern offen (Breite ${breite})`);
    const [vorn, hinten, baeume] = [[], [], []];
    for (const i of plan.items) {
      if (i === it || i.x > STREET.curbL || -i.z < von || -i.z > bis) continue;
      const { kind } = city.info(i.name);
      if (i.tiefe && kind === 'tree') baeume.push(i);
      else if (i.tiefe && HAUS.has(kind)) hinten.push(i);
      else if (i.name.startsWith('glassTower')) hinten.push(i);
      else if (HAUS.has(kind)) vorn.push(i);
    }
    const haupt = mitte === undefined ? null : (x, z) => Math.abs(x) < 24 && Math.abs(z + mitte) < 14;
    let [beste, ohne, laub, mit, stueck] = [0, 0, 0, 0, haupt ? 0 : 1];
    for (let u = l.view - 48; u <= l.view + 12; u += 12) {
      const auge = [STREET.lane, 3.3, -u + 9.2];
      const zaehl = () => wer.reduce((n, w) => [n[0] + (w === 1 || w === 3), n[1] + (w === 3)], [0, 0]);
      tief.fill(0);
      wer.fill(0);
      zeichne(it, ...auge, 1, haupt);
      const ganz = zaehl();
      if (!ganz[0]) continue;
      for (const i of vorn) if (-i.z > u - 20) zeichne(i, ...auge, 2);
      ohne += zaehl()[0];
      for (const i of baeume) if (-i.z > u - 20) zeichne(i, ...auge, 2);
      laub += zaehl()[0];
      for (const i of hinten) if (-i.z > u - 20) zeichne(i, ...auge, 2);
      const da = zaehl();
      mit += da[0];
      beste = Math.max(beste, da[0] / ganz[0]);
      if (ganz[1]) stueck = Math.max(stueck, da[1] / ganz[1]);
    }
    const leer = (plan.tiefe?.quer ?? []).filter((q) => q.side < 0 && q.u > l.view - 60 && q.u < l.u + 40 && !plan.items.some((i) => GIEBEL.has(i.name) && i.x < STREET.curbL && Math.abs(i.z + q.u) < 0.2)).length;
    werte.push({ was: `${p.name}, ${l.name}`, beste, stueck, leer, laub: ohne ? 1 - laub / ohne : 0, weg: ohne ? 1 - mit / ohne : 0 });
  }
}
const pro = (v) => Math.round(100 * v) + ' %';
if (process.env.ZEIGE) for (const w of [...werte].sort((a, b) => a.beste - b.beste)) console.log(w.was, 'beste Stelle', pro(w.beste), 'Hauptstück', pro(w.stueck), 'verdeckt von hinten', pro(w.weg), 'davon Bäume', pro(w.laub));
for (const w of werte) {
  ok(w.weg < 0.25, `${w.was}: Was hinter der Häuserzeile steht, verdeckt ${pro(w.weg)}`);
  ok(w.laub < 0.03, `${w.was}: Die Bäume der hinteren Reihen verdecken ${pro(w.laub)}`);
  ok(!w.leer, `${w.was}: ${w.leer} Gasse im Blickfeld endet ohne Giebelhaus im Leeren`);
  ok(w.beste > 0.6, `${w.was}: Selbst von der besten Stelle sieht man nur ${pro(w.beste)}`);
  ok(w.stueck > 0.6, `${w.was}: Vom Hauptstück sieht man selbst von der besten Stelle nur ${pro(w.stueck)}`);
}
const mittel = (k) => werte.reduce((s, w) => s + w[k], 0) / werte.length;
if (!nur) ok(werte.length > 140, `nur ${werte.length} Wahrzeichen mit einer Sichtlücke gefunden`);
console.log(`wahrzeichenblick-test: ${werte.length} Wahrzeichen, von der besten Stelle im Schnitt ${pro(mittel('beste'))} zu sehen, die hinteren Reihen verdecken ${pro(mittel('weg'))}, ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

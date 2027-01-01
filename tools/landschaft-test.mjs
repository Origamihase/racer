// Prüft die Landschaft (src/map/landscape.js und was daraus folgt) ohne Grafik: node tools/landschaft-test.mjs
// 1. Die Daten packen sich aus und stimmen mit der Erde überein: die Alpen hoch, die Norddeutsche Tiefebene flach, der
//    Schwarzwald bewaldet, Frankfurt bebaut, die Magdeburger Börde Acker. Ein ganzes Gitter von Stellen auf einmal, wie es
//    die Karte braucht, liefert dieselben Zahlen wie jede Stelle für sich.
// 2. Die Karte malt so viel Wald, wie WorldCover hat (FOREST_T in landpaint.js), und Siedlungsfläche nicht mehr als dort.
//    Zwei Kacheln nebeneinander ergeben dasselbe Bild wie eine große, auch in einem Browser wie Firefox, der beim
//    Hochziehen nur Bildpunkte aus dem Ausschnitt nimmt, den drawImage nennt.
// 3. Die Welt neben der Straße (world/xxl/landcover.js, fieldplan.js) folgt der Karte: auf Fahrten durch Deutschland
//    sind die Läufe lückenlos, lang genug und für denselben Abschnitt dieselben; Felder liegen nur an Landstraßen und
//    Zubringern, nur in Ackerläufen, nie auf Brücken oder an den Enden des Abschnitts, und überlappen sich nicht. Ihre
//    Flächen (world/xxl/feldbau.js über roadkit.js) zeigen mit der Vorderseite dorthin, wo ihr Licht herkommt, auf beiden
//    Seiten der Straße, und kein Dreieck eines Ackers ist breiter als FELD_QUER oder länger als eine Stützweite (sonst
//    bleibt es in der Kurve gerade). Was auf den Äckern wächst, prüft flur-test.
// 4. Der Horizont (map/skyline.js): vor München die Alpen im Süden, im Breisgau der Schwarzwald im Osten, in Hamburg
//    flach; Schnee nur, wo die Gipfel hoch genug sind.
const G = await import('../src/map/graph.js');
const { loadLandscape, heightAt, heightCell, heightGrid, coverAt, coverGrid, landscapeReady } = await import('../src/map/landscape.js');
const { coverMask, edgeNoise, noiseGrid, paintLandscape } = await import('../src/map/landpaint.js');
const { sectionCover, COVER, KINDS } = await import('../src/world/xxl/landcover.js');
const { fieldsOf, CROPS, FIELD, WIESE } = await import('../src/world/xxl/fieldplan.js');
const { bridgesOf } = await import('../src/world/xxl/bridgeplan.js');
const { skyline, ringAt } = await import('../src/map/skyline.js');
const { Trip, J } = await import('../src/game/trip.js');
const { buildPiece } = await import('../src/world/xxl/roadkit.js');
const { FELD_QUER } = await import('../src/world/xxl/feldbau.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
const RAD = Math.PI / 180;
const at = (lat, lon) => ({ x: lon, y: -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD });
const DEG = 180 / Math.PI;

// --- 1. Daten --------------------------------------------------------------------------------------------------
ok(!landscapeReady() && heightAt(11, -55) === 0, 'vor dem Laden schon Daten');
const t0 = Date.now();
await loadLandscape();
const tLoad = Date.now() - t0;
ok(landscapeReady(), 'Landschaft nicht geladen');
const h = (lat, lon) => heightAt(at(lat, lon).x, at(lat, lon).y);
const cov = (lat, lon) => coverAt(at(lat, lon).x, at(lat, lon).y, {});
ok(h(47.42, 10.98) > 1800, `Zugspitze nur ${h(47.42, 10.98).toFixed(0)} m`);
ok(h(46.55, 7.98) > 2500, `Jungfrau nur ${h(46.55, 7.98).toFixed(0)} m`);
ok(h(53.55, 10.0) < 60, `Hamburg ${h(53.55, 10.0).toFixed(0)} m hoch`);
ok(h(47.87, 8.0) > 900, `Schwarzwald (Feldberg) nur ${h(47.87, 8.0).toFixed(0)} m`);
ok(h(54.5, 3.0) === 0, 'Nordsee hat eine Höhe');
ok(cov(48.3, 8.2).forest > 0.5, `Schwarzwald kaum Wald (${cov(48.3, 8.2).forest.toFixed(2)})`);
ok(cov(50.11, 8.68).urban > 0.5, `Frankfurt kaum bebaut (${cov(50.11, 8.68).urban.toFixed(2)})`);
ok(cov(52.0, 11.4).crop > 0.5, 'Magdeburger Börde kein Acker');
ok(cov(46.5, 8.0).rock > 0.2, 'Berner Alpen ohne Fels und Eis');
ok(cov(52.0, 11.4).forest < 0.3, 'Magdeburger Börde bewaldet');
// Übersee (seit dem 24.12.2026): Berge, Städte, Wälder und Äcker, wo sie wirklich liegen; vorher war dort überall leere Wiese
for (const [name, lat, lon, ab] of [
  ['Mount Whitney', 36.578, -118.292, 2800], ['Mount Rainier', 46.853, -121.76, 1800], ['Pikes Peak', 38.84, -105.044, 2800], ['Fuji', 35.361, 138.727, 2000],
  ['Teide', 28.272, -16.642, 2300], ['Ararat', 39.702, 44.298, 3000], ['Pico Duarte', 19.03, -70.99, 1900], ['Tafelberg', -33.963, 18.403, 300], ['Petra', 30.33, 35.44, 700],
]) ok(h(lat, lon) > ab, `${name} nur ${h(lat, lon).toFixed(0)} m`);
ok(h(27, -91) === 0, 'Golf von Mexiko hat eine Höhe');
for (const [name, lat, lon] of [['Dallas', 32.78, -96.8], ['Miami', 25.8, -80.22], ['Osaka', 34.68, 135.51], ['Amman', 31.95, 35.93], ['Santo Domingo', 18.48, -69.9], ['Kapstadt', -33.93, 18.46], ['Jerewan', 40.18, 44.51]]) ok(cov(lat, lon).urban > 0.5, `${name} kaum bebaut (${cov(lat, lon).urban.toFixed(2)})`);
for (const [name, lat, lon] of [['Olympic National Forest', 47.6, -123.6], ['Green Mountains in Vermont', 44, -72.8], ['Kii-Halbinsel', 34.05, 135.8]]) ok(cov(lat, lon).forest > 0.5, `${name}: kaum Wald (${cov(lat, lon).forest.toFixed(2)})`);
ok(cov(42.1, -93.9).crop > 0.5, 'Iowa kein Acker');
ok(cov(36.4, -116.9).rock > 0.5 && cov(36.4, -116.9).forest < 0.1, 'Death Valley ist keine Wüste');

// Ein ganzes Gitter auf einmal (heightGrid, coverGrid, noiseGrid: so malt die Karte seit dem 24.12.2026) liefert auf das Bit
// dieselben Zahlen wie Stelle für Stelle gefragt: im feinen Raster, über seinen Rand hinweg ins grobe, über den Rand aller
// Daten hinaus, mit Schritten kleiner und größer als eine Zelle.
{
  const N = 61;
  const feld = () => new Float64Array(N * N).fill(NaN);
  const zellen = new Set();
  let anders = 0;
  let mitDaten = 0;
  for (const [lat, lon, schritt] of [[47.3, 11.2, 0.004], [50.9, 10.4, 0.03], [51, 10, 0.9], [46, 5, 0.13], [55, 15.2, 0.2], [36, -8, 0.4], [70, 60, 1.7], [39.9, 44.4, 0.06], [29.9, -97.9, 0.3], [45, -45, 2.3]]) {
    const m = at(lat, lon);
    const X = Float64Array.from({ length: N }, (_, i) => m.x + (i - 30) * schritt);
    const Y = Float64Array.from({ length: N }, (_, j) => m.y + (j - 30) * schritt);
    const [hoehe, zelle, wald, ort, fels, rauh] = [feld(), feld(), feld(), feld(), feld(), feld()];
    const da = new Set(heightGrid(X, Y, hoehe, zelle));
    coverGrid(X, Y, wald, ort, fels);
    noiseGrid(X, Y, rauh);
    const kommt = new Set();
    for (let o = 0; o < N * N; o++) {
      const x = X[o % N];
      const y = Y[Math.floor(o / N)];
      const c = coverAt(x, y);
      const soll = [heightAt(x, y), heightCell(x, y), c.forest, c.urban, c.rock, edgeNoise(x, y)];
      if ([hoehe[o], zelle[o], wald[o], ort[o], fels[o], rauh[o]].some((v, k) => v !== soll[k])) anders++;
      if (zelle[o]) kommt.add(zelle[o]);
      if (c.forest > 0 && soll[0] > 0) mitDaten++;
    }
    if (da.size !== kommt.size || [...kommt].some((z) => !da.has(z))) anders++;
    for (const z of kommt) zellen.add(z);
    if (kommt.size > 1) zellen.add('Rand des feinen Rasters');
    if (zelle.includes(0) && kommt.size) zellen.add('Rand aller Daten');
  }
  ok(anders === 0, `Gitter der Landschaft: ${anders} Stellen anders als einzeln gefragt`);
  ok(zellen.size === 5 && mitDaten > 3000, `Gitter der Landschaft: zu wenig geprüft (${[...zellen].join(', ')}, ${mitDaten} Stellen mit Wald)`);
}

// --- 2. Karte: Wald und Siedlung wie in WorldCover -------------------------------------------------------------
let raw = 0;
let mask = 0;
let ur = 0;
let um = 0;
let n = 0;
const m = {};
const o = {};
for (let lat = 47.5; lat < 54.5; lat += 0.031) {
  for (let lon = 6.5; lon < 14.5; lon += 0.043) {
    const p = at(lat, lon);
    coverMask(p.x, p.y, m);
    if (!m.data) continue;
    coverAt(p.x, p.y, o);
    raw += o.forest;
    mask += m.forest;
    ur += o.urban;
    um += m.urban;
    n++;
  }
}
raw /= n;
mask /= n;
ur /= n;
um /= n;
ok(Math.abs(mask - raw) < 0.06, `Karte malt ${(mask * 100).toFixed(1)} % Wald, WorldCover hat ${(raw * 100).toFixed(1)} %`);
ok(raw > 0.25 && raw < 0.45, `Waldanteil Deutschlands ${(raw * 100).toFixed(1)} % (erwartet rund ein Drittel)`);
ok(um <= ur * 1.3 && um > ur * 0.4, `Karte malt ${(um * 100).toFixed(1)} % Siedlung, WorldCover hat ${(ur * 100).toFixed(1)} %`);

// Kacheln ohne Naht (Audit 11, Runde 64, Befund A2, 22.12.2026): In Firefox zog sich an jeder Kachelgrenze der großen Karte
// eine gerade Kante durch Wald und Relief. drawImage begann hinter dem Rand des gröberen Gitters und verließ sich
// darauf, dass der Browser die Nachbarn trotzdem von dort holt. Nachgebaut ist hier ein Browser, der das nicht tut.
class Gitter {
  constructor(width, height) {
    Object.assign(this, { width, height, bild: null });
  }
  getContext() {
    return {
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (bild) => (this.bild = bild),
    };
  }
}
/** Leinwand mit zwei Schichten (Farbe, Relief): zieht hoch wie Firefox und zählt, was ein Browser außerhalb bräuchte. */
function leinwand(w, h) {
  const schichten = [];
  let pfad = null;
  let clip = [0, 0, w, h];
  let fehlt = 0;
  const ctx = {
    save() {}, restore() {}, setTransform() {}, beginPath() {},
    rect: (x, y, b, t) => (pfad = [x, y, x + b, y + t]),
    clip: () => (clip = [Math.max(pfad[0], 0), Math.max(pfad[1], 0), Math.min(pfad[2], w), Math.min(pfad[3], h)]),
    drawImage({ bild }, sx, sy, sw, sh, dx, dy, dw, dh) {
      const out = new Float32Array(w * h * 4);
      // Lage auf einer Achse: die beiden Nachbarn und ihr Gewicht, auf den Ausschnitt begrenzt; Chromium braucht vier
      const lage = (p, s0, sl, d0, dl, ende) => {
        const q = s0 + ((p + 0.5 - d0) * sl) / dl - 0.5;
        const i = Math.floor(q);
        const [von, bis] = [Math.ceil(s0), Math.min(Math.floor(s0 + sl), ende) - 1];
        if (i - 1 < von || i + 2 > bis) fehlt++;
        return [Math.min(Math.max(i, von), bis), Math.min(Math.max(i + 1, von), bis), q - i];
      };
      const X = [];
      const [links, oben] = [Math.max(clip[0], dx), Math.max(clip[1], dy)];
      const [rechts, unten] = [Math.min(clip[2], dx + dw), Math.min(clip[3], dy + dh)];
      for (let x = links; x < rechts; x++) X[x] = lage(x, sx, sw, dx, dw, bild.width);
      for (let y = oben; y < unten; y++) {
        const [j0, j1, v] = lage(y, sy, sh, dy, dh, bild.height);
        for (let x = links; x < rechts; x++) {
          const [i0, i1, u] = X[x];
          for (let c = 0; c < 4; c++) {
            const an = (i, j) => bild.data[(j * bild.width + i) * 4 + c];
            out[(y * w + x) * 4 + c] = (an(i0, j0) * (1 - u) + an(i1, j0) * u) * (1 - v) + (an(i0, j1) * (1 - u) + an(i1, j1) * u) * v;
          }
        }
      }
      schichten.push(out);
    },
  };
  return { ctx, schichten, fehlt: () => fehlt };
}
const echtesGitter = globalThis.OffscreenCanvas;
globalThis.OffscreenCanvas = Gitter;
const KACHEL = 96;
for (const [name, lat, lon, k, grob] of [['Thüringer Wald', 50.75, 10.8, 0.9, false], ['Erfurt', 50.95, 11.05, 3, false], ['Harz', 51.75, 10.7, 24, false], ['Garmisch im Navi', 47.45, 11.1, 9, true]]) {
  const p = at(lat, lon);
  const s = k * 71;
  const x0 = p.x - KACHEL / s;
  const y0 = p.y - KACHEL / s;
  const ganz = leinwand(2 * KACHEL, 2 * KACHEL);
  ok(paintLandscape(ganz.ctx, x0, y0, s, 2 * KACHEL, 2 * KACHEL, 0, 0, k, 'light', 71, grob), `${name}: keine Landschaft gemalt`);
  let kante = 0; // größter Unterschied zum großen Bild, in Stufen von 255
  let fehlt = ganz.fehlt();
  let daneben = 0; // Farbe außerhalb der Kachel
  let bunt = 0; // Unterschiede im Bild selbst: ohne Wald und Relief wäre jede Kachel nahtlos
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 2; i++) {
      const teil = leinwand(2 * KACHEL, 2 * KACHEL);
      paintLandscape(teil.ctx, x0 + (i * KACHEL) / s, y0 + (j * KACHEL) / s, s, KACHEL, KACHEL, i * KACHEL, j * KACHEL, k, 'light', 71, grob);
      fehlt += teil.fehlt();
      teil.schichten.forEach((T, l) => {
        const A = ganz.schichten[l];
        for (let y = 0; y < 2 * KACHEL; y++) {
          for (let x = 0; x < 2 * KACHEL; x++) {
            const o4 = (y * 2 * KACHEL + x) * 4;
            const drin = x >= i * KACHEL && x < (i + 1) * KACHEL && y >= j * KACHEL && y < (j + 1) * KACHEL;
            for (let c = 0; c < 4; c++) {
              if (drin) kante = Math.max(kante, Math.abs(A[o4 + c] - T[o4 + c]));
              else if (T[o4 + c]) daneben++;
              bunt = Math.max(bunt, Math.abs(A[o4 + c] - A[c]));
            }
          }
        }
      });
    }
  }
  ok(ganz.schichten.length === 2 && bunt > 40, `${name}: zu wenig im Bild (${ganz.schichten.length} Schichten, Unterschiede bis ${bunt.toFixed(0)})`);
  ok(daneben === 0, `${name}: Eine Kachel malt über ihren Rand hinaus (${daneben} Werte)`);
  ok(kante <= 1.5, `${name}: Naht zwischen zwei Kacheln, bis zu ${kante.toFixed(0)} Stufen`);
  ok(fehlt === 0, `${name}: ${fehlt} Zeilen und Spalten brauchen beim Hochziehen Proben, die drawImage nicht nennt`);
}
globalThis.OffscreenCanvas = echtesGitter;

// --- 3. Welt neben der Straße ----------------------------------------------------------------------------------
const byName = (name) => {
  const i = G.places.findIndex((p) => p.name === name);
  if (i < 0) throw new Error('Ort fehlt: ' + name);
  return i;
};
const stat = { trips: 0, secs: 0, km: 0, kinds: { wiese: 0, feld: 0, wald: 0, dorf: 0 }, fields: 0, fieldKm: 0, crops: new Set(), meadows: 0, meadowKm: 0, wiesen: new Set(), fieldSides: [0, 0] };
const seen = new WeakSet();
function checkSection(sec) {
  const len = sec.s1 - sec.s0;
  const c = sectionCover(sec);
  if (!c) return;
  stat.secs++;
  if (process.env.LDBG) console.log(sec.kind, sec.de, Math.round(len), JSON.stringify(c).slice(0, 200));
  stat.km += len / 1000;
  ok(sectionCover(sec) === c, `${sec.kind} ${sec.de}: Plan nicht zwischengespeichert`);
  // ein frischer Abschnitt mit denselben Daten plant dasselbe
  const twin = sectionCover({ ...sec });
  ok(JSON.stringify(twin) === JSON.stringify(c), `${sec.kind} ${sec.de}: Plan hängt nicht nur an der Lage`);
  for (const side of ['left', 'right']) {
    const R = c[side];
    ok(R.length > 0 && Math.abs(R[0][0]) < 1e-6 && Math.abs(R[R.length - 1][1] - len) < 1e-3, `${sec.kind} ${sec.de} ${side}: Läufe decken den Abschnitt nicht`);
    for (let i = 0; i < R.length; i++) {
      const [a, b, k] = R[i];
      ok(KINDS.includes(k), `unbekannte Art ${k}`);
      if (i) ok(Math.abs(R[i - 1][1] - a) < 1e-6 && R[i - 1][2] !== k, `${sec.kind} ${sec.de} ${side}: Lücke oder Doppel bei ${a.toFixed(0)} m`);
      if (R.length > 1) ok(b - a >= COVER.min[k] - 1e-6, `${sec.kind} ${sec.de} ${side}: ${k} nur ${(b - a).toFixed(0)} m lang`);
      stat.kinds[k] += (b - a) / 1000;
    }
  }
  const F = fieldsOf(sec);
  ok(fieldsOf(sec) === F, `${sec.kind} ${sec.de}: Felder nicht zwischengespeichert`);
  if (sec.kind !== 'land' && sec.kind !== 'zub') {
    ok(F.length === 0, `Felder an ${sec.kind}`);
    return;
  }
  ok(JSON.stringify(fieldsOf({ ...sec })) === JSON.stringify(F), `${sec.kind} ${sec.de}: Felder hängen nicht nur an der Lage`);
  feldOben(sec, F);
  const B = bridgesOf(sec);
  for (const f of F) {
    // (ein Acker oder ein Stück Weide oder Heuwiese, xxl/weide.js)
    if (f.wiese) stat.wiesen.add(f.wiese);
    else stat.crops.add(CROPS[f.crop].name);
    stat[f.wiese ? 'meadows' : 'fields']++;
    stat[f.wiese ? 'meadowKm' : 'fieldKm'] += (f.s1 - f.s0) / 1000;
    ok(f.s0 >= sec.s0 + FIELD.ends - 1e-6 && f.s1 <= sec.s1 - FIELD.ends + 1e-6, `${sec.kind} ${sec.de}: Feld am Ende des Abschnitts (${(f.s0 - sec.s0).toFixed(0)} m)`);
    ok(f.d0 >= (f.wiese ? WIESE.near[0][0] : FIELD.near[0]) && f.d1 > f.d0 + 10 && f.s1 > f.s0 + 19, `${sec.kind} ${sec.de}: Feld verkehrt (${f.d0.toFixed(1)}–${f.d1.toFixed(1)} m)`);
    for (const b of B) ok(f.s1 <= b.e0 - FIELD.bridge + 1e-6 || f.s0 >= b.e1 + FIELD.bridge - 1e-6, `${sec.kind} ${sec.de}: Feld an der Brücke ${b.name || ''}`);
    // im Ackerlauf der Seite, die Weide im Wiesenlauf
    const R = f.side < 0 ? sectionCover(sec).left : sectionCover(sec).right;
    const s0 = f.s0 - sec.s0;
    const s1 = f.s1 - sec.s0;
    ok(R.some(([a, b, k]) => k === (f.wiese ? 'wiese' : 'feld') && a <= s0 + 1e-6 && b >= s1 - 1e-6), `${sec.kind} ${sec.de}: ${f.wiese ? 'Weide außerhalb eines Wiesenlaufs' : 'Feld außerhalb eines Ackerlaufs'}`);
    for (const g of F) {
      if (g === f || g.side !== f.side) continue;
      const over = Math.min(f.s1, g.s1) - Math.max(f.s0, g.s0) > 0.01 && Math.min(f.d1, g.d1) - Math.max(f.d0, g.d0) > 0.01;
      ok(!over, `${sec.kind} ${sec.de}: Felder überlappen`);
    }
  }
}
// Äcker als Fläche: Das Material ist doppelseitig, three.js kehrt auf der Rückseite die Normale um. Lag ein Acker mit
// der Rückseite oben, bekam er keine Sonne und blieb fast schwarz (so links der Straße bis 08.12.2026). Seit dem
// 24.12.2026 stehen Korn, Mais und Hopfen in die Höhe: Auch ihre Seiten zeigen mit der Vorderseite in Richtung ihrer
// Normale, und keine Normale zeigt nach unten.
const PAVE = { name: 'pave', isMaterial: true };
const MATS = new Proxy({}, { get: (t, k) => (k === 'pave' ? () => PAVE : (t[k] ??= { name: String(k), isMaterial: true })) });
function feldOben(sec, F) {
  for (const f of F) {
    const { side } = f;
    stat.fieldSides[side > 0 ? 1 : 0]++;
    const g = buildPiece(MATS, sec, null, null, f.s0, Math.min(f.s1, f.s0 + 40), false);
    let gut = 0;
    let verkehrt = 0;
    let breit = 0;
    let lang = 0;
    g.traverse((o) => {
      if (!o.isMesh || o.material !== MATS.field) return;
      const P = o.geometry.attributes.position.array;
      const N = o.geometry.attributes.normal.array;
      const I = o.geometry.index.array;
      for (let t = 0; t < I.length; t += 3) {
        const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
        // (b − a) × (c − a) gegen die Normale der Ecken
        const [ux, uy, uz] = [0, 1, 2].map((q) => P[b + q] - P[a + q]);
        const [vx, vy, vz] = [0, 1, 2].map((q) => P[c + q] - P[a + q]);
        const vorn = (uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2];
        if (vorn > 0 && N[a + 1] > 0.3) gut++;
        else verkehrt++;
        breit = Math.max(breit, Math.max(P[a], P[b], P[c]) - Math.min(P[a], P[b], P[c]));
        lang = Math.max(lang, Math.max(P[a + 2], P[b + 2], P[c + 2]) - Math.min(P[a + 2], P[b + 2], P[c + 2]));
      }
    });
    ok(gut > 0 && verkehrt === 0, `${sec.kind} ${sec.de}: Acker ${side < 0 ? 'links' : 'rechts'} bei ${(f.s0 - sec.s0).toFixed(0)} m liegt mit ${verkehrt} von ${gut + verkehrt} Dreiecken auf dem Rücken`);
    // Die Welt wird Ecke für Ecke gebogen: Ein Dreieck quer über den ganzen Acker (bis 110 m) blieb in einer
    // Landstraßenkurve gerade und lag 0,9 m neben der Fläche (Code-Audit 8, Welt-Probe). Quer darf zur Bandbreite
    // noch die Änderung des Straßenrands innerhalb einer Stützweite kommen (unter einem Meter), längs die Rundung der
    // Lage in float32.
    stat.fieldBreit = Math.max(stat.fieldBreit ?? 0, breit);
    ok(breit <= FELD_QUER + 1 && lang <= 8 + 1e-3, `${sec.kind} ${sec.de}: Acker ${side < 0 ? 'links' : 'rechts'} bei ${(f.s0 - sec.s0).toFixed(0)} m (${(f.d1 - f.d0).toFixed(0)} m tief): ein Dreieck ist ${breit.toFixed(1)} m breit und ${lang.toFixed(1)} m lang (höchstens ${FELD_QUER} m und eine Stützweite von 8 m) – in einer Kurve bliebe es gerade`);
  }
}
function drive(from, to) {
  let sd = 4711;
  const trip = new Trip({ start: G.places[byName(from)].node, rng: () => ((sd = (sd * 16807) % 2147483647) / 2147483647) });
  trip.setTarget(byName(to));
  let x = J.L0;
  let arrived = false;
  for (let k = 0; k < 40000 && !arrived; k++) {
    const c = trip.section;
    const s = trip.s + (c.kind === 'stadt' ? 4 : c.kind === 'ab' || c.kind === 'land' ? 14 : 6);
    if (c.kind === 'ab') {
      const f = c.fork;
      if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s - c.s0 > J.accel) x = 5.625;
    } else x = J.L0;
    const q = trip.profile(s);
    x = Math.min(Math.max(x, q.xmin), q.xmax);
    for (const e of trip.update(s, x)) if (e.type === 'arrive' && e.place === byName(to)) arrived = true;
    for (const sec of trip.cur.sections) {
      if (seen.has(sec) || !(sec.kind === 'land' || sec.kind === 'zub' || sec.kind === 'ab')) continue;
      seen.add(sec);
      checkSection(sec);
    }
  }
  stat.trips++;
  ok(arrived, `${from} → ${to}: kommt nicht an`);
}
const t1 = Date.now();
for (const [a, b] of [
  ['Hanau', 'Fulda'],
  ['Freiburg im Breisgau', 'Offenburg'],
  ['Koblenz', 'Trier'],
  ['Magdeburg', 'Halle an der Saale'],
  // zwei Landstraßen voller Äcker und Weiden, ohne Autobahn daneben: Von Koblenz nach Trier führt der Weg seit der
  // Anschlussstelle Schweich (Code-Audit 11, R84-A180) über die A48 und die A1 statt durch die Weinberge
  ['Hameln', 'Beverungen'],
  ['Hemmoor', 'Stade'],
]) drive(a, b);
const tWorld = Date.now() - t1;
ok(stat.secs > 8, `nur ${stat.secs} Abschnitte mit Landschaft`);
for (const k of KINDS) ok(stat.kinds[k] > 0, `nirgends ${k} neben der Straße`);
ok(stat.fields > 10 && stat.crops.size >= 4, `nur ${stat.fields} Felder (${stat.crops.size} Feldfrüchte)`);
ok(stat.meadows >= 8 && stat.wiesen.size >= 3, `nur ${stat.meadows} Weiden und Wiesen (${stat.wiesen.size} Sorten)`);
ok(stat.fieldSides[0] >= 5 && stat.fieldSides[1] >= 5, `Äcker als Fläche nur ${stat.fieldSides} mal links/rechts geprüft`);

// --- 4. Horizont -----------------------------------------------------------------------------------------------
const sky = (lat, lon) => {
  const p = at(lat, lon);
  return skyline(p.x, p.y, 180);
};
const maxIn = (arr, b0, b1) => {
  let v = -1;
  for (let b = b0; b <= b1; b += 2) v = Math.max(v, ringAt(arr, b * RAD));
  return v;
};
const t2 = Date.now();
const mu = sky(48.14, 11.58);
const fr = sky(48.0, 7.85);
const hh = sky(53.55, 10.0);
const ib = sky(47.27, 11.39);
const tSky = (Date.now() - t2) / 4;
const all = (s, k) => maxIn(s[k], 0, 358);
ok(maxIn(mu.far, 150, 210) * DEG > 0.2, `München: Alpen im Süden nur ${(maxIn(mu.far, 150, 210) * DEG).toFixed(2)}°`);
ok(maxIn(mu.far, 330, 390) < maxIn(mu.far, 150, 210) * 0.5, 'München: im Norden so hoch wie die Alpen');
ok(maxIn(mu.topF, 150, 210) > 2570, 'München: Alpen ohne Schnee');
ok(maxIn(fr.near, 60, 120) * DEG > 1, `Freiburg: Schwarzwald im Osten nur ${(maxIn(fr.near, 60, 120) * DEG).toFixed(2)}°`);
ok(Math.max(all(hh, 'near'), all(hh, 'mid'), all(hh, 'far')) * DEG < 0.6, 'Hamburg: Berge am Horizont');
ok(all(hh, 'topF') < 1700 && all(fr, 'topN') < 1700, 'Fels in Hamburg oder am Schwarzwald');
ok(all(ib, 'near') * DEG > 5 && all(ib, 'topN') > 1880, 'Innsbruck: keine hohen Berge mit Fels ringsum');
// (im Kinzigtal verdeckt der Schwarzwald die Alpen: Den Kamm im Süden bildet er selbst, also ohne Fels und Schnee. Bis zum
// 22.12.2026 zählte der höchste Berg der Richtung, auch ein verdeckter, und die ferne Kette trug dort Schnee)
const kt = sky(48.3, 8.2);
ok(maxIn(kt.topF, 150, 210) < 1500, `Kinzigtal: Im Süden stehen Berge mit ${maxIn(kt.topF, 150, 210).toFixed(0)} m statt des Schwarzwalds`);
for (const [name, s] of [['München', mu], ['Freiburg', fr], ['Hamburg', hh], ['Innsbruck', ib], ['Kinzigtal', kt]]) {
  for (const k of ['near', 'mid', 'far', 'wood', 'topN', 'topM', 'topF']) ok(s[k].length === 180 && s[k].every(Number.isFinite), `${name}: ${k} ungültig`);
}
ok(tSky < 40, `Horizont braucht ${tSky.toFixed(0)} ms`);

console.log(
  `Landschaft: ausgepackt in ${tLoad} ms; Wald ${(raw * 100).toFixed(1)} % (Karte ${(mask * 100).toFixed(1)} %), Siedlung ${(ur * 100).toFixed(1)} % (Karte ${(um * 100).toFixed(1)} %)`,
);
console.log(
  `Welt: ${stat.trips} Fahrten, ${stat.secs} Abschnitte, ${stat.km.toFixed(1)} km je Seite: ` +
    KINDS.map((k) => `${k} ${((stat.kinds[k] / (2 * stat.km)) * 100).toFixed(0)} %`).join(', ') +
    `; ${stat.fields} Felder (${stat.fieldKm.toFixed(1)} km, ${[...stat.crops].join(', ')}; Dreiecke quer bis ${(stat.fieldBreit ?? 0).toFixed(1)} m), ${stat.meadows} Weiden und Wiesen (${stat.meadowKm.toFixed(1)} km, ${[...stat.wiesen].join(', ')}) in ${tWorld} ms`,
);
console.log(
  `Horizont (${tSky.toFixed(1)} ms): München Süden ${(maxIn(mu.far, 150, 210) * DEG).toFixed(2)}°, Freiburg Osten ${(maxIn(fr.near, 60, 120) * DEG).toFixed(2)}°, Hamburg ${(all(hh, 'near') * DEG).toFixed(2)}°, Innsbruck ${(all(ib, 'near') * DEG).toFixed(1)}°`,
);
console.log(`${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

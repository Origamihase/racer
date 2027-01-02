// Prüfstand Dachziegel, Backsteine und Reet („Grafik weiter verbessern“, Teil 18, 23.12.2026) ohne Grafik:
// node tools/steine-test.mjs
//
// Dächer und Wände aus Backstein waren die größten glatten Flächen in den Orten. Jetzt legt der Shader Ziegel, Steine und
// Halme darauf (curve.js STEINE, citycore.js dachart und geoRaten). Gerechnet wird mit dem Text des Shaders und mit den
// Häusern, wie das Spiel sie verschmilzt:
//  1. Aus der Nähe sieht man die Steine, von weitem ist die Fläche glatt, und im Mittel ist sie aus jeder Entfernung genauso
//     hell und farbig wie vorher.
//  2. Nichts springt: Einen viertel Bildpunkt weiter ist die Farbe fast dieselbe, auch an den Fugen und von Reihe zu Reihe.
//     Sonst flimmert das Dach, sobald das Auto fährt.
//  3. Jede Reihe ist um einen halben Stein versetzt. Ziegel sind unten rund, unter ihrer Kante liegt Schatten, auf ihr Licht.
//  4. Die Reihen liegen waagerecht und sind überall gleich groß, auch 500 m vom Ursprung und an schräg stehenden Häusern. Wo
//     sich die Fläche rundet (Hausecke, Rohr auf dem First), bleibt sie glatt.
//  5. Dach und Wand tragen, was zu ihrer Farbe passt: Ziegel auf Rot, Braun und Grau, Halme auf Reet, Steine auf Backsteintönen.
//     Kupfer, Blei, Schnee, Zelte, Putz, Holz und Beton bleiben glatt. Nah und fern gilt dasselbe.
//  6. Kirchen, Tore und Türme aus Backstein tragen dieselben Steine (Bau.steine, Teil 19), auch rund um einen Turm: so
//     breit wie auf einer geraden Mauer und ohne Stelle, an der der Verband nicht aufgeht.
//  7. Mauern aus Naturstein (Teil 23, 24.12.2026): Bruchsteine sind verschieden breit und hoch, Quader fast gleich, und keine
//     senkrechte Fuge läuft durch mehrere Reihen. An den Ecken wechseln lange und kurze Eckquader, über Eck umgekehrt.
import * as THREE from 'three';
import { installDom } from './lib/fakedom.mjs';
import { rechner } from './lib/glsl.mjs';

installDom();
const { W, weich, weichheit, formWert, rundmauer, steineImViertel, verband, DACH, STOFFDACH, REETDACH, KUPPEL, BACKSTEIN, BRUCHSTEIN, QUADER, GROSS, ECKE, RINDE, NADEL, STEINE } = await import('../src/curve.js');
const { Bau, composeGeo, dachart, PAL, CITY } = await import('../src/world/kit/citycore.js');
const { backe } = await import('../src/world/kit/dorfbau.js');
const { BAUTEN } = await import('../src/world/kit/dorfbauten.js');
const { WALLS, ROOFS } = await import('../src/world/kit/steckbrief.js');
const { createFountainKit } = await import('../src/world/kit/fountains.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { places } = await import('../src/map/graph.js');
const { createTownKit } = await import('../src/world/kit/town.js');
const { HOCHHAUS_MASSE } = await import('../src/world/kit/hochhaus-liste.js');
const { createLandmarkKit } = await import('../src/world/kit/landmarks.js');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
const pct = (x) => `${(x * 100).toFixed(1)} %`;
// (eigener Zufall, damit jeder Lauf dieselben Punkte nimmt)
let keim = 4711;
const zufall = () => {
  keim = (keim * 1103515245 + 12345) % 2147483648;
  return keim / 2147483648;
};

// --- Der Shader ------------------------------------------------------------------------------------------------------------
const material = weich(W.lambert({ vertexColors: true }));
const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
material.onBeforeCompile(shader, null);
const U = { vCw: [0, 3, 0, 0] };
for (const name of ['cwRund', 'cwAus', 'cwBunt', 'cwWurf', 'cwNatur']) {
  const f = rechner(shader.fragmentShader, name);
  U[name] = (...a) => f(U, ...a);
}
const rechne = rechner(shader.fragmentShader, 'cwSteine');
const ARTEN = [
  { name: 'Ziegel', art: DACH, z: 0.35, farbe: [0.55, 0.13, 0.05], stein: STEINE.dach },
  { name: 'Backstein', art: BACKSTEIN, z: 1, farbe: [0.42, 0.11, 0.06], stein: STEINE.wand },
  ...[['Bruchstein', BRUCHSTEIN], ['Quader', QUADER], ['Bruchstein, groß', BRUCHSTEIN + GROSS], ['Quader, groß', QUADER + GROSS]]
    .map(([name, art]) => ({ name, art, z: 1, farbe: [0.36, 0.3, 0.24], stein: verband(art), natur: true })),
];
const NATUR = ARTEN.filter((a) => a.natur);
/** Farbe am Ort [quer, hoch] in Steinen, wenn ein Bildpunkt px Steine deckt. seite: 1 auf einer Wand längs z. */
const punkt = ({ art, z, farbe, stein }, ort, px, seite = 0) => {
  U.vCw = [art, 3, z, 0];
  return rechne(U, farbe, [ort[0] * stein.breit, ort[1] * stein.hoch], [px[0] * stein.breit, px[1] * stein.hoch], seite);
};

// --- 1 und 2. Hell wie vorher, ohne Sprünge --------------------------------------------------------------------------------
for (const a of ARTEN) {
  const spanne = (px, n = 4000) => {
    const [lo, hi, m] = [[9, 9, 9], [0, 0, 0], [0, 0, 0]];
    // (Rasterpunkte über 24 × 24 Steine mit etwas Zufall: Das Mittel ist damit auf ein halbes Prozent genau)
    const k = Math.round(Math.sqrt(n));
    for (let i = 0; i < k * k; i++) {
      const f = punkt(a, [((i % k) + zufall()) * (24 / k), (Math.floor(i / k) + zufall()) * (24 / k)], px);
      f.forEach((v, j) => {
        lo[j] = Math.min(lo[j], v);
        hi[j] = Math.max(hi[j], v);
        m[j] += v / k / k;
      });
    }
    return { breit: hi.map((v, j) => v - lo[j]), mittel: Math.max(...m.map((v, j) => Math.abs(v / a.farbe[j] - 1))) };
  };
  const nah = spanne([0.01, 0.01], 40000);
  ok(nah.breit[0] > 0.25 * a.farbe[0], `${a.name}: Aus der Nähe unterscheiden sich die hellsten und dunkelsten Stellen nur um ${pct(nah.breit[0] / a.farbe[0])}, das sieht man nicht`);
  let [mittel, sprung, wo, ganzNah] = [nah.mittel, 0, '', 0];
  const VIERTEL = 0.25;
  for (const px of [[0.01, 0.01], [0.05, 0.05], [0.12, 0.12], [0.2, 0.2], [0.32, 0.32], [0.42, 0.42], [0.02, 0.3], [0.3, 0.02], [0.6, 0.1]]) {
    mittel = Math.max(mittel, spanne(px, 16000).mittel);
    // An zufälligen Stellen und dicht an den Rändern der Steine und Reihen
    for (let i = 0; i < 6000; i++) {
      const ort = [zufall() * 60 - 30, zufall() * 60];
      if (i % 3 === 0) ort[1] = Math.round(ort[1]) + (zufall() - 0.5) * px[1];
      if (i % 3 === 1) ort[0] = Math.round(2 * ort[0]) / 2 + (zufall() - 0.5) * px[0];
      const f = punkt(a, ort, px);
      for (const d of [[VIERTEL * px[0], 0], [0, VIERTEL * px[1]]]) {
        const g = punkt(a, [ort[0] + d[0], ort[1] + d[1]], px);
        const s = Math.max(...f.map((v, j) => Math.abs(v - g[j]) / nah.breit[j]));
        if (px[0] === 0.01) ganzNah = Math.max(ganzNah, s);
        if (s > sprung) [sprung, wo] = [s, `${px.join(' × ')} Steine je Bildpunkt, ${d[0] ? 'quer' : 'nach oben'} bei ${ort.map((v) => v.toFixed(2)).join(' / ')}`];
      }
    }
  }
  console.log(`1. ${a.name}: im Mittel auf ${pct(mittel)} so hell wie die Fläche; einen viertel Bildpunkt weiter höchstens ${pct(sprung)} des ganzen Unterschieds (${wo}), ganz nah ${pct(ganzNah)}`);
  ok(mittel < 0.015, `${a.name}: Im Mittel ist die Fläche ${pct(mittel)} heller oder dunkler als ihre Farbe`);
  ok(sprung < 0.45, `${a.name}: Einen viertel Bildpunkt weiter springt die Farbe um ${pct(sprung)} des ganzen Unterschieds (${wo}), das flimmert in Fahrt`);
  // (100 Bildpunkte je Stein: Dort ist jede Kante breiter als ein Bildpunkt, ein Sprung mitten im Stein fällt auf)
  ok(ganzNah < 0.25, `${a.name}: Ganz nah springt die Farbe von einem viertel Bildpunkt zum nächsten um ${pct(ganzNah)}, da ist eine harte Kante`);
  const fern = Array.from({ length: 200 }, () => punkt(a, [zufall() * 60, zufall() * 60], [0.5, 0.5]));
  ok(fern.every((f) => f.every((v, j) => v === a.farbe[j])), `${a.name}: Von weitem ist die Fläche nicht glatt`);
}

// --- 3. Die Form ------------------------------------------------------------------------------------------------------------
{
  // Ein Ziegel schaut unter der Kante der nächsten Reihe noch hervor und ist dort so hell wie in seiner eigenen
  const [a] = ARTEN;
  let anders = 0;
  for (let i = 0; i < 200; i++) {
    const reihe = Math.floor(zufall() * 60);
    const quer = Math.floor(zufall() * 60) + 0.5 - 0.5 * (reihe % 2) + (zufall() - 0.5) * 0.04;
    const [eigene, naechste] = [0.95, 1.03].map((y) => punkt(a, [quer, reihe + y], [0.01, 0.01])[0]);
    if (Math.abs(eigene / naechste - 1) > 1e-3) anders++;
  }
  ok(!anders, `Ziegel: ${anders} von 200 sind unter der Kante der nächsten Reihe anders hell als in ihrer eigenen`);
}
{
  const bunt = U.cwBunt;
  U.cwBunt = () => 0;
  const px = [0.02, 0.02];
  for (const a of ARTEN.filter((x) => !x.natur)) {
    let [versetzt, neben, gerade] = [0, 0, 0];
    for (let i = 0; i < 400; i++) {
      const ort = [zufall() * 20, zufall() * 20];
      const f = punkt(a, ort, px);
      const gleich = (d) => punkt(a, [ort[0] + d[0], ort[1] + d[1]], px).every((v, j) => Math.abs(v - f[j]) < 1e-3);
      if (!gleich([0.5, 1])) versetzt++;
      if (!gleich([1, 0])) neben++;
      if (!gleich([0, 1])) gerade++;
    }
    ok(versetzt === 0 && neben === 0, `${a.name}: Die Reihen sind nicht um einen halben Stein versetzt (${versetzt} von 400 Stellen) oder die Steine nicht gleich breit (${neben})`);
    ok(gerade > 40, `${a.name}: Die Fugen laufen gerade durch alle Reihen`);
  }
  // Ziegel: die Unterkante sitzt in der Mitte tiefer als an der Fuge, darüber Licht, darunter Schatten
  const kante = (quer) => {
    const spalte = Array.from({ length: 400 }, (_, i) => punkt(ARTEN[0], [quer, 7 + i / 400], px)[0]);
    let k = 0;
    for (let i = 1; i < 400; i++) if (spalte[i] - spalte[i - 1] > spalte[k + 1] - spalte[k]) k = i - 1;
    return { hoch: k / 400, drunter: spalte[Math.max(0, k - 12)], drueber: spalte[Math.min(399, k + 12)] };
  };
  // (Reihe 7 ist um einen halben Ziegel versetzt: Ihre Fugen liegen bei 0,5)
  const [mitte, fuge] = [kante(3.0), kante(3.42)];
  ok(mitte.hoch < fuge.hoch - 0.12, `Ziegel: Die Kante liegt in der Mitte auf ${pct(mitte.hoch)} der Reihe und an der Fuge auf ${pct(fuge.hoch)}, unten sind sie nicht rund`);
  ok(fuge.drunter < 0.85 * ARTEN[0].farbe[0] && fuge.drueber > ARTEN[0].farbe[0], 'Ziegel: Unter der Kante liegt kein Schatten oder auf ihr kein Licht');
  U.cwBunt = bunt;
}

// --- 7. Naturstein ------------------------------------------------------------------------------------------------------------
// Alle Steine gleich hell, so ist dunkel überall die Fuge. Die Rüttel-Probe wiederholt beide Abschnitte einzeln.
const { cwWurf } = U;
const gleichHell = (p) => [0.5, 0.5, cwWurf(p)[2]];
for (const a of NATUR.slice(0, 2)) {
  U.cwWurf = gleichHell;
  const px = [0.01, 0.01];
  const bruch = a.art === BRUCHSTEIN;
  /** Mitten der Fugen auf einer Linie: ort(t) für t = 0 … bis. */
  const fugen = (ort, bis) => {
    const F = [];
    let von = null;
    for (let i = 0; i <= bis * 100; i++) {
      const dunkel = punkt(a, ort(i / 100), px)[1] < 0.8 * a.farbe[1];
      if (dunkel && von === null) von = i;
      if (!dunkel && von !== null) {
        F.push((von + i - 1) / 200);
        von = null;
      }
    }
    return F;
  };
  const trifft = (x, f) => f.some((v) => Math.abs(v - x) < 0.06);
  // So hoch sind die Reihen, zwischen den Fugen, die quer durchlaufen
  const lager = [];
  let von = null;
  for (let y = 0; y < 25; y += 0.01) {
    const quer = Array.from({ length: 25 }, (_, i) => punkt(a, [40.13 + 1.37 * i, 60 + y], px)[1]).filter((v) => v < 0.8 * a.farbe[1]).length > 15;
    if (quer) von ??= y;
    else if (von !== null) {
      lager.push((von + y - 0.01) / 2);
      von = null;
    }
  }
  const hoehen = lager.slice(1).map((y, i) => y - lager[i]);
  ok(lager.length > 23 && (bruch ? Math.max(...hoehen) - Math.min(...hoehen) > 0.2 : Math.max(...hoehen) - Math.min(...hoehen) < 0.05), `${a.name}: ${lager.length} Fugen laufen quer durch, die Reihen sind ${Math.min(...hoehen).toFixed(2)} bis ${Math.max(...hoehen).toFixed(2)} mal so hoch wie im Mittel`);
  // Quer durch jede Reihe, etwas über ihrer unteren Fuge
  const reihen = lager.map((y) => fugen((x) => [x, 60 + y + 0.2], 30));
  const breiten = reihen.flatMap((f) => f.slice(1).map((x, i) => x - f[i]));
  const [schmal, breit] = [Math.min(...breiten), Math.max(...breiten)];
  ok(bruch ? schmal > 0.4 && schmal < 0.75 && breit > 1.25 && breit < 1.6 : schmal > 0.86 && breit < 1.14, `${a.name}: Die Steine sind ${schmal.toFixed(2)} bis ${breit.toFixed(2)} mal so breit wie im Mittel`);
  // Kreuzfugen: Eine senkrechte Fuge trifft auf eine der Reihe darüber
  let [kreuz, drei, alle] = [0, 0, 0];
  for (let r = 0; r + 2 < reihen.length; r++) for (const x of reihen[r]) {
    alle++;
    if (trifft(x, reihen[r + 1])) kreuz++;
    if (trifft(x, reihen[r + 1]) && reihen[r + 1].some((v) => Math.abs(v - x) < 0.06 && trifft(v, reihen[r + 2]))) drei++;
  }
  ok(kreuz < 0.1 * alle && drei < 0.02 * alle, `${a.name}: ${pct(kreuz / alle)} der senkrechten Fugen laufen in die nächste Reihe weiter, ${pct(drei / alle)} durch drei Reihen`);
  console.log(`7. ${a.name}: Steine ${schmal.toFixed(2)} bis ${breit.toFixed(2)} mal so breit und ${Math.min(...hoehen).toFixed(2)} bis ${Math.max(...hoehen).toFixed(2)} mal so hoch wie im Mittel, ${pct(kreuz / alle)} Kreuzfugen`);
  U.cwWurf = cwWurf;
}
{
  U.cwWurf = gleichHell;
  // Eckquader: Von der Kante aus lang und kurz im Wechsel, auf der anderen Wand umgekehrt, dahinter eine ganze Fuge. Und sie
  // sind heller als die Mauer
  const { lang, kurz, saum } = STEINE.ecke;
  const [a] = NATUR;
  const an = (weg, reihe, seite) => punkt({ ...a, art: a.art + ECKE * Math.max(0, 1 - weg / saum) }, [200 - weg, reihe + 0.36], [0.01, 0.01], seite)[1] / a.farbe[1];
  for (const seite of [0, 1]) for (let r = 60; r < 80; r++) {
    const soll = (r + seite) % 2 ? kurz : lang;
    const weg = Array.from({ length: 300 }, (_, i) => 0.1 + i / 200);
    const von = weg.find((w) => an(w, r, seite) < 0.85);
    const dick = weg.filter((w) => Math.abs(w - soll) < 0.1 && an(w, r, seite) < 0.85).length / 200;
    ok(von < soll && von > soll - 0.05 && dick > (0.6 * STEINE.bruch.dick) / a.stein.breit, `Eckquader in Reihe ${r} auf Wand ${seite}: Seine Fuge ist ${von?.toFixed(2)} statt ${soll} Steine von der Ecke entfernt und ${dick.toFixed(3)} breit`);
  }
  const mittel = (weg) => Array.from({ length: 60 }, (_, i) => an(weg, 60 + 2 * i, 0)).reduce((x, y) => x + y) / 60;
  ok(mittel(0.4) > mittel(1.7) + 0.06, `Eckquader sind nur um ${pct(mittel(0.4) - mittel(1.7))} heller als die Mauer`);
  U.cwWurf = cwWurf;
}

// --- 4. Auf den Häusern -----------------------------------------------------------------------------------------------------
const vs = shader.vertexShader;
const von = vs.indexOf('float cwN = floor(');
const bis = vs.indexOf('}', vs.lastIndexOf('vCw.w =')) + 1;
const ecke = rechner(`varying vec4 vCw;\nvarying vec3 vCwOrt;\nvec4 k( vec3 position, vec3 objectNormal, float cwForm ) { float cwWeich; ${vs.slice(von, bis)} return vCw; }`, 'k');
const KORN = Number(/position \* ([\d.]+)/.exec(vs.slice(von, bis))[1]);
const platz = rechner(`vec2 k( vec4 vCw, vec3 vCwOrt ) { ${/vec2 cwPlatz = [^\n]*/.exec(shader.fragmentShader)[0]} return cwPlatz; }`, 'k');
/** Die Dreiecke des matten Teils: { p, n, c, v: vCw je Ecke, art, fl: Fläche, N: Normale der Ebene }. */
function* dreiecke(geo) {
  if (!geo) return;
  const { position: P, normal: N, color: C, cwForm: F } = geo.attributes;
  const I = geo.index;
  const n = I ? I.count : P.count;
  for (let t = 0; t < n; t += 3) {
    const e = [0, 1, 2].map((k) => (I ? I.getX(t + k) : t + k));
    const holt = (A) => e.map((i) => [A.getX(i), A.getY(i), A.getZ(i)]);
    const p = holt(P);
    const [a, b] = [1, 2].map((k) => p[k].map((v, j) => v - p[0][j]));
    const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...q);
    if (l < 1e-9) continue;
    yield { p, n: holt(N), c: holt(C), f: e.map((i) => F.getX(i)), art: weichheit(F.getX(e[0])), fl: l / 2, N: q.map((v) => v / l) };
  }
}
/** Sieht man auf diesem Dreieck Steine (wie der Shader entscheidet)? */
const steht = (d) => d.N[1] < 0.02 && d.N[1] > -0.02;
const schraeg = (d) => d.N[1] > 0.08 && d.N[1] < 0.98;

/** Wie viel sich der Wert v (je Ecke) auf dem Dreieck p höchstens je Meter ändert. */
const gefaelle = (p, v) => {
  const [a, b] = [1, 2].map((k) => p[k].map((x, j) => x - p[0][j]));
  const [aa, bb, ab] = [[a, a], [b, b], [a, b]].map(([x, y]) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2]);
  const [s, t] = [(v[1] - v[0]) * bb - (v[2] - v[0]) * ab, (v[2] - v[0]) * aa - (v[1] - v[0]) * ab];
  return Math.hypot(...a.map((x, j) => s * x + t * b[j])) / (aa * bb - ab * ab);
};

const town = createTownKit(W);
const HAEUSER = town.list().filter((n) => ['village', 'shop', 'town', 'city'].includes(town.geo(n)?.info.kind));
{
  const [rot, dach] = [WALLS.backstein[0], ROOFS.ziegel];
  const muster = ['villageHouse1@brick', 'townRow1@brick', 'townRow2@dutch', 'shopBakery@brick', 'villageHouse1', 'townRow1'].filter((n) => HAEUSER.includes(n));
  const namen = muster.length > 2 ? muster : HAEUSER.filter((_, i) => i % 60 === 0);
  let [n, schief, waagerecht, glatt, rund, eben] = [0, 0, 0, 0, 0, 0];
  for (const [i, name] of namen.entries()) {
    const g = town.geo(name);
    const { matte } = composeGeo([{ g, x: 480 - 60 * i, y: 0.15, z: -470 + 41 * i, ry: [0, Math.PI / 2, 0.7, 2.31][i % 4], tint: rot, roof: dach }]);
    for (const d of dreiecke(matte)) {
      if (d.art !== DACH && d.art !== BACKSTEIN) continue;
      if (!(d.art === DACH ? schraeg(d) : steht(d))) continue;
      const v = d.p.map((p, k) => ecke({ vCw: null, vCwOrt: null }, p, d.n[k], d.f[k]));
      const gleich = d.n.every((m) => m.every((x, j) => Math.abs(x - d.n[0][j]) < 1e-6));
      // Ort auf der Fläche wie im Shader (WEICH_FUSS): quer und nach oben
      const ort = v.map((c, k) => platz({}, c, d.p[k].map((x) => x * KORN)));
      if (!gleich) {
        // gerundet: Quer oder nach oben läuft der Ort so schnell, dass schon ein Bildpunkt von 1 cm mehrere Steine deckt
        rund += d.fl;
        const S = d.art === DACH ? STEINE.dach : STEINE.wand;
        const zug = Math.max(gefaelle(d.p, ort.map((o) => o[0] / S.breit)), gefaelle(d.p, ort.map((o) => o[1] / S.hoch)));
        if (zug * 0.01 < 1 / STEINE.weg) glatt += d.fl;
        continue;
      }
      n++;
      eben += d.fl;
      const l = Math.hypot(d.N[0], d.N[2]);
      const quer = [d.N[2] / l, 0, -d.N[0] / l];
      const hinauf = [-d.N[0] * d.N[1] / l, l, -d.N[2] * d.N[1] / l];
      for (const k of [1, 2]) {
        const weg = d.p[k].map((x, j) => x - d.p[0][j]);
        const soll = [quer, hinauf].map((r) => r.reduce((s, x, j) => s + x * weg[j], 0));
        schief = Math.max(schief, Math.abs(ort[k][0] - ort[0][0] - soll[0]));
        waagerecht = Math.max(waagerecht, Math.abs(ort[k][1] - ort[0][1] - soll[1]));
      }
    }
  }
  console.log(`4. ${namen.length} Häuser bis 670 m vom Ursprung: ${n} Dreiecke mit Steinen, quer auf ${(schief * 1000).toFixed(1)} mm, nach oben auf ${(waagerecht * 1000).toFixed(1)} mm genau; gerundet ${pct(rund / (rund + eben))} der Fläche`);
  ok(n > 200, `Nur ${n} Dreiecke tragen Steine`);
  ok(schief < 0.01, `Quer über eine Fläche läuft der Ort ${(schief * 1000).toFixed(0)} mm falsch, die Steine wären schief oder verschieden breit`);
  ok(waagerecht < 0.02, `Nach oben läuft der Ort ${(waagerecht * 1000).toFixed(0)} mm falsch, die Reihen lägen nicht waagerecht`);
  ok(rund / (rund + eben) < 0.06 && glatt / Math.max(rund, 1e-9) < 0.1, `Gerundete Flächen: ${pct(rund / (rund + eben))} der Wände und Dächer, davon tragen ${pct(glatt / rund)} trotzdem Steine, dort sind sie verzerrt`);
  ok(KORN > 0, 'Der Shader kennt den Ort im Modell nicht');
}

// --- 5. Wer trägt was? ------------------------------------------------------------------------------------------------------
const NAMEN = { 0: 'nichts', [DACH]: 'Ziegel', [RINDE]: 'Halme', [BACKSTEIN]: 'Steine' };
{
  const soll = { kupfer: 0, reet: RINDE };
  for (const [name, hex] of Object.entries(ROOFS)) ok(dachart(hex) === (soll[name] ?? DACH), `Dachfarbe ${name}: trägt ${NAMEN[dachart(hex)]} statt ${NAMEN[soll[name] ?? DACH]}`);
  for (const hex of [...PAL.roof, CITY.slate, CITY.slateDark]) ok(dachart(hex) === DACH, `Dach 0x${hex.toString(16)} trägt ${NAMEN[dachart(hex)]} statt Ziegel`);
  for (const hex of [CITY.copper, CITY.gold, PAL.patina, PAL.awning[1], PAL.awning[2], PAL.awning[3], PAL.concrete, PAL.chalk, 0xffffff]) ok(dachart(hex) === 0, `Dach 0x${hex.toString(16)} trägt ${NAMEN[dachart(hex)]}, es ist aus Metall, Stein, Schnee oder Stoff`);
}
{
  // Jedes Haus: Wand und Dach in jeder Farbe, die ein Ort ihnen geben kann
  const anteil = (teil, art) => {
    let [mit, alle] = [0, 0];
    for (const d of dreiecke(teil)) {
      alle += d.fl;
      if (d.art === art) mit += d.fl;
    }
    return alle ? mit / alle : null;
  };
  // Hochhäuser haben eigene Farben. Klinker und der Turm mit Kupferdach tragen in jeder davon Steine.
  // Auch bei einer roten Prüffarbe bleiben die anderen Türme glatt, etwa das runde Bürohaus in Tokio.
  const klinker = new Set(['hochKlinker', 'hochKupfer']);
  for (const name of klinker) ok(HOCHHAUS_MASSE[name], `${name} fehlt in der Liste der Hochhäuser`);
  for (const name of Object.keys(HOCHHAUS_MASSE)) for (const fern of [false, true]) {
    const { info, tint } = town.geo(name, fern);
    const wie = `${name} (${fern ? 'fern' : 'nah'})`;
    ok(tint && info.tints?.length >= 2, `${wie}: Wand oder Farbpalette fehlt`);
    ok(info.material === true && info.backstein === klinker.has(name), `${wie}: Baustoff fehlt oder ist falsch`);
    for (const farbe of info.tints) {
      const flaeche = anteil(composeGeo([{ g: { tint, info }, tint: farbe }]).matte, BACKSTEIN);
      ok(klinker.has(name) ? flaeche > 0.95 : flaeche === 0, `${wie}: In 0x${farbe.toString(16)} sind ${pct(flaeche)} der Wand aus Backstein`);
    }
  }
  const zahl = { stein: 0, nie: 0, dach: 0, bunt: 0 };
  for (const name of HAEUSER) for (const fern of [false, true]) {
    const g = town.geo(name, fern);
    if (!g) continue;
    const { info } = g;
    const wie = `${name}${fern ? ' (fern)' : ''}`;
    if (g.tint) {
      const an = (tint) => anteil(composeGeo([{ g: { tint: g.tint, info }, tint }]).matte, BACKSTEIN);
      const [rot, putz] = [an(WALLS.klinker[1]), an(WALLS.creme[0])];
      const immer = info.backstein === true;
      const nie = info.backstein === false;
      ok(nie ? rot === 0 : rot > 0.95, `${wie}: In Klinker tragen ${pct(rot)} der Wand Steine${nie ? ', sie ist aus Holz oder Beton' : ''}`);
      ok(immer ? putz > 0.95 : putz === 0, `${wie}: In Creme tragen ${pct(putz)} der Wand Steine`);
      if (nie) zahl.nie++;
      else zahl.stein++;
    }
    if (g.roof) {
      const an = (roof, art) => anteil(composeGeo([{ g: { roof: g.roof, info }, roof }]).matte, art);
      const [ziegel, kupfer, reet] = [an(ROOFS.ziegel, DACH), an(ROOFS.kupfer, info.glatt ? 0 : STOFFDACH), an(ROOFS.reet, REETDACH)];
      // (info.glatt: Was sonst das Dach ist, sind hier die bunten Balkone und Bänder eines flachen Hauses der Vorstadt,
      // siedlung.js. Auf ihnen liegen keine Ziegel und kein Reet, und ein schräges Dach darf ein solches Haus nicht haben)
      const da = info.glatt ? 0 : 1;
      ok(ziegel === da && kupfer === 1 && reet === da, `${wie}: Ziegel auf ${pct(ziegel)}, glattes Kupfer auf ${pct(kupfer)}, Halme auf ${pct(reet)} des Dachs statt ${da ? 'überall' : 'nirgends'}`);
      ok(da || !info.rh, `${wie}: hat ein schräges Dach, trägt aber nie Ziegel (info.glatt)`);
      zahl[da ? 'dach' : 'bunt']++;
    }
  }
  console.log(`5. ${zahl.stein} Hausformen tragen Steine, wenn der Ort sie in Backstein färbt, ${zahl.nie} aus Holz oder Beton nie; ${zahl.dach} Dächer nach ihrer Farbe, ${zahl.bunt} Häuser mit bunten Balkonen ohne Ziegel`);
  ok(zahl.stein > 400 && zahl.nie > 40 && zahl.dach > 400, `Zu wenige Häuser geprüft: ${JSON.stringify(zahl)}`);
}
{
  // Feste Dächer der Bauwerke: Was Ziegel trägt, ist weder grün noch gelb noch weiß, und nah und fern gilt dasselbe
  const messen = (g) => {
    let [ziegel, falsch] = [0, 0];
    for (const d of dreiecke(g?.fixed)) {
      if (d.art !== DACH || !schraeg(d)) continue;
      ziegel += d.fl;
      const [r, gr, b] = [0, 1, 2].map((j) => (d.c[0][j] + d.c[1][j] + d.c[2][j]) / 3);
      if ((gr > 1.05 * r && gr > 1.05 * b) || Math.min(r, gr, b) > 0.5 || (gr > 0.62 * r && b < 0.35 * gr)) falsch += d.fl;
    }
    return { ziegel, falsch };
  };
  const kit = createLandmarkKit(W);
  // Auf dem Rathaus und den beiden Eckpavillons lag im Winter kein Schnee.
  // Nur die geneigten großen Flächen messen, ohne Schmuck und Laterne.
  for (const fern of [false, true]) {
    const pruefe = (name, teil, passt, min, art = STOFFDACH, neigung = schraeg) => {
      const flaechen = [...dreiecke(kit.geo(name, fern).fixed)].filter(d => neigung(d) && d.fl > 1 && passt(d.p));
      const m2 = flaechen.reduce((summe, d) => summe + d.fl, 0);
      ok(m2 > min && flaechen.every(d => d.f.every(f => weichheit(f) === art)), name + (fern ? ' fern' : ' nah') + ': ' + teil + ' ohne Schneefläche');
    };
    pruefe('schloss', 'Mansarddächer', p => p.every(([, y]) => y >= 14), 1980);
    // Die 22 Gauben (je 1,70 m im Quadrat) stehen nur in der Nahansicht auf dem Schloss.
    if (!fern) pruefe('schloss', 'Gaubendächer', p => p.every(([, y]) => y > 16), 63, STOFFDACH,
      d => d.N[1] > 0.99 && Math.abs(d.fl - 1.7 * 1.7 / 2) < 0.0001);
    // Das Dach des Stadions steigt auf 18 m nur 2,4 m an. Die Oberseite liegt über
    // der normalen Grenze für Dachschrägen. Unterseite und Ränge bleiben frei.
    pruefe('stadion', 'Dachring', p => p.some(([, y]) => y === 25) && p.some(([, y]) => y > 27.39), 7200, STOFFDACH, d => d.N[1] > 0.98);
    // Die Zickzackmuster in Wien und Basel werden Feld für Feld gezeichnet.
    // Auch frei geformte Dächer aus Dreiecken oder Prismen brauchen die Schneeschicht.
    // In Wien stehen auch die Spitzen der beiden Heidentürme in diesem Bereich.
    // Nur den beiden Dachschrägen vom 35,96 m hohen First bis zur Traufe folgen.
    pruefe('stephansdom', 'Zickzackdach', p => p.every(([, y, z]) => y >= 14.87 && Math.abs(y - 35.96 + Math.abs(z + 24.8) * (34 / 17.6)) < 0.01), 2500);
    pruefe('baslerMuenster', 'Zickzackdach', p => p.every(([x, y, z]) => Math.abs(x) < 10.61 && y >= 19.49 && y < 29 && z < -47.7), 1000);
    pruefe('elbphilharmonie', 'Wellendach', p => p.every(([, y]) => y > 67.9), 1200);
    pruefe('flughafen', 'Halle', p => p.every(([x, y]) => x < 27 && y >= 11 && y < 15), 850);
    // Die Werkshalle mit Sheddach stand bis Runde 11 auch in Alsdorf. Hennigsdorf hat dieselbe.
    pruefe('platz-Hennigsdorf', 'Sheddach', p => p.every(([x, y]) => x > -10.6 && x < 7.6 && y > 12.5 && y < 14.9), 170);
    pruefe('bremerRathaus', 'Kupferdach', p => p.every(([, y, z]) => y >= 15 && z <= -11) && p.some(([, y]) => y > 24), 1100);
    pruefe('kurhaus', 'Dach über den Säulen', p => p.every(([x, y, z]) => Math.abs(x) < 10.24 && y > 12.82 && y < 17.01 && z > -6.46), 105);
    pruefe('kurhaus', 'Eckpavillons', p => p.every(([x, y]) => Math.abs(x) > 28 && y > 11), 270);
    pruefe('kurhaus', 'Kuppel', p => p.every(([, y]) => y > 17.5 && y < 22.8), 225, KUPPEL);
    // An der Wasserburg, den Seitenschiffen und an den Turmhauben kommen die
    // Flächen direkt aus dem Modell. Der gemeinsame Dachbau erreicht sie nicht.
    pruefe('platz-Erlensee', 'Wasserburg', p => p.every(([x, y]) => x > 2 && y > 7.2 && y < 12.1), 110);
    pruefe('freiburgerMuenster', 'Seitenschiffe', p => p.every(([x, y]) => Math.abs(x) > 6 && y > 11 && y < 17), 650);
    pruefe('magdeburgerDom', 'Seitenschiffe', p => p.every(([x, y]) => Math.abs(x) > 5.85 && y > 16 && y < 21), 840);
    // Über den Südflügeln stehen zwei steile Kupferdächer mit einer Laterne.
    // Auf ihnen liegt Schnee wie auf einem Dach, auf der Kuppel nur auf der Rundung oben.
    pruefe('neuesRathaus', 'Hauptkuppel', p => p.every(([x, y]) => Math.abs(x) < 9 && y > 41 && y < 58), 470, KUPPEL);
    for (const seite of [-1, 1]) {
      const turm = seite < 0 ? 'linker Südturm' : 'rechter Südturm';
      pruefe('neuesRathaus', turm, p => p.every(([x, y]) => x * seite > 27 && y > 35.55 && y < 41.63), 95);
      pruefe('neuesRathaus', turm + ', Laterne', p => p.every(([x, y]) => x * seite > 28 && y > 45.28 && y < 47.82), 15);
    }
    pruefe('frauenkirche', 'Hauben', p => p.every(([, y]) => y > 65 && y < 80), 420, KUPPEL);
    pruefe('fuldaerDom', 'Vierung', p => p.every(([x, y]) => Math.abs(x) < 9.1 && y > 34 && y < 45), 140, KUPPEL);
    // Zwei Dächer, denen die Kennung fehlte (Codex, 30.12.2026): die mit Kupfer gedeckte Kante am Münster und die sehr steilen
    // Schieferspitzen von St. Severi. bergschnee sieht beide nicht, das eine ist zu klein, das andere nicht grün.
    pruefe('hinten-Verwaltungsgemeinschaft Bad Mergentheim', 'Kupferkante', p => p.every(([x, y]) => x < -17 && y > 16), 7);
    pruefe('platz-Erfurt', 'Spitzen der Severikirche', p => p.every(([, y]) => y > 20.9) && p.some(([, y]) => y > 30), 135, DACH);
    // Die echten Bauwerke hinter ihrem Brunnen hatten lange glatte Dächer neben den Ziegeln der Nachbarhäuser (30.12.2026):
    // Rot, Braun und dunkles Grau tragen jetzt Steine (gedeckt, citycore.js), Kupfer, Blei und Zink bleiben glatt.
    for (const [ort, m2] of [['Ravensburg', 520], ['Hameln', 900], ['Cochem', 850], ['Lüneburg', 500], ['Eisenach', 700], ['Worms', 550], ['Speyer', 0], ['Helsinki', 0], ['Rotterdam', 0], ['Monaco', 100]]) {
      const summe = art => [...dreiecke(kit.geo('platz-' + ort, fern).fixed)].reduce((a, d) => a + (d.art === art && schraeg(d) ? d.fl : 0), 0);
      const [ziegel, glatt] = [summe(DACH), summe(STOFFDACH)];
      ok(m2 ? ziegel > m2 : ziegel === 0 && glatt > 300, `platz-${ort}${fern ? ' fern' : ' nah'}: ${ziegel.toFixed(0)} m² Dach mit Ziegeln oder Schiefer, ${glatt.toFixed(0)} m² glatt`);
    }
    pruefe('wasserturmMannheim', 'Kuppeldach', p => p.every(([, y]) => y > 38.7 && y < 47), 300, KUPPEL);
  }
  let [mit, bunt, anders] = [0, [], []];
  for (const name of kit.list()) {
    const [nah, fern] = [messen(kit.geo(name)), messen(kit.geo(name, true))];
    if (nah.ziegel > 1) mit++;
    if (nah.falsch + fern.falsch > 0) bunt.push(name);
    // (gemessen an seiner Grundfläche: In der Skyline von Frankfurt fehlt fern das Dach eines einzigen Hauses)
    const { w = 10, d = 10 } = kit.geo(name).info;
    if (Math.abs(nah.ziegel - fern.ziegel) > Math.max(0.35 * Math.max(nah.ziegel, fern.ziegel), 0.02 * w * d)) anders.push(`${name} (${nah.ziegel.toFixed(0)} und ${fern.ziegel.toFixed(0)} m²)`);
  }
  console.log(`5. ${mit} von ${kit.list().length} Bauwerken haben ein Dach aus Ziegeln oder Schiefer`);
  ok(mit > 60, `Nur ${mit} Bauwerke haben ein Dach aus Ziegeln`);
  ok(!bunt.length, `Ziegel auf grünen, gelben oder weißen Dächern: ${bunt.slice(0, 8).join(', ')}`);
  ok(!anders.length, `Nah und fern verschieden viel Ziegeldach: ${anders.slice(0, 8).join(', ')}`);
}
{
  // Blei und Stoff tragen Schnee, aber keine Ziegel. Nur glatte Dächer haben die drei Bänder.
  const dach = (col, o) => {
    const b = new Bau();
    b.gable(0, 3, 0, 8, 6, 3, col, o);
    b.hip(20, 3, 0, 8, 6, 3, col, o);
    // (ohne das Rohr auf dem First, seine Normalen sind rund)
    const eben = (d) => Math.max(...d.n.flat().map((x, j) => Math.abs(x - d.n[0][j % 3]))) < 1e-3;
    const teile = [...dreiecke(b.F.geometry())].filter((d) => schraeg(d) && d.fl > 0.1 && eben(d));
    return { arten: [...new Set(teile.map((d) => d.art))].join(), n: teile.length };
  };
  const [ziegel, blei, kupfer] = [dach(PAL.roof[0]), dach(PAL.roof[0], { glatt: true }), dach(CITY.copper)];
  ok(ziegel.arten === String(DACH) && blei.arten === String(STOFFDACH) && kupfer.arten === String(STOFFDACH), `Satteldach und Walmdach: Ziegel ${ziegel.arten}, glatt ${blei.arten}, Kupfer ${kupfer.arten}`);
  ok(kupfer.n === ziegel.n + 12 && blei.n === kupfer.n, `Unter den Ziegeln liegen noch Bänder (${ziegel.n} Dreiecke, glatt ${kupfer.n})`);
}

// Der äußere Baustein kann bereits Ziegel oder Gras vorgeben. Die Schneedecke
// darf im Sommer weder die Turmgiebel noch das Dach des Speichers glätten.
for (const [name, ab, soll] of [
  ['feldsteinkirche', 9.8, DACH], ['kaesbissen', 13.2, DACH],
  ['treppengiebel', 10.6, DACH], ['friesenkirche', 13.2, DACH], ['stabbur', 4.9, NADEL],
]) {
  const { baue, dach } = BAUTEN[name];
  for (const stufe of [0, 1, 2]) {
    const teile = [...dreiecke(backe(baue, dach, stufe))].filter((d) =>
      schraeg(d) && d.fl > 1 && d.p.every(([x, y]) => y > ab && (name === 'stabbur' || x < -4)));
    const m2 = teile.reduce((summe, d) => summe + d.fl, 0);
    ok(m2 > 50 && teile.every((d) => d.f.every((f) => weichheit(f) === soll)), name + ' Stufe ' + stufe + ' verliert den Dachbelag');
  }
}
{
  // Die Stirnflächen der drei Bänder am gemauerten Giebel bleiben aus Backstein.
  const b = new Bau();
  b.mauerwerk([PAL.roof[0]], () => b.gable(0, 3, 0, 8, 6, 3, PAL.roof[0]));
  const stirn = [...dreiecke(b.F.geometry())].filter((d) => steht(d) && d.p.every(([, y]) => y > 5.9));
  ok(stirn.length > 0 && stirn.every((d) => d.art === BACKSTEIN), 'Der gemauerte Giebel verliert die Backsteine am First');
}

// Kleine Türme und Brunnendächer (#533). Die Farbe einiger Ecktürme steht
// erst beim Zusammenfügen fest. Deshalb am fertigen Haus messen.
{
  const k = createFountainKit(W);
  const pruefe = (name, geo, art, min, ort, neigung = schraeg) => {
    const stuecke = [...dreiecke(geo)].filter(d => neigung(d) && d.p.every(ort));
    const a = stuecke.reduce((summe, d) => summe + d.fl, 0);
    ok(a > min && stuecke.every(d => d.f.every(f => weichheit(f) === art)), name + ' ohne passenden Dachbelag (' + a.toFixed(2) + ' m²)');
  };
  for (const fern of [false, true]) {
    const stufe = fern ? ' fern' : ' nah';
    const haus = (name, roof = ROOFS.ziegel) => composeGeo([{ g: town.geo(name, fern), roof }]).matte;
    const turm = (name, x, y, art, roof) => pruefe(name + stufe, haus(name, roof), art, 8,
      ([u, v, w]) => v >= y - 0.001 && Math.hypot(u - x, w + 1.085) < 2.1, d => schraeg(d) && d.fl > 0.08);
    for (const [farbe, art] of [[ROOFS.ziegel, DACH], [ROOFS.kupfer, STOFFDACH], [ROOFS.reet, REETDACH]]) {
      turm('shopBakery@gruenderzeit-gross-eckr', 4.715, 21.12, art, farbe);
    }
    turm('shopPharmacy@brick-gross-eckr', 5.515, 23.77, STOFFDACH);
    turm('shopBakery@haussmann-gross-eckr', 4.565, 23.37, KUPPEL);
    turm('shopPharmacy@gruenderzeit-gross-eckr', 5.875, 21.12, KUPPEL);
    pruefe('Wassertank' + stufe, haus('shopBakery@american-gross'), STOFFDACH, 9, ([, y]) => y > 41.3);
    pruefe('Apsis' + stufe, haus('townChurch'), STOFFDACH, 32, ([, y, z]) => z < -29.79 && y > 9.39);
    pruefe('Rathaus' + stufe, haus('townHall'), KUPPEL, 7, ([, y]) => y >= 17.29 && y < 19.91, d => schraeg(d) && d.fl > 0.02);
    pruefe('Speicherturm' + stufe, haus('speicher1'), STOFFDACH, 5, ([x, y, z]) => Math.hypot(x - 7.2, z + 0.8) < 1 && y > 22.39 && y < 24.49);
    pruefe('Stadttor' + stufe, haus('cityGate'), STOFFDACH, 32, ([x, y]) => Math.abs(x) > 4.8 && y >= 14.29 && y < 16.91);
    pruefe('Konchen' + stufe, haus('uferMartin'), STOFFDACH, 300, ([, y]) => y >= 17 && y <= 22.41, d => schraeg(d) && d.p.some(([, y]) => y === 17));
    pruefe('Martinskirche' + stufe, haus('uferMartin'), STOFFDACH, 510, ([, y]) => y > 47.69 && y < 75.21, d => schraeg(d) && d.fl > 2);
    pruefe('Domturm' + stufe, haus('uferDomturm'), KUPPEL, 300, ([, y]) => y >= 67.5 && y <= 82.71);
    pruefe('Laterne' + stufe, haus('uferDomturm'), STOFFDACH, 35, ([, y]) => y > 88.19 && y < 94.76);
    // (Der Siegfriedbrunnen in Worms und der Kochbrunnen in Wiesbaden haben nach den Fotos kein Dach.)
    for (const [name, unten, oben, art] of [
      ['Bad Vilbel', 4.38, 5.1, KUPPEL], ['Bad Homburg vor der Höhe', 4.09, 4.76, KUPPEL],
      ['Bad Godesberg', 2.64, 3.32, DACH], ['Davos', 2.97, 4.18, DACH], ['Volkmarsen', 2.59, 4.48, DACH],
      ['Horn-Bad Meinberg', 3.0, 3.44, STOFFDACH], ['Königsbrunn', 2.69, 4.1, DACH], ['Krausnick', 2.2235, 3.011, REETDACH],
    ]) {
      const gruppe = k.forPlace(passOf(places.find(p => p.key === name)), name, 0);
      const geo = k.geo(gruppe.userData.info.def, fern).fixed;
      const min = name === 'Krausnick' ? 1 : 2.5;
      pruefe(name + stufe, geo, art, min, ([, y]) => y >= unten - 0.001 && y <= oben + 0.001, d => d.N[1] > 0.26 && d.p.some(([, y]) => Math.abs(y - unten) < 0.001 || Math.abs(y - oben) < 0.001));
      gruppe.userData.unref();
    }
  }
  const { baue, dach } = BAUTEN.redbarn;
  for (const stufe of [0, 1, 2]) pruefe('Silo ' + stufe, backe(baue, dach, stufe), KUPPEL, 12, ([, y]) => y >= 13.5);
}

// Dorfhäuser bekommen ihre endgültige Dachfarbe erst beim Zusammenfügen in backe().
for (const stufe of [0, 1, 2]) for (const [farbe, soll] of [[ROOFS.kupfer, STOFFDACH], [0xffffff, STOFFDACH], [ROOFS.ziegel, DACH], [ROOFS.reet, REETDACH]]) {
  const geo = backe(b => b.hip(0, 4, 0, 8, 6, 3, 0xffffff, { part: b.R }), farbe, stufe);
  const flaechen = [...dreiecke(geo)].filter(schraeg);
  ok(flaechen.length >= 4 && flaechen.every(d => d.art === soll), 'Dorf, Stufe ' + stufe + ': falscher Belag für ' + farbe);
}

// --- 6. Bauwerke aus Backstein und Naturstein ----------------------------------------------------------------------------------
const ARTEN6 = [
  { name: 'Backstein', arten: [BACKSTEIN], steil: 0.11, viele: 50, rund: 200 },
  { name: 'Bruchstein', arten: [BRUCHSTEIN, BRUCHSTEIN + GROSS], steil: 0.46, viele: 45, rund: 200 },
  { name: 'Quader', arten: [QUADER, QUADER + GROSS], steil: 0.46, viele: 15, rund: 100 },
];
/** Die Art einer Mauer mit der Weichheit w (Bruchstein trägt an der Ecke bis zu ECKE mehr). */
const artVon = (w) => (w < BACKSTEIN - 0.005 || w > QUADER + GROSS + 0.005 ? null : [BACKSTEIN, BRUCHSTEIN, QUADER, BRUCHSTEIN + GROSS, QUADER + GROSS].findLast((a) => a < w + 0.002));
{
  const quer = (d) => d.p.map((p, k) => ecke({ vCw: null, vCwOrt: null }, p, d.n[k], d.f[k])[3]);
  // Ein runder Turm, einmal ringsum: Am Winkel gemessen läuft der Ort so weit wie der Bogen. Er kehrt nur vorn und hinten
  // um (Naturstein: links und rechts), genau in der Mitte zwischen zwei Steinen oder an einer Fuge, dort geht der Verband also auf.
  for (const { name, arten } of ARTEN6) for (const art of arten) for (const r of [0.4, 1.7, 4.2, 6.8, 13.9]) {
    const wert = formWert(2, rundmauer(r, art));
    const STEIN = verband(art).breit;
    const an = (w) => ecke({ vCw: null, vCwOrt: null }, [r * Math.sin(w), 1, r * Math.cos(w)], [Math.sin(w), 0, Math.cos(w)], wert)[3];
    let [breite, kehrt] = [0, 0];
    for (let g = 0; g < 360; g += 2) {
      const [a, b] = [g, g + 2].map((x) => an((x * Math.PI) / 180));
      const weg = Math.abs(b - a) / ((2 * Math.PI) / 180) / r;
      if (weg < 1e-6) kehrt++;
      breite = Math.max(breite, Math.abs(weg - 1));
    }
    const viertel = Math.abs(an(0) - an(Math.PI / 2)) / STEIN;
    const wie = `${name}, Turm mit ${r} m Halbmesser`;
    // (ein Türmchen hat wenigstens einen Stein je Viertel, dort sind große Steine entsprechend schmaler)
    ok(!kehrt && (viertel < 1.5 || breite <= 0.5 * STEIN / ((Math.PI / 2) * r) + 0.02), `${wie}: Die Steine sind bis zu ${pct(breite)} breiter oder schmaler als auf einer Mauer`);
    ok(Math.abs(viertel - Math.round(viertel)) < 1e-3 && viertel > 0.9 && Math.round(viertel) === steineImViertel(wert), `${wie}: Ein Viertel hat ${viertel.toFixed(3)} Steine, der Verband geht nicht auf`);
    ok(weichheit(wert) === art && weichheit(formWert(2, rundmauer(r, art), true)) === art, `${wie}: Seine Wand zählt nicht als ${name}`);
    // (kein Stein aus der Natur gleicht dem anderen: Vorn fiele auf, dass links und rechts dieselben liegen)
    ok(name === 'Backstein' || Math.abs(an(0.4) - an(-0.4)) > 0.4 * STEIN, `${wie}: Die Steine spiegeln sich vorn in der Mitte`);
  }
  const kit = createLandmarkKit(W);
  for (const { name: stein, arten, steil, viele, rund: runde } of ARTEN6) {
    // So steil muss eine Wand stehen, damit der Shader Steine auf sie legt (vCw.z)
    const a = ARTEN.find((x) => x.art === arten[0]);
    const legt = (z) => Array.from({ length: 40 }, (_, i) => punkt({ ...a, z }, [i / 40, i / 7], [0.01, 0.01])).some((f) => f[0] !== a.farbe[0]);
    const STEIL = Array.from({ length: 101 }, (_, i) => i / 100).find(legt);
    const summe = { mit: 0, eben: 0, rund: 0, ecken: 0 };
    const [bunt, anders, schief, enger, umkehr, liegt, leer, streifen] = [[], [], [], [], [], [], [], []];
    const messen = (name, fern) => {
      let [mauer, falsch, querAb, rundAb, still, flach, ohne, eckAb] = [0, 0, 0, 0, 0, 0, 0, 0];
      for (const d of dreiecke(kit.geo(name, fern)?.fixed)) {
        const art = artVon(d.art);
        if (!arten.includes(art)) continue;
        mauer += d.fl;
        // (eine geschwungene Wand wie in Laboe bekommt ihre Normalen fast waagerecht mit, citycore.js schwung: Dort liegen die
        // Schichten auch auf Backstein richtig, solange sie sich höchstens 59 Grad zurücklehnt wie der Fuß dort)
        const schwung = d.n.every((n) => Math.abs(n[1]) < 0.1);
        if (Math.abs(d.N[1]) > (schwung ? Math.max(steil, 0.86) : steil)) flach += d.fl;
        if (d.n.some((n) => 1 - Math.max(n[1], 0) < STEIL)) ohne += d.fl;
        const [r, g, b] = [0, 1, 2].map((j) => d.c[0][j] + d.c[1][j] + d.c[2][j]);
        if (stein === 'Backstein' && (r < 1.4 * g || g < 1.1 * b)) falsch += d.fl;
        const w = quer(d);
        // (runde Wände haben ihr eigenes Kennzeichen, rundmauer: so viele Steine auf ein Viertel)
        const viertel = steineImViertel(d.f[0]);
        const rund = viertel > 0;
        const STEIN = verband(art).breit;
        const eck = d.f.map((f) => weichheit(f) - art);
        for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
          // Weg entlang der Wand (lehnt sie sich zurück, rückt eine Ecke auch nach innen), um einen Turm herum der Bogen
          const [h, k] = [d.n[i], d.n[j]].map((n) => [n[0] / Math.hypot(n[0], n[2]), n[2] / Math.hypot(n[0], n[2])]);
          const m = Math.hypot(h[0] + k[0], h[1] + k[1]);
          const sehne = Math.abs((d.p[i][0] - d.p[j][0]) * (h[1] + k[1]) - (d.p[i][2] - d.p[j][2]) * (h[0] + k[0])) / m;
          const winkel = Math.acos(Math.min(1, h[0] * k[0] + h[1] * k[1]));
          const ort = Math.abs(w[i] - w[j]);
          summe[rund ? 'rund' : 'eben']++;
          if (!rund) querAb = Math.max(querAb, Math.abs(ort - sehne));
          else if (winkel > 0.01) {
            // So viele Steine passen hier auf ein Viertel. Gerundet wird auf ganze, und nach oben darf ein Turm schmaler werden
            const passen = (sehne / 2 / Math.sin(winkel / 2)) * (Math.PI / 2 / STEIN);
            rundAb = Math.max(rundAb, passen > viertel ? (passen - 0.5) / viertel - 1 : 1 - passen / (viertel - 0.5));
            // Dazwischen läuft der Ort so weit wie der Winkel. Kehrt er auf der Kante um, fehlt ein Stück
            still = Math.max(still, Math.abs(ort - (viertel * STEIN * winkel) / (Math.PI / 2)));
          }
          // Streifen für die Eckquader: So breit wie ihr Saum, dann ist auch jeder so lang wie er soll
          if (Math.abs(eck[i] - eck[j]) > 1e-6) {
            summe.ecken++;
            eckAb = Math.max(eckAb, Math.abs(sehne / (STEINE.ecke.saum * STEIN) - Math.abs(eck[i] - eck[j]) / ECKE));
          }
        }
      }
      const wie = `${name}${fern ? ' (fern)' : ''}`;
      if (falsch) bunt.push(wie);
      if (querAb > 0.02) schief.push(`${wie} ${querAb.toFixed(2)} m`);
      if (rundAb > 0.2) enger.push(`${wie} ${pct(rundAb)}`);
      if (still > 0.02) umkehr.push(`${wie} ${still.toFixed(2)} m`);
      if (flach) liegt.push(wie);
      if (ohne > 0.05 * mauer) leer.push(`${wie} ${pct(ohne / mauer)}`);
      if (eckAb > 0.02) streifen.push(`${wie} ${pct(eckAb)}`);
      return mauer;
    };
    for (const name of kit.list()) {
      const { info } = kit.geo(name);
      const [nah, fern] = [messen(name, false), messen(name, true)];
      if (nah > 1) summe.mit++;
      const { w = 10, d = 10, title = '' } = info;
      if (Math.abs(nah - fern) > Math.max(0.35 * Math.max(nah, fern), 0.02 * w * d)) anders.push(`${name} (${nah.toFixed(0)} und ${fern.toFixed(0)} m²)`);
      if (stein !== 'Backstein') continue;
      // Was der Name eines Platzes verspricht, sieht man
      if (/backstein|klinker|ziegel/i.test(title)) ok(nah > 100 && fern > 100, `${name} heißt „${title}“, trägt aber nur auf ${nah.toFixed(0)} m² Steine (fern ${fern.toFixed(0)} m²)`);
      if (/sandstein|kalkstein|marmor|beton|feldstein|aus holz|holzkirche/i.test(title)) ok(nah + fern === 0, `${name} heißt „${title}“, trägt aber Steine aus Backstein`);
    }
    console.log(`6. ${stein}: ${summe.mit} Bauwerke haben Wände daraus, ${summe.eben} Kanten an ebenen und ${summe.rund} an runden Wänden gemessen, ${summe.ecken} an Eckquadern`);
    ok(summe.mit > viele && summe.rund > runde, `Nur ${summe.mit} Bauwerke aus ${stein}, ${summe.rund} Kanten an runden Wänden`);
    ok(stein !== 'Bruchstein' || summe.ecken > 1000, `Nur ${summe.ecken} Kanten an Eckquadern`);
    ok(!bunt.length, `Backsteine auf Wänden, die nicht rot, orange oder braun sind: ${bunt.slice(0, 8).join(', ')}`);
    ok(!anders.length, `Nah und fern verschieden viel ${stein}: ${anders.slice(0, 8).join(', ')}`);
    ok(!schief.length, `${stein}: Auf einer ebenen Wand sind die Steine breiter oder schmaler, als sie sollen: ${schief.slice(0, 8).join(', ')}`);
    ok(!enger.length, `${stein}: Rund um einen Turm sind die Steine viel breiter oder schmaler als auf einer Mauer: ${enger.slice(0, 8).join(', ')}`);
    ok(!umkehr.length, `${stein}: Zwischen zwei Ecken kehrt der Ort um, dort fehlen Steine (vorn und hinten, bei Naturstein links und rechts muss eine Ecke liegen): ${umkehr.slice(0, 8).join(', ')}`);
    ok(!liegt.length, `${stein} auf Flächen, die nicht stehen: ${liegt.slice(0, 8).join(', ')}`);
    ok(!leer.length, `Diese Wände sind aus ${stein}, zeigen aber keine Steine, weil ihre geglätteten Normalen nach oben schauen: ${leer.slice(0, 8).join(', ')}`);
    ok(!streifen.length, `Die Streifen für die Eckquader sind breiter oder schmaler als ihr Saum: ${streifen.slice(0, 8).join(', ')}`);
  }
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `\nAlle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);

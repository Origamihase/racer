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
//  6. Kirchen, Tore und Türme aus Backstein tragen dieselben Steine (Bau.backstein, Teil 19), auch rund um einen Turm: so
//     breit wie auf einer geraden Mauer und ohne Stelle, an der der Verband nicht aufgeht.
import * as THREE from 'three';
import { installDom } from './lib/fakedom.mjs';
import { rechner } from './lib/glsl.mjs';

installDom();
const { W, weich, weichheit, formWert, rundmauer, DACH, BACKSTEIN, RINDE, STEINE } = await import('../src/curve.js');
const { Bau, composeGeo, dachart, PAL, CITY } = await import('../src/world/kit/citycore.js');
const { WALLS, ROOFS } = await import('../src/world/kit/steckbrief.js');
const { createTownKit } = await import('../src/world/kit/town.js');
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
for (const name of ['cwRund', 'cwAus', 'cwBunt']) {
  const f = rechner(shader.fragmentShader, name);
  U[name] = (...a) => f(U, ...a);
}
const rechne = rechner(shader.fragmentShader, 'cwSteine');
const ARTEN = [
  { name: 'Ziegel', art: DACH, z: 0.35, farbe: [0.55, 0.13, 0.05], stein: STEINE.dach },
  { name: 'Backstein', art: BACKSTEIN, z: 1, farbe: [0.42, 0.11, 0.06], stein: STEINE.wand },
];
/** Farbe am Ort [quer, hoch] in Steinen, wenn ein Bildpunkt px Steine deckt. */
const punkt = ({ art, z, farbe, stein }, ort, px) => {
  U.vCw = [art, 3, z, 0];
  return rechne(U, farbe, [ort[0] * stein.breit, ort[1] * stein.hoch], [px[0] * stein.breit, px[1] * stein.hoch]);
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
  for (const a of ARTEN) {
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

// --- 4. Auf den Häusern -----------------------------------------------------------------------------------------------------
const vs = shader.vertexShader;
const von = vs.indexOf('float cwN = floor(');
const bis = vs.indexOf(';', vs.lastIndexOf('vCw.w =')) + 1;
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
  const zahl = { stein: 0, nie: 0, dach: 0 };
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
      const [ziegel, kupfer, reet] = [an(ROOFS.ziegel, DACH), an(ROOFS.kupfer, 0), an(ROOFS.reet, RINDE)];
      ok(ziegel === 1 && kupfer === 1 && reet === 1, `${wie}: Ziegel auf ${pct(ziegel)}, glattes Kupfer auf ${pct(kupfer)}, Halme auf ${pct(reet)} des Dachs statt überall`);
      zahl.dach++;
    }
  }
  console.log(`5. ${zahl.stein} Hausformen tragen Steine, wenn der Ort sie in Backstein färbt, ${zahl.nie} aus Holz oder Beton nie; ${zahl.dach} Dächer nach ihrer Farbe`);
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
  // Aus Blei oder Stoff (glatt) trägt ein Dach nichts, auch wenn seine Farbe danach aussieht; nur glatte haben die drei Bänder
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
  ok(ziegel.arten === String(DACH) && blei.arten === '0' && kupfer.arten === '0', `Satteldach und Walmdach: Ziegel ${ziegel.arten}, glatt ${blei.arten}, Kupfer ${kupfer.arten}`);
  ok(kupfer.n === ziegel.n + 12 && blei.n === kupfer.n, `Unter den Ziegeln liegen noch Bänder (${ziegel.n} Dreiecke, glatt ${kupfer.n})`);
}

// --- 6. Bauwerke aus Backstein ------------------------------------------------------------------------------------------------
{
  const STEIN = STEINE.wand.breit;
  const quer = (d) => d.p.map((p, k) => ecke({ vCw: null, vCwOrt: null }, p, d.n[k], d.f[k])[3]);
  // Ein runder Turm, einmal ringsum: Am Winkel gemessen läuft der Ort so weit wie der Bogen. Er kehrt nur vorn und hinten
  // um, genau in der Mitte zwischen zwei Steinen oder an einer Fuge, dort geht der Verband also auf.
  for (const r of [0.4, 1.7, 4.2, 6.8, 13.9]) {
    const wert = formWert(2, rundmauer(r));
    const an = (w) => ecke({ vCw: null, vCwOrt: null }, [r * Math.sin(w), 1, r * Math.cos(w)], [Math.sin(w), 0, Math.cos(w)], wert)[3];
    let [breite, kehrt] = [0, 0];
    for (let g = 0; g < 360; g += 2) {
      const [a, b] = [g, g + 2].map((x) => an((x * Math.PI) / 180));
      const weg = Math.abs(b - a) / ((2 * Math.PI) / 180) / r;
      if (weg < 1e-6) kehrt++;
      breite = Math.max(breite, Math.abs(weg - 1));
    }
    const viertel = (an(0) - an(Math.PI / 2)) / STEIN;
    ok(!kehrt && breite <= 0.5 * STEIN / ((Math.PI / 2) * r) + 0.02, `Turm mit ${r} m Halbmesser: Die Steine sind bis zu ${pct(breite)} breiter oder schmaler als auf einer Mauer`);
    ok(Math.abs(viertel - Math.round(viertel)) < 1e-3 && viertel > 0.9, `Turm mit ${r} m Halbmesser: Ein Viertel hat ${viertel.toFixed(3)} Steine, der Verband geht nicht auf`);
    ok(weichheit(wert) === BACKSTEIN && weichheit(formWert(2, rundmauer(r), true)) === BACKSTEIN, `Turm mit ${r} m Halbmesser: Seine Wand zählt nicht als Backstein`);
  }
  // So steil muss eine Wand stehen, damit der Shader Steine auf sie legt (vCw.z)
  const legt = (z) => Array.from({ length: 40 }, (_, i) => punkt({ ...ARTEN[1], z }, [i / 40, i / 7], [0.01, 0.01])).some((f) => f[0] !== ARTEN[1].farbe[0]);
  const STEIL = Array.from({ length: 101 }, (_, i) => i / 100).find(legt);
  const kit = createLandmarkKit(W);
  const summe = { mit: 0, eben: 0, rund: 0 };
  const [bunt, anders, schief, umkehr, liegt, leer] = [[], [], [], [], [], []];
  const messen = (name, fern) => {
    let [mauer, falsch, querAb, still, flach, ohne] = [0, 0, 0, 0, 0, 0];
    for (const d of dreiecke(kit.geo(name, fern)?.fixed)) {
      if (d.art !== BACKSTEIN) continue;
      mauer += d.fl;
      if (Math.abs(d.N[1]) > 0.11) flach += d.fl;
      if (d.n.some((n) => 1 - Math.max(n[1], 0) < STEIL)) ohne += d.fl;
      const [r, g, b] = [0, 1, 2].map((j) => d.c[0][j] + d.c[1][j] + d.c[2][j]);
      if (r < 1.4 * g || g < 1.1 * b) falsch += d.fl;
      const w = quer(d);
      // (runde Wände haben ihr eigenes Kennzeichen, rundmauer: so viele Steine auf ein Viertel)
      const viertel = (Math.floor((d.f[0] + 500) / 1000) % 200) - 105;
      const rund = viertel > 0;
      for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
        // Weg entlang der Wand (lehnt sie sich zurück, rückt eine Ecke auch nach innen), um einen Turm herum der Bogen
        const [h, k] = [d.n[i], d.n[j]].map((n) => [n[0] / Math.hypot(n[0], n[2]), n[2] / Math.hypot(n[0], n[2])]);
        const m = Math.hypot(h[0] + k[0], h[1] + k[1]);
        const sehne = Math.abs((d.p[i][0] - d.p[j][0]) * (h[1] + k[1]) - (d.p[i][2] - d.p[j][2]) * (h[0] + k[0])) / m;
        const winkel = Math.acos(Math.min(1, h[0] * k[0] + h[1] * k[1]));
        const weg = winkel < 1e-3 ? sehne : (sehne * winkel) / 2 / Math.sin(winkel / 2);
        const ab = Math.abs(Math.abs(w[i] - w[j]) - weg);
        summe[rund ? 'rund' : 'eben']++;
        // (rund: Gerundet wird auf ganze Steine je Viertel, und ein Turm darf sich neigen wie die am Holstentor)
        if (ab > (rund ? (0.5 / viertel + 0.02) * weg + 0.03 + 0.015 * Math.abs(d.p[i][1] - d.p[j][1]) : 0.02)) querAb = Math.max(querAb, ab);
        if (winkel > 0.01 && weg > 0.3 && Math.abs(w[i] - w[j]) < 0.2 * weg) still += d.fl;
      }
    }
    const wie = `${name}${fern ? ' (fern)' : ''}`;
    if (falsch) bunt.push(wie);
    if (querAb) schief.push(`${wie} ${querAb.toFixed(2)} m`);
    if (still) umkehr.push(wie);
    if (flach) liegt.push(wie);
    if (ohne > 0.05 * mauer) leer.push(`${wie} ${pct(ohne / mauer)}`);
    return mauer;
  };
  for (const name of kit.list()) {
    const { info } = kit.geo(name);
    const [nah, fern] = [messen(name, false), messen(name, true)];
    if (nah > 1) summe.mit++;
    const { w = 10, d = 10, title = '' } = info;
    if (Math.abs(nah - fern) > Math.max(0.35 * Math.max(nah, fern), 0.02 * w * d)) anders.push(`${name} (${nah.toFixed(0)} und ${fern.toFixed(0)} m²)`);
    // Was der Name eines Platzes verspricht, sieht man
    if (/backstein|klinker|ziegel/i.test(title)) ok(nah > 100 && fern > 100, `${name} heißt „${title}“, trägt aber nur auf ${nah.toFixed(0)} m² Steine (fern ${fern.toFixed(0)} m²)`);
    if (/sandstein|kalkstein|marmor|beton|feldstein|aus holz|holzkirche/i.test(title)) ok(nah + fern === 0, `${name} heißt „${title}“, trägt aber Steine aus Backstein`);
  }
  console.log(`6. ${summe.mit} Bauwerke haben Wände aus Backstein, ${summe.eben} Kanten an ebenen und ${summe.rund} an runden Wänden gemessen`);
  ok(summe.mit > 50 && summe.rund > 200, `Nur ${summe.mit} Bauwerke tragen Backstein, ${summe.rund} Kanten an runden Wänden`);
  ok(!bunt.length, `Steine auf Wänden, die nicht rot, orange oder braun sind: ${bunt.slice(0, 8).join(', ')}`);
  ok(!anders.length, `Nah und fern verschieden viel Backstein: ${anders.slice(0, 8).join(', ')}`);
  ok(!schief.length, `Steine breiter oder schmaler als auf einer Mauer: ${schief.slice(0, 8).join(', ')}`);
  ok(!umkehr.length, `Zwischen zwei Ecken kehrt der Ort um, dort fehlen die senkrechten Fugen (vorn und hinten muss eine Ecke liegen, die Zahl der Seiten also gerade sein): ${umkehr.slice(0, 8).join(', ')}`);
  ok(!liegt.length, `Steine auf Flächen, die nicht stehen: ${liegt.slice(0, 8).join(', ')}`);
  ok(!leer.length, `Diese Wände sind aus Backstein, zeigen aber keine Steine, weil ihre geglätteten Normalen nach oben schauen: ${leer.slice(0, 8).join(', ')}`);
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `\nAlle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);

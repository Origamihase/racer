// Prüfstand für die Blumen der Dörfer im Lauf des Jahres (src/world/xxl/gartenjahr.js, kit/dorfbauten.js BLUMENBAUTEN): Bis zum
// 29.12.2026 standen im Januar Geranien an der verschneiten Laube und Rosen im Beet, das ganze Jahr dieselben. Geprüft wird an
// den echten Bauten und an echten Dörfern der Landstraße und der Autobahn, in jeder Jahreszeit derselbe Ort.
//
// Aufruf: node tools/gartenjahr-test.mjs [k] (Ruettel-Probe: k verschiebt Tage, Orte und Dörfer), rund 10 s.
import { installDom } from './lib/fakedom.mjs';
installDom();
const K = Number(process.argv[2] ?? process.env.RUETTEL ?? 0) % 97;
const THREE = await import('three');
const { ohneWurf, mulberry32 } = await import('../src/util.js');
const { stil } = await import('../src/world/kit/stil.js');
const { GARTENFARBEN } = await import('../src/world/kit/palette.js');
const { DorfBau, eingangVon } = await import('../src/world/kit/dorfbau.js');
const { BAUTEN, BLUMENBAUTEN, dorfbaute, winterform } = await import('../src/world/kit/dorfbauten.js');
const { DORF, grundform } = await import('../src/world/xxl/pflanzen.js');
const { DOERFER, siedle } = await import('../src/world/xxl/dorf.js');
const { VORN } = await import('../src/world/xxl/vorgarten.js');
const { GEGENDEN } = await import('../src/world/xxl/gegend.js');
const { BESTAENDE } = await import('../src/world/xxl/bestand.js');
const { PROP, STRIDE, TYPES, dorfSeite } = await import('../src/world/xxl/forest.js');
const { gartenjahr } = await import('../src/world/xxl/gartenjahr.js');
const { KLIMA, gartenzeit, kalender } = await import('../src/world/jahreszeit.js');
const { Scenery } = await import('../src/world/scenery.js');
const { deFrom, places } = await import('../src/map/graph.js');
const { loadLandscape } = await import('../src/map/landscape.js');

let fehler = 0;
const ok = (gut, text) => {
  console.log(`  ${gut ? '✓' : '✗'} ${text}`);
  if (!gut) fehler++;
};
const kurz = (L, n = 6) => (L.length > n ? `${L.slice(0, n).join('; ')} … (${L.length})` : L.join('; ')) || 'keine';
const farben = (...namen) => new Set(namen.flatMap((n) => GARTENFARBEN[n].map((hex) => stil(hex))));

// --- 1. Bauten ---------------------------------------------------------------------------------------------------------
console.log('1. Bauten');
{
  /** Baut name in der Stufe und zählt, was darin blüht: { farben der Blüten, bepflanzt }. */
  const bau = (name, stufe, winter) => {
    const b = new DorfBau(stufe);
    b.winter = winter;
    const blueten = [];
    for (const P of [b.F, b.T, b.G]) {
      const alt = P.bluete;
      if (alt) P.bluete = function (p, n, r, col, ...rest) { blueten.push(col); return alt.call(this, p, n, r, col, ...rest); };
    }
    ohneWurf(() => BAUTEN[name].baue(b));
    return { blueten, bepflanzt: !!b.bepflanzt };
  };
  const stufen = (name) => (BAUTEN[name].fein ? [0, 1, 2, -1] : [0, 1, 2]);
  const vergessen = Object.keys(BAUTEN).filter((n) => !BLUMENBAUTEN.includes(n) && stufen(n).some((s) => bau(n, s, false).bepflanzt));
  ok(!vergessen.length, `jedes Haus mit Blumen hat eine Winterfassung (${BLUMENBAUTEN.length} Bauten; ohne: ${kurz(vergessen)})`);
  const umsonst = BLUMENBAUTEN.filter((n) => !BAUTEN[n] || (n !== 'beet' && !stufen(n).some((s) => bau(n, s, false).bepflanzt)));
  ok(!umsonst.length, `und keins ohne Blumen (umsonst: ${kurz(umsonst)})`);
  const falsch = [];
  for (const n of BLUMENBAUTEN) {
    for (const s of stufen(n)) {
      const kalt = bau(n, s, true).blueten;
      if (kalt.some((c) => c !== 0xfffcf1)) falsch.push(`${n} Stufe ${s}: Sommerblumen im Winter`);
      if (n !== 'beet' && bau(n, s, false).bepflanzt && !kalt.length) falsch.push(`${n} Stufe ${s}: Kasten im Winter leer`);
    }
    const [warm, kalt] = [n, winterform(n)].map(dorfbaute);
    if (warm === kalt || winterform(n) === n || grundform(winterform(n)) !== n || !DORF.includes(winterform(n)) || !(winterform(n) in PROP)) falsch.push(`${n}: Fassung nicht angemeldet`);
    for (const g of [warm, kalt]) g.computeBoundingBox();
    const maß = (g) => ['x', 'z'].map((a) => g.boundingBox.max[a] - g.boundingBox.min[a]);
    if (maß(warm).some((v, i) => Math.abs(v - maß(kalt)[i]) > 0.3)) falsch.push(`${n}: Grundriss ${maß(warm).map((v) => v.toFixed(1))} im Winter ${maß(kalt).map((v) => v.toFixed(1))}`);
    if (!!warm.attributes.cwSteifA !== !!kalt.attributes.cwSteifA) falsch.push(`${n}: nur eine Fassung ist steif`);
    warm.userData.formen.forEach((f, i) => kalt.userData.formen[i].count > f.count && falsch.push(`${n} Form ${i}: im Winter ${kalt.userData.formen[i].count / 3} statt ${f.count / 3} Dreiecke`));
  }
  ok(!falsch.length, `im Winter blühen dort nur Christrosen, im selben Grundriss und mit nicht mehr Dreiecken (${kurz(falsch)})`);
  ok(BLUMENBAUTEN.every((n) => JSON.stringify(eingangVon(BAUTEN[n])) === JSON.stringify(eingangVon({ ...BAUTEN[n], baue: (b) => { b.winter = true; BAUTEN[n].baue(b); } }))), 'die Türen sitzen in beiden Fassungen gleich');
}

// --- 2. Das Jahr an einem Ort ------------------------------------------------------------------------------------------
console.log('2. Das Jahr am Ort');
const tag = (m, d) => +new Date(2027, m - 1, d + (K % 3), 12);
const ORTE = {
  augsburg: { key: 'oberschwaben', lat: 48.37, lon: 10.9, h: 490 },
  hamburg: { key: 'knicks', lat: 53.55, lon: 10, h: 10 },
  dublin: { key: 'irland', lat: 53.35, lon: -6.26, h: 10 },
  nizza: { key: 'provence', lat: 43.7, lon: 7.26, h: 20 },
  kapstadt: { key: 'kap', lat: -33.92, lon: 18.42, h: 25 },
  teneriffa: { key: 'kanaren', lat: 28.4, lon: -16.5, h: 100 },
  mexiko: { key: 'mexiko', lat: 20.6, lon: -87, h: 10 },
  osaka: { key: 'japan', lat: 34.7, lon: 135.5, h: 10 },
};
{
  const SOMMER = farben('blumen', 'rosen', 'hortensien', 'lavendel', 'oleander', 'azaleen');
  const nur = (reihe, namen) => reihe.every((c) => farben(...namen).has(c));
  /** Alle Farben, die ein Beet der Gegend dort am Tag haben kann. */
  const beete = (ort, t, salt = 0) => {
    const jahr = gartenjahr(kalender(t, 'datum', salt), ORTE[ort]);
    return { ...jahr, farben: VORN[ORTE[ort].key].bluete.flatMap((c) => Array.from({ length: 40 }, (_, s) => jahr.bluete(c, s * 3.7 + K))) };
  };
  const salze = Array.from({ length: 12 }, (_, i) => i + K * 100);
  for (const ort of ['augsburg', 'hamburg', 'dublin']) {
    const winter = salze.flatMap((x) => [tag(12, 20), tag(1, 10), tag(2, 10)].map((t) => beete(ort, t, x)));
    ok(winter.every((j) => j.kalt && j.form('beet') === 'beetWinter' && j.form('schwarzwaldhof') === 'schwarzwaldhofWinter' && j.form('kapelle') === 'kapelle' && nur(j.farben, ['christrose'])), `${ort}: von Dezember bis Februar bei jedem Wetter Christrosen`);
    ok(salze.every((x) => ((j) => !j.kalt && nur(j.farben, ['tulpen']))(beete(ort, tag(5, 5), x))), `${ort}: Anfang Mai Tulpen und Narzissen`);
    ok(salze.every((x) => ((j) => !j.kalt && j.farben.every((c) => SOMMER.has(c)) && j.farben[0] === VORN[ORTE[ort].key].bluete[0])(beete(ort, tag(7, 10), x))), `${ort}: im Juli die Sommerblumen der Gegend`);
    ok(salze.every((x) => ((j) => (j.kalt ? nur(j.farben, ['christrose']) : nur(j.farben, ['astern'])))(beete(ort, tag(10, 15), x))), `${ort}: Mitte Oktober Astern`);
  }
  // (viele Wetterlagen: In jeder fünften ist es auch dort kalt, und unter nur zwölf sind manchmal sechs davon)
  const nizza = Array.from({ length: 120 }, (_, i) => beete('nizza', tag(1, 10), i + K * 200));
  ok(nizza.every((j) => nur(j.farben, [j.kalt ? 'christrose' : 'zyklamen'])) && nizza.filter((j) => !j.kalt).length > 72, `Nizza: im milden Januar Alpenveilchen, keine Rosen (${nizza.filter((j) => j.kalt).length} von ${nizza.length} Wetterlagen kalt)`);
  ok(((j) => !j.kalt && nur(j.farben, ['hortensien']))(beete('kapstadt', tag(1, 10))) && nur(beete('kapstadt', tag(10, 10)).farben, ['tulpen']), 'Kapstadt: im Januar ist Sommer, im Oktober Frühling');
  ok([1, 4, 7, 10].every((m) => ((j) => !j.kalt && nur(j.farben, ['oleander']))(beete('teneriffa', tag(m, 10)))), 'Teneriffa: Es blüht das ganze Jahr');
  ok(nur(beete('mexiko', tag(12, 27)).farben, ['weihnachtsstern']) && nur(beete('mexiko', tag(6, 20)).farben, ['oleander']), 'Mexiko: im Winter der Weihnachtsstern');
  ok(nur(beete('osaka', tag(4, 20)).farben, ['azaleen']) && nur(beete('osaka', tag(6, 28)).farben, ['hortensien']), 'Osaka: Azaleen im Frühling, Hortensien im Sommer');
  const ohneTag = gartenjahr(null, ORTE.augsburg);
  ok(!ohneTag.kalt && ohneTag.form('beet') === 'beet' && ohneTag.bluete(5, 1) === 5, 'ohne Kalender bleibt es beim Sommer');
  const lücke = [];
  for (const key of Object.keys(KLIMA)) {
    const zeiten = new Set(Array.from({ length: 365 }, (_, i) => gartenzeit(kalender(+new Date(2027, 0, 1 + i, 12)), key)));
    const soll = KLIMA[key] === 'inseln' ? 1 : 4;
    if (zeiten.size !== soll) lücke.push(`${key}: ${[...zeiten]}`);
  }
  ok(!lücke.length, `jede der ${Object.keys(KLIMA).length} Gegenden hat ihre vier Zeiten im Garten, die immergrünen eine (${kurz(lücke)})`);
}

// --- 3. Ein Dorf bleibt dasselbe ---------------------------------------------------------------------------------------
console.log('3. Dasselbe Dorf in jeder Jahreszeit');
const TAGE = { winter: tag(1, 10), fruehling: tag(5, 5), sommer: tag(7, 10), herbst: tag(10, 15) };
{
  const falsch = [];
  let [beete, haeuser] = [0, 0];
  const ctx = { edge: (s, side) => side * 11, limit: (s, side) => side * 400, blocked: () => false };
  for (const [ort, form] of [['augsburg', 'haufen'], ['augsburg', 'siedlung'], ['hamburg', 'haufen'], ['dublin', 'haufen'], ['nizza', 'eng']]) {
    const wo = ORTE[ort];
    const P = { bauten: [], vorn: [], baeume: [] };
    for (let i = 0; i < 6; i++) siedle(wo.key, mulberry32(90 + i + K * 13), i * 110 + 1.5, i * 110 + 108.5, { wo: 'land', form, side: 1, kirche: null, put: (...q) => P.bauten.push(q) > 0, baum: () => {}, vorn: (...q) => P.vorn.push(q), pfad: () => {}, gehweg: () => {} });
    const pläne = Object.fromEntries(Object.entries({ ohne: null, ...TAGE }).map(([zeit, t]) => {
      const out = [];
      let würfe = 0;
      const rnd = mulberry32(1);
      const jahr = t === null ? undefined : gartenjahr(kalender(t), wo);
      dorfSeite(out, () => (würfe++, rnd()), ctx, P, 0, 1, 0, 1e6, GEGENDEN[wo.key] ?? GEGENDEN.mitte, jahr);
      return [zeit, { out, würfe }];
    }));
    const lage = (p) => p.out.map((v, i) => (i % STRIDE === 0 ? grundform(TYPES[v]) : i % STRIDE === STRIDE - 1 ? 0 : v)).join();
    for (const zeit of Object.keys(TAGE)) {
      if (lage(pläne[zeit]) !== lage(pläne.ohne) || pläne[zeit].würfe !== pläne.ohne.würfe) falsch.push(`${ort}/${form}: im ${zeit} steht etwas anderswo`);
    }
    if (pläne.sommer.out.join() !== pläne.ohne.out.join()) falsch.push(`${ort}/${form}: Der Sommer sieht anders aus als bisher`);
    for (const [zeit, { out }] of Object.entries(pläne)) for (let i = 0; i < out.length; i += STRIDE) {
      const name = TYPES[out[i]];
      if (!BLUMENBAUTEN.includes(grundform(name))) continue;
      if (zeit === 'winter' && ort !== 'nizza' ? !name.endsWith('Winter') : name.endsWith('Winter')) falsch.push(`${ort}/${form}: ${name} im ${zeit}`);
      if (grundform(name) === 'beet') beete++;
      else haeuser++;
    }
  }
  ok(!falsch.length && beete > 150, `an der Landstraße stehen Häuser, Zäune und Beete immer am selben Platz, nur die Blumen wechseln (${beete} Beete, ${haeuser} Häuser mit Blumen; falsch: ${kurz([...new Set(falsch)])})`);
}
{
  const sc = new Scenery(new THREE.Group());
  const { key } = ORTE.augsburg;
  sc.kinds = () => ['dorf', 'dorf'];
  sc.bestand = () => ({ wald: BESTAENDE.mischwald, gegend: GEGENDEN[key], key, ort: ORTE.augsburg });
  sc.dorf = () => ({ key: DOERFER.allgaeu ? 'allgaeu' : 'alpen', form: 'haufen', wand: false, kirchen: [] });
  const zähle = (k) => Object.fromEntries(DORF.flatMap((art) => {
    const T = sc.inst[art];
    let n = 0;
    for (let j = (k % 16) * (T?.cap ?? 0); T && j < ((k % 16) + 1) * T.cap; j++) if (T.mat[j * 16 + 5]) n++;
    return n ? [[art, n]] : [];
  }));
  const jeTag = Object.entries(TAGE).map(([zeit, t]) => {
    sc.kalender = kalender(t);
    const da = {};
    for (let k = 5 + K; k < 17 + K; k++) {
      sc.buildSlot(k % 16, k);
      for (const [n, z] of Object.entries(zähle(k))) da[n] = (da[n] ?? 0) + z;
    }
    return [zeit, da];
  });
  const blumen = (da) => Object.entries(da).filter(([n]) => BLUMENBAUTEN.includes(grundform(n)));
  const summe = (da) => { const q = {}; for (const [n, z] of Object.entries(da)) q[grundform(n)] = (q[grundform(n)] ?? 0) + z; return JSON.stringify(Object.entries(q).sort()); };
  const gut = jeTag.every(([zeit, da]) => blumen(da).length && blumen(da).every(([n]) => n.endsWith('Winter') === (zeit === 'winter')) && summe(da) === summe(jeTag[0][1]));
  ok(gut, `an der Autobahn genauso (${jeTag.map(([zeit, da]) => `${zeit}: ${blumen(da).map(([n, z]) => `${z} × ${n}`).join(', ') || 'keine'}`).join('; ')})`);
}

// --- 4. In der Welt ----------------------------------------------------------------------------------------------------
console.log('4. In der Welt');
{
  // Echte Landstraßen, geplant wie im Spiel (world.js planProps) und in Stücken von 150 m: Welche Fassung steht, entscheidet die
  // Mitte des Dorfs, nicht das Stück. Und was steht, ist vorher in Teilen gebaut (baueVoraus).
  await loadLandscape();
  const { XxlWorld } = await import('../src/world/xxl/world.js');
  const { doerferAn } = await import('../src/world/xxl/dorfplan.js');
  const { zubLen } = await import('../src/map/graph.js');
  const falsch = [];
  const zahl = { winter: 0, sommer: 0, voraus: 0 };
  const strassen = [];
  for (let i = 0; i < places.length && strassen.length < 24; i++) {
    const place = (i * 17 + K * 5) % places.length;
    const p = places[place];
    if (p.lat < 45.5 || p.lat > 60 || p.lon < -11 || p.lon > 25) continue;
    const len = zubLen(p.zubKm);
    const sec = { kind: 'zub', profile: 'land', place, node: p.node ?? -1, de: deFrom.length + place * 2, len, s0: 0, s1: len };
    const doerfer = doerferAn(sec);
    if (doerfer.some((d) => d.plan.vorn.some(([n]) => n === 'beet'))) strassen.push([p.name, sec, doerfer]);
  }
  for (const [name, sec, doerfer] of strassen) for (const zeit of ['winter', 'sommer']) {
    const k = kalender(TAGE[zeit]);
    const ctx = { edge: (s, side) => side * 11, asphalt: (s, side) => side * 6, limit: (s, side) => side * Infinity, blocked: () => false, vorstadt: () => 0, st: null, fields: [], doerfer, kalender: k };
    const out = [];
    const gebaut = new Set();
    const welt = Object.create(XxlWorld.prototype, { towns: { value: { kalender: k } }, trip: { value: { cur: { sections: [sec] } } }, raten: { value: { neu: () => {} } } });
    for (let s = 0; s < sec.len; s += 150) XxlWorld.prototype.planProps.call(welt, out, mulberry32(s + 7), ctx, sec, null, null, { a: s, b: Math.min(s + 150, sec.len) }, []);
    welt.raten.neu = (q) => gebaut.add(q);
    welt.vorausGegend = welt.vorausDorf = null;
    welt.baueVoraus(sec.len / 2);
    zahl.voraus += gebaut.size;
    for (let i = 0; i < out.length; i += STRIDE) {
      const art = TYPES[out[i]];
      if (!BLUMENBAUTEN.includes(grundform(art))) continue;
      zahl[zeit]++;
      if (art.endsWith('Winter') !== (zeit === 'winter')) falsch.push(`${name}: ${art} im ${zeit}`);
    }
  }
  ok(!falsch.length && strassen.length > 12 && zahl.winter > 100 && zahl.winter === zahl.sommer && zahl.voraus > 0, `auf ${strassen.length} echten Straßen stehen im Januar nur Winterfassungen und im Juli keine (${zahl.winter} Bauten; falsch: ${kurz([...new Set(falsch)])})`);
}

console.log(fehler ? `✗ Gartenjahr: ${fehler} Fehler` : '✓ Gartenjahr: In den Dörfern blüht, was zur Jahreszeit gehört');
process.exit(fehler ? 1 : 0);

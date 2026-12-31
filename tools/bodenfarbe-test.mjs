// Prüfstand für die Farbe des Bodens und die Blumen am Straßenrand (src/world/xxl/bodenfarbe.js, wiesenflor.js,
// kit/wiesenblumen.js), ohne Grafik. Seit dem 24.12.2026 ist die Wiese in jeder Gegend so grün, so trocken oder so sandig,
// wie Satelliten sie im Sommer sehen, und am Rand blüht, was dort wirklich am Weg steht.
//   1. Messung: Jede Gegend hat ihre vier Zahlen, und sie passen zu dem, was man über die Gegend weiß.
//   2. Farbe: Aus der Messung wird eine Farbe des Spiels. Die Matrix für den Shader trifft sie, und das Muster der Kachel bleibt.
//   3. Fahrt: Zwischen zwei Gegenden läuft die Farbe weich hinüber, und sie hängt nur am Ort.
//   4. Nähte: Alles, worauf eine Kachel der Wiese liegt, nimmt dieselbe Farbe an, auch der Halm am Rand.
//   5. Umgebung: Weiden und Wiesen, Hügel am Horizont.
//   6. Blumen: Jede Gegend hat ihre Arten, in plan/GEGENDEN.md steht mit Quelle, wo und wann sie blühen, und auf einem Meter
//      Straßenrand stehen nur sie.
//   7. Jahr: Seit dem 29.12.2026 folgt der Boden dem Kalender. Jede Gegend ist zu sieben Zeiten gemessen, dazwischen läuft die
//      Farbe von Tag zu Tag, und Rasen, Laub und die Wälder am Horizont gehen mit.
//   node tools/bodenfarbe-test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { edges, edgeLen, nodes, places } = await import('../src/map/graph.js');
const { J, Trip } = await import('../src/game/trip.js');
const { loadLandscape } = await import('../src/map/landscape.js');
const { GEGENDEN } = await import('../src/world/xxl/gegend.js');
const { JAHR, SOMMER } = await import('../src/world/xxl/bodenfarbe-daten.js');
const { BODEN, Bodenfarbe, WEITE, bewuchsAus, bodenAm, wiesenTon } = await import('../src/world/xxl/bodenfarbe.js');
const { WIESEN, WEIDEN } = await import('../src/world/xxl/weide.js');
const { ARTEN, FLOR, wiesenflor } = await import('../src/world/xxl/wiesenflor.js');
const { BLUMENFORMEN, blumenGeo } = await import('../src/world/kit/wiesenblumen.js');
const { BLUMEN } = await import('../src/world/kit/palette.js');
const { grasRand } = await import('../src/world/gras.js');
const { mulberry32 } = await import('../src/util.js');
const { KLIMA, kalender } = await import('../src/world/jahreszeit.js');
const { naturUniforms } = await import('../src/curve.js');

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const kurz = (L, n = 5) => (L.length ? `${L.slice(0, n).join(', ')}${L.length > n ? ` und ${L.length - n} weitere` : ''}` : 'keine');
const ALLE = Object.keys(GEGENDEN);
const PLAN = readFileSync(new URL('../plan/GEGENDEN.md', import.meta.url), 'utf8');
const HELL = [0.2126, 0.7152, 0.0722];
const hell = (c) => HELL[0] * c[0] + HELL[1] * c[1] + HELL[2] * c[2];
const mal = (m, c) => [0, 3, 6].map((i) => m[i] * c[0] + m[i + 1] * c[1] + m[i + 2] * c[2]);
await loadLandscape();

// --- 1. Messung --------------------------------------------------------------------------------------------------------
console.log('1. Messung (Sentinel-2, Sommer 2021)');
{
  const ohne = ALLE.filter((k) => !SOMMER[k]);
  const fremd = Object.keys(SOMMER).filter((k) => !GEGENDEN[k]);
  const krumm = Object.entries(SOMMER).filter(([, z]) => z.length !== 4 || z.some((v) => !(v > 50 && v < 6000))).map(([k]) => k);
  ok(!ohne.length && !fremd.length && !krumm.length, `alle ${ALLE.length} Gegenden sind gemessen, jede mit Rot, Grün, Blau und Infrarot (ohne: ${kurz(ohne)}; unbekannt: ${kurz(fremd)}; unmöglich: ${kurz(krumm)})`);
  // Was man auch ohne Satelliten weiß
  const wo = (von, bis) => Object.keys(BODEN).filter((k) => BODEN[k].gruen >= von && BODEN[k].gruen <= bis);
  const gruen = ['marsch', 'wetterau', 'brandenburg', 'oberschwaben', 'alpen', 'england', 'irland', 'norwegen', 'polder', 'japan'];
  const kahl = ['jordanien', 'suedwesten', 'grossesbecken'];
  const halb = ['kalifornien', 'mittelmeer', 'meseta', 'praerie', 'kap'];
  const falsch = [...gruen.filter((k) => !wo(0.98, 1).includes(k)), ...kahl.filter((k) => !wo(0, 0.1).includes(k)), ...halb.filter((k) => !wo(0.1, 0.9).includes(k))];
  ok(!falsch.length, `Mitteleuropa, die Inseln und der Norden sind grün, ${kahl.map((k) => GEGENDEN[k].name).join(', ')} kahl und ${halb.length} dazwischen (falsch: ${kurz(falsch)})`);
  const q = (k) => SOMMER[k][0] / SOMMER[k][1];
  const saftig = ['oberschwaben', 'irland', 'alpen'].filter((k) => !(q(k) < q('brandenburg') && q(k) < q('toskana')));
  ok(!saftig.length && q('toskana') > 1 && q('kalifornien') > 1.1, `im Allgäu, in Irland und in den Alpen ist das Gras satter als in Brandenburg, in der Toskana und in Kalifornien ist es Stroh (falsch: ${kurz(saftig)})`);
  ok(bewuchsAus([1000, 1000, 1000, 1000]) === 0 && bewuchsAus([400, 600, 400, 3000]) === 1, 'nackte Erde hat keinen Bewuchs, eine Wiese vollen');
  // die Liste in plan/GEGENDEN.md: jede Gegend in der Zeile, in die ihre Messung sie stellt
  const zeileVon = (k) => (BODEN[k].gruen < 0.4 ? 'Fast nur Erde und Sand' : BODEN[k].gruen < 0.9 ? 'Stroh und Erde' : q(k) >= 1.05 ? 'Stroh' : q(k) >= 0.9 ? 'Gelbgrün' : q(k) >= 0.8 ? 'Grün' : 'Sattes Grün');
  const ab = PLAN.indexOf('## Die Farbe des Bodens');
  const zeilen = new Map(PLAN.slice(ab, PLAN.indexOf('### Die Wiesenblumen')).split('\n').filter((z) => /^\| .+ bis .+ bis /.test(z)).map((z) => z.slice(2, -2).split(' | ')).map((z) => [z[0], z[3].split(', ')]));
  const anders = ALLE.filter((k) => !zeilen.get(zeileVon(k))?.includes(GEGENDEN[k].name)).map((k) => `${GEGENDEN[k].name}: ${zeileVon(k)}`);
  ok(ab > 0 && !anders.length && [...zeilen.values()].flat().length === ALLE.length, `plan/GEGENDEN.md führt alle ${ALLE.length} Gegenden unter der Farbe auf, die gemessen ist (anders: ${kurz(anders, 3)})`);
}

// --- 2. Farbe ----------------------------------------------------------------------------------------------------------
console.log('2. Farbe des Spiels');
const probe = new Bodenfarbe(new THREE.Matrix3());
probe.update({ version: 1, cur: { sections: [{ s0: 0, s1: 1000, len: 1000, kind: 'ab' }] } }, 500);
const WIESE = probe.jetzt().wiese;
{
  const daneben = ALLE.filter((k) => mal(BODEN[k].m, WIESE).some((v, i) => Math.abs(v - BODEN[k].farbe[i]) > 1e-9));
  ok(!daneben.length, `die Matrix macht aus der Wiese genau die Farbe der Gegend (daneben: ${kurz(daneben)})`);
  const schief = ALLE.filter((k) => BODEN[k].m.some((v) => v < 0) || BODEN[k].farbe.some((v) => !(v > 0 && v < 0.8)));
  const grell = ALLE.filter((k) => hell(BODEN[k].farbe) > 2.1 * hell(WIESE) || hell(BODEN[k].farbe) < 0.6 * hell(WIESE));
  ok(!schief.length && !grell.length, `keine Farbe ist unmöglich, viel dunkler als die alte Wiese oder so hell, dass sie blendet (unmöglich: ${kurz(schief)}; zu hell oder zu dunkel: ${kurz(grell)})`);
  // gelb oder grün, aber nie neongrün: Grün höchstens doppelt so stark wie Rot, in der Wüste ist Rot die stärkste Farbe
  const neon = ALLE.filter((k) => BODEN[k].farbe[1] > 3.2 * BODEN[k].farbe[0]);
  const kahl = ALLE.filter((k) => BODEN[k].gruen < 0.1);
  ok(!neon.length && kahl.length >= 4 && kahl.every((k) => BODEN[k].farbe[0] > BODEN[k].farbe[1] && BODEN[k].farbe[1] > BODEN[k].farbe[2]), `keine Wiese leuchtet neongrün, und ${kahl.length} kahle Gegenden zeigen Erde (neon: ${kurz(neon)})`);
  // Das Muster: ein kühler und ein warmer Fleck der Kachel unterscheiden sich im Grünen noch im Ton, im Sand nur in der Helligkeit
  const [kuehl, warm] = [[0.82, 0.98, 0.95], [1.2, 1.06, 1.02]].map((f) => WIESE.map((v, i) => v * f[i]));
  const ton = (k) => { const [a, b] = [mal(BODEN[k].m, kuehl), mal(BODEN[k].m, warm)]; return (b[0] / b[1]) / (a[0] / a[1]) - 1; };
  const licht = (k) => hell(mal(BODEN[k].m, warm)) / hell(mal(BODEN[k].m, kuehl));
  ok(ALLE.every((k) => licht(k) > 1.05) && ton('wetterau') > 0.25 && ton('jordanien') < 0.08, `die Flecken im Gras bleiben überall zu sehen, im Sand unterscheiden sie sich nur noch in der Helligkeit (Farbton in der Wetterau um ${(100 * ton('wetterau')).toFixed(0)} %, in Jordanien um ${(100 * ton('jordanien')).toFixed(0)} %)`);
  const verschieden = new Set(ALLE.map((k) => BODEN[k].farbe.map((v) => Math.round(v * 60)).join()));
  ok(verschieden.size >= 30, `${verschieden.size} deutlich verschiedene Bodenfarben`);
}

// --- 3. Fahrt ----------------------------------------------------------------------------------------------------------
console.log('3. Fahrt');
{
  /** Eine Fahrt über mehrere Kanten der Karte hintereinander. */
  const fahrt = (de) => {
    let s = 0;
    const sections = de.map((d) => {
      const e = edges[d >> 1];
      const len = edgeLen(e);
      const sec = { kind: e.kind, de: d, s0: s, s1: s + len, len, node: d & 1 ? e.a : e.b, cc: nodes[e.a].cc };
      s += len;
      return sec;
    });
    return { version: 1, cur: { sections }, len: s };
  };
  // die Strecken mit den meisten Farben: je Autobahn, was an ihr entlang alles kommt
  const kandidaten = edges.filter((e) => e.kind === 'ab').map((e) => {
    const sec = { kind: 'ab', de: e.i * 2, s0: 0, s1: edgeLen(e), len: edgeLen(e), node: e.b, cc: nodes[e.a].cc };
    const keys = new Set();
    for (let s = 0; s <= sec.len; s += 100) keys.add(Bodenfarbe.gegend([sec], s));
    const F = [...keys].map((k) => BODEN[k].farbe);
    const weit = Math.max(0, ...F.flatMap((a, i) => F.slice(i + 1).map((b) => Math.max(...a.map((v, j) => Math.abs(v - b[j]))))));
    return { de: e.i * 2, weit, n: keys.size };
  }).sort((a, b) => b.weit - a.weit).slice(0, 12);
  let sprung = 0;
  let ort = 0;
  let stellen = 0;
  let meter = 0;
  for (const { de, weit } of kandidaten) {
    const trip = fahrt([de]);
    const B = new Bodenfarbe(new THREE.Matrix3());
    let vor = null;
    for (let s = 0; s <= trip.len; s += 10) {
      B.update(trip, s);
      const f = B.jetzt().farbe;
      if (vor) sprung = Math.max(sprung, Math.max(...f.map((v, i) => Math.abs(v - vor[i]))) / Math.max(weit, 0.02));
      vor = f;
      meter += 10;
      if (s % 370 === 0) {
        const C = new Bodenfarbe(new THREE.Matrix3());
        C.update(trip, s);
        ort = Math.max(ort, ...C.jetzt().farbe.map((v, i) => Math.abs(v - f[i])));
        stellen++;
      }
    }
  }
  ok(kandidaten[0].weit > 0.1 && kandidaten[0].n > 1 && sprung < 0.03, `auf ${Math.round(meter / 1000)} km durch die größten Wechsel ändert sich die Farbe auf zehn Metern um höchstens ${(sprung * 100).toFixed(1)} % des Unterschieds`);
  ok(ort < 1e-9, `die Farbe hängt nur am Ort, nicht daran, woher und wie schnell der Wagen kommt (${stellen} Stellen)`);
  // über das Ende einer Straße hinaus, auf die nächste, nach einer neuen Route
  const [a, b] = [fahrt([kandidaten[0].de]), fahrt([kandidaten[1].de])];
  const B = new Bodenfarbe(new THREE.Matrix3());
  const da = [-500, 0, a.len, a.len + 900].map((s) => { B.update(a, s); return B.jetzt(); });
  B.update({ ...b, version: 2 }, 0);
  const neu = B.jetzt().farbe;
  const C = new Bodenfarbe(new THREE.Matrix3());
  C.update(b, 0);
  ok(da.every((j) => j.farbe.every((v) => v > 0 && v < 1) && j.gruen >= 0 && j.gruen <= 1) && neu.every((v, i) => Math.abs(v - C.jetzt().farbe[i]) < 1e-9), 'vor dem Anfang und hinter dem Ende der Route gilt ihr Rand, und eine neue Route färbt sofort neu');
  ok(WEITE >= 400 && WEITE <= 900, `der Übergang ist ${2 * WEITE} m lang`);
}

// Der Ortswechsel im Titel startet die Zählung der Wegänderungen wieder von vorn.
// Bei unveränderter Versionsnummer müssen Matrix und Bewuchs ab dem ersten Bild zum neuen Ort passen.
{
  const von = places.find((p) => p.key === 'Erlensee');
  const nach = places.find((p) => p.key === 'Weingarten');
  const start = (p) => new Trip({ start: p.node, place: p.i, rng: mulberry32(44) });
  const feld = () => new Bodenfarbe(new THREE.Matrix3());
  const bild = (boden, trip) => {
    trip.update(0, trip.x, 0);
    boden.update(trip, 0);
    return [...boden.ziel.elements, boden.gruen];
  };
  const ziel = bild(feld(), start(nach));
  for (const reset of [false, true]) {
    const boden = feld();
    const trip = start(von);
    const alt = bild(boden, trip);
    const version = trip.version;
    if (reset) trip.reset(nach.node, nach.i);
    const neu = reset ? trip : start(nach);
    const ist = bild(boden, neu);
    ok(alt.some((v, i) => Math.abs(v - ziel[i]) > 0.01) && version === neu.version, 'Gegenprobe mit zwei verschiedenen Böden bei gleicher Wegversion');
    ok(ist.every((v, i) => Math.abs(v - ziel[i]) < 1e-9), `Erlensee → Weingarten mit ${reset ? 'Trip.reset' : 'neuem Trip'} zeigt sofort die Bodenfarbe von Weingarten`);
  }
}

// Echte Fahrten samt Abfahrten: Beim Abbiegen liegt voraus auf einmal eine andere Straße, und hinten fällt gefahrene weg. Bis zum
// 29.12.2026 sprang die Farbe dann in einem Bild um bis zu 0,11 (Abfahrten auf dem Weg nach München), hier in 2 m höchstens 0,006.
// Gemessen wird der Rasen so, wie der Shader ihn färbt: Steht uWiese.w auf 0, färbt er nichts um (im Juli sprang das bei fast
// gleichem Ton um 0,02). Und wer mitten im Übergang 100 m weiter gesetzt wird, sieht gleich die Farbe dort.
{
  const { naturUniforms } = await import('../src/curve.js');
  let sprung = [0];
  let wechsel = 0;
  let abfahrten = 0;
  let ueber = 0;
  let gesetzt = [0, 0]; // so oft gesetzt, größter Unterschied zur frischen Farbe
  const rasen = () => { const w = naturUniforms.uWiese.value; return w.w ? w.toArray().slice(0, 3) : [1, 1, 1]; };
  const alles = (B) => [...B.jetzt().farbe, B.gruen, B.laub, B.frisch, ...rasen()];
  for (const [von, nach, monat, tag] of [['Erlensee', 'München', 3, 28], ['Erlensee', 'München', 0, 20], ['Stuer', 'Hamburg', 3, 28], ['Grindelwald', 'Erlensee', 0, 20], ['Erlensee', 'München', 6, 15]]) {
    const [a, b] = [von, nach].map((k) => places.find((p) => p.key === k));
    const trip = new Trip({ start: a.node, place: a.i, rng: mulberry32(44) });
    trip.setTarget(b.i);
    const B = new Bodenfarbe(new THREE.Matrix3());
    B.kalender = kalender(+new Date(2027, monat, tag, 12));
    let x = J.L0;
    let vor = null;
    for (let n = 0, da = false; n < 40000 && !da; n++) {
      const { section: c, cur, version } = trip;
      const s = trip.s + 2;
      const f = c.fork;
      if (c.kind !== 'ab') x = J.L0;
      else if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s - c.s0 > J.accel) x = 5.625;
      const q = trip.profile(s);
      x = Math.min(Math.max(x, q.xmin), q.xmax);
      da = trip.update(s, x).some((e) => e.type === 'arrive');
      if (trip.cur !== cur) abfahrten++;
      if (trip.version !== version) wechsel++;
      B.update(trip, s);
      const jetzt = alles(B);
      const d = vor ? Math.max(...jetzt.map((v, i) => Math.abs(v - vor[i]))) : 0;
      if (d > sprung[0]) sprung = [d, `${von} → ${nach} bei ${Math.round(s)} m`];
      if ([B.gruen, B.laub, B.frisch].some((v) => !(v > -1e-9 && v < 1 + 1e-9))) ueber++;
      vor = jetzt;
      if (n % 25 === 0 && s - B.ab < 300) for (const weit of [-102, 102]) {
        const hier = Object.assign(new Bodenfarbe(new THREE.Matrix3()), B, { ziel: new THREE.Matrix3(), stellen: new Map(B.stellen), summe: B.summe.slice(), alt: B.alt.slice() });
        const neu = Object.assign(new Bodenfarbe(new THREE.Matrix3()), { kalender: B.kalender });
        const [u, v] = [hier, neu].map((q) => (q.update(trip, s + weit), alles(q)));
        gesetzt = [gesetzt[0] + 1, Math.max(gesetzt[1], ...u.map((w, i) => Math.abs(w - v[i])))];
      }
    }
  }
  ok(gesetzt[0] > 40 && gesetzt[1] < 1e-9, `${gesetzt[0]}-mal mitten im Übergang 102 m weiter oder zurück gesetzt: Es gilt gleich die Farbe dort (höchstens ${gesetzt[1].toFixed(4)} daneben)`);
  ok(abfahrten >= 6 && wechsel > 100 && sprung[0] < 0.006 && !ueber, `auf ${abfahrten} Abfahrten und bei ${wechsel} Änderungen des Wegs springt keine Farbe (höchstens ${sprung[0].toFixed(4)} auf 2 m, ${sprung[1]})`);
}

// --- 4. Nähte ----------------------------------------------------------------------------------------------------------
console.log('4. Nähte');
{
  // Jedes Material mit einer Kachel der Wiese rechnet mit uBoden: als bodenTon, blendGround oder (die Tafeln des Fangbodens) selbst
  const dateien = ['src/world/', 'src/world/xxl/', 'src/world/kit/'].flatMap((d) => readdirSync(new URL('../' + d, import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'landscape-data.js').map((f) => d + f));
  const texte = dateien.map((f) => [f, readFileSync(new URL('../' + f, import.meta.url), 'utf8')]);
  const alles = texte.map(([, t]) => t).join('\n');
  const nackt = [];
  let gefunden = 0;
  for (const [f, text] of texte) {
    // (die Kachel steckt entweder gleich im Material oder in einem Feld, das in derselben Datei eins trägt)
    const felder = [...text.matchAll(/this\.(\w+) = (?:meadowTexture|grassTexture)\(/g)].map((m) => `this\\.${m[1]}\\b`);
    const kachel = ['(?:meadowTexture|grassTexture)\\(', 'this\\.bankMat\\.map\\b', 'ground\\.tex\\b', ...felder].join('|');
    for (const m of text.matchAll(new RegExp(`^.*(?:W\\.\\w+|new THREE\\.MeshLambertMaterial)\\(\\{\\s*map: (?:${kachel}).*$`, 'gm'))) {
      gefunden++;
      const name = /this\.(\w+) = W\.\w+\(/.exec(m[0])?.[1];
      const spaeter = name && new RegExp(`(?:bodenTon|blendGround)\\([\\w.]*\\b${name}\\b`).test(alles);
      if (!/bodenTon\(|blendGround\(|uBoden/.test(m[0]) && !spaeter) nackt.push(`${f}: ${m[0].trim().slice(0, 100)}`);
    }
  }
  ok(gefunden >= 9 && !nackt.length, `alle ${gefunden} Materialien mit einer Kachel der Wiese nehmen die Farbe der Gegend an (nicht: ${kurz(nackt)})`);
}

// --- 5. Umgebung -------------------------------------------------------------------------------------------------------
console.log('5. Weiden und Horizont');
{
  const heimat = Object.entries(WIESEN).filter(([, w]) => w.gras && !BODEN[w.gras]).map(([n]) => n);
  const treu = Object.entries(WIESEN).filter(([, w]) => w.gras && wiesenTon(w, w.gras).some((v, i) => Math.abs(v - w.rgb[i]) > 1e-6)).map(([n]) => n);
  ok(!heimat.length && !treu.length, `jede Weide weiß, zu welchem Boden ihre Farbe passt, und behält sie dort (unbekannt: ${kurz(heimat)}; anders: ${kurz(treu)})`);
  // Je trockener die Gegend, desto gelber ihre Weide: Rot gegen Grün folgt dem Boden
  const rg = ([r, g]) => r / g;
  const falsch = Object.keys(WEIDEN).filter((k) => {
    const w = wiesenTon(WIESEN.weide, k);
    const bodenGelber = BODEN[k].farbe[0] / BODEN[k].farbe[1] > BODEN.wetterau.farbe[0] / BODEN.wetterau.farbe[1] + 0.05;
    return w.some((v) => !(v > 0 && v < 4)) || (bodenGelber && !(rg(w) > rg(WIESEN.weide.rgb)));
  });
  ok(!falsch.length && rg(wiesenTon(WIESEN.weide, 'praerie')) > 1.15 * rg(WIESEN.weide.rgb), `die Weiden sind so trocken wie der Boden daneben, in der Prärie gelb (falsch: ${kurz(falsch)})`);
  const j = (k) => ({ farbe: BODEN[k].farbe, gruen: BODEN[k].gruen, wiese: WIESE });
  const { Sky } = await import('../src/world/sky.js');
  const kette = (boden, L) => Sky.prototype.kettenTon.call({ horizon: boden && { boden } }, L);
  const nah = { top: [0.15, 0.46, 0.1], blau: 0 };
  const fern = { top: [0.12, 0.28, 0.55], blau: 0.8 };
  ok(kette(null, nah) === nah.top, 'ohne Gegend bleiben die Hügel grün');
  const [sand, gras] = [kette(j('jordanien'), nah), kette(j('oberschwaben'), nah)];
  ok(sand[0] > sand[1] && gras[1] > 2 * gras[0], 'die nahen Hügel sind in Jordanien aus Sand und im Allgäu grün');
  const [f1, f2] = [kette(j('jordanien'), fern), kette(j('oberschwaben'), fern)];
  ok(Math.max(...f1.map((v, i) => Math.abs(v - f2[i]))) < 0.6 * Math.max(...sand.map((v, i) => Math.abs(v - gras[i]))) && f1[2] > f1[0], 'die fernen Berge verschwinden überall im Blau');
}

// --- 6. Blumen ---------------------------------------------------------------------------------------------------------
console.log('6. Blumen');
{
  const arten = (k) => FLOR[k].split(' ').filter(Boolean);
  const ohne = ALLE.filter((k) => typeof FLOR[k] !== 'string');
  const fremd = Object.keys(FLOR).filter((k) => !GEGENDEN[k]).concat(ALLE.flatMap((k) => arten(k).filter((a) => !ARTEN[a]).map((a) => `${k}: ${a}`)));
  const kaputt = Object.entries(ARTEN).filter(([, [form, farben, gross = 1]]) => !BLUMENFORMEN.includes(form) || !farben.length || farben.some((f) => !BLUMEN[f]) || !(gross >= 0.4 && gross <= 2.2)).map(([a]) => a);
  const uebrig = Object.keys(ARTEN).filter((a) => !ALLE.some((k) => arten(k).includes(a))).concat(Object.keys(BLUMEN).filter((f) => !Object.values(ARTEN).some((a) => a[1].includes(f))));
  ok(!ohne.length && !fremd.length && !kaputt.length && !uebrig.length, `${Object.keys(ARTEN).length} Arten in ${ALLE.length} Gegenden (ohne: ${kurz(ohne)}; unbekannt: ${kurz(fremd)}; falsch beschrieben: ${kurz(kaputt)}; übrig: ${kurz(uebrig)})`);
  // wofür eine Gegend bekannt ist, und nirgends sonst
  const NUR = {
    goldmohn: ['kalifornien'], taginaste: ['kanaren'], strauchmargerite: ['kanaren'], kapringelblume: ['kap'], ballonblume: ['japan'], lavendel: ['provence', 'meseta'], arnika: ['alpen', 'oberland'],
    kokardenblume: ['texas', 'florida'], prachtscharte: ['praerie', 'grosseseen'], wuestengold: ['suedwesten', 'mexiko'],
  };
  const falsch = Object.entries(NUR).filter(([a, L]) => L.some((k) => !arten(k).includes(a)) || ALLE.some((k) => arten(k).includes(a) && !L.includes(k))).map(([a]) => a);
  ok(!falsch.length && !arten('jordanien').length && ['schweden', 'finnland', 'norwegen'].every((k) => arten(k).includes('lupine')), `Goldmohn blüht nur in Kalifornien, Lavendel nur in der Provence und in Kastilien, Lupinen in Skandinavien, in Jordanien nichts (falsch: ${kurz(falsch)})`);
  // die Liste mit den Quellen
  const teil = PLAN.slice(PLAN.indexOf('### Die Wiesenblumen'), PLAN.indexOf('## Windräder')).split('\n').filter((z) => z.startsWith('| ') && !z.startsWith('| ---') && !z.startsWith('| Blume |'));
  const soll = Object.keys(ARTEN).map((a) => {
    const L = ALLE.filter((k) => arten(k).includes(a)).map((k) => GEGENDEN[k].name);
    return L.length > 4 ? `${L.length} Gegenden, darunter ${L.slice(0, 2).join(' und ')}` : L.join(', ');
  });
  const anders = Object.keys(ARTEN).filter((a, i) => (teil[i] ?? '').split(' | ')[1] !== soll[i]).map((a) => `${a}: ${soll[Object.keys(ARTEN).indexOf(a)]}`);
  const stumm = teil.filter((z) => !/\]\(https:\/\/\w\w\.wikipedia\.org\//.test(z)).map((z) => z.split(' | ')[0]);
  ok(teil.length === Object.keys(ARTEN).length && !anders.length && !stumm.length, `plan/GEGENDEN.md nennt zu jeder Art, wo sie im Spiel blüht und woher das bekannt ist (${teil.length} Zeilen; anders: ${kurz(anders, 3)}; ohne Quelle: ${kurz(stumm)})`);

  // der Straßenrand: nur die Arten der Gegend, und je kahler der Boden, desto seltener
  const zahl = (k, m = 6000) => {
    const flor = wiesenflor(k);
    const je = new Map();
    let gras = 0;
    grasRand(mulberry32(5), 0, m, 1, () => 5, () => 8, flor, (form, x, s, b, h, rot, farbe) => { form ? je.set(`${form} ${farbe}`, (je.get(`${form} ${farbe}`) ?? 0) + 1) : gras++; });
    return { je, gras, blumen: [...je.values()].reduce((a, b) => a + b, 0) };
  };
  const daneben = [];
  const einzeln = [];
  for (const k of ALLE) {
    const { je } = zahl(k);
    const darf = new Set(arten(k).flatMap((a) => ARTEN[a][1].map((f) => `${ARTEN[a][0]} ${BLUMEN[f]}`)));
    for (const b of je.keys()) if (!darf.has(b)) daneben.push(`${k}: ${b}`);
    if (new Set(arten(k)).size > 1 && je.size < 2) einzeln.push(k);
  }
  ok(!daneben.length && !einzeln.length, `am Rand blühen nur die Arten der Gegend, und mehr als eine (fremd: ${kurz(daneben)}; nur eine: ${kurz(einzeln)})`);
  // (saum.js lässt auf kargem Boden noch einmal den Anteil halme davon stehen)
  const [wetterau, kalifornien, suedwesten, jordanien] = ['wetterau', 'kalifornien', 'suedwesten', 'jordanien'].map((k) => (zahl(k).blumen / 6) * wiesenflor(k).halme);
  ok(wetterau > 600 && wetterau > 2 * kalifornien && kalifornien > suedwesten && suedwesten > 50 && jordanien === 0, `am Rand eines Kilometers blühen in der Wetterau ${wetterau.toFixed(0)} Pflanzen, in Kalifornien ${kalifornien.toFixed(0)}, in Arizona ${suedwesten.toFixed(0)}, in Jordanien ${jordanien.toFixed(0)}`);
  ok(wiesenflor('wetterau').halme === 1 && wiesenflor('jordanien').halme < 0.4, 'auf kargem Boden stehen auch weniger Grasbüschel');

  // die Formen: aus dem Boden gewachsen, so hoch wie in echt, von weitem sparsam
  const schlecht = [];
  for (const form of BLUMENFORMEN) {
    const g = blumenGeo(form);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const [nah, weit] = g.userData.formen.slice(0, 2).map((f) => f.count / 3);
    if (Math.abs(min.y) > 0.02 || max.y < 0.35 || max.y > 1.1 || nah > 260 || weit > 30 || nah < 4 * weit) schlecht.push(`${form} ${min.y.toFixed(2)} bis ${max.y.toFixed(2)} m, ${nah} und ${weit} Dreiecke`);
  }
  ok(!schlecht.length, `${BLUMENFORMEN.length} Formen stehen am Boden und kosten weit weg fast nichts (falsch: ${kurz(schlecht)})`);
}

// --- 7. Jahr -----------------------------------------------------------------------------------------------------------
console.log('7. Im Lauf des Jahres');
{
  const tag = (m, d, y = 2027) => kalender(+new Date(y, m - 1, d, 12));
  const krumm = ALLE.filter((k) => {
    const Z = JAHR[k];
    return Z?.length !== 7 || Z.filter((z) => z.length === 1).length !== 1 || Z[0][0] + 365 < Z[6][0] + 25 || Z.some(([t, ...z], i) => !(t >= 1 && t <= 365) || (i && t < Z[i - 1][0] + 25) || (z.length && (z.length !== 4 || z.some((v) => !(v > 50 && v < 6000)))));
  });
  ok(!krumm.length && Object.keys(JAHR).length === ALLE.length, `alle ${ALLE.length} Gegenden sind zu sieben Zeiten gemessen, der Reihe nach, eine davon ist der Sommer (falsch: ${kurz(krumm)})`);
  ok(bodenAm(null) === BODEN && wiesenTon(WIESEN.weide, 'wetterau').every((v, i) => v === wiesenTon(WIESEN.weide, 'wetterau', null)[i]), 'ohne Kalender gilt der Sommer wie bisher');

  // am Tag einer Messung genau sie, dazwischen in kleinen Schritten, auch über Silvester und am 29. Februar
  const jahr = Array.from({ length: 367 }, (_, i) => tag(1, 1 + i, 2028));
  let sprung = [0];
  const matt = [];
  const daneben = [];
  let vor = null;
  for (const k of jahr) {
    const B = bodenAm(k);
    for (const g of ALLE) {
      const { farbe, gruen, m } = B[g];
      if (m.some((v) => !(v >= 0)) || farbe.some((v) => !(v > 0 && v < 0.8)) || !(gruen >= 0 && gruen <= 1) || mal(m, WIESE).some((v, i) => Math.abs(v - farbe[i]) > 1e-9)) daneben.push(`${g} am ${k.datum.toDateString?.() ?? k.nr}`);
      const licht = hell(farbe) / hell(BODEN[g].farbe);
      if (licht < 0.69 || licht > 1.41) matt.push(g);
      const d = vor ? Math.max(...farbe.map((v, i) => Math.abs(v - vor[g].farbe[i]))) : 0;
      if (d > sprung[0]) sprung = [d, g, Math.round(k.nr)];
      if (JAHR[g].some((z) => z.length === 1 && z[0] === k.nr) && farbe.some((v, i) => Math.abs(v - BODEN[g].farbe[i]) > 1e-9)) daneben.push(`${g}: im Sommer`);
    }
    vor = B;
  }
  ok(!daneben.length && !matt.length, `an allen 366 Tagen trifft die Matrix die Farbe des Tages, und keine ist unmöglich, viel dunkler oder heller als im Sommer (falsch: ${kurz(daneben)}; Licht: ${kurz([...new Set(matt)])})`);
  ok(sprung[0] < 0.012, `von einem Tag zum nächsten ändert sie sich höchstens um ${(100 * sprung[0]).toFixed(2)} Hundertstel (${sprung[1]}, Tag ${sprung[2]})`);

  // Was man auch ohne Satelliten weiß
  const rg = ({ farbe: [r, g] }) => r / g;
  const [januar, april, juli] = [tag(1, 20), tag(4, 25), tag(7, 15)].map(bodenAm);
  // (auf Sylt und Föhr sind Dünen und Heide mitgemessen, die erst im Mai grün werden: dort zählt der Februar gegen den Juni)
  const INSELN = ['nordseeinsel', 'foehr'];
  const [februar, juni] = [tag(2, 14), tag(6, 21)].map(bodenAm);
  const spaet = INSELN.filter((k) => !(rg(februar[k]) > rg(april[k]) && rg(april[k]) > rg(juni[k])));
  ok(!spaet.length, `auf Sylt und Föhr wird die Wiese von Februar über April bis Juni immer grüner (falsch: ${kurz(spaet)})`);
  const deutsch = ALLE.filter((k) => !INSELN.includes(k) && (KLIMA[k] === 'mitte' || KLIMA[k] === 'berge'));
  const nass = ['mittelmeer', 'sueditalien', 'meseta', 'portugal', 'kalifornien', 'malta', 'toskana'].filter((k) => !(rg(januar[k]) < rg(juli[k]) && januar[k].gruen >= juli[k].gruen));
  const satt = deutsch.filter((k) => !(rg(januar[k]) > rg(juli[k])));
  const zaeh = deutsch.filter((k) => !(rg(april[k]) < rg(januar[k])));
  ok(deutsch.length >= 35 && satt.length <= 0.1 * deutsch.length && zaeh.length <= 0.1 * deutsch.length && !nass.length, `in ${deutsch.length} Gegenden Mitteleuropas ist die Wiese im Januar fahler als im Juli und Ende April wieder grüner, am Mittelmeer und in Kalifornien ist es umgekehrt (im Januar satt: ${kurz(satt)}; im April fahl: ${kurz(zaeh)}; falsch: ${kurz(nass)})`);
  ok(rg(bodenAm(tag(7, 15)).kap) < rg(bodenAm(tag(1, 20)).kap), 'am Kap ist das Gras im Juli grüner als im Januar');

  // Die Fahrt: Boden, Rasen, Laub und Wald am Horizont gehen mit dem Kalender, und ein neuer Tag wirkt sofort
  let trip = null;
  let mitten = 0;
  for (const e of edges) {
    if (trip || (e.kind !== 'ab' && e.kind !== 'land')) continue;
    const len = edgeLen(e);
    const sections = [{ kind: e.kind, de: e.i * 2, s0: 0, s1: len, len, node: e.b, cc: nodes[e.a].cc }];
    for (let s = WEITE; s < len - WEITE && !trip; s += 200) {
      if ([-1, -0.5, 0, 0.5, 1].every((q) => Bodenfarbe.gegend(sections, s + q * WEITE) === 'wetterau')) [trip, mitten] = [{ version: 1, cur: { sections } }, s];
    }
  }
  const B = new Bodenfarbe(new THREE.Matrix3());
  const am = (k) => {
    B.kalender = k;
    B.update(trip, mitten);
    return { ...B.jetzt(), rasen: naturUniforms.uWiese.value.toArray(), blatt: naturUniforms.uLaub.value.toArray() };
  };
  const [ohne, w, f, s, h] = [null, tag(1, 20), tag(4, 28), tag(7, 27), tag(11, 25)].map(am);
  ok(ohne.rasen[3] === 0 && ohne.blatt.every((v) => v === 1) && ohne.laub === 1 && ohne.frisch === 0, 'ohne Kalender bleiben Rasen und Laub, wie sie gebaut sind');
  ok(w.laub < 0.05 && w.rasen[3] > 0.6 && w.rasen[0] > w.rasen[1] && w.blatt.every((v) => v === 1) && h.laub < 0.3, `im Winter ist der Laubwald in der Wetterau kahl und der Rasen fahl (Rot mal ${w.rasen[0].toFixed(2)}, Grün mal ${w.rasen[1].toFixed(2)})`);
  ok(f.frisch > 0.5 && f.blatt[0] > f.blatt[1] && f.blatt[1] > 1.05 && f.blatt[2] < 1 && s.frisch < 0.02 && s.laub > 0.99, 'Ende April ist das Laub jung und hell, im Juli nicht mehr');
  const { Sky } = await import('../src/world/sky.js');
  const wald = new THREE.Vector2();
  const hinten = (j) => { Sky.prototype.laubwald.call({ hillBlendMat: { uniforms: { uWald: { value: wald } } } }, j.laub, j.frisch); return wald.toArray(); };
  ok(hinten(ohne).join() === '0,0' && hinten(w)[0] > 0.95 && hinten(w)[1] === 0 && hinten(f)[1] > 0.5, 'der Laubwald auf den Hügeln ist im Winter kahl, im Frühling jung und ohne Kalender wie bisher');
  am(tag(4, 28));
  const danach = am(null);
  ok(danach.rasen[3] === 0 && danach.blatt.every((v) => v === 1) && danach.laub === 1, 'ein anderer Tag gilt sofort, ohne dass der Weg sich ändert');

  // Ein Rasenstück am Brunnenplatz ist so grün wie die Wiese daneben (30.12.2026): Im Harz lag es wie ein Teppich auf der gelberen
  // Wiese, weil es nur dem Kalender folgte. Wo fast nichts wächst, bleibt es dazwischen: trocken, aber kein Sand
  const { gegend } = Bodenfarbe;
  const kante = [];
  const teppich = [];
  let frueher = 0;
  for (const g of ALLE) {
    Bodenfarbe.gegend = () => g;
    const N = new Bodenfarbe(new THREE.Matrix3());
    N.kalender = tag(7, 12);
    N.update({ version: 1, cur: { sections: [{ s0: 0, s1: 1000, len: 1000, kind: 'ab' }] } }, 500);
    const { farbe, gruen } = N.jetzt();
    const soll = farbe.map((v, i) => v / WIESE[i]);
    const ist = naturUniforms.uWiese.value.toArray();
    if (gruen > 0.95 && soll.some((v, i) => Math.abs(v - ist[i]) > 0.05 * v)) kante.push(g);
    if (gruen < 0.5 && !(ist[0] / ist[1] < 0.95 * (soll[0] / soll[1]) && ist[0] / ist[1] > 1.1)) teppich.push(g);
    if (gruen > 0.95 && soll.some((v, i) => Math.abs(v - farbe[i] / BODEN[g].farbe[i]) > 0.05 * v)) frueher++;
  }
  Bodenfarbe.gegend = gegend;
  ok(!kante.length && !teppich.length && frueher > 20, `der Rasen im Ort hat im Juli den Ton der Wiese daneben (Kante: ${kurz(kante)}; in der Wüste satt oder Sand: ${kurz(teppich)}). Nur nach dem Kalender gefärbt stünde er in ${frueher} Gegenden als Teppich darin`);
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);

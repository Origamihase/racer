// Die Äcker der Gegenden (src/world/xxl/flur.js, feldbau.js, fieldtex.js, kit/flursachen.js), ohne Grafik:
// node tools/flur-test.mjs
//   1. Namen: Jede Gegend hat ihre Felder, jede Feldfrucht und jedes Modell wird gebraucht; in plan/GEGENDEN.md steht mit
//      Quelle, was wo wächst.
//   2. Vorbild: In Deutschland stehen die Früchte in den Anteilen der amtlichen Statistik, und wofür eine Gegend bekannt
//      ist, das sieht man dort (Kohl in Dithmarschen, Hopfen in der Hallertau) und nur dort.
//   3. Strecken: Die Felder an den Landstraßen folgen diesen Anteilen und wechseln oft genug.
//   4. Pflanzen: Sie sind so hoch wie in echt, stehen auf ihrem Feld, zeigen ihre Vorderseite der Straße, und an der Naht
//      zweier Stücke fehlt keine und steht keine doppelt.
//   5. Flächen: Boden, Oberseite und Seiten schließen dicht aneinander, die Vorderseite zeigt nach außen.
//   6. Kosten: Kein Feld kostet die Grafikkarte mehr als der Mischwald, der bis zum 24.12.2026 überall stand.
//   7. Autobahn: Der Vorrat an Plätzen und Flächen (scenery.js) reicht in jeder Gegend; wo eine Rampe oder eine
//      Überführung liegt, wächst nichts in die Höhe.
//   8. In der Welt: Auf Fahrten durch acht Gegenden steht jede Pflanze auf ihrem Acker, keine auf einer Straße, einem
//      Weg oder in einem Fluss.
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { deFrom, deTo, nodes, edges, edgeLen, places, zubLen } = await import('../src/map/graph.js');
const { loadLandscape } = await import('../src/map/landscape.js');
const { GEGENDEN, gegendBei } = await import('../src/world/xxl/gegend.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { CROPS, FLUR, LAENGE, LAND, bestandVon, bestelle, blockAb, crop, felder } = await import('../src/world/xxl/flur.js');
const { FELD_QUER, FELD_Y, feldFlaechen } = await import('../src/world/xxl/feldbau.js');
const { VORSTADT, fieldsOf } = await import('../src/world/xxl/fieldplan.js');
const { streifen } = await import('../src/world/xxl/fieldtex.js');
const { FLURSACHEN } = await import('../src/world/kit/flursachen.js');
const { ARTEN } = await import('../src/world/kit/baumarten.js');
const { pflanzGeo, stueckKosten } = await import('../src/world/xxl/pflanzen.js');
const { BESTAENDE } = await import('../src/world/xxl/bestand.js');
const { SEG, Scenery, onBridgeLand } = await import('../src/world/scenery.js');
const { buildPiece } = await import('../src/world/xxl/roadkit.js');

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const pct = (v) => `${(100 * v).toFixed(0)} %`;
const f2 = (v) => v.toFixed(2);
const kurz = (L, n = 6) => (L.length > n ? `${L.slice(0, n).join('; ')} … (${L.length})` : L.join('; ')) || 'keine';
/** So heißen die Feldfrüchte in plan/GEGENDEN.md. */
const NAME = {
  weizen: 'Weizen', gerste: 'Gerste', raps: 'Raps', mais: 'Mais', ruebe: 'Zuckerrüben', acker: 'gepflügter Acker', stoppel: 'Stoppeln', klee: 'Klee', roggen: 'Roggen', hafer: 'Hafer',
  sonnenblume: 'Sonnenblumen', kartoffel: 'Kartoffeln', kohl: 'Kohl', gemuese: 'Gemüse', lavendel: 'Lavendel', spargel: 'Spargel', tulpe: 'Tulpen', rebe: 'Wein', hopfen: 'Hopfen', obst: 'Obst',
  olive: 'Oliven', zitrus: 'Zitrusfrüchte', reis: 'Reis', kuerbis: 'Kürbisse', soja: 'Soja', baumwolle: 'Baumwolle', zuckerrohr: 'Zuckerrohr', hirse: 'Hirse', lein: 'Lein', mohn: 'Mohn',
};
await loadLandscape();

// --- 1. Namen ----------------------------------------------------------------------------------------------------------
console.log(`1. ${Object.keys(FLUR).length} Gegenden, ${CROPS.length} Feldfrüchte, ${FLURSACHEN.length} Modelle`);
{
  const falsch = [];
  for (const k in GEGENDEN) if (!FLUR[k]) falsch.push(`${k} ohne Felder`);
  for (const k in FLUR) if (!GEGENDEN[k]) falsch.push(`Gegend ${k}`);
  const waechst = new Set();
  for (const k in FLUR) {
    const F = felder(k);
    for (const n in F) {
      if (!CROPS.some((C) => C.name === n)) falsch.push(`${k}: ${n}`);
      waechst.add(n);
    }
    const summe = Object.values(F).reduce((a, b) => a + b, 0);
    if (Math.abs(summe - 1) > 1e-9) falsch.push(`${k}: Anteile zusammen ${summe}`);
  }
  for (const C of CROPS) {
    if (!NAME[C.name]) falsch.push(`${C.name} ohne Namen`);
    for (const m of [C.muster, C.boden, C.wand]) if (m) streifen(m); // (wirft bei einem fremden Namen)
    if (C.art && !(C.baum ? ARTEN : FLURSACHEN).includes(C.art)) falsch.push(`${C.name}: ${C.art}`);
    if (C.art && !C.baum && !LAENGE[C.art]) falsch.push(`${C.name}: ${C.art} ohne Länge`);
    if (!!C.h !== !!C.wand) falsch.push(`${C.name}: Höhe und Wand gehören zusammen`);
  }
  ok(!falsch.length, `jeder Name ist gebaut (falsch: ${kurz(falsch)})`);
  const arten = new Set(CROPS.flatMap((C) => [C.art, C.ballen && 'ballen']));
  for (let monat = 0; monat < 12; monat++) {
    const tag = kalender(new Date(2026, monat, 15, 12).getTime());
    for (const key of Object.keys(FLUR)) for (const name of Object.keys(felder(key))) {
      const C = bestandVon({ key, crop: crop(name) }, tag);
      if (C.art) arten.add(C.art);
    }
  }
  const tot = [...CROPS.map((C) => C.name).filter((n) => !waechst.has(n)), ...FLURSACHEN.filter((a) => a !== 'blumen' && !arten.has(a))]; // (die Blumen stehen auf den Wiesen: weide-test)
  ok(!tot.length, `alles, was gebaut ist, wächst irgendwo (übrig: ${kurz(tot)})`);

  const plan = readFileSync(new URL('../plan/GEGENDEN.md', import.meta.url), 'utf8').split('\n');
  const ab = plan.findIndex((z) => z.startsWith('## Was auf den Äckern wächst'));
  const zeile = (k) => plan.slice(ab).find((z) => z.startsWith(`| ${GEGENDEN[k].name} |`)) || '';
  // die drei häufigsten Früchte, wie sie in der Spalte „Auf den Feldern im Spiel“ stehen
  const drei = (k) => Object.entries(felder(k)).filter(([n]) => n !== 'stoppel' && n !== 'acker').sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => NAME[n]).join(', ');
  const ohne = Object.keys(FLUR).filter((k) => !/\]\(https:\/\//.test(zeile(k)));
  const anders = Object.keys(FLUR).filter((k) => !zeile(k).includes(`| ${drei(k)} |`)).map((k) => `${GEGENDEN[k].name}: ${drei(k)}`);
  if (process.argv.includes('--liste')) for (const k in FLUR) console.log(`${k}\t${GEGENDEN[k].name}\t${drei(k)}`);
  ok(ab > 0 && !ohne.length && !anders.length, `zu jeder Gegend steht in plan/GEGENDEN.md, was dort am häufigsten wächst und woher das bekannt ist (ohne Quelle: ${kurz(ohne)}; anders: ${kurz(anders, 3)})`);
}

// --- 2. Vorbild ----------------------------------------------------------------------------------------------------------
console.log('2. Vorbild (Quellen in plan/GEGENDEN.md)');
{
  // Gegenden ohne eigene Besonderheit sind ihr Bundesland. Stoppeln und Gepflügtes waren ein Kornfeld: Sie zählen dort mit
  const KORN = ['weizen', 'gerste', 'roggen', 'hafer'];
  const spalten = ['weizen', 'gerste', 'roggen', 'hafer', 'mais', 'raps', 'ruebe', 'kartoffel', 'sonnenblume', 'klee'];
  const schief = [];
  const rein = Object.entries(FLUR).filter(([, f]) => f.land && !Object.keys(f.dazu).length && !Object.keys(f.mal).length);
  for (const [k, f] of rein) {
    const F = felder(k);
    const ganz = LAND[f.land].reduce((a, b) => a + b, 0);
    const korn = KORN.reduce((q, n) => q + F[n], 0);
    const mehr = 1 + (F.stoppel + F.acker) / korn;
    spalten.forEach((n, i) => {
      const ist = (F[n] || 0) * (KORN.includes(n) ? mehr : 1);
      const soll = LAND[f.land][i] / ganz;
      if (Math.abs(ist - soll) > 0.002) schief.push(`${GEGENDEN[k].name}: ${n} ${pct(ist)} statt ${pct(soll)}`);
    });
  }
  const mv = felder('ostsee');
  ok(rein.length >= 5 && !schief.length, `${rein.length} Gegenden haben genau die Anteile ihres Bundeslands, an der Ostsee ${pct(mv.raps)} Raps und ${pct((mv.weizen * 1) / (1 - 0.23))} Weizen (falsch: ${kurz(schief)})`);
  const laender = Object.keys(LAND).filter((l) => !Object.values(FLUR).some((f) => f.land === l));
  ok(!laender.length, `jedes Bundesland der Statistik kommt vor (ohne: ${kurz(laender)})`);

  const anteil = (key, frueche, von, text) => {
    const v = frueche.reduce((q, n) => q + (felder(key)[n] || 0), 0);
    ok(v >= von, `${GEGENDEN[key].name}: ${pct(v)} ${text} (mindestens ${pct(von)})`);
  };
  anteil('marsch', ['kohl'], 0.25, 'Kohl wie in Dithmarschen');
  anteil('altesland', ['obst'], 0.7, 'Obst');
  anteil('hallertau', ['hopfen'], 0.5, 'Hopfen, das größte Anbaugebiet der Welt');
  anteil('mosel', ['rebe'], 0.75, 'Wein');
  anteil('kaiserstuhl', ['rebe'], 0.6, 'Wein');
  anteil('heide', ['kartoffel'], 0.15, 'Kartoffeln wie im Uelzener Becken');
  anteil('boerde', ['weizen', 'ruebe', 'stoppel'], 0.5, 'Weizen und Zuckerrüben');
  anteil('provence', ['lavendel'], 0.2, 'Lavendel');
  anteil('polder', ['tulpe'], 0.2, 'Tulpen');
  anteil('sueditalien', ['olive'], 0.3, 'Oliven');
  anteil('florida', ['zitrus'], 0.5, 'Orangen und Zitronen');
  anteil('suedstaaten', ['baumwolle'], 0.4, 'Baumwolle');
  anteil('praerie', ['mais', 'soja'], 0.6, 'Mais und Soja wie im Corn Belt');
  anteil('japan', ['reis'], 0.7, 'Reis');
  anteil('finnland', ['gerste', 'hafer', 'weizen', 'stoppel'], 0.6, 'Gerste, Hafer und Weizen');

  const nur = (n, wo) => {
    const da = Object.keys(FLUR).filter((k) => felder(k)[n]);
    const fremd = da.filter((k) => !wo.includes(k));
    return fremd.length ? `${NAME[n]} auch in ${fremd.join(', ')}` : null;
  };
  const wo = [
    nur('hopfen', ['hallertau', 'bodensee', 'oberschwaben', 'mittelfranken', 'elsass', 'boehmen', 'england', 'pazifik']),
    nur('lavendel', ['provence']), nur('tulpe', ['polder']), nur('zuckerrohr', ['florida', 'karibik']), nur('mohn', ['wien', 'boehmen']), nur('kuerbis', ['steiermark', 'wien']),
    nur('baumwolle', ['suedstaaten', 'texas', 'suedwesten', 'kalifornien']), nur('reis', ['japan', 'poebene', 'provence', 'mittelmeer', 'kalifornien', 'suedstaaten']),
    nur('olive', ['provence', 'mittelmeer', 'toskana', 'sueditalien', 'apennin', 'meseta', 'portugal', 'malta', 'jordanien']),
    nur('zitrus', ['mittelmeer', 'sueditalien', 'florida', 'kalifornien', 'jordanien']),
  ].filter(Boolean);
  ok(!wo.length, `was es nur an wenigen Orten gibt, steht nur dort (falsch: ${kurz(wo)})`);
  const kalt = ['finnland', 'lappland', 'norwegen', 'schweden', 'schottland', 'irland'].flatMap((k) => ['mais', 'rebe', 'sonnenblume', 'soja', 'hopfen', 'spargel'].filter((n) => felder(k)[n]).map((n) => `${NAME[n]} in ${GEGENDEN[k].name}`));
  ok(!kalt.length, `im Norden stehen weder Mais noch Reben noch Sonnenblumen (falsch: ${kurz(kalt)})`);
}

// --- 3. Strecken ---------------------------------------------------------------------------------------------------------
console.log('3. Strecken');
{
  const strecken = edges.filter((e) => e.kind === 'land').map((e) => ({ kind: e.kind, de: e.i * 2, s0: 0, s1: edgeLen(e), len: edgeLen(e), node: e.b, cc: nodes[e.a].cc }));
  const soll = new Map();
  const ist = new Map();
  const fremd = [];
  const folge = { gleich: 0, n: 0 };
  let felderZahl = 0, hoehenfehler = 0;
  let anders = 0;
  for (const sec of strecken) {
    const F = fieldsOf(sec).filter((f) => !f.wiese); // (die Wiesen dazwischen: weide-test)
    const zufall = Math.random;
    let gezogen = 0;
    Math.random = () => (gezogen++, 0.5);
    if (JSON.stringify(fieldsOf({ ...sec })) !== JSON.stringify(fieldsOf(sec)) || gezogen) anders++;
    Math.random = zufall;
    for (const side of [-1, 1]) {
      const R = F.filter((f) => f.side === side && !f.hinten);
      for (let i = 1; i < R.length; i++) {
        if (R[i].s0 - R[i - 1].s1 > 10) continue;
        folge.n++;
        if (R[i].crop === R[i - 1].crop) folge.gleich++;
      }
    }
    for (const f of F) {
      felderZahl++;
      const { key, h } = gegendBei(sec, f.s0 + 30 - sec.s0);
      if (f.hoehe !== h) hoehenfehler++;
      const A = felder(key);
      const n = CROPS[f.crop].name;
      if (!A[n]) fremd.push(`${n} in ${key}`);
      ist.set(n, (ist.get(n) || 0) + 1);
      for (const m in A) soll.set(m, (soll.get(m) || 0) + A[m]);
    }
  }
  ok(felderZahl && !hoehenfehler, `Höhe der Felder aus dem Geländeraster für die Obstreihen (abweichend: ${hoehenfehler})`);
  ok(!fremd.length && !anders, `${strecken.length} Landstraßen mit ${felderZahl} Feldern, auf jedem wächst etwas aus seiner Gegend, in jeder Fahrt dasselbe (falsch: ${kurz(fremd)}; ${anders} Abweichungen)`);
  // Streuung einer Zählung: höchstens dreimal ihre Wurzel daneben (und ein Feld)
  const weg = [...soll].filter(([n, v]) => Math.abs((ist.get(n) || 0) - v) > 3 * Math.sqrt(v) + 1).map(([n, v]) => `${n} ${ist.get(n) || 0} statt ${v.toFixed(0)}`);
  ok(!weg.length, `… in den Anteilen der Gegenden (daneben: ${kurz(weg)})`);
  // Vor einer Großstadt liegt ihre Vorstadt (xxl/vorstadt.js) und kein Feld: an den Zubringern hin und zurück, an den Landstraßen
  const stadt = (n) => nodes[n].places.some(({ place, zubKm }) => zubKm < 1.5 && places[place].pop >= VORSTADT.pop);
  const wege = places.filter((p) => p.pop >= VORSTADT.pop).flatMap((p) => [false, true].map((back) => {
    const len = zubLen(p.zubKm);
    return { sec: { kind: 'zub', place: p.i, node: p.node, back, s0: 0, s1: len, len, cc: p.cc }, anfang: back, ende: !back };
  }));
  for (const sec of strecken) for (const de of [sec.de, sec.de ^ 1]) wege.push({ sec: { ...sec, de }, anfang: stadt(deFrom(de)), ende: stadt(deTo(de)) });
  const davor = wege.filter((w) => w.anfang || w.ende);
  const drin = davor.flatMap(({ sec, anfang, ende }) => fieldsOf(sec).filter((f) => (anfang && f.s0 < VORSTADT.lang) || (ende && f.s1 > sec.s1 - VORSTADT.lang)).map((f) => `${sec.kind} ${places[sec.place]?.name ?? sec.de} bei ${Math.round(f.s0)}`));
  const danach = davor.reduce((a, { sec }) => a + fieldsOf(sec).length, 0);
  ok(!drin.length && davor.length > 146 && danach > 20, `an ${davor.length} Wegen in eine Großstadt bleiben die ${VORSTADT.lang} m vor dem Ort frei, davor liegen ${danach} Felder und Weiden (drin: ${kurz(drin)})`);
  // Endet ein Stück der Landstraße gerade 10 cm hinter dem Anfang eines hohen Felds oder beginnt es 10 cm vor dessen Ende, steht
  // darin trotzdem die Wand, mit der das Feld abschließt (24.12.2026: was schmaler war als 25 cm, blieb weg)
  const stoffe = new Proxy({ pave: () => ({}) }, { get: (t, k) => (t[k] ??= { name: String(k), isMaterial: true }) });
  const ohneWand = [];
  let enden = 0;
  for (const sec of strecken) {
    const f = fieldsOf(sec).find((q) => !q.wiese && CROPS[q.crop].h > 0.4 && blockAb(q, CROPS[q.crop], 1) < q.d1 - 0.5);
    if (!f || enden >= 60) continue;
    for (const [a, b, s] of [[f.s0 - 8, f.s0 + 0.1, f.s0], [f.s1 - 0.1, f.s1 + 8, f.s1]]) {
      enden++;
      let wand = false;
      buildPiece(stoffe, { ...sec, profile: 'land', link: {} }, null, null, a, b, false).traverse((o) => {
        if (!o.isMesh || o.material !== stoffe.field) return;
        const { position: P, normal: N } = o.geometry.attributes;
        for (let i = 0; i < P.count; i++) wand ||= Math.abs(N.getZ(i)) > 0.5 && P.getY(i) > 0.3 && Math.abs(P.getZ(i) + s - a) < 0.01;
      });
      if (!wand) ohneWand.push(`${CROPS[f.crop].name} bei ${Math.round(s)} m`);
    }
  }
  ok(!ohneWand.length && enden > 30, `an ${enden} Enden hoher Felder steht die Wand auch dann, wenn nur 10 cm davon im Stück der Straße liegen (offen: ${kurz(ohneWand)})`);
  ok(folge.gleich / folge.n < 0.36, `nur ${pct(folge.gleich / folge.n)} der Felder haben daneben noch einmal dieselbe Frucht (höchstens 36 %; an der Mosel steht wirklich Rebe neben Rebe)`);
}

// --- 4. Pflanzen -----------------------------------------------------------------------------------------------------------
console.log('4. Pflanzen');
/** Lage eines gesetzten Stücks: Ausdehnung quer (d, Abstand vom Straßenrand), längs (s) und hoch, in Nahform. */
function ausdehnung(side, art, d, s, rot, [sx, sy, sz], y) {
  const g = pflanzGeo(art);
  const P = g.attributes.position;
  const nah = g.userData.formen[0];
  const [c, q] = [Math.cos(rot), Math.sin(rot)];
  const out = { d0: Infinity, d1: -Infinity, s0: Infinity, s1: -Infinity, y0: Infinity, y1: -Infinity };
  for (let i = nah.start; i < nah.start + nah.count; i++) {
    const v = g.index ? g.index.getX(i) : i;
    const [px, py, pz] = [P.getX(v) * sx, P.getY(v) * sy + y, P.getZ(v) * sz];
    const dd = d + side * (px * c + pz * q);
    const ds = s - (-px * q + pz * c);
    out.d0 = Math.min(out.d0, dd);
    out.d1 = Math.max(out.d1, dd);
    out.s0 = Math.min(out.s0, ds);
    out.s1 = Math.max(out.s1, ds);
    out.y0 = Math.min(out.y0, py);
    out.y1 = Math.max(out.y1, py);
  }
  return out;
}
{
  // so hoch steht die Frucht im Hochsommer (Meter); Reben und Hopfen am Draht, Obst und Oliven als niedrige Bäume
  const HOCH = {
    weizen: [0.6, 1.05], gerste: [0.55, 1.05], roggen: [1.1, 1.6], hafer: [0.6, 1.15], raps: [1.0, 1.45], mais: [1.9, 2.8], sonnenblume: [1.3, 2.1], hirse: [0.9, 1.6], zuckerrohr: [2.4, 4],
    klee: [0.2, 0.5], ruebe: [0.35, 0.65], kartoffel: [0.4, 0.75], kohl: [0.25, 0.6], gemuese: [0.25, 0.55], lavendel: [0.4, 0.8], spargel: [0.25, 0.8], tulpe: [0.3, 0.6], rebe: [1.6, 2.3],
    hopfen: [6, 7.5], obst: [2, 4.4], zitrus: [2, 4.6], olive: [2.6, 5.5], reis: [0.35, 0.9], kuerbis: [0.25, 0.7], soja: [0.55, 1.05], baumwolle: [0.65, 1.3], lein: [0.45, 0.9], mohn: [0.6, 1.2],
  };
  const hoehe = [];
  const block = [];
  const raus = [];
  const naht = [];
  const kehrt = [];
  const schwebt = [];
  let stuecke = 0;
  for (const C of CROPS) {
    if (!C.art && !C.ballen) continue;
    let oben = 0;
    for (const side of [-1, 1]) {
      for (const along of [false, true]) {
        for (const [s0, s1, d1] of [[1000, 1034, 34], [1000, 1127, 90]]) {
          const f = { side, s0, s1, d0: 6.4, d1, crop: crop(C.name), along, hinten: false };
          const ganz = [];
          bestelle(f, C, s0, s1, (...p) => ganz.push(p));
          if (!ganz.length) raus.push(`${C.name}: leer`);
          // an der Naht zweier Stücke (Landstraße 60 m, Autobahn 100 m) dieselben wie auf dem ganzen Feld
          for (const m of [s0 + 13.37, s0 + 20, (s0 + s1) / 2]) {
            const teile = [];
            bestelle(f, C, s0, m, (...p) => teile.push(p));
            bestelle(f, C, m, s1, (...p) => teile.push(p));
            const key = (p) => JSON.stringify(p);
            if (teile.map(key).sort().join() !== ganz.map(key).sort().join()) naht.push(`${C.name} bei ${m}`);
          }
          for (const [art, d, s, rot, mass, , y] of ganz) {
            stuecke++;
            const a = ausdehnung(side, art, d, s, rot, mass, y ?? 0);
            // zur Straße hin höchstens 90 cm über den Rand (die Blätter vom Mais hängen über), an den Enden 1,3 m
            if (a.d0 < f.d0 - 0.9 || a.d1 > d1 + 1.6 || a.s0 < s0 - 1.3 || a.s1 > s1 + 1.3) raus.push(`${C.name} ${side > 0 ? 'rechts' : 'links'}${along ? ' längs' : ''}: ${f2(f.d0 - a.d0)} zur Straße, ${f2(a.d1 - d1)} nach hinten, ${f2(s0 - a.s0)} und ${f2(a.s1 - s1)} an den Enden`);
            // (wo der Bestand gleich dahinter als Block steht, dürfen es auch nur die Blüten sein, die über ihn schauen)
            const boden = C.vorn || C.baum ? 0 : C.h;
            if (a.y0 > boden + 0.05) schwebt.push(`${C.name} ${f2(a.y0)}`);
            if (art !== 'ballen') oben = Math.max(oben, a.y1);
            // die Vorderseite (+x des Modells) zur Straße, dem Wagen entgegen oder von ihm weg, nie zum Feld hin
            if (!C.baum && art !== 'ballen' && side * Math.cos(rot) > 1e-6) kehrt.push(`${C.name} ${side > 0 ? 'rechts' : 'links'} ${f2(rot)}`);
          }
        }
      }
    }
    if (C.art) {
      const [von, bis] = HOCH[C.name];
      if (oben < von || oben > bis) hoehe.push(`${C.name} ${f2(oben)} m statt ${von} bis ${bis}`);
      // der Rand verdeckt die Kante des Blocks dahinter und überragt ihn nicht weit
      if (C.h && (oben < C.h * 0.98 || oben > C.h * 1.75 + 0.15)) block.push(`${C.name}: Pflanzen ${f2(oben)} m, Block ${C.h} m`);
    }
  }
  ok(!hoehe.length, `jede Frucht ist so hoch wie in echt, vom Kohl (0,3 m) bis zum Hopfen (7 m) (falsch: ${kurz(hoehe)})`);
  ok(!block.length, `die Pflanzen am Rand sind so hoch wie der Bestand hinter ihnen (falsch: ${kurz(block)})`);
  ok(!raus.length && !schwebt.length, `${stuecke} Stücke: Jedes steht auf seinem Feld und am Boden (daneben: ${kurz([...new Set(raus)], 4)}; schwebt: ${kurz([...new Set(schwebt)])})`);
  ok(!kehrt.length, `jedes zeigt seine Vorderseite nach außen (falsch: ${kurz([...new Set(kehrt)])})`);
  ok(!naht.length, `an der Naht zweier Stücke fehlt keins und steht keins doppelt (falsch: ${kurz([...new Set(naht)])})`);
}

// --- 5. Flächen ------------------------------------------------------------------------------------------------------------
console.log('5. Flächen');
{
  const verkehrt = [];
  const loch = [];
  const gross = [];
  const naht = [];
  const bunt = [];
  let n = 0;
  const X = (side, [d, s, y]) => [side * d, y, -s];
  const kreuz = (a, b, c) => {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const C of CROPS) {
    for (const side of [-1, 1]) {
      for (const along of [false, true]) {
        for (const weit of [1, 0.6]) {
          const f = { side, s0: 2000, s1: 2093, d0: 6.4, d1: 71, crop: crop(C.name), along, hinten: false };
          const wer = `${C.name} ${side > 0 ? 'rechts' : 'links'}${along ? ' längs' : ''}`;
          const sammle = (a, b, bezug) => {
            const L = [];
            feldFlaechen(f, C, a, b, { bezug, schritt: 8, weit }, (E, farben, us, v, nn) => L.push({ E: E.map((e) => [...e]), farben: [...farben], us: [...us], v, nn }));
            return L;
          };
          const L = sammle(f.s0, f.s1, 2000);
          n += L.length;
          const dv = blockAb(f, C, weit);
          const flaeche = { boden: 0, oben: 0, vorn: 0, ende: 0 };
          for (const { E, nn } of L) {
            const P = E.map((e) => X(side, e));
            for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) {
              const k = kreuz(P[a], P[b], P[c]);
              if (mal(k, nn) <= 0) verkehrt.push(`${wer}: Vorderseite`);
              const A = Math.hypot(...k) / 2;
              const wand = Math.abs(k[1]) < 1e-9;
              const laengs = E.every((e) => e[0] === E[0][0]);
              flaeche[!wand ? (E[0][2] === FELD_Y ? 'boden' : 'oben') : laengs ? 'vorn' : 'ende'] += A;
              // die Seiten zeigen vom Feld weg
              if (wand) {
                const m = P.reduce((q, p) => q.map((v, i) => v + p[i] / 4), [0, 0, 0]);
                const mitte = [side * ((dv + f.d1) / 2), C.h / 2, -(f.s0 + f.s1) / 2];
                if (mal([m[0] - mitte[0], 0, m[2] - mitte[2]], [nn[0], 0, nn[2]]) <= 0) verkehrt.push(`${wer}: Seite nach innen`);
              }
            }
            const breit = Math.max(...E.map((e) => e[0])) - Math.min(...E.map((e) => e[0]));
            const lang = Math.max(...E.map((e) => e[1])) - Math.min(...E.map((e) => e[1]));
            if (breit > FELD_QUER + 1e-6 || lang > 8 + 1e-6) gross.push(`${wer} ${f2(breit)} × ${f2(lang)} m`);
          }
          // Boden und Oberseite decken das Feld genau, die Seiten reichen vom Boden bis zur Oberseite
          const len = f.s1 - f.s0;
          const block = C.h && dv < f.d1 - 0.5;
          const soll = { boden: (dv - f.d0) * len, oben: block ? (f.d1 - dv) * len : 0, vorn: block ? len * (C.h + 0.05) : 0, ende: block ? 2 * (f.d1 - dv) * (C.h + 0.05) : 0 };
          for (const k in soll) if (Math.abs(flaeche[k] - soll[k]) > 0.01) loch.push(`${wer}: ${k} ${f2(flaeche[k])} statt ${f2(soll[k])} m²`);
          // zwei Stücke, jedes mit seinem eigenen Bezug: dieselbe Fläche, die Reihen laufen durch
          const m = 2050;
          const [A, B] = [sammle(f.s0, m, 2000), sammle(m, f.s1, m)];
          const kante = (Q) => {
            const out = new Map();
            for (const { E, us, v } of Q) E.forEach((e, i) => e[1] === m && out.set(`${e[0].toFixed(3)} ${e[2]} ${v.toFixed(4)}`, (((us[i] % 1) + 1) % 1).toFixed(4)));
            return out;
          };
          const [ka, kb] = [kante(A), kante(B)];
          const eins = (a, b) => Math.abs(a - b) < 2e-3 || Math.abs(Math.abs(a - b) - 1) < 2e-3;
          for (const [k, u] of ka) if (!kb.has(k) || !eins(+u, +kb.get(k))) naht.push(`${wer} bei ${k}`);
          if (ka.size !== kb.size || !ka.size) naht.push(`${wer}: ${ka.size} und ${kb.size} Ecken`);
          // was hinter einer Rampe vom Feld übrig ist (scenery.js feldStuecke), hat die Farben des ganzen Felds
          const farben = (g) => {
            const S = new Set();
            feldFlaechen(g, C, g.s0, g.s1, { weit }, (E, F, us, v) => F.forEach((c) => S.add(`Fläche ${v.toFixed(3)} ${c.map((q) => q.toFixed(4))}`)));
            bestelle(g, C, g.s0, g.s1, (art, d, s, rot, mass, rgb) => S.add(`${art} ${rgb.map((q) => q.toFixed(4))}`), { weit });
            return S;
          };
          const ganz = farben(f);
          for (const q of farben({ ...f, s0: 2041, saat: f.s0 })) if (!ganz.has(q)) bunt.push(`${wer}: ${q}`);
        }
      }
    }
  }
  ok(!verkehrt.length, `${n} Vierecke: Die Vorderseite zeigt nach oben oder vom Feld weg (falsch: ${kurz([...new Set(verkehrt)])})`);
  ok(!loch.length, `Boden, Oberseite und Seiten schließen dicht aneinander (falsch: ${kurz(loch)})`);
  ok(!gross.length, `keins ist breiter als ${FELD_QUER} m oder länger als 8 m, sonst bliebe es in der Kurve gerade (falsch: ${kurz([...new Set(gross)])})`);
  ok(!naht.length, `an der Naht zweier Stücke laufen die Reihen weiter (falsch: ${kurz([...new Set(naht)], 4)})`);
  ok(!bunt.length, `ein Feld, das eine Rampe zerschneidet, hat davor und dahinter dieselben Farben (falsch: ${kurz([...new Set(bunt)], 4)})`);
}

// --- 6. Kosten ---------------------------------------------------------------------------------------------------------------
console.log('6. Kosten');
for (const [wo, weit] of [['land', 1], ['autobahn', 0.6]]) {
  const teuer = [];
  let max = [0, ''];
  for (const C of CROPS) {
    for (const along of [true, false]) {
      const n = {};
      bestelle({ side: 1, s0: 0, s1: 400, d0: 6, d1: 86, along, hinten: false }, C, 100, 200, (art) => (n[art] = (n[art] ?? 0) + 1), { weit });
      const k = stueckKosten(n, wo);
      if (k > max[0]) max = [k, C.name];
      if (k > 1) teuer.push(`${C.name} ${f2(k)}`);
    }
  }
  ok(!teuer.length && max[0] > 0.5, `${wo === 'land' ? 'Landstraße' : 'Autobahn'}: Kein Feld kostet mehr als der alte Mischwald (das teuerste, ${max[1]}, ${pct(max[0])}; darüber: ${kurz(teuer)})`);
}

// --- 7. Autobahn -----------------------------------------------------------------------------------------------------------------
console.log('7. Autobahn');
{
  // Die erfundenen Gegenden dürfen bei der nächsten Rüttelrunde nicht als echte Anbaugebiete zählen.
  const vorher = Object.keys(FLUR);
  try {
    // jede Frucht allein auf allen Feldern beider Seiten: So voll wird es höchstens
    for (const C of CROPS) FLUR[`nur ${C.name}`] = { anteile: { [C.name]: 1 } };
    pruefeAutobahn();
  } finally {
    for (const C of CROPS) delete FLUR[`nur ${C.name}`];
  }
  ok(JSON.stringify(Object.keys(FLUR)) === JSON.stringify(vorher), 'nach der Autobahnprobe gibt es wieder genau die echten Anbaugebiete');
}

function pruefeAutobahn() {
  const sc = new Scenery(new THREE.Group());
  sc.kinds = () => ['feld', 'feld'];
  sc.bestand = () => ({ key: 'oberland', ort: { h: 750 } });
  const acker = sc.planFields(7);
  ok(acker.length && acker.every(([, , , , f]) => f.hoehe === 750), 'Auch am Autobahnrand erreicht die Höhe den Feldplan');
  let key = 'mitte';
  sc.bestand = () => ({ wald: BESTAENDE.mischwald, gegend: GEGENDEN[key] ?? GEGENDEN.mitte, key });
  const M = new THREE.Matrix4();
  const p = new THREE.Vector3();
  /** Was von der Art im Abschnitt k steht: [x, s] je Stück. */
  const steht = (k, art) => {
    const T = sc.inst[art];
    const out = [];
    for (let j = k * T.cap; j < (k + 1) * T.cap; j++) {
      p.setFromMatrixPosition(M.fromArray(T.mat, j * 16));
      if (p.x || p.z) out.push([p.x, -p.z]);
    }
    return out;
  };
  /** Die hohen Ecken der Äcker im Abschnitt k: [x, s]. */
  const block = (k) => {
    const m = sc.slots[k].items.find((q) => q.name === 'Äcker');
    if (!m) return [];
    const P = m.geometry.attributes.position;
    const out = [];
    for (let i = 0; i < (m.geometry.drawRange.count / 6) * 4; i++) if (P.getY(i) > 0.5) out.push([P.getX(i), -(P.getZ(i) + m.position.z)]);
    return out;
  };
  const voll = [];
  let engste = [0, ''];
  let flaechen = 0;
  for (const C of CROPS) {
    key = `nur ${C.name}`;
    const art = C.art ?? (C.ballen ? 'ballen' : null);
    for (let k = 1; k < 16; k++) {
      sc.buildSlot(k, k);
      const m = sc.slots[k].items.find((q) => q.name === 'Äcker');
      flaechen = Math.max(flaechen, m.geometry.drawRange.count / m.geometry.index.count);
      if (!art) continue;
      const belegt = steht(k, art).length / sc.inst[art].cap;
      if (belegt >= 1) voll.push(`${art} bei ${C.name}`);
      if (belegt > engste[0]) engste = [belegt, `${art} bei ${C.name}`];
    }
  }
  ok(!voll.length && engste[0] > 0.5, `auch wo auf beiden Seiten nur eine Frucht steht, ist für jede Pflanze Platz, am engsten wird es für ${engste[1]} (${pct(engste[0])} belegt; voll: ${kurz([...new Set(voll)])})`);
  ok(flaechen > 0.2 && flaechen < 0.97, `… und für jede Fläche (${pct(flaechen)} belegt)`);

  // Eine Rampe schräg durch die Äcker rechts und ein fremdes Gebiet quer dazu: Dort bleibt der Mais flach, daneben steht er
  key = 'nur mais';
  const rampe = (x, s) => Math.abs(x - 30 - Math.abs((s % 700) - 350) * 0.3) < 13.3 || (s % 370 > 203 && s % 370 < 229);
  sc.keepOut = rampe;
  let [drin, daneben, hochDrin, hochDaneben] = [0, 0, 0, 0];
  const naht = [];
  let vorige = null;
  for (let k = 1; k < 16; k++) {
    sc.buildSlot(k, k);
    for (const [x, s] of steht(k, 'mais')) rampe(x, s) ? drin++ : daneben++;
    for (const [x, s] of block(k)) rampe(x, s) ? hochDrin++ : hochDaneben++;
    // an der Grenze zweier Abschnitte steht der Block auf beiden Seiten oder auf keiner (oder er endet mit einer Wand)
    const kante = (von, s) => new Set(block(von).filter((q) => Math.abs(q[1] - s) < 1e-3).map((q) => q[0].toFixed(2)));
    if (vorige !== null) {
      const [A, B] = [kante(vorige, k * SEG), kante(k, k * SEG)];
      const wand = (q) => sc.slots[q].items.find((i) => i.name === 'Äcker');
      for (const [von, S, T] of [[vorige, A, B], [k, B, A]]) {
        for (const x of S) {
          if (T.has(x)) continue;
          // hier endet der Block: Er braucht dort eine Wand (Normale längs der Straße)
          const m = wand(von);
          const { position: P, normal: N } = m.geometry.attributes;
          let da = false;
          for (let i = 0; i < (m.geometry.drawRange.count / 6) * 4; i++) da ||= Math.abs(N.getZ(i)) > 0.5 && P.getX(i).toFixed(2) === x && Math.abs(-(P.getZ(i) + m.position.z) - k * SEG) < 1e-3;
          if (!da) naht.push(`${k * SEG} m, x = ${x}`);
        }
      }
    }
    vorige = k;
  }
  ok(drin === 0 && hochDrin === 0 && daneben > 100 && hochDaneben > 1000, `wo eine Rampe durch den Acker führt, bleibt er flach (${drin} Stück Mais und ${hochDrin} Ecken des Blocks darauf, ${daneben} und ${hochDaneben} daneben)`);
  ok(!naht.length, `an der Grenze zweier Abschnitte ist der Bestand nirgends offen (offen: ${kurz(naht)})`);
  sc.keepOut = null;
  // Auch wo nur ein paar Zentimeter eines Felds im Abschnitt davor liegen, gehören sie dazu (24.12.2026, Codex: 304 ließ die
  // letzten 49 cm des Weizens weg, 305 baute ab der Grenze ohne Stirnseite; die Weide verlor so ihren Querzaun). Trocken und
  // mit Streifen Wasser, über 5.000 Abschnitte
  for (const [art, was] of [['feld', 'Äcker'], ['wiese', 'Weiden']]) {
    sc.kinds = () => [art, art];
    key = 'mitte';
    for (const wet of [null, (x, s) => (s + Math.abs(x) * 0.03) % 253 < 10]) {
      sc.wet = wet;
      const felder = new Map();
      let winzig = 0;
      for (let k = 4; k < 5000; k++) {
        for (const [x0, , a, b, f] of sc.planFields(k)) {
          const id = `${x0.toFixed(3)} ${f.s0.toFixed(3)} ${f.s1.toFixed(3)}`;
          felder.set(id, (felder.get(id) ?? 0) + b - a);
          if (b - a < 0.5) winzig++;
        }
      }
      // (die Ränder der Probe: was vor ihr beginnt oder nach ihr endet)
      const offen = [...felder].map(([id, lang]) => [...id.split(' ').map(Number), lang]).filter(([, a, b, lang]) => a > 4 * SEG && b < 5000 * SEG && Math.abs(lang - (b - a)) > 0.01);
      ok(!offen.length && winzig > 5, `${felder.size} ${was}${wet ? ' zwischen Bächen' : ''}: Die Stücke der Abschnitte ergeben zusammen das ganze Feld, auch wo eins davon keinen halben Meter lang ist (${winzig}; offen: ${kurz(offen.map(([, a, b]) => `${f2(a)} bis ${f2(b)}`), 3)})`);
    }
  }
  sc.kinds = () => ['feld', 'feld'];
  sc.wet = null;
  let bruecken = 0;
  let auf = 0;
  for (const k of [15, 38, 61, 84]) {
    sc.buildSlot(k % 16, k);
    const { overpass } = sc.slots[k % 16];
    if (overpass === null) continue;
    bruecken++;
    for (const [x, s] of [...steht(k % 16, 'mais'), ...block(k % 16)]) if (onBridgeLand(x, s - overpass, 1)) auf++;
  }
  ok(bruecken > 1 && auf === 0, `… und auf den Dämmen und Wegen von ${bruecken} Überführungen steht auch nichts (${auf})`);
}

// --- 8. In der Welt --------------------------------------------------------------------------------------------------------------------
console.log('8. In der Welt');
{
  const { makeWorld } = await import('./lib/xxlwelt.mjs');
  const { flaechen } = await import('./lib/boden.mjs');
  const { places } = await import('../src/map/graph.js');
  const W = makeWorld({ traffic: false, gegen: false });
  const X = W.xxl;
  const acker = new Set([X.mats.field, W.scenery.mats.field]);
  const ort = (name) => places.find((p) => p.name === name);
  const M = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const R = 140; // so weit um den Wagen (m)
  let hohe = 0; // hohe Flächen
  let stuecke = 0;
  const arten = new Set();
  const falsch = [];
  let wege = 0;
  /** Weiter, bis der Wagen vor dem nächsten Acker mit hohen Pflanzen steht (höchstens 9 km). */
  const zumAcker = () => {
    for (let i = 0; i < 6; i++) {
      let s = Infinity;
      const nimm = (s0, C) => {
        if (s0 > W.p.s + 170 && (C.art || C.h || C.ballen)) s = Math.min(s, s0);
      };
      for (const sec of X.trip.cur.sections) for (const f of fieldsOf(sec)) if (!f.wiese) nimm(f.s0, CROPS[f.crop]);
      if (X.view?.role === 'cur') for (let k = Math.ceil(W.p.s / SEG) + 2; k < W.p.s / SEG + 12; k++) for (const [, , s0, , f] of W.scenery.planFields(k)) if (!f.wiese) nimm(s0, CROPS[f.crop]);
      X.advance(W.p, s < Infinity ? s - 20 - W.p.s : 1500, 20);
      W.step(1, 30); // (die Szenerie der Autobahn baut mit)
      if (s < Infinity) return;
    }
  };
  for (const [von, nach] of [['Cuxhaven', 'Stade'], ['Magdeburg', 'Hannover'], ['Ingolstadt', 'München'], ['Uelzen', 'Gifhorn'], ['Koblenz', 'Zilshausen'], ['Hameln', 'Hannover'], ['Arles', 'Nîmes'], ['Amsterdam', 'Rotterdam']]) {
    wege++;
    W.start(ort(von));
    X.trip.setTarget(ort(nach).i, true);
    for (let halt = 0; halt < 6; halt++) {
      zumAcker();
      const boden = flaechen(W.scene, W.p.x, 0, R + 8);
      const nah = () => Math.abs(p.x - W.p.x) < R && Math.abs(p.z) < R;
      const melde = (was) => falsch.push(`${was} zwischen ${von} und ${nach}, km ${(W.p.s / 1000).toFixed(1)}, x ${p.x.toFixed(1)} z ${p.z.toFixed(1)} auf ${boden(p.x, p.z).map((h) => `${h[1].name || h[1].parent?.name || h[1].type} (${f2(h[0])} m)`).join(' und ') || 'nichts'}`);
      /** Liegt unter dem Punkt p eine Straße, ein Weg, ein Fluss: irgendetwas außer Wiese und Acker? */
      const fremd = () => boden(p.x, p.z).some((h) => !acker.has(h[1].material) && h[1] !== X.ground.mesh);
      W.scene.traverse((o) => {
        const art = o.isInstancedMesh && o.visible && FLURSACHEN.find((n) => o.name === `XXL-${n}` || o.name === `Rand:${n}`);
        if (art) {
          const { min, max } = o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox);
          for (let i = 0; i < (o.userData.rowTotal ?? o.count); i++) {
            o.getMatrixAt(i, M);
            M.premultiply(o.matrixWorld);
            // der Fuß, eine Handbreit hinter der Vorderseite: Dort fängt der Acker an
            p.set(-0.2, 0, 0).applyMatrix4(M);
            if (!nah()) continue;
            stuecke++;
            arten.add(art);
            if (!boden(p.x, p.z).some((h) => acker.has(h[1].material))) melde(`${art} ohne Acker`);
            for (const [u, v] of [[-0.2, 0], [min.x, min.z], [max.x, min.z], [min.x, max.z], [max.x, max.z]]) {
              p.set(u, 0, v).applyMatrix4(M);
              if (!fremd()) continue;
              melde(art);
              break;
            }
          }
        } else if (o.isMesh && !o.isInstancedMesh && acker.has(o.material) && o.visible) {
          // die Oberseite eines Bestands: die Mitte jedes Dreiecks über Kniehöhe
          const P = o.geometry.attributes.position;
          const I = o.geometry.index;
          const n = Math.min(I ? I.count : P.count, o.geometry.drawRange.start + o.geometry.drawRange.count);
          for (let i = o.geometry.drawRange.start; i + 2 < n; i += 3) {
            const [a, b, c] = [0, 1, 2].map((k) => (I ? I.getX(i + k) : i + k));
            if (Math.min(P.getY(a), P.getY(b), P.getY(c)) < 0.4) continue;
            p.set((P.getX(a) + P.getX(b) + P.getX(c)) / 3, 0, (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3).applyMatrix4(o.matrixWorld);
            if (!nah()) continue;
            hohe++;
            if (fremd()) melde('hoher Bestand');
          }
        }
      });
    }
  }
  ok(!falsch.length && stuecke > 2000 && hohe > 2000 && arten.size >= 7, `${stuecke} Pflanzen von ${arten.size} Arten und ${hohe} Flächen hoher Bestände, auf ${wege} Fahrten (${[...arten].join(", ")}): alle auf ihrem Acker, keine auf einer Straße, einem Weg oder im Fluss (falsch: ${kurz(falsch, 8)})`);
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);

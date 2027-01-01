// Die Weiden und Wiesen der Gegenden (src/world/xxl/weide.js, kit/weidetiere.js, kit/weidesachen.js), ohne Grafik:
// node tools/weide-test.mjs [--plaetze]
//   1. Namen: Jede Gegend hat ihre Weiden; jede Wiese, jedes Tier, jeder Zaun und jedes Heu kommt vor. In
//      plan/GEGENDEN.md steht mit Quelle, welche Tiere wo stehen.
//   2. Vorbild: Wofür eine Gegend bekannt ist, das steht dort und nirgends sonst (Heidschnucken, Longhorns, Schober).
//   3. Strecken: Auf jeder Fahrt dieselben Weiden, in den Anteilen der Tabelle, und jede Straße hat andere Höfe.
//   4. Modelle: Die Tiere stehen mit den Füßen am Boden, sind so groß wie in echt und in jeder Entfernung sparsam genug.
//   5. Aufstellen: Der Zaun ist rundum zu, alles steht drinnen, kein Tier steckt im anderen, im Zaun, im Baum oder im Heu,
//      und an der Naht zweier Stücke der Straße fehlt nichts und steht nichts doppelt.
//   6. Kosten: Keine Weide kostet die Grafikkarte mehr als der Mischwald, der bis zum 24.12.2026 überall stand.
//   7. Autobahn: Der Vorrat an Plätzen (scenery.js) reicht in jeder Gegend; auf Rampen und Überführungen weidet nichts.
//   8. In der Welt: Auf Fahrten durch acht Gegenden steht jedes Tier auf seiner Weide, keins auf einer Straße, einem Weg
//      oder in einem Fluss, und die Herden sind genäht, bevor man sie sieht.
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { nodes, edges, edgeLen, places } = await import('../src/map/graph.js');
const { loadLandscape } = await import('../src/map/landscape.js');
const { GEGENDEN } = await import('../src/world/xxl/gegend.js');
const { BESTAENDE } = await import('../src/world/xxl/bestand.js');
const { GRUPPE, RASSEN, WEIDEN, WIESEN, beweide, herdenVon } = await import('../src/world/xxl/weide.js');
const { fieldsOf } = await import('../src/world/xxl/fieldplan.js');
const { HERDEN, herde, herdeRaten } = await import('../src/world/kit/weidetiere.js');
const { WEIDESACHEN, ZAUN } = await import('../src/world/kit/weidesachen.js');
const { ARTEN } = await import('../src/world/kit/baumarten.js');
const { FLUR, TIERE, pflanzGeo, stueckKosten } = await import('../src/world/xxl/pflanzen.js');
const { SEG, Scenery, onBridgeLand } = await import('../src/world/scenery.js');

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const pct = (v) => `${(100 * v).toFixed(0)} %`;
const f2 = (v) => v.toFixed(2);
const kurz = (L, n = 6) => (L.length > n ? `${L.slice(0, n).join('; ')} … (${L.length})` : L.join('; ')) || 'keine';
await loadLandscape();

// --- 1. Namen ----------------------------------------------------------------------------------------------------------
console.log(`1. ${Object.keys(WEIDEN).length} Gegenden, ${Object.keys(WIESEN).length} Arten Grünland, ${Object.keys(RASSEN).length} Rassen, ${TIERE.length} Herden`);
/** So heißen die Tiere in plan/GEGENDEN.md. */
const NAME = {
  schwarzbunt: 'Schwarzbunte', rotbunt: 'Rotbunte', fleckvieh: 'Fleckvieh', braunvieh: 'Braunvieh', hochland: 'Hochlandrind', steppenrind: 'Graurinder', longhorn: 'Longhorn', angus: 'Angus', angler: 'Angler Rind',
  hoehenvieh: 'Rotes Höhenvieh', gelbvieh: 'Gelbvieh', glanrind: 'Glanrind', limpurger: 'Limpurger', murnauer: 'Murnau-Werdenfelser', grauvieh: 'Grauvieh', charolais: 'Charolais', limousin: 'Limousin',
  blonde: "Blonde d'Aquitaine", belgier: 'Weißblaue Belgier', piemonteser: 'Piemonteser', chianina: 'Chianina', rotvieh: 'Rotvieh', asturier: 'Asturische Rinder', alentejaner: 'rotbraune Rinder', barrosa: 'Barrosã',
  kampfrind: 'Kampfrind', hereford: 'Hereford', brahman: 'Brahman', jersey: 'Jersey', wagyu: 'Wagyū', schaf: 'Schafe', deichschaf: 'Deichschafe', fuchsschaf: 'Coburger Fuchsschaf', gotlandschaf: 'Gotlandschaf',
  schwarzkopf: 'Schwarzköpfe', pommernschaf: 'Pommersches Landschaf', schnucke: 'Heidschnucken', ziege: 'Ziegen', waldziege: 'Thüringer Waldziege', schwarzeziege: 'schwarze Ziegen', brauner: 'Warmblut',
  bunte: 'Reitpferde', rappe: 'Rappen', schimmel: 'Schimmel', falbe: 'Fjordpferd', konik: 'Konik', haflinger: 'Haflinger', gans: 'Gänse',
};
const HEU = ['ballen', 'folie', 'silo', 'heumandl', 'heuwand', 'schober', 'schwad'];
{
  const plan = readFileSync(new URL('../plan/GEGENDEN.md', import.meta.url), 'utf8');
  const teil = plan.slice(plan.indexOf('## Was auf den Weiden steht'), plan.indexOf('## Windräder')).split('\n');
  const ohne = Object.keys(GEGENDEN).filter((k) => !WEIDEN[k]);
  const fremd = [];
  const da = { wiese: new Set(), rasse: new Set(), zaun: new Set(), heu: new Set() };
  for (const [key, W] of Object.entries(WEIDEN)) {
    if (!GEGENDEN[key]) fremd.push(key);
    for (const w of Object.keys(W.flaechen)) if (w !== 'offen') WIESEN[w] ? da.wiese.add(w) : fremd.push(`${key}: ${w}`);
    for (const r of [...Object.keys(W.tiere), ...Object.keys(W.hirt ?? {})]) RASSEN[r] ? da.rasse.add(r) : fremd.push(`${key}: ${r}`);
    for (const z of Object.keys(W.zaun)) ZAUN[z] ? da.zaun.add(z) : fremd.push(`${key}: ${z}`);
    for (const h of Object.keys(W.heu)) HEU.includes(h) ? da.heu.add(h) : fremd.push(`${key}: ${h}`);
  }
  for (const [n, r] of Object.entries(RASSEN)) {
    if (!HERDEN[r.stueck]) fremd.push(`${n}: ${r.stueck}`);
    for (const z of Object.keys(r.zaun ?? {})) ZAUN[z] ? da.zaun.add(z) : fremd.push(`${n}: ${z}`);
  }
  ok(!ohne.length && !fremd.length, `jede Gegend hat ihre Weiden, und alles darauf gibt es (ohne: ${kurz(ohne)}; unbekannt: ${kurz(fremd)})`);
  const uebrig = [
    ...Object.keys(WIESEN).filter((w) => !da.wiese.has(w)), ...Object.keys(RASSEN).filter((r) => !da.rasse.has(r)), ...HEU.filter((h) => !da.heu.has(h)),
    ...Object.keys(ZAUN).filter((z) => z !== 'gatter' && !da.zaun.has(z)), ...TIERE.filter((t) => t !== 'storch' && !Object.values(RASSEN).some((r) => r.stueck === t)),
  ];
  ok(!uebrig.length, `alles, was gebaut ist, steht irgendwo (übrig: ${kurz(uebrig)})`);
  // die bis zu drei Gegenden, in denen eine Rasse den größten Anteil der Tiere stellt, wie in der Spalte „Im Spiel vor allem in“
  const vorAllem = (r) => Object.entries(WEIDEN).map(([k, W], i) => {
    const alle = Object.entries(W.hirt ?? {}).reduce((A, [n, g]) => ({ ...A, [n]: (A[n] ?? 0) + g }), W.tiere);
    return [GEGENDEN[k].name, (alle[r] ?? 0) / Object.values(alle).reduce((a, b) => a + b, 0), i];
  }).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, 3).map(([n]) => n).join(', ');
  const zeile = (r) => teil.find((z) => z.startsWith(`| ${NAME[r]} |`)) ?? '';
  const stumm = Object.keys(RASSEN).filter((r) => !NAME[r] || !/\]\(https:\/\//.test(zeile(r)));
  const anders = Object.keys(RASSEN).filter((r) => !zeile(r).startsWith(`| ${NAME[r]} | ${vorAllem(r)} |`)).map((r) => `${NAME[r]}: ${vorAllem(r)}`);
  ok(teil.length > 50 && !stumm.length && !anders.length, `plan/GEGENDEN.md nennt zu allen ${Object.keys(RASSEN).length} Rassen, wo sie im Spiel vor allem stehen und woher das bekannt ist (ohne Quelle: ${kurz(stumm.map((r) => NAME[r] ?? r))}; anders: ${kurz(anders, 3)})`);
}

// --- 2. Vorbild --------------------------------------------------------------------------------------------------------
console.log('2. Vorbild (Quellen in plan/GEGENDEN.md)');
{
  /** Gegenden, in denen etwas vorkommt: was in tiere, hirt, zaun, heu oder flaechen steht. */
  const wo = (was) => Object.entries(WEIDEN).filter(([, W]) => [W.tiere, W.hirt, W.zaun, W.heu, W.flaechen].some((t) => t && was in t)).map(([k]) => k);
  const NUR = {
    schnucke: ['heide', 'veluwe'], hochland: ['schottland', 'veluwe'], longhorn: ['texas'], braunvieh: ['oberschwaben', 'bodensee', 'alpen', 'mittelland'], angler: ['knicks'], hoehenvieh: ['harz', 'sauerland', 'siegerland', 'westerwald', 'eifel', 'spessart', 'rhoen', 'vogelsberg', 'nordhessen', 'thueringerwald', 'erzgebirge', 'oberpfalz'],
    gelbvieh: ['mainfranken', 'fraenkischealb', 'mittelfranken'], limpurger: ['wuerttemberg'], murnauer: ['oberland'], pommernschaf: ['ostsee'], fuchsschaf: ['fraenkischealb'], waldziege: ['thueringerwald'], charolais: ['nordfrankreich'], blonde: ['landes'], belgier: ['flandern', 'ardennen'],
    chianina: ['toskana', 'apennin'], piemonteser: ['poebene'], kampfrind: ['provence', 'meseta'], barrosa: ['portugal'], asturier: ['atlantik', 'armenien'], falbe: ['norwegen'], konik: ['masowien'], gotlandschaf: ['schweden'], wagyu: ['japan'],
    schober: ['spreewald'], heumandl: ['alpen', 'steiermark', 'finnland'], bretter: ['suedstaaten', 'florida', 'neuengland', 'grosseseen', 'kalifornien'], zickzack: ['suedstaaten', 'neuengland', 'rockies'], heideland: ['heide', 'moor', 'veluwe', 'schottland'], koog: ['marsch', 'foehr', 'altesland', 'polder'], hain: ['mittelmeer', 'meseta', 'portugal', 'kalifornien'], fjell: ['lappland'],
  };
  const falsch = [];
  for (const [was, soll] of Object.entries(NUR)) {
    const ist = wo(was);
    for (const k of ist) if (!soll.includes(k)) falsch.push(`${was} auch in ${k}`);
    if (!ist.includes(soll[0])) falsch.push(`${was} fehlt in ${soll[0]}`);
  }
  ok(!falsch.length, `${Object.keys(NUR).length} Tiere, Zäune und Wiesen stehen dort, wofür die Gegend bekannt ist, und nirgends sonst (falsch: ${kurz(falsch)})`);
  const storch = Object.entries(WEIDEN).filter(([, W]) => W.storch).sort((a, b) => b[1].storch - a[1].storch).map(([k]) => k);
  ok(storch.slice(0, 3).every((k) => ['masowien', 'litauen', 'elsass'].includes(k)) && storch.includes('spreewald') && !storch.includes('schwarzwald'), `Störche nisten vor allem in ${storch.slice(0, 4).join(', ')} (in ${storch.length} Gegenden)`);
}

// --- 3. Strecken ---------------------------------------------------------------------------------------------------------
console.log('3. Strecken');
const strecken = edges.filter((e) => e.kind === 'land').map((e) => ({ kind: e.kind, de: e.i * 2, s0: 0, s1: edgeLen(e), len: edgeLen(e), node: e.b, cc: nodes[e.a].cc }));
const alle = []; // alle Weiden an allen Landstraßen
{
  const soll = new Map();
  const ist = new Map();
  const fremd = [];
  const hoefe = new Map(); // Gegend → Straße → was dort steht
  let anders = 0;
  let km = 0;
  for (const sec of strecken) {
    const zufall = Math.random;
    let gezogen = 0;
    Math.random = () => (gezogen++, 0.5);
    const F = fieldsOf(sec).filter((f) => f.wiese);
    if (JSON.stringify(fieldsOf({ ...sec }).filter((f) => f.wiese)) !== JSON.stringify(F) || gezogen) anders++;
    Math.random = zufall;
    for (const f of F) {
      alle.push(f);
      km += (f.s1 - f.s0) / 1000;
      const W = WEIDEN[f.key];
      const C = WIESEN[f.wiese];
      const tiere = { ...W.tiere, ...W.hirt };
      const lose = C.zaun === false || W.frei || !!C.graben; // dort hütet sie ein Schäfer oder hält sie ein Graben
      if (!(f.wiese in W.flaechen) || (f.rasse && !(f.rasse in tiere)) || (f.rasse && !C.tiere) || (f.heu && !(f.heu in W.heu))) fremd.push(`${f.wiese} mit ${f.rasse} in ${f.key}`);
      if (lose ? f.zaun : f.rasse && !f.zaun) fremd.push(`${f.wiese} mit ${f.rasse} hinter ${f.zaun} in ${f.key}`);
      if (f.zaun === 'draht' && ['pferd', 'haflinger'].includes(RASSEN[f.rasse]?.stueck)) fremd.push(`${f.rasse} hinter Draht in ${f.key}`);
      ist.set(f.wiese, (ist.get(f.wiese) || 0) + 1);
      const { offen: _, ...A } = W.flaechen;
      const summe = Object.values(A).reduce((a, b) => a + b, 0);
      for (const m in A) soll.set(m, (soll.get(m) || 0) + A[m] / summe);
      if (f.rasse) {
        if (!hoefe.has(f.key)) hoefe.set(f.key, new Map());
        const S = hoefe.get(f.key);
        S.set(sec.de, [...(S.get(sec.de) ?? []), `${f.rasse}/${f.zaun}`]);
      }
    }
  }
  ok(!fremd.length && !anders && alle.length > 800, `${strecken.length} Landstraßen mit ${alle.length} Weiden und Wiesen auf ${km.toFixed(0)} km, auf jeder steht etwas aus ihrer Gegend hinter dem Zaun, den es braucht, in jeder Fahrt dasselbe (falsch: ${kurz(fremd)}; ${anders} Abweichungen)`);
  const weg = [...soll].filter(([n, v]) => Math.abs((ist.get(n) || 0) - v) > 3 * Math.sqrt(v) + 1).map(([n, v]) => `${n} ${ist.get(n) || 0} statt ${v.toFixed(0)}`);
  ok(!weg.length, `… in den Anteilen der Gegenden (daneben: ${kurz(weg)})`);
  // zwei Straßen derselben Gegend: Steht dort Hof für Hof dasselbe, hängt der Hof nicht an der Straße
  let [paare, gleich] = [0, 0];
  for (const S of hoefe.values()) {
    const L = [...S.values()].filter((l) => l.length >= 4).map((l) => l.slice(0, 4).join());
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) (paare++, (gleich += L[i] === L[j] ? 1 : 0));
  }
  ok(paare > 40 && gleich / paare < 0.12, `${paare} Paare von Straßen derselben Gegend, nur ${pct(gleich / paare)} beginnen mit denselben vier Weiden (höchstens 12 %)`);
}

// --- 4. Modelle ------------------------------------------------------------------------------------------------------------
console.log('4. Modelle');
/** Alle Ecken eines Bereichs der Geometrie: [x, y, z]. */
function* ecken(g, f) {
  const P = g.attributes.position;
  for (let i = f.start; i < f.start + f.count; i++) {
    const v = g.index ? g.index.getX(i) : i;
    yield [P.getX(v), P.getY(v), P.getZ(v)];
  }
}
const nahForm = (g) => g.userData.formen[0];
/** Halbmesser um die Mitte einer Herde oder eines Dings, in Nahform. */
const halb = new Map();
const halbmesser = (art) => {
  if (!halb.has(art)) {
    let r = 0;
    const g = pflanzGeo(art);
    for (const [x, , z] of ecken(g, nahForm(g))) r = Math.max(r, Math.hypot(x, z));
    halb.set(art, r);
  }
  return halb.get(art);
};
{
  // so hoch reicht die Herde (Meter): das höchste Tier mit Kopf und Hörnern, im Stil des Spiels etwas gedrungen
  const HOCH = { rind: [1.5, 2.2], schaf: [0.85, 1.35], pferd: [1.8, 2.6], gans: [0.7, 1.25] };
  const maß = (n) => HOCH[n] ?? (['schwarzkopf', 'schnucke', 'ziege'].includes(n) ? [0.85, 1.65] : n === 'haflinger' ? HOCH.pferd : [1.5, 2.5]);
  const falsch = [];
  const teuer = [];
  const krumm = [];
  let max = [0, ''];
  // genäht wird in Teilen: Kopf, Rumpf und Beine jedes Tiers für sich (R84-A197), sonst rechnet der Laptop an einer Kuh zu lange am Stück
  const jeTier = TIERE.map((n) => [n, [...herdeRaten(n)].length / (4 * HERDEN[n].tiere.length)]);
  const amStueck = jeTier.filter(([n, k]) => !HERDEN[n].art.bau && k < 4).map(([n, k]) => `${n} ${f2(k)}`);
  ok(jeTier.some(([, k]) => k >= 4) && !amStueck.length, `jedes Tier auf vier Beinen entsteht in vier Teilen (zu wenige: ${kurz(amStueck)})`);
  for (const n of TIERE) {
    const g = herde(n);
    if (herde(n) !== g) falsch.push(`${n} wird zweimal genäht`);
    const F = g.userData.formen;
    for (const [i, f] of F.entries()) {
      let [lo, hi, r] = [Infinity, -Infinity, 0];
      for (const [x, y, z] of ecken(g, f)) {
        if (!Number.isFinite(x + y + z)) krumm.push(n);
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
        r = Math.max(r, Math.hypot(x, z));
      }
      if (n !== 'storch' && (lo < -0.14 || lo > 0.06)) falsch.push(`${n}, Form ${i}: Füße bei ${f2(lo)} m`);
      const [von, bis] = maß(n);
      if (n !== 'storch' && i < 2 && (hi < von || hi > bis)) falsch.push(`${n}, Form ${i}: ${f2(hi)} m hoch statt ${von} bis ${bis}`);
      if (n !== 'storch' && r > (GRUPPE[n] ?? 4.9) + 0.35) falsch.push(`${n}, Form ${i}: reicht ${f2(r)} m weit`);
    }
    const D = F.map((f) => f.count / 3);
    // Ganz nah (bis 40 m, 29.12.2026: „Bei den Figuren soll der knuffige Plüschstil optimiert werden.“) die runde Form mit dem Gesicht
    const { fein } = g.userData;
    if (!fein || fein.count / 3 < D[0] * 1.5 || fein.count / 3 > 10000) teuer.push(`${n} ganz nah ${(fein?.count ?? 0) / 3}`);
    if (fein) {
      const E = (f) => {
        const L = [...ecken(g, f)];
        return [Math.min(...L.map((e) => e[1])), Math.max(...L.map((e) => e[1])), Math.max(...L.map((e) => Math.hypot(e[0], e[2])))];
      };
      const [a, b] = [E(fein), E(F[0])];
      if (a.some((v, i) => Math.abs(v - b[i]) > 0.08)) falsch.push(`${n}, ganz nah: ${a.map(f2).join('/')} statt ${b.map(f2).join('/')} (unten/oben/weit)`);
    }
    if (D[0] > max[0]) max = [D[0], n];
    if (D[0] > 7000 || D[1] > D[0] * 0.55 || D[2] > D[1] * 0.6) teuer.push(`${n} ${D.join('/')}`);
  }
  ok(!falsch.length && !krumm.length, `${TIERE.length} Herden: alle mit den Füßen am Boden, so groß wie in echt und so weit verteilt, wie die Weide es einplant (falsch: ${kurz([...falsch, ...krumm])})`);
  ok(!teuer.length, `… und mit jeder Entfernung sparsamer (am meisten Dreiecke: ${max[1]}, ${max[0]}; zu viele: ${kurz(teuer)})`);
  // in Raten: nach jedem Tier darf das Bild weiterlaufen, also so viele Raten wie Tiere mal Formen, und danach ist sie fertig
  const raten = TIERE.map((n) => [n, [...herdeRaten(n)].length, HERDEN[n].tiere.length]);
  ok(raten.every(([, r]) => r <= 1), `… und jede wird nur einmal genäht (noch einmal: ${kurz(raten.filter(([, r]) => r > 1).map(([n]) => n))})`);
  const lahm = [];
  // Die Stämme unter dem Heuschober ragen auf beiden Seiten heraus. Jeder
  // Querschnitt braucht eine Stirnfläche, sonst schaut man in ein hohles Rohr.
  const schober = pflanzGeo('schober');
  for (const [form, staemme] of [[nahForm(schober), 3], [schober.userData.fein, 4]]) {
    const enden = new Set();
    const { position: p, normal: n } = schober.attributes;
    for (let i = form.start; i < form.start + form.count; i++) {
      const v = schober.index ? schober.index.getX(i) : i;
      const z = p.getZ(v);
      if (Math.abs(p.getY(v) - 0.3) < 1e-4 && Math.abs(z) > 0.9 && n.getZ(v) * Math.sign(z) > 0.999) {
        enden.add(p.getX(v).toFixed(3) + '/' + Math.sign(z));
      }
    }
    ok(enden.size === 2 * staemme, `Heuschober mit ${staemme} Stämmen, ${enden.size} von ${2 * staemme} Stirnflächen geschlossen`);
  }
  for (const n of WEIDESACHEN) {
    const g = pflanzGeo(n);
    const D = g.userData.formen.map((f) => (f ? f.count / 3 : 0));
    const fein = (g.userData.fein?.count ?? 0) / 3;
    let lo = Infinity;
    for (const [, y] of ecken(g, nahForm(g))) lo = Math.min(lo, y);
    if (lo < -0.6 || lo > 0.12) falsch.push(`${n} schwebt bei ${f2(lo)} m`);
    if (D[1] > D[0] || D[2] > D[1] || (fein && fein < D[0]) || D[0] > (n === 'heustadel' ? 1400 : 700)) lahm.push(`${n} ${fein}/${D.join('/')}`);
  }
  ok(!lahm.length && !falsch.length, `${WEIDESACHEN.length} Zäune, Heu und Stadel stehen am Boden und werden mit der Entfernung einfacher (falsch: ${kurz([...lahm, ...falsch])})`);
}

// --- 5. Aufstellen ---------------------------------------------------------------------------------------------------------
console.log('5. Aufstellen');
const GERADE = () => 0;
/** Was auf der Weide f steht: [{ art, d, s, rot, mass, y }], rand wie in beweide. */
const stelle = (f, a = f.s0, b = f.s1, o = {}) => {
  const L = [];
  beweide(f, WIESEN[f.wiese], a, b, (art, d, s, rot, mass, rgb, y) => L.push({ art, d, s, rot, mass, rgb, y }), o);
  return L;
};
const istZaun = (art) => art in ZAUN;
const BAEUME = new Set([...ARTEN, 'conifer', 'decid']);
{
  const loch = [];
  const raus = [];
  const steckt = [];
  const naht = [];
  const zaehlt = { zaun: 0, tiere: 0, sonst: 0 };
  let leer = 0;
  let mitTieren = 0;
  for (const f of alle) {
    const C = WIESEN[f.wiese];
    const wer = `${f.wiese}/${f.rasse}/${f.zaun} in ${f.key}`;
    for (const rand of f.nr % 4 ? [GERADE] : [GERADE, (s) => 1.4 * Math.sin(s / 31)]) {
      const L = stelle(f, f.s0, f.s1, { rand });
      // Enden der Zäune: [quer, längs] in der Welt (rand gibt die Straße dazu)
      const E = [];
      for (const p of L) {
        if (!istZaun(p.art)) continue;
        zaehlt.zaun++;
        const h = (ZAUN[p.art] * p.mass[2]) / 2;
        for (const v of [-h, h]) E.push([p.d + rand(p.s) + f.side * v * Math.sin(p.rot), p.s - v * Math.cos(p.rot), p.art]);
      }
      if (f.zaun) {
        const offen = E.filter(([d, s], i) => !E.some(([d2, s2], j) => j !== i && Math.hypot(d - d2, s - s2) < 0.07));
        if (offen.length) loch.push(`${wer}: ${offen.length} Enden, etwa ${offen[0][2]} bei ${f2(offen[0][0] - f.d0)}/${f2(offen[0][1] - f.s0)}`);
        if (!E.length) loch.push(`${wer}: gar kein Zaun`);
      }
      if (rand !== GERADE) continue;
      const drin = L.filter((p) => !istZaun(p.art) && p.art !== 'schilf');
      const tiere = drin.filter((p) => TIERE.includes(p.art));
      if (f.rasse) {
        mitTieren++;
        if (!tiere.some((p) => p.art === RASSEN[f.rasse].stueck)) leer++;
      }
      for (const p of drin) {
        const r = TIERE.includes(p.art) ? halbmesser(p.art) * p.mass[0] : 0;
        zaehlt[r ? 'tiere' : 'sonst']++;
        const g = C.graben ?? 0;
        // (Tiere samt Hals und Schweif innen, mit einer Handbreit Luft zum Zaun; von allem anderen der Fuß)
        if (p.d - r < f.d0 + g + (r ? 0.1 : 0) || p.d + r > f.d1 - (r ? 0.1 : 0) || p.s - r < f.s0 + (r ? 0.1 : 0) || p.s + r > f.s1 - (r ? g + 0.1 : 0)) raus.push(`${p.art}: ${wer}`);
      }
      // kein Tier im anderen, im Baum, im Heu, im Stadel
      const KERN = { heustadel: 3.4, heumandl: 0.55, heuwand: 1.2, ballen: 0.8, schober: 1.5, storch: 0.3, fels: 0.5 };
      for (const [i, p] of tiere.entries()) {
        if (p.art === 'storch') continue;
        const r = halbmesser(p.art) * p.mass[0];
        for (const q of drin) {
          if (q === p) continue;
          const j = tiere.indexOf(q);
          if (j >= 0 && j < i) continue;
          const kern = TIERE.includes(q.art) && q.art !== 'storch' ? halbmesser(q.art) * q.mass[0] : BAEUME.has(q.art) ? 0.35 : KERN[q.art];
          if (!kern) continue;
          // (zwei Herden sind keine Scheiben: Ihre Ränder dürfen sich ein Stück überlappen)
          if (Math.hypot(p.d - q.d, p.s - q.s) < (j >= 0 ? (r + kern) * 0.86 : r * 0.8 + kern)) steckt.push(`${p.art} und ${q.art}: ${wer}`);
        }
      }
      // kein Heu im Heu und keins im Stadel (die zweite Lage der Silageballen liegt obenauf)
      const heu = drin.filter((p) => KERN[p.art] && p.art !== 'fels' && !p.y);
      for (const [i, p] of heu.entries()) for (const q of heu.slice(0, i)) if (Math.hypot(p.d - q.d, p.s - q.s) < (KERN[p.art] + KERN[q.art]) * 0.9) steckt.push(`${p.art} und ${q.art}: ${wer}`);
      // an der Naht zweier Stücke (Landstraße 60 m, Autobahn 100 m) dieselben wie auf der ganzen Weide
      const m = f.s0 + (f.s1 - f.s0) * (0.2 + 0.6 * ((f.nr % 97) / 97));
      const key = (p) => JSON.stringify(p);
      if ([...stelle(f, f.s0, m), ...stelle(f, m, f.s1)].map(key).sort().join() !== L.map(key).sort().join()) naht.push(wer);
    }
  }
  ok(!loch.length && zaehlt.zaun > 5000, `${zaehlt.zaun} Stück Zaun: Er ist rundum zu, auch in der Kurve (offen: ${kurz([...new Set(loch)], 3)})`);
  ok(!raus.length && zaehlt.tiere > 800, `${zaehlt.tiere} Herden und ${zaehlt.sonst} andere Dinge stehen auf ihrer Weide, kein Hals und kein Schweif im Zaun (draußen: ${kurz([...new Set(raus)], 4)})`);
  ok(!steckt.length, `kein Tier steckt in einem anderen, in einem Baum oder im Heu, kein Ballen im nächsten (doch: ${kurz([...new Set(steckt)], 4)})`);
  ok(leer <= mitTieren * 0.02, `auf ${mitTieren} Weiden sollen Tiere stehen, auf ${leer} ist dafür kein Platz (höchstens 2 %)`);
  ok(!naht.length, `an der Naht zweier Stücke fehlt nichts und steht nichts doppelt (falsch: ${kurz([...new Set(naht)])})`);
}

// --- 6. Kosten -------------------------------------------------------------------------------------------------------------
console.log('6. Kosten');
/** Weiden, wie sie eine Gegend haben kann: jede Wiese mit jeder Rasse, jedem Zaun, jedem Heu, einmal je Gegend. */
function* denkbar(key, von, bis, side = 1) {
  const W = WEIDEN[key];
  for (const wiese of Object.keys(W.flaechen)) {
    if (wiese === 'offen') continue;
    const C = WIESEN[wiese];
    const frei = C.zaun === false || W.frei;
    const rassen = C.tiere ? Object.keys((frei && W.hirt) || W.tiere) : [null];
    for (const rasse of rassen) {
      const statt = 'draht' in W.zaun && RASSEN[rasse]?.zaun;
      for (const zaun of frei || C.graben ? [null] : Object.keys(statt ? { ...W.zaun, ...statt } : W.zaun)) {
        for (const heu of C.heu ? Object.keys(W.heu) : [null]) {
          for (const nr of [5, 77777, 1234567]) yield { side, s0: von, s1: bis, d0: 6, d1: 6 + (C.tief[0] + C.tief[1]) / 2, along: true, hinten: false, wiese, key, rasse, zaun, heu, holz: 0xb3a994, stein: 0xb3a994, nr };
        }
      }
    }
  }
}
for (const [wo, weit, tor] of [['land', 1, true], ['autobahn', 0.6, false]]) {
  const teuer = [];
  let max = [0, ''];
  let summe = 0;
  let zahl = 0;
  for (const key of Object.keys(WEIDEN)) {
    for (const f of denkbar(key, 0, 100)) {
      const [n, fern] = [{}, {}];
      for (const p of stelle(f, 0, 100, { weit, tor })) {
        const N = p.d > 40 ? fern : n;
        N[p.art] = (N[p.art] ?? 0) + 1;
      }
      const k = stueckKosten(n, wo, fern);
      const name = `${f.wiese}/${f.rasse}/${f.zaun ?? f.heu} in ${key}`;
      summe += k;
      zahl++;
      if (k > max[0]) max = [k, name];
      if (k > 1) teuer.push(`${name} ${f2(k)}`);
    }
  }
  ok(!teuer.length && summe / zahl < 0.6, `${wo === 'land' ? 'Landstraße' : 'Autobahn'}: ${zahl} verschiedene Weiden kosten im Schnitt ${pct(summe / zahl)} vom alten Mischwald, die teuerste ${pct(max[0])} (${max[1]}; über 100 %: ${kurz(teuer)})`);
}

// --- 7. Autobahn -----------------------------------------------------------------------------------------------------------------
console.log('7. Autobahn');
{
  const sc = new Scenery(new THREE.Group());
  sc.kinds = () => ['wiese', 'wiese'];
  let key = 'mitte';
  sc.bestand = () => ({ wald: BESTAENDE.mischwald, gegend: GEGENDEN[key], key });
  const M = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const arten = [...FLUR];
  const zahl = (k, art) => {
    const T = sc.inst[art];
    if (!T) return 0;
    let n = 0;
    for (let j = k * T.cap; j < (k + 1) * T.cap; j++) {
      p.setFromMatrixPosition(M.fromArray(T.mat, j * 16));
      if (p.x || p.z) n++;
    }
    return n;
  };
  const voll = {};
  for (key of Object.keys(WEIDEN)) {
    for (let k = 1; k < 46; k++) {
      sc.buildSlot(k % 16, k);
      for (const art of arten) {
        const n = zahl(k % 16, art);
        if (n > (voll[art]?.[0] ?? 0)) voll[art] = [n, key];
      }
    }
  }
  if (process.argv.includes('--plaetze')) for (const art of arten) console.log('   ', art.padEnd(12), String(sc.inst[art]?.cap).padStart(4), voll[art]?.join(' in ') ?? '–');
  const eng = Object.entries(voll).map(([n, [v, wo]]) => [v / sc.inst[n].cap, n, wo]).sort((a, b) => b[0] - a[0]);
  ok(eng.length > 20 && eng[0][0] < 0.95, `auf beiden Seiten Weide, in jeder Gegend 45 Abschnitte: Für alles ist Platz, am engsten wird es für ${eng[0][1]} in ${eng[0][2]} (${pct(eng[0][0])} belegt, höchstens 95 %)`);
  const luftig = eng.filter(([v, n]) => v < 0.2 && sc.inst[n].cap > 6 && (TIERE.includes(n) || WEIDESACHEN.includes(n))).map(([v, n]) => `${n} ${pct(v)}`);
  ok(!luftig.length, `… und kein Vorrat ist mehr als fünfmal so groß wie nötig (zu groß: ${kurz(luftig)})`);

  // Eine Rampe schräg durch die Weiden rechts und ein fremdes Gebiet quer dazu
  const rampe = (x, s) => Math.abs(x - 30 - Math.abs((s % 700) - 350) * 0.3) < 13.3 || (s % 370 > 203 && s % 370 < 229);
  let [auf, daneben] = [0, 0];
  const steht = (k) => arten.flatMap((art) => {
    const T = sc.inst[art];
    const out = [];
    for (let j = k * (T?.cap ?? 0); T && j < (k + 1) * T.cap; j++) {
      p.setFromMatrixPosition(M.fromArray(T.mat, j * 16));
      if (p.x || p.z) out.push([p.x, -p.z, art]);
    }
    return out;
  });
  const drauf = new Set();
  sc.keepOut = rampe;
  for (key of ['marsch', 'oberland', 'heide', 'schweden', 'irland', 'texas']) {
    for (let k = 1; k < 31; k++) {
      sc.buildSlot(k % 16, k);
      for (const [x, s, art] of steht(k % 16)) rampe(x, s) ? (auf++, drauf.add(art)) : daneben++;
    }
  }
  ok(auf === 0 && daneben > 1500, `wo eine Rampe durch die Weide führt, steht nichts (${auf} Stück darauf${auf ? `: ${[...drauf].join(', ')}` : ''}, ${daneben} daneben)`);
  sc.keepOut = null;
  let bruecken = 0;
  auf = 0;
  for (key of ['marsch', 'oberland', 'irland']) {
    for (const k of [15, 38, 61, 84]) {
      sc.buildSlot(k % 16, k);
      const { overpass } = sc.slots[k % 16];
      if (overpass === null) continue;
      bruecken++;
      for (const [x, s] of steht(k % 16)) if (onBridgeLand(x, s - overpass, 1)) auf++;
    }
  }
  ok(bruecken > 3 && auf === 0, `… und auf den Dämmen und Wegen von ${bruecken} Überführungen steht auch nichts (${auf})`);
}

// --- 8. In der Welt --------------------------------------------------------------------------------------------------------------------
console.log('8. In der Welt');
{
  const { makeWorld } = await import('./lib/xxlwelt.mjs');
  const { flaechen } = await import('./lib/boden.mjs');
  const W = makeWorld({ traffic: false, gegen: false });
  const X = W.xxl;
  const acker = new Set([X.mats.field, W.scenery.mats.field]);
  const ort = (name) => places.find((q) => q.name === name);
  const M = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const R = 140; // so weit um den Wagen (m)
  const zeug = new Set([...TIERE, ...WEIDESACHEN]);
  const arten = new Set();
  const falsch = [];
  const fehlt = [];
  let [wege, tiere, dinge] = [0, 0, 0];
  /** Weiter, bis der Wagen vor der nächsten Weide mit Tieren oder Heu steht (höchstens 9 km). */
  const zurWeide = () => {
    for (let i = 0; i < 6; i++) {
      let naechste = [Infinity, null];
      const nimm = (s0, f) => {
        if (f.wiese && s0 > W.p.s + 170 && s0 < naechste[0]) naechste = [s0, f];
      };
      for (const sec of X.trip.cur.sections) for (const f of fieldsOf(sec)) nimm(f.s0, f);
      if (X.view?.role === 'cur') for (let k = Math.ceil(W.p.s / SEG) + 2; k < W.p.s / SEG + 12; k++) for (const [, , s0, , f] of W.scenery.planFields(k)) nimm(s0, f);
      const [s, f] = naechste;
      X.advance(W.p, s < Infinity ? s - 20 - W.p.s : 1500, 20);
      W.step(1, 30); // (die Szenerie der Autobahn baut mit)
      if (f) return f;
    }
    return null;
  };
  for (const [von, nach] of [['Friedrichstadt', 'Heide'], ['Celle', 'Uelzen'], ['Weingarten', 'Illertissen'], ['Titisee-Neustadt', 'Freiburg im Breisgau'], ['Hellesylt', 'Molde'], ['Warschau', 'Krakau'], ['Barcelona', 'Valencia'], ['Amsterdam', 'Enschede']]) {
    if (!ort(von) || !ort(nach)) {
      fehlt.push(`Ort ${von} oder ${nach}`);
      continue;
    }
    wege++;
    W.start(ort(von));
    X.trip.setTarget(ort(nach).i, true);
    for (let halt = 0; halt < 6; halt++) {
      const f = zurWeide();
      const boden = flaechen(W.scene, W.p.x, 0, R + 8);
      const nah = () => Math.abs(p.x - W.p.x) < R && Math.abs(p.z) < R;
      const fremd = () => boden(p.x, p.z).some((h) => !acker.has(h[1].material) && h[1] !== X.ground.mesh);
      const hier = new Set();
      W.scene.traverse((o) => {
        if (!o.isInstancedMesh) return;
        const art = o.name.replace(/^(XXL-|Rand:)/, '');
        if (art === o.name || !zeug.has(art)) return;
        const n = o.userData.rowTotal ?? o.count;
        if (n && !o.visible) falsch.push(`${art} ist da, aber unsichtbar`);
        const { min, max } = o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox);
        for (let i = 0; i < n; i++) {
          o.getMatrixAt(i, M);
          M.premultiply(o.matrixWorld);
          p.set(0, 0, 0).applyMatrix4(M);
          if (!nah()) continue;
          hier.add(art);
          arten.add(art);
          TIERE.includes(art) ? tiere++ : dinge++;
          const melde = (was) => falsch.push(`${art} ${was} zwischen ${von} und ${nach}, km ${(W.p.s / 1000).toFixed(1)}, x ${p.x.toFixed(1)} z ${p.z.toFixed(1)}`);
          if (TIERE.includes(art) && !boden(p.x, p.z).some((h) => acker.has(h[1].material))) melde('ohne Weide');
          for (const [u, v] of [[0, 0], [min.x, min.z], [max.x, min.z], [min.x, max.z], [max.x, max.z]]) {
            p.set(u, 0, v).applyMatrix4(M);
            if (!fremd()) continue;
            melde('auf fremdem Grund');
            break;
          }
        }
      });
      if (f?.rasse && !hier.has(RASSEN[f.rasse].stueck)) fehlt.push(`${f.rasse} in ${f.key}, km ${(W.p.s / 1000).toFixed(1)} hinter ${von}`);
    }
  }
  ok(!falsch.length && tiere > 60 && dinge > 1500 && arten.size >= 14, `${tiere} Herden und ${dinge} Zäune und Heu (${arten.size} Arten: ${[...arten].join(', ')}) auf ${wege} Fahrten: alles auf seiner Weide, nichts auf einer Straße, einem Weg oder im Fluss (falsch: ${kurz([...new Set(falsch)], 6)})`);
  ok(fehlt.length <= 2, `vor jeder Weide mit Tieren stehen sie auch schon da (es fehlen: ${kurz(fehlt)})`);
  // wer in eine Gegend kommt, hat ihre Herden genäht
  ok(Object.keys(WEIDEN).every((k) => herdenVon(k).length >= 1 && herdenVon(k).every((n) => HERDEN[n])), 'jede Gegend nennt die Herden, die vorher genäht werden');
}

console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);

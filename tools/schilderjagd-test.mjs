// Prüft die Jagd nach dem Deppenapostroph (src/data-apostroph.js, src/game/schilderjagd.js) in echten Orten, so gebaut wie
// im Spiel: node tools/schilderjagd-test.mjs
// - Vorrat: Zu jedem Ladenschild mit falschem Apostroph oder Akzent gibt es Zeilen, und zu jedem Eintrag das Schild. Jede
//   Zeile hat ihren Beleg im Wissensarchiv, ist nach dem Füllen fertig und passt in den Chat.
// - Im Moment: Ein Ruf nennt ein Schild, das gerade vorn an der Straße kommt, mit der richtigen Seite, bei jedem Tempo so
//   früh, dass man hinsehen kann, und nie eins, das schon vorbei oder zu nah ist. Hat Adam eins in diesem Ort gefunden,
//   ist es das. Danach geht es im Gespräch um genau dieses Schild, jede Zeile von jemand anderem.
// - Maß: je Ort höchstens ein Ruf, dazwischen Pausen, jedes Schild einmal je Stream, still in einer Folge, beim Laden und
//   nach einem Sprung. Die Bitte zu suchen und der Hinweis aufs Hupen kommen einmal, vor dem ersten Schild.
// - Hupen: Wer neben einem Schild hupt, hat es gefunden, einmal je Stream, gerufen oder nicht; wer woanders hupt, nicht.
//   Geld gibt es nur dafür. Wer alle hat, hört es.
// - Beweisfoto: Zu jedem Fund kommt genau eins (src/main/beweisfoto.js). Es zeigt das ganze Schild gerade von vorn, nichts
//   steht davor, und eingekringelt ist das falsche Zeichen, auch im Linksverkehr.
// - Eigener Zufall: Nichts davon zieht aus Math.random, dieselbe Saat gibt denselben Chat. Über viele Streams kommt jede
//   Zeile vor.
import { installDom } from './lib/fakedom.mjs';
import { quellenFehler } from './lib/quellen.mjs';
import { messleinwand, textbreite } from './lib/messleinwand.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen } = await import('../src/map/graph.js');
const { seitenTausch } = await import('../src/map/linksverkehr.js');
const { MODELLSTADT } = await import('../src/world/kit/ortsprofil.js');
const { LAEDEN } = await import('../src/data-aufschriften.js');
const { APOSTROPH, FEHLER, SCHILDER } = await import('../src/data-apostroph.js');
const { VMAX_KMH } = await import('../src/game/player.js');
const { DEPPEN, JAGD, Schilderjagd } = await import('../src/game/schilderjagd.js');
const { StreamGags } = await import('../src/game/gags.js');
const { Game } = await import('../src/game/game.js');
const THREE = await import('three');
const { SCHILD_FELDER } = await import('../src/world/kit/schilder.js');
const { atlasUV, feldAnteil } = await import('../src/world/kit/citycore.js');
const { BEWEIS, schildPunkt, vorsSchild, zeichenImFoto } = await import('../src/main/beweisfoto.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};

// --- 1. Vorrat ------------------------------------------------------------------------------------------------------
const FALSCH = /[’´`']/;
for (const l of LAEDEN) if (FALSCH.test(l.n)) ok(SCHILDER[l.n]?.fund === 'Deppenapostroph', `„${l.n}“ hängt im Ort, und der Chat weiß nichts dazu`);
for (const [n, S] of Object.entries(SCHILDER)) {
  const l = LAEDEN.filter((x) => x.n === n);
  ok(l.length === 1, `„${n}“: So ein Ladenschild gibt es nicht`);
  ok((S.fund === 'Deppenapostroph') === FALSCH.test(n), `„${n}“: Fund „${S.fund}“ passt nicht zum Schild`);
  ok(n.startsWith(S.wort ?? n), `„${n}“: „${S.wort}“ steht so nicht auf dem Schild`);
  ok(S.dazu.length >= 2 || S.dazu[0].z.length > 2, `„${n}“: kaum etwas zu sagen`);
  if (!S.fund || S.fund !== 'Deppenapostroph') ok(S.ruf?.length >= 2, `„${n}“ hat kein Apostroph und keine eigenen Rufe`);
}
ok(DEPPEN.length >= 6, `nur ${DEPPEN.length} Schilder mit Deppenapostroph`);

/** Alle Zeilen: { t, q, felder: welche Platzhalter sie füllen darf, wo } */
const RUF = ['wort', 'seite', 'Seite'];
const alle = [
  ...APOSTROPH.suche.map((l) => ({ ...l, felder: [], art: 'suche' })),
  ...APOSTROPH.ruf.map((l) => ({ ...l, felder: RUF, art: 'ruf' })),
  ...APOSTROPH.echo.map((l) => ({ ...l, felder: [], art: 'echo' })),
  ...APOSTROPH.jubel.map((l) => ({ ...l, felder: [], art: 'jubel' })),
  { ...APOSTROPH.alle, felder: ['alle'], art: 'alle' },
  ...Object.entries(SCHILDER).flatMap(([n, S]) => [
    ...(S.ruf ?? []).map((l) => ({ ...l, felder: RUF, art: 'ruf', n })),
    ...S.dazu.flatMap((d, i) => d.z.map((t, j) => ({ t, q: d.q, felder: [], art: 'dazu', n, i, j }))),
  ]),
];
const woerter = Object.entries(SCHILDER).map(([n, S]) => S.wort ?? n);
const LANG = woerter.reduce((a, b) => (b.length > a.length ? b : a));
ok(new Set(alle.map((l) => l.t)).size === alle.length, 'eine Zeile steht doppelt im Vorrat');
for (const l of alle) {
  for (const f of quellenFehler(l.q)) ok(false, `„${l.t}“: ${f}`);
  for (const [, f] of l.t.matchAll(/\{(\w+)\}/g)) ok(l.felder.includes(f), `„${l.t}“: {${f}} füllt hier niemand`);
  if (l.art === 'ruf') ok(/\{[Ss]eite\}/.test(l.t), `„${l.t}“ sagt nicht, auf welcher Seite`);
  // (in „…“ tauscht map/linksverkehr.js keine Seiten)
  ok(!/„[^“]*\{[Ss]eite\}/.test(l.t), `„${l.t}“ nennt die Seite in einem Zitat`);
  ok((l.t.match(/„/g) ?? []).length === (l.t.match(/“/g) ?? []).length && !/["']/.test(l.t), `„${l.t}“: Anführungszeichen`);
  const voll = l.t.replace('{wort}', l.n ? SCHILDER[l.n].wort ?? l.n : LANG).replace(/\{[Ss]eite\}/g, 'rechts').replace('{alle}', '7');
  ok(voll.length <= 92, `„${voll}“ hat ${voll.length} Zeichen, das passt nicht in den Chat`);
}
for (const l of APOSTROPH.suche) ok(!l.ausser || places.some((p) => p.key === l.ausser), `den Ort ${l.ausser} gibt es nicht`);
for (const t of [APOSTROPH.james, APOSTROPH.comic, APOSTROPH.anderes, APOSTROPH.tipp]) for (const [, f] of t.matchAll(/\{(\w+)\}/g)) ok(['name', 'betrag', 'nr', 'alle', 'fund', 'taste'].includes(f), `„${t}“: {${f}} füllt hier niemand`);

// --- 2. Echte Orte --------------------------------------------------------------------------------------------------
const K = createCityKit(W);
const orte = new Map();
/** Ein Ort, gebaut wie im Spiel (nur die Fernfassungen, die nahen hängen dieselben Schilder auf). */
function ort(key) {
  if (orte.has(key)) return orte.get(key);
  const p = places.find((q) => q.key === key);
  const len = townLen(p.pop);
  const group = K.buildTown(townPlan(K, { kind: 'stadt', place: p.i, s0: 0, s1: len, spotS: len * 0.6 }), { lazy: true });
  ok(group.pendingFar > 0 && Array.isArray(group.schilder), `${key}: der Ort sagt nicht, welche Schilder hängen`);
  while (group.pendingFar > 0) group.step();
  // (eine zweite Quelle als stellen(): was an der Straße hängt, mit Namen und Seite)
  const schilder = group.schilder.filter(({ it, feld }) => feld.startsWith('laden:') && !it.tiefe && SCHILDER[LAEDEN[+feld.slice(6)].n])
    .map(({ it, feld }) => ({ n: LAEDEN[+feld.slice(6)].n, ort: LAEDEN[+feld.slice(6)].ort, u: -it.z, seite: it.x > 0 ? 'rechts' : 'links', vorn: it.x > -4 && it.x < 20 }));
  const o = { key, p, len, group, schilder };
  orte.set(key, o);
  return o;
}
const FUNDORTE = LAEDEN.filter((l) => l.ort && SCHILDER[l.n]?.fund).map((l) => [l.ort, l.n]);
const ORTE = [...new Set([...FUNDORTE.map(([o]) => o), 'Altdorf bei Nürnberg', 'Cochem', 'Stuttgart', 'Wien', 'Weeze', 'Nürburg', MODELLSTADT])];
ok(FUNDORTE.length >= 5, `nur ${FUNDORTE.length} Schilder am Fundort`);
ORTE.forEach(ort);
ok(!ort(MODELLSTADT).schilder.length && !ort('Nürburg').schilder.length, 'In der SkylineTV-LIVE-Stadt und in Nürburg hängt so ein Schild');

// Math.random gesperrt: Die Jagd würfelt nur mit ihrer eigenen Folge
const echt = Math.random;
const gesperrt = () => {
  throw new Error('Math.random');
};
Math.random = gesperrt;
const VOR = 300; // so weit (m) vor dem Ort beginnt eine Fahrt
/** Ein Spiel, gerade so viel davon, wie die Jagd braucht; g.said, g.tipps, g.geld: was wann kam. */
function spiel(saat = 1, t = 0) {
  const g = { t, tv: null, charging: null, automat: null, player: { s: 0, speed: 0 }, queue: [], said: [], tipps: [], geld: [], fotos: [], busy: false, hornKey: () => 'Leertaste' };
  const wann = () => ({ t: g.t, u: g.player.s - (g.sec?.s0 ?? 0), v: g.player.speed, ort: g.ort });
  g.later = (d, fn) => g.queue.push({ at: g.t + d, fn });
  g.laterGeld = (d, euro, fn) => g.queue.push({ at: g.t + d, fn, geld: euro });
  g.ui = {
    chat: (c) => g.said.push({ ...wann(), ...c }),
    toast: (text, kind, key) => g.tipps.push({ ...wann(), text, key, da: true }),
    dropKey: (key) => g.tipps.forEach((x) => (x.da &&= x.key !== key)),
    noticeBusy: () => g.busy,
    beweisfoto: (foto) => g.fotos.push({ ...wann(), ...foto }),
  };
  g.donate = (name, euro, what, { line }) => g.geld.push({ ...wann(), name, euro, what, line });
  g.world = { trip: () => ({ cur: g.cur }), town: (sec) => (sec === g.sec && !g.fern ? { group: g.ort.group } : null) };
  g.cur = { sections: [] };
  g.jagd = new Schilderjagd(g);
  g.jagd.reset(saat);
  g.hin = (key) => {
    g.ort = ort(key);
    const s0 = g.player.s + VOR;
    g.sec = { kind: 'stadt', place: g.ort.p.i, s0, s1: s0 + g.ort.len };
    g.cur = { sections: [{ kind: 'land', s0: s0 - 5000, s1: s0 }, g.sec, { kind: 'land', s0: g.sec.s1, s1: g.sec.s1 + 5000 }] };
  };
  // ein Bild wie im Spiel (Game.update): fahren, was jetzt fällig ist, dann die Running Gags
  g.tick = (kmh, dt = 1 / 20) => {
    g.t += dt;
    g.player.speed = kmh / 3.6;
    g.player.s += g.player.speed * dt;
    const dran = g.queue.filter((q) => q.at <= g.t);
    g.queue = g.queue.filter((q) => q.at > g.t);
    for (const q of dran.sort((a, b) => a.at - b.at)) q.fn();
    g.jagd.update();
  };
  /** Einmal ganz durch den Ort key; kmh: das Tempo oder (g) => Tempo; mitte(g) vor jedem Bild. */
  g.fahrt = (key, kmh, mitte = () => {}) => {
    g.hin(key);
    while (g.player.s < g.sec.s1 + 60) {
      mitte(g);
      g.tick(typeof kmh === 'function' ? kmh(g) : kmh);
    }
  };
  /** Der Wagen steht so, dass das Schild noch d Meter voraus ist. */
  g.steht = (key, schild, d) => {
    g.hin(key);
    g.player.s = g.sec.s0 + schild.u - d;
    g.tick(0);
  };
  g.warte = (sek) => {
    for (let i = 0; i < sek * 20; i++) g.tick(0);
  };
  return g;
}

const flucht = (t) => t.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
const vorlagen = alle.map((l) => ({ ...l, re: new RegExp('^' + flucht(l.t).replace(/\{(\w+)\}/g, (_, k) => `(?<${k}${k === 'Seite' ? '_' : ''}>.+?)`).replace(/\(\?<Seite_>\.\+\?\)(?=.*\(\?<Seite_>)/g, '(?:Rechts|Links)') + '$', 'u') }));
/** Welche Zeile des Vorrats ist das? { l, seite, wort } */
function zeile(c, wo) {
  ok(c.gag === true && !/[{}]|undefined|NaN/.test(c.text), `${wo}: unfertige Zeile „${c.text}“`);
  for (const l of vorlagen) {
    const m = l.re.exec(c.text);
    if (m) return { l, wort: m.groups?.wort, seite: (m.groups?.seite ?? m.groups?.Seite_)?.toLowerCase() };
  }
  ok(false, `${wo}: „${c.text}“ steht in keinem Vorrat`);
  return { l: { art: '?' } };
}

// So weit voraus darf ein gerufenes Schild bei 50 km/h höchstens sein; wer schneller fährt, ist auch schneller da.
const WEIT = { rechts: 55, links: 65 };
const NAH = { rechts: 20, links: 30 };
/** Prüft den Ruf c: Welches Schild meint er, und wie weit ist es noch? v: das höchste Tempo, seit jemand daran schrieb. */
function pruefeRuf(c, wo, z, v = c.v) {
  const { ort: o } = c;
  const kandidaten = o.schilder.filter((s) => s.vorn && s.seite === z.seite && (z.l.n ? s.n === z.l.n : (SCHILDER[s.n].wort ?? s.n) === z.wort));
  // (hängt es auf dieser Seite zweimal, gilt der Ruf dem zweiten, wenn das erste schon zu nah ist: In Wien steht „Eiscafe´“
  // links zweimal, 218 m auseinander, und bei 282 km/h war das erste gerade da, als der Ruf zum zweiten kam. Rüttel-Probe,
  // 22.12.2026, Verschiebungen 9 und 11)
  const weit = Math.max(WEIT[z.seite], v * 3.5);
  const voraus = kandidaten.filter((q) => q.u > c.u).sort((a, b) => a.u - b.u);
  const s = voraus.findLast((q) => q.u - c.u <= weit) ?? voraus[0];
  const weg = s ? s.u - c.u : NaN;
  ok(weg >= NAH[z.seite] && weg <= weit, `${wo}, ${o.key}: „${c.text}“ kommt ${Math.round(weg)} m vor dem Schild (${Math.round(c.v * 3.6)} km/h)`);
  if (!SCHILDER[s?.n]?.ruf) ok(DEPPEN.includes(s?.n), `${wo}: „${c.text}“, aber das ist kein Deppenapostroph`);
  // (im Linksverkehr ist das Bild gespiegelt, uiFacade tauscht die Seite)
  ok(new RegExp(z.seite === 'rechts' ? 'links' : 'rechts', 'i').test(seitenTausch(c.text)), `„${c.text}“ stimmt im Linksverkehr nicht`);
  return { s, weg };
}

const kommt = new Map();
const zaehl = (l) => kommt.set(l.t, (kommt.get(l.t) ?? 0) + 1);
const TOP = VMAX_KMH.at(-1) * 1.08;
const TEMPI = [30, 50, 50, 70, 50, 100, 140, 180, TOP];
let streams = 0;
let rufe = 0;
let orteGesamt = 0;
for (let saat = 1; saat <= 220; saat++) {
  const kmh = TEMPI[saat % TEMPI.length];
  const wo = `Saat ${saat}, ${Math.round(kmh)} km/h`;
  const g = spiel(saat);
  streams++;
  const strecke = Array.from({ length: 9 }, (_, i) => ORTE[(saat * 7 + i * 5) % ORTE.length]);
  const jeOrt = [];
  for (const key of strecke) {
    const vorher = g.said.length;
    g.fahrt(key, kmh);
    jeOrt.push([key, g.said.slice(vorher)]);
    // Überlandfahrt: mal kurz, mal lang
    for (let i = (30 + ((saat * 37 + jeOrt.length * 91) % 400)) * 2; i > 0; i--) g.tick(0, 0.5);
    orteGesamt++;
  }
  ok(!g.geld.length, `${wo}: ohne Hupen spendet jemand „${g.geld[0]?.line}“`);
  const gerufen = new Set();
  let letzter = null;
  let bitten = 0;
  for (const [key, said] of jeOrt) {
    let hier = null;
    const namen = [];
    let stand = 0;
    for (const c of said) {
      const z = zeile(c, wo);
      zaehl(z.l);
      if (z.l.art === 'suche') {
        bitten++;
        ok(!gerufen.size && !hier, `${wo}: „${c.text}“ erst nach dem ersten Ruf`);
        ok(z.l.ausser !== key, `${wo}: „${c.text}“ in ${key}`);
        continue;
      }
      ok(!namen.includes(c.name), `${wo}: ${c.name} führt Selbstgespräche („${c.text}“)`);
      namen.push(c.name);
      if (z.l.art === 'ruf') {
        rufe++;
        const { s, weg } = pruefeRuf(c, wo, z);
        ok(weg >= c.v * 2 - 0.5, `${wo}: „${c.text}“ steht nur ${(weg / c.v).toFixed(1)} s vorher im Chat`);
        ok(!hier, `${wo}: zwei Rufe in ${key}`);
        ok(!gerufen.has(s?.n), `${wo}: „${s?.n}“ zum zweiten Mal gerufen`);
        ok(c.t >= JAGD.erst, `${wo}: der erste Ruf nach ${c.t.toFixed(0)} s`);
        const pause = s?.ort === key ? JAGD.fundort : JAGD.pause;
        if (letzter) ok(c.t - letzter >= pause - 1, `${wo}: „${c.text}“ ${(c.t - letzter).toFixed(0)} s nach dem vorigen Ruf`);
        gerufen.add(s?.n);
        letzter = c.t;
        hier = { s, t: c.t, dazu: 0 };
        // was Adam in diesem Ort gefunden hat, geht vor
        const eigene = c.ort.schilder.filter((q) => q.ort === key && SCHILDER[q.n].fund && q.vorn && q.u > c.u + 60);
        if (eigene.length) ok(eigene.some((q) => gerufen.has(q.n)), `${wo}: In ${key} ruft der Chat „${s?.n}“, dabei kommt noch „${eigene[0]?.n}“`);
        continue;
      }
      ok(!!hier, `${wo}: „${c.text}“ ohne Schild in ${key}`);
      if (!hier) continue;
      if (z.l.art === 'dazu') {
        // die Zeilen eines Gesprächs, der Reihe nach, über genau dieses Schild
        ok(z.l.n === hier?.s?.n && z.l.j === stand, `${wo}: „${c.text}“ zu „${hier?.s?.n}“ (Zeile ${stand + 1})`);
        stand++;
      } else ok(z.l.art === 'echo' && DEPPEN.includes(hier?.s?.n) && !stand, `${wo}: „${c.text}“ passt hier nicht`);
      ok(c.t - hier.t < 12, `${wo}: „${c.text}“ erst ${(c.t - hier.t).toFixed(0)} s nach dem Ruf`);
    }
    // (nur mit Vollgas ist der Ort zu Ende, ehe sie fertig sind)
    if (hier && kmh <= 100) ok(stand >= 1, `${wo}: Zu „${hier.s?.n}“ in ${key} sagt keiner etwas`);
    if (hier && kmh <= 50) ok(SCHILDER[hier.s?.n]?.dazu.some((d) => d.z.length === stand), `${wo}: Das Gespräch über „${hier.s?.n}“ bricht ab`);
  }
  ok(bitten <= 1 && g.tipps.length <= 1, `${wo}: ${bitten} Bitten, ${g.tipps.length} Hinweise`);
  if (kmh <= 100) ok(g.tipps.length === 1, `${wo}: Was Hupen bringt, steht nie am Rand`);
  if (g.tipps.length) ok(g.tipps[0].text.includes('(Leertaste)') && g.tipps[0].key === 'apostroph', `${wo}: Hinweis „${g.tipps[0].text}“`);
  if (kmh <= 100) ok(rufe > 0 && gerufen.size >= 2, `${wo}: nur ${gerufen.size} Rufe in ${strecke.length} Orten`);
}
// Jede Zeile kommt vor. Was zu einem Schild gehört, wird dafür gebaut: ein Ort, in dem es vorn hängt, und zu allen anderen
// hat der Chat schon etwas gesagt. (Rüttel-Probe, 22.12.2026, Verschiebungen 4, 9 und 10: Das „Mega-Datenvolumen“ riefen
// sie in allen 220 Streams nur sechsmal, und eine seiner drei Antworten kam dabei gut jedes vierte Mal nie dran)
for (const n of Object.keys(SCHILDER)) {
  const key = ORTE.find((k) => ort(k).schilder.some((s) => s.n === n && s.vorn));
  ok(key, `„${n}“ hängt in keinem der ${ORTE.length} Orte vorn an der Straße`);
  const fehlt = new Set(alle.filter((l) => l.n === n).map((l) => l.t));
  for (let saat = 1; key && saat <= 200 && fehlt.size; saat++) {
    const g = spiel(saat, 1000);
    for (const x of Object.keys(SCHILDER)) if (x !== n) g.jagd.dran.add(x);
    g.fahrt(key, 50);
    for (const c of g.said) fehlt.delete(zeile(c, key).l.t);
  }
  ok(!fehlt.size, `„${n}“: In 200 Fahrten durch ${key} kam nie ${[...fehlt].map((x) => `„${x}“`).join(', ')}`);
}
for (const l of alle) if (['suche', 'echo'].includes(l.art) || (l.art === 'ruf' && !l.n)) ok(kommt.has(l.t), `„${l.t}“ kam in ${streams} Streams nie`);

// Am Fundort hängt es, und dort wird es gerufen, auch kurz nach einem anderen
for (const [key, n] of FUNDORTE) {
  ok(ort(key).schilder.some((s) => s.n === n), `„${n}“ hängt in ${key} gar nicht, dabei hat Adam es dort gefunden`);
  if (!ort(key).schilder.some((s) => s.n === n && s.vorn)) continue;
  const g = spiel(5, 1000);
  g.jagd.frei = g.t + JAGD.pause - JAGD.fundort;
  g.fahrt(key, 50);
  const z = g.said.map((c) => [c, zeile(c, key)]).filter(([, x]) => x.l.art === 'ruf');
  ok(z.length === 1 && pruefeRuf(z[0][0], key, z[0][1]).s?.n === n, `In ${key} ruft der Chat nicht „${n}“, sondern ${z.map(([c]) => c.text)}`);
}

// Vollgas und Vollbremsung im Wechsel, und Sprünge genau dann, wenn gerade jemand schreibt
let gesprungen = 0;
for (let saat = 1; saat <= 60; saat++) {
  const w = spiel(saat, 100);
  let kmh = 50;
  let gas = true;
  for (let i = 0; i < 3; i++) {
    w.fahrt(ORTE[(saat + i * 3) % ORTE.length], () => {
      if (kmh >= 120 + (saat % 5) * 38) gas = false;
      else if (kmh <= 20) gas = true;
      return (kmh += (gas ? 9 : -11) * 3.6 / 20);
    });
    w.t += 500;
  }
  for (const c of w.said) {
    const z = zeile(c, `Saat ${saat}, Vollgas und Bremse`);
    if (z.l.art === 'ruf') pruefeRuf(c, `Saat ${saat}, Vollgas und Bremse`, z, c.v + 11 * 0.8);
  }
  const g = spiel(saat, 100);
  g.fahrt(ORTE[saat % ORTE.length], [50, 100, 180][saat % 3], (x) => {
    if (!x.queue.length || x.t - (x.zuletzt ?? -9) < 3) return;
    x.zuletzt = x.t;
    gesprungen++;
    x.player.s += gesprungen % 4 ? 330 : -200;
  });
  for (const c of g.said) {
    const z = zeile(c, `Saat ${saat}, Sprung`);
    if (z.l.art === 'ruf') pruefeRuf(c, `Saat ${saat}, Sprung`, z);
  }
  const d = spiel(saat, 100);
  d.fahrt(ORTE[saat % ORTE.length], 50);
  const e = spiel(saat, 100);
  e.fahrt(ORTE[saat % ORTE.length], 50);
  const kurz = (x) => JSON.stringify(x.said.map((c) => [c.t, c.name, c.text]));
  ok(kurz(d) === kurz(e), `Saat ${saat}: zweimal dieselbe Fahrt, zweimal ein anderer Chat`);
}
ok(gesprungen >= 40, `nur ${gesprungen} Sprünge, während jemand schreibt`);

// --- 3. Hupen -------------------------------------------------------------------------------------------------------
const EURO = (l) => Number(/([\d.,]+)\s€/u.exec(l)?.[1].replace(',', '.'));
let hupen = 0;
for (const key of ORTE) {
  for (const s of ort(key).schilder) {
    const S = SCHILDER[s.n];
    // Abstände: gleich nach dem Lesen, daneben, eben vorbei · zu weit, längst vorbei
    for (const [d, da] of [[s.seite === 'rechts' ? 14 : 28, true], [2, true], [-5, true], [70, false], [-30, false]]) {
      // (ein anderes Schild in der Nähe darf es auch sein)
      const nahe = (n) => ort(key).schilder.some((q) => SCHILDER[q.n].fund && q.n === n && q.u - s.u + d >= -7 && q.u - s.u + d <= 41);
      const g = spiel(++hupen);
      g.steht(key, s, d);
      const fund = g.jagd.honk();
      const [n] = g.jagd.funde;
      if (da && S.fund) ok(fund && nahe(n), `${key}: Hupen ${d} m vor „${s.n}“ (${s.seite}) findet nichts`);
      else ok(fund ? nahe(n) : !g.jagd.funde.size, `${key}: Hupen ${d} m vor „${s.n}“ findet „${n}“`);
      g.warte(12);
      ok(g.geld.length === (fund ? 1 : 0), `${key}: ${g.geld.length} Spenden für einen Fund (${fund})`);
      ok(g.fotos.length === (fund ? 1 : 0), `${key}: ${g.fotos.length} Beweisfotos für einen Fund (${fund})`);
      if (!fund) continue;
      const [x] = g.geld;
      const [f] = g.fotos;
      ok(f?.name === n && LAEDEN[+f.feld.slice(6)].n === n && f.ort === ort(key).p.name && f.titel === (DEPPEN.includes(n) ? `Deppenapostroph 1/${DEPPEN.length}` : SCHILDER[n].fund), `${key}, „${n}“: Das Beweisfoto zeigt „${f?.name}“, „${f?.titel}“, ${f?.ort}`);
      const comic = LAEDEN.find((l) => l.n === n).schrift === 'comic';
      ok(comic ? x.euro === JAGD.comic && /Comic Sans/.test(x.line) : x.euro >= 2 && x.euro <= 6 && Number.isInteger(x.euro) && !/Comic/.test(x.line), `${key}, „${n}“: ${x.line}`);
      ok(EURO(x.line) === x.euro && x.line.includes(x.name) && x.line.includes(SCHILDER[n].fund), `${key}: „${x.line}“ passt nicht zu ${x.euro} € von ${x.name}`);
      ok(DEPPEN.includes(n) === x.line.includes(`Nummer 1 von ${DEPPEN.length}`), `${key}: „${x.line}“`);
      const zeilen = g.said.map((c) => zeile(c, key));
      ok(zeilen.filter((z) => z.l.art === 'jubel').length === (DEPPEN.includes(n) ? 1 : 0), `${key}, „${n}“: kein Jubel`);
      const dazu = zeilen.filter((z) => z.l.art === 'dazu');
      ok(dazu.length >= 1 && dazu.every((z, i) => z.l.n === n && z.l.j === i) && !zeilen.some((z) => z.l.art === 'ruf'), `${key}: Nach dem Fund von „${n}“ reden sie über etwas anderes`);
      ok(new Set(g.said.map((c) => c.name)).size === g.said.length, `${key}: Einer schreibt zweimal`);
      zeilen.forEach((z) => zaehl(z.l));
      // noch einmal hupen: Dieses ist gefunden
      const wieder = g.jagd.honk();
      ok(!wieder || g.jagd.funde.size === 2, `${key}: „${n}“ zweimal gefunden`);
    }
  }
}
// Zwei Schilder nebeneinander: Ein schneller Doppelhuper findet nur eins, danach geht auch das andere
{
  let paare = 0;
  for (const key of ORTE) {
    const l = ort(key).schilder.filter((s) => SCHILDER[s.n].fund);
    for (const a of l) {
      const b = l.find((q) => q.n !== a.n && Math.abs(q.u - a.u) < 8);
      if (!b) continue;
      paare++;
      const g = spiel(3);
      g.steht(key, a, 4);
      ok(g.jagd.honk() && g.jagd.honk() && g.jagd.funde.size === 1, `${key}: Ein Doppelhuper findet ${g.jagd.funde.size} Schilder`);
      g.warte(1.2);
      ok(g.jagd.honk() && g.jagd.funde.size === 2, `${key}: Das zweite Schild daneben ist nicht zu finden`);
      g.warte(14);
      ok(g.geld.length === 2, `${key}: ${g.geld.length} Spenden für zwei Funde`);
      // zweimal Jubel, aber nur ein Gespräch, über das erste (Rüttel-Probe, 22.12.2026, Verschiebungen 5 und 6: Geprüft war,
      // dass keine zwei Zeilen im selben Bild kommen. Der zweite Jubel fällt aber mitten in das Gespräch, und das darf er)
      const zeilen = g.said.map((c) => zeile(c, key).l);
      const jubel = zeilen.filter((x) => x.art === 'jubel').length;
      const dazu = zeilen.filter((x) => x.art === 'dazu');
      ok(jubel === [...g.jagd.funde].filter((n) => DEPPEN.includes(n)).length, `${key}: ${jubel}-mal Jubel für ${[...g.jagd.funde].join(' und ')}`);
      ok(dazu.length >= 1 && dazu.every((x, i) => x.n === [...g.jagd.funde][0] && x.j === i), `${key}: Nach zwei Funden Schlag auf Schlag reden sie durcheinander (${dazu.map((x) => x.t).join(' | ')})`);
    }
  }
  ok(paare >= 3, `nur ${paare} Schilder nebeneinander`);
}
// Gerufen und gleich gehupt: Es zählt auch von weitem, und keiner erklärt es zweimal
let nachRuf = 0;
for (let saat = 1; saat <= 60; saat++) {
  const g = spiel(saat, 100);
  const key = ORTE[saat % ORTE.length];
  let gehupt = null;
  g.fahrt(key, TEMPI[saat % TEMPI.length], () => {
    const c = g.said.find((x) => zeile(x, key).l.art === 'ruf');
    if (c && !gehupt && g.t - c.t > 0.7) gehupt = { ok: g.jagd.honk(), s: pruefeRuf(c, key, zeile(c, key)).s };
  });
  g.warte(8);
  if (!gehupt) continue;
  nachRuf++;
  const S = SCHILDER[gehupt.s.n];
  if (S.fund) ok(gehupt.ok && g.jagd.funde.has(gehupt.s.n), `Saat ${saat}: gleich nach dem Ruf gehupt, „${gehupt.s.n}“ zählt nicht`);
  const dazu = g.said.map((c) => zeile(c, key)).filter((z) => z.l.art === 'dazu' && z.l.n === gehupt.s.n);
  ok(new Set(dazu.map((z) => z.l.t)).size === dazu.length && new Set(dazu.map((z) => z.l.i)).size <= 1, `Saat ${saat}: „${gehupt.s.n}“ doppelt erklärt`);
}
ok(nachRuf >= 30, `nur ${nachRuf} Rufe, nach denen gehupt wurde`);
// Alle in einem Stream
{
  const g = spiel(4, 100);
  for (const n of DEPPEN) {
    const key = ORTE.find((k) => ort(k).schilder.some((s) => s.n === n));
    ok(!!key, `„${n}“ hängt in keinem der Orte`);
    if (!key) continue;
    g.steht(key, ort(key).schilder.find((s) => s.n === n), 1);
    for (let i = 0; i < 4 && !g.jagd.funde.has(n); i++) {
      g.jagd.honk();
      g.warte(1.2);
    }
    g.warte(12);
    g.t += 60;
  }
  const { n, alle: von } = g.jagd.report();
  ok(n === von && von === DEPPEN.length, `Abrechnung: ${n} von ${von}`);
  const ende = g.said.map((c) => [c, zeile(c, 'alle')]).filter(([, z]) => z.l.art === 'alle');
  ok(ende.length === 1 && ende[0][0].text.includes(`Alle ${von} `), `Alle gefunden: ${ende.map(([c]) => c.text)}`);
  ok(g.fotos.filter((f) => /\d/.test(f.titel)).every((f, i) => f.titel.endsWith(` ${i + 1}/${von}`)), `Die Beweisfotos sind falsch gezählt: ${g.fotos.map((f) => f.titel)}`);
  ok(g.geld.at(-1) && g.geld.filter((x) => /Nummer/.test(x.line)).map((x) => +/Nummer (\d+)/.exec(x.line)[1]).every((x, i) => x === i + 1), `Die Funde sind falsch gezählt: ${g.geld.map((x) => x.line)}`);
  ende.forEach(([, z]) => zaehl(z.l));
  g.jagd.reset(1);
  ok(g.jagd.report().n === 0, 'Ein neuer Stream fängt nicht bei null an');
}
for (const l of alle) if (['jubel', 'alle'].includes(l.art)) ok(kommt.has(l.t), `„${l.t}“ kam nie`);

// --- 4. Das Beweisfoto ------------------------------------------------------------------------------------------------
{
  // (three würfelt seine Kennungen)
  Math.random = echt;
  // die Schilder auf einer Leinwand, die mitmisst: Wo steht auf dem Atlas welches Zeichen?
  const blatt = messleinwand();
  blatt.width = blatt.height = 2048;
  const c = blatt.getContext('2d');
  const stumm = new Proxy({}, { get: () => () => {} });
  /** Feld → [Anteil am Feld links, rechts, Mitte der Zeile] des falschen Zeichens. */
  const falsch = new Map();
  for (const [key, , , , , male] of SCHILD_FELDER) {
    const l = key.startsWith('laden:') ? LAEDEN[+key.slice(6)] : null;
    const S = l && SCHILDER[l.n];
    if (!S?.fund) continue;
    const [u0, v0, u1, v1] = atlasUV(key);
    const vorher = blatt.texte.length;
    male(c, u0 * 2048, (1 - v1) * 2048, (u1 - u0) * 2048, (v1 - v0) * 2048, stumm);
    const treffer = [...l.n].filter((z) => FEHLER[S.fund].test(z));
    ok(treffer.length === 1, `„${l.n}“: ${treffer.length} Zeichen könnten das falsche sein`);
    const t = blatt.texte.slice(vorher).find((x) => x.text === l.n);
    ok(!!t, `„${l.n}“ steht nicht am Stück auf seinem Schild`);
    if (!t) continue;
    const nr = l.n.indexOf(treffer[0]);
    const [x0, y0, x1, y1] = t.kasten;
    const bis = (i) => x0 + (x1 - x0) * (textbreite(l.n.slice(0, i), 'bold 100px x') / textbreite(l.n, 'bold 100px x'));
    falsch.set(key, [feldAnteil(key, bis(nr), y0), feldAnteil(key, bis(nr + 1), y1)]);
  }
  const cam = new THREE.PerspectiveCamera(24, 4 / 3, 0.2, 900);
  const strahl = new THREE.Raycaster();
  const p = new THREE.Vector3();
  const im = (F, fx, fy) => {
    const q = schildPunkt(F, fx, fy, p).project(cam);
    return [(q.x + 1) / 2, (1 - q.y) / 2, q.z];
  };
  let fotos = 0;
  // (dazu drei Großstädte: In Paris standen Litfaßsäulen vor den Schildern, in Münster und Nizza ragten Alleebäume davor)
  for (const key of new Set([...ORTE, 'Paris', 'Münster', 'Nizza'])) {
    const { group } = ort(key);
    while (group.pending > 0) group.step();
    group.updateMatrixWorld(true);
    const g = spiel(1);
    g.hin(key);
    for (const st of g.jagd.stellen(g.sec) ?? []) {
      ok(!!st.schild === !!st.fund, `${key}, „${st.name}“: Beweisfoto ohne Fund oder umgekehrt`);
      const F = st.schild;
      if (!F) continue;
      fotos++;
      const wo = `${key}, „${st.name}“ (${Math.round(st.u)} m)`;
      vorsSchild(cam, F);
      // das ganze Schild ist zu sehen, gerade, von vorn (links ist links) und so breit wie bestellt
      const [ol, or, ul, ur] = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => im(F, x, y));
      const rand = (1 - BEWEIS.breit) / 2;
      ok(Math.abs(ol[0] - rand) < 0.01 && Math.abs(or[0] - 1 + rand) < 0.01 && Math.abs(ol[1] - or[1]) < 0.01 && Math.abs(ol[0] - ul[0]) < 0.01 && Math.abs(or[0] - ur[0]) < 0.01, `${wo}: Das Schild steht schief im Foto: ${[ol, or, ul, ur].map((q) => q.slice(0, 2).map((x) => x.toFixed(2)))}`);
      ok(ol[1] > 0.3 && ul[1] < 0.7 && ul[1] - ol[1] > 0.08, `${wo}: Das Schild steht im Foto von ${ol[1].toFixed(2)} bis ${ul[1].toFixed(2)}`);
      // nichts steht davor (und die Kamera steht in nichts): von der Kamera zum Schild und zurück. Was näher an der Kamera
      // steht als ihr near, zeichnet sie nicht (in der Großstadt die Krone eines Alleebaums)
      let davor = null;
      for (const fx of [0.03, 0.27, 0.5, 0.73, 0.97]) {
        for (const fy of [0.1, 0.5, 0.9]) {
          const ziel = schildPunkt(F, fx, fy, p).clone();
          const weg = ziel.clone().sub(cam.position);
          const weit = weg.length();
          weg.normalize();
          for (const [von, hin] of [[cam.position, weg], [ziel, weg.clone().negate()]]) {
            strahl.set(von, hin);
            const ab = (cam.near * weit) / BEWEIS.vor; // (near misst entlang der Blickachse, der Strahl läuft schräg)
            strahl.near = von === ziel ? 0.02 : ab;
            strahl.far = von === ziel ? weit - ab : weit - 0.02;
            davor ??= strahl.intersectObject(group, true)[0];
          }
        }
      }
      ok(!davor, `${wo}: Vor dem Schild steht etwas, ${davor && F.it.x - davor.point.x} m davor, ${davor?.point.y} m hoch`);
      // eingekringelt ist das falsche Zeichen: Es liegt in der Mitte des Kringels, der ganz auf dem Foto bleibt
      const [[l, o], [r, u]] = falsch.get(F.feld);
      const z = zeichenImFoto(cam, F, c, F.zeichen);
      const [[X0, Y0], [X1, Y1]] = [im(F, l, o), im(F, r, u)];
      ok(z && z.x > X0 && z.x < X1 && z.y > Y0 && z.y < Y1, `${wo}: Der Kringel sitzt bei ${z?.x.toFixed(3)}/${z?.y.toFixed(3)}, das Zeichen bei ${X0.toFixed(3)} bis ${X1.toFixed(3)}/${Y0.toFixed(3)} bis ${Y1.toFixed(3)}`);
      const [b, h, auf] = F.name[F.zeichen] === ' ' ? BEWEIS.luecke : BEWEIS.kringel;
      ok(z.px > 0.03 && z.x - b * z.px * 1.06 > 0 && z.x + b * z.px * 1.06 < 1 && b < 1.3 && h + Math.abs(auf) < 1.3, `${wo}: Kringel ${z.px.toFixed(3)} groß bei ${z.x.toFixed(2)}`);
      // im Linksverkehr ist das Bild gespiegelt und die Schrift in ihrem Feld zurückgedreht (schrift.js): dieselbe Stelle
      const s = zeichenImFoto(cam, F, c, F.zeichen, true);
      ok(Math.abs(s.x - z.x) < 0.005 && Math.abs(s.y - z.y) < 0.005 && Math.abs(s.px - z.px) < 0.002, `${wo}: Im Linksverkehr sitzt der Kringel bei ${s.x.toFixed(3)} statt ${z.x.toFixed(3)}`);
    }
  }
  ok(fotos >= 60, `nur ${fotos} Beweisfotos geprüft`);
  Math.random = gesperrt;
}

// --- 5. Still, wo sie still sein soll ---------------------------------------------------------------------------------
{
  for (const [was, setze] of [['in einer Folge', (g) => (g.tv = {})], ['beim Laden', (g) => (g.charging = {})], ['am Automaten', (g) => (g.automat = {})]]) {
    const g = spiel(9, 100);
    g.fahrt('Stuttgart', 50, () => {
      setze(g);
      if (g.jagd.honk()) ok(false, `${was} findet das Hupen ein Schild`);
    });
    ok(!g.said.length && !g.tipps.length, `${was} sucht der Chat Schilder: ${g.said[0]?.text}`);
  }
  for (const key of [MODELLSTADT, 'Nürburg']) {
    const g = spiel(9, 100);
    g.fahrt(key, 50, () => ok(!g.jagd.honk(), `in ${key} findet das Hupen ein Schild`));
    ok(!g.said.length && !g.tipps.length, `in ${key} sucht der Chat Schilder: ${g.said[0]?.text}`);
  }
  // Solange der Ort noch nicht steht, weiß es keiner; danach wird nichts nachgeholt
  const h = spiel(9, 100);
  h.fern = true;
  h.fahrt('Stuttgart', 50, () => (h.fern &&= h.player.s < h.sec.s0 + 600));
  ok(h.said.every((c) => c.u >= 540), `Der Ort steht ab 600 m, der Chat schreibt bei ${h.said.map((c) => Math.round(c.u))} m`);
  // Eine Szene, ein anderer Weg oder ein neuer Stream beginnt, während jemand schreibt: Es kommt nichts mehr
  for (const [was, dann] of [
    ['Eine Folge beginnt', (g) => (g.tv = {})],
    ['Das Laden beginnt', (g) => (g.charging = {})],
    ['Der Wagen fährt woanders weiter', (g) => (g.cur = { sections: [{ kind: 'land', s0: g.sec.s0 - 2000, s1: g.sec.s0 + 9000 }] })],
    ['Ein neuer Stream fängt an', (g) => g.jagd.reset(3)],
  ]) {
    for (let saat = 1; saat <= 12; saat++) {
      const g = spiel(saat, 100);
      g.hin('Stuttgart');
      while (!g.queue.length) g.tick(50);
      const vorher = g.said.length;
      dann(g);
      for (const q of g.queue) q.fn();
      ok(g.said.length === vorher, `${was}, der Chat schreibt trotzdem noch „${g.said.at(-1)?.text}“`);
    }
  }
  // Der Hinweis wartet, bis am Rand Platz ist, und verschwindet mit dem Fund
  const t = spiel(9, 100);
  t.busy = true;
  t.fahrt('Stuttgart', 50);
  ok(!t.tipps.length, 'Der Hinweis drängt sich vor einen anderen');
  t.busy = false;
  t.t += 600;
  let gehupt = false;
  t.fahrt('Wien', 50, () => {
    if (t.tipps.length && !gehupt) gehupt = t.jagd.honk();
  });
  ok(t.tipps.length === 1 && gehupt && !t.tipps[0].da, `Hinweis im nächsten Ort: ${t.tipps.length}, gefunden ${gehupt}`);
}

// --- 6. Im Spiel: Die Running Gags fahren sie mit, die Hupe fragt sie -------------------------------------------------
{
  const g = spiel();
  const gags = new StreamGags(g);
  ok(gags.jagd instanceof Schilderjagd && gags.jagd.g === g, 'StreamGags hat keine Schilderjagd');
  const r = gags.jagd.rnd;
  gags.reset(77);
  ok(gags.jagd.rnd !== r, 'Ein neuer Stream sät die Schilderjagd nicht neu');
  // (die übrigen Gags brauchen eine Fahrt, die gibt es hier nicht)
  const uebrige = Object.getOwnPropertyNames(StreamGags.prototype).filter((n) => /^update./.test(n));
  for (const n of uebrige) gags[n] = () => {};
  let gerufen = 0;
  gags.famila.update = () => {};
  gags.jagd.update = () => gerufen++;
  gags.update(1 / 30);
  for (const n of uebrige) delete gags[n];
  delete gags.jagd.update;
  ok(gerufen === 1, `StreamGags.update ruft die Schilderjagd ${gerufen}-mal auf statt einmal`);
  let schreck = 0;
  const nein = () => false;
  const spielHupe = (fund) => ({ t: 9, audio: { horn() {} }, kaugummi: { horn: nein }, wetten: { horn: nein }, muster: { horn: nein }, memes: { honk: nein }, gags: { honk: () => fund }, onMood: () => schreck++ });
  Game.prototype.honk.call(spielHupe(true));
  ok(schreck === 0, 'Die Hupe gilt einem Fund, und der Chat erschrickt trotzdem');
  g.jagd = gags.jagd;
  g.steht('Stuttgart', ort('Stuttgart').schilder.find((s) => SCHILDER[s.n].fund), 5);
  ok(gags.honk() && gags.report().deppen.n + gags.jagd.funde.size >= 1 && gags.report().deppen.alle === DEPPEN.length, 'Der Fund steht nicht in der Abrechnung');
  gags.on = false;
  ok(!gags.honk(), 'Abgeschaltete Gags finden Schilder');
}
Math.random = echt;

const haeufig = [...kommt.values()];
console.log(`schilderjagd-test: ${alle.length} Zeilen, ${DEPPEN.length} Deppenapostrophe, ${rufe} Rufe in ${orteGesamt} Ortsdurchfahrten (${streams} Streams), jede Zeile kam ${Math.min(...haeufig)}- bis ${Math.max(...haeufig)}-mal; ${checks - fails} bestanden, ${fails} fehlgeschlagen`);
process.exit(fails ? 1 : 0);

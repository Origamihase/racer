// Prüfstand Linksverkehr (Besitzer, 08.12.2026, Idee 9 aus dem Wissensarchiv): In GB, IE, MT und JP fährt der Verkehr
// links, dazu in Südafrika (Kapstadt, erreichbar seit die Gebote fliegen, 17.12.2026). Die Simulation rechnet dort eine seitenverkehrte Welt, gezeichnet wird gespiegelt (world/spiegel.js). Geprüft:
// die Länder der Abschnitte (gewechselt wird nur zwischen den beiden Terminals einer Überfahrt), die Kurven (die
// Simulation krümmt sich andersherum, die Straße im Navi bleibt die echte), Landschaft, Ufer und Brücken auf der
// richtigen Seite, das Tauschen der Seiten in Texten, Mini Adams erste Fahrt links und die Box des Bundesamts, und die
// Schrift auf den Fahrzeugen der Welt (Abschnitt 6, Audit 9, Befund RD4).
// node tools/linksverkehr-test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as G from '../src/map/graph.js';
import * as shapes from '../src/map/shapes.js';
import { sectionWater } from '../src/map/crossings.js';
import { sectionShores } from '../src/map/riverside.js';
import { Trip, J } from '../src/game/trip.js';
import { Course, MapPlanner } from '../src/game/course.js';
import { secCountry, secLinks, seitenTausch, seiten, SPIEGEL, FEST, LINKS } from '../src/map/linksverkehr.js';
import { sectionCover } from '../src/world/xxl/landcover.js';
import { loadLandscape } from '../src/map/landscape.js';
import { BAUSTELLE_LINES, CHAT, DURCHSAGEN } from '../src/data.js';
import { LINKSFAHRT } from '../src/game/linksfahrt.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { FACTS } from '../src/game/parts/ereignisse.js';
import { installDom, installHud } from './lib/fakedom.mjs';
import { NavModel } from '../src/map/navroute.js';
import * as WAVE_JS from '../src/game/wave.js';
import { STREET } from '../src/world/kit/layout.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails < 40) console.log('  FEHLER: ' + msg);
  }
};
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- 1. Länder ------------------------------------------------------------------------------------------------------
ok([...LINKS].sort().join() === 'GB,IE,JP,MT,ZA', 'Länder mit Linksverkehr: ' + [...LINKS].join());
for (const cc of LINKS) ok(G.nodes.some((n) => n.cc === cc), `kein Knoten in ${cc}`);

/** Fährt dem Navi nach (wie trip-test), bis die Fahrt links fährt und weiter metres Meter; ruft each(trip) je Schritt. */
function fahrt(ziel, seed, metres, each) {
  const trip = new Trip({ rng: rng(seed) });
  trip.setTarget(G.findPlace(ziel));
  let x = J.L0;
  let links = -1;
  const seq = [];
  for (let guard = 0; guard < 400000; guard++) {
    const s = trip.s + 4;
    const sec = trip.section;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      if (f && !f.taken && f.s - s < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s - sec.s0 > J.accel) x = 5.625;
    } else x = J.L0;
    const p0 = trip.profile(s);
    x = Math.min(Math.max(x, p0.xmin), p0.xmax);
    for (const e of trip.update(s, x)) if (e.type === 'enter') seq.push(e.sec);
    if (links < 0 && secLinks(trip.section)) links = trip.s;
    if (each) each(trip);
    if (links >= 0 && trip.s > links + metres) break;
  }
  return { trip, seq, links };
}

const ZIELE = [['London', 'GB'], ['Valletta', 'MT'], ['Tokio', 'JP']];
const fahrten = {};
for (const [ziel, cc] of ZIELE) {
  const f = fahrt(ziel, 1, 6000);
  fahrten[ziel] = f;
  ok(f.links >= 0, `${ziel}: die Fahrt kommt nie in ein Land mit Linksverkehr`);
  ok(f.seq.every((c) => secCountry(c) !== ''), `${ziel}: Abschnitt ohne Land`);
  // gewechselt wird nur von einem Terminal der Abfahrt zu einem der Ankunft (in der Abblende der Überfahrt)
  for (let i = 1; i < f.seq.length; i++) {
    const a = f.seq[i - 1];
    const b = f.seq[i];
    if (secLinks(a) === secLinks(b)) continue;
    ok(a.kind === 'term' && !a.arrival && b.kind === 'term' && b.arrival, `${ziel}: Seitenwechsel zwischen ${a.kind} und ${b.kind}`);
  }
  ok(f.seq.some((c) => secCountry(c) === cc), `${ziel}: kein Abschnitt in ${cc}`);
}

// --- 2. Kurven: die Simulation seitenverkehrt, das Navi echt -----------------------------------------------------
{
  const planner = () => new MapPlanner({ graph: G, shapes, water: sectionWater });
  const a = new Course({ planner: planner() });
  const b = new Course({ planner: planner() });
  let n = 0;
  let maxK = 0;
  let dK = 0;
  let dX = 0;
  let dPsi = 0;
  fahrt('London', 2, 5000, (trip) => {
    if (!secLinks(trip.section)) return;
    const s = trip.s;
    const sa = a.fill(trip, s, null, 4 / 36, false);
    const ka = sa.kappa;
    const pa = a.preview(trip, s, 800);
    const xa = Array.from(pa.x.subarray(0, pa.n));
    const psiA = pa.psi;
    const sb = b.fill(trip, s, null, 4 / 36, true);
    const pb = b.preview(trip, s, 800);
    maxK = Math.max(maxK, Math.abs(ka));
    dK = Math.max(dK, Math.abs(ka + sb.kappa));
    // (nicht ganz gleich: Die Tabelle misst längs der Bezugslinie xref, und die liegt in der seitenverkehrten
    // Simulation auf der anderen Seite der Straße – bis gut ein Prozent des Wegs)
    for (let i = 1; i < pb.n; i++) dX = Math.max(dX, Math.abs(xa[i] - pb.x[i]) / (i * 10));
    dPsi = Math.max(dPsi, Math.abs(psiA - pb.psi));
    ok(pb.mirror === true && pa.mirror === false, 'preview meldet die Spiegelung nicht');
    n++;
  });
  ok(n > 500, `nur ${n} Bilder im Linksverkehr`);
  ok(maxK > 1e-4, 'die Strecke in England hat keine Kurven');
  ok(dK < 1e-9, `Krümmung der Simulation nicht seitenverkehrt (Abweichung ${dK})`);
  ok(dX < 0.02 && dPsi < 1e-9, `die Straße im Navi ist gespiegelt nicht die echte (seitlich ${(dX * 100).toFixed(2)} % des Wegs, Kurs ${dPsi})`);
  console.log(`  Navi-Straße gespiegelt gegen ungespiegelt: höchstens ${(dX * 100).toFixed(2)} % des Wegs seitlich`);
}

// --- 3. Landschaft, Ufer und Brücken: was nach der Karte links liegt, liegt in der Simulation rechts ------------
await loadLandscape();
{
  // Kontrolle: derselbe Abschnitt, als läge er in einem Land mit Rechtsverkehr (eine Kopie mit einem deutschen Knoten
  // als Land, gleiche Linie); die Seiten müssen genau vertauscht sein
  const de = G.nodes.findIndex((nd) => nd.cc === 'DE');
  let cov = 0;
  let shore = 0;
  let water = 0;
  for (const [ziel] of ZIELE) {
    for (const sec of fahrten[ziel].seq) {
      if (!secLinks(sec)) continue;
      // Rechtsverkehr-Zwilling: dieselbe Linie (Autobahn und Landstraße: de), das Land aber von einem deutschen Knoten
      if (!(sec.de >= 0) || (sec.kind !== 'ab' && sec.kind !== 'land')) continue;
      const echt = { ...sec };
      const zw = { ...sec, node: de };
      if (secLinks(zw)) continue;
      const c1 = sectionCover(echt);
      const c0 = sectionCover(zw);
      if (c1 && c0) {
        cov++;
        ok(JSON.stringify(c1.left) === JSON.stringify(c0.right) && JSON.stringify(c1.right) === JSON.stringify(c0.left), `Landschaft nicht seitenverkehrt (${sec.kind})`);
      }
      const s1 = sectionShores(echt);
      const s0 = sectionShores(zw);
      if (s1.length && s0.length === s1.length) {
        shore++;
        ok(s1.every((q, i) => q.side === -s0[i].side), 'Ufer nicht seitenverkehrt');
      }
      const w1 = sectionWater(echt);
      const w0 = sectionWater(zw);
      if (w1.length && w0.length === w1.length) {
        water++;
        ok(w1.every((q, i) => Math.abs(q.ang + w0[i].ang) < 1e-9), 'Brücken nicht andersherum schräg');
      }
    }
  }
  ok(cov > 0, 'keine Landschaft im Linksverkehr geprüft');
  console.log(`  Landschaft ${cov}, Ufer ${shore}, Brücken ${water} Abschnitte geprüft`);
}

// --- 4. Seiten in Texten ------------------------------------------------------------------------------------------
{
  const T = [
    ['Die linke Fahrspur ist freigeschaltet.', 'Die rechte Fahrspur ist freigeschaltet.'],
    ['⚠️ Rechtsfahrgebot! Die linke Spur ist gesperrt.', '⚠️ Linksfahrgebot! Die rechte Spur ist gesperrt.'],
    ['LINKS IST FREI!!! ⬅️', 'RECHTS IST FREI!!! ➡️'],
    ['bei Ausfahrt 7 Hanau rechts abfahren', 'bei Ausfahrt 7 Hanau links abfahren'],
    ['Die linken Spuren sind gesperrt, bitte rechts einordnen.', 'Die rechten Spuren sind gesperrt, bitte links einordnen.'],
    ['Alle Links findet ihr im Panel', 'Alle Links findet ihr im Panel'],
    ['X kauft den Keine-Rechte-Bildrahmen', 'X kauft den Keine-Rechte-Bildrahmen'],
    ['Er sagte „links“, dann rechts', 'Er sagte „links“, dann links'],
    ['Linksverkehr in Linkenheim', 'Linksverkehr in Linkenheim'],
    // Rechte an etwas, Verweise und Seiten, die überall gelten
    ['Wir haben diverse Rechte. Okay, wir haben doch keine Rechte.', 'Wir haben diverse Rechte. Okay, wir haben doch keine Rechte.'],
    ['Vorsicht mit Links: Der Chat hat schon mal eine Webseite lahmgelegt', 'Vorsicht mit Links: Der Chat hat schon mal eine Webseite lahmgelegt'],
    ['Gas ist rechts, Trödeladam 😂', 'Gas ist rechts, Trödeladam 😂'],
    ['Im Boot sitzen alle links. Nur Adam nicht.', 'Im Boot sitzen alle links. Nur Adam nicht.'],
    // … und was daneben weiter getauscht wird
    ['Links. Links. Links. Wer schaltet endlich die linke Spur frei?', 'Rechts. Rechts. Rechts. Wer schaltet endlich die rechte Spur frei?'],
    ['Hier gilt das Rechtsfahrgebot, nicht das Linksfahrgebot.', 'Hier gilt das Linksfahrgebot, nicht das Rechtsfahrgebot.'],
    ['Er kauft die Linke-Spur-Sammelaktion für die Linke Spur.', 'Er kauft die Rechte-Spur-Sammelaktion für die Rechte Spur.'],
  ];
  for (const [a, b] of T) ok(seitenTausch(a) === b, `Seiten: „${a}“ → „${seitenTausch(a)}“`);
  // Kein Text der Datentabellen verliert im Linksverkehr ein Hauptwort (Rechte an etwas, Links als Verweise) oder ein
  // Pedal. (Code-Audit 11 R61-I1, 22.12.2026: Die Durchsage zu Osijek hieß dort „Wir haben diverse Linke. Okay, wir
  // haben doch keine Linke.“, der Chat warnte „Vorsicht mit Rechts“ und fand das Gas links.)
  const texte = new Set();
  const sammle = (x) => {
    if (typeof x === 'string') texte.add(x);
    else if (x && typeof x === 'object') for (const y of Object.values(x)) sammle(y);
  };
  const src = new URL('../src/', import.meta.url);
  for (const f of readdirSync(src)) if (/^data.*\.js$/.test(f)) sammle({ ...(await import(new URL(f, src))) });
  const ZITAT = /„[^“]*“/g;
  const HAUPTWORT = /[a-zäöüß]+,? (?:Links|Rechte|Linke)(?![-\wäöüß]| [A-ZÄÖÜ])/g;
  // (und nichts im Wagen: Das Cockpit bleibt, wie es ist, die Bonding-Box steht auch in England rechts vom Bildschirm)
  const PEDAL = /\b(?:Gas|Bremse|Kupplung|Pedal|Box)\b[^.!?]*\b(?:links|rechts)\b/;
  const verdreht = (t) => {
    const [vor, nach] = [t, seitenTausch(t)].map((x) => x.replace(ZITAT, ''));
    return (vor.match(HAUPTWORT) || []).join() !== (nach.match(HAUPTWORT) || []).join() || (PEDAL.test(vor) && vor !== nach);
  };
  ok(texte.size > 8000, `nur ${texte.size} Texte in den Datentabellen gefunden`);
  let hauptwoerter = 0;
  for (const t of texte) {
    if (HAUPTWORT.test(t)) hauptwoerter++;
    HAUPTWORT.lastIndex = 0;
    ok(!verdreht(t), `Linksverkehr verdreht ein Wort, das keine Straßenseite nennt: „${t}“ → „${seitenTausch(t)}“`);
  }
  ok(hauptwoerter >= 2, `nur ${hauptwoerter} Texte mit Rechten oder Verweisen gefunden (Muster kaputt?)`);
  // In Zitaten tauscht der Chat nichts: Nennt ein Satz über die Lage auf der Straße in „…“ eine Seite, kommt er nur, wo
  // sie stimmt (Stichwort rechtsverkehr oder linksverkehr). Und die Finger 👈 👉 tauscht er auch außerhalb nicht, dafür
  // gibt es ⬅️ und ➡️. (22.12.2026: In London hieß es „Rechte Spur zu. „… Sie müssen nach rechts gehen.“ 👉“)
  const SEITE = /(?<![-\wäöüß])(?:[Ll]inks|[Rr]echts|(?:link|recht)e[nrms]?)(?![\wäöüß])/;
  // … außer die Seite gehört nicht zur Straße
  const EGAL = ['Links von wo aus gesehen?', 'einfache Links-rechts-Taktik', 'Einige gehen links, einige gehen rechts.', 'Von allen Seiten, links und rechts', 'Ich crash den links erstmal.', 'der Daumen rechts ist, ist die Hand links', 'aber rechts ist ein Polizeiwagen', 'zwei Meter nach rechts gehen', 'welches Links er meint', 'Links oder rechts?'];
  const zitat = (l) => (l.match(ZITAT) || []).join(' ');
  // (linksseitig, rechtsseitig tauscht der Chat auch außerhalb nicht: Neben einer getauschten Spur passt es nicht mehr)
  const seitig = (l) => /(?:links|rechts)seitig/i.test(l) && seitenTausch(l) !== l;
  const schief = (l) => (SEITE.test(zitat(l)) || seitig(l)) && !/^\[[^\]]*\b(?:rechts|links)verkehr\b/.test(l) && !EGAL.some((e) => l.includes(e));
  const strasse = [...Object.values(CHAT), ...Object.values(BAUSTELLE_LINES)].filter(Array.isArray).flat();
  for (const l of strasse) ok(!schief(l), `Seite im Satz stimmt im Linksverkehr nicht (Stichwort rechtsverkehr fehlt): „${l}“`);
  for (const e of EGAL) ok(strasse.some((l) => l.includes(e)), `Ausnahme ohne Satz: „${e}“`);
  const nurRechts = strasse.filter((l) => /^\[[^\]]*\brechtsverkehr\b/.test(l));
  ok(nurRechts.length >= 10 && nurRechts.every((l) => schief(l.replace(/^\[[^\]]*\] /, ''))), 'Gegenprobe: ohne Stichwort fiele der Satz nicht auf');
  for (const t of texte) ok(!/[👈👉]/u.test(t), `Finger statt Pfeil, im Linksverkehr zeigt er falsch: „${t}“`);
  console.log(`  Zitate mit einer Seite: ${strasse.filter((l) => SEITE.test(zitat(l))).length} Sätze über die Straße, ${nurRechts.length} davon nur im Rechtsverkehr`);
  ok(seiten('links') === 'links', 'ohne Linksverkehr getauscht');
  SPIEGEL.on = true;
  ok(seiten('links') === 'rechts' && seiten(FEST + 'links') === 'links', 'seiten im Linksverkehr / FEST');
  SPIEGEL.on = false;
  ok(seiten(FEST + 'links') === 'links', 'FEST bleibt ohne Linksverkehr stehen');
}

// --- 5. Mini Adams erste Fahrt links und die Box des Bundesamts -------------------------------------------------
{
  const box = DURCHSAGEN.find((d) => d.text.includes('Bundesamt für Güterverkehr'));
  ok(box && box.when === 'linksverkehr' && box.text === 'Hier spricht das Bundesamt für Güterverkehr. Sie sind linksseitig überladen.', 'Box des Bundesamts fehlt oder falsch');
  SPIEGEL.on = true;
  ok(seiten(box.text) === box.text, 'Box des Bundesamts wird im Linksverkehr verdreht');
  SPIEGEL.on = false;
  const src = readFileSync(new URL('../src/game/linksfahrt.js', import.meta.url), 'utf8');
  ok(src.includes('https://youtu.be/XuR-yL3Ily0?t=2706'), 'Quelle der ersten Fahrt fehlt');
  ok(readFileSync(new URL('../src/data.js', import.meta.url), 'utf8').includes('https://youtu.be/XuR-yL3Ily0?t=6964'), 'Quelle der Box fehlt');

  // ein Stream, dessen Fahrt nach Malta geht: die erste Fahrt links kommt genau einmal, die Box nur dort
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
  const g = sim.game;
  const trip = g.world.trip();
  const fits = (d) => d.when.split(' ').every((k) => FACTS[k](g));
  sim.step(LINKSFAHRT.min + 5);
  ok(!fits(box), 'Box des Bundesamts passt in Deutschland');
  const adam = () => sim.log.adam ? sim.log.adam.filter((a) => a.text.includes('wirklich helfen')).length : -1;
  void trip;
  // die Fahrt vorspulen: ein Abschnitt in Malta
  let mt = null;
  for (const [ziel] of ZIELE) if (ziel === 'Valletta') mt = fahrten[ziel].seq.find((c) => secCountry(c) === 'MT' && c.kind !== 'term');
  const echtTrip = g.world.trip;
  g.world.trip = () => new Proxy(echtTrip(), { get: (o, k) => (k === 'section' ? mt : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
  ok(fits(box), 'Box des Bundesamts passt in Malta nicht');
  const said = [];
  const sayRaw = g.speech && g.speech.say;
  const chats = sim.log.chat.length;
  const uiAdam = g.ui.adam;
  g.ui.adam = (t, d, n) => (said.push(t), uiAdam && uiAdam.call(g.ui, t, d, n));
  sim.step(LINKSFAHRT.after + 20);
  const texte = said.map((t) => t.replace(FEST, ''));
  ok(LINKSFAHRT.saetze.filter((z) => z.adam).every((z) => texte.includes(z.adam)), `Mini Adams erste Fahrt links: ${JSON.stringify(texte)}`);
  ok(sim.log.chat.slice(chats).some((c) => c.text.replace(FEST, '') === 'Werden Links vom Nightbot gesperrt?'), 'Chat fragt nicht nach dem Nightbot');
  said.length = 0;
  sim.step(60);
  // (nur die Sätze der ersten Fahrt: Mini Adam sagt in dieser Minute mitunter etwas anderes, etwa „Das zählt!“ zu einem
  // der Five Jobs – Rüttel-Probe 22.12.2026, Verschiebung 5)
  const wieder = said.filter((t) => LINKSFAHRT.saetze.some((z) => z.adam === t.replace(FEST, '')));
  ok(wieder.length === 0, `Mini Adams erste Fahrt links kommt zweimal: ${JSON.stringify(wieder)}`);
  g.world.trip = echtTrip;
  void sayRaw;
  void adam;
}

// --- 6. Schrift auf den Fahrzeugen der Welt ---------------------------------------------------------------------
// (Audit 9, Befund RD4, 16.12.2026) Jede Leinwand mit Schrift, die ein Fahrzeug der Welt zeigt, ist in schrift.js
// angemeldet, und im Linksverkehr zeigt sie eine Kopie vom jetzigen Stand ihrer Leinwand – auch die Laufschrift der
// Polizei, die je Einsatz neu beschrieben wird (sie war nie angemeldet: Spiegelschrift). Ihr Text kommt durch seiten()
// wie Toast und Chat: im Linksverkehr „BITTE LINKS FAHREN“. (Der eigene Tesla spiegelt sich als Ganzes zurück.)
{
  installDom();
  // jede Leinwand schreibt mit, was auf ihr steht (texte), wie oft auf ihr gemalt wurde (stand) und von welcher Leinwand
  // in welchem Stand sie zuletzt abgemalt hat (quelle: so entsteht die gespiegelte Kopie in schrift.js)
  const leinwand = document.createElement;
  const MALEN = new Set(['fillText', 'strokeText', 'fillRect', 'strokeRect', 'clearRect', 'fill', 'stroke', 'putImageData']);
  document.createElement = (tag) => {
    const n = leinwand(tag);
    if (tag !== 'canvas') return n;
    Object.assign(n, { stand: 0, texte: [], quelle: null });
    const ctx = n.getContext('2d');
    const mit = new Proxy(ctx, {
      get: (t, k) => {
        if (k === 'drawImage') return (src) => ((n.quelle = { src, stand: src.stand }), n.stand++);
        if (!MALEN.has(k)) return t[k];
        return (...a) => {
          if (k === 'fillText' || k === 'strokeText') n.texte.push(String(a[0]));
          n.stand++;
          return t[k](...a);
        };
      },
    });
    n.getContext = () => mit;
    return n;
  };
  const { Vehicle, CAR_TYPES } = await import('../src/models/vehicles.js');
  const { schriftSpiegeln } = await import('../src/schrift.js');
  const { Game } = await import('../src/game/game.js');
  const texturen = (v) => {
    const r = new Set();
    v.group.traverse((o) => {
      for (const m of o.material ? [].concat(o.material) : []) for (const t of Object.values(m)) if (t && t.isTexture) r.add(t);
    });
    return r;
  };
  const mitText = (t) => t.image && t.image.texte && t.image.texte.length > 0;
  // gespiegelt: Kopie der eigenen Leinwand, abgemalt nach dem letzten Strich darauf
  const frisch = (t, lw) => t.image !== lw && !!t.image.quelle && t.image.quelle.src === lw && t.image.quelle.stand === lw.stand;
  const autos = [...Object.keys(CAR_TYPES), 'polizei', 'begleit', 'schwer'].map((kind) => [kind, new Vehicle(kind, { plate: 'FD-BR 1' })]);
  // jede Spedition (vehicles.js COMPANIES): Planen mit Namen und Spruch, Heck mit Aufschrift
  for (let firma = 0; ; firma++) {
    let v;
    try {
      v = new Vehicle('lkw', { plate: 'FD-BR 1', company: firma });
    } catch {
      break;
    }
    autos.push(['lkw ' + v.company, v]);
  }
  ok(autos.filter(([k]) => k.startsWith('lkw ')).length >= 10, 'Lkw der Speditionen nicht gebaut');
  const polizei = autos.find(([k]) => k === 'polizei')[1];
  polizei.setPoliceText('POLIZEI GIFHORN');
  const schrift = [];
  for (const [kind, v] of autos) for (const t of texturen(v)) if (mitText(t)) schrift.push([kind, t, t.image]);
  ok(schrift.some(([, t]) => t === polizei.displayTex), 'Laufschrift der Polizei nicht im Baum gefunden');
  schriftSpiegeln(true);
  for (const [kind, t, lw] of schrift) {
    ok(t.image !== lw, `${kind}: Leinwand mit „${lw.texte.join(' / ')}“ nicht in schrift.js angemeldet (im Linksverkehr Spiegelschrift)`);
    ok(t.image === lw || frisch(t, lw), `${kind}: gespiegelte Kopie von „${lw.texte.join(' / ')}“ passt nicht zur Leinwand`);
  }
  // neu beschrieben, während gespiegelt wird – und eine Polizei, die erst im Linksverkehr kommt
  const lw = polizei.displayCanvas;
  const version = polizei.displayTex.version;
  polizei.setPoliceText('GUTE FAHRT, ADAM!');
  ok(frisch(polizei.displayTex, lw) && polizei.displayTex.version > version, 'Laufschrift im Linksverkehr neu beschrieben: zeigt die alte Kopie');
  const zweite = new Vehicle('polizei', { plate: 'FD-BR 2' });
  zweite.setPoliceText('BITTE LÄCHELN');
  ok(frisch(zweite.displayTex, zweite.displayCanvas), 'Polizei im Linksverkehr gekommen: Laufschrift nicht gespiegelt');
  // … und ohne Spiegelung neu beschrieben: die alte Kopie gilt danach nicht mehr
  schriftSpiegeln(false);
  ok(polizei.displayTex.image === lw && lw.texte.at(-1) === 'GUTE FAHRT, ADAM!', 'Laufschrift ohne Linksverkehr: nicht die eigene Leinwand');
  polizei.setPoliceText('FREQUENZEN LÖSCHEN!');
  schriftSpiegeln(true);
  ok(frisch(polizei.displayTex, lw), 'Laufschrift vor dem Linksverkehr neu beschrieben: gespiegelt die alte Kopie');
  schriftSpiegeln(false);
  // der Text kommt durch seiten(): Rechtsfahrgebot (game/parts/spur-wetter.js) im Linksverkehr
  const gerufen = [];
  const ruf = (text) => Game.prototype.callPolice.call({ policeCar: null, player: { s: 900, speed: 30 }, traffic: { police: (s, t) => (gerufen.push(t), null) } }, text);
  SPIEGEL.on = true;
  ruf('BITTE RECHTS FAHREN');
  ruf('POLIZEI GIFHORN');
  SPIEGEL.on = false;
  ruf('BITTE RECHTS FAHREN');
  ok(gerufen.join(' | ') === 'BITTE LINKS FAHREN | POLIZEI GIFHORN | BITTE RECHTS FAHREN', `Laufschrift der Polizei: ${gerufen.join(' | ')}`);
  console.log(`  Schrift auf Fahrzeugen: ${schrift.length} Leinwände mit Schrift an ${autos.length} Fahrzeugen geprüft, Laufschrift in beiden Richtungen neu beschrieben`);
}

// --- 6b. Das weiße P auf dem Boden der Parklücke ------------------------------------------------------------------
// (Durchsicht, 29.12.2026, im Bild aus London gefunden) Es ist gemalt wie ein Strich der Fahrbahn und hängt an keinem Schilderblatt:
// Im Linksverkehr stand es in Spiegelschrift da. Gebaut wird die Straße jedes Orts mit Lücke, gemessen, auf welcher Seite des Stamms der
// Bauch im Bild liegt.
{
  const { buildPiece } = await import('../src/world/xxl/roadkit.js');
  const { buchtOf } = await import('../src/world/xxl/plan.js');
  const { townLen } = G;
  const stoffe = new Proxy({ pave: () => ({}) }, { get: (t, k) => (t[k] ??= { name: String(k), isMaterial: true }) });
  const falsch = [];
  const zahl = { links: 0, rechts: 0 };
  for (const p of G.places) {
    const links = LINKS.has(p.cc);
    if (!links && p.i % 25) continue;
    const len = townLen(p.pop);
    const sec = { kind: 'stadt', profile: 'stadt', link: {}, place: p.i, node: p.node, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
    const b = buchtOf(sec);
    if (!b) continue;
    // Die Lücke beginnt am Stück: 6,8 m weiter liegt das P, 3,6 m lang, zwischen Fahrbahn und Gehweg
    const xs = { stamm: [], alles: [] };
    buildPiece(stoffe, sec, null, null, b.s0, b.s0 + 14, false).traverse((o) => {
      if (!o.isMesh || o.material !== stoffe.mark) return;
      const P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const s = -P.getZ(i);
        if (P.getX(i) < STREET.curbR + 0.2 || P.getX(i) > STREET.curbR + 2.6 || s < 6.5 || s > 10.7) continue;
        xs.alles.push(P.getX(i));
        if (s < 7.3) xs.stamm.push(P.getX(i)); // (unten ist nur der Stamm)
      }
    });
    const mitte = (l) => (Math.min(...l) + Math.max(...l)) / 2;
    const bild = links ? -1 : 1; // (world/spiegel.js)
    if (xs.stamm.length < 2 || (mitte(xs.alles) - mitte(xs.stamm)) * bild < 0.3) falsch.push(`${p.key} (${xs.stamm.length} Punkte)`);
    zahl[links ? 'links' : 'rechts']++;
  }
  ok(!falsch.length && zahl.links >= 10 && zahl.rechts > 10, `Das P in der Parklücke in Spiegelschrift: ${falsch.join(', ')} (${zahl.links} Orte im Linksverkehr, ${zahl.rechts} andere)`);
  console.log(`  Das P in der Parklücke steht richtig herum: ${zahl.links} Orte im Linksverkehr, ${zahl.rechts} andere`);
}

// --- 7. Seiten am eigenen Wagen: Schaden, Kopfruck, Ansage ------------------------------------------------------
// (Audit 9, Befund FP2, 16.12.2026) Die Simulation rechnet im Linksverkehr seitenverkehrt, gezeichnet wird gespiegelt,
// der eigene Wagen aber zurückgespiegelt (main.js setSpiegel: tesla.root.scale.x = −1). Was die Simulation an einer
// Seite trifft – Leitplanke, Bake, seitlicher Rempler –, liegt im Bild auf der anderen. Schramme, Delle, Staubwölkchen,
// Schadensbild und Kopfruck sitzen am Wagen und kamen auf die Seite der Simulation: Wer im Bild rechts an der Planke
// entlangschrammte, bekam die Schramme links, und der Kopf ruckte von der Planke weg, während OMI (über seiten()) die
// richtige Seite sagte. Geprüft gegen die Bildseite des Auslösers – mit der Projektion von world/spiegel.js und dem
// Wagen mit scale.x wie setSpiegel –, je Auslöser, in beiden Richtungen; dazu jede Stelle in src/, die einen Schaden
// setzt oder den Kopf rucken lässt: Sie nimmt die Seite am Wagen (Player.wagenSeite).
{
  const THREE = await import('three');
  const { installSpiegelRender } = await import('../src/world/spiegel.js');
  const { Player } = await import('../src/game/player.js');
  const { Game } = await import('../src/game/game.js');
  const { Baustelle } = await import('../src/game/baustelle.js');
  const { Jolt } = await import('../src/fx/jolt.js');
  // Bildseite: Punkte, projiziert im Durchgang der Welt (installSpiegelRender spiegelt dort die Projektion)
  const welt = new THREE.Scene();
  const geraet = { state: { setMaterial() {} }, renderBufferDirect() {}, punkte: [], render: (s, kam) => (geraet.x = geraet.punkte.map((v) => v.clone().project(kam).x)) };
  installSpiegelRender(geraet, welt);
  const kamera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
  const bildseite = (punkte, spiegel) => {
    SPIEGEL.on = spiegel;
    geraet.punkte = punkte;
    geraet.render(welt, kamera);
    SPIEGEL.on = false;
    return geraet.x.map((x) => (x < 0 ? 'links' : 'rechts'));
  };
  // am Wagen: 'left' liegt bei x < 0 (damage-fx.js Schrammen und Dellen, damage-cabin.js Wölkchen, fx/jolt.js)
  const LOKAL = { left: -1, right: 1 };
  const WORT = { links: 'left', rechts: 'right' };
  const genannt = (t) => (/\blinke?[nrs]?\b/i.test(t) ? 'links' : /\brechte?[nrs]?\b|\brechts\b/i.test(t) ? 'rechts' : null);
  const noop = () => {};
  const X0 = 1.875; // Mitte der Spur 2 der Autobahn
  const faelle = [];
  for (const spiegel of [false, true]) {
    const richtung = spiegel ? 'Linksverkehr' : 'Rechtsverkehr';
    for (const seite of [-1, 1]) {
      const sim = seite < 0 ? 'links' : 'rechts';
      // ein Wagen auf der Autobahn, Kamera hinter dem Fahrer, der eigene Wagen wie setSpiegel
      const neu = (x) => {
        const p = new Player();
        p.reset({});
        p.spiegel = spiegel;
        p.x = x;
        return p;
      };
      const am = (p) => {
        kamera.position.set(p.x, 1.2, 0.5);
        kamera.lookAt(p.x, 1.0, -20);
        kamera.updateMatrixWorld(true);
        const wagen = new THREE.Group();
        wagen.scale.x = spiegel ? -1 : 1;
        wagen.position.set(p.x, 0, 0);
        wagen.updateMatrixWorld(true);
        // Bildseite des Auslösers (Simulation: seite) und einer Stelle am Wagen (Zone)
        return {
          ausloeser: bildseite([new THREE.Vector3(p.x + seite * 2, 0.7, -3)], spiegel)[0],
          zone: (z) => (z in LOKAL ? bildseite([new THREE.Vector3(LOKAL[z] * 0.95, 0.6, -1).applyMatrix4(wagen.matrixWorld)], spiegel)[0] : null),
          ruck: (z) => {
            const j = new Jolt();
            j.hit(z, 1);
            return j.v.x ? bildseite([new THREE.Vector3(Math.sign(j.v.x) * 0.95, 1.2, 0).applyMatrix4(wagen.matrixWorld)], spiegel)[0] : 'kein Ruck zur Seite';
          },
        };
      };
      const fall = (was, aus, wo) => {
        faelle.push(was);
        for (const [k, v] of Object.entries(wo)) ok(v === aus, `${richtung}, ${was} (Simulation ${sim}, im Bild ${aus}): ${k} ${v}`);
      };
      // Leitplanke: hineinlenken, bis rails() schrammt; der Kopf ruckt mit dem, was main.js jolt.hit gibt (e.wagen)
      {
        const p = neu(seite < 0 ? -7.5 : 9.7);
        const schienen = [];
        for (let i = 0; i < 120 && !schienen.length; i++) {
          p.update(1 / 60, { steer: seite, throttle: 0.3, brake: 0, steerKey: seite, steerLog: [], analog: 0 }, {});
          for (const e of p.events) if (e.type === 'rail') schienen.push(e);
        }
        const B = am(p);
        const zonen = Object.keys(p.damage.scratches).filter((z) => p.damage.scratches[z] > 0);
        ok(schienen.length > 0 && zonen.length === 1, `${richtung}, Leitplanke ${sim}: keine Schramme (${zonen.join()})`);
        if (schienen.length && zonen.length === 1) {
          // (ohne e.wagen gab main.js die Seite der Simulation: e.side)
          const e = schienen[0];
          ok(e.wagen in LOKAL, `${richtung}, Leitplanke ${sim}: Ereignis rail ohne Seite am Wagen (e.wagen, für jolt.hit in main.js)`);
          fall('Leitplanke', B.ausloeser, { Schramme: B.zone(zonen[0]), Kopfruck: B.ruck(e.wagen ?? (e.side < 0 ? 'left' : 'right')) });
        }
      }
      // seitlicher Rempler über Game.onCrash: Delle (und Wölkchen), Schadensbild, Kopfruck (fx.shake) und OMIs Satz,
      // den main.js über seiten() sagt
      {
        const p = neu(X0);
        const log = {};
        const g = {
          player: p, gags: { fail: noop }, stats: { crashes: 0, cleanDistance: 0 }, tally: { hits: 0, front: 0, extra: 0 }, eco: { cheer: noop },
          audio: { crash: noop }, fx: { shake: (v, z) => (log.ruck = z) }, onMood: noop, cockpit: { nomi: { setMood: noop } }, ui: { damage: noop, toast: noop },
          later: (dt, f) => f(), say: (t) => (log.satz = t), chat: noop, burst: noop, dsMoment: noop, end: noop, waveAt: noop, fiveMissbilligung: noop,
          t: 0, omiGesagt: new Map(), schadenSatz: Game.prototype.schadenSatz, oha: { unfall: () => { log.ruhe = true; } },
        };
        const ev = { type: 'crash', car: { s: p.s, speed: p.speed, len: 4.5, w: 1.9 }, dx: seite * 1.5, ds: 0, lonOverlap: 4, latOverlap: 0.4 };
        const zufall = Math.random;
        Math.random = () => 0; // OMIs erster Satz nennt die Seite („Nur eine Schramme {wo}.“)
        try {
          Game.prototype.onCrash.call(g, ev);
          ok(log.ruhe, `${richtung}, Rempler ${sim}: Oha-Ruf bleibt möglich`);
        } finally {
          Math.random = zufall;
        }
        const B = am(p);
        const zonen = Object.keys(p.damage.zones).filter((z) => p.damage.zones[z] > 0);
        ok(zonen.length === 1 && !!log.satz, `${richtung}, Rempler ${sim}: Delle ${zonen.join()}, Satz ${log.satz}`);
        SPIEGEL.on = spiegel;
        const satz = log.satz ? seiten(log.satz) : '';
        SPIEGEL.on = false;
        if (zonen.length === 1) {
          fall('seitlicher Rempler', B.ausloeser, { Delle: B.zone(zonen[0]), Schadensbild: genannt(p.damage.word(zonen[0])), Kopfruck: B.ruck(log.ruck), 'OMI sagt': genannt(satz) });
          ok(WORT[genannt(p.damage.word(zonen[0]))] === zonen[0], `Schadensbild nennt ${p.damage.word(zonen[0])} für ${zonen[0]}`);
        }
      }
      // Bake der Baustelle (Baustelle.touch: angelehnt oder geschoben)
      {
        const p = neu(X0);
        const bau = { g: { t: 100, player: p, audio: { scrape: noop }, fx: { shake: noop }, eco: { cheer: noop }, chat: noop, chatLine: String }, zone: { entered: true, done: false, touches: 0 }, touchT: -1e9, rnd: () => 1 };
        Baustelle.prototype.touch.call(bau, seite, true);
        const B = am(p);
        const zonen = Object.keys(p.damage.scratches).filter((z) => p.damage.scratches[z] > 0);
        ok(zonen.length === 1, `${richtung}, Bake ${sim}: keine Schramme`);
        if (zonen.length === 1) fall('Bake', B.ausloeser, { Schramme: B.zone(zonen[0]) });
      }
    }
  }
  // jede Stelle in src/, die einen Schaden setzt, den Kopf rucken lässt oder den Rumms spielt, nimmt die Seite am Wagen
  // (wagen, e.wagen, Player.wagenSeite) oder eine ohne Seite ('front', 'rear'); fx.shake reicht seine Zone an jolt.hit
  // weiter (main.js), geprüft werden dort seine Aufrufer
  const SENKEN = [['damage.scrape(', 0], ['damage.hit(', 0], ['jolt.hit(', 0], ['fx.shake(', 1], ['audio.crash(', 0]];
  const WEITER = ['main.js: jolt.hit(zone, v)'];
  const dateien = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? dateien(join(d, e.name)) : e.name.endsWith('.js') ? [join(d, e.name)] : []));
  const SRC = fileURLToPath(new URL('../src/', import.meta.url));
  let stellen = 0;
  const weiter = [];
  for (const f of dateien(SRC)) {
    const text = readFileSync(f, 'utf8');
    for (const [name, n] of SENKEN) {
      for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
        // Argumente bis zur schließenden Klammer, an Kommas der obersten Ebene getrennt
        const args = [''];
        let tiefe = 1;
        let j = i + name.length;
        for (; j < text.length && tiefe > 0; j++) {
          const ch = text[j];
          if ('([{'.includes(ch)) tiefe++;
          else if (')]}'.includes(ch) && --tiefe === 0) break;
          if (ch === ',' && tiefe === 1) args.push('');
          else args[args.length - 1] += ch;
        }
        const a = (args[n] || '').trim();
        const wo = `${f.slice(SRC.length)}: ${text.slice(i, j + 1)}`;
        if (WEITER.includes(`${f.slice(SRC.length)}: ${text.slice(i, j + 1).replace(/^.*?jolt/, 'jolt')}`)) {
          weiter.push(wo);
          continue;
        }
        if (n > 0 && args.length <= n) continue; // fx.shake(v) ohne Zone: Wackeln ohne Seite
        stellen++;
        ok(/wagen/i.test(a) || /^'(front|rear)'$/.test(a), `nimmt die Seite der Simulation statt der am Wagen – ${wo}`);
      }
    }
  }
  ok(stellen >= 6, `nur ${stellen} Stellen mit Schaden, Kopfruck oder Rumms gefunden`);
  ok(weiter.length === WEITER.length, `Weiterreichen nicht gefunden: ${WEITER.join(', ')} (gefunden: ${weiter.join(', ')})`);
  // wer den eigenen Wagen zurückspiegelt, sagt es auch dem Player
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const setzt = main.split(/\nfunction /).filter((fn) => fn.includes('tesla.root.scale.x ='));
  ok(setzt.length > 0 && setzt.every((fn) => /\.player\.spiegel = on\b/.test(fn)), 'main.js: wo der eigene Wagen zurückgespiegelt wird (tesla.root.scale.x), bekommt der Player kein spiegel');
  console.log(`  Seiten am eigenen Wagen: ${faelle.length} Fälle (Leitplanke, seitlicher Rempler, Bake je Seite, beide Richtungen) gegen die Bildseite, ${stellen} Stellen in src/ nehmen die Seite am Wagen`);
}

// --- Nach einem Zurücksetzen der Grafikkarte -------------------------------------------------------------------------
// (Fehlersuche 29.12.2026: three.js legt seinen Zustand danach neu an, renderer.state ist dann ein anderes Objekt. Der Tausch
// der Vorderseite saß nur am alten: In London und Kapstadt waren Himmel und Straße danach schwarz, bis man neu lud.) Geprüft
// mit einem Gerät, das wie WebGLRenderer über renderBufferDirect und state.setMaterial zeichnet, vor und nach dem Ereignis.
{
  const THREE = await import('three');
  const { installSpiegelRender } = await import('../src/world/spiegel.js');
  const welt = new THREE.Scene();
  const andere = new THREE.Scene();
  const zustand = () => ({ umlauf: null, setMaterial(_, cw) { this.umlauf = cw; } });
  const geraet = {
    domElement: new EventTarget(), state: zustand(),
    renderBufferDirect() { geraet.state.setMaterial(null, false); },
    render(szene, kam) { geraet.renderBufferDirect(kam); },
  };
  installSpiegelRender(geraet, welt);
  const kam = new THREE.PerspectiveCamera();
  const gedreht = (szene, an) => {
    SPIEGEL.on = an;
    geraet.render(szene, kam);
    SPIEGEL.on = false;
    return geraet.state.umlauf;
  };
  for (const wann of ['vor dem Zurücksetzen', 'nach dem ersten Zurücksetzen', 'nach dem zweiten']) {
    ok(gedreht(welt, true) === true, `${wann}: Im Linksverkehr zeichnet die Welt ihre Rückseiten statt der Vorderseiten`);
    ok(gedreht(welt, false) === false, `${wann}: Im Rechtsverkehr sind die Vorderseiten der Welt vertauscht`);
    ok(gedreht(andere, true) === false, `${wann}: Cockpit und Mini Adam werden nicht gespiegelt, ihre Vorderseiten aber vertauscht`);
    geraet.state = zustand();
    geraet.domElement.dispatchEvent(new Event('webglcontextrestored'));
  }
}

// --- Pfeile, die über Bilder stehen bleiben, nach dem Wechsel der Fahrseite ------------------------------------------
// (Audit 11 R8-J1: Die HUD-Zeile (ui.js setTurn) malte ihren Pfeil nur bei neuer Art der Ansage neu. Hinter dem
// Eurotunnel war die Ansage schon vor dem Kippen der Welt „Auffahrt M20“ (merge) – der Pfeil fädelte im Linksverkehr
// weiter von rechts ein.) Geprüft am echten HUD, im Takt von main.js (0,25 s) und mit SPIEGEL wie spiegelTick, auf
// Fahrten über den Ärmelkanal in beiden Richtungen: Jeder Pfeil mit Seite (Ausfahrt, Einfädeln) zeigt die Seite der Welt.
{
  installHud();
  const { UI } = await import('../src/ui/ui.js');
  const ui = new UI(document.createElement('div'));
  // die Zeichenfläche des Pfeils merkt sich, ob ihr letzter Pfeil gespiegelt gemalt wurde (drawTurnIcon: scale(−s, s))
  const icon = { mirror: null };
  const rec = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : k === 'scale' ? (sx, sy) => (icon.mirror ??= sx < 0 && sy > 0) : k === 'clearRect' ? () => (icon.mirror = null) : k === 'measureText' ? () => ({ width: 0 }) : () => {}),
    set: (t, k, v) => ((t[k] = v), true),
  });
  ui.turnIcon.getContext = () => rec;
  const pos = (n) => G.places.findIndex((p) => p.name === n);
  let takte = 0;
  let wechsel = 0;
  const naechste = new Map();
  let kopfFalsch = '';
  for (const [von, nach] of [['Erlensee', 'London'], ['London', 'Paris']]) {
    const trip = new Trip({ start: G.places[pos(von)].node, place: pos(von) });
    trip.setTarget(pos(nach), false);
    const nav = new NavModel(trip);
    let x = J.L0;
    let t = 0;
    let falsch = null;
    let seite = secLinks(trip.section);
    for (let k = 0; k < 200000 && trip.target >= 0; k++) {
      const s = trip.s + 5;
      t += 5 / 25;
      const sec = trip.section;
      if (sec.kind === 'ab') {
        const f = sec.fork;
        if (f && !f.taken && f.s - s < J.decel - 20) x = f.forced || trip.planFor(f) === 'exit' ? J.L0 : 5.625;
        else if (s - sec.s0 > J.accel) x = 5.625;
      } else x = J.L0;
      const p0 = trip.profile(s);
      trip.update(s, Math.min(Math.max(x, p0.xmin), p0.xmax));
      SPIEGEL.on = secLinks(trip.section);
      if (SPIEGEL.on !== seite) {
        seite = SPIEGEL.on;
        wechsel++;
      }
      if (t < 0.25) continue;
      t = 0;
      const ins = nav.instruction();
      ui.setTurn(ins);
      // (nebenbei auf derselben Fahrt: Die Überschrift der nächsten Gabelung nennt, was dort ist)
      if (ins.next && ins.next.fork !== ins.fork) {
        const { kind, name } = ins.next;
        const kopf = ui.turnNext.firstChild.textContent;
        const art = kind === 'ausfahrt' ? 'Ausfahrt' : /kreuz$/i.test(name) ? 'Kreuz' : kind === 'ende' ? 'Autobahnende' : 'Dreieck oder Verzweigung';
        naechste.set(art, (naechste.get(art) || 0) + 1);
        if (kopf !== (kind === 'ausfahrt' ? 'Nächste Ausfahrt' : 'Als Nächstes')) kopfFalsch ||= `„${kopf} ${name}“`;
      }
      if (ins.turn !== 'exit' && ins.turn !== 'merge') continue;
      takte++;
      if (icon.mirror !== SPIEGEL.on && !falsch) falsch = `${ins.turn} „${ins.head}“ bei s = ${Math.round(trip.s)}: Pfeil ${icon.mirror ? 'gespiegelt' : 'rechtsverkehrt'}, Welt ${SPIEGEL.on ? 'links' : 'rechts'}`;
    }
    ok(trip.target < 0, `HUD-Pfeil: ${von} → ${nach} nicht angekommen`);
    ok(!falsch, `HUD-Pfeil ${von} → ${nach}: ${falsch}`);
  }
  SPIEGEL.on = false;
  ok(wechsel >= 2 && takte > 100, `HUD-Pfeil: nur ${wechsel} Seitenwechsel, ${takte} Takte mit Pfeil gefahren`);
  // (Code-Audit 11 R55-X: Am Seligenstädter Dreieck stand „Nächstes Kreuz Seligenstädter Dreieck“, am Autobahnende
  // „Nächste Ausfahrt Autobahnende“; OMI sagt dort „Als Nächstes: …“)
  ok(!kopfFalsch, `HUD-Zeile der nächsten Gabelung: ${kopfFalsch}`);
  ok(naechste.get('Ausfahrt') > 0 && naechste.get('Dreieck oder Verzweigung') > 0, `HUD-Zeile der nächsten Gabelung: nur ${[...naechste.keys()].join(', ')} gefahren`);
  console.log(`  HUD-Pfeil: ${takte} Takte mit Ausfahrt oder Einfädeln über den Ärmelkanal, ${wechsel} Seitenwechsel; nächste Gabelung: ${[...naechste].map(([a, n]) => `${n} × ${a}`).join(', ')}`);
}

// --- 7b. Die Jobs im Linksverkehr -------------------------------------------------------------------------------------
// (30.12.2026: „20 Sekunden auf der freigeschalteten linken Spur“ stand in England die ganze Fahrt in der Jobliste,
// während OMI, der Balken und der Chat von der rechten sprachen, ebenso auf dem Zettel am Handy, in Pause und Abspann)
{
  const { all } = await import('./lib/fakedom.mjs');
  const { JOB_TEMPLATES: JOBS } = await import('../src/data.js');
  const { UI } = await import('../src/ui/ui.js');
  const mitSeite = JOBS.filter((j) => /linke|rechte/i.test(j.text));
  ok(mitSeite.length > 0, 'Jobs: keiner nennt eine Seite');
  const liste = mitSeite.map((j) => ({ ...j, done: false, failed: false, progress: 0 }));
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const setzt = main.slice(main.indexOf('function setSpiegel('), main.indexOf('function spiegelTick('));
  ok(/ui\.jobs\(game\.jobs, game\.fiveStand\(\)\)/.test(setzt), 'main.js setSpiegel: Die Jobliste wird beim Wechsel der Fahrseite nicht neu geschrieben');
  for (const on of [false, true, false]) {
    SPIEGEL.on = on;
    const ui = new UI(document.createElement('div'));
    const toasts = [];
    ui.toast = (t) => toasts.push(t);
    ui.jobs(liste, null);
    for (const j of liste) ui.jobDone(j.text);
    const zeilen = all(ui.jobsEl).filter((n) => n.className === 'job-text').map((n) => n.textContent);
    liste.forEach((j, i) => {
      const soll = on ? seitenTausch(j.text) : j.text;
      ok(zeilen[i] === soll, `Jobliste ${on ? 'im Linksverkehr' : 'im Rechtsverkehr'}: „${zeilen[i]}“ statt „${soll}“`);
      ok(toasts[i] === `✅ Job erledigt: ${soll}`, `Job erledigt ${on ? 'im Linksverkehr' : 'im Rechtsverkehr'}: „${toasts[i]}“ statt „${soll}“`);
    });
  }
  SPIEGEL.on = false;
  ok(/el\('span', 'job-text', r, seiten\(j\.text\)\)/.test(readFileSync(new URL('../src/ui/menus.js', import.meta.url), 'utf8')), 'menus.js jobRow: Pause und Abspann nennen die Seite wie im Rechtsverkehr');
}

// --- 8. OMIs Stimme und ihr Untertitel im Linksverkehr -----------------------------------------------------------
// (Code-Audit 11 R44-O1, 20.12.2026) main.js tauschte die Seiten eines Satzes beim Einreihen (speech.say). Ein Satz mit
// Wortlaut (opts.wortlaut, seit R29-Antwort-13 auch „Die linke Fahrspur ist freigeschaltet.“) bekam seinen Text erst,
// wenn er dran war – ungetauscht: Die Stimme sagte „linke“, der Untertitel „rechte“. OMIs übrige Sätze tauschte die
// Oberfläche ein zweites Mal (Game.say gibt dem Untertitel den Text der Sprachausgabe): „Leitplanke links gestreift.“
// unter der Stimme „… rechts …“. Und ein Satz, der in Frankreich eingereiht wurde und in England begann, klang mit den
// Seiten vom Einreihen. Seitdem tauscht die Sprachausgabe, wenn der Satz beginnt (speech.js wort = seiten, main.js).
// Geprüft mit der Verdrahtung aus main.js (Sprachausgabe samt wort, Oberfläche wie uiFacade): Stimme = Untertitel.
{
  const { Speech } = await import('../src/speech.js');
  const { BOARD } = await import('../src/data.js');
  const { damageLine } = await import('../src/game/damage.js');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const a = main.indexOf('const speech = new Speech();');
  const b = main.indexOf('speech.enabled = settings.speech;');
  ok(a >= 0 && b > a, 'main.js: Aufbau der Sprachausgabe nicht gefunden');
  // die Oberfläche (uiFacade): OMI, Navi-Durchsage und Mini Adam tauschen ihre Untertitel selbst
  for (const k of ['nomi', 'naviDurchsage', 'adam']) ok(new RegExp(`\\n  ${k}: \\([^)]*\\) => ui\\.${k}\\(seiten\\(t\\)`).test(main), `main.js uiFacade: ${k} tauscht die Seiten nicht`);
  const gesprochen = [];
  const alt = { window: globalThis.window, U: globalThis.SpeechSynthesisUtterance };
  globalThis.window = { speechSynthesis: { getVoices: () => [{ name: 'Anna', lang: 'de-DE' }, { name: 'Markus', lang: 'de-DE' }], speak: (u) => gesprochen.push(u), cancel() {}, pause() {}, resume() {} } };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  const speech = new Function('Speech', 'seiten', main.slice(a, b) + '\nreturn speech;')(Speech, seiten);
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 11, endless: true });
  const g = sim.game;
  sim.step(30);
  g.speech = speech;
  const untertitel = [];
  for (const k of ['nomi', 'naviDurchsage', 'adam']) g.ui[k] = (t, d) => (untertitel.push(seiten(t)), { t: d });
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0 };
  const warte = (n = 120) => {
    for (let i = 0; i < n; i++) g.update(1 / 30, ctl, null);
  };
  const fall = async (name, roh, sag, { vorher = null } = {}) => {
    speech.stopAll();
    await new Promise((r) => setTimeout(r, 80));
    gesprochen.length = 0;
    untertitel.length = 0;
    SPIEGEL.on = vorher === null;
    sag();
    warte();
    if (vorher !== null) {
      // eingereiht in Frankreich hinter einem anderen Satz, der zu Ende spricht, nachdem die Welt gekippt ist
      SPIEGEL.on = true;
      gesprochen.find((u) => u.text === vorher)?.onend?.();
      await new Promise((r) => setTimeout(r, 400));
      warte();
    }
    // (nur dieser Satz, in welcher Seite auch immer – was das Spiel nebenher sagt, zählt nicht)
    const r = roh.replace(FEST, '');
    const dieser = (t) => typeof t === 'string' && [r, seitenTausch(r)].includes(t.replace(FEST, ''));
    const u = gesprochen.find((x) => dieser(x.text));
    const z = untertitel.find(dieser);
    ok(!!u && !!z, `${name}: nicht gesprochen (${gesprochen.map((x) => x.text).join(' | ')})`);
    if (u && z) {
      ok(u.text === z, `${name}: Stimme „${u.text}“, Untertitel „${z}“`);
      ok(u.text === seiten(roh), `${name}: Stimme „${u.text}“ statt „${seiten(roh)}“`);
    }
  };
  const schramme = damageLine('scrape', 'left', () => 0);
  await fall('Schramme (Satz ohne Wortlaut)', schramme, () => g.say(schramme, 'talk', { priority: false }));
  await fall('Linke Spur frei (Satz mit Wortlaut)', BOARD.leftLane, () => g.say(BOARD.leftLane, 'happy', { wortlaut: () => BOARD.leftLane }));
  await fall('Eingereiht vor der Überfahrt, gesprochen dahinter', schramme, () => (speech.say('Platzhalter.', 'kassandra'), g.say(schramme, 'talk')), { vorher: 'Platzhalter.' });
  // Mini Adams erste Fahrt links nennt die Seite schon, wie man sie sieht (FEST): Stimme und Untertitel ohne Tausch
  const fest = LINKSFAHRT.saetze.find((z) => z.adam && /links/.test(z.adam)).adam;
  await fall('Erste Fahrt links (FEST)', FEST + fest, () => g.linksfahrt.adam(fest));
  speech.stopAll();
  SPIEGEL.on = false;
  globalThis.window = alt.window;
  globalThis.SpeechSynthesisUtterance = alt.U;
}

// --- 8b. Das Spiel selbst tauscht keine Seite -------------------------------------------------------------------
// (Code-Audit 11 R61, Hinweis von Codex, 22.12.2026) Getauscht wird einmal, wo die Texte das Spiel verlassen (main.js
// uiFacade, speech.js wort). Der Ruf „Trödel Mini Adam auf der rechten Spur“ kam schon getauscht aus dem Spiel
// (stream.js troedeln), die Oberfläche tauschte ihn zurück, und in London stand wieder „rechten“. Derselbe Stream mit
// und ohne Linksverkehr sagt deshalb wörtlich dasselbe – in jedem Kanal, den die Oberfläche tauscht.
{
  const strom = (on, seed) => {
    SPIEGEL.on = on;
    const sim = makeStream({ driver: DRIVERS.troedler, seed, endless: true });
    const { game: g, log } = sim;
    const adam = [];
    const uiAdam = g.ui.adam;
    g.ui.adam = (t, d, n) => (adam.push(t), uiAdam(t, d, n));
    sim.step(700);
    // (dazu jeder Ruf, der vom Fahren abhängt, einmal von Hand)
    const vor = log.chat.length;
    for (const why of ['steht', 'rechts', 'langsam', 'runde']) for (let i = 0; i < 8; i++) {
      g.fits = () => true;
      g.troedel.lastT = -1e9;
      g.troedeln(why);
    }
    SPIEGEL.on = false;
    return { chat: log.chat.map((c) => c.text), toast: log.toast.map((c) => c.text), speak: log.speak.map((c) => c.text), say: log.say.map((c) => c.text), adam, hand: log.chat.length - vor };
  };
  let seitig = 0;
  for (const seed of [21, 22]) {
    const [ohne, mit] = [strom(false, seed), strom(true, seed)];
    ok(mit.hand >= 32, `Keim ${seed}: nur ${mit.hand} Trödel-Rufe von Hand`);
    for (const k of ['chat', 'toast', 'speak', 'say', 'adam']) {
      const i = mit[k].findIndex((t, j) => t !== ohne[k][j]);
      ok(mit[k].length === ohne[k].length && i < 0, `Keim ${seed}, ${k}: Im Linksverkehr sagt das Spiel „${mit[k][i]}“ statt „${ohne[k][i]}“ (die Oberfläche tauscht noch einmal)`);
      seitig += mit[k].filter((t) => seitenTausch(String(t)) !== t).length;
    }
  }
  ok(seitig >= 20, `nur ${seitig} Sätze mit einer Seite – prüft der Abschnitt noch?`);
}

// --- 9. Mini Adam winkt aus seinem Fenster dem Menschen am Gehweg davor ------------------------------------------
// (Code-Audit 11 R49-L1, 20.12.2026) Der Gruß „gehsteig“ (game/wave.js) suchte den Menschen immer auf der linken Seite
// der Simulation, und Mini Adam schaute und winkte zum Fenster. Im Linksverkehr ist die Simulation seitenverkehrt und
// wird gespiegelt gezeichnet, der eigene Wagen aber zurückgespiegelt (main.js setSpiegel): Das Fenster ist im Bild links,
// der Mensch stand im Bild rechts – er winkte zum leeren Gehweg. Geprüft je Fahrseite mit einem Menschen auf jedem
// Gehweg: Wem er winkt, der steht im Bild auf der Seite seines Fensters; dazu die Verdrahtung in main/mimik.js.
console.log('9. Gruß zum Gehweg vor dem Fenster:');
{
  const u = 100;
  const at = (name, x, d) => ({ name, x, y: 0, z: -(u + d), ry: x < STREET.lane ? Math.PI / 2 : -Math.PI / 2 });
  const links = at('frau_wave', STREET.curbL - STREET.strip - 1, 15);
  const rechts = at('mann_wave', STREET.curbR + STREET.strip + 1, 15);
  // Fahrerfenster am Wagen (models/tesla.js, Wagenkoordinaten: x < 0 links); der Wagen trägt scale.x wie setSpiegel, das
  // Bild spiegelt die Welt (world/spiegel.js) – Bildseite = Seite in der Simulation × (spiegel ? −1 : 1)
  const FENSTER_X = -0.75;
  const { WaveRule, walkerToWave, WAVE } = WAVE_JS;
  // (ohne winkSeite: die eine Seite WAVE.side für beide Fahrseiten, wie bis R49-L1)
  const winkSeite = WAVE_JS.winkSeite || (() => WAVE.side);
  for (const spiegel of [false, true]) {
    const bild = (simSeite) => simSeite * (spiegel ? -1 : 1);
    const fenster = Math.sign(bild(FENSTER_X * (spiegel ? -1 : 1)));
    const who = walkerToWave(new WaveRule(), 1000, 3, [links, rechts], u, 'A', winkSeite(spiegel));
    ok(!!who, `${spiegel ? 'Linksverkehr' : 'Rechtsverkehr'}: winkt niemandem`);
    if (who) ok(bild(who.side) === fenster, `${spiegel ? 'Linksverkehr' : 'Rechtsverkehr'}: winkt ${who.name} im Bild ${bild(who.side) < 0 ? 'links' : 'rechts'}, sein Fenster ist ${fenster < 0 ? 'links' : 'rechts'}`);
  }
  const mimik = readFileSync(new URL('../src/main/mimik.js', import.meta.url), 'utf8');
  const call = (mimik.match(/walkerToWave\(([^;]*)\)/) || [])[1] || '';
  ok(/winkSeite\(SPIEGEL\.on\)/.test(call), `main/mimik.js: walkerToWave ohne die Seite der Fahrt (winkSeite(SPIEGEL.on)): ${call}`);
  ok(/waveAt\('gehsteig', \{ look: 'window'/.test(mimik), 'main/mimik.js: Gruß zum Gehweg schaut nicht zum Fenster');
}

// --- 10. Ladestopp in der Nachbarbucht: Säule, Ladeklappe, Stecker, Fenster und Popcorn wie zu Hause --------------
// (Besitzer, 20.12.2026, „Nachbarbucht, Säule richtig“; Code-Audit 11 R48-L1, R51-Antwort-L1) Im Linksverkehr ist der
// eigene Wagen zurückgespiegelt (main.js setSpiegel: scale.x = −1): Ladeklappe und Fahrerfenster sitzen in der
// Simulation rechts. Er parkte trotzdem in der Heldenbucht 3, die Säule stand an der anderen Seite – das Kabel lief quer
// durchs Heck zur Buchse drüben, Mini Adam saß hinter der geschlossenen Scheibe auf der fernen Seite, das Popcorn flog
// über den Wagen. Seitdem setzt er in die Nachbarbucht 4, Kabel, Popcorn-Stand und Kameras sind an der Säule gespiegelt.
// Geprüft mit dem echten Wagen (models/tesla.js) im Park eines Abschnitts in Deutschland und in Großbritannien: Im Bild
// (Welt gespiegelt, Wagen zurückgespiegelt) liegt dieselbe Szene wie zu Hause – im Rahmen des Wagens die Säule, im
// Rahmen der Säule (Kabel) die Buchse, im Rahmen der Maschine das offene Fenster und im Rahmen der Säule jede Kamera
// genau dort, wo sie zu Hause liegen; der Weg in die Bucht und hinaus kreuzt den Bordstein nur an der Einfahrt.
console.log('10. Ladestopp in der Nachbarbucht:');
{
  const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createImageData' ? (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
  const THREE = await import('three');
  const CH = await import('../src/world/xxl/charge.js');
  const ST = await import('../src/scenes/stop.js');
  const TW = await import('../src/world/xxl/towns.js');
  const { buildTesla } = await import('../src/models/tesla.js');
  const { windowAim, POPPING_AT, POPPING_YAW } = await import('../src/world/xxl/popping.js');
  const { CHARGE_KEYS } = await import('../src/scenes/start.js');
  const { CHARGE, ROLL_T } = CH;
  // (ohne die Nachbarbucht: alles wie zu Hause, so wie bis R51-Antwort-L1)
  const anSaeule = ST.anSaeule || ((o) => o);
  const rigAn = TW.rigAnSaeule || ((g, c, y) => (g.position.set(c.x - CHARGE.post[1], y, -(c.u - CHARGE.post[0])), (g.rotation.y = -Math.PI / 2), g));
  const tesla = buildTesla();
  tesla.setWindow(1);
  const portPos = tesla.port().pos.clone();
  const win = windowAim(tesla.windowOpening(), new THREE.Vector3());
  const Y = new THREE.Vector3(0, 1, 0);
  const FACE = -Math.PI / 2;
  const nodeIn = (cc) => G.nodes.findIndex((n) => n.cc === cc);
  const r3 = (v) => `(${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`;
  const szene = (cc) => {
    const sec = { kind: 'park', node: nodeIn(cc), s0: 5000, s1: 5000 + 400, park: 0 };
    const c = CH.chargeOf(sec);
    const links = !!c.links;
    // Halt in der Spur wie im Spiel (PARK.halt = dockHalt(PARK.u)), Stand in der Bucht am Ende des Einparkens
    const plan = CH.stopPlan(sec, sec.s0 + CH.dockHalt(c.u), STREET.lane);
    const q = plan.dock.pose(plan.dock.T, {});
    tesla.root.position.set(q.x, 0.05, -q.u);
    tesla.root.quaternion.setFromEuler(new THREE.Euler(0, -q.yaw, 0, 'YXZ'));
    tesla.root.scale.set(secLinks(sec) ? -1 : 1, 1, 1);
    tesla.root.updateMatrixWorld(true);
    const carM = tesla.root.matrixWorld.clone();
    // Rahmen des Wagens ohne Maßstab (carMatrix der Szene: die Schlüssel der Kameras)
    const carU = new THREE.Matrix4().compose(tesla.root.position, tesla.root.quaternion, new THREE.Vector3(1, 1, 1));
    const kind = links ? CHARGE.kindStartLinks : CHARGE.kindStart;
    const rig = rigAn(new THREE.Group(), { u: c.u, x: CHARGE.front, kind }, 0.05);
    rig.updateMatrixWorld(true);
    const rigInv = rig.matrixWorld.clone().invert();
    // Maschine auf der Säule (planPark: popcorn_post an der Säule, FACE), wie stopBegin sie stellt
    const st = { x: CHARGE.front - CHARGE.post[1], y: 0.05, z: -(c.u - CHARGE.post[0]), ry: FACE };
    const mach = new THREE.Group();
    mach.position.fromArray(POPPING_AT).applyAxisAngle(Y, st.ry).add(new THREE.Vector3(st.x, st.y, st.z));
    mach.rotation.y = st.ry + POPPING_YAW;
    anSaeule(mach, st.z, plan.links);
    mach.updateMatrixWorld(true);
    const machInv = mach.matrixWorld.clone().invert();
    const post = new THREE.Vector3(st.x, 0.05, st.z);
    const keys = (plan.links ? ST.STOP_KEYS_LINKS : ST.STOP_KEYS) || ST.STOP_KEYS;
    const roll = (plan.links ? ST.CHARGE_KEYS_LINKS : CHARGE_KEYS) || CHARGE_KEYS;
    return {
      sec, c, plan, links,
      // die Säule im Rahmen des Wagens (mit seinem Maßstab: so liegt sie im Bild zu Klappe und Fenster)
      post: post.clone().applyMatrix4(carM.clone().invert()),
      port: portPos.clone().applyMatrix4(carM).applyMatrix4(rigInv),
      normal: tesla.port().normal.clone().transformDirection(carM).transformDirection(rigInv),
      aim: win.clone().applyMatrix4(carM).applyMatrix4(machInv),
      cams: [...keys, ...roll].map((k) => new THREE.Vector3(...k.pos).applyMatrix4(carU).applyMatrix4(rigInv)),
      looks: [...keys, ...roll].map((k) => new THREE.Vector3(...k.look).applyMatrix4(carU).applyMatrix4(rigInv)),
    };
  };
  const de = szene('DE');
  const gb = szene('GB');
  ok(!de.links && gb.links, `Nachbarbucht: Deutschland ${de.links}, Großbritannien ${gb.links}`);
  const gleich = (a, b, eps = 1e-6) => a.distanceTo(b) < eps;
  const near = (a, b, eps) => Math.abs(a - b) <= eps;
  ok(gleich(de.post, gb.post), `Säule im Rahmen des Wagens: zu Hause ${r3(de.post)}, im Linksverkehr ${r3(gb.post)}`);
  ok(gb.post.x < 0 && Math.abs(gb.post.x - portPos.x) < 0.7 && Math.abs(gb.post.z - portPos.z) < 0.3, `Linksverkehr: Säule ${r3(gb.post)} nicht an der Ladeklappe ${r3(portPos)}`);
  ok(gleich(de.port, gb.port), `Buchse im Rahmen der Säule (Kabel): zu Hause ${r3(de.port)}, im Linksverkehr ${r3(gb.port)}`);
  // Kontrolliere auch zwischen den beiden Endlagen die Außenseite des gebogenen Schlauchs.
  // Direkt an der Tülle war der Bogen enger als der Radius des Kabels.
  const { buildChargeRig } = await import('../src/world/xxl/chargerig.js');
  for (const z of [de, gb]) {
    const r = buildChargeRig();
    r.plug(z.port, z.normal);
    const geo = r.group.children.find((o) => o.isMesh).geometry;
    const { position, normal } = geo.attributes;
    const ix = geo.index.array;
    const [a, b, c, n, tmp] = Array.from({ length: 5 }, () => new THREE.Vector3());
    let innen = 0;
    let fehler = 0;
    for (let k = 0; k <= 60; k++) {
      r.set(k / 60);
      for (let i = 0; i < normal.count; i++) fehler = Math.max(fehler, Math.abs(n.fromBufferAttribute(normal, i).length() - 1));
      for (let i = 0; i < ix.length; i += 3) {
        const u = ix[i], v = ix[i + 1], w = ix[i + 2];
        a.fromBufferAttribute(position, u);
        b.fromBufferAttribute(position, v).sub(a);
        c.fromBufferAttribute(position, w).sub(a);
        n.fromBufferAttribute(normal, u).add(tmp.fromBufferAttribute(normal, v)).add(tmp.fromBufferAttribute(normal, w));
        if (!(b.cross(c).dot(n) > 0)) innen++;
      }
    }
    const seite = z.links ? 'links' : 'rechts';
    ok(innen === 0, `Ladekabel (${seite}): ${innen} Dreiecke gefaltet oder ohne Fläche`);
    ok(fehler < 1e-6, `Ladekabel (${seite}): Länge der Normalen weicht um ${fehler} ab`);
    r.dispose();
  }
  ok(gb.port.x < -0.225, `Linksverkehr: Buchse ${r3(gb.port)} hinter der Wand der Säule (das Kabel liefe hindurch)`);
  ok(gleich(de.aim, gb.aim), `offenes Fenster im Rahmen der Popcorn-Maschine: zu Hause ${r3(de.aim)}, im Linksverkehr ${r3(gb.aim)}`);
  ok(de.cams.every((p, i) => gleich(p, gb.cams[i]) && gleich(de.looks[i], gb.looks[i])), 'Kameras der Szene im Rahmen der Säule anders als zu Hause');
  // der Weg: Halt in der Spur wie zu Hause, Übergabe in der Spur vor dem Halt, Räder auf dem Bordstein nur an der Einfahrt
  ok(near(de.plan.dock.pose(0, {}).u, gb.plan.dock.pose(0, {}).u, 1e-9), 'Linksverkehr: Einparken beginnt nicht am Halt');
  const ende = CH.rollPose(gb.c.u, ROLL_T, {}, gb.plan.links);
  ok(ende.x === STREET.lane && ende.yaw === 0 && ende.u > CH.dockHalt(gb.c.u), `Linksverkehr: Übergabe bei u ${ende.u.toFixed(2)}, x ${ende.x}`);
  for (const S of [de, gb]) {
    const dw = { u0: S.c.drive.s0 - S.sec.s0, u1: S.c.drive.s1 - S.sec.s0 };
    let bad = 0;
    const rad = (q) => {
      const fx = Math.sin(q.yaw);
      const fu = Math.cos(q.yaw);
      for (const [a, sd] of [[-1.37, -1], [-1.37, 1], [1.505, -1], [1.505, 1]]) {
        const x = q.x + fx * a + fu * sd * 0.79;
        const u = q.u + fu * a - fx * sd * 0.79;
        if (x > STREET.curbR - 0.2 && x < CHARGE.front && !(u > dw.u0 && u < dw.u1)) bad++;
      }
    };
    for (let t = 0; t <= S.plan.dock.T; t += 0.02) rad(S.plan.dock.pose(t, {}));
    for (let t = 0; t <= ROLL_T; t += 0.02) rad(CH.rollPose(S.c.u, t, {}, S.plan.links));
    ok(bad === 0, `${S.links ? 'Linksverkehr' : 'Rechtsverkehr'}: ${bad}-mal ein Rad auf dem Bordstein außerhalb der Einfahrt`);
  }
  // (Code-Audit 11 R52-K2) Ausparken im Cockpit-Blick: Nach dem Schnitt ins Cockpit schaut der Kopf zum Fenster, durch
  // das die Kamera eben hereinkam (dem des Fahrers, im Linksverkehr in der Simulation rechts), und dreht dann nach vorn
  {
    const K = await import('../src/main/kameras.js');
    const { setSceneContext } = await import('../src/scenes/context.js');
    const { SCENE } = CH;
    globalThis.window ??= {};
    globalThis.window.innerWidth ??= 1280;
    globalThis.window.innerHeight ??= 720;
    const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.25, 3200);
    // der Kopf im Cockpit: am Fahrersitz, geradeaus (cockpit.placeCamera ohne Fahrwerk)
    const cockpit = { placeCamera: (c, M) => c.position.set(0, 1.2, 0).applyMatrix4(M) && c.quaternion.setFromRotationMatrix(M) };
    setSceneContext({ camera, cockpit, game: { player: { speed: 0 } } });
    K.carMatrix.identity();
    const dir = new THREE.Vector3();
    for (const [links, keys] of [[false, CHARGE_KEYS], [true, ST.CHARGE_KEYS_LINKS || CHARGE_KEYS.map((k) => ({ ...k, pos: [-k.pos[0], k.pos[1], k.pos[2]], look: [-k.look[0], k.look[1], k.look[2]] }))]]) {
      const fenster = Math.sign(keys[keys.length - 1].pos[0]);
      const wo = K.placeScene(1 / 30, keys, SCENE.inside + 0.05, SCENE.inside, SCENE.end, links);
      camera.getWorldDirection(dir);
      ok(wo === 'inside' && Math.sign(dir.x) === fenster && Math.abs(dir.x) > 0.5, `${links ? 'Linksverkehr' : 'Rechtsverkehr'}: Nach dem Schnitt ins Cockpit schaut der Kopf (x ${dir.x.toFixed(2)}) nicht zum Fenster, durch das die Kamera kam (x ${fenster})`);
    }
  }
  ok(/m\.placeScene\([^;]*, P\.links\)/.test(readFileSync(new URL('../src/scenes/stop.js', import.meta.url), 'utf8')), 'scenes/stop.js: Das Ausparken gibt placeScene die Nachbarbucht (P.links) nicht mit');
  // Verdrahtung: Park mit der freien Seite der Nachbarbucht, Stand und Maschine an der Säule gespiegelt, Bucht im Prüfstand
  const towns = readFileSync(new URL('../src/world/xxl/towns.js', import.meta.url), 'utf8');
  const stop = readFileSync(new URL('../src/scenes/stop.js', import.meta.url), 'utf8');
  const rest = readFileSync(new URL('../src/world/kit/rest.js', import.meta.url), 'utf8');
  ok(/charge\.links \? CHARGE\.kindStartLinks/.test(towns) && /linksBucht\(sec\) \? CHARGE\.kindStartLinks/.test(towns), 'towns.js: Ort oder Park ohne die Nachbarbucht im Linksverkehr');
  ok(/defs\.ladepark_start_links = \{ \.\.\.defs\.ladepark, make: \(b, lod\) => defs\.ladepark\.make\(b, lod, 1\) \}/.test(rest), 'rest.js: ladepark_start_links ohne freie Seite der Nachbarbucht');
  ok(/anSaeule\(r\.pop\.group, st\.z, c\.plan\.links\)/.test(stop) && /anSaeule\(stand, st\.z, c\.plan\.links\)/.test(stop), 'scenes/stop.js: Popcorn-Stand oder Maschine nicht an der Säule gespiegelt');
  ok((stop.match(/P\.links/g) || []).length >= 5, 'scenes/stop.js: Weg oder Kameras ohne die Nachbarbucht');
  console.log(`  Säule im Rahmen des Wagens ${r3(gb.post)}, Ladeklappe ${r3(portPos)}, Buchse im Rahmen der Säule ${r3(gb.port)}`);
}

// --- 11. BrunnenTV: Fenster und Megafon auf der Seite des Brunnens ------------------------------------------------
// (Besitzer, 20.12.2026, zur Frage R51 F1 „So lassen“: „Wenn der Brunnen auf der Seite des Beifahrers ist, muss das
// Fenster auf der Beifahrerseite runter und Mini Adam ruft mit dem Megafon aus der Beifahrerseite raus.“) Der Brunnen
// steht auf der Insel links in der Simulation; im Linksverkehr ist der eigene Wagen zurückgespiegelt (main.js setSpiegel),
// sein Fahrerfenster liegt dann rechts – bis R52 ging trotzdem das Fahrerfenster herunter, und Mini Adam rief mit dem
// Megafon vom Brunnen weg. Geprüft mit dem echten Wagen und der echten Figur (models/tesla.js, Maßstab wie setSpiegel)
// am Brunnenplatz eines Orts in Deutschland und einem in Großbritannien, im Bild (Welt und Wagen gleich gespiegelt = in der
// Simulation): das offene Fenster, das Megafon, sein Trichter und Mini Adams Blick liegen auf der Seite des Brunnens, die
// Kameras „Fenster“ und „Profil“ haben ihn im Bild; nach der Folge alles zu und wie vorher; Verdrahtung in scenes/tv.js
// und main.js.
console.log('11. BrunnenTV durchs Fenster auf der Seite des Brunnens:');
{
  const THREE = await import('three');
  const { buildTesla } = await import('../src/models/tesla.js');
  const { buildHandMegaphone } = await import('../src/models/megaphone.js');
  const BTV = await import('../src/world/xxl/brunnentv.js');
  const { squareOf } = await import('../src/world/xxl/plan.js');
  // (ohne die Seite: immer das Fahrerfenster, wie bis R52)
  const brunnenSeite = BTV.brunnenSeite || (() => 1);
  const tesla = buildTesla();
  const adam = tesla.adam;
  const prop = buildHandMegaphone();
  adam.holdMegaphone(prop);
  const winMesh = () => {
    let o = null;
    tesla.root.traverse((c) => {
      if (c.isMesh && c.material && c.material.userData && c.material.userData.win) o = c;
    });
    return o;
  };
  const angle = (pos, look, p) => {
    let d = Math.atan2(p.x - pos[0], -(p.z - pos[2])) - Math.atan2(look[0] - pos[0], -(look[2] - pos[2]));
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    return Math.abs((d * 180) / Math.PI);
  };
  for (const cc of ['DE', 'GB']) {
    const p = G.places.find((q) => G.nodes[q.node] && G.nodes[q.node].cc === cc && q.pop >= 20000);
    const len = G.townLen(p.pop);
    const sec = { kind: 'stadt', profile: 'stadt', link: {}, place: p.i, node: p.node, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
    const sq = squareOf(sec);
    const f = { x: sq.x - J.L0, z: -(sq.s - sq.stop) };
    const links = secLinks(sec);
    const wo = `${p.name} (${links ? 'Linksverkehr' : 'Rechtsverkehr'})`;
    ok(links === (cc === 'GB') && f.x < 0, `${wo}: Brunnen nicht links in der Simulation (${f.x.toFixed(2)}) oder Fahrseite falsch`);
    // der Wagen am Brunnen, wie die Szene ihn stellt: Rahmen der Simulation = carMatrix (ohne Maßstab), dazu scale.x
    tesla.root.position.set(0, 0, 0);
    tesla.root.quaternion.identity();
    tesla.root.scale.set(links ? -1 : 1, 1, 1);
    const seite = brunnenSeite(f.x, tesla.root.scale.x);
    ok(seite === (links ? -1 : 1), `${wo}: Folge durchs ${seite < 0 ? 'Beifahrer' : 'Fahrer'}fenster`);
    // Fenster: Das Glas fällt auf der Seite des Wagenmodells weg, die win.value.y nennt (teslaStoff.js fensterMaterial)
    tesla.setWindow(1, seite);
    const wm = winMesh();
    const w = wm ? wm.material.userData.win.value.y : 0;
    ok(!!wm && Math.sign(w * tesla.root.scale.x) === Math.sign(f.x), `${wo}: Das offene Fenster liegt in der Simulation ${w * tesla.root.scale.x < 0 ? 'links' : 'rechts'}, der Brunnen ${f.x < 0 ? 'links' : 'rechts'}`);
    // Mini Adam: Blick zum Brunnen (wie tvBegin), Megafon gehoben, Kopf zum Fenster (wie tvPlace)
    const fx = f.x * Math.sign(tesla.root.scale.x);
    adam.lookAt([-fx, 0.85, -f.z], 20);
    for (let t = 0; t <= 3; t += 1 / 30) adam.animate(t, { megafon: BTV.megaphoneAt(Math.min(t + 1.2, 2.5)), megaSeite: seite, look: seite });
    tesla.root.updateMatrixWorld(true);
    const sitz = new THREE.Vector3().setFromMatrixPosition(adam.root.matrixWorld);
    const mp = new THREE.Vector3().setFromMatrixPosition(prop.matrixWorld);
    const trichter = new THREE.Vector3(0, 1, 0).applyMatrix4(prop.matrixWorld).sub(mp).normalize();
    const zumBrunnen = new THREE.Vector3(f.x, mp.y, f.z).sub(mp).normalize();
    const kopf = new THREE.Vector3().setFromMatrixPosition(adam.head.matrixWorld);
    const blick = new THREE.Vector3(0, 0, 1).applyMatrix4(adam.head.matrixWorld).sub(kopf);
    ok(prop.visible && Math.sign(mp.x - sitz.x) === Math.sign(f.x), `${wo}: Das Megafon liegt ${mp.x - sitz.x < 0 ? 'links' : 'rechts'} von Mini Adam, der Brunnen ${f.x < 0 ? 'links' : 'rechts'}`);
    ok(trichter.dot(zumBrunnen) > 0.6, `${wo}: Der Trichter zeigt nicht zum Brunnen (${trichter.dot(zumBrunnen).toFixed(2)})`);
    ok(Math.sign(blick.x) === Math.sign(f.x) && Math.abs(blick.x) > 0.3, `${wo}: Mini Adam schaut zur Seite ${blick.x < 0 ? 'links' : 'rechts'} (${blick.x.toFixed(2)}), der Brunnen liegt ${f.x < 0 ? 'links' : 'rechts'}`);
    // die Kameras am offenen Fenster haben ihn im Bild (Blickrichtung höchstens 10° neben seinem Kopf)
    const S = BTV.tvShots(f, sq.r, { seite }, { a: 'fenster', b: 'heran', c: 'schwenk', d: 'schwenk' });
    const P = BTV.tvShots(f, sq.r, { seite }, { a: 'profil', b: 'heran', c: 'schwenk', d: 'schwenk' });
    for (const [name, sh] of [['Fenster', S.fenster], ['Profil', P.profil]]) {
      for (const t of [sh.t[0], sh.t[1]]) {
        const ps = BTV.shotPose(sh, t);
        const a = angle(ps.pos, ps.look, kopf);
        ok(a < 10 && Math.sign(ps.pos[0]) === Math.sign(f.x), `${wo}: Kamera ${name} bei ${t} s schaut ${a.toFixed(0)}° an Mini Adams Kopf vorbei oder steht nicht vor dem offenen Fenster`);
      }
    }
    // nach der Folge (tvStop): Fenster zu, Megafon weg, er sitzt wieder gerade
    tesla.setWindow(0);
    for (let t = 3; t <= 4; t += 1 / 30) adam.animate(t, { megafon: 0, megaSeite: 1, look: 0 });
    ok(!winMesh() && !prop.visible && adam.body.rotation.z === 0 && adam.body.position.x === 0, `${wo}: Nach der Folge ist ein Fenster offen, das Megafon in der Hand oder Mini Adam lehnt noch`);
  }
  // Verdrahtung: tvBegin wählt die Seite mit dem Maßstab des Wagens, tvPlace gibt sie an Fenster und Figur, main.js an
  // beide Figuren
  const tvSrc = readFileSync(new URL('../src/scenes/tv.js', import.meta.url), 'utf8');
  const mainSrc = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  ok(/r\.seite = brunnenSeite\(r\.f\.x, m\.tesla\.root\.scale\.x\)/.test(tvSrc) && /seite: r\.seite/.test(tvSrc), 'scenes/tv.js: tvBegin wählt das Fenster nicht nach der Seite des Brunnens oder gibt sie den Kameras nicht');
  ok(/m\.tesla\.setWindow\(windowAt\(t\), r\.seite\)/.test(tvSrc) && /megaSeite: r\.seite/.test(tvSrc) && /look: tvLookAt\(t\) \* r\.seite/.test(tvSrc), 'scenes/tv.js: tvPlace öffnet nicht das Fenster auf der Seite des Brunnens oder dreht Kopf und Megafon nicht dorthin');
  ok(/a\.lookAt\(\[-fx, 0\.85, -r\.f\.z\]/.test(tvSrc) && /Math\.sign\(m\.tesla\.root\.scale\.x\)/.test(tvSrc), 'scenes/tv.js: Mini Adam schaut nicht im Rahmen seines (zurückgespiegelten) Wagens zum Brunnen');
  ok(/adamMegaSeite = a\.megaSeite/.test(mainSrc) && /megaSeite: adamMegaSeite/.test(mainSrc), 'main.js: Die Figuren bekommen die Seite des Megafons nicht');
}

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);

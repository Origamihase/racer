// Prüfstand Linksverkehr (Besitzer, 08.12.2026, Idee 9 aus dem Wissensarchiv): In GB, IE, MT und JP fährt der Verkehr
// links. Die Simulation rechnet dort eine seitenverkehrte Welt, gezeichnet wird gespiegelt (world/spiegel.js). Geprüft:
// die Länder der Abschnitte (gewechselt wird nur zwischen den beiden Terminals einer Überfahrt), die Kurven (die
// Simulation krümmt sich andersherum, die Straße im Navi bleibt die echte), Landschaft, Ufer und Brücken auf der
// richtigen Seite, das Tauschen der Seiten in Texten, Mini Adams erste Fahrt links und die Box des Bundesamts, und die
// Schrift auf den Fahrzeugen der Welt (Abschnitt 6, Audit 9, Befund RD4).
// node tools/linksverkehr-test.mjs
import { readFileSync } from 'node:fs';
import * as G from '../src/map/graph.js';
import * as shapes from '../src/map/shapes.js';
import { sectionWater } from '../src/map/crossings.js';
import { sectionShores } from '../src/map/riverside.js';
import { Trip, J } from '../src/game/trip.js';
import { Course, MapPlanner } from '../src/game/course.js';
import { secCountry, secLinks, seitenTausch, seiten, SPIEGEL, FEST, LINKS } from '../src/map/linksverkehr.js';
import { sectionCover } from '../src/world/xxl/landcover.js';
import { loadLandscape } from '../src/map/landscape.js';
import { DURCHSAGEN } from '../src/data.js';
import { LINKSFAHRT } from '../src/game/linksfahrt.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { FACTS } from '../src/game/parts/ereignisse.js';
import { installDom } from './lib/fakedom.mjs';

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
ok([...LINKS].sort().join() === 'GB,IE,JP,MT', 'Länder mit Linksverkehr: ' + [...LINKS].join());
for (const cc of ['GB', 'IE', 'MT', 'JP']) ok(G.nodes.some((n) => n.cc === cc), `kein Knoten in ${cc}`);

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
  ];
  for (const [a, b] of T) ok(seitenTausch(a) === b, `Seiten: „${a}“ → „${seitenTausch(a)}“`);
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
  ok(said.length === 0, 'Mini Adams erste Fahrt links kommt zweimal');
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

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);

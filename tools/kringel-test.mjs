// Prüfstand Kringel: Die Linie der Karte dreht keine Runde, wo die Straße der Welt keine dreht.
//   node tools/kringel-test.mjs
// Code-Audit 11, R84-A182 (1.1.2027): Auf der großen Karte fuhr die Linie an fast jedem zweiten Autobahnkreuz im Kreis. Am
// Kamener Kreuz zum Beispiel bog die Straße von der A2 nach rechts auf die A1, die Linie drehte dort eine Schleife von 281
// Grad nach links. Der kürzeste Bogen auf die neue Straße (navroute.js dubins) führte eben oft hintenherum. Seitdem gilt im
// Kreuz für beide dieselbe Regel (src/map/kreuzbogen.js): rechts ein Bogen, links die Schleife des Kleeblatts, fast
// geradeaus ein Schwung. Ebenso drehte sie aus vielen Orten hinaus auf der Landstraße eine ganze Runde oder eine kleine Acht
// (Buxtehude, Cochem) und an jedem Fährhafen anderthalb: Das Ziel des Bogens lag für seinen Wendekreis zu nah.
//  1. Jeder Wechsel von einer Autobahn auf eine andere Straße der Karte, auch die Kehre: Die Linie dreht so weit wie die
//     Regel, und die Kurve im Kreuz wird kein ganzer Kreis.
//  2. Echte Fahrten: Der Pfeil im Navi dreht an jedem Wechsel so weit wie die Straße, auf der der Wagen fährt (course.js).
//  3. Linksverkehr: Dort führt die Schleife linksherum, sonst überall rechtsherum.
//  4. Echte Fahrten durch viele Orte und über jede Überfahrt: Kein Stück der Linie dreht für sich einen ganzen Kreis.
import assert from 'node:assert/strict';
import * as G from '../src/map/graph.js';
import * as shapes from '../src/map/shapes.js';
import { sectionPieces, dePts } from '../src/map/navroute.js';
import { anteilNah, kreuzDrehung, kursNah, wrap } from '../src/map/kreuzbogen.js';
import { LINKS } from '../src/map/linksverkehr.js';
import { kmPerUnit } from '../src/map/mapview.js';
import { Course, MapPlanner } from '../src/game/course.js';
import { mulberry32 } from '../src/util.js';
import { MapDemo } from './mapdemo.mjs';

const { nodes, edges, places, deFrom, deTo, deKind, deRev, deLabel, edgeLen, straight } = G;
const GRAD = 180 / Math.PI;
const KURVE = 90; // Grad: so weit darf die Linie höchstens von der Regel abweichen (die letzten Meter am Knoten)
const KREIS = 330; // Grad: ab hier ist ein Stück ein ganzer Kreis (die weite Schleife hinein in einen Ort dreht bis zu 303)
const PFEIL = 120; // ebenso der Pfeil von der Straße (sie schlängelt sich vor und hinter dem Kreuz zusätzlich)

const fehler = [];
const ok = (gut, text) => {
  if (!gut) fehler.push(text);
};

/** Kurs (Norden 0, rechts positiv) und Länge je Stück der Linie P, dazu der Weg bis zu seinem Ende. */
function stuecke(P) {
  const out = [];
  let weg = 0;
  for (let i = 2; i < P.length; i += 2) {
    const [dx, dy] = [P[i] - P[i - 2], P[i + 1] - P[i - 1]];
    const d = Math.hypot(dx, dy);
    if (d > 1e-9) out.push({ kurs: Math.atan2(dx, -dy), ende: (weg += d) });
  }
  return out;
}
/** Wie weit dreht sich die Linie vom Stück a bis zum Stück b (Bogenmaß, rechts positiv)? */
const drehung = (S, a = 0, b = S.length - 1) => S.slice(a + 1, b + 1).reduce((w, x, i) => w + wrap(x.kurs - S[a + i].kurs), 0);

// --- 1. Alle Wechsel der Karte -------------------------------------------------------------------------------------------
{
  /** Ein Abschnitt wie aus trip.js (nur, was navroute.js davon liest). */
  const abschnitt = (kind, s0, len, mehr) => ({ id: `${kind}${s0}`, kind, place: -1, de: -1, s0, len, s1: s0 + len, ...mehr });
  let [wechsel, kehren, kreise] = [0, 0, 0];
  for (const n of nodes) {
    for (const her of n.edges) {
      const ein = deRev(her);
      if (deKind(ein) !== 'ab') continue;
      for (const aus of n.edges) {
        const art = deKind(aus);
        if (!['ab', 'land'].includes(art) || aus === straight(ein)) continue;
        if (aus === her && n.places.length) continue; // im Ort kehrt man über den Brunnen um
        wechsel++;
        if (aus === her) kehren++;
        const node = n.i;
        const weg = [abschnitt('ab', 0, edgeLen(edges[ein >> 1]), { de: ein, node }), abschnitt('ramp', 1e6, 250, { node }), abschnitt('conn', 1e6 + 250, 1650, { node, ein })];
        if (art === 'ab') weg.push(abschnitt('auf', 1e6 + 1900, 250, { de: aus, node }));
        weg.push(abschnitt(art, 1e6 + 2150, edgeLen(edges[aus >> 1]), { de: aus, node }));
        const P = [];
        let [stift, hin, kurve] = [null, null, 0];
        weg.forEach((sec, i) => {
          const Q = sectionPieces(sec, stift, weg[i + 1], -1, hin).flatMap((t, k) => (k ? t.pts.slice(2) : t.pts));
          if (sec.kind === 'conn') kurve = drehung(stuecke(Q));
          P.push(...(P.length ? Q.slice(2) : Q));
          const [x, y] = P.slice(-2);
          let j = P.length - 4;
          while (j > 0 && Math.hypot(x - P[j], y - P[j + 1]) < 1e-9) j -= 2;
          const l = Math.hypot(x - P[j], y - P[j + 1]);
          stift = { x, y, dx: (x - P[j]) / l, dy: (y - P[j + 1]) / l };
          hin ??= [stift.dx, stift.dy];
        });
        // von dort, wo der Kurs der alten Straße zählt, bis dort, wo der der neuen zählt
        const S = stuecke(P);
        const ganz = (de) => stuecke(dePts(de)).at(-1).ende;
        const a = S.findIndex((x) => x.ende >= ganz(ein) * (1 - anteilNah(G, ein)));
        let b = S.findIndex((x) => x.ende >= S.at(-1).ende - ganz(aus) * (1 - anteilNah(G, aus)));
        if (b < 0) b = S.length - 1;
        const linie = wrap(S[a].kurs - kursNah(G, ein, true)) + drehung(S, a, b) + wrap(kursNah(G, aus, false) - S[b].kurs);
        const K = kreuzDrehung(G, ein, aus, LINKS.has(n.cc));
        const regel = K.halb + K.rest + K.schleife;
        const wo = `${n.name}: ${deLabel(ein)} von ${nodes[deFrom(ein)].name} auf ${deLabel(aus)} nach ${nodes[deTo(aus)].name}`;
        ok(Math.abs(linie - regel) * GRAD <= KURVE, `${wo}: Linie ${(linie * GRAD).toFixed(0)} Grad, Straße ${(regel * GRAD).toFixed(0)}`);
        if (Math.abs(kurve) * GRAD > 300) kreise++;
      }
    }
  }
  assert(wechsel > 2000, `zu wenige Wechsel geprüft: ${wechsel}`);
  ok(kreise <= 2, `${kreise} Kurven über 300 Grad`); // (Lodz und das Kreuz Meckenheim: kurze Etappen mit Knick am Knoten)
  console.log(`1. Karte: ${wechsel} Wechsel, davon ${kehren} Kehren, ${kreise} Kurven über 300 Grad`);
}

// --- 2. und 3. Echte Fahrten ---------------------------------------------------------------------------------------------
{
  const course = new Course({ planner: new MapPlanner({ graph: G, shapes }) });
  const abstand = [];
  let [schleifen, links] = [0, 0];
  /** Eine Fahrt von Ziel zu Ziel: ab einem zufälligen Ort oder, mit weg = [Start, Ziel], auf dieser Strecke. */
  function fahrt(saat, weg = null) {
    const rng = mulberry32(saat);
    const ab = weg ? places.find((p) => p.name === weg[0]) : places[Math.floor(rng() * places.length)];
    const demo = new MapDemo({ start: ab.node, rng });
    const { trip, model } = demo;
    const ziel = () => {
      if (weg) return demo.target(weg[1]);
      const X = trip.distances();
      const nah = places.filter((p) => X.toPlace(p.i).km > 15 && X.toPlace(p.i).km < 250);
      if (nah.length) demo.target(nah[Math.floor(rng() * nah.length)].i);
    };
    const kurs = (sec, s) => course.at(sec, s, {}, trip.cur, trip).theta; // links positiv
    let [H, war, pfeil, kreuz] = [[], null, null, null];
    for (let i = 0; i < 9000; i++) {
      if (trip.target < 0) {
        if (weg && i) break; // angekommen
        ziel();
      }
      demo.move(trip.s + 15);
      model.update(1 / 30);
      const sec = trip.section;
      if (model.hop || sec.kind === 'term') {
        [H, war, pfeil, kreuz] = [[], null, null, null];
        continue;
      }
      const th = kurs(sec, trip.s - sec.s0);
      const strasse = !war ? 0 : war.sec === sec ? war.th - th : war.th - war.ende + kurs(sec, 0) - th;
      war = { sec, th, ende: kurs(sec, sec.len) };
      const h = Math.atan2(model.pose.dx, -model.pose.dy);
      H.push({ s: trip.s, strasse, navi: pfeil === null ? 0 : wrap(h - pfeil), de: sec.de });
      pfeil = h;
      if (H.length > 400) H.shift();
      if (sec.kind === 'conn') kreuz ??= sec;
      if (sec.kind === 'stadt') kreuz = null;
      if (!kreuz || !['ab', 'land'].includes(sec.kind) || trip.s - sec.s0 < 600) continue;
      // 600 m vor der Ausfahrt bis 600 m auf der neuen Straße
      const T = H.filter((x) => x.s > kreuz.s0 - 850);
      const [w, n] = ['strasse', 'navi'].map((k) => T.reduce((sum, x) => sum + x[k], 0) * GRAD);
      const ort = nodes[kreuz.node];
      const wo = `${ort.name} (Fahrt ${saat}) auf ${deLabel(sec.de)} nach ${nodes[deTo(sec.de)].name}`;
      ok(Math.abs(w - n) <= PFEIL, `${wo}: Straße ${w.toFixed(0)} Grad, Pfeil ${n.toFixed(0)}`);
      abstand.push(Math.abs(w - n));
      if (Math.abs(w) > 200) {
        schleifen++;
        if (w < 0) links++;
        ok(w < 0 === LINKS.has(ort.cc), `${wo}: Schleife ${w < 0 ? 'links' : 'rechts'}herum`);
      }
      kreuz = null;
    }
  }
  for (let k = 0; k < 14; k++) fahrt(100 + k);
  // im Linksverkehr führt nur ein Weg zu einem Ort durch eine Schleife: am Kreuz Warrington von der M6 auf die M62
  fahrt(1, ['Perth (Schottland)', 'Liverpool']);
  assert(abstand.length > 100 && schleifen > 20, `zu wenig gefahren: ${abstand.length} Wechsel, ${schleifen} Schleifen`);
  ok(links > 0, 'Kreuz Warrington: von der M6 auf die M62 führt keine Schleife linksherum');
  console.log(`2. Fahrten: ${abstand.length} Wechsel, Pfeil und Straße im Median ${abstand.sort((a, b) => a - b)[abstand.length >> 1].toFixed(0)} Grad auseinander`);
  console.log(`3. Schleifen: ${schleifen}, davon ${links} im Linksverkehr`);
}

// --- 4. Jedes Stück für sich ---------------------------------------------------------------------------------------------
{
  const gesehen = new Set();
  const orte = new Set();
  let stueckzahl = 0;
  /** Fährt von Ziel zu Ziel (naechstes() setzt es, false: Schluss) und prüft jedes Stück der Linie, auf dem der Wagen war. */
  function pruefe(demo, naechstes) {
    const { trip, model } = demo;
    for (let i = 0; i < 3000; i++) {
      if (trip.target < 0) {
        orte.add(trip.section.place);
        if (!naechstes()) return;
      }
      demo.move(trip.s + 40);
      model.update(1 / 30);
      if (trip.target < 0) continue; // am Brunnen: Das Stück dahinter fährt er erst mit dem nächsten Ziel
      const sec = trip.section;
      for (const t of model.cache.get(sec.id)?.pieces ?? []) {
        const key = [sec.kind, t.kind, sec.de, sec.node, sec.place, t.pts.slice(0, 4), t.pts.slice(-2)].join();
        if (t.s0 > trip.s - 1 || gesehen.has(key)) continue;
        gesehen.add(key);
        stueckzahl++;
        const S = stuecke(t.pts);
        if (S.length < 2) continue;
        const grad = drehung(S) * GRAD;
        const wo = `${sec.place >= 0 ? places[sec.place].name : sec.node >= 0 ? nodes[sec.node].name : ''} ${sec.de >= 0 ? deLabel(sec.de) : ''} (${sec.kind})`;
        ok(Math.abs(grad) < KREIS, `${wo}: ein Kreis von ${grad.toFixed(0)} Grad auf ${(S.at(-1).ende * kmPerUnit(t.pts[1])).toFixed(1)} km`);
      }
    }
  }
  for (let k = 0; k < 60; k++) {
    const rng = mulberry32(1000 + k);
    const demo = new MapDemo({ start: places[Math.floor(rng() * places.length)].node, rng });
    pruefe(demo, () => {
      const X = demo.trip.distances();
      const nah = places.filter((p) => X.toPlace(p.i).km > 5 && X.toPlace(p.i).km < 90);
      return nah.length > 0 && demo.target(nah[Math.floor(rng() * nah.length)].i) >= 0;
    });
  }
  let ueberfahrten = 0;
  for (let de = 0; de < edges.length * 2; de++) {
    const ziel = nodes[deTo(de)].places[0];
    if (['ab', 'land'].includes(deKind(de)) || !ziel) continue;
    ueberfahrten++;
    const demo = new MapDemo({ start: deFrom(de) });
    let los = false;
    pruefe(demo, () => !los && (los = true) && demo.target(ziel.place) >= 0);
  }
  assert(orte.size > 200 && ueberfahrten > 30 && stueckzahl > 3000, `zu wenig gesehen: ${orte.size} Orte, ${ueberfahrten} Überfahrten, ${stueckzahl} Stücke`);
  console.log(`4. Stücke: ${stueckzahl} auf Fahrten durch ${orte.size} Orte und über ${ueberfahrten} Überfahrten`);
}

if (fehler.length) {
  console.error(`✗ ${fehler.length} Fehler:\n  ${fehler.slice(0, 40).join('\n  ')}`);
  process.exit(1);
}
console.log('OK');

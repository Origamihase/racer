// Straßennummern auf Schildern, Navi und Karte (tools/map/nummern.mjs, src/map/graph.js deLabel), ohne Grafik:
// node tools/nummern-test.mjs
//   1. Land: An jedem Knoten der Karte steht eine Nummer, die es in seinem Land gibt (bis zum Code-Audit 11, R84-A174,
//      1.1.2027, hieß die Autobahn bis Prag „A6“, bis Lüttich „A2“ und hinter Kufstein „A93“).
//   2. Grenze: Jede Etappe über eine Grenze wechselt ihre Nummer oder steht mit Grund in GLEICH.
//   3. Tafel: Kein Eintrag wiederholt nur den Namen seiner Straße.
//   4. Fahrten: Über jede Etappe mit Wechsel, in beide Richtungen: Das Navi zeigt vor der Mitte die alte und danach die
//      neue Nummer, und die Tafeln am Weg tragen die Nummern aus dem Land, in dem ihre Straßen beginnen.
//   5. Karte: Wo die Nummer wechselt, tragen beide Hälften ihr eigenes Schild, sonst steht eines in der Mitte.
//   6. Beispiele: bekannte Strecken, ausgeschrieben.
import { MapDemo } from './mapdemo.mjs';
import { places, nodes, edges, roads, deFrom, deTo, deRev, deKind, deLabel, deTowards } from '../src/map/graph.js';
import { netData } from '../src/map/mapview.js';
import { signsAlong } from '../src/world/xxl/signplan.js';

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const kurz = (L, n = 8) => (L.length > n ? `${L.slice(0, n).join('; ')} … (${L.length})` : L.join('; ')) || 'keine';
const strasse = (k) => k === 'ab' || k === 'land';
const weg = (de) => `${nodes[deFrom(de)].id} – ${nodes[deTo(de)].id}`;
const wechselnde = edges.filter((e) => e.nummern);

// --- 1. Land -----------------------------------------------------------------------------------------------------------
// Was in jedem Land auf blauen (ab) und gelben (land) Nummernschildern steht. Wer eine Straße ergänzt, trägt ihre Nummer
// hier ein, wenn es sie in diesem Land gibt; heißt sie dort anders, gehört sie in tools/map/nummern.mjs.
const NUMMERN = {
  DE: {
    ab: 'A1 A2 A3 A4 A5 A6 A7 A8 A9 A10 A11 A12 A13 A14 A17 A19 A20 A21 A23 A24 A27 A28 A29 A30 A31 A33 A36 A38 A39 A40 A43 A44 A45 A46 A48 A49 A52 A57 A59 A60 A61 A62 A63 A64 A65 A66 A67 A70 A71 A72 A73 A81 A92 A93 A95 A96 A99 A111 A113 A115 A215 A391 A445 A480 A562 A565 A656 A661',
    land: 'B1 B2 B3 B4 B5 B7 B8 B9 B10 B17 B20 B27 B28 B30 B31 B33 B34 B37 B42 B47 B49 B50 B53 B54 B55 B73 B76 B80 B83 B92 B96 B105 B170 B191 B194 B196 B199 B202 B203 B217 B220 B241 B242 B244 B252 B254 B256 B259 B279 B308 B310 B317 B318 B470 B480 L224',
  },
  AT: { ab: 'A1 A2 A5 A8 A9 A10 A11 A12 A13 A14 S16', land: 'B171 B177 B179 B180 B189' },
  CH: { ab: 'A1 A2 A3 A4 A6 A7 A8 A13', land: 'A28 H1 H13 H27 H28 Berninapass' },
  LI: { ab: 'A13' }, // die Anschlussstelle Vaduz liegt an der A13 auf dem Schweizer Ufer des Rheins
  IT: { ab: 'A1 A2 A3 A4 A6 A7 A9 A10 A11 A12 A18 A19 A20 A21 A22 A29', land: 'SS13 SS36 SS38 SS49 SS51 Berninapass' },
  FR: { ab: 'A1 A4 A6 A7 A8 A9 A10 A16 A22 A26 A31 A35 A36 A40 A42 A54 A61 A62 A63 A320', land: 'M352' },
  MC: { ab: 'A8' }, // Monaco hat keine eigenen Nummern, die Schilder dort zeigen zur französischen A8
  ES: { ab: 'A-1 A-2 A-3 A-5 A-7 AP-1 AP-2 AP-7 AP-8 AP-68 TF-1' },
  PT: { ab: 'A2 A6' },
  LU: { ab: 'A1 A3 A6' },
  BE: { ab: 'E17 E19 E25 E34 E40 E411' }, // Belgien schildert seine Autobahnen mit den Nummern der Europastraßen aus
  NL: { ab: 'A1 A2 A12 A16 A20 A35 A50 A67 A73 A74 A77', land: 'N35 N325' },
  GB: { ab: 'A9 M1 M6 M20 M62 M74' },
  DK: { ab: 'E20 E39 E45 E47' },
  SE: { ab: 'E4 E6 E20 E22 Rv40' },
  NO: { ab: 'E6 E18', land: 'E6 E16 E39 E136 Rv3' },
  FI: { ab: 'E8 E18 E75', land: 'Kt72 Vt5 Vt9 Vt22' },
  PL: { ab: 'A1 A2 A4 A6 S6 S7', land: 'E67' },
  CZ: { ab: 'D1 D5 D8 D52', land: 'I/8' },
  LT: { land: 'A4 E67' },
  HR: { ab: 'A1 A2 A3 A4 A5' },
  MT: { land: 'Route_1' },
  JO: { land: 'Route_35' },
  JP: { ab: 'Meishin Tōmei' },
  CA: { ab: 'BC-99' },
  US: { ab: "Florida's_Turnpike I-4 I-5 I-10 I-35 I-35W I-44 I-55 I-75 I-80 I-90 I-94 I-95", land: 'US-1 US-290 MEX_85' }, // in Laredo zeigt das Schild zur Brücke, dahinter beginnt die MEX 85
  MX: { land: 'MEX_85' },
};
const gibtEs = {};
for (const [cc, art] of Object.entries(NUMMERN)) for (const k of ['ab', 'land']) gibtEs[cc + ' ' + k] = new Set((art[k] || '').split(' ').filter(Boolean).map((n) => n.replace('_', ' ')));
console.log(`1. Jede Nummer gibt es in ihrem Land`);
{
  const falsch = new Set();
  const gesehen = {};
  for (let de = 0; de < edges.length * 2; de++) {
    const k = deKind(de);
    if (!strasse(k)) continue;
    const cc = nodes[deFrom(de)].cc;
    const n = deLabel(de);
    (gesehen[cc + ' ' + k] ||= new Set()).add(n);
    if (!gibtEs[cc + ' ' + k]?.has(n)) falsch.add(`${n} in ${cc}: ${weg(de)}`);
  }
  ok(!falsch.size, `an beiden Enden jeder Etappe (falsch: ${kurz([...falsch])})`);
  const alt = Object.entries(gibtEs).flatMap(([k, s]) => [...s].filter((n) => !gesehen[k]?.has(n)).map((n) => `${k} ${n}`));
  ok(!alt.length, `und jede Nummer der Liste kommt vor (übrig: ${kurz(alt)})`);
}

// --- 2. Grenze -----------------------------------------------------------------------------------------------------------
// Etappen über eine Grenze, auf denen die Straße ihre Nummer behält
const GLEICH = {
  'Görlitz – Zgorzelec': 'A4 auf beiden Seiten',
  'Kopenhagen – Malmö': 'E20 über den Öresund',
  'Rasthof Munkedal – Rasthof Sarpsborg': 'E6 auf beiden Seiten',
  'Rasthof Zambrów – Rasthof Druskininkai': 'E67, die Via Baltica',
  'AS Vaduz – Sargans': 'A13, Vaduz liegt jenseits des Rheins',
  'Èze – Monaco': 'A8, Monaco hat keine eigene Nummer',
  'Zernez – Tirano': 'der Berninapass heißt auf beiden Seiten so',
  'Laredo – Rasthof Vallecillo': 'MEX 85, sie beginnt an der Brücke',
  'Rasthof Kranj – Rasthof Trebnje': 'A2, beide Orte liegen in Slowenien (rasthoefe.mjs)',
};
console.log('2. An jeder Landesgrenze ist die Nummer entschieden');
{
  const grenzen = edges.filter((e) => strasse(e.kind) && nodes[e.a].cc !== nodes[e.b].cc);
  const offen = grenzen.filter((e) => !e.nummern && !GLEICH[weg(e.i * 2)]).map((e) => `${deLabel(e.i * 2)} ${weg(e.i * 2)}`);
  ok(grenzen.length > 50 && !offen.length, `${grenzen.length} Etappen über eine Grenze (offen: ${kurz(offen)})`);
  const alt = Object.keys(GLEICH).filter((k) => !grenzen.some((e) => !e.nummern && weg(e.i * 2) === k));
  ok(!alt.length, `jede Ausnahme gibt es noch (übrig: ${kurz(alt)})`);
}

// --- 3. Tafel ------------------------------------------------------------------------------------------------------------
console.log(`3. ${wechselnde.length} Etappen heißen anders als ihre Straße`);
{
  const leer = wechselnde.filter((e) => e.nummern.every((n) => n === roads[e.road].label)).map((e) => weg(e.i * 2));
  ok(wechselnde.length > 100 && !leer.length, `kein Eintrag wiederholt nur den Namen (überflüssig: ${kurz(leer)})`);
  const fremd = wechselnde.filter((e) => !strasse(e.kind)).map((e) => weg(e.i * 2));
  ok(!fremd.length, `nur Autobahnen und Landstraßen (sonst: ${kurz(fremd)})`);
}

// --- 4. Fahrten ------------------------------------------------------------------------------------------------------------
console.log('4. Gefahren: Navi und Schilder über jede Etappe mit Wechsel, hin und zurück');
/** Eine Fahrt, auf deren Weg die gerichtete Kante de schon liegt (demo.etappe: ihr Abschnitt), oder null. */
function auf(de) {
  const a = deFrom(de);
  const D = new MapDemo({ start: a, rng: () => 0.5 }).trip.distances();
  const ziele = places.map((p) => [D.toPlace(p.i).km, p.i]).filter((z) => Number.isFinite(z[0])).sort((x, y) => x[0] - y[0]);
  for (const [, z] of ziele.slice(0, 40)) {
    const demo = new MapDemo({ start: a, rng: () => 0.5 });
    demo.target(z);
    for (let k = 0; k < 700 && !demo.visits.includes(z); k++) {
      demo.move(demo.trip.s + 60);
      demo.etappe = demo.trip.cur.sections.find((c) => c.de === de && strasse(c.kind));
      if (demo.etappe) return demo;
    }
  }
  return null;
}
{
  let gefahren = 0;
  let schilder = 0;
  const halb = new Set();
  const naviFalsch = new Set();
  const schildFalsch = new Set();
  for (const e of wechselnde) {
    for (const de of [e.i * 2, e.i * 2 + 1]) {
      const demo = auf(de);
      if (!demo) continue;
      gefahren++;
      const trip = demo.trip;
      const gelesen = new Set();
      const richtung = ' Richtung ' + deTowards(de).name;
      for (let k = 0; k < 1500 && !(trip.section.s0 > demo.etappe.s1); k++) {
        demo.move(trip.s + 60);
        demo.model.update(0.1);
        const sec = trip.section;
        if (sec.de === de && strasse(sec.kind)) {
          const hinten = trip.s >= sec.s0 + Math.round(sec.len / 2);
          const soll = deLabel(hinten ? deRev(de) : de);
          const ins = demo.model.instruction();
          halb.add(de + (hinten ? ' hinten' : ' vorn'));
          const navi = demo.model.roadName(sec);
          if (navi !== soll + richtung) naviFalsch.add(`„${navi}“ statt „${soll + richtung}“`);
          if (ins.turn === 'straight' && ins.head !== soll + ' folgen') naviFalsch.add(`„${ins.head}“ statt „${soll} folgen“`);
        }
        for (const s of signsAlong(trip, trip.cur, trip.s, trip.s + 400)) {
          const zeilen = s.kind === 'vorweg' ? s.board.rows : s.kind === 'auffahrt' ? [{ road: s.road, kind: 'ab' }] : [];
          if (!zeilen.length || gelesen.has(s.kind + Math.round(s.s))) continue;
          gelesen.add(s.kind + Math.round(s.s));
          const cc = nodes[s.node].cc;
          for (const z of zeilen) {
            if (!z.road || !strasse(z.kind)) continue;
            schilder++;
            if (!gibtEs[cc + ' ' + z.kind]?.has(z.road)) schildFalsch.add(`${z.road} in ${cc}: ${s.title || s.towards}, ${weg(de)}`);
          }
        }
      }
    }
  }
  const nie = wechselnde.filter((e) => ![0, 1].some((d) => halb.has(e.i * 2 + d + ' vorn') && halb.has(e.i * 2 + d + ' hinten'))).map((e) => weg(e.i * 2));
  ok(gefahren > wechselnde.length * 1.8 && nie.length <= 3, `${gefahren} Fahrten, ${halb.size} halbe Etappen befahren (keine ganz: ${kurz(nie)})`);
  ok(!naviFalsch.size, `das Navi wechselt in der Mitte der Etappe (falsch: ${kurz([...naviFalsch])})`);
  ok(schilder > 400 && !schildFalsch.size, `${schilder} Nummern auf Tafeln gibt es in dem Land, in dem ihre Straße beginnt (falsch: ${kurz([...schildFalsch])})`);
}

// --- 5. Karte -------------------------------------------------------------------------------------------------------------
console.log('5. Die Karte zeigt beide Nummern');
{
  const { marks } = netData();
  const je = new Map();
  for (const m of marks) if (strasse(m.kind)) je.set(m.edge, [...(je.get(m.edge) || []), m]);
  const falsch = [];
  for (const e of edges) {
    if (!strasse(e.kind)) continue;
    const [a, b] = [deLabel(e.i * 2), deLabel(e.i * 2 + 1)];
    const soll = a === b ? a : `${a} ${b}`;
    const da = (je.get(e.i) || []).map((m) => m.text).join(' ');
    if (da !== soll) falsch.push(`${weg(e.i * 2)}: „${da}“ statt „${soll}“`);
  }
  ok(!falsch.length, `jede Etappe trägt ihre Nummer, mit Wechsel zwei (falsch: ${kurz(falsch)})`);
  const schluessel = marks.map((m) => m.key);
  ok(new Set(schluessel).size === schluessel.length, `jedes Schild hat seinen eigenen Platz im Navi (${schluessel.length})`);
}

// --- 6. Beispiele ----------------------------------------------------------------------------------------------------------
console.log('6. Bekannte Strecken');
{
  const folge = (road, a, b) => {
    const r = roads.find((q) => q.id === road);
    const i = r.nodes.findIndex((n) => nodes[n].id === a);
    const j = r.nodes.findIndex((n) => nodes[n].id === b);
    const out = [];
    for (let k = i; k < j; k++) {
      const e = edges.find((q) => q.road === r.i && ((q.a === r.nodes[k] && q.b === r.nodes[k + 1]) || (q.b === r.nodes[k] && q.a === r.nodes[k + 1])));
      const de = e.a === r.nodes[k] ? e.i * 2 : e.i * 2 + 1;
      for (const n of [deLabel(de), deLabel(deRev(de))]) if (out.at(-1) !== n) out.push(n);
    }
    return out.join(' ');
  };
  for (const [road, a, b, soll] of [
    ['A6', 'Altdorf bei Nürnberg', 'Prag', 'A6 D5'],
    ['D8', 'Dreieck Dresden-West', 'Prag', 'A17 D8'],
    ['B53', 'Koblenz', 'Trier', 'B49 B53'],
    ['A30', 'Hengelo', 'Kreuz Schüttorf', 'A1 A30'],
    ['A22', 'Innsbruck', 'Brixen', 'A13 A22'],
    ['B179', 'Füssen', 'Imst', 'B17 B179 B189'],
    ['M1', 'London', 'Perth (Schottland)', 'M1 M6 M74 A9'],
    ['B33', 'Singen (Hohentwiel)', 'Kreuzlingen', 'B33 H1'],
  ]) {
    const ist = folge(road, a, b);
    ok(ist === soll, `${a} – ${b}: ${ist}${ist === soll ? '' : ` statt ${soll}`}`);
  }
}

if (fails) {
  console.log(`\n${fails} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log('\nAlle Prüfungen bestanden');

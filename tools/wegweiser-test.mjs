// Fernziele auf den blauen Schildern und im Navi (tools/map/fernziele.mjs, src/map/graph.js deTowards), ohne Grafik:
// node tools/wegweiser-test.mjs
//   1. Stadt: Jede Etappe nennt einen Ort, nie ein Kreuz, einen Rasthof oder eine Anschlussstelle (bis zum Code-Audit 11,
//      R84-A177, 1.1.2027, stand auf 159 von 1.782 Etappen der Autobahn „Dreieck Werder“ oder „Hannover-Herrenhausen“).
//      Und nie den Ort, aus dem man gerade kommt (R84-A181: hinter Dresden auf der A17 weiter „Dresden“).
//   2. Voraus: Solange dasselbe Ziel auf den Schildern steht, kommt man ihm näher, und keines liegt schon im Rücken.
//   3. Großstädte am Ring: Hängt eine Stadt an einer Anschlussstelle ihres Autobahnrings (tools/map/quelle/ringe.py), ist
//      sie trotzdem Fernziel (Hamburg, Köln, Frankfurt … kamen seit dem 26.11.2026 auf keinem Schild mehr vor).
//   4. Entfernungstafel: Sie nennt das Fernziel, wenn es geradeaus an dieser Autobahn liegt.
//   5. Fahrten: Tafel an der Auffahrt, Wegweiser und Navi nennen dasselbe Ziel.
//   6. Beispiele: bekannte Autobahnen von Anfang bis Ende, wie auf den echten Schildern.
//   7. Ausfahrten der Großstädte heißen wie in Wirklichkeit (bis R84-A179 „Chemnitz-Nord“ und „Osnabrück-Schinkel“).
import { MapDemo } from './mapdemo.mjs';
import { places, nodes, edges, roads, deFrom, deTo, deKind, deLabel, deTowards, distKm } from '../src/map/graph.js';
import { Trip } from '../src/game/trip.js';
import { placesAhead, signsAlong, tableAt, tableS } from '../src/world/xxl/signplan.js';

let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const kurz = (L, n = 8) => (L.length > n ? `${L.slice(0, n).join('; ')} … (${L.length})` : L.join('; ')) || 'keine';
const weg = (de) => `${deLabel(de)} ${nodes[deFrom(de)].name} → ${nodes[deTo(de)].name}`;
const namen = new Set(places.map((p) => p.name));
// Hier endet eine Bundesstraße an einer Ausfahrt, die wie ihre Stadt heißt, und die Stadt steht so auf den echten Wegweisern
// (OpenStreetMap, tools/map/quelle/fernziele.py): B55, B50 und L224, B259, B220, B256
const STADT_DER_AUSFAHRT = new Set(['Olpe', 'Rheinböllen', 'Ulmen', 'Emmerich', 'Plaidt']);

/** Alle Etappen einer Straße in Fahrtrichtung (gerichtete Kanten); hin: wie in ROADS. */
function kette(r, hin = true) {
  const ns = hin ? r.nodes : [...r.nodes].reverse();
  return ns.slice(1).map((b, k) => {
    const a = ns[k];
    const e = edges.find((q) => q.road === r.i && ((q.a === a && q.b === b) || (q.a === b && q.b === a)));
    return e.i * 2 + (e.a === a ? 0 : 1);
  });
}
const straßen = roads.filter((r) => r.kind === 'ab' || r.kind === 'land');
const alle = straßen.flatMap((r) => [kette(r), kette(r, false)]);

// --- 1. Stadt ------------------------------------------------------------------------------------------------------------
console.log('1. Jedes Fernziel ist ein Ort');
{
  const falsch = new Set();
  const zurueck = new Set();
  let etappen = 0;
  for (const de of alle.flat()) {
    const t = deTowards(de);
    const von = nodes[deFrom(de)];
    etappen++;
    // (auf dem Zubringer zur Autobahn heißt die Ausfahrt noch wie der Ort voraus: „Neuwied“ an der A3)
    if ((von.name === t.name && von !== t && von.kind !== 'as') || von.places.some((p) => places[p.place].name === t.name)) zurueck.add(`${weg(de)}: ${t.name}`);
    // (die Anschlussstelle „Darmstadt“ heißt wie ihre Stadt)
    if (!namen.has(t.name) && t.kind !== 'ort' && t.kind !== 'via' && !STADT_DER_AUSFAHRT.has(t.name)) falsch.add(`${weg(de)}: ${t.name}`);
  }
  ok(etappen > 2000 && !falsch.size, `auf ${etappen} Etappen (falsch: ${kurz([...falsch])})`);
  ok(!zurueck.size, `keines nennt den Ort, aus dem man kommt (sonst: ${kurz([...zurueck])})`);
}

// --- 2. Voraus -----------------------------------------------------------------------------------------------------------
console.log('2. Jedes Fernziel liegt voraus');
{
  const km = (n, t) => distKm(nodes[n].lat, nodes[n].lon, t.lat, t.lon);
  const weiter = [];
  const ruecken = [];
  let laeufe = 0;
  for (const des of alle) {
    for (let i = 0; i < des.length; ) {
      const t = deTowards(des[i]);
      let j = i;
      while (j + 1 < des.length && deTowards(des[j + 1]) === t) j++;
      const [a, b] = [deFrom(des[i]), deTo(des[j])];
      laeufe++;
      if (km(b, t) >= km(a, t)) weiter.push(`${weg(des[i])} … ${nodes[b].name}: ${t.name} erst ${km(a, t).toFixed(0)}, dann ${km(b, t).toFixed(0)} km`);
      // Wer schon am Ziel ist, fährt nicht wieder davon weg
      for (const de of des.slice(i, j + 1)) if (km(deFrom(de), t) < 12 && km(deTo(de), t) > km(deFrom(de), t) + 3) ruecken.push(`${weg(de)}: ${t.name}`);
      i = j + 1;
    }
  }
  ok(laeufe > 600 && !weiter.length, `auf ${laeufe} Strecken mit demselben Ziel kommt man ihm näher (sonst: ${kurz(weiter)})`);
  ok(!ruecken.length, `keines liegt im Rücken (sonst: ${kurz(ruecken)})`);
}

// --- 3. Großstädte am Ring -----------------------------------------------------------------------------------------------
console.log('3. Großstädte ohne eigenen Knoten sind Fernziel');
{
  // Bochum liegt an der A40 zwischen Essen und Dortmund, die dort auf den Schildern stehen; die Modellstadt gibt es nur im Spiel
  const NIE = new Set(['Bochum', 'SkylineTV-LIVE-Stadt']);
  const knoten = new Set(nodes.map((n) => n.name));
  const ring = places.filter((p) => p.cc === 'DE' && p.pop >= 100000 && !knoten.has(p.name) && !NIE.has(p.name));
  const wie = new Map();
  for (const de of alle.flat()) if (deKind(de) === 'ab') wie.set(deTowards(de).name, (wie.get(deTowards(de).name) ?? 0) + 1);
  const fehlt = ring.filter((p) => !wie.has(p.name)).map((p) => p.name);
  ok(ring.length >= 20 && !fehlt.length, `alle ${ring.length}, von ${ring[0]?.name} bis ${ring.at(-1)?.name} (nie: ${kurz(fehlt, 30)})`);
}

// --- 4. Entfernungstafel ------------------------------------------------------------------------------------------------
console.log('4. Entfernungstafeln');
{
  let geradeaus = 0;
  const fehlt = [];
  for (const de of alle.flat()) {
    if (deKind(de) !== 'ab') continue;
    const trip = new Trip({ rng: () => 0.5 });
    const sec = trip.addAb(trip.cur, de);
    const s = tableS(sec);
    const zeilen = tableAt([sec], s);
    const t = deTowards(de);
    const da = placesAhead([sec], s).find((p) => p.name === t.name);
    if (!da) continue;
    geradeaus++;
    // zwei Zeilen liegen mindestens 15 km auseinander (Görlitz und Zgorzelec)
    if (!zeilen.some((z) => z.name === t.name || Math.abs(z.km - da.km) < 16)) fehlt.push(`${weg(de)}: ${t.name} ${Math.round(da.km)} km`);
  }
  ok(geradeaus > 600 && !fehlt.length, `${geradeaus} Tafeln nennen ihr Fernziel (ohne: ${kurz(fehlt)})`);
}

// --- 5. Fahrten -----------------------------------------------------------------------------------------------------------
console.log('5. Gefahren: Auffahrt, Wegweiser und Navi');
{
  const falsch = new Set();
  let tafeln = 0;
  let wegweiser = 0;
  let abschnitte = 0;
  for (const [start, ziel] of [
    ['Flensburg', 'Kassel'], ['Lübeck', 'Köln'], ['AS Bielefeld-Zentrum', 'Berlin'], ['AS Hannover-Herrenhausen', 'Dortmund'], ['AS Köln-Mülheim', 'Würzburg'],
    ['Karlsruhe', 'München'], ['München', 'Leipzig'], ['AS Dresden-Südvorstadt', 'Erfurt'], ['Saarbrücken', 'Nürnberg'],
  ]) {
    const demo = new MapDemo({ start, rng: () => 0.5 });
    // (Codex, 1.1.2027: Vier der neun Fahrten begannen unbemerkt in Erlensee, weil es den Startknoten nicht gab)
    ok(nodes[demo.trip.section.node]?.id === start, `${start} → ${ziel}, beginnt am genannten Ort (${nodes[demo.trip.section.node]?.id})`);
    const ort = demo.target(ziel);
    ok(ort >= 0, `${start} → ${ziel}, das Ziel steht auf der Karte`);
    const trip = demo.trip;
    const gelesen = new Set();
    for (let k = 0; k < 9000 && !demo.visits.includes(ort); k++) {
      demo.move(trip.s + 60);
      const sec = trip.section;
      if (sec.kind === 'ab') {
        const soll = ' Richtung ' + deTowards(sec.de).name;
        if (!gelesen.has(sec.de)) abschnitte++;
        gelesen.add(sec.de);
        if (!demo.model.roadName(sec).endsWith(soll)) falsch.add(`Navi „${demo.model.roadName(sec)}“ statt „${soll}“`);
      }
      for (const s of signsAlong(trip, trip.cur, trip.s, trip.s + 400)) {
        const key = s.kind + Math.round(s.s);
        if (gelesen.has(key)) continue;
        gelesen.add(key);
        if (s.kind === 'auffahrt') {
          tafeln++;
          if (!nodes[s.node].edges.some((de) => deLabel(de) === s.road && deTowards(de).name === s.towards)) falsch.add(`Auffahrt ${nodes[s.node].name}: ${s.road} ${s.towards}`);
        }
        if (s.kind !== 'vorweg') continue;
        for (const z of s.board.rows) {
          if (z.kind !== 'ab') continue;
          wegweiser++;
          if (!nodes[s.node].edges.some((de) => deLabel(de) === z.road && deTowards(de).name === z.text)) falsch.add(`Wegweiser ${nodes[s.node].name}: ${z.road} ${z.text}`);
        }
      }
    }
    ok(demo.visits.includes(ort), `${start} → ${ziel}, angekommen`);
  }
  ok(abschnitte > 80 && tafeln >= 9 && wegweiser > 80 && !falsch.size, `${abschnitte} Abschnitte im Navi, ${tafeln} Auffahrten und ${wegweiser} Zeilen auf Wegweisern stimmen überein (falsch: ${kurz([...falsch])})`);
}

// --- 6. Beispiele ---------------------------------------------------------------------------------------------------------
console.log('6. Bekannte Autobahnen');
for (const [id, hin, soll] of [
  ['A1', true, 'Lübeck, Hamburg, Bremen, Osnabrück, Dortmund, Köln, Koblenz, Trier, Saarbrücken'],
  ['A2', true, 'Hannover, Berlin'],
  ['A2', false, 'Hannover, Dortmund, Oberhausen'],
  ['A3', true, 'Oberhausen, Köln, Frankfurt am Main, Würzburg, Nürnberg, Regensburg, Passau'],
  ['A4', false, 'Katowice, Zgorzelec, Dresden, Chemnitz, Erfurt, Frankfurt am Main'],
  ['A7', true, 'Hamburg, Hannover, Kassel, Würzburg, Ulm, Füssen'],
  ['A8', false, 'Stuttgart, Karlsruhe'],
  ['A9', false, 'Nürnberg, Berlin'],
  ['A24', false, 'Hamburg'],
  ['E40', false, 'Gent, Brüssel, Lüttich, Aachen, Düsseldorf'],
  ['B217', false, 'Hannover'],
  ['D8', false, 'Dresden, Chemnitz'],
  ['B76', false, 'Kiel, Lübeck'],
  ['B256', false, 'Neuwied, Köln'],
  ['B470', true, 'Bad Windsheim, Neustadt an der Aisch'],
  ['B470', false, 'Bad Windsheim, Würzburg'],
  ['B480', false, 'Paderborn'],
]) {
  const ist = kette(roads.find((r) => r.id === id), hin).map((de) => deTowards(de).name).filter((n, k, L) => n !== L[k - 1]).join(', ');
  ok(ist === soll, `${id} ab ${nodes[roads.find((r) => r.id === id).nodes.at(hin ? 0 : -1)].name}: ${ist}${ist === soll ? '' : ` (soll: ${soll})`}`);
}

// --- 7. Ausfahrten --------------------------------------------------------------------------------------------------------
console.log('7. Ausfahrten der Großstädte');
{
  // verglichen mit den Schildern in OpenStreetMap (tools/map/quelle/fernziele.py), Köln-Mülheim, HH-Veddel und
  // Offenbach-Kaiserlei mit den Ausfahrtlisten. Wer eine Ausfahrt ergänzt, prüft ihren Namen und trägt ihn hier ein
  const ECHT = new Set(`Aachen-Brand Bielefeld-Ost Bielefeld-Zentrum Bochum-Zentrum Braunschweig-Nord Bremen-Arsten Bremen-Vahr Chemnitz-Glösa Dresden-Neustadt
    Dresden-Südvorstadt Düsseldorf-Bilk Erfurt-Bindersleben Erfurt-Ost Essen-Zentrum Frankfurt-Flughafen Frankfurt-Süd Hagen-Nord Hagen-Süd Hagen-West Hamburg-Heimfeld Hamburg-Veddel
    Hannover-Anderten Hannover-Herrenhausen Karlsruhe-Durlach Kassel-Nord Köln-Mülheim Magdeburg-Sudenburg Münster-Nord Nürnberg-Nord Offenbach-Kaiserlei
    Osnabrück-Fledder Stuttgart-Degerloch Ulm-West Wuppertal-Elberfeld Wuppertal-Ronsdorf`.split(/\s+/));
  const städte = [...new Set([...places, ...nodes].filter((p) => p.cc === 'DE' && p.pop >= 100000).map((p) => p.name.split(' ')[0]))];
  const da = nodes.filter((n) => n.kind === 'as' && n.cc === 'DE' && städte.some((s) => n.name.startsWith(s + '-'))).map((n) => n.name);
  const neu = da.filter((n) => !ECHT.has(n));
  ok(da.length >= 30 && !neu.length, `${da.length} Ausfahrten stehen so auf echten Schildern (ungeprüft: ${kurz(neu)})`);
  ok([...ECHT].every((n) => da.includes(n)), `jede davon gibt es noch (fehlt: ${kurz([...ECHT].filter((n) => !da.includes(n)))})`);
}

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung.');
process.exit(fails ? 1 : 0);

// Prüfstand Übergänge: Wo sich auf der Karte zwei Straßen treffen, kann man auch von der einen auf die andere.
//   node tools/uebergang-test.mjs
// Code-Audit 11, R84-A180 (1.1.2027): An acht Stellen kreuzten sich zwei Straßen ohne Knoten, in Ulm und Karlsruhe endete
// eine, obwohl die Autobahn an der Stadt vorbeiläuft, und durch Braunschweig und Hamburg führte seit den Autobahnringen
// keine mehr. Das Navi fuhr von Stuttgart nach Karlsruhe 242 statt 80 km, von Trier nach Hermeskeil 225 statt 38 und von
// New York nach Detroit über Chicago. Gefunden mit dem Vergleich aller Wege zwischen 324 Orten gegen das Straßennetz aus
// OpenStreetMap, gebaut in tools/map/quelle/uebergaenge.py. Geprüft wird ohne Grafik:
//  1. Jede Kreuzung zweier Straßen auf der Karte: Im Netz kommt man auf höchstens UMWEG km von der einen auf die andere. Was
//     bleibt, steht mit seinem Grund in OHNE, und dort steht nichts, was es nicht mehr gibt.
//  2. Keine Straße endet blind, während eine andere in der Nähe vorbeiläuft (BLIND mit Grund).
//  3. Strecken zwischen zwei Orten sind im Navi höchstens so viel länger als in Wirklichkeit, wie dahinter steht.
//  4. An den neuen Knoten gehen die Straßen in einem Winkel auseinander, sonst zeichnet das Navi die Verbindung als
//     Haarnadel (die Linien aus Natural Earth laufen vor manchem Kreuz kilometerweit aufeinander).
//  5. Das Wasser der Karte ist mit dem Netz abgeglichen: Ein neuer Lauf von tools/map/wasser-nachziehen.mjs legt keinen Fluss
//     mehr zur Seite. Sonst führte das Navi am Knoten über Wasser, über das in der Welt keine Brücke geht.
import assert from 'node:assert/strict';
const { nodes, edges, roads, places, distKm, stateOfNode, routeGoal, routeTo, nodeTitle, edgePts } = await import('../src/map/graph.js').then((G) => ({ ...G, edgePts: (e) => [[G.nodes[e.a].lat, G.nodes[e.a].lon], ...e.pts, [G.nodes[e.b].lat, G.nodes[e.b].lon]] }));
const { nachziehen } = await import('./map/wasser-nachziehen.mjs');

const UMWEG = 40; // km: so weit darf man höchstens fahren, um an einer Kreuzung auf die andere Straße zu kommen
const NAHE = 16; // km: so nah an einem blinden Ende zählt eine andere Straße …
const WEIT = 40; // … wenn der Weg im Netz so viele km länger ist als die Luftlinie (mit 30 % Zuschlag)

/** Kreuzungen ohne Übergang, die so bleiben: [Straße, Straße, Grund]. */
const OHNE = [
  ['I95', 'FLTP', 'Interstate 95 und Turnpike laufen in Florida hundert Kilometer nebeneinander; die vereinfachten Linien pendeln umeinander'],
  ['I94', 'I80E', 'der Zulauf beider Straßen nach Chicago liegt auf derselben Linie'],
  ['AP68', 'A1ES', 'Kreuz bei Miranda de Ebro: kein Ort des Spiels braucht es, und die Etappe nach San Sebastián wäre zu kurz für ihre sechs Brücken (bruecken-test)'],
  ['A63FR', 'A1ES', 'beide enden in San Sebastián; die Linien kreuzen sich kurz davor'],
  ['A1CH', 'A3CH', 'beide laufen vor Zürich auf einer gemeinsamen Autobahn'],
  ['A12', 'A1PL', 'Kreuz vor Lodz: beide treffen sich in der Stadt'],
];
/** Blinde Enden, die so bleiben: [Knoten, Grund]. */
const BLIND = [
  ['Villa San Giovanni', 'die Straße von Messina: Fähre'],
  ['Berchtesgaden', 'der Kehlstein und der Königssee: Über die Berge zur Tauernautobahn führt keine Straße der Karte'],
];
/** [von, nach, echte Strecke in km nach dem Straßennetz aus OpenStreetMap, höchstens so viel Mal so lang im Navi, auch auf
 *  der Schiene]. */
const STRECKEN = [
  // hier fehlte ein Übergang (dahinter, wie lang es vorher war)
  ['Stuttgart', 'Karlsruhe', 80, 1.25], // 242
  ['Rastatt', 'Karlsruhe', 27, 1.25], // 183
  ['Dettenheim', 'Karlsruhe', 20, 1.4], // 157
  ['Karlsruhe', 'Heidelberg', 55, 1.2], // 134
  ['Trier', 'Hermeskeil', 38, 1.2], // 225
  ['Trier', 'St. Wendel', 73, 1.25], // 246
  ['Luxemburg', 'Hermeskeil', 82, 1.2], // 181
  ['Saarbrücken', 'Straßburg', 117, 1.25], // 227
  ['Meschede', 'Werl', 48, 1.2], // 120
  ['Riedlingen', 'Jettingen-Scheppach', 101, 1.25], // 260
  ['Ravensburg', 'Stuttgart', 171, 1.2], // 251
  ['Jettingen-Scheppach', 'Weingarten', 122, 1.2], // 194
  ['Hamburg', 'Norderstedt', 23, 1.75], // 69
  ['Hamburg', 'Wacken', 75, 1.25], // 119
  ['Braunschweig', 'Torfhaus', 57, 1.5], // 97
  // hier fehlte die Straße selbst (R84-A181, dahinter die Straße und wie lang es vorher war)
  ['Rendsburg', 'Friedrichstadt', 45, 1.2], // B202: 206
  ['Rendsburg', 'Heide', 45, 1.2], // B203: 184
  ['Sylt', 'Flensburg', 80, 1.15, 'mit dem Autozug'], // B199: 351
  ['Kiel', 'Malente', 41, 1.25], // B76: 157
  ['Kiel', 'Scharbeutz', 61, 1.15], // B76: 127
  ['Siegen', 'Meschede', 78, 1.25], // B55: 156
  ['Friedrichshafen', 'Bad Hindelang', 90, 1.15], // B308: 187
  ['Bacharach', 'Traben-Trarbach', 64, 1.15], // L224 und B50: 129
  ['Cochem', 'Nürburg', 44, 1.25], // B259: 130
  ['Beverungen', 'Bad Arolsen', 48, 1.2], // B241: 119
  ['Meschede', 'Paderborn', 70, 1.15], // B480: 123
  ['Kleve', 'Dinxperlo', 40, 1.15], // B220: 103
  ['Mannheim', 'Heidelberg', 20, 1.25], // A656: 48
  ['Mannheim', 'Ludwigshafen', 3.8, 1.5], // B37: 48
  ['Bensheim', 'Worms', 21, 1.2], // B47: 95
  ['Leipzig', 'Markkleeberg', 8.2, 1.5], // B2: 49
  ['Gera', 'Netzschkau', 41, 1.2], // B92: 128
  ['Köln', 'Neuwied', 85, 1.2], // B256: 122
  ['Bad Windsheim', 'Nürnberg', 52, 1.3], // B470 und B8: 143
  // und hier war alles da
  ['Hannover', 'Berlin', 286, 1.15],
  ['Köln', 'Frankfurt am Main', 189, 1.15],
  ['München', 'Nürnberg', 169, 1.15],
  ['Hamburg', 'Bremen', 120, 1.15],
  ['Dresden', 'Leipzig', 114, 1.15],
  ['Kassel', 'Würzburg', 207, 1.15],
  ['Freiburg im Breisgau', 'Basel', 73, 1.15],
];
/** Die Knoten aus uebergaenge.py, an denen zwei Straßen zusammenkommen. */
const NEU = ['Freyming-Merlebach', 'Kreuz Werl', 'AS Schweich', 'AS Hamburg-Heimfeld', 'Rijkevoort', 'Køge', 'Tortona', 'Toledo (Ohio)', 'AS Ulm-West', 'Dreieck Braunschweig-Südwest',
  'AS Olpe', 'AS Rheinböllen', 'AS Ulmen', 'AS Emmerich', 'AS Lorsch', 'AS Neuwied (A3)', 'Neustadt an der Aisch'];

const fehler = [];
const ok = (gut, text) => gut || fehler.push(text);
const auf = (e) => e.kind === 'ab' || e.kind === 'land';
const netz = new Map();
/** Kilometer auf der Straße vom Knoten a zum Knoten b. */
const weg = (a, b) => {
  if (a === b) return 0;
  if (!netz.has(b)) netz.set(b, routeGoal(stateOfNode(b), { cost: 0, km: 0, secs: 0 }, true).km);
  return netz.get(b)[stateOfNode(a)];
};
const linien = edges.filter(auf).map((e) => {
  const P = edgePts(e);
  const s = [0];
  for (let k = 1; k < P.length; k++) s.push(s[k - 1] + distKm(...P[k - 1], ...P[k]));
  const la = P.map((p) => p[0]);
  const lo = P.map((p) => p[1]);
  return { e, P, s, L: s[s.length - 1], box: [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)] };
});

// --- 1. Kreuzungen ------------------------------------------------------------------------------------------------------
const gefunden = new Map(); // Straßenpaar → {km, Stelle}
for (let i = 0; i < linien.length; i++) for (let j = i + 1; j < linien.length; j++) {
  const [p, q] = [linien[i], linien[j]];
  if (p.e.road === q.e.road || p.box[1] < q.box[0] || q.box[1] < p.box[0] || p.box[3] < q.box[2] || q.box[3] < p.box[2]) continue;
  for (let k = 1; k < p.P.length; k++) for (let m = 1; m < q.P.length; m++) {
    const [[y1, x1], [y2, x2], [y3, x3], [y4, x4]] = [p.P[k - 1], p.P[k], q.P[m - 1], q.P[m]];
    const D = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
    if (!D) continue;
    const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / D;
    const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / D;
    if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
    const sp = p.s[k - 1] + (p.s[k] - p.s[k - 1]) * t;
    const sq = q.s[m - 1] + (q.s[m] - q.s[m - 1]) * u;
    let km = Infinity;
    for (const [a, da] of [[p.e.a, sp], [p.e.b, p.L - sp]]) for (const [b, db] of [[q.e.a, sq], [q.e.b, q.L - sq]]) km = Math.min(km, da + weg(a, b) + db);
    if (km <= UMWEG) continue;
    const paar = [roads[p.e.road].id, roads[q.e.road].id].sort().join(' × ');
    if (!(gefunden.get(paar)?.km > km)) gefunden.set(paar, { km, wo: `${(y1 + (y2 - y1) * t).toFixed(3)}, ${(x1 + (x2 - x1) * t).toFixed(3)}` });
  }
}
const erlaubt = new Map(OHNE.map(([a, b, grund]) => [[a, b].sort().join(' × '), grund]));
for (const [paar, f] of gefunden) ok(erlaubt.has(paar), `${paar} kreuzen sich bei ${f.wo}, aber von der einen auf die andere sind es ${f.km.toFixed(0)} km`);
for (const paar of erlaubt.keys()) ok(gefunden.has(paar), `OHNE: ${paar} ist keine Kreuzung ohne Übergang mehr`);
console.log(`1. Kreuzungen: ${linien.length} Etappen, ${gefunden.size} Straßenpaare ohne Übergang, ${[...gefunden.keys()].filter((p) => erlaubt.has(p)).length} davon mit Grund`);

// --- 2. Blinde Enden ----------------------------------------------------------------------------------------------------
{
  const blind = new Map();
  let enden = 0;
  for (const n of nodes) {
    const es = n.edges.filter((de) => auf(edges[de >> 1]));
    if (es.length !== 1) continue;
    enden++;
    for (const { e, P } of linien) {
      if (e.i === es[0] >> 1) continue;
      for (const [la, lo] of P) {
        const d = distKm(n.lat, n.lon, la, lo);
        if (d > NAHE) continue;
        const km = Math.min(weg(n.i, e.a) + distKm(la, lo, nodes[e.a].lat, nodes[e.a].lon), weg(n.i, e.b) + distKm(la, lo, nodes[e.b].lat, nodes[e.b].lon));
        if (km - 1.3 * d > WEIT && !(blind.get(n.name)?.d <= d)) blind.set(n.name, { d, km, r: roads[e.road].id });
      }
    }
  }
  const darf = new Map(BLIND);
  for (const [name, b] of blind) ok(darf.has(name), `${name}: Die Straße endet hier, obwohl die ${b.r} ${b.d.toFixed(0)} km entfernt vorbeiläuft (im Netz ${b.km.toFixed(0)} km)`);
  for (const name of darf.keys()) ok(blind.has(name), `BLIND: ${name} ist kein blindes Ende mehr`);
  ok(enden > 40, `nur ${enden} Enden gefunden`);
  console.log(`2. Enden: ${enden} Straßen enden an einem Knoten, ${blind.size} davon blind, ${[...blind.keys()].filter((n) => darf.has(n)).length} mit Grund`);
}

// --- 3. Bekannte Strecken -----------------------------------------------------------------------------------------------
{
  const ort = (name) => places.find((p) => p.name === name);
  for (const [a, b, km, mal, schiene] of STRECKEN) {
    const [A, B] = [ort(a), ort(b)];
    assert(A && B, `Ort fehlt: ${a} oder ${b}`);
    const navi = routeTo(B.i, !schiene).km[stateOfNode(A.node)] + (A.zubKm || 0);
    ok(navi <= km * mal && navi >= km * 0.8, `${a} → ${b}: im Navi ${navi.toFixed(0)} km, in Wirklichkeit ${km}`);
  }
  console.log(`3. Strecken: ${STRECKEN.length} gegen das echte Straßennetz`);
}

// --- 4. Winkel an den neuen Knoten --------------------------------------------------------------------------------------
{
  let kleinster = 180;
  for (const id of NEU) {
    const n = nodes.find((x) => x.id === id);
    if (!n) {
      ok(false, `Knoten ${id} fehlt`);
      continue;
    }
    const arme = n.edges.filter((de) => auf(edges[de >> 1])).map((de) => {
      const P = edgePts(edges[de >> 1]);
      if (de & 1) P.reverse();
      // der Punkt 0,6 km hinter dem Knoten: etwa dort kommt die Verbindung im Navi auf die Straße (navroute.js kreuzweg)
      let [k, s] = [1, 0];
      while (k + 1 < P.length && s + distKm(...P[k - 1], ...P[k]) < 0.6) s += distKm(...P[k - 1], ...P[k++]);
      const t = Math.min(1, (0.6 - s) / distKm(...P[k - 1], ...P[k]));
      const [la, lo] = [0, 1].map((x) => P[k - 1][x] + (P[k][x] - P[k - 1][x]) * t);
      return { r: roads[edges[de >> 1].road].id, w: (Math.atan2((lo - P[0][1]) * Math.cos((la * Math.PI) / 180), la - P[0][0]) * 180) / Math.PI };
    });
    ok(new Set(arme.map((a) => a.r)).size >= 2, `${nodeTitle(n.i)}: nur eine Straße`);
    for (const a of arme) for (const b of arme) {
      if (a.r >= b.r) continue;
      const w = Math.abs(((a.w - b.w + 540) % 360) - 180);
      kleinster = Math.min(kleinster, w);
      ok(w >= 25, `${nodeTitle(n.i)}: ${a.r} und ${b.r} gehen mit nur ${w.toFixed(0)} Grad auseinander`);
    }
  }
  console.log(`4. Winkel: ${NEU.length} neue Knoten, der kleinste ${kleinster.toFixed(0)} Grad`);
}

// --- 5. Wasser ----------------------------------------------------------------------------------------------------------
const rueckt = nachziehen();
for (const w of rueckt) ok(false, `${w.name} bei ${w.lat.toFixed(3)}, ${w.lon.toFixed(3)} liegt ${w.km.toFixed(2)} km falsch: node tools/map/wasser-nachziehen.mjs`);
console.log(`5. Wasser: ${rueckt.length} Gewässer liegen falsch`);

// --- 6. Kreuz oder Dreieck ----------------------------------------------------------------------------------------------
// Ein Knoten mit drei Armen hieß immer „Kreuz“. Sechs davon sind in Wirklichkeit Dreiecke (#680, Aufgabe 10), andere
// tragen auch mit drei Armen den Namen Kreuz.
{
  const ECHT = {
    'Dreieck Kaiserslautern': 'A6 A63', 'Dreieck Hockenheim': 'A6 A61', 'Dreieck Leer': 'A28 A31', 'Dreieck Suhl': 'A71 A73',
    'Dreieck Bayerisches Vogtland': 'A9 A72 A93', 'Dreieck Südharz': 'A38 A71',
    'Kreuz Mönchengladbach': 'A52 A61', 'Kreuz Bernburg': 'A14 A36', 'Kreuz Wismar': 'A14 A20', 'Kreuz Deggendorf': 'A3 A92',
  };
  for (const [name, soll] of Object.entries(ECHT)) {
    const da = nodes.filter((n) => nodeTitle(n) === name);
    const hier = new Set(da.flatMap((n) => n.edges.map((de) => roads[edges[de >> 1].road].label)));
    ok(da.length === 1 && soll.split(' ').every((a) => hier.has(a)), `${name}: ${da.length} Knoten, ${[...hier].join(' ')} statt ${soll}`);
  }
  console.log(`6. Namen: ${Object.keys(ECHT).length} Kreuze und Dreiecke`);
}

if (fehler.length) {
  console.error(`✗ ${fehler.length} Fehler:\n  ${fehler.slice(0, 40).join('\n  ')}`);
  process.exit(1);
}
console.log('OK');

// Zieht das Wasser der Karte an ein geändertes Straßennetz nach, ohne die Quelldaten von wasser.mjs: liest die Flüsse und
// Seen aus src/map/water-data.js, gleicht sie mit dem heutigen Netz ab (wasser-netz.mjs, derselbe Schritt wie am Ende von
// wasser.mjs) und schreibt nur die Stücke neu, die dabei zur Seite rücken. Alles andere bleibt Zeichen für Zeichen.
//
// Nötig nach jedem neuen Knoten und jeder geteilten Etappe (uebergaenge.py): Um jeden Knoten liegt ein Kreis ohne Wasser,
// sonst führten seine Rampen im Navi über einen Fluss, über den in der Welt keine Brücke geht. Und mit neuen Enden wählt
// export.mjs andere Zwischenpunkte, so dass ein Fluss neben der Straße über sie pendeln kann (Code-Audit 11, R84-A180,
// 1.1.2027: die Mosel bei Schweich, die Scrivia bei Tortona und die Ruhr bei Arnsberg, zusammen zehn Brücken zu viel).
//
// Aufruf (nach npm run map; wiederholbar, ein zweiter Lauf ändert nichts):
//
//     node tools/map/wasser-nachziehen.mjs
//
// tools/uebergang-test.mjs rechnet denselben Abgleich (nachziehen, ohne zu schreiben) und verlangt, dass nichts mehr rückt.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { nodes, edges, places, distKm, project } from '../../src/map/graph.js';
import { waterData } from '../../src/map/water.js';
import { WQ } from '../../src/map/water-data.js';
import { abgleich, clearNet, footOn, kmAt, latOfY } from './wasser-netz.mjs';

const ZIEL = join(dirname(fileURLToPath(import.meta.url)), '../../src/map/water-data.js');
/** Erst ein Stück, das weiter als so viele Kilometer zur Seite rückt, wird ersetzt (darunter läge nur das Runden) … */
const AB_KM = 0.1;
/** … es reicht so weit, wie die neue Linie mehr als so weit neben der alten liegt, und wird auf so viel vereinfacht. */
const DANEBEN_KM = 0.005;
const FEIN_KM = 0.03;

const lage = (lat, lon) => {
  const p = project(lat, lon);
  return [p.x, p.y];
};

/** Das Netz, wie es die Karte zeichnet (wie in wasser.mjs): Etappen aus data.js und die Zubringer zu den Orten. */
function netz() {
  const lines = [];
  for (const e of edges) {
    if (e.kind !== 'ab' && e.kind !== 'land') continue;
    lines.push([[nodes[e.a].lat, nodes[e.a].lon], ...e.pts, [nodes[e.b].lat, nodes[e.b].lon]].flatMap(([la, lo]) => lage(la, lo)));
  }
  for (const p of places) {
    if (p.node < 0 || distKm(nodes[p.node].lat, nodes[p.node].lon, p.lat, p.lon) < 0.3) continue;
    lines.push([...lage(nodes[p.node].lat, nodes[p.node].lon), ...lage(p.lat, p.lon)]);
  }
  return {
    lines,
    nodes: nodes.map((n) => lage(n.lat, n.lon)),
    pins: places.map((p) => lage(p.lat, p.lon)),
    peninsulas: places.filter((p) => p.name === 'Sirmione' && p.node >= 0).map((p) => [...lage(p.lat, p.lon), ...lage(nodes[p.node].lat, nodes[p.node].lon)]),
  };
}

/** Douglas-Peucker in km: von den Punkten P[a … b] die Nummern, die zwischen den Enden bleiben müssen. */
function wichtig(P, a, b, aus) {
  let weit = FEIN_KM;
  let bei = -1;
  for (let k = a + 1; k < b; k++) {
    const d = footOn([...P[a], ...P[b]], P[k][0], P[k][1]).d * kmAt(P[k][1]);
    if (d > weit) [weit, bei] = [d, k];
  }
  if (bei < 0) return aus;
  wichtig(P, a, bei, aus);
  aus.push(bei);
  return wichtig(P, bei, b, aus);
}

/** Die Stücke der neuen Linie N, die neben der alten P liegen, in P einsetzen: [[x, y], …], oder null, wenn keines rückt. */
function einsetzen(P, N, weg, paare) {
  const alt = paare(P);
  const pts = [];
  let ab = 0; // bis hierher ist die alte Linie übernommen
  let etwas = false;
  for (let a = 0; a < N.length; a++) {
    if (!(weg[a] > DANEBEN_KM)) continue;
    let b = a;
    while (b + 1 < N.length && weg[b + 1] > DANEBEN_KM) b++;
    if (Math.max(...weg.slice(a, b + 1)) > AB_KM) {
      etwas = true;
      // vom letzten Punkt auf der alten Linie bis zum ersten, der wieder auf ihr liegt
      const von = Math.max(a - 1, 0);
      const bis = Math.min(b + 1, N.length - 1);
      if (von < a) pts.push(...alt.slice(ab, footOn(P, ...N[von]).k + 1));
      pts.push(...[von, ...wichtig(N, von, bis, []), bis].map((k) => N[k].slice(0, 2)));
      ab = bis > b ? footOn(P, ...N[bis]).k + 1 : alt.length;
    }
    a = b;
  }
  return etwas ? [...pts, ...alt.slice(ab)] : null;
}

/**
 * Das Wasser mit dem heutigen Netz abgleichen, ohne zu schreiben: [{art: 'fluss' | 'see', i, name, km (so weit zur Seite),
 * lat, lon (dort), pts: [[x, y], …]}] für jedes Gewässer, das mehr als AB_KM rückt.
 */
export function nachziehen() {
  const { rivers, lakes } = waterData();
  const paare = (P) => Array.from({ length: P.length / 2 }, (_, k) => [P[k * 2], P[k * 2 + 1]]);
  const fluesse = rivers.map((r) => ({ name: r.name, cls: r.cls, pts: paare(r.pts) }));
  const seen = lakes.map((l) => ({ name: l.name, pts: paare(l.pts) }));
  const net = netz();
  abgleich(fluesse, seen, net);
  const aus = [];
  for (const [art, neu, alt] of [['fluss', fluesse, rivers], ['see', seen, lakes]]) {
    neu.forEach((w, i) => {
      const P = Array.from(alt[i].pts);
      if (art === 'see') P.push(P[0], P[1]); // der Umriss ist ohne Wiederholung des ersten Punkts gespeichert
      const weg = w.pts.map(([x, y]) => footOn(P, x, y).d * kmAt(y));
      const pts = einsetzen(P, w.pts, weg, paare);
      if (!pts) return;
      clearNet([{ pts }], net.lines);
      const km = Math.max(...weg);
      const [x, y] = w.pts[weg.indexOf(km)];
      aus.push({ art, i, name: w.name, km, lat: latOfY(y), lon: x, pts });
    });
  }
  return aus;
}

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Linienzug packen, wie ihn water.js decodeLine liest (gleiche Form wie in wasser.mjs). */
export function packen(pts) {
  let s = '';
  let lx = 0;
  let ly = 0;
  pts.forEach((p, k) => {
    const x = Math.round(p[0] * WQ);
    const y = Math.round(p[1] * WQ);
    if (k && x === lx && y === ly) return;
    for (const d of [x - lx, y - ly]) {
      let v = d < 0 ? -2 * d - 1 : 2 * d;
      do {
        const z = v & 31;
        v = Math.floor(v / 32);
        s += ALPHA[z | (v > 0 ? 32 : 0)];
      } while (v > 0);
    }
    [lx, ly] = [x, y];
  });
  return s;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const neu = nachziehen();
  const zeilen = readFileSync(ZIEL, 'utf8').split('\n');
  const ab = { fluss: zeilen.indexOf('export const WRIVERS = [') + 1, see: zeilen.indexOf('export const WLAKES = [') + 1 };
  for (const w of neu) {
    const z = ab[w.art] + w.i;
    const feld = JSON.parse(zeilen[z].trim().replace(/,$/, ''));
    const [a, b] = [w.pts[0], w.pts[w.pts.length - 1]];
    feld[feld.length - 1] = packen(w.art === 'see' && a[0] === b[0] && a[1] === b[1] ? w.pts.slice(0, -1) : w.pts);
    zeilen[z] = '  ' + JSON.stringify(feld) + ',';
    console.log(`${w.art === 'see' ? 'See ' : ''}${w.name}: bis ${w.km.toFixed(2)} km zur Seite bei ${w.lat.toFixed(3)}, ${w.lon.toFixed(3)}`);
  }
  if (neu.length) writeFileSync(ZIEL, zeilen.join('\n'));
  console.log(`${neu.length} Gewässer nachgezogen`);
}

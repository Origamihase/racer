// Brunnen nach Fotos, die erst am 31.12.2026 gefunden wurden (Issue 675 und 680). Bis dahin war das Vorbild nur zum Teil
// belegt (das † in plan/BRUNNEN.md), und das Modell zeigte Erfundenes: in Gersfeld eine „Nase“ über einem runden Becken, in
// Borrassà einen großen Trog mit Baum und Stufen. Hier steht je Ort, was auf dem Foto zu sehen ist. Ohne Grafik, an der
// Geometrie des Spiels, dazu die Texte: Sie sagen nichts mehr, was am neuen Modell nicht zu sehen ist.
import * as THREE from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { places } = await import('../src/map/graph.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { GESCHICHTEN } = await import('../src/game/brunnengeschichten.js');
const { readFileSync } = await import('node:fs');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (c) return;
  fails++;
  console.error('FEHLER: ' + msg);
};

const kit = createCityKit(W).fountains;
/** Der Brunnen eines Orts, zurückgedreht (brunnen-ankunft.js): Ecken und Dreiecke des Aufbaus und des Wassers. */
function brunnen(key) {
  const p = places.find((q) => q.key === key);
  const pass = passOf(p);
  const g = kit.geo(kit.ortsbrunnen(pass, key) ?? pass.kind);
  const dreh = g.info.ankunft?.dreh ?? 0;
  const [s, c] = [Math.sin(dreh), Math.cos(dreh)];
  const ecken = (teile) => teile.flatMap((k) => {
    const G = g[k];
    if (!G?.attributes) return [];
    const P = G.attributes.position.array;
    const I = G.index?.array ?? Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
    return [...I].map((i) => new THREE.Vector3(P[i * 3] * c - P[i * 3 + 2] * s, P[i * 3 + 1], P[i * 3] * s + P[i * 3 + 2] * c));
  });
  return { info: g.info, bau: ecken(['tint', 'fixed', 'gloss', 'roof']), wasser: ecken(['water']) };
}
const hoch = (E, wo = () => true) => E.reduce((m, q) => (wo(q) ? Math.max(m, q.y) : m), -Infinity);
/** Trifft ein Strahl von p in Richtung d den Aufbau? Die Entfernung oder null. */
function treffer(E, p, d) {
  const strahl = new THREE.Ray(new THREE.Vector3(...p), new THREE.Vector3(...d).normalize());
  let best = null;
  const q = new THREE.Vector3();
  for (let i = 0; i < E.length; i += 3) if (strahl.intersectTriangle(E[i], E[i + 1], E[i + 2], false, q)) best = Math.min(best ?? Infinity, q.distanceTo(strahl.origin));
  return best;
}
const zeilen = (key) => [GESCHICHTEN[key]].flatMap((t) => [...t.mega, ...t.chat, ...t.omi, t.fakt]).join(' ');
/** Was im Chat und in den Durchsagen über einen Ort steht. */
const ortstexte = (key) => ['chat', 'durchsagen'].map((art) => {
  const s = readFileSync(new URL(`../src/data-orte-${art}.js`, import.meta.url), 'utf8');
  const von = s.search(new RegExp(`^  '?${key}'?: \\[`, 'm'));
  return von < 0 ? '' : s.slice(von, s.indexOf('\n  ],', von));
}).join(' ');

// --- Gersfeld: langer Steintrog auf zwei Blöcken, dahinter die Säule mit Zapfen, links läuft er über ---
{
  const { info, bau, wasser } = brunnen('Gersfeld');
  ok(info.water > 0.85 && info.water < 1.1, `Gersfeld: Das Wasser steht auf ${info.water} m, der Trog ist rund einen Meter hoch`);
  ok(treffer(bau, [-0.05, 0.3, 3], [0, 0, -1]) === null, 'Gersfeld: Unter dem Trog ist zwischen den beiden Blöcken nichts frei');
  ok(treffer(bau, [-0.05, 0.75, 3], [0, 0, -1]) < 2.7, 'Gersfeld: Vorn fehlt der lange Trog');
  ok(hoch(bau, (q) => q.x > 1.2) > 2.9 && hoch(bau, (q) => q.x < 0.5) < 1.3, 'Gersfeld: Die hohe Säule steht nicht am rechten Ende');
  const links = wasser.filter((q) => q.x < -1.3);
  ok(links.length && hoch(links) > 1 && Math.min(...links.map((q) => q.y)) < 0.2, 'Gersfeld: Am linken Ende läuft das Wasser nicht über den Rand bis zum Boden');
  ok(!/Nase|Nasone/.test(zeilen('Gersfeld') + ortstexte('Gersfeld')), 'Gersfeld: Ein Text spricht noch von der Nase');
}

// --- Borrassà: Felswand mit Farn, das Rohr knapp über dem Boden, davor flaches Wasser zwischen zwei Bänken ---
{
  const { info, bau, wasser } = brunnen('Borrassà');
  ok(info.water < 0.2, `Borrassà: Das Wasser steht auf ${info.water} m, es liegt aber flach am Boden`);
  ok(hoch(bau, (q) => Math.abs(q.x) < 0.5 && q.z > 0.3 && q.z < 1.8) < 0.25, 'Borrassà: Vor dem Rohr steht ein Trog');
  const fels = bau.filter((q) => q.y > 1.6 && q.z < -0.6);
  ok(hoch(fels) > 3 && Math.max(...fels.map((q) => q.x)) - Math.min(...fels.map((q) => q.x)) > 3.8, 'Borrassà: Hinter dem Rohr fehlt die breite Felswand');
  ok(hoch(wasser) < 0.5, `Borrassà: Das Rohr sitzt auf ${hoch(wasser).toFixed(2)} m und nicht knapp über dem Boden`);
  for (const [k, seite] of [[-1, 'links'], [1, 'rechts']]) {
    const y = hoch(bau, (q) => q.x * k > 1.3 && q.x * k < 2.2 && q.z > 0 && q.z < 1.3);
    ok(y > 0.35 && y < 0.7, `Borrassà: Die Bank ${seite} fehlt (${y.toFixed(2)} m)`);
  }
  ok(!/Stufe|Trog/.test(zeilen('Borrassà')), 'Borrassà: Ein Text spricht noch von Stufen oder einem Trog');
}

console.log(`\nBrunnen nach Fotos: ${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

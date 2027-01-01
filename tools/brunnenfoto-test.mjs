// Brunnen nach Fotos, die erst am 31.12.2026 gefunden wurden (Issue 675 und 680). Bis dahin war das Vorbild nur zum Teil
// belegt (das † in plan/BRUNNEN.md), und das Modell zeigte Erfundenes: in Gersfeld eine „Nase“ über einem runden Becken, in
// Borrassà einen großen Trog mit Baum und Stufen, in Inglewood eine Justitia. In Uelzen steht seit dem 1.1.2027 ein anderer
// Brunnen: Vom Friedrich-Ebert-Brunnen gab es nur den Namen, vom Brunnen am Schnellenmarkt gibt es Fotos. Hier steht je Ort,
// was auf dem Foto zu sehen ist. Ohne Grafik, an der Geometrie des Spiels, dazu die Texte: Sie sagen nichts mehr, was am neuen
// Modell nicht zu sehen ist.
import * as THREE from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { places } = await import('../src/map/graph.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { GESCHICHTEN } = await import('../src/game/brunnengeschichten.js');
const { ECHT } = await import('../src/game/brunnentexte.js');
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
const zeilen = (key) => [GESCHICHTEN[key] ?? ECHT[key]].flatMap((t) => [...t.mega, ...t.chat, ...t.omi, t.fakt]).join(' ');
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

// --- Inglewood: Achteck mit Stufen nach innen hinab, in der Mitte eine hohe Säule aus zwei Hälften, keine Figur ---
{
  const { info, bau, wasser } = brunnen('Inglewood');
  ok(hoch(bau) > 7, `Inglewood: Die Säule ist nur ${hoch(bau).toFixed(1)} m hoch`);
  ok(treffer(bau, [0, 4, 3], [0, 0, -1]) === null, 'Inglewood: Zwischen den beiden Hälften der Säule sieht man nicht hindurch');
  ok(treffer(bau, [0.3, 4, 3], [0, 0, -1]) < 3, 'Inglewood: Die rechte Hälfte der Säule fehlt');
  const stufen = [3.7, 3.2, 2.7, 2.2, 1.8].map((z) => 3 - treffer(bau, [0, 3, z], [0, -1, 0]));
  ok(stufen.every((y, i) => !i || y < stufen[i - 1] - 0.02), `Inglewood: Die Stufen führen nicht nach innen hinab (${stufen.map((y) => y.toFixed(2)).join(', ')})`);
  ok(info.water < 0.3 && hoch(wasser) > 0.5, 'Inglewood: Das Wasser läuft nicht von der obersten Stufe bis unten');
  ok(!/Justi|Justice|Gerechtigkeit|Waage|Pillar/.test(zeilen('Inglewood') + ortstexte('Inglewood') + passOf(places.find((p) => p.key === 'Inglewood')).name), 'Inglewood: Ein Text spricht noch von Justitia und ihrer Waage');
}

// --- Langgöns: graue Pumpe mit einer Schale um den Schaft vor einer halbrunden Mauer ---
{
  const { info, bau } = brunnen('Langgöns');
  ok(info.water > 0.7 && info.water < 0.9, `Langgöns: Das Wasser steht auf ${info.water} m, die Schale sitzt in halber Höhe am Schaft`);
  ok(treffer(bau, [-0.12, 0.35, 3], [0, 0, -1]) > 2.3 && treffer(bau, [-0.12, 0.8, 3], [0, 0, -1]) < 2.3, 'Langgöns: Die Schale ragt nicht rund um den Schaft hervor');
  for (const w of [2.1, Math.PI, -2.1]) {
    const d = treffer(bau, [Math.sin(w) * 0.8, 1.15, Math.cos(w) * 0.8], [Math.sin(w), 0, Math.cos(w)]);
    ok(d !== null && d < 1.1, `Langgöns: Bei ${Math.round((w * 180) / Math.PI)} Grad fehlt die halbrunde Mauer`);
  }
  ok(treffer(bau, [0.2, 1.15, 1], [0, 0, 1]) === null, 'Langgöns: Die Mauer ist nach vorn nicht offen');
  ok(!/[Bb]lau/.test(zeilen('Langgöns')), 'Langgöns: Ein Text nennt die Pumpe noch blau');
}

// --- Nürburg: Brunnenhaus mit geschlossener Holztür und Kurbel, kein Eimer im offenen Torbogen ---
{
  const { bau } = brunnen('Nürburg');
  const tuer = treffer(bau, [-0.2, 1, 4], [0, 0, -1]);
  const wand = treffer(bau, [-1, 1.2, 4], [0, 0, -1]);
  ok(tuer !== null && wand !== null && Math.abs(tuer - wand) < 0.35, 'Nürburg: Im Bogen sitzt keine geschlossene Tür');
  ok(hoch(bau) < 2.6, `Nürburg: Das Brunnenhaus ist ${hoch(bau).toFixed(1)} m hoch, auf dem Foto reicht es kaum über einen Menschen`);
  ok(!/Eimer|Tor/.test(zeilen('Nürburg')), 'Nürburg: Ein Text spricht noch vom Eimer im Torbogen');
}

// --- Pohlheim: die Brunnenkammer in Grüningen, ein Bogen in der Mauer mit Wasser dahinter, keine Pumpe ---
{
  const { info, bau, wasser } = brunnen('Pohlheim');
  ok(info.water < 0.35, `Pohlheim: Das Wasser steht auf ${info.water} m`);
  const [mauer, kammer] = [1.6, 0].map((x) => treffer(bau, [x, 0.95, 4], [0, 0, -1]));
  ok(kammer > mauer + 0.8, 'Pohlheim: Hinter dem Bogen fehlt die Kammer');
  ok(Math.min(...wasser.map((q) => q.z)) < -0.7, 'Pohlheim: Das Wasser reicht nicht in die Kammer');
  ok(treffer(bau, [0, 1.9, 4], [0, 0, -1]) !== null && hoch(bau) < 2.7, 'Pohlheim: Über dem Bogen fehlt die niedrige Mauer');
  ok(!/[Pp]umpe|Griff/.test(zeilen('Pohlheim') + ortstexte('Pohlheim')), 'Pohlheim: Ein Text spricht noch von der Pumpe');
}

// --- St. Goar: eine Nische mit hellem Rahmen in der Bruchsteinmauer, oben zwei Läden, davor eine runde Schale auf einem Fuß ---
{
  const { info, bau, wasser } = brunnen('St. Goar');
  ok(hoch(bau) > 3.2, `St. Goar: Die Mauer ist nur ${hoch(bau).toFixed(1)} m hoch`);
  ok(info.water > 0.68 && info.water < 0.85, `St. Goar: Das Wasser steht auf ${info.water} m, die Schale reicht bis zur Hüfte`);
  const [nische, rahmen] = [-0.7, -1.4].map((x) => treffer(bau, [x, 1, 4], [0, 0, -1]));
  ok(nische > rahmen + 0.1, 'St. Goar: Die Nische liegt nicht tiefer als ihr Rahmen');
  const [fuss, rand] = [0.3, 0.72].map((y) => bau.filter((q) => Math.abs(q.y - y) < 0.08 && Math.hypot(q.x - 0.31, q.z + 0.19) < 0.5).reduce((m, q) => Math.max(m, Math.hypot(q.x - 0.31, q.z + 0.19)), 0));
  ok(rand > 0.3 && rand < 0.45 && fuss < 0.2, `St. Goar: Keine runde Schale auf einem schlanken Fuß (oben ${rand.toFixed(2)}, am Fuß ${fuss.toFixed(2)} m)`);
  ok(hoch(wasser) > 1.1, 'St. Goar: Das Rohr sitzt nicht über der Schale');
  const rinne = wasser.filter((q) => q.y < 0.2);
  ok(rinne.length && Math.max(...rinne.map((q) => q.z)) > 2, 'St. Goar: Die Rinne im Pflaster fehlt');
  ok(!/Trog/.test(zeilen('St. Goar')), 'St. Goar: Ein Text spricht noch vom Trog');
}

// --- Uelzen: Brunnen am Schnellenmarkt, ein Bündel aus Stahlrohren mit drei Kränzen, keine Häuser im Halbkreis ---
{
  const { info, bau, wasser } = brunnen('Uelzen');
  ok(hoch(bau) > 5 && hoch(wasser) > hoch(bau) - 0.3, `Uelzen: Das Wasser quillt nicht oben aus den Rohren (${hoch(wasser).toFixed(1)} m, Aufbau ${hoch(bau).toFixed(1)} m)`);
  // (Halbmesser des Bündels in einer Höhe)
  const weit = (y) => Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4; const d = treffer(bau, [Math.sin(a) * 2.2, y, Math.cos(a) * 2.2], [-Math.sin(a), 0, -Math.cos(a)]); return d === null ? 0 : 2.2 - d; }));
  const [unten, schmal, mitte, hals, oben] = [1.5, 2.75, 3.76, 4.45, 5.15].map(weit);
  ok(unten > 1.3 && unten > mitte && mitte > oben, `Uelzen: Die drei Kränze werden nach oben nicht kleiner (${[unten, mitte, oben].map((v) => v.toFixed(2)).join(', ')} m)`);
  ok(schmal < mitte * 0.6 && hals < oben * 0.8, `Uelzen: Zwischen den Kränzen wird das Bündel nicht schmal (${schmal.toFixed(2)} und ${hals.toFixed(2)} m)`);
  ok(info.jets.n > 20, `Uelzen: Nur ${info.jets.n} Fäden fallen von den Kränzen`);
  ok(treffer(bau, [0, 0.9, -3.9], [0, 0, 1]) > 2.5, 'Uelzen: Hinter dem Becken steht noch etwas Hohes');
  ok(!/Friedrich-Ebert|[Hh]of\b|Häuser|Halbkreis/.test(zeilen('Uelzen') + passOf(places.find((p) => p.key === 'Uelzen')).name), 'Uelzen: Ein Text spricht noch vom Friedrich-Ebert-Brunnen im Hof');
}

// --- Jüchen: Der Brunnenplatz liegt in Gubberath ---
ok(!/Bedburdyck/.test(zeilen('Jüchen') + ortstexte('Jüchen') + passOf(places.find((p) => p.key === 'Jüchen')).name), 'Jüchen: Ein Text nennt noch Bedburdyck statt Gubberath');

console.log(`\nBrunnen nach Fotos: ${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);

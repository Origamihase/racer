// Freigaben der XXL-Welt (Code-Audit 9, Befund WT7, 16.12.2026): Was die Welt abbaut – Stücke (dropPiece), Brücken,
// Flussbänder, Anschlüsse, Knoten, Orte, Schilder –, gibt seine Geometrien und Texturen frei, bevor es sie fallen lässt.
// Im Browser bliebe eine fallen gelassene, nie freigegebene Geometrie im Renderer liegen (Puffer auf der Grafikkarte,
// Zustand je Geometrie); über einen Stream von Stunden wüchse das still, und die Dauerfahrt (tools/dauerfahrt.mjs) fängt
// nur Lecks, die in 8 Minuten über ihre feste Grenze kommen. Bisher prüfte das kein Node-Prüfstand (szenerie-test nur
// die Szenerie): dropPiece ohne dispose blieb überall grün.
// Geprüft ohne Grafik mit der ganzen Welt (tools/lib/xxlwelt.mjs) auf 12 km mit Ziel (Keim 5: Die Welt baut dabei
// Stücke, Brücken, ein Flussband, Anschlüsse, Knoten, Orte und Schilder ab):
// - Jede Geometrie und jede Textur, die in der Szene war und danach fallen gelassen wird (der Speicherbereiniger räumt
//   sie ab: Kein Vorrat und kein Baukasten hält sie mehr), war vorher freigegeben. Was ein Vorrat oder Baukasten zum
//   Wiederverwenden hält, lebt weiter und zählt nicht. Gemessen mit FinalizationRegistry; Gegenproben zu Beginn (ein
//   Netz ohne Freigabe muss gemeldet werden, eins mit Freigabe nicht) zeigen, dass der Speicherbereiniger gelaufen ist.
// - Texturen mit Schrift (schrift.js) hält ihre Anmeldung bis zur Freigabe fest, der Speicherbereiniger sähe sie nie:
//   Angemeldet und in keinem Netz der Szene sind an jedem Kilometer höchstens SCHRIFT_FREI zugleich.
//   node tools/xxl-freigabe-test.mjs
import v8 from 'node:v8';
import vm from 'node:vm';
import { makeWorld, ziele, THREE } from './lib/xxlwelt.mjs';

const { schriftZahl, schriftSpiegeln, schriftTextur } = await import('../src/schrift.js');
const { XxlWorld } = await import('../src/world/xxl/world.js');
const { Bridges } = await import('../src/world/xxl/bridges.js');
const { RiverBands } = await import('../src/world/xxl/riverbands.js');
const { Anschluesse } = await import('../src/world/xxl/anschluss.js');
const { Junctions } = await import('../src/world/xxl/junction.js');
const { Towns } = await import('../src/world/xxl/towns.js');
const { Signs } = await import('../src/world/xxl/signs.js');

v8.setFlagsFromString('--expose-gc');
const gc = vm.runInNewContext('gc');
const KM = 12;
const KEIM = 5;
// angemeldete Schrift ohne Netz in der Szene (gemessen: höchstens 1 – eine Tafel im Vorrat des Baukastens)
const SCHRIFT_FREI = 3;

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
}

// Freigaben mitschreiben (dispose bleibt, wie es ist)
const frei = { geo: new Set(), tex: new Set() };
const gDispose = THREE.BufferGeometry.prototype.dispose;
THREE.BufferGeometry.prototype.dispose = function () {
  frei.geo.add(this.id);
  return gDispose.call(this);
};
const tDispose = THREE.Texture.prototype.dispose;
THREE.Texture.prototype.dispose = function () {
  frei.tex.add(this.id);
  return tDispose.call(this);
};
// was der Speicherbereiniger abräumt, ohne dass es freigegeben war (der gemerkte Wert hält das Objekt nicht fest)
const gesehen = { geo: new Set(), tex: new Set() };
const lecks = [];
const reg = new FinalizationRegistry((h) => {
  if (!frei[h.art].has(h.id)) lecks.push(h);
});
const pfad = (o) => {
  const n = [];
  for (let q = o; q && q.parent; q = q.parent) n.unshift(q.name || q.type);
  return n.join('/');
};
const texturenVon = (o) => (o.material ? [].concat(o.material) : []).flatMap((m) => Object.values(m).filter((v) => v && v.isTexture));
/** Alles, was gerade in der Szene hängt, beim ersten Mal anmelden. */
function merke(scene, km) {
  scene.traverse((o) => {
    const g = o.geometry;
    if (g && !gesehen.geo.has(g.id)) {
      gesehen.geo.add(g.id);
      reg.register(g, { art: 'geo', id: g.id, wo: pfad(o), km });
    }
    for (const t of texturenVon(o)) {
      if (gesehen.tex.has(t.id)) continue;
      gesehen.tex.add(t.id);
      reg.register(t, { art: 'tex', id: t.id, wo: pfad(o), km });
    }
  });
}
/**
 * Wie viele Texturen mit Schrift angemeldet sind, ohne dass ein Netz der Szene sie zeigt. Die drei Bilder der Baken
 * (300 m, 200 m, 100 m) malt die Welt einmal beim Start und behält sie, sie zählen nicht: Sonst wären es drei mehr, solange
 * gerade keine Ausfahrt in der Nähe ist.
 */
function schriftOhneNetz(scene) {
  const tex = new Set(W.xxl.junctions.beaconMats.map((m) => m.map));
  scene.traverse((o) => texturenVon(o).forEach((t) => tex.add(t)));
  const vor = new Map([...tex].map((t) => [t, t.image]));
  schriftSpiegeln(true);
  const an = [...tex].filter((t) => t.image !== vor.get(t)).length;
  schriftSpiegeln(false);
  return schriftZahl() - an;
}

// wie oft abgebaut wird (genug geprüft?)
const abgebaut = {};
for (const [name, K, m] of [['Stücke', XxlWorld, 'dropPiece'], ['Brücken', Bridges, 'drop'], ['Flussbänder', RiverBands, 'drop'], ['Anschlüsse', Anschluesse, 'drop'], ['Knoten', Junctions, 'drop'], ['Orte', Towns, 'drop'], ['Schilder', Signs, 'drop']]) {
  const f = K.prototype[m];
  abgebaut[name] = 0;
  K.prototype[m] = function (...a) {
    abgebaut[name]++;
    return f.apply(this, a);
  };
}

const t0 = Date.now();
const W = makeWorld({ traffic: false, gegen: false });
W.start();
W.xxl.trip.setTarget(ziele(KEIM)());
// Gegenproben: ein Netz mit Bild, das die Szene verlässt – einmal ohne Freigabe (muss gemeldet werden), einmal mit
function gegenprobe(name, freigeben) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ map: new THREE.Texture() }));
  m.name = name;
  W.scene.add(m);
  merke(W.scene, 0);
  W.scene.remove(m);
  if (freigeben) {
    m.geometry.dispose();
    m.material.map.dispose();
  }
}
gegenprobe('Gegenprobe ohne Freigabe', false);
gegenprobe('Gegenprobe mit Freigabe', true);
const schrift = [];
for (let m = 0; m < KM * 1000; m += 10) {
  W.step(10, 30);
  if (m % 50 === 0) merke(W.scene, +(W.p.s / 1000).toFixed(2));
  if (m % 1000 === 0) schrift.push(schriftOhneNetz(W.scene));
}
// Gegenprobe der Schrift: vier angemeldete Texturen ohne Netz zählen mit, freigegeben nicht mehr
const vorher = schriftOhneNetz(W.scene);
const extra = [1, 2, 3, 4].map(() => schriftTextur(new THREE.CanvasTexture(document.createElement('canvas'))));
const mitExtra = schriftOhneNetz(W.scene);
for (const t of extra) t.dispose();
ok(mitExtra === vorher + 4 && schriftOhneNetz(W.scene) === vorher, `Gegenprobe der Schrift: ${vorher} → ${mitExtra} mit vier angemeldeten Texturen ohne Netz (erwartet ${vorher + 4})`);
// den Speicherbereiniger laufen lassen, bis die Gegenprobe gemeldet ist (FinalizationRegistry meldet nach dem Abräumen)
const gegen = () => lecks.filter((l) => l.wo === 'Gegenprobe ohne Freigabe').length;
for (let i = 0; i < 40 && gegen() < 2; i++) {
  gc();
  await new Promise((r) => setTimeout(r, 10));
}
for (let i = 0; i < 3; i++) {
  gc();
  await new Promise((r) => setTimeout(r, 10));
}

ok(gegen() === 2, `Gegenprobe: Ein Netz ohne Freigabe verließ die Szene, gemeldet wurden ${gegen()} von 2 (Geometrie und Bild) – der Speicherbereiniger lief nicht, die Prüfung sieht nichts`);
ok(!lecks.some((l) => l.wo === 'Gegenprobe mit Freigabe'), 'Gegenprobe: ein freigegebenes Netz als nicht freigegeben gemeldet');
const echt = lecks.filter((l) => !l.wo.startsWith('Gegenprobe'));
const nach = new Map();
for (const l of echt) {
  const k = `${l.art === 'geo' ? 'Geometrie' : 'Textur'} ${l.wo.replace(/\d+/g, '#')}`;
  nach.set(k, (nach.get(k) || 0) + 1);
}
const liste = [...nach].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${n}× ${k}`).join(' · ');
ok(echt.length === 0, `${echt.length} Geometrien und Texturen verließen die Szene und wurden abgeräumt, ohne freigegeben zu sein: ${liste}`);
ok(Math.max(...schrift) <= SCHRIFT_FREI, `Texturen mit Schrift, angemeldet ohne Netz in der Szene, je km: ${schrift.join(' ')} (höchstens ${SCHRIFT_FREI}): Was abgebaut wird, meldet seine Schrift nicht ab`);
const wenig = Object.entries(abgebaut).filter(([k, n]) => n < ({ Stücke: 40, Brücken: 2, Schilder: 20 }[k] || 1));
ok(wenig.length === 0, `zu wenig abgebaut: ${wenig.map(([k, n]) => `${k} ${n}`).join(', ')}`);

console.log(
  `XXL-Welt auf ${KM} km (Keim ${KEIM}) in ${((Date.now() - t0) / 1000).toFixed(1)} s: abgebaut ${Object.entries(abgebaut).map(([k, n]) => `${n} ${k}`).join(', ')} · ` +
    `${gesehen.geo.size} Geometrien und ${gesehen.tex.size} Texturen in der Szene gesehen, ${frei.geo.size} und ${frei.tex.size} freigegeben, ${echt.length} ohne Freigabe abgeräumt · ` +
    `Schrift angemeldet ohne Netz höchstens ${Math.max(...schrift)} · Gegenproben gemeldet`,
);
console.log(`xxl-freigabe-test: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

// Vorräte der Szenerie neben der Autobahn (src/world/scenery.js, Code-Audit 8, Befunde W1 und W4, 16.12.2026): Was die
// Szenerie baut, liegt in Vorräten (acquire/release) und lebt so lange wie sie. Geprüft ohne Grafik (tools/lib/fakedom.mjs)
// auf 150 km Autobahn mit Kilometerschildern, Schilderbrücken, Brücken, Brunnen, Elsa, Ü-Wagen, Blitzer und zehn
// Baustellen nacheinander (eingerichtet von der echten Baustelle, game/baustelle.js):
// - Texturen (W1): Keine Textur, die ein Stück im Baum der Szenerie zeigt (im Vorrat wartend oder stehend), wird je
//   freigegeben, und keine mit Schrift wird in schrift.js abgemeldet (im Linksverkehr stünde sie sonst in
//   Spiegelschrift). Lebende Texturen ohne Stück gibt es nur im Zwischenspeicher, und der hält nur feste Schlüssel.
//   Vorher verdrängten die Kilometerschilder (alle 500 m ein neuer Schlüssel) nach rund 43 km die BrunnenTV-Tafel,
//   das Elsa-Schild, den Ü-Wagen und das Baustellenschild aus dem Zwischenspeicher und gaben sie frei.
// - Vorräte (W4): Die Zahl der Schlüssel wächst nicht mit jeder Baustelle (vorher 6–8 neue Stücke je Baustelle, nie
//   wieder benutzt, nie freigegeben), jede Geometrie, die den Baum verlässt, ist freigegeben oder geteilt, und jedes
//   Vorwärmstück (warmSamples) liegt unter dem Schlüssel, unter dem es später geholt wird.
// - Stoffe (24.12.2026): Die Netze der Zäune, Tiere und Häuser am Rand entstehen erst, wenn das erste ihrer Art dort steht.
//   Ihr Stoff hat deshalb beim Laden ein Muster (main/aufwaermen.js). Ohne stockte das Bild beim ersten Weidezaun.
//   node tools/szenerie-test.mjs
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { Scenery } = await import('../src/world/scenery.js');
const { schriftSpiegeln, schriftZahl } = await import('../src/schrift.js');
const { Baustelle, BAUSTELLE } = await import('../src/game/baustelle.js');
const { BAU_LEN } = await import('../src/world/baustelle-plan.js');
const { TYPES } = await import('../src/world/xxl/forest.js');
const { tierStoff } = await import('../src/world/xxl/pflanzen.js');
const { dorfStoff } = await import('../src/world/kit/dorfstoff.js');
/** Diese Dinge stehen nur an der Landstraße, aus denselben Stoffen (forest.js). */
const NUR_LANDSTRASSE = new Set(['deer', 'hide', 'bench']);

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    if (fails < 30) console.error('FEHLER: ' + msg);
  }
}

// Freigaben mitschreiben (dispose bleibt, wie es ist)
const wegT = new Set();
const wegG = new WeakSet();
const tDispose = THREE.Texture.prototype.dispose;
THREE.Texture.prototype.dispose = function () {
  wegT.add(this);
  return tDispose.call(this);
};
const gDispose = THREE.BufferGeometry.prototype.dispose;
THREE.BufferGeometry.prototype.dispose = function () {
  wegG.add(this);
  return gDispose.call(this);
};
// wie viele Texturen bisher entstanden sind (jede bekommt die nächste Nummer, auch diese Probe)
const texNr = () => new THREE.Texture().id;

const sc = new Scenery(new THREE.Scene());
// die Schilderbrücken beschriftet im Spiel die Welt (COMMON.md 9); hier feste Zeilen
sc.gantryTexts = () => ({ a: [{ left: 'Fulda', right: '12 km' }, { left: 'Kassel', right: '95 km' }], b: [{ left: 'Hanau', right: '30 km' }, { left: 'Würzburg', right: '110 km' }] });
const geholt = new Map();
const acquire = sc.acquire.bind(sc);
sc.acquire = (type, factory) => (geholt.set(type, (geholt.get(type) || 0) + 1), acquire(type, factory));

/** Texturen und Geometrien aller Stücke im Baum der Szenerie (sichtbar oder im Vorrat wartend). */
function imBaum() {
  const tex = new Set();
  const geo = new Set();
  sc.track.traverse((o) => {
    if (o.geometry) geo.add(o.geometry);
    for (const m of o.material ? [].concat(o.material) : []) for (const v of Object.values(m)) if (v && v.isTexture) tex.add(v);
  });
  return { tex, geo };
}
/** Welche der Texturen tex sind in schrift.js angemeldet? (Linksverkehr an: Sie zeigen dann eine andere Leinwand.) */
function angemeldet(tex) {
  const vor = new Map([...tex].map((t) => [t, t.image]));
  schriftSpiegeln(true);
  const an = [...tex].filter((t) => t.image !== vor.get(t));
  schriftSpiegeln(false);
  return an;
}

// wie main.js beim Laden (main/aufwaermen.js): je ein Stück jeder Sorte, dann zurück in die Vorräte
const warm = sc.warmSamples();
const warmKeys = warm.map((o) => o.userData.type);
sc.warmDone(warm);
geholt.clear();
const start = imBaum();
const mitSchrift = new Set(angemeldet(start.tex));
ok(mitSchrift.size >= 4, `nach dem Vorwärmen nur ${mitSchrift.size} Texturen mit Schrift im Baum (BrunnenTV, Elsa, Ü-Wagen, Baustellenschild)`);
const nr0 = texNr();
const z0 = schriftZahl() - mitSchrift.size;

// die echte Baustelle mit einem Spiel, das nur hat, was sie zum Einrichten braucht (Autobahn in Deutschland ohne Ausfahrt)
const player = { s: 0 };
const trip = { section: { kind: 'ab' }, country: 'DE', cur: { sections: [{ s0: 0, s1: 1e9, kind: 'ab' }] }, planFor: () => 'stay' };
const g = {
  player, scenery: sc, traffic: { work: null, passive: false }, left: { open: false }, tv: null, blitzer: null, navi: null, landmark: null,
  world: { trip: () => trip }, S: { blitzer: 0, landmark: 0, elefant: 0 }, say() {}, sayFrisch: () => true, later() {}, burst() {},
};
const bau = new Baustelle(g);
bau.reset(7);

const stand = [];
const gesehen = new Set();
let weg = 0;
let schilder = 0;
let km = 0;
for (let s = 0; stand.length < 10 || bau.zone; s += 50) {
  player.s = s;
  if (!bau.zone) bau.maybeStart();
  else if (s - bau.zone.s0 > BAU_LEN + BAUSTELLE.tidy + 300) {
    // abgebaut und hinter dem Wagen: Stand der Vorräte und der Schrift
    bau.drop();
    const B = imBaum();
    for (const t of angemeldet(B.tex)) mitSchrift.add(t);
    let stuecke = 0;
    for (const p of sc.pools.values()) stuecke += p.length;
    stand.push({ km: +(s / 1000).toFixed(1), schluessel: sc.pools.size, stuecke });
  }
  // was das Spiel sonst am Rand bestellt (game.js), je eins alle 20 km
  if (s % 20000 === 10000) {
    sc.request('brunnen', s + 1500);
    sc.request('elsa', s + 2500);
    sc.request('uewagen', s + 3500);
    sc.request('blitzer', s + 4500);
  }
  sc.update(s, 0.05);
  if (s % 500 === 0 && s > 0) schilder++;
  const B = imBaum();
  for (const t of B.tex) if (wegT.has(t)) weg++;
  for (const t of sc.texCache.values()) if (wegT.has(t)) weg++;
  for (const x of B.geo) gesehen.add(x);
  km = s / 1000;
}

// --- W1: Texturen -------------------------------------------------------------------------------------------------
ok(schilder >= 250, `nur ${schilder} Kilometerschilder gebaut`);
ok(weg === 0, `${weg}× war eine freigegebene Textur im Baum der Szenerie oder im Zwischenspeicher (scenery.js canvasTex): das Stück zeigt sie weiter, ohne Spiegelung im Linksverkehr`);
const ende = imBaum();
// was die Szenerie selbst zum Wiederverwenden hält (Materialien in mats, Geometrien wie kmGeo, panelGeo): geteilt
const geteilt = new Set();
const sammle = (o, tiefe) => {
  if (!o || typeof o !== 'object' || tiefe > 3 || o.isObject3D) return;
  if (o.isBufferGeometry || o.isTexture) return void geteilt.add(o);
  if (o.isMaterial) {
    for (const v of Object.values(o)) if (v && v.isTexture) geteilt.add(v);
    return;
  }
  for (const v of Array.isArray(o) ? o : Object.values(o)) sammle(v, tiefe + 1);
};
for (const [k, v] of Object.entries(sc)) if (k !== 'track' && k !== 'pools' && k !== 'slots' && k !== 'texCache') sammle(v, 0);
const an = new Set(angemeldet(ende.tex));
const ab = [...mitSchrift].filter((t) => ende.tex.has(t) && !an.has(t));
ok(ab.length === 0, `${ab.length} Texturen mit Schrift im Baum sind in schrift.js abgemeldet (Linksverkehr: Spiegelschrift)`);
// seit dem Vorwärmen entstanden (zwischen den beiden Proben) und nicht freigegeben: Jede davon zeigt ein Stück im Baum
// oder liegt im Zwischenspeicher
const nr1 = texNr();
const lebend = nr1 - nr0 - 1 - [...wegT].filter((t) => t.id > nr0 && t.id < nr1).length;
const genutzt = new Set([...ende.tex, ...sc.texCache.values(), ...geteilt].filter((t) => t.isTexture && t.id > nr0 && !wegT.has(t))).size;
ok(lebend === genutzt, `${lebend - genutzt} Texturen leben ohne Stück, ohne Zwischenspeicher und ohne Material der Szenerie (nie freigegeben)`);
ok(sc.texCache.size <= 30, `Zwischenspeicher der Szenerie: ${sc.texCache.size} Texturen nach ${km.toFixed(0)} km (feste Schlüssel: 13 Banner, Baken, 6 Baustellenschilder, Ü-Wagen, Brunnen, Elsa)`);
const ohneStueck = [...sc.texCache.values()].filter((t) => !ende.tex.has(t)).length;
const zahl = schriftZahl() - z0;
ok(zahl <= an.size + ohneStueck, `${zahl} Texturen in schrift.js angemeldet, im Baum ${an.size}, ohne Stück im Zwischenspeicher ${ohneStueck}: angemeldete Texturen ohne Nutzer`);

// --- W4: Vorräte ---------------------------------------------------------------------------------------------------
ok(stand.length === 10, `nur ${stand.length} Baustellen eingerichtet`);
const [b2, b10] = [stand[1], stand[stand.length - 1]];
ok(b10.schluessel <= b2.schluessel, `Vorräte der Szenerie: ${b2.schluessel} Schlüssel nach der zweiten Baustelle, ${b10.schluessel} nach der zehnten (${JSON.stringify(stand)}) – Stücke, die nur eine Baustelle braucht, bleiben für immer`);
const bauLeit = [...sc.pools.keys()].filter((k) => k.startsWith('bauLeit')).length;
ok(bauLeit === 0, `${bauLeit} Markierungen abgebauter Baustellen im Vorrat`);
// jede Geometrie, die einmal im Baum war und ihn verlassen hat, ist freigegeben oder gehört der Szenerie zum Wiederverwenden
const draussen = [...gesehen].filter((x) => !ende.geo.has(x) && !wegG.has(x) && !geteilt.has(x));
ok(draussen.length === 0, `${draussen.length} Geometrien haben den Baum der Szenerie verlassen, ohne freigegeben zu werden`);
// Vorwärmstücke: unter dem Schlüssel, unter dem die Fahrt sie holt (sonst wartet das Stück vergeblich, und beim ersten
// Mal entsteht doch ein neues)
for (const k of warmKeys) ok(geholt.has(k), `Vorwärmstück „${k}“: Kein Stück der Fahrt wird unter diesem Schlüssel geholt`);

// --- Stoffe: Jeder, aus dem ein Netz am Rand ist, zeichnet schon beim Laden einmal ----------------------------------
const aufwaermen = readFileSync(new URL('../src/main/aufwaermen.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
const muster = new Map([
  [sc.stoffe.plant.mat, /saum\.muster\(/], // (und Fichte, Laubbaum und Strauch stehen immer bereit)
  [sc.stoffe.fest, /InstancedMesh\([^)]*scenery\.stoffe\.fest/],
  [tierStoff(), /rehMuster\(/],
  [dorfStoff(), /ohneWurf\(dorfMuster\)/],
]);
const form = new THREE.BoxGeometry(1, 1, 1);
const amRand = TYPES.filter((t) => !NUR_LANDSTRASSE.has(t));
for (const t of amRand) ok(muster.has(sc.artAnlegen(t, form).mesh.material), `${t}: ein Stoff am Rand ohne Muster beim Laden (main/aufwaermen.js)`);
for (const [, wo] of muster) ok(wo.test(aufwaermen), `main/aufwaermen.js: das Muster ${wo} fehlt, sein Stoff zeichnet erst unterwegs zum ersten Mal`);

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log(`Szenerie: ${km.toFixed(0)} km, ${schilder} Kilometerschilder, ${stand.length} Baustellen; ${sc.texCache.size} Texturen im Zwischenspeicher, keine freigegeben, die ein Stück zeigt; ${b10.schluessel} Schlüssel in den Vorräten (nach der zweiten Baustelle ${b2.schluessel})`);

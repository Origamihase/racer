// Prüfstand Tiefe: Was knapp vor einer anderen Fläche liegt, bleibt auch aus der Ferne davor. Die Grafikkarte merkt sich die Tiefe mit 24 Bit, und die
// trennen auf der Entfernung D nur noch D² / (Beginn des Bilds · 2^24) Meter. Gemessen auf der Adreno des Laptops (31.12.2026): In Portland verlor das
// Riesenplakat an der Hauswand ab 180 m immer wieder ein Stück, es lag 15 mm vor seiner dunklen Platte, und in Solingen, Graz und Wilhelmshaven
// sprangen Gardinen und Rollos ab 100 m vor die Scheibe und zurück, sie lagen 4 mm davor. buendig-test sucht zwei Flächen in derselben Ebene, hier
// geht es um die knapp voreinander. Geprüft ohne Bild:
//   1. Beim Fahren beginnt das Bild 0,5 m vor der Kamera, im Cockpit und in der Drohne. In den Szenen bleiben es 0,25 m: Bei Ed Debbie’s und an Kasse 2
//      steht jemand näher. Nach dem Einrichten einer Szene (merkeKamera) und nach einer neuen Fenstergröße (fitFov) gilt wieder, was vorher galt.
//   2. Jedes Haus und jedes Wahrzeichen: Wie viele Bildpunkte zweier Flächen im Bild (1080 Zeilen) die Plätze tauschen können, nah bis 260 m, die
//      Fernform bis 500 m. Aus dieser Entfernung schaut man die Straße entlang fast nur auf Seitenwände, die Front daneben steht flach im Bild und
//      behält ihren Abstand. Was gedreht in der zweiten Reihe, am Ufer oder in der Vorstadt steht, zeigt sich von allen Seiten. Glänzende Flächen vor
//      einer matten zählen nicht, die zieht citycore.js (FRONT) um feste Tiefenstufen vor.
//   node tools/tiefe-test.mjs [Name]
import { PerspectiveCamera } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { flaechen } from './lib/ebenen.mjs';
import { buendig } from './lib/buendig.mjs';

installDom();
globalThis.window ??= {};
Object.assign(globalThis.window, { innerWidth: 1920, innerHeight: 1080 });
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { NAH, fitFov, merkeKamera, setFov } = await import('../src/main/kameras.js');
const { setSceneContext } = await import('../src/scenes/context.js');

let fehler = 0; // (einzeln: Die Suche nach Glück findet den Zähler am Namen, lib/abschnitte.mjs)
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };
const nur = process.argv[2];

// 1. Beginn des Bilds
{
  const camera = new PerspectiveCamera(58, 16 / 9, 0.25, 3200);
  setSceneContext({ camera, renderer: { getSize: (v) => v.set(1920, 1080) } });
  const beginn = () => camera.projectionMatrix.elements[14] / (camera.projectionMatrix.elements[10] - 1); // aus dem, was die Karte bekommt
  const nah = (soll, wann) => ok(Math.abs(beginn() - soll) < 1e-3, `Das Bild beginnt ${wann} bei ${beginn().toFixed(3)} m statt ${soll} m`);
  ok(NAH.fahrt === 0.5 && NAH.szene === 0.25, `Beginn des Bilds: Fahrt ${NAH.fahrt} m, Szene ${NAH.szene} m`);
  setFov(58, undefined, NAH.fahrt);
  nah(0.5, 'beim Fahren');
  const zurueck = merkeKamera();
  setFov(44);
  nah(0.25, 'in einer Szene');
  zurueck();
  nah(0.5, 'nach dem Einrichten einer Szene');
  fitFov();
  nah(0.5, 'nach einer neuen Fenstergröße');
}

// 2. Häuser und Wahrzeichen
const BILDPUNKT = (2 * Math.tan((29 * Math.PI) / 180)) / 1080; // Kante eines Bildpunkts je Meter Entfernung
const FORMEN = { nah: [40, 260], fern: [260, 500], bauwerk: [260, 350] };
const GRENZE = 30; // Bildpunkte je Haus und Form
// Wahrzeichen stehen am Platz, die Zeile davor verdeckt ihre Seitenwände bis kurz vor dem Ziel: Am Gerät sprangen in Palermo, Bocholt und Bamberg
// höchstens 40 Punkte, für das ganze Haus gerechnet sind es dort 200 bis 500. Hier fällt nur auf, was eine große Wand betrifft (Gera hatte 2.900)
const GRENZE_BAUWERK = 1000;
const richtung = (grad) => [Math.sin((grad * Math.PI) / 180), 0.02, Math.cos((grad * Math.PI) / 180)]; // zum Auge, 0 von vorn, 90 von rechts
const STRASSE = [86, 274].map(richtung);
const RUNDUM = [0, 45, 90, 135, 180, 225, 270, 315].map(richtung);
const GEDREHT = /^(hinter[A-Z]|ufer|hoch[A-Z]|scheibe|turm[A-Z]|zeile|punkt|platte)/; // (gezählt in den Plänen aller 427 Orte)
/** Bildpunkte, die in den Dreiecken tris springen können: { px, wo }, wenn das Bild bei beginn (m) anfängt. */
function springt(tris, form, beginn, blicke) {
  const [ab, bis] = FORMEN[form];
  let [px, wo, groesste] = [0, '', 0];
  const tol = (bis * bis) / (beginn * 2 ** 24);
  for (const g of [0, 1]) {
    for (const e of buendig(tris.filter((t) => t.g === g), { von: 0.0004, tol, blicke })) {
      const d = Math.abs([0, 1, 2].reduce((s, k) => s + (e.p[1][0][k] - e.p[0][0][k]) * e.n[k], 0));
      let [n, weit] = [0, 0];
      for (const r of blicke) {
        const c = r.reduce((s, v, k) => s + v * e.n[k], 0); // schräg gesehen ist die Fläche schmaler und der Abstand in der Tiefe größer
        if (c < 0.1) continue;
        const w = Math.max(ab, Math.sqrt((d / c) * beginn * 2 ** 24)); // ab hier können sie die Plätze tauschen
        const m = (e.a * c) / (w * BILDPUNKT) ** 2;
        if (w < bis && m > n) [n, weit] = [m, w];
      }
      if (n < 1.5) continue; // (kleiner als zwei Bildpunkte sieht es niemand)
      px += n;
      if (n > groesste) [groesste, wo] = [n, `${e.m.map((v) => v.toFixed(2)).join('/')}, ${(d * 1000).toFixed(0)} mm voreinander, ab ${weit.toFixed(0)} m`];
    }
  }
  return { px, wo };
}

// Gegenprobe: das Plakat von Portland, wie es war (15 mm vor der Platte), und eine Gardine 4 mm vor der Scheibe
for (const [text, a, b, mass, beginn, soll] of [
  ['Plakat 15 mm, Bild ab 0,25 m', 0, 0.015, 5, 0.25, true], ['Plakat 15 mm, Bild ab 0,5 m', 0, 0.015, 5, 0.5, false],
  ['Gardine 4 mm', 0.012, 0.016, 1.2, 0.5, true], ['Gardine 12 mm', 0.012, 0.024, 1.2, 0.5, false],
]) {
  const h = new Bau({ lod: 0 });
  h.G.rect(0, 0, a, mass, mass, 0x203040).rect(0, 0, b, mass, mass, 0xc0a080);
  ok(springt(flaechen({ gloss: h.G.geometry() }), 'nah', beginn, RUNDUM).px > GRENZE === soll, `Gegenprobe ${text}: ${springt(flaechen({ gloss: h.G.geometry() }), 'nah', beginn, RUNDUM).px.toFixed(0)} Bildpunkte`);
}

const kit = createCityKit(W);
let [haeuser, schlimm] = [0, []];
for (const teil of [kit.town, kit.landmarks]) for (const name of teil.list()) {
  if (nur && name !== nur) continue;
  haeuser++;
  const grenze = teil === kit.landmarks ? GRENZE_BAUWERK : GRENZE;
  for (const form of ['nah', 'fern']) {
    const { px, wo } = springt(flaechen(teil.geo(name, form === 'fern')), form === 'fern' && teil === kit.landmarks ? 'bauwerk' : form, NAH.fahrt, GEDREHT.test(name) ? RUNDUM : STRASSE);
    if (grenze === GRENZE) schlimm.push([px, `${name} ${form}`]);
    ok(px <= grenze, `${name} (${form}): ${px.toFixed(0)} Bildpunkte können springen, am meisten bei ${wo}`);
    if (nur) console.log(name, form, px.toFixed(1), wo);
  }
}
ok(haeuser, `Ein Haus oder Wahrzeichen „${nur}“ gibt es nicht`);
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
schlimm.sort((a, b) => b[0] - a[0]);
console.log(`Tiefe: ${geprueft} Prüfungen grün, ${haeuser} Häuser und Wahrzeichen nah und fern, am knappsten ${schlimm.slice(0, 3).map(([px, n]) => `${n} (${px.toFixed(0)} Bildpunkte)`).join(', ')}`);

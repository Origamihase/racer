// Prüfstand Tiefe: Was knapp vor einer anderen Fläche liegt, bleibt auch aus der Ferne davor. Die Grafikkarte merkt sich die Tiefe mit 24 Bit, und die
// trennen auf der Entfernung D nur noch D² / (Beginn des Bilds · 2^24) Meter. Gemessen auf der Adreno des Laptops (31.12.2026): In Portland verlor das
// Riesenplakat an der Hauswand ab 180 m immer wieder ein Stück, es lag 15 mm vor seiner dunklen Platte, und in Solingen, Graz und Wilhelmshaven
// sprangen Gardinen und Rollos ab 100 m vor die Scheibe und zurück, sie lagen 4 mm davor. buendig-test sucht zwei Flächen in derselben Ebene, hier
// geht es um die knapp voreinander. Geprüft ohne Bild:
//   1. Beim Fahren richtet sich der Beginn des Bilds nach dem freien Platz (bildbeginn-test), bei freier Fahrt 1 m vor der Kamera. Damit rechnet hier alles
//      Weitere. Im Abspann sind es 0,5 m, in den Szenen 0,25 m: Bei Ed Debbie’s und an Kasse 2 steht jemand näher. Nach dem Einrichten einer Szene
//      (merkeKamera) und nach einer neuen Fenstergröße (fitFov) gilt wieder, was vorher galt.
//   2. Jedes Haus und jedes Wahrzeichen: Wie viele Bildpunkte zweier Flächen im Bild (1080 Zeilen) die Plätze tauschen können, nah bis 260 m, die
//      Fernform bis 500 m. Aus dieser Entfernung schaut man die Straße entlang fast nur auf Seitenwände, die Front daneben steht flach im Bild und
//      behält ihren Abstand. Was gedreht in der zweiten Reihe, am Ufer oder in der Vorstadt steht, zeigt sich von allen Seiten. Glänzende Flächen vor
//      einer matten zählen nicht, die zieht citycore.js (FRONT) um feste Tiefenstufen vor.
//   3. Eine Stufe wächst mit dem Quadrat der Entfernung, und irgendwann schiebt dieser Vorzug das Glas auch vor das, was davor steht: In New York und
//      Chicago sprangen die Pfeiler der Hochhäuser zwischen 350 und 760 m, 418 von 5.210 Proben auf der Adreno (31.12.2026). In jeder Fernform bleibt
//      eine matte Fläche vor dem Glas bis in den Dunst (1.300 m) davor.
//   4. Was vom Anfang des Orts an zu sehen ist (META.far), hat auch Glas vor Glas bis in den Dunst genug Abstand: In Frankfurt sprangen am Dreiecksturm
//      aus 1.100 m die Fensterbänder vor die grünen Gärten, 9 von 189 Proben auf der Adreno (#680, 01.01.2027).
//   5. Ebenso matte Flächen untereinander: In Leuna standen die roten Ringe des Schornsteins 5 cm vor dem weißen Mantel und sprangen zwischen 470
//      und 1.100 m, 69 von 336 Proben (#680, 01.01.2027). Am Mantel selbst darf deshalb gar nichts knapp vor etwas anderem liegen.
//   6. Auch alles andere neben der Straße: Sachen und Dorfhäuser am Rand der Landstraßen, Rasthof und Ladepark, Brunnen, Terminal und die
//      SkylineTV-LIVE-Stadt. Die Bildschirme der Lade- und Zapfsäulen lagen 2 mm voreinander, das reichte nur bis 130 m (02.01.2027).
//   node tools/tiefe-test.mjs [Name]
import { PerspectiveCamera } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { flaechen } from './lib/ebenen.mjs';
import { BILDPUNKT, schnitt, tauscht } from './lib/buendig.mjs';
import { bauteile, strassenrand } from './lib/strassenrand.mjs';

installDom();
globalThis.window ??= {};
Object.assign(globalThis.window, { innerWidth: 1920, innerHeight: 1080 });
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau, FRONT, GLAS_FERN } = await import('../src/world/kit/citycore.js');
const { META } = await import('../src/world/kit/wahrzeichen-liste.js');
const { NAH, fitFov, merkeKamera, setFov } = await import('../src/main/kameras.js');
const { setSceneContext } = await import('../src/scenes/context.js');
const { BEGINN } = await import('../src/camera/bildbeginn.js');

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
  nah(0.5, 'im Abspann');
  const zurueck = merkeKamera();
  setFov(44);
  nah(0.25, 'in einer Szene');
  zurueck();
  nah(0.5, 'nach dem Einrichten einer Szene');
  fitFov();
  nah(0.5, 'nach einer neuen Fenstergröße');
}

// 2. Häuser und Wahrzeichen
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
  const je = [0, 1].map((g) => tauscht(tris.filter((t) => t.g === g), { ab, bis, beginn, blicke }));
  return { px: je[0].px + je[1].px, wo: je[je[1].groesste > je[0].groesste ? 1 : 0].wo };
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

// 3. Glas, das sich vor eine matte Fläche schiebt
const DUNST = 1300; // dahinter ist alles im Dunst (die Welt endet bei 1550 m)
const GRENZE_GLAS = 300; // Bildpunkte je Haus: die Pfeiler eines Sockels, den die Zeile davor verdeckt, haben 120
const GRENZE_GLAS_BAUWERK = 700;
/** Bildpunkte, an denen in der Fernform (ab 260 m) das Glas vor eine matte Fläche davor rückt: { px, wo }. */
function glasVorn(tris, stufen) {
  const steht = tris.filter((t) => t.g < 2 && Math.abs(t.n[1]) < 0.3);
  const matt = steht.filter((t) => !t.g);
  let [px, wo, groesste] = [0, '', 0];
  const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const { n, p } of steht.filter((t) => t.g)) {
    const l = Math.hypot(n[0], n[2]);
    const u = [n[2] / l, 0, -n[0] / l];
    const v = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]];
    const eben = (e) => [mal(e, u), mal(e, v)];
    const glas = p.map(eben);
    for (const m of matt) {
      if (mal(m.n, n) < 0.9995) continue;
      const d = mal(n, m.p[0]) - mal(n, p[0]);
      if (d < 0.01 || d > 1.5) continue; // (weiter vorn ist es ein anderer Bauteil)
      const ab = Math.max(260, Math.sqrt((d * BEGINN.frei * 2 ** 24) / stufen));
      if (ab > DUNST) continue;
      const teil = (schnitt(glas, m.p.map(eben))?.a ?? 0) / (ab * BILDPUNKT) ** 2;
      px += teil;
      if (teil > groesste) [groesste, wo] = [teil, `${p[0].map((e) => e.toFixed(1)).join('/')}, ${(d * 100).toFixed(1)} cm vor dem Glas, ab ${ab.toFixed(0)} m`];
    }
  }
  return { px, wo };
}
// Matt vor Matt in der Ferne: Innsbruck und Hannover haben rund 210 Bildpunkte, auf dem Gerät sieht man dort zwischen den Häusern so gut wie nichts
const GRENZE_MATT = 220;
const VORZUG = -FRONT.polygonOffsetUnits;
// Gegenprobe: ein Pfeiler vor einer 40 m hohen Glaswand, 22 cm davor (so stand er) und so weit wie jetzt
for (const [text, vor, stufen, soll] of [['22 cm, sechs Stufen', 0.22, 6, true], ['GLAS_FERN', GLAS_FERN, VORZUG, false]]) {
  const h = new Bau({ lod: 1 });
  h.G.rect(0, 0, 0.08, 20, 40, 0x203040);
  for (let x = -8; x <= 8; x += 4) h.T.rect(x, 0, 0.08 + vor, 1, 40, 0xc0a080);
  const { px } = glasVorn(flaechen({ gloss: h.G.geometry(), tint: h.T.geometry() }), stufen);
  ok(px > GRENZE_GLAS === soll, `Gegenprobe Pfeiler ${text}: ${px.toFixed(0)} Bildpunkte`);
}

const kit = createCityKit(W);
let [haeuser, schlimm, glasig, weite] = [0, [], [], 0];
for (const teil of [kit.town, kit.landmarks]) for (const name of teil.list()) {
  if (nur && name !== nur) continue;
  haeuser++;
  const grenze = teil === kit.landmarks ? GRENZE_BAUWERK : GRENZE;
  const { px: vorn, wo: stelle } = glasVorn(flaechen(teil.geo(name, true)), VORZUG);
  glasig.push([vorn, name]);
  ok(vorn <= (teil === kit.landmarks ? GRENZE_GLAS_BAUWERK : GRENZE_GLAS), `${name} (fern): Auf ${vorn.toFixed(0)} Bildpunkten rückt das Glas vor eine Fläche davor, am meisten bei ${stelle}`);
  if (teil === kit.landmarks && META[name]?.far) {
    weite++;
    for (const [g, hoechstens, was] of [[1, GRENZE, 'Glas vor Glas'], [0, GRENZE_MATT, 'eine matte Fläche vor der anderen']]) {
      const { px, wo } = tauscht(flaechen(teil.geo(name, true)).filter((t) => t.g === g), { ab: 350, bis: DUNST, beginn: BEGINN.frei, blicke: STRASSE });
      ok(px <= hoechstens, `${name} (fern): Auf ${px.toFixed(0)} Bildpunkten kann ${was} springen, am meisten bei ${wo}`);
    }
  }
  for (const form of ['nah', 'fern']) {
    const { px, wo } = springt(flaechen(teil.geo(name, form === 'fern')), form === 'fern' && teil === kit.landmarks ? 'bauwerk' : form, BEGINN.frei, GEDREHT.test(name) ? RUNDUM : STRASSE);
    if (grenze === GRENZE) schlimm.push([px, `${name} ${form}`]);
    ok(px <= grenze, `${name} (${form}): ${px.toFixed(0)} Bildpunkte können springen, am meisten bei ${wo}`);
    if (nur) console.log(name, form, px.toFixed(1), wo);
  }
}
// 5. Der Schornstein in Leuna (x −70, z −64, 110 m hoch): ein Mantel, oben drei rote Ringe, aus keiner Richtung etwas knapp davor
if (!nur || nur === 'chemiepark') for (const fern of [false, true]) {
  const geo = kit.landmarks.geo('chemiepark', fern);
  const mantel = flaechen(geo).filter((t) => !t.g && Math.abs(t.n[1]) < 0.1 && t.p.every(([x, , z]) => Math.abs(x + 70) < 4.4 && Math.abs(z + 64) < 4.4));
  const { px, wo } = tauscht(mantel, { ab: 350, bis: DUNST, beginn: NAH.szene, blicke: RUNDUM });
  ok(mantel.length >= 36 && px === 0, `Schornstein in Leuna (${fern ? 'fern' : 'nah'}): ${mantel.length} Dreiecke, ${px.toFixed(0)} Bildpunkte können springen, am meisten bei ${wo}`);
  const ringe = [...new Set(mantel.map((t) => [Math.min(...t.p.map((p) => p[1])), Math.max(...t.p.map((p) => p[1]))].map((y) => y.toFixed(0)).join('–')))];
  ok(['86–90', '96–100', '106–110'].every((r) => ringe.includes(r)), `Schornstein in Leuna (${fern ? 'fern' : 'nah'}): Abschnitte ${ringe.join(', ')} m`);
}

// 6. Was sonst neben der Straße steht. Am Rand der Landstraßen wechselt die Form bei 120 und 300 m (FORMEN.bild in rowcull.js)
FORMEN.rand0 = [20, 120];
FORMEN.rand1 = [120, 300];
FORMEN.rand2 = [300, 500];
const zahl = { rand: 0, teile: 0 };
for (const [was, liste] of [['rand', strassenrand(nur)], ['teile', bauteile(kit, nur)]]) for await (const { name, form, fern, tris } of liste) {
  zahl[was]++;
  const { px, wo } = springt(tris, form === undefined ? (fern ? 'fern' : 'nah') : `rand${form}`, BEGINN.frei, RUNDUM);
  ok(px <= GRENZE, `${name} (Form ${form ?? (fern ? 'fern' : 'nah')}): ${px.toFixed(0)} Bildpunkte können springen, am meisten bei ${wo}`);
  if (nur) console.log(name, 'Form', form ?? (fern ? 'fern' : 'nah'), px.toFixed(0), 'Bildpunkte', wo);
}
ok(nur || (zahl.rand > 400 && zahl.teile > 1300), `Nur ${zahl.rand} Formen am Straßenrand und ${zahl.teile} Bauteile geprüft`);
ok(haeuser + zahl.rand + zahl.teile, `„${nur}“ gibt es weder als Haus oder Wahrzeichen noch als Bauteil`);
ok(nur || weite > 60, `Nur ${weite} Wahrzeichen sind vom Anfang des Orts an zu sehen`);
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
for (const L of [schlimm, glasig]) L.sort((a, b) => b[0] - a[0]);
console.log(`Tiefe: ${geprueft} Prüfungen grün, ${haeuser} Häuser und Wahrzeichen nah und fern, ${zahl.rand} Formen am Straßenrand und ${zahl.teile} Bauteile, am knappsten ${schlimm.slice(0, 3).map(([px, n]) => `${n} (${px.toFixed(0)} Bildpunkte)`).join(', ')}, hinter dem Glas ${glasig.slice(0, 3).map(([px, n]) => `${n} (${px.toFixed(0)})`).join(', ')}`);

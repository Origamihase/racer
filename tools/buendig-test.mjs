// Prüfstand bündige Flächen: An keinem Wahrzeichen und keinem Haus liegen zwei verschiedene Flächen sichtbar in derselben Ebene. Welche vorn liegt,
// entscheidet dort die Rundung, und die ändert sich mit jedem Meter der Fahrt: Die Stelle flimmert. ortsbau-test zählt Bildpunkte aus einem Blick
// und übersah schmale Streifen und alles, was man nur aus der Drohne sieht. Hier wird ohne Bild gerechnet (tools/lib/buendig.mjs), für alle
// Wahrzeichen in Nah- und Fernform. Gefunden am 30.12.2026: die Deckplatten aller Bögen und die Plattformen aller offenen Türme, zusammen an 60 Orten.
// Seit dem 1.1.2027 auch alle Häuser (#680), dort zusätzlich von unten gesehen und mit Flächen aus verschiedenem Stoff: In Malmö sprangen am Gerät
// 87 Bildpunkte unter einem Hotelvordach. Seine Unterseite und die des Fensterrahmens daneben waren gleich hoch und fast gleich hell, nur glänzt
// der Rahmen. So eine Stelle sah bis dahin kein Prüfstand.
//   node tools/buendig-test.mjs [Name]
import { installDom } from './lib/fakedom.mjs';
import { flaechen } from './lib/ebenen.mjs';
import { buendig } from './lib/buendig.mjs';
import { bauteile, strassenrand } from './lib/strassenrand.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');

const GRENZE = 0.06; // m² je Wahrzeichen und Form; darunter sind es Ecken von wenigen Zentimetern
// An diesen Orten sind es viele solcher Ecken, keine größer als eine Hand (durchgesehen am 2.1.2027). In Gmund lagen die Stützen der Kaminhaube auf
// 0,064 m² in der Ebene des Kamins (#680), das soll überall sonst auffallen
const GRENZE_ECKEN = 0.35;
const ECKEN = new Set(['Graz', 'Bocholt', 'Palermo', 'Warschau', 'Koblenz', 'Gelnhausen', 'Vatikanstadt', 'Arnhem', 'Danzig', 'Basel', 'Kleve'].map((o) => 'platz-' + o).concat('containerCrane').flatMap((n) => [n + ' nah', n + ' fern'])
  .concat('platz-Bischofsheim in der Rhön nah', 'platz-Paderborn nah', 'platz-Berlin fern'));
const GRENZE_HAUS = 0.05; // (am Hotel waren es 0,17 m²)
// Blicke auf ein Haus: von vorn und den Seiten, dazu von der Straße unter Vordächer und Balkone. Häuser am Ufer und im Hintergrund sieht man auch
// von hinten
const UNTEN = [[0, -0.3, 0.95], [0.67, -0.3, 0.67], [-0.67, -0.3, 0.67], [0.95, -0.3, 0], [-0.95, -0.3, 0]];
const VORN = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0.6, 0.25, 0.76], [-0.6, 0.25, 0.76], ...UNTEN];
const RUNDUM = [...VORN, [0, 0, -1], [0.7, 0.02, -0.7], [-0.7, 0.02, -0.7]];
const RUNDUM_ZU_SEHEN = /^(hinter[A-Z]|ufer|hoch[A-Z]|scheibe|turm[A-Z]|zeile|punkt|platte)/;
let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 30) console.error('FEHLER: ' + text); } };
const summe = (l) => l.reduce((s, e) => s + e.a, 0);

// Gegenprobe: ein Kasten mit einer Platte genau auf der Höhe seiner Oberkante fällt auf, 2 cm tiefer nicht; ebenso ein Feld in der Wand
for (const [tiefer, soll] of [[0, true], [0.02, false]]) {
  const b = new Bau({ lod: 0 });
  b.F.box(0, 0, 0, 4, 3, 4, 0xc0a080);
  b.F.box(0, 2.5 - tiefer, 0, 5, 0.5, 5, 0x405060);
  b.F.rect(0, 1, 2 - tiefer, 1, 1, 0x203040);
  const l = buendig(flaechen({ fixed: b.F.geometry() }));
  ok(l.some((e) => e.n[1] > 0.9) === soll, `Gegenprobe Deckplatte ${tiefer} m tiefer: ${l.length} Stellen`);
  ok(l.some((e) => e.n[2] > 0.9) === soll, `Gegenprobe Feld in der Wand ${tiefer} m tiefer: ${l.length} Stellen`);
}

// Gegenprobe (Codex, 30.12.2026): zwei verschieden gefärbte Dreiecke auf einem flach nach rechts geneigten Dach. Fläche und Mitte stimmen, sonst
// bliebe eine zu große Stelle unter der Grenze
for (const y of [0, 10]) for (const s of [-1, 1]) {
  const b = new Bau({ lod: 0 });
  const [q, t] = [Math.sqrt(0.84), y - 0.4];
  const p = s > 0 ? [[0, y, 0], [q, t, 0], [0, y, -0.8]] : [[0, y, -0.8], [-q, t, 0], [0, y, 0]];
  for (const farbe of [0xc0a080, 0x405060]) b.F.tri(...p, farbe);
  const l = buendig(flaechen({ fixed: b.F.geometry() }));
  const m = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
  ok(Math.abs(summe(l) - 0.4) < 0.001 && Math.hypot(...l[0].m.map((v, k) => v - m[k])) < 0.001, `Gegenprobe schräges Dach: ${summe(l).toFixed(3)} m² bei ${l[0]?.m.map((v) => v.toFixed(2))}`);
}

// Gegenprobe: ein Vordach, gleich hell wie der glänzende Rahmen daneben. Nur mit stoff und von unten fällt es auf, 4 cm tiefer nicht
for (const [tiefer, stoff, blicke, soll] of [[0, true, VORN, true], [0, false, VORN, false], [0, true, VORN.slice(0, 5), false], [0.04, true, VORN, false]]) {
  const b = new Bau({ lod: 0 });
  b.F.box(0, 3.6 - tiefer, 0.5, 5, 0.3, 1, 0xd0d0d0);
  b.G.box(1, 3.6, 0.1, 1.7, 0.11, 0.2, 0xd0d0d0);
  const l = buendig(flaechen({ fixed: b.F.geometry(), gloss: b.G.geometry() }), { stoff, blicke });
  ok((summe(l) > GRENZE_HAUS) === soll, `Gegenprobe Vordach ${tiefer} m tiefer, stoff ${stoff}, ${blicke.length} Blicke: ${summe(l).toFixed(3)} m²`);
}

const kit = createCityKit(W);
const nur = process.argv[2];
const namen = kit.landmarks.list().filter((name) => !nur || name === nur);
const haeuser = kit.town.list().filter((name) => !nur || name === nur);
for (const name of namen) {
  for (const fern of [false, true]) {
    const l = buendig(flaechen(kit.landmarks.geo(name, fern)));
    const a = summe(l);
    const wo = l.slice(0, 3).map((e) => `${e.m.map((v) => v.toFixed(2)).join('/')} (${e.a.toFixed(2)} m²)`).join(', ');
    ok(a <= (ECKEN.has(name + (fern ? ' fern' : ' nah')) ? GRENZE_ECKEN : GRENZE), `${name} (${fern ? 'fern' : 'nah'}): ${a.toFixed(3)} m² verschieden gefärbt in derselben Ebene, zum Beispiel bei ${wo}`);
    if (nur) console.log(name, fern ? 'fern' : 'nah', a.toFixed(3), 'm²', wo);
  }
}
// Häuser in der Nahform: Fern fehlen Rahmen und Vordächer
for (const name of haeuser) {
  const l = buendig(flaechen(kit.town.geo(name, false)), { stoff: true, blicke: RUNDUM_ZU_SEHEN.test(name) ? RUNDUM : VORN }).filter((e) => e.m[1] > 0.1 || e.n[1] > 0); // (was unten auf der Erde steht, sieht niemand)
  const a = summe(l);
  const wo = l.slice(0, 3).map((e) => `${e.m.map((v) => v.toFixed(2)).join('/')} (${e.a.toFixed(2)} m²)`).join(', ');
  ok(a <= GRENZE_HAUS, `${name}: ${a.toFixed(2)} m² in derselben Ebene, zum Beispiel bei ${wo}`);
  if (nur) console.log(name, a.toFixed(3), 'm²', wo);
}
// Was am Rand der Landstraßen steht (#680): Hochsitz, Bank, Heustadel und die Häuser der Dörfer, jede ihrer Formen für sich. Am Hochsitz flimmerten am
// Gerät die Ecken der Kanzel, 0,79 m² in der Rechnung. Dazu Straße, Rasthof, Brunnen, Terminal und SkylineTV-LIVE-Stadt
const RAND = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 0, -1], [0.6, 0.25, 0.76], [-0.6, 0.25, 0.76], [0.6, 0.25, -0.76], [-0.6, 0.25, -0.76]];
const GRENZE_RAND = 0.2; // (am Heustadel treffen sich Wand und Eckpfosten auf 0,13 m², fast im selben Holzton)
const GRENZE_TEIL = 0.3; // (am Bogen der Hochbahn liegen Träger und Joch auf 0,27 m² gleich hoch, im selben Stahl)
const zahl = { rand: 0, teile: 0 };
for (const [was, liste, grenze] of [['rand', strassenrand(nur), GRENZE_RAND], ['teile', bauteile(kit, nur), GRENZE_TEIL]]) for await (const { name, form, fern, tris } of liste) {
  zahl[was]++;
  const l = buendig(tris, { blicke: RAND });
  const a = summe(l);
  const wie = form ?? (fern ? 'fern' : 'nah');
  const wo = l.slice(0, 3).map((e) => `${e.m.map((v) => v.toFixed(2)).join('/')} (${e.a.toFixed(2)} m²)`).join(', ');
  ok(a <= grenze, `${name} (Form ${wie}): ${a.toFixed(2)} m² in derselben Ebene, zum Beispiel bei ${wo}`);
  if (nur) console.log(name, 'Form', wie, a.toFixed(3), 'm²', wo);
}
ok(namen.length + haeuser.length + zahl.rand + zahl.teile, `„${nur}“ gibt es weder als Wahrzeichen noch als Haus oder Bauteil`);
ok(nur || (zahl.rand > 400 && zahl.teile > 1300), `Nur ${zahl.rand} Formen am Straßenrand und ${zahl.teile} Bauteile geprüft`);
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Bündige Flächen: ${geprueft} Prüfungen grün, ${namen.length} Wahrzeichen nah und fern, ${haeuser.length} Häuser nah, ${zahl.rand} Formen am Straßenrand und ${zahl.teile} Bauteile`);

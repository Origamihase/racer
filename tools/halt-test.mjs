// Prüfstand Halt: Kein Teil eines Wahrzeichens, Hauses, Bausteins oder Feldstücks hängt frei in der Luft, auch nicht um eine Handbreit.
// Gefunden am 31.12.2026 (Code-Audit 11, Runde 84): Am Turm in Heide schwebten die goldenen Kugeln 25 cm über ihren Spitzen, am Rheinturm die Lichter
// der Uhr bis zu 63 cm vor dem Schaft, an allen Hochhäusern stand die Drehtür 24 cm vor der Fassade, und das Dach der Gaslaterne war halb so breit wie die
// Laterne. ortsbau-stuecke-test (Raster) und durchsicht-test (Hüllen) suchen nach ganzen Teilen, die weit weg von allem hängen, und sahen davon nichts.
// Am 1.1.2027 kam dazu, was auf Feld und Weide steht: Blüten der Sonnenblumen schwebten 7 cm neben ihrem Stängel, Weidetore hingen an nichts.
//   node tools/halt-test.mjs [Name]
import { installDom } from './lib/fakedom.mjs';
import { flaechen } from './lib/ebenen.mjs';
import { haltlos } from './lib/halt.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { WALD, DORF, pflanzGeo } = await import('../src/world/xxl/pflanzen.js');
const { DINGE } = await import('../src/world/xxl/umland-hof.js');

const LUFT = 0.11; // m: So weit darf ein Teil von seinem Nachbarn weg sein
// Hier ist etwas mehr Luft richtig: der Heiligenschein des Erzengels, die Gärten hinter der Glashaut, ebene Scheiben vor einer runden Wand
const WEITER = { michel: 0.2, ffmSkyline: 0.18, stadion: 0.145 };
// Diese hängen in Teilen an einem anderen Baustein: die Pferde am Karussell, die Drähte zwischen ihren Masten, die Lichter der Serverfarm an der Halle
const TEIL = /^(carouselRide|stromleitung|msSfLicht\d)$/;
// Und so viele Teile hält jemand, der erst im Ort dazukommt: der Opa die Angel
const GEHALTEN = { msAngler: 1 };

let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };

// Gegenprobe: ein Sockel und darauf oder daneben ein zweites Teil
const STEIN = 0xc0a080;
const bau = (fn) => {
  const b = new Bau({ lod: 0 });
  b.F.box(0, 0, 0, 2, 3, 2, STEIN);
  fn(b.F);
  return haltlos(flaechen({ fixed: b.F.geometry() }), { luft: LUFT }).length;
};
for (const [was, fn, soll] of [
  ['20 cm über dem Sockel', (F) => F.box(0, 3.2, 0, 1, 1, 1, STEIN), 1],
  ['5 cm über dem Sockel', (F) => F.box(0, 3.05, 0, 1, 1, 1, STEIN), 0],
  ['im Sockel', (F) => F.box(0, 2.5, 0, 1, 1, 1, STEIN), 0],
  // (seine Hülle schließt die des Masts ein)
  ['ein Ring 40 cm um den Mast', (F) => { F.cyl(0, 3, 0, 0.1, 0.1, 4, STEIN); F.torus(0, 5, 0, 0.55, 0.05, STEIN); }, 1],
  ['ein Ring mit Speiche', (F) => { F.cyl(0, 3, 0, 0.1, 0.1, 4, STEIN); F.torus(0, 5, 0, 0.55, 0.05, STEIN); F.rod([0, 5, 0], [0.55, 5, 0], 0.02, STEIN); }, 0],
  // (zwei Teile, die sich aneinander festhalten, schweben zusammen)
  ['Schild samt Kette', (F) => { F.box(3, 3, 0, 1, 0.5, 0.1, STEIN); F.rod([3, 3.5, 0], [3, 4, 0], 0.02, STEIN); }, 1],
  ['Schild an Kette und Arm', (F) => { F.box(3, 3, 0, 1, 0.5, 0.1, STEIN); F.rod([3, 3.5, 0], [3, 4, 0], 0.02, STEIN); F.box(1.6, 4, 0, 3.2, 0.1, 0.1, STEIN); F.box(0, 3, 0, 0.1, 1, 0.1, STEIN); }, 0],
  ['ein Stab quer durch den Sockel', (F) => F.rod([-3, 1.5, 0], [3, 1.5, 0], 0.05, STEIN), 0],
]) ok(bau(fn) === soll, `Gegenprobe ${was}: ${bau(fn)} statt ${soll} Teile ohne Halt`);

const kit = createCityKit(W);
const nur = process.argv[2];
let n = 0;
const unbenutzt = new Set([...Object.keys(WEITER), ...Object.keys(GEHALTEN)]);
// (das Terminal hat eigene Ausnahmen in ortsbau-stuecke-test)
for (const art of ['landmarks', 'town', 'street', 'rest', 'fountains', 'people', 'modellstadt']) for (const name of kit[art].list()) {
  // von den Hausvarianten die Grundform jedes Stils
  if (nur ? name !== nur : TEIL.test(name) || (name.includes('@') && !/@[a-z0-9]+(-gross)?$/.test(name))) continue;
  const geos = kit[art].geo(name, false);
  if (!geos) continue;
  n++;
  const tris = flaechen(geos);
  let lose = haltlos(tris, { luft: LUFT });
  if (lose.length && (WEITER[name] || GEHALTEN[name])) {
    unbenutzt.delete(name);
    if (WEITER[name]) lose = haltlos(tris, { luft: WEITER[name] });
  }
  const darf = GEHALTEN[name] ?? 0;
  ok(lose.length <= darf, `${name}: ${lose.length} Teile hängen in der Luft, das größte ${lose[0]?.gross.toFixed(2)} m bei ${lose[0]?.lo.map((v, k) => ((v + lose[0].hi[k]) / 2).toFixed(1)).join('/')} m`);
  if (nur) console.log(name, lose.map(({ gross, lo, hi }) => `${gross.toFixed(2)} m bei ${lo.map((v, k) => ((v + hi[k]) / 2).toFixed(2)).join('/')}`).join(', ') || 'alles hält');
}
// Was auf dem Feld, auf der Weide und im Wald steht, in der feinsten Form. Hier ist alles dünner, darum gilt die halbe Luft
const FELD = 0.05;
// Die hinteren Ähren und Blüten stehen ohne Stiel im Feldblock, der dort schon so hoch ist. Am Holzstapel zeigt jeder Stamm der Straße nur seine Schnittfläche
const OHNE_STIEL = new Set(['halme', 'tulpe', 'bluete', 'polter']);
const dorf = new Set(DORF);
for (const name of WALD) {
  if (dorf.has(name) || (nur && name !== nur)) continue;
  n++;
  const geo = pflanzGeo(name);
  const { start, count } = geo.userData.fein ?? geo.userData.formen?.[0] ?? { start: 0, count: geo.index?.count ?? geo.attributes.position.count };
  const ecken = Array.from({ length: count }, (_, k) => (geo.index ? geo.index.array[start + k] : start + k));
  const teil = (a) => ({ array: Float32Array.from(ecken.flatMap((e) => [a.getX(e), a.getY(e), a.getZ(e)])) });
  const lose = haltlos(flaechen({ fixed: { attributes: { position: teil(geo.attributes.position), normal: teil(geo.attributes.normal) } } }), { luft: FELD });
  ok(OHNE_STIEL.has(name) === lose.length > 0, lose.length ? `${name}: ${lose.length} Teile hängen in der Luft, das größte ${lose[0].gross.toFixed(2)} m bei ${lose[0].lo.map((v, k) => ((v + lose[0].hi[k]) / 2).toFixed(2)).join('/')} m` : `${name} braucht keine Ausnahme mehr`);
}
// Was in den Gärten von Warstein steht. Das Sprungtuch halten Federn, die niemand sieht, und unter den Zweigen des Lichterbaums hört der Stamm auf
const GARTEN = { trampolin: 0.25, lichterbaum: 0.46 };
for (const [name, ding] of Object.entries(DINGE)) {
  if (nur && name !== nur) continue;
  n++;
  for (const monat of ding.zeit ? [ding.zeit[0]] : [0, 6]) for (let wurf = 0; wurf < 3; wurf++) {
    const b = new Bau({ lod: 0 });
    ding.baue(b, { monat, wurf });
    const lose = haltlos(flaechen({ fixed: b.F.geometry(), gloss: b.G.geometry(), light: b.L.geometry() }), { luft: GARTEN[name] ?? FELD });
    ok(!lose.length, `${name} im Garten (Monat ${monat}, Wurf ${wurf}): ${lose.length} Teile hängen in der Luft, das größte ${lose[0]?.gross.toFixed(2)} m bei ${lose[0]?.lo.map((v, k) => ((v + lose[0].hi[k]) / 2).toFixed(2)).join('/')} m`);
  }
}
ok(n, `Einen Baustein „${nur}“ gibt es nicht`);
if (!nur) for (const name of unbenutzt) ok(false, `${name} braucht keine Ausnahme mehr`);
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Halt: ${geprueft} Prüfungen grün, ${n} Bausteine`);

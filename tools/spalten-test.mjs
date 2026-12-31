// Prüfstand Spalten: Vom Fahrersitz aus sieht man durch kein Haus, kein Wahrzeichen und keinen Baustein hindurch in den Himmel.
// Das Spiel zeichnet nur Vorderseiten. Fehlt einer Dachkante die Unterseite oder steht eine Giebelwand verkehrt herum, bleibt dort ein heller Streifen, und das
// Teil darüber schwebt. Gefunden am 31.12.2026 (Code-Audit 11, Runde 84): die Dachkante aller Stadthäuser mit Flachdach und mit Mansarde (bis zu 11.000
// Bildpunkte je Haus), 90 Wahrzeichen, die Enden der Weinreben. durchsicht-test sucht mit gröberem Blick große Löcher rundum und sah davon nichts.
//   node tools/spalten-test.mjs [Name]
import { installDom } from './lib/fakedom.mjs';
import { flaechen } from './lib/ebenen.mjs';
import { blick } from './lib/eingemauert.mjs';
import { spalten } from './lib/spalten.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');

const GRENZE = 350; // Bildpunkte: ein Fleck von 19 × 19 auf einem Full-HD-Bild
const GRENZE_HAUS = 200; // die Hausvarianten sind ganz zu, dort genügt weniger
// was wirklich offen ist: das Balkenwerk unter dem Dach am Gradierwerk, die Lücke zwischen zwei Nachbardächern
const OFFEN = { 'platz-Bad Orb': 1100, 'platz-Hilpoltstein': 900 };
const w = 350;
const puffer = { vorn: new Float32Array(w * w), rueck: new Float32Array(w * w), loch: new Uint8Array(w * w) };
let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };
const teile = (b) => ({ fixed: b.F.geometry(), gloss: b.G.geometry(), roof: b.R.geometry(), tint: b.T.geometry() });
/** Ein kleines Bauwerk für die Gegenproben. */
const bau = (fn, art = {}) => { const b = new Bau({ lod: 0, ...art }); fn(b); return flaechen(teile(b)); };
const groesster = (tris, o) => spalten(tris, { w, puffer, ...o })[0];

// Gegenprobe: eine Dachkante 30 cm vor der Wand, mit und ohne Unterseite. Durch ein Geländer darf man schauen
const STEIN = 0xc0a080;
for (const [was, fn, soll] of [
  ['mit Unterseite', (b) => b.F.box(0, 8, 0, 10.6, 0.5, 8.6, STEIN), 0],
  ['ohne Unterseite', (b) => b.F.box(0, 8, 0, 10.6, 0.5, 8.6, STEIN, { skip: 'b' }), 1],
  ['bündig, ohne Unterseite', (b) => b.F.box(0, 8, 0, 10, 0.5, 8, STEIN, { skip: 'b' }), 0],
  ['mit Geländer', (b) => { b.F.box(0, 8, 0, 10, 0.1, 8, STEIN); for (let x = -4.9; x < 5; x += 0.4) b.F.box(x, 8.1, 3.9, 0.06, 1, 0.06, STEIN); b.F.box(0, 9.1, 3.9, 10, 0.06, 0.06, STEIN); }, 0],
]) {
  const px = groesster(bau((b) => { b.F.box(0, 0, 0, 10, 8, 8, STEIN); fn(b); }))?.px ?? 0;
  ok(soll ? px > 1000 : px < 1, `Gegenprobe Dachkante ${was}: ${Math.round(px)} Bildpunkte offen`);
}
// Flächen mit einspringenden Ecken: Das Dach der Hochhäuser in Kreuzform war von der ersten Ecke aus gefächert und deckte auch die offenen Ecken
{
  const kreuz = [[-1, -3], [1, -3], [1, -1], [3, -1], [3, 1], [1, 1], [1, 3], [-1, 3], [-1, 1], [-3, 1], [-3, -1], [-1, -1]]; // fünf Quadrate, 20 m²
  const pfeil = [[0, 0], [4, 2], [0, 6], [1, 2]]; // 9 m²
  for (const [was, form, soll] of [['Kreuz', kreuz, 20], ['Pfeil', pfeil, 9]]) for (const um of [1, -1]) for (let k = 0; k < form.length; k++) {
    const p = [...form.slice(k), ...form.slice(0, k)].map(([x, z]) => [x, 0, z]);
    const tris = bau((b) => b.F.poly(um > 0 ? p : p.reverse(), STEIN));
    let flaeche = 0;
    for (const { p: [a, b, c] } of tris) flaeche += Math.hypot(...[0, 1, 2].map((i) => (b[(i + 1) % 3] - a[(i + 1) % 3]) * (c[(i + 2) % 3] - a[(i + 2) % 3]) - (b[(i + 2) % 3] - a[(i + 2) % 3]) * (c[(i + 1) % 3] - a[(i + 1) % 3]))) / 2;
    const seiten = new Set(tris.map((t) => Math.sign(t.n[1])));
    ok(Math.abs(flaeche - soll) < 1e-6 && seiten.size === 1, `Vieleck ${was} ab Ecke ${k} (${um > 0 ? 'vorwärts' : 'rückwärts'}): ${flaeche.toFixed(2)} statt ${soll} m², ${seiten.size} Richtung(en)`);
  }
}

const kit = createCityKit(W);
const nur = process.argv[2];
const listen = ['landmarks', 'town', 'street', 'rest', 'fountains'].flatMap((art) => kit[art].list().filter((name) => (nur ? name === nur : !name.includes('@') || /@[a-z0-9]+(-gross)?$/.test(name))).map((name) => [art, name]));
ok(listen.length, `Einen Baustein „${nur}“ gibt es nicht`);
for (const [art, name] of listen) {
  const geos = kit[art].geo(name, false);
  if (!geos) continue;
  const variante = name.includes('@');
  const grenze = OFFEN[name] ?? (variante ? GRENZE_HAUS : GRENZE);
  // Die Varianten unterscheiden sich in Dach und Fassade, und beides sieht man schräg von rechts
  const s = groesster(flaechen(geos), variante && !nur ? { winkel: [45] } : {});
  ok(!s || s.px < grenze, `${name}: ${Math.round(s?.px)} Bildpunkte Himmel mitten im Bauwerk, bei ${s?.wo.join('/')} m, gesehen von ${s?.auge.join('/')} m (${s?.grad}°)`);
  if (nur) console.log(name, s ?? 'zu');
}
// Von oben nach unten gebaut sind nur Innenwände. Wer Unterseiten von selbst ergänzt, darf ihnen keinen Boden geben: Durch die Bögen des Kolosseums sähe man
// ihn als Decke über der Arena
if (!nur) {
  const b = blick(kit.landmarks.geo('kolosseum', false), [0, 1.7, -54], [0, 1, 0]);
  ok(!b || b.s + 1.7 > 6, `kolosseum: Über der Arena liegt in ${(b?.s + 1.7).toFixed(1)} m Höhe eine Decke`);
}
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Spalten: ${geprueft} Prüfungen grün, ${listen.length} Bausteine vom Fahrersitz aus`);

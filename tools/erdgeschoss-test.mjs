// Prüfstand Erdgeschoss: Durch jede Tür und jedes Tor kommt man hindurch, und jede Wand steht auf dem Boden.
// Gefunden am 31.12.2026 (Code-Audit 11, Runde 84): Am Hochzeitshaus in Hameln, an der Residenz in Passau und an 50 weiteren Bauten lief der Sockel des
// Hauses quer vor der Tür vorbei, in zwölf Orten durch die offenen Lauben, an acht Wohnzeilen vor jeder Haustür. Auf dem Bild sieht das aus wie eine
// halbhohe Tür. Umgekehrt schwebten die Erker an elf Hausformen und der runde Turm am spanischen Haus eine Handbreit über dem Rasen.
//   node tools/erdgeschoss-test.mjs [Name]
import { installDom } from './lib/fakedom.mjs';
import { merken } from './lib/versteckt.mjs';
import { schwebendeWaende, versperrt } from './lib/erdgeschoss.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
merken(Bau);

// Hier ist nichts versperrt (Zahl der Funde), alle am Bild angesehen. Die Suche kennt nur Farben und Maße und hält auch das für eine Tür: Rahmen, die hinter
// dem Sockel weiterlaufen, während die Tür frei ist (Ludwigsburg, Staufen, die Rundtürme), Fenster und Läden auf ihrem Sockel (Nizza, Straßburg, Bad
// Mergentheim), Mauern zwischen Strebepfeilern (Herford), Strebepfeiler hinter der Vorhalle (Titisee-Neustadt), Stufen, Böschungen und Container am Hang
const TUER = {
  turmRund13: 1, turmRund17: 1, bodenseeFaehre: 4, 'platz-Bad Windsheim': 2, 'platz-Bensheim': 2, 'platz-Herford': 3, 'platz-Lahden seutukunta': 3,
  'platz-Ludwigsburg': 2, 'platz-Münster': 1, 'platz-Nizza': 3, 'platz-Nossen': 1, 'platz-Solingen': 4, 'platz-St. Wendel': 1,
  'platz-Staufen im Breisgau': 1, 'platz-Straßburg': 1, 'platz-Titisee-Neustadt': 2, 'platz-Verwaltungsgemeinschaft Bad Mergentheim': 5, 'platz-Wüstenrot': 1,
};
// Und hier darf eine Wand über dem Boden enden: Glas zwischen Pfosten, Torflügel und Schilder mit Luft darunter, Wagen eines Zugs, runde Hausecken,
// Mauern, die im Hang stecken (die Suche sieht unter ihnen nur in kleinen Schritten nach)
const WAND = {
  busShelter: 6, marketHall: 2, school: 2, messe: 6, herkules: 5, festungMarienberg: 1, zitadelle: 11, tafelberg: 1, mittelmeerDorf: 25,
  'platz-Altdorf bei Nürnberg': 4, 'platz-Dettenheim': 1, 'platz-Göteborg': 4,
  tramStop: 5, cityBusStop: 5, msZugKopf: 1, msZugSchluss: 1, msZugWagen: 2, msBahnhof: 1, msServerfarm: 2,
};

let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };

// Gegenprobe: ein Haus von 6 × 4 m, dessen Tür 3 cm vor der Wand liegt
const [STEIN, HOLZ] = [0xc0a080, 0x5a4030];
const bau = (fn) => {
  const b = new Bau({ lod: 0 });
  fn(b.F);
  return b.done({ w: 1, d: 1, h: 1 });
};
const haus = (fn) => bau((F) => {
  F.box(0, 0, -0.5, 6, 4, 1, STEIN);
  F.rect(0, 0, 0.03, 1.2, 2.4, HOLZ);
  fn(F);
});
for (const [was, fn, soll] of [
  ['ein Sockel quer vor der Tür', (F) => F.box(0, 0, -0.5, 6.3, 0.6, 1.3, STEIN), 'Fuß'],
  ['ein Sockel mit Lücke', (F) => { for (const s of [-1, 1]) F.box(s * 1.9, 0, -0.5, 2.5, 0.6, 1.3, STEIN); }, ''],
  ['eine Stufe', (F) => F.box(0, 0, 0.3, 2.4, 0.18, 0.6, STEIN), ''],
  ['ein Balken quer über der Tür', (F) => F.box(0, 1, 0.05, 6, 0.2, 0.1, STEIN), 'Balken'],
  ['ein Balken neben der Tür', (F) => F.box(1.9, 1, 0.05, 2.4, 0.2, 0.1, STEIN), ''],
  ['ein Sturz über der Tür', (F) => F.box(0, 2.42, 0.05, 6, 0.2, 0.1, STEIN), ''],
  ['ein Pfosten mitten vor der Tür', (F) => F.box(0, 0, 1.5, 0.3, 2.4, 0.3, STEIN), 'Pfosten'],
  ['ein Pfosten am Rand', (F) => F.box(0.7, 0, 1.5, 0.3, 2.4, 0.3, STEIN), ''],
]) {
  const da = versperrt(haus(fn), { gang: true }).map((f) => f.was).join('+');
  ok(da === soll, `Gegenprobe ${was}: „${da}“ statt „${soll}“`);
}
for (const [was, fn, soll] of [
  ['eine Wand 30 cm über dem Boden', () => {}, true],
  ['dieselbe auf ihrem Sockel', (F) => F.box(0, 0, 0, 3.2, 0.3, 2.2, STEIN), false],
  ['dieselbe auf einer Platte', (F) => F.box(0, 0, 0, 6, 0.3, 6, STEIN), false],
  ['dieselbe über einem Sockel, der nur halb so breit ist', (F) => F.box(-0.8, 0, 0, 1.6, 0.3, 2.2, STEIN), true],
]) {
  const da = schwebendeWaende(bau((F) => { F.box(0, 0.3, 0, 3, 2.5, 2, STEIN); fn(F); })).length > 0;
  ok(da === soll, `Gegenprobe ${was}: ${da ? 'schwebt' : 'steht'}`);
}

const kit = createCityKit(W);
const nur = process.argv[2];
let n = 0;
const unbenutzt = new Set([...Object.keys(TUER).map((k) => 'Tür ' + k), ...Object.keys(WAND).map((k) => 'Wand ' + k)]);
for (const art of ['landmarks', 'town', 'street', 'rest', 'modellstadt', 'terminal']) for (const name of kit[art].list()) {
  // von den Hausvarianten die Grundform jedes Stils
  if (nur ? name !== nur : name.includes('@') && !/@[a-z0-9]+(-gross)?$/.test(name)) continue;
  const geos = kit[art].geo(name, false);
  if (!geos) continue;
  n++;
  // (den Weg vor der Tür nur an Häusern: Vor einem Wahrzeichen steht der halbe Platz im selben Netz)
  const tueren = versperrt(geos, { gang: art === 'town' });
  const waende = schwebendeWaende(geos);
  if (tueren.length) unbenutzt.delete('Tür ' + name);
  if (waende.length) unbenutzt.delete('Wand ' + name);
  const ort = ({ ort: [x, z], wer }) => `bei ${x.toFixed(1)}/${z.toFixed(1)} m (${wer.split(' < ')[0]})`;
  const tuer = (f) => `${f.was} ${f.hoch.toFixed(2)} m ${ort(f)}`;
  const wand = (f) => `${f.y0.toFixed(2)} m hoch, ${f.breit.toFixed(1)} m breit ${ort(f)}`;
  const [darfT, darfW] = [TUER[name] ?? 0, WAND[name] ?? 0];
  ok(tueren.length <= darfT, `${name}: ${tueren.length} Türen sind versperrt${darfT ? ` (${darfT} sind bekannt)` : ''}, ${tueren.slice(0, 3).map(tuer).join(', ')}`);
  ok(waende.length <= darfW, `${name}: ${waende.length} Wände reichen nicht bis zum Boden${darfW ? ` (${darfW} sind bekannt)` : ''}, ${waende.slice(0, 3).map(wand).join(', ')}`);
  if (nur) console.log(name, [...tueren.map(tuer), ...waende.map(wand)].join('\n  ') || 'jede Tür ist frei, jede Wand steht');
}
ok(n, `Einen Baustein „${nur}“ gibt es nicht`);
if (!nur) for (const name of unbenutzt) ok(false, `${name} braucht keine Ausnahme mehr`);
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Erdgeschoss: ${geprueft} Prüfungen grün, ${n} Bausteine`);

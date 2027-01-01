// Prüfstand Dachstrich: Kein Gesims, keine Mauer und kein Fachwerkbalken kommt oben aus dem Dach und läuft als heller Streifen über die Ziegel.
// Gefunden am 1.1.2027 (Code-Audit 11, Runde 84, lib/dachstrich.mjs): Ein Gesims, das vor der Wand steht, endete auf Höhe der Wandkrone. Dort ist das Dach
// aber schon tiefer. Dasselbe bei Wänden, die breiter sind als ihr Dach, und beim schrägen Balken am Giebel.
//   node tools/dachstrich-test.mjs [Name]
import { installDom } from './lib/fakedom.mjs';
import { striche } from './lib/dachstrich.mjs';
import { netz } from './lib/hausblick.mjs';
import { merken } from './lib/versteckt.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
merken(Bau);

const AB = 3; // kürzere Striche (m) sind Gauben, Pfosten und Zierrat
// Hier soll etwas aus dem Dach kommen, so viele Meter am Stück
const GEWOLLT = {
  'platz-Bad Windsheim': 6, // die Sockel der Vasen auf dem geschweiften Giebel
  'platz-Basel': 16, // die Falze des Blechdachs
  'platz-Brüssel': 7, 'platz-Würzburg': 5, // die unterste Reihe der Gauben
  'platz-Cochem': 12, 'platz-Fritzlar': 13, // die Wand des höheren Hauses in der Kehle zum Nachbarn
  'platz-Osaka': 59, // die goldenen Kanten der Burg
  voelkerschlachtdenkmal: 6, // die Figuren vor dem Relief
};

let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };
const suche = (geos) => striche(netz(Object.fromEntries(Object.entries(geos).filter(([, g]) => g?.attributes))), { ab: AB });

// Gegenprobe: ein Haus von 10 × 8 m, 6 m hoch, das Dach 45° steil
const [STEIN, ZIEGEL] = [0xc0a080, 0xa04030];
const haus = (fn, dach = {}) => {
  const b = new Bau({ lod: 0 });
  b.F.box(0, 0, 0, 10, 6, 8, STEIN, { skip: 'tb' });
  b.gable(0, 6, 0, 10, dach.tief ?? 8, 4, ZIEGEL, { axis: 'x', oe: 0.5, og: 0.3, giebel: STEIN, ...dach });
  fn(b);
  return suche(b.done({ w: 1, d: 1, h: 1 }));
};
const strebe = (F, x, y) => F.extrude([[4, y], [0, y + 4], [0, y + 3.6], [3.6, y]].map(([z, h]) => [-z, h]), x, x + 0.15, STEIN, { caps: 'fb', bottom: true });
for (const [was, fn, soll, dach] of [
  ['nur Haus und Dach', () => {}, 0],
  ['Gesims bis zur Wandkrone', ({ F }) => F.box(0, 5.7, 0, 10, 0.3, 8.5, STEIN), 2],
  ['Gesims unter dem Dach', ({ F }) => F.box(0, 5.5, 0, 10, 0.3, 8.5, STEIN), 0],
  ['Wand breiter als das Dach', () => {}, 2, { tief: 7.4 }],
  ['Rinne am Dachrand', ({ F }) => F.box(0, 5.45, 4.5, 10.6, 0.2, 0.24, STEIN), 0],
  ['Balken am Giebel über den Ziegeln', (b) => b.at(5, 0, 0, Math.PI / 2, () => strebe(b.F, 0, 6.15)), 1],
  ['Balken am Giebel unter den Ziegeln', (b) => b.at(5, 0, 0, Math.PI / 2, () => strebe(b.F, 0, 6)), 0],
  ['Gauben', ({ F }) => { for (const x of [-3, 0, 3]) F.box(x, 6, 3.3, 1.2, 1.4, 1.2, STEIN); }, 0],
  ['Schneefang auf halber Höhe', ({ F }) => F.box(0, 8, 2, 9, 0.2, 0.1, STEIN), 0],
]) {
  const s = haus(fn, dach);
  ok(s.length === soll, `Gegenprobe ${was}: ${s.length} statt ${soll} Striche ${s.map((q) => `${q.laenge.toFixed(1)} m, ${q.mm.toFixed(0)} mm hoch`).join('; ')}`);
}

const kit = createCityKit(W);
const nur = process.argv[2];
const unbenutzt = new Set(Object.keys(GEWOLLT));
let n = 0;
for (const art of ['landmarks', 'town']) for (const name of kit[art].list()) {
  // von den Hausvarianten die Grundform jedes Stils
  if (nur ? name !== nur : name.includes('@') && !/@[a-z0-9]+(-gross)?$/.test(name)) continue;
  const geos = kit[art].geo(name, false);
  if (!geos) continue;
  n++;
  const s = suche(geos);
  if (s.length) unbenutzt.delete(name);
  const wo = ({ laenge, mm, m, wer }) => `${laenge.toFixed(1)} m lang, ${mm.toFixed(0)} mm über den Ziegeln, bei ${m.map((v) => v.toFixed(1)).join('/')} m (${wer.split(' < ').slice(0, 2).join(' aus ')})`;
  for (const q of s) ok(q.laenge <= (GEWOLLT[name] ?? 0), `${name}: ein Strich auf dem Dach, ${wo(q)}`);
  ok(true);
  if (nur) console.log(name, s.map(wo).join('; ') || 'kein Strich');
}
ok(n, `Einen Baustein „${nur}“ gibt es nicht`);
if (!nur) for (const name of unbenutzt) ok(false, `${name} braucht keine Ausnahme mehr`);
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Dachstrich: ${geprueft} Prüfungen grün, ${n} Bausteine`);

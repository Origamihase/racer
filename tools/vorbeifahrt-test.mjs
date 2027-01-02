// Prüfstand Vorbeifahrt: Wer durch einen Ort fährt, sieht durch kein Wahrzeichen und keine Bude hindurch in den Himmel.
// spalten-test schaut aus drei festen Richtungen auf jeden Baustein. Die Straße führt aber dicht an ihm vorbei, und von dort sieht man unter jede Markise, in
// offene Giebel und hinter geschwungene Fassaden. Gefunden am 1.1.2027 (Code-Audit 11, Runde 84, R84-A196): An allen Markisen fehlte von der Seite gesehen
// die ferne Wange (729 Bildpunkte), die große Tüte auf der Bude mit den Scambetrugstüten hatte keinen Boden, 26 Wahrzeichen hatten kleine Löcher, am größten
// der offene Giebel am Gradierwerk in Bad Orb (1.072).
//   node tools/vorbeifahrt-test.mjs [Baustein]
import { installDom } from './lib/fakedom.mjs';
import { flaechen } from './lib/ebenen.mjs';
import { fahrspalten, flach } from './lib/spalten.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { landmarkFor } = await import('../src/world/kit/landmarks.js');
const { sizeOf } = await import('../src/world/kit/ortsprofil.js');
const { places, spotIn, townLen } = await import('../src/map/graph.js');
const { postAt } = await import('../src/map/parks.js');
const { townPlan } = await import('../src/world/xxl/towns.js');

const GRENZE = 100; // Bildpunkte: ein Fleck von 10 × 10 auf einem Full-HD-Bild
// was wirklich offen ist oder nicht stört
const OFFEN = {
  'platz-Fuldabrück': 320, // unter dem Ortgang sieht man an die andere Dachhälfte
  'platz-Edertal': 180, // ein Streifen über der Mauer vor dem See
  'platz-Straßburg': 120, // zwischen zwei Säulen am Balkon der Oper
};
const AUGE = STREET.eyeY;
// Wo ein Bauwerk neben dem Auge steht, Meter nach rechts (layout.js): hinter dem Platz eines Dorfs oder einer Stadt, links hinter einer Lücke in der Häuserzeile, sehr
// Hohes noch weiter hinten. Buden stehen quer auf dem Platz. Alle Orte zu planen dauerte eine Minute länger, darum prüfen ein paar am Ende, ob es noch stimmt
const SEITE = { dorf: 23.4, stadt: 31.4, skyline: -39.7, hoch: -99.7, bude: 10.25 };
const [VOR, VOR_BUDE] = [[60, 30, 12, 0, -6], [4, 0, -4]]; // so viele Meter vor dem Bauwerk
// Zusätzliche Blicke. Jettingen: Hinter dem oberen Fenster eines Rundturms war es nur ein kurzes Stück weit offen (Fund von Codex, 2.1.2027, #680)
const DAZU = { 'platz-Jettingen': [-6.5] };
const w = 480;
const puffer = { vorn: new Float32Array(w * w), rueck: new Float32Array(w * w), loch: new Uint8Array(w * w) };
let fehler = 0;
let geprueft = 0;
const ok = (gut, text) => { geprueft++; if (!gut) { fehler++; if (fehler <= 40) console.error('FEHLER: ' + text); } };
/** Die größte Lücke beim Vorbeifahren: Die Straße läuft nach −z, das Bauwerk steht seit Meter rechts vom Auge und schaut zur Straße, eine Bude quer dazu. */
function groesste(E, seit, { vor = VOR, ab = GRENZE, zaehlt, quer = false } = {}) {
  let [x0, x1, hoch, z0, z1] = [Infinity, -Infinity, 0, Infinity, -Infinity];
  for (let i = 0; i < E.length; i += 3) {
    x0 = Math.min(x0, E[i]);
    x1 = Math.max(x1, E[i]);
    hoch = Math.max(hoch, E[i + 1]);
    z0 = Math.min(z0, E[i + 2]);
    z1 = Math.max(z1, E[i + 2]);
  }
  const ziel = [(x0 + x1) / 2, Math.min(hoch * 0.5, 8), (z0 + z1) / 2];
  let best = null;
  for (const d of vor) {
    const auge = quer ? [-seit, AUGE - STREET.top, d] : [Math.sign(seit) * d, AUGE, Math.abs(seit)];
    for (const f of fahrspalten(E, auge, ziel, { ab, zaehlt, w, puffer })) if (!best || f.px > best.px) best = { ...f, d };
  }
  return best;
}

// Gegenprobe: eine Markise an einer Bude mit Seitenwänden, 10 m rechts der Straße. Ohne die ferne Wange von innen sieht man unter dem Tuch hindurch den Himmel
for (const [was, innen] of [['mit beiden Wangen', true], ['ohne die ferne Wange von innen', false]]) {
  const b = new Bau({ lod: 0 });
  b.F.box(0, 0, -1, 4, 3, 2, 0xc0a080);
  b.F.quad([-2, 2.2, 1], [2, 2.2, 1], [2, 2.9, 0], [-2, 2.9, 0], 0xa03020, { beide: true });
  for (const s of [-1, 1]) {
    b.F.box(s * 1.95, 0, 0.5, 0.1, 2.2, 1, 0xc0a080);
    const p = [[s * 2, 2.9, 0], [s * 2, 2.2, 1], [s * 2, 2.2, 0]];
    b.F.tri(...(s > 0 ? p : p.toReversed()), 0xa03020);
    if (innen) b.F.tri(...(s > 0 ? p.toReversed() : p), 0xa03020);
  }
  const px = groesste(flach(flaechen({ fixed: b.F.geometry() })), SEITE.bude, { vor: [4], ab: 20 })?.px ?? 0;
  ok(innen ? px < 1 : px > 150, `Gegenprobe Markise ${was}: ${Math.round(px)} Bildpunkte offen`);
}

const stadt = createCityKit(W);
const stellen = new Map(); // Baustein -> Meter nach rechts
const merke = (name, seit) => stellen.set(name, (stellen.get(name) ?? new Set()).add(seit));
for (const p of places) {
  const gross = /gross|stadt/.test(sizeOf(p.pop));
  for (const { name, slot } of landmarkFor(p)) {
    if (slot === 'square') merke(name, gross ? SEITE.stadt : SEITE.dorf);
    else if (slot === 'skyline') merke(name, stadt.info(name).h > 150 ? SEITE.hoch : SEITE.skyline);
  }
}
for (const name of stadt.street.list()) if (/^platz[A-Z]/.test(name) && !/@\w+@/.test(name)) merke(name, SEITE.bude);
const nur = process.argv[2];
let blicke = 0;
for (const [name, seiten] of stellen) {
  if (nur && name !== nur) continue;
  const E = flach(flaechen(stadt.kitOf(name).geo(name, false)));
  const bude = seiten.has(SEITE.bude);
  const ab = OFFEN[name] ?? GRENZE;
  // Am Fuß eines Burgbergs liegt im Spiel die Wiese
  const zaehlt = name.startsWith('burg') ? ([, y]) => y > 0.5 : undefined;
  for (const seit of seiten) {
    const vor = bude ? VOR_BUDE : [...VOR, ...(DAZU[name] ?? [])];
    const f = groesste(E, seit, { vor, ab: nur ? 20 : ab, zaehlt, quer: bude });
    blicke += vor.length;
    ok(!f || f.px < ab, `${name}, ${seit} m rechts der Straße: ${Math.round(f?.px)} Bildpunkte Himmel, bei ${f?.wo.join('/')} m, gesehen ${f?.d} m davor`);
    if (nur) console.log(name, seit, f ?? 'zu');
  }
}
// Freie Hauswände: am Ladepark (-hof), in der Lücke (-kai), am Platz (-platz) und an der Querstraße (-eckl), dazu die Häuser eines Dorfs, die einzeln stehen.
// Gefunden am 1.1.2027 von Codex an der Fahrschule in Siegen (A196): Die Eckleiste steht über die runde Hausecke hinaus und hatte keine Rückseite, an 688
// Stellen bis 307 Bildpunkte. Ebenso das Gesims neben dem Bogengang (577) und das Traufbrett von unten (443 am Bauernhof).
// Je Bauweise und Lage ein bis zwei Häuser, die übrigen haben dieselben Teile (alle 2.465 dauerten fünf Minuten). -eckr ist -eckl gespiegelt.
const SEITE_HAUS = [7.4, 9.7]; // rechts und links der Straße
const VOR_HAUS = [9, 2.5, -2.5, -9];
const GRENZE_HAUS = 120;
const JE_ART = { kai: 2, platz: 1, hof: Infinity };
const jeArt = new Map();
const haeuser = stadt.town.list().filter((name) => {
  if (/^(cottage|timberHouse|farm|inn|townHall|marketHall|school|station)\d*$/.test(name)) return true;
  const [, art, lage] = /^(?:shop|townHouse|oldTown)[A-Z\d][a-zA-Z]*(.*)-(platz|kai|hof|eckl)$/.exec(name) ?? [];
  if (!lage || /-(kai|eck[lr])/.test(art)) return false;
  if (lage === 'eckl') return /^shop(Bank|Cafe)/.test(name);
  const n = (jeArt.get(art + lage) ?? 0) + 1;
  jeArt.set(art + lage, n);
  return n <= JE_ART[lage];
});
for (const name of haeuser) {
  if (nur && name !== nur) continue;
  const E = flach(flaechen(stadt.kitOf(name).geo(name, false)));
  for (const seit of SEITE_HAUS) {
    const f = groesste(E, seit, { vor: VOR_HAUS, ab: nur ? 20 : GRENZE_HAUS });
    blicke += VOR_HAUS.length;
    ok(!f || f.px < GRENZE_HAUS, `${name}, ${seit} m neben der Straße: ${Math.round(f?.px)} Bildpunkte Himmel, bei ${f?.wo.join('/')} m, gesehen ${f?.d} m davor`);
    if (nur) console.log(name, seit, f ?? 'zu');
  }
}
ok(blicke, `Einen Baustein „${nur}“ gibt es nicht`);

// Stimmen die Stellen noch? Ein paar Orte ganz geplant
if (!nur) for (const [ort, name, seit] of [['Bad Orb', 'platz-Bad Orb', SEITE.dorf], ['Regensburg', 'platz-Regensburg', SEITE.stadt], ['Cochem', 'burg-Cochem', SEITE.skyline], ['Stuttgart', 'fernsehturmStuttgart', SEITE.hoch], ['Celle', /^platz[A-Z]/, SEITE.bude]]) {
  const p = places.find((q) => q.name === ort);
  const len = townLen(p.pop);
  const spot = spotIn(len);
  const plan = townPlan(stadt, { kind: 'stadt', place: p.i, node: 0, s0: 5000, s1: 5000 + len, spotS: 5000 + spot, postAt: postAt(p.i, len, spot), frame: 7 });
  const da = plan.items.filter((it) => (name.test ? name.test(it.name) && it.name !== 'platzParken' : it.name === name)).map((it) => +(it.x - STREET.eye).toFixed(2));
  ok(da.includes(seit), `${ort}, ${name}: steht ${da.join(', ') || 'nirgends'} statt ${seit} m rechts vom Auge. Hat sich layout.js geändert, gehört SEITE nachgezogen`);
}
if (fehler) { console.error(`${fehler} von ${geprueft} Prüfungen fehlgeschlagen`); process.exit(1); }
console.log(`Vorbeifahrt: ${geprueft} Prüfungen grün, ${blicke} Blicke auf ${stellen.size} Bausteine und ${haeuser.length} freie Hauswände vom Platz des Fahrers`);

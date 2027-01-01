// Großstädte (Eigentümer, Testfahrt vom 24.12.2026: „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt
// aussehen“, dazu: „Ich genieße es richtig, wenn jede Stadt anders aussieht“ und „Wenn du Städte optimierst, sieh dir bitte
// vorher das Original an“). Vorher standen dort dieselben zwei- und dreigeschossigen Häuser wie in der Kleinstadt, mit Lücken
// dazwischen, dazu sieben Glastürme hinter der Zeile, in Dublin so viele wie in New York. Geprüft:
//   1. Die Tabellen: Jede Stadt ab 300.000 Einwohnern hat ihr Bild nach dem Original (grossstadt-bild.js) und ihre Hochhäuser
//      nach der Quelle (hochhaus-liste.js), keine steht zu viel darin, und alle Bauweisen, Farben, Bäume und Türme gibt es.
//   2. Die Maße, mit denen der Plan rechnet, ohne zu bauen (BREITE, NEUBAU, HOCHHAUS_MASSE), sind die der gebauten Häuser.
//   3. Die Häuser: ab 20 m hoch, die Türme ab 60 m, und ihr Budget an Dreiecken, nah und fern. Durch kein Haus scheint die
//      Sonne: Neben einem niedrigeren Nachbarn sah man unter dem Dach hindurch, und der Schatten auf der Straße hatte Löcher.
//      Auch nicht, wenn sie an der Seitenwand entlang streift: In Wien fiel sie durch eine Fuge von einem Zentimeter unter dem
//      Mansarddach, auf dem Gehweg lagen drei Lichtpunkte im Schatten.
//      Unter Markise und Vordach klappt jeder den Schirm zu: Was tiefer hängt als eine Schirmspitze, steht im Profil des Hauses
//      (info.vor.dach). In Berlin hing der Rand einer Markise auf 2,24 m, der Schirm blieb offen und stach hindurch.
//      Seite an Seite: Kein Haus reicht mit einer Wand in der Häuserflucht über seine Breite hinaus, und zwei Türme einer Stadt
//      haben dort, wo sie sich berühren, keine Flächen in derselben Ebene. Der Art-déco-Turm steckte mit seinen Eckpfeilern
//      einen halben Meter im Nachbarhaus, in acht Städten flackerte dort ein Streifen (31.12.2026).
//      Unter keinem Gesims schaut ein Feld der Wand ein paar Zentimeter heraus, das darüber weitergeht.
//   4. Jede Großstadt, so wie die XXL-Welt sie plant: Haus an Haus ohne Loch (jede Lücke ist eine Querstraße, ein Platz, ein
//      Fluss, ein Ladepark oder der Blick auf ein Wahrzeichen), im Mittel mindestens 20 m hoch; alle Hochhäuser stehen; jeder
//      Laden, ein Hotel, ein Kino und ein Kaufhaus sind da (Schilder und Mitleidskauf brauchen sie); die Allee steht im Abstand
//      ihrer Stadt, nie in einer Querstraße; vor den kleinen Brunnenplätzen räumt der Plan kein Haus mehr ab; vor keinem
//      Ladenschild steht eine Litfaßsäule (in Paris, Palermo und Los Angeles verdeckte sie es im Beweisfoto der Schilderjagd).
//      Alle kleinen Brunnen finden einen Platz, höchstens einer hinter dem Hauptplatz.
//   5. Keine zwei Großstädte haben dieselbe Mischung aus Häusern, Farben und Bäumen, und die kleinen Brunnenplätze liegen in
//      jeder woanders (bis zum 24.12.2026 lag der erste in 69 von 73 Städten 312 m hinter dem Ortsanfang links).
//   6. In den Orten darunter und in der SkylineTV-LIVE-Stadt steht nichts davon.
// node tools/grossstadt-test.mjs [Ort,Ort]      ZEIGE=1 nennt die Zahlen jeder Stadt
import { installDom } from './lib/fakedom.mjs';
import { flaechen, flimmern } from './lib/ebenen.mjs';
import { TEILE, durchschein, tris } from './lib/durchschein.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { SPECIAL, STREET, aabb, isModellstadt } = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { riverSpan } = await import('../src/map/rivers.js');
const { WALLS } = await import('../src/world/kit/steckbrief.js');
const { STADTBILD, stadtbild } = await import('../src/world/kit/grossstadt-bild.js');
const { BREITE, NAMEN, NEUBAU } = await import('../src/world/kit/grossstadt-plan.js');
const { HOCHHAUS_MASSE, HOCHHAUS_STAEDTE, hochhaeuserIn } = await import('../src/world/kit/hochhaus-liste.js');
const { BEWEIS } = await import('../src/main/beweisfoto.js');

const nur = process.argv[2]?.split(',');
const city = createCityKit(W);
let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 40) console.log('FEHLER: ' + text);
};
const GROSS = 300000;
const gross = places.filter((p) => p.pop >= GROSS && !isModellstadt(p));

// --- 1. Die Tabellen ------------------------------------------------------------------------------------------------
ok(gross.length === 73, `${gross.length} Großstädte statt 73`);
for (const [was, tabelle] of [['grossstadt-bild.js', STADTBILD], ['hochhaus-liste.js', HOCHHAUS_STAEDTE]]) {
  const da = new Set(gross.map((p) => p.key));
  for (const p of gross) ok(tabelle[p.key], `${p.name} fehlt in ${was}`);
  for (const k of Object.keys(tabelle)) ok(da.has(k), `${k} steht in ${was}, ist aber keine Großstadt der Karte`);
}
const toene = new Set(Object.values(WALLS).flat());
for (const p of gross) {
  const b = stadtbild(p.key);
  ok(Math.abs(b.bau.reduce((s, [, a]) => s + a, 0) - 1) < 1e-9, `${p.name}: Die Anteile der Bauweisen ergeben nicht 100`);
  for (const [look] of b.bau) ok(BREITE[look], `${p.name}: Die Bauweise ${look} gibt es nicht als Stadthaus`);
  ok(!b.farben || b.farben.every((c) => toene.has(c)), `${p.name}: Eine Farbpalette gibt es nicht`);
  ok(!b.baum || (b.baum.abstand >= 6 && b.baum.arten?.every((n) => city.info(n).kind === 'tree')), `${p.name}: Baum oder Abstand der Allee stimmen nicht`);
  ok(!b.art || (b.art.length === 4 && b.bau.some(([l]) => l === 'american' || l === 'japanese')), `${p.name}: art gehört zu vier Hausarten Amerikas oder Japans`);
  const h = HOCHHAUS_STAEDTE[p.key];
  ok(h.keins || (h.q && (h.flach || (h.echt > 0 && h.ab >= 90)) && h.art.every((n) => HOCHHAUS_MASSE[n])), `${p.name}: Hochhäuser ohne Quelle, Zahl oder bekannte Art`);
  // nie mehr Türme als in Wirklichkeit
  const { zahl } = hochhaeuserIn(p.key);
  ok(zahl <= (h.keins ? 0 : h.flach ?? h.echt), `${p.name}: ${zahl} Hochhäuser im Spiel, in Wirklichkeit sind es ${h.echt ?? 0}`);
}
// keine Stadt ist von einer anderen abgeschrieben (Bauweisen, Hausarten, Farben und Allee)
{
  const wieSie = new Map();
  for (const p of gross) {
    const { bau, art, farben, baum } = stadtbild(p.key);
    const k = JSON.stringify([bau, art, farben, baum]);
    ok(!wieSie.has(k), `${p.name} und ${wieSie.get(k)} haben dasselbe Stadtbild`);
    wieSie.set(k, p.name);
  }
}

// --- 2. Die Maße, mit denen der Plan rechnet ------------------------------------------------------------------------
const breit = (name, w) => ok(Math.abs(city.info(name).w - w) < 0.01, `${name} ist ${city.info(name).w} m breit, der Plan rechnet mit ${w}`);
for (const [look, l] of Object.entries(BREITE)) {
  ok(l.length === NAMEN.length, `${look}: ${l.length} Breiten für ${NAMEN.length} Häuser`);
  l.forEach((w, i) => breit(`${NAMEN[i]}@${look}-gross`, w));
}
for (const [name, w] of Object.entries(NEUBAU)) breit(name, w);
for (const [name, [w, d]] of Object.entries(HOCHHAUS_MASSE)) {
  breit(name, w);
  ok(Math.abs(city.info(name).d - d) < 0.01, `${name} ist ${city.info(name).d} m tief, der Plan rechnet mit ${d}`);
}

// --- 3. Häuser und Türme: Höhe und Dreiecke -------------------------------------------------------------------------
// Art → [Mittel nah, höchstens nah, Mittel fern, höchstens fern, Höhe ab]
const BUDGET = {
  Stadthaus: [2050, 3100, 660, 1300, 20],
  Eckhaus: [2600, 3600, 880, 1600, 20],
  Hochhaus: [2010, 4200, 780, 1100, 60], // (Attika und Warnlichter sind aus der Nähe auch unten zu)
};
const artVon = (name) => (HOCHHAUS_MASSE[name] ? 'Hochhaus' : /-gross-eck[rl]$/.test(name) ? 'Eckhaus' : /-gross(-stufe)?$/.test(name) ? 'Stadthaus' : null);
const SCHIRM = 2.5; // so hoch reicht die Spitze eines offenen Schirms
/** Wie weit etwas tiefer als SCHIRM vor die Wand ragt, ohne dass das Profil des Hauses es kennt (Meter). */
function ueberSchirmen(g, vor) {
  let weit = 0;
  for (const k of TEILE) {
    const p = g[k]?.attributes.position.array ?? [];
    for (let i = 0; i < p.length; i += 9) {
      const [xs, ys, zs] = [0, 1, 2].map((a) => [p[i + a], p[i + a + 3], p[i + a + 6]]);
      const z = Math.max(...zs);
      if (z < 0.5 || Math.min(...ys) > SCHIRM) continue; // (näher als einen halben Meter geht niemand an der Wand)
      const spalte = Math.floor(((Math.min(...xs) + Math.max(...xs)) / 2 - vor.x0) / vor.step);
      weit = Math.max(weit, z - (vor.dach[Math.min(vor.dach.length - 1, Math.max(0, spalte))] ?? 0));
    }
  }
  return weit;
}
// Blick von oben auf den ersten Balkon und von hinten auf hohe und niedrige Giebel. Von der Straße
// vor dem Haus sieht man weder die Oberseite der Balkonplatte noch das hintere Ende des Dachs.
for (const [name, auge] of [
  ['townHouse2@kolonial-gross', [0, 37, 11]],
  ['townHouse2@dutch-gross', [0, 11, -23]],
  ['shopIce@nordic-gross', [0, 39, -23]],
]) {
  for (const fern of [false, true]) {
    const { px, wo } = flimmern(flaechen(city.town.geo(name, fern)), [auge]);
    ok(px < 1, `${name} ${fern ? 'fern' : 'nah'}: ${Math.round(px)} flimmernde Bildpunkte bei ${wo}`);
  }
}

const arten = {};
let hellste = 0;
let streift = 0;
let fuge = 0;
for (const name of city.town.list()) {
  const art = artVon(name);
  if (!art) continue;
  const v = [tris(city.town.geo(name, false)), tris(city.town.geo(name, true))];
  if (name === 'hochScheibe') {
    // Die Läden unten allein reichen nicht. Auch die beiden Treppenhäuser über dem Sockel brauchen Glas.
    for (const seite of [-1, 1]) for (const fern of [false, true]) {
      const p = city.town.geo(name, fern).gloss.attributes.position;
      let glas = 0;
      for (let i = 0; i < p.count; i++) if (seite * p.getX(i) > 18 && p.getY(i) > 9) glas++;
      ok(glas >= 18, name + ' ohne Treppenhausfenster an Seite ' + seite);
    }
  }
  const B = BUDGET[art];
  ok(v[0] <= B[1] && v[1] <= B[3], `${name}: ${v[0]} Dreiecke nah, ${v[1]} fern (höchstens ${B[1]} und ${B[3]})`);
  ok(city.info(name).h >= B[4], `${name}: nur ${city.info(name).h.toFixed(1)} m hoch`);
  // (die Brüstungen der Türme sind dünne Bleche: Von hinten geht das Licht hindurch, von der Straße sieht sie so niemand)
  if (art !== 'Hochhaus') {
    for (const [woher, sonne] of [['von hinten', [0.45, -0.75, 1]], ['von der Seite', [1, -0.8, 0.25]]]) {
      const { licht } = durchschein(city.town.geo(name, false), sonne, [0.25, 0.25], city.info(name));
      ok(licht < 4, `${name}: Die Sonne scheint ${woher} hindurch, auf ${licht.toFixed(0)} m²`);
      hellste = Math.max(hellste, licht);
    }
    // an einer Seitenwand entlang, reihum von links und rechts, vorn und hinten: Da genügt eine Fuge von einem Zentimeter
    const k = streift++;
    const { innen } = durchschein(city.town.geo(name, false), [k & 1 ? 0.065 : -0.065, -0.757, k & 2 ? 1 : -1], [0.1, 0.03], city.info(name));
    ok(innen < 0.03, `${name}: An der Seitenwand scheint die Sonne auf ${(innen * 1e4).toFixed(0)} cm² ins Haus und wieder hinaus`);
    fuge = Math.max(fuge, innen);
  }
  const { vor, schilder = [] } = city.info(name);
  const weit = vor ? ueberSchirmen(city.town.geo(name, false), vor) : 0;
  ok(weit < 0.1, `${name}: ${weit.toFixed(2)} m vor der Wand hängt etwas unter ${SCHIRM} m, das kein Schirm kennt`);
  ok(!name.startsWith('shop') || schilder.length, `${name}: ein Laden ohne Schild`);
  const a = (arten[art] ??= { n: 0, nah: 0, fern: 0 });
  a.n++;
  a.nah += v[0];
  a.fern += v[1];
}
// Seite an Seite. stirnen: was zur Straße schaut und am linken oder rechten Rand des Hauses liegt, je Dreieck seine Ebene und
// sein Rechteck [z, x0, x1, y0, y1]
const stirnen = (name, fern) => {
  const [g, rand, out] = [city.town.geo(name, fern), city.info(name).w / 2 - 0.12, []];
  for (const k of TEILE) {
    const p = g[k]?.attributes.position.array ?? [];
    for (let i = 0; i < p.length; i += 9) {
      const [xs, ys, zs] = [0, 1, 2].map((a) => [p[i + a], p[i + a + 3], p[i + a + 6]]);
      const vorn = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (ys[1] - ys[0]) * (xs[2] - xs[0]);
      if (vorn > 1e-4 && Math.max(...zs) - Math.min(...zs) < 0.001 && Math.max(...xs.map(Math.abs)) > rand) out.push([zs[0], Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]);
    }
  }
  return out;
};
/** Die Flächen einer Schicht, die genau zur Straße schauen: [z, x0, x1, y0, y1] je Viereck (zwei Dreiecke). */
const felder = (g, k) => {
  const p = g[k]?.attributes.position.array ?? [];
  const out = [];
  for (let i = 0; i + 17 < p.length; i += 18) {
    const [xs, ys, zs] = [0, 1, 2].map((a) => [0, 3, 6, 9, 12, 15].map((j) => p[i + j + a]));
    if (Math.max(...zs) - Math.min(...zs) < 0.001) out.push([zs[0], Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]);
  }
  return out;
};
let reste = 0;
for (const name of city.town.list()) {
  if (!artVon(name)) continue;
  const g = city.town.geo(name, false);
  const gesimse = felder(g, 'fixed').filter(([z, x0, x1, y0, y1]) => z > 0.15 && z < 0.6 && x1 - x0 > city.info(name).w * 0.8 && y1 - y0 < 0.8);
  const unten = felder(g, 'gloss').filter(([z, x0, x1, y0, y1]) => z < 0.1 && x1 - x0 > 0.8 && gesimse.some(([, , , a, e]) => y0 < a - 0.015 && y0 > a - 0.15 && y1 > e + 0.1));
  ok(!unten.length, `${name}: Unter dem Gesims schauen ${unten.length} Felder heraus, das erste bei ${unten[0]?.[3].toFixed(2)} m Höhe`);
  reste += gesimse.length;
}
ok(reste > 1000, `nur ${reste} Gesimse geprüft`);
let nebenan = 0;
for (const name of city.town.list()) {
  if (!artVon(name)) continue;
  for (const fern of [false, true]) {
    const w = city.info(name).w / 2 + 0.02;
    let m2 = 0;
    for (const [z, x0, x1, y0, y1] of stirnen(name, fern)) if (Math.abs(z) < 0.02 && y1 > 1) m2 += (Math.min(x1 - x0, Math.max(0, x1 - w, -w - x0)) * (y1 - y0)) / 2;
    ok(m2 < 0.25, `${name} ${fern ? 'fern' : 'nah'}: ${m2.toFixed(2)} m² Wand in der Häuserflucht stehen vor dem Nachbarhaus`);
    nebenan = Math.max(nebenan, m2);
  }
}
const SPALT = 0.1; // (so viel lässt der Plan zwischen zwei Türmen, tiefer als drei Meter sieht niemand hinein)
const paare = new Set(Object.values(HOCHHAUS_STAEDTE).flatMap(({ art = [] }) => art.flatMap((a) => art.filter((b) => b !== a).map((b) => `${a} ${b}`))));
let turmPaar = 0;
for (const paar of paare) {
  const [links, rechts] = paar.split(' ');
  const mitte = (city.info(links).w + city.info(rechts).w) / 2 + SPALT; // (so weit rechts von links steht die Mitte von rechts)
  let m2 = 0;
  const R = stirnen(rechts, false);
  for (const [z, x0, x1, y0, y1] of stirnen(links, false)) for (const [z2, a0, a1, b0, b1] of R) {
    const [breit, hoch] = [Math.min(x1, a1 + mitte) - Math.max(x0, a0 + mitte), Math.min(y1, b1) - Math.max(y0, b0)];
    if (z > -3 && Math.abs(z - z2) < 0.004 && breit > 0 && hoch > 0) m2 = Math.max(m2, breit * hoch);
  }
  ok(m2 < 0.05, `${links} neben ${rechts}: ${m2.toFixed(2)} m² in derselben Ebene`);
  turmPaar = Math.max(turmPaar, m2);
}
ok(paare.size > 100, `nur ${paare.size} Turmpaare geprüft`);
for (const [art, B] of Object.entries(BUDGET)) {
  const a = arten[art];
  ok(a?.n >= (art === 'Hochhaus' ? 16 : 150), `${art}: nur ${a?.n ?? 0} gefunden`);
  if (a) ok(a.nah / a.n <= B[0] && a.fern / a.n <= B[2], `${art}: im Mittel ${Math.round(a.nah / a.n)} Dreiecke nah und ${Math.round(a.fern / a.n)} fern (höchstens ${B[0]} und ${B[2]})`);
}

// --- 4. Jede Großstadt ----------------------------------------------------------------------------------------------
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const FLUCHT = STREET.pave; // Hausflucht, Meter hinter dem Bordstein
const planVon = (p, s0 = 5000, mehr = {}) => {
  const len = townLen(p.pop);
  return townPlan(city, { kind: 'stadt', place: p.i, s0, s1: s0 + len, spotS: s0 + Math.round(len * 0.6), frame: 7, ...mehr });
};
/** Die Häuser an der Flucht einer Seite, der Straße nach: [{ it, u0, u1, h }]. */
const zeile = (plan, side) => plan.items.filter((it) => !it.tiefe && HAUS.has(city.info(it.name).kind) && Math.abs((side > 0 ? it.x - STREET.curbR : STREET.curbL - it.x) - FLUCHT) < 0.6)
  .map((it) => {
    const { w, h } = city.info(it.name);
    return { it, u0: -it.z - w / 2, u1: -it.z + w / 2, h };
  }).sort((a, b) => a.u0 - b.u0);
// neben einer Sichtlücke stehen Altstadthäuser; was nach dem letzten übrig bleibt, macht sie breiter, höchstens um so viel
const ALT = 6;
/** Was der Fluss mit seinen Ufern und dem, was daran steht, auf einer Seite der Straße belegt. */
const UFER = (river, side) => {
  const x = side > 0 ? STREET.curbR + 12 : STREET.curbL - 12;
  const [a, b] = riverSpan(river, x, x);
  return [a - 60, b + 60];
};
const LAEDEN = [...NAMEN.filter((n) => n.startsWith('shop')), 'hotel', 'cinema', 'deptStore'];
/** Woraus das Bild einer Stadt besteht, je Bauweise, Ton und Baumart ihr Anteil an der Breite: { 'gruenderzeit|e8d9b0': 0.04 … } */
function fingerabdruck(plan) {
  const out = {};
  let summe = 0;
  for (const it of plan.items) {
    if (it.tiefe) continue;
    const name = it.name.replace(/-(platz|kai|hof)$/, '');
    const art = artVon(name);
    if (it.name.endsWith('-hof')) ok(art === 'Stadthaus', `${it.name} fehlt im Stadtvergleich`);
    if (!art && city.info(it.name).kind !== 'tree') continue;
    const k = `${name.replace(/-(eck[rl]|stufe)$/, '')}|${it.tint ?? ''}`;
    const w = art ? city.info(it.name).w : 6;
    out[k] = (out[k] ?? 0) + w;
    summe += w;
  }
  for (const k of Object.keys(out)) out[k] /= summe;
  return out;
}
const bilder = [];
for (const p of gross) {
  if (nur && !nur.includes(p.name)) continue;
  const plan = planVon(p);
  const len = plan.len ?? townLen(p.pop);
  const namen = plan.items.map((it) => it.name);
  // Von wo man auch kommt, es ist dieselbe Stadt (die Meter der Fahrt haben dann andere Rundungsfehler)
  const anders = planVon(p, 1000.3).items;
  const fremd = plan.items.findIndex((a, i) => a.name !== anders[i]?.name || a.tint !== anders[i].tint || Math.abs(a.x - anders[i].x) + Math.abs(a.z - anders[i].z) > 0.001);
  ok(fremd < 0 && anders.length === plan.items.length, `${p.name}: Kommt man anderswoher, steht statt ${plan.items[fremd]?.name} dort ${anders[fremd]?.name}`);
  // Hochhäuser und Läden
  const soll = hochhaeuserIn(p.key).zahl;
  const tuerme = plan.items.filter((it) => HOCHHAUS_MASSE[it.name] && !it.ufer).length; // (weiter weg am Fluss: stadtufer-test)
  ok(tuerme === soll, `${p.name}: ${tuerme} Hochhäuser statt ${soll}`);
  const laeden = new Set(namen.map((n) => n.split('@')[0]));
  for (const n of LAEDEN) ok(laeden.has(n), `${p.name}: kein ${n}`);
  // Haus an Haus
  const pflaster = plan.items.filter((it) => /^plaza/.test(it.name)).map((it) => aabb(it.fp));
  let [breite, hoehe, doppelt, quer] = [0, 0, 0, 0];
  for (const side of [1, -1]) {
    const z = zeile(plan, side);
    z.forEach((h, i) => {
      breite += h.u1 - h.u0;
      hoehe += (h.u1 - h.u0) * h.h;
      const n = z[i + 1];
      if (!n) return;
      const luecke = n.u0 - h.u1;
      ok(luecke > -0.02, `${p.name}: ${h.it.name} und ${n.it.name} bei u ${Math.round(h.u1)} stehen ineinander`);
      if (luecke < 0.45) {
        if (h.it.name === n.it.name) doppelt++;
        return;
      }
      if (Math.abs(luecke - 12) < 0.7) {
        quer++;
        return;
      }
      // eine größere Lücke: Was davon nicht Platz (mit dem gepflasterten Stück davor), Sichtlücke, Ladepark oder Fluss ist, wäre
      // ein Loch
      const frei = [
        ...plan.squares.filter((q) => q.side === side).map((q) => [q.u0 - 1, q.u1 + 1]),
        ...pflaster.filter((b) => (b[0] > STREET.curbR) === (side > 0)).map((b) => [-b[3], -b[2]]),
        ...plan.tiefe.sicht.filter((v) => v.side === side).map((v) => [v.u0 - ALT, v.u1 + ALT]),
        ...(plan.charge && side > 0 ? [[plan.charge.park[2], plan.charge.park[3]].map((z) => -z).sort((a, b) => a - b)] : []).map(([a, b]) => [a - 4, b + 2]),
        ...(plan.river ? [UFER(plan.river, side)] : []),
        // (Hamburg: neben dem Hafen steht am Gehweg der erste Speicher der Uferfront, dahinter ist 5 m Pflaster: ufer-plan.js)
        ...plan.items.filter((it) => it.ufer).map((it) => aabb(it.fp)).filter((b) => (side > 0 ? b[0] - STREET.curbR : STREET.curbL - b[1]) < FLUCHT + 3).map((b) => [-b[3] - 5, -b[2] + 5]),
      ].sort((a, b) => a[0] - b[0]);
      let [bis, loch] = [h.u1, 0];
      for (const [a, b] of [...frei, [n.u0, n.u0]]) {
        loch = Math.max(loch, Math.min(a, n.u0) - bis);
        bis = Math.max(bis, b);
      }
      ok(loch < 1.6, `${p.name}: ${loch.toFixed(1)} m Loch in der Häuserzeile zwischen ${h.it.name} und ${n.it.name} (${side > 0 ? 'rechts' : 'links'}, u ${Math.round(h.u1)} bis ${Math.round(n.u0)})`);
    });
  }
  ok(hoehe / breite >= 20, `${p.name}: Die Häuserzeile ist im Mittel nur ${(hoehe / breite).toFixed(1)} m hoch`);
  ok(doppelt <= 2, `${p.name}: ${doppelt}-mal stehen zwei gleiche Häuser nebeneinander`);
  ok(quer >= 5, `${p.name}: nur ${quer} Querstraßen`);
  // Die Allee: am Bordstein, im Abstand ihrer Stadt (Haltestellen, parkende Wagen, Laternen und Plätze lassen Lücken), nie vor
  // einer Querstraße; in den Städten ohne Allee steht dort kein Baum. In der Einmündung parkt auch niemand, und es stehen
  // weder Briefkasten noch Fahrradständer darin (vor dem 24.12.2026 war das in 144 von 858 so)
  const { baum } = stadtbild(p.key);
  const amBordstein = plan.items.filter((it) => !it.tiefe && city.info(it.name).kind === 'tree' && Math.abs((it.x > 7 ? it.x - STREET.curbR : STREET.curbL - it.x) - 2.05) < 0.3);
  const voll = baum ? (amBordstein.length * baum.abstand) / (2 * len) : 0;
  if (baum) {
    ok(voll > 0.35, `${p.name}: In der Allee stehen nur ${amBordstein.length} Bäume (alle ${baum.abstand} m einer)`);
    ok(amBordstein.every((it) => baum.arten.includes(it.name)), `${p.name}: In der Allee steht auch ${amBordstein.find((it) => !baum.arten.includes(it.name))?.name}`);
  } else ok(!amBordstein.length, `${p.name}: ${amBordstein.length} Bäume am Bordstein, die Stadt hat keine Allee`);
  for (const q of plan.tiefe.quer) {
    const t = amBordstein.find((it) => (it.x > 7) === (q.side > 0) && Math.abs(-it.z - q.u) < 6);
    ok(!t, `${p.name}: Ein Baum steht in der Querstraße bei u ${q.u}`);
    const wagen = plan.items.find((it) => city.info(it.name).kind === 'car' && (it.x > 7) === (q.side > 0) && Math.abs(-it.z - q.u) < 6 && Math.abs(it.x - 7.45) < 7);
    ok(!wagen, `${p.name}: ${wagen?.name} parkt in der Querstraße bei u ${q.u}`);
    const klein = plan.items.find((it) => city.info(it.name).kind === 'small' && !it.walker && (it.x > 7) === (q.side > 0) && Math.abs(-it.z - q.u) < 4.5 && Math.abs(it.x - 7.45) < 8.6);
    ok(!klein, `${p.name}: ${klein?.name} steht mitten in der Einmündung bei u ${q.u}`);
  }
  // vor keinem Ladenschild steht etwas so Hohes (was weiter weg ist, Bäume und die Laternen am Rand eines Platzes, zeichnet das
  // Beweisfoto nicht)
  const hoch = plan.items.filter((it) => !it.tiefe && it.fp?.h > 3 && !HAUS.has(city.info(it.name).kind) && !['tree', 'person', 'ground'].includes(city.info(it.name).kind));
  for (const h of plan.items) {
    const { schilder } = city.info(h.name);
    if (!schilder || h.tiefe) continue;
    const [c, s] = [Math.cos(h.ry), Math.sin(h.ry)];
    for (const it of hoch) {
      const { cx, cz, hw, hd } = it.fp.thin ?? it.fp; // (die Laterne steht dort mit ihrem Mast)
      const [dx, dz] = [cx - h.x, cz - h.z];
      const [x, z] = [dx * c - dz * s, dx * s + dz * c];
      const davor = z > 0 && z - hd < BEWEIS.frei && schilder.some(([a, b, y]) => it.y - h.y + it.fp.h > y && x + hw > a && x - hw < b);
      ok(!davor, `${p.name}: Vor dem Schild von ${h.name} steht ${it.name} (u ${Math.round(-it.z)})`);
    }
  }
  // Die kleinen Brunnenplätze: wo (u mit dem Vorzeichen der Seite), und wer in die Stadt will, fährt an fast allen vorbei
  const [haupt] = plan.squares;
  const plaetze = plan.squares.filter((q) => q.kind === 'extra').map((q) => ({ side: q.side, u: (q.u0 + q.u1) / 2 }));
  const zahl = SPECIAL[p.key] ?? SPECIAL[p.name] ? 2 : 3;
  ok(plaetze.length === zahl, `${p.name}: ${plaetze.length} kleine Brunnenplätze statt ${zahl}`);
  ok(plaetze.filter((q) => q.u > haupt.u0).length <= 1, `${p.name}: Hinter dem Hauptplatz liegt mehr als ein kleiner Brunnenplatz`);
  // (beginnt die Fahrt hier, liegt der Hauptplatz vorn im Ort, und gefahren wird nur das Stück dahinter)
  const start = planVon(p, -300, { start: true, spotS: 0 }).squares;
  ok(start.filter((q) => q.kind === 'extra' && q.u0 > start[0].u1).length === zahl, `${p.name}: Am Start der Fahrt liegen nicht alle ${zahl} kleinen Brunnenplätze am Weg`);
  bilder.push({ p, art: fingerabdruck(plan), plaetze });
  if (process.env.ZEIGE) console.log(p.name, '·', (hoehe / breite).toFixed(1), 'm hoch,', tuerme, 'Hochhäuser,', quer, 'Querstraßen,', amBordstein.length, 'Bäume', baum ? `(${Math.round(100 * voll)} % der Allee)` : '(keine Allee)', doppelt ? `, ${doppelt} doppelt` : '');
}

// --- 5. Keine zwei Städte sehen gleich aus --------------------------------------------------------------------------
/** Wie viel zwei Mischungen gemeinsam haben, 0 bis 1. */
const gemeinsam = (a, b) => Object.entries(a).reduce((s, [k, v]) => s + Math.min(v, b[k] ?? 0), 0);
let naechste = { wert: 0 };
bilder.forEach((a, i) => bilder.slice(i + 1).forEach((b) => {
  const wert = gemeinsam(a.art, b.art);
  if (wert > naechste.wert) naechste = { wert, a: a.p.name, b: b.p.name };
  ok(wert < 0.7, `${a.p.name} und ${b.p.name} sehen sich zu ähnlich: ${Math.round(100 * wert)} % der Häuser, Farben und Bäume gemeinsam`);
  const gleich = a.plaetze.length === b.plaetze.length && a.plaetze.every((q) => b.plaetze.some((r) => r.side === q.side && Math.abs(r.u - q.u) < 20));
  ok(!gleich, `${a.p.name} und ${b.p.name} haben ihre kleinen Brunnenplätze an denselben Stellen`);
}));
// auf keinen 40 Metern einer Straßenseite hat ein Viertel der Städte einen
for (const side of [1, -1]) for (let u = 0; u < 1200; u += 20) {
  const da = bilder.filter(({ plaetze }) => plaetze.some((q) => q.side === side && q.u >= u && q.u < u + 40));
  ok(nur || da.length < 0.25 * bilder.length, `${da.length} Städte haben ${side > 0 ? 'rechts' : 'links'} bei u ${u} bis ${u + 40} einen kleinen Brunnenplatz`);
}

// --- 6. Die übrigen Orte bleiben, wie sie sind ----------------------------------------------------------------------
if (!nur) for (const p of places) {
  if (gross.includes(p)) continue;
  const it = planVon(p).items.find((i) => artVon(i.name) || i.name.startsWith('hinterHoch'));
  ok(!it, `${p.name}: ${it?.name} gehört nur in die Großstädte`);
}
if (fails > 40) console.log(`… und ${fails - 40} weitere`);
if (process.env.ZEIGE) console.log(`höchstens ${hellste.toFixed(1)} m² Licht durch ein Haus, streifend ${(fuge * 1e4).toFixed(0)} cm² (${streift} Häuser); vor dem Nachbarn ${nebenan.toFixed(2)} m², zwischen zwei Türmen ${turmPaar.toFixed(2)} m²`);
console.log(`grossstadt-test: ${bilder.length} Großstädte, am ähnlichsten ${naechste.a} und ${naechste.b} (${Math.round(100 * naechste.wert)} % gemeinsam), ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

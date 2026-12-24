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
const wieSie = new Map();
for (const p of gross) {
  const { bau, art, farben, baum } = stadtbild(p.key);
  const k = JSON.stringify([bau, art, farben, baum]);
  ok(!wieSie.has(k), `${p.name} und ${wieSie.get(k)} haben dasselbe Stadtbild`);
  wieSie.set(k, p.name);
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
const TEILE = ['tint', 'fixed', 'gloss', 'water', 'light', 'roof'];
const tris = (g) => TEILE.reduce((n, k) => n + (g?.[k] ? g[k].attributes.position.count / 3 : 0), 0);
// Art → [Mittel nah, höchstens nah, Mittel fern, höchstens fern, Höhe ab]
const BUDGET = {
  Stadthaus: [2050, 3100, 660, 1300, 20],
  Eckhaus: [2600, 3600, 880, 1600, 20],
  Hochhaus: [2000, 4200, 780, 1100, 60],
};
const artVon = (name) => (HOCHHAUS_MASSE[name] ? 'Hochhaus' : /-gross-eck[rl]$/.test(name) ? 'Eckhaus' : /-gross$/.test(name) ? 'Stadthaus' : null);
/**
 * Wie viele Quadratmeter Licht durch ein Haus fallen, wenn die Sonne in Richtung [x, y, z] scheint, in Feldern von su × sv Metern
 * gezählt: { licht, innen }. licht: Strahlen, die auf keine Fläche von vorn treffen, aber innen auf eine Wand (ein dichtes Haus
 * hat nur die dünnen Kanten von Balkonen und Schildern); innen: die davon, die durch den Körper gehen, info: seine Maße.
 */
function durchschein(g, [x, y, z], [su, sv], { w, d, eaves }) {
  const l = Math.hypot(x, z);
  const lang = Math.hypot(x, y, z);
  const [u, v] = [[z / l, 0, -x / l], [(-y * x) / l, l, (-y * z) / l].map((q) => q / lang)];
  const ecken = []; // je Dreieck sechs Zahlen, in Feldern
  for (const k of ['tint', 'fixed', 'roof']) {
    const p = g[k]?.attributes.position.array ?? [];
    for (let i = 0; i < p.length; i += 3) ecken.push((u[0] * p[i] + u[2] * p[i + 2]) / su, (v[0] * p[i] + v[1] * p[i + 1] + v[2] * p[i + 2]) / sv);
  }
  const rand = [[Infinity, -Infinity], [Infinity, -Infinity]];
  ecken.forEach((e, i) => {
    const r = rand[i % 2];
    if (e < r[0]) r[0] = e;
    if (e > r[1]) r[1] = e;
  });
  const [s0, t0] = rand.map(([a]) => Math.floor(a));
  const breit = Math.ceil(rand[0][1]) - s0 + 1;
  const raster = new Uint8Array(breit * (Math.ceil(rand[1][1]) - t0 + 1)); // 1 von vorn getroffen, 2 von hinten, 3 beides
  for (let i = 0; i < ecken.length; i += 6) {
    const [ax, ay, bx, by, cx, cy] = [ecken[i] - s0, ecken[i + 1] - t0, ecken[i + 2] - s0, ecken[i + 3] - t0, ecken[i + 4] - s0, ecken[i + 5] - t0];
    const f = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(f) < 1e-6) continue;
    const seite = f > 0 ? 2 : 1;
    const [sBis, tBis] = [Math.floor(Math.max(ax, bx, cx)), Math.floor(Math.max(ay, by, cy))];
    for (let t = Math.ceil(Math.min(ay, by, cy)); t <= tBis; t++) for (let s = Math.ceil(Math.min(ax, bx, cx)); s <= sBis; s++) {
      if (((bx - ax) * (t - ay) - (by - ay) * (s - ax)) * f < -1e-9 || ((cx - bx) * (t - by) - (cy - by) * (s - bx)) * f < -1e-9 || ((ax - cx) * (t - cy) - (ay - cy) * (s - cx)) * f < -1e-9) continue;
      raster[t * breit + s] |= seite;
    }
  }
  // (ohne die gerundeten Hausecken)
  const koerper = [[-w / 2 + 0.16, w / 2 - 0.16, x], [0.2, eaves - 0.03, y], [-d + 0.16, -0.16, z]];
  let licht = 0;
  let innen = 0;
  for (let i = 0; i < raster.length; i++) {
    if (raster[i] !== 2) continue;
    licht++;
    const [p, q] = [((i % breit) + s0) * su, (Math.floor(i / breit) + t0) * sv]; // ein Punkt des Strahls: p · u + q · v
    let [von, bis] = [-Infinity, Infinity];
    koerper.forEach(([lo, hi, r], a) => {
      const o = p * u[a] + q * v[a];
      von = Math.max(von, Math.min((lo - o) / r, (hi - o) / r));
      bis = Math.min(bis, Math.max((lo - o) / r, (hi - o) / r));
    });
    if (bis > von) innen++;
  }
  return { licht: licht * su * sv, innen: innen * su * sv };
}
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
const arten = {};
let hellste = 0;
let streift = 0;
let fuge = 0;
for (const name of city.town.list()) {
  const art = artVon(name);
  if (!art) continue;
  const v = [tris(city.town.geo(name, false)), tris(city.town.geo(name, true))];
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
    if (it.tiefe || !(artVon(it.name) || (city.info(it.name).kind === 'tree'))) continue;
    const k = `${it.name.replace(/-eck[rl]$/, '')}|${it.tint ?? ''}`;
    const w = artVon(it.name) ? city.info(it.name).w : 6;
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
  const tuerme = namen.filter((n) => HOCHHAUS_MASSE[n]).length;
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
  // einer Querstraße; in den Städten ohne Allee steht dort kein Baum. In der Einmündung parkt auch niemand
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
if (process.env.ZEIGE) console.log(`höchstens ${hellste.toFixed(1)} m² Licht durch ein Haus, streifend ${(fuge * 1e4).toFixed(0)} cm² (${streift} Häuser)`);
console.log(`grossstadt-test: ${bilder.length} Großstädte, am ähnlichsten ${naechste.a} und ${naechste.b} (${Math.round(100 * naechste.wert)} % gemeinsam), ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

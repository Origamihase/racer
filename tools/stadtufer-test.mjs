// Flussufer in Frankfurt, Köln und Hamburg (Eigentümer, 24.12.2026: „Frankfurt am Main und andere Großstädte müssen mehr nach
// Großstadt aussehen“, dazu „Wenn du Städte optimierst, sieh dir bitte vorher das Original an“). Vorher war die Stadt von der
// Brücke aus ein schmaler Streifen Häuser, links und rechts davon lag Wiese. Geprüft:
//   1. Die Tabelle (kit/ufer-plan.js): Jede Stadt mit einem Fluss steht darin, keine andere, und alles, was sie nennt, gibt es.
//   2. Die Häuser (kit/uferhaus.js): ihr Budget an Dreiecken; nah und fern dieselbe Form (sonst gingen beim Näherkommen Lichter
//      an und aus); durch keines scheint die Sonne; die beiden Kirchtürme sind so hoch wie die echten.
//   3. Die Pläne: Am jenseitigen Ufer steht Haus an Haus, soweit man von der Brücke aus sieht,
//      jede Lücke ist eine Querstraße, die Sicht auf ein Wahrzeichen oder ein Turm. Nichts steht im Wasser, auf dem Uferweg, auf
//      der Straße oder in etwas anderem. Vor jedem Haus und in jeder Lücke liegt Pflaster, keine zwei Flächen liegen
//      übereinander. Die Uferstraße ist frei bis an den Gehweg der Straße, auf ihr stehen nur Wagen. Der Kirchturm ragt über die Dächer, wo man ihn von der Brücke aus sieht. In der ganzen Stadt
//      stehen höchstens so viele Hochhäuser wie in Wirklichkeit. Derselbe Ort bekommt immer denselben Plan.
//   4. In allen anderen Orten gibt es nichts davon, auch nicht, wenn die Fahrt in einer der drei beginnt (dann fließt kein Fluss).
// node tools/stadtufer-test.mjs
import { installDom } from './lib/fakedom.mjs';
import { TEILE, durchschein, tris } from './lib/durchschein.mjs';
import { ineinander } from './lib/grundriss.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { RIVERS, riverAlong, riverCross } = await import('../src/map/rivers.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { UFER } = await import('../src/world/kit/ufer-plan.js');
const { UFERHAEUSER } = await import('../src/world/kit/uferhaus.js');
const { HOCHHAUS_MASSE, HOCHHAUS_STAEDTE } = await import('../src/world/kit/hochhaus-liste.js');

const city = createCityKit(W);
let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  fails++;
  if (fails <= 40) console.log('FEHLER: ' + text);
};
const f1 = (x) => x.toFixed(1);

// --- 1. Die Tabelle ---------------------------------------------------------------------------------------------------
ok(Object.keys(UFER).sort().join() === Object.keys(RIVERS).sort().join(), `Städte mit Fluss: ${Object.keys(RIVERS).join(', ')}, mit Häusern am Ufer: ${Object.keys(UFER).join(', ')}`);
for (const [key, u] of Object.entries(UFER)) {
  for (const n of [...u.bau, ...u.fronten.flatMap((f) => f.bau ?? []), ...[u.turm, ...(u.hoch ?? [])].filter(Boolean).map((t) => t[0])]) ok(city.kitOf(n)?.list().includes(n), `${key}: Das Haus ${n} gibt es nicht`);
  ok(u.bau.every((n, i) => n !== u.bau[(i + 1) % u.bau.length]), `${key}: Zwei gleiche Häuser stehen in der Reihe nebeneinander`);
  // (von der Mitte der Brücke aus sieht man das jenseitige Ufer bis 300 m neben der Straße, das diesseitige nur zur Seite)
  for (const sg of [1, -1]) for (const dir of [1, -1]) {
    const bis = Math.max(0, ...u.fronten.filter((f) => f.sg === sg && f.dir === dir).map((f) => f.bis));
    ok(bis >= (sg > 0 ? 300 : 150), `${key}: ${sg > 0 ? 'jenseits' : 'diesseits'} ${dir > 0 ? 'rechts' : 'links'} reichen die Häuser nur ${bis} m weit`);
  }
}

// --- 2. Die Häuser ------------------------------------------------------------------------------------------------------
const TURM = { uferDomturm: 94.75, uferMartin: 75.2 }; // Meter, plan/ORTE.md
const zahlen = [];
for (const name of Object.keys(UFERHAEUSER)) {
  const [nah, fern] = [city.town.geo(name, false), city.town.geo(name, true)];
  const n = tris(nah);
  ok(n === tris(fern), `${name}: nah ${n} Dreiecke, fern ${tris(fern)}. Es soll dieselbe Form sein`);
  if (TURM[name]) {
    const h = Math.max(...TEILE.flatMap((k) => (nah[k] ? [nah[k].boundingBox ?? (nah[k].computeBoundingBox(), nah[k].boundingBox)] : [])).map((b) => b.max.y));
    ok(n <= 900, `${name}: ${n} Dreiecke`);
    ok(h >= TURM[name] - 0.2 && h < TURM[name] + 2.6, `${name}: ${f1(h)} m hoch, in Wirklichkeit ${TURM[name]} m`);
    continue;
  }
  zahlen.push(n);
  ok(n <= 560, `${name}: ${n} Dreiecke, höchstens 560`);
  for (const [woher, sonne, feld] of [
    ['von hinten', [0.45, -0.75, 1], [0.25, 0.25]], ['von der Seite', [1, -0.8, 0.25], [0.25, 0.25]], ['von vorn', [-0.45, -0.75, -1], [0.25, 0.25]],
    ['an der Wand entlang', [0.065, -0.757, 1], [0.1, 0.03]], ['von vorn an der Wand entlang', [-0.065, -0.757, -1], [0.1, 0.03]],
  ]) {
    const { innen } = durchschein(nah, sonne, feld, city.info(name));
    ok(innen < 0.2, `${name}: Die Sonne scheint ${woher} hindurch, auf ${innen.toFixed(2)} m²`);
  }
}
const mittel = zahlen.reduce((s, x) => s + x, 0) / zahlen.length;
ok(mittel < 340, `Häuser am Ufer: im Mittel ${mittel.toFixed(0)} Dreiecke`);

// --- 3. Die Pläne ---------------------------------------------------------------------------------------------------------
const planVon = (p, s0 = 5000, mehr = {}) => {
  const len = townLen(p.pop);
  return townPlan(city, { kind: 'stadt', place: p.i, s0, s1: s0 + len, spotS: s0 + Math.round(len * 0.6), frame: 7, ...mehr });
};
const FEST = new Set(['village', 'shop', 'town', 'city', 'region', 'landmark']);
const hw = (STREET.curbR - STREET.curbL) / 2 + STREET.pave;
const last = [];
for (const [key, tafel] of Object.entries(UFER)) {
  const p = places.find((q) => q.key === key);
  const plan = planVon(p);
  const bild = (q) => q.items.filter((it) => it.ufer).map((it) => `${it.name} ${it.tint} ${f1(it.x)} ${f1(it.z)}`).join('|');
  ok(bild(plan) === bild(planVon(p, 1000.3)), `${key}: Kommt man anderswoher, stehen andere Häuser am Ufer`);
  const was = key;
  const r = plan.river;
  const info = (it) => city.info(it.name);
  // Kasten in Flusskoordinaten: x0 … x1 längs, d0 … d1 vom Wasser weg (sg: Ufer)
  const lage = (it) => {
    const [X, D] = [riverAlong(r, it.x, -it.z), riverCross(r, it.x, -it.z)];
    const { w, d } = info(it);
    return { it, sg: Math.sign(D), x0: X - w / 2, x1: X + w / 2, d0: Math.abs(D) - r.half, d1: Math.abs(D) - r.half + d };
  };
  // … und zurück: der Grundriss eines Kastens [x0, x1, D0, D1] in Flusskoordinaten
  const grund = ([x0, x1, d0, d1]) => {
    const [X, D] = [(x0 + x1) / 2, (d0 + d1) / 2];
    return { cx: r.x + X * r.cos - D * r.sin, cz: -(r.u + X * r.sin + D * r.cos), hw: (x1 - x0) / 2, hd: (d1 - d0) / 2, ang: r.ang };
  };
  // Bis zum 30.12.2026 wuchsen in Köln und Hamburg am fernen Ufer Bäume ineinander.
  const baeume = plan.items.filter((it) => info(it).kind === 'tree');
  ok(baeume.length > 60, `${was}: nur ${baeume.length} Bäume`);
  baeume.forEach((a, i) => { for (const c of baeume.slice(0, i)) ok(Math.hypot(a.x - c.x, a.z - c.z) >= 2, `${was}: Bei ${f1(a.x)}, ${f1(-a.z)} stehen zwei Bäume ineinander`); });
  const haeuser = plan.items.filter((it) => it.ufer).map(lage);
  const fest = plan.items.filter((it) => FEST.has(info(it).kind) && !it.ufer);
  ok(haeuser.length >= 45, `${was}: nur ${haeuser.length} Häuser am Ufer`);
  haeuser.forEach((h, i) => {
    const wo = `${was}: ${h.it.name} (längs ${f1((h.x0 + h.x1) / 2)}, ${h.sg > 0 ? 'jenseits' : 'diesseits'})`;
    ok(h.d0 >= r.bank, `${wo} steht ${f1(h.d0)} m hinter dem Wasser, auf dem Uferweg`);
    for (const X of [h.x0, h.x1]) for (const d of [h.d0, h.d1]) {
      const quer = X * r.cos - h.sg * (r.half + d) * r.sin; // seitlich neben der Straßenmitte
      ok(Math.abs(quer) > hw && Math.sign(quer) === Math.sign(h.x0 + h.x1), `${wo} ragt auf die Straße`);
    }
    ok(!haeuser.some((o, j) => j > i && ineinander(o.it.fp, h.it.fp)), `${wo} steht in einem anderen Haus am Ufer`);
    const drin = fest.find((o) => ineinander(o.fp, h.it.fp));
    ok(!drin, `${wo} steht in ${drin?.name}`);
    const baum = plan.items.find((o) => info(o).kind === 'tree' && ineinander({ ...o.fp, hw: 0.4, hd: 0.4 }, h.it.fp, 0));
    ok(!baum, `${wo}: ein Baum steht im Haus`);
  });
  // Haus an Haus: Die Front deckt das jenseitige Ufer bis dorthin, wo man sie noch sieht
  const sicht = (X, D) => {
    const [x, u] = [r.x + X * r.cos - D * r.sin, r.u + X * r.sin + D * r.cos];
    return plan.tiefe.sicht.some((v) => (v.side > 0) === (x > r.x) && u > v.u0 - 8 && u < v.u1 + 8);
  };
  for (const f of tafel.fronten) {
    const reihe = haeuser.filter((h) => h.sg === f.sg && Math.abs(h.d0 - f.hinter - 0.15) < 0.25 && (h.x0 + h.x1) * f.dir > 0)
      .map((h) => (f.dir > 0 ? { ...h, a: h.x0, e: h.x1 } : { ...h, a: -h.x1, e: -h.x0 })).filter((h) => h.a >= (f.von ?? 0) - 1 && h.a <= f.bis).sort((a, b) => a.a - b.a);
    const wo = `${was}, ${f.sg > 0 ? 'jenseits' : 'diesseits'} ${f.dir > 0 ? 'rechts' : 'links'} ab ${f.von ?? 'der Straße'}`;
    ok(reihe.length > 1, `${wo}: ${reihe.length} Häuser`);
    if (reihe.length < 2) continue;
    const breit = reihe.reduce((s, h) => s + h.e - h.a, 0);
    const strecke = reihe.at(-1).e - reihe[0].a;
    ok(breit / strecke > 0.75, `${wo}: nur ${((100 * breit) / strecke).toFixed(0)} % der Front bebaut`);
    ok(reihe.at(-1).e >= f.bis - 14, `${wo}: Die Front endet bei ${f1(reihe.at(-1).e)} statt bei ${f.bis} m`);
    const ecke = (f.dir * (f.dir * hw + f.sg * (r.half + f.hinter + (f.sg * f.dir * r.sin > 0 ? 16 : 0)) * r.sin)) / r.cos;
    for (const [i, h] of reihe.entries()) {
      const von = i ? reihe[i - 1].e : f.von ?? ecke;
      const luecke = h.a - von;
      const mitte = f.dir * (h.a - luecke / 2);
      const turm = haeuser.some((o) => o.sg === f.sg && o.d0 < f.hinter + 20 && o.x0 < mitte && o.x1 > mitte && o !== h);
      const steht = fest.some((o) => { const q = lage(o); return q.sg === f.sg && q.x0 - 9 < mitte && q.x1 + 9 > mitte && q.d0 < f.hinter + 30 && q.d1 > f.hinter - 12; });
      ok(luecke < 13 || turm || steht || sicht(mitte, f.sg * (r.half + f.hinter + 4)), `${wo}: ${f1(luecke)} m Lücke vor ${h.it.name} bei ${f1(h.a)}`);
      ok(luecke > -0.02 || !i, `${wo}: ${h.it.name} steht im Nachbarhaus`);
      if (i && luecke < 1) ok(h.it.name !== reihe[i - 1].it.name || h.it.tint !== reihe[i - 1].it.tint, `${wo}: zweimal dasselbe Haus nebeneinander (${h.it.name})`);
      // Brandmauern nur zwischen Nachbarn: Am Ende eines Blocks hat das Haus Fenster
      if (h.it.name.startsWith('ufer') && (luecke > 1 || !reihe[i + 1] || reihe[i + 1].a - h.e > 1)) ok(h.it.name.endsWith('-frei'), `${wo}: ${h.it.name} bei ${f1(h.a)} steht frei und zeigt eine Brandmauer`);
    }
    // Vor jedem Haus Pflaster, bis an die Wand, und in jeder Lücke dazwischen, vom Gehweg der Straße an
    const liegt = (X, D) => plan.riverside.aprons.some((a) => {
      const an = a.X0 ?? (a.lx + D * r.sin) / r.cos;
      return Math.min(an, a.X) <= X && Math.max(an, a.X) >= X && Math.min(a.D0, a.D1) <= D && Math.max(a.D0, a.D1) >= D;
    });
    for (const h of reihe) for (const X of [h.x0 + 0.3, h.x1 - 0.3]) ok(liegt(X, f.sg * (r.half + h.d0 - 0.4)), `${wo}: vor ${h.it.name} bei ${f1(X)} liegt kein Pflaster`);
    for (const d of [1, 5, 9]) {
      const D = f.sg * (r.half + f.hinter + d);
      const rand = (f.dir * (f.dir * hw + D * r.sin)) / r.cos;
      for (let a = f.von ?? rand + 0.2; a < reihe.at(-1).a; a += 0.5) {
        const punkt = grund([f.dir * a - 0.05, f.dir * a + 0.05, D - 0.05, D + 0.05]);
        ok(liegt(f.dir * a, D) || [...haeuser.map((h) => h.it), ...fest].some((it) => ineinander(it.fp, punkt, 0)), `${wo}: ${d} m hinter der Front liegt bei ${f1(a)} kein Pflaster`);
      }
    }
  }
  // Keine zwei gepflasterten Flächen übereinander (sie lägen gleich hoch und flimmerten)
  const flach = plan.riverside.aprons.map((a) => {
    const [an, dort] = [a.D0, a.D1].map((D) => a.X0 ?? (a.lx + D * r.sin) / r.cos);
    ok(Math.min((a.X - an) * a.lx, (a.X - dort) * a.lx) > 0, `${was}: Pflaster ab ${f1(a.D0)} m läuft unter die Straße`);
    return [Math.min(an, a.X), Math.max(an, a.X), Math.min(a.D0, a.D1), Math.max(a.D0, a.D1)];
  });
  flach.forEach((a, i) => flach.slice(i + 1).forEach((b) => ok(!(a[0] < b[1] - 0.01 && b[0] < a[1] - 0.01 && a[2] < b[3] - 0.01 && b[2] < a[3] - 0.01), `${was}: zwei Pflasterflächen übereinander: ${a.map(f1)} und ${b.map(f1)}`)));
  // Darauf liegt auch kein Pflaster des Orts, und auf Fahrbahn und Gehweg der Uferstraße steht nichts als Wagen und Kleinkram
  plan.riverside.aprons.forEach((a, i) => {
    const f = grund(flach[i]);
    const wo = `${was}: auf dem Pflaster ${flach[i].map(f1)}`;
    const belag = plan.items.find((it) => info(it).kind === 'ground' && ineinander(it.fp, f));
    ok(!belag, `${wo} liegt ${belag?.name} bei u ${f1(-(belag?.z ?? 0))}`);
    if (!a.strasse) return;
    const [bahn, weg] = [[a.D0, a.D0 + Math.sign(a.D0) * a.strasse], [a.D0 + Math.sign(a.D0) * a.strasse, a.D1]].map(([p1, p2]) => grund([flach[i][0], flach[i][1], Math.min(p1, p2), Math.max(p1, p2)]));
    for (const it of plan.items) {
      const { kind } = info(it);
      const fp = it.fp.thin ?? it.fp;
      if (kind === 'car' || kind === 'ground' || it.walker) continue;
      ok(!ineinander(fp, bahn), `${was}: ${it.name} steht auf der Uferstraße, bei u ${f1(-it.z)}`);
      if (kind !== 'small') ok(!ineinander({ ...fp, hw: Math.max(0.1, fp.hw - 0.35), hd: Math.max(0.1, fp.hd - 0.35) }, weg), `${was}: ${it.name} steht auf dem Gehweg der Uferstraße, bei u ${f1(-it.z)}`);
    }
  });
  // Wagen: auf der Fahrbahn einer Uferstraße
  const wagen = plan.items.filter((it) => it.tiefe && info(it).kind === 'car' && Math.abs(Math.sin(it.ry - r.ang)) > 0.999).map(lage);
  for (const w of wagen) {
    const X = (w.x0 + w.x1) / 2;
    ok(tafel.fronten.some((f) => f.strasse && f.sg === w.sg && X * f.dir > (f.von ?? 0) && w.d0 > f.strasse + 1.2 && w.d0 < f.strasse + 4.3), `${was}: ${w.it.name} bei ${f1(X)} parkt neben der Uferstraße`);
  }
  // Der Kirchturm: Er steht jenseits, von der Mitte der Brücke aus nicht weiter als 45° neben der Fahrtrichtung, und überragt
  // die Häuser davor wenigstens um die Hälfte
  const turm = haeuser.find((h) => TURM[h.it.name]);
  if (tafel.turm) {
    ok(turm, `${was}: ${tafel.turm[0]} fehlt`);
    if (turm) {
      const vor = Math.max(...haeuser.filter((h) => h.sg === turm.sg && h !== turm && h.d0 < turm.d0 && h.x0 < turm.x1 && h.x1 > turm.x0).map((h) => info(h.it).h));
      ok(turm.sg > 0 && Math.abs(turm.x0 + turm.x1) / 2 < r.half + turm.d0, `${was}: ${turm.it.name} steht zu weit neben der Straße`);
      ok(info(turm.it).h > 2 * vor, `${was}: ${turm.it.name} ragt nur ${f1(info(turm.it).h - vor)} m über die Häuser davor`);
    }
  }
  const tuerme = plan.items.filter((it) => HOCHHAUS_MASSE[it.name]).length;
  const { echt = 0, keins, flach: niedrig } = HOCHHAUS_STAEDTE[key];
  const amUfer = haeuser.filter((h) => HOCHHAUS_MASSE[h.it.name]).length;
  ok(amUfer === (tafel.hoch ?? []).length, `${was}: ${amUfer} von ${(tafel.hoch ?? []).length} Hochhäusern hinter dem Ufer stehen`);
  ok(!amUfer || (!keins && !niedrig && tuerme <= echt), `${was}: ${tuerme} Hochhäuser, in Wirklichkeit ${echt}`);
  const n = haeuser.reduce((s, h) => s + tris(city.kitOf(h.it.name).geo(h.it.name, true)), 0);
  ok(n < 30000, `${was}: ${n} Dreiecke am Ufer`);
  last.push(`${key} ${haeuser.length} Häuser, ${(n / 1000).toFixed(1)}k Dreiecke`);
}

// --- 4. Alle anderen ------------------------------------------------------------------------------------------------------
for (const [i, p] of places.entries()) {
  const start = p.key in UFER;
  if (!start && p.pop < 300000 && i % 25) continue;
  const plan = start ? planVon(p, -300, { start: true, spotS: 0 }) : planVon(p);
  ok(!plan.river && !plan.items.some((it) => it.ufer), `${p.name}${start ? ' als Startort' : ''}: Häuser an einem Ufer, das es nicht gibt`);
}

console.log(`stadtufer-test: ${last.join(' · ')}; je Haus im Mittel ${mittel.toFixed(0)} Dreiecke, ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

// Prüft, wer im Ort wohin geht und wo jemand steht und sitzt (kit/layout.js planWalkers, kit/stadtleben.js lebenPlanen):
// node tools/gehende-test.mjs            jeder dritte Ort, mit gehende2 und gehende3 zusammen alle
// GEHENDE_TEIL=1/1 node tools/gehende-test.mjs   alle Orte am Stück
//
// (In drei Teilen seit dem 30.12.2026: Am Stück brauchte er 620 bis 720 s, und auf einem langsamen Rechner von GitHub brach ihn
// die Grenze von 900 s ab. Ein Teil prüft jeden dritten Ort der Karte, gemischt nach der Reihenfolge der Liste.)
//
// 1. Die Gehenden des Plans. Michael 01.12.2026: „manche Passanten wirken während des Gehens eingefroren“ – Figuren in der
//    Haltung 'walk' standen still mitten im Schritt. Seitdem gilt für jeden Ort der Karte:
//    - keine Figur in Schritthaltung steht still im Plan (plan.items): wer geht, steht in plan.walkers, sonst steht er;
//    - jeder Weg liegt auf dem Gehweg seiner Seite, im Ort, ist mindestens 4 m lang und frei: kein Hindernis des Plans
//      (Bank, Mülleimer, Stehende, Haltestelle) auf seiner Spur, kein anderer Gehender auf demselben Stück.
// 2. Alle, die dazukommen. Michael 23.12.2026: „Ja, die Welt im Spiel soll auch in den Städten lebendig werden“. In jedem Ort,
//    als Durchfahrt und als Startort, tagsüber und nachts, mit und ohne Weihnachtsmarkt:
//    - niemand ist auf der Fahrbahn, in einem Auto, Baum, Mast oder Stand, und niemand steht im anderen;
//    - auf dem Gehweg kommen zwei aneinander vorbei, und keine zwei Runden kreuzen sich;
//    - frei bleibt es vor jedem Brunnen (BrunnenTV), am Kaugummiautomaten und Ladepark, in der Parklücke und vor der ersten
//      Hütte des Weihnachtsmarkts (dort steigt Mini Adam aus) und wo die Fans stehen;
//    - wer sitzt, sitzt auf etwas; nachts sind viel weniger unterwegs und keine Kinder;
//    - es sind viel mehr Leute als vorher, und derselbe Ort hat immer dieselben (kein Wurf aus der Zufallsfolge des Spiels),
//    - geplant wird in kleinen Teilen: Keiner prüft mehr als 400 Stellen, an denen jemand stehen oder gehen könnte.
// Dass niemand in Stufen, Kübeln und Auslagen der Häuser steht oder geht, prüft tools/vorbau-test.mjs, wie sie sich bewegen,
// tools/leben-test.mjs.
import { readFileSync } from 'node:fs';
import { installDom } from './lib/fakedom.mjs';

installDom();

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { STREET, aabb, fanSpot, sightBlockers } = await import('../src/world/kit/layout.js');
const { lebenPlanen, WEG } = await import('../src/world/kit/stadtleben.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { BUCHT_RAND } = await import('../src/world/xxl/marktbucht.js');

// [Nummer, Zahl der Teile]: Dieser Lauf prüft jeden wievielten Ort?
const [TEIL, TEILE] = (process.env.GEHENDE_TEIL ?? '1/3').split('/').map(Number);
if (!(TEIL >= 1 && TEIL <= TEILE)) throw new Error(`GEHENDE_TEIL ${process.env.GEHENDE_TEIL} gibt es nicht`);
// (der Startort und der zweite Plan hängen an der Nummer des Orts: Gezählt wird deshalb in Neunern)
const dran = (i) => Math.floor(i / 9) % TEILE === TEIL - 1;
let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    if (fails <= 40) console.log('FEHLER:', msg);
  }
};
// (zu jedem weiteren Teil gibt es eine Datei, die ihn startet: Sonst bliebe ein Teil der Orte ungeprüft)
if (!process.env.GEHENDE_TEIL) {
  for (let n = 2; n <= TEILE; n++) {
    const text = readFileSync(new URL(`gehende${n}-test.mjs`, import.meta.url), 'utf8');
    ok(text.includes(`process.env.GEHENDE_TEIL = '${n}/${TEILE}'`), `gehende${n}-test.mjs startet nicht Teil ${n} von ${TEILE}`);
  }
}
const city = createCityKit(W);
// (gasse: das Pflaster einer Querstraße, so hoch wie der Gehweg daneben)
const ground = /^(pavement|plaza|lawn|gasse)/;
const MITTE = (STREET.curbL + STREET.curbR) / 2;

// --- 1. Die Gehenden des Plans ---------------------------------------------------------------------------------------
let walkers = 0;
let towns = 0;
for (const [nr, place] of places.entries()) {
  if (!dran(nr)) continue;
  for (const size of [undefined, 'dorf', 'gross']) {
    const plan = city.planTown(place, size ? { size } : {});
    towns++;
    const where = `${place.name} (${plan.size})`;
    ok(Array.isArray(plan.walkers), `${where}: kein plan.walkers`);
    for (const it of plan.items) ok(!/_walk$/.test(it.name), `${where}: ${it.name} steht still im Schritt bei u ${(-it.z).toFixed(1)}`);
    const solid = plan.items.filter((it) => !ground.test(it.name) && it.fp && it.fp.h > 0.1).map((it) => ({ it, b: aabb(it.fp.thin ?? it.fp) }));
    for (const w of plan.walkers) {
      walkers++;
      const side = w.x > MITTE ? 1 : -1;
      const d = side > 0 ? w.x - STREET.curbR : STREET.curbL - w.x;
      ok(d > STREET.strip + 0.3 && d < STREET.pave - 0.3, `${where}: ${w.kind} geht nicht auf dem Gehweg (${d.toFixed(2)} m vom Bordstein)`);
      ok(w.a >= 8 && w.b <= plan.len - 8, `${where}: Weg ${w.a.toFixed(1)}…${w.b.toFixed(1)} reicht aus dem Ort (${plan.len} m)`);
      ok(w.b - w.a >= 4, `${where}: Weg nur ${(w.b - w.a).toFixed(1)} m`);
      ok(w.u0 >= w.a && w.u0 <= w.b, `${where}: Startpunkt ${w.u0} nicht auf dem Weg`);
      const R = 0.4 + (w.kind === 'gassi' ? 0.62 : 0);
      for (const { it, b } of solid) {
        if (b[1] < w.x - R || b[0] > w.x + R) continue;
        const u0 = -b[3];
        const u1 = -b[2];
        ok(u1 < w.a - 0.4 || u0 > w.b + 0.4, `${where}: ${it.name} steht auf dem Weg von ${w.kind} (u ${u0.toFixed(1)}…${u1.toFixed(1)}, Weg ${w.a.toFixed(1)}…${w.b.toFixed(1)})`);
      }
      for (const o of plan.walkers) {
        if (o === w || Math.abs(o.x - w.x) > 2.4) continue;
        ok(o.b <= w.a || o.a >= w.b, `${where}: zwei Gehende auf demselben Stück (${w.a.toFixed(1)}…${w.b.toFixed(1)} und ${o.a.toFixed(1)}…${o.b.toFixed(1)})`);
      }
    }
  }
}
ok(walkers > towns, `nur ${walkers} Gehende in ${towns} Orten`);

// --- 2. Wer dazukommt ------------------------------------------------------------------------------------------------
const abschnitt = (p, start) => {
  const len = townLen(p.pop);
  return start ? { kind: 'stadt', place: p.i, s0: -300, s1: -300 + Math.max(len, 500), start: true, spotS: 0 } : { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
};
// was über den Köpfen hängt oder nur auf dem Boden liegt
const LUFT = /^(lampBanner|xmasBogen|pigeon|guitarCase|fahrbahn)/;
/** Was in diesem Ort steht, als Hüllen [x0, x1, u0, u1, Name]: von Bäumen der Stamm, von Laternen der Mast. */
const steht = (plan) => plan.items.filter((it) => !it.external && !ground.test(it.name) && it.fp && it.fp.h > 0.3 && !LUFT.test(it.name)).map((it) => {
  const [x0, x1, z0, z1] = aabb(it.fp.thin ?? it.fp);
  return [x0, x1, -z1, -z0, it.name];
});
/** Abstand der Stelle (x, u) zum nächsten davon: [Meter, Name], 0: darin. */
function naechstes(fest, x, u) {
  let best = [9, ''];
  for (const [x0, x1, u0, u1, name] of fest) {
    if (u0 > u + best[0] || u1 < u - best[0]) continue;
    const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(u0 - u, 0, u - u1));
    if (d < best[0]) best = [d, name];
  }
  return best;
}
const summe = { orte: 0, vorher: 0, tag: 0, nacht: 0 };
const eng = { steht: 9, geht: 9, paar: 9, spur: 9 };
const los = { dorf: [], klein: [], stadt: [], gross: [] };
let gezogen = 0;
// So oft sieht ein Teil von lebenPlanen nach, was an einer Stelle steht: gezählt an einer Hülle weit weg von allem, die jedes Mal
// mit drankommt. meiste: [am öftesten, Ort]
let stellen = 0;
let meiste = [0, ''];
const WEIT_WEG = Object.defineProperty([1e6, 1e6, 1e6, 1e6], 0, { get: () => (stellen++, 1e6) });
/** Plant das Leben eines Orts wie city.js aufbau, zählt die Würfe aus Math.random und die Stellen je Teil. */
function plane(plan, uhr) {
  const spot = plan.fountains[0] && plan.squares[0] ? fanSpot(plan, city.fanExt()) : null;
  const fans = city.fanExt();
  const platz = spot ? [[spot.x + fans[0] - 0.3, spot.x + fans[1] + 0.3, spot.z + fans[2] - 0.3, spot.z + fans[3] + 0.3]] : [];
  const wurf = Math.random;
  Math.random = () => (gezogen++, wurf());
  const gen = lebenPlanen(plan, city.info, { uhr, platz: [...platz, WEIT_WEG] });
  let teil;
  do {
    stellen = 0;
    teil = gen.next();
    if (stellen > meiste[0]) meiste = [stellen, plan.place.name];
  } while (!teil.done);
  Math.random = wurf;
  return { ...teil.value, platz };
}
function pruefe(wo, plan, { leute, platz }, nachts) {
  const fest = steht(plan);
  const kante = plan.gehweg?.kante ?? (() => STREET.curbL);
  /** Meter hinter dem Bordstein (rechts wie links), negativ: auf der Fahrbahn. */
  const hinter = (x, u) => (x > MITTE ? x - STREET.curbR : kante(u) - x);
  const M = plan.markt;
  const sperren = [...(plan.gehweg?.sperren ?? [])];
  const frei = [...platz.map(([x0, x1, z0, z1]) => [x0, x1, -z1, -z0, 'bei den Fans'])];
  if (M?.bucht) frei.push([STREET.curbR, BUCHT_RAND, M.bucht.u0, M.bucht.u1, 'in der Parklücke']);
  const kauf = M?.huetten[0];
  if (kauf && kauf.ry === 0) frei.push([kauf.x - 1.5, kauf.x + 1.5, -kauf.z - 4.5, -kauf.z - 1.2, 'vor der ersten Hütte']);
  const belegt = (x, u) => frei.find((q) => x > q[0] && x < q[1] && u > q[2] && u < q[3])?.[4];
  const stehende = leute.filter((w) => !w.bahn && !w.weg);
  for (const w of stehende) {
    const was = `${wo}: ${w.art} (${w.tut}) bei x ${w.x.toFixed(1)}, u ${w.u.toFixed(1)}`;
    ok(hinter(w.x, w.u) > 0.3, `${was} steht auf der Fahrbahn oder am Bordstein (${hinter(w.x, w.u).toFixed(2)} m)`);
    ok(!belegt(w.x, w.u), `${was} steht ${belegt(w.x, w.u)}`);
    ok(!sperren.some((q) => q.side === (w.x > MITTE ? 1 : -1) && w.u > q.u0 && w.u < q.u1 && hinter(w.x, w.u) < STREET.pave), `${was} steht, wo der Gehweg frei bleiben soll`);
    ok(plan.fountains.every((f) => f.island || !sightBlockers({ items: [{ fp: { cx: w.x, cz: -w.u, hw: 0.25, hd: 0.25, ang: 0, h: 1.8 } }] }, f).length), `${was} verdeckt einen Brunnen`);
    if (w.tut === 'sitzt') {
      const [d, name] = naechstes(fest.filter((b) => /^(bench|cafeSet|tramStop|cityBusStop)/.test(b[4])), w.x, w.u);
      ok(d < 0.2, `${was} sitzt in der Luft (${name || 'keine Bank'} ${d.toFixed(2)} m daneben)`);
      continue;
    }
    // (wer verkauft, steht in seinem Stand, wer wartet, in der Haltestelle)
    if (w.art === 'markt') continue;
    const [d, name] = naechstes(fest.filter((b) => b[4] !== 'tramStop' && b[4] !== 'cityBusStop'), w.x, w.u);
    eng.steht = Math.min(eng.steht, d);
    ok(d > 0.24, `${was}: nur ${d.toFixed(2)} m bis ${name}`);
  }
  for (const [i, a] of stehende.entries()) {
    for (const b of stehende.slice(i + 1)) {
      const d = Math.hypot(a.x - b.x, a.u - b.u);
      if (d < eng.paar) eng.paar = d;
      ok(d > 0.5, `${wo}: ${a.art} und ${b.art} stehen ineinander (${d.toFixed(2)} m, u ${a.u.toFixed(1)})`);
    }
  }
  // die Runden: Punkte [x, u] der Spuren
  const bahnen = [...new Set(leute.filter((w) => w.bahn).map((w) => w.bahn))];
  for (const b of bahnen) {
    const drauf = leute.filter((w) => w.bahn === b);
    const hund = drauf.some((w) => w.art === 'gassi');
    const name = `${wo}: Runde bei u ${b.P[1].toFixed(0)}`;
    // (alle 0,4 m)
    for (let i = 0; i < b.n; i += 2) {
      const [x, u] = [b.P[i * 2], b.P[i * 2 + 1]];
      const h = hinter(x, u);
      // (auf dem Gehweg erst hinter dem Streifen mit Bäumen und Autos)
      ok(h > (b.side ? WEG.rand - 0.01 : 3), `${name}: geht ${h.toFixed(2)} m hinter dem Bordstein (u ${u.toFixed(1)})`);
      const q = belegt(x, u);
      ok(!q, `${name}: führt ${q} vorbei`);
      const [d, was] = naechstes(fest, x, u);
      eng.geht = Math.min(eng.geht, d);
      ok(d > 0.2, `${name}: ${d.toFixed(2)} m an ${was} vorbei (u ${u.toFixed(1)})`);
      if (b.side) {
        ok(!sperren.some((s) => s.side === b.side && u > s.u0 && u < s.u1), `${name}: geht bei u ${u.toFixed(1)}, wo der Gehweg frei bleiben soll`);
        ok(!plan.fountains.some((f) => !f.island && Math.sign(f.x - MITTE) === b.side && Math.abs(u - f.u) < f.r + 5.5), `${name}: geht bei u ${u.toFixed(1)} durch das Bild von BrunnenTV`);
      }
    }
    ok(b.L > 8 && b.v > 0.5 && b.v < 2.5, `${name}: ${b.L.toFixed(1)} m lang, ${b.v.toFixed(2)} m/s`);
    ok(drauf.length > 0 && drauf.filter((w) => w.art === 'gassi').length <= 1, `${name}: ${drauf.length} Leute, Hund ${hund}`);
    // wer hintereinander geht, tritt sich nicht auf die Füße: die Gruppen halten Abstand
    const plaetze = [...new Set(drauf.filter((w) => !w.eile).map((w) => w.s0))].sort((a, q) => a - q);
    for (const [k, s] of plaetze.entries()) {
      const vor = k + 1 < plaetze.length ? plaetze[k + 1] : plaetze[0] + b.L;
      ok(plaetze.length < 2 || vor - s > 1.3, `${name}: zwei Gruppen nur ${(vor - s).toFixed(2)} m hintereinander`);
    }
  }
  // Hin und zurück auf dem Gehweg: Die Spuren liegen so weit auseinander, dass zwei aneinander vorbeikommen
  for (const b of bahnen.filter((q) => q.side)) {
    const m = Math.floor(b.n / 2);
    for (let i = 8; i < m - 8; i += 6) {
      const [x, u] = [b.P[i * 2], b.P[i * 2 + 1]];
      let d = 9;
      for (let j = m; j < b.n; j += 2) if (Math.abs(b.P[j * 2 + 1] - u) < 0.6) d = Math.min(d, Math.hypot(b.P[j * 2] - x, b.P[j * 2 + 1] - u));
      if (d < 9 && u > b.u0 + 2 && u < b.u1 - 2) {
        eng.spur = Math.min(eng.spur, d);
        ok(d > 0.5, `${wo}: bei u ${u.toFixed(1)} liegen die Spuren nur ${d.toFixed(2)} m auseinander`);
      }
    }
  }
  if (nachts) ok(!leute.some((w) => /kind/.test(w.art)), `${wo}: ein Kind ist nachts unterwegs`);
}
for (const [i, place] of places.entries()) {
  if (!dran(i)) continue;
  for (const start of i % 3 ? [false] : [false, true]) {
    const sec = abschnitt(place, start);
    for (const zeit of ['', 'winter']) {
      const plan = townPlan(city, sec, zeit);
      if (zeit && !plan.markt) continue;
      const wo = `${place.name}${start ? ' (Startort)' : ''}${zeit ? ' (Weihnachtsmarkt)' : ''}`;
      const tag = plane(plan, 840);
      const nacht = plane(plan, 120);
      pruefe(wo, plan, tag, false);
      pruefe(wo + ' nachts', plan, nacht, true);
      if (i % 9 === 0) ok(JSON.stringify(plane(plan, 840)) === JSON.stringify(tag), `${wo}: beim zweiten Mal sind andere Leute da`);
      if (start || zeit) continue;
      const vorher = plan.walkers.length + plan.items.filter((it) => city.info(it.name).kind === 'person').length;
      const dazu = tag.leute.length;
      summe.orte++;
      summe.vorher += vorher;
      summe.tag += dazu;
      summe.nacht += nacht.leute.length;
      if (plan.gehweg) los[plan.size].push(dazu / (plan.len / 100));
      ok(!plan.gehweg || nacht.leute.length < 0.55 * dazu, `${wo}: nachts sind ${nacht.leute.length} Leute dazu unterwegs, tagsüber ${dazu}`);
    }
  }
}
ok(gezogen === 0, `das Stadtleben zieht ${gezogen} Zahlen aus Math.random`);
// (Der Ort entsteht Bild für Bild, xxl/raten.js: Mit der Runde um den Baum am Platz prüfte ein Teil 1254 Stellen, bis zu 20 ms am
// Stück. Code-Audit 11, R84-A189, 1.1.2027)
ok(meiste[0] > 50 && meiste[0] < 400, `${meiste[1]}: Ein Teil der Planung prüft ${meiste[0]} Stellen (höchstens 400)`);
const schnitt = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
ok(summe.tag > 2.2 * summe.vorher, `nur ${summe.tag} Leute zu den ${summe.vorher} des Plans dazu`);
for (const [size, soll] of [['dorf', 8], ['klein', 14], ['stadt', 20], ['gross', 22]]) ok(schnitt(los[size]) > soll, `${size}: nur ${schnitt(los[size]).toFixed(1)} Leute mehr je 100 m`);

console.log(`${towns} Ortspläne, ${walkers} Gehende. Dazu in ${summe.orte} Orten tagsüber ${summe.tag}, nachts ${summe.nacht} Leute (vorher ${summe.vorher}); je 100 m ${Object.entries(los).map(([k, l]) => `${k} ${schnitt(l).toFixed(0)}`).join(', ')}. Am engsten: Stehende ${eng.steht.toFixed(2)} m an etwas, ${eng.paar.toFixed(2)} m beieinander, Gehende ${eng.geht.toFixed(2)} m an etwas vorbei, ${eng.spur.toFixed(2)} m aneinander`);
if (fails) {
  console.log(`${fails} Fehler`);
  process.exit(1);
}
console.log(`Gehende: alles in Ordnung (Teil ${TEIL} von ${TEILE})`);

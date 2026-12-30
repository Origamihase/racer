// Der Laden an der Parklücke hinter dem Brunnen in jedem Ort der Karte (der Besitzer am 24.12.2026: „Das ganze Jahr über für
// Geschäfte (aus dem Wissensarchiv)“ und „An fast jedem Ort sollte ein Mitleidskauf möglich sein“): alle 427 Orte als
// Durchfahrt, jeder vierte dazu als Startort und jeder, in dem die Parklücke früher anfängt. Was im Laden gesagt und gekauft wird, prüft platzladen-test, den
// Weihnachtsmarkt weihnachtsmarkt-test und marktkauf-test.
//
//   1. Wahl: In jedem Ort gibt es einen Laden mit etwas zu kaufen, und wo Adam wirklich etwas gekauft hat, ist es dieser. Im
//      nächsten Ort steht ein anderer. Andenken gibt es am Meer (und in Basel), Schilder aus einzelnen Buchstaben nicht im
//      Linksverkehr: Dort ist das Bild gespiegelt.
//   2. Platz: Er steht wirklich im Ort (die ersten Pläne hatten ihn im Text, aber nicht auf dem Platz), darin jemand, der
//      verkauft, davor das Parkschild und Platz für Mini Adam und seine Kiste. In Chicago ist es Ed Debbie’s, ein ganzes
//      Lokal, in San Francisco der Stand mit der Massagemaschine: Ihr Personal kommt aus world/xxl, davor ist frei. In Gifhorn
//      ist er nur Kulisse. Er steckt in nichts und verdeckt keinen Brunnen. Die Lücke ist frei und liegt, wo die Straße sie erwartet, nicht vor einer Gasse (Hagen, Siegen, als Startort Luxemburg und Montpellier). Nebenbei kauft
//      Mini Adam dort nichts ein.
//   3. Fahrt: Der Wagen kommt hinein und wieder hinaus, ohne ein Auto, den Bordstein oder die Mittellinie zu berühren.
//   4. Bild: Jede Kamera der Szene sieht, wen sie zeigen soll, im Fenster wie auf dem Handy.
// node tools/platzladen-orte-test.mjs [Teil 1 bis 4]   (ohne Teil: alle Orte)
import { HALTE, PLAETZE, abschnitt, bilderAm, city, rangiert, vorDrohne } from './lib/parkluecke.mjs';
import { flachTrifft, gestellt, huelleVon, schnitte } from './lib/schnitte.mjs';

const { places } = await import('../src/map/graph.js');
const { linksIn } = await import('../src/map/linksverkehr.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { STOP_AFTER_SPOT, ZIEL_FENSTER, buchtOf } = await import('../src/world/xxl/plan.js');
const { chargeOf } = await import('../src/world/xxl/charge.js');
const { BUCHT_FRUEHER, BUCHT_RAND } = await import('../src/world/xxl/marktbucht.js');
const { STREET, aabb, sightBlockers } = await import('../src/world/kit/layout.js');
const { profileOf } = await import('../src/world/kit/ortsprofil.js');
const { nachbarschaft } = await import('../src/world/kit/schilder.js');
const { ladenOf } = await import('../src/world/kit/ladenwahl.js');
const { spracheVon } = await import('../src/aufschriften/sprachen.js');
const { letternIn } = await import('../src/world/kit/ladenlettern.js');
const { LOKALE, ladenBaustein } = await import('../src/world/kit/platzladen-plan.js');
const { BAUWEISEN } = await import('../src/world/kit/platzladen.js');
const { LADEN_ARTEN, LADEN_ORTE, ladenDinge } = await import('../src/data-platzladen.js');
const { ERLEBNISSE, ERLEBNIS_ORTE, KULISSE } = await import('../src/data-erlebnisse.js');
const { MITLEID, StreamGags } = await import('../src/game/gags.js');

let fehler = 0;
let geprueft = 0;
const ok = (c, msg) => {
  geprueft++;
  if (!c) {
    fehler++;
    console.log('FEHLER: ' + msg);
  }
};
const BODEN = /^(pavement|plaza|lawn)/;
const TEIL = Number(process.argv[2]) || 0;

// --- 1. Wahl ---------------------------------------------------------------------------------------------------------
const zahl = Object.fromEntries(Object.keys(LADEN_ARTEN).map((art) => [art, 0]));
const { nachbarn } = nachbarschaft();
for (const [i, p] of places.entries()) {
  const laden = ladenOf(p);
  // Wo es ein Erlebnis gibt (Chicago, Gifhorn, San Francisco), wird nichts gekauft (erlebnisse-test)
  const erlebnis = ERLEBNIS_ORTE[p.key];
  if (erlebnis) {
    ok(ERLEBNISSE[erlebnis] && laden === (KULISSE[p.key]?.laden ?? erlebnis) && !LADEN_ORTE[p.key], `${p.key}: ${laden} statt ${erlebnis}`);
    continue;
  }
  const fest = LADEN_ORTE[p.key];
  const art = LADEN_ARTEN[laden];
  zahl[laden]++;
  ok(art && (!fest || fest.laden === laden) && ladenDinge(laden, p.key).length > 0, `${p.key}: ${laden} mit ${ladenDinge(laden, p.key).length} Dingen${fest ? `, gekauft hat Adam dort im Laden ${fest.laden}` : ''}`);
  ok(fest || !art.kueste || profileOf(p).kueste, `${p.key}: ${art.name} ohne Meer`);
  ok(!art.lettern || !linksIn(p.cc), `${p.key}: Die Buchstaben am Laden ${art.name} stehen im Linksverkehr verkehrt herum`);
  // (1024: einer ist des anderen nächster Ort)
  for (const [j, gewicht] of nachbarn[i]) if (gewicht === 1024 && j > i) ok(ladenOf(places[j]) !== laden || (fest && LADEN_ORTE[places[j].key]), `${p.key} und ${places[j].key} haben beide ${art.ein}`);
}
// (am Meer liegen nur gut dreißig Orte, dort teilt sich der Andenkenstand mit allen anderen)
ok(places.length === 427 && Object.entries(zahl).every(([art, n]) => n >= (LADEN_ARTEN[art].kueste ? 5 : 25)), `${places.length} Orte: ${JSON.stringify(zahl)}`);

// --- 2. bis 4. jeder Ort ---------------------------------------------------------------------------------------------
const enge = { hinein: Infinity, hinaus: Infinity };
const bauweisen = new Set();
let plaene = 0;
let paare = 0;
for (const [i, p] of places.entries()) for (const start of i % 4 && !BUCHT_FRUEHER[p.key] ? [false] : [false, true]) {
  if (TEIL && (i >> 2) % 4 !== TEIL - 1) continue;
  const wo = `${p.key}${start ? ' (Startort)' : ''}`;
  const sec = abschnitt(p, start);
  // (jeder zweite Ort im Advent: Dann steht dort auch der Weihnachtsschmuck, weihnachtsschmuck-plan.js)
  stelleTag(Date.UTC(2026, i % 2 ? 8 : 11, 10, 12));
  const plan = townPlan(city, sec);
  plaene++;
  const M = plan.markt;
  const [h] = M?.huetten ?? [];
  const laden = h && plan.items.find((it) => it.name === h.name && it.x === h.x && it.z === h.z);
  const lokal = LOKALE[M?.laden];
  ok(laden && plan.items.filter((it) => /^platz[A-Z]\w*@/.test(it.name) || Object.values(LOKALE).some((l) => l.name === it.name)).length === 1, `${wo}: kein Laden im Ort`);
  if (!laden) continue;
  const bau = h.name.split('@')[1];
  if (!lokal) bauweisen.add(bau);
  ok(M.laden === ladenOf(p) && h.name === (lokal ? lokal.name : ladenBaustein(M.laden, bau, letternIn(M.laden, spracheVon(p)))) && !M.baum && !M.schild && !M.boegen.length, `${wo}: ${h.name} statt ${ladenOf(p)}`);
  const [sq] = plan.squares;
  ok(laden.ry === 0 && laden.fp.cx - laden.fp.hw > STREET.curbR + sq.d0 && laden.fp.cx + laden.fp.hw < STREET.curbR + sq.d1 && -laden.fp.cz > sq.u0 && -laden.fp.cz < sq.u1, `${wo}: Der Laden steht nicht auf dem Platz oder schaut nicht zum heranfahrenden Wagen`);
  ok(lokal || plan.items.some((it) => /^markt_/.test(it.name) && Math.abs(it.x - h.x) < 0.5 && Math.abs(it.z - h.z) < 0.2), `${wo}: Hinter dem Tresen steht niemand`);
  // die Lücke: wo Straße und Wagen sie erwarten, frei, vor keiner Gasse und keiner Einfahrt
  const B = M.bucht;
  const b = buchtOf(sec);
  ok(Math.abs(B.u0 + sec.s0 - b.s0) < 1e-9 && Math.abs(B.u1 + sec.s0 - b.s1) < 1e-9, `${wo}: Parklücke ${B.u0} bis ${B.u1} im Ort, auf der Straße ${b.s0 - sec.s0} bis ${b.s1 - sec.s0}`);
  const drin = plan.items.filter((it) => !BODEN.test(it.name) && it.fp.h > STREET.top + 0.05 && flachTrifft(aabb(it.fp.thin ?? it.fp), [STREET.curbR - 0.4, BUCHT_RAND, -B.u1, -B.u0]));
  ok(!drin.length, `${wo}: in der Parklücke steht ${drin.map((it) => it.name)}`);
  const einfahrt = chargeOf(sec)?.drive;
  const gassen = plan.items.filter((it) => it.name === 'gasse' && it.x > 0).map((it) => [-aabb(it.fp)[3], -aabb(it.fp)[2]]);
  if (einfahrt) gassen.push([einfahrt.s0 - sec.s0, einfahrt.s1 - sec.s0]);
  ok(!gassen.some(([a, q]) => a < B.u1 && q > B.u0), `${wo}: Die Parklücke liegt vor einer Gasse oder Einfahrt`);
  // das Parkschild davor (am Start der SkylineTV-LIVE-Stadt ist dafür kein Platz: Dort steht der Papphaufen)
  const parken = plan.items.filter((it) => it.name === (lokal?.schild ?? 'platzParken'));
  const anfang = Math.min(B.u0, ...B.autos.map((a) => a.u0));
  const ohneSchild = start && p.key === 'SkylineTV-LIVE-Stadt';
  ok(parken.length === (ohneSchild ? 0 : 1) && (ohneSchild || (parken[0].x === B.schild.x && anfang + parken[0].z > 0.3 && anfang + parken[0].z < 2.6)), `${wo}: ${parken.length} Parkschilder, ${parken.map((it) => (anfang + it.z).toFixed(1))} m vor dem ersten Auto`);
  // von der Drohne aus ist der geparkte Wagen zu sehen
  ok(!vorDrohne(sec, plan).length, `${wo}: zwischen Drohne und Wagen steht ${vorDrohne(sec, plan)}`);
  // vor dem Tresen, wo Mini Adam auf seiner Kiste steht und die Kamera hinschaut, steht nichts, vor den Fenstern des Lokals auch nicht
  const davor = plan.items.filter((it) => !BODEN.test(it.name) && it.fp.h > STREET.top + 0.3 && it !== laden && flachTrifft(aabb(it.fp.thin ?? it.fp), M.fenster ?? [h.x - 0.9, h.x + 0.9, h.z + 1.45, h.z + 3.6]));
  ok(!davor.length && !!M.fenster === !!lokal, `${wo}: vor dem Tresen steht ${davor.map((it) => it.name)}`);
  // kein Brunnen dahinter, und nichts steckt ineinander
  const neu = [laden, ...parken, ...plan.items.filter((it) => B.autos.some((a) => a.name === it.name && it.x > STREET.curbR && Math.abs(-it.z - (a.u0 + a.u1) / 2) < 1e-6))];
  ok(neu.length === 1 + parken.length + B.autos.length, `${wo}: ${B.autos.length} geparkte Autos im Plan der Lücke, ${neu.length - 1 - parken.length} im Ort`);
  for (const f of plan.fountains) ok(!sightBlockers(plan, f).some((it) => neu.includes(it)), `${wo}: Vor dem Brunnen steht ${sightBlockers(plan, f).map((it) => it.name)}`);
  for (const [k, it] of neu.entries()) {
    const A = gestellt(city, it);
    const [x0, x1, , , z0, z1] = huelleVon(A);
    for (const q of plan.items) {
      if (neu.indexOf(q) >= 0 && neu.indexOf(q) <= k) continue;
      if (BODEN.test(q.name) || q.fern || (/^markt_/.test(q.name) && Math.hypot(q.x - h.x, q.z - h.z) < 1)) continue;
      const r = Math.hypot(q.fp.hw, q.fp.hd) + 2.5;
      if (q.fp.cx + r < x0 || q.fp.cx - r > x1 || q.fp.cz + r < z0 || q.fp.cz - r > z1) continue;
      paare++;
      const n = schnitte(A, gestellt(city, q));
      ok(n === 0, `${wo}: ${it.name} steckt in ${q.name} (${(q.x - it.x).toFixed(1)}, ${(q.z - it.z).toFixed(1)}), ${n} Dreiecke`);
    }
  }
  // Im Vorbeigehen kauft er hier nichts ein, dafür ist die Szene da: weder beim Halt am Brunnen noch neben der Lücke
  const nebenbei = (u) => StreamGags.prototype.shopAt.call({ g: { world: { town: () => ({ plan }) } } }, sec, u);
  const halt = start ? (sq.u0 + sq.u1) / 2 : sec.spotS - sec.s0 + STOP_AFTER_SPOT;
  for (const u of [halt - ZIEL_FENSTER.before, halt, halt + ZIEL_FENSTER.after, B.u0, B.u1, B.u1 + MITLEID.szene]) ok(nebenbei(u) === null, `${wo}: bei ${(u - B.u0).toFixed(0)} m kauft er nebenbei bei ${nebenbei(u)}`);
  const halte = HALTE(b);
  rangiert(ok, wo, sec, plan, [halte[0], halte[4]], enge);
  if (!ERLEBNIS_ORTE[p.key]) bilderAm(ok, sec, plan, [PLAETZE(sec)[i % 2]]);
}
ok(TEIL || bauweisen.size === BAUWEISEN.length, `Bauweisen: ${[...bauweisen]}`);
console.log(`Läden an der Parklücke: ${plaene} Ortspläne, ${Object.entries(zahl).map(([art, n]) => `${n} × ${LADEN_ARTEN[art].name}`).join(', ')}; ${paare} Paare auf Schnitte geprüft, zwischen den Autos bleiben ${enge.hinein.toFixed(2)} m beim Einparken und ${enge.hinaus.toFixed(2)} m beim Ausparken`);
console.log(`${geprueft} Punkte geprüft, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);

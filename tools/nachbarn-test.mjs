// Nachbarn in der Häuserzeile (src/world/kit/nachbarn.js, Durchsicht aller Orte 30.12.2026): Kein Kino, kein Hotel und kein
// Laden derselben Branche kurz hintereinander, nie zweimal dasselbe Haus in derselben Farbe. Der Schritt tauscht nur: Plätze,
// Brunnen, Querstraßen und die Länge jeder Zeile bleiben. Geprüft an den Orten, in denen es auffiel, und an jedem 20. Ort.
// Dazu, was außerhalb Mitteleuropas nicht stehen darf (Fachwerkgasthaus und Scheune in Florida, Kirche in Amman), und kein
// Fachwerk auf Sylt und Föhr.
// node tools/nachbarn-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { hausArt, hausBasis, ordneNachbarn } = await import('../src/world/kit/nachbarn.js');
const { amStueck } = await import('../src/util.js');

const fehler = [];
const ok = (c, msg) => {
  if (!c) fehler.push(msg);
  return c;
};
const HAUS = new Set(['village', 'shop', 'town', 'city', 'region']);
const EINZELN = new Set(['hotel', 'cinema', 'inn', 'farm']);

// --- 1. Der Schritt allein, an einer erdachten Zeile -----------------------------------------------------------------------
{
  const zeile = (namen) => {
    let u = 0;
    return namen.map(([name, w, tint = 1]) => ({ name, w, d: 11, vor: 0.4, tint, roof: 1, lauf: 0, fest: false, bis: 1e3, u: (u += w) - w / 2 }));
  };
  const r = zeile([['cinema', 12], ['cinema', 12, 2], ['shopHair@med', 6.5], ['shopHair@barock', 6.5, 2], ['townHouse1', 7], ['townHouse2', 8], ['shopIce', 7], ['townHouse4', 7.5], ['shopBank', 10], ['oldTown4', 6.6]]);
  const vorher = r.map((h) => h.name).sort().join();
  const lang = r.reduce((n, h) => n + h.w, 0);
  amStueck(ordneNachbarn({ zeilen: { 1: r, [-1]: [] }, passt: () => true, *ersatz() { yield; return []; }, farben: () => [1, 2, 3] }));
  ok(r.map((h) => h.name).sort().join() === vorher, 'Der Tausch hat ein Haus ersetzt oder verloren');
  ok(Math.abs(r.at(-1).u + r.at(-1).w / 2 - lang) < 1e-6 && r.every((h, i) => !i || Math.abs(h.u - h.w / 2 - r[i - 1].u - r[i - 1].w / 2) < 1e-6), 'Nach dem Tausch klafft oder überlappt die Zeile');
  const wo = (b) => r.map((h, i) => (h.basis === b ? i : -1)).filter((i) => i >= 0);
  for (const b of ['cinema', 'shopHair']) ok(wo(b)[1] - wo(b)[0] > 3, `${b} steht nach dem Tausch noch an ${wo(b)}`);
}

// --- 2. Ganze Orte ----------------------------------------------------------------------------------------------------------
const AUFFAELLIG = ['Baden-Baden', 'Bern', 'Bad Arolsen', 'Bad Godesberg', 'Bad Homburg vor der Höhe', 'Bay Lake', 'Turku', 'Bonn', 'Amman'];
const city = createCityKit(W);
const planVon = (p, an) => {
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', profile: 'stadt', place: p.i, s0: 5000, s1: 5000 + len, spotS: 5000 + Math.round(len * 0.6), link: {} };
  return townPlan({ ...city, planTown: (pl, o) => city.planTown(pl, an ? o : { ...o, nachbarn: false }) }, sec);
};
/** Die Häuser an der Straße, je Seite der Reihe nach. */
const zeilenVon = (plan) => [1, -1].map((side) => plan.items.filter((it) => !it.tiefe && HAUS.has(city.info(it.name).kind) && it.x > STREET.curbL === side > 0)
  .map((it) => ({ art: hausArt(it.name), basis: hausBasis(it.name), tint: it.tint, x: it.x, u: -it.z, w: city.info(it.name).w })).sort((a, b) => a.u - b.u));
const zahl = { orte: 0, haeuser: 0, laeden: 0, tuer: 0, nah: 0, gleich: 0 };
for (const p of places) {
  if (!AUFFAELLIG.includes(p.name) && p.i % 20 !== 7) continue;
  const plan = planVon(p, true);
  const zeilen = zeilenVon(plan);
  zahl.orte++;
  let tuer = 0;
  for (const h of zeilen) h.forEach((a, i) => {
    zahl.haeuser++;
    if (a.basis.startsWith('shop')) zahl.laeden++;
    for (let k = 1; k <= 3 && h[i + k]; k++) {
      const b = h[i + k];
      if (b.basis !== a.basis || b.u - a.u - (a.w + b.w) / 2 > 30 * k) continue;
      const wo = `${p.name}: ${a.basis} bei ${Math.round(a.u)} m`;
      if (EINZELN.has(a.basis)) ok(plan.size === 'dorf', `${wo} steht ${k === 1 ? 'gleich daneben' : `${k} Häuser weiter`} noch einmal`);
      if (a.basis.startsWith('shop')) {
        zahl.nah++;
        if (k === 1) tuer++;
      }
      if (k === 1 && a.art === b.art) {
        zahl.gleich++;
        ok(a.tint !== b.tint, `${wo} steht zweimal in derselben Farbe nebeneinander`);
      }
    }
  });
  zahl.tuer += tuer;
  ok(tuer <= (plan.size === 'gross' ? 3 : 1), `${p.name}: ${tuer}-mal liegen zwei gleiche Läden Tür an Tür`);
  if (!AUFFAELLIG.includes(p.name)) continue;
  // Ohne den Schritt derselbe Ort: Plätze, Brunnen und die Enden jeder Zeile
  const ohne = planVon(p, false);
  ok(JSON.stringify(ohne.squares) === JSON.stringify(plan.squares) && JSON.stringify(ohne.fountains) === JSON.stringify(plan.fountains), `${p.name}: Plätze oder Brunnen haben sich verschoben`);
  const alt = zeilenVon(ohne);
  zeilen.forEach((h, s) => {
    // (eins kann vor dem Brunnen eines Nebenplatzes weichen, Abschnitt 6 von planOrt)
    ok(Math.abs(h.length - alt[s].length) <= 1, `${p.name}: ${h.length} statt ${alt[s].length} Häuser`);
    h.forEach((a, i) => {
      const b = h[i + 1];
      if (b && b.x === a.x) ok(b.u - b.w / 2 - a.u - a.w / 2 > -0.02, `${p.name}: ${a.basis} und ${b.basis} bei ${Math.round(a.u)} m stecken ineinander`);
    });
  });
}
ok(zahl.tuer <= zahl.laeden * 0.015, `${zahl.tuer} von ${zahl.laeden} Läden liegen neben demselben`);
ok(zahl.nah <= zahl.laeden * 0.05, `${zahl.nah} von ${zahl.laeden} Läden stehen kurz vor demselben`);
ok(zahl.gleich <= zahl.haeuser * 0.01, `${zahl.gleich} von ${zahl.haeuser} Häusern stehen neben dem gleichen`);

// --- 3. Nichts Mitteleuropäisches, wo es nicht hingehört ----------------------------------------------------------------------
const MITTE = new Set(['DE', 'AT', 'CH', 'LI', 'LU', 'CZ', 'PL']);
let fern = 0;
for (const p of places) {
  const dorf = p.pop < 5000;
  if (MITTE.has(p.cc) || p.name === 'Burnhaupt-le-Haut' || !(dorf || ['Amman', 'Tokio', 'Palma', 'Chicago', 'Los Angeles'].includes(p.name))) continue;
  fern++;
  const namen = planVon(p, true).items.map((it) => it.name);
  ok(!namen.some((n) => /^(inn|farm|timberHouse\d|villageChurch\d)(-|$)/.test(n)), `${p.name} (${p.cc}): Fachwerkhof, Gasthof oder Dorfkirche aus Mitteleuropa`);
  if (!dorf) ok(!namen.includes('townChurch'), `${p.name}: Kirche mit Schieferhelm und Wetterhahn am Hauptplatz`);
}
ok(fern > 15, `nur ${fern} Orte in der Ferne geprüft`);
// Auf Sylt und Föhr stehen Friesenhäuser, kein Fachwerk: Der Tausch der Nachbarn holte auf Sylt drei Fachwerkhäuser zurück, die
// der Ortsplan eben erst ersetzt hatte (31.12.2026, Aufgabe E in #680)
for (const name of ['Sylt', 'Wyk auf Föhr']) {
  const haeuser = planVon(places.find((p) => p.name === name), true).items.map((it) => it.name);
  const fach = haeuser.filter((n) => /^(inn|farm|(timberHouse\d|cottage2)@brick)(-|$)/.test(n));
  ok(!fach.length, `${name}: ${fach.length} Häuser aus Fachwerk (${fach.join(', ')})`);
  ok(haeuser.filter((n) => /^cottage[13]@/.test(n)).length >= 8, `${name}: weniger als acht Friesenhäuser`);
}

if (fehler.length) {
  console.error(`nachbarn-test: ${fehler.length} Fehler\n  ` + fehler.slice(0, 40).join('\n  '));
  process.exit(1);
}
console.log(`nachbarn-test: ${zahl.orte} Orte, ${zahl.haeuser} Häuser, ${zahl.laeden} Läden, davon ${zahl.tuer} neben und ${zahl.nah} kurz vor demselben, ${zahl.gleich}-mal zwei gleiche Häuser (nie in derselben Farbe); ${fern} Orte in der Ferne ohne Fachwerk`);

// Menschen (kit/figur.js) in einer Haltung (kit/haltung.js), wie leben.js sie in einem Ort aufstellt, einzeln oder alle, ohne
// Bild: für die Prüfstände, die sie ansehen (menschen-, leine-, weihnachtsmarkt-, leben- und schirm-test).
import { besetze, stellung, stelleAuf, darsteller, baueLeben, lebt } from '../../src/world/kit/leben.js';
import { figurNetz, gelenkig } from '../../src/world/kit/figur.js';
import { bahn, lebenPlanen } from '../../src/world/kit/stadtleben.js';
import * as HA from '../../src/world/kit/haltung.js';
import { places, townLen } from '../../src/map/graph.js';
import { townPlan } from '../../src/world/xxl/towns.js';
import { amStueck } from '../../src/util.js';

/** Alle Arten, die ein Ort kennt, und was sie dort tun (leben.js TUT). */
export const ARTEN = {
  mann: ['steht', 'geht', 'sitzt', 'winkt', 'jubelt'], frau: ['steht', 'geht', 'sitzt', 'winkt', 'jubelt'], frau2: ['steht', 'geht', 'sitzt', 'winkt'],
  opa: ['steht', 'geht', 'sitzt'], oma: ['steht', 'geht', 'sitzt', 'winkt'], kind: ['steht', 'geht', 'winkt', 'jubelt'], radler: ['steht'],
  gassi: ['steht', 'geht'], markt: ['steht', 'winkt'], musik: ['spielt'], polizei: ['steht', 'geht', 'winkt'],
  fan: ['steht', 'geht', 'sitzt', 'jubelt', 'filmt', 'schild'], fan2: ['steht', 'geht', 'jubelt', 'filmt', 'schild'],
  adventwirt: ['steht', 'winkt'], adventmann: ['steht', 'geht', 'trinkt'], adventfrau: ['steht', 'geht', 'trinkt'], adventkind: ['steht', 'geht', 'winkt'],
};
const RUNDE = bahn([[0, 0, 1], [0, 12, 1], [1, 12, 1], [1, 0, 1]], 1.05);

/**
 * Stellt jemanden der Art art auf, der tut (leben.js TUT), in Kleidung für grad °C: { w (Darsteller), h (Haltung), o (Ort und
 * Blick), B (Gelenke, noch um seinen Ursprung) }. seed: wer es ist, t: Zeit (s), regen 0 … 1, mehr: weitere Angaben zu w.
 */
export function stelle(art, tut, { grad = 17, seed = 1, t = 1.3, regen = 0, ...mehr } = {}) {
  const w = { art, x: 0, y: 0, u: 0, yaw: 0, tut, seed, ...mehr };
  // (wer geht, geht eine Runde: So steckt er zu jeder Zeit an einer anderen Stelle im Schritt)
  if (tut === 'geht' && !w.weg) Object.assign(w, { bahn: RUNDE, s0: (seed % 97) / 5 });
  besetze(w, grad);
  const h = HA.neueHaltung();
  const o = {};
  stellung(w, t, null, regen, h, o);
  const B = stelleAuf(w, h, o, t, HA.neueGelenke());
  // (sie schaut nach +z, wohin ihr Weg auch gerade führt)
  const [c, s] = [Math.cos(o.yaw), Math.sin(o.yaw)];
  for (let i = 0; i < B.length; i += 12) {
    for (const [x, z] of [[0, 6], [1, 7], [2, 8], [9, 11]]) [B[i + x], B[i + z]] = [B[i + x] * c - B[i + z] * s, B[i + x] * s + B[i + z] * c];
  }
  o.yaw = 0;
  return { w, h, o, B };
}

/**
 * Alle Leute des Orts name wie im Spiel (city.js aufbau), fertig angezogen, zu zweit und mit Kindern an der Hand: { name, plan,
 * len, gruppe (leben.js), ws (die Darsteller) }. city: createCityKit(), grad °C, winter 'winter': mit Weihnachtsmarkt.
 */
export function leuteIn(city, name, { grad = 12, winter = '', carU = -Infinity, uhr = 840 } = {}) {
  const p = places.find((q) => q.name === name);
  const len = townLen(p.pop);
  const plan = townPlan(city, { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) }, winter);
  const menschen = plan.items.filter((it) => it.name === 'dog' || lebt(city.info(it.name)));
  const { leute: dazu, unter } = amStueck(lebenPlanen(plan, city.info, { uhr }));
  const { leute } = darsteller(menschen, dazu, city.info, { ort: p.key ?? p.name, grad, unter });
  const gruppe = baueLeben(city.core, leute, { grad, carU });
  return { name, plan, len, gruppe, ws: gruppe.userData.leute };
}

/** Die Ecken einer Figur in der Form lod: je Teil { t (figurNetz), P (Orte), N (Normalen), gelenk (je Ecke) }. */
export function ecken({ w, B }, lod) {
  return figurNetz(w.look, lod).teile.map((t) => {
    const P = new Float64Array(t.n * 3);
    const N = new Float64Array(t.n * 3);
    gelenkig(t, B, P, N);
    const gelenk = new Uint8Array(t.n);
    for (const [g, von, bis] of t.zuege) gelenk.fill(g, von, bis);
    // (die runde Form hat dazu Ecken auf den Kanten, kanten: [Ecke, Ecke, …] je drei Zahlen: Sie folgen den beiden Enden)
    if (t.kanten) for (let e = t.eigen, q = 0; e < t.n; e++, q += 3) gelenk[e] = gelenk[t.kanten[q]];
    return { t, P, N, gelenk };
  });
}

/** Dieselbe Figur als Flächen für blick() (ebenen.mjs), dazu das Farbfach (figur.js FACH) und das Gelenk jeder Fläche. */
export function flaechenVon(figur, lod) {
  const out = [];
  for (const { t, P, gelenk } of ecken(figur, lod)) {
    for (let e = 0; e < t.i.length; e += 3) {
      const p = [0, 1, 2].map((k) => [...P.subarray(t.i[e + k] * 3, t.i[e + k] * 3 + 3)]);
      const [a, b] = [1, 2].map((k) => p[k].map((v, j) => v - p[0][j]));
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const l = Math.hypot(...n);
      if (l > 1e-12) out.push({ p, n: n.map((v) => v / l), c: new Array(9).fill(0.5), g: 0, fach: t.f[t.i[e]], ecken: [0, 1, 2].map((k) => [t.f[t.i[e + k]], t.k[t.i[e + k]]]), gelenk: gelenk[t.i[e]] });
    }
  }
  return out;
}

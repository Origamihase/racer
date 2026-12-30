// Tiere aus Plüsch (kit/tiere.js): Taube, Ente, Schwan, Koi, Frosch, Reh, Rentier, Giraffe, Elefant, Eichhörnchen und die
// Katze im Blumenkübel (Augsburg)
// node tools/tiere-test.mjs
//
// Michael 23.12.2026: „Menschliche und tierische NPCs sollen mehr nach Plüsch aussehen.“ Geprüft:
//  1. was sie kosten: Dreiecke und Ecken je Tier;
//  2. Maße und Stand: jedes so groß, wie der Ort mit ihm rechnet, links so breit wie rechts, mit allen Füßen auf dem Boden (was
//     schwimmt, taucht ein);
//  3. niemand ist durchsichtig: Rundum, aus Augenhöhe, aus dem Wagen und aus der Drohne sieht man in keine offene Stelle, und
//     jede Normale zeigt nach außen;
//  4. zwei Knopfaugen mit Lichtpunkt liegen frei auf dem Kopf und schauen nach vorn. Seit dem 29.12.2026 („Bei den Figuren soll der
//     knuffige Plüschstil optimiert werden.“, gemeint: „Eher Passanten und andere Tiere“) sind sie groß, haben gegenüber einen
//     zweiten, kleinen Lichtpunkt, und jedes Tier außer dem Koi hat rosige Backen;
//  5. der Stoff (pluesch.js): Glattes hat keinen Flor, an jedem großen Tier läuft eine Naht, und ihre Stiche sind überall gleich
//     lang (an großen Tieren liefen sie erst dicht an dicht);
//  6. im Spiel: Die Kleinen gehören zu ihrem Ortsstück und bekommen nie Blätter, die Großen stehen als ein Netz aus Plüsch auf dem
//     Boden ihres Wahrzeichens, und das Reh tritt aus der Hecke am Waldrand (bis dahin sah man nur seinen Kopf).
//
// Die Hunde prüfen menschen- und leine-test, das Eichhörnchen auf seiner Trommel der serverfarm-test.
import { installDom } from './lib/fakedom.mjs';

installDom();

const { W, FIGUR, formWert, weichheit } = await import('../src/curve.js');
const { FACH } = await import('../src/world/kit/figur.js');
const { NAHT, WEITE } = await import('../src/world/kit/pluesch.js');
const { TIERE, stofftier, tierNetz } = await import('../src/world/kit/tiere.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { blick } = await import('./lib/ebenen.mjs');
const { mulberry32 } = await import('../src/util.js');

let fails = 0;
const ok = (c, msg) => {
  if (c) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};
const f2 = (v) => v.toFixed(2);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v) => v.map((q) => q / (Math.hypot(...v) || 1));

/**
 * Je Tier: höchstens so viele Dreiecke, Höhe, Länge (m), Füße am Boden (0: schwimmt); gross: ein eigenes Netz aus dem Stoff der
 * Menschen, die anderen stecken im Netz ihres Ortsstücks. auge: Durchmesser der Knopfaugen (m), kleiner dürfen sie nicht wieder
 * werden. topf: sitzt in der Erde eines Kübels, die Pfoten auf seinem Rand, der Schwanz auf einer Seite.
 */
const SOLL = {
  taube: { d: 600, hoch: 0.25, lang: 0.32, fuss: 2, auge: 0.03 },
  taubePickt: { d: 600, hoch: 0.2, lang: 0.31, fuss: 2, auge: 0.03 },
  ente: { d: 900, hoch: 0.41, lang: 0.59, fuss: 0, auge: 0.05 },
  schwan: { d: 1150, hoch: 0.69, lang: 0.92, fuss: 0, auge: 0.037 },
  koi: { d: 320, hoch: 0.07, lang: 0.73, fuss: 0, auge: 0.05 },
  frosch: { d: 1050, hoch: 0.19, lang: 0.28, fuss: 4, auge: 0.055 },
  reh: { d: 2200, hoch: 1.98, lang: 1.77, fuss: 4, auge: 0.13, gross: true },
  rentier: { d: 2500, hoch: 2.98, lang: 2.7, fuss: 4, auge: 0.165, gross: true },
  giraffe: { d: 2450, hoch: 8.24, lang: 4.61, fuss: 4, auge: 0.24, gross: true },
  elefant: { d: 2150, hoch: 3.77, lang: 6.13, fuss: 4, auge: 0.36, gross: true },
  eichhorn: { d: 1850, hoch: 1.33, lang: 1.2, fuss: 2, auge: 0.11, gross: true },
  topfkatze: { d: 2700, hoch: 0.61, lang: 0.73, fuss: 0, auge: 0.095, topf: true },
};
const ecke = (t, e, a = t.p) => [a[e * 3], a[e * 3 + 1], a[e * 3 + 2]];
const dreiecke = (t) => Array.from({ length: t.i.length / 3 }, (_, q) => {
  const p = [0, 1, 2].map((k) => ecke(t, t.i[q * 3 + k]));
  return { p, n: norm(kreuz(sub(p[1], p[0]), sub(p[2], p[0]))), c: new Array(9).fill(0.5), g: 0, fach: t.f[t.i[q * 3]], e: t.i[q * 3] };
});

ok(TIERE.join() === Object.keys(SOLL).join(), `Tiere: ${TIERE.join(', ')}`);
let kanten = 0;
let offen = 0;
for (const name of TIERE) {
  const t = stofftier(name);
  const D = dreiecke(t);
  const { d, hoch, lang, fuss, gross, topf, auge } = SOLL[name];

  // --- 1. Was es kostet -----------------------------------------------------------------------------------------------
  ok(D.length <= d && t.n < D.length * 1.35, `${name}: ${D.length} Dreiecke (höchstens ${d}), ${t.n} Ecken`);

  // --- 2. Maße und Stand ----------------------------------------------------------------------------------------------
  const box = [0, 1, 2].map((k) => {
    const v = Array.from({ length: t.n }, (_, e) => t.p[e * 3 + k]);
    return [Math.min(...v), Math.max(...v)];
  });
  ok(Math.abs(box[1][1] - hoch) < 0.03 * hoch + 0.005, `${name}: ${f2(box[1][1])} m hoch statt ${hoch}`);
  ok(Math.abs(box[2][1] - box[2][0] - lang) < 0.03 * lang + 0.005, `${name}: ${f2(box[2][1] - box[2][0])} m lang statt ${lang}`);
  ok(topf || Math.abs(box[0][0] + box[0][1]) < 0.02 * (box[0][1] - box[0][0]), `${name}: links ${f2(-box[0][0])} m breit, rechts ${f2(box[0][1])}`);
  if (fuss) {
    ok(Math.abs(box[1][0]) < 0.004 * Math.max(1, hoch), `${name}: steht auf ${box[1][0].toFixed(3)} m`);
    // Füße: was in der untersten Schicht liegt, nach links und rechts, vorn und hinten getrennt
    const tief = Array.from({ length: t.n }, (_, e) => ecke(t, e)).filter((p) => p[1] < 0.012 * Math.max(1, hoch));
    const mitte = tief.reduce((a, p) => a + p[2], 0) / tief.length;
    const wo = new Set(tief.map((p) => (p[0] < 0 ? 'l' : 'r') + (fuss === 4 ? (p[2] < mitte ? 'h' : 'v') : '')));
    ok(wo.size === fuss, `${name}: ${wo.size} von ${fuss} Füßen am Boden`);
  } else if (topf) ok(box[1][0] > -0.04 && box[1][0] <= 0, `${name}: Die Pfoten hängen auf ${f2(box[1][0])} m, die Erde liegt auf 0`);
  else ok(box[1][0] < -0.02, `${name}: schwimmt auf dem Wasser statt darin (${f2(box[1][0])} m)`);

  // --- 3. Niemand ist durchsichtig ------------------------------------------------------------------------------------
  const weit = Math.max(hoch, lang);
  for (const [hoehe, ab] of [[0.25, 2.2], [1.1, 2.4], [2.6, 2.6]]) for (let k = 0; k < 8; k++) {
    const a = (Math.PI * (k * 45 + 7)) / 180;
    const v = blick(D, [Math.sin(a) * weit * ab, Math.max(0.05, hoehe * weit * 0.8), Math.cos(a) * weit * ab], [0, hoch * 0.45, (box[2][0] + box[2][1]) / 2], 34, 160);
    offen = Math.max(offen, v.kern / v.flaeche);
    ok(v.kern / v.flaeche < 0.004, `${name}: aus ${k * 45 + 7}°, Höhe ${hoehe}, zu ${((100 * v.kern) / v.flaeche).toFixed(1)} % durchsichtig bei ${v.wokern}`);
  }
  // (Filz hat vorn und hinten eigene Ecken: Keine Normale zeigt gegen ihre Fläche)
  const gegen = D.filter((q, i) => [0, 1, 2].some((k) => mal(ecke(t, t.i[i * 3 + k], t.nn), q.n) < -0.2)).length;
  ok(gegen <= D.length * 0.01, `${name}: ${gegen} Dreiecke mit einer Normalen nach innen`);

  // --- 4. Knopfaugen --------------------------------------------------------------------------------------------------
  /** Wie weit der Strahl von o in Richtung r bis zur ersten Vorderseite kommt, und welches Fach dort liegt. */
  const erst = (o, r) => {
    let best = [Infinity, -1];
    for (const { p, n, fach } of D) {
      const nr = mal(n, r);
      if (nr >= -1e-6) continue;
      const s = mal(sub(p[0], o), n) / nr;
      if (s <= 0 || s >= best[0]) continue;
      const q = o.map((v, k) => v + r[k] * s);
      if ([0, 1, 2].every((k) => mal(kreuz(sub(p[(k + 1) % 3], p[k]), sub(q, p[k])), n) >= -1e-9)) best = [s, fach];
    }
    return best;
  };
  for (const seite of [-1, 1]) {
    // (das große Licht: die erste Scheibe, danach kommt ihr kleiner Widerschein)
    const alle = D.filter((q) => q.fach === FACH.glanz && q.p[0][0] * seite > 0);
    const punkt = alle.filter((q) => q.e === alle[0].e);
    ok(alle.length > punkt.length, `${name}: im ${seite < 0 ? 'linken' : 'rechten'} Auge fehlt der kleine Widerschein`);
    ok(punkt.length >= 3, `${name}: kein Lichtpunkt im ${seite < 0 ? 'linken' : 'rechten'} Auge`);
    if (!punkt.length) continue;
    // (der Knopf: die Ecken des Auges gleich vor denen seines Lichts)
    const knopf = [];
    for (let e = punkt[0].e - 1; e >= 0; e--) {
      if (t.f[e] === FACH.auge) knopf.push(ecke(t, e));
      else if (knopf.length) break;
    }
    const breit = Math.max(...knopf.slice(0, 29).flatMap((a) => knopf.slice(0, 29).map((b) => Math.hypot(...sub(a, b)))));
    ok(breit >= auge, `${name}: Knopfauge nur ${(100 * breit).toFixed(1)} cm groß statt ${100 * auge}`);
    const m = [0, 1, 2].map((k) => punkt.reduce((a, q) => a + q.p[0][k] + q.p[1][k] + q.p[2][k], 0) / (3 * punkt.length));
    const n = norm([0, 1, 2].map((k) => punkt.reduce((a, q) => a + q.n[k], 0)));
    const [weg, was] = erst(m.map((v, k) => v + n[k] * weit), n.map((v) => -v));
    ok(was === FACH.glanz && Math.abs(weg - weit) < 0.01 * weit, `${name}: Im ${seite < 0 ? 'linken' : 'rechten'} Auge liegt etwas vor dem Lichtpunkt`);
    ok(n[2] > 0.1 && (n[1] > 0 || name === 'taubePickt'), `${name}: Das ${seite < 0 ? 'linke' : 'rechte'} Auge schaut nach ${n.map(f2).join(' / ')}`);
  }

  ok(name === 'koi' || D.filter((q) => q.fach === FACH.haut).length >= 12, `${name}: keine rosigen Backen`);

  // --- 5. Der Stoff ---------------------------------------------------------------------------------------------------
  const ort = (e) => [0, 1, 2].map((a) => (t.stoff[e * 4 + a] / 32767) * WEITE);
  const naht = (e, a) => (t.naht[e * 4 + a] / 32767) * NAHT.weite;
  const glatt = [FACH.auge, FACH.glanz];
  ok(Array.from({ length: t.n }, (_, e) => e).every((e) => glatt.includes(t.f[e]) === (t.stoff[e * 4 + 3] === 0)), `${name}: Augen mit Flor oder Fell ohne`);
  if (!gross) continue;
  // Im Maß des Stoffs ist auch eine Giraffe nur so groß wie ein Stofftier, sonst sind Flor und Stiche an ihr zu fein, um sie zu sehen
  const stoffmass = Math.max(...[0, 1, 2].map((a) => {
    const v = Array.from({ length: t.n }, (_, e) => ort(e)[a]);
    return Math.max(...v) - Math.min(...v);
  }));
  ok(stoffmass < 1.6, `${name}: Flor und Stiche zu fein, das Tier misst im Stoff ${f2(stoffmass)} m`);
  // (Lauf 0, Abstand zur Ringnaht 1, zur Längsnaht 2: Längs läuft er mit der Höhe, also zählt dort der Ort)
  let stiche = 0;
  for (let q = 0; q < t.i.length; q++) {
    const [a, b] = [t.i[q], t.i[q % 3 === 2 ? q - 2 : q + 1]];
    for (const [art, k] of [['Ringnaht', 1], ['Längsnaht', 2]]) {
      if (Math.max(Math.abs(naht(a, k)), Math.abs(naht(b, k))) > 0.1) continue;
      stiche++;
      const l = Math.hypot(...sub(ort(a), ort(b)));
      ok(Math.abs(naht(a, 0) - naht(b, 0)) < 2.6 * l + 0.01, `${name}, ${art}: ${f2(Math.abs(naht(a, 0) - naht(b, 0)))} m Stiche auf ${f2(l)} m Stoff`);
    }
  }
  kanten += stiche;
  ok(stiche > 20, `${name}: ${stiche} Kanten an Nähten`);
}
console.log(`${TIERE.length} Tiere, ${TIERE.map((n) => `${n} ${stofftier(n).i.length / 3}`).join(', ')} Dreiecke; offene Stellen höchstens ${(100 * offen).toFixed(2)} %, ${kanten} Kanten an Nähten`);

// --- 6. Im Spiel ----------------------------------------------------------------------------------------------------------
const city = createCityKit(W);
{
  // Tauben sind Bausteine im Netz ihres Orts: weich wie die Menschen, ohne die Struktur von Laub
  const tier = weichheit(formWert(null, FIGUR));
  for (const name of ['pigeon', 'pigeonPeck']) {
    const g = city.people.geo(name);
    ok(g && Array.from(g.fixed.attributes.cwForm.array).every((v) => weichheit(v) === tier), `${name}: nicht als Tier gekennzeichnet`);
    ok(!g.tint && !g.gloss && !g.light, `${name}: braucht mehr als einen Eimer`);
  }
  // Große Tiere: ein Netz aus Plüsch je Wahrzeichen, die Füße auf seinem Boden
  for (const [name, zahl, boden] of [['polarkreis', 2, 0.15], ['zooEingang', 2, 0.1]]) {
    const netze = [];
    city.landmarks.build(name).traverse((o) => o.name === 'Tiere aus Plüsch' && netze.push(o));
    ok(netze.length === 1 && netze[0].material === tierNetz(city.landmarks.core, []).material, `${name}: ${netze.length} Netze mit Tieren aus Plüsch`);
    if (!netze.length) continue;
    const p = netze[0].geometry.attributes.position;
    const y = Array.from({ length: p.count }, (_, e) => p.getY(e));
    ok(Math.abs(Math.min(...y) - boden) < 0.02, `${name}: Die Tiere stehen auf ${f2(Math.min(...y))} m, der Boden liegt auf ${boden}`);
    ok(netze[0].geometry.userData.merged, `${name}: Das Netz der Tiere wird nie freigegeben`);
    const augen = Array.from({ length: p.count }, (_, e) => e).filter((e) => netze[0].geometry.attributes.cwStoff.getW(e) === 0).length;
    ok(augen >= zahl * 30, `${name}: weniger als ${zahl} Tiere`);
  }
}
{
  // Das Reh am Waldrand: Wald zu beiden Seiten einer Landstraße, wie die Welt ihn plant
  const { XxlWorld } = await import('../src/world/xxl/world.js');
  const { PROP, STRIDE } = await import('../src/world/xxl/forest.js');
  const { bushGeo } = await import('../src/world/scenery.js');
  const busch = bushGeo();
  busch.computeBoundingBox();
  const { min, max } = busch.boundingBox;
  const ctx = { edge: (s, side) => side * 10, asphalt: (s, side) => side * 6, limit: (s, side) => side * Infinity, blocked: () => false, vorstadt: () => 0, st: null, fields: [] };
  const wald = [{ s0: 0, s1: 60000 }];
  const sec = { kind: 'land', profile: 'land', s0: 0, s1: 60000 };
  const out = [];
  for (let s = 0; s < 60000; s += 200) XxlWorld.prototype.planProps.call({}, out, mulberry32(s + 7), ctx, sec, null, null, { a: s, b: s + 200 }, wald);
  const alle = Array.from({ length: out.length / STRIDE }, (_, i) => out.slice(i * STRIDE, (i + 1) * STRIDE));
  const rehe = alle.filter((q) => q[0] === PROP.deer);
  ok(rehe.length > 40, `nur ${rehe.length} Rehe auf 60 km Wald`);
  // Kopf, Hals und Vorderbeine: Ecken vor der Mitte, die in keinem Busch stecken (jeder ist rund, so breit und hoch wie sein Kasten)
  const reh = stofftier('reh');
  const vorn = Array.from({ length: reh.n }, (_, e) => ecke(reh, e)).filter((p) => p[2] > 0.25);
  let steckt = 0;
  for (const [, x, , s, , , , ry] of rehe) {
    const side = Math.sign(x);
    ok(Math.abs(Math.cos(ry) + side) < 1e-6, `Reh bei ${Math.round(s)} m schaut nicht zur Straße`);
    const hecke = alle.filter((q) => q[0] === PROP.bush && Math.abs(q[1] - x) < 5 && Math.abs(q[3] - s) < 5);
    const drin = vorn.filter(([a, y, z]) => hecke.some(([, bx, , bs, kx, ky, kz]) => ((x - side * z - bx) / (max.x * kx)) ** 2 + ((s + a - bs) / (max.z * kz)) ** 2 + ((y - ((min.y + max.y) / 2) * ky) / (((max.y - min.y) / 2) * ky)) ** 2 < 1)).length / vorn.length;
    steckt += drin / rehe.length;
    ok(Math.abs(x) - Math.max(...vorn.map((p) => p[2])) > 6 + 2.2, `Reh bei ${Math.round(s)} m steht zu nah am Asphalt`);
  }
  ok(steckt < 0.15, `Die Rehe stecken im Mittel mit ${(100 * steckt).toFixed(0)} % von Kopf, Hals und Vorderbeinen in der Hecke`);
  console.log(`${rehe.length} Rehe treten aus der Hecke, ${(100 * steckt).toFixed(0)} % ihrer vorderen Hälfte stecken noch darin`);
}

if (fails) {
  console.error(`tiere-test: ${fails} Fehler`);
  process.exit(1);
}
console.log('tiere-test: alles in Ordnung');

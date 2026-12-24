// Vorstädte (Eigentümer, 24.12.2026: „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt aussehen“, dazu:
// „Ich genieße es richtig, wenn jede Stadt anders aussieht“ und „Wenn du Städte optimierst, sieh dir bitte vorher das
// Original an“). Vorher fuhr man bis zur ersten Häuserzeile durch Wald. Jetzt stehen auf den letzten 400 m davor und den ersten
// dahinter die Häuser ihrer Vorstadt. Geprüft:
//   1. Die Tabelle (kit/vorstadt-bild.js): Jede Stadt ab 300.000 Einwohnern steht darin, keine zu viel, keine wie eine andere,
//      und alles, was sie nennt, gibt es.
//   2. Die Häuser (kit/siedlung.js, kit/siedlung-haus.js): ihr Budget an Dreiecken, nah und fern; durch keines scheint die
//      Sonne; jedes merkt sich seine Haustüren, und die liegen in der Front.
//   3. Die Pläne vor und hinter jeder Stadt (kit/vorstadt-plan.js): Nichts steht ineinander, kein Baum in einem Haus, auf einem
//      Weg oder Parkplatz; Straße und Grünstreifen bleiben frei; keine zwei Bodenstücke liegen übereinander; jede Haustür hat
//      ihren Weg, jeder Parkplatz und jede Garage eine Einfahrt, jeder Wagen seinen Platz; zwischen Straße, Zufahrt, Fußweg
//      und Weg blitzt kein Rasen durch, und der Fußweg endet unter dem Gehweg der Stadt; die Reihe hat kein Loch; die Bauarten
//      stehen im Verhältnis der Tabelle. Derselbe Ort bekommt immer denselben Plan, das Spiel zieht dafür keine Zahl.
//   4. Der Rand der Stadt: Nichts aus dem Ort ragt in ein Haus der Vorstadt. Hinter San Francisco, Los Angeles und Jerewan
//      gilt das für die Golden Gate Bridge, die Buchstaben am Hügel und den Ararat (ueberhang in xxl/ortsrand.js).
//   5. Die Leute (kit/vorstadt-leben.js): Wer geht, bleibt auf dem Fußweg, zwei kommen aneinander vorbei, und niemand läuft durch
//      eine Laterne oder eine Krone. Wer auf den Bus wartet, steht hinter dem Fußweg und schaut zur Straße. Nachts sind viel
//      weniger unterwegs und keine Kinder. Dieselbe Vorstadt hat immer dieselben Leute.
//   6. In der Welt: Der Wald beginnt erst hinter den Häusern, und links verdeckt er auch dort noch die verlassene Autobahn.
//      Kein Acker und kein Leitpfosten liegt in einer Vorstadt, auch keiner der Autobahn daneben: Dort geht der Rasen des
//      Straßenrands bis hinter die Häuser. Sie steht, bevor man sie sieht. An den Orten darunter und an der SkylineTV-LIVE-Stadt
//      gibt es keine.
// node tools/vorstadt-test.mjs [Stadt,Stadt]
import { installDom } from './lib/fakedom.mjs';
import { durchschein, tris } from './lib/durchschein.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { aabb, isModellstadt } = await import('../src/world/kit/layout.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { VARIANTEN, VORN, VORSTADT: TABELLE, vorstadtbild } = await import('../src/world/kit/vorstadt-bild.js');
const { ROOFS } = await import('../src/world/kit/steckbrief.js');
const { WAHRZEICHEN_AB, ueberhang } = await import('../src/world/xxl/ortsrand.js');
const { RAND, VORSTADT: LAGE, grossstadt, vorstadtWunsch, vorstaedteVon } = await import('../src/world/xxl/vorstadt.js');
const { buildPiece } = await import('../src/world/xxl/roadkit.js');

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

// --- 1. Die Tabelle ---------------------------------------------------------------------------------------------------
ok(gross.length === 73, `${gross.length} Großstädte statt 73`);
for (const p of gross) ok(TABELLE[p.key], `${p.name} fehlt in vorstadt-bild.js`);
for (const k of Object.keys(TABELLE)) ok(gross.some((p) => p.key === k), `${k} steht in vorstadt-bild.js, ist aber keine Großstadt der Karte`);
for (const p of places) ok(grossstadt(p.i) === gross.includes(p), `${p.name}: ${grossstadt(p.i) ? 'hat eine Vorstadt und ist keine Großstadt' : 'hat keine Vorstadt'}`);
const alle = new Set(Object.entries(VARIANTEN).flatMap(([b, l]) => l.map((n) => b + n)));
for (const n of alle) ok(city.kitOf(n)?.list().includes(n), `Das Haus ${n} gibt es nicht`);
const wieSie = new Map();
for (const p of gross) {
  const b = vorstadtbild(p.key);
  if (!b) continue;
  ok(b.bau.reduce((s, [, a]) => s + a, 0) === 100, `${p.name}: Die Anteile der Bauarten ergeben nicht 100`);
  for (const [bau] of b.bau) ok(VARIANTEN[bau], `${p.name}: Die Bauart ${bau} gibt es nicht`);
  ok(b.wand.every((l) => l?.length) && b.bunt.every((c) => c !== undefined) && b.dach.every((n) => ROOFS[n] !== undefined), `${p.name}: Eine Farbe gibt es nicht`);
  ok(b.baum.arten && b.baum.abstand >= 9 && b.gruen && [...b.baum.arten, ...b.gruen].every((n) => city.info(n + 'Wiese').kind === 'tree'), `${p.name}: Baum oder Abstand stimmen nicht`);
  ok(b.quer >= 0 && b.quer <= 1, `${p.name}: quer ist ein Anteil`);
  // (Bauarten, Wände, Farben und Bäume: Keine ist von einer anderen abgeschrieben)
  const k = JSON.stringify([b.bau, b.wand, b.bunt, b.baum]);
  ok(!wieSie.has(k), `${p.name} und ${wieSie.get(k)} haben dieselbe Vorstadt`);
  wieSie.set(k, p.name);
}
// (die Mischung der Häuser allein: Keine zwei Städte teilen sie)
const mischung = new Map();
for (const p of gross) {
  const k = (vorstadtbild(p.key)?.bau ?? []).map((e) => e.join(' ')).sort().join(' ');
  ok(!mischung.has(k), `${p.name} und ${mischung.get(k)} haben dieselben Häuser im selben Verhältnis`);
  mischung.set(k, p.name);
}

// --- 2. Die Häuser ----------------------------------------------------------------------------------------------------
// Art → Dreiecke höchstens [nah, fern]
const BUDGET = { scheibe: [3900, 2850], turm: [6000, 1550], zeile: [1600, 700], reihe: [1050, 380], haus: [1050, 480] };
const artVon = (n) => Object.keys(BUDGET).find((a) => n.startsWith(a));
// Offene Balkone und Laubengänge ringsum: Zwischen Brüstung und Decke fällt Licht hindurch, wie in Wirklichkeit. Dahinter ist
// das Haus dicht (so viele Meter weiter innen).
const OFFEN = { turmBand: 1.4, hausPalazzina: 2.2, scheibeGalerie: 1.7, scheibeWelle: 1.7, scheibeWabe: 1.7 };
for (const n of alle) {
  const g = [false, true].map((fern) => city.kitOf(n).geo(n, fern));
  const [nah, fern] = g.map(tris);
  const [a, b] = BUDGET[artVon(n)];
  ok(nah <= a && fern <= b && fern > 0, `${n}: ${nah} Dreiecke nah, ${fern} fern (höchstens ${a} und ${b})`);
  const i = city.info(n);
  const kern = Object.entries(OFFEN).find(([k]) => n.startsWith(k))?.[1] ?? 0.16;
  for (const [woher, sonne, feld] of [
    ['von hinten', [0.45, -0.75, 1], [0.25, 0.25]], ['von der Seite', [1, -0.8, 0.25], [0.25, 0.25]], ['von vorn', [-0.45, -0.75, -1], [0.25, 0.25]],
    ['an der Wand entlang', [0.065, -0.757, 1], [0.1, 0.03]], ['von vorn an der Wand entlang', [-0.065, -0.757, -1], [0.1, 0.03]],
  ]) {
    const { innen } = durchschein(g[0], sonne, feld, i, kern);
    ok(innen < 1, `${n}: Die Sonne scheint ${woher} hindurch, auf ${innen.toFixed(1)} m²`);
  }
  // (die Danchi in Japan haben ihre Türen hinten)
  ok(i.tueren.length > 0 || n.startsWith('zeileDanchi'), `${n} hat keine Haustür`);
  ok(i.tueren.every(([x, z]) => Math.abs(x) < i.w / 2 && z <= 2 && z > -i.d / 2) && i.tore.every(([x]) => Math.abs(x) < i.w / 2), `${n}: Eine Tür liegt nicht in der Front`);
}

// --- 3. Die Pläne -----------------------------------------------------------------------------------------------------
/** Die Ecken eines Grundrisses fp (layout.js footprint), pad Meter weiter außen. */
const ecken = ({ cx, cz, hw, hd, ang }) => {
  const [c, s] = [Math.cos(ang), Math.sin(ang)];
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]);
};
/** So tief stecken zwei Rechtecke (je vier Ecken) ineinander, in Metern; 0: gar nicht. */
const ineinander = (A, B) => {
  let m = Infinity;
  for (const P of [A, B]) for (const i of [0, 1]) {
    const [p, q] = [P[i], P[i + 1]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
    const [a, b] = [A, B].map((Q) => Q.map((e) => e[0] * n[0] + e[1] * n[1]));
    m = Math.min(m, Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)));
    if (m <= 0) return 0;
  }
  return m;
};
/** Fläche, die zwei konvexe Vielecke gemeinsam haben. */
const gemeinsam = (A, B) => {
  const flaeche = (P) => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
  let P = A;
  const Q = flaeche(B) < 0 ? [...B].reverse() : B;
  for (let i = 0; i < Q.length && P.length; i++) {
    const [a, b] = [Q[i], Q[(i + 1) % Q.length]];
    const innen = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    P = P.flatMap((p, k) => {
      const q = P[(k + 1) % P.length];
      const [u, v] = [innen(p), innen(q)];
      const t = u / (u - v);
      return [...(u >= 0 ? [p] : []), ...(u * v < 0 ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [])];
    });
  }
  return P.length ? Math.abs(flaeche(P)) : 0;
};
const dreiecke = new Map();
/** Die Dreiecke eines Bodenstücks in seinen Koordinaten: je drei Ecken [x, z, Höhe]. */
const boden = (n) => {
  if (!dreiecke.has(n)) {
    const p = city.kitOf(n).geo(n, false).fixed.attributes.position.array;
    dreiecke.set(n, Array.from({ length: p.length / 9 }, (_, i) => [0, 3, 6].map((k) => [p[9 * i + k], p[9 * i + k + 2], p[9 * i + k + 1]])));
  }
  return dreiecke.get(n);
};
const AUGEN = [1.2, 3.3]; // (m) so hoch sind sie im Wagen und in der Drohne
/**
 * Die breiteste Stelle (m) zwischen a und b, an der man Rasen sieht, wenn man aus der Höhe auge über x = 0 auf den Schnitt der
 * Bodenstücke schaut: S: Strecken [[x, Höhe], [x, Höhe]]. Eine höhere Kante deckt nur, was in ihrem Blickschatten liegt.
 */
const rasenBlitzt = (S, auge, a, b) => {
  let [bis, breit] = [a, 0];
  for (const [p, q] of S.map((s) => s.map(([x, y]) => (x * auge) / (auge - y)).sort((u, v) => u - v)).sort((u, v) => u[0] - v[0])) {
    if (p > bis) breit = Math.max(breit, Math.min(p, b) - bis);
    bis = Math.max(bis, q);
  }
  return breit;
};
/** Höhe der obersten Fläche der Dreiecke T ([[x, z, Höhe], …]) über (x, z); NaN: Dort liegt nichts. */
const oberkante = (T, x, z) => {
  let h = NaN;
  for (const [p, q, r] of T) {
    const n = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
    if (Math.abs(n) < 1e-9) continue;
    const u = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (z - p[1])) / n;
    const v = ((q[0] - p[0]) * (z - p[1]) - (x - p[0]) * (q[1] - p[1])) / n;
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    const y = p[2] + u * (q[2] - p[2]) + v * (r[2] - p[2]);
    h = Number.isNaN(h) ? y : Math.max(h, y);
  }
  return h;
};
/** Die Straße der Stadt an ihrem Rand, wie xxl/roadkit.js sie baut: Dreiecke [[x, Meter von der Stadt weg (innen negativ), Höhe], …]. */
const stadtrand = (() => {
  const mats = new Proxy({}, { get: (_, k) => (k === 'pave' ? () => ({ isMaterial: true }) : { isMaterial: true }) });
  const sec = { kind: 'stadt', profile: 'stadt', place: gross[0].i, s0: 5000, s1: 6000, spotS: 5600, frame: 7 };
  const T = (sa, sb, t) => {
    const out = [];
    buildPiece(mats, sec, null, null, sa, sb, false).traverse((o) => {
      const [P, I] = [o.geometry?.attributes.position.array, o.geometry?.index?.array];
      for (let i = 0; I && i < I.length; i += 3) out.push([0, 1, 2].map((k) => [P[I[i + k] * 3], t(sa - P[I[i + k] * 3 + 2]), P[I[i + k] * 3 + 1]]));
    });
    return out;
  };
  return { vor: T(sec.s0, sec.s0 + 6, (s) => sec.s0 - s), nach: T(sec.s1 - 6, sec.s1, (s) => s - sec.s1) };
})();
const FEST = new Set(['city', 'town', 'car', 'stop', 'prop', 'lamp']);
/** Punkt (x, z) im Rahmen eines Bausteins it → im Rahmen des Orts. */
const raus = (it, x, z) => {
  const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
  return [it.x + x * c + z * s, it.z - x * s + z * c];
};

/** Und zurück. */
const rein = (it, x, z) => {
  const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
  return [(x - it.x) * c - (z - it.z) * s, (x - it.x) * s + (z - it.z) * c];
};

/** Alles, was am Plan der Vorstadt zone nicht stimmt: [Text]. */
function maengel(plan, zone) {
  const out = [];
  const L = plan.items.map((it) => {
    const info = city.info(it.name);
    return { it, info, kind: info.kind, n: it.name, box: aabb(it.fp), eck: ecken(it.fp.thin ?? it.fp) };
  });
  const bei = (it) => `bei ${Math.round(-it.z)} m`;
  const mitte = (RAND[1] + RAND[-1]) / 2;
  /** Seite, Meter hinter dem Grünstreifen, Meter von der Stadt weg. */
  const ort = ([x, z]) => {
    const sg = x > mitte ? 1 : -1;
    return { sg, v: sg * (x - RAND[sg]), t: zone.seite === 'vor' ? plan.len + z : -z };
  };
  const nah = (a, b, mehr = 0) => a[0] < b[1] + mehr && b[0] < a[1] + mehr && a[2] < b[3] + mehr && b[2] < a[3] + mehr;
  const auf = (a, b) => a[0] > b[0] - 0.15 && a[1] < b[1] + 0.15 && a[2] > b[2] - 0.15 && a[3] < b[3] + 0.15;
  // Häuser, Wagen, Laternen, Zäune
  const fest = L.filter((q) => FEST.has(q.kind) && !q.n.startsWith('wandbild'));
  fest.forEach((a, i) => {
    for (const b of fest.slice(i + 1)) {
      if (!nah(a.box, b.box) || ineinander(a.eck, b.eck) < 0.02) continue;
      // (unter dem Dach eines Stellplatzes am Haus steht ein Wagen)
      const [haus, wagen] = a.kind === 'car' ? [b, a] : [a, b];
      if (wagen.kind === 'car' && haus.info.tore?.some(([x]) => { const [px, pz] = raus(haus.it, x, 0); return Math.hypot(px - wagen.it.x, pz - wagen.it.z) < 6 && ineinander(wagen.eck, haus.eck) < 5; })) continue;
      out.push(`${a.n} und ${b.n} stehen ineinander, ${bei(a.it)}`);
    }
  });
  // Bäume: der Stamm steht frei, die Krone nicht tief in einer Wand
  const baeume = L.filter((q) => q.kind === 'tree');
  for (const b of baeume) {
    const krone = Math.max(b.info.w, b.info.d) / 2;
    for (const q of L) {
      if (q.kind === 'tree' || q.n.startsWith('wandbild') || q.n.startsWith('anschluss') || !nah(b.box, q.box, 1)) continue;
      if (ineinander(b.eck, q.eck) > 0) out.push(`${b.n} steht in ${q.n}, ${bei(b.it)}`);
      else if ((q.kind === 'city' || q.kind === 'town') && !q.n.endsWith('platz')) {
        const f = q.it.fp;
        const [c, s] = [Math.cos(f.ang), Math.sin(f.ang)];
        const [dx, dz] = [b.it.x - f.cx, b.it.z - f.cz];
        const weg = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - f.hw), Math.max(0, Math.abs(dx * s + dz * c) - f.hd));
        if (krone - weg > 0.9) out.push(`Die Krone von ${b.n} steckt ${(krone - weg).toFixed(1)} m in ${q.n}, ${bei(b.it)}`);
      }
    }
  }
  // Grünstreifen frei, nichts weiter im Land als erlaubt
  for (const q of L) {
    if (/^(zufahrt|anschluss)/.test(q.n)) {
      const { sg } = ort([q.it.x, q.it.z]);
      if (!plan.zufahrten.some((e) => e.sg === sg && e.u0 < 0.01 - q.box[3] && e.u1 > -q.box[2] - 0.01)) out.push(`Durch ${q.n} wächst Gras, ${bei(q.it)}`);
      continue;
    }
    if (q.kind === 'tree') continue;
    const P = q.eck.map(ort);
    if (Math.min(...P.map((e) => e.v)) < 0.04) out.push(`${q.n} steht auf dem Grünstreifen, ${bei(q.it)}`);
    if (P.some((e) => e.v > 6 && e.v > zone.tiefe(e.sg, e.t) + 1)) out.push(`${q.n} reicht zu weit ins Land, ${bei(q.it)}`);
    if (P.some((e) => e.t < 0 || e.t > plan.len)) out.push(`${q.n} steht außerhalb der Vorstadt, ${bei(q.it)}`);
    // neben einer Autobahn liegt unter allem Rasen, sonst stünde es auf ihren Äckern
    if (zone.links && P.some((e) => e.v > zone.rasen(zone.seite === 'vor' ? zone.s1 - e.t : zone.s0 + e.t, e.sg))) out.push(`${q.n} steht nicht auf dem Rasen, ${bei(q.it)}`);
  }
  // Drähte hängen an beiden Enden an einem Strommast
  const masten = L.filter((q) => q.n === 'strommast');
  for (const q of L) if (q.n === 'stromleitung' && [-1, 1].some((e) => !masten.some((m) => Math.hypot(m.it.x - q.it.x, m.it.z - q.it.z - (e * q.info.w) / 2) < 0.3))) out.push(`Eine Stromleitung hängt an keinem Mast, ${bei(q.it)}`);
  // Bodenstücke liegen fast gleich hoch: Lägen zwei übereinander, flimmerten sie
  const B = L.filter((q) => q.kind === 'ground').map((q) => ({ ...q, T: boden(q.n).map((t) => t.map(([x, z, y]) => [...raus(q.it, x, z), y + q.it.y])) }));
  const oben = (q) => q.T.filter((t) => Math.max(...t.map((e) => e[2])) - Math.min(...t.map((e) => e[2])) < 0.04); // (ohne die Kante des Fußwegs)
  B.forEach((a, i) => {
    for (const b of B.slice(i + 1)) {
      if (!nah(a.box, b.box, 0.5)) continue;
      const f = oben(a).reduce((s, t) => s + oben(b).reduce((r, u) => r + gemeinsam(t, u), 0), 0);
      if (f > 0.1) out.push(`${a.n} und ${b.n} liegen auf ${f.toFixed(1)} m² übereinander, ${bei(a.it)}`);
    }
  });
  // Zwischen Straße, Zufahrt, Fußweg und allem dahinter blitzt kein Rasen durch: quer zur Straße geschnitten, mitten durch jedes Stück
  // (durch eine Reihe Platten der Auffahrt; mit krummem Maß, damit der Schnitt nie genau auf eine Fuge fällt), von der Straßenmitte
  // aus gesehen
  for (const q of B) {
    if (!/^(zufahrt|einfahrt|auffahrt|parkbucht|weg_)/.test(q.n) || Math.abs(Math.cos(q.it.ry)) > 0.1) continue;
    const z0 = q.it.z + (q.n === 'auffahrt' ? 0.8137 : 0.0713);
    const { sg } = ort([q.it.x, z0]);
    const S = [];
    for (const { T, box } of B) if (box[2] < z0 && box[3] > z0) for (const t of T) {
      const e = [0, 1, 2].flatMap((k) => {
        const [u, w] = [t[k], t[(k + 1) % 3]];
        const f = (z0 - u[1]) / (w[1] - u[1]);
        return f >= 0 && f <= 1 ? [[sg * (u[0] + (w[0] - u[0]) * f - mitte), u[2] + (w[2] - u[2]) * f]] : [];
      });
      if (e.length > 1) S.push([e[0], e[1]]);
    }
    const kante = sg * (RAND[sg] - mitte) - 4; // des Asphalts
    S.push([[0, 0], [kante, 0]]);
    const [vorn, hinten] = [0, -q.info.d].map((z) => sg * (raus(q.it, 0, z)[0] - mitte));
    const breit = Math.max(...AUGEN.map((h) => rasenBlitzt(S, h, q.n.startsWith('zufahrt') ? kante - 0.1 : vorn - 0.3, hinten)));
    if (breit > 0.001) out.push(`Vor ${q.n} blitzt der Rasen durch, ${(breit * 100).toFixed(1)} cm breit, ${bei(q.it)}`);
  }
  // Der Fußweg endet unter dem Gehweg der Stadt, der an ihrer Grenze aus dem Boden steigt: Kein Zipfel liegt obenauf, sein Ende
  // sieht man nicht, und davor liegt er über dem Rasen (bis zur Grenze auf 0, dahinter 2 cm tiefer)
  for (const q of B) {
    if (!q.n.startsWith('anschluss')) continue;
    const T = q.T.map((t) => t.map(([x, z, y]) => [x, ort([x, z]).t, y]));
    const [xs, ts] = [0, 1].map((k) => T.flatMap((t) => t.map((e) => e[k])));
    const innen = Math.min(...ts);
    const was = new Set();
    for (let t = innen + 0.013; t < 3; t += 0.1) for (let x = Math.min(...xs) + 0.007; x < Math.max(...xs); x += 0.1) {
      const [weg, stadt] = [T, stadtrand[zone.seite]].map((l) => oberkante(l, x, t));
      if (Number.isNaN(weg)) continue;
      if (!Number.isNaN(stadt)) {
        if (weg > stadt - 0.002) was.add('liegt auf dem Gehweg der Stadt');
      } else if (t < innen + 0.1) was.add('endet vor dem Gehweg der Stadt');
      else if (weg < (t > 0 ? 0 : -0.02) + 0.001) was.add('versinkt im Rasen');
    }
    for (const w of was) out.push(`${q.n} ${w}, ${bei(q.it)}`);
  }
  // Haustüren, Garagen, Parkplätze, Wagen
  const enden = L.filter((q) => q.n.startsWith('weg_')).map((q) => raus(q.it, 0, -q.info.d));
  const wege = L.filter((q) => q.n === 'fussweg').map((q) => q.box);
  const einfahrten = L.filter((q) => q.n.startsWith('zufahrt')).map((q) => [q.it.x > mitte, q.it.z]);
  const einfahrt = (x, z) => einfahrten.some(([rechts, w]) => rechts === x > mitte && Math.abs(w - z) < 0.1);
  for (const q of L) {
    if (q.it.tiefe) continue;
    // (vor den kleinen Häusern führt er bis an die Veranda; ein Haus quer zur Straße hat einen Weg die Front entlang)
    const stufen = q.n.startsWith('haus') ? 2.6 : 1.6;
    for (const [x, z] of q.info.tueren ?? []) {
      const [dx, dz] = raus(q.it, x, Math.max(0, z) + 0.7);
      const da = enden.some((e) => { const [lx, lz] = rein(q.it, ...e); return Math.abs(lx - x) < 0.3 && Math.abs(lz - Math.min(0, z)) < stufen; });
      if (!da && !wege.some((w) => dx > w[0] && dx < w[1] && dz > w[2] && dz < w[3])) out.push(`Zur Tür von ${q.n} führt kein Weg, ${bei(q.it)}`);
    }
    for (const [x] of q.info.tore ?? []) if (!einfahrt(...raus(q.it, x, 0))) out.push(`Die Garage von ${q.n} hat keine Einfahrt, ${bei(q.it)}`);
    if (/^(parkbucht|auffahrt)$/.test(q.n) && !einfahrt(q.it.x, q.it.z)) out.push(`Der Parkplatz ${bei(q.it)} hat keine Einfahrt`);
  }
  const plaetze = L.filter((q) => /^(parkbucht|auffahrt|einfahrt)/.test(q.n) || q.info.tore?.length).map((q) => q.box);
  for (const q of L) if (q.kind === 'car' && !plaetze.some((b) => auf(q.box, b))) out.push(`${q.n} parkt nicht auf einem Platz, ${bei(q.it)}`);
  // die Reihe: ab dem Rand der Stadt Haus an Haus, soweit das Land reicht; ein Loch höchstens am äußeren Ende (dort steht ein Gehölz)
  for (const sg of [1, -1]) {
    let reicht = 0;
    for (let t = 0; t <= plan.len; t += 5) if (zone.tiefe(sg, t) >= VORN.haus + 10) reicht = t;
    let bis = 6;
    for (const l of plan.lose.filter((q) => q.sg === sg).sort((a, b) => a.t0 - b.t0)) {
      if (l.t0 - bis > 21) out.push(`${Math.round(l.t0 - bis)} m ohne Haus ab ${Math.round(bis)} m vor der Stadt`);
      bis = Math.max(bis, l.t1);
    }
    if (reicht > 60 && reicht - bis > 60) out.push(`Auf den letzten ${Math.round(reicht - bis)} m steht kein Haus`);
  }
  // die Mischung der Tabelle
  const summe = (l) => l.reduce((s, q) => s + q.t1 - q.t0, 0);
  for (const [bau, a] of vorstadtbild(plan.place.key).bau) {
    const ist = (100 * summe(plan.lose.filter((q) => q.bau === bau))) / summe(plan.lose);
    if (Math.abs(ist - a) > 16) out.push(`${bau}: ${Math.round(ist)} % statt ${a}`);
  }
  return out;
}

/** Die Stadt p als Abschnitt der Fahrt, der bei s0 beginnt. */
const alsOrt = (p, s0 = 5000) => {
  const len = townLen(p.pop);
  return { kind: 'stadt', profile: 'stadt', place: p.i, s0, s1: s0 + len, spotS: s0 + Math.round(len * 0.6), frame: 7 };
};
/** Die beiden Vorstädte einer Stadt, wie auf einer Fahrt von der Autobahn hinein und wieder hinaus: [vor, nach]. */
const zonen = (p, s0 = 0) => [
  vorstaedteVon({ kind: 'zub', place: p.i, s0, s1: s0 + 450, back: false, from: -1, len: 450, node: p.node }, { kind: 'ramp' }, alsOrt(p))[0],
  vorstaedteVon({ kind: 'zub', place: p.i, s0, s1: s0 + 1850, back: true, len: 1850, node: p.node }, alsOrt(p), null)[0],
];
const wuerfel = Math.random;
let gezogen = 0;
Math.random = () => (gezogen++, wuerfel());
const last = { nah: 0, fern: 0 };
const kosten = new Map();
const kostet = (n, fern) => kosten.get(n + fern) ?? kosten.set(n + fern, tris(city.kitOf(n).geo(n, fern))).get(n + fern);
const hier = gross.filter((p) => !nur || nur.includes(p.name));
const plaene = new Map();
for (const p of hier) {
  const Z = zonen(p);
  plaene.set(p, Z.map((zone, i) => {
    const wo = `${p.name}, ${zone.seite === 'vor' ? 'vor' : 'hinter'} der Stadt`;
    city.planVorstadt(vorstadtWunsch(zone)); // (die Bausteine entstehen beim ersten Mal)
    gezogen = 0;
    const plan = city.planVorstadt(vorstadtWunsch(zone));
    ok(!gezogen, `${wo}: Der Plan zieht ${gezogen} Zahlen aus der Zufallsfolge des Spiels`);
    // (dieselbe Vorstadt an einer anderen Stelle der Fahrt)
    const weiter = city.planVorstadt(vorstadtWunsch(zonen(p, 81234)[i]));
    ok(JSON.stringify(weiter.items) === JSON.stringify(plan.items), `${wo}: Der Plan hängt an der Stelle der Fahrt`);
    const m = maengel(plan, zone);
    ok(!m.length, `${wo}: ${m.slice(0, 3).join(' · ')}${m.length > 3 ? ` und ${m.length - 3} weitere` : ''}`);
    checks += plan.items.length;
    const nah = plan.items.reduce((s, it) => s + (city.info(it.name).kind === 'car' ? 0 : kostet(it.name, !!it.fern)), 0);
    const fern = plan.items.reduce((s, it) => s + (city.info(it.name).kind === 'car' ? 0 : kostet(it.name, true)), 0);
    ok(nah < 120000 && fern < 31000 && plan.items.length < 460, `${wo}: ${plan.items.length} Stücke, ${Math.round(nah)} Dreiecke nah und ${Math.round(fern)} fern (höchstens 460, 120000 und 31000)`);
    last.nah = Math.max(last.nah, nah);
    last.fern = Math.max(last.fern, fern);
    return plan;
  }));
}
Math.random = wuerfel;
// Gegenprobe: Sieht maengel die Fehler überhaupt? Frankfurt, in jedem Versuch einer eingebaut
if (!nur) {
  const p = gross.find((q) => q.name === 'Frankfurt am Main');
  const [zone] = zonen(p);
  const heil = plaene.get(p)[0];
  const [haus, baum, wagen, bucht, laterne, weg, zufahrt, schwenk] = [/^(scheibe|turm)/, /Wiese$/, /^car/, /^parkbucht$/, /^lamp/, /^weg_(scheibe|turm)$/, /^zufahrt$/, /^anschluss/].map((r) => heil.items.find((it) => r.test(it.name) && !it.tiefe));
  const versetzt = (it, x, z) => {
    const [dx, dz] = [x - it.x, z - it.z];
    return { ...it, x, z, fp: { ...it.fp, cx: it.fp.cx + dx, cz: it.fp.cz + dz, ...(it.fp.thin ? { thin: { ...it.fp.thin, cx: it.fp.thin.cx + dx, cz: it.fp.thin.cz + dz } } : {}) } };
  };
  const ohne = (r) => heil.items.filter((it) => !r.test(it.name));
  for (const [was, items, muss, mehr] of [
    ['ein Haus steht doppelt', [...heil.items, versetzt(haus, haus.x, haus.z + 4)], /ineinander/],
    ['ein Baum steht im Haus', [...heil.items, versetzt(baum, haus.fp.cx, haus.fp.cz)], /steht in/],
    ['ein Baum steht auf dem Parkplatz', [...heil.items, versetzt(baum, bucht.fp.cx, bucht.fp.cz)], /steht in parkbucht/],
    ['eine Laterne steht auf der Straße', [...heil.items, versetzt(laterne, 8, laterne.z)], /Grünstreifen/],
    ['ein Parkplatz liegt doppelt', [...heil.items, versetzt(bucht, bucht.x, bucht.z + 3)], /übereinander/],
    ['ein Wagen steht auf dem Rasen', [...heil.items, versetzt(wagen, wagen.x + 7, wagen.z)], /nicht auf einem Platz/],
    ['die Wege fehlen', ohne(/^weg_/), /führt kein Weg/],
    ['die Einfahrten fehlen', ohne(/^zufahrt/), /keine Einfahrt/],
    ['ein Haus fehlt in der Reihe', heil.items, /ohne Haus/, { lose: heil.lose.filter((l) => l !== heil.lose.find((q) => q.t0 > 80)) }],
    ['ein Haus steht links hinter dem Rasen', [...heil.items, versetzt(haus, RAND[-1] - 75, haus.z)], /nicht auf dem Rasen/],
    ['ein Parkplatz liegt höher als der Fußweg', heil.items.map((it) => (it === bucht ? { ...it, y: 0.01 } : it)), /Vor parkbucht blitzt/],
    ['ein Weg beginnt 2 cm hinter dem Fußweg', heil.items.map((it) => (it === weg ? versetzt(it, it.x + Math.sign(it.x - RAND[1]) * 0.02, it.z) : it)), /Vor weg_\w+ blitzt/],
    ['eine Zufahrt beginnt 3 cm neben dem Asphalt', heil.items.map((it) => (it === zufahrt ? versetzt(it, it.x + Math.sign(it.x) * 0.05, it.z) : it)), /Vor zufahrt blitzt/],
    ['der Fußweg liegt auf dem Gehweg der Stadt', heil.items.map((it) => (it === schwenk ? { ...it, y: 0.04 } : it)), /liegt auf dem Gehweg/],
    ['der Fußweg endet vor dem Gehweg der Stadt', heil.items.map((it) => (it === schwenk ? versetzt(it, it.x, it.z + 2.2) : it)), /endet vor dem Gehweg/],
    ['der Fußweg versinkt im Rasen', heil.items.map((it) => (it === schwenk ? { ...it, y: -0.01 } : it)), /versinkt im Rasen/],
    ['Gras wächst auf dem Schwenk des Fußwegs', heil.items, /Durch anschluss\w+ wächst Gras/, { zufahrten: heil.zufahrten.filter((q) => q.u1 - q.u0 < 8) }],
  ]) ok(maengel({ ...heil, items, ...mehr }, zone).some((m) => muss.test(m)), `Gegenprobe: ${was}, und die Prüfung merkt es nicht`);
}

// --- 4. Der Rand der Stadt --------------------------------------------------------------------------------------------
for (const p of hier) {
  const len = townLen(p.pop);
  const stadt = townPlan(city, alsOrt(p));
  const [vor, nach] = plaene.get(p);
  let ragt = 0;
  for (const it of stadt.items) {
    if (!it.fp) continue;
    const a = aabb(it.fp);
    const [u0, u1] = [-a[3], -a[2]];
    if (u0 > -0.05 && u1 < len + 0.05) continue;
    const { kind } = city.info(it.name);
    // (was tiefer im Land steht als die Häuser und der Wald dahinter, stört nicht: die Türme in Frankfurt, der Tafelberg)
    const tief = RAND[-1] - a[1];
    const stoert = kind === 'landmark' && u1 > len && a[1] < 0 && tief < LAGE.tief + LAGE.vorhang + 2;
    if (stoert) ragt = Math.max(ragt, u1 - len);
    for (const [zone, ab] of [[vor, -vor.len], [nach, len]]) for (const q of zone.items) {
      const b = aabb(q.fp);
      if (kind === 'ground' && city.info(q.name).kind === 'ground' && !q.name.startsWith('anschluss')) continue;
      const trifft = u0 < ab - b[2] - 0.02 && ab - b[3] < u1 - 0.02 && a[0] < b[1] - 0.02 && b[0] < a[1] - 0.02;
      ok(!trifft, `${p.name}: ${it.name} aus dem Ort steht in ${q.name} der Vorstadt, ${Math.round(ab - b[3])} m ab dem Ortsanfang`);
    }
    if (stoert) ok(tief > WAHRZEICHEN_AB, `${p.name}: ${it.name} beginnt ${tief.toFixed(1)} m neben der Straße, die Vorstadt rechnet mit ${WAHRZEICHEN_AB}`);
    if (process.env.ZEIGE && kind === 'landmark' && u1 > len) console.log(`  ${p.name}: ${it.name} ragt ${Math.round(u1 - len)} m hinaus und beginnt ${Math.round(tief)} m neben der Straße`);
  }
  const soll = ueberhang(alsOrt(p));
  ok(Math.abs(ragt - soll) < 1, `${p.name}: Ein Wahrzeichen ragt ${ragt.toFixed(1)} m über das Ende der Stadt hinaus, ortsrand.js rechnet mit ${soll}`);
}

// --- 5. Die Leute -----------------------------------------------------------------------------------------------------
const { vorstadtLeben, GEHEN } = await import('../src/world/kit/vorstadt-leben.js');
const { FUSSWEG } = await import('../src/world/kit/vorstadt-bild.js');
const { amStueck } = await import('../src/util.js');
const tiefste = new Map();
/** So tief (m) hängt die Krone des Baums n höchstens herab, wo sie mindestens r Meter vom Stamm entfernt ist. */
const krone = (n, r) => {
  if (!tiefste.has(n)) {
    const l = new Array(24).fill(99);
    const g = city.kitOf(n).geo(n);
    for (const k of ['tint', 'fixed', 'roof']) {
      const p = g[k]?.attributes.position.array ?? [];
      for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 0.4) l[Math.min(23, Math.floor(Math.hypot(p[i], p[i + 2]) / 0.25))] = Math.min(l[Math.min(23, Math.floor(Math.hypot(p[i], p[i + 2]) / 0.25))], p[i + 1]);
    }
    tiefste.set(n, l);
  }
  return Math.min(...tiefste.get(n).slice(Math.max(0, Math.min(23, Math.floor(r / 0.25)))));
};
/** Was an den Leuten der Vorstadt plan nicht stimmt: [Text]. */
function leuteMaengel(plan, leute, nachts) {
  const out = [];
  const fest = plan.items.filter((it) => it.fp.h > 0.3 && !it.name.startsWith('stromleitung')).map((it) => ({ n: it.name, b: aabb(it.fp.thin ?? it.fp) }));
  const baeume = plan.items.filter((it) => city.info(it.name).kind === 'tree');
  const abstand = (x, u) => fest.reduce((best, { n, b }) => {
    const d = Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(-b[3] - u, 0, u + b[2]));
    return d < best[0] ? [d, n] : best;
  }, [9, '']);
  const wege = [...new Set(leute.filter((w) => w.bahn).map((w) => w.bahn))];
  for (const b of wege) {
    const wo = `${Math.round(b.u0)} bis ${Math.round(b.u1)} m`;
    const drauf = leute.filter((w) => w.bahn === b);
    const paar = Math.max(...drauf.map((w) => Math.abs(w.quer))) * GEHEN.breit;
    let schlimm = null;
    for (let i = 0; i < b.n; i += 2) {
      const [x, u] = [b.P[i * 2], b.P[i * 2 + 1]];
      const w = plan.fusswege.find((q) => q.sg === b.side && u >= q.u0 && u <= q.u1);
      if (!w || Math.abs(x - w.x) > FUSSWEG.w / 2 - 0.3) schlimm ??= `geht ${w ? Math.abs(x - w.x).toFixed(2) + ' m neben der Mitte des Fußwegs' : 'neben dem Fußweg'}`;
      const [d, n] = abstand(x, u);
      if (d < paar + 0.24) schlimm ??= `kommt ${n} auf ${d.toFixed(2)} m nah`;
      for (const it of baeume) {
        const weit = Math.hypot(it.x - x, it.z + u);
        if (weit > 5) continue;
        if (krone(it.name, weit - 0.3) < 1.85) schlimm ??= `stößt mit dem Kopf an ${it.name}`;
        if (b.R[i] > 0 && krone(it.name, weit - 0.62) < 2.2) schlimm ??= `stößt mit dem Regenschirm an ${it.name}`;
      }
    }
    if (schlimm) out.push(`Wer von ${wo} unterwegs ist, ${schlimm}`);
    // hin rechts, zurück links: zwei kommen aneinander vorbei
    const m = Math.floor(b.n / 4);
    const [hin, her] = [b.P[m * 2], b.P[(b.n - m) * 2]];
    if (hin - her < 0.9) out.push(`Auf dem Weg von ${wo} liegen die Spuren ${(hin - her).toFixed(2)} m auseinander`);
    const s0 = [...new Set(drauf.map((w) => w.s0))].sort((p, q) => p - q);
    if (s0.some((s, k) => s0.length > 1 && (s0[k + 1] ?? s0[0] + b.L) - s < 1.6)) out.push(`Von ${wo} gehen zwei Gruppen ineinander`);
  }
  const wartet = leute.filter((w) => !w.bahn);
  for (const [i, w] of wartet.entries()) {
    const weg = plan.fusswege.find((q) => q.sg === plan.halt?.sg && w.u >= q.u0 && w.u <= q.u1);
    const quer = weg ? weg.sg * (w.x - weg.x) : 0;
    if (!weg || quer < GEHEN.spur + 0.75 || quer > 1.9 || Math.abs(w.u - plan.halt.u) > 3) out.push(`Wer wartet, steht nicht hinter dem Fußweg an der Haltestelle (${quer.toFixed(2)} m)`);
    else if (Math.sin(w.yaw) * weg.sg > -0.5) out.push('Wer wartet, schaut nicht zur Straße');
    if (abstand(w.x, w.u)[0] < 0.3) out.push(`Wer wartet, steht in ${abstand(w.x, w.u)[1]}`);
    if (wartet.slice(i + 1).some((q) => Math.hypot(q.x - w.x, q.u - w.u) < 0.6)) out.push('Zwei warten ineinander');
  }
  if (nachts && leute.some((w) => /kind|gassi/.test(w.art))) out.push('Nachts ist ein Kind unterwegs oder jemand mit dem Hund');
  return out;
}
const viele = { tag: 0, nacht: 0, wartet: 0, wenig: 99, viel: 0 };
for (const p of hier) for (const plan of plaene.get(p)) {
  const wo = `${p.name}, ${plan.seite} der Stadt`;
  gezogen = 0;
  Math.random = () => (gezogen++, wuerfel());
  const [tag, nacht, wieder] = [840, 60, 840].map((uhr) => amStueck(vorstadtLeben(plan, { uhr })).leute);
  Math.random = wuerfel;
  ok(!gezogen, `${wo}: Die Leute ziehen ${gezogen} Zahlen aus der Zufallsfolge des Spiels`);
  const kurz = (l) => JSON.stringify(l.map((w) => [w.art, w.x, w.u, w.s0, w.quer]));
  ok(kurz(tag) === kurz(wieder), `${wo}: Beim zweiten Mal sind andere Leute unterwegs`);
  for (const [l, nachts] of [[tag, false], [nacht, true]]) {
    const m = leuteMaengel(plan, l, nachts);
    ok(!m.length, `${wo}${nachts ? ' (nachts)' : ''}: ${m.slice(0, 3).join(' · ')}${m.length > 3 ? ` und ${m.length - 3} weitere` : ''}`);
    checks += l.length;
  }
  ok(tag.length >= 8 && tag.length <= 48, `${wo}: ${tag.length} Leute sind unterwegs`);
  viele.tag += tag.length;
  viele.nacht += nacht.length;
  viele.wartet += tag.filter((w) => !w.bahn).length;
  viele.wenig = Math.min(viele.wenig, tag.length);
  viele.viel = Math.max(viele.viel, tag.length);
}
ok(viele.nacht < viele.tag * 0.4, `Nachts sind ${viele.nacht} Leute unterwegs, tagsüber ${viele.tag}`);
ok(viele.wartet >= hier.length * 2, `An ${hier.length * 2} Haltestellen warten nur ${viele.wartet}`);
// Gegenprobe wie oben: Frankfurt, in jedem Versuch ein Fehler eingebaut
if (!nur) {
  const plan = plaene.get(gross.find((q) => q.name === 'Frankfurt am Main'))[0];
  const { leute } = amStueck(vorstadtLeben(plan));
  const geht = leute.find((w) => w.bahn);
  const wartet = leute.find((w) => !w.bahn);
  const mitBahn = (neu) => {
    const bahn = { ...geht.bahn, ...neu(geht.bahn) };
    return leute.map((w) => (w.bahn === geht.bahn ? { ...w, bahn } : w));
  };
  const laterne = plan.items.find((it) => it.name === 'lampModern' && it.x > 0);
  const baum = plan.items.find((it) => /Wiese$/.test(it.name));
  const dahin = (it, x, z) => ({ ...it, x, z, fp: { ...it.fp, cx: x, cz: z, ...(it.fp.thin ? { thin: { ...it.fp.thin, cx: x, cz: z } } : {}) } });
  const hier0 = [geht.bahn.P[40], -geht.bahn.P[41]];
  for (const [was, l, muss, items] of [
    ['jemand geht auf dem Rasen', mitBahn((b) => ({ P: b.P.map((q, i) => (i % 2 ? q : q + 0.4 * b.side)) })), /neben der Mitte/],
    ['die Spuren liegen aufeinander', mitBahn((b) => ({ P: b.P.map((q, i) => (i % 2 ? q : plan.fusswege.find((w) => w.sg === b.side).x)) })), /auseinander/],
    ['eine Laterne steht im Weg', leute, /kommt lampModern/, [...plan.items, dahin(laterne, ...hier0)]],
    ['ein Obstbaum steht am Weg', leute, /stößt mit dem/, [...plan.items, { ...dahin(baum, hier0[0] + 1.4, hier0[1]), name: 'treeObstWiese' }]],
    ['jemand wartet auf dem Fußweg', [...leute, { ...wartet, x: wartet.x - 1 }], /nicht hinter dem Fußweg/],
    ['jemand dreht der Straße den Rücken zu', [...leute, { ...wartet, u: wartet.u - 1.6, yaw: -wartet.yaw }], /nicht zur Straße/],
    ['ein Kind ist nachts unterwegs', [...leute, { ...geht, art: 'kind' }], /Nachts/],
  ]) ok(leuteMaengel(items ? { ...plan, items } : plan, l, /nachts/.test(was)).some((m) => muss.test(m)), `Gegenprobe: ${was}, und die Prüfung merkt es nicht`);
}

// --- 6. In der Welt ---------------------------------------------------------------------------------------------------
const { makeWorld, THREE } = await import('./lib/xxlwelt.mjs');
const { installDebug } = await import('../src/world/xxl/debug.js');
const { fieldsOf } = await import('../src/world/xxl/fieldplan.js');
const { edges, edgeLen, deKind, deFrom, deTo, nodes } = await import('../src/map/graph.js');

// An allen Zubringern und Landstraßen der Karte: kein Acker in einer Vorstadt, und nur Großstädte haben eine
let aecker = 0;
const amRand = (sec, prev, next, wo) => {
  const F = fieldsOf(sec);
  const Z = vorstaedteVon(sec, prev, next);
  aecker += F.length;
  for (const z of Z) for (const f of F) {
    const drin = f.s1 > z.s0 && f.s0 < z.s1 && [0, 0.5, 1].some((k) => z.tiefeBei(f.s0 + (f.s1 - f.s0) * k, f.side) > 0);
    ok(!drin, `${wo}: Ein Acker liegt in der Vorstadt, ${Math.round(f.s0 - z.s0)} m ab ihrem Anfang`);
  }
  return Z;
};
for (const p of places) {
  const stadt = alsOrt(p);
  const soll = gross.includes(p) ? 1 : 0;
  const hin = amRand({ kind: 'zub', place: p.i, s0: 500, s1: 950, back: false, from: -1, len: 450, node: p.node }, { kind: 'ramp' }, stadt, p.name);
  const weg = amRand({ kind: 'zub', place: p.i, s0: 500, s1: 2350, back: true, len: 1850, node: p.node }, stadt, null, p.name);
  ok(hin.length === soll && weg.length === soll, `${p.name}: ${hin.length} Vorstadt davor und ${weg.length} dahinter statt je ${soll}`);
}
let landstrassen = 0;
for (let de = 0; de < edges.length * 2; de++) {
  if (deKind(de) !== 'land') continue;
  const len = edgeLen(edges[de >> 1]);
  const [prev, next] = [deFrom(de), deTo(de)].map((n) => nodes[n].places.find((q) => q.zubKm < 1.5)?.place).map((i) => (i === undefined ? { kind: 'stadt', place: -1 } : alsOrt(places[i])));
  const Z = amRand({ kind: 'land', de, s0: 500, s1: 500 + len, len }, prev, next, `${nodes[deFrom(de)].name}–${nodes[deTo(de)].name}`);
  ok(Z.length === [prev, next].filter((q) => grossstadt(q.place)).length, `${nodes[deFrom(de)].name}–${nodes[deTo(de)].name}: ${Z.length} Vorstädte`);
  landstrassen += Z.length > 0;
}
ok(aecker > 1000 && landstrassen > 10, `Nur ${aecker} Äcker und ${landstrassen} Landstraßen an Großstädten gefunden, die Prüfung greift nicht`);

// In der ganzen Welt an einigen Städten: Frankfurt, Berlin, London (Linksverkehr, seitenverkehrt), New York, San Francisco (die
// Golden Gate Bridge ragt über das Ende der Stadt hinaus) und Vilnius (an einer Landstraße)
const welt = makeWorld({ traffic: false, gegen: false });
const M = {};
installDebug(M, welt.xxl, () => welt.p);
welt.start();
const { towns } = welt.xxl;
/** Fährt ohne Bild bis 500 m vor die Stadt p und gibt ihren Abschnitt zurück. */
const hin = (p) => {
  M.xxl.target(p.name);
  for (let k = 0; k < 40; k++) {
    const r = M.xxl.warpTo('stadt', 500, 3e6);
    const sec = r && welt.xxl.trip.cur.sections.find((q) => q.kind === 'stadt' && Math.abs(q.s0 - r.at) < 2);
    if (!sec || sec.place === p.i) return sec;
    M.xxl.warp(600);
  }
  return null;
};
/** Was an der Vorstadt z in der Welt nicht stimmt: [Text]. stuecke: die Stücke der Straße dort (world.js pieces). */
function weltMaengel(z, stuecke, stat = {}) {
  const out = [];
  const P = stuecke.filter((p) => p.sec === z.sec);
  // Pflanzen je Seite und 50 m: [Anzahl, wie weit hinter den Häusern]
  const n = Math.round((z.s1 - z.s0) / 50);
  const reihe = { 1: Array.from({ length: n }, () => []), [-1]: Array.from({ length: n }, () => []) };
  for (const { props, rand } of P) for (let i = 0; i < props.length; i += 9) {
    const [x, s] = [props[i + 1], props[i + 3]];
    if (s <= z.s0 || s >= z.s1) continue;
    const sg = x * 2 > rand.asphalt(s, 1) + rand.asphalt(s, -1) ? 1 : -1;
    const v = sg * (x - rand.edge(s, sg));
    const tief = z.tiefeBei(s, sg);
    if (tief > 0 && v < tief) out.push(`Eine Pflanze steht ${sg > 0 ? 'rechts' : 'links'} ${v.toFixed(1)} m neben der Straße zwischen den Häusern, ${Math.round(s - z.s0)} m ab dem Anfang der Vorstadt`);
    if (sg < 0 && z.ragt && s - z.s0 < z.ragt) out.push(`Eine Pflanze steht im Wahrzeichen, ${Math.round(s - z.s0)} m hinter der Stadt`);
    reihe[sg][Math.min(n - 1, Math.floor((s - z.s0) / 50))].push(v - tief);
  }
  // Hinter einer Ausfahrt steht beiderseits Wald. Links verdeckt er die Autobahn: hinter den Häusern so dicht wie dort, wo keine
  // stehen, und mit Platz dafür
  if (z.links && z.seite === 'vor') {
    const haeuser = (i) => z.tiefeBei(z.s0 + 50 * i, -1) > 0 || z.tiefeBei(z.s0 + 50 * i + 49, -1) > 0;
    const mittel = (l) => l.reduce((a, b) => a + b.length, 0) / Math.max(1, l.length);
    const frei = mittel(reihe[-1].filter((_, i) => !haeuser(i)));
    stat.vorhang = Math.min(stat.vorhang ?? 1, ...reihe[-1].filter((_, i) => haeuser(i)).map((l) => l.length / frei));
    if (!(stat.vorhang > 0.8)) out.push(`Der Vorhang vor der Autobahn hat hinter den Häusern nur ${Math.round(100 * stat.vorhang)} % seiner Pflanzen`);
    for (const { a, b, rand } of P) for (let s = Math.max(a, z.s0); s < Math.min(b, z.s1); s += 5) {
      const platz = rand.edge(s, -1) - z.tiefeBei(s, -1) - rand.limit(s, -1);
      if (z.tiefeBei(s, -1) > 0 && platz < 21) out.push(`Für den Vorhang bleiben hinter den Häusern nur ${platz.toFixed(1)} m, ${Math.round(s - z.s0)} m ab dem Anfang`);
    }
    // rechts nur die vorderen Baumreihen: Mehr sieht man hinter den Häusern nicht
    const weit = Math.max(...reihe[1].slice(1).flat());
    if (weit > 12) out.push(`Rechts hinter den Häusern steht der Wald ${weit.toFixed(0)} m tief`);
  }
  // Neben der Autobahn geht der Rasen des Straßenrands hinter die Häuser weiter (roadkit.js), dicht an dicht
  if (z.links) for (const { a, b, group, rand } of P) {
    const aussen = [];
    group.traverse((o) => {
      const q = o.geometry?.attributes?.aGround && o.geometry.attributes.position;
      for (let i = 0; q && i < q.count; i++) aussen.push([a - q.getZ(i), q.getX(i)]);
    });
    for (let s = Math.ceil(Math.max(a, z.s0)); s <= Math.min(b, z.s1); s += 6) for (const sg of [1, -1]) {
      const bis = sg * rand.edge(s, sg) + z.rasen(s, sg);
      const weit = Math.max(...aussen.filter(([q]) => Math.abs(q - s) < 4.1).map(([, x]) => sg * x));
      if (z.rasen(s, sg) < 30 || !(weit > bis - 1)) out.push(`${sg > 0 ? 'Rechts' : 'Links'} reicht der Rasen nur ${(weit - sg * rand.edge(s, sg)).toFixed(0)} m weit, ${Math.round(s - z.s0)} m ab dem Anfang: Dort kann der Acker der Autobahn liegen`);
    }
    stat.rasen = (stat.rasen ?? 0) + 1;
  }
  // Leitpfosten (roadkit.js delineator: der weiße Kopf in 1,07 m Höhe)
  for (const { a, b, group, rand } of P) {
    const kopf = new Set();
    group.traverse((o) => {
      const q = o.geometry?.attributes?.position;
      for (let i = 0; q && i < q.count; i++) if (Math.abs(q.getY(i) - 1.07) < 0.004) kopf.add(Math.round((a - q.getZ(i)) / 50) * 50 + (q.getX(i) > 7 ? 1 : -1));
    });
    for (let s = Math.ceil(a / 50) * 50; s < b; s += 50) for (const sg of [1, -1]) if (kopf.has(s + sg)) {
      if (z.tiefeBei(s, sg) > 0) out.push(`Ein Leitpfosten steht zwischen den Häusern, ${Math.round(s - z.s0)} m ab dem Anfang`);
      else stat.pfosten = (stat.pfosten ?? 0) + 1;
    }
    // wo eine Einfahrt oder der Fußweg über den Grünstreifen führt, wächst kein Gras, daneben schon
    for (const q of z.zufahrten) {
      const s = z.s0 + (q.u0 + q.u1) / 2;
      if (s > a && s < b && !rand.blocked(RAND[q.sg] - q.sg, s, 0.2)) out.push(`Auf einer Einfahrt wächst Gras, ${Math.round(s - z.s0)} m ab dem Anfang`);
    }
  }
  return out;
}
/** Sieht weltMaengel die Fehler überhaupt? In jedem Versuch einer eingebaut, an den Stücken der Vorstadt z. */
function gegenprobe(z, stuecke) {
  const P = stuecke.filter((p) => p.sec === z.sec);
  const p = P.find((q) => q.a < z.s1 - 100 && q.b > z.s1 - 40);
  const s = Math.floor((z.s1 - 41) / 50) * 50;
  const mit = (neu) => [...P.filter((q) => q !== p), { ...p, ...neu }];
  const pfosten = new THREE.Group();
  pfosten.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12).translate(p.rand.asphalt(s, 1) + 0.75, 1, p.a - s)));
  const halb = P.map((q) => ({ ...q, props: q.props.filter((_, i) => Math.floor(i / 9) % 3 || q.props[i - (i % 9) + 1] > 0 || q.props[i - (i % 9) + 3] < z.s0 + 150) }));
  for (const [was, L, muss] of [
    ['ein Baum steht zwischen den Häusern', mit({ props: [...p.props, ...p.props.slice(0, 1), p.rand.edge(s, 1) + 6, 0, s, 1, 1, 1, 0, 0] }), /zwischen den Häusern/],
    ['der Vorhang ist dünn', halb, /Vorhang/],
    ['ein Leitpfosten steht vor den Häusern', mit({ group: pfosten }), /Leitpfosten/],
    ['der Rasen fehlt', mit({ group: new THREE.Group() }), /reicht der Rasen/],
    ['der Straßenrand kennt die Einfahrten nicht', P.map((q) => ({ ...q, rand: { ...q.rand, blocked: () => false } })), /wächst Gras/],
  ]) ok(weltMaengel(z, L).some((m) => muss.test(m)), `Gegenprobe: ${was}, und die Prüfung merkt es nicht`);
}
const stat = {};
const orte = hier.filter((p) => nur || ['Frankfurt am Main', 'Berlin', 'London', 'New York City', 'San Francisco', 'Vilnius'].includes(p.name));
for (const p of orte) {
  const sec = hin(p);
  ok(sec, `${p.name}: Die Fahrt kommt nicht hin`);
  if (!sec) continue;
  const gesehen = new Set();
  while (welt.p.s < sec.s1 - 40) {
    // (gröber als im Spiel: 20 m je Bild, dort sind es 0,7. Je Bild entsteht höchstens ein Stück)
    welt.step(20, 30);
    for (const it of towns.items.values()) {
      const z = it.sec;
      if (z.kind !== 'vorstadt' || z.place !== p.i) continue;
      const weg = Math.round(z.s0 - welt.p.s);
      if (weg < 900) ok(it.group?.visible && !it.group.pendingFar, `${p.name}: Die Vorstadt ${z.seite} steht ${weg} m davor noch nicht`);
      if (weg < 440) ok(it.group && !it.group.pending, `${p.name}: An der Vorstadt ${z.seite} fehlt ${weg} m davor noch ein Stück`);
      if (weg > 400 || gesehen.has(z.seite)) continue;
      gesehen.add(z.seite);
      ok(z.zufahrten.length && z.zufahrten === it.plan.zufahrten, `${p.name}: Die Einfahrten der Vorstadt ${z.seite} kennt der Straßenrand nicht`);
      const stuecke = [...welt.xxl.pieces.values()];
      const m = weltMaengel(z, stuecke, stat);
      ok(!m.length, `${p.name}, Vorstadt ${z.seite}: ${m.slice(0, 3).join(' · ')}${m.length > 3 ? ` und ${m.length - 3} weitere` : ''}`);
      if (p.name === 'Frankfurt am Main' && z.seite === 'vor') gegenprobe(z, stuecke);
    }
  }
  ok(gesehen.size === 2, `${p.name}: ${gesehen.size} Vorstädte in der Welt statt 2`);
  ok(!towns.list().some((t) => t.sec.kind === 'vorstadt'), `${p.name}: Eine Vorstadt zählt als Ort`);
}
console.log(`Vorstädte: ${gross.length} Städte, ${alle.size} Häuser, ${plaene.size * 2} Pläne mit höchstens ${Math.round(last.nah)} Dreiecken nah und ${Math.round(last.fern)} fern, ${orte.length} Städte in der Welt (Vorhang mindestens ${Math.round(100 * stat.vorhang)} % so dicht wie ohne Häuser): ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

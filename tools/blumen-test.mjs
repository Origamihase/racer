// Prüfstand Blumen, Büsche und Rasen der Orte („Grafik weiter verbessern“, 23.12.2026, Teil 12).
//   node tools/blumen-test.mjs
// Vorher war jede Blüte eine glatte Kugel von bis zu 38 cm. In 147 Orten liegen die Beete um den Brunnen in den Folgen von
// BrunnenTV zwei, drei Meter vor der Kamera: Dort lagen bunte Steine auf dem Rasen, dazwischen dunkelgrüne Kegelkugeln,
// und die Bäume an 37 Brunnen waren glatte grüne Bälle. Jetzt haben Blüten Blätter und Büsche Laub (kit/blumen.js,
// citycore.js Part.ball). Geprüft ohne Grafikkarte, an den Dreiecken, die das Spiel zeichnet:
//  1. Eine Blüte hat Blätter mit Kerben dazwischen, eine erhabene Mitte in einer anderen Farbe und schaut nach oben. Am
//     Brunnen ist sie auch von unten geschlossen.
//  2. In jedem Kübel und jedem Beet, auch in allen Gärten: Jede Blüte liegt auf ihrem Laub, und von oben sieht man sie. Am
//     Fenster und auf dem Balkon hängt das Laub über den Rand, und die Blüten schauen zur Straße.
//  3. Büsche und Kronen: aus Büscheln, oben heller, weich beleuchtet, nirgends größer als die Kugel davor, nicht teurer.
//     Bäume und hohe Büsche an den Brunnen haben auf jedem Ballen kleinere Büschel, sonst sind es aus der Nähe nur Bälle.
//     Fische, Erbsen und Standbilder aus Bronze sind keine Büsche: Die Patina ist grün, hat aber keine Blätter.
//  4. Obst ist rund und hat keine Blütenblätter (die Kisten am Marktstand nutzten dieselbe Funktion).
//  5. Garten: Jeder Halm und jedes Gänseblümchen steht auf dem Rasen, nichts wächst durch Stein, Beet oder Buchs, und aus
//     den Kameras der Folge sieht man durch nichts hindurch.
//  6. Nichts davon zieht eine Zahl aus der Zufallsfolge des Spiels, sonst stünden danach andere Autos auf der Straße.
//  7. Kübel, Blumen, Moos, Bänke und Tauben gelten als Beiwerk: Herr Schönnbruns Wertung misst die Symmetrie des Brunnens
//     ohne sie (tools/brunnen-messen.mjs, wertung-test).
import { blick, flaechen } from './lib/ebenen.mjs';

const leinwand = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k in t ? t[k] : (...a) => (String(k).startsWith('create') ? { addColorStop() {}, a } : undefined)),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => leinwand, style: {} }) };
const { W, FIGUR, STANDBILD, STOFFDACH, formWert, istWeich, weichheit } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau, CITY, PAL } = await import('../src/world/kit/citycore.js');
const { buchs, krone, seerose, strauss, wiese } = await import('../src/world/kit/blumen.js');
const { bench, blossom, duck, flowerBed, moss, pigeon, tub } = await import('../src/world/kit/parts.js');
const { GARDEN } = await import('../src/world/kit/fountains.js');
const { islandRadius, STILL_LOW } = await import('../src/world/kit/layout.js');
const { passOf } = await import('../src/world/kit/brunnenpass.js');
const { places } = await import('../src/map/graph.js');
const { jedesKleid } = await import('./lib/festkleider.mjs');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
const liste = (l, n = 4) => `${l.length}: ${l.slice(0, n).join(' · ')}`;
const laenge = (v) => Math.hypot(...v);

// --- Mitschreiben, was gebaut wird --------------------------------------------------------------------------------------
// Blüten sind Fächer um eine Mitte, deren Rand abwechselnd weit draußen und weiter drinnen liegt (Blätter und Kerben);
// Halme sind freie Dreiecke, beleuchtet wie der Boden. Beides kommt aus Part.mesh, das Laub aus Part.netz, in den
// Koordinaten des Bausteins.
const Part = Object.getPrototypeOf(new Bau().F);
let mitschrift = null;
const imBaustein = (part, [x, y, z]) => {
  const e = part.bau.m.elements;
  return [0, 1, 2].map((k) => e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]);
};
const { mesh, netz } = Part;
Part.mesh = function (P, N, idx, col, o, ...rest) {
  if (mitschrift) {
    const Q = [];
    for (let i = 0; i < P.length; i += 3) Q.push(imBaustein(this, P.slice(i, i + 3)));
    // (das Laub im Blumenkasten ist das eine freie Netz, das kein Fächer ist)
    if (imKasten && !faecher({ Q, idx, col })) mitschrift.push({ laub: Array.from({ length: idx.length / 3 }, (_, t) => [0, 1, 2].map((e) => Q[idx[t * 3 + e]])) });
    else mitschrift.push({ Q, N, idx, col, o });
  }
  return mesh.call(this, P, N, idx, col, o, ...rest);
};
let netze = 0;
Part.netz = function (ws, hs, f, col, o) {
  netze++;
  if (mitschrift) {
    const q = (i, j) => imBaustein(this, f(i % ws, j));
    const laub = [];
    for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) laub.push([q(i, j), q(i + 1, j), q(i + 1, j + 1)], [q(i, j), q(i + 1, j + 1), q(i, j + 1)]);
    mitschrift.push({ laub });
  }
  return netz.call(this, ws, hs, f, col, o);
};
let imKasten = false;
const { bewuchs } = Bau.prototype;
Bau.prototype.bewuchs = function (...a) {
  imKasten = true;
  bewuchs.apply(this, a);
  imKasten = false;
  return this;
};
/** Abstand des Punkts p vom Dreieck [a, b, c]. */
function abstand(p, [a, b, c]) {
  const sub = (u, v) => u.map((x, k) => x - v[k]);
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const strecke = (u, v) => {
    const d = sub(v, u);
    const t = Math.min(1, Math.max(0, dot(sub(p, u), d) / (dot(d, d) || 1)));
    return laenge(sub(p, u.map((x, k) => x + d[k] * t)));
  };
  const [u, v, w] = [sub(b, a), sub(c, a), sub(p, a)];
  const [uu, uv, vv, wu, wv] = [dot(u, u), dot(u, v), dot(v, v), dot(w, u), dot(w, v)];
  const D = uu * vv - uv * uv;
  const [s, t] = D > 1e-12 ? [(vv * wu - uv * wv) / D, (uu * wv - uv * wu) / D] : [-1, -1];
  if (s >= 0 && t >= 0 && s + t <= 1) return laenge(sub(w, u.map((x, k) => x * s + v[k] * t)));
  return Math.min(strecke(a, b), strecke(b, c), strecke(c, a));
}
/** Fächer { mitte, rand, r (weitester Punkt), innen (nächster), blaetter, n (Achse), col }, wenn der Aufruf m einer ist. */
function faecher({ Q, idx, col }) {
  for (let t = 0; t < idx.length; t += 3) if (idx[t] !== 0) return null;
  if (idx.length !== 3 * (Q.length - 1) || Q.length < 6) return null;
  const [mitte, ...rand] = Q;
  const weit = rand.map((q) => laenge(q.map((v, k) => v - mitte[k])));
  const r = Math.max(...weit);
  // ein Blatt: ein Stück des Rands, das weiter draußen liegt als die Kerben daneben
  const aussen = weit.map((w) => w > 0.8 * r);
  const blaetter = aussen.filter((a, i) => a && !aussen[(i + aussen.length - 1) % aussen.length]).length;
  const n = [0, 0, 0];
  for (let i = 0; i < rand.length; i++) {
    const [u, v] = [rand[i], rand[(i + 1) % rand.length]].map((q) => q.map((x, k) => x - mitte[k]));
    n[0] += u[1] * v[2] - u[2] * v[1];
    n[1] += u[2] * v[0] - u[0] * v[2];
    n[2] += u[0] * v[1] - u[1] * v[0];
  }
  return { mitte, rand, r, innen: Math.min(...weit), blaetter, n: n.map((v) => v / laenge(n)), col };
}
/** Baut f(b) und gibt { blueten, mitten, halme, tris, b } zurück. */
function gebaut(f, opt = {}) {
  mitschrift = [];
  const b = new Bau(opt);
  const info = f(b);
  const auf = mitschrift;
  mitschrift = null;
  return { ...sortiert(auf), b, info };
}
function sortiert(alles) {
  // (eine Blume baut erst ihr Laub, dann ihre Blüten)
  let laub = null;
  const auf = alles.filter((m) => {
    if (m.laub) laub = m.laub;
    else m.auf = laub;
    return !m.laub;
  });
  const f = auf.map((m) => {
    const x = faecher(m);
    return x && { ...x, laub: m.auf };
  });
  // (die Unterseite einer Blüte ist derselbe Fächer noch einmal, von unten gesehen: Sie zählt nicht als Blüte)
  const blueten = f.filter((x, i) => x && x.blaetter >= 5 && !(f[i - 1] && f[i - 1].blaetter >= 5 && laenge(f[i - 1].mitte.map((v, k) => v - x.mitte[k])) < 0.4 * x.r && f[i - 1].col === x.col && f[i - 1].rand.every((q, j) => laenge(q.map((v, k) => v - x.rand[j][k])) < 1e-6)));
  const mitten = f.filter((x) => x && x.blaetter === 0);
  const halme = auf.filter((m) => m.o?.flat && m.N && m.N.every((v, i) => v === (i % 3 === 1 ? 1 : 0)));
  return { blueten, mitten, halme };
}
const city = createCityKit(W);
/** Einen Baustein neu bauen und dabei mitschreiben. */
function baustein(kit, name) {
  mitschrift = [];
  const g = kit.geo(name);
  const auf = mitschrift;
  mitschrift = null;
  return { ...sortiert(auf), g };
}
const kitMit = (name) => Object.values(city).find((k) => k?.list && k.geo && k.list().includes(name));

/** Senkrecht über und unter (x, z): Höhen aller Flächen aus tris, die nach oben schauen. Zellen von 25 cm. */
function hoehen(tris) {
  const Z = 0.25;
  const zellen = new Map();
  for (const t of tris) {
    if (Math.abs(t.n[1]) < 1e-4) continue;
    const [x0, x1] = [Math.min(...t.p.map((q) => q[0])), Math.max(...t.p.map((q) => q[0]))];
    const [z0, z1] = [Math.min(...t.p.map((q) => q[2])), Math.max(...t.p.map((q) => q[2]))];
    for (let i = Math.floor(x0 / Z); i <= Math.floor(x1 / Z); i++) for (let j = Math.floor(z0 / Z); j <= Math.floor(z1 / Z); j++) {
      const k = i * 4096 + j;
      const l = zellen.get(k);
      if (l) l.push(t);
      else zellen.set(k, [t]);
    }
  }
  return (x, z) => {
    const out = [];
    for (const t of zellen.get(Math.floor(x / Z) * 4096 + Math.floor(z / Z)) ?? []) {
      const [a, b, c] = t.p;
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
      const l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (l1 < 0 || l2 < 0 || l1 + l2 > 1) continue;
      out.push({ y: l1 * a[1] + l2 * b[1] + (1 - l1 - l2) * c[1], auf: t.n[1] > 0 });
    }
    return out;
  };
}

// --- 1. Eine Blüte ------------------------------------------------------------------------------------------------------
{
  for (const n of [[0, 1, 0], [0.5, 0.8, 0.33], [0, 0.05, 1]]) {
    const l = laenge(n);
    const achse = n.map((v) => v / l);
    const B = gebaut((b) => b.F.bluete([1, 2, 3], achse, 0.1, PAL.red, 0.7));
    ok(B.blueten.length === 1 && B.blueten[0].blaetter === 5, `Blüte: ${B.blueten[0]?.blaetter ?? 0} Blätter`);
    const f = B.blueten[0];
    if (!f) continue;
    ok(f.innen < 0.75 * f.r, `Blüte: Kerben bis ${(f.innen / f.r).toFixed(2)} des Radius, sie sieht aus wie eine Scheibe`);
    ok(f.r > 0.09 && f.r < 0.12, `Blüte vom Radius 0,1: Ihre Blätter reichen bis ${f.r.toFixed(3)}`);
    ok(f.n.reduce((m, v, k) => m + v * achse[k], 0) > 0.99, 'Blüte: Ihre Blätter schauen nicht in die Richtung ihrer Achse');
    const m = B.mitten[0];
    ok(m && m.col !== f.col && m.r < 0.5 * f.r, 'Blüte: ohne Mitte in einer anderen Farbe');
    ok(m && m.mitte.reduce((s, v, k) => s + (v - f.mitte[k]) * achse[k], 0) > 0.01, 'Blüte: Die Mitte steht nicht aus ihr heraus');
    // am Brunnen (zu) gehört jede Kante zu zwei Flächen
    const Z = gebaut((b) => b.F.bluete([1, 2, 3], achse, 0.1, PAL.red, 0.7), { zu: true });
    const rot = flaechen({ fixed: Z.b.F.geometry() });
    const o = [1, 2, 3].map((v, k) => v - achse[k] * 0.6 + (k === 0 ? 0.05 : 0));
    ok(blick(rot, o, [1, 2, 3], 30, 120).hohl === 0, 'Blüte am Brunnen: von unten sieht man durch sie hindurch');
  }
  ok(gebaut((b) => b.F.bluete([0, 0, 0], [0, 1, 0], 0.1, PAL.signYellow)).mitten[0]?.col !== PAL.signYellow, 'Gelbe Blüte: Ihre Mitte ist auch gelb');
  ok(gebaut((b) => seerose(b, 0, 0, 0, 0.1, 0xf4a6c0)).blueten.length === 2, 'Seerose: nicht zwei Kränze aus Blättern');
}

// --- 2. Kübel und Beete ---------------------------------------------------------------------------------------------------
/** Blüten, die nicht auf ihrem Laub liegen oder von oben kaum zu sehen sind. */
function pruefeBlueten(wo, { blueten }, g) {
  const tris = flaechen({ fixed: g.fixed, tint: g.tint });
  const bei = hoehen(tris);
  const schwebt = [];
  const verdeckt = [];
  for (const f of blueten) {
    if (f.r < 0.05) continue; // Gänseblümchen: unten beim Rasen
    const weg = Math.min(...(f.laub ?? []).map((t) => abstand(f.mitte, t)));
    // (eine Blüte, die zur Seite schaut, reicht mit ihren unteren Blättern ins Laub)
    if (weg > (f.n[1] > 0.6 ? 0.5 : 0.75) * f.r) schwebt.push(`${f.mitte.map((v) => v.toFixed(2)).join('/')} ${(weg * 100).toFixed(0)} cm`);
    // Mitten der Dreiecke zwischen Mitte und Rand: Liegt etwas darüber?
    let frei = 0;
    let n = 0;
    for (const [i, q] of f.rand.entries()) {
      const q2 = f.rand[(i + 1) % f.rand.length];
      const p = q.map((v, k) => 0.5 * f.mitte[k] + 0.25 * (v + q2[k]));
      n++;
      if (!bei(p[0], p[2]).some((h) => h.y > p[1] + 0.02 && h.y < p[1] + 0.5)) frei++; // (die Markise zählt nicht)
    }
    if (frei < 0.55 * n) verdeckt.push(`${f.mitte.map((v) => v.toFixed(2)).join('/')} ${Math.round((100 * frei) / n)} %`);
  }
  ok(!schwebt.length, `${wo}: Blüten schweben über dem Laub (${liste(schwebt)})`);
  ok(verdeckt.length <= 0.06 * blueten.length, `${wo}: Blüten stecken im Laub oder unter anderen (${liste(verdeckt)} von ${blueten.length})`);
}
/** Weich beleuchtete grüne Ecken: wie viele die Struktur der Blätter bekommen (laub) und wie viele nicht (kahl). */
function blattwerk({ fixed: { attributes: { color: c, cwForm: f } } }) {
  const n = { laub: 0, kahl: 0, stoff: 0 };
  for (let i = 0; i < f.count; i++) {
    if (c.getY(i) <= 1.02 * c.getX(i) || c.getY(i) <= 1.5 * c.getZ(i)) continue;
    // Auch grüne Markisen haben eine positive Kennung. Wie der Shader nur weiche Formen als Laub prüfen.
    const v = f.array[i];
    if (istWeich(v)) n[weichheit(v) === 1 ? 'laub' : 'kahl']++;
    else if (weichheit(v) === STOFFDACH) n.stoff++;
  }
  return n;
}
const kuebel = {};
for (const [name, mindestens] of [['flowerTub', 8], ['flowerTubSquare', 6], ['flowerBed', 12], ['stallFlowers', 15], ['shopFlowers', 10]]) {
  const kit = kitMit(name);
  ok(kit, `${name}: Baustein fehlt`);
  if (!kit) continue;
  const B = baustein(kit, name);
  kuebel[name] = B.g.info.tris;
  ok(B.blueten.length >= mindestens, `${name}: nur ${B.blueten.length} Blüten`);
  ok(new Set(B.blueten.map((f) => f.col)).size >= 2, `${name}: alle Blüten in einer Farbe`);
  pruefeBlueten(name, B, B.g);
  const { laub, kahl, stoff } = blattwerk(B.g);
  if (name === 'shopFlowers') {
    // (nur das Laub des Ladens: Den wilden Wein an der Seitenwand lost haus-bau.js brandwand aus, laub-test prüft ihn)
    ok(stoff === 7 * 6 && laub >= 200, `${name}: ${stoff} grüne Ecken auf sieben Stoffstreifen und ${laub} am Laub`);
  }
  ok(laub > 100 && !kahl, `${name}: ${kahl} von ${laub + kahl} Ecken des Laubs sind glatt, ohne die Struktur der Blätter`);
}
// Kübel stehen in jedem Ort zu Dutzenden: nicht mehr Dreiecke als mit den sieben Kugeln davor (je 48) auf demselben Topf
ok(kuebel.flowerTub <= 144 + 7 * 48, `Blumenkübel: ${kuebel.flowerTub} Dreiecke, mit den Kugeln waren es ${144 + 7 * 48}`);

// Am Fenster und auf dem Balkon (Bau.bewuchs): Laub, das über den Rand hängt, darauf Blüten zur Straße
for (const [name, x, f, hoechstens] of [
  ['Blumenkasten am Fenster', 0.6, (b) => b.flowerBox(0, 3, 1.2, PAL.red), 80],
  ['Balkon', 4, (b) => (b.F.box(0, 2.8, 0.2, 8, 0.2, 0.26, CITY.woodDark), b.bewuchs(b.F, -3.99, 3.99, 3, 0.2, 0.3, [PAL.red, PAL.orange, PAL.blossom[1]], { s: 0.24, rb: 0.16 })), 490],
]) {
  const B = gebaut(f);
  const tris = flaechen({ fixed: B.b.F.geometry(), gloss: B.b.G.geometry() });
  ok(tris.length <= hoechstens, `${name}: ${tris.length} Dreiecke`);
  ok(B.blueten.length >= 1.6 * x * 2, `${name}: nur ${B.blueten.length} Blüten auf ${(2 * x).toFixed(1)} m`);
  ok(new Set(B.blueten.map((b) => b.col)).size >= 2, `${name}: alle Blüten in einer Farbe`);
  const los = B.blueten.filter((b) => Math.min(...(b.laub ?? []).map((t) => abstand(b.mitte, t))) > 0.75 * b.r);
  ok(!los.length, `${name}: ${los.length} Blüten schweben über dem Laub`);
  ok(B.blueten.every((b) => b.n[2] > 0.6), `${name}: Blüten schauen zur Wand oder in den Himmel statt zur Straße`);
  // Laub und Kasten allein, dahinter die Wand: Aus keiner Richtung der Straße sieht man hinein, auch nicht die Wand entlang
  const laub = B.blueten[0].laub;
  const zacken = laub.flat().filter((q) => q[2] > 0.3).map((q) => q[1]);
  ok(Math.min(...zacken) < 2.92 && Math.max(...zacken) - Math.min(...zacken) > 0.15, `${name}: Das Laub hängt nicht über den Rand`);
  const eigen = new Set(B.blueten.flatMap((b) => [b.mitte, ...b.rand]).map((q) => q.map(Math.fround).join()));
  const wand = [[[-9, -9, 0], [9, -9, 0], [9, 9, 0]], [[-9, -9, 0], [9, 9, 0], [-9, 9, 0]]].map((p) => ({ p, n: [0, 0, 1], c: new Float32Array(9).fill(1), g: 0 }));
  const kahl = [...tris.filter((t) => !t.p.every((q) => eigen.has(q.join()))), ...wand];
  for (const [auge, ziel] of [[[0, 1.5, 6], 0], [[0, 4, 6], 0], ...[-1, 1].flatMap((k) => [[[k * (x + 1), 1.6, 1.6], k * x], [[k * (x + 1), 4.5, 2], k * x]])]) {
    const loch = blick(kahl, auge, [ziel, 2.97, 0.2], ziel ? 12 : 24, 400);
    ok(loch.kern <= 12, `${name}: Von ${auge.join('/')} sieht man durch ${Math.round(loch.kern)} Bildpunkte in ihn hinein (${loch.wokern})`);
    ok(!loch.flimmert, `${name}: Von ${auge.join('/')} flimmern ${Math.round(loch.flimmert)} Bildpunkte, zwei Flächen in derselben Ebene (${loch.wo})`);
  }
}

// --- 3. Büsche und Kronen ---------------------------------------------------------------------------------------------------
const glatt = (col, o) => {
  const b = new Bau();
  b.F.ball(0, 5, 0, 0.5, col, o);
  return b.F.geometry();
};
for (const col of [CITY.leaf, CITY.leafDark, ...PAL.crown]) {
  for (const o of [{ ws: 7, hs: 4 }, { ws: 9, hs: 6, k: 0.9 }, { ws: 12, hs: 8 }, {}]) {
    const g = glatt(col, o);
    const stein = glatt(PAL.stone, o);
    const P = g.attributes.position.array;
    const r = [];
    const hell = [[], []];
    let weich = 0;
    for (let i = 0; i < P.length; i += 3) {
      r.push(Math.hypot(P[i], P[i + 1] - 5, P[i + 2]));
      if (weichheit(g.attributes.cwForm.array[i / 3]) === 1) weich++;
      const h = (P[i + 1] - 5) / 0.5;
      if (Math.abs(h) > 0.5) hell[h > 0 ? 1 : 0].push(g.attributes.color.array[i + 1]);
    }
    const m = (l) => l.reduce((a, v) => a + v, 0) / l.length;
    const was = `Busch ${col.toString(16)} (${o.ws ?? 10} × ${o.hs ?? 6})`;
    ok(weich === P.length / 3, `${was}: ${P.length / 3 - weich} Ecken sind hart beleuchtet wie Stein oder ohne die Struktur der Blätter`);
    ok(Math.max(...r) <= 0.5 + 1e-6, `${was}: ragt ${((Math.max(...r) - 0.5) * 100).toFixed(1)} cm über die Kugel hinaus`);
    ok(Math.min(...r) < 0.46 && Math.min(...r) > 0.38, `${was}: glatt wie ein Stein oder zerklüftet (Radius ${Math.min(...r).toFixed(2)} bis ${Math.max(...r).toFixed(2)})`);
    ok(m(hell[1]) > 1.25 * m(hell[0]), `${was}: oben nicht heller als unten (${m(hell[1]).toFixed(3)} zu ${m(hell[0]).toFixed(3)})`);
    ok(P.length <= stein.attributes.position.array.length, `${was}: ${P.length / 9} Dreiecke statt ${stein.attributes.position.array.length / 9}`);
    ok(!stein.attributes.cwForm.array.some(istWeich), `Stein (${o.ws ?? 10} × ${o.hs ?? 6}): weich beleuchtet wie Laub`);
    const innen = flaechen({ g }).filter((t) => t.n[0] * t.p[0][0] + t.n[1] * (t.p[0][1] - 5) + t.n[2] * t.p[0][2] <= 0);
    ok(!innen.length, `${was}: ${innen.length} Flächen schauen nach innen`);
  }
}
{
  const b = new Bau();
  buchs(b, 0, 1, 0, 0.3);
  const f = b.F.geometry().attributes.cwForm.array;
  ok(f.length && f.every(istWeich), 'Buchskugel: hart beleuchtet wie Stein');
}

// Eine Baumkrone (krone) aus Ballen: Jeder Ballen trägt außen kleinere Büschel. Mitgeschrieben wird, was Part.ball baut:
// ein Netz aus Laub (laub) oder eine glatte Kugel.
const { ball } = Part;
let ballen = null;
Part.ball = function (x, y, z, r, col, o = {}) {
  const e = this.bau.m.elements;
  const s = Math.hypot(e[0], e[1], e[2]) * Math.max(o.sx ?? 1, o.sz ?? 1);
  if (!ballen) return ball.call(this, x, y, z, r, col, o);
  const vorher = netze;
  ball.call(this, x, y, z, r, col, o);
  ballen.push({ p: imBaustein(this, [x, y, z]), r: r * s, farbe: this.bau.recol?.(col) ?? col, laub: netze > vorher });
  return this;
};
/** Was fn an Ballen baut. */
const alsBallen = (fn) => {
  ballen = [];
  fn();
  const l = ballen;
  ballen = null;
  return l;
};
/** Die kleineren Büschel, die auf dem Ballen B sitzen und aus ihm herausragen. */
const bueschelAuf = (B, alle) => alle.filter((A) => {
  const d = laenge(A.p.map((v, k) => v - B.p[k]));
  return A.laub && A.r < 0.98 * B.r && d < B.r && d + A.r > 1.02 * B.r;
});
for (const [was, l] of Object.entries({
  'ein hoher Busch': [[1.5, 1.1, -0.7, 0.63]], 'eine Krone aus sieben Ballen': [0, 1, 2, 3, 4, 5, 6].map((i) => [0.65 * Math.cos(i * 2.4), 1.42 + i * 0.144, 0.53 * Math.sin(i * 2.4), 0.52]),
  'eine flache Krone': [[0, 3, 0, 0.86, 0.8], [0.7, 2.4, 0, 0.66], [-0.6, 2.3, 0.4, 0.66]],
})) {
  const b = new Bau({ zu: true });
  const alle = alsBallen(() => krone(b, l));
  const g = b.done({});
  const gross = alle.filter((B) => l.some(([x, y, z, r]) => Math.hypot(B.p[0] - x, B.p[1] - y, B.p[2] - z) < 1e-6 && B.r > 0.8 * r));
  ok(gross.length === l.length && alle.every((B) => B.laub), `${was}: ${gross.length} Ballen statt ${l.length}`);
  const nackt = gross.filter((B) => bueschelAuf(B, alle).length < 5);
  ok(!nackt.length, `${was}: ${nackt.length} von ${gross.length} Ballen ohne Büschel, aus der Nähe ein Ball`);
  // kein Büschel hängt frei: Es steckt mit seiner Mitte in einem der Ballen, und nichts ragt weiter hinaus als 10 %
  const frei = alle.filter((A) => !l.some(([x, y, z, r, sy = 1]) => Math.hypot(A.p[0] - x, (A.p[1] - y) / sy, A.p[2] - z) < r));
  ok(!frei.length, `${was}: ${frei.length} Büschel hängen in der Luft`);
  ok(!blattwerk(g).kahl && blattwerk(g).laub === g.fixed.attributes.position.count, `${was}: Laub ohne die Struktur der Blätter`);
  const P = g.fixed.attributes.position.array;
  let weit = 0;
  for (let i = 0; i < P.length; i += 3) weit = Math.max(weit, Math.min(...l.map(([x, y, z, r]) => Math.hypot(P[i] - x, P[i + 1] - y, P[i + 2] - z) / r)));
  ok(weit <= 1.1, `${was}: ragt ${((weit - 1) * 100).toFixed(0)} % über ihre Ballen hinaus`);
  ok(P.length / 9 <= 760 * l.length, `${was}: ${P.length / 9} Dreiecke für ${l.length} Ballen`);
  // aus der Ferne sind es wieder die Ballen allein
  const f = new Bau({ lod: 1 });
  krone(f, l);
  ok(f.F.ecken / 3 <= 70 * l.length, `${was} in der Ferne: ${f.F.ecken / 3} Dreiecke`);
}

// --- 4. Obst ist rund -------------------------------------------------------------------------------------------------------
{
  const B = baustein(kitMit('stallFruit'), 'stallFruit');
  ok(!B.blueten.length, `Obststand: ${B.blueten.length} Blüten in den Kisten`);
  ok(B.g.info.tris > 1000, 'Obststand: leere Kisten');
}

// --- 5. Die Gärten ------------------------------------------------------------------------------------------------------------
let gaerten = 0;
let blumen = 0;
let grashalme = 0;
{
  const K = city.fountains;
  const da = new Set();
  let schlimmstes = 0;
  const laubFarben = new Set([CITY.leaf, CITY.leafDark, ...PAL.crown]);
  let kronen = 0;
  let bronze = 0;
  for (const p of jedesKleid(places)) {
    const pass = passOf(p);
    if (!pass) continue;
    const r = islandRadius(p);
    const def = K.ortsbrunnen(pass, p.key) ?? pass.kind;
    // der Brunnen selbst: große Ballen Laub tragen Büschel, Erbsen und Fische sind rund, und in Bronze wächst nichts
    let brunnen;
    const kugeln = alsBallen(() => (brunnen = K.geo(def)));
    const { info } = brunnen;
    const grosse = kugeln.filter((B) => B.laub && B.r >= 0.45 && !kugeln.some((G) => bueschelAuf(G, [B]).length));
    const nackt = grosse.filter((B) => bueschelAuf(B, kugeln).length < 4);
    kronen += kugeln.some((B) => B.laub && bueschelAuf(B, kugeln).length >= 5) ? 1 : 0;
    ok(!nackt.length, `Brunnen in ${p.name}: ${nackt.length} Ballen Laub von ${nackt.map((B) => (2 * B.r).toFixed(1)).join(', ')} m ohne Büschel, aus der Nähe ein Ball`);
    const falsch = kugeln.filter((B) => B.laub && (!laubFarben.has(B.farbe) || B.r < 0.06));
    ok(!falsch.length, `Brunnen in ${p.name}: ${falsch.length} Kugeln sind Büsche, aber aus Bronze oder so klein wie eine Erbse`);
    // (Tiere sind FIGUR und haben nie Blätter: Am Hals einer Taube schimmert es grün wie Patina)
    const tier = weichheit(formWert(null, FIGUR));
    let patina = 0;
    let blaetter = 0;
    for (const { attributes: { color: c, cwForm: f } } of [brunnen.fixed, brunnen.tint].filter(Boolean)) {
      for (let i = 0; i < f.count; i++) {
        // (Laub hat mindestens 1,7-mal so viel Grün wie Blau, die Patina 1,3-mal)
        // Wie im Blatt-Shader sind nur weiche Formen Kandidaten. Die hellgrünen Flechten in Perth haben RINDE.
        if (!istWeich(f.array[i]) || weichheit(f.array[i]) === tier || c.getY(i) < 1.02 * c.getX(i) || c.getY(i) < c.getZ(i) || c.getY(i) > 1.5 * c.getZ(i)) continue;
        patina++;
        if (weichheit(f.array[i]) !== STANDBILD) blaetter++;
      }
    }
    if (patina) bronze++;
    ok(!blaetter, `Brunnen in ${p.name}: ${blaetter} Ecken eines Standbilds bekommen die Blattstruktur, die Bronze sieht aus wie ein Busch`);
    if (!(r - info.r >= GARDEN.min) || info.special) continue;
    const kurz = `Garten:${info.r}|${r.toFixed(2)}|${pass.kind}`;
    if (da.has(kurz)) continue;
    da.add(kurz);
    mitschrift = [];
    K.onIsland(pass.kind, r, def);
    // (vor einem niedrigen Brunnen bleibt der Blick aus dem Wagen frei: Dann heißt der Garten „…|offen“, fountains.js onIsland)
    const name = K.list().includes(kurz + '|offen') ? kurz + '|offen' : kurz;
    const S = sortiert(mitschrift);
    mitschrift = null;
    const g = K.geo(name);
    gaerten++;
    const wo = `Garten in ${p.name}`;
    ok(S.blueten.filter((f) => f.r > 0.05).length >= 30, `${wo}: nur ${S.blueten.length} Blüten`);
    pruefeBlueten(wo, S, g);
    blumen += S.blueten.length;
    // Halme und Gänseblümchen: unter ihrem Fuß liegt der Rasen, sonst nichts
    const [a, c] = [info.r + 0.06, r - 0.04];
    const halme = S.halme.flatMap(({ Q }) => Q.filter((q, i) => i % 3 < 2));
    grashalme += halme.length / 2;
    ok(halme.length > 100, `${wo}: kein Gras auf dem Rasen (${halme.length / 2} Halme)`);
    const marke = (q) => q.map(Math.fround).join();
    const eigen = new Set([...S.halme.flatMap(({ Q }) => Q), ...S.blueten.filter((f) => f.r < 0.05).flatMap((f) => [f.mitte, ...f.rand])].map(marke));
    const fest = hoehen(flaechen({ fixed: g.fixed }).filter((t) => !t.p.every((q) => eigen.has(marke(q)))));
    const daneben = [];
    for (const [x, y, z] of [...halme, ...S.blueten.filter((f) => f.r < 0.05).map((f) => [f.mitte[0], 0.06, f.mitte[2]])]) {
      const d = Math.hypot(x, z);
      // (unter dem Bauch einer Buchskugel darf es wachsen: Die nächste Fläche über dem Fuß schaut dort nach unten)
      const [oben] = fest(x, z).filter((h) => h.y > 0.0605).sort((p, q) => p.y - q.y);
      if (d < a + 0.08 || d > c - 0.08 || Math.abs(y - 0.06) > 0.001 || oben?.auf) daneben.push(`${x.toFixed(2)}/${z.toFixed(2)}${oben ? ` unter ${oben.y.toFixed(3)}` : ` bei ${d.toFixed(2)} von ${a.toFixed(2)} bis ${c.toFixed(2)}`}`);
    }
    ok(!daneben.length, `${wo}: Gras oder Gänseblümchen in Stein, Beet oder Buchs (${liste(daneben)})`);
    // rundum aus den Höhen der Kameras einer Folge
    const tris = flaechen({ fixed: g.fixed, gloss: g.gloss });
    for (const [w, d, h] of [[STILL_LOW.a, info.r + STILL_LOW.d, STILL_LOW.y], [0.4, r + 1, 1.3], [2.5, r + 1, 0.5], [4.4, r + 1, 1.3]]) {
      const loch = blick(tris, [Math.sin(w) * d, h, Math.cos(w) * d], [0, 0.4, 0], 55, 160);
      schlimmstes = Math.max(schlimmstes, loch.kern);
      ok(loch.kern <= 60, `${wo}: Durch ${Math.round(loch.kern)} Bildpunkte sieht man hindurch (${loch.wokern})`);
    }
  }
  ok(gaerten >= 20, `nur ${gaerten} Gärten geprüft`);
  ok(kronen >= 9 && bronze >= 40, `nur ${kronen} Brunnen mit Baum oder hohem Busch und ${bronze} mit grüner Bronze geprüft`);
  if (process.env.LOCH) console.log('größtes Loch', schlimmstes);
}

// --- 6. Die Zufallsfolge ------------------------------------------------------------------------------------------------------
{
  const b = new Bau({ zu: true });
  const W0 = Math.random;
  let wuerfe = 0;
  Math.random = () => (wuerfe++, W0());
  strauss(b, 1, 0, 2, 0.8, 0.2, [PAL.red, PAL.orange], 12, 0.1);
  seerose(b, 0, 0, 0, 0.1, PAL.red);
  buchs(b, 2, 0.3, 1, 0.3);
  wiese(b, 3, 5, 0.06, PAL.grass[2], () => true, 7);
  Math.random = W0;
  ok(!wuerfe, `Blumen und Gras ziehen ${wuerfe} Zahlen aus der Zufallsfolge des Spiels`);
}

// --- 7. Beiwerk am Brunnen ------------------------------------------------------------------------------------------------------
for (const [name, f] of Object.entries({
  Bank: (b) => bench(b, 1, 0, 2, 0.4), Blume: (b) => blossom(b, 1, 0.4, 2, 0.12, PAL.red), Laub: (b) => blossom(b, 1, 0.4, 2, 0.12, CITY.leaf),
  Kübel: (b) => tub(b, 1, 0, 2, 0.4), Beet: (b) => flowerBed(b, 1, 0, 2, 0.8), Moos: (b) => moss(b, 1, 0, 2, 0.3), Taube: (b) => pigeon(b, 1, 0, 2), Ente: (b) => duck(b, 1, 0, 2),
})) {
  const b = new Bau();
  b.F.box(0, 0, 0, 1, 1, 1, PAL.stone);
  const von = b.F.ecken;
  f(b);
  const bis = b.F.ecken;
  b.F.box(0, 1, 0, 1, 1, 1, PAL.stone);
  const { fixed, info } = b.done({ kind: 'fountain' });
  const drin = (i) => (info.beiwerk ?? []).some(([teil, a, e]) => teil === 'fixed' && i >= a && i < e);
  const n = fixed.attributes.position.count;
  const falsch = Array.from({ length: n }, (_, i) => i).filter((i) => drin(i) !== (i >= von && i < bis));
  ok(bis > von && !falsch.length, `${name} am Brunnen: ${falsch.length} von ${n} Ecken falsch zugeordnet, die Wertung misst ihn mit`);
}

console.log(`Blumen: Kübel ${kuebel.flowerTub} Dreiecke, ${gaerten} verschiedene Gärten mit ${blumen} Blüten und ${grashalme} Halmen`);
if (fails) {
  console.error(`${fails} Fehler (${checks} Prüfungen)`);
  process.exit(1);
}
console.log(`✓ ${checks} Prüfungen`);

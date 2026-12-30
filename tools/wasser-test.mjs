// Prüfstand Wasser in Brunnen, Teichen und Häfen („Grafik weiter verbessern“, 23.12.2026, Teil 10).
//   node tools/wasser-test.mjs
// Vorher war jede Wasserfläche ein blasses, einfarbiges Blau mit einem Raster weißer Punkte, und am Mannheimer Wasserturm und
// in vier Trinkbrunnen lag sie im Stein: Der Beckenrand war ein voller Klotz, die Strahlen sprangen aus der Platte. Jetzt hat
// das Wasser Wellen, Tiefe, ein Lichtnetz am Grund und spiegelt den Platz (kit/brunnenwasser.js). Geprüft ohne Grafikkarte:
//  1. Jede Wasserfläche aller Baukästen und jedes Hauptbrunnens ist von oben zu sehen, schaut nach oben und kennt den Abstand
//     zu ihrem Rand (danach färbt sie der Shader).
//  2. Der Shader, in Node gerechnet: überall eine Farbe, am Rand hell, in der Mitte tief, in der Ferne ruhig (sonst flimmert
//     es), im Hafen kein Lichtnetz, ohne Strahlen ruhiger, Regen und Fensterlicht nur bei Regen und in der Nacht, neben
//     einem Ring um einen Strahl keine Deckkraft (sonst schwarze Punkte). Die Strahlen haben laufende Fäden, ein
//     senkrechter zerfällt oben (vorher endete er wie abgesägt), und die Tropfen sind rund (vorher Rauten). Wo ein Strahl
//     auftrifft, schäumt es (vorher hörte er am Wasser wie abgeschnitten auf).
//  3. Jeder Eingriff in den Shader von three.js sitzt.
import { bildpunkt } from './lib/glsl.mjs';

const leinwand = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => leinwand, style: {} }) };
const { ShaderLib } = await import('three');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { kleidKey, passOf } = await import('../src/world/kit/brunnenpass.js');
const { jedesKleid } = await import('./lib/festkleider.mjs');
const { WASSER_GLSL, waterMaterial, fernDicke, flaechenFlow } = await import('../src/world/kit/brunnenwasser.js');

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('  FEHLER: ' + msg);
  }
};
// Die Funktionen des Shaders als JavaScript: G.ckLage(…), G.ckWasser(…) …
const funktionen = (text) => bildpunkt(`${text}\nvoid main() { gl_FragColor = vec4( 0.0 ); }`);
const G = funktionen(WASSER_GLSL.HILFE);
const lage = (f) => G.ckLage(f);
const liste = (l, n = 4) => `${l.length}: ${l.slice(0, n).join(' · ')}`;

// --- 1. Die Flächen -----------------------------------------------------------------------------------------------------
/** Die waagerechten Wasserflächen eines Bauteils, je Höhe und Zusammenhang eine: { y, A, tris: [{ p, f, u, A, auf }] }. */
function flaechen(g) {
  const a = g?.water?.attributes;
  if (!a) return [];
  const [P, F, K, U] = [a.position.array, a.aFlow.array, a.aKind.array, a.uv.array];
  const an = new Map(); // Ecke → Fläche
  const out = new Set();
  for (let i = 0; i < K.length; i += 3) {
    if (K[i] !== 0) continue;
    const p = [0, 1, 2].map((k) => Array.from(P.subarray((i + k) * 3, (i + k) * 3 + 3)));
    const ys = p.map((q) => q[1]);
    if (Math.max(...ys) - Math.min(...ys) > 0.02) continue; // Wasserwand
    const n = ((p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2])) / 2;
    if (Math.abs(n) < 1e-7) continue;
    const t = { p, f: [0, 1, 2].map((k) => Array.from(F.subarray((i + k) * 4, (i + k) * 4 + 4))), u: [0, 1, 2].map((k) => [U[(i + k) * 2], U[(i + k) * 2 + 1]]), A: Math.abs(n), auf: n > 0 };
    let fl = { y: ys[0], tris: [t] };
    const ecken = p.map((q) => q.map((v) => Math.round(v * 2000)).join());
    for (const e of ecken) {
      const da = an.get(e);
      if (!da || da === fl) continue;
      // zwei Teile gehören zusammen
      const [gross, klein] = da.tris.length > fl.tris.length ? [da, fl] : [fl, da];
      gross.tris.push(...klein.tris);
      for (const [k, v] of an) if (v === klein) an.set(k, gross);
      out.delete(klein);
      fl = gross;
    }
    for (const e of ecken) an.set(e, fl);
    out.add(fl);
  }
  for (const f of out) f.A = f.tris.reduce((s, t) => s + t.A, 0);
  return [...out];
}

const UEBER = 0.4; // so dicht über dem Wasser deckt ein Stein es zu (eine Schale oder Brücke weiter oben nicht)
/** Liegt über (fast) der ganzen Fläche bis UEBER Meter höher Stein? */
function imStein(g, fl) {
  const stein = [];
  for (const k of ['tint', 'fixed', 'gloss', 'roof']) {
    const P = g[k]?.attributes?.position?.array ?? [];
    for (let i = 0; i < P.length; i += 9) {
      if (Math.max(P[i + 1], P[i + 4], P[i + 7]) < fl.y || Math.min(P[i + 1], P[i + 4], P[i + 7]) > fl.y + UEBER) continue;
      const d = (P[i + 5] - P[i + 8]) * (P[i] - P[i + 6]) + (P[i + 6] - P[i + 3]) * (P[i + 2] - P[i + 8]);
      if (Math.abs(d) > 1e-9) stein.push([d, ...P.slice(i, i + 9)]);
    }
  }
  let frei = 0;
  for (const { p, A } of fl.tris) {
    // (in m² gleiche Dreiecke zerlegt, die Mitte jedes davon, vom Rand her)
    const m = Math.max(4, Math.min(12, Math.ceil(Math.sqrt(A) * 3)));
    for (let n = m * m - 1; n >= 0; n--) {
      const [i, j] = [n % m, Math.floor(n / m)];
      const [u, v] = i + j < m ? [(i + 1 / 3) / m, (j + 1 / 3) / m] : [(m - i - 1 / 3) / m, (m - j - 1 / 3) / m];
      const x = p[0][0] + (p[1][0] - p[0][0]) * u + (p[2][0] - p[0][0]) * v;
      const z = p[0][2] + (p[1][2] - p[0][2]) * u + (p[2][2] - p[0][2]) * v;
      if (stein.some(([d, ax, ay, az, bx, by, bz, cx, cy, cz]) => {
        const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
        const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
        const y = a * ay + b * by + (1 - a - b) * cy;
        return a >= 0 && b >= 0 && a + b <= 1 && y > fl.y && y < fl.y + UEBER;
      })) continue;
      frei += A / m / m;
      if (frei > 0.05 * fl.A) return false;
    }
  }
  return true;
}

const abstand = ([x, z], [ax, az, bx, bz]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};
const RANDLOS = 0.05; // m: Eine Kante mit mehr Abstand zum Rand ist keiner

/** Die Beckenränder einer Fläche: Kanten nur eines Dreiecks, an denen der Shader Rand sieht. { u (in uv), p, weg } */
function raender(fl) {
  const kanten = new Map();
  const key = (q) => q.map((v) => Math.round(v * 2000)).join();
  for (const { p, f, u } of fl.tris) for (let k = 0; k < 3; k++) {
    const [i, j, l] = [k, (k + 1) % 3, (k + 2) % 3];
    const id = [key(p[i]), key(p[j])].sort().join('|');
    const rand = Math.min(lage(f[i])[0], lage(f[j])[0]) < RANDLOS && Math.abs(lage(f[i])[0] - lage(f[j])[0]) < RANDLOS;
    kanten.set(id, kanten.has(id) || !rand ? null : { u: [...u[i], ...u[j]], p: [p[i], p[j]], innen: p[l] });
  }
  return [...kanten.values()].filter(Boolean);
}

/**
 * Um welchen Faktor sich der Abstand, den der Shader an einer Stelle annimmt, und der zum nächsten Rand höchstens
 * unterscheiden (3 cm sind frei). In einem Oval stimmt er nicht genau, der Saum ist dort nur etwas breiter oder schmaler.
 */
function kanteFalsch(fl, rand) {
  let mal = 1;
  for (const { f, u } of fl.tris) for (const [a, b] of [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2], [1, 0], [0, 1], [0, 0]]) {
    const misch = (v) => v[0].map((x, k) => x * a + v[1][k] * b + v[2][k] * (1 - a - b));
    const [kante] = lage(misch(f));
    const wahr = Math.min(...rand.map((r) => abstand(misch(u), r.u)));
    mal = Math.max(mal, (kante - 0.03) / Math.max(wahr, 0.01), (wahr - 0.03) / Math.max(kante, 0.01));
  }
  return mal;
}

/** Ein Rand, hinter dem gleich hohes Wasser weitergeht: Dort liefe ein heller Saum quer übers Wasser. */
function randImWasser(rand, y, alle) {
  return rand.find(({ p: [a, b], innen }) => {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.hypot(dx, dz);
    const seite = Math.sign((innen[0] - a[0]) * dz - (innen[2] - a[2]) * dx);
    const [x, z] = [(a[0] + b[0]) / 2 - (seite * dz * 0.03) / l, (a[2] + b[2]) / 2 + (seite * dx * 0.03) / l];
    return alle.some((fl) => Math.abs(fl.y - y) < 0.01 && fl.tris.some(({ p }) => {
      const q = [0, 1, 2].map((k) => (p[(k + 1) % 3][0] - p[k][0]) * (z - p[k][2]) - (p[(k + 1) % 3][2] - p[k][2]) * (x - p[k][0]));
      return q.every((v) => v > -1e-6) || q.every((v) => v < 1e-6); // (auch genau auf der Naht zweier Dreiecke)
    }));
  });
}

/**
 * Ein Dreieck eines Strahls, dessen Ecken nicht sagen, wie weit das Wasser schon ist (aFlow.w = Anteil des Wegs, uv.y = Meter
 * ab der Düse), sonst null. Nach der Zeit statt nach dem Weg gezählt lägen die letzten 40 % auf den obersten Zentimetern, und
 * nach der Zeit geteilt drängten sich dort die Ringe eines senkrechten Strahls.
 */
function strahlFalsch(g) {
  const a = g?.water?.attributes;
  if (!a) return null;
  let ganz = 0;
  const stuecke = new Map(); // Länge eines senkrechten Strahls → Anteile zwischen seinen Ringen
  for (let i = 0; i < a.aKind.count; i += 3) {
    if (a.aKind.array[i] !== 1 || a.aFlow.array[i * 4 + 1] === 0) continue; // (ohne Pulsieren: ein Band)
    strahlen++;
    const e = [0, 1, 2].map((k) => [a.aFlow.array[(i + k) * 4 + 3], a.uv.array[(i + k) * 2 + 1]]);
    const [w, m] = e.reduce((v, q) => (Math.abs(q[0]) > Math.abs(v[0]) ? q : v));
    if (!(Math.abs(w) > 0 && Math.abs(w) < 1.0001) || e.some(([w2, m2]) => Math.abs(w2 - (w * m2) / m) > 0.002)) return `Anteil ${e.map((q) => q[0].toFixed(2)).join(', ')} nach ${e.map((q) => q[1].toFixed(2)).join(', ')} m`;
    ganz = Math.max(ganz, Math.abs(w));
    if (w <= 0) continue;
    const wer = (m / w).toFixed(3);
    stuecke.set(wer, [...(stuecke.get(wer) ?? []), w - Math.min(...e.map((q) => q[0]))]);
  }
  if ([...stuecke.values()].some((l) => Math.max(...l) > 2 * Math.min(...l))) return 'die Ringe eines senkrechten Strahls liegen nicht gleich weit auseinander';
  return ganz && ganz < 0.999 ? `nur bis ${ganz.toFixed(2)}` : null;
}

/**
 * Wo ein Strahl auftrifft (aFlow.w = −1), steht Gischt: um die Mitte seines letzten Rings und so breit, dass sie ihn verdeckt.
 * Sie kommt nach allem anderen Wasser, denn ihr weicher Rand schreibt in die Tiefe. Ergebnis: was daran falsch ist, sonst null.
 */
function gischtFalsch(g) {
  const a = g?.water?.attributes;
  if (!a) return null;
  const [P, F, K, U] = [a.position.array, a.aFlow.array, a.aKind.array, a.uv.array];
  const ort = (v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
  const schaum = new Map(); // Mitte → halbe Breite des Achtflachs
  for (let i = 0; i < K.length; i += 3) {
    if (K[i] !== 4) {
      if (schaum.size) return 'nach der Gischt kommt noch Wasser';
      continue;
    }
    const v = [i, i + 1, i + 2];
    const [spitze, ...unten] = v.sort((p, q) => U[q * 2 + 1] - U[p * 2 + 1]).map(ort);
    if (U[v[0] * 2 + 1] !== 1 || U[v[1] * 2 + 1] || U[v[2] * 2 + 1]) return 'die Gischt weiß nicht, wie hoch sie über dem Wasser steht';
    schaum.set([spitze[0], unten[0][1], spitze[2]].map((x) => x.toFixed(3)).join(), Math.hypot(unten[0][0] - spitze[0], unten[0][2] - spitze[2]));
  }
  const mitten = [...schaum].map(([m, s]) => [m.split(',').map(Number), s]);
  for (let v = 0; v < K.length; v++) {
    if (K[v] !== 1 || F[v * 4 + 1] === 0 || F[v * 4 + 3] > -0.9999) continue;
    const e = ort(v);
    // (dicht ist die Gischt bis zu einem Drittel ihrer halben Breite, der letzte Ring steht quer zum Strahl, also schräg)
    if (!mitten.some(([m, s]) => Math.hypot(e[0] - m[0], e[2] - m[2]) < 0.33 * s && Math.abs(e[1] - m[1]) < 0.33 * s)) return `ein Strahl endet bei ${e.map((x) => x.toFixed(2)).join(', ')} m ohne Gischt`;
    landungen++;
  }
  return null;
}

/**
 * Ein Tropfen, der durch die Düse seines Strahls fällt: Sie steht unter dessen erstem Ring (aFlow.w = 0), und dort blitzte er
 * durch den Stein. Ergebnis: wo, sonst null.
 */
function tropfenFalsch(g) {
  const a = g?.water?.attributes;
  if (!a) return null;
  const [P, F, K, U] = [a.position.array, a.aFlow.array, a.aKind.array, a.uv.array];
  const ringe = [];
  for (let i = 0; i < K.length; i += 3) {
    if (K[i] !== 1 || F[i * 4 + 1] === 0 || Math.max(F[i * 4 + 3], F[i * 4 + 7], F[i * 4 + 11]) <= 0) continue;
    for (const v of [i, i + 1, i + 2]) if (F[v * 4 + 3] === 0) ringe.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
  }
  for (let i = 0; i < K.length; i += 24) {
    while (i < K.length && K[i] !== 2) i += 3;
    if (i >= K.length) break;
    // (ein Achtflach: Die Mitte seiner 24 Ecken ist die Stelle, an der er losfliegt)
    const m = [0, 1, 2].map((k) => { let x = 0; for (let v = i; v < i + 24; v++) x += P[v * 3 + k]; return x / 24; });
    const [vx, vy, vz] = [F[i * 4], F[i * 4 + 1], F[i * 4 + 2]];
    const ring = ringe.find((r) => r[1] < m[1] && Math.hypot(r[0] - m[0], r[2] - m[2]) < 0.15);
    if (!ring) continue;
    const t = (vy + Math.sqrt(vy * vy + 19.62 * (m[1] - ring[1]))) / 9.81; // (dann ist er wieder an der Düse)
    if (U[i * 2] > t + 0.02 && Math.hypot(vx, vz) * t < 1.5 * Math.hypot(ring[0] - m[0], ring[2] - m[2])) return `${(Math.hypot(vx, vz) * t).toFixed(2)} m neben der Mitte einer Düse`;
    tropfen++;
  }
  return null;
}

const kit = createCityKit(W);
const teile = new Map();
for (const k of ['town', 'street', 'fountains', 'people', 'landmarks', 'rest', 'terminal', 'modellstadt']) for (const n of kit[k].list()) teile.set(`${k} ${n}`, kit[k].geo(n));
for (const p of jedesKleid(places)) {
  const pass = passOf(p);
  const group = kit.fountains.forPlace(pass, p.key, 0);
  teile.set(`Hauptbrunnen ${kleidKey(p.key, pass)}`, kit.fountains.geo(group.userData.info.def ?? pass.kind));
}
const [versteckt, kopf, daneben, quer, abgesaegt, kahl, durch] = [[], [], [], [], [], [], []];
let anzahl = 0;
let strahlen = 0;
let landungen = 0;
let tropfen = 0;
for (const [wo, g] of teile) {
  const falsch = strahlFalsch(g);
  if (falsch) abgesaegt.push(`${wo} (${falsch})`);
  const ohne = gischtFalsch(g);
  if (ohne) kahl.push(`${wo} (${ohne})`);
  const stein = tropfenFalsch(g);
  if (stein) durch.push(`${wo} (${stein})`);
  const alle = flaechen(g);
  anzahl += alle.length;
  for (const fl of alle) {
    const stelle = `${wo} (Höhe ${fl.y.toFixed(2)} m, ${fl.A.toFixed(1)} m²)`;
    if (imStein(g, fl)) versteckt.push(stelle);
    if (fl.tris.some((t) => !t.auf)) kopf.push(stelle);
    const rand = raender(fl);
    const mal = kanteFalsch(fl, rand);
    if (!(mal < 1.7)) daneben.push(`${stelle} um das ${mal.toFixed(1)}-fache`);
    if (randImWasser(rand, fl.y, alle)) quer.push(stelle);
  }
}
ok(anzahl > 500 && teile.size > 1500, `Nur ${anzahl} Wasserflächen in ${teile.size} Bauteilen gefunden`);
ok(!versteckt.length, `Wasser liegt unsichtbar im Stein, ${liste(versteckt, 12)}`);
ok(!kopf.length, `Wasser schaut nach unten, ${liste(kopf)}`);
ok(!daneben.length, `Der Abstand zum Rand stimmt nicht, ${liste(daneben, 12)}`);
ok(!quer.length, `Ein Beckenrand läuft quer übers Wasser, ${liste(quer, 12)}`);
ok(strahlen > 20000 && !abgesaegt.length, `Ein Strahl weiß nicht, wie weit sein Wasser ist (${strahlen} Dreiecke), ${liste(abgesaegt)}`);
ok(landungen > 5000 && !kahl.length, `Wo ein Strahl auftrifft, fehlt die Gischt (${landungen} Ecken an Strahlenden), ${liste(kahl)}`);
ok(tropfen > 1000 && !durch.length, `Tropfen fallen durch die Düse (${tropfen} an senkrechten Strahlen), ${liste(durch)}`);

// --- 2. Der Shader ------------------------------------------------------------------------------------------------------
const BLAU = [0.36, 0.62, 0.78];
const hell = (k) => 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const streut = (l) => Math.sqrt(mittel(l.map((v) => (v - mittel(l)) ** 2)));
// Drei Becken als Rechnung: Stelle p (Meter ab der Mitte) → aFlow, wie Part.pool und poolRect es angeben
const brunnen = (p, rings = 1) => flaechenFlow(1.6, rings, 2.6 - Math.hypot(...p), Math.hypot(...p) - 0.6, 2);
const hafen = (p) => flaechenFlow(0, 0.05, Math.min(30 - Math.abs(p[0]), 20 - Math.abs(p[1])), null, 20);
const trog = (p) => flaechenFlow(0, 0.5, Math.min(0.28 - Math.abs(p[0]), 0.15 - Math.abs(p[1])), null, 0.15);
/** Ein Bildpunkt der Größe px an der Stelle p, gerechnet wie im Shader (FARBE). */
function punkt(p, f, { t = 3, px = 0.004, regen = 0, shader = G } = {}) {
  const ort = lage(f);
  const q = G.ckBiege(p, t);
  const w = G.ckWellen(p, q, t, px, f, ort);
  const k = shader.ckWasser(p, q, t, px, ort, BLAU, w[2], regen);
  return { k: k.slice(0, 3), a: k[3], steil: Math.hypot(w[0], w[1]), funke: G.ckFunken(p, t, px, ort[1]) };
}
/** n × n Punkte im Quadrat um (x, z) mit der halben Seite s, etwas verschoben, damit nichts auf einem Raster liegt. */
const feld = (n, s, x = 0, z = 0) => Array.from({ length: n * n }, (_, i) => [x + s * ((2 * ((i % n) + 0.37)) / n - 1), z + s * ((2 * (Math.floor(i / n) + 0.61)) / n - 1)]);
const ring = (r, n = 90) => Array.from({ length: n }, (_, i) => [r * Math.sin((i * 2 * Math.PI) / n + 0.01), r * Math.cos((i * 2 * Math.PI) / n + 0.01)]);

// Überall eine Farbe: in der Mitte, am Rand, ein Stück daneben (dort rechnet die Kantenglättung), nah und fern, früh und spät
const kaputt = [];
for (const [name, f, stellen] of [['Brunnen', brunnen, [...feld(12, 2.7), [0, 0], ...ring(2.6, 12), ...ring(0.6, 12)]], ['Hafen', hafen, [...feld(12, 21), [0, 0], [30, 20]]], ['Trog', trog, [...feld(8, 0.3), [0, 0]]]]) {
  for (const p of stellen) for (const px of [1e-5, 0.004, 0.06, 0.7, 40]) for (const t of [0, 3.3, 86400]) for (const regen of [0, 1]) {
    const e = punkt(p, f(p), { t, px, regen });
    if (![...e.k, e.a, e.steil, e.funke].every((v) => Number.isFinite(v) && v >= 0) || Math.max(...e.k) > 1.6 || e.a > 1 || e.steil > 1) kaputt.push(`${name} bei ${p.map((v) => v.toFixed(2))}, Bildpunkt ${px} m`);
  }
}
ok(!kaputt.length, `Keine brauchbare Farbe, ${liste(kaputt)}`);

// Vom Rand zur Mitte
const beiAbstand = (d) => ring(2.6 - d).map((p) => punkt(p, brunnen(p)));
const [saum, wand, flach, tief] = [0.004, 0.06, 0.25, 0.95].map((d) => { const l = beiAbstand(d); return { l: mittel(l.map((e) => hell(e.k))), a: mittel(l.map((e) => e.a)) }; });
ok(saum.l > wand.l * 1.15, `Wo das Wasser den Stein berührt, fehlt der helle Saum (${saum.l.toFixed(2)}, daneben ${wand.l.toFixed(2)})`);
ok(wand.l < flach.l && flach.l > tief.l * 1.05, `Schatten der Wand, helles Flachwasser und tiefe Mitte sind nicht zu unterscheiden (${[wand, flach, tief].map((e) => e.l.toFixed(2)).join(', ')})`);
ok(wand.a < tief.a - 0.1, `Am Rand ist das Wasser nicht klarer als in der Mitte (Deckkraft ${wand.a.toFixed(2)} und ${tief.a.toFixed(2)})`);

// Nah lebt es, in der Ferne ist jede Fläche ruhig (gleich weit vom Rand, sonst änderte sich die Farbe von selbst)
for (const [name, l, f, ferne] of [['Brunnen', ring(1.6), brunnen, 0.45], ['Hafen', feld(12, 9), hafen, 2.3]]) {
  const [nah, fern] = [0.004, ferne].map((px) => l.map((p) => punkt(p, f(p), { px })));
  ok(streut(nah.map((e) => hell(e.k))) > 0.02 && mittel(nah.map((e) => e.steil)) > 0.02, `${name}: aus der Nähe keine Wellen`);
  ok(streut(fern.map((e) => hell(e.k))) < 0.004 && Math.max(...fern.map((e) => Math.max(e.steil, e.funke))) < 0.004, `${name}: flimmert in der Ferne (Helligkeit streut um ${streut(fern.map((e) => hell(e.k))).toFixed(3)}, Wellen bis ${Math.max(...fern.map((e) => e.steil)).toFixed(3)})`);
  const spaeter = l.map((p) => punkt(p, f(p), { t: 3.7 }));
  ok(mittel(spaeter.map((e, i) => Math.abs(hell(e.k) - hell(nah[i].k)))) > 0.01, `${name}: Das Wasser bewegt sich nicht`);
}

// Das Lichtnetz liegt am Grund eines Brunnens, nicht im Hafen
const ohneNetz = funktionen(WASSER_GLSL.HILFE.replace(/float ckNetz\([^]*?\n}\n/, 'float ckNetz( vec2 q, float t ) { return 9.0; }\n'));
for (const [name, l, f, soll] of [['Brunnen', feld(16, 1.8), brunnen, true], ['Hafen', [...feld(16, 19), ...feld(8, 0.4, 0, 19.5)], hafen, false]]) {
  const mit = l.map((p) => hell(punkt(p, f(p)).k));
  const ohne = l.map((p) => hell(punkt(p, f(p), { shader: ohneNetz }).k));
  const teil = mittel(mit.map((v, i) => (v > ohne[i] * 1.05 ? 1 : 0)));
  ok(soll ? teil > 0.1 && teil < 0.7 : teil === 0, `${name}: Das Lichtnetz bedeckt ${(100 * teil).toFixed(0)} % der Fläche`);
}

// Strahlen machen Wellen: Ringe dort, wo sie auftreffen, und ohne sie liegt das Wasser ruhiger
const steil = (l, rings) => mittel(l.map((p) => punkt(p, brunnen(p, rings)).steil));
const band = (r) => [0.08, 0.14, 0.2].flatMap((d) => ring(r + d, 200));
ok(steil(band(1.6), 1) > 1.15 * steil(band(0.6), 1), `Wo die Strahlen auftreffen, laufen keine Ringe (Neigung ${steil(band(1.6), 1).toFixed(3)}, weit davon ${steil(band(0.6), 1).toFixed(3)})`);
ok(steil(feld(20, 1.8), 0) < 0.6 * steil(feld(20, 1.8), 1), 'Ohne Strahlen liegt das Wasser nicht ruhiger');

// Regen springt in Ringen auf, nur im Regen
{
  const l = feld(60, 1.5);
  const [trocken, nass] = [0, 0.8].map((regen) => l.map((p) => hell(punkt(p, brunnen(p), { regen }).k)));
  const teil = mittel(nass.map((v, i) => (v > trocken[i] + 0.02 ? 1 : 0)));
  ok(teil > 0.01 && teil < 0.35 && nass.every((v, i) => v >= trocken[i] - 1e-9), `Tropfenringe auf ${(100 * teil).toFixed(1)} % der Fläche`);
}

// Funkeln: einzelne Punkte, auf großen Flächen seltener
{
  const zahl = (breite) => mittel(feld(80, 9).flatMap((p) => [1, 2, 3, 4].map((t) => (G.ckFunken(p, t * 7.7, 0.004, breite) > 0.3 ? 1 : 0))));
  const [klein, gross] = [zahl(1.5), zahl(20)];
  ok(klein > 0 && klein < 0.02 && gross > 0 && gross < klein * 0.6, `Funkeln auf ${(100 * klein).toFixed(2)} % eines Brunnens und ${(100 * gross).toFixed(2)} % eines Hafens`);
}

// Die Wasserwand: helle Fäden, die laufen, in der Ferne glatt
{
  const l = feld(20, 0.5);
  const faden = (t, px) => l.map((p) => hell(G.ckWand(p, t, px, BLAU)));
  ok(streut(faden(3, 0.002)) > 0.05 && streut(faden(3, 0.06)) < 1e-6, 'Wasserwand: nah keine Fäden oder in der Ferne kein ruhiges Bild');
  ok(mittel(faden(3.3, 0.002).map((v, i) => Math.abs(v - faden(3, 0.002)[i]))) > 0.02, 'Wasserwand: Die Fäden laufen nicht');
}

// Die Ringe um die Strahlen: in der Mitte ihrer Breite zu sehen, an den Kanten und daneben nicht, am Ende ganz fort. Aus der
// Ferne sind sie schmaler als ein Bildpunkt, und die Kantenglättung rechnet weit neben ihnen: Eine Deckkraft unter null macht
// dort schwarze Punkte (so war es beim Bau, gefunden auf den Bildern der Szenen-Probe)
{
  const deck = (quer, leben) => { const k = G.ckRing(quer, leben, BLAU); return k.every((v) => v >= 0 && v <= 1) ? k[3] : NaN; };
  const lebt = [0, 0.3, 0.7];
  ok(lebt.every((l) => deck(0, l) > 0.05 && deck(0, l) > deck(0.8, l) && deck(0.8, l) > 0) && deck(0, 0) > 2 * deck(0, 0.5) && deck(0, 1) === 0, `Ein Ring um einen Strahl ist nicht zu sehen oder verläuft sich nicht (${lebt.map((l) => deck(0, l).toFixed(2)).join(', ')})`);
  ok([-40, -3, -1, 1, 1.05, 3, 40].every((quer) => [...lebt, 1].every((l) => deck(quer, l) === 0)), 'Neben einem Ring um einen Strahl hat das Wasser eine Deckkraft: Aus der Ferne stehen dort schwarze oder helle Punkte');
}

// Strahlen. strahl(x, y) = [wie weiß, Deckkraft] rundum bei x (0 … 1), y Meter ab der Düse; weg > 0: ein senkrechter
{
  const strahl = (x, y, { t = 0, px = 0.004, weg = 0.1, vorn = 1, puls = 0.01, tempo = 1.5 } = {}) => G.ckStrahl([x, y], t, px, [tempo, puls, 0.7, weg], vorn);
  const stellen = Array.from({ length: 900 }, (_, i) => [(i * 0.618) % 1, (i * 0.0131) % 5]);
  const [weiss, deckt] = [0, 1].map((k) => (o) => stellen.map(([x, y]) => strahl(x, y, o)[k]));
  const alle = [-1.2, -1, -0.5, 0, 0.5, 1, 1.2].flatMap((weg) => [1e-5, 0.05, 40].flatMap((px) => [0, 0.2, 1].flatMap((vorn) => [0, 86400].flatMap((t) => stellen.slice(0, 200).flatMap(([x, y]) => strahl(x, y, { t, px, weg, vorn }))))));
  ok(alle.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), 'Ein Strahl hat nicht überall eine brauchbare Farbe und Deckkraft');
  const [nah, fern, spaeter] = [{}, { px: 0.1 }, { t: 0.2 }].map(weiss);
  ok(streut(nah) > 0.2 && streut(fern) < 1e-6, `Strahl: nah keine Fäden oder in der Ferne kein ruhiges Bild (${streut(nah).toFixed(2)}, ${streut(fern).toFixed(2)})`);
  ok(stellen.every(([, y]) => Math.abs(strahl(0, y)[0] - strahl(1, y)[0]) < 1e-6), 'Am Strahl läuft eine Naht entlang');
  ok(stellen.every(([x, y]) => Math.abs(strahl(x, y + 0.3, { t: 0.2 })[0] - strahl(x, y)[0]) < 1e-6) && mittel(spaeter.map((v, i) => Math.abs(v - nah[i]))) > 0.1, 'Die Fäden laufen nicht mit dem Wasser');
  // (nah und fern: Aus der Ferne trägt ihn nur noch das Mittel der Fäden)
  for (const px of [0.004, 0.1]) {
    const [duese, mitte, oben, ende, bogen] = [0.1, 0.6, 0.85, 1, -1].map((weg) => mittel(deckt({ px, weg })));
    ok(duese > 0.6 && mitte < duese && oben < 0.5 * duese && ende === 0, `Ein senkrechter Strahl zerfällt oben nicht (Deckkraft ${[duese, mitte, oben, ende].map((v) => v.toFixed(2)).join(', ')})`);
    ok(bogen > 0.25 && bogen < duese, `Ein Bogen kommt nicht im Becken an oder reißt nicht auf (Deckkraft ${bogen.toFixed(2)})`);
    ok(Math.max(...deckt({ px, vorn: 0 })) === 0 && mittel(deckt({ px, vorn: 0.3 })) < 0.8 * duese, 'Der Umriss eines Strahls ist nicht weich');
  }
  ok([-0.02, -0.3, -0.6].every((weg) => Math.min(...deckt({ weg })) > 0.5), 'Ein Bogen reißt schon in der Luft auf: In seiner Mitte fehlt ein Stück');
  // Umriss eines Rohrs, das quer zum Blick läuft, schräg, und fast genau aufs Auge zu (dort war es beim Bau unsichtbar). Zwei
  // Schritte auf dem Bildschirm geben die Ableitungen, w = Winkel um seine Achse, 0 = zum Auge hin
  for (const schraeg of [0, 0.6, 1.2, 1.45]) {
    const [s, c] = [Math.sin(schraeg), Math.cos(schraeg)];
    const quer = (w) => {
      const n = [Math.sin(w), -s * Math.cos(w), c * Math.cos(w)];
      const schritt = (rum, lang) => [[rum * Math.cos(w), rum * s * Math.sin(w) + lang * c, -rum * c * Math.sin(w) + lang * s].map((v) => v * 0.05), [rum / 6.2832, lang * 0.05]];
      const [[ox, ux], [oy, uy]] = [schritt(0.004, 0.003), schritt(-0.002, 0.005)];
      return G.ckQuer(n, [0, 0, 1], G.ckLauf(ox, oy, ux, uy));
    };
    ok([0, 0.7, 1.3, 1.5708, 2.5].every((w) => Math.abs(quer(w) - Math.max(Math.cos(w), 0)) < 0.01), `Ein Strahl, der ${schraeg ? 'schräg ' : ''}aufs Auge zuläuft, ist zu schmal oder unsichtbar (${[0, 0.7, 1.3].map((w) => quer(w).toFixed(2)).join(', ')})`);
  }
  ok(mittel(deckt({ weg: 0, puls: 0, vorn: 0.05 })) > 0.6, 'Ein Überlauf (flaches Band) verschwindet, sobald man schräg darauf sieht');
  ok(mittel(weiss({ tempo: 7 })) > mittel(nah) + 0.15 && streut(weiss({ tempo: 7 })) > 0.1, 'Ein hoher Strahl ist nicht weißer als ein Rinnsal, oder seine Fäden sind verschwunden');
}
// Tropfen: von vorn auf ein Achtflach gesehen; zwischen den Ecken ist seine Normale (a, b, 1 − |a| − |b|)
{
  const tropfen = (r, w, vorn = 1) => {
    const [a, b] = [r * Math.cos(w), r * Math.sin(w)];
    return G.ckTropfen([a, b, vorn * (1 - Math.abs(a) - Math.abs(b))], [0, 0, 1]);
  };
  const rundum = Array.from({ length: 48 }, (_, i) => (i / 48) * 2 * Math.PI);
  const kreis = (r) => rundum.map((w) => tropfen(r, w));
  ok([0, 0.3, 0.45, 0.6].every((r) => Math.max(...kreis(r)) - Math.min(...kreis(r)) < 1e-9) && [0, 0.3, 0.45].every((r) => tropfen(r, 1) > 0.5 && tropfen(r, 1) < 1), 'Ein Tropfen ist nicht rund oder nicht zu sehen');
  const kante = (w) => 1 / (Math.abs(Math.cos(w)) + Math.abs(Math.sin(w)));
  ok(rundum.every((w) => tropfen(kante(w), w) === 0 && tropfen(0.2, w, -1) === 0), 'An einem Tropfen sieht man die Kanten des Achtflachs');
  // Gischt: ebenso gesehen, über dem Wasser (h > 0)
  const gischt = (r, w, { t = 0, px = 0.01, h = 0.5, vorn = 1 } = {}) => G.ckGischt([r * Math.cos(w), r * Math.sin(w), vorn * (1 - r * (Math.abs(Math.cos(w)) + Math.abs(Math.sin(w))))], [0, 0, 1], h, t, px);
  const saum = (o) => rundum.flatMap((w) => [0.3, 0.36, 0.42].map((r) => gischt(r, w, o)));
  ok([0, 0.1, 0.2, 0.3, 0.45, 0.6].flatMap((r) => rundum.flatMap((w) => [1e-5, 0.05, 40].flatMap((px) => [0, 3600].map((t) => gischt(r, w, { px, t }))))).every((v) => Number.isFinite(v) && v >= 0 && v <= 1), 'Die Gischt hat nicht überall eine brauchbare Deckkraft');
  ok(gischt(0, 0) > 0.8 && rundum.every((w) => gischt(0.2, w) > 0.35 && gischt(kante(w), w) === 0 && gischt(0.58, w) === 0 && gischt(0.1, w, { vorn: -1 }) === 0), 'Die Gischt ist innen nicht dicht, oder man sieht die Kanten des Achtflachs');
  ok(rundum.every((w) => gischt(0.1, w, { h: 0 }) === 0) && gischt(0.1, 1, { h: 0.25 }) > 0.7, 'Die Gischt steht mit einer harten Kante auf dem Wasser');
  const [nah, nahSpaeter, fern, fernSpaeter] = [{}, { t: 0.3 }, { px: 0.2 }, { t: 0.3, px: 0.2 }].map(saum);
  ok(mittel(nahSpaeter.map((v, i) => Math.abs(v - nah[i]))) > 0.05 && fernSpaeter.every((v, i) => v === fern[i]) && Math.max(...fern.slice(0, 3)) === Math.max(...fern), 'Der Rand der Gischt brodelt nicht, oder er flimmert in der Ferne');
}

// Was sich spiegelt. Richtung: Himmelsrichtung w, Höhe h (Tangens)
const nach = (w, h) => { const l = Math.hypot(1, h); return [Math.sin(w) / l, h / l, Math.cos(w) / l]; };
{
  const [blau, grau, wolke] = [[1, 0], [0, 0], [1, 0.8]].map(([klar, w]) => G.ckHimmel(nach(1, 2), klar, w));
  ok(blau[2] > 3 * blau[0] && Math.max(...grau) - Math.min(...grau) < 1e-9 && hell(wolke) > 2 * hell(blau), 'Der gespiegelte Himmel: klar nicht blau, bedeckt nicht grau oder ohne helle Wolken');
  const rundum = Array.from({ length: 4000 }, (_, i) => nach(i * 0.0157, 0.02 + ((i * 0.618) % 1) * 0.45));
  const licht = [0.8, 0.8, 0.8];
  const [tag, nacht] = [0, 1].map((lampe) => rundum.map((r) => G.ckHaeuser(r, 1, licht, lampe, 0.004)));
  const warm = (k) => k[0] > k[2] * 1.1;
  ok(!tag.some(warm), 'Am Tag brennt in den gespiegelten Fenstern Licht');
  const teil = mittel(nacht.map((k) => (warm(k) ? 1 : 0)));
  ok(teil > 0.02 && teil < 0.2, `In der Nacht leuchten ${(100 * teil).toFixed(1)} % der gespiegelten Häuser`);
  ok(tag.every((k) => [...k].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)), 'Die gespiegelten Häuser haben keine brauchbare Farbe');
  // Aus der Ferne glättet keine Welle mehr das Bild: Dort läge ein Fenster zehn Grad breit im Wasser. Seine Lichter laufen zu
  // schmalen Streifen auseinander, die auf das Auge zu lang werden; im Mittel ist es etwa gleich hell
  const schein = (w, h, px, lampe = 1) => G.ckHaeuser(nach(w, h), 20, licht, lampe, px)[0] - G.ckHaeuser(nach(w, h), 20, licht, 0, px)[0];
  const grad = Array.from({ length: 7200 }, (_, i) => (i * Math.PI) / 3600);
  const breit = (px) => { let [max, lauf] = [0, 0]; for (const w of grad) { lauf = schein(w, 0.03, px) > 0.05 ? lauf + 1 : 0; max = Math.max(max, lauf); } return max / 20; };
  const [bNah, bFern] = [0.004, 1.5].map(breit);
  ok(bNah > 3 && bFern > 0.2 && bFern < 1.5, `Lichter im fernen Wasser sind ${bFern.toFixed(1)}° breit (nah ${bNah.toFixed(1)}°)`);
  const hoch = [0.004, 1.5].map((px) => mittel(grad.flatMap((w) => [0.01, 0.04, 0.08, 0.12, 0.2].map((h) => schein(w, h, px)))));
  ok(hoch[1] > 0.4 * hoch[0] && hoch[1] < 1.6 * hoch[0], `Das Licht im Wasser springt mit der Entfernung (nah ${hoch[0].toFixed(3)}, fern ${hoch[1].toFixed(3)})`);
  const hellste = [...grad].sort((a, b) => schein(b, 0.01, 1.5) - schein(a, 0.01, 1.5)).slice(0, 120);
  ok(mittel(hellste.map((w) => schein(w, 0.1, 1.5) / schein(w, 0.01, 1.5))) > 0.3, 'Die Lichtstreifen im fernen Wasser brechen gleich am Ufer ab');
  ok(grad.every((w) => schein(w, 0.03, 1.5, 0) === 0), 'Am Tag liegen Lichtstreifen im Wasser');
  const dach = (ufer) => { let h = 0; while (h < 5 && G.ckHaeuser(nach(1, h), ufer, licht, 0, 0.004)[3] > 0.45) h += 0.01; return h; };
  ok(G.ckHaeuser([0, 1, 0], 1, licht, 0, 0.004)[3] === 0 && dach(1) > 0.4 && dach(1) < 1 && dach(20) < 0.6 * dach(1), `Über den Dächern steht kein Himmel, oder vom Hafen aus sind die Häuser nicht kleiner (${dach(1).toFixed(2)}, ${dach(20).toFixed(2)})`);
}
{
  // der Sockel (0,6 m Radius) steht 1,5 m entfernt in Richtung +z
  const sockel = (r) => G.ckSockel([0, 1.5], 0.6, r);
  ok(sockel(nach(0, 0.3)) > 0.95 && sockel(nach(Math.PI, 0.3)) === 0 && sockel(nach(1.2, 0.3)) === 0 && sockel(nach(0, 4)) === 0, 'Der Sockel spiegelt sich nicht dort, wo er steht');
  ok([[0, 0], [0, 0.6], [0.05, 0]].every((m) => [nach(0, 0), nach(2, 0.5), [0, 1, 0]].every((r) => Number.isFinite(G.ckSockel(m, 0.05, r)))), 'Die Spiegelung des Sockels ist nicht überall eine Zahl');
}

// --- 3. Jeder Eingriff sitzt --------------------------------------------------------------------------------------------
{
  const mat = waterMaterial(W, { value: [0, 0] }, { value: [0, 0] });
  const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader };
  mat.onBeforeCompile(shader, null);
  const wo = ['HILFE', 'FARBE', 'NORMALE', 'LEUCHTEN', 'SPIEGEL'].map((k) => shader.fragmentShader.indexOf(WASSER_GLSL[k]));
  ok(shader.vertexShader.includes(WASSER_GLSL.VERT) && wo.every((n, i) => n > (wo[i - 1] ?? 0)), `Ein Eingriff in den Shader von three.js fehlt oder steht falsch (${wo.join(', ')})`);
  ok(shader.fragmentShader.indexOf('void main() {') > wo[0] && shader.fragmentShader.indexOf('#include <opaque_fragment>') > wo[4], 'Die Funktionen stehen nicht vor main oder die Spiegelung nicht vor der Ausgabe');
  ok(['uWater', 'uShow', 'uTag'].every((u) => shader.uniforms[u]), 'Eine Größe des Wassers fehlt');
  // Aus der Ferne bleibt ein Strahl sichtbar: 1080 Zeilen über 60 Grad, ein Strahl von 7 cm. Wer davorsteht, sieht ihn in echter Stärke
  const zeilen = (d, dick) => (dick * 1080) / (2 * Math.tan(Math.PI / 6) * d);
  const [nah, halt, weit] = [3, 20, 45].map((d) => 0.07 + 2 * fernDicke(d));
  ok(nah === 0.07 && zeilen(20, halt) > 4 && zeilen(45, weit) > 4 && zeilen(45, 0.07) < 2, `Strahlen: ${zeilen(20, halt).toFixed(1)} Bildpunkte aus 20 m, ${zeilen(45, weit).toFixed(1)} aus 45 m`);
  ok(shader.vertexShader.indexOf('float ckFern(') >= 0 && shader.vertexShader.indexOf('float ckFern(') < shader.vertexShader.indexOf('ckFern(distance('), 'Strahlen werden mit dem Abstand nicht dicker');
}

console.log(`Wasser: ${checks} Prüfungen, ${fails} Fehler (${anzahl} Flächen und ${strahlen} Dreiecke an Strahlen in ${teile.size} Bauteilen)`);
process.exit(fails ? 1 : 0);

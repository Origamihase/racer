// Die Baumarten der Gegenden und was zwischen ihnen liegt (src/world/kit/baumarten.js, waldsachen.js), ohne Grafik:
// node tools/baumarten-test.mjs
//   1. Bau: drei Bereiche lückenlos hintereinander, jeder aus eigenen Ecken; Dreiecke je Form (sie bestimmen, wie dicht
//      ein Wald stehen darf, xxl/pflanzen.js luft), Ecken geteilt, dieselben Attribute wie die übrigen Pflanzen (sonst
//      bräuchte die Grafikkarte ein eigenes Programm), keine Zahl aus Math.random.
//   2. Stand: Jeder Fuß steckt im Boden, kein Büschel und kein Ast schwebt neben dem Baum, und der Kranz aus Gras um den
//      Stamm (xxl/saum.js FUSS) liegt an seinem Fuß. Die Büschel einer Krone greifen ineinander: Einzeln sehen sie aus wie
//      ausgeschnittene Scheiben.
//   3. Erkennungszeichen: Jede Art unterscheidet sich im Umriss oder am Stamm von allen anderen.
//   4. Gleichwertigkeit: Mittel- und Fernform sind so groß, hell und farbig wie die Nahform (wie tools/formen-test.mjs für
//      Laubbaum, Fichte und Busch), sonst fiele der Wechsel bei 120 und 300 m auf; ebenso die feinste Form ganz nah.
let fails = 0;
const ok = (c, t) => {
  if (!c) fails++;
  console.log((c ? '  ✓ ' : '  ✗ ') + t);
};
const random = Math.random;
let gezogen = 0;
Math.random = () => {
  gezogen++;
  return random();
};
Math.random();
const { ARTEN, KRONEN, baumart } = await import('../src/world/kit/baumarten.js');
const { SACHEN, WIEGT, STEINFARBEN, waldsache } = await import('../src/world/kit/waldsachen.js');
const { neuePflanze } = await import('../src/world/kit/baeume.js');
const { windGeo } = await import('../src/world/wind.js');
const { FUSS } = await import('../src/world/xxl/saum.js');
const { formbild, vergleich } = await import('./lib/formbild.mjs');
gezogen = 0;
const GEO = Object.fromEntries([...ARTEN.map((n) => [n, baumart(n)]), ...SACHEN.map((n) => [n, waldsache(n)])]);
const beimBau = gezogen;
Math.random = random;
const f2 = (v) => v.toFixed(2);
const f3 = (v) => v.toFixed(3);
const mean = (x) => x.reduce((p, c) => p + c, 0) / x.length;

// --- 1. Bau ----------------------------------------------------------------------------------------------------------
console.log('1. Bau');
// Dreiecke [nah, mittel, fern]. Eine Art mit mehr Dreiecken steht im Wald weiter auseinander, damit er nicht mehr kostet
// als der alte Mischwald: Wer hier etwas ändert, ändert, wie dicht die Wälder sind (tools/gegenden-test.mjs)
const DREIECKE = {
  kiefer: [348, 120, 46], buche: [314, 120, 46], birke: [368, 136, 46], weide: [350, 152, 46], kopfweide: [308, 104, 38],
  saeule: [180, 88, 46], pinie: [330, 120, 46], olive: [254, 88, 46], obst: [338, 88, 38], laerche: [172, 126, 54],
  totholz: [174, 62, 30], palme: [408, 104, 78], kaktus: [357, 165, 81],
  fels: [160, 40, 0], felsturm: [480, 120, 120], heide: [175, 48, 12], schilf: [150, 86, 18], roeschen: [130, 54, 27], roeschenWinter: [130, 54, 27], stumpf: [72, 72, 0], polter: [442, 262, 0],
};
// Dreiecke der feinsten Form (geometry.userData.fein, ganz nah): alle Bäume aus runden Laubbüscheln haben eine
const FEIN = { kiefer: 586, buche: 552, birke: 640, weide: 656, kopfweide: 512, saeule: 350, pinie: 568, olive: 424, obst: 508 };
ok(beimBau === 0, `der Bau aller ${ARTEN.length + SACHEN.length} Formen zieht keine Zahl aus der Zufallsfolge des Spiels (${beimBau})`);
const attribute = Object.keys(neuePflanze('decid').attributes).sort().join();
const HART = new Set(['fels', 'felsturm']); // Stein: im Stoff der Häuser, ohne weiche Teile (cwForm)
for (const name of HART) ok(Object.hasOwn(GEO, name), `HART: Stein „${name}“ fehlt im Bau`);
for (const [name, g] of Object.entries(GEO)) {
  const F = g.userData.formen;
  const n = F.map((f) => (f ? f.count / 3 : 0));
  let at = 0;
  let eigen = true;
  const gesehen = new Map();
  let doppelt = 0;
  const ecken = [];
  const X = g.userData.fein;
  [...F, X].forEach((f, k) => {
    if (!f) return;
    // (gleich gebaute Formen teilen sich ihren Bereich: der Stumpf ist nah und mittel derselbe)
    if (k < 3 && F.indexOf(f) !== k) return;
    eigen &&= f.start === at && f.count % 3 === 0;
    at += f.count;
    const e = new Set();
    for (let i = f.start; i < f.start + f.count; i++) e.add(g.index.getX(i));
    for (const v of e) {
      if (gesehen.has(v)) doppelt++;
      gesehen.set(v, k);
    }
    ecken.push(e.size / (f.count / 3));
  });
  ok(n.join() === DREIECKE[name]?.join() && (X ? X.count / 3 : undefined) === FEIN[name] && eigen && at === g.index.count && !doppelt, `${name}: ${n.join('/')} Dreiecke${X ? `, ganz nah ${X.count / 3}` : ''}, Bereiche lückenlos, jede Form aus eigenen Ecken`);
  // (drei Ecken je Dreieck: Kanten wie beim Stein. Laub und Stämme sind rund und teilen sich ihre Ecken)
  const grenze = HART.has(name) ? 3 : ARTEN.includes(name) ? 1.8 : 2.2;
  const soll = HART.has(name) ? attribute.replace('cwForm,', '') : attribute;
  ok(Object.keys(g.attributes).sort().join() === soll && Math.max(...ecken) <= grenze, `${name}: Attribute wie ${HART.has(name) ? 'die Häuser' : 'der Laubbaum'}, höchstens ${f2(Math.max(...ecken))} Ecken je Dreieck (erlaubt ${grenze})`);
}

// --- 2. Stand --------------------------------------------------------------------------------------------------------
console.log('2. Stand');
/** Zusammenhängende Teile der Nahform, je Teil seine Dreiecke [[a, b, c], …]. Ecken an derselben Stelle gehören zusammen. */
function teile(g) {
  const P = g.attributes.position;
  const f = g.userData.formen[0];
  const orte = new Map();
  const vater = [];
  const wurzel = (i) => {
    while (vater[i] !== i) i = vater[i] = vater[vater[i]];
    return i;
  };
  const ort = (p) => {
    const k = p.map((q) => Math.round(q * 2000)).join();
    if (!orte.has(k)) {
      orte.set(k, vater.length);
      vater.push(vater.length);
    }
    return orte.get(k);
  };
  const drei = [];
  for (let i = f.start; i < f.start + f.count; i += 3) {
    const t = [0, 1, 2].map((q) => g.index.getX(i + q)).map((v) => [P.getX(v), P.getY(v), P.getZ(v)]);
    const [a, b, c] = t.map(ort);
    vater[wurzel(b)] = wurzel(a);
    vater[wurzel(c)] = wurzel(a);
    drei.push([t, a]);
  }
  const out = new Map();
  for (const [t, a] of drei) {
    if (!out.has(wurzel(a))) out.set(wurzel(a), []);
    out.get(wurzel(a)).push(t);
  }
  return [...out.values()];
}
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Abstand des Punkts p vom Dreieck t. */
function abstand(p, [a, b, c]) {
  const n = kreuz(minus(b, a), minus(c, a));
  const l = Math.hypot(...n);
  const kanten = [[a, b], [b, c], [c, a]];
  if (l > 1e-9 && kanten.every(([u, v]) => mal(kreuz(minus(v, u), minus(p, u)), n) >= 0)) return Math.abs(mal(minus(p, a), n)) / l;
  return Math.min(...kanten.map(([u, v]) => {
    const w = minus(v, u);
    const q = Math.min(1, Math.max(0, mal(minus(p, u), w) / (mal(w, w) || 1)));
    return Math.hypot(...minus(p, u.map((x, j) => x + w[j] * q)));
  }));
}
/** Liegt p im Körper T? (Ein Strahl zur Seite schneidet ihn ungerade oft.) */
function innen(p, T) {
  let n = 0;
  const d = [0.9123, 0.1307, 0.3881];
  for (const [a, b, c] of T) {
    const [e, f] = [minus(b, a), minus(c, a)];
    const h = kreuz(d, f);
    const q = mal(e, h);
    if (Math.abs(q) < 1e-12) continue;
    const s = minus(p, a);
    const u = mal(s, h) / q;
    const k = kreuz(s, e);
    const v = mal(d, k) / q;
    if (u >= 0 && v >= 0 && u + v <= 1 && mal(f, k) / q > 0) n++;
  }
  return n % 2 === 1;
}
/** Hängt a an b? Eine Ecke von a steckt in b oder liegt höchstens weit Meter daneben (oder umgekehrt). */
const haengt = (a, b, weit) => [[a, b], [b, a]].some(([u, v]) => u.some((t) => t.some((p) => innen(p, v) || v.some((w) => abstand(p, w) < weit))));
for (const [name, g] of Object.entries(GEO)) {
  const T = teile(g);
  const weit = name === 'polter' ? 0.07 : 0.04; // (Stämme liegen aufeinander, sie wachsen nicht zusammen)
  // vom Boden aus: Was im Boden steckt, steht; was darin steckt, hängt daran
  const unten = T.map((t) => Math.min(...t.flat().map((p) => p[1])));
  const fest = unten.map((y) => y < 0.02);
  for (let weiter = true; weiter; ) {
    weiter = false;
    T.forEach((t, i) => {
      if (fest[i]) return;
      if (T.some((u, j) => fest[j] && haengt(t, u, weit))) fest[i] = weiter = true;
    });
  }
  const tief = Math.min(...unten);
  const lose = fest.filter((v) => !v).length;
  ok(tief <= (ARTEN.includes(name) ? -0.15 : 0.001) && tief > -1.2 && !lose, `${name}: Fuß ${f2(Math.max(0, -tief))} m im Boden, ${T.length} Teile, davon ${lose} ohne Halt`);
}
{
  // Um jeden Stamm (und um Findling und Stumpf) steht auf der Wiese ein Kranz aus Gras: so weit außen wie das Holz, nicht
  // darin und nicht daneben. Was selbst den Boden bedeckt, hat keinen (Heide, Schilf, Weidenröschen), Kakteen stehen im
  // Sand, Felstürme und Holzpolter bekommen keins
  const OHNE = ['kaktus', 'felsturm', 'polter', ...WIEGT];
  const falsch = [];
  for (const [name, g] of Object.entries(GEO)) {
    if (OHNE.includes(name)) {
      if (FUSS[name]) falsch.push(`${name}: Kranz, wo keiner hingehört`);
      continue;
    }
    // Umriss am Boden: wo die Kanten der Nahform durch y = 0 gehen
    let r = 0;
    for (const t of teile(g).flat()) for (let k = 0; k < 3; k++) {
      const [a, b] = [t[k], t[(k + 1) % 3]];
      if (a[1] > 0 === b[1] > 0) continue;
      const q = a[1] / (a[1] - b[1]);
      r = Math.max(r, Math.hypot(a[0] + (b[0] - a[0]) * q, a[2] + (b[2] - a[2]) * q));
    }
    // (zwischen den Wurzeln des Stumpfs und neben dem kleineren Stein wächst das Gras näher heran)
    const [ab, bis] = ['fels', 'stumpf'].includes(name) ? [0.55 * r, r] : [r - 0.04, r + 0.16];
    if (!(FUSS[name] > ab && FUSS[name] < bis)) falsch.push(`${name}: Kranz bei ${FUSS[name]} m, Fuß ${f2(r)} m`);
  }
  ok(!falsch.length, `Kranz aus Gras um ${Object.keys(GEO).length - OHNE.length} Füße, so weit wie das Holz (${falsch.join('; ') || 'alle'})`);
}

// Testfahrt 24.12.2026: „Ich glaube ich sehe hier flache 2D Bäume am Fahrbandrand.“ Es waren Birken und Kiefern: Ihre
// Büschel schwebten einzeln, keins warf einen dunklen Zwickel auf das nächste. Gemessen wird der Abstand der Mitten zum
// nächsten Büschel in Halbmessern beider zusammen: 1 heißt, sie berühren sich gerade
{
  const weg = (a, b) => Math.hypot((a.c[0] - b.c[0]) / (a.r[0] + b.r[0]), (a.c[1] + (a.h - a.u) / 2 - b.c[1] - (b.h - b.u) / 2) / ((a.h + a.u + b.h + b.u) / 2), (a.c[2] - b.c[2]) / (a.r[1] + b.r[1]));
  const lose = (K) => Math.max(...K.map((a) => Math.min(...K.filter((b) => b !== a).map((b) => weg(a, b)))));
  const W = Object.entries(KRONEN).map(([n, K]) => [n, lose(K)]);
  // Gegenprobe: das unterste Büschel der Kiefer, wo es bis zum 24.12.2026 hing
  const frueher = KRONEN.kiefer.map((e, i, L) => (i < L.length - 1 ? e : { c: [-1.3, 6.5, 0.2], r: [0.72, 0.68], h: 0.46, u: 0.36 }));
  ok(W.length === 9 && W.every(([, w]) => w < 0.95) && lose(frueher) > 1.2, `die Büschel jeder Krone greifen ineinander (${W.map(([n, w]) => `${n} ${f2(w)}`).join(', ')}; Gegenprobe ${f2(lose(frueher))})`);
}

// --- 3. Erkennungszeichen ----------------------------------------------------------------------------------------------
console.log('3. Erkennungszeichen');
{
  // Umriss der Nahform auf gleiche Höhe gebracht, dazu Stamm: Breite zu Höhe, wo die Krone beginnt, Farbe des Stamms
  const alle = { ...Object.fromEntries(ARTEN.map((n) => [n, GEO[n]])), decid: neuePflanze('decid'), conifer: neuePflanze('conifer') };
  const mess = {};
  for (const [name, g] of Object.entries(alle)) {
    const P = g.attributes.position;
    const f = g.userData.formen[0];
    let hoch = 0;
    for (let i = f.start; i < f.start + f.count; i++) hoch = Math.max(hoch, P.getY(g.index.getX(i)));
    const q = 0.75 * hoch;
    const b = [0, 90, 200].map((blick) => formbild(g, f, { blick, hoch: 2, sonne: 135, box: [-q, 0, q, hoch], ppm: 48 / hoch }));
    mess[name] = { hoch, b };
  }
  const abstand = (a, b) => mean(mess[a].b.map((x, k) => {
    const y = mess[b].b[k];
    let nur = 0;
    let beide = 0;
    let farbe = 0;
    for (let i = 0; i < x.tief.length; i++) {
      const u = x.tief[i] !== Infinity;
      const v = y.tief[i] !== Infinity;
      if (u !== v) nur++;
      else if (u) {
        beide++;
        farbe += Math.hypot(...[0, 1, 2].map((c) => Math.cbrt(x.rgb[i * 3 + c]) - Math.cbrt(y.rgb[i * 3 + c])));
      }
    }
    return nur / (nur + beide) + (beide ? farbe / beide : 0);
  }));
  const N = Object.keys(alle);
  let naechste = [Infinity];
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
    const d = abstand(N[i], N[j]);
    if (d < naechste[0]) naechste = [d, N[i], N[j]];
  }
  ok(naechste[0] > 0.3, `${N.length} Bäume, auf gleiche Höhe gebracht: Am ähnlichsten sind sich ${naechste[1]} und ${naechste[2]} (Unterschied ${f2(naechste[0])}, mindestens 0,30)`);
  const farben = Object.values(STEINFARBEN);
  ok(farben.length >= 5 && farben.every((f) => f.length === 3) && new Set(farben.flat()).size === farben.length * 3, `${farben.length} Gesteine zu je drei Tönen, jeder nur einmal`);
}

// --- 4. Gleichwertigkeit ---------------------------------------------------------------------------------------------------
console.log('4. Gleichwertigkeit: jede gröbere Form gegen die Nahform, 12 Richtungen × 6 Sonnenstände × 2 Höhen');
const SONNEN = [180, 120, 60, 0, 300, 240];
function messen(g, f) {
  const F = [...g.userData.formen, g.userData.fein];
  const P = g.attributes.position;
  let hoch = 0;
  let breit = 0;
  for (let i = F[0].start; i < F[0].start + F[0].count; i++) {
    const v = g.index.getX(i);
    hoch = Math.max(hoch, P.getY(v));
    breit = Math.max(breit, Math.hypot(P.getX(v), P.getZ(v)));
  }
  const box = [-breit * 1.4, -0.3, breit * 1.4, hoch * 1.08];
  // (so viele Bildpunkte wie der Laubbaum in formen-test; kleine Dinge feiner)
  const ppm = Math.max(16, 60 / Math.max(hoch, 2 * breit));
  const out = { fl: [], nur: [], he: [], rg: [], bg: [], sonne: [] };
  for (const sonne of SONNEN) {
    const he = [];
    for (const h of [2, 10]) for (let blick = 0; blick < 360; blick += 30) {
      const o = { blick, hoch: h, sonne, box, ppm };
      const v = vergleich(formbild(g, F[0], o), formbild(g, F[f], o));
      out.fl.push(v.flaeche);
      out.nur.push(v.nur);
      he.push(v.hell);
      out.rg.push(v.farbeB[0] / v.farbeB[1] / (v.farbeA[0] / v.farbeA[1]));
      out.bg.push(v.farbeB[2] / v.farbeB[1] / (v.farbeA[2] / v.farbeA[1]));
    }
    out.he.push(...he);
    out.sonne.push(mean(he));
  }
  return out;
}
// Grenzen [Mittelform, Fernform] wie beim Laubbaum in tools/formen-test.mjs: Fläche im Mittel und in jeder Richtung,
// Anteil der Punkte, die nur eine Form bedeckt, Helligkeit im Mittel, je Sonnenstand und in jeder Richtung, Farbe
const GRENZE = [
  { fl: 0.04, flEin: 0.09, nur: 0.2, he: 0.02, heSonne: 0.05, lo: 0.8, hi: 1.2, farbe: 0.015 },
  { fl: 0.03, flEin: 0.15, nur: 0.24, he: 0.04, heSonne: 0.09, lo: 0.8, hi: 1.3, farbe: 0.02 },
];
// Was mehr darf, mit Grund. (Die Fernform steht ab 300 m, dort ist ein Baum rund 25 und Heidekraut 2 Bildpunkte hoch.)
const MEHR = {
  kiefer: [{}, { nur: 0.4, farbe: 0.03 }, 'die flachen, versetzten Schirme der Krone sind in der Ferne nur noch drei'],
  kopfweide: [{}, { nur: 0.29, lo: 0.73, hi: 1.4 }, 'nah stehen die Ruten einzeln ab'],
  saeule: [{}, { heSonne: 0.17 }, 'schmaler als zwei Bildpunkte'],
  pinie: [{}, { fl: 0.1, flEin: 0.19, nur: 0.36 }, 'unter dem Schirm sieht man nah zwischen den Ästen hindurch'],
  olive: [{}, { nur: 0.29 }, 'lockere Krone'],
  laerche: [{}, { nur: 0.28 }, 'lockere Krone'],
  totholz: [{ flEin: 0.18, nur: 0.42, heSonne: 0.19, lo: 0.74, hi: 1.45 }, { flEin: 0.19, nur: 0.47, heSonne: 0.23, lo: 0.55, hi: 1.62, farbe: 0.045 }, 'dürre Äste, schmaler als ein Bildpunkt'],
  palme: [{ nur: 0.48 }, { nur: 0.52 }, 'schmale Wedel'],
  kaktus: [{ hi: 1.3 }, { nur: 0.29, heSonne: 0.16, lo: 0.68, hi: 1.48, farbe: 0.035 }, 'in der Ferne dreiseitige Säulen'],
  heide: [{ flEin: 0.12, he: 0.035, heSonne: 0.08 }, { flEin: 0.22, nur: 0.3, heSonne: 0.22, hi: 1.55, farbe: 0.04 }, 'aus runden Polstern werden spitze'],
  schilf: [{ flEin: 0.16, nur: 0.51 }, { flEin: 0.27, nur: 0.76, lo: 0.52, hi: 1.7, farbe: 0.045 }, 'aus 17 schmalen Halmen werden 9 und 3 breite'],
  roeschen: [{ flEin: 0.14, nur: 0.51, heSonne: 0.07, lo: 0.63, hi: 1.47, farbe: 0.025 }, { flEin: 0.24, nur: 0.59, heSonne: 0.2, lo: 0.7, hi: 1.57, farbe: 0.09 }, 'aus 13 schmalen Kerzen werden 6 und 3 breite'],
  roeschenWinter: [{ flEin: 0.14, nur: 0.58, heSonne: 0.09, lo: 0.55, hi: 1.7, farbe: 0.025 }, { flEin: 0.22, nur: 0.66, heSonne: 0.165, lo: 0.6, hi: 1.95, farbe: 0.04 }, 'dieselben Kerzen, dürr und schmaler'],
  polter: [{ heSonne: 0.1, hi: 1.5, lo: 0.75, farbe: 0.04 }, {}, 'von hinten und von der Seite kaum etwas zu sehen'],
};
// Nur gemessene Übergänge dürfen eine Ausnahme haben. Ein weggefallener Baum, zwei inzwischen
// gleiche Formen oder ein Schreibfehler im Messwert würden sonst unten gar nicht verglichen.
for (const [name, [mittel, fern]] of Object.entries(MEHR)) {
  const F = GEO[name]?.userData.formen;
  const werte = [mittel, fern].flatMap((teil, i) => Object.keys(teil).map((k) => [i, k]));
  ok(werte.length > 0 && werte.every(([i, k]) => F?.[i + 1] && F[i + 1] !== F[i] && Object.hasOwn(GRENZE[i], k)),
    `MEHR: ${name} – Form oder Messwert fehlt (${werte.map(([i, k]) => (i ? 'fern' : 'mittel') + '.' + k).join(', ')})`);
}
// Die feinste Form darf kaum abweichen: Sie wechselt 40 m vor dem Auge (bei einem großen Baum 80), dort sieht man alles
const GRENZE_FEIN = { fl: 0.025, flEin: 0.045, nur: 0.07, he: 0.025, heSonne: 0.05, lo: 0.88, hi: 1.12, farbe: 0.02 };
const zahl = { fl: 'Fläche', flEin: 'Fläche einzeln', nur: 'nur eine Form', he: 'Helligkeit', heSonne: 'Helligkeit je Sonnenstand', lo: 'am dunkelsten', hi: 'am hellsten', farbe: 'Farbe' };
for (const [name, g0] of [...Object.entries(GEO), ['decid', neuePflanze('decid')]]) {
  const g = HART.has(name) || ['stumpf', 'polter'].includes(name) ? g0 : windGeo(g0.clone());
  const F = g0.userData.formen;
  g.userData.formen = F;
  // (vom Laubbaum hier nur die feinste, die gröberen vergleicht tools/formen-test.mjs)
  for (const f of name === 'decid' ? [3] : [3, 1, 2]) {
    if (f === 3 ? !g.userData.fein : !F[f] || F[f] === F[f - 1]) continue;
    const m = messen(g, f);
    const d = {
      fl: Math.abs(mean(m.fl) - 1), flEin: Math.max(...m.fl.map((v) => Math.abs(v - 1))), nur: mean(m.nur), he: Math.abs(mean(m.he) - 1),
      heSonne: Math.max(...m.sonne.map((v) => Math.abs(v - 1))), lo: Math.min(...m.he), hi: Math.max(...m.he),
      farbe: Math.max(Math.abs(mean(m.rg) - 1), Math.abs(mean(m.bg) - 1)),
    };
    if (f === 3) {
      const viel = Object.keys(GRENZE_FEIN).filter((k) => (k === 'lo' ? d[k] < GRENZE_FEIN[k] : d[k] > GRENZE_FEIN[k]));
      ok(!viel.length, `${name}, ganz nah: Fläche ${f3(mean(m.fl))}, ${f2(d.nur)} nur in einer Form, Helligkeit ${f3(mean(m.he))} (je Sonnenstand bis ${f3(d.heSonne)}), Farbe bis ${f3(d.farbe)}${viel.length ? ` – zu viel: ${viel.map((k) => `${zahl[k]} ${f3(d[k])} (erlaubt ${GRENZE_FEIN[k]})`).join(', ')}` : ''}`);
      continue;
    }
    const G = { ...GRENZE[f - 1], ...MEHR[name]?.[f - 1] };
    const zuviel = Object.keys(G).filter((k) => (k === 'lo' ? d[k] < G[k] : d[k] > G[k]));
    // Eine Ausnahme, die niemand mehr braucht, fällt wieder weg
    const unnoetig = Object.keys(MEHR[name]?.[f - 1] || {}).filter((k) => (k === 'lo' ? d[k] >= GRENZE[f - 1][k] : d[k] <= GRENZE[f - 1][k]));
    const text = (k) => `${zahl[k]} ${f3(d[k])} (erlaubt ${G[k]})`;
    ok(!zuviel.length && !unnoetig.length, `${name}, ${f === 1 ? 'Mittelform' : 'Fernform'}: Fläche ${f3(mean(m.fl))}, ${f2(d.nur)} nur in einer Form, Helligkeit ${f3(mean(m.he))} (je Sonnenstand bis ${f3(d.heSonne)}), Farbe bis ${f3(d.farbe)}${MEHR[name]?.[f - 1] && Object.keys(MEHR[name][f - 1]).length ? ` (Ausnahme: ${MEHR[name][2]})` : ''}${zuviel.length ? ` – zu viel: ${zuviel.map(text).join(', ')}` : ''}${unnoetig.length ? ` – Ausnahme unnötig: ${unnoetig.map(text).join(', ')}` : ''}`);
  }
}
console.log(fails ? `${fails} FEHLER` : 'alles in Ordnung');
process.exit(fails ? 1 : 0);

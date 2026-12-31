// Prüfstand Burgen („Grafik weiter verbessern“, Teil 23, 24.12.2026) ohne Grafik: node tools/burgen-test.mjs
//
// Hinter 31 Orten steht eine Burg am Hang. Bis dahin war sie überall dieselbe: glatt, hell verputzt, mit Schieferdach. Jetzt
// hat jede die Steine, die Farben und die Dächer ihres Vorbilds (src/world/kit/burgen.js BURGEN, Quellen in plan/ORTE.md):
//  1. Jeder Ort der Tabelle liegt auf der Karte und hat genau eine Burg am Hang: seine. In plan/ORTE.md steht, woher man
//     weiß, wie sie aussieht.
//  2. Gemauert ist, was in echt unverputzt ist, und zwar in der Art, die in der Tabelle steht. Verputzte Teile bleiben glatt.
//  3. Jede hat ihre eigene Form (src/world/kit/burgformen.js): Ein Dach liegt genau auf den Teilen, die in echt eines haben,
//     und durch die leeren Fenster einer Ruine sieht man hinaus.
//  4. Alle Mauern stehen im Boden, nirgends liegt ihre Unterkante frei. Dasselbe gilt für Neuschwanstein und die Kaiserburg,
//     deren Mauern auf Felswänden stehen (berge.js schlossfelsen).
//  5. Diese beiden stehen wirklich auf Fels: Gleich vor der Mauer zur Straße hin geht es steil hinab, erst darunter beginnt der
//     Wald.
//  6. Der Umriss vor dem Himmel, so wie man ihn vom Ort aus sieht: Je zwei Burgen unterscheiden sich, der höchste Punkt liegt
//     dort, wo er auf dem Foto liegt, und keine Burg ist teurer als die eine Form, die bis zum 31.12.2026 überall stand.
import { readFileSync } from 'node:fs';
import { Ray, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { flaechen, flimmern } from './lib/ebenen.mjs';

installDom();
const { W, weichheit, BACKSTEIN, BRUCHSTEIN, QUADER, GROSS, ECKE, DACH } = await import('../src/curve.js');
const { createLandmarkKit, landmarkFor } = await import('../src/world/kit/landmarks.js');
const { BURGEN } = await import('../src/world/kit/burgen.js');
const { FORMEN } = await import('../src/world/kit/burgformen.js');
const { ALP } = await import('../src/world/kit/berge.js');
const { NBG } = await import('../src/world/kit/wahrzeichen-kassel-bis-wiesbaden.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { places } = await import('../src/map/graph.js');

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  if (++fails <= 30) console.error('  FEHLER: ' + text);
};
const kit = createLandmarkKit(W);

// --- 1. Die Orte ------------------------------------------------------------------------------------------------------------
{
  const text = readFileSync(new URL('../plan/ORTE.md', import.meta.url), 'utf8');
  const von = text.indexOf('Burgen am Hang');
  const kapitel = text.slice(von, text.indexOf('\n## ', von) < 0 ? undefined : text.indexOf('\n## ', von));
  ok(von >= 0, 'plan/ORTE.md hat kein Kapitel „Burgen am Hang“');
  for (const ort of Object.keys(BURGEN)) {
    const p = places.find((q) => q.name === ort);
    ok(p, `${ort} liegt nicht auf der Karte`);
    if (!p) continue;
    const berge = landmarkFor({ ...p, key: ort }).filter((l) => l.slot === 'skyline').map((l) => l.name);
    ok(berge.filter((n) => n.startsWith('burg')).join() === `burg-${ort}`, `${ort}: Am Hang stehen ${berge.join(', ') || 'keine Burgen'}`);
    const zeile = kapitel.split('\n').find((z) => z.startsWith(`| ${ort} |`)) ?? '';
    ok(zeile.includes('](https://'), `${ort}: In plan/ORTE.md steht nicht, wo man seine Burg sieht`);
  }
  // Wo keine bestimmte Burg gemeint ist, bleibt sie verputzt
  const ohne = places.filter((p) => landmarkFor({ ...p, key: p.name }).some((l) => l.name === 'burgBerg'));
  ok(ohne.every((p) => !BURGEN[p.name]), `Orte mit eigener Burg bekommen die allgemeine: ${ohne.filter((p) => BURGEN[p.name]).map((p) => p.name).join(', ')}`);
  console.log(`1. ${Object.keys(BURGEN).length} Orte mit ihrer eigenen Burg, ${ohne.length} mit der allgemeinen`);
}

// --- 2 und 3. Steine, Putz und Dächer ----------------------------------------------------------------------------------------
/** Dreiecke des matten Teils mit Kennzeichen: { p, n (Normale), fl, art, ton: Rot zu Grün und Blau zu Grün }. */
const waende = (name, fern) => {
  const geo = kit.geo(name, fern).fixed;
  const [P, C, F] = ['position', 'color', 'cwForm'].map((k) => geo.attributes[k].array);
  return flaechen({ fixed: geo }).map((t) => {
    const i = Math.round((t.c.byteOffset - C.byteOffset) / 12);
    return { ...t, art: weichheit(F[i]), ton: [C[i * 3] / C[i * 3 + 1], C[i * 3 + 2] / C[i * 3 + 1]] };
  }).filter(() => P.length);
};
const flaeche = ({ p: [a, b, c] }) => {
  const [u, v] = [b, c].map((q) => q.map((w, k) => w - a[k]));
  return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
};
const ARTEN = { backstein: BACKSTEIN, bruchstein: BRUCHSTEIN + GROSS, quader: QUADER + GROSS };
/** So färbt der Baukasten eine Wand (Stilfilter, linear), nur das Verhältnis der Farben. */
const farbton = (hex) => {
  const b = new Bau({});
  b.F.box(0, 0, 0, 1, 1, 1, hex);
  const c = b.F.geometry().attributes.color.array;
  return [c[0] / c[1], c[2] / c[1]];
};
const Y0 = 45.5;
const CZ = -80;
const NAME = { haus: 'palas', turm: 'turm', rund: 'rund', mauer: 'ring', ruine: 'palas' };
/** Teile einer Burg mit Farbe und Besonderheiten: { art, m (Maße), o, f }. */
const teileVon = (ort) => FORMEN[ort].teile.map(([art, ...m]) => {
  const o = typeof m.at(-1) === 'object' && !Array.isArray(m.at(-1)) ? m.pop() : {};
  return { art, m, o, f: o.f ?? NAME[art] };
});
/** Hat dieser Teil in echt ein Dach? */
const mitDach = ({ art, o }) => (art === 'haus' && o.dach !== 'zinnen') || ['zelt', 'kegel', 'haube'].includes(o.oben);
let [gemauert, ruinen, daecher] = [0, 0, 0];
for (const [ort, wie] of Object.entries(BURGEN)) for (const fern of [false, true]) {
  const T = waende(`burg-${ort}`, fern);
  const wer = `${ort}${fern ? ' (fern)' : ''}`;
  const { putz = [], aus = 'bruchstein' } = wie;
  const glatt = (t) => putz.includes(wie[t] === undefined ? 'mauer' : t);
  const teile = teileVon(ort);
  const art = ARTEN[aus];
  // (an den Ecken trägt Bruchstein bis zu ECKE mehr)
  const steine = T.filter((t) => t.art > DACH + 0.012 && t.art < 0.095);
  const farben = [...new Set(teile.map((t) => t.f))];
  ok(farben.every((f) => f in NAME || Object.values(NAME).includes(f) || f in wie), `${wer}: Für ${farben.filter((f) => !Object.values(NAME).includes(f) && !(f in wie))} steht keine Farbe in der Tabelle`);
  const soll = farben.filter((t) => !glatt(t));
  const m2 = steine.reduce((s, t) => s + flaeche(t), 0);
  ok(steine.every((t) => t.art > art - 0.002 && t.art < art + ECKE + 0.002), `${wer}: Seine Mauern sind nicht alle aus ${aus}`);
  ok(soll.length ? m2 > 150 * soll.length : m2 === 0, `${wer}: ${soll.length} von ${farben.length} Farben sind gemauert, Steine liegen aber auf ${m2.toFixed(0)} m²`);
  if (soll.length) gemauert++;
  // Verputzte Teile: Wände in ihrer Farbe tragen keine Steine
  for (const t of farben.filter(glatt)) {
    const ton = farbton(wie[t] ?? wie.mauer);
    const gleich = (q) => q.ton.every((v, i) => Math.abs(v / ton[i] - 1) < 0.003);
    const falsch = steine.filter(gleich);
    ok(T.some(gleich), `${wer}: ${t} ist nirgends in seiner Farbe verputzt`);
    ok(!falsch.length, `${wer}: ${t} ist verputzt, trägt aber Steine`);
  }
  // Dächer, zu erkennen an ihrer Farbe: über der Mitte jedes Teils, der eines hat, und sonst nirgends
  const toene = [wie.dach ?? 0x6a7480, ...Object.values(wie.daecher ?? {})].map(farbton);
  const ziegel = T.filter((t) => t.n[1] > 0.1 && t.p.every((q) => q[1] > Y0 + 3) && toene.some((ton) => t.ton.every((v, i) => Math.abs(v / ton[i] - 1) < 0.01)));
  const ueber = (x, z, r) => ziegel.filter(({ p }) => {
    const [mx, mz] = [0, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
    return Math.hypot(mx - x, mz - CZ - z) < r;
  }).reduce((s, t) => s + flaeche(t), 0);
  for (const t of teile.filter((q) => q.art !== 'mauer' && q.art !== 'ruine')) {
    const [x, z, w, d] = t.m;
    const r = t.art === 'haus' ? Math.hypot(w, d) / 2 : t.art === 'turm' ? w * 0.8 : w * 1.3;
    if (mitDach(t)) {
      const da = ueber(x, z, r);
      if (!fern) daecher++;
      ok(da > (t.art === 'haus' ? 0.5 * w * d : 2.2 * w), `${wer}: ${t.art} bei ${x} / ${z} hat nur ${da.toFixed(0)} m² Dach`);
    }
  }
  if (!teile.some(mitDach)) ok(!ziegel.length, `${wer}: ist eine Ruine, hat aber ein Dach`);
  // Durch die leeren Fenster: Strahlen vom Auto (vor dem Berg) auf die Vorderwand jeder Ruine
  const ruine = teile.filter((t) => t.art === 'ruine' && t.o.fenster && !t.o.dreh);
  if (ruine.length) {
    const oben = T.filter(({ p }) => p.some((q) => q[1] > Y0));
    const frei = Math.max(...ruine.map(({ m: [x, z, w] }) => {
      const auge = [x, Y0 + 6, 330];
      let n = 0;
      for (let i = 0; i < 48; i++) for (let k = 0; k < 28; k++) {
        const q = [x - w / 2 + 0.6 + (i * (w - 1.2)) / 47, Y0 + 1.7 + (k * 15) / 27, CZ + z + 0.05];
        const v = q.map((c, j) => c - auge[j]);
        const trifft = (t, von, bis) => {
          const [a, b, c] = t.p;
          const [e1, e2] = [b, c].map((u) => u.map((s, j) => s - a[j]));
          const h = [v[1] * e2[2] - v[2] * e2[1], v[2] * e2[0] - v[0] * e2[2], v[0] * e2[1] - v[1] * e2[0]];
          const det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
          if (Math.abs(det) < 1e-9) return false;
          const s = auge.map((c0, j) => c0 - a[j]);
          const u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det;
          if (u < 0 || u > 1) return false;
          const g = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
          const vv = (v[0] * g[0] + v[1] * g[1] + v[2] * g[2]) / det;
          const l = (e2[0] * g[0] + e2[1] * g[1] + e2[2] * g[2]) / det;
          return vv >= 0 && u + vv <= 1 && l > von && l < bis;
        };
        // (die Wand selbst ist 1,1 m dick; darüber zählt nicht, dort ist Himmel)
        const kante = 1.3 / Math.abs(v[2]);
        if (oben.some((t) => trifft(t, 1 - kante, 1 + kante))) continue;
        const hoehe = Math.max(...oben.filter(({ p }) => p.every((c) => Math.abs(c[2] - CZ - z) < 1.2) && Math.min(...p.map((c) => c[0])) <= q[0] && Math.max(...p.map((c) => c[0])) >= q[0]).map(({ p }) => Math.max(...p.map((c) => c[1]))), 0);
        n += q[1] < hoehe - 1.5;
      }
      return n / 48 / 28;
    }));
    ok(frei > 0.01, `${wer}: Durch die leeren Fenster sieht man nur auf ${(frei * 100).toFixed(1)} % der Wand hinaus`);
    if (!fern) ruinen++;
  }
}
console.log(`2. ${gemauert / 2} Burgen sind gemauert, ${Object.keys(BURGEN).length - gemauert / 2} ganz verputzt`);
console.log(`3. ${daecher} Dächer liegen, wo sie hingehören, ${ruinen} Burgen haben Mauern mit leeren Fenstern`);
ok(gemauert > 40 && ruinen >= 10, `Nur ${gemauert / 2} gemauerte Burgen und ${ruinen} mit leeren Fenstern`);

// --- 6. Der Umriss --------------------------------------------------------------------------------------------------------------
{
  // Höhe über der Kuppe in Spalten von 2 m, von der Straße aus gesehen (alles, was über der Kuppe steht, ohne Bäume und Stangen)
  const N = 48;
  const umriss = (name, fern) => {
    const H = new Array(N).fill(0);
    for (const t of waende(name, fern)) {
      if (t.p.some((q) => q[1] < Y0 - 14) || Math.max(...t.p.map((q) => q[1])) < Y0 + 0.5) continue;
      for (let i = 0; i < N; i++) {
        const x = -N + 1 + 2 * i;
        for (let k = 0; k < 3; k++) {
          const [a, b] = [t.p[k], t.p[(k + 1) % 3]];
          if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue;
          H[i] = Math.max(H[i], a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) - Y0);
        }
      }
    }
    return H;
  };
  // wo auf dem Foto der höchste Punkt liegt: links, Mitte oder rechts, gemessen an der Breite der Burg (St. Goarshausen: der
  // Rundturm bei 57 %; Traben-Trarbach: die linke Ecke der hohen Mauer, rechts davon nur Reste)
  const SPITZE = { Bacharach: 'lm', 'Bingen am Rhein': 'r', Cochem: 'lm', Eisenach: 'l', Hilpoltstein: 'lm', 'Königstein im Taunus': 'm', Lahnstein: 'm', 'Lörrach': 'r', Marburg: 'mr', 'Nürburg': 'm', 'Rüdesheim': 'r', Schriesheim: 'r', Siegen: 'l', 'Singen (Hohentwiel)': 'mr', 'St. Goarshausen': 'mr', 'Staufen im Breisgau': 'l', 'Traben-Trarbach': 'lm', Vaduz: 'mr', Passau: 'm', Landshut: 'm' };
  const U = new Map(Object.keys(BURGEN).map((ort) => [ort, umriss(`burg-${ort}`, false)]));
  for (const [ort, seiten] of Object.entries(SPITZE)) {
    const H = U.get(ort);
    // (die Breite geben ihre eigenen Teile vor, auch die niedrigen Mauern: Ein Baum daneben macht sie nicht breiter)
    const X = teileVon(ort).flatMap(({ art, m, o }) => (art === 'mauer' ? m[0].map((q) => q[0]) : [-1, 1].map((k) => m[0] + (k * (art === 'rund' ? 2 * m[2] : o.vorn ? m[3] : m[2])) / 2)));
    const [links, rechts] = [Math.min(...X), Math.max(...X)];
    const lage = (-N + 1 + 2 * H.indexOf(Math.max(...H)) - links) / (rechts - links);
    const wo = lage < 0.4 ? 'l' : lage > 0.6 ? 'r' : 'm';
    const naechste = lage < 0.5 ? 'l' : 'r';
    ok(seiten.includes(wo) || (seiten.length > 1 && seiten.includes(naechste)), `${ort}: Der höchste Punkt liegt bei ${(lage * 100).toFixed(0)} % der Breite, auf dem Foto ${seiten}`);
  }
  let [naechste, wer] = [Infinity, ''];
  const L = [...U];
  L.forEach(([a, A], i) => L.slice(i + 1).forEach(([b, B]) => {
    const d = A.reduce((s, h, k) => s + Math.abs(h - B[k]), 0) / N;
    if (d < naechste) [naechste, wer] = [d, `${a} und ${b}`];
  }));
  ok(naechste > 1.2, `${wer} haben fast denselben Umriss (im Mittel ${naechste.toFixed(2)} m Unterschied)`);
  // Aus der Ferne derselbe Umriss wie aus der Nähe, sonst springt die Burg beim Wechsel
  for (const [ort, H] of U) {
    const F = umriss(`burg-${ort}`, true);
    const d = H.reduce((s, h, k) => s + Math.abs(h - F[k]), 0) / N;
    ok(d < 0.75, `${ort}: Nah und fern unterscheidet sich der Umriss im Mittel um ${d.toFixed(2)} m`);
  }
  const zahl = (name, fern) => Object.values(kit.geo(name, fern)).reduce((s, g) => s + (g?.attributes?.position ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0), 0);
  const teuer = [...U.keys()].map((ort) => [ort, zahl(`burg-${ort}`, false), zahl(`burg-${ort}`, true)]);
  const [nah, weit] = [1, 2].map((k) => teuer.reduce((m, t) => (t[k] > m[k] ? t : m)));
  ok(nah[1] <= 7700 && weit[2] <= 6800, `Zu viele Dreiecke: ${nah[0]} nah ${nah[1]}, ${weit[0]} fern ${weit[2]}`);
  console.log(`6. ${U.size} verschiedene Umrisse, am ähnlichsten ${wer} (${naechste.toFixed(1)} m); höchstens ${nah[1]} Dreiecke nah und ${weit[2]} fern`);
}

// Neuschwanstein steht links der Straße. Auf der Hinfahrt schaut man schräg
// auf die Längswand, bei der Rückfahrt auf die andere Seite. Auch in der
// Fernform müssen mehrere Geschosse des Palas und des Viereckturms lesbar sein.
for (const fern of [false, true]) {
  const g = kit.geo('neuschwanstein', fern);
  const tris = flaechen(g);
  const fenster = tris.filter((t) => t.g && t.c[0] < 0.55);
  const wer = 'Neuschwanstein ' + (fern ? 'fern' : 'nah');
  for (const [teil, x, z, w, d] of [['Palas', -10, -4, 14, 26], ['Viereckturm', -26, -6, 7, 7]]) {
    for (const achse of [0, 2]) for (const seite of [-1, 1]) {
      const mitte = [-7 + 1.45 * x, 26, -55 + 1.45 * z];
      const halb = [w * 0.725, 0, d * 0.725];
      const quer = 2 - achse;
      const reihen = new Set();
      const mitErker = teil === 'Palas' && achse === 2 && seite === 1;
      for (const t of fenster) {
        if (t.n[achse] * seite < 0.99 || !t.p.every((p) => Math.abs(p[quer] - mitte[quer]) < halb[quer])) continue;
        const vor = (t.p[0][achse] - mitte[achse]) * seite - halb[achse];
        if (vor < 0 || vor > (mitErker ? 3 : 0.3)) continue;
        // Nur die waagerechte Unterkante der Scheibe zählt eine Reihe.
        const [a, b] = t.p.map((p) => p[1]).sort((a, b) => a - b);
        if (Math.abs(a - b) < 0.01) reihen.add(Math.round(a));
      }
      ok(reihen.size >= 3, `${wer}, ${teil} ${achse === 0 ? 'x' : 'z'} ${seite}: nur ${reihen.size} Fensterreihen`);
    }
  }
  // Der helle Bogen darf die dunkle Öffnung des Torbaus nicht verdecken.
  const strahl = new Ray(new Vector3(36.6, 30, 0), new Vector3(0, 0, -1));
  const punkt = new Vector3();
  let vorn;
  for (const t of tris) {
    if (t.n[2] <= 0 || !strahl.intersectTriangle(...t.p.map((p) => new Vector3(...p)), true, punkt)) continue;
    if (!vorn || punkt.z > vorn.z) vorn = { z: punkt.z, farbe: t.c[0] };
  }
  ok(vorn?.farbe < 0.4, wer + ': Tor verschlossen');
  const f = flimmern(tris, [[50, 34, 73], [-124, 54, 23], [102, 46, -111], [-90, 70, -200], [0, 2, 170]], 25);
  ok(f.px < 1, wer + ': flimmernde Kante bei ' + f.wo);
}

// --- 4 und 5. Mauern im Boden, Schlösser auf Fels -----------------------------------------------------------------------------
// (unten und oben: in dieser Höhe beginnen die untersten Mauern; fels: seine beiden Farben und die Kante, an der die Mauer zur
// Straße hin steht: von x bis x, z und Höhe)
for (const [name, unten, oben, fels, kante] of [
  ...Object.keys(BURGEN).filter((ort) => !FORMEN[ort].fels).map((ort) => [`burg-${ort}`, 38, 46]),
  ['neuschwanstein', 15, 26.5, [ALP.fels, ALP.fels2], [-51, 47, -29, 26]], ['kaiserburg', 5, 14, [NBG.rock, NBG.rockDark], [-70, 70, -9, 13.7]],
]) for (const fern of [false, true]) {
  const T = waende(name, fern);
  const wer = `${name}${fern ? ' (fern)' : ''}`;
  if (fels) {
    const toene = fels.map(farbton);
    // steiler als 50°, zur Straße hin und unter der Mauer
    const steil = T.filter((t) => Math.abs(t.n[1]) < 0.64 && t.n[2] > 0.2 && toene.some((ton) => t.ton.every((v, i) => Math.abs(v / ton[i] - 1) < 0.01)) && t.p.every((q) => q[1] < oben));
    const m2 = steil.reduce((s, t) => s + flaeche(t), 0);
    console.log(`5. ${wer}: ${m2.toFixed(0)} m² Felswand zur Straße hin`);
    ok(m2 > 1000, `${wer}: Unter der Mauer liegen zur Straße hin nur ${m2.toFixed(0)} m² steiler Fels`);
  }
  // Der Boden: alles, was nach oben schaut und nicht gemauert ist, in Kästchen von 4 m
  const BODEN = new Map();
  for (const t of T) if (t.n[1] > 0.12 && t.art !== DACH) {
    const [x, z] = [0, 2].map((k) => t.p.map((q) => Math.floor(q[k] / 4)));
    for (let i = Math.min(...x); i <= Math.max(...x); i++) for (let j = Math.min(...z); j <= Math.max(...z); j++) {
      const k = `${i} ${j}`;
      if (!BODEN.has(k)) BODEN.set(k, []);
      BODEN.get(k).push(t);
    }
  }
  const hoehen = (x, z) => (BODEN.get(`${Math.floor(x / 4)} ${Math.floor(z / 4)}`) ?? []).flatMap(({ p: [a, b, c], n }) => {
    const s = [[a, b], [b, c], [c, a]].map(([u, v]) => (v[0] - u[0]) * (z - u[2]) - (v[2] - u[2]) * (x - u[0]));
    return s.every((v) => v >= 0) || s.every((v) => v <= 0) ? [a[1] - (n[0] * (x - a[0]) + n[2] * (z - a[2])) / n[1]] : [];
  });
  // Fünf Meter vor der Mauer liegt der Boden schon viel tiefer, sonst stünde sie auf einem Hang
  if (kante) {
    const [x0, x1, z, top] = kante;
    const ab = Math.min(...Array.from({ length: 25 }, (_, i) => top - Math.min(...hoehen(x0 + ((x1 - x0) * i) / 24, z + 5))));
    console.log(`   Fünf Meter vor der Mauer geht es mindestens ${ab.toFixed(1)} m hinab`);
    ok(ab > 5, `${wer}: Fünf Meter vor der Mauer geht es nur ${ab.toFixed(1)} m hinab, sie steht nicht auf einem Felsen`);
  }
  // Unterkanten: waagerechte Kanten, an denen nur ein Dreieck einer Wand hängt (sonst geht sie darunter weiter)
  const wand = T.filter((t) => Math.abs(t.n[1]) < 0.05);
  const linie = (p, q) => [p, q].map((v) => v.map((w) => Math.round(w * 200)).join()).sort().join(' ');
  const zahl = new Map();
  for (const { p } of wand) for (let i = 0; i < 3; i++) zahl.set(linie(p[i], p[(i + 1) % 3]), (zahl.get(linie(p[i], p[(i + 1) % 3])) ?? 0) + 1);
  let [n, frei, wo] = [0, 0, ''];
  for (const t of wand) {
    const tief = Math.min(...t.p.map((q) => q[1]));
    if (tief < unten || tief > oben || flaeche(t) < 1) continue;
    const e = t.p.filter((q) => q[1] < tief + 0.01);
    if (e.length !== 2 || zahl.get(linie(...e)) > 1) continue;
    for (const s of [0.02, 0.35, 0.65, 0.98]) {
      const [x, z] = [0, 2].map((k) => e[0][k] + (e[1][k] - e[0][k]) * s + t.n[k] * 0.06);
      const H = hoehen(x, z);
      n++;
      // (irgendetwas liegt höher als die Unterkante, aber nicht mehr als ein Fundament tief: der Boden davor)
      if (H.some((h) => h > tief - 0.02 && h < tief + 12)) continue;
      const luft = tief - Math.max(-99, ...H.filter((h) => h <= tief));
      if (luft > frei) [frei, wo] = [luft, `${x.toFixed(1)} / ${tief.toFixed(1)} / ${z.toFixed(1)}`];
    }
  }
  ok(n > 30, `${wer}: Nur ${n} Stellen an Unterkanten geprüft`);
  ok(frei < 0.05, `${wer}: Die Unterkante einer Mauer liegt ${frei.toFixed(2)} m über dem Boden (bei ${wo})`);
}
console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `\nAlle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);

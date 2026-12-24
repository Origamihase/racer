// Prüfstand Burgen („Grafik weiter verbessern“, Teil 23, 24.12.2026) ohne Grafik: node tools/burgen-test.mjs
//
// Hinter 31 Orten steht eine Burg am Hang. Bis dahin war sie überall dieselbe: glatt, hell verputzt, mit Schieferdach. Jetzt
// hat jede die Steine, die Farben und die Dächer ihres Vorbilds (src/world/kit/burgen.js BURGEN, Quellen in plan/ORTE.md):
//  1. Jeder Ort der Tabelle liegt auf der Karte und hat genau eine Burg am Hang: seine. In plan/ORTE.md steht, woher man
//     weiß, wie sie aussieht.
//  2. Gemauert ist, was in echt unverputzt ist, und zwar in der Art, die in der Tabelle steht. Verputzte Teile bleiben glatt.
//  3. An einer Ruine liegen keine Ziegel, und durch die leeren Fenster des Palas sieht man hinaus. Jede andere hat Dächer.
//  4. Alle Mauern stehen im Boden, nirgends liegt ihre Unterkante frei. Dasselbe gilt für Neuschwanstein und die Kaiserburg,
//     deren Mauern auf Felswänden stehen (berge.js schlossfelsen).
//  5. Diese beiden stehen wirklich auf Fels: Gleich vor der Mauer zur Straße hin geht es steil hinab, erst darunter beginnt der
//     Wald.
import { readFileSync } from 'node:fs';
import { Ray, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { flaechen, flimmern } from './lib/ebenen.mjs';

installDom();
const { W, weichheit, BACKSTEIN, BRUCHSTEIN, QUADER, GROSS, ECKE, DACH } = await import('../src/curve.js');
const { createLandmarkKit, landmarkFor } = await import('../src/world/kit/landmarks.js');
const { BURGEN } = await import('../src/world/kit/burgen.js');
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
const RUINE = ['rund', 'palas', 'turm'];
const TEILE = ['ring', ...RUINE];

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
let [gemauert, ruinen] = [0, 0];
for (const [ort, wie] of Object.entries(BURGEN)) for (const fern of [false, true]) {
  const T = waende(`burg-${ort}`, fern);
  const wer = `${ort}${fern ? ' (fern)' : ''}`;
  const { putz = [], aus = 'bruchstein', offen = [] } = wie;
  const glatt = (t) => putz.includes(wie[t] === undefined ? 'mauer' : t);
  const art = ARTEN[aus];
  // (an den Ecken trägt Bruchstein bis zu ECKE mehr)
  const steine = T.filter((t) => t.art > DACH + 0.012 && t.art < 0.095);
  const soll = TEILE.filter((t) => !glatt(t));
  const m2 = steine.reduce((s, t) => s + flaeche(t), 0);
  ok(steine.every((t) => t.art > art - 0.002 && t.art < art + ECKE + 0.002), `${wer}: Seine Mauern sind nicht alle aus ${aus}`);
  ok(soll.length ? m2 > 450 * soll.length : m2 === 0, `${wer}: ${soll.length} von 4 Teilen sind gemauert, Steine liegen aber auf ${m2.toFixed(0)} m²`);
  if (soll.length) gemauert++;
  // Verputzte Teile: Wände in ihrer Farbe tragen keine Steine
  for (const t of TEILE.filter(glatt)) {
    const ton = farbton(wie[t] ?? wie.mauer);
    const falsch = steine.filter((q) => q.ton.every((v, i) => Math.abs(v / ton[i] - 1) < 0.01));
    ok(!falsch.length, `${wer}: ${t} ist verputzt, trägt aber Steine`);
  }
  // Dächer, zu erkennen an ihrer Farbe: nur auf Teilen, die eines haben. Rundtürme stehen an den Ecken, der Bergfried rechts
  const { dach: ziegel = 0x6a7480, helm = ziegel } = wie;
  const toene = [ziegel, helm].map(farbton);
  const dach = (x0, x1, z0, z1, y, y1 = 999) => T.filter((t) => t.n[1] > 0.1 && toene.some((ton) => t.ton.every((v, i) => Math.abs(v / ton[i] - 1) < 0.01)) && t.p.every((q) => q[1] > y && q[1] < y1 && q[0] > x0 && q[0] < x1 && q[2] > z0 && q[2] < z1)).reduce((s, t) => s + flaeche(t), 0);
  const da = { rund: dach(-25, -15, -72, -60, Y0 + 8), palas: dach(-19, 11, -93, -75, Y0 + 10, Y0 + 25), turm: dach(4, 20, -86, -70, Y0 + 29) };
  for (const t of RUINE) ok(offen.includes(t) ? da[t] === 0 : da[t] > 20, `${wer}: ${t} hat ${da[t].toFixed(0)} m² Dach${offen.includes(t) ? ', in echt ist er offen' : ''}`);
  // Durch die Fenster des Palas: Strahlen vom Auto (vor dem Berg) durch seine Vorderwand
  const frei = (() => {
    const auge = [-4, 6, 330];
    let n = 0;
    for (let i = 0; i < 40; i++) for (let k = 0; k < 24; k++) {
      const q = [-16.5 + (i * 25) / 39, Y0 + 2 + (k * 6.4) / 23, -77.95];
      const r = q.map((v, j) => v - auge[j]);
      n += !T.some(({ p: [a, b, c] }) => {
        if (Math.max(a[1], b[1], c[1]) < Y0) return false;
        const [e1, e2] = [b, c].map((w) => w.map((v, j) => v - a[j]));
        const h = [r[1] * e2[2] - r[2] * e2[1], r[2] * e2[0] - r[0] * e2[2], r[0] * e2[1] - r[1] * e2[0]];
        const d = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
        if (Math.abs(d) < 1e-9) return false;
        const s = auge.map((v, j) => v - a[j]);
        const u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / d;
        if (u < 0 || u > 1) return false;
        const m = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
        const v = (r[0] * m[0] + r[1] * m[1] + r[2] * m[2]) / d;
        // (hinter der Vorderwand, die Ringmauer davor verdeckt nur den Fuß)
        return v >= 0 && u + v <= 1 && (e2[0] * m[0] + e2[1] * m[1] + e2[2] * m[2]) / d > 0;
      });
    }
    return n / 40 / 24;
  })();
  ok(offen.includes('palas') ? frei > 0.01 : frei === 0, `${wer}: Durch den Palas sieht man auf ${(frei * 100).toFixed(1)} % seiner Vorderwand hinaus`);
  if (offen.includes('palas') && !fern) ruinen++;
}
console.log(`2. ${gemauert / 2} Burgen sind gemauert, ${Object.keys(BURGEN).length - gemauert / 2} ganz verputzt`);
console.log(`3. ${ruinen} haben einen Palas ohne Dach`);
ok(gemauert > 40 && ruinen > 8, `Nur ${gemauert / 2} gemauerte Burgen und ${ruinen} Ruinen`);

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
  ['burg-Cochem', 40, 46], ['burg-St. Goar', 40, 46], ['burg-Koblenz', 40, 46],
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
      // (irgendetwas liegt höher als die Unterkante, aber nicht mehr als eine Mauer hoch: der Boden davor)
      if (H.some((h) => h > tief - 0.02 && h < tief + 5)) continue;
      const luft = tief - Math.max(-99, ...H.filter((h) => h <= tief));
      if (luft > frei) [frei, wo] = [luft, `${x.toFixed(1)} / ${tief.toFixed(1)} / ${z.toFixed(1)}`];
    }
  }
  ok(n > 30, `${wer}: Nur ${n} Stellen an Unterkanten geprüft`);
  ok(frei < 0.05, `${wer}: Die Unterkante einer Mauer liegt ${frei.toFixed(2)} m über dem Boden (bei ${wo})`);
}
console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `\nAlle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);

// Berge und Hügel hinter den Orten (src/world/kit/berge.js; „Grafik weiter verbessern“, Teil 13, 23.12.2026). Bis dahin waren sie
// glatte Kegel, die Grenze zwischen Wiese, Fels und Schnee lief Zelle für Zelle in Zacken, und der Wald war grün gestrichen.
// Geprüft, ohne Browser:
//   1. gelaende: Das Netz ist dicht (jede Kante im Inneren hat genau zwei Dreiecke, zusammen decken sie das Rechteck), und eine
//      Farbgrenze liegt dort, wo die Farbe wechselt, nicht auf der nächsten Gitterlinie. hoehe() ist die Höhe des Netzes.
//   2. bewalde: Jede Krone steckt rundum im Boden, steht im Wald und ragt nicht über ihr Feld hinaus, wo Platz bleiben soll,
//      steht keine, und auf dem Waldboden bleibt wenig Lücke. Nah und fern stehen dieselben Bäume.
//   3. weg: oben eben und von oben zu sehen, die Mauern schauen nach außen.
//   4. Alle Berge der Orte: höchstens 16.000 Dreiecke aus der Ferne (so sieht man sie fast immer), nah und fern derselbe Umriss,
//      in mindestens vier Schritten gebaut (ein Bild hat 16 ms), und kein Bau nimmt eine eigene Zahl aus Math.random. Der
//      Kleine Ararat steht auf der Seite, auf der man ihn von Jerewan aus sieht.
// node tools/berge-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { keinWuerfel } = await import('../src/util.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places } = await import('../src/map/graph.js');
const { bewalde, gelaende, grate, linien, rausch, weg } = await import('../src/world/kit/berge.js');

let fails = 0;
let checks = 0;
const ok = (c, text) => {
  checks++;
  if (c) return;
  if (++fails <= 25) console.log('FEHLER: ' + text);
};
/** Einen Generator in einem Zug: { wert, schritte }. */
const lauf = (gen) => {
  let schritte = 1;
  for (;;) {
    const r = gen.next();
    if (r.done) return { wert: r.value, schritte };
    schritte++;
  }
};
/** Dreiecke eines Teils: { p: [[x, y, z] × 3], c: 0 rot, 1 grün, 2 blau (der Bau schattiert die Farben), n: Normale aus dem Umlauf }. */
const dreiecke = (geo) => {
  const [P, C] = [geo.attributes.position.array, geo.attributes.color.array];
  return Array.from({ length: P.length / 9 }, (_, t) => {
    const p = [0, 3, 6].map((k) => [P[t * 9 + k], P[t * 9 + k + 1], P[t * 9 + k + 2]]);
    const [u, v] = [1, 2].map((i) => p[i].map((w, k) => w - p[0][k]));
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    const rgb = [C[t * 9], C[t * 9 + 1], C[t * 9 + 2]];
    return { p, c: rgb.indexOf(Math.max(...rgb)), n: n.map((w) => w / l) };
  });
};

// Ein Hügel mit zwei Graten, drei Farben und Grenzen quer durch alle Felder
const [ROT, GRUEN, BLAU] = [0xd04020, 0x20c040, 0x2040d0];
const FELD = [-60, 60, -80, 0];
const hf = (() => {
  const kern = grate([[[0, -40, 34], [40, -30, 10]], [[0, -40, 34], [-38, -52, 8]]], 1.1);
  return (x, z) => 0.05 + kern(x, z) * Math.min(1, (60 - Math.abs(x)) / 14, -z / 12, (80 + z) / 12);
})();
const GRENZE = (x, z) => x + 0.6 * z;
const cf = (x, z) => (GRENZE(x, z) > 8 ? ROT : GRENZE(x, z) > -31 ? GRUEN : BLAU);
const huegel = (lod, farben = cf) => {
  const b = new Bau({ lod });
  return { b, netz: lauf(gelaende(b, linien([-60, 60, 7]), linien([0, -80, 8]), hf, farben, () => 1)).wert };
};

// --- 1. Das Netz ---------------------------------------------------------------------------------------------------
const name = (p) => p.map((v) => Math.round(v * 500)).join('/');
/** Prüft, dass ein Netz über dem Feld dicht ist: { D: seine Dreiecke, kanten: Name der Kante → [[p, q], …] }. */
const dicht = (b, art) => {
  const D = dreiecke(b.F.geometry());
  const kanten = new Map();
  let flaeche = 0;
  for (const { p, n } of D) {
    flaeche += Math.abs((p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) - (p[2][0] - p[0][0]) * (p[1][2] - p[0][2])) / 2;
    ok(n[1] > 0, `gelaende (${art}): Dreieck bei ${p[0].map((v) => v.toFixed(1)).join(' / ')} schaut nach unten`);
    for (let i = 0; i < 3; i++) {
      const [u, v] = [name(p[i]), name(p[(i + 1) % 3])];
      const k = u < v ? u + ' ' + v : v + ' ' + u;
      kanten.set(k, [...(kanten.get(k) ?? []), [p[i], p[(i + 1) % 3]]]);
    }
  }
  const soll = (FELD[1] - FELD[0]) * (FELD[3] - FELD[2]);
  ok(Math.abs(flaeche - soll) < 0.01, `gelaende (${art}): ${flaeche.toFixed(2)} statt ${soll} m² im Grundriss (Loch oder doppelt)`);
  const amRand = (p) => [Math.abs(p[0]) - 60, p[2], p[2] + 80].map((v) => Math.abs(v) < 0.01);
  let offen = 0;
  for (const paar of kanten.values()) {
    const [p, q] = paar[0].map(amRand);
    if (paar.length !== (p.some((r, i) => r && q[i]) ? 1 : 2)) offen++;
  }
  ok(offen === 0, `gelaende (${art}): ${offen} Kanten ohne ihr Gegenstück (Riss im Netz)`);
  return { D, kanten };
};
{
  // drei Farben in einem Punkt: Dort treffen sich drei Dreiecke mehr
  const um = (x, z) => [ROT, GRUEN, BLAU][Math.floor(((Math.atan2(z + 40, x - 3) + Math.PI) / (2 * Math.PI)) * 2.999)];
  const drei = dicht(huegel(1, (x, z) => (Math.hypot(x, z + 40) < 38 ? um(x, z) : GRUEN)).b, 'drei Farben').D;
  ok([0, 1, 2].every((c) => drei.some((d) => d.c === c)), 'gelaende (drei Farben): Eine Farbe fehlt');
  const { b, netz } = huegel(1);
  const { D, kanten } = dicht(b, 'Streifen');
  // Farbgrenzen: beide Ecken einer Kante zwischen zwei Farben liegen auf der Linie, an der die Farbe wechselt
  const farben = new Map();
  for (const { p, c } of D) for (let i = 0; i < 3; i++) {
    const k = [name(p[i]), name(p[(i + 1) % 3])].sort().join(' ');
    farben.set(k, [...(farben.get(k) ?? []), c]);
  }
  let laengs = 0;
  let schief = 0;
  for (const [k, [u, v]] of farben) {
    if (v === undefined || u === v) continue;
    laengs++;
    for (const p of kanten.get(k)[0]) {
      const daneben = Math.min(Math.abs(GRENZE(p[0], p[2]) - 8), Math.abs(GRENZE(p[0], p[2]) + 31));
      if (daneben > 0.8) schief = Math.max(schief, daneben);
    }
  }
  ok(laengs > 20, `gelaende: nur ${laengs} Kanten an den Farbgrenzen gefunden`);
  ok(schief === 0, `gelaende: Eine Farbgrenze liegt ${schief.toFixed(1)} m neben der Stelle, an der die Farbe wechselt (Zacken)`);
  // hoehe() liest die Höhe des Netzes ab
  let falsch = 0;
  for (const { p } of D) {
    const m = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
    falsch = Math.max(falsch, Math.abs(netz.hoehe(m[0], m[2]) - m[1]));
  }
  ok(falsch < 0.01, `gelaende: hoehe() weicht um ${falsch.toFixed(2)} m vom Netz ab`);
}

// --- 2. Der Wald ---------------------------------------------------------------------------------------------------
{
  const frei = (x, z) => Math.hypot(x + 6, z + 46) < 9;
  /** Wald nur aus Laubbäumen (nadel 0) oder Fichten (1): seine Dreiecke, das Gelände, je Baum die Spitze und der tiefste Punkt. */
  const wald = (lod, nadel) => {
    const { b, netz } = huegel(lod);
    const boden = b.F.ecken / 3;
    lauf(bewalde(b, netz, [-58, 58, -78, -2], 6, GRUEN, { nadel, platz: frei }));
    const D = dreiecke(b.F.geometry()).slice(boden);
    // Dreiecke, die sich eine Ecke teilen, gehören zum selben Stück (Krone oder Kegel)
    const [eltern, an] = [D.map((_, i) => i), new Map()];
    const wurzel = (i) => (eltern[i] === i ? i : (eltern[i] = wurzel(eltern[i])));
    D.forEach(({ p }, i) => p.forEach((q) => {
      const k = q.map((v) => Math.round(v * 200)).join('/');
      if (an.has(k)) eltern[wurzel(i)] = wurzel(an.get(k));
      else an.set(k, i);
    }));
    const stuecke = new Map();
    D.forEach(({ p }, i) => {
      const e = stuecke.get(wurzel(i)) ?? { oben: p[0], unten: p[0] };
      for (const q of p) {
        if (q[1] > e.oben[1]) e.oben = q;
        if (q[1] < e.unten[1]) e.unten = q;
      }
      stuecke.set(wurzel(i), e);
    });
    return { D, netz, stuecke: [...stuecke.values()] };
  };
  const ueber = (netz, [x, y, z]) => y - netz.hoehe(x, z);
  const laub = [0, 1].map((lod) => wald(lod, 0));
  const nadel = [0, 1].map((lod) => wald(lod, 1));
  for (const [art, { D, netz, stuecke }] of [['Laubwald', laub[0]], ['Laubwald (fern)', laub[1]], ['Fichten', nadel[0]], ['Fichten (fern)', nadel[1]]]) {
    ok(stuecke.length > 40, `${art}: nur ${stuecke.length} Bäume`);
    ok(D.every(({ p }) => p.every(([x, , z]) => x > -58 && x < 58 && z > -78 && z < -2)), `${art}: Eine Krone ragt über ihr Feld hinaus`);
    // die Kegel einer Fichte stehen übereinander, der unterste zählt
    const unten = stuecke.filter((u) => !stuecke.some((o) => o !== u && o.unten[1] < u.unten[1] - 0.5 && Math.hypot(o.oben[0] - u.oben[0], o.oben[2] - u.oben[2]) < 0.5));
    const schwebt = Math.max(...unten.map((u) => ueber(netz, u.unten)));
    // (der Kranz einer Fichte darf am Hang talwärts ein wenig über den Boden ragen)
    ok(schwebt < (art.startsWith('Laub') ? 0.05 : 1.5), `${art}: Ein Baum schwebt ${schwebt.toFixed(1)} m über dem Boden`);
    for (const { oben: [x, , z] } of stuecke) {
      const rand = [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]].every(([u, v]) => netz.farbe(x + u, z + v) !== GRUEN);
      ok(!rand && Math.hypot(x + 6, z + 46) > 7.5, `${art}: Bei ${x.toFixed(0)} / ${z.toFixed(0)} steht ein Baum, wo keiner stehen soll`);
    }
  }
  const spitzen = (w) => w.stuecke.map((s) => s.oben.map((v) => v.toFixed(1)).join('/')).sort();
  ok(spitzen(laub[0]).join() === spitzen(laub[1]).join(), 'Laubwald: Aus der Ferne stehen andere Bäume als aus der Nähe');
  const nah = new Set(spitzen(nadel[0]));
  const hoechste = nadel[1].stuecke.filter((u) => !nadel[1].stuecke.some((o) => o.oben[1] > u.oben[1] && Math.hypot(o.oben[0] - u.oben[0], o.oben[2] - u.oben[2]) < 0.5));
  ok(hoechste.every((s) => nah.has(s.oben.map((v) => v.toFixed(1)).join('/'))), 'Fichten: Aus der Ferne stehen andere Bäume als aus der Nähe');
  // geschlossen: auf dem Waldboden, den man von der Straße sieht, bleibt wenig Lücke
  const { D, netz } = laub[1];
  const oben = D.filter((d) => d.n[1] > 0.02);
  let [stellen, belegt] = [0, 0];
  for (let x = -46; x <= 46; x += 2) for (let z = -66; z <= -14; z += 2) {
    if (Math.hypot(x + 6, z + 46) < 16 || netz.hoehe(Math.max(x - 11, -58), z + 8) > netz.hoehe(x, z) + 4) continue;
    if (![[0, 0], [-7, 0], [7, 0], [0, -7], [0, 7]].every(([u, v]) => netz.farbe(x + u, z + v) === GRUEN)) continue;
    stellen++;
    belegt += oben.some(({ p: [e, f, g] }) => {
      const s = (u, v) => (v[0] - u[0]) * (z - u[2]) - (v[2] - u[2]) * (x - u[0]);
      const [i, j, k] = [s(e, f), s(f, g), s(g, e)];
      return (i <= 0 && j <= 0 && k <= 0) || (i >= 0 && j >= 0 && k >= 0);
    });
  }
  ok(stellen > 60, `Laubwald: nur ${stellen} Stellen geprüft`);
  ok(belegt / stellen > 0.75, `Laubwald: Nur ${Math.round((100 * belegt) / stellen)} % des Waldbodens liegen unter Bäumen`);
}

// --- 3. Der Weg ----------------------------------------------------------------------------------------------------
{
  const { b, netz } = huegel(1);
  const boden = b.F.ecken / 3;
  const pts = [[-40, -8], [10, -14], [30, -24], [2, -36]];
  const abstand = weg(b, netz, pts, 3, 0xd9ccb0, 0x808080);
  const D = dreiecke(b.F.geometry()).slice(boden);
  ok(D.length > 20, `weg: nur ${D.length} Dreiecke`);
  for (const { p, n } of D) {
    const m = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
    if (Math.abs(n[1]) > 0.5) ok(n[1] > 0.8, `weg: Die Fahrbahn schaut bei ${m.map((v) => v.toFixed(0)).join(' / ')} nach unten oder kippt`);
    // (in den Kehren schneiden sich die Mauern der beiden Stücke)
    else if (pts.every(([x, z]) => Math.hypot(x - m[0], z - m[2]) > 5)) ok(abstand(m[0] + n[0], m[2] + n[2]) > abstand(m[0] - n[0], m[2] - n[2]), `weg: Die Mauer schaut bei ${m.map((v) => v.toFixed(0)).join(' / ')} zum Weg hin`);
  }
}

// --- 4. Alle Berge der Orte -----------------------------------------------------------------------------------------
const BERGE = ['alpenGipfel', 'burgBerg', 'burg-St. Goar', 'burg-Koblenz', 'neuschwanstein', 'kaiserburg', 'innsbruck', 'pragerBurg', 'herkules', 'festungMarienberg', 'heidelbergerSchloss', 'zitadelle', 'ararat', 'teide', 'tafelberg', 'mittelmeerDorf', 'goldenGate', 'skylineLetters', 'syltLeuchtturm'];
const FERN = 16000;
let meiste = [0, ''];
for (const name of BERGE) {
  const umriss = [];
  for (const fern of [false, true]) {
    const kit = createCityKit(W).landmarks;
    const r0 = Math.random;
    let wuerfe = 0;
    Math.random = keinWuerfel(() => (wuerfe++, r0()));
    const { schritte } = lauf(kit.vorbauen(name, fern));
    const g = kit.geo(name, fern);
    Math.random = r0;
    // (three.js zieht für die Kennung jeder Geometrie vier Zahlen)
    const eigene = wuerfe - 4 * Object.values(g).filter((v) => v?.attributes).length;
    ok(eigene === 0, `${name}: Der Bau nimmt ${eigene} Zahlen aus Math.random`);
    ok(schritte >= 4, `${name}: in nur ${schritte} Schritten gebaut`);
    if (fern) {
      ok(g.info.tris <= FERN, `${name}: ${g.info.tris} Dreiecke aus der Ferne (höchstens ${FERN})`);
      if (g.info.tris > meiste[0]) meiste = [g.info.tris, name];
    }
    // Umriss von der Straße: größte Höhe je 4 m Breite
    const H = new Map();
    for (const k of ['fixed', 'tint', 'roof', 'gloss']) {
      const P = g[k]?.attributes.position.array ?? [];
      for (let i = 0; i < P.length; i += 9) for (let q = Math.ceil(Math.min(P[i], P[i + 3], P[i + 6]) / 4); q * 4 <= Math.max(P[i], P[i + 3], P[i + 6]); q++) {
        for (const [a, c] of [[0, 3], [3, 6], [6, 0]]) {
          const [x0, x1] = [P[i + a], P[i + c]];
          if ((x0 - q * 4) * (x1 - q * 4) > 0 || x0 === x1) continue;
          const y = P[i + a + 1] + ((P[i + c + 1] - P[i + a + 1]) * (q * 4 - x0)) / (x1 - x0);
          H.set(q, Math.max(H.get(q) ?? -Infinity, y));
        }
      }
    }
    umriss.push(H);
  }
  let anders = 0;
  for (const [q, y] of umriss[1]) anders += Math.abs(y - (umriss[0].get(q) ?? 0)) > 1.5;
  ok(anders <= 0.12 * umriss[1].size, `${name}: Der Umriss springt beim Näherkommen an ${anders} von ${umriss[1].size} Stellen um mehr als 1,5 m`);
}
// Von Jerewan aus steht der Kleine Ararat links vom Großen (Koordinaten: Wikipedia „Mount Ararat“ und „Little Ararat“). Bis zum
// 23.12.2026 stand er rechts.
{
  const { lat, lon } = places.find((q) => q.name === 'Jerewan');
  const richtung = (n, o) => Math.atan2((o - lon) * Math.cos((lat * Math.PI) / 180), n - lat);
  const [gross, klein] = [richtung(39.7019, 44.2983), richtung(39.65, 44.4)];
  // (Süden ist ±180°: links heißt eine kleinere Richtung im Uhrzeigersinn)
  const links = Math.sin(klein - gross) < 0;
  const P = createCityKit(W).landmarks.geo('ararat', true).fixed.attributes.position.array;
  const spitze = (von, bis) => {
    let o = [0, -1];
    for (let i = 0; i < P.length; i += 3) if (P[i] > von && P[i] < bis && P[i + 1] > o[1]) o = [P[i], P[i + 1]];
    return o;
  };
  const hoch = spitze(-180, 180);
  const daneben = [spitze(-180, hoch[0] - 80), spitze(hoch[0] + 80, 180)];
  ok(daneben[0][1] > daneben[1][1] === links, `ararat: Der kleine Gipfel steht ${links ? 'rechts' : 'links'} vom großen, von Jerewan aus ist es umgekehrt`);
}
ok(rausch(3.2, 4.7) === rausch(3.2, 4.7) && rausch(3.2, 4.7) !== rausch(9.1, 4.7), 'rausch hängt nicht nur vom Ort ab');
console.log(`berge-test: ${BERGE.length} Berge, aus der Ferne höchstens ${meiste[0]} Dreiecke (${meiste[1]}), ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);

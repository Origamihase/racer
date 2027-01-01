// Hausblick: Was sieht jemand, der an einem Haus vorbeifährt, und kommt er hinein?
//
// Strahlen gegen die Dreiecke eines Bausteins, ohne Bild. So fällt auf, was auf einem Foto des ganzen Hauses untergeht: ein Fenster, das zur Hälfte
// im Seitenflügel steckt, eine Fensterreihe hinter der Traufe, ein Verandapfosten vor der Haustür, der Kopf eines Pfostens, der oben aus dem Dach
// kommt, ein Vordach ohne Dicke. Gefunden am 31.12.2026 und 1.1.2027 an den Häusern der Dörfer (Code-Audit 11, Runde 84).
// Das Spiel zeichnet nur Vorderseiten; wo es hier auf die Rückseite ankommt (das Auge steckt in einem Bauteil), steht es dabei.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (a, r, s) => [a[0] + r[0] * s, a[1] + r[1] * s, a[2] + r[2] * s];
const ACHSEN = [0, 1, 2];
const Z = 1.5; // Rasterweite (m)

/** Gewichte (x, y) des Punkts q in der Ebene von t: t.p[0] + x · t.u + y · t.w. */
function ecke(t, q) {
  const h = sub(q, t.p[0]);
  const [uu, uw, ww, hu, hw] = [dot(t.u, t.u), dot(t.u, t.w), dot(t.w, t.w), dot(h, t.u), dot(h, t.w)];
  const D = uu * ww - uw * uw;
  return [(ww * hu - uw * hw) / D, (uu * hw - uw * hu) / D];
}
const drin = (t, q, rand = 1e-4) => { const [x, y] = ecke(t, q); return x >= -rand && y >= -rand && x + y <= 1 + rand; };

/**
 * Die Dreiecke eines Bausteins (geos: { fixed, gloss, roof, tint, light }) mit einem Raster für schnelle Strahlen: { tris, strahl, umkreis }.
 * strahl(o, r, bis, nimm): das erste Dreieck ab o in Richtung r (Länge 1) bis zur Entfernung bis: { t, s, vorn (man sieht seine Vorderseite) } oder null.
 */
export function netz(geos) {
  const tris = [];
  for (const [art, geo] of Object.entries(geos)) {
    const P = geo?.attributes?.position?.array;
    if (!P || art === 'water') continue;
    for (let i = 0; i < P.length; i += 9) {
      const p = [0, 3, 6].map((e) => [P[i + e], P[i + e + 1], P[i + e + 2]]);
      const [u, w] = [sub(p[1], p[0]), sub(p[2], p[0])];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n);
      if (l < 1e-7) continue;
      const [lo, hi] = [Math.min, Math.max].map((f) => ACHSEN.map((k) => f(p[0][k], p[1][k], p[2][k])));
      tris.push({ p, u, w, n: n.map((v) => v / l), a: l / 2, lo, hi, art, ecke: i / 3, wer: geo.userData?.aufrufe?.[i / 9] ?? art });
    }
  }
  const von = ACHSEN.map((k) => tris.reduce((m, t) => Math.min(m, t.lo[k]), Infinity) - 0.01);
  const bis = ACHSEN.map((k) => tris.reduce((m, t) => Math.max(m, t.hi[k]), -Infinity) + 0.01);
  const zahl = ACHSEN.map((k) => Math.max(1, Math.ceil((bis[k] - von[k]) / Z)));
  const raster = Array.from({ length: tris.length ? zahl[0] * zahl[1] * zahl[2] : 0 }, () => []);
  const zelle = (v, k) => Math.max(0, Math.min(zahl[k] - 1, Math.floor((v - von[k]) / Z)));
  for (const t of tris) {
    const [a, e] = [t.lo, t.hi].map((q) => q.map(zelle));
    for (let i = a[0]; i <= e[0]; i++) for (let j = a[1]; j <= e[1]; j++) for (let k = a[2]; k <= e[2]; k++) raster[(i * zahl[1] + j) * zahl[2] + k].push(t);
  }
  const strahl = (o, r, weit, nimm = null) => {
    // bis der Strahl den Kasten um alles erreicht, und bis er ihn verlässt
    let [s0, s1] = [0, weit];
    for (const k of ACHSEN) {
      if (Math.abs(r[k]) < 1e-9) { if (o[k] < von[k] || o[k] > bis[k]) return null; continue; }
      const [a, b] = [(von[k] - o[k]) / r[k], (bis[k] - o[k]) / r[k]];
      [s0, s1] = [Math.max(s0, Math.min(a, b)), Math.min(s1, Math.max(a, b))];
    }
    if (!raster.length || s0 > s1) return null;
    const c = ACHSEN.map((k) => zelle(o[k] + r[k] * s0, k));
    const schritt = r.map(Math.sign);
    const naechste = ACHSEN.map((k) => (Math.abs(r[k]) < 1e-9 ? Infinity : (von[k] + (c[k] + (r[k] > 0 ? 1 : 0)) * Z - o[k]) / r[k]));
    let best = null;
    for (;;) {
      const k = naechste[0] < naechste[1] ? (naechste[0] < naechste[2] ? 0 : 2) : naechste[1] < naechste[2] ? 1 : 2;
      for (const t of raster[(c[0] * zahl[1] + c[1]) * zahl[2] + c[2]]) {
        const d = dot(t.n, r);
        if (Math.abs(d) < 1e-7) continue;
        const s = dot(sub(t.p[0], o), t.n) / d;
        if (s < 0.001 || s > weit || (best && s >= best.s) || (nimm && !nimm(t, d < 0)) || !drin(t, plus(o, r, s), 1e-6)) continue;
        best = { t, s, vorn: d < 0 };
      }
      if ((best && best.s <= naechste[k]) || naechste[k] > s1) return best;
      c[k] += schritt[k];
      if (c[k] < 0 || c[k] >= zahl[k]) return best;
      naechste[k] += Z / Math.abs(r[k]);
    }
  };
  /** Alle Dreiecke, deren Rasterzellen höchstens d von q entfernt sind (ein paar zu viel). */
  const umkreis = (q, d) => {
    const aus = new Set();
    const [a, e] = [q.map((v, k) => zelle(v - d, k)), q.map((v, k) => zelle(v + d, k))];
    for (let i = a[0]; i <= e[0]; i++) for (let j = a[1]; j <= e[1]; j++) for (let k = a[2]; k <= e[2]; k++) for (const t of raster[(i * zahl[1] + j) * zahl[2] + k]) aus.add(t);
    return aus;
  };
  return { tris, strahl, umkreis };
}

/** Zusammenhängende Teile eines Netzes (gemeinsame Ecken, selbes Material): [[Dreieck, …], …]. */
function teile(tris) {
  const wurzel = tris.map((_, i) => i);
  const finde = (i) => { while (wurzel[i] !== i) i = wurzel[i] = wurzel[wurzel[i]]; return i; };
  const ecken = new Map();
  tris.forEach((t, i) => {
    for (const p of t.p) {
      const k = t.art + p.map((v) => Math.round(v * 1000)).join();
      if (ecken.has(k)) wurzel[finde(i)] = finde(ecken.get(k)); else ecken.set(k, i);
    }
  });
  return [...Map.groupBy(tris, (_, i) => finde(i)).values()];
}

/**
 * Die Fenster: [{ n, lo, hi, m, tris, m2, wer }]. bereiche: je Fenster die Ecken [von, bis) im glänzenden Netz (dorfbau.js scheiben). Ohne sie gilt alles
 * Glänzende, das zusammenhängt, aus demselben Aufruf kommt und in dieselbe Richtung schaut, auch Türblätter, Läden und Schallluken.
 */
export function scheiben({ tris }, bereiche = null) {
  const aus = [];
  const neu = (t, wer) => { aus.push({ n: t.n, lo: [...t.lo], hi: [...t.hi], tris: [], m2: 0, wer }); return aus.at(-1); };
  const dazu = (z, t) => {
    for (const k of ACHSEN) [z.lo[k], z.hi[k]] = [Math.min(z.lo[k], t.lo[k]), Math.max(z.hi[k], t.hi[k])];
    z.tris.push(t);
    z.m2 += t.a;
  };
  const glanz = tris.filter((t) => t.art === 'gloss' && Math.abs(t.n[1]) < 0.3);
  if (bereiche) {
    for (const [von, bis] of bereiche) {
      let z = null;
      for (const t of glanz) if (t.ecke >= von && t.ecke < bis) dazu(z ??= neu(t, t.wer), t);
    }
  } else {
    for (const t of glanz) {
      const wer = t.wer.split(' < ').slice(1, 3).join(' < ');
      dazu(aus.find((e) => e.wer === wer && dot(e.n, t.n) > 0.98 && ACHSEN.every((k) => (t.lo[k] + t.hi[k]) / 2 > e.lo[k] - 0.3 && (t.lo[k] + t.hi[k]) / 2 < e.hi[k] + 0.3)) ?? neu(t, wer), t);
    }
  }
  for (const z of aus) z.m = ACHSEN.map((k) => (z.lo[k] + z.hi[k]) / 2);
  return aus;
}

/** Stellen auf einem Dreieck, höchstens alle rund d Meter: [Punkt, Gewicht (m²)]. */
function stellen(t, d, hoechstens = 6) {
  const k = Math.max(1, Math.min(hoechstens, Math.ceil(Math.sqrt(t.a) / d)));
  const aus = [];
  for (let i = 0; i < k; i++) for (let j = 0; j < k - i; j++) {
    const [x, y] = [(i + 1 / 3) / k, (j + 1 / 3) / k];
    aus.push([ACHSEN.map((e) => t.p[0][e] + t.u[e] * x + t.w[e] * y), t.a / ((k * (k + 1)) / 2)]);
  }
  return aus;
}

/**
 * Fenster, die zum Teil in einem anderen Bauteil desselben Hauses stecken, im Seitenflügel, in der Garage, in der Hofmauer: Geradeaus vor ihnen kommt
 * zuerst dessen Rückseite. [{ teil (Anteil), m2, m, hinter }]. Ganz verdeckte zählen nicht, die hat niemand je gesehen.
 */
export function halbZugebaut(n, { bereiche, ab = 0.3, von = 0.08, bis = 0.97 } = {}) {
  const aus = [];
  for (const z of scheiben(n, bereiche)) {
    if (z.m2 < ab) continue;
    const wer = new Map();
    let zu = 0;
    for (const t of z.tris) for (const [q, m2] of stellen(t, 0.12)) {
      const f = n.strahl(plus(q, z.n, 0.05), z.n, 30, (e) => e.art !== 'gloss');
      if (!f || f.vorn) continue;
      zu += m2;
      const w = f.t.wer.split(' < ').slice(0, 3).join(' < ');
      wer.set(w, (wer.get(w) ?? 0) + m2);
    }
    const teil = zu / z.m2;
    if (teil >= von && teil < bis) aus.push({ teil, m2: z.m2, m: z.m, hinter: [...wer].sort((p, q) => q[1] - p[1])[0][0] });
  }
  return aus;
}

/**
 * Fenster, die das eigene Dach verdeckt: [{ frei (Anteil), breit, hoch, m }]. Das Auge sitzt 1,3 m hoch im Auto, 9 und 16 m vor der Wand, geradeaus
 * und schräg; der beste Blick zählt. wand: Auch Wände verdecken, sonst nur das Dach.
 */
export function unterTraufe(n, { bereiche, grenze = 0.6, wand = false } = {}) {
  const aus = [];
  for (const z of scheiben(n, bereiche)) {
    const [breit, hoch] = [Math.hypot(z.hi[0] - z.lo[0], z.hi[2] - z.lo[2]), z.hi[1] - z.lo[1]];
    if (breit < 0.45 || hoch < 0.45 || breit > 4 || hoch > 4) continue;
    const quer = [z.n[2], 0, -z.n[0]];
    let best = 0;
    for (const [d, s] of [[9, 0], [16, 0], [9, 7], [9, -7], [16, 9], [16, -9]]) {
      if (best >= grenze) break;
      const auge = [z.m[0] + z.n[0] * d + quer[0] * s, 1.3, z.m[2] + z.n[2] * d + quer[2] * s];
      let frei = 0;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
        const q = plus(plus(z.m, quer, ((i + 0.5) / 4 - 0.5) * breit * 0.94), z.n, 0.03);
        q[1] = z.lo[1] + (hoch * (j + 0.5)) / 6;
        const r = sub(auge, q);
        const l = Math.hypot(...r);
        if (!n.strahl(q, r.map((v) => v / l), l, (t, vorn) => !vorn && (wand ? t.art !== 'gloss' : t.art === 'roof'))) frei++;
      }
      best = Math.max(best, frei / 24);
    }
    if (best < grenze) aus.push({ frei: best, breit, hoch, m: z.m });
  }
  return aus;
}

/**
 * Freie Breite (m) vor einer Tür oder einem Tor, eingang: [art, x, z, nx, nz, breit] (dorfbau.js eingaenge). Auf Brust- bis Kopfhöhe darf bis 2,4 m
 * davor nichts stehen, kein Pfosten, kein Geländer und kein Schornstein.
 */
export function wegfrei({ strahl }, [, x, z, nx, nz, breit]) {
  const spalten = Math.max(8, Math.round(breit / 0.1));
  let [best, lauf] = [0, 0];
  for (let i = 0; i < spalten; i++) {
    const a = ((i + 0.5) / spalten - 0.5) * breit;
    const zu = [1, 1.35, 1.7].some((y) => strahl([x + nz * a + nx * 0.15, y, z - nx * a + nz * 0.15], [nx, 0, nz], 2.25));
    lauf = zu ? 0 : lauf + breit / spalten;
    best = Math.max(best, lauf);
  }
  return best;
}

/**
 * Was am Boden steht (Pfosten, Eckbretter, Mauern, Torrahmen) und dessen Kopf 2 bis 150 mm aus einem Dach schaut: [{ mm, m, wer }]. Ein Schornstein,
 * eine Gaube und ein Turm ragen weiter heraus, sie gehören dorthin.
 */
export function ragtHeraus({ tris, strahl }) {
  const daecher = tris.filter((t) => t.n[1] > 0.25 && t.a > 0.8 && t.hi[1] > 1.8); // (darunter sind es Stufen und Sockel)
  const aus = [];
  for (const teil of teile(tris)) {
    const [lo, hi] = [ACHSEN.map((k) => Math.min(...teil.map((t) => t.lo[k]))), ACHSEN.map((k) => Math.max(...teil.map((t) => t.hi[k])))];
    if (lo[1] > 1.5) continue;
    const eigen = new Set(teil);
    let fund = null;
    for (const d of daecher) {
      if (eigen.has(d) || ACHSEN.some((k) => d.lo[k] > hi[k] || d.hi[k] < lo[k])) continue;
      let [mm, tief, q, wer] = [0, 1, null, ''];
      for (const t of teil) {
        const h = t.p.map((v) => dot(sub(v, d.p[0]), d.n));
        if (Math.max(...h) < 0.002) { tief = Math.min(tief, ...h); continue; }
        for (let i = 0; i < 3; i++) {
          const kante = sub(t.p[(i + 1) % 3], t.p[i]);
          const n = Math.max(1, Math.ceil(Math.hypot(...kante) / 0.06));
          for (let j = 0; j <= n; j++) {
            const o = plus(t.p[i], kante, j / n);
            if (!drin(d, o, -0.002)) continue;
            const ho = dot(sub(o, d.p[0]), d.n) * 1000;
            tief = Math.min(tief, ho / 1000);
            if (ho > mm) [mm, q, wer] = [ho, o, t.wer];
          }
        }
      }
      if (mm < 2 || mm > 150 || tief > -0.02 || mm < (fund?.mm ?? 0)) continue;
      const r = [d.n[0], Math.max(d.n[1], 0.3), d.n[2]];
      const l = Math.hypot(...r);
      if (!strahl(plus(q, d.n, 0.001), r.map((v) => v / l), 6)) fund = { mm, m: q, wer: wer.split(' < ').slice(0, 2).join(' < ') };
    }
    if (fund) aus.push(fund);
  }
  return aus;
}

/**
 * Dächer, die nur ein Blatt ohne Dicke sind: [{ laenge (m freie Kante), m, wer }] je Aufruf. Ober- und Unterseite liegen aufeinander, und an der
 * Kante steht kein Stirnbrett. Liegt das Auge in der Ebene des Blatts, ist es weg. Streifen, die auf einem anderen Dach liegen, zählen nicht.
 */
export function blattdach({ tris, strahl, umkreis }, ab = 1.5) {
  const schluessel = (a, b) => [a, b].map((p) => p.map((v) => Math.round(v * 200)).join()).sort().join('|');
  const nutzung = new Map();
  const kanten = (t) => [0, 1, 2].map((i) => [t.p[i], t.p[(i + 1) % 3]]);
  for (const t of tris) if (t.n[1] > 0.02) for (const [a, b] of kanten(t)) nutzung.set(schluessel(a, b), (nutzung.get(schluessel(a, b)) ?? 0) + 1);
  const aus = new Map();
  for (const t of tris) {
    if (t.n[1] < 0.12 || t.n[1] > 0.999 || t.a < 0.05) continue;
    const mitte = ACHSEN.map((k) => (t.p[0][k] + t.p[1][k] + t.p[2][k]) / 3);
    const runter = t.n.map((v) => -v);
    if (!strahl(plus(mitte, t.n, 0.002), runter, 0.017, (e) => dot(e.n, t.n) < -0.97)) continue;
    if (strahl(plus(mitte, t.n, -0.005), runter, 0.35, (e) => dot(e.n, t.n) > 0.97)) continue;
    for (const [a, b] of kanten(t)) {
      const k = sub(b, a);
      const l = Math.hypot(...k);
      if (l < 0.4 || nutzung.get(schluessel(a, b)) > 1) continue;
      let frei = 0;
      for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const q = plus(a, k, f);
        let zu = false;
        for (const e of umkreis(q, 0.03)) {
          const d = dot(sub(q, e.p[0]), e.n);
          if (e.a > 0.01 && Math.abs(d) < 0.03 && Math.abs(dot(e.n, t.n)) < 0.94 && drin(e, plus(q, e.n, -d), 0.001)) { zu = true; break; }
        }
        if (!zu) frei++;
      }
      if (!frei) continue;
      const wer = t.wer.split(' < ').slice(0, 2).join(' < ');
      const z = aus.get(wer) ?? { laenge: 0, m: plus(a, k, 0.5), wer };
      z.laenge += (l * frei) / 5;
      aus.set(wer, z);
    }
  }
  return [...aus.values()].filter((z) => z.laenge >= ab);
}

// Erdgeschoss: Kommt man durch die Türen, und stehen die Wände auf dem Boden?
//
// Ein Sockel ist ein Kasten rund ums Haus und steht ein Stück vor der Wand. Die Tür liegt in der Wand: Ohne Lücke im Sockel verschwindet ihr Fuß
// dahinter, und wer davorsteht, sieht ein Tor, durch das niemand kommt. Umgekehrt schwebt ein Anbau, unter dem der Sockel fehlt.
// Der Baustein merkt sich je Dreieck, welcher Zeichenaufruf es gezeichnet hat (merken in versteckt.mjs).

const [BREIT, HOCH, FUSS] = [[0.7, 3.6], [1.9, 8], 1.3]; // m: So groß ist eine Tür oder ein Tor, so hoch liegt höchstens die Schwelle
const [NAH, GANG] = [0.3, 2.6]; // m vor der Tür: So weit steht ein Sockel höchstens vor, so weit muss der Weg frei sein
const RAND = 0.35; // m: Was breiter über die Tür hinausragt, gehört nicht zu ihr
const [REIHE, SPALTE] = [0.05, 0.05];
const TUERFARBEN = [[0x4f, 0x8a, 0x8b], [0x3f, 0x6f, 0xa8]]; // Haustüren in Petrol und Blau, die übrigen erkennt man am Holz

const srgb = (v) => 255 * (12.92 * v <= 0.04045 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
/** Sieht diese Farbe nach einer Tür aus? Holz, Dunkel und Rotbraun, kein Glas und kein heller Rahmen. */
function tuerfarbe(rgb) {
  const [r, g, b] = rgb.map(srgb);
  const hell = Math.max(r, g, b);
  return (hell < 150 && r >= b - 6) || (r > b + 40 && hell < 200) || TUERFARBEN.some((t) => [r, g, b].every((v, i) => Math.abs(v - t[i]) < 4));
}

/** Alle Dreiecke eines Bausteins: Ecken, Normale, Aufruf und Farbe. */
function dreiecke(geos) {
  const aus = [];
  for (const [art, geo] of Object.entries(geos)) {
    const P = geo?.attributes?.position?.array;
    if (!P) continue;
    const C = geo.attributes.color?.array;
    for (let i = 0; i < P.length; i += 9) {
      const p = [0, 3, 6].map((e) => [P[i + e], P[i + e + 1], P[i + e + 2]]);
      const [u, v] = [1, 2].map((k) => p[k].map((q, j) => q - p[0][j]));
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n);
      if (l < 1e-9) continue;
      const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => f(p[0][k], p[1][k], p[2][k])));
      aus.push({ p, n: n.map((q) => q / l), a: l / 2, lo, hi, art, ruf: geo.userData?.rufe?.[i / 9] ?? 0, wer: geo.userData?.aufrufe?.[i / 9] ?? art, farbe: C ? [C[i], C[i + 1], C[i + 2]] : null });
    }
  }
  return aus;
}

/** Senkrechte Flächen, je Aufruf und Ebene: Richtung w, Lage s, quer von t0 bis t1, hoch von y0 bis y1. */
function flaechen(alle) {
  const nach = new Map();
  for (const d of alle) {
    if (Math.abs(d.n[1]) > 0.05 || d.art === 'water') continue;
    const w = Math.atan2(d.n[0], d.n[2]);
    const s = d.p[0][0] * d.n[0] + d.p[0][2] * d.n[2];
    const key = `${d.ruf}|${((Math.round((w * 120) / Math.PI) % 240) + 240) % 240}|${Math.round(s * 40)}`;
    let f = nach.get(key);
    if (!f) nach.set(key, f = { ruf: d.ruf, wer: d.wer, art: d.art, farbe: d.farbe, w, s: 0, a: 0, tri: [] });
    f.tri.push(d);
    f.a += d.a;
    f.s += s * d.a;
  }
  return [...nach.values()].map((f) => {
    const [quer, vor] = [[Math.cos(f.w), -Math.sin(f.w)], [Math.sin(f.w), Math.cos(f.w)]];
    const ecken = f.tri.flatMap((d) => d.p.map(([x, y, z]) => [x * quer[0] + z * quer[1], y]));
    const [t, y] = [0, 1].map((k) => ecken.map((e) => e[k]));
    return { ...f, s: f.s / f.a, quer, vor, t0: Math.min(...t), t1: Math.max(...t), y0: Math.min(...y), y1: Math.max(...y) };
  });
}

/** Liegt (x, y) in der Projektion der Ecken q? Dann die drei Gewichte, sonst null. */
function drin(q, x, y) {
  const d = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]);
  if (Math.abs(d) < 1e-9) return null;
  const u = ((q[1][0] - x) * (q[2][1] - y) - (q[1][1] - y) * (q[2][0] - x)) / d;
  const v = ((q[2][0] - x) * (q[0][1] - y) - (q[2][1] - y) * (q[0][0] - x)) / d;
  return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 ? [u, v, 1 - u - v] : null;
}

/**
 * Türen und Tore, durch die man nicht kommt: [{ was: 'Fuß' | 'Balken' | 'Pfosten', wer, breit, y0, hoch }]. Fuß: Unten steht etwas Breiteres davor, der
 * Sockel. Balken: Quer über die Tür läuft etwas. Pfosten (nur mit gang): Auf dem Weg zur Tür bleibt keine 55 cm breite Lücke.
 */
export function versperrt(geos, { gang = false } = {}) {
  const alle = dreiecke(geos);
  const rufe = Map.groupBy(alle, (d) => d.ruf);
  const aus = [];
  const senkrecht = flaechen(alle);
  const seiten = Map.groupBy(senkrecht, (f) => f.ruf);
  for (const f of senkrecht) {
    const [b, h] = [f.t1 - f.t0, f.y1 - f.y0];
    if (seiten.get(f.ruf).length > 6) continue; // (ein runder oder achteckiger Turm)
    if (b < BREIT[0] || b > BREIT[1] || h < HOCH[0] || h > HOCH[1] || f.y0 > FUSS || f.a < 0.6 * b * h || !f.farbe || !tuerfarbe(f.farbe)) continue;
    const [nx, ny] = [Math.max(6, Math.round(b / SPALTE)), Math.round(h / REIHE)];
    const zu = new Uint8Array(nx * ny); // 1: etwas Breiteres steht dicht davor
    const weg = new Uint8Array(nx); // 1: auf Körperhöhe steht dort etwas im Weg
    const spannen = new Map();
    const breiter = (ruf) => {
      if (!spannen.has(ruf)) {
        const t = rufe.get(ruf).flatMap((d) => d.p.map(([x, , z]) => x * f.quer[0] + z * f.quer[1]));
        spannen.set(ruf, Math.min(...t) < f.t0 - RAND || Math.max(...t) > f.t1 + RAND);
      }
      return spannen.get(ruf);
    };
    for (const d of alle) {
      if (d.ruf === f.ruf || d.lo[1] > f.y1 || d.hi[1] < f.y0) continue;
      const q = d.p.map(([x, y, z]) => [x * f.quer[0] + z * f.quer[1], y, x * f.vor[0] + z * f.vor[1] - f.s]);
      const [tief, fern] = [Math.min(q[0][2], q[1][2], q[2][2]), Math.max(q[0][2], q[1][2], q[2][2])];
      const [l, r] = [Math.min(q[0][0], q[1][0], q[2][0]), Math.max(q[0][0], q[1][0], q[2][0])];
      if (fern < 0.0005 || tief > (gang ? GANG : NAH) || r < f.t0 || l > f.t1) continue;
      const wand = tief < NAH && breiter(d.ruf);
      if (!wand && !(gang && fern > NAH)) continue;
      for (let i = Math.max(0, Math.floor(((l - f.t0) / b) * nx)); i < Math.min(nx, Math.ceil(((r - f.t0) / b) * nx)); i++) {
        for (let j = Math.max(0, Math.floor(((d.lo[1] - f.y0) / h) * ny)); j < Math.min(ny, Math.ceil(((d.hi[1] - f.y0) / h) * ny)); j++) {
          const g = drin(q, f.t0 + ((i + 0.5) / nx) * b, f.y0 + ((j + 0.5) / ny) * h);
          if (!g) continue;
          const z = g[0] * q[0][2] + g[1] * q[1][2] + g[2] * q[2][2];
          if (z < 0.0005) continue;
          if (z < NAH && wand) zu[j * nx + i] = 1;
          else if (z >= NAH && z < GANG && j * REIHE > 0.3 && j * REIHE < 1.75) weg[i] = 1;
        }
      }
    }
    const reihe = Array.from({ length: ny }, (_, j) => zu.subarray(j * nx, (j + 1) * nx).reduce((s, v) => s + v, 0) / nx > 0.8);
    const offen = reihe.filter((v) => !v).length * REIHE;
    if (offen < 1.2) continue; // (ganz verdeckt: keine Tür, die jemand sieht)
    const fuss = reihe.indexOf(false) * REIHE;
    const balken = reihe.findIndex((v, j) => v && j * REIHE > fuss + 0.3);
    const oben = balken < 0 ? 0 : reihe.slice(balken).filter((v) => !v).length * REIHE;
    let [luecke, lauf] = [0, 0];
    for (const v of weg) luecke = Math.max(luecke, lauf = v ? 0 : lauf + b / nx);
    const fund = { wer: f.wer, breit: b, y0: f.y0, w: f.w, ort: [0, 1].map((k) => f.quer[k] * (f.t0 + b / 2) + f.vor[k] * f.s) };
    if (fuss >= 0.25) aus.push({ was: 'Fuß', hoch: fuss, ...fund });
    if (balken >= 0 && balken * REIHE < 2.4 && oben > 0.3) aus.push({ was: 'Balken', hoch: balken * REIHE, ...fund });
    if (gang && luecke < Math.min(0.55, 0.6 * b)) aus.push({ was: 'Pfosten', hoch: luecke, ...fund });
  }
  return aus;
}

/** Wände, die über dem Boden enden, ohne dass etwas darunter steht: [{ wer, y0, breit }] (so weit ist es offen). */
export function schwebendeWaende(geos) {
  const alle = dreiecke(geos);
  const unten = alle.filter((d) => d.lo[1] < 0.7);
  const aus = [];
  for (const f of flaechen(alle)) {
    const b = f.t1 - f.t0;
    if (f.y0 < 0.08 || f.y0 > 0.6 || b < 0.8 || f.y1 - f.y0 < 1.3 || f.a < 1) continue;
    const n = Math.min(24, Math.max(3, Math.round(b / 0.4)));
    let offen = 0;
    for (let i = 0; i < n; i++) {
      const t = f.t0 + ((i + 0.5) / n) * b;
      if (!f.tri.some((d) => drin(d.p.map(([x, y, z]) => [x * f.quer[0] + z * f.quer[1], y]), t, f.y0 + 0.03))) continue;
      // waagerecht von vorn unter der Wand hindurch: Steht bis 40 cm hinter ihr etwas?
      const y = f.y0 * 0.55;
      const steht = unten.some((d) => {
        if (d.lo[1] > y || d.hi[1] < y || Math.abs(d.n[0] * f.vor[0] + d.n[2] * f.vor[1]) < 1e-6) return false;
        const q = d.p.map(([x, h, z]) => [x * f.quer[0] + z * f.quer[1], h, x * f.vor[0] + z * f.vor[1] - f.s]);
        const g = drin(q, t, y);
        const z = g && g[0] * q[0][2] + g[1] * q[1][2] + g[2] * q[2][2];
        return g !== null && z > -0.4 && z < 2.5;
      }) || [0.04, -0.04].some((vor) => { // oder endet sie auf einer Platte oder im Hang?
        const [px, pz] = [0, 1].map((k) => t * f.quer[k] + (f.s + vor) * f.vor[k]);
        return unten.some((d) => {
          if (d.n[1] < 0.3 || d.lo[0] > px || d.hi[0] < px || d.lo[2] > pz || d.hi[2] < pz) return false;
          const g = drin(d.p.map(([x, , z]) => [x, z]), px, pz);
          const h = g && g[0] * d.p[0][1] + g[1] * d.p[1][1] + g[2] * d.p[2][1];
          return g !== null && h > f.y0 - 0.08 && h < f.y0 + 0.4;
        });
      });
      if (!steht) offen++;
    }
    if (offen) aus.push({ wer: f.wer, y0: f.y0, breit: (offen / n) * b, w: f.w, ort: [0, 1].map((k) => f.quer[k] * (f.t0 + b / 2) + f.vor[k] * f.s) });
  }
  return aus;
}

import { mulberry32 } from '../util.js';

// Durchgehende Farbflächen von einigen Zentimetern bis zu mehreren Metern. Die Ränder
// greifen auf die erste Zeile/Spalte zurück. Nur beim Erzeugen der vorhandenen Textur.
export function farbfeld(w, h, nx, ny, seed) {
  const rnd = mulberry32(seed);
  const werte = Float32Array.from({ length: nx * ny }, () => rnd() * 2 - 1);
  const glatt = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const u = x * nx / w, v = y * ny / h;
    const i = Math.floor(u), j = Math.floor(v);
    const sx = glatt(u - i), sy = glatt(v - j);
    const a = (j % ny) * nx, b = ((j + 1) % ny) * nx;
    const l = i % nx, r = (i + 1) % nx;
    return (werte[a + l] * (1 - sx) + werte[a + r] * sx) * (1 - sy)
      + (werte[b + l] * (1 - sx) + werte[b + r] * sx) * sy;
  };
}

// Die Wolkenkarte trägt in Rot unverändert die Wolkenschatten und in Grün die
// Körnung der Modelle. So bekommt die Oberfläche dieselbe Filterung und dieselben
// Mip-Stufen. Es gibt keine zusätzliche Materialgruppe und keinen Texturwechsel.
export function mitStruktur(wolken, n) {
  const d = new Uint8ClampedArray(n * n * 2);
  const gross = farbfeld(n, n, 8, 8, 49);
  const klein = farbfeld(n, n, 32, 32, 147);
  const fein = farbfeld(n, n, 115, 115, 118);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      d[i * 2] = wolken[i];
      d[i * 2 + 1] = 128 + 37 * gross(x, y) + 52 * klein(x, y) + 35 * fein(x, y);
    }
  }
  // Kleine überlappende Laubtupfen. Helle Kuppe oben, tieferliegende Blätter im Schatten.
  const rnd = mulberry32(512);
  for (let i = 0; i < n * n / 30; i++) {
    const x = Math.floor(rnd() * n), y = Math.floor(rnd() * n);
    const r = 2 + rnd() * 3, m = Math.ceil(r);
    const licht = (rnd() - 0.5) * 55;
    for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) {
      const q = 1 - (k * k + j * j) / (r * r);
      if (q <= 0) continue;
      const at = ((y + j + n) % n) * n + (x + k + n) % n;
      d[at * 2 + 1] += Math.min(q * 3, 1) * (licht + 64 * j / r);
    }
  }
  return new Uint8Array(d.buffer);
}

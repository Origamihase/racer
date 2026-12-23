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

// Die Wolkenkarte trägt in Rot unverändert die Wolkenschatten, in Grün die Körnung der Modelle, in Blau Blätter und in
// Alpha Zweige mit Nadeln. So bekommt die Oberfläche dieselbe Filterung und dieselben Mip-Stufen. Es gibt keine
// zusätzliche Materialgruppe und keinen Texturwechsel.
export function mitStruktur(wolken, n) {
  const d = new Uint8ClampedArray(n * n * 4);
  const gross = farbfeld(n, n, 8, 8, 49);
  const klein = farbfeld(n, n, 32, 32, 147);
  const fein = farbfeld(n, n, 115, 115, 118);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      d[i * 4] = wolken[i];
      d[i * 4 + 1] = 128 + 37 * gross(x, y) + 52 * klein(x, y) + 35 * fein(x, y);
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
      d[at * 4 + 1] += Math.min(q * 3, 1) * (licht + 64 * j / r);
    }
  }
  laubdach(d, 2, n, BLATT);
  laubdach(d, 3, n, NADEL);
  return new Uint8Array(d.buffer);
}

/**
 * Laub von nahem (22.12.2026 „Grafik weiter verbessern“, Teil 17): Blätter und Zweige mit Nadeln, dicht übereinander wie
 * Dachziegel. Jedes hängt mit der Spitze nach unten (zur ersten Zeile des Bilds) und deckt zu, was unter ihm liegt.
 * zeilen, spalten: so viele hängen übereinander und nebeneinander · lang: Länge in Bildpunkten von 512 · breit: halbe Breite,
 * Anteil der Länge · schief: so weit (Bogenmaß) hängt eines höchstens schräg · bunt: Unterschied von einem zum nächsten ·
 * fleck: von einer Stelle der Krone zur nächsten (das ist, was man aus der Ferne noch sieht) · umriss: halbe Breite (0 … 1)
 * vom Stiel (t = 0) bis zur Spitze · ton: Helligkeit an der Stelle t längs und s quer (rand: s am Umriss)
 */
const BLATT = {
  seed: 91, zeilen: 40, spalten: 34, lang: 30, breit: 0.27, schief: 1.35, bunt: 0.12, fleck: 0.12,
  umriss: (t) => Math.sin(Math.PI * t ** 0.8) ** 0.8,
  // zur Spitze heller, eine Hälfte im Licht, dunkle Mittelrippe, dunkler Rand
  ton: (t, s, rand) => 0.36 * t + (s > 0 ? 0.07 : -0.05) - 0.11 * (1 - t) * rippe(s / 0.16) - 0.1 * (s / rand) ** 4,
};
const NADEL = {
  seed: 92, zeilen: 26, spalten: 34, lang: 54, breit: 0.17, schief: 0.8, bunt: 0.12, fleck: 0.1,
  umriss: (t) => Math.sin(Math.PI * t ** 0.7) ** 0.7 * (1 - 0.25 * t),
  // Nadeln schräg nach vorn zu beiden Seiten des dunklen Zweigs
  ton: (t, s) => 0.32 * t - 0.24 * Math.abs(2 * bruch((t - 0.19 * Math.abs(s)) / 0.085) - 1) - 0.13 * rippe(s / 0.2),
};
const bruch = (x) => x - Math.floor(x);
const rippe = (x) => Math.max(0, 1 - x * x) ** 2;
const SAUM = 2.2; // so breit (Bildpunkte) ist der Schatten eines Blatts auf dem, was unter ihm liegt
function laubdach(d, kanal, n, { seed, zeilen, spalten, lang, breit, schief, bunt, fleck, umriss, ton }) {
  const rnd = mulberry32(seed);
  const feld = farbfeld(n, n, 9, 9, seed + 100);
  // Ein Blatt als Tafel, längs × quer, zwei Werte je Bildpunkt: Die Formeln für jeden Bildpunkt jedes Blatts zu rechnen
  // dauert beim Laden doppelt so lang
  const L = 2 * lang;
  const Q = Math.ceil(4 * lang * breit);
  const breite = Float32Array.from({ length: L + 1 }, (_, i) => Math.max(umriss(Math.min(i + 0.5, L) / L), 0));
  const tafel = Float32Array.from({ length: L * Q }, (_, i) => {
    const t = (Math.floor(i / Q) + 0.5) / L;
    const s = (2 * ((i % Q) + 0.5)) / Q - 1;
    return ton(t, s, breite[Math.floor(i / Q)]);
  });
  const w = new Float32Array(n * n).fill(-0.3); // zwischen den Blättern sieht man ins Dunkle
  // (in zufälliger Reihenfolge, sonst läge jede Zeile sichtbar auf der nächsten)
  const folge = Array.from({ length: zeilen * spalten }, (_, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]);
  for (const [, i] of folge) {
    const zeile = Math.floor(i / spalten);
    const cx = Math.floor(((i % spalten) + 0.5 * (zeile % 2) + 0.9 * rnd()) * (n / spalten)) % n;
    const cy = Math.floor((zeile + 0.9 * rnd()) * (n / zeilen)) % n;
    const l = (lang * n / 512) * (0.82 + 0.36 * rnd());
    const b = l * breit * (0.85 + 0.3 * rnd());
    const a = (rnd() + rnd() - 1) * schief;
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    const eigen = bunt * (2 * rnd() - 1) + fleck * feld(cx, cy);
    const mx = Math.ceil(Math.abs(dx) * l * 0.55 + Math.abs(dy) * b + 2);
    const my = Math.ceil(Math.abs(dy) * l * 0.55 + Math.abs(dx) * b + 2);
    const bis = b + SAUM;
    for (let q = -my; q <= my; q++) {
      const reihe = ((cy + q + n) % n) * n;
      // (dy ist immer negativ: Kein Blatt hängt nach oben)
      const ende = Math.min(mx, Math.floor((q * dx - bis) / dy));
      for (let p = Math.max(-mx, Math.ceil((q * dx + bis) / dy)); p <= ende; p++) {
        const t = (p * dx + q * dy) / l + 0.5;
        if (t <= 0 || t > 1 + SAUM / l) continue;
        const s = (q * dx - p * dy) / b;
        const quer = Math.abs(s);
        const k = t < 1 ? Math.floor(t * L) : L;
        const at = reihe + ((cx + p + n) % n);
        if (t < 1 && quer < breite[k]) w[at] = eigen + tafel[k * Q + Math.floor((s + 1) * 0.5 * Q)];
        else if (t > 0.15) {
          const weg = Math.max((quer - (t < 1 ? breite[k] : 0)) * b, (t - 1) * l);
          if (weg < SAUM) w[at] -= 0.16 * (1 - weg / SAUM);
        }
      }
    }
  }
  // Im Mittel genau die Hälfte: Sonst wären alle Kronen heller oder dunkler, als ihre Farbe sagt
  let mittel = 0;
  for (let i = 0; i < w.length; i++) mittel += w[i] / w.length;
  for (let i = 0; i < w.length; i++) d[i * 4 + kanal] = 127.5 + 255 * (w[i] - mittel);
}

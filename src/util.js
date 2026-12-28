// Kleine Helfer, die überall gebraucht werden.

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const chance = (p) => Math.random() < p;
export const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function weightedPick(items, weightFn) {
  let total = 0;
  for (const it of items) total += weightFn(it);
  let r = Math.random() * total;
  for (const it of items) {
    r -= weightFn(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

/**
 * Eine gemischte Kopie von arr (Fisher–Yates: jede Reihenfolge gleich wahrscheinlich, genau arr.length − 1 Zahlen aus
 * rnd). rnd: ein eigener Zufall, etwa der einer Folge – sonst Math.random. (Audit 9, Befund JM1, 16.12.2026: Der
 * Fanclub-Chor mischte mit sort(() => R() - 0.5); das ist kein Mischen, siehe eslint.config.js.)
 */
export function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const nfCache = new Map();
function nf(min, max) {
  const key = min + ':' + max;
  if (!nfCache.has(key)) {
    nfCache.set(key, new Intl.NumberFormat('de-DE', { minimumFractionDigits: min, maximumFractionDigits: max }));
  }
  return nfCache.get(key);
}

export const fmtNum = (v, digits = 0) => nf(digits, digits).format(v);
// geschütztes Leerzeichen: Betrag und € werden nie auf zwei Zeilen getrennt
export const fmtEuro = (v, digits = 0) => nf(digits, digits).format(v) + '\u00a0€';
export const fmtCent = (v) => nf(2, 2).format(v) + '\u00a0€';
/**
 * Ein Kontostand (Guthaben, Stream-Kasse): im Minus mit echtem Minuszeichen („−500,00 €“, nicht „-500,00 €“), nie
 * „−0,00 €“ für einen Rest unter einem halben Cent; kontoMinus: ob er so im Minus steht (dann in der Farbe der Abzüge).
 */
export const kontoMinus = (v) => v <= -0.005;
export const fmtKonto = (v) => (kontoMinus(v) ? '−' : '') + fmtCent(Math.abs(v) < 0.005 ? 0 : Math.abs(v));
/**
 * Guthaben wallet samt Kasse kasse des laufenden Streams, auf den Cent: so steht es im HUD, und danach richtet sich,
 * was im Stream Geld ausgibt (Kaugummiautomat, Mitleidskauf). (Audit 11 R10-G1, 19.12.2026: Ungerundet trug die Kasse
 * den Rest der Gleitkommazahlen – 1 + 2 + 13,37 € sind 16,369999… –, und bei „0,00 €“ im HUD hieß es am Automaten „Im
 * Minus“, bei genau dem Preis der Wette „Kein Kleingeld“.)
 */
export const kontoStand = (wallet, kasse) => Math.round(((wallet || 0) + kasse) * 100) / 100;
/** Geladene Energie: „71,3 kWh“ (eine Nachkommastelle, geschütztes Leerzeichen). */
export const fmtKwh = (v) => nf(1, 1).format(v) + '\u00a0kWh';

// Tacho: ganze km/h – die eine Rundung für den Mittelbildschirm und das HUD (das zeigt die Zahl des Bildschirms)
export const tachoKmh = (kmh) => Math.round(kmh);

export function fmtClock(minutesOfDay) {
  const m = Math.floor(minutesOfDay) % (24 * 60);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

/** Eine Spanne der Uhr (Sekunden) wie „47 min“ oder „2 h 05 min“ (Sendezeit der XXL-Welt). */
export function fmtSpan(seconds) {
  const m = Math.max(0, Math.floor(seconds / 60));
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min';
}

// Deterministischer Pseudo-Zufall (für reproduzierbare Szenerie-Muster)
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Führt fn aus, ohne dass dabei aus der Zufallsfolge des Spiels gezogen wird. three.js würfelt für die Kennung (UUID)
 * jeder Geometrie und jedes Puffers vier Zahlen aus Math.random; mit festem Keim (Prüfstände, Welt-Probe, Bilderbogen)
 * verliefe jede Fahrt anders, sobald der Aufbau der Welt ein Objekt mehr anlegt (tools/PRUEFEN.md „Zufall“). Für
 * Bauteile, die zu den bisherigen dazukommen und am Verlauf des Spiels nichts ändern sollen.
 */
const eigenerWurf = mulberry32(0x5eed);
/**
 * Merkt eine Funktion, die Math.random nur für einen Moment ersetzt und dabei nicht selbst würfelt (die eigene Folge
 * von ohneWurf, ein Zähler, der an den bisherigen Würfel weiterreicht), als keinen Würfel des Spiels: Die Rüttel-Probe
 * (tools/lib/ruettel.mjs) verschiebt nur Würfel. Sie verschob auch den Zähler in citycore.js (stumm), der dann K Würfe
 * mehr zählte, als der Bau zog, und die gestundeten Würfe zahlten das falsch zurück (stadttiefe-test, nächtliche
 * Rüttel-Probe seit Paket B9b rot). Im Spiel ändert die Marke nichts.
 */
export const KEIN_WUERFEL = Symbol.for('racer.keinWuerfel');
export function keinWuerfel(f) {
  f[KEIN_WUERFEL] = true;
  return f;
}
keinWuerfel(eigenerWurf);
export function ohneWurf(fn) {
  const wurf = Math.random;
  Math.random = eigenerWurf;
  try {
    return fn();
  } finally {
    Math.random = wurf;
  }
}

/**
 * Einen Generator, der eine lange Rechnung in Teilen macht (nach jedem yield darf das Bild weiterlaufen, xxl/raten.js),
 * am Stück zu Ende führen. Ergebnis: was er zurückgibt.
 */
export function amStueck(gen) {
  let r = gen.next();
  while (!r.done) r = gen.next();
  return r.value;
}

/**
 * Den Generator gen Teil für Teil weiterreichen, jeden Teil in huelle(fn) gerechnet (stumm, ohneWurf): Was die Hülle
 * umstellt, gilt nur, solange er rechnet, nicht für das Bild dazwischen. Bricht der Bau ab (raten.js lass), bricht auch gen
 * ab und räumt auf: Sonst blieb das Schilderblatt einer verworfenen Vorstadt für immer belegt (#600).
 */
export function* inHuelle(huelle, gen) {
  let r = huelle(() => gen.next());
  try {
    while (!r.done) {
      yield;
      r = huelle(() => gen.next());
    }
    return r.value;
  } finally {
    if (!r.done) huelle(() => gen.return?.());
  }
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Glatte 1D-Rauschfunktion (für Kurven, Wald-Dichte usw.)
export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const h = (n) => {
    const s = Math.sin((n + seed * 101.3) * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u) * 2 - 1;
}

export function fbm1(x, seed = 0) {
  return noise1(x, seed) * 0.6 + noise1(x * 2.13, seed + 7) * 0.3 + noise1(x * 4.7, seed + 13) * 0.1;
}

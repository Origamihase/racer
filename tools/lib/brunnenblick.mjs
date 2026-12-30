// Wie viel Wasser und wie viel Stein eines Brunnens man vom Wagen aus sieht (tools/brunnenwagen-test.mjs).
//
// Der Brunnen steht links der Fahrbahn und zeigt mit seiner Schauseite (+z) zum haltenden Wagen (heading in
// xxl/plan.js squareOf). Wer ankommt, sieht ihn deshalb erst schräg von links: aus 42 m Entfernung gut 60 Grad, aus 19 m
// etwa 50 Grad neben der Schauseite, erst beim Halt steht er ihr gegenüber.
import { squareOf } from '../../src/world/xxl/plan.js';
import { J } from '../../src/game/trip.js';

const N = 128; // Bildpunkte je Seite
const FELD = 0.62; // so breit ist das Bild (Tangens), ein Bildpunkt ist aus 19 m rund 9 cm groß
const ZIEL = 1.6; // auf diese Höhe schaut der Fahrer
const AUGE = 1.4;

/** Wo der Fahrer im Rahmen des Hauptbrunnens von p sitzt (+z: Schauseite), weit Meter vor dessen Mitte. */
export function vomWagen(p, weit) {
  const q = squareOf({ kind: 'stadt', place: p.i, spotS: 500 });
  const x = J.L0 - q.x;
  const [c, s] = [Math.cos(q.heading), Math.sin(q.heading)];
  return [x * c - weit * s, AUGE, x * s + weit * c];
}

/** Bildpunkte [Wasser, Stein über 0,3 m] der Bausteine g (kit.geo) vom Auge auge aus. */
export function sichtbar(g, auge) {
  const l = Math.hypot(auge[0], auge[1] - ZIEL, auge[2]);
  const vor = [-auge[0] / l, (ZIEL - auge[1]) / l, -auge[2] / l];
  const flach = Math.hypot(vor[0], vor[2]);
  const re = [-vor[2] / flach, 0, vor[0] / flach];
  const auf = [-re[2] * vor[1], re[2] * vor[0] - re[0] * vor[2], re[0] * vor[1]];
  const S = N / FELD;
  const tief = new Float32Array(N * N); // 1 / Entfernung
  const was = new Uint8Array(N * N); // 1 Stein, 2 Wasser, 3 Pflaster und Rasen
  for (const [name, geo] of Object.entries(g)) {
    const P = geo?.attributes?.position?.array;
    if (!P) continue;
    for (let i = 0; i < P.length; i += 9) {
      const e = [0, 3, 6].map((k) => {
        const d = [P[i + k] - auge[0], P[i + k + 1] - auge[1], P[i + k + 2] - auge[2]];
        const [x, y, z] = [re, auf, vor].map((a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]);
        return [N / 2 + (S * x) / z, N / 2 - (S * y) / z, 1 / z];
      });
      const A = (e[1][0] - e[0][0]) * (e[2][1] - e[0][1]) - (e[2][0] - e[0][0]) * (e[1][1] - e[0][1]);
      if (A >= -1e-9) continue; // (von hinten)
      const art = name === 'water' ? 2 : (P[i + 1] + P[i + 4] + P[i + 7]) / 3 > 0.3 ? 1 : 3;
      const von = (k) => Math.max(0, Math.floor(Math.min(e[0][k], e[1][k], e[2][k])));
      const bis = (k) => Math.min(N - 1, Math.ceil(Math.max(e[0][k], e[1][k], e[2][k])));
      for (let y = von(1); y <= bis(1); y++) for (let x = von(0); x <= bis(0); x++) {
        const a = ((e[1][0] - x - 0.5) * (e[2][1] - y - 0.5) - (e[2][0] - x - 0.5) * (e[1][1] - y - 0.5)) / A;
        const b = ((e[2][0] - x - 0.5) * (e[0][1] - y - 0.5) - (e[0][0] - x - 0.5) * (e[2][1] - y - 0.5)) / A;
        if (a < 0 || b < 0 || a + b > 1) continue;
        const t = a * e[0][2] + b * e[1][2] + (1 - a - b) * e[2][2];
        if (t <= tief[y * N + x]) continue;
        tief[y * N + x] = t;
        was[y * N + x] = art;
      }
    }
  }
  return [was.reduce((n, a) => n + (a === 2), 0), was.reduce((n, a) => n + (a === 1), 0)];
}

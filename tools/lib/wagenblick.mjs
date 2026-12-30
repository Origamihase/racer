// Der Blick aus dem ankommenden Wagen auf den Hauptbrunnen eines Orts: von wo er kommt und wie viel Wasser er dort sieht. Ohne
// Grafik, an der Geometrie des Spiels (tools/brunnenankunft-test.mjs).
import { J } from '../../src/game/trip.js';
import { squareOf } from '../../src/world/xxl/plan.js';
import { fernDicke } from '../../src/world/kit/brunnenwasser.js';

const AUGE = 1.4; // m über der Straße
const BILD = 128; // Bildpunkte im Quadrat
const WINKEL = 0.62; // so breit ist das Bild (Tangens)
const ZIEL = 1.6; // m, darauf schaut er

/**
 * Augenpunkt des Fahrers im Maß des Brunnens (vorn ist +z), wenn der Wagen noch `weg` m bis zum Halt hat. Der Brunnen schaut
 * zum haltenden Wagen (squareOf heading), der ankommende sieht ihn von links: aus 40 m um 60, aus 18 m um 51 Grad.
 */
export function fahrerauge(place, weg) {
  const q = squareOf({ kind: 'stadt', s0: 0, spotS: 100, place });
  const quer = J.L0 - q.x;
  const laengs = q.s - (q.stop - weg);
  const w = Math.atan2(quer, laengs) - q.heading;
  const r = Math.hypot(quer, laengs);
  return [Math.sin(w) * r, AUGE, Math.cos(w) * r];
}

/** Winkel dieses Augenpunkts um den Brunnen in Grad, 0: genau davor. */
export const gradVonVorn = ([x, , z]) => (Math.atan2(x, z) * 180) / Math.PI;

const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => a.map((x) => x / Math.hypot(...a));

/** Das Wasser, wie es der Shader aus der Ferne zeichnet: Strahlen (nicht der Tropfen am Ende) und Gischt werden dicker. */
function vonFern({ position: { array: P }, normal, aKind, aFlow }, auge) {
  const N = normal.array;
  const Q = P.slice();
  aKind.array.forEach((art, j) => {
    if (!((art > 0.5 && art < 1.5 && aFlow.array[j * 4 + 1] > 0) || art > 3.5)) return;
    const f = fernDicke(Math.hypot(P[j * 3] - auge[0], P[j * 3 + 1] - auge[1], P[j * 3 + 2] - auge[2]));
    for (let k = 0; k < 3; k++) Q[j * 3 + k] += N[j * 3 + k] * f;
  });
  return Q;
}

/** Bildpunkte Wasser, die von auge aus nicht verdeckt sind, im fertigen Brunnen g (kit.geo). */
export function wasserImBild(g, auge) {
  const vor = norm([-auge[0], ZIEL - auge[1], -auge[2]]);
  const rechts = norm(kreuz(vor, [0, 1, 0]));
  const hoch = kreuz(rechts, vor);
  const S = BILD / WINKEL;
  const tiefe = new Float32Array(BILD * BILD);
  const nass = new Uint8Array(BILD * BILD);
  const punkt = (P, i) => {
    const d = [P[i] - auge[0], P[i + 1] - auge[1], P[i + 2] - auge[2]];
    const t = mal(vor, d);
    return [BILD / 2 + (S * mal(rechts, d)) / t, BILD / 2 - (S * mal(hoch, d)) / t, 1 / t];
  };
  for (const [name, netz] of Object.entries(g)) {
    if (!netz?.attributes?.position) continue;
    const P = name === 'water' ? vonFern(netz.attributes, auge) : netz.attributes.position.array;
    for (let i = 0; i < P.length; i += 9) {
      const [a, b, c] = [punkt(P, i), punkt(P, i + 3), punkt(P, i + 6)];
      const flaeche = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (flaeche >= -1e-9) continue; // die Rückseite
      const von = (k) => Math.max(0, Math.floor(Math.min(a[k], b[k], c[k])));
      const bis = (k) => Math.min(BILD - 1, Math.ceil(Math.max(a[k], b[k], c[k])));
      for (let y = von(1); y <= bis(1); y++)
        for (let x = von(0); x <= bis(0); x++) {
          const [px, py] = [x + 0.5, y + 0.5];
          const u = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / flaeche;
          const v = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / flaeche;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const t = u * a[2] + v * b[2] + (1 - u - v) * c[2];
          const k = y * BILD + x;
          if (t <= tiefe[k]) continue;
          tiefe[k] = t;
          nass[k] = name === 'water' ? 1 : 0;
        }
    }
  }
  return nass.reduce((n, x) => n + x, 0);
}

// Augsburg, 02.11.2017, H-UyQWIEqDo?t=615 und 622. Die Katze kommt mitten im
// Ratschlag vorbei. Im Spiel schaut sie aus einem Pflanzkübel zum Auto.
import { FIGUR } from '../../curve.js';
import { ohr, rohr } from './feinbau.js';

export function platzkatze(b) {
  const { F } = b;
  const nah = b.lod === 0;
  const seg = nah ? 9 : 6;
  const topf = 0x277779;
  const profil = nah ? [[0.29, 0], [0.368, 0.336], [0.399, 0.35], [0.399, 0.418], [0.341, 0.418]] : [[0.29, 0], [0.399, 0.418]];
  F.lathe(0, 0, 0, profil, topf, { seg, top: false });
  F.disc(0, nah ? 0.409 : 0.418, 0, nah ? 0.38 : 0.399, 0x43332a, { up: true, seg });
  b.organisch(() => (nah ? stubentiger(b) : mieze(F)), FIGUR);
  return { w: 1.1, d: 1.1, h: 1.06, fleck: [1.15, 1.15] };
}

const fell = 0xe88e39;
const streifen = 0x97421d;
const weiss = 0xfff0d7;
const auge = 0x301c19;
const kugel = { ws: 9, hs: 6 };

// Aus der Nähe eine weiche Stoffkatze: großer Kopf, Knopfaugen, die Vorderpfoten auf dem Rand des Kübels
function stubentiger(b) {
  const { F } = b;
  F.ball(0, 0.5, -0.03, 0.235, fell, { ...kugel, sy: 1.02, sz: 1.08 });
  F.ball(0, 0.5, 0.13, 0.15, weiss, { ...kugel, sy: 1.05 });
  F.ball(0, 0.71, 0.13, 0.215, fell, { ...kugel, sx: 1.13, sy: 0.93 });
  for (const s of [-1, 1]) {
    ohr(b, [s * 0.135, 0.845, 0.09], s, 0.092, 0.2, fell, 0xe67973);
    F.ball(s * 0.09, 0.735, 0.31, 0.041, auge, { ...kugel, sy: 1.15, sz: 0.62 });
    F.ball(s * 0.09 - 0.013, 0.755, 0.332, 0.0125, weiss);
    F.ball(s * 0.042, 0.652, 0.312, 0.05, weiss, { ...kugel, sy: 0.8, sz: 0.8 });
    // Vorderbein und Pfote, mit zwei Strichen für die Zehen
    F.rod([s * 0.12, 0.53, 0.16], [s * 0.13, 0.46, 0.33], 0.062, fell, { caps: true });
    F.ball(s * 0.13, 0.447, 0.355, 0.073, weiss, { ...kugel, sy: 0.82, sz: 1.2 });
    for (const x of [-0.022, 0.022]) rohr(F, [[s * 0.13 + x, 0.468, 0.428], [s * 0.13 + x, 0.445, 0.438], [s * 0.13 + x, 0.424, 0.43]], 0.005, streifen, 4);
    for (const k of [-1, 1]) F.rod([s * 0.075, 0.655 + k * 0.01, 0.345], [s * 0.25, 0.662 + k * 0.032, 0.31], 0.0042, weiss, { seg: 3, r1: 0.001 });
    // Streifen an den Backen
    for (const [y, l] of [[0.72, 0.075], [0.675, 0.06]]) rohr(F, [[s * 0.232, y + 0.012, 0.17], [s * 0.225, y, 0.17 + l * 0.6], [s * 0.196, y - 0.004, 0.17 + l * 1.3]], (t) => 0.013 - 0.009 * t, streifen, 5);
  }
  F.ball(0, 0.684, 0.347, 0.023, 0xc45a55, { ...kugel, sx: 1.3, sy: 0.8 });
  for (const x of [-0.068, 0, 0.068]) rohr(F, [[x, 0.9 - Math.abs(x) * 0.3, 0.13], [x * 0.92, 0.878 - Math.abs(x) * 0.3, 0.23], [x * 0.8, 0.82, 0.3 - Math.abs(x) * 0.1]], (t) => 0.018 - 0.012 * t, streifen, 5);
  // der Schwanz schwingt neben dem Kopf nach oben, mit drei Streifen und weißer Spitze
  const bogen = [[-0.12, 0.46, -0.16], [-0.27, 0.45, -0.17], [-0.37, 0.52, -0.16], [-0.39, 0.64, -0.14], [-0.34, 0.75, -0.12], [-0.33, 0.84, -0.11]];
  rohr(F, bogen, (t) => 0.056 - 0.01 * t, fell, 9);
  for (const i of [2, 3, 4]) {
    const [a, c] = [bogen[i], bogen[i + 1]];
    const m = (t) => a.map((q, k) => q + (c[k] - q) * t);
    F.rod(m(i === 2 ? -0.05 : 0.1), m(i === 2 ? 0.25 : 0.42), 0.056, streifen, { seg: 12, caps: true });
  }
  F.ball(-0.33, 0.85, -0.11, 0.05, weiss, { ...kugel, sy: 1.2 });
}

// Von weitem reichen die groben Formen
function mieze(F) {
  const rund = { ws: 4, hs: 3 };
  F.ball(0, 0.464, 0.045, 0.246, fell, { ...rund, sz: 1.38 });
  F.ball(0, 0.686, 0.163, 0.208, fell, { ws: 6, hs: 4, sx: 1.15, sy: 0.97, sz: 0.94 });
  const klein = { ws: 4, hs: 2 };
  for (const s of [-1, 1]) {
    const l = [s * 0.063, 0.84, 0.239];
    const r = [s * 0.194, 0.759, 0.231];
    const k = [s * 0.168, 0.774, 0.064];
    const spitze = [s * 0.186, 0.978, 0.171];
    F.tri(l, r, spitze, fell, { beide: true });
    F.tri(r, k, spitze, streifen, { beide: true });
    F.tri(k, l, spitze, fell, { beide: true });
    F.ball(s * 0.105, 0.457, 0.296, 0.068, weiss, { ...klein, sy: 0.88, sz: 1.8 });
    F.ball(s * 0.099, 0.713, 0.327, 0.041, auge, { ...klein, sy: 1.22, sz: 0.61 });
  }
  F.ball(0, 0.614, 0.335, 0.085, weiss, { ...klein, sy: 0.76, sz: 0.57 });
  // Durchgehende Ringe, damit selbst im Gegenlicht keine Lücke zwischen den Streifen ist.
  const seg = 3;
  const ring = (a) => Array.from({ length: seg }, (_, i) => {
    const phi = i * 2 * Math.PI / seg;
    const r = 0.163 + 0.046 * Math.cos(phi);
    return [-0.185 - r * Math.cos(a), 0.589 + r * Math.sin(a), -0.128 - 0.046 * Math.sin(phi)];
  });
  let unten = ring(-1.57);
  for (const [a, farbe] of [[-0.48, fell], [0.52, streifen], [1.12, weiss]]) {
    const oben = ring(a);
    for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      F.quad(unten[j], oben[j], oben[k], unten[k], farbe);
    }
    unten = oben;
  }
  for (let i = 0; i < seg; i++) F.tri(unten[i], [-0.23, 0.748, -0.128], unten[(i + 1) % seg], weiss);
}

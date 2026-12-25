// Augsburg, 02.11.2017, H-UyQWIEqDo?t=615 und 622. Die Katze kommt mitten im
// Ratschlag vorbei. Im Spiel schaut sie aus einem Pflanzkübel zum Auto.
import { FIGUR } from '../../curve.js';

export function platzkatze(b) {
  const { F } = b;
  const nah = b.lod === 0;
  const seg = nah ? 9 : 6;
  const topf = 0x277779;
  const profil = nah ? [[0.29, 0], [0.368, 0.336], [0.399, 0.35], [0.399, 0.418], [0.341, 0.418]] : [[0.29, 0], [0.399, 0.418]];
  F.lathe(0, 0, 0, profil, topf, { seg, top: false });
  F.disc(0, nah ? 0.409 : 0.418, 0, nah ? 0.38 : 0.399, 0x43332a, { up: true, seg });
  b.organisch(() => b.at(0, 0, 0, 1.16, () => mieze(F, nah)), FIGUR);
  return { w: 1.1, d: 1.1, h: 1, fleck: [1.15, 1.15] };
}

function mieze(F, nah) {
  const fell = 0xe88e39;
  const streifen = 0x97421d;
  const weiss = 0xfff0d7;
  const rosa = 0xe67973;
  const auge = 0x301c19;
  const rund = nah ? { ws: 6, hs: 4 } : { ws: 4, hs: 3 };
  F.ball(0, 0.464, nah ? -0.02 : 0.045, 0.246, fell, { ...rund, sz: nah ? 1.2 : 1.38 });
  F.ball(0, 0.686, 0.163, 0.208, fell, { ws: nah ? 10 : 6, hs: nah ? 6 : 4, sx: 1.15, sy: 0.97, sz: 0.94 });
  for (const s of [-1, 1]) {
    const l = [s * 0.063, 0.84, 0.239];
    const r = [s * 0.194, 0.759, 0.231];
    const k = [s * 0.168, 0.774, 0.064];
    const spitze = [s * 0.186, 0.978, 0.171];
    F.tri(l, r, spitze, fell, { beide: true });
    F.tri(r, k, spitze, streifen, { beide: true });
    F.tri(k, l, spitze, fell, { beide: true });
    const klein = { ws: nah ? 5 : 4, hs: nah ? 3 : 2 };
    F.ball(s * (nah ? 0.12 : 0.105), nah ? 0.446 : 0.457, nah ? 0.342 : 0.296, nah ? 0.073 : 0.068, weiss, { ...klein, sy: 0.88, sz: nah ? 1.36 : 1.8 });
    if (nah) {
      F.tri([s * 0.111, 0.841, 0.241], [s * 0.173, 0.805, 0.237], [s * 0.171, 0.926, 0.202], rosa, { beide: true });
      F.ball(s * 0.11, 0.506, 0.222, 0.081, fell, { ...klein, sz: 1.59 });
      F.ball(s * 0.046, 0.616, 0.323, 0.068, weiss, { ...klein, sy: 0.83, sz: 0.69 });
    }
    F.ball(s * 0.099, 0.713, 0.327, 0.041, auge, { ...klein, sy: 1.22, sz: 0.61 });
    if (nah) F.disc(s * 0.099 - 0.005, 0.73, 0.352, 0.011, weiss, { seg: 5 });
  }
  if (!nah) F.ball(0, 0.614, 0.335, 0.085, weiss, { ws: 4, hs: 2, sy: 0.76, sz: 0.57 });
  if (nah) {
    F.tri([-0.029, 0.655, 0.375], [0, 0.626, 0.38], [0.029, 0.655, 0.375], 0x71322c, { beide: true });
    for (const s of [-1, 0, 1]) {
      const x = s * 0.065;
      F.rod([x, 0.853, s ? 0.229 : 0.254], [x, s ? 0.8 : 0.78, s ? 0.301 : 0.332], 0.023, streifen, { seg: 4, r1: 0.001 });
    }
  }
  // Durchgehende Ringe, damit selbst im Gegenlicht keine Lücke zwischen den Streifen ist.
  const seg = nah ? 5 : 3;
  const ring = (a) => Array.from({ length: seg }, (_, i) => {
    const phi = i * 2 * Math.PI / seg;
    const r = 0.163 + 0.046 * Math.cos(phi);
    return [-0.185 - r * Math.cos(a), 0.589 + r * Math.sin(a), -0.128 - 0.046 * Math.sin(phi)];
  });
  let unten = ring(-1.57);
  const ringe = nah ? [[-0.8, fell], [0, streifen], [0.7, fell], [1.12, weiss]] : [[-0.48, fell], [0.52, streifen], [1.12, weiss]];
  for (const [a, farbe] of ringe) {
    const oben = ring(a);
    for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      F.quad(unten[j], oben[j], oben[k], unten[k], farbe);
    }
    unten = oben;
  }
  for (let i = 0; i < seg; i++) F.tri(unten[i], [-0.23, 0.748, -0.128], unten[(i + 1) % seg], weiss);
}

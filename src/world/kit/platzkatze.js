// Augsburg, 02.11.2017, H-UyQWIEqDo?t=615 und 622. Die Katze kommt mitten im
// Ratschlag vorbei. Im Spiel schaut sie aus einem Pflanzkübel zum Auto.
import { FIGUR } from '../../curve.js';
import { TOPFKATZE, tierStueck } from './tiere.js';

export function platzkatze(b) {
  const { F } = b;
  const nah = b.lod === 0;
  const seg = nah ? 9 : 6;
  const topf = 0x277779;
  const profil = nah ? [[0.29, 0], [0.368, 0.336], [0.399, 0.35], [0.399, 0.418], [0.341, 0.418]] : [[0.29, 0], [0.399, 0.418]];
  F.lathe(0, 0, 0, profil, topf, { seg, top: false });
  F.disc(0, nah ? 0.409 : 0.418, 0, nah ? 0.38 : 0.399, 0x43332a, { up: true, seg });
  // Aus der Nähe eine Stoffkatze, genäht wie die im Katzencafé („Die neuen Katzen sind gut gelungen <3“, 29.12.2026)
  if (nah) tierStueck(b, 'topfkatze', 0, 0.409, 0, 0, TOPFKATZE);
  else b.organisch(() => mieze(F), FIGUR);
  return { w: 1.1, d: 1.1, h: 1.06, fleck: [1.15, 1.15] };
}

const { fell, hut: streifen, fell2: weiss } = TOPFKATZE;
const auge = 0x301c19;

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

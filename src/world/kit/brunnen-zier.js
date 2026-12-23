// Stadt-Baukasten, Teil Brunnen: die Zierden eines Ortsbrunnens (brunnenpass.js ZIERDEN). Der Besitzer am 08.12.2026:
// „Sorge bitte für noch mehr Details und Varianz bei den Brunnen. Bau diese Details auch in die Beschreibungen bei
// BrunnenTV ein.“ Jeder Ort bekommt zu Art, Figur, Stein und Wappen ein bis drei Zierden am Becken und auf dem Pflaster
// um den Brunnen: schmiedeeisernes Gitter, Blumenkästen, zwei Kandelaber, Steinpoller mit Ketten, Löwenmasken außen am
// Becken, eine Bronzetafel mit seinem Namen oder das Schild „Kein Trinkwasser“. Was BrunnenTV darüber sagt, steht in
// game/brunnentexte.js ZIER: nur, was hier gebaut ist.
//
// Gebaut wird in den Bau des Ortsbrunnens (fountains.js makeTownFountain), also in dieselben Draw Calls wie der
// Brunnen; nur die beschrifteten Tafeln sind eigene Meshes (extras). Vorn (+z) bleibt frei: dort schaut BrunnenTV auf
// den Brunnen, dort sitzt das Wappen. Hinter dem Brunnen (−z) stehen die Laternen, im Bild aus Augenhöhe also links und
// rechts neben ihm. Tafel und Schild stehen vorn auf der Seite des haltenden Wagens (−x): Der Kameraschwenk von
// BrunnenTV (world/xxl/brunnentv.js) fährt auf der anderen Seite (+x) und sieht sie neben dem Brunnen, nicht vor ihm.
import { CITY, mix, textPanel, fitFont, FONT } from './citycore.js';
import { blossom, lantern, BLOOM } from './parts.js';
import { TAU, STONE, mask } from './brunnen-formen.js';
import { FIELD } from './brunnen-familie2.js';

const GREEN_IRON = 0x2f4a3c; // Laternen, grün gestrichenes Eisen
const BLACK_IRON = 0x2b2e31; // Gitter und Ketten
const GOLD = CITY.gold;
const BOX = 0x8a5a36; // Blumenkasten aus Holz
const TERRA = 0xc0714a; // Blumenkasten aus Terrakotta
const BRASS = 0xd59d44; // Löwenmasken aus Messing (wie am Löwenbrunnen)

/**
 * Becken der Arten (Mitte im Ursprung): R Außenradius der Wand, y0 / y1 Fuß und Oberkante der Wand, edge äußerster
 * Rand am Boden (Sockelplatte), pave Radius des Pflasters, n Ecken (0 rund; 'form' = achteckig nach dem Pass), col Stein
 *.
 */
export const BECKEN = {
  fountainMarket: { R: 2.5, y0: 0.24, y1: 1.06, edge: 2.86, pave: 4.2, n: 'form' },
  fountainBowls: { R: 2.7, y0: 0.1, y1: 0.8, edge: 2.77, pave: 4.3, n: 'form' },
  fountainGothic: { R: 3.0, y0: 0.22, y1: 1.08, edge: 3.36, pave: 4.1, n: 8 },
  fountainObelisk: { R: 3.0, y0: 0.22, y1: 0.94, edge: 3.36, pave: 4.1, n: 0 },
  fountainDolphin: { R: 2.9, y0: 0.2, y1: 0.9, edge: 3.24, pave: 3.95, n: 0 },
  fountainFrog: { R: 2.0, y0: 0.08, y1: 0.7, edge: 2.07, pave: 2.65, n: 0 },
  fountainGoose: { R: 2.05, y0: 0.08, y1: 0.74, edge: 2.12, pave: 2.75, n: 8 },
  fountainFish: { R: 2.1, y0: 0.08, y1: 0.68, edge: 2.17, pave: 2.75, n: 0 },
  fountainRing: { R: 3.3, y0: 0.08, y1: 0.58, edge: 3.37, pave: 4.05, n: 0 },
};

/**
 * Platz um die Arten ohne rundes Becken: edge (bis dahin reicht der Brunnen), pave (Pflaster), lamp (Winkel der
 * Laternen, sonst ±2,3), sign ([Winkel, Abstand] des Pfostens für Tafel und Schild), skip (freizuhaltende Stellen [x, z,
 * Radius]: Kübel, Bänke, Schwengel …).
 */
export const PLATZ = {
  // Der Teich ist elliptisch, nach vorn reicht seine Böschung bis 5,6 × 0,66 m.
  fountainPond: { edge: 3.24, pave: 3.69, sign: [-0.16, 3.59] },
  fountainGrand: { edge: 5.95, pave: 7.5, sign: [-0.46, 6.45] },
  fountainWallace: { edge: 1.02, pave: 1.85, sign: [-0.51, 1.38] },
  fountainJets: { edge: 4.1, pave: 4.6, sign: [-0.41, 4.39] },
  fountainBamboo: { edge: 1.85, pave: 2.5, sign: [-0.18, 2.22] },
  fountainTempel: { edge: 2.6, pave: 3.35, sign: [-0.35, 3.0] },
  fountainStar: { edge: 2.15, pave: 2.75, sign: [-0.35, 2.52] },
  fountainPilz: { edge: 3.37, pave: 4.1, sign: [-0.36, 3.82] },
  fountainWell: { edge: 1.15, pave: 2.3, sign: [-0.75, 1.55] },
  fountainCube: { edge: 2.02, pave: 2.75, sign: [-0.3, 2.3] },
  fountainLion: { edge: 1.7, pave: 2.75, lamp: 2.0, sign: [-0.62, 2.15] },
  fountainSphere: { edge: 2.02, pave: 2.55, sign: [-0.65, 2.3] },
  fountainWood: { edge: 1.95, pave: 2.55, sign: [-0.2, 2.25] },
  fountainPump: { edge: 1.1, pave: 1.85, sign: [-0.95, 1.5] },
  fountainCascade: { edge: 2.9, pave: 4.1, sign: [-0.55, 3.45] },
  fountainTrough: { edge: 1.9, pave: 2.5, sign: [-0.75, 1.75] },
};
// Was auf dem Pflaster der Arten schon steht (Kübel, Sitzwürfel, Bänke; brunnen-familie*.js): [x, z, Radius]
const pol = (a, r, rad) => [Math.sin(a) * r, Math.cos(a) * r, rad];
const ring = (n, a0, r, rad) => Array.from({ length: n }, (_, i) => pol(a0 + (i / n) * TAU, r, rad));
const BELEGT = {
  fountainBowls: [[3.55, 1.2, 0.4], [-3.5, -1.4, 0.4]],
  fountainObelisk: ring(4, Math.PI / 4, 3.85, 0.4),
  fountainDolphin: ring(3, Math.PI / 3, 3.65, 0.38),
  fountainRing: [...ring(4, Math.PI / 4, 3.72, 0.34), pol(Math.PI - 0.4, 3.75, 0.85), pol(Math.PI + 0.4, 3.75, 0.85)],
  fountainFish: [pol(2.3, 2.45, 0.32), pol(-2.1, 2.45, 0.32)],
  fountainGoose: [pol(2.0, 2.42, 0.32), pol(4.3, 2.42, 0.32)],
  fountainFrog: [[-2.3, -0.9, 0.34]],
  fountainLion: [[-1.95, 0.75, 0.34], [1.95, 0.75, 0.34]],
  fountainWell: [[-1.62, 0.95, 0.34], [1.55, -1.0, 0.3]],
  fountainCube: [[-2.05, 1.25, 0.48], [2.1, 1.1, 0.48], [-1.9, -1.5, 0.34]],
  fountainSphere: [[-2.05, 1.05, 0.45], [2.05, 0.9, 0.45]],
  fountainPump: [[1.15, -0.55, 0.3], [0, 0.48, 0.75]],
  fountainTrough: [[1.95, 0.55, 0.3], [0.38, 0, 1.4]],
};

/** Becken und Platz einer Art im Pass (Ecken aus der Bauform), oder null. */
function beckenOf(pass) {
  const B = BECKEN[pass.kind];
  if (!B) return null;
  const n = B.n === 'form' ? (pass.form?.oct ? 8 : 0) : B.n;
  return { ...B, n };
}
/** Radius der Wand (Polygon mit n Ecken, eine Seite nach vorn) in Richtung a. */
const wallR = (B, a) => {
  if (!B.n) return B.R;
  const k = TAU / B.n;
  const d = ((((a % k) + k) % k) - k / 2);
  return (B.R * Math.cos(Math.PI / B.n)) / Math.cos(d);
};
const free = (kind, x, z, r) => (BELEGT[kind] ?? []).every(([bx, bz, br]) => Math.hypot(x - bx, z - bz) > br + r);
/** Pflasterradius und Rand des Brunnens einer Art. */
function platzOf(pass) {
  const B = beckenOf(pass);
  if (B) return { edge: B.edge, pave: B.pave, lamp: 2.3, sign: [-0.62, B.edge + 0.42] };
  const P = PLATZ[pass.kind];
  return P ? { lamp: 2.3, ...P } : null;
}

// --- die Zierden --------------------------------------------------------------------------------------------------
/** Schmiedeeisernes Gitter rund ums Becken (r etwas außerhalb des Sockels), vorn eine Lücke zum Wappen hin. */
function gitter(b, r, h = 0.78) {
  const { F, G } = b;
  const near = b.lod === 0;
  const gap = 0.42; // halbe Lücke vorn (rad)
  const a0 = gap;
  const a1 = TAU - gap;
  const span = a1 - a0;
  // Pfosten mit Knauf alle gut 1,3 m, dazwischen Stäbe mit Spitzen; unten und oben ein Rahmen
  const np = Math.max(4, Math.round((span * r) / 1.3));
  const post = (a) => {
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    F.box(x, 0, z, 0.07, h + 0.08, 0.07, BLACK_IRON);
    G.ball(x, h + 0.13, z, 0.055, GOLD, { ws: 8, hs: 5 });
  };
  for (let i = 0; i <= np; i++) post(a0 + (span * i) / np);
  for (const y of [0.12, h - 0.06]) {
    // Rahmen als Kette gerader Stücke (folgt dem Kreis)
    const ns = Math.max(12, Math.round((span * r) / 0.45));
    for (let i = 0; i < ns; i++) {
      const p = a0 + (span * i) / ns;
      const q = a0 + (span * (i + 1)) / ns;
      F.rod([Math.sin(p) * r, y, Math.cos(p) * r], [Math.sin(q) * r, y, Math.cos(q) * r], 0.018, BLACK_IRON, { seg: 4 });
    }
  }
  if (!near) return;
  const nb = Math.round((span * r) / 0.14);
  for (let i = 1; i < nb; i++) {
    const a = a0 + (span * i) / nb;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    F.rod([x, 0.06, z], [x, h, z], 0.011, BLACK_IRON, { seg: 4 });
    // Spitze, jede dritte vergoldet
    (i % 3 === 0 ? G : F).cyl(x, h, z, 0.026, 0.001, 0.09, i % 3 === 0 ? GOLD : BLACK_IRON, { seg: 4 });
  }
}

/** Blumenkästen außen am Beckenrand, an den Seiten (vorn das Wappen, hinten frei). */
function blumen(b, B, seed) {
  const { F } = b;
  const near = b.lod === 0;
  const col = seed % 2 ? BOX : TERRA;
  const cols = [BLOOM[seed % 6], BLOOM[(seed + 2) % 6], BLOOM[(seed + 4) % 6]];
  const n = B.n || 8;
  const out = [];
  for (let k = 1; k < n; k++) if (k !== n / 2) out.push((k / n) * TAU);
  for (const a of out) {
    // auf einer Seitenmitte des Polygons, sonst auf dem Kreis
    const r = (B.n ? B.R * Math.cos(Math.PI / B.n) : B.R) + 0.07 + 0.13;
    const w = Math.min(0.85, 2 * (B.n ? B.R * Math.sin(Math.PI / B.n) : B.R * 0.34) - 0.25);
    const top = B.y1 - 0.08;
    b.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => {
      F.rbox(0, top - 0.24, 0, w, 0.24, 0.22, 0.03, col, { seg: near ? 2 : 1 });
      // zwei Haken über den Rand
      if (near) for (const s of [-1, 1]) F.box(s * w * 0.35, top - 0.04, -0.13, 0.03, 0.12, 0.08, BLACK_IRON);
      b.organisch(() => F.box(0, top - 0.01, 0, w - 0.06, 0.03, 0.16, CITY.leafDark), true);
      const nf = near ? Math.max(3, Math.round(w / 0.16)) : 2;
      for (let i = 0; i < nf; i++) {
        const x = -w / 2 + 0.08 + ((w - 0.16) * (i + 0.5)) / nf;
        blossom(b, x, top + 0.06 + (i % 2) * 0.03, (i % 2 ? -0.03 : 0.04), 0.085, i % 3 === 2 ? CITY.leaf : cols[i % 3]);
        if (near && i % 2 === 0) blossom(b, x + 0.05, top - 0.04, 0.12, 0.06, CITY.leaf);
      }
    });
  }
}

/** Kandelaber: Sockel, schlanker Mast mit Zierringen, Laternenkopf. */
function kandelaber(b, x, z) {
  const { F } = b;
  const near = b.lod === 0;
  F.lathe(x, 0, z, [[0.2, 0], [0.2, 0.1], [0.14, 0.18], [0.11, 0.55], [0.07, 0.68]], GREEN_IRON, { seg: near ? 12 : 6, ks: [0.75, 0.82, 0.88, 0.94, 1] });
  F.cyl(x, 0.68, z, 0.055, 0.045, 2.2, GREEN_IRON, { seg: near ? 10 : 6, top: false });
  if (near) for (const y of [1.1, 2.4]) F.torus(x, y, z, 0.06, 0.022, GREEN_IRON, { seg: 10, tube: 4 });
  F.lathe(x, 2.88, z, [[0.045, 0], [0.09, 0.05], [0.06, 0.09]], GREEN_IRON, { seg: 8 });
  lantern(b, x, 2.95, z, 1.0);
}
/** Wo die beiden Laternen stehen: hinten links und rechts, an der ersten freien Stelle (Kübel, Bänke): [[x, z, a]]. */
function lampSpots(kind, P) {
  const r = P.pave - 0.32;
  const out = [];
  for (const s of [-1, 1]) {
    for (const d of [0, 0.22, -0.22, 0.44, -0.44, 0.66]) {
      const a = (Math.PI - (Math.PI - P.lamp - d) * s + TAU) % TAU;
      const x = Math.sin(a) * r;
      const z = Math.cos(a) * r;
      if (free(kind, x, z, 0.32)) {
        out.push([x, z, a]);
        break;
      }
    }
  }
  return out;
}
function laternen(b, pass, P) {
  for (const [x, z] of lampSpots(pass.kind, P)) kandelaber(b, x, z);
}

/** Steinpoller mit Ketten am Rand des Pflasters, vorn eine Lücke. */
function poller(b, pass, P, stone) {
  const { F } = b;
  const near = b.lod === 0;
  const r = P.pave - 0.22;
  const gap = 0.5;
  const span = TAU - 2 * gap;
  const n = Math.max(5, Math.round((span * r) / 1.5));
  const lamps = pass.zier.includes('laternen') ? lampSpots(pass.kind, P).map(([, , a]) => a) : [];
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = gap + (span * i) / n;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    const ok = free(pass.kind, x, z, 0.25) && lamps.every((l) => Math.abs(((a - l + Math.PI * 3) % TAU) - Math.PI) * r > 0.45);
    pts.push(ok ? [x, z] : null);
    if (!ok) continue;
    F.lathe(x, 0, z, [[0.13, 0], [0.13, 0.05], [0.1, 0.09], [0.09, 0.44], [0.11, 0.48], [0.1, 0.52], [0.05, 0.58], [0, 0.6]], stone, { seg: near ? 10 : 6, ks: [0.8, 0.85, 0.9, 1, 1.05, 1.02, 1.05, 1.1] });
    if (near) F.torus(x, 0.4, z, 0.095, 0.015, BLACK_IRON, { seg: 10, tube: 4 });
  }
  // Ketten: durchhängend in vier Gliedern
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[i + 1];
    if (!p || !q) continue;
    const k = near ? 5 : 2;
    let last = [p[0], 0.4, p[1]];
    for (let j = 1; j <= k; j++) {
      const t = j / k;
      const sag = 4 * t * (1 - t) * 0.13;
      const cur = [p[0] + (q[0] - p[0]) * t, 0.4 - sag, p[1] + (q[1] - p[1]) * t];
      F.rod(last, cur, 0.014, BLACK_IRON, { seg: 4 });
      last = cur;
    }
  }
}

/** Löwenmasken außen an der Beckenwand, rundum (vorn sitzt das Wappen). */
function masken(b, B) {
  const n = B.n || (B.R > 2.6 ? 8 : 6);
  const y = (B.y0 + B.y1) / 2 + 0.02;
  const s = Math.min(1.05, (B.y1 - B.y0) * 1.5);
  for (let k = 1; k < n; k++) {
    const a = (k / n) * TAU;
    const r = wallR(B, a) + 0.005;
    b.at(Math.sin(a) * r, y, Math.cos(a) * r, a, () => mask(b, 0, 0, 0, s, BRASS));
  }
}

/** Pfosten für Tafel und Schild vorn rechts (oder links), an der ersten freien Stelle: [x, z, Blick]. */
// Wohin Tafel und Schild schauen: auf der Seite des Wagens (−x) schräg nach vorn zur anderen Seite, wo der Schwenk von
// BrunnenTV fährt – so ist die Schrift dort lesbar
const facing = (a) => (a < 0 ? 0.85 : a * 0.5);
function signSpot(kind, P) {
  const [a0, r] = P.sign;
  for (const d of [0, 0.15, -0.15, 0.3, -0.3, 0.45, 0.6, -a0 * 2]) {
    const a = a0 + d;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (free(kind, x, z, 0.42)) return [x, z, facing(a)];
  }
  return [Math.sin(a0) * r, Math.cos(a0) * r, facing(a0)];
}
const TAFEL = { w: 0.6, h: 0.34, y: 0.62 };
const SCHILD = { w: 0.44, h: 0.3, y: 1.12 };
/** Steinpfosten der Bronzetafel (die Tafel selbst ist ein Mesh mit Text, zierExtras). */
function tafelPfosten(b, kind, P, stone) {
  const [x, z, ry] = signSpot(kind, P);
  b.at(x, 0, z, ry, () => {
    b.F.rbox(0, 0, -0.06, TAFEL.w + 0.14, TAFEL.y + TAFEL.h + 0.08, 0.16, 0.03, stone, { seg: 2, ks: [0.85, 1] });
    b.F.box(0, TAFEL.y + TAFEL.h + 0.08, -0.06, TAFEL.w + 0.22, 0.05, 0.22, stone);
    // Rahmen der Tafel
    b.G.box(0, TAFEL.y - 0.02, 0.025, TAFEL.w + 0.04, TAFEL.h + 0.04, 0.012, mix(GOLD, 0x5a4630, 0.45));
  });
}
/** Eisenpfosten des Schilds „Kein Trinkwasser“. */
function schildPfosten(b, kind, P) {
  const [x, z, ry] = signSpot(kind, P);
  b.at(x, 0, z, ry, () => {
    b.F.cyl(0, 0, -0.03, 0.03, 0.03, SCHILD.y + SCHILD.h + 0.04, BLACK_IRON, { seg: 6 });
    b.F.cyl(0, 0, -0.03, 0.07, 0.06, 0.05, BLACK_IRON, { seg: 8 });
    b.F.box(0, SCHILD.y - 0.02, -0.005, SCHILD.w + 0.04, SCHILD.h + 0.04, 0.012, BLACK_IRON);
  });
}

/**
 * Baut die Zierden des Passes in b (während makeTownFountain; b.recol ist der Stein des Orts). stone: Farbe des Steins
 * (null = wie gebaut).
 */
export function buildZier(b, pass, stone) {
  const zier = pass.zier ?? [];
  if (!zier.length) return;
  const B = beckenOf(pass);
  const P = platzOf(pass);
  const rc = b.recol;
  const seed = (pass.crest?.[0] ?? 0) % 97;
  for (const z of zier) {
    // (Eisen, Blumen und Laternenglas in ihren eigenen Farben; Masken, Poller und Pfosten im Stein des Orts)
    b.recol = z === 'poller' || z === 'tafel' ? rc : null;
    if (z === 'gitter') gitter(b, (B ? B.edge : P.edge) + 0.28);
    else if (z === 'blumen' && B) blumen(b, B, seed);
    else if (z === 'laternen' && P) laternen(b, pass, P);
    else if (z === 'poller' && P) poller(b, pass, P, stone ?? FIELD);
    else if (z === 'masken' && B) masken(b, B);
    else if (z === 'tafel' && P) tafelPfosten(b, pass.kind, P, stone ?? STONE);
    else if (z === 'trinkwasser' && P) schildPfosten(b, pass.kind, P);
  }
  b.recol = rc;
}

/** Die beschrifteten Tafeln der Zierden als eigene Meshes (Koordinaten des Brunnens): Namenstafel und Schild. */
export function zierExtras(kit, pass, place) {
  const zier = pass.zier ?? [];
  const P = platzOf(pass);
  const out = [];
  if (!P) return out;
  const [x, z, ry] = signSpot(pass.kind, P);
  const put = (m, y, d) => {
    m.position.set(x + Math.sin(ry) * d, y, z + Math.cos(ry) * d);
    m.rotation.y = ry;
    out.push(m);
  };
  if (zier.includes('tafel') && pass.name) {
    const lines = [pass.name, place];
    const m = textPanel(kit.core, 'tafel:' + lines.join('|'), TAFEL.w, TAFEL.h, 512, (ctx, cw, ch) => {
      ctx.fillStyle = '#5c4a33';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#d9b562';
      ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, cw - 24, ch - 24);
      ctx.fillStyle = '#e8c874';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFont(ctx, lines[0], Math.round(ch * 0.27), cw - 60);
      ctx.fillText(lines[0], cw / 2, ch * 0.4);
      ctx.font = `bold ${Math.round(ch * 0.19)}px ${FONT}`;
      fitFont(ctx, lines[1], Math.round(ch * 0.19), cw - 70);
      ctx.fillText(lines[1], cw / 2, ch * 0.7);
    });
    put(m, TAFEL.y + TAFEL.h / 2 - 0.02, 0.034);
  }
  if (zier.includes('trinkwasser')) {
    const m = textPanel(kit.core, 'schild:kein-trinkwasser', SCHILD.w, SCHILD.h, 384, (ctx, cw, ch) => {
      ctx.fillStyle = '#fdfbf5';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#c8322d';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, cw - 28, ch - 28);
      ctx.fillStyle = '#c8322d';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitFont(ctx, 'Kein', Math.round(ch * 0.25), cw - 70);
      ctx.fillText('Kein', cw / 2, ch * 0.36);
      fitFont(ctx, 'Trinkwasser', Math.round(ch * 0.25), cw - 60);
      ctx.fillText('Trinkwasser', cw / 2, ch * 0.66);
    });
    put(m, SCHILD.y + SCHILD.h / 2 - 0.02, 0.003);
  }
  return out;
}

/**
 * Wo die Zierden eines Passes stehen, die es dort gibt (für Prüfstände und die Kameras von BrunnenTV): Laternen
 * [[x, z, Winkel]], der Pfosten von Tafel oder Schild [x, z, Blick] oder null.
 */
export function zierPlan(pass) {
  const P = platzOf(pass);
  const z = pass.zier ?? [];
  if (!P) return { lamps: [], sign: null };
  return { lamps: z.includes('laternen') ? lampSpots(pass.kind, P) : [], sign: z.includes('tafel') || z.includes('trinkwasser') ? signSpot(pass.kind, P) : null };
}

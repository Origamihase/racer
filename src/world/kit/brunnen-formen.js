// Stadt-Baukasten, Teil Brunnen: die Werkzeuge aller Brunnen – Farben, Pflaster, Becken, Schalen, Speier, Strahlen,
// Tiere, Tafeln, die Maske – und was ein Ortsbrunnen an ihnen ändert (Figur obenauf, Umfärben von Stein und Figur, DECO).
// Aus fountains.js gelöst; dort stehen der Ortsbrunnen und der Baukasten, in brunnen-familie*.js die Arten.
import { PAL, CITY, mix, textPanel, fitFont, FONT } from './citycore.js';
import { placeFigure } from './brunnenfiguren.js';

export const TAU = Math.PI * 2;
export const SURF = 0x7cc8ec; // Wasserfläche
export const JET = 0xe2f3ff; // Strahlen und Tropfen
export const SAND = CITY.sand;
export const STONE = PAL.stone;
export const GRANITE = mix(PAL.stone, CITY.slate, 0.5);
export const IRON = PAL.darkMetal;
export const FLOOR = mix(PAL.stone, 0x3f6f8f, 0.5); // Beckenboden unter dem Wasser

/** Teilung runder Formen nach Radius: in der Nahaufnahme darf keine Kante zu sehen sein. */
export const segs = (r, lo) => (lo ? Math.max(12, Math.round(r * 5)) : Math.min(64, Math.max(28, Math.round(r * 10))));

/**
 * Runder Pflasterkreis, auf dem der Brunnen steht: Randstein mit runder Kante, innen Ringe in zwei Steintönen.
 * o.sx / o.sz: elliptisch, o.h: Höhe, o.col: Pflasterfarbe.
 */
export function paving(b, r, o = {}) {
  // das Pflaster gehört zum Platz, nicht zum Stein des Brunnens (Ortsbrunnen färben nur den Brunnen um)
  const rc = b.recol;
  b.recol = null;
  pavingRings(b, r, o);
  b.recol = rc;
}
function pavingRings(b, r, o) {
  const h = o.h ?? 0.1;
  const lo = b.lod > 0;
  const seg = o.seg ?? segs(r * Math.max(o.sx ?? 1, o.sz ?? 1), lo);
  const a = o.col ?? PAL.cobble;
  const c = mix(a, 0xffffff, 0.2);
  const kerb = o.kerb ?? mix(PAL.stone, 0xffffff, 0.12);
  const geo = { seg, sx: o.sx, sz: o.sz };
  if (DECO?.mosaik && !lo) {
    // Die Einlage ersetzt das flache Band im Randstein. Dieselbe Teilung hält beide Fugen dicht.
    b.F.lathe(0, 0, 0, [[r, 0], [r, h - 0.035], [r - 0.035, h]], kerb, { ...geo, top: false, ks: [0.8, 0.95, 1] });
    b.F.lathe(0, 0, 0, [[r - 0.26, h], [r - 0.29, h - 0.012]], kerb, { ...geo, top: false, ks: [1, 0.9] });
    const farben = DECO.farben.map((f) => mix(f, kerb, 0.28));
    const punkt = (i, radius) => [Math.sin(i * TAU / seg) * radius * (o.sx ?? 1), h, Math.cos(i * TAU / seg) * radius * (o.sz ?? 1)];
    for (let i = 0; i < seg; i++) {
      const p = punkt(i, r - 0.035);
      const q = punkt(i + 1, r - 0.035);
      const innen = punkt(i + 1, r - 0.26);
      const start = punkt(i, r - 0.26);
      const ton = farben[i % 2];
      if (DECO.mosaik === 'streifen') b.F.quad(p, q, innen, start, ton);
      else if (DECO.mosaik === 'zacken') {
        b.F.poly([p, q, innen], ton);
        b.F.poly([innen, start, p], kerb);
      } else {
        const ecken = [p, q, innen, start];
        const mitte = ecken.map((u, j) => u.map((v, k) => (v + ecken[(j + 1) % 4][k]) / 2));
        b.F.poly(mitte, ton);
        ecken.forEach((v, j) => b.F.poly([v, mitte[j], mitte[(j + 3) % 4]], kerb));
      }
    }
  } else {
    b.F.lathe(0, 0, 0, [[r, 0], [r, h - 0.035], [r - 0.035, h], [r - 0.26, h], [r - 0.29, h - 0.012]], kerb, { ...geo, top: false, ks: [0.8, 0.95, 1, 1, 0.9] });
  }
  const y = h - 0.012;
  const rings = lo ? [r - 0.29, 0] : [r - 0.29, r * 0.78, r * 0.74, r * 0.5, r * 0.46, 0];
  const cols = lo ? [a] : [a, c, a, c, a];
  b.F.lathe(0, 0, 0, rings.map((rr) => [rr, y]), cols, { ...geo, top: false, ks: rings.map((_, i) => 0.97 + (i % 2) * 0.03) });
}

/**
 * Rundes Becken (Sockel, Wand, Lippe, innen Wand und Boden): Außenradius r, Höhe h, Randbreite o.t, Bodentiefe unter
 * der Randoberkante o.depth. o.oct: achteckig mit einer Seite nach vorn, o.n: n-eckig ebenso. Gibt den Radius der Wasserfläche
 * zurück.
 */
export function basin(b, x, y, z, r, h, o = {}) {
  const t = o.t ?? 0.3;
  const lip = o.lip ?? 0.07;
  const depth = o.depth ?? 0.42;
  const col = o.col ?? STONE;
  const n = o.oct ? 8 : o.n;
  const shape = n ? { seg: n, facet: true, a0: Math.PI / n, a1: Math.PI / n + TAU } : { seg: o.seg ?? segs(r, b.lod > 0) };
  const prof = [[r + 0.07, 0], [r + 0.07, h * 0.18], [r, h * 0.25], [r, h - 0.15], [r + lip, h - 0.1], [r + lip, h], [r - t, h], [r - t, h - depth]];
  const cols = [col, col, col, col, col, col, col, FLOOR];
  b.F.lathe(x, y, z, prof, cols, { ...shape, sx: o.sx, sz: o.sz, ks: [0.8, 0.88, 0.94, 1, 1, 1.05, 0.92, 0.9] });
  return r - t - 0.01;
}

/** Schale auf einem Schaft: flach, mit Lippe und Boden; Ursprung an der Unterseite. Gibt [Wasserhöhe, Wasserradius] zurück. */
export function bowl(b, x, y, z, r, o = {}) {
  const h = r * 0.36;
  const col = o.col ?? SAND;
  const prof = [[r * 0.2, 0], [r * 0.62, h * 0.22], [r * 0.92, h * 0.62], [r, h * 0.94], [r * 0.98, h], [r * 0.9, h], [r * 0.84, h * 0.66]];
  b.F.lathe(x, y, z, prof, [col, col, col, col, col, col, FLOOR], { seg: o.seg ?? segs(r * 1.4, b.lod > 0), ks: [0.74, 0.84, 0.95, 1.02, 1.05, 0.95, 0.9], bottom: b.lod === 0 });
  return [y + h * 0.86, r * 0.87];
}

/** Rohr aus der Säule mit Strahl ins Becken: Richtung a (rad), Start-Radius r0, Höhe y; landet auf wy. */
export function spout(b, a, r0, y, wy, o = {}) {
  const { F, W } = b;
  const s = Math.sin(a);
  const c = Math.cos(a);
  const len = o.len ?? 0.45;
  const r1 = r0 + len;
  const dick = b.kraft ?? 1; // kräftigerer Auslauf an diesem Ort (brunnen-ankunft.js, Part.jet), das Rohr passt dazu
  const rohr = (o.pipe ?? 0.045) * dick;
  F.rod([s * (r0 - 0.08), y, c * (r0 - 0.08)], [s * r1, y - 0.03, c * r1], rohr, o.col ?? IRON, { seg: 8, caps: true });
  if (b.lod === 0 && o.tip !== false) F.ball(s * r1, y - 0.03, c * r1, rohr * 1.35, o.col ?? IRON, { ws: 8, hs: 4 });
  const v = o.v ?? 1.5;
  const ab = r1 + 0.03 + rohr * 1.35 * (1 - 1 / dick); // vor der Kugel am Ende, auch wenn das Rohr dicker ist
  const hit = b.W.jet([s * ab, y - 0.035, c * ab], [s * v, o.vy ?? 0.15, c * v], wy, o.r ?? 0.034, JET, { n: b.lod ? 4 : o.n ?? 9, seg: b.lod ? 3 : o.seg ?? 6, ph: a * 3 });
  W.splash(hit[0], wy + 0.012, hit[2], 0.05, 0.42, SURF, { T: 1.3, ph: a });
  if (o.tip !== false) W.splash(hit[0], wy + 0.012, hit[2], 0.05, 0.42, SURF, { T: 1.3, ph: a + 0.5 });
  return hit;
}

/** Senkrechte Fontäne: Röhre bis zum Scheitel (Höhe top über der Düse), darum Tropfen, die wieder herabfallen. */
export function fountainJet(b, x, y, z, top, wy, rnd, o = {}) {
  const { W } = b;
  const v = Math.sqrt(2 * 9.81 * top);
  const r = o.r ?? 0.045;
  W.jet([x, y, z], [0, v, 0], wy, r, JET, { apex: true, n: b.lod ? 3 : 8, seg: b.lod ? 4 : 7, r1: r * 1.2, ph: x * 5 + z * 3, pulse: 0.35 });
  const size = o.size ?? 0.028 + top * 0.004;
  W.drops([x, y + top * 0.25, z], [0, v * 0.87, 0], wy, o.drops ?? Math.round(6 + top * 4), JET, rnd, { spread: o.spread ?? 0.14 + top * 0.07, size, spreadY: 0.12, duese: [y, r * 1.8 + size] });
}

/** Kleiner sitzender Bär (Brunnenfigur), Blick nach +z, Höhe etwa 0,9 · s. */
export function bear(b, x, y, z, s, col) {
  const { F } = b;
  const lo = b.lod > 0;
  const ws = lo ? 6 : 12;
  const hs = lo ? 4 : 8;
  F.ball(x, y + 0.3 * s, z, 0.3 * s, col, { ws, hs, sy: 1.05 });
  F.ball(x, y + 0.72 * s, z + 0.02 * s, 0.22 * s, col, { ws, hs });
  if (lo) return;
  for (const k of [-1, 1]) {
    F.ball(x + k * 0.16 * s, y + 0.92 * s, z, 0.08 * s, col, { ws: 8, hs: 5 });
    F.ball(x + k * 0.16 * s, y + 0.925 * s, z + 0.04 * s, 0.045 * s, mix(col, 0x8a5a1c, 0.35), { ws: 6, hs: 4 });
    F.ball(x + k * 0.25 * s, y + 0.4 * s, z + 0.14 * s, 0.1 * s, col, { ws: 8, hs: 5 });
    F.ball(x + k * 0.17 * s, y + 0.1 * s, z + 0.26 * s, 0.11 * s, col, { ws: 8, hs: 5 });
  }
  F.ball(x, y + 0.68 * s, z + 0.19 * s, 0.09 * s, mix(col, 0xffffff, 0.45), { ws: 8, hs: 5 });
  F.ball(x, y + 0.71 * s, z + 0.27 * s, 0.03 * s, CITY.ink, { ws: 6, hs: 4 });
  for (const k of [-1, 1]) F.ball(x + k * 0.09 * s, y + 0.79 * s, z + 0.18 * s, 0.025 * s, CITY.ink, { ws: 6, hs: 4 });
}

/** Wasserspeier-Frosch auf dem Beckenrand, schaut zur Beckenmitte (−r-Richtung des Winkels a) und spuckt hinein. */
export function frog(b, a, r, y, wy) {
  const { F, W } = b;
  const lo = b.lod > 0;
  b.at(Math.sin(a) * r, y, Math.cos(a) * r, a + Math.PI, () => {
    const green = 0x6fbf5a;
    F.ball(0, 0.15, -0.05, 0.22, green, { ws: lo ? 6 : 9, hs: lo ? 4 : 5, sy: 0.7, sz: 1.2 });
    F.ball(0, 0.27, 0.13, 0.17, green, { ws: lo ? 6 : 9, hs: lo ? 4 : 5, sy: 0.72 });
    if (!lo) {
      for (const k of [-1, 1]) {
        F.ball(k * 0.1, 0.39, 0.13, 0.065, PAL.frame, { ws: 6, hs: 4 });
        F.ball(k * 0.1, 0.4, 0.185, 0.03, CITY.ink, { ws: 5, hs: 3 });
        F.ball(k * 0.2, 0.08, -0.04, 0.12, mix(green, 0x2f5f43, 0.25), { ws: 6, hs: 3, sy: 0.6, sz: 1.3 });
        F.ball(k * 0.13, 0.04, 0.2, 0.06, green, { ws: 5, hs: 3, sy: 0.5 });
      }
      F.ball(0, 0.2, 0.22, 0.09, mix(green, 0xffffff, 0.5), { ws: 6, hs: 3, sy: 0.6 });
    }
    const hit = W.jet([0, 0.27, 0.29], [0, 1.5, 1.9], wy - y, 0.03, JET, { n: lo ? 4 : 8, seg: lo ? 3 : 6, ph: a * 2 });
    W.splash(hit[0], wy - y + 0.012, hit[2], 0.05, 0.4, SURF, { T: 1.2, ph: a });
  });
}

/** Kleines Emailleschild (Text als Tafel, siehe plaque), hier nur der Rahmen: w × h, Unterkante y, Wandebene z. */
export function plaqueRim(b, x, y, z, w, h) {
  b.F.rbox(x, y - 0.03, z + 0.0125, w + 0.06, h + 0.06, 0.025, 0.01, IRON, { seg: 2, ks: [0.9, 1], prof: [[0, 0], [0, h + 0.06]] });
}
/** Text des Emailleschilds als eigenes Mesh: blau, weißer Rand, zwei Zeilen; Mitte bei (x, y + h/2, z). */
export function plaque(kit, key, lines, x, y, z, w, h) {
  const m = textPanel(kit.core, 'plaque:' + key, w, h, 512, (ctx, cw, ch) => {
    ctx.fillStyle = '#fdfbf5';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#1f4f96';
    ctx.fillRect(7, 7, cw - 14, ch - 14);
    ctx.strokeStyle = '#fdfbf5';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, cw - 36, ch - 36);
    ctx.fillStyle = '#fdfbf5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(ctx, lines[0], Math.round(ch * 0.3), cw - 64);
    ctx.fillText(lines[0], cw / 2, ch * 0.37);
    ctx.font = `bold ${Math.round(ch * 0.24)}px ${FONT}`;
    fitFont(ctx, lines[1], Math.round(ch * 0.24), cw - 64);
    ctx.fillText(lines[1], cw / 2, ch * 0.69);
  });
  m.position.set(x, y + h / 2, z + 0.029);
  return m;
}

/** Löwen- oder Faunsmaske (Mascaron) auf einer Wand, schaut nach +z; s = Maßstab. */
export function mask(b, x, y, z, s, col) {
  const { F } = b;
  const near = b.lod === 0;
  F.ball(x, y, z, 0.17 * s, col, { ws: near ? 12 : 8, hs: near ? 7 : 5, sz: 0.45 });
  if (!near) return;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    F.ball(x + Math.sin(a) * 0.16 * s, y + Math.cos(a) * 0.16 * s, z + 0.01, 0.055 * s, mix(col, CITY.woodDark, 0.12 * (i % 2)), { ws: 6, hs: 4, sz: 0.6 });
  }
  F.ball(x, y - 0.01 * s, z + 0.06 * s, 0.1 * s, mix(col, 0xffffff, 0.25), { ws: 10, hs: 6, sz: 0.7 });
  for (const k of [-1, 1]) F.ball(x + k * 0.04 * s, y + 0.04 * s, z + 0.12 * s, 0.017 * s, CITY.ink, { ws: 5, hs: 3 });
  F.ball(x, y - 0.03 * s, z + 0.15 * s, 0.025 * s, mix(col, CITY.ink, 0.4), { ws: 6, hs: 4 });
}

/** Während ein Ortsbrunnen gebaut wird: { fig, figOpt (Spielart der Figur), statue (Umfärben der Figur), placed, form (Bauform, brunnenpass.js) }. */
let DECO = null;
/** Ortsbrunnen im Bau setzen (fountains.js makeTownFountain), null beendet ihn. */
export function setDeco(d) {
  DECO = d;
}
/** Der Ortsbrunnen im Bau (wie bei setDeco) oder null. */
export function currentDeco() {
  return DECO;
}

const hsv = (hex) => {
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  const s = v ? d / v : 0;
  let h = 0;
  if (d) h = v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, v];
};
const fromHsv = (h, s, v) => {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  const c = (x) => Math.round(Math.min(1, Math.max(0, x)) * 255);
  return (c(f(5)) << 16) | (c(f(3)) << 8) | c(f(1));
};
const lum = (hex) => (0.3 * ((hex >> 16) & 255) + 0.59 * ((hex >> 8) & 255) + 0.11 * (hex & 255)) / 255;

/** Stein-Umfärbung: helle, wenig gesättigte Töne von Grau über Sand bis Rot werden zum Stein des Orts. */
export function stoneRecol(target) {
  const [th, ts, tv] = hsv(target);
  const memo = new Map();
  return (hex) => {
    let out = memo.get(hex);
    if (out !== undefined) return out;
    const [h, s, v] = hsv(hex);
    const stone = v >= 0.55 && ((s <= 0.47 && (h <= 62 || h >= 345)) || s <= 0.07);
    out = stone ? fromHsv(th, Math.min(1, ts * Math.min(1.1, Math.max(0.4, 0.45 + (0.4 * s) / 0.3))), Math.min(1, (tv * v) / 0.86 + 0.04)) : hex;
    memo.set(hex, out);
    return out;
  };
}

// Fassungen der Figuren: einfarbig nach der Helligkeit (Bronze, Gold, dunkle Bronze, Stein) oder bunt bemalt
const STATUE = { bronze: 0xb07c46, gold: 0xf0c04a, dunkel: 0x6f8f7e, stein: 0xece6d8, rotstein: 0xc27a64 };
export function statueRecol(mat, stone, robe) {
  const memo = new Map();
  if (mat === 'bunt') return (hex) => (hex === 0xffffff ? robe : hex);
  const base = mat === 'stein' && stone ? mix(stone, 0xffffff, 0.35) : STATUE[mat] ?? STATUE.bronze;
  const [bh, bs, bv] = hsv(base);
  return (hex) => {
    let out = memo.get(hex);
    if (out === undefined) {
      const l = hex === 0xffffff ? 0.82 : lum(hex);
      out = fromHsv(bh, bs * (mat === 'gold' ? 1 : 0.9), Math.min(1, bv * (0.5 + 0.62 * l)));
      memo.set(hex, out);
    }
    return out;
  };
}

/** Die Figur des Ortsbrunnens auf (x, y, z), so hoch wie h (in ihrer Fassung gefärbt). */
export function figureAt(b, x, y, z, ry, h) {
  const rc = b.recol;
  b.recol = DECO.statue;
  placeFigure(b, DECO.fig, x, y, z, ry, h * (FIG_H[DECO.fig] ?? 1) * (DECO.statur ?? 1), DECO.figOpt);
  b.recol = rc;
  DECO.placed = true;
}
// Figuren, die breit oder flach sind, dürfen niedriger sein als Menschen
const FIG_H = { kogge: 0.85, krone: 0.85, ochse: 0.75, pferd: 0.85, adler: 0.8, gans: 0.8, baer: 0.85, loewe: 0.85, fisch: 0.8, zahnrad: 0.85, globus: 0.8, zirbel: 0.75, anker: 0.85, hahn: 0.8 };

/**
 * Obenauf (Säule, Brunnenstock, Kuppel, Giebel): steht im Ortsbrunnen eine Figur, kommt sie hierher (auf einen kleinen
 * Sockel o.ped, Radius o.pr), sonst zeichnet fallback, was die Art dort sonst trägt.
 */
export function topFig(b, x, y, z, h, fallback, o = {}) {
  if (!DECO || !DECO.fig) {
    if (fallback) fallback();
    return;
  }
  let yy = y;
  if (o.ped) {
    const pr = o.pr ?? 0.15;
    b.F.lathe(x, y, z, [[pr * 0.8, 0], [pr * 0.7, o.ped * 0.4], [pr, o.ped * 0.85], [pr * 1.12, o.ped]], o.col ?? STONE, { seg: b.lod ? 8 : 14, ks: [0.85, 0.95, 1, 1.05] });
    yy += o.ped;
  }
  figureAt(b, x, yy, z, o.ry ?? 0, h);
}

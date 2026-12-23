// Stadt-Baukasten, Teil Brunnen: die erste Familie: Dorfbrunnen, Marktbrunnen, Schalenbrunnen, Wasserspiel, Prachtbrunnen,
// Wandbrunnen, Trinkbrunnen, Fontäne im Teich (mit den Spielarten der Nebenbrunnen), der Ursprung und der Endgegner.
// Aus fountains.js gelöst; dieselben Regeln wie dort (Kopf von fountains.js).
import { PAL, CITY, mix, rng } from './citycore.js';
import { tub, moss, pigeon, duck, blossom, bench, BLOOM } from './parts.js';
import { seerose } from './blumen.js';
import { figur, kreis } from './brunnen-bauteile.js';
import { placeFigure } from './brunnenfiguren.js';
import { DRINK_V, POND_V, JETS_V, variantName } from './nebenbrunnen.js';
import { FLOOR, GRANITE, IRON, JET, SAND, STONE, SURF, TAU, basin, bear, bowl, fountainJet, frog, mask, paving, plaque, plaqueRim, segs, spout, statueRecol, topFig, currentDeco } from './brunnen-formen.js';

/** Die Arten dieser Familie, in der Reihenfolge der Anmeldung (fountains.js setzt die Familien zusammen). */
const defs = {};
const BRASS = 0xc99a3e; // Messing (Speier des Marktbrunnens)

// --- 1. Dorfbrunnen: Steintrog mit Brunnenstock, Auslauf und Schwengel -----------------------------------------
defs.fountainTrough = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(11);
    paving(b, 2.5, { sx: 1.12, sz: 0.74 });
    const th = 0.74;
    const y0 = 0.1;
    // Trog: Wand, Lippe, innen Wand und Boden
    F.rbox(0.38, y0, 0, 2.5, th, 1.04, 0.16, [STONE, STONE, STONE, STONE, STONE, FLOOR], { prof: [[0.03, 0], [0, 0.08], [0, th - 0.05], [0.02, th], [0.16, th], [0.16, th - 0.3]], ks: [0.8, 0.9, 1, 1.04, 0.95, 0.85], seg: near ? 4 : 2 });
    const wy = y0 + th - 0.1;
    W.poolRect(0.38, wy, 0, 2.2, 0.74, SURF, { c: [-0.68, 0], rings: 0.9 });
    // Brunnenstock mit Kappe und Kugel
    if (currentDeco()?.form?.rund) {
      F.lathe(-1.3, y0, 0, [[0.33, 0], [0.33, 0.19], [0.24, 0.26], [0.21, 1.34], [0.31, 1.42], [0.31, 1.5], [0.15, 1.7]], STONE, { seg: near ? 18 : 10 });
      for (const y of [0.31, 1.31]) F.torus(-1.3, y0 + y, 0, 0.228, 0.034, BRASS);
    } else {
      F.rbox(-1.3, y0, 0, 0.46, 1.5, 0.46, 0.08, STONE, { prof: [[0.02, 0], [0, 0.1], [0, 1.38], [-0.05, 1.42], [-0.05, 1.5]], ks: [0.8, 0.9, 1, 1, 1.03] });
      F.frust(-1.3, y0 + 1.5, 0, 0.5, 0.5, 0.2, 0.2, 0.2, STONE, { skip: 'b' });
    }
    topFig(b, -1.3, y0 + 1.7, 0, 0.66, () => F.ball(-1.3, y0 + 1.84, 0, 0.16, STONE, { ws: near ? 12 : 8, hs: near ? 7 : 5 }));
    // Auslauf
    F.rod([-1.1, 1.2, 0], [-0.6, 1.2, 0], 0.042, IRON, { seg: 8 });
    F.rod([-0.62, 1.215, 0], [-0.5, 1.07, 0], 0.046, IRON, { seg: 8, caps: true });
    const hit = W.jet([-0.51, 1.07, 0], [0.5, -0.75, 0], wy, 0.032, JET, { n: near ? 7 : 3, seg: near ? 6 : 3, r1: 0.044 });
    W.splash(hit[0], wy + 0.012, 0, 0.05, 0.36, SURF, { T: 1.1 });
    W.splash(hit[0], wy + 0.012, 0, 0.05, 0.36, SURF, { T: 1.1, ph: 0.5 });
    W.drops([hit[0], wy + 0.02, 0], [0, 1.0, 0], wy, 5, JET, rnd, { spread: 0.3, size: 0.018 });
    // Schwengel
    F.rod([-1.3, 1.36, -0.23], [-1.3, 1.5, -0.42], 0.03, IRON, { seg: 6 });
    F.rod([-1.3, 1.5, -0.42], [-1.3, 1.02, -0.74], 0.028, IRON, { seg: 6 });
    F.ball(-1.3, 1.0, -0.76, 0.06, IRON, { ws: 8, hs: 4 });
    if (near) {
      // Geranien im Kasten, Eimer, Moos, eine Taube auf dem Rand
      F.rbox(0.7, y0 + th - 0.36, 0.6, 1.3, 0.22, 0.22, 0.04, CITY.woodDark, { seg: 2 });
      for (let i = 0; i < 6; i++) blossom(b, 0.16 + i * 0.22, y0 + th - 0.08 + (i % 2) * 0.04, 0.6, 0.11, i % 3 === 1 ? CITY.leaf : [PAL.red, 0xf4a6c0][i % 2]);
      F.lathe(1.95, y0, 0.55, [[0.13, 0], [0.17, 0.3], [0.16, 0.3], [0.12, 0.02]], PAL.steel, { seg: 12, ks: [0.8, 1, 0.9, 0.7] });
      b.xf([1.95, y0 + 0.28, 0.55], [-Math.PI / 2 + 0.95, 0.6, 0], 1, () => F.torus(0, 0, 0, 0.17, 0.012, IRON, { seg: 10, tube: 4, a0: -1.45, a1: 1.45 }));
      moss(b, -1.55, y0, 0.32, 0.24);
      moss(b, 1.6, y0, -0.6, 0.2);
      pigeon(b, 1.35, y0 + th, 0.42, 2.3);
    }
    return { w: 5.6, d: 3.7, h: 2.1, r: 2.8, title: 'Dorfbrunnen', size: 'dorf', water: wy, cam: { pos: [1.3, 1.2, 3.4], look: [-0.2, 0.95, 0] } };
  },
};

// --- 2. Marktbrunnen: rundes Becken, Säule mit vier Röhren, obenauf eine kleine goldene Figur ---------------------
function marketFountain(b, o = {}) {
  const { F } = b;
  const near = b.lod === 0;
  const stone = o.stone ?? SAND;
  const R = o.R ?? 2.5;
  paving(b, R + 1.7);
  const by = 0.24;
  const bh = 0.82;
  F.lathe(0, 0.088, 0, [[R + 0.36, 0], [R + 0.36, 0.1], [R + 0.3, by - 0.088]], mix(stone, STONE, 0.5), o.oct ? { seg: 8, facet: true, a0: Math.PI / 8, a1: Math.PI / 8 + TAU } : { seg: segs(R, !near), ks: [0.82, 0.95, 1] });
  const rw = basin(b, 0, by, 0, R, bh, { col: stone, t: 0.34, oct: o.oct });
  const wy = by + bh - 0.13;
  // Säule: Sockel mit Gesims, Schaft, Kapitell
  const ch = o.ch ?? 3.3;
  const cs = o.oct ? { seg: 8, facet: true, a0: Math.PI / 8, a1: Math.PI / 8 + TAU } : { seg: near ? 20 : 10 };
  F.lathe(0, by, 0, [[0.66, 0], [0.66, 0.95], [0.72, 1.0], [0.72, 1.1], [0.5, 1.16], [0.36, 1.34], [0.3, ch - 0.34], [0.4, ch - 0.2], [0.54, ch - 0.12], [0.54, ch], [0.3, ch + 0.05]], stone, { ...cs, ks: [0.72, 0.9, 0.95, 1, 0.96, 0.94, 1, 1, 1, 1.04, 1] });
  b.W.pool(0, wy, 0, rw, SURF, { r0: 0.6, hit: 1.56, rings: 1, seg: o.oct ? 8 : segs(R, !near), a0: o.oct ? Math.PI / 8 : 0, a1: o.oct ? Math.PI / 8 + TAU : TAU });
  const ns = o.spouts ?? 4;
  // Speier (brunnenpass.js SPEIER): schlichtes Eisenrohr, Messingrohr mit Knauf oder Rohr aus einem Löwenmaul
  const brass = o.speier === 'messing';
  for (let i = 0; i < ns; i++) {
    const a = (i / ns) * TAU + Math.PI / ns;
    if (o.speier === 'loewe') {
      const sy = by + 1.8;
      b.at(Math.sin(a) * 0.335, sy, Math.cos(a) * 0.335, a, () => mask(b, 0, 0, 0, 0.95, BRASS));
      spout(b, a, 0.5, sy - 0.03, wy, { len: 0.3, v: 1.5, col: o.spoutCol });
    } else spout(b, a, 0.42, by + 1.78, wy, { len: 0.42, v: 1.55, col: brass ? BRASS : o.spoutCol, pipe: brass ? 0.05 : undefined });
  }
  if (near) {
    // Blumenschmuck auf dem Sockelgesims, Moos am Fuß, Tauben
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      blossom(b, Math.sin(a) * 0.6, by + 1.18 + (i % 2) * 0.04, Math.cos(a) * 0.6, i % 2 ? 0.12 : 0.15, i % 2 ? CITY.leaf : [PAL.red, PAL.signYellow, 0xf4a6c0][(i / 2) % 3]);
    }
    moss(b, R * 0.8, 0.1, R * 0.72, 0.26);
    moss(b, -R - 0.2, 0.1, 0.5, 0.22);
    pigeon(b, Math.sin(2.2) * (R - 0.12), by + bh, Math.cos(2.2) * (R - 0.12), 0.6);
    pigeon(b, Math.sin(-0.9) * (R + 1.0), 0.1, Math.cos(-0.9) * (R + 1.0), 2.4, 0xb8bec6);
  }
  return { R, by, bh, wy, ch: by + ch + 0.05 };
}
defs.fountainMarket = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84,
  make(b) {
    const m = marketFountain(b, currentDeco()?.form ?? {});
    topFig(b, 0, m.ch, 0, 1.2, () => bear(b, 0, m.ch, 0, 0.95, CITY.gold));
    return { w: 8.4, d: 8.4, h: m.ch + 0.95, r: 4.2, title: 'Marktbrunnen', size: 'klein', water: m.wy, cam: { pos: [1.2, 1.2, 5.3], look: [0, 2.3, 0] } };
  },
};

// --- 3. Schalenbrunnen: drei Stufen, das Wasser fällt in Fäden von Schale zu Schale ------------------------------
defs.fountainBowls = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(23);
    const stone = CITY.redStone;
    const pale = mix(CITY.redStone, 0xffffff, 0.35);
    paving(b, 4.3);
    const R = 2.7;
    // (achteckig, wo der Brunnenpass es sagt: brunnenpass.js formOf)
    const oct = !!currentDeco()?.form?.oct;
    const rw = basin(b, 0, 0.1, 0, R, 0.7, { col: pale, t: 0.32, oct });
    const wy = 0.1 + 0.7 - 0.12;
    F.lathe(0, 0.1, 0, [[0.6, 0], [0.6, 0.62], [0.5, 0.72], [0.3, 0.9], [0.22, 1.5], [0.3, 1.68]], stone, { seg: near ? 18 : 10, top: false, ks: [0.7, 0.9, 0.95, 0.95, 1, 0.9] });
    const [w1, r1] = bowl(b, 0, 1.7, 0, 1.5, { col: pale });
    F.lathe(0, 1.95, 0, [[0.3, 0], [0.2, 0.2], [0.16, 0.9], [0.22, 1.04]], stone, { seg: near ? 16 : 8, top: false, ks: [0.8, 0.95, 1, 0.9] });
    const [w2, r2] = bowl(b, 0, 2.95, 0, 0.85, { col: pale });
    // Knospe als Spitze, daraus sprudelt es
    const bud = () => F.lathe(0, 3.05, 0, [[0.12, 0], [0.1, 0.3], [0.17, 0.42], [0.12, 0.6], [0.05, 0.66]], stone, { seg: near ? 14 : 8, ks: [0.8, 1, 1, 1.05, 1] });
    W.pool(0, wy, 0, rw, SURF, { r0: 0.55, hit: 1.78, rings: 1, seg: oct ? 8 : segs(R, !near), a0: oct ? Math.PI / 8 : 0, a1: oct ? Math.PI / 8 + TAU : TAU });
    W.pool(0, w1, 0, r1, SURF, { r0: 0.2, hit: 0.98, rings: 1, seg: segs(1.5, !near) });
    W.pool(0, w2, 0, r2, SURF, { r0: 0.1, hit: 0.2, rings: 1, seg: segs(0.85, !near) });
    topFig(b, 0, 3.05, 0, 0.95, () => {
      bud();
      fountainJet(b, 0, 3.68, 0, 0.42, w2, rnd, { r: 0.045, drops: 8, spread: 0.3 });
    }, { ped: 0.3, pr: 0.15, col: stone });
    // Wasserfäden von Schale zu Schale
    const strands = (n, r, y, yEnd, v, a0) => {
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * TAU;
        const s = Math.sin(a);
        const c = Math.cos(a);
        const hit = W.jet([s * r, y, c * r], [s * v, 0.1, c * v], yEnd, 0.028, JET, { n: near ? 6 : 2, seg: near ? 5 : 3, r1: 0.04, ph: i * 1.7 });
        if (i % 2 === 0) W.splash(hit[0], yEnd + 0.012, hit[2], 0.04, 0.34, SURF, { T: 1.1, ph: i * 0.31 });
      }
    };
    const faeden = currentDeco()?.form?.faeden;
    strands(faeden ?? (near ? 8 : 6), 0.84, 3.25, w1, 0.3, 0.2);
    strands(faeden ? 2 * faeden : near ? 14 : 8, 1.49, 2.22, wy, 0.5, 0);
    if (near) {
      moss(b, 2.1, 0.1, -2.0, 0.26);
      moss(b, -2.6, 0.1, 1.2, 0.22);
      const pr = oct ? R * Math.cos(Math.PI / 8) - 0.14 : R - 0.1;
      pigeon(b, Math.sin(4) * pr, 0.8, Math.cos(4) * pr, 2.5, 0xe8e2d8);
      tub(b, 3.55, 0.1, 1.2, 0.36, [PAL.red, 0xf4a6c0]);
      tub(b, -3.5, 0.1, -1.4, 0.36, [PAL.signYellow, PAL.orange]);
    }
    return { w: 8.6, d: 8.6, h: 3.9, r: 4.3, title: 'Schalenbrunnen', size: 'klein', water: wy, cam: { pos: [1.1, 1.2, 5.6], look: [0, 1.9, 0] } };
  },
};

// --- 4. Wasserspiel: Fontänen steigen direkt aus dem Pflaster ----------------------------------------------------
// Spielarten (nebenbrunnen.js JETS_V): Muster der Düsen (Ring, Raster, Doppelring, Spirale, Kreuz), Pflaster, Mitte
// (hoher Strahl, Edelstahlkugel oder frei). Grundfläche immer dieselbe.
const JETS_PAVE = { granit: GRANITE, sand: mix(SAND, 0xffffff, 0.15), rot: mix(CITY.redStone, 0xffffff, 0.3), blau: 0x8193a3 };
/** Düsen eines Musters: [x, z, Höhe des Strahls]. */
function jetPattern(pat) {
  const out = [];
  const polar = (a, r, h) => out.push([Math.sin(a) * r, Math.cos(a) * r, h]);
  if (pat === 'raster') {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) out.push([i * 1.5, j * 1.5, (i + j) % 2 ? 1.2 : 2.3]);
  } else if (pat === 'doppel') {
    for (let i = 0; i < 6; i++) polar((i / 6) * TAU + Math.PI / 6, 1.1, 1.0);
    for (let i = 0; i < 10; i++) polar((i / 10) * TAU, 2.6, i % 2 ? 1.5 : 2.2);
  } else if (pat === 'spirale') {
    for (let i = 0; i < 12; i++) polar(i * 0.95, 0.85 + i * 0.18, 0.6 + i * 0.2);
  } else if (pat === 'kreuz') {
    for (let k = 0; k < 4; k++) [[1.0, 2.4], [1.9, 1.6], [2.8, 0.9]].forEach(([r, h]) => polar((k / 4) * TAU + Math.PI / 4, r, h));
  } else {
    const ring = [1.3, 2.6, 1.9, 0.9, 2.2, 1.5, 2.8, 1.1];
    for (let i = 0; i < 8; i++) polar((i / 8) * TAU, 1.9, ring[i]);
  }
  return out;
}
function jetsFountain(b, v) {
  const { F, W } = b;
  const near = b.lod === 0;
  const rnd = rng(41);
  const plate = JETS_PAVE[v.pave] ?? GRANITE;
  // Platte mit hellem Randstreifen; in der Mitte steht ein dünner Wasserfilm
  paving(b, 4.6, { col: mix(PAL.stone, 0xffffff, 0.1), h: 0.07 });
  F.lathe(0, 0, 0, [[4.1, 0.058], [4.1, 0.075], [0, 0.075]], plate, { seg: segs(4.1, !near), top: false, ks: [0.9, 0.96, 0.96] });
  const wy = 0.085;
  const film = mix(SURF, plate, 0.4);
  W.pool(0, wy, 0, 3.3, film, { hit: 1.9, rings: 1, seg: segs(3.3, !near) });
  jetPattern(v.pat).forEach(([x, z, h], i) => {
    F.cyl(x, 0.075, z, 0.1, 0.09, 0.03, PAL.steel, { seg: 10 });
    fountainJet(b, x, 0.09, z, h, wy, rnd, { r: 0.045 });
    if (near || i % 2 === 0) W.splash(x, wy + 0.012, z, 0.08, 0.5, film, { T: 1.2, ph: i * 0.37 });
  });
  let h = 3.6;
  if (v.centre === 'jet') {
    F.cyl(0, 0.075, 0, 0.12, 0.11, 0.03, PAL.steel, { seg: 10 });
    fountainJet(b, 0, 0.09, 0, 3.4, wy, rnd, { r: 0.06, drops: 22 });
  } else if (v.centre === 'kugel') {
    // blanke Edelstahlkugel auf flachem Sockel, oben sprudelt es heraus und läuft als Film herab
    F.cyl(0, 0.075, 0, 0.42, 0.46, 0.12, plate, { seg: near ? 20 : 10 });
    F.ball(0, 0.75, 0, 0.58, mix(PAL.steel, 0xffffff, 0.25), { ws: near ? 24 : 12, hs: near ? 14 : 7 });
    fountainJet(b, 0, 1.33, 0, 0.35, 0.75, rnd, { r: 0.05, drops: 10, spread: 0.35 });
    if (near) for (let i = 0; i < 10; i++) W.jet([Math.sin((i / 10) * TAU) * 0.2, 1.31, Math.cos((i / 10) * TAU) * 0.2], [Math.sin((i / 10) * TAU) * 0.55, 0.2, Math.cos((i / 10) * TAU) * 0.55], wy, 0.02, JET, { n: 6, seg: 4, r1: 0.03, ph: i });
    h = 1.8;
  }
  // Sitzwürfel mit Holzauflage am Rand, dazu Lichtpunkte im Pflaster
  for (let i = 0; i < 3; i++) {
    const a = 2.2 + i * 0.75;
    b.at(Math.sin(a) * 4.0, 0.07, Math.cos(a) * 4.0, a, () => {
      F.rbox(0, 0, 0, 0.9, 0.42, 0.9, 0.1, STONE, { seg: 2, ks: [0.84, 1], prof: [[0, 0], [0, 0.42]] });
      if (near) F.rbox(0, 0.42, 0, 0.8, 0.05, 0.8, 0.08, CITY.wood, { seg: 2 });
    });
  }
  if (near) for (let i = 0; i < 16; i++) F.ball(Math.sin((i / 16) * TAU) * 3.75, 0.072, Math.cos((i / 16) * TAU) * 3.75, 0.07, 0xfff1c8, { ws: 8, hs: 2, sy: 0.35, lat: [0, Math.PI / 2], flat: true, k: 1.15 });
  return jetsInfo(v, h);
}
function jetsInfo(v, h = v.centre === 'kugel' ? 1.8 : 3.6) {
  const top = Math.max(h, ...jetPattern(v.pat).map(([, , jh]) => jh));
  return { w: 9.2, d: 9.2, h: Math.max(3.6, top), r: 4.6, title: v.t, size: 'stadt', water: 0.085, flat: true, cam: { pos: [1.4, 1.2, 4.6], look: [0, 1.3, 0] } };
}
defs.fountainJets = { kind: 'fountain', far: true, fade: 1.2, low: 0.88, make: (b) => jetsFountain(b, JETS_V[currentDeco()?.form?.muster ?? 0]) };

// --- 5. Prachtbrunnen: zwei Becken, Schale, hohe Mittelfontäne, Bogenstrahlen und vier Frösche -------------------
function grandBase(b, R, stone, rim, o = {}) {
  const { F } = b;
  paving(b, R + 1.9);
  const shape = o.oct ? { seg: 8, facet: true, a0: Math.PI / 8, a1: Math.PI / 8 + TAU } : { seg: segs(R + 1, b.lod > 0) };
  F.lathe(0, 0.088, 0, [[R + 0.5, 0], [R + 0.5, 0.12], [R + 0.44, 0.162]], mix(stone, STONE, 0.5), { ...shape, ks: [0.82, 0.95, 1] });
  return basin(b, 0, 0.25, 0, R, 0.66, { col: rim, t: 0.46, lip: 0.09, oct: o.oct });
}
defs.fountainGrand = {
  kind: 'fountain', far: true, fade: 1.6, low: 0.84,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(57);
    const stone = mix(SAND, 0xffffff, 0.3);
    const R = 5.6;
    const rw = grandBase(b, R, SAND, stone);
    const wy = 0.25 + 0.66 - 0.13;
    // inneres Becken auf einem runden Sockel
    F.lathe(0, 0.25, 0, [[2.75, 0], [2.75, 0.9], [2.85, 0.96]], SAND, { seg: segs(2.8, !near), top: false, ks: [0.7, 0.95, 1] });
    const r2 = basin(b, 0, 1.2, 0, 2.8, 0.5, { col: stone, t: 0.3, depth: 0.3 });
    const w2 = 1.2 + 0.5 - 0.11;
    // Schaft mit Schale
    F.lathe(0, 1.2, 0, [[0.7, 0], [0.7, 0.5], [0.5, 0.62], [0.34, 0.9], [0.3, 1.9], [0.42, 2.1]], SAND, { seg: near ? 20 : 10, top: false, ks: [0.75, 0.95, 0.95, 1, 1, 0.9] });
    const [w3, r3] = bowl(b, 0, 3.3, 0, 1.45, { col: stone });
    const finial = () => F.lathe(0, 3.6, 0, [[0.26, 0], [0.16, 0.25], [0.2, 0.5], [0.1, 0.62]], CITY.gold, { seg: near ? 14 : 8, ks: [0.85, 1, 1, 1] });
    W.pool(0, wy, 0, rw, SURF, { r0: 2.7, hit: 3.45, rings: 1, seg: segs(R, !near) });
    W.pool(0, w2, 0, r2, SURF, { r0: 0.65, hit: 1.75, rings: 1, seg: segs(2.8, !near) });
    W.pool(0, w3, 0, r3, SURF, { r0: 0.2, hit: 0.7, rings: 1, seg: segs(1.45, !near) });
    // hohe Mittelfontäne
    topFig(b, 0, 3.6, 0, 1.6, () => {
      finial();
      fountainJet(b, 0, 4.2, 0, 3.0, w3, rnd, { r: 0.08, drops: 34, spread: 0.42, size: 0.045 });
    }, { ped: 0.35, pr: 0.24, col: SAND });
    // Fäden aus der Schale ins innere Becken, Überlauf ins große Becken
    const n1 = near ? 12 : 6;
    for (let i = 0; i < n1; i++) {
      const a = (i / n1) * TAU;
      W.jet([Math.sin(a) * 1.44, 3.8, Math.cos(a) * 1.44], [Math.sin(a) * 0.5, 0.1, Math.cos(a) * 0.5], w2, 0.03, JET, { n: near ? 6 : 2, seg: near ? 5 : 3, r1: 0.042, ph: i * 1.3 });
    }
    const n2 = near ? 16 : 8;
    for (let i = 0; i < n2; i++) {
      const a = ((i + 0.5) / n2) * TAU;
      const hit = W.jet([Math.sin(a) * 2.86, 1.7, Math.cos(a) * 2.86], [Math.sin(a) * 0.65, 0.1, Math.cos(a) * 0.65], wy, 0.032, JET, { n: near ? 6 : 2, seg: near ? 5 : 3, r1: 0.046, ph: i * 2.1 });
      if (i % 2) W.splash(hit[0], wy + 0.012, hit[2], 0.05, 0.4, SURF, { T: 1.2, ph: i * 0.23 });
    }
    // acht Bogenstrahlen vom Rand zur Mitte
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const s = Math.sin(a);
      const c = Math.cos(a);
      F.cyl(s * 5.0, 0.6, c * 5.0, 0.07, 0.05, 0.36, CITY.gold, { seg: 8 });
      const hit = W.jet([s * 5.0, 0.95, c * 5.0], [-s * 1.5, 4.4, -c * 1.5], wy, 0.042, JET, { n: near ? 10 : 4, seg: near ? 6 : 3, r1: 0.052, ph: i });
      W.splash(hit[0], wy + 0.012, hit[2], 0.06, 0.55, SURF, { T: 1.3, ph: i * 0.41 });
      W.drops([s * 4.75, 1.55, c * 4.75], [-s * 1.5, 2.6, -c * 1.5], wy, 3, JET, rnd, { spread: 0.25, size: 0.028 });
    }
    for (let i = 0; i < 4; i++) frog(b, (i / 4) * TAU + Math.PI / 8, R - 0.2, 0.25 + 0.66, wy);
    if (near) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + Math.PI / 4;
        tub(b, Math.sin(a) * (R + 1.2), 0.1, Math.cos(a) * (R + 1.2), 0.42, [BLOOM[i % 3], BLOOM[(i + 1) % 3]], { n: 5 });
      }
      pigeon(b, Math.sin(1.1) * (R - 0.1), 0.91, Math.cos(1.1) * (R - 0.1), 4);
      pigeon(b, Math.sin(-0.5) * (R + 0.9), 0.1, Math.cos(-0.5) * (R + 0.9), 1.2, 0xb8bec6);
    }
    return { w: 15, d: 15, h: 7.6, r: 7.5, title: 'Prachtbrunnen', size: 'gross', water: wy, cam: { pos: [1.8, 1.2, 9.6], look: [0, 2.6, 0] } };
  },
};

// --- 6. Wandbrunnen: Bogenwand mit goldenem Fischkopf, darunter eine halbe Muschelschale -------------------------
defs.fountainWall = {
  kind: 'fountain', far: true, fade: 1.2, low: 0.86,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(63);
    const n = near ? 16 : 8;
    const pts = [[-0.95, 0], [0.95, 0]];
    for (let i = 0; i <= n; i++) pts.push([Math.cos((i / n) * Math.PI) * 0.95, 1.55 + Math.sin((i / n) * Math.PI) * 0.95]);
    F.extrude(pts, 0, 0.24, SAND, { g: [0.86, 1.03], crease: 0.5 });
    // Nische
    const inner = [[-0.6, 0.9], [0.6, 0.9]];
    for (let i = 0; i <= n; i++) inner.push([Math.cos((i / n) * Math.PI) * 0.6, 1.5 + Math.sin((i / n) * Math.PI) * 0.6]);
    F.extrude(inner, 0.24, 0.25, mix(SAND, CITY.sandDark, 0.6), { caps: 'f', sides: false });
    // Sockel und halbrunde Schale (mit Boden)
    F.lathe(0, 0, 0.24, [[0.42, 0], [0.42, 0.1], [0.3, 0.2], [0.26, 0.5], [0.4, 0.6]], SAND, { seg: near ? 12 : 6, a0: -Math.PI / 2, a1: Math.PI / 2, top: false, ks: [0.8, 0.9, 0.9, 1, 0.9] });
    const pale = mix(SAND, 0xffffff, 0.2);
    F.lathe(0, 0.6, 0.24, [[0.3, 0], [0.62, 0.1], [0.82, 0.24], [0.84, 0.3], [0.76, 0.3], [0.7, 0.14]], [pale, pale, pale, pale, pale, FLOOR], { seg: near ? 16 : 8, a0: -Math.PI / 2, a1: Math.PI / 2, ks: [0.72, 0.86, 1, 1.04, 1, 0.85] });
    const wy = 0.84;
    W.pool(0, wy, 0.24, 0.73, SURF, { a0: -Math.PI / 2, a1: Math.PI / 2, seg: near ? 16 : 8, hit: 0.3, rings: 1 });
    // Fischkopf
    F.ball(0, 1.62, 0.3, 0.17, CITY.gold, { ws: near ? 12 : 8, hs: near ? 7 : 5, sz: 0.8 });
    b.xf([0, 1.6, 0.36], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.06, 0.045, 0.12, CITY.gold, { seg: 10 }));
    if (near) {
      for (const k of [-1, 1]) {
        F.ball(k * 0.09, 1.69, 0.4, 0.035, PAL.frame, { ws: 6, hs: 4 });
        F.ball(k * 0.09, 1.695, 0.425, 0.018, CITY.ink, { ws: 5, hs: 3 });
      }
      // kleine Flossen
      for (const k of [-1, 1]) b.xf([k * 0.18, 1.62, 0.27], [0, k * 0.5, k * 0.6], 1, () => F.ball(0, 0, 0, 0.09, mix(CITY.gold, 0xb07c1c, 0.3), { ws: 6, hs: 3, sy: 0.35 }));
    }
    const hit = W.jet([0, 1.6, 0.48], [0, 0.5, 0.42], wy, 0.03, JET, { n: near ? 8 : 3, seg: near ? 6 : 3, r1: 0.04 });
    W.splash(hit[0], wy + 0.012, hit[2], 0.04, 0.28, SURF, { T: 1.1 });
    W.drops([hit[0], wy + 0.02, hit[2]], [0, 0.9, 0], wy, 4, JET, rnd, { spread: 0.22, size: 0.016 });
    if (near) {
      // Efeu über dem Bogen
      for (const [x, y, r] of [[-0.8, 2.25, 0.2], [-0.62, 2.42, 0.17], [-0.9, 2.0, 0.15], [-0.42, 2.52, 0.13]]) F.ball(x, y, 0.2, r, CITY.leafDark, { ws: 8, hs: 5, sz: 0.5 });
      tub(b, 1.25, 0, 0.4, 0.26, [PAL.red, 0xf4a6c0]);
    }
    return { w: 2.4, d: 1.1, h: 2.55, r: 1.3, title: 'Wandbrunnen', size: 'extra', water: wy, wall: true, cam: { pos: [0.7, 1.2, 2.7], look: [0, 1.25, 0.3] } };
  },
};

// --- 7. Trinkbrunnen: absichtlich winzig – zählt der überhaupt? ----------------------------------------------------
// Spielarten (nebenbrunnen.js DRINK_V): Gusseisensäule in einer Farbe, mit Figürchen obenauf; Steinpfeiler mit
// Löwenmaul über einem Steintrog; Edelstahlpoller mit Bogenstrahl auf ein Gitter; Holzstock mit Zuber.
/** Figürchen (Bronze oder Gold) auf einem Trinkbrunnen. */
function drinkTopper(b, id, x, y, z, gold) {
  const rc = b.recol;
  b.recol = statueRecol(gold ? 'gold' : 'bronze', null, 0);
  placeFigure(b, id, x, y, z, 0, { krone: 0.24, storch: 0.44, fisch: 0.36 }[id] ?? 0.32);
  b.recol = rc;
}
function drinkFountain(b, v) {
  const { F, W } = b;
  const near = b.lod === 0;
  const rnd = rng(77);
  paving(b, 0.62, { col: STONE, h: 0.06, seg: near ? 20 : 10 });
  let h = 1.15;
  let wy = 0.95;
  if (v.shape === 'saeule') {
    const col = v.col;
    F.disc(0.36, 0.05, 0, 0.12, IRON, { up: true, seg: 10 });
    F.lathe(0, 0.05, 0, [[0.2, 0], [0.2, 0.07], [0.12, 0.16], [0.085, 0.3], [0.085, 0.72], [0.13, 0.8]], col, { seg: near ? 14 : 8, top: false, ks: [0.8, 0.9, 0.95, 1, 1, 0.95] });
    F.lathe(0, 0.85, 0, [[0.12, 0], [0.26, 0.07], [0.29, 0.12], [0.24, 0.12], [0.16, 0.06]], [col, col, col, col, FLOOR], { seg: near ? 16 : 8, ks: [0.8, 0.95, 1.05, 1, 0.8] });
    if (v.gold) for (const y of [0.2, 0.74]) F.cyl(0, 0.05 + y, 0, 0.1, 0.1, 0.035, CITY.gold, { seg: near ? 14 : 8 });
    W.pool(0, wy, 0, 0.2, SURF, { seg: near ? 16 : 8, hit: 0.08, rings: 1 });
    // der Hahn zeigt nach oben
    F.rod([-0.17, 0.95, 0], [-0.17, 1.07, 0], 0.022, PAL.steel, { seg: 8, caps: true });
    W.jet([-0.17, 1.07, 0], [0.42, 1.25, 0], wy, 0.014, JET, { n: near ? 7 : 3, seg: 5, r1: 0.018, pulse: 0.2 });
    W.drops([0.03, wy + 0.01, 0], [0, 0.5, 0], wy, 3, JET, rnd, { spread: 0.12, size: 0.01 });
    // blaues Emailleschild mit weißem Tropfen
    b.G.disc(0, 0.5, 0.092, 0.07, PAL.signBlue, { seg: 14 });
    b.G.extrude([[0, 0.545], [0.03, 0.49], [0.02, 0.465], [0, 0.458], [-0.02, 0.465], [-0.03, 0.49]], 0.094, 0.096, PAL.frame, { caps: 'f', sides: false });
    if (v.top) {
      // Stange hinten am Schalenrand, oben ein Teller mit dem Figürchen
      F.rod([0, 0.9, -0.3], [0, 1.32, -0.3], 0.025, col, { seg: 8, caps: true });
      F.cyl(0, 1.32, -0.3, 0.09, 0.08, 0.03, v.gold ? CITY.gold : col, { seg: 12 });
      drinkTopper(b, v.top, 0, 1.35, -0.3, v.gold);
      h = 1.7;
    } else if (near) b.xf([0.2, 0.975, -0.2], [0, 2.3, 0], 0.55, () => pigeon(b, 0, 0, 0, 0, 0xb08a6a));
  } else if (v.shape === 'stein') {
    // Pfeiler hinten, vorn ein kleiner Trog; Wasser aus dem Löwenmaul oder einem Messingrohr
    const st = v.stone;
    F.rbox(0, 0.06, -0.3, 0.34, 1.02, 0.24, 0.03, st, { seg: 2 });
    F.rbox(0, 1.08, -0.3, 0.42, 0.08, 0.32, 0.03, mix(st, 0xffffff, 0.12), { seg: 2 });
    const trog = mix(st, CITY.ink, 0.06);
    F.rbox(0, 0.06, 0.1, 0.66, 0.4, 0.4, 0.05, [trog, trog, trog, FLOOR], { prof: [[0, 0], [0, 0.38], [0.02, 0.4], [0.055, 0.4], [0.055, 0.2]], seg: 2 });
    wy = 0.42;
    W.poolRect(0, wy, 0.1, 0.55, 0.29, SURF, { c: [0, 0.05] });
    if (v.mouth === 'loewe') mask(b, 0, 0.8, -0.17, 0.55, mix(CITY.gold, 0x8a5a1c, 0.25));
    else F.rod([0, 0.76, -0.2], [0, 0.74, -0.06], 0.02, CITY.gold, { seg: 8, caps: true });
    W.jet([0, 0.74, -0.05], [0, 0.1, 0.75], wy, 0.016, JET, { n: near ? 7 : 3, seg: 5, r1: 0.022, pulse: 0.2 });
    W.splash(0, wy + 0.01, 0.2, 0.03, 0.18, SURF, { T: 1.1 });
    if (v.top) {
      drinkTopper(b, v.top, 0, 1.16, -0.3, false);
      h = 1.5;
    }
  } else if (v.shape === 'poller') {
    // Edelstahlpoller, Knopf vorn, der Strahl springt im Bogen auf ein Gitter im Pflaster
    F.lathe(0, 0.06, 0, [[0.13, 0], [0.13, 0.86], [0.11, 0.94], [0.04, 0.98]], v.col, { seg: near ? 16 : 8, ks: [0.85, 1.05, 1.1, 1.15] });
    if (v.ring) F.cyl(0, 0.68, 0, 0.135, 0.135, 0.07, v.ring, { seg: near ? 16 : 8 });
    F.ball(0, 0.8, 0.125, 0.03, PAL.signBlue, { ws: 8, hs: 4, sz: 0.5 });
    const hit = W.jet([0.06, 1.03, 0], [0.55, 0.9, 0], 0.07, 0.014, JET, { n: near ? 8 : 3, seg: 5, r1: 0.016, pulse: 0.2 });
    F.disc(hit[0], 0.065, 0, 0.1, IRON, { up: true, seg: 10 });
    W.splash(hit[0], 0.075, 0, 0.02, 0.12, SURF, { T: 1.0 });
    wy = 0.07;
    h = 1.2;
  } else {
    // Holzstock mit Messingrohr über einem Zuber mit Eisenreifen
    F.rbox(-0.3, 0.06, 0, 0.16, 1.0, 0.16, 0.02, CITY.wood, { seg: 1 });
    F.rbox(-0.3, 1.06, 0, 0.24, 0.05, 0.22, 0.02, CITY.woodDark, { seg: 1 });
    F.rod([-0.22, 0.82, 0], [-0.04, 0.8, 0], 0.02, CITY.gold, { seg: 8, caps: true });
    F.lathe(0.16, 0.06, 0, [[0.24, 0], [0.28, 0.2], [0.27, 0.4], [0.23, 0.4], [0.22, 0.12]], [CITY.wood, CITY.wood, CITY.wood, CITY.wood, FLOOR], { seg: near ? 14 : 8, ks: [0.8, 0.95, 1, 0.9, 0.8] });
    for (const y of [0.12, 0.32]) F.cyl(0.16, 0.06 + y, 0, 0.275, 0.275, 0.025, IRON, { seg: near ? 14 : 8 });
    wy = 0.42;
    W.pool(0.16, wy, 0, 0.22, SURF, { seg: near ? 14 : 8, hit: 0.1, rings: 1 });
    W.jet([-0.03, 0.8, 0], [0.45, 0, 0], wy, 0.016, JET, { n: near ? 7 : 3, seg: 5, r1: 0.022, pulse: 0.2 });
  }
  return drinkInfo(v, h, wy);
}
/** Maße eines Trinkbrunnens (auch ohne Bau, für den Plan in Raten). */
function drinkInfo(v, h = { saeule: v.top ? 1.7 : 1.15, stein: v.top ? 1.5 : 1.15, poller: 1.2 }[v.shape] ?? 1.15, wy = { saeule: 0.95, poller: 0.07 }[v.shape] ?? 0.42) {
  return { w: 1.3, d: 1.3, h, r: 0.9, title: v.t, size: 'extra', water: wy, tiny: true, cam: { pos: [0.5, 1.2, 2.1], look: [0, 0.8, 0] } };
}
defs.fountainDrink = { kind: 'fountain', far: true, fade: 1, low: 0.86, make: (b) => drinkFountain(b, DRINK_V[0]) };

// --- 8. Fontäne im Teich: ein hoher Strahl, Seerosen, Schilf und zwei Enten ----------------------------------------
// Spielarten (nebenbrunnen.js POND_V): in der Mitte ein Strahl, drei Strahlen, ein Kranz Bogenstrahlen, eine Insel
// (mit Entenhaus) oder eine Bronzefigur auf einem Felsen; im Wasser Enten, Schwäne, Kois oder Frösche am Ufer.
/** Schwan, Blick nach +z, schwimmt auf y. */
function swan(b, x, y, z, ry) {
  if (b.lod > 0) return;
  const { F } = b;
  const w = 0xf6f4ee;
  b.at(x, y, z, ry, () => {
    F.ball(0, 0.12, 0, 0.24, w, { ws: 10, hs: 5, sz: 1.5, sy: 0.65 });
    F.ball(0, 0.22, -0.28, 0.12, w, { ws: 7, hs: 4, sy: 0.9 });
    F.rod([0, 0.18, 0.22], [0, 0.42, 0.24], 0.05, w, { seg: 6 });
    F.rod([0, 0.42, 0.24], [0, 0.56, 0.3], 0.045, w, { seg: 6, caps: true });
    F.ball(0, 0.58, 0.34, 0.07, w, { ws: 7, hs: 4, sz: 1.2 });
    b.xf([0, 0.57, 0.42], [Math.PI / 2 + 0.25, 0, 0], 1, () => F.frust(0, 0, 0, 0.05, 0.025, 0.035, 0.012, 0.1, PAL.orange));
    for (const k of [-1, 1]) F.ball(k * 0.045, 0.6, 0.36, 0.014, CITY.ink, { ws: 5, hs: 3 });
  });
}
function pondFountain(b, v) {
  const { F, W } = b;
  const near = b.lod === 0;
  const rnd = rng(89);
  const sz = 0.66;
  const seg = near ? 48 : 20;
  // Ufer: weiche Rasenböschung, darauf ein Kranz runder Steine; innen der Teichboden
  F.lathe(0, 0, 0, [[5.6, 0], [5.4, 0.1], [5.05, 0.17], [4.7, 0.17], [4.5, 0.1], [4.45, 0.03], [0, 0.03]], [PAL.grass[1], PAL.grass[0], mix(PAL.grass[0], STONE, 0.4), STONE, mix(STONE, FLOOR, 0.5), FLOOR], { seg, sz, top: false, ks: [0.86, 0.98, 1, 0.96, 0.8, 0.8, 0.8] });
  const wy = 0.12;
  W.pool(0, wy, 0, 4.55, SURF, { sz, seg, hit: 0.5, rings: 0.9 });
  if (near) {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + 0.1;
      const rr = 4.72 + (i % 3) * 0.06;
      F.ball(Math.sin(a) * rr, 0.15, Math.cos(a) * rr * sz, 0.17 + (i % 4) * 0.035, mix(STONE, i % 2 ? 0xffffff : CITY.slate, 0.15), { ws: 7, hs: 4, sy: 0.55 });
    }
  }
  const nozzle = (x, z, s = 1) => F.lathe(x, wy - 0.02, z, [[0.3 * s, 0], [0.3 * s, 0.06], [0.1 * s, 0.12], [0.07 * s, 0.24]], PAL.steel, { seg: near ? 14 : 8, ks: [0.8, 1, 1, 1] });
  const rocks = (x, z, r, top) => {
    // Felsen aus runden Steinen, oben flach
    for (let i = 0; i < (near ? 9 : 5); i++) {
      const a = (i / (near ? 9 : 5)) * TAU + 0.3;
      F.ball(x + Math.sin(a) * r * 0.62, wy + top * 0.35, z + Math.cos(a) * r * 0.5, r * 0.48, mix(STONE, i % 2 ? CITY.slate : 0xffffff, 0.2), { ws: 8, hs: 5, sy: 0.8 });
    }
    F.lathe(x, wy, z, [[r * 0.8, 0], [r * 0.72, top * 0.8], [r * 0.5, top]], mix(STONE, CITY.slate, 0.25), { seg: near ? 12 : 7, ks: [0.85, 0.95, 1.05] });
  };
  let h;
  if (v.centre === 'drei') {
    [[-1.5, 3.2], [0, 5.0], [1.5, 3.2]].forEach(([x, jh], i) => {
      nozzle(x, 0, 0.8);
      fountainJet(b, x, wy + 0.2, 0, jh, wy, rnd, { r: 0.06, drops: 18, spread: 0.45, size: 0.045 });
      W.splash(x, wy + 0.012, 0, 0.25, 1.2, SURF, { T: 2.0, ph: i / 3, w: 0.04, seg: 16 });
    });
    h = 5.5;
  } else if (v.centre === 'kranz') {
    // sechs Bogenstrahlen von einem Ring aus Düsen zur Mitte, dort ein Sprudel
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const x = Math.sin(a) * 1.6;
      const z = Math.cos(a) * 1.6 * sz;
      nozzle(x, z, 0.5);
      const hit = W.jet([x, wy + 0.14, z], [-x * 0.75, 2.6, -z * 0.75], wy, 0.035, JET, { n: near ? 9 : 4, seg: near ? 6 : 3, r1: 0.05, ph: i });
      W.splash(hit[0], wy + 0.012, hit[2], 0.06, 0.4, SURF, { T: 1.3, ph: i * 0.2 });
    }
    nozzle(0, 0, 0.6);
    fountainJet(b, 0, wy + 0.16, 0, 0.7, wy, rnd, { r: 0.07, drops: 10, spread: 0.3 });
    h = 2.2;
  } else if (v.centre === 'insel') {
    // Insel mit Busch (oder Entenhaus), davor ein Strahl
    rocks(0, -0.7, 1.2, 0.45);
    F.lathe(0, wy + 0.4, -0.7, [[0.7, 0], [0.5, 0.08], [0, 0.1]], PAL.grass[0], { seg: near ? 12 : 7 });
    if (v.house) {
      F.rod([0, wy + 0.4, -0.7], [0, wy + 1.3, -0.7], 0.05, CITY.wood, { seg: 6 });
      b.at(0, wy + 1.3, -0.7, 0, () => {
        F.rbox(0, 0, 0, 0.6, 0.42, 0.5, 0.03, CITY.wood, { seg: 1 });
        F.ball(0, 0.2, 0.25, 0.1, CITY.woodDark, { ws: 8, hs: 4, sz: 0.2 });
        F.extrude([[-0.38, 0.4], [0, 0.66], [0.38, 0.4]], -0.3, 0.3, PAL.red);
      });
    } else F.ball(0.1, wy + 0.85, -0.8, 0.45, CITY.leafDark, { ws: near ? 12 : 7, hs: near ? 8 : 5, sy: 0.9 });
    nozzle(0, 1.0, 0.7);
    fountainJet(b, 0, wy + 0.18, 1.0, 2.6, wy, rnd, { r: 0.05, drops: 16, spread: 0.35 });
    W.splash(0, wy + 0.012, 1.0, 0.2, 1.0, SURF, { T: 1.8, w: 0.04, seg: 14 });
    h = 3.0;
  } else if (v.centre === 'figur') {
    // Bronzefigur auf dem Felsen
    rocks(0, -0.4, 1.0, 0.55);
    const rc = b.recol;
    b.recol = statueRecol('bronze', null, 0);
    placeFigure(b, v.fig, 0, wy + 0.55, -0.4, v.fig === 'fisch' ? Math.PI / 2 : 0, 1.25);
    b.recol = rc;
    // gespien wird aus einem Löwenmaul vorn im Felsen, nicht von der Figur
    mask(b, 0, wy + 0.36, 0.46, 0.7, mix(CITY.gold, 0x8a5a1c, 0.3));
    const hit = W.jet([0, wy + 0.33, 0.56], [0, 0.6, 1.7], wy, 0.035, JET, { n: near ? 9 : 4, seg: near ? 6 : 3, r1: 0.05 });
    W.splash(hit[0], wy + 0.012, hit[2], 0.08, 0.5, SURF, { T: 1.4 });
    h = 2.3;
  } else {
    // Düse auf einem kleinen Schwimmer
    nozzle(0, 0);
    const jh = v.h ?? 6.2;
    fountainJet(b, 0, wy + 0.24, 0, jh, wy, rnd, { r: 0.07, drops: 30, spread: 0.55, size: 0.05 });
    for (let i = 0; i < 3; i++) W.splash(0, wy + 0.012, 0, 0.3, 1.7, SURF, { T: 2.1, ph: i / 3, w: 0.04, seg: 18 });
    h = jh + 0.5;
  }
  // Schilf, Seerosen
  const reeds = (x, z, n, seed) => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const px = x + (r() - 0.5) * 0.7;
      const pz = z + (r() - 0.5) * 0.5;
      const rh = 0.9 + r() * 0.7;
      F.cyl(px, wy - 0.05, pz, 0.03, 0.012, rh, CITY.leaf, { seg: 5, k: 0.9 + r() * 0.2 });
      if (i % 2 === 0) F.lathe(px, wy + rh - 0.1, pz, [[0.02, 0], [0.045, 0.04], [0.045, 0.2], [0.01, 0.26]], PAL.trunk, { seg: 6 });
    }
  };
  reeds(-3.6, -0.9, near ? 9 : 4, 3);
  reeds(3.3, -1.5, near ? 7 : 3, 5);
  if (near) {
    const pads = [[-2.2, 1.2, 0.3, 1], [-1.7, 1.55, 0.24, 0], [-2.7, 1.5, 0.22, 0], [2.4, 1.3, 0.28, 1], [2.9, 0.9, 0.2, 0], [1.6, -1.9, 0.26, 1]];
    if (v.lilies) pads.push([-3.1, 0.6, 0.26, 1], [-2.9, -0.2, 0.22, 0], [3.4, 0.2, 0.25, 1], [3.6, -0.5, 0.2, 1], [-1.2, -1.95, 0.24, 1], [0.4, -2.05, 0.22, 0]);
    for (const [x, z, r, f] of pads) {
      F.disc(x, wy + 0.015, z, r, 0x4f9a52, { up: true, seg: 12 });
      if (f) seerose(b, x + 0.05, wy + 0.02, z, 0.13, v.lilies ? [0xf4a6c0, 0xffffff, 0xf7d36a][Math.round(x * 3 + 9) % 3] : 0xf4a6c0);
    }
    if (v.fauna === 'schwaene') {
      swan(b, 1.7, wy, 0.9, 2.4);
      swan(b, 2.5, wy, 0.35, 2.7);
      W.splash(1.7, wy + 0.012, 0.9, 0.25, 0.7, SURF, { T: 2.6, ph: 0.3 });
    } else if (v.fauna === 'koi') {
      const KOI = [0xf08a3c, 0xf4f0e8, 0xe8553a, 0xf6b04a];
      for (let i = 0; i < 7; i++) {
        const a = i * 1.9 + 0.4;
        const r = 1.9 + (i % 3) * 0.6;
        b.at(Math.sin(a) * r, wy + 0.008, Math.cos(a) * r * sz, a + 1.3, () => {
          F.ball(0, 0, 0, 0.16, KOI[i % 4], { ws: 8, hs: 3, sz: 2.2, sy: 0.25, lat: [0, Math.PI / 2] });
          F.ball(0, 0, -0.33, 0.07, KOI[(i + 1) % 4], { ws: 6, hs: 2, sz: 1.4, sy: 0.2, lat: [0, Math.PI / 2] });
        });
      }
    } else if (v.fauna === 'froesche') {
      frog(b, Math.PI / 2, 4.6, 0.12, wy);
      frog(b, -Math.PI / 2, 4.6, 0.12, wy);
      for (const [x, z] of [[-1.2, 1.7], [2.3, -1.1]]) b.xf([x, wy + 0.02, z], [0, x, 0], 0.55, () => F.ball(0, 0.12, 0, 0.2, 0x6fbf5a, { ws: 8, hs: 5, sy: 0.7 }));
    } else {
      duck(b, 1.5, wy, 0.9, 2.2);
      duck(b, 2.05, wy, 0.55, 2.5, { col: 0xb08a6a, head: 0xb08a6a });
      W.splash(1.5, wy + 0.012, 0.9, 0.2, 0.6, SURF, { T: 2.4, ph: 0.3 });
      W.splash(2.05, wy + 0.012, 0.55, 0.2, 0.6, SURF, { T: 2.4, ph: 0.8 });
    }
    for (let i = 0; i < 5; i++) blossom(b, 4.9 + Math.sin(i * 2) * 0.2, 0.2, -1.4 + i * 0.2, 0.09, BLOOM[i % 4]);
    bench(b, -4.6, 0, 3.0, Math.PI + 0.9);
  }
  return pondInfo(v, h);
}
function pondInfo(v, h = { drei: 5.5, kranz: 2.2, insel: 3.0, figur: 2.3 }[v.centre] ?? (v.h ?? 6.2) + 0.5) {
  return { w: 11.2, d: 7.4, h, r: 5.6, title: v.t, size: 'stadt', water: 0.12, flat: true, cam: { pos: [1.6, 1.2, 6.2], look: [0, 2.2, 0] } };
}
defs.fountainPond = { kind: 'fountain', far: true, fade: 1.4, low: 0.86, make: (b) => pondFountain(b, POND_V[0]) };

// Die Spielarten der Nebenbrunnen als eigene Bausteine ('fountainDrink~1' …): gleiche Grundfläche wie die Art
// (dims: die Maße stehen ohne Bau fest, ein Plan in Raten muss für sie nicht warten)
for (const [kind, list, fn, dims] of [['fountainDrink', DRINK_V, drinkFountain, drinkInfo], ['fountainPond', POND_V, pondFountain, pondInfo], ['fountainJets', JETS_V, jetsFountain, jetsInfo]]) {
  const base = defs[kind];
  list.forEach((v, i) => {
    if (i) defs[variantName(kind, i)] = { kind: 'fountain', far: base.far, fade: base.fade, low: base.low, variant: kind, dims: dims(v), make: (b) => fn(b, v) };
  });
}

// --- 9. Der Ursprung (Augsburg): Augustusbrunnen vom Rathausplatz mit der BrunnenTV-Tafel -----------------
// Das Schild sitzt auf der vorderen Seite des achteckigen Beckens: flach auf flach, nichts schwebt.
const ORIGIN_R = 2.7;
const ORIGIN_PLAQUE = { w: 0.92, h: 0.32, y: 0.27, z: ORIGIN_R * Math.cos(Math.PI / 8) };
defs.fountainOrigin = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84, special: 'ursprung', place: 'Augsburg',
  make(b) {
    const { F } = b;
    const near = b.lod === 0;
    const m = marketFountain(b, { stone: PAL.chalk, oct: true, R: ORIGIN_R, ch: 3.5, speier: 'loewe', spoutCol: IRON });
    figur(b, 'augustus', 0, m.ch, 0, 0, 1.52);
    // Auf den vier Seiten des Randes lagern Lech, Wertach, Singold und Brunnenbach.
    kreis(4, 2.37, (x, z, a, i) => b.at(x, 0, z, a, () => {
      F.box(0, 1.05, 0, 1.26, 0.09, 0.4, PAL.chalk);
      F.ball(-0.33, 1.17, 0, 0.22, IRON, { sy: 0.77 });
      figur(b, i % 2 ? 'livia' : 'turia', 0.41, 1.17, 0, 0, 1.04);
      F.box(0, 2.29, -2.078, 0.218, 0.81, 0.048, CITY.gold);
      F.ball(0, 3.09, -2.081, 0.11, CITY.gold, { sz: 0.29 });
    }));
    // Das Gitter lässt die Sicht auf die Gedenktafel frei.
    const n = near ? 48 : 24;
    kreis(n, 3.21, (x, z, a, i) => {
      if (!i) return;
      F.cyl(x, 0.1, z, 0.026, 0.026, 1.04, IRON, { seg: 6 });
      F.ball(x, 1.15, z, 0.049, IRON, { sy: 1.7 });
      if (i === n - 1) return;
      const t = a + TAU / n;
      for (const y of [0.27, 1.03]) F.rod([x, y, z], [Math.sin(t) * 3.21, y, Math.cos(t) * 3.21], 0.027, IRON, { seg: 5 });
    });
    const P = ORIGIN_PLAQUE;
    plaqueRim(b, 0, m.by + P.y, P.z, P.w, P.h);
    return { w: 9, d: 9, h: m.ch + 1.6, r: 4.5, title: 'Der Ursprung', size: 'besonders', water: m.wy, special: 'ursprung', place: 'Augsburg', cam: { pos: [0.9, 1.2, 5.4], look: [0, 1.6, 0] } };
  },
  extras: (kit) => [plaque(kit, 'ursprung', ['Hier begann BrunnenTV', '04.05.2017'], 0, 0.24 + ORIGIN_PLAQUE.y, ORIGIN_PLAQUE.z, ORIGIN_PLAQUE.w, ORIGIN_PLAQUE.h)],
};

// --- 10. Der Schöne Brunnen (Nürnberg), der Brunnen-Endgegner: der höchste und prächtigste Brunnen des Baukastens.
// Hier fand Herr Schönnbrun am 01.02.2018 den schönen Brunnen (Staffelfinale von BrunnenTV, game/finale.js) ------------------------------
const BOSS_R = 5.4;
const BOSS_PLAQUE = { w: 1.0, h: 0.29, y: 0.2, z: BOSS_R * Math.cos(Math.PI / 8) };
defs.fountainBoss = {
  kind: 'fountain', far: true, fade: 1.6, low: 0.84, special: 'endgegner', place: 'Nürnberg',
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(101);
    const stone = mix(SAND, 0xffffff, 0.25);
    const R = BOSS_R;
    const rw = grandBase(b, R, SAND, stone, { oct: true });
    const wy = 0.25 + 0.66 - 0.13;
    W.pool(0, wy, 0, rw, SURF, { r0: 1.9, hit: 3.3, rings: 1, seg: 8, a0: Math.PI / 8, a1: Math.PI / 8 + TAU });
    // Turm aus vier schlanker werdenden Stockwerken, achteckig, mit Spitzbogen-Nischen, Goldbändern und Fialen
    const tiers = [[2.0, 3.1], [1.5, 2.8], [1.05, 2.5], [0.66, 2.2]];
    const accent = [PAL.signBlue, PAL.red, PAL.signBlue, PAL.red];
    let y = 0.25;
    F.lathe(0, y, 0, [[2.45, 0], [2.45, 0.7], [2.2, 0.86]], SAND, { seg: 8, facet: true, ks: [0.72, 0.95, 1] });
    y += 0.86;
    const ledges = [];
    tiers.forEach(([r, h], k) => {
      F.lathe(0, y, 0, [[r, 0], [r, h - 0.3], [r + 0.16, h - 0.22], [r + 0.16, h - 0.06], [r - 0.1, h]], stone, { seg: 8, facet: true, ks: [0.86, 1, 1, 1.04, 1] });
      // Goldband und Nischen auf jeder der acht Seiten
      F.lathe(0, y + h - 0.3, 0, [[r + 0.02, 0], [r + 0.02, 0.07]], CITY.gold, { seg: 8, facet: true, top: false });
      const fw = 2 * r * Math.tan(Math.PI / 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + Math.PI / 8;
        b.at(Math.sin(a) * r * Math.cos(Math.PI / 8), y, Math.cos(a) * r * Math.cos(Math.PI / 8), a, () => {
          const w = fw * 0.5;
          const ah = h * 0.62;
          const pts = [[-w / 2, 0.3], [w / 2, 0.3], [w / 2, 0.3 + ah * 0.6], [0, 0.3 + ah], [-w / 2, 0.3 + ah * 0.6]];
          F.extrude(pts, 0.012, 0.014, mix(accent[k], CITY.ink, 0.25), { caps: 'f', sides: false, g: [0.9, 1.1] });
          if (near && k < 3) F.ball(0, 0.3 + ah * 0.22, 0.02, w * 0.2, CITY.gold, { ws: 8, hs: 4, sz: 0.4 });
        });
        // Fialen auf den Ecken
        const c = (i / 8) * TAU;
        if (near || k < 2) {
          F.cyl(Math.sin(c) * (r + 0.05), y + h - 0.06, Math.cos(c) * (r + 0.05), 0.09, 0.02, 0.62, stone, { seg: 6 });
          if (near) F.ball(Math.sin(c) * (r + 0.05), y + h + 0.58, Math.cos(c) * (r + 0.05), 0.05, CITY.gold, { ws: 5, hs: 3 });
        }
      }
      ledges.push([r, y]);
      y += h;
    });
    // Helm mit goldener Krone
    F.lathe(0, y, 0, [[0.56, 0], [0.2, 1.5], [0.12, 1.9]], accent[0], { seg: 8, facet: true, g: [0.9, 1.1] });
    const cy = y + 1.9;
    F.lathe(0, cy, 0, [[0.14, 0], [0.34, 0.1], [0.36, 0.3]], CITY.gold, { seg: 12, top: false, ks: [0.85, 1, 1.05] });
    for (let i = 0; i < 8; i++) F.cyl(Math.sin((i / 8) * TAU) * 0.35, cy + 0.28, Math.cos((i / 8) * TAU) * 0.35, 0.07, 0.01, 0.24, CITY.gold, { seg: 5 });
    F.ball(0, cy + 0.2, 0, 0.16, PAL.red, { ws: 8, hs: 5 });
    // Wasser: aus jedem Stockwerk Röhren ins Becken, vom Rand acht hohe Bögen zum Turm
    ledges.forEach(([r, yy], k) => {
      if (k > 2) return;
      for (let i = 0; i < 8; i++) {
        if ((!near || k > 0) && i % 2) continue;
        const a = (i / 8) * TAU + Math.PI / 8 + k * 0.1;
        spout(b, a, r * Math.cos(Math.PI / 8), yy + 0.24, wy, { len: 0.3 + k * 0.1, v: 1.1 + k * 0.55, vy: 0.4, r: 0.03, col: CITY.gold, pipe: 0.04, tip: false, n: 7, seg: 5 });
      }
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const s = Math.sin(a);
      const c = Math.cos(a);
      F.cyl(s * 4.55, 0.6, c * 4.55, 0.08, 0.055, 0.4, CITY.gold, { seg: 8 });
      const hit = W.jet([s * 4.55, 1.0, c * 4.55], [-s * 1.0, 6.6, -c * 1.0], wy, 0.045, JET, { n: near ? 10 : 4, seg: near ? 6 : 3, r1: 0.055, ph: i });
      W.splash(hit[0], wy + 0.012, hit[2], 0.06, 0.6, SURF, { T: 1.3, ph: i * 0.29 });
      W.drops([s * 4.35, 2.1, c * 4.35], [-s * 1.0, 4.6, -c * 1.0], wy, 4, JET, rnd, { spread: 0.25, size: 0.03 });
    }
    fountainJet(b, 0, cy + 0.36, 0, 1.1, wy, rnd, { r: 0.05, drops: 14, spread: 0.7, size: 0.04 });
    for (let i = 0; i < 4; i++) frog(b, (i / 4) * TAU + Math.PI / 4, (R - 0.2) * Math.cos(Math.PI / 8), 0.25 + 0.66, wy);
    if (near) {
      // der goldene Ring im Gitter am Beckenrand (wer ihn dreht, hat Glück)
      const ra = Math.PI / 2;
      const rf = R * Math.cos(Math.PI / 8);
      b.xf([Math.sin(ra) * (rf + 0.03), 0.6, Math.cos(ra) * (rf + 0.03)], [0, ra, 0], 1, () => {
        b.xf([0, 0, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.13, 0.026, CITY.gold, { seg: 16, tube: 6 }));
        F.ball(0, 0.13, -0.01, 0.035, IRON, { ws: 6, hs: 4 });
      });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + Math.PI / 4;
        tub(b, Math.sin(a) * (R + 1.2), 0.1, Math.cos(a) * (R + 1.2), 0.42, [BLOOM[(i + 1) % 3], BLOOM[i % 3]], { n: 5 });
      }
    }
    const P = BOSS_PLAQUE;
    plaqueRim(b, 0, 0.25 + P.y, P.z, P.w, P.h);
    return { w: 14.6, d: 14.6, h: cy + 1.5, r: 7.3, title: 'Der Schöne Brunnen', size: 'besonders', water: wy, special: 'endgegner', place: 'Nürnberg', cam: { pos: [2.2, 1.2, 9.4], look: [0, 4.2, 0] } };
  },
  extras: (kit) => [plaque(kit, 'endgegner', ['Der Schöne Brunnen', 'Staffelfinale 01.02.2018'], 0, 0.25 + BOSS_PLAQUE.y, BOSS_PLAQUE.z, BOSS_PLAQUE.w, BOSS_PLAQUE.h)],
};


export { defs as BRUNNEN_1 };

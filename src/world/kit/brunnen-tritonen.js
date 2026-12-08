// Stadt-Baukasten, Teil Brunnen: der Tritonenbrunnen vor dem Stadttor von Valletta (brunnenpass.js REAL, extra
// 'tritonen'). Wie das Original (Vincent Apap, 1959; https://en.wikipedia.org/wiki/Tritons%27_Fountain): drei Tritonen
// aus Bronze, zwei sitzend, einer kniend, auf einem Sockel aus Seetang, halten mit erhobenen Armen eine große runde
// Schale; darunter konzentrische Becken aus Travertin. Bei der Restaurierung 2018 wurden die Figuren wieder azuritblau
// gefasst wie 1959. Vereinfacht wie alles in der Miniaturwelt, auf der Grundfläche des Schalenbrunnens (Insel 4,3 m).
import { CITY, mix, rng } from './citycore.js';
import { pigeon, moss } from './parts.js';
import { TAU, JET, SURF, basin, fountainJet, paving, segs } from './brunnen-formen.js';

const TRAV = 0xebe0c8; // Travertin
const BLUE = 0x3d7aa3; // Bronze, azuritblau gefasst
const BLUE_DARK = mix(BLUE, 0x1f3f58, 0.45);
const SEAWEED = 0x55704a; // Sockel aus Seetang (Bronze, grün)
const PLATTER = mix(BLUE, 0x8fb0a8, 0.55); // die große Schale

/**
 * Ein Triton: Oberkörper eines Mannes mit Bart, statt Beinen ein geschuppter Fischschwanz; Hüfte im Ursprung, Blick
 * nach +z, die Hände in Höhe reach über der Hüfte (dort liegt die Schale auf). kneel: aufrecht kniend, der Schwanz
 * liegt hinter ihm; sonst sitzend, der Schwanz hängt nach vorn über den Sockel und rollt sich ein.
 */
function triton(b, reach, kneel) {
  const { F } = b;
  const near = b.lod === 0;
  const ws = near ? 12 : 6;
  const hs = near ? 7 : 4;
  // Fischschwanz: Glieder vom Becken bis zur Flosse, immer schmaler
  const tail = kneel
    ? [[0, 0, 0, 0.2], [0, -0.3, -0.05, 0.18], [0, -0.48, -0.3, 0.15], [0.05, -0.5, -0.6, 0.12], [0.08, -0.38, -0.85, 0.09], [0.08, -0.16, -0.96, 0.065]]
    : [[0, 0, 0, 0.2], [0, -0.12, 0.26, 0.18], [0, -0.38, 0.42, 0.155], [0.06, -0.62, 0.42, 0.13], [0.12, -0.78, 0.26, 0.1], [0.14, -0.8, 0.04, 0.075]];
  for (let i = 0; i < tail.length; i++) {
    const [x, y, z, r] = tail[i];
    F.ball(x, y, z, r, i % 2 ? BLUE_DARK : BLUE, { ws, hs, sy: 0.92 });
    if (i) {
      const [px, py, pz, pr] = tail[i - 1];
      F.rod([px, py, pz], [x, y, z], pr * 0.92, BLUE, { seg: near ? 10 : 6, r1: r * 0.92, caps: true });
    }
  }
  // Schwanzflosse: zwei flache Lappen
  const [ex, ey, ez] = tail[tail.length - 1];
  const up = kneel ? [0, 0.16, -0.1] : [0, 0.14, -0.12];
  for (const s of [-1, 1]) F.ball(ex + s * 0.09, ey + up[1], ez + up[2], 0.11, BLUE_DARK, { ws: near ? 8 : 5, hs: 4, sx: 0.55, sz: 0.3, sy: 1.2 });
  // Oberkörper, Brust, Kopf mit Bart und Locken
  // (schmale Taille, breite Brust und Schultern, vorn und hinten flacher)
  F.lathe(0, 0, 0, [[0.17, 0], [0.16, 0.12], [0.21, 0.3], [0.23, 0.4], [0.12, 0.5], [0.07, 0.54]], BLUE, { seg: near ? 14 : 6, sz: 0.78, ks: [0.85, 0.9, 1.02, 1.06, 1, 0.95] });
  if (near) for (const s of [-1, 1]) F.ball(s * 0.1, 0.34, 0.11, 0.085, BLUE, { ws: 8, hs: 5, sz: 0.55 });
  const hy = 0.7;
  F.ball(0, hy, 0.01, 0.165, BLUE, { ws, hs });
  F.ball(0, hy - 0.11, 0.08, 0.1, BLUE_DARK, { ws: near ? 9 : 5, hs: 5, sy: 1.25, sz: 0.75 });
  if (near) {
    for (let i = 0; i < 7; i++) {
      const a = -1.5 + (i / 6) * 3;
      F.ball(Math.sin(a) * 0.13, hy + 0.08 + Math.cos(a) * 0.04, Math.cos(a) * 0.05 - 0.03, 0.05, BLUE_DARK, { ws: 6, hs: 4 });
    }
    for (const s of [-1, 1]) F.ball(s * 0.058, hy + 0.025, 0.152, 0.024, CITY.ink, { ws: 5, hs: 3 });
  }
  // Arme: von den Schultern über die Ellbogen nach oben zur Schale
  for (const s of [-1, 1]) {
    const sh = [s * 0.24, 0.45, 0];
    const el = [s * 0.44, 0.45 + (reach - 0.45) * 0.48, 0.05];
    const ha = [s * 0.34, reach + 0.02, 0.08];
    F.ball(sh[0], sh[1], sh[2], 0.09, BLUE, { ws: 8, hs: 5 });
    F.rod(sh, el, 0.075, BLUE, { seg: near ? 8 : 5, r1: 0.062, caps: true });
    F.ball(el[0], el[1], el[2], 0.062, BLUE, { ws: 6, hs: 4 });
    F.rod(el, ha, 0.062, BLUE, { seg: near ? 8 : 5, r1: 0.052, caps: true });
    // die Hand liegt flach unter der Schale
    F.ball(ha[0], ha[1] - 0.02, ha[2], 0.085, BLUE, { ws: 9, hs: 5, sy: 0.8 });
  }
}

/** Der ganze Brunnen; gibt die info zurück wie jede Art (Grundfläche wie fountainBowls). */
export function tritonFountain(b) {
  const { F, W } = b;
  const near = b.lod === 0;
  const rc = b.recol;
  const rnd = rng(271);
  paving(b, 4.3);
  // äußeres Becken, flach und weit
  const R1 = 3.6;
  const r1 = basin(b, 0, 0.06, 0, R1, 0.5, { col: TRAV, t: 0.3, depth: 0.3 });
  const w1 = 0.06 + 0.5 - 0.1;
  // mittleres Becken, höher, mit einem Band aus Blattwerk außen
  const R2 = 2.35;
  F.lathe(0, 0.1, 0, [[R2 + 0.06, 0], [R2 + 0.06, w1 - 0.04]], TRAV, { seg: segs(R2, !near), top: false });
  const r2 = basin(b, 0, w1 - 0.06, 0, R2, 0.62, { col: TRAV, t: 0.26, depth: 0.34 });
  const w2 = w1 - 0.06 + 0.62 - 0.1;
  if (near) {
    const nl = Math.round((TAU * R2) / 0.22);
    for (let i = 0; i < nl; i++) {
      const a = (i / nl) * TAU;
      F.ball(Math.sin(a) * (R2 + 0.01), w1 + 0.25, Math.cos(a) * (R2 + 0.01), 0.075, mix(TRAV, 0x9a8a6a, 0.14), { ws: 6, hs: 4, sy: 1.6, sz: 0.3 });
    }
  }
  W.pool(0, w1, 0, r1, SURF, { r0: R2 + 0.08, hit: R2 + 0.5, rings: 1, seg: segs(R1, !near) });
  W.pool(0, w2, 0, r2, SURF, { r0: 0.8, hit: 1.95, rings: 1, seg: segs(R2, !near) });
  // Sockel aus Seetang: Buckel und Wedel in grüner Bronze
  b.recol = null;
  const base = w2 - 0.05;
  for (let i = 0; i < (near ? 22 : 9); i++) {
    const a = (i / (near ? 22 : 9)) * TAU * 2.6;
    const d = 0.2 + 0.55 * ((i * 37) % 11) / 11;
    F.ball(Math.sin(a) * d, base + 0.18 + (1 - d) * 0.3, Math.cos(a) * d, 0.24 + 0.08 * ((i * 13) % 5) / 5, mix(SEAWEED, BLUE_DARK, (i % 3) * 0.15), { ws: near ? 8 : 5, hs: 5, sy: 0.75 });
  }
  F.ball(0, base + 0.55, 0, 0.42, SEAWEED, { ws: near ? 12 : 6, hs: 6, sy: 0.8 });
  // Wedel, die sich aus dem Seetang nach oben biegen
  if (near) {
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4;
      const d = 0.45 + 0.3 * ((i * 7) % 5) / 5;
      const x = Math.sin(a) * d;
      const z = Math.cos(a) * d;
      F.rod([x, base + 0.1, z], [x * 1.25, base + 0.55 + 0.2 * (i % 3), z * 1.25], 0.07, mix(SEAWEED, 0x8aa86a, (i % 4) * 0.12), { seg: 5, r1: 0.015, caps: true });
    }
  }
  // die große Schale auf den Händen der Tritonen
  // (flach und weit wie das Original: ein Teller mit Lippe, unten eine Rippe, auf der die Hände liegen)
  const S = 1.3; // die Tritonen etwas größer als Menschen
  const hip = base + 0.78;
  const py = hip + 1.55;
  const RP = 1.8;
  F.lathe(0, py, 0, [[0.35, -0.05], [0.7, 0.02], [RP * 0.8, 0.1], [RP, 0.2], [RP + 0.04, 0.3], [RP - 0.06, 0.32], [RP * 0.85, 0.22]], PLATTER, { seg: segs(RP * 1.4, !near), bottom: true, ks: [0.72, 0.8, 0.9, 1, 1.06, 1, 0.92] });
  F.lathe(0, py + 0.22, 0, [[RP * 0.85, 0], [0, 0]], 0x506d70, { seg: segs(RP * 1.4, !near) });
  const wp = py + 0.27;
  const rp = RP * 0.95;
  // drei Tritonen: zwei sitzen auf dem Sockel, einer kniet (nach vorn, BrunnenTV schaut auf ihn)
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU;
    const kneel = k === 0;
    const r = kneel ? 0.62 : 0.55;
    const y = kneel ? hip - 0.12 : hip;
    b.xf([Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0], S, () => triton(b, (py - y + 0.02) / S, kneel));
  }
  b.recol = rc;
  // Wasser: in der Schale sprudelt es, über ihren Rand fällt es in Fäden ins mittlere Becken
  W.pool(0, wp, 0, rp, SURF, { r0: 0.1, hit: 0.25, rings: 1, seg: segs(1.75, !near) });
  fountainJet(b, 0, wp, 0, 0.45, wp, rnd, { r: 0.05, drops: 10, spread: 0.3 });
  const n = near ? 12 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.26;
    const s = Math.sin(a);
    const c = Math.cos(a);
    const hit = W.jet([s * (RP + 0.04), py + 0.3, c * (RP + 0.04)], [s * 0.32, 0.05, c * 0.32], w2, 0.024, JET, { n: near ? 7 : 3, seg: near ? 5 : 3, r1: 0.04, ph: i * 1.3 });
    if (i % 2 === 0) W.splash(hit[0], w2 + 0.012, hit[2], 0.04, 0.36, SURF, { T: 1.1, ph: i * 0.37 });
  }
  if (near) {
    moss(b, 3.0, 0.06, -2.6, 0.24);
    pigeon(b, Math.sin(2.4) * (R1 - 0.12), 0.56, Math.cos(2.4) * (R1 - 0.12), 2.1, 0xe8e2d8);
    pigeon(b, Math.sin(-2.0) * 3.95, 0.1, Math.cos(-2.0) * 3.95, 0.4);
  }
  return { w: 8.6, d: 8.6, h: wp + 0.5, r: 4.3, title: 'Tritonenbrunnen', size: 'klein', water: w1, cam: { pos: [1.1, 1.2, 5.6], look: [0, 1.9, 0] } };
}

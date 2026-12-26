// Stadt-Baukasten, Teil Brunnen: die zweite Familie (Städte-Schritt, 20.11.): Ziehbrunnen, Froschbrunnen, Gänseliesel, Fischbrunnen,
// Löwenbrunnen, Wassertisch, Rundbecken mit Strahlen.
// Aus fountains.js gelöst; dieselben Regeln wie dort (Kopf von fountains.js).
import { DACH } from '../../curve.js';
import { PAL, CITY, mix, rng } from './citycore.js';
import { tub, moss, pigeon, bench, BLOOM } from './parts.js';
import { seerose } from './blumen.js';
import { FLOOR, GRANITE, IRON, JET, SAND, SURF, TAU, basin, bowl, currentDeco, fountainJet, frog, paving, segs, topFig } from './brunnen-formen.js';

/** Die Arten dieser Familie, in der Reihenfolge der Anmeldung (fountains.js setzt die Familien zusammen). */
const defs = {};

// --- Die zweite Familie (Städte-Schritt, 20.11.): klein genug für jede Insel, jede mit eigener Form und eigenem Stein --
const LIME = 0xddd3be; // heller Kalkstein
const RED = mix(CITY.redStone, 0xffffff, 0.22); // roter Sandstein, aufgehellt
export const FIELD = mix(PAL.stone, 0x9c8c76, 0.45); // Feldstein
export const BASALT = 0x66717d; // dunkler Granit
export const PATINA = 0x78ab8f; // Bronze mit Grünspan
const MANE = 0xd59d44; // Löwenmähne (Messing)

// --- 11. Ziehbrunnen: runder Schacht aus Feldsteinen, Holzdach auf zwei Pfosten, Kurbel, Seil und tropfender Eimer -
defs.fountainWell = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(113);
    paving(b, 2.3, { col: mix(PAL.cobble, 0x9a8a78, 0.2) });
    const y0 = 0.08;
    const R = 0.98;
    const hw = 0.84;
    const seg = segs(R * 1.6, !near);
    // Mauer: Fuß, Wand, Abdeckplatte mit runder Kante, innen hinab bis zum dunklen Wasser
    F.lathe(0, y0, 0, [[R + 0.05, 0], [R + 0.05, 0.08], [R, 0.12], [R, hw - 0.1], [R + 0.06, hw - 0.06], [R + 0.06, hw], [R - 0.26, hw], [R - 0.26, hw - 0.03], [R - 0.21, hw - 0.08], [R - 0.21, 0.3]],
      [FIELD, FIELD, FIELD, LIME, LIME, LIME, LIME, FIELD, FIELD, FLOOR], { seg, ks: [0.78, 0.84, 0.88, 1, 1.02, 1.06, 1.04, 0.86, 0.8, 0.55] });
    const wy = y0 + 0.5;
    W.pool(0, wy, 0, R - 0.22, mix(SURF, FLOOR, 0.45), { seg, hit: 0.3, rings: 1 });
    if (near) {
      // Feldsteine, die aus der Mauer schauen: zwei versetzte Reihen
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 14; i++) {
          const a = ((i + row * 0.5) / 14) * TAU;
          const k = 0.92 + 0.12 * ((i * 7 + row * 3) % 5) / 4;
          b.at(Math.sin(a) * R, y0 + 0.24 + row * 0.27, Math.cos(a) * R, a, () => F.rbox(0, 0, 0, 0.32, 0.17, 0.07, 0.035, mix(FIELD, 0xffffff, 0.08 * (i % 3)), { seg: 2, k }));
        }
      }
    }
    // Pfosten, Dach aus zwei Schindelflächen mit Firstbalken; die Platten sind unten geschlossen (Zielkamera und
    // BrunnenTV schauen von unten hinauf: ohne Unterseite sah man durchs Dach, Testfahrt Wüstenrot 13.12.2026)
    const wood = CITY.woodDark;
    for (const x of [-1.12, 1.12]) F.rbox(x, y0 - 0.02, 0, 0.15, 2.4, 0.15, 0.035, wood, { seg: 2, ks: [0.85, 1.02] });
    const roof = PAL.roof[1];
    for (const k of [-1, 1]) {
      b.xf([k * 0.675, 2.675, 0], [0, 0, -k * 0.507], 1, () => {
        b.dach(() => {
          F.rbox(0, -0.04, 0, 1.6, 0.08, 1.7, 0.035, roof, { seg: 2, ks: [0.86, 1.04], bottom: true });
          if (near) for (let i = 0; i < 4; i++) F.box(-0.6 + i * 0.4, 0.035, 0, 0.03, 0.025, 1.66, mix(roof, CITY.ink, 0.2), { skip: 'b' });
        }, DACH);
      });
    }
    F.rod([0, 3.06, -0.9], [0, 3.06, 0.9], 0.06, wood, { seg: 8, caps: true });
    topFig(b, 0, 3.1, 0, 0.55, null);
    // Welle mit Seiltrommel und Kurbel, das Seil hinab zum Eimer
    F.rod([-1.08, 1.86, 0], [1.3, 1.86, 0], 0.055, CITY.wood, { seg: 10, caps: true });
    F.rod([-0.32, 1.86, 0], [0.32, 1.86, 0], 0.1, 0xd9c49a, { seg: 12, caps: true });
    F.rod([1.3, 1.86, 0], [1.3, 1.6, 0.05], 0.03, IRON, { seg: 6, caps: true });
    F.rod([1.3, 1.6, 0.05], [1.48, 1.6, 0.05], 0.035, CITY.woodDark, { seg: 6, caps: true });
    F.rod([0, 1.78, 0.05], [0, 1.45, 0.05], 0.014, 0xd9c49a, { seg: 5 });
    // Holzeimer mit zwei Eisenbändern und Henkel; daraus tropft es in den Schacht. (ks je Profilpunkt: der letzte, der
    // Boden innen, fehlte bis zum Audit 8, Befund BK-1 – Innenwand unten und Boden hatten die Farbe NaN)
    const bc = mix(CITY.wood, 0xffffff, 0.1);
    F.lathe(0, 1.02, 0.05, [[0.13, 0], [0.135, 0.06], [0.15, 0.08], [0.155, 0.16], [0.17, 0.19], [0.175, 0.27], [0.16, 0.27], [0.15, 0.06]], [bc, IRON, bc, IRON, bc, bc, mix(bc, CITY.ink, 0.3)], { seg: near ? 14 : 8, ks: [0.8, 0.9, 0.95, 1, 1, 1.05, 0.8, 0.7] });
    // (der Henkel steht nach oben und hängt am Seil. Bis zum 22.12.2026 lag er im Eimer, und der schwebte darunter)
    b.xf([0, 1.29, 0.05], [-Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.17, 0.011, IRON, { seg: 10, tube: 4, a0: -Math.PI / 2, a1: Math.PI / 2 }));
    W.drops([0.06, 1.02, 0.08], [0, 0.15, 0], wy, 4, JET, rnd, { spread: 0.05, size: 0.016 });
    W.splash(0.06, wy + 0.012, 0.08, 0.04, 0.4, mix(SURF, FLOOR, 0.45), { T: 1.4 });
    if (near) {
      tub(b, -1.62, y0, 0.95, 0.3, [PAL.red, 0xf4a6c0]);
      tub(b, 1.55, y0, -1.0, 0.26, [PAL.signYellow, PAL.orange]);
      moss(b, -0.75, y0, -0.95, 0.2);
      pigeon(b, 0, 3.12, 0.55, 1.2, 0xb8bec6); // auf dem Firstbalken
      pigeon(b, -0.62, y0 + hw, 0.62, 2.6);
    }
    return { w: 4.6, d: 4.6, h: 3.45, r: 2.4, title: 'Ziehbrunnen', size: 'dorf', water: wy, cam: { pos: [1.1, 1.2, 3.2], look: [0, 1.35, 0] } };
  },
};

// --- 12. Froschbrunnen: ein dicker, freundlicher Frosch mit Krönchen auf einer Steinkugel spuckt einen Bogen ins Becken,
// vier kleine Frösche am Rand spucken mit, Seerosenblätter treiben ---------------------------------------------------
defs.fountainFrog = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(127);
    paving(b, 2.65);
    const R = 2.0;
    const by = 0.08;
    const rw = basin(b, 0, by, 0, R, 0.62, { col: LIME, t: 0.3 });
    const wy = by + 0.62 - 0.12;
    W.pool(0, wy, 0, rw, SURF, { r0: 0.5, hit: 1.3, rings: 1, seg: segs(R, !near) });
    // Sockel und Steinkugel
    F.lathe(0, by, 0, [[0.5, 0], [0.5, 0.42], [0.4, 0.5], [0.32, 0.72], [0.44, 0.8], [0.44, 0.86], [0.3, 0.9]], LIME, { seg: near ? 20 : 10, ks: [0.7, 0.85, 0.9, 0.95, 1, 1.04, 1] });
    F.ball(0, by + 1.18, 0, 0.36, mix(LIME, PAL.stone, 0.4), { ws: near ? 16 : 8, hs: near ? 10 : 5 });
    // der Frosch: Bauch nach vorn (+z), Kopf mit großen Augen, Krönchen, Beinchen
    const green = 0x67b85a;
    const fy = by + 1.5;
    b.at(0, fy, 0, 0, () => {
      F.ball(0, 0.16, -0.04, 0.32, green, { ws: near ? 14 : 8, hs: near ? 8 : 5, sy: 0.72, sz: 1.08 });
      F.ball(0, 0.4, 0.1, 0.25, green, { ws: near ? 14 : 8, hs: near ? 8 : 5, sy: 0.8 });
      F.ball(0, 0.14, 0.2, 0.19, mix(green, 0xffffff, 0.5), { ws: near ? 10 : 6, hs: 5, sy: 0.8, sz: 0.5 });
      for (const k of [-1, 1]) {
        F.ball(k * 0.11, 0.56, 0.13, 0.095, PAL.frame, { ws: near ? 10 : 6, hs: near ? 6 : 4 });
        if (near) F.ball(k * 0.11, 0.575, 0.21, 0.042, CITY.ink, { ws: 6, hs: 4 });
        F.ball(k * 0.2, 0.06, 0.2, 0.08, green, { ws: 8, hs: 4, sy: 0.6, sz: 1.3 });
        F.ball(k * 0.27, 0.08, -0.12, 0.15, mix(green, 0x2f5f43, 0.2), { ws: near ? 10 : 6, hs: 4, sy: 0.6, sz: 1.3 });
        if (near) F.ball(k * 0.16, 0.42, 0.29, 0.035, 0xf4a6a0, { ws: 6, hs: 3, sz: 0.4 });
      }
      // Krönchen: Reif mit fünf Zacken und Kugeln
      F.lathe(0, 0.6, 0.06, [[0.1, 0], [0.11, 0.05], [0.1, 0.06]], CITY.gold, { seg: 12, top: false });
      if (near) for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        F.cyl(Math.sin(a) * 0.1, 0.65, 0.06 + Math.cos(a) * 0.1, 0.022, 0.006, 0.07, CITY.gold, { seg: 5 });
        F.ball(Math.sin(a) * 0.1, 0.725, 0.06 + Math.cos(a) * 0.1, 0.014, PAL.red, { ws: 5, hs: 3 });
      }
    });
    // er spuckt einen Bogen nach vorn ins Becken
    const hit = W.jet([0, fy + 0.34, 0.33], [0, 1.4, 1.35], wy, 0.034, JET, { n: near ? 10 : 4, seg: near ? 6 : 3, r1: 0.045 });
    W.splash(hit[0], wy + 0.012, hit[2], 0.06, 0.5, SURF, { T: 1.3 });
    W.splash(hit[0], wy + 0.012, hit[2], 0.06, 0.5, SURF, { T: 1.3, ph: 0.5 });
    W.drops([hit[0], wy + 0.02, hit[2]], [0, 1.0, 0], wy, 5, JET, rnd, { spread: 0.3, size: 0.02 });
    for (let i = 0; i < 4; i++) frog(b, (i / 4) * TAU + Math.PI / 4, R - 0.2, by + 0.62, wy);
    if (near) {
      for (const [x, z, r, f] of [[-1.05, 0.55, 0.2, 1], [-0.8, 0.95, 0.15, 0], [1.1, -0.35, 0.18, 1], [0.55, -1.15, 0.16, 0]]) {
        F.disc(x, wy + 0.015, z, r, 0x4f9a52, { up: true, seg: 12 });
        if (f) seerose(b, x + 0.04, wy + 0.02, z, 0.1, 0xf4a6c0);
      }
      tub(b, -2.3, by, -0.9, 0.3, [PAL.signYellow, PAL.red]);
      pigeon(b, Math.sin(2.6) * (R + 0.35), by, Math.cos(2.6) * (R + 0.35), 2.4, 0xb8bec6);
    }
    return { w: 5.3, d: 5.3, h: 2.35, r: 2.7, title: 'Froschbrunnen', size: 'dorf', water: wy, cam: { pos: [1.1, 1.2, 3.7], look: [0, 1.45, 0] } };
  },
};

// --- 13. Gänselieselbrunnen: achteckiges Becken, Säule mit Schale, obenauf ein Mädchen mit einer Gans unter dem Arm –
// die Gans spuckt in die Schale, aus der Schale rinnt es ins Becken ---------------------------------------------------
defs.fountainGoose = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(131);
    paving(b, 2.75);
    const R = 2.05;
    const by = 0.08;
    const oct = { seg: 8, a0: Math.PI / 8, a1: Math.PI / 8 + TAU };
    const rw = basin(b, 0, by, 0, R, 0.66, { col: RED, t: 0.3, oct: true });
    const wy = by + 0.66 - 0.13;
    W.pool(0, wy, 0, rw, SURF, { r0: 0.5, hit: 1.25, rings: 1, ...oct });
    // Säule mit Schale
    F.lathe(0, by, 0, [[0.46, 0], [0.46, 0.5], [0.36, 0.6], [0.27, 0.76], [0.25, 1.4], [0.34, 1.48], [0.44, 1.56], [0.44, 1.68], [0.3, 1.72]], RED, { seg: near ? 18 : 10, ks: [0.7, 0.86, 0.92, 0.95, 1, 1, 1.02, 1.05, 1] });
    const [w2, r2] = bowl(b, 0, by + 0.9, 0, 0.66, { col: mix(RED, 0xffffff, 0.15) });
    W.pool(0, w2, 0, r2, SURF, { r0: 0.26, hit: 0.48, rings: 1, seg: near ? 20 : 10 });
    for (let i = 0; i < (near ? 8 : 4); i++) {
      const a = (i / (near ? 8 : 4)) * TAU + 0.3;
      const hit = W.jet([Math.sin(a) * 0.65, w2 + 0.02, Math.cos(a) * 0.65], [Math.sin(a) * 0.4, 0.05, Math.cos(a) * 0.4], wy, 0.026, JET, { n: near ? 6 : 2, seg: near ? 5 : 3, r1: 0.036, ph: i * 1.3 });
      if (i % 2 === 0) W.splash(hit[0], wy + 0.012, hit[2], 0.04, 0.32, SURF, { T: 1.1, ph: i * 0.29 });
    }
    // das Mädchen (Bronze mit Grünspan): Glockenrock, Mieder, Kopf mit Dutt und Zöpfen, Korb am rechten Arm
    const top = by + 1.72;
    const pat = PATINA;
    const dark = mix(PATINA, 0x2f4f46, 0.35);
    b.at(0, top, 0, 0, () => {
      F.lathe(0, 0, 0, [[0.24, 0], [0.24, 0.04], [0.2, 0.2], [0.14, 0.42], [0.11, 0.5]], pat, { seg: near ? 16 : 8, ks: [0.8, 0.85, 0.95, 1, 1] });
      F.ball(0, 0.62, 0, 0.12, pat, { ws: near ? 12 : 8, hs: 6, sy: 1.25, sz: 0.85 });
      F.ball(0, 0.88, 0.01, 0.13, mix(pat, 0xffffff, 0.12), { ws: near ? 14 : 8, hs: near ? 8 : 5 });
      F.ball(0, 0.95, -0.08, 0.075, dark, { ws: 8, hs: 5 });
      if (near) {
        for (const k of [-1, 1]) {
          F.rod([k * 0.09, 0.9, -0.06], [k * 0.12, 0.66, -0.07], 0.03, dark, { seg: 6, caps: true });
          F.ball(k * 0.045, 0.9, 0.12, 0.016, CITY.ink, { ws: 5, hs: 3 });
          F.ball(k * 0.075, 0.855, 0.11, 0.02, mix(pat, 0xf4a6a0, 0.4), { ws: 5, hs: 3, sz: 0.4 });
        }
        F.ball(0, 0.03, 0.2, 0.04, dark, { ws: 6, hs: 3, sy: 0.6 });
      }
      // rechter Arm mit Korb, linker Arm um die Gans
      F.rod([0.11, 0.7, 0], [0.18, 0.5, 0.06], 0.035, pat, { seg: 6, caps: true });
      F.lathe(0.21, 0.36, 0.08, [[0.05, 0], [0.09, 0.08], [0.095, 0.11]], dark, { seg: near ? 10 : 6, top: false });
      if (near) b.xf([0.21, 0.47, 0.08], [0, 0, Math.PI / 2], 1, () => F.torus(0, 0, 0, 0.09, 0.009, dark, { seg: 8, tube: 4, a0: 0, a1: Math.PI }));
      F.rod([-0.11, 0.7, 0], [-0.17, 0.56, 0.12], 0.035, pat, { seg: 6, caps: true });
      // die Gans unter dem linken Arm: Leib, Hals, Kopf, goldener Schnabel
      F.ball(-0.2, 0.55, 0.06, 0.12, mix(pat, 0xffffff, 0.25), { ws: near ? 12 : 8, hs: 6, sz: 1.35 });
      F.rod([-0.2, 0.6, 0.18], [-0.22, 0.74, 0.22], 0.038, mix(pat, 0xffffff, 0.25), { seg: 6 });
      F.ball(-0.22, 0.77, 0.24, 0.052, mix(pat, 0xffffff, 0.25), { ws: 8, hs: 5 });
      F.rod([-0.22, 0.765, 0.28], [-0.22, 0.75, 0.33], 0.02, CITY.gold, { seg: 6, r1: 0.008, caps: true });
      if (near) for (const k of [-1, 1]) F.ball(-0.22 + k * 0.03, 0.79, 0.27, 0.01, CITY.ink, { ws: 4, hs: 3 });
      // eine zweite Gans zu ihren Füßen
      F.ball(0.26, 0.11, 0.06, 0.1, mix(pat, 0xffffff, 0.2), { ws: near ? 10 : 6, hs: 5, sz: 1.3 });
      F.rod([0.26, 0.15, 0.16], [0.28, 0.3, 0.2], 0.032, mix(pat, 0xffffff, 0.2), { seg: 6 });
      F.ball(0.28, 0.32, 0.21, 0.045, mix(pat, 0xffffff, 0.2), { ws: 8, hs: 5 });
      F.rod([0.28, 0.315, 0.245], [0.28, 0.3, 0.29], 0.017, CITY.gold, { seg: 6, r1: 0.007, caps: true });
    });
    // die Gans spuckt in die Schale
    const hit = W.jet([-0.22, top + 0.745, 0.335], [0, 0.15, 0.16], w2, 0.018, JET, { n: near ? 8 : 3, seg: near ? 5 : 3, r1: 0.026 });
    W.splash(hit[0], w2 + 0.012, hit[2], 0.03, 0.22, SURF, { T: 1.0 });
    W.drops([hit[0], w2 + 0.02, hit[2]], [0, 0.6, 0], w2, 3, JET, rnd, { spread: 0.12, size: 0.012 });
    if (near) {
      for (let i = 0; i < 2; i++) {
        const a = 2.0 + i * 2.3;
        tub(b, Math.sin(a) * 2.42, by, Math.cos(a) * 2.42, 0.28, [BLOOM[i * 2], BLOOM[i * 2 + 1]]);
      }
      moss(b, Math.sin(-0.4) * (R + 0.1), by, Math.cos(-0.4) * (R + 0.1), 0.2);
      pigeon(b, Math.sin(1.0) * (R - 0.14), by + 0.66, Math.cos(1.0) * (R - 0.14), 2.6);
    }
    return { w: 5.5, d: 5.5, h: 2.85, r: 2.8, title: 'Gänselieselbrunnen', size: 'klein', water: wy, cam: { pos: [1.0, 1.3, 3.6], look: [0, 1.9, 0] } };
  },
};

// --- 14. Fischbrunnen: ein dicker Koi springt aus einem bemoosten Felsen und spuckt in die Höhe, vier kleine Fischköpfe am
// Rand spucken zur Mitte ---------------------------------------------------------------------------------------------
defs.fountainFish = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(137);
    paving(b, 2.75, { col: mix(PAL.cobble, 0x8a9aa8, 0.25) });
    const R = 2.1;
    const by = 0.08;
    const rw = basin(b, 0, by, 0, R, 0.6, { col: mix(GRANITE, 0xffffff, 0.15), t: 0.3 });
    const wy = by + 0.6 - 0.12;
    W.pool(0, wy, 0, rw, SURF, { r0: 0.75, hit: 1.25, rings: 1, seg: segs(R, !near) });
    // Felsen mit Moos
    const rock = mix(PAL.stone, CITY.slate, 0.35);
    F.ball(0, by + 0.4, 0, 0.66, rock, { ws: near ? 14 : 8, hs: near ? 8 : 5, sy: 0.72 });
    F.ball(0.36, by + 0.55, -0.22, 0.42, mix(rock, 0xffffff, 0.08), { ws: near ? 12 : 7, hs: near ? 7 : 4, sy: 0.8 });
    F.ball(-0.32, by + 0.5, 0.14, 0.38, mix(rock, CITY.ink, 0.06), { ws: near ? 12 : 7, hs: near ? 7 : 4, sy: 0.7 });
    if (near) {
      moss(b, 0.2, by + 0.86, -0.3, 0.2);
      moss(b, -0.42, by + 0.74, 0.2, 0.16);
    }
    // der Koi: Spindel (Rotationskörper) schräg nach vorn oben, Rücken nach hinten; Flossen, Augen, weiße Flecken
    const koi = 0xf2913a;
    const pale = 0xfdf1e4;
    b.xf([0, by + 1.0, -0.05], [0.72, 0, 0], 1, () => {
      F.lathe(0, 0, 0, [[0.02, 0], [0.09, 0.06], [0.17, 0.22], [0.22, 0.46], [0.21, 0.66], [0.16, 0.84], [0.1, 0.95], [0.05, 1.0]], koi, { seg: near ? 16 : 8, ks: [0.8, 0.86, 0.94, 1, 1.04, 1.06, 1.04, 1] });
      // Schwanzflosse: zwei flache Lappen
      for (const k of [-1, 1]) b.xf([k * 0.07, -0.06, 0], [0, 0, k * 0.5], 1, () => F.ball(0, -0.1, 0, 0.13, mix(koi, 0xffffff, 0.2), { ws: near ? 10 : 6, hs: 5, sx: 0.25, sy: 1.3 }));
      // Rückenflosse (hinten, −z) und zwei Brustflossen
      F.ball(0, 0.5, -0.2, 0.15, mix(koi, 0xb5442a, 0.25), { ws: near ? 10 : 6, hs: 5, sx: 0.22, sy: 1.4 });
      for (const k of [-1, 1]) b.xf([k * 0.2, 0.7, 0.04], [0, 0, -k * 0.7], 1, () => F.ball(0, 0, 0, 0.08, mix(koi, 0xffffff, 0.2), { ws: 8, hs: 4, sx: 0.3, sy: 1.4 }));
      for (const k of [-1, 1]) {
        F.ball(k * 0.135, 0.8, 0.07, 0.05, PAL.frame, { ws: 8, hs: 5 });
        if (near) F.ball(k * 0.16, 0.81, 0.09, 0.024, CITY.ink, { ws: 6, hs: 4 });
      }
      if (near) for (const [x, y, z, r] of [[0.14, 0.4, 0.13, 0.08], [-0.12, 0.3, 0.15, 0.07], [0.0, 0.6, 0.2, 0.06], [-0.16, 0.55, -0.1, 0.07]]) F.ball(x, y, z, r, pale, { ws: 8, hs: 4, sz: 0.45 });
      // offenes Maul
      F.lathe(0, 0.97, 0, [[0.05, 0], [0.065, 0.04], [0.045, 0.06]], mix(koi, 0xb5442a, 0.4), { seg: 10, top: false });
    });
    // Maul vorn oben: der Strahl steigt und fällt ins Becken
    const mouth = [0, by + 1.0 + Math.cos(0.72) * 1.02, -0.05 + Math.sin(0.72) * 1.02];
    W.jet(mouth, [0, 3.0, 0.55], wy, 0.042, JET, { apex: true, n: near ? 8 : 3, seg: near ? 6 : 3, r1: 0.05 });
    const hit = W.jet(mouth, [0, 3.0, 0.55], wy, 0.042, JET, { n: near ? 12 : 4, seg: near ? 6 : 3, r1: 0.05, ph: 0.4 });
    W.drops([0, mouth[1] + 0.4, mouth[2] + 0.07], [0, 2.0, 0.4], wy, 10, JET, rnd, { spread: 0.25, size: 0.028, duese: [mouth[1], 0.25] });
    W.splash(hit[0], wy + 0.012, hit[2], 0.07, 0.55, SURF, { T: 1.4 });
    W.splash(hit[0], wy + 0.012, hit[2], 0.07, 0.55, SURF, { T: 1.4, ph: 0.5 });
    // kleine Fischköpfe am Rand, spucken zur Mitte
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI / 4;
      const rr = R - 0.14;
      b.at(Math.sin(a) * rr, by + 0.6, Math.cos(a) * rr, a + Math.PI, () => {
        F.ball(0, 0.1, 0, 0.12, koi, { ws: near ? 10 : 6, hs: 5, sz: 1.3 });
        if (near) for (const k of [-1, 1]) F.ball(k * 0.07, 0.15, 0.08, 0.025, CITY.ink, { ws: 5, hs: 3 });
        F.ball(0, 0.03, -0.12, 0.08, mix(koi, 0xffffff, 0.2), { ws: 6, hs: 3, sx: 0.3, sy: 1.2 });
      });
      const s = Math.sin(a + Math.PI);
      const c = Math.cos(a + Math.PI);
      const p0 = [Math.sin(a) * rr + s * 0.15, by + 0.7, Math.cos(a) * rr + c * 0.15];
      const h2 = W.jet(p0, [s * 1.1, 0.9, c * 1.1], wy, 0.024, JET, { n: near ? 7 : 3, seg: near ? 5 : 3, r1: 0.032, ph: i * 1.7 });
      W.splash(h2[0], wy + 0.012, h2[2], 0.04, 0.32, SURF, { T: 1.1, ph: i * 0.3 });
    }
    if (near) {
      tub(b, Math.sin(2.3) * 2.45, by, Math.cos(2.3) * 2.45, 0.28, [0xb07cc6, PAL.blossom[1]]);
      tub(b, Math.sin(-2.1) * 2.45, by, Math.cos(-2.1) * 2.45, 0.28, [PAL.red, PAL.signYellow]);
      pigeon(b, Math.sin(-0.7) * (R + 0.3), by, Math.cos(-0.7) * (R + 0.3), 0.4);
    }
    return { w: 5.5, d: 5.5, h: 2.9, r: 2.8, title: 'Fischbrunnen', size: 'klein', water: wy, cam: { pos: [1.2, 1.2, 3.7], look: [0, 1.35, 0] } };
  },
};

// --- 15. Löwenbrunnen: freistehende Brunnenwand mit Giebel, drei Löwenköpfe aus Messing spucken in einen langen Trog -
defs.fountainLion = {
  kind: 'fountain', far: true, fade: 1.4, low: 0.84,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(139);
    paving(b, 2.75);
    const y0 = 0.08;
    const wall = mix(SAND, CITY.sandDark, 0.35);
    const wz = -0.85;
    // Wand: Sockel, Wand, Gesims, Giebel mit Kugel; hinten schlicht und geschlossen
    F.rbox(0, y0 - 0.02, wz, 3.45, 0.24, 0.66, 0.05, mix(wall, CITY.ink, 0.12), { seg: 2 });
    F.rbox(0, y0 + 0.2, wz, 3.3, 1.62, 0.5, 0.05, wall, { seg: 2, ks: [0.86, 1.04] });
    F.rbox(0, y0 + 1.8, wz, 3.5, 0.15, 0.64, 0.06, mix(wall, 0xffffff, 0.25), { seg: 2, prof: [[0.04, 0], [0, 0.07], [0, 0.15]] });
    F.extrude([[-0.85, y0 + 1.95], [0.85, y0 + 1.95], [0, y0 + 2.42]], wz - 0.2, wz + 0.2, wall, { g: [0.95, 1.05] });
    F.ball(0, y0 + 2.48, wz, 0.1, CITY.gold, { ws: 10, hs: 6 });
    for (const x of [-1.66, 1.66]) F.ball(x, y0 + 2.02, wz, 0.08, mix(wall, 0xffffff, 0.25), { ws: 8, hs: 5 });
    // drei Nischen hinter den Köpfen
    const front = wz + 0.25;
    const nseg = near ? 10 : 6;
    for (const x of [-1.05, 0, 1.05]) {
      const pts = [[x - 0.4, y0 + 0.62], [x + 0.4, y0 + 0.62]];
      for (let i = 0; i <= nseg; i++) pts.push([x + Math.cos((i / nseg) * Math.PI) * 0.4, y0 + 1.36 + Math.sin((i / nseg) * Math.PI) * 0.4]);
      F.extrude(pts, front, front + 0.012, mix(wall, CITY.sandDark, 0.7), { caps: 'f', sides: false });
    }
    // Trog vor der Wand
    const th = 0.7;
    const tz = -0.2;
    F.rbox(0, y0, tz, 3.0, th, 0.86, 0.12, [wall, wall, wall, wall, wall, FLOOR], { prof: [[0.03, 0], [0, 0.08], [0, th - 0.05], [0.02, th], [0.15, th], [0.15, th - 0.32]], ks: [0.8, 0.9, 1, 1.04, 0.95, 0.85], seg: near ? 4 : 2 });
    const wy = y0 + th - 0.1;
    W.poolRect(0, wy, tz, 2.68, 0.54, SURF, { c: [0, 0.05], rings: 0.9 });
    // Löwenköpfe: Mähne, Gesicht, Schnauze, Nase, Augen, Ohren; aus dem Maul ein Rohr und der Strahl
    const face = 0xe9bf62;
    const lh = y0 + 1.12;
    for (const x of [-1.05, 0, 1.05]) {
      F.ball(x, lh, front + 0.02, 0.3, MANE, { ws: near ? 16 : 8, hs: near ? 8 : 5, sz: 0.42 });
      if (near) for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        F.ball(x + Math.sin(a) * 0.29, lh + Math.cos(a) * 0.29, front + 0.04, 0.075, mix(MANE, CITY.woodDark, 0.12 * (i % 2)), { ws: 7, hs: 4, sz: 0.6 });
      }
      F.ball(x, lh - 0.02, front + 0.13, 0.17, face, { ws: near ? 14 : 8, hs: near ? 8 : 5, sz: 0.7 });
      for (const k of [-1, 1]) {
        F.ball(x + k * 0.15, lh + 0.15, front + 0.08, 0.06, face, { ws: 7, hs: 4, sz: 0.6 });
        F.ball(x + k * 0.055, lh - 0.08, front + 0.22, 0.07, mix(face, 0xffffff, 0.3), { ws: 8, hs: 5, sz: 0.8 });
        if (near) F.ball(x + k * 0.065, lh + 0.05, front + 0.235, 0.025, CITY.ink, { ws: 5, hs: 3 });
      }
      F.ball(x, lh - 0.02, front + 0.27, 0.035, 0x7a4a2c, { ws: 6, hs: 4 });
      F.rod([x, lh - 0.15, front + 0.18], [x, lh - 0.17, front + 0.36], 0.026, mix(IRON, CITY.gold, 0.3), { seg: 8, caps: true });
      const hit = W.jet([x, lh - 0.175, front + 0.37], [0, 0.1, 0.62], wy, 0.026, JET, { n: near ? 8 : 3, seg: near ? 6 : 3, r1: 0.036, ph: x * 2 });
      W.splash(hit[0], wy + 0.012, hit[2], 0.04, 0.3, SURF, { T: 1.1, ph: x });
      W.drops([hit[0], wy + 0.02, hit[2]], [0, 0.8, 0], wy, 3, JET, rnd, { spread: 0.15, size: 0.014 });
    }
    if (near) {
      // Efeu an den oberen Ecken, Blumen vor dem Trog, eine Taube auf dem Gesims
      for (const [x, y, r] of [[-1.5, 1.95, 0.18], [-1.34, 2.04, 0.14], [-1.62, 1.72, 0.13], [1.52, 1.9, 0.16], [1.6, 1.68, 0.12]]) F.ball(x, y0 + y, wz + 0.22, r, CITY.leafDark, { ws: 8, hs: 5, sz: 0.5 });
      tub(b, -1.95, y0, 0.75, 0.3, [PAL.red, 0xf4a6c0]);
      tub(b, 1.95, y0, 0.75, 0.3, [PAL.signYellow, PAL.blossom[1]]);
      pigeon(b, 0.7, y0 + 1.95, wz + 0.05, 0.3);
      moss(b, -1.4, y0, 0.32, 0.18);
    }
    return { w: 5.5, d: 5.5, h: 2.7, r: 2.8, title: 'Löwenbrunnen', size: 'klein', water: wy, cam: { pos: [0.9, 1.2, 3.1], look: [0, 1.0, -0.5] } };
  },
};

// --- 16. Wassertisch: ein Tisch aus dunklem Granit, über dessen Kanten ein Wasserfilm in eine Rinne läuft; drei kleine
// Sprudel auf der Platte, Sitzwürfel daneben ------------------------------------------------------------------------
defs.fountainCube = {
  kind: 'fountain', far: true, fade: 1.0, low: 0.88,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(149);
    paving(b, 2.75, { col: mix(PAL.stone, 0xffffff, 0.3), h: 0.07 });
    // Rinne: dunkle Grundplatte, darin Wasser, außen ein flacher Rand
    F.rbox(0, 0.0, 0, 2.86, 0.075, 2.86, 0.08, mix(BASALT, CITY.ink, 0.25), { seg: 2 });
    for (const k of [-1, 1]) {
      F.rbox(0, 0.0, k * 1.38, 2.86, 0.12, 0.1, 0.03, BASALT, { seg: 1 });
      F.rbox(k * 1.38, 0.0, 0, 0.1, 0.12, 2.66, 0.03, BASALT, { seg: 1 });
    }
    W.poolRect(0, 0.098, 0, 2.66, 2.66, mix(SURF, BASALT, 0.35), { rings: 0.6 });
    // Tisch und Wasserfilm darauf
    const ty = 0.075;
    const th = 0.68;
    F.rbox(0, ty, 0, 2.2, th, 2.2, 0.05, BASALT, { seg: 2, prof: [[0, 0], [0, th - 0.05], [0.02, th]], ks: [0.78, 1, 1.1] });
    const top = ty + th + 0.007;
    W.poolRect(0, top, 0, 2.14, 2.14, SURF, { c: [0.1, -0.1], rings: 1 });
    // der Film an den vier Seiten (senkrechte Wasserflächen knapp vor dem Stein), darüber rinnt es in Fäden hinab
    for (let side = 0; side < 4; side++) {
      const a = (side / 4) * TAU;
      b.at(Math.sin(a) * 1.112, ty + th / 2 + 0.005, Math.cos(a) * 1.112, a, () => b.xf([0, 0, 0], [Math.PI / 2, 0, 0], 1, () => W.poolRect(0, 0, 0, 2.17, th - 0.01, mix(SURF, BASALT, 0.18), { c: [0.3 * side - 0.4, -0.6], rings: 0.9 })));
    }
    const n = near ? 7 : 3;
    for (let side = 0; side < 4; side++) {
      const a = (side / 4) * TAU;
      const s = Math.sin(a);
      const c = Math.cos(a);
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n - 0.5) * 1.9;
        const x = s * 1.105 + c * t;
        const z = c * 1.105 - s * t;
        const hit = W.jet([x, top, z], [s * 0.22, 0, c * 0.22], 0.098, 0.016, JET, { n: near ? 5 : 2, seg: near ? 4 : 3, r1: 0.024, ph: i * 1.1 + side });
        if (near && i % 2 === 0) W.splash(hit[0], 0.11, hit[2], 0.03, 0.12, SURF, { T: 0.9, ph: i * 0.37 });
      }
    }
    // drei Sprudel auf der Platte
    for (const [x, z, h] of [[-0.5, -0.4, 0.34], [0.45, 0.15, 0.26], [-0.05, 0.6, 0.2]]) {
      F.cyl(x, top - 0.008, z, 0.06, 0.05, 0.02, PAL.steel, { seg: 10 });
      fountainJet(b, x, top + 0.01, z, h, top, rnd, { r: 0.03, drops: 5, spread: 0.1, size: 0.016 });
      W.splash(x, top + 0.012, z, 0.05, 0.3, SURF, { T: 1.0, ph: x });
    }
    // Sitzwürfel mit Holzauflage, eine Taube auf der Platte
    for (const [x, z, ry] of [[-2.05, 1.25, 0.5], [2.1, 1.1, -0.4]]) {
      b.at(x, 0.05, z, ry, () => {
        F.rbox(0, 0, 0, 0.62, 0.42, 0.62, 0.06, mix(PAL.stone, 0xffffff, 0.15), { seg: 2, ks: [0.84, 1] });
        if (near) F.rbox(0, 0.42, 0, 0.54, 0.045, 0.54, 0.05, CITY.wood, { seg: 2 });
      });
    }
    if (near) {
      pigeon(b, 0.85, top - 0.007, -0.75, 2.2, 0xb8bec6);
      tub(b, -1.9, 0.05, -1.5, 0.3, [0xb07cc6, PAL.signYellow]);
    }
    return { w: 5.5, d: 5.5, h: 1.25, r: 2.8, title: 'Wassertisch', size: 'stadt', water: top, cam: { pos: [1.3, 1.2, 3.3], look: [0, 0.6, 0] } };
  },
};

// --- 17. Rundbecken mit Strahlen: zwölf Bögen springen vom Rand zur Mitte, dort sprudelt es aus einem Stein ----------
defs.fountainRing = {
  kind: 'fountain', far: true, fade: 1.2, low: 0.86,
  make(b) {
    const { F, W } = b;
    const near = b.lod === 0;
    const rnd = rng(151);
    paving(b, 4.05);
    const R = 3.3;
    const by = 0.08;
    const rw = basin(b, 0, by, 0, R, 0.5, { col: LIME, t: 0.32, depth: 0.32 });
    const wy = by + 0.5 - 0.12;
    W.pool(0, wy, 0, rw, SURF, { r0: 0.55, hit: 1.3, rings: 1, seg: segs(R, !near) });
    // Sprudelstein in der Mitte
    F.lathe(0, by, 0, [[0.55, 0], [0.55, 0.36], [0.46, 0.52], [0.26, 0.66], [0.06, 0.7]], mix(LIME, PAL.stone, 0.35), { seg: near ? 20 : 10, ks: [0.75, 0.9, 1, 1.05, 1.08] });
    fountainJet(b, 0, by + 0.7, 0, 0.6, wy, rnd, { r: 0.05, drops: 10, spread: 0.3 });
    W.splash(0, wy + 0.012, 0, 0.56, 1.0, SURF, { T: 1.6, w: 0.035, seg: 16 });
    // Die Figur links vorn (RIM) steht genau zwischen zwei Düsen.
    const form = currentDeco()?.form;
    const n = form?.boegen ?? 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (form ? -0.8 + Math.PI / n : 0);
      const vy = form?.versetzt ? (i % 2 ? 4.3 : 2.7) : 3.3;
      const s = Math.sin(a);
      const c = Math.cos(a);
      const rr = R - 0.16;
      F.cyl(s * rr, by + 0.5, c * rr, 0.06, 0.045, 0.1, mix(CITY.gold, IRON, 0.3), { seg: 8 });
      const hit = W.jet([s * rr, by + 0.62, c * rr], [-s * 2.55, vy, -c * 2.55], wy, 0.032, JET, { n: near ? 10 : 4, seg: near ? 5 : 3, r1: 0.042, ph: i * 0.9 });
      W.splash(hit[0], wy + 0.012, hit[2], 0.05, 0.42, SURF, { T: 1.2, ph: i * 0.23 });
    }
    if (near) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + Math.PI / 4;
        tub(b, Math.sin(a) * 3.72, by, Math.cos(a) * 3.72, 0.3, [BLOOM[i % 6], BLOOM[(i + 2) % 6]]);
      }
      // Bänke zwischen den beiden hinteren Kübeln (bei π ± π/4), mit Abstand zu ihnen
      bench(b, Math.sin(Math.PI - 0.4) * 3.75, by, Math.cos(Math.PI - 0.4) * 3.75, -0.4, { w: 1.5 });
      bench(b, Math.sin(Math.PI + 0.4) * 3.75, by, Math.cos(Math.PI + 0.4) * 3.75, 0.4, { w: 1.5 });
      pigeon(b, Math.sin(1.9) * (R - 0.1), by + 0.5, Math.cos(1.9) * (R - 0.1), 3);
      pigeon(b, Math.sin(-1.2) * (R + 0.4), by, Math.cos(-1.2) * (R + 0.4), 1.1, 0xb8bec6);
    }
    return { w: 8.2, d: 8.2, h: 1.45, r: 4.1, title: 'Rundbecken', size: 'stadt', water: wy, cam: { pos: [1.4, 1.2, 5.5], look: [0, 0.8, 0] } };
  },
};


export { defs as BRUNNEN_2 };

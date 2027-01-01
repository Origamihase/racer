// Der Mikrofonbrunnen in Adams Modellstadt, nach der Bildvorlage des Besitzers.
// Der Römer und die Türme stehen auf sechs Inseln. Dazwischen fällt das Wasser
// ins äußere Becken. Die Schauseite mit dem Sendeschild schaut nach +z.
import { CITY, PAL, FONT, mix, textPanel } from './citycore.js';
import { TAU, SURF, IRON, paving, basin } from './brunnen-formen.js';
import { kreis, bogen } from './brunnen-bauteile.js';
import { buildZier, zierPlan } from './brunnen-zier.js';
import { bench, tub } from './parts.js';

const { PI, sin, cos } = Math;
const paar = [-1, 1];
const rosa = mix(CITY.redStone, PAL.chalk, 0.39);
const bronze = mix(CITY.woodDark, PAL.walnut, 0.38);
const messing = CITY.brickYellow;
const schwarz = PAL.ink;
const wasser = 0.71;
const insel = 1.18;
const schale = 2.82;
const schild = [-2.08, 2.491, -0.27];

function mikrofon(b) {
  const { F } = b;
  // Bronzefuß mit Blattkelch und einer kleinen Sendetasche vorn am Schaft.
  F.lathe(0, 0, 0, [[0.56, 1.09], [0.56, 1.23], [0.42, 1.3], [0.33, 1.44], [0.28, 1.94], [0.33, 2.03], [0.26, 2.12], [0.2, 2.33], [0.26, 2.46], [0.5, 2.56], [0.575, 2.74], [0.575, 2.85], [0.514, 2.85], [0.48, 2.74]], bronze, { seg: b.lod ? 16 : 40 });
  for (const [r, y] of [[0.55, 1.22], [0.3, 1.94], [0.32, 2.03], [0.55, 2.84]]) F.torus(0, y, 0, r, 0.034, messing);
  if (!b.lod) kreis(16, 0.497, (x, z, a) => b.at(x, 2.645, z, a, () => {
    F.ball(0, 0, 0, 0.084, mix(bronze, CITY.wood, 0.53), { sy: 1.29, sz: 0.71, ws: 7, hs: 5 });
  }));
  F.rbox(0, 1.34, 0.39, 0.399, 0.55, 0.19, 0.054, schwarz);
  F.cyl(0, 1.87, 0.39, 0.043, 0.043, 0.12, schwarz);
  for (let j = 0; j < 5; j++) F.rod([-0.09, 1.53 + 0.042 * j, 0.49], [0.09, 1.4 + 0.042 * j, 0.49], 0.009, CITY.slateDark);
  b.W.pool(0, schale, 0, 0.51, SURF);
  F.cyl(0, 2.73, 0, 0.225, 0.265, 1, schwarz);
  if (!b.lod) kreis(10, 0.218, (x, z) => F.ball(x, 2.248, z, 0.056, CITY.wood, { sy: 2.74, hs: 5 }));
  // Flache Druckflächen vorn und hinten. Das Profil rundet Kappe und Unterkante.
  // Mit Unterseite: Die Zielkamera schaut von unten darauf, sonst sieht man durch den Kopf auf die Häuser.
  F.rbox(0, 3.56, 0, 1.073, 1.37, 0.87, 0.185, schwarz, {
    seg: b.lod ? 3 : 7,
    bottom: true,
    prof: [[0.171, 0], [0.071, 0.036], [0.014, 0.119], [0, 0.235], [0, 0.974], [0.007, 1.055], [0.023, 1.126], [0.051, 1.194], [0.086, 1.25], [0.129, 1.297], [0.18, 1.332], [0.24, 1.355], [0.312, 1.37]],
  });
  // Die sechs Bögen landen auf dem freien Wasserring innerhalb der Häuser.
  kreis(6, 0.417, (x, z, a, i) => {
    F.cyl(x, schale - 0.022, z, 0.041, 0.036, 0.047, messing);
    bogen(b, [x, schale + 0.022, z], [sin(a) * 0.657, i % 2 ? 3.04 : 2.67, cos(a) * 0.657], insel, 0.029);
  }, 0.69);
}

function giebel(b, x, w, h, farbe, stufen = false) {
  const { F } = b;
  F.box(x, 0, 0, w - 0.003, h, 0.33, farbe);
  F.frust(x, h, 0, w + 0.025, 0.355, 0.014, 0.355, w * 0.64, CITY.slateDark);
  const n = stufen ? 4 : 1;
  for (let j = 0; j < n; j++) {
    const breit = w * (1 - 0.21 * j);
    // (8 mm unter der Traufe: sonst flimmert ihre Unterseite in der des Dachs)
    F.frust(x, h + j * 0.16 * w - 0.008, 0.182, breit, 0.038, stufen ? breit : 0.009, 0.038, w * 0.64 / n, farbe);
  }
  if (b.lod) return;
  for (let j = -1; j <= 1; j++) {
    const u = x + w * j * 0.262;
    if (stufen || !j) {
      F.box(u, 0, 0.167, w * 0.17, 0.11, 0.02, bronze);
      F.ball(u, 0.11, 0.168, w * 0.085, bronze, { sz: 0.39 });
    }
    for (const y of [0.43, 0.71]) F.box(u, h * y, 0.166, w * 0.136, 0.054, 0.017, CITY.ink);
  }
  F.box(x, h + 0.018, 0.2, 0.05, 0.052, 0.014, CITY.ink);
  if (stufen) for (const s of paar) {
    F.box(x + s * 0.12, 0.035, 0.166, 0.038, 0.156, 0.021, bronze);
    for (let j = 0; j < 3; j++) F.box(x + s * 0.149, h * 0.47, j * 0.098 - 0.113, 0.041, 0.077, 0.047, CITY.ink);
  }
}

function turm(b, h, w, farbe, typ) {
  const { F } = b;
  const rund = typ === 'rund';
  if (rund) F.cyl(0, 0, 0, w / 2, w / 2, h, farbe);
  else F.rbox(0, 0, 0, w, h, w * 0.85, 0.033, farbe);
  if (!b.lod) {
    for (let y = 0.089; y < h - 0.043; y += 0.077) {
      if (rund) F.cyl(0, y, 0, w * 0.508, w * 0.508, 0.014, PAL.steel, { bot: false, top: false });
      else F.rbox(0, y, 0, w + 0.006, 0.014, w * 0.85 + 0.007, 0.032, CITY.slateDark, { bot: false, top: false });
    }
    if (!rund) for (const s of paar) F.box(s * w * 0.34, 0, w * 0.426, w * 0.094, h, 0.021, typ === 'messe' ? CITY.redStone : PAL.steel);
  }
  if (!b.lod && !rund) {
    for (let j = -2; j <= 2; j++) for (const k of paar) {
      F.box(j * w * 0.12, 0, k * w * 0.432, 0.009, h, 0.012, PAL.steel);
      F.box(k * w * 0.502, 0, j * w * 0.115, 0.012, h, 0.009, CITY.slate);
    }
  }
  if (typ === 'bank') {
    for (const u of paar) F.box(u * w * 0.403, 0, 0, 0.057, h + 0.117, w * 0.99, PAL.birch);
    for (let j = 0; j < 3; j++) F.box(0, 0.156 + 0.326 * j, 0.149, 0.231, 0.109, 0.018, CITY.slateDark);
    F.box(-0.109, h, 0, 0.106, 0.322, 0.123, CITY.slateDark);
    for (let j = 0; j < 6; j++) F.cyl(-0.102, h + 0.32 + j * 0.057, 0, 0.012, 0.012, 0.057, j % 2 ? PAL.chalk : PAL.red, { seg: 6 });
  } else if (typ === 'messe') {
    F.cyl(0, h, 0, w * 0.48, w * 0.42, 0.13, CITY.slate);
    F.frust(0, h + 0.13, 0, w * 0.78, w * 0.78, 0.014, 0.014, 0.28, CITY.slateDark);
    if (!b.lod) for (const u of paar) for (const v of paar) {
      F.rod([u * w * 0.39, h + 0.129, v * w * 0.39], [0, h + 0.41, 0], 0.009, PAL.steel, { seg: 4 });
      F.box(u * w * 0.327, 0, v * w * 0.376, w * 0.132, h - 0.096, 0.068, CITY.redStone);
    }
  } else if (typ === 'funk') {
    for (let j = 0; j < 6; j++) F.cyl(0, h + j * 0.054, 0, 0.013, 0.013, 0.054, j % 2 ? PAL.chalk : PAL.red, { seg: 6 });
  }
}

function stadt(b) {
  const { F } = b;
  kreis(6, 1.326, (x, z, a, i) => b.at(x, insel, z, a, () => {
    F.rbox(0, -0.045, 0, 1.04, 0.082, 0.425, 0.045, rosa);
    F.rbox(0, 0.033, 0, 1.01, 0.014, 0.401, 0.041, CITY.leaf);
    b.at(0, 0.047, 0, i === 1 ? -0.28 : 0, () => {
      if (i === 1) {
        for (let j = -1; j <= 1; j++) giebel(b, j * 0.318, 0.318, j ? 0.42 : 0.5, j ? rosa : CITY.redStone, true);
      } else if (i === 0) {
        giebel(b, 0.034, 0.294, 0.37, PAL.chalk);
        giebel(b, 0.346, 0.318, 0.41, CITY.sand);
        b.at(-0.299, 0, 0, -0.183, () => turm(b, 1.083, 0.321, CITY.slate, 'bank'));
      } else if (i === 5) {
        b.at(0.061, 0, 0, 0.471, () => turm(b, 1.12, 0.371, CITY.brickDark, 'messe'));
        giebel(b, -0.342, 0.252, 0.36, CITY.sand);
      } else if (i === 2) {
        b.at(-0.344, 0, 0, -0.55, () => turm(b, 1.237, 0.334, mix(PAL.marine, CITY.slate, 0.57), 'funk'));
        b.at(0.315, 0, 0, 0, () => turm(b, 0.971, 0.352, CITY.slate, 'rund'));
      } else {
        for (let j = -1; j <= 1; j++) giebel(b, j * 0.315, 0.302, 0.365 + (j + i) % 3 * 0.055, [CITY.sand, CITY.redStone, PAL.chalk][j + 1]);
      }
    });
  }));
}

function kaskaden(b) {
  const { F, W } = b;
  F.lathe(0, 0, 0, [[1.63, 0.18], [1.63, 0.77], [1.58, 0.81], [1.58, 1.11], [1.61, 1.14], [1.61, insel - 0.014]], rosa, { seg: 60 });
  W.pool(0, insel, 0, 1.61, SURF);
  kreis(6, 0, (x, z, a) => {
    b.at(0, 0, 0, a, () => {
      F.ball(0, 0.986, 1.58, 0.112, bronze, { sy: 1.21, sz: 0.57 });
      for (const s of paar) F.ball(0.077 * s, 0.948, 1.601, 0.057, CITY.wood, { sy: 1.34 });
      F.ball(0, 1.042, 1.634, 0.079, CITY.wood);
      F.rod([0, 1.018, 1.59], [0, 1.031, 1.74], 0.057, messing);
      bogen(b, [0, 1.033, 1.73], [0, 1.39, 1.16], wasser, 0.029);
    });
    // Sechs breite Überläufe mit einer gekrümmten Lippe und Schaum am Fuß.
    b.at(0, 0, 0, a + PI / 6, () => {
      // Freier Fall ab der Kante. Das Band fließt mit den Strahlen (kind 1).
      // Die Lauflänge beginnt schon im Becken, am Überlauf sitzt keine Düse (uv.y = 0).
      const punkte = [], uv = [], dreiecke = [];
      const n = b.lod ? 3 : 8;
      const zeit = Math.sqrt(2 * (insel - wasser) / 9.81);
      for (let j = 0; j <= n; j++) {
        const t = j * zeit / n;
        const fall = 4.905 * t * t;
        const weg = 0.27 * j / n;
        for (const s of paar) {
          punkte.push(0.175 * s, insel - fall, 1.57 + weg);
          uv.push(s, 0.1 + Math.hypot(weg, fall));
        }
        const k = 2 * j;
        if (j < n) dreiecke.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
      W.mesh(punkte, null, dreiecke, mix(SURF, PAL.chalk, 0.39), { flat: true, kind: 1, flow: [1.35, 0, a, 0] }, uv);
      for (const s of [-1, 0, 1]) W.splash(0.12 * s, wasser + 0.01, 1.84, 0.042, 0.23, SURF, { T: 1.1, ph: s * 0.37 });
    });
  });
}

function beckenrand(b) {
  const { F } = b;
  const r = basin(b, 0, 0.1, 0, 2.64, 0.714, { col: rosa, t: 0.301, seg: b.lod ? 32 : 80 });
  b.W.pool(0, wasser, 0, r + 0.015, SURF);
  // Rosafarbene Schlusssteine, eingelassene Bronzetafeln mit gegenläufigen Voluten.
  if (!b.lod) {
    kreis(40, 0, (x, z, a) => b.at(0, 0, 0, a, () => {
      F.box(0, 0.806, 2.52, 0.012, 0.012, 0.366, CITY.redStone);
    }));
    kreis(16, 0, (x, z, a, i) => {
      if (!i) return;
      b.at(0, 0.46, 0, a, () => {
        F.rbox(0, -0.119, 2.632, 0.78, 0.238, 0.041, 0.018, bronze);
        for (const s of paar) {
          let p = [0, 0, 2.664];
          for (let j = 0; j <= 14; j++) {
            const t = j / 14;
            const v = TAU * t - PI / 2;
            const q = [s * (0.201 + (0.133 - 0.098 * t) * cos(v)), s * (0.087 - 0.068 * t) * sin(v), 2.664];
            F.rod(p, q, 0.019, CITY.wood, { seg: 4 });
            p = q;
          }
        }
      });
    });
  }
  F.rbox(0, 0.177, 2.703, 0.986, 0.617, 0.106, 0.05, messing);
  F.rbox(0, 0.199, 2.73, 0.942, 0.573, 0.085, 0.033, bronze);
  F.poly([[0, 0.094, 2.76], [0.472, 0.213, 2.76], [-0.472, 0.213, 2.76]], bronze);
  for (const s of paar) {
    F.rod([0, 0.921, 2.764], [s * 0.472, 0.79, 2.764], 0.018, messing);
    F.rod([0, 0.094, 2.764], [s * 0.472, 0.203, 2.764], 0.018, messing);
  }
  F.poly([[-0.483, 0.79, 2.758], [0.483, 0.79, 2.758], [0, 0.924, 2.758]], bronze, { beide: true });
}

// Die Beine des Stativs stehen auf dem Pflaster, die Kamera blickt zum Mikrofon.
function platz(b, pass) {
  const { F } = b;
  buildZier(b, pass, CITY.sandDark);
  if (!b.lod) for (const [lx, lz] of zierPlan(pass).lamps) {
    kreis(6, 0.15, (dx, dz) => F.rod([lx + dx, 3, lz + dz], [lx + dx * 1.36, 3.34, lz + dz * 1.36], 0.012, IRON, { seg: 4 }));
  }
  bench(b, 1.94, 0.09, -2.803, -0.61, { w: 1.33, leg: IRON });
  tub(b, 3.37, 0.09, 1.04, 0.369, [PAL.red, PAL.blossom[0], CITY.falu, CITY.leaf]);
  tub(b, -3.49, 0.09, -0.91, 0.364, [PAL.gold, PAL.orange, PAL.blossom[2], CITY.leaf]);
  const [x, z, a] = schild;
  b.at(x, 0, z, a, () => {
    F.cyl(0, 0.089, 0, 0.029, 0.029, 1.011, IRON);
    F.box(0, 1.05, 0, 0.61, 0.413, 0.064, IRON);
  });
  b.at(2.345, 0, 2.657, 1.041, () => {
    kreis(3, 0.249, (dx, dz) => F.rod([dx, 0.086, dz], [0, 0.719, 0], 0.023, schwarz), 0.526);
    F.rod([0, 0.69, 0], [0.25, 0.56, 0.19], 0.021, schwarz);
    F.cyl(0, 0.689, 0, 0.068, 0.068, 0.114, IRON);
    F.rbox(0, 0.79, 0, 0.32, 0.197, 0.144, 0.029, schwarz);
    F.box(-0.02, 0.821, 0.075, 0.204, 0.114, 0.012, CITY.slateDark);
    F.rod([0, 0.88, 0], [0, 0.88, -0.224], 0.077, CITY.ink, { caps: true });
    F.ball(0.113, 0.938, 0.078, 0.017, PAL.red);
    F.box(0.162, 0.827, 0, 0.009, 0.116, 0.088, PAL.marine);
    F.box(-0.077, 0.982, 0, 0.096, 0.03, 0.063, IRON);
  });
}

export function* mikrofonbrunnen(b, pass) {
  const { F } = b;
  paving(b, 4.3, { col: mix(PAL.cobble, CITY.sand, 0.47), kerb: PAL.chalk, seg: 64 });
  if (!b.lod) {
    const fuge = mix(PAL.cobble, CITY.sandDark, 0.34);
    for (let i = 0; i < 5; i++) {
      const r = 2.71 + i * 0.261;
      F.lathe(0, 0, 0, [[r + 0.006, 0.093], [r - 0.006, 0.093]], fuge, { seg: 76, top: false });
      kreis(38, 0, (x, z, a) => b.at(0, 0, 0, a, () => F.box(0, 0.084, r + 0.13, 0.014, 0.009, 0.25, fuge)), i % 2 ? PI / 38 : 0);
    }
  }
  yield;
  beckenrand(b);
  yield;
  kaskaden(b);
  yield;
  stadt(b);
  yield;
  mikrofon(b);
  yield;
  platz(b, pass);
  return { w: 8.6, d: 8.6, h: 4.93, r: 4.3, water: wasser, size: 'klein', cam: { pos: [1.32, 1.82, 6.61], look: [0, 2.41, 0] } };
}

// Schrift und Silhouette werden wie die übrigen Ortstafeln im Baukasten gezeichnet.
// Damit ist kein Bild aus der Vorlage im Paket und die Schrift bleibt aus der Nähe scharf.
// Kleine Ausschläge der Tonspur auf der Tafel und dem Schild am Brunnenrand.
function tonspur(ctx, w, h, y) {
  for (let i = -4; i <= 4; i++) {
    const d = (5 - Math.abs(i)) * h * 0.034;
    ctx.fillRect(w * (0.49 + i * 0.038), y * h - d / 2, 0.016 * w, d);
  }
}

function logo(ctx, w, h, hell, dunkel) {
  ctx.fillStyle = dunkel;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = hell;
  const daecher = [8, 22, 16, 37, 19, 21, 14, 16, 31, 18, 20, 12];
  daecher.forEach((v, i) => {
    const x = w * (0.052 + 0.075 * i);
    ctx.fillRect(x, h * (0.416 - v / 100), w * 0.076, h * v / 100);
    if (i === 3 || i === 8) ctx.fillRect(x + 0.031 * w, h * (0.371 - v / 100), w * 0.009, 0.061 * h);
  });
  ctx.fillRect(0.026 * w, 0.402 * h, 0.948 * w, 0.205 * h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = dunkel;
  ctx.font = '900 ' + Math.round(0.18 * h) + 'px ' + FONT;
  ctx.fillText('SKYLINE TV', w / 2, h * 0.512, 0.902 * w);
  ctx.fillStyle = hell;
  ctx.font = '900 ' + Math.round(0.443 * h) + 'px ' + FONT;
  ctx.fillText('LIVE', w / 2, h * 0.829, 0.904 * w);
}

export function sendeschilder(kit) {
  const out = [];
  for (const s of paar) {
    const m = textPanel(kit.core, 'mikrofon:kopf', 0.697, 0.68, 512, (ctx, w, h) => logo(ctx, w, h, '#f4efe4', '#2a2a30'));
    m.position.set(0, 4.207, s * 0.439);
    m.rotation.y = s < 0 ? PI : 0;
    out.push(m);
  }
  const tafel = textPanel(kit.core, 'mikrofon:tafel', 0.56, 0.371, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f4efe4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2a2a30';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    tonspur(ctx, w, h, 0.156);
    ctx.font = 'bold ' + Math.round(0.247 * h) + 'px ' + FONT;
    ctx.fillText('SKYLINETV', w / 2, h * 0.426, w * 0.9);
    ctx.fillStyle = '#b5443a';
    ctx.font = 'bold ' + Math.round(0.363 * h) + 'px ' + FONT;
    ctx.fillText('LIVE', w / 2, h * 0.76, w * 0.87);
  });
  const [x, z, a] = schild;
  tafel.position.set(x + sin(a) * 0.037, 1.256, z + cos(a) * 0.037);
  tafel.rotation.y = a;
  const live = textPanel(kit.core, 'mikrofon:live', 0.884, 0.546, 512, (ctx, w, h) => {
    ctx.fillStyle = '#69452f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffdb91';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    tonspur(ctx, w, h, 0.094);
    for (const [t, y, k] of [['SKYLINETV', 0.309, 0.217], ['LIVE', 0.58, 0.327], ['ON AIR', 0.862, 0.136]]) {
      ctx.font = 'bold ' + Math.round(h * k) + 'px ' + FONT;
      ctx.fillText(t, w / 2, h * y, w * 0.941);
    }
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 3;
    ctx.strokeRect(0.301 * w, 0.742 * h, 0.398 * w, 0.209 * h);
  });
  live.position.set(0, 0.486, 2.777);
  return [...out, tafel, live];
}

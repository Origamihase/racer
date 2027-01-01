// Was hinter der Häuserzeile von Warstein liegt, von oben gesehen (#637; der Eigentümer, 29.12.2026, auf den Vorschlag, den älteren Häusern
// unter dem Korb Fenster, Terrassen und Gärten zu geben: „Das klingt gut“). Die Häuser der hinteren Reihe (kit/layout.js planTiefe) zeigen
// der Straße nur ihre Vorderseite, ihre Seitenwände waren kahl. Hier bekommen alle Wände, die man aus dem Korb sieht, Fenster und
// Fachwerk oder Läden, dazu jedes Haus einen Garten mit allem, was in einem Garten steht, und der Gartenweg führt an allen vorbei.
//
// Der Plan ist rein rechnerisch (hofPlanRaten, tools/umland-test.mjs) und gehört zum Umland (umland-plan.js): derselbe Rahmen, x quer, u die
// Straße entlang, zu sehen nur während des Besuchs. Gebaut wird aus den Teilen des Baukastens (hofRaten), ein Haus nach dem anderen.
import * as THREE from 'three';
import { mulberry32 } from '../../util.js';
import { istZeit } from '../../game/festzeit.js';
import { schneedecke } from '../jahreszeit.js';
import { Bau, CITY, PAL, composeRaten, mix, release } from '../kit/citycore.js';
import { hinterRaster, timber, timberGable } from '../kit/haus-bau.js';
import { FASSADE, HOLZ as ANSTRICH } from '../kit/palette.js';
import { HINTERHAEUSER } from '../kit/town.js';
import { eckpunkte, grundriss, lueckeZu } from './dorf.js';

/** So weit reicht der Blick auf die alten Häuser: so breit neben der Straße, von bis die Straße entlang (m). */
const RAUM = { innen: 29.5, aussen: 66, u0: 296, u1: 512 };
/** Links rückt die Zeile hier an die Straße: Was näher hinter ihr liegt, verdecken ihre Dächer. */
const VERDECKT = { u: 337, x: -38 };
/** Hier führt der Gartenweg hinter den Höfen der Häuserzeile entlang (rechts, vom Pflaster des Platzes bis zur Nebenstraße). */
const WEG = { pts: [[30.8, 324.6], [31.3, 327], [32.6, 334], [33, 345], [33, 420], [32.9, 460], [33.1, 498], [36, 512]], breit: 1.9 };
const PFLASTER = [0.74, 0.7, 0.65];
const KIES = [0.8, 0.73, 0.6];
/** Oberkante der Wege und Terrassen: knapp über den Rasenstücken des Orts (kit/street.js lawn, 12 cm). */
const OBEN = 0.17;
/** So hoch liegt das Land über dem Boden der Welt (ground.js), unter den Rasenstücken und Höfen des Orts. */
export const HOCH = 0.03;
const JAEGER = [0xa9815a, 0x8f6a48, 0xb98f64];

// --- Was in den Gärten steht -------------------------------------------------------------------------------------------------------------------
// Jedes Ding um seine Mitte, vorn ist +z, der Boden bei y = 0. mass: [breit, tief]. zeit: nur in diesen Monaten (0 … 11).
const SOMMER = [4, 5, 6, 7, 8];
const WARM = [3, 4, 5, 6, 7, 8, 9];
const HOLZ = CITY.wood;
const DUNKEL = CITY.woodDark;
const bein = (b, x, z, h, r = 0.035, col = DUNKEL) => b.F.box(x, 0, z, 2 * r, h, 2 * r, col, { skip: 'tb' });
const platte = (b, x, y, z, w, d, h, col) => b.dach(() => b.F.box(x, y, z, w, h, d, col));
/** Ein Stuhl, schaut nach +z. */
function stuhl(b, x, z, ry, col) {
  b.at(x, 0, z, ry, () => {
    for (const s of [-1, 1]) for (const t of [-1, 1]) bein(b, s * 0.19, t * 0.19, 0.44, 0.022, PAL.frame);
    b.F.box(0, 0.44, 0, 0.46, 0.06, 0.46, col);
    b.F.box(0, 0.5, -0.21, 0.46, 0.46, 0.05, col, { skip: 'b' });
  });
}
/** Ein Kohlkopf oder ein Salat. */
const kopf = (b, x, y, z, r, col) => b.organisch(() => b.F.ball(x, y, z, r, col, { ws: 6, hs: 4, sy: 0.8, laub: true }), true);

export const DINGE = {
  // Terrasse: helle Platten, ein Tisch mit vier Stühlen, im Sommer der Sonnenschirm
  terrasse: {
    mass: [4.6, 3.6],
    baue(b, { monat, wurf }) {
      b.F.box(0, -0.1, 0, 4.6, 0.24 + OBEN - 0.17, 3.6, mix(PAL.stone, PAL.concrete, 0.5), { skip: 'b' });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.F.box(-1.725 + i * 1.15, OBEN - 0.03, -1.2 + j * 1.2, 1.1, 0.03, 1.15, mix(PAL.sidewalk, PAL.stone, ((i * 3 + j * 5 + wurf) % 4) * 0.14), { skip: 'b' });
      b.at(0.1, OBEN, 0.1, 0.1, () => {
        const col = [PAL.awning[1], PAL.awning[2], PAL.awning[0], 0xf4a6c0][wurf % 4];
        for (const s of [-1, 1]) for (const t of [-1, 1]) bein(b, s * 0.6, t * 0.36, 0.7);
        platte(b, 0, 0.7, 0, 1.5, 0.95, 0.07, HOLZ);
        for (const s of [-1, 1]) for (const t of [-1, 1]) stuhl(b, s * 0.4, t * 0.85, t > 0 ? Math.PI : 0, col);
        if (!WARM.includes(monat)) return;
        b.F.rod([0, 0.7, 0], [0, 2.6, 0], 0.03, PAL.frame, { seg: 5 });
        for (let i = 0; i < 8; i++) {
          const [p, q] = [i, i + 1].map((k) => [Math.sin((k * Math.PI) / 4) * 1.55, 2.1, Math.cos((k * Math.PI) / 4) * 1.55]);
          const [r, s] = [p, q].map(([x, y, z]) => [x, y - 0.17, z]);
          const c = i % 2 ? PAL.frame : col;
          b.dach(() => b.F.tri(p, q, [0, 2.62, 0], c, { beide: true }));
          b.F.quad(r, s, q, p, c, { beide: true });
        }
      });
    },
  },
  // Wäscheleine zwischen zwei Pfosten. Bei Frost hängt nichts daran
  waesche: {
    mass: [4.6, 1.4],
    baue(b, { monat, wurf }) {
      for (const s of [-1, 1]) {
        b.F.box(s * 2.1, 0, 0, 0.09, 1.9, 0.09, PAL.frame, { skip: 'b' });
        b.F.box(s * 2.1, 1.86, 0, 0.07, 0.07, 1.2, PAL.frame);
      }
      for (const z of [-0.5, 0, 0.5]) b.F.box(0, 1.9, z, 4.2, 0.02, 0.02, PAL.frame);
      if (monat < 2 || monat > 10) return;
      const farben = [PAL.frame, PAL.awning[1], 0xf4a6c0, PAL.signYellow, PAL.awning[2], PAL.red, 0xc3a6e6];
      for (const [j, z] of [-0.5, 0.5].entries()) for (let i = 0; i < 5; i++) {
        const x = -1.66 + i * 0.83;
        const c = farben[(i * 3 + j * 2 + wurf) % farben.length];
        const o = { beide: true };
        if ((i + j + wurf) % 3 === 0) b.F.rect(x, 0.86, z, 0.7, 1.05, c, o); // ein Handtuch
        else if ((i + j + wurf) % 3 === 1) b.F.poly([[x - 0.2, 1.1, z], [x + 0.2, 1.1, z], [x + 0.2, 1.62, z], [x + 0.37, 1.55, z], [x + 0.37, 1.8, z], [x + 0.2, 1.91, z], [x - 0.2, 1.91, z], [x - 0.37, 1.8, z], [x - 0.37, 1.55, z], [x - 0.2, 1.62, z]], c, o); // ein Hemd
        else for (const s of [-1, 1]) b.F.quad([x + s * 0.12 - 0.1, 0.95, z], [x + s * 0.12 + 0.1, 0.95, z], [x + s * 0.1 + 0.11, 1.91, z], [x + s * 0.1 - 0.11, 1.91, z], c, o); // eine Hose
      }
    },
  },
  // Gemüsebeet: im Winter liegt nur die Erde da
  gemuese: {
    mass: [3.4, 2.2],
    baue(b, { monat, wurf }) {
      for (const [k, z] of [-0.62, 0.62].entries()) {
        for (const s of [-1, 1]) b.F.box(0, 0, z + s * 0.46, 3.2, 0.26, 0.06, HOLZ, { skip: 'b' });
        for (const s of [-1, 1]) b.F.box(s * 1.6, 0, z, 0.06, 0.26, 0.98, HOLZ, { skip: 'b' });
        platte(b, 0, 0.1, z, 3.16, 0.88, 0.1, mix(PAL.earth, DUNKEL, 0.35));
        if (!WARM.includes(monat)) continue;
        const was = (k + wurf) % 3;
        for (let i = 0; i < 6; i++) {
          const x = -1.32 + i * 0.53;
          if (was === 0) kopf(b, x, 0.27, z, 0.2, PAL.kohl[1]);
          else if (was === 1) {
            b.F.rod([x, 0.2, z], [x, 1.2, z], 0.018, HOLZ, { seg: 4 });
            kopf(b, x, 0.62, z, 0.21, CITY.leaf);
            kopf(b, x, 0.94, z, 0.15, CITY.leaf);
            // (beide im Laub: die untere hing einmal eine Handbreit darunter in der Luft)
            if (monat > 5) for (const s of [-1, 1]) b.F.ball(x + s * 0.12, 0.64 + 0.08 * s, z + 0.15, 0.06, PAL.red, { ws: 5, hs: 4 });
          } else for (const t of [-0.22, 0.22]) kopf(b, x, 0.24, z + t, 0.14, i % 3 ? CITY.leaf : PAL.kohl[0]);
        }
      }
    },
  },
  gewaechshaus: {
    mass: [2.4, 3.2],
    baue(b) {
      const [w, d, h, f] = [2.2, 3, 1.5, 2.25];
      const glas = mix(PAL.glass, PAL.frame, 0.55);
      b.F.box(0, 0, 0, w + 0.1, 0.22, d + 0.1, PAL.stone, { skip: 'b' });
      b.F.box(0, 0.22, 0, w - 0.04, h - 0.22, d - 0.04, glas, { skip: 'tb', g: [0.86, 1.05] });
      for (const s of [-1, 1]) {
        b.dach(() => b.F.quad([s * (w / 2), h, s * (d / 2)], [s * (w / 2), h, -s * (d / 2)], [0, f, -s * (d / 2)], [0, f, s * (d / 2)], glas, { k: 1.05 }));
        b.at(0, 0, (s * d) / 2, s > 0 ? 0 : Math.PI, () => {
          b.F.tri([-w / 2, h, 0], [w / 2, h, 0], [0, f, 0], glas);
          for (const x of [-w / 2, -0.4, 0.4, w / 2]) b.F.box(x, 0.2, 0, 0.06, h - 0.2 + (Math.abs(x) < 1 ? 0.45 : 0), 0.06, PAL.frame, { skip: 'b' });
        });
        for (let i = 0; i <= 3; i++) {
          const z = -d / 2 + (i * d) / 3;
          b.F.rod([(s * w) / 2, h, z], [0, f + 0.02, z], 0.03, PAL.frame, { seg: 4 });
          b.F.box((s * w) / 2, 0.2, z, 0.06, h - 0.2, 0.06, PAL.frame, { skip: 'b' });
        }
        b.F.box((s * w) / 2, h - 0.03, 0, 0.08, 0.06, d, PAL.frame);
      }
      b.F.box(0, f, 0, 0.09, 0.07, d + 0.06, PAL.frame);
    },
  },
  // Brennholz unter einem kleinen Dach
  holzstapel: {
    mass: [2.9, 1.2],
    baue(b) {
      b.F.box(0, 0.08, 0, 2.5, 1.26, 0.74, DUNKEL, { skip: 'b', g: [0.7, 0.95] });
      for (let j = 0; j < 5; j++) for (let i = 0; i < 10 - (j % 2); i++) {
        const r = 0.115 + 0.012 * ((i * 7 + j * 3) % 3);
        b.F.disc(-1.13 + i * 0.25 + (j % 2) * 0.125, 0.2 + j * 0.245, 0.375, r, mix(HOLZ, CITY.sand, 0.25 + 0.2 * ((i * 5 + j) % 4)), { seg: 7 });
      }
      for (const s of [-1, 1]) for (const z of [-0.4, 0.42]) b.F.box(s * 1.33, 0, z, 0.09, z > 0 ? 1.62 : 1.42, 0.09, HOLZ, { skip: 'b' });
      b.xf([0, 1.56, 0.02], [0.2, 0, 0], 1, () => platte(b, 0, 0, 0, 2.95, 1.2, 0.07, mix(DUNKEL, PAL.darkMetal, 0.4)));
    },
  },
  schaukel: {
    mass: [3.6, 2.4],
    baue(b) {
      for (const s of [-1, 1]) for (const t of [-1, 1]) b.F.rod([s * 1.6, 0, t * 0.95], [s * 1.4, 2.2, 0], 0.055, HOLZ, { seg: 5 });
      b.F.rod([-1.6, 2.2, 0], [1.6, 2.2, 0], 0.06, HOLZ, { seg: 5, caps: true });
      for (const [x, z, c] of [[-0.62, 0.32, PAL.red], [0.62, -0.12, PAL.awning[1]]]) {
        for (const s of [-1, 1]) b.F.rod([x + s * 0.2, 2.2, 0], [x + s * 0.2, 0.5, z], 0.014, PAL.darkMetal, { seg: 4 });
        platte(b, x, 0.46, z, 0.52, 0.24, 0.05, c);
      }
    },
  },
  rutsche: {
    mass: [1.5, 4],
    baue(b) {
      for (const s of [-1, 1]) for (const z of [-1.75, -0.95]) b.F.box(s * 0.42, 0, z, 0.09, z < -1 ? 2.1 : 1.5, 0.09, HOLZ, { skip: 'b' });
      b.F.box(0, 1.42, -1.35, 0.94, 0.08, 0.9, HOLZ);
      for (let i = 1; i < 5; i++) b.F.box(0, i * 0.29, -1.8, 0.8, 0.06, 0.09, HOLZ);
      const lauf = [[-0.95, 1.5], [0.2, 0.86], [1.25, 0.3], [1.85, 0.24]];
      for (let i = 0; i < 3; i++) {
        const [[z0, y0], [z1, y1]] = [lauf[i], lauf[i + 1]];
        b.dach(() => b.F.quad([-0.32, y1, z1], [0.32, y1, z1], [0.32, y0, z0], [-0.32, y0, z0], PAL.signYellow, { beide: true }));
        for (const s of [-1, 1]) b.F.quad([s * 0.34, y0 - 0.04, z0], [s * 0.34, y1 - 0.04, z1], [s * 0.34, y1 + 0.2, z1], [s * 0.34, y0 + 0.2, z0], PAL.red, { beide: true });
      }
      for (const s of [-1, 1]) b.F.box(s * 0.3, 0, 1.75, 0.07, 0.24, 0.07, PAL.darkMetal, { skip: 'b' });
    },
  },
  sandkasten: {
    mass: [2.2, 2.2],
    baue(b) {
      platte(b, 0, 0.02, 0, 1.86, 1.86, 0.18, CITY.sand);
      for (const s of [-1, 1]) {
        b.F.box(0, 0, s * 0.98, 2.1, 0.3, 0.16, HOLZ, { skip: 'b' });
        b.F.box(s * 0.98, 0, 0, 0.16, 0.3, 1.82, HOLZ, { skip: 'b' });
      }
      b.F.lathe(-0.3, 0.2, 0.2, [[0.26, 0], [0.2, 0.26]], CITY.sandDark, { seg: 8 });
      b.F.lathe(0.42, 0.2, -0.3, [[0.1, 0], [0.14, 0.24]], PAL.red, { seg: 8 });
      b.F.box(0.4, 0.2, 0.42, 0.34, 0.12, 0.18, PAL.awning[1], { skip: 'b' });
    },
  },
  trampolin: {
    mass: [3.4, 3.4],
    baue(b) {
      b.F.lathe(0, 0, 0, [[1.55, 0.62], [1.62, 0.7], [1.55, 0.74], [1.24, 0.74]], PAL.awning[1], { seg: 16, crease: 2, top: false });
      b.dach(() => b.F.lathe(0, 0, 0, [[1.26, 0.71], [0, 0.71]], CITY.ink, { seg: 16, top: false }));
      for (let i = 0; i < 6; i++) {
        const [s, c] = [Math.sin((i * Math.PI) / 3), Math.cos((i * Math.PI) / 3)];
        b.F.rod([s * 1.58, 0, c * 1.58], [s * 1.58, 2.1, c * 1.58], 0.035, i % 2 ? PAL.awning[2] : PAL.awning[1], { seg: 5, caps: 'end' });
      }
      b.F.torus(0, 2.06, 0, 1.58, 0.025, PAL.awning[1], { seg: 16, tube: 4 });
    },
  },
  planschbecken: {
    mass: [2.6, 2.6], zeit: [5, 6, 7],
    baue(b) {
      b.F.lathe(0, 0, 0, [[1.18, 0], [1.24, 0.12], [1.2, 0.24]], PAL.awning[1], { seg: 14, top: false });
      b.F.lathe(0, 0, 0, [[1.2, 0.24], [1.24, 0.34], [1.18, 0.44], [1.04, 0.42], [1, 0.3]], PAL.signYellow, { seg: 14, top: false });
      b.F.lathe(0, 0, 0, [[1.02, 0.32], [0, 0.32]], mix(PAL.water, PAL.frame, 0.25), { seg: 14, top: false });
      b.F.ball(0.4, 0.42, 0.2, 0.17, PAL.red, { ws: 8, hs: 6 });
    },
  },
  liege: {
    mass: [1.9, 2.4], zeit: SOMMER,
    baue(b, { wurf }) {
      for (const [k, x] of [-0.48, 0.48].entries()) {
        const c = [PAL.awning[0], PAL.awning[1], PAL.awning[2], PAL.signYellow][(k + wurf) % 4];
        for (const s of [-1, 1]) {
          b.F.box(x + s * 0.3, 0.3, 0.1, 0.05, 0.05, 1.7, HOLZ);
          for (const z of [-0.5, 0.75]) b.F.box(x + s * 0.3, 0, z, 0.05, 0.3, 0.05, HOLZ, { skip: 'b' });
        }
        for (let i = 0; i < 6; i++) b.F.box(x, 0.35, -0.3 + i * 0.22, 0.58, 0.03, 0.21, i % 2 ? PAL.frame : c, { skip: 'b' });
        b.F.quad([x - 0.29, 0.37, -0.42], [x + 0.29, 0.37, -0.42], [x + 0.29, 0.86, -0.92], [x - 0.29, 0.86, -0.92], c, { beide: true });
      }
    },
  },
  hochbeet: {
    mass: [2.2, 1.2],
    baue(b, { monat, wurf }) {
      for (let j = 0; j < 3; j++) b.F.box(0, j * 0.25, 0, 2, 0.235, 1, j % 2 ? HOLZ : mix(HOLZ, DUNKEL, 0.25), { skip: 'b' });
      platte(b, 0, 0.7, 0, 1.86, 0.86, 0.06, mix(PAL.earth, DUNKEL, 0.35));
      if (WARM.includes(monat)) for (let i = 0; i < 5; i++) for (const z of [-0.22, 0.22]) kopf(b, -0.76 + i * 0.38, 0.84, z, 0.17, (i + wurf) % 2 ? PAL.kohl[1] : CITY.leaf);
    },
  },
  grill: {
    mass: [1.1, 1.1],
    baue(b) {
      for (let i = 0; i < 3; i++) b.F.rod([Math.sin(i * 2.1) * 0.3, 0, Math.cos(i * 2.1) * 0.3], [Math.sin(i * 2.1) * 0.12, 0.62, Math.cos(i * 2.1) * 0.12], 0.024, PAL.darkMetal, { seg: 4 });
      b.F.ball(0, 0.82, 0, 0.34, PAL.red, { ws: 10, hs: 7, sy: 0.85 });
      b.F.torus(0, 0.82, 0, 0.345, 0.02, PAL.darkMetal, { seg: 10, tube: 4 });
      b.F.box(0, 1.1, 0, 0.16, 0.05, 0.04, DUNKEL);
    },
  },
  regentonne: {
    mass: [0.8, 0.8],
    baue(b) {
      b.F.lathe(0, 0, 0, [[0.27, 0], [0.33, 0.45], [0.29, 0.9]], PAL.signGreen, { seg: 10, top: false });
      b.F.lathe(0, 0, 0, [[0.29, 0.86], [0, 0.86]], mix(PAL.water, PAL.darkMetal, 0.3), { seg: 10, top: false });
    },
  },
  bienen: {
    mass: [3.2, 1],
    baue(b) {
      b.F.box(0, 0.24, 0, 3, 0.09, 0.6, HOLZ);
      for (const s of [-1, 1]) b.F.box(s * 1.3, 0, 0, 0.12, 0.24, 0.5, HOLZ, { skip: 'tb' });
      for (const [i, c] of [PAL.signYellow, PAL.awning[1], PAL.awning[2], 0xf4a6c0].entries()) {
        const x = -1.12 + i * 0.75;
        b.F.box(x, 0.33, 0, 0.56, 0.62, 0.52, c, { skip: 'b' });
        b.F.rect(x, 0.38, 0.262, 0.34, 0.06, CITY.ink);
        platte(b, x, 0.95, 0, 0.64, 0.6, 0.07, PAL.steel);
      }
    },
  },
  vogelhaus: {
    mass: [0.9, 0.9],
    baue(b) {
      b.F.box(0, 0, 0, 0.08, 1.5, 0.08, HOLZ, { skip: 'b' });
      b.F.box(0, 1.5, 0, 0.62, 0.05, 0.5, HOLZ);
      for (const s of [-1, 1]) for (const t of [-1, 1]) b.F.box(s * 0.24, 1.55, t * 0.18, 0.05, 0.36, 0.05, HOLZ, { skip: 'tb' });
      b.gable(0, 1.85, 0, 0.6, 0.5, 0.26, PAL.roof[1], { axis: 'x', oe: 0.08, og: 0.08, t: 0.05, ridge: false, giebel: HOLZ });
    },
  },
  kompost: {
    mass: [1.5, 1.5],
    baue(b) {
      platte(b, 0, 0, 0, 1.14, 1.14, 0.62, mix(PAL.earth, CITY.leafDark, 0.35));
      for (let j = 0; j < 4; j++) for (const s of [-1, 1]) {
        b.F.box(0, 0.05 + j * 0.24, s * 0.6, 1.32, 0.13, 0.05, DUNKEL);
        b.F.box(s * 0.6, 0.05 + j * 0.24, 0, 0.05, 0.13, 1.16, DUNKEL);
      }
      for (const s of [-1, 1]) for (const t of [-1, 1]) b.F.box(s * 0.62, 0, t * 0.62, 0.1, 1.05, 0.1, HOLZ, { skip: 'b' });
    },
  },
  bank: {
    mass: [1.9, 0.9],
    baue(b, { wurf }) {
      const c = [PAL.signGreen, HOLZ, PAL.frame][wurf % 3];
      for (const s of [-1, 1]) b.F.box(s * 0.68, 0, 0, 0.09, 0.42, 0.42, PAL.darkMetal, { skip: 'tb' });
      platte(b, 0, 0.42, 0.02, 1.6, 0.44, 0.06, c);
      for (const y of [0.58, 0.8]) b.F.box(0, y, -0.2, 1.6, 0.16, 0.05, c);
      // (die Streben, an denen die Lehne hält)
      for (const s of [-1, 1]) b.F.box(s * 0.68, 0.3, -0.24, 0.07, 0.62, 0.04, PAL.darkMetal);
    },
  },
  // nur wenn Schnee liegt
  schneemann: {
    mass: [1.6, 1.6],
    baue(b) {
      const weiss = PAL.frame;
      b.F.ball(0, 0.42, 0, 0.52, weiss, { ws: 12, hs: 8 });
      b.F.ball(0, 1.06, 0, 0.38, weiss, { ws: 12, hs: 8 });
      b.F.ball(0, 1.58, 0, 0.27, weiss, { ws: 12, hs: 8 });
      b.F.rod([0, 1.57, 0.24], [0, 1.54, 0.6], 0.05, PAL.orange, { r1: 0.008, seg: 6 });
      for (const s of [-1, 1]) {
        b.F.ball(s * 0.1, 1.66, 0.235, 0.034, CITY.ink, { ws: 6, hs: 4 });
        b.F.rod([s * 0.3, 1.15, 0], [s * 0.86, 1.46, 0.1], 0.026, DUNKEL, { seg: 5 });
      }
      for (const y of [0.92, 1.1, 1.26]) b.F.ball(0, y, 0.375 - Math.abs(y - 1.06) * 0.35, 0.035, CITY.ink, { ws: 6, hs: 4 });
      b.F.torus(0, 1.34, 0, 0.25, 0.07, PAL.red, { seg: 12, tube: 6 });
      b.F.cyl(0, 1.78, 0, 0.36, 0.36, 0.04, CITY.ink, { seg: 12, bottom: true });
      b.F.cyl(0, 1.82, 0, 0.22, 0.2, 0.32, CITY.ink, { seg: 12 });
    },
  },
};
/** Die drei Zweigkränze des Lichterbaums: Höhe über dem Boden und Umriss [Radius, Höhe im Kranz]. */
const KRAENZE = [[0.3, 0.92, 1.1], [0.95, 0.7, 1], [1.55, 0.46, 0.95]].map(([y, r, h]) => [y, [[r * 0.6, 0], [r, 0.06], [r * 0.45, h * 0.6], [0, h]]]);
/** So weit stehen die Zweige in der Höhe y vom Stamm ab. */
const zweigweite = (y) => Math.max(...KRAENZE.flatMap(([unten, P]) => P.slice(1).map(([r, h], i) => {
  const [r0, h0] = P[i];
  const t = (y - unten - h0) / (h - h0);
  return t < 0 || t > 1 ? 0 : r0 + (r - r0) * t;
})));
/** Ein kleiner Baum mit Lichtern, vom ersten Advent bis zum 6. Januar. */
DINGE.lichterbaum = {
  mass: [1.9, 1.9],
  baue(b) {
    b.F.cyl(0, 0, 0, 0.12, 0.1, 0.4, PAL.trunk, { seg: 6 });
    b.organisch(() => {
      for (const [y, umriss] of KRAENZE) b.F.lathe(0, y, 0, umriss, PAL.fir, { seg: 9 });
    }, true);
    for (let i = 0; i < 22; i++) {
      const y = 0.45 + i * 0.09;
      const r = 0.98 * zweigweite(y); // (auf den Zweigen: in einem glatten Kegel schwebten viele daneben)
      b.L.ball(Math.sin(i * 2.4) * r, y, Math.cos(i * 2.4) * r, 0.045, FASSADE.licht, { ws: 5, hs: 4 });
    }
    b.L.ball(0, 2.56, 0, 0.1, PAL.signYellow, { ws: 6, hs: 4 });
  },
};
/** Was ein Haus in seinem Garten hat: an der Hauswand, dann in der Wiese davor (dort: so weit von der Wand, so weit nach hinten). */
const GAERTEN = [
  { wand: ['terrasse', 'regentonne'], wiese: [['schaukel', 8, -1], ['sandkasten', 7, 4], ['grill', 3, 4], ['gemuese', 8, 6]] },
  { wand: ['holzstapel', 'bank'], wiese: [['waesche', 4, -2], ['gemuese', 6, 2], ['gewaechshaus', 6, 6], ['vogelhaus', 3, 4]] },
  { wand: ['terrasse', 'holzstapel'], wiese: [['trampolin', 6, 0], ['hochbeet', 4, 4], ['planschbecken', 5, 4], ['kompost', 8, 6]] },
  { wand: ['bank', 'regentonne'], wiese: [['bienen', 7, 3], ['gemuese', 4, 0], ['liege', 4, 4], ['waesche', 8, 0]] },
  { wand: ['terrasse', 'regentonne'], wiese: [['rutsche', 6, 0], ['sandkasten', 5, 4], ['vogelhaus', 3, 5], ['hochbeet', 8, 4]] },
];
/** Und ein Schuppen: abwechselnd eins davon. */
const SCHUPPEN = [
  { wand: ['holzstapel'], wiese: [['waesche', 4, -2], ['gemuese', 6, 2], ['gewaechshaus', 6, 6]] },
  { wand: ['holzstapel'], wiese: [['kompost', 3, 3], ['hochbeet', 4, -1]] },
];
/** Wo kein Haus der hinteren Reihe steht: [Ding, x, u]. */
const FREI = [
  ['rutsche', 38, 392], ['schaukel', 43, 394], ['sandkasten', 38, 397], ['bank', 42, 389],
  ['waesche', 38, 488], ['gemuese', 38, 493], ['gewaechshaus', 43, 490], ['kompost', 46, 496],
];

/** Liegt (d, s) im Rechteck q? */
const drin = ({ d: d0, s: s0, a, b }, d, s) => [a, b].every(([p, q]) => Math.abs((d - d0) * p + (s - s0) * q) <= p * p + q * q);

/** Von hier schaut man auf die Wände (der Korb steigt immer an derselben Stelle auf, umland-plan.js AUGE). */
const BLICK = { x: 20, u: 322 };

/**
 * Der Plan. items: was der Ort selbst hat (layout.js), bauten: Grundrisse der neuen Häuser, linien: die neuen Straßen, monat: 0 … 11,
 * schnee: 0 … 1. In Teilen (raten.js). Ergebnis: { haeuser: [{ it, p, seiten }], sachen: [{ was, x, u, y, ry, wurf }], linien, zaun: [[Form, x, u, …]] für
 * PropSet, sperr: [[x, u, Radius]] – dort wächst nichts }.
 */
export function* hofPlanRaten(items, { bauten = [], linien = [], monat = 6, schnee = 0 } = {}) {
  const rnd = mulberry32(2912026);
  const fest = [...bauten];
  // (was der Ort flach auf den Boden legt, Rasen und Pflaster: Davon gibt es hinten nur wenige Stücke, sonst liegt dort das Land)
  const flach = [];
  const nah = (x, u) => Math.abs(x) < RAUM.aussen && u > RAUM.u0 - 12 && u < RAUM.u1 + 12;
  for (const { fp } of items) {
    if (!fp || !(fp.h > 0) || !nah(fp.cx, -fp.cz)) continue;
    const [c, s] = [Math.cos(fp.ang ?? 0), Math.sin(fp.ang ?? 0)];
    const o = { d: fp.cx, s: -fp.cz, a: [c * fp.hw, s * fp.hw], b: [-s * fp.hd, c * fp.hd] };
    if (fp.h > 0.3) fest.push(o);
    else flach.push({ ...o, h: fp.h });
  }
  const strecke = (L, breit) => {
    for (let i = 1; i < L.length; i++) {
      const [[x0, u0], [x1, u1]] = [L[i - 1], L[i]];
      const l = Math.hypot(x1 - x0, u1 - u0) / 2;
      if (!l || !nah((x0 + x1) / 2, (u0 + u1) / 2)) continue;
      const [tx, tu] = [(x1 - x0) / 2 / l, (u1 - u0) / 2 / l];
      fest.push({ d: (x0 + x1) / 2, s: (u0 + u1) / 2, a: [tx * l, tu * l], b: [(-tu * breit) / 2, (tx * breit) / 2] });
    }
  };
  for (const { L, breit } of linien) strecke(L, breit);
  const plan = { haeuser: [], sachen: [], linien: [], zaun: [], sperr: [] };
  // (hier: was davon in der Nähe des Hauses steht, das gerade an der Reihe ist)
  let hier = fest;
  const passt = (o, luft) => hier.every((q) => Math.hypot(q.d - o.d, q.s - o.s) > 30 || lueckeZu(q, o) >= luft);
  /** So hoch liegt der Boden unter einem Grundriss (Codex, 29.12.2026: Vieles schwebte 9 cm). Halb auf einem Rasenstück: null. */
  const boden = (o) => {
    let h = HOCH;
    for (const q of flach) {
      if (Math.hypot(q.d - o.d, q.s - o.s) > 12 || lueckeZu(q, o) > 0) continue;
      if (!eckpunkte(o).every(([d, s]) => drin(q, d, s))) return null;
      h = Math.max(h, q.h);
    }
    return h;
  };
  /** Stellt ein Ding hin, wenn dort Platz ist. ry: Drehung im Rahmen des Orts (z = −u). */
  const stelle = (was, x, u, ry, luft = 0.35) => {
    const { mass: [w, t], zeit } = DINGE[was];
    if (zeit && !zeit.includes(monat)) return false;
    const r = Math.hypot(w, t) / 2;
    if (Math.abs(x) - r < RAUM.innen || u < RAUM.u0 || u > RAUM.u1) return false;
    if (x < 0 && u > VERDECKT.u && x > VERDECKT.x) return false;
    const [c, s] = [Math.cos(ry), Math.sin(ry)];
    const o = { d: x, s: u, a: [(c * w) / 2, (s * w) / 2], b: [(s * t) / 2, (-c * t) / 2] };
    if (!passt(o, luft)) return false;
    // (die Terrasse ist gemauert und reicht überall bis in den Boden)
    const y = was === 'terrasse' ? 0 : boden(o);
    if (y === null) return false;
    fest.push(o);
    if (hier !== fest) hier.push(o);
    plan.sperr.push([x, u, r * 0.8]);
    plan.sachen.push({ was, x, u, y, ry, wurf: Math.floor(rnd() * 12), o });
    return true;
  };

  // Der Gartenweg und die Wege zu den Haustüren
  const weg = WEG.pts.map(([x, u], i) => {
    const [a, b] = [WEG.pts[Math.max(0, i - 1)], WEG.pts[Math.min(WEG.pts.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [x, u, (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  plan.linien.push({ L: weg, breit: WEG.breit, rgb: KIES, hoch: OBEN - 0.02 });
  strecke(weg, WEG.breit);
  /** Wo die äußere Kante des Gartenwegs bei u liegt (er macht einen Bogen), null: Dort gibt es ihn nicht. */
  const kante = (u) => {
    const i = weg.findIndex((e) => e[1] >= u);
    if (i < 1) return null;
    const [[xa, ua], [xb, ub]] = [weg[i - 1], weg[i]];
    return xa + ((u - ua) / (ub - ua)) * (xb - xa) + WEG.breit / 2;
  };

  const alte = items.filter((it) => it.tiefe && HINTERHAEUSER[it.name] && nah(it.fp.cx, -it.fp.cz) && Math.abs(it.fp.cx) > 20)
    .sort((a, b) => b.z - a.z);
  for (const it of alte) {
    const p = HINTERHAEUSER[it.name];
    const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
    const ort = (lx, lz) => [it.x + lx * c + lz * s, -(it.z - lx * s + lz * c)];
    // die Wände, die zum Korb schauen: vorn, rechts, links (die Rückwände sieht er nie)
    const seiten = [['f', 0, 0, 0, 1], ['r', p.w / 2, -p.d / 2, 1, 0], ['l', -p.w / 2, -p.d / 2, -1, 0]].filter(([, lx, lz, nx, nz]) => {
      const [x, u] = ort(lx, lz);
      const [x1, u1] = ort(lx + nx, lz + nz);
      return (x1 - x) * (BLICK.x - x) + (u1 - u) * (BLICK.u - u) > 0;
    }).map(([n]) => n).join('');
    plan.haeuser.push({ it, p, seiten });
  }
  // (erst die Wege zu allen Häusern, dann die Gärten: Sonst stünde eine Schaukel vor der Tür des Nachbarn)
  for (const { it, p } of plan.haeuser) {
    if (it.x < 0) continue;
    const { cols, doorI } = hinterRaster(p);
    const lx = p.tor ? 0 : -p.w / 2 + (p.w / cols) * (doorI + 0.5);
    const u = -(it.z - lx * Math.sin(it.ry));
    const breit = p.tor ? 2.6 : 1.3;
    // (an der Stelle, an der er am weitesten innen liegt: So bleibt nirgends ein Spalt)
    const k = [-breit / 2, 0, breit / 2].map((v) => kante(u + v));
    if (k.includes(null)) continue;
    const von = Math.min(...k) - 0.1;
    if (it.x - von < 0.6) continue;
    const L = [[von, u, 1, 0], [it.x + 0.05, u, 1, 0]];
    plan.linien.push({ L, breit, rgb: PFLASTER, hoch: OBEN });
    strecke(L, breit);
  }
  let [nr, schuppen] = [0, 0];
  for (const { it, p, seiten } of plan.haeuser) {
    yield;
    hier = fest.filter((q) => Math.hypot(q.d - it.fp.cx, q.s + it.fp.cz) < 26 + Math.hypot(...q.a));
    const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
    const ort = (lx, lz) => [it.x + lx * c + lz * s, -(it.z - lx * s + lz * c)];
    const seite = seiten.includes('r') ? 1 : -1; // hier liegt der Garten: neben der Wand, die man sieht
    const g = p.tor ? SCHUPPEN[schuppen++ % SCHUPPEN.length] : GAERTEN[nr++ % GAERTEN.length];
    const ryWand = it.ry + (seite * Math.PI) / 2;
    for (const was of g.wand) {
      const { mass: [w, t] } = DINGE[was];
      for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 2.8, -2.8, 3.4, -3.4, 4]) {
        if (Math.abs(a) + w / 2 > p.d / 2) continue;
        if (stelle(was, ...ort(seite * (p.w / 2 + 0.12 + t / 2), -p.d / 2 + a), ryWand, 0.05)) break;
      }
    }
    for (const [was, q, a] of g.wiese) {
      // die freie Stelle, die der gewünschten am nächsten liegt
      const plaetze = [];
      for (let i = 1.5; i <= 12; i += 0.75) for (let j = -7; j <= 9; j += 0.75) plaetze.push([i, j, Math.hypot(i - q, j - a)]);
      plaetze.sort((x, y) => x[2] - y[2]);
      const dreh = ryWand + (rnd() - 0.5) * 0.5 + (rnd() < 0.3 ? Math.PI / 2 : 0);
      for (const [i, j] of plaetze) if (stelle(was, ...ort(seite * (p.w / 2 + i), -p.d / 2 - j), dreh)) break;
      yield;
    }
  }
  hier = fest;
  yield;
  for (const [was, x, u] of FREI) {
    for (const [dx, du] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 2], [0, -2], [3, 0], [3, 2], [3, -2]]) if (stelle(was, x + dx, u + du, -Math.PI / 2 + (rnd() - 0.5) * 0.6)) break;
  }
  if (schnee > 0.4) for (const [x, u] of [[36, 349], [36, 390], [38, 413], [36, 440]]) {
    for (const [dx, du] of [[0, 0], [0, 2], [0, -2], [2, 0], [2, 2], [2, -2], [4, 0]]) if (stelle('schneemann', x + dx, u + du, Math.atan2(BLICK.x - x, u - BLICK.u))) break;
  }
  if (istZeit('advent')) for (const [x, u] of [[36, 345], [36, 364], [36, 396], [36, 429]]) {
    for (const [dx, du] of [[0, 0], [0, 2], [0, -2], [2, 0], [2, 2], [2, -2], [4, 0]]) if (stelle('lichterbaum', x + dx, u + du, 0)) break;
  }
  yield;
  // Zäune am Gartenweg, eine Hecke zwischen zwei Nachbarn
  const stueck = (was, x, u, dreh, lang, farbe) => {
    const o = grundriss(x, u, 0.5, lang, dreh + Math.PI / 2);
    if (u < RAUM.u0 || !passt(o, 0.12)) return;
    plan.zaun.push([was, x, u, lang, dreh, farbe]);
    plan.sperr.push([x, u, 0.6]);
  };
  for (let u = 336; u < 496; u += 2.8) stueck('jaegerzaun', 34.45, u + 1.4, 0, 2.8, JAEGER[Math.round(u / 2.8) % 3]);
  const rechts = plan.haeuser.filter(({ it, p }) => it.x > 0 && !p.tor);
  for (const [i, a] of rechts.entries()) {
    const b = rechts[i + 1];
    if (!b) continue;
    const u = b.it.fp ? -b.it.fp.cz - b.p.w / 2 - 9.5 : 0;
    if (u < -a.it.fp.cz + a.p.w / 2 + 1) continue;
    for (let x = 36; x < 54; x += 2.9) stueck('hecke', x, u, Math.PI / 2, 2.9, null);
  }
  return plan;
}

// --- Bauen ------------------------------------------------------------------------------------------------------------------------------------------
/** Dunkle Häuser sind verschiefert und haben grüne Läden, helle haben Fachwerk: so wie die Häuser an der Straße und im Tal. */
const istDunkel = (hex) => ((hex >> 16) & 255) + ((hex >> 8) & 255) + (hex & 255) < 400;

/** Fenster, Türen und Fachwerk oder Läden an allen Wänden eines alten Hauses, die man von oben sieht (Rahmen wie kit/haus-bau.js hinterhaus). */
function wand(b, { it, p, seiten }) {
  const { floors, fh, base, roof, cols, H, rh, ww, wh, doorI } = hinterRaster(p);
  const schiefer = istDunkel(it.tint ?? 0xffffff);
  const fenster = { shutter: schiefer ? ANSTRICH.gruen : undefined, cross: 2 };
  const { G, F } = b;
  b.recol = (c) => (c === PAL.timber ? ANSTRICH.schwarz : c); // (die Balken so dunkel wie an den Häusern im Tal)
  b.sides(p.w, p.d, (len, seite) => {
    const vorn = seite === 'f';
    const n = vorn ? cols : p.tor ? 1 : Math.max(2, Math.round(len / 3.2));
    const x = (i) => -len / 2 + (len / n) * (i + 0.5);
    const laden = Math.min(ww / 2, (len / n - ww) / 2 - 0.16);
    const tuer = vorn ? doorI : p.tor ? -1 : 1; // (an der Seite die Terrassentür)
    const fw = { ...fenster, shutter: laden > 0.2 ? fenster.shutter : undefined, shutterW: laden };
    // (vorn liegen schon die schlichten Scheiben an der Wand: Alles rückt davor. Und aus 100 m Entfernung flimmert, was nur einen
    // Zentimeter vor der Wand liegt)
    // (unter einer Traufe endet alles ein Stück unter der Dachhaut, sonst sticht der oberste Balken hindurch)
    const giebel = roof === 'front' ? vorn : roof === 'side' && !vorn;
    const oben = giebel ? H : H - 0.16;
    b.at(0, 0, 0.05, 0, () => {
      F.rect(0, 0, 0.01, len, base + 0.25, mix(PAL.stone, CITY.ink, 0.3), { g: [0.85, 1] });
      for (let f = 0; f < floors; f++) {
        const y = base + f * fh + fh * 0.3;
        const off = [];
        for (let i = 0; i < n; i++) {
          if (f === 0 && p.tor && vorn) continue;
          if (f === 0 && i === tuer) {
            off.push([x(i), vorn ? 1.1 : 1.3]);
            if (!vorn) {
              // (die Terrassentür steht vor dem Schwellenbalken: Lägen beide in einer Ebene, flimmerten sie)
              b.at(0, 0, 0.03, 0, () => b.win(x(i), 0.32, 1.3, Math.min(2.1, fh * 0.76), { cross: 2, sill: false }));
              continue;
            }
            b.door(x(i), 1.1, Math.min(2.3, fh * 0.8), ANSTRICH.gruen, { y: 0.05, steps: true });
            b.dach(() => F.quad([x(i) - 1, 2.55, 0.9], [x(i) + 1, 2.55, 0.9], [x(i) + 1, 2.9, 0], [x(i) - 1, 2.9, 0], CITY.slateDark, { beide: true }));
            continue;
          }
          off.push([x(i), ww]);
          b.win(x(i), y, ww, wh, fw);
        }
        if (!schiefer && !(p.tor && vorn)) timber(b, len, f ? base + f * fh : base + 0.25, Math.min(oben, base + (f + 1) * fh), off);
        else if (f) F.rect(0, base + f * fh - 0.09, 0.03, len, 0.18, PAL.frame);
      }
      // der Giebel über der Traufe
      if (giebel) {
        if (!schiefer) timberGable(b, len, H - 0.05, rh);
        if (rh > 2.6) b.win(0, H + rh * 0.24, 0.85, 0.95, { ...fenster, shutter: undefined });
      } else if (schiefer) F.rect(0, H - 0.42, 0.03, len, 0.2, PAL.frame);
      if (schiefer) for (const s of [-1, 1]) G.rect(s * (len / 2 - 0.1), base + 0.25, 0.014, 0.2, oben - base - 0.3, PAL.frame);
    });
  }, seiten);
  b.recol = null;
}

/** Baut alles in Teilen, ein Haus nach dem anderen: { group – im Rahmen des Orts, dispose }. hof: hofPlanRaten, core: der Baukasten. */
export function* hofRaten(core, hof, monat) {
  const teile = [];
  const bau = (fn) => {
    const b = new Bau({ fade: 1.6, low: 0.88 });
    fn(b);
    teile.push({ g: b.done({ kind: 'hof' }) });
  };
  for (const h of hof.haeuser) {
    bau((b) => b.at(h.it.x, 0, h.it.z, h.it.ry, () => wand(b, h)));
    yield;
  }
  for (let i = 0; i < hof.sachen.length; i += 4) {
    bau((b) => {
      for (const { was, x, u, y, ry, wurf } of hof.sachen.slice(i, i + 4)) b.at(x, y, -u, ry, () => DINGE[was].baue(b, { monat, wurf }));
    });
    yield;
  }
  const group = new THREE.Group();
  group.name = 'Höfe und Gärten';
  if (teile.length) group.add(yield* composeRaten(core, teile));
  group.traverse((m) => (m.frustumCulled = false));
  return { group, dispose: () => release(group) };
}

/** Der Monat einer Fahrt, 0 … 11; ohne Kalender Juli. */
export const monatVon = (kalender) => (kalender ? (kalender.anteil < 0.5 ? kalender.a : kalender.b) : 6);
export const liegtSchnee = (grad) => (Number.isFinite(grad) ? schneedecke(grad) : 0);

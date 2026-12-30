// Das Katzencafé in München (kit/katzencafe.js), soweit es sich bewegt: die sechs Katzen, der Inhaber und die Sachen, die in der Szene
// vorkommen (Leckerlidose, heiße Schokolade, Gurke, Kinderwagen). Alles steht im Rahmen des Cafés (Ursprung in der Mitte der
// Grundfläche auf dem Platz). Gespielt wird es von scenes/katzencafe.js, sonst sitzen und liegen die Katzen auf ihren Plätzen und
// schauen, wer vorbeifährt.
import * as THREE from 'three';
import { STREET } from '../kit/layout.js';
import { Bau, PAL, compose, mix } from '../kit/citycore.js';
import { BAUM, CAFE, CAFE_FARBEN as C, KISSEN, REGALE, REGAL_Z, STUEHLE, THEKE, TISCH } from '../kit/katzencafe.js';
import { KATZENAUGEN, katzeRaten } from '../kit/katze.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { koerper } from '../kit/figur.js';
import * as HA from '../kit/haltung.js';
import { clamp, inHuelle, ohneWurf, smoothstep } from '../../util.js';

/**
 * Sechs Katzen, wie im Video (1:50). Dort haben sie Namen, hier nicht, und ihre Farben sind ausgedacht. Die rote legt sich Mini Adam auf
 * die Schulter.
 */
const FARBEN = {
  rot: { fell: mix(PAL.orange, PAL.chalk, 0.18), streif: mix(PAL.orange, PAL.brick, 0.6), hell: PAL.chalk, auge: PAL.crown[3] },
  grau: { fell: mix(PAL.steel, PAL.darkMetal, 0.45), streif: PAL.darkMetal, hell: PAL.frame, auge: PAL.brass },
  schwarz: { fell: mix(PAL.ink, PAL.darkMetal, 0.35), auge: PAL.signYellow, faden: mix(PAL.steel, PAL.darkMetal, 0.4), backen: 0.25 },
  creme: { fell: PAL.wall[6], spitze: PAL.timber, auge: PAL.skyTop },
  bunt: {
    fell: PAL.frame, hell: PAL.frame, spitze: PAL.orange, ohren: [PAL.orange, PAL.walnut], auge: PAL.crown[3],
    flecken: [[-0.3, -0.75, 0.42, 0.75, PAL.orange], [0.42, 0.7, 0.36, 0.7, PAL.walnut], [-0.72, 0.85, 0.24, 0.5, PAL.orange]],
    kopfflecken: [[0.62, 0.42, 0.44, 0.56, PAL.orange], [-0.78, 0.72, 0.36, 0.36, PAL.walnut]],
  },
  tiger: { fell: mix(PAL.wood, PAL.stone, 0.4), streif: PAL.timber, hell: PAL.birch, auge: PAL.crown[3] },
};
export const KATZEN = Object.keys(FARBEN);

const [S0, S1] = STUEHLE;
const regal = (i, dx, ry, wie) => [REGALE[i].x + dx, REGALE[i].y, REGAL_Z, ry, wie];
/** Wo eine Katze sein kann: x, y, z, Blick, Haltung. */
export const PLATZ = {
  stuhl: [S0.x, S0.y, S0.z + 0.02, 0.1, 'sitzt'],
  stuhl2: [S1.x, S1.y, S1.z, 1.0, 'sitzt'],
  tisch: [TISCH.x + 0.25, TISCH.y, TISCH.z + 0.02, -1.9, 'sitzt'],
  tischAb: [TISCH.x + 0.25, TISCH.y, TISCH.z + 0.02, 1.0, 'sitzt'],
  tischLiegt: [TISCH.x + 0.16, TISCH.y, TISCH.z - 0.02, -0.45, 'liegt'],
  tischLinks: [TISCH.x - 0.27, TISCH.y, TISCH.z + 0.03, 1.5, 'sitzt'],
  regal0: regal(0, 0.04, 0.75, 'liegt'),
  regal1: regal(1, 0.02, 0.15, 'sitzt'),
  regal2: regal(2, 0, -0.2, 'sitzt'),
  regal3: regal(3, 0, -0.35, 'sitzt'),
  baum: [BAUM.x + 0.02, BAUM.y + 0.01, BAUM.z, 0.85, 'liegt'],
  theke: [THEKE.x - 0.06, THEKE.y, THEKE.z1 - 0.2, -0.75, 'sitzt'],
  kissen: [KISSEN.x, KISSEN.y - 0.005, KISSEN.z, 0.35, 'liegt'],
  beimWirt: [0.62, CAFE.boden, 0.28, 0.6, 'sitzt'],
  beimWirt2: [1.36, CAFE.boden, 0.2, -0.5, 'sitzt'],
  boden: [-1.12, CAFE.boden, 1.3, 0.9, 'sitzt'],
  bodenNah: [-0.98, CAFE.boden, 1.4, 1.2, 'sitzt'],
  matte: [-0.02, CAFE.boden, 1.12, -1.15, 'steht'],
  hinterDerTheke: [THEKE.x + 0.12, CAFE.boden + 0.3, -0.75, -1.4, 'steht'],
};
/** Wo jede ist, wenn nichts passiert. */
export const DAHEIM = { rot: 'stuhl2', grau: 'theke', schwarz: 'regal2', creme: 'baum', bunt: 'kissen', tiger: 'regal0' };

/** Der Inhaber: beim Tisch und vorn, wenn er Mini Adam die Katze gibt. */
export const WIRT = { x: 0.98, z: -0.34, ry: -1.0 };
export const WIRT_VORN = { x: 0.2, z: 1.06, ry: -1.32 };
/** Was auf dem Tisch steht: Mitte, unten. */
export const DOSE = [TISCH.x - 0.12, TISCH.y, TISCH.z - 0.17];
export const TASSE = [TISCH.x - 0.02, TISCH.y, TISCH.z - 0.2];
export const TELLER = [TISCH.x - 0.24, TISCH.y, TISCH.z + 0.1];
export const GURKE = [TISCH.x, TISCH.y, TISCH.z + 0.315];

const SACHEN = {
  // Leckerlidose: ein Fisch darauf
  dose({ F }, b) {
    F.cyl(0, 0, 0, 0.055, 0.055, 0.085, C.petrol, { seg: 20, bottom: true });
    F.cyl(0, 0.085, 0, 0.058, 0.058, 0.02, C.licht, { seg: 20 });
    b.xf([0, 0.045, 0.0555], [0, 0, 0], 1, () => {
      F.ball(0, 0, 0, 0.02, C.licht, { ws: 12, hs: 8, sy: 0.6, sz: 0.2 });
      F.tri([0.017, 0, 0.001], [0.034, -0.012, 0.001], [0.034, 0.012, 0.001], C.licht);
    });
  },
  happen({ F }) {
    F.ball(0, 0, 0, 0.016, C.dunkel, { ws: 10, hs: 7, sy: 0.75 });
  },
  tasse({ F }) {
    F.cyl(0, 0, 0, 0.075, 0.085, 0.01, C.hell, { seg: 22, bottom: true });
    F.lathe(0, 0.01, 0, [[0.03, 0], [0.048, 0.015], [0.055, 0.06], [0.05, 0.06], [0.045, 0.045]], C.rot, { seg: 22, top: false });
    F.disc(0, 0.055, 0, 0.049, C.dunkel, { up: true, seg: 20 });
    for (const [x, z, r] of [[0, 0, 0.026], [0.018, 0.012, 0.016], [-0.016, 0.014, 0.017], [0.003, -0.02, 0.016]]) F.ball(x, 0.057, z, r, C.hell, { ws: 10, hs: 6, sy: 0.4 });
    for (let i = 0; i < 6; i++) {
      const [a, e] = [i, i + 1].map((k) => (k / 6 - 0.5) * Math.PI);
      F.rod([0.052 + 0.025 * Math.cos(a), 0.038 + 0.02 * Math.sin(a), 0], [0.052 + 0.025 * Math.cos(e), 0.038 + 0.02 * Math.sin(e), 0], 0.006, C.rot, { seg: 6 });
    }
  },
  // ein Stück vom grünen Kokoskuchen
  teller({ F }) {
    F.lathe(0, 0, 0, [[0.05, 0], [0.095, 0.012], [0.09, 0.013], [0.05, 0.006], [0, 0.006]], C.hell, { seg: 24 });
    const stueck = { seg: 5, a0: -0.38, a1: 0.38 };
    for (const [y, h, col] of [[0.007, 0.028, C.gruen], [0.035, 0.01, C.hell], [0.045, 0.028, C.gruen], [0.073, 0.01, C.hell]]) {
      F.cyl(0, y, -0.06, 0.125, 0.125, h, col, stueck);
      for (const s of [-1, 1]) F.quad([0, y, -0.06], [s * 0.0464, y, 0.056], [s * 0.0464, y + h, 0.056], [0, y + h, -0.06], mix(col, C.hell, 0.25), { beide: true });
    }
    F.ball(0, 0.092, 0.03, 0.014, C.rot, { ws: 8, hs: 6 });
  },
  gurke({ F }) {
    F.rod([-0.11, 0.024, 0], [0.11, 0.024, 0], 0.024, PAL.fir, { seg: 14, caps: true });
    for (const s of [-1, 1]) F.ball(s * 0.11, 0.024, 0, 0.024, PAL.fir, { ws: 12, hs: 8 });
    for (let i = 0; i < 9; i++) F.ball(-0.1 + i * 0.025, 0.044 + 0.003 * Math.sin(i * 2), 0.011 * Math.sin(i * 1.7), 0.0045, PAL.crown[3], { ws: 5, hs: 4, laub: false });
  },
};

/** Der Kinderwagen: Korb mit Verdeck auf vier Rädern, der Griff zeigt nach −z (dort schiebt jemand). Ursprung am Boden. */
export const WAGEN = { griff: [0, 0.6, -0.46], liegt: [0, 0.4, 0.02] };
function kinderwagen({ F }) {
  const [col, innen] = [C.petrol, C.rosa];
  for (const s of [-1, 1]) {
    for (const z of [-0.2, 0.22]) {
      F.bau.xf([s * 0.19, 0.11, z], [0, 0, Math.PI / 2], 1, () => {
        F.torus(0, 0, 0, 0.096, 0.015, C.dunkel, { seg: 20, tube: 7 });
        F.cyl(0, -0.012, 0, 0.024, 0.024, 0.024, C.hell, { seg: 10, bottom: true });
        for (let i = 0; i < 6; i++) F.rod([0, 0, 0], [Math.sin((i * Math.PI) / 3) * 0.09, 0, Math.cos((i * Math.PI) / 3) * 0.09], 0.005, C.metall, { seg: 4 });
      });
    }
    F.rod([s * 0.17, 0.11, -0.2], [s * 0.14, 0.36, 0.14], 0.01, C.metall, { seg: 7 });
    F.rod([s * 0.17, 0.11, 0.22], [s * 0.14, 0.36, -0.16], 0.01, C.metall, { seg: 7 });
    F.rod([s * 0.15, 0.4, -0.24], [s * 0.15, 0.6, -0.46], 0.011, C.metall, { seg: 7 });
  }
  F.rod([-0.16, 0.6, -0.46], [0.16, 0.6, -0.46], 0.015, C.dunkel, { seg: 8, caps: true });
  // der Korb: außen, Rand, innen
  F.rbox(0, 0.3, 0, 0.34, 0.24, 0.58, 0.14, col, { seg: 5, bottom: true, top: false });
  F.rbox(0, 0.53, 0, 0.36, 0.02, 0.6, 0.15, C.hell, { seg: 5, top: false, bottom: false });
  F.rbox(0, 0.42, 0, 0.31, 0.012, 0.55, 0.13, innen, { seg: 5 });
}
/** Verdeck: ein Viertel einer Kugel, um seine Achse zu klappen; und die Decke über dem, der darin liegt. */
function verdeck({ F }) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const [a, e] = [i, i + 1].map((k) => (k / n) * 1.75);
    const reihe = (w) => Array.from({ length: 9 }, (_, k) => {
      const q = (k / 8) * Math.PI;
      return [-Math.cos(q) * 0.175, Math.sin(q) * 0.3 * Math.sin(w + 0.1), 0.02 - Math.sin(q) * 0.3 * Math.cos(w + 0.1)];
    });
    const [u, v] = [reihe(a), reihe(e)];
    for (let k = 0; k < 8; k++) F.quad(u[k], u[k + 1], v[k + 1], v[k], i % 2 ? C.petrol : mix(C.petrol, C.hell, 0.12), { beide: true });
  }
}
const decke = ({ F }) => F.rbox(0, 0, 0, 0.3, 0.05, 0.34, 0.1, C.rosa, { seg: 4, prof: [[0.02, 0], [0, 0.02], [0.02, 0.045], [0.06, 0.05]] });

/**
 * Baut alles in Teilen für das Café bei haus (plan.markt.huetten[0]): { group, katzen – { Name: Katze (kit/katze.js) }, wirt – { fig, K,
 * wo({ x, z, ry }), spiele(fn) – fn(h, t) stellt die Haltung, null: wie sonst }, sachen – { dose, happen, tasse, teller, gurke, wagen,
 * verdeck }, stelle(name, [x, y, z, Blick, Haltung]) – eine Katze steht dort, spielt(an) – die Szene stellt die Katzen selbst, ruhe() – alles
 * wie vor dem Besuch, probe() – einmal alles zeigen, update(t, u des Wagens), dispose }.
 */
export function* katzencafeRaten(kit, haus) {
  const { core } = kit;
  const look = kleide('mann', 19, 22);
  for (const weg of ['tasche', 'umhaenge', 'rucksack', 'stock', 'schirm', 'telefon', 'gitarre', 'hund', 'hut', 'rockLang', 'eng', 'schal', 'jacke']) delete look[weg];
  Object.assign(look, { oben: 'tshirt', aermel: 'kurz', unten: 'hose', schuh: 'sneaker', schuerze: true, haar: 'kurz', bart: 'voll' });
  Object.assign(look.farben, { oben: PAL.chalk, zweit: PAL.chalk, schuerze: C.petrol, hose: PAL.darkMetal });
  const fig = yield* einzelnerRaten(core, look);
  const katzen = {};
  for (const name of KATZEN) katzen[name] = yield* inHuelle(ohneWurf, katzeRaten(core, FARBEN[name], 'Katze ' + name));
  return ohneWurf(() => bauen(core, haus, look, fig, katzen));
}

function bauen(core, haus, look, fig, katzen) {
  const teil = (name, fn) => {
    const b = new Bau({ fade: 1, low: 1 });
    fn(b, b);
    const g = compose(core, [{ g: b.done({}) }]);
    g.name = name;
    return g;
  };
  const group = new THREE.Group();
  group.name = 'Das Katzencafé';
  group.position.set(haus.x, STREET.top, haus.z);
  group.rotation.y = haus.ry;
  const sachen = Object.fromEntries(Object.entries(SACHEN).map(([n, fn]) => [n, teil(n, fn)]));
  const wagen = teil('Kinderwagen', kinderwagen);
  const klappe = teil('Verdeck', verdeck);
  klappe.position.set(0, 0.54, -0.02);
  const zugedeckt = teil('Decke', decke);
  zugedeckt.position.set(0, 0.47, 0.1);
  wagen.add(klappe, zugedeckt);
  Object.assign(sachen, { wagen, verdeck: klappe, decke: zugedeckt });
  fig.name = 'Inhaber';
  const { dose, happen, tasse, teller, gurke } = sachen;
  group.add(dose, happen, tasse, teller, gurke, wagen, fig, ...Object.values(katzen).map((k) => k.root));

  const h = HA.neueHaltung();
  const wirt = {
    fig, K: koerper(look), spiel: null,
    wo({ x, z, ry }) {
      fig.position.set(x, CAFE.boden, z);
      fig.rotation.y = ry;
    },
    spiele: (fn) => (wirt.spiel = fn),
  };
  let spielt = false;
  const stelle = (name, [x, y, z, ry, wie]) => {
    const k = katzen[name];
    k.root.position.set(x, y, z);
    k.root.rotation.set(0, ry, 0);
    k.haltung(wie);
  };
  const ruhe = () => {
    spielt = false;
    for (const name of KATZEN) {
      stelle(name, PLATZ[DAHEIM[name]]);
      katzen[name].root.visible = true;
    }
    for (const s of [happen, tasse, teller, gurke, wagen]) s.visible = false;
    dose.visible = true;
    dose.position.set(...DOSE);
    tasse.position.set(...TASSE);
    teller.position.set(...TELLER);
    teller.rotation.y = 0.9;
    gurke.position.set(...GURKE);
    gurke.rotation.y = 0.12;
    wirt.wo(WIRT);
    wirt.spiele(null);
  };
  ruhe();

  /** Was jede Katze immer tut: atmen, blinzeln, mit dem Schwanz zucken; ziel: wohin sie schaut (im Rahmen des Cafés), sofort: nach einem Schnitt. */
  const V = new THREE.Vector3();
  const blick = Object.fromEntries(KATZEN.map((n) => [n, { q: 0, h: 0.05, t: -1 }]));
  const lebt = (name, t, ziel, o = {}, sofort = false) => {
    const k = katzen[name];
    const i = KATZEN.indexOf(name);
    const blinzelt = smoothstep(0.965, 0.985, Math.sin(t * 0.9 + i * 2.1)) * (1 - smoothstep(0.996, 0.9999, Math.sin(t * 0.9 + i * 2.1)));
    let schau = [0.35 * Math.sin(t * 0.33 + i * 1.7), 0.05];
    if (ziel) {
      V.set(...ziel).sub(k.root.position);
      const weit = Math.hypot(V.x, V.z);
      let quer = Math.atan2(V.x, V.z) - k.root.rotation.y;
      quer = Math.atan2(Math.sin(quer), Math.cos(quer));
      // (was hinter ihr ist, sieht sie nicht: Sonst springt der Kopf von der einen Schulter zur anderen)
      schau = [clamp(quer, -1.4, 1.4) * (1 - smoothstep(2.2, 2.9, Math.abs(quer))), Math.atan2(V.y - KATZENAUGEN[k.wie], Math.max(0.15, weit))];
    }
    // Der Kopf dreht sich dorthin, er springt nicht
    const b = blick[name];
    const dt = t - b.t;
    const flink = sofort || dt < 0 || dt > 0.5 ? 1 : 1 - Math.exp(-dt * 9);
    b.q += (schau[0] - b.q) * flink;
    b.h += (schau[1] - b.h) * flink;
    b.t = t;
    schau = [b.q, b.h];
    k.stelle({ schau, zu: blinzelt, schwanz: Math.sin(t * 1.3 + i * 1.9) * smoothstep(0.1, 0.9, Math.sin(t * 0.37 + i)), atmet: Math.sin(t * 2.4 + i), ...o });
  };
  const update = (t, u, nah = false) => {
    const weg = nah ? 0 : Math.abs(-haus.z - u);
    fig.visible = weg < 170;
    for (const name of KATZEN) if (!spielt) katzen[name].root.visible = weg < 70;
    dose.visible = weg < 40 && (spielt ? dose.visible : true);
    if (!fig.visible) return;
    HA.stehen(h, t, 5, { neugier: wirt.spiel ? 0.15 : 0.6 });
    wirt.spiel?.(h, t);
    fig.userData.zeige(h, wirt.spiel ? 0 : Math.max(0, weg - 8), 0);
    if (spielt || weg > 70) return;
    // wer schläft, schläft; die anderen schauen dem Wagen nach
    for (const name of KATZEN) {
      const schlaeft = name === 'creme' || name === 'tiger';
      lebt(name, t, schlaeft || Math.sin(t * 0.21 + KATZEN.indexOf(name) * 2) < -0.2 ? null : [-3, 1.2, clamp(-u - haus.z, -6, 14)], schlaeft ? { zu: 1 } : {});
    }
  };
  update(0, -1e4);
  return {
    group, haus, core, katzen, wirt, sachen, stelle, lebt, ruhe, update,
    spielt: (an) => (spielt = an),
    probe() {
      for (const s of [happen, tasse, teller, gurke, wagen, dose]) s.visible = true;
      for (const k of Object.values(katzen)) k.root.visible = true;
    },
    dispose() {},
  };
}

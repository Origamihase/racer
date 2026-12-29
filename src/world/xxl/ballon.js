// Der Heißluftballon in Warstein (kit/ballon.js), soweit er sich bewegt: Korb, Brenner und Hülle, der Pilot, seine Taschen, was man zum
// Taufen braucht, und die Ballons am Himmel. Alles steht im Rahmen der Wiese (Ursprung in der Mitte der Grundfläche auf dem Platz). Gespielt
// wird es von scenes/ballon.js, sonst steht der Ballon auf der Wiese, der Pilot heizt ab und zu nach und winkt dem Wagen.
//
// Bei Nacht leuchtet die Hülle von innen: Darüber liegt dann dieselbe Hülle, die von selbst leuchtet, so hell wie die Flamme.
import * as THREE from 'three';
import { sunUniforms } from '../../curve.js';
import { STREET } from '../kit/layout.js';
import { Bau, PAL, compose, mix } from '../kit/citycore.js';
import { AM_HIMMEL, BALLON_FARBEN as C, BRENNER, KORB, WIESE, brenner, flamme, himmelsBallon, huelle, huelleGlut, korb } from '../kit/ballon.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { koerper } from '../kit/figur.js';
import * as HA from '../kit/haltung.js';
import { clamp, inHuelle, lerp, ohneWurf } from '../../util.js';
import { umlandRaten } from './umland.js';

const B0 = WIESE.boden;
/** Die Kiste, auf der Mini Adam im Korb steht (im Rahmen des Korbs: Ursprung in der Mitte seines Bodens). */
export const KISTE = { x: 0.44, z: 0.3, w: 0.5, h: 0.45 };
/** Wo der Pilot steht: im Korb (in dessen Rahmen) und auf der Wiese neben ihm. */
export const PILOT_KORB = { x: -0.42, y: KORB.platte, z: -0.08, ry: 0.12 };
export const PILOT_WIESE = { x: 0.62, y: B0, z: 0.55, ry: 0.25 };
/** Die Taschen neben dem Korb: die richtige und die falsche. */
export const TASCHEN = { richtig: [0.1, B0, 1.42, 0.35], falsch: [0.78, B0, 1.5, -0.2] };
/** Der Eimer mit Wasser. */
export const EIMER = [2.35, B0, 0.35];

/** Eine Reisetasche: b breit, Ursprung in der Mitte ihres Bodens. */
function tasche({ F }, farbe, band) {
  const [w, h, d] = [0.46, 0.27, 0.24];
  F.rbox(0, 0, 0, w, h, d, 0.09, farbe, { seg: 5, bottom: true, prof: [[0.05, 0], [0, 0.05], [0.004, h * 0.6], [0.05, h]] });
  F.box(0, h - 0.004, 0, w - 0.14, 0.012, 0.03, C.metall, { skip: 'b' });
  for (const s of [-1, 1]) {
    // Gurte: bis zur Schulter der Tasche gerade, darüber liegen sie schräg an ihr an
    F.box(s * 0.13, 0.004, 0, 0.035, h * 0.6, d + 0.012, band, { skip: 'tb' });
    for (const v of [-1, 1]) {
      const [y0, y1, z0, z1] = [h * 0.6 + 0.004, h - 0.012, v * (d / 2 + 0.006), v * (d / 2 - 0.037)];
      F.quad([s * 0.13 - v * 0.0175, y0, z0], [s * 0.13 + v * 0.0175, y0, z0], [s * 0.13 + v * 0.0175, y1, z1], [s * 0.13 - v * 0.0175, y1, z1], band);
    }
    const p = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * Math.PI;
      return [-0.13 * Math.cos(a), h - 0.03 + 0.13 * Math.sin(a), s * (0.075 - 0.03 * Math.sin(a))];
    });
    for (let i = 0; i < 8; i++) {
      F.rod(p[i], p[i + 1], 0.011, band, { seg: 7, caps: true });
      if (i) F.ball(...p[i], 0.011, band, { ws: 7, hs: 5 });
    }
  }
}
const SACHEN = {
  richtig: (b) => tasche(b, C.marine, C.hell),
  falsch: (b) => tasche(b, C.rot, C.gelb),
  eimer({ F }) {
    F.lathe(0, 0, 0, [[0.1, 0], [0.135, 0.21], [0.142, 0.215], [0.142, 0.226], [0.13, 0.226]], C.metall, { seg: 26, top: false, bottom: true });
    F.lathe(0, 0, 0, [[0.13, 0.226], [0.097, 0.012]], mix(C.metall, C.schwarz, 0.3), { seg: 26, top: false });
    for (const y of [0.06, 0.15]) F.torus(0, y, 0, 0.1 + 0.035 * (y / 0.21), 0.004, C.metall, { seg: 26, tube: 5 });
  },
  buegel({ F }) {
    const p = Array.from({ length: 13 }, (_, i) => [0.138 * Math.cos((i / 12) * Math.PI), 0.15 * Math.sin((i / 12) * Math.PI), 0]);
    for (let i = 0; i < 12; i++) F.rod(p[i], p[i + 1], 0.005, C.schwarz, { seg: 6, caps: true });
  },
  wasser({ F }) {
    F.disc(0, 0, 0, 0.128, PAL.water, { up: true, seg: 26 });
  },
  // ein langes Feuerzeug, wie man es für den Brenner nimmt: der Griff im Ursprung, die Spitze zeigt nach oben
  feuerzeug({ F }) {
    F.rbox(0, -0.06, 0, 0.03, 0.12, 0.022, 0.01, C.rot, { seg: 3, bottom: true });
    F.rod([0, 0.05, 0], [0, 0.23, 0], 0.006, C.metall, { seg: 8, caps: true });
    F.box(0, 0.012, 0.012, 0.014, 0.03, 0.012, C.schwarz);
  },
  // ein Stück Wiese, frisch ausgestochen
  erde(b) {
    const { F } = b;
    F.ball(0, 0.012, 0, 0.082, C.erde, { ws: 16, hs: 8, sy: 0.45 });
    for (let i = 0; i < 7; i++) F.ball(0.06 * Math.sin(i * 2.4), -0.012 + 0.008 * (i % 2), 0.06 * Math.cos(i * 2.4), 0.026, i % 2 ? C.erde : mix(C.erde, C.dunkel, 0.4), { ws: 8, hs: 6 });
    for (let i = 0; i < 26; i++) {
      const [a, r] = [i * 2.4, 0.062 * Math.sqrt((i + 0.5) / 26)];
      F.rod([r * Math.sin(a), 0.035, r * Math.cos(a)], [1.55 * r * Math.sin(a), 0.1 + 0.03 * Math.sin(i * 3.1), 1.55 * r * Math.cos(a)], 0.008, i % 2 ? C.gras : C.grasDunkel, { seg: 4, r1: 0.001 });
    }
    for (const [x, z] of [[0.03, 0.03], [-0.035, 0.01]]) {
      F.rod([x, 0.04, z], [x, 0.115, z], 0.003, C.grasDunkel, { seg: 4 });
      for (let k = 0; k < 6; k++) F.ball(x + 0.013 * Math.sin(k * 1.05), 0.118, z + 0.013 * Math.cos(k * 1.05), 0.008, C.weiss, { ws: 6, hs: 4 });
      F.ball(x, 0.12, z, 0.008, C.gelb, { ws: 6, hs: 4 });
    }
  },
  // die Urkunde: ein Blatt mit Krone, Zeilen und Siegel, die Schrift schaut nach +z
  urkunde({ F }) {
    const [w, h] = [0.36, 0.27];
    F.box(0, -h / 2, 0, w, h, 0.004, C.weiss, { bottom: true });
    const V = 0.0024;
    for (const [x, y, bw, bh] of [[0, h / 2 - 0.02, w - 0.03, 0.005], [0, -h / 2 + 0.015, w - 0.03, 0.005], [-w / 2 + 0.017, -h / 2 + 0.015, 0.005, h - 0.03], [w / 2 - 0.017, -h / 2 + 0.015, 0.005, h - 0.03]]) F.box(x, y, V, bw, bh, 0.001, PAL.gold, { skip: 'k' });
    // Krone
    F.extrude([[-0.05, 0.035], [0.05, 0.035], [0.062, 0.092], [0.03, 0.066], [0, 0.102], [-0.03, 0.066], [-0.062, 0.092]], V, V + 0.0015, PAL.gold, { caps: 'f' });
    for (const [i, bw] of [0.2, 0.25, 0.23, 0.12].entries()) F.box(i === 3 ? -0.05 : 0, 0.008 - i * 0.027, V, bw, 0.007, 0.001, C.schwarz, { skip: 'k' });
    F.extrude(Array.from({ length: 20 }, (_, i) => [0.095 + 0.028 * Math.cos((i / 20) * Math.PI * 2) * (i % 2 ? 1 : 0.86), -0.078 + 0.028 * Math.sin((i / 20) * Math.PI * 2) * (i % 2 ? 1 : 0.86)]), V, V + 0.004, C.rot, { caps: 'f' });
    F.box(0, -h / 2, -0.0024, w, h, 0.0006, C.hell, { skip: 'f' });
  },
  handy({ F, L }) {
    F.rbox(0, -0.075, 0, 0.076, 0.15, 0.012, 0.005, C.schwarz, { seg: 2, bottom: true });
    F.box(0, -0.068, 0.0062, 0.066, 0.136, 0.0006, C.schwarz, { skip: 'k' });
    L.box(0, -0.066, 0.0068, 0.062, 0.132, 0.0004, mix(PAL.signBlue, C.weiss, 0.35), { skip: 'k', flat: true });
    F.box(-0.02, 0.045, -0.0075, 0.022, 0.022, 0.003, C.metall);
  },
};
export const TROPFEN = 26;
export const WOLKEN = 5;

/**
 * Baut alles in Teilen für die Wiese bei haus (plan.markt.huetten[0]): { group, fahrt – der Ballon (Rahmen des Korbs), stelle({ hoch, x, z,
 * neigt, rollt, schwingt }) – wo er gerade ist, heizt(k) – so stark brennt die Flamme, pilot – { fig, K, imKorb – dann fährt er mit,
 * wo({ x, y, z, ry }), steht() – stellt ihn dorthin, wo der Ballon jetzt ist, spiele(fn) – fn(h, t) stellt die Haltung }, sachen – { Name: Ding, tropfen: […], wolken: […], flaemmchen }, ruhe() – alles wie vor
 * dem Besuch, spielt(an), probe() – einmal alles zeigen, umland – was man von oben sieht (umland.js), nur beim Besuch da, update(t, u des Wagens), dispose }.
 */
export function* ballonRaten(kit, plan, kalender, grad) {
  const haus = plan.markt.huetten[0];
  const { core } = kit;
  const look = kleide('mann', 31, 17);
  for (const weg of ['tasche', 'umhaenge', 'rucksack', 'stock', 'schirm', 'telefon', 'gitarre', 'hund', 'rockLang', 'eng', 'schal', 'schuerze', 'brille', 'aermel', 'bauch']) delete look[weg];
  Object.assign(look, { oben: 'jacke', unten: 'hose', schuh: 'stiefel', haar: 'kurz', bart: 'voll', hut: 'schieber', statur: 1.05, gross: 1 });
  Object.assign(look.farben, { oben: mix(C.leder, C.dunkel, 0.25), zweit: C.hell, hose: mix(PAL.marine, PAL.steel, 0.22), schuh: C.dunkel, sohle: PAL.walnut, hut: mix(PAL.fir, PAL.stone, 0.35), haar: mix(PAL.granite, C.weiss, 0.35) });
  const fig = yield* einzelnerRaten(core, look);
  const teil = (name, fn, schatten = true) => {
    const b = new Bau({ fade: 1, low: 1 });
    fn(b);
    const g = compose(core, [{ g: b.done({}) }], { shadows: schatten });
    g.name = name;
    return g;
  };
  const T = {};
  for (const [n, fn] of [['korb', (b) => korb(b, { kiste: KISTE })], ['brenner', brenner], ['huelle', huelle]]) {
    T[n] = ohneWurf(() => teil(n, fn));
    yield;
  }
  const himmel = {};
  for (const n of Object.keys(AM_HIMMEL)) {
    himmel[n] = ohneWurf(() => {
      const g = new THREE.Group();
      g.name = 'Ballon am Himmel: ' + n;
      g.add(teil('Tag', himmelsBallon(n, false), false), teil('Nacht', himmelsBallon(n, true), false));
      return g;
    });
    yield;
  }
  const umland = yield* inHuelle(ohneWurf, umlandRaten(plan, kalender, core, grad));
  return ohneWurf(() => bauen(core, haus, look, fig, teil, T, himmel, umland));
}

function bauen(core, haus, look, fig, teil, T, himmel, umland) {
  const group = new THREE.Group();
  group.name = 'Der Heißluftballon';
  group.position.set(haus.x, STREET.top, haus.z);
  group.rotation.y = haus.ry;
  // (das Umland liegt im Rahmen des Orts)
  group.updateMatrix();
  umland.group.applyMatrix4(group.matrix.clone().invert());
  group.add(umland.group);
  const licht = core.F.basic({ vertexColors: true });

  // Der Ballon: Korb und Brenner starr, die Hülle schwingt ein wenig um das Gestell
  const fahrt = new THREE.Group();
  fahrt.name = 'Der Ballon';
  const schirm = new THREE.Group();
  schirm.position.y = BRENNER.gestell;
  const g = new THREE.Group();
  g.position.y = -BRENNER.gestell;
  const b = new Bau({ fade: 1, low: 1 });
  huelleGlut(b);
  const glut = new THREE.Mesh(b.done({}).light, licht);
  glut.name = 'Die leuchtende Hülle';
  g.add(T.huelle, glut);
  schirm.add(g);
  const f = new Bau({ fade: 1, low: 1 });
  flamme(f);
  const feuer = f.done({}).light;
  const flammen = [-0.19, 0.19].map((x) => {
    const o = new THREE.Mesh(feuer, core.glow);
    o.name = 'Flamme';
    o.position.set(x, BRENNER.gestell + 0.26, 0);
    return o;
  });
  fahrt.add(T.korb, T.brenner, schirm, ...flammen);

  const sachen = Object.fromEntries(Object.entries(SACHEN).map(([n, fn]) => [n, teil(n, fn)]));
  const { eimer, buegel, wasser } = sachen;
  eimer.add(buegel, wasser);
  buegel.position.y = 0.215;
  wasser.position.y = 0.19;
  const klein = (name, fn, n) => {
    const eins = teil(name, fn);
    return [eins, ...Array.from({ length: n - 1 }, () => eins.clone())];
  };
  sachen.tropfen = klein('Tropfen', ({ F }) => F.lathe(0, 0, 0, [[0, -0.03], [0.018, -0.018], [0.02, -0.006], [0.011, 0.02], [0, 0.045]], mix(PAL.water, C.weiss, 0.35), { seg: 9, crease: -1 }), TROPFEN);
  sachen.wolken = klein('Rauch', ({ F }) => {
    F.ball(0, 0, 0, 0.05, mix(C.metall, C.weiss, 0.45), { ws: 12, hs: 8 });
    F.ball(0.035, 0.018, 0.01, 0.034, mix(C.metall, C.weiss, 0.6), { ws: 10, hs: 7 });
    F.ball(-0.032, 0.012, -0.012, 0.03, mix(C.metall, C.weiss, 0.35), { ws: 10, hs: 7 });
  }, WOLKEN);
  const flaemmchen = (sachen.flaemmchen = new THREE.Mesh(feuer, core.glow));
  flaemmchen.name = 'Flämmchen';
  sachen.feuerzeug.add(flaemmchen);
  flaemmchen.position.y = 0.225;
  const lose = [sachen.richtig, sachen.falsch, eimer, sachen.feuerzeug, sachen.erde, sachen.urkunde, sachen.handy, ...sachen.tropfen, ...sachen.wolken];

  for (const [n, o] of Object.entries(himmel)) o.position.set(KORB.x + AM_HIMMEL[n].ort[0], B0 + AM_HIMMEL[n].ort[1], KORB.z + AM_HIMMEL[n].ort[2]);
  fig.name = 'Pilot';
  group.add(fahrt, fig, ...lose, ...Object.values(himmel));

  const h = HA.neueHaltung();
  const pilot = {
    fig, K: koerper(look), spiel: null, imKorb: true, ort: { ...PILOT_KORB },
    wo(ort) {
      Object.assign(pilot.ort, ort);
    },
    spiele: (fn) => (pilot.spiel = fn),
  };
  const M = new THREE.Matrix4();
  const stellePilot = () => {
    const { x, y, z, ry } = pilot.ort;
    fig.rotation.set(0, ry, 0);
    fig.position.set(x, y, z);
    if (!pilot.imKorb) return;
    fahrt.updateMatrix();
    fig.updateMatrix();
    M.multiplyMatrices(fahrt.matrix, fig.matrix).decompose(fig.position, fig.quaternion, fig.scale);
  };
  pilot.steht = stellePilot;

  let brennt = 0;
  const heizt = (k) => (brennt = k);
  const stelle = ({ hoch = 0, x = 0, z = 0, neigt = 0, rollt = 0, schwingt = [0, 0] } = {}) => {
    fahrt.position.set(KORB.x + x, B0 + hoch, KORB.z + z);
    fahrt.rotation.set(neigt, 0, rollt);
    schirm.rotation.set(schwingt[0], 0, schwingt[1]);
  };
  /** Flammen und Glut: flackern, solange es brennt; bei Nacht glimmt die Hülle auch dazwischen. */
  const leuchte = (t) => {
    const nacht = sunUniforms.uLampe.value;
    for (const [i, o] of flammen.entries()) {
      o.visible = brennt > 0.02;
      const w = 1 + 0.12 * Math.sin(t * 31 + i * 2) + 0.08 * Math.sin(t * 47 + i);
      o.scale.set(0.7 + 0.5 * brennt, Math.max(0.05, 1.05 * brennt * w), 0.7 + 0.5 * brennt);
    }
    glut.visible = nacht > 0.4;
    licht.color.setScalar(0.42 + 0.58 * brennt * (0.93 + 0.07 * Math.sin(t * 23)));
    for (const o of Object.values(himmel)) [o.children[0].visible, o.children[1].visible] = [nacht <= 0.4, nacht > 0.4];
  };

  let spielt = false;
  const ruhe = () => {
    spielt = false;
    umland.zeige(false);
    for (const o of lose) {
      o.visible = false;
      o.scale.setScalar(1);
      o.rotation.set(0, 0, 0);
      if (o.parent !== group) group.add(o);
    }
    for (const n of ['richtig', 'falsch']) {
      const [x, y, z, ry] = TASCHEN[n];
      sachen[n].position.set(x, y, z);
      sachen[n].rotation.set(0, ry, 0);
      sachen[n].visible = true;
    }
    eimer.position.set(...EIMER);
    eimer.visible = wasser.visible = true;
    buegel.rotation.set(-1.25, 0, 0);
    flaemmchen.visible = false;
    pilot.imKorb = true;
    pilot.wo(PILOT_KORB);
    pilot.spiele(null);
    stelle();
    heizt(0);
  };
  ruhe();

  const update = (t, u, nah = false) => {
    const weg = nah ? 0 : Math.abs(-haus.z - u);
    fig.visible = weg < 170;
    if (!spielt) for (const o of [sachen.richtig, sachen.falsch, eimer]) o.visible = weg < 60;
    // (sie treiben langsam dahin)
    for (const [n, o] of Object.entries(himmel)) {
      const { ort, takt, dreh = 0 } = AM_HIMMEL[n];
      if (!spielt) o.position.set(KORB.x + ort[0] + 1.2 * Math.sin(t * 0.05 + takt), B0 + ort[1] + 0.7 * Math.sin(t * 0.11 + takt * 2), KORB.z + ort[2]);
      o.rotation.y = dreh + 0.12 * Math.sin(t * 0.06 + takt);
    }
    if (!spielt) {
      // alle neun Sekunden heizt er nach, die Hülle bewegt sich im Wind
      const k = (t % 9) / 1.6;
      heizt(k < 1 ? Math.sin(k * Math.PI) ** 0.4 : 0);
      stelle({ schwingt: [0.012 * Math.sin(t * 0.7), 0.016 * Math.sin(t * 0.53 + 1)] });
    }
    leuchte(t);
    if (!fig.visible) return;
    stellePilot();
    HA.stehen(h, t, 9, { neugier: pilot.spiel ? 0.15 : 0.5 });
    if (pilot.spiel) pilot.spiel(h, t);
    else {
      const k = clamp(((t % 9) - 0) / 1.6, 0, 1);
      const zieht = Math.sin(k * Math.PI) > 0.05 ? 1 : 0;
      HA.hand(h, 1, -0.25, 0.8, 0.35, 0.6, 0.2, 0.6, zieht);
      HA.winken(h, t, -1, weg < 45 ? lerp(1, 0, clamp((weg - 30) / 15, 0, 1)) : 0, 9);
    }
    fig.userData.zeige(h, pilot.spiel ? 0 : Math.max(0, weg - 8), 0);
  };
  update(0, -1e4);
  return {
    group, fahrt, stelle, heizt, pilot, sachen, himmel, umland, ruhe, update, core,
    spielt: (an) => {
      spielt = an;
      umland.zeige(an);
    },
    /** Einmal alles auf einmal (für das Bild im Dunkeln, scenes/erlebnis.js). */
    probe() {
      for (const o of [...lose, flaemmchen, glut, ...flammen]) o.visible = true;
      for (const o of Object.values(himmel)) for (const c of o.children) c.visible = true;
      umland.zeige(true);
    },
    dispose() {
      licht.dispose();
      umland.dispose();
    },
  };
}

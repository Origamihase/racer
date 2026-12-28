// Der mechanische Bulle aus Fort Worth (world/xxl/bullenring.js) und was man dort auf dem Kopf trägt: Cowboyhüte und Luftballontiere.
//
// Maße in Metern. Der Bulle schaut nach +z, sein Ursprung ist der Drehpunkt in der Mitte des Rumpfs, unten sitzt er auf einer Säule
// (kit/bullenring.js). Er ist breiter als jedes Pferd: „richtig so ein breites Gefährt“ (youtu.be/oCXGwkaOkxw, 14:00). Hörner und
// Flecken sind wie bei den Rindern, die dort durch die Straße gehen (0:34).
import * as THREE from 'three';
import { FIGUR } from '../../curve.js';
import { clamp, lerp, smoothstep } from '../../util.js';
import { Bau, PAL, compose, mix } from './citycore.js';
import { LEDER, stern } from './bullenring.js';
import { haut, schlauch } from './schlauch.js';

const TAU = Math.PI * 2;
const FELL = mix(PAL.trunk, PAL.brick, 0.35);
const FLECK = PAL.birch;
const DUNKEL = PAL.timber;
const MAUL = mix(PAL.wall[2], PAL.birch, 0.35);
const DECKE = LEDER;

/** Wo man sitzt (über dem Drehpunkt, die Oberseite der Decke) und wo man sich festhält; der Kopf und wo auf ihm ein Hut liegt. */
export const SITZ = { y: 0.272, z: -0.08 };
export const HENKEL = [0, 0.35, 0.14];
export const KOPF = [0, 0.2, 0.55];
export const HUTPLATZ = [0, 0.19, -0.02];

/** Weiße Flecken auf dem Fell, dazwischen die Satteldecke. t: 0 hinten … 1 vorn, a: Winkel um ihn herum (0 oben). */
function fell(t, a) {
  if (t > 0.36 && t < 0.6 && Math.abs(a) < 1.35) return t < 0.385 || t > 0.575 || Math.abs(a) > 1.25 ? PAL.frame : DECKE;
  if (Math.abs(a) > 2.5) return FLECK;
  return Math.sin(t * 9.5 + 1.4 * Math.sin(a * 1.3 + 0.7)) + 0.75 * Math.sin(a * 2.1 + t * 5 + 1.2) > 0.92 ? FLECK : FELL;
}

function rumpf({ F }) {
  schlauch(F, [[0, 0.03, -0.6, 0.01, 0.01], [0, 0.03, -0.53, 0.2, 0.2], [0, 0.0, -0.3, 0.275, 0.262], [0, -0.01, -0.02, 0.285, 0.27], [0, 0.03, 0.24, 0.285, 0.28], [0, 0.1, 0.42, 0.21, 0.225], [0, 0.16, 0.55, 0.14, 0.15], [0, 0.17, 0.6, 0.02, 0.02]], fell, { ringe: 80, seg: 48 });
  // der Gurt mit dem Griff: Mehr zum Festhalten gibt es nicht (12:52)
  const gurt = Array.from({ length: 25 }, (_, i) => (i / 24) * TAU);
  for (let i = 0; i < 24; i++) {
    const p = (a) => [Math.sin(a) * 0.294, 0.012 + Math.cos(a) * 0.284, 0.14];
    F.rod(p(gurt[i]), p(gurt[i + 1]), 0.015, DUNKEL, { seg: 6 });
  }
  const [, hy, hz] = HENKEL;
  schlauch(F, [[-0.1, 0.27, hz, 0.018, 0.018], [-0.085, hy - 0.012, hz, 0.018, 0.018], [0, hy + 0.004, hz, 0.02, 0.02], [0.085, hy - 0.012, hz, 0.018, 0.018], [0.1, 0.27, hz, 0.018, 0.018]], () => DUNKEL, { ringe: 14, seg: 8 });
  // Stummel statt Beinen
  for (const s of [-1, 1]) for (const z of [-0.34, 0.24]) F.ball(s * 0.19, -0.17, z, 0.1, z > 0 ? FELL : FLECK, { ws: 14, hs: 10, sy: 1.15 });
}

function kopf({ F, G }) {
  schlauch(F, [[0, 0.02, -0.14, 0.02, 0.02], [0, 0.04, -0.08, 0.14, 0.14], [0, 0.04, 0.03, 0.168, 0.158], [0, -0.02, 0.14, 0.135, 0.13], [0, -0.075, 0.24, 0.12, 0.1], [0, -0.09, 0.31, 0.1, 0.078], [0, -0.09, 0.345, 0.01, 0.01]], (t, a) => (t > 0.72 ? MAUL : Math.abs(a) < 0.42 && t > 0.2 ? FLECK : FELL), { ringe: 30, seg: 28 });
  for (const s of [-1, 1]) {
    F.ball(s * 0.046, -0.068, 0.326, 0.018, DUNKEL, { ws: 10, hs: 7, sx: 0.8, sz: 0.6 });
    // Ohren hängen unter den Hörnern
    F.bau.xf([s * 0.2, 0.055, -0.045], [0, 0, s * -0.42], 1, () => {
      F.ball(0, 0, 0, 0.062, FELL, { ws: 14, hs: 9, sx: 1.35, sy: 0.55, sz: 0.42 });
      F.ball(s * 0.008, -0.004, 0.012, 0.045, MAUL, { ws: 12, hs: 8, sx: 1.3, sy: 0.5, sz: 0.42 });
    });
    schlauch(F, [[s * 0.09, 0.135, -0.05, 0.046, 0.046], [s * 0.23, 0.175, -0.05, 0.043, 0.043], [s * 0.37, 0.185, -0.03, 0.034, 0.034], [s * 0.48, 0.25, -0.01, 0.022, 0.022], [s * 0.525, 0.35, 0, 0.004, 0.004]], (t) => (t > 0.8 ? DUNKEL : PAL.birch), { ringe: 18, seg: 12 });
  }
  // ein Schopf zwischen den Hörnern
  for (let i = 0; i < 7; i++) F.ball((i - 3) * 0.026, 0.187 - 0.004 * (i - 3) ** 2, 0.035 + 0.012 * Math.cos(i * 2), 0.034, FLECK, { ws: 10, hs: 7, sz: 1.5, laub: false });
  // der Ring in der Nase
  F.bau.xf([0, -0.138, 0.325], [Math.PI / 2 + 0.35, 0, 0], 1, () => G.torus(0, 0, 0, 0.04, 0.0085, PAL.brass, { seg: 20, tube: 7 }));
}

const AUGE = [0.086, 0.09, 0.15];
/** An die Stelle eines Auges, so gedreht wie dort der Kopf. */
const amAuge = (b, s, fn) => b.xf([s * AUGE[0], AUGE[1], AUGE[2]], [-0.3, s * 0.5, 0], 1, fn);
function augen({ F }) {
  for (const s of [-1, 1]) {
    amAuge(F.bau, s, () => {
      F.ball(0, 0, 0, 0.05, PAL.frame, { ws: 20, hs: 14, sz: 0.6 });
      F.ball(-s * 0.002, -0.006, 0.0165, 0.029, PAL.ink, { ws: 16, hs: 11, sz: 0.52 });
      F.ball(-s * 0.002 + 0.01, 0.004, 0.0305, 0.0085, PAL.frame, { ws: 9, hs: 7, sz: 0.5 });
    });
  }
}
/** Ein Lid: die obere Hälfte einer Kugel um das Auge, nach vorn gekippt schließt es sich. */
const lid = ({ F }) => F.ball(0, 0, 0, 0.053, FELL, { ws: 20, hs: 8, sz: 0.66, lat: [0, Math.PI / 2], bottom: true });

function schwanz({ F }) {
  schlauch(F, [[0, 0, 0.03, 0.026, 0.026], [0, 0.01, -0.07, 0.024, 0.024], [0, -0.1, -0.14, 0.02, 0.02], [0, -0.26, -0.14, 0.017, 0.017], [0, -0.34, -0.12, 0.016, 0.016]], () => FELL, { ringe: 14, seg: 9 });
  for (let i = 0; i < 6; i++) F.ball(0.018 * Math.sin(i * 1.9), -0.36 - 0.012 * i, -0.118 + 0.012 * Math.cos(i * 1.9), 0.026, DUNKEL, { ws: 9, hs: 7, sy: 1.6, laub: false });
}

/** Ein Baustein aus einem Bau, mit weichem Plüschlicht wie die Figuren. */
function teil(core, fn, name) {
  const b = new Bau({ fade: 1, low: 1 });
  b.organisch(() => fn(b), FIGUR);
  const g = compose(core, [{ g: b.done({}) }]);
  g.name = name;
  return g;
}

/**
 * Der Bulle: { root – dreht sich um die Säule, leib – nickt und kippt, kopf, stelle({ dreht, nickt, kippt, hoch, schau: [quer, hoch], zu –
 * Lider 0 … 1, schwanz }) }.
 */
export function baueBulle(core) {
  const root = new THREE.Group();
  root.name = 'Bulle';
  const leib = new THREE.Group();
  leib.rotation.order = 'YXZ';
  root.add(leib);
  const k = new THREE.Group();
  k.rotation.order = 'YXZ';
  k.position.set(...KOPF);
  k.add(teil(core, kopf, 'Kopf'), teil(core, augen, 'Augen'));
  const lider = [-1, 1].map((s) => {
    const o = new THREE.Group();
    o.position.set(s * AUGE[0], AUGE[1], AUGE[2]);
    o.rotation.set(-0.3, s * 0.5, 0);
    const l = teil(core, lid, 'Lid');
    o.add(l);
    k.add(o);
    return l;
  });
  const rute = teil(core, schwanz, 'Schwanz');
  rute.position.set(0, 0.14, -0.54);
  leib.add(teil(core, rumpf, 'Rumpf'), k, rute);
  return {
    root, leib, kopf: k,
    stelle({ dreht = 0, nickt = 0, kippt = 0, hoch = 0, schau = [0, 0], zu = 0.3, schwanz: s = 0 } = {}) {
      root.rotation.y = dreht;
      leib.rotation.set(nickt, 0, kippt);
      leib.position.y = hoch;
      k.rotation.set(clamp(-schau[1], -0.5, 0.5), clamp(schau[0], -0.7, 0.7), 0);
      for (const l of lider) l.rotation.x = lerp(-0.75, 0.75, zu);
      rute.rotation.set(-0.25 * Math.abs(s), 0, 0.7 * s);
    },
  };
}

// --- Hüte ---------------------------------------------------------------------------------------------------------------------
/** Die Öffnung eines Huts: halbe Breite und Tiefe. Der Ursprung liegt in ihrer Mitte, dort endet die Krempe. */
export const HUT = { x: 0.2, z: 0.208, hoch: 0.2 };
/**
 * Ein Cowboyhut: Krempe an den Seiten hochgebogen, vorn und hinten tiefer, oben eine Kerbe. X: { krone, krempe – Farbe oder fn(k, seg),
 * band, sterne }.
 */
function cowboyhut(X) {
  return ({ F }) => {
    const seg = 48;
    const [rx, rz, hoch] = [HUT.x, HUT.z, HUT.hoch];
    const ringe = [];
    const art = [];
    const ring = (fn, was) => {
      ringe.push(Array.from({ length: seg }, (_, k) => {
        const a = (k / seg) * TAU;
        return new THREE.Vector3(...fn(Math.sin(a), -Math.cos(a)));
      }));
      art.push(was);
    };
    // Krempe: r 0 innen … 1 außen, an den Seiten (|x| groß) biegt sie sich hoch
    const krempe = (r, dick) => (x, z) => {
      const auf = 0.115 * x * x * r ** 1.6 - 0.025 * z * z * r ** 1.5;
      return [x * (rx + 0.165 * r), auf + dick, z * (rz + 0.15 * r)];
    };
    for (const r of [0, 0.35, 0.7, 1]) ring(krempe(r, -0.006), 'krempe');
    for (const r of [1, 0.7, 0.35, 0.02]) ring(krempe(r, 0.006), 'krempe');
    // Krone: unten senkrecht, oben etwas schmaler, die Spitze vorn eingedrückt
    const krone = (h, q) => (x, z) => {
      const vorn = Math.max(0, z);
      return [x * rx * q * (1 - 0.22 * vorn * h * h), 0.006 + hoch * h, z * rz * q];
    };
    ring(krone(0.05, 1), 'band');
    ring(krone(0.2, 0.99), 'krone');
    for (const [h, q] of [[0.45, 0.965], [0.7, 0.93], [0.88, 0.87], [0.97, 0.76]]) ring(krone(h, q), 'krone');
    // oben die Kerbe von vorn nach hinten
    for (const q of [0.56, 0.36, 0.18, 0.02]) ring((x, z) => [x * rx * q, 0.006 + hoch * (1 - 0.3 * Math.exp(-(((x * rx * q) / 0.05) ** 2)) * (1 - 0.35 * (z * q) ** 2)), z * rz * q], 'krone');
    haut(F, ringe, (i, k) => {
      const was = art[i];
      if (was === 'krempe' && art[i + 1] === 'krempe') return typeof X.krempe === 'function' ? X.krempe(k, seg) : X.krempe;
      return was === 'band' || was === 'krempe' ? X.band : X.krone;
    });
    if (X.sterne) {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        const h = 0.56;
        const quer = 0.955 * (1 - 0.22 * Math.max(0, Math.cos(a)) * h * h);
        F.bau.xf([Math.sin(a) * rx * quer, 0.006 + hoch * h, Math.cos(a) * rz * 0.955], [-0.16, Math.atan2(Math.sin(a) / rx, Math.cos(a) / rz), 0], 1, () => F.extrude(stern(0.036), -0.004, 0.0035, PAL.frame, { caps: 'f' }));
      }
    }
  };
}

/** Ein Hund aus Luftballons auf einem Ring für den Kopf, alles aus einem langen Ballon. */
function ballontier(col, knoten) {
  return ({ G }) => {
    const wurst = (p, q, r) => {
      const m = p.map((v, i) => (v + q[i]) / 2);
      const an = (k, s) => p.map((v, i) => v + (q[i] - v) * k).concat(r * s, r * s);
      schlauch(G, [an(0, 0.25), an(0.12, 0.85), [...m, r, r], an(0.88, 0.85), an(1, 0.25)], () => col, { ringe: 10, seg: 12 });
    };
    const n = 6;
    for (let i = 0; i < n; i++) {
      const p = (k) => [Math.sin((k / n) * TAU) * (HUT.x + 0.02), 0.035, Math.cos((k / n) * TAU) * (HUT.z + 0.02)];
      wurst(p(i), p(i + 1), 0.036);
    }
    // Rumpf, vier Beine, Hals, Schnauze, Ohren, Schwanz (er schaut zur Seite, damit man ihn erkennt)
    const y = 0.22;
    wurst([-0.12, y, 0], [0.1, y, 0], 0.045);
    for (const x of [-0.125, 0.1]) for (const s of [-1, 1]) wurst([x, y - 0.01, s * 0.012], [x + 0.01, y - 0.155, s * 0.052], 0.034);
    wurst([0.11, y, 0], [0.15, y + 0.115, 0], 0.034);
    wurst([0.15, y + 0.12, 0], [0.27, y + 0.105, 0], 0.036);
    for (const s of [-1, 1]) wurst([0.15, y + 0.125, s * 0.01], [0.1, y + 0.215, s * 0.06], 0.03);
    wurst([-0.13, y + 0.01, 0], [-0.2, y + 0.15, 0], 0.026);
    G.ball(-0.205, y + 0.165, 0, 0.014, knoten, { ws: 10, hs: 7 });
  };
}

const STREIFEN = (k, seg) => (Math.floor((k / seg) * 24) % 2 ? PAL.frame : LEDER);
const AMERIKA = cowboyhut({ krone: PAL.marine, krempe: STREIFEN, band: LEDER, sterne: true });
/** Die Hüte: Name → Baustein. amerika: „Too much America?“ (6:47), nachschub: noch so einer im Laden, neutral: 6:36, ballon: 14:17. */
const HUETE = {
  amerika: AMERIKA,
  nachschub: AMERIKA,
  neutral: cowboyhut({ krone: mix(PAL.birch, PAL.trunk, 0.35), krempe: mix(PAL.birch, PAL.trunk, 0.4), band: PAL.timber }),
  ballon: ballontier(PAL.signYellow, PAL.orange),
  cowboy: cowboyhut({ krone: PAL.timber, krempe: mix(PAL.timber, PAL.trunk, 0.3), band: PAL.birch }),
  cowboyBallon: ballontier(PAL.skyTop, PAL.marine),
};
export const HUTNAMEN = Object.keys(HUETE);
export const baueHut = (core, name) => {
  const g = teil(core, HUETE[name], 'Hut ' + name);
  g.rotation.order = 'YXZ';
  return g;
};

/** Der Ritt zur Zeit t (s), k: wie wild (0 … 1). Kein Schwung ist wie der andere, aber jeder Ritt ist derselbe. */
export function ritt(t, k) {
  const an = smoothstep(0, 0.8, t) * k;
  return {
    dreht: an * (1.15 * Math.sin(2.3 * t) + 0.6 * Math.sin(3.7 * t + 0.4)),
    nickt: an * (0.4 * Math.sin(6.1 * t) + 0.08 * Math.sin(11.3 * t)),
    kippt: an * 0.2 * Math.sin(4.7 * t + 1),
    hoch: an * 0.07 * Math.abs(Math.sin(6.1 * t + 0.6)),
    schwanz: Math.sin(7.3 * t) * (0.25 + 0.75 * an),
  };
}

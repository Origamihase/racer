// Die Massagemaschine in San Francisco (kit/wassermassage.js), soweit sie sich bewegt: der Deckel mit der Folie, der Bogen mit den
// Düsen und dem Wasser, die Mitarbeiterin am Pult und davor der Gully. Alles steht im Rahmen des Stands (Ursprung in der Mitte
// der Grundfläche auf dem Platz). Gespielt wird es von scenes/massage.js, sonst steht der Deckel offen und sie wartet.
//
// Das Wasser ist dasselbe wie in den Brunnen (citycore.js Part.jet). Die Folie ist ein Netz, das in jedem Bild neu gerechnet wird:
// Sie liegt über Mini Adams Rücken und Füßen, und wo der Strahl trifft, gibt sie nach.
import * as THREE from 'three';
import { STREET } from '../kit/layout.js';
import { Bau, PAL, compose, textPanel } from '../kit/citycore.js';
import { DOPPELT, MASSAGE as M, MASSAGE_FARBEN as C, PULT, STRAHLEN, deckel, duesenbogen, gischt, spritzer, strahl } from '../kit/wassermassage.js';
import { einzelnerRaten } from '../kit/leben.js';
import { kleide } from '../kit/garderobe.js';
import { koerper } from '../kit/figur.js';
import * as HA from '../kit/haltung.js';
import { formWert } from '../../curve.js';
import { css } from '../../models/piktogramme.js';
import { SCHRIFTEN, setze } from '../../schriftsatz.js';
import { clamp, ohneWurf, smoothstep } from '../../util.js';
import { folge } from '../../zufall.js';

/** Wo Mini Adam liegt: Füße (x), so hoch liegt seine Mitte über der Liege, und so weit hebt er die Brust (rad). */
export const LIEGT = { x: M.x0 + 0.45, y: 0.19, brust: 0.08 };
/** So weit steht der Deckel offen (rad), wenn keiner darin liegt. */
const OFFEN = 1.2;
/** Wo die Mitarbeiterin wartet, und wo sie steht, solange die Maschine läuft. */
const WARTET = { x: 1.3, z: 0.62, ry: -0.35 };
export const AM_PULT = { x: PULT.x, z: PULT.z - 0.34, ry: 0 };
/** Der Gully vor dem Stand: x, z und Radius. */
export const GULLY = { x: -1.75, z: 2.95, r: 0.3 };

// Mini Adam von hinten: Höhe an seinem Körper, halbe Breite, so hoch ist der Rücken über der Liege (gemessen an models/miniAdam.js)
const RUECKEN = [[-0.11, 0.1, 0], [-0.03, 0.17, 0.26], [0.03, 0.185, 0.285], [0.12, 0.18, 0.28], [0.18, 0.18, 0.285], [0.24, 0.195, 0.325], [0.32, 0.215, 0.352], [0.4, 0.22, 0.356], [0.5, 0.245, 0.352]];
const NX = 76;
const NZ = 40;

function umriss(y) {
  let i = 0;
  while (i < RUECKEN.length - 2 && RUECKEN[i + 1][0] < y) i++;
  const [a, b] = [RUECKEN[i], RUECKEN[i + 1]];
  const k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/**
 * Wie hoch die Folie über der Liege ist. x: längs (Rahmen des Stands), z: ab der Mitte der Liege. p: { da – 0 leer … 1 liegt jemand
 * darunter, t, boegen – [[x, wie stark 0 … 1]], kitzelt – 0 … 1: Die Füße strampeln }.
 */
export function folieHoch(x, z, { da, t, boegen, kitzelt = 0 }) {
  const y = LIEGT.x - x;
  const [halb, hoch] = umriss(y);
  const q = Math.abs(z) / halb;
  let h = (hoch + 0.038 + Math.max(0, y) * LIEGT.brust) * (1 - smoothstep(0.74, 1.34, q));
  // zwei Beine: Dazwischen hängt die Folie nur wenig durch, sonst verschwände das Wasser aus der Mitte hinter dem vorderen Bein
  if (y < 0.2) h *= 1 - 0.09 * Math.exp(-((z / 0.04) ** 2)) * (1 - smoothstep(0.12, 0.2, y));
  // die Fersen stehen hoch
  h += 0.05 * Math.exp(-(((y - 0.01) / 0.045) ** 2) - ((Math.abs(z) - 0.085) / 0.05) ** 2);
  if (y < 0.14) h *= 1 + kitzelt * (0.14 + 0.17 * Math.sin(t * 25 + (z > 0 ? 0 : 2.2))) * (1 - smoothstep(0.02, 0.14, y));
  h *= da;
  let druck = 0;
  for (const [bx, k] of boegen) {
    const d = x - bx;
    const mitte = 1 - smoothstep(0.5, 1.1, Math.abs(z) / (M.b / 2 - 0.08));
    druck += k * mitte * (0.024 * Math.exp(-((d / 0.05) ** 2)) * (0.8 + 0.2 * Math.sin(t * 31 + z * 40)) + 0.0075 * Math.sin(d * 70 - t * 30 * Math.sign(d)) * Math.exp(-Math.abs(d) * 9));
  }
  return Math.max(0.002, h - Math.min(0.02, druck)) + 0.007;
}

/** Die Folie: oben und unten je ein Netz (n Ecken), denn das Material des Baukastens zeigt nur die Vorderseite. */
function folienNetz(material) {
  const n = (NX + 1) * (NZ + 1);
  const g = new THREE.BufferGeometry();
  const P = new Float32Array(n * 6);
  const F = new Float32Array(n * 6);
  const idx = [];
  const ton = new THREE.Color(C.folie).toArray();
  const [l, b] = [M.x1 - M.x0 - 0.07, M.b - 0.05];
  for (let i = 0; i <= NX; i++) {
    for (let k = 0; k <= NZ; k++) {
      const o = i * (NZ + 1) + k;
      P[o * 3] = M.x0 + 0.02 + (i / NX) * l;
      P[o * 3 + 2] = (k / NZ - 0.5) * b;
      if (i < NX && k < NZ) {
        const [a, c, d, e] = [o, o + 1, o + NZ + 2, o + NZ + 1];
        idx.push(a, c, d, a, d, e, n + a, n + d, n + c, n + a, n + e, n + d);
      }
    }
  }
  P.copyWithin(n * 3, 0, n * 3);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(F, 3).setUsage(THREE.DynamicDrawUsage));
  // (weich wie Stoff, curve.js WEICH)
  g.setAttribute('cwForm', new THREE.BufferAttribute(new Float32Array(n * 2).fill(formWert(null, 1)), 1));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3((M.x0 + M.x1) / 2, 0.2, 0), 1.2);
  const netz = new THREE.Mesh(g, material);
  netz.name = 'Folie';
  netz.position.z = M.b / 2;
  // (Schatten nimmt sie keine an: Am Fuß der steilen Hänge werden daraus Zacken. Dafür ist sie unten in den Falten dunkler)
  netz.receiveShadow = false;
  /** p: folieHoch. */
  netz.userData.stelle = (p) => {
    for (let o = 0; o < n; o++) {
      const h = folieHoch(P[o * 3], P[o * 3 + 2], p);
      P[o * 3 + 1] = P[(n + o) * 3 + 1] = h;
      const hell = 0.62 + 0.38 * smoothstep(0, 0.24, h);
      for (let k = 0; k < 3; k++) F[o * 3 + k] = F[(n + o) * 3 + k] = hell * ton[k];
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    g.computeVertexNormals();
  };
  /** So hoch liegt sie gerade bei x, z (wie bei folieHoch, aber zwischen den Ecken des Netzes gerade, wie man es sieht). */
  netz.userData.hoch = (x, z) => {
    const [i, k] = [clamp(((x - M.x0 - 0.02) / l) * NX, 0, NX - 1e-6), clamp((z / b + 0.5) * NZ, 0, NZ - 1e-6)];
    const o = Math.floor(i) * (NZ + 1) + Math.floor(k);
    const [u, v] = [i % 1, k % 1];
    const y = (q) => P[(o + q) * 3 + 1];
    const [a, d] = [y(0), y(NZ + 2)];
    return (1 - Math.max(u, v)) * a + Math.min(u, v) * d + (u > v ? (u - v) * y(NZ + 1) : (v - u) * y(1));
  };
  return netz;
}

const OBEN = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3();
/**
 * Das Wasser eines Bogens (Ursprung auf der Liege unter seiner Mitte). userData.trifft(x des Bogens, hoch – so hoch liegt die Folie bei x, z):
 * Jeder Strahl endet genau dort, wo er auf die Folie trifft, und spritzt von ihr weg.
 */
function wasser(teil, stark, keim) {
  const alle = new THREE.Group();
  alle.name = stark ? 'Wasser stark' : 'Wasser';
  // (alle Strahlen teilen sich ihre Netze)
  const muster = teil('Strahl', (b) => strahl(b, stark));
  const ring = teil('Gischt', (b) => gischt(b, stark));
  const [flach, steil] = [false, true].map((schraeg) => teil('Spritzer', (b) => spritzer(b, stark, schraeg, folge(keim))));
  // (stark: zwei aus jeder Düse, seit: so weit neben ihr. Der Rücken fällt dort verschieden steil ab, also hat jeder seine eigene Länge)
  const duesen = STRAHLEN.filter((_, k) => stark || k % 2 === 0).flatMap(({ von, hin }, k) => (stark ? [-DOPPELT, DOPPELT] : [0]).map((seit, i) => {
    const neu = (g) => (k || i ? g.clone() : g);
    const am = { von, hin, seit, strahl: neu(muster), ring: neu(ring), spritzt: i ? null : (Math.abs(von[1]) > 0.05 ? steil : flach).clone() };
    am.strahl.quaternion.setFromUnitVectors(OBEN, V.set(0, -hin[0], -hin[1]));
    alle.add(am.strahl, am.ring);
    if (am.spritzt) alle.add(am.spritzt);
    return am;
  }));
  alle.userData.trifft = (bogen, hoch) => {
    for (const { von, hin, seit, strahl: s, ring: r, spritzt } of duesen) {
      const x = bogen + seit;
      const drueber = (l) => von[0] + hin[0] * l - hoch(x, von[1] + hin[1] * l);
      // erst in Schritten bis unter die Folie, dann genau
      let [a, b] = [0, 0.02];
      while (b < 0.8 && drueber(b) > 0) [a, b] = [b, b + 0.02];
      for (let i = 0; i < 8; i++) {
        const mitte = (a + b) / 2;
        if (drueber(mitte) > 0) a = mitte;
        else b = mitte;
      }
      const [y, z] = [von[0] + hin[0] * a, von[1] + hin[1] * a];
      s.position.set(seit, y, z);
      s.scale.y = Math.max(0.01, a);
      const d = 0.02;
      const h = (dx, dz) => hoch(x + dx, z + dz);
      r.position.set(seit, y, z);
      r.quaternion.setFromUnitVectors(OBEN, V.set(h(-d, 0) - h(d, 0), 2 * d, h(0, -d) - h(0, d)).normalize());
      if (!spritzt) continue;
      spritzt.position.set(seit, y, z);
      // (die Tropfen fliegen den Hang hinunter, auch den daneben; oben auf dem Rücken ist keiner, dort nach außen)
      const e = 0.09;
      spritzt.rotation.y = Math.atan2(h(-e, 0) - h(e, 0), h(0, -e) - h(0, e) + 0.03 * Math.sign(z || 1));
    }
  };
  return alle;
}

/** Die Preistafel an der Rückwand. */
function preise(ctx, w, h) {
  ctx.fillStyle = css(C.hell);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = css(C.tief);
  ctx.fillRect(0, 0, w, h * 0.27);
  const zeile = (text, y, hh, farbe, schrift = SCHRIFTEN.fett) => setze(ctx, text, [w * 0.06, y * h, w * 0.88, hh * h], { schrift, farbe: css(farbe), max: hh * h });
  zeile('WATER MASSAGE', 0.05, 0.17, C.hell);
  zeile('10 MIN   $30', 0.33, 0.2, C.tief);
  zeile('20 MIN   $40', 0.55, 0.2, C.tief);
  zeile('STAY DRESSED. STAY DRY.', 0.81, 0.12, C.rot, SCHRIFTEN.klar);
}

/**
 * Baut alles in Teilen für den Stand bei haus (plan.markt.huetten[0]): { group, sie – die Mitarbeiterin: { fig, K, spiele(fn) – fn(h, t)
 * stellt ihre Haltung, null: wie sonst }, maschine(p) – stellt sie: { zu 0 … 1, da, t, boegen: [[x, Stärke 0 … 1]], kitzelt, rot – das andere
 * Gerät }, update(t, u des Wagens), dispose }.
 */
export function* wassermassageRaten(kit, haus, grad) {
  const { core } = kit;
  const look = kleide('frau', 19, Math.max(16, grad));
  for (const weg of ['tasche', 'stock', 'schirm', 'telefon', 'gitarre', 'hund']) delete look[weg];
  const fig = yield* einzelnerRaten(core, look);
  return ohneWurf(() => bauen(core, haus, look, fig));
}

function bauen(core, haus, look, fig) {
  const teil = (name, fn) => {
    const b = new Bau({ fade: 1, low: 1 });
    fn(b);
    const g = compose(core, [{ g: b.done({}) }]);
    g.name = name;
    return g;
  };
  const group = new THREE.Group();
  group.name = 'Die Wassermassage';
  group.position.set(haus.x, STREET.top, haus.z);
  group.rotation.y = haus.ry;

  const haube = new THREE.Group();
  haube.name = 'Deckel';
  haube.position.set(0, M.liege, M.z - M.b / 2);
  const deckelBlau = teil('Deckel blau', (b) => deckel(b, C.blau));
  const deckelRot = teil('Deckel rot', (b) => deckel(b, C.rot));
  const folie = folienNetz(core.matte);
  haube.add(deckelBlau, deckelRot, folie);
  const boegen = [0, 1].map((i) => {
    const g = new THREE.Group();
    g.name = 'Düsen';
    g.position.z = M.b / 2;
    const [sanft, stark] = [wasser(teil, false, 7 + i), wasser(teil, true, 17 + i)];
    g.add(teil('Bogen', (b) => duesenbogen(b, i ? C.rot : C.blau)), sanft, stark);
    haube.add(g);
    return { g, sanft, stark };
  });
  const tafel = textPanel(core, 'wassermassage', 1.5, 0.94, 768, preise);
  tafel.position.set(-1.35, 1.75, -M.d / 2 + 0.115);
  const gully = teil('Gully', (b) => {
    const { F } = b;
    F.cyl(GULLY.x, 0.002, GULLY.z, GULLY.r, GULLY.r, 0.012, mix2(PAL.darkMetal), { seg: 26 });
    F.disc(GULLY.x, 0.0165, GULLY.z, GULLY.r - 0.05, PAL.ink, { seg: 24, up: true });
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.07;
      F.box(GULLY.x + x, 0.012, GULLY.z, 0.03, 0.012, 2 * Math.sqrt((GULLY.r - 0.03) ** 2 - x * x), PAL.darkMetal, { skip: 'b' });
    }
    F.box(GULLY.x, 0.012, GULLY.z, 2 * GULLY.r - 0.06, 0.013, 0.035, PAL.darkMetal, { skip: 'b' });
  });
  fig.name = 'Mitarbeiterin';
  group.add(haube, tafel, gully, fig);

  const h = HA.neueHaltung();
  const sie = {
    fig, K: koerper(look), spiel: null,
    /** Sie steht bei { x, z, ry }, null: vor der Maschine und wartet. */
    wo(ort) {
      const { x, z, ry } = ort ?? WARTET;
      fig.position.set(x, M.boden, z);
      fig.rotation.y = ry;
    },
    spiele(fn) {
      sie.spiel = fn;
    },
  };
  const maschine = ({ zu, da, t, boegen: B, kitzelt = 0, rot = false }) => {
    haube.rotation.x = -OFFEN * (1 - zu);
    const lage = { da: da * smoothstep(0.55, 1, zu), t, boegen: B, kitzelt };
    folie.userData.stelle(lage);
    deckelBlau.visible = !rot;
    deckelRot.visible = rot;
    for (const [i, { g, sanft, stark }] of boegen.entries()) {
      const b = B[i];
      g.visible = !!b || i === 0;
      g.position.x = b ? b[0] : M.x1 - 0.16;
      sanft.visible = !!b && b[1] > 0 && b[1] < 0.75;
      stark.visible = !!b && b[1] >= 0.75;
      for (const w of [sanft, stark]) if (w.visible) w.userData.trifft(g.position.x, folie.userData.hoch);
    }
  };
  /** Alles auf einmal zeigen (scenes/erlebnis.js probe). */
  const probe = () => {
    for (const { g, sanft, stark } of boegen) g.visible = sanft.visible = stark.visible = true;
    deckelBlau.visible = deckelRot.visible = true;
  };
  const ruhe = () => maschine({ zu: 0, da: 0, t: 0, boegen: [] });
  ruhe();
  sie.wo(null);
  const update = (t, u, nah = false) => {
    const weg = nah ? 0 : Math.abs(-haus.z - u);
    fig.visible = weg < 170;
    if (!fig.visible) return;
    HA.stehen(h, t, 5, { neugier: 0.35 });
    sie.spiel?.(h, t);
    fig.userData.zeige(h, sie.spiel ? 0 : Math.max(0, weg - 8), 0);
  };
  update(0, -1e4);
  return { group, haus, sie, maschine, ruhe, probe, update, dispose: () => folie.geometry.dispose() };
}
const mix2 = (c) => new THREE.Color(c).multiplyScalar(0.8).getHex();

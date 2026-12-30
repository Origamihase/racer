// Brücken der XXL-Welt: wo die Karte den Weg über einen Fluss oder See führt (map/crossings.js sectionWater), fährt
// der Wagen über eine Brücke – Fluss, Ufer und Brücke stehen an der Stelle, die bridgeplan.js festlegt. Die Straße
// selbst bleibt, wie Road (Autobahn) und roadkit (alles andere) sie bauen; die Brücke ist alles darunter und daneben:
// Kappen aus Beton mit Geländer statt der Bankette, die Ansichtsfläche des Überbaus, seine Untersicht, Widerlager mit
// Flügelwänden, Pfeiler im Wasser, davor und dahinter die Böschungen des Damms durch die Aue (bridgeplan.js). Dazu das
// Wasser, die Böschungen und die Aue bis in den Dunst und ein Loch im Boden der Welt darüber (ground.js setHoles).
//
// Jede Brücke hängt in der Spur ihres Rahmens (frames.js) bei z = −sc und hat nur kleine Koordinaten. Ihr Wasser
// reicht quer weit über die Straße hinaus (BRIDGE.reach); liegt dort eine andere Straße der Welt (ein Abzweig, die
// verlassene Autobahn, der weitere Weg), endet es je Seite vorher (update: an den Stützstellen der Wasserflächen,
// davor läuft das Bett rund zu wie das Ende eines Altarms). Über Wasser liegt so nur, was in der Karte eine Brücke hat.
import * as THREE from 'three';
import { W } from '../../curve.js';
import { ROAD } from '../../textures.js';
import { hashString, ohneWurf } from '../../util.js';
import { BRIDGE } from '../../map/crossings.js';
import { gewaesser, inSprache } from '../../aufschriften/sprachen.js';
import { spracheBei } from './landessprache.js';
import { Bau, composeRaten, mix, textPanel, fitFont, vorrechnen } from '../kit/citycore.js';
import { riverWater, mitUfer, uferlos } from '../kit/river.js';
import { ONCOMING } from '../road.js';
import { meadowTexture, bodenTon, GROUND_Y, HOLES } from './ground.js';
import { VIS, VERGE } from './roadkit.js';
import { bridgesOf, DECK, terrainAt, profileOf, waterEnd, STATIONS, stationOf, uferVon } from './bridgeplan.js';
import { NAH, Raten } from './raten.js';
import { uferMaterial, mitUferrand, uferPlan, Bewuchs } from './ufer.js';
import { nurImBlick } from '../blickfeld.js';

export { bridgesOf, bridgeCuts, inWater, DECK } from './bridgeplan.js';

const CONCRETE = 0xc4c0b7;
const CAP_TOP = 0xd3d0c9;
const UNDER = 0x9c988f;
const PIER = 0xb3ada2;
// Anstrich der Geländer: blaugrau, anthrazit, grau, taubenblau – kein Grün, das vor Wiese und Wald verschwände
const STEEL = [0x56708a, 0x48525c, 0x737a82, 0x4d6f8f];
const MUD = [0.5, 0.45, 0.36];
// Auwiese: satter und dunkler als das Land ringsum, so liegt der Fluss als Band in der Landschaft
const AUE_TINT = [0.8, 0.9, 0.78];
/** Farbe der Böschung bei D: Schlamm am Wasser, oben Auwiese, zum Rand der Aue die Wiese des Bodens. */
const mudAt = (b, D) => {
  const a = Math.abs(D);
  const t = Math.min(1, Math.max(0, (a - b.half) / b.bank));
  const u = b.aue ? Math.min(1, Math.max(0, (a - b.half - b.bank) / b.aue)) : 1;
  const top = AUE_TINT.map((v) => v + (1 - v) * u * u);
  const k = t * t;
  return [0, 1, 2].map((i) => MUD[i] + (top[i] - MUD[i]) * k);
};
// so weit innerhalb des Rands der Aue endet das Loch im Boden (dort liegt die Aue weniger als 1 cm tiefer)
const HOLE_IN = 1.5;
// so weit neben der Straße stehen Schilf und Steine am Ufer (weiter weg wäre nichts mehr davon zu sehen, ufer.js FERN)
const UFER_BIS = 230;
// so viel Abstand hält das Wasser von einer fremden Straße (ihr halber Querschnitt und Luft)
const CLEAR = 46;
// Teilung der langen Teile längs der Straße (m): die Krümmung (curve.js) biegt nur Ecken, ein Streifen von Ende zu Ende
// bliebe in der Kurve eine gerade Sehne neben der Fahrbahn
const STEP = 4;
/** Stellen von a bis b im Abstand höchstens STEP (beide Enden dabei). */
const cuts = (a, b) => {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / STEP));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
};
// so viele Löcher im Boden bekommen Brücken und Flüsse neben der Straße zusammen (eines bleibt für den Fluss eines
// Orts, world.js mergeHoles); weitere bleiben zu (reachOf: null)
export const MAX_HOLES = HOLES - 1;

// Damm in der Aue: hinter dem Bankett ein ebener Streifen (dort stehen Tafeln und Pfosten), dann die Böschung
const BERM = 1.6;
const DAM_SLOPE = 1.6; // waagerecht je Meter Höhe
/**
 * Querschnitt der Straße an der Brücke b (Abschnittsart kind, Profil profile): Asphaltränder, Kappen, Mittelstreifen,
 * vL/vR: dort beginnt neben dem Bankett die Böschung des Damms.
 */
function crossOf(b, profile) {
  if (b.kind === 'ab') {
    const eR = ROAD.right;
    const eL = ONCOMING(ROAD.right);
    return { eL, eR, xL: eL - DECK.capAb, xR: eR + DECK.capAb, vL: eL - VERGE - BERM, vR: eR + VERGE + BERM, median: [ONCOMING(ROAD.left), ROAD.left], ab: true };
  }
  const V = VIS[profile] || VIS.land;
  const v = V.verge || VERGE;
  return { eL: V.aL, eR: V.aR, xL: V.aL - DECK.cap, xR: V.aR + DECK.cap, vL: V.aL - v - BERM, vR: V.aR + v + BERM, median: null, ab: false };
}

/**
 * Fuß der Dammböschung der Seite sg (+1 rechts) in der Zeile z (Ortskoordinaten der Brücke): wo die Böschung von vX
 * (Höhe −0,04) mit DAM_SLOPE die Aue trifft. [x, y] oder null, wo die Aue nicht mehr tiefer liegt.
 */
function damFoot(b, sg, vX, z) {
  const DofZ = (x) => -z * b.cos - x * b.sin;
  let x = vX;
  let y = terrainAt(b, DofZ(x));
  if (y > -0.06) return null;
  for (let k = 0; k < 4; k++) {
    x = vX + sg * DAM_SLOPE * (-0.04 - y);
    y = terrainAt(b, DofZ(x));
  }
  return [x, y];
}

/**
 * Dammböschungen der Straße in der Aue (vor und hinter den Kappen, je Seite): Zeilen quer zur Straße im Abstand STEP,
 * vom Rand der Kappe unter dem Bankett über den ebenen Streifen bis unter die Aue. Gras wie die Böschungen.
 */
function damGeo(b, X) {
  const pos = [];
  const col = [];
  const uv = [];
  const idx = [];
  const L = b.sc - b.c0;
  const E = b.sc - b.e0;
  for (const zs of [1, -1]) {
    for (const [sg, x0, vX] of [[1, X.xR, X.vR], [-1, X.xL, X.vL]]) {
      let prev = -1;
      for (const za of cuts(L, E)) {
        const z = zs * za;
        const foot = damFoot(b, sg, vX, z);
        const i0 = pos.length / 3;
        const row = foot
          ? [[x0, -0.04], [vX, -0.04], [foot[0], foot[1]], [foot[0] + sg * 2, foot[1] - 0.25]]
          : [[x0, -0.04], [vX, -0.04], [vX + sg * 0.5, -0.06], [vX + sg * 2.5, -0.3]];
        for (const [x, y] of row) {
          pos.push(x, y, z);
          col.push(1, 1, 1);
          uv.push(x / 7, -z / 7);
        }
        if (prev >= 0) for (let j = 0; j < 3; j++) idx.push(prev + j, i0 + j, prev + j + 1, prev + j + 1, i0 + j, i0 + j + 1);
        prev = i0;
        if (!foot) break;
      }
    }
  }
  orient(pos, idx, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mitUferrand(g);
}

/** Viereck mit Vorderseite nach n (der Umlauf wird danach gerichtet). */
function quadTo(F, p0, p1, p2, p3, n, col, o) {
  const ux = p1[0] - p0[0];
  const uy = p1[1] - p0[1];
  const uz = p1[2] - p0[2];
  const vx = p3[0] - p0[0];
  const vy = p3[1] - p0[1];
  const vz = p3[2] - p0[2];
  const dot = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
  if (dot < 0) F.quad(p0, p3, p2, p1, col, o);
  else F.quad(p0, p1, p2, p3, col, o);
}

/** Das Feste der Brücke b (Ortskoordinaten: x seitlich wie die Straße, z = −(s − sc)) als Bau-Geometrie, in Raten. */
function* structure(b, X) {
  const bau = new Bau({ fade: 1, low: 1 });
  const F = bau.F;
  const c = b.cos;
  const sn = b.sin;
  const tan = b.tan;
  const dd = DECK.deck[Math.min(b.cls, 2)];
  const capH = DECK.capH;
  const L = b.sc - b.c0; // halbe Länge der Kappen
  const zOf = (x, D) => -(x * tan + D / c); // z der Linie x an der Lage D
  const DofZ = (x, z) => -z * c - x * sn; // umgekehrt
  const P = (Xr, D, y) => [Xr * c - D * sn, y, -(Xr * sn + D * c)];
  const UP = [0, 1, 0];
  const DOWN = [0, -1, 0];
  const steel = STEEL[hashString(b.key) % STEEL.length];

  // --- Kappen: erhöhte Ränder aus Beton über die ganze Länge, senkrecht zur Straße abgeschnitten --------------------
  const zs = cuts(L, -L);
  const capRun = (x0, x1, h, inner) => {
    for (let i = 0; i + 1 < zs.length; i++) {
      const [za, zb] = [zs[i], zs[i + 1]];
      quadTo(F, [x0, h, za], [x1, h, za], [x1, h, zb], [x0, h, zb], UP, CAP_TOP);
      for (const x of inner) quadTo(F, [x, -0.1, za], [x, h, za], [x, h, zb], [x, -0.1, zb], [x === x0 ? -1 : 1, 0, 0], CONCRETE, { k: 0.92 });
    }
    for (const z of [L, -L]) quadTo(F, [x0, -0.05, z], [x1, -0.05, z], [x1, h, z], [x0, h, z], [0, 0, Math.sign(z)], CONCRETE, { k: 0.88 });
  };
  capRun(X.eR, X.xR, capH, [X.eR]);
  capRun(X.xL, X.eL, capH, [X.eL]);
  if (X.median) capRun(X.median[0], X.median[1], capH * 0.7, [X.median[0], X.median[1]]);
  // Platte knapp unter der Fahrbahn: Deren Sehnen sind länger als STEP, außen in der Kurve bliebe sonst ein Spalt zum Wasser
  for (let i = 0; i + 1 < zs.length; i++) quadTo(F, [X.xL, -0.1, zs[i]], [X.xR, -0.1, zs[i]], [X.xR, -0.1, zs[i + 1]], [X.xL, -0.1, zs[i + 1]], UP, CONCRETE, { k: 0.8 });

  yield;

  // --- Ansichtsfläche (außen): über dem Wasser bis zur Untersicht, an den Flügelwänden bis in die Böschung ----------
  const Dab = b.abut;
  const slope = profileOf(b).map((f) => b.half + f * (b.edge - b.half));
  for (const [x, side] of [[X.xR, 1], [X.xL, -1]]) {
    const Dfar = DofZ(x, -L);
    const Dnear = DofZ(x, L);
    const D0s = [...new Set([Dnear, Dfar, -Dab, Dab, ...slope.flatMap((d) => [d, -d]), b.wing, -b.wing])].filter((d) => d >= Dnear - 1e-6 && d <= Dfar + 1e-6).sort((p, q) => p - q);
    // dazwischen höchstens STEP längs der Straße
    const Ds = D0s.flatMap((d, i) => (i ? cuts(D0s[i - 1], d).slice(1) : [d]));
    for (let i = 0; i + 1 < Ds.length; i++) {
      const D0 = Ds[i];
      const D1 = Ds[i + 1];
      const under = Math.abs((D0 + D1) / 2) < Dab;
      const bot = (D) => (under ? -dd : terrainAt(b, D) - 0.45);
      const z0 = zOf(x, D0);
      const z1 = zOf(x, D1);
      quadTo(F, [x, bot(D0), z0], [x, bot(D1), z1], [x, capH + 0.04, z1], [x, capH + 0.04, z0], [side, 0, 0], CONCRETE, { g: [0.78, 1], gy: [-dd, capH] });
    }
    // Gesims: ein Band oben, etwas vorstehend
    const xo = x + side * 0.08;
    for (let i = 0; i + 1 < zs.length; i++) {
      const [za, zb] = [zs[i], zs[i + 1]];
      quadTo(F, [xo, capH - 0.32, za], [xo, capH - 0.32, zb], [xo, capH + 0.06, zb], [xo, capH + 0.06, za], [side, 0, 0], CAP_TOP);
      quadTo(F, [x, capH + 0.06, za], [xo, capH + 0.06, za], [xo, capH + 0.06, zb], [x, capH + 0.06, zb], UP, CAP_TOP);
      // seine Innenseite über dem Gehweg: Ohne sie sah man unter dem Geländer durch das Gesims aufs Wasser
      quadTo(F, [x, capH - 0.02, za], [x, capH - 0.02, zb], [x, capH + 0.06, zb], [x, capH + 0.06, za], [-side, 0, 0], CAP_TOP);
      quadTo(F, [x, capH - 0.32, za], [xo, capH - 0.32, za], [xo, capH - 0.32, zb], [x, capH - 0.32, zb], DOWN, CONCRETE, { k: 0.8 });
    }
    for (const z of [L, -L]) quadTo(F, [x, capH - 0.32, z], [xo, capH - 0.32, z], [xo, capH + 0.06, z], [x, capH + 0.06, z], [0, 0, Math.sign(z)], CAP_TOP);
  }

  yield;

  // Stirn der Flügelwand am Ende der Kappen: schließt unter dem Bankett bis zum Fuß des Damms (zum Wasser hin)
  for (const seite of [1, -1]) {
    for (const [sg, x0, vX] of [[1, X.xR, X.vR], [-1, X.xL, X.vL]]) {
      const z = seite * L;
      const foot = damFoot(b, sg, vX, z);
      if (!foot) continue;
      const yb = terrainAt(b, DofZ(x0, z)) - 0.45;
      quadTo(F, [x0, -0.04, z], [vX, -0.04, z], [foot[0], foot[1] - 0.3, z], [x0, yb, z], [0, 0, -seite], CONCRETE, { k: 0.9 });
    }
  }

  // --- Untersicht des Überbaus und Widerlager ------------------------------------------------------------------------
  {
    const Du = cuts(-Dab, Dab);
    for (let i = 0; i + 1 < Du.length; i++) {
      const [D0, D1] = [Du[i], Du[i + 1]];
      quadTo(F, [X.xL, -dd, zOf(X.xL, D0)], [X.xR, -dd, zOf(X.xR, D0)], [X.xR, -dd, zOf(X.xR, D1)], [X.xL, -dd, zOf(X.xL, D1)], DOWN, UNDER);
    }
    for (const sg of [-1, 1]) {
      const D = sg * Dab;
      const y0 = terrainAt(b, D) - 0.8;
      const xl = X.xL - 0.25;
      const xr = X.xR + 0.25;
      // zum Wasser hin: −sg längs D, und D zeigt im Ort nach (−sin, 0, −cos)
      const toWater = [sg * sn, 0, sg * c];
      quadTo(F, [xl, y0, zOf(xl, D)], [xr, y0, zOf(xr, D)], [xr, -dd, zOf(xr, D)], [xl, -dd, zOf(xl, D)], toWater, CONCRETE, { g: [0.7, 0.95], gy: [y0, -dd] });
      // Auflagerbank: ein schmaler Absatz unter der Platte
      const D2 = D - sg * 0.45;
      quadTo(F, [xl, -dd - 0.35, zOf(xl, D)], [xr, -dd - 0.35, zOf(xr, D)], [xr, -dd - 0.35, zOf(xr, D2)], [xl, -dd - 0.35, zOf(xl, D2)], UP, CONCRETE, { k: 0.85 });
      quadTo(F, [xl, -dd - 0.6, zOf(xl, D2)], [xr, -dd - 0.6, zOf(xr, D2)], [xr, -dd - 0.35, zOf(xr, D2)], [xl, -dd - 0.35, zOf(xl, D2)], toWater, CONCRETE, { k: 0.8 });
    }
  }

  yield;

  // --- Pfeiler im Wasser: Wandscheiben längs des Flusses mit Kopf ---------------------------------------------------
  {
    const span = DECK.span[Math.min(b.cls, 2)];
    const n = Math.max(0, Math.round((2 * b.half) / span) - 1);
    // längs des Flusses von Kappe zu Kappe
    const Xa = (X.xL + 0.6) / c;
    const Xb = (X.xR - 0.6) / c;
    for (let k = 0; k < n; k++) {
      const D = -b.half + ((k + 1) * 2 * b.half) / (n + 1);
      const Xm = (Xa + Xb) / 2 + (D * sn) / c;
      const len = Xb - Xa;
      const yb = -b.drop - 1.2;
      bau.at(...P(Xm, D, 0), b.w.ang, () => {
        F.box(0, yb, 0, len, -dd - 0.55 - yb, DECK.pier, PIER, { g: [0.62, 1], gy: [-b.drop - 0.3, -b.drop + 1.6] });
        F.box(0, -dd - 0.55, 0, len + 0.6, 0.55, DECK.pier + 0.7, mix(PIER, 0xffffff, 0.12));
        // Vorköpfe gegen die Strömung (spitz zulaufend)
        for (const e of [-1, 1]) F.frust(e * (len / 2 + 0.55), yb, 0, 1.1, DECK.pier * 0.4, 1.1, DECK.pier * 0.4, -b.drop + 0.9 - yb, PIER, { g: [0.62, 0.95] });
      });
    }
  }

  yield;

  // --- Geländer an den Kappen, Schutzplanke an der Landstraße ---------------------------------------------------
  {
    // kräftig genug, dass man es aus dem Wagen schon 100 m vorher sieht: dicke Pfosten, breiter Handlauf, Füllstäbe
    // über die ganze Höhe
    const h = 1.1;
    const zA = L - 0.4;
    const zB = -L + 0.4;
    const len = zA - zB;
    const n = Math.max(2, Math.round(len / 1.8));
    // lange Holme in Stücken (Stirnseiten nur an den Enden)
    const zr = cuts(zA, zB);
    const rail = (x, y, w, hh, col) => {
      for (let i = 0; i + 1 < zr.length; i++) {
        const skip = (i ? 'f' : '') + (i + 2 < zr.length ? 'k' : '');
        F.box(x, y, (zr[i] + zr[i + 1]) / 2, w, hh, zr[i] - zr[i + 1], col, skip ? { skip } : undefined);
      }
    };
    for (const [x, side] of [[X.xR - 0.32, 1], [X.xL + 0.32, -1]]) {
      for (let i = 0; i <= n; i++) F.box(x, capH, zA - (len * i) / n, 0.1, h, 0.1, steel, { skip: 'b' });
      rail(x, capH + h, 0.14, 0.1, mix(steel, 0xffffff, 0.1));
      for (const yy of [0.1, 0.52]) rail(x, capH + yy, 0.06, 0.06, steel);
      // Füllstäbe vom Fuß- bis zum Handlauf: aus der Ferne ein dunkles, durchscheinendes Band
      const m = n * 5;
      for (let i = 0; i < m; i++) if (i % 5) F.box(x, capH + 0.16, zA - (len * i) / m, 0.04, h - 0.16, 0.04, mix(steel, 0x000000, 0.2), { skip: 'tb' });
      if (!X.ab) {
        // Schutzplanke vor dem Geländer (an der Autobahn hat Road ihre eigenen)
        const xg = (side > 0 ? X.eR : X.eL) + side * 0.6;
        const teile = Math.max(2, Math.round(len / 4));
        for (let i = 0; i <= teile; i++) F.box(xg + side * 0.12, capH, zA - (len * i) / teile, 0.1, 0.62, 0.07, 0x8e9398);
        rail(xg, capH + 0.42, 0.05, 0.3, 0xb9bdc0);
      }
      yield;
    }
  }
  // Pfosten und Bleche der Gewässerschilder (die Bilder setzt build davor): rechts vor der Brücke, für die Gegenrichtung
  // links am Ende. (Ohne Blech stand dort nur ein Pfosten: Dieses Schild sieht man von hinten – Code-Audit 11, R62-L11)
  if (b.name) signSpots(X, L).forEach(([x, z], i) => {
    F.box(x, capH, z, 0.09, SIGN.y + SIGN.h / 2 - capH, 0.09, 0x9aa0a6);
    F.box(x, SIGN.y - SIGN.h / 2, z + (i ? -0.03 : 0.03), SIGN.w, SIGN.h, 0.05, 0x9aa0a6);
  });
  return bau.done({});
}

/** Gewässerschild: Maße und Lage der Tafel (Mitte über der Fahrbahn), siehe signSpots. */
const SIGN = { w: 2.1, h: 0.62, y: 2.15 };
/** Wo die Gewässerschilder stehen: [x, z] rechts am Anfang (Blick nach +z) und links am Ende (Blick nach −z). */
const signSpots = (X, L) => [[X.xR - 0.7, L - 5], [X.xL + 0.7, -(L - 5)]];

/** Die Tafel des Gewässerschilds: blau mit weißem Rand, Wellen und Name (wie an deutschen Brücken). */
function drawWaterSign(ctx, w, h, name) {
  ctx.fillStyle = '#1d5fb0';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = h * 0.06;
  const m = h * 0.07;
  ctx.beginPath();
  ctx.roundRect(m, m, w - 2 * m, h - 2 * m, h * 0.08);
  ctx.stroke();
  // Wellen links
  ctx.lineWidth = h * 0.06;
  ctx.lineCap = 'round';
  const x0 = h * 0.28;
  const ww = h * 0.62;
  for (const dy of [-0.16, 0.02, 0.2]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = x0 + t * ww;
      const y = h * (0.5 + dy) + Math.sin(t * Math.PI * 3) * h * 0.045;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  const tx = x0 + ww + h * 0.18;
  const size = fitFont(ctx, name, h * 0.5, w - tx - h * 0.2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = `bold ${size}px ${'"Trebuchet MS", "DejaVu Sans", Arial, sans-serif'}`;
  ctx.fillText(name, (tx + w - h * 0.2) / 2, h * 0.53);
}

/**
 * Wasser, Böschungen und Enden einer Seite (sx = +1 rechts, −1 links) als drei Geometrien, je Stützstelle geordnet;
 * capX: so weit reichen die Kappen der Brücke (dahinter erst darf das Bett zulaufen). In Raten (raten.js).
 */
function* sideGeos(b, sx, capX) {
  const c = b.cos;
  const sn = b.sin;
  const P = (Xr, D, y) => [Xr * c - D * sn, y, -(Xr * sn + D * c)];
  const hb = b.edge;
  const prof = profileOf(b);
  // Wasser: ein Band, uv = Meter längs und quer (Wellen wie im Fluss der Orte)
  const wp = [];
  const wuv = [];
  const wi = [];
  // Böschungen: Profil quer von unter dem Wasser bis unter den Boden
  // Beträge von D, vom Boden hinter der Kante bis unter den Wasserspiegel
  const mags = [hb + 0.9, ...prof.map((f) => b.half + f * (hb - b.half)).reverse(), b.half - 0.5];
  const yOf = (D) => (Math.abs(D) < b.half ? -b.drop - 0.3 : Math.abs(D) > hb ? GROUND_Y - 0.12 : terrainAt(b, D));
  const bp = [];
  const bn = [];
  const bc = [];
  const buv = [];
  const br = []; // Meter bis zum Wasser (Kies, ufer.js)
  const bi = [];
  const pp = [];
  const pc = [];
  const pr = [];
  const puv = [];
  const pi = [];
  const ranges = { water: [0], bank: [0], plug: [0] };
  for (let i = 0; i < STATIONS.length; i++) {
    const Xr = sx * STATIONS[i];
    // Wasser
    const w0 = wp.length / 3;
    for (const D of [-b.half - 0.4, b.half + 0.4]) {
      wp.push(...P(Xr, D, -b.drop));
      wuv.push(Xr, D);
    }
    if (i > 0) {
      const a = w0 - 2;
      wi.push(a, a + 1, w0 + 1, a, w0 + 1, w0);
      ranges.water.push(wi.length);
    }
    // Böschungen beider Ufer
    const r0 = bp.length / 3;
    for (const sg of [-1, 1]) {
      for (const m of mags) {
        const D = sg * m;
        const p = P(Xr, D, yOf(D));
        bp.push(...p);
        bn.push(0, 1, 0);
        bc.push(...mudAt(b, D));
        buv.push(p[0] / 7, -p[2] / 7);
        br.push(m - b.half);
      }
    }
    if (i > 0) {
      const m = mags.length;
      const prev = r0 - 2 * m;
      for (let s = 0; s < 2; s++) {
        for (let j = 0; j + 1 < m; j++) {
          const a = prev + s * m + j;
          const q = r0 + s * m + j;
          // nach oben gerichtet: prüfen wir am Ende einmal (computeVertexNormals nach dem Richten)
          bi.push(a, q, a + 1, a + 1, q, q + 1);
        }
      }
      ranges.bank.push(bi.length);
    }
  }
  yield;
  // Enden: Endet das Wasser an der Stützstelle i, läuft das Bett davor rund zu: das Ufer (halbe Breite hs) und die
  // Oberkante der Böschung (ho) auf zwei Ellipsen, die äußere bis an die Stützstelle, die innere eine Böschung früher;
  // außen bleibt Wiese bis an den Rand des Lochs im Boden. Die Böschungen reichen dann nur bis zur Stützstelle cut[i],
  // ab dort übernimmt das Ende; das Wasser darunter verdeckt das Bett.
  const tl = [...prof].reverse();
  const ell = (x, a) => (x >= a ? 0 : Math.sqrt(1 - (x / a) * (x / a)));
  ranges.cut = [0];
  for (let i = 1; i < STATIONS.length; i++) {
    const Xe = STATIONS[i];
    const { Xs, len, Bx } = waterEnd(b, Xe, capX);
    let j = 0;
    for (let k = 0; k < i; k++) if (STATIONS[k] <= Xs) j = k;
    ranges.cut.push(j);
    const rings = [[STATIONS[j], b.half, hb]];
    if (Xs > STATIONS[j] + 0.5) rings.push([Xs, b.half, hb]);
    // zur Spitze hin dichter (dort biegen die Ellipsen am stärksten)
    const n = Math.max(16, Math.ceil(len / 5));
    for (let k = 1; k <= n; k++) {
      const x = len * Math.sin((Math.PI / 2) * (k / n));
      // hinter der Spitze des Ufers liegt es gedacht unter null: so steigt auch die Mitte bis zur Stützstelle an
      const hs = x < len - Bx ? b.half * ell(x, len - Bx) : len - Bx - x;
      rings.push([Xs + x, hs, hb * ell(x, len)]);
    }
    const p0 = pp.length / 3;
    for (const [X0, hs, ho] of rings) {
      const w = ho - hs;
      for (const sg of [-1, 1]) {
        for (const m0 of [hb + 0.9, hb, ...tl.map((t) => hs + t * w), hs - 0.5]) {
          const m = Math.max(0, m0);
          let y = -b.drop - 0.3;
          if (m > hb + 1e-6) y = GROUND_Y - 0.12;
          else if (m >= ho - 1e-9) y = GROUND_Y;
          else if (m >= hs) y = terrainAt(b, b.half + ((hb - b.half) * (m - hs)) / w);
          const p = P(sx * X0, sg * m, y);
          pp.push(...p);
          pc.push(...(m > hb + 1e-6 || m >= ho - 1e-9 ? [1, 1, 1] : mudAt(b, m >= hs ? b.half + ((hb - b.half) * (m - hs)) / w : 0)));
          puv.push(p[0] / 7, -p[2] / 7);
          pr.push(m - hs);
        }
      }
    }
    const M = tl.length + 3;
    for (let r = 1; r < rings.length; r++) {
      for (let s = 0; s < 2; s++) {
        for (let q = 0; q + 1 < M; q++) {
          const a = p0 + ((r - 1) * 2 + s) * M + q;
          const d = p0 + (r * 2 + s) * M + q;
          pi.push(a, d, a + 1, a + 1, d, d + 1);
        }
      }
    }
    // Saum knapp unter dem Boden über das Ende des Lochs hinaus, fein quer geteilt: Der Boden biegt sich je Bildpunkt,
    // die langen Kanten der Spitze nur an ihren Ecken; dazwischen bliebe sonst ein Spalt in den Himmel
    const q0 = pp.length / 3;
    const Dq = cuts(-hb - 0.9, hb + 0.9);
    for (const X0 of [Xe - 1.5, Xe + 1.5]) {
      for (const D of Dq) {
        const p = P(sx * X0, D, GROUND_Y - 0.08);
        pp.push(...p);
        pc.push(1, 1, 1);
        puv.push(p[0] / 7, -p[2] / 7);
        pr.push(b.bank);
      }
    }
    for (let q = 0; q + 1 < Dq.length; q++) {
      const a = q0 + q;
      const d = a + Dq.length;
      pi.push(a, d, a + 1, a + 1, d, d + 1);
    }
    ranges.plug.push(pi.length);
    yield;
  }
  const geo = (pos, idx, extra) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    for (const [k, v, n] of extra) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
    g.setIndex(idx);
    return g;
  };
  orient(wp, wi, 1);
  const water = mitUfer(geo(wp, wi, [['uv', wuv, 2]]), uferVon(b));
  water.computeVertexNormals();
  // Böschungen: jedes Dreieck nach oben richten
  orient(bp, bi, 1);
  const bank = mitUferrand(geo(bp, bi, [['normal', bn, 3], ['color', bc, 3], ['uv', buv, 2]]), br);
  bank.computeVertexNormals();
  yield;
  orient(pp, pi, 1);
  const plug = mitUferrand(geo(pp, pi, [['color', pc, 3], ['uv', puv, 2]]), pr);
  yield;
  plug.computeVertexNormals();
  return { water, bank, plug, ranges };
}

/** Dreiecke so drehen, dass ihre Normale nach oben (sgn = 1) zeigt. */
function orient(P, I, sgn) {
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3;
    const b = I[t + 1] * 3;
    const c = I[t + 2] * 3;
    const ny = (P[c + 0] - P[a + 0]) * (P[b + 2] - P[a + 2]) - (P[b + 0] - P[a + 0]) * (P[c + 2] - P[a + 2]);
    if (ny * sgn < 0) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]];
  }
}

export class Bridges {
  /**
   * @param {{ core: object, release: (g: THREE.Object3D) => void }} kit Stadtbaukasten (Materialien, Wasser)
   * @param {THREE.Object3D} root Gruppe der Welt: dort hängt ein unsichtbar kleiner Satz der Materialien, damit der
   * Start ihre Shader übersetzt (renderer.compile sieht nur Sichtbares) und keins mitten in der Fahrt entsteht
   * @param {import('./raten.js').Raten} raten der Bau in der Ferne geht in Raten
   */
  constructor(kit, root, raten = new Raten()) {
    this.kit = kit;
    this.raten = raten;
    this.items = new Map(); // Schlüssel → { key, b, sec, frame, group, sides, reach: [links, rechts], bau }
    this.want = new Set();
    this.bankMat = uferMaterial(bodenTon(W.lambert({ map: meadowTexture(undefined, 57), vertexColors: true })));
    this.plugMat = uferMaterial(bodenTon(W.lambert({ map: this.bankMat.map, vertexColors: true })));
    this.holes = [];
    const tiny = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, -50, 0, 0, -50, 0, 0, -50, 0], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
      g.setDrawRange(0, 0);
      return mitUferrand(mitUfer(g, uferlos));
    };
    this.warm = new THREE.Group();
    this.warm.name = 'Brücken (Shader)';
    for (const m of [this.bankMat, this.plugMat, riverWater(kit.core), kit.core.matte]) {
      const mesh = new THREE.Mesh(tiny(), m);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      this.warm.add(mesh);
    }
    if (root) root.add(this.warm);
  }

  /** s: Ort des Wagens (nahe Brücken stehen noch in diesem Bild ganz da). */
  begin(s) {
    this.want.clear();
    this.s = s;
  }

  /** Die Brücken des Abschnitts sec im Rahmen frame behalten bzw. bauen, soweit sie in [lo, hi] liegen. */
  need(sec, lo, hi, frame = sec.frame) {
    for (const b of bridgesOf(sec)) {
      if (b.e1 < lo || b.e0 > hi) continue;
      const key = b.key + '@' + Math.round(b.sc);
      this.want.add(key);
      const nah = b.e0 < this.s + NAH;
      let it = this.items.get(key);
      if (!it) {
        it = this.build(key, b, sec, nah);
        this.items.set(key, it);
      } else if (nah && it.bau.offen) this.raten.fertig(it.bau);
      it.sec = sec;
      it.frame = frame;
    }
  }

  sweep() {
    for (const [key, it] of this.items) {
      if (this.want.has(key)) continue;
      this.drop(it);
      this.items.delete(key);
    }
  }

  reset() {
    for (const it of this.items.values()) this.drop(it);
    this.items.clear();
  }

  frames() {
    return [...this.items.values()].map((it) => it.frame);
  }

  /** Die Brücke b anlegen: nah gleich ganz, sonst in Raten (raten.js). Zu sehen ist sie, wenn alles steht. */
  build(key, b, sec, nah = true) {
    const X = crossOf(b, sec.profile);
    // (die Gruppe gab es vorher erst mit dem Festen der Brücke: ihre Kennung zieht nicht aus der Zufallsfolge des Spiels)
    const group = ohneWurf(() => new THREE.Group());
    group.name = 'Brücke ' + (b.name || '') + ' ' + key;
    group.position.z = -b.sc;
    group.visible = false;
    const capX = (Math.max(-X.xL, X.xR) + 2) / b.cos;
    const it = { key, b, sec, frame: sec.frame, group, sides: [], X, capX, reach: [BRIDGE.reach, BRIDGE.reach, capX] };
    it.bau = this.raten.neu(this.bauen(it), nah);
    return it;
  }

  *bauen(it) {
    const { key, b, X, capX, group } = it;
    const core = this.kit.core;
    const fest = yield* structure(b, X);
    yield;
    // (die geteilten Ecken vorab: das Verschmelzen fände sie sonst selbst, in einem Zug mit dem Rest)
    yield* vorrechnen(fest, false);
    const bauwerk = yield* composeRaten(core, [{ g: fest, x: 0, y: 0, z: 0, ry: 0 }]);
    for (const m of [...bauwerk.children]) group.add(m);
    yield;
    const dam = new THREE.Mesh(damGeo(b, X), this.bankMat);
    dam.receiveShadow = true;
    dam.geometry.userData.merged = true;
    group.add(dam);
    yield;
    for (const sx of [-1, 1]) {
      const G = yield* sideGeos(b, sx, capX);
      const water = new THREE.Mesh(G.water, riverWater(core));
      water.receiveShadow = true;
      const bank = new THREE.Mesh(G.bank, this.bankMat);
      bank.receiveShadow = true;
      const plug = new THREE.Mesh(G.plug, this.plugMat);
      // (Namen für die Prüfstände: tools/welt-probe.mjs misst Wasser und Böschung anders als das Bauwerk)
      water.name = 'Wasser';
      bank.name = 'Böschung';
      plug.name = 'Stirn';
      for (const m of [water, bank, plug]) {
        m.geometry.userData.merged = true;
        group.add(m);
      }
      it.sides.push({ sx, water, bank, plug, ranges: G.ranges, n: -1 });
      yield;
    }
    // Schilf und Steine an beiden Ufern, neben der Brücke
    it.bewuchs = new Bewuchs();
    for (const sg of [-1, 1]) {
      uferPlan(key + sg, -UFER_BIS, UFER_BIS, (stein, u, e, k, hoch, rot, farbe) => {
        const D = sg * (b.half + e);
        const x = u * b.cos - D * b.sin;
        if (x > X.xL - 3 && x < X.xR + 3) return;
        it.bewuchs.setze(stein, u, x, terrainAt(b, D) - (stein ? 0.2 * hoch : 0.08), -(u * b.sin + D * b.cos), k, hoch, rot, farbe);
      });
    }
    it.bewuchs.baue(group);
    yield;
    // Gewässerschilder an ihren Pfosten
    if (b.name) {
      const L = b.sc - b.c0;
      signSpots(X, L).forEach(([x, z], i) => {
        const m = inSprache(spracheBei(it.sec, b.sc - z), () => textPanel(core, 'gewaesser:' + b.name, SIGN.w, SIGN.h, 512, (ctx, w, h) => drawWaterSign(ctx, w, h, gewaesser(b.name))));
        m.position.set(x, SIGN.y, z + (i ? -0.06 : 0.06));
        m.rotation.y = i ? Math.PI : 0;
        group.add(m);
      });
    }
    for (const m of group.children) if (m.isMesh && !m.isInstancedMesh) nurImBlick(m); // (Schilf und Steine: ufer.js)
    this.setReach(it, STATIONS.length - 1, STATIONS.length - 1);
  }

  drop(it) {
    this.raten.lass(it.bau);
    if (it.group.parent) it.group.parent.remove(it.group);
    // (alles hier ist eigens für die Brücke gebaut: userData.merged)
    this.kit.release(it.group);
  }

  /** In die Spuren ihrer Rahmen hängen (nach FramePool.acquire). */
  attach(frames) {
    for (const it of this.items.values()) {
      const fv = frames.get(it.frame);
      if (fv && it.group.parent !== fv.track) fv.track.add(it.group);
    }
  }

  /**
   * Wasser je Seite bis zur Stützstelle nL bzw. nR zeigen (Index in STATIONS), davor das runde Ende. reach: [links,
   * rechts, capX] in Metern längs des Flusses (das Navi zeichnet das Ende daraus genauso, bridgeplan.js waterEnd).
   */
  setReach(it, nL, nR) {
    for (const sd of it.sides) {
      const n = sd.sx < 0 ? nL : nR;
      if (sd.n === n) continue;
      sd.n = n;
      sd.water.geometry.setDrawRange(0, sd.ranges.water[n]);
      const end = n > 0 && n < STATIONS.length - 1;
      sd.bank.geometry.setDrawRange(0, sd.ranges.bank[end ? sd.ranges.cut[n] : n]);
      const r = sd.ranges.plug;
      sd.plug.visible = end;
      sd.plug.geometry.setDrawRange(r[n - 1] ?? 0, n > 0 ? r[n] - r[n - 1] : 0);
    }
    it.reach = [STATIONS[nL], STATIONS[nR], it.capX];
    // (vor dem runden Ende hört der Bewuchs auf)
    const bis = (n) => (n < STATIONS.length - 1 ? waterEnd(it.b, STATIONS[n], it.capX).Xs : BRIDGE.reach);
    it.bewuchs.lege(-bis(nL), bis(nR));
  }

  /**
   * Einmal je Bild: s Ort des Wagens, shear Scherungen der Rahmen, roads: die anderen Straßen der Welt
   * [{ frame, s0, s1 }] (Stücke, Autobahn). Kürzt das Wasser vor fremden Straßen und sammelt die Löcher für den Boden
   * (holes: [{ x, z, tx, tz, half, r0, r1, d }] im Raum vor der Krümmung, nach Nähe).
   */
  update(s, shear, roads) {
    const holes = (this.holes = []);
    for (const it of this.items.values()) {
      const sh = it.bau.offen ? null : shear.get(it.frame);
      it.group.visible = !!sh;
      if (!sh) continue;
      const b = it.b;
      const dc = b.sc - s;
      // fremde Straßen im Band des Wassers: so nah endet es je Seite
      let lim = [BRIDGE.reach, BRIDGE.reach];
      const H = (b.edge + CLEAR) / b.cos;
      for (const r of roads) {
        if (r.frame === it.frame) continue;
        const o = shear.get(r.frame);
        if (!o) continue;
        // seitliche Lage der fremden Straße relativ zu unserer: xr(d) = da + db·d, über ihre Tiefen [r.s0, r.s1] − s
        const da = o.a - sh.a;
        const db = o.b - sh.b;
        // ihre Tiefen im Band: |(d − dc)·cos − xr(d)·sin| < (wing + CLEAR)·…, für kleine Winkel genügt das Band um dc
        // samt Schräge: d in [dc + xr·tan − H, dc + xr·tan + H]; xr hängt von d ab – zwei Durchgänge reichen
        let d0 = Math.max(r.s0 - s, dc - H - 60);
        let d1 = Math.min(r.s1 - s, dc + H + 60);
        if (d0 > d1) continue;
        for (let k = 0; k < 2; k++) {
          const xa = da + db * d0;
          const xb = da + db * d1;
          const lo = dc + Math.min(xa, xb) * b.tan - H;
          const hi = dc + Math.max(xa, xb) * b.tan + H;
          d0 = Math.max(d0, Math.min(lo, hi));
          d1 = Math.min(d1, Math.max(lo, hi));
          if (d0 > d1) break;
        }
        if (d0 > d1) continue;
        const xa = da + db * d0;
        const xb = da + db * d1;
        if (xa > 0 && xb > 0) lim[1] = Math.min(lim[1], Math.min(xa, xb) / b.cos - CLEAR);
        else if (xa < 0 && xb < 0) lim[0] = Math.min(lim[0], -Math.max(xa, xb) / b.cos - CLEAR);
        else lim = [0, 0];
      }
      // an die letzte Stützstelle davor, mindestens bis unter die Kappen (bridgeplan.js stationOf, wie im Navi)
      this.setReach(it, stationOf(lim[0], it.capX), stationOf(lim[1], it.capX));
      // Loch im Boden: drei Punkte durch die Scherung (Achse, 100 m flussab, Rand der Aue). Der Rand liegt HOLE_IN
      // innerhalb der Aue, wo sie schon fast auf Bodenhöhe ist: Boden und Aue überlappen dort, sonst bliebe an der
      // flachen Kante (Boden und Netz unterschiedlich gekrümmt) eine gepunktete Fuge zum Himmel
      const cam = (Xr, D) => {
        const x = Xr * b.cos - D * b.sin;
        const z = -(Xr * b.sin + D * b.cos) - dc; // Rahmen: z = −d
        return [x + sh.a - sh.b * z, z];
      };
      const [ax, az] = cam(0, 0);
      const [px, pz] = cam(100, 0);
      const [ex, ez] = cam(0, b.edge - HOLE_IN);
      const tl = Math.hypot(px - ax, pz - az);
      const tx = (px - ax) / tl;
      const tz = (pz - az) / tl;
      // quer zum Fluss (D) zeigt nach der Scherung nicht mehr senkrecht zur Achse: die Enden des Lochs laufen schräg
      // wie die Stirnwände (Linien gleicher Lage X längs des Flusses), skew = längs je quer
      const ul = (ex - ax) * tx + (ez - az) * tz;
      const uq = (ex - ax) * -tz + (ez - az) * tx;
      const half = Math.abs(uq);
      const k = tl / 100;
      // die Brücken vor dem Auto zuerst, dann die dahinter
      const d = b.c1 < s - 20 ? 1e5 + s - b.c1 : Math.max(b.c0 - s, 0);
      holes.push({ x: ax, z: az, tx, tz, half, skew: ul / uq, r0: -it.reach[0] * k, r1: it.reach[1] * k, d, it });
    }
    holes.sort((p, q) => p.d - q.d);
    for (let i = 0; i < holes.length; i++) holes[i].it.holed = i < MAX_HOLES;
  }

  /**
   * Wie weit das Wasser der Brücke key (b.key + '@' + Math.round(b.sc)) je Seite gerade reicht: [links, rechts, capX]
   * (setReach), null = nicht zu sehen.
   */
  reachOf(key) {
    const it = this.items.get(key);
    return it && it.group.visible && it.holed ? it.reach : null;
  }

  /**
   * Die Brücken eines Rahmens als Hindernisse für Bewuchs und Szenerie: [{ sc, cos, sin, wing, c0, c1 }] (Meter der
   * Fahrt im Rahmen frame).
   */
  inFrame(frame) {
    const out = [];
    for (const it of this.items.values()) if (it.frame === frame) out.push(it.b);
    return out;
  }
}

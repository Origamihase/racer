// Stadt-Baukasten, Teil Terminals der Überfahrten (Lageplan: kit/terminalplan.js): die Fähre mit offenem Heck bzw. Bug
// und Autodeck, das Abfertigungsdach mit den Kabinen, das Terminalgebäude, Flutlicht, Poller und Rettungsringe, dazu
// der Boden eines Terminals (Vorfeld aus Betonplatten, Linien, am Hafen Kaimauer, Kante und Wasser). Markenfrei, ohne
// Namen auf Schiff oder Flugzeug, in unseren eigenen Farben.
//
// Rahmen wie überall: Ursprung am Boden, +x rechts, Vorderseite +z; was über der Straße steht (Fähre, Dach), hat seine
// Mitte über der Straßenmitte (TERM.cx) und lässt innen TERM.inner zu jeder Seite frei, denn Fahrbahn und Gehwege baut
// der Straßenbau weiter (xxl/roadkit.js). In der Fähre sind sie das Autodeck mit den Gehstegen an den Seiten.
//
// Die Fähre gibt es in zwei Hälften zu je TERM.ship.len Metern: faehre_heck an der Abfahrt (Ursprung an der Kante des
// Kais, das Schiff reicht nach −z bis zum Übergang der beiden Terminals), faehre_bug bei der Ankunft (Ursprung am
// Übergang, der Bug liegt bei −len am Kai). Am Übergang stoßen sie ohne Stirnflächen aneinander (beide Abschnitte liegen
// im selben Rahmen der Fahrt), zusammen eine Fähre von 148 m. Unter Deck reicht die lichte Höhe für die Kameras
// (Verfolger 3,3 m, Orbit höchstens 4,8 m; camera/orbit.js ORBIT.yMax): die Querträger hängen bis 5,15 m herab.
import * as THREE from 'three';
import { PAL, mix, makeKit, textPanel, fitFont, Bau, compose } from './citycore.js';
import { riverWater, mitUfer, uferlos } from './river.js';
import { stehendesAuto } from './street.js';
import { TERM } from './terminalplan.js';
import { RINDE } from '../../curve.js';

const S = TERM.ship;
const IN = TERM.inner;
// halbe Breite von Fahrbahn und Gehwegen um die Straßenmitte (layout.js STREET: 3,9 … 11,0 und je 5 m Gehweg)
const WALK = 8.55;
const C = {
  // Rumpf: unter Wasser rotbraun, dann dunkelblau, ein rotes Band, darüber weiß
  antifoul: 0x9b4a3e, hull: 0x2f4a72, stripe: 0xd2453a, white: 0xf4f2ec, deck: 0x9aa39f, deckLight: 0xc9cdcd,
  // Autodeck: Gehsteg, helle Wände mit gelbem Stoßband, Spanten, Decke mit Querträgern und Leuchten
  walk: 0xa9aeb0, lining: 0xe3e6e4, safety: 0xf2c94a, rib: 0xcdd2d1, ceiling: 0xd9dddc, beam: 0xc3c8c8, lamp: 0xfff4d6,
  visorIn: 0x8f969a, visorBelow: 0x4d6a92, steel: 0x8a8f96, steelDark: 0x5d6168, rail: 0xeeeeea,
  funnel: 0xd2453a, soot: 0x3a3d42, boat: 0xf08a2c, door: 0x7d93a6, exit: 0x3fbf6a, red: 0xd2453a,
  glass: PAL.glassDark, glassLight: PAL.glass,
  // an Land: Beton, Dach, Kabinen, Gebäude
  concrete: 0xcfcac0, post: 0xb9bec4, canopy: 0xeeebe4, soffit: 0xd8d2c4, warm: 0xfff1c9, booth: 0xf2f0ea, boothRoof: 0x6f7880,
  panel: 0xe4e6e3, frame: 0x9aa3a8, mast: 0xb3b9be, bollard: 0x3f4349, bollardTop: 0xf2c94a, ring: 0xf08a2c,
  // Boden: Vorfeld in zwei Tönen, Linien, Kaikante, Kaimauer
  apron: [0xc5c1b7, 0xc2beb4, 0xc4c0b6, 0xc1bdb3], markWhite: 0xf7f5ee, markYellow: 0xf2c94a, coping: 0xded6c6, quay: 0xa69e92, quayWet: 0x5f5b55,
};
const defs = {};
const UP = [0, 1, 0];
const DOWN = [0, -1, 0];

/** Viereck p0 … p3, dessen Vorderseite nach n zeigt (der Umlauf wird danach gerichtet). */
function face(part, p0, p1, p2, p3, n, col, o) {
  const ux = p1[0] - p0[0];
  const uy = p1[1] - p0[1];
  const uz = p1[2] - p0[2];
  const vx = p3[0] - p0[0];
  const vy = p3[1] - p0[1];
  const vz = p3[2] - p0[2];
  const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
  if (d < 0) part.quad(p0, p3, p2, p1, col, o);
  else part.quad(p0, p1, p2, p3, col, o);
}
/** Dreieck p0, p1, p2, dessen Vorderseite nach n zeigt. */
function face3(part, p0, p1, p2, n, col, o) {
  const ux = p1[0] - p0[0];
  const uy = p1[1] - p0[1];
  const uz = p1[2] - p0[2];
  const vx = p2[0] - p0[0];
  const vy = p2[1] - p0[1];
  const vz = p2[2] - p0[2];
  const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
  if (d < 0) part.tri(p0, p2, p1, col, o);
  else part.tri(p0, p1, p2, col, o);
}
/** Waagerechtes Rechteck x0 … x1 × z0 … z1 in Höhe y, nach oben (down: nach unten). */
function flat(part, x0, x1, z0, z1, y, col, down = false, o) {
  face(part, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], down ? DOWN : UP, col, o);
}
/** Senkrechtes Rechteck in der Ebene x (y0 … y1, z0 … z1), Vorderseite nach sx (±1). */
function wallX(part, x, y0, y1, z0, z1, sx, col, o) {
  face(part, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [sx, 0, 0], col, o);
}
/** Senkrechtes Rechteck in der Ebene z (x0 … x1, y0 … y1), Vorderseite nach sz (±1). */
function wallZ(part, z, x0, x1, y0, y1, sz, col, o) {
  face(part, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, sz], col, o);
}
/** Geländer von a nach b (je [x, z]) in Höhe y: Pfosten, Handlauf und ein Zwischenstab. */
function railing(b, a, c, y, h = 1.1) {
  const { F } = b;
  const dx = c[0] - a[0];
  const dz = c[1] - a[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.5) return;
  b.at((a[0] + c[0]) / 2, y, (a[1] + c[1]) / 2, Math.atan2(dx, dz), () => {
    F.box(0, h - 0.06, 0, 0.07, 0.06, len, C.rail);
    F.box(0, h * 0.5, 0, 0.04, 0.04, len, C.rail);
    const n = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i <= n; i++) F.box(0, 0, -len / 2 + (len * i) / n, 0.05, h - 0.06, 0.05, C.rail, { skip: 'tb' });
  });
}
/**
 * Fensterband der Länge len auf der Wandebene um x = 0: nah einzelne Scheiben, fern ein Band. Nachts brennt in drei von
 * sieben Scheiben Licht wie in den Häusern der Orte, nah und fern in denselben; licht: false bleibt dunkel.
 */
function scheiben(b, len, y, h, near, pane, licht) {
  const n = Math.max(1, Math.floor((len - 0.6) / (pane + 0.35)));
  const step = (len - 0.6) / n;
  if (!near) b.glasband(0, y, 0, len - 0.8, h, C.glass, n, { g: [1.1, 0.82], licht });
  else for (let i = 0; i < n; i++) b.G.rect(-len / 2 + 0.3 + step * (i + 0.5), y, 0, step - 0.35, h, C.glass, { g: [1.12, 0.8], licht: licht && b.brennt(i, y) });
}
/** Fensterband an der Wand x = sx · w (Vorderseite nach außen) von z0 bis z1. */
function windowsX(b, sx, w, z0, z1, y, h, near, pane = 1.7, licht = true) {
  b.at(sx * (w + 0.012), 0, (z0 + z1) / 2, sx * Math.PI / 2, () => scheiben(b, Math.abs(z1 - z0), y, h, near, pane, licht));
}
/** Dasselbe an der Wand z (Vorderseite nach sz) von x0 bis x1. */
function windowsZ(b, sz, z, x0, x1, y, h, near, pane = 1.7, licht = true) {
  b.at((x0 + x1) / 2, 0, z + sz * 0.012, sz > 0 ? 0 : Math.PI, () => scheiben(b, Math.abs(x1 - x0), y, h, near, pane, licht));
}

// =================================================================================================================
// 1. Fähre: zwei Hälften zu 74 m, 21 m breit; Autodeck 5,6 m hoch über der ganzen Länge, darüber drei Decks mit
// Fensterbändern, Rettungsboote, Schornstein (Heck) bzw. Brücke mit Nocken und Radarmast (Bug)
// =================================================================================================================
/** Klappe auf dem Kai (Heck- bzw. Bugrampe): flache Stahlplatte über der Fahrbahn, an Seilen zum Schiff. */
function ramp(b, zQ, dQ, near) {
  const { F } = b;
  const w = 3.45;
  const R = S.ramp;
  const z1 = zQ + dQ * R;
  const zc = z1 - dQ * 0.45;
  const lo = Math.min(zQ, zc);
  const hi = Math.max(zQ, zc);
  // Platte 3,5 cm über dem Asphalt, am Ende abgeschrägt; Seitenkanten
  flat(F, -w, w, lo, hi, 0.035, C.steel);
  face(F, [-w, 0.035, zc], [w, 0.035, zc], [w, 0.004, z1], [-w, 0.004, z1], [0, 1, dQ * 0.08], mix(C.steel, 0xffffff, 0.12));
  for (const s of [-1, 1]) wallX(F, s * w, 0.0, 0.035, lo, hi, s, C.steelDark);
  if (!near) return;
  for (const s of [-1, 1]) F.box(s * (w - 0.06), 0.035, (lo + hi) / 2, 0.12, 0.16, hi - lo, C.steelDark, { skip: 'b' });
  for (let k = 0.55; k < R - 0.7; k += 0.55) F.box(0, 0.035, zQ + dQ * k, 2 * w - 0.4, 0.018, 0.07, mix(C.steel, C.steelDark, 0.5), { skip: 'b' });
  // Scharnier am Schiff, Seile von Augen an den Ecken der Klappe hinauf an die Stirn des Decks. Die Augen ragen über
  // den Bordstein hinaus, die Seile laufen ganz außerhalb der Fahrbahn (terminal-test: Lichtraum; an den Ecken der
  // Klappe selbst stand das Seil 0,35 m innerhalb der Fahrbahn bis 0,56 m hoch)
  b.xf([0, 0.07, zQ], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -w, 0, 0.09, 0.09, 2 * w, C.steelDark, { seg: 8, bottom: true }));
  const zA = zQ + dQ * (R - 1.0);
  for (const s of [-1, 1]) {
    F.box(s * (w + 0.12), 0.13, zA, 0.3, 0.16, 0.22, C.steelDark);
    F.rod([s * (w + 0.2), 0.27, zA], [s * (IN - 0.5), S.top - 0.2, zQ - dQ * 0.15], 0.035, C.steelDark, { seg: 4 });
  }
}

/** Bugvisier, hochgeklappt um das Scharnier an der Oberkante des Bugs (Stirn bei zQ, nach −z). */
// (ang 1,40 rad: Die Unterkante hängt 5,2 m über dem Kai, über der Orbit-Kamera, die bis 4,8 m steigt; mit 1,22 waren es 4,2)
const VISOR = S.visor;
function visor(b, zQ, near) {
  const { F } = b;
  const top = S.top;
  const secs = near ? [0, 0.28, 0.52, 0.72, 0.87, 1] : [0, 0.5, 1];
  const half = (t) => S.beam * (1 - 0.86 * Math.pow(t, 1.7));
  const bot = (t) => VISOR.bot + 3.4 * t * t;
  const bands = [[-9, 1.0, C.hull], [1.0, 1.45, C.stripe], [1.45, top, C.white]];
  b.xf([0, top, zQ], [VISOR.ang, 0, 0], 1, () => {
    // Punkt (x, Höhe y über dem Wasser … wie am Rumpf, t längs von der Stirn zur Spitze) im Rahmen des Scharniers
    const P = (x, y, t) => [x, y - top, -VISOR.len * t];
    for (let i = 0; i + 1 < secs.length; i++) {
      const t0 = secs[i];
      const t1 = secs[i + 1];
      const w0 = half(t0);
      const w1 = half(t1);
      const b0 = bot(t0);
      const b1 = bot(t1);
      for (const s of [-1, 1]) {
        for (const [ya, yb, col] of bands) {
          const lo0 = Math.max(b0, ya);
          const lo1 = Math.max(b1, ya);
          const hi0 = Math.max(lo0, Math.min(top, yb));
          const hi1 = Math.max(lo1, Math.min(top, yb));
          if (hi0 - lo0 < 1e-3 && hi1 - lo1 < 1e-3) continue;
          face(F, P(s * w0, lo0, t0), P(s * w1, lo1, t1), P(s * w1, hi1, t1), P(s * w0, hi0, t0), [s, 0, 0], col);
        }
      }
      // Unterseite (hochgeklappt zeigt sie zum Kai): etwas heller als der Rumpf, sonst ein dunkler Block
      face(F, P(-w0, b0, t0), P(w0, b0, t0), P(w1, b1, t1), P(-w1, b1, t1), [0, -1, 0], C.visorBelow);
      face(F, P(-w0, top, t0), P(w0, top, t0), P(w1, top, t1), P(-w1, top, t1), UP, C.deck);
    }
    const w1 = half(1);
    face(F, P(-w1, bot(1), 1), P(w1, bot(1), 1), P(w1, top, 1), P(-w1, top, 1), [0, 0, -1], C.white);
    // die offene Seite zum Schiff: innen grau
    face(F, P(-half(0), bot(0), 0), P(half(0), bot(0), 0), P(half(0), top, 0), P(-half(0), top, 0), [0, 0, 1], C.visorIn);
    if (near) {
      F.box(0, -0.37, -VISOR.len * 0.97, 0.5, 0.35, 0.5, C.steelDark);
      // Spanten auf der Unterseite
      for (const t of [0.3, 0.55, 0.78]) {
        const w = half(t) - 0.4;
        const yb = bot(t) - top - 0.06;
        F.box(0, yb - 0.18, -VISOR.len * t, 2 * w, 0.18, 0.3, mix(C.visorBelow, 0x000000, 0.15), { skip: 't' });
      }
    }
  });
  if (!near) return;
  // zwei Hydraulikzylinder vom Vordeck an das Visier
  const t = 0.45;
  const yv = top + VISOR.len * t * Math.sin(VISOR.ang);
  const zv = zQ - VISOR.len * t * Math.cos(VISOR.ang);
  for (const s of [-1, 1]) F.rod([s * 3.4, top, zQ + 6.5], [s * 3.4, yv, zv], 0.16, C.steelDark, { seg: 6 });
}

/** Rettungsboot (orange, weiße Haube) in seinen Davits, Mitte des Bodens bei (x, y, z), längs z. */
function lifeboat(b, x, y, z, near) {
  const { F } = b;
  F.rbox(x, y, z, 2.4, 1.2, 7.6, 1.0, C.boat, { seg: near ? 3 : 1, bottom: true });
  F.rbox(x, y + 1.2, z, 2.1, 0.95, 6.2, 0.9, C.white, { seg: near ? 3 : 1 });
  if (!near) return;
  for (const dz of [-2.6, 2.6]) {
    const sx = Math.sign(x);
    F.box(x - sx * 1.2, y - 0.6, z + dz, 0.22, 3.2, 0.22, C.rail, { skip: 'b' });
    F.box(x, y + 2.45, z + dz, 2.6, 0.2, 0.2, C.rail);
  }
}

function ferry(b, bow) {
  const { F, L } = b;
  const near = !b.lod;
  const Ln = S.len;
  const B = S.beam;
  const D = S.deck;
  const Tp = S.top;
  const zA = -Ln;
  const zB = 0;
  // Ende am Kai (offen, mit Klappe) und die Richtung vom Schiff zum Kai
  const zQ = bow ? -Ln : 0;
  const dQ = bow ? -1 : 1;
  // Unter der Decke alle 4 m ein Querträger, dazwischen Leuchten, über den Übergang hinweg gleichmäßig: Genau dort steht einer (er
  // gehört zum Heck), und nach 2 m kommt in beiden Hälften die erste Leuchte (auch im Lack des Tesla, terminalplan.js LEUCHTEN)
  const zBalken = zA + (bow ? 2 : 0);
  const zLeuchte = zA + (bow ? 4 : 2);
  // --- Rumpf: Außenhaut in Farbbändern, Stirn der Wände am Kai, Gehsteg, Wände des Autodecks, Decke -------------
  const bands = near ? [[S.keel, -1.3, C.antifoul], [-1.3, 1.0, C.hull], [1.0, 1.45, C.stripe], [1.45, Tp, C.white]] : [[S.keel, 1.0, C.hull], [1.0, 1.45, C.stripe], [1.45, Tp, C.white]];
  for (const s of [-1, 1]) {
    for (const [y0, y1, col] of bands) {
      wallX(F, s * B, y0, y1, zA, zB, s, col);
      wallZ(F, zQ, s * IN, s * B, y0, y1, dQ, col);
    }
    // Gehsteg zwischen Gehweg und Wand, seine Stirn an der Öffnung
    flat(F, Math.min(s * WALK, s * IN), Math.max(s * WALK, s * IN), zA, zB, 0.12, C.walk);
    wallZ(F, zQ, s * WALK, s * IN, -0.5, 0.12, dQ, C.walk);
    // Wand des Autodecks: unten das gelbe Stoßband
    wallX(F, s * IN, 0.12, 0.95, zA, zB, -s, C.safety);
    wallX(F, s * IN, 0.95, D, zA, zB, -s, C.lining);
    if (near) {
      // (Spanten bis unter die Querträger der Decke, die bei denselben z liegen)
      for (let z = zBalken; z < zB - 1; z += 4) F.box(s * (IN - 0.12), 0.95, z, 0.24, D - 1.4, 0.3, C.rib, { skip: s > 0 ? 'tbr' : 'tbl' });
      // Türen zu den Treppenhäusern, darüber das grüne Notausgangszeichen
      for (const z of [zA + 15, zA + 51]) {
        b.at(s * (IN - 0.01), 0, z, -s * Math.PI / 2, () => {
          b.G.rect(0, 0.12, 0, 1.1, 2.1, C.door);
          L.rect(0, 2.45, 0, 0.5, 0.22, C.exit);
        });
      }
    }
  }
  // unter dem Autodeck die Stirn des Rumpfs am Kai (darüber liegt die Fahrbahn; ohne sie sähe man vom Kai aus unter
  // der Fahrbahn hindurch von innen auf die Bordwand)
  // (unter den Gehstegen erst ab deren Stirn, die bis −0,5 m reicht: sonst lägen beide in einer Ebene)
  wallZ(F, zQ, -WALK, WALK, S.keel, 0, dQ, C.hull);
  for (const s of [-1, 1]) wallZ(F, zQ, Math.min(s * WALK, s * IN), Math.max(s * WALK, s * IN), S.keel, -0.5, dQ, C.hull);
  // Decke des Autodecks mit Querträgern; dazwischen Leuchten
  flat(F, -IN, IN, zA, zB, D, C.ceiling, true);
  if (near) {
    for (let z = zBalken; z < zB - 1; z += 4) F.box(0, D - 0.45, z, 2 * IN, 0.45, 0.3, C.beam, { skip: 'tlr' });
    for (let z = zLeuchte; z < zB - 1; z += 4) for (const x of [-6.4, -2.2, 2.2, 6.4]) flat(L, x - 0.7, x + 0.7, z - 0.15, z + 0.15, D - 0.012, C.lamp, true);
  }
  // Hauptdeck oben, Stirn über der Öffnung
  flat(F, -B, B, zA, zB, Tp, C.deck);
  wallZ(F, zQ, -IN, IN, D, Tp, dQ, C.white);
  ramp(b, zQ, dQ, near);

  // --- Aufbauten: drei Decks; am Heck offen bis 22 m vor dem Kai, am Bug bis 26 m hinter dem Übergang ------------
  const sup = bow
    ? [{ y0: Tp, y1: 9.0, w: 10.0, z0: 0, z1: -28 }, { y0: 9.0, y1: 11.8, w: 8.6, z0: 0, z1: -27 }, { y0: 11.8, y1: 14.2, w: 8.6, z0: 0, z1: -26 }]
    : [{ y0: Tp, y1: 9.0, w: 10.0, z0: -22, z1: -Ln }, { y0: 9.0, y1: 11.8, w: 8.6, z0: -24, z1: -Ln }, { y0: 11.8, y1: 14.2, w: 8.6, z0: -32, z1: -Ln }];
  // am Übergang (Bug: vorne +z, Heck: hinten −z) keine Stirn
  const skipM = bow ? 'bf' : 'bk';
  for (const d of sup) {
    F.box(0, d.y0, (d.z0 + d.z1) / 2, 2 * d.w, d.y1 - d.y0, d.z0 - d.z1, C.white, { skip: skipM, g: [0.94, 1.02] });
    const yw = d.y0 + 0.75;
    const hw = d.y1 - d.y0 - 1.35;
    for (const s of [-1, 1]) windowsX(b, s, d.w, d.z0 - 0.6, d.z1, yw, hw, near);
    // Stirn zum offenen Deck: Fenster (Heck: Salon nach achtern, Bug: nach vorn)
    if (bow) windowsZ(b, -1, d.z1, -d.w, d.w, yw, hw, near, 2.4);
    else windowsZ(b, 1, d.z0, -d.w, d.w, yw, hw, near, 2.4);
    // Kante des Dachs
    // (am Bug endet sie 2 cm vor der Stirn des Decks: Auf dem obersten steht dort die Brücke mit ihrer Stirn in derselben Ebene)
    // (am Heck reicht sie nur am offenen Ende 7 cm über die Stirn, nicht über den Übergang in die Kante der Bug-Hälfte)
    // (unten zu: Sie steht 7 cm über die Wände, und von unten sah man durch diesen Rand in den Himmel; ihr Boden liegt in
    // der Ebene des Dachs, aber nach unten gerichtet – die beiden flimmern nicht, eine ist immer abgewandt)
    if (near) F.box(0, d.y1, (d.z0 + d.z1) / 2 + (bow ? 0.01 : 0.035), 2 * d.w + 0.14, 0.18, d.z0 - d.z1 + (bow ? -0.02 : 0.07), C.deckLight, { skip: bow ? 'f' : 'k' });
  }
  // Rettungsboote auf dem Dach des untersten Aufbaus, an beiden Seiten: frei vor der Wand von Deck 2 (±8,6 m), die
  // Davits außen davor, das Boot über der Kante von Deck 1
  for (const s of [-1, 1]) for (const z of bow ? [-15] : [-36, -46, -56]) lifeboat(b, s * 9.95, 9.2, z, near);
  if (bow) {
    // Brücke mit Nocken über die Bordwand hinaus, Fenster nach vorn und an den Enden der Nocken; Radarmast
    F.box(0, 14.2, -21, 17.2, 2.7, 10, C.white, { skip: 'b' });
    // (die Nocken ragen über den Aufbau hinaus bis an die Bordwand: unten zu, wo sie überstehen – sonst sah man von der
    // Seite unten durch sie hindurch in den Himmel; über dem Aufbau liegt unter ihnen schon die Kante seines Dachs, dort
    // bliebe ein zweiter Boden in derselben Ebene, Z-Fighting)
    for (const s of [-1, 1]) {
      F.box(s * 10.5, 14.2, -24, 3.8, 2.7, 4, C.white, { skip: 'b' + (s > 0 ? 'l' : 'r') });
      flat(F, s > 0 ? 8.67 : -12.4, s > 0 ? 12.4 : -8.67, -22, -26, 14.2, C.white, true);
    }
    // (die Brücke bleibt nachts dunkel, wie auf jedem Schiff: Sonst sähe man von dort nicht hinaus)
    windowsZ(b, -1, -26, -12.4, 12.4, 15.1, 1.35, near, 1.2, false);
    for (const s of [-1, 1]) {
      b.at(s * 12.41, 0, -24, s * Math.PI / 2, () => b.G.rect(0, 15.1, 0, 3.2, 1.35, C.glass, { g: [1.12, 0.8] }));
      windowsX(b, s, 8.6, -16.4, -22, 15.1, 1.35, near, 1.2, false);
    }
    F.box(0, 16.9, -21, 17.4, 0.2, 10.2, C.deckLight);
    F.cyl(0, 17.1, -19, 0.2, 0.13, 7.2, C.rail, { seg: near ? 8 : 5 });
    F.box(0, 22.0, -19, 3.4, 0.16, 0.16, C.rail);
    F.box(0, 22.9, -19, 3.0, 0.22, 0.5, C.soot);
    if (near) {
      F.box(0, 22.2, -19, 0.3, 0.7, 0.3, C.steelDark);
      L.ball(0, 24.35, -19, 0.12, 0xfff7e0, { ws: 6, hs: 4, flat: true });
    }
    // Vordeck: Winden, Poller, ein Mast mit Topplicht
    F.cyl(0, Tp, -64, 0.16, 0.11, 8.5, C.rail, { seg: near ? 8 : 5 });
    if (near) {
      L.ball(0, Tp + 8.6, -64, 0.14, 0xfff7e0, { ws: 6, hs: 4, flat: true });
      for (const s of [-1, 1]) {
        b.xf([s * 4.2, Tp + 0.75, -67], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.9, 0, 0.55, 0.55, 1.8, C.steelDark, { seg: 10, bottom: true }));
        F.box(s * 4.2, Tp, -67, 2.2, 0.4, 1.4, C.steel);
        for (const z of [-34, -48, -60]) for (const dz of [-0.35, 0.35]) F.cyl(s * 9.4, Tp, z + dz, 0.16, 0.16, 0.6, C.soot, { seg: 8 });
      }
      for (const s of [-1, 1]) railing(b, [s * (B - 0.12), -28], [s * (B - 0.12), -Ln + 0.4], Tp);
    }
    visor(b, zQ, near);
  } else {
    // Schornstein auf dem obersten Deck: rot mit schwarzer Kappe
    F.rbox(0, 14.2, -60, 4.4, 6.6, 8.0, 1.4, C.funnel, { seg: near ? 3 : 1 });
    F.rbox(0, 20.8, -60, 4.46, 1.2, 8.06, 1.43, C.soot, { seg: near ? 3 : 1 });
    if (near) {
      // offenes Achterdeck: Winden, Poller, Geländer ringsum
      for (const s of [-1, 1]) {
        b.xf([s * 5.0, Tp + 0.75, -9], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.9, 0, 0.55, 0.55, 1.8, C.steelDark, { seg: 10, bottom: true }));
        F.box(s * 5.0, Tp, -9, 2.2, 0.4, 1.4, C.steel);
        for (const z of [-3, -15]) for (const dz of [-0.35, 0.35]) F.cyl(s * 9.4, Tp, z + dz, 0.16, 0.16, 0.6, C.soot, { seg: 8 });
        railing(b, [s * (B - 0.12), -0.12], [s * (B - 0.12), -21.6], Tp);
      }
      railing(b, [-B + 0.12, -0.12], [B - 0.12, -0.12], Tp);
      // Geländer auf dem Sonnendeck (Dach des mittleren Decks hinter dem obersten)
      railing(b, [-8.45, -24.1], [8.45, -24.1], 11.98);
    }
  }
  // (keel: der Rumpf reicht unter den Boden bis in das Becken, citykit-test)
  return { w: 2 * B, d: Ln, h: bow ? 24.5 : 22, centre: false, keel: S.keel };
}

defs.faehre_heck = { kind: 'terminal', far: true, low: 1, make: (b) => ferry(b, false) };
defs.faehre_bug = { kind: 'terminal', far: true, low: 1, make: (b) => ferry(b, true) };

// =================================================================================================================
// 2. Abfertigung: Dach über Straße und Gehwegen (20,8 × 12 m, lichte Höhe 5,6 m), Spursignale; Kabine mit Schranke
// =================================================================================================================
/** Spursignal über einer Spur: dunkler Kasten, grüner Pfeil nach unten (frei) oder rotes Kreuz (gesperrt). */
function laneSignal(b, x, y, z, frei) {
  const { F, L } = b;
  F.box(x, y, z - 0.08, 0.9, 0.9, 0.16, C.soot);
  b.at(x, y + 0.45, z + 0.005, 0, () => {
    if (frei) {
      L.rect(0, -0.05, 0, 0.12, 0.42, C.exit);
      L.poly([[-0.26, 0, 0], [0.26, 0, 0], [0, -0.3, 0]].map(([px, py]) => [px, py - 0.04, 0]), C.exit, { flat: true });
    } else {
      for (const a of [Math.PI / 4, -Math.PI / 4]) b.xf([0, 0, 0], [0, 0, a], 1, () => L.rect(0, -0.32, 0, 0.12, 0.64, 0xe5483a));
    }
  });
}
const DACH = { w: TERM.dach.w, d: TERM.dach.d, y: TERM.dach.y, post: 10.0 };
defs.checkin_dach = {
  kind: 'terminal', far: true, tints: [0xffffff],
  make(b) {
    const { T, F, L } = b;
    const near = !b.lod;
    const { w, d, y } = DACH;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      F.cyl(sx * DACH.post, 0, sz * 4.2, 0.34, 0.34, 0.25, C.concrete, { seg: near ? 10 : 6 });
      F.cyl(sx * DACH.post, 0.25, sz * 4.2, 0.2, 0.2, y - 0.25, C.post, { seg: near ? 10 : 6, top: false });
    }
    F.rbox(0, y, 0, w, 0.95, d, 0.25, C.canopy, { seg: near ? 2 : 1, ks: [0.86, 1] });
    // Untersicht: nur die Fläche unten (ohne Mantel, der sonst 2 mm hoch in den Seiten des Dachs läge)
    L.rbox(0, y, 0, w, 0.002, d, 0.25, C.soffit, { seg: near ? 2 : 1, top: false, bottom: true, flat: true, sides: false });
    // Band in der Farbe der Überfahrt (die Kante des Dachs)
    T.rbox(0, y + 0.25, 0, w + 0.08, 0.55, d + 0.08, 0.27, 0xffffff, { seg: near ? 2 : 1, top: false });
    if (near) {
      for (const x of [-6, -2, 2, 6]) for (const z of [-3.5, 0, 3.5]) flat(L, x - 1.1, x + 1.1, z - 0.3, z + 0.3, y - 0.012, C.warm, true);
      // Spursignale: wer zur Überfahrt fährt, sieht auf seiner Spur den grünen Pfeil, auf der Gegenspur das rote Kreuz
      for (const sz of [-1, 1]) {
        // (verkleinert dicht unter dem Dach: Unterkante 5,05 m, über der Orbit-Kamera, die bis 4,8 m steigt)
        b.at(0, 0, sz * (d / 2 - 0.4), sz > 0 ? 0 : Math.PI, () => {
          b.xf([1.8, y - 0.55, 0], [0, 0, 0], 0.55, () => laneSignal(b, 0, 0, 0, true));
          b.xf([-1.8, y - 0.55, 0], [0, 0, 0], 0.55, () => laneSignal(b, 0, 0, 0, false));
        });
      }
    }
    return { w: w + 0.1, d: d + 0.1, h: y + 1.0, centre: true };
  },
  /** opts: { title (Text auf dem Band zur Einfahrt), col (Farbe des Bands) } */
  extras(kit, o = {}) {
    const title = o.title ?? 'Abfertigung';
    const col = '#' + (o.col ?? 0x2f6fb0).toString(16).padStart(6, '0');
    const m = textPanel(kit.core, 'term-dach:' + title + col, 9.0, 0.5, 512, (c, cw, ch) => {
      c.fillStyle = col;
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#f7f5ee';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      fitFont(c, title, Math.round(ch * 0.74), cw - 24);
      c.fillText(title, cw / 2, ch * 0.54);
    });
    m.position.set(0, DACH.y + 0.525, DACH.d / 2 + 0.045);
    return [m];
  },
};

defs.checkin_kabine = {
  kind: 'terminal', far: true,
  make(b) {
    const { F, G } = b;
    const near = !b.lod;
    F.rbox(0, 0, 0, 1.6, 2.5, 3.0, 0.12, C.booth, { seg: near ? 2 : 1, ks: [0.9, 1] });
    F.rbox(0, 2.5, 0, 2.1, 0.22, 3.6, 0.12, C.boothRoof, { seg: near ? 2 : 1, bottom: true });
    // Schalter zur Fahrbahn (−x), kleine Fenster an den Enden, Tür hinten
    // (nachts hell: Dort sitzt jemand)
    b.at(-0.8, 0, 0, -Math.PI / 2, () => G.rect(0, 1.0, 0.012, 2.4, 1.15, C.glassLight, { g: [1.12, 0.8], licht: true }));
    for (const sz of [-1, 1]) b.at(0, 0, sz * 1.5, sz > 0 ? 0 : Math.PI, () => G.rect(0, 1.0, 0.012, 1.1, 1.15, C.glassLight, { g: [1.12, 0.8], licht: true }));
    b.at(0.8, 0, 0.6, Math.PI / 2, () => G.rect(0, 0.04, 0.012, 0.85, 2.05, C.door));
    // Schranke an der Fahrbahn, offen: der Baum steht schräg nach oben
    F.box(-1.05, 0, 1.3, 0.34, 1.0, 0.34, C.booth, { skip: 'b' });
    if (near) {
      const a = 1.38;
      const p0 = [-1.05, 0.92, 1.3];
      for (let i = 0; i < 6; i++) {
        const r0 = 0.15 + i * 0.52;
        const r1 = r0 + 0.52;
        F.rod([p0[0] - Math.cos(a) * r0, p0[1] + Math.sin(a) * r0, p0[2]], [p0[0] - Math.cos(a) * r1, p0[1] + Math.sin(a) * r1, p0[2]], 0.05, i % 2 ? C.white : C.red, { seg: 5 });
      }
    }
    return { w: 2.1, d: 3.6, h: 3.4, centre: true };
  },
};

// =================================================================================================================
// 3. Terminalgebäude: zweigeschossig 30 × 16 m mit Glasfront, Band in der Farbe der Überfahrt, Vordach, Name
// =================================================================================================================
const HAUS = { w: 30, d: 16, h: 8.6 };
defs.terminalhaus = {
  kind: 'terminal', far: true, tints: [0xffffff],
  make(b) {
    const { T, F, G, L } = b;
    const near = !b.lod;
    const { w, d, h } = HAUS;
    F.box(0, 0, -d / 2, w, h, d, C.panel, { skip: 'b', g: [0.9, 1.02] });
    // Band oben ringsum (Farbe der Überfahrt) und die Kante des Flachdachs
    T.box(0, h - 1.3, -d / 2, w + 0.1, 1.3, d + 0.1, 0xffffff, { skip: 'tb' });
    F.box(0, h, -d / 2, w + 0.3, 0.25, d + 0.3, C.frame);
    if (near) for (const [x, z] of [[-8, -6], [4, -9], [10, -5]]) F.rbox(x, h + 0.25, z, 2.4, 1.2, 2.0, 0.2, C.post, { seg: 1, ks: [0.9, 1] });
    // Glasfront über zwei Geschosse, Pfosten dazwischen; in der Mitte die Tür
    const cols = 11;
    const cw = 2.4;
    for (let i = 0; i < cols; i++) {
      const x = -((cols - 1) / 2) * cw + i * cw;
      for (const [y0, hh] of [[0.25, 3.3], [4.05, 2.9]]) {
        const door = i === (cols - 1) / 2 && y0 < 1;
        // (nachts: die Halle unten hell wie ein Schaufenster, oben die Büros)
        G.rect(x, y0, 0.02, cw - 0.16, hh, door ? C.glass : C.glassLight, { g: [1.12, 0.8], licht: y0 < 1 || b.brennt(x, y0) });
      }
      if (near) F.box(x - cw / 2, 0, 0.05, 0.12, h - 1.3, 0.1, C.frame, { skip: 'bk' });
    }
    if (near) F.box(cols * cw / 2, 0, 0.05, 0.12, h - 1.3, 0.1, C.frame, { skip: 'bk' });
    // (der Riegel 1 cm vor den Pfosten: sonst lägen ihre Vorderseiten in einer Ebene)
    F.box(0, 3.7, 0.06, w - 2.6, 0.3, 0.1, C.frame, { skip: 'k' });
    // Seiten und Rückseite: Fensterbänder in beiden Geschossen
    for (const y of [1.0, 4.3]) {
      for (const s of [-1, 1]) windowsX(b, s, w / 2, -1, -d + 1, y, 1.6, near, 1.4);
      windowsZ(b, -1, -d, -w / 2 + 1, w / 2 - 1, y, 1.6, near, 1.4);
    }
    // Vordach über dem Eingang
    F.box(0, 3.15, 1.6, 9, 0.3, 3.2, C.frame, { g: [0.86, 1] });
    for (const s of [-1, 1]) F.cyl(s * 4.1, 0, 2.9, 0.09, 0.09, 3.15, C.post, { seg: near ? 8 : 5 });
    if (near) for (const x of [-3, 0, 3]) flat(L, x - 0.5, x + 0.5, 1.2, 2.0, 3.138, C.warm, true);
    return { w, d: d + 3.2, h: h + 1.5 };
  },
  /** opts: { title (Name über dem Eingang, z. B. 'Fährterminal'), col (Farbe des Bands) } */
  extras(kit, o = {}) {
    const title = o.title ?? 'Terminal';
    const col = '#' + (o.col ?? 0x2f6fb0).toString(16).padStart(6, '0');
    const m = textPanel(kit.core, 'term-haus:' + title + col, 16, 1.0, 512, (c, cw, ch) => {
      c.fillStyle = col;
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#f7f5ee';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      fitFont(c, title, Math.round(ch * 0.74), cw - 30);
      c.fillText(title, cw / 2, ch * 0.54);
    });
    m.position.set(0, HAUS.h - 0.65, 0.07);
    return [m];
  },
};

// =================================================================================================================
// 4. Flutlichtmast (25 m), Poller und Rettungsring an der Kante des Kais
// =================================================================================================================
defs.flutlichtmast = {
  kind: 'terminal', far: true,
  make(b) {
    const { F, L } = b;
    const near = !b.lod;
    F.cyl(0, 0, 0, 0.5, 0.5, 0.3, C.concrete, { seg: near ? 10 : 6 });
    F.lathe(0, 0.3, 0, [[0.32, 0], [0.17, 24]], C.mast, { seg: near ? 10 : 6, top: false });
    F.box(0, 24.2, 0, 3.4, 0.24, 0.3, C.mast);
    for (const sz of [-1, 1]) {
      for (const x of [-1.2, 0, 1.2]) {
        b.xf([x, 24.5, sz * 0.32], [-0.45 * sz, sz > 0 ? 0 : Math.PI, 0], 1, () => {
          F.box(0, -0.25, -0.1, 0.8, 0.5, 0.28, C.soot);
          if (near) L.rect(0, -0.2, 0.045, 0.68, 0.4, C.lamp);
        });
      }
    }
    return { w: 3.4, d: 1.4, h: 25, centre: true, flutlicht: true };
  },
};
defs.poller = {
  kind: 'terminal', far: true,
  make(b) {
    const seg = b.lod ? 5 : 8;
    b.F.lathe(0, 0, 0, [[0.24, 0], [0.2, 0.06], [0.15, 0.34], [0.25, 0.44], [0.25, 0.52], [0.05, 0.58]], [C.bollard, C.bollard, C.bollard, C.bollardTop, C.bollardTop], { seg, ks: [0.85, 0.9, 1, 1, 1.05, 1] });
    return { w: 0.5, d: 0.5, h: 0.6, centre: true };
  },
};
defs.rettungsring = {
  kind: 'terminal', far: true,
  make(b) {
    const { F } = b;
    const near = !b.lod;
    F.box(0, 0, 0, 0.12, 1.25, 0.12, C.post, { skip: 'b' });
    F.box(0, 1.25, 0.02, 0.95, 0.95, 0.12, C.white);
    b.xf([0, 1.72, 0.16], [Math.PI / 2, 0, 0], 1, () => {
      const n = near ? 8 : 4;
      for (let i = 0; i < n; i++) F.torus(0, 0, 0, 0.33, 0.075, i % 2 ? C.white : C.ring, { seg: near ? 3 : 2, tube: near ? 5 : 3, a0: (i / n) * Math.PI * 2, a1: ((i + 1) / n) * Math.PI * 2 });
    });
    return { w: 1.0, d: 0.5, h: 2.2, centre: true };
  },
};

// =================================================================================================================
// 5. Luftfracht: Frachthalle über der Straße, Frachtflugzeug mit hochgeklappter Nase, Hochlader, Containerzug,
// Schlepper, Tower. Ohne Namen, Zeichen oder Farben einer Fluglinie; das Leitwerk in einer unserer Farben.
// =================================================================================================================
const HALLE = { w: TERM.hall.w, h: TERM.hall.h, gate: 7.4 };
/** Frachtflugzeug: Rumpf (Radius r, Mitte in Höhe y), Scharnier der Nase (z), Nase, Rumpf bis zum Heck, halbe
 * Spannweite, Pfeilung, Höhe der Flügelwurzel, Winkel der hochgeklappten Nase, Kante des Laderaums (deck). */
const PLANE = { r: 3.2, y: 5.6, hinge: -8, nose: 8, len: 55, span: 31, sweep: 0.62, wingY: 3.7, nase: -1.15, deck: 3.96 };
const AIR = {
  hall: 0xcfd6dc, hallDark: 0xaeb7bf, roof: 0xb9c0c6, rackBlue: 0x3f6fa8, rackOrange: 0xf08a2c, uld: 0xc3c9ce, uldDark: 0x9aa3aa,
  pallet: 0xb98e5e, wrap: 0xe8e2d2, plane: 0xf2f3f4, belly: 0xd9dcdf, nacelle: 0xd5d9dd, hold: 0x5d6168, tyre: 0x45484e,
  loader: 0xf2c94a, tug: 0xf2c94a, tower: 0xe9e6df, cab: 0x5c6876,
};

defs.frachthalle = {
  kind: 'terminal', far: true, tints: [0xffffff],
  make(b) {
    const { T, F, L } = b;
    const near = !b.lod;
    const len = TERM.hall.len;
    const hw = HALLE.w / 2;
    const H = HALLE.h;
    const gh = HALLE.gate;
    // Stirnwand mit dem Tor über Fahrbahn und Gehwegen (lichte Weite ± TERM.inner); das andere Ende (Übergang) offen
    F.extrude([[-hw, 0], [-IN, 0], [-IN, gh], [IN, gh], [IN, 0], [hw, 0], [hw, H], [-hw, H]], -0.4, 0, AIR.hall, { g: [0.9, 1.03] });
    for (const s of [-1, 1]) F.box(s * (hw - 0.2), 0, -len / 2 - 0.2, 0.4, H, len - 0.4, AIR.hall, { skip: 'fkb', g: [0.9, 1.03] });
    // Dach mit Oberlichtbändern; Band in der Farbe der Überfahrt über dem Tor
    F.box(0, H, -len / 2, HALLE.w + 0.6, 0.7, len, AIR.roof, { skip: 'k' });
    if (near) for (const x of [-12, 0, 12]) flat(b.G, x - 1.4, x + 1.4, -len + 3, -3, H + 0.705, C.glassLight);
    T.box(0, H - 2.3, 0.06, HALLE.w + 0.1, 1.9, 0.12, 0xffffff, { skip: 'bk' });
    // aufgerolltes Tor, gelb-schwarze Kanten
    F.box(0, gh, -0.75, 2 * IN + 0.4, 0.8, 0.7, C.steelDark);
    if (near) {
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) F.box(s * (IN + 0.16), i * 0.6, 0.06, 0.3, 0.6, 0.12, i % 2 ? C.soot : C.safety, { skip: 'b' });
      // Wellblech: senkrechte Rippen an der Stirn
      for (let x = -hw + 1; x < hw - 0.5; x += 1.2) if (Math.abs(x) > IN + 0.6) F.box(x, 0, 0.03, 0.12, gh + 0.2, 0.06, AIR.hallDark, { skip: 'b' });
      for (let x = -hw + 1; x < hw - 0.5; x += 1.2) F.box(x, gh + 0.2, 0.03, 0.12, H - gh - 2.6, 0.06, AIR.hallDark, { skip: 'b' });
    }
    // innen: Binder und Leuchten unter dem Dach, Hochregale an den Seiten mit Containern und Paletten
    if (near) {
      for (let z = -4; z > -len + 1; z -= 6) {
        F.box(0, H - 1.0, z, HALLE.w - 0.8, 1.0, 0.3, C.steel, { skip: 'lr' });
        for (const x of [-15, -5, 5, 15]) flat(L, x - 1.6, x + 1.6, z - 3.15, z - 2.85, H - 0.012, C.lamp, true);
      }
    }
    for (const s of [-1, 1]) {
      const x0 = s * (hw - 4.6);
      const x1 = s * (hw - 0.5);
      const xm = (x0 + x1) / 2;
      if (!near) {
        F.box(xm, 0, -len / 2 - 2, Math.abs(x1 - x0), 9.6, len - 6, AIR.uldDark, { skip: 'b' });
        continue;
      }
      const bays = Math.floor((len - 4) / 2.8);
      for (let i = 0; i <= bays; i++) {
        const z = -2 - i * 2.8;
        for (const x of [x0, x1]) F.box(x, 0, z, 0.12, 9.6, 0.12, AIR.rackBlue, { skip: 'b' });
      }
      for (const y of [0.2, 2.6, 5.0, 7.4]) {
        if (y > 0.5) for (const x of [x0, x1]) F.box(x, y - 0.18, -len / 2, 0.1, 0.18, len - 4, AIR.rackOrange);
        for (let i = 0; i < bays; i++) {
          const z = -2 - (i + 0.5) * 2.8;
          const k = (i * 7 + Math.round(y) * 3 + (s > 0 ? 1 : 0)) % 5;
          if (k === 4) continue;
          // die Container über Augenhöhe sieht man von unten: Sie stehen nur auf den beiden Riegeln
          if (k < 2) F.rbox(xm, y, z, 3.2, 1.6, 2.3, 0.25, k ? AIR.uld : AIR.uldDark, { seg: 1, ks: [0.88, 1], bottom: y > 1 });
          else {
            F.box(xm, y, z, 3.0, 0.15, 2.2, AIR.pallet);
            F.rbox(xm, y + 0.15, z, 2.8, 1.35, 2.0, 0.08, AIR.wrap, { seg: 1, ks: [0.9, 1] });
          }
        }
      }
    }
    return { w: HALLE.w + 0.6, d: len, h: H + 0.7 };
  },
  /** opts: { title (über dem Tor, z. B. 'Luftfracht'), col (Farbe des Bands) } */
  extras(kit, o = {}) {
    const title = o.title ?? 'Luftfracht';
    const col = '#' + (o.col ?? 0xf08a2c).toString(16).padStart(6, '0');
    const m = textPanel(kit.core, 'term-halle:' + title + col, 16, 1.5, 512, (c, cw, ch) => {
      c.fillStyle = col;
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#f7f5ee';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      fitFont(c, title, Math.round(ch * 0.74), cw - 30);
      c.fillText(title, cw / 2, ch * 0.54);
    });
    m.position.set(0, HALLE.h - 1.35, 0.13);
    return [m];
  },
};

/** Fahrwerk: n × 2 Räder (Achsen quer) um (x, z), Radius r, dazu das Federbein bis y1. */
function gear(b, x, z, r, y1, rows, near) {
  const { F } = b;
  F.box(x, r, z, 0.3, y1 - r, 0.3, C.steel, { skip: 'b' });
  if (!near) {
    F.box(x, 0, z, 1.0, 2 * r, rows * 1.4, AIR.tyre, { skip: 'b' });
    return;
  }
  for (let i = 0; i < rows; i++) {
    const zz = z + (i - (rows - 1) / 2) * 1.4;
    for (const s of [-1, 1]) b.xf([x + s * 0.32, r * Math.cos(Math.PI / 10), zz], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.16, 0, r, r, 0.32, AIR.tyre, { seg: 10, bottom: true }));
  }
}

defs.frachtflugzeug = {
  kind: 'terminal', far: true, tints: [0xf08a2c, 0x2f6fb0, 0x2f9e9a, 0xd2453a, 0x4fae6a],
  make(b) {
    const { T, F, G } = b;
    const near = !b.lod;
    const seg = near ? 18 : 8;
    const { r: R, y: Y } = PLANE;
    const top = Y + R;
    const zH = PLANE.hinge;
    // Rumpf vom Scharnier der Nase bis zum Heck (Lathe um die Längsachse), vorn offen mit dem Laderaum
    // (der Laderaum: dunkler Boden eines Rings knapp in der Haut, Ecke für Ecke wie der Rumpf; eine Scheibe mit
    // anderen Ecken ließe zwischen sich und der Haut einen Spalt, durch den man von innen auf die Haut sieht), davor
    // bis zum Rand die Wand nach innen: Ohne sie sah man schräg von vorn durch die Haut in die Landschaft
    const hold = (r, h) => {
      F.lathe(0, h, 0, [[r * 0.999, 0], [r * 0.999, 0.01]], AIR.hold, { seg, top: false, bottom: true });
      F.lathe(0, 0, 0, [[r * 0.998, 0], [r * 0.998, h]], AIR.hold, { seg, top: false, facet: true, a0: 2 * Math.PI, a1: 0 });
    };
    b.xf([0, Y, zH], [-Math.PI / 2, 0, 0], 1, () => {
      F.lathe(0, 0, 0, [[R, 0], [R, 40], [R * 0.93, 45], [R * 0.66, 50.5], [0.55, PLANE.len]], AIR.plane, { seg, top: true });
      hold(R, 0.5);
    });
    F.box(0, PLANE.deck - 0.12, zH - 0.25, R * 1.6, 0.12, 0.5, AIR.uldDark);
    // Nase hochgeklappt um das Scharnier oben am Rumpf; innen grau
    b.xf([0, top, zH], [PLANE.nase, 0, 0], 1, () => {
      b.xf([0, -R, 0], [Math.PI / 2, 0, 0], 1, () => {
        F.lathe(0, 0, 0, [[R, 0], [R * 0.97, 2], [R * 0.83, 4.4], [R * 0.56, 6.4], [0.25, 7.8], [0, PLANE.nose]], AIR.plane, { seg, top: false });
        hold(R * 0.99, 0.3);
      });
    });
    // Cockpit auf dem Rumpf hinter dem Scharnier, Fenster nach vorn
    F.rbox(0, top - 0.9, zH - 7, 4.4, 2.5, 12, 1.9, AIR.plane, { seg: near ? 4 : 2 });
    b.at(0, 0, zH - 1.02, 0, () => G.rect(0, top + 0.55, 0, 3.2, 0.62, C.glass, { g: [1.1, 0.8] }));
    // Tragflächen (Tiefdecker, gepfeilt, mit V-Stellung), je zwei Triebwerke
    const wy = PLANE.wingY;
    const S0 = PLANE.span;
    const sw = PLANE.sweep;
    for (const s of [-1, 1]) {
      const rL = [0, wy + 0.45, -24];
      const rT = [0, wy + 0.2, -36];
      const tL = [s * S0, wy + S0 * 0.08 + 0.12, -24 - S0 * sw];
      const tT = [s * S0, wy + S0 * 0.08 + 0.08, -27 - S0 * sw];
      const lo = (p, d) => [p[0], p[1] - d, p[2]];
      face(F, rL, rT, tT, tL, UP, AIR.plane);
      face(F, lo(rL, 0.9), lo(rT, 0.45), lo(tT, 0.16), lo(tL, 0.24), DOWN, AIR.belly);
      face(F, rL, tL, lo(tL, 0.24), lo(rL, 0.9), [0, 0, 1], AIR.plane);
      face(F, rT, tT, lo(tT, 0.16), lo(rT, 0.45), [0, 0, -1], AIR.belly);
      face(F, tL, tT, lo(tT, 0.16), lo(tL, 0.24), [s, 0, 0], AIR.plane);
      for (const sp of [10, 20]) {
        const x = s * sp;
        const zl = -24 - sp * sw;
        const yw = wy + sp * 0.08 - 0.5;
        const yc = yw - 1.75;
        b.xf([x, yc, zl + 3.6], [-Math.PI / 2, 0, 0], 1, () => {
          F.lathe(0, 0, 0, [[1.2, 0], [1.36, 0.9], [1.3, 4.2], [0.75, 6.6]], AIR.nacelle, { seg: near ? 12 : 6, top: true });
          // Einlauf: dunkler Boden knapp hinter der Öffnung, Ecke für Ecke wie die Gondel
          F.lathe(0, 0.02, 0, [[1.2, 0], [1.2, 0.01]], C.soot, { seg: near ? 12 : 6, top: false, bottom: true });
        });
        F.box(x, yc + 0.9, zl + 0.6, 0.3, yw - yc - 0.6, 4.6, AIR.nacelle, { skip: 'b' });
      }
    }
    // Leitwerk: Seitenflosse in der Farbe (T), Höhenflossen
    b.at(0, 0, 0, Math.PI / 2, () => T.extrude([[zH * -1 + 41, top - 0.6], [57.5, 19.5], [62.2, 19.5], [62.6, top - 1.2]], -0.32, 0.32, 0xffffff));
    for (const s of [-1, 1]) {
      const rL = [0, top + 0.1, -54];
      const rT = [0, top + 0.1, -60.5];
      const tL = [s * 10.5, top + 0.9, -60.2];
      const tT = [s * 10.5, top + 0.9, -62.6];
      const lo = (p, d) => [p[0], p[1] - d, p[2]];
      face(F, rL, rT, tT, tL, UP, AIR.plane);
      face(F, lo(rL, 0.35), lo(rT, 0.2), lo(tT, 0.1), lo(tL, 0.12), DOWN, AIR.belly);
      face(F, rL, tL, lo(tL, 0.12), lo(rL, 0.35), [0, 0, 1], AIR.plane);
      face(F, rT, tT, lo(tT, 0.1), lo(rT, 0.2), [0, 0, -1], AIR.belly);
      face(F, tL, tT, lo(tT, 0.1), lo(tL, 0.12), [s, 0, 0], AIR.plane);
    }
    // Fahrwerk: Bugfahrwerk hinter dem Scharnier, vier Hauptfahrwerke
    gear(b, 0, zH - 2.5, 0.55, Y - R + 0.2, 1, near);
    for (const x of [-4.2, -1.8, 1.8, 4.2]) gear(b, x, -33, 0.62, Math.abs(x) > 3 ? wy : Y - R + 0.2, 2, near);
    return { w: 2 * S0 + 1, d: 64, h: 20 };
  },
};

defs.hochlader = {
  kind: 'terminal', far: true,
  make(b) {
    const { F, G } = b;
    const near = !b.lod;
    F.box(0, 0.55, 0, 3.4, 0.6, 9.0, AIR.loader);
    for (const z of [-3.2, 3.2]) for (const s of [-1, 1]) b.xf([s * 1.55, 0.5, z], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.2, 0, 0.5, 0.5, 0.4, AIR.tyre, { seg: near ? 10 : 6, bottom: true }));
    // Scherenhub bis zur Kante des Laderaums im Frachtflugzeug (PLANE.deck), darauf die Plattform mit einem Container
    const yp = PLANE.deck - 0.4;
    for (const s of [-1, 1]) {
      F.rod([s * 1.4, 1.15, -3.4], [s * 1.4, yp, 3.4], 0.12, C.steelDark, { seg: 5 });
      F.rod([s * 1.4, 1.15, 3.4], [s * 1.4, yp, -3.4], 0.12, C.steelDark, { seg: 5 });
    }
    F.box(0, yp, 0, 3.6, 0.4, 8.4, AIR.loader);
    F.rbox(0, PLANE.deck, 1.0, 3.2, 1.6, 2.4, 0.25, AIR.uld, { seg: 1, ks: [0.88, 1] });
    if (near) for (const s of [-1, 1]) F.box(s * 1.75, PLANE.deck, 0, 0.06, 1.0, 8.2, C.rail, { skip: 'b' });
    // Fahrerkabine hinten
    F.rbox(0, 1.15, -3.6, 2.2, 1.9, 1.6, 0.25, AIR.loader, { seg: near ? 2 : 1 });
    b.at(0, 0, -2.79, 0, () => G.rect(0, 1.9, 0, 1.8, 0.9, C.glass, { g: [1.1, 0.8] }));
    return { w: 3.8, d: 9.2, h: PLANE.deck + 1.7, centre: true };
  },
};

defs.uld_reihe = {
  kind: 'terminal', far: true,
  make(b) {
    const { F } = b;
    const near = !b.lod;
    // Schlepper vorn (+z), drei Wagen mit Containern
    F.rbox(0, 0.3, 8.2, 1.8, 1.2, 2.8, 0.3, AIR.tug, { seg: near ? 2 : 1 });
    if (near) {
      for (const s of [-1, 1]) F.box(s * 0.8, 1.5, 7.6, 0.08, 1.0, 0.08, C.soot);
      F.box(0, 2.5, 7.9, 1.8, 0.1, 1.6, C.soot);
      for (const z of [7.3, 9.1]) for (const s of [-1, 1]) b.xf([s * 0.82, 0.36, z], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.16, 0, 0.36, 0.36, 0.32, AIR.tyre, { seg: 10, bottom: true }));
    }
    for (const z of [4.2, 0, -4.2]) {
      F.box(0, 0.3, z, 2.0, 0.25, 3.6, C.steelDark);
      F.rbox(0, 0.55, z, 2.4, 1.62, 3.1, 0.22, z ? AIR.uld : AIR.uldDark, { seg: 1, ks: [0.88, 1] });
      if (near) for (const dz of [-1.3, 1.3]) for (const s of [-1, 1]) b.xf([s * 0.95, 0.22, z + dz], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.08, 0, 0.22, 0.22, 0.16, AIR.tyre, { seg: 6, bottom: true }));
    }
    return { w: 2.6, d: 18, h: 2.7, centre: true };
  },
};

defs.schlepper = {
  kind: 'terminal', far: true,
  make(b) {
    const { F, G } = b;
    const near = !b.lod;
    F.rbox(0, 0.35, 0, 3.0, 1.15, 6.4, 0.4, AIR.tug, { seg: near ? 2 : 1 });
    F.rbox(0.9, 1.5, 1.8, 1.1, 1.0, 1.5, 0.2, AIR.tug, { seg: near ? 2 : 1 });
    b.at(0.9, 0, 2.56, 0, () => G.rect(0, 1.75, 0, 0.9, 0.6, C.glass, { g: [1.1, 0.8] }));
    for (const z of [-2.2, 2.2]) for (const s of [-1, 1]) b.xf([s * 1.35, 0.55, z], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.25, 0, 0.55, 0.55, 0.5, AIR.tyre, { seg: near ? 10 : 6, bottom: true }));
    return { w: 3.0, d: 6.4, h: 2.6, centre: true };
  },
};

defs.tower = {
  kind: 'terminal', far: true,
  make(b) {
    const { F, G, L } = b;
    const near = !b.lod;
    const seg = near ? 12 : 8;
    F.box(0, 0, 3, 12, 6, 8, AIR.tower, { skip: 'b', g: [0.9, 1.02] });
    if (near) for (const x of [-3.5, 0, 3.5]) b.at(x, 0, 7.01, 0, () => G.rect(0, 2.2, 0, 2.6, 1.6, C.glassLight, { g: [1.12, 0.8], licht: b.brennt(0, 2) }));
    F.lathe(0, 0, 0, [[2.6, 0], [2.2, 27], [3.2, 28.5], [3.6, 29.5]], AIR.tower, { seg, top: false });
    // Kanzel: achteckig verglast, Dach mit Antennen
    F.lathe(0, 29.5, 0, [[3.6, 0], [4.6, 0.6]], AIR.cab, { seg: 8, facet: true, top: false });
    G.lathe(0, 30.1, 0, [[4.6, 0], [5.0, 2.6]], C.glass, { seg: 8, facet: true, top: false });
    F.lathe(0, 32.7, 0, [[5.2, 0], [5.2, 0.5], [3.0, 1.1]], AIR.cab, { seg: 8, facet: true });
    F.cyl(1.2, 33.8, 0, 0.06, 0.04, 4, C.rail, { seg: 4 });
    F.cyl(-1.4, 33.8, 0.8, 0.08, 0.05, 2.6, C.rail, { seg: 4 });
    if (near) L.ball(1.2, 37.85, 0, 0.12, 0xff5a4a, { ws: 6, hs: 4, flat: true });
    // (Sockel z −1 … 7 mit den Fenstern davor, Kanzel bis z −5,2: d deckt beides um die Mitte)
    return { w: 12, d: 14.4, h: 38, centre: true };
  },
};

// =================================================================================================================
// 6. Autozug und Eurotunnel: Gleis, Autotransportwagen, geschlossene Shuttlewagen, Loks, Rampe, Verladedach und
// Tunnelportal. Verladedach und Portal gibt es je für die Abfahrt (_ab: Einfahrt bei z = 0, der Übergang bei −len)
// und die Ankunft (_an: der Übergang bei z = 0, die Ausfahrt bei −len): sie liegen nicht symmetrisch zur Straße
// (das Gleis liegt links), eine Drehung um 180° brächte es auf die andere Seite.
// =================================================================================================================
const RAIL = { bed: 0.2, sleeper: 0.12, top: 0.47, gauge: 0.7175 };
const ZUG = {
  gravel: 0xb9b2a6, sleeper: 0x7a6a5a, rail: 0x8a8f96, wagon: 0x3f6fa8, wagonDark: 0x2f5a8e, deck: 0x9aa1a8,
  shuttle: 0xe6e8e6, shuttleBand: 0x2f9e9a, lok: 0xd2453a, lokTunnel: 0xf2f2ee, roofGrey: 0x8f969a,
  cars: [0xd2453a, 0xf2c94a, 0x5ec8c0, 0xf4f1ea, 0x8a5aa8, 0xf08a3a, 0x7fbf5a, 0x3f7ab8, 0xc9cdd2],
};
/** Gleis: ein Stück so lang wie ein Wagen samt Lücke (TERM.wagon), Schotterbett, Schwellen, Schienen; die Enden offen. */
defs.gleis = {
  kind: 'terminal', far: true,
  make(b) {
    const { F } = b;
    const near = !b.lod;
    const l = TERM.wagon;
    F.frust(0, 0, 0, 3.6, l, 2.9, l, RAIL.bed, ZUG.gravel, { skip: 'bfk' });
    const n = 41;
    if (near) for (let i = 0; i < n; i++) F.box(0, RAIL.bed, -l / 2 + (i + 0.5) * (l / n), 2.6, RAIL.sleeper, 0.26, ZUG.sleeper, { skip: 'b' });
    for (const s of [-1, 1]) F.box(s * RAIL.gauge, RAIL.bed, 0, 0.08, RAIL.top - RAIL.bed, l, ZUG.rail, { skip: 'bfk' });
    return { w: 3.6, d: l, h: 0.5, centre: true };
  },
};
/** Prellbock am Ende eines Gleises: der Bohlenbalken mit den Puffern schaut nach −z (zum Gleis), dahinter die Streben. */
defs.prellbock = {
  kind: 'terminal', far: true,
  make(b) {
    const { F } = b;
    const near = !b.lod;
    const y = RAIL.top + 0.6;
    F.box(0, RAIL.bed, 0.9, 3.0, 0.5, 2.4, ZUG.gravel, { skip: 'b' });
    for (const s of [-1, 1]) {
      F.box(s * RAIL.gauge, RAIL.top, -0.05, 0.2, 1.25, 0.25, C.steelDark, { skip: 'b' });
      F.rod([s * RAIL.gauge, RAIL.top + 1.1, 0], [s * RAIL.gauge, RAIL.top, 1.9], 0.1, C.steelDark, { seg: 5 });
    }
    F.box(0, y, -0.25, 3.0, 0.55, 0.3, C.safety);
    // Streifen vorn auf dem Balken (zum Zug hin, −z; die Seite am Balken bleibt weg – bis 17.12. fehlte die vordere)
    if (near) for (let i = 0; i < 5; i++) F.box(-1.2 + i * 0.6, y, -0.41, 0.3, 0.55, 0.02, C.soot, { skip: 'bf' });
    for (const s of [-1, 1]) {
      b.xf([s * 0.88, y + 0.27, -0.4], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, -0.35, 0, 0.17, 0.17, 0.35, C.steel, { seg: near ? 8 : 5, top: false, bottom: true }));
    }
    return { w: 3.0, d: 2.8, h: y + 0.6, centre: true };
  },
};

/** Drehgestelle eines Wagens (Länge l) mit je zwei Achsen, auf den Schienen von gleis. */
function bogies(b, l, near) {
  const { F } = b;
  const r = 0.45;
  for (const zc of [-l / 2 + 3.5, l / 2 - 3.5]) {
    F.box(0, RAIL.top + 0.3, zc, 2.2, 0.5, 3.2, C.soot);
    if (!near) continue;
    for (const dz of [-1.0, 1.0]) for (const s of [-1, 1]) b.xf([s * RAIL.gauge, RAIL.top + r, zc + dz], [0, 0, Math.PI / 2], 1, () => F.cyl(0, -0.07, 0, r, r, 0.14, ZUG.rail, { seg: 8, bottom: true }));
  }
}
// Die Autos auf dem Autozug: Typ, Länge, Breite (dieselben Wagen wie am Straßenrand, kit/street.js)
const ZUG_AUTOS = [['kompakt', 3.9, 1.72], ['suv', 4.5, 1.85], ['klein', 3.2, 1.62]];
/**
 * Ein Auto auf dem Autozug, Front zur Lok (−z), der Boden in der Höhe y. Seinen Schatten wirft ein Kern aus zwei Kästen
 * darin: 36 Wagen stehen auf dem Zug, unter Dach und Zwischendeck sieht man davon nur einen Rest. Ab 260 m genügen zwei
 * Kästen in der Farbe des Wagens.
 */
function zugAuto(b, nr, y, z) {
  const farbe = ZUG.cars[nr % ZUG.cars.length];
  const [typ, l, w] = ZUG_AUTOS[nr % ZUG_AUTOS.length];
  if (!b.lod) {
    b.at(0, y, z, Math.PI, () => stehendesAuto(b, typ, l, w, { farbe, schatten: false }));
    b.F.box(0, y + 0.3, z, w - 0.5, 0.35, l - 0.5, C.soot);
    b.F.frust(0, y + 0.65, z + 0.2, w - 0.5, l * 0.6, w - 0.7, l * 0.35, 0.55, C.soot);
    return;
  }
  b.F.box(0, y + 0.25, z, w, 0.7, l, farbe);
  b.F.frust(0, y + 0.95, z + 0.2, w - 0.15, l * 0.62, w - 0.45, l * 0.42, 0.5, mix(farbe, PAL.glassDark, 0.6));
}
defs.autozug_wagen = {
  kind: 'terminal', far: true,
  make(b) {
    const { F } = b;
    const near = !b.lod;
    const l = 26;
    const y0 = RAIL.top + 0.85;
    bogies(b, l, near);
    F.box(0, y0, 0, 3.0, 0.35, l, ZUG.wagonDark);
    F.box(0, y0 + 2.7, 0, 3.0, 0.3, l, ZUG.deck);
    F.box(0, y0 + 5.2, 0, 3.1, 0.35, l, ZUG.wagon);
    // (Pfosten außen 2 cm vor der Seite des Zwischendecks, nicht in ihrer Ebene)
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) F.box(s * 1.44, y0 + 0.35, -12.8 + i * 3.2, 0.16, 4.85, 0.22, ZUG.wagon, { skip: 'b' });
    if (near) for (const s of [-1, 1]) F.box(s * 1.45, y0 + 1.6, 0, 0.08, 0.12, l, C.white);
    // Autos auf beiden Ebenen (je Wagen dieselben)
    for (let i = 0; i < 5; i++) {
      zugAuto(b, i, y0 + 0.35, -10.4 + i * 5.2);
      if (i < 4) zugAuto(b, 5 + i, y0 + 3.0, -7.8 + i * 5.2);
    }
    return { w: 3.2, d: l, h: y0 + 5.6, centre: true };
  },
};
defs.shuttle_wagen = {
  kind: 'terminal', far: true,
  make(b) {
    const { F } = b;
    const near = !b.lod;
    const l = 26;
    const y0 = RAIL.top + 0.85;
    bogies(b, l, near);
    F.rbox(0, y0, 0, 4.0, 4.9, l - 0.6, 0.5, ZUG.shuttle, { seg: near ? 2 : 1, ks: [0.92, 1] });
    F.box(0, y0 + 4.9, 0, 3.2, 0.25, l - 1.2, ZUG.roofGrey);
    for (const s of [-1, 1]) {
      F.box(s * 2.0, y0 + 0.75, 0, 0.04, 0.35, l - 1.4, ZUG.shuttleBand);
      if (near) for (const y of [1.55, 4.0]) windowsX(b, s, 2.0, l / 2 - 1.2, -l / 2 + 1.2, y0 + y - 0.75, 0.5, near, 0.9, false);
    }
    // Übergänge zum nächsten Wagen
    for (const sz of [-1, 1]) F.box(0, y0 + 0.4, sz * (l / 2 - 0.15), 2.6, 4.2, 0.3, C.soot, { skip: 'b' });
    return { w: 4.1, d: l, h: y0 + 5.2, centre: true };
  },
};
/** Lok (Länge 19,5 m, längs z, Führerstände an beiden Enden). tunnel: weiß mit Band in Türkis, vorn gerundet. */
function lok(b, tunnel) {
  const { F, G } = b;
  const near = !b.lod;
  const l = 19.5;
  const y0 = RAIL.top + 0.85;
  bogies(b, l, near);
  const body = tunnel ? ZUG.lokTunnel : ZUG.lok;
  F.rbox(0, y0, 0, 3.1, 3.4, l - 1.0, 0.45, body, { seg: near ? 3 : 1, ks: [0.92, 1] });
  F.box(0, y0 + 3.4, 0, 2.4, 0.35, l - 4, ZUG.roofGrey);
  for (const s of [-1, 1]) F.box(s * 1.56, y0 + 1.0, 0, 0.04, 0.4, l - 1.4, tunnel ? ZUG.shuttleBand : C.white);
  for (const sz of [-1, 1]) {
    b.at(0, 0, sz * (l / 2 - 0.5 + 0.012), sz > 0 ? 0 : Math.PI, () => {
      G.rect(0, y0 + 2.2, 0, 2.5, 0.85, C.glass, { g: [1.1, 0.8] });
      // (am Eurotunnel vorn auf der Nase, sonst säßen die Lampen in ihr)
      if (near) for (const x of [-1, 1]) b.L.disc(x * (tunnel ? 0.8 : 0.9), y0 + 0.9, tunnel ? 0.61 : 0.01, 0.16, 0xfff4d6);
    });
    if (tunnel) F.frust(0, y0 + 0.2, sz * (l / 2 - 0.2), 2.6, 0.6, 1.8, 0.6, 1.4, body);
  }
  if (near) for (const z of [-3, 3]) F.box(0, y0 + 3.75, z, 0.9, 0.5, 2.2, C.steel);
  return { w: 3.2, d: l, h: y0 + 4.3, centre: true };
}
defs.lok = { kind: 'terminal', far: true, make: (b) => lok(b, false) };
defs.shuttle_lok = { kind: 'terminal', far: true, make: (b) => lok(b, true) };

defs.verladerampe = {
  kind: 'terminal', far: true,
  make(b) {
    const { F } = b;
    const near = !b.lod;
    const h = RAIL.top + 0.85 + 0.35;
    // von +z (Boden) hinauf zur Ladekante bei −z, wo der erste Wagen steht; die Schräge schaut nach oben
    b.at(0, 0, 0, Math.PI / 2, () => F.extrude([[-4.6, 0], [4.6, 0], [4.6, h], [2.6, h]], -2.0, 2.0, C.concrete, { g: [0.88, 1.03] }));
    if (near) for (const s of [-1, 1]) railing(b, [s * 1.92, 4.6], [s * 1.92, -2.6], 0, 0.9);
    return { w: 4.2, d: 9.2, h: h + 1.0, centre: true };
  },
};

/** Lage des Gleises und der Pfeiler (x um die Straßenmitte). */
const SHED = { x0: TERM.shed.x[0], x1: TERM.shed.x[1], mid: TERM.track + 7.5, y: TERM.shed.y };
/** Verladedach über Straße und Gleis (rote Binder, helles Dach); end: 'k' (Übergang hinten) oder 'f' (vorn). */
function shed(b, end) {
  // gebaut um die Straßenmitte, verschoben in die Mitte des Dachs (dort steht der Baustein, terminalplan.js)
  b.at(-(SHED.x0 + SHED.x1) / 2, 0, 0, 0, () => shedBody(b, end));
  return { w: SHED.x1 - SHED.x0 + 1.0, d: TERM.shed.len, h: SHED.y + 0.6 };
}
function shedBody(b, end) {
  const { F, L } = b;
  const near = !b.lod;
  const len = TERM.shed.len;
  const { x0, x1, y } = SHED;
  const w = x1 - x0;
  const xm = (x0 + x1) / 2;
  const zs = end === 'k' ? [-1.5, -13, -24.5, -36, -44.5] : [-1.5, -10, -21.5, -33, -44.5];
  for (const z of zs) {
    for (const x of [x0 + 0.4, SHED.mid, x1 - 0.4]) F.box(x, 0, z, 0.4, y, 0.4, ZUG.lok, { skip: 'b' });
    F.box(xm, y - 0.9, z, w, 0.9, 0.45, ZUG.lok, { skip: '' });
  }
  F.box(xm, y, -len / 2, w + 1.0, 0.6, len, C.canopy, { skip: end });
  L.box(xm, y - 0.004, -len / 2, w + 0.9, 0.004, len - 0.1, C.soffit, { skip: 'tlrfk' });
  // (drüben zwei Meter eher: So liegen sie auch über den Übergang hinweg alle 11 m, terminalplan.js LEUCHTEN)
  if (near) for (const z of end === 'k' ? [-7, -18, -29, -40] : [-5, -16, -27, -38]) for (const x of [TERM.track, -4, 4]) flat(L, x - 1.6, x + 1.6, z - 0.2, z + 0.2, y - 0.92, C.warm, true);
}
defs.verladehalle_ab = { kind: 'terminal', far: true, make: (b) => shed(b, 'k') };
defs.verladehalle_an = { kind: 'terminal', far: true, make: (b) => shed(b, 'f') };

/**
 * Tunnelportal: ein Betonkörper mit den Röhren für Straße (± TERM.inner, 6,8 m hoch) und Gleis ragt aus einem
 * begrünten Hügel; dessen Stirn liegt setback hinter der Wand des Portals, links und rechts davon fällt sie als Böschung
 * zum Boden ab, über dem Betonkörper steht eine Stirnmauer bis zum Kamm. end: 'f' (Einfahrt vorn bei z = 0, der
 * Übergang hinten) oder 'b' (Übergang vorn, Ausfahrt bei z = −len).
 */
const PORTAL = { road: TERM.portal.road, rail: 7.2, railW: 3.2, block: [TERM.track - 6, IN + 4], top: 9.5, hill: [...TERM.portal.x, 12.5], setback: 15 };
function portal(b, end) {
  // gebaut um die Straßenmitte, verschoben in die Mitte des Hügels (dort steht der Baustein, terminalplan.js)
  const [hx0, hx1, hh] = PORTAL.hill;
  b.at(-(hx0 + hx1) / 2, 0, 0, 0, () => portalBody(b, end));
  return { w: hx1 - hx0, d: TERM.portal.len, h: hh };
}
function portalBody(b, end) {
  const { F, L } = b;
  const near = !b.lod;
  const len = TERM.portal.len;
  const [bx0, bx1] = PORTAL.block;
  const t = TERM.track;
  const rw = PORTAL.railW;
  const top = PORTAL.top;
  const notch = [[bx0, 0], [t - rw, 0], [t - rw, PORTAL.rail], [t + rw, PORTAL.rail], [t + rw, 0], [-IN, 0], [-IN, PORTAL.road], [IN, PORTAL.road], [IN, 0], [bx1, 0], [bx1, top], [bx0, top]];
  F.extrude(notch, -len, 0, C.concrete, { caps: end, g: [0.86, 1.03] });
  // Hügel: Kamm von hx0 + 16 bis hx1 − 14 in Höhe hh, ausgespart, wo der Betonkörper liegt; die Stirn offen
  const [hx0, hx1, hh] = PORTAL.hill;
  const k0 = hx0 + 16;
  const k1 = hx1 - 14;
  const s = end === 'f' ? 1 : -1;
  const zF = end === 'f' ? 0 : -len;
  const zH = zF - s * PORTAL.setback;
  const [z0, z1] = end === 'f' ? [-len, zH] : [zH, 0];
  // Böschungen links und rechts des Portals (vom Kamm hinab bis an die Wand), Seitenhänge an den Enden. Alles ist Gras
  const grass = PAL.grass[1];
  const slope = [0, PORTAL.setback, s * hh];
  b.organisch(() => {
    F.extrude([[hx0, 0], [bx0, 0], [bx0, top], [bx1, top], [bx1, 0], [hx1, 0], [k1, hh], [k0, hh]], z0, z1, grass, { caps: '', sideCol: grass });
    face(F, [k0, hh, zH], [bx0, hh, zH], [bx0, 0, zF], [k0, 0, zF], slope, grass);
    face(F, [bx1, hh, zH], [k1, hh, zH], [k1, 0, zF], [bx1, 0, zF], slope, grass);
    face3(F, [hx0, 0, zH], [k0, hh, zH], [k0, 0, zF], [-1, 1, s], grass);
    face3(F, [k1, hh, zH], [hx1, 0, zH], [k1, 0, zF], [1, 1, s], grass);
  }, RINDE);
  // Stirnmauer über dem Betonkörper und die Flanken der Böschungen darüber
  const zT = zH + s * (hh - top) * (PORTAL.setback / hh);
  wallZ(F, zH, bx0, bx1, top, hh, s, C.concrete, { g: [0.9, 1.02] });
  face3(F, [bx0, hh, zH], [bx0, top, zH], [bx0, top, zT], [1, 0, 0], grass);
  face3(F, [bx1, hh, zH], [bx1, top, zH], [bx1, top, zT], [-1, 0, 0], grass);
  // Gesims über der Wand des Portals, Leuchten in den Röhren
  F.box((bx0 + bx1) / 2, top, zF - s * 0.6, bx1 - bx0 + 0.6, 0.45, 1.2, mix(C.concrete, 0xffffff, 0.2));
  if (near) {
    for (let z = -3; z > -len; z -= 6) {
      for (const x of [-5, 0, 5]) flat(L, x - 1.2, x + 1.2, z - 0.2, z + 0.2, PORTAL.road - 0.012, C.lamp, true);
      flat(L, t - 1, t + 1, z - 0.2, z + 0.2, PORTAL.rail - 0.012, C.lamp, true);
    }
  }
}
defs.tunnelportal_ab = { kind: 'terminal', far: true, make: (b) => portal(b, 'f') };
defs.tunnelportal_an = { kind: 'terminal', far: true, make: (b) => portal(b, 'b') };

// =================================================================================================================
// 7. Boden eines Terminals (Plan: terminalplan.js, plan.terminal)
// =================================================================================================================
/** Stützstellen von −reach bis reach um die Straßenmitte: nah alle 60 m, weiter draußen je Stück um die Hälfte länger. */
function stations(reach) {
  const xs = [0];
  for (let x = 0, w = 60; x < reach;) {
    x = Math.min(reach, x + w);
    xs.push(x);
    if (x >= 240) w *= 1.5;
  }
  return [...xs.slice(1).reverse().map((x) => -x), ...xs];
}
/** Teilung von a bis b in Stücke von etwa step Metern. */
function cuts(a, b, step) {
  const n = Math.max(1, Math.round((b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}
const COPE = { w: 0.9, y: 0.07 };

/**
 * Boden des Terminals t (plan.terminal) als Group im Rahmen seines Abschnitts (x seitlich wie im Straßenprofil, z = −u):
 * Vorfeld aus Betonplatten mit Linien; an einer Fähre die Kante des Kais mit der Kaimauer über die ganze Breite des
 * Beckens (nur unter dem Schiff ausgespart: dort läuft die Straße hinein) und group.sea, das Wasser vom Kai bis zum
 * Übergang (deckend, mit den Wellen der Flüsse; der Boden der Welt bekommt dort ein Loch, xxl/towns.js).
 */
export function buildTerminalGround(core, t) {
  const b = new Bau({ fade: 0.2, low: 1 });
  const { F, G } = b;
  const A = TERM.apron;
  const cx = TERM.cx;
  for (const a of t.apron) {
    const xs = cuts(a.x0, a.x1, 24);
    const us = cuts(a.u0, a.u1, 24);
    for (let i = 0; i + 1 < xs.length; i++) {
      for (let j = 0; j + 1 < us.length; j++) {
        // Platten in vier kaum verschiedenen Tönen, ohne Schachbrett: von der Straße aus gezählt gestreut (so liegt das
        // Muster an beiden Seiten gleich)
        const k = (Math.round(Math.abs((xs[i] + xs[i + 1]) / 2 - cx) / 24) * 5 + j * 3 + ((i * j) % 3)) % C.apron.length;
        flat(F, xs[i], xs[i + 1], -us[j + 1], -us[j], A.y, C.apron[k], false, { flat: true });
      }
    }
    // Ränder: eine Stufe hinab unter den Boden der Welt (die Kante zum Kai liegt unter dessen Kante)
    const low = -0.06;
    const outer = a.x0 < cx ? a.x0 : a.x1;
    wallX(F, outer, low, A.y, -a.u1, -a.u0, outer < cx ? -1 : 1, mix(C.apron[0], 0x000000, 0.12), { flat: true });
    // (an der Kaikante keine Stirn: dort schließen Kante und Kaimauer, und die Stirn läge genau in der Ebene der Mauer)
    for (const [u, sz] of [[a.u0, 1], [a.u1, -1]]) {
      if (t.quay !== null && t.sea && Math.abs(u - t.quay) < 0.01) continue;
      wallZ(F, -u, a.x0, a.x1, low, A.y, sz, mix(C.apron[0], 0x000000, 0.12), { flat: true });
    }
  }
  for (const m of t.marks) flat(G, m.x0, m.x1, -m.u1, -m.u0, A.y + 0.004, m.col === 'yellow' ? C.markYellow : C.markWhite, false, { flat: true });
  let sea = null;
  if (t.quay !== null && t.sea) {
    const W = TERM.sea;
    // vom Land zum Wasser: an der Abfahrt zu größerem u (z kleiner), bei der Ankunft zu kleinerem
    const dz = t.arrival ? 1 : -1;
    const zq = -t.quay;
    const xs = stations(W.reach).map((x) => x + cx);
    // unter dem Schiff (Rumpf ± S.beam) bleibt die Kante frei: dort führt die Straße aufs Autodeck
    const cutL = cx - S.beam;
    const cutR = cx + S.beam;
    const runs = [];
    for (let i = 0; i + 1 < xs.length; i++) {
      const xa = xs[i];
      const xb = xs[i + 1];
      if (xb <= cutL || xa >= cutR) runs.push([xa, xb]);
      else {
        if (xa < cutL) runs.push([xa, cutL]);
        if (xb > cutR) runs.push([cutR, xb]);
      }
    }
    for (const [xa, xb] of runs) {
      // Kante: Oberseite, Rückseite zum Land (eine Stufe über Vorfeld und Wiese), Stirn mit der Mauer bis zum Grund
      flat(F, xa, xb, Math.min(zq, zq - dz * COPE.w), Math.max(zq, zq - dz * COPE.w), COPE.y, C.coping, false, { flat: true });
      wallZ(F, zq - dz * COPE.w, xa, xb, -0.06, COPE.y, -dz, mix(C.coping, 0x000000, 0.1), { flat: true });
      wallZ(F, zq, xa, xb, W.wall, COPE.y, dz, C.quay, { g: [0.62, 1], gy: [W.y - 0.4, W.y + 1.4], flat: true });
    }
    // Stirn der Kante an der Aussparung (zum Schiff hin)
    for (const [x, sx] of [[cutL, 1], [cutR, -1]]) wallX(F, x, W.wall, COPE.y, Math.min(zq, zq - dz * COPE.w), Math.max(zq, zq - dz * COPE.w), sx, C.quay, { flat: true });
    // Wasser: vom Fuß der Kante bis zum Übergang, uv = Meter (Wellen der Flüsse, river.js)
    const z0 = zq - dz * W.over;
    const zEnd = t.arrival ? -t.sea.u0 : -t.sea.u1;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i < xs.length; i++) {
      for (const z of [z0, zEnd]) {
        pos.push(xs[i], W.y, z);
        // (v vom Übergang aus gezählt, in Fahrtrichtung wachsend: Die Abfahrt endet dort mit 0, die Ankunft beginnt mit 0;
        // sonst sprang das Wellenmuster auf einer Linie quer über das ganze Becken)
        uv.push(xs[i] - cx, t.arrival ? -z : -z - t.len);
      }
      if (i > 0) {
        // Vorderseite nach oben, gleich in welcher Richtung das Becken liegt
        if (zEnd < z0) idx.push(2 * i - 2, 2 * i + 1, 2 * i - 1, 2 * i - 2, 2 * i, 2 * i + 1);
        else idx.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mitUfer(geo, uferlos).userData.merged = true;
    sea = new THREE.Mesh(geo, riverWater(core));
    sea.name = 'Hafenbecken';
    sea.receiveShadow = true;
    sea.frustumCulled = false;
  }
  const group = compose(core, [{ g: b.done({}), x: 0, y: 0, z: 0, ry: 0 }]);
  group.name = 'Boden des Terminals';
  for (const m of group.children) m.frustumCulled = false;
  // das Wasser zeigt sich nur mit seinem Loch im Boden (Towns.showHoled)
  if (sea) {
    const wet = new THREE.Group();
    wet.name = 'Hafen';
    wet.add(sea);
    group.sea = wet;
    group.add(wet);
  }
  return group;
}

export function createTerminalKit(F) {
  return makeKit(F, defs);
}

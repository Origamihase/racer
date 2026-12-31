// Der Bullenring an der Parklücke von Fort Worth (#576). In den Stockyards, dem „Tor zum Wilden Westen“, setzte sich Adam am 08.03.2024
// auf einen mechanischen Bullen (youtu.be/oCXGwkaOkxw, ab 12:14). Was hier passiert, spielt game/erlebnis.js (data-erlebnis-bulle.js).
//
// Den Ring haben wir uns ausgedacht, auch das Schild: Es sagt nur BULL RIDING. Aus dem Video sind die feste Wand rund um den Bullen
// (12:24), die Cowboyhüte zum Aussuchen (5:42) und die Luftballontiere auf den Köpfen (14:17). Zum Platz und zur Straße ist er offen,
// damit man den Bullen schon vom Wagen aus sieht.
//
// Der Bulle, die Hüte, der Cowboy und alles andere, was sich bewegt, kommen aus world/xxl/bullenring.js.
import { PAL, mix } from './citycore.js';
import { leuchtschrift } from './leuchtschrift.js';
import { schlauch } from './schlauch.js';
import { frei } from './stil.js';

/**
 * Maße (m): Ursprung in der Mitte der Grundfläche auf dem Platz, die Front schaut nach +z, zum heranfahrenden Wagen, die linke Seite
 * zur Straße. boden: Oberkante des Sands, h: Unterkante des Schilds über dem Tor.
 */
export const RING = { w: 5.8, d: 4.4, boden: 0.05, h: 2.72, x: -0.62, z: -0.35, r: 1.42, wulst: 0.2, matte: 0.17 };
const R = RING;
/** So hoch über dem Platz ist die Mitte des Bullen (sein Drehpunkt). */
export const BULLE_Y = 0.8;
/** Rot wie Leder (PAL.brick selbst bekäme die Fugen einer Mauer). */
export const LEDER = mix(PAL.brick, PAL.red, 0.35);
export const RING_FARBEN = frei({
  sand: mix(PAL.hay, PAL.earth, 0.5), holz: mix(PAL.timber, PAL.trunk, 0.6), dunkel: PAL.timber, hell: PAL.birch, rot: LEDER, blau: PAL.marine, weiss: PAL.frame,
  heu: PAL.hay, schnur: PAL.earth, metall: PAL.steel, schwarz: PAL.darkMetal, licht: PAL.haze, horn: PAL.birch,
});
const C = RING_FARBEN;
/** Das Brett mit den Hüten rechts an der Rückwand: Oberkante, Tiefe und wo ein Hut liegt. */
export const BRETT = { y: 1.2, z: -1.86, x: [1.5, 2.05, 2.6] };
/** Der Heuballen, auf dem unterschrieben wird: Mitte, Maße. */
export const BALLEN = { x: 1.72, z: 1.5, b: 0.95, h: 0.42, t: 0.46 };
/** Das Pult des Cowboys mit dem Hebel. */
export const PULT = { x: 1.3, z: 0.5, h: 0.92 };
/** Die Anzeige links an der Rückwand: so viele Sekunden sitzt schon jemand oben. Feld b breit, Mitten der zwei Ziffern und von „SEC“ (h hoch) daneben. */
export const ANZEIGE = { x: -2.12, y: 1.5, z: -R.d / 2 + 0.14, b: 0.76, ziffern: [-0.255, -0.045], sec: { x: 0.22, h: 0.1 } };

/** Ein Heuballen: x, z Mitte, y Unterkante. */
function heuballen(b, x, y, z, w, h, t, ry = 0) {
  const { F } = b;
  b.at(x, y, z, ry, () => {
    F.rbox(0, 0, 0, w, h, t, 0.03, C.heu, { seg: 2, prof: [[0.03, 0], [0, 0.03], [0, h - 0.03], [0.03, h]] });
    if (b.lod) return;
    for (const s of [-1, 1]) F.box(s * w * 0.27, -0.004, 0, 0.022, h + 0.008, t + 0.012, C.schnur, { skip: 'b' });
    // (Halme stehen heraus)
    for (let i = 0; i < 22; i++) {
      const [u, v] = [Math.sin(i * 12.9) * 0.5, Math.sin(i * 7.3 + 1) * 0.5];
      const oben = i % 2;
      const p = oben ? [u * w * 0.95, h, v * t * 0.9] : [u * w * 0.95, h * (0.5 + v * 0.8), t / 2];
      F.rod(p, [p[0] + 0.05 * Math.sin(i * 3.1), p[1] + (oben ? 0.035 : 0.02 * Math.cos(i)), p[2] + (oben ? 0.03 * Math.cos(i) : 0.03)], 0.0035, i % 3 ? C.hell : C.heu, { seg: 4 });
    }
  });
}

/** Ein Stern mit fünf Zacken in der xy-Ebene, eine Spitze oben. */
export const stern = (r, innen = 0.42) => Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI / 2 + (i * Math.PI) / 5;
  const q = i % 2 ? r * innen : r;
  return [Math.cos(a) * q, Math.sin(a) * q];
});

function wagenrad(b, x, y, z, r) {
  const { F } = b;
  b.xf([x, y, z], [Math.PI / 2 - 0.14, 0, 0], 1, () => {
    F.torus(0, 0, 0, r, 0.028, C.dunkel, { seg: 28, tube: 7 });
    F.cyl(0, -0.04, 0, 0.06, 0.06, 0.08, C.dunkel, { seg: 12, bottom: true });
    for (let i = 0; i < 8; i++) F.rod([0, 0, 0], [Math.sin((i * Math.PI) / 4) * r, 0, Math.cos((i * Math.PI) / 4) * r], 0.016, C.holz, { seg: 6 });
  });
}

function huelle(b) {
  const { F, L } = b;
  const near = !b.lod;
  const { w, d, boden, h } = R;
  const [X, Z] = [w / 2, d / 2];
  F.rbox(0, 0, 0, w, boden, d, 0.12, C.sand, { seg: near ? 3 : 1 });
  // hinten eine Bretterwand
  const n = near ? 20 : 5;
  const bw = (w - 0.2) / n;
  for (let i = 0; i < n; i++) {
    const hoch = 2.16 + (near ? 0.05 * Math.sin(i * 2.7) : 0);
    F.box(-X + 0.1 + (i + 0.5) * bw, boden, -Z + 0.07, bw - (near ? 0.012 : 0), hoch, 0.05, mix(C.holz, C.dunkel, near ? 0.35 + 0.35 * Math.sin(i * 1.9) : 0.35), { skip: 'b' });
  }
  if (near) for (const y of [0.45, 1.7]) F.box(0, y, -Z + 0.035, w - 0.2, 0.1, 0.03, C.dunkel, { skip: 'f' });
  // Zäune rechts und links, vorn das Tor mit dem Schild
  const pfosten = [[-X + 0.12, Z - 0.12, h], [X - 0.12, Z - 0.12, h], [-X + 0.12, -Z + 0.14, 2.5], [X - 0.12, -Z + 0.14, 2.5]];
  for (const [x, z, hoch] of pfosten) F.cyl(x, 0, z, 0.095, 0.08, hoch, C.dunkel, { seg: near ? 12 : 5 });
  for (const s of [-1, 1]) {
    const x = s * (X - 0.12);
    F.cyl(x, 0, 0, 0.07, 0.06, 1.05, C.dunkel, { seg: near ? 10 : 4 });
    for (const [i, y] of [0.36, 0.66, 0.96].entries()) F.rod([x, y, -Z + 0.14], [x, y + 0.02 * Math.sin(i * 2 + s), Z - 0.12], 0.035, C.holz, { seg: near ? 8 : 4 });
  }
  F.rod([-X - 0.02, h - 0.07, Z - 0.12], [X + 0.02, h - 0.07, Z - 0.12], 0.075, C.dunkel, { seg: near ? 12 : 5, caps: true });
  const [sw, sh] = [4.5, 0.68];
  F.rbox(0, h, Z - 0.12, sw, sh, 0.09, 0.03, C.rot, { seg: near ? 2 : 1, bottom: true });
  if (near) {
    F.box(0, h + 0.035, Z - 0.074, sw - 0.08, 0.018, 0.004, C.hell, { skip: 'bk' });
    F.box(0, h + sh - 0.053, Z - 0.074, sw - 0.08, 0.018, 0.004, C.hell, { skip: 'bk' });
    for (const s of [-1, 1]) F.extrude(stern(0.16).map(([x, y]) => [x + s * 1.98, y + h + sh / 2 - 0.01]), Z - 0.075, Z - 0.066, C.hell, { caps: 'f' });
  }
  leuchtschrift(b, 'BULL RIDING', 0, h + 0.15, Z - 0.072, 0.38, C.licht, { dick: 0.1 });
  // darüber die Hörner: So breit sind sie bei den Rindern dort (0:34)
  const oben = h + sh;
  F.ball(0, oben + 0.05, Z - 0.12, 0.066, C.horn, { ws: near ? 10 : 4, hs: near ? 6 : 3 }); // in der Mitte wachsen sie zusammen
  for (const s of [-1, 1]) {
    schlauch(F, [[s * 0.03, oben + 0.05, Z - 0.12, 0.06, 0.06], [s * 0.3, oben + 0.1, Z - 0.12, 0.052, 0.052], [s * 0.62, oben + 0.12, Z - 0.12, 0.04, 0.04], [s * 0.86, oben + 0.24, Z - 0.12, 0.026, 0.026], [s * 0.95, oben + 0.42, Z - 0.12, 0.004, 0.004]], (t) => (t > 0.82 ? C.dunkel : C.horn), { ringe: near ? 16 : 5, seg: near ? 10 : 4 });
  }

  // Der Ring: außen ein dicker Wulst zum Hineinfallen, innen die Matte mit dem Stern, in der Mitte die Säule
  const teile = near ? 12 : 6;
  for (let i = 0; i < teile; i++) F.torus(R.x, boden + R.wulst - 0.01, R.z, R.r, R.wulst, i % 2 ? C.weiss : C.rot, { seg: near ? 5 : 2, tube: near ? 14 : 5, a0: (i / teile) * Math.PI * 2, a1: ((i + 1) / teile) * Math.PI * 2 });
  F.cyl(R.x, boden, R.z, R.r, R.r, R.matte - boden, C.blau, { seg: near ? 40 : 10 });
  if (near) {
    // (flach: die Figur liegt in der Ebene xz, eine Zacke zeigt nach vorn)
    b.xf([R.x, R.matte, R.z], [-Math.PI / 2, 0, Math.PI], 1, () => F.extrude(stern(1.12), 0, 0.008, C.weiss, { caps: 'f' }));
    F.cyl(R.x, R.matte, R.z, 0.3, 0.26, 0.05, C.schwarz, { seg: 24 });
  }
  F.cyl(R.x, R.matte, R.z, 0.085, 0.085, BULLE_Y - R.matte - 0.1, C.metall, { seg: near ? 16 : 5 });
  // (von weitem steht hier auch der Bulle: ein brauner Klotz mit Hörnern)
  if (!near) {
    F.rbox(R.x, BULLE_Y - 0.26, R.z, 0.52, 0.52, 1.0, 0.18, PAL.trunk, { seg: 2, bottom: true });
    F.rbox(R.x, BULLE_Y - 0.02, R.z + 0.62, 0.3, 0.3, 0.34, 0.08, PAL.trunk, { seg: 1, bottom: true });
    F.box(R.x, BULLE_Y + 0.26, R.z + 0.56, 1.0, 0.07, 0.07, C.horn);
    heuballen(b, BALLEN.x, boden, BALLEN.z, BALLEN.b, BALLEN.h, BALLEN.t);
  } else {
    // ein Faltenbalg um die Säule
    for (let i = 0; i < 5; i++) F.torus(R.x, R.matte + 0.09 + i * 0.062, R.z, 0.125, 0.034, C.schwarz, { seg: 22, tube: 8 });
    heuballen(b, BALLEN.x, boden, BALLEN.z, BALLEN.b, BALLEN.h, BALLEN.t);
    heuballen(b, -2.28, boden, -1.55, 0.7, 0.4, 0.44, 0.25);
    // Pult: ein Kasten, davor eine Klappe, oben der Hebel (er bewegt sich) und ein roter Knopf
    F.rbox(PULT.x, boden, PULT.z, 0.34, PULT.h - boden, 0.28, 0.02, C.rot, { seg: 2 });
    F.box(PULT.x, PULT.h, PULT.z, 0.38, 0.03, 0.32, C.dunkel, { skip: 'b' });
    F.rbox(PULT.x, 0.32, PULT.z + 0.141, 0.22, 0.36, 0.012, 0.01, C.hell, { seg: 1, bottom: true });
    F.extrude(stern(0.08).map(([x, y]) => [x + PULT.x, y + 0.5]), PULT.z + 0.146, PULT.z + 0.154, C.rot, { caps: 'f' });
    F.cyl(PULT.x - 0.11, PULT.h + 0.03, PULT.z + 0.06, 0.035, 0.03, 0.022, PAL.red, { seg: 14 });
    // das Brett mit den Hüten
    F.box(2.05, BRETT.y - 0.045, BRETT.z, 1.62, 0.045, 0.52, C.holz);
    for (const x of [1.36, 2.74]) {
      F.box(x, BRETT.y - 0.33, -Z + 0.13, 0.05, 0.29, 0.05, C.dunkel);
      F.rod([x, BRETT.y - 0.3, -Z + 0.14], [x, BRETT.y - 0.06, BRETT.z + 0.16], 0.02, C.dunkel, { seg: 7 });
    }
    // die Anzeige: schwarzes Feld im Rahmen (die Ziffern bewegen sich)
    F.rbox(ANZEIGE.x, ANZEIGE.y - 0.05, -Z + 0.115, 0.86, 0.5, 0.05, 0.02, C.dunkel, { seg: 1, bottom: true });
    F.box(ANZEIGE.x, ANZEIGE.y, -Z + 0.136, ANZEIGE.b, 0.4, 0.012, C.schwarz, { skip: 'k' });
    leuchtschrift(b, 'SEC', ANZEIGE.x + ANZEIGE.sec.x, ANZEIGE.y + 0.07, -Z + 0.1445, ANZEIGE.sec.h, C.licht, { dick: 0.1 });
    wagenrad(b, -1.36, boden + 0.42, -Z + 0.2, 0.4);
  }
  // Lichterketten vom Tor nach hinten
  for (const s of [-1, 1]) {
    const x = s * (X - 0.12);
    let vorher = null;
    for (let i = 0; i <= 8; i++) {
      const k = i / 8;
      const p = [x, lerpen(h - 0.12, 2.42, k) - 0.34 * Math.sin(k * Math.PI), lerpen(Z - 0.12, -Z + 0.14, k)];
      if (near && vorher) F.rod(vorher, p, 0.006, C.schwarz, { seg: 4 });
      if (i && i < 8) L.ball(p[0], p[1] - 0.05, p[2], 0.045, C.licht, { ws: near ? 10 : 4, hs: near ? 7 : 3, flat: true });
      vorher = p;
    }
  }
  return { w, d, h: oben + 0.44, steht: { breit: w, tief: d, rand: 0.6 }, fleck: [w + 0.4, d + 0.4] };
}
const lerpen = (a, b, k) => a + (b - a) * k;

/** Parkschild vor der Lücke, unter dem P: ein Bullenkopf (platzladen.js parkschild). */
export function bullenZeichen(b, y) {
  const platte = (pts, col, z = 0) => b.F.extrude(pts, 0.045 + z, 0.062 + z, col, { caps: 'f' });
  const m = y + 0.2;
  platte([[-0.075, m + 0.09], [-0.085, m - 0.02], [-0.045, m - 0.13], [0.045, m - 0.13], [0.085, m - 0.02], [0.075, m + 0.09]], C.dunkel);
  platte([[-0.05, m - 0.06], [-0.05, m - 0.135], [0.05, m - 0.135], [0.05, m - 0.06]], C.hell, 0.004);
  for (const s of [-1, 1]) {
    const horn = [[0.07, 0.085], [0.07, 0.045], [0.15, 0.06], [0.2, 0.1], [0.215, 0.175], [0.17, 0.115], [0.13, 0.095]].map(([x, yy]) => [s * x, m + yy]);
    platte(s > 0 ? horn : horn.reverse(), C.dunkel);
  }
}

/** Meldet den Bullenring mit prop(name, kind, make, o) im Baukasten der Straße an (platzladen.js). */
export const bullenring = (prop) => prop('platzBullenring', 'market', huelle, { tints: [0xffffff] });

// Die Concorde der Flugausstellung in Hermeskeil nach ihren Fotos (#680, Runde 9), ein Nachbau mit einem Café darin. Bis zum 2.1.2027 stand
// dort ein Frachtflugzeug aus dem Baukasten. Das Flugzeug ist auf 72 Hundertstel verkleinert, sonst passte es nicht auf den Platz. Die
// Schriftzüge fehlen mit Absicht. Vorbilder: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Der Bug zeigt nach rechts.
import { FASSADE, HOLZ, LACK, PAL as P } from './palette.js';
import { mix } from './citycore.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { loft } from './wahrzeichen-formen.js';

const { cos, sin, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const weiss = mix(FASSADE.weiss, P.tuenche[0], 0.6);
const weinrot = mix(LACK.weinrot, HOLZ.ochsenblut, 0.5);
const hellblau = mix(LACK.himmel, P.skyTop, 0.45);
const stahlgrau = mix(FASSADE.zink, FASSADE.blech, 0.4);
const dunkel = mix(P.ink, P.glassDark, 0.3);
const halle = mix(FASSADE.dunkelrot, FASSADE.nussbaum, 0.35);

// Rumpf von hinten nach vorn: [Meter ab Heck, Höhe der Mitte, halbe Breite, halbe Höhe]
const RUMPF = [[0, 0.62, 0.04, 0.05], [2.4, 0.5, 0.34, 0.4], [6, 0.24, 0.72, 0.84], [10.5, 0.06, 0.98, 1.1], [14.5, 0, 1.04, 1.19], [33, 0, 1.04, 1.19], [35.4, 0.02, 1.02, 1.19], [37.2, -0.08, 0.94, 1.03], [39, -0.26, 0.74, 0.72], [41.4, -0.47, 0.44, 0.42], [43.4, -0.66, 0.18, 0.17], [44.4, -0.76, 0.02, 0.02]];
const spant = s => { let i = 1; while (i < RUMPF.length - 1 && RUMPF[i][0] < s) i++; const [p, q] = [RUMPF[i - 1], RUMPF[i]]; const t = (s - p[0]) / (q[0] - p[0]); return p.map((v, k) => v + (q[k] - v) * t); };
// Die Tragfläche: Vorderkante in einer geschwungenen Linie, [Meter ab Heck, Abstand von der Mitte]
const FLUEGEL = [[32, 0.7], [28.4, 1.55], [24.5, 2.5], [20.5, 3.6], [16.6, 4.95], [13, 6.7], [10.2, 8.2], [8.2, 8.85], [6.6, 8.9], [5.9, 8.6], [5.2, 5], [4.7, 0.8]];

export const concordeHermeskeil = davorFrei(teil(45.4, 18.2, 10.6, b => {
  const { F, G, lod } = b;
  const [x0, yc, zc] = [-22.2, 4.4, -9.2];
  const seg = lod ? 8 : 16;
  // Hinten rechts die rostbraune Ausstellungshalle
  F.box(17, 0, -16.4, 10.6, 7.6, 3.4, halle, { skip: 'b' });
  F.box(17, 7.58, -16.4, 10.8, 0.24, 3.6, mix(halle, FASSADE.zink, 0.4), { bottom: true });
  b.at(17, 0, -14.7, 0, () => {
    beide(s => { F.box(s * 2.65, 5, 0.02, 5, 1.6, 0.08, LACK.graphit, { skip: 'k', bottom: true }); G.rect(s * 2.65, 5.1, 0.07, 4.8, 1.4, mix(P.glassDark, P.ink, 0.5), { licht: b.brennt(s, 5) }); });
    if (!lod) for (let i = 0; i < 26; i++) { const x = -5.1 + i * 0.408; F.box(x, 0.1, 0.02, 0.1, 4.8, 0.06, mix(halle, P.ink, 0.25), { skip: 'kb' }); F.box(x, 6.7, 0.02, 0.1, 0.84, 0.06, mix(halle, P.ink, 0.25), { skip: 'kb' }); }
  });
  b.at(x0, yc, zc, 0, () => {
    // Der Rumpf liegt auf der Seite: Der Körper wächst längs x, der Bug senkt sich zur Spitze
    b.xf([0, 0, 0], [0, 0, -PI / 2], 1, () => loft(F, RUMPF.map(([s, h, r, v]) => [Array.from({ length: seg }, (_, i) => { const a = (i + 0.5) * 2 * PI / seg; return [-h - v * sin(a), r * cos(a)]; }), s]), weiss, { smooth: 0.6, g: [1, 1] }));
    const haut = (s, a, e, um) => { const [, h, r, v] = spant(s); return [s, h + (v + um) * sin(a), e * (r + um) * cos(a)]; };
    const feld = (e, s0, s1, a0, a1, farbe, um = 0.018, c0 = a0, c1 = a1) => { const q = [haut(s0, a0, e, um), haut(s1, c0, e, um), haut(s1, c1, e, um), haut(s0, a1, e, um)]; F.quad(...(e > 0 ? q : q.reverse()), farbe); };
    for (const e of [1, -1]) {
      // Das rote Band läuft vorn in einer Spitze aus, darin die kleinen Fenster
      const stellen = [7.4, 9, 11, 13, 14.5, 18, 22, 26, 30];
      for (let i = 1; i < stellen.length; i++) feld(e, stellen[i - 1], stellen[i], 0.16, 0.52, weinrot);
      feld(e, 30, 33.6, 0.16, 0.52, weinrot, 0.018, 0.5, 0.54);
      if (!lod) for (let s = 8.4; s < 31; s += 0.72) feld(e, s, s + 0.2, 0.25, 0.42, FASSADE.nebel, 0.03);
      // Tür, Cockpitfenster und die graue Nase davor
      feld(e, 31.6, 32.5, 0.1, 0.86, mix(weiss, FASSADE.zink, 0.35), 0.022);
      feld(e, 35.3, 36, 0.5, 0.86, mix(P.glass, LACK.sonne, 0.45), 0.03, 0.5, 0.8);
      feld(e, 36.1, 36.7, 0.5, 0.8, mix(P.glass, LACK.sonne, 0.45), 0.03, 0.5, 0.74);
      feld(e, 36.8, 37.9, 0.55, 1.5, mix(P.glassDark, FASSADE.zink, 0.3), 0.03, 0.62, 1.5);
      feld(e, 38, 39, 0.62, 1.5, mix(P.glassDark, FASSADE.zink, 0.3), 0.03, 0.9, 1.5);
      // Kleine Leitfläche am Bug
      b.xf([33.6, -0.28, e * 0.96], [e * 0.1, 0, 0], 1, () => F.extrude([[0, 0], [2.4, 0], [1.2, 0.35]].map(([u, v]) => [u, v]), -0.03, 0.03, weiss));
    }
    F.extrude([[28.2, 1.1], [28.6, 1.1], [28.3, 1.72], [28.1, 1.72]], -0.05, 0.05, weiss);
    // Die Deltaflügel sind eine einzige dünne Platte unter dem Rumpf
    const rand = k => [...FLUEGEL.map(([s, w]) => [16 + (s - 16) * k, w * k]), ...[...FLUEGEL].reverse().map(([s, w]) => [16 + (s - 16) * k, -w * k])];
    b.xf([0, -0.86, 0], [-PI / 2, 0, 0], 1, () => { F.extrude(rand(1), -0.05, 0.1, weiss, { caps: 'fb' }); F.extrude(rand(0.93), 0.1, 0.24, weiss, { caps: 'f' }); });
    // Je zwei Triebwerke in einem Kasten unter jedem Flügel
    beide(s => {
      b.at(0, 0, s * 4.2, 0, () => { F.extrude([[4.4, -0.95], [11.4, -0.95], [10.6, -1.86], [5, -1.72]], -0.95, 0.95, mix(weiss, FASSADE.zink, 0.45)); b.at(11.02, 0, 0, PI / 2, () => { for (const u of [-0.47, 0.47]) F.box(u, -1.72, -0.02, 0.76, 0.66, 0.2, dunkel, { skip: 'k', bottom: true }); }); });
      b.at(4.66, 0, s * 4.2, -PI / 2, () => { for (const u of [-0.47, 0.47]) F.box(u, -1.62, 0, 0.72, 0.56, 0.2, dunkel, { skip: 'k', bottom: true }); });
    });
    // Seitenleitwerk mit blauen Streifen
    const flosse = [[11.4, 0.95], [8.2, 2], [6.9, 2.7], [4.5, 5.6], [2.8, 5.65], [2.1, 4.2], [2.5, 1.2], [1.9, 0.9]];
    F.extrude(flosse, -0.12, 0.12, weiss);
    const streifen = (a, c, farbe) => { const vorn = y => y < 2.7 ? 8.2 - (y - 2) * 1.857 : 6.9 - (y - 2.7) * 0.8276; const hinten = y => y > 4.2 ? 2.1 + (y - 4.2) * 0.4828 : 2.5 - (y - 1.2) * 0.1333; for (const e of [1, -1]) F.extrude([[hinten(a) + 0.05, a], [vorn(a) - 0.05, a], [vorn(c) - 0.05, c], [hinten(c) + 0.05, c]], e > 0 ? 0.12 : -0.14, e > 0 ? 0.14 : -0.12, farbe, { caps: e > 0 ? 'f' : 'b' }); };
    streifen(2.75, 4.2, mix(hellblau, LACK.kornblume, 0.35));
    streifen(2.2, 2.45, hellblau);
    streifen(4.45, 4.7, hellblau);
  });
  // Stützen aus Stahl tragen das Flugzeug, hinten dunkle, vorn helle
  const boden = yc - 1.1;
  for (const [s, farbe, spreiz] of [[9.5, LACK.graphit, 2.4], [17.5, LACK.graphit, 1.9], [28.8, stahlgrau, 1.5], [34.6, stahlgrau, 1.2]]) beide(e => {
    F.rod([x0 + s, 0, zc + e * spreiz], [x0 + s, boden + (s < 20 ? 0.1 : 0.3), zc + e * spreiz * 0.36], 0.1, farbe, { seg: 5 });
    F.rod([x0 + s + 1.6, 0, zc + e * spreiz], [x0 + s, boden + (s < 20 ? 0.1 : 0.2), zc + e * spreiz * 0.36], 0.08, farbe, { seg: 4 });
  });
  // Vorn die graue Treppe zur Tür: Podest, Stufen und Geländer
  const [px, py, pz] = [x0 + 32, 4.05, -6.9];
  F.box(px, py - 0.12, pz, 2.2, 0.12, 2, stahlgrau, { bottom: true });
  const [tx, n] = [px - 1.1, lod ? 7 : 14];
  for (let i = 0; i < n; i++) F.box(tx - (i + 0.5) * 5.4 / n, py - (i + 1) * py / (n + 1), pz + 0.4, 5.4 / n + 0.05, 0.07, 1.1, stahlgrau, { bottom: true });
  for (const z of [pz - 0.18, pz + 0.98]) {
    F.rod([tx, py - 0.1, z], [tx - 5.5, 0.05, z], 0.09, stahlgrau, { seg: 4 });
    F.rod([tx, py + 1, z], [tx - 5.5, 1.1, z], 0.045, FASSADE.nebel, { seg: 4 });
    for (let i = 0; i <= (lod ? 2 : 6); i++) { const t = i / (lod ? 2 : 6); F.rod([tx - 5.5 * t, (py - 0.1) * (1 - t), z], [tx - 5.5 * t, (py - 0.1) * (1 - t) + 1.1, z], 0.04, FASSADE.nebel, { seg: 3 }); }
  }
  F.rod([tx, py + 1, pz + 0.98], [px + 1.1, py + 1, pz + 0.98], 0.045, FASSADE.nebel, { seg: 4 });
  for (const x of [px - 1, px + 1]) F.rod([x, 0, pz + 0.95], [x, py + 1, pz + 0.95], 0.07, stahlgrau, { seg: 4 });
  F.rod([px + 1, 0, pz + 0.95], [px - 1, py - 0.2, pz + 0.95], 0.06, stahlgrau, { seg: 4 });
  // Hinter dem Bug und am Heck zwei blaue Fluggasttreppen
  const treppe = (xo, xu, z, yo) => {
    const r = Math.sign(xu - xo);
    F.extrude(r > 0 ? [[xo, yo], [xo, yo - 1], [xu - 0.9, 0], [xu, 0], [xu, 0.5]] : [[xo, yo], [xu, 0.5], [xu, 0], [xu + 0.9, 0], [xo, yo - 1]], z - 0.62, z + 0.62, hellblau);
    for (const e of [-0.66, 0.66]) F.extrude(r > 0 ? [[xo, yo + 0.95], [xo, yo - 0.02], [xu, 0.48], [xu, 1.3]] : [[xo, yo + 0.95], [xu, 1.3], [xu, 0.48], [xo, yo - 0.02]], z + e - 0.05, z + e + 0.05, FASSADE.weiss);
    if (!lod) for (const t of [0.2, 0.85]) F.cyl(xo + (xu - xo) * t, 0, z, 0.24, 0.24, 0.4, LACK.graphit, { seg: 8 });
  };
  treppe(x0 + 32.6, x0 + 39.6, -11.7, 3.9);
  F.box(x0 + 32, 2.9, -11.4, 1.3, 1, 1.5, hellblau, { bottom: true });
  F.box(x0 + 4, 3.5, zc, 3, 2.1, 3, hellblau, { bottom: true });
  F.box(x0 + 4, 5.6, zc, 3.2, 0.14, 3.2, FASSADE.weiss, { bottom: true });
  treppe(x0 + 3.9, x0 + 0.1, -6.9, 3.6);
  // Unter dem Rumpf parkt der gelbe Flugzeugschlepper
  const gelb = mix(LACK.sonne, LACK.ocker, 0.4);
  b.at(x0 + 31.4, 0, -9.6, 0, () => {
    F.box(0, 0.45, 0, 6.6, 0.95, 1.9, gelb, { bottom: true });
    F.box(0.1, 0.32, 0, 6.44, 0.24, 1.94, LACK.kornblume, { bottom: true });
    F.box(2.2, 1.38, 0, 1.5, 0.62, 1.7, gelb, { skip: 'b' });
    for (const ry of [0, PI]) b.at(2.2, 0, 0, ry, () => F.rect(0, 1.46, 0.862, 1.2, 0.42, dunkel));
    b.at(2.2, 0, 0, PI / 2, () => F.rect(0, 1.46, 0.762, 1.5, 0.42, dunkel));
    F.box(-1.4, 1.38, 0, 2.6, 0.3, 1.5, mix(gelb, LACK.graphit, 0.5), { skip: 'b' });
    for (const x of [-2.1, 0.5]) beide(s => b.xf([x, 0.58, s * 0.86], [PI / 2, 0, 0], 1, () => { F.cyl(0, -0.16, 0, 0.58, 0.58, 0.34, LACK.graphit, { seg: lod ? 8 : 14, bottom: true }); F.cyl(0, s > 0 ? 0.18 : -0.2, 0, 0.26, 0.26, 0.03, stahlgrau, { seg: 8, bottom: true }); }));
    // Die Scheinwerfer leuchten nur nach vorn
    beide(s => { F.box(3.32, 0.8, s * 0.6, 0.06, 0.2, 0.3, LACK.graphit, { bottom: true }); b.at(3.365, 0, s * 0.6, PI / 2, () => G.rect(0, 0.82, 0, 0.26, 0.16, P.gold, { licht: true })); });
  });
  // Dahinter ein Zaun, vorn rechts der Blumenkübel aus Beton
  const zaun = lod ? 7 : 26;
  for (const y of [0.25, 1.2]) F.box(-5.6, y, -17.7, 33, 0.07, 0.07, stahlgrau, { bottom: true });
  for (let i = 0; i <= zaun; i++) F.box(-22.1 + i * 33 / zaun, 0, -17.7, 0.06, 1.3, 0.06, stahlgrau, { skip: 'b' });
  F.cyl(20.2, 0, -4.2, 0.95, 1.1, 0.75, FASSADE.beton, { seg: lod ? 8 : 16 });
  for (const [dx, dz] of [[0, 0], [0.5, 0.2], [-0.5, 0.1]]) busch(b, 20.2 + dx, 0.95, -4.2 + dz, 0.5);
}));

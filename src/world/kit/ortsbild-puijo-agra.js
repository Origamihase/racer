// Der Puijo-Turm mit einer Sprungschanze in Kuopio und das Weiße Haus im Agra-Park in Markkleeberg, nach ihren Fotos (#680, Runde 10). Bis
// zum 2.1.2027 standen dort ein allgemeiner Aussichtsturm, ein Palais und ein Segel aus dem Baukasten. Vorbilder und was fehlt:
// plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BRUCHSTEIN, RINDE, STOFFDACH } from '../../curve.js';
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { sprossenfenster } from './ortsbild-tuerme.js';
import { spruce } from './parts.js';

const { cos, sin, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);

// ==== Puijo, Kuopio =======================================================================================================================
const puijobeton = mix(FASSADE.beton, FASSADE.kiesel, 0.35);
const puijohell = mix(FASSADE.nebel, FASSADE.zink, 0.35);
const puijodunkel = mix(LACK.graphit, FASSADE.anthrazit, 0.5);
const puijoholz = mix(HOLZ.grau, DECKE.schindel, 0.4);
const puijomatte = mix(LACK.tanne, FASSADE.tanne, 0.45);
const puijofeld = mix(STEIN.feldstein, STEIN.granit, 0.4);

export const puijoKuopio = davorFrei(teil(45, 18.6, 46.8, b => {
  const { F, G, lod } = b;
  const seg = lod ? 12 : 28;
  const [tx, tz] = [12.4, -9.6];
  // ---- Turm: glatter Schaft aus Beton, oben der Korb, der sich nach oben weitet
  b.at(tx, 0, tz, 0, () => {
    F.lathe(0, 0, 0, [[2.55, 0], [2.4, 4], [2.25, 30.4]], puijobeton, { seg, top: false });
    F.lathe(0, 0, 0, [[2.2, 25.6], [2.95, 26], [2.95, 26.35], [2.2, 26.4]], puijohell, { seg, top: false });
    F.lathe(0, 0, 0, [[2.2, 29], [2.7, 29.2], [2.7, 29.5], [2.2, 29.55]], puijohell, { seg, top: false });
    if (!lod) {
      for (const [r, y] of [[2.88, 26.95], [2.62, 30.05]]) F.torus(0, y, 0, r, 0.035, FASSADE.zink, { seg: 20, tube: 3 });
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; F.rod([2.88 * sin(a), 26.3, 2.88 * cos(a)], [2.88 * sin(a), 26.95, 2.88 * cos(a)], 0.03, FASSADE.zink, { seg: 3 }); }
      // Richtfunk und Antennen unter dem Korb
      for (const [a, h] of [[0.5, 1.5], [-0.35, 1.2], [1.4, 1.3], [-1.3, 1.6], [2.6, 1.3], [-2.4, 1.2]]) F.box(2.66 * sin(a), 28.3, 2.66 * cos(a), 0.22, h, 0.22, FASSADE.weiss, { bottom: true });
      for (const a of [0.05, 1, -0.9]) b.at(0, 0, 0, a, () => b.xf([0, 30.3, 2.62], [PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.42, 0.3, 0.26, FASSADE.weiss, { seg: 10, bottom: true })));
    }
    F.lathe(0, 0, 0, [[2.2, 29.9], [3.3, 32.2]], puijohell, { seg, top: false });
    // Der Korb hat sechzehn Felder mit zwei Fensterreihen
    const n = 16;
    const korb = y => 3.3 + (y - 32.2) * 1.75 / 4.4;
    F.lathe(0, 0, 0, [[3.28, 32.1], [3.34, 32.25], [korb(36.6), 36.6], [5.05, 37.9]], puijodunkel, { seg: n, facet: true, top: false });
    const feld = (i, y0, y1, farbe, o) => {
      const r = (y) => Math.min(korb(y), 5.05) * cos(PI / n) + 0.05;
      const a = i * 2 * PI / n;
      const [w0, w1] = [r(y0) * Math.tan(PI / n) - 0.16, r(y1) * Math.tan(PI / n) - 0.16];
      const p = (u, y) => [r(y) * sin(a) + u * cos(a), y, r(y) * cos(a) - u * sin(a)];
      (o ? G : F).quad(p(-w0, y0), p(w0, y0), p(w1, y1), p(-w1, y1), farbe, o ? { licht: true } : undefined);
    };
    for (let i = 0; i < n; i++) {
      const a0 = (i + 0.5) * 2 * PI / n;
      feld(i, 34.75, 35.6, mix(P.glass, P.glassDark, 0.3), true);
      feld(i, 36.65, 37.55, mix(P.glass, P.glassDark, 0.3), true);
      const q = (r, y) => [r * sin(a0), y, r * cos(a0)];
      if (!lod) { F.rod(q(3.36, 32.2), q(korb(36.6) + 0.04, 36.6), 0.07, puijohell, { seg: 3 }); F.rod(q(korb(36.6) + 0.04, 36.6), q(5.1, 37.95), 0.07, puijohell, { seg: 3 }); }
    }
    F.lathe(0, 0, 0, [[5.05, 37.85], [5.2, 37.95], [5.2, 38.15], [4.5, 38.3]], puijohell, { seg, bottom: true });
    F.lathe(0, 0, 0, [[3.5, 38.1], [3.5, 39.6], [2.6, 39.7], [2.6, 40.9]], mix(puijohell, puijobeton, 0.4), { seg });
    F.lathe(0, 0, 0, [[2.5, 40.4], [3.15, 40.7], [3.3, 41.7]], FASSADE.weiss, { seg, top: false });
    F.lathe(0, 0, 0, [[3.24, 41.7], [3.1, 40.75], [0.3, 40.72]].reverse(), puijohell, { seg, top: false });
    F.cyl(0, 40.6, 0, 0.9, 0.9, 1.6, puijohell, { seg: 10 });
    F.rod([0, 42, 0], [0, 46.6, 0], 0.07, FASSADE.zink, { seg: 4 });
    if (!lod) for (const [x, z, h] of [[0.5, 0.2, 3], [-0.45, 0.35, 2.4], [0.1, -0.5, 2.7], [2.6, 0.6, 1.4], [-2.5, -0.4, 1.2]]) F.rod([x, 41, z], [x, 41 + h, z], 0.035, FASSADE.zink, { seg: 3 });
    for (const y of [43.6, 44.6]) F.rod([-0.55, y, 0], [0.55, y, 0], 0.04, FASSADE.zink, { seg: 3 });
  });
  // ---- Am Fuß das Gasthaus: weiß gerahmte Fenster, rechts ein Anbau aus Feldsteinen mit runder Tür
  b.mauerwerk([puijofeld], () => F.box(tx + 0.6, 0, -6.5, 5.6, 3.5, 4.2, puijofeld, { skip: 'b' }), BRUCHSTEIN);
  F.box(tx + 0.6, 3.45, -6.5, 5.9, 0.18, 4.5, LACK.graphit, { bottom: true });
  b.at(tx - 0.2, 0, -4.4, 0, () => { F.extrude(arch(0, 1.5, 0, 2.5, lod ? 4 : 8), 0, 0.05, mix(puijofeld, STEIN.kalk, 0.3), { caps: 'f' }); F.extrude(arch(0, 1.16, 0, 2.28, lod ? 4 : 8), 0.07, 0.08, HOLZ.dunkel, EBEN); });
  const [hx0, hx1, hz0, hz1] = [-0.6, tx - 2.2, -9.4, -4];
  const holzwand = mix(HOLZ.honig, HOLZ.eiche, 0.4);
  F.box((hx0 + hx1) / 2, 0, (hz0 + hz1) / 2, hx1 - hx0, 3, hz1 - hz0, holzwand, { skip: 'tb' });
  b.at(hx0, 0, (hz0 + hz1) / 2, -PI / 2, () => F.extrude([[-2.7, 2.9], [2.7, 2.9], [0, 4.1]], -0.3, 0, holzwand, { caps: 'f' }));
  langdach(b, hx0 - 0.5, hx1 + 0.05, (hz0 + hz1) / 2, 2.7, 3, 4.3, mix(DECKE.anthrazit, DECKE.pech, 0.4), 0.8);
  b.at(0, 0, hz1, 0, () => {
    F.box((hx0 + hx1) / 2, 0, 0.05, hx1 - hx0, 2.95, 0.1, FASSADE.weiss, { skip: 'kb' });
    for (const [u, w, y, h] of [[1.1, 2, 0.95, 1.4], [3.5, 1.9, 0.95, 1.4], [5.7, 1.7, 0.1, 2.3], [8.3, 2.2, 0.95, 1.4]]) { const an = b.brennt(u, y); (an ? G : F).rect(u, y, 0.12, w, h, dunkel, { licht: an }); if (!lod) for (const f of [-0.17, 0.17]) F.box(u + f * w, y, 0.13, 0.07, h, 0.05, FASSADE.weiss, { skip: 'kb' }); }
  });
  // ---- Die Schanze: Holzbahn auf Stahlstützen, grüne Matten mit zwei weißen Spuren, am Anlauf ein kleines Blechhaus
  const bahn = [[4.6, 20.4], [0.6, 15.6], [-3.4, 11.3], [-7.4, 7.9], [-11.4, 5.5], [-15.4, 4], [-19.6, 3.2]];
  const [bz0, bz1] = [-16.4, -12.8];
  const bm = (bz0 + bz1) / 2;
  const unten = bahn.map(([x, y]) => [x, y - 0.75]).reverse();
  F.extrude([...bahn, ...unten], bz0, bz1, puijoholz);
  for (let i = 1; i < bahn.length; i++) {
    const [[xa, ya], [xb, yb]] = [bahn[i - 1], bahn[i]];
    const streif = (z0, z1, d, farbe) => F.quad([xb, yb + d, z1], [xa, ya + d, z1], [xa, ya + d, z0], [xb, yb + d, z0], farbe);
    b.organisch(() => streif(bz0 + 0.5, bz1 - 0.9, 0.03, puijomatte), STOFFDACH); // im Winter liegt darauf Schnee
    for (const z of [bm - 0.55, bm + 0.1]) streif(z - 0.14, z + 0.14, 0.06, FASSADE.weiss);
    // Geländer auf beiden Seiten
    for (const z of [bz0 + 0.06, bz1 - 0.06]) {
      for (const h of lod ? [0.95] : [0.5, 0.95]) F.rod([xa, ya + h, z], [xb, yb + h, z], 0.045, puijoholz, { seg: 3 });
      if (!lod) for (let k = 0; k < 3; k++) { const t = k / 3; const [x, y] = [xa + (xb - xa) * t, ya + (yb - ya) * t]; F.rod([x, y - 0.3, z], [x, y + 0.95, z], 0.045, puijoholz, { seg: 3 }); }
    }
  }
  const stahl = mix(FASSADE.blech, HOLZ.grau, 0.4);
  for (const [x, y] of [[3.6, 18.4], [-1.4, 12.6], [-6.4, 7.8]]) {
    for (const z of [bz0 + 0.3, bz1 - 0.3]) { F.rod([x, 0, z], [x, y, z], 0.13, stahl, { seg: lod ? 4 : 6 }); F.rod([x - 1.7, 0, z], [x - 1.7, y - 1.9, z], 0.13, stahl, { seg: lod ? 4 : 6 }); if (!lod) for (let k = 0; k * 4 + 4 < y - 1.9; k++) F.rod([x, k * 4, z], [x - 1.7, k * 4 + 4, z], 0.06, stahl, { seg: 4 }); }
    for (let k = 1; k * 4 < y; k++) F.rod([x, k * 4, bz0 + 0.3], [x, k * 4, bz1 - 0.3], 0.07, stahl, { seg: 4 });
  }
  for (const x of [-11.6, -16.6]) F.box(x, 0, bm, 0.9, x < -12 ? 3 : 4.9, 2.4, puijobeton, { skip: 'tb' });
  F.box(4.9, 20.1, bm, 1.9, 0.2, 3.6, puijoholz, { bottom: true });
  F.box(5, 20.3, bm, 1.3, 1.9, 2.1, FASSADE.zink, { skip: 'b' });
  // ---- Fichten rundherum
  for (const [x, z, r, h] of [[-20.4, -5.4, 1.7, 9.5], [-15.6, -3.6, 1.9, 11.5], [-9.6, -5.2, 1.6, 9], [-5, -3.8, 1.9, 12], [20.4, -6, 1.8, 11], [17.8, -13.4, 2, 14], [8, -15.6, 1.9, 13], [-12.4, -8.8, 1.8, 10]]) spruce(b, x, 0, z, r, h);
}));

// ==== Weißes Haus im Agra-Park, Markkleeberg ==============================================================================================
const agraweiss = mix(FASSADE.weiss, FASSADE.rosenstein, 0.1);
const agrastein = mix(FASSADE.creme, FASSADE.rosenstein, 0.34);
const agraschatten = mix(agrastein, STEIN.bruch, 0.3);

export const weissesHausMarkkleeberg = davorFrei(teil(27, 18.4, 18.8, b => {
  const { F, lod } = b;
  const [hw, zf, zb] = [10.4, -5, -17.9]; // halbe Breite, Front und Rückwand
  const [zm, t] = [(zf + zb) / 2, zf - zb];
  const [rw, rf] = [4.5, zf + 1.9]; // der Mittelbau mit den Säulen
  const S = 0.75; // Sockel bis zur obersten Stufe
  const kasten = (w, d, y, h, farbe, z = zm, o = {}) => F.box(0, y, z, w, h, d, farbe, { bottom: true, ...o });
  // ---- Erdgeschoss mit Putzquadern, darüber zwei glatte Geschosse
  F.box(0, 0, zm, 2 * hw + 0.3, S, t + 0.3, mix(STEIN.bruch, agrastein, 0.3), { skip: 'b' });
  F.box(0, S - 0.05, zm, 2 * hw, 4, t, agrastein, { skip: 'tb' });
  for (let i = 0; i < (lod ? 4 : 8); i++) { const h = lod ? 0.92 : 0.46; F.box(0, S + i * h, zm, 2 * hw + 0.14, h - (lod ? 0.14 : 0.1), t + 0.14, agraweiss, { bottom: true }); }
  kasten(2 * hw + 0.5, t + 0.5, 4.52, 0.26, agrastein);
  F.box(0, 4.7, zm, 2 * hw - 0.1, 8.2, t - 0.1, agraweiss, { skip: 'tb' });
  kasten(2 * hw + 0.12, t + 0.12, 11.35, 0.18, agrastein);
  kasten(2 * hw + 0.12, t + 0.12, 12.1, 0.3, agrastein);
  kasten(2 * hw + 1.3, t + 1.3, 12.62, 0.3, agrastein);
  kasten(2 * hw + 0.1, t + 0.1, 12.9, 0.22, agrastein);
  if (!lod) for (const ry of [0, PI / 2, -PI / 2]) b.at(0, 0, zm, ry, () => { const [l, z] = ry ? [t / 2, hw] : [hw, t / 2]; for (let u = -l + 0.2; u < l; u += 0.62) if (ry || Math.abs(u) > rw + 0.6) F.box(u, 12.4, z + 0.22, 0.3, 0.22, 0.52, agrastein, { skip: 'kt', bottom: true }); });
  // Balustrade auf dem Dach: kleine Säulen zwischen festen Pfosten
  const balustrade = (u0, u1, y, z, h = 0.72) => {
    F.box((u0 + u1) / 2, y, z, u1 - u0, 0.16, 0.34, agrastein, { skip: 'b' });
    F.box((u0 + u1) / 2, y + h, z, u1 - u0, 0.16, 0.38, agrastein, { bottom: true });
    if (lod) F.box((u0 + u1) / 2, y + 0.1, z, u1 - u0 - 0.06, h, 0.1, agraschatten, { skip: 'tb' });
    else for (let i = 0, n = Math.round((u1 - u0) / 0.36); i < n; i++) F.frust(u0 + (i + 0.5) * (u1 - u0) / n, y + 0.14, z, 0.2, 0.2, 0.11, 0.11, h - 0.12, agraweiss, { skip: 'tb' });
  };
  const pfosten = (u, y, z, w = 0.75, h = 0.98) => F.box(u, y, z, w, h, 0.42, agrastein, { skip: 'b' });
  for (const ry of [0, PI / 2, -PI / 2]) b.at(0, 0, zm, ry, () => {
    const [l, z] = ry ? [t / 2, hw - 0.3] : [hw, t / 2 - 0.3];
    if (ry) { balustrade(-l + 0.4, l - 0.7, 13.1, z); pfosten(0, 13.09, z + 0.02); } else beide(s => { balustrade(Math.min(s * (rw + 0.5), s * (l - 0.7)), Math.max(s * (rw + 0.5), s * (l - 0.7)), 13.1, z); pfosten(s * (l - 0.36), 13.09, z + 0.02); });
  });
  // ---- Fensterachse: unten mit Schlussstein, darüber mit Gesims und Brüstung, oben klein
  const achse = (u, laden, unten = true) => {
    if (unten) {
      F.box(u, 1.55, 0.09, 1.6, 2.75, 0.18, agrastein, { skip: 'k', bottom: true });
      if (laden) F.box(u, 1.75, 0.2, 1.1, 2.3, 0.08, mix(FASSADE.zink, FASSADE.frost, 0.4), { skip: 'k', bottom: true }); else b.at(u, 0, 0.12, 0, () => sprossenfenster(b, 0, 1.78, 0.96, 2.15, LACK.graphit, { quer: [0.66], rand: 0.06 }));
      F.extrude([[u - 0.24, 3.94], [u + 0.24, 3.94], [u + 0.36, 4.5], [u - 0.36, 4.5]], 0.1, 0.3, agraweiss);
      F.box(u, 1.42, 0.16, 1.85, 0.16, 0.32, agraschatten, { skip: 'k', bottom: true });
    }
    F.box(u, 4.86, 0.02, 2.1, 3.3, 0.1, agrastein, { skip: 'kb' });
    sprossenfenster(b, u, 5.8, 0.98, 2.05, LACK.graphit, { quer: [0.68], rand: 0.08, tiefe: 0.06 });
    F.box(u, 8.16, 0.14, 2.4, 0.22, 0.34, agrastein, { skip: 'k', bottom: true });
    F.box(u, 5.58, 0.12, 1.5, 0.12, 0.26, agrastein, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 6; i++) F.box(u - 0.6 + i * 0.24, 4.95, 0.11, 0.12, 0.62, 0.1, agraweiss, { skip: 'ktb' });
    F.box(u, 9.25, 0.02, 1.35, 1.95, 0.1, agrastein, { skip: 'k', bottom: true });
    sprossenfenster(b, u, 9.5, 0.95, 1.4, LACK.graphit, { quer: [], rand: 0.06, tiefe: 0.06 });
  };
  b.at(0, 0, zf, 0, () => { achse(-7.4, false); achse(7.4, true); });
  for (const s of [-1, 1]) b.at(s * hw, 0, zm, s * PI / 2, () => { for (const u of [-3.9, 0, 3.9]) achse(u, false, s > 0 || u < 0); }); // links steht vorn der Wintergarten davor
  // Eckquader an den oberen Geschossen
  beide(s => { for (let i = 0; i < (lod ? 5 : 11); i++) { const h = lod ? 1.28 : 0.58; const w = i % 2 ? 0.95 : 0.7; F.box(s * (hw + 0.02 - w / 2), 4.95 + i * h, zf - w / 2 + 0.02, w, h - 0.12, w, agrastein, { bottom: true }); } });
  // ---- Mittelbau: unten drei Öffnungen zwischen Pfeilern, oben eine Loggia mit vier Säulen
  F.box(0, 0, (zf + rf) / 2, 2 * rw, S, rf - zf, agraschatten, { skip: 'kb' });
  b.at(0, 0, zf, 0, () => {
    for (const u of [-2.55, 0, 2.55]) {
      F.box(u, S, 0.1, 1.35, 3, 0.1, agraschatten, { skip: 'kb' });
      b.at(0, 0, 0.09, 0, () => sprossenfenster(b, u, S + 0.06, 1.08, 2.75, LACK.graphit, { quer: [0.72], rand: 0.06, tiefe: 0.06 }));
      // In der Loggia Türen mit Bogengiebel und darüber kleine Fenster
      F.box(u, 5.1, 0.02, 1.35, 3, 0.1, agrastein, { skip: 'kb' });
      sprossenfenster(b, u, 5.2, 0.98, 2.6, LACK.graphit, { quer: [0.72], rand: 0.06, tiefe: 0.06 });
      F.extrude([[u - 0.82, 8.12], [u + 0.82, 8.12], [u + 0.82, 8.3], [u + 0.45, 8.52], [u, 8.6], [u - 0.45, 8.52], [u - 0.82, 8.3]], 0, 0.28, agrastein);
      F.box(u, 9.25, 0.02, 1.35, 1.8, 0.1, agrastein, { skip: 'k', bottom: true });
      sprossenfenster(b, u, 9.5, 0.95, 1.3, LACK.graphit, { quer: [], rand: 0.06, tiefe: 0.06 });
    }
  });
  const saeulen = [-3.95, -1.3, 1.3, 3.95];
  const pz = rf - 0.55;
  for (const u of saeulen) {
    F.box(u, 0, pz, 1.06, 4.1, 1.06, agrastein, { skip: 'tb' });
    for (let i = 0; i < (lod ? 4 : 8); i++) { const h = lod ? 0.86 : 0.43; F.box(u, S + i * h, pz, 1.18, h - (lod ? 0.14 : 0.1), 1.18, agraweiss, { bottom: true }); }
    F.box(u, 4.78, pz, 0.98, 0.95, 0.98, agrastein, { skip: 'b' });
    F.lathe(u, 5.72, pz, [[0.44, 0], [0.44, 0.1], [0.36, 0.2], [0.35, 2.2], [0.3, 4.75]], agrastein, { seg: lod ? 8 : 14, top: false });
    // Korinthisches Kapitell: Kelch mit ausladender Platte
    F.lathe(u, 10.45, pz, [[0.3, 0], [0.34, 0.08], [0.31, 0.12], [0.36, 0.4], [0.5, 0.66]], agraschatten, { seg: 8, facet: true });
    F.box(u, 11.08, pz, 1, 0.14, 1, agrastein, { bottom: true });
    if (!lod) for (let i = 0; i < 8; i++) { const a = i * PI / 4; F.ball(u + 0.4 * sin(a), 10.86 + (i % 2) * 0.12, pz + 0.4 * cos(a), 0.11, agrastein, { ws: 5, hs: 3 }); }
  }
  F.box(0, 4.1, (zf + rf) / 2, 2 * rw + 0.1, 0.44, rf - zf + 0.1, agrastein, { skip: 'k', bottom: true });
  F.box(0, 4.52, (zf + rf) / 2 + 0.12, 2 * rw + 0.5, 0.28, rf - zf + 0.24, agrastein, { skip: 'k', bottom: true });
  // Schmiedeeiserne Gitter zwischen den Sockeln
  for (const u of [-2.625, 0, 2.625]) {
    for (const y of [4.95, 5.62]) F.box(u, y, rf - 0.3, 1.66, 0.06, 0.06, P.ink, { bottom: true });
    for (let i = 0; i < (lod ? 5 : 11); i++) { const x = u - 0.78 + i * 1.56 / (lod ? 4 : 10); F.box(x, 4.95, rf - 0.3, 0.04, 0.68, 0.04, P.ink, { skip: 'tb' }); }
    if (!lod) b.at(u, 5.3, rf - 0.26, 0, () => b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.24, 0.03, P.ink, { seg: 10, tube: 3 })));
  }
  // Gebälk, Kranzgesims und die höhere Balustrade darüber
  F.box(0, 11.2, (zf + rf) / 2, 2 * rw + 0.1, 1.3, rf - zf + 0.1, agraweiss, { skip: 'kt', bottom: true });
  F.box(0, 11.55, (zf + rf) / 2, 2 * rw + 0.2, 0.14, rf - zf + 0.2, agrastein, { skip: 'k', bottom: true });
  F.box(0, 12.72, (zf + rf) / 2 + 0.25, 2 * rw + 1.3, 0.3, rf - zf + 0.75, agrastein, { skip: 'k', bottom: true });
  if (!lod) for (let u = -rw; u <= rw + 0.01; u += 0.6) F.box(u, 12.48, rf + 0.22, 0.28, 0.24, 0.5, agrastein, { skip: 'kt', bottom: true });
  b.at(0, 0, rf - 0.25, 0, () => { for (const u of [-3, 0, 3]) balustrade(u - 1.15, u + 1.15, 13.02, 0, 0.92); for (const u of [-4.42, -1.5, 1.5, 4.42]) pfosten(u, 13.01, 0.03, u * u > 9 ? 0.6 : 0.74, 1.26); });
  F.box(0, 13, (zf + rf) / 2 - 1, 2 * rw + 0.3, 0.9, 1.4, agraweiss, { skip: 'b' });
  // Freitreppe, Blumenkübel und die niedrigen Mauern der Auffahrt
  const n = lod ? 3 : 5;
  for (let i = 0; i < n; i++) F.box(0, 0, rf + (n - i) * 0.18, 2 * rw + 0.8, (i + 1) * S / n, (n - i) * 0.36, mix(STEIN.hellsand, STEIN.bruch, 0.3), { skip: 'kb' });
  beide(s => {
    b.at(s * 7.9, 0, rf + 0.9, 0, () => F.extrude([[-s * 3.2, 0], [s * 3.6, 0], [s * 3.6, 0.22], [-s * 1.4, 0.72], [-s * 3.2, 0.72]], -0.2, 0.2, mix(STEIN.bruch, agrastein, 0.35)));
    F.lathe(s * 4.1, S, rf + 0.35, [[0.2, 0], [0.3, 0.42]], DECKE.terra, { seg: 8 });
    b.organisch(() => F.ball(s * 4.1, S + 0.66, rf + 0.35, 0.3, P.crown[2], { ws: 6, hs: 4 }), RINDE);
  });
  // Links der Wintergarten, auf dem Dach ein Fahnenmast
  F.box(-hw - 0.95, 0, zm + 2, 1.9, 4.5, 6.4, agrastein, { skip: 'br' });
  F.box(-hw - 1, 4.5, zm + 2, 2.2, 0.24, 6.8, agrastein, { bottom: true });
  b.at(-hw - 1, 0, zm + 2, 0, () => { b.at(0.06, 0, 3.2, 0, () => sprossenfenster(b, 0, 1.3, 1.2, 2.5, LACK.graphit, { quer: [0.7] })); balustrade(-0.9, 0.8, 4.72, 3.1, 0.5); });
  F.cyl(0.5, 13.1, zm + 1, 0.06, 0.04, 5.4, FASSADE.zink, { seg: 5 });
  for (const [x, z, r] of [[-12, -3.2, 1], [12.2, -3.6, 1.2], [12.3, -6.4, 0.9]]) busch(b, x, r * 0.55, z, r);
}));

// Fort Worth, die Stockyards an der Exchange Avenue: links das Tor mit seinem Schild über dem Eingang zu den Gattern, in der Mitte das
// Haus aus gelbbraunem Backstein, rechts der weiße Laden mit dem geschwungenen Giebel und dem roten Pferd auf dem Balkon.
// Bis zum 30.12.2026 stand hier ein Treppengiebel wie in Lübeck (#672). Vorbild und was vereinfacht ist: plan/ORTE.md.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, klinker, teil } from './ortsbild-bau.js';

const { PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const scheibe = mix(P.glassDark, FASSADE.stahl, 0.35);
const steinrot = mix(FASSADE.lehm, BACKSTEINE.gelbklinker[3], 0.35);
const kranz = mix(FASSADE.lehm, BACKSTEINE.backstein[2], 0.35);
const kalk = mix(FASSADE.weiss, FASSADE.frost, 0.3);
const rot = mix(LACK.weinrot, LACK.geranie, 0.35);
const holz = mix(HOLZ.grau, HOLZ.braun, 0.35);
const saeule = mix(STEIN.hellsand, FASSADE.rosenstein, 0.4);

// Buchstaben aus geraden Strichen auf einem Feld von 0 bis 1 (breit) mal 0 bis 1 (hoch)
const SCHRIFT = {
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.36, 0.8, 0.36]], C: [[1, 0.94, 0.06, 0.94], [0.06, 1, 0.06, 0], [0.06, 0.06, 1, 0.06]],
  D: [[0.06, 0, 0.06, 1], [0, 0.94, 0.7, 0.94], [0.7, 0.94, 0.94, 0.7], [0.94, 0.74, 0.94, 0.26], [0.94, 0.3, 0.7, 0.06], [0.7, 0.06, 0, 0.06]],
  F: [[0.06, 0, 0.06, 1], [0, 0.94, 1, 0.94], [0, 0.5, 0.8, 0.5]], H: [[0.06, 0, 0.06, 1], [0.94, 0, 0.94, 1], [0, 0.5, 1, 0.5]],
  K: [[0.06, 0, 0.06, 1], [0.1, 0.44, 0.94, 1], [0.34, 0.6, 0.96, 0]], O: [[0.06, 0, 0.06, 1], [0.94, 0, 0.94, 1], [0, 0.94, 1, 0.94], [0, 0.06, 1, 0.06]],
  R: [[0.06, 0, 0.06, 1], [0, 0.94, 0.94, 0.94], [0.94, 1, 0.94, 0.44], [0, 0.48, 1, 0.48], [0.46, 0.48, 0.96, 0]],
  S: [[1, 0.94, 0.06, 0.94], [0.06, 1, 0.06, 0.48], [0, 0.5, 1, 0.5], [0.94, 0.52, 0.94, 0], [0, 0.06, 1, 0.06]],
  T: [[0, 0.94, 1, 0.94], [0.5, 0, 0.5, 1]], W: [[0, 1, 0.24, 0], [0.24, 0, 0.5, 0.8], [0.5, 0.8, 0.76, 0], [0.76, 0, 1, 1]], Y: [[0, 1, 0.5, 0.46], [1, 1, 0.5, 0.46], [0.5, 0.5, 0.5, 0]],
};
/** Eine Zeile Schrift um x = 0 auf der Ebene z, h hoch. */
function schrift(b, text, y, z, h, farbe) {
  const [w, luft, d] = [h * 0.62, h * 0.24, h * 0.085];
  const breit = text.length * w + (text.length - 1) * luft;
  [...text].forEach((c, i) => {
    const x0 = -breit / 2 + i * (w + luft);
    for (const [u0, v0, u1, v1] of SCHRIFT[c] ?? []) {
      const [ax, ay, cx, cy] = [x0 + u0 * w, y + v0 * h, x0 + u1 * w, y + v1 * h];
      const l = Math.hypot(cx - ax, cy - ay);
      const [nx, ny] = [-(cy - ay) / l * d, (cx - ax) / l * d];
      b.F.quad([ax - nx, ay - ny, z], [cx - nx, cy - ny, z], [cx + nx, cy + ny, z], [ax + nx, ay + ny, z], farbe, { beide: true });
    }
  });
}
/** Schiebefenster mit farbigem Rahmen. */
function fenster(b, x, y, w, h, rahmen) {
  const { F, G, lod } = b;
  F.box(x, y - 0.12, 0.02, w + 0.26, h + 0.24, 0.1, rahmen, { skip: 'k', bottom: true });
  G.rect(x, y, 0.085, w, h, scheibe, { licht: b.brennt(x, y) });
  if (!lod) F.rect(x, y + h / 2 - 0.05, 0.1, w, 0.1, rahmen);
}
/** Vordach aus Brettern auf Pfosten, wie vor jedem Laden der Straße. */
function vordach(b, w, y, tief, pfosten, farbe) {
  const { F, lod } = b;
  b.dach(() => F.quad([-w / 2, y - 0.5, tief], [w / 2, y - 0.5, tief], [w / 2, y + 0.35, 0.02], [-w / 2, y + 0.35, 0.02], holz, { beide: true }));
  F.box(0, y - 0.72, tief, w, 0.3, 0.12, farbe, { bottom: true });
  const n = lod ? 3 : pfosten;
  for (let i = 0; i < n; i++) F.box((i / (n - 1) - 0.5) * (w - 0.5), 0, tief - 0.1, 0.24, y - 0.6, 0.24, farbe, { skip: 'b' });
}
/** Das rote Pferd, es schaut nach rechts. */
function pferd(b, x, y, z, s) {
  const { F, lod } = b;
  const c = mix(HOLZ.falun, HOLZ.stamm, 0.35);
  const [ws, hs] = lod ? [6, 5] : [10, 8];
  b.organisch(() => {
    F.ball(x, y + 1.75 * s, z, 0.5 * s, c, { sx: 2.1, ws, hs });
    F.ball(x + 0.8 * s, y + 1.9 * s, z, 0.45 * s, c, { sy: 1.15, ws, hs });
    F.ball(x - 0.8 * s, y + 1.85 * s, z, 0.5 * s, c, { ws, hs });
    F.rod([x + 0.95 * s, y + 2 * s, z], [x + 1.5 * s, y + 2.95 * s, z], 0.25 * s, c, { seg: 7, caps: true });
    F.rod([x + 1.4 * s, y + 3 * s, z], [x + 2.05 * s, y + 2.65 * s, z], 0.19 * s, c, { seg: 7, caps: true });
    F.rod([x + 1.42 * s, y + 3.05 * s, z], [x + 1.36 * s, y + 3.4 * s, z], 0.07 * s, c, { seg: 4, caps: true });
    for (const [u, v] of [[-1.05, 0.2], [-0.9, -0.2], [0.85, 0.2], [1.05, -0.2]]) F.cyl(x + u * s, y, z + v * s, 0.09 * s, 0.17 * s, 1.6 * s, c, { seg: 6 });
    F.rod([x - 1.2 * s, y + 2.1 * s, z], [x - 1.7 * s, y + 0.9 * s, z], 0.1 * s, HOLZ.dunkel, { seg: 5, caps: true });
  });
}
/** Holzgatter: Pfosten und vier Bretter. */
function gatter(b, [x0, z0], [x1, z1], h) {
  const { F, lod } = b;
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / (lod ? 5 : 2.4)));
  for (let i = 0; i <= n; i++) F.box(x0 + (x1 - x0) * i / n, 0, z0 + (z1 - z0) * i / n, 0.2, h + 0.2, 0.2, holz, { skip: 'b' });
  for (let k = 0; k < 4; k++) F.rod([x0, 0.35 + k * (h - 0.4) / 3, z0], [x1, 0.35 + k * (h - 0.4) / 3, z1], 0.075, holz, { seg: 4 });
}

export const stockyards = davorFrei(klinker(teil(45.6, 13.5, 18, b => {
  const { F, G, lod } = b;
  // Links das Tor: zwei runde Pfeiler, dazwischen der Gitterträger mit dem weißen Schild
  const tx = -15.4;
  beide(s => {
    F.lathe(tx + s * 6, 0, -1.2, [[0.85, 0], [0.85, 0.5], [0.7, 0.6], [0.66, 6.7], [0.9, 6.9], [0.9, 7.2], [0.5, 7.35], [0.5, 7.6]], saeule, { seg: lod ? 8 : 16 });
    F.ball(tx + s * 6, 7.95, -1.2, 0.42, rot, { ws: lod ? 6 : 10, hs: lod ? 5 : 8 });
  });
  for (const y of [5.3, 6.75]) F.box(tx, y, -1.2, 11, 0.12, 0.3, P.darkMetal, { bottom: true });
  beide(s => F.box(tx + s * 2.72, 5.44, -1.2, 5.2, 1.3, 0.22, kalk, { bottom: true }));
  if (!lod) {
    beide(s => { for (const [y, h] of [[5.5, 0.06], [6.62, 0.06]]) F.box(tx + s * 2.72, y, -1.08, 5, h, 0.02, P.ink, { skip: 'k', bottom: true }); });
    b.at(tx - 2.72, 0, 0, 0, () => schrift(b, 'FORT WORTH', 5.8, -1.068, 0.55, P.ink));
    b.at(tx + 2.72, 0, 0, 0, () => schrift(b, 'STOCK YARDS', 5.8, -1.068, 0.5, P.ink));
  }
  // Dahinter die Gatter der alten Viehhöfe und eine lange Scheune
  for (const z of [-3.6, -6.4, -9.2]) gatter(b, [-22, z], [-9.4, z], 1.7);
  for (const x of [-22, -17.8, -13.6, -9.4]) gatter(b, [x, -3.6], [x, -9.2], 1.7);
  F.box(tx, 0, -12, 13, 4.6, 3, mix(HOLZ.falun, HOLZ.grau, 0.45), { skip: 'tb' });
  b.gable(tx, 4.55, -12, 13, 3, 2.1, DECKE.blech, { oe: 0.4, og: 0.2, giebel: mix(HOLZ.falun, HOLZ.grau, 0.45), ridge: false });
  // In der Mitte das Haus aus gelbbraunem Backstein: hohe Fenster, oben ein breites Gesims aus vorstehenden Steinen
  const [mx, mw, mh] = [-0.6, 15.4, 13.2];
  F.box(mx, 0, -6.6, mw, mh, 12, steinrot, { skip: 'b' });
  for (const [y, v, h] of [[4.4, 0.2, 0.4], [10.8, 0.16, 0.3], [11.9, 0.35, 0.4], [12.3, 0.6, 0.45], [mh - 0.1, 0.4, 0.4]]) F.box(mx, y, -6.6, mw + 2 * v, h, 12 + 2 * v, kranz, { bottom: true });
  b.at(mx, 0, -0.6, 0, () => {
    const n = lod ? 7 : 19;
    for (let i = 0; i < n; i++) F.box((i - (n - 1) / 2) * (mw - 0.4) / (n - 1), 11.1, 0.1, 0.34, 0.8, 0.3, kranz, { skip: 'k', bottom: true });
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 2.45; for (const [y, h] of [[5.3, 2.1], [8.2, 2.1]]) fenster(b, x, y, 1.15, h, FASSADE.travertin); }
    for (const x of [-7.3, -2.45, 2.45, 7.3]) F.box(x, 0, 0.09, 0.62, 10.8, 0.18, steinrot, { skip: 'kb' });
    G.rect(0, 0.6, 0.03, 13.6, 2.7, scheibe, { licht: true });
    for (let i = 0; i < 8; i++) F.box((i - 3.5) * 1.92, 0, 0.06, 0.16, 3.5, 0.1, HOLZ.dunkel, { skip: 'kb' });
    F.box(0, 0, 0.05, 13.8, 0.6, 0.14, HOLZ.dunkel, { skip: 'kb' });
    vordach(b, 14.6, 4, 2.4, 6, LACK.tanne);
  });
  // Auf dem Dach weht die Fahne: Streifen, links oben das blaue Feld
  F.cyl(mx + 3.4, mh, -2.6, 0.08, 0.05, 5.4, P.steel, { seg: 5 });
  for (let i = 0; i < 7; i++) F.box(mx + 4.85, mh + 3.3 + i * 0.22, -2.6, 2.7, 0.22, 0.05, i % 2 ? kalk : LACK.geranie, { bottom: true });
  F.box(mx + 4.08, mh + 4.18, -2.6, 1.2, 0.69, 0.08, P.marine, { bottom: true });
  // Rechts der weiße Laden: roter Ziegelstreifen unter der Traufe, der geschwungene Giebel, Balkon mit dem Pferd
  const [wx, ww, wh] = [15, 15.2, 9.4];
  F.box(wx, 0, -6.4, ww, wh, 11, kalk, { skip: 'b' });
  b.at(wx, 0, -0.9, 0, () => {
    b.dach(() => beide(s => F.quad([s > 0 ? 1.2 : -ww / 2 - 0.1, 8.5, 0.95], [s > 0 ? ww / 2 + 0.1 : -5.2, 8.5, 0.95], [s > 0 ? ww / 2 + 0.1 : -5.2, 9.62, -0.1], [s > 0 ? 1.2 : -ww / 2 - 0.1, 9.62, -0.1], DECKE.rot, { beide: true })));
    if (!lod) for (let i = 0; i < 12; i++) { const x = -7.2 + i * 1.3; if (x < -5.4 || x > 1.4) F.box(x, 8.2, 0.42, 0.16, 0.22, 0.86, rot, { skip: 'k', bottom: true }); }
    const g = [[-5.2, 8], [1.2, 8], [1.2, 9.9], [0.5, 10], [0.2, 10.9], [-0.6, 11.1], [-0.75, 12.1], [-1.3, 12.7], [-2, 12.9], [-2.7, 12.7], [-3.25, 12.1], [-3.4, 11.1], [-4.2, 10.9], [-4.5, 10], [-5.2, 9.9]];
    F.extrude(g, -0.6, 0.24, kalk);
    for (let i = 2; i + 1 < g.length; i++) F.rod([...g[i], 0.1], [...g[i + 1], 0.1], 0.17, rot, { seg: 5, caps: true });
    F.extrude(arch(-2, 0.9, 11, 1.2, lod ? 4 : 8), 0.24, 0.27, scheibe, { caps: 'f' });
    for (const x of [-6.3, -3.7, 2.9, 6.1]) fenster(b, x, 5.7, 1.1, 2, rot);
    F.box(0, 5.2, 0.02, 1.7, 2.9, 0.1, rot, { skip: 'k', bottom: true });
    G.rect(0, 5.3, 0.085, 1.3, 2.7, scheibe, { licht: true });
    // Der Balkon mit seinem Geländer, davor auf dem Ausleger das Pferd
    F.box(-0.2, 4.95, 0.75, 4.4, 0.2, 1.5, rot, { bottom: true });
    for (const y of [5.6, 6.1]) { F.rod([-2.35, y, 1.45], [1.95, y, 1.45], 0.05, rot, { seg: 4 }); beide(s => F.rod([-0.2 + s * 2.15, y, 0], [-0.2 + s * 2.15, y, 1.45], 0.05, rot, { seg: 4 })); }
    if (!lod) for (let i = 0; i < 9; i++) F.rod([-2.35 + i * 0.5375, 5.1, 1.45], [-2.35 + i * 0.5375, 6.1, 1.45], 0.03, rot, { seg: 4 });
    pferd(b, -0.4, 5.15, 0.85, 0.95);
    // Unten der dunkle Laden unter seinem Vordach, darüber rote Halbkreise
    G.rect(0, 0.5, 0.03, 13.4, 2.7, scheibe, { licht: true });
    for (let i = 0; i < 6; i++) F.box((i - 2.5) * 2.6, 0, 0.06, 0.24, 3.4, 0.12, rot, { skip: 'kb' });
    F.box(0, 0, 0.05, 13.8, 0.5, 0.14, rot, { skip: 'kb' });
    vordach(b, 15, 3.8, 2.3, 6, rot);
    beide(s => F.extrude(arch(s * 5.2, 2.2, 4.3, 1.1, lod ? 5 : 10), 0, 0.09, rot, { caps: 'f' }));
  });
  b.at(wx + ww / 2, 0, -6.4, PI / 2, () => { for (const x of [-3.4, 0, 3.4]) { fenster(b, x, 5.7, 1.1, 2, rot); fenster(b, x, 1.4, 1.4, 1.8, rot); } });
}), steinrot, kranz));

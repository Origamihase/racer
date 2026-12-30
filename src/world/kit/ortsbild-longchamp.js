// Palais Longchamp in Marseille, wie man es hinter dem Brunnen mit den vier Stieren sieht: in der Mitte das hohe Wasserschloss, links und
// rechts die gebogenen Säulengänge mit ihren Pavillons, vorn an beiden Seiten die Museen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';
import { RINDE } from '../../curve.js';

const KALK = mix(mix(STEIN.kalk, FASSADE.creme, 0.5), FASSADE.weiss, 0.22);
const MARSEILLE = {
  wand: KALK, quadern: mix(KALK, FASSADE.sandstein, 0.22), hell: mix(KALK, FASSADE.weiss, 0.45), schatten: mix(KALK, FASSADE.anthrazit, 0.3), innen: mix(KALK, FASSADE.anthrazit, 0.66),
  zink: mix(DECKE.zinn, DECKE.blech, 0.35), glas: mix(P.glassDark, FASSADE.nebel, 0.42), sprosse: FASSADE.weiss, moos: mix(mix(HOLZ.eiche, LACK.oliv, 0.25), STEIN.bruch, 0.3), wasser: mix(mix(LACK.see, FASSADE.nebel, 0.6), HOLZ.eiche, 0.3), gischt: mix(mix(FASSADE.weiss, LACK.see, 0.22), HOLZ.eiche, 0.34),
  bronze: mix(P.petrol, P.ink, 0.6), rasen: mix(P.grass[2], DECKE.gras, 0.5), kies: mix(STEIN.kalk, FASSADE.sandstein, 0.45), hecke: mix(LACK.tanne, P.ink, 0.3),
};

export const palaisLongchamp = quader(bauwerk(46, 17, 16.4, b => {
  const { F, G, lod } = b;
  const { wand, quadern, hell, schatten, innen, zink, glas, sprosse, moos, wasser, gischt, bronze, rasen, kies, hecke } = MARSEILLE;
  const yt = 1.5; // Terrasse vor den Säulengängen
  const yf = 3.4; // ihr Boden
  const [ys, yb] = [6.5, 7.3]; // Unterkante und Oberkante des Gebälks über den Säulen

  /** Bogen mit Rahmen, unten offen: w und h sind das Licht, dick die Breite des Rahmens. */
  const rahmen = (x, y, w, h, dick, tief, farbe) => {
    const n = lod ? 4 : w > 1 ? 10 : 6;
    const [aussen, licht] = [arch(x, w + 2 * dick, y, h + dick, n), arch(x, w, y, h, n)];
    F.extrude([...aussen.slice(1), aussen[0], ...[...licht.slice(1), licht[0]].reverse()], 0, tief, farbe, { caps: 'f', sides: !lod });
  };
  /** Bogenfenster mit weißen Sprossen. giebel: 0 ohne, 1 ein Dreieck, 2 ein flacher Bogen darüber. */
  const fenster = (x, y, w, h, giebel, licht) => {
    rahmen(x, y, w, h, 0.12, 0.08, hell);
    G.extrude(arch(x, w, y, h, lod ? 4 : 6), 0.02, 0.045, glas, { caps: 'f', sides: false, licht });
    if (!lod) {
      for (const q of [-0.18, 0.18]) F.rect(x + q * w, y, 0.055, 0.04, h - 0.16 * w, sprosse);
      for (let k = 1; k < 4; k++) F.rect(x, y + (k * (h - w / 2)) / 3.2, 0.06, w, 0.04, sprosse);
      F.box(x, y - 0.14, 0.09, w + 0.4, 0.12, 0.18, hell, { skip: 'k', bottom: true });
      if (!giebel) F.box(x, y + h - 0.02, 0.1, 0.2, 0.26, 0.18, hell, { skip: 'k', bottom: true });
    }
    if (!giebel) return;
    const yo = y + h + 0.24;
    F.box(x, yo, 0.13, w + 0.62, 0.12, 0.26, hell, { skip: 'k', bottom: true });
    F.extrude(giebel === 1 ? [[x - w / 2 - 0.34, yo + 0.12], [x + w / 2 + 0.34, yo + 0.12], [x, yo + 0.5]] : [[x - w / 2 - 0.34, yo + 0.12], [x + w / 2 + 0.34, yo + 0.12], [x + w * 0.4, yo + 0.32], [x, yo + 0.42], [x - w * 0.4, yo + 0.32]], 0, 0.22, hell, { caps: 'f' });
    if (!lod) for (const s of [-1, 1]) F.box(x + s * (w / 2 + 0.22), y, 0.06, 0.14, h + 0.24, 0.12, hell, { skip: 'kb' });
  };
  /** Geländer aus zwei Leisten und kurzen Säulen, w breit. */
  const gelaender = (x, y, z, w, n, h = 0.6) => {
    F.box(x, y + h - 0.12, z, w, 0.12, 0.24, hell, { bottom: true });
    if (lod) { F.rect(x, y, z, w, h - 0.1, schatten, { beide: true }); return; }
    F.box(x, y, z, w, 0.09, 0.2, hell);
    for (let i = 0; i < n; i++) F.box(x + ((i + 0.5) / n - 0.5) * w, y + 0.09, z, 0.11, h - 0.2, 0.11, hell, { skip: 'tb' });
  };
  /** Kleine Figur, h hoch. */
  const figur = (x, y, z, h, s = 1) => {
    F.frust(x, y, z, h * 0.32, h * 0.26, h * 0.2, h * 0.17, h * 0.56, hell, { skip: 'b' });
    F.frust(x, y + h * 0.55, z, h * 0.22, h * 0.18, h * 0.32, h * 0.18, h * 0.27, hell, { skip: 'b' });
    if (lod) return;
    F.ball(x, y + h * 0.9, z, h * 0.09, hell, { ws: 6, hs: 4 });
    F.rod([x + s * h * 0.14, y + h * 0.76, z], [x + s * h * 0.36, y + h * 0.95, z + h * 0.05], h * 0.045, hell, { seg: 4, caps: true });
  };
  /** Sitzender Greif mit Flügeln, er schaut nach s. */
  const greif = (x, y, z, h, s) => {
    F.frust(x, y, z, h * 0.62, h * 0.3, h * 0.36, h * 0.24, h * 0.6, hell, { skip: 'b' });
    F.box(x + s * h * 0.2, y + h * 0.55, z, h * 0.26, h * 0.34, h * 0.2, hell, { skip: 'b' });
    if (!lod) for (const q of [-1, 1]) F.tri([x - s * h * 0.05, y + h * 0.4, z + q * h * 0.13], [x - s * h * 0.45, y + h, z + q * h * 0.2], [x - s * h * 0.36, y + h * 0.42, z + q * h * 0.15], hell, { beide: true });
    if (!lod) F.box(x + s * h * 0.36, y + h * 0.62, z, h * 0.12, h * 0.12, h * 0.12, hell, { bottom: true });
  };

  // ---------------------------------------------------------------- Der Hof: Wiese, Kaskade, Terrasse
  b.dach(() => {
    for (const s of [-1, 1]) {
      const p = [[3.5, 0.02, -0.5], [15.9, 0.02, -0.5], [15.9, 1.42, -5.4], [3.5, 1.42, -5.4]].map(([x, y, z]) => [s * x, y, z]);
      b.organisch(() => {
        if (s > 0) F.quad(...p, rasen);
        else F.quad(p[1], p[0], p[3], p[2], rasen);
      }, RINDE);
      if (!lod) F.box(s * 9.6, yt, -5.9, 8.6, 0.42, 0.5, hecke, { skip: 'b' });
    }
  });
  F.box(0, 0, -9.6, 31.8, yt, 8.3, kies, { skip: 'bfk' });
  F.box(0, 0, -5.42, 31.8, yt + 0.02, 0.1, wand, { skip: 'bk' });
  F.box(0, yt - 0.06, -5.42, 31.8, 0.16, 0.34, hell, { skip: 'b' });
  // fünf Stufen, über die das Wasser läuft, an beiden Seiten Voluten mit Schalen aus Bronze
  for (let i = 0; i < 5; i++) {
    const [z, h] = [-0.55 - i * 0.92, 0.2 + i * 0.2];
    F.box(0, 0, (z - 5.4) / 2, 5.6, h - 0.03, z + 5.4, moos, { skip: 'kb' });
    G.rect(0, h - 0.17, z + 0.02, 5, 0.13, gischt);
    G.quad([-2.6, h, z + 0.03], [2.6, h, z + 0.03], [2.6, h, z - 0.92], [-2.6, h, z - 0.92], wasser);
    for (const s of [-1, 1]) {
      F.box(s * 3.12, 0, z - 0.3, 0.62, h + 0.42, 0.8, quadern, { skip: 'b' });
      F.cyl(s * 3.12, h + 0.42, z - 0.12, 0.17, 0.12, 0.42, bronze, { seg: lod ? 4 : 6 });
      if (lod) F.cyl(s * 3.12, h + 0.84, z - 0.12, 0.1, 0.36, 0.14, bronze, { seg: 5 });
      else F.lathe(s * 3.12, h + 0.8, z - 0.12, [[0.08, 0], [0.2, 0.08], [0.37, 0.18], [0.3, 0.2], [0.06, 0.14], [0.05, 0.36], [0.01, 0.42]], bronze, { seg: 8 });
    }
  }
  F.box(0, 0.9, -5.33, 5.6, 0.56, 0.1, moos, { skip: 'kb' });
  for (const [x, w] of [[-1.95, 1.2], [-0.5, 1.5], [0.86, 1], [2.1, 1.05]]) F.rect(x, 0.98, -5.26, w, 0.46, gischt);
  // Schalen aus Stein auf hohen Sockeln
  for (const x of [-9.8, -3.5, 3.5, 9.8]) {
    F.box(x, yt - 0.4, -5.42, 0.74, 1.2, 0.74, hell, { skip: 'b' });
    if (lod) F.cyl(x, yt + 0.8, -5.42, 0.24, 0.54, 0.5, hell, { seg: 5 });
    else F.lathe(x, yt + 0.8, -5.42, [[0.24, 0], [0.16, 0.12], [0.5, 0.34], [0.56, 0.5], [0.44, 0.52]], hell, { seg: 9 });
  }
  // das große Wasserbecken im Fels unter dem Bogen, in zwei Stufen
  b.at(0, 0, -12, 0, () => {
    const halb = (r, n) => [...Array.from({ length: n + 1 }, (_, i) => { const t = -Math.PI / 2 + (i * Math.PI) / n; return [r * Math.sin(t), r * 0.95 * Math.cos(t)]; })];
    const n = lod ? 5 : 9;
    for (const [r, y0, y1] of [[2.9, yt - 0.02, 2.45], [1.9, 2.44, 3.3]]) {
      loft(F, [[halb(r - 0.2, n), y0], [halb(r - 0.34, n), (y0 + y1) / 2], [halb(r, n), y1 - 0.12], [halb(r, n), y1]], mix(moos, quadern, 0.35), { bottom: false });
      for (let i = 0; i < n; i++) if (lod ? i % 2 : true) {
        const [p, q] = [halb(r + 0.02, n)[i], halb(r + 0.02, n)[i + 1]];
        b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(p[1] - q[1], q[0] - p[0]), () => F.rect(0, y0 + 0.06, 0, Math.hypot(q[0] - p[0], q[1] - p[1]) * [0.32, 0.62, 0.46, 0.24][i % 4], y1 - y0 - 0.12, gischt));
      }
    }
    // Die Gruppe darauf: drei Frauen (Durance, Rebe und Weizen) auf dem Wagen, den vier Stiere ziehen
    F.frust(0, 3.28, 0.1, 2.5, 1.5, 1.3, 0.9, 1.1, hell, { skip: 'b' });
    figur(0, 4.36, 0, 2.2, 1);
    for (const s of [-1, 1]) {
      figur(s * 0.72, 4, 0.12, 1.6, s);
      for (const [x, z] of lod ? [[0.9, 0.95]] : [[0.42, 1.1], [1.2, 0.7]]) {
        F.frust(s * x, 3.28, z, 0.46, 0.95, 0.4, 0.8, 0.8, hell, { skip: 'b' });
        F.frust(s * (x + 0.06), 3.86, z + 0.55, 0.34, 0.42, 0.26, 0.3, 0.52, hell, { bottom: true });
        if (!lod) F.box(s * (x + 0.06), 4.3, z + 0.52, 0.66, 0.08, 0.1, hell, { bottom: true });
      }
    }
  });

  // ---------------------------------------------------------------- Das Wasserschloss in der Mitte
  b.at(0, 0, -12, 0, () => {
    const [w, t] = [8.4, 3.6]; // Breite und Tiefe
    const y1 = 9.95;
    // Sockel und der offene Bogen, dahinter die Rückwand mit drei Öffnungen
    F.box(0, 0, -t / 2, w, 3.2, t, quadern, { skip: 'bt' });
    nischenwand(b, w, 3.2, y1, [0], 4.3, 6, t, wand);
    F.box(0, 3.2, -t + 0.1, 4.4, 2.6, 0.3, schatten, { skip: 'b' });
    F.box(0, 7.4, -t + 0.1, 4.4, 2, 0.3, schatten, { bottom: true });
    for (const x of [-1.45, -0.48, 0.48, 1.45]) F.cyl(x, 5.8, -t + 0.1, 0.15, 0.13, 1.6, schatten, { seg: lod ? 4 : 7 });
    F.quad([-2.15, 3.21, 0], [2.15, 3.21, 0], [2.15, 3.21, -t], [-2.15, 3.21, -t], kies);
    rahmen(0, 3.2, 4.3, 6, 0.3, 0.14, hell);
    F.box(0, 9.06, 0.16, 0.5, 0.76, 0.32, hell, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) {
      // Pfeiler aus Steinen mit breiten Fugen, davor eine Säule, darauf ein Kind aus Stein
      if (lod) F.box(s * 3.78, 2.2, 0.14, 0.86, 5.9, 0.28, quadern, { skip: 'k', bottom: true });
      else for (let i = 0; i < 12; i++) F.box(s * 3.78, 2.2 + i * 0.49, 0.14, 0.88, 0.42, 0.28, quadern, { skip: 'k', bottom: true });
      F.box(s * 2.86, 2.2, 0.32, 0.72, 1.1, 0.64, hell, { skip: 'k', bottom: true });
      F.cyl(s * 2.86, 3.3, 0.32, 0.25, 0.21, 4.3, hell, { seg: lod ? 6 : 10 });
      F.frust(s * 2.86, 7.6, 0.32, 0.42, 0.42, 0.62, 0.62, 0.42, hell, { skip: 'k', bottom: true });
      F.box(s * 3.3, 8.02, 0.2, 1.9, 0.34, 0.72, hell, { skip: 'k', bottom: true });
      figur(s * 2.86, 8.36, 0.32, 1.35, s);
      F.box(s * 3.78, 8.36, 0.12, 0.8, 1.6, 0.24, wand, { skip: 'kb' });
    }
    // Fries mit Relief, weit ausladendes Gesims auf kleinen Konsolen
    F.box(0, y1, -t / 2, w + 0.2, 0.7, t + 0.2, hell, { bottom: true });
    if (!lod) for (let i = -4; i <= 4; i++) F.ball(i * 0.56, y1 + 0.34 + (i % 2) * 0.05, 0.1, 0.18, wand, { ws: 6, hs: 3 });
    if (!lod) for (let i = 0; i < 16; i++) F.box((i / 15 - 0.5) * (w + 0.7), y1 + 0.7, 0.32, 0.2, 0.16, 0.44, hell, { bottom: true });
    F.box(0, y1 + 0.86, -t / 2, w + 1.2, 0.2, t + 1.2, hell, { bottom: true });
    F.box(0, y1 + 1.06, -t / 2, w + 0.8, 0.16, t + 0.8, zink, { skip: 'b' });
    F.box(0, y1 + 1.22, -t / 2, w - 0.6, 0.3, t - 0.2, hell, { skip: 'b' });
    // die Haube: ein bauchiges Dach aus Stein, vorn das Wappen, oben die Krone mit den Greifen
    const yd = y1 + 1.52;
    const recht = (x, z) => [[-x, -z], [x, -z], [x, z], [-x, z]];
    b.at(0, 0, -t / 2, 0, () => {
      loft(F, [[recht(2.85, 1.5), yd], [recht(2.8, 1.46), yd + 0.55], [recht(2.5, 1.32), yd + 1.1], [recht(1.95, 1.08), yd + 1.52], [recht(1.45, 0.86), yd + 1.7]], hell, { smooth: 0.6 });
      loft(F, [[recht(1.6, 0.98), yd + 1.7], [recht(1.6, 0.98), yd + 1.86]], hell, { bottom: true });
      loft(F, [[recht(1.05, 0.7), yd + 1.86], [recht(1.05, 0.7), yd + 2.16], [recht(1.4, 0.9), yd + 2.5], [recht(1.4, 0.9), yd + 2.62]], wand, { top: false });
      loft(F, [[recht(1.5, 0.98), yd + 2.6], [recht(1.5, 0.98), yd + 2.74]], hell, { bottom: true });
      for (const s of [-1, 1]) for (const z of lod ? [0.6] : [-0.6, 0.6]) greif(s * 1.28, yd + 2.74, z, 0.78, s);
      F.frust(0, yd + 2.74, 0.6, 1.1, 0.3, 0.3, 0.2, 0.42, hell, { skip: 'b' });
      F.rod([0, yd + 2.7, 0], [0, yd + 4.6, 0], 0.03, bronze, { seg: 4, caps: true });
      // Wappen zwischen zwei Kindern
      F.extrude([[-0.46, yd + 0.42], [0, yd + 0.1], [0.46, yd + 0.42], [0.5, yd + 1.28], [-0.5, yd + 1.28]], 1.2, 1.62, wand, { caps: 'f' });
      if (!lod) {
        F.extrude([[-0.28, yd + 0.5], [0, yd + 0.3], [0.28, yd + 0.5], [0.3, yd + 1.1], [-0.3, yd + 1.1]], 1.62, 1.68, hell, { caps: 'f' });
        F.box(0, yd + 1.28, 1.44, 0.6, 0.26, 0.3, hell);
        for (const s of [-1, 1]) for (const [x, y, r] of [[0.85, 0.42, 0.26], [0.95, 0.78, 0.2], [0.82, 1.08, 0.13], [1.4, 0.3, 0.2], [1.75, 0.2, 0.15]]) F.ball(s * x, yd + y, 1.44, r, hell, { ws: 6, hs: 4 });
      }
      for (const s of [-1, 1]) F.frust(s * 3.3, yd - 0.02, 1.4, 0.44, 0.44, 0.14, 0.14, 0.9, hell, { skip: 'b' });
    });
    // links und rechts ein Bogen mit einer Statue über einem runden Balkon, darauf ein Greif
    for (const s of [-1, 1]) b.at(s * 5.35, 0, -0.5, 0, () => {
      F.box(0, 0, -1.1, 2.4, yf, 2.2, quadern, { skip: 'bt' });
      nischenwand(b, 2.4, yf, ys, [0], 1.3, 2.62, 0.7, wand);
      rahmen(0, yf, 1.3, 2.62, 0.16, 0.08, hell);
      for (const q of [-1, 1]) F.box(q * 1.02, yf, 0.06, 0.26, ys - yf, 0.12, hell, { skip: 'kb' });
      F.box(0, ys, -0.8, 2.4, 0.5, 1.7, wand, { skip: 'k', bottom: true });
      F.box(0, ys + 0.5, -0.78, 2.5, 0.3, 2, hell, { skip: 'k', bottom: true });
      F.box(0, yb, -0.3, 1.7, 0.8, 0.9, hell, { skip: 'b' });
      greif(0, yb + 0.8, -0.3, 1.2, -s);
      const halb = (r, n) => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n; return [r * Math.sin(a), r * 0.9 * Math.cos(a)]; });
      const n = lod ? 4 : 8;
      loft(F, [[halb(0.35, n), 1.9], [halb(1.05, n), 2.7], [halb(1.05, n), yf - 0.1], [halb(1.16, n), yf - 0.1], [halb(1.16, n), yf + 0.02]], hell, { bottom: true });
      for (let i = 0; i < n; i++) if (!lod) { const p = halb(1.04, n)[i]; F.box(p[0], yf + 0.02, p[1], 0.1, 0.4, 0.1, hell, { skip: 'tb' }); }
      loft(F, [[[...halb(1.12, n), ...halb(0.94, n).reverse()], yf + 0.42], [[...halb(1.12, n), ...halb(0.94, n).reverse()], yf + 0.54]], hell, { bottom: true });
      figur(0, yf + 0.02, 0.3, 1.9, -s);
    });
  });

  // ---------------------------------------------------------------- Die gebogenen Säulengänge
  const [xc, zc, rx, rz] = [6.5, -10, 5.45, 3.2]; // Mitte und Halbmesser des Bogens, je Seite ein Viertel
  const bogen = (t, d = 0) => [xc + (rx + d) * Math.sin(t), zc - (rz + d) * Math.cos(t)];
  const nb = lod ? 5 : 10;
  for (const s of [-1, 1]) {
    const linie = d => Array.from({ length: nb + 1 }, (_, i) => bogen((i / nb) * (Math.PI / 2), d)).map(([x, z]) => [s * x, z]);
    const streifen = (d0, d1) => [...linie(d0), ...linie(d1).reverse()];
    const ring = (d0, d1, y0, y1, farbe, o) => loft(F, [[streifen(d0, d1), y0], [streifen(d0, d1), y1]], farbe, o);
    ring(-0.24, 1.75, 0, yf - 0.16, quadern, { top: false });
    ring(-0.36, 1.75, yf - 0.16, yf, hell, { bottom: true });
    ring(-0.2, 1.8, ys, ys + 0.5, wand, { bottom: true });
    ring(-0.42, 1.9, ys + 0.5, yb, hell, { bottom: true });
    ring(-0.24, 0, yb, yb + 0.12, hell);
    ring(-0.28, 0.04, yb + 0.56, yb + 0.7, hell, { bottom: true });
    ring(-0.2, 0.02, yf + 0.44, yf + 0.55, hell, { bottom: true });
    const saeulen = lod ? 6 : 8;
    for (let i = 0; i < saeulen; i++) {
      const t = ((i + 0.55) / saeulen) * (Math.PI / 2);
      const [x, z] = bogen(t, 0.06);
      const yaw = -s * t;
      b.at(s * x, 0, z, yaw, () => {
        F.box(0, yf, 0, 0.52, 0.56, 0.46, hell, { skip: 'b' });
        F.cyl(0, yf + 0.56, 0, 0.17, 0.14, ys - yf - 0.78, hell, { seg: lod ? 5 : 8 });
        F.box(0, ys - 0.22, 0, lod ? 0.42 : 0.5, 0.22, 0.4, hell, { skip: 't', bottom: true });
        // Pfosten mit einer Kugel auf der Brüstung, dazwischen das durchbrochene Muster
        F.box(0, yb + 0.12, 0.06, 0.34, 0.6, 0.34, hell, { skip: 'b' });
        if (!lod) F.ball(0, yb + 0.84, 0.06, 0.14, hell, { ws: 5, hs: 3 });
      });
      const [xh, zh] = bogen(t, 1.45);
      F.cyl(s * xh, yf, zh, 0.17, 0.15, ys - yf, schatten, { seg: lod ? 4 : 6 });
      if (lod) continue;
      for (let k = 1; k < 6; k++) {
        const tk = t + (k / 6 / saeulen) * (Math.PI / 2);
        if (tk > 1.53) break; // dahinter beginnt der Pavillon
        const [px, pz] = bogen(tk, 0);
        F.box(s * px, yf, pz + 0.06, 0.1, 0.46, 0.1, hell, { skip: 'tb' });
        if (k % 2) F.box(s * px, yb + 0.12, pz + 0.06, 0.14, 0.46, 0.1, hell, { skip: 'tb' });
      }
    }
  }

  // ---------------------------------------------------------------- Die beiden Pavillons
  for (const s of [-1, 1]) b.at(s * 13.8, 0, -10, 0, () => {
    const w = 3.8;
    F.box(0, 0, 0, w - 0.9, 8.6, w - 0.9, innen, { skip: 'b' });
    b.at(0, 0, w / 2, 0, () => b.sides(w, w, (_, seite) => {
      if (seite === 'k') { F.rect(0, 0, 0, w, 8.6, wand); return; }
      if (seite === (s > 0 ? 'r' : 'l')) return; // hier steht das Museum
      nischenwand(b, w, 0, 4, [0], 1.4, 2.9, 0.42, quadern);
      nischenwand(b, w, 4, 8.6, [0], 1.7, 3.5, 0.42, wand);
      rahmen(0, 4, 1.7, 3.5, 0.18, 0.1, hell);
      rahmen(0, 0, 1.4, 2.9, 0.16, 0.08, hell);
      for (const q of [-1, 1]) F.box(q * 1.5, 4.2, 0.08, 0.5, 4.1, 0.16, wand, { skip: 'kb' });
      if (!lod) F.box(0, 7.5, 0.12, 0.34, 0.62, 0.24, hell, { skip: 'k', bottom: true });
      F.box(0, 3.92, 0.3, 2.1, 0.16, 0.6, hell, { skip: 'k', bottom: true });
      gelaender(0, 4.08, 0.48, 2, 8, 0.56);
    }));
    F.box(0, 3.9, 0, w + 0.26, 0.2, w + 0.26, hell, { bottom: true });
    F.box(0, 8.3, 0, w + 0.2, 0.5, w + 0.2, wand, { bottom: true });
    if (!lod) for (const q of [-1, 1]) for (let i = 0; i < 8; i++) { F.box((i / 7 - 0.5) * (w + 0.4), 8.8, q * (w / 2 + 0.22), 0.17, 0.14, 0.34, hell, { bottom: true }); F.box(q * (w / 2 + 0.22), 8.8, (i / 7 - 0.5) * (w + 0.3), 0.34, 0.14, 0.17, hell, { bottom: true }); }
    F.box(0, 8.94, 0, w + 0.9, 0.2, w + 0.9, hell, { bottom: true });
    F.box(0, 9.14, 0, w + 0.1, 0.34, w + 0.1, hell, { skip: 'b' });
    const q4 = r => [[-r, -r], [r, -r], [r, r], [-r, r]];
    loft(F, [[q4(1.62), 9.48], [q4(1.34), 9.66], [q4(1.16), 10.1], [q4(1.1), 10.6]], hell, { smooth: 0.6 });
    F.box(0, 10.6, 0, 2.5, 0.16, 2.5, hell, { bottom: true });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      F.box(x * 1.72, 9.48, z * 1.72, 0.36, 0.3, 0.36, hell, { skip: 'b' });
      if (!lod) F.ball(x * 1.72, 9.94, z * 1.72, 0.2, hell, { ws: 6, hs: 3 });
      F.frust(x * 1, 10.76, z * 1, 0.42, 0.42, 0.16, 0.16, 0.5, hell, { skip: 'b' });
      if (!lod) F.ball(x * 1, 11.36, z * 1, 0.13, hell, { ws: 5, hs: 3 });
    }
    F.frust(0, 10.76, 0, 1.5, 2.2, 0.3, 1.6, 0.56, hell, { skip: 'b' });
  });

  // ---------------------------------------------------------------- Die beiden Museen
  for (const s of [-1, 1]) {
    const xm = s * 19.35;
    const w = 7.3; // Breite der Schauseite
    const [zv, zk, zh] = [-0.7, -6.7, -13.6]; // Schauseite, Ende des vorderen Blocks, Rückseite
    const tv = zv - zk;
    F.box(xm, 0, (zv + zk) / 2, w, 10.2, tv, wand, { skip: 'b' });
    const wh = w - 0.35; // der hintere Block ist außen etwas schmaler, zum Hof stößt er an den Pavillon
    const xh = xm - s * 0.175;
    F.box(xh, 0, (zk + zh) / 2, wh, 8.9, zk - zh, wand, { skip: 'bf' });
    // Sockel, Bänder und Gesimse um beide Blöcke
    const band = (y, h, d, farbe) => {
      F.box(xm, y, (zv + zk) / 2, w + 2 * d, h, tv + 2 * d, farbe, { bottom: true });
      if (y < 8) F.box(xh, y, (zk + zh) / 2, wh + 2 * d, h, zk - zh, farbe, { bottom: true, skip: 'fk' });
    };
    band(0, 1.45, 0.1, quadern);
    band(1.45, 0.12, 0.16, hell);
    band(5, 0.2, 0.16, hell);
    F.box(xm, 9.15, (zv + zk) / 2, w + 0.12, 0.1, tv + 0.12, hell, { bottom: true });
    F.box(xm, 10.2, (zv + zk) / 2, w + 0.4, 0.2, tv + 0.4, hell, { bottom: true });
    F.box(xm, 10.4, (zv + zk) / 2, w + 1.1, 0.24, tv + 1.1, hell, { bottom: true });
    F.box(xh, 8.4, (zk + zh) / 2 - 0.1, wh + 0.3, 0.2, zk - zh - 0.2, hell, { bottom: true });
    F.box(xh, 8.9, (zk + zh) / 2 - 0.1, wh + 0.5, 0.2, zk - zh - 0.2, hell, { bottom: true });
    b.dach(() => {
      F.frust(xm, 10.64, (zv + zk) / 2, w + 0.7, tv + 0.7, w - 4.6, tv - 4.6, 0.8, zink, { skip: 'b' });
      F.frust(xh, 9.1, (zk + zh) / 2 - 0.1, wh + 0.1, zk - zh - 0.3, wh - 4, zk - zh - 0.4, 0.9, zink, { skip: 'b' });
    });
    /** Ein Feld mit einem Fenster unten und einem oben, unten im Sockel eine ovale Luke. */
    const achse = (x, giebel, h) => {
      fenster(x, 2.15, 0.76, 1.95, 0, b.brennt(x, 2));
      fenster(x, 5.7, 0.86, h, giebel, b.brennt(x, 6));
      if (!lod && giebel !== 1) b.xf([x, 0.75, 0.115], [0, 0, 0], [1.3, 0.8, 1], () => F.disc(0, 0, 0, 0.22, innen, { seg: 10 }));
    };
    // die Schauseite: in der Mitte drei Bögen dicht nebeneinander, außen je ein Fenster
    b.at(xm, 0, zv, 0, () => {
      for (const x of [-1.2, 0, 1.2]) achse(x, 1, 2.5);
      for (const x of [-2.75, 2.75]) achse(x, 2, 2.5);
      for (const x of [-3.42, -2.08, 2.08, 3.42]) for (const [y, h] of [[1.57, 3.43], [5.2, 3.95]]) F.box(x, y, 0.05, 0.36, h, 0.1, quadern, { skip: 'kb' });
      // Relief unter dem Gesims, darüber die Brüstung mit zwei Greifen
      F.box(0, 9.38, 0.05, 3.9, 0.66, 0.1, hell, { skip: 'k', bottom: true });
      if (!lod) for (let i = -3; i <= 3; i++) F.ball(i * 0.54, 9.7 + (i % 2) * 0.07, 0.1, 0.17, wand, { ws: 6, hs: 3 });
      gelaender(0, 10.64, 0.2, 3.6, 12, 0.62);
      for (const q of [-1, 1]) { F.box(q * 2.05, 10.64, 0.16, 0.6, 0.76, 0.6, hell, { skip: 'b' }); greif(q * 2.05, 11.4, 0.16, 0.95, q); }
      F.box(-s * 2.75, 0, 0.14, 0.86, 1.36, 0.1, innen, { skip: 'kb' }); // die kleine Tür im Sockel
    });
    // zum Hof und zur Straße daneben: vorn zwei Achsen, hinten drei niedrigere
    for (const q of [-1, 1]) {
      b.at(xm + (q * w) / 2, 0, (zv + zk) / 2, (q * Math.PI) / 2, () => {
        for (const x of [-1.15, 1.15]) achse(x, 1, 2.5);
        for (const x of [-2.72, 2.72]) for (const [y, h] of [[1.57, 3.43], [5.2, 3.95]]) F.box(x, y, 0.05, 0.4, h, 0.1, quadern, { skip: 'kb' });
      });
      // (zum Hof bleibt neben dem Pavillon nur Platz für eine)
      b.at(xh + (q * wh) / 2, 0, (zk + zh) / 2, (q * Math.PI) / 2, () => {
        for (const x of q === s ? [-2.2, 0, 2.2] : [s * 2.72]) {
          fenster(x, 2.15, 0.76, 1.95, 0, b.brennt(x, 3));
          fenster(x, 5.7, 0.8, 2.1, 0, b.brennt(x, 7));
        }
      });
    }
  }
}), KALK, MARSEILLE.quadern);

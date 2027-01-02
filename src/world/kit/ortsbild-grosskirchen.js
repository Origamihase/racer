// Zwei große Kirchen nach ihren Fotos (#680, Runde 7): die Wallfahrtskirche auf dem Schönenberg bei Ellwangen und die Eusebiuskerk in Arnhem.
// Bis zum 1.1.2027 standen dort Kirchenschiff und Türme aus dem Baukasten. Vorbilder und was fehlt: plan/ORTE.md. Maße und Bezugspunkt wie
// in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z. Beide sind in einem gemeinsamen Maßstab verkleinert, Arnhem auf die Hälfte.
import { BACKSTEIN, QUADER, RINDE } from '../../curve.js';
import { BACKSTEINE, BLUMEN, DECKE, FASSADE, HAFEN, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { langdach } from './ortsbild-landkirchen.js';
import { acht, bogen, golduhr, seiten } from './ortsbild-turmkirchen.js';
import { jahresbaum } from './parts.js';
import { chamfer, loft, ngon } from './wahrzeichen-formen.js';

const { abs, cos, sin, sign, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);
const laden = mix(HOLZ.dunkel, P.ink, 0.45);

// ==== Wallfahrtskirche Schönenberg, Ellwangen =============================================================================================
const barockgelb = mix(BLUMEN.gelb, PUTZ.ocker[0], 0.4);
const feldgelb = mix(barockgelb, FASSADE.creme, 0.26);
const barockrot = mix(HAFEN.ring, DECKE.orange, 0.5);
const barockkupfer = mix(HAFEN.kupfer, DECKE.kupfer, 0.35);

/** Gesims aus gelbem Putz, oben mit einer Lage roter Ziegel abgedeckt. */
function rotgesims(b, x, y, z, w, d, h, aus = 0.3) {
  b.F.box(x, y, z, w + aus * 2, h, d + aus * 2, barockgelb, { bottom: true });
  b.dach(() => b.F.frust(x, y + h, z, w + aus * 2 + 0.12, d + aus * 2 + 0.12, w - 0.1, d - 0.1, 0.22, barockrot));
}
/** Einer der beiden Türme: unten viereckig, oben ein Achteck mit Schallfenstern unter der roten Kuppel. */
function schoenenbergturm(b, x, z) {
  const { F, lod } = b;
  const halb = 2.45;
  b.at(x, 0, z, 0, () => {
    F.box(0, 0.5, 0, 2 * halb - 0.2, 21.7, 2 * halb - 0.2, barockgelb, { skip: 'tb' });
    beide(s => beide(t => { F.box(s * (halb - 0.4), 0, t * (halb - 0.4), 0.84, 21.6, 0.84, feldgelb, { skip: 'tb' }); for (const y of [8.7, 20.3]) F.box(s * (halb - 0.4), y, t * (halb - 0.4), 1.1, 0.2, 1.1, barockrot, { bottom: true }); }));
    rotgesims(b, 0, 11.2, 0, 4.9, 4.9, 0.42, 0.4);
    F.box(0, 9.3, 0, 5.3, 0.22, 5.3, barockrot, { bottom: true });
    F.box(0, 20.9, 0, 5.3, 0.2, 5.3, barockrot, { bottom: true });
    F.box(0, 21.6, 0, 5.7, 0.5, 5.7, barockgelb, { bottom: true });
    b.dach(() => F.frust(0, 22.1, 0, 5.8, 5.8, 4.5, 4.5, 0.9, barockrot));
    seiten(b, halb - 0.1, () => {
      bogen(b, 0, 4.2, 0.8, 3.5, feldgelb, { farbe: laden });
      F.box(0, 3.75, 0.1, 1.5, 0.2, 0.3, barockrot, { skip: 'k', bottom: true });
      bogen(b, 0, 13.3, 0.84, 2.4, feldgelb, { farbe: laden });
      beide(s => F.box(s * 0.68, 14.9, 0.08, 0.46, 0.18, 0.24, barockrot, { skip: 'k', bottom: true }));
      F.box(0, 17.3, 0.02, 1.35, 2.1, 0.08, feldgelb, { skip: 'k', bottom: true });
      F.rect(0, 17.5, 0.075, 0.82, 1.7, laden);
      // flacher Bogengiebel über dem Gesims
      const n = lod ? 4 : 8;
      const kurve = (r, y) => Array.from({ length: n + 1 }, (_, i) => { const a = PI * (i / n); return [cos(a) * r, y + sin(a) * 1.05]; });
      F.extrude([[2.3, 22.05], ...kurve(2.3, 22.12), [-2.3, 22.05]], -0.5, 0.36, barockgelb);
      b.dach(() => F.extrude([...kurve(2.5, 22.14), ...kurve(2.5, 22.3).reverse()], -0.5, 0.48, barockrot));
    });
    loft(F, [[acht(2.3, 0, 0), 22.4], [acht(2.3, 0, 0), 31.5]], barockgelb, { smooth: 0.2, top: false });
    for (const [y, r] of [[28.5, 2.62], [29.7, 2.72]]) loft(F, [[acht(r - 0.1, 0, 0), y - 0.2], [acht(r, 0, 0), y], [acht(r, 0, 0), y + 0.08], [acht(2.32, 0, 0), y + 0.26]], barockrot, { smooth: 0.2, bottom: true });
    for (let i = 0; i < 8; i += lod ? 2 : 1) b.at(0, 0, 0, i * PI / 4, () => b.at(0, 0, 2.3, 0, () => {
      if (i % 2) { F.box(0, 30.3, 0.01, 0.9, 0.6, 0.06, feldgelb, { skip: 'k', bottom: true }); return; }
      bogen(b, 0, 24.9, 0.86, 2.7, feldgelb, { laeden: 6 });
      F.box(0, 24.1, 0.03, 1, 0.6, 0.12, feldgelb, { skip: 'k', bottom: true });
      beide(s => F.box(s * 0.68, 26.9, 0.08, 0.44, 0.16, 0.26, barockrot, { skip: 'k', bottom: true }));
      F.extrude([[-1.05, 31], [1.05, 31], [0, 31.75]], -0.3, 0.3, barockgelb);
      b.dach(() => { for (const s of [-1, 1]) F.extrude([[s * 1.2, 30.98], [s * 1.2, 31.12], [0, 31.95], [0, 31.76]], -0.4, 0.38, barockkupfer); });
    }));
    loft(F, [[acht(2.5, 0, 0), 31.05], [acht(2.66, 0, 0), 31.3]], barockgelb, { smooth: 0.2, bottom: true });
    b.dach(() => loft(F, [[acht(2.66, 0, 0), 31.28], [acht(2.66, 0, 0), 32], [acht(2.5, 0, 0), 32.9], [acht(2.14, 0, 0), 33.75], [acht(1.55, 0, 0), 34.45], [acht(0.7, 0, 0), 34.95]], barockrot, { smooth: lod ? 2 : 0.5, bottom: true }));
    b.dach(() => loft(F, [[acht(0.74, 0, 0), 34.8], [acht(0.74, 0, 0), 35.3], [acht(0.92, 0, 0), 35.36], [acht(0.5, 0, 0), 35.75], [acht(0.24, 0, 0), 36.3], [acht(0.1, 0, 0), 36.7]], barockkupfer, { smooth: 0.5 }));
    F.ball(0, 36.95, 0, 0.36, P.gold, { ws: 8, hs: 6 });
    // die goldene Figur auf der Kugel
    F.frust(0, 37.25, 0, 0.5, 0.36, 0.3, 0.26, 0.85, P.gold);
    F.rod([-0.1, 37.95, 0], [0.48, 38.35, 0.05], 0.07, P.gold, { seg: 4 });
    F.ball(0, 38.3, 0, 0.19, P.gold, { ws: 5, hs: 4 });
  });
}

export const schoenenbergkirche = Object.assign(davorFrei(teil(41, 18.6, 41.2, b => {
  const { F, lod } = b;
  // Der Schönenberg: grüner Hang, oben steht die Kirche
  const y0 = 2.6;
  const hang = (rx, rz, y) => [Array.from({ length: 16 }, (_, i) => { const a = i * 2 * PI / 16; const [c, s] = [cos(a), sin(a)]; return [sign(c) * abs(c) ** 0.35 * rx, -10 + sign(s) * abs(s) ** 0.35 * (s > 0 ? rz : 8.4)]; }), y];
  b.organisch(() => loft(F, [hang(20.4, 9.3, 0), hang(20.1, 9, 1.4), hang(19.6, 8.6, y0)], P.grass[1], { smooth: 0.6 }), RINDE);
  b.at(0, y0 - 0.3, 0, 0, () => {
    const [x0, x1, zm, halb, traufe, first] = [-13.4, 17, -10.2, 7.9, 11.2, 19.7];
    const vorn = zm + halb;
    F.box((x0 + x1) / 2, 0.6, zm, x1 - x0, traufe - 0.6, 2 * halb, barockgelb, { skip: 'tb' });
    F.box((x0 + x1) / 2, 0, zm, x1 - x0 + 0.24, 0.9, 2 * halb + 0.24, feldgelb, { skip: 'b' });
    F.box((x0 + x1) / 2, 9.3, zm, x1 - x0 + 0.34, 0.2, 2 * halb + 0.34, barockrot, { bottom: true });
    F.box((x0 + x1) / 2, traufe - 0.86, zm, x1 - x0 + 0.5, 0.36, 2 * halb + 0.5, barockgelb, { bottom: true });
    langdach(b, x0, x1 - 0.1, zm, halb, traufe, first, barockrot, 0.55);
    // Längsseite: Pilaster, dazwischen hohe Bogenfenster und darunter kleine runde
    b.at(0, 0, vorn, 0, () => {
      const achsen = [-10.6, -6.4, -2.2, 2.2, 6.4, 10.6, 14.8];
      for (const x of achsen) {
        bogen(b, x, 4.2, 1.2, 3.8, feldgelb, { rand: 0.26, licht: true });
        F.box(x, 3.8, 0.1, 1.7, 0.18, 0.28, barockrot, { skip: 'k', bottom: true });
        if (x !== achsen[3]) bogen(b, x, 1.3, 0.9, 1.3, feldgelb, { rand: 0.16 });
      }
      for (const x of [-12.7, -8.5, -4.3, 0, 4.3, 8.5, 12.7, 16.5]) { F.box(x, 0.9, 0.05, 0.95, 8.1, 0.16, feldgelb, { skip: 'kb' }); F.box(x, 8.7, 0.09, 1.2, 0.18, 0.28, barockrot, { skip: 'k', bottom: true }); }
      // Gauben mit kleinem Giebel
      for (const [x, t] of [[-10, 0.16], [-8.7, 0.52], [-4.7, 0.16], [7.1, 0.16], [8, 0.52], [12.2, 0.16]]) {
        const [y, z] = [traufe + t * (first - traufe), -t * halb];
        F.box(x, y - 0.3, z - 0.55, 1.05, 1.35, 1.3, barockgelb, { skip: 'b' });
        F.rect(x, y + 0.15, z + 0.115, 0.5, 0.6, laden);
        b.dach(() => F.extrude([[x - 0.75, y + 1.02], [x + 0.75, y + 1.02], [x, y + 1.5]], z - 1.4, z + 0.28, barockkupfer));
      }
      // In der Mitte der hohe Giebel: unten das runde Fenster, darüber die Nische mit der hellen Figur
      const m = 2.2;
      const [gu, go] = [traufe - 0.1, 18.3];
      F.extrude([[m - 3.9, gu], [m + 3.9, gu], [m + 3.5, gu + 1.2], [m + 2.8, gu + 2.2], [m + 2.6, go], [m - 2.6, go], [m - 2.8, gu + 2.2], [m - 3.5, gu + 1.2]], -6.8, 0.22, barockgelb);
      F.box(m, gu - 0.06, 0.1, 8.1, 0.24, 0.9, barockrot, { bottom: true });
      beide(s => F.box(m + s * 2, gu + 1, 0.26, 0.7, go - gu - 1.3, 0.16, feldgelb, { skip: 'k', bottom: true }));
      F.box(m, go - 0.3, -3, 6, 0.34, 6.8, barockgelb, { bottom: true });
      F.extrude([[m - 3, go + 0.02], [m + 3, go + 0.02], [m, go + 1.7]], -7.4, 0.3, barockgelb);
      b.dach(() => beide(s => F.extrude([[m + s * 3.25, go], [m + s * 3.25, go + 0.18], [m, go + 2], [m, go + 1.74]], -7.7, 0.5, barockkupfer)));
      F.extrude(arch(m, 1.5, gu + 2.3, 3.9, lod ? 4 : 8), 0.22, 0.27, mix(feldgelb, FASSADE.lehm, 0.28), { caps: 'f' });
      F.frust(m, gu + 2.5, 0.42, 0.72, 0.4, 0.42, 0.3, 2.2, FASSADE.weiss);
      F.ball(m, gu + 4.95, 0.42, 0.25, FASSADE.weiss, { ws: 6, hs: 5 });
      F.extrude(ngon(lod ? 8 : 14, 0.95, 0, 0, 0, m, gu + 1.1), 0.22, 0.3, feldgelb, { caps: 'f' });
      F.extrude(ngon(lod ? 8 : 14, 0.72, 0, 0, 0, m, gu + 1.1), 0.3, 0.32, mix(P.fir, P.patina, 0.5), EBEN);
      // Portal unter dem mittleren Fenster
      F.extrude(arch(m, 2, 0, 3, lod ? 4 : 8), 0, 0.16, feldgelb, { caps: 'f' });
      F.extrude(arch(m, 1.35, 0, 2.6, lod ? 4 : 8), 0.16, 0.18, laden, EBEN);
    });
    // Rechts der geschweifte Giebel, er ragt über das Dach
    b.at(x1, 0, zm, PI / 2, () => {
      const rechts = [[7.9, traufe - 0.1], [7.9, traufe + 0.9], [6.9, traufe + 1.2], [6.1, traufe + 2.4], [5.5, traufe + 4], [5.2, traufe + 4.3], [4.2, traufe + 4.6], [3.5, traufe + 5.9], [3, traufe + 7.6], [2.6, traufe + 8], [1.9, traufe + 8.4], [1.2, traufe + 9.7]];
      F.extrude([...rechts, ...rechts.map(([x, y]) => [-x, y]).reverse()], -0.5, 0.25, barockgelb);
      for (const [h, w] of [[traufe - 0.16, 8.05], [traufe + 4.25, 5.5], [traufe + 7.95, 2.95]]) F.box(0, h, 0, 2 * w, 0.22, 0.8, barockrot, { bottom: true });
      F.box(0, traufe + 9.65, -0.12, 2.8, 0.26, 0.9, barockrot, { bottom: true });
      F.frust(0, traufe + 9.9, -0.12, 0.9, 0.7, 0.5, 0.5, 1.1, barockgelb);
      F.ball(0, traufe + 11.3, -0.12, 0.34, barockkupfer, { ws: 6, hs: 5 });
      for (const u of [-3.6, 0, 3.6]) bogen(b, u, 4.2, 1.2, 3.8, feldgelb, { rand: 0.26, licht: true });
      b.at(0, 0, 0.25, 0, () => bogen(b, 0, traufe + 1.1, 1.1, 2.4, feldgelb, { rand: 0.2 }));
      for (const u of [-7.2, -1.8, 1.8, 7.2]) { F.box(u, 0.9, 0.05, 0.95, 8.1, 0.16, feldgelb, { skip: 'kb' }); F.box(u, 8.7, 0.09, 1.2, 0.18, 0.28, barockrot, { skip: 'k', bottom: true }); }
    });
    // Links die beiden Türme, dazwischen die Front mit ihrem Giebel
    const tx = -15.6;
    F.box(tx + 0.5, 0.4, zm, 3, 17.8, 9, barockgelb, { skip: 'tb' });
    b.at(tx - 1, 0, zm, -PI / 2, () => {
      F.extrude([[-3.4, 18.1], [3.4, 18.1], [0, 20]], -3, 0.1, barockgelb);
      b.dach(() => beide(s => F.extrude([[s * 3.5, 18.05], [s * 3.5, 18.25], [0, 20.25], [0, 20.02]], -3, 0.35, barockkupfer)));
      rotgesims(b, 0, 11.2, -1.5, 6.4, 3, 0.42, 0.2);
      bogen(b, 0, 12.8, 1.2, 3.2, feldgelb);
      bogen(b, 0, 4.2, 1.2, 3.6, feldgelb, { licht: true });
      F.extrude(arch(0, 2.2, 0, 3.4, lod ? 4 : 8), 0, 0.1, laden, { caps: 'f' });
    });
    for (const z of [-15.6, -4.75]) schoenenbergturm(b, tx, z);
  });
  // Bäume und Büsche am Hang
  const baum = (x, z, h, r, farbe) => jahresbaum(b, x, 0, z, r, h * 0.66 + 1.3 + 1.15 * r, ({ ton = farbe, form = true }) => b.organisch(() => { F.cyl(x, 0, z, 0.2, 0.14, h * 0.55 + 1.3, P.trunk, { seg: 5 }); F.ball(x, h * 0.66 + 1.3, z, r, ton, { laub: true, sy: 1.15, ws: lod ? 6 : 9, hs: lod ? 4 : 7 }); }, form));
  for (const [x, z, h, r, f] of [[-18.9, -4.2, 6.6, 1.5, P.crown[2]], [-10.2, -1.5, 4.4, 1.05, P.crown[1]], [7.6, -1.5, 4.6, 1.1, P.crown[2]], [18.7, -3.4, 7.2, 1.55, P.crown[1]], [19.1, -7.4, 6.2, 1.3, P.crown[2]]]) baum(x, z, h, r, f);
  for (const [x, z, r] of [[-15.6, -1.3, 0.9], [-4.6, -1.2, 0.75], [12.4, -1.2, 0.9], [15.4, -1.4, 0.8]]) busch(b, x, 1 + r * 0.5, z, r);
})), { laub: true });

// ==== Eusebiuskerk, Arnhem ================================================================================================================
const turmbraun = mix(mix(STEIN.bruch, STEIN.gelbsand, 0.2), DECKE.braun, 0.3);
const rippe = mix(turmbraun, STEIN.hellsand, 0.22);
const nische = mix(turmbraun, P.ink, 0.32);
const eusebrot = mix(BACKSTEINE.klinker[3], STEIN.bruch, 0.35);
const eusebstein = mix(mix(STEIN.gelbsand, STEIN.bruch, 0.55), DECKE.braun, 0.12);
const eusebdach = mix(DECKE.schiefer, DECKE.zinn, 0.4);

/** Fiale: schlanker Pfeiler mit spitzem Helm und Kreuzblume. */
function fiale(b, x, y, z, w, h, farbe = eusebstein) {
  const { F, lod } = b;
  F.box(x, y, z, w, h * 0.45, w, farbe, { skip: 'b' });
  F.frust(x, y + h * 0.45, z, w * 1.15, w * 1.15, 0.05, 0.05, h * 0.55, farbe);
  if (!lod) F.box(x, y + h * 0.86, z, w * 0.55, w * 0.22, w * 0.55, farbe, { bottom: true });
}
/** Brüstung aus Maßwerk: oben und unten ein Band, dazwischen kleine Pfosten vor dunklem Grund. */
function bruestung(b, x0, x1, y, z, h = 0.8) {
  const { F, lod } = b;
  const [w, m] = [x1 - x0, (x0 + x1) / 2];
  F.box(m, y, z, w - 0.06, h, 0.16, nische, { skip: 'b' });
  F.box(m, y + h - 0.16, z, w, 0.2, 0.3, eusebstein, { bottom: true });
  F.box(m, y - 0.04, z, w, 0.2, 0.34, eusebstein, { bottom: true });
  if (!lod) for (let i = 0, n = Math.round(w / 0.55); i < n; i++) F.box(x0 + (i + 0.5) * w / n, y + 0.14, z + 0.06, 0.16, h - 0.28, 0.16, eusebstein, { skip: 'tb' });
}
/** Maßwerkfenster: Gewände aus Sandstein, dunkles Glas, senkrechte Stäbe. */
function masswerk(b, x, y, w, h, n) {
  bogen(b, x, y, w, h, eusebstein, { spitz: true, rand: 0.16, licht: true });
  if (b.lod) return;
  for (let i = 1; i < n; i++) b.F.box(x - w / 2 + i * w / n, y, 0.09, 0.07, h - w * (0.28 + 0.9 * abs(i / n - 0.5) ** 1.5), 0.06, eusebstein, { skip: 'kb' });
  b.F.box(x, y + h * 0.5, 0.09, w, 0.08, 0.05, eusebstein, { skip: 'k', bottom: true });
}

export const eusebiuskerk = davorFrei(teil(46, 18.6, 46.8, b => {
  const { F, lod } = b;
  const zm = -11.6;
  const [x0, x1] = [-13.2, 16.6];
  const [halb, traufe, first] = [3.3, 14.1, 18.9];
  const [sv, st] = [-5, 8]; // Seitenschiff: Vorderwand, Höhe
  b.mauerwerk([eusebrot], () => {
    F.box((x0 + x1) / 2, 0, zm, x1 - x0, traufe, 2 * halb, eusebrot, { skip: 'tb' });
    F.box((x0 + 15.4) / 2, 0, (sv - 18.3) / 2, 15.4 - x0, st, sv + 18.3, eusebrot, { skip: 'tb' });
    // Rechts schließt der Chor mit fünf Seiten ab, unten läuft der Umgang mit. Die Ecken knicken scharf: Geglättet wären es für die Steine
    // runde Wände, und ihr Verband ginge nicht auf (steine-test)
    loft(F, [[[[15.3, sv], [19.6, sv - 1.4], [22.2, sv - 4.4], [22.2, sv - 8.8], [19.6, -16.9], [15.3, -18.3]], 0], [[[15.3, sv], [19.6, sv - 1.4], [22.2, sv - 4.4], [22.2, sv - 8.8], [19.6, -16.9], [15.3, -18.3]], st]], eusebrot, { top: false });
    loft(F, [[[[16.5, zm + halb], [18.9, zm + 1.6], [18.9, zm - 1.6], [16.5, zm - halb]], 0], [[[16.5, zm + halb], [18.9, zm + 1.6], [18.9, zm - 1.6], [16.5, zm - halb]], traufe]], eusebrot, { top: false });
  }, BACKSTEIN);
  // Dächer: hoch über Schiff und Chor, darunter die Pultdächer der Seitenschiffe
  langdach(b, x0, 15.2, zm, halb, traufe - 0.05, first, eusebdach, 0.2);
  b.dach(() => {
    const [A, B, C, D, R] = [[15.2, traufe - 0.1, zm + halb + 0.2], [19.1, traufe - 0.1, zm + 1.7], [19.1, traufe - 0.1, zm - 1.7], [15.2, traufe - 0.1, zm - halb - 0.2], [15.2, first + 0.08, zm]];
    F.tri(A, B, R, eusebdach); F.tri(B, C, R, eusebdach); F.tri(C, D, R, eusebdach);
    beide(s => { const [u, v] = [[x0, st + 0.1, s > 0 ? sv + 0.05 : -18.35], [x0, st + 2.5, zm + s * halb]]; const [w, z] = [[15.3, st + 2.5, zm + s * halb], [15.3, st + 0.1, s > 0 ? sv + 0.05 : -18.35]]; if (s > 0) F.quad(u, z, w, v, eusebdach); else F.quad(z, u, v, w, eusebdach); });
    const aussen = [[15.3, sv], [19.6, sv - 1.4], [22.2, sv - 4.4], [22.2, sv - 8.8], [19.6, -16.9], [15.3, -18.3]];
    const innen = [[15.3, zm + halb], [16.5, zm + halb], [18.9, zm + 1.6], [18.9, zm - 1.6], [16.5, zm - halb], [15.3, zm - halb]];
    for (let i = 0; i < 5; i++) F.quad([aussen[i][0], st + 0.1, aussen[i][1]], [aussen[i + 1][0], st + 0.1, aussen[i + 1][1]], [innen[i + 1][0], st + 2.5, innen[i + 1][1]], [innen[i][0], st + 2.5, innen[i][1]], eusebdach);
  });
  bruestung(b, x0 - 0.03, 15.3, traufe - 0.1, zm + halb + 0.22);
  bruestung(b, x0 - 0.03, 15.3, st, sv + 0.12);
  // Joche links und rechts vom Querhaus: Strebepfeiler mit Fialen, dazwischen Maßwerkfenster, darüber die Strebebögen
  const joche = [-11.4, -8.3, -5.2, 8.1, 11.3, 14.5];
  for (const x of joche) {
    b.at(x, 0, sv, 0, () => masswerk(b, 0, 1.5, 1.75, 5, 3));
    b.at(x, 0, zm + halb, 0, () => masswerk(b, 0, 11, 1.2, 2, 2));
  }
  for (const x of [-9.85, -6.75, 6.5, 9.7, 12.9, 15.5]) {
    F.box(x, 0, sv + 0.35, 0.62, st + 0.5, 0.9, eusebstein, { skip: 'b' });
    fiale(b, x, st + 0.5, sv + 0.35, 0.5, 3);
    fiale(b, x, traufe - 0.3, zm + halb + 0.24, 0.42, 2.7);
    F.box(x, st + 2, zm + halb + 0.15, 0.4, traufe - st - 2, 0.5, eusebstein, { skip: 'tb' });
    F.quad([x - 0.13, st + 2.2, sv + 0.2], [x + 0.13, st + 2.2, sv + 0.2], [x + 0.13, traufe - 1.6, zm + halb + 0.3], [x - 0.13, traufe - 1.6, zm + halb + 0.3], eusebstein);
    for (const s of [-1, 1]) { const u = x + s * 0.13; const E = [[u, st + 1.5, sv + 0.2], [u, st + 2.2, sv + 0.2], [u, traufe - 1.6, zm + halb + 0.3], [u, traufe - 2.5, zm + halb + 0.3]]; if (s > 0) F.quad(E[0], E[3], E[2], E[1], eusebstein); else F.quad(E[3], E[0], E[1], E[2], eusebstein); }
  }
  for (const [x, z, ry] of [[17.7, zm + 2.45, 0.617], [18.9, zm, PI / 2]]) b.at(x, 0, z, ry, () => masswerk(b, 0, 11, 1.2, 2, 2));
  // Chorumgang: Fenster und Fialen auf den Ecken
  for (const [x, z, ry, l] of [[17.45, sv - 0.7, 0.315, 4.5], [20.9, sv - 2.9, 0.857, 4], [22.2, sv - 6.6, PI / 2, 4.4]]) b.at(x, 0, z, ry, () => { masswerk(b, 0, 1.5, 1.7, 5, 3); bruestung(b, -l / 2, l / 2, st, 0.1); });
  for (const [x, z] of [[19.7, sv - 1.3], [22.3, sv - 4.3], [22.3, sv - 8.9]]) { F.box(x, 0, z, 0.66, st + 0.5, 0.66, eusebstein, { skip: 'b' }); fiale(b, x, st + 0.5, z, 0.5, 3); }
  for (const [x, z] of [[16.5, zm + halb], [19, zm + 1.7], [19, zm - 1.7]]) fiale(b, x, traufe - 0.3, z + 0.1, 0.42, 2.7);
  // Querhaus: hohe Front aus Backstein zwischen hellen Streifen, das große Fenster, darunter der gläserne Eingang
  const [qx, qh, qz, qt] = [0.9, 4.3, -1.5, 15.6];
  b.mauerwerk([eusebrot], () => F.box(qx, 0, (qz + zm) / 2, 2 * qh, qt, qz - zm, eusebrot, { skip: 'tb' }), BACKSTEIN);
  b.dach(() => {
    const [a, y, f] = [qh - 0.35, qt + 0.2, 20.6];
    F.tri([qx - a, y, qz - 0.4], [qx + a, y, qz - 0.4], [qx, f, qz - 3.6], eusebdach);
    F.quad([qx + a, y, qz - 0.4], [qx + a, y, zm], [qx, f, zm], [qx, f, qz - 3.6], eusebdach);
    F.quad([qx - a, y, zm], [qx - a, y, qz - 0.4], [qx, f, qz - 3.6], [qx, f, zm], eusebdach);
  });
  F.box(qx, qt - 0.05, (qz + zm) / 2, 2 * qh - 0.2, 0.14, qz - zm - 0.2, eusebstein, { skip: 'b' });
  bruestung(b, qx - qh, qx + qh, qt, qz - 0.1, 0.9);
  for (const s of [-1, 1]) b.at(qx + s * (qh - 0.1), 0, (qz + zm) / 2, s * PI / 2, () => bruestung(b, -4.9, 4.9, qt, 0, 0.9));
  beide(s => {
    F.box(qx + s * (qh - 0.25), 0, qz + 0.2, 1.1, qt + 0.6, 1, eusebstein, { skip: 'b' });
    fiale(b, qx + s * (qh - 0.25), qt + 0.6, qz + 0.2, 0.75, 3.4);
    F.box(qx + s * 2.75, 0, qz + 0.06, 0.9, 9.4, 0.14, eusebstein, { skip: 'kb' });
  });
  b.at(qx, 0, qz, 0, () => {
    masswerk(b, 0, 3.3, 3.5, 11, 6);
    F.box(0, 2.85, 0.1, 6.34, 0.3, 0.3, eusebstein, { skip: 'k', bottom: true });
    F.box(0, 0, 0.06, 4.2, 2.6, 0.16, eusebstein, { skip: 'kb' });
    b.G.rect(0, 0.05, 0.16, 3.6, 2.3, dunkel, { licht: true });
    if (!lod) for (let i = 0; i < 5; i++) F.box(-1.8 + i * 0.9, 0, 0.17, 0.08, 2.35, 0.06, LACK.graphit, { skip: 'kb' });
  });
  b.at(qx + qh, 0, qz - 1.9, PI / 2, () => masswerk(b, 0, 9.6, 1.6, 4.4, 3));
  // Dachreiter über der Vierung
  const [vx, vy] = [qx, first + 1.6];
  loft(F, [[acht(0.72, vx, zm), first - 0.4], [acht(0.72, vx, zm), vy + 0.3]], eusebdach, { smooth: 0.3 });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; F.box(vx + sin(a) * 0.55, vy + 0.25, zm + cos(a) * 0.55, 0.16, 1.5, 0.16, LACK.graphit, { skip: 'tb' }); }
  b.dach(() => loft(F, [[acht(0.84, vx, zm), vy + 1.7], [acht(0.66, vx, zm), vy + 2.1], [acht(0.24, vx, zm), vy + 2.6], [acht(0.3, vx, zm), vy + 2.9], [acht(0.06, vx, zm), vy + 3.9]], eusebdach, { smooth: 1, bottom: true }));
  F.ball(vx, vy + 4, zm, 0.2, P.gold, { ws: 6, hs: 4 });
  // Der gewaltige Turm aus braunem Naturstein
  b.at(-17.6, 0, zm, 0, () => b.mauerwerk([turmbraun], () => {
    const [uh, ut, oh, ot] = [4.4, 25, 3.45, 41.4];
    F.box(0, 0, 0, 2 * uh, ut, 2 * uh, turmbraun, { skip: 'tb' });
    F.box(0, ut, 0, 2 * uh + 0.6, 0.3, 2 * uh + 0.6, rippe, { bottom: true });
    // an den Ecken abgestufte Strebepfeiler mit Fialen
    beide(s => beide(t => {
      F.box(s * (uh - 0.15), 0, t * (uh - 0.15), 1.7, 15, 1.7, turmbraun, { skip: 'b' });
      F.box(s * (uh - 0.25), 15, t * (uh - 0.25), 1.4, ut - 14.6, 1.4, turmbraun, { skip: 'b' });
      fiale(b, s * (uh - 0.25), ut + 0.4, t * (uh - 0.25), 1, 5.6, rippe);
      if (!lod) fiale(b, s * (uh + 0.45), 15, t * (uh + 0.45), 0.5, 3.4, rippe);
    }));
    seiten(b, uh, () => {
      for (const x of [-2.6, -0.87, 0.87, 2.6]) F.box(x, 0, 0.1, 0.36, ut, 0.3, rippe, { skip: 'tkb' });
      for (const y of [8.4, 16.8]) F.box(0, y, 0.1, 6, 0.3, 0.42, rippe, { skip: 'k', bottom: true });
      // drei hohe Öffnungen nebeneinander
      for (const x of [-1.73, 0, 1.73]) { bogen(b, x, 19.4, 1.05, 4.4, rippe, { spitz: true, rand: 0.14, laeden: 7 }); for (const y of [1.8, 10.2]) F.extrude(arch(x, 1, y, 5.2, lod ? 4 : 6, true), 0.02, 0.06, nische, EBEN); }
      for (const [a, c] of [[-3.2, 3.2]]) { F.box(0, ut + 0.3, -0.1, c - a - 0.06, 0.9, 0.16, nische, { skip: 'b' }); F.box(0, ut + 1.1, -0.1, c - a, 0.16, 0.3, rippe, { bottom: true }); }
    });
    // Oberer Teil: schlanker Schaft mit gebrochenen Ecken, ganz aus senkrechten Rippen
    loft(F, [[chamfer(2 * oh, 2 * oh, 1.5), ut + 0.2], [chamfer(2 * oh, 2 * oh, 1.5), ot - 0.1]], turmbraun, { top: false });
    seiten(b, oh, i => {
      for (const x of [-1.95, -0.98, 0.98, 1.95]) F.box(x, ut + 0.3, 0.08, 0.3, ot - ut + 0.5, 0.3, rippe, { skip: 'kb' });
      // schmaler Schlitz voller Maßwerk, darunter die goldene Uhr ohne Zifferblatt
      F.box(0, 27, 0.02, 1.5, 12.4, 0.06, nische, { skip: 'k', bottom: true });
      F.rect(0, 31.6, 0.06, 1.1, 7.2, P.ink);
      if (!lod) for (let k = 0; k < 7; k++) F.box(0, 31.9 + k, 0.08, 1.2, 0.12, 0.1, rippe, { skip: 'k', bottom: true });
      F.box(0, 31.6, 0.08, 0.14, 7.2, 0.1, rippe, { skip: 'kb' });
      F.box(0, 39.2, 0.06, 1.9, 0.26, 0.24, rippe, { skip: 'k', bottom: true });
      golduhr(b, 0, 29.6, 1.05, 0.2);
      // die beiden gläsernen Balkone rechts und links
      if (i) { F.box(0, 31.1, 0.7, 1.5, 0.12, 1.3, LACK.graphit, { bottom: true }); b.G.box(0, 31.22, 0.7, 1.45, 1.5, 1.25, mix(P.glass, HAFEN.tuerkis, 0.35), { skip: 'bk' }); }
    });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, PI / 4 + i * PI / 2, () => { for (const x of [-0.72, 0.72]) F.box(x, ut + 0.3, oh * Math.SQRT2 - 1.06, 0.3, ot - ut + 0.5, 0.3, rippe, { skip: 'kb' }); });
    loft(F, [[chamfer(2 * oh + 0.5, 2 * oh + 0.5, 1.6), ot - 0.35], [chamfer(2 * oh + 0.5, 2 * oh + 0.5, 1.6), ot]], rippe, { smooth: 0.2, bottom: true });
    beide(s => beide(t => F.box(s * 2.25, ot, t * 2.25, 1, 1, 1, rippe, { skip: 'b' })));
    b.dach(() => loft(F, [[acht(2.3, 0, 0), ot + 0.02], [acht(1.35, 0, 0), ot + 1.1], [acht(0.6, 0, 0), ot + 2.3], [acht(0.06, 0, 0), ot + 3.9]], eusebdach, { smooth: 0.4, top: false }));
    F.rod([0, ot + 3.6, 0], [0, 46.7, 0], 0.06, LACK.graphit, { seg: 4 });
    F.ball(0, ot + 4.1, 0, 0.18, P.gold, { ws: 6, hs: 4 });
  }, QUADER));
}));

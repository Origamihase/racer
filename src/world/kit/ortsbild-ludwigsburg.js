// Der Marktplatz in Ludwigsburg, wie man ihn hinter dem Marktbrunnen sieht: die Evangelische Stadtkirche in Rosa und Sandgelb mit ihren
// zwei Türmen und dem geschwungenen Giebel, links daneben ein gelbes Haus mit Arkaden.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';

const LUDWIGSBURG = {
  rosa: mix(LACK.lachs, PUTZ.land[2], 0.5), sand: mix(STEIN.hellsand, STEIN.gelbsand, 0.7), blei: mix(FASSADE.stahl, P.ink, 0.2), schiefer: mix(FASSADE.stahl, P.ink, 0.35), kante: mix(HOLZ.ochsenblut, P.ink, 0.32),
  laden: mix(HOLZ.ochsenblut, P.ink, 0.5), gruen: mix(LACK.tanne, P.ink, 0.35), ziegel: DECKE.rot, glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tuer: mix(HOLZ.dunkel, P.ink, 0.4), gold: P.gold, eisen: P.ink, weiss: FASSADE.weiss,
  gelb: mix(LACK.sonne, FASSADE.creme, 0.36), dach: mix(mix(DECKE.dunkelrot, DECKE.braun, 0.6), HOLZ.dunkel, 0.3), klappe: mix(FASSADE.sand, FASSADE.schiefer, 0.55), sockel: mix(STEIN.hellsand, FASSADE.schiefer, 0.24), schatten: mix(FASSADE.schiefer, P.ink, 0.45), blau: mix(LACK.kornblume, P.ink, 0.3),
};

export const marktplatzLudwigsburg = bauwerk(44, 17, 36.4, b => {
  const { F, G, lod } = b;
  const { rosa, sand, blei, schiefer, kante, laden, gruen, ziegel, glas, tuer, gold, eisen, weiss, gelb, dach, klappe, sockel, schatten, blau } = LUDWIGSBURG;
  const n = lod ? 4 : 8;

  /** Bogen mit Rahmen, unten offen: w und h sind das Licht, dick die Breite des Rahmens. */
  const rahmen = (x, y, w, h, dick, tief, farbe = sand) => {
    const [aussen, licht] = [arch(x, w + 2 * dick, y, h + dick, n), arch(x, w, y, h, n)];
    F.extrude([...aussen.slice(1), aussen[0], ...[...licht.slice(1), licht[0]].reverse()], 0, tief, farbe, { caps: 'f', sides: !lod });
  };
  /** Bogenfenster mit dunklem Glas, feinen Sprossen, Schlussstein und Sohlbank. */
  const fenster = (x, y, w, h, dick = 0.24) => {
    rahmen(x, y, w, h, dick, 0.1);
    G.extrude(arch(x, w, y, h, n), 0.01, 0.04, glas, { caps: 'f', sides: false, licht: b.brennt(x, y) });
    if (lod) return;
    for (const q of [-1, 1]) F.rect(x + (q * w) / 6, y, 0.05, 0.04, h - w * 0.12, schiefer);
    for (let k = 1; k < 5; k++) F.rect(x, y + (k * h) / 5.4, 0.052, w, 0.04, schiefer);
    F.box(x, y - 0.2, 0.09, w + 2 * dick + 0.16, 0.2, 0.18, sand, { skip: 'k', bottom: true });
    F.box(x, y + h - 0.03, 0.1, 0.26, dick + 0.14, 0.2, sand, { skip: 'k', bottom: true });
  };
  /** Pilaster mit Fuß und Blattkapitell. */
  const pilaster = (x, y0, y1, w, t = 0.2) => {
    F.box(x, y0, t / 2, w, y1 - y0, t, sand, { skip: 'kb' });
    F.box(x, y0, t / 2 + 0.03, w + 0.16, 0.36, t + 0.06, sand, { skip: 'kb' });
    const hk = Math.min(1, (y1 - y0) * 0.13);
    F.box(x, y1 - 0.14, t / 2 + 0.06, w + 0.26, 0.14, t + 0.12, sand, { skip: 'k', bottom: true });
    if (lod) return;
    for (const [q, h] of [[-0.4, 0.94], [0.4, 0.94], [0, 0.6], [-0.22, 0.3], [0.22, 0.3]]) F.ball(x + q * w, y1 - hk + h * hk - 0.16, t + 0.03, 0.13 * w ** 0.6, sand, { ws: 5, hs: 4 });
    F.box(x, y1 - hk - 0.1, t / 2 + 0.03, w + 0.08, 0.1, t + 0.06, sand, { skip: 'k', bottom: true });
  };
  /** Gebälk um einen Block: [w, d] ist sein Grundriss um (x, z), unten der Fries, darüber das weit vorstehende Gesims mit Bleidach. */
  const gebaelk = (x, z, w, d, y, h, vor = 0.55) => {
    F.box(x, y, z, w + 0.16, h * 0.3, d + 0.16, sand, { bottom: true });
    F.box(x, y + h * 0.3, z, w + 0.06, h * 0.3, d + 0.06, sand, { skip: 'tb' });
    F.box(x, y + h * 0.6, z, w + vor, h * 0.16, d + vor, sand, { bottom: true });
    F.box(x, y + h * 0.76, z, w + 2 * vor, h * 0.2, d + 2 * vor, sand, { bottom: true });
    F.box(x, y + h * 0.96, z, w + 2 * vor - 0.06, h * 0.06, d + 2 * vor - 0.06, blei, { skip: 'b' });
  };
  /** Vase aus vergoldetem Kupfer. */
  const vase = (x, y, z, h) => {
    if (lod) F.cyl(x, y, z, h * 0.16, h * 0.28, h, gold, { seg: 5 });
    else F.lathe(x, y, z, [[h * 0.2, 0], [h * 0.12, h * 0.16], [h * 0.31, h * 0.42], [h * 0.34, h * 0.62], [h * 0.17, h * 0.76], [h * 0.2, h * 0.86], [0.01, h]], gold, { seg: 9 });
  };

  // ================================================================ Die Stadtkirche
  b.at(7.6, 0, 0, 0, () => {
    const [ya, yh] = [10.8, 12.5]; // Unterkante und Oberkante des großen Gebälks
    // das Kirchenschiff mit dem roten Dach, dahinter
    F.box(0, 0, -11.6, 23.4, 11.4, 10.4, rosa, { skip: 'tb' });
    for (const s of [-1, 1]) b.at(s * 11.7, 0, -11.6, (s * Math.PI) / 2, () => {
      F.box(0, 0, 0.08, 10.4, 1, 0.16, sand, { skip: 'kb' });
      F.box(0, 10.7, 0.12, 10.4, 0.7, 0.24, sand, { skip: 'k', bottom: true });
      for (const x of [-4.6, 0.1, 4.6]) F.box(x, 1, 0.07, 0.8, 9.7, 0.14, sand, { skip: 'kb' });
      for (const x of [-2.2, 2.4]) fenster(x, 4.8, 1.3, 3.6);
    });
    b.dach(() => loft(F, [[[[-12.1, -17], [12.1, -17], [12.1, -5.6], [-12.1, -5.6]], 11.4], [[[-2.6, -13.4], [2.6, -13.4], [2.6, -5.6], [-2.6, -5.6]], 19.4], [[[-0.1, -12], [0.1, -12], [0.1, -5.6], [-0.1, -5.6]], 20.8]], ziegel, { top: false, bottom: true }));

    // die Schauseite: drei Ebenen, jede steht etwas weiter vorn
    F.box(0, 0, -3.7, 18.3, ya, 5.8, rosa, { skip: 'tbk' });
    F.box(0, 0, -3.4, 10.4, ya, 5.8, rosa, { skip: 'tbk' });
    gebaelk(0, -3.7, 18.3, 5.8, ya, yh - ya);
    gebaelk(0, -3.4, 10.4, 5.8, ya + 0.012, yh - ya);
    const hof = (z, fn) => b.at(0, 0, z, 0, fn);
    hof(-0.8, () => {
      F.box(0, 0, 0.11, 18.5, 0.95, 0.22, sand, { skip: 'kb' });
      for (const s of [-1, 1]) {
        pilaster(s * 8.3, 0.95, ya, 1.35);
        fenster(s * 6.35, 5.5, 1.25, 2.6);
        // das kleine Fenster darunter
        F.box(s * 6.35, 3, 0.06, 1.75, 1.2, 0.12, sand, { skip: 'k', bottom: true });
        G.rect(s * 6.35, 3.2, 0.13, 1.35, 0.8, glas);
      }
    });
    hof(-0.5, () => {
      F.box(0, 0, 0.12, 10.6, 0.95, 0.24, sand, { skip: 'kb' });
      for (const s of [-1, 1]) pilaster(s * 4.3, 0.95, ya, 1.5, 0.26);
      // Portal, darüber der Balkon und das Fenster mit seinem Giebel, daneben zwei sitzende Figuren
      F.box(0, 0, 0.17, 3.1, 4.2, 0.34, sand, { skip: 'kb' });
      F.box(0, 0, 0.355, 1.9, 3.8, 0.03, tuer, { skip: 'kb' });
      if (!lod) { F.box(0, 2.5, 0.38, 1.96, 0.1, 0.05, sand, { skip: 'k', bottom: true }); F.box(0, 0, 0.375, 0.07, 2.5, 0.03, eisen, { skip: 'kb' }); }
      F.box(0, 4.2, 0.45, 3.7, 0.3, 0.9, sand, { skip: 'k', bottom: true });
      F.box(0, 5.12, 0.72, 2.5, 0.14, 0.26, sand, { skip: 'k', bottom: true });
      if (lod) F.rect(0, 4.5, 0.74, 2.4, 0.62, sand);
      else for (let i = 0; i < 9; i++) F.box((i / 8 - 0.5) * 2.2, 4.5, 0.72, 0.13, 0.62, 0.14, sand, { skip: 'tb' });
      fenster(0, 5.3, 1.35, 2.9, 0.3);
      for (const s of [-1, 1]) {
        F.box(s * 1.18, 5.2, 0.1, 0.34, 3.1, 0.2, sand, { skip: 'kb' });
        F.frust(s * 1.6, 4.5, 0.6, 0.62, 0.5, 0.34, 0.32, 0.85, mix(sand, weiss, 0.3), { skip: 'b' });
        if (!lod) F.ball(s * 1.56, 5.5, 0.62, 0.17, mix(sand, weiss, 0.3), { ws: 6, hs: 4 });
      }
      F.box(0, 8.62, 0.24, 2.9, 0.2, 0.48, sand, { skip: 'k', bottom: true });
      F.extrude([[-1.45, 8.82], [1.45, 8.82], [1.15, 9.14], [0.6, 9.36], [0, 9.44], [-0.6, 9.36], [-1.15, 9.14]], 0, 0.4, sand, { caps: 'f' });
    });

    // der Giebel über dem Gebälk
    hof(-1.1, () => {
      // unten der breite Sockel, daran die Voluten
      F.box(0, yh, -0.5, 16.6, 1.75, 1, rosa, { skip: 'b' });
      F.box(0, yh + 1.7, -0.5, 16.9, 0.26, 1.2, sand, { bottom: true });
      for (const s of [-1, 1]) {
        F.box(s * 7.9, yh, 0.06, 0.9, 1.75, 0.12, sand, { skip: 'kb' });
        F.box(s * 6.1, yh + 0.16, 0.02, 2.2, 0.16, 0.06, sand, { skip: 'k', bottom: true });
        vase(s * 7.9, yh + 1.96, -0.45, 1.75);
        const bogen = d => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (Math.PI / 2); return [s * (5.05 + (2.5 + d) * (1 - Math.sin(t)) - d * (1 - Math.sin(t))), yh + 1.96 + 3.9 * (1 - Math.cos(t)) ** 1.15 + d]; });
        const innen = bogen(0);
        const flaeche = [[s * 5, yh + 1.9], ...innen, [s * 5, yh + 5.86]];
        F.extrude(s > 0 ? flaeche : [...flaeche].reverse(), -0.7, -0.05, rosa, { caps: 'f' });
        for (let i = 0; i < n; i++) F.rod([...innen[i], -0.34], [...innen[i + 1], -0.34], 0.2, sand, { seg: lod ? 4 : 6, caps: true });
        b.xf([s * 6.75, yh + 2.32, -0.36], [Math.PI / 2, 0, 0], [1, 1, 1], () => F.cyl(0, -0.4, 0, 0.42, 0.42, 0.82, sand, { seg: lod ? 6 : 12 }));
        // die liegenden Figuren hinter den Voluten
        F.frust(s * 6.05, yh + 1.9, -1.3, 1.4, 0.7, 0.5, 0.4, 2, mix(sand, weiss, 0.3), { skip: 'b' });
        if (!lod) F.ball(s * 5.85, yh + 4.1, -1.3, 0.24, mix(sand, weiss, 0.3), { ws: 6, hs: 4 });
      }
      F.box(0, yh, -0.44, 10.2, 7.3, 1.1, rosa, { skip: 'tb' });
      b.at(0, 0, 0.11, 0, () => {
        for (const s of [-1, 1]) F.box(s * 4.35, yh, 0.09, 1.25, 7.3, 0.18, sand, { skip: 'kb' });
        for (const y of [yh, yh + 1.5]) F.box(0, y, 0.05, 7.5, 0.18, 0.1, sand, { skip: 'k', bottom: true });
        F.box(0, yh + 6.9, 0.05, 7.5, 0.4, 0.1, sand, { skip: 'k', bottom: true });
        // Wappen in Blau und Gold zwischen zwei Engeln, darüber die Krone
        F.extrude([[-0.62, yh + 3.1], [0, yh + 2.45], [0.62, yh + 3.1], [0.76, yh + 4.7], [-0.76, yh + 4.7]], 0, 0.3, gold, { caps: 'f' });
        F.extrude([[-0.36, yh + 3.3], [0, yh + 2.92], [0.36, yh + 3.3], [0.44, yh + 4.4], [-0.44, yh + 4.4]], 0.3, 0.34, blau, { caps: 'f' });
        F.frust(0, yh + 4.7, 0.22, 0.5, 0.3, 0.9, 0.36, 0.55, gold, { bottom: true });
        F.ball(0, yh + 5.4, 0.22, 0.2, gold, { ws: 6, hs: 4 });
        for (const s of [-1, 1]) {
          const engel = mix(sand, FASSADE.schiefer, 0.16);
          b.xf([s * 1.42, yh + 3.75, 0.24], [0, 0, s * 0.3], [1, 1, 1], () => F.frust(0, -1.05, 0, 0.62, 0.4, 0.44, 0.34, 1.75, engel, { bottom: true }));
          F.rod([s * 1.15, yh + 4.35, 0.4], [s * 0.68, yh + 4.05, 0.36], 0.11, engel, { seg: 4, caps: true });
          if (lod) continue;
          F.ball(s * 1.12, yh + 4.72, 0.3, 0.22, engel, { ws: 6, hs: 5 });
          F.tri([s * 1.2, yh + 4.6, 0.12], [s * 2.25, yh + 5, 0.14], [s * 1.95, yh + 3.4, 0.14], engel, { beide: true });
          F.rod([s * 1.6, yh + 2.8, 0.24], [s * 1.2, yh + 2.35, 0.26], 0.14, engel, { seg: 5, caps: true });
        }
      });
      // geschwungener Abschluss mit der Krone
      F.box(0, yh + 7.3, -0.4, 10.8, 0.3, 1.5, sand, { bottom: true });
      F.box(0, yh + 7.6, -0.4, 11.4, 0.26, 1.9, sand, { bottom: true });
      const yk = yh + 7.86;
      const schwung = d => Array.from({ length: 2 * n + 1 }, (_, i) => { const x = 5.3 - (i * 10.6) / (2 * n); return [x, yk + d + 2.6 * (0.5 + 0.5 * Math.cos((Math.min(1, Math.abs(x) / 5.3) ** 1.15) * Math.PI)) * (d ? 1 : 0.985)]; });
      F.extrude([[-5.3, yk - 0.02], [5.3, yk - 0.02], ...schwung(0)], -0.9, 0.12, rosa, { caps: 'f', sides: false });
      const [innen, aussen] = [schwung(0), schwung(0.3)];
      F.extrude([...aussen, ...[...innen].reverse()], -1, 0.4, sand, { caps: 'f' });
      F.box(0, yk + 0.3, 0.24, 1.1, 2.4, 0.3, sand, { skip: 'kb' });
      if (!lod) b.at(0, 0, 0.4, 0, () => { F.box(0, yk + 0.75, 0.02, 0.5, 0.8, 0.04, gold, { skip: 'k', bottom: true }); for (const s of [-1, 1]) F.ball(s * 0.75, yk + 2.5, 0, 0.3, sand, { ws: 7, hs: 5, sz: 0.5 }); });
      F.box(0, yk + 2.7, -0.1, 0.9, 0.4, 0.8, sand, { bottom: true });
      vase(0, yk + 3.1, -0.1, 1.75);
    });

    // die beiden Türme
    for (const s of [-1, 1]) {
      const [xt, zt, w] = [s * 10.75, -4.15, 5.5];
      F.box(xt, 0, zt, w, ya, w, rosa, { skip: 'tb' });
      gebaelk(xt, zt, w, w, ya - 0.012, yh - ya);
      F.box(xt, yh, zt, w - 0.6, 10, w - 0.6, rosa, { skip: 'tb' });
      gebaelk(xt, zt, w - 0.6, w - 0.6, 17.3, 0.9, 0.34);
      gebaelk(xt, zt, w - 0.6, w - 0.6, 21.7, 0.95, 0.4);
      b.at(xt, 0, zt, 0, () => b.at(0, 0, w / 2, 0, () => b.sides(w, w, (_, seite) => {
        if (seite === 'k' || seite === (s > 0 ? 'l' : 'r')) return; // dort steht der Mittelbau
        F.box(0, 0, 0.1, w + 0.2, 0.95, 0.2, sand, { skip: 'kb' });
        for (const q of [-1, 1]) F.box(q * (w / 2 - 0.55), 0.95, 0.08, 1.1, ya - 0.95, 0.16, sand, { skip: 'kb' });
        F.box(0, 9.7, 0.05, 3.3, 0.26, 0.1, sand, { skip: 'k', bottom: true });
        const x = seite === 'f' ? s * -0.35 : 0;
        fenster(x, 5.3, 1.25, 2.5);
        if (seite !== 'f') return;
        F.box(x, 0, 0.09, 1.9, 3.1, 0.18, sand, { skip: 'kb' });
        F.box(x, 3.1, 0.18, 2.3, 0.2, 0.36, sand, { skip: 'k', bottom: true });
        F.box(x, 0, 0.19, 1.15, 2.6, 0.03, tuer, { skip: 'kb' });
      })));
      const wo = w - 0.6;
      for (let k = 0; k < 4; k++) if (k !== 2) b.at(xt, 0, zt, (k * Math.PI) / 2, () => b.at(0, 0, wo / 2, 0, () => {
        for (const q of [-1, 1]) {
          F.box(q * (wo / 2 - 0.45), yh, 0.07, 0.9, 4.8, 0.14, sand, { skip: 'kb' });
          pilaster(q * (wo / 2 - 0.45), 18.2, 21.7, 0.8, 0.14);
        }
        // unten ein Fenster mit Brüstung, dann die Uhr im Bogen, oben die Schallläden
        fenster(0, 13.4, 1.6, 2.9, 0.3);
        if (!lod) for (let i = 0; i < 6; i++) F.box((i / 5 - 0.5) * 1.5, 12.9, 0.14, 0.14, 0.62, 0.14, sand, { skip: 'tb' });
        F.box(0, 13.5, 0.14, 1.9, 0.13, 0.22, sand, { skip: 'k', bottom: true });
        F.extrude(arch(0, 2.7, 16.9, 2, n), 0.02, 0.5, sand, { caps: 'f' });
        b.at(0, 17.68, 0.52, 0, () => {
          F.disc(0, 0, 0.01, 0.92, gold, { seg: lod ? 8 : 18 });
          F.disc(0, 0, 0.022, 0.84, weiss, { seg: lod ? 8 : 18 });
          if (!lod) for (let i = 0; i < 12; i++) b.xf([Math.sin((i * Math.PI) / 6) * 0.68, Math.cos((i * Math.PI) / 6) * 0.68, 0.034], [0, 0, (-i * Math.PI) / 6], [1, 1, 1], () => F.rect(0, -0.09, 0, 0.07, 0.18, eisen));
          F.rod([0, 0, 0.05], [0.3, 0.34, 0.05], 0.035, eisen, { seg: 4 });
          F.rod([0, 0, 0.05], [-0.1, 0.62, 0.05], 0.028, eisen, { seg: 4 });
        });
        rahmen(0, 18.5, 1.6, 2.7, 0.28, 0.12);
        F.extrude(arch(0, 1.6, 18.5, 2.7, n), 0.01, 0.04, laden, { caps: 'f', sides: false });
        if (!lod) for (let i = 0; i < 9; i++) F.box(0, 18.62 + i * 0.26, 0.06, i > 6 ? 1.2 : 1.56, 0.08, 0.06, kante, { skip: 'k', bottom: true });
        // Geländer aus Eisen oben auf dem Gesims
        F.box(0, 23.4, 0.42, wo + 0.9, 0.06, 0.06, eisen, { bottom: true });
        F.box(0, 22.75, 0.42, wo + 0.9, 0.05, 0.05, eisen, { bottom: true });
        const m = lod ? 5 : 15;
        for (let i = 0; i <= m; i++) F.box((i / m - 0.5) * (wo + 0.86), 22.62, 0.42, 0.045, 0.8, 0.045, eisen, { skip: 'tb' });
      }));
      // das Achteck, die geschweifte Haube, die Laterne und die Spitze
      b.at(xt, 0, zt, 0, () => {
        loft(F, [[achteck(2.36), 22.6], [achteck(2.36), 24.5]], rosa, { top: false });
        rundum(b, 8, 2.36 * FLACH, i => {
          if (i > 2 && i < 6) return;
          rahmen(0, 22.9, 0.62, 1.3, 0.12, 0.06);
          F.extrude(arch(0, 0.62, 22.9, 1.3, 4), 0.01, 0.03, laden, { caps: 'f', sides: false });
        });
        loft(F, [[achteck(2.5), 24.42], [achteck(2.86), 24.62], [achteck(2.86), 24.78]], kante, { bottom: true });
        b.dach(() => {
          loft(F, [[achteck(2.82), 24.76], [achteck(2.3), 25.3], [achteck(1.72), 26.4], [achteck(1.42), 27.3], [achteck(1.5), 27.44]], schiefer);
          loft(F, [[achteck(1.62), 29.2], [achteck(1.5), 29.4], [achteck(1), 30.1], [achteck(0.82), 30.9], [achteck(0.86), 31], [achteck(0.14), 34]], schiefer, { bottom: true });
        });
        loft(F, [[achteck(1.02), 27.4], [achteck(1.02), 29.25]], laden, { top: false });
        rundum(b, 8, 1.12, () => F.box(0, 27.42, 0, 0.2, 1.8, 0.2, gruen, { skip: 'tb' }), Math.PI / 8);
        F.cyl(0, 33.8, 0, 0.12, 0.1, 0.7, gruen, { seg: 5 });
        F.ball(0, 34.75, 0, 0.32, schiefer, { ws: 8, hs: 6 });
        F.rod([0, 35, 0], [0, 35.4, 0], 0.04, gold, { seg: 4 });
        // das Monogramm des Herzogs in einem Kranz
        F.box(0, 35.4, 0, 0.12, 1, 0.08, gold, { bottom: true });
        for (const [x, y, wx, wy] of [[-0.3, 35.55, 0.1, 0.65], [0.3, 35.55, 0.1, 0.65], [0, 35.4, 0.5, 0.1], [0, 36.2, 0.5, 0.1]]) F.box(x, y, 0, wx, wy, 0.07, gold, { bottom: true });
      });
    }
  });

  // ================================================================ Das Haus mit den Arkaden
  b.at(-15.3, 0, -3.4, 0, () => {
    const [w, d] = [13.4, 9.6];
    F.box(0, 3.75, -d / 2, w, 5.9, d, gelb, { bottom: true, skip: 't' });
    F.box(0, 0, -d / 2 - 1, w - 0.6, 3.8, d - 2.2, schatten, { skip: 'tb' });
    F.box(0, 9.5, -d / 2, w + 0.36, 0.22, d + 0.36, sand, { bottom: true });
    F.box(0, 9.72, -d / 2, w + 0.8, 0.2, d + 0.8, sand, { bottom: true });
    b.dach(() => loft(F, [[[[-w / 2 - 0.45, -d - 0.45], [w / 2 + 0.45, -d - 0.45], [w / 2 + 0.45, 0.45], [-w / 2 - 0.45, 0.45]], 9.9], [[[-w / 2 + 3.1, -d / 2 - 0.1], [w / 2 - 3.1, -d / 2 - 0.1], [w / 2 - 3.1, -d / 2 + 0.1], [-w / 2 + 3.1, -d / 2 + 0.1]], 14.4]], dach, { bottom: true }));
    b.sides(w, d, (breite, seite) => {
      if (seite === 'k') return;
      // vorn sieben Bögen, an der Seite nur einer an der Ecke, dahinter Schaufenster
      const [m, dx] = [7, 13.4 / 7];
      const vorn = seite === 'f' ? 0 : (seite === 'r' ? -1 : 1) * (breite / 2 - dx / 2);
      const mitten = seite === 'f' ? Array.from({ length: m }, (_, i) => (i - (m - 1) / 2) * dx) : [vorn];
      nischenwand(b, breite, 0, 3.75, mitten, dx - 0.52, 3.15, 0.6, sockel, false, lod ? 'f' : 'fb');
      if (!lod) for (const x of mitten) F.box(x, 3.08, 0.05, 0.28, 0.34, 0.1, sockel, { skip: 'k', bottom: true });
      F.box(0, 3.7, 0.07, breite, 0.22, 0.14, sockel, { skip: 'k', bottom: true });
      for (const q of [-1, 1]) F.box(q * (breite / 2 - 0.12), 3.92, 0.04, 0.24, 5.58, 0.08, sand, { skip: 'kb' });
      for (const y of [4.42, 6.95]) F.box(0, y, 0.05, breite - 0.5, 0.12, 0.1, klappe, { skip: 'k', bottom: true });
      const k = seite === 'f' ? 7 : 4;
      if (seite !== 'f') for (let i = 0; i < 3; i++) {
        const x = Math.sign(-vorn) * (i - 0.55) * 2.1;
        F.box(x, 0.7, 0.04, 1.3, 2.3, 0.08, sand, { skip: 'k', bottom: true });
        G.rect(x, 0.85, 0.09, 1, 2, glas, { licht: b.brennt(x, 1) });
      }
      for (let i = 0; i < k; i++) for (const y of [4.62, 7.2]) {
        const x = ((i + 0.5) / k - 0.5) * breite;
        F.box(x, y - 0.1, 0.03, 0.98, 1.78, 0.06, klappe, { skip: 'k', bottom: true });
        if (y < 5) F.box(x, y + 1.68, 0.09, 1.2, 0.14, 0.18, klappe, { skip: 'k', bottom: true });
        G.rect(x, y, 0.07, 0.76, 1.55, glas, { licht: b.brennt(x, y) });
        if (lod) continue;
        for (const [wx, wy, ww, wh] of [[0, 0, 0.08, 1.55], [-0.35, 0, 0.06, 1.55], [0.35, 0, 0.06, 1.55]]) F.rect(x + wx, y + wy, 0.08, ww, wh, weiss);
        for (const q of [0.5, 1.02]) F.rect(x, y + q, 0.081, 0.76, 0.05, weiss);
        for (const q of [-1, 1]) F.box(x + q * 0.68, y - 0.04, 0.05, 0.36, 1.62, 0.07, klappe, { skip: 'k', bottom: true });
      }
    });
    // drei weiße Gauben mit kleinem Walmdach aus Blech
    for (const x of [-3, 0, 3]) b.at(x, 0, -0.75, 0, () => {
      F.box(0, 10.5, -1, 1.24, 1.42, 2, weiss, { skip: 'tbk' });
      G.rect(0, 10.75, 0.02, 0.76, 1.1, glas);
      loft(F, [[[[-0.82, -2.6], [0.82, -2.6], [0.82, 0.16], [-0.82, 0.16]], 11.9], [[[-0.05, -2.6], [0.05, -2.6], [0.05, -0.6], [-0.05, -0.6]], 12.5]], blei, { bottom: true });
      if (!lod) F.rect(0, 10.75, 0.03, 0.06, 1.1, weiss);
    });
    F.box(1.3, 12.6, -d / 2 + 0.7, 0.7, 2.6, 0.7, mix(DECKE.dunkelrot, STEIN.bruch, 0.3), { skip: 'b' });
  });
});

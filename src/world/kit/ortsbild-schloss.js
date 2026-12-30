// Schloss Sanssouci in Potsdam, wie man es von der Großen Fontäne aus sieht: unten sechs geschwungene Terrassen mit Weinreben und
// grünen Gittertüren, in der Mitte die breite Treppe, oben das gelbe Schloss mit seiner Kuppel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, ngon } from './wahrzeichen-formen.js';
import { HECKE, RINDE } from '../../curve.js';

const TAU = Math.PI * 2;
const SAND = mix(FASSADE.sandstein, STEIN.bruch, 0.35);
const POTSDAM = {
  gelb: mix(LACK.sonne, LACK.ocker, 0.3), blass: mix(LACK.sonne, FASSADE.creme, 0.35), stein: SAND, hell: mix(SAND, FASSADE.weiss, 0.35), dunkel: mix(SAND, FASSADE.anthrazit, 0.42),
  figur: mix(mix(SAND, FASSADE.nussbaum, 0.42), FASSADE.anthrazit, 0.2), kupfer: mix(mix(DECKE.kupfer, P.petrol, 0.12), mix(LACK.see, FASSADE.weiss, 0.4), 0.5), rinne: mix(DECKE.kupfer, P.ink, 0.15), schiefer: mix(FASSADE.schiefer, P.ink, 0.25), weiss: FASSADE.weiss,
  glas: mix(P.glassDark, FASSADE.nebel, 0.62), mauer: mix(SAND, FASSADE.creme, 0.3), kies: mix(STEIN.kalk, FASSADE.sandstein, 0.45), tuer: mix(LACK.tuerkis, LACK.see, 0.75), nische: mix(LACK.tanne, P.ink, 0.3),
  rebe: mix(HOLZ.dunkel, LACK.oliv, 0.35), laub: mix(LACK.tanne, LACK.oliv, 0.5), eibe: mix(LACK.tanne, P.ink, 0.35), rasen: mix(P.grass[2], DECKE.gras, 0.6), stufe: mix(SAND, STEIN.granit, 0.4),
};
/** Bogen mit Rahmen, unten offen: w und h sind das Licht, dick die Breite des Rahmens. */
const rahmen = (x, y, w, h, dick, n) => {
  const aussen = arch(x, w + 2 * dick, y, h + dick, n);
  const innen = arch(x, w, y, h, n);
  return [...aussen.slice(1), aussen[0], ...[...innen.slice(1), innen[0]].reverse()];
};
// Buchstaben für die Inschrift über der Mitteltür: Striche [x0, y0, x1, y1] in einem Feld von 1 mal 1
const BUCHSTABEN = {
  S: [[1, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 1, 0.5], [1, 0.5, 1, 0], [1, 0, 0, 0]], A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.36, 0.8, 0.36]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
  O: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0]], U: [[0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 1, 1]], C: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]], I: [[0.5, 0, 0.5, 1]], ',': [[0.3, 0.05, 0.2, -0.2]], '.': [[0.2, 0, 0.4, 0]],
};

export const schlossSanssouci = bauwerk(46, 17, 16.6, b => {
  const { F, G, lod } = b;
  const { gelb, blass, stein, hell, dunkel, figur, kupfer, rinne, schiefer, weiss, glas, mauer, kies, tuer, nische, rebe, laub, eibe, rasen, stufe } = POTSDAM;
  const zh = -16.9; // Rückseite

  // ---------------------------------------------------------------- Die sechs Terrassen
  const [stufenHoch, tief] = [1.4, 1.5]; // je Terrasse
  const xa = 20.6; // Ende der Terrassen, daneben fällt der Hang ab
  const xt = 2.35; // halbe Breite der Treppe oben
  const felder = 8; // je Seite: Gittertür und Rebenwand im Wechsel
  const pitch = (xa - xt) / felder;
  /** In der Mitte schwingt jede Mauer zurück. */
  const kurve = x => -1.05 * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(x) / 15)));
  const knoten = Array.from({ length: felder + 1 }, (_, k) => xt + k * pitch);
  const linie = [...[...knoten].reverse().map(x => -x), ...knoten];
  for (let i = 0; i < 6; i++) {
    const [y0, y1, z0] = [i * stufenHoch, (i + 1) * stufenHoch, -0.3 - i * tief];
    const vorn = d => linie.map(x => [x, z0 + kurve(x) + d]);
    loft(F, [[[...vorn(0), [xa, zh], [-xa, zh]], y0], [[...vorn(0), [xa, zh], [-xa, zh]], y1]], mauer, { capCol: kies });
    // Abdeckplatten aus Stein, dahinter ein Streifen Rasen
    loft(F, [[[...vorn(0.09), ...vorn(-0.34).reverse()], y1 - 0.09], [[...vorn(0.09), ...vorn(-0.34).reverse()], y1 + 0.03]], hell, { bottom: !lod });
    for (const s of [-1, 1]) for (let k = 0; k < felder; k++) {
      const [xl, xr] = [knoten[k], knoten[k + 1]].map(x => s * x).sort((p, q) => p - q);
      const [zl, zr] = [xl, xr].map(x => z0 + kurve(x));
      b.at((xl + xr) / 2, y0, (zl + zr) / 2, Math.atan2(zl - zr, xr - xl), () => {
        const xd = -s * 0.5; // Tür zur Mitte hin, Reben nach außen
        const [xw, wd, ww, h] = [-xd * 1.18, 1.16, 0.86, 1.16];
        // Nische mit zwei Gittertüren aus Holz
        F.rect(xd, 0.03, lod ? 0.05 : 0.02, wd, h, lod ? tuer : nische);
        if (lod) F.rect(xd, 0.13, 0.1, wd - 0.3, h - 0.26, nische);
        else {
          for (const q of [-1, 1]) {
            const m = xd + (q * wd) / 4;
            for (const [x, w] of [[m - wd / 4 + 0.05, 0.09], [m + wd / 4 - 0.05, 0.09], [m, 0.05]]) F.rect(x, 0.03, 0.045, w, h, tuer);
            for (const y of [0.03, h - 0.06]) F.rect(m, y, 0.05, wd / 2 - 0.02, 0.09, tuer);
          }
        }
        // Reben an der Mauer: drei krumme Stämme mit Zweigen, dazwischen etwas Laub
        if (lod) { F.rect(xw, 0.04, 0.05, ww, h, mix(rebe, mauer, 0.45)); return; }
        for (const q of [-1, 0, 1]) {
          const x = xw + q * 0.29;
          const w = 0.05 * (((i * 5 + k * 3 + q + 7) % 3) - 1);
          for (const [p, r, d] of [[[x, 0], [x + w, 0.6], 0.045], [[x + w, 0.6], [x - w, 1.2], 0.035]]) F.quad([p[0] - d / 2, p[1], 0.03], [p[0] + d / 2, p[1], 0.03], [r[0] + d / 2, r[1], 0.03], [r[0] - d / 2, r[1], 0.03], rebe);
          for (const [y, u] of [[0.45, q || 1], [0.85, -(q || 1)]]) b.xf([x + w * 0.5, y, 0.034], [0, 0, -u * 0.95], 1, () => F.tri([-0.015, 0, 0], [0.015, 0, 0], [0, 0.24, 0], rebe));
          b.xf([x + 0.08 * (q || 1), 0.55 + 0.17 * q, 0.04], [0, 0, 0.6], 1, () => F.rect(0, 0, 0, 0.13, 0.13, laub));
        }
      });
      // zu Kegeln geschnittene Eiben
      if (k % 2 === i % 2) {
        const x = s * (knoten[k] + pitch * 0.76);
        b.organisch(() => F.cyl(x, y0, z0 + kurve(x) + 0.52, 0.3, 0.02, 1.02, eibe, { seg: lod ? 4 : 6 }), HECKE);
      }
    }
    // die Treppe: in jeder Terrasse ein Lauf, unten breiter, an den Seiten geschwungene Wangen
    const n = lod ? 3 : 6;
    const zt = z0 + kurve(0);
    const breite = t => xt + (i ? 0.75 : 2.5) * (1 - t) ** 2;
    const lang = i ? 1.2 : 1.45;
    for (let j = 0; j < n; j++) F.box(0, y0, zt + ((n - j) * lang) / n / 2, 2 * breite((j + 0.5) / n), ((j + 1) * stufenHoch) / n, ((n - j) * lang) / n, stufe, { skip: 'kb' });
    for (const s of [-1, 1]) for (let j = 0; j < n; j++) {
      const [t0, t1] = [j / n, (j + 1) / n];
      const punkt = t => [s * (breite(t) + 0.05), y0 + t * stufenHoch + 0.1, zt + (1 - t) * lang];
      F.rod(punkt(t0), punkt(t1), 0.11, hell, { seg: 4, caps: j === 0 || j === n - 1 });
    }
  }
  // Links und rechts läuft der Hang als Wiese aus, am Ende jeder Terrasse steht eine geschnittene Hecke
  b.organisch(() => {
    const yt = 6 * stufenHoch - 0.12;
    const hang = (s, x, z) => [[s * (xa - 0.2), z], [s * (x - 0.9), z], [s * x, z - 0.9], [s * x, zh], [s * (xa - 0.2), zh]];
    for (const s of [-1, 1]) loft(F, [[hang(s, 23, 0.1), 0], [hang(s, 22.7, -1.5), yt * 0.3], [hang(s, 22.2, -4.1), yt * 0.62], [hang(s, 21.7, -6.8), yt * 0.88], [hang(s, 21.3, -8.6), yt]], rasen, { smooth: 0.5 });
  }, RINDE);
  b.dach(() => {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) F.box(s * (xa - 0.3), (i + 1) * stufenHoch, -0.3 - (i + 0.62) * tief, 0.5, 0.6, tief * 0.66, eibe, { skip: 'b' });
  });

  // ---------------------------------------------------------------- Das Schloss
  const yp = 6 * stufenHoch;
  const yb = yp + 0.24; // auf zwei Stufen
  const zf = -11.6; // Schauseite
  const a = 2.4; // Fensterachse
  const [rx, rz, zm] = [4.3, 2.6, -12.3]; // die Kuppel ist oval
  const oval = (d, n = 0) => (n ? Array.from({ length: n }, (_, i) => (i * TAU) / n) : [10, 30, 50, 74.4, 105, 140, 180, 220, 255, 285.6, 310, 330, 350].map(w => (w * TAU) / 360)).map(t => [(rx + d) * Math.sin(t), (rz + d) * Math.cos(t)]);
  const [yk, yg, yo] = [yb + 3.35, yb + 4.05, yb + 4.75]; // Unterkante und Oberkante des Gesimses, Oberkante der Brüstung
  const xe = 16.75; // Ende der geraden Schauseite
  const [xp, zp, rp] = [18.15, -14, 2.2]; // die runden Kabinette an beiden Enden
  // gelbe Wände
  F.box(0, yb, (zf + zh) / 2, 2 * xe, yk - yb, zf - zh, gelb, { skip: 'bt' });
  b.at(0, 0, zm, 0, () => loft(F, [[oval(0), yb], [oval(0), yk]], gelb, { top: false }));
  const rund = d => ngon(lod ? 8 : 16, rp + d, TAU / (lod ? 16 : 32));
  for (const s of [-1, 1]) b.at(s * xp, 0, zp, 0, () => loft(F, [[rund(0), yb], [rund(0), yk]], blass, { top: false }));
  // zwei Stufen davor
  for (const [d, h] of [[0.75, 0.12], [0.42, 0.24]]) {
    F.box(0, yp, (zf + d + zh) / 2, 2 * (xe + d * 0.5), h, zf + d - zh, stufe, { skip: 'bk' });
    b.at(0, 0, zm, 0, () => loft(F, [[oval(d + 0.02), yp], [oval(d + 0.02), yp + h + 0.004]], stufe));
    for (const s of [-1, 1]) b.at(s * xp, 0, zp, 0, () => loft(F, [[rund(d * 0.6), yp], [rund(d * 0.6), yp + h + 0.002]], stufe));
  }
  // Gebälk, Gesims mit grüner Kante und die Brüstung
  const band = (d, y0, y1, farbe, o = {}) => {
    F.box(0, y0, (zf + d + zh) / 2, 2 * xe + d, y1 - y0, zf + d - zh, farbe, { bottom: true, skip: 'k' });
    b.at(0, 0, zm, 0, () => loft(F, [[oval(d + 0.015), y0 - 0.004], [oval(d + 0.015), y1 + 0.004]], farbe, { bottom: true, ...o }));
    for (const s of [-1, 1]) b.at(s * xp, 0, zp, 0, () => loft(F, [[rund(d), y0 - 0.002], [rund(d), y1 + 0.002]], farbe, { bottom: true, ...o }));
  };
  band(0.1, yk, yk + 0.44, stein);
  band(0.3, yk + 0.44, yk + 0.62, hell);
  b.dach(() => band(0.36, yk + 0.62, yg, rinne));

  /** Fenstertür mit Bogen: heller Rahmen, weiße Sprossen, unten ein verziertes Brett. */
  const fenster = (x, w, h, licht) => {
    const n = lod ? 4 : 8;
    F.extrude(rahmen(x, yb, w, h, 0.13, n), 0, 0.09, stein, { caps: 'f', sides: !lod });
    G.extrude(arch(x, w, yb, h, n), 0.02, 0.045, glas, { caps: 'f', sides: false, licht });
    F.rect(x, yb, 0.06, w, 0.26, weiss);
    if (lod) return;
    for (const [q, d] of [[-0.25, 0.03], [0, 0.05], [0.25, 0.03]]) F.rect(x + q * w, yb + 0.2, 0.062, d, h - 0.2 - (q ? 0.13 * w : 0), weiss);
    for (const y of [0.66, 1.07, 1.48, 1.89, 2.3]) if (y < h - 0.3) F.rect(x, yb + y, 0.066, w, y === 1.48 ? 0.06 : 0.03, weiss);
    for (const s of [-1, 1]) F.rect(x + s * w * 0.48, yb + 0.2, 0.064, 0.05, h - 0.2 - w / 2, weiss);
    // Kämpfer am Rahmen
    for (const s of [-1, 1]) F.box(x + s * (w / 2 + 0.09), yb + h - w / 2 - 0.05, 0.08, 0.26, 0.1, 0.16, hell, { skip: 'k', bottom: true });
  };
  /** Bacchant: Er wächst aus einem schmalen Pfeiler und stemmt das Gebälk, der eine Arm über dem Kopf, der andere am Gewand. */
  const bacchant = (x, s) => {
    F.frust(x, yb, 0.11, 0.22, 0.22, 0.26, 0.22, 1.75, stein, { skip: 'kb' });
    if (lod) { F.frust(x, yb + 1.72, 0.17, 0.18, 0.18, 0.42, 0.3, 1.4, figur, { skip: 'kb' }); return; }
    F.frust(x, yb + 1.72, 0.16, 0.16, 0.16, 0.34, 0.3, 0.62, figur, { skip: 'k', bottom: true });
    F.frust(x, yb + 2.34, 0.18, 0.3, 0.26, 0.4, 0.26, 0.5, figur, { skip: 'kb' });
    F.ball(x + s * 0.04, yb + 3, 0.24, 0.14, figur, { ws: 5, hs: 4 });
    F.rod([x + s * 0.18, yb + 2.74, 0.22], [x + s * 0.3, yb + 3.06, 0.28], 0.065, figur, { seg: 3 });
    F.rod([x + s * 0.3, yb + 3.06, 0.28], [x + s * 0.04, yb + 3.26, 0.26], 0.06, figur, { seg: 3, caps: true });
    F.rod([x - s * 0.2, yb + 2.76, 0.2], [x + s * 0.02, yb + 2.3, 0.4], 0.065, figur, { seg: 3, caps: true });
    // das Laub hängt am Pfeiler herunter
    F.frust(x + s * 0.03, yb + 1.3, 0.24, 0.05, 0.05, 0.22, 0.12, 0.44, figur, { skip: 'kt' });
    F.box(x, yb, 0.13, 0.32, 0.16, 0.3, dunkel, { skip: 'kb' });
  };
  // die gerade Schauseite: je Seite fünf Achsen, dazwischen Paare von Bacchanten
  b.at(0, 0, zf, 0, () => {
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = s * (5.75 + i * a);
      fenster(x, 0.86, 2.86, b.brennt(x, 1));
      for (const q of [-1, 1]) bacchant(x + q * 0.8, q);
    }
  });
  // am Oval: drei Achsen, die Flächen stehen schräg
  const flaeche = (g, fn) => {
    const [p, q] = [g[0], g[1]].map(w => (w * TAU) / 360).map(t => [rx * Math.sin(t), zm + rz * Math.cos(t)]);
    b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(p[1] - q[1], q[0] - p[0]), () => fn(Math.hypot(q[0] - p[0], q[1] - p[1])));
  };
  flaeche([-10, 10], () => fenster(0, 1.05, 3.05, b.brennt(0, 1)));
  for (const s of [-1, 1]) {
    const f = (g, h, fn) => flaeche(s > 0 ? [g, h] : [-h, -g], fn);
    f(30, 50, () => fenster(0, 0.86, 2.95, b.brennt(s, 1)));
    f(10, 30, () => { for (const q of [-1, 1]) bacchant(q * 0.33, q); });
    f(50, 74.4, () => { for (const q of [-1, 1]) bacchant(q * 0.3, q); });
  }
  // die runden Kabinette: Fenster nach vorn und zur Seite, dazwischen ein Gehänge aus Stein
  for (const s of [-1, 1]) b.at(s * xp, 0, zp, 0, () => {
    const r = rp * Math.cos(TAU / (lod ? 16 : 32));
    for (const w of [0, 1]) b.at(0, 0, 0, (s * w * TAU) / 4, () => b.at(0, 0, r, 0, () => {
      fenster(0, 0.8, 2.75, b.brennt(s, w + 2));
      if (!lod) for (const q of [-1, 0, 1]) F.ball(q * 0.34, yb + 3.02 - Math.abs(q) * 0.13, 0.1, 0.17, figur, { ws: 6, hs: 4 });
    }));
    b.at(0, 0, 0, (s * TAU) / 8, () => b.at(0, 0, r, 0, () => {
      F.box(0, yb + 1.1, 0.05, 0.3, 1.9, 0.1, figur, { skip: 'k', bottom: true });
      if (!lod) for (const y of [1.4, 1.95, 2.45]) F.ball(0, yb + y, 0.12, 0.21, figur, { ws: 6, hs: 4 });
    }));
    // auf der Brüstung zwei Kinder aus Stein
    loft(F, [[rund(-0.06), yg], [rund(-0.06), yo]], stein, { top: false });
    loft(F, [[rund(0.04), yo - 0.12], [rund(0.04), yo]], dunkel, { bottom: true });
    for (const w of lod ? [0.4] : [0.1, 0.9]) b.at(0, 0, 0, (s * w * TAU) / 4, () => b.at(0, 0, rp - 0.3, 0, () => {
      F.frust(0, yo, 0, 0.34, 0.3, 0.22, 0.2, 0.42, figur, { skip: 'b' });
      if (!lod) { F.ball(0, yo + 0.54, 0, 0.13, figur, { ws: 6, hs: 4 }); F.rod([0.1, yo + 0.36, 0], [0.26, yo + 0.2, 0.08], 0.05, figur, { seg: 4, caps: true }); }
    }));
  });

  // Brüstung: über den Fenstern Säulchen, über den Bacchanten ein fester Block mit einer Vase
  const vase = (x, y, z) => (lod
    ? F.frust(x, y, z, 0.16, 0.16, 0.42, 0.42, 0.6, figur, { skip: 'b' })
    : F.lathe(x, y, z, [[0.17, 0], [0.08, 0.16], [0.28, 0.46], [0.16, 0.56], [0.02, 0.72]], figur, { seg: 6 }));
  b.at(0, 0, zf - 0.08, 0, () => {
    for (const s of [-1, 1]) {
      F.box((s * (4.1 + xe)) / 2, yg, -0.14, xe - 4.1, 0.14, 0.32, stein, { skip: 'b' });
      F.box((s * (4.1 + xe)) / 2, yo - 0.14, -0.14, xe - 4.05, 0.14, 0.4, dunkel, { bottom: true });
      for (let i = 0; i < 5; i++) {
        const x = s * (5.75 + i * a);
        const q = x + (s * a) / 2;
        F.box(i === 4 ? q - s * 0.28 : q, yg + 0.14, -0.14, i === 4 ? 0.7 : 1.1, yo - yg - 0.28, 0.32, stein, { skip: 'tb' });
        vase(i === 4 ? q - s * 0.28 : q, yo, -0.14);
        if (lod) F.rect(x, yg + 0.14, -0.16, a - 1.1, yo - yg - 0.28, mix(stein, dunkel, 0.5), { beide: true });
        else for (let k = -3; k <= 3; k++) F.box(x + k * 0.18, yg + 0.14, -0.14, 0.09, yo - yg - 0.28, 0.12, hell, { skip: 'tb' });
      }
      F.box(s * 4.63, yg + 0.14, -0.14, 0.96, yo - yg - 0.28, 0.32, stein, { skip: 'tb' });
    }
  });
  // flaches Dach aus Schiefer mit kleinen Schornsteinen
  b.dach(() => {
    F.box(0, yg - 0.02, (zf - 0.5 + zh) / 2, 2 * xe - 0.6, 0.1, zf - 0.5 - zh, schiefer, { skip: 'b' });
    F.frust(0, yg + 0.08, (zf - 0.9 + zh) / 2, 2 * xe - 1.4, zf - 0.9 - zh, 2 * xe - 6, 0.7, 1.45, schiefer, { skip: 'b' });
  });
  for (const x of [-12.2, -8.6, 8.6, 12.2]) F.box(x, yg + 0.9, -14.2, 0.6, 0.95, 0.44, stein, { skip: 'b' });

  // ---------------------------------------------------------------- Die Kuppel
  b.at(0, 0, zm, 0, () => {
    const ya = yb + 5; // Oberkante des Ringes
    loft(F, [[oval(-0.02), yg], [oval(-0.02), ya - 0.1]], stein, { top: false });
    loft(F, [[oval(0.08), ya - 0.12], [oval(0.08), ya]], dunkel, { bottom: true });
    const n = lod ? 12 : 24;
    const hoch = 2.55;
    const ring = t => oval(-0.35, n).map(([x, z]) => [x * Math.cos(t), z * Math.cos(t)]);
    b.dach(() => loft(F, (lod ? [0, 0.35, 0.75, 1.2] : [0, 0.22, 0.46, 0.72, 1, 1.28]).map(t => [ring(t), ya + Math.sin(t) * hoch]), kupfer, { smooth: 0.6 }));
    // zuoberst der Kranz aus Stein, eine kleine Galerie
    const yr = ya + hoch * 0.93;
    const kranz = d => ngon(lod ? 8 : 12, 1).map(([x, z]) => [x * (1.42 + d), z * (0.98 + d)]);
    loft(F, [[kranz(0), yr], [kranz(0), yr + 0.14]], stein);
    loft(F, [[kranz(0.05), yr + 0.46], [kranz(0.05), yr + 0.58]], stein, { bottom: true });
    if (lod) loft(F, [[kranz(-0.08), yr + 0.14], [kranz(-0.08), yr + 0.46]], dunkel, { top: false });
    else for (let i = 0; i < 24; i++) { const t = (i * TAU) / 24; F.box(1.36 * Math.sin(t), yr + 0.14, 0.92 * Math.cos(t), 0.11, 0.34, 0.11, stein, { skip: 'tb' }); }
    // ovale Fenster in dunklem Schnitzwerk, darauf ein Kind, dazwischen bauchige Vasen
    const auf = (w, fn) => { const t = (w * TAU) / 360; const [nx, nz] = [Math.sin(t) / rx, Math.cos(t) / rz]; b.at((rx - 0.3) * Math.sin(t), ya, (rz - 0.3) * Math.cos(t), Math.atan2(nx, nz), fn); };
    for (const w of lod ? [-48, 0, 48] : [-95, -48, 0, 48, 95]) auf(w, () => {
      F.extrude([[-0.5, 0], [0.5, 0], [0.42, 0.62], [0.5, 0.88], [0, 1.12], [-0.5, 0.88], [-0.42, 0.62]], -0.5, 0.02, figur, { caps: 'f' });
      b.xf([0, 0.55, 0.035], [0, 0, 0], [0.78, 1.1, 1], () => F.disc(0, 0, 0, 0.32, hell, { seg: lod ? 6 : 12 }));
      b.xf([0, 0.55, 0.055], [0, 0, 0], [0.78, 1.1, 1], () => G.disc(0, 0, 0, 0.25, glas, { seg: lod ? 6 : 12 }));
      F.frust(0, 1.08, -0.16, 0.34, 0.3, 0.22, 0.2, 0.36, figur, { skip: 'b' });
      if (lod) return;
      F.ball(0, 1.56, -0.16, 0.13, figur, { ws: 6, hs: 4 });
      for (const s of [-1, 1]) {
        F.rod([s * 0.1, 1.38, -0.12], [s * 0.3, 1.22, -0.04], 0.05, figur, { seg: 4, caps: true });
        F.ball(s * 0.5, 0.16, 0, 0.15, figur, { ws: 5, hs: 3 });
        F.ball(s * 0.5, 0.86, -0.02, 0.11, figur, { ws: 5, hs: 3 });
      }
      F.rect(0, 0.33, 0.07, 0.025, 0.46, weiss);
      for (const y of [0.42, 0.56, 0.7]) F.rect(0, y, 0.072, 0.36, 0.02, weiss);
    });
    for (const w of [-72, -24, 24, 72]) auf(w, () => (lod
      ? F.frust(0, 0, 0, 0.24, 0.24, 0.5, 0.5, 0.75, hell, { skip: 'b' })
      : F.lathe(0, 0, 0, [[0.18, 0], [0.09, 0.12], [0.28, 0.4], [0.16, 0.66], [0.19, 0.74], [0.02, 0.98]], hell, { seg: 7 })));
    // die Inschrift im Gebälk
    if (!lod) {
      const wort = 'SANS, SOUCI.';
      // sie steht auf den drei vorderen Flächen: E sind deren Ecken bei 10 und 30 Grad
      const E = [10, 30].map(w => (w * TAU) / 360).map(t => [(rx + 0.115) * Math.sin(t), (rz + 0.115) * Math.cos(t)]);
      const schraeg = (E[0][1] - E[1][1]) / (E[1][0] - E[0][0]);
      for (const [i, z] of [...wort].entries()) {
        const x = (i - 5.4) * 0.27;
        const neben = Math.max(0, Math.abs(x) - E[0][0]);
        const zz = E[0][1] - neben * schraeg;
        const yaw = neben ? Math.sign(x) * Math.atan(schraeg) : 0;
        b.at(x, yk + 0.1, zz, yaw, () => {
          for (const [x0, y0, x1, y1] of BUCHSTABEN[z] ?? []) {
            const [u, v] = [(x1 - x0) * 0.16, (y1 - y0) * 0.25];
            b.xf([(x0 - 0.5) * 0.16, y0 * 0.25, 0.012], [0, 0, -Math.atan2(u, v)], 1, () => F.rect(0, 0, 0, 0.042, Math.hypot(u, v) + 0.02, schiefer));
          }
        });
      }
    }
  });
});

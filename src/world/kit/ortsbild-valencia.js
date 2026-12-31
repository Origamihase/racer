// Die Plaza de la Virgen in Valencia, wie man sie hinter dem Turia-Brunnen sieht: links die rosa Basilika mit der blauen Kuppel,
// ein Brückengang, dahinter die Bogengänge der Kathedrale, ihr achteckiger Vierungsturm und rechts das Aposteltor mit der Rosette.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';

const VALENCIA = {
  rosa: mix(LACK.lachs, PUTZ.ocker[5], 0.5), creme: PUTZ.ocker[3], stein: mix(STEIN.hellsand, STEIN.sandstein, 0.45), sockel: mix(STEIN.kalk, STEIN.bruch, 0.3), ziegelwand: mix(BACKSTEINE.backstein[0], STEIN.hellsand, 0.62), fuellung: mix(BACKSTEINE.backstein[0], STEIN.hellsand, 0.8),
  kuppel: mix(LACK.kornblume, P.ink, 0.42), rippe: mix(LACK.himmel, FASSADE.weiss, 0.45), dachziegel: DECKE.moench, tor: mix(FASSADE.tanne, P.ink, 0.45), holz: mix(HOLZ.ochsenblut, HOLZ.dunkel, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), hell: mix(FASSADE.weiss, STEIN.hellsand, 0.2),
  kalk: mix(STEIN.kalk, FASSADE.kalk, 0.55), gotik: mix(STEIN.gelbsand, STEIN.sandstein, 0.2), gang: mix(STEIN.sandstein, STEIN.kalk, 0.45), dunkel: mix(STEIN.bruch, P.ink, 0.6), alabaster: mix(FASSADE.weiss, STEIN.kalk, 0.35), eisen: P.ink,
};

/** Vieleck auf einem Bogen: n Stücke von Winkel a0 bis a1 (0 zeigt nach vorn, positiv nach rechts). */
const bogenpunkte = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * r, Math.cos(a) * r]; });

export const plazaValencia = quader(klinker(bauwerk(46, 17, 26.4, b => {
  const { F, G, lod } = b;
  const { rosa, creme, stein, sockel, ziegelwand, kuppel, rippe, dachziegel, tor, holz, glas, hell, fuellung, kalk, gotik, gang, dunkel, alabaster, eisen } = VALENCIA;
  const n = lod ? 4 : 8;

  // ================================================================ Die Basilika
  b.at(-11.9, 0, -0.5, 0, () => {
    const [w, d, h] = [21.6, 15.6, 8.6];
    F.box(0, 0, -d / 2, w, h, d, rosa, { skip: 'tb' });
    // Gebälk mit Konsolen, darüber der Rand aus Ziegeln
    F.box(0, h, -d / 2, w + 0.3, 0.45, d + 0.3, stein, { bottom: true });
    F.box(0, h + 0.45, -d / 2, w + 0.16, 0.5, d + 0.16, stein, { skip: 'tb' });
    F.box(0, h + 0.95, -d / 2, w + 1.5, 0.34, d + 1.5, stein, { bottom: true });
    b.dach(() => loft(F, [[[[-w / 2 - 0.85, -d - 0.85], [w / 2 + 0.85, -d - 0.85], [w / 2 + 0.85, 0.85], [-w / 2 - 0.85, 0.85]], h + 1.3], [[[-w / 2 + 3, -d + 3], [w / 2 - 3, -d + 3], [w / 2 - 3, -3], [-w / 2 + 3, -3]], h + 2]], dachziegel, { bottom: true }));
    b.at(0, 0, 0, 0, () => b.sides(w, d, (breite, seite) => {
      if (seite === 'k') return;
      F.box(0, 0, 0.1, breite + 0.2, 1.05, 0.2, sockel, { skip: 'kb' });
      if (!lod) { const m = Math.round(breite / 0.62); for (let i = 0; i < m; i++) F.box(((i + 0.5) / m - 0.5) * (breite + 0.2), h + 0.6, 0.3, 0.24, 0.35, 0.44, stein, { skip: 'k', bottom: true }); }
      F.box(0, 5.02, 0.03, breite, 0.09, 0.06, creme, { skip: 'k', bottom: true });
      /** Pilaster in Creme mit Kapitell aus Stein. */
      const pilaster = x => {
        F.box(x, 1.05, 0.08, 0.95, h - 1.75, 0.16, creme, { skip: 'kb' });
        F.box(x, h - 0.7, 0.11, 1.05, 0.7, 0.22, stein, { skip: 'kb' });
        F.box(x, h - 0.14, 0.18, 1.3, 0.14, 0.36, stein, { skip: 'k', bottom: true });
      };
      /** Fenster oben mit Balkon, Rahmen aus Stein und gebrochenem Giebel. */
      const oben = (x, bw) => {
        F.box(x, 5.15, 0.1, bw, 3, 0.2, stein, { skip: 'k', bottom: true });
        for (const s of [-1, 1]) F.box(x + s * (bw / 2 - 0.2), 5.3, 0.16, 0.34, 2.5, 0.32, stein, { skip: 'k', bottom: true });
        F.box(x, 7.75, 0.2, bw + 0.35, 0.22, 0.4, stein, { skip: 'k', bottom: true });
        for (const s of [-1, 1]) F.extrude(s > 0 ? [[x + 0.45, 7.97], [x + bw / 2 + 0.15, 7.97], [x + 0.45, 8.42]] : [[x - 0.45, 7.97], [x - 0.45, 8.42], [x - bw / 2 - 0.15, 7.97]], 0.05, 0.38, stein, { caps: 'f' });
        F.box(x, 5.3, 0.205, 1.1, 1.75, 0.02, holz, { skip: 'kb' });
        G.rect(x, 5.42, 0.22, 0.84, 1.5, glas, { licht: b.brennt(x, 5.4) });
        F.extrude(arch(x, 1.3, 7.05, 0.5, n), 0.1, 0.3, stein, { caps: 'f' });
        // Balkon mit Gitter
        F.box(x, 5.16, 0.42, 1.5, 0.12, 0.6, stein, { skip: 'k', bottom: true });
        F.box(x, 5.86, 0.68, 1.5, 0.05, 0.05, eisen, { bottom: true });
        if (!lod) for (let i = 0; i < 9; i++) F.box(x + (i / 8 - 0.5) * 1.46, 5.28, 0.68, 0.03, 0.6, 0.03, eisen, { skip: 'tb' });
      };
      /** Hohes Portal mit zwei Säulen, Gebälk, gebrochenem Giebel und weißem Wappen. */
      const portal = x => {
        F.box(x, 0, 0.14, 3.9, 4.1, 0.28, stein, { skip: 'kb' });
        F.box(x, 0, 0.29, 1.75, 3.25, 0.03, tor, { skip: 'kb' });
        if (!lod) for (const q of [-0.44, 0.44]) for (let i = 0; i < 4; i++) F.box(x + q, 0.25 + i * 0.75, 0.31, 0.68, 0.6, 0.03, mix(tor, P.ink, 0.25), { skip: 'kb' });
        for (const s of [-1, 1]) {
          F.box(x + s * 1.5, 0, 0.5, 0.56, 1, 0.5, stein, { skip: 'kb' });
          F.cyl(x + s * 1.5, 1, 0.52, 0.2, 0.17, 2.5, stein, { seg: lod ? 6 : 9 });
          F.box(x + s * 1.5, 3.5, 0.52, 0.5, 0.18, 0.46, stein, { bottom: true });
        }
        F.box(x, 3.68, 0.42, 4.1, 0.42, 0.84, stein, { skip: 'k', bottom: true });
        F.box(x, 4.1, 0.46, 4.4, 0.16, 0.96, stein, { skip: 'k', bottom: true });
        for (const s of [-1, 1]) F.extrude(s > 0 ? [[x + 0.55, 4.26], [x + 2, 4.26], [x + 0.55, 4.86]] : [[x - 0.55, 4.26], [x - 0.55, 4.86], [x - 2, 4.26]], 0.1, 0.8, stein, { caps: 'f' });
        F.ball(x, 4.62, 0.5, 0.5, hell, { ws: lod ? 6 : 9, hs: lod ? 4 : 6, sz: 0.45, sy: 0.85 });
        if (!lod) for (const s of [-1, 1]) F.ball(x + s * 0.5, 4.42, 0.55, 0.22, hell, { ws: 6, hs: 4 });
      };
      if (seite !== 'f') {
        for (const x of [-breite / 2 + 0.6, -2.7, 2.7, breite / 2 - 0.6]) pilaster(x);
        for (const x of [-5.1, 0, 5.1]) oben(x, 2.1);
        portal(0);
        return;
      }
      // vorn vier Felder wie auf dem Platz: verschlossenes Portal, Portal, schmales Feld, Portal
      for (const x of [-10.2, -5.1, 1.75, 4.25, 10.2]) pilaster(x);
      F.box(-7.65, 0, 0.14, 2.5, 3.6, 0.28, stein, { skip: 'kb' });
      F.box(-7.65, 3.6, 0.22, 2.9, 0.2, 0.44, stein, { skip: 'k', bottom: true });
      F.extrude([[-9, 3.8], [-6.3, 3.8], [-6.6, 4.1], [-7.1, 4.3], [-7.3, 4.7], [-7.65, 4.85], [-8, 4.7], [-8.2, 4.3], [-8.7, 4.1]], 0.05, 0.35, stein, { caps: 'f' });
      G.rect(-7.65, 1.5, 0.29, 1.1, 0.95, glas);
      if (!lod) for (let i = 0; i < 5; i++) F.rect(-7.65 + (i / 4 - 0.5) * 1, 1.5, 0.3, 0.04, 0.95, eisen);
      oben(-7.65, 1.9);
      for (const x of [-1.65, 7.2]) { portal(x); oben(x, 2.7); }
      oben(3, 1.35);
      F.box(3, 1.7, 0.03, 1.05, 1.6, 0.06, hell, { skip: 'k', bottom: true }); // Tafel
      for (const x of [-4.05, 9.55]) { F.box(x - 0.1, 1.6, 0.05, 0.85, 1.35, 0.1, creme, { skip: 'k', bottom: true }); G.rect(x - 0.1, 1.8, 0.11, 0.45, 0.95, glas); }
    }));
    // die runde Trommel aus Backstein, die blaue Kuppel und die Laterne
    b.at(0.6, 0, -8.4, 0, () => {
      const m = lod ? 12 : 20;
      const kreis = r => bogenpunkte(r, 0, -2 * Math.PI, m).slice(0, m).map(([x, z]) => [x * 1.12, z]);
      loft(F, [[kreis(6.1), h + 1.2], [kreis(6.1), 13.4]], ziegelwand, { top: false });
      loft(F, [[kreis(6.2), 13.2], [kreis(6.35), 13.5], [kreis(6.7), 13.7], [kreis(6.7), 13.95], [kreis(5.2), 14.25]], stein, { bottom: true });
      rundum(b, 8, 6.1, i => {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const k = Math.hypot(Math.sin(a) * 1.12, Math.cos(a)); // die Trommel ist ein Oval
        b.at(0, 0, 6.1 * (k - 1) - 0.12, 0, () => {
          F.box(0, 10.9, 0.1, 1.5, 1.9, 0.3, stein, { skip: 'k', bottom: true });
          F.box(0, 12.75, 0.2, 1.8, 0.2, 0.5, stein, { skip: 'k', bottom: true });
          G.rect(0, 11.2, 0.26, 0.8, 1.2, glas);
        });
      }, Math.PI / 8);
      const schale = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 1.28; return [4.95 * Math.cos(t), 14.15 + 3.5 * Math.sin(t)]; });
      b.dach(() => loft(F, schale.map(([r, y]) => [kreis(r), y]), kuppel, { top: false }));
      if (!lod) for (let i = 0; i < m; i += 2) for (let j = 0; j < n; j++) { const [[r0, y0], [r1, y1]] = [schale[j], schale[j + 1]]; const a = (-2 * Math.PI * i) / m; F.rod([Math.sin(a) * r0 * 1.12, y0, Math.cos(a) * r0], [Math.sin(a) * r1 * 1.12, y1, Math.cos(a) * r1], 0.05, rippe, { seg: 4 }); }
      const rund = r => bogenpunkte(r, 0, -2 * Math.PI, 8).slice(0, 8);
      loft(F, [[rund(1.75), 17.2], [rund(1.55), 17.8], [rund(1.2), 17.95], [rund(1.2), 20.6]], ziegelwand, { top: false });
      rundum(b, 8, 1.2 * FLACH, () => F.extrude(arch(0, 0.5, 18.2, 2, lod ? 3 : 6), 0.01, 0.05, hell, { caps: 'f', sides: false }), Math.PI / 8);
      rundum(b, 8, 1.2, () => F.cyl(0, 17.9, 0.05, 0.13, 0.11, 2.6, stein, { seg: 5 }));
      loft(F, [[rund(1.3), 20.4], [rund(1.65), 20.7], [rund(1.65), 20.9], [rund(1.35), 21]], stein, { bottom: true });
      b.dach(() => loft(F, [[rund(1.4), 20.95], [rund(1.15), 21.7], [rund(0.6), 22.3], [rund(0.12), 22.6]], kuppel, { bottom: true }));
      F.ball(0, 22.75, 0, 0.2, stein, { ws: 6, hs: 5 });
      F.box(0, 22.85, 0, 0.08, 1.2, 0.08, eisen, { bottom: true });
      F.box(0, 23.5, 0, 0.6, 0.08, 0.08, eisen, { bottom: true });
    });
  });

  // ================================================================ Der Brückengang zwischen Basilika und Kathedrale
  b.at(0.6, 0, -6.4, 0, () => {
    nischenwand(b, 3.8, 0, 6.2, [0], 2.9, 5.2, 1.8, gang, false, lod ? 'f' : 'fb');
    F.box(0, 6.2, -0.9, 3.8, 1.7, 1.8, gang, { skip: 'tb' });
    F.box(0, 6.1, -0.9, 3.8, 0.18, 2.1, stein, { bottom: true });
    F.box(0, 7.9, -0.9, 3.8, 0.22, 2.2, stein, { bottom: true });
    b.dach(() => loft(F, [[[[-1.9, -2.1], [1.9, -2.1], [1.9, 0.3], [-1.9, 0.3]], 8.1], [[[-1.9, -1], [1.9, -1], [1.9, -0.8], [-1.9, -0.8]], 8.8]], dachziegel, { bottom: true }));
    for (const x of [-1, 0, 1]) { F.box(x, 6.4, 0.05, 0.75, 1.2, 0.1, stein, { skip: 'k', bottom: true }); G.rect(x, 6.55, 0.11, 0.5, 0.9, glas); }
  });

  // ================================================================ Die Bogengänge der Kathedrale: drei Stockwerke im Viertelkreis
  b.at(9.3, 0, -9.2, 0, () => {
    const R = 7.5;
    const [a0, a1, k] = [-1.72, 0.3, 7];
    const schritt = (a1 - a0) / k;
    const flach = R * Math.cos(schritt / 2);
    const sehne = 2 * R * Math.sin(schritt / 2);
    // der Kern dahinter, dunkel, damit die Bögen tief wirken; oben ist er der Boden des obersten Gangs
    loft(F, [[[...bogenpunkte(R - 1.3, a1, a0, k), [0, -1]].map(([x, z]) => [x, z]), 0], [[...bogenpunkte(R - 1.3, a1, a0, k), [0, -1]], 8]], dunkel);
    F.cyl(-0.4, 8, -0.6, 3.4, 3.4, 3.2, gang, { seg: lod ? 8 : 14 });
    for (let i = 0; i < k; i++) b.at(0, 0, 0, a0 + (i + 0.5) * schritt, () => b.at(0, 0, flach, 0, () => {
      // unten zugemauerte Bögen mit kleinen Fenstern
      F.box(0, 0, -0.4, sehne, 4.1, 0.8, gang, { skip: 'tb' });
      if (i < k - 1) {
        if (!lod) { const [aus, inn] = [arch(0, sehne - 0.3, 0, 3.55, n), arch(0, sehne - 0.62, 0, 3.4, n)]; F.extrude([...aus.slice(1), aus[0], ...[...inn.slice(1), inn[0]].reverse()], 0, 0.1, stein, { caps: 'f' }); }
        F.extrude(arch(0, sehne - 0.62, 0, 3.4, n), 0.005, 0.02, fuellung, { caps: 'f', sides: false });
      }
      F.box(0, 1.9, 0.05, 0.75, 0.95, 0.1, stein, { skip: 'k', bottom: true });
      G.rect(0, 2, 0.11, 0.55, 0.75, glas);
      F.box(0, 4.1, -0.2, sehne + 0.34, 0.16, 1, stein, { bottom: true });
      F.box(0, 4.26, -0.12, sehne + 0.5, 0.2, 1.24, stein, { bottom: true });
      // Mitte: ein Bogen je Feld, dazwischen flache Pfeiler
      nischenwand(b, sehne, 4.46, 7.5, [0], sehne - 0.85, 2.45, 0.7, gang);
      F.box(0, 4.5, 0, sehne - 0.85, 0.06, 0.05, eisen, { bottom: true });
      F.box(0, 5.2, -0.1, sehne - 0.85, 0.05, 0.05, eisen, { bottom: true });
      if (!lod) for (let j = 0; j < 7; j++) F.box(((j + 0.5) / 7 - 0.5) * (sehne - 0.9), 4.5, -0.1, 0.03, 0.7, 0.03, eisen, { skip: 'tb' });
      F.box(sehne / 2, 4.46, 0.06, 0.4, 3, 0.2, stein, { skip: 'kb' });
      F.box(0, 7.5, -0.2, sehne + 0.34, 0.16, 1, stein, { bottom: true });
      F.box(0, 7.66, -0.12, sehne + 0.5, 0.22, 1.24, stein, { bottom: true });
      F.box(0, 7.88, 0.1, sehne + 0.1, 0.4, 0.25, stein, { skip: 'b' });
      // oben je zwei schlanke Bögen, durch die der Himmel scheint
      nischenwand(b, sehne, 7.88, 11.1, [-sehne / 4, sehne / 4], sehne / 2 - 0.3, 2.8, 0.45, gang, false, lod ? 'f' : 'fb');
      F.box(sehne / 2, 8.2, 0.05, 0.3, 2.9, 0.16, stein, { skip: 'kb' });
      F.box(0, 11.1, -0.2, sehne + 0.16, 0.22, 0.7, stein, { bottom: true });
      F.box(0, 11.32, -0.18, sehne + 0.34, 0.24, 0.94, stein, { bottom: true });
    }));
  });

  // ================================================================ Das Querhaus mit dem Aposteltor
  b.at(16.9, 0, -0.9, 0, () => {
    const [w, h] = [12, 15.6];
    F.box(0, 0, -6.6, w, h, 13.2, kalk, { skip: 'tb' });
    F.box(0, h, -6.6, w - 0.4, 0.14, 12.8, kalk, { skip: 'b' });
    F.box(4.9, h, -1.2, 1.9, 0.55, 2.2, kalk, { skip: 'b' });
    F.box(-4.9, h, -1.2, 1.9, 0.4, 2.2, kalk, { skip: 'b' });
    // das Feld zwischen den Strebepfeilern steht etwas vor und ist wärmer im Ton
    F.box(0, 0, 0.12, 8.8, h - 0.6, 0.24, gotik, { skip: 'kb' });
    F.box(0, h - 0.6, 0.2, 7, 0.28, 0.5, sockel, { skip: 'k', bottom: true });
    b.at(0, 0, 0.24, 0, () => {
      for (const s of [-1, 1]) {
        // Strebepfeiler in Stufen mit Fialen
        F.box(s * 3.75, 0, 0.32, 0.95, 5.2, 0.64, gotik, { skip: 'kb' });
        F.frust(s * 3.75, 5.2, 0.3, 1.1, 0.7, 0.7, 0.44, 0.35, sockel, { skip: 'kb' });
        F.box(s * 3.7, 5.5, 0.22, 0.66, 3, 0.44, gotik, { skip: 'kb' });
        F.frust(s * 3.7, 8.5, 0.24, 0.84, 0.56, 0.5, 0.3, 0.3, sockel, { skip: 'kb' });
        F.box(s * 3.65, 8.8, 0.17, 0.5, 1.2, 0.34, gotik, { skip: 'kb' });
        F.box(s * 3.35, 9.4, 0.14, 0.55, h - 8.9, 0.28, gotik, { skip: 'kb' });
        F.box(s * 3.35, 12.6, 0.2, 0.75, 0.2, 0.4, sockel, { skip: 'k', bottom: true });
        // Apostel in den Gewänden und an den Pfeilern
        for (const [x, z] of [[1.62, 0.12], [2.12, 0.24], [2.62, 0.36], [3.75, 0.72]]) {
          F.box(s * x, 0, z - 0.1, 0.34, 1.7, 0.3, gotik, { skip: 'kb' });
          F.frust(s * x, 1.75, z + 0.06, 0.34, 0.24, 0.26, 0.2, 0.95, stein, { bottom: true });
          if (lod) continue;
          F.ball(s * x, 2.86, z + 0.08, 0.12, stein, { ws: 5, hs: 4 });
          F.frust(s * x, 3.05, z + 0.04, 0.3, 0.28, 0.4, 0.36, 0.3, stein, { bottom: true });
        }
      }
      // das Tor: gestaffelte Spitzbögen, Relief im Bogenfeld, zwei Flügel
      const spitz = (br, y, hh) => arch(0, br, y, hh, lod ? 4 : 8, true);
      const stufen = lod ? [[6, 7.35, 0.42], [3, 5.65, 0.13]] : [[6, 7.35, 0.42], [5.2, 6.95, 0.34], [4.4, 6.5, 0.26], [3.7, 6.1, 0.18], [3, 5.65, 0.13]];
      stufen.forEach(([br, hh, z], i) => {
        const [aus, inn] = [spitz(br, 3.2, hh - 3.2), spitz(br - (lod ? 2.6 : 0.62), 3.2, hh - 3.2 - (lod ? 1.5 : 0.42))];
        F.extrude([...aus.slice(1), aus[0], ...[...inn.slice(1), inn[0]].reverse()], 0, z, i % 2 ? stein : gotik, { caps: 'f' });
      });
      F.extrude(spitz(2.5, 3.5, 2.1), 0.02, 0.06, dunkel, { caps: 'f', sides: false });
      F.box(0, 3.28, 0.12, 2.7, 0.24, 0.24, gotik, { skip: 'k', bottom: true });
      if (!lod) for (const [x, hh] of [[-0.85, 0.75], [-0.5, 0.95], [0, 1.4], [0.5, 0.95], [0.85, 0.75]]) { F.frust(x, 3.54, 0.12, 0.26, 0.14, 0.18, 0.12, hh * 0.8, stein, { bottom: true }); F.ball(x, 3.54 + hh * 0.92, 0.14, 0.1, stein, { ws: 5, hs: 4 }); }
      F.box(0, 0, 0.05, 2.5, 3.28, 0.1, holz, { skip: 'kb' });
      F.box(0, 0, 0.11, 0.07, 3.28, 0.03, eisen, { skip: 'kb' });
      if (!lod) for (let i = 0; i < 5; i++) F.box(0, 0.45 + i * 0.6, 0.104, 2.4, 0.06, 0.03, mix(holz, P.ink, 0.4), { skip: 'k', bottom: true });
      // der Wimperg über dem Tor
      for (const s of [-1, 1]) {
        const p = [[s * 3.1, 5.25], [s * 3.1, 5.6], [0, 9.75], [0, 9.2]];
        F.extrude(s > 0 ? p : p.reverse(), 0, 0.5, stein, { caps: 'f' });
        if (!lod) for (let i = 1; i < 6; i++) F.ball(s * 3.1 * (1 - i / 6), 5.7 + (4.15 * i) / 6, 0.36, 0.13, stein, { ws: 5, hs: 4 });
        const q = [[s * 2.8, 11.6], [s * 2.8, 11.9], [0, 15.75], [0, 15.25]];
        F.extrude(s > 0 ? q : q.reverse(), 0, 0.36, stein, { caps: 'f' });
        if (!lod) for (let i = 1; i < 6; i++) F.ball(s * 2.8 * (1 - i / 6), 12 + (3.85 * i) / 6, 0.26, 0.11, stein, { ws: 5, hs: 4 });
      }
      F.disc(0, 8.05, 0.015, 0.5, dunkel, { seg: lod ? 6 : 12 });
      F.cyl(0, 9.6, 0.25, 0.14, 0.02, 0.6, stein, { seg: 4 });
      F.cyl(0, 15.6, 0.2, 0.12, 0.02, 0.5, stein, { seg: 4 });
      // die Galerie: Figuren unter Spitzbögen
      F.box(0, 9.35, 0.22, 6.5, 0.22, 0.44, sockel, { skip: 'k', bottom: true });
      F.box(0, 7.1, 0.1, 6.5, 0.14, 0.2, stein, { skip: 'k', bottom: true });
      for (const s of [-1, 1]) for (const x of [1.35, 1.85, 2.35, 2.85]) {
        if (x < 1.8 && lod) continue;
        F.extrude(arch(s * x, 0.4, x < 1.8 ? 8.1 : 7.26, x < 1.8 ? 1.15 : 1.95, lod ? 3 : 5, true), 0.01, 0.03, dunkel, { caps: 'f', sides: false });
        if (!lod && x > 1.8) F.frust(s * x, 7.26, 0.09, 0.22, 0.12, 0.15, 0.1, 1.05, stein, { bottom: true });
      }
      // die Rosette mit dem sechszackigen Stern
      b.at(0, 11.55, 0, 0, () => {
        const m = lod ? 12 : 24;
        const ring = (r0, r1, z, farbe) => { const [a, i] = [bogenpunkte(r1, 0, -2 * Math.PI, m), bogenpunkte(r0, 0, -2 * Math.PI, m)]; F.extrude([...a, ...i.reverse()], 0, z, farbe, { caps: 'f', sides: !lod }); };
        G.disc(0, 0, 0.03, 2.02, glas, { seg: m });
        ring(2, 2.32, 0.3, stein);
        ring(2.32, 2.6, 0.18, gotik);
        const stab = (p, q, r = 0.06) => F.rod([...p, 0.08], [...q, 0.08], r, stein, { seg: 4 });
        const auf = (r, g) => [Math.sin(g) * r, Math.cos(g) * r];
        for (const drehung of [0, Math.PI]) for (let i = 0; i < 3; i++) stab(auf(2, drehung + (i * 2 * Math.PI) / 3), auf(2, drehung + ((i + 1) * 2 * Math.PI) / 3), lod ? 0.09 : 0.07);
        if (lod) return;
        for (let i = 0; i < 12; i++) { const g = (i * Math.PI) / 6; stab(auf(0.22, g), auf(0.92, g), 0.045); stab(auf(0.92, g), auf(0.92, g + Math.PI / 6), 0.05); }
        for (let i = 0; i < 6; i++) { const g = (i * Math.PI) / 3 + Math.PI / 6; b.at(...auf(1.62, g), 0, 0, () => { const kl = bogenpunkte(0.3, 0, 2 * Math.PI, 6); for (let j = 0; j < 6; j++) stab(kl[j], kl[j + 1], 0.04); }); }
        F.ball(0, 0, 0.08, 0.24, stein, { ws: 8, hs: 5, sz: 0.5 });
      });
    });
    // das Treppentürmchen an der Ecke zum Bogengang
    b.at(-w / 2 - 0.35, 0, -2.6, 0, () => {
      loft(F, [[achteck(1.15), 7.8], [achteck(1.15), 14.6]], kalk, { top: false });
      loft(F, [[achteck(1.3), 14.5], [achteck(1.3), 14.75], [achteck(0.95), 15], [achteck(0.08), 18.4]], sockel, { bottom: true });
      if (!lod) rundum(b, 8, 0, i => { for (const t of [0.2, 0.45, 0.7]) F.ball(0, 15 + 3.4 * t, 0.97 * (1 - t), 0.13, sockel, { ws: 4, hs: 3 }); return i; }, Math.PI / 8);
    });
  });

  // ================================================================ Der achteckige Vierungsturm
  b.at(12.2, 0, -12.2, 0, () => {
    const r = 4.3;
    loft(F, [[achteck(r), 12], [achteck(r), 24]], kalk, { top: false });
    loft(F, [[achteck(r + 0.1), 23.8], [achteck(r + 0.25), 24], [achteck(r + 0.25), 24.3], [achteck(r - 0.3), 24.35]], sockel, { bottom: true });
    loft(F, [[achteck(r + 0.02), 18.6], [achteck(r + 0.2), 18.8], [achteck(r + 0.2), 19], [achteck(r + 0.02), 19.15]], sockel, { bottom: true });
    rundum(b, 8, r, () => F.box(0, 11.98, 0.02, 0.5, 12.02, 0.4, gotik, { skip: 'tb' }), Math.PI / 8);
    rundum(b, 8, r * FLACH, i => {
      if (i > 2 && i < 6) return;
      for (const [y, hh] of [[14.4, 3.9], [19.3, 4.2]]) {
        const [aus, inn] = [arch(0, 2.5, y, hh, n, true), arch(0, 2.1, y, hh - 0.35, n, true)];
        F.extrude([...aus.slice(1), aus[0], ...[...inn.slice(1), inn[0]].reverse()], 0, 0.2, gotik, { caps: 'f' });
        F.extrude(inn, 0.01, 0.04, alabaster, { caps: 'f', sides: false });
        for (const x of lod ? [0] : [-0.52, 0, 0.52]) F.box(x, y, 0.06, 0.09, hh * (x ? 0.6 : 0.66), 0.08, gotik, { skip: 'k', bottom: true });
        F.box(0, y + hh * 0.3, 0.06, 2.05, 0.08, 0.07, gotik, { skip: 'k', bottom: true });
        if (lod) continue;
        for (const [x, q] of [[-0.45, 0.62], [0.45, 0.62], [0, 0.78]]) { const kl = bogenpunkte(0.27, 0, 2 * Math.PI, 6); for (let j = 0; j < 6; j++) F.rod([x + kl[j][0], y + hh * q + kl[j][1], 0.07], [x + kl[j + 1][0], y + hh * q + kl[j + 1][1], 0.07], 0.04, gotik, { seg: 4 }); }
        F.box(0, y + hh * 0.52, 0.06, 1.9, 0.08, 0.07, gotik, { skip: 'k', bottom: true });
      }
    });
    F.rod([1, 24.3, 1], [1, 26.4, 1], 0.03, eisen, { seg: 4 });
  });
}), VALENCIA.ziegelwand, VALENCIA.fuellung), VALENCIA.kalk, VALENCIA.gang);

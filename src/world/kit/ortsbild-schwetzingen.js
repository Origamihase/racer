// Schwetzingen, das Schloss von der Gartenseite, wie man es über das Becken des Arionbrunnens hinweg sieht: in der Mitte der
// orange verputzte Hauptbau mit der grünen Uhr, daneben zwei Türme mit geschweiften Hauben, links der kleine grüne Pavillon.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz.
import { BLUMEN, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, loft, outward } from './wahrzeichen-formen.js';
import { simszug } from './ortsbild-funchal.js';
import { klappe } from './ortsbild-riedlingen.js';

const FARBE = {
  putz: mix(PUTZ.ocker[1], BLUMEN.orange, 0.26), rueck: mix(PUTZ.ocker[1], BLUMEN.orange, 0.2), stein: mix(FASSADE.creme, FASSADE.sandstein, 0.25), fuge: mix(FASSADE.sandstein, FASSADE.beton, 0.35),
  laden: mix(FASSADE.nebel, FASSADE.creme, 0.6), spalt: mix(FASSADE.kiesel, FASSADE.beton, 0.55), holz: P.frame, glas: mix(P.glassDark, FASSADE.anthrazit, 0.5), tief: mix(P.ink, FASSADE.stahl, 0.25),
  haube: mix(DECKE.schiefer, DECKE.anthrazit, 0.4), dach: mix(DECKE.pech, DECKE.anthrazit, 0.35), fluegel: mix(DECKE.anthrazit, P.ink, 0.25), leiste: mix(DECKE.zinn, FASSADE.zink, 0.35), rot: mix(LACK.weinrot, LACK.lachs, 0.4),
  zifferblatt: mix(LACK.tanne, P.fir, 0.55), gold: P.gold, spitze: mix(DECKE.kupfer, LACK.tanne, 0.55), eisen: mix(FASSADE.stahl, P.ink, 0.35), schwarz: P.ink,
  gruen: mix(P.fir, FASSADE.tanne, 0.55), gruenhell: mix(P.fir, LACK.salbei, 0.5), brett: mix(HOLZ.schwarz, P.ink, 0.5),
};
const S = 0.74;
const TAU = Math.PI * 2;
const FLACH = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

// ---- Maße: Türme, Hauptbau und Flügel ------------------------------------------------------------------------------------------------
const [TX, TB, TT] = [17.3, 4.6, 9.4]; // Türme: Mitte, halbe Breite, Tiefe
const [MZ, ML, HB, HZ] = [-5.2, TX - TB, 17, -20.4]; // Hauptbau: Vorderwand, halbe Breite zwischen den Türmen und dahinter, Rückwand
const TRAUFE = 15.65;
const [AUSSEN, FZ, FH] = [31.2, -7.5, -20.2]; // Flügel: Ende, Vorder- und Rückwand
const REIHEN = [0.45, 4.5, 8.75, 12.35]; // Unterkanten der vier Fensterreihen
const FH0 = 2.4; // Höhe eines Fensters

// ---- Fenster --------------------------------------------------------------------------------------------------------------------------
/** Sprossen: nx Felder breit, ny Felder hoch. */
function sprossen(b, x, y, w, h, nx, ny, z, farbe) {
  if (b.lod) return;
  for (let i = 1; i < nx; i++) b.F.rect(x + (i / nx - 0.5) * w, y, z, 0.06, h, farbe);
  for (let i = 1; i < ny; i++) b.F.rect(x, y + (h * i) / ny - 0.03, z, w, 0.06, farbe);
}
/** Ein Fenster im hellen Rahmen unter seinem Gesims. art: 'zu' geschlossene Läden, 'auf' offene Läden, 'gitter' vergittert (nur unten). */
function fenster(b, x, y, art) {
  const { F, G, lod } = b;
  const { stein, laden, spalt, holz, glas } = FARBE;
  F.box(x, y, 0.03, 1.84, FH0 + 0.3, 0.1, stein, { skip: 'kb' });
  F.box(x, y - 0.13, 0.06, 1.96, 0.13, 0.18, stein, VORN);
  F.box(x, y + FH0 + 0.3, 0.12, 2.3, 0.17, 0.28, stein, VORN);
  const [w, h, u] = [1.42, FH0 - 0.2, y + 0.1];
  if (art === 'zu') {
    F.rect(x, u, 0.095, w, h, laden);
    if (lod) return;
    F.rect(x, u, 0.108, 0.05, h, spalt);
    for (const s of [-1, 1]) for (const q of [0.04, 0.36, 0.68]) for (const k of [0, h * 0.28]) F.rect(x + s * w * 0.25, u + h * q + k - 0.02, 0.108, w * 0.36, 0.035, spalt);
    return;
  }
  G.rect(x, u, 0.095, w, h, glas, { licht: b.brennt(x, y) });
  if (art === 'gitter') { sprossen(b, x, u, w, h, 5, 6, 0.112, holz); return; }
  sprossen(b, x, u, w, h, 2, 4, 0.112, holz);
  if (!lod) for (const s of [-1, 1]) F.rect(x + s * (w / 2 - 0.05), u, 0.11, 0.1, h, holz);
  for (const s of [-1, 1]) klappe(b, x + s * 1.31, y + 0.02, 0.74, FH0 + 0.02, laden);
}

// ---- Die beiden Türme ---------------------------------------------------------------------------------------------------------------
const quadrat = h => [[-h, h], [h, h], [h, -h], [-h, -h]];
const HAUBE = [[4.92, 0], [4.5, 0.42], [4.24, 0.8], [4.08, 1.2], [3.94, 1.8], [3.62, 2.5], [3.1, 3.2], [2.2, 3.9], [0.95, 4.5], [0.5, 4.66]];
/** Eiserne Stange mit einem Kreuz, wie sie auf jeder Spitze steht. */
function kreuz(b, x, y, z, h) {
  if (b.lod) return;
  b.F.rod([x, y, z], [x, y + h, z], 0.045, FARBE.eisen, { seg: 4, caps: true });
  b.F.rod([x - 0.9, y + h * 0.55, z], [x + 0.9, y + h * 0.55, z], 0.035, FARBE.eisen, { seg: 4, caps: true });
}
function turm(b, s) {
  const { F, lod } = b;
  const { putz, rueck, stein, fuge, haube, rot, leiste } = FARBE;
  b.at(s * TX, 0, -TT / 2, 0, () => {
    for (const [a, m, w] of [[0, TT / 2, 2 * TB], [Math.PI / 2, TB, TT], [-Math.PI / 2, TB, TT], [Math.PI, TT / 2, 2 * TB]]) b.at(Math.sin(a) * m, 0, Math.cos(a) * m, a, () => {
      F.rect(0, 0, 0, w, TRAUFE - 0.3, a > 3 ? rueck : putz);
      if (a > 3) return;
      if (a) { for (const y of REIHEN) fenster(b, -Math.sign(a) * 0.3, y, y < 1 ? 'gitter' : 'zu'); return; }
      REIHEN.forEach((y, i) => fenster(b, 0, y, i ? 'zu' : 'gitter'));
      // helle Streifen aus Stein an beiden Kanten, mit Fugen
      for (const q of [-1, 1]) {
        F.box(q * (TB - 0.4), 0, 0.03, 0.84, TRAUFE - 0.4, 0.1, stein, { skip: 'kbt' });
        if (!lod) for (let y = 0.62; y < TRAUFE - 0.6; y += 0.62) F.rect(q * (TB - 0.4), y, 0.09, 0.8, 0.045, fuge);
      }
    });
    // Gesims unter der Haube, die Haube selbst und auf ihrer Spitze ein kleiner Schornstein
    const ring = [[-TB, TT / 2, -1, 1, 0], [TB, TT / 2, 1, 1, 0], [TB, -TT / 2, 1, -1, 0], [-TB, -TT / 2, -1, -1, 0], [-TB, TT / 2, -1, 1, 0]];
    simszug(b, ring, [[0, TRAUFE - 0.62], [0.1, TRAUFE - 0.55], [0.14, TRAUFE - 0.32], [0.3, TRAUFE - 0.2], [0.34, TRAUFE - 0.04]], stein);
    b.dach(() => {
      loft(F, HAUBE.filter((_, i) => !lod || i % 2 === 0 || i === HAUBE.length - 1).map(([h, y]) => [quadrat(h).map(([x, z]) => [x, z * (TT / 2 + 0.32) / 4.92]), TRAUFE - 0.06 + y]), haube, { bottom: true });
      if (!lod) for (const [x, z] of quadrat(1)) for (let i = 0; i + 1 < HAUBE.length; i++) { const p = ([h, y]) => [x * h, TRAUFE - 0.06 + y, z * h * (TT / 2 + 0.32) / 4.92]; F.rod(p(HAUBE[i]), p(HAUBE[i + 1]), 0.05, leiste, { seg: 4 }); }
      F.box(0, TRAUFE + 4.4, 0, 1.3, 0.34, 1.3, rot, { skip: 'b' });
      F.box(0, TRAUFE + 4.7, 0, 1.02, 1.25, 1.02, stein, { skip: 'b' });
      F.box(0, TRAUFE + 5.95, 0, 1.36, 0.2, 1.36, rot, { bottom: true });
    });
    kreuz(b, 0, TRAUFE + 6.1, 0, 3);
  });
}

// ---- Der Hauptbau ---------------------------------------------------------------------------------------------------------------------
const ACHSEN = [-10.3, -6.4, -2.6, 2.3, 6.3, 10.3];
const OFFEN = [1, 1, 0, 1, 0, 1]; // welche Läden in den beiden mittleren Reihen offen stehen
const [KNICK, FIRST, ZF] = [18, 19.85, -12.8];
function portal(b, x) {
  const { F, G, lod } = b;
  const { stein, fuge, dach, tief, glas } = FARBE;
  const n = lod ? 5 : 11;
  F.extrude([[x - 2.2, 0], [x + 2.2, 0], [x + 2.2, 3.9], [x - 2.2, 3.9]], 0, 0.34, stein, { caps: 'f', holes: [arch(x, 2.4, 0, 3, n)] });
  F.extrude(arch(x, 2.4, 0, 3, n), 0.03, 0.045, tief, FLACH);
  G.extrude(arch(x, 1.9, 0.1, 2.6, n), 0.045, 0.06, glas, { ...FLACH, licht: true });
  for (const s of [-1, 1]) {
    F.box(x + s * 1.78, 0, 0.36, 0.72, 0.42, 0.5, stein, { skip: 'kb' });
    F.box(x + s * 1.78, 0.42, 0.36, 0.56, 2.86, 0.32, stein, { skip: 'kbt' });
    F.box(x + s * 1.78, 3.28, 0.36, 0.72, 0.2, 0.5, stein, VORN);
  }
  F.box(x, 3.88, 0.34, 4.7, 0.2, 0.78, stein, VORN);
  if (!lod) { F.rect(x, 3.58, 0.352, 2.6, 0.05, fuge); F.box(x, 2.92, 0.37, 0.42, 0.62, 0.22, stein, VORN); }
  // darüber ein flaches Dach aus Schiefer
  b.dach(() => F.extrude(outward([[x - 2.5, 4.07], [x + 2.5, 4.07], [x + 2.2, 4.42], [x - 2.2, 4.42]]), 0, 0.82, dach, { caps: 'f', bottom: true }));
}
/** Die Uhr im Dach: ein heller Rahmen mit runder Kappe, das grüne Zifferblatt trägt goldene Ziffern. */
function uhr(b) {
  const { F, lod } = b;
  const { stein, putz, zifferblatt, gold } = FARBE;
  const n = lod ? 6 : 12;
  const kappe = (w, u, r) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [w * Math.cos(a), u + r * Math.sin(a)]; });
  b.at(0, 0, MZ, 0, () => {
    F.extrude([[-1.6, TRAUFE - 0.3], [1.6, TRAUFE - 0.3], ...kappe(1.6, 18.72, 1.12)], -4.6, 0.2, stein, { bottom: true });
    F.box(0, 18.62, 0.24, 3.5, 0.17, 0.26, stein, VORN);
    F.extrude(kappe(1.22, 18.86, 0.74), 0.2, 0.215, putz, FLACH);
    const scheibe = (r, z, farbe) => F.extrude(Array.from({ length: lod ? 14 : 30 }, (_, k) => { const a = (k / (lod ? 14 : 30)) * TAU; return [r * Math.cos(a), 17.12 + r * Math.sin(a)]; }), 0.18, z, farbe, { caps: 'f' });
    scheibe(1.44, 0.24, gold);
    scheibe(1.38, 0.255, zifferblatt);
    if (lod) return;
    scheibe(0.84, 0.27, gold);
    scheibe(0.79, 0.285, zifferblatt);
    scheibe(0.26, 0.3, gold);
    for (let k = 0; k < 12; k++) b.xf([0, 17.12, 0.27], [0, 0, (-k * Math.PI) / 6], 1, () => { F.rect(0, 0.95, 0, k % 3 ? 0.1 : 0.2, 0.32, gold); if (k % 3 === 0) F.rect(0, 0.36, 0.03, 0.07, 0.3, gold); });
    for (const [a, l, z] of [[-1.95, 0.74, 0.315], [-2.6, 1.08, 0.33]]) b.xf([0, 17.12, z], [0, 0, a], 1, () => F.rect(0, -0.16, 0, 0.085, l + 0.16, gold));
  });
}
/** Glockentürmchen auf dem Dach: vier Pfosten, eine kleine geschweifte Haube, eine Spitze aus Kupfer und eine goldene Kugel. */
function tuermchen(b, x, z) {
  const { F, lod } = b;
  const { haube, spitze, gold, tief } = FARBE;
  const ring = (h, y) => [chamfer(2 * h, 2 * h, h * 0.42), y];
  b.at(x, 0, z, 0, () => {
    b.dach(() => {
      F.box(0, 16.6, 0, 2, 3.5, 2, haube, { skip: 'b' });
      if (lod) F.box(0, 20.1, 0, 1.5, 1.35, 1.5, tief, { skip: 'bt' });
      else for (const p of [-1, 1]) for (const q of [-1, 1]) F.box(p * 0.76, 20.1, q * 0.76, 0.34, 1.35, 0.34, haube, { skip: 'bt' });
      loft(F, [ring(1.2, 21.4), ring(1.28, 21.62), ring(0.96, 22), ring(0.86, 22.3), ring(0.94, 22.75), ring(0.8, 23.25), ring(0.42, 23.65), ring(0.16, 23.9)], haube, { bottom: true });
      F.lathe(0, 23.8, 0, [[0.19, 0], [0.06, 1.6]], spitze, { seg: lod ? 4 : 7 });
    });
    if (!lod) for (const a of [0, 1, 2, 3]) b.at(0, 0, 0, (a * Math.PI) / 2, () => F.extrude([[-0.6, 21.45], [-0.6, 20.98], ...Array.from({ length: 7 }, (_, i) => { const w = Math.PI - (i / 6) * Math.PI; return [0.59 * Math.cos(w), 20.98 + 0.4 * Math.sin(w)]; }), [0.6, 20.98], [0.6, 21.45]].reverse(), 0.62, 0.9, haube, { caps: 'fb', bottom: true }));
    F.ball(0, 25.5, 0, 0.24, gold, { ws: lod ? 6 : 9, hs: lod ? 4 : 7 });
    kreuz(b, 0, 25.6, 0, 2.6);
  });
}
function hauptbau(b) {
  const { F, lod } = b;
  const { putz, rueck, stein, dach, leiste, eisen, schwarz, gold, glas, holz } = FARBE;
  b.at(0, 0, MZ, 0, () => {
    F.rect(0, 0, 0, 2 * ML, TRAUFE - 0.3, putz);
    REIHEN.forEach((y, r) => ACHSEN.forEach((x, i) => { if (r || i !== 3) fenster(b, x, y, r === 0 ? 'gitter' : r < 3 && OFFEN[i] ? 'auf' : 'zu'); }));
    portal(b, ACHSEN[3]);
    simszug(b, [[-ML, 0, 0, 1, 0], [ML, 0, 0, 1, 0]], [[0, TRAUFE - 0.6], [0.1, TRAUFE - 0.52], [0.14, TRAUFE - 0.3], [0.3, TRAUFE - 0.18], [0.34, TRAUFE - 0.02]], stein);
    if (!lod) for (const s of [-1, 1]) F.rod([s * (ML - 0.3), 0.1, 0.14], [s * (ML - 0.3), TRAUFE - 0.5, 0.14], 0.07, eisen, { seg: 5 });
  });
  // hinter den Türmen ist der Bau breiter
  for (const s of [-1, 1]) b.at(s * HB, 0, (HZ - TT) / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, -HZ - TT + 0.4, TRAUFE, putz));
  b.at(0, 0, HZ, Math.PI, () => F.rect(0, 0, 0, 2 * HB, TRAUFE, rueck));
  // das Dach: unten steil, über dem Knick flach
  const linie = [[HB + 0.35, MZ + 0.36, TRAUFE - 0.04], [HB - 1.3, MZ - 0.9, KNICK], [HB - 1.42, MZ - 1.02, KNICK + 0.12], [HB - 4.3, ZF + 0.05, FIRST]];
  b.dach(() => {
    for (let i = 0; i + 1 < linie.length; i++) {
      const [[x0, z0, y0], [x1, z1, y1]] = [linie[i], linie[i + 1]];
      const h = z => 2 * ZF - z; // dieselbe Linie an der Rückseite
      const farbe = i === 1 ? leiste : dach;
      F.quad([-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1], farbe);
      F.quad([x0, y0, h(z0)], [-x0, y0, h(z0)], [-x1, y1, h(z1)], [x1, y1, h(z1)], farbe);
      for (const s of [-1, 1]) { const p = [[s * x0, y0, z0], [s * x0, y0, h(z0)], [s * x1, y1, h(z1)], [s * x1, y1, z1]]; F.poly(s > 0 ? p : p.reverse(), farbe); }
    }
    F.quad([-HB + 4.3, FIRST, ZF + 0.05], [HB - 4.3, FIRST, ZF + 0.05], [HB - 4.3, FIRST, ZF - 0.05], [-HB + 4.3, FIRST, ZF - 0.05], dach);
    // zwei Schornsteine auf dem First
    for (const x of [-7.4, 7.5]) { F.box(x, 19, ZF, 1.35, 1.35, 0.9, stein, { skip: 'b' }); F.box(x, 20.35, ZF, 1.5, 0.14, 1.05, FARBE.rot, { bottom: true }); }
  });
  // zwei kleine helle Luken im steilen Dach
  for (const x of [-6.5, 6.4]) b.at(x, 0, MZ + 0.12, 0, () => {
    F.extrude([[-0.44, 16.5], [0.44, 16.5], [0.44, 17.5], [0, 17.85], [-0.44, 17.5]], -1.1, 0, stein, { bottom: true });
    b.G.rect(0, 16.72, 0.015, 0.54, 0.66, glas);
    if (!lod) { F.rect(0, 16.72, 0.03, 0.06, 0.66, holz); F.rect(0, 17.02, 0.03, 0.54, 0.06, holz); }
  });
  uhr(b);
  // die Plattform auf dem First mit ihrem Geländer, dahinter der Mast mit der Fahne in Schwarz und Gold
  b.at(1.9, 0, ZF, 0, () => {
    b.dach(() => F.box(0, 19.3, 0, 4.1, 0.9, 2.2, dach, { skip: 'b' }));
    if (!lod) {
      for (const y of [20.75, 21.25]) for (const z of [-1, 1]) F.rod([-2, y, z], [2, y, z], 0.035, eisen, { seg: 4, caps: true });
      for (const x of [-2, -1, 0, 1, 2]) for (const z of [-1, 1]) F.rod([x, 20.15, z], [x, 21.25, z], 0.035, eisen, { seg: 4 });
      for (const x of [-2, 2]) for (const y of [20.75, 21.25]) F.rod([x, y, -1], [x, y, 1], 0.035, eisen, { seg: 4 });
    }
    F.rod([0, 20.1, 0], [0, 28.2, 0], 0.07, stein, { seg: lod ? 4 : 6, caps: true });
    const welle = [[0.07, 0], [0.5, 0.14], [1, 0.02], [1.5, 0.16]];
    for (let i = 0; i + 1 < welle.length; i++) for (const [o, u, farbe] of [[28, 27.2, schwarz], [27.2, 26.4, gold]]) {
      const [[x0, z0], [x1, z1]] = [welle[i], welle[i + 1]];
      const [d0, d1] = [x0 * 0.35, x1 * 0.35];
      const p = [[x0, u - d0, z0], [x1, u - d1, z1], [x1, o - d1, z1], [x0, o - d0, z0]];
      F.poly(p, farbe);
      F.poly([...p].reverse().map(([x, y, z]) => [x, y, z - 0.02]), farbe);
    }
  });
  for (const s of [-1, 1]) tuermchen(b, s * 12.9, -15.6);
}

// ---- Die niedrigen Flügel und der grüne Pavillon ----------------------------------------------------------------------------------------
const [FT, FK, FF] = [7.3, 10.2, 13.1]; // Traufe, Knick und First der Flügel
/** Schlichtes Fenster der Flügel. */
function fluegelfenster(b, x, y, h) {
  b.F.box(x, y - 0.15, 0.03, 1.42, h + 0.3, 0.1, FARBE.stein, VORN);
  b.G.rect(x, y, 0.095, 1.08, h, FARBE.glas, { licht: b.brennt(x, y) });
  sprossen(b, x, y, 1.08, h, 2, 4, 0.112, FARBE.holz);
}
/** Dreieckige Luke im flachen Dach. */
function luke(b, x, y, z) {
  b.dach(() => b.F.extrude([[x - 0.8, y], [x + 0.8, y], [x, y + 0.62]], z - 1.4, z + 0.12, FARBE.fluegel, { bottom: true }));
  b.F.tri([x - 0.52, y + 0.07, z + 0.135], [x + 0.52, y + 0.07, z + 0.135], [x, y + 0.48, z + 0.135], FARBE.putz);
}
function fluegel(b, s) {
  const { F, lod } = b;
  const { putz, rueck, stein, fluegel: farbe, leiste, holz, glas } = FARBE;
  const [m, br] = [(HB + AUSSEN) / 2, AUSSEN - HB];
  const x = v => s * (TX + TB + v); // Abstand vom Turm
  b.at(s * m, 0, FZ, 0, () => F.rect(0, 0, 0, br, FT - 0.2, putz));
  b.at(s * m, 0, FH, Math.PI, () => F.rect(0, 0, 0, br, FT, rueck));
  b.at(0, 0, FZ, 0, () => {
    for (const v of s > 0 ? [1.85, 4.4, 6.9] : [7.4]) { fluegelfenster(b, x(v), 4.6, 1.75); fluegelfenster(b, x(v), 0.62, 1.9); }
  });
  // das Ende des Flügels trägt dieselben Fenster
  b.at(s * AUSSEN, 0, (FZ + FH) / 2, (s * Math.PI) / 2, () => {
    F.rect(0, 0, 0, FZ - FH, FT - 0.2, putz);
    for (const v of [-4.2, -1.4, 1.4, 4.2]) { fluegelfenster(b, v, 4.6, 1.75); fluegelfenster(b, v, 0.62, 1.9); }
  });
  const zug = [[HB, FZ, 0, 1, 0], [AUSSEN, FZ, 1, 1, 0], [AUSSEN, FH, 1, 0, 0]].map(([q, z, nx, nz, dy]) => [s * q, z, s * nx, nz, dy]);
  if (s < 0) zug.reverse();
  simszug(b, zug, [[0, FT - 0.42], [0.14, FT - 0.34], [0.32, FT - 0.16], [0.34, FT - 0.02]], stein);
  // Dach mit Knick, am Ende abgewalmt
  const zm = (FZ + FH) / 2;
  const linie = [[AUSSEN + 0.36, FZ + 0.36, FT - 0.04], [AUSSEN - 1.05, FZ - 1.05, FK], [AUSSEN - 1.12, FZ - 1.12, FK + 0.1], [AUSSEN - 5.4, zm + 0.04, FF]];
  b.dach(() => {
    for (let i = 0; i + 1 < linie.length; i++) {
      const [[x0, z0, y0], [x1, z1, y1]] = [linie[i], linie[i + 1]];
      const h = z => 2 * zm - z;
      const f = i === 1 ? leiste : farbe;
      const flaechen = [
        [[HB, y0, z0], [x0, y0, z0], [x1, y1, z1], [HB, y1, z1]],
        [[x0, y0, z0], [x0, y0, h(z0)], [x1, y1, h(z1)], [x1, y1, z1]],
        [[x0, y0, h(z0)], [HB, y0, h(z0)], [HB, y1, h(z1)], [x1, y1, h(z1)]],
      ];
      for (const p of flaechen) { const q = p.map(([a, y, z]) => [s * a, y, z]); F.poly(s > 0 ? q : q.reverse(), f); }
    }
  });
  // helle Gauben mit einem kleinen dunklen Giebel
  for (const v of s > 0 ? [1.45, 4.75, 7.85] : [6.75]) b.at(x(v), 0, FZ - 0.35, 0, () => {
    F.box(0, 8.25, -0.6, 1.12, 1.3, 1.2, stein, { skip: 'kbt' });
    b.G.rect(0, 8.42, 0.015, 0.84, 0.94, glas, { licht: b.brennt(v, 8) });
    sprossen(b, 0, 8.42, 0.84, 0.94, 2, 3, 0.03, holz);
    b.dach(() => F.extrude([[-0.76, 9.5], [0.76, 9.5], [0.76, 9.6], [0, 9.98], [-0.76, 9.6]], -1.6, 0.16, farbe, { bottom: true }));
  });
  if (!lod) for (const v of s > 0 ? [6.6] : [1.5, 7.3]) luke(b, x(v), 11.2, FZ - 3.2);
}
/** Der kleine Pavillon aus grünen Brettern, sein Dach steigt wie ein Zelt. */
function pavillon(b) {
  const { F, lod } = b;
  const { gruen, gruenhell, brett, dach, leiste } = FARBE;
  const [q, t] = [2.7, 7.3];
  b.at(-(TX + TB + 2.96), 0, -4.62, 0, () => {
    for (const a of [0, 1, 2, 3]) b.at(0, 0, 0, (a * Math.PI) / 2, () => b.at(0, 0, q, 0, () => {
      F.rect(0, 0, 0, 2 * q, t, gruen);
      if (a === 2) return;
      // unten eine dunkle Tür zwischen zwei Gittern, oben ein Fenster mit geschlossenem Laden
      F.rect(0, 0, 0.02, 1.35, 2.95, brett);
      for (const s of [-1, 1]) {
        F.box(s * (q - 0.13), 0, 0.03, 0.3, t - 0.1, 0.1, gruenhell, { skip: 'kbt' });
        F.box(s * 0.83, 0, 0.03, 0.26, 3, 0.1, gruenhell, { skip: 'kbt' });
        F.rect(s * 1.68, 0.75, 0.02, 1.1, 2.2, brett);
        if (!lod) for (let i = 0; i < 5; i++) { F.rect(s * 1.68 - 0.44 + i * 0.22, 0.75, 0.035, 0.04, 2.2, gruenhell); F.rect(s * 1.68, 1 + i * 0.42, 0.035, 1.1, 0.04, gruenhell); }
      }
      F.box(0, 3, 0.05, 2 * q, 0.4, 0.14, gruenhell, { skip: 'klr', bottom: true });
      F.box(0, 4.3, 0.03, 1.6, 2.3, 0.1, gruenhell, VORN);
      F.rect(0, 4.4, 0.085, 0.06, 2.1, brett);
      if (!lod) { for (let y = 4.55; y < 6.4; y += 0.24) for (const s of [-1, 1]) F.rect(s * 0.37, y, 0.085, 0.56, 0.05, brett); for (let y = 3.75; y < 7; y += 0.36) for (const s of [-1, 1]) F.rect(s * 1.68, y, 0.012, 1.7, 0.035, brett); }
    }));
    const zelt = [[2.98, 0], [2.52, 0.26], [1.8, 0.95], [1.2, 1.85], [0.74, 2.8], [0.36, 3.7], [0.12, 4.3]];
    b.dach(() => {
      loft(F, [[quadrat(2.98), t - 0.02], ...zelt.filter((_, i) => !lod || i % 2 === 0).map(([h, y]) => [quadrat(h), t + 0.1 + y])], dach, { bottom: true });
      F.lathe(0, t + 4.3, 0, [[0.14, 0], [0.07, 0.5]], leiste, { seg: 5 });
      F.ball(0, t + 4.86, 0, 0.16, leiste, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    });
  });
}

export const schlossSchwetzingen = bauwerk(46.6, 15.6, 21.6, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  hauptbau(b);
  for (const s of [-1, 1]) { turm(b, s); fluegel(b, s); }
  pavillon(b);
}));

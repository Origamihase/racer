// Bauwerke, die auf ihren Berg oder ans Wasser gehören: Godesburg, Sparrenburg, der Tetraeder auf der Halde in Bottrop und das
// Marine-Ehrenmal in Laboe. Bis zum 30.12.2026 standen sie als Türme und Bögen zu ebener Erde (#672). Vorbilder: plan/ORTE.md.
import { BACKSTEINE, DECKE, FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bruchstein, davorFrei, klinker, teil } from './ortsbild-bau.js';
import { berg, busch, fels, hanggrund, krone, teilung, zufall } from './ortsbild-fels.js';

const { sin, cos, PI, max, floor, ceil } = Math;

/** Runder Turm: Profil [Radius, Höhe] außen, oben eine Brüstung mit Wehrplatte dahinter. */
function rundturm(b, [x, y, z], profil, ton) {
  const [r, h] = profil.at(-1);
  b.F.lathe(x, y, z, [...profil, [r - 0.45, h], [r - 0.45, h - 0.7], [0.02, h - 0.7]], ton, { seg: b.lod ? 10 : 20 });
}
/** Fahne am Mast auf dem Turm: Farben von oben nach unten. */
function fahne(b, [x, y, z], h, farben) {
  b.F.rod([x, y, z], [x, y + h, z], 0.09, P.steel, { seg: 5, caps: true });
  farben.forEach((c, i) => b.F.box(x + 1, y + h - 0.2 - (i + 1) * 1.3 / farben.length, z, 1.8, 1.3 / farben.length, 0.05, c, { bottom: true }));
}
/** Fensterschlitz in der Rundung eines Turms, a: Winkel um den Turm, 0 schaut nach vorn. */
const schlitz = (b, [x, y, z], r, a, w, h) => b.at(x + sin(a) * r, y, z + cos(a) * r, a, () => b.F.box(0, 0, 0.02, w, h, 0.16, P.ink, { bottom: true }));
/** Boden unter den Bäumen, in jedem Feld ein anderes Grün. */
const waldboden = (b, i, j) => hanggrund(b, [P.grass[1], P.grass[2], fels.moos][floor(zufall(i, j) * 2.99)]);
/** Wald am Hang: n Kronen, aber keine, wo frei(x, z) gilt. */
function wald(b, hoehe, n, w, [z0, z1], frei) {
  for (let i = 0; i < n; i++) {
    // (Reihen quer am Hang, darin versetzt: So bleibt nirgends ein kahler Streifen stehen)
    const reihen = 5;
    const x = (((floor(i / reihen) + 0.5 * (i % 2) + 0.45 * zufall(i, 1)) / ceil(n / reihen)) - 0.5) * w;
    const z = z0 + (z1 - z0) * (i % reihen + 0.6 * zufall(i, 9)) / (reihen - 0.4);
    if (frei(x, z)) continue;
    const r = 1.15 + 0.95 * zufall(i, 6);
    krone(b, x, hoehe(x, z) + r * 0.35, z, r);
  }
}

// ==== Godesburg ===========================================================================================================================
const tuff = mix(STEIN.bruch, FASSADE.schiefer, 0.35);
const tuffhell = mix(STEIN.bruch, STEIN.grauwacke, 0.6);
export const godesburg = Object.assign(davorFrei(bruchstein(teil(38, 15.6, 36, b => {
  const { F, G, lod } = b;
  const h = 15;
  const hoehe = berg(b, {
    w: 38, tief: 15, vorn: -0.4, h, rauh: lod ? 0.4 : 0.8,
    kamm: [[-1, 0], [-0.86, 0.4], [-0.66, 0.78], [-0.42, 1], [0.5, 1], [0.7, 0.86], [0.86, 0.46], [1, 0]],
    hang: [[0, 0], [0.1, 0.24], [0.28, 0.68], [0.42, 0.98], [0.48, 1], [0.86, 1], [1, 0]],
    us: teilung(lod ? 9 : 16, -1), vs: lod ? [0, 0.14, 0.42, 0.86, 1] : [0, 0.08, 0.18, 0.28, 0.42, 0.6, 0.86, 1],
    farbe: (steil, y, i, j) => waldboden(b, i, j),
  });
  // Der Bergfried: unten dicker, dann ein Kranz und darüber etwas schlanker, oben noch ein Kranz
  const [x, z, r] = [-5.2, -9.9, 3.75];
  const oben = 15.6;
  rundturm(b, [x, h - 1.4, z], [[r + 0.25, 0], [r + 0.12, 6.9], [r + 0.42, 7], [r + 0.42, 7.5], [r - 0.05, 7.6], [r - 0.2, oben], [r + 0.12, oben + 0.1], [r + 0.12, oben + 1.4]], tuff);
  // (jeder Schlitz auf dem Umfang seiner Höhe: Unten ist der Turm dicker, dort steckte einer ganz in der Wand)
  for (const [a, y, q] of [[0.5, 9.6, -0.16], [-0.35, 3.4, 0.11], [1.5, 11.4, -0.19]]) schlitz(b, [x, h - 1.4 + y, z], r + q, a, 0.7, 1.5);
  fahne(b, [x, h + oben - 0.8, z], 5.6, [P.red, P.gold]);
  // Das flache Gebäude neben dem Turm: Glas unter einem weit auskragenden Dach
  F.box(5.6, h - 1, -10, 12.6, 1.5, 5, tuffhell);
  G.box(5.6, h + 0.5, -10, 12, 1.5, 4.4, mix(P.petrol, FASSADE.blech, 0.35), { skip: 'tb' });
  if (!lod) for (let i = 0; i < 7; i++) F.box(0.2 + i * 1.8, h + 0.5, -7.76, 0.16, 1.5, 0.12, FASSADE.kiesel);
  F.box(5.2, h + 2, -9.8, 14.6, 0.42, 6.6, FASSADE.kiesel, { bottom: true });
  // Dahinter die ausgebrochene Mauer des Palas, links ein Rest der Ringmauer
  F.extrude([[7, h - 1], [15.6, h - 1], [15.5, h + 4.4], [13.9, h + 4.7], [13.8, h + 5.6], [11.6, h + 5.2], [11.3, h + 6.1], [10.3, h + 6.2], [10.2, h + 7.3], [9.2, h + 7.4], [9.1, h + 6.5], [8, h + 6.6], [7.9, h + 7.5], [7, h + 7.4]], -13.4, -12.6, tuffhell);
  F.extrude([[-13.6, h - 3], [-9.6, h - 3], [-9.7, h + 1.8], [-11, h + 2.2], [-11.7, h + 1.3], [-12.8, h + 0.9]], -10.4, -9.6, tuffhell);
  wald(b, hoehe, lod ? 26 : 74, 33, [-1.6, -8], (u, v) => v < -6.4 && u > -9.6 && u < 12);
  for (const [u, g] of [[-14.2, 1.7], [-12, 1.5], [14.4, 1.8], [16, 1.4]]) krone(b, u, hoehe(u, -9.5) + g * 0.5, -9.5, g);
}), tuff, tuffhell)), { laub: true });

// ==== Sparrenburg =========================================================================================================================
const kalkstein = mix(STEIN.kalk, STEIN.grauwacke, 0.42);
const kalkhell = mix(STEIN.kalk, FASSADE.travertin, 0.5);
const bastei = mix(STEIN.kalk, STEIN.bruch, 0.55);
export const sparrenburg = Object.assign(davorFrei(bruchstein(teil(44, 16.6, 37, b => {
  const { F, lod } = b;
  const h = 11;
  const hoehe = berg(b, {
    w: 44, tief: 16, vorn: -0.4, h, rauh: lod ? 0.4 : 0.8,
    kamm: [[-1, 0], [-0.88, 0.42], [-0.7, 0.82], [-0.5, 1], [0.66, 1], [0.84, 0.6], [1, 0]],
    hang: [[0, 0], [0.12, 0.2], [0.3, 0.62], [0.42, 0.96], [0.48, 1], [0.88, 1], [1, 0]],
    us: teilung(lod ? 9 : 16, -1), vs: lod ? [0, 0.14, 0.44, 0.88, 1] : [0, 0.08, 0.18, 0.3, 0.44, 0.62, 0.88, 1],
    farbe: (steil, y, i, j) => waldboden(b, i, j),
  });
  // Die Bastion springt mit ihrer Spitze nach vorn, ihre Mauern stehen schräg
  const kante = [[1.6, -8.4], [6.4, -3.1], [15.4, -5.4], [17.6, -11.6]];
  const [mx, mz] = [9.6, -9.4];
  const ecke = ([x, z], y) => { const k = 1 + 0.16 * (1 - y / 12); return [mx + (x - mx) * k, y, mz + (z - mz) * k]; };
  for (let i = 0; i + 1 < kante.length; i++) {
    const [p, q] = [kante[i], kante[i + 1]];
    F.quad(ecke(p, 0), ecke(q, 0), ecke(q, 11), ecke(p, 11), bastei);
    F.quad(ecke(p, 11), ecke(q, 11), ecke(q, 12), ecke(p, 12), kalkstein);
    const innen = ([x, z], y) => { const [a, , c] = ecke([x, z], 12); return [a + (mx - a) * 0.08, y, c + (mz - c) * 0.08]; };
    F.quad(ecke(p, 12), ecke(q, 12), innen(q, 12), innen(p, 12), kalkhell);
    F.quad(innen(q, 0), innen(p, 0), innen(p, 12), innen(q, 12), kalkstein);
  }
  // Der Bergfried: unten ein breiter Fuß im Efeu, darüber der helle Schaft, oben Zinnen
  const [x, z, r] = [-7.4, -10.4, 2.9];
  const [fuss, schaft] = [6.6, 13.2];
  rundturm(b, [x, h - 1, z], [[r + 1.25, 0], [r + 1.1, fuss], [r + 0.02, fuss + 0.4], [r - 0.12, fuss + schaft], [r + 0.22, fuss + schaft + 0.5], [r + 0.22, fuss + schaft + 1.5]], kalkhell);
  const n = lod ? 10 : 16;
  for (let i = 0; i < n; i++) b.at(x, h + fuss + schaft + 0.48, z, i * 2 * PI / n, () => F.box(0, 0, r, 2 * PI * r / n * 0.55, 0.75, 0.42, kalkhell));
  for (const [a, y] of [[0.3, 4], [-0.4, 7.4], [0.35, 10.6], [1.5, 5.4], [1.45, 9.6]]) schlitz(b, [x, h - 1 + fuss + y, z], r - 0.09, a, 0.42, 1.1);
  for (let i = 0; i < (lod ? 9 : 20); i++) {
    const a = -1.7 + 3.5 * (i % 5 + 0.8 * zufall(i, 4)) / 5;
    busch(b, x + sin(a) * (r + 0.7), h - 0.4 + (fuss + 0.6) * (floor(i / 5) + 0.7 * zufall(i, 8)) / (lod ? 2 : 4), z + cos(a) * (r + 0.7), 1.15 + 0.4 * zufall(i, 2));
  }
  fahne(b, [x, h + fuss + schaft - 0.3, z], 5.4, [P.red, P.chalk, P.red]);
  // Palas mit rotem Walmdach, dahinter das Türmchen und der lange Flügel
  const bau = (cx, cz, w, d, hoch, dach) => {
    F.box(cx, h - 1, cz, w, hoch + 1, d, kalkstein, { skip: 'b' });
    b.dach(() => F.frust(cx, h + hoch, cz, w + 0.7, d + 0.7, max(0.15, w - d), 0.15, dach, DECKE.hellrot, { bottom: true }));
  };
  bau(-0.4, -10.2, 6, 6, 7.4, 3.2);
  bau(4.6, -11.6, 3, 3, 8.2, 1.9);
  bau(10.6, -11.9, 9.6, 5, 5.2, 2.7);
  if (!lod) {
    b.at(-0.4, 0, -7.2, 0, () => {
      for (const u of [-1.6, 0, 1.6]) b.win(u, h + 5.2, 0.7, 1.1, { frame: kalkhell, cross: 1 });
      for (const u of [-1.2, 1.3]) b.win(u, h + 1.6, 0.8, 1.2, { frame: kalkhell, cross: 1 });
    });
  }
  for (let i = 0; i < 5; i++) b.F.box(7.2 + i * 1.75, h + 3.1, -9.36, 0.75, 1.1, 0.06, P.ink);
  wald(b, hoehe, lod ? 26 : 70, 38, [-1.8, -8.6], (u, v) => (u > -1 && u < 19.5 && v < -1) || (v < -7 && u > -13 && u < 4));
  for (const [u, v, g] of [[-15.6, -10, 2], [-13.2, -11, 1.7], [18.4, -10.5, 1.8], [2.6, -1.9, 1.5], [16.6, -2.6, 1.6]]) krone(b, u, hoehe(u, v) + g * 0.6, v, g);
}), kalkstein, kalkhell, bastei)), { laub: true });

// ==== Tetraeder auf der Halde Beckstraße ==================================================================================================
const schotter = mix(FASSADE.kiesel, STEIN.grauwacke, 0.55);
export const tetraederHalde = Object.assign(davorFrei(teil(42, 20.6, 29, b => {
  const { F, lod } = b;
  const h = 8;
  const hoehe = berg(b, {
    w: 42, tief: 20, vorn: -0.4, h, rauh: lod ? 0.2 : 0.4,
    kamm: [[-1, 0], [-0.86, 0.5], [-0.8, 0.54], [-0.66, 0.98], [-0.6, 1], [0.6, 1], [0.66, 0.98], [0.8, 0.54], [0.86, 0.5], [1, 0]],
    hang: [[0, 0], [0.1, 0.5], [0.15, 0.54], [0.25, 0.98], [0.29, 1], [0.88, 1], [1, 0]],
    us: lod ? [-1, -0.83, -0.63, -0.2, 0.2, 0.63, 0.83, 1] : [-1, -0.92, -0.86, -0.8, -0.72, -0.63, -0.4, -0.2, 0, 0.2, 0.4, 0.63, 0.72, 0.8, 0.86, 0.92, 1],
    vs: lod ? [0, 0.12, 0.27, 0.6, 0.88, 1] : [0, 0.05, 0.1, 0.15, 0.2, 0.27, 0.5, 0.7, 0.88, 1],
    farbe: (steil, y, i, j) => (y > 0.9 * h && steil < 0.2 ? schotter : waldboden(b, i, j)),
  });
  // Das große Tetraeder auf vier Pfeilern. Jede Kante ist einmal geteilt, das obere kleine Tetraeder noch einmal
  const a = 19;
  const y0 = h + 3.1;
  const punkt = (p, q, t = 0.5) => p.map((v, i) => v + (q[i] - v) * t);
  const boden = [[-a / 2, y0, -3], [a / 2, y0, -3], [0, y0, -3 - a * 0.866]];
  const mitte = [0, y0, -3 - a * 0.2887];
  const spitze = [0, y0 + a * 0.8165, mitte[2]];
  const halb = boden.map(p => punkt(p, spitze));
  const fuss = boden.map(p => punkt(p, mitte));
  const rohr = (p, q, r) => F.rod(p, q, r, FASSADE.blech, { seg: lod ? 4 : 6, caps: true });
  const drei = [0, 1, 2];
  for (const i of drei) {
    const j = (i + 1) % 3;
    const k = (i + 2) % 3;
    rohr(boden[i], boden[j], 0.27);
    rohr(boden[i], spitze, 0.27);
    rohr(halb[i], halb[j], 0.18);
    rohr(halb[i], punkt(boden[i], boden[j]), 0.15);
    rohr(halb[i], punkt(boden[i], boden[k]), 0.15);
    rohr(halb[i], fuss[i], 0.13);
    F.rod([fuss[i][0] * 1.16, h - 1.3, fuss[i][2] + (fuss[i][2] - mitte[2]) * 0.16], [fuss[i][0], y0 - 0.05, fuss[i][2]], 0.5, FASSADE.kiesel, { seg: lod ? 6 : 10, r1: 0.4 });
    if (lod) continue;
    rohr(fuss[i], punkt(boden[i], boden[j]), 0.12);
    rohr(fuss[i], punkt(boden[i], boden[k]), 0.12);
    rohr(fuss[i], boden[i], 0.12);
    const [oben, unten] = [punkt(halb[i], spitze), punkt(halb[i], halb[j])];
    rohr(oben, punkt(halb[j], spitze), 0.12);
    rohr(oben, unten, 0.11);
    rohr(oben, punkt(halb[i], halb[k]), 0.11);
  }
  F.cyl(0, h - 0.4, mitte[2], 0.46, 0.4, 3.4, FASSADE.kiesel, { seg: lod ? 6 : 10 });
  // Zwei Aussichtsringe, der obere liegt schräg, dazu die Treppen
  const ring = (x, y, z, r, kipp) => b.xf([x, y, z], [kipp, 0, -kipp * 0.6], 1, () => {
    F.lathe(0, 0, 0, [[r - 0.75, 0], [r, 0], [r, 0.7], [r - 0.12, 0.7], [r - 0.12, 0.14], [r - 0.63, 0.14], [r - 0.63, 0.7], [r - 0.75, 0.7], [r - 0.75, 0]], P.darkMetal, { seg: lod ? 10 : 18, bottom: true });
  });
  ring(1.5, y0 + 5.7, mitte[2] + 0.4, 1.9, 0);
  ring(-0.9, y0 + 8.1, mitte[2] - 0.2, 1.75, 0.2);
  const treppe = (p, q) => {
    F.extrude([[p[0], p[1] - 0.35], [q[0], q[1] - 0.35], [q[0], q[1]], [p[0], p[1]]], p[2] - 0.5, p[2] + 0.5, P.darkMetal);
    for (const s of [-0.45, 0.45]) F.rod([p[0], p[1] + 0.85, p[2] + s], [q[0], q[1] + 0.85, q[2] + s], 0.07, P.darkMetal, { seg: 4 });
  };
  treppe([-0.6, y0 + 0.2, mitte[2] + 0.4], [8.6, h, mitte[2] + 0.4]);
  treppe([-0.4, y0 + 0.5, mitte[2] + 0.4], [1.4, y0 + 5.7, mitte[2] + 0.4]);
  wald(b, hoehe, lod ? 16 : 46, 38, [-1.4, -5.6], (u, v) => v < -4 && u > -12 && u < 12);
})), { laub: true });

// ==== Marine-Ehrenmal Laboe ===============================================================================================================
const ehrenziegel = mix(BACKSTEINE.klinker[3], FASSADE.nussbaum, 0.16);
const ehrendunkel = mix(BACKSTEINE.klinker[1], FASSADE.nussbaum, 0.3);
/** Der Turm ist hinten senkrecht und schwingt nach vorn und zu beiden Seiten weit aus: [Höhe, halbe Breite, vordere Kante]. */
const SCHWUNG = [[0, 8.35, 0], [3.4, 8.3, -0.4], [4.3, 7.8, -0.7], [5.5, 6.2, -1.1], [6.6, 5.05, -1.6], [8.5, 3.9, -2.55], [11, 3.35, -3.5], [14.5, 3.12, -4.4], [18, 2.98, -5], [22, 2.8, -5.3], [34.4, 2.4, -5.6]];
export const ehrenmal = davorFrei(klinker(teil(42, 14.6, 38, b => {
  const { F, lod } = b;
  const hinten = -13.6;
  const stufen = lod ? SCHWUNG.filter((_, i) => i !== 2 && i !== 4 && i !== 7 && i !== 9) : SCHWUNG;
  // (Normalen fast waagerecht: So laufen die Backsteine auch über den Schwung, citycore.js schwung)
  const wand = (ecken, [nx, nz]) => F.mesh(ecken.flat(), ecken.flatMap(() => [nx * 0.996, 0.09, nz * 0.996]), [0, 1, 2, 0, 2, 3], ehrenziegel, { schwung: true });
  b.at(0, 0, -0.6, 0, () => {
    for (let i = 0; i + 1 < stufen.length; i++) {
      const [[y, w, z], [y1, w1, z1]] = [stufen[i], stufen[i + 1]];
      wand([[-w, y, z], [w, y, z], [w1, y1, z1], [-w1, y1, z1]], [0, 1]);
      wand([[w, y, z], [w, y, hinten], [w1, y1, hinten], [w1, y1, z1]], [1, 0]);
      wand([[-w, y, hinten], [-w, y, z], [-w1, y1, z1], [-w1, y1, hinten]], [-1, 0]);
      wand([[w, y, hinten], [-w, y, hinten], [-w1, y1, hinten], [w1, y1, hinten]], [0, -1]);
    }
    const [y, w, z] = stufen.at(-1);
    F.box(0, y, (z + hinten) / 2, 2 * w, 0.05, z - hinten, FASSADE.kiesel, { skip: 'b' });
    F.box(0, y, hinten + 2.9, 2.7, 3.1, 5.4, ehrendunkel, { skip: 'b' });
    // Vorn ist der Fuß gerade abgeschnitten: dunkle Mauer, darüber ein heller Streifen, links und rechts je eine Tür
    F.box(0, 0, -0.35, 10.4, 4.3, 0.9, ehrendunkel, { skip: 'bk' });
    F.box(0, 4.3, -0.4, 10.7, 0.26, 1.1, FASSADE.kiesel, { skip: 'k', bottom: true });
    for (const [x, tuer] of [[-3.55, P.walnut], [3.55, FASSADE.kiesel]]) F.box(x, 0, 0.12, 1.1, 2.3, 0.1, tuer, { skip: 'kb' });
  });
  // Links und rechts die Laube aus gemauerten Pfosten, sie öffnet sich im Bogen zum Platz
  const bogen = t => [9.6 + 10.6 * t, -9.6 + 7.4 * t * t];
  const n = lod ? 4 : 7;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      const [x, z] = bogen(i / n);
      F.box(s * x, 0, z, 0.62, 2.7, 0.62, ehrenziegel, { skip: 'tb' });
      if (i === n) continue;
      const [x1, z1] = bogen((i + 1) / n);
      const [a, e] = s > 0 ? [[x, z], [x1, z1]] : [[-x1, z1], [-x, z]];
      const quer = [[a[0], a[1] + 0.42], [e[0], e[1] + 0.42], [e[0], e[1] - 0.42], [a[0], a[1] - 0.42]];
      for (let k = 0; k < 4; k++) { const [p, q] = [quer[k], quer[(k + 1) % 4]]; F.quad([p[0], 2.7, p[1]], [q[0], 2.7, q[1]], [q[0], 3.15, q[1]], [p[0], 3.15, p[1]], ehrendunkel); }
      F.quad(...quer.map(([u, v]) => [u, 3.15, v]), ehrendunkel);
      F.quad(...quer.slice().reverse().map(([u, v]) => [u, 2.7, v]), ehrendunkel);
    }
  }
  for (const [x, z, r] of [[-15.4, -12.4, 1.7], [-18.6, -10.6, 1.4], [13.6, -12.6, 1.6], [18.2, -11, 1.8]]) busch(b, x, r * 0.55, z, r);
}), ehrenziegel, ehrendunkel));

// Sieben Orte, an deren Brunnen bis zum 30.12.2026 Häuser aus dem Baukasten standen (#672): die Gradierwerke von Bad Sassendorf und Bad
// Orb, der Rosenkrantzturm am Hafen von Bergen, das Philipp-Reis-Haus in Friedrichsdorf, die Kirche von Dennhausen in Fuldabrück und
// Tabakscheunen, wie sie in Dettenheim stehen. Vorbilder und was vereinfacht ist: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { RINDE } from '../../curve.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { bruchstein, davorFrei, klinker, teil } from './ortsbild-bau.js';
import { fachwerk } from './ortsbild-fachwerk.js';
import { busch, zufall } from './ortsbild-fels.js';
import { ufer } from './ortsbild-hafenstadt.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { cos, floor, round, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const nacht = mix(P.ink, P.glassDark, 0.35);
const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);
const weiss = FASSADE.weiss;

// ==== Gradierwerke =======================================================================================================================
/**
 * Die Wand aus Reisig von x0 bis x1 um die Tiefe z: Bündel neben Bündel, unten u und oben o halb so dick wie breit, von y0 bis y1. Jedes
 * ist etwas anders gefüllt, deshalb wechseln Ton, Breite und Dicke. Mit RINDE zieht der Shader die Zweige als Furchen in die Höhe.
 */
function reisigwand(b, [x0, x1], z, [u, o], [y0, y1], farben) {
  const n = round((x1 - x0) / (b.lod ? 3.2 : 0.72));
  const stelle = i => x0 + (x1 - x0) * (i + (i > 0 && i < n && !b.lod ? zufall(i, 5) * 0.7 - 0.35 : 0)) / n;
  b.organisch(() => b.at(0, 0, z, PI / 2, () => {
    for (let i = 0; i < n; i++) {
      const dick = b.lod ? 0 : zufall(i, 3) * 0.14;
      b.F.extrude([[-u - dick, y0], [u + dick, y0], [o + dick, y1], [-o - dick, y1]], stelle(i), stelle(i + 1), farben[floor(zufall(i, 7) * farben.length)], { caps: 'fb' });
    }
  }), RINDE);
}
/** Laufgang auf der Wand: Bohlen auf Querbalken, deren Köpfe vorstehen, davor und dahinter das Geländer mit waagerechten Latten. */
function laufgang(b, [x0, x1], z, y, tief, holz) {
  const { F, lod } = b;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y, z, w, 0.22, tief, holz, { bottom: true });
  for (const s of lod ? [1] : [-1, 1]) {
    const v = z + s * (tief / 2 - 0.1);
    F.box(m, y + 1.1, v, w, 0.12, 0.12, holz, { bottom: true });
    const n = round(w / (lod ? 4.8 : 2.4));
    for (let i = 0; i <= n; i++) F.box(x0 + 0.08 + (w - 0.16) * i / n, y + 0.2, v, 0.13, 0.92, 0.13, holz, { skip: 'tb' });
    for (const h of lod ? [0.66] : [0.46, 0.78]) F.box(m, y + h, v, w - 0.1, 0.09, 0.07, holz, { bottom: true });
  }
}
// Nass von der Sole ist der Schwarzdorn fast schwarz, wo er trocknet, rotbraun
const dorn = [mix(HOLZ.schwarz, P.ink, 0.35), mix(HOLZ.schwarz, P.ink, 0.15), mix(HOLZ.schwarz, HOLZ.dunkel, 0.3), mix(HOLZ.schwarz, P.ink, 0.5), mix(HOLZ.schwarz, HOLZ.laerche, 0.2)];
// das Holz des Gerüsts und die Bretter am Kopf, vom Wetter grau
const [wetter, verschlag] = [mix(HOLZ.teer, STEIN.schiefer, 0.55), mix(HOLZ.grau, STEIN.schiefer, 0.75)];
const altholz = mix(HOLZ.teer, HOLZ.grau, 0.45);

export const gradierwerkSassendorf = davorFrei(teil(44, 13, 12.5, b => {
  const { F, lod } = b;
  const [x0, x1, z] = [-21.4, 15.2, -7.4];
  // Unter der Wand das flache Becken aus Holz, aus dem schräge Stützen gegen die Wand laufen
  F.box((x0 + x1) / 2, 0, z, x1 - x0, 0.6, 9.6, wetter, { skip: 'b' });
  beide(s => F.box((x0 + x1) / 2, 0.6, z + s * 4.7, x1 - x0, 0.22, 0.2, verschlag, { skip: 'b' }));
  reisigwand(b, [x0, x1], z, [1.75, 1.3], [0.6, 9.8], dorn);
  const n = lod ? 8 : 15;
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.8 + i * (x1 - x0 - 1.6) / n;
    F.rod([x, 0.55, z + 4.3], [x, 3.75, z + 1.5], 0.15, wetter, { seg: 4 });
    // die Köpfe der Querbalken unter dem Laufgang
    if (!lod) F.box(x, 9.46, z, 0.26, 0.34, 4.4, wetter, { bottom: true });
  }
  laufgang(b, [x0, x1], z, 9.8, 3.7, wetter);
  // Am Ende der Kopf: unten mit Brettern verschlagen, darüber offene Balken, oben die Plattform
  const [kx, kw, kd] = [18.1, 5.6, 6.6];
  F.box(kx, 0, z, kw, 7.4, kd, verschlag, { skip: 'b' });
  if (!lod) {
    for (let i = 1; i < 12; i++) F.box(kx - kw / 2 + i * kw / 12, 0.1, z + kd / 2, 0.07, 7.2, 0.05, wetter, { skip: 'kb' });
    for (let i = 1; i < 14; i++) F.box(kx + kw / 2, 0.1, z - kd / 2 + i * kd / 14, 0.05, 7.2, 0.07, wetter, { skip: 'lb' });
  }
  beide(s => { for (const v of [-1, 0, 1]) F.box(kx + s * (kw / 2 - 0.15), 7.4, z + v * (kd / 2 - 0.15), 0.26, 3.6, 0.26, wetter, { skip: 'tb' }); });
  for (const [p, q] of [[-1, 1], [1, -1]]) F.rod([kx + p * 2.5, 7.5, z + kd / 2 - 0.15], [kx + q * 2.5, 10.9, z + kd / 2 - 0.15], 0.1, wetter, { seg: 4 });
  F.rod([kx + kw / 2 - 0.15, 7.5, z + 3], [kx + kw / 2 - 0.15, 10.9, z - 3], 0.1, wetter, { seg: 4 });
  laufgang(b, [kx - kw / 2 - 0.3, kx + kw / 2 + 0.3], z, 11, kd + 0.6, wetter);
  F.box(kx + kw / 2 + 0.24, 12.1, z, 0.12, 0.12, kd + 0.4, wetter, { bottom: true });
  if (!lod) for (let i = 0; i < 4; i++) F.box(kx + kw / 2 + 0.24, 11.2, z - 2.4 + i * 1.6, 0.12, 0.92, 0.12, wetter, { skip: 'tb' });
  for (const [x, r] of [[-18, 0.9], [-9.4, 1.05], [-7.6, 0.8], [3.4, 0.95], [12, 1.1], [13.8, 0.8]]) busch(b, x, 0.45, -1.35, r);
}));

const sandreisig = [mix(HOLZ.grau, STEIN.bruch, 0.4), mix(STEIN.feldstein, HOLZ.grau, 0.5), mix(HOLZ.grau, HOLZ.eiche, 0.3), mix(STEIN.bruch, HOLZ.eiche, 0.25)];
const orbstein = mix(STEIN.sandstein, STEIN.feldstein, 0.5);
const orbziegel = mix(BACKSTEINE.backstein[2], HOLZ.laerche, 0.3);
const braun = fachwerk(mix(HOLZ.dunkel, HOLZ.laerche, 0.4), weiss);

export const gradierwerkOrb = davorFrei(klinker(bruchstein(teil(43, 15, 20, b => {
  const { F, lod } = b;
  const [mx, mz, w, d] = [14.6, -8.2, 9.6, 10.4];
  const [r, vorn] = [mx + w / 2, mz + d / 2];
  // Die lange Wand: auf Pfeilern aus Stein, davor das Gerüst aus Balken und gekreuzten Streben, darüber das schmale Dach
  const [x0, x1] = [-21, mx - w / 2];
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  reisigwand(b, [x0, x1], mz, [1.6, 1.15], [1.3, 10], sandreisig);
  F.box(m, 0.96, mz, l, 0.34, 7.4, altholz, { bottom: true });
  const n = lod ? 5 : 10;
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.5 + i * (l - 1) / n;
    beide(s => { F.box(x, 0, mz + s * 3.1, 1, 0.96, 1, orbstein, { skip: 'tb' }); F.box(x, 1.3, mz + s * 3.1, 0.3, 8.9, 0.3, HOLZ.grau, { skip: 'tb' }); });
    if (i === n) continue;
    const e = x + (l - 1) / n;
    F.rod([x, 1.6, mz + 3.32], [e, 6, mz + 3.32], 0.13, HOLZ.grau, { seg: 4 });
    F.rod([e, 5.8, mz + 3.02], [x, 9.9, mz + 3.02], 0.13, HOLZ.grau, { seg: 4 });
    if (!lod) F.rod([x, 1.5, mz + 3.1], [x, 5.4, mz + 1.4], 0.12, HOLZ.grau, { seg: 4 });
  }
  for (const y of [5.75, 9.95]) F.box(m, y, mz + 3.1, l, 0.28, 0.42, HOLZ.grau, { bottom: true });
  F.box(m, 1.3, mz + 3.5, l, 0.7, 0.1, HOLZ.grau, { bottom: true });
  b.gable(m, 10.2, mz, l, 7.2, 1.7, mix(DECKE.holzschindel, DECKE.pech, 0.5), { oe: 0.7, og: 0.08, giebel: HOLZ.grau });
  // (unter dem offenen Dach sieht man den linken Giebel auch von innen, sonst schien dort der Himmel herein)
  F.tri([x0, 10.2, mz + 3.32], [x0, 10.2, mz - 3.32], [x0, 11.77, mz], HOLZ.grau, { k: 0.6 });
  // Das Haus am Kopf: Keller und zwei Geschosse aus Bruchstein mit Ecken aus Ziegeln, darüber Fachwerk mit Ziegeln
  F.box(mx, 0, mz, w + 0.3, 2.1, d + 0.3, mix(orbstein, STEIN.bruch, 0.5), { skip: 'b' });
  F.box(mx, 2.1, mz, w, 6.8, d, orbstein, { skip: 'tb' });
  beide(p => beide(q => F.box(mx + p * (w / 2 - 0.4), 2.1, mz + q * (d / 2 - 0.4), 0.94, 6.8, 0.94, orbziegel, { skip: 'tb' })));
  for (const y of [5.4, 8.75]) F.box(mx, y, mz, w + 0.22, 0.3, d + 0.22, orbziegel, { bottom: true });
  F.box(mx, 9.05, mz, w + 0.3, 2.7, d + 0.3, orbziegel, { skip: 'tb' });
  const seite = (n0, breit, tuer) => {
    for (let i = 0; i < n0; i++) for (const [y, h] of [[2.9, 1.9], [6.15, 1.9]]) {
      const u = (i - (n0 - 1) / 2) * breit / n0;
      if (tuer && i === 0 && y < 3) continue;
      for (const v of [-0.55, 0.55]) b.win(u + v, y, 0.9, h, { frame: weiss, cross: 2, sill: false });
      F.box(u, y + h + 0.16, 0.04, 2.3, 0.3, 0.14, orbziegel, { bottom: true, skip: 'k' });
      F.box(u, y - 0.26, 0.05, 2.3, 0.18, 0.2, orbziegel, { bottom: true, skip: 'k' });
    }
  };
  b.at(r, 0, mz, PI / 2, () => {
    seite(2, 7.4);
    b.at(0, 0, 0.15, 0, () => beide(s => b.win(s * 1.9, 0.75, 1.3, 0.95, { frame: weiss, cross: 1, sill: false }))); // (der Keller steht 15 cm vor)
  });
  b.at(mx, 0, vorn, 0, () => {
    seite(2, 7, true);
    F.box(-2.4, 2.1, 0.08, 1.35, 2.5, 0.16, HOLZ.dunkel, { skip: 'bk' });
    b.at(0, 0, 0, PI / 2, () => b.dach(() => F.extrude([[0.04, 5.5], [-1.35, 4.9], [-1.35, 4.75], [0.04, 5.35]], -3.5, -1.3, DECKE.terra)));
    // Freitreppe an der Wand entlang
    F.box(-2.4, 0, 1, 2.2, 2.05, 1.7, orbstein, { skip: 'bk' });
    for (let i = 0; i < 5; i++) F.box(-1.05 + i * 0.5, 0, 1, 0.5, 1.72 - i * 0.34, 1.7, STEIN.sandstein, { skip: 'bk' });
    F.rod([-1.3, 3, 1.75], [1.2, 1.3, 1.75], 0.05, P.steel, { seg: 4 });
    F.rod([-3.4, 3, 1.75], [-1.3, 3, 1.75], 0.05, P.steel, { seg: 4 });
    for (const [u, y0] of lod ? [] : [[-3.4, 2.05], [-2.35, 2.05], [-1.3, 2.05], [-0.05, 1.05], [1.15, 0.36]]) F.box(u, y0, 1.75, 0.06, 0.95, 0.06, P.steel, { skip: 'b' });
  });
  b.at(r + 0.15, 0, mz, PI / 2, () => braun.wand(b, d + 0.3, 9.05, 2.66, [0, 1, 0, 1, 0]));
  b.at(mx, 0, vorn + 0.15, 0, () => braun.wand(b, w + 0.3, 9.05, 2.66, [0, 1, 0, 1, 0]));
  // Das geknickte Dach, unten steil und oben flach; im Giebel zwei Reihen Fenster zwischen den Balken
  const holz = mix(HOLZ.dunkel, HOLZ.laerche, 0.4);
  b.at(mx, 0, mz, PI / 2, () => {
    F.extrude([[-5.2, 11.71], [5.2, 11.71], [5.2, 12.39], [4.16, 14.68], [0, 16.94], [-4.16, 14.68], [-5.2, 12.39]], -w / 2 - 0.15, w / 2 + 0.15, orbziegel, { caps: 'fb', sides: false });
    b.dach(() => F.extrude([[5.95, 11.4], [4.4, 14.86], [0, 17.24], [-4.4, 14.86], [-5.95, 11.4], [-5.65, 11.4], [-4.16, 14.68], [0, 16.94], [4.16, 14.68], [5.65, 11.4]], -w / 2 - 0.6, w / 2 + 0.6, DECKE.schiefer));
    b.at(0, 0, w / 2 + 0.15, 0, () => {
      for (const [y, breit] of [[13.75, 8.5], [15.6, 4.2]]) F.box(0, y, 0.04, breit, 0.2, 0.12, holz, { bottom: true, skip: 'k' });
      for (const u of [-3.1, -0.95, 0.95, 3.1]) F.box(u, 11.75, 0.03, 0.18, 2, 0.1, holz, { skip: 'kbt' });
      beide(s => { b.win(s * 1.95, 12.05, 0.95, 1.45, { frame: weiss, cross: 2, sill: false }); braun.strebe(b, [s * 3.2, 11.8], [s * 4.2, 13.7]); });
      b.win(0, 14.15, 0.85, 1.2, { frame: weiss, cross: 1, sill: false });
    });
  });
  F.cyl(r - 0.6, 17.1, mz, 0.06, 0.05, 2.4, P.steel, { seg: 4 });
  F.box(r - 0.6, 18.7, mz, 0.9, 0.5, 0.05, P.steel, { bottom: true });
}), orbstein, mix(orbstein, STEIN.bruch, 0.5)), orbziegel));

// ==== Rosenkrantzturm in Bergen ==========================================================================================================
const festung = mix(STEIN.grauwacke, STEIN.schiefer, 0.55);
const festungshell = mix(festung, STEIN.kalk, 0.45);
const pfannen = mix(DECKE.schiefer, P.ink, 0.35);

export const rosenkrantzturm = davorFrei(bruchstein(teil(44, 17, 25, b => {
  const { F, lod } = b;
  const kai = 0.6;
  ufer(b, 43, -4.2, { mauer: HOLZ.teer, kante: STEIN.granit, wasser: mix(LACK.see, FASSADE.stahl, 0.4) });
  F.box(0, 0, -10.6, 42.94, kai, 12.2, FASSADE.beton, { skip: 'b' });
  // An der Kaimauer hängen alte Reifen, damit die Schiffe weich anlegen
  for (let i = 0; i < (lod ? 0 : 20); i++) b.xf([-19.5 + i * 2.05, 0.4, -4.14], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.26, 0.1, P.ink, { seg: 8, tube: 4 }));
  // Der Turm: ein Klotz aus grauem Bruchstein, oben ein heller Rand, die Fenster in Reihen
  const [x, w, vorn, d, h] = [2, 14.2, -7.8, 8.4, 17.6];
  const mz = vorn - d / 2;
  F.box(x, kai, mz, w, h - kai, d, festung, { skip: 'tb' });
  F.box(x, h - 1.75, mz, w + 0.3, 0.24, d + 0.3, festungshell, { bottom: true });
  F.box(x, h - 0.3, mz, w + 0.34, 0.5, d + 0.34, festungshell, { bottom: true });
  const fenster = (u, y, b0, h0) => {
    F.box(u, y - 0.16, 0.03, b0 + 0.36, h0 + 0.34, 0.1, festungshell, { skip: 'k', bottom: true });
    F.box(u, y, 0.085, b0, h0, 0.02, nacht, { skip: 'kltrb' });
  };
  b.at(x, 0, vorn, 0, () => {
    for (let i = 0; i < 7; i++) if (i !== 3) fenster(-5.4 + i * 1.8, 14.6, 0.5, 0.75);
    for (let i = 0; i < 5; i++) fenster(-4.9 + i * 2.45, 12.4, 0.75, 1.3);
    for (const u of [-4.9, -2.5, 2.4, 4.9]) { fenster(u, 9.3, 0.95, 1.5); F.extrude(arch(u, 0.95, 10.6, 0.62, lod ? 4 : 8), 0.05, 0.09, nacht, EBEN); }
    for (const [u, y] of [[-4.4, 6.6], [-0.6, 6.2], [3.8, 6.7]]) fenster(u, y, 0.62, 1.1);
    for (const [u, y] of [[-5.4, 3.6], [1.4, 3.3], [5.2, 3.9]]) fenster(u, y, 0.34, 0.9);
    // In der Mitte der kleine Erker mit seinen roten Läden
    F.box(0, 9, 0.3, 1.9, 2.2, 0.6, festungshell, { bottom: true, skip: 'k' });
    b.at(0, 0, 0.6, 0, () => { F.box(0, 9.3, 0.02, 1.2, 1.5, 0.05, LACK.weinrot, { skip: 'k' }); });
    F.box(2.6, kai, 0.05, 1.3, 2.4, 0.12, HOLZ.dunkel, { skip: 'bk' });
  });
  b.at(x + w / 2, 0, mz, PI / 2, () => {
    for (let i = 0; i < 4; i++) fenster(-2.7 + i * 1.8, 14.6, 0.5, 0.75);
    for (const [u, y] of [[-1.9, 12.4], [1.9, 12.4], [-2.2, 9.3], [2.2, 9.3], [0, 6.4], [1.6, 3.6]]) fenster(u, y, 0.7, 1.2);
  });
  b.at(x - w / 2, 0, mz, -PI / 2, () => { for (const [u, y] of [[-1.9, 12.4], [1.9, 12.4], [0, 9.3], [-1.4, 6.4]]) fenster(u, y, 0.7, 1.2); });
  // Hinter dem Rand das graue Dach, sein Giebel steigt in Stufen; vorn rechts das Türmchen mit der grünen Haube
  b.gable(x + 0.3, h + 0.05, mz, w - 1.6, d - 1.6, 3, DECKE.schieferhell, { oe: 0.1, og: 0.08, giebel: festung });
  for (let i = 0; i < 4; i++) F.box(x - w / 2 + 0.55, h + 0.2 + i * 0.85, mz, 0.7, 0.86, d - 1.2 - i * 1.9, festungshell, { skip: 'b' });
  const [tx, tz] = [x + 3.6, vorn - 1.9];
  loft(F, [[acht(1.15, tx, tz), h], [acht(1.15, tx, tz), h + 2.3]], festungshell, {});
  if (!lod) for (let i = 0; i < 4; i++) b.at(tx, 0, tz, i * PI / 2, () => F.box(0, h + 0.8, 1.17, 0.5, 1, 0.03, nacht, { skip: 'k' }));
  b.dach(() => F.lathe(tx, h + 2.3, tz, [[1.42, 0], [1.5, 0.35], [1.3, 0.95], [0.75, 1.5], [0.4, 1.9], [0.34, 2.5], [0.16, 3.1], [0.05, 4.6]], DECKE.kupfer, { seg: lod ? 8 : 12, bottom: true }));
  F.box(tx + 0.35, h + 6.4, tz, 0.7, 0.4, 0.05, P.gold, { bottom: true });
  // Links das weiße Haus mit seinem dunklen Walmdach, rechts die niedrige Mauer der Festung auf der Böschung
  F.box(-12.2, kai, -11.4, 8.6, 5.8, 7, weiss, { skip: 'tb' });
  b.dach(() => loft(F, [[[[-16.9, -7.5], [-7.5, -7.5], [-7.5, -15.3], [-16.9, -15.3]], 6.3], [[[-13.5, -11.2], [-10.9, -11.2], [-10.9, -11.6], [-13.5, -11.6]], 10.2]], pfannen, { bottom: true, top: false }));
  b.at(-12.2, 0, -7.9, 0, () => { for (const u of [-3.1, -1.05, 1.05, 3.1]) for (const y of [1.5, 4.2]) b.win(u, y, 0.95, 1.5, { frame: weiss, cross: 2, fw: 0.12 }); });
  b.at(-16.5, 0, -11.4, -PI / 2, () => { for (const u of [-1.6, 1.6]) for (const y of [1.5, 4.2]) b.win(u, y, 0.95, 1.5, { frame: weiss, cross: 2, fw: 0.12 }); });
  F.box(15.2, kai, -12.8, 11.8, 4.6, 5, festung, { skip: 'b' });
  F.box(15.2, 5.2, -10.5, 11.9, 0.5, 0.7, festungshell, { bottom: true });
  b.at(15.2, 0, -10.3, 0, () => { for (const u of [-3.4, 0.6, 4.2]) fenster(u, 3, 0.5, 0.9); });
  for (let i = 0; i < 5; i++) busch(b, 10.6 + i * 2.35, 0.9, -9.2 + zufall(i, 2) * 0.5, 0.8 + zufall(i, 5) * 0.35);
  // Vorn am Kai der Zaun
  for (const y of lod ? [1.7] : [1, 1.7]) F.box(3.5, y, -6.1, 35, 0.07, 0.07, LACK.graphit, { bottom: true });
  for (let i = 0; i <= (lod ? 8 : 24); i++) F.box(-14 + i * 35 / (lod ? 8 : 24), kai, -6.1, 0.1, 1.25, 0.1, LACK.graphit, { skip: 'b' });
}), festung, festungshell));

// ==== Philipp-Reis-Haus in Friedrichsdorf ================================================================================================
const reisgelb = mix(PUTZ.land[1], PUTZ.land[2], 0.35);
const reisziegel = mix(DECKE.hellrot, DECKE.orange, 0.35);
const laden = mix(LACK.kornblume, LACK.taube, 0.4);

/** Dach über einem Giebelhaus mit dem First nach hinten. Vorn ist die Spitze zu einem kleinen Walm abgeschrägt, bei k der Höhe beginnt er. */
function krueppelwalm(b, [x, y, z], [w, d], rh, k, dach, wand) {
  const { F } = b;
  const [e, g] = [0.45, 0.3];
  const a = w / 2;
  const st = rh / a;
  const [o, s] = [a * (1 - k), 0.12];
  const u = s - 0.01; // die Wand reicht bis unter das Dach
  F.extrude([[x - a, y], [x + a, y], [x + a, y + u], [x + o, y + k * rh + u], [x - o, y + k * rh + u], [x - a, y + u]], z - d, z, wand, { caps: 'fb', sides: false });
  b.dach(() => {
    const [ty, hy, fy] = [y - e * st + s, y + k * rh + s, y + rh + s];
    const zurueck = (rh - k * rh) / st;
    beide(q => {
      const [t0, t1, h0, f0, f1] = [[x + q * (a + e), ty, z + g], [x + q * (a + e), ty, z - d], [x + q * o, hy, z + g], [x, fy, z + g - zurueck], [x, fy, z - d]];
      if (q > 0) { F.quad(t0, t1, f1, f0, dach, { beide: true }); F.tri(t0, f0, h0, dach, { beide: true }); } else { F.quad(t1, t0, f0, f1, dach, { beide: true }); F.tri(t0, h0, f0, dach, { beide: true }); }
    });
    F.tri([x - o, hy, z + g], [x + o, hy, z + g], [x, fy, z + g - zurueck], dach, { beide: true });
  });
}
/** Fenster mit seinen zwei Läden. */
function ladenfenster(b, x, y, w, h, farbe) {
  b.win(x, y, w, h, { frame: weiss, cross: 2, fw: 0.1 });
  beide(s => b.F.box(x + s * (w / 2 + 0.42), y - 0.04, 0.05, 0.56, h + 0.08, 0.08, farbe, { skip: 'k', bottom: true }));
}

export const philippReisHaus = davorFrei(teil(36, 12, 12.5, b => {
  const { F, lod } = b;
  const h = 6.3;
  // Links der Giebel zur Straße, seine Spitze ist abgeschrägt; daran das lange Haus mit der Durchfahrt
  const [gx, gw, vorn] = [-6.6, 8.6, -0.5];
  F.box(gx, 0, vorn - 5.2, gw, h, 10.4, reisgelb, { skip: 'tb' });
  krueppelwalm(b, [gx, h, vorn], [gw, 10.4], 5.6, 0.62, reisziegel, reisgelb);
  b.at(gx, 0, vorn, 0, () => {
    for (const u of [-2.8, 0, 2.7]) { ladenfenster(b, u, 1.3, 0.95, 1.55, laden); ladenfenster(b, u, 4, 0.95, 1.55, laden); }
    ladenfenster(b, 0, 7, 0.95, 1.35, laden);
    F.box(-0.4, 3.12, 0.05, 1, 0.5, 0.06, FASSADE.sandstein, { skip: 'k', bottom: true }); // die Gedenktafel zwischen den Fenstern
  });
  const [lx, lw, lz] = [4.4, 13.4, vorn - 0.12];
  const [l, r] = [lx - lw / 2, lx + lw / 2];
  const [tl, tr, th] = [-1.3, 2.7, 3.3];
  const n = lod ? 3 : 6;
  const tor = [[tl, 0], [tr, 0], [tr, th - 0.5], ...Array.from({ length: n - 1 }, (_, i) => { const a = (i + 1) / n * PI; return [(tl + tr) / 2 + cos(a) * (tr - tl) / 2, th - 0.5 + 0.5 * Math.sin(a)]; }), [tl, th - 0.5]];
  F.extrude([[l, 0], [tl, 0], ...tor.slice(2).reverse(), [tr, 0], [r, 0], [r, h], [l, h]], lz - 0.4, lz, reisgelb, { caps: 'fb' });
  F.box(lx, 0, lz - 7.6, lw, h, 3.4, reisgelb, { skip: 'tb' });
  F.box(r - 0.2, 0, lz - 3, 0.4, h, 5.8, reisgelb, { skip: 'tb' });
  // Die Durchfahrt: helle Wände, oben die Decke, hinten das dunkle Hoftor
  F.quad([tl, 0, lz - 0.4], [tl, 0, lz - 5.9], [tl, th, lz - 5.9], [tl, th, lz - 0.4], mix(reisgelb, HOLZ.eiche, 0.25), { beide: true });
  F.quad([tr, 0, lz - 5.9], [tr, 0, lz - 0.4], [tr, th, lz - 0.4], [tr, th, lz - 5.9], mix(reisgelb, HOLZ.eiche, 0.25), { beide: true });
  F.quad([tl, th, lz - 0.4], [tl, th, lz - 5.9], [tr, th, lz - 5.9], [tr, th, lz - 0.4], HOLZ.eiche, { beide: true });
  F.box((tl + tr) / 2, 0, lz - 2.95, tr - tl, 0.1, 5.7, FASSADE.kiesel, { skip: 'bfklr' });
  F.box((tl + tr) / 2, 0, lz - 5.85, tr - tl, th, 0.1, HOLZ.dunkel, { skip: 'btkl' });
  b.gable(lx, h - 0.04, lz - 4.65, lw, 9.3, 4.9, reisziegel, { oe: 0.5, og: 0.12, giebel: reisgelb });
  b.at(0, 0, lz, 0, () => {
    for (const u of [0.7, 4.4, 8.4]) ladenfenster(b, u, 4, 0.95, 1.55, laden);
    for (const u of [4.9, 8.4]) ladenfenster(b, u, 1.2, 1.1, 1.75, laden);
    F.box(lx + 0.5, h - 0.35, 0.1, lw - 1.2, 0.14, 0.16, P.steel, { bottom: true, skip: 'k' }); // die Dachrinne
  });
  // Die Nachbarn: links Fachwerk unter dem geknickten Dach, rechts das schmale Haus mit dem Laden
  F.box(-14.4, 0, -5.6, 6.2, 5.4, 8.6, weiss, { skip: 'tb' });
  b.at(-14.4, 0, -5.6, PI / 2, () => b.dach(() => F.extrude([[4.9, 5.2], [3.5, 8.3], [0, 9.9], [-3.5, 8.3], [-4.9, 5.2]], -3.3, 3.3, reisziegel, { caps: 'fb', bottom: true })));
  const flieder = fachwerk(mix(LACK.weinrot, LACK.taube, 0.35), weiss);
  b.at(-14.4, 0, -1.3, 0, () => { flieder.wand(b, 6.2, 2.8, 2.55, [1, 1, 1]); for (const u of [-1.9, 0, 1.9]) b.win(u, 0.9, 1, 1.5, { frame: weiss, cross: 2 }); });
  F.box(14.5, 0, -5.4, 6, 6.6, 8.6, FASSADE.duene, { skip: 'tb' });
  b.gable(14.5, 6.56, -5.4, 6, 8.6, 4.1, reisziegel, { oe: 0.45, og: 0.14, giebel: FASSADE.duene });
  b.at(14.5, 0, -1.1, 0, () => {
    b.win(0.4, 4.1, 1.2, 1.7, { frame: HOLZ.dunkel, cross: 2 });
    b.win(1.1, 0.6, 2.4, 2.2, { frame: HOLZ.dunkel, cross: 1 });
    F.box(-1.4, 0, 0.05, 1.05, 2.5, 0.1, HOLZ.dunkel, { skip: 'bk' });
    b.at(0, 0, 0, PI / 2, () => F.extrude([[0, 3.5], [-1.3, 3.02], [-1.3, 2.94], [0, 3.42]], -2.6, 2.7, weiss));
  });
  b.at(17.5, 0, -5.4, PI / 2, () => { for (const u of [-1.8, 1.8]) b.win(u, 4.1, 1, 1.6, { frame: weiss, cross: 2 }); });
}));

// ==== Kirche von Dennhausen in Fuldabrück ================================================================================================
const feldstein = mix(STEIN.gelbsand, STEIN.feldstein, 0.55);
const grau = mix(STEIN.grauwacke, STEIN.bruch, 0.5);
const schieferblau = mix(DECKE.schieferhell, DECKE.blechgruen, 0.3);
const kirchenrot = mix(DECKE.rot, DECKE.dunkelrot, 0.35);

export const kircheDennhausen = davorFrei(bruchstein(teil(20, 12, 18, b => {
  const { F, G, lod } = b;
  const [x, w, vorn, d, h] = [0.5, 18, -1, 8.8, 6.6];
  const [l, r, mz] = [x - w / 2, x + w / 2, vorn - d / 2];
  F.box(x, 0, mz, w, h, d, feldstein, { skip: 'tb' });
  beide(s => beide(q => F.box(x + s * (w / 2 - 0.3), 0, mz + q * (d / 2 - 0.3), 0.7, h, 0.7, grau, { skip: 'tb' })));
  F.box(x, h - 0.28, mz, w + 0.2, 0.34, d + 0.2, grau, { bottom: true });
  // Das rote Dach: links abgewalmt, rechts endet es am Giebel, auf dem der Dachreiter sitzt
  const [fo, e] = [12, 0.45];
  b.dach(() => {
    const [ty, a] = [h - 0.05, d / 2 + e];
    const [v, k] = [mz + a, mz - a];
    F.quad([l - e, ty, v], [r + 0.25, ty, v], [r + 0.25, fo, mz], [l + 4.6, fo, mz], kirchenrot, { beide: true });
    F.quad([r + 0.25, ty, k], [l - e, ty, k], [l + 4.6, fo, mz], [r + 0.25, fo, mz], kirchenrot, { beide: true });
    F.tri([l - e, ty, k], [l - e, ty, v], [l + 4.6, fo, mz], kirchenrot, { beide: true });
  });
  b.at(r, 0, mz, PI / 2, () => {
    F.extrude([[-d / 2, h], [d / 2, h], [0, fo - 0.12]], -0.3, 0, mix(PUTZ.revier[1], weiss, 0.4), { caps: 'fb', sides: false });
    F.extrude(arch(0, 1.7, 0, 3.4, lod ? 5 : 10), 0, 0.1, grau, { caps: 'f' });
    F.extrude(arch(0, 1.2, 0.01, 3, lod ? 5 : 10), 0.105, 0.115, HOLZ.dunkel, EBEN);
  });
  // Hohe Fenster mit weißen Sprossen in grauen Gewänden, links oben ein kleines rundes
  const fenster = (u, y, b0, h0) => {
    const n = lod ? 5 : 10;
    F.extrude(arch(u, b0 + 0.7, y - 0.3, h0 + 0.62, n), 0, 0.1, grau, { caps: 'f' });
    G.extrude(arch(u, b0, y, h0, n), 0.105, 0.115, nacht, { ...EBEN, licht: b.brennt(u, y) });
    if (lod) return;
    for (const v of [-b0 / 6, b0 / 6]) F.box(u + v, y, 0.13, 0.07, h0 - 0.18, 0.03, weiss, { skip: 'kb' });
    for (let i = 1; i < round(h0 / 0.55); i++) F.box(u, y + i * 0.55, 0.13, b0, 0.06, 0.03, weiss, { skip: 'k', bottom: true });
  };
  b.at(x, 0, vorn, 0, () => { fenster(-6.9, 3.6, 0.7, 1.1); fenster(-3.4, 1.7, 1.25, 3.5); fenster(2, 1.7, 1.25, 3.5); fenster(6.3, 1.9, 0.9, 2); });
  // Der Dachreiter: achteckig, mit Schiefer verkleidet, zwei rote Bänder und die runde Haube
  const [tx, u0] = [r - 2.1, 9.4];
  loft(F, [[acht(1.95, tx, mz), u0], [acht(1.95, tx, mz), 13.2]], schieferblau, {});
  loft(F, [[acht(1.7, tx, mz), 13.2], [acht(1.7, tx, mz), 15.6]], schieferblau, {});
  for (const [y, q] of [[13.05, 2.12], [15.5, 1.92]]) loft(F, [[acht(q, tx, mz), y], [acht(q, tx, mz), y + 0.26]], kirchenrot, { bottom: true });
  for (let i = 0; i < 4; i++) if (i !== 2) b.at(tx, 0, mz, i * PI / 2, () => { F.box(0, 13.8, 1.71, 0.95, 1.2, 0.05, HOLZ.dunkel, { skip: 'k' }); if (!lod) for (let k = 0; k < 4; k++) F.box(0, 13.9 + k * 0.28, 1.76, 0.95, 0.09, 0.06, schieferblau, { skip: 'k', bottom: true }); });
  b.dach(() => loft(F, [[1.86, 15.76], [1.6, 16.35], [1.05, 16.85], [0.2, 17.15]].map(([q, y]) => [acht(q, tx, mz), y]), schieferblau, { smooth: 1.2 }));
  F.ball(tx, 17.4, mz, 0.26, P.gold, { ws: 6, hs: 4 });
}), feldstein, grau));

// ==== Tabakscheunen in Dettenheim ========================================================================================================
const bretter = [mix(HOLZ.grau, FASSADE.zink, 0.8), mix(HOLZ.grau, FASSADE.zink, 0.55), mix(HOLZ.grau, FASSADE.blech, 0.5)];
const luke = mix(HOLZ.dunkel, HOLZ.schwarz, 0.5);
const hofmauer = mix(STEIN.rotsand, DECKE.terra, 0.35);
/** Giebel aus stehenden Brettern: Haus w breit, Traufe h, darüber rh. Jedes Brett hat seinen eigenen Ton. */
function bretterwand(b, w, h, rh, y0 = 0) {
  const n = b.lod ? 5 : round(w / 0.62);
  for (let i = 0; i < n; i++) {
    const [a, e] = [-w / 2 + w * i / n, -w / 2 + w * (i + 1) / n];
    const hoch = u => h + rh * (1 - Math.abs(u) / (w / 2)) - 0.06;
    const vor = 0.05 + (i % 2) * 0.03;
    const pts = a < 0 && e > 0 ? [[a, y0], [e, y0], [e, hoch(e)], [0, hoch(0)], [a, hoch(a)]] : [[a, y0], [e, y0], [e, hoch(e)], [a, hoch(a)]];
    b.F.extrude(pts, 0, vor, bretter[floor(zufall(i, 11) * 3)], { caps: 'f' });
  }
}

export const tabakscheunen = davorFrei(klinker(teil(37, 13, 12, b => {
  const { F, lod } = b;
  const dachbraun = mix(DECKE.braun, DECKE.terra, 0.35);
  // Links die hohe Scheune, ihr Giebel aus hellen Brettern mit zwei langen Lüftungsschlitzen, die Seite aus Ziegeln voller Luken
  const [ax, aw, ah, ar, av] = [-7.9, 9.8, 8.4, 3.4, -2.2];
  F.box(ax, 0, av - 5, aw, ah, 10, hofmauer, { skip: 'tb' });
  b.gable(ax, ah - 0.04, av - 5, aw, 10, ar, dachbraun, { axis: 'z', oe: 0.6, og: 0.4, giebel: bretter[1] });
  b.at(ax, 0, av, 0, () => { bretterwand(b, aw, ah, ar); beide(s => F.box(s * 1.9, 2.3, 0.1, 0.5, 6.4, 0.08, mix(HOLZ.eiche, HOLZ.dunkel, 0.45), { skip: 'k', bottom: true })); });
  b.at(ax + aw / 2, 0, av - 5, PI / 2, () => { for (const y of [2.6, 4.4, 6.2]) for (let i = 0; i < (lod ? 3 : 6); i++) F.box(lod ? 3.2 * i - 3.2 : 1.6 * i - 4, y, 0.03, lod ? 2.6 : 1.1, 1.1, 0.08, luke, { skip: 'k', bottom: true }); });
  // Davor die Hofmauer aus rotem Sandstein mit dem braunen Schiebetor
  F.box(-14.5, 0, -0.7, 5, 2.4, 0.5, hofmauer, { skip: 'b' });
  F.box(-2.9, 0, -0.7, 4.8, 2.4, 0.5, hofmauer, { skip: 'b' });
  for (const [u, k] of [[-14.5, 5], [-2.9, 4.8]]) F.box(u, 2.4, -0.7, k + 0.1, 0.16, 0.7, STEIN.sandstein, { bottom: true });
  F.box(-8.65, 0.12, -0.72, 6.8, 2.16, 0.12, DECKE.braun, { bottom: true });
  if (!lod) for (let i = 0; i < 17; i++) F.box(-11.85 + i * 0.4, 0.14, -0.64, 0.07, 2.12, 0.06, mix(DECKE.braun, HOLZ.dunkel, 0.5), { skip: 'kb' });
  // Rechts die große Scheune aus grauen Brettern: flaches Dach, auf dem First die Haube zum Lüften, an der Seite der lange dunkle Schlitz
  const [bx, bw, bh, br, bv] = [11.1, 11, 7.6, 2.5, -1.6];
  F.box(bx, 0, bv - 5.4, bw, bh, 10.8, bretter[0], { skip: 'tb' });
  b.gable(bx, bh - 0.04, bv - 5.4, bw, 10.8, br, dachbraun, { axis: 'z', oe: 0.5, og: 0.35, giebel: bretter[0] });
  b.at(bx, 0, bv, 0, () => {
    bretterwand(b, bw, bh, br);
    F.box(1.6, 0, 0.12, 3.6, 4.2, 0.1, luke, { skip: 'kb' });
    beide(s => F.box(1.6 + s * 0.9, 0.1, 0.19, 1.7, 4, 0.08, HOLZ.teer, { skip: 'k', bottom: true }));
  });
  F.box(bx, bh + br - 0.25, bv - 5.4, 1.5, 0.75, 9.6, HOLZ.teer, { skip: 'b' });
  b.gable(bx, bh + br + 0.5, bv - 5.4, 1.7, 9.8, 0.45, dachbraun, { axis: 'z', oe: 0.25, og: 0.15, giebel: HOLZ.teer });
  b.at(bx + bw / 2, 0, bv - 5.4, PI / 2, () => {
    F.box(0, 0, 0.05, 10.8, 2.6, 0.1, FASSADE.kalk, { skip: 'kb' });
    F.box(0, 4.5, 0.04, 10.4, 0.85, 0.08, luke, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 12; i++) F.box(-4.95 + i * 0.9, 4.5, 0.1, 0.12, 0.85, 0.06, HOLZ.teer, { skip: 'ktb' });
  });
  // Links daran der Unterstand auf seinen Pfosten
  b.at(2.8, 0, 0, PI / 2, () => b.dach(() => F.extrude([[1, 3.55], [1, 3.4], [7.5, 4.6], [7.5, 4.75]], -2.3, 2.75, dachbraun)));
  F.box(3, 0, -7.2, 4.8, 4.5, 0.2, HOLZ.teer, { skip: 'b' });
  beide(s => F.box(3 + s * 2, 0, -1.3, 0.22, 3.42, 0.22, HOLZ.dunkel, { skip: 'tb' }));
  F.box(3, 0, -5.4, 3.4, 1.5, 2.2, HOLZ.hell, { skip: 'b' }); // ein Stapel Bretter
}), hofmauer));

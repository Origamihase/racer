// Vier Bauten, die bis zum 30.12.2026 aus dem Baukasten kamen (#672): der Pegelturm im Goitzschesee, das Jagdschloss in Gelbensande, das
// Gericht in Brenham und die Luftschiffhalle bei Krausnick. Vorbilder und was vereinfacht ist: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { davorFrei, klinker, quader, teil } from './ortsbild-bau.js';
import { busch } from './ortsbild-fels.js';
import { ufer } from './ortsbild-hafenstadt.js';

const { cos, sin, hypot, floor, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const dunkel = mix(P.ink, P.glassDark, 0.35);

// ==== Pegelturm ===========================================================================================================================
const blech = mix(FASSADE.stahl, P.ink, 0.35);
const rand = mix(FASSADE.stahl, FASSADE.blech, 0.45);
const steg = mix(FASSADE.kiesel, FASSADE.beton, 0.4);

/** Geländer am Steg: Pfosten, Handlauf und zwei dünne Leisten. */
function gelaender(b, x0, x1, y, z) {
  const n = b.lod ? 4 : 13;
  for (let i = 0; i <= n; i++) b.F.box(x0 + (x1 - x0) * i / n, y, z, 0.07, 1.05, 0.07, P.steel, { skip: 'b' });
  for (const h of b.lod ? [1.05] : [0.4, 0.72, 1.05]) b.F.box((x0 + x1) / 2, y + h - 0.03, z, x1 - x0, 0.06, 0.06, P.steel, { bottom: true });
}

export const pegelturm = davorFrei(teil(45, 16, 33, b => {
  const { F, G, lod } = b;
  ufer(b, 44, -15.4, { mauer: STEIN.grauwacke, kante: steg, wasser: mix(LACK.see, FASSADE.stahl, 0.3) });
  // Der Ponton, auf dem der Turm schwimmt, mit seinem Geländer
  const [x, z, r] = [7, -8.6, 2.6];
  F.cyl(x, 0.12, z, 4, 4, 0.7, blech, { seg: lod ? 8 : 16 });
  F.torus(x, 1.84, z, 3.82, 0.05, P.steel, { seg: lod ? 8 : 16, tube: lod ? 3 : 4 });
  if (!lod) for (let i = 0; i < 16; i++) F.box(x + sin(i * PI / 8) * 3.8, 0.82, z + cos(i * PI / 8) * 3.8, 0.07, 1, 0.07, P.steel, { skip: 'b' });
  // Der Steg vom Ufer, er ruht auf Pfählen
  F.box(-8.6, 0.86, z, 24.8, 0.22, 2.3, steg, { bottom: true });
  beide(s => gelaender(b, -20.8, 3.4, 1.08, z + s * 1.06));
  for (let i = 0; i < (lod ? 4 : 7); i++) beide(s => F.cyl(-20 + i * (lod ? 7 : 3.6), 0.1, z + s * 0.8, 0.16, 0.16, 0.77, blech, { seg: 6, top: false }));
  if (!lod) for (let i = 0; i < 6; i++) F.cyl(-19.6 + i * 1.9, 0.1, z - 2.4, 0.2, 0.18, 3 + (i % 2) * 0.5, blech, { seg: 6 }); // die Dalben daneben
  // Die Mitte leuchtet nachts, um sie windet sich die Rampe elfmal nach oben
  const [y0, gang, runden, n] = [0.9, 2.44, 11, lod ? 8 : 18];
  const oben = y0 + gang * runden;
  G.cyl(x, y0 - 0.1, z, 0.3, 0.3, oben, P.chalk, { seg: 6, licht: true });
  const ort = (i, radius, h) => { const a = i * 2 * PI / n; return [x + sin(a) * radius, y0 + gang * i / n + h, z + cos(a) * radius]; };
  for (let i = 0; i < runden * n; i++) {
    const [a, c, d, e] = [ort(i, 0.26, 0), ort(i, r, 0), ort(i + 1, r, 0), ort(i + 1, 0.26, 0)];
    F.quad(a, c, d, e, rand);
    const [a2, c2, d2, e2] = [ort(i, 0.26, -0.14), ort(i, r, -0.14), ort(i + 1, r, -0.14), ort(i + 1, 0.26, -0.14)];
    F.quad(d2, c2, a2, e2, blech); // (dieselbe Diagonale wie oben: Die Fläche ist verwunden, sonst stößt die Unterseite durch)
    F.quad(c2, d2, ort(i + 1, r, 0.2), ort(i, r, 0.2), rand);
    F.quad(ort(i + 1, r - 0.05, 0), ort(i, r - 0.05, 0), ort(i, r - 0.05, 0.2), ort(i + 1, r - 0.05, 0.2), blech);
    if (!lod) F.quad(ort(i, r, 1.02), ort(i + 1, r, 1.02), ort(i + 1, r, 1.1), ort(i, r, 1.1), P.steel, { beide: true });
  }
  for (const [i, k] of [[0, 1], [runden * n, -1]]) { const q = [ort(i, 0.26, -0.14), ort(i, r, -0.14), ort(i, r, 0), ort(i, 0.26, 0)]; F.quad(...(k > 0 ? q : q.reverse()), blech); }
  // Stäbe und Netz ringsum halten die Rampe zusammen
  for (let i = 0; i < (lod ? 4 : 12); i++) {
    const a = (i + 0.5) * PI / (lod ? 2 : 6);
    F.rod([x + sin(a) * (r + 0.06), 0.8, z + cos(a) * (r + 0.06)], [x + sin(a) * (r + 0.06), oben + 0.5, z + cos(a) * (r + 0.06)], lod ? 0.05 : 0.035, P.steel, { seg: 3 });
  }
  // Oben die Plattform mit ihrer Brüstung, darüber versetzt das Dach und zwei Antennen
  F.cyl(x, oben + 0.3, z, r + 0.12, r + 0.12, 1.25, blech, { seg: lod ? 10 : 20, bottom: true });
  F.cyl(x, oben + 1.55, z, 0.6, 0.6, 1.1, blech, { seg: 8, top: false });
  F.cyl(x + 0.5, oben + 2.6, z, r - 0.3, r - 0.3, 0.7, rand, { seg: lod ? 10 : 20, bottom: true });
  for (const [u, h] of [[0.2, 2.2], [1.2, 1.6]]) F.cyl(x + u, oben + 3.3, z, 0.05, 0.03, h, P.steel, { seg: 4 });
}));

// ==== Jagdschloss Gelbensande =============================================================================================================
const ziegel = mix(BACKSTEINE.backstein[0], DECKE.terra, 0.35);
const zierstein = mix(STEIN.gelbsand, ziegel, 0.35);
const balken = mix(HOLZ.schwarz, P.ink, 0.45);
const putz = FASSADE.weiss;
const pfannen = mix(DECKE.orange, DECKE.rot, 0.4);
const tief = mix(ziegel, P.ink, 0.62);
const holzrahmen = mix(HOLZ.laerche, HOLZ.dunkel, 0.5);

/** Schräger Balken von p nach q, t breit, flach vor der Wand. */
function strebe(b, [x0, y0], [x1, y1], t = 0.17) {
  const l = hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [-(y1 - y0) / l * t / 2, (x1 - x0) / l * t / 2];
  b.F.quad([x0 - nx, y0 - ny, 0.06], [x1 - nx, y1 - ny, 0.06], [x1 + nx, y1 + ny, 0.06], [x0 + nx, y0 + ny, 0.06], balken);
}
/** Fachwerkgeschoss um x = 0, w breit. felder: 1 Fenster, 0 gekreuzte Streben. */
function fachwand(b, w, y, h, felder) {
  const { F, lod } = b;
  const f = w / felder.length;
  const brust = h * 0.36;
  for (const [u, t] of [[0, 0.24], [brust, 0.15], [h - 0.24, 0.24]]) F.box(0, y + u - (u ? 0 : 0.03), 0.04, w + 0.1, t, 0.12, balken, { bottom: true });
  for (let i = 0; i <= felder.length; i++) F.box(-w / 2 + i * f, y + 0.2, 0.03, 0.19, h - 0.4, 0.1, balken, { skip: 'kbt' });
  felder.forEach((art, i) => {
    const x = -w / 2 + (i + 0.5) * f;
    const [l, r] = [x - f / 2 + 0.09, x + f / 2 - 0.09];
    if (art) b.win(x, y + brust + 0.24, f - 0.5, h - brust - 0.62, { frame: holzrahmen, cross: 2, sill: false });
    if (lod) return;
    const felderHier = art ? [[0.2, brust]] : [[0.2, brust], [brust + 0.12, h - 0.24]];
    for (const [von, bis] of felderHier) { strebe(b, [l, y + von], [r, y + bis]); strebe(b, [r, y + von], [l, y + bis]); }
  });
}
/** Giebel aus Fachwerk über w, Traufe y, rh hoch: Kehlbalken, Pfosten, Streben und in der Mitte die Fenster. */
function fachgiebel(b, w, y, rh, fenster) {
  const { F, lod } = b;
  const halb = u => (w / 2 - 0.25) * (1 - u / rh);
  for (const u of [rh * 0.42, rh * 0.7]) F.box(0, y + u, 0.04, 2 * halb(u), 0.18, 0.12, balken, { bottom: true });
  const n = floor(w / 1.7);
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * (w - 1.4);
    const bis = Math.min(rh * 0.42, rh * (1 - Math.abs(x) / (w / 2)) - 0.35);
    if (bis > 0.5) F.box(x, y + 0.1, 0.03, 0.17, bis - 0.1, 0.1, balken, { skip: 'kbt' });
  }
  beide(s => strebe(b, [s * (w / 2 - 0.12), y + 0.05], [0, y + rh - 0.06], 0.3)); // Ortgang
  for (let i = 0; i < fenster; i++) b.win((i - (fenster - 1) / 2) * 1.15, y + 0.75, 0.9, rh * 0.42 - 1.1, { frame: holzrahmen, cross: 2, sill: false });
  if (lod) return;
  b.win(0, y + rh * 0.42 + 0.3, 1.1, rh * 0.28 - 0.4, { frame: holzrahmen, cross: 1, sill: false });
  beide(s => { strebe(b, [s * 0.7, y + rh * 0.42 + 0.14], [s * halb(rh * 0.7), y + rh * 0.7]); strebe(b, [s * (w / 2 - 0.9), y + 0.2], [s * w * 0.27, y + rh * 0.42]); });
}
/** Hoher Bogen der Laube: vorn der Kranz aus hellen und roten Steinen, dahinter Schatten, unten die Brüstung. */
function laube(b, x, y, w, h) {
  const { F, lod } = b;
  const n = lod ? 8 : 16;
  F.extrude(arch(x, w + 0.9, y, h + 0.45, n), 0.01, 0.12, zierstein, { caps: 'f' });
  F.extrude(arch(x, w, y, h, n), 0.13, 0.14, tief, EBEN);
  F.box(x, y + 0.9, 0.2, w, 0.16, 0.2, zierstein, { bottom: true });
  if (!lod) for (let i = 0; i < 9; i++) F.box(x + (i - 4) * w / 9.4, y, 0.2, 0.16, 0.9, 0.12, zierstein, { skip: 'bt' });
}

export const jagdschloss = davorFrei(klinker(teil(33, 18, 21, b => {
  const { F, lod } = b;
  const [hb, ht, rh] = [7.6, 11.1, 7];
  const boden = 2.9; // das Hauptgeschoss liegt über einem hohen Keller
  // Der Hauptbau: unten Backstein, darüber ragt das Fachwerk ein wenig vor
  const [x0, x1, vorn, d] = [-13.5, 11, -2.2, 10.6];
  const [mx, w, mz] = [(x0 + x1) / 2, x1 - x0, vorn - d / 2];
  F.box(mx, 0, mz, w, hb, d, ziegel, { skip: 'tb' });
  F.box(mx, hb, mz, w + 0.5, ht - hb, d + 0.5, putz, { bottom: true, skip: 't' });
  F.box(mx, boden - 0.35, mz, w + 0.24, 0.26, d + 0.24, zierstein, { bottom: true });
  b.gable(mx, ht - 0.05, mz, w + 0.5, d + 0.5, rh, pfannen, { oe: 0.5, og: 0.35, giebel: putz });
  // Dahinter rechts der zweite Flügel mit seinem eigenen Giebel
  const [fx, fw, fd, fz] = [2.4, 14, 5.6, vorn - d - 2.8];
  F.box(fx, 0, fz, fw, hb - 0.4, fd, ziegel, { skip: 'tb' });
  F.box(fx, hb - 0.4, fz, fw + 0.4, 3.2, fd + 0.3, putz, { bottom: true, skip: 't' });
  b.gable(fx, hb + 2.75, fz, fw + 0.4, fd + 0.3, 4.6, pfannen, { oe: 0.4, og: 0.35, giebel: putz });
  // Links vorn das Querhaus, sein Giebel schaut zum Platz
  const [qx, qw, qv] = [-9.4, 7.4, -1];
  F.box(qx, 0, qv - 2, qw, hb, 4, ziegel, { skip: 'tbk' });
  F.box(qx, hb, qv - 2, qw + 0.5, ht - hb, 4.5, putz, { bottom: true, skip: 'tk' });
  F.box(qx, boden - 0.35, qv - 1.9, qw + 0.24, 0.26, 4.04, zierstein, { bottom: true, skip: 'k' });
  b.gable(qx, ht - 0.03, qv - 3.45, qw + 0.5, 7.4, rh * 0.86, pfannen, { axis: 'z', oe: 0.33, og: 0.3, vordergiebel: putz });
  b.at(qx, 0, qv + 0.25, 0, () => { fachwand(b, qw + 0.5, hb, ht - hb, [0, 1, 0, 1, 0]); fachgiebel(b, qw + 0.5, ht, rh * 0.86, 2); });
  // Der kleine Turm an der Ecke des Querhauses mit seinem spitzen Helm aus Zink
  const tx = qx + qw / 2 + 1.1;
  F.box(tx, hb + 0.05, vorn + 0.72, 1.9, ht - hb + 1.7, 1.4, putz, { bottom: true });
  b.at(tx, 0, vorn + 1.42, 0, () => fachwand(b, 1.9, ht - 1.2, 2.9, [1]));
  b.dach(() => F.frust(tx, ht + 1.7, vorn + 0.72, 2.5, 2, 0.12, 0.1, 5, DECKE.zinn, { bottom: true }));
  F.cyl(tx, ht + 6.6, vorn + 0.72, 0.05, 0.03, 1.9, P.darkMetal, { seg: 4 });
  // Zwei Gauben und zwei Schornsteine
  for (const u of [0.4, 4.2]) {
    F.box(u, ht + 1.3, vorn - 1.6, 1.5, 1.7, 2, putz, { skip: 'b' });
    b.at(u, 0, vorn - 0.6, 0, () => b.win(0, ht + 1.55, 1, 1.2, { frame: holzrahmen, cross: 2, sill: false }));
    b.gable(u, ht + 2.95, vorn - 1.9, 1.9, 2.8, 1, pfannen, { axis: 'z', oe: 0.12, og: 0.14, vordergiebel: putz });
  }
  for (const [u, h] of [[2.4, 4.1], [-4.9, 3]]) { F.box(u, ht + rh - 2.4, mz, 1.1, h, 1.1, ziegel, { skip: 'b' }); F.box(u, ht + rh - 2.4 + h, mz, 1.35, 0.3, 1.35, zierstein, { bottom: true }); }
  // Die Front: Fachwerk, hohe Fenster in Backstein, kleine Bögen im Keller, rechts die offene Laube mit ihrer Treppe
  b.at(0, 0, vorn, 0, () => {
    const [l, r] = [tx + 0.95, x1 + 0.25];
    b.at((l + r) / 2, 0, 0.25, 0, () => fachwand(b, r - l, hb, ht - hb, [1, 0, 1, 0, 1, 0, 1, 1, 0].slice(0, lod ? 9 : undefined)));
    for (const u of [-2.6, -0.6, 1.4, 3.4]) b.win(u, boden + 0.5, 1, 3.2, { frame: holzrahmen, cross: 2, arch: true, sill: false });
    for (const u of [-2.6, -0.6, 1.4, 3.4]) b.win(u, 0.7, 1, 1.4, { frame: holzrahmen, cross: 1, arch: true, sill: false });
    laube(b, 7.6, boden, 3.8, 4.1);
  });
  for (let i = 0; i < 8; i++) F.box(7.6, 0.01, vorn + 0.42 + (7 - i) * 0.36, 2.6, (i + 1) * 0.35, 0.37, zierstein, { skip: 'bk' });
  beide(s => { F.rod([7.6 + s * 1.24, 1.3, vorn + 3.1], [7.6 + s * 1.24, 3.8, vorn + 0.4], 0.05, P.darkMetal, { seg: 4 }); for (let i = 0; i < (lod ? 2 : 6); i++) { const t = i / (lod ? 1 : 5); F.box(7.6 + s * 1.24, 0.35 + t * 2.5, vorn + 3.04 - t * 2.56, 0.06, 0.96, 0.06, P.darkMetal, { skip: 'b' }); } });
  // Der Erker am Querhaus: unten gemauert, oben aus Holz unter einem kleinen Dach
  b.at(qx, 0, qv, 0, () => {
    F.box(0, 0, 0.7, 3.4, boden + 0.4, 1.4, ziegel, { skip: 'bk' });
    F.box(0, boden + 0.4, 0.7, 3.4, 2.5, 1.4, balken, { skip: 'bk' });
    b.at(0, 0, 1.4, 0, () => { for (const u of [-1, 0, 1]) b.win(u, boden + 1.1, 0.8, 1.5, { frame: holzrahmen, cross: 2, sill: false }); for (const u of [-0.8, 0.8]) b.win(u, 0.7, 0.9, 1.3, { frame: holzrahmen, cross: 1, arch: true, sill: false }); });
    b.gable(0, boden + 2.86, 0.7, 3.8, 1.4, 1.7, pfannen, { axis: 'z', oe: 0.22, og: 0.3, vordergiebel: balken });
  });
  // Die rechte Seite: zweite Laube, darüber Fensterreihe, Balkon und der große Giebel
  b.at(x1, 0, mz, PI / 2, () => {
    laube(b, -2.6, boden, 3.8, 4.1);
    for (const u of [1.4, 3.6]) { b.win(u, boden + 0.7, 0.9, 2.8, { frame: holzrahmen, cross: 2, arch: true, sill: false }); b.win(u, 0.7, 0.9, 1.4, { frame: holzrahmen, cross: 1, arch: true, sill: false }); }
    for (const u of [-3.6, -1.6]) b.win(u, 0.7, 0.9, 1.4, { frame: holzrahmen, cross: 1, arch: true, sill: false });
    b.at(0, 0, 0.25, 0, () => { fachwand(b, d + 0.5, hb, ht - hb, [0, 1, 1, 0, 1, 1, 0]); fachgiebel(b, d + 0.5, ht, rh, 3); });
  });
  b.at(fx + fw / 2, 0, fz, PI / 2, () => {
    for (const u of [-1.4, 0.8]) { b.win(u, boden + 0.6, 0.9, 2.7, { frame: holzrahmen, cross: 2, arch: true, sill: false }); b.win(u, 0.7, 0.9, 1.4, { frame: holzrahmen, cross: 1, arch: true, sill: false }); }
    b.at(0, 0, 0.2, 0, () => { fachwand(b, fd + 0.3, hb - 0.4, 3.2, [1, 1, 1, 1]); fachgiebel(b, fd + 0.3, hb + 2.8, 4.6, 2); });
  });
  if (!lod) b.at(x0, 0, mz, -PI / 2, () => b.at(0, 0, 0.25, 0, () => { fachwand(b, d + 0.5, hb, ht - hb, [0, 1, 0, 1, 0, 1, 0]); fachgiebel(b, d + 0.5, ht, rh, 2); }));
}), ziegel));

// ==== Gericht in Brenham ==================================================================================================================
const kalk = mix(FASSADE.weiss, FASSADE.rosenstein, 0.2);
const granit = mix(P.ink, FASSADE.anthrazit, 0.25);
const jalousie = mix(P.glassDark, FASSADE.kiesel, 0.45);

/** Fahne am Mast: Streifen (von unten) und links oben ein Feld. */
function fahne(b, x, z, h, streifen, [fw, fh]) {
  const { F } = b;
  F.cyl(x, 0, z, 0.09, 0.05, h, P.steel, { seg: 6 });
  const t = 1.75 / streifen.length;
  streifen.forEach((farbe, i) => F.box(x + 1.45, h - 2 + i * t, z, 2.7, t, 0.05, farbe, { bottom: true }));
  F.box(x + 0.09 + fw / 2, h - 0.25 - fh, z, fw, fh + 0.01, 0.08, P.marine, { bottom: true });
}

export const gerichtBrenham = davorFrei(quader(teil(42, 14, 14, b => {
  const { F, G, lod } = b;
  const [w, h, vorn, d] = [19.6, 13.4, -3, 10];
  F.box(0, 0, vorn - d / 2, w, h, d, kalk, { skip: 'b' });
  beide(s => F.box(s * 15, 0, vorn - 5.6, 10.6, 10.7, 8.8, kalk, { skip: 'b' }));
  F.box(0, 0, vorn - d / 2, w + 0.3, 1.1, d + 0.3, mix(kalk, STEIN.bruch, 0.3), { skip: 'b' });
  b.at(0, 0, vorn, 0, () => {
    // Fünf schmale Fensterbahnen, zwischen den Stockwerken schwarze Felder
    for (let i = -2; i <= 2; i++) {
      F.box(i * 3.5, 1.7, 0.02, 2, 9.4, 0.06, granit, { skip: 'k' });
      for (const y of [1.8, 4.9, 8]) {
        if (!i && y < 6) continue;
        G.rect(i * 3.5, y, 0.06, 1.84, 2.4, jalousie, { licht: b.brennt(i, y) });
        if (!lod) { F.box(i * 3.5, y, 0.07, 0.07, 2.4, 0.04, FASSADE.alu, { skip: 'kb' }); for (const u of [0.8, 1.6]) F.box(i * 3.5, y + u, 0.07, 1.84, 0.06, 0.04, FASSADE.alu, { skip: 'k', bottom: true }); }
      }
    }
    // Oben der Fries aus kleinen Zähnen, darunter die Uhr: nur Striche und Zeiger auf der Wand
    F.box(0, h - 0.62, 0.05, w, 0.12, 0.12, mix(kalk, STEIN.bruch, 0.25), { bottom: true });
    if (!lod) for (let i = 0; i < 40; i++) F.box((i - 19.5) * 0.485, h - 0.96, 0.03, 0.2, 0.3, 0.08, mix(kalk, STEIN.bruch, 0.25), { bottom: true });
    b.at(0, 0, 0, 0, () => {
      for (let i = 0; i < 12; i++) b.xf([sin(i * PI / 6) * 0.62, 11.75 + cos(i * PI / 6) * 0.62, 0.03], [0, 0, -i * PI / 6], 1, () => F.rect(0, -0.1, 0, 0.08, 0.2, granit));
      F.quad([-0.04, 11.75, 0.04], [0.04, 11.75, 0.04], [0.32, 12.05, 0.04], [0.28, 12.1, 0.04], granit);
      F.quad([0.03, 11.7, 0.045], [0.03, 11.78, 0.045], [-0.5, 11.92, 0.045], [-0.5, 11.86, 0.045], granit);
    });
    // Das Portal aus schwarzem Granit mit der weißen Tür, darüber eine Figur
    F.box(0, 1.1, 0.35, 4.8, 5.3, 0.7, granit, { skip: 'k', bottom: true });
    G.rect(0, 1.3, 0.72, 2.3, 3.9, jalousie, { licht: true });
    beide(s => F.box(s * 0.58, 1.3, 0.73, 1, 2.3, 0.05, P.chalk, { skip: 'kb' }));
    beide(s => G.rect(s * 0.58, 1.8, 0.77, 0.62, 1.6, dunkel));
    F.box(0, 6.4, 0.45, 0.7, 1, 0.5, P.stone, { skip: 'b' });
    F.box(0, 7.4, 0.45, 0.5, 1.1, 0.36, P.stone, { skip: 'b' });
    F.ball(0, 8.72, 0.45, 0.24, P.stone, { ws: 8, hs: 6 });
  });
  // An den Flügeln einzelne Fenster in drei Reihen
  beide(s => b.at(s * 15, 0, vorn - 1.2, 0, () => { for (const u of [-3, 0, 3]) for (const y of [1.7, 4.7, 7.7]) b.win(u, y, 1.5, y > 7 ? 1.4 : 2, { frame: FASSADE.alu, cross: 2, sill: false, pane: jalousie }); }));
  beide(s => b.at(s * 20.3, 0, vorn - 5.6, s * PI / 2, () => { for (const u of [-2.2, 1.4]) for (const y of [1.7, 4.7, 7.7]) b.win(u, y, 1.5, y > 7 ? 1.4 : 2, { frame: FASSADE.alu, cross: 2, sill: false, pane: jalousie }); }));
  // Breite Stufen, seitlich zwei Pfeiler mit Laternen
  for (let i = 0; i < 6; i++) F.box(0, 0.01, vorn + 1.05 + (5 - i) * 0.45, 7.2 + (5 - i) * 0.02, (i + 1) * 0.182, 0.47, P.stone, { skip: 'bk' });
  F.box(0, 0.01, vorn + 0.4, 7.2, 1.08, 0.86, P.stone, { skip: 'bk' });
  beide(s => {
    F.box(s * 4.5, 0, vorn + 1.7, 1.7, 2.1, 2.7, kalk, { skip: 'b' });
    F.box(s * 4.5, 2.1, vorn + 2.2, 0.7, 0.3, 0.7, granit, { skip: 'b' });
    G.box(s * 4.5, 2.4, vorn + 2.2, 0.5, 1.5, 0.5, P.chalk, { skip: 'b', licht: true });
    F.box(s * 4.5, 3.9, vorn + 2.2, 0.7, 0.16, 0.7, granit, { bottom: true });
    for (const [u, q] of [[7, 0.9], [9.2, 0.75], [12.4, 0.8], [17.6, 0.85]]) busch(b, s * u, 0.42, vorn + (u > 10 ? 0.1 : 1.4), q);
  });
  const rot = LACK.geranie;
  fahne(b, 8, 1.2, 12.4, [rot, kalk, rot, kalk, rot, kalk, rot], [1.15, 0.98]);
  fahne(b, -11.2, 1.2, 12.4, [rot, P.chalk], [0.9, 1.74]);
  if (!lod) F.extrude(Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? 0.13 : 0.34; const a = i * PI / 5; return [-10.66 + sin(a) * q, 11.27 + cos(a) * q]; }).reverse(), 1.245, 1.255, P.chalk, EBEN);
}), kalk));

// ==== Luftschiffhalle =====================================================================================================================
const haut = mix(FASSADE.zink, FASSADE.kiesel, 0.3);
const hautdunkel = mix(FASSADE.zink, FASSADE.blech, 0.55);
const folie = mix(FASSADE.frost, P.glass, 0.3);
const bogen = FASSADE.weiss;

export const luftschiffhalle = davorFrei(teil(46, 18.4, 15, b => {
  const { F, lod } = b;
  const [lang, rx, rz, h, zm] = [12.6, 10.2, 8.8, 14.4, -9];
  const [nb, nt] = [6, lod ? 8 : 14]; // Felder der Länge nach, Teilung des Bogens von vorn nach hinten
  const am = (x, t) => [x, h * sin(t), zm + rz * cos(t)];
  // Haube: s sagt, an welchem Ende. p läuft von vorn (0) über das Ende bis hinten (PI), t vom Boden (0) nach oben (PI / 2)
  const haube = (s, p, t) => [s * (lang + rx * cos(t) * sin(p)), h * sin(t), zm + rz * cos(t) * cos(p)];
  const flaeche = (f, u0, u1, nu, v0, v1, nv, farbe, um) => {
    const [Q, N, idx] = [[], [], []];
    const e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [u, v] = [u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv];
      const p = f(u, v);
      const n = [(p[0] - Math.max(-lang, Math.min(lang, p[0]))) / rx ** 2, p[1] / h ** 2, (p[2] - zm) / rz ** 2];
      const l = hypot(...n) || e;
      Q.push(...p);
      N.push(...n.map(c => c / l));
      if (i === nu || j === nv) continue;
      const [a, c] = [j * (nu + 1) + i, (j + 1) * (nu + 1) + i];
      if (um) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
    F.mesh(Q, N, idx, farbe);
  };
  const feld = 2 * lang / nb;
  // In der Mitte die Folie zwischen den Bögen, links das erste Feld und die beiden Tore aus Blech
  for (let i = 0; i < nb; i++) flaeche(am, -lang + i * feld, -lang + (i + 1) * feld, 1, 0, PI, nt, i ? folie : haut);
  const np = lod ? 4 : 6;
  beide(s => { for (let i = 0; i < np; i++) flaeche((p, t) => haube(s, p, t), PI * i / np, PI * (i + 1) / np, lod ? 1 : 2, 0, PI / 2, nt / 2, i % 2 ? haut : mix(haut, hautdunkel, 0.35), s < 0); });
  /** Rippe auf der Haut: ort(t) von t0 bis t1, quer: wohin sie breit ist. */
  const rippe = (ort, t0, t1, n, quer, dick, breit, farbe) => {
    const auf = (t, k, hoch) => {
      const p = ort(t);
      const m = [(p[0] - Math.max(-lang, Math.min(lang, p[0]))) / rx ** 2, p[1] / h ** 2, (p[2] - zm) / rz ** 2];
      const l = hypot(...m);
      return p.map((c, a) => c + m[a] / l * hoch + quer(t)[a] * k * breit / 2);
    };
    for (let i = 0; i < n; i++) {
      const [a, c] = [t0 + (t1 - t0) * i / n, t0 + (t1 - t0) * (i + 1) / n];
      F.quad(auf(a, -1, dick), auf(a, 1, dick), auf(c, 1, dick), auf(c, -1, dick), farbe);
      beide(k => { const q = [auf(a, k, -0.05), auf(c, k, -0.05), auf(c, k, dick), auf(a, k, dick)]; F.quad(...(k > 0 ? q : q.reverse()), farbe); });
    }
  };
  for (let i = 0; i <= nb; i++) rippe(t => am(-lang + i * feld, t), 0, PI, nt, () => [1, 0, 0], 0.32, 0.5, bogen);
  beide(s => { for (let i = 1; i < np; i++) rippe(t => haube(s, PI * i / np, t), 0, PI * 0.47, lod ? 4 : 6, () => [s * cos(PI * i / np) * 1, 0, -sin(PI * i / np)].map(c => c * s), 0.26, 0.36, bogen); });
  if (!lod) for (let j = 1; j < 7; j++) { // die feinen Nähte der Folie laufen der Länge nach
    const t = PI * j / 14;
    const [, y, z] = am(0, t);
    const n = [0, y / h ** 2, (z - zm) / rz ** 2];
    const l = hypot(...n);
    const [p, q] = [t - 0.006, t + 0.006].map(c => am(0, c).map((v, a) => v + n[a] / l * 0.1));
    F.quad([-lang + feld, p[1], p[2]], [lang, p[1], p[2]], [lang, q[1], q[2]], [-lang + feld, q[1], q[2]], bogen);
  }
  // Unten an jedem Feld der Folie ein dunkler Eingang unter einem kleinen Dach
  for (let i = 1; i < nb; i++) {
    const x = -lang + (i + 0.5) * feld;
    F.box(x, 0, zm + rz + 0.1, feld * 0.5, 1.5, 0.9, dunkel, { skip: 'b' });
    F.box(x, 1.5, zm + rz + 0.2, feld * 0.62, 0.2, 1.3, bogen, { bottom: true });
  }
  F.box(0, 0, zm, 2 * lang, 0.4, 2 * rz + 0.5, FASSADE.beton, { skip: 'b' });
}));

// Zwei große Fronten, die bis zum 30.12.2026 aus dem Baukasten kamen (#672): Schloss Fasanerie in Eichenzell hinter seinem Teich und
// das Royal Liver Building in Liverpool mit den Vögeln auf den Uhrtürmen. Vorbilder und was vereinfacht ist: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { DECKE, FASSADE, LACK, HOLZ, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { SURF } from './brunnen-formen.js';
import { RINDE } from '../../curve.js';
import { davorFrei, quader, teil } from './ortsbild-bau.js';
import { loft, ngon, rrect } from './wahrzeichen-formen.js';

const { cos, sin, PI, max } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const scheibe = mix(P.glass, P.glassDark, 0.5);

// ==== Schloss Fasanerie ===================================================================================================================
const putz = mix(PUTZ.weiss[1], FASSADE.weiss, 0.5);
const lisene = mix(FASSADE.kiesel, FASSADE.zink, 0.35);
const ziegelrot = mix(DECKE.hellrot, DECKE.moench, 0.3);
const haube = mix(DECKE.schiefer, P.ink, 0.3);

/** Fenster des Schlosses: graue Umrahmung, Kreuz aus hellem Holz. */
function kreuzfenster(b, x, y, w, h) {
  const { F, G, lod } = b;
  F.box(x, y - 0.14, 0.02, w + 0.3, h + 0.28, 0.08, lisene, { skip: 'k', bottom: true });
  G.rect(x, y, 0.075, w, h, scheibe, { licht: b.brennt(x, y) });
  if (lod) return;
  F.rect(x, y, 0.09, 0.09, h, FASSADE.weiss);
  F.rect(x, y + h * 0.62, 0.09, w, 0.08, FASSADE.weiss);
}
/** Mansarddach über w × d: unten steil, oben flach geneigt. */
function mansarde(b, x, y, z, w, d, [knick, first], farbe) {
  b.dach(() => {
    b.F.frust(x, y, z, w + 0.8, d + 0.8, w - 1.3, d - 1.3, knick, farbe, { bottom: true, skip: 't' });
    b.F.frust(x, y + knick, z, w - 1.1, d - 1.1, max(0.2, w - d + 0.6), 0.2, first - knick, farbe);
  });
}

export const fasanerie = davorFrei(teil(46, 17, 31, b => {
  const { F, G, W, lod } = b;
  // Der Teich mit seinem Rand aus Gras, in der Mitte die Figur auf ihrem Felsen
  b.organisch(() => {
    F.box(0, 0, -8.4, 45.9, 0.5, 16.4, P.grass[1], { skip: 'b' });
    F.box(0, 0.5, -12.4, 45.8, 0.8, 8.4, P.grass[2], { skip: 'b' });
  }, RINDE);
  const rand = rrect(38, 5.2, 2.4, lod ? 2 : 5, 0, -3.4);
  loft(F, [[rand, 0.4], [rand, 0.6]], STEIN.feldstein, { smooth: 0.5 });
  // (jede Ecke am Ufer hängt am nächsten Punkt der Mittellinie, so stimmt der Abstand zum Rand: wasser-test)
  const ufer = rrect(37.2, 4.4, 2, lod ? 2 : 5).reverse();
  const n = ufer.length;
  W.poolNetz(0, 0.63, -3.4, ufer.flatMap(([x, z]) => [[x, z, 0], [Math.sign(x) * Math.min(16.4, Math.abs(x)), 0, 2.2]]),
    ufer.flatMap((_, i) => [2 * i, 2 * ((i + 1) % n), 2 * ((i + 1) % n) + 1, 2 * i, 2 * ((i + 1) % n) + 1, 2 * i + 1]), 2.2, mix(SURF, LACK.see, 0.7), { rings: 0.08 });
  F.lathe(0, 0.5, -3.4, [[0.95, 0], [0.8, 0.5], [0.45, 0.9], [0.3, 1.2]], STEIN.grauwacke, { seg: lod ? 6 : 9 });
  b.organisch(() => { F.lathe(0, 1.6, -3.4, [[0.34, 0], [0.24, 0.7], [0.32, 1.15], [0.12, 1.4]], FASSADE.weiss, { seg: lod ? 6 : 10 }); F.ball(0, 3.12, -3.4, 0.2, FASSADE.weiss, { ws: 7, hs: 5 }); F.rod([0.2, 2.6, -3.4], [0.62, 3.3, -3.3], 0.07, FASSADE.weiss, { seg: 5, caps: true }); });
  // Die Terrasse mit ihrer Mauer und der Treppe
  F.box(0, 0.5, -8.4, 32, 1.5, 0.6, STEIN.kalk, { skip: 'b' });
  for (let i = 0; i < 4; i++) F.box(0, 0.5, -7.9 + i * -0.02 + (3 - i) * 0.3, 6 - i * 0.3, 0.37 * (i + 1), 0.32, FASSADE.kiesel, { skip: 'bk' });
  const boden = 1.9;
  F.box(0, 0.6, -12.6, 45.5, boden - 0.6, 8.1, FASSADE.kiesel, { skip: 'b' });
  // Der lange Flügel, in seiner Mitte der Pavillon mit Pilastern, Rundfenster und Dreiecksgiebel
  const [fz, traufe] = [-10, 8.9];
  F.box(0, boden - 0.4, fz - 3, 33, traufe - boden + 0.4, 6, putz, { skip: 'b' });
  mansarde(b, 0, traufe, fz - 3, 33, 6, [1.5, 3], ziegelrot);
  b.at(0, 0, fz, 0, () => {
    F.box(0, traufe - 0.4, 0.08, 33, 0.38, 0.24, lisene, { skip: 'k', bottom: true });
    F.box(0, boden + 3.15, 0.05, 33, 0.24, 0.14, lisene, { skip: 'k', bottom: true });
    // (rechts endet die Reihe vor dem weißen Turm, links steht vor dem letzten Fenster das Torhaus)
    for (let i = 0; i < 8; i++) beide(s => {
      if (s < 0 && i === 7) return;
      const x = s * (5.5 + i * 1.43);
      kreuzfenster(b, x, boden + 0.8, 0.8, 1.7);
      kreuzfenster(b, x, boden + 4, 0.8, 1.9);
      if (!lod && i % 2) F.box(x + s * 0.715, boden, 0.03, 0.26, traufe - boden - 0.4, 0.1, lisene, { skip: 'ktb' });
    });
  });
  const pz = fz + 1.3;
  F.box(0, boden - 0.4, pz - 3.4, 9, traufe + 1.5 - boden, 6.8, putz, { skip: 'bt' });
  b.at(0, 0, pz, 0, () => {
    for (const x of [-4.15, -1.65, 1.65, 4.15]) F.box(x, boden, 0.06, 0.62, traufe + 0.9 - boden, 0.18, lisene, { skip: 'ktb' });
    F.box(0, traufe + 0.7, 0.12, 9.3, 0.42, 0.34, lisene, { skip: 'k', bottom: true });
    F.extrude([[-4.6, traufe + 1.1], [4.6, traufe + 1.1], [2.9, traufe + 2.6], [2.5, traufe + 3.9], [0, traufe + 5], [-2.5, traufe + 3.9], [-2.9, traufe + 2.6]], -0.5, 0.06, putz);
    F.extrude([[-2.9, traufe + 3.86], [2.9, traufe + 3.86], [0, traufe + 5.24], [-2.9, traufe + 4.1]], 0.06, 0.2, lisene, { caps: 'f' });
    F.disc(0, traufe + 2.5, 0.1, 0.86, lisene, { seg: lod ? 8 : 16 });
    G.disc(0, traufe + 2.5, 0.12, 0.62, scheibe, { seg: lod ? 8 : 16, licht: true });
    for (const x of [-2.9, 2.9]) { kreuzfenster(b, x, boden + 0.8, 1, 2); kreuzfenster(b, x, boden + 4, 1, 2.3); }
    F.extrude(arch(0, 2.2, boden, 3.4, lod ? 5 : 10), 0, 0.12, lisene, { caps: 'f' });
    F.extrude(arch(0, 1.5, boden + 0.01, 2.9, lod ? 5 : 10), 0.125, 0.135, mix(HOLZ.dunkel, HOLZ.eiche, 0.4), EBEN);
    kreuzfenster(b, 0, boden + 4, 1.3, 2.5);
    F.box(0, boden + 3.6, 0.4, 2.9, 0.2, 0.8, lisene, { skip: 'k', bottom: true });
  });
  mansarde(b, 0, traufe + 1.15, pz - 3.7, 8.6, 6, [2.4, 4], ziegelrot);
  // Rechts der weiße Turm mit seiner Haube aus Schiefer, links das niedrige Torhaus
  const [tx, tz, th] = [19.4, -10.2, 19.2];
  F.box(tx, 0.5, tz, 6, th - 0.5, 6, putz, { skip: 'b' });
  for (const y of [7.4, 13.6, th - 0.3]) F.box(tx, y, tz, 6.5, 0.4, 6.5, lisene, { bottom: true });
  for (let i = 0; i < 4; i++) if (i !== 2) b.at(tx, 0, tz, i * PI / 2, () => b.at(0, 0, 3, 0, () => {
    beide(s => { for (const [y0, y1] of [[1, 7.4], [7.8, 13.6], [14, th - 0.3]]) F.box(s * 2.6, y0, 0.05, 0.55, y1 - y0, 0.16, lisene, { skip: 'ktb' }); });
    for (const y of [3.6, 9.6]) kreuzfenster(b, 0, y, 1.15, 2.2);
    F.extrude(arch(0, 1.9, 15, 3.2, lod ? 4 : 8), 0, 0.08, lisene, { caps: 'f' });
    F.extrude(arch(0, 1.3, 15.2, 2.7, lod ? 4 : 8), 0.085, 0.095, mix(P.ink, P.glassDark, 0.4), EBEN);
  }));
  const acht = q => ngon(8, q / cos(PI / 8), PI / 8, 0, 0, tx, tz);
  b.dach(() => {
    loft(F, [[acht(3.35), th + 0.08], [acht(3.2), th + 0.7], [acht(2.1), th + 1.9], [acht(1.7), th + 2.7]], haube, { smooth: 2, bottom: true });
    loft(F, [[acht(1.5), th + 2.6], [acht(1.5), th + 4.4]], lisene, { smooth: 2 });
    loft(F, [[acht(1.8), th + 4.4], [acht(2.2), th + 5.4], [acht(1.9), th + 6.5], [acht(0.9), th + 7.5], [acht(0.55), th + 8.3], [acht(0.75), th + 8.8], [acht(0.1), th + 9.8]], haube, { smooth: 2, bottom: true });
  });
  F.ball(tx, th + 10, tz, 0.3, P.gold, { ws: 8, hs: 6 });
  F.rod([tx, th + 10.2, tz], [tx, th + 11.4, tz], 0.06, P.gold, { seg: 5, caps: true });
  F.box(-19, 0.5, -9.6, 7, 5.4, 6.4, putz, { skip: 'bt' });
  mansarde(b, -19, 5.8, -9.6, 7, 6.4, [1.7, 3.4], ziegelrot);
  b.at(-19, 0, -6.4, 0, () => { for (const x of [-2.2, 0, 2.2]) { kreuzfenster(b, x, 1.5, 0.95, 1.5); kreuzfenster(b, x, 3.9, 0.95, 1.2); } });
}));

// ==== Royal Liver Building ================================================================================================================
const granit = mix(STEIN.granit, FASSADE.travertin, 0.4);
const granitdunkel = mix(STEIN.granit, FASSADE.muschel, 0.35);
const gruenspan = mix(DECKE.kupfer, LACK.tuerkis, 0.35);

/** Der Vogel mit seinen erhobenen Schwingen, ganz oben auf der Kuppel. blick: wohin er schaut. */
function livervogel(b, x, y, z, blick) {
  const { F, lod } = b;
  b.at(x, y, z, blick, () => b.organisch(() => {
    F.cyl(0, 0, 0, 0.32, 0.2, 0.5, gruenspan, { seg: 7 });
    F.ball(0, 1.15, 0, 0.62, gruenspan, { sy: 1.35, ws: lod ? 6 : 10, hs: lod ? 5 : 8 });
    F.rod([0, 1.6, 0.1], [0, 2.7, 0.35], 0.2, gruenspan, { seg: 6, caps: true });
    F.ball(0, 2.8, 0.4, 0.3, gruenspan, { ws: lod ? 6 : 9, hs: 6 });
    F.rod([0, 2.8, 0.6], [0, 2.7, 1.1], 0.09, gruenspan, { seg: 5, caps: true });
    beide(s => F.extrude([[s * 0.35, 0.9], [s * 1.5, 1.7], [s * 2.3, 3], [s * 1.6, 3.1], [s * 0.9, 2.7], [s * 0.3, 1.8]], -0.12, 0.12, gruenspan));
  }));
}
/** Uhrturm: drei Stufen, das Zifferblatt auf allen Seiten, oben die runde Laterne. */
function uhrturm(b, x, y, z, blick) {
  const { F, lod } = b;
  const kranz = (yy, w) => F.box(x, yy, z, w, 0.5, w, granitdunkel, { bottom: true });
  F.box(x, y, z, 8.4, 6.2, 8.4, granit, { skip: 'b' });
  kranz(y + 6, 9);
  F.box(x, y + 6.5, z, 6.6, 6, 6.6, granit, { skip: 'b' });
  kranz(y + 12.3, 7.2);
  beide(s => beide(t => {
    F.box(x + s * 3.8, y + 6.4, z + t * 3.8, 1, 2.6, 1, granit, { skip: 'b' });
    F.lathe(x + s * 3.8, y + 9, z + t * 3.8, [[0.6, 0], [0.45, 0.5], [0.05, 1.1]], granitdunkel, { seg: 6 });
  }));
  for (let i = 0; i < 4; i++) b.at(x, 0, z, i * PI / 2, () => {
    b.at(0, 0, 4.2, 0, () => {
      F.extrude(arch(0, 4.6, y + 0.5, 4.6, lod ? 5 : 10), 0, 0.12, granitdunkel, { caps: 'f' });
      F.extrude(arch(0, 3.6, y + 0.7, 3.8, lod ? 5 : 10), 0.125, 0.135, mix(P.ink, P.glassDark, 0.5), EBEN);
      if (!lod) for (const u of [-0.7, 0.7]) F.box(u, y + 0.7, 0.16, 0.24, 3.2, 0.1, granit, { skip: 'kb' });
    });
    b.at(0, 0, 3.3, 0, () => { // das große helle Zifferblatt mit dunklem Ring und zwei Zeigern
      F.disc(0, y + 9.5, 0.06, 2.55, granitdunkel, { seg: lod ? 12 : 28 });
      b.G.disc(0, y + 9.5, 0.08, 2.2, PUTZ.weiss[1], { seg: lod ? 12 : 28, licht: true });
      F.box(0, y + 9.4, 0.12, 0.2, 1.8, 0.05, P.ink, { bottom: true });
      F.box(0.58, y + 9.4, 0.12, 1.3, 0.22, 0.05, P.ink, { bottom: true });
      if (!lod) for (let k = 0; k < 12; k++) { const a = k * PI / 6; F.disc(sin(a) * 1.85, y + 9.5 + cos(a) * 1.85, 0.1, 0.13, P.ink, { seg: 6 }); }
    });
  });
  const seg = lod ? 8 : 16;
  F.lathe(x, y + 12.7, z, [[2.5, 0], [2.5, 1.9], [2.8, 2.05], [2.8, 2.4], [2.1, 2.5], [2.05, 4], [2.3, 4.1], [2.3, 4.4], [1.9, 5], [0.9, 5.9], [0.5, 6.1]], granit, { seg });
  if (!lod) for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.at(x + sin(a) * 2.5, y + 12.9, z + cos(a) * 2.5, a, () => F.extrude(arch(0, 0.85, 0, 1.5, 6), 0, 0.04, P.ink, EBEN)); }
  livervogel(b, x, y + 18.7, z, blick);
}

export const royalLiver = davorFrei(quader(teil(42, 17.4, 44, b => {
  const { F, G, lod } = b;
  // Der Block: unten grob behauener Stein mit Bögen, darüber acht Stockwerke zwischen starken Pfeilern
  const [bx, w, d, oben] = [5.6, 28, 16.6, 20.4];
  F.box(bx, 0, -d / 2 - 0.4, w, oben, d, granit, { skip: 'b' });
  for (const [y, v] of [[4.6, 0.35], [15.2, 0.35], [oben - 0.1, 0.6]]) F.box(bx, y, -d / 2 - 0.4, w + 2 * v, 0.5, d + 2 * v, granitdunkel, { bottom: true });
  const seite = (breit, felder, mitte) => {
    const f = breit / felder;
    for (let i = 0; i <= felder; i++) {
      const eck = i === 0 || i === felder;
      F.box((i - felder / 2) * f * (eck ? 0.975 : 1), 0, 0.16, eck ? 1.7 : 1, oben + (eck ? 1.6 : 0.5), 0.5, granit, { skip: 'kb' });
    }
    for (let i = 0; i < felder; i++) {
      const x = (i + 0.5 - felder / 2) * f;
      F.extrude(arch(x, f - 1.7, 0.3, 3.9, lod ? 4 : 8), 0, 0.06, granitdunkel, { caps: 'f' });
      G.extrude(arch(x, f - 2.3, 0.3, 3.5, lod ? 4 : 8), 0.065, 0.075, P.glassDark, { ...EBEN, licht: mitte && i === 2 });
      for (let k = 0; k < 6; k++) {
        const y = 5.6 + k * 1.62;
        for (const u of lod ? [0] : [-1, 0, 1]) G.box(x + u * (f - 1.4) / 3, y, 0.02, lod ? f - 1.7 : (f - 1.4) / 3 - 0.24, 1.1, 0.05, P.glassDark, { skip: 'k', bottom: true, licht: b.brennt(i * 3 + u, k) });
      }
      G.extrude(arch(x, f - 1.9, 16.1, 3.3, lod ? 4 : 8), 0.03, 0.04, P.glassDark, { ...EBEN, licht: b.brennt(i, 9) });
      if (!lod) { F.box(x, 17.3, 0.07, f - 1.8, 0.2, 0.08, granit, { skip: 'k', bottom: true }); F.box(x, 16.1, 0.07, 0.18, 3, 0.08, granit, { skip: 'k', bottom: true }); }
    }
  };
  b.at(bx, 0, -0.4, 0, () => seite(w, 5, true));
  b.at(bx + w / 2, 0, -d / 2 - 0.4, PI / 2, () => seite(d, 3));
  b.at(bx - w / 2, 0, -d / 2 - 0.4, -PI / 2, () => seite(d, 3));
  // An den Ecken runde Türmchen mit Kuppeln, vorn über dem Eingang und hinten je ein Uhrturm
  beide(s => { for (const z of [-2.2, -d + 1.4]) F.lathe(bx + s * (w / 2 - 1.9), oben + 0.4, z, [[1.75, 0], [1.75, 2.2], [2, 2.35], [2, 2.7], [1.6, 3.4], [0.9, 4.1], [0.2, 4.5], [0.12, 5.2]], granit, { seg: lod ? 8 : 14 }); });
  F.box(bx, oben + 0.3, -d / 2 - 0.4, w - 9, 1.7, d - 4, granit, { skip: 'b' });
  uhrturm(b, bx, oben + 0.3, -4.9, 0);
  uhrturm(b, bx, oben + 0.3, -d + 3.6, PI);
  // Daneben der Nachbar aus hellem Stein (in Liverpool fährt man links, deshalb steht hier alles gespiegelt)
  const [nx, nw] = [-15, 11.8];
  const hell = mix(STEIN.hellsand, FASSADE.weiss, 0.45);
  F.box(nx, 0, -7.4, nw, 14.6, 13, hell, { skip: 'b' });
  F.box(nx, 14.2, -7.4, nw + 0.7, 0.6, 13.7, hell, { bottom: true });
  F.box(nx, 4.4, -7.4, nw + 0.3, 0.36, 13.3, hell, { bottom: true });
  b.at(nx, 0, -0.9, 0, () => {
    for (let i = 0; i < 5; i++) for (const [y, h] of [[1, 2.6], [5.4, 2.3], [8.6, 2.2], [11.7, 1.6]]) G.box((i - 2) * 2.2, y, 0.03, 1.15, h, 0.06, P.glassDark, { skip: 'k', bottom: true, licht: b.brennt(i, y) });
  });
}), granit, granitdunkel));
